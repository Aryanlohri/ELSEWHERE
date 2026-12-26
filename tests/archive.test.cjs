const {test} = require('node:test')
const assert = require('node:assert/strict')
const {
  buildArchiveSearchUrl,
  parseArchiveLength,
  buildMirrorUrls,
  extractArchiveTracks,
  buildArchiveSimilarQuery,
  dedupeMergedTracks
} = require('../archive.js')

test('buildArchiveSearchUrl excludes audiobooks, podcasts, and librivox', () => {
  const url = buildArchiveSearchUrl('lofi piano', 10)
  assert.ok(url.startsWith('https://archive.org/advancedsearch.php?'))
  assert.match(url, /-subject%3Aaudiobook/)
  assert.match(url, /-subject%3Apodcast/)
  assert.match(url, /-subject%3Alibrivox/)
  assert.equal(buildArchiveSearchUrl('   '), null)
})

test('buildMirrorUrls returns deduplicated direct mirror failover chain', () => {
  const meta = {
    server: 'ia800103.us.archive.org',
    d1: 'ia600103.us.archive.org',
    d2: 'ia800103.us.archive.org',
    dir: '/0/items/tape-1'
  }
  assert.deepEqual(buildMirrorUrls(meta, 'tape-1', '01.mp3'), [
    'https://ia800103.us.archive.org/0/items/tape-1/01.mp3',
    'https://ia600103.us.archive.org/0/items/tape-1/01.mp3',
    'https://archive.org/download/tape-1/01.mp3'
  ])
})

test('extractArchiveTracks filters playable audio and attaches tags + source badge', () => {
  const meta = {
    server: 'ia800103.us.archive.org',
    d1: 'ia600103.us.archive.org',
    dir: '/0/items/rain-lp',
    metadata: {title: 'Rain LP', creator: 'Night Trio', subject: ['jazz', 'lofi', 'music', 'mp3']},
    files: [
      {name: '01_blue.mp3', title: 'Blue Rain', size: '3200000', length: '03:20'},
      {name: '02_tiny.mp3', size: '10000', length: '2'},
      {name: 'cover.png', size: '90000'}
    ]
  }
  const tracks = extractArchiveTracks(meta, 'rain-lp')
  assert.equal(tracks.length, 1)
  assert.equal(tracks[0].source, 'archive')
  assert.equal(tracks[0].length, 200)
  assert.deepEqual(tracks[0].subjects, ['jazz', 'lofi'])
  assert.ok(tracks[0].fallbackUrls.length >= 2)
})

test('parseArchiveLength, buildArchiveSimilarQuery, and dedupeMergedTracks work cleanly', () => {
  assert.equal(parseArchiveLength('04:05'), 245)
  assert.equal(buildArchiveSimilarQuery({subjects: ['ambient', 'piano']}), '"ambient" OR "piano"')
  const merged = dedupeMergedTracks(
    [{name: 'Rain Song', artist: 'A', url: 'https://a/1', source: 'audius'}],
    [
      {name: 'Rain Song', artist: 'A', url: 'https://b/2', source: 'archive'},
      {name: 'Moon Drift', artist: 'B', url: 'https://b/3', source: 'archive'}
    ]
  )
  assert.equal(merged.length, 2)
  assert.equal(merged[0].source, 'audius')
  assert.equal(merged[1].source, 'archive')
})
