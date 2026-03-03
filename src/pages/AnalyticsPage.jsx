import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabase'

const PIN = import.meta.env.VITE_ANALYTICS_PIN || '1234'
const STORAGE_KEY = 'trojstvo_analytics_unlocked'

function PinGate({ onUnlock }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (pin === PIN) {
      localStorage.setItem(STORAGE_KEY, 'true')
      onUnlock()
    } else {
      setError('Pogrešan PIN')
      setPin('')
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="bg-dark-card border border-dark-border rounded-lg p-6 w-full max-w-xs">
        <h2 className="text-lg font-semibold text-white mb-4 text-center">Analitika</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={pin}
            onChange={(e) => { setPin(e.target.value); setError('') }}
            placeholder="Unesi PIN..."
            className="w-full px-4 py-3 bg-dark-bg border border-dark-border rounded-lg
                     text-white text-center text-lg tracking-widest placeholder-gray-500
                     focus:border-gray-500 focus:outline-none"
            autoFocus
          />
          {error && <p className="text-accent-danger text-sm text-center">{error}</p>}
          <button
            type="submit"
            disabled={!pin}
            className="w-full py-2 bg-white hover:bg-gray-200 text-black font-medium
                     rounded-lg transition-colors disabled:opacity-50"
          >
            Otključaj
          </button>
        </form>
      </div>
    </div>
  )
}

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-dark-card border border-dark-border rounded-lg p-4">
      <p className="text-gray-400 text-xs uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-white mt-1">{value}</p>
      {sub && <p className="text-gray-500 text-xs mt-1">{sub}</p>}
    </div>
  )
}

