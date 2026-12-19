#!/usr/bin/env python3
"""
Pista comercial 100% sincronizada al ritmo del video (24.0s exactos · 120 BPM · 12 compases):
Cada corte de escena, cada palabra rápida estilo Apple "Don't Blink" y cada zoom punch
tiene su golpe musical y efecto sonoro (kick, clap, pop, riser, whoosh) clavado al milisegundo.

Mapa exacto:
- 0.00 - 2.00s (Bar 0): Percusión seca + 4 pops ascendentes en "Inglés / Sin / Aburrirte / baki" + riser
- 2.00 - 6.00s (Bar 1-2): DROP #1 (Bajo funky + marimba + acordes) -> Hoy (3.0s zoom punch) -> 4.0s corte a Islas
- 6.00 - 8.00s (Bar 3): Break staccato de claps y kicks en "Habla / Juega / Reta / Evoluciona" + riser
- 8.00 - 12.00s (Bar 4-5): DROP #2 (+ synth lead brillante) -> Cofre (9.0s punch) -> 10.0s corte a Arepita
- 12.00 - 16.00s (Bar 6-7): CORO MÁXIMO (hi-hats rápidos + octava alta) -> Ligas -> 14.0s corte a Duelo 1v1
- 16.00 - 20.00s (Bar 8-9): Groove móvil ("Tu Baki, contigo.") con bounce fresco + riser final
- 20.00 - 24.00s (Bar 10-11): Clímax triunfal -> 22.0s chime marca Baki (4 notas) + acorde cálido final
"""

import math
import subprocess
import wave
from pathlib import Path
import numpy as np

SR = 48000
BPM = 120.0
BEAT = 60.0 / BPM          # 0.500 s = 30 frames @ 60fps
BAR = BEAT * 4             # 2.000 s = 120 frames @ 60fps
TOTAL_BARS = 12            # 24.000 s = 1,440 frames @ 60fps
TOTAL_SEC = TOTAL_BARS * BAR
N = int(TOTAL_SEC * SR)

rng = np.random.default_rng(2026)

def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))

def add_stereo(buf_l, buf_r, start_sec, sig, gain_l=1.0, gain_r=1.0):
    i0 = int(round(start_sec * SR))
    if i0 >= N:
        return
    i1 = min(N, i0 + len(sig))
    if i1 <= i0:
        return
    sl = sig[: i1 - i0]
    buf_l[i0:i1] += sl * gain_l
    buf_r[i0:i1] += sl * gain_r

def make_kick(dur=0.23, punch=1.0):
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    freq = 47.0 + 150.0 * np.exp(-t * 38.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 13.5)
    click = np.sin(2 * np.pi * 1850.0 * t) * np.exp(-t * 160.0) * 0.34
    return np.tanh((body + click) * 1.55) * 0.88 * punch

def make_snap_clap(dur=0.16):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.standard_normal(n)
    env = (
        np.exp(-((t - 0.000) ** 2) / (2 * 0.0022 ** 2)) * 1.0
        + np.exp(-((t - 0.008) ** 2) / (2 * 0.0025 ** 2)) * 0.9
        + np.exp(-((t - 0.017) ** 2) / (2 * 0.0030 ** 2)) * 0.85
        + np.where(t > 0.015, np.exp(-(t - 0.015) * 26.0), 0.0) * 0.72
    )
    hp = noise - np.convolve(noise, np.ones(12) / 12.0, mode='same')
    bp = np.convolve(hp, np.ones(3) / 3.0, mode='same')
    return np.tanh(bp * env * 2.5) * 0.48

def make_snare(dur=0.17):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    body = np.sin(2 * np.pi * (205.0 + 80.0 * np.exp(-t * 42.0)) * t) * np.exp(-t * 25.0) * 0.58
    noise = rng.standard_normal(n)
    hp = noise - np.convolve(noise, np.ones(10) / 10.0, mode='same')
    tail = hp * np.exp(-t * 24.0) * 0.48
    return np.tanh((body + tail) * 1.45) * 0.48

