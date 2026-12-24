# Small green bird's-eye chillies (cabe rawit hijau): four transparent renders with the shadow baked in.
# Run: python web/make/rawit.py -- <folder>   (needs the `bpy` and `pillow` packages)
# Each picture is 680 x 292 px: a chilli 480 px long from stem to tip, and 100 px of room for the shadow all round.
import bpy, math, os, random, sys
from mathutils import Vector, noise
from PIL import Image, ImageFilter

out = sys.argv[sys.argv.index("--") + 1]
W, H, LONG = 680, 292, 480
# bend of the body, bend of the stem, body thickness, stem's share of the length, colour (linear)
KINDS = [
    dict(bend=0.035, stem=0.16, fat=0.081, share=0.31, color=(0.115, 0.33, 0.010)),
    dict(bend=-0.045, stem=0.12, fat=0.076, share=0.34, color=(0.070, 0.255, 0.007)),
    dict(bend=0.065, stem=-0.14, fat=0.085, share=0.29, color=(0.190, 0.41, 0.016)),
    dict(bend=0.012, stem=0.20, fat=0.078, share=0.36, color=(0.090, 0.29, 0.008)),
]


def smooth(a, b, x):
    u = max(0, min(1, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def mat(name, light, dark, rough, coat, bump, scale):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.09
    b.inputs["Subsurface Weight"].default_value = 0.18
    b.inputs["Subsurface Radius"].default_value = (0.02, 0.05, 0.008)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = scale  # long thin streaks, along the fruit
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 5
    nz.inputs["Detail"].default_value = 5
    rp = nt.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[0].color = 0.34, (*dark, 1)
    rp.color_ramp.elements[1].position, rp.color_ramp.elements[1].color = 0.68, (*light, 1)
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    bp.inputs["Distance"].default_value = 0.01
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs[0], nz.inputs["Vector"])
    nt.links.new(nz.outputs[0], rp.inputs[0])
    nt.links.new(rp.outputs[0], b.inputs["Base Color"])
    nt.links.new(nz.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], b.inputs["Normal"])
    return m


# A tube along `line(t)` with radius `r(t, a)`, t from 0 to 1.
def tube(line, r, m, rings=160, around=72):
    verts, faces = [], []
    for i in range(rings + 1):
        t = i / rings
        p = line(t)
        d = (line(min(1, t + 0.004)) - line(max(0, t - 0.004))).normalized()
        side = Vector((-d.y, d.x, 0))
        up = Vector((0, 0, 1))
        for k in range(around):
            a = 2 * math.pi * k / around
            verts.append(p + (side * math.cos(a) + up * math.sin(a)) * r(t, a))
    for i in range(rings):
        for k in range(around):
            n = (k + 1) % around
            faces.append((i * around + k, i * around + n, (i + 1) * around + n, (i + 1) * around + k))
    faces.append(tuple(range(around))[::-1])
    faces.append(tuple(rings * around + k for k in range(around)))
    me = bpy.data.meshes.new("tube")
    me.from_pydata([tuple(v) for v in verts], [], faces)
    for f in me.polygons:
        f.use_smooth = len(f.vertices) == 4
    me.materials.append(m)
    o = bpy.data.objects.new("tube", me)
    bpy.context.scene.collection.objects.link(o)


def light(name, at, size, power, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, "AREA")
    d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", *size, power, color
    o = bpy.data.objects.new(name, d)
    o.location = at
    o.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def build(kind, seed):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    rnd = random.Random(seed)
    c = kind["color"]
    skin = mat("skin", c, tuple(x * 0.62 for x in c), 0.34, 0.55, 0.12, (1.6, 3.5, 3.5))
    stalk = mat("stalk", (0.27, 0.38, 0.07), (0.13, 0.22, 0.03), 0.55, 0.05, 0.35, (1.5, 22, 22))
    cap = mat("cap", (0.17, 0.30, 0.04), (0.08, 0.17, 0.02), 0.5, 0.1, 0.3, (3, 14, 14))
    joint, tip = -0.5 + kind["share"], 0.5
    long, fat = tip - joint, kind["fat"]
    shift = rnd.random() * 50

    def body(t):
        return Vector((joint + long * t, kind["bend"] * (math.sin(math.pi * t) - 0.5 * t * t), 0))

    # Rounded shoulders, widest near the stem, a gentle taper and a blunt, round tip. Descriptions of Indonesian
    # cabe rawit give the same: tip and base "tumpul" (blunt), about three times as long as it is thick.
    def girth(t, a):
        base = fat * (smooth(-0.14, 0.13, t) ** 0.8) * (1 - 0.48 * smooth(0.15, 1.05, t) - 0.05 * t)
        end = math.sqrt(max(0, 1 - max(0, (t - 0.89) / 0.11) ** 2))
        dent = noise.noise(Vector((t * 4.2 + shift, math.cos(a) * 0.8, math.sin(a) * 0.8)))
        return max(0.0006, base * end * (1 + 0.075 * dent))

    def stem(t):  # from its cut end to the cap
        back = 1 - t
        return Vector((joint + 0.012 - (kind["share"] + 0.012) * back, kind["stem"] * back ** 2 * 0.62, 0.05 * back * back))

    tube(body, girth, skin, 360)
    tube(stem, lambda t, a: 0.0135 + 0.007 * smooth(0.55, 1, t) + 0.006 * smooth(0.06, 0, t) + 0.0012 * math.sin(5 * a), stalk, 90, 40)
    # The cap: a small cup with five blunt teeth that sits on the shoulders, on the body's own line.
    lean = (body(0.01) - body(0)).normalized()

    def cup(t):
        x = -0.034 + 0.060 * t
        return body(0) + lean * x if x < 0 else body(x / long)

    def rim(t, a):
        x = (-0.034 + 0.060 * t) / long
        shoulder = girth(max(0, x), a) + 0.0035
        tooth = 0.0045 * math.cos(5 * a + shift) * smooth(0.75, 1, t)
        return 0.017 + (shoulder - 0.017) * smooth(0, 0.62, t) + tooth - 0.006 * smooth(0.93, 1, t)

    tube(cup, rim, cap, 40, 90)

    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", W / LONG
    cam.location = (0, 0, 3)
    sc.collection.objects.link(cam)
    sc.camera = cam
    light("key", (-0.5, 1.3, 1.9), (1.5, 0.16), 24)
    light("fill", (0.8, -1.4, 1.2), (1.2, 0.5), 5, (1, 0.95, 0.85))
    light("top", (-0.9, 0.9, 2.6), (0.7, 0.7), 24)
    sc.world = bpy.data.worlds.new("w")
    sc.world.use_nodes = True
    bg = next(n for n in sc.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value, bg.inputs[1].default_value = (0.95, 1, 0.9, 1), 0.3
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x, sc.render.resolution_y = W * 2, H * 2
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"


for n, kind in enumerate(KINDS, 1):
    build(kind, n)
    raw = os.path.join(out, f"rawit-{n}-raw.png")
    bpy.context.scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    fruit = Image.open(raw).convert("RGBA").resize((W, H), Image.LANCZOS)
    os.remove(raw)
    # The shadow, as under the other food: warm black, below it.
    shape = fruit.getchannel("A")
    shade = Image.new("L", (W, H))
    shade.paste(shape, (0, 26))
    shade = shade.filter(ImageFilter.GaussianBlur(20)).point(lambda a: int(a * 0.55))
    pic = Image.new("RGBA", (W, H), (38, 16, 4, 0))
    pic.putalpha(shade)
    pic.alpha_composite(fruit)
    pic.save(os.path.join(out, f"rawit-{n}-lit.webp"), quality=88, method=6)
