const {test} = require('node:test')
const assert = require('node:assert/strict')
const {stationLocalHour, stationLocalTime, solarElevation, solarPhase, moodGradeOverlay} = require('../solar.js')

test('stationLocalHour wraps cleanly across longitudes', () => {
  const noonUtc = Date.UTC(2026, 5, 21, 12, 0, 0)
  assert.equal(stationLocalTime(0, noonUtc), '12:00')
  assert.equal(stationLocalTime(135, noonUtc), '21:00')
  assert.equal(stationLocalTime(-75, noonUtc), '07:00')
  const h = stationLocalHour(180, noonUtc)
  assert.ok(h >= 0 && h < 24)
})

test('solarElevation and solarPhase classify day and night plausibly', () => {
  const noonUtc = Date.UTC(2026, 5, 21, 12, 0, 0)
  assert.ok(solarElevation(40, 0, noonUtc) > 50)
  assert.equal(solarPhase(40, 0, noonUtc).id, 'day')
  assert.ok(solarElevation(40, 180, noonUtc) < -15)
  assert.equal(solarPhase(40, 180, noonUtc).id, 'night')
})

test('moodGradeOverlay returns scene neutral and active overlays', () => {
  assert.equal(moodGradeOverlay('scene', 35, 139), 'none')
  assert.match(moodGradeOverlay('dusk', 35, 139), /linear-gradient/)
  assert.match(moodGradeOverlay('night', 35, 139), /linear-gradient/)
  assert.match(moodGradeOverlay('sync', 35, 139), /linear-gradient/)
})
