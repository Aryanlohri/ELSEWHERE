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
