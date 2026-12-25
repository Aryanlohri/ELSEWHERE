const {test} = require('node:test')
const assert = require('node:assert/strict')
const {formatDuration, normalizeAudiusTrack, normalizeAudiusArtist} = require('../audius.js')

test('formatDuration renders minutes and hours cleanly', () => {
  assert.equal(formatDuration(191), '03:11')
  assert.equal(formatDuration(3725), '1:02:05')
})

test('normalizeAudiusTrack extracts cover art, stream URL, and artist fields', () => {
  const raw = {
    id: 'gWd2p',
    title: 'Lofi Type Beat',
    genre: 'Electronic',
    mood: 'Chill',
    duration: 191,
    play_count: 15069,
    artwork: {
      '150x150': 'https://cdn.example.com/150.jpg',
      '480x480': 'https://cdn.example.com/480.jpg'
    },
    user: {id: '827EP', name: 'Beats Love', handle: 'beatslove'}
  }
  const t = normalizeAudiusTrack(raw)
  assert.equal(t.id, 'gWd2p')
  assert.equal(t.name, 'Lofi Type Beat')
  assert.equal(t.artist, 'Beats Love')
  assert.equal(t.artistId, '827EP')
  assert.equal(t.artSmall, 'https://cdn.example.com/150.jpg')
  assert.equal(t.artMed, 'https://cdn.example.com/480.jpg')
  assert.equal(t.source, 'audius')
  assert.equal(t.isTrack, true)
  assert.match(t.url, /^https:\/\/api\.audius\.co\/v1\/tracks\/gWd2p\/stream\?app_name=Elsewhere$/)
})

test('normalizeAudiusTrack skips invalid/too-short tracks and rejects non-https art', () => {
  assert.equal(normalizeAudiusTrack({id:'x', title:'Too Short', duration:10}), null)
  const t = normalizeAudiusTrack({id:'ok1', title:'Valid', duration:180, artwork:{'150x150':'http://insecure.jpg'}})
  assert.equal(t.artSmall, '')
})

test('normalizeAudiusArtist handles user profiles safely', () => {
  const a = normalizeAudiusArtist({id:'31G5k', name:'iconoschill', handle:'iconos', track_count:8})
  assert.equal(a.id, '31G5k')
  assert.equal(a.name, 'iconoschill')
  assert.equal(a.trackCount, 8)
})
