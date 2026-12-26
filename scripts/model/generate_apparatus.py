"""
SettleLab — Reproducible Blender Python (bpy) Apparatus Generator

This script defines the canonical named component hierarchy, coordinate frame
(1 unit = 1 metre, X = flow direction, Y = vertical, Z = width in glTF),
materials, and export pipeline for `public/assets/models/settlelab-apparatus.glb`.

Usage (when Blender 4.x+ is installed):
    blender --background --python scripts/model/generate_apparatus.py -- \
        --length 4.0 --width 2.0 --depth 1.5 \
        --blend-out assets-source/settlelab-apparatus.blend \
        --glb-out public/assets/models/settlelab-apparatus.glb
"""

from __future__ import annotations

import argparse
import math
import sys

try:
    import bpy  # type: ignore
except ImportError:
    bpy = None


COMPONENT_HIERARCHY = {
    "FEED_RESERVOIR": "Slurry feed reservoir tank and suction collar",
    "FEED_PIPE": "Suction, riser, elbow, and bolted flange feed piping",
    "FEED_VALVE_BODY": "Feed gate valve housing",
    "FEED_VALVE_HANDLE": "Rotating feed gate valve handwheel (pivot at stem center)",
    "INLET_BAFFLE": "Perforated inlet distribution baffle (maps to inlet-baffle)",
    "TANK_FRONT_PANEL": "Transparent front acrylic inspection panel",
    "TANK_SIDE_PANEL": "Transparent rear and end acrylic panels",
    "SETTLING_ZONE": "Rectangular settling zone volume (maps to settling-zone)",
    "WATER_SURFACE": "Calm free liquid surface plane",
    "EFFLUENT_WEIR": "Sharp-crested overflow weir plate (maps to outlet-weir)",
    "EFFLUENT_CHANNEL": "Clarified liquid collection launder and outlet pipe",
    "SLUDGE_HOPPER": "Sloped pyramidal sludge collection hopper (maps to sludge-hopper)",
    "SLUDGE_VALVE_BODY": "Underflow discharge valve body (maps to sludge-discharge)",
    "SLUDGE_VALVE_HANDLE": "Rotating sludge discharge valve lever",
    "FLOW_DISPLAY": "Digital flow rate indicator nameplate",
    "START_CONTROL": "Green start pushbutton assembly",
    "STOP_CONTROL": "Red stop pushbutton assembly",
}


def build_blender_scene(length_m: float, width_m: float, depth_m: float) -> None:
    if bpy is None:
        raise RuntimeError(
            "Blender 'bpy' module is not available in standard Python. "
            "Run this script inside Blender: blender --background --python scripts/model/generate_apparatus.py"
        )

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    root = bpy.data.objects.new("SettleLab_Apparatus", None)
    scene.collection.objects.link(root)

    def make_material(name: str, rgba: tuple[float, float, float, float], metallic: float, roughness: float):
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = rgba
            bsdf.inputs["Metallic"].default_value = metallic
            bsdf.inputs["Roughness"].default_value = roughness
        return mat

    mat_steel = make_material("StainlessSteel", (0.54, 0.60, 0.65, 1.0), 0.88, 0.24)
    mat_acrylic = make_material("ClearAcrylic", (0.78, 0.90, 0.95, 0.22), 0.0, 0.08)
    mat_water = make_material("SettlingWater", (0.16, 0.46, 0.55, 0.55), 0.0, 0.12)
    mat_sediment = make_material("MineralSediment", (0.64, 0.51, 0.30, 1.0), 0.05, 0.82)
    mat_valve = make_material("IndustrialRedValve", (0.78, 0.15, 0.14, 1.0), 0.25, 0.35)

    floor_z = 1.40

    def add_box(name: str, loc: tuple[float, float, float], scale: tuple[float, float, float], mat, part_id: str | None = None):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
        obj = bpy.context.active_object
        obj.name = name
        obj.scale = scale
        obj.parent = root
        obj.data.materials.append(mat)
        if part_id:
            obj["settlelab_part_id"] = part_id
        return obj

    # Note: Blender Z is up; glTF exporter maps Blender (X, Y, Z) -> glTF (X, Z, -Y)
    add_box("SETTLING_ZONE", (0.0, 0.0, floor_z + depth_m * 0.5), (length_m, width_m, depth_m), mat_water, "settling-zone")
    add_box("TANK_FRONT_PANEL", (0.0, -width_m * 0.5 - 0.015, floor_z + depth_m * 0.5), (length_m, 0.03, depth_m), mat_acrylic)
    add_box("TANK_SIDE_PANEL", (0.0, width_m * 0.5 + 0.015, floor_z + depth_m * 0.5), (length_m, 0.03, depth_m), mat_acrylic)
    add_box("INLET_BAFFLE", (-length_m * 0.5 + 0.22, 0.0, floor_z + depth_m * 0.5), (0.025, width_m - 0.06, depth_m * 0.78), mat_steel, "inlet-baffle")
    add_box("EFFLUENT_WEIR", (length_m * 0.5 - 0.06, 0.0, floor_z + depth_m * 0.5), (0.02, width_m - 0.04, depth_m), mat_steel, "outlet-weir")
    add_box("EFFLUENT_CHANNEL", (length_m * 0.5 + 0.18, 0.0, floor_z + depth_m * 0.72), (0.32, width_m, 0.36), mat_steel, "outlet-weir")
    add_box("SLUDGE_HOPPER", (0.0, 0.0, floor_z - 0.38), (length_m * 0.65, width_m * 0.65, 0.72), mat_sediment, "sludge-hopper")
    add_box("SLUDGE_VALVE_BODY", (0.0, 0.0, floor_z - 0.85), (0.14, 0.14, 0.16), mat_steel, "sludge-discharge")
    add_box("SLUDGE_VALVE_HANDLE", (0.08, 0.0, floor_z - 0.85), (0.22, 0.03, 0.03), mat_valve, "sludge-discharge")

    bpy.ops.mesh.primitive_cylinder_add(radius=0.35, depth=1.1, location=(-length_m * 0.5 - 1.0, 0.0, 0.65))
    res_obj = bpy.context.active_object
    res_obj.name = "FEED_RESERVOIR"
    res_obj.parent = root
    res_obj.data.materials.append(mat_steel)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.14, minor_radius=0.022, location=(-length_m * 0.5 - 0.35, 0.0, floor_z + depth_m * 0.65), rotation=(math.pi / 2, 0.0, 0.0))
    wheel = bpy.context.active_object
    wheel.name = "FEED_VALVE_HANDLE"
    wheel.parent = root
    wheel.data.materials.append(mat_valve)


def main() -> int:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Generate SettleLab Blender apparatus and glTF model")
    parser.add_argument("--length", type=float, default=4.0)
    parser.add_argument("--width", type=float, default=2.0)
    parser.add_argument("--depth", type=float, default=1.5)
    parser.add_argument("--blend-out", default="assets-source/settlelab-apparatus.blend")
    parser.add_argument("--glb-out", default="public/assets/models/settlelab-apparatus.glb")
    args = parser.parse_args(argv)

    if bpy is None:
        print("Blender bpy runtime not detected; procedural Three.js apparatus remains active.")
        return 0

    build_blender_scene(args.length, args.width, args.depth)
    bpy.ops.wm.save_as_mainfile(filepath=args.blend_out)
    bpy.ops.export_scene.gltf(
        filepath=args.glb_out,
        export_format="GLB",
        export_extras=True,
        export_yup=True,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
