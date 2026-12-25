// Audius (api.audius.co) open music API client.
// Fast, zero-login, zero-key, music-only streaming with Cloudflare R2 CDN,
// real cover art, CORS: * FFT support, and true /users/{id}/related Artist Radio.

const AUDIUS_API_BASE = 'https://api.audius.co'
const AUDIUS_APP_NAME = 'Elsewhere'
const AUDIUS_SEARCH_TTL = 10 * 60 * 1000
const AUDIUS_ARTIST_TTL = 30 * 60 * 1000

const AUDIUS_PRESETS = [
  {label:'Lofi',       query:'lofi beats'},
  {label:'Ambient',    query:'ambient chill'},
  {label:'Chillhop',   query:'chillhop study'},
  {label:'Jazz',       query:'smooth jazz'},
  {label:'Piano',      query:'solo piano'},
  {label:'Synthwave',  query:'synthwave night'},
  {label:'Downtempo',  query:'downtempo electronic'},
  {label:'Sleep',      query:'deep sleep ambient'}
]

const memAudius = new Map()

function readAudiusCache(key, ttl) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || Date.now() - parsed.ts > ttl) return null
    return parsed.data
  } catch {
    return null
  }
}

function writeAudiusCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ts: Date.now(), data}))
  } catch {}
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0')
  return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0')
}

function safeHttpsUrl(url) {
  return typeof url === 'string' && /^https:\/\//i.test(url) ? url : ''
}

function normalizeAudiusTrack(raw) {
  if (!raw || !raw.id || !raw.title) return null
  const duration = Number(raw.duration || 0)
  // Skip tiny broken clips and extreme multi-hour livestreams (> 90 min) unless needed.
  if (duration > 0 && duration < 25) return null
  const user = raw.user || {}
  const artistName = String(user.name || user.handle || 'Independent Artist').trim()
  const artworkSmall = safeHttpsUrl(raw.artwork?.['150x150'])
  const artworkMed = safeHttpsUrl(raw.artwork?.['480x480']) || artworkSmall
  const id = encodeURIComponent(String(raw.id))
  const streamUrl = `${AUDIUS_API_BASE}/v1/tracks/${id}/stream?app_name=${AUDIUS_APP_NAME}`
  return {
    id: String(raw.id),
    name: String(raw.title).trim(),
    artist: artistName,
    artistId: user.id ? String(user.id) : '',
    handle: user.handle ? String(user.handle) : '',
    genre: raw.genre ? String(raw.genre) : '',
    mood: raw.mood ? String(raw.mood) : '',
    album: [raw.genre, raw.mood].filter(Boolean).join(' · ') || 'Audius',
    city: 'Audius',
    country: artistName,
    x: 0,
    y: 0,
    url: streamUrl,
    length: Math.round(duration),
    playCount: Number(raw.play_count || 0),
    artSmall: artworkSmall,
    artMed: artworkMed,
    isTrack: true,
    source: 'audius'
  }
}

function normalizeAudiusArtist(raw) {
  if (!raw || !raw.id) return null
  return {
    id: String(raw.id),
    name: String(raw.name || raw.handle || 'Artist').trim(),
    handle: raw.handle ? String(raw.handle) : '',
    trackCount: Number(raw.track_count || 0),
    artSmall: safeHttpsUrl(raw.profile_picture?.['150x150']) || safeHttpsUrl(raw.profile_picture?.['480x480'])
  }
}

async function audiusGet(pathAndQuery, cacheKey, ttl) {
  if (cacheKey && memAudius.has(cacheKey)) {
    const hit = memAudius.get(cacheKey)
    if (Date.now() - hit.ts <= ttl) return hit.data
  }
  if (cacheKey) {
    const disk = readAudiusCache(cacheKey, ttl)
    if (disk) {
      memAudius.set(cacheKey, {ts: Date.now(), data: disk})
      return disk
    }
  }
  const sep = pathAndQuery.includes('?') ? '&' : '?'
  const res = await fetch(`${AUDIUS_API_BASE}${pathAndQuery}${sep}app_name=${AUDIUS_APP_NAME}`)
  if (!res.ok) throw new Error('Audius HTTP ' + res.status)
  const json = await res.json()
  const data = json?.data ?? []
  if (cacheKey) {
    memAudius.set(cacheKey, {ts: Date.now(), data})
    writeAudiusCache(cacheKey, data)
  }
  return data
}

