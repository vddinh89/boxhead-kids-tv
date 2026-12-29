#!/usr/bin/env python3
"""Publish TV-ready 720p episode clips, catalog.json, Privacy Policy, and APK to a dedicated
orphan branch (`tv-feed`) of `vddinh89/video-man` — keeping `kids-series-engine` pure source code.

Usage:
  python3 scripts/publish-tv-episode.py --episode 1
  python3 scripts/publish-tv-episode.py --apk output/tv-app/ChuDauHop-TuLap-TV-v1.0.1.apk
  python3 scripts/publish-tv-episode.py --episode 2 --apk output/tv-app/ChuDauHop-TuLap-TV-v1.0.1.apk
"""
import argparse
import datetime as dt
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SERIES_PLAN = ROOT / "episodes" / "series_plan.json"
OUT_KIDS = ROOT / "output" / "kids"
OUT_TV = ROOT / "output" / "tv-app"
PRIVACY_SRC = ROOT / "tv-app" / "docs" / "privacy-policy.html"


def run(cmd: list[str], cwd: Path | None = None, check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, cwd=str(cwd) if cwd else None, check=check, text=True)


def landing_html(repo: str, branch: str) -> str:
    raw_base = f"https://raw.githubusercontent.com/{repo}/{branch}"
    return f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Chú Đầu Hộp &amp; Bé Cún Vàng — Android TV</title>
  <style>
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{
      font-family: system-ui, -apple-system, "Noto Sans", sans-serif;
      min-height: 100vh;
      background: linear-gradient(145deg, #141226 0%, #1e2854 60%, #143642 100%);
      color: #f8fafc;
      display: flex; align-items: center; justify-content: center;
      padding: 24px;
    }}
    .card {{
      max-width: 680px; width: 100%;
      background: rgba(30, 27, 56, 0.92);
      border: 3px solid #ffd43b;
      border-radius: 24px;
      padding: 36px 32px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.42);
      text-align: center;
    }}
    .badge {{
      display: inline-block;
      background: linear-gradient(90deg, #ff922b, #ffd43b);
      color: #261b08; font-weight: 900; font-size: 13px;
      padding: 6px 16px; border-radius: 999px; letter-spacing: 1px;
      margin-bottom: 18px;
    }}
    h1 {{ font-size: 28px; color: #ffe066; margin-bottom: 10px; }}
    p {{ font-size: 16px; color: #d0ebff; line-height: 1.6; margin-bottom: 24px; }}
    .links {{ display: flex; flex-direction: column; gap: 12px; }}
    a.btn {{
      display: block; text-decoration: none; font-weight: 800; font-size: 16px;
      padding: 14px 20px; border-radius: 14px; transition: transform 0.15s ease;
    }}
    a.btn:hover {{ transform: scale(1.02); }}
    a.primary {{ background: linear-gradient(90deg, #ffd43b, #ff922b); color: #261b08; }}
    a.secondary {{ background: #0ca678; color: #fff; border: 2px solid #ffe066; }}
    a.muted {{ background: #2b2752; color: #e2e8f0; border: 1.5px solid #554e8f; }}
    .footer {{ margin-top: 24px; font-size: 12px; color: #94a3b8; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">ANDROID TV · GOOGLE TV · FIRE TV</div>
    <h1>Chú Đầu Hộp &amp; Bé Cún Vàng</h1>
    <p>Phim hoạt hình tương tác 3D Voxel rèn thói quen tự lập cho bé (gọn gàng, chăm chỉ, sạch sẽ, ham học hỏi). Không quảng cáo · Không thu thập dữ liệu.</p>
    <div class="links">
      <a class="btn primary" href="{raw_base}/apk/ChuDauHop-TuLap-TV-latest.apk">⬇ Tải file cài đặt TV mới nhất (APK)</a>
      <a class="btn secondary" href="{raw_base}/catalog.json">📡 Danh mục tập tự động (catalog.json)</a>
      <a class="btn muted" href="./privacy-policy.html">🔒 Chính sách Quyền riêng tư (Privacy Policy)</a>
    </div>
    <div class="footer">Nhạc nền: Kevin MacLeod (incompetech.com), CC BY 4.0 · Package: <code>com.chudauhop.tulap.tv</code></div>
  </div>
</body>
</html>
"""


def encode_episode_clips(ep_num: int, ep_meta: dict, tl: dict, dst_dir: Path) -> None:
    ep_pad = f"{ep_num:02d}"
    ep_dir = OUT_KIDS / f"tap-{ep_pad}"
    slug = ep_meta["slug"]

    full_mp4 = ep_dir / f"tap-{ep_pad}-{slug}-full.mp4"
    part1_m4a = ep_dir / "part1_web.m4a"
    branch_a_src = ep_dir / f"tap-{ep_pad}-02-ket-qua-A.mp4"
    branch_b_src = ep_dir / f"tap-{ep_pad}-03-ket-qua-B.mp4"
    thumb_src = ep_dir / "thumbnail.png"

    for p in (full_mp4, part1_m4a, branch_a_src, branch_b_src, thumb_src):
        if not p.exists():
            raise FileNotFoundError(f"Missing required artifact: {p}")

    if dst_dir.exists():
        shutil.rmtree(dst_dir)
    dst_dir.mkdir(parents=True, exist_ok=True)

    choice_end = float(tl["acts"]["choice"]["end"])
    intro_out = dst_dir / "intro.mp4"
    br_a_out = dst_dir / "branch_a.mp4"
    br_b_out = dst_dir / "branch_b.mp4"
    thumb_out = dst_dir / "thumbnail.jpg"

    # intro.mp4: 0 -> acts.choice.end (NO YouTube End Screen dashed boxes!)
    run([
        "ffmpeg", "-v", "error", "-y",
        "-i", str(full_mp4),
        "-i", str(part1_m4a),
        "-t", f"{choice_end:.3f}",
        "-map", "0:v:0", "-map", "1:a:0",
        "-vf", "scale=1280:720",
        "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p", "-g", "24",
        "-c:a", "copy", "-shortest", "-movflags", "+faststart",
        str(intro_out),
    ])

    for src, dst in ((branch_a_src, br_a_out), (branch_b_src, br_b_out)):
        run([
            "ffmpeg", "-v", "error", "-y",
            "-i", str(src),
            "-vf", "scale=1280:720",
            "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p", "-g", "24",
            "-c:a", "copy", "-movflags", "+faststart",
            str(dst),
        ])

    run([
        "ffmpeg", "-v", "error", "-y",
        "-i", str(thumb_src),
        "-vf", "scale=640:360:flags=lanczos",
        "-q:v", "3",
        str(thumb_out),
    ])

    for f in (intro_out, br_a_out, br_b_out, thumb_out):
        print(f"  [clip] {f.name:14s} {f.stat().st_size / (1024*1024):5.2f} MB")


def update_catalog(feed_dir: Path, repo: str, branch: str, ep_num: int | None, tl: dict | None) -> Path:
    plan = json.loads(SERIES_PLAN.read_text(encoding="utf-8"))
    cat_path = feed_dir / "catalog.json"
    existing_by_ep: dict[int, dict] = {}
    if cat_path.exists():
        old_cat = json.loads(cat_path.read_text(encoding="utf-8"))
        for item in old_cat.get("episodes", []):
            existing_by_ep[int(item["episode"])] = item

    episodes_out = []
    for ep in plan["episodes"]:
        num = int(ep["episode"])
        bgm = ep.get("bgm", "bgm-carefree.mp3")
        bgm_title = "Carefree" if "carefree" in bgm else "Easy Lemon"
        prev = existing_by_ep.get(num, {})

        entry = {
            "episode": num,
            "slug": ep["slug"],
            "title": ep["title"],
            "habit": ep["habit"],
            "dilemma": ep["dilemma"],
            "room": ep["room"],
            "badgeTitle": ep["badgeTitle"],
            "moralSummary": ep.get("moralSummary", ""),
            "choiceALabel": f"{ep['choiceA']['icon']} {ep['choiceA']['label']}",
            "choiceBLabel": f"{ep['choiceB']['icon']} {ep['choiceB']['label']}",
            "bgmCredit": f"{bgm_title} — Kevin MacLeod (incompetech.com), CC BY 4.0",
            "durationSec": int(prev.get("durationSec", 70)),
            "playable": bool(prev.get("playable", False)),
            "thumbUrl": prev.get("thumbUrl", ""),
            "introSource": prev.get("introSource", ""),
            "branchASource": prev.get("branchASource", ""),
            "branchBSource": prev.get("branchBSource", ""),
        }

        if ep_num is not None and num == ep_num and tl is not None:
            ep_pad = f"{num:02d}"
            base = f"https://raw.githubusercontent.com/{repo}/{branch}/episodes/tap-{ep_pad}"
            entry["durationSec"] = int(round(float(tl["totalDuration"])))
            entry["playable"] = True
            entry["thumbUrl"] = f"{base}/thumbnail.jpg"
            entry["introSource"] = f"{base}/intro.mp4"
            entry["branchASource"] = f"{base}/branch_a.mp4"
            entry["branchBSource"] = f"{base}/branch_b.mp4"

        episodes_out.append(entry)

    catalog = {
        "schemaVersion": 1,
        "seriesTitle": plan["seriesTitle"],
        "updatedAt": dt.date.today().isoformat(),
        "episodes": episodes_out,
    }
    cat_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    playable_cnt = sum(1 for e in episodes_out if e["playable"])
    print(f"  [feed] catalog.json updated ({playable_cnt}/{len(episodes_out)} playable)")
    return cat_path


def prepare_feed_checkout(repo: str, branch: str, workdir: Path) -> None:
    remote_url = f"https://github.com/{repo}.git"
    run(["git", "init"], cwd=workdir)
    run(["git", "remote", "add", "origin", remote_url], cwd=workdir)
    ls_res = subprocess.run(
        ["git", "ls-remote", "--exit-code", "--heads", "origin", branch],
        cwd=str(workdir), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    if ls_res.returncode == 0:
        print(f"  [git] Fetching existing branch {branch} from {repo} ...")
        run(["git", "fetch", "--depth", "1", "origin", branch], cwd=workdir)
        run(["git", "checkout", "-B", branch, "FETCH_HEAD"], cwd=workdir)
    else:
        print(f"  [git] Creating new orphan branch {branch} for {repo} ...")
        run(["git", "checkout", "--orphan", branch], cwd=workdir)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", type=int, default=None, help="Episode number to encode & publish")
    parser.add_argument("--apk", type=str, default=None, help="Path to signed APK to publish as latest")
    parser.add_argument("--repo", default="vddinh89/video-man")
    parser.add_argument("--feed-branch", default="tv-feed")
    args = parser.parse_args()

    if args.episode is None and not args.apk:
        raise SystemExit("Provide --episode N and/or --apk <path>")
    if args.feed_branch in ("main", "master", "kids-series-engine"):
        raise SystemExit(f"Refusing to overwrite code branch '{args.feed_branch}'!")

    ep_meta = None
    tl = None
    if args.episode is not None:
        plan = json.loads(SERIES_PLAN.read_text(encoding="utf-8"))
        ep_meta = next((e for e in plan["episodes"] if int(e["episode"]) == args.episode), None)
        if not ep_meta:
            raise SystemExit(f"Episode {args.episode} not found in {SERIES_PLAN}")
        ep_pad = f"{args.episode:02d}"
        tl = json.loads((OUT_KIDS / f"tap-{ep_pad}" / "timeline.json").read_text(encoding="utf-8"))

    apk_path = Path(args.apk).resolve() if args.apk else None
    if apk_path and not apk_path.exists():
        raise FileNotFoundError(f"APK not found: {apk_path}")

    workdir = Path(tempfile.mkdtemp(prefix="video-man-tv-feed-"))
    try:
        prepare_feed_checkout(args.repo, args.feed_branch, workdir)

        # Ensure git identity matches repo config
        name = subprocess.check_output(["git", "config", "user.name"], cwd=str(ROOT), text=True).strip() or "vddinh89"
        email = subprocess.check_output(["git", "config", "user.email"], cwd=str(ROOT), text=True).strip() or "vddinh89@users.noreply.github.com"
        run(["git", "config", "user.name", name], cwd=workdir)
        run(["git", "config", "user.email", email], cwd=workdir)

        # Ensure static Pages files always exist on tv-feed
        (workdir / ".nojekyll").write_text("", encoding="utf-8")
        shutil.copy2(PRIVACY_SRC, workdir / "privacy-policy.html")
        (workdir / "index.html").write_text(landing_html(args.repo, args.feed_branch), encoding="utf-8")

        commit_parts = []
        if args.episode is not None and ep_meta is not None and tl is not None:
            ep_pad = f"{args.episode:02d}"
            print(f"Encoding Episode {ep_pad} ({ep_meta['title']}) for TV feed ...")
            encode_episode_clips(args.episode, ep_meta, tl, workdir / "episodes" / f"tap-{ep_pad}")
            commit_parts.append(f"Episode {ep_pad}")

        cat_path = update_catalog(workdir, args.repo, args.feed_branch, args.episode, tl)
        OUT_TV.mkdir(parents=True, exist_ok=True)
        shutil.copy2(cat_path, OUT_TV / "feed-catalog.json")

        if apk_path:
            apk_dir = workdir / "apk"
            apk_dir.mkdir(parents=True, exist_ok=True)
            dst_apk = apk_dir / "ChuDauHop-TuLap-TV-latest.apk"
            shutil.copy2(apk_path, dst_apk)
            print(f"  [apk]  {dst_apk.name} ({dst_apk.stat().st_size / (1024*1024):.2f} MB)")
            commit_parts.append(apk_path.name)

        run(["git", "add", "-A"], cwd=workdir)
        status = subprocess.check_output(["git", "status", "--porcelain"], cwd=str(workdir), text=True).strip()
        if not status:
            print("No changes to commit on tv-feed.")
        else:
            msg = "Update TV feed: " + (", ".join(commit_parts) if commit_parts else "catalog/site files")
            run(["git", "commit", "-m", msg], cwd=workdir)
            run(["git", "push", "origin", args.feed_branch], cwd=workdir)
            sha = subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=str(workdir), text=True).strip()
            print(f"SUCCESS: Pushed to {args.repo}@{args.feed_branch} ({sha})")
            print(f"Feed URL: https://raw.githubusercontent.com/{args.repo}/{args.feed_branch}/catalog.json")
    finally:
        if workdir.exists():
            shutil.rmtree(workdir)


if __name__ == "__main__":
    main()
