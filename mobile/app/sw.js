// Hält nur die leere App offline vor. Die Daten liegen verschlüsselt in IndexedDB, nie im Cache.
const CACHE = 'lifepilot-mobile-v57'
const SHELL = ['/', '/app.js', '/app.css', '/manifest.webmanifest', '/icon.svg', '/icon.png']
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || !SHELL.includes(url.pathname)) return
  // Schwaches Netz: nach gut einer Sekunde startet die App aus der Kopie, die neue Fassung wird im Hintergrund abgelegt.
  const net = fetch(e.request).then(res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url.pathname, copy))) } return res })
  e.waitUntil(net.catch(() => undefined))
  e.respondWith(caches.match(url.pathname).then(hit => hit ? Promise.race([net.then(res => res.ok ? res : hit), new Promise(ok => setTimeout(() => ok(hit), 1200))]).catch(() => hit) : net))
})
// Verschlüsselten Stand in derselben Ablage wie die App speichern; entschlüsselt wird nur in der App.
const store = (mode, fn) => new Promise((ok, no) => { const r = indexedDB.open('lifepilot-mobile', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => no(r.error)
  r.onsuccess = () => { const db = r.result, t = db.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => { db.close(); ok(q.result) }; t.onerror = () => { db.close(); no(t.error) } } })
async function refresh() {
  try {
    const etag = await store('readonly', s => s.get('etag'))
    const res = await fetch('/data.bin', { cache: 'no-store', signal: AbortSignal.timeout(8000), headers: etag ? { 'if-none-match': etag } : {} })
    if (res.status !== 200) return
    const bytes = new Uint8Array(await res.arrayBuffer())
    await store('readwrite', s => s.put(bytes, 'bundle'))
    await store('readwrite', s => s.put(res.headers.get('etag') || '', 'etag'))
  } catch { /* ohne Verbindung bleibt der bisherige Stand */ }
}
// Mitteilungen vom Mac: der Inhalt kommt Ende-zu-Ende verschlüsselt und wird vom Browser entschlüsselt.
self.addEventListener('push', e => {
  let message = { title: 'LifePilot', body: '' }
  try { message = { ...message, ...e.data.json() } } catch { /* leere Mitteilung */ }
  // Nebenbei den neuesten (verschlüsselten) Stand holen, damit die App beim Öffnen schon aktuell ist.
  // Antippen öffnet den passenden Bereich. Erinnerungen und Bestellungen stapeln sich, Chat und Briefing ersetzen die vorige Mitteilung.
  const open = ['chat', 'reminders', 'tasks', 'orders', 'inbox', 'calendar'].includes(message.open) ? message.open : ''
  const tag = open === 'chat' ? 'lifepilot-chat' : open && open !== 'calendar' ? 'lifepilot-' + open + '-' + Date.now() : 'lifepilot-briefing'
  e.waitUntil(Promise.all([self.registration.showNotification(String(message.title).slice(0, 80), { body: String(message.body).slice(0, 300), icon: '/icon.png', badge: '/icon.png', tag, data: { open } }), refresh()]))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  // Mitteilung zu Pilot öffnet den Chat, Erinnerungen die Erinnerungen usw.
  const open = e.notification.data?.open || ''
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => list[0] ? list[0].focus().then(client => { if (open) client.postMessage({ open }) }) : self.clients.openWindow(open ? '/?open=' + open : '/')))
})
