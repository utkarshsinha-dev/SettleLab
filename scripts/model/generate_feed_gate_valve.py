"""
SettleLab — High-Fidelity Blender Model Generator for V-101 OS&Y Rising-Stem Gate Valve

Generates:
  - assets-source/equipment/V101-feed-gate-valve.blend
  - public/assets/models/V101-feed-gate-valve.glb
  - Optional Cycles product renders (hero, side, close-up, cutaway open & closed)

Run:
  .tools/blender/blender.exe --background --python scripts/model/generate_feed_gate_valve.py -- --render-dir <path>
"""

from __future__ import annotations

import argparse
import math
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import bpy
import bmesh
from mathutils import Matrix, Vector

from blender_utils import (
    apply_modifiers,
    clear_scene,
    create_hollow_flange,
    create_hollow_pipe_stub,
    ensure_collection,
    link_obj,
    make_empty,
    make_nameplate_material,
    make_pbr_material,
    render_studio_shots,
    set_smooth_with_bevel,
)


def _create_half_cylinder_shell(
    bm: bmesh.types.BMesh,
    axis: str,
    center: tuple[float, float, float],
    length: float,
    r_in: float,
    r_out: float,
    y_filter: int,
    segs: int = 36,
) -> None:
    """Append a genuine hollow half-cylindrical shell (y_filter = +1 rear or -1 front)."""
    start_ang = 0.0 if y_filter == 1 else math.pi
    end_ang = math.pi if y_filter == 1 else 2.0 * math.pi
    steps = segs // 2

    rings = []
    for s in range(steps + 1):
        ang = start_ang + (end_ang - start_ang) * (s / steps)
        if axis == "X":
            # Flow pipe along X: circular cross section in YZ
            # Note: y_filter=+1 keeps y >= 0; cos(ang) is along Y, sin(ang) along Z?
            # Use y = r * sin(ang), z = r * cos(ang) so ang in [0, pi] -> y >= 0!
            cy, cz = math.sin(ang), math.cos(ang)
            rings.append([
                bm.verts.new((center[0] - length * 0.5, center[1] + r_in * cy, center[2] + r_in * cz)),
                bm.verts.new((center[0] - length * 0.5, center[1] + r_out * cy, center[2] + r_out * cz)),
                bm.verts.new((center[0] + length * 0.5, center[1] + r_out * cy, center[2] + r_out * cz)),
                bm.verts.new((center[0] + length * 0.5, center[1] + r_in * cy, center[2] + r_in * cz)),
            ])
        else:
            # Vertical chamber along Z: circular cross section in XY
            cx, cy = math.cos(ang), math.sin(ang)
            rings.append([
                bm.verts.new((center[0] + r_in * cx, center[1] + r_in * cy, center[2] - length * 0.5)),
                bm.verts.new((center[0] + r_out * cx, center[1] + r_out * cy, center[2] - length * 0.5)),
                bm.verts.new((center[0] + r_out * cx, center[1] + r_out * cy, center[2] + length * 0.5)),
                bm.verts.new((center[0] + r_in * cx, center[1] + r_in * cy, center[2] + length * 0.5)),
            ])

    for s in range(steps):
        r0, r1 = rings[s], rings[s + 1]
        for k in range(4):
            bm.faces.new((r0[k], r1[k], r1[(k + 1) % 4], r0[(k + 1) % 4]))
    # Cap cut plane ends
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])


