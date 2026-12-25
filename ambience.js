const channels={rain:'Rain on glass',street:'Street',cafe:'Café',wind:'Wind',vinyl:'Vinyl',fire:'Fireplace',birds:'Birdsong',water:'Water',rail:'Train carriage',insects:'Evening insects',rumble:'Distant thunder',surf:'Ocean surf',vent:'Air conditioner',keys:'Keyboard'}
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
 air=ac.createBiquadFilter();air.type='lowpass';air.connect(outdoorGain=ac.createGain());outdoorGain.connect(bus)
 streetPan=ac.createStereoPanner();streetPan.connect(air)
 const sweep=ac.createOscillator(),depth=ac.createGain()
 sweep.frequency.value=.053;depth.gain.value=.76
 sweep.connect(depth).connect(streetPan.pan);sweep.start()
 for(const k in channels){
  const gain=ac.createGain()
  gain.gain.value=0
  gain.connect(k==='street'?streetPan:['wind','rain','birds','water','surf','insects','rumble'].includes(k)?air:bus)
  layers[k]=gain
  clip(k).then(buffer=>{
   const s=ac.createBufferSource()
   s.buffer=buffer;s.loop=true;s.playbackRate.value=.96+Math.random()*.08
   s.connect(gain);s.start(0,Math.random()*6)
  }).catch(()=>notify('Ambience unavailable · Open with Play Elsewhere'))
 }
 clip('car').then(b=>carBuffer=b).catch(()=>{})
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
 outdoorGain.gain.setTargetAtTime(prefs.openWindow?1.12:.72,at,.24)
 for(const [k,gain] of Object.entries(layers)){
  gain.gain.setTargetAtTime(layerVolume(k)/100,at,.24)
 }
}
function setupSound(){
 setInterval(drawMeter,100)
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

let outdoorGain,carBuffer
function passingCar(){
 if(!ac||!carBuffer||!layerVolume('street')||prefs.silent||(!alone&&!audio.hasAttribute('src')))return
 const source=ac.createBufferSource(),gain=ac.createGain(),pan=ac.createStereoPanner(),now=ac.currentTime
 source.buffer=carBuffer
 pan.pan.setValueAtTime(-.92,now);pan.pan.linearRampToValueAtTime(.92,now+5)
 gain.gain.setValueAtTime(0,now)
 gain.gain.linearRampToValueAtTime(layerVolume('street')*.009,now+1.8)
 gain.gain.linearRampToValueAtTime(0,now+4.65)
 source.connect(pan).connect(gain).connect(air);source.start();source.stop(now+4.7)
}

// Use a read-only tap where the browser exposes the station's audio track.
// Cross-origin or protected streams retain their native playback path.
let meterSource,meterTrack,analyser
const bins=new Uint8Array(128)
function releaseMeter(){
 meterSource?.disconnect();meterTrack?.stop()
 meterSource=meterTrack=analyser=null
}
function attachMeter(){
 releaseMeter()
 if(!ac||!motionAllowed()||prefs.mode!=='art')return
 try{
  const track=audio.captureStream?.().getAudioTracks()[0]
  if(!track)return
  meterTrack=track
  meterSource=ac.createMediaStreamSource(new MediaStream([track]))
  analyser=ac.createAnalyser();analyser.fftSize=256
  meterSource.connect(analyser)
 }catch{releaseMeter()}
}
function drawMeter(){
 if(document.hidden||prefs.mode!=='art'||!motionAllowed()||!document.body.classList.contains('playing'))return
 if(analyser)analyser.getByteFrequencyData(bins)
 const live=analyser&&bins.some(x=>x>0)
 for(const [i,bar] of [...$('signal').children].entries()){
  const power=live?bins[[1,2,3,5,8,13,20][i]]/255:.5+.32*Math.sin(i*5+audio.currentTime*(5+i))
  bar.style.height=(audio.muted||!prefs.volume?2:2+13*power)+'px'
 }
}
