const $=id=>document.getElementById(id)
const paths={
 more:'M4 12h.1M12 12h.1M20 12h.1',
 window:'M3 3h18v18H3zM12 3v18M3 11h18',
 book:'M5 3h15v18H5zM8 3v18M11 8h6',
 camera:'M3 5h12v14H3zM15 10l6-4v12l-6-4',
 cinema:'M2 5h20v14H2ZM7 9h10v6H7Z',
 arrow:'M5 12h14m-6-6 6 6-6 6',
globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22Q21 12 12 2',
heart:'M12 21 3.5 12C-2 5 7 0 12 6 17 0 26 5 20.5 12Z',
full:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
pin:'M20 10Q20 15 12 22 4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
wind:'M2 8h10a3 3 0 1 0-3-3M3 12h16a3 3 0 1 0-3-3M5 16h8a3 3 0 1 1-3 3',
random:'M3 6h3q2 0 4 3m4 6q2 3 4 3h3m-3-3 3 3-3 3M3 18h3c5 0 7-12 12-12h3m-3-3 3 3-3 3',
prev:'M19 5 8 12l11 7ZM5 5v14',next:'M5 5l11 7-11 7ZM19 5v14',
play:'M7 4 20 12 7 20Z',pause:'M6 5h4v14H6ZM14 5h4v14h-4Z',
sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
silent:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
close:'M5 5l14 14M19 5 5 19',
cloud:'M6 18a4 4 0 0 1-1-8 7 7 0 0 1 14 1 3.5 3.5 0 0 1-1 7Z',
rain:'M5 15a4 4 0 0 1 0-8 7 7 0 0 1 14 1 3.5 3.5 0 0 1 0 7M9 14l-2 5m7-5-3 8m7-5-2 4',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z'}
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="'+(['play','pause','next','prev'].includes(k)?'currentColor':'none')+'" d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i)))
document.querySelector('.wave').innerHTML=[10,21,31,18,25,14,8].map(h=>'<i style="height:'+h+'px"></i>').join('')
for(let b of document.querySelectorAll('[aria-label]'))b.title=b.ariaLabel
let audio=$('radio'),panel=$('panel')
let current,historyStack=[],future=[],favorites=new Set(),queue=stations,timer
try{favorites=new Set(JSON.parse(localStorage.drift||'[]'))}catch{}

