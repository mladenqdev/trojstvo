import { supabase } from './supabase'

// Only track in production
const IS_PROD = window.location.hostname !== 'localhost' && !window.location.hostname.startsWith('192.168')

// --- State ---
let currentSessionId = null
let currentUserId = null
let sessionStartTime = null
let lastHeartbeatTime = null
let heartbeatInterval = null
let flushInterval = null
let eventBatch = []

const HEARTBEAT_INTERVAL = 30000    // 30 seconds
const FLUSH_INTERVAL = 5000         // 5 seconds
const BATCH_SIZE_LIMIT = 10
const SESSION_GAP_THRESHOLD = 120000 // 2 minutes — if last heartbeat older than this, start new session

// --- Session Management ---

export async function startSession(userId) {
  if (!IS_PROD) return null
  if (currentSessionId && currentUserId === userId) return currentSessionId

  currentUserId = userId
  sessionStartTime = Date.now()
  lastHeartbeatTime = Date.now()

  try {
    // Fetch geolocation (fire-and-forget style — don't block session creation)
    let geo = {}
    try {
      const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(3000) })
      if (res.ok) {
        const data = await res.json()
        geo = { ip: data.ip, city: data.city, country: data.country_name, region: data.region }
      }
    } catch {
      // Geolocation failed — continue without it
    }

    const { data, error } = await supabase
      .from('analytics_sessions')
      .insert({ user_id: userId, ...geo })
      .select('id')
      .single()

    if (!error && data) {
      currentSessionId = data.id
      startHeartbeat()
      startFlushInterval()
      return currentSessionId
    }
  } catch {
    // Silent fail
  }

  return null
}

export async function endSession() {
  if (!currentSessionId) return

  stopHeartbeat()
  stopFlushInterval()
  await flushEvents()

  const duration = sessionStartTime
    ? Math.round((Date.now() - sessionStartTime) / 1000)
    : null

  try {
    await supabase
      .from('analytics_sessions')
      .update({
        ended_at: new Date().toISOString(),
        duration_seconds: duration,
      })
      .eq('id', currentSessionId)
  } catch {
    // Silent fail
  }

  const endedSessionId = currentSessionId
  currentSessionId = null
  sessionStartTime = null
  return endedSessionId
}

export async function resumeOrNewSession() {
  if (!currentUserId) return null

  // If we have a session, check if it's stale
  if (currentSessionId && lastHeartbeatTime) {
    const gap = Date.now() - lastHeartbeatTime
    if (gap < SESSION_GAP_THRESHOLD) {
      // Resume — session is still fresh
      startHeartbeat()
      startFlushInterval()
      return currentSessionId
    }
    // Gap too large — end old session and start new one
    await endSession()
  }

  // Start fresh
  return startSession(currentUserId)
}

async function sendHeartbeat() {
  if (!currentSessionId) return

  lastHeartbeatTime = Date.now()
  try {
    await supabase
      .from('analytics_sessions')
      .update({ last_heartbeat: new Date().toISOString() })
      .eq('id', currentSessionId)
  } catch {
    // Silent fail
  }
}

function startHeartbeat() {
  stopHeartbeat()
  heartbeatInterval = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL)
}

function stopHeartbeat() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }
}

function startFlushInterval() {
  stopFlushInterval()
  flushInterval = setInterval(flushEvents, FLUSH_INTERVAL)
}

function stopFlushInterval() {
  if (flushInterval) {
    clearInterval(flushInterval)
    flushInterval = null
  }
}

// --- Event Tracking ---

export function trackEvent(eventType, eventData = {}) {
  if (!IS_PROD || !currentUserId) return

  eventBatch.push({
    session_id: currentSessionId,
    user_id: currentUserId,
    event_type: eventType,
    event_data: eventData,
    created_at: new Date().toISOString(),
  })

  if (eventBatch.length >= BATCH_SIZE_LIMIT) {
    flushEvents()
  }
}

export async function flushEvents() {
  if (eventBatch.length === 0) return

  const batch = [...eventBatch]
  eventBatch = []

  try {
    await supabase.from('analytics_events').insert(batch)
  } catch {
    // Silent fail — don't re-queue to avoid infinite loops
  }
}

// --- Getters ---

export function getSessionId() {
  return currentSessionId
}

export function isSessionActive() {
  return !!currentSessionId
}

// --- Cleanup (called on app unmount) ---

export function cleanup() {
  stopHeartbeat()
  stopFlushInterval()
  flushEvents()
  currentSessionId = null
  currentUserId = null
  sessionStartTime = null
  eventBatch = []
}
