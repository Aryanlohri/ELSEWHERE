import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'

function wood(){
 const c=document.createElement('canvas');c.width=1024;c.height=512
 const g=c.getContext('2d'),im=g.createImageData(c.width,c.height)
 const grain=Array.from({length:1024},()=>Math.random()-.5)
 for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
  const a=y+3*Math.sin(x*.009+y*.03)+1.5*Math.sin(x*.02+y*.12)+9*Math.cos(x*.005+y*.012)
  const k=1+.095*Math.sin(a*.22)+.06*Math.sin(a*1.4)+.3*grain[512+Math.floor(a)]+.18*(Math.random()-.5)+.035*Math.cos(a*.074)
  im.data.set([97*k,51*k,27*k,255],4*(y*1024+x))
 }
 g.putImageData(im,0,0)
 return c
}
function fabric(){
 const c=document.createElement('canvas');c.width=c.height=768
 const g=c.getContext('2d')
 g.fillStyle='#170f0b';g.fillRect(0,0,768,768)
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const v=(x+y)%2
  g.fillStyle='hsl(29 26% '+(15+Math.random()*22)+'%)'
  g.beginPath();g.ellipse(x*8+4,y*8+4,3,6,v?1.48:-.1,0,7);g.fill()
  g.fillStyle='#ffdaa44a';g.fillRect(8*x+2,y*8+1,v?6:1,v?1:6)
 }
 let vignette=g.createRadialGradient(380,384,200,380,384,400)
 vignette.addColorStop(0,'#0004');vignette.addColorStop(1,'#0000')
 g.fillStyle=vignette;g.fillRect(0,0,768,768)
 return c
}
function build(){
 const target=document.getElementById('receiver'),canvas=document.getElementById('model')
 const walnut=wood(),cloth=fabric()
 target.style.setProperty('--grain','url('+walnut.toDataURL()+')')
 target.style.setProperty('--cloth','url('+cloth.toDataURL()+')')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl)return
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.setSize(1200,600,false)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-2.4,2.4,1.2,-1.2,.1,20)
 cam.position.z=9
 const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(env,.035).texture;scene.environmentIntensity=.48
 env.dispose();pm.dispose()
 const root=new T.Group();scene.add(root)
 root.rotation.set(.11,-.105,.002)
 const material=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const brass=material(0xefbb71,.86,.29),edge=material(0xb28251,.75,.38),dark=material(0x1e120b,.24),black=material(0x0a0806,.18,.21)
 const texture=c=>{let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
 const timber=material(0xffffff,.04,.47);timber.map=texture(walnut);timber.bumpMap=timber.map;timber.bumpScale=.035
 const linen=material(0xa29889);linen.map=texture(cloth);linen.bumpMap=linen.map;linen.bumpScale=.045
 function add(geom,mat,x,y,z,parent=root){let m=new T.Mesh(geom,mat);m.position.set(x,y,z);parent.add(m);return m}
 function box(x,y,z,w,h,d,r,mat){return add(new RoundedBoxGeometry(w,h,d,6,r),mat,x,y,z)}
 function disk(x,y,z,r,d,mat){const o=add(new T.CylinderGeometry(r,r,d,80),mat,x,y,z);o.rotation.x=Math.PI/2;return o}
 box(0,0,0,4.42,1.97,1.13,.19,timber)
 box(0,0,.489,4.31,1.88,.2,.099,edge)
 box(0,0,.518,4.265,1.84,.17,.084,dark)
 box(0,0,.551,4.21,1.78,.14,.069,timber)
 box(-1.068,0,.595,2.054,1.758,.084,.041,dark)
 box(-1.068,0,.602,2.022,1.73,.084,.041,linen)
 box(1.014,.385,.58,1.98,.786,.128,.063,edge)
 box(1.014,.385,.60,1.96,.759,.119,.059,black)
 const display=material(0x0c0805,.12,.21);display.envMapIntensity=.09
 box(1.014,.385,.633,1.9,.706,.06,.029,display)
 for(const x of [-1.64,1.64])for(const z of [-.28,.3]){
  add(new T.CylinderGeometry(.155,.15,.13,48),edge,x,-1,z)
  add(new T.CylinderGeometry(.15,.14,.03,48),dark,x,-1.075,z)
 }
 const keys={}
 for(const [id,x,r] of [['prev',.13,.169],['play',.59,.169],['next',1.05,.169],['level',1.70,.326]]){
  const y=-.435,big=id==='level'
  disk(x,y,.65,r+.033,.069,dark)
  disk(x,y,.68,r+.012,.035,edge)
  const z=big?.802:.742
  let button=disk(x,y,z,r,big?.21:.12,brass)
  keys[id]=button
  const cap=material(0xf9c27b,.76,.39)
  const face=disk(x,y,z+(big?.112:.062),r*.938,.013,cap)
  add(new T.TorusGeometry(r*.942,.009,8,80),brass,x,y,face.position.z)
  if(big){
   for(let i=0;i<100;i++){
    let a=i*Math.PI/50
    const ridge=add(new T.CylinderGeometry(.009,.009,.18,5),edge,x+r*Math.sin(a),y+r*Math.cos(a),z)
    ridge.rotation.x=Math.PI/2
   }
  }else{
   const el=document.getElementById(id)
   el.addEventListener('pointerdown',()=>{button.position.z=z-.048;face.position.z=z+.014;render()})
   for(const ev of ['pointerup','pointercancel'])window.addEventListener(ev,()=>{if(button.position.z!==z){button.position.z=z;face.position.z=z+.062;render()}})
  }
 }
 const warm=new T.DirectionalLight(0xffd5a1,2.2);warm.position.set(-4,2,3)
 const cool=new T.DirectionalLight(0xc3ddff,2.1);cool.position.set(2,5,-4)
 scene.add(warm,cool,new T.AmbientLight(0xffebdb,.32))
 const render=()=>renderer.render(scene,cam)
 let amount=1
 window.radioLight=(lamp,day)=>{amount=lamp;warm.intensity=.74+lamp*1.9;cool.intensity=1.9+day*1.45;render()}
 let last=0
 window.addEventListener('pointermove',e=>{
  if(!document.body.classList.contains('motion')||performance.now()-last<75)return
  last=performance.now()
  warm.position.x=-4.5+e.clientX/innerWidth*1.5
  root.rotation.y=-.105+(e.clientX/innerWidth-.5)*.034
  render()
 })
 canvas.addEventListener('webglcontextlost',()=>target.classList.remove('webgl'))
 render();target.classList.add('webgl')
 window.relight?.()
}
try{build()}catch(error){console.warn('Using the illustrated receiver',error)}
