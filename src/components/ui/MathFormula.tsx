import { useMemo } from 'react'
import katex from 'katex'

interface MathFormulaProps {
  tex: string
  displayMode?: boolean
  className?: string
}

export function MathFormula({ tex, displayMode = false, className }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: false,
      })
    } catch {
      return tex
    }
  }, [tex, displayMode])

  if (displayMode) {
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: html }}
        role="math"
        aria-label={tex}
      />
    )
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
      role="math"
      aria-label={tex}
    />
  )
}
