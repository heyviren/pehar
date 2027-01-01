"""Renders stills. args: <width> <height> <samples> <outdir> [shot ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, math, time
from mathutils import Vector
import kit as K, light
A = sys.argv[sys.argv.index("--") + 1:]; W, H, N, OUT = int(A[0]), int(A[1]), int(A[2]), A[3]
bpy.ops.wm.open_mainfile(filepath=K.ROOT + "/.cache/hotel.blend"); S = bpy.context.scene; light.gpu(N)
# hour, lamps, exposure, camera, looks at, lens, choices shown
SHOTS = {       # one upright photograph for everything a guest can choose
    "boat": ("day", 0, 0, (.2, -31.6, 1.9), (2.6, -12, .9), 30, ["boat"]),
    "road": ("dusk", 1, .7, (-1.2, -6.6, 1.5), (.3, 5, 2.5), 27, ["road"]),
    "suite": ("day", .5, 1.8, (6.2, 1.7, 1.6), (10.6, 6.6, 1.0), 27, []),
    "starbed": ("night", 1, 1.9, (13.9, .2, 5.7), (9.2, 5.2, 5.1), 27, ["starbed"]),
    "diyas": ("dusk", 1, .3, (15.2, -9.5, 1.5), (4.5, -2.6, 1.0), 27, ["diyas"]),
    "massage": ("dusk", 1, .4, (5.2, -10.1, 1.5), (.9, -4.6, .75), 30, ["massage"]),
    "fire": ("night", 1, 1.4, (-3.4, -7.9, 1.7), (-8.4, -3.3, .8), 28, ["fire"]),
    "swing": ("night", 1, 2.5, (1.9, -.9, 1.5), (-.25, 4.4, 1.35), 27, ["swing"]),
    "stars": ("night", 1, 1.9, (15.0, .6, 5.2), (11.2, 4.6, 5.9), 25, ["stars", "starbed"]),
    "nightboat": ("night", 1, 2.0, (-9.4, -25.6, 1.2), (-4.2, -10, .9), 32, ["nightboat", "fire"]),
    "wake": ("morn", 0, 1.3, (6.3, 3.0, 1.5), (12.6, 5.6, 1.0), 27, []),
    "bedtray": ("morn", .3, 1.2, (7.5, 3.1, 1.75), (10.3, 5.9, .6), 32, ["bedtray"]),
    "jetty": ("morn", 0, .1, (.9, -26.3, 1.5), (-2.4, -30.6, .15), 30, ["jetty"]),
    "bath": ("day", .6, 1.6, (-6.0, 1.3, 1.9), (-10.6, 5.4, .2), 25, ["bath"]),
    "pool": ("dusk", 1, .3, (15.2, -9.5, 1.5), (4.5, -2.6, 1.0), 27, []),
}
for k, (h, lp) in dict(morn=("morn", 0), noon=("day", 0), dusk=("dusk", 1), night=("night", 1)).items(): SHOTS["hero_" + k] = (h, lp, dict(night=1.5, dusk=.35, morn=.1).get(k, -.1), (0, -35, 2.2), (0, 0, 4.1), 27, ["boat"] + (["diyas", "starbed", "fire"] if lp else []))
m = bpy.data.materials.new("water"); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (.012, .03, .034, 1); b.inputs["Roughness"].default_value = .03; b.inputs["IOR"].default_value = 1.33
tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.55, 1.5, 1); nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.1; nz.inputs["Detail"].default_value = 3; bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .16; bp.inputs["Distance"].default_value = .12
nt.links.new(tc.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], nz.inputs["Vector"]); nt.links.new(nz.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"]); K.MATS["water"] = m
g = bpy.data.materials.new("poolwater"); g.use_nodes = True; nt = g.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (.03, .3, .32, 1); b.inputs["Roughness"].default_value = .02; b.inputs["IOR"].default_value = 1.33; b.inputs["Alpha"].default_value = .42; K.MATS["poolwater"] = g
rect = lambda a, b, c, d: [(a, c), (b, c), (b, d), (a, d)]
def sheet(r, z, mt):
    me = bpy.data.meshes.new("w"); me.from_pydata([(x, y, z) for x, y in rect(*r)], [], [(0, 1, 2, 3)]); me.materials.append(K.MATS[mt]); o = bpy.data.objects.new("water", me); S.collection.objects.link(o)
sheet((-900, 900, -900, -10.2), -.62, "water"); sheet((-900, -16.8, -10.3, -6), -.62, "water"); sheet((16.8, 900, -10.3, -6), -.62, "water"); sheet((4.6, 14.6, -8.4, -3.2), -.05, "poolwater"); sheet((-12.4, -7, 2.6, 6), -.05, "poolwater")
n = bpy.data.materials["net"].node_tree; pb = next(x for x in n.nodes if x.type == "BSDF_PRINCIPLED"); pb.inputs["Alpha"].default_value = .22
f = bpy.data.materials["hill"].node_tree;
c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); S.collection.objects.link(co); S.camera = co
S.render.resolution_x, S.render.resolution_y = W, H; S.render.resolution_percentage = 100; S.cycles.use_denoising = True; S.cycles.denoiser = "OPENIMAGEDENOISE"; S.cycles.denoising_use_gpu = True; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02
S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"; S.render.image_settings.file_format = "PNG"; os.makedirs(OUT, exist_ok=True)
HAZE = dict(day=(.34, .43, .5), dusk=(.3, .2, .21), night=(.004, .008, .02), morn=(.5, .42, .37))
for k in A[4:] or SHOTS:
    t = time.time(); hour, lamps, ev, at, to, lens, picks = SHOTS[k]; light.set_hour(hour, lamps); S.view_settings.exposure = ev
    hz = HAZE[hour]; hb = next(x for x in f.nodes if x.type == "BSDF_PRINCIPLED"); hb.inputs["Base Color"].default_value = (.03, .05, .04, 1); hb.inputs["Emission Color"].default_value = (*hz, 1); hb.inputs["Emission Strength"].default_value = .55
    fl = next(x for x in bpy.data.materials["flame"].node_tree.nodes if x.type == "BSDF_PRINCIPLED"); fl.inputs["Emission Strength"].default_value = 30 if lamps else 0
    for o in bpy.data.objects:
        if o.name.startswith("pick-"): o.hide_render = o.name.split("__")[0][5:] not in picks
        if "glow__" in o.name or o.name.startswith("still__"): o.hide_render = not lamps
    S.render.resolution_x, S.render.resolution_y = (round(H * 16 / 9), H) if k.startswith('hero') else (W, H); c.lens = lens; c.clip_end = 3000; co.location = at; co.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); S.render.filepath = f"{OUT}/{k}.png"; bpy.ops.render.render(write_still=True); print("SHOT", k, round(time.time() - t, 1), "s", flush=True)
