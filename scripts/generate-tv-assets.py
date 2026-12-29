#!/usr/bin/env python3
"""Generate offline Episode 1 clips, SFX, Leanback/Play Store graphics, and catalog.json for the Android TV app."""
import base64
import json
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
EP1_DIR = ROOT / "output" / "kids" / "tap-01"
AUDIO_KIDS = ROOT / "assets" / "audio" / "kids"
SERIES_PLAN = ROOT / "episodes" / "series_plan.json"

APP_MAIN = ROOT / "tv-app" / "app" / "src" / "main"
EP_OUT = APP_MAIN / "assets" / "episodes" / "tap-01"
SFX_OUT = APP_MAIN / "assets" / "sfx"
RES_DIR = APP_MAIN / "res"
STORE_OUT = ROOT / "tv-app" / "store-assets"


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True)


def data_uri(path: Path, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def build_offline_ep1_clips(tl: dict) -> None:
    EP_OUT.mkdir(parents=True, exist_ok=True)
    full_mp4 = EP1_DIR / "tap-01-bi-mat-5-phut-nua-full.mp4"
    part1_m4a = EP1_DIR / "part1_web.m4a"
    branch_a_src = EP1_DIR / "tap-01-02-ket-qua-A.mp4"
    branch_b_src = EP1_DIR / "tap-01-03-ket-qua-B.mp4"
    choice_end = float(tl["acts"]["choice"]["end"])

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
        str(EP_OUT / "intro.mp4"),
    ])

    for src, dst in [(branch_a_src, EP_OUT / "branch_a.mp4"), (branch_b_src, EP_OUT / "branch_b.mp4")]:
        run([
            "ffmpeg", "-v", "error", "-y",
            "-i", str(src),
            "-vf", "scale=1280:720",
            "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p", "-g", "24",
            "-c:a", "copy", "-movflags", "+faststart",
            str(dst),
        ])

    total_mb = 0.0
    for name in ("intro.mp4", "branch_a.mp4", "branch_b.mp4"):
        p = EP_OUT / name
        mb = p.stat().st_size / (1024 * 1024)
        total_mb += mb
        out = subprocess.check_output([
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-show_entries", "stream=codec_name,width,height,sample_rate,channels",
            "-of", "csv=p=0", str(p),
        ], text=True).strip().replace("\n", " | ")
        print(f"  [clip] {name:14s} {mb:5.2f} MB  ({out})")
    print(f"  [clip] total offline Ep1: {total_mb:.2f} MB")


def build_sfx() -> None:
    SFX_OUT.mkdir(parents=True, exist_ok=True)
    pluck = AUDIO_KIDS / "pluck_001.ogg"
    confirm = AUDIO_KIDS / "confirmation_002.ogg"

    run([
        "ffmpeg", "-v", "error", "-y", "-i", str(pluck),
        "-af", "atrim=0:0.14,volume=0.45",
        "-ac", "1", "-ar", "22050", "-c:a", "pcm_s16le",
        str(SFX_OUT / "focus.wav"),
    ])
    run([
        "ffmpeg", "-v", "error", "-y", "-i", str(confirm),
        "-af", "atrim=0:0.35,volume=0.65",
        "-ac", "1", "-ar", "22050", "-c:a", "pcm_s16le",
        str(SFX_OUT / "select.wav"),
    ])
    run([
        "ffmpeg", "-v", "error", "-y", "-i", str(confirm),
        "-af", "asetrate=22050*1.12,aresample=22050,atrim=0:0.65,volume=0.75",
        "-ac", "1", "-ar", "22050", "-c:a", "pcm_s16le",
        str(SFX_OUT / "star.wav"),
    ])
    for name in ("focus.wav", "select.wav", "star.wav"):
        kb = (SFX_OUT / name).stat().st_size / 1024
        print(f"  [sfx]  {name:14s} {kb:5.1f} KB")


def build_thumb() -> None:
    draw_nodpi = RES_DIR / "drawable-nodpi"
    draw_nodpi.mkdir(parents=True, exist_ok=True)
    src = EP1_DIR / "thumbnail.png"
    dst = draw_nodpi / "thumb_tap_01.jpg"
    run([
        "ffmpeg", "-v", "error", "-y", "-i", str(src),
        "-vf", "scale=640:360:flags=lanczos",
        "-q:v", "3",
        str(dst),
    ])
    print(f"  [img]  {dst.name:28s} {dst.stat().st_size / 1024:5.1f} KB (640x360)")


