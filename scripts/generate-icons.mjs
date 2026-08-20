import sharp from 'sharp'
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dir = join(__dirname, '..', 'public', 'assets', 'pandzia')
const svg = readFileSync(join(dir, 'app-icon.svg'))

async function make(size, name) {
  await sharp(svg).resize(size, size).png().toFile(join(dir, name))
  console.log('wrote', name)
}

const maskableSvg = `
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" fill="#5FA34D"/>
  <g transform="translate(256,256) scale(0.72) translate(-256,-256)">
    <g opacity="0.35">
      <rect x="40" y="0" width="18" height="512" fill="#4C8A3E"/>
      <rect x="454" y="0" width="18" height="512" fill="#4C8A3E"/>
    </g>
    <ellipse cx="256" cy="290" rx="160" ry="148" fill="#FFFFFF"/>
    <ellipse cx="140" cy="195" rx="56" ry="56" fill="#3A3A3A"/>
    <ellipse cx="372" cy="195" rx="56" ry="56" fill="#3A3A3A"/>
    <ellipse cx="140" cy="200" rx="30" ry="30" fill="#FFFFFF"/>
    <ellipse cx="372" cy="200" rx="30" ry="30" fill="#FFFFFF"/>
    <ellipse cx="140" cy="203" rx="14" ry="15" fill="#3A3A3A"/>
    <ellipse cx="372" cy="203" rx="14" ry="15" fill="#3A3A3A"/>
    <ellipse cx="256" cy="300" rx="32" ry="24" fill="#3A3A3A"/>
    <path d="M 216 330 Q 256 354 296 330" stroke="#3A3A3A" stroke-width="8" fill="none" stroke-linecap="round"/>
    <ellipse cx="168" cy="400" rx="46" ry="38" fill="#3A3A3A"/>
    <ellipse cx="344" cy="400" rx="46" ry="38" fill="#3A3A3A"/>
    <ellipse cx="80" cy="290" rx="36" ry="46" fill="#3A3A3A" transform="rotate(-18 80 290)"/>
    <ellipse cx="432" cy="290" rx="36" ry="46" fill="#3A3A3A" transform="rotate(18 432 290)"/>
  </g>
</svg>
`

await make(192, 'icon-192.png')
await make(512, 'icon-512.png')
await make(180, 'apple-touch-icon.png')
writeFileSync(join(dir, 'icon-maskable-512.svg'), maskableSvg.trim() + '\n')
await sharp(Buffer.from(maskableSvg)).png().toFile(join(dir, 'icon-maskable-512.png'))
console.log('wrote icon-maskable-512.png')
