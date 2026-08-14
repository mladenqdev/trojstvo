import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { computeStats, EVENT_LABELS } from '../lib/analyticsStats'
import { displayName } from '../lib/users'
import PinGate, { STORAGE_KEY } from '../components/analytics/PinGate'
import StatCard from '../components/analytics/StatCard'
import Bar from '../components/analytics/Bar'
import HourGrid from '../components/analytics/HourGrid'

// Row caps — the dashboard only ever shows aggregates of the most recent rows
const EVENTS_LIMIT = 20000
const SESSIONS_LIMIT = 5000

const formatDuration = (seconds) => {
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  return `${Math.round(seconds / 3600)}h ${Math.round((seconds % 3600) / 60)}m`
}

const formatEventText = (item) => {
  const label = EVENT_LABELS[item.type]
  if (typeof label === 'function') return label(item)
  return label || item.type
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

    // Fetch sessions (newest first, capped)
    let sessionsQuery = supabase
      .from('analytics_sessions')
      .select('*, user:users(name)')
      .order('started_at', { ascending: false })
      .limit(SESSIONS_LIMIT)
    if (since) sessionsQuery = sessionsQuery.gte('started_at', since)
    const { data: sessions } = await sessionsQuery

    // Fetch events (newest first, capped)
    let eventsQuery = supabase
      .from('analytics_events')
      .select('*, user:users(name)')
      .order('created_at', { ascending: false })
      .limit(EVENTS_LIMIT)
    if (since) eventsQuery = eventsQuery.gte('created_at', since)
    const { data: events } = await eventsQuery

    // Collect all user names
    const allUsers = new Set()
    for (const s of (sessions || [])) allUsers.add(s.user?.name || 'unknown')
    for (const e of (events || [])) allUsers.add(e.user?.name || 'unknown')

    setRawData({
      sessions: sessions || [],
      events: events || [],
      allUsers: [...allUsers].sort(),
      sessionsCapped: (sessions || []).length === SESSIONS_LIMIT,
      eventsCapped: (events || []).length === EVENTS_LIMIT,
    })
    setLoading(false)
  }, [period])

  const stats = useMemo(() => computeStats(rawData, excludedUsers), [rawData, excludedUsers])

  const derived = useMemo(() => {
    if (!stats) return null

    return {
      maxSessions: Math.max(...Object.values(stats.userSessions), 1),
      maxEvents: Math.max(...Object.values(stats.eventTypeCounts), 1),
      maxPageViews: Math.max(...Object.values(stats.pageViews), 1),
      maxSongClicks: Math.max(...Object.values(stats.songClicks), 1),
      sortedUserSessions: Object.entries(stats.userSessions)
        .sort(([, a], [, b]) => b - a),
      sortedEventTypes: Object.entries(stats.eventTypeCounts)
        .sort(([, a], [, b]) => b - a),
      sortedPages: Object.entries(stats.pageViews)
        .sort(([, a], [, b]) => b - a),
      sortedSongs: Object.entries(stats.songClicks)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 15),
    }
  }, [stats])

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

  const {
    maxSessions,
    maxEvents,
    maxPageViews,
    maxSongClicks,
    sortedUserSessions,
    sortedEventTypes,
    sortedPages,
    sortedSongs,
  } = derived

  return (
    <div className="space-y-8">
      {/* Header + filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-white">Аналитика</h1>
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
                  {displayName(name)}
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
                {p === '7d' ? '7 дана' : p === '30d' ? '30 дана' : 'Све'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cap notice */}
      {(rawData?.eventsCapped || rawData?.sessionsCapped) && (
        <div className="text-gray-500 text-xs space-y-1">
          {rawData.eventsCapped && (
            <p>Приказано последњих {EVENTS_LIMIT} догађаја, старији нису укључени.</p>
          )}
          {rawData.sessionsCapped && (
            <p>Приказано последњих {SESSIONS_LIMIT} посета, старије нису укључене.</p>
          )}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Укупно посета" value={stats.totalSessions} />
        <StatCard label="Укупно догађаја" value={stats.totalEvents} />
        {Object.entries(stats.userSessions).map(([name, count]) => (
          <StatCard
            key={name}
            label={displayName(name)}
            value={`${count} посета`}
            sub={stats.avgDurations[name] ? `Просечно ${formatDuration(stats.avgDurations[name])}` : null}
          />
        ))}
      </div>

      {/* Session locations */}
      {stats.sessionLocations.length > 0 && (
        <section className="bg-dark-card border border-dark-border rounded-lg p-4">
          <h2 className="text-sm font-semibold text-white mb-4">Локације сесија</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs uppercase border-b border-dark-border">
                  <th className="text-left py-2 pr-3">Корисник</th>
                  <th className="text-left py-2 pr-3">Локација</th>
                  <th className="text-left py-2 pr-3">IP</th>
                  <th className="text-left py-2">Време</th>
                </tr>
              </thead>
              <tbody>
                {stats.sessionLocations.map(s => (
                  <tr key={s.id} className="border-b border-dark-border last:border-0">
                    <td className="py-2 pr-3 text-white font-medium">{displayName(s.user)}</td>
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
        <h2 className="text-sm font-semibold text-white mb-4">Број посета по кориснику</h2>
        <div className="space-y-2">
          {sortedUserSessions.map(([name, count]) => (
            <Bar key={name} label={displayName(name)} value={count} max={maxSessions} />
          ))}
        </div>
      </section>

      {/* Page popularity */}
      {sortedPages.length > 0 && (
        <section className="bg-dark-card border border-dark-border rounded-lg p-4">
          <h2 className="text-sm font-semibold text-white mb-4">Популарност страница</h2>
          <div className="space-y-2">
            {sortedPages.map(([page, count]) => (
              <Bar key={page} label={page} value={count} max={maxPageViews} />
            ))}
          </div>
        </section>
      )}

      {/* Most active hours */}
      <section className="bg-dark-card border border-dark-border rounded-lg p-4">
        <h2 className="text-sm font-semibold text-white mb-4">Најактивнији сати</h2>
        <HourGrid data={stats.hourGrid} />
      </section>

      {/* Top interactions */}
      {sortedEventTypes.length > 0 && (
        <section className="bg-dark-card border border-dark-border rounded-lg p-4">
          <h2 className="text-sm font-semibold text-white mb-4">Најчешће интеракције</h2>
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
          <h2 className="text-sm font-semibold text-white mb-4">Најслушаније песме</h2>
          <div className="space-y-2">
            {sortedSongs.map(([song, count]) => (
              <Bar key={song} label={song} value={count} max={maxSongClicks} fullWidthLabel />
            ))}
          </div>
        </section>
      )}

      {/* Recent activity */}
      <section className="bg-dark-card border border-dark-border rounded-lg p-4">
        <h2 className="text-sm font-semibold text-white mb-4">Недавна активност</h2>
        <div className="max-h-96 overflow-y-auto space-y-1">
          {stats.recent.length === 0 ? (
            <p className="text-gray-500 text-sm">Нема активности.</p>
          ) : (
            stats.recent.map((item) => (
              <div key={item.id} className="flex items-center gap-2 py-1.5 border-b border-dark-border last:border-0">
                <span className="text-sm text-white font-medium w-20 truncate">{displayName(item.user)}</span>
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
