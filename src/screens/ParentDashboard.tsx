import { useMemo, useRef, useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  categoryTotalsFromBuckets,
  formatMinutesLabel,
  STATS_RANGE_META,
  statsBucketsForRange,
  sumBucketSeconds,
  toLocalDateKey,
  type StatsRange,
} from '../utils/statistics'
import styles from './ParentDashboard.module.css'

interface ParentDashboardProps {
  onBack: () => void
}

const RANGE_TABS: { id: StatsRange; label: string }[] = [
  { id: 'day', label: 'Dzień' },
  { id: 'week', label: 'Tydzień' },
  { id: 'month', label: 'Miesiąc' },
  { id: 'year', label: 'Rok' },
]

export function ParentDashboard({ onBack }: ParentDashboardProps) {
  const categories = useAppStore((s) => s.categories)
  const sessions = useAppStore((s) => s.sessions)
  const dailyGoals = useAppStore((s) => s.dailyGoals)
  const settings = useAppStore((s) => s.settings)
  const setDailyGoal = useAppStore((s) => s.setDailyGoal)
  const archiveCategory = useAppStore((s) => s.archiveCategory)
  const updateCategory = useAppStore((s) => s.updateCategory)
  const deleteSession = useAppStore((s) => s.deleteSession)
  const updateSession = useAppStore((s) => s.updateSession)
  const exportJson = useAppStore((s) => s.exportJson)
  const importJson = useAppStore((s) => s.importJson)
  const updateSettings = useAppStore((s) => s.updateSettings)

  const [statsRange, setStatsRange] = useState<StatsRange>('week')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editMinutes, setEditMinutes] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const activeCategories = categories.filter((c) => !c.archived)
  const todayKey = useMemo(() => toLocalDateKey(Date.now()), [])

  const buckets = useMemo(
    () => statsBucketsForRange(statsRange, sessions, activeCategories, todayKey),
    [statsRange, sessions, activeCategories, todayKey],
  )
  const rangeTotal = sumBucketSeconds(buckets)
  const maxSeconds = Math.max(1, ...buckets.map((b) => b.totalSeconds))
  const byCategory = useMemo(
    () => categoryTotalsFromBuckets(buckets, activeCategories),
    [buckets, activeCategories],
  )
  const chartBuckets =
    statsRange === 'day'
      ? buckets.filter((b) => b.totalSeconds > 0)
      : buckets
  const chartMax = Math.max(
    1,
    ...chartBuckets.map((b) => b.totalSeconds),
    maxSeconds,
  )
  const meta = STATS_RANGE_META[statsRange]
  const visibleBars = statsRange === 'day' ? chartBuckets : buckets

  const filteredSessions = sessions.filter(
    (s) => filterCategory === 'all' || s.categoryId === filterCategory,
  )

  const categoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? id

  const downloadBackup = () => {
    const blob = new Blob([exportJson()], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pandzia-backup-${todayKey}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const onImportFile = async (file: File) => {
    try {
      const text = await file.text()
      importJson(text)
      alert('Kopia wczytana.')
    } catch {
      alert('Nie udało się wczytać pliku.')
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Panel rodzica</h1>
        <button type="button" className={styles.back} onClick={onBack}>
          Wróć do Pandzi
        </button>
      </header>

      <section className={styles.section}>
        <h2>{meta.title}</h2>
        <div className={styles.rangeTabs} role="tablist" aria-label="Zakres">
          {RANGE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statsRange === tab.id}
              className={
                statsRange === tab.id ? styles.rangeTabActive : styles.rangeTab
              }
              onClick={() => setStatsRange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className={styles.rangeTotal}>
          Razem: <strong>{formatMinutesLabel(rangeTotal)}</strong>
        </p>

        <div
          className={`${styles.chart} ${
            statsRange === 'month' || statsRange === 'day'
              ? styles.chartDense
              : ''
          }`}
        >
          {visibleBars.length === 0 && (
            <p className={styles.emptyChart}>Brak aktywności w tym zakresie.</p>
          )}
          {visibleBars.map((bucket) => (
            <div key={bucket.key} className={styles.barCol}>
              <span className={styles.barValue}>
                {formatMinutesLabel(bucket.totalSeconds)}
              </span>
              <div className={styles.barTrack}>
                <div
                  className={styles.barFill}
                  style={{
                    height: `${Math.round(
                      (bucket.totalSeconds / chartMax) * 100,
                    )}%`,
                  }}
                />
              </div>
              <span className={styles.barLabel}>{bucket.label}</span>
            </div>
          ))}
        </div>
        <p className={styles.chartNote}>{meta.note}</p>

        {byCategory.length > 0 && (
          <>
            <h3 className={styles.subheading}>Według kategorii</h3>
            <ul className={styles.dayList}>
              {byCategory.map((row) => {
                const cat = activeCategories.find((c) => c.id === row.categoryId)
                return (
                  <li key={row.categoryId}>
                    <strong>
                      {cat?.emoji} {cat?.name ?? row.categoryId}
                    </strong>
                    : {formatMinutesLabel(row.totalSeconds)}
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {statsRange !== 'day' && (
          <>
            <h3 className={styles.subheading}>Szczegóły</h3>
            <ul className={`${styles.dayList} ${styles.detailList}`}>
              {buckets
                .filter((b) => b.totalSeconds > 0)
                .map((bucket) => (
                  <li key={`list-${bucket.key}`}>
                    <strong>{bucket.key}</strong>:{' '}
                    {formatMinutesLabel(bucket.totalSeconds)}
                  </li>
                ))}
              {buckets.every((b) => b.totalSeconds === 0) && (
                <li>Brak zapisanych minut.</li>
              )}
            </ul>
          </>
        )}
      </section>

      <section className={styles.section}>
        <h2>Cele dzienne (minuty)</h2>
        <div className={styles.goals}>
          {activeCategories.map((cat) => {
            const goal =
              dailyGoals.find((g) => g.categoryId === cat.id)?.minutes ?? 0
            return (
              <label key={cat.id} className={styles.goalRow}>
                <span>
                  {cat.emoji} {cat.name}
                </span>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={goal}
                  onChange={(e) =>
                    setDailyGoal(cat.id, Number(e.target.value) || 0)
                  }
                />
              </label>
            )
          })}
        </div>
      </section>

      <section className={styles.section}>
        <h2>Kategorie</h2>
        <ul className={styles.catList}>
          {activeCategories.map((cat) => (
            <li key={cat.id}>
              <span>
                {cat.emoji} {cat.name}
                {cat.builtin ? ' (wbudowana)' : ''}
              </span>
              {!cat.builtin && (
                <div className={styles.rowActions}>
                  <button
                    type="button"
                    onClick={() => {
                      const name = prompt('Nowa nazwa', cat.name)
                      if (name?.trim()) {
                        updateCategory(cat.id, { name: name.trim() })
                      }
                    }}
                  >
                    Edytuj
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        confirm(
                          `Usunąć kategorię „${cat.name}”? Historia sesji zostanie.`,
                        )
                      ) {
                        archiveCategory(cat.id)
                      }
                    }}
                  >
                    Usuń
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Historia sesji</h2>
        <label className={styles.filter}>
          Filtr
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="all">Wszystkie</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
                {c.archived ? ' (arch.)' : ''}
              </option>
            ))}
          </select>
        </label>
        <ul className={styles.sessionList}>
          {filteredSessions.length === 0 && <li>Brak sesji.</li>}
          {filteredSessions.slice(0, 50).map((s) => (
            <li key={s.id}>
              <div>
                <strong>
                  {s.date} · {categoryName(s.categoryId)}
                </strong>
                <div>{formatMinutesLabel(s.durationSeconds)}</div>
              </div>
              <div className={styles.rowActions}>
                {editingId === s.id ? (
                  <>
                    <input
                      type="number"
                      min={0}
                      value={editMinutes}
                      onChange={(e) => setEditMinutes(e.target.value)}
                      aria-label="Minuty"
                      className={styles.editInput}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const mins = Math.max(0, Number(editMinutes) || 0)
                        updateSession(s.id, {
                          durationSeconds: mins * 60,
                        })
                        setEditingId(null)
                      }}
                    >
                      OK
                    </button>
                    <button type="button" onClick={() => setEditingId(null)}>
                      Anuluj
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(s.id)
                        setEditMinutes(
                          String(Math.floor(s.durationSeconds / 60)),
                        )
                      }}
                    >
                      Edytuj
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Usunąć tę sesję?')) deleteSession(s.id)
                      }}
                    >
                      Usuń
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Ustawienia i kopia</h2>
        <label className={styles.goalRow}>
          <span>Imię dziecka</span>
          <input
            type="text"
            value={settings.childName}
            onChange={(e) => updateSettings({ childName: e.target.value })}
          />
        </label>
        <label className={styles.goalRow}>
          <span>Pędy / minutę</span>
          <input
            type="number"
            min={1}
            max={10}
            value={settings.shootsPerMinute}
            onChange={(e) =>
              updateSettings({
                shootsPerMinute: Math.max(1, Number(e.target.value) || 1),
              })
            }
          />
        </label>
        <div className={styles.backup}>
          <button type="button" onClick={downloadBackup}>
            Eksportuj JSON
          </button>
          <button type="button" onClick={() => fileRef.current?.click()}>
            Importuj JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void onImportFile(file)
              e.target.value = ''
            }}
          />
        </div>
        <p className={styles.note}>
          Dane są tylko lokalnie (localStorage). Eksportuj kopię regularnie —
          czyszczenie danych Safari / PWA może je usunąć.
        </p>
      </section>
    </div>
  )
}