def make_hat(dur=0.055, open_hat=False):
    if open_hat:
        dur = 0.21
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.standard_normal(n)
    metal = (
        np.sin(2 * np.pi * 6400 * t)
        + np.sin(2 * np.pi * 8700 * t)
        + np.sin(2 * np.pi * 11200 * t)
    ) * 0.11
    hp = noise - np.convolve(noise, np.ones(5) / 5.0, mode='same')
    decay = 12.0 if open_hat else 64.0
    return (hp * 0.78 + metal) * np.exp(-t * decay) * (0.21 if open_hat else 0.17)

def make_bass(midi_note, dur=0.22):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    f = midi_to_hz(midi_note)
    sub = np.sin(2 * np.pi * f * t)
    h2 = np.sin(2 * np.pi * 2 * f * t) * 0.52 * np.exp(-t * 7.5)
    h3 = np.sin(2 * np.pi * 3 * f * t) * 0.30 * np.exp(-t * 13.0)
    h4 = np.sin(2 * np.pi * 4 * f * t) * 0.16 * np.exp(-t * 19.0)
    env = (1.0 - np.exp(-t * 260.0)) * np.exp(-t * 4.8)
    rel = np.minimum(1.0, (dur - t) / 0.014)
    return np.tanh((sub + h2 + h3 + h4) * 1.25) * env * rel * 0.36

def make_chord(midi_notes, dur=0.36, bright=1.0):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    sig = np.zeros(n)
    for m in midi_notes:
        f = midi_to_hz(m)
        s1 = np.sin(2 * np.pi * f * t)
        s2 = np.sin(2 * np.pi * (f * 1.0028) * t) * 0.48
        s3 = np.sin(2 * np.pi * 2 * f * t) * 0.34 * bright * np.exp(-t * 8.5)
        s4 = np.sin(2 * np.pi * 3 * f * t) * 0.16 * bright * np.exp(-t * 15.0)
        sig += (s1 + s2 + s3 + s4) / len(midi_notes)
    env = (1.0 - np.exp(-t * 280.0)) * np.exp(-t * 4.0)
    rel = np.minimum(1.0, (dur - t) / 0.022)
    return sig * env * rel * 0.31

def make_marimba(midi_note, dur=0.25):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    f = midi_to_hz(midi_note)
    s = (
        np.sin(2 * np.pi * f * t)
        + np.sin(2 * np.pi * 4.0 * f * t) * 0.26 * np.exp(-t * 32.0)
        + np.sin(2 * np.pi * 2.0 * f * t) * 0.20 * np.exp(-t * 16.0)
        + np.sin(2 * np.pi * 9.0 * f * t) * 0.11 * np.exp(-t * 110.0)
    )
    env = (1.0 - np.exp(-t * 460.0)) * np.exp(-t * 8.8)
    return s * env * 0.28

def make_lead(midi_note, dur=0.24):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    f = midi_to_hz(midi_note)
    vib = 1.0 + 0.0025 * np.sin(2 * np.pi * 6.5 * t)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    s = (
        np.sin(ph) * 0.74
        + np.sin(2 * ph) * 0.38 * np.exp(-t * 6.0)
        + np.sin(3 * ph) * 0.24 * np.exp(-t * 10.5)
        + np.sin(4 * ph) * 0.14 * np.exp(-t * 16.0)
    )
    env = (1.0 - np.exp(-t * 320.0)) * np.exp(-t * 4.6)
    rel = np.minimum(1.0, (dur - t) / 0.015)
    return s * env * rel * 0.23

def make_pop(midi_note=84, dur=0.16):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    f = midi_to_hz(midi_note)
    freq = f * (0.68 + 0.32 * (1.0 - np.exp(-t * 75.0)))
    ph = 2 * np.pi * np.cumsum(freq) / SR
    s = np.sin(ph) + 0.32 * np.sin(2 * ph) * np.exp(-t * 28.0)
    env = (1.0 - np.exp(-t * 400.0)) * np.exp(-t * 15.0)
    return s * env * 0.28

