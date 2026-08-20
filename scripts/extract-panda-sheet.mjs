import sharp from 'sharp'
import { mkdirSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SRC = 'C:/Users/PC/Desktop/Gemini_Generated_Image_ox367zox367zox36.jfif'
const outDir = join(__dirname, '..', 'public', 'assets', 'pandzia')
mkdirSync(outDir, { recursive: true })

const { data, info } = await sharp(SRC)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
const { width, height, channels } = info

/** Kolor tła arkusza (jednolity szary) */
const BG = [205, 204, 200]
/** Poniżej tej różnicy piksel to czyste tło */
const BG_TOL = 24
/** Powyżej tej różnicy piksel jest w pełni nieprzezroczysty */
const SOLID_TOL = 46

const diffFromBg = (i) =>
  Math.max(
    Math.abs(data[i] - BG[0]),
    Math.abs(data[i + 1] - BG[1]),
    Math.abs(data[i + 2] - BG[2]),
  )

const mask = new Uint8Array(width * height)
for (let p = 0; p < width * height; p++) {
  mask[p] = diffFromBg(p * channels) > BG_TOL ? 1 : 0
}

/** Etykietowanie komponentów spójnych (8-sąsiedztwo) */
const labels = new Int32Array(width * height).fill(-1)
const comps = []
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const seed = y * width + x
    if (!mask[seed] || labels[seed] >= 0) continue
    const id = comps.length
    labels[seed] = id
    const stack = [seed]
    let minX = x
    let maxX = x
    let minY = y
    let maxY = y
    let area = 0
    let minLuma = 255
    let maxWarm = -255
    while (stack.length) {
      const cur = stack.pop()
      const cx = cur % width
      const cy = (cur / width) | 0
      const i = cur * channels
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const luma = 0.299 * r + 0.587 * g + 0.114 * b
      if (luma < minLuma) minLuma = luma
      if (r - b > maxWarm) maxWarm = r - b
      area++
      if (cx < minX) minX = cx
      if (cx > maxX) maxX = cx
      if (cy < minY) minY = cy
      if (cy > maxY) maxY = cy
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx
          const ny = cy + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const ni = ny * width + nx
          if (!mask[ni] || labels[ni] >= 0) continue
          labels[ni] = id
          stack.push(ni)
        }
      }
    }
    comps.push({ id, minX, minY, maxX, maxY, area, minLuma, maxWarm })
  }
}

/** Pasy etykiet tekstowych w arkuszu — nic z nich nie bierzemy */
const LABEL_BANDS = [
  [0, 66],
  [402, 442],
  [670, height],
]
const inLabelBand = (c) =>
  LABEL_BANDS.some(([a, b]) => c.minY < b && c.maxY > a)

/**
 * Wycina jedną postać: największy komponent w regionie plus drobne satelity
 * (zzz, gwiazdki, konfetti). Odrzuca szare kanji tła i teksty etykiet.
 */
/**
 * Dekoracyjne kanji są idealnie neutralne (R=G=B). Strój Pandzi ma odcień
 * niebieskawy, futro kremowy, a bokken ciepły — wszystkie mają wyraźny rozrzut
 * kanałów, więc rozróżnienie po neutralności jest bezpieczne.
 */
function looksLikeKanji(i) {
  const r = data[i]
  const g = data[i + 1]
  const b = data[i + 2]
  const luma = 0.299 * r + 0.587 * g + 0.114 * b
  const spread = Math.max(r, g, b) - Math.min(r, g, b)
  return spread <= 10 && luma >= 55 && luma <= 216
}

