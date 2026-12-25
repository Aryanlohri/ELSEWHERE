const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
function clock(prefs){
 const code=fs.readFileSync(require.resolve('../assets/experience.js'),'utf8')
 return vm.runInNewContext(code+'\n;({lightingMode,momentOfDay})',{prefs,document:{addEventListener(){}}})
}
test('the cycle wraps at midnight and keeps its speed after a reload',()=>{
 const c=clock({lightMode:'cycle',minute:1380,anchor:100,dayLength:60})
 assert.equal(c.momentOfDay(150100),0)
 assert.equal(c.momentOfDay(3600100),1380)
})
test('midnight can be frozen and old presets keep their light',()=>{
 assert.equal(clock({lightMode:'frozen',minute:0}).momentOfDay(),0)
 assert.equal(clock({conditions:'rain'}).lightingMode(),'original')
 assert.equal(clock({conditions:'auto'}).lightingMode(),'local')
})
