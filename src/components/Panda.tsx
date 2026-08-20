import type { PandaMood } from '../types'
import styles from './Panda.module.css'

const base = import.meta.env.BASE_URL

const SRC: Record<PandaMood, string> = {
  idle: `${base}assets/pandzia/panda-idle.png`,
  working: `${base}assets/pandzia/panda-working.png`,
  celebrating: `${base}assets/pandzia/panda-celebrating.png`,
}

interface PandaProps {
  mood: PandaMood
}

export function Panda({ mood }: PandaProps) {
  return (
    <div className={`${styles.wrap} ${styles[mood]}`} aria-hidden="true">
      <img
        className={styles.img}
        src={SRC[mood]}
        alt=""
        width={320}
        height={280}
        draggable={false}
      />
    </div>
  )
}
