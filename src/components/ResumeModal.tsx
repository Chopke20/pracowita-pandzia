import { formatDuration } from '../utils/statistics'
import styles from './ResumeModal.module.css'

interface ResumeModalProps {
  categoryName: string
  elapsedSeconds: number
  onContinue: () => void
  onSave: () => void
  onDiscard: () => void
}

export function ResumeModal({
  categoryName,
  elapsedSeconds,
  onContinue,
  onSave,
  onDiscard,
}: ResumeModalProps) {
  const minutes = Math.floor(elapsedSeconds / 60)
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="resume-title">
      <div className={styles.card}>
        <h2 id="resume-title">Pandzia nadal liczyła czas</h2>
        <p>
          Wygląda na to, że appka była zamknięta podczas sesji{' '}
          <strong>{categoryName}</strong>. Minęło{' '}
          <strong>{formatDuration(elapsedSeconds)}</strong>
          {minutes > 0 ? ` (ok. ${minutes} min)` : ''}.
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={onContinue}>
            Kontynuuj
          </button>
          <button type="button" className={styles.secondary} onClick={onSave}>
            Zapisz do teraz
          </button>
          <button type="button" className={styles.danger} onClick={onDiscard}>
            Odrzuć
          </button>
        </div>
      </div>
    </div>
  )
}
