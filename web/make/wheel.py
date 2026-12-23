# The rim, spokes and hub of the cart's wheel, see-through between them, to turn inside the tyre of its picture. wheel.py -- <outdir>
import bpy, sys, math
from mathutils import Vector

out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def mat(name, color, rough, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


RUBBER = mat("rubber", (0.016, 0.013, 0.010), 0.75)
RIM = mat("rim", (0.30, 0.25, 0.20), 0.35, 0.9)
SPOKE = mat("spoke", (0.42, 0.36, 0.28), 0.35, 0.9)


def torus(R, r, m, z=0, flat=1.0):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=180, minor_segments=20, location=(0, 0, z))
    o = bpy.context.object
    o.scale.z = flat
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def rod(a, b, r, m):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=(b - a).length, location=(a + b) / 2, vertices=10)
    o = bpy.context.object
    o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    o.data.materials.append(m)


torus(0.755, 0.022, RIM, 0.05)
torus(0.735, 0.030, RIM, 0.0)
for i in range(36):
    a = i / 36 * math.tau
    side = 1 if i % 2 else -1
    lean = 0.95 * (1 if (i // 2) % 2 else -1)  # laced: each spoke leaves the hub at a slant
    z = 0.05 * side
    rod((0.085 * math.cos(a + lean), 0.085 * math.sin(a + lean), z), (0.74 * math.cos(a), 0.74 * math.sin(a), 0.0), 0.0050, SPOKE)
for r, d, z, m in ((0.115, 0.03, 0.06, RIM), (0.07, 0.10, 0.09, RUBBER), (0.035, 0.06, 0.16, SPOKE)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=(0, 0, z), vertices=48)
    bpy.context.object.data.materials.append(m)

# Soft, even light: the picture turns, so a strong side to the light would turn with it.
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (1.0, 0.82, 0.6, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.07
bpy.ops.object.light_add(type="AREA", location=(0, 0, 4))
bpy.context.object.data.energy = 9
bpy.context.object.data.size = 5
bpy.ops.object.camera_add(location=(0, 0, 6))
cam = bpy.context.object
cam.data.type = "ORTHO"
cam.data.ortho_scale = 1.56
sc.camera = cam
sc.render.engine = "CYCLES"
sc.cycles.samples = 96
sc.render.film_transparent = True
sc.view_settings.view_transform = "Standard"
sc.render.resolution_x = sc.render.resolution_y = 520
sc.render.filepath = out + "/wheel.png"
bpy.ops.render.render(write_still=True)
