#!/usr/bin/env python3
"""Master upbeat kids episode audio track + slice exact branch tracks for YouTube End Screens & HTML5 player.

Outputs under output/kids/tap-NN/:
  master_audio.m4a
  part1_intro.m4a    (Act 1 + Act 2 Choice Screen)
  part2_branchA.m4a  (Act 3A + Act 4 Takeaway)
  part3_branchB.m4a  (Act 3B Funny Consequence)
"""
import argparse
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
BASE_AUDIO = ROOT / "assets" / "audio"
KIDS_AUDIO = BASE_AUDIO / "kids"
OUT_BASE = ROOT / "output" / "kids"
SR = 48000


def load_f32(path: Path, channels: int = 2, af: str | None = None) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)]
    if af:
        cmd.extend(["-af", af])
    cmd.extend(["-f", "f32le", "-acodec", "pcm_f32le", "-ar", str(SR), "-ac", str(channels), "-"])
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, channels).copy()


def save_wav_and_m4a(wav_path: Path, m4a_path: Path, stereo: np.ndarray) -> None:
    clipped = np.clip(stereo, -0.999, 0.999)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(wav_path), "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2", str(m4a_path)],
        check=True,
    )


def place_add(mix: np.ndarray, clip: np.ndarray, start_s: float, gain: float = 1.0, pan: float = 0.0) -> None:
    idx = int(round(start_s * SR))
    if idx >= len(mix) or idx + len(clip) <= 0:
        return
    src_st = max(0, -idx)
    dst_st = max(0, idx)
    length = min(len(clip) - src_st, len(mix) - dst_st)
    if length <= 0:
        return
    seg = clip[src_st:src_st + length]
    if seg.shape[1] == 1:
        ang = (np.clip(pan, -1.0, 1.0) + 1.0) * (np.pi / 4.0)
        mix[dst_st:dst_st + length, 0] += seg[:, 0] * gain * np.cos(ang)
        mix[dst_st:dst_st + length, 1] += seg[:, 0] * gain * np.sin(ang)
    else:
        mix[dst_st:dst_st + length] += seg * gain


def synth_star_fanfare(dur: float = 2.6) -> np.ndarray:
    """Bright joyful ascending pentatonic victory fanfare for Ngôi Sao Tự Lập!"""
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    sig = np.zeros_like(t)
    notes = [(0.0, 587.33), (0.14, 783.99), (0.28, 987.77), (0.42, 1174.66), (0.58, 1567.98)]
    for t0, f in notes:
        mask = t >= t0
        dt = t[mask] - t0
        env = (1.0 - np.exp(-dt * 120.0)) * np.exp(-dt * (2.6 if f < 1400 else 1.4))
        tone = 0.65 * np.sin(2 * np.pi * f * dt) + 0.25 * np.sin(4 * np.pi * f * dt) * np.exp(-dt * 4.5)
        sig[mask] += tone * env * 0.26
    return sig[:, None]


def build_duck_env(n_total: int, vo_lines: list[dict], base: float = 0.26, duck: float = 0.11, fade_s: float = 0.30) -> np.ndarray:
    mask = np.zeros(n_total, dtype=np.float32)
    pad = int(0.08 * SR)
    for v in vo_lines:
        mask[max(0, int(v["start"] * SR) - pad):min(n_total, int(v["end"] * SR) + pad)] = 1.0
    step = 480
    ds = mask[::step]
    w = max(1, int(round(fade_s * SR / step)))
    k = np.hanning(w * 2 + 1).astype(np.float32)
    k /= k.sum()
    sm = np.convolve(ds, k, mode="same")
    smooth = np.interp(np.arange(n_total), np.arange(len(sm)) * step, sm).astype(np.float32)
    return base * (1.0 - smooth) + duck * smooth


