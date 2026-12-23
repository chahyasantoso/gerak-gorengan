# Wire strainer (saringan): two transparent renders, the whole tool and the front half of its rim.
# Orthographic, so 1 unit = RES/SPAN px and the bowl's centre sits at a known pixel.
import bpy, sys, math, random
from mathutils import Vector

out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rnd = random.Random(4)
DEPTH = 0.42


def mat(name, color, metal, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    return m, b


steel, _ = mat("steel", (0.62, 0.60, 0.57), 1, 0.28)
dark, _ = mat("rimsteel", (0.42, 0.40, 0.38), 1, 0.32)
wood, wb = mat("wood", (0.4, 0.17, 0.05), 0, 0.5)
nt = wood.node_tree
tc = nt.nodes.new("ShaderNodeTexCoord")
mp = nt.nodes.new("ShaderNodeMapping")
mp.inputs["Scale"].default_value = (1.2, 16, 16)
nz = nt.nodes.new("ShaderNodeTexNoise")
nz.inputs["Scale"].default_value = 2.2
nz.inputs["Detail"].default_value = 7
rp = nt.nodes.new("ShaderNodeValToRGB")
rp.color_ramp.elements[0].position, rp.color_ramp.elements[0].color = 0.32, (0.20, 0.07, 0.018, 1)
rp.color_ramp.elements[1].position, rp.color_ramp.elements[1].color = 0.68, (0.56, 0.26, 0.085, 1)
nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
nt.links.new(mp.outputs[0], nz.inputs["Vector"])
nt.links.new(nz.outputs[0], rp.inputs[0])
nt.links.new(rp.outputs[0], wb.inputs["Base Color"])


def wire(points, r, m, closed=False):
    c = bpy.data.curves.new("w", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r
    c.bevel_resolution = 3
    s = c.splines.new("POLY")
    s.points.add(len(points) - 1)
    for p, q in zip(s.points, points):
        p.co = (*q, 1)
    s.use_cyclic_u = closed
    o = bpy.data.objects.new("w", c)
    o.data.materials.append(m)
    sc.collection.objects.link(o)
    return o


def dish(r, a):
    return Vector((r * math.cos(a), r * math.sin(a), -DEPTH * (1 - r * r)))


N = 96
back, front = [], []
for r in (0.07, 0.16, 0.25, 0.34, 0.43, 0.52, 0.61, 0.70, 0.79, 0.87, 0.94):
    k = 1 + rnd.uniform(-0.01, 0.01)
    back.append(wire([dish(r * k, 2 * math.pi * i / N) for i in range(N)], 0.0095, steel, True))
for j in range(30):
    a = 2 * math.pi * j / 30 + rnd.uniform(-0.02, 0.02)
    back.append(wire([dish(0.05 + 0.95 * i / 24, a) + Vector((0, 0, 0.012)) for i in range(25)], 0.0095, steel))
back.append(wire([dish(1, 2 * math.pi * i / N) for i in range(N)], 0.026, dark, True))
front.append(wire([dish(1, math.pi + math.pi * i / N) for i in range(N + 1)], 0.0262, dark))

# The handle: a doubled wire off the rim, a wound collar, then wood.
d = Vector((0.72, 0.30, 0.86)).normalized()
start = Vector((0.80, 0.32, 0.0))
side = d.cross(Vector((0, 1, 0))).normalized()
for s in (-1, 1):
    back.append(wire([dish(0.45, 0.38 + s * 0.35), dish(0.99, 0.38 + s * 0.13), start + d * 0.35 + side * 0.03 * s, start + d * 0.75 + side * 0.03 * s], 0.017, dark))
up = d.cross(side).normalized()
coil = []
for i in range(161):
    a = 2 * math.pi * i / 20
    coil.append(start + d * (0.50 + 0.16 * i / 160) + side * math.cos(a) * 0.112 + up * math.sin(a) * 0.082)
back.append(wire(coil, 0.011, dark))
bpy.ops.mesh.primitive_cube_add(size=1)
h = bpy.context.object
h.scale = (1.75, 0.2, 0.14)
bpy.ops.object.transform_apply(scale=True)
bv = h.modifiers.new("b", "BEVEL")
bv.width, bv.segments = 0.055, 6
for p in h.data.polygons:
    p.use_smooth = True
from mathutils import Matrix
h.matrix_world = Matrix.Translation(start + d * (0.45 + 0.875)) @ Matrix((d, side, up)).transposed().to_4x4()
h.data.materials.append(wood)
back.append(h)


def area(loc, size, power, col):
    l = bpy.data.lights.new("a", "AREA")
    l.size, l.energy, l.color = size, power, col
    o = bpy.data.objects.new("a", l)
    o.location = loc
    o.rotation_euler = (Vector((0.4, 0, 0.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)


area((-3, -2, 4), 1.6, 190, (1, 0.97, 0.92))
area((3.5, -3, 1.5), 1.2, 70, (1, 1, 1))
area((0, 4, 3), 3, 110, (1, 0.9, 0.75))
sc.world = bpy.data.worlds.new("w")
sc.world.use_nodes = True
bg = next(n for n in sc.world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (1, 1, 1, 1)
bg.inputs[1].default_value = 0.35

SPAN = 4.0
el = math.radians(30)
cam = bpy.data.cameras.new("c")
cam.type = "ORTHO"
cam.ortho_scale = SPAN
co = bpy.data.objects.new("c", cam)
aim = Vector((0.75, 0, 0.62))
co.location = aim + Vector((0, -math.cos(el), math.sin(el))) * 10
co.rotation_euler = (aim - co.location).to_track_quat("-Z", "Y").to_euler()
sc.collection.objects.link(co)
sc.camera = co

sc.render.engine = "CYCLES"
sc.cycles.samples = 28
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y = 1200, 1000
sc.view_settings.view_transform = "Standard"
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
for name, show in (("strainer", back), ("strainer-front", front)):
    for o in back + front:
        o.hide_render = o not in show
    sc.render.filepath = f"{out}/{name}.png"
    bpy.ops.render.render(write_still=True)
px = 1200 / SPAN
print("CENTRE", 600 - aim.x * px, 500 + (aim.z * math.cos(el)) * px, "R", px)
