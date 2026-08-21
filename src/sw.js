// Sopstveni service worker: precache + kes strategije (kao ranije kroz
// generateSW) plus web push. Menja se kroz vite-plugin-pwa injectManifest.
import { precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'
import { NetworkFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'

precacheAndRoute(self.__WB_MANIFEST)

// SPA navigation fallback: serve index.html for client-side routes
// (/analytics, /favorites, ...) so direct hits and refreshes work.
// generateSW used to do this automatically; injectManifest needs it explicit.
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

registerRoute(
  /^https:\/\/.*\.supabase\.co\/.*/i,
  new NetworkFirst({
    cacheName: 'supabase-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 60 * 60 * 24, // 24 sata
      }),
    ],
  })
)

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data?.json() ?? {}
  } catch {
    // prazan ili ne-JSON payload — prikazi genericku notifikaciju
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'Тројство', {
      body: data.body || 'Нова нотификација',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: data.data || {},
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const d = event.notification.data || {}
  let url = '/'
  if (d.reference_type === 'post' && d.reference_id) {
    url = `/?post=${d.reference_id}${d.type === 'comment' ? '&comments=open' : ''}`
  } else if (d.type === 'comment') {
    url = '/rankings?scroll=discussion'
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          client.navigate(url)
          return client.focus()
        }
      }
      return self.clients.openWindow(url)
    })
  )
})
