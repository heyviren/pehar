"""Packs the Blender photographs for the site and the films."""
import os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S = ".cache/shots"; os.makedirs("video/hyperframes/assets", exist_ok=True)
def go(f):
    n = f[:-4]; im = Image.open(f"{S}/{f}").convert("RGB"); im.save(f"public/img/{n}.webp", quality=82, method=5); im.save(f"video/hyperframes/assets/{n}.jpg", quality=92)
with ThreadPoolExecutor(6) as p: list(p.map(go, [f for f in os.listdir(S) if f.endswith(".png") and f != "sheet.png"]))
for a, b in (("dinner", "fire"), ("night", "starbed")): Image.open(f"public/img/{b}.webp").save(f"public/img/{a}.webp", quality=82)
print("photos", len(os.listdir("public/img")), sum(os.path.getsize("public/img/" + f) for f in os.listdir("public/img")) // 1024, "KB")
