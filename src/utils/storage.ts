import type { AppData, Category, DailyGoal, Settings } from '../types'

export const STORAGE_KEY = 'pracowita-pandzia-v1'
export const DATA_VERSION = 1

export const BUILTIN_CATEGORIES: Category[] = [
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
  {
    id: 'practice',
    name: 'Ćwiczenia',
    emoji: '🤸',
    color: '#5A7796',
    builtin: true,
    archived: false,
  },
]

export const DEFAULT_GOALS: DailyGoal[] = [
  { categoryId: 'reading', minutes: 20 },
  { categoryId: 'lessons', minutes: 30 },
  { categoryId: 'practice', minutes: 15 },
]

export const DEFAULT_SETTINGS: Settings = {
  parentPin: null,
  shootsPerMinute: 1,
  childName: 'Feliks',
}

export function createDefaultData(): AppData {
  return {
    version: DATA_VERSION,
    categories: BUILTIN_CATEGORIES.map((c) => ({ ...c })),
    sessions: [],
    activeSession: null,
    dailyGoals: DEFAULT_GOALS.map((g) => ({ ...g })),
    settings: { ...DEFAULT_SETTINGS },
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Walidacja i naprawa uszkodzonego dokumentu z localStorage */
export function normalizeAppData(raw: unknown): AppData {
  const defaults = createDefaultData()
  if (!isObject(raw)) return defaults

  const categories = Array.isArray(raw.categories)
    ? raw.categories.filter(isValidCategory)
    : defaults.categories

  // Wygląd kategorii wbudowanych pochodzi z kodu, żeby zmiany motywu
  // obejmowały też dane zapisane wcześniej na urządzeniu.
  const mergedCategories = [
    ...BUILTIN_CATEGORIES.map((builtin) => {
      const saved = categories.find((c) => c.id === builtin.id)
      return { ...builtin, archived: saved?.archived ?? false }
    }),
    ...categories.filter(
      (c) => !BUILTIN_CATEGORIES.some((b) => b.id === c.id),
    ),
  ]

  const sessions = Array.isArray(raw.sessions)
    ? raw.sessions.filter(isValidSession)
    : []

  let activeSession = null
  if (
    isObject(raw.activeSession) &&
    typeof raw.activeSession.categoryId === 'string' &&
    typeof raw.activeSession.startedAt === 'number' &&
    Number.isFinite(raw.activeSession.startedAt)
  ) {
    activeSession = {
      categoryId: raw.activeSession.categoryId,
      startedAt: raw.activeSession.startedAt,
    }
  }

  const dailyGoals = Array.isArray(raw.dailyGoals)
    ? raw.dailyGoals.filter(isValidGoal)
    : defaults.dailyGoals

  const settings = isObject(raw.settings)
    ? {
        parentPin:
          typeof raw.settings.parentPin === 'string' &&
          /^\d{4}$/.test(raw.settings.parentPin)
            ? raw.settings.parentPin
            : null,
        shootsPerMinute:
          typeof raw.settings.shootsPerMinute === 'number' &&
          raw.settings.shootsPerMinute > 0
            ? raw.settings.shootsPerMinute
            : defaults.settings.shootsPerMinute,
        childName:
          typeof raw.settings.childName === 'string' &&
          raw.settings.childName.trim()
            ? raw.settings.childName.trim()
            : defaults.settings.childName,
      }
    : defaults.settings

  return {
    version: DATA_VERSION,
    categories: mergedCategories,
    sessions,
    activeSession,
    dailyGoals: dailyGoals.length ? dailyGoals : defaults.dailyGoals,
    settings,
  }
}

function isValidCategory(value: unknown): value is Category {
  if (!isObject(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.emoji === 'string' &&
    typeof value.color === 'string' &&
    typeof value.builtin === 'boolean' &&
    typeof value.archived === 'boolean'
  )
}

function isValidSession(value: unknown): boolean {
  if (!isObject(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.categoryId === 'string' &&
    typeof value.startTimestamp === 'number' &&
    typeof value.endTimestamp === 'number' &&
    typeof value.durationSeconds === 'number' &&
    typeof value.date === 'string'
  )
}

function isValidGoal(value: unknown): value is DailyGoal {
  if (!isObject(value)) return false
  return (
    typeof value.categoryId === 'string' &&
    typeof value.minutes === 'number' &&
    value.minutes >= 0
  )
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultData()
    return normalizeAppData(JSON.parse(raw))
  } catch {
    return createDefaultData()
  }
}

export function saveAppData(data: AppData): void {
  const payload: AppData = { ...data, version: DATA_VERSION }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
}

export function exportAppDataJson(data: AppData): string {
  return JSON.stringify({ ...data, version: DATA_VERSION }, null, 2)
}

export function importAppDataJson(json: string): AppData {
  return normalizeAppData(JSON.parse(json))
}
