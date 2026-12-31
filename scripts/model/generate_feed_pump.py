"""
SettleLab — High-Fidelity Blender Model Generator for P-101 Centrifugal Feed Pump & Motor

Generates:
  - assets-source/equipment/P101-centrifugal-pump.blend
  - public/assets/models/P101-centrifugal-pump.glb
  - Optional Cycles product renders for visual inspection

Run:
  .tools/blender/blender.exe --background --python scripts/model/generate_feed_pump.py -- --render-dir <path>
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

SHAFT_Z = 0.34


def build_baseplate(col, parent, mat_skid, mat_steel, mat_fastener) -> bpy.types.Object:
    """Fabricated C-channel steel mounting baseplate with pump pedestal, motor pads & anchor bolts."""
    bm = bmesh.new()
    # Two longitudinal C-channel side rails (X: -0.18 to +0.84, Y: +/- 0.165)
    for sy in (-0.165, 0.165):
        bmesh.ops.create_cube(
            bm, size=1.0, matrix=Matrix.Translation((0.33, sy, 0.042)) @ Matrix.Diagonal((1.02, 0.05, 0.084, 1.0))
        )
    # Cross channels
    for cx in (-0.155, 0.16, 0.42, 0.815):
        bmesh.ops.create_cube(
            bm, size=1.0, matrix=Matrix.Translation((cx, 0.0, 0.042)) @ Matrix.Diagonal((0.05, 0.30, 0.084, 1.0))
        )
    # Top deck plate
    bmesh.ops.create_cube(
        bm, size=1.0, matrix=Matrix.Translation((0.33, 0.0, 0.082)) @ Matrix.Diagonal((1.00, 0.34, 0.016, 1.0))
    )
    # Machined pump volute mounting pedestal (under volute X=0.0)
    bmesh.ops.create_cube(
        bm, size=1.0, matrix=Matrix.Translation((0.0, 0.0, 0.145)) @ Matrix.Diagonal((0.15, 0.22, 0.11, 1.0))
    )
    # Bearing bracket pedestal (X=0.19)
    bmesh.ops.create_cube(
        bm, size=1.0, matrix=Matrix.Translation((0.195, 0.0, 0.16)) @ Matrix.Diagonal((0.11, 0.16, 0.14, 1.0))
    )
    # Motor mounting riser pads (X=0.49, 0.67)
    for mx in (0.48, 0.68):
        for my in (-0.11, 0.11):
            bmesh.ops.create_cube(
                bm, size=1.0, matrix=Matrix.Translation((mx, my, 0.12)) @ Matrix.Diagonal((0.09, 0.075, 0.06, 1.0))
            )
    # 4 corner anchor mounting tabs
    for ax in (-0.15, 0.81):
        for ay in (-0.21, 0.21):
            bmesh.ops.create_cube(
                bm, size=1.0, matrix=Matrix.Translation((ax, ay, 0.012)) @ Matrix.Diagonal((0.075, 0.065, 0.024, 1.0))
            )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("P101_BaseplateMesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("P101_BASEPLATE", mesh)
    obj.data.materials.append(mat_skid)
    link_obj(obj, col)
    obj.parent = parent
    set_smooth_with_bevel(obj, bevel_width=0.003, segments=2)

    # Corner anchor bolts & equipment mounting bolts
    bm_b = bmesh.new()
    bolt_pts = [
        (-0.15, -0.21, 0.024), (-0.15, 0.21, 0.024), (0.81, -0.21, 0.024), (0.81, 0.21, 0.024),
        (0.48, -0.115, 0.175), (0.48, 0.115, 0.175), (0.68, -0.115, 0.175), (0.68, 0.115, 0.175),
        (-0.04, -0.08, 0.205), (-0.04, 0.08, 0.205), (0.04, -0.08, 0.205), (0.04, 0.08, 0.205),
        (0.195, -0.055, 0.235), (0.195, 0.055, 0.235),
    ]
    for bx, by, bz in bolt_pts:
        bmesh.ops.create_cone(
            bm_b, cap_ends=True, cap_tris=False, segments=14,
            radius1=0.016, radius2=0.016, depth=0.004,
            matrix=Matrix.Translation((bx, by, bz + 0.002)),
        )
        bmesh.ops.create_cone(
            bm_b, cap_ends=True, cap_tris=False, segments=6,
            radius1=0.012, radius2=0.012, depth=0.012,
            matrix=Matrix.Translation((bx, by, bz + 0.009)),
        )
    bmesh.ops.recalc_face_normals(bm_b, faces=bm_b.faces)
    bmesh_data = bpy.data.meshes.new("P101_BaseFastenersMesh")
    bm_b.to_mesh(bmesh_data)
    bm_b.free()
    bobj = bpy.data.objects.new("P101_FASTENERS", bmesh_data)
    bobj.data.materials.append(mat_fastener)
    link_obj(bobj, col)
    bobj.parent = parent
    return obj


def _build_volute_half(
    name: str,
    y_sign_filter: int | None,
    mat_pump: bpy.types.Material,
    col,
    parent,
) -> bpy.types.Object:
    """
    Build sculpted spiral volute chamber using swept cross-section around X-axis.
    If y_sign_filter == -1, builds the front (-Y) cutaway inspection shell;
    if +1, builds the rear (+Y) main volute shell.
    """
    bm = bmesh.new()
    segs = 56
    # Cross section profile in (x_local, r_local) around volute spiral center
    # Creates a rounded cast-iron torus-like casing channel with hollow interior
    rings_outer = []
    rings_inner = []
    prof_n = 16

    for s in range(segs):
        t = s / segs
        # Spiral angle starting at bottom-front and expanding toward top tangential discharge
        ang = t * 2.0 * math.pi
        # Center of channel expands radially from 0.088 -> 0.145
        r_mid = 0.095 + 0.052 * t
        half_w = 0.044 + 0.012 * t
        half_h = 0.046 + 0.014 * t

        # Local frame at angle ang in Y-Z plane (centered at SHAFT_Z)
        cy = r_mid * math.cos(ang)
        cz = SHAFT_Z + r_mid * math.sin(ang)

        # Skip angle range if splitting front/rear for cutaway
        if y_sign_filter == -1 and cy >= 0.0:
            rings_outer.append(None)
            rings_inner.append(None)
            continue
        if y_sign_filter == 1 and cy < 0.0:
            rings_outer.append(None)
            rings_inner.append(None)
            continue

        radial_dir = Vector((0.0, math.cos(ang), math.sin(ang)))
        axial_dir = Vector((1.0, 0.0, 0.0))
        center = Vector((0.0, cy, cz))

        ro = []
        ri = []
        for p in range(prof_n):
            phi = (2.0 * math.pi * p) / prof_n
            dx = half_w * math.cos(phi)
            dr = half_h * math.sin(phi)
            ro.append(bm.verts.new(center + axial_dir * dx + radial_dir * dr))
            ri.append(bm.verts.new(center + axial_dir * (dx * 0.78) + radial_dir * (dr * 0.78)))
        rings_outer.append(ro)
        rings_inner.append(ri)

    for s in range(segs):
        s_next = (s + 1) % segs
        ro0, ro1 = rings_outer[s], rings_outer[s_next]
        ri0, ri1 = rings_inner[s], rings_inner[s_next]
        if ro0 is None or ro1 is None:
            # Cap split boundary cleanly if open
            if ro0 is not None and ro1 is None:
                for p in range(prof_n):
                    pn = (p + 1) % prof_n
                    bm.faces.new((ro0[p], ri0[p], ri0[pn], ro0[pn]))
            elif ro0 is None and ro1 is not None:
                for p in range(prof_n):
                    pn = (p + 1) % prof_n
                    bm.faces.new((ro1[p], ro1[pn], ri1[pn], ri1[p]))
            continue
        for p in range(prof_n):
            pn = (p + 1) % prof_n
            bm.faces.new((ro0[p], ro1[p], ro1[pn], ro0[pn]))
            bm.faces.new((ri1[p], ri0[p], ri0[pn], ri1[pn]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat_pump)
    link_obj(obj, col)
    obj.parent = parent
    set_smooth_with_bevel(obj, bevel_width=0.0025, segments=2)
    return obj


def build_pump_casing(col, parent, mat_pump, mat_steel, mat_gasket, mat_fastener):
    """Build spiral volute casing, tangential discharge neck, axial suction bell, and bolted rear cover."""
    casing_root = make_empty("P101_VOLUTE_CASING", parent=parent, collection=col, part_id="inlet-baffle")

    # Rear (+Y) permanent half + Front (-Y) cutaway-hideable half
    _build_volute_half("P101_VOLUTE_REAR", 1, mat_pump, col, casing_root)
    _build_volute_half("P101_VOLUTE_FRONT", -1, mat_pump, col, casing_root)

    # Suction inlet bell + nozzle (from X=-0.16 to X=-0.03)
    suction_bell = create_hollow_pipe_stub(
        "P101_SUCTION_NOZZLE", 0.048, 0.068, 0.135, mat_pump, col, parent=casing_root
    )
    suction_bell.location = (-0.16, 0.0, SHAFT_Z)
    suction_bell.rotation_euler = (0.0, math.pi * 0.5, 0.0)

    # Tangential top discharge neck (at X=0.0, Y=-0.095, rising Z=0.455 -> 0.62 so impeller cutaway stays clear)
    disc_neck = create_hollow_pipe_stub(
        "P101_DISCHARGE_NECK", 0.042, 0.062, 0.165, mat_pump, col, parent=casing_root
    )
    disc_neck.location = (0.0, -0.095, 0.455)

    # Volute mounting foot bridging casing bottom to baseplate pedestal
    bm_foot = bmesh.new()
    bmesh.ops.create_cube(
        bm_foot, size=1.0, matrix=Matrix.Translation((0.0, 0.0, 0.225)) @ Matrix.Diagonal((0.12, 0.18, 0.055, 1.0))
    )
    bmesh.ops.recalc_face_normals(bm_foot, faces=bm_foot.faces)
    foot_mesh = bpy.data.meshes.new("P101_VoluteFootMesh")
    bm_foot.to_mesh(foot_mesh)
    bm_foot.free()
    foot_obj = bpy.data.objects.new("P101_VOLUTE_FOOT", foot_mesh)
    foot_obj.data.materials.append(mat_pump)
    link_obj(foot_obj, col)
    foot_obj.parent = casing_root
    set_smooth_with_bevel(foot_obj, bevel_width=0.004, segments=2)

    # Radially split rear casing cover & seal housing (X=0.065)
    cover = create_hollow_flange(
        "P101_CASING_COVER",
        inner_r=0.024,
        outer_r=0.145,
        thickness=0.024,
        raised_face_r=0.122,
        raised_face_h=0.004,
        bolt_circle_r=0.128,
        bolt_count=10,
        bolt_r=0.006,
        gasket_mat=mat_gasket,
        steel_mat=mat_pump,
        fastener_mat=mat_fastener,
        collection=col,
        parent=parent,
        axis="X",
        include_gasket=True,
    )
    cover.location = (0.072, 0.0, SHAFT_Z)

    # Suction & Discharge Flanges + Explicit Connection Anchors
    suction_flange = create_hollow_flange(
        "P101_SUCTION_FLANGE",
        inner_r=0.048,
        outer_r=0.108,
        thickness=0.022,
        raised_face_r=0.074,
        raised_face_h=0.003,
        bolt_circle_r=0.088,
        bolt_count=8,
        bolt_r=0.0065,
        gasket_mat=mat_gasket,
        steel_mat=mat_steel,
        fastener_mat=mat_fastener,
        collection=col,
        parent=parent,
        axis="-X",
        include_gasket=True,
    )
    suction_flange.location = (-0.16, 0.0, SHAFT_Z)

    discharge_flange = create_hollow_flange(
        "P101_DISCHARGE_FLANGE",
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
        axis="Z",
        include_gasket=True,
    )
    discharge_flange.location = (0.0, -0.095, 0.62)

    # Anchors at exact mating gasket planes
    make_empty("P101_SUCTION_ANCHOR", (-0.166, 0.0, SHAFT_Z), parent=parent, collection=col)
    make_empty("P101_DISCHARGE_ANCHOR", (0.0, -0.095, 0.626), parent=parent, collection=col)


def build_impeller_and_shaft(col, parent, mat_bronze, mat_steel, mat_pump, mat_rubber):
    """Build 6-vane backward-curved centrifugal impeller, stepped shaft, bearing bracket & coupling."""
    imp_pivot = make_empty("P101_IMPELLER", (0.0, 0.0, SHAFT_Z), parent=parent, collection=col)

    bm = bmesh.new()
    # Rear shroud disc (local x: +0.018 to +0.026)
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=40,
        radius1=0.114, radius2=0.114, depth=0.007,
        matrix=Matrix.Translation((0.021, 0.0, 0.0)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
    )
    # Central tapered hub
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=28,
        radius1=0.036, radius2=0.024, depth=0.052,
        matrix=Matrix.Translation((0.0, 0.0, 0.0)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
    )
    # Front suction-eye shroud ring (hollow annulus at x: -0.022 to -0.016)
    segs = 40
    r_in, r_out = 0.048, 0.114
    x0, x1 = -0.022, -0.016
    rings = []
    for s in range(segs):
        a = (2.0 * math.pi * s) / segs
        ca, sa = math.cos(a), math.sin(a)
        rings.append([
            bm.verts.new((x0, r_in * ca, r_in * sa)),
            bm.verts.new((x0, r_out * ca, r_out * sa)),
            bm.verts.new((x1, r_out * ca, r_out * sa)),
            bm.verts.new((x1, r_in * ca, r_in * sa)),
        ])
    for s in range(segs):
        r0, r1 = rings[s], rings[(s + 1) % segs]
        for k in range(4):
            bm.faces.new((r0[k], r1[k], r1[(k + 1) % 4], r0[(k + 1) % 4]))

    # 6 Backward-curved logarithmic vanes
    blade_count = 6
    steps = 12
    vane_thick = 0.0065
    for b in range(blade_count):
        base_ang = (2.0 * math.pi * b) / blade_count
        blade_rings = []
        for st in range(steps):
            t = st / (steps - 1)
            r = 0.038 + 0.074 * t
            theta = base_ang - 1.15 * (t ** 1.15)  # Backward curve
            # Tangent & normal in YZ plane
            pos = Vector((0.0, r * math.cos(theta), r * math.sin(theta)))
            normal_yz = Vector((0.0, -math.sin(theta), math.cos(theta))).normalized()
            off = normal_yz * (vane_thick * 0.5)
            blade_rings.append([
                bm.verts.new(pos + Vector((-0.016, 0.0, 0.0)) - off),
                bm.verts.new(pos + Vector((0.018, 0.0, 0.0)) - off),
                bm.verts.new(pos + Vector((0.018, 0.0, 0.0)) + off),
                bm.verts.new(pos + Vector((-0.016, 0.0, 0.0)) + off),
            ])
        for st in range(steps - 1):
            r0, r1 = blade_rings[st], blade_rings[st + 1]
            for k in range(4):
                bm.faces.new((r0[k], r1[k], r1[(k + 1) % 4], r0[(k + 1) % 4]))
        # Cap ends
        bm.faces.new(blade_rings[0][::-1])
        bm.faces.new(blade_rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    imp_mesh = bpy.data.meshes.new("P101_ImpellerMesh")
    bm.to_mesh(imp_mesh)
    bm.free()

    imp_obj = bpy.data.objects.new("P101_IMPELLER_BODY", imp_mesh)
    imp_obj.data.materials.append(mat_bronze)
    link_obj(imp_obj, col)
    imp_obj.parent = imp_pivot
    set_smooth_with_bevel(imp_obj, bevel_width=0.0012, segments=1)

    # Rotating Shaft (origin at impeller center X=0, Z=SHAFT_Z)
    shaft_pivot = make_empty("P101_SHAFT", (0.0, 0.0, SHAFT_Z), parent=parent, collection=col)
    bm_s = bmesh.new()
    # Main stainless shaft from X=-0.025 to X=+0.50
    bmesh.ops.create_cone(
        bm_s, cap_ends=True, cap_tris=False, segments=28,
        radius1=0.018, radius2=0.018, depth=0.52,
        matrix=Matrix.Translation((0.24, 0.0, 0.0)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
    )
    # Stepped shaft sleeve & retaining collars
    for sx, sr, sw in [(0.08, 0.024, 0.04), (0.135, 0.023, 0.025), (0.26, 0.023, 0.025)]:
        bmesh.ops.create_cone(
            bm_s, cap_ends=True, cap_tris=False, segments=28,
            radius1=sr, radius2=sr, depth=sw,
            matrix=Matrix.Translation((sx, 0.0, 0.0)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
        )
    bmesh.ops.recalc_face_normals(bm_s, faces=bm_s.faces)
    s_mesh = bpy.data.meshes.new("P101_ShaftMesh")
    bm_s.to_mesh(s_mesh)
    bm_s.free()
    s_obj = bpy.data.objects.new("P101_SHAFT_ROD", s_mesh)
    s_obj.data.materials.append(mat_steel)
    link_obj(s_obj, col)
    s_obj.parent = shaft_pivot

    # Bearing Housing (X: 0.12 to 0.27)
    bm_bh = bmesh.new()
    bmesh.ops.create_cone(
        bm_bh, cap_ends=True, cap_tris=False, segments=32,
        radius1=0.062, radius2=0.062, depth=0.145,
        matrix=Matrix.Translation((0.195, SHAFT_Z * 0.0, SHAFT_Z)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
    )
    # Bearing end caps & support rib
    for bx in (0.122, 0.268):
        bmesh.ops.create_cone(
            bm_bh, cap_ends=True, cap_tris=False, segments=28,
            radius1=0.070, radius2=0.070, depth=0.018,
            matrix=Matrix.Translation((bx, 0.0, SHAFT_Z)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
        )
    bmesh.ops.create_cube(
        bm_bh, size=1.0, matrix=Matrix.Translation((0.195, 0.0, 0.26)) @ Matrix.Diagonal((0.08, 0.08, 0.10, 1.0))
    )
    bmesh.ops.recalc_face_normals(bm_bh, faces=bm_bh.faces)
    bh_mesh = bpy.data.meshes.new("P101_BearingHousingMesh")
    bm_bh.to_mesh(bh_mesh)
    bm_bh.free()
    bh_obj = bpy.data.objects.new("P101_BEARING_HOUSING", bh_mesh)
    bh_obj.data.materials.append(mat_pump)
    link_obj(bh_obj, col)
    bh_obj.parent = parent
    set_smooth_with_bevel(bh_obj, bevel_width=0.003, segments=2)

    # Flexible Coupling (X=0.31..0.37) rotated with shaft_pivot
    bm_cp = bmesh.new()
    for cx in (0.318, 0.362):
        bmesh.ops.create_cone(
            bm_cp, cap_ends=True, cap_tris=False, segments=28,
            radius1=0.048, radius2=0.048, depth=0.032,
            matrix=Matrix.Translation((cx, 0.0, 0.0)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
        )
    bmesh.ops.recalc_face_normals(bm_cp, faces=bm_cp.faces)
    cp_mesh = bpy.data.meshes.new("P101_CouplingHubsMesh")
    bm_cp.to_mesh(cp_mesh)
    bm_cp.free()
    cp_obj = bpy.data.objects.new("P101_COUPLING", cp_mesh)
    cp_obj.data.materials.append(mat_steel)
    link_obj(cp_obj, col)
    cp_obj.parent = shaft_pivot

    # Elastomer Spider Insert
    bm_sp = bmesh.new()
    bmesh.ops.create_cone(
        bm_sp, cap_ends=True, cap_tris=False, segments=12,
        radius1=0.044, radius2=0.044, depth=0.016,
        matrix=Matrix.Translation((0.34, 0.0, 0.0)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
    )
    bmesh.ops.recalc_face_normals(bm_sp, faces=bm_sp.faces)
    sp_mesh = bpy.data.meshes.new("P101_CouplingSpiderMesh")
    bm_sp.to_mesh(sp_mesh)
    bm_sp.free()
    sp_obj = bpy.data.objects.new("P101_COUPLING_SPIDER", sp_mesh)
    sp_obj.data.materials.append(mat_rubber)
    link_obj(sp_obj, col)
    sp_obj.parent = shaft_pivot

    # Perforated Safety Coupling Guard (cutaway-hideable)
    bm_cg = bmesh.new()
    # U-channel arch hood over coupling (X: 0.29 to 0.39)
    arc_segs = 18
    r_g = 0.078
    for s in range(arc_segs):
        a0 = -0.15 * math.pi + (1.3 * math.pi * s) / arc_segs
        a1 = -0.15 * math.pi + (1.3 * math.pi * (s + 1)) / arc_segs
        if s % 3 == 1:
            # Leave real ventilation/inspection cutouts
            continue
        for x_sl in (0.29, 0.39):
            pass
        v0 = bm_cg.verts.new((0.29, r_g * math.cos(a0), SHAFT_Z + r_g * math.sin(a0)))
        v1 = bm_cg.verts.new((0.29, r_g * math.cos(a1), SHAFT_Z + r_g * math.sin(a1)))
        v2 = bm_cg.verts.new((0.39, r_g * math.cos(a1), SHAFT_Z + r_g * math.sin(a1)))
        v3 = bm_cg.verts.new((0.39, r_g * math.cos(a0), SHAFT_Z + r_g * math.sin(a0)))
        bm_cg.faces.new((v0, v1, v2, v3))
    # Side skirt feet down to baseplate
    for sy in (-0.078, 0.078):
        bmesh.ops.create_cube(
            bm_cg, size=1.0, matrix=Matrix.Translation((0.34, sy, 0.19)) @ Matrix.Diagonal((0.10, 0.008, 0.20, 1.0))
        )
    bmesh.ops.recalc_face_normals(bm_cg, faces=bm_cg.faces)
    cg_mesh = bpy.data.meshes.new("P101_CouplingGuardMesh")
    bm_cg.to_mesh(cg_mesh)
    bm_cg.free()
    cg_obj = bpy.data.objects.new("P101_COUPLING_GUARD", cg_mesh)
    cg_obj.data.materials.append(mat_steel)
    link_obj(cg_obj, col)
    cg_obj.parent = parent
    sol = cg_obj.modifiers.new("Solidify", type="SOLIDIFY")
    sol.thickness = 0.004


def build_electric_motor(col, parent, mat_motor, mat_steel, mat_brass, mat_dark, mat_plate):
    """Build detailed IEC foot-mounted induction motor with 24 longitudinal fins, terminal box, fan & grille."""
    # Main stator barrel + end shields + mounting feet
    bm_m = bmesh.new()
    bmesh.ops.create_cone(
        bm_m, cap_ends=True, cap_tris=False, segments=40,
        radius1=0.142, radius2=0.142, depth=0.30,
        matrix=Matrix.Translation((0.57, 0.0, SHAFT_Z)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
    )
    # Drive-end & non-drive-end shields
    bmesh.ops.create_cone(
        bm_m, cap_ends=True, cap_tris=False, segments=36,
        radius1=0.142, radius2=0.110, depth=0.045,
        matrix=Matrix.Translation((0.405, 0.0, SHAFT_Z)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
    )
    bmesh.ops.create_cone(
        bm_m, cap_ends=True, cap_tris=False, segments=36,
        radius1=0.115, radius2=0.142, depth=0.04,
        matrix=Matrix.Translation((0.725, 0.0, SHAFT_Z)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"),
    )
    # Motor cast mounting feet
    for mx in (0.48, 0.68):
        for my in (-0.11, 0.11):
            bmesh.ops.create_cube(
                bm_m, size=1.0, matrix=Matrix.Translation((mx, my, 0.185)) @ Matrix.Diagonal((0.08, 0.065, 0.07, 1.0))
            )
    # Forged top lifting eye lug
    bmesh.ops.create_cone(
        bm_m, cap_ends=True, cap_tris=False, segments=20,
        radius1=0.024, radius2=0.024, depth=0.016,
        matrix=Matrix.Translation((0.57, 0.0, SHAFT_Z + 0.165)) @ Matrix.Rotation(math.pi * 0.5, 4, "X"),
    )
    bmesh.ops.recalc_face_normals(bm_m, faces=bm_m.faces)
    m_mesh = bpy.data.meshes.new("P101_MotorHousingMesh")
    bm_m.to_mesh(m_mesh)
    bm_m.free()
    m_obj = bpy.data.objects.new("P101_MOTOR_HOUSING", m_mesh)
    m_obj.data.materials.append(mat_motor)
    link_obj(m_obj, col)
    m_obj.parent = parent
    set_smooth_with_bevel(m_obj, bevel_width=0.003, segments=2)

    # 24 Radial Longitudinal Cooling Fins around motor barrel
    bm_f = bmesh.new()
    fin_count = 28
    for i in range(fin_count):
        ang = (2.0 * math.pi * i) / fin_count
        # Skip bottom mounting foot zone & top terminal box zone
        if -0.68 * math.pi < ang < -0.32 * math.pi:
            continue
        if 0.35 * math.pi < ang < 0.65 * math.pi:
            continue
        # Check deg in [0, 2pi]
        deg = math.degrees(ang) % 360.0
        if 235.0 < deg < 305.0 or 72.0 < deg < 108.0:
            continue
        r_fin = 0.151
        fy = r_fin * math.cos(ang)
        fz = SHAFT_Z + r_fin * math.sin(ang)
        mat_fin = (
            Matrix.Translation((0.57, fy, fz))
            @ Matrix.Rotation(ang, 4, "X")
            @ Matrix.Diagonal((0.285, 0.022, 0.0055, 1.0))
        )
        bmesh.ops.create_cube(bm_f, size=1.0, matrix=mat_fin)
    bmesh.ops.recalc_face_normals(bm_f, faces=bm_f.faces)
    f_mesh = bpy.data.meshes.new("P101_MotorFinsMesh")
    bm_f.to_mesh(f_mesh)
    bm_f.free()
    f_obj = bpy.data.objects.new("P101_MOTOR_FINS", f_mesh)
    f_obj.data.materials.append(mat_motor)
    link_obj(f_obj, col)
    f_obj.parent = parent

    # Electrical Terminal Box + Cable Gland (top-front of motor barrel)
    bm_tb = bmesh.new()
    bmesh.ops.create_cube(
        bm_tb, size=1.0, matrix=Matrix.Translation((0.52, -0.09, SHAFT_Z + 0.155)) @ Matrix.Diagonal((0.11, 0.10, 0.075, 1.0))
    )
    bmesh.ops.create_cube(
        bm_tb, size=1.0, matrix=Matrix.Translation((0.52, -0.09, SHAFT_Z + 0.197)) @ Matrix.Diagonal((0.118, 0.108, 0.012, 1.0))
    )
    bmesh.ops.recalc_face_normals(bm_tb, faces=bm_tb.faces)
    tb_mesh = bpy.data.meshes.new("P101_TerminalBoxMesh")
    bm_tb.to_mesh(tb_mesh)
    bm_tb.free()
    tb_obj = bpy.data.objects.new("P101_TERMINAL_BOX", tb_mesh)
    tb_obj.data.materials.append(mat_motor)
    link_obj(tb_obj, col)
    tb_obj.parent = parent
    set_smooth_with_bevel(tb_obj, bevel_width=0.002, segments=2)

    # Brass Cable Gland on terminal box
    bm_gl = bmesh.new()
    bmesh.ops.create_cone(
        bm_gl, cap_ends=True, cap_tris=False, segments=6,
        radius1=0.016, radius2=0.016, depth=0.028,
        matrix=Matrix.Translation((0.52, -0.152, SHAFT_Z + 0.155)) @ Matrix.Rotation(math.pi * 0.5, 4, "X"),
    )
    bmesh.ops.recalc_face_normals(bm_gl, faces=bm_gl.faces)
    gl_mesh = bpy.data.meshes.new("P101_CableGlandMesh")
    bm_gl.to_mesh(gl_mesh)
    bm_gl.free()
    gl_obj = bpy.data.objects.new("P101_CABLE_GLAND", gl_mesh)
    gl_obj.data.materials.append(mat_brass)
    link_obj(gl_obj, col)
    gl_obj.parent = tb_obj

    # 7-Blade Rear Cooling Fan (rotatable pivot at X=0.755, Z=SHAFT_Z)
    fan_pivot = make_empty("P101_MOTOR_FAN", (0.755, 0.0, SHAFT_Z), parent=parent, collection=col)
    bm_fan = bmesh.new()
    bmesh.ops.create_cone(
        bm_fan, cap_ends=True, cap_tris=False, segments=24,
        radius1=0.030, radius2=0.030, depth=0.035,
        matrix=Matrix.Rotation(math.pi * 0.5, 4, "Y"),
    )
    for b in range(7):
        ang = (2.0 * math.pi * b) / 7
        m_bl = (
            Matrix.Rotation(ang, 4, "X")
            @ Matrix.Translation((0.0, 0.072, 0.0))
            @ Matrix.Rotation(0.45, 4, "Y")
            @ Matrix.Diagonal((0.028, 0.088, 0.005, 1.0))
        )
        bmesh.ops.create_cube(bm_fan, size=1.0, matrix=m_bl)
    bmesh.ops.recalc_face_normals(bm_fan, faces=bm_fan.faces)
    fan_mesh = bpy.data.meshes.new("P101_FanMesh")
    bm_fan.to_mesh(fan_mesh)
    bm_fan.free()
    fan_obj = bpy.data.objects.new("P101_MOTOR_FAN_BLADES", fan_mesh)
    fan_obj.data.materials.append(mat_steel)
    link_obj(fan_obj, col)
    fan_obj.parent = fan_pivot

    # Rear Slotted Fan Guard Cowl (X=0.73 to 0.81, cutaway-hideable)
    bm_fg = bmesh.new()
    # Cylindrical outer shroud ring (open hollow sleeve)
    segs = 36
    r_c = 0.144
    for s in range(segs):
        a0 = (2.0 * math.pi * s) / segs
        a1 = (2.0 * math.pi * (s + 1)) / segs
        v0 = bm_fg.verts.new((0.72, r_c * math.cos(a0), SHAFT_Z + r_c * math.sin(a0)))
        v1 = bm_fg.verts.new((0.72, r_c * math.cos(a1), SHAFT_Z + r_c * math.sin(a1)))
        v2 = bm_fg.verts.new((0.805, r_c * math.cos(a1), SHAFT_Z + r_c * math.sin(a1)))
        v3 = bm_fg.verts.new((0.805, r_c * math.cos(a0), SHAFT_Z + r_c * math.sin(a0)))
        bm_fg.faces.new((v0, v1, v2, v3))
    # Rear concentric ventilation grille rings (clean continuous extruded annuli — no overlapping segments)
    ring_segs = 40
    for rg in (0.030, 0.066, 0.102, 0.136):
        ri = rg - 0.0028
        ro = rg + 0.0028
        x0, x1 = 0.804, 0.810
        for s in range(ring_segs):
            a0 = (2.0 * math.pi * s) / ring_segs
            a1 = (2.0 * math.pi * (s + 1)) / ring_segs
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            f0 = bm_fg.verts.new((x1, ri * c0, SHAFT_Z + ri * s0))
            f1 = bm_fg.verts.new((x1, ro * c0, SHAFT_Z + ro * s0))
            f2 = bm_fg.verts.new((x1, ro * c1, SHAFT_Z + ro * s1))
            f3 = bm_fg.verts.new((x1, ri * c1, SHAFT_Z + ri * s1))
            b0 = bm_fg.verts.new((x0, ri * c0, SHAFT_Z + ri * s0))
            b1 = bm_fg.verts.new((x0, ro * c0, SHAFT_Z + ro * s0))
            b2 = bm_fg.verts.new((x0, ro * c1, SHAFT_Z + ro * s1))
            b3 = bm_fg.verts.new((x0, ri * c1, SHAFT_Z + ri * s1))
            bm_fg.faces.new((f0, f1, f2, f3))
            bm_fg.faces.new((b3, b2, b1, b0))
            bm_fg.faces.new((f0, f3, b3, b0))
            bm_fg.faces.new((f1, b1, b2, f2))
    # Rear spoke bars (offset slightly inward so they merge cleanly behind front ring faces)
    for sp in range(6):
        ang = (2.0 * math.pi * sp) / 6
        bmesh.ops.create_cube(
            bm_fg, size=1.0,
            matrix=Matrix.Translation((0.8065, 0.072 * math.cos(ang), SHAFT_Z + 0.072 * math.sin(ang)))
            @ Matrix.Rotation(ang, 4, "X")
            @ Matrix.Diagonal((0.004, 0.132, 0.006, 1.0)),
        )
    bmesh.ops.recalc_face_normals(bm_fg, faces=bm_fg.faces)
    fg_mesh = bpy.data.meshes.new("P101_FanGuardMesh")
    bm_fg.to_mesh(fg_mesh)
    bm_fg.free()
    fg_obj = bpy.data.objects.new("P101_FAN_GUARD", fg_mesh)
    fg_obj.data.materials.append(mat_dark)
    link_obj(fg_obj, col)
    fg_obj.parent = parent
    sol = fg_obj.modifiers.new("Solidify", type="SOLIDIFY")
    sol.thickness = 0.003

    # Equipment Identification Nameplate on Prominent Front Pedestal Bracket
    bm_np_bk = bmesh.new()
    bmesh.ops.create_cube(
        bm_np_bk,
        size=1.0,
        matrix=Matrix.Translation((0.18, -0.155, 0.18)) @ Matrix.Diagonal((0.152, 0.022, 0.082, 1.0)),
    )
    bmesh.ops.recalc_face_normals(bm_np_bk, faces=bm_np_bk.faces)
    bk_mesh = bpy.data.meshes.new("P101_NameplateBracketMesh")
    bm_np_bk.to_mesh(bk_mesh)
    bm_np_bk.free()
    bk_obj = bpy.data.objects.new("P101_NAMEPLATE_BRACKET", bk_mesh)
    bk_obj.data.materials.append(mat_dark)
    link_obj(bk_obj, col)
    bk_obj.parent = parent
    set_smooth_with_bevel(bk_obj, bevel_width=0.002, segments=2)

    bm_np = bmesh.new()
    # Flat quad facing -Y (front in Blender -> +Z in glTF) with clean UVs
    w_p, h_p = 0.142, 0.072
    v0 = bm_np.verts.new((0.109, -0.167, 0.144))
    v1 = bm_np.verts.new((0.109 + w_p, -0.167, 0.144))
    v2 = bm_np.verts.new((0.109 + w_p, -0.167, 0.144 + h_p))
    v3 = bm_np.verts.new((0.109, -0.167, 0.144 + h_p))
    face = bm_np.faces.new((v0, v1, v2, v3))
    uv_layer = bm_np.loops.layers.uv.new("UVMap")
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm_np, faces=bm_np.faces)
    np_mesh = bpy.data.meshes.new("P101_NameplateMesh")
    bm_np.to_mesh(np_mesh)
    bm_np.free()
    np_obj = bpy.data.objects.new("P101_NAMEPLATE", np_mesh)
    np_obj.data.materials.append(mat_plate)
    link_obj(np_obj, col)
    np_obj.parent = parent


def build_p101_pump() -> bpy.types.Object:
    clear_scene()
    col = ensure_collection("P101_CENTRIFUGAL_PUMP")
    root = make_empty("P101_ROOT", (0.0, 0.0, 0.0), collection=col, part_id="inlet-baffle")

    mat_pump = make_pbr_material("P101_PetrolBlueCast", (0.09, 0.30, 0.38, 1.0), 0.25, 0.42, 0.08)
    mat_motor = make_pbr_material("P101_MotorGraphiteEnamel", (0.14, 0.20, 0.25, 1.0), 0.30, 0.38, 0.06)
    mat_skid = make_pbr_material("P101_SkidSteel", (0.15, 0.18, 0.21, 1.0), 0.55, 0.48, 0.05)
    mat_steel = make_pbr_material("P101_SatinStainless", (0.74, 0.78, 0.81, 1.0), 0.92, 0.22, 0.03)
    mat_bronze = make_pbr_material("P101_ImpellerBronze", (0.72, 0.53, 0.22, 1.0), 0.90, 0.26, 0.03)
    mat_fastener = make_pbr_material("P101_ZincFasteners", (0.68, 0.70, 0.73, 1.0), 0.88, 0.30)
    mat_gasket = make_pbr_material("P101_NitrileGasket", (0.05, 0.06, 0.07, 1.0), 0.0, 0.85)
    mat_plate = make_nameplate_material("P101_NameplateMat", "P-101", "CENTRIFUGAL FEED PUMP")

    build_baseplate(col, root, mat_skid, mat_steel, mat_fastener)
    build_pump_casing(col, root, mat_pump, mat_steel, mat_gasket, mat_fastener)
    build_impeller_and_shaft(col, root, mat_bronze, mat_steel, mat_pump, mat_gasket)
    build_electric_motor(col, root, mat_motor, mat_steel, mat_bronze, mat_skid, mat_plate)

    # Apply bevel/solidify/weighted-normal modifiers cleanly before export
    for obj in list(bpy.data.objects):
        if obj.type == "MESH":
            apply_modifiers(obj)

    return root


def main() -> int:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Build P-101 Blender & GLB model")
    parser.add_argument("--blend-out", default="assets-source/equipment/P101-centrifugal-pump.blend")
    parser.add_argument("--glb-out", default="public/assets/models/P101-centrifugal-pump.glb")
    parser.add_argument("--render-dir", default="")
    args = parser.parse_args(argv)

    build_p101_pump()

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
        # Render Hero, Side, Rear, and Cutaway Impeller/Coupling inspections
        render_studio_shots(
            args.render_dir,
            "P101",
            (0.28, 0.0, 0.30),
            [
                ("hero", (-0.65, -1.25, 0.82), 55.0),
                ("side", (0.28, -1.55, 0.34), 60.0),
                ("rear", (1.45, -0.85, 0.65), 55.0),
            ],
            samples=18,
        )
        # Cutaway inspection render: hide front volute half, coupling guard, and fan guard
        for name in ("P101_VOLUTE_FRONT", "P101_COUPLING_GUARD", "P101_FAN_GUARD"):
            obj = bpy.data.objects.get(name)
            if obj:
                obj.hide_render = True
        render_studio_shots(
            args.render_dir,
            "P101_cutaway",
            (0.12, 0.0, 0.34),
            [
                ("impeller", (-0.25, -0.88, 0.50), 65.0),
                ("coupling", (0.30, -0.65, 0.45), 75.0),
            ],
            samples=18,
        )

    # Print verified stats
    meshes = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.startswith("_")]
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
    print(f"P101_STATS meshes={len(meshes)} tris={tris} materials={len(bpy.data.materials)} glb_bytes={os.path.getsize(os.path.abspath(args.glb_out))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
