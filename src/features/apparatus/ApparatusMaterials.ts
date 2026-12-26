import * as THREE from 'three'

/**
 * Generates an equirectangular studio reflection map on an offscreen canvas
 * so metallic stainless steel, brass fittings, and acrylic panels exhibit crisp
 * physical specular highlights without external HDRI downloads.
 */
export function createStudioEnvironmentTexture(
  renderer: THREE.WebGLRenderer,
): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0.0, '#eef4f7')
  grad.addColorStop(0.24, '#8b9eab')
  grad.addColorStop(0.36, '#dce8ee')
  grad.addColorStop(0.49, '#394650')
  grad.addColorStop(0.53, '#7b8a95')
  grad.addColorStop(0.74, '#4d5760')
  grad.addColorStop(1.0, '#2a3037')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 512)

  // Overhead studio softbox panels for realistic steel sheen
  const panels = [90, 340, 620, 860]
  panels.forEach((x, idx) => {
    ctx.fillStyle = '#1b242c'
    ctx.fillRect(x, 56, 98, 175)
    ctx.fillStyle = '#f8fcff'
    ctx.fillRect(x + 8, 62, idx % 2 === 0 ? 74 : 52, 154)
  })

  const equirect = new THREE.CanvasTexture(canvas)
  equirect.mapping = THREE.EquirectangularReflectionMapping
  equirect.colorSpace = THREE.SRGBColorSpace

  const pmrem = new THREE.PMREMGenerator(renderer)
  const envRT = pmrem.fromEquirectangular(equirect)
  equirect.dispose()
  pmrem.dispose()
  return envRT.texture
}

export function createFloorGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#2b323a'
  ctx.fillRect(0, 0, 512, 512)

  // Subtle concrete tile / lab floor expansion seams
  ctx.strokeStyle = 'rgba(137, 153, 165, 0.14)'
  ctx.lineWidth = 2
  ctx.strokeRect(1, 1, 510, 510)

  ctx.strokeStyle = 'rgba(137, 153, 165, 0.06)'
  ctx.lineWidth = 1
  for (let i = 1; i < 4; i++) {
    const p = i * 128
    ctx.beginPath()
    ctx.moveTo(p, 0)
    ctx.lineTo(p, 512)
    ctx.moveTo(0, p)
    ctx.lineTo(512, p)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(16, 16)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export interface ApparatusMaterials {
  steel: THREE.MeshStandardMaterial
  darkSteel: THREE.MeshStandardMaterial
  brass: THREE.MeshStandardMaterial
  acrylic: THREE.MeshPhysicalMaterial
  xrayShell: THREE.MeshStandardMaterial
  gasket: THREE.MeshStandardMaterial
  water: THREE.MeshPhysicalMaterial
  waterHighlighted: THREE.MeshPhysicalMaterial
  waterStream: THREE.MeshStandardMaterial
  sediment: THREE.MeshStandardMaterial
  valveRed: THREE.MeshStandardMaterial
  valveBlue: THREE.MeshStandardMaterial
  consoleBody: THREE.MeshStandardMaterial
  highlightTint: THREE.MeshStandardMaterial
  dispose: () => void
}

export function createApparatusMaterials(): ApparatusMaterials {
  const steel = new THREE.MeshStandardMaterial({
    color: 0x9aa8b3,
    metalness: 0.88,
    roughness: 0.24,
    envMapIntensity: 1.15,
  })
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x3b454f,
    metalness: 0.72,
    roughness: 0.42,
    envMapIntensity: 0.9,
  })
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb98d3d,
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.1,
  })
  const acrylic = new THREE.MeshPhysicalMaterial({
    color: 0xbfe3ee,
    metalness: 0.0,
    roughness: 0.08,
    transparent: true,
    opacity: 0.16,
    reflectivity: 0.85,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const xrayShell = new THREE.MeshStandardMaterial({
    color: 0x9ab5c2,
    metalness: 0.2,
    roughness: 0.3,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const gasket = new THREE.MeshStandardMaterial({
    color: 0x191e24,
    metalness: 0.05,
    roughness: 0.82,
  })
  const water = new THREE.MeshPhysicalMaterial({
    color: 0x28758b,
    metalness: 0.04,
    roughness: 0.14,
    transparent: true,
    opacity: 0.32,
    clearcoat: 0.7,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const waterHighlighted = new THREE.MeshPhysicalMaterial({
    color: 0x3b9ab0,
    metalness: 0.04,
    roughness: 0.14,
    transparent: true,
    opacity: 0.44,
    clearcoat: 0.7,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const waterStream = new THREE.MeshStandardMaterial({
    color: 0x3894ad,
    metalness: 0.05,
    roughness: 0.18,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  })
  const sediment = new THREE.MeshStandardMaterial({
    color: 0xa3824d,
    metalness: 0.04,
    roughness: 0.85,
  })
  const valveRed = new THREE.MeshStandardMaterial({
    color: 0xc22b27,
    metalness: 0.25,
    roughness: 0.36,
  })
  const valveBlue = new THREE.MeshStandardMaterial({
    color: 0x1c658c,
    metalness: 0.3,
    roughness: 0.34,
  })
  const consoleBody = new THREE.MeshStandardMaterial({
    color: 0x1e252c,
    metalness: 0.35,
    roughness: 0.45,
  })
  const highlightTint = new THREE.MeshStandardMaterial({
    color: 0x4fa6b5,
    emissive: 0x1d5f6b,
    emissiveIntensity: 0.45,
    metalness: 0.4,
    roughness: 0.3,
  })

  return {
    steel,
    darkSteel,
    brass,
    acrylic,
    xrayShell,
    gasket,
    water,
    waterHighlighted,
    waterStream,
    sediment,
    valveRed,
    valveBlue,
    consoleBody,
    highlightTint,
    dispose: () => {
      steel.dispose()
      darkSteel.dispose()
      brass.dispose()
      acrylic.dispose()
      xrayShell.dispose()
      gasket.dispose()
      water.dispose()
      waterHighlighted.dispose()
      waterStream.dispose()
      sediment.dispose()
      valveRed.dispose()
      valveBlue.dispose()
      consoleBody.dispose()
      highlightTint.dispose()
    },
  }
}
