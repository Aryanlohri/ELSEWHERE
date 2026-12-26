// A change of illustration never changes the station or focus session.
const illustrations = [
  {id:'ramen', title:'Midnight Ramen', subtitle:'Lanterns & Warm Rain', ext:'webp', group:'original', res:'4K', rain:true, quoteMood:'inspirational', layers:['rain','street','vinyl'], fallbackWarm:'#ffd0af'},
  {id:'train', title:'The Last Train', subtitle:'Coastline After Dusk', ext:'webp', group:'original', res:'4K', quoteMood:'moving-on', layers:['rail','rain','rumble'], fallbackWarm:'#c8deff'},
  {id:'cloud', title:'Cloud Nine', subtitle:'Golden Sky Drift', ext:'webp', group:'original', res:'4K', quoteMood:'aspirational', layers:['wind','birds','vinyl'], fallbackWarm:'#ffd4ce'},
  {id:'library', title:'Moonlit Pages', subtitle:'Hearth, Brass & Rain', ext:'webp', group:'original', res:'4K', rain:true, quoteMood:'motivational', layers:['fire','rain','wind'], fallbackWarm:'#ffdb9b'},
  {id:'tower', title:'Tokyo Rain', subtitle:'High-Rise Glass & Fire', ext:'webp', group:'original', res:'4K', rain:true, bakedRain:true, focalX:.72, quoteMood:'moving-on', layers:['rain','fire','vinyl'], fallbackWarm:'#c8deff'},
  {id:'waters', title:'Still Waters', subtitle:'Blue Hour Reflection', ext:'webp', group:'original', res:'4K', focalX:.69, quoteMood:'moving-on', layers:['water','insects','wind'], fallbackWarm:'#b9dcff'},
  {id:'skyline', title:'Midnight Skyline', subtitle:'Live Cityscape · Rain & Trains', group:'original', res:'Live', rain:true, procedural:true, quoteMood:'aspirational', layers:['rain','street','vinyl'], fallbackWarm:'#ffd1a6'},
  // Refined 4K additions & HD replacements.
  {id:'cornercafe', title:'Rainy Corner Café', subtitle:'Emerald Stone & Amber Rain', ext:'webp', group:'new', res:'4K', rain:true, quoteMood:'aspirational', layers:['rain','cafe','vinyl'], fallbackWarm:'#ffd099', note:'Clean rain-free 4K · live weather'},
  {id:'backstreet', title:'Lantern Alley', subtitle:'Misty Kyoto Machiya Lane', ext:'webp', group:'new', res:'4K', rain:true, quoteMood:'inspirational', layers:['rain','street','wind'], fallbackWarm:'#ffb88a', note:'HD replacement · Refined 4K'},
  {id:'konbini', title:'Konbini Rain', subtitle:'Glowing Vending Machines', ext:'webp', group:'new', res:'4K', rain:true, bakedRain:true, quoteMood:'inspirational', layers:['rain','street','vinyl'], fallbackWarm:'#ffc48e', note:'Letterbox trimmed · Refined 4K'},
  {id:'nightdrive', title:'Night Drive', subtitle:'Quiet Alley & Tail-Lights', ext:'webp', group:'new', res:'4K', quoteMood:'aspirational', layers:['car','insects','vinyl'], fallbackWarm:'#b5caff', note:'Calm anime sky · Refined 4K'},
  {id:'neonalley', title:'Neon Alley', subtitle:'Hong Kong Midnight Rain', ext:'webp', group:'new', res:'4K', rain:true, focalX:.52, quoteMood:'motivational', layers:['rain','street','vinyl'], fallbackWarm:'#ff9ec0', note:'Corner logo trimmed · 4K'},
  {id:'cyberyard', title:'Wash & Run', subtitle:'Industrial Neon Yard', ext:'webp', group:'new', res:'4K', warn:true, rain:true, quoteMood:'aspirational', layers:['rain','street','rumble'], fallbackWarm:'#8cd8ff', note:'Busy billboard text behind clock'}
]

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const motionAllowed = () => !reducedMotion.matches
let visibleArt, pending, loadId = 0
let raining = false
let titleCardTimer = 0
let artFadeStart = 0
let firstLoadDone = false
let galleryFilter = 'all'
let compareMode = false
let compareClockForced = false
let savedStillBeforeCompare = null

