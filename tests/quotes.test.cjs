const {test} = require('node:test')
const assert = require('node:assert/strict')
const {DEFAULT_QUOTES, createQuotePool, drawNextQuote, QUOTE_MOODS} = require('../quotes.js')

test('default quote deck covers all four moods with 160 concise poetic lines', () => {
  assert.equal(DEFAULT_QUOTES.length, 160)
  for (const mood of QUOTE_MOODS.filter(m => m !== 'all' && m !== 'saved')) {
    const subset = DEFAULT_QUOTES.filter(q => q.mood === mood)
    assert.equal(subset.length, 40, 'Expected 40 quotes for ' + mood)
  }
  assert.ok(DEFAULT_QUOTES.every(q => q.text.length > 10 && q.text.length <= 120))
})

test('saved pool filters to user-saved quotes safely', () => {
  const saved = createQuotePool([], 'saved', ['m01', 'v02'])
  assert.deepEqual(saved.map(q => q.id), ['m01', 'v02'])
  const fallback = createQuotePool([], 'saved', [])
  assert.equal(fallback.length, DEFAULT_QUOTES.length)
})

test('shuffle-bag draws every quote once before repeating and avoids boundary repeat', () => {
  const pool = createQuotePool([], 'motivational')
  const seen = new Set()
  let state = {mood: 'motivational', bag: [], seenAt: {}, currentId: null}
  let lastId = null
  for (let i = 0; i < pool.length; i++) {
    const res = drawNextQuote(state, pool, Math.random, 1000 + i)
    assert.ok(!seen.has(res.quote.id), 'Repeated quote inside single cycle: ' + res.quote.id)
    seen.add(res.quote.id)
    lastId = res.quote.id
    state = res.state
  }
  assert.equal(seen.size, pool.length)
  const wrapped = drawNextQuote(state, pool, Math.random, 9999)
  assert.notEqual(wrapped.quote.id, lastId)
})
