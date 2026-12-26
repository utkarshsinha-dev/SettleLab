import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ExperimentProvider } from '@/features/experiments/ExperimentContext'
import { HomePage } from '@/pages/HomePage'

const LaboratoryPage = lazy(() =>
  import('@/pages/LaboratoryPage').then((m) => ({ default: m.LaboratoryPage })),
)

const TheoryPage = lazy(() =>
  import('@/pages/TheoryPage').then((m) => ({ default: m.TheoryPage })),
)
const ProcedurePage = lazy(() =>
  import('@/pages/ProcedurePage').then((m) => ({ default: m.ProcedurePage })),
)
const AnalysisPage = lazy(() =>
  import('@/pages/AnalysisPage').then((m) => ({ default: m.AnalysisPage })),
)
const RunsPage = lazy(() =>
  import('@/pages/RunsPage').then((m) => ({ default: m.RunsPage })),
)
const AboutPage = lazy(() =>
  import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })),
)

function RouteLoadingFallback() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.85rem',
        color: 'var(--pub-text-secondary)',
      }}
    >
      Loading SettleLab module...
    </div>
  )
}

export function App() {
  return (
    <ExperimentProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/laboratory" element={<LaboratoryPage />} />
            <Route path="/theory" element={<TheoryPage />} />
            <Route path="/procedure" element={<ProcedurePage />} />
            <Route path="/analysis" element={<AnalysisPage />} />
            <Route path="/runs" element={<RunsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ExperimentProvider>
  )
}

export default App