def slice_with_fade(mix: np.ndarray, t0: float, t1: float, fade_s: float = 0.12) -> np.ndarray:
    a = max(0, int(round(t0 * SR)))
    b = min(len(mix), int(round(t1 * SR)))
    seg = mix[a:b].copy()
    nf = min(len(seg) // 2, int(round(fade_s * SR)))
    if nf > 0:
        ramp = np.linspace(0.0, 1.0, nf, dtype=np.float32)[:, None]
        seg[:nf] *= ramp
        seg[-nf:] *= ramp[::-1]
    return seg


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", type=int, required=True)
    args = parser.parse_args()

    ep_pad = f"{args.episode:02d}"
    ep_dir = OUT_BASE / f"tap-{ep_pad}"
    tl = json.loads((ep_dir / "timeline.json").read_text(encoding="utf-8"))
    total_dur = float(tl["totalDuration"])
    n_total = int(round(total_dur * SR))
    A = tl["acts"]

    mix = np.zeros((n_total, 2), dtype=np.float32)
    t_axis = np.arange(n_total, dtype=np.float32) / SR

    # 1. Upbeat kids BGM (CC BY 4.0)
    bgm_raw = load_f32(KIDS_AUDIO / tl["bgm"], channels=2)
    reps = int(np.ceil(n_total / len(bgm_raw)))
    bgm = np.tile(bgm_raw, (reps, 1))[:n_total].copy()
    duck = build_duck_env(n_total, tl["vo"], base=0.25, duck=0.105, fade_s=0.30)
    fi = np.clip(t_axis / 0.8, 0.0, 1.0)
    fo = np.clip((total_dur - t_axis) / 1.4, 0.0, 1.0)
    bgm *= (duck * fi * fo)[:, None]
    mix += bgm

    # 2. Studio-EQ'd youthful inspiring male narration
    vocal_eq = "highpass=f=85,equalizer=f=210:t=q:w=1.2:g=-1.5,equalizer=f=3200:t=q:w=1.1:g=2.2,highshelf=f=8500:g=1.4"
    for v in tl["vo"]:
        clip = load_f32(ROOT / v["wav"], channels=1, af=vocal_eq)
        rms = float(np.sqrt(np.mean(clip ** 2))) + 1e-6
        gain = np.clip(0.20 / rms, 0.55, 1.85)
        place_add(mix, clip, v["start"], gain=gain, pan=0.0)

    # 3. Playful Cartoon SFX
    pluck = load_f32(KIDS_AUDIO / "pluck_001.ogg", channels=1)
    bong = load_f32(KIDS_AUDIO / "bong_001.ogg", channels=1)
    drop = load_f32(KIDS_AUDIO / "drop_002.ogg", channels=1)
    confirm = load_f32(KIDS_AUDIO / "confirmation_002.ogg", channels=1)
    boing = load_f32(KIDS_AUDIO / "boing.flac", channels=1)
    squeak = load_f32(KIDS_AUDIO / "squeak1.wav", channels=1)
    bark1 = load_f32(BASE_AUDIO / "dog_bark_1.wav", channels=1)
    bark2 = load_f32(BASE_AUDIO / "dog_bark_2.wav", channels=1)

    # Cute puppy barks in intro/hook & takeaway celebration
    place_add(mix, bark1, A["hook"]["start"] + 1.8, gain=0.13, pan=-0.2)
    place_add(mix, bark1, A["choice"]["start"] - 2.4, gain=0.14, pan=-0.15)
    place_add(mix, bark2, A["takeaway"]["start"] + 0.8, gain=0.14, pan=0.25)

    # 5 crisp countdown ticks during Act 2 Choice Screen
    cd0 = A["choice"]["countdownStart"]
    for s in range(5):
        place_add(mix, pluck, cd0 + s, gain=0.34, pan=0.0)
    place_add(mix, bong, cd0 + 5.0, gain=0.36, pan=0.0)

    # Funny Branch B cartoon BOING & squeak!
    bd = A["branchB"]["end"] - A["branchB"]["start"]
    place_add(mix, boing[:int(1.2 * SR)], A["branchB"]["start"] + bd * 0.24, gain=0.28, pan=-0.1)
    place_add(mix, squeak, A["branchB"]["start"] + bd * 0.46, gain=0.24, pan=0.25)
    place_add(mix, drop, A["branchB"]["start"] + bd * 0.50, gain=0.26, pan=0.1)

    # Cheerful Branch A toy-tidy pops + star victory fanfare!
    ad = A["branchA"]["end"] - A["branchA"]["start"]
    for i in range(10):
        place_add(mix, drop, A["branchA"]["start"] + ad * (0.06 + i * 0.044), gain=0.18, pan=-0.35 + i * 0.07)
    place_add(mix, confirm, A["branchA"]["start"] + ad * 0.58, gain=0.36, pan=0.0)
    place_add(mix, synth_star_fanfare(), A["branchA"]["start"] + ad * 0.58, gain=0.72, pan=0.0)

    # Warm gentle chime entering Moral closing ("Bài học hôm nay")
    if A.get("moral") and A["moral"]["end"] > A["moral"]["start"]:
        place_add(mix, confirm, A["moral"]["start"] + 0.25, gain=0.22, pan=0.0)

    # Soft peak ceiling (<= -1.2 dBFS)
    def apply_limiter(arr: np.ndarray) -> tuple[np.ndarray, float]:
        out = np.where(np.abs(arr) > 0.72, np.sign(arr) * (0.72 + 0.16 * np.tanh((np.abs(arr) - 0.72) / 0.16)), arr)
        pk = float(np.max(np.abs(out)))
        if pk > 0.86:
            out *= 0.86 / pk
            pk = 0.86
        return out, pk

    mix, peak = apply_limiter(mix)

    save_wav_and_m4a(ep_dir / "master_audio.wav", ep_dir / "master_audio.m4a", mix)
    # Crisp branch-sliced audio tracks for clickable HTML5 player & YouTube branches
    save_wav_and_m4a(ep_dir / "part1_web.wav", ep_dir / "part1_web.m4a", slice_with_fade(mix, A["hook"]["start"], A["choice"]["end"]))
    save_wav_and_m4a(ep_dir / "part2_branchA.wav", ep_dir / "part2_branchA.m4a", slice_with_fade(mix, A["branchA"]["start"], A["takeaway"]["end"]))
    save_wav_and_m4a(ep_dir / "part3_branchB.wav", ep_dir / "part3_branchB.m4a", slice_with_fade(mix, A["branchB"]["start"], A["branchB"]["end"]))

    # Dedicated phase-continuous Clip 01 audio track extended for YouTube End Screens (>= 27.0s)
    es = tl["clip1EndScreen"]
    clip1_total_dur = float(es["totalDuration"])
    n_c1 = int(round(clip1_total_dur * SR))
    t_c1 = np.arange(n_c1, dtype=np.float32) / SR
    mix_c1 = np.zeros((n_c1, 2), dtype=np.float32)

    reps_c1 = int(np.ceil(n_c1 / len(bgm_raw)))
    bgm_c1 = np.tile(bgm_raw, (reps_c1, 1))[:n_c1].copy()
    vo_c1 = [v for v in tl["vo"] if v["id"] in ("intro", "hook", "dilemma", "choice_prompt")]
    duck_c1 = build_duck_env(n_c1, vo_c1, base=0.25, duck=0.105, fade_s=0.30)
    fi_c1 = np.clip(t_c1 / 0.8, 0.0, 1.0)
    fo_c1 = np.clip((clip1_total_dur - t_c1) / 1.0, 0.0, 1.0)
    bgm_c1 *= (duck_c1 * fi_c1 * fo_c1)[:, None]
    mix_c1 += bgm_c1

    for v in vo_c1:
        clip = load_f32(ROOT / v["wav"], channels=1, af=vocal_eq)
        rms = float(np.sqrt(np.mean(clip ** 2))) + 1e-6
        gain = np.clip(0.20 / rms, 0.55, 1.85)
        place_add(mix_c1, clip, v["start"], gain=gain, pan=0.0)

    place_add(mix_c1, bark1, A["hook"]["start"] + 1.8, gain=0.13, pan=-0.2)
    place_add(mix_c1, bark1, A["choice"]["start"] - 2.4, gain=0.14, pan=-0.15)
    for s in range(5):
        place_add(mix_c1, pluck, cd0 + s, gain=0.34, pan=0.0)
    place_add(mix_c1, bong, cd0 + 5.0, gain=0.36, pan=0.0)
    place_add(mix_c1, pluck, A["choice"]["end"] + 2.5, gain=0.14, pan=0.0)
    place_add(mix_c1, pluck, A["choice"]["end"] + 5.0, gain=0.14, pan=0.0)

    mix_c1, peak_c1 = apply_limiter(mix_c1)
    save_wav_and_m4a(ep_dir / "part1_intro.wav", ep_dir / "part1_intro.m4a", mix_c1)

    print(
        f"Kids audio master, web intro & extended Clip 01 ready under {ep_dir} "
        f"(full={total_dur:.3f}s peak={20*np.log10(max(peak, 1e-6)):.2f} dBFS | "
        f"clip1={clip1_total_dur:.3f}s peak={20*np.log10(max(peak_c1, 1e-6)):.2f} dBFS)"
    )


if __name__ == "__main__":
    main()
