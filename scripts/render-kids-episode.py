#!/usr/bin/env python3
"""Deterministic Playwright WebGL2 renderer for kids interactive voxel episodes (24fps, fast direct render)."""
import argparse
import functools
import http.server
import json
import os
import shutil
import socketserver
import threading
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT_BASE = ROOT / "output" / "kids"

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
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def open_page(p, port: int):
    browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
    page = browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
    page.on("console", lambda m: errors.append(f"CONSOLE {m.type}: {m.text}") if m.type == "error" else None)
    page.goto(f"http://127.0.0.1:{port}/src/kids-episode/scene.html", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_function("() => window.__SCENE_READY__ === true || window.__SCENE_ERROR__", timeout=60000)
    err = page.evaluate("() => window.__SCENE_ERROR__ || null")
    if err:
        browser.close()
        raise RuntimeError(f"Kids scene error: {err} | {errors}")
    return browser, page, errors


def render_smoke(tl: dict, smoke_dir: Path, port: int):
    smoke_dir.mkdir(parents=True, exist_ok=True)
    A = tl["acts"]
    bd = A["branchB"]["end"] - A["branchB"]["start"]
    ad = A["branchA"]["end"] - A["branchA"]["start"]
    shots = [
        ("01_intro.png", A["hook"]["start"] + 1.8, "main"),
        ("02_hook.png", A["hook"]["start"] + (A["choice"]["start"] - A["hook"]["start"]) * 0.48, "main"),
        ("03_dilemma.png", A["choice"]["start"] - 1.2, "main"),
        ("04_choice_overlay.png", A["choice"]["countdownStart"] + 1.4, "main"),
        ("05_branchB_boing.png", A["branchB"]["start"] + bd * 0.34, "main"),
        ("06_branchB_lesson.png", A["branchB"]["start"] + bd * 0.78, "main"),
        ("07_branchA_tidy.png", A["branchA"]["start"] + ad * 0.30, "main"),
        ("08_branchA_star.png", A["branchA"]["start"] + ad * 0.78, "main"),
        ("09_moral_card.png", A["moral"]["start"] + (A["moral"]["end"] - A["moral"]["start"]) * 0.45, "main"),
        ("10_takeaway.png", A["takeaway"]["start"] + 1.8, "main"),
        ("11_clip1_endscreen.png", tl["clip1EndScreen"]["holdStart"] + 2.5, "endscreen"),
    ]
    with sync_playwright() as p:
        browser, page, errors = open_page(p, port)
        times = []
        for name, ts, mode in shots:
            t0 = time.perf_counter()
            page.evaluate(f"window.renderAt({ts:.6f}, '{mode}')")
            page.screenshot(path=str(smoke_dir / name), type="png")
            dt = time.perf_counter() - t0
            times.append(dt)
            print(f"  {name:24s} t={ts:6.2f}s ({mode:9s}) ({dt:.2f}s)")
        browser.close()
        if errors:
            print("Browser console errors:", errors)
    avg = sum(times) / len(times)
    es_tail = max(0.0, tl["clip1EndScreen"]["totalDuration"] - tl["clip1EndScreen"]["joinStart"])
    print(f"Smoke done! Avg: {avg:.2f}s/frame (est. 4-worker total: {avg * (tl['totalDuration'] + es_tail) * tl['fps'] / 4:.0f}s)")


def render_chunk(args):
    wid, port, indices, fps, frames_dir_s, mode = args
    frames_dir = Path(frames_dir_s)
    t0 = time.perf_counter()
    with sync_playwright() as p:
        browser, page, errors = open_page(p, port)
        for k, idx in enumerate(indices):
            ts = idx / fps
            fin = frames_dir / f"frame_{idx:05d}.jpg"
            tmp = frames_dir / f"frame_{idx:05d}.jpg.tmp"
            page.evaluate(f"window.renderAt({ts:.6f}, '{mode}')")
            for attempt in range(3):
                try:
                    page.screenshot(path=str(tmp), type="jpeg", quality=93, timeout=90000)
                    break
                except Exception as e:
                    if attempt == 2:
                        raise
                    time.sleep(2)
            os.replace(tmp, fin)
            if (k + 1) % 35 == 0 or (k + 1) == len(indices):
                el = time.perf_counter() - t0
                print(f"[w{wid}:{mode}] {k+1}/{len(indices)} ({(k+1)/el:.2f} fps)", flush=True)
        browser.close()
        if errors:
            print(f"[w{wid}:{mode}] warnings: {errors[:2]}", flush=True)
    return len(indices)


def render_batch(port: int, frames_dir: Path, idx_range: list[int], fps: int, max_workers: int, resume: bool, limit: int, mode: str):
    frames_dir.mkdir(parents=True, exist_ok=True)
    total = len(idx_range)
    if resume:
        targets = [
            i for i in idx_range
            if not (frames_dir / f"frame_{i:05d}.jpg").exists()
            or (frames_dir / f"frame_{i:05d}.jpg").stat().st_size < 3000
        ]
    else:
        targets = list(idx_range)
    if limit > 0:
        targets = targets[:limit]
    if not targets:
        print(f"All {total} {mode} frames already rendered!")
        return
    workers = max(1, min(max_workers, os.cpu_count() or 2, len(targets)))
    chunks = [targets[w::workers] for w in range(workers)]
    print(f"Rendering {len(targets)} {mode} frames (total={total}, resume={resume}, limit={limit}) across {workers} workers ...")
    t0 = time.perf_counter()
    payloads = [(w, port, ch, fps, str(frames_dir), mode) for w, ch in enumerate(chunks)]
    with ProcessPoolExecutor(max_workers=workers) as ex:
        res = list(ex.map(render_chunk, payloads))
    el = time.perf_counter() - t0
    present = sum(1 for i in idx_range if (frames_dir / f"frame_{i:05d}.jpg").exists())
    print(f"Wave done ({mode})! Rendered {sum(res)} frames in {el:.1f}s ({sum(res)/el:.2f} eff fps). Present: {present}/{total}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", type=int, required=True)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--resume", action="store_true")
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()

    ep_pad = f"{args.episode:02d}"
    ep_dir = OUT_BASE / f"tap-{ep_pad}"
    tl_path = ep_dir / "timeline.json"
    shutil.copy2(tl_path, OUT_BASE / "current_timeline.json")
    tl = json.loads(tl_path.read_text(encoding="utf-8"))

    httpd, port = start_server()
    try:
        if args.smoke:
            print(f"Rendering 9 kids smoke frames for Tập {ep_pad} ...")
            render_smoke(tl, ep_dir / "smoke", port)
        else:
            fps = int(tl["fps"])
            total = int(round(tl["totalDuration"] * fps))
            render_batch(port, ep_dir / "frames", list(range(total)), fps, args.workers, args.resume, args.limit, "main")

            es = tl["clip1EndScreen"]
            join_idx = int(round(es["joinStart"] * fps))
            clip1_total = int(round(es["totalDuration"] * fps))
            render_batch(
                port, ep_dir / "endscreen_frames", list(range(join_idx, clip1_total)),
                fps, args.workers, args.resume, args.limit, "endscreen",
            )
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
