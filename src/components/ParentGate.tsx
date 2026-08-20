import { useEffect, useState } from 'react'
import styles from './ParentGate.module.css'

interface ParentGateProps {
  hasPin: boolean
  expectedPin: string | null
  onUnlock: () => void
  onSetPin: (pin: string) => void
  onCancel: () => void
}

const MAX_ATTEMPTS_BEFORE_DELAY = 3
const DELAY_MS = 1500

export function ParentGate({
  hasPin,
  expectedPin,
  onUnlock,
  onSetPin,
  onCancel,
}: ParentGateProps) {
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [attempts, setAttempts] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (lockedUntil <= now) return
    const id = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [lockedUntil, now])

  const waiting = lockedUntil > now

  const appendDigit = (digit: string, target: 'pin' | 'confirm') => {
    if (waiting) return
    setError(null)
    if (target === 'pin') {
      if (pin.length >= 4) return
      setPin((p) => p + digit)
    } else {
      if (confirmPin.length >= 4) return
      setConfirmPin((p) => p + digit)
    }
  }

  const backspace = (target: 'pin' | 'confirm') => {
    setError(null)
    if (target === 'pin') setPin((p) => p.slice(0, -1))
    else setConfirmPin((p) => p.slice(0, -1))
  }

  const submitSetup = () => {
    if (!/^\d{4}$/.test(pin)) {
      setError('PIN musi mieć 4 cyfry.')
      return
    }
    if (pin !== confirmPin) {
      setError('PIN-y się nie zgadzają.')
      return
    }
    onSetPin(pin)
    onUnlock()
  }

  const submitUnlock = () => {
    if (waiting) return
    if (pin === expectedPin) {
      setAttempts(0)
      onUnlock()
      return
    }
    const next = attempts + 1
    setAttempts(next)
    setPin('')
    setError('Zły PIN.')
    if (next >= MAX_ATTEMPTS_BEFORE_DELAY) {
      setLockedUntil(Date.now() + DELAY_MS * Math.min(next - 2, 4))
    }
  }

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']

  const renderPad = (target: 'pin' | 'confirm') => (
    <div className={styles.pad}>
      {digits.map((d, i) => {
        if (d === '') return <span key={`empty-${i}`} />
        if (d === '⌫') {
          return (
            <button
              key="back"
              type="button"
              className={styles.key}
              onClick={() => backspace(target)}
              aria-label="Usuń"
            >
              ⌫
            </button>
          )
        }
        return (
          <button
            key={d + target}
            type="button"
            className={styles.key}
            disabled={waiting}
            onClick={() => appendDigit(d, target)}
          >
            {d}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="parent-gate-title">
      <div className={styles.card}>
        <h2 id="parent-gate-title">
          {hasPin ? 'Panel rodzica' : 'Ustaw PIN rodzica'}
        </h2>
        <p className={styles.hint}>
          To lokalna blokada na tablecie — nie chroni danych przed osobą
          mającą dostęp do pamięci urządzenia.
        </p>

        {!hasPin ? (
          <>
            <label className={styles.label}>
              Nowy PIN
              <div className={styles.dots} aria-label={`PIN: ${pin.length} cyfr`}>
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={pin.length > i ? styles.filled : ''} />
                ))}
              </div>
            </label>
            {renderPad('pin')}
            <label className={styles.label}>
              Potwierdź PIN
              <div className={styles.dots} aria-label={`Potwierdzenie: ${confirmPin.length} cyfr`}>
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={confirmPin.length > i ? styles.filled : ''}
                  />
                ))}
              </div>
            </label>
            {renderPad('confirm')}
            {error && <p className={styles.error}>{error}</p>}
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} onClick={onCancel}>
                Anuluj
              </button>
              <button type="button" className={styles.primary} onClick={submitSetup}>
                Zapisz PIN
              </button>
            </div>
          </>
        ) : (
          <>
            <div className={styles.dots} aria-label={`PIN: ${pin.length} cyfr`}>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={pin.length > i ? styles.filled : ''} />
              ))}
            </div>
            {renderPad('pin')}
            {waiting && (
              <p className={styles.error}>Poczekaj chwilę przed kolejną próbą…</p>
            )}
            {error && !waiting && <p className={styles.error}>{error}</p>}
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} onClick={onCancel}>
                Anuluj
              </button>
              <button
                type="button"
                className={styles.primary}
                onClick={submitUnlock}
                disabled={pin.length !== 4 || waiting}
              >
                Odblokuj
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