def make_punch_sfx(dur=0.13):
    # Tactile Apple/Linear UI zoom-punch click + airy thump
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    thump = np.sin(2 * np.pi * (140.0 * np.exp(-t * 28.0) + 65.0) * t) * np.exp(-t * 26.0) * 0.45
    tick = np.sin(2 * np.pi * 2400.0 * t) * np.exp(-t * 140.0) * 0.22
    return (thump + tick) * 0.72

def make_whoosh(dur=0.38):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.standard_normal(n)
    f_sweep = 240.0 + 1650.0 * (t / dur) ** 2.1
    tone = np.sin(2 * np.pi * np.cumsum(f_sweep) / SR) * 0.18
    smooth = np.convolve(noise, np.ones(16) / 16.0, mode='same')
    air = (noise - smooth) * 0.42
    env = np.sin(np.pi * (t / dur)) ** 1.5
    return (tone + air) * env * 0.42

def make_riser(dur=0.48):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    p = t / dur
    f = 340.0 * (2.0 ** (2.5 * p))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.16
    noise = rng.standard_normal(n)
    hp = noise - np.convolve(noise, np.ones(9) / 9.0, mode='same')
    env = (p ** 2.0) * (1.0 - np.exp(-(dur - t) * 70.0))
    return (s + hp * 0.28) * env * 0.38

buf_l = np.zeros(N, dtype=np.float64)
buf_r = np.zeros(N, dtype=np.float64)

kick = make_kick()
clap = make_snap_clap()
snare = make_snare()
hat_c = make_hat(open_hat=False)
hat_o = make_hat(open_hat=True)

# Super uplifting bright F-Major progression
CHORDS = [
    [65, 69, 72, 76],   # Fmaj7
    [62, 65, 69, 72],   # Dm7
    [58, 62, 65, 69],   # Bbmaj7
    [60, 64, 67, 70],   # C7
]
BASS_ROOTS = [41, 38, 46, 48]

# Ultra-catchy 2-bar marimba riff (runs inside full-groove bars)
RIFF_A = [
    (0.0, 77), (0.5, 81), (1.0, 84), (1.75, 81), (2.25, 79), (2.75, 77), (3.5, 81),
    (4.0, 84), (4.5, 81), (5.0, 77), (5.75, 81), (6.25, 84), (6.75, 86), (7.5, 84),
]
RIFF_HIGH = [
    (0.0, 84), (0.5, 86), (1.0, 89), (1.5, 86), (2.0, 84), (2.75, 81), (3.5, 84),
    (4.0, 86), (4.5, 84), (5.0, 81), (5.75, 84), (6.25, 86), (6.75, 88), (7.5, 89),
]

