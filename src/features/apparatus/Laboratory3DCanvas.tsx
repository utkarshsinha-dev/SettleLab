import { Component, Suspense, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import {
  SedimentationTank3D,
  type SedimentationTank3DProps,
} from '@/features/apparatus/SedimentationTank3D'
import { SedimentationTankGraphic } from '@/features/apparatus/SedimentationTankGraphic'

interface ErrorBoundaryState {
  hasError: boolean
}

class WebGLFallbackBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

export function Laboratory3DCanvas(props: SedimentationTank3DProps) {
  const schematicFallback = (
    <div style={{ width: '100%', height: '100%', padding: '16px' }}>
      <SedimentationTankGraphic
        mode="schematic"
        selectedComponent={props.selectedComponent}
        onSelectComponent={props.onSelectComponent}
        dimensions={{
          lengthM: props.config.geometry.lengthM,
          widthM: props.config.geometry.widthM,
          depthM: props.config.geometry.depthM,
          flowRateM3H: props.config.operating.feedFlowRateM3H,
        }}
        theme="dark"
      />
    </div>
  )

  return (
    <WebGLFallbackBoundary fallback={schematicFallback}>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 42, near: 0.1, far: 100, position: [-5.2, 4.1, 6.2] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <Suspense fallback={null}>
          <SedimentationTank3D {...props} />
        </Suspense>
      </Canvas>
    </WebGLFallbackBoundary>
  )
}
