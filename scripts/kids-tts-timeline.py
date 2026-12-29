#!/usr/bin/env python3
"""Synthesize energetic youthful male Vietnamese narration for any episode in episodes/series_plan.json
and generate output/kids/tap-NN/timeline.json + current_timeline.json + tap-NN.srt.
"""
import argparse
import asyncio
import json
import shutil
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
PLAN_PATH = ROOT / "episodes" / "series_plan.json"
OUT_BASE = ROOT / "output" / "kids"


def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(path),
        ],
        text=True,
    ).strip()
    return float(out)


async def synth_one(text: str, voice: str, rate: str, pitch: str, out_mp3: Path) -> None:
    last_err = None
    for attempt in range(1, 5):
        try:
            comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
            with open(out_mp3, "wb") as f:
                async for chunk in comm.stream():
                    if chunk.get("type") == "audio":
                        f.write(chunk["data"])
            if out_mp3.exists() and out_mp3.stat().st_size > 2048:
                return
        except Exception as e:
            last_err = e
            print(f"[warn] attempt={attempt} failed: {e}", file=sys.stderr)
            await asyncio.sleep(1.5 * attempt)
    raise RuntimeError(f"edge-tts failed for {text!r}: {last_err}")


def convert_trim(mp3: Path, wav: Path) -> float:
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y", "-i", str(mp3),
            "-ar", "48000", "-ac", "1",
            "-af", (
                "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,"
                "areverse,"
                "silenceremove=start_periods=1:start_silence=0.06:start_threshold=-45dB,"
                "areverse"
            ),
            "-c:a", "pcm_s16le", str(wav),
        ],
        check=True,
    )
    return ffprobe_duration(wav)


def split_captions(seg_start: float, seg_dur: float, parts: list[str]) -> list[dict]:
    for p in parts:
        wc = len(p.split())
        assert wc < 12, f"Caption too long ({wc} words): {p}"
    if len(parts) == 1:
        return [{"start": round(seg_start, 3), "end": round(seg_start + seg_dur + 0.14, 3), "text": parts[0]}]
    weights = [max(1, len(p.replace(" ", ""))) for p in parts]
    tw = sum(weights)
    out = []
    cur = seg_start
    for i, (txt, w) in enumerate(zip(parts, weights)):
        d = seg_dur * (w / tw)
        end = cur + d + (0.14 if i == len(parts) - 1 else 0.0)
        out.append({"start": round(cur, 3), "end": round(end, 3), "text": txt})
        cur += d
    return out


