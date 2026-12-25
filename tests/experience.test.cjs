const {test} = require('node:test')
const assert = require('node:assert/strict')
const {newSession, remainingSeconds, nextSession, timerText} = require('../focus.js')

test('focus and break presets have independent durations', () => {
  assert.equal(remainingSeconds(newSession()), 1500)
  assert.equal(remainingSeconds(newSession('Break')), 300)
  assert.equal(timerText(remainingSeconds(newSession('Focus', 90))), '90:00')
  assert.equal(timerText(9), '00:09')
})

test('the wall clock keeps counting when the tab is hidden', () => {
  const task = {...newSession(), end:1000000}
  assert.equal(remainingSeconds(task, 999500), 1)
  assert.equal(remainingSeconds(task, 1000500), 0)
  const paused = {...task, end:0, remaining:42}
  assert.equal(remainingSeconds(paused, 4000000),42)
})

test('automatic breaks use the original focus deadline', () => {
  const completed = {...newSession('Focus',40),end:200000}
  const pause = nextSession(completed,true,320000)
  assert.equal(pause.mode,'Break')
  assert.equal(remainingSeconds(pause,320000),180)
  assert.equal(nextSession(pause,true,510000).mode,'Focus')
  assert.deepEqual(nextSession(completed,false,320000),newSession('Focus',40))
  assert.deepEqual(nextSession(completed,true,520000),newSession('Focus',40))
})
