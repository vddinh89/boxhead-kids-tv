#!/usr/bin/env python3
"""Master Vietnamese audio track: edge-tts VO + CC-BY-4.0 BGM (ducked) + Sông Hoài water bed
+ varied stone footsteps + socket/lever Foley + procedural Vietnamese pentatonic lantern chimes.

Outputs:
  output/tts/lantern_chimes.wav
  output/master_audio.wav (48 kHz stereo PCM)
  output/master_audio.m4a (AAC 192 kbps)
"""
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "assets" / "audio"
OUT_DIR = ROOT / "output"
TTS_DIR = OUT_DIR / "tts"
TIMELINE_PATH = OUT_DIR / "timeline.json"

SR = 48000


def load_audio_f32(path: Path, channels: int = 2, af: str | None = None) -> np.ndarray:
    """Decode any audio file via ffmpeg into float32 numpy array of shape (samples, channels)."""
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)]
    if af:
        cmd.extend(["-af", af])
    cmd.extend([
        "-f", "f32le", "-acodec", "pcm_f32le",
        "-ar", str(SR), "-ac", str(channels), "-",
    ])
    raw = subprocess.check_output(cmd)
    arr = np.frombuffer(raw, dtype=np.float32).reshape(-1, channels).copy()
    return arr


def save_wav_s16(path: Path, stereo: np.ndarray) -> None:
    clipped = np.clip(stereo, -0.999, 0.999)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def place_add(mix: np.ndarray, clip: np.ndarray, start_sec: float, gain: float = 1.0, pan: float = 0.0) -> None:
    """Mix clip into stereo buffer with equal-power pan in [-1, 1]."""
    idx = int(round(start_sec * SR))
    if idx >= len(mix) or idx + len(clip) <= 0:
        return
    src_start = max(0, -idx)
    dst_start = max(0, idx)
    length = min(len(clip) - src_start, len(mix) - dst_start)
    if length <= 0:
        return
    seg = clip[src_start : src_start + length]
    if seg.shape[1] == 1:
        ang = (np.clip(pan, -1.0, 1.0) + 1.0) * (np.pi / 4.0)
        gl = gain * np.cos(ang)
        gr = gain * np.sin(ang)
        mix[dst_start : dst_start + length, 0] += seg[:, 0] * gl
        mix[dst_start : dst_start + length, 1] += seg[:, 0] * gr
    else:
        mix[dst_start : dst_start + length] += seg * gain


def synth_pentatonic_chimes(total_dur: float, ignite_times: list[float], out_wav: Path) -> np.ndarray:
    """Vietnamese ngũ cung pentatonic ascending lantern chimes (D5-E5-G5-A5-B5-D6-E6-G6-A6)."""
    n_total = int(round(total_dur * SR))
    buf = np.zeros((n_total, 2), dtype=np.float32)

    scale_hz = [
        587.33, 659.25, 783.99, 880.00, 987.77,
        1174.66, 1318.51, 1567.98, 1760.00,
    ]
    # Add warm chime for each of the 18 lanterns
    for i, t0 in enumerate(ignite_times):
        freq = scale_hz[i % len(scale_hz)]
        if i >= 9:
            freq *= 1.0  # crisp bell octave blend below
        dur = 1.65
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        env = (1.0 - np.exp(-t * 180.0)) * np.exp(-t * 2.9)
        # Silk lantern chime: warm fundamental + gentle 2nd harmonic + delicate shimmer
        sig = (
            0.62 * np.sin(2 * np.pi * freq * t)
            + 0.24 * np.sin(2 * np.pi * (freq * 2.003) * t) * np.exp(-t * 4.5)
            + 0.14 * np.sin(2 * np.pi * (freq * 3.0) * t) * np.exp(-t * 7.2)
        ) * env
        pan = -0.55 if (i % 2 == 1) else 0.55
        # Alternate slightly wider L/R like lanterns glowing down left & right cables
        place_add(buf, sig[:, None], t0, gain=0.12, pan=pan * (0.4 + 0.6 * (i / max(1, len(ignite_times)))))

    # Resonant warm D-major-9 pentatonic bloom chord as lanterns complete lighting
    chord_t = ignite_times[-1] + 0.18
    chord_dur = 3.6
    tc = np.arange(int(chord_dur * SR), dtype=np.float32) / SR
    env_c = (1.0 - np.exp(-tc * 22.0)) * np.exp(-tc * 1.15)
    chord_sig = np.zeros_like(tc)
    for f, a in [(293.66, 0.34), (440.00, 0.26), (587.33, 0.24), (659.25, 0.20), (880.00, 0.18)]:
        chord_sig += a * np.sin(2 * np.pi * f * tc) * (0.9 + 0.1 * np.sin(2 * np.pi * 4.2 * tc))
    chord_sig *= env_c
    place_add(buf, chord_sig[:, None], chord_t, gain=0.19, pan=0.0)

    save_wav_s16(out_wav, buf)
    return buf


