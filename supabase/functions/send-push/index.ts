// Salje web push notifikaciju svim uredjajima primaoca.
// Zove je iskljucivo baza (pg_net triger na INSERT u notifications),
// autentikacija preko deljenog secret headera.
import webpush from 'npm:web-push@3.6.7'

const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY')!
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY')!
const PUSH_FN_SECRET = Deno.env.get('PUSH_FN_SECRET') ?? ''
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

webpush.setVapidDetails('mailto:mladenqdev@gmail.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)

const DISPLAY_NAMES: Record<string, string> = {
  mladen: 'Младен',
  bogdan: 'Богдан',
  dragan: 'Драган',
}

// Isti tekstovi kao u NotificationBell.getNotificationText
function messageFor(record: any, fromName: string | null): string {
  const name = (fromName && DISPLAY_NAMES[fromName]) || 'Неко'
  switch (record.type) {
    case 'new_post':
      return `${name} је објавио/ла нову објаву`
    case 'comment':
      return record.reference_type === 'post'
        ? `${name} је коментарисао твоју објаву`
        : `${name} је оставио коментар на вечној листи`
    case 'reaction':
      return `${name} је реаговао на твој коментар`
    case 'mention':
      return `${name} те је поменуо/ла`
    case 'chat_mention':
      return `${name} те је поменуо/ла у чету`
    default:
      return 'Нова нотификација'
  }
}

async function rest(path: string, init: RequestInit = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  })
  return res
}

Deno.serve(async (req) => {
  if (PUSH_FN_SECRET && req.headers.get('x-push-secret') !== PUSH_FN_SECRET) {
    return new Response('forbidden', { status: 403 })
  }

  const { record } = await req.json()
  if (!record?.user_id) {
    return new Response(JSON.stringify({ error: 'no record' }), { status: 400 })
  }

  const [subsRes, fromRes] = await Promise.all([
    rest(`push_subscriptions?select=id,subscription&user_id=eq.${record.user_id}`),
    record.from_user_id
      ? rest(`users?select=name&id=eq.${record.from_user_id}`)
      : Promise.resolve(null),
  ])
  const subs = await subsRes.json()
  const fromName = fromRes ? (await fromRes.json())?.[0]?.name ?? null : null

  const payload = JSON.stringify({
    title: 'Тројство',
    body: messageFor(record, fromName),
    data: {
      type: record.type,
      reference_id: record.reference_id,
      reference_type: record.reference_type,
    },
  })

  const results: string[] = []
  for (const sub of subs) {
    try {
      await webpush.sendNotification(sub.subscription, payload)
      results.push('sent')
    } catch (err: any) {
      const status = err?.statusCode
      // 404/410 = pretplata vise ne vazi (uredjaj se odjavio) — pocisti je
      if (status === 404 || status === 410) {
        await rest(`push_subscriptions?id=eq.${sub.id}`, { method: 'DELETE' })
        results.push('expired')
      } else {
        results.push(`error:${status ?? String(err).slice(0, 60)}`)
      }
    }
  }

  return new Response(JSON.stringify({ sent: results }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
