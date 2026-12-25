const rooms=[
 ['tokyo','Tokyo','Japan','Ebisu','Listening café','Asia/Tokyo',35.647,139.71,{street:23,cafe:20,vinyl:8}],
 ['ny','New York','United States','Manhattan','High-rise penthouse','America/New_York',40.75,-73.98,{street:43,vinyl:15}],
 ['paris','Paris','France','Montmartre','Parisian apartment','Europe/Paris',48.885,2.34,{street:18,cafe:12,birds:26}],
 ['kyoto','Kyoto','Japan','Higashiyama','Garden tea house','Asia/Tokyo',35.006,135.78,{birds:34,water:25}],
 ['swiss','Chur','Switzerland','Graubünden','Alpine cabin','Europe/Zurich',46.85,9.53,{fire:55,vinyl:9}],
 ['seoul','Seoul','South Korea','Han River','Riverside study','Asia/Seoul',37.52,126.98,{street:26,vinyl:11}],
 ['venice','Venice','Italy','Grand Canal','Venetian balcony','Europe/Rome',45.435,12.33,{water:52,cafe:10}],
 ['nordic','Helsinki','Finland','South Harbour','Nordic library','Europe/Helsinki',60.17,24.96,{cafe:12,fire:14,water:17}]
].map(([id,city,country,district,title,zone,y,x,mix])=>({id,city,country,district,title,zone,y,x,mix}))
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const motionAllowed=()=>prefs.motion&&!reducedMotion.matches
let prefs={room:'tokyo',mode:'room',lampLevel:85,autoLamp:true,volume:65,conditions:'auto',mix:{...rooms[0].mix},silent:false,follow:true,openWindow:false,motion:true,clicks:true,idle:true,objects:true,...read('roomSettings',{})}
let spaces=read('spaces',[]),noticeTimer,lightStrength=.85
const persist=()=>save('roomSettings',prefs)
function room(){return rooms.find(r=>r.id===prefs.room)||rooms[0]}
function place(){return prefs.mode==='room'?room():current}
function effect(){return prefs.conditions==='auto'?kind:prefs.conditions}
function notify(t){
 $('notice').textContent=t;$('notice').classList.add('show');clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2800)
}
function closePanels(){document.querySelectorAll('dialog[open]').forEach(d=>d.close())}
function openPanel(id){
 closePanels();wake()
 if(id==='rooms')sceneTab(prefs.mode==='art')
 if(id==='library')renderSaved()
 if(id==='soundPanel')showMix()
 if(id==='timerPanel')drawTimer()
 $(id).showModal()
}
function useCityWeather(){
 if(prefs.mode!=='art')return
 prefs.mix={...room().mix}
 prefs.conditions='auto'
 prefs.follow=true
}
function returnToRoom(message){
 prefs.mode='room';renderPlace();loadWeather();notify(message)
}
function renderPlace(){
 const p=place(),live=prefs.mode==='live',photoMode=prefs.mode==='photo'
 placeRequest?.abort()
 if(!live)removeFeed()
 document.body.classList.toggle('photo',photoMode)
 document.body.classList.remove('cinema')
 if(prefs.mode!=='art'){
  drawGlobe(p.x,p.y)
  if(!document.querySelector('script[src="assets/model.js"]')){
   const script=document.createElement('script')
   script.src='assets/model.js'
   document.body.append(script)
  }
 }
 $('notice').classList.remove('show')
 $('city').textContent=p.city
 $('city').style.setProperty('--fit',Math.min(9,48/p.city.length)+'vw')
 $('country').textContent=p.district?p.district+', '+p.country:p.country
 document.body.classList.toggle('art',prefs.mode==='art')
 if(prefs.mode==='art')paintScene(artwork())
 else if(photoMode)showPlace(current)
 else{
  $('scene').style.backgroundImage='url(assets/'+room().id+'.png)'
  if(live)selectFeed(current)
 }
 if(motionAllowed()&&prefs.mode!=='art')$('world').animate([{opacity:.35},{opacity:1}],{duration:780,easing:'ease-out'})
 document.body.dataset.room=room().id
 $('mode').innerHTML=icon('camera')+(live?'Vintage room':'Windows')
 $('roomCards').querySelectorAll('button').forEach(b=>b.classList.toggle('chosen',!photoMode&&!live&&b.dataset.room===p.id))
 syncPrefs();persist()
}
function selectRoom(r){
 const station=stations.find(s=>s.city===r.city&&s.country===r.country)||stations.find(s=>s.country===r.country)
 prefs.mode='room';prefs.room=r.id;prefs.conditions='auto';prefs.mix={...r.mix};prefs.follow=true
 closePanels()
 queue=stations
 if(current.city===r.city&&current.country===r.country){renderPlace();loadWeather()}
 else if(station)tune(station,true,audio.hasAttribute('src'),true)
 else{renderPlace();loadWeather()}
 if(current.city!==r.city)notify(r.city+' room · Radio from '+current.city)
}
function relight(){
 const {elevation,morning}=sunPosition(place())
 const day=Math.min(1,Math.max(0,(elevation+12)/35)),gold=Math.max(0,1-Math.abs(elevation-2)/13)
 lightStrength=prefs.autoLamp?1-day*.72:prefs.lampLevel/100
 $('lampLevel').value=Math.round(100*lightStrength)
 if(prefs.mode==='art'){
  paintLight(elevation,morning)
  return
 }
 if(prefs.mode==='photo')colorSky(current)
 else{
  const wet=['snow','rain','fog'].includes(effect())
  const base=['paris','venice','nordic','kyoto'].includes(room().id)?.61:.91
  $('scene').style.filter='brightness('+(base+day*(1.22-base))+') saturate('+(wet?.83:1.01)+')'
  $('light').style.backgroundColor='rgba(6,15,42,'+(1-day)*.115+')'
  $('light').style.backgroundImage='linear-gradient('+(morning?115:250)+'deg,rgba(255,161,81,'+gold*.24+'),transparent 76%)'
 }
 $('bulb').style.opacity=1-lightStrength
 window.radioLight?.(lightStrength,day)
}
function syncPrefs(){
 for(const k of ['autoLamp','objects','clicks','motion','lowPower','uiSounds','idle','openWindow','follow'])$(k).checked=prefs[k]
 document.body.classList.toggle('motion',motionAllowed())
 $('motion').disabled=reducedMotion.matches
 $('motion').checked=motionAllowed()
 $('motion').title=reducedMotion.matches?'Reduced motion is enabled on this device':''
 document.body.classList.toggle('objects',prefs.objects)
 if(!motionAllowed()){$('world').style.setProperty('--px','0px');$('world').style.setProperty('--py','0px')}
 $('conditions').value=prefs.conditions
 if(prefs.mode==='art')syncDeck()
 setLevel(prefs.volume,false);relight();showMix();adjust()
}
function setLevel(n,unmute=true){
 prefs.volume=Math.max(0,Math.min(100,Math.round(n)))
 $('level').value=$('musicLevel').value=prefs.volume
 $('knob').style.setProperty('--turn',(prefs.volume*2.7-135)+'deg')
 audio.volume=prefs.volume/100*fadeFactor
 if(unmute)audio.muted=false
 if(retiring)retiring.muted=audio.muted
 $('mute').textContent=audio.muted?'Unmute radio':'Mute radio'
 $('quickVolume').value=prefs.volume
 $('quickVolume').style.setProperty('--volume',prefs.volume+'%')
 $('quickMute').innerHTML=icon(audio.muted?'silent':'sound')
 $('quickMute').title=$('quickMute').ariaLabel=$('mute').textContent
 persist()
}
function bindKnob(){
 const knob=$('level')
 let start
 knob.onpointerdown=e=>{
  e.preventDefault();knob.setPointerCapture(e.pointerId);knob.focus({preventScroll:true})
  start=[prefs.volume,e.clientX,e.clientY];notify('Volume · '+prefs.volume+'%')
 }
 knob.onpointermove=e=>{
  if(!start)return
  setLevel(start[0]+(e.clientX-start[1]+start[2]-e.clientY)*.68);notify('Volume · '+prefs.volume+'%')
 }
 knob.onlostpointercapture=()=>start=null
 knob.oninput=$('musicLevel').oninput=e=>setLevel(+e.target.value)
 knob.onwheel=e=>{e.preventDefault();setLevel(prefs.volume-3*Math.sign(e.deltaY));notify('Volume · '+prefs.volume+'%')}
 $('mute').onclick=()=>{audio.muted=!audio.muted;setLevel(prefs.volume,false)}
}
function renderSaved(){
 $('spaces').replaceChildren()
 $('spaceName').placeholder=prefs.mode==='art'?artwork().name:place().city
 if(!spaces.length){
  const empty=document.createElement('p')
  empty.textContent='Save this scene, station and sound mix to return here later.'
  $('spaces').append(empty)
 }
 for(const [i,s] of spaces.entries()){
  const row=document.createElement('article'),b=document.createElement('button'),del=document.createElement('button')
  postcardFace(b,s);del.innerHTML=icon('close');del.title='Remove '+s.name;del.ariaLabel=del.title
  del.onclick=()=>removeCard(i)
  b.onclick=()=>{
   closePanels();prefs={art:artwork().id,...structuredClone(s.settings)}
   if(prefs.lightMode==='cycle')prefs.anchor=Date.now()
   desired=feeds.find(f=>f.id===s.feed)
   queue=stations;tune(stations.find(t=>t.url===s.station)||stations[0],true,audio.hasAttribute('src'),true)
  }
  row.append(b,del);$('spaces').append(row)
 }
}
let task=read('focusTask',{mode:'Focus',duration:25,remaining:1500,end:0})
const seconds=()=>task.end?Math.max(0,Math.ceil((task.end-Date.now())/1000)):task.remaining
function drawTimer(){
 const n=seconds(),str=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
 $('readTime').textContent=str
 drawStillness(str,n)
 $('remaining').hidden=!task.end
 $('remaining').textContent=task.mode+'  '+str
 $('begin').textContent=task.end?'Pause':task.remaining<task.duration*60?'Resume':'Start'
 $('minutes').disabled=!!task.end
 if(document.activeElement!==$('minutes'))$('minutes').value=task.duration
 for(const b of $('timerModes').children)b.classList.toggle('active',b.dataset.timer===task.mode)
 $('sessionInfo').textContent=task.mode==='Sleep'?'Radio and ambience fade out over the last 20 seconds.':task.mode==='Focus'?'The controls will fade while you work. Press Esc to reveal them.':'A short pause before your next session.'
 const factor=task.mode==='Sleep'&&task.end?Math.min(1,n/20):1
 if(factor!==fadeFactor){fadeFactor=factor;audio.volume=fadeFactor*prefs.volume/100;adjust()}
 if(task.end&&n===0){
  task.end=0;task.remaining=task.duration*60;save('focusTask',task)
  if(task.mode==='Sleep'){alone=false;stopRadio();player?.pauseVideo?.()}
  else if(ac){
   const ping=ac.createOscillator(),vol=ac.createGain()
   ping.frequency.value=622;vol.gain.value=.055;vol.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+1.2)
   ping.connect(vol).connect(ac.destination);ping.start();ping.stop(ac.currentTime+1.3)
  }
  const finished=task.mode
  if(finished==='Focus'&&read('autoBreak',false)){
   task={mode:'Break',duration:5,remaining:300,end:Date.now()+300000}
   save('focusTask',task)
  }
  wake();notify(finished==='Focus'?'Focus complete · Time to stretch':finished+' complete');drawTimer()
 }
}
function setupTimer(){
 for(const b of $('timerModes').children)b.onclick=()=>{
  const mode=b.dataset.timer,duration={Focus:25,Break:5,Sleep:45}[mode]
  task={mode,duration,remaining:duration*60,end:0};save('focusTask',task);drawTimer()
 }
 $('minutes').onchange=()=>{task.duration=Math.min(240,Math.max(1,Math.round(+$('minutes').value)));task.remaining=60*task.duration;drawTimer()}
 $('begin').onclick=()=>{
  initSound()
  if(task.end){task.remaining=seconds();task.end=0}
  else{task.end=Date.now()+task.remaining*1000;closePanels();wake()}
  save('focusTask',task);drawTimer()
 }
 $('cancelTimer').onclick=()=>{task.end=0;task.remaining=task.duration*60;save('focusTask',task);drawTimer()}
 drawTimer();setInterval(drawTimer,1000)
}
let idleTimer
function wake(){
 document.body.classList.remove('idle');clearTimeout(idleTimer)
 idleTimer=setTimeout(()=>{
  if(document.body.classList.contains('still')&&!document.querySelector('dialog[open]')){document.body.classList.add('idle');return}
  if(prefs.mode==='art'&&!audio.hasAttribute('src')&&!alone&&!task.end)return
  if((prefs.idle||task.end&&task.mode==='Focus')&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('video'))document.body.classList.add('idle')
 },document.body.classList.contains('still')?4500:task.end?7000:30000)
}
function setupRooms(){
 reducedMotion.addEventListener('change',syncPrefs)
 for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{
  if(e.target.closest('[data-close]'))d.close()
  if(e.target===d){
   const r=d.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
  }
 })
 for(const [id,to] of Object.entries({timerShortcut:'timerPanel',findScene:'rooms',roomsBtn:'rooms',country:'rooms',menuBtn:'menu',saved:'library',saveRoom:'library',cameras:'views',miniCam:'views',location:'views',mixer:'soundPanel',weather:'soundPanel',window:'soundPanel',book:'notepad',notesBtn:'notepad',cup:'timerPanel',wall:'timerPanel',liveMix:'soundPanel',clock:'timerPanel',time:'timerPanel',remaining:'timerPanel'}))$(id).onclick=()=>openPanel(to)
 $('findRadio').onclick=()=>{closePanels();browse(false)}
 $('expand').onclick=()=>{closePanels();$('full').click()}
 $('dismiss').onclick=()=>$('views').close()
 $('changeCam').onclick=()=>connect(cameraList[(cameraList.indexOf(activeFeed)+1)%cameraList.length])
 $('roomTab').onclick=()=>sceneTab(false)
 $('artTab').onclick=()=>sceneTab(true)
 $('wideCam').onclick=()=>$('focus').click()
 $('miniPlay').onclick=()=>$('play').click()
 $('mode').onclick=()=>{if(prefs.mode==='live'){closePanels();returnToRoom('Cinematic room')}else openPanel('views')}
 $('photoBtn').onclick=()=>{closePanels();useCityWeather();prefs.mode='photo';renderPlace();loadWeather()}
 $('favorites').onclick=()=>{closePanels();browse(true)}
 for(const f of feeds){
  const btn=document.createElement('button')
  btn.innerHTML=icon('camera')+'<div>'+f.city+'<span>'+f.name+'</span></div>'+icon('arrow')
  btn.onclick=()=>{
   closePanels();desired=f;queue=stations
   const match=rooms.find(r=>r.city===f.city)
   if(match)prefs.room=match.id
   useCityWeather();prefs.mode='live'
   if(current.city===f.city&&current.country===f.country){renderPlace();loadWeather()}
   else tune(f.station,true,audio.hasAttribute('src'),true)
   persist()
  }
  $('feedList').append(btn)
 }
 for(const r of rooms){
  const b=document.createElement('button')
  b.dataset.room=r.id
  b.innerHTML=r.city+'<span>'+r.title+'</span>'
  b.style.backgroundImage='linear-gradient(transparent 25%,#0c0604ed),url(assets/'+r.id+'.png)'
  b.onclick=()=>selectRoom(r);$('roomCards').append(b)
 }
 $('daily').onclick=()=>selectRoom(rooms[Math.floor(Date.now()/86400000)%rooms.length])
 $('sunset').onclick=()=>{
  const evening=stations.filter(s=>!sunPosition(s).morning)
  const s=evening.reduce((a,b)=>Math.abs(sunPosition(a).elevation)<Math.abs(sunPosition(b).elevation)?a:b)
  closePanels();useCityWeather();prefs.mode='photo';queue=stations;tune(s,true,audio.hasAttribute('src'))
 }
 $('random').onclick=()=>{closePanels();queue=stations;tune(stations[Math.floor(Math.random()*stations.length)],true,audio.hasAttribute('src'))}
 $('saveForm').onsubmit=e=>{
  e.preventDefault()
  const name=$('spaceName').value.trim()||(prefs.mode==='art'?artwork().name:place().city)
  const settings=structuredClone(prefs)
  const custom=prefs.mode==='art'&&['cycle','frozen'].includes(lightingMode())
  if(custom)settings.minute=momentOfDay()
  const time=custom?$('dialTime').textContent:$('time').textContent
  const card={name,settings,station:current.url,stationName:current.name,feed:prefs.mode==='live'?activeFeed?.id:null,
   time,weather:effect(),date:new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}
  if(!save('spaces',[card,...spaces]))return notify('Could not save postcard')
  spaces.unshift(card)
  $('spaceName').value='';renderSaved()
 }
 $('notes').value=read('notebook','')
 $('notes').oninput=()=>$('notesStatus').textContent=save('notebook',$('notes').value)?'Saved on this device':'Local storage unavailable'
 for(const k of ['objects','clicks','motion','lowPower','uiSounds','idle','autoLamp','openWindow'])$(k).onchange=()=>{prefs[k]=$(k).checked;syncPrefs();wake()}
 $('follow').onchange=()=>{
  prefs.follow=$('follow').checked
  if(prefs.follow){prefs.conditions='auto';prefs.lightMode='local'}
  else if(prefs.mode==='art'){prefs.conditions=artwork().weather;prefs.lightMode='original'}
  syncPrefs()
 }
 $('conditions').onchange=()=>{
  prefs.conditions=$('conditions').value
  if(prefs.conditions==='auto')prefs.follow=true
  syncPrefs()
 }
 $('lampLevel').oninput=()=>{prefs.autoLamp=$('autoLamp').checked=false;prefs.lampLevel=+$('lampLevel').value;relight();persist()}
 $('lamp').onclick=()=>{
  prefs.lampLevel=lightStrength>.72?36:lightStrength>.1?0:100;prefs.autoLamp=false
  syncPrefs();notify('Lamp · '+prefs.lampLevel+'%')
 }
 $('focus').onclick=()=>{closePanels();document.body.classList.toggle('cinema');if(document.body.classList.contains('cinema'))notify('Press Esc or tap the scene to return')}
 document.addEventListener('pointerdown',e=>{
  if(document.body.classList.contains('cinema')){document.body.classList.remove('cinema');return}
  if(e.target.closest('.key,#lamp'))mechanical()
 })
 document.addEventListener('dblclick',e=>{
  if(!document.body.classList.contains('still')&&prefs.mode==='art'&&!e.target.closest('dialog,button,input,#deck,header'))$('focus').click()
 })
 for(const ev of ['pointermove','keydown','pointerdown','wheel'])document.addEventListener(ev,wake)
 document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return
  if(e.key==='Escape'){
   document.body.classList.remove('cinema')
   if(document.body.classList.contains('still')){setStillness(false);return}
  }
  if(e.code==='Space'&&!e.target.closest('input,button')){e.preventDefault();$('play').click()}
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,textarea,select'))return
  if(e.key.toLowerCase()==='s')setStillness(!document.body.classList.contains('still'))
  if(e.key.toLowerCase()==='n')openPanel('notepad')
  if(['h','c'].includes(e.key.toLowerCase())&&!document.body.classList.contains('still'))$('focus').click()
  if(e.key.toLowerCase()==='f')$('full').click()
  if(prefs.mode==='art'&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   const i=illustrations.indexOf(artwork())+(e.key==='ArrowRight'?1:-1)
   visit(illustrations[(i+illustrations.length)%illustrations.length])
  }
 })
 for(const [i,h] of [25,56,85,47,32,77,100,65,49,23].entries()){
  const bar=document.createElement('i');bar.style.setProperty('--h',h+'%');bar.style.setProperty('--t',(-i*.32)+'s');$('bars').append(bar)
 }
 $('exitLive').onclick=()=>document.body.classList.remove('cinema')
 $('atlas').onclick=()=>browse(false)
 bindKnob()
 let first=stations[0]
 try{first=stations.find(s=>s.url===localStorage.lastStation)||first}catch{}
 if(!read('roomSettings',null)&&first!==stations[0]){
  const match=rooms.find(r=>r.city===first.city&&r.country===first.country)
  if(match){prefs.room=match.id;prefs.mix={...match.mix}}else prefs.mode='photo'
 }
 if(prefs.mode==='live')desired=feeds.find(f=>f.id===prefs.lastCamera&&f.city===first.city)
 bindDeck();setupExperience()
 if(!prefs.art)first=preset(illustrations[0])
 tune(first,false,false,true);setupTimer();wake();startEffects()
 if(read('stillness',false)&&prefs.mode!=='live')setStillness(true)
 if(read('visited',false)&&prefs.mode==='art')arrival('Welcome back')
 save('visited',true)
}
function startEffects(){
 const sky=$('sky'),g=sky.getContext('2d'),world=$('world')
 let w,h,last=0,px=0,py=0,x=0,y=0
 function size(){w=sky.width=world.clientWidth;h=sky.height=world.clientHeight}
 size();window.addEventListener('resize',size)
 window.addEventListener('pointermove',e=>{px=(.5-e.clientX/w)*5;py=(e.clientY/h-1)*2})
 const specks=Array.from({length:450},()=>[Math.random(),Math.random(),Math.random()])
 const beads=Array.from({length:125},()=>({x:Math.random(),y:Math.random(),r:Math.random()*2.6+.7,v:0}))
 function glow(cx,cy,rad,color){
  const light=g.createRadialGradient(cx,cy,0,cx,cy,rad)
  light.addColorStop(0,color);light.addColorStop(1,'rgba(255,240,210,0)')
  g.fillStyle=light;g.fillRect(cx-rad,cy-rad,rad*2,rad*2)
 }
 function frame(ms){
  requestAnimationFrame(frame)
  if(prefs.mode==='art'||ms-last<40)return
  const dt=Math.min(75,ms-last)/1000,t=ms/1000
  last=ms
  g.clearRect(0,0,w,h)
  if(!motionAllowed()||prefs.mode==='live')return
  x+=(px-x)*.08;y+=(py-y)*.08
  world.style.setProperty('--px',x+'px');world.style.setProperty('--py',y+'px')
  const inside=prefs.mode==='room',wide=w>h,weather=effect(),rain=weather==='rain'
  g.save()
  if(inside&&(wide||room().id==='tokyo')){g.beginPath();g.rect(.24*w,0,.76*w,(wide?.798:.694)*h);g.clip()}
  if(rain||weather==='snow'){
   g.fillStyle='#fffbe4aa';g.strokeStyle='#cfdcff55';g.lineWidth=.9;g.beginPath()
   for(const [a,b,z] of specks){
    let cx=((a+t*(rain?.048:.009)*(z+.45))%1)*w,cy=(b+t*(rain?.85:.073)*(z+.35))%1*h
    if(rain){g.moveTo(cx,cy);g.lineTo(cx+1,cy+10+z*11)}
    else{cx+=Math.cos(t+z*21)*17;g.moveTo(cx,cy);g.arc(cx,cy,z*2+.5,0,7)}
   }
   if(!rain)g.fill();else g.stroke()
   if(rain)for(let i=0;i<beads.length;i++){
    let a=beads[i]
    if(Math.random()<.002)a.v=.03
    a.v*=.987;a.y+=a.v*dt*a.r
    if(a.y>1){a.y=0;a.x=Math.random();a.r=1.2;a.v=0}
    a.r+=dt*.065
    for(let j=0;j<i;j++){
     let b=beads[j]
     if(Math.abs(a.y-b.y)*h<a.r&&Math.abs(a.x-b.x)*w<a.r){
      a.r=Math.min(5,Math.hypot(a.r,b.r));a.v=.055;b.y=0;b.x=Math.random();b.r=.8
     }
    }
    g.beginPath();g.ellipse(a.x*w,a.y*h,a.r*.75,a.r*(1+a.v*16),0,0,7);g.fillStyle='#06121c50';g.fill()
    g.strokeStyle='#fff9e4a0';g.beginPath();g.arc(a.x*w,a.y*h,a.r*.75,.7,2.2);g.stroke()
   }
  }
  if(weather==='fog'||weather==='cloud'||temperature<3){
   g.globalAlpha=weather==='fog'?.42:temperature<3?.16:.07
   for(let i=0;i<5;i++)glow(((t*.01+i*.3)%1.55-.3)*w,(.3+.2*Math.sin(i))*h,w*.35,'#e7efff')
   g.globalAlpha=1
  }
  g.restore()
  if(!inside)return
  if(wide||room().id==='tokyo'){
   for(let i=0;i<18;i++){
    const p=(t*.24+i/18)%1
    g.globalAlpha=.058*Math.sin(p*Math.PI)
    glow(w*(.15+p*.017*Math.sin(t*1.6+p*5)+.007*Math.sin(i)),h*((wide?.755:.674)-p*.15),Math.max(w,h)*(.006+.015*p),'#fff4d8')
   }
   g.globalAlpha=1
   if(['tokyo','seoul','ny','paris'].includes(room().id)){
    let pass=t%26/4
    if(pass<1){g.globalAlpha=.15*Math.sin(pass*Math.PI);glow(pass*w,.93*h,w*.32,'#ffddaa')}
   }
   if(room().id==='swiss'){g.globalAlpha=.12+Math.random()*.04;glow(0,.94*h,w*.45,'#ff832c')}
   if(room().id==='venice'){
    g.strokeStyle='#ffdc90';g.lineWidth=1
    for(const [a,b,c] of specks.slice(0,110)){
     g.globalAlpha=.15*Math.max(0,Math.sin(3*t+80*a))
     const u=w*(.42+a*.32),v=h*(.66+.12*b)
     g.beginPath();g.moveTo(u,v);g.lineTo(u+c*w*.014,v+.8);g.stroke()
    }
   }
  }
  for(const [a,b,c] of specks.slice(0,55)){
   g.fillStyle='#ffe4a9';g.globalAlpha=(.08+.18*lightStrength)*Math.abs(Math.sin(t*.34+c*9))
   g.fillRect(w*((a+t*.005*c)%1),h*((b+t*.003)%1)+15*Math.sin(t*.5+a*90),1.4,1.4)
  }
  g.globalAlpha=1
 }
 requestAnimationFrame(frame)
}
function updateClock(local){
 const [hr,min]=local.split(':').map(Number)
 $('wall').style.setProperty('--hour',(hr%12*30+min*.5)+'deg')
 $('wall').style.setProperty('--minute',(min*6)+'deg')
 $('localLive').textContent=local+' · '+$('weather').textContent
 updateArrival()
 $('forecast').textContent=place().city+' · '+$('time').textContent+' · '+$('weather').textContent
}
function drawGlobe(x,y){
 const g=$('orb').getContext('2d')
 const projection=d3.geoOrthographic().scale(127).translate([128,128]).rotate([-x+19,-y+12,-16])
 const path=d3.geoPath(projection,g)
 g.fillStyle='#302623';g.fillRect(0,0,256,256)
 g.beginPath();path(land);g.fillStyle='#b8925f';g.fill()
 g.beginPath();path(d3.geoGraticule10());g.strokeStyle='#edc28d55';g.stroke()
 const [cx,cy]=projection([x,y])
 g.beginPath();g.arc(cx,cy,4,0,7);g.fillStyle='#fff3b1';g.fill()
 const gloss=g.createRadialGradient(71,50,5,107,110,150)
 gloss.addColorStop(0,'#ffce9077');gloss.addColorStop(.4,'#c7935d22');gloss.addColorStop(.84,'#08030099');gloss.addColorStop(1,'#100800eb')
 g.fillStyle=gloss;g.fillRect(0,0,256,256)
}
