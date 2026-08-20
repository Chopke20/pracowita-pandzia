import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const shotDir = join(__dirname, '..', 'shots')
mkdirSync(shotDir, { recursive: true })

const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'shell',
  args: ['--no-sandbox', '--hide-scrollbars'],
})

/** Dane demonstracyjne: 12 dni historii, żeby ocenić paski, las i odznaki */
function demoData() {
  const cats = ['reading', 'lessons', 'practice']
  const sessions = []
  const now = new Date()
  for (let d = 0; d < 12; d++) {
    const day = new Date(now)
    day.setDate(day.getDate() - d)
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
    for (let s = 0; s < 2; s++) {
      const minutes = 14 + ((d * 7 + s * 11) % 26)
      const end = day.getTime() - s * 3600_000
      sessions.push({
        id: `demo-${d}-${s}`,
        categoryId: cats[(d + s) % cats.length],
        startTimestamp: end - minutes * 60_000,
        endTimestamp: end,
        durationSeconds: minutes * 60,
        date: key,
      })
    }
  }
  return {
    version: 1,
    categories: [],
    sessions,
    activeSession: null,
    dailyGoals: [
      { categoryId: 'reading', minutes: 20 },
      { categoryId: 'lessons', minutes: 30 },
      { categoryId: 'practice', minutes: 15 },
    ],
    settings: { parentPin: '1234', shootsPerMinute: 1, childName: 'Feliks' },
  }
}

async function shot(name, { width, height, prepare, seed = false }) {
  const page = await browser.newPage()
  await page.setViewport({ width, height, deviceScaleFactor: 2 })
  // Każdy zrzut startuje ze znanego stanu — inaczej sesja z poprzedniego
  // ujęcia zostaje w localStorage i wyskakuje modal wznowienia.
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.evaluate(
    (payload) => {
      localStorage.clear()
      if (payload) {
        localStorage.setItem('pracowita-pandzia-v1', JSON.stringify(payload))
      }
    },
    seed ? demoData() : null,
  )
  await page.goto(BASE, { waitUntil: 'networkidle2' })
  if (prepare) await prepare(page)
  await new Promise((r) => setTimeout(r, 600))
  await page.screenshot({ path: join(shotDir, `${name}.png`) })
  console.log(name)
  await page.close()
}

// iPad w pionie — docelowe urządzenie
await shot('ipad-home', { width: 820, height: 1180 })

// Timer uruchomiony
await shot('ipad-running', {
  width: 820,
  height: 1180,
  prepare: async (page) => {
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find(
        (b) => b.textContent?.trim().toLowerCase() === 'start',
      )
      btn?.click()
    })
    await new Promise((r) => setTimeout(r, 1200))
  },
})

// Widok z historią: wypełnione cele, bambusy w tle
await shot('ipad-seeded', { width: 820, height: 1180, seed: true })

// Ekran odznak
await shot('ipad-badges', {
  width: 820,
  height: 1180,
  seed: true,
  prepare: async (page) => {
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === 'Odznaki',
      )
      btn?.click()
    })
  },
})

// Panel rodzica po odblokowaniu PIN-em
await shot('ipad-parent', {
  width: 820,
  height: 1180,
  seed: true,
  prepare: async (page) => {
    await page.evaluate(() => {
      document
        .querySelector('button[aria-label="Panel rodzica"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    await new Promise((r) => setTimeout(r, 300))
    for (const digit of ['1', '2', '3', '4']) {
      await page.evaluate((d) => {
        const btn = [...document.querySelectorAll('button')].find(
          (b) => b.textContent?.trim() === d,
        )
        btn?.click()
      }, digit)
    }
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === 'Odblokuj',
      )
      btn?.click()
    })
    await new Promise((r) => setTimeout(r, 400))
  },
})

// Bramka PIN
await shot('ipad-gate', {
  width: 820,
  height: 1180,
  prepare: async (page) => {
    await page.evaluate(() => {
      document
        .querySelector('button[aria-label="Panel rodzica"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
  },
})

// Telefon — sprawdzenie ciasnego widoku
await shot('phone-home', { width: 390, height: 844 })

// Szeroki desktop — czy kolumna nie rozjeżdża się
await shot('desktop-home', { width: 1440, height: 900 })

await browser.close()
console.log('gotowe')
