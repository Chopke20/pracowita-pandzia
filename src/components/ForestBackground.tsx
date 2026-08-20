import { useMemo } from 'react'
import styles from './ForestBackground.module.css'

interface ForestBackgroundProps {
  /** Jedna łodyga bambusa za każdą pełną godzinę pracy */
  plantCount: number
}

interface Stalk {
  id: number
  left: number
  height: number
  scale: number
  tint: string
  flip: boolean
}

const TINTS = ['#5D7A6B', '#46604F', '#8FA89A']

function buildStalks(count: number): Stalk[] {
  return Array.from({ length: count }, (_, i) => {
    // Deterministyczny rozrzut — las wygląda tak samo po każdym odświeżeniu
    const seed = (i * 53 + 17) % 101
    return {
      id: i,
      left: 1 + ((seed * 11) % 97),
      height: 12 + (seed % 17),
      scale: 0.6 + (seed % 25) / 100,
      tint: TINTS[seed % TINTS.length],
      flip: seed % 2 === 0,
    }
  })
}

export function ForestBackground({ plantCount }: ForestBackgroundProps) {
  const stalks = useMemo(() => buildStalks(plantCount), [plantCount])

  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.mist} />
      <span className={styles.kanji}>集中</span>
      <div className={styles.ground} />
      {stalks.map((s) => (
        <svg
          key={s.id}
          className={styles.stalk}
          style={{
            left: `${s.left}%`,
            height: `${s.height}%`,
            transform: `scaleX(${s.flip ? -1 : 1}) scale(${s.scale})`,
          }}
          viewBox="0 0 40 160"
          preserveAspectRatio="xMidYMax meet"
        >
          <g stroke="#2F3742" strokeWidth="2.5" strokeLinejoin="round">
            <rect x="15" y="30" width="11" height="130" rx="5" fill={s.tint} />
            <line x1="15" y1="72" x2="26" y2="72" />
            <line x1="15" y1="112" x2="26" y2="112" />
            <ellipse cx="34" cy="44" rx="12" ry="6" fill={s.tint} />
            <ellipse cx="7" cy="26" rx="11" ry="5.5" fill={s.tint} />
            <ellipse cx="31" cy="14" rx="10" ry="5" fill={s.tint} />
          </g>
        </svg>
      ))}
    </div>
  )
}
