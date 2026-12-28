#!/usr/bin/env python3
"""Synthesize cozy Vietnamese female narration (Micro-POV / healing prose, zero real place names)
via edge-tts and generate output/timeline.json + output/pho-nho-len-den-a9-voxel.srt.
"""
import argparse
import asyncio
import json
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
TTS_DIR = ROOT / "output" / "tts"
OUT_TIMELINE = ROOT / "output" / "timeline.json"
OUT_SRT = ROOT / "output" / "pho-nho-len-den-a9-voxel.srt"

VOICES = ["vi-VN-NamMinhNeural"]
RATE = "+1%"
PITCH = "+4Hz"

SEGMENTS = [
    {
        "id": "line_1",
        "shot": 1,
        "text": "Chiều buông xuống phố nhỏ, tường vàng bắt đầu nhuộm hơi ấm.",
        "captions": [
            "Chiều buông xuống phố nhỏ,",
            "tường vàng bắt đầu nhuộm hơi ấm.",
        ],
    },
    {
        "id": "line_2",
        "shot": 2,
        "text": "Một chiếc đèn trên tay, cùng bé cún luôn lẽo đẽo theo sau.",
        "captions": [
            "Một chiếc đèn trên tay,",
            "cùng bé cún luôn lẽo đẽo theo sau.",
        ],
    },
    {
        "id": "line_3a",
        "shot": 3,
        "text": "Gửi chút hơi ấm vào góc quen...",
        "captions": ["Gửi chút hơi ấm vào góc quen..."],
    },
    {
        "id": "line_3b",
        "shot": 3,
        "text": "...gió mát khẽ qua, cả dãy đèn dịu dàng thức giấc.",
        "captions": [
            "...gió mát khẽ qua,",
            "cả dãy đèn dịu dàng thức giấc.",
        ],
    },
    {
        "id": "line_4",
        "shot": 4,
        "text": "Dưới giàn hoa giấy hồng, thời gian bỗng chẳng muốn vội nữa.",
        "captions": [
            "Dưới giàn hoa giấy hồng,",
            "thời gian bỗng chẳng muốn vội nữa.",
        ],
    },
    {
        "id": "line_5",
        "shot": 5,
        "text": "Có những tối chẳng cần đi xa, thế này thôi là đủ bình yên.",
        "captions": [
            "Có những tối chẳng cần đi xa,",
            "thế này thôi là đủ bình yên.",
        ],
    },
]

FORBIDDEN_TERMS = ["hội an", "hoi an", "chùa cầu", "chua cau", "sông hoài", "song hoai"]


def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


async def synth_one(text: str, out_mp3: Path, out_bounds: Path, rate: str, pitch: str) -> str:
    last_err = None
    for voice in VOICES:
        for attempt in range(1, 5):
            try:
                comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
                words = []
                with open(out_mp3, "wb") as f:
                    async for chunk in comm.stream():
                        ctype = chunk.get("type")
                        if ctype == "audio":
                            f.write(chunk["data"])
                        elif ctype in ("WordBoundary", "SentenceBoundary"):
                            words.append(
                                {
                                    "type": ctype,
                                    "text": chunk.get("text", ""),
                                    "offsetSec": chunk.get("offset", 0) / 1e7,
                                    "durSec": chunk.get("duration", 0) / 1e7,
                                }
                            )
                if out_mp3.exists() and out_mp3.stat().st_size > 2048:
                    out_bounds.write_text(
                        json.dumps(words, ensure_ascii=False, indent=2), encoding="utf-8"
                    )
                    return voice
            except Exception as e:
                last_err = e
                print(
                    f"[warn] voice={voice} attempt={attempt} failed: {e}",
                    file=sys.stderr,
                )
                await asyncio.sleep(1.5 * attempt)
    raise RuntimeError(f"All edge-tts voices failed for text={text!r}: {last_err}")


