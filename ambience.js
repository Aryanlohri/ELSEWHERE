const channels={rain:'Rain on glass',street:'Street',cafe:'Café',wind:'Wind',vinyl:'Vinyl',fire:'Fireplace',birds:'Birdsong',water:'Water',rail:'Train carriage',insects:'Evening insects',rumble:'Distant thunder'}
let ac,bus,air,streetPan,clickBuffer,alone=false,fadeFactor=1
const layers={}
async function clip(name){
 const res=await fetch('assets/'+name+'.wav')
 if(!res.ok)throw Error(name)
 return ac.decodeAudioData(await res.arrayBuffer())
}
function initSound(){
 if(!window.AudioContext)return
 if(ac){ac.resume();return}
 ac=new AudioContext()
 bus=ac.createGain();bus.connect(ac.destination)
 air=ac.createBiquadFilter();air.type='lowpass';air.connect(bus)
 streetPan=ac.createStereoPanner();streetPan.connect(air)
 const sweep=ac.createOscillator(),depth=ac.createGain()
 sweep.frequency.value=.053;depth.gain.value=.76
 sweep.connect(depth).connect(streetPan.pan);sweep.start()
 for(const k in channels){
  const gain=ac.createGain()
  gain.gain.value=0
  gain.connect(k==='street'?streetPan:['wind','rain','birds','water'].includes(k)?air:bus)
  layers[k]=gain
  clip(k).then(buffer=>{
   const s=ac.createBufferSource()
   s.buffer=buffer;s.loop=true;s.playbackRate.value=.96+Math.random()*.08
   s.connect(gain);s.start(0,Math.random()*6)
  }).catch(()=>notify('Ambience unavailable · Open with Play Elsewhere'))
 }
 clip('click').then(b=>clickBuffer=b).catch(()=>{})
 adjust()
}
function mechanical(){
 if(!prefs.clicks)return
 initSound()
 if(!clickBuffer)return
 const s=ac.createBufferSource(),gain=ac.createGain()
 gain.gain.value=.21;s.buffer=clickBuffer;s.connect(gain).connect(ac.destination);s.start()
}
function layerVolume(k){
 if(prefs.follow){
  if(k==='rain')return effect()==='rain'?62:0
  if(k==='wind')return Math.round(Math.min(60,wind+5))
  if(k==='birds'&&sunPosition(place()).elevation<0)return 0
 }
 return prefs.mix[k]||0
}
function adjust(){
 const on=alone||audio.hasAttribute('src')
 $('ambient').textContent=on&&!prefs.silent?'Silence ambience':'Listen to ambience'
 $('ambient').ariaPressed=String(on&&!prefs.silent)
 if(!ac)return
 const at=ac.currentTime
 bus.gain.setTargetAtTime(on&&!prefs.silent?fadeFactor*.65:0,at,.14)
 air.frequency.setTargetAtTime(prefs.openWindow?16000:1550,at,.22)
 for(const [k,gain] of Object.entries(layers)){
  gain.gain.setTargetAtTime(layerVolume(k)/100,at,.24)
 }
}
function setupSound(){
 $('ambient').onclick=()=>{
  initSound()
  if(audio.hasAttribute('src'))prefs.silent=!prefs.silent
  else{alone=!alone||prefs.silent;prefs.silent=false}
  adjust();persist()
 }
 for(const [k,name] of Object.entries(channels)){
  const l=document.createElement('label'),el=document.createElement('input')
  el.type='range';el.id='mix-'+k;l.append(name,el);$('mixers').append(l)
  el.oninput=()=>{
   initSound()
   if(prefs.follow&&['rain','wind','birds'].includes(k)){
    for(const n of ['rain','wind','birds'])prefs.mix[n]=+$('mix-'+n).value
    prefs.follow=$('follow').checked=false
   }
   prefs.mix[k]=+el.value;prefs.silent=false
   if(!audio.hasAttribute('src'))alone=true
   persist();adjust()
  }
 }
}
function showMix(){
 for(const k in channels)$('mix-'+k).value=layerVolume(k)
 $('conditions').value=prefs.conditions
 $('musicLevel').value=prefs.volume
 rangeInk()
}
