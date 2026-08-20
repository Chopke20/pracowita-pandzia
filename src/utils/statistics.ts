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

/** Uniwersalny słupek wykresu (godzina / dzień / miesiąc). */
export interface StatsBucket {
  key: string
  label: string
  totalSeconds: number
  secondsByCategory: Record<string, number>
}

export type StatsRange = 'day' | 'week' | 'month' | 'year'

function emptyCategoryMap(categories: Category[]): Record<string, number> {
  const map: Record<string, number> = {}
  for (const cat of categories) map[cat.id] = 0
  return map
}

function accumulateSessions(
  sessions: Session[],
  categories: Category[],
): { totalSeconds: number; secondsByCategory: Record<string, number> } {
  const secondsByCategory = emptyCategoryMap(categories)
  let totalSeconds = 0
  for (const s of sessions) {
    totalSeconds += s.durationSeconds
    if (s.categoryId in secondsByCategory) {
      secondsByCategory[s.categoryId] += s.durationSeconds
    } else {
      secondsByCategory[s.categoryId] =
        (secondsByCategory[s.categoryId] ?? 0) + s.durationSeconds
    }
  }
  return { totalSeconds, secondsByCategory }
}

function monthKeyFromDateKey(dateKey: string): string {
  return dateKey.slice(0, 7)
}

function addMonthsToKey(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  const yy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${yy}-${mm}`
}

/** Poniedziałek tygodnia zawierającego `dateKey` (tydzień PL: pn–nd). */
export function startOfWeekMonday(dateKey: string): string {
  const d = parseLocalDateKey(dateKey)
  const daysSinceMonday = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - daysSinceMonday)
  return toLocalDateKey(d.getTime(), d)
}

/** Liczba dni w miesiącu YYYY-MM-DD. */
export function daysInMonthForKey(dateKey: string): number {
  const [y, m] = dateKey.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

/** Godziny dzisiejszego dnia (0–23). */
export function statsForDay(
  sessions: Session[],
  categories: Category[],
  todayKey: string,
): StatsBucket[] {
  const daySessions = sessionsOnDate(sessions, todayKey)
  const buckets: StatsBucket[] = []
  for (let hour = 0; hour < 24; hour += 1) {
    const inHour = daySessions.filter((s) => {
      const h = new Date(s.endTimestamp).getHours()
      return h === hour
    })
    const { totalSeconds, secondsByCategory } = accumulateSessions(
      inHour,
      categories,
    )
    buckets.push({
      key: `${todayKey}T${String(hour).padStart(2, '0')}`,
      label: String(hour),
      totalSeconds,
      secondsByCategory,
    })
  }
  return buckets
}

/** Ostatnie 7 dni włącznie z dziś (od najstarszego). */
export function lastSevenDays(
  sessions: Session[],
  categories: Category[],
  todayKey: string,
): DayBucket[] {
  return statsForWeek(sessions, categories, todayKey).map((b) => ({
    date: b.key,
    label: b.label,
    secondsByCategory: b.secondsByCategory,
    totalSeconds: b.totalSeconds,
  }))
}

/** Bieżący tydzień kalendarzowy: poniedziałek → niedziela. */
export function statsForWeek(
  sessions: Session[],
  categories: Category[],
  todayKey: string,
): StatsBucket[] {
  const monday = startOfWeekMonday(todayKey)
  const result: StatsBucket[] = []
  for (let i = 0; i < 7; i += 1) {
    const date = addDaysToKey(monday, i)
    const daySessions = sessionsOnDate(sessions, date)
    const { totalSeconds, secondsByCategory } = accumulateSessions(
      daySessions,
      categories,
    )
    const d = parseLocalDateKey(date)
    result.push({
      key: date,
      label: d.toLocaleDateString('pl-PL', { weekday: 'short' }),
      totalSeconds,
      secondsByCategory,
    })
  }
  return result
}

/** Bieżący miesiąc kalendarzowy: od 1. do ostatniego dnia. */
export function statsForMonth(
  sessions: Session[],
  categories: Category[],
  todayKey: string,
): StatsBucket[] {
  const [y, m] = todayKey.split('-').map(Number)
  const days = daysInMonthForKey(todayKey)
  const result: StatsBucket[] = []
  for (let day = 1; day <= days; day += 1) {
    const date = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const daySessions = sessionsOnDate(sessions, date)
    const { totalSeconds, secondsByCategory } = accumulateSessions(
      daySessions,
      categories,
    )
    result.push({
      key: date,
      label: String(day),
      totalSeconds,
      secondsByCategory,
    })
  }
  return result
}

/** Ostatnie 12 miesięcy kalendarzowych włącznie z bieżącym. */
export function statsForYear(
  sessions: Session[],
  categories: Category[],
  todayKey: string,
): StatsBucket[] {
  const currentMonth = monthKeyFromDateKey(todayKey)
  const result: StatsBucket[] = []
  for (let i = 11; i >= 0; i -= 1) {
    const key = addMonthsToKey(currentMonth, -i)
    const monthSessions = sessions.filter((s) =>
      s.date.startsWith(`${key}-`),
    )
    const { totalSeconds, secondsByCategory } = accumulateSessions(
      monthSessions,
      categories,
    )
    const [y, m] = key.split('-').map(Number)
    const d = new Date(y, m - 1, 1)
    result.push({
      key,
      label: d.toLocaleDateString('pl-PL', { month: 'short' }),
      totalSeconds,
      secondsByCategory,
    })
  }
  return result
}

export function statsBucketsForRange(
  range: StatsRange,
  sessions: Session[],
  categories: Category[],
  todayKey: string,
): StatsBucket[] {
  switch (range) {
    case 'day':
      return statsForDay(sessions, categories, todayKey)
    case 'week':
      return statsForWeek(sessions, categories, todayKey)
    case 'month':
      return statsForMonth(sessions, categories, todayKey)
    case 'year':
      return statsForYear(sessions, categories, todayKey)
  }
}

export function sumBucketSeconds(buckets: StatsBucket[]): number {
  return buckets.reduce((sum, b) => sum + b.totalSeconds, 0)
}

export function categoryTotalsFromBuckets(
  buckets: StatsBucket[],
  categories: Category[],
): { categoryId: string; totalSeconds: number }[] {
  const totals = emptyCategoryMap(categories)
  for (const b of buckets) {
    for (const [id, sec] of Object.entries(b.secondsByCategory)) {
      totals[id] = (totals[id] ?? 0) + sec
    }
  }
  return categories
    .map((c) => ({ categoryId: c.id, totalSeconds: totals[c.id] ?? 0 }))
    .filter((row) => row.totalSeconds > 0)
}

export const STATS_RANGE_META: Record<
  StatsRange,
  { title: string; note: string }
> = {
  day: {
    title: 'Statystyki dnia',
    note: 'Minuty według godziny zakończenia sesji, dziś',
  },
  week: {
    title: 'Statystyki tygodnia',
    note: 'Minuty łącznie, bieżący tydzień (poniedziałek–niedziela)',
  },
  month: {
    title: 'Statystyki miesiąca',
    note: 'Minuty łącznie, bieżący miesiąc od 1. dnia',
  },
  year: {
    title: 'Statystyki roku',
    note: 'Minuty łącznie, ostatnie 12 miesięcy',
  },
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
