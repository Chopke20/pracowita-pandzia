import { useCallback, useEffect, useRef, useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { secondsBetween } from '../utils/statistics'
import { useWakeLock } from './useWakeLock'

export type PendingResumeAction = 'ask' | null

/**
 * Niezawodny timer: czas z timestampów, interval tylko do odświeżania UI.
 */
export function useTimer() {
  const activeSession = useAppStore((s) => s.activeSession)
  const startSession = useAppStore((s) => s.startSession)
  const stopSession = useAppStore((s) => s.stopSession)
  const discardActiveSession = useAppStore((s) => s.discardActiveSession)
  const continueActiveSession = useAppStore((s) => s.continueActiveSession)

  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [pendingResume, setPendingResume] = useState<boolean>(false)
  const checkedResumeRef = useRef(false)

  const isRunning = Boolean(activeSession) && !pendingResume
  // iPad nie powinien sam gasnąć ekranu podczas liczenia czasu
  useWakeLock(isRunning)

  const recalculate = useCallback(() => {
    const active = useAppStore.getState().activeSession
    if (!active) {
      setElapsedSeconds(0)
      return 0
    }
    const seconds = secondsBetween(active.startedAt, Date.now())
    setElapsedSeconds(seconds)
    return seconds
  }, [])

  // Przy starcie aplikacji: jeśli jest aktywna sesja — zapytaj użytkownika
  useEffect(() => {
    if (checkedResumeRef.current) return
    checkedResumeRef.current = true
    const active = useAppStore.getState().activeSession
    if (active) {
      recalculate()
      setPendingResume(true)
    }
  }, [recalculate])

  // Interval tylko do odświeżania widoku
  useEffect(() => {
    if (!activeSession || pendingResume) {
      if (!activeSession) setElapsedSeconds(0)
      return
    }

    recalculate()
    const id = window.setInterval(recalculate, 1000)
    return () => window.clearInterval(id)
  }, [activeSession, pendingResume, recalculate])

  // Powrót z tła / zmiana widoczności
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        recalculate()
      }
    }
    const onFocus = () => recalculate()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', onFocus)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onFocus)
    }
  }, [recalculate])

  const start = useCallback(
    (categoryId: string) => {
      startSession(categoryId)
      setPendingResume(false)
      setElapsedSeconds(0)
    },
    [startSession],
  )

  const stop = useCallback(() => {
    const session = stopSession()
    setPendingResume(false)
    setElapsedSeconds(0)
    return session
  }, [stopSession])

  const resumeContinue = useCallback(() => {
    continueActiveSession()
    setPendingResume(false)
    recalculate()
  }, [continueActiveSession, recalculate])

  const resumeSave = useCallback(() => {
    const session = stopSession()
    setPendingResume(false)
    setElapsedSeconds(0)
    return session
  }, [stopSession])

  const resumeDiscard = useCallback(() => {
    discardActiveSession()
    setPendingResume(false)
    setElapsedSeconds(0)
  }, [discardActiveSession])

  return {
    isRunning,
    hasActiveSession: Boolean(activeSession),
    activeSession,
    elapsedSeconds,
    pendingResume,
    start,
    stop,
    resumeContinue,
    resumeSave,
    resumeDiscard,
    recalculate,
  }
}
