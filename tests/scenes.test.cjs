const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const file = name => fs.readFileSync(path.join(__dirname,'..',name))

test('the directory has a default station and searchable locations', () => {
  const stations = vm.runInNewContext(file('data.js').toString()+';stations')
  assert.ok(stations.find(s=>s.name==='Lofi 24/7'))
  assert.ok(stations.every(s=>s.name && s.city && s.country && s.url.startsWith('https://')))
  assert.ok(new Set(stations.map(s=>s.country)).size>100)
})

test('all four backgrounds have matching source artwork and animation', () => {
  const effects = file('assets/atmosphere.js').toString()
  const source = file('assets/illustrations.js').toString()
  const drawings = Array.from(source.matchAll(/\{id:'(\w+)', title:/g), m=>m[1])
  assert.equal(new Set(drawings).size,4)
  for (const id of drawings) {
    assert.equal(file('assets/'+id+'.png').toString('ascii',1,4),'PNG')
    assert.ok(effects.includes('painters.'+id+'='))
  }
})

test('rain is a local, complete WAV file', () => {
  const bytes = file('assets/rain.wav')
  assert.equal(bytes.toString('ascii',0,4),'RIFF')
  assert.equal(bytes.toString('ascii',8,12),'WAVE')
  assert.equal(bytes.length,bytes.readUInt32LE(4)+8)
})

test('all scripts and style sheets are local and camera embeds are absent', () => {
  const html = file('index.html').toString()
  assert.doesNotMatch(html,/<iframe|camera\.js|youtube\.com/)
  for (const [,name] of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) {
    assert.ok(file(name).length)
  }
})
