#!/usr/bin/env python3
"""Package all 6 deliverables for a kids interactive voxel episode:
  1. tap-NN-<slug>-full.mp4             (1280x720 24fps complete interactive quiz MP4)
  2. tap-NN-01-cau-chuyen-va-chon.mp4   (Act 1 + Act 2 for YouTube End Screen)
  3. tap-NN-02-ket-qua-A.mp4            (Act 3A + Act 4 Takeaway)
  4. tap-NN-03-ket-qua-B.mp4            (Act 3B Funny Consequence)
  5. tap-NN-tuong-tac.html              (100% self-contained clickable offline HTML5 player!)
  6. CREDITS.md                         (Full CC BY 4.0 & CC0 1.0 attributions)
Also extracts thumbnail.png and contact_sheet.png from the encoded full MP4.
"""
import argparse
import base64
import html
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_BASE = ROOT / "output" / "kids"


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True)


def b64_mp4(path: Path) -> str:
    return "data:video/mp4;base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def encode_clip(frames_dir: Path, start_idx: int, count: int, fps: int, audio_path: Path, out_mp4: Path, title: str, comment: str) -> None:
    run([
        "ffmpeg", "-v", "error", "-y",
        "-framerate", str(fps), "-start_number", str(start_idx),
        "-i", str(frames_dir / "frame_%05d.jpg"),
        "-i", str(audio_path),
        "-frames:v", str(count),
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "copy", "-shortest", "-movflags", "+faststart",
        "-metadata", f"title={title}",
        "-metadata", f"comment={comment}",
        str(out_mp4),
    ])


def encode_web_copy(src_mp4: Path, dst_mp4: Path) -> None:
    run([
        "ffmpeg", "-v", "error", "-y", "-i", str(src_mp4),
        "-vf", "scale=640:360",
        "-c:v", "libx264", "-preset", "fast", "-crf", "28", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "72k", "-ar", "44100", "-ac", "1",
        "-movflags", "+faststart",
        str(dst_mp4),
    ])


