// Hardened Internet Archive (archive.org) open music API client.
// Designed as a non-blocking secondary catalog alongside Audius:
// excludes podcasts/audiobooks, pre-verifies playable audio, provides
// primary -> d1 -> d2 -> download mirror failover, and caches aggressively.

const ARCHIVE_SEARCH_TTL = 30 * 60 * 1000
const ARCHIVE_META_TTL   = 24 * 60 * 60 * 1000
const arcMemSearch = new Map()
const arcMemMeta = new Map()
const arcInflight = new Map()
const arcBadIds = new Set()

const ARC_STOP_TAGS = new Set([
  'audio', 'music', 'mp3', 'flac', 'ogg', 'wav', 'album', 'ep', 'lp', 'single',
  'track', 'tracks', 'free', 'download', 'netlabel', 'creative', 'commons',
  'various', 'artists', 'sound', 'sounds', 'mix', 'mixtape', 'live', 'radio',
  'episode', 'podcast', 'audiobook', 'book', 'spoken', 'word', 'collection',
  'recording', 'recordings', 'stereo', 'mono', 'high', 'quality', 'hq', 'vbr',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'vol', 'volume'
])

function arcReadCache(key, ttl) {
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

function arcWriteCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ts: Date.now(), data}))
  } catch {}
}

function buildArchiveSearchUrl(query, rows = 12) {
  const clean = String(query || '').trim()
  if (!clean) return null
  const q = `mediatype:audio AND -subject:audiobook AND -subject:podcast AND -subject:librivox AND (${clean})`
  const params = new URLSearchParams()
  params.set('q', q)
  params.append('fl[]', 'identifier')
  params.append('fl[]', 'title')
  params.append('fl[]', 'creator')
  params.append('fl[]', 'downloads')
  params.append('fl[]', 'subject')
  params.append('sort[]', 'downloads desc')
  params.set('rows', String(Math.max(1, Math.min(30, rows))))
  params.set('output', 'json')
  return 'https://archive.org/advancedsearch.php?' + params.toString()
}

function parseArchiveLength(raw) {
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

function normalizeArchiveSubjects(raw) {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[;,]+/) : []
  const out = []
  const seen = new Set()
  for (const item of list) {
    const clean = String(item || '').trim().toLowerCase()
    if (clean.length < 3 || clean.length > 24) continue
    if (ARC_STOP_TAGS.has(clean) || /^\d+$/.test(clean) || seen.has(clean)) continue
    seen.add(clean)
    out.push(clean)
    if (out.length >= 6) break
  }
  return out
}

function isValidArchiveHost(h) {
  return typeof h === 'string' && /^[a-z0-9.\-]+\.archive\.org$/i.test(h)
}

function buildMirrorUrls(metadata, identifier, encodedPath) {
  const urls = []
  const dir = typeof metadata?.dir === 'string' && metadata.dir.startsWith('/') ? metadata.dir : ''
  if (dir) {
    for (const host of [metadata?.server, metadata?.d1, metadata?.d2]) {
      if (isValidArchiveHost(host)) {
        const u = `https://${host}${dir}/${encodedPath}`
        if (!urls.includes(u)) urls.push(u)
      }
    }
  }
  const fallback = `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedPath}`
  if (!urls.includes(fallback)) urls.push(fallback)
  return urls
}

function cleanArchiveTitle(file, fallback) {
  const t = typeof file?.title === 'string' ? file.title.trim() : ''
  if (t) return t
  return String(file?.name || fallback || 'Untitled')
    .split('/').pop()
    .replace(/\.(mp3|m4a|ogg)$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/^\d+[\s.\-]+/, '')
    .trim() || fallback || 'Untitled'
}

function extractArchiveTracks(metadata, identifier) {
  const files = Array.isArray(metadata?.files) ? metadata.files : []
  const itemMeta = metadata?.metadata || {}
  const creatorRaw = itemMeta.creator
  const artist = Array.isArray(creatorRaw) ? creatorRaw.join(', ') : (creatorRaw || 'Internet Archive')
  const album = Array.isArray(itemMeta.title) ? itemMeta.title[0] : (itemMeta.title || identifier)
  const subjects = normalizeArchiveSubjects(itemMeta.subject)

  const audioCandidates = files.filter(f => /\.(mp3|m4a|ogg)$/i.test(String(f?.name || '')))
  const mp3Only = audioCandidates.filter(f => /\.mp3$/i.test(String(f?.name || '')))
  const chosen = mp3Only.length ? mp3Only : audioCandidates

  const seen = new Set()
  const tracks = []
  for (const file of chosen) {
    const name = String(file?.name || '')
    const size = Number(file?.size || 0)
    if (size > 0 && size < 60000) continue
    if (chosen.length > 2 && size > 85 * 1024 * 1024) continue
    const encodedPath = name.split('/').map(encodeURIComponent).join('/')
    const mirrorUrls = buildMirrorUrls(metadata, identifier, encodedPath)
    const primaryUrl = mirrorUrls[0]
    if (seen.has(primaryUrl)) continue
    seen.add(primaryUrl)
    tracks.push({
      id: 'arc_' + identifier + '_' + tracks.length,
      name: cleanArchiveTitle(file, album),
      artist: String(artist),
      artistId: '',
      album: String(album),
      genre: subjects[0] ? (subjects[0].charAt(0).toUpperCase() + subjects[0].slice(1)) : 'Archive',
      subjects,
      city: 'Archive',
      country: String(artist).slice(0, 36),
      x: 0,
      y: 0,
      url: primaryUrl,
      fallbackUrls: mirrorUrls,
      length: parseArchiveLength(file?.length),
      artSmall: '',
      artMed: '',
      isTrack: true,
      source: 'archive',
      archiveId: identifier
    })
  }
  tracks.sort((a, b) => a.url.localeCompare(b.url))
  return tracks
}