def build_valve_body(col, parent, mat_body, mat_steel, mat_bronze, mat_gasket, mat_fastener):
    """Build cast-steel split valve body, flanged inlet/outlet, and angled bronze seat rings."""
    body_root = make_empty("V101_BODY", parent=parent, collection=col, part_id="inlet-baffle")

    for name, y_filter in [("V101_BODY_REAR", 1), ("V101_BODY_FRONT", -1)]:
        bm = bmesh.new()
        # Split horizontal flow passage necks into left & right segments so central gate chamber is clear inside
        _create_half_cylinder_shell(bm, "X", (-0.092, 0.0, 0.0), 0.072, 0.042, 0.060, y_filter)
        _create_half_cylinder_shell(bm, "X", (0.092, 0.0, 0.0), 0.072, 0.042, 0.060, y_filter)
        # Enlarged vertical central gate chamber (Z: -0.072 to +0.128, flush under bonnet gasket)
        _create_half_cylinder_shell(bm, "Z", (0.0, 0.0, 0.028), 0.200, 0.062, 0.086, y_filter)
        # Body upper flange collar meeting the bonnet gasket cleanly (Z: 0.109 to 0.127)
        _create_half_cylinder_shell(bm, "Z", (0.0, 0.0, 0.118), 0.018, 0.062, 0.110, y_filter)
        # Curved bottom pocket sump half-cap
        start_ang = 0.0 if y_filter == 1 else math.pi
        end_ang = math.pi if y_filter == 1 else 2.0 * math.pi
        steps = 18
        top_o, top_i, bot_c = [], [], bm.verts.new((0.0, 0.0, -0.088))
        for s in range(steps + 1):
            ang = start_ang + (end_ang - start_ang) * (s / steps)
            ca, sa = math.cos(ang), math.sin(ang)
            top_o.append(bm.verts.new((0.086 * ca, 0.086 * sa, -0.072)))
            top_i.append(bm.verts.new((0.062 * ca, 0.062 * sa, -0.072)))
        for s in range(steps):
            bm.faces.new((top_o[s], top_o[s + 1], bot_c))
        bm.faces.new([bot_c, top_o[0], top_i[0]])
        bm.faces.new([bot_c, top_i[-1], top_o[-1]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(f"{name}_Mesh")
        bm.to_mesh(mesh)
        bm.free()

        obj = bpy.data.objects.new(name, mesh)
        obj.data.materials.append(mat_body)
        link_obj(obj, col)
        obj.parent = body_root
        set_smooth_with_bevel(obj, bevel_width=0.0018, segments=2)

    # Flanged Inlet (-X) and Outlet (+X)
    inlet_flange = create_hollow_flange(
        "V101_INLET_FLANGE",
        inner_r=0.042,
        outer_r=0.098,
        thickness=0.020,
        raised_face_r=0.066,
        raised_face_h=0.003,
        bolt_circle_r=0.079,
        bolt_count=8,
        bolt_r=0.006,
        gasket_mat=mat_gasket,
        steel_mat=mat_steel,
        fastener_mat=mat_fastener,
        collection=col,
        parent=parent,
        axis="-X",
        include_gasket=True,
    )
    inlet_flange.location = (-0.13, 0.0, 0.0)

    outlet_flange = create_hollow_flange(
        "V101_OUTLET_FLANGE",
        inner_r=0.042,
        outer_r=0.098,
        thickness=0.020,
        raised_face_r=0.066,
        raised_face_h=0.003,
        bolt_circle_r=0.079,
        bolt_count=8,
        bolt_r=0.006,
        gasket_mat=mat_gasket,
        steel_mat=mat_steel,
        fastener_mat=mat_fastener,
        collection=col,
        parent=parent,
        axis="X",
        include_gasket=True,
    )
    outlet_flange.location = (0.13, 0.0, 0.0)

    make_empty("V101_INLET_ANCHOR", (-0.136, 0.0, 0.0), parent=parent, collection=col)
    make_empty("V101_OUTLET_ANCHOR", (0.136, 0.0, 0.0), parent=parent, collection=col)

    # Dual Renewable Bronze Seat Rings angled 5 deg for wedge seating
    seat_root = make_empty("V101_SEAT_RINGS", parent=parent, collection=col)
    for sx, tilt in [(-0.022, math.radians(5)), (0.022, math.radians(-5))]:
        ring = create_hollow_pipe_stub("V101_SeatRing", 0.042, 0.056, 0.014, mat_bronze, col, parent=seat_root)
        ring.location = (sx - (0.007 if sx < 0 else 0.007), 0.0, 0.0)
        ring.rotation_euler = (0.0, math.pi * 0.5 + tilt, 0.0)


def build_bonnet_yoke_gland(col, parent, mat_body, mat_steel, mat_bronze, mat_gasket, mat_fastener, mat_plate):
    """Build bolted bonnet, packing gland, twin-arm OS&Y yoke, and nameplate."""
    # Body-to-Bonnet Bolted Flange at Z=0.115
    bonnet_flange = create_hollow_flange(
        "V101_BONNET_FLANGE",
        inner_r=0.056,
        outer_r=0.112,
        thickness=0.018,
        raised_face_r=0.086,
        raised_face_h=0.003,
        bolt_circle_r=0.095,
        bolt_count=8,
        bolt_r=0.0055,
        gasket_mat=mat_gasket,
        steel_mat=mat_body,
        fastener_mat=mat_fastener,
        collection=col,
        parent=parent,
        axis="-Z",
        include_gasket=True,
    )
    bonnet_flange.location = (0.0, 0.0, 0.133)

    # Sculpted Bonnet Dome + Stuffing Box Neck (split rear/front for cutaway)
    bonnet_root = make_empty("V101_BONNET", parent=parent, collection=col)
    for name, y_filter in [("V101_BONNET_REAR", 1), ("V101_BONNET_FRONT", -1)]:
        bm = bmesh.new()
        _create_half_cylinder_shell(bm, "Z", (0.0, 0.0, 0.168), 0.072, 0.045, 0.068, y_filter)
        _create_half_cylinder_shell(bm, "Z", (0.0, 0.0, 0.222), 0.042, 0.018, 0.042, y_filter)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(f"{name}_Mesh")
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        obj.data.materials.append(mat_body)
        link_obj(obj, col)
        obj.parent = bonnet_root
        set_smooth_with_bevel(obj, bevel_width=0.002, segments=2)

    # Packing Gland & 2-Bolt Gland Flange at Z=0.246
    bm_gl = bmesh.new()
    bmesh.ops.create_cone(
        bm_gl, cap_ends=True, cap_tris=False, segments=28,
        radius1=0.024, radius2=0.024, depth=0.026,
        matrix=Matrix.Translation((0.0, 0.0, 0.245)),
    )
    # Oval gland flange
    bmesh.ops.create_cube(
        bm_gl, size=1.0, matrix=Matrix.Translation((0.0, 0.0, 0.256)) @ Matrix.Diagonal((0.105, 0.048, 0.014, 1.0))
    )
    bmesh.ops.recalc_face_normals(bm_gl, faces=bm_gl.faces)
    gl_mesh = bpy.data.meshes.new("V101_GlandMesh")
    bm_gl.to_mesh(gl_mesh)
    bm_gl.free()
    gl_obj = bpy.data.objects.new("V101_GLAND", gl_mesh)
    gl_obj.data.materials.append(mat_steel)
    link_obj(gl_obj, col)
    gl_obj.parent = parent
    set_smooth_with_bevel(gl_obj, bevel_width=0.002, segments=2)

    # Gland Eyebolts / Fasteners
    bm_f = bmesh.new()
    for gx in (-0.042, 0.042):
        bmesh.ops.create_cone(
            bm_f, cap_ends=True, cap_tris=False, segments=12,
            radius1=0.0045, radius2=0.0045, depth=0.045,
            matrix=Matrix.Translation((gx, 0.0, 0.252)),
        )
        bmesh.ops.create_cone(
            bm_f, cap_ends=True, cap_tris=False, segments=6,
            radius1=0.009, radius2=0.009, depth=0.009,
            matrix=Matrix.Translation((gx, 0.0, 0.268)),
        )
    bmesh.ops.recalc_face_normals(bm_f, faces=bm_f.faces)
    f_mesh = bpy.data.meshes.new("V101_GlandFastenersMesh")
    bm_f.to_mesh(f_mesh)
    bm_f.free()
    f_obj = bpy.data.objects.new("V101_FASTENERS", f_mesh)
    f_obj.data.materials.append(mat_fastener)
    link_obj(f_obj, col)
    f_obj.parent = parent

    # Twin-Arm Cast OS&Y Yoke (Z: 0.23 to 0.415) with open inspection window
    bm_yk = bmesh.new()
    # Lower mounting yoke base ring
    bmesh.ops.create_cone(
        bm_yk, cap_ends=True, cap_tris=False, segments=28,
        radius1=0.046, radius2=0.046, depth=0.024,
        matrix=Matrix.Translation((0.0, 0.0, 0.225)),
    )
    # Two curved/angled yoke support arms along X = +/- 0.064
    for sx in (-1.0, 1.0):
        # Lower flared leg
        bmesh.ops.create_cube(
            bm_yk, size=1.0,
            matrix=Matrix.Translation((sx * 0.056, 0.0, 0.275))
            @ Matrix.Rotation(sx * math.radians(-14), 4, "Y")
            @ Matrix.Diagonal((0.024, 0.036, 0.095, 1.0)),
        )
        # Upper inward converging leg
        bmesh.ops.create_cube(
            bm_yk, size=1.0,
            matrix=Matrix.Translation((sx * 0.056, 0.0, 0.362))
            @ Matrix.Rotation(sx * math.radians(16), 4, "Y")
            @ Matrix.Diagonal((0.022, 0.034, 0.098, 1.0)),
        )
    # Upper yoke bearing bridge housing
    bmesh.ops.create_cone(
        bm_yk, cap_ends=True, cap_tris=False, segments=32,
        radius1=0.044, radius2=0.044, depth=0.042,
        matrix=Matrix.Translation((0.0, 0.0, 0.41)),
    )
    bmesh.ops.recalc_face_normals(bm_yk, faces=bm_yk.faces)
    yk_mesh = bpy.data.meshes.new("V101_YokeMesh")
    bm_yk.to_mesh(yk_mesh)
    bm_yk.free()
    yk_obj = bpy.data.objects.new("V101_YOKE", yk_mesh)
    yk_obj.data.materials.append(mat_body)
    link_obj(yk_obj, col)
    yk_obj.parent = parent
    set_smooth_with_bevel(yk_obj, bevel_width=0.0025, segments=2)

    # Bronze Stem Nut / Yoke Sleeve inside yoke bridge
    bm_sn = bmesh.new()
    bmesh.ops.create_cone(
        bm_sn, cap_ends=True, cap_tris=False, segments=24,
        radius1=0.024, radius2=0.024, depth=0.052,
        matrix=Matrix.Translation((0.0, 0.0, 0.41)),
    )
    bmesh.ops.recalc_face_normals(bm_sn, faces=bm_sn.faces)
    sn_mesh = bpy.data.meshes.new("V101_StemNutMesh")
    bm_sn.to_mesh(sn_mesh)
    bm_sn.free()
    sn_obj = bpy.data.objects.new("V101_STEM_NUT", sn_mesh)
    sn_obj.data.materials.append(mat_bronze)
    link_obj(sn_obj, col)
    sn_obj.parent = parent

    # Equipment Identification Plate mounted on front Bonnet Dome above flange bolts (hides with cutaway)
    bonnet_front_obj = bpy.data.objects.get("V101_BONNET_FRONT")
    plate_parent = bonnet_front_obj if bonnet_front_obj is not None else parent

    bm_np = bmesh.new()
    w_p, h_p = 0.112, 0.054
    z_np = 0.156
    y_np = -0.072
    v0 = bm_np.verts.new((-w_p * 0.5, y_np, z_np))
    v1 = bm_np.verts.new((w_p * 0.5, y_np, z_np))
    v2 = bm_np.verts.new((w_p * 0.5, y_np, z_np + h_p))
    v3 = bm_np.verts.new((-w_p * 0.5, y_np, z_np + h_p))
    face = bm_np.faces.new((v0, v1, v2, v3))
    uv_layer = bm_np.loops.layers.uv.new("UVMap")
    for loop, uv in zip(face.loops, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
        loop[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm_np, faces=bm_np.faces)
    np_mesh = bpy.data.meshes.new("V101_NameplateMesh")
    bm_np.to_mesh(np_mesh)
    bm_np.free()
    np_obj = bpy.data.objects.new("V101_NAMEPLATE", np_mesh)
    np_obj.data.materials.append(mat_plate)
    link_obj(np_obj, col)
    np_obj.parent = plate_parent


def build_wedge_stem_handwheel(col, parent, mat_steel, mat_bronze, mat_red):
    """Build translating tapered wedge, threaded rising stem, and 5-spoke industrial handwheel."""
    # Translating Stem + Wedge Assembly (local Z=0 is CLOSED position; Z=+0.104 is full OPEN clear of bore)
    stem_pivot = make_empty("V101_STEM", (0.0, 0.0, 0.104), parent=parent, collection=col)

    # Tapered Gate Wedge with guide ribs & bronze sealing faces
    wedge_pivot = make_empty("V101_WEDGE", (0.0, 0.0, 0.0), parent=stem_pivot, collection=col)
    bm_w = bmesh.new()
    # Tapered circular gate disc (angled 5 deg faces)
    segs = 32
    r_disc = 0.048
    thick_top = 0.022
    thick_bot = 0.012
    front_v = []
    back_v = []
    for s in range(segs):
        ang = (2.0 * math.pi * s) / segs
        cy = r_disc * math.cos(ang)
        cz = r_disc * math.sin(ang)
        t_frac = (cz + r_disc) / (2.0 * r_disc)
        hx = 0.5 * (thick_bot + (thick_top - thick_bot) * t_frac)
        front_v.append(bm_w.verts.new((-hx, cy, cz)))
        back_v.append(bm_w.verts.new((hx, cy, cz)))
    bm_w.faces.new(front_v[::-1])
    bm_w.faces.new(back_v)
    for s in range(segs):
        sn = (s + 1) % segs
        bm_w.faces.new((front_v[s], front_v[sn], back_v[sn], back_v[s]))
    # Top T-slot stem-nut boss
    bmesh.ops.create_cube(
        bm_w, size=1.0, matrix=Matrix.Translation((0.0, 0.0, 0.052)) @ Matrix.Diagonal((0.024, 0.032, 0.022, 1.0))
    )
    bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
    w_mesh = bpy.data.meshes.new("V101_WedgeMesh")
    bm_w.to_mesh(w_mesh)
    bm_w.free()
    w_obj = bpy.data.objects.new("V101_WEDGE_DISC", w_mesh)
    w_obj.data.materials.append(mat_bronze)
    link_obj(w_obj, col)
    w_obj.parent = wedge_pivot
    set_smooth_with_bevel(w_obj, bevel_width=0.0012, segments=1)

    # Stainless Rising Stem + Helical OS&Y Thread Ridges
    bm_st = bmesh.new()
    # Smooth lower stem through packing (z: 0.055 to 0.27)
    bmesh.ops.create_cone(
        bm_st, cap_ends=True, cap_tris=False, segments=24,
        radius1=0.010, radius2=0.010, depth=0.385,
        matrix=Matrix.Translation((0.0, 0.0, 0.247)),
    )
    # Helical ACME-like thread rings on external screw upper zone (z: 0.24 to 0.43)
    pitch = 0.008
    z_cur = 0.245
    while z_cur <= 0.425:
        bmesh.ops.create_cone(
            bm_st, cap_ends=True, cap_tris=False, segments=20,
            radius1=0.0128, radius2=0.0112, depth=0.0042,
            matrix=Matrix.Translation((0.0, 0.0, z_cur)),
        )
        z_cur += pitch
    bmesh.ops.recalc_face_normals(bm_st, faces=bm_st.faces)
    st_mesh = bpy.data.meshes.new("V101_StemMesh")
    bm_st.to_mesh(st_mesh)
    bm_st.free()
    st_obj = bpy.data.objects.new("V101_STEM_ROD", st_mesh)
    st_obj.data.materials.append(mat_steel)
    link_obj(st_obj, col)
    st_obj.parent = stem_pivot

    # 5-Spoke Industrial Red Handwheel (rotates around local Z at Z=0.435)
    hw_pivot = make_empty("V101_HANDWHEEL", (0.0, 0.0, 0.435), parent=parent, collection=col)
    bm_hw = bmesh.new()

    # Outer toroidal grip rim (R=0.135, r_tube=0.015)
    maj_segs = 44
    min_segs = 14
    R_maj = 0.135
    r_min = 0.015
    rim_rings = []
    for i in range(maj_segs):
        theta = (2.0 * math.pi * i) / maj_segs
        ct, st = math.cos(theta), math.sin(theta)
        # Subtle finger-grip undulation along inner/outer profile
        r_local = r_min * (1.0 + 0.06 * math.cos(theta * 10.0))
        ring = []
        for j in range(min_segs):
            phi = (2.0 * math.pi * j) / min_segs
            rad = R_maj + r_local * math.cos(phi)
            z_off = r_local * math.sin(phi)
            ring.append(bm_hw.verts.new((rad * ct, rad * st, z_off)))
        rim_rings.append(ring)
    for i in range(maj_segs):
        r0, r1 = rim_rings[i], rim_rings[(i + 1) % maj_segs]
        for j in range(min_segs):
            jn = (j + 1) % min_segs
            bm_hw.faces.new((r0[j], r1[j], r1[jn], r0[jn]))

    # Central sculpted hub
    bmesh.ops.create_cone(
        bm_hw, cap_ends=True, cap_tris=False, segments=28,
        radius1=0.032, radius2=0.028, depth=0.028,
        matrix=Matrix.Translation((0.0, 0.0, -0.006)),
    )
    # 5 Curved / Dished Spokes connecting hub to rim
    for sp in range(5):
        ang = (2.0 * math.pi * sp) / 5
        for st in range(5):
            t0 = st / 5
            t1 = (st + 1) / 5
            r0 = 0.026 + (R_maj - 0.026) * t0
            r1 = 0.026 + (R_maj - 0.026) * t1
            z0 = -0.010 * (1.0 - t0)
            z1 = -0.010 * (1.0 - t1)
            mid_r = 0.5 * (r0 + r1)
            mid_z = 0.5 * (z0 + z1)
            seg_len = math.hypot(r1 - r0, z1 - z0) + 0.004
            tilt = math.atan2(z1 - z0, r1 - r0)
            ang_c = ang + 0.14 * math.sin(t0 * math.pi)
            m_sp = (
                Matrix.Rotation(ang_c, 4, "Z")
                @ Matrix.Translation((mid_r, 0.0, mid_z))
                @ Matrix.Rotation(-tilt, 4, "Y")
                @ Matrix.Diagonal((seg_len, 0.014 - 0.003 * t0, 0.012, 1.0))
            )
            bmesh.ops.create_cube(bm_hw, size=1.0, matrix=m_sp)

    bmesh.ops.recalc_face_normals(bm_hw, faces=bm_hw.faces)
    hw_mesh = bpy.data.meshes.new("V101_HandwheelMesh")
    bm_hw.to_mesh(hw_mesh)
    bm_hw.free()
    hw_obj = bpy.data.objects.new("V101_HANDWHEEL_WHEEL", hw_mesh)
    hw_obj.data.materials.append(mat_red)
    link_obj(hw_obj, col)
    hw_obj.parent = hw_pivot
    set_smooth_with_bevel(hw_obj, bevel_width=0.0015, segments=1)

    # Retaining Hex Cap Nut atop Handwheel Hub
    bm_nut = bmesh.new()
    bmesh.ops.create_cone(
        bm_nut, cap_ends=True, cap_tris=False, segments=6,
        radius1=0.020, radius2=0.020, depth=0.014,
        matrix=Matrix.Translation((0.0, 0.0, 0.014)),
    )
    bmesh.ops.recalc_face_normals(bm_nut, faces=bm_nut.faces)
    nut_mesh = bpy.data.meshes.new("V101_HubNutMesh")
    bm_nut.to_mesh(nut_mesh)
    bm_nut.free()
    nut_obj = bpy.data.objects.new("V101_HANDWHEEL_NUT", nut_mesh)
    nut_obj.data.materials.append(mat_steel)
    link_obj(nut_obj, col)
    nut_obj.parent = hw_pivot


def build_v101_valve() -> bpy.types.Object:
    clear_scene()
    col = ensure_collection("V101_GATE_VALVE")
    root = make_empty("V101_ROOT", (0.0, 0.0, 0.0), collection=col, part_id="inlet-baffle")

    mat_body = make_pbr_material("V101_CastSteelBody", (0.20, 0.24, 0.28, 1.0), 0.45, 0.44, 0.08)
    mat_steel = make_pbr_material("V101_SatinStainless", (0.76, 0.80, 0.83, 1.0), 0.92, 0.22, 0.03)
    mat_bronze = make_pbr_material("V101_SeatBronze", (0.72, 0.54, 0.24, 1.0), 0.90, 0.28, 0.03)
    mat_red = make_pbr_material("V101_HandwheelRed", (0.72, 0.11, 0.10, 1.0), 0.18, 0.34, 0.05)
    mat_fastener = make_pbr_material("V101_ZincFasteners", (0.68, 0.70, 0.73, 1.0), 0.88, 0.30)
    mat_gasket = make_pbr_material("V101_NitrileGasket", (0.05, 0.06, 0.07, 1.0), 0.0, 0.85)
    mat_plate = make_nameplate_material("V101_NameplateMat", "V-101", "FEED ISOLATION / FLOW CONTROL")

    build_valve_body(col, root, mat_body, mat_steel, mat_bronze, mat_gasket, mat_fastener)
    build_bonnet_yoke_gland(col, root, mat_body, mat_steel, mat_bronze, mat_gasket, mat_fastener, mat_plate)
    build_wedge_stem_handwheel(col, root, mat_steel, mat_bronze, mat_red)

    for obj in list(bpy.data.objects):
        if obj.type == "MESH":
            apply_modifiers(obj)

    return root


def main() -> int:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Build V-101 Blender & GLB model")
    parser.add_argument("--blend-out", default="assets-source/equipment/V101-feed-gate-valve.blend")
    parser.add_argument("--glb-out", default="public/assets/models/V101-feed-gate-valve.glb")
    parser.add_argument("--render-dir", default="")
    args = parser.parse_args(argv)

    build_v101_valve()

    os.makedirs(os.path.dirname(os.path.abspath(args.blend_out)), exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(args.glb_out)), exist_ok=True)

    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.blend_out))
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(args.glb_out),
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_extras=True,
        export_materials="EXPORT",
    )

    if args.render_dir:
        render_studio_shots(
            args.render_dir,
            "V101",
            (0.0, 0.0, 0.20),
            [
                ("hero", (-0.68, -1.08, 0.56), 44.0),
                ("side", (0.0, -1.18, 0.20), 46.0),
            ],
            samples=18,
            floor_z=-0.105,
        )
        render_studio_shots(
            args.render_dir,
            "V101",
            (0.0, 0.0, 0.42),
            [
                ("handwheel", (-0.34, -0.52, 0.64), 52.0),
            ],
            samples=18,
            floor_z=-0.105,
        )
        # Cutaway open & closed renders
        for name in ("V101_BODY_FRONT", "V101_BONNET_FRONT", "V101_NAMEPLATE"):
            obj = bpy.data.objects.get(name)
            if obj:
                obj.hide_render = True
        render_studio_shots(
            args.render_dir,
            "V101_cutaway",
            (0.0, 0.0, 0.14),
            [("open", (0.0, -0.82, 0.16), 54.0)],
            samples=18,
            floor_z=-0.105,
        )
        stem = bpy.data.objects.get("V101_STEM")
        if stem:
            stem.location.z = 0.0
        render_studio_shots(
            args.render_dir,
            "V101_cutaway",
            (0.0, 0.0, 0.14),
            [("closed", (0.0, -0.82, 0.16), 54.0)],
            samples=18,
            floor_z=-0.105,
        )

    meshes = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.startswith("_")]
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
    print(f"V101_STATS meshes={len(meshes)} tris={tris} materials={len(bpy.data.materials)} glb_bytes={os.path.getsize(os.path.abspath(args.glb_out))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
