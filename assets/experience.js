let arrivalTimer
function arrival(title){
 const card=$('arrival')
 card.firstElementChild.textContent=title
 updateArrival()
 card.classList.add('show')
 clearTimeout(arrivalTimer)
 arrivalTimer=setTimeout(()=>card.classList.remove('show'),2750)
}
function updateArrival(){
 const meta=$('arrival').lastElementChild
 if(prefs.mode!=='art')return
 meta.textContent=['Radio from '+current.city,$('time').textContent,kind?Math.round(temperature)+'°C':''].filter(Boolean).join('  ·  ')
}
function swapLabel(el,text){
 if(el.textContent===text)return
 const animate=motionAllowed()&&el.textContent
 el.textContent=text
 if(animate)el.animate([{opacity:.15,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:540,easing:'ease-out'})
}
function setupExperience(){
 setupLighting();setupStillness();bindGestures()
 const glass=$('glass')
 glass.addEventListener('pointermove',e=>{
  if(!motionAllowed()||prefs.lowPower)return
  const box=glass.getBoundingClientRect()
  glass.style.setProperty('--shine',(e.clientX-box.left)+'px')
 })
 let last=0
 document.addEventListener('pointerover',e=>{
  const button=e.target.closest('#go,#soundscape,header button,#bookmarks button')
  if(!button||button.contains(e.relatedTarget)||e.pointerType!=='mouse')return
  if(motionAllowed()&&!prefs.lowPower){
   button.onpointermove=ev=>{
    const box=button.getBoundingClientRect()
    button.style.translate=(ev.clientX-box.left-box.width/2)*.17+'px '+(ev.clientY-box.top-box.height/2)*.17+'px'
   }
   button.onpointerleave=()=>{button.style.translate='';button.onpointermove=null}
  }
  if(prefs.uiSounds&&clickBuffer&&performance.now()-last>200){
   last=performance.now()
   const tap=ac.createBufferSource(),gain=ac.createGain()
   tap.buffer=clickBuffer;tap.playbackRate.value=1.55;gain.gain.value=.038
   tap.connect(gain).connect(ac.destination);tap.start()
  }
 })
 $('uiSounds').addEventListener('change',()=>{if($('uiSounds').checked)initSound()})
 document.addEventListener('pointerdown',()=>{if(prefs.uiSounds&&!ac)initSound()})
}

function rangeInk(){
 for(const el of document.querySelectorAll('dialog input[type=range]'))el.style.setProperty('--volume',el.value+'%')
}
document.addEventListener('input',rangeInk)
document.addEventListener('toggle',rangeInk,true)

function lightingMode(){
 return prefs.lightMode||(prefs.conditions==='auto'?'local':'original')
}
function momentOfDay(now=Date.now()){
 const base=prefs.minute??1080
 if(lightingMode()!=='cycle')return base
 return (base+(now-(prefs.anchor??now))*1440/((prefs.dayLength||60)*60000))%1440
}
function setMoment(minute){
 prefs.minute=minute;prefs.anchor=Date.now()
 relight();persist()
}
function setupLighting(){
 $('lightMode').onchange=()=>{
  const minute=momentOfDay()
  prefs.lightMode=$('lightMode').value
  setMoment(minute)
 }
 $('sunDial').oninput=e=>setMoment(+e.target.value)
 $('dayLength').onchange=e=>{
  const minute=momentOfDay()
  prefs.dayLength=+e.target.value;setMoment(minute)
 }
 setInterval(()=>{
  if(!document.hidden&&prefs.mode==='art'&&lightingMode()==='cycle')relight()
 },1000)
}
function paintLight(elevation,morning){
 const mode=lightingMode(),manual=mode==='cycle'||mode==='frozen',stage=$('illustration')
 $('lightMode').value=mode
 $('timeDial').hidden=!manual
 $('speedRow').hidden=mode!=='cycle'
 $('dayLength').value=prefs.dayLength||60
 if(manual){
  const minute=Math.floor(momentOfDay())
  const hour=minute/60
  elevation=-54*Math.cos(Math.PI*hour/12)
  morning=hour<12
  $('sunDial').value=minute
  $('dialTime').textContent=String(Math.floor(hour)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')
  $('phase').textContent=hour<4.5?'Midnight':hour<6.5?'Dawn':hour<12?'Morning':hour<16.4?'Afternoon':hour<18.6?'Golden hour':hour<20?'Blue hour':'Night'
 }
 const amount=mode==='original'?0:1
 const day=Math.max(0,Math.min(1,(elevation+15)/43))
 const gold=Math.max(0,1-Math.abs(elevation-4)/17)
 const blue=Math.max(0,1-Math.abs(elevation+12)/16)
 stage.style.filter=amount?'brightness('+(.73+.49*day+.14*gold)+') saturate('+(.82+.25*day+.18*gold)+')':'none'
 stage.style.setProperty('--wash',amount?(.08+.17*(1-day)+.21*gold+.12*blue):0)
 stage.style.setProperty('--sky',gold>.2?morning?'#ffad85':'#ff8e38':blue>.2?'#497fe7':day>.52?'#ffe9ac':'#173d86')
 stage.style.setProperty('--sun',morning?'16%':'84%')
}

function postcardFace(button,card){
 const scene=card.settings.mode==='art'?illustrations.find(x=>x.id===card.settings.art):rooms.find(x=>x.id===card.settings.room)
 const station=card.stationName||stations.find(x=>x.url===card.station)?.name
 if(scene&&['room','art'].includes(card.settings.mode)){
  const image=new Image()
  image.src='assets/'+scene.id+'.png';image.alt='';image.loading='lazy'
  button.append(image)
 }
 const caption=document.createElement('small'),name=document.createElement('em'),detail=document.createElement('span')
 caption.textContent=[card.date,card.time,card.weather].filter(Boolean).join(' · ')
 name.textContent=card.name
 detail.textContent=[card.settings.mode==='live'?'Windows':scene?.name!==card.name&&card.settings.mode!=='photo'?scene?.name:null,station].filter(Boolean).join(' · ')
 button.append(caption,name,detail)
}
function removeCard(index){
 const [card]=spaces.splice(index,1)
 if(!save('spaces',spaces)){spaces.splice(index,0,card);return notify('Could not remove postcard')}
 renderSaved()
 const undo=$('undoCard')
 undo.hidden=false
 undo.onclick=()=>{
  spaces.splice(index,0,card)
  if(!save('spaces',spaces)){spaces.splice(index,1);return notify('Could not restore postcard')}
  undo.hidden=true;renderSaved()
 }
}

function setStillness(active){
 closePanels()
 if(active&&prefs.mode==='live'){
  prefs.mode='art'
  renderPlace();loadWeather()
 }
 document.body.classList.remove('cinema')
 document.body.classList.toggle('still',active)
 document.querySelector('header').inert=active
 for(const node of document.querySelectorAll('main > :not(#quiet,#notice)'))node.inert=active
 $('quiet').hidden=!active
 $('enterQuiet').textContent=active?'Leave Stillness':'Enter Stillness'
 save('stillness',active)
 drawTimer();wake()
}
function drawStillness(str,remaining){
 if($('quiet').hidden)return
 const running=!!task.end,session=running||task.remaining<task.duration*60
 $('quietTime').hidden=!session&&!$('showClock').checked
 $('quietTime').textContent=session?str:new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
 $('quietLabel').textContent=session?task.mode+(running?'':' · Paused'):''
 $('intentLine').textContent=task.mode==='Break'&&session?'Take a breath.':$('intention').value
 $('quietProgress').hidden=!session
 $('quietProgress').value=1-remaining/(task.duration*60)
}
function setupStillness(){
 $('switchMode').onclick=()=>openPanel('modes')
 $('toRadio').onclick=()=>{
  if(prefs.mode==='art')openPanel('rooms')
  else visit(artwork())
 }
 $('toQuiet').onclick=()=>setStillness(true)
 $('toWindows').onclick=()=>openPanel('views')
 $('quietTime').onclick=$('quietOptions').onclick=()=>openPanel('timerPanel')
 $('quietNotes').onclick=()=>openPanel('notepad')
 $('quietPlay').onclick=()=>$('play').click()
 $('exitQuiet').onclick=()=>setStillness(false)
 $('enterQuiet').onclick=()=>setStillness(!document.body.classList.contains('still'))
 $('intention').value=read('intention','')
 $('intention').oninput=()=>{save('intention',$('intention').value);drawTimer()}
 for(const id of ['showClock','autoBreak']){
  $(id).checked=read(id,id==='showClock')
  $(id).onchange=()=>{save(id,$(id).checked);drawTimer()}
 }
}

function bindGestures(){
 let start
 const canSwipe=e=>prefs.mode==='art'&&!document.body.matches('.cinema,.still')&&!e.target.closest('button,dialog,header,#deck')
 document.addEventListener('touchstart',e=>{
  start=e.touches.length===1&&canSwipe(e)?e.touches[0]:null
 },{passive:true})
 document.addEventListener('touchend',e=>{
  if(!start||!canSwipe(e))return
  const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY
  start=null
  if(Math.abs(dx)<Math.max(65,Math.abs(dy)*1.8))return
  const index=illustrations.indexOf(artwork())+(dx<0?1:-1)
  visit(illustrations[(index+illustrations.length)%illustrations.length])
 },{passive:true})
}