async function extractFigure(
  name,
  region,
  { satellites = true, killZones = [] } = {},
) {
  const { x0, y0, x1, y1 } = region
  const inside = (c) =>
    c.minX >= x0 && c.maxX <= x1 && c.minY >= y0 && c.maxY <= y1

  const candidates = comps.filter((c) => inside(c) && !inLabelBand(c))
  if (!candidates.length) throw new Error(`brak komponentów dla ${name}`)

  const main = candidates.reduce((a, b) => (b.area > a.area ? b : a))
  const keep = new Set([main.id])

  // Satelity to drobiazgi należące do postaci: "zzz", gwiazdki, konfetti.
  // Przy pozie "pracuje" postać nie ma żadnych — wszystko wokół niej to
  // szare kanji dekorujące arkusz, więc satelitów tam nie zbieramy.
  if (satellites) {
    for (const c of candidates) {
      if (c.id === main.id) continue
      if (c.area < 40 || c.area > 900) continue
      const hasInk = c.minLuma < 112
      const isWarm = c.maxWarm > 40
      if (hasInk || isWarm) keep.add(c.id)
    }
  }

  const rw = x1 - x0 + 1
  const rh = y1 - y0 + 1
  const out = Buffer.alloc(rw * rh * 4)

  // Rdzeń: piksele należące do zachowanych komponentów
  const core = new Uint8Array(rw * rh)
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const sx = x + x0
      const sy = y + y0
      const srcIdx = sy * width + sx
      if (!keep.has(labels[srcIdx])) continue

      // Kanji stykające się z postacią (np. przez ostrze bokkena) trafiają do
      // tego samego komponentu. W wyznaczonych strefach usuwamy je po kolorze —
      // drewno miecza jest ciepłe i nasycone, więc zostaje.
      const killed = killZones.some(
        (z) =>
          sx >= z.x0 &&
          sx <= z.x1 &&
          sy >= z.y0 &&
          sy <= z.y1 &&
          looksLikeKanji(srcIdx * channels),
      )
      if (killed) continue

      core[y * rw + x] = 1
    }
  }

  // Miękka obwódka: piksele tła stykające się z rdzeniem dostają częściową alfę,
  // żeby po wycięciu nie było twardych, poszarpanych krawędzi.
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const di = (y * rw + x) * 4
      const si = ((y + y0) * width + (x + x0)) * channels
      const r = data[si]
      const g = data[si + 1]
      const b = data[si + 2]

      let alpha = 0
      if (core[y * rw + x]) {
        const d = diffFromBg(si)
        alpha = d >= SOLID_TOL ? 255 : Math.round((d / SOLID_TOL) * 255)
      } else {
        let touches = false
        for (let dy = -1; dy <= 1 && !touches; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx
            const ny = y + dy
            if (nx < 0 || ny < 0 || nx >= rw || ny >= rh) continue
            if (core[ny * rw + nx]) {
              touches = true
              break
            }
          }
        }
        if (touches) {
          const d = diffFromBg(si)
          alpha = Math.round(Math.min(1, d / BG_TOL) * 105)
        }
      }

      out[di] = r
      out[di + 1] = g
      out[di + 2] = b
      out[di + 3] = alpha
    }
  }

  const png = await sharp(out, { raw: { width: rw, height: rh, channels: 4 } })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 4 })
    .png({ compressionLevel: 9 })
    .toBuffer()

  await sharp(png).toFile(join(outDir, `${name}.png`))
  const m = await sharp(png).metadata()
  console.log(
    `${name}: ${m.width}x${m.height} (komponenty: ${keep.size}, główny area=${main.area})`,
  )
  return png
}

await extractFigure('panda-idle', { x0: 140, y0: 70, x1: 468, y1: 400 })
await extractFigure(
  'panda-working',
  { x0: 616, y0: 70, x1: 940, y1: 400 },
  {
    satellites: false,
    // Znak 作 po prawej stronie postaci dotyka ostrza bokkena
    killZones: [{ x0: 840, y0: 175, x1: 940, y1: 290 }],
  },
)
await extractFigure('panda-celebrating', { x0: 1046, y0: 68, x1: 1364, y1: 400 })
await extractFigure(
  'panda-wink',
  { x0: 380, y0: 446, x1: 660, y1: 669 },
  { satellites: false },
)

/**
 * Ikona aplikacji. Z arkusza bierzemy wnętrze kafla (bez ciemnej ramki i bez
 * narożników arkusza), odcinamy jednolite tło kafla i osadzamy samą głowę na
 * pełnym kwadracie — zaokrąglenie dokłada system.
 */
