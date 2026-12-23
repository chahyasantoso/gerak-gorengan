# Paper bag for the direction boards: two transparent renders, the back panel and the front body.
import bpy, sys, math
from mathutils import Vector, noise

out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
W, H, D = 1.0, 1.28, 0.5
TEETH = 26


import random
rnd = random.Random(11)
FOLDS = [(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized(), rnd.uniform(0.7, 2.6), rnd.random()) for _ in range(9)]


def crease(p, amp):
    # crumpled paper: flat facets between straight folds, each fold fading in and out
    h = 0
    for i, (d, f, ph) in enumerate(FOLDS):
        t = abs(((p.dot(d) * f + ph) % 1) - 0.5)
        h += t / f * max(0, 0.35 + noise.noise(p * 1.3 + Vector((i * 3, 5, 1))))
    return amp * h


def panel(name, x0, x1, y0, y1, height, amp, nx=260, nz=300):
    """A wall from (x0,y0) to (x1,y1), standing on z=0, zigzag top, crumpled along its normal."""
    a, b = Vector((x0, y0, 0)), Vector((x1, y1, 0))
    d = (b - a)
    n = Vector((d.y, -d.x, 0)).normalized()
    verts, faces = [], []
    for j in range(nz + 1):
        v = j / nz
        for i in range(nx + 1):
            u = i / nx
            z = v * height
            tooth = abs(((u * TEETH * d.length) % 1) - 0.5) * 0.045
            z -= tooth * max(0, (v - 0.9) / 0.1)
            taper = 1 - 0.05 * math.sin(v * math.pi)
            p = a + d * u
            p = Vector((p.x * taper, p.y * (1 - 0.18 * v), z))
            edge = min(1, min(u, 1 - u) * 14, v * 14 + 0.15)
            bulge = 0.075 * math.sin(math.pi * u) * math.sin(math.pi * min(1, v * 0.95))
            p += n * (crease(p, amp) * edge + bulge)
            verts.append(p)
    for j in range(nz):
        for i in range(nx):
            k = j * (nx + 1) + i
            faces.append((k, k + 1, k + nx + 2, k + nx + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    return ob


mat = bpy.data.materials.new("kraft")
mat.use_nodes = True
nt = mat.node_tree
bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
bsdf.inputs["Roughness"].default_value = 0.72
geo = nt.nodes.new("ShaderNodeNewGeometry")


def noise_node(scale, detail):
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    nt.links.new(geo.outputs["Position"], n.inputs["Vector"])
    return n


def ramp(src, stops):
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = stops[0]
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = stops[1]
    nt.links.new(src.outputs[0], r.inputs[0])
    return r


fibre = ramp(noise_node(90, 6), [(0.3, (0.42, 0.235, 0.105, 1)), (0.7, (0.56, 0.335, 0.165, 1))])
oil = ramp(noise_node(2.3, 3), [(0.555, (1, 1, 1, 1)), (0.60, (0.50, 0.40, 0.28, 1))])
mix = nt.nodes.new("ShaderNodeMix")
mix.data_type = "RGBA"
mix.blend_type = "MULTIPLY"
mix.inputs[0].default_value = 1
cols = [s for s in mix.inputs if s.type == "RGBA"]
nt.links.new(fibre.outputs[0], cols[0])
nt.links.new(oil.outputs[0], cols[1])
nt.links.new(next(s for s in mix.outputs if s.type == "RGBA"), bsdf.inputs["Base Color"])

back = panel("back", W / 2, -W / 2, D / 2, D / 2, H + 0.05, 0.12)
front = panel("front", -W / 2, W / 2, -D / 2, -D / 2, H, 0.2)
left = panel("left", -W / 2, -W / 2, D / 2, -D / 2, H, 0.12, 130)
right = panel("right", W / 2, W / 2, -D / 2, D / 2, H, 0.12, 130)
for o in (back, front, left, right):
    o.data.materials.append(mat)


def area(loc, size, power, col):
    l = bpy.data.lights.new("a", "AREA")
    l.size, l.energy, l.color = size, power, col
    o = bpy.data.objects.new("a", l)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, 0.6)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)


area((-2.2, -1.6, 2.6), 0.8, 120, (1, 0.95, 0.88))
area((2.4, -2.2, 0.8), 2.5, 22, (1, 1, 1))
sc.world = bpy.data.worlds.new("w")
sc.world.use_nodes = True
bg = next(n for n in sc.world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (1, 1, 1, 1)
bg.inputs[1].default_value = 0.35

cam = bpy.data.cameras.new("c")
cam.lens = 70
co = bpy.data.objects.new("c", cam)
co.location = (0.5, -3.3, 1.2)
co.rotation_euler = (Vector((0, 0, 0.66)) - Vector(co.location)).to_track_quat("-Z", "Y").to_euler()
sc.collection.objects.link(co)
sc.camera = co

sc.render.engine = "CYCLES"
sc.cycles.samples = 40
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y = 900, 1000
sc.view_settings.view_transform = "Standard"
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
for name, hide in (("bag-back", (front, left, right)), ("bag-front", (back,))):
    for o in (back, front, left, right):
        o.hide_render = o in hide
    sc.render.filepath = f"{out}/{name}.png"
    bpy.ops.render.render(write_still=True)
