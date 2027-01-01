"""Packs the sounds for the site and scores both films. Run from the project folder with a Python that has numpy and soundfile:
   python scripts/sound.py site | python scripts/sound.py films"""
import os, subprocess, sys, re
import numpy as np, soundfile as sf
SR, LOOP, PAD, R = 48000, 20, .5, "sound/raw/"
BED = dict(lake="lake", birds="beds/birds", crickets="beds/crickets", fire="beds2/fire", trees="beds2/trees", drips="drips")
# choice: file, longest length, loudness of its loudest fifth of a second (dBFS)
CUE = dict(boat=("oars", 3.6, -21), road=("touch/road", 3.5, -24), suite=("touch/suite2", 2, -24), starbed=("alt/cur2", 3.4, -25), diyas=("touch/diyas", 2, -23), massage=("alt/pour2", 1.7, -25), fire=("touch/fire", .9, -23), swing=("touch/swing", 3.6, -26), stars=("touch/stars", 1.1, -26), nightboat=("oars", 3.6, -25), early=("bell", 4, -25), late=("alt/cur0", 3.4, -26), bedtray=("touch/bedtray", .4, -23), jetty=("touch/jetty", 3.2, -25), bath=("touch/massage", 2.3, -26), bell=("bell", 4, -23), tap=("touch/tap", .4, -26))
db = lambda x: 10 ** (x / 20)
def read(p):
    a, sr = sf.read(R + p + ".wav", always_2d=True); assert sr == SR, (p, sr); return np.repeat(a, 2, 1) if a.shape[1] == 1 else a[:, :2]
def smooth(x, n): c = np.cumsum(np.pad(x, (n // 2 + 1, n - n // 2 - 1), "edge")); return (c[n:] - c[:-n])[:len(x)] / n
def loud(a, w=.2):
    n = int(w * SR); e = smooth((a ** 2).mean(1), n) if len(a) > n else np.array([(a ** 2).mean()]); return 10 * np.log10(e.max() + 1e-12)
def fade(a, i, o):
    a = a.copy(); i, o = int(i * SR), min(int(o * SR), len(a)); a[:i] *= np.linspace(0, 1, i)[:, None]; a[-o:] *= np.linspace(1, 0, o)[:, None] ** 1.6; return a
def bed(k):
    a = read(BED[k]); n = LOOP * SR
    if k == "drips": a = fade(a, .3, .5)
    a = np.vstack([a, np.zeros((max(0, n - len(a)), 2))])[:n]
    a = a * db((-38 if k == "drips" else -25) - 10 * np.log10((a ** 2).mean() + 1e-12)) if k != "drips" else a * db(-22 - loud(a))
    return np.tanh(a / .5) * .5          # only the sharpest crackles are rounded off
def cue(k):
    p, length, level = CUE[k]; a = read(p)[:int(length * SR)]; a = fade(a, .002, min(.9, length * .35)); a *= db(level - loud(a)); return a * min(1, db(-5) / np.abs(a).max())
def ff(*a): return subprocess.run(["ffmpeg", "-hide_banner", "-y", *a], capture_output=True, text=True, check=True).stderr
def site():
    os.makedirs("public/sound", exist_ok=True); os.makedirs("sound/tmp", exist_ok=True)
    jobs = {}
    for k in BED: b = bed(k); p = int(PAD * SR); jobs["bed-" + k] = (np.vstack([b[-p:], b, b[:p]]), "80k")
    for k in CUE: jobs[k] = (cue(k), "96k")
    for k, (a, rate) in jobs.items():
        sf.write(f"sound/tmp/{k}.wav", a, SR); ff("-i", f"sound/tmp/{k}.wav", "-b:a", rate, f"public/sound/{k}.mp3")
        print(f"{k:13s} {len(a)/SR:5.2f} s  loudest {loud(a):6.1f}  peak {20*np.log10(np.abs(a).max()):6.1f}  {os.path.getsize(f'public/sound/{k}.mp3')//1024} KB")
# films: when each picture arrives, which beds it has, and the sounds on it
DAY, DUSK, NIGHT, MORN = dict(lake=.5, birds=.3), dict(lake=.4, birds=.25, crickets=.15), dict(lake=.25, crickets=.6), dict(lake=.4, birds=.9)
PLACE = dict(boat=DAY, diyas=DUSK, fire=dict(fire=1, crickets=.3, lake=.15), stars=dict(crickets=.6, trees=.35), starbed=dict(crickets=.5, trees=.5), early=MORN, bedtray=dict(birds=.5, lake=.15), bath=dict(drips=1, birds=.1), end=DUSK)
def film(name, total, scenes, extra):
    n = int(total * SR); out = np.zeros((n, 2)); k = int(.3 * SR)
    for b in BED:
        env = np.zeros(n)
        for i, (t, p) in enumerate(scenes): env[int(t * SR):int((scenes[i + 1][0] if i + 1 < len(scenes) else total) * SR)] = PLACE[p].get(b, 0)
        if not env.any(): continue
        env = np.clip(smooth(smooth(env, k), k), 0, 1); a = bed(b); roll = {"drips": 3.1, "birds": 1.2}.get(b, 0); first = next(t for t, p in scenes if PLACE[p].get(b)); a = np.roll(a, int((first - roll) * SR), 0); a = np.tile(a, (int(total / LOOP) + 1, 1))[:n]; out += a * env[:, None]
    for t, c, g in extra:
        a = cue(c) * db(g); i = int(t * SR); m = min(len(a), n - i); out[i:i + m] += a[:m]
    out = fade(out, .25, 1.1); wav = f"sound/tmp/{name}.wav"; os.makedirs("sound/tmp", exist_ok=True); sf.write(wav, out, SR, subtype="FLOAT")
    lufs = lambda p: float(re.findall(r"I:\s+(-?[\d.]+) LUFS", ff("-i", p, "-af", "ebur128", "-f", "null", "-"))[-1]); g = -19 - lufs(wav)
    mp4 = f"video/out/{name}.mp4"; tmp = f"video/out/{name}_new.mp4"
    ff("-i", mp4, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", f"volume={g:.2f}dB,alimiter=limit=0.56:level=disabled,aresample=48000", "-c:a", "aac", "-b:a", "192k", "-t", str(total), "-movflags", "+faststart", tmp); os.replace(tmp, mp4); print(name, "gain", round(g, 1), "->", lufs(mp4), "LUFS")
def films():
    T, D = 2.5, 1.9; r = ["boat", "diyas", "fire", "stars", "starbed", "bedtray", "bath"]
    film("reel", 19, [(0, "boat")] + [(T + i * D, p) for i, p in enumerate(r)] + [(T + 7 * D, "end")], [(T + i * D + .06, p, 2 if p in ("bedtray", "stars") else 0) for i, p in enumerate(r)] + [(17.3, "tap", 2), (17.42, "bell", 0)])
    d = ["boat", "starbed", "diyas", "fire", "stars", "early", "bedtray", "bath"]; at = lambda i: (78 + i * 66 - 12) / 30
    film("day", 24.2, [(0, "boat")] + [(at(i), p) for i, p in enumerate(d)] + [(at(8), "boat")], [(at(i) + .3, p, 2 if p in ("bedtray", "stars") else 0) for i, p in enumerate(d)])
{"site": site, "films": films}[sys.argv[1]]()
