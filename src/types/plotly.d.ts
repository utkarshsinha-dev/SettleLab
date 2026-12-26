declare module 'plotly.js-basic-dist-min/plotly-basic.min.js?url' {
  const url: string
  export default url
}

export interface PlotlyTrace {
  x: Array<number | string>
  y: Array<number | null>
  type?: 'scatter' | 'bar'
  mode?: 'lines' | 'markers' | 'lines+markers'
  name?: string
  line?: Record<string, unknown>
  marker?: Record<string, unknown>
  connectgaps?: boolean
}

export interface PlotlyGlobal {
  react: (
    root: HTMLElement,
    data: PlotlyTrace[],
    layout?: Record<string, unknown>,
    config?: Record<string, unknown>,
  ) => Promise<HTMLElement>
  purge: (root: HTMLElement) => void
}

declare global {
  interface Window {
    Plotly?: PlotlyGlobal
  }
}
