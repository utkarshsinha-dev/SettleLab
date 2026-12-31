export const PUMP_MODEL_URL = '/assets/models/P101-centrifugal-pump.glb'
export const VALVE_MODEL_URL = '/assets/models/V101-feed-gate-valve.glb'

/** Exact anchor coordinates exported in Blender metres (glTF Y-up). */
export const PUMP_ANCHORS = {
  suction: [-0.166, 0.34, 0.0] as const,
  discharge: [0.0, 0.626, 0.095] as const,
}

/** Exact anchor coordinates exported in Blender metres (glTF Y-up). */
export const VALVE_ANCHORS = {
  inlet: [-0.136, 0.0, 0.0] as const,
  outlet: [0.136, 0.0, 0.0] as const,
}

/** Max rising stem travel in metres matching V101 Blender geometry (0.0 closed -> +0.104 open). */
export const VALVE_MAX_STROKE_M = 0.104
