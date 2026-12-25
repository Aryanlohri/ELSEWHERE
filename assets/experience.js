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
 setupLighting()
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
