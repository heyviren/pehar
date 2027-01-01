"""The four hours the hotel is lit for, shared by the bake and the stills."""
import bpy, math, numpy as np
from mathutils import Vector
import kit as K
# sky, where its sun sits (Blender direction), elevation, sun colour, sun strength, sky strength
HOURS = {
    "day": ("qwantani_afternoon_puresky", (-.62, -.78), 40, (1, .88, .72), 4.8, 1.05),
    "dusk": ("industrial_sunset_02_puresky", (-.93, -.37), 7, (1, .44, .17), 5.5, .85),
    "night": ("qwantani_night_puresky", (-.3, -.95), 35, (.5, .66, 1), .09, .1),
    "morn": ("qwantani_sunrise_puresky", (.94, -.34), 15, (1, .7, .42), 4.6, .95),
}
GRADE = {"night": (.45, .75, 1.55), "dusk": (1.12, .95, .95)}      # the night photograph is brown; a lake night is blue


def gpu(samples):
    S = bpy.context.scene; S.render.engine = "CYCLES"; P = bpy.context.preferences.addons["cycles"].preferences; dev = "CPU"
    for t in ("ONEAPI", "OPTIX", "CUDA", "HIP"):
        try: P.compute_device_type = t; P.get_devices_for_type(t); on = [d for d in P.devices if d.type == t]
        except Exception: continue
        if on:
            for d in P.devices: d.use = d.type == t
            dev = "GPU"; break
    S.cycles.device = dev; S.cycles.samples = samples; S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 4; S.cycles.transparent_max_bounces = 24; S.cycles.sample_clamp_indirect = 6; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False; S.render.use_persistent_data = True
    print("DEVICE", dev, flush=True)


def clear():
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)


def set_hour(name, lamps=0.0, camera_sky=1.0):
    """World and sun for one hour. Returns nothing; lamps scales every lantern and fire."""
    S = bpy.context.scene; clear(); sky, (dx, dy), el, col, sun, strength = HOURS[name]
    w = bpy.data.worlds.get("W") or bpy.data.worlds.new("W"); S.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
    im = bpy.data.images.load(f"{K.PH}/sky/{sky}.hdr", check_existing=True); W, H = im.size; a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(H, W, 4)[H // 2:, :, :3].sum(2); u = (np.unravel_index(a.argmax(), a.shape)[1] + .5) / W
    have = (u - .5) * math.tau * -1; want = math.atan2(dy, dx)      # an equirect's centre column looks along +x in Blender, turning clockwise
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, have - want); e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = im
    mn = nt.nodes.new("ShaderNodeVectorMath"); mn.operation = "MINIMUM"; mn.inputs[1].default_value = (12 * max(.05, a.mean() / 3),) * 3     # the sun lamp is the sun; the picture only keeps its glow
    b = nt.nodes.new("ShaderNodeBackground"); b.inputs[1].default_value = strength; o = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(tc.outputs["Generated"], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], mn.inputs[0]); gr = nt.nodes.new("ShaderNodeVectorMath"); gr.operation = "MULTIPLY"; gr.inputs[1].default_value = GRADE.get(name, (1, 1, 1)); nt.links.new(mn.outputs[0], gr.inputs[0]); nt.links.new(gr.outputs[0], b.inputs[0]); nt.links.new(b.outputs[0], o.inputs[0])
    l = bpy.data.lights.new("sun", "SUN"); l.color = col; l.energy = sun; l.angle = math.radians(.9); s = bpy.data.objects.new("sun", l); S.collection.objects.link(s); d = Vector((dx, dy, 0)).normalized() * math.cos(math.radians(el)); d.z = math.sin(math.radians(el)); s.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    if lamps:
        import json
        for i, (x, y, z, p) in enumerate(json.load(open(K.ROOT + "/src/plan.json"))["lamps"]):
            l = bpy.data.lights.new("lamp", "POINT"); l.color = (1, .66, .38); l.energy = p * lamps; l.shadow_soft_size = .3 if p > 100 else .05; q = bpy.data.objects.new("lamp", l); q.location = (x, y, z); S.collection.objects.link(q)
