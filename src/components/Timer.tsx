import { formatDuration } from '../utils/statistics'
import styles from './Timer.module.css'

interface TimerProps {
  seconds: number
  isRunning: boolean
  canStart: boolean
  onStart: () => void
  onStop: () => void
}

export function Timer({
  seconds,
  isRunning,
  canStart,
  onStart,
  onStop,
}: TimerProps) {
  return (
    <div className={styles.wrap}>
      <p className={styles.display} aria-live="polite" aria-atomic="true">
        {formatDuration(seconds)}
      </p>
      {isRunning ? (
        <button
          type="button"
          className={`${styles.btn} ${styles.stop}`}
          onClick={onStop}
        >
          Stop
        </button>
      ) : (
        <button
          type="button"
          className={`${styles.btn} ${styles.start}`}
          onClick={onStart}
          disabled={!canStart}
        >
          Start
        </button>
      )}
    </div>
  )
}