def build_interactive_html(tl: dict, p1_b64: str, pA_b64: str, pB_b64: str, out_html: Path) -> None:
    ep_pad = f"{tl['episode']:02d}"
    title_esc = html.escape(tl["title"])
    a_lbl = html.escape(f"{tl['choiceA']['icon']} {tl['choiceA']['label']}")
    b_lbl = html.escape(f"{tl['choiceB']['icon']} {tl['choiceB']['label']}")
    badge_esc = html.escape(tl["badgeTitle"])

    page = f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tập {ep_pad}: {title_esc} — Bé Tự Chọn A hoặc B!</title>
  <style>
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{
      min-height: 100vh;
      background: linear-gradient(135deg, #dff5ff 0%, #fff4d6 100%);
      font-family: "Noto Sans", system-ui, -apple-system, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 18px;
      color: #242138;
    }}
    .wrap {{
      width: 100%;
      max-width: 960px;
      background: #ffffff;
      border-radius: 26px;
      padding: 18px;
      box-shadow: 0 18px 46px rgba(36, 33, 56, 0.16);
      border: 4px solid #ffd43b;
    }}
    .header {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 12px;
    }}
    .kicker {{
      display: inline-block;
      background: #ff9f1c;
      color: #fff;
      font-weight: 800;
      font-size: 12px;
      letter-spacing: 1.4px;
      padding: 4px 12px;
      border-radius: 999px;
      text-transform: uppercase;
    }}
    h1 {{ font-size: 22px; font-weight: 900; margin-top: 4px; color: #242138; }}
    .status-pill {{
      background: #e7f5ff;
      color: #1971c2;
      font-weight: 800;
      font-size: 14px;
      padding: 6px 14px;
      border-radius: 999px;
      border: 2px solid #74c0fc;
    }}
    .player-box {{
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      background: #141226;
      border-radius: 18px;
      overflow: hidden;
    }}
    video {{ width: 100%; height: 100%; display: block; object-fit: cover; }}
    .overlay {{
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(20, 18, 38, 0.56);
      gap: 16px;
      transition: opacity 0.25s ease;
    }}
    .overlay.hidden {{ opacity: 0; pointer-events: none; }}
    .prompt-title {{
      color: #ffe066;
      font-size: 24px;
      font-weight: 900;
      text-align: center;
      text-shadow: 0 3px 10px rgba(0,0,0,0.65);
    }}
    .btn-row {{
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      justify-content: center;
      width: 100%;
    }}
    button.choice-btn {{
      cursor: pointer;
      border: none;
      border-radius: 22px;
      padding: 16px 24px;
      min-width: 240px;
      max-width: 360px;
      font-size: 18px;
      font-weight: 800;
      color: #fff;
      box-shadow: 0 10px 24px rgba(0,0,0,0.32);
      transition: transform 0.15s ease;
    }}
    button.choice-btn:hover {{ transform: scale(1.05); }}
    button.btn-a {{
      background: linear-gradient(135deg, #12b886, #0ca678);
      border: 4px solid #ffe066;
    }}
    button.btn-b {{
      background: linear-gradient(135deg, #ff7b3b, #845ef7);
      border: 4px solid #ffd8a8;
    }}
    button.btn-play {{
      background: linear-gradient(135deg, #ffd43b, #ff922b);
      color: #261d08;
      border: 4px solid #fff9db;
    }}
    .controls {{
      margin-top: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
    }}
    .mini-btn {{
      cursor: pointer;
      border: 2px solid #dee2e6;
      background: #f8f9fa;
      color: #242138;
      font-weight: 700;
      font-size: 14px;
      padding: 8px 14px;
      border-radius: 12px;
    }}
    .mini-btn:hover {{ background: #ffe8a1; border-color: #fab005; }}
    .star-win {{
      background: linear-gradient(135deg, #ffd43b, #ffa94d);
      color: #2b1d08;
      padding: 10px 20px;
      border-radius: 999px;
      font-weight: 900;
      font-size: 18px;
      border: 3px solid #fff9db;
    }}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <div>
        <span class="kicker">TẬP {ep_pad} · CHÚ ĐẦU HỘP &amp; BÉ CÚN VÀNG</span>
        <h1>{title_esc}</h1>
      </div>
      <div class="status-pill" id="status">Sẵn sàng khám phá!</div>
    </div>

    <div class="player-box">
      <video id="vid" playsinline controls></video>

      <div class="overlay" id="start-ov">
        <div class="prompt-title">Bé sẵn sàng giúp Chú Đầu Hộp chưa?</div>
        <button class="choice-btn btn-play" id="btn-start">▶ Bắt đầu câu chuyện!</button>
      </div>

      <div class="overlay hidden" id="choice-ov">
        <div class="prompt-title">Bé chọn A hay B nào? Nhấn vào câu trả lời nhé!</div>
        <div class="btn-row">
          <button class="choice-btn btn-a" id="btn-pick-a"><strong>A:</strong> {a_lbl}</button>
          <button class="choice-btn btn-b" id="btn-pick-b"><strong>B:</strong> {b_lbl}</button>
        </div>
      </div>

      <div class="overlay hidden" id="end-ov">
        <div class="star-win" id="end-msg">★ {badge_esc} ★</div>
        <div class="btn-row">
          <button class="choice-btn btn-a" id="btn-try-other">Thử lựa chọn kia!</button>
          <button class="choice-btn btn-play" id="btn-replay">↺ Xem lại từ đầu</button>
        </div>
      </div>
    </div>

    <div class="controls">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="mini-btn" id="quick-intro">1. Mở đầu &amp; Chọn</button>
        <button class="mini-btn" id="quick-a">2. Xem kết quả A</button>
        <button class="mini-btn" id="quick-b">3. Xem kết quả B</button>
      </div>
      <div style="font-size:13px;color:#5c5f66;font-weight:600;">Nhật ký tự lập · Chăm chỉ · Gọn gàng · Sạch sẽ · Ham học hỏi</div>
    </div>
  </div>

  <script>
    const CLIPS = {{
      intro: "{p1_b64}",
      a: "{pA_b64}",
      b: "{pB_b64}"
    }};
    const vid = document.getElementById('vid');
    const status = document.getElementById('status');
    const startOv = document.getElementById('start-ov');
    const choiceOv = document.getElementById('choice-ov');
    const endOv = document.getElementById('end-ov');
    const endMsg = document.getElementById('end-msg');
    const tryOther = document.getElementById('btn-try-other');
    let stage = 'idle'; // idle | intro | a | b

    function hideAll() {{
      startOv.classList.add('hidden');
      choiceOv.classList.add('hidden');
      endOv.classList.add('hidden');
    }}

    function playClip(which) {{
      hideAll();
      stage = which;
      vid.src = CLIPS[which];
      vid.currentTime = 0;
      if (which === 'intro') status.textContent = 'Đang xem tình huống...';
      else if (which === 'a') status.textContent = 'Đang xem kết quả A ✨';
      else status.textContent = 'Đang xem kết quả B 🎮';
      const pr = vid.play();
      if (pr && pr.catch) pr.catch(() => {{}});
    }}

    vid.addEventListener('ended', () => {{
      if (stage === 'intro') {{
        choiceOv.classList.remove('hidden');
        status.textContent = 'Chờ bé chọn A hoặc B!';
      }} else if (stage === 'a') {{
        endMsg.textContent = '★ Chúc mừng bé đạt huy hiệu: {badge_esc}! ★';
        tryOther.textContent = 'Thử xem nếu chọn B thì sao?';
        tryOther.dataset.next = 'b';
        endOv.classList.remove('hidden');
        status.textContent = 'Hoàn thành nhánh A!';
      }} else if (stage === 'b') {{
        endMsg.textContent = 'Ôi hài quá! Thử chọn A để xem phép màu nhé!';
        tryOther.textContent = 'Chọn ngay phương án A ✨';
        tryOther.dataset.next = 'a';
        endOv.classList.remove('hidden');
        status.textContent = 'Hoàn thành nhánh B!';
      }}
    }});

    document.getElementById('btn-start').onclick = () => playClip('intro');
    document.getElementById('btn-pick-a').onclick = () => playClip('a');
    document.getElementById('btn-pick-b').onclick = () => playClip('b');
    document.getElementById('btn-replay').onclick = () => playClip('intro');
    tryOther.onclick = () => playClip(tryOther.dataset.next || 'a');
    document.getElementById('quick-intro').onclick = () => playClip('intro');
    document.getElementById('quick-a').onclick = () => playClip('a');
    document.getElementById('quick-b').onclick = () => playClip('b');

    // Expose deterministic state helper for automated testing
    window.__PLAYER__ = {{ getStage: () => stage, showChoice: () => {{ hideAll(); choiceOv.classList.remove('hidden'); }} }};
  </script>
</body>
</html>
"""
    out_html.write_text(page, encoding="utf-8")


def write_credits(tl: dict, out_md: Path) -> None:
    bgm_name = "Carefree" if "carefree" in tl["bgm"] else "Easy Lemon"
    ep_pad = f"{tl['episode']:02d}"
    md = f"""# Credits & Audio Licenses — Tập {ep_pad}: "{tl['title']}"

Series: **Chú Đầu Hộp & Bé Cún Vàng — Phiêu Lưu Tự Lập** (A9 · Voxel Sandbox, Vietnamese Interactive Kids)

## Background Music (CC BY 4.0)
- **"{bgm_name}"** — Kevin MacLeod (incompetech.com)
  - License: Creative Commons: By Attribution 4.0 License (http://creativecommons.org/licenses/by/4.0/)
  - Source: `doorlessai/stickman-video-director` bundled audio library (`audio/music/{tl['bgm']}`)
  - Changes made: Looped/trimmed excerpt, fade-in/out, ducking under Vietnamese narration, and synchronization with animation.

## Sound Effects (CC0 1.0 Public Domain)
- **Boing (`boing.flac`)** — Aeva (CC0 1.0)
- **Squeak (`squeak1.wav`)** — bart (CC0 1.0)
- **UI Ticks / Drops / Chimes (`pluck_001.ogg`, `bong_001.ogg`, `drop_002.ogg`, `confirmation_002.ogg`)** — Interface Sounds by Kenney (CC0 1.0)
- **Dog Barks (`dog_bark_1.wav`, `dog_bark_2.wav`)** — pauliuw (CC0 1.0)
- **Star Victory Fanfare** — Synthesized procedurally (Python/NumPy pentatonic fanfare).

## Narration & Visuals
- Vietnamese voiceover synthesized with Microsoft Edge Neural TTS (`{tl['voice']}`, rate `{tl['rate']}`, pitch `{tl['pitch']}`, studio vocal presence EQ).
- 3D voxel room rendered locally via Three.js (WebGL2) + Playwright + FFmpeg.
- Visual character style inspired by **A9: Voxel Sandbox** in [doorlessai/stickman-video-director](https://github.com/doorlessai/stickman-video-director) (MIT License).
"""
    out_md.write_text(md, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", type=int, required=True)
    args = parser.parse_args()

    ep_pad = f"{args.episode:02d}"
    ep_dir = OUT_BASE / f"tap-{ep_pad}"
    frames_dir = ep_dir / "frames"
    tl = json.loads((ep_dir / "timeline.json").read_text(encoding="utf-8"))
    fps = int(tl["fps"])
    total_frames = int(round(tl["totalDuration"] * fps))
    A = tl["acts"]

    # Validate frame integrity (allow dark ending fade frames >= 3000 bytes)
    missing, bad = [], []
    for i in range(total_frames):
        p = frames_dir / f"frame_{i:05d}.jpg"
        if not p.exists():
            missing.append(i)
            continue
        b = p.read_bytes()
        if len(b) < 3000 or not b.startswith(b"\xff\xd8") or not b.endswith(b"\xff\xd9"):
            bad.append((i, len(b)))
    assert not missing and not bad, f"Frame integrity failed: missing={len(missing)} bad={len(bad)} {bad[:5]}"
    print(f"Verified {total_frames}/{total_frames} valid JPEG frames.")

    bgm_label = "Carefree" if "carefree" in tl["bgm"] else "Easy Lemon"
    comment = f"Series: Chu Dau Hop & Be Cun Vang - Phieu Luu Tu Lap. Music: '{bgm_label}' by Kevin MacLeod (incompetech.com), CC BY 4.0."
    title_full = f"Tập {ep_pad}: {tl['title']} — Phiêu Lưu Tự Lập"

    full_mp4 = ep_dir / f"tap-{ep_pad}-{tl['slug']}-full.mp4"
    p1_mp4 = ep_dir / f"tap-{ep_pad}-01-cau-chuyen-va-chon.mp4"
    pA_mp4 = ep_dir / f"tap-{ep_pad}-02-ket-qua-A.mp4"
    pB_mp4 = ep_dir / f"tap-{ep_pad}-03-ket-qua-B.mp4"

    # Full MP4
    encode_clip(frames_dir, 0, total_frames, fps, ep_dir / "master_audio.m4a", full_mp4, title_full, comment)

    # Exact frame ranges for 3 interactive branch clips
    p1_start = 0
    p1_cnt = int(round(A["choice"]["end"] * fps))
    pB_start = int(round(A["branchB"]["start"] * fps))
    pB_cnt = int(round((A["branchB"]["end"] - A["branchB"]["start"]) * fps))
    pA_start = int(round(A["branchA"]["start"] * fps))
    pA_cnt = total_frames - pA_start

    encode_clip(frames_dir, p1_start, p1_cnt, fps, ep_dir / "part1_intro.m4a", p1_mp4, f"{title_full} (Mở đầu & Chọn)", comment)
    encode_clip(frames_dir, pA_start, pA_cnt, fps, ep_dir / "part2_branchA.m4a", pA_mp4, f"{title_full} (Kết quả A)", comment)
    encode_clip(frames_dir, pB_start, pB_cnt, fps, ep_dir / "part3_branchB.m4a", pB_mp4, f"{title_full} (Kết quả B)", comment)

    # Self-contained HTML5 clickable interactive player (640x360 embedded MP4 data URIs)
    web_dir = ep_dir / "web_tmp"
    web_dir.mkdir(exist_ok=True)
    w1, wA, wB = web_dir / "p1.mp4", web_dir / "pA.mp4", web_dir / "pB.mp4"
    encode_web_copy(p1_mp4, w1)
    encode_web_copy(pA_mp4, wA)
    encode_web_copy(pB_mp4, wB)
    out_html = ep_dir / f"tap-{ep_pad}-tuong-tac.html"
    build_interactive_html(tl, b64_mp4(w1), b64_mp4(wA), b64_mp4(wB), out_html)

    # Poster thumbnail & 4x3 contact sheet directly from encoded full MP4
    thumb_t = A["branchA"]["start"] + (A["branchA"]["end"] - A["branchA"]["start"]) * 0.80
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{thumb_t:.2f}", "-i", str(full_mp4), "-vframes", "1", str(ep_dir / "thumbnail.png")])
    run(["ffmpeg", "-v", "error", "-y", "-i", str(full_mp4), "-vf", f"fps=12/{tl['totalDuration']:.2f},scale=320:180,tile=4x3", "-frames:v", "1", str(ep_dir / "contact_sheet.png")])

    write_credits(tl, ep_dir / "CREDITS.md")

    # Summary & sizes
    for f in [full_mp4, p1_mp4, pA_mp4, pB_mp4, out_html, ep_dir / "CREDITS.md", ep_dir / "thumbnail.png", ep_dir / "contact_sheet.png"]:
        print(f"  {f.name:38s} {f.stat().st_size / (1024*1024):6.2f} MB")


if __name__ == "__main__":
    main()
