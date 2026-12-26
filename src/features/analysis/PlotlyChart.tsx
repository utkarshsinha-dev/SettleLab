import { useEffect, useRef } from 'react'
import plotlyUrl from 'plotly.js-basic-dist-min/plotly-basic.min.js?url'
import type { PlotlyGlobal, PlotlyTrace } from '@/types/plotly'

let plotlyPromise: Promise<PlotlyGlobal> | null = null

function loadPlotly(): Promise<PlotlyGlobal> {
  if (typeof window !== 'undefined' && window.Plotly) {
    return Promise.resolve(window.Plotly)
  }
  if (plotlyPromise) return plotlyPromise

  plotlyPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = plotlyUrl
    script.async = true
    script.onload = () => {
      if (window.Plotly) {
        resolve(window.Plotly)
      } else {
        reject(new Error('Plotly script loaded without registering window.Plotly'))
      }
    }
    script.onerror = () => reject(new Error('Failed to load local Plotly bundle'))
    document.head.appendChild(script)
  })
  return plotlyPromise
}

interface PlotlyChartProps {
  traces: PlotlyTrace[]
  xTitle: string
  yTitle: string
  yRange?: [number, number]
  height?: number
  ariaLabel: string
}

export function PlotlyChart({
  traces,
  xTitle,
  yTitle,
  yRange,
  height = 240,
  ariaLabel,
}: PlotlyChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    const el = containerRef.current
    if (!el) return

    let loadedPlotly: PlotlyGlobal | null = null

    void loadPlotly().then((Plotly) => {
      if (!active || !containerRef.current) return
      loadedPlotly = Plotly
      const layout: Record<string, unknown> = {
        margin: { l: 58, r: 18, t: 18, b: 44 },
        paper_bgcolor: '#FFFFFF',
        plot_bgcolor: '#F8FAF9',
        font: {
          family: 'IBM Plex Sans, sans-serif',
          size: 11,
          color: '#17242A',
        },
        xaxis: {
          title: { text: xTitle, font: { size: 11 } },
          gridcolor: '#E1E7E4',
          zerolinecolor: '#C7D1CD',
        },
        yaxis: {
          title: { text: yTitle, font: { size: 11 } },
          gridcolor: '#E1E7E4',
          zerolinecolor: '#C7D1CD',
          ...(yRange ? { range: yRange } : {}),
        },
        legend: {
          orientation: 'h',
          y: 1.15,
          x: 0,
          font: { size: 10 },
        },
      }
      void Plotly.react(containerRef.current, traces, layout, {
        responsive: true,
        displaylogo: false,
        modeBarButtonsToRemove: ['lasso2d', 'select2d'],
      })
    })

    return () => {
      active = false
      if (loadedPlotly && el) {
        loadedPlotly.purge(el)
      }
    }
  }, [traces, xTitle, yTitle, yRange])

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      style={{ width: '100%', height: `${height}px` }}
    />
  )
}