def render_html_png(page, html_text: str, width: int, height: int, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    page.set_viewport_size({"width": width, "height": height})
    page.set_content(html_text, wait_until="load")
    page.screenshot(path=str(out_path), type="png", omit_background=False)
    print(f"  [img]  {out_path.name:28s} {out_path.stat().st_size / 1024:5.1f} KB ({width}x{height})")


def build_graphics() -> None:
    STORE_OUT.mkdir(parents=True, exist_ok=True)
    thumb_uri = data_uri(EP1_DIR / "thumbnail.png", "image/png")
    intro_uri = data_uri(EP1_DIR / "smoke" / "01_intro.png", "image/png")

    # A9 character icon: white beveled cube head, 2 angled black V tufts, 2 flat black square eyes ONLY (NO nose, NO mouth!)
    icon_html = """<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  width: 512px; height: 512px; overflow: hidden;
  background: radial-gradient(circle at 30% 25%, #5ce1ff 0%, #228be6 55%, #1864ab 100%);
  display: flex; align-items: center; justify-content: center;
  position: relative; font-family: "Noto Sans", sans-serif;
}
.ring {
  position: absolute; width: 432px; height: 432px; border-radius: 96px;
  border: 10px solid rgba(255, 224, 102, 0.45);
  box-shadow: inset 0 0 60px rgba(255,255,255,0.22);
}
.star-top {
  position: absolute; top: 34px; right: 44px;
  width: 98px; height: 98px; filter: drop-shadow(0 8px 14px rgba(0,0,0,0.28));
}
.sparkle {
  position: absolute; bottom: 52px; left: 46px;
  width: 48px; height: 48px; opacity: 0.92;
}
.head-wrap {
  position: relative; margin-top: 46px;
  display: flex; flex-direction: column; align-items: center;
}
.tufts {
  position: relative; width: 120px; height: 62px; margin-bottom: -14px; z-index: 2;
}
.tuft {
  position: absolute; bottom: 0; width: 22px; height: 64px;
  background: #141419; border-radius: 7px;
  transform-origin: bottom center;
}
.tuft.l { left: 38px; transform: rotate(-28deg); }
.tuft.r { right: 38px; transform: rotate(28deg); }
.cube-head {
  width: 248px; height: 226px; border-radius: 36px;
  background: linear-gradient(155deg, #ffffff 0%, #f4f6fa 68%, #dfe5f0 100%);
  border: 6px solid #e6ebf2;
  box-shadow: 0 22px 42px rgba(10, 26, 56, 0.36), inset 0 -10px 0 rgba(190, 202, 222, 0.55);
  display: flex; align-items: center; justify-content: center; gap: 60px;
}
.eye {
  width: 34px; height: 50px; border-radius: 6px;
  background: #121218;
}
.collar-bar {
  margin-top: 12px; padding: 6px 24px; border-radius: 999px;
  background: linear-gradient(90deg, #ff922b, #ffd43b);
  color: #261b08; font-size: 24px; font-weight: 900; letter-spacing: 1px;
  border: 4px solid #fff9db;
  box-shadow: 0 8px 18px rgba(0,0,0,0.24);
}
</style></head><body>
  <div class="ring"></div>
  <svg class="star-top" viewBox="0 0 100 100">
    <polygon points="50,6 63,34 94,38 71,59 77,90 50,74 23,90 29,59 6,38 37,34"
             fill="#FFD43B" stroke="#FFF9DB" stroke-width="5" stroke-linejoin="round"/>
  </svg>
  <svg class="sparkle" viewBox="0 0 60 60">
    <polygon points="30,4 36,24 56,30 36,36 30,56 24,36 4,30 24,24" fill="#FFF3BF"/>
  </svg>
  <div class="head-wrap">
    <div class="tufts"><div class="tuft l"></div><div class="tuft r"></div></div>
    <div class="cube-head"><div class="eye"></div><div class="eye"></div></div>
    <div class="collar-bar">TV · TỰ LẬP</div>
  </div>
</body></html>"""

    banner_1280_html = f"""<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><style>
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1280px; height: 720px; overflow: hidden;
  position: relative; font-family: "Noto Sans", sans-serif;
  background: #141226;
}}
.bg {{
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: 64% 52%;
  transform: scale(1.26); transform-origin: 64% 52%;
}}
.scrim {{
  position: absolute; inset: 0;
  background: linear-gradient(95deg, rgba(16, 20, 48, 0.96) 0%, rgba(16, 20, 48, 0.84) 44%, rgba(16, 20, 48, 0.16) 78%, rgba(16, 20, 48, 0.30) 100%);
}}
.content {{
  position: absolute; left: 72px; top: 112px; width: 700px; color: #fff;
}}
.badge {{
  display: inline-block; padding: 10px 26px; border-radius: 999px;
  background: linear-gradient(90deg, #ff922b, #ffd43b);
  color: #261b08; font-size: 24px; font-weight: 900; letter-spacing: 1.5px;
  border: 3px solid #fff9db; margin-bottom: 24px;
  box-shadow: 0 8px 22px rgba(0,0,0,0.34);
}}
h1 {{
  font-size: 74px; line-height: 1.08; font-weight: 900;
  text-shadow: 0 8px 22px rgba(0,0,0,0.48);
  color: #ffffff;
}}
h1 .gold {{ color: #ffe066; }}
.sub {{
  margin-top: 22px; font-size: 29px; font-weight: 700; color: #d0ebff;
  white-space: nowrap;
  text-shadow: 0 4px 12px rgba(0,0,0,0.45);
}}
.chips {{
  margin-top: 34px; display: flex; gap: 16px; flex-wrap: nowrap;
}}
.chip {{
  padding: 13px 26px; border-radius: 18px; white-space: nowrap;
  font-size: 24px; font-weight: 800; color: #fff;
  box-shadow: 0 8px 18px rgba(0,0,0,0.30);
}}
.chip-a {{ background: #0ca678; border: 3px solid #ffe066; }}
.chip-b {{ background: #7048e8; border: 3px solid #ffd8a8; }}
</style></head><body>
  <img class="bg" src="{thumb_uri}" />
  <div class="scrim"></div>
  <div class="content">
    <div class="badge">★ PHIM TƯƠNG TÁC TV CHO BÉ ★</div>
    <h1>Chú Đầu Hộp<br/><span class="gold">&amp; Bé Cún Vàng</span></h1>
    <div class="sub">Phiêu Lưu Tự Lập · Chọn A/B bằng Remote</div>
    <div class="chips">
      <div class="chip chip-a">◀ CHỌN A: Tự lập</div>
      <div class="chip chip-b">CHỌN B: Thử xem sao ▶</div>
    </div>
  </div>
</body></html>"""

    feature_1024_html = f"""<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><style>
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1024px; height: 500px; overflow: hidden;
  position: relative; font-family: "Noto Sans", sans-serif;
  background: #141226;
}}
.bg {{
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: 66% 54%;
  transform: scale(1.26); transform-origin: 66% 54%;
}}
.scrim {{
  position: absolute; inset: 0;
  background: linear-gradient(96deg, rgba(16, 20, 48, 0.96) 0%, rgba(16, 20, 48, 0.80) 48%, rgba(16, 20, 48, 0.14) 84%);
}}
.content {{
  position: absolute; left: 52px; top: 72px; width: 740px; color: #fff;
}}
.badge {{
  display: inline-block; padding: 7px 20px; border-radius: 999px;
  background: linear-gradient(90deg, #ff922b, #ffd43b);
  color: #261b08; font-size: 18px; font-weight: 900; letter-spacing: 1px;
  border: 2.5px solid #fff9db; margin-bottom: 18px;
}}
h1 {{
  font-size: 56px; line-height: 1.08; font-weight: 900;
  text-shadow: 0 6px 18px rgba(0,0,0,0.45);
}}
h1 .gold {{ color: #ffe066; }}
.sub {{
  margin-top: 16px; font-size: 24px; font-weight: 700; color: #d0ebff;
  white-space: nowrap;
}}
.pills {{
  margin-top: 28px; display: flex; gap: 12px; flex-wrap: nowrap;
}}
.pill {{
  padding: 10px 20px; border-radius: 999px; white-space: nowrap;
  background: rgba(20, 24, 52, 0.72); border: 2px solid #ffe066;
  font-size: 18px; font-weight: 800; color: #fff9db;
}}
</style></head><body>
  <img class="bg" src="{intro_uri}" />
  <div class="scrim"></div>
  <div class="content">
    <div class="badge">PHIÊU LƯU TỰ LẬP · ANDROID TV</div>
    <h1>Chú Đầu Hộp<br/><span class="gold">&amp; Bé Cún Vàng</span></h1>
    <div class="sub">Gọn gàng · Chăm chỉ · Sạch sẽ · Ham học hỏi</div>
    <div class="pills">
      <div class="pill">🎮 Chọn A / B</div>
      <div class="pill">⭐ Ngôi Sao Tự Lập</div>
      <div class="pill">🔒 Không Quảng Cáo</div>
    </div>
  </div>
</body></html>"""

    icon_512 = STORE_OUT / "icon_512.png"
    banner_1280 = STORE_OUT / "tv_banner_1280x720.png"
    feature_1024 = STORE_OUT / "feature_graphic_1024x500.png"
    banner_320 = RES_DIR / "drawable-xhdpi" / "tv_banner.png"

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
        page = browser.new_page()
        render_html_png(page, icon_html, 512, 512, icon_512)
        render_html_png(page, banner_1280_html, 1280, 720, banner_1280)
        render_html_png(page, feature_1024_html, 1024, 500, feature_1024)
        browser.close()

    # Exact 320x180 Leanback TV launcher banner
    banner_320.parent.mkdir(parents=True, exist_ok=True)
    run([
        "ffmpeg", "-v", "error", "-y", "-i", str(banner_1280),
        "-vf", "scale=320:180:flags=lanczos",
        str(banner_320),
    ])
    print(f"  [img]  {banner_320.name:28s} {banner_320.stat().st_size / 1024:5.1f} KB (320x180)")

    # Launcher mipmaps
    for density, sz in [("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)]:
        dst = RES_DIR / f"mipmap-{density}" / "ic_launcher.png"
        dst.parent.mkdir(parents=True, exist_ok=True)
        run([
            "ffmpeg", "-v", "error", "-y", "-i", str(icon_512),
            "-vf", f"scale={sz}:{sz}:flags=lanczos",
            str(dst),
        ])
    print("  [img]  mipmap ic_launcher.png generated (mdpi..xxxhdpi)")


def build_catalog(tl: dict) -> None:
    plan = json.loads(SERIES_PLAN.read_text(encoding="utf-8"))
    episodes = []
    for ep in plan["episodes"]:
        num = int(ep["episode"])
        bgm = ep.get("bgm", "bgm-carefree.mp3")
        bgm_title = "Carefree" if "carefree" in bgm else "Easy Lemon"
        is_ep1 = (num == 1)
        episodes.append({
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
            "durationSec": int(round(tl["totalDuration"])) if is_ep1 else 70,
            "playable": is_ep1,
            "thumbDrawable": "thumb_tap_01" if is_ep1 else "",
            "introSource": "asset://episodes/tap-01/intro.mp4" if is_ep1 else "",
            "branchASource": "asset://episodes/tap-01/branch_a.mp4" if is_ep1 else "",
            "branchBSource": "asset://episodes/tap-01/branch_b.mp4" if is_ep1 else "",
        })

    catalog = {
        "schemaVersion": 1,
        "seriesTitle": plan["seriesTitle"],
        "updatedAt": "2026-12-29",
        "episodes": episodes,
    }
    out_cat = APP_MAIN / "assets" / "catalog.json"
    out_cat.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(catalog, ensure_ascii=False, indent=2) + "\n"
    out_cat.write_text(text, encoding="utf-8")

    # Template remote JSON showing HTTPS schema for future daily episodes
    STORE_OUT.mkdir(parents=True, exist_ok=True)
    template = {
        "schemaVersion": 1,
        "seriesTitle": plan["seriesTitle"],
        "updatedAt": "2026-12-29",
        "episodes": [
            {
                "episode": 2,
                "slug": episodes[1]["slug"],
                "title": episodes[1]["title"],
                "habit": episodes[1]["habit"],
                "dilemma": episodes[1]["dilemma"],
                "room": episodes[1]["room"],
                "badgeTitle": episodes[1]["badgeTitle"],
                "moralSummary": episodes[1]["moralSummary"],
                "choiceALabel": episodes[1]["choiceALabel"],
                "choiceBLabel": episodes[1]["choiceBLabel"],
                "bgmCredit": episodes[1]["bgmCredit"],
                "durationSec": 70,
                "playable": True,
                "thumbUrl": "https://your-cdn.example.com/tap-02/thumbnail.jpg",
                "introSource": "https://your-cdn.example.com/tap-02/intro.mp4",
                "branchASource": "https://your-cdn.example.com/tap-02/branch_a.mp4",
                "branchBSource": "https://your-cdn.example.com/tap-02/branch_b.mp4",
            }
        ],
    }
    (STORE_OUT / "tv-catalog-template.json").write_text(
        json.dumps(template, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"  [json] catalog.json written ({len(episodes)} episodes, Ep 1 offline playable)")


def main() -> None:
    tl = json.loads((EP1_DIR / "timeline.json").read_text(encoding="utf-8"))
    print("Generating Android TV assets & catalog ...")
    build_offline_ep1_clips(tl)
    build_sfx()
    build_thumb()
    build_graphics()
    build_catalog(tl)
    print("Done!")


if __name__ == "__main__":
    main()