def build_smooth_duck_env(total_samples: int, vo_lines: list[dict], base_gain: float, duck_gain: float, fade_s: float = 0.28) -> np.ndarray:
    env = np.full(total_samples, base_gain, dtype=np.float32)
    mask = np.zeros(total_samples, dtype=np.float32)
    pad = int(0.10 * SR)
    for v in vo_lines:
        a = max(0, int(v["start"] * SR) - pad)
        b = min(total_samples, int(v["end"] * SR) + pad)
        mask[a:b] = 1.0
    # Smooth with moving average window (~fade_s)
    win = max(1, int(fade_s * SR))
    kernel = np.hanning(win * 2 + 1).astype(np.float32)
    kernel /= kernel.sum()
    # Fast downsample convolution (100Hz control rate -> upsample)
    step = 480
    ds_mask = mask[::step]
    ds_win = max(1, int(round(fade_s * SR / step)))
    ds_k = np.hanning(ds_win * 2 + 1).astype(np.float32)
    ds_k /= ds_k.sum()
    ds_smooth = np.convolve(ds_mask, ds_k, mode="same")
    smooth = np.interp(np.arange(total_samples), np.arange(len(ds_smooth)) * step, ds_smooth).astype(np.float32)
    env = base_gain * (1.0 - smooth) + duck_gain * smooth
    return env


