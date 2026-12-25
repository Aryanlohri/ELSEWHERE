const feeds=[
 ['Tokyo','Japan','Shibuya Crossing','NDW4PC7vfSY'],
 ['Tokyo','Japan','Center Gai','3behx6F6A_U'],
 ['Tokyo','Japan','Shibuya MODI','PBErkz-g1PM'],
 ['New York','United States','Herald Square','hWcg3CuCEYA'],
 ['New York','United States','Lincoln Harbor','vYedsV6r2l0'],
 ['Mexico City','Mexico','Paseo de la Reforma','flzcFlg9RIE'],
 ['Mexico City','Mexico','Zócalo','5eOLF4-HZqE'],
 ['Venice','Italy','Grand Canal','zKGzYuT5tg0']
].map(([city,country,name,id])=>({city,country,name,id,station:stations.find(s=>s.city===city&&s.country===country)})).filter(f=>f.station)
let player,loadingYT,watch,limitTime,serial=0,activeFeed,desired,cameraList=[],filePage=location.protocol==='file:'
function youtube(){
 if(window.YT?.Player)return Promise.resolve()
 if(!loadingYT)loadingYT=new Promise((resolve,reject)=>{
  const js=document.createElement('script')
  js.src='https://www.youtube.com/iframe_api'
  window.onYouTubeIframeAPIReady=resolve
  js.onerror=()=>{loadingYT=null;reject()}
  document.head.append(js)
 })
 return loadingYT
}
function statusText(text,live=false){
 $('liveState').textContent=text
 $('liveState').classList.toggle('live',live)
}
function removeFeed(){
 ++serial;clearInterval(watch);clearTimeout(limitTime)
 player?.destroy();player=null
 $('screen').innerHTML='<div id="mount"></div>'
 document.body.classList.remove('video')
}
function photo(message){
 removeFeed()
 document.body.classList.remove('cinema')
 $('mode').innerHTML=icon('camera')
 $('mode').title='Choose a camera'
 $('location').textContent=cameraList.length?'Show street camera':'Browse city cams'
 statusText(message)
}
async function connect(f,remaining=1){
 const cinema=document.body.classList.contains('cinema')
 removeFeed()
 activeFeed=f;prefs.lastCamera=f.id;persist()
 if(filePage){returnToRoom('Use Play Elsewhere.cmd for video');return}
 const run=serial
 $('mode').innerHTML=icon('camera')+'Vintage room'
 $('mode').title='Return to room'
 $('location').textContent=f.name
 statusText('Connecting')
 const fail=()=>{
  if(run!==serial)return
  if(remaining>1)return connect(cameraList[(cameraList.indexOf(f)+1)%cameraList.length],remaining-1)
  returnToRoom('Camera offline · Showing a room')
 }
 limitTime=setTimeout(fail,24000)
 try{
  await youtube()
  if(run!==serial)return
  document.body.classList.add('video')
  document.body.classList.toggle('cinema',cinema)
  let last,prevDuration,stuck=0,advanced=0
  player=new YT.Player('mount',{videoId:f.id,width:'100%',height:'100%',playerVars:{origin:location.origin,playsinline:1,mute:1,autoplay:1,rel:0},events:{
   onReady:e=>{if(run===serial){e.target.mute();e.target.playVideo()}},
   onError:fail,
   onAutoplayBlocked:()=>{if(run===serial){clearTimeout(limitTime);statusText('Press play on camera')}},
   onStateChange:e=>{
    if(run!==serial)return
    if(e.data===0)fail()
    if(e.data===2){clearTimeout(limitTime);statusText('Camera paused')}
    if(e.data===3)statusText('Buffering')
   }
  }})
  watch=setInterval(()=>{
   if(run!==serial||!player?.getPlayerState)return
   const state=player.getPlayerState()
   if(state===2)return
   if(state!==1){if(++stuck>32)fail();return}
   const now=player.getCurrentTime(),duration=player.getDuration()
   if(now>last){
    clearTimeout(limitTime);stuck=0;advanced++
    const meta=player.getVideoData?.()
    if(meta?.isLive===true||meta?.isLive==null&&duration>prevDuration&&prevDuration>0)statusText('Live cam',true)
    else if(advanced>10&&!$('liveState').classList.contains('live'))fail()
    else if(!$('liveState').classList.contains('live'))statusText('City camera')
   }else if(++stuck>12){fail();return}
   last=now;prevDuration=duration
  },1000)
 }catch{fail()}
}
function selectFeed(s){
 cameraList=feeds.filter(f=>f.city===s.city&&f.country===s.country)
 $('changeCam').hidden=cameraList.length<2
 const f=desired||cameraList[0];desired=null
 if(!f){activeFeed=null;prefs.mode='photo';renderPlace();return}
 if(f!==activeFeed||!player)connect(f,cameraList.length)
}
