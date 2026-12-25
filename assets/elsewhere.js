const illustrations=[
 {id:'ramen',name:'Midnight Ramen',weather:'rain',mix:{rain:48,cafe:15,street:9},station:'Lofi 24/7'},
 {id:'train',name:'The Last Train',weather:'clear',mix:{rail:48,wind:12},station:'PAX LO-FI'},
 {id:'cloud',name:'Cloud Nine',weather:'clear',mix:{wind:24,insects:23,birds:12},station:'SomaFM Groove Salad (128k MP3)'},
 {id:'library',name:'Moonlit Pages',weather:'rain',mix:{rain:28,rumble:14,fire:21},station:'Venice Classic Radio Auditorium'}
]
function artwork(){return illustrations.find(a=>a.id===prefs.art)||illustrations[0]}
function preset(a){
 Object.assign(prefs,{mode:'art',art:a.id,mix:{...a.mix},conditions:a.weather,follow:false})
 return stations.find(s=>s.name===a.station)||stations[0]
}

let pendingArt,visibleArt
async function paintScene(scene){
 if(pendingArt===scene)return
 pendingArt=scene
 const frame=new Image()
 frame.alt=''
 frame.src='assets/'+scene.id+'.png'
 try{await frame.decode()}catch{
  if(pendingArt===scene){pendingArt=null;notify('Could not load this scene')}
  return
 }
 if(pendingArt!==scene)return
 const stage=$('illustration'),previous=stage.querySelector('img:last-of-type')
 stage.insertBefore(frame,$('atmosphere'))
 visibleArt=scene
 if(previous){
  if(motionAllowed())await frame.animate([{opacity:0},{opacity:1}],{duration:1080,easing:'ease-in-out'}).finished
  previous.remove()
 }
}

function syncDeck(){
 const a=artwork()
 for(const [i,b] of [...$('bookmarks').children].entries())b.ariaPressed=String(illustrations[i]===a)
 $('sceneName').textContent=a.name
 const aliases={'Venice Classic Radio Auditorium':'Venice Classic','SomaFM Groove Salad (128k MP3)':'Groove Salad'}
 $('tuner').lastElementChild.textContent=aliases[current.name]||current.name
 $('tuner').title=current.name+' · '+current.city+', '+current.country+' · Explore stations'
 $('soundscape').innerHTML=icon(effect()==='rain'?'rain':['snow','cloud','fog'].includes(effect())?'cloud':a.id==='cloud'?'sun':'moon')
}
function visit(a){
 closePanels()
 if(prefs.mode==='art'&&a===artwork())return
 queue=stations
 tune(preset(a),true,audio.hasAttribute('src'),true)
}
function bindDeck(){
 for(const a of illustrations){
  const dot=document.createElement('button')
  dot.ariaLabel=dot.title=a.name
  dot.onclick=()=>visit(a)
  $('bookmarks').append(dot)
  const card=document.createElement('button')
  const thumb=new Image()
  thumb.alt='';thumb.loading='lazy';thumb.src='assets/'+a.id+'.png'
  const label=document.createElement('span')
  label.textContent=a.name
  card.append(thumb,label)
  card.onclick=()=>visit(a)
  $('artCards').append(card)
 }
 $('deck').onwheel=e=>{
  if(e.ctrlKey||!e.deltaY)return
  e.preventDefault();setLevel(prefs.volume-3*Math.sign(e.deltaY))
 }
 $('backStation').onclick=()=>$('prev').click()
 $('skipStation').onclick=()=>$('next').click()
 $('quickMute').onclick=()=>$('mute').click()
 $('quickVolume').oninput=e=>setLevel(+e.target.value)
 $('sceneName').onclick=()=>openPanel('rooms')
 $('tuner').onclick=()=>browse(false)
 $('go').onclick=()=>$('play').click()
 $('soundscape').onclick=()=>openPanel('soundPanel')
}

function sceneTab(art){
 $('roomCards').hidden=art
 $('artCards').hidden=!art
 $('roomTab').classList.toggle('active',!art)
 $('artTab').classList.toggle('active',art)
 $('sceneHint').textContent=art?'Each illustration comes with its own station and sound mix.':'Eight rooms with a vintage radio, local lighting and weather.'
 for(const [i,b] of [...$('artCards').children].entries())b.ariaPressed=String(prefs.mode==='art'&&illustrations[i]===artwork())
}