function buildArchiveSimilarQuery(seedTrack) {
  const tags = normalizeArchiveSubjects(seedTrack?.subjects || [])
  if (tags.length >= 2) return tags.slice(0, 3).map(t => `"${t}"`).join(' OR ')
  if (tags.length === 1) return `"${tags[0]}"`
  const words = String((seedTrack?.genre || '') + ' ' + (seedTrack?.album || ''))
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 4 && !ARC_STOP_TAGS.has(w))
  const unique = [...new Set(words)].slice(0, 3)
  return unique.length ? unique.join(' OR ') : 'ambient instrumental chill'
}

async function searchArchiveCollections(query, rows = 10) {
  const clean = String(query || '').trim().toLowerCase()
  if (!clean) return []
  if (arcMemSearch.has(clean)) return arcMemSearch.get(clean).filter(x => !arcBadIds.has(x.identifier))
  const cacheKey = 'arcSearchM1:' + clean
  const cached = arcReadCache(cacheKey, ARCHIVE_SEARCH_TTL)
  if (cached) {
    arcMemSearch.set(clean, cached)
    return cached.filter(x => !arcBadIds.has(x.identifier))
  }
  const url = buildArchiveSearchUrl(clean, rows)
  const res = await fetch(url)
  if (!res.ok) throw new Error('Archive HTTP ' + res.status)
  const data = await res.json()
  const docs = Array.isArray(data?.response?.docs) ? data.response.docs : []
  const items = docs
    .filter(d => d && d.identifier && d.title && !arcBadIds.has(String(d.identifier)))
    .map(d => ({
      identifier: String(d.identifier),
      title: String(Array.isArray(d.title) ? d.title[0] : d.title),
      creator: String(Array.isArray(d.creator) ? d.creator.join(', ') : (d.creator || 'Internet Archive')),
      downloads: Number(d.downloads || 0),
      subjects: normalizeArchiveSubjects(d.subject)
    }))
  arcMemSearch.set(clean, items)
  arcWriteCache(cacheKey, items)
  return items
}

async function fetchArchiveTracks(identifier) {
  const id = String(identifier || '').trim()
  if (!id || arcBadIds.has(id)) return []
  if (arcMemMeta.has(id)) return arcMemMeta.get(id)
  const cacheKey = 'arcMetaM1:' + id
  const cached = arcReadCache(cacheKey, ARCHIVE_META_TTL)
  if (cached) {
    arcMemMeta.set(id, cached)
    return cached
  }
  if (arcInflight.has(id)) return arcInflight.get(id)
  const p = (async () => {
    try {
      const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`)
      if (!res.ok) throw new Error('Archive meta HTTP ' + res.status)
      const data = await res.json()
      const tracks = extractArchiveTracks(data, id)
      if (!tracks.length) arcBadIds.add(id)
      arcMemMeta.set(id, tracks)
      arcWriteCache(cacheKey, tracks)
      return tracks
    } finally {
      arcInflight.delete(id)
    }
  })()
  arcInflight.set(id, p)
  return p
}

// Fast flat track search: pre-verifies top 5 collections in parallel and
// interleaves up to 3 playable tracks per collection (max 12 tracks total).
async function searchVerifiedArchiveTracks(query, maxTracks = 12) {
  const items = await searchArchiveCollections(query, 8)
  if (!items.length) return []
  const batches = await Promise.all(
    items.slice(0, 5).map(it => fetchArchiveTracks(it.identifier).catch(() => []))
  )
  const out = []
  const seen = new Set()
  for (let round = 0; round < 3; round++) {
    for (const batch of batches) {
      const tr = batch[round]
      if (!tr || seen.has(tr.url)) continue
      seen.add(tr.url)
      out.push(tr)
      if (out.length >= maxTracks) return out
    }
  }
  return out
}

function dedupeMergedTracks(primary = [], secondary = []) {
  const seen = new Set()
  const key = t => (String(t?.name || '') + '|' + String(t?.artist || '')).toLowerCase().replace(/[^a-z0-9|]/g, '')
  const out = []
  for (const t of [...primary, ...secondary]) {
    if (!t || !t.url) continue
    const k = key(t)
    if (seen.has(t.url) || (k.length > 2 && seen.has(k))) continue
    seen.add(t.url)
    if (k.length > 2) seen.add(k)
    out.push(t)
  }
  return out
}

if (typeof module !== 'undefined') {
  module.exports = {
    buildArchiveSearchUrl,
    parseArchiveLength,
    normalizeArchiveSubjects,
    buildMirrorUrls,
    extractArchiveTracks,
    buildArchiveSimilarQuery,
    dedupeMergedTracks
  }
}
