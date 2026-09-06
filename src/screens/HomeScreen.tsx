import { useEffect, useMemo, useRef, useState } from 'react'
import { AddCategoryModal } from '../components/AddCategoryModal'
import { CategoryPicker } from '../components/CategoryPicker'
import { ForestBackground } from '../components/ForestBackground'
import { Panda } from '../components/Panda'
import { ResumeModal } from '../components/ResumeModal'
import { RewardBar } from '../components/RewardBar'
import { SpeechBubble } from '../components/SpeechBubble'
import { Timer } from '../components/Timer'
import {
  getGoalMessage,
  getProgressMessage,
  getStartMessage,
  getStopMessage,
} from '../data/pandaMessages'
import { useTimer } from '../hooks/useTimer'
import { useAppStore } from '../store/useAppStore'
import type { PandaMood } from '../types'
import {
  computeStreak,
  formatDuration,
  fullMinutesFromSeconds,
  goalProgressForDay,
  plantCountFromTotalSeconds,
  sessionsOnDate,
  shootsFromSessions,
  toLocalDateKey,
  totalSessionSeconds,
} from '../utils/statistics'
import styles from './HomeScreen.module.css'

interface HomeScreenProps {
  onOpenBadges: () => void
  onOpenParent: () => void
}

/** Jak długo Pandzia świętuje po zdobyciu celu (obrazek + podskoki) */
const CELEBRATION_MS = 6000

