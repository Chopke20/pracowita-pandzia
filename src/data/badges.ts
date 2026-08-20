export interface BadgeDefinition {
  id: string
  name: string
  description: string
  /** Wymagana długość serii dni */
  streakDays: number
  emoji: string
}

export const BADGES: BadgeDefinition[] = [
  {
    id: 'streak-3',
    name: 'Uczeń dojo',
    description: '3 dni z rzędu z osiągniętym celem',
    streakDays: 3,
    emoji: '🌱',
  },
  {
    id: 'streak-7',
    name: 'Bambusowy tydzień',
    description: '7 dni z rzędu z osiągniętym celem',
    streakDays: 7,
    emoji: '🎋',
  },
  {
    id: 'streak-14',
    name: 'Wojownik skupienia',
    description: '14 dni z rzędu z osiągniętym celem',
    streakDays: 14,
    emoji: '🥋',
  },
  {
    id: 'streak-30',
    name: 'Mistrz Pandzi',
    description: '30 dni z rzędu z osiągniętym celem',
    streakDays: 30,
    emoji: '🏅',
  },
]

/** Kolory dobrane do ilustracji Pandzi: teal, drewno, stal, śliwka, złoto */
export const CUSTOM_CATEGORY_COLORS = [
  '#8A6E96',
  '#B5654F',
  '#5D7A6B',
  '#C08A4E',
  '#5A7796',
  '#D9A83C',
]

export const CUSTOM_CATEGORY_EMOJIS = [
  '🎹',
  '🎨',
  '🧩',
  '⚽',
  '🎸',
  '🧠',
  '📝',
  '🧪',
]