def convert_and_trim(mp3_path: Path, wav_path: Path) -> float:
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            str(mp3_path),
            "-ar",
            "48000",
            "-ac",
            "1",
            "-af",
            (
                "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,"
                "areverse,"
                "silenceremove=start_periods=1:start_silence=0.06:start_threshold=-45dB,"
                "areverse"
            ),
            "-c:a",
            "pcm_s16le",
            str(wav_path),
        ],
        check=True,
    )
    return ffprobe_duration(wav_path)


def split_caption_times(seg_start: float, seg_dur: float, parts: list[str]) -> list[dict]:
    for p in parts:
        wc = len(p.split())
        assert wc < 12, f"Caption must be < 12 words ({wc}): {p}"
        assert len(p) <= 44, f"Caption exceeds 44 chars ({len(p)}): {p}"
    if len(parts) == 1:
        return [{"start": round(seg_start, 3), "end": round(seg_start + seg_dur + 0.14, 3), "text": parts[0]}]
    weights = [max(1, len(p.replace(" ", ""))) for p in parts]
    total_w = sum(weights)
    cues = []
    cur = seg_start
    for i, (text, w) in enumerate(zip(parts, weights)):
        dur = seg_dur * (w / total_w)
        end = cur + dur + (0.14 if i == len(parts) - 1 else 0.0)
        cues.append({"start": round(cur, 3), "end": round(end, 3), "text": text})
        cur += dur
    return cues


