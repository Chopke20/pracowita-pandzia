import type { CSSProperties } from 'react'
import type { Category } from '../types'
import styles from './CategoryPicker.module.css'

interface CategoryPickerProps {
  categories: Category[]
  selectedId: string | null
  disabled?: boolean
  onSelect: (id: string) => void
  onAdd: () => void
  onRemove?: (id: string) => void
}

export function CategoryPicker({
  categories,
  selectedId,
  disabled,
  onSelect,
  onAdd,
  onRemove,
}: CategoryPickerProps) {
  return (
    <div className={styles.grid} role="listbox" aria-label="Kategorie">
      {categories.map((cat) => {
        const selected = cat.id === selectedId
        const canRemove = Boolean(onRemove && !cat.builtin && !disabled)
        return (
          <div
            key={cat.id}
            className={`${styles.tileWrap} ${selected ? styles.selectedWrap : ''}`}
          >
            <button
              type="button"
              role="option"
              aria-selected={selected}
              className={`${styles.tile} ${selected ? styles.selected : ''}`}
              style={{ '--cat-color': cat.color } as CSSProperties}
              disabled={disabled}
              onClick={() => onSelect(cat.id)}
            >
              <span className={styles.dot} aria-hidden>
                {cat.emoji}
              </span>
              <span className={styles.name}>{cat.name}</span>
            </button>
            {canRemove && (
              <button
                type="button"
                className={styles.remove}
                aria-label={`Usuń kategorię ${cat.name}`}
                title="Usuń"
                onClick={(e) => {
                  e.stopPropagation()
                  onRemove?.(cat.id)
                }}
              >
                ×
              </button>
            )}
          </div>
        )
      })}
      <button
        type="button"
        className={`${styles.tile} ${styles.add}`}
        disabled={disabled}
        onClick={onAdd}
      >
        <span className={styles.dot} aria-hidden>
          +
        </span>
        <span className={styles.name}>Nowa</span>
      </button>
    </div>
  )
}
