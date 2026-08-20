import sharp from 'sharp'
import { mkdirSync } from 'fs'

const src = 'C:/Users/PC/Desktop/Gemini_Generated_Image_yv3pk3yv3pk3yv3p.jfif'
const out = 'public/assets/pandzia/_debug'
mkdirSync(out, { recursive: true })

await sharp(src)
  .extract({ left: 700, top: 400, width: 760, height: 310 })
  .png()
  .toFile(`${out}/bottom-right.png`)

const crops = [
  [980, 440, 260, 240],
  [1050, 445, 240, 230],
  [1100, 450, 220, 220],
  [1000, 435, 250, 245],
  [1020, 448, 230, 220],
  [960, 430, 280, 260],
  [920, 420, 320, 280],
]

for (const [l, t, w, h] of crops) {
  await sharp(src)
    .extract({ left: l, top: t, width: w, height: h })
    .png()
    .toFile(`${out}/c-${l}-${t}.png`)
}
console.log('ok')
