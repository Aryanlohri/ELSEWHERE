const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const file = name => fs.readFileSync(path.join(__dirname,'..',name))

function serverAliases() {
  const srv = file('server.cjs').toString()
  const match = srv.match(/const aliases = (\{[\s\S]*?\})/)
  return match ? vm.runInNewContext('(' + match[1] + ')') : {}
}

test('the directory has a default station and searchable locations', () => {
  const stations = vm.runInNewContext(file('data.js').toString()+';stations')
  assert.ok(stations.find(s=>s.name==='Lofi 24/7'))
  assert.ok(stations.every(s=>s.name && s.city && s.country && s.url.startsWith('https://')))
  assert.ok(new Set(stations.map(s=>s.country)).size>100)
})

test('all backgrounds have matching source artwork or procedural painter', () => {
  const effects = file('assets/atmosphere.js').toString()
  const source = file('assets/illustrations.js').toString()
  const aliases = serverAliases()
  const entries = Array.from(source.matchAll(/\{id:'(\w+)',[^}]*\}/g))
  assert.ok(entries.length >= 13)
  assert.equal(new Set(entries.map(m=>m[1])).size, entries.length)
  for (const [block, id] of entries) {
    assert.ok(effects.includes('painters.'+id+' =') || effects.includes('painters.'+id+'='), 'Missing painter for ' + id)
    if (!block.includes('procedural:true')) {
      const extMatch = block.match(/ext:'(\w+)'/)
      const ext = extMatch ? extMatch[1] : 'png'
      const logical = 'assets/' + id + '.' + ext
      const real = aliases[logical] || logical
      const bytes = file(real)
      if (ext === 'png') {
        assert.equal(bytes.toString('ascii',1,4), 'PNG', real)
      } else if (ext === 'webp') {
        assert.equal(bytes.toString('ascii',0,4), 'RIFF', real)
        assert.equal(bytes.toString('ascii',8,12), 'WEBP', real)
      } else {
        assert.equal(bytes[0], 0xFF, real)
        assert.equal(bytes[1], 0xD8, real)
      }
    }
  }
})

test('all wired ambient soundscape loops are local, complete WAV files', () => {
  const source = file('assets/soundscape.js').toString()
  const wavs = Array.from(source.matchAll(/src:'(assets\/\w+\.wav)'/g), m => m[1])
  assert.ok(wavs.length >= 10)
  for (const wav of wavs) {
    const bytes = file(wav)
    assert.equal(bytes.toString('ascii',0,4),'RIFF', wav)
    assert.equal(bytes.toString('ascii',8,12),'WAVE', wav)
    assert.equal(bytes.length,bytes.readUInt32LE(4)+8, wav)
  }
})

test('all scripts and style sheets are local and camera embeds are absent', () => {
  const html = file('index.html').toString()
  assert.doesNotMatch(html,/<iframe|camera\.js|youtube\.com/)
  for (const [tag,name] of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) {
    if (/rel="preconnect"/.test(tag)) continue
    assert.ok(file(name).length, name)
  }
})