def fmt_srt(sec: float) -> str:
    ms = int(round(max(0.0, sec) * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", type=int, required=True)
    args = parser.parse_args()

    plan = json.loads(PLAN_PATH.read_text(encoding="utf-8"))
    ep = next((e for e in plan["episodes"] if e["episode"] == args.episode), None)
    if not ep:
        raise SystemExit(f"Episode {args.episode} not found in {PLAN_PATH}")

    ep_pad = f"{ep['episode']:02d}"
    ep_dir = OUT_BASE / f"tap-{ep_pad}"
    tts_dir = ep_dir / "tts"
    tts_dir.mkdir(parents=True, exist_ok=True)

    voice = plan.get("voice", "vi-VN-NamMinhNeural")
    rate = plan.get("rate", "+2%")
    pitch = plan.get("pitch", "+4Hz")

    order = [
        "intro", "hook", "dilemma", "choice_prompt",
        "branch_b", "branch_b_lesson",
        "branch_a", "branch_a_reward",
        "moral", "takeaway",
    ]
    active_order = [k for k in order if k in ep["lines"]]
    durs = {}
    wavs = {}
    for key in active_order:
        mp3 = tts_dir / f"{key}.mp3"
        wav = tts_dir / f"{key}.wav"
        await synth_one(ep["lines"][key]["text"], voice, rate, pitch, mp3)
        durs[key] = convert_trim(mp3, wav)
        wavs[key] = str(wav.relative_to(ROOT))
        print(f"  {key:16s} ({voice}): {durs[key]:.3f}s")

    # Compute rich interactive episode acts (24 fps, ~75-85s full with moral closing)
    hook_start = 0.0
    cur = 0.55
    starts = {}
    if "intro" in durs:
        starts["intro"] = round(cur, 3)
        cur = starts["intro"] + durs["intro"] + 0.55
    starts["hook"] = round(cur, 3)
    cur = starts["hook"] + durs["hook"] + 0.50
    starts["dilemma"] = round(cur, 3)
    choice_start = round(max(14.5 if "intro" in durs else 9.2, starts["dilemma"] + durs["dilemma"] + 0.85), 3)

    starts["choice_prompt"] = round(choice_start + 0.30, 3)
    countdown_start = round(max(choice_start + 2.0, starts["choice_prompt"] + durs["choice_prompt"] + 0.15), 3)
    branch_b_start = round(countdown_start + 5.15, 3)

    starts["branch_b"] = round(branch_b_start + 0.50, 3)
    b_end_vo = starts["branch_b"] + durs["branch_b"]
    if "branch_b_lesson" in durs:
        starts["branch_b_lesson"] = round(b_end_vo + 0.55, 3)
        b_end_vo = starts["branch_b_lesson"] + durs["branch_b_lesson"]
    branch_a_start = round(max(branch_b_start + (12.0 if "branch_b_lesson" in durs else 8.0), b_end_vo + 1.35), 3)

    starts["branch_a"] = round(branch_a_start + 0.55, 3)
    a_end_vo = starts["branch_a"] + durs["branch_a"]
    if "branch_a_reward" in durs:
        starts["branch_a_reward"] = round(a_end_vo + 0.55, 3)
        a_end_vo = starts["branch_a_reward"] + durs["branch_a_reward"]
    moral_start = round(max(branch_a_start + (13.0 if "branch_a_reward" in durs else 9.0), a_end_vo + 1.45), 3)

    if "moral" in durs:
        starts["moral"] = round(moral_start + 0.55, 3)
        takeaway_start = round(max(moral_start + 11.0, starts["moral"] + durs["moral"] + 1.25), 3)
    else:
        takeaway_start = moral_start

    starts["takeaway"] = round(takeaway_start + 0.45, 3)
    total_dur = round(max(takeaway_start + 6.5, starts["takeaway"] + durs["takeaway"] + 1.40), 3)

    clip1_join = round(branch_b_start - 0.40, 3)  # just before Full MP4 fades out #choice-overlay at branch_b_start - 0.35
    clip1_total_dur = round(max(27.0, branch_b_start + 8.5), 3)  # guaranteed >= 27.0s (> 25.0s YouTube End Screen minimum; >= 8.5s End Screen hold)

    vo_lines = []
    captions = []
    for key in active_order:
        st = starts[key]
        du = round(durs[key], 3)
        vo_lines.append({
            "id": key,
            "text": ep["lines"][key]["text"],
            "wav": wavs[key],
            "start": st,
            "end": round(st + du, 3),
            "duration": du,
        })
        captions.extend(split_captions(st, du, ep["lines"][key]["captions"]))

    for i in range(len(captions) - 1):
        if captions[i]["end"] > captions[i + 1]["start"] - 0.04:
            captions[i]["end"] = round(captions[i + 1]["start"] - 0.04, 3)

    # Verify zero VO overlap
    for i in range(len(vo_lines) - 1):
        assert vo_lines[i]["end"] <= vo_lines[i + 1]["start"] + 0.01, (
            f"VO overlap {vo_lines[i]['id']} -> {vo_lines[i+1]['id']}"
        )

    tl = {
        "episode": ep["episode"],
        "slug": ep["slug"],
        "title": ep["title"],
        "habit": ep["habit"],
        "dilemma": ep["dilemma"],
        "room": ep["room"],
        "bgm": ep["bgm"],
        "wallSign": ep["wallSign"],
        "choiceA": ep["choiceA"],
        "choiceB": ep["choiceB"],
        "branchBLabel": ep["branchBLabel"],
        "branchALabel": ep["branchALabel"],
        "badgeTitle": ep["badgeTitle"],
        "moralSummary": ep.get("moralSummary", ep["badgeTitle"]),
        "fps": 24,
        "width": 1280,
        "height": 720,
        "voice": voice,
        "rate": rate,
        "pitch": pitch,
        "totalDuration": total_dur,
        "clip1EndScreen": {
            "joinStart": clip1_join,
            "holdStart": branch_b_start,
            "totalDuration": clip1_total_dur,
            "endScreenWindowStart": round(branch_b_start, 3),
            "endScreenWindowDuration": round(clip1_total_dur - branch_b_start, 3),
        },
        "acts": {
            "hook": {"start": hook_start, "end": choice_start},
            "choice": {"start": choice_start, "countdownStart": countdown_start, "end": branch_b_start},
            "branchB": {"start": branch_b_start, "end": branch_a_start},
            "branchA": {"start": branch_a_start, "end": moral_start},
            "moral": {"start": moral_start, "end": takeaway_start},
            "takeaway": {"start": takeaway_start, "end": total_dur},
        },
        "vo": vo_lines,
        "captions": captions,
    }

    tl_path = ep_dir / "timeline.json"
    tl_path.write_text(json.dumps(tl, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    shutil.copy2(tl_path, OUT_BASE / "current_timeline.json")

    srt_path = ep_dir / f"tap-{ep_pad}.srt"
    srt = [f"{i}\n{fmt_srt(c['start'])} --> {fmt_srt(c['end'])}\n{c['text']}\n" for i, c in enumerate(captions, 1)]
    srt_path.write_text("\n".join(srt), encoding="utf-8")

    print(f"\nEpisode {ep_pad} ({ep['title']}) timeline ready: {total_dur:.2f}s ({int(round(total_dur*24))} frames @ 24fps)")
    for name, val in tl["acts"].items():
        print(f"  {name:10s}: {val['start']:.2f}s -> {val['end']:.2f}s ({val['end']-val['start']:.2f}s)")
    es = tl["clip1EndScreen"]
    print(
        f"  clip1 ES  : 0.00s -> {es['totalDuration']:.2f}s "
        f"({int(round(es['totalDuration']*24))} frames, "
        f"End Screen window {es['endScreenWindowStart']:.2f}s -> {es['totalDuration']:.2f}s = {es['endScreenWindowDuration']:.2f}s)"
    )


if __name__ == "__main__":
    asyncio.run(main())
