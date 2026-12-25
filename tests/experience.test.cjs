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

function expiredSession(mode,autoBreak){
 const storage=new Map([
  ['focusTask',JSON.stringify({mode,remaining:60,duration:1,end:Date.now()-100})],
  ['autoBreak',JSON.stringify(autoBreak)]
 ])
 const nodes={timerModes:{children:[]}}
 const ctx={
  document:{activeElement:null},$:id=>nodes[id]??={},
  localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},
  matchMedia:()=>({matches:false}),fadeFactor:1,ac:null,drawStillness(){},
  adjust(){},audio:{volume:1},alone:true,player:null,stopped:false
 }
 const source=fs.readFileSync(require.resolve('../room.js'),'utf8')
 return vm.runInNewContext(source+`
 wake=()=>{};notify=()=>{}
 function stopRadio(){stopped=true}
 drawTimer()
 returnState={task,seconds:seconds(),stopped,alone}
 `,ctx)
}
test('completing focus respects the automatic break preference',()=>{
 const session=expiredSession('Focus',true)
 assert.equal(session.task.mode,'Break')
 assert.equal(session.task.duration,5)
 assert.ok(session.seconds>=299&&session.seconds<=300)
 assert.equal(expiredSession('Focus',false).task.end,0)
 assert.equal(expiredSession('Break',true).task.end,0)
})
test('sleep ends playback and ambience even with automatic breaks enabled',()=>{
 const session=expiredSession('Sleep',true)
 assert.equal(session.stopped,true)
 assert.equal(session.alone,false)
 assert.equal(session.task.end,0)
})
