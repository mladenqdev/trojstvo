/**
 * Aggregation helpers for the analytics dashboard.
 * Pure functions — no Supabase access, no React.
 */

/**
 * Aggregates raw sessions/events into the dashboard stats shape.
 * `rawData` is { sessions, events, allUsers }, `excludedUsers` a Set of names to skip.
 * Returns null when there is no data yet.
 */
export function computeStats(rawData, excludedUsers) {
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
}

/**
 * Serbian labels for the recent activity feed, keyed by event type.
 * A value is either a plain string or a function of the activity item.
 */
export const EVENT_LABELS = {
  page_view: (item) => `отворио ${item.data?.page || 'страницу'}`,
  post_create: 'креирао објаву',
  post_edit: 'уредио објаву',
  post_delete: 'обрисао објаву',
  comment_create: 'коментарисао',
  comment_edit: 'уредио коментар',
  comment_delete: 'обрисао коментар',
  favorite_toggle: (item) => `${item.data?.action === 'add' ? 'додао у омиљене' : 'уклонио из омиљених'}${item.data?.title ? ` "${item.data.title}"` : ''}`,
  search: (item) => `претражио "${item.data?.query || ''}"`,
  sort_change: (item) => `сортирао по ${item.data?.direction || ''}`,
  author_expand: (item) => `отворио ${item.data?.author_name || 'аутора'}`,
  song_click: (item) => `кликнуо песму ${item.data?.song_name || ''}`,
  author_reorder: 'преуредио ауторе',
  author_create: (item) => `додао аутора ${item.data?.author_name || ''}`,
  author_edit: (item) => `уредио аутора ${item.data?.author_name || ''}`,
  playlist_create: (item) => `креирао плејлисту (${item.data?.author_count || '?'} аутора, ${item.data?.song_count || '?'} песама)${item.data?.authors ? ` — ${item.data.authors}` : ''}`,
  export_rankings: 'експортовао рангирање',
  photo_view: 'погледао фотографију',
  photo_upload: 'додао фотографију',
  photo_delete: 'обрисао фотографију',
  youtube_play: (item) => `пустио видео${item.data?.title ? ` "${item.data.title}"` : ''}`,
  notification_click: 'кликнуо нотификацију',
  notification_mark_all_read: 'означио све као прочитано',
  comment_section_toggle: (item) => item.data?.action === 'open' ? 'отворио коментаре' : 'затворио коментаре',
  logout: 'одјавио се',
}
