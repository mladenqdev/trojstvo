import { useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'

/**
 * Hook for subscribing to Supabase realtime changes
 * Automatically handles cleanup on unmount
 *
 * @param {string} channelName - Unique channel name
 * @param {Object} config - Subscription configuration
 * @param {string} config.table - Table to subscribe to
 * @param {string} [config.event='*'] - Event type: 'INSERT', 'UPDATE', 'DELETE', or '*'
 * @param {string} [config.filter] - Optional filter (e.g., 'post_id=eq.123')
 * @param {Function} config.onInsert - Callback for INSERT events
 * @param {Function} config.onUpdate - Callback for UPDATE events
 * @param {Function} config.onDelete - Callback for DELETE events
 * @param {Function} config.onChange - Callback for any event (receives payload with eventType)
 * @param {boolean} [config.enabled=true] - Whether subscription is active
 * @param {Array} [deps=[]] - Additional dependencies to recreate subscription
 */
export function useSupabaseSubscription(channelName, config, deps = []) {
  const channelRef = useRef(null)

  useEffect(() => {
    if (config.enabled === false) return

    const channel = supabase.channel(channelName)

    // Build subscription config
    const subscriptionConfig = {
      event: config.event || '*',
      schema: 'public',
      table: config.table,
    }

    if (config.filter) {
      subscriptionConfig.filter = config.filter
    }

    channel.on('postgres_changes', subscriptionConfig, (payload) => {
      // Call specific handler based on event type
      if (payload.eventType === 'INSERT' && config.onInsert) {
        config.onInsert(payload.new, payload)
      } else if (payload.eventType === 'UPDATE' && config.onUpdate) {
        config.onUpdate(payload.new, payload.old, payload)
      } else if (payload.eventType === 'DELETE' && config.onDelete) {
        config.onDelete(payload.old, payload)
      }

      // Call generic onChange handler if provided
      if (config.onChange) {
        config.onChange(payload)
      }
    })

    channel.subscribe()
    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelName, config.table, config.event, config.filter, config.enabled, ...deps])

  return channelRef.current
}

/**
 * Subscribe to multiple events on the same table
 * Useful when you need different handlers for INSERT vs DELETE
 *
 * @param {string} channelName - Unique channel name
 * @param {Object} config - Configuration with table and event handlers
 * @param {string} config.table - Table to subscribe to
 * @param {Array} config.events - Array of {event, handler, filter?} objects
 * @param {boolean} [config.enabled=true] - Whether subscription is active
 * @param {Array} [deps=[]] - Additional dependencies
 */
export function useSupabaseMultiSubscription(channelName, config, deps = []) {
  const channelRef = useRef(null)

  useEffect(() => {
    if (config.enabled === false) return

    const channel = supabase.channel(channelName)

    for (const eventConfig of config.events) {
      const subscriptionConfig = {
        event: eventConfig.event,
        schema: 'public',
        table: config.table,
      }

      if (eventConfig.filter) {
        subscriptionConfig.filter = eventConfig.filter
      }

      channel.on('postgres_changes', subscriptionConfig, eventConfig.handler)
    }

    channel.subscribe()
    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelName, config.table, config.enabled, ...deps])

  return channelRef.current
}
