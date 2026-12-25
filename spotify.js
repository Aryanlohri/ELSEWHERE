// Pure Spotify URL / URI parser for safe, zero-auth embed playback.
// Accepts playlist, album, and track links from open.spotify.com or spotify: URIs.

const SPOTIFY_TYPES = new Set(['playlist', 'album', 'track'])
const SPOTIFY_ID_RE = /^[A-Za-z0-9]{16,32}$/

function parseSpotifyUrl(input) {
  const raw = String(input || '').trim()
  if (!raw) return null

  let type = '', id = ''

  // spotify:playlist:37i9dQZF1DWWQRwui0ExPn
  const uriMatch = raw.match(/^spotify:(playlist|album|track):([A-Za-z0-9]{16,32})$/i)
  if (uriMatch) {
    type = uriMatch[1].toLowerCase()
    id = uriMatch[2]
  } else {
    let url
    try {
      url = new URL(raw.startsWith('open.spotify.com') ? 'https://' + raw : raw)
    } catch {
      return null
    }
    if (url.protocol !== 'https:' || !/(^|\.)open\.spotify\.com$/i.test(url.hostname)) return null
    const parts = url.pathname.split('/').filter(Boolean)
    // Allow optional locale segment like /intl-en/playlist/<id>
    const offset = parts[0] && /^intl-[a-z]{2}(-[a-z]{2})?$/i.test(parts[0]) ? 1 : 0
    // Allow /embed/playlist/<id> as well
    const embedOffset = parts[offset] === 'embed' ? offset + 1 : offset
    type = (parts[embedOffset] || '').toLowerCase()
    id = parts[embedOffset + 1] || ''
  }

  if (!SPOTIFY_TYPES.has(type) || !SPOTIFY_ID_RE.test(id)) return null

  return {
    type,
    id,
    embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
    openUrl: `https://open.spotify.com/${type}/${id}`
  }
}

if (typeof module !== 'undefined') {
  module.exports = {parseSpotifyUrl}
}
