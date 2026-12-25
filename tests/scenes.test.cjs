const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')

const file=name=>path.join(__dirname,'..',name)
const scripts=['data.js','ambience.js','assets/elsewhere.js']
const code=scripts.map(name=>fs.readFileSync(file(name),'utf8')).join('\n')
const {illustrations,prefs,preset,channels}=vm.runInNewContext(
 code+'\nconst prefs={}\n;({illustrations,prefs,preset,channels})'
)

for(const scene of illustrations){
 test(scene.name+' has a station, artwork and matching sound layers',()=>{
  assert.equal(preset(scene).name,scene.station)
  assert.equal(prefs.art,scene.id)
  assert.equal(prefs.conditions,scene.weather)
  assert.notStrictEqual(prefs.mix,scene.mix)
  assert.ok(fs.statSync(file('assets/'+scene.id+'.png')).size>0)
  for(const [channel,volume] of Object.entries(scene.mix)){
   assert.ok(channels[channel],channel)
   assert.ok(volume>=0&&volume<=100)
   assert.ok(fs.statSync(file('assets/'+channel+'.wav')).size>44)
  }
 })
}

test('all mixer loops and passing traffic are readable WAVs',()=>{
 for(const name of [...Object.keys(channels),'car']){
  const bytes=fs.readFileSync(file('assets/'+name+'.wav'))
  assert.equal(bytes.toString('ascii',0,4),'RIFF',name)
  assert.equal(bytes.toString('ascii',8,12),'WAVE',name)
  assert.ok(bytes.length>=bytes.readUInt32LE(4)+8,name)
 }
})
