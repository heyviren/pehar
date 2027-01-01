"""Builds the hotel and saves .cache/pehar.blend.
Object names: <group>__<material or thing>. Groups: shell (lightmap), prop/detail (light per vertex), swing, pick-<choice> (shown when chosen), glow (flames), tree, far, lake."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, math, random, json
from mathutils import Vector
import kit as K
from kit import mat, box, plate, arch, wall_x, wall_y, tube, lathe, pillow, curtain, cloth, ph, TAU
bpy.ops.wm.read_factory_settings(use_empty=True); R = random.Random(8)

mat("plaster", tex="patterned_clay_plaster", size=2.4, tint=(1.35, 1.12, 1.02), bump=.8)
mat("stone", tex="stone_pavers", size=3.0, tint=(3.1, 2.8, 2.5), bump=.7)
mat("teak", tex="teak_veneer", size=1.6, tint=(.72, .6, .5)); mat("deck", tex="teak_veneer", size=1.9, tint=(.62, .6, .6))
mat("reed", tex="reed_roof_03", size=3.4, tint=(1.75, 1.35, 1.0)); mat("mosaic", tex="marble_mosaic_tiles", size=1.2, tint=(.8, 2.3, 2.4), bump=.5)
mat("grass", tex="leafy_grass", size=3.0); mat("linen", (.86, .81, .73), .9, tex="rough_linen", size=.9, tint=(2.0, 1.45, 1.05)); mat("indigo", (.05, .075, .19), .9); mat("madder", (.42, .075, .05), .9); mat("rug", (.36, .09, .06), .95)
mat("net", (.95, .93, .88), .9); mat("brass", (.72, .46, .17), .28, metal=1); mat("iron", (.03, .028, .026), .5, metal=.6); mat("clay", (.44, .17, .085), .8); mat("white", (.85, .83, .79), .5); mat("petal", (.95, .32, .03), .8); mat("chai", (.28, .1, .03), .2)
mat("flame", (1, .5, .14), emit=30); mat("hill", (.1, .14, .12), 1); mat("lakebed", (.02, .035, .04), .3)
L = []          # lamps: x, y, z, watts
H = 3.7         # wall height
glow = lambda p, r=.022, h=.075, n="glow__flame": lathe([(0, 0), (r * .8, h * .18), (r, h * .36), (r * .5, h * .7), (0, h)], p, "flame", n, 10)

# ---- ground, terrace, jetty -------------------------------------------------
circle = lambda cx, cy, r, n=40: [(cx + r * math.cos(TAU * i / n), cy + r * math.sin(TAU * i / n)) for i in range(n)]
FIRE = (-10.2, -5.4); POOL = (4.6, 14.6, -8.4, -3.2); BATH = (-12.4, -7.0, 2.6, 6.0)
rect = lambda a, b, c, d: [(a, c), (b, c), (b, d), (a, d)]
plate(rect(-16.5, 16.5, -10, 8.2), [circle(*FIRE, 2.5), rect(*POOL), rect(*BATH)], -.5, 0, "stone")
box(-16.7, 16.7, -10.35, -9.99, -1.6, -.16, "stone"); box(-16.9, -16.4, -10.35, 8.2, -1.6, -.16, "stone"); box(16.4, 16.9, -10.35, 8.2, -1.6, -.16, "stone")
for i in range(3): box(-2.2, 2.2, -10.35 - .36 * (i + 1), -10.3 - .36 * i, -1.6, -.16 - .17 * i - .0, "stone")
plate(circle(*FIRE, 2.56), [], -.5, -.46, "stone"); plate(circle(*FIRE, 2.52), [circle(*FIRE, 2.46)], -.5, -.002, "plaster")
seat = [(FIRE[0] + 2.44 * math.cos(a), FIRE[1] + 2.44 * math.sin(a)) for a in [math.radians(20 + 5 * i) for i in range(41)]] + [(FIRE[0] + 1.75 * math.cos(a), FIRE[1] + 1.75 * math.sin(a)) for a in [math.radians(220 - 5 * i) for i in range(41)]]
plate(seat, [], -.46, -.14, "plaster")
for i in range(5):      # cushions on the sunken bench
    a = math.radians(42 + 39 * i); pillow((FIRE[0] + 2.08 * math.cos(a), FIRE[1] + 2.08 * math.sin(a), -.06), (1.3, .62, .17), "linen", (0, 0, a + math.pi / 2), "detail__linen"); pillow((FIRE[0] + 2.3 * math.cos(a), FIRE[1] + 2.3 * math.sin(a), .12), (.5, .42, .16), ["indigo", "madder"][i % 2], (1.2, 0, a - math.pi / 2), "detail__cushion")
for x0, x1, y0, y1, d in ((*POOL, 1.35), (*BATH, .75)):
    box(x0 - .02, x1 + .02, y0 - .02, y1 + .02, -d - .1, -d, "mosaic")
    for a in ((x0 - .12, x0, y0 - .1, y1 + .1), (x1, x1 + .12, y0 - .1, y1 + .1), (x0, x1, y0 - .12, y0), (x0, x1, y1, y1 + .12)): box(*a, -d, -.012, "mosaic")
n = 58
for i in range(n): y = -11.2 - i * .29; box(-1.45, 1.45, y - .135, y + .135, -.2 + R.uniform(-.006, .006), -.14, "deck")
for i in range(7):
    for s in (-1, 1): tube((s * 1.38, -11.6 - i * 2.65, -2.2), (s * 1.38, -11.6 - i * 2.65, .32 if i % 2 else .1), .075, "teak", "shell")
box(-3.2, 3.2, -30.6, -27.9, -.2, -.14, "deck")
for x in (-3.05, 3.05):
    for y in (-30.4, -28.1): tube((x, y, -2.2), (x, y, .5), .085, "teak", "shell")
plate(rect(-60, 60, 8.2, 60), [], -.35, -.3, "grass"); plate(rect(-60, -16.9, -6, 8.2), [], -.45, -.4, "grass"); plate(rect(16.9, 60, -6, 8.2), [], -.45, -.4, "grass")

# ---- wings: thick rose plaster, soft pointed arches ---------------------------
T = .55
ow = [arch(x, 2.5, 3.05, 1.15, -.01) for x in (-13.0, -9.7, -6.4)]; oe = [arch(x, 2.5, 3.05, 1.15, -.01) for x in (6.4, 9.7, 13.0)]
wall_x(-15.5, -4.2, 0, T, H, ow, "plaster"); wall_x(4.2, 15.5, 0, T, H, oe, "plaster")
wall_x(-15.5, -4.2, 7.4, T, H, [arch(x, .8, 2.7, .5, 1.1) for x in (-12.5, -9.7, -6.9)], "plaster"); wall_x(4.2, 15.5, 7.4, T, H, [arch(5.35, 1.0, 2.3, .5, -.01)], "plaster")
for x, holes in ((-15.5, [arch(3.9, .7, 2.7, .45, 1.1)]), (-4.75, [arch(4.0, 1.5, 2.6, .8, -.01)]), (4.2, [arch(3.0, 1.5, 2.6, .8, -.01)]), (14.95, [arch(3.6, 2.2, 2.9, .95, .55)])): wall_y(T, 7.4, x, T, H, holes, "plaster")
for x0, x1 in ((-15.5, -4.2), (4.2, 15.5)):
    box(x0, x1, 0, 7.95, H, H + .3, "plaster"); box(x0 - .12, x1 + .12, -.14, 8.07, H + .08, H + .22, "stone")
    for a in ((x0, x1, 0, .3), (x0, x1, 7.65, 7.95), (x0, x0 + .3, .3, 7.65), (x1 - .3, x1, .3, 7.65)): box(*a, H + .3, H + .82, "plaster")
    box(x0 + .3, x1 - .3, .3, 7.65, H + .3, H + .33, "stone")
    for i in range(9): x = x0 + .9 + i * (x1 - x0 - 1.8) / 8; box(x - .07, x + .07, T, 7.4, H - .2, H, "teak")
box(4.75, 14.95, T, 7.4, .0, .03, "teak")
# hall: open pavilion under a high reed roof
for s in (-1, 1):
    for y in (.3, 2.75, 5.2, 7.65): box(s * 3.75 - .17, s * 3.75 + .17, y - .17, y + .17, 0, 4.15, "teak"); box(s * 3.75 - .27, s * 3.75 + .27, y - .27, y + .27, 0, .22, "stone")
    box(s * 3.75 - .15, s * 3.75 + .15, -.6, 8.5, 4.15, 4.45, "teak")
RZ, EV, YO = 7.35, 4.15, (-1.25, 9.2)
for s in (-1, 1):       # thick thatch, each side a slab
    a, b = (0, RZ), (s * 4.95, EV - .2); nx, nz = .42 * math.cos(.58) * 0, .42
    K.slope_uv(plate([(0, RZ), (s * 4.95, EV - .25), (s * 4.95, EV + .17), (0, RZ + nz)], [], *YO, "reed", frame=lambda u, v, w: (u, w, v)))
    for i in range(8): y = -.9 + i * 1.38; tube((0, y, RZ - .07), (s * 4.7, y, EV - .15), .065, "teak", "shell", 8)
tube((0, -1.3, RZ - .1), (0, 9.25, RZ - .1), .11, "teak", "shell"); tube((0, -1.35, RZ + .42), (0, 9.3, RZ + .42), .2, "reed", "shell", 12)
for y in (.3, 7.65): box(-3.75, 3.75, y - .12, y + .12, 4.15, 4.4, "teak"); tube((0, y, 4.4), (0, y, RZ - .1), .09, "teak", "shell")

# ---- the swing in the hall -----------------------------------------------------
box(-1.15, 1.15, 3.3, 4.2, .5, .57, "teak", "swing__teak", .015)
pillow((0, 3.75, .63), (2.2, .86, .15), "linen", name="swing__linen"); pillow((-.85, 3.85, .84), (.5, .42, .18), "madder", (1.15, 0, 1.3), "swing__cushion"); pillow((.88, 3.85, .84), (.5, .42, .18), "indigo", (1.15, 0, -1.3), "swing__cushion")
for x in (-1.08, 1.08):
    for y in (3.36, 4.14): tube((x, y, .55), (x, 3.75 + (y - 3.75) * .35, 4.9), .012, "brass", "swing__chain", 6); K.pillow((x, y, .6), (.06, .06, .07), "brass", name="swing__chain")
box(-1.3, 1.3, 3.66, 3.84, 4.85, 5.0, "teak"); [tube((s * 1.2, 3.75, 4.9), (s * 2.95, 3.75, 5.35), .05, "teak", "shell") for s in (-1, 1)]
for x, y, z in ((-2.3, 1.5, 3.0), (2.3, 1.5, 2.75), (-2.3, 6.2, 2.75), (2.3, 6.2, 3.0)):
    ph("brass_diya_lantern", (x, y, z), 1.5, name="prop__lantern"); tube((x, y, z + .6), (x, y, 5.1), .006, "brass", "detail__brass", 5); glow((x, y, z + .06)); L.append((x, y, z + .1, 38))
ph("chinese_tea_table", (-2.6, 5.5, 0), .95, name="prop__table"); ph("brass_vase_03", (-2.6, 5.5, .47), 2.4, name="prop__vase"); ph("pachira_aquatica_01", (2.75, 6.5, .35), 1.15, part=0, name="prop__plant"); ph("planter_pot_clay", (2.75, 6.5, 0), 2.2, name="prop__pot")

# ---- suite ------------------------------------------------------------------------
def bed(cx, cy, z, w=2.0, l=2.15, cover="indigo", g="detail"):
    box(cx - w / 2 - .14, cx + w / 2 + .14, cy - l / 2 - .1, cy + l / 2 + .06, z + .12, z + .3, "teak", g + "__teak", .02); [box(cx + sx * (w / 2 - .1) - .06, cx + sx * (w / 2 - .1) + .06, cy + sy * (l / 2 - .2) - .06, cy + sy * (l / 2 - .2) + .06, z, z + .13, "teak", g + "__teak") for sx in (-1, 1) for sy in (-1, 1)]
    box(cx - w / 2, cx + w / 2, cy - l / 2, cy + l / 2, z + .29, z + .56, "linen", g + "__linen", .07, 4)
    def quilt(u, v):
        x = (u - .5) * (w + .36); y = cy - l / 2 - .06 + v * l * .62; e = max(0, abs(x) - w / 2 + .02); f = max(0, cy - l / 2 + .02 - y); return (cx + math.copysign(min(abs(x), w / 2 + .035 + e * .1), x), y + f * .3, z + .59 + .014 * math.sin(x * 7 + y * 3) * math.cos(y * 6 - x) - e * 1.5 - f * 2.2)
    cloth(quilt, 46, 34, cover, g + "__quilt"); box(cx - w / 2 - .03, cx + w / 2 + .03, cy + l * .085, cy + l * .2, z + .57, z + .63, "linen", g + "__linen", .028, 3)
    for s in (-1, 1): pillow((cx + s * .49, cy + l / 2 - .3, z + .7), (.84, .54, .24), "linen", (.5, 0, s * .03), g + "__linen"); pillow((cx + s * .36, cy + l / 2 - .62, z + .7), (.5, .42, .18), "madder" if s > 0 else cover, (.75, 0, s * .15), g + "__cushion")
bed(9.9, 6.15, .03)
plate([(8.35, .03), (11.45, .03), (11.45, 1.35), (8.35, 1.35)], [], 7.3, 7.4, "teak", frame=lambda u, v, w: (u, w, v))
for s in (-1, 1): ph("side_table_01", (9.9 + s * 1.55, 6.9, .03), .9, name="prop__side"); x = 9.9 + s * 1.55; ph("brass_diya_lantern", (x, 6.9, .6), 1.15, name="prop__lantern"); glow((x, 6.9, .65)); L.append((x, 6.85, .78, 26))
plate(rect(7.6, 12.2, 2.3, 5.6), [], .03, .045, "rug", "detail__rug"); plate(rect(7.72, 12.08, 2.42, 5.48), [rect(7.8, 12.0, 2.5, 5.4)], .045, .047, "linen", "detail__linen")
ph("mid_century_lounge_chair", (12.9, 2.3, .03), .95, 2.5, name="prop__chair"); ph("wooden_stool_01", (11.9, 1.75, .03), .9, name="prop__stool"); ph("vintage_suitcase", (6.1, 6.7, .03), .9, part=0, rz=.1, name="prop__case"); ph("ornate_mirror_01", (4.83, 5.6, .25), 2.5, math.pi / 2, name="prop__mirror"); ph("pachira_aquatica_01", (14.2, 6.6, .3), 1.05, part=2, name="prop__plant"); ph("planter_pot_clay", (14.2, 6.6, .03), 2.0, name="prop__pot")
L.append((6.0, 3.5, 2.6, 30)); ph("brass_diya_lantern", (6.0, 3.5, 2.5), 1.4, name="prop__lantern"); tube((6, 3.5, 3.1), (6, 3.5, 3.5), .006, "brass", "detail__brass", 5); glow((6.0, 3.5, 2.56))
for i, x in enumerate((6.4, 9.7, 13.0)): curtain(x - 1.55, x - .98, T + .16, 3.1, "linen", 4, seed=i); curtain(x + .98, x + 1.55, T + .16, 3.1, "linen", 4, seed=i + 9)
bpy.context.view_layer.update()
for o in [o for o in bpy.data.objects if o.name.startswith("detail") and "__" not in o.name]: o.name = "detail__linen"
for s in (0, 1): curtain((2.05, 4.75)[s], (2.5, 5.2)[s], 14.82, 3.05, "linen", 3, seed=20 + s, name="detail__linen", axis="y")
tube((14.82, 1.9, 3.05), (14.82, 5.35, 3.05), .014, "brass", "detail__brass"); tube((4.9, T + .16, 3.12), (14.7, T + .16, 3.12), .014, "brass", "detail__brass")

# ---- bath house --------------------------------------------------------------------
for i, x in enumerate((-12.5, -9.7, -6.9)): L.append((x, 7.0, 1.55, 20)); glow((x, 7.42, 1.15), .02, .07); lathe([(0, 0), (.05, .005), (.065, .035), (.055, .03), (0, .012)], (x, 7.42, 1.11), "clay", "detail__clay", 14)
for i in range(4): box(-13.9 + i * 0, -13.1, 2.6 + i * .9, 3.3 + i * .9, 0, .42, "stone", "shell") if i in (0, 3) else None
ph("brass_pot_01", (-13.5, 2.95, .42), 1.0, name="prop__brasspot"); ph("wicker_basket_01", (-13.5, 5.65, .42), 1.1, 1.57, name="prop__basket")
for i in range(3): box(-13.68, -13.32, 5.5, 5.8, .46 + i * .07, .525 + i * .07, "linen", "detail__linen", .025, 3)

# ---- fire and dinner -----------------------------------------------------------------
ph("stone_fire_pit", (*FIRE, -.46), 1.0, name="prop__firepit"); L.append((FIRE[0], FIRE[1], .3, 230))
for i in range(5): a = i * 1.26; tube((FIRE[0] + .3 * math.cos(a), FIRE[1] + .3 * math.sin(a), -.34), (FIRE[0] - .05 * math.cos(a), FIRE[1] - .05 * math.sin(a), .02), .045, "iron", "detail__log", 7)
for i, (r, a, h) in enumerate(((.0, 0, .95), (.17, .4, .7), (.2, 2.3, .78), (.19, 4.2, .6), (.3, 5.4, .36), (.3, 1.4, .4), (.28, 3.3, .44))): glow((FIRE[0] + r * math.cos(a), FIRE[1] + r * math.sin(a), -.25), .07 + h * .1, h, "still__flame")
TB = (-5.6, -4.6); ph("round_wooden_table_01", (*TB, 0), .88, name="prop__dining"); ph("modern_arm_chair_01", (TB[0] - 1.15, TB[1] + .1, 0), .95, math.pi / 2, name="prop__chair"); ph("modern_arm_chair_01", (TB[0] + 1.15, TB[1] + .1, 0), .95, -math.pi / 2, name="prop__chair")

# ---- roof -------------------------------------------------------------------------------
Z = H + .33; RB = (9.9, 4.6); bed(*RB, Z, 1.9, 2.1, "madder"); w, l, h = 1.25, 1.35, 2.25
for sx in (-1, 1):
    for sy in (-1, 1): tube((RB[0] + sx * w, RB[1] + sy * l, Z), (RB[0] + sx * w, RB[1] + sy * l, Z + h), .03, "teak", "detail__teak")
    tube((RB[0] + sx * w, RB[1] - l, Z + h), (RB[0] + sx * w, RB[1] + l, Z + h), .024, "teak", "detail__teak"); tube((RB[0] - w, RB[1] + sx * l, Z + h), (RB[0] + w, RB[1] + sx * l, Z + h), .024, "teak", "detail__teak")
plate(rect(7.9, 11.9, 1.6, 6.3), [], Z, Z + .012, "rug", "detail__rug")
for i, (x, y) in enumerate(((5.0, .9), (7.4, .9), (12.4, .9), (14.7, .9), (5.0, 4), (14.7, 4.2), (14.7, 7.0), (5, 7))): ph("brass_diya_lantern", (x, y, Z), 1.35, name="prop__lantern"); glow((x, y, Z + .06), .024, .085); L.append((x, y, Z + .2, 12))

# ---- what appears when a guest chooses it ---------------------------------------------------
def diya(x, y, z, g):
    lathe([(0, 0), (.05, .004), (.075, .04), (.064, .036), (0, .014)], (x, y, z), "clay", g + "__clay", 14); glow((x, y, z + .035), .017, .06, g + "__flame")
def boat(cx, cy, z, g, rz=0.0, lamp=False):
    N = 26; ln, bw = 3.1, .78; c, s = math.cos(rz), math.sin(rz); W = lambda x, y, q: (cx + x * c - y * s, cy + x * s + y * c, z + q)
    wid = lambda t: bw * max(0, 1 - abs(t) ** 2.6) ** .75; sheer = lambda t: .34 + .3 * abs(t) ** 2.5; keel = lambda t: -.2 + .34 * abs(t) ** 4
    def hull(off): return lambda u, v: (lambda t, a: W(math.sin(a) * max(wid(t) - off, 0), t * (ln - off), keel(t) + off + (sheer(t) - keel(t) - off) * (1 - math.cos(a)) ** .8))(u * 2 - 1, (v - .5) * math.pi)
    cloth(hull(0), N, 12, "deck", g + "__hull"); cloth(hull(.05), N, 12, "teak", g + "__hull"); rim = [[W(s_ * (wid(t) - .02), t * (ln - .02), sheer(t) + .01) for t in [i / 13 - 1 for i in range(27)]] for s_ in (-1, 1)]
    for r in rim: [tube(a, b, .03, "teak", g + "__rim", 6) for a, b in zip(r, r[1:])]
    for y in (-1.5, 0, 1.5): box(-.66, .66, -.17, .17, -.02, .02, "teak", g + "__seat").matrix_world = __import__("mathutils").Matrix.Translation(W(0, y, .2)) @ __import__("mathutils").Matrix.Rotation(rz, 4, "Z")
    for y in (-1.0, 1.0): [tube(W(x, y, .3), W(x * .95, y, 1.75), .022, "teak", g + "__pole", 7) for x in (-.68, .68)]
    cloth(lambda u, v: W((u - .5) * 1.5, (v - .5) * 2.5, 1.75 + .22 * math.cos((u - .5) * math.pi) - .03 * math.sin(v * 9)), 12, 12, "linen", g + "__canopy"); pillow(W(0, .75, .29), (1.1, .5, .14), "indigo", (0, 0, rz), g + "__cushion")
    if lamp: p = W(0, 2.45, .62); diya(*p, g)
boat(2.75, -24.6, -.62, "pick-boat")
ph("vintage_suitcase", (-2.9, 2.2, 0), 1.0, .5, part=1, name="pick-road__case"); [diya(-2.6 + 1.3 * i, .55, 0, "pick-road") for i in range(5)]
net = lambda fx, fy: cloth(lambda u, v: fx(u, v), 60, 8, "net", "pick-starbed__net")
for s in (-1, 1):
    cloth(lambda u, v: (RB[0] + s * (w + .03) + .035 * math.sin(u * 50) * (1.1 - v), RB[1] - l + 2 * l * u, Z + .05 + v * (h - .03)), 60, 8, "net", "pick-starbed__net"); cloth(lambda u, v: (RB[0] + s * (w - .55 * u * (1 - .45 * v)), RB[1] - l - .03 + .035 * math.sin(u * 30) * (1.1 - v), Z + .05 + v * (h - .03)), 30, 8, "net", "pick-starbed__net")
cloth(lambda u, v: (RB[0] - w + 2 * w * u, RB[1] - l + 2 * l * v, Z + h + .02 - .09 * math.sin(u * math.pi) * math.sin(v * math.pi)), 16, 16, "net", "pick-starbed__net")
for i in range(44):
    while True:
        x, y = R.uniform(POOL[0] + .3, POOL[1] - .3), R.uniform(POOL[2] + .3, POOL[3] - .3)
        if all((x - a) ** 2 + (y - b) ** 2 > .5 for a, b in globals().setdefault("DY", [])): DY.append((x, y)); break
    diya(x, y, -.045, "pick-diyas")
box(1.6, 3.5, -7.5, -6.6, .0, .16, "teak", "pick-massage__teak", .02); box(1.63, 3.47, -7.47, -6.63, .16, .28, "linen", "pick-massage__linen", .05, 3); pillow((1.9, -7.05, .34), (.35, .6, .14), "indigo", name="pick-massage__cushion"); ph("brass_pot_01", (3.85, -6.5, 0), .8, name="pick-massage__pot"); [box(3.0, 3.36, -7.22, -6.88, .285 + i * .06, .34 + i * .06, "white", "pick-massage__linen", .022, 3) for i in range(3)]; diya(3.9, -7.3, 0, "pick-massage")
tz = .865; g = "pick-fire"
ph("brass_goblets", (TB[0], TB[1] + .32, tz), .62, .4, name=g + "__goblets"); ph("wooden_bowl_01", (TB[0] + .02, TB[1] - .2, tz), .8, name=g + "__bowl"); [ph("food_pomegranate_01", (TB[0] + dx, TB[1] - .2 + dy, tz + .035), .85, a, name=g + "__fruit") for dx, dy, a in ((-.05, .02, 0), (.05, -.02, 2), (.0, .07, 4))]
for s in (-1, 1): lathe([(0, .004), (.13, .004), (.145, .022), (.14, .022), (.125, .01), (0, .01)], (TB[0] + s * .4, TB[1] - .02, tz), "brass", g + "__plate", 32); lathe([(0, .012), (.035, .012), (.045, .04), (.041, .04), (.032, .018), (0, .018)], (TB[0] + s * .36, TB[1] + .03, tz), "brass", g + "__plate", 18)
diya(TB[0] - .12, TB[1] + .1, tz, g); diya(TB[0] + .2, TB[1] + .12, tz, g); ph("brass_pot_01", (TB[0] + .0, TB[1] + .1, tz), .5, name=g + "__pot")
g = "pick-swing"; lathe([(0, .004), (.19, .004), (.21, .03), (.203, .03), (.185, .012), (0, .012)], (0, 3.72, .7), "brass", g + "__plate", 36); [lathe([(0, .012), (.034, .012), (.045, .045), (.041, .045), (.031, .02), (0, .02)], (.12 * math.cos(a), 3.72 + .12 * math.sin(a), .7), "brass", g + "__plate", 16) for a in (0, 1.25, 2.5, 3.75, 5)]; [diya(-1.6 + .8 * i, 2.5 + .25 * abs(i - 2), 0, g) for i in range(5)]
g = "pick-stars"; c = (12.9, 2.5, Z); hub = (c[0], c[1], Z + 1.12)
for i in range(3): a = i * TAU / 3 + .3; tube((c[0] + .48 * math.cos(a), c[1] + .48 * math.sin(a), Z), hub, .02, "teak", g + "__leg", 8)
d = Vector((-.35, -.55, .62)).normalized(); p = Vector(hub) + Vector((0, 0, .1)); tube(p - d * .5, p + d * .62, .052, "brass", g + "__tube", 20); tube(p + d * .6, p + d * .76, .066, "brass", g + "__tube", 20); tube(p - d * .68, p - d * .48, .026, "brass", g + "__tube", 14); tube(p, hub, .03, "brass", g + "__tube", 10); ph("wooden_stool_01", (13.6, 3.3, Z), .95, name=g + "__stool")
boat(-6.5, -19.5, -.62, "pick-nightboat", 1.15, True); [diya(-5 + R.uniform(-4, 3), -17.5 + R.uniform(-2.5, 2.5), -.64, "pick-nightboat") for _ in range(9)]
def tray(x, y, z, g, r=1.0):
    box(x - .3, x + .3, y - .2, y + .2, z, z + .018, "teak", g + "__tray", .008); [box(x + s * .29 - .012, x + s * .29 + .012, y - .2, y + .2, z + .01, z + .055, "teak", g + "__tray") for s in (-1, 1)]
    ph("carved_wooden_plate", (x - .12, y, z + .018), .62, name=g + "__dish"); ph("croissant", (x - .12, y - .02, z + .035), .72, .5, name=g + "__croissant"); ph("food_pomegranate_01", (x + .2, y + .11, z + .018), .8, name=g + "__fruit")
    for dx, dy in ((.1, -.08), (.21, -.06)): lathe([(0, 0), (.03, 0), (.036, .07), (.033, .07), (.029, .01), (0, .01)], (x + dx, y + dy, z + .018), "clay", g + "__cup", 18); lathe([(0, 0), (.0335, 0)], (x + dx, y + dy, z + .078), "chai", g + "__chai", 18)
tray(9.75, 5.5, .645, "pick-bedtray")
g = "pick-jetty"; ph("chinese_tea_table", (-1.9, -29.3, -.14), .9, name=g + "__table"); tray(-1.9, -29.3, .3, g); [pillow((-1.9 + s * .95, -29.3, -.05), (.62, .62, .17), m, name=g + "__cushion") for s, m in ((-1, "indigo"), (1, "madder"))]
g = "pick-bath"
for i in range(12): t = i / 12 * 2 * (BATH[1] - BATH[0] + BATH[3] - BATH[2]); a, b = BATH[1] - BATH[0], BATH[3] - BATH[2]; x, y = (BATH[0] + t, BATH[2] - .22) if t < a else (BATH[1] + .22, BATH[2] + t - a) if t < a + b else (BATH[1] - (t - a - b), BATH[3] + .22) if t < 2 * a + b else (BATH[0] - .22, BATH[3] - (t - 2 * a - b)); diya(x, y, 0, g)
for i in range(150): x, y = R.gauss(-9.7, 1.1), R.gauss(4.3, .65); (BATH[0] + .1 < x < BATH[1] - .1 and BATH[2] + .1 < y < BATH[3] - .1) and pillow((x, y, -.03), (.055, .04, .012), "petal", (R.uniform(-.2, .2), R.uniform(-.2, .2), R.uniform(0, 6)), g + "__petal")

# ---- garden ---------------------------------------------------------------------------------------
t1 = ph("jacaranda_tree", (2.6, 17.5, -.35), .68, .6, name="tree__a"); ph("jacaranda_tree", (-17.5, 14.5, -.35), .6, 2.6, name="tree__b"); ph("jacaranda_tree", (20.5, 12.5, -.4), .62, 4.1, name="tree__c"); ph("jacaranda_tree", (-9, 24, -.4), .7, 5.2, name="tree__d"); ph("jacaranda_tree", (13, 26, -.4), .74, 1.5, name="tree__e"); ph("jacaranda_tree", (-29, 10, -.5), .6, 3.3, name="tree__f"); ph("jacaranda_tree", (32, 8, -.5), .62, .2, name="tree__g")
for i, (x, y, s) in enumerate(((-16.2, -9.3, 1.0), (16.1, -9.3, 1.1), (-3.6, -.9, .9), (3.6, -.9, .9), (-15.9, -.8, 1.2), (15.9, -.9, 1.2), (-1.9, 10.5, 1.2), (4.3, 10.8, 1.3))):
    ph("planter_pot_clay", (x, y, 0 if y < 8 else -.3), 2.0 * s, rz=i, name="prop__pot"); ph("fern_02", (x, y, (0 if y < 8 else -.3) + .38 * s), .85 * s, i * 1.7, part=i % 2, name="prop__fern")
for i in range(16): x = (-1) ** i * R.uniform(17.6, 24); ph("fern_02", (x, R.uniform(-5, 6), -.42), R.uniform(1.2, 2.0), i, part=i % 3, name="prop__fern")
for i, (x, y, s) in enumerate(((-18.2, -6.2, .55), (18.5, -6.6, .6), (-23, -6.5, .7), (23.5, -6.2, .65))): ph("rock_moss_set_01", (x, y, -1.2), s, i * 2, name="prop__rock")

# ---- hills and lake, for the Blender stills ----------------------------------------------------------
def ridge(dist, hgt, seed, a0=0, a1=TAU, n=220):
    r = random.Random(seed); ph_ = [(r.uniform(2, 5) * k, r.random() * 6, 1 / k ** .85) for k in (1, 2, 4, 8, 17, 31)]
    def f(u, v): a = a0 + (a1 - a0) * u; e = sum(math.sin(a * round(q) + p) * w for q, p, w in ph_) / 2.2; z = hgt * (.55 + .45 * e) * (1 if math.sin(a) > -.2 else .8); return (dist * math.cos(a), dist * math.sin(a), -2 + max(z, hgt * .08) * v)
    return cloth(f, n, 1, "hill", "far__hill")
ridge(210, 26, 3); ridge(390, 62, 5); ridge(640, 105, 9)
plate(rect(-900, 900, -900, 900), [], -2.3, -2.25, "lakebed", "lake__bed")
json.dump(dict(lamps=L, fire=[*FIRE, 0], pool=POOL, bath=BATH, roof=Z, table=[*TB, tz]), open(os.path.join(K.ROOT, "src", "plan.json"), "w"))
names = {}
for o in bpy.data.objects: k = o.name.split(".")[0]; names[k] = names.get(k, 0) + 1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(K.ROOT, ".cache", "pehar.blend"), compress=False)
print("BUILT", len(bpy.data.objects), "objects", sum(len(p.vertices) - 2 for m in bpy.data.meshes for p in m.polygons), "unique tris"); print(names)
