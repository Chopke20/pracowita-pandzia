/** Komunikaty Pandzi — łatwe do edycji */

export const startMessages: Record<string, string[]> = {
  reading: [
    'Otwieramy zwój wiedzy! Pandzia czyta z Tobą.',
    'Cisza w dojo — czas na książkę.',
    'Czytamy razem. Pandzia słucha uważnie!',
    'Każda strona to krok mistrza.',
    'Skupienie i książka — zaczynamy!',
  ],
  lessons: [
    'Do dzieła! Pandzia trzyma kciuki.',
    'Trening umysłu zaczyna się teraz.',
    'Skupienie jak panda przy bambusie!',
    'Razem damy radę — zaczynamy lekcje.',
    'Pandzia wierzy w Ciebie. Do pracy!',
  ],
  practice: [
    'Rozgrzewka! Pandzia ćwiczy razem z Tobą.',
    'Ruszamy ciało i umysł — hop!',
    'Trening czyni mistrza.',
    'Do dzieła! Pandzia kibicuje.',
    'Postawa gotowa — ćwiczymy!',
  ],
  default: [
    'Do dzieła! Pandzia trzyma kciuki.',
    'Trening zaczyna się teraz.',
    'Skupienie włączone — zaczynamy!',
    'Pandzia jest gotowa. A Ty?',
    'Spokojnie i po kolei. Start!',
  ],
}

export const progressMessages = [
  'Już {minutes} minut skupienia! Tak trzymaj.',
  '{minutes} minut za Tobą — Pandzia jest dumna!',
  '{minutes} minut. Bambus rośnie razem z Tobą.',
  'Mocne {minutes} minut! Nie zwalniaj.',
]

export const stopMessages = [
  'Brawo {name}! Zapisane. Zdobywasz {shoots} pędów.',
  'Koniec treningu! {name}, {shoots} pędów w skarbcu.',
  'Świetna robota, {name}! Pandzia zapisuje {shoots} pędów.',
]

export const goalMessages = [
  'Cel dnia zdobyty! Pandzia świętuje!',
  'Udało się! Dzienny cel zaliczony.',
  'Brawo! Cel osiągnięty — mistrzowska forma!',
]

export function pickRandom(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)] ?? list[0] ?? ''
}

export function getStartMessage(categoryId: string): string {
  const pool = startMessages[categoryId] ?? startMessages.default
  return pickRandom(pool)
}

export function getProgressMessage(minutes: number): string {
  return pickRandom(progressMessages).replace('{minutes}', String(minutes))
}

export function getStopMessage(
  name: string,
  shoots: number,
): string {
  return pickRandom(stopMessages)
    .replace('{name}', name)
    .replace('{shoots}', String(shoots))
}

export function getGoalMessage(): string {
  return pickRandom(goalMessages)
}
