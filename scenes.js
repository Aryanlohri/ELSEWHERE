// Estimate sunlight from the station's coordinates and UTC, even offline.
function sunPosition(s,date=new Date()){
 const rad=Math.PI/180
 const day=(date-Date.UTC(date.getUTCFullYear(),0,0))/86400000
 const b=2*Math.PI*(day-81)/364
 const minutes=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b)
 const angle=rad*(date.getUTCHours()*15+date.getUTCMinutes()/4+minutes/4+s.x-180)
 const lat=rad*s.y,decl=23.44*rad*Math.sin(2*Math.PI*(day-81)/365.25)
 const elevation=Math.asin(Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(angle))/rad
 return {elevation,morning:Math.sin(angle)<0}
}
function colorSky(s){
 const {elevation,morning}=sunPosition(s)
 const night=Math.max(0,Math.min(1,(6-elevation)/18))
 const glow=Math.max(0,1-Math.abs(elevation-1)/12)
 const wet=['rain','snow','fog'].includes(kind)
 const darkPhoto=$('scene').dataset.night==='true'
 $('scene').style.filter='brightness('+(1.04-night*(darkPhoto?.04:.49))+') saturate('+(wet?.52:1.09)+') contrast('+(kind==='fog'?.68:1.06)+')'
 $('light').style.backgroundColor='rgba(9,23,66,'+night*(darkPhoto?.06:.42)+')'
 $('light').style.backgroundImage='linear-gradient(180deg,transparent,'+(morning?'rgba(255,169,154,':'rgba(255,125,52,')+glow*.46+') 46%,transparent 83%)'
}
let placeRequest
const photos=new Map()
async function wiki(options,signal){
 const query=new URLSearchParams({action:'query',format:'json',origin:'*',...options})
 const res=await fetch('https://en.wikipedia.org/w/api.php?'+query,{signal})
 if(!res.ok)throw Error(res.status)
 return Object.values((await res.json()).query.pages)
}
function distance(s,p){
 const c=p.coordinates?.[0]
 return c?d3.geoDistance([s.x,s.y],[c.lon,c.lat])*6371:Infinity
}
let afterDark
async function showPlace(s){
 placeRequest?.abort()
 const job=placeRequest=new AbortController()
 const scene=$('scene'),credit=$('credit')
 const dark=afterDark=sunPosition(s).elevation< -5
 const key=[s.city,s.country,Math.round(s.y),Math.round(s.x),dark].join('/')
 const tokyo=s.city==='Tokyo'&&s.country==='Japan'
 scene.dataset.night='false'
 scene.style.backgroundImage=tokyo?'url(tokyo.png)':'url(coast.png)'
 credit.textContent=tokyo?'Tokyo illustration':'Illustrated backdrop'
 credit.removeAttribute('href')
 const show=p=>{
  if(job!==placeRequest)return
  scene.style.backgroundImage='url("'+p.src+'")'
  scene.dataset.night=String(p.night)
  colorSky(s)
  credit.href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.filename)
  credit.textContent=(p.nearby?'Nearby view · ':'')+'Photo credits ↗'
  credit.title=p.title+' · Wikimedia Commons · Lighting effects added'
 }
 if(photos.has(key))return show(photos.get(key))
 const timeout=setTimeout(()=>job.abort(),22000)
 const city=s.city==='New York'&&s.country==='United States'?'New York City':s.city
 const picture={prop:'pageimages|coordinates',piprop:'thumbnail|name',pithumbsize:1920}
 const usable=(im,name)=>im&&im.width>=640&&im.width>=im.height*.95&&im.source.includes('/commons/')&&!/map of|flag of|coat of arms|locator|collage|montage|\.svg/i.test(name)
 async function display(photo){
  if(job.signal.aborted)return false
  const img=new Image()
  img.src=photo.src
  try{await img.decode()}catch{return false}
  if(job.signal.aborted)return false
  photos.set(key,photo);show(photo);return true
 }
 try{
  const results=await wiki({...picture,titles:[city,city+', '+s.country,city+' ('+s.country+')'].join('|'),redirects:1},job.signal)
  const local=results.filter(p=>distance(s,p)<40).sort((a,b)=>distance(s,a)-distance(s,b))
  let shown=false
  for(const p of local){
   if(usable(p.thumbnail,p.pageimage)){
    shown=await display({src:p.thumbnail.source,filename:p.pageimage,title:p.title,night:false})
    if(shown)break
   }
  }
  if(!shown){
   const nearby=await wiki({...picture,generator:'geosearch',ggscoord:s.y+'|'+s.x,ggsradius:8000,ggslimit:25},job.signal)
   const candidates=nearby.filter(p=>usable(p.thumbnail,p.pageimage)&&!/(person|portrait|interior|logo|museum|stadium|cemetery|grave|monument|statue|airport|hospital)/i.test(p.title+p.pageimage))
   const score=p=>distance(s,p)-(/panorama|aerial|skyline|cityscape|downtown|townscape|view of/i.test(p.pageimage)?10:0)
   for(const p of candidates.sort((a,b)=>score(a)-score(b)).slice(0,3)){
    if(await display({src:p.thumbnail.source,filename:p.pageimage,title:p.title,night:false,nearby:true}))break
   }
  }
  if(dark&&local.length){
   const [article]=await wiki({titles:local[0].title,prop:'images',imlimit:500},job.signal)
   const names=(article.images||[]).map(i=>i.title).filter(n=>/night|dusk|twilight|nuit|noche|夜景|nacht/i.test(n)&&/\.(jpe?g|webp)$/i.test(n)&&!/satellite|map |portrait|festival|concert|game|firework/i.test(n))
   if(!names.length)return
   const files=await wiki({titles:names.slice(0,12).join('|'),prop:'imageinfo',iiprop:'url|size',iiurlwidth:1920},job.signal)
   const views=files.map(p=>({...p.imageinfo?.[0],title:p.title})).filter(f=>f.thumburl?.includes('/commons/')&&f.width>1100&&f.width/f.height>1.3&&f.width/f.height<3.3)
   const rank=f=>(/skyline|panorama|cityscape|aerial/i.test(f.title)?2:0)-Math.abs(1.85-f.width/f.height)
   for(const f of views.sort((a,b)=>rank(b)-rank(a)).slice(0,2)){
    if(await display({src:f.thumburl,filename:f.title.slice(5),title:local[0].title,night:true}))break
   }
  }
 }catch{/* Retain the best available view during network failures. */}
 finally{clearTimeout(timeout)}
}
