const {test} = require('node:test')
const assert = require('node:assert/strict')
const {parseSpotifyUrl} = require('../spotify.js')

test('parses standard Spotify playlist, album, and track links', () => {
  const p = parseSpotifyUrl('https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn?si=abc123')
  assert.equal(p.type, 'playlist')
  assert.equal(p.id, '37i9dQZF1DWWQRwui0ExPn')
  assert.equal(p.embedUrl, 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0')

  const intl = parseSpotifyUrl('https://open.spotify.com/intl-en/album/4aawyAB9vmqN3uQ7FjRGTy')
  assert.equal(intl.type, 'album')
  assert.equal(intl.id, '4aawyAB9vmqN3uQ7FjRGTy')

  const uri = parseSpotifyUrl('spotify:track:4uLU6hMCjMI75M1A2tKUQC')
  assert.equal(uri.type, 'track')
  assert.equal(uri.id, '4uLU6hMCjMI75M1A2tKUQC')
})

test('rejects invalid hosts, unsupported types, and malformed IDs', () => {
  assert.equal(parseSpotifyUrl(''), null)
  assert.equal(parseSpotifyUrl('https://example.com/playlist/37i9dQZF1DWWQRwui0ExPn'), null)
  assert.equal(parseSpotifyUrl('http://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn'), null)
  assert.equal(parseSpotifyUrl('https://open.spotify.com/artist/37i9dQZF1DWWQRwui0ExPn'), null)
  assert.equal(parseSpotifyUrl('https://open.spotify.com/playlist/bad'), null)
  assert.equal(parseSpotifyUrl('javascript:alert(1)'), null)
})