for bar in range(TOTAL_BARS):
    bar_t = bar * BAR
    ci = (bar - 1) % 4 if bar >= 1 else 0
    chord = CHORDS[ci]
    root = BASS_ROOTS[ci]

    # BAR 0 (0.0 - 2.0s): Apple "Don't Blink" 4-word rapid intro!
    if bar == 0:
        intro_notes = [77, 81, 84, 89]
        for b in range(4):
            bt = bar_t + b * BEAT
            add_stereo(buf_l, buf_r, bt, kick, 0.95, 0.95)
            add_stereo(buf_l, buf_r, bt, clap * 0.85, 0.8, 0.9)
            add_stereo(buf_l, buf_r, bt, make_pop(intro_notes[b], 0.16), 0.9, 0.9)
            add_stereo(buf_l, buf_r, bt + BEAT * 0.5, hat_c, 0.65, 0.75)
        add_stereo(buf_l, buf_r, 1.50, make_riser(0.50), 0.85, 0.85)
        continue

    # BAR 3 (6.0 - 8.0s): Staccato clap break ("Habla / Juega / Reta / Evoluciona")
    if bar == 3:
        break_notes = [79, 81, 84, 86]
        for b in range(4):
            bt = bar_t + b * BEAT
            add_stereo(buf_l, buf_r, bt, kick * 1.05, 1.0, 1.0)
            add_stereo(buf_l, buf_r, bt, clap, 0.92, 0.92)
            add_stereo(buf_l, buf_r, bt, make_chord(CHORDS[b], 0.20, bright=1.25), 0.85, 0.85)
            add_stereo(buf_l, buf_r, bt, make_pop(break_notes[b], 0.18), 0.9, 0.9)
            add_stereo(buf_l, buf_r, bt + BEAT * 0.5, hat_c * 0.8, 0.6, 0.8)
        add_stereo(buf_l, buf_r, 7.50, make_riser(0.50), 0.85, 0.85)
        continue

    # BAR 11 (22.0 - 24.0s): Clean brand mnemonic finish!
    if bar == 11:
        # Final kick + warm glowing Fmaj9 chord + 4-note Baki chime
        add_stereo(buf_l, buf_r, bar_t, kick * 0.9, 0.95, 0.95)
        add_stereo(buf_l, buf_r, bar_t, make_bass(41, 1.35), 0.92, 0.92)
        add_stereo(buf_l, buf_r, bar_t, make_chord([65, 69, 72, 76, 79, 84], 1.85, bright=1.1) * 1.25, 0.9, 0.9)
        for tc, nc in [(22.00, 77), (22.15, 81), (22.30, 84), (22.48, 89)]:
            add_stereo(buf_l, buf_r, tc, make_pop(nc, 0.42) * 1.15, 0.88, 0.96)
        continue

    # FULL GROOVE BARS: 1-2 (Drop 1), 4-5 (Drop 2), 6-7 (Max Chorus), 8-9 (Mobile), 10 (Finale)
    is_chorus = bar in (6, 7, 10)
    is_mobile_intro = bar == 8

    for b in range(4):
        bt = bar_t + b * BEAT
        add_stereo(buf_l, buf_r, bt, kick, 0.98, 0.98)
        if b == 3 and not is_mobile_intro:
            add_stereo(buf_l, buf_r, bt + BEAT * 0.75, kick * 0.70, 0.92, 0.92)
        if b in (1, 3):
            add_stereo(buf_l, buf_r, bt, clap, 0.86, 0.96)
            add_stereo(buf_l, buf_r, bt, snare * 0.65, 0.82, 0.82)
        # Hi-hats (double-time 16ths in chorus!)
        for sub in range(4):
            ht = bt + sub * (BEAT / 4.0)
            if sub == 2:
                if b == 3:
                    add_stereo(buf_l, buf_r, ht, hat_o, 0.55, 0.88)
                else:
                    add_stereo(buf_l, buf_r, ht, hat_c, 0.75, 0.58)
            elif is_chorus or sub in (0, 3):
                add_stereo(buf_l, buf_r, ht, hat_c * (0.72 if is_chorus else 0.52), 0.55, 0.75)

    # Funky bassline
    bass_pat = [
        (0.0, root, 0.24),
        (0.75, root + 12, 0.16),
        (1.5, root, 0.22),
        (2.0, root + 7, 0.18),
        (2.5, root + 12, 0.18),
        (3.0, root, 0.20),
        (3.5, root + (10 if ci == 3 else 12), 0.18),
    ]
    for ob, note, dur in bass_pat:
        add_stereo(buf_l, buf_r, bar_t + ob * BEAT, make_bass(note, dur), 0.94, 0.94)

    # Syncopated bright pop chord stabs
    stabs = [(0.0, 0.30), (0.75, 0.22), (1.5, 0.28), (2.5, 0.22), (3.25, 0.24)]
    for idx_s, (ob, dur) in enumerate(stabs):
        st = make_chord(chord, dur, bright=1.2 if is_chorus else 1.0)
        add_stereo(buf_l, buf_r, bar_t + ob * BEAT, st, 0.84 if idx_s % 2 == 0 else 0.66, 0.66 if idx_s % 2 == 0 else 0.84)

