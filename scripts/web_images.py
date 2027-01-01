"""Lightmaps, skies and surface textures for the site. python scripts/web_images.py [light] [sky] [tex]"""
import sys, os, json, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
PH, OUT = ".cache/ph", "public"; WHAT = sys.argv[1:] or ["light", "sky", "tex"]; os.environ.setdefault("OPENCV_IO_ENABLE_OPENEXR", "1")
import cv2
save = lambda a, p, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(p, quality=q, method=5)
def lightmap(h):
    a = np.load(f".cache/bake/{h}.npy"); s = json.load(open("src/light.json"))[h]; hole = a.max(2) < 1e-5
    if h == "day":  hole = hole
    for _ in range(8):      # grow lit texels into empty ones so seams never sample black
        w = sum((~np.roll(hole, d, ax)).astype(np.float32) for ax in (0, 1) for d in (1, -1)); f = hole & (w > 0)
        if not f.any(): break
        v = sum(np.roll(a * ~hole[..., None], d, ax) for ax in (0, 1) for d in (1, -1)); a[f] = (v / np.maximum(w, 1)[..., None])[f]; hole = hole & ~f
    q = np.sqrt(np.clip(a / s, 0, 1)).astype(np.float32); q = cv2.medianBlur(q, 3); q = cv2.bilateralFilter(q, 7, .07, 2.6); q = cv2.bilateralFilter(q, 5, .05, 2)
    save(q, f"{OUT}/light/{h}.webp", 88); return h
SKY = dict(day=("qwantani_afternoon_puresky", (-.62, -.78)), dusk=("industrial_sunset_02_puresky", (-.93, -.37)), night=("qwantani_night_puresky", (-.3, -.95)), morn=("qwantani_sunrise_puresky", (.94, -.34)))
def sky(h):
    n, (dx, dy) = SKY[h]; a = cv2.cvtColor(cv2.imread(f"{PH}/sky/{n}.hdr", -1), cv2.COLOR_BGR2RGB); H, W = a.shape[:2]; y, x = np.unravel_index(a[:H // 2].sum(2).argmax(), (H // 2, W)); a = a[:H // 2 + 8]
    a = cv2.resize(a, (2048, 520), interpolation=cv2.INTER_AREA); v = (a / (1 + a)) ** (1 / 2.2); v += (np.random.default_rng(1).random(v.shape) - .5) / 200      # a soft curve that holds the sun, plus grain against banding
    save(v, f"{OUT}/light/sky_{h}.webp", 86); az = np.arctan2(-dy, dx) / (2 * np.pi) + .5; return h, round(float((x + .5) / W - az), 4)
T = dict(plaster=("patterned_clay_plaster", 1024), stone=("stone_pavers", 1024), teak=("teak_veneer", 1024), reed=("reed_roof_03", 1024), mosaic=("marble_mosaic_tiles", 512), grass=("leafy_grass", 512), linen=("rough_linen", 512))
def tex(k):
    n, px = T[k]
    for s in "dn": Image.open(f"{PH}/tex/{n}_{s}.jpg").convert("RGB").resize((px, px), 3).save(f"{OUT}/tex/{k}_{s}.webp", quality=80 if s == "d" else 84)
with ThreadPoolExecutor(6) as p:
    j = []
    if "sky" in WHAT: j.append(p.map(sky, ["night"]))      # the other three skies are made in code now
    if "tex" in WHAT: list(p.map(tex, T))
    if "light" in WHAT: list(p.map(lightmap, SKY))
    for r in j: json.dump(dict(r), open("src/sky.json", "w"))
for d in ("light", "tex"): print(d, sum(os.path.getsize(f"{OUT}/{d}/{f}") for f in os.listdir(f"{OUT}/{d}")) // 1024, "KB")
