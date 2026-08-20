import { useState } from 'react'
import {
  CUSTOM_CATEGORY_COLORS,
  CUSTOM_CATEGORY_EMOJIS,
} from '../data/badges'
import styles from './AddCategoryModal.module.css'

interface AddCategoryModalProps {
  onClose: () => void
  onSave: (input: { name: string; emoji: string; color: string }) => string | null
}

export function AddCategoryModal({ onClose, onSave }: AddCategoryModalProps) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState(CUSTOM_CATEGORY_EMOJIS[0])
  const [color, setColor] = useState(CUSTOM_CATEGORY_COLORS[0])
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    const err = onSave({ name, emoji, color })
    if (err) {
      setError(err)
      return
    }
    onClose()
  }

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="add-cat-title">
      <div className={styles.card}>
        <h2 id="add-cat-title">Nowa kategoria</h2>
        <label className={styles.field}>
          Nazwa
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
            maxLength={24}
            placeholder="np. Piano"
            autoFocus
          />
        </label>

        <p className={styles.section}>Emoji</p>
        <div className={styles.palette}>
          {CUSTOM_CATEGORY_EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              className={emoji === e ? styles.selected : ''}
              onClick={() => setEmoji(e)}
              aria-label={`Emoji ${e}`}
            >
              {e}
            </button>
          ))}
        </div>

        <p className={styles.section}>Kolor</p>
        <div className={styles.palette}>
          {CUSTOM_CATEGORY_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`${styles.swatch} ${color === c ? styles.selected : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
              aria-label={`Kolor ${c}`}
            />
          ))}
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={onClose}>
            Anuluj
          </button>
          <button type="button" className={styles.primary} onClick={submit}>
            Dodaj
          </button>
        </div>
      </div>
    </div>
  )
}
