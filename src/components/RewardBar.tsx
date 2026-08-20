import styles from './RewardBar.module.css'

interface RewardBarProps {
  todayShoots: number
  totalShoots: number
  streak: number
}

export function RewardBar({ todayShoots, totalShoots, streak }: RewardBarProps) {
  return (
    <div className={styles.bar}>
      <span className={styles.item}>
        <span className={`${styles.glyph} ${styles.gold}`} aria-hidden>
          ★
        </span>
        {todayShoots}
        <span className={styles.label}>dziś</span>
      </span>
      <span className={styles.item}>
        <span className={`${styles.glyph} ${styles.teal}`} aria-hidden>
          ❖
        </span>
        {totalShoots}
        <span className={styles.label}>razem</span>
      </span>
      <span className={styles.item}>
        <span className={styles.glyph} aria-hidden>
          忍
        </span>
        {streak}
        <span className={styles.label}>seria</span>
      </span>
    </div>
  )
}
