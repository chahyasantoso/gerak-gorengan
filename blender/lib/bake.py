"""Bake a detailed, procedurally shaded mesh onto its low-poly copy as plain image textures.

three.js can't read Blender's node materials, so every procedural look ends up as three images:
base colour, roughness and a tangent-space normal map. The low-poly mesh then gets a simple
Principled material that only reads those images, which the glTF exporter understands.
"""
import os

import bpy

from .common import BUILD, link, node, select_only


def unwrap(ob, margin=0.01):
    select_only(ob)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=margin, area_weight=0.0, scale_to_bounds=True)
    bpy.ops.object.mode_set(mode="OBJECT")


def _bake(kind, high, low, img, extrusion, ray, pass_filter=None):
    # Every material slot on the low mesh needs the target image as its active node.
    for slot in low.material_slots:
        nt = slot.material.node_tree
        t = nt.nodes.get("__bake__") or nt.nodes.new("ShaderNodeTexImage")
        t.name = "__bake__"
        t.image = img
        for n in nt.nodes:
            n.select = False
        t.select = True
        nt.nodes.active = t
    select_only(high, low, active=low)
    kw = dict(type=kind, use_selected_to_active=True, cage_extrusion=extrusion,
              max_ray_distance=ray, margin=8, use_clear=True)
    if pass_filter:
        kw["pass_filter"] = pass_filter
    bpy.ops.object.bake(**kw)


def bake_maps(high, low, name, size=1024, extrusion=0.002, ray=0.006, samples=16):
    """Returns the new export material on `low`."""
    scene = bpy.context.scene
    scene.cycles.samples = samples
    scene.render.bake.margin_type = "EXTEND"

    # A throwaway material on the low mesh to hold the bake targets.
    holder = bpy.data.materials.new(name + "-bakeholder")
    low.data.materials.clear()
    low.data.materials.append(holder)

    imgs = {}
    for key, kind, colorspace, pf in (
        ("color", "DIFFUSE", "sRGB", {"COLOR"}),
        ("rough", "ROUGHNESS", "Non-Color", None),
        ("normal", "NORMAL", "Non-Color", None),
    ):
        px = size // 2 if key == "rough" else size  # roughness changes slowly; half size is enough
        img = bpy.data.images.new(f"{name}-{key}", px, px, alpha=False, float_buffer=False)
        img.colorspace_settings.name = colorspace
        if key == "normal":
            img.generated_color = (0.5, 0.5, 1.0, 1.0)
        _bake(kind, high, low, img, extrusion, ray, pf)
        path = os.path.join(BUILD, f"{name}-{key}.png")
        img.filepath_raw = path
        img.file_format = "PNG"
        img.save()
        imgs[key] = img

    # The export material: images only, which glTF maps to baseColor, metallicRoughness and normal.
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    c = node(nt, "ShaderNodeTexImage", (-600, 300), image=imgs["color"])
    r = node(nt, "ShaderNodeTexImage", (-600, 0), image=imgs["rough"])
    nimg = node(nt, "ShaderNodeTexImage", (-600, -300), image=imgs["normal"])
    nm = node(nt, "ShaderNodeNormalMap", (-300, -300))
    link(nt, c, "Color", b, "Base Color")
    link(nt, r, "Color", b, "Roughness")
    link(nt, nimg, "Color", nm, "Color")
    link(nt, nm, "Normal", b, "Normal")
    low.data.materials.clear()
    low.data.materials.append(m)
    bpy.data.materials.remove(holder)
    return m
