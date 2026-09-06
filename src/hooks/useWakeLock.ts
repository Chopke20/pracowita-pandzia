import { useEffect, useRef } from 'react'

/**
 * Trzyma ekran włączony, gdy `enabled` (np. podczas sesji).
 * Działa w Safari / iOS 16.4+ (także PWA). Po powrocie z tła
 * blokada jest zakładana ponownie. Nie chroni przed ręcznym
 * zablokowaniem ani przed przełączeniem na inną aplikację.
 */
export function useWakeLock(enabled: boolean) {
  const lockRef = useRef<WakeLockSentinel | null>(null)

  useEffect(() => {
    if (!enabled) {
      void lockRef.current?.release().catch(() => undefined)
      lockRef.current = null
      return
    }

    if (!('wakeLock' in navigator) || typeof navigator.wakeLock?.request !== 'function') {
      return
    }

    let cancelled = false

    const acquire = async () => {
      if (cancelled || document.visibilityState !== 'visible') return
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (cancelled) {
          void lock.release().catch(() => undefined)
          return
        }
        lockRef.current = lock
        lock.addEventListener('release', () => {
          if (lockRef.current === lock) lockRef.current = null
        })
      } catch {
        // Brak uprawnień / bateria / przeglądarka — cicho odpuszczamy
      }
    }

    void acquire()

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void acquire()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      void lockRef.current?.release().catch(() => undefined)
      lockRef.current = null
    }
  }, [enabled])
}
