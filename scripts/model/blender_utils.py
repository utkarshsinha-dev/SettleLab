"""
Shared Blender 4.5+ hard-surface modelling, fastener, flange, PBR material,
and Cycles product-render helpers for SettleLab equipment models.
"""

from __future__ import annotations

import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_collection(name: str, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        if parent is None:
            bpy.context.scene.collection.children.link(col)
        else:
            parent.children.link(col)
    return col


def link_obj(obj: bpy.types.Object, collection) -> bpy.types.Object:
    for col in list(obj.users_collection):
        col.objects.unlink(obj)
    collection.objects.link(obj)
    return obj


def make_empty(name: str, location=(0.0, 0.0, 0.0), parent=None, collection=None, part_id: str | None = None):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = 0.08
    obj.location = location
    if collection is not None:
        collection.objects.link(obj)
    else:
        bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    if part_id:
        obj["settlelab_part_id"] = part_id
    return obj


def set_smooth_with_bevel(obj: bpy.types.Object, bevel_width: float = 0.004, segments: int = 2) -> None:
    if obj.type != "MESH":
        return
    mesh = obj.data
    for poly in mesh.polygons:
        poly.use_smooth = True

    if bevel_width > 0:
        bev = obj.modifiers.new(name="Bevel", type="BEVEL")
        bev.width = bevel_width
        bev.segments = segments
        bev.limit_method = "ANGLE"
        bev.angle_limit = math.radians(32.0)
        bev.harden_normals = False

    wn = obj.modifiers.new(name="WeightedNormal", type="WEIGHTED_NORMAL")
    wn.keep_sharp = True


def apply_modifiers(obj: bpy.types.Object) -> None:
    if obj.type != "MESH":
        return
    bpy.context.view_layer.objects.active = obj
    for mod in list(obj.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except RuntimeError:
            pass


def _generate_micro_roughness_image(name: str, base_val: float, spread: float, size: int = 256) -> bpy.types.Image:
    """Create a deterministic seamless cast-metal roughness map packed inside the .blend / .glb."""
    img = bpy.data.images.get(name)
    if img is not None:
        return img

    rng = np.random.default_rng(42)
    coarse = rng.normal(0.0, 1.0, (size // 4, size // 4))
    coarse_up = np.repeat(np.repeat(coarse, 4, axis=0), 4, axis=1)
    fine = rng.normal(0.0, 0.55, (size, size))
    vals = np.clip(base_val + spread * (0.65 * coarse_up + 0.35 * fine), 0.05, 0.98)

    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[:, :, 0] = vals
    rgba[:, :, 1] = vals
    rgba[:, :, 2] = vals

    img = bpy.data.images.new(name, width=size, height=size, alpha=False)
    img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def make_pbr_material(
    name: str,
    base_color: tuple[float, float, float, float],
    metallic: float,
    roughness: float,
    roughness_variation: float = 0.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.get(name)
    if mat is not None:
        return mat

    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        return mat

    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    if roughness_variation > 0:
        tex_img = _generate_micro_roughness_image(f"{name}_rough_tex", roughness, roughness_variation)
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = tex_img
        tex_node.location = (-340, 100)
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Roughness"])

    return mat


def make_nameplate_material(name: str, code: str, title: str) -> bpy.types.Material:
    """Create a crisp dark brushed-steel & silver SettleLab equipment identification plate texture."""
    mat = bpy.data.materials.get(name)
    if mat is not None:
        return mat

    w, h = 512, 256
    arr = np.zeros((h, w, 4), dtype=np.float32)
    # Dark anodized slate plate background
    arr[:, :] = (0.06, 0.08, 0.10, 1.0)
    # Brushed metallic silver border frame
    arr[8:16, 8 : w - 8] = (0.72, 0.77, 0.80, 1.0)
    arr[h - 16 : h - 8, 8 : w - 8] = (0.72, 0.77, 0.80, 1.0)
    arr[8 : h - 8, 8:16] = (0.72, 0.77, 0.80, 1.0)
    arr[8 : h - 8, w - 16 : w - 8] = (0.72, 0.77, 0.80, 1.0)
    # Accent divider bar
    arr[118:124, 28 : w - 28] = (0.16, 0.46, 0.54, 1.0)

    # Rasterize simple crisp 5x7 pixel bitmap text directly in NumPy (zero external font deps)
    FONT = {
        "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
        "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
        "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
        "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
        "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
        "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
        "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
        "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
        "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
        "D": ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
        "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
        "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
        "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
        "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
        "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
        "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
        "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
        "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
        "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
        "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
        "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
        "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
        "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
        " ": ["00000"] * 7,
    }

    def draw_text(text: str, start_x: int, top_y: int, scale: int, color):
        # Note: Blender image pixel y=0 is bottom, so flip y cleanly
        cx = start_x
        for ch in text.upper():
            glyph = FONT.get(ch, FONT[" "])
            for gy, row in enumerate(glyph):
                for gx, bit in enumerate(row):
                    if bit == "1":
                        py0 = h - 1 - (top_y + (gy + 1) * scale)
                        py1 = h - 1 - (top_y + gy * scale)
                        px0 = cx + gx * scale
                        px1 = cx + (gx + 1) * scale
                        if 0 <= py0 and py1 <= h and 0 <= px0 and px1 <= w:
                            arr[py0:py1, px0:px1] = color
            cx += 6 * scale

    draw_text("SETTLELAB", 32, 26, 3, (0.58, 0.72, 0.76, 1.0))
    draw_text(code, 32, 62, 6, (0.94, 0.96, 0.98, 1.0))
    if len(title) > 24 and " / " in title:
        line1, line2 = title.split(" / ", 1)
        draw_text(f"{line1} /", 32, 140, 3, (0.85, 0.89, 0.92, 1.0))
        draw_text(line2, 32, 174, 3, (0.85, 0.89, 0.92, 1.0))
    else:
        draw_text(title, 32, 152, 3, (0.85, 0.89, 0.92, 1.0))

    img = bpy.data.images.new(f"{name}_img", width=w, height=h, alpha=False)
    img.pixels.foreach_set(arr.ravel())
    img.pack()

    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = img
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.45
    bsdf.inputs["Roughness"].default_value = 0.35
    return mat


def create_hollow_flange(
    name: str,
    inner_r: float,
    outer_r: float,
    thickness: float,
    raised_face_r: float,
    raised_face_h: float,
    bolt_circle_r: float,
    bolt_count: int,
    bolt_r: float,
    gasket_mat: bpy.types.Material,
    steel_mat: bpy.types.Material,
    fastener_mat: bpy.types.Material,
    collection,
    parent=None,
    axis: str = "X",
    include_gasket: bool = True,
) -> bpy.types.Object:
    """
    Create a genuine hollow annular flange with raised sealing face, gasket ring,
    and circular hex-bolt + nut + washer pattern.
    Local flange face sits at origin facing +axis.
    """
    root = make_empty(name, parent=parent, collection=collection)

    bm = bmesh.new()
    segs = 40
    # Revolve hollow flange + raised face cross-section around Y then orient to axis
    profile = [
        (inner_r, -thickness),
        (outer_r, -thickness),
        (outer_r, 0.0),
        (raised_face_r, 0.0),
        (raised_face_r, raised_face_h),
        (inner_r, raised_face_h),
    ]
    verts_rings = []
    for s in range(segs):
        ang = (2.0 * math.pi * s) / segs
        ca, sa = math.cos(ang), math.sin(ang)
        ring = [bm.verts.new((r * ca, r * sa, z)) for (r, z) in profile]
        verts_rings.append(ring)

    n_p = len(profile)
    for s in range(segs):
        r0 = verts_rings[s]
        r1 = verts_rings[(s + 1) % segs]
        for k in range(n_p):
            k_next = (k + 1) % n_p
            bm.faces.new((r0[k], r1[k], r1[k_next], r0[k_next]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    flange_obj = bpy.data.objects.new(f"{name}_Ring", mesh)
    flange_obj.data.materials.append(steel_mat)
    link_obj(flange_obj, collection)
    flange_obj.parent = root
    set_smooth_with_bevel(flange_obj, bevel_width=0.002, segments=2)

    if include_gasket:
        bm_g = bmesh.new()
        g_prof = [
            (inner_r, raised_face_h),
            (raised_face_r * 0.98, raised_face_h),
            (raised_face_r * 0.98, raised_face_h + 0.003),
            (inner_r, raised_face_h + 0.003),
        ]
        g_rings = []
        for s in range(segs):
            ang = (2.0 * math.pi * s) / segs
            ca, sa = math.cos(ang), math.sin(ang)
            g_rings.append([bm_g.verts.new((r * ca, r * sa, z)) for (r, z) in g_prof])
        for s in range(segs):
            r0 = g_rings[s]
            r1 = g_rings[(s + 1) % segs]
            for k in range(4):
                bm_g.faces.new((r0[k], r1[k], r1[(k + 1) % 4], r0[(k + 1) % 4]))
        bmesh.ops.recalc_face_normals(bm_g, faces=bm_g.faces)
        g_mesh = bpy.data.meshes.new(f"{name}_GasketMesh")
        bm_g.to_mesh(g_mesh)
        bm_g.free()
        g_obj = bpy.data.objects.new(f"{name}_Gasket", g_mesh)
        g_obj.data.materials.append(gasket_mat)
        link_obj(g_obj, collection)
        g_obj.parent = root

    # Circular bolt pattern (hex bolts + washers + hex nuts)
    bm_bolts = bmesh.new()
    for i in range(bolt_count):
        ang = (2.0 * math.pi * i) / bolt_count
        bx = bolt_circle_r * math.cos(ang)
        by = bolt_circle_r * math.sin(ang)
        # Bolt shaft
        bmesh.ops.create_cone(
            bm_bolts,
            cap_ends=True,
            cap_tris=False,
            segments=10,
            radius1=bolt_r,
            radius2=bolt_r,
            depth=thickness + 0.022,
            matrix=Matrix.Translation((bx, by, -thickness * 0.5)),
        )
        # Hex head
        bmesh.ops.create_cone(
            bm_bolts,
            cap_ends=True,
            cap_tris=False,
            segments=6,
            radius1=bolt_r * 1.85,
            radius2=bolt_r * 1.85,
            depth=bolt_r * 1.3,
            matrix=Matrix.Translation((bx, by, 0.006)),
        )
        # Hex nut on back side
        bmesh.ops.create_cone(
            bm_bolts,
            cap_ends=True,
            cap_tris=False,
            segments=6,
            radius1=bolt_r * 1.85,
            radius2=bolt_r * 1.85,
            depth=bolt_r * 1.2,
            matrix=Matrix.Translation((bx, by, -thickness - bolt_r * 0.7)),
        )
        # Washer
        bmesh.ops.create_cone(
            bm_bolts,
            cap_ends=True,
            cap_tris=False,
            segments=16,
            radius1=bolt_r * 2.2,
            radius2=bolt_r * 2.2,
            depth=0.003,
            matrix=Matrix.Translation((bx, by, -thickness - 0.0015)),
        )

    bmesh.ops.recalc_face_normals(bm_bolts, faces=bm_bolts.faces)
    bolt_mesh = bpy.data.meshes.new(f"{name}_FastenersMesh")
    bm_bolts.to_mesh(bolt_mesh)
    bm_bolts.free()
    bolt_obj = bpy.data.objects.new(f"{name}_Fasteners", bolt_mesh)
    bolt_obj.data.materials.append(fastener_mat)
    link_obj(bolt_obj, collection)
    bolt_obj.parent = root

    # Orient local +Z outward normal to target world axis
    if axis == "X":
        root.rotation_euler = (0.0, math.pi * 0.5, 0.0)
    elif axis == "-X":
        root.rotation_euler = (0.0, -math.pi * 0.5, 0.0)
    elif axis == "Y":
        root.rotation_euler = (-math.pi * 0.5, 0.0, 0.0)
    elif axis == "-Y":
        root.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    elif axis == "-Z":
        root.rotation_euler = (math.pi, 0.0, 0.0)

    return root


def create_hollow_pipe_stub(
    name: str,
    inner_r: float,
    outer_r: float,
    length: float,
    mat: bpy.types.Material,
    collection,
    parent=None,
) -> bpy.types.Object:
    """Create a genuine hollow cylindrical pipe along local +Z from 0 to length."""
    bm = bmesh.new()
    segs = 36
    prof = [
        (inner_r, 0.0),
        (outer_r, 0.0),
        (outer_r, length),
        (inner_r, length),
    ]
    rings = []
    for s in range(segs):
        ang = (2.0 * math.pi * s) / segs
        ca, sa = math.cos(ang), math.sin(ang)
        rings.append([bm.verts.new((r * ca, r * sa, z)) for (r, z) in prof])
    for s in range(segs):
        r0 = rings[s]
        r1 = rings[(s + 1) % segs]
        for k in range(4):
            bm.faces.new((r0[k], r1[k], r1[(k + 1) % 4], r0[(k + 1) % 4]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    link_obj(obj, collection)
    if parent is not None:
        obj.parent = parent
    set_smooth_with_bevel(obj, bevel_width=0.0015, segments=1)
    return obj


def render_studio_shots(
    render_dir: str,
    prefix: str,
    target_center: tuple[float, float, float],
    shots: list[tuple[str, tuple[float, float, float], float]],
    samples: int = 32,
    floor_z: float = -0.001,
) -> None:
    """Render Cycles studio product shots for visual verification."""
    os.makedirs(render_dir, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    try:
        scene.cycles.device = "CPU"
    except Exception:
        pass
    scene.render.resolution_x = 960
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = "PNG"

    # Neutral industrial studio world
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.14, 0.16, 0.19, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    # Studio shadow-catcher floor plane
    bpy.ops.mesh.primitive_plane_add(size=8.0, location=(0.0, 0.0, floor_z))
    floor = bpy.context.active_object
    floor.name = "_RenderFloor"
    floor.data.materials.append(
        make_pbr_material("_StudioFloor", (0.18, 0.20, 0.23, 1.0), 0.05, 0.72)
    )

    # 3-point studio area lighting (Key, Fill, Rim)
    def add_area(name, loc, energy, size, color=(1.0, 1.0, 1.0)):
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = color
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = loc
        direction = Vector(target_center) - Vector(loc)
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lobj)

    add_area("_KeyLight", (-1.8, -2.0, 2.2), 180.0, 1.8, (1.0, 0.97, 0.93))
    add_area("_FillLight", (2.0, -1.8, 1.4), 70.0, 2.2, (0.86, 0.93, 1.0))
    add_area("_RimLight", (0.4, 2.4, 1.8), 110.0, 1.5, (0.94, 0.98, 1.0))

    cam_data = bpy.data.cameras.new("_StudioCam")
    cam_obj = bpy.data.objects.new("_StudioCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    for shot_name, cam_loc, lens_mm in shots:
        cam_data.lens = lens_mm
        cam_obj.location = cam_loc
        direction = Vector(target_center) - Vector(cam_loc)
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(render_dir, f"{prefix}_{shot_name}.png")
        bpy.ops.render.render(write_still=True)
