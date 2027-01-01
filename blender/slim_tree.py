"""Makes light versions of the heavy plants once: .cache/slim.blend. Leaves are thinned whole, then grown to keep the crown full."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, kit as K, time
bpy.ops.wm.read_factory_settings(use_empty=True); t0 = time.time(); rng = np.random.default_rng(4); keep = set()
def load(mid):
    a = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{K.PH}/models/{mid}/{mid}.gltf"); return [o for o in bpy.data.objects if o not in a and o.type == "MESH"]
def only(os_):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active = os_[0]
def decimate(o, r):
    only([o]); m = o.modifiers.new("d", "DECIMATE"); m.ratio = r; bpy.ops.object.modifier_apply(modifier="d")
def thin(o, frac, grow):
    me = o.data; n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); nl = len(me.loops); li = np.empty(nl, np.int64); me.loops.foreach_get("vertex_index", li); f = li.reshape(-1, 3)
    q = np.unique(np.round(co * 20000).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); lab = np.arange(q.max() + 1); g = q[f]      # join split vertices so a leaf is one island
    for _ in range(60):
        m = lab[g].min(1); new = lab.copy(); np.minimum.at(new, g.ravel(), np.repeat(m, 3)); new = new[new]
        if (new == lab).all(): break
        lab = new
    ids, isl = np.unique(lab[q], return_inverse=True); isl = isl.ravel(); cnt = np.bincount(isl); k = rng.random(len(ids)) < frac; c = np.stack([np.bincount(isl, co[:, i]) / cnt for i in range(3)], 1)
    co2 = c[isl] + (co - c[isl]) * grow; fk = k[isl[f[:, 0]]]; uv = np.empty(nl * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 3, 2)[fk].reshape(-1); used, idx = np.unique(f[fk], return_inverse=True)
    nm = bpy.data.meshes.new("leaves"); nm.from_pydata(co2[used], [], idx.reshape(-1, 3).tolist()); nm.uv_layers.new(name="UVMap").data.foreach_set("uv", uv); nm.materials.append(me.materials[0]); nm.shade_smooth(); o.data = nm; print("islands", len(ids), "kept", int(k.sum()), "tris", int(fk.sum()), flush=True)
o = load("jacaranda_tree")[0]; only([o]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.separate(type="MATERIAL"); bpy.ops.object.mode_set(mode="OBJECT"); parts = list(bpy.context.selected_objects); print("split %.0f" % (time.time() - t0), flush=True)
for p in parts:
    m = p.data.materials[0].name; tris = len(p.data.polygons)
    if "leaves" in m: thin(p, min(1, 84000 / tris), 2.1)
    else: thin(p, .35, 1.0) if "branches" in m else None; decimate(p, (26000 if "branches" in m else 7000) / len(p.data.polygons))
    print(m, tris, "->", len(p.data.polygons), "%.0f" % (time.time() - t0), flush=True)
only(parts); bpy.ops.object.join(); j = bpy.context.view_layer.objects.active; j.data.name = "slim_jacaranda_tree"; keep.add(j.data)
ps = load("pachira_aquatica_01"); [only([p]) or bpy.ops.object.transform_apply(location=True, rotation=True, scale=True) for p in ps]; groups = []
for p in sorted(ps, key=lambda p: p.matrix_world.translation.x):
    c = sum((v.co.x for v in p.data.vertices)) / len(p.data.vertices); h = next((g for g in groups if abs(g[0] - c) < .7), None); h[1].append(p) if h else groups.append([c, [p]])
for i, (c, g) in enumerate(groups):
    only(g); len(g) > 1 and bpy.ops.object.join(); q = bpy.context.view_layer.objects.active; n = len(q.data.polygons); n > 9000 and decimate(q, 9000 / n); q.data.name = f"slim_pachira_aquatica_01_{i}"; keep.add(q.data); print("pachira", i, round(c, 2), n, [round(d, 2) for d in q.dimensions])
bpy.data.libraries.write(K.ROOT + "/.cache/slim.blend", keep, fake_user=True); print("SLIM done %.0f s" % (time.time() - t0))
