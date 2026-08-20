/** Typy domenowe aplikacji Pracowita Pandzia */

export type CategoryId = string

export interface Category {
  id: CategoryId
  name: string
  emoji: string
  color: string
  /** Kategorie wbudowane nie mogą zostać usunięte */
  builtin: boolean
  /** Zamiast usuwania kategorii z historią — archiwizacja */
  archived: boolean
}

export interface Session {
  id: string
  categoryId: CategoryId
  startTimestamp: number
  endTimestamp: number
  durationSeconds: number
  /** Lokalna data YYYY-MM-DD według urządzenia */
  date: string
}

export interface ActiveSession {
  categoryId: CategoryId
  startedAt: number
}

export interface DailyGoal {
  categoryId: CategoryId
  /** Cel w minutach */
  minutes: number
}

export interface Settings {
  /** PIN 4-cyfrowy rodzica; null = jeszcze nie ustawiony */
  parentPin: string | null
  /** Ile pędów za pełną zakończoną minutę */
  shootsPerMinute: number
  childName: string
}

export interface AppData {
  version: number
  categories: Category[]
  sessions: Session[]
  activeSession: ActiveSession | null
  dailyGoals: DailyGoal[]
  settings: Settings
}

export type Screen = 'home' | 'badges' | 'parent'

export type PandaMood = 'idle' | 'working' | 'celebrating'

export interface SpeechMessage {
  text: string
  kind: 'start' | 'progress' | 'stop' | 'goal'
}
