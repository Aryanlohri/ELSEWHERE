// Internet Archive (archive.org) open music API client.
// Optimized for low latency: direct mirror URLs (skip 302 redirect),
// in-memory + localStorage caching, and background metadata prefetching.

const ARCHIVE_PRESETS = [
  {label:'Lofi',      query:'lofi hip hop instrumental'},
  {label:'Ambient',   query:'ambient drone relaxation'},
  {label:'Jazz',      query:'jazz quartet smooth instrumental'},
  {label:'Piano',     query:'solo piano nocturne'},
  {label:'Classical', query:'classical symphony orchestra'},
  {label:'Chillhop',  query:'chillhop beats study'},
  {label:'Sleep',     query:'deep sleep meditation ambient'}
]

const SEARCH_CACHE_TTL = 30 * 60 * 1000 // 30 min
const META_CACHE_TTL   = 24 * 60 * 60 * 1000 // 24 hours
const memSearch = new Map()
const memMeta = new Map()
const inflightMeta = new Map()

function readCache(key, ttl) {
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

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ts: Date.now(), data}))
  } catch {}
}

function buildArchiveSearchUrl(query, rows = 14) {
  const clean = String(query || '').trim()
  if (!clean) return null
  const q = `mediatype:audio AND (${clean})`
  const params = new URLSearchParams()
  params.set('q', q)
  params.append('fl[]', 'identifier')
  params.append('fl[]', 'title')
  params.append('fl[]', 'creator')
  params.append('fl[]', 'downloads')
  params.append('sort[]', 'downloads desc')
  params.set('rows', String(Math.max(1, Math.min(40, rows))))
  params.set('output', 'json')
  return 'https://archive.org/advancedsearch.php?' + params.toString()
}

function parseLengthSeconds(raw) {
  if (raw == null) return 0
  const s = String(raw).trim()
  if (!s) return 0
  if (s.includes(':')) {
    const parts = s.split(':').map(n => Number(n) || 0)
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
    if (parts.length === 2) return parts[0] * 60 + parts[1]
  }
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0')
  return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0')
}

function cleanTrackTitle(file, fallback) {
  const t = typeof file.title === 'string' ? file.title.trim() : ''
  if (t) return t
  const rawName = String(file.name || fallback || 'Untitled')
    .split('/').pop()
    .replace(/\.mp3$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/^\d+[\s.\-]+/, '')
    .trim()
  return rawName || fallback || 'Untitled'
}

function extractArchiveTracks(metadata, identifier) {
  const files = Array.isArray(metadata?.files) ? metadata.files : []
  const itemMeta = metadata?.metadata || {}
  const creatorRaw = itemMeta.creator
  const artist = Array.isArray(creatorRaw) ? creatorRaw.join(', ') : (creatorRaw || 'Internet Archive')
  const album = Array.isArray(itemMeta.title) ? itemMeta.title[0] : (itemMeta.title || identifier)
  // Direct mirror URL skips the slow ~1-1.5s HTTP 302 redirect on archive.org/download/!
  const server = typeof metadata?.server === 'string' ? metadata.server : (typeof metadata?.d1 === 'string' ? metadata.d1 : '')
  const dir = typeof metadata?.dir === 'string' ? metadata.dir : ''
  const useDirect = server && dir && /^[a-z0-9.\-]+\.archive\.org$/i.test(server) && dir.startsWith('/')

  const seen = new Set()
  const tracks = []

  for (const file of files) {
    const name = String(file?.name || '')
    if (!/\.mp3$/i.test(name)) continue
    const size = Number(file.size || 0)
    if (size > 0 && size < 60000) continue
    const encodedPath = name.split('/').map(encodeURIComponent).join('/')
    const url = useDirect
      ? `https://${server}${dir}/${encodedPath}`
      : `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedPath}`
    if (seen.has(url)) continue
    seen.add(url)
    tracks.push({
      name: cleanTrackTitle(file, album),
      artist: String(artist),
      album: String(album),
      city: 'Archive',
      country: String(artist).slice(0, 36),
      x: 0,
      y: 0,
      url,
      length: parseLengthSeconds(file.length),
      isTrack: true,
      archiveId: identifier
    })
  }
  tracks.sort((a, b) => a.url.localeCompare(b.url))
  return tracks
}

async function searchArchive(query) {
  const clean = String(query || '').trim().toLowerCase()
  if (!clean) return []
  if (memSearch.has(clean)) return memSearch.get(clean)
  const cacheKey = 'arcSearch:' + clean
  const cached = readCache(cacheKey, SEARCH_CACHE_TTL)
  if (cached) {
    memSearch.set(clean, cached)
    return cached
  }
  const url = buildArchiveSearchUrl(clean, 14)
  const res = await fetch(url)
  if (!res.ok) throw new Error('Archive search failed (' + res.status + ')')
  const data = await res.json()
  const docs = Array.isArray(data?.response?.docs) ? data.response.docs : []
  const items = docs
    .filter(d => d && d.identifier && d.title)
    .map(d => ({
      identifier: String(d.identifier),
      title: String(Array.isArray(d.title) ? d.title[0] : d.title),
      creator: String(Array.isArray(d.creator) ? d.creator.join(', ') : (d.creator || 'Various Artists')),
      downloads: Number(d.downloads || 0)
    }))
  memSearch.set(clean, items)
  writeCache(cacheKey, items)
  // Silently prefetch track metadata for the top 4 hits so clicking is instant.
  prefetchArchiveItems(items.slice(0, 4))
  return items
}

async function fetchArchiveTracks(identifier) {
  const id = String(identifier || '').trim()
  if (!id) return []
  if (memMeta.has(id)) return memMeta.get(id)
  const cacheKey = 'arcMeta:' + id
  const cached = readCache(cacheKey, META_CACHE_TTL)
  if (cached) {
    memMeta.set(id, cached)
    return cached
  }
  if (inflightMeta.has(id)) return inflightMeta.get(id)
  const promise = (async () => {
    try {
      const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`)
      if (!res.ok) throw new Error('Archive metadata failed (' + res.status + ')')
      const data = await res.json()
      const tracks = extractArchiveTracks(data, id)
      memMeta.set(id, tracks)
      writeCache(cacheKey, tracks)
      return tracks
    } finally {
      inflightMeta.delete(id)
    }
  })()
  inflightMeta.set(id, promise)
  return promise
}

function prefetchArchiveItems(items) {
  if (!Array.isArray(items)) return
  for (const item of items) {
    if (item?.identifier && !memMeta.has(item.identifier)) {
      fetchArchiveTracks(item.identifier).catch(() => {})
    }
  }
}

// Hidden preloader for the upcoming track in an Archive playlist queue.
let nextTrackPreloader = null
function preloadNextTrack(track) {
  try {
    if (!track?.isTrack || !track.url) return
    nextTrackPreloader ??= new Audio()
    nextTrackPreloader.preload = 'auto'
    nextTrackPreloader.crossOrigin = 'anonymous'
    if (nextTrackPreloader.src !== track.url) {
      nextTrackPreloader.src = track.url
      nextTrackPreloader.load()
    }
  } catch {}
}

if (typeof module !== 'undefined') {
  module.exports = {
    ARCHIVE_PRESETS,
    buildArchiveSearchUrl,
    parseLengthSeconds,
    formatDuration,
    extractArchiveTracks
  }
}