function mark(){
 const selected=favorites.has(current.url)
 for(const id of ['like','addStation']){
  $(id).classList.toggle('liked',selected);$(id).ariaPressed=String(selected)
  $(id).innerHTML=icon('heart')+(selected?'Unsave station':'Save station')
 }
}
$('like').onclick=$('addStation').onclick=()=>{
 if(favorites.has(current.url))favorites.delete(current.url);else favorites.add(current.url)
 mark();save('drift',[...favorites])
}
function state(label,active=false){
 $('state').textContent=label
 if(!active)for(const bar of $('signal').children)bar.style.height=''
 $('go').classList.toggle('loading',label==='TUNING')
 if(prefs.mode==='art'&&['NO SIGNAL','TRY NEXT'].includes(label))notify('Station unavailable · Try another')
 for(const id of ['miniPlay','play','go','quietPlay']){
  $(id).innerHTML=icon(active?'pause':'play');$(id).title=$(id).ariaLabel=active?'Pause':'Play'
 }
 document.body.classList.toggle('playing',active&&label!=='TUNING')
}
let retiring,fadeId
function clearFade(){
 clearInterval(fadeId)
 if(retiring){retiring.pause();retiring.removeAttribute('src');retiring.load();retiring=null}
}
function stopRadio(label='PAUSED'){
 releaseMeter()
 clearTimeout(timer);clearFade();audio.pause();audio.removeAttribute('src');audio.load();state(label);adjust()
}
function start(){
 initSound()
 audio.volume=retiring?0:fadeFactor*prefs.volume/100
 audio.src=current.url
 state('TUNING',true);adjust()
 timer=setTimeout(()=>stopRadio('NO SIGNAL'),18000)
 let at=current
 audio.play().catch(e=>{if(e.name!=='AbortError'&&current===at)stopRadio('TRY NEXT')})
}
function bindAudio(){
 audio.onplaying=()=>{
  clearInterval(fadeId)
  clearTimeout(timer);state(current.city.toUpperCase(),true);adjust();attachMeter()
  if(retiring||audio.volume===0){
   const begin=performance.now(),prior=retiring?.volume||0
   fadeId=setInterval(()=>{
    const f=(1-Math.cos(Math.PI*Math.min(1,(performance.now()-begin)/1600)))/2
    audio.volume=prefs.volume/100*fadeFactor*f;if(retiring)retiring.volume=prior*(1-f)
    if(f===1)clearFade()
   },30)
  }
 }
 audio.onerror=audio.onended=()=>{if(audio.hasAttribute('src'))stopRadio('TRY NEXT')}
}
bindAudio()
$('play').onclick=()=>audio.hasAttribute('src')?stopRadio():start()
function tune(s,record=true,autoplay=true,explicit=false){
 if(!s)return
 if(record&&current){historyStack.push(current);future=[]}
 if(autoplay&&!audio.paused&&audio.readyState>=2){
  clearFade();clearTimeout(timer)
  releaseMeter();retiring=audio;retiring.onplaying=retiring.onerror=retiring.onended=null
  audio=new Audio();audio.muted=retiring.muted;bindAudio()
  const prior=retiring.volume,begin=performance.now()
  fadeId=setInterval(()=>{
   const progress=Math.min(1,(performance.now()-begin)/1550)
   retiring.volume=prior*(1-progress)**2
   if(progress===1)clearFade()
  },30)
 }else stopRadio('READY')
 current=s
 if(!explicit&&prefs.mode!=='art'){
  const match=rooms.find(r=>r.city===s.city&&r.country===s.country)
  if(match&&prefs.room!==match.id){prefs.room=match.id;prefs.mix={...match.mix}}
  if(prefs.mode!=='live'||!feeds.some(f=>f.city===s.city&&f.country===s.country))prefs.mode=match?'room':'photo'
 }
 $('station').textContent=s.name
 $('list').title=s.name+' · '+s.city+' · Browse stations'
 $('miniTitle').textContent=s.city+'  /  '+s.name
 try{localStorage.lastStation=s.url}catch{}
 state(s.city.toUpperCase())
 renderPlace();mark();loadWeather();if(autoplay)start()
}
$('next').onclick=()=>{if(future.length){historyStack.push(current);tune(future.pop(),false)}else tune(queue[(queue.indexOf(current)+1)%queue.length])}
$('prev').onclick=()=>{future.push(current);tune(historyStack.pop()||queue[(queue.indexOf(current)+queue.length-1)%queue.length],false)}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>notify('Fullscreen unavailable'))
let kind='',wind=0,zone,request,temperature=15
function tick(){
 let s=place()
 let local=zone?new Date().toLocaleTimeString('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit'}):new Date(Date.now()+Math.round(s.x/15)*3600000).toISOString().slice(11,16)
 $('time').textContent=(zone?'':'≈ ')+local
 if(prefs.mode==='photo'&&afterDark!==(sunPosition(s).elevation< -5))showPlace(s)
 updateClock(local);relight()
}
async function loadWeather(refresh=false){
 const s=place();request?.abort();let controller=request=new AbortController()
 if(!refresh){zone=s.zone||null;kind='';wind=0;temperature=15;$('weather').textContent='Checking weather…';tick();adjust()}
 let timeout=setTimeout(()=>controller.abort(),10000)
 try{
 let res=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+s.y+'&longitude='+s.x+'&current=temperature_2m,weather_code,is_day,wind_speed_10m&timezone=auto',{signal:controller.signal})
 let {current:w,timezone}=await res.json()
 if(request!==controller)return
 let c=w.weather_code,night=!w.is_day
 zone=timezone;wind=w.wind_speed_10m;temperature=w.temperature_2m
 kind=c>=71&&c<=77||c===85||c===86?'snow':c>=51?'rain':c>=45?'fog':c>=1?'cloud':'clear'
 let name=c>=95?'Thunderstorm':kind==='snow'?'Snow':c>=80?'Showers':c>=61?'Rain':c>=51?'Drizzle':c>=45?'Fog':['Clear','Mostly clear','Partly cloudy','Overcast'][c]
 $('weather').innerHTML=icon(kind==='rain'?'rain':c<2?night?'moon':'sun':'cloud')+Math.round(w.temperature_2m)+'°C · '+name
 tick();adjust();showMix();if(prefs.mode==='art')syncDeck()
 }catch{if(request===controller){$('weather').textContent='Weather unavailable';tick()}}
 finally{clearTimeout(timeout)}
}
setInterval(tick,15000);setInterval(()=>loadWeather(true),900000)
let onlySaved=false,filtered=[],limit
const search=$('search'),results=$('results'),earth=$('earth'),pen=earth.getContext('2d')
const projection=d3.geoOrthographic().scale(365).translate([380,380]),path=d3.geoPath(projection,pen)
let points=[]
function draw(){
 pen.clearRect(0,0,760,760)
 pen.beginPath();path({type:'Sphere'});pen.fillStyle='#192c42';pen.fill()
 pen.beginPath();path(d3.geoGraticule10());pen.strokeStyle='#ffffff17';pen.stroke()
 pen.beginPath();path(land);pen.fillStyle='#40566b';pen.fill()
 let center=projection.invert([380,380])
 points=[]
 pen.fillStyle='#ffad88'
 for(let s of filtered){
 let coords=[s.x,s.y]
 if(d3.geoDistance(coords,center)>Math.PI/2)continue
 let [x,y]=projection(coords);points.push({s,x,y})
 pen.beginPath();pen.arc(x,y,4,0,Math.PI*2);pen.fill()
 }
}
let drag
earth.onpointerdown=e=>{earth.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,...projection.rotate()]}
earth.onpointermove=e=>{
 if(!drag)return
 let [x,y,a,b]=drag
 projection.rotate([a+(e.clientX-x)*.45,Math.max(-90,Math.min(90,b-(e.clientY-y)*.45))]);draw()
}
earth.onpointercancel=()=>drag=null
earth.onpointerup=e=>{
 if(!drag)return
 let moved=Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY);drag=null
 if(moved>5)return
 let r=earth.getBoundingClientRect(),x=(e.clientX-r.left)*760/r.width,y=(e.clientY-r.top)*760/r.height
 let nearest=d3.least(points,p=>Math.hypot(p.x-x,p.y-y))
 if(nearest&&Math.hypot(nearest.x-x,nearest.y-y)<32){search.value=nearest.s.city;update()}
}
function more(){
 for(let s of filtered.slice(limit,limit+60)){
 let b=document.createElement('button'),place=document.createElement('span')
 b.textContent=s.name;place.textContent=s.city+', '+s.country;b.append(place)
 b.onclick=()=>{queue=filtered.length>1?filtered:stations;panel.close();tune(s)}
 results.append(b)
 }
 limit+=60
}
results.onscroll=()=>{if(results.scrollHeight-results.scrollTop-results.clientHeight<100)more()}
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
function update(){
 let q=normalize(search.value.trim())
 filtered=stations.filter(s=>(!onlySaved||favorites.has(s.url))&&(!q||normalize([s.city,s.country,s.name,s.tags].join(' ')).includes(q)))
 results.replaceChildren();limit=0;more();results.scrollTop=0
 $('count').textContent=filtered.length?filtered.length.toLocaleString()+' stations':onlySaved&&!q?'Use the heart to save a station.':'No stations found'
 let focus=q&&filtered.length?filtered[0]:current
 projection.rotate([-focus.x,-focus.y]);draw()
}
function browse(saved){
 onlySaved=saved;search.value='';$('heading').textContent=saved?'Favorites':'Explore stations';update();panel.showModal();search.focus()
}
search.oninput=update
$('explore').onclick=$('list').onclick=()=>browse(false)

$('close').onclick=()=>panel.close()
setupSound()
setupRooms()

