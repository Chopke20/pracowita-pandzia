import { useEffect, useState } from 'react'
import { ParentGate } from './components/ParentGate'
import { BadgesScreen } from './screens/BadgesScreen'
import { HomeScreen } from './screens/HomeScreen'
import { ParentDashboard } from './screens/ParentDashboard'
import { useAppStore } from './store/useAppStore'
import type { Screen } from './types'
import './styles/global.css'

function UpdateBanner() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const handler = () => setShow(true)
    window.addEventListener('pandzia:sw-update', handler)
    return () => window.removeEventListener('pandzia:sw-update', handler)
  }, [])

  if (!show) return null
  return (
    <div className="updateBanner" role="status">
      <span>Dostępna aktualizacja Pandzi.</span>
      <button type="button" onClick={() => window.location.reload()}>
        Odśwież
      </button>
    </div>
  )
}

export default function App() {
  const hydrate = useAppStore((s) => s.hydrate)
  const hydrated = useAppStore((s) => s.hydrated)
  const settings = useAppStore((s) => s.settings)
  const setParentPin = useAppStore((s) => s.setParentPin)

  const [screen, setScreen] = useState<Screen>('home')
  const [parentUnlocked, setParentUnlocked] = useState(false)
  const [showGate, setShowGate] = useState(false)

  useEffect(() => {
    hydrate()
  }, [hydrate])

  if (!hydrated) {
    return <div className="boot">Ładowanie Pandzi…</div>
  }

  const openParent = () => {
    if (parentUnlocked) {
      setScreen('parent')
      return
    }
    setShowGate(true)
  }

  return (
    <>
      <UpdateBanner />
      {screen === 'home' && (
        <HomeScreen
          onOpenBadges={() => setScreen('badges')}
          onOpenParent={openParent}
        />
      )}
      {screen === 'badges' && (
        <BadgesScreen onBack={() => setScreen('home')} />
      )}
      {screen === 'parent' && parentUnlocked && (
        <ParentDashboard
          onBack={() => {
            setScreen('home')
          }}
        />
      )}
      {showGate && (
        <ParentGate
          hasPin={Boolean(settings.parentPin)}
          expectedPin={settings.parentPin}
          onCancel={() => setShowGate(false)}
          onSetPin={setParentPin}
          onUnlock={() => {
            setParentUnlocked(true)
            setShowGate(false)
            setScreen('parent')
          }}
        />
      )}
    </>
  )
}
