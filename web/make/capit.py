# The claw machine's parts (capit.js, mesin.js): the claw, its cord, the trolley on its rail, the joystick, the button
# and the bulbs.
# Run: python web/make/capit.py -- <folder> [part ...]   (needs the `bpy` and `pillow` packages)
# One unit here is 100 stage units, and a picture has 2 px for each stage unit. PARTS says what each picture shows: the
# box around it, in stage units from the part's own origin. mesin.js places the pictures by the same numbers.
import bpy, math, os, sys
from mathutils import Matrix, Vector
from PIL import Image

args = sys.argv[sys.argv.index("--") + 1:]
OUT, ONLY = args[0], set(args[1:])
YELLOW, RED = (1.0, 0.60, 0.0), (0.76, 0.010, 0.004)
HALF_OPEN = 13  # degrees: the prongs are drawn halfway, so that the page turns them as little as it can


# ---- Shapes ----
def mesh(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    for f in me.polygons:
        f.use_smooth = smooth
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


# A body turned on a lathe: `profile` is a list of (radius, height), from top to bottom. Its corners are rounded off.
def lathe(profile, mat, around=96, corner=0.02):
    pts = []
    for k, (r, z) in enumerate(profile):
        p = Vector((r, z))
        if k in (0, len(profile) - 1):
            pts.append(p)
            continue
        for q in (Vector(profile[k - 1]), Vector(profile[k + 1])):
            d = q - p
            pts.append(p + d.normalized() * min(corner, d.length * 0.4))
    verts = [(r * math.cos(a), r * math.sin(a), z) for r, z in pts for a in (2 * math.pi * k / around for k in range(around))]
    faces = [(i * around + k, (i + 1) * around + k, (i + 1) * around + (k + 1) % around, i * around + (k + 1) % around) for i in range(len(pts) - 1) for k in range(around)]
    ob = mesh("lathe", verts, faces, mat)
    ob.modifiers.new("edges", "EDGE_SPLIT").split_angle = math.radians(32)
    return ob


def spline(points, n):
    pts = [Vector(p) for p in points]
    ends = [2 * pts[0] - pts[1], *pts, 2 * pts[-1] - pts[-2]]
    out = []
    for i in range(len(pts) - 1):
        a, b, c, d = ends[i:i + 4]
        for k in range(n):
            t = k / n
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return [*out, pts[-1]]


# A bar bent along `points` in the plane y = 0. `size(t)` is its (thickness, width), t from 0 to 1.
def bar(points, size, mat, n=18, around=32):
    path = spline([(x, 0, z) for x, z in points], n)
    verts, faces = [], []
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        out = Vector((d.z, 0, -d.x))
        thick, wide = size(i / (len(path) - 1))
        for k in range(around):
            a = 2 * math.pi * k / around
            c, s = math.cos(a), math.sin(a)
            round_off = lambda v: math.copysign(abs(v) ** 0.55, v)  # a rectangle with round corners
            verts.append(p + out * round_off(c) * thick / 2 + Vector((0, 1, 0)) * round_off(s) * wide / 2)
    for i in range(len(path) - 1):
        for k in range(around):
            m = (k + 1) % around
            faces.append((i * around + k, i * around + m, (i + 1) * around + m, (i + 1) * around + k))
    faces += [tuple(range(around))[::-1], tuple((len(path) - 1) * around + k for k in range(around))]
    return mesh("bar", verts, faces, mat)


def box(size, at, mat, bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    ob = bpy.context.object
    ob.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False)
    mod = ob.modifiers.new("bevel", "BEVEL")
    mod.width, mod.segments = bevel, 4
    ob.data.materials.append(mat)
    for f in ob.data.polygons:
        f.use_smooth = True
    ob.modifiers.new("normals", "WEIGHTED_NORMAL")
    return ob


def pin(at, radius, long, mat):  # a bolt that lies along y
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=long, location=at, rotation=(math.pi / 2, 0, 0), vertices=48)
    ob = bpy.context.object
    mod = ob.modifiers.new("bevel", "BEVEL")
    mod.width, mod.segments = radius * 0.25, 3
    ob.data.materials.append(mat)
    for f in ob.data.polygons:
        f.use_smooth = True
    ob.modifiers.new("normals", "WEIGHTED_NORMAL")
    return ob


def turn(objects, matrix):
    for ob in objects:
        ob.matrix_world = matrix @ ob.matrix_world


