// Pure encoder/decoder for shareable Elsewhere vibe links (#scene=...&weather=...&viz=...).
// Strictly validates every field against allowlists so untrusted hashes are always safe.

const VIBE_WEATHER = new Set(['auto', 'clear', 'rain', 'fog', 'snow'])
const VIBE_VIZ     = new Set(['horizon', 'orbital', 'aurora', 'off'])
const VIBE_GRADE   = new Set(['scene', 'sync', 'dusk', 'night'])
const VIBE_QMOOD   = new Set(['all', 'saved', 'motivational', 'aspirational', 'inspirational', 'moving-on'])
const VIBE_SOUNDS  = new Set(['rain', 'street', 'vinyl', 'rail', 'rumble', 'wind', 'birds', 'fire', 'water', 'insects', 'cafe', 'car'])
const SAFE_ID_RE   = /^[a-z0-9_-]{1,28}$/i

function encodeVibeHash(state = {}) {
  const params = new URLSearchParams()
  if (typeof state.scene === 'string' && SAFE_ID_RE.test(state.scene)) {
    params.set('scene', state.scene)
  }
  if (VIBE_WEATHER.has(state.weather) && state.weather !== 'auto') {
    params.set('weather', state.weather)
  }
  if (VIBE_VIZ.has(state.viz) && state.viz !== 'horizon') {
    params.set('viz', state.viz)
  }
  if (VIBE_GRADE.has(state.grade) && state.grade !== 'scene') {
    params.set('grade', state.grade)
  }
  if (VIBE_QMOOD.has(state.quoteMood) && state.quoteMood !== 'all') {
    params.set('quote', state.quoteMood)
  }
  if (state.tapeWarmth === true) {
    params.set('tape', '1')
  }
  if (state.mix && typeof state.mix === 'object') {
    const pairs = []
    for (const [k, v] of Object.entries(state.mix)) {
      if (!VIBE_SOUNDS.has(k)) continue
      const num = Math.max(0, Math.min(100, Math.round(Number(v) || 0)))
      if (num > 0) pairs.push(`${k}:${num}`)
    }
    if (pairs.length) params.set('mix', pairs.slice(0, 3).join(','))
  }
  const str = params.toString()
  return str ? '#' + str : ''
}

function decodeVibeHash(rawHash = '') {
  const clean = String(rawHash || '').replace(/^#/, '').trim()
  if (!clean) return null
  const params = new URLSearchParams(clean)
  const out = {}
  let found = false

  const scene = params.get('scene')
  if (scene && SAFE_ID_RE.test(scene)) { out.scene = scene; found = true }

  const weather = params.get('weather')
  if (weather && VIBE_WEATHER.has(weather)) { out.weather = weather; found = true }

  const viz = params.get('viz')
  if (viz && VIBE_VIZ.has(viz)) { out.viz = viz; found = true }

  const grade = params.get('grade')
  if (grade && VIBE_GRADE.has(grade)) { out.grade = grade; found = true }

  const quote = params.get('quote')
  if (quote && VIBE_QMOOD.has(quote)) { out.quoteMood = quote; found = true }

  if (params.get('tape') === '1') { out.tapeWarmth = true; found = true }

  const mixRaw = params.get('mix')
  if (mixRaw) {
    const mix = {}
    for (const token of mixRaw.split(',').slice(0, 3)) {
      const [id, val] = token.split(':')
      if (!VIBE_SOUNDS.has(id)) continue
      const n = Math.max(0, Math.min(100, Math.round(Number(val) || 0)))
      if (n > 0) mix[id] = n
    }
    if (Object.keys(mix).length) { out.mix = mix; found = true }
  }

  return found ? out : null
}

function sanitizeRoomName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim().slice(0, 32)
}

if (typeof module !== 'undefined') {
  module.exports = {
    encodeVibeHash,
    decodeVibeHash,
    sanitizeRoomName,
    VIBE_WEATHER,
    VIBE_VIZ,
    VIBE_GRADE,
    VIBE_QMOOD,
    VIBE_SOUNDS
  }
}
