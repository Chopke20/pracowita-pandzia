import sharp from 'sharp'
import { mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dir = join(__dirname, '..', 'public', 'assets', 'pandzia')
mkdirSync(join(__dirname, '..', 'shots'), { recursive: true })

const names = [
  'panda-idle',
  'panda-working',
  'panda-celebrating',
  'panda-wink',
]

const CELL = 340
const tiles = []
for (let i = 0; i < names.length; i++) {
  const buf = await sharp(join(dir, `${names[i]}.png`))
    .resize(CELL - 20, CELL - 20, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer()
  tiles.push({ input: buf, left: i * CELL + 10, top: 10 })
}

await sharp({
  create: {
    width: CELL * names.length,
    height: CELL,
    channels: 4,
    background: '#FF00FF',
  },
})
  .composite(tiles)
  .png()
  .toFile(join(__dirname, '..', 'shots', 'verify-assets.png'))

console.log('shots/verify-assets.png')