export function HomeScreen({ onOpenBadges, onOpenParent }: HomeScreenProps) {
  const categories = useAppStore((s) => s.categories)
  const sessions = useAppStore((s) => s.sessions)
  const dailyGoals = useAppStore((s) => s.dailyGoals)
  const settings = useAppStore((s) => s.settings)
  const addCategory = useAppStore((s) => s.addCategory)
  const removeCategory = useAppStore((s) => s.removeCategory)

  const activeCategories = useMemo(
    () => categories.filter((c) => !c.archived),
    [categories],
  )

  const [selectedId, setSelectedId] = useState<string | null>(
    activeCategories[0]?.id ?? null,
  )
  const [showAdd, setShowAdd] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [mood, setMood] = useState<PandaMood>('idle')
  const announcedGoalsRef = useRef<Set<string>>(new Set())
  const progressAnnouncedRef = useRef<Set<number>>(new Set())
  const celebrateTimeoutRef = useRef<number | null>(null)

  const clearCelebrateTimeout = () => {
    if (celebrateTimeoutRef.current !== null) {
      window.clearTimeout(celebrateTimeoutRef.current)
      celebrateTimeoutRef.current = null
    }
  }

  const startCelebration = (after: PandaMood) => {
    setMood('celebrating')
    setMessage(getGoalMessage())
    clearCelebrateTimeout()
    celebrateTimeoutRef.current = window.setTimeout(() => {
      setMood(after)
      celebrateTimeoutRef.current = null
    }, CELEBRATION_MS)
  }

  useEffect(() => () => clearCelebrateTimeout(), [])

  const timer = useTimer()

  const todayKey = useMemo(() => toLocalDateKey(Date.now()), [])
  const todaySessions = useMemo(
    () => sessionsOnDate(sessions, todayKey),
    [sessions, todayKey],
  )
  const todayShoots = shootsFromSessions(
    todaySessions,
    settings.shootsPerMinute,
  )
  const totalShoots = shootsFromSessions(sessions, settings.shootsPerMinute)
  const streak = computeStreak(sessions, dailyGoals, todayKey)
  const plantCount = plantCountFromTotalSeconds(totalSessionSeconds(sessions))
  const liveProgress =
    timer.isRunning && timer.activeSession
      ? {
          categoryId: timer.activeSession.categoryId,
          elapsedSeconds: timer.elapsedSeconds,
        }
      : null
  const progress = goalProgressForDay(
    sessions,
    dailyGoals,
    todayKey,
    liveProgress,
  )

  const activeCategoryName =
    activeCategories.find((c) => c.id === timer.activeSession?.categoryId)
      ?.name ?? 'pracy'

  useEffect(() => {
    if (!timer.isRunning) {
      progressAnnouncedRef.current = new Set()
      return
    }
    const minutes = Math.floor(timer.elapsedSeconds / 60)
    if (minutes > 0 && minutes % 10 === 0) {
      if (!progressAnnouncedRef.current.has(minutes)) {
        progressAnnouncedRef.current.add(minutes)
        setMessage(getProgressMessage(minutes))
      }
    }
  }, [timer.elapsedSeconds, timer.isRunning])

  useEffect(() => {
    if (timer.isRunning) {
      setMood((current) => (current === 'celebrating' ? current : 'working'))
      return
    }
    setMood((current) => (current === 'celebrating' ? current : 'idle'))
  }, [timer.isRunning])

  useEffect(() => {
    if (!timer.isRunning || !timer.activeSession) return
    const key = `${todayKey}:${timer.activeSession.categoryId}`
    if (announcedGoalsRef.current.has(key)) return
    const hit = progress.find(
      (g) =>
        g.categoryId === timer.activeSession?.categoryId && g.achieved,
    )
    if (!hit) return
    announcedGoalsRef.current.add(key)
    startCelebration('working')
  }, [progress, timer.isRunning, timer.activeSession, todayKey])

  const handleStart = () => {
    if (!selectedId) return
    clearCelebrateTimeout()
    timer.start(selectedId)
    setMood('working')
    setMessage(getStartMessage(selectedId))
  }

  const handleStop = () => {
    const session = timer.stop()
    if (!session) return
    const shoots =
      fullMinutesFromSeconds(session.durationSeconds) * settings.shootsPerMinute

    // Sprawdź cele po zapisaniu sesji
    const nextSessions = useAppStore.getState().sessions
    const goals = goalProgressForDay(nextSessions, dailyGoals, todayKey)
    const newlyAchieved = goals.filter((g) => {
      if (!g.achieved) return false
      const key = `${todayKey}:${g.categoryId}`
      if (announcedGoalsRef.current.has(key)) return false
      announcedGoalsRef.current.add(key)
      return true
    })

    if (newlyAchieved.length) {
      // Nie ustawiamy idle — świętowanie ma trwać pełne CELEBRATION_MS
      startCelebration('idle')
      return
    }

    // Jeśli właśnie świętujemy (cel złapany w trakcie sesji), nie ucinaj
    // animacji przez STOP — dokończ celebrację, potem idle.
    if (mood === 'celebrating') {
      clearCelebrateTimeout()
      setMessage(getStopMessage(settings.childName, shoots))
      celebrateTimeoutRef.current = window.setTimeout(() => {
        setMood('idle')
        celebrateTimeoutRef.current = null
      }, CELEBRATION_MS)
      return
    }

    clearCelebrateTimeout()
    setMood('idle')
    setMessage(getStopMessage(settings.childName, shoots))
  }

  const handleAddCategory = (input: {
    name: string
    emoji: string
    color: string
  }) => {
    const created = addCategory(input)
    if (!created) {
      if (!input.name.trim()) return 'Podaj nazwę kategorii.'
      return 'Taka kategoria już istnieje.'
    }
    setSelectedId(created.id)
    return null
  }

  const handleRemoveCategory = (id: string) => {
    const cat = activeCategories.find((c) => c.id === id)
    if (!cat || cat.builtin) return
    if (!confirm(`Usunąć kategorię „${cat.name}”? Historia sesji zostanie.`)) {
      return
    }
    removeCategory(id)
    if (selectedId === id) {
      const next = activeCategories.find((c) => c.id !== id && !c.archived)
      setSelectedId(next?.id ?? null)
    }
  }

  return (
    <div className={styles.page}>
      <ForestBackground plantCount={plantCount} />
      <header className={styles.header}>
        <div className={styles.topLeft}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onOpenParent}
            aria-label="Panel rodzica"
            title="Panel rodzica"
          >
            ⚙
          </button>
          <div className={styles.brand}>
            <p className={styles.brandTitle}>Pracowita Pandzia</p>
            <p className={styles.brandSub}>dojo skupienia</p>
          </div>
        </div>
        <RewardBar
          todayShoots={todayShoots}
          totalShoots={totalShoots}
          streak={streak}
        />
      </header>

      <main className={styles.main}>
        <div className={styles.stage}>
          <SpeechBubble text={message} />
          <Panda mood={mood} />
        </div>

        <div className={styles.goals}>
          {progress.map((g) => {
            const cat = activeCategories.find((c) => c.id === g.categoryId)
            if (!cat || g.goalMinutes <= 0) return null
            return (
              <div key={g.categoryId} className={styles.goalRow}>
                <span className={styles.goalName}>
                  <span aria-hidden>{cat.emoji}</span>
                  {cat.name}
                </span>
                <div className={styles.track} aria-hidden>
                  <div
                    className={`${styles.fill} ${g.achieved ? styles.done : ''}`}
                    style={{
                      width: `${Math.round(g.ratio * 100)}%`,
                      background: cat.color,
                    }}
                  />
                </div>
                <span className={styles.goalMeta}>
                  {formatDuration(g.doneSeconds)}/{g.goalMinutes} min
                </span>
              </div>
            )
          })}
        </div>

        <CategoryPicker
          categories={activeCategories}
          selectedId={timer.isRunning ? timer.activeSession?.categoryId ?? selectedId : selectedId}
          disabled={timer.isRunning}
          onSelect={setSelectedId}
          onAdd={() => setShowAdd(true)}
          onRemove={handleRemoveCategory}
        />

        <Timer
          seconds={timer.elapsedSeconds}
          isRunning={timer.isRunning}
          canStart={Boolean(selectedId)}
          onStart={handleStart}
          onStop={handleStop}
        />
      </main>

      <nav className={styles.nav}>
        <button type="button" className={styles.navActive} aria-current="page">
          Polana
        </button>
        <button type="button" onClick={onOpenBadges}>
          Odznaki
        </button>
      </nav>

      {showAdd && (
        <AddCategoryModal
          onClose={() => setShowAdd(false)}
          onSave={handleAddCategory}
        />
      )}

      {timer.pendingResume && timer.activeSession && (
        <ResumeModal
          categoryName={activeCategoryName}
          elapsedSeconds={timer.elapsedSeconds}
          onContinue={() => {
            timer.resumeContinue()
            setMood('working')
            setMessage('Witaj z powrotem! Kontynuujemy trening.')
          }}
          onSave={() => {
            const session = timer.resumeSave()
            if (session) {
              const shoots =
                fullMinutesFromSeconds(session.durationSeconds) *
                settings.shootsPerMinute
              setMessage(getStopMessage(settings.childName, shoots))
            }
            setMood('idle')
          }}
          onDiscard={() => {
            timer.resumeDiscard()
            setMood('idle')
            setMessage('Sesja odrzucona. Pandzia czeka na nowy start.')
          }}
        />
      )}
    </div>
  )
}
