import styles from './SpeechBubble.module.css'

interface SpeechBubbleProps {
  text: string | null
}

export function SpeechBubble({ text }: SpeechBubbleProps) {
  if (!text) return null
  return (
    <div className={styles.bubble} role="status" aria-live="polite">
      {text}
    </div>
  )
}
