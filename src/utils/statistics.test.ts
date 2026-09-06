import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createDefaultData,
  normalizeAppData,
  STORAGE_KEY,
} from '../utils/storage'
import {
  categoryTotalsFromBuckets,
  computeStreak,
  formatMinutesLabel,
  fullMinutesFromSeconds,
  goalProgressForDay,
  plantCountFromTotalSeconds,
  secondsBetween,
  shootsFromSessions,
  statsBucketsForRange,
  sumBucketSeconds,
  toLocalDateKey,
} from '../utils/statistics'
import type { Session } from '../types'

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns defaults for missing data', () => {
    const data = createDefaultData()
    expect(data.categories).toHaveLength(3)
    expect(data.activeSession).toBeNull()
    expect(data.version).toBe(1)
  })

  it('repairs corrupted localStorage payload', () => {
    const repaired = normalizeAppData({ version: 99, categories: 'nope' })
    expect(repaired.categories.some((c) => c.id === 'reading')).toBe(true)
    expect(repaired.sessions).toEqual([])
  })

  it('keeps valid active session', () => {
    const repaired = normalizeAppData({
      ...createDefaultData(),
      activeSession: { categoryId: 'reading', startedAt: 1000 },
    })
    expect(repaired.activeSession).toEqual({
      categoryId: 'reading',
      startedAt: 1000,
    })
  })
})

describe('statistics / timer math', () => {
  it('computes elapsed seconds from timestamps', () => {
    expect(secondsBetween(1000, 6500)).toBe(5)
    expect(secondsBetween(5000, 1000)).toBe(0)
  })

  it('awards shoots only for full minutes', () => {
    expect(fullMinutesFromSeconds(59)).toBe(0)
    expect(fullMinutesFromSeconds(60)).toBe(1)
    expect(fullMinutesFromSeconds(125)).toBe(2)
    const sessions: Session[] = [
      {
        id: '1',
        categoryId: 'reading',
        startTimestamp: 0,
        endTimestamp: 125_000,
        durationSeconds: 125,
        date: '2026-08-20',
      },
    ]
    expect(shootsFromSessions(sessions, 1)).toBe(2)
  })

  it('builds plant count from total hours with cap', () => {
    expect(plantCountFromTotalSeconds(3599)).toBe(0)
    expect(plantCountFromTotalSeconds(3600)).toBe(1)
    expect(plantCountFromTotalSeconds(3600 * 100, 24)).toBe(24)
  })

  it('computes streak across midnight correctly', () => {
    const today = '2026-08-20'
    const sessions: Session[] = [
      {
        id: 'a',
        categoryId: 'reading',
        startTimestamp: 0,
        endTimestamp: 1200_000,
        durationSeconds: 1200,
        date: '2026-08-20',
      },
      {
        id: 'b',
        categoryId: 'reading',
        startTimestamp: 0,
        endTimestamp: 1200_000,
        durationSeconds: 1200,
        date: '2026-08-19',
      },
      {
        id: 'c',
        categoryId: 'reading',
        startTimestamp: 0,
        endTimestamp: 1200_000,
        durationSeconds: 1200,
        date: '2026-08-18',
      },
    ]
    const goals = [{ categoryId: 'reading', minutes: 20 }]
    expect(computeStreak(sessions, goals, today)).toBe(3)
  })

  it('formats local date key', () => {
    const d = new Date(2026, 7, 20, 23, 30)
    expect(toLocalDateKey(d.getTime(), d)).toBe('2026-08-20')
  })

  it('labels durations as minutes and seconds', () => {
    expect(formatMinutesLabel(0)).toBe('00:00')
    expect(formatMinutesLabel(45 * 60)).toBe('45:00')
    expect(formatMinutesLabel(45 * 60 + 23)).toBe('45:23')
    expect(formatMinutesLabel(67 * 60 + 5)).toBe('01:07:05')
    expect(formatMinutesLabel(-10)).toBe('00:00')
  })

  it('includes live session seconds in goal progress', () => {
    const sessions: Session[] = [
      {
        id: '1',
        categoryId: 'reading',
        startTimestamp: 0,
        endTimestamp: 300_000,
        durationSeconds: 300,
        date: '2026-08-20',
      },
    ]
    const goals = [{ categoryId: 'reading', minutes: 20 }]
    const frozen = goalProgressForDay(sessions, goals, '2026-08-20')
    expect(frozen[0].doneMinutes).toBe(5)
    expect(frozen[0].ratio).toBeCloseTo(5 / 20)

    const live = goalProgressForDay(sessions, goals, '2026-08-20', {
      categoryId: 'reading',
      elapsedSeconds: 180,
    })
    expect(live[0].doneMinutes).toBe(8)
    expect(live[0].ratio).toBeCloseTo(8 / 20)
  })

  it('builds day / week / month / year stats buckets', () => {
    const categories = [
      {
        id: 'reading',
        name: 'Czytanie',
        emoji: '📖',
        color: '#5D7A6B',
        builtin: true,
        archived: false,
      },
      {
        id: 'lessons',
        name: 'Lekcje',
        emoji: '✏️',
        color: '#C08A4E',
        builtin: true,
        archived: false,
      },
    ]
    const today = '2026-08-20'
    const sessions: Session[] = [
      {
        id: '1',
        categoryId: 'reading',
        startTimestamp: new Date(2026, 7, 20, 9, 0).getTime(),
        endTimestamp: new Date(2026, 7, 20, 9, 30).getTime(),
        durationSeconds: 30 * 60,
        date: today,
      },
      {
        id: '2',
        categoryId: 'lessons',
        startTimestamp: new Date(2026, 7, 19, 12, 0).getTime(),
        endTimestamp: new Date(2026, 7, 19, 12, 45).getTime(),
        durationSeconds: 45 * 60,
        date: '2026-08-19',
      },
      {
        id: '3',
        categoryId: 'reading',
        startTimestamp: new Date(2026, 6, 3, 10, 0).getTime(),
        endTimestamp: new Date(2026, 6, 3, 11, 0).getTime(),
        durationSeconds: 60 * 60,
        date: '2026-07-03',
      },
    ]

    const day = statsBucketsForRange('day', sessions, categories, today)
    expect(day).toHaveLength(24)
    expect(day[9].totalSeconds).toBe(30 * 60)
    expect(sumBucketSeconds(day)).toBe(30 * 60)

    const week = statsBucketsForRange('week', sessions, categories, today)
    expect(week).toHaveLength(7)
    expect(week[0].key).toBe('2026-08-17') // poniedziałek
    expect(week[6].key).toBe('2026-08-23') // niedziela
    expect(sumBucketSeconds(week)).toBe(75 * 60)

    const month = statsBucketsForRange('month', sessions, categories, today)
    expect(month).toHaveLength(31) // sierpień
    expect(month[0].key).toBe('2026-08-01')
    expect(month[30].key).toBe('2026-08-31')
    expect(sumBucketSeconds(month)).toBe(75 * 60)

    const year = statsBucketsForRange('year', sessions, categories, today)
    expect(year).toHaveLength(12)
    expect(sumBucketSeconds(year)).toBe(135 * 60)

    const cats = categoryTotalsFromBuckets(week, categories)
    expect(cats).toEqual([
      { categoryId: 'reading', totalSeconds: 30 * 60 },
      { categoryId: 'lessons', totalSeconds: 45 * 60 },
    ])
  })
})