async function searchAudius(query, limit = 18) {
  const clean = String(query || '').trim()
  if (!clean) return []
  const key = 'audS:' + clean.toLowerCase()
  const raw = await audiusGet(`/v1/tracks/search?query=${encodeURIComponent(clean)}&limit=${limit}`, key, AUDIUS_SEARCH_TTL)
  return (Array.isArray(raw) ? raw : []).map(normalizeAudiusTrack).filter(Boolean)
}

async function trendingAudius(genre = '', limit = 18) {
  const g = genre ? `&genre=${encodeURIComponent(genre)}` : ''
  const key = 'audT:' + (genre || 'all').toLowerCase()
  const raw = await audiusGet(`/v1/tracks/trending?limit=${limit}${g}`, key, AUDIUS_SEARCH_TTL)
  return (Array.isArray(raw) ? raw : []).map(normalizeAudiusTrack).filter(Boolean)
}

async function fetchArtistTracks(artistId, limit = 15) {
  const id = String(artistId || '').trim()
  if (!id) return []
  const key = 'audAT:' + id
  const raw = await audiusGet(`/v1/users/${encodeURIComponent(id)}/tracks?limit=${limit}`, key, AUDIUS_ARTIST_TTL)
  return (Array.isArray(raw) ? raw : []).map(normalizeAudiusTrack).filter(Boolean)
}

async function fetchRelatedArtists(artistId, limit = 10) {
  const id = String(artistId || '').trim()
  if (!id) return []
  const key = 'audRA:' + id
  const raw = await audiusGet(`/v1/users/${encodeURIComponent(id)}/related?limit=${limit}`, key, AUDIUS_ARTIST_TTL)
  return (Array.isArray(raw) ? raw : []).map(normalizeAudiusArtist).filter(a => a && a.trackCount > 0)
}

// Build a continuous Artist Radio queue from real /related artists (plus genre fallback).
async function fetchRelatedRadioTracks(seedTrack, excludedTrackIds = new Set(), excludedArtistIds = new Set()) {
  if (!seedTrack) return []
  const fresh = []
  const pushUnique = list => {
    for (const t of list) {
      if (!t || excludedTrackIds.has(t.id) || t.id === seedTrack.id) continue
      if (fresh.some(x => x.id === t.id)) continue
      fresh.push(t)
    }
  }

  if (seedTrack.artistId) {
    try {
      const related = await fetchRelatedArtists(seedTrack.artistId, 10)
      const candidates = related.filter(u => !excludedArtistIds.has(u.id) && u.id !== seedTrack.artistId)
      const pool = candidates.length ? candidates : related
      // Fetch top tracks from 3 distinct related artists in parallel for speed & variety!
      const batches = await Promise.all(
        pool.slice(0, 3).map(u => fetchArtistTracks(u.id, 6).catch(() => []))
      )
      // Interleave 2 tracks per artist so consecutive songs feel like a curated radio mix!
      for (let round = 0; round < 2; round++) {
        for (const batch of batches) {
          if (batch[round]) pushUnique([batch[round]])
        }
      }
    } catch {}
  }

  // Fallback to genre/mood search if an artist has few related profiles.
  if (fresh.length < 3) {
    const q = [seedTrack.mood, seedTrack.genre].filter(Boolean).join(' ') || seedTrack.artist || 'lofi chill'
    try {
      const more = await searchAudius(q, 14)
      const otherArtists = more.filter(t => t.artistId !== seedTrack.artistId)
      pushUnique(otherArtists.slice(0, 6))
      if (fresh.length < 3) pushUnique(more.slice(0, 6))
    } catch {}
  }
  return fresh.slice(0, 8)
}

// Preload the next Audius track stream silently for near-gapless transitions.
let nextAudiusPreload = null
function preloadNextTrack(track) {
  try {
    if (!track?.isTrack || !track.url) return
    nextAudiusPreload ??= new Audio()
    nextAudiusPreload.preload = 'auto'
    nextAudiusPreload.crossOrigin = 'anonymous'
    if (nextAudiusPreload.src !== track.url) {
      nextAudiusPreload.src = track.url
      nextAudiusPreload.load()
    }
  } catch {}
}

if (typeof module !== 'undefined') {
  module.exports = {
    AUDIUS_API_BASE,
    AUDIUS_PRESETS,
    formatDuration,
    normalizeAudiusTrack,
    normalizeAudiusArtist
  }
}
