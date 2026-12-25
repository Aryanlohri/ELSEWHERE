// A change of illustration never changes the station or focus session.
const illustrations = [
  {id:'ramen', title:'Midnight Ramen', rain:true},
  {id:'train', title:'The Last Train'},
  {id:'cloud', title:'Cloud Nine'},
  {id:'library', title:'Moonlit Pages', rain:true}
]
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const motionAllowed = () => !reducedMotion.matches
const rainAudio = new Audio()
rainAudio.loop = true
rainAudio.preload = 'none'
rainAudio.src = 'assets/rain.wav'
let visibleArt, pending, loadId = 0
let raining = false
const effect = () => raining || visibleArt?.rain ? 'rain' : 'clear'

function showRain() {
  const volume = Number($('rain').value)
  rainAudio.volume = Math.pow(volume/100, 1.4)
  $('rain').style.setProperty('--fill',volume+'%')
  $('rainValue').value = volume + '%'
  $('rainToggle').ariaPressed = String(raining)
  $('rainToggle').title = $('rainToggle').ariaLabel = raining ? 'Stop rain' : 'Play rain'
  $('volume').classList.toggle('wet',raining)
  $('volume').innerHTML = icon(raining || visibleArt?.rain ? 'rain' : 'sound')
  save('rainVolume',volume)
}

function setRain(on) {
  raining = on
  if (on) {
    if (+$('rain').value === 0) $('rain').value = 34
    rainAudio.play().catch(e => {
      if (e.name === 'AbortError' || !raining) return
      raining = false
      showRain()
      announce('Rain unavailable')
    })
  } else rainAudio.pause()
  showRain()
  wake()
}
$('rain').value = read('rainVolume',34)
$('rain').oninput = () => setRain(+$('rain').value > 0)
$('rainToggle').onclick = () => setRain(!raining)
showRain()

async function displayArt(art) {
  if (art === pending) return
  pending = art
  const id = ++loadId
  const image = new Image()
  image.alt = ''
  image.src = 'assets/' + art.id + '.png'
  try { await image.decode() }
  catch {
    if (id === loadId) {
      pending = null
      announce('Illustration unavailable · Try another')
    }
    return
  }
  if (id !== loadId) return
  const previous = $('backdrop').querySelector('img:last-of-type')
  $('backdrop').insertBefore(image,$('atmosphere'))
  visibleArt = art
  $('artName').textContent = art.title
  $('artName').ariaLabel = art.title + ' · Choose illustration'
  $('artName').title = 'Choose illustration'
  document.body.dataset.art = art.id
  for (const group of [$('dots'),$('prints')]) {
    for (const [i,button] of [...group.children].entries()) {
      button.ariaPressed = String(illustrations[i] === art)
    }
  }
  showRain()
  save('illustration',art.id)
  if (previous) {
    if (motionAllowed()) {
      const animation = image.animate([{opacity:0},{opacity:1}],{
        duration:1450,easing:'cubic-bezier(.45,0,.18,1)'
      })
      await animation.finished.catch(()=>{})
    }
    previous.remove()
  }
}

for (const art of illustrations) {
  const dot = document.createElement('button')
  dot.title = dot.ariaLabel = art.title
  dot.onclick = () => displayArt(art)
  $('dots').append(dot)
  const tile = document.createElement('button')
  const preview = new Image()
  preview.alt = ''
  preview.loading = 'lazy'
  preview.src = 'assets/' + art.id + '.png'
  const title = document.createElement('span')
  title.textContent = art.title
  tile.append(preview,title)
  tile.onclick = () => {
    $('gallery').close()
    displayArt(art)
  }
  $('prints').append(tile)
}
$('artName').onclick = () => $('gallery').showModal()
const initial = read('illustration', read('roomSettings',{}).art)
displayArt(illustrations.find(art => art.id === initial) || illustrations[0])

let swipe
document.addEventListener('touchstart',e=>{
  swipe = e.touches.length===1 && !e.target.closest('header,footer,dialog,button') ? e.touches[0] : null
},{passive:true})
document.addEventListener('touchend',e=>{
  if (!swipe) return
  const point = e.changedTouches[0], dx = point.clientX-swipe.clientX, dy = point.clientY-swipe.clientY
  swipe = null
  if (Math.abs(dx) < Math.max(65, Math.abs(dy)*1.8)) return
  const index = illustrations.indexOf(pending) + (dx<0 ? 1 : -1)
  displayArt(illustrations[(index+illustrations.length)%illustrations.length])
},{passive:true})
