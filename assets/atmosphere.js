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
  const enabled=prefs.mode==='art'&&visibleArt&&motionAllowed()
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
  if(!prefs.lowPower)grain(g,t)
  g.restore()
 }
 requestAnimationFrame(frame)
}
animateAtmosphere()

function windowMask(g,id){
 g.beginPath()
 if(id==='library'){
  g.moveTo(484,665);g.lineTo(484,200)
  g.bezierCurveTo(484,-120,1153,-120,1153,200);g.lineTo(1153,665)
 }else if(id==='train')g.roundRect(221,244,1155,348,24)
 else return
 g.clip()
}
painters.weather=(g,t,id,weather)=>{
 g.save()
 windowMask(g,id)
 if(weather==='fog'||weather==='cloud'){
  for(let i=0;i<6;i++)halo(g,(t*12+i*440)%2400-400,530+140*Math.cos(i),565,'#cedbeb',weather==='fog'?.32:.085)
 }
 if(weather==='snow'){
  g.fillStyle='#fff9e9'
  for(const [a,b,z] of motes){
   g.globalAlpha=.22+.65*z;g.beginPath()
   g.arc(a*1600+26*Math.sin(t*.74+b*80),(b+t*(.04+.075*z))%1*900,.5+z*z*2.6,0,7);g.fill()
  }
 }
 if(weather==='rain'){
  g.lineWidth=1.1
  const density=.75+.14*Math.sin(t*.125)+.11*Math.cos(t*.307)
  let count=0
  for(const [a,b,z] of motes){
   if(++count>motes.length*density)break
   const y=(b+t*(.65+z*.53))%1*980-55
   const x=a*1680-40+y*.024
   g.strokeStyle='#d4e5ff';g.globalAlpha=.07+.36*z*z
   g.beginPath();g.moveTo(x,y);g.lineTo(x+.9,y+8+z*z*33);g.stroke()
   if(id==='ramen'&&z<.23){
    const p=(t*1.85+z*28)%1
    g.globalAlpha=.26*(1-p);g.strokeStyle='#ffcfaa'
    g.beginPath();g.ellipse(a*1600,756+b*144,2+14*p,1+1.7*p,0,0,7);g.stroke()
   }
  }
 }
 g.restore()
}

let nextCar=0,passStart=-10
painters.ramen=(g,t)=>{
 if(t>nextCar){
  if(nextCar){passStart=t;passingCar()}
  nextCar=t+17+Math.random()*48
 }
 const pass=(t-passStart)/5
 if(pass<1){
  halo(g,pass*2300-350,620,430,'#ffe7bb',.2*Math.sin(Math.PI*pass))
  halo(g,pass*2100-260,850,245,'#ffbea0',.14*Math.sin(Math.PI*pass))
 }
 for(const [x,y,z] of motes.slice(0,90)){
  const u=1600*x,v=738+162*y
  g.fillStyle='#ffc482';g.globalAlpha=.12*Math.max(0,Math.sin(t*3.1+z*34))
  g.fillRect(u+4*Math.cos(t+z*14),v,5+27*z,1)
 }
 g.globalAlpha=1
 g.globalCompositeOperation='screen'
 for(let i=0;i<8;i++)halo(g,421+i*111.45+4*Math.sin(t*1.45+i*.3),347,77,'#ff7527',.17+.065*Math.sin(i+t*2.1)+.027*Math.cos(i*5+t*5))
 for(let i=0;i<38;i++){
  const p=(t*.26+i/38)%1
  const x=792+Math.sin(i*8)*14+p*17*Math.sin(6*p+t*1.5)
  halo(g,x,523-p*(118+10*Math.sin(t*.4)),9+p*26,'#fff3db',.042*Math.sin(p*Math.PI))
 }
 g.globalCompositeOperation='source-over'
}

painters.train=(g,t)=>{
 g.save();windowMask(g,'train')
 for(let i=0;i<16;i++){
  const x=1520-(t*112+i*98)%1520
  halo(g,x,548+15*Math.cos(i),8,'#ffda94',.48)
 }
 g.fillStyle='#030b1bd9'
 const post=(t*410)%1860-55
 g.fillRect(post,228,19,380)
 g.fillRect(post-28,301,75,6)
 g.fillRect(195,577,1240,9)
 for(let i=0;i<7;i++)g.fillRect((i*235+t*635)%1645,563,6,40)
 g.restore()
 halo(g,1720-(t*390)%3600,377,330,'#ffe3aa',.11)
}

painters.cloud=(g,t)=>{
 for(let i=0;i<5;i++)halo(g,(t*14+i*470)%2350-350,650+120*Math.sin(i),365,'#ffefdd',.13)
 for(const [a,b,z] of motes.slice(0,70)){
  const x=1600*((a+t*.012*z)%1),y=195+690*b+Math.sin(t*.65+90*z)*27
  halo(g,x,y,2+6*z,'#ffed99',.45+.42*Math.sin(87*a+t*1.35))
 }
}

painters.library=(g,t)=>{
 for(const [x,y] of [[192,648],[1220,639],[1488,141],[736,594]]){
  halo(g,x,y,105,'#ff9828',.17+.05*Math.sin(4*t+x)+.04*Math.cos(8.7*t+y))
 }
 if(effect()==='rain')halo(g,876,162,648,'#bfdbff',.15*Math.exp(-(((t%28-7)*3)**2)))
}

const grainTile=document.createElement('canvas')
grainTile.width=grainTile.height=160
const grainContext=grainTile.getContext('2d')
const noise=grainContext.createImageData(160,160)
for(let i=0;i<noise.data.length;i+=4){
 noise.data[i]=noise.data[i+1]=noise.data[i+2]=Math.random()*255
 noise.data[i+3]=255
}
grainContext.putImageData(noise,0,0)
let grainPattern
function grain(g,t){
 grainPattern??=g.createPattern(grainTile,'repeat')
 g.save();g.globalAlpha=.023;g.globalCompositeOperation='soft-light'
 const step=Math.floor(t*8)
 g.translate(-step*51%160,-step*31%160)
 g.fillStyle=grainPattern;g.fillRect(0,0,1760,1060);g.restore()
}
