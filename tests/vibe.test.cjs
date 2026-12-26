const {test} = require('node:test')
const assert = require('node:assert/strict')
const {encodeVibeHash, decodeVibeHash, sanitizeRoomName} = require('../vibe.js')

test('encodeVibeHash and decodeVibeHash round-trip valid room state cleanly', () => {
  const state = {
    scene: 'konbini',
    weather: 'snow',
    viz: 'aurora',
    grade: 'night',
    quoteMood: 'moving-on',
    tapeWarmth: true,
    mix: {rain: 45, vinyl: 22, street: 18}
  }
  const hash = encodeVibeHash(state)
  assert.ok(hash.startsWith('#scene=konbini'))
  const decoded = decodeVibeHash(hash)
  assert.deepEqual(decoded, state)
})

test('decodeVibeHash rejects invalid values and clamps mix volumes safely', () => {
  assert.equal(decodeVibeHash(''), null)
  assert.equal(decodeVibeHash('#foo=bar&scene=../../etc/passwd'), null)
  const decoded = decodeVibeHash('#scene=ramen&weather=lava&viz=laser&mix=rain:999,bad:50,vinyl:12')
  assert.deepEqual(decoded, {
    scene: 'ramen',
    mix: {rain: 100, vinyl: 12}
  })
})

test('encodeVibeHash omits default neutral values for compact URLs', () => {
  const hash = encodeVibeHash({scene: 'train', weather: 'auto', viz: 'horizon', grade: 'scene', quoteMood: 'all', tapeWarmth: false, mix: {}})
  assert.equal(hash, '#scene=train')
})

test('sanitizeRoomName trims whitespace and caps length', () => {
  assert.equal(sanitizeRoomName('   Late   Night   Rain  '), 'Late Night Rain')
  assert.equal(sanitizeRoomName('A'.repeat(60)).length, 32)
})