def main() -> None:
    timeline = json.loads(TIMELINE_PATH.read_text(encoding="utf-8"))
    total_dur = float(timeline["totalDuration"])
    n_total = int(round(total_dur * SR))
    E = timeline["events"]
    S = timeline["shots"]

    mix = np.zeros((n_total, 2), dtype=np.float32)

    # 1. Licensed BGM: Teller of the Tales (continuous excerpt with smooth fade + warm VO ducking)
    bgm_raw = load_audio_f32(AUDIO_DIR / "bgm-teller-of-the-tales.mp3", channels=2)
    bgm_start_offset = int(6.0 * SR)
    if len(bgm_raw) - bgm_start_offset >= n_total:
        bgm = bgm_raw[bgm_start_offset : bgm_start_offset + n_total].copy()
    else:
        bgm = np.resize(bgm_raw, (n_total, 2)).copy()

    # Smooth ducking envelope: youthful voice stays crisp, uplifting swell during lantern cascade & Shot 4
    duck_env = build_smooth_duck_env(n_total, timeline["vo"], base_gain=0.27, duck_gain=0.115, fade_s=0.35)
    # Extra subtle swell during lantern cascade & Shot 4 reveal
    t_axis = np.arange(n_total, dtype=np.float32) / SR
    swell = np.where((t_axis >= E["cascadeStart"]) & (t_axis <= S[3]["end"]), 1.22, 1.0).astype(np.float32)
    # Smooth swell edges
    fi = np.clip(t_axis / 1.1, 0.0, 1.0)
    fo = np.clip((total_dur - t_axis) / 2.1, 0.0, 1.0)
    bgm *= (duck_env * swell * fi * fo)[:, None]
    mix += bgm

    # 2. Continuous river water loop (-26 dB -> slightly warmer -21 dB riverside Shot 4-5)
    water_raw = load_audio_f32(AUDIO_DIR / "sfx100v2_loop_water_01.ogg", channels=2)
    reps = int(np.ceil(n_total / len(water_raw)))
    water = np.tile(water_raw, (reps, 1))[:n_total].copy()
    w_gain = np.where(t_axis >= S[3]["start"], 0.088, 0.048).astype(np.float32) * fi * np.clip((total_dur - t_axis) / 1.2, 0.0, 1.0)
    mix += water * w_gain[:, None]

    # 3. Synced Vietnamese Narration with gentle studio presence EQ (youthful clarity & warmth)
    vocal_eq = "highpass=f=85,equalizer=f=210:t=q:w=1.2:g=-1.5,equalizer=f=3200:t=q:w=1.1:g=2.2,highshelf=f=8500:g=1.4"
    for v in timeline["vo"]:
        vo_clip = load_audio_f32(ROOT / v["wav"], channels=1, af=vocal_eq)
        # Subtle per-line RMS normalization for rock-solid voice consistency
        rms = float(np.sqrt(np.mean(vo_clip ** 2))) + 1e-6
        target_rms = 0.195
        gain = np.clip(target_rms / rms, 0.55, 1.85)
        place_add(mix, vo_clip, v["start"], gain=gain, pan=0.0)

    # 4. Varied Stone Footsteps (CC0 Kenney)
    foot_takes = [
        load_audio_f32(AUDIO_DIR / f"footstep_concrete_00{i}.ogg", channels=1)
        for i in range(5)
    ]
    for idx, fs in enumerate(timeline["footsteps"]):
        take = foot_takes[idx % len(foot_takes)]
        place_add(mix, take, fs["time"], gain=0.22 * fs.get("gain", 0.5), pan=-0.12 if idx % 2 == 0 else 0.12)

    # 5. Core Socket Lock (switch + warm resonant temple bell)
    switch_sfx = load_audio_f32(AUDIO_DIR / "switch_001.ogg", channels=1)
    bell_sfx = load_audio_f32(AUDIO_DIR / "impactBell_heavy_000.ogg", channels=1)
    place_add(mix, switch_sfx, E["insertClick"], gain=0.40, pan=0.0)
    place_add(mix, bell_sfx, E["insertClick"] + 0.02, gain=0.26, pan=0.08)

    # 6. Wooden Lever Creak / Ratchet Clicks during pull
    click_sfx = load_audio_f32(AUDIO_DIR / "click_003.ogg", channels=1)
    wood_sfx = load_audio_f32(AUDIO_DIR / "footstep_wood_000.ogg", channels=1)
    place_add(mix, wood_sfx, E["leverPullStart"] + 0.04, gain=0.35, pan=0.1)
    for k in range(5):
        ct = E["leverPullStart"] + 0.18 + k * 0.26
        if ct <= E["leverPullEnd"]:
            place_add(mix, click_sfx, ct, gain=0.32, pan=0.12)
    place_add(mix, switch_sfx, E["leverPullEnd"] - 0.04, gain=0.38, pan=0.05)

    # 7. Procedural Vietnamese Pentatonic Lantern Chimes
    chime_wav = TTS_DIR / "lantern_chimes.wav"
    chimes = synth_pentatonic_chimes(total_dur, E["lanternIgniteTimes"], chime_wav)
    mix += chimes

    # 8. Cute Chó Vàng barks (softly blended)
    barks = [
        load_audio_f32(AUDIO_DIR / "dog_bark_1.wav", channels=1),
        load_audio_f32(AUDIO_DIR / "dog_bark_2.wav", channels=1),
    ]
    for i, bt in enumerate(E["dogBarks"]):
        place_add(mix, barks[i % 2], bt, gain=0.16, pan=-0.22)

    # 9. Gentle soft limiter ensuring true peak <= -1.0 dBFS (~0.89)
    peak = float(np.max(np.abs(mix)))
    print(f"Pre-limiter peak: {peak:.3f} ({20*np.log10(max(peak, 1e-6)):.2f} dBFS)")
    # Soft saturation only above 0.72 so voice & chimes stay transparent
    mix = np.where(np.abs(mix) > 0.72, np.sign(mix) * (0.72 + 0.17 * np.tanh((np.abs(mix) - 0.72) / 0.17)), mix)
    # Final peak ceiling at 0.88 (-1.1 dBFS)
    post_peak = float(np.max(np.abs(mix)))
    if post_peak > 0.88:
        mix *= 0.88 / post_peak

    wav_out = OUT_DIR / "master_audio.wav"
    m4a_out = OUT_DIR / "master_audio.m4a"
    save_wav_s16(wav_out, mix)
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y", "-i", str(wav_out),
            "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
            str(m4a_out),
        ],
        check=True,
    )
    print(f"Master audio saved: {wav_out} and {m4a_out} ({total_dur:.3f}s)")


if __name__ == "__main__":
    main()