function Bar({ label, value, max, color = 'bg-white', fullWidthLabel = false }) {
  const pct = max > 0 ? (value / max) * 100 : 0

  if (fullWidthLabel) {
    return (
      <div className="space-y-1">
        <div className="flex justify-between">
          <span className="text-sm text-gray-300 capitalize">{label}</span>
          <span className="text-sm text-gray-400">{value}</span>
        </div>
        <div className="bg-dark-border rounded-full h-3 overflow-hidden">
          <div className={`${color} h-3 rounded-full transition-all`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-gray-300 w-24 truncate capitalize">{label}</span>
      <div className="flex-1 bg-dark-border rounded-full h-4 overflow-hidden">
        <div className={`${color} h-4 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm text-gray-400 w-10 text-right">{value}</span>
    </div>
  )
}

function HourGrid({ data }) {
  const days = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned']
  const maxVal = Math.max(...Object.values(data), 1)

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[600px]">
        <div className="flex gap-0.5">
          <div className="w-10" />
          {Array.from({ length: 24 }, (_, h) => (
            <div key={h} className="flex-1 text-center text-[10px] text-gray-500">{h}</div>
          ))}
        </div>
        {days.map((day, dayIdx) => (
          <div key={day} className="flex gap-0.5 mt-0.5">
            <div className="w-10 text-xs text-gray-400 flex items-center">{day}</div>
            {Array.from({ length: 24 }, (_, h) => {
              const key = `${dayIdx}-${h}`
              const val = data[key] || 0
              const opacity = val > 0 ? 0.2 + (val / maxVal) * 0.8 : 0.05
              return (
                <div
                  key={h}
                  className="flex-1 aspect-square rounded-sm"
                  style={{ backgroundColor: `rgba(255,255,255,${opacity})` }}
                  title={`${day} ${h}:00 — ${val} events`}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AnalyticsPage() {
  const [unlocked, setUnlocked] = useState(() => localStorage.getItem(STORAGE_KEY) === 'true')
  const [period, setPeriod] = useState('7d')
  const [loading, setLoading] = useState(true)
  const [rawData, setRawData] = useState(null)
  const [excludedUsers, setExcludedUsers] = useState(new Set(['mladen']))

  const toggleUser = (name) => {
    setExcludedUsers(prev => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  const fetchStats = useCallback(async () => {
    setLoading(true)

    let since = null
    if (period === '7d') since = new Date(Date.now() - 7 * 86400000).toISOString()
    else if (period === '30d') since = new Date(Date.now() - 30 * 86400000).toISOString()

    // Fetch sessions
    let sessionsQuery = supabase
      .from('analytics_sessions')
      .select('*, user:users(name)')
    if (since) sessionsQuery = sessionsQuery.gte('started_at', since)
    const { data: sessions } = await sessionsQuery

    // Fetch events
    let eventsQuery = supabase
      .from('analytics_events')
      .select('*, user:users(name)')
    if (since) eventsQuery = eventsQuery.gte('created_at', since)
    const { data: events } = await eventsQuery

    // Collect all user names
    const allUsers = new Set()
    for (const s of (sessions || [])) allUsers.add(s.user?.name || 'unknown')
    for (const e of (events || [])) allUsers.add(e.user?.name || 'unknown')

    setRawData({ sessions: sessions || [], events: events || [], allUsers: [...allUsers].sort() })
    setLoading(false)
  }, [period])

  const stats = useMemo(() => {
    if (!rawData) return null

    const sessions = rawData.sessions.filter(s => !excludedUsers.has(s.user?.name || 'unknown'))
    const events = rawData.events.filter(e => !excludedUsers.has(e.user?.name || 'unknown'))

    // Session locations (most recent first)
    const sessionLocations = sessions
      .filter(s => s.city || s.country || s.ip)
      .sort((a, b) => new Date(b.started_at) - new Date(a.started_at))
      .slice(0, 30)
      .map(s => ({
        id: s.id,
        user: s.user?.name || '?',
        city: s.city,
        country: s.country,
        region: s.region,
        ip: s.ip,
        time: s.started_at,
      }))

    const userSessions = {}
    const userEvents = {}
    const userDurations = {}

    for (const s of sessions) {
      const name = s.user?.name || 'unknown'
      userSessions[name] = (userSessions[name] || 0) + 1
      userDurations[name] = (userDurations[name] || 0) + (s.duration_seconds || 0)
    }

    for (const e of events) {
      const name = e.user?.name || 'unknown'
      userEvents[name] = (userEvents[name] || 0) + 1
    }

    const pageViews = {}
    const eventTypeCounts = {}
    const hourGrid = {}
    const songClicks = {}
    const recentActivity = []

    for (const e of events) {
      eventTypeCounts[e.event_type] = (eventTypeCounts[e.event_type] || 0) + 1

      if (e.event_type === 'page_view' && e.event_data?.page) {
        const page = e.event_data.page
        pageViews[page] = (pageViews[page] || 0) + 1
      }

      if (e.event_type === 'song_click' && e.event_data?.song_name) {
        const key = `${e.event_data.author_name} - ${e.event_data.song_name}`
        songClicks[key] = (songClicks[key] || 0) + 1
      }

      if (e.event_type === 'youtube_play' && e.event_data?.title) {
        const key = e.event_data.title
        songClicks[key] = (songClicks[key] || 0) + 1
      }

      const dt = new Date(e.created_at)
      const dayOfWeek = (dt.getDay() + 6) % 7
      const hour = dt.getHours()
      const gridKey = `${dayOfWeek}-${hour}`
      hourGrid[gridKey] = (hourGrid[gridKey] || 0) + 1

      recentActivity.push({
        id: e.id,
        user: e.user?.name || '?',
        type: e.event_type,
        data: e.event_data,
        time: e.created_at,
      })
    }

    recentActivity.sort((a, b) => new Date(b.time) - new Date(a.time))
    const recent = recentActivity.slice(0, 50)

    const avgDurations = {}
    for (const [name, total] of Object.entries(userDurations)) {
      avgDurations[name] = Math.round(total / (userSessions[name] || 1))
    }

    return {
      userSessions,
      userEvents,
      avgDurations,
      pageViews,
      eventTypeCounts,
      hourGrid,
      songClicks,
      recent,
      sessionLocations,
      totalSessions: sessions.length,
      totalEvents: events.length,
    }
  }, [rawData, excludedUsers])

  useEffect(() => {
    if (unlocked) fetchStats()
  }, [unlocked, fetchStats])

  if (!unlocked) {
    return <PinGate onUnlock={() => setUnlocked(true)} />
  }

  if (loading || !stats) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-dark-card rounded-lg p-6 animate-pulse">
            <div className="h-6 bg-dark-border rounded w-1/3 mb-3" />
            <div className="h-10 bg-dark-border rounded w-1/2" />
          </div>
        ))}
      </div>
    )
  }

  const formatDuration = (seconds) => {
    if (seconds < 60) return `${seconds}s`
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`
    return `${Math.round(seconds / 3600)}h ${Math.round((seconds % 3600) / 60)}m`
  }

  const formatEventText = (item) => {
    const labels = {
      page_view: `otvorio ${item.data?.page || 'stranicu'}`,
      post_create: 'kreirao objavu',
      post_edit: 'uredio objavu',
      post_delete: 'obrisao objavu',
      comment_create: 'komentarisao',
      comment_edit: 'uredio komentar',
      comment_delete: 'obrisao komentar',
      favorite_toggle: `${item.data?.action === 'add' ? 'dodao u omiljene' : 'uklonio iz omiljenih'}${item.data?.title ? ` "${item.data.title}"` : ''}`,
      search: `pretražio "${item.data?.query || ''}"`,
      sort_change: `sortirao po ${item.data?.direction || ''}`,
      author_expand: `otvorio ${item.data?.author_name || 'autora'}`,
      song_click: `kliknuo pesmu ${item.data?.song_name || ''}`,
      author_reorder: 'preuredio autore',
      author_create: `dodao autora ${item.data?.author_name || ''}`,
      author_edit: `uredio autora ${item.data?.author_name || ''}`,
      playlist_create: `kreirao plejlistu (${item.data?.author_count || '?'} autora, ${item.data?.song_count || '?'} pesama)${item.data?.authors ? ` — ${item.data.authors}` : ''}`,
      export_rankings: 'eksportovao rangiranje',
      photo_view: 'pogledao fotografiju',
      photo_upload: 'dodao fotografiju',
      photo_delete: 'obrisao fotografiju',
      youtube_play: `pustio video${item.data?.title ? ` "${item.data.title}"` : ''}`,
      notification_click: 'kliknuo notifikaciju',
      notification_mark_all_read: 'označio sve kao pročitano',
      comment_section_toggle: item.data?.action === 'open' ? 'otvorio komentare' : 'zatvorio komentare',
      logout: 'odjavio se',
    }
    return labels[item.type] || item.type
  }

  const maxSessions = Math.max(...Object.values(stats.userSessions), 1)
  const maxEvents = Math.max(...Object.values(stats.eventTypeCounts), 1)
  const maxPageViews = Math.max(...Object.values(stats.pageViews), 1)
  const maxSongClicks = Math.max(...Object.values(stats.songClicks), 1)

  const sortedEventTypes = Object.entries(stats.eventTypeCounts)
    .sort(([, a], [, b]) => b - a)
  const sortedPages = Object.entries(stats.pageViews)
    .sort(([, a], [, b]) => b - a)
  const sortedSongs = Object.entries(stats.songClicks)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 15)

  return (
    <div className="space-y-8">
      {/* Header + filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-white">Analitika</h1>
        <div className="flex flex-wrap items-center gap-2">
          {/* User filter */}
          {rawData?.allUsers.length > 0 && (
            <div className="flex gap-1 bg-dark-card border border-dark-border rounded-lg p-1">
              {rawData.allUsers.map(name => (
                <button
                  key={name}
                  onClick={() => toggleUser(name)}
                  className={`px-3 py-1 text-sm rounded transition-colors capitalize ${
                    excludedUsers.has(name)
                      ? 'text-gray-600 line-through'
                      : 'bg-white text-black font-medium'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          {/* Period toggle */}
          <div className="flex gap-1 bg-dark-card border border-dark-border rounded-lg p-1">
            {['7d', '30d', 'all'].map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  period === p
                    ? 'bg-white text-black font-medium'
                    : 'text-gray-400 hover:text-white'
                }`}
            >
              {p === '7d' ? '7 dana' : p === '30d' ? '30 dana' : 'Sve'}
            </button>
          ))}
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Ukupno poseta" value={stats.totalSessions} />
        <StatCard label="Ukupno događaja" value={stats.totalEvents} />
        {Object.entries(stats.userSessions).map(([name, count]) => (
          <StatCard
            key={name}
            label={name}
            value={`${count} poseta`}
            sub={stats.avgDurations[name] ? `Prosečno ${formatDuration(stats.avgDurations[name])}` : null}
          />
        ))}
      </div>

      {/* Session locations */}
      {stats.sessionLocations.length > 0 && (
        <section className="bg-dark-card border border-dark-border rounded-lg p-4">
          <h2 className="text-sm font-semibold text-white mb-4">Lokacije sesija</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs uppercase border-b border-dark-border">
                  <th className="text-left py-2 pr-3">Korisnik</th>
                  <th className="text-left py-2 pr-3">Lokacija</th>
                  <th className="text-left py-2 pr-3">IP</th>
                  <th className="text-left py-2">Vreme</th>
                </tr>
              </thead>
              <tbody>
                {stats.sessionLocations.map(s => (
                  <tr key={s.id} className="border-b border-dark-border last:border-0">
                    <td className="py-2 pr-3 text-white capitalize font-medium">{s.user}</td>
                    <td className="py-2 pr-3 text-gray-300">
                      {[s.city, s.country].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="py-2 pr-3 text-gray-500 font-mono text-xs">{s.ip || '—'}</td>
                    <td className="py-2 text-gray-500 whitespace-nowrap">
                      {new Date(s.time).toLocaleString('sr-RS', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Visit frequency */}
      <section className="bg-dark-card border border-dark-border rounded-lg p-4">
        <h2 className="text-sm font-semibold text-white mb-4">Broj poseta po korisniku</h2>
        <div className="space-y-2">
          {Object.entries(stats.userSessions)
            .sort(([, a], [, b]) => b - a)
            .map(([name, count]) => (
              <Bar key={name} label={name} value={count} max={maxSessions} />
            ))}
        </div>
      </section>

      {/* Page popularity */}
      {sortedPages.length > 0 && (
        <section className="bg-dark-card border border-dark-border rounded-lg p-4">
          <h2 className="text-sm font-semibold text-white mb-4">Popularnost stranica</h2>
          <div className="space-y-2">
            {sortedPages.map(([page, count]) => (
              <Bar key={page} label={page} value={count} max={maxPageViews} />
            ))}
          </div>
        </section>
      )}

      {/* Most active hours */}
      <section className="bg-dark-card border border-dark-border rounded-lg p-4">
        <h2 className="text-sm font-semibold text-white mb-4">Najaktivniji sati</h2>
        <HourGrid data={stats.hourGrid} />
      </section>

      {/* Top interactions */}
      {sortedEventTypes.length > 0 && (
        <section className="bg-dark-card border border-dark-border rounded-lg p-4">
          <h2 className="text-sm font-semibold text-white mb-4">Najčešće interakcije</h2>
          <div className="space-y-2">
            {sortedEventTypes.map(([type, count]) => (
              <Bar key={type} label={type} value={count} max={maxEvents} />
            ))}
          </div>
        </section>
      )}

      {/* Top songs */}
      {sortedSongs.length > 0 && (
        <section className="bg-dark-card border border-dark-border rounded-lg p-4">
          <h2 className="text-sm font-semibold text-white mb-4">Najslušanije pesme</h2>
          <div className="space-y-2">
            {sortedSongs.map(([song, count]) => (
              <Bar key={song} label={song} value={count} max={maxSongClicks} fullWidthLabel />
            ))}
          </div>
        </section>
      )}

      {/* Recent activity */}
      <section className="bg-dark-card border border-dark-border rounded-lg p-4">
        <h2 className="text-sm font-semibold text-white mb-4">Nedavna aktivnost</h2>
        <div className="max-h-96 overflow-y-auto space-y-1">
          {stats.recent.length === 0 ? (
            <p className="text-gray-500 text-sm">Nema aktivnosti.</p>
          ) : (
            stats.recent.map((item) => (
              <div key={item.id} className="flex items-center gap-2 py-1.5 border-b border-dark-border last:border-0">
                <span className="text-sm text-white capitalize font-medium w-20 truncate">{item.user}</span>
                <span className="text-sm text-gray-400 flex-1 truncate">{formatEventText(item)}</span>
                <span className="text-xs text-gray-500 whitespace-nowrap">
                  {new Date(item.time).toLocaleString('sr-RS', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
