import { useMemo } from 'react'
import { BADGES } from '../data/badges'
import { useAppStore } from '../store/useAppStore'
import {
  computeStreak,
  formatMinutesLabel,
  shootsFromSessions,
  toLocalDateKey,
  totalSessionSeconds,
} from '../utils/statistics'
import styles from './BadgesScreen.module.css'

interface BadgesScreenProps {
  onBack: () => void
}

export function BadgesScreen({ onBack }: BadgesScreenProps) {
  const sessions = useAppStore((s) => s.sessions)
  const dailyGoals = useAppStore((s) => s.dailyGoals)
  const settings = useAppStore((s) => s.settings)
  const todayKey = useMemo(() => toLocalDateKey(Date.now()), [])
  const streak = useMemo(
    () => computeStreak(sessions, dailyGoals, todayKey),
    [sessions, dailyGoals, todayKey],
  )

  const totalSeconds = totalSessionSeconds(sessions)
  const totalShoots = shootsFromSessions(sessions, settings.shootsPerMinute)

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Moje odznaki</h1>
        <p className={styles.streak}>
          Seria: <strong>{streak}</strong> dni
        </p>
      </header>

      <div className={styles.summary}>
        <div>
          <span className={styles.summaryValue}>
            {formatMinutesLabel(totalSeconds)}
          </span>
          <span className={styles.summaryLabel}>czasu pracy</span>
        </div>
        <div>
          <span className={styles.summaryValue}>{totalShoots}</span>
          <span className={styles.summaryLabel}>bambusowych pędów</span>
        </div>
        <div>
          <span className={styles.summaryValue}>{sessions.length}</span>
          <span className={styles.summaryLabel}>ukończonych sesji</span>
        </div>
      </div>

      <ul className={styles.list}>
        {BADGES.map((badge) => {
          const earned = streak >= badge.streakDays
          return (
            <li
              key={badge.id}
              className={`${styles.card} ${earned ? styles.earned : styles.locked}`}
            >
              <span className={styles.emoji} aria-hidden>
                {earned ? badge.emoji : '🔒'}
              </span>
              <div>
                <h2>{badge.name}</h2>
                <p>{badge.description}</p>
                <p className={styles.meta}>
                  {earned
                    ? 'Zdobyta!'
                    : `Potrzeba ${badge.streakDays} dni (masz ${streak})`}
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      <nav className={styles.nav}>
        <button type="button" onClick={onBack}>
          Polana
        </button>
        <button type="button" className={styles.navActive} aria-current="page">
          Odznaki
        </button>
      </nav>
    </div>
  )
}