const ICON_TILE = { left: 833, top: 453, width: 209, height: 210 }
const INSET = 8
const iconRegion = {
  left: ICON_TILE.left + INSET,
  top: ICON_TILE.top + INSET,
  width: ICON_TILE.width - INSET * 2,
  height: ICON_TILE.height - INSET * 2,
}

const iconRaw = await sharp(SRC)
  .extract(iconRegion)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })

const iw = iconRaw.info.width
const ih = iconRaw.info.height
const ic = iconRaw.info.channels
const idata = iconRaw.data

/** Tło kafla: mediana pikseli z jego brzegu */
const edge = { r: [], g: [], b: [] }
for (let x = 0; x < iw; x++) {
  for (const y of [0, 1, ih - 2, ih - 1]) {
    const i = (y * iw + x) * ic
    edge.r.push(idata[i])
    edge.g.push(idata[i + 1])
    edge.b.push(idata[i + 2])
  }
}
const median = (a) => a.slice().sort((p, q) => p - q)[Math.floor(a.length / 2)]
const TILE_BG = [median(edge.r), median(edge.g), median(edge.b)]
console.log('tło kafla ikony:', TILE_BG)

const TILE_TOL = 30
const iconMask = new Uint8Array(iw * ih)
for (let p = 0; p < iw * ih; p++) {
  const i = p * ic
  const d = Math.max(
    Math.abs(idata[i] - TILE_BG[0]),
    Math.abs(idata[i + 1] - TILE_BG[1]),
    Math.abs(idata[i + 2] - TILE_BG[2]),
  )
  iconMask[p] = d > TILE_TOL ? 1 : 0
}

// Największy komponent wnętrza to głowa pandy
const iconLabels = new Int32Array(iw * ih).fill(-1)
let best = { id: -1, area: 0 }
let nextId = 0
for (let p = 0; p < iw * ih; p++) {
  if (!iconMask[p] || iconLabels[p] >= 0) continue
  const id = nextId++
  iconLabels[p] = id
  const stack = [p]
  let area = 0
  while (stack.length) {
    const cur = stack.pop()
    const cx = cur % iw
    const cy = (cur / iw) | 0
    area++
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx
        const ny = cy + dy
        if (nx < 0 || ny < 0 || nx >= iw || ny >= ih) continue
        const ni = ny * iw + nx
        if (!iconMask[ni] || iconLabels[ni] >= 0) continue
        iconLabels[ni] = id
        stack.push(ni)
      }
    }
  }
  if (area > best.area) best = { id, area }
}

const headBuf = Buffer.alloc(iw * ih * 4)
for (let p = 0; p < iw * ih; p++) {
  const si = p * ic
  const di = p * 4
  headBuf[di] = idata[si]
  headBuf[di + 1] = idata[si + 1]
  headBuf[di + 2] = idata[si + 2]
  headBuf[di + 3] = iconLabels[p] === best.id ? 255 : 0
}

const head = await sharp(headBuf, { raw: { width: iw, height: ih, channels: 4 } })
  .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 4 })
  .png()
  .toBuffer()
await sharp(head).toFile(join(outDir, 'panda-head.png'))
const headMeta = await sharp(head).metadata()
console.log(`panda-head.png: ${headMeta.width}x${headMeta.height}`)

/** Tło ikony — teal z opaski Pandzi */
const ICON_BG = '#5D7A6B'

async function writeIcon(size, filename, fill = 0.82) {
  const inner = Math.round(size * fill)
  const scaled = await sharp(head)
    .resize(inner, inner, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer()

  await sharp({
    create: { width: size, height: size, channels: 4, background: ICON_BG },
  })
    .composite([{ input: scaled, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(join(outDir, filename))
  console.log(`${filename}: ${size}x${size}`)
}

await writeIcon(192, 'icon-192.png')
await writeIcon(512, 'icon-512.png')
await writeIcon(180, 'apple-touch-icon.png')
// Maskable musi znieść obcięcie do okręgu — postać mieści się w 60% kadru
await writeIcon(512, 'icon-maskable-512.png', 0.6)

console.log('gotowe')