describe('store session atomicity', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.resetModules()
  })

  it('start/stop creates one session and clears active', async () => {
    const { useAppStore } = await import('../store/useAppStore')
    useAppStore.getState().hydrate()
    useAppStore.getState().startSession('reading', 1_000)
    expect(useAppStore.getState().activeSession?.startedAt).toBe(1_000)

    const session = useAppStore.getState().stopSession(61_000)
    expect(session?.durationSeconds).toBe(60)
    expect(useAppStore.getState().activeSession).toBeNull()
    expect(useAppStore.getState().sessions).toHaveLength(1)

    // Drugi stop nie tworzy duplikatu
    expect(useAppStore.getState().stopSession(120_000)).toBeNull()
    expect(useAppStore.getState().sessions).toHaveLength(1)

    const raw = localStorage.getItem(STORAGE_KEY)
    expect(raw).toBeTruthy()
    expect(JSON.parse(raw!).sessions).toHaveLength(1)
  })

  it('restores active session after reload (hydrate)', async () => {
    const { useAppStore } = await import('../store/useAppStore')
    useAppStore.getState().hydrate()
    useAppStore.getState().startSession('lessons', 5_000)

    vi.resetModules()
    const { useAppStore: reloaded } = await import('../store/useAppStore')
    reloaded.getState().hydrate()
    expect(reloaded.getState().activeSession).toEqual({
      categoryId: 'lessons',
      startedAt: 5_000,
    })
  })

  it('adds a manual session for a chosen day', async () => {
    const { useAppStore } = await import('../store/useAppStore')
    useAppStore.getState().hydrate()
    const session = useAppStore.getState().addManualSession({
      categoryId: 'reading',
      date: '2026-09-01',
      durationSeconds: 20 * 60 + 15,
    })
    expect(session).not.toBeNull()
    expect(session?.date).toBe('2026-09-01')
    expect(session?.durationSeconds).toBe(1215)
    expect(useAppStore.getState().sessions[0]?.id).toBe(session?.id)
    expect(
      useAppStore.getState().addManualSession({
        categoryId: 'reading',
        date: 'bad',
        durationSeconds: 60,
      }),
    ).toBeNull()
  })
})