# Melodic 2-bar phrases aligned to exact gameplay blocks
PHRASES = [
    (2.0, RIFF_A, False),      # Drop 1: Hoy + Islas (marimba)
    (8.0, RIFF_A, True),       # Drop 2: Cofre + Arepita (marimba + lead!)
    (12.0, RIFF_HIGH, True),   # Drop 3: Ligas + Duelo 1v1 (high chorus!)
    (16.0, RIFF_A, True),      # Mobile hero: Tu Baki, contigo.
    (20.0, RIFF_HIGH[:7], True), # Finale climax (1 bar)
]
for start_t, riff, with_lead in PHRASES:
    for bo, note in riff:
        tn = start_t + bo * BEAT
        if tn >= 22.0:
            continue
        pan = 0.55 + 0.30 * math.sin(bo * 1.4)
        add_stereo(buf_l, buf_r, tn, make_marimba(note, 0.25), 1.0 - pan * 0.35, 0.65 + pan * 0.35)
        if with_lead:
            add_stereo(buf_l, buf_r, tn, make_lead(note, 0.23), 0.72, 0.88)

# Exact beat-locked UI zoom-punch & hard-cut SFX!
for pt in [3.00, 4.00, 9.00, 10.00, 13.00, 14.00, 17.00, 18.00]:
    add_stereo(buf_l, buf_r, pt, make_punch_sfx(), 0.88, 0.88)

# Exact risers + whooshes on the 4 Character Wave Transitions (6s, 12s, 16s, 20s)
for wt in [6.00, 12.00, 16.00, 20.00]:
    add_stereo(buf_l, buf_r, wt - 0.48, make_riser(0.48), 0.78, 0.86)
    add_stereo(buf_l, buf_r, wt - 0.19, make_whoosh(0.38), 0.92, 0.76)

# Clean fade-in (0.02s) & silky fade-out (23.2s -> 24.0s)
fi = int(0.02 * SR)
buf_l[:fi] *= np.linspace(0, 1, fi)
buf_r[:fi] *= np.linspace(0, 1, fi)
fo = int(0.8 * SR)
buf_l[-fo:] *= np.linspace(1, 0, fo) ** 1.5
buf_r[-fo:] *= np.linspace(1, 0, fo) ** 1.5

peak = max(np.max(np.abs(buf_l)), np.max(np.abs(buf_r)), 1e-6)
buf_l = np.tanh((buf_l / peak) * 1.22) * 0.90
buf_r = np.tanh((buf_r / peak) * 1.22) * 0.90

interleaved = np.empty(N * 2, dtype=np.int16)
interleaved[0::2] = np.clip(buf_l * 32767.0, -32768, 32767).astype(np.int16)
interleaved[1::2] = np.clip(buf_r * 32767.0, -32768, 32767).astype(np.int16)

out_dir = Path('/Users/luiispineda/Projects/EnglishApp/video-studio/public/audio')
out_dir.mkdir(parents=True, exist_ok=True)
wav_path = out_dir / 'commercial-music-24s.wav'
mp3_path = out_dir / 'commercial-music-24s.mp3'

with wave.open(str(wav_path), 'wb') as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(interleaved.tobytes())

subprocess.run(
    [
        'ffmpeg', '-y', '-i', str(wav_path),
        '-af', 'equalizer=f=85:t=q:w=1.2:g=3.0,equalizer=f=3400:t=q:w=1.3:g=2.2,equalizer=f=10000:t=q:w=1.2:g=2.8,acompressor=threshold=-13dB:ratio=2.8:attack=6:release=70:makeup=2.2,alimiter=limit=0.95',
        '-c:a', 'libmp3lame', '-b:a', '192k',
        str(mp3_path),
    ],
    check=True,
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
wav_path.unlink(missing_ok=True)
print(f'Generated beat-locked 24s soundtrack: {mp3_path}')
