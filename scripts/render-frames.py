#!/usr/bin/env python3
"""Deterministic headless Playwright renderer for the A9 Voxel Sandbox scene.

Usage:
  python3 scripts/render-frames.py --smoke      # Renders 12 diagnostic keyframes to output/smoke/
  python3 scripts/render-frames.py --workers 4  # Renders all 30fps frames to output/frames/
"""
import argparse
import functools
import http.server
import json
import os
import socketserver
import threading
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
TIMELINE_PATH = ROOT / "output" / "timeline.json"
FRAMES_DIR = ROOT / "output" / "frames"
SMOKE_DIR = ROOT / "output" / "smoke"

CHROME_ARGS = [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--disable-dev-shm-usage",
    "--no-sandbox",
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class ReusableThreadingServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = ReusableThreadingServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def open_scene_page(p, port: int):
    browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
    page = browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
    page.on("console", lambda m: errors.append(f"CONSOLE {m.type}: {m.text}") if m.type == "error" else None)

    url = f"http://127.0.0.1:{port}/src/scene.html"
    page.goto(url, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_function("() => window.__SCENE_READY__ === true || window.__SCENE_ERROR__", timeout=60000)
    err = page.evaluate("() => window.__SCENE_ERROR__ || null")
    if err:
        browser.close()
        raise RuntimeError(f"Scene failed to initialize: {err}\nErrors: {errors}")
    return browser, page, errors


def render_smoke(timeline: dict, port: int, only: set[str]) -> None:
    SMOKE_DIR.mkdir(parents=True, exist_ok=True)
    S = timeline["shots"]
    E = timeline["events"]
    shots = [
        ("01_s1_open.png", S[0]["start"] + 1.2),
        ("02_s1_cut_out.png", S[0]["end"] - 0.04),
        ("03_s2_cut_in.png", S[1]["start"] + 0.02),
        ("04_s2_jump.png", 0.5 * (E["jumpStart"] + E["jumpLand"])),
        ("05_s2_cut_out.png", S[1]["end"] - 0.04),
        ("06_s3_cut_in.png", S[2]["start"] + 0.04),
        ("07_s3_insert.png", E["insertClick"] - 0.05),
        ("08_s3_lever.png", 0.5 * (E["leverPullStart"] + E["leverPullEnd"])),
        ("09_s3_ignite.png", E["cascadeStart"] + 2.3),
        ("10_s4_celebrate.png", S[3]["start"] + 1.9),
        ("11_s5_closing.png", S[4]["start"] + 2.1),
        ("12_s5_fade.png", timeline["totalDuration"] - 0.35),
    ]
    if only:
        shots = [s for s in shots if s[0] in only]
    with sync_playwright() as p:
        browser, page, errors = open_scene_page(p, port)
        times = []
        for fname, ts in shots:
            t0 = time.perf_counter()
            page.evaluate(f"window.renderAt({ts:.6f})")
            out = SMOKE_DIR / fname
            page.screenshot(path=str(out), type="png")
            dt = time.perf_counter() - t0
            times.append(dt)
            print(f"  {fname:20s} t={ts:6.2f}s  ({dt:.2f}s)")
        browser.close()
        if errors:
            print("Browser console errors:", errors)
    avg = sum(times) / max(1, len(times))
    print(f"Smoke done! Avg render time/frame: {avg:.2f}s (est. 4-worker total: {avg * timeline['totalDuration'] * timeline['fps'] / 4:.0f}s)")


def render_chunk(args):
    worker_id, port, indices, fps, out_dir_str = args
    out_dir = Path(out_dir_str)
    t_start = time.perf_counter()
    with sync_playwright() as p:
        browser, page, errors = open_scene_page(p, port)
        for k, idx in enumerate(indices):
            ts = idx / fps
            final_path = out_dir / f"frame_{idx:05d}.jpg"
            tmp_path = out_dir / f"frame_{idx:05d}.jpg.tmp"
            page.evaluate(f"window.renderAt({ts:.6f})")
            page.screenshot(path=str(tmp_path), type="jpeg", quality=95)
            os.replace(tmp_path, final_path)
            if (k + 1) % 30 == 0 or (k + 1) == len(indices):
                elapsed = time.perf_counter() - t_start
                rate = (k + 1) / elapsed
                print(f"[w{worker_id}] {k+1}/{len(indices)} frames ({rate:.2f} fps)", flush=True)
        browser.close()
        if errors:
            print(f"[w{worker_id}] warnings: {errors[:3]}", flush=True)
    return len(indices)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--only", type=str, default="", help="Optional comma-separated smoke names")
    parser.add_argument("--resume", action="store_true", help="Skip already-rendered frames >= 10KB")
    parser.add_argument("--limit", type=int, default=0, help="Render at most N missing frames this wave")
    args = parser.parse_args()

    timeline = json.loads(TIMELINE_PATH.read_text(encoding="utf-8"))
    httpd, port = start_server()
    try:
        if args.smoke:
            only = {s.strip() for s in args.only.split(",") if s.strip()}
            label = f"{len(only)} selected" if only else "12"
            print(f"Rendering {label} smoke frames from http://127.0.0.1:{port}/src/scene.html ...")
            render_smoke(timeline, port, only)
        else:
            FRAMES_DIR.mkdir(parents=True, exist_ok=True)
            fps = int(timeline["fps"])
            total_frames = int(round(timeline["totalDuration"] * fps))
            if args.resume:
                targets = [
                    i for i in range(total_frames)
                    if not (FRAMES_DIR / f"frame_{i:05d}.jpg").exists()
                    or (FRAMES_DIR / f"frame_{i:05d}.jpg").stat().st_size < 10000
                ]
            else:
                targets = list(range(total_frames))
            if args.limit > 0:
                targets = targets[:args.limit]
            if not targets:
                print(f"All {total_frames} frames already rendered!")
                return
            workers = max(1, min(args.workers, os.cpu_count() or 2, len(targets)))
            chunks = [targets[w::workers] for w in range(workers)]
            print(f"Rendering {len(targets)} frames (total={total_frames}, resume={args.resume}, limit={args.limit}) across {workers} workers ...")
            t0 = time.perf_counter()
            payloads = [(w, port, ch, fps, str(FRAMES_DIR)) for w, ch in enumerate(chunks)]
            with ProcessPoolExecutor(max_workers=workers) as ex:
                results = list(ex.map(render_chunk, payloads))
            elapsed = time.perf_counter() - t0
            done_count = sum(1 for i in range(total_frames) if (FRAMES_DIR / f"frame_{i:05d}.jpg").exists())
            print(f"Wave done! Rendered {sum(results)} frames in {elapsed:.1f}s ({sum(results)/elapsed:.2f} effective fps). Total present: {done_count}/{total_frames}")
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
