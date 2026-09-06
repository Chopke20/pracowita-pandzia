import { create } from 'zustand'
import type {
  ActiveSession,
  AppData,
  Category,
  DailyGoal,
  Session,
  Settings,
} from '../types'
import {
  exportAppDataJson,
  importAppDataJson,
  loadAppData,
  saveAppData,
} from '../utils/storage'
import {
  createId,
  secondsBetween,
  toLocalDateKey,
} from '../utils/statistics'

interface AppStore extends AppData {
  hydrated: boolean
  hydrate: () => void
  persist: () => void

  startSession: (categoryId: string, startedAt?: number) => void
  stopSession: (endedAt?: number) => Session | null
  discardActiveSession: () => void
  continueActiveSession: () => void

  addCategory: (input: {
    name: string
    emoji: string
    color: string
  }) => Category | null
  updateCategory: (
    id: string,
    patch: Partial<Pick<Category, 'name' | 'emoji' | 'color'>>,
  ) => void
  archiveCategory: (id: string) => void
  removeCategory: (id: string) => void

  setDailyGoal: (categoryId: string, minutes: number) => void
  setParentPin: (pin: string) => void
  updateSettings: (patch: Partial<Settings>) => void

  updateSession: (
    id: string,
    patch: Partial<Pick<Session, 'categoryId' | 'durationSeconds' | 'date'>>,
  ) => void
  deleteSession: (id: string) => void
  /** Ręczny wpis rodzica (np. czytanie bez włączonej Pandzi). */
  addManualSession: (input: {
    categoryId: string
    date: string
    durationSeconds: number
  }) => Session | null

  exportJson: () => string
  importJson: (json: string) => void
  replaceData: (data: AppData) => void
}

function snapshot(state: AppStore): AppData {
  return {
    version: state.version,
    categories: state.categories,
    sessions: state.sessions,
    activeSession: state.activeSession,
    dailyGoals: state.dailyGoals,
    settings: state.settings,
  }
}

export const useAppStore = create<AppStore>((set, get) => ({
  ...loadAppData(),
  hydrated: false,

  hydrate: () => {
    const data = loadAppData()
    set({ ...data, hydrated: true })
  },

  persist: () => {
    saveAppData(snapshot(get()))
  },

  startSession: (categoryId, startedAt = Date.now()) => {
    const { activeSession, categories } = get()
    if (activeSession) return
    const cat = categories.find((c) => c.id === categoryId && !c.archived)
    if (!cat) return
    const next: ActiveSession = { categoryId, startedAt }
    set({ activeSession: next })
    get().persist()
  },

  stopSession: (endedAt = Date.now()) => {
    const { activeSession, sessions } = get()
    if (!activeSession) return null

    const durationSeconds = secondsBetween(activeSession.startedAt, endedAt)
    const session: Session = {
      id: createId('session'),
      categoryId: activeSession.categoryId,
      startTimestamp: activeSession.startedAt,
      endTimestamp: endedAt,
      durationSeconds,
      date: toLocalDateKey(endedAt),
    }

    set({
      activeSession: null,
      sessions: [session, ...sessions],
    })
    get().persist()
    return session
  },

  discardActiveSession: () => {
    set({ activeSession: null })
    get().persist()
  },

  continueActiveSession: () => {
    // Sesja już jest w store — tylko potwierdzenie UI
    get().persist()
  },

  addCategory: ({ name, emoji, color }) => {
    const trimmed = name.trim()
    if (!trimmed) return null
    const { categories } = get()
    const duplicate = categories.some(
      (c) => !c.archived && c.name.toLowerCase() === trimmed.toLowerCase(),
    )
    if (duplicate) return null

    const category: Category = {
      id: createId('cat'),
      name: trimmed,
      emoji,
      color,
      builtin: false,
      archived: false,
    }
    const goals = get().dailyGoals
    set({
      categories: [...categories, category],
      dailyGoals: [...goals, { categoryId: category.id, minutes: 15 }],
    })
    get().persist()
    return category
  },

  updateCategory: (id, patch) => {
    set({
      categories: get().categories.map((c) =>
        c.id === id ? { ...c, ...patch } : c,
      ),
    })
    get().persist()
  },

  archiveCategory: (id) => {
    const cat = get().categories.find((c) => c.id === id)
    if (!cat || cat.builtin) return
    set({
      categories: get().categories.map((c) =>
        c.id === id ? { ...c, archived: true } : c,
      ),
      dailyGoals: get().dailyGoals.filter((g) => g.categoryId !== id),
    })
    get().persist()
  },

  /** Usuwa własną kategorię z listy (historia sesji zostaje). */
  removeCategory: (id) => {
    get().archiveCategory(id)
  },

  setDailyGoal: (categoryId, minutes) => {
    const safe = Math.max(0, Math.floor(minutes))
    const goals = get().dailyGoals
    const exists = goals.some((g) => g.categoryId === categoryId)
    const dailyGoals: DailyGoal[] = exists
      ? goals.map((g) =>
          g.categoryId === categoryId ? { ...g, minutes: safe } : g,
        )
      : [...goals, { categoryId, minutes: safe }]
    set({ dailyGoals })
    get().persist()
  },

  setParentPin: (pin) => {
    if (!/^\d{4}$/.test(pin)) return
    set({ settings: { ...get().settings, parentPin: pin } })
    get().persist()
  },

  updateSettings: (patch) => {
    set({ settings: { ...get().settings, ...patch } })
    get().persist()
  },

  updateSession: (id, patch) => {
    set({
      sessions: get().sessions.map((s) => {
        if (s.id !== id) return s
        const next = { ...s, ...patch }
        if (patch.durationSeconds !== undefined) {
          next.durationSeconds = Math.max(0, Math.floor(patch.durationSeconds))
          next.endTimestamp = next.startTimestamp + next.durationSeconds * 1000
        }
        return next
      }),
    })
    get().persist()
  },

  deleteSession: (id) => {
    set({ sessions: get().sessions.filter((s) => s.id !== id) })
    get().persist()
  },

  addManualSession: ({ categoryId, date, durationSeconds }) => {
    const cat = get().categories.find((c) => c.id === categoryId && !c.archived)
    if (!cat) return null
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
    const seconds = Math.max(0, Math.floor(durationSeconds))
    if (seconds <= 0) return null

    // Timestampy syntetyczne w wybranym dniu — ważne do statystyk godzinowych
    const [y, m, d] = date.split('-').map(Number)
    const endTimestamp = new Date(y, m - 1, d, 12, 0, 0).getTime()
    const startTimestamp = endTimestamp - seconds * 1000
    const session: Session = {
      id: createId('manual'),
      categoryId,
      startTimestamp,
      endTimestamp,
      durationSeconds: seconds,
      date,
    }
    set({ sessions: [session, ...get().sessions] })
    get().persist()
    return session
  },

  exportJson: () => exportAppDataJson(snapshot(get())),

  importJson: (json) => {
    const data = importAppDataJson(json)
    set({ ...data })
    get().persist()
  },

  replaceData: (data) => {
    set({ ...data })
    get().persist()
  },
}))