# ---- Materials and light ----
def material(name, color, metal, rough, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.06
    return m


def light(at, size, power, color=(1, 1, 1), to=(0, 0, -0.5)):
    d = bpy.data.lights.new("light", "AREA")
    d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", *size, power, color
    ob = bpy.data.objects.new("light", d)
    ob.location = at
    ob.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(ob)


# The room the chrome mirrors: bright at the top, dark at eye level, and a little of the pink page from below.
def room():
    world = bpy.data.worlds.new("room")
    bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    at = nt.nodes.new("ShaderNodeTexCoord")
    axes = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(at.outputs["Generated"], axes.inputs[0])
    span = nt.nodes.new("ShaderNodeMapRange")
    span.inputs["From Min"].default_value = -1
    nt.links.new(axes.outputs["Z"], span.inputs["Value"])
    nt.links.new(span.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    stops = [(0.0, (0.62, 0.34, 0.42)), (0.36, (0.44, 0.26, 0.31)), (0.46, (0.035, 0.025, 0.03)), (0.56, (0.05, 0.045, 0.05)), (0.66, (0.55, 0.55, 0.58)), (1.0, (1, 1, 1))]
    while len(ramp.color_ramp.elements) < len(stops):
        ramp.color_ramp.elements.new(0.5)
    for stop, (where, color) in zip(ramp.color_ramp.elements, stops):
        stop.position, stop.color = where, (*color, 1)
    bg.inputs[1].default_value = 0.75
    light((-4.5, -4, 3.5), (1.1, 5), 420)
    light((4.8, -3, 1.5), (0.7, 5), 210, (1, 0.96, 0.9))
    light((0, -2.5, 6), (5, 2), 260)
    light((0, 4.5, 2.5), (5, 1.2), 160, (1, 0.8, 0.88))


# ---- The parts ----
def make_materials():
    return dict(
        chrome=material("chrome", (0.86, 0.87, 0.89), 1, 0.09),
        steel=material("steel", (0.50, 0.51, 0.54), 1, 0.28),
        yellow=material("yellow", YELLOW, 0, 0.32, 0.9),
        red=material("red", RED, 0, 0.22, 1.0),
        rubber=material("rubber", (0.012, 0.011, 0.012), 0, 0.42, 0.15),
    )


HINGE = 0.44  # how far from the middle a prong hangs


def hub(m):
    lathe([(0.0, 1.30), (0.10, 1.30), (0.10, 1.16), (0.17, 1.14), (0.17, 1.04)], m["chrome"])
    lathe([(0.10, 1.07), (0.34, 1.02), (0.50, 0.90), (0.565, 0.74), (0.575, 0.60)], m["yellow"], corner=0.05)
    lathe([(0.575, 0.60), (0.61, 0.60), (0.61, 0.50), (0.575, 0.50)], m["chrome"], corner=0.03)
    lathe([(0.575, 0.50), (0.575, 0.22), (0.53, 0.16)], m["yellow"], corner=0.03)
    lathe([(0.53, 0.17), (0.47, 0.17), (0.47, 0.05), (0.40, 0.02), (0.0, 0.02)], m["steel"], corner=0.02)
    lathe([(0.12, 0.03), (0.12, -0.20), (0.17, -0.22), (0.17, -0.30), (0.0, -0.33)], m["chrome"], corner=0.02)
    for at in (-30, -150, 90):  # the lugs the prongs hang on
        lugs = [box((0.20, 0.055, 0.26), (HINGE, side * 0.125, 0.02), m["steel"], 0.02) for side in (-1, 1)]
        turn(lugs, Matrix.Rotation(math.radians(at), 4, "Z"))


# A prong hangs from its hinge, bends round what it holds and ends in a flat, turned-in tip.
def prong(m, at):
    parts = [
        bar(
            [(HINGE - 0.02, 0.10), (HINGE + 0.10, -0.02), (0.92, -0.36), (1.16, -0.92), (1.06, -1.50), (0.66, -1.94), (0.20, -2.12)],
            lambda t: (0.13 - 0.045 * t, 0.19 + 0.17 * math.sin(math.pi * min(1, t * 1.05)) ** 1.5 + 0.03 * t),
            m["chrome"],
        ),
        pin((HINGE, 0, 0.02), 0.075, 0.36, m["chrome"]),
    ]
    swing = Matrix.Translation((HINGE, 0, 0.02)) @ Matrix.Rotation(math.radians(-HALF_OPEN), 4, "Y") @ Matrix.Translation((-HINGE, 0, -0.02))
    turn(parts, Matrix.Rotation(math.radians(at), 4, "Z") @ swing)


def cord(m):  # three turns; the page repeats it, and stretches it as the claw goes down
    lathe([(0.035, 2), (0.035, -2)], m["steel"])
    turns, per = 9, 48
    path = [Vector((0.115 * math.cos(2 * math.pi * k / per), 0.115 * math.sin(2 * math.pi * k / per), 0.9 - 0.2 * k / per)) for k in range(turns * per + 1)]
    curve = bpy.data.curves.new("coil", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", 0.042, 6
    s = curve.splines.new("POLY")
    s.points.add(len(path) - 1)
    for point, p in zip(s.points, path):
        point.co = (*p, 1)
    curve.materials.append(m["rubber"])
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("coil", curve))


def trolley(m):
    box((1.5, 0.8, 0.42), (0, 0, -0.24), m["yellow"], 0.09)
    box((1.62, 0.7, 0.07), (0, 0, -0.02), m["steel"], 0.02)
    lathe([(0.22, -0.44), (0.22, -0.56), (0.0, -0.56)], m["chrome"])
    for x in (-0.5, 0.5):
        pin((x, -0.36, 0.08), 0.15, 0.14, m["rubber"])
        pin((x, -0.42, 0.08), 0.06, 0.10, m["chrome"])


def rail(m):
    box((10.6, 0.3, 0.16), (0, 0, 0), m["steel"], 0.03)
    box((10.6, 0.12, 0.05), (0, -0.16, 0.0), m["chrome"], 0.02)


# The three on the deck are seen a little from above.
def stick_foot(m):
    lathe([(0.0, 0.06), (0.60, 0.06), (0.66, 0.03), (0.66, -0.02)], m["chrome"], corner=0.03)
    rings = [(0.05, 0.40)]
    for k in range(4):
        r = 0.17 + 0.075 * k
        rings += [(r + 0.055, 0.36 - 0.08 * k), (r, 0.32 - 0.08 * k)]
    lathe([*rings, (0.46, 0.05)], m["rubber"], corner=0.03)


def stick(m):
    lathe([(0.06, 1.55), (0.075, 0.26)], m["steel"])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.34, location=(0, 0, 1.72), segments=96, ring_count=64)
    ball = bpy.context.object
    ball.data.materials.append(m["red"])
    for f in ball.data.polygons:
        f.use_smooth = True


def button_ring(m):
    lathe([(0.70, 0.16), (0.82, 0.17), (0.93, 0.09), (0.96, -0.02)], m["chrome"], corner=0.04)
    lathe([(0.70, 0.16), (0.70, -0.1), (0.0, -0.1)], m["rubber"])


def button_cap(m):
    lathe([(0.0, 0.46), (0.30, 0.445), (0.52, 0.39), (0.64, 0.30), (0.67, 0.20), (0.67, 0.13)], m["red"], corner=0.10)


# A bulb of the row along the deck, seen from the front: dark, or lit. The page repeats both pictures; the lit one takes
# the room of two bulbs, so that every other one can go out.
def bulb(m, lit):
    glass = material("glass", (1.0, 0.74, 0.36) if lit else (0.62, 0.30, 0.10), 0, 0.18, 1.0)
    if lit:
        b = next(n for n in glass.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Emission Color"].default_value, b.inputs["Emission Strength"].default_value = (1.0, 0.72, 0.28, 1), 0.75
    turn([lathe([(0.0, 0.05), (0.15, 0.05), (0.15, 0.0)], m["chrome"], corner=0.02)], Matrix.Rotation(math.pi / 2, 4, "X"))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.115, location=(0, -0.08, 0), segments=64, ring_count=32)
    ball = bpy.context.object
    ball.data.materials.append(glass)
    for f in ball.data.polygons:
        f.use_smooth = True


# name: what it is made by, its box (left, top, right, bottom), and how far from above it is seen, in degrees
PARTS = {
    "capit-badan": (hub, (-70, -136, 70, 40), 0),
    "capit-kiri": (lambda m: prong(m, -150), (-160, -30, 10, 230), 0),
    "capit-kanan": (lambda m: prong(m, -30), (-10, -30, 160, 230), 0),
    "capit-belakang": (lambda m: prong(m, 90), (-30, -30, 30, 230), 0),
    "capit-kabel": (cord, (-20, -30, 20, 30), 0),
    "capit-troli": (trolley, (-90, -30, 90, 64), 0),
    "capit-rel": (rail, (-516, -12, 516, 12), 0),
    "tuas-kaki": (stick_foot, (-72, -62, 72, 34), 24),
    "tuas": (stick, (-40, -196, 40, 0), 24),
    "lampu": (lambda m: bulb(m, False), (-30, -20, 30, 20), 0),
    "lampu-nyala": (lambda m: bulb(m, True), (-60, -20, 60, 20), 0),
    "tekan-cincin": (button_ring, (-102, -60, 102, 50), 24),
    "tekan": (button_cap, (-72, -76, 72, 22), 24),
}


def shoot(name):
    make, (left, top, right, bottom), above = PARTS[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    make(make_materials())
    room()
    wide, tall = (right - left) / 100, (bottom - top) / 100
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", max(wide, tall)
    look = Matrix.Rotation(math.radians(90 - above), 4, "X")  # from the front, `above` degrees up
    cam.matrix_world = look @ Matrix.Translation(((left + right) / 200, -(top + bottom) / 200, 20))
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 96
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = 2 * (right - left), 2 * (bottom - top)
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    raw = os.path.join(OUT, f"{name}.png")
    scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    Image.open(raw).convert("RGBA").save(os.path.join(OUT, f"{name}.webp"), quality=88, method=6)
    os.remove(raw)


for part in PARTS:
    if not ONLY or part in ONLY:
        shoot(part)