// Curation state persisted in localStorage: shortlist (starred) & hidden scenes.
const curation = read('curatedScenes', {shortlist:[], hidden:[]})
const shortlistSet = new Set(curation.shortlist || [])
const hiddenSet = new Set(curation.hidden || [])
function saveCuration() {
  save('curatedScenes', {shortlist:[...shortlistSet], hidden:[...hiddenSet]})
}

let weatherMode = read('weatherMode', 'auto')
const effect = () => {
  if (weatherMode && weatherMode !== 'auto') return weatherMode
  return raining || visibleArt?.rain ? 'rain' : 'clear'
}

function updateFavicon(color, playing) {
  let link = $('favicon')
  if (!link) {
    link = document.createElement('link')
    link.id = 'favicon'
    link.rel = 'icon'
    document.head.append(link)
  }
  const safe = encodeURIComponent(color || '#ffd0af')
  const core = playing ? '%23fffaf2' : safe
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><circle cx='16' cy='16' r='15' fill='%230b0f1c'/><circle cx='16' cy='16' r='11' fill='${safe}' opacity='0.28'/><circle cx='16' cy='16' r='${playing ? 6 : 4.5}' fill='${core}'/></svg>`
  link.href = 'data:image/svg+xml,' + svg
}
const activeDeck = () => {
  const list = illustrations.filter(a => !hiddenSet.has(a.id))
  return list.length ? list : illustrations
}

function setRain(on) {
  if (typeof setChannelPlaying === 'function') setChannelPlaying('rain', on)
}

function showRain() {
  if (typeof syncSoundscapeUI === 'function') syncSoundscapeUI()
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '')
  const n = parseInt(clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function applyPalette(p) {
  const style = document.documentElement.style
  style.setProperty('--warm', p.warm)
  style.setProperty('--glass-tint', p.glassTint)
  style.setProperty('--glass-deep', p.glassDeep)
  style.setProperty('--edge-tint', p.edgeTint)
  style.setProperty('--glow', p.glow)
  document.body.dataset.tone = p.bright ? 'bright' : 'dark'
  updateFavicon(p.warm, document.body.dataset.state === 'playing')
}

function extractPalette(image, fallbackWarm = '#ffd0af') {
  try {
    const c = document.createElement('canvas')
    c.width = 48
    c.height = 27
    const g = c.getContext('2d', {willReadFrequently:true})
    g.drawImage(image, 0, 0, 48, 27)
    const data = g.getImageData(0, 0, 48, 27).data
    let rSum = 0, gSum = 0, bSum = 0, count = 0
    let topLuma = 0, topCount = 0
    let bestSat = -1, wr = 255, wg = 208, wb = 175
    for (let y = 0; y < 27; y++) {
      for (let x = 0; x < 48; x++) {
        const i = (y * 48 + x) * 4
        const r = data[i], gr = data[i+1], b = data[i+2]
        const max = Math.max(r, gr, b), min = Math.min(r, gr, b)
        const luma = 0.2126 * r + 0.7152 * gr + 0.0722 * b
        if (y < 7) { topLuma += luma; topCount++ }
        rSum += r; gSum += gr; bSum += b; count++
        if (max > 95 && max < 252) {
          const sat = (max - min) / (max + 1)
          const score = sat * (0.55 + luma / 420)
          if (score > bestSat) { bestSat = score; wr = r; wg = gr; wb = b }
        }
      }
    }
    const ar = Math.round(rSum / count), ag = Math.round(gSum / count), ab = Math.round(bSum / count)
    const lr = Math.round(wr * 0.56 + 255 * 0.44)
    const lg = Math.round(wg * 0.56 + 245 * 0.44)
    const lb = Math.round(wb * 0.56 + 235 * 0.44)
    const dr = Math.round(ar * 0.22 + 12), dg = Math.round(ag * 0.22 + 14), db = Math.round(ab * 0.22 + 22)
    return {
      warm: `rgb(${lr},${lg},${lb})`,
      glassTint: `rgba(${Math.round(ar*0.35+20)},${Math.round(ag*0.32+20)},${Math.round(ab*0.38+28)},0.66)`,
      glassDeep: `rgba(${dr},${dg},${db},0.82)`,
      edgeTint: `rgba(${lr},${lg},${lb},0.28)`,
      glow: `rgba(${lr},${lg},${lb},0.26)`,
      bright: (topLuma / Math.max(1, topCount)) > 96
    }
  } catch {
    const [r, g, b] = hexToRgb(fallbackWarm)
    return {
      warm: fallbackWarm,
      glassTint: 'rgba(22,22,30,0.68)',
      glassDeep: 'rgba(11,14,22,0.84)',
      edgeTint: `rgba(${r},${g},${b},0.28)`,
      glow: `rgba(${r},${g},${b},0.24)`,
      bright: false
    }
  }
}

function revealTitleCard(art) {
  const card = $('titleCard')
  if (!card || !firstLoadDone || !motionAllowed() || compareMode) return
  clearTimeout(titleCardTimer)
  $('titleCardName').textContent = art.title
  $('titleCardSub').textContent = art.subtitle || ''
  card.hidden = false
  document.body.classList.add('title-showing')
  card.classList.remove('show')
  void card.offsetWidth
  card.classList.add('show')
  titleCardTimer = setTimeout(() => {
    card.classList.remove('show')
    titleCardTimer = setTimeout(() => {
      card.hidden = true
      document.body.classList.remove('title-showing')
    }, 750)
  }, 2400)
}

function artMatchesFilter(art, filterName) {
  if (filterName === 'shortlist') return shortlistSet.has(art.id)
  if (filterName === 'original') return art.group === 'original'
  if (filterName === 'new') return art.group === 'new'
  if (filterName === 'hidden') return hiddenSet.has(art.id)
  return true
}

function renderDots() {
  const host = $('dots')
  host.replaceChildren()
  for (const art of activeDeck()) {
    const dot = document.createElement('button')
    dot.title = dot.ariaLabel = art.title
    dot.ariaPressed = String(art === pending || art.id === visibleArt?.id)
    dot.onclick = () => displayArt(art)
    host.append(dot)
  }
}

function updateCompareBar() {
  const bar = $('compareBar')
  if (!bar || !compareMode) return
  const art = pending || visibleArt
  if (!art) return
  const list = compareList()
  const idx = list.findIndex(a => a.id === art.id)
  $('cmpTitle').textContent = art.title + ' (' + (idx >= 0 ? idx + 1 : 1) + '/' + list.length + ')'
  $('cmpNote').textContent = [art.res, art.note || art.subtitle].filter(Boolean).join(' · ')
  const starred = shortlistSet.has(art.id)
  const hidden = hiddenSet.has(art.id)
  $('cmpStar').ariaPressed = String(starred)
  $('cmpStar').textContent = starred ? '★ Shortlisted' : '☆ Shortlist'
  $('cmpHide').ariaPressed = String(hidden)
  $('cmpHide').textContent = hidden ? 'Hidden' : 'Hide'
  $('cmpClock').ariaPressed = String(compareClockForced)
}

function compareList() {
  const list = illustrations.filter(a => artMatchesFilter(a, galleryFilter))
  return list.length ? list : illustrations
}

function renderGalleryTiles() {
  const host = $('prints')
  if (!host) return
  host.replaceChildren()
  const visible = illustrations.filter(a => artMatchesFilter(a, galleryFilter))
  if ($('galleryCount')) {
    $('galleryCount').textContent = visible.length + ' · ' + shortlistSet.size + ' starred'
  }
  if (!visible.length) {
    const msg = document.createElement('div')
    msg.className = 'empty-msg gallery-empty'
    msg.textContent = galleryFilter === 'shortlist'
      ? 'Click ★ on any tile to shortlist your favourites.'
      : galleryFilter === 'hidden'
        ? 'No hidden scenes yet.'
        : 'No matching scenes.'
    host.append(msg)
    return
  }
  for (const art of visible) {
    const wrap = document.createElement('div')
    wrap.className = 'tile-wrap'
    wrap.dataset.hidden = String(hiddenSet.has(art.id))

    const tile = document.createElement('button')
    tile.type = 'button'
    tile.className = 'tile-btn'
    tile.dataset.art = art.id
    tile.ariaPressed = String(art === pending || art.id === visibleArt?.id)

    if (art.procedural) {
      const thumb = document.createElement('canvas')
      thumb.width = 480
      thumb.height = 270
      thumb.className = 'tile-art'
      thumb.setAttribute('aria-hidden', 'true')
      thumb.dataset.procedural = art.id
      tile.append(thumb)
    } else {
      const preview = new Image()
      preview.alt = ''
      preview.loading = 'lazy'
      preview.src = 'assets/' + art.id + '.' + (art.ext || 'png')
      preview.className = 'tile-art'
      tile.append(preview)
    }

    const badges = document.createElement('div')
    badges.className = 'tile-badges'
    const resBadge = document.createElement('i')
    resBadge.className = 'tile-badge' + (art.warn ? ' warn' : '')
    resBadge.textContent = art.res || (art.procedural ? 'Live' : 'HD')
    badges.append(resBadge)
    if (art.rain && !art.procedural) {
      const rainBadge = document.createElement('i')
      rainBadge.className = 'tile-badge'
      rainBadge.textContent = 'Rain'
      badges.append(rainBadge)
    }

    const meta = document.createElement('div')
    meta.className = 'tile-meta'
    const title = document.createElement('span')
    title.textContent = art.title
    const sub = document.createElement('small')
    sub.textContent = art.note || art.subtitle || ''
    meta.append(title, sub)
    tile.append(badges, meta)

    tile.onpointermove = e => {
      if (!motionAllowed()) return
      const r = tile.getBoundingClientRect()
      const nx = (e.clientX - r.left) / r.width - 0.5
      const ny = (e.clientY - r.top) / r.height - 0.5
      tile.style.setProperty('--rx', (-ny * 5).toFixed(2) + 'deg')
      tile.style.setProperty('--ry', (nx * 6).toFixed(2) + 'deg')
      tile.style.setProperty('--sx', ((nx + 0.5) * 100).toFixed(1) + '%')
      tile.style.setProperty('--sy', ((ny + 0.5) * 100).toFixed(1) + '%')
    }
    tile.onpointerleave = () => {
      tile.style.setProperty('--rx', '0deg')
      tile.style.setProperty('--ry', '0deg')
    }
    tile.onclick = () => {
      $('gallery').close()
      displayArt(art)
    }

    // Discreet curation actions: Star (Shortlist) & Eye (Hide from dots/swipe).
    const tools = document.createElement('div')
    tools.className = 'tile-tools'
    const starBtn = document.createElement('button')
    starBtn.type = 'button'
    starBtn.className = 'tile-tool'
    const isStar = shortlistSet.has(art.id)
    starBtn.ariaPressed = String(isStar)
    starBtn.title = isStar ? 'Remove from shortlist' : 'Shortlist scene'
    starBtn.ariaLabel = starBtn.title
    starBtn.textContent = isStar ? '★' : '☆'
    starBtn.onclick = e => {
      e.stopPropagation()
      if (shortlistSet.has(art.id)) shortlistSet.delete(art.id)
      else { shortlistSet.add(art.id); hiddenSet.delete(art.id) }
      saveCuration()
      renderDots()
      renderGalleryTiles()
      if (typeof renderProceduralThumbnails === 'function') renderProceduralThumbnails()
    }

    const hideBtn = document.createElement('button')
    hideBtn.type = 'button'
    hideBtn.className = 'tile-tool'
    const isHidden = hiddenSet.has(art.id)
    hideBtn.ariaPressed = String(isHidden)
    hideBtn.title = isHidden ? 'Restore to rotation' : 'Hide from rotation'
    hideBtn.ariaLabel = hideBtn.title
    hideBtn.textContent = isHidden ? '↺' : '×'
    hideBtn.onclick = e => {
      e.stopPropagation()
      if (hiddenSet.has(art.id)) hiddenSet.delete(art.id)
      else { hiddenSet.add(art.id); shortlistSet.delete(art.id) }
      saveCuration()
      renderDots()
      renderGalleryTiles()
      if (typeof renderProceduralThumbnails === 'function') renderProceduralThumbnails()
    }
    tools.append(starBtn, hideBtn)

    wrap.append(tile, tools)
    host.append(wrap)
  }
  if (typeof renderProceduralThumbnails === 'function') renderProceduralThumbnails()
}

async function displayArt(art) {
  if (art === pending) return
  pending = art
  const id = ++loadId
  const prevLayers = visibleArt?.layers

  let image = null
  let naturalWidth = 1600
  let naturalHeight = 900

  if (!art.procedural) {
    image = new Image()
    image.alt = ''
    image.style.objectPosition = (art.focalX ?? .5) * 100 + '% 50%'
    image.src = 'assets/' + art.id + '.' + (art.ext || 'png')
    try { await image.decode() }
    catch {
      if (id === loadId) {
        pending = null
        announce('Illustration unavailable · Try another')
      }
      return
    }
    if (id !== loadId) return
    naturalWidth = image.naturalWidth
    naturalHeight = image.naturalHeight
  }

  const previous = $('backdrop').querySelector('img:last-of-type')
  if (image) {
    $('backdrop').insertBefore(image, $('atmosphere'))
  }
  visibleArt = {...art, width:900 * naturalWidth / naturalHeight}
  artFadeStart = performance.now()
  if (typeof resetArtParallax === 'function') resetArtParallax()

  const palette = image
    ? extractPalette(image, art.fallbackWarm)
    : {
        warm: '#ffd1a6',
        glassTint: 'rgba(18,21,36,0.68)',
        glassDeep: 'rgba(9,12,24,0.84)',
        edgeTint: 'rgba(255,209,166,0.30)',
        glow: 'rgba(170,205,255,0.26)',
        bright: false
      }
  applyPalette(palette)

  $('artName').textContent = art.title
  $('artName').ariaLabel = art.title + ' · Choose illustration'
  $('artName').title = 'Choose illustration'
  document.body.dataset.art = art.id

  renderDots()
  if ($('gallery').open) renderGalleryTiles()
  updateCompareBar()

  if (typeof crossfadeSceneSoundscape === 'function') {
    crossfadeSceneSoundscape(prevLayers, art.layers)
  } else {
    showRain()
  }
  save('illustration', art.id)
  if (firstLoadDone && art.rain && typeof spawnWelcomeRipples === 'function') spawnWelcomeRipples()
  if (firstLoadDone && typeof playTactileClick === 'function') playTactileClick()
  if (firstLoadDone && art.quoteMood && typeof quoteMoodBridge === 'function') quoteMoodBridge(art.quoteMood, true)
  if (typeof syncMediaSession === 'function') syncMediaSession()
  revealTitleCard(art)
  firstLoadDone = true

  if (previous) {
    if (image && motionAllowed()) {
      const animation = image.animate([{opacity:0},{opacity:1}], {
        duration:1350, easing:'cubic-bezier(.45,0,.18,1)'
      })
      await animation.finished.catch(()=>{})
    } else if (!image && motionAllowed()) {
      const animation = previous.animate([{opacity:1},{opacity:0}], {
        duration:1100, easing:'cubic-bezier(.45,0,.18,1)'
      })
      await animation.finished.catch(()=>{})
    }
    previous.remove()
  }
}

// Gallery collection tabs & compare controls.
for (const tab of document.querySelectorAll('[data-gfilter]')) {
  tab.onclick = () => {
    galleryFilter = tab.dataset.gfilter
    for (const t of document.querySelectorAll('[data-gfilter]')) t.ariaPressed = String(t === tab)
    renderGalleryTiles()
  }
}

function exitCompare() {
  compareMode = false
  document.body.classList.remove('comparing')
  $('compareBar').hidden = true
  if (savedStillBeforeCompare !== null && compareClockForced) {
    setStillness(savedStillBeforeCompare)
  }
  compareClockForced = false
  savedStillBeforeCompare = null
}

function stepCompare(delta) {
  const list = compareList()
  const idx = list.findIndex(a => a.id === (pending?.id || visibleArt?.id))
  const next = list[((idx < 0 ? 0 : idx) + delta + list.length) % list.length]
  displayArt(next)
}

$('startCompare').onclick = () => {
  const list = compareList()
  savedStillBeforeCompare = !$('quiet').hidden
  compareMode = true
  compareClockForced = false
  document.body.classList.add('comparing')
  $('gallery').close()
  $('compareBar').hidden = false
  const currentArt = pending || visibleArt
  if (!list.some(a => a.id === currentArt?.id)) displayArt(list[0])
  updateCompareBar()
}
$('cmpPrev').onclick = () => stepCompare(-1)
$('cmpNext').onclick = () => stepCompare(1)
$('cmpDone').onclick = exitCompare
$('cmpClock').onclick = () => {
  compareClockForced = !compareClockForced
  setStillness(compareClockForced ? true : (savedStillBeforeCompare ?? false))
  updateCompareBar()
}
$('cmpStar').onclick = () => {
  const art = pending || visibleArt
  if (!art) return
  if (shortlistSet.has(art.id)) shortlistSet.delete(art.id)
  else { shortlistSet.add(art.id); hiddenSet.delete(art.id) }
  saveCuration()
  renderDots()
  updateCompareBar()
}
$('cmpHide').onclick = () => {
  const art = pending || visibleArt
  if (!art) return
  if (hiddenSet.has(art.id)) hiddenSet.delete(art.id)
  else { hiddenSet.add(art.id); shortlistSet.delete(art.id) }
  saveCuration()
  renderDots()
  updateCompareBar()
}
$('copyPicks').onclick = async () => {
  const starred = illustrations.filter(a => shortlistSet.has(a.id)).map(a => a.title + ' (' + a.id + ')')
  const hidden = illustrations.filter(a => hiddenSet.has(a.id)).map(a => a.title + ' (' + a.id + ')')
  const kept = illustrations.filter(a => !hiddenSet.has(a.id) && !shortlistSet.has(a.id)).map(a => a.title + ' (' + a.id + ')')
  const text = [
    'Elsewhere Scene Picks:',
    'Shortlist: ' + (starred.join(', ') || 'none'),
    'Active: ' + (kept.join(', ') || 'none'),
    'Hidden: ' + (hidden.join(', ') || 'none')
  ].join('\n')
  try {
    await navigator.clipboard.writeText(text)
    announce('Copied scene picks')
  } catch {
    announce(starred.length ? 'Shortlisted: ' + starred.length : 'Unable to copy')
  }
}

document.addEventListener('keydown', e => {
  if (!compareMode || document.querySelector('dialog[open]')) return
  if (e.key === 'Escape') { e.preventDefault(); exitCompare() }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); stepCompare(1) }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); stepCompare(-1) }
}, true)

$('artName').onclick = () => {
  renderGalleryTiles()
  $('gallery').showModal()
}
if (typeof renderSoundscapeControls === 'function') renderSoundscapeControls()
// ---------------------------------------------------------------------------
// Aesthetic Loading Curtain Controller ("Tuning into Elsewhere")
// Waits gracefully for fonts + first 4K illustration decode (max 3.2s cap).
// ---------------------------------------------------------------------------
let resolveFirstArt = null
const firstArtReady = new Promise(resolve => { resolveFirstArt = resolve })
function startLoaderCurtain() {
  const loader = $('loader')
  if (!loader) return
  document.body.classList.add('loading')
  const fill = $('loaderFill')
  const label = $('loaderLabel')
  const freqEl = $('loaderFreq')
  const clockEl = $('loaderClock')
  if (clockEl) {
    clockEl.textContent = new Date().toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'})
  }

  const phrases = ['Tuning the night…', 'Warming the glass…', 'Arriving elsewhere']
  let arrived = false
  let freqRaf = 0
  let canvasRaf = 0
  let stopped = false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Animate the bottom-right FM frequency readout smoothly (88.0 -> 97.4 MHz).
  const targetFreq = 97.4
  const startMs = performance.now()
  const animateFreq = ms => {
    if (stopped) return
    const p = Math.min(1, (ms - startMs) / 1850)
    const eased = 1 - Math.pow(1 - p, 3)
    if (freqEl) freqEl.textContent = (88 + (targetFreq - 88) * eased).toFixed(1)
    if (p < 1) freqRaf = requestAnimationFrame(animateFreq)
  }
  if (!reduced) freqRaf = requestAnimationFrame(animateFreq)
  else if (freqEl) freqEl.textContent = targetFreq.toFixed(1)

  // Live starlight + drifting mist motes + whisper-thin harmonic horizon canvas inside loader.
  const lc = $('loaderCanvas')
  if (lc && !reduced) {
    const g = lc.getContext('2d')
    const stars = Array.from({length:75}, () => ({
      x: Math.random(), y: Math.random(), r: 0.4 + Math.random() * 1.4,
      p: Math.random() * Math.PI * 2, s: 0.6 + Math.random() * 1.4
    }))
    const streaks = Array.from({length:24}, () => ({
      x: Math.random(), y: Math.random(), len: 14 + Math.random() * 34, v: 0.16 + Math.random() * 0.24
    }))
    const drawLoader = ms => {
      if (stopped) return
      const d = Math.min(1.5, devicePixelRatio || 1)
      const w = Math.round(innerWidth * d), h = Math.round(innerHeight * d)
      if (lc.width !== w || lc.height !== h) { lc.width = w; lc.height = h }
      g.clearRect(0, 0, w, h)
      const t = ms / 1000

      // Twinkling stars
      for (const st of stars) {
        const a = 0.16 + 0.55 * (0.5 + 0.5 * Math.sin(t * st.s + st.p))
        g.fillStyle = `rgba(255,244,230,${a.toFixed(3)})`
        g.beginPath()
        g.arc(st.x * w, st.y * h, st.r * d, 0, Math.PI * 2)
        g.fill()
      }

      // Soft angled silver rain threads
      g.lineWidth = 0.8 * d
      for (const r of streaks) {
        const y = ((r.y + t * r.v) % 1.15 - 0.08) * h
        const x = r.x * w + y * 0.08
        const grad = g.createLinearGradient(x, y - r.len * d, x, y)
        grad.addColorStop(0, 'rgba(195,218,255,0)')
        grad.addColorStop(1, 'rgba(195,218,255,0.22)')
        g.strokeStyle = grad
        g.beginPath()
        g.moveTo(x - r.len * 0.08 * d, y - r.len * d)
        g.lineTo(x, y)
        g.stroke()
      }

      // Delicate harmonic soundwave horizon beneath center
      const baseY = h * 0.78
      for (let layer = 0; layer < 2; layer++) {
        g.beginPath()
        const steps = 64
        for (let i = 0; i <= steps; i++) {
          const u = i / steps
          const env = Math.sin(u * Math.PI)
          const wave = Math.sin(u * (8 + layer * 4) + t * (1.2 + layer * 0.45)) * 12 +
                       Math.cos(u * 15 - t * 0.9) * 6
          const x = u * w
          const y = baseY + wave * d * env * (layer === 0 ? 1 : 0.65)
          if (i === 0) g.moveTo(x, y)
          else g.lineTo(x, y)
        }
        g.strokeStyle = layer === 0 ? 'rgba(255,208,175,0.26)' : 'rgba(164,200,255,0.16)'
        g.lineWidth = (layer === 0 ? 1.3 : 0.9) * d
        g.stroke()
      }

      canvasRaf = requestAnimationFrame(drawLoader)
    }
    canvasRaf = requestAnimationFrame(drawLoader)
  }

  const setProgress = (pct, msg) => {
    if (fill) fill.style.width = pct + '%'
    if (label && msg) {
      label.style.opacity = '0'
      setTimeout(() => { label.textContent = msg; label.style.opacity = '1' }, 180)
    }
  }
  const minWait = new Promise(r => setTimeout(r, reduced ? 120 : 1950))
  const hardCap = new Promise(r => setTimeout(r, reduced ? 450 : 3800))
  const fontsReady = document.fonts?.ready?.catch(() => {}) || Promise.resolve()

  setTimeout(() => { if (!arrived) setProgress(44, phrases[1]) }, reduced ? 40 : 620)
  Promise.all([fontsReady, firstArtReady]).then(() => {
    arrived = true
    setProgress(90, phrases[2])
  })
  Promise.race([
    Promise.all([minWait, fontsReady, firstArtReady]),
    hardCap
  ]).then(() => {
    if (fill) fill.style.width = '100%'
    setTimeout(() => {
      document.body.classList.remove('loading')
      document.body.classList.add('ready')
      loader.classList.add('exit')
      setTimeout(() => {
        stopped = true
        cancelAnimationFrame(freqRaf)
        cancelAnimationFrame(canvasRaf)
        loader.hidden = true
        loader.remove()
      }, reduced ? 200 : 1150)
    }, reduced ? 40 : 260)
  })
}
startLoaderCurtain()

const hashArt = (location.hash && typeof decodeVibeHash === 'function') ? decodeVibeHash(location.hash)?.scene : null
const initial = hashArt || read('illustration', read('roomSettings', {}).art)
displayArt(illustrations.find(art => art.id === initial) || illustrations[0]).finally(() => {
  if (resolveFirstArt) { resolveFirstArt(); resolveFirstArt = null }
})

let swipe
document.addEventListener('touchstart', e => {
  swipe = e.touches.length === 1 && !e.target.closest('header,footer,dialog,button,#compareBar') ? e.touches[0] : null
}, {passive:true})
document.addEventListener('touchend', e => {
  if (!swipe) return
  const point = e.changedTouches[0], dx = point.clientX - swipe.clientX, dy = point.clientY - swipe.clientY
  swipe = null
  if (Math.abs(dx) < Math.max(65, Math.abs(dy) * 1.8)) return
  const deck = activeDeck()
  const index = deck.indexOf(pending) + (dx < 0 ? 1 : -1)
  displayArt(deck[(index + deck.length) % deck.length])
}, {passive:true})

// Auto-Drift living gallery wall: glides through your active 4K scenes every 5 minutes.
let autoDriftTimer = 0
let autoDriftEnabled = read('autoDriftScenes', false)
function setAutoDriftScenes(on) {
  autoDriftEnabled = !!on
  save('autoDriftScenes', autoDriftEnabled)
  clearInterval(autoDriftTimer)
  if ($('autoDriftScenes')) $('autoDriftScenes').checked = autoDriftEnabled
  if (autoDriftEnabled) {
    autoDriftTimer = setInterval(() => {
      if (compareMode || document.hidden) return
      const deck = activeDeck()
      if (deck.length <= 1) return
      const idx = deck.findIndex(a => a.id === (pending?.id || visibleArt?.id))
      displayArt(deck[(idx + 1) % deck.length])
    }, 5 * 60 * 1000)
  }
}
if ($('autoDriftScenes')) {
  $('autoDriftScenes').checked = autoDriftEnabled
  $('autoDriftScenes').onchange = () => {
    setAutoDriftScenes($('autoDriftScenes').checked)
    announce(autoDriftEnabled ? 'Auto-drift scenes · every 5 min' : 'Auto-drift paused')
  }
}
if (autoDriftEnabled) setAutoDriftScenes(true)
