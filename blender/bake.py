"""Bakes the light of four hours and exports the web geometry.
Shell: one lightmap per hour. Everything else: one colour per vertex per hour (attributes _day _dusk _night _morn).
args: <map size> <map samples> <vertex samples>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, time, json, re, numpy as np
import kit as K, light
A = sys.argv[sys.argv.index("--") + 1:]; R, NM, NV = int(A[0]), int(A[1]), int(A[2]); TMP = K.ROOT + "/.cache/bake"; os.makedirs(TMP, exist_ok=True); t0 = time.time()
log = lambda *a: print("BAKE %4.0fs" % (time.time() - t0), *a, flush=True)
bpy.ops.wm.open_mainfile(filepath=K.ROOT + "/.cache/hotel.blend"); S = bpy.context.scene; light.gpu(NM)
def only(os_):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active = os_[0]
for o in list(bpy.data.objects):
    if o.name.startswith(("still__", "tree__")) and not o.name.startswith("tree__a"):
        if o.name.startswith("tree__"): o.name = "shade"     # still shades the ground, is not exported
        else: bpy.data.objects.remove(o)
trees = [[round(v, 4) for c in o.matrix_world.transposed() for v in c] for o in sorted(bpy.data.objects, key=lambda o: o.name != "tree__a") if o.name.startswith(("tree__a", "shade"))]; json.dump(trees, open(K.ROOT + "/src/trees.json", "w"))

# lighter copies for the web: triangles allowed per object
LIMIT = dict(prop__lantern=1500, prop__rock=900, prop__pot=700, prop__chair=4500, prop__stool=2200, prop__plant=6500, prop__basket=3500, prop__mirror=3000, prop__case=4000, prop__brasspot=1800, prop__vase=1500, prop__dining=2400)
LIMIT |= {"pick-fire__goblets": 1100, "pick-fire__bowl": 1800, "pick-fire__fruit": 900, "pick-bedtray__fruit": 900, "pick-jetty__fruit": 900, "pick-stars__stool": 2000, "pick-road__case": 4000, "pick-massage__pot": 1400, "pick-fire__pot": 1200}
done = {}
for o in [o for o in bpy.data.objects if o.type == "MESH"]:
    k = o.name.split(".")[0]; n = len(o.data.polygons)
    if k in LIMIT and n > LIMIT[k]:
        if o.data.name not in done: m = o.modifiers.new("d", "DECIMATE"); m.ratio = LIMIT[k] / n; dg = bpy.context.evaluated_depsgraph_get(); done[o.data.name] = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); o.modifiers.remove(m)
        o.data = done[o.data.name]
groups = {}
for o in [o for o in bpy.data.objects if o.type == "MESH"]:
    k = o.name.split(".")[0]
    if k not in ("shade", "far__hill", "lake__bed"): groups.setdefault("shell" if k.startswith("shell") else k, []).append(o)
G = {}
for k, os_ in groups.items():
    only(os_); bpy.ops.object.make_single_user(object=True, obdata=True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True) if not k.startswith("tree") else None
    for o in os_:      # one UV layer name, so joining keeps every texture
        if o.data.uv_layers: o.data.uv_layers[0].name = "UVMap"
    if len(os_) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = k; G[k] = o
log("joined", len(G), "groups")
shell = G["shell"]; vert = [o for k, o in G.items() if k != "shell" and "flame" not in k and "glow" not in k]; picks = [o for o in vert if o.name.startswith("pick-")]; fixed = [o for o in vert if o not in picks]; flames = [o for k, o in G.items() if "flame" in k or "glow" in k]
for o in flames: o.hide_render = True
for o in vert:          # long edges need points in between to hold a gradient
    if o.name.split("__")[1] in ("linen", "rug", "teak", "quilt", "tray", "seat", "wood"):
        bm = bmesh.new(); bm.from_mesh(o.data)
        for _ in range(3):
            e = [e for e in bm.edges if e.calc_length() > .42]
            if not e: break
            bmesh.ops.subdivide_edges(bm, edges=e, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free()
    me = o.data; [me.color_attributes.remove(c) for c in list(me.color_attributes)]; me.color_attributes.new("Bake", "FLOAT_COLOR", "CORNER"); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
log("triangles", sum(len(p.vertices) - 2 for o in vert for p in o.data.polygons), "shell", sum(len(p.vertices) - 2 for p in shell.data.polygons))
# what a surface is made of must not change how its light is stored; every cut is undone before the export
CUT = []
def cut(nt, sock, value=None):
    CUT.append((nt, [(l.from_node, l.from_socket, l.to_node, l.to_socket) for l in sock.links], sock, tuple(sock.default_value) if hasattr(sock.default_value, "__len__") else sock.default_value)); [nt.links.remove(l) for l in list(sock.links)]
    if value is not None: sock.default_value = value
for m in bpy.data.materials:
    if not m.use_nodes: continue
    for b in [n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"]:
        for s, v in (("Metallic", 0), ("Transmission Weight", 0), ("Alpha", 1)):
            cut(m.node_tree, b.inputs[s], v)
        if m.name in ("net",): b.inputs["Alpha"].default_value = .3
        for l in list(b.inputs["Base Color"].links):
            if "leaves" in m.name or "fern" in m.name: cut(m.node_tree, b.inputs["Base Color"], (.12, .2, .06, 1)); break
only([shell]); me = shell.data; me.uv_layers.active = me.uv_layers.new(name="Light"); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0012, area_weight=0, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT"); log("unwrapped")
b = S.render.bake; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False; b.margin = 6; S.cycles.use_denoising = False
im = bpy.data.images.new("light", R, R, float_buffer=True, alpha=False)
for s in shell.material_slots: nt = s.material.node_tree; n = nt.nodes.new("ShaderNodeTexImage"); n.image = im; nt.nodes.active = n
V = {}
CLOTH = re.compile("linen|net|quilt|canopy|hull|fern|leaves|tree|plant")
def merge(name, os_):
    """One mesh standing in for many, in a known order, so each hour is a single bake."""
    vs, li, tot, sm, mi, slots, span, off = [], [], [], [], [], [], [], 0
    for o in os_:
        me = o.data; n = len(me.vertices); q = np.empty(n * 3, np.float32); me.vertices.foreach_get("co", q); M = np.array(o.matrix_world); q = q.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; vs.append(q); l = np.empty(len(me.loops), np.int64); me.loops.foreach_get("vertex_index", l); li.append(l + off); P = len(me.polygons)
        for lst, k, d in ((tot, "loop_total", np.int64), (sm, "use_smooth", bool), (mi, "material_index", np.int64)): x = np.empty(P, d); me.polygons.foreach_get(k, x); lst.append(x + len(slots) if k == "material_index" else x)
        twin = bool(CLOTH.search(o.name)); span.append((o.name, off, n, twin)); off += n
        if twin:    # the same sheet facing the other way
            vs.append(q); d = np.cumsum(tot[-1]); st = d - tot[-1]; rv = np.repeat(st + d - 1, tot[-1]) - np.arange(len(l)); li.append(l[rv] + off); tot.append(tot[-1]); sm.append(sm[-1]); mi.append(mi[-1]); off += n
        slots += [m for m in me.materials] or [None]
    me = bpy.data.meshes.new(name); tot = np.concatenate(tot); li = np.concatenate(li); me.vertices.add(off); me.vertices.foreach_set("co", np.concatenate(vs).astype(np.float32).ravel()); me.loops.add(len(li)); me.loops.foreach_set("vertex_index", li); me.polygons.add(len(tot)); me.polygons.foreach_set("loop_start", np.concatenate([[0], np.cumsum(tot)[:-1]]))
    for m in slots: me.materials.append(m)
    me.polygons.foreach_set("material_index", np.concatenate(mi)); me.polygons.foreach_set("use_smooth", np.concatenate(sm)); me.update(calc_edges=True); me.color_attributes.new("Bake", "FLOAT_COLOR", "CORNER"); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); [setattr(x, "hide_render", True) for x in os_]; return o, span
for m in {s.material for o in vert for s in o.material_slots if s.material}:       # the stand-in has no texture coordinates
    for n in [n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"]:
        if m.name in ("teak", "deck", "linen", "stone"): continue
        if n.inputs["Base Color"].links: cut(m.node_tree, n.inputs["Base Color"], (.4, .33, .27, 1))
        if n.inputs["Normal"].links: cut(m.node_tree, n.inputs["Normal"])
MF, MP = merge("fixed", fixed), merge("picked", picks)
def verts(mo, h):
    o, span = mo; S.cycles.samples = NV; b.target = "VERTEX_COLORS"; only([o]); bpy.ops.object.bake(type="DIFFUSE"); me = o.data; n = len(me.loops); q = np.empty(n * 4, np.float32); me.color_attributes["Bake"].data.foreach_get("color", q); li = np.empty(n, np.int64); me.loops.foreach_get("vertex_index", li); c = np.bincount(li, minlength=len(me.vertices)).clip(1)
    r = np.stack([np.bincount(li, q[i::4], len(me.vertices)) / c for i in range(3)], 1)
    for k, a, n, twin in span:
        x = r[a:a + n]
        if twin: y = r[a + n:a + 2 * n]; x = .6 * np.maximum(x, y) + .4 * np.minimum(x, y)
        V[k, h] = x / (.3 if "net" in k else 1)
for h in light.HOURS:
    light.set_hour(h, 1 if h == "night" else 0)
    MP[0].hide_render = True
    S.cycles.samples = NM; b.target = "IMAGE_TEXTURES"; only([shell]); bpy.ops.object.bake(type="DIFFUSE"); a = np.empty(R * R * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(R, R, 4)[::-1, :, :3].astype(np.float32); np.save(f"{TMP}/{h}.npy", a); log("map", h, np.percentile(a, [50, 90, 99, 99.8]).round(3))
    verts(MF, h); MP[0].hide_render = False; verts(MP, h); log("vertices", h)
SC = {h: float(max(.05, np.percentile(np.load(f"{TMP}/{h}.npy").max(2), 99.7))) for h in light.HOURS}
json.dump(SC, open(K.ROOT + "/src/light.json", "w"))
for o in vert:
    me = o.data; [me.color_attributes.remove(c) for c in list(me.color_attributes)]
    for h in light.HOURS: me.attributes.new("_" + h, "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.sqrt(np.clip(V[o.name, h] / SC[h], 0, 1)).astype(np.float32).ravel())
for o in flames: me = o.data; [me.color_attributes.remove(c) for c in list(me.color_attributes)]
for n in list(shell.material_slots): [n.material.node_tree.nodes.remove(x) for x in list(n.material.node_tree.nodes) if x.type == "TEX_IMAGE"]
for nt, links, sock, v in reversed(CUT):
    sock.default_value = v
    for a, b_, c, d in links: nt.links.new(b_, d)
E = dict(export_format="GLB", use_selection=True, export_attributes=True, export_vertex_color="NONE", export_apply=False)
shell.data.uv_layers.active = shell.data.uv_layers[0]; only([shell]); bpy.ops.export_scene.gltf(filepath=f"{TMP}/shell.glb", export_image_format="NONE", **E)
only(vert + flames); bpy.ops.export_scene.gltf(filepath=f"{TMP}/props.glb", export_image_format="AUTO", **E)
log("EXPORTED", *[f"{n} {os.path.getsize(f'{TMP}/{n}.glb') // 1024} KB" for n in ("shell", "props")], {k: round(v, 2) for k, v in SC.items()})
