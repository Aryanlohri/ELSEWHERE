// Work in illustration coordinates so the effects follow object-fit: cover.
const painters={}
const motes=Array.from({length:640},()=>[Math.random(),Math.random(),Math.random()])
function halo(g,x,y,r,color,alpha){
 const fill=g.createRadialGradient(x,y,0,x,y,r)
 fill.addColorStop(0,color);fill.addColorStop(1,color+'00')
 g.globalAlpha=alpha;g.fillStyle=fill
 g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1
}
function animateAtmosphere(){
 const canvas=$('atmosphere'),g=canvas.getContext('2d')
 let last=0,empty=true
 function frame(ms){
  requestAnimationFrame(frame)
  const enabled=prefs.mode==='art'&&visibleArt&&prefs.motion
  if(!enabled&&empty||ms-last<(prefs.lowPower?65:32))return
  last=ms
  const d=prefs.lowPower?.65:Math.min(1.4,devicePixelRatio)
  const w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g.clearRect(0,0,w,h)
  empty=!enabled
  if(empty)return
  const scale=Math.max(w/1600,h/900)
  g.save()
  g.setTransform(scale,0,0,scale,(w-1600*scale)/2,(h-900*scale)/2)
  const id=visibleArt.id,t=ms/1000
  painters[id]?.(g,t)
  painters.weather?.(g,t,id,effect())
  g.restore()
 }
 requestAnimationFrame(frame)
}
animateAtmosphere()
