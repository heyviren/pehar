"""Small modelling helpers. Blender axes: x right, y away from the lake, z up. Metres."""
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix
from mathutils.geometry import tessellate_polygon

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PH = os.path.join(ROOT, ".cache", "ph")
TAU = math.tau
MATS = {}


def mat(name, color=(.8, .8, .8), rough=.6, tex=None, size=2.0, metal=0.0, emit=0.0, tint=None, bump=1.0):
    """A material. tex is a Poly Haven texture that repeats every `size` metres (UVs are in metres)."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit: b.inputs["Emission Color"].default_value = (*color, 1); b.inputs["Emission Strength"].default_value = emit
    if tex:
        uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"; mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / size,) * 3; nt.links.new(uv.outputs[0], mp.inputs[0])
        def img(s, data):
            n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(f"{PH}/tex/{tex}_{s}.jpg", check_existing=True); nt.links.new(mp.outputs[0], n.inputs[0])
            if data: n.image.colorspace_settings.name = "Non-Color"
            return n.outputs[0]
        d = img("d", False)
        if tint:    # keep the texture's detail, move its average towards our colour
            mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1; nt.links.new(d, mx.inputs[6]); mx.inputs[7].default_value = (*tint, 1); d = mx.outputs[2]
        nt.links.new(d, b.inputs["Base Color"]); nt.links.new(img("r", True), b.inputs["Roughness"])
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs[0].default_value = bump; nt.links.new(img("n", True), nm.inputs[1]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
    MATS[name] = m
    return m


def obj(name, bm, material, smooth=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth()
    me.materials.append(MATS[material] if isinstance(material, str) else material)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return o


def box_uv(o):
    """World-space UVs in metres, so every texture keeps one real scale."""
    me = o.data; uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap"); M = o.matrix_world; R = M.to_3x3()
    for p in me.polygons:
        n = R @ p.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for l in p.loop_indices:
            q = M @ me.vertices[me.loops[l].vertex_index].co
            uv.data[l].uv = (q.y, q.z) if a == 0 else (q.x, q.z) if a == 1 else (q.x, q.y)


def slope_uv(o, along=1):
    """UVs for a pitched roof: reeds run down the slope."""
    uv = o.data.uv_layers["UVMap"]
    for p in o.data.polygons:
        for l in p.loop_indices: q = o.data.vertices[o.data.loops[l].vertex_index].co; uv.data[l].uv = (q.y, math.hypot(q.x, q.z - 7.5) + (.5 * q.z if abs(p.normal.y) > .9 else 0))


def box(x0, x1, y0, y1, z0, z1, m, name="shell", bevel=0.0, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) @ Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1)))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, profile=.5, affect="EDGES")
    o = obj(name, bm, m, smooth=bevel > .03); box_uv(o); return o


def plate(outer, holes, z0, z1, m, name="shell", frame=None):
    """A slab from a 2D outline with holes. frame(u, v, w) -> xyz lets the same code stand up as a wall."""
    f = frame or (lambda u, v, w: (u, v, w)); loops = [outer, *holes]; flat = [p for l in loops for p in l]
    tri = tessellate_polygon([[Vector((u, v, 0)) for u, v in l] for l in loops]); bm = bmesh.new()
    a = [bm.verts.new(f(u, v, z0)) for u, v in flat]; b = [bm.verts.new(f(u, v, z1)) for u, v in flat]
    for t in tri:
        bm.faces.new([a[i] for i in t]); bm.faces.new([b[i] for i in reversed(t)])
    k = 0
    for l in loops:
        n = len(l)
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[k + i], a[k + j], b[k + j], b[k + i]))
        k += n
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = obj(name, bm, m); box_uv(o); return o


def arch(cx, w, h, rise, base=0.0, n=14):
    """Opening outline: straight sides, soft pointed top."""
    s = h - rise; pts = [(cx + w / 2, base), (cx + w / 2, s)]
    for i in range(1, n): t = i / n; pts.append((cx + w / 2 * (1 - t ** 1.9), s + rise * (1 - (1 - t) ** 1.9)))
    pts.append((cx, h)); pts += [(2 * cx - x, y) for x, y in reversed(pts[:-1])]
    return pts


def wall_x(x0, x1, y, t, h, holes, m, z=0.0):   # wall running along x; openings that reach the floor start just below it
    return plate([(x0, z - .02), (x1, z - .02), (x1, h), (x0, h)], holes, y, y + t, m, frame=lambda u, v, w: (u, w, v))


def wall_y(y0, y1, x, t, h, holes, m, z=0.0):
    return plate([(y0, z - .02), (y1, z - .02), (y1, h), (y0, h)], holes, x, x + t, m, frame=lambda u, v, w: (w, u, v))


def tube(a, b, r, m, name="detail", n=10, r2=None):
    a, b = Vector(a), Vector(b); d = b - a; bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length, matrix=Matrix.Translation((a + b) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4())
    o = obj(name, bm, m, smooth=n > 6); box_uv(o); return o


def lathe(profile, at, m, name="detail", n=24):
    bm = bmesh.new(); rings = [[bm.verts.new((at[0] + r * math.cos(TAU * i / n), at[1] + r * math.sin(TAU * i / n), at[2] + z)) for i in range(n)] for r, z in profile]
    for p, q in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = obj(name, bm, m, smooth=True); box_uv(o); return o


def pillow(at, size, m, rot=(0, 0, 0), name="detail"):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=14, radius=1)
    pw = lambda v, e: math.copysign(abs(v) ** e, v)
    for v in bm.verts: x, y, z = v.co; k = max(abs(x), abs(y)); v.co = (pw(x, .55) * size[0] / 2, pw(y, .55) * size[1] / 2, pw(z, .9) * size[2] / 2 * (1 - .25 * k ** 4))
    from mathutils import Euler
    bm.transform(Matrix.Translation(at) @ Euler(rot).to_matrix().to_4x4()); o = obj(name, bm, m, smooth=True); box_uv(o); return o


def cloth(fn, nu, nv, m, name="detail"):
    bm = bmesh.new(); g = [[bm.verts.new(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    o = obj(name, bm, m, smooth=True); uv = o.data.uv_layers.new(name="UVMap")
    for l in o.data.loops: q = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (q.x + q.y, q.z if abs(o.data.vertices[l.vertex_index].normal.z) < .6 else q.y)
    return o


def curtain(x0, x1, y, h, m, folds=9, depth=.07, seed=0, name="detail", axis="x", z=0.0):
    r = random.Random(seed); ph = r.random() * 6
    def f(u, v):
        w = math.sin(u * folds * TAU + ph) * depth * (.55 + .45 * (1 - v)) + math.sin(u * 7 + v * 2 + ph) * .02; a = x0 + (x1 - x0) * u
        return (a, y + w, z + .02 + v * (h - .02)) if axis == "x" else (y + w, a, z + .02 + v * (h - .02))
    return cloth(f, folds * 10, 10, m, name)


_lib = {}


def ph(mid, at, s=1.0, rz=0.0, name="prop", part=None, ground=True):
    """Place a Poly Haven model. part picks one object of a set by index. Copies share their mesh."""
    if mid in ("jacaranda_tree", "pachira_aquatica_01") and mid not in _lib:     # light versions from slim_tree.py
        with bpy.data.libraries.load(ROOT + "/.cache/slim.blend") as (a, b): b.meshes = sorted(n for n in a.meshes if n.startswith("slim_" + mid))
        _lib[mid] = list(b.meshes)
        for me in b.meshes:
            for c in me.color_attributes: c.data.foreach_set("color", [1.0] * (len(c.data) * 4))      # the material multiplies by this
        for m in {m for me in b.meshes for m in me.materials}:      # sun comes through real leaves
            if "leaves" in m.name and not m.get("lit"):
                m["lit"] = 1; nt = m.node_tree; p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); i = p.inputs["Base Color"]; g = nt.nodes.new("ShaderNodeVectorMath"); g.operation = "MULTIPLY"; g.inputs[1].default_value = (2.1, 2.2, 1.5); nt.links.new(i.links[0].from_socket, g.inputs[0]); nt.links.new(g.outputs[0], i)
    if mid not in _lib:
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{PH}/models/{mid}/{mid}.gltf"); new = [o for o in bpy.data.objects if o not in before]; src = []
        for o in sorted((o for o in new if o.type == "MESH"), key=lambda o: o.name):
            o.data.transform(o.matrix_world); src.append(o.data)
        for o in new: bpy.data.objects.remove(o)
        _lib[mid] = src
    src = _lib[mid] if part is None else [_lib[mid][part]]; out = []
    vs = [v.co for me in src for v in me.vertices]; lo = [min(v[i] for v in vs) for i in range(3)]; hi = [max(v[i] for v in vs) for i in range(3)]
    c = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2] if ground else 0))
    for me in src:
        o = bpy.data.objects.new(f"{name}", me); bpy.context.scene.collection.objects.link(o)
        o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Scale(s, 4) @ Matrix.Translation(-c); out.append(o)
    return out