def fmt_srt_time(sec: float) -> str:
    ms = int(round(max(0.0, sec) * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--lock-timeline", action="store_true", help="Keep existing shots/events/captions/vo starts from output/timeline.json")
    parser.add_argument("--rate", type=str, default=RATE)
    parser.add_argument("--pitch", type=str, default=PITCH)
    args = parser.parse_args()

    # Verify zero real place names and cozy word count
    full_script = " ".join(s["text"] for s in SEGMENTS)
    for bad in FORBIDDEN_TERMS:
        assert bad not in full_script.lower(), f"Forbidden real place name found: {bad}"
    word_count = sum(len(s["text"].replace("...", "").replace(",", "").replace(".", "").split()) for s in SEGMENTS)
    print(f"Script word count (excluding punctuation): {word_count} words | rate={args.rate} pitch={args.pitch}")

    TTS_DIR.mkdir(parents=True, exist_ok=True)
    durations = {}
    used_voice = None
    wav_paths = {}

    for seg in SEGMENTS:
        sid = seg["id"]
        mp3 = TTS_DIR / f"{sid}.mp3"
        bounds = TTS_DIR / f"{sid}_bounds.json"
        wav = TTS_DIR / f"{sid}.wav"
        voice = await synth_one(seg["text"], mp3, bounds, args.rate, args.pitch)
        if used_voice is None:
            used_voice = voice
        dur = convert_and_trim(mp3, wav)
        durations[sid] = dur
        wav_paths[sid] = str(wav.relative_to(ROOT))
        print(f"Synthesized {sid} ({voice}): {dur:.3f}s -> {wav.name}")

    if args.lock_timeline:
        tl = json.loads(OUT_TIMELINE.read_text(encoding="utf-8"))
        tl["voice"] = used_voice
        tl["rate"] = args.rate
        tl["pitch"] = args.pitch
        # Group caption end per shot segment (matching order of SEGMENTS)
        cap_idx = 0
        print("\n=== Sync Check vs Locked Burned-In Captions ===")
        max_delta = -999.0
        for seg, vo in zip(SEGMENTS, tl["vo"]):
            sid = seg["id"]
            n_caps = len(seg["captions"])
            cap_end = tl["captions"][cap_idx + n_caps - 1]["end"]
            cap_idx += n_caps
            vo["duration"] = round(durations[sid], 3)
            vo["end"] = round(vo["start"] + vo["duration"], 3)
            delta = vo["end"] - cap_end
            max_delta = max(max_delta, delta)
            print(f"  {sid:8s} start={vo['start']:6.3f}s end={vo['end']:6.3f}s (dur={vo['duration']:.3f}s) | cap_end={cap_end:6.3f}s | delta={delta:+.3f}s")
        # Ensure zero VO overlap
        for i in range(len(tl["vo"]) - 1):
            gap = tl["vo"][i + 1]["start"] - tl["vo"][i]["end"]
            assert gap >= -0.01, f"VO overlap between {tl['vo'][i]['id']} and {tl['vo'][i+1]['id']}: {gap:.3f}s"
        OUT_TIMELINE.write_text(json.dumps(tl, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"\nLocked timeline updated: max (vo_end - cap_end) = {max_delta:+.3f}s | voice={used_voice}")
        return

    # Cozy 31-33s pacing with gentle breathing room for footsteps, river & chimes
    s1_start = 0.0
    s1_dur = max(5.6, durations["line_1"] + 1.35)
    s1_end = round(s1_start + s1_dur, 3)

    s2_start = s1_end
    s2_dur = max(5.0, durations["line_2"] + 1.25)
    s2_end = round(s2_start + s2_dur, 3)

    # Shot 3: unbroken key mechanism shot (socket insert -> lever pull -> 18-lantern cascade)
    s3_start = s2_end
    insert_start = round(s3_start + 0.45, 3)
    insert_click = round(insert_start + 1.35, 3)
    line_3a_start = round(max(s3_start + 0.25, insert_start - 0.10), 3)
    line_3a_end = line_3a_start + durations["line_3a"]

    walk_to_lever_end = round(max(insert_click + 1.20, line_3a_end + 0.28), 3)
    lever_pull_start = round(walk_to_lever_end + 0.15, 3)
    lever_pull_end = round(lever_pull_start + 1.50, 3)
    cascade_start = round(lever_pull_end + 0.05, 3)
    cascade_end = round(cascade_start + 3.40, 3)

    line_3b_start = round(lever_pull_start - 0.06, 3)
    line_3b_end = line_3b_start + durations["line_3b"]

    s3_end = round(max(cascade_end + 1.10, line_3b_end + 1.05, s3_start + 9.60), 3)

    s4_start = s3_end
    s4_dur = max(5.8, durations["line_4"] + 1.65)
    s4_end = round(s4_start + s4_dur, 3)

    s5_start = s4_end
    s5_dur = max(5.0, durations["line_5"] + 1.55)
    s5_end = round(s5_start + s5_dur, 3)

    vo_starts = {
        "line_1": round(s1_start + 0.45, 3),
        "line_2": round(s2_start + 0.35, 3),
        "line_3a": line_3a_start,
        "line_3b": line_3b_start,
        "line_4": round(s4_start + 0.55, 3),
        "line_5": round(s5_start + 0.35, 3),
    }

    vo_lines = []
    captions = []
    for seg in SEGMENTS:
        sid = seg["id"]
        st = vo_starts[sid]
        du = round(durations[sid], 3)
        vo_lines.append(
            {
                "id": sid,
                "shot": seg["shot"],
                "text": seg["text"],
                "wav": wav_paths[sid],
                "start": st,
                "end": round(st + du, 3),
                "duration": du,
            }
        )
        captions.extend(split_caption_times(st, du, seg["captions"]))

    # Clamp captions strictly non-overlapping
    for i in range(len(captions) - 1):
        if captions[i]["end"] > captions[i + 1]["start"] - 0.04:
            captions[i]["end"] = round(captions[i + 1]["start"] - 0.04, 3)

    # Verify no VO overlap
    for i in range(len(vo_lines) - 1):
        assert vo_lines[i]["end"] <= vo_lines[i + 1]["start"] + 0.01, (
            f"VO overlap between {vo_lines[i]['id']} ({vo_lines[i]['end']}) and "
            f"{vo_lines[i+1]['id']} ({vo_lines[i+1]['start']})"
        )

    # 18 lanterns evenly staggered across cascade
    lantern_count = 18
    lantern_ignite_times = [
        round(cascade_start + (cascade_end - 0.35 - cascade_start) * (i / (lantern_count - 1)), 3)
        for i in range(lantern_count)
    ]

    # Relaxed footstep cadence matching RUN_FREQ = 8.0 (~0.39s per footfall)
    footsteps = []
    t = s1_start + 0.20
    while t < s1_end - 0.08:
        footsteps.append({"time": round(t, 3), "surface": "stone", "gain": 0.44})
        t += 0.39
    jump_start = round(s2_start + 1.00, 3)
    jump_land = round(jump_start + 0.92, 3)
    t = s2_start + 0.25
    while t < jump_start - 0.05:
        footsteps.append({"time": round(t, 3), "surface": "stone", "gain": 0.46})
        t += 0.38
    footsteps.append({"time": jump_land, "surface": "stone", "gain": 0.78})
    t = jump_land + 0.40
    while t < s2_end - 0.52:
        footsteps.append({"time": round(t, 3), "surface": "stone", "gain": 0.44})
        t += 0.39
    footsteps.append({"time": round(s2_end - 0.45, 3), "surface": "stone", "gain": 0.56})
    t = insert_click + 0.22
    while t < walk_to_lever_end - 0.05:
        footsteps.append({"time": round(t, 3), "surface": "stone", "gain": 0.42})
        t += 0.40
    for h_offset in (0.95, 1.85, 2.75):
        footsteps.append({"time": round(s4_start + h_offset, 3), "surface": "stone", "gain": 0.46})

    timeline = {
        "title": "Phố Nhỏ Lên Đèn",
        "subtitle": "Nhật Ký Phố Nhỏ · Tập 1",
        "fps": 30,
        "width": 1280,
        "height": 720,
        "voice": used_voice,
        "totalDuration": s5_end,
        "shots": [
            {"id": 1, "name": "wide_establishing_run", "start": s1_start, "end": s1_end},
            {"id": 2, "name": "low_follow_leap_approach", "start": s2_start, "end": s2_end},
            {"id": 3, "name": "unbroken_key_mechanism", "start": s3_start, "end": s3_end},
            {"id": 4, "name": "wide_payoff_celebration", "start": s4_start, "end": s4_end},
            {"id": 5, "name": "peaceful_closing_quote", "start": s5_start, "end": s5_end},
        ],
        "events": {
            "jumpStart": jump_start,
            "jumpLand": jump_land,
            "landSettle": round(s2_end - 0.45, 3),
            "insertStart": insert_start,
            "insertClick": insert_click,
            "walkToLeverEnd": walk_to_lever_end,
            "leverPullStart": lever_pull_start,
            "leverPullEnd": lever_pull_end,
            "cascadeStart": cascade_start,
            "cascadeEnd": cascade_end,
            "lanternIgniteTimes": lantern_ignite_times,
            "dogBarks": [
                round(s1_start + 1.25, 3),
                round(s4_start + 1.05, 3),
                round(s4_start + 1.50, 3),
            ],
            "fadeOutStart": round(s5_end - 0.95, 3),
            "closingQuoteStart": round(s5_start + 0.55, 3),
        },
        "footsteps": footsteps,
        "vo": vo_lines,
        "captions": captions,
    }

    OUT_TIMELINE.write_text(
        json.dumps(timeline, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    srt_lines = []
    for idx, cue in enumerate(captions, 1):
        srt_lines.append(
            f"{idx}\n{fmt_srt_time(cue['start'])} --> {fmt_srt_time(cue['end'])}\n{cue['text']}\n"
        )
    OUT_SRT.write_text("\n".join(srt_lines), encoding="utf-8")

    # Verify serialized outputs contain zero forbidden real place names
    raw_tl = OUT_TIMELINE.read_text(encoding="utf-8").lower()
    raw_srt = OUT_SRT.read_text(encoding="utf-8").lower()
    for bad in FORBIDDEN_TERMS:
        assert bad not in raw_tl and bad not in raw_srt, f"Forbidden term in output: {bad}"

    print(f"\nTimeline written: {OUT_TIMELINE} (totalDuration={s5_end:.3f}s, voice={used_voice})")
    print(f"SRT written: {OUT_SRT} ({len(captions)} single-line cues, all < 12 words)")
    for sh in timeline["shots"]:
        print(f"  Shot {sh['id']} ({sh['name']}): {sh['start']:.2f}s -> {sh['end']:.2f}s ({sh['end']-sh['start']:.2f}s)")


if __name__ == "__main__":
    asyncio.run(main())
