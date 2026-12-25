const {test} = require('node:test')
const assert = require('node:assert/strict')
const {buildArchiveSearchUrl, parseLengthSeconds, formatDuration, extractArchiveTracks} = require('../archive.js')

test('buildArchiveSearchUrl targets audio items sorted by downloads', () => {
  const url = buildArchiveSearchUrl('ambient piano', 15)
  assert.ok(url.startsWith('https://archive.org/advancedsearch.php?'))
  assert.match(url, /mediatype%3Aaudio/)
  assert.match(url, /rows=15/)
  assert.equal(buildArchiveSearchUrl('   '), null)
})

test('extractArchiveTracks prefers direct mirror URL to skip 302 redirect', () => {
  const meta = {
    server: 'ia800103.us.archive.org',
    dir: '/0/items/fast-tape',
    metadata: {title: 'Fast Tape', creator: 'Studio'},
    files: [{name: '01_track.mp3', title: 'Track One', size: '2500000', length: '120'}]
  }
  const tracks = extractArchiveTracks(meta, 'fast-tape')
  assert.equal(tracks[0].url, 'https://ia800103.us.archive.org/0/items/fast-tape/01_track.mp3')
})

test('parseLengthSeconds and formatDuration handle seconds and clock strings', () => {
  assert.equal(parseLengthSeconds('143.54'), 144)
  assert.equal(parseLengthSeconds('04:12'), 252)
  assert.equal(parseLengthSeconds('1:02:05'), 3725)
  assert.equal(formatDuration(252), '04:12')
  assert.equal(formatDuration(3725), '1:02:05')
})

test('extractArchiveTracks filters valid MP3s and builds safe download URLs', () => {
  const meta = {
    metadata: {title: 'Midnight Tape', creator: 'Quiet Ensemble'},
    files: [
      {name: '01_rain_song.mp3', title: 'Rain Song', size: '3500000', length: '210'},
      {name: '02_tiny_sample.mp3', size: '12000', length: '2'},
      {name: 'cover.jpg', size: '150000'},
      {name: 'sub/03 morning mist.mp3', size: '4200000', length: '03:05'}
    ]
  }
  const tracks = extractArchiveTracks(meta, 'midnight-tape-1')
  assert.equal(tracks.length, 2)
  assert.equal(tracks[0].name, 'Rain Song')
  assert.equal(tracks[0].isTrack, true)
  assert.equal(tracks[0].url, 'https://archive.org/download/midnight-tape-1/01_rain_song.mp3')
  assert.equal(tracks[1].name, 'morning mist')
  assert.equal(tracks[1].length, 185)
  assert.equal(tracks[1].url, 'https://archive.org/download/midnight-tape-1/sub/03%20morning%20mist.mp3')
})
