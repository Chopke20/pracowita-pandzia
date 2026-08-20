import type { Category, DailyGoal, Session } from '../types'

/** Lokalna data YYYY-MM-DD */
export function toLocalDateKey(timestamp: number, now = new Date(timestamp)): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(s / 3600)
  const minutes = Math.floor((s % 3600) / 60)
  const seconds = s % 60
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/**
 * Czas dla rodzica w jednostkach, nie w zegarze — "45 min" zamiast "45:00",
 * które łatwo pomylić z 45 sekundami.
 */
export function formatMinutesLabel(totalSeconds: number): string {
  const minutes = Math.round(Math.max(0, totalSeconds) / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

export function secondsBetween(start: number, end: number): number {
  return Math.max(0, Math.floor((end - start) / 1000))
}

/** Pełne minuty z zakończonych sekund (do pędów) */
export function fullMinutesFromSeconds(seconds: number): number {
  return Math.floor(Math.max(0, seconds) / 60)
}

export function shootsFromSessions(
  sessions: Session[],
  shootsPerMinute: number,
): number {
  const minutes = sessions.reduce(
    (sum, s) => sum + fullMinutesFromSeconds(s.durationSeconds),
    0,
  )
  return minutes * shootsPerMinute
}

export function sessionsOnDate(sessions: Session[], date: string): Session[] {
  return sessions.filter((s) => s.date === date)
}

export function secondsByCategory(
  sessions: Session[],
  categoryId: string,
): number {
  return sessions
    .filter((s) => s.categoryId === categoryId)
    .reduce((sum, s) => sum + s.durationSeconds, 0)
}

export function minutesByCategory(sessions: Session[], categoryId: string): number {
  return Math.floor(secondsByCategory(sessions, categoryId) / 60)
}

export interface GoalProgress {
  categoryId: string
  goalMinutes: number
  doneMinutes: number
  ratio: number
  achieved: boolean
}

/**
 * Postęp celów dnia. Opcjonalnie dolicza trwającą sesję (`live`), żeby pasek
 * rósł w czasie rzeczywistym — nie dopiero po STOP.
 */
export function goalProgressForDay(
  sessions: Session[],
  goals: DailyGoal[],
  date: string,
  live?: { categoryId: string; elapsedSeconds: number } | null,
): GoalProgress[] {
  const daySessions = sessionsOnDate(sessions, date)
  return goals.map((goal) => {
    let doneSeconds = secondsByCategory(daySessions, goal.categoryId)
    if (live && live.categoryId === goal.categoryId && live.elapsedSeconds > 0) {
      doneSeconds += live.elapsedSeconds
    }
    const doneMinutes = Math.floor(doneSeconds / 60)
    const goalSeconds = goal.minutes * 60
    const ratio =
      goal.minutes <= 0 ? 1 : Math.min(1, doneSeconds / Math.max(1, goalSeconds))
    return {
      categoryId: goal.categoryId,
      goalMinutes: goal.minutes,
      doneMinutes,
      ratio,
      achieved: goal.minutes > 0 && doneMinutes >= goal.minutes,
    }
  })
}

/** Dzień „udany”, gdy osiągnięto przynajmniej jeden aktywny cel (>0) */
export function dayMetAnyGoal(
  sessions: Session[],
  goals: DailyGoal[],
  date: string,
): boolean {
  const activeGoals = goals.filter((g) => g.minutes > 0)
  if (!activeGoals.length) return false
  return goalProgressForDay(sessions, activeGoals, date).some((g) => g.achieved)
}

/**
 * Seria kolejnych dni wstecz od `todayKey`, w których osiągnięto ≥1 cel.
 * Dzisiaj liczy się tylko jeśli cel już osiągnięty.
 */
export function computeStreak(
  sessions: Session[],
  goals: DailyGoal[],
  todayKey: string,
): number {
  let streak = 0
  let cursor = parseLocalDateKey(todayKey)

  // Jeśli dziś jeszcze nie — zacznij od wczoraj
  if (!dayMetAnyGoal(sessions, goals, todayKey)) {
    cursor.setDate(cursor.getDate() - 1)
  }

  while (true) {
    const key = toLocalDateKey(cursor.getTime(), cursor)
    if (!dayMetAnyGoal(sessions, goals, key)) break
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  return streak
}

export function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDaysToKey(key: string, days: number): string {
  const d = parseLocalDateKey(key)
  d.setDate(d.getDate() + days)
  return toLocalDateKey(d.getTime(), d)
}

export interface DayBucket {
  date: string
  label: string
  secondsByCategory: Record<string, number>
  totalSeconds: number
}

/** Ostatnie 7 dni włącznie z dziś (od najstarszego) */
export function lastSevenDays(
  sessions: Session[],
  categories: Category[],
  todayKey: string,
): DayBucket[] {
  const result: DayBucket[] = []
  for (let i = 6; i >= 0; i -= 1) {
    const date = addDaysToKey(todayKey, -i)
    const daySessions = sessionsOnDate(sessions, date)
    const secondsByCat: Record<string, number> = {}
    let total = 0
    for (const cat of categories) {
      const sec = secondsByCategory(daySessions, cat.id)
      secondsByCat[cat.id] = sec
      total += sec
    }
    const d = parseLocalDateKey(date)
    const label = d.toLocaleDateString('pl-PL', { weekday: 'short' })
    result.push({
      date,
      label,
      secondsByCategory: secondsByCat,
      totalSeconds: total,
    })
  }
  return result
}

/** Co 60 minut = 1 roślina; limit DOM */
export function plantCountFromTotalSeconds(
  totalSeconds: number,
  maxPlants = 24,
): number {
  const hours = Math.floor(totalSeconds / 3600)
  return Math.min(maxPlants, hours)
}

export function totalSessionSeconds(sessions: Session[]): number {
  return sessions.reduce((sum, s) => sum + s.durationSeconds, 0)
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}
