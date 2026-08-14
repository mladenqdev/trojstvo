import { supabase } from './supabase'

const PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export function isPushSupported() {
  return (
    !!PUBLIC_KEY &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function pushPermission() {
  return Notification.permission // 'default' | 'granted' | 'denied'
}

/**
 * Vraca aktivnu pretplatu ovog browsera, ili null.
 */
export async function getExistingSubscription() {
  if (!isPushSupported()) return null
  const registration = await navigator.serviceWorker.ready
  return registration.pushManager.getSubscription()
}

/**
 * Trazi dozvolu, pretplacuje browser i cuva pretplatu u bazi.
 * Mora se zvati iz korisnickog klika.
 */
export async function enablePush(userId) {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Дозвола за нотификације није дата.')
  }

  const registration = await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(PUBLIC_KEY),
    })
  }

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: subscription.endpoint,
      subscription: subscription.toJSON(),
    },
    { onConflict: 'endpoint' }
  )
  if (error) throw new Error('Грешка при чувању претплате.')

  return subscription
}
