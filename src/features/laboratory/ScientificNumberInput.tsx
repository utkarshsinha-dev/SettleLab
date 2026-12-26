import { useEffect, useId, useState } from 'react'
import type { FieldValidationIssue } from '@/types/simulation'
import styles from './LaboratoryPanels.module.css'

interface ScientificNumberInputProps {
  label: string
  symbol?: string
  unit: string
  value: number
  step?: number
  min?: number
  max?: number
  disabled?: boolean
  description: string
  issue?: FieldValidationIssue
  onChange: (value: number) => void
}

export function ScientificNumberInput({
  label,
  symbol,
  unit,
  value,
  step = 0.1,
  min,
  max,
  disabled = false,
  description,
  issue,
  onChange,
}: ScientificNumberInputProps) {
  const inputId = useId()
  const descId = useId()
  const issueId = useId()
  const [textValue, setTextValue] = useState<string>(String(value))
  const [isFocused, setIsFocused] = useState(false)

  useEffect(() => {
    if (!isFocused) {
      setTextValue(String(value))
    }
  }, [value, isFocused])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    setTextValue(raw)
    if (raw.trim() === '') {
      onChange(Number.NaN)
      return
    }
    const parsed = Number(raw)
    if (!Number.isNaN(parsed)) {
      onChange(parsed)
    }
  }

  const handleBlur = () => {
    setIsFocused(false)
    if (Number.isFinite(value)) {
      setTextValue(String(value))
    }
  }

  const hasError = issue?.severity === 'error'
  const hasWarning = issue?.severity === 'warning'

  return (
    <div className={styles.fieldRow}>
      <div className={styles.fieldHeader}>
        <label htmlFor={inputId} className={styles.fieldLabel}>
          <span>{label}</span>
          {symbol && <span className={styles.fieldSymbol}>{symbol}</span>}
        </label>
        <span className={styles.fieldHintIcon} title={description}>
          ?
        </span>
      </div>

      <div
        className={`${styles.inputGroup} ${hasError ? styles.inputGroupError : ''} ${
          hasWarning ? styles.inputGroupWarn : ''
        } ${disabled ? styles.inputGroupDisabled : ''}`}
      >
        <input
          id={inputId}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          disabled={disabled}
          value={textValue}
          onChange={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          aria-invalid={hasError}
          aria-describedby={issue ? `${descId} ${issueId}` : descId}
          className={styles.numberInput}
        />
        <span className={styles.unitTag}>{unit}</span>
      </div>

      <p id={descId} className={styles.fieldDescription}>
        {description}
      </p>

      {issue && (
        <p
          id={issueId}
          role={hasError ? 'alert' : 'status'}
          className={hasError ? styles.issueError : styles.issueWarn}
        >
          {issue.message}
        </p>
      )}
    </div>
  )
}
