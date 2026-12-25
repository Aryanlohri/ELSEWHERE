const {test} = require('node:test')
const assert = require('node:assert/strict')
const {breathPhaseAt, computeSevenDayStats} = require('../focus.js')

test('breathPhaseAt cycles cleanly through Box 4-4-4-4 phases', () => {
  assert.equal(breathPhaseAt('box', 0.5).name, 'Inhale')
  assert.equal(breathPhaseAt('box', 4.5).name, 'Hold')
  assert.equal(breathPhaseAt('box', 8.5).name, 'Exhale')
  assert.equal(breathPhaseAt('box', 12.5).name, 'Rest')
  assert.equal(breathPhaseAt('box', 16.2).name, 'Inhale')
})

test('computeSevenDayStats aggregates last 7 days and computes streak', () => {
  const now = new Date(2026, 11, 25, 18, 0, 0).getTime()
  const history = [
    {ts: now, duration: 25},
    {ts: now - 3600000, duration: 15},
    {ts: now - 86400000, duration: 30},
    {ts: now - 2 * 86400000, duration: 45}
  ]
  const stats = computeSevenDayStats(history, now)
  assert.equal(stats.days.length, 7)
  assert.equal(stats.days[6].mins, 40)
  assert.equal(stats.days[5].mins, 30)
  assert.equal(stats.maxMins, 45)
  assert.equal(stats.streak, 3)
})
