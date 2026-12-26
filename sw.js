// Lightweight offline shell cache for Elsewhere.
// Caches same-origin UI shell & fonts only; never caches radio streams or external APIs.
const CACHE = 'elsewhere-shell-v3'
const SHELL = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/archive.js',
  '/audius.js',
  '/quotes.js',
  '/solar.js',
  '/spotify.js',
  '/focus.js',
  '/atlas.js',
  '/palette.js',
  '/vibe.js',
  '/assets/soundscape.js',
  '/assets/illustrations.js',
  '/assets/atmosphere.js',
  '/assets/icon.svg',
  '/manifest.webmanifest'
]

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => {})
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok && !url.pathname.endsWith('.wav') && !url.pathname.endsWith('.webp')) {
          const copy = res.clone()
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {})
        }
        return res
      })
      .catch(() => caches.match(req))
  )
})
