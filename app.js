const $ = id => document.getElementById(id)
const paths = {
  radio:'M8 8a6 6 0 0 0 0 8m8 0a6 6 0 0 0 0-8M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  rain:'M5 15a4 4 0 0 1 0-8 7 7 0 0 1 14 1 3.5 3.5 0 0 1 0 7M9 14l-2 5m7-5-3 8m7-5-2 4',
  moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  play:'M7 4 20 12 7 20Z', pause:'M6 5h4v14H6ZM14 5h4v14h-4Z',
  prev:'M19 5 8 12l11 7ZM5 5v14', next:'M5 5l11 7-11 7ZM19 5v14',
  heart:'M12 21 3.5 12C-2 5 7 0 12 6 17 0 26 5 20.5 12Z',
  sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  silent:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
  close:'M5 5l14 14M19 5 5 19',
  city:'M4 21V9l5-3v15m0-10 6-4v14m0-11 5-3v14M2 21h20',
  disc:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  train:'M6 4h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2ZM4 11h16M8 18l-2 3m10-3 2 3',
  wave:'M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0',
  wind:'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7',
  feather:'M20 4c-5 0-9 3-11 8l-5 8 8-5c5-2 8-6 8-11Z',
  flame:'M12 2c2 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 2.5-6 0 2 1 3 1 3 1-2 1.5-4.5 1.5-7Z',
  drop:'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z',
  spark:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z',
  cup:'M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Zm12 1h2a2 2 0 0 1 0 4h-2',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  compress:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5'
}
function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>'
}
for (const el of document.querySelectorAll('[data-icon]')) {
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon))
  if (el.ariaLabel) el.title = el.ariaLabel
}
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { announce('Unable to save on this device') }
}

let notice, idle, levelsCloseTimer, dialTimer
function announce(message) {
  clearTimeout(notice)
  $('status').textContent = message
  notice = setTimeout(() => $('status').textContent = '', 3400)
}
function wake() {
  document.body.classList.remove('idle')
  clearTimeout(idle)
  if (!document.body.classList.contains('still') && !active && !$('volume').classList.contains('wet')) return
  idle = setTimeout(() => {
    if (!document.querySelector('dialog[open], :focus-visible') && $('levels').dataset.open !== 'true') {
      document.body.classList.add('idle')
    }
  }, document.body.classList.contains('still') ? 4500 : 22000)
}
function setStillness(on) {
  document.body.classList.toggle('still', on)
  $('still').ariaPressed = String(on)
  $('still').title = on ? 'Leave Stillness' : 'Enter Stillness'
  volumePanel(false)
  $('quiet').hidden = !on
  if (on && typeof updateAmbienceMeta === 'function') updateAmbienceMeta()
  save('stillness', on)
  wake()
}
$('still').onclick = () => setStillness($('quiet').hidden)
for (const type of ['pointerdown','pointermove','keydown','focusin']) {
  document.addEventListener(type, wake)
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-close]').onclick = () => dialog.close()
  dialog.onclose = wake
  dialog.onclick = e => {
    const box = dialog.getBoundingClientRect()
    if (e.target === dialog && (e.clientX < box.left || e.clientX > box.right ||
      e.clientY < box.top || e.clientY > box.bottom)) dialog.close()
  }
}

// Keep the existing station, favourites and volume across upgrades.
let last
try { last = localStorage.lastStation } catch {}
let current = stations.find(s => s.url === last) || stations.find(s => s.name === 'Lofi 24/7') || stations[0]
let queue = stations
const favorites = new Set(read('drift', []))
const level = $('level')
level.value = read('volume', read('roomSettings', {}).volume ?? 65)
let muted = false, active, retiring, timeout, transition
let skipStreak = 0, autoSkipTimer = 0
let autoSkipEnabled = read('autoSkip', true)
let similarRadioEnabled = read('similarRadio', true)
let similarInflight = false
const playedTrackIds = new Set()
const playedArtistIds = new Set()
const playedArchiveIds = new Set()
let likedTracks = read('likedTracks', [])
if (!Array.isArray(likedTracks)) likedTracks = []
let followedArtists = read('followedArtists', [])
if (!Array.isArray(followedArtists)) followedArtists = []
let recentTracks = read('recentTracks', [])
if (!Array.isArray(recentTracks)) recentTracks = []
let quoteMoodBridge = null
let sleepEnd = 0, sleepInterval = 0
const SLEEP_FADE_MS = 20000

// Media Session API: OS lock-screen & hardware media key support.
function syncMediaSession() {
  if (!('mediaSession' in navigator) || !current) return
  try {
    let art = []
    if (current.isTrack && current.artMed) {
      art = [{src: current.artMed, sizes:'480x480', type:'image/jpeg'}]
    } else if (typeof visibleArt !== 'undefined' && visibleArt && !visibleArt.procedural) {
      art = [{src: location.origin + '/assets/' + visibleArt.id + '.' + (visibleArt.ext || 'webp'), sizes:'3840x2160', type:'image/' + (visibleArt.ext === 'png' ? 'png' : 'webp')}]
    }
    const trackFallback = current.source === 'archive' ? 'Internet Archive' : (current.source === 'local' ? 'Local Audio' : 'Audius')
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.name,
      artist: current.isTrack ? (current.artist || trackFallback) : ([current.city, current.country].filter(Boolean).join(', ') || 'World Radio'),
      album: current.isTrack ? (current.album || trackFallback + ' · Elsewhere') : ('Elsewhere' + (typeof visibleArt !== 'undefined' && visibleArt ? ' · ' + visibleArt.title : '')),
      artwork: art
    })
    navigator.mediaSession.playbackState = active ? 'playing' : 'paused'
    navigator.mediaSession.setActionHandler('play', () => { if (!active) start() })
    navigator.mediaSession.setActionHandler('pause', () => { if (active) stopSmooth() })
    navigator.mediaSession.setActionHandler('previoustrack', () => step(-1))
    navigator.mediaSession.setActionHandler('nexttrack', () => step(1))
  } catch {}
}

// Sleep timer with gentle 20s fade-out across radio + ambient layers.
function currentSleepFade() {
  if (!sleepEnd) return 1
  const left = sleepEnd - Date.now()
  if (left <= 0) return 0
  if (left >= SLEEP_FADE_MS) return 1
  return left / SLEEP_FADE_MS
}

function updateSleepUI() {
  const readEl = $('sleepRead')
  if (readEl) {
    if (!sleepEnd) readEl.textContent = ''
    else {
      const secs = Math.max(0, Math.ceil((sleepEnd - Date.now()) / 1000))
      const mins = Math.ceil(secs / 60)
      readEl.textContent = secs <= 60 ? secs + 's left' : mins + 'm left'
    }
  }
}

function setSleepTimer(minutes) {
  clearInterval(sleepInterval)
  for (const btn of document.querySelectorAll('[data-sleep]')) {
    btn.ariaPressed = String(+btn.dataset.sleep === minutes)
  }
  if (!minutes) {
    sleepEnd = 0
    if (active) active.volume = level.value / 100
    if (typeof setAmbientFadeScale === 'function') setAmbientFadeScale(1)
    updateSleepUI()
    return
  }
  sleepEnd = Date.now() + minutes * 60000
  updateSleepUI()
  announce('Sleep timer · ' + minutes + ' min')
  sleepInterval = setInterval(() => {
    const left = sleepEnd - Date.now()
    if (left <= 0) {
      sleepEnd = 0
      clearInterval(sleepInterval)
      for (const btn of document.querySelectorAll('[data-sleep]')) {
        btn.ariaPressed = String(+btn.dataset.sleep === 0)
      }
      stop('paused')
      if (typeof stopAllAmbience === 'function') stopAllAmbience()
      updateSleepUI()
      announce('Sleep timer ended · Good night')
      return
    }
    const scale = currentSleepFade()
    if (active) active.volume = (level.value / 100) * scale
    if (typeof setAmbientFadeScale === 'function') setAmbientFadeScale(scale)
    updateSleepUI()
  }, 500)
}
for (const btn of document.querySelectorAll('[data-sleep]')) {
  btn.onclick = () => setSleepTimer(+btn.dataset.sleep)
}
if ($('autoSkip')) {
  $('autoSkip').checked = autoSkipEnabled
  $('autoSkip').onchange = () => {
    autoSkipEnabled = $('autoSkip').checked
    save('autoSkip', autoSkipEnabled)
  }
}

// Lighting / solar grade mode ('scene' | 'sync' | 'dusk' | 'night').
let gradeMode = read('gradeMode', 'scene')
function applySkyGrade() {
  const overlay = $('skyOverlay')
  if (overlay && typeof moodGradeOverlay === 'function' && current) {
    const bg = moodGradeOverlay(gradeMode, current.y, current.x)
    overlay.style.background = bg === 'none' ? 'transparent' : bg
    overlay.style.opacity = bg === 'none' ? '0' : '1'
  }
  for (const btn of document.querySelectorAll('[data-grade]')) {
    btn.ariaPressed = String(btn.dataset.grade === gradeMode)
  }
  document.body.dataset.grade = gradeMode
}
for (const btn of document.querySelectorAll('[data-grade]')) {
  btn.onclick = () => {
    gradeMode = btn.dataset.grade
    save('gradeMode', gradeMode)
    applySkyGrade()
    if (gradeMode === 'sync' && typeof solarPhase === 'function' && current) {
      const p = solarPhase(current.y, current.x)
      announce(current.city + ' · ' + p.clock + ' · ' + p.label)
    }
  }
}

function showTuningDial(from, to) {
  const dial = $('dial')
  if (!dial || !to) return
  clearTimeout(dialTimer)
  const coord = Math.abs(to.x).toFixed(1) + '°' + (to.x >= 0 ? 'E' : 'W')
  const clock = typeof stationLocalTime === 'function' ? stationLocalTime(to.x) : ''
  $('dialRoute').textContent = from && from !== to && from.city !== to.city
    ? from.city + ' → ' + to.city
    : to.city + (to.country ? ', ' + to.country : '')
  $('dialCoord').textContent = [coord, clock].filter(Boolean).join(' · ')
  const pct = Math.max(4, Math.min(96, ((to.x + 180) / 360) * 100))
  $('dialNeedle').style.left = pct.toFixed(1) + '%'
  dial.hidden = false
  dial.classList.remove('show')
  void dial.offsetWidth
  dial.classList.add('show')
  dialTimer = setTimeout(() => {
    dial.classList.remove('show')
    dialTimer = setTimeout(() => { dial.hidden = true }, 480)
  }, 1900)
}

function syncStationFade() {
  const label = $('stationName')
  if (!label) return
  label.classList.toggle('clipped', label.scrollWidth > label.clientWidth + 1)
}
window.addEventListener('resize', syncStationFade, {passive:true})

function showStation() {
  const label = $('stationName')
  if (label.textContent !== current.name && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    label.animate([
      {opacity:0, transform:'translateY(5px)', filter:'blur(2px)'},
      {opacity:1, transform:'none', filter:'blur(0px)'}
    ], {duration:380, easing:'cubic-bezier(.22,.8,.2,1)'})
  }
  label.textContent = current.name
  syncStationFade()
  $('tunedName').textContent = current.name
  $('station').title = current.name + ' · Browse stations'
  $('station').ariaLabel = $('station').title
  const clock = !current.isTrack && typeof stationLocalTime === 'function' ? stationLocalTime(current.x) : ''
  const locEl = $('location')
  locEl.textContent = current.isTrack
    ? [current.artist || current.country, current.album].filter(Boolean).join('  ·  ')
    : [current.city, current.country, clock].filter(Boolean).join('  ·  ')
  locEl.classList.toggle('artist-link', !!(current.isTrack && current.artistId))
  locEl.title = current.isTrack && current.artistId ? 'View artist & related radio' : ''
  locEl.onclick = current.isTrack && current.artistId ? () => {
    volumePanel(false)
    setDirectoryView('archive')
    if (!$('directory').open) $('directory').showModal()
    openArtistProfile({id: current.artistId, name: current.artist, handle: current.handle, artSmall: current.artSmall})
  } : null

  const artEl = $('tunedArt')
  if (artEl) {
    if (current.isTrack && current.artSmall) {
      artEl.onerror = () => { artEl.hidden = true; artEl.removeAttribute('src') }
      artEl.src = current.artSmall
      artEl.hidden = false
    } else {
      artEl.hidden = true
      artEl.removeAttribute('src')
    }
  }
  updateUpNextUI()

  if ($('trackSeekWrap')) $('trackSeekWrap').hidden = !current.isTrack
  if ($('capsuleProgress')) {
    $('capsuleProgress').hidden = !current.isTrack
    if (!current.isTrack && $('capsuleProgressFill')) $('capsuleProgressFill').style.width = '0%'
  }
  const saved = current.isTrack
    ? likedTracks.some(t => t.id === current.id)
    : favorites.has(current.url)
  $('like').ariaPressed = String(saved)
  $('like').title = $('like').ariaLabel = saved ? 'Remove saved' : (current.isTrack ? 'Like track' : 'Save station')
  document.title = current.name + ' · Elsewhere'
  applySkyGrade()
  syncMediaSession()
  if (typeof updateAmbienceMeta === 'function') updateAmbienceMeta()
}
function toggleLikeTrack(track) {
  if (!track?.isTrack) return false
  const exists = likedTracks.some(t => t.id === track.id)
  if (exists) likedTracks = likedTracks.filter(t => t.id !== track.id)
  else likedTracks = [track, ...likedTracks].slice(0, 120)
  save('likedTracks', likedTracks)
  return !exists
}
function recordRecentTrack(track) {
  if (!track?.isTrack || !track.id) return
  recentTracks = [track, ...recentTracks.filter(t => t.id !== track.id)].slice(0, 20)
  save('recentTracks', recentTracks)
}
function updateUpNextUI() {
  const el = $('upNextLine')
  if (!el) return
  if (!current?.isTrack || queue.length <= 1) {
    el.hidden = true
    return
  }
  const idx = queue.indexOf(current)
  const next = queue[(Math.max(0, idx) + 1) % queue.length]
  if (!next || next === current) { el.hidden = true; return }
  el.textContent = 'Up next · ' + (next.artist ? next.artist + ' — ' : '') + next.name
  el.hidden = false
}
$('like').onclick = () => {
  if (current?.isTrack) {
    const added = toggleLikeTrack(current)
    announce(added ? 'Liked · ' + current.name : 'Removed from liked tracks')
  } else {
    if (favorites.has(current.url)) favorites.delete(current.url)
    else favorites.add(current.url)
    save('drift', [...favorites])
  }
  showStation()
  if ($('directory').open) {
    if (directoryView === 'archive') renderAudiusPanel()
    else filter()
  }
}
function playingState(state) {
  document.body.dataset.state = state
  wake()
  $('play').innerHTML = icon(active ? 'pause' : 'play')
  $('play').ariaLabel = $('play').title = active ? 'Pause' : 'Play'
  if (typeof updateFavicon === 'function') {
    updateFavicon(getComputedStyle(document.documentElement).getPropertyValue('--warm').trim(), state === 'playing')
  }
  syncMediaSession()
  announce(state === 'connecting' ? 'Connecting…' : state === 'error' ? 'Station unavailable · Try the next station' : '')
}
function dispose(player) {
  if (!player) return
  player.onplaying = player.onerror = player.onended = null
  player.pause()
  player.removeAttribute('src')
  player.load()
}
// Real Web Audio FFT visualizer + optional analog Lo-Fi Tape Warmth DSP chain.
let fftCtx = null, fftAnalyser = null, fftData = null, fftRaf = 0
let tapeLowShelf = null, tapeLowPass = null, fftGraphConnected = false
let tapeWarmthEnabled = read('tapeWarmth', false)
window.audioEnergy = 0

function applyTapeWarmthDSP() {
  if (!fftCtx || !tapeLowShelf || !tapeLowPass) return
  const now = fftCtx.currentTime
  tapeLowShelf.gain.setTargetAtTime(tapeWarmthEnabled ? 2.8 : 0, now, 0.08)
  tapeLowPass.frequency.setTargetAtTime(tapeWarmthEnabled ? 3800 : 20000, now, 0.08)
  tapeLowPass.Q.setTargetAtTime(tapeWarmthEnabled ? 0.65 : 0.707, now, 0.08)
}

function detachFFT() {
  cancelAnimationFrame(fftRaf)
  window.audioEnergy = 0
  window.fftBins = null
  document.body.classList.remove('fft-live')
  document.documentElement.style.setProperty('--energy', '0')
}
function attachFFT(player) {
  detachFFT()
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    fftCtx ??= new AudioCtx()
    if (fftCtx.state === 'suspended') fftCtx.resume().catch(() => {})
    if (!fftGraphConnected) {
      tapeLowShelf = fftCtx.createBiquadFilter()
      tapeLowShelf.type = 'lowshelf'
      tapeLowShelf.frequency.value = 180
      tapeLowPass = fftCtx.createBiquadFilter()
      tapeLowPass.type = 'lowpass'
      fftAnalyser = fftCtx.createAnalyser()
      fftAnalyser.fftSize = 128
      fftAnalyser.smoothingTimeConstant = 0.78
      fftData = new Uint8Array(fftAnalyser.frequencyBinCount)
      tapeLowShelf.connect(tapeLowPass)
      tapeLowPass.connect(fftAnalyser)
      fftAnalyser.connect(fftCtx.destination)
      fftGraphConnected = true
    }
    applyTapeWarmthDSP()
    const src = fftCtx.createMediaElementSource(player)
    src.connect(tapeLowShelf)
    document.body.classList.add('fft-live')
    const barEls = [...document.querySelectorAll('#bars i')]
    const bins = [2, 6, 12, 22, 34]
    const loop = () => {
      if (active !== player) { detachFFT(); return }
      fftAnalyser.getByteFrequencyData(fftData)
      let sum = 0
      for (let i = 0; i < barEls.length; i++) {
        const val = (fftData[bins[i]] || 0) / 255
        sum += val
        barEls[i].style.height = (3 + val * 13).toFixed(1) + 'px'
      }
      // Share 16 normalized spectrum bins with Horizon / Orbital / Aurora canvas visualizers.
      const outBins = []
      for (let j = 0; j < 16; j++) outBins.push((fftData[j * 2 + 1] || 0) / 255)
      window.fftBins = outBins
      const energy = Math.min(1, (sum / barEls.length) * 1.45)
      window.audioEnergy = energy
      document.documentElement.style.setProperty('--energy', energy.toFixed(3))
      fftRaf = requestAnimationFrame(loop)
    }
    loop()
  } catch {
    detachFFT()
  }
}

let pauseFadeTimer = 0
function stop(state = 'paused') {
  clearTimeout(timeout)
  clearTimeout(autoSkipTimer)
  clearInterval(transition)
  clearInterval(pauseFadeTimer)
  detachFFT()
  dispose(retiring)
  dispose(active)
  active = retiring = null
  playingState(state)
}

// Silky 480ms exponential fade-out when user clicks Pause or hits Space.
function stopSmooth() {
  clearTimeout(timeout)
  clearTimeout(autoSkipTimer)
  clearInterval(transition)
  clearInterval(pauseFadeTimer)
  if (!active) { playingState('paused'); return }
  const player = active
  const startVol = player.volume || 0
  if (muted || startVol < 0.02 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    stop('paused')
    return
  }
  const t0 = performance.now()
  const dur = 480
  pauseFadeTimer = setInterval(() => {
    if (active !== player) { clearInterval(pauseFadeTimer); return }
    const p = Math.min(1, (performance.now() - t0) / dur)
    player.volume = startVol * Math.cos(p * Math.PI / 2)
    if (p >= 1) {
      clearInterval(pauseFadeTimer)
      stop('paused')
    }
  }, 24)
}
function start(fromAutoSkip = false, retryMirrorIdx = 0) {
  clearTimeout(timeout)
  clearTimeout(autoSkipTimer)
  clearInterval(transition)
  clearInterval(pauseFadeTimer)
  if (!fromAutoSkip && retryMirrorIdx === 0) skipStreak = 0
  dispose(retiring)
  retiring = active
  const player = active = new Audio()
  player.preload = 'auto'
  // Enable CORS on Audius / Archive tracks (CORS: *) for real Web Audio FFT & smooth crossfades.
  if (current?.isTrack) player.crossOrigin = 'anonymous'
  const mirrors = current?.isTrack && Array.isArray(current.fallbackUrls) && current.fallbackUrls.length
    ? current.fallbackUrls
    : [current.url]
  const safeMirrorIdx = Math.max(0, Math.min(mirrors.length - 1, retryMirrorIdx))
  const srcUrl = mirrors[safeMirrorIdx]
  const prior = retiring?.volume || 0
  const outgoing = performance.now()
  let incoming
  const fade = () => {
    const now = performance.now()
    if (active !== player) return
    if (retiring) {
      const t = Math.min(1, (now - outgoing) / 1150)
      retiring.volume = prior * (1 - t)
      if (t >= 1) { dispose(retiring); retiring = null }
    }
    const t = incoming === undefined ? 0 : Math.max(0, Math.min(1, (now - incoming) / 700))
    player.volume = (level.value / 100) * Math.sin(t * Math.PI / 2) * currentSleepFade()
    if (!retiring && t === 1) clearInterval(transition)
  }
  player.volume = 0
  player.muted = muted
  player.onplaying = () => {
    if (active !== player) return
    clearTimeout(timeout)
    skipStreak = 0
    incoming ??= performance.now()
    playingState('playing')
    if (current?.isTrack) {
      if (current.id) playedTrackIds.add(current.id)
      if (current.artistId) playedArtistIds.add(current.artistId)
      if (current.archiveId) playedArchiveIds.add(current.archiveId)
      recordRecentTrack(current)
      attachFFT(player)
      if (typeof preloadNextTrack === 'function' && queue.length > 1) {
        const idx = queue.indexOf(current)
        preloadNextTrack(queue[(Math.max(0, idx) + 1) % queue.length])
      }
      updateUpNextUI()
      queueSimilarIfNeeded()
    } else {
      detachFFT()
    }
  }
  const failed = () => {
    if (active !== player) return
    if (current?.isTrack && safeMirrorIdx + 1 < mirrors.length) {
      announce('Switching mirror…')
      start(fromAutoSkip, safeMirrorIdx + 1)
      return
    }
    stop('error')
    if (autoSkipEnabled && queue.length > 1 && skipStreak < 4) {
      skipStreak++
      announce('Unavailable · Skipping…')
      autoSkipTimer = setTimeout(() => {
        const idx = queue.indexOf(current)
        const next = queue[(Math.max(0, idx) + 1) % queue.length]
        tune(next, true)
      }, 950)
    }
  }
  const ended = () => {
    if (active !== player) return
    if (current?.isTrack && queue.length > 1) {
      const prevArtist = current.artist
      const idx = queue.indexOf(current)
      const next = queue[(Math.max(0, idx) + 1) % queue.length]
      tune(next)
      if (next.artist && prevArtist && next.artist !== prevArtist) {
        announce('Next artist · ' + next.artist)
      }
    } else if (current?.isTrack) {
      stop('paused')
    } else {
      failed()
    }
  }
  player.ontimeupdate = () => {
    if (active !== player || !current?.isTrack) return
    const dur = Number.isFinite(player.duration) && player.duration > 0 ? player.duration : (current.length || 0)
    const cur = player.currentTime || 0
    const pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0
    if ($('trackSeek') && dur > 0) {
      $('trackSeek').value = String(pct)
      $('trackSeek').style.setProperty('--fill', pct.toFixed(1) + '%')
    }
    if ($('capsuleProgressFill')) $('capsuleProgressFill').style.width = pct.toFixed(2) + '%'
    if ($('trackPos') && typeof formatDuration === 'function') $('trackPos').textContent = formatDuration(cur)
    if ($('trackDur') && typeof formatDuration === 'function') $('trackDur').textContent = formatDuration(dur)
  }
  player.onerror = failed
  player.onended = ended
  playingState('connecting')
  timeout = setTimeout(failed, current?.source === 'archive' ? 9000 : (current?.isTrack ? 12000 : 16000))
  player.src = srcUrl
  player.play().catch(failed)
  transition = setInterval(fade, 32)
}

// Continuous Cross-Source Radio: Audius /related artists + matching Archive collections.
async function queueSimilarIfNeeded(forcePlay = false) {
  if (!current?.isTrack) return
  if (!forcePlay && !similarRadioEnabled) return
  if (similarInflight) return
  const idx = queue.indexOf(current)
  const remaining = idx >= 0 ? (queue.length - 1 - idx) : 0
  if (!forcePlay && remaining > 2) return
  similarInflight = true
  try {
    let more = []
    if (current.source === 'archive') {
      const simQuery = typeof buildArchiveSimilarQuery === 'function'
        ? buildArchiveSimilarQuery(current)
        : (current.genre || 'ambient chill')
      const audiusQuery = (current.subjects?.[0] || current.genre || 'ambient chill').replace(/^archive$/i, 'ambient chill')
      const [audList, arcList] = await Promise.all([
        typeof searchAudius === 'function' ? searchAudius(audiusQuery, 10).catch(() => []) : Promise.resolve([]),
        typeof searchVerifiedArchiveTracks === 'function' ? searchVerifiedArchiveTracks(simQuery, 10).catch(() => []) : Promise.resolve([])
      ])
      const freshAud = audList.filter(t => !playedTrackIds.has(t.id))
      const freshArc = arcList.filter(t => !playedTrackIds.has(t.id) && (!t.archiveId || !playedArchiveIds.has(t.archiveId)))
      const pickArc = freshArc.length ? freshArc : arcList.filter(t => !playedTrackIds.has(t.id))
      const maxLen = Math.max(freshAud.length, pickArc.length)
      for (let i = 0; i < maxLen; i++) {
        if (freshAud[i]) more.push(freshAud[i])
        if (pickArc[i]) more.push(pickArc[i])
      }
    } else if (typeof fetchRelatedRadioTracks === 'function') {
      more = await fetchRelatedRadioTracks(current, playedTrackIds, playedArtistIds)
    }
    if (!more.length) {
      if (forcePlay) announce('No related tracks found right now')
      return
    }
    const existing = new Set(queue.map(t => t.url))
    const fresh = more.filter(t => !existing.has(t.url))
    if (!fresh.length) return
    if (forcePlay) {
      queue = fresh
      tune(fresh[0])
      announce((current.source === 'archive' ? 'Similar radio · ' : 'Artist radio · ') + fresh[0].artist)
    } else {
      queue = [...queue, ...fresh]
      if (queue.length > 48) queue = queue.slice(queue.length - 48)
      updateUpNextUI()
    }
  } catch {
    if (forcePlay) announce('Unable to reach music radio')
  } finally {
    similarInflight = false
  }
}

if ($('similarAuto')) {
  $('similarAuto').checked = similarRadioEnabled
  $('similarAuto').onchange = () => {
    similarRadioEnabled = $('similarAuto').checked
    save('similarRadio', similarRadioEnabled)
    if (similarRadioEnabled) queueSimilarIfNeeded()
  }
}
if ($('moreLikeThis')) {
  $('moreLikeThis').onclick = () => {
    announce('Finding similar artists…')
    queueSimilarIfNeeded(true)
  }
}
function tune(station, fromAutoSkip = false) {
  const previous = current
  current = station
  try { localStorage.lastStation = current.url } catch {}
  if (typeof playTuningWhisper === 'function') playTuningWhisper()
  if (typeof triggerAtlasArc === 'function') triggerAtlasArc(previous, station)
  showTuningDial(previous, station)
  showStation()
  start(fromAutoSkip)
}
function step(delta) {
  const index = queue.indexOf(current)
  const safeIndex = index < 0 ? (delta > 0 ? -1 : 0) : index
  tune(queue[(safeIndex + delta + queue.length) % queue.length])
}
$('play').onclick = () => active ? stopSmooth() : start()
$('prev').onclick = () => step(-1)
$('next').onclick = () => step(1)
function updateVolume() {
  if (active) active.volume = (level.value / 100) * currentSleepFade()
  for (const audio of [active, retiring]) if (audio) audio.muted = muted
  level.style.setProperty('--fill', level.value + '%')
  $('percent').value = level.value + '%'
  $('mute').innerHTML = icon(muted || !+level.value ? 'silent' : 'sound')
  $('mute').title = $('mute').ariaLabel = muted ? 'Unmute radio' : 'Mute radio'
  save('volume', +level.value)
}
function volumePanel(show) {
  const panel = $('levels')
  clearTimeout(levelsCloseTimer)
  $('volume').ariaExpanded = String(show)
  document.body.classList.toggle('mixer-open', show)
  if (show) {
    panel.hidden = false
    panel.setAttribute('aria-hidden', 'false')
    requestAnimationFrame(() => { panel.dataset.open = 'true' })
  } else {
    panel.dataset.open = 'false'
    panel.setAttribute('aria-hidden', 'true')
    levelsCloseTimer = setTimeout(() => {
      if (panel.dataset.open !== 'true') panel.hidden = true
    }, 280)
  }
  wake()
}
level.oninput = () => { muted = false; updateVolume() }
$('mute').onclick = () => { muted = !muted; updateVolume() }
$('volume').onclick = () => volumePanel($('levels').dataset.open !== 'true')
$('player').onwheel = e => {
  if (!e.deltaY || e.ctrlKey) return
  e.preventDefault()
  level.value = +level.value - Math.sign(e.deltaY) * 3
  level.oninput()
  announce('Volume · ' + level.value + '%')
}
document.addEventListener('pointerdown', e => {
  if ($('levels').dataset.open === 'true' && !e.target.closest('#volume,#levels')) volumePanel(false)
})

// Editorial Station Directory: mood chips, live local time, inline hearts & Atlas view.
const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const terms = stations.map(s => normalize([s.name, s.city, s.country, s.tags].join(' ')))
const results = $('results')
let savedOnly = false, moodFilter = '', directoryView = 'list', filtered = [], offset

const moodKeywords = {
  lofi: ['lofi', 'lo-fi', 'chillhop', 'beats'],
  ambient: ['ambient', 'drone', 'space', 'sleep', 'meditation'],
  jazz: ['jazz', 'bossa', 'swing', 'smooth'],
  classical: ['classical', 'piano', 'orchestra', 'baroque', 'symphony'],
  chill: ['chill', 'downtempo', 'lounge', 'easy listening', 'relax'],
  night: ['night', 'midnight', 'nocturne', 'dark', 'late', 'deep']
}

function loadMore() {
  const now = Date.now()
  for (const station of filtered.slice(offset, offset + 60)) {
    const row = document.createElement('div')
    row.className = 'station-row'
    row.setAttribute('aria-current', String(current === station))

    const mainBtn = document.createElement('button')
    mainBtn.type = 'button'
    mainBtn.className = 'station-pick'
    const label = document.createElement('span')
    label.className = 'station-title'
    if (current === station) {
      const eq = document.createElement('span')
      eq.className = 'row-eq'
      eq.innerHTML = '<i></i><i></i><i></i>'
      label.append(eq)
    }
    label.append(document.createTextNode(station.name))
    const place = document.createElement('small')
    place.textContent = [station.city, station.country].filter(Boolean).join(', ')
    mainBtn.append(label, place)
    mainBtn.onclick = () => {
      queue = filtered.length > 1 ? filtered : stations
      $('directory').close()
      tune(station)
    }

    const meta = document.createElement('div')
    meta.className = 'row-meta'
    if (typeof solarPhase === 'function') {
      const phase = solarPhase(station.y, station.x, now)
      const timeTag = document.createElement('span')
      timeTag.className = 'row-time'
      timeTag.title = phase.label
      const dot = document.createElement('i')
      dot.style.background = phase.dot
      timeTag.append(dot, document.createTextNode(phase.clock))
      meta.append(timeTag)
    }

    const favBtn = document.createElement('button')
    favBtn.type = 'button'
    favBtn.className = 'row-like'
    const isFav = favorites.has(station.url)
    favBtn.ariaPressed = String(isFav)
    favBtn.ariaLabel = isFav ? 'Remove saved station' : 'Save station'
    favBtn.title = favBtn.ariaLabel
    favBtn.innerHTML = icon('heart')
    favBtn.onclick = e => {
      e.stopPropagation()
      if (favorites.has(station.url)) favorites.delete(station.url)
      else favorites.add(station.url)
      save('drift', [...favorites])
      const nowFav = favorites.has(station.url)
      favBtn.ariaPressed = String(nowFav)
      favBtn.ariaLabel = favBtn.title = nowFav ? 'Remove saved station' : 'Save station'
      if (current === station) showStation()
      if (savedOnly && !nowFav) filter(true)
    }

    row.append(mainBtn, meta, favBtn)
    results.append(row)
  }
  offset += 60
}

if ($('trackSeek')) {
  $('trackSeek').oninput = () => {
    if (!active || !current?.isTrack || !Number.isFinite(active.duration) || active.duration <= 0) return
    active.currentTime = (Number($('trackSeek').value) / 100) * active.duration
  }
}

function setDirectoryView(view) {
  directoryView = view
  $('viewList').ariaPressed = String(view === 'list')
  $('viewAtlas').ariaPressed = String(view === 'atlas')
  if ($('viewArchive')) $('viewArchive').ariaPressed = String(view === 'archive')
  if ($('viewSpotify')) $('viewSpotify').ariaPressed = String(view === 'spotify')
  const isRadio = view === 'list' || view === 'atlas'
  $('search').hidden = !isRadio
  $('moods').hidden = !isRadio
  document.querySelector('#directory .filters').hidden = !isRadio
  $('results').hidden = view !== 'list'
  $('atlasWrap').hidden = view !== 'atlas'
  if ($('archiveWrap')) $('archiveWrap').hidden = view !== 'archive'
  if ($('spotifyWrap')) $('spotifyWrap').hidden = view !== 'spotify'
  if (view === 'atlas' && typeof setupAtlas === 'function') {
    setupAtlas()
    requestAnimationFrame(() => drawAtlas(filtered))
  }
  if (view === 'archive') initArchiveTab()
  if (view === 'spotify') renderSpotifyList()
}
$('viewList').onclick = () => setDirectoryView('list')
$('viewAtlas').onclick = () => setDirectoryView('atlas')
if ($('viewArchive')) $('viewArchive').onclick = () => setDirectoryView('archive')
if ($('viewSpotify')) $('viewSpotify').onclick = () => setDirectoryView('spotify')

// ---------------------------------------------------------------------------
// Unified Music Engine: Audius (fast primary) + Internet Archive (secondary).
// ---------------------------------------------------------------------------
let archiveInitialized = false
let audiusSubTab = 'discover'
let musicSourceFilter = 'all'
let discoverAudiusTracks = []
let discoverArchiveTracks = []
let lastDiscoverTracks = []
let musicSearchSeq = 0
let audiusSearchLoading = false
let archiveSearchLoading = false
let archiveStatusText = ''
let artistViewOpen = false
let viewingArtist = null

function mergeDiscoverTracks() {
  if (typeof dedupeMergedTracks === 'function') {
    return dedupeMergedTracks(discoverAudiusTracks, discoverArchiveTracks)
  }
  return [...discoverAudiusTracks, ...discoverArchiveTracks]
}

function visibleDiscoverTracks() {
  if (musicSourceFilter === 'audius') return lastDiscoverTracks.filter(t => t.source === 'audius')
  if (musicSourceFilter === 'archive') return lastDiscoverTracks.filter(t => t.source === 'archive')
  return lastDiscoverTracks
}

function syncArchiveStatusEl() {
  const el = $('archiveStatus')
  if (!el) return
  el.textContent = archiveStatusText
  el.classList.toggle('loading', archiveSearchLoading)
}

function renderAudiusTrackRow(track, sourceList, host) {
  const row = document.createElement('div')
  row.className = 'audius-row'
  row.setAttribute('aria-current', String(current?.url === track.url))

  let art
  if (track.artSmall) {
    art = document.createElement('img')
    art.className = 'audius-art'
    art.alt = ''
    art.loading = 'lazy'
    art.onerror = () => {
      const ph = document.createElement('div')
      ph.className = 'audius-art empty'
      ph.setAttribute('aria-hidden', 'true')
      art.replaceWith(ph)
    }
    art.src = track.artSmall
  } else {
    art = document.createElement('div')
    art.className = 'audius-art empty'
    art.setAttribute('aria-hidden', 'true')
  }

  const info = document.createElement('div')
  info.className = 'audius-info'
  const titleBtn = document.createElement('button')
  titleBtn.type = 'button'
  titleBtn.className = 'audius-title'
  titleBtn.textContent = track.name
  titleBtn.onclick = () => {
    queue = sourceList.length ? sourceList : [track]
    closeSpotifyDock()
    $('directory').close()
    tune(track)
  }
  const subRow = document.createElement('div')
  subRow.className = 'audius-sub'
  if (track.artistId) {
    const artistBtn = document.createElement('button')
    artistBtn.type = 'button'
    artistBtn.className = 'audius-artist-btn'
    artistBtn.textContent = track.artist
    artistBtn.onclick = e => {
      e.stopPropagation()
      openArtistProfile({id: track.artistId, name: track.artist, handle: track.handle, artSmall: track.artSmall})
    }
    subRow.append(artistBtn)
  } else {
    const artistTxt = document.createElement('span')
    artistTxt.className = 'audius-artist-static'
    artistTxt.textContent = track.artist || 'Unknown'
    subRow.append(artistTxt)
  }
  const meta = document.createElement('span')
  meta.className = 'audius-meta'
  meta.textContent = [track.genre, track.length ? formatDuration(track.length) : ''].filter(Boolean).join(' · ')
  subRow.append(meta)
  if (track.source === 'audius' || track.source === 'archive' || track.source === 'local') {
    const badge = document.createElement('span')
    badge.className = 'src-badge ' + track.source
    badge.textContent = track.source === 'archive' ? 'Archive' : (track.source === 'local' ? 'Local' : 'Audius')
    subRow.append(badge)
  }
  info.append(titleBtn, subRow)

  const fav = document.createElement('button')
  fav.type = 'button'
  fav.className = 'row-like'
  const liked = likedTracks.some(t => t.id === track.id)
  fav.ariaPressed = String(liked)
  fav.ariaLabel = liked ? 'Unlike track' : 'Like track'
  fav.title = fav.ariaLabel
  fav.innerHTML = icon('heart')
  fav.onclick = e => {
    e.stopPropagation()
    const nowLiked = toggleLikeTrack(track)
    fav.ariaPressed = String(nowLiked)
    fav.ariaLabel = fav.title = nowLiked ? 'Unlike track' : 'Like track'
    if (current?.id === track.id) showStation()
    if (audiusSubTab === 'liked') renderAudiusPanel()
  }

  row.append(art, info, fav)
  host.append(row)
}

function renderAudiusPanel(preserveScroll = false) {
  const host = $('archiveResults')
  const artistView = $('artistView')
  if (!host) return
  const prevScroll = preserveScroll ? host.scrollTop : 0
  artistViewOpen = false
  if (artistView) artistView.hidden = true
  host.hidden = false
  const isDiscover = audiusSubTab === 'discover'
  if ($('archiveForm')) $('archiveForm').hidden = !isDiscover
  if ($('archivePresets')) $('archivePresets').hidden = !isDiscover
  if ($('sourceFilterRow')) $('sourceFilterRow').hidden = !isDiscover
  for (const tab of document.querySelectorAll('[data-atab]')) {
    tab.ariaPressed = String(tab.dataset.atab === audiusSubTab)
  }
  for (const btn of document.querySelectorAll('[data-src]')) {
    btn.ariaPressed = String(btn.dataset.src === musicSourceFilter)
  }
  syncArchiveStatusEl()
  host.replaceChildren()

  if (audiusSubTab === 'discover') {
    const shown = visibleDiscoverTracks()
    if (!shown.length) {
      const empty = document.createElement('div')
      empty.className = 'empty-msg'
      if (musicSourceFilter === 'archive' && archiveSearchLoading) {
        empty.textContent = 'Checking Internet Archive…'
      } else if (musicSourceFilter === 'audius' && audiusSearchLoading) {
        empty.textContent = 'Searching Audius…'
      } else if (!audiusSearchLoading && archiveSearchLoading) {
        empty.textContent = 'Checking Internet Archive…'
      } else if (audiusSearchLoading) {
        empty.textContent = 'Searching Audius…'
      } else if (musicSourceFilter === 'archive' && lastDiscoverTracks.length) {
        empty.textContent = 'No Internet Archive tracks matched this search.'
      } else if (musicSourceFilter === 'audius' && lastDiscoverTracks.length) {
        empty.textContent = 'No Audius tracks matched this search.'
      } else {
        empty.textContent = 'Pick a mood above or search Audius + Internet Archive.'
      }
      host.append(empty)
      return
    }
    shown.forEach(t => renderAudiusTrackRow(t, shown, host))
    if (preserveScroll) host.scrollTop = prevScroll
  } else if (audiusSubTab === 'liked') {
    if (!likedTracks.length) {
      const empty = document.createElement('div')
      empty.className = 'empty-msg'
      empty.textContent = 'Tap the heart on any song to save it here.'
      host.append(empty)
      return
    }
    likedTracks.forEach(t => renderAudiusTrackRow(t, likedTracks, host))
  } else if (audiusSubTab === 'recent') {
    if (!recentTracks.length) {
      const empty = document.createElement('div')
      empty.className = 'empty-msg'
      empty.textContent = 'Tracks you play appear here automatically.'
      host.append(empty)
      return
    }
    recentTracks.forEach(t => renderAudiusTrackRow(t, recentTracks, host))
  } else if (audiusSubTab === 'artists') {
    if (!followedArtists.length) {
      const empty = document.createElement('div')
      empty.className = 'empty-msg'
      empty.textContent = 'Click any Audius artist name to peek their tracks and follow them.'
      host.append(empty)
      return
    }
    for (const artist of followedArtists) {
      const row = document.createElement('div')
      row.className = 'audius-row'
      let img
      if (artist.artSmall) {
        img = document.createElement('img')
        img.className = 'audius-art round'
        img.alt = ''
        img.onerror = () => {
          const ph = document.createElement('div')
          ph.className = 'audius-art round empty'
          ph.setAttribute('aria-hidden', 'true')
          img.replaceWith(ph)
        }
        img.src = artist.artSmall
      } else {
        img = document.createElement('div')
        img.className = 'audius-art round empty'
        img.setAttribute('aria-hidden', 'true')
      }
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'audius-title artist-row-btn'
      btn.textContent = artist.name
      btn.onclick = () => openArtistProfile(artist)
      const radioBtn = document.createElement('button')
      radioBtn.type = 'button'
      radioBtn.className = 'pill-action-xs'
      radioBtn.textContent = 'Radio'
      radioBtn.onclick = async e => {
        e.stopPropagation()
        const tracks = await fetchArtistTracks(artist.id, 10).catch(() => [])
        if (!tracks.length) { announce('No tracks found'); return }
        queue = tracks
        closeSpotifyDock()
        $('directory').close()
        tune(tracks[0])
        announce('Artist radio · ' + artist.name)
      }
      row.append(img, btn, radioBtn)
      host.append(row)
    }
  }
}

async function openArtistProfile(artist) {
  if (!artist?.id) return
  viewingArtist = artist
  artistViewOpen = true
  if ($('archiveResults')) $('archiveResults').hidden = true
  if ($('archiveForm')) $('archiveForm').hidden = true
  if ($('archivePresets')) $('archivePresets').hidden = true
  if ($('sourceFilterRow')) $('sourceFilterRow').hidden = true
  const view = $('artistView')
  if (!view) return
  view.hidden = false
  $('artistTitle').textContent = artist.name || 'Artist'
  $('artistHandle').textContent = artist.handle ? '@' + artist.handle : ''
  const av = $('artistAvatar')
  if (av) {
    if (artist.artSmall) {
      av.onerror = () => { av.hidden = true; av.removeAttribute('src') }
      av.src = artist.artSmall
      av.hidden = false
    } else {
      av.hidden = true
      av.removeAttribute('src')
    }
  }
  const syncFollow = () => {
    const f = followedArtists.some(a => a.id === artist.id)
    $('artistFollow').ariaPressed = String(f)
    $('artistFollow').textContent = f ? 'Following' : 'Follow'
  }
  syncFollow()
  $('artistFollow').onclick = () => {
    const f = followedArtists.some(a => a.id === artist.id)
    if (f) followedArtists = followedArtists.filter(a => a.id !== artist.id)
    else followedArtists = [artist, ...followedArtists].slice(0, 60)
    save('followedArtists', followedArtists)
    syncFollow()
  }

  const tracksHost = $('artistTracks')
  const relHost = $('artistRelated')
  tracksHost.textContent = 'Loading tracks…'
  relHost.replaceChildren()
  try {
    const [topTracks, related] = await Promise.all([
      fetchArtistTracks(artist.id, 12),
      fetchRelatedArtists(artist.id, 10)
    ])
    tracksHost.replaceChildren()
    if (!topTracks.length) tracksHost.textContent = 'No tracks available.'
    else topTracks.forEach(t => renderAudiusTrackRow(t, topTracks, tracksHost))
    $('artistRadioBtn').onclick = async () => {
      if (!topTracks.length) return
      queue = topTracks
      closeSpotifyDock()
      $('directory').close()
      tune(topTracks[0])
      announce('Artist radio · ' + artist.name)
    }
    if (!related.length) {
      const none = document.createElement('span')
      none.className = 'muted-sm'
      none.textContent = 'No related artists listed.'
      relHost.append(none)
    } else {
      for (const r of related) {
        const chip = document.createElement('button')
        chip.type = 'button'
        chip.textContent = r.name
        chip.onclick = () => openArtistProfile(r)
        relHost.append(chip)
      }
    }
  } catch {
    tracksHost.textContent = 'Could not load artist profile.'
  }
}

function runArchiveSearch(query) {
  const host = $('archiveResults')
  if (!host) return
  const q = String(query || '').trim()
  if (!q) return
  const seq = ++musicSearchSeq
  audiusSubTab = 'discover'
  discoverAudiusTracks = []
  discoverArchiveTracks = []
  lastDiscoverTracks = []
  audiusSearchLoading = typeof searchAudius === 'function'
  archiveSearchLoading = typeof searchVerifiedArchiveTracks === 'function'
  archiveStatusText = archiveSearchLoading ? 'Checking Archive…' : ''
  if ($('archiveQuery')) $('archiveQuery').value = q
  renderAudiusPanel()

  let audiusFailed = false
  let archiveFailed = false
  const showTotalFailure = () => {
    if (audiusSearchLoading || archiveSearchLoading || lastDiscoverTracks.length) return
    if (audiusSubTab !== 'discover' || artistViewOpen) return
    if (!audiusFailed && !archiveFailed) return
    host.replaceChildren()
    const err = document.createElement('div')
    err.className = 'empty-msg'
    err.textContent = 'Unable to reach Audius or Internet Archive right now.'
    host.append(err)
  }

  // Primary fast source: render Audius immediately (~0.5 s).
  if (typeof searchAudius === 'function') {
    searchAudius(q, 16)
      .then(tracks => {
        if (seq !== musicSearchSeq) return
        audiusSearchLoading = false
        discoverAudiusTracks = tracks
        lastDiscoverTracks = mergeDiscoverTracks()
        if (audiusSubTab === 'discover' && !artistViewOpen) renderAudiusPanel()
      })
      .catch(() => {
        if (seq !== musicSearchSeq) return
        audiusSearchLoading = false
        audiusFailed = true
        showTotalFailure()
        if (audiusSubTab === 'discover' && !artistViewOpen && lastDiscoverTracks.length) renderAudiusPanel(true)
      })
  }

  // Secondary catalog: pre-verified Internet Archive tracks append quietly in background.
  if (typeof searchVerifiedArchiveTracks === 'function') {
    searchVerifiedArchiveTracks(q, 12)
      .then(arcTracks => {
        if (seq !== musicSearchSeq) return
        archiveSearchLoading = false
        const beforeCount = lastDiscoverTracks.length
        discoverArchiveTracks = arcTracks
        lastDiscoverTracks = mergeDiscoverTracks()
        const added = Math.max(0, lastDiscoverTracks.length - beforeCount)
        archiveStatusText = added
          ? '+' + added + ' from Archive'
          : (arcTracks.length ? 'Archive matched' : 'No Archive matches')
        syncArchiveStatusEl()
        if (audiusSubTab === 'discover' && !artistViewOpen) renderAudiusPanel(true)
      })
      .catch(() => {
        if (seq !== musicSearchSeq) return
        archiveSearchLoading = false
        archiveFailed = true
        archiveStatusText = 'Archive unavailable'
        syncArchiveStatusEl()
        showTotalFailure()
        if (audiusSubTab === 'discover' && !artistViewOpen && musicSourceFilter === 'archive') renderAudiusPanel()
      })
  }
}

function initArchiveTab() {
  if (archiveInitialized || typeof AUDIUS_PRESETS === 'undefined') {
    renderAudiusPanel()
    return
  }
  archiveInitialized = true
  const presets = $('archivePresets')
  if (presets) {
    presets.replaceChildren()
    for (const p of AUDIUS_PRESETS) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = p.label
      btn.onclick = () => runArchiveSearch(p.query)
      presets.append(btn)
    }
  }
  for (const tab of document.querySelectorAll('[data-atab]')) {
    tab.onclick = () => {
      audiusSubTab = tab.dataset.atab
      renderAudiusPanel()
    }
  }
  for (const btn of document.querySelectorAll('[data-src]')) {
    btn.onclick = () => {
      musicSourceFilter = btn.dataset.src || 'all'
      renderAudiusPanel()
    }
  }
  if ($('artistBack')) {
    $('artistBack').onclick = () => renderAudiusPanel()
  }
  if ($('archiveForm')) {
    $('archiveForm').onsubmit = e => {
      e.preventDefault()
      runArchiveSearch($('archiveQuery').value)
    }
  }
  runArchiveSearch(AUDIUS_PRESETS[0].query)
}

// "Drift to Night" — teleport to a city currently in night or golden hour.
function driftToNight() {
  if (typeof solarPhase !== 'function') return
  const now = Date.now()
  const candidates = stations.filter(s => {
    const p = solarPhase(s.y, s.x, now).id
    return p === 'night' || p === 'golden' || p === 'twilight'
  })
  const pool = candidates.length ? candidates : stations
  const pick = pool[Math.floor(Math.random() * pool.length)]
  const phase = solarPhase(pick.y, pick.x, now)
  if ($('directory').open) $('directory').close()
  queue = pool
  tune(pick)
  announce('Drifted to ' + pick.city + ' · ' + phase.clock + ' · ' + phase.label)
}
if ($('driftBtn')) $('driftBtn').onclick = driftToNight

// Curated Escape Presets (pair scene + 3-channel mix + Audius soundtrack + quote mood).
const ESCAPES = {
  study: {
    art: 'library',
    mix: {fire:30, rain:36, wind:14},
    mood: 'lofi',
    audiusQuery: 'ambient piano study',
    quoteMood: 'motivational',
    label: 'Rainy Study'
  },
  tokyo: {
    art: 'konbini',
    mix: {rain:42, street:24, vinyl:18},
    mood: 'lofi',
    audiusQuery: 'lofi beats japan',
    quoteMood: 'inspirational',
    label: 'Midnight Tokyo'
  },
  train: {
    art: 'train',
    mix: {rail:34, rain:22, rumble:26},
    mood: 'ambient',
    audiusQuery: 'downtempo ambient night',
    quoteMood: 'moving-on',
    label: 'Last Train Home'
  },
  cafe: {
    art: 'cornercafe',
    mix: {rain:30, cafe:28, vinyl:16},
    mood: 'jazz',
    audiusQuery: 'smooth jazz cafe',
    quoteMood: 'aspirational',
    label: 'Corner Café'
  }
}
for (const btn of document.querySelectorAll('[data-escape]')) {
  btn.onclick = async () => {
    const preset = ESCAPES[btn.dataset.escape]
    if (!preset) return
    $('gallery').close()
    const targetArt = typeof illustrations !== 'undefined' && illustrations.find(a => a.id === preset.art)
    if (targetArt && typeof displayArt === 'function') displayArt(targetArt)
    setTimeout(() => {
      if (typeof applyAmbientMix === 'function') applyAmbientMix(preset.mix)
    }, 180)
    if (preset.quoteMood && quoteMoodBridge) quoteMoodBridge(preset.quoteMood)
    announce(preset.label)
    // Prefer crisp Audius tracks matching the escape; fall back to live radio if unavailable.
    if (typeof searchAudius === 'function' && preset.audiusQuery) {
      try {
        const tracks = await searchAudius(preset.audiusQuery, 12)
        if (tracks.length) {
          queue = tracks
          closeSpotifyDock()
          tune(tracks[0])
          return
        }
      } catch {}
    }
    const keywords = moodKeywords[preset.mood] || []
    const matched = stations.filter((s, i) => keywords.some(k => terms[i].includes(k)))
    if (matched.length) {
      queue = matched
      tune(matched[Math.floor(Math.random() * matched.length)])
    }
  }
}

// Spotify playlist integration (zero-auth official embeds, saved locally).
let spotifyList = read('spotifyPlaylists', [])
if (!Array.isArray(spotifyList)) spotifyList = []

function saveSpotifyList() {
  save('spotifyPlaylists', spotifyList)
}

function openSpotifyDock(item) {
  const dock = $('spotifyDock')
  const host = $('spotifyFrameHost')
  if (!dock || !host || !item) return
  // Pause live radio so both audio sources don't clash.
  if (active) stop('paused')
  dock.hidden = false
  dock.classList.remove('minimized')
  $('dockMin').textContent = '−'
  $('dockTitle').textContent = item.label || ('Spotify ' + item.type)
  $('dockOpen').href = item.openUrl
  host.replaceChildren()
  const frame = document.createElement('iframe')
  frame.src = item.embedUrl
  frame.width = '100%'
  frame.height = item.type === 'track' ? '152' : '352'
  frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
  frame.loading = 'lazy'
  frame.title = item.label || 'Spotify player'
  frame.style.border = '0'
  frame.style.borderRadius = '14px'
  host.append(frame)
  announce('Loaded ' + (item.label || 'Spotify ' + item.type))
}

function closeSpotifyDock() {
  const dock = $('spotifyDock')
  const host = $('spotifyFrameHost')
  if (host) host.replaceChildren()
  if (dock) dock.hidden = true
}
if ($('dockClose')) $('dockClose').onclick = closeSpotifyDock
if ($('dockMin')) {
  $('dockMin').onclick = () => {
    const dock = $('spotifyDock')
    const min = dock.classList.toggle('minimized')
    $('dockMin').textContent = min ? '+' : '−'
  }
}

function renderSpotifyList() {
  const host = $('spotifyList')
  if (!host) return
  host.replaceChildren()
  if (!spotifyList.length) {
    const empty = document.createElement('div')
    empty.className = 'empty-msg'
    empty.textContent = 'Paste any Spotify playlist, album, or track link above to save it here.'
    host.append(empty)
    return
  }
  for (const item of spotifyList) {
    const row = document.createElement('div')
    row.className = 'station-row spotify-row'
    const pick = document.createElement('button')
    pick.type = 'button'
    pick.className = 'station-pick'
    const title = document.createElement('span')
    title.className = 'station-title'
    title.textContent = item.label || ('Spotify ' + item.type)
    const sub = document.createElement('small')
    sub.textContent = item.type.toUpperCase() + ' · ' + item.id
    pick.append(title, sub)
    pick.onclick = () => {
      $('directory').close()
      openSpotifyDock(item)
    }
    const del = document.createElement('button')
    del.type = 'button'
    del.className = 'row-like'
    del.ariaLabel = 'Remove playlist'
    del.title = 'Remove playlist'
    del.textContent = '×'
    del.onclick = e => {
      e.stopPropagation()
      spotifyList = spotifyList.filter(x => x.id !== item.id || x.type !== item.type)
      saveSpotifyList()
      renderSpotifyList()
    }
    row.append(pick, del)
    host.append(row)
  }
}

if ($('spotifyForm')) {
  $('spotifyForm').onsubmit = e => {
    e.preventDefault()
    const err = $('spotifyError')
    const parsed = typeof parseSpotifyUrl === 'function' ? parseSpotifyUrl($('spotifyUrl').value) : null
    if (!parsed) {
      err.textContent = 'Please paste a valid open.spotify.com playlist, album, or track link.'
      err.hidden = false
      return
    }
    err.hidden = true
    const customLabel = $('spotifyName').value.trim()
    const item = {
      ...parsed,
      label: customLabel || ('Spotify ' + parsed.type.charAt(0).toUpperCase() + parsed.type.slice(1))
    }
    spotifyList = [item, ...spotifyList.filter(x => x.id !== item.id || x.type !== item.type)].slice(0, 20)
    saveSpotifyList()
    $('spotifyUrl').value = ''
    $('spotifyName').value = ''
    renderSpotifyList()
    $('directory').close()
    openSpotifyDock(item)
  }
}

function filter(saved = savedOnly) {
  savedOnly = saved
  $('saved').ariaPressed = String(saved)
  $('all').ariaPressed = String(!saved)
  const words = normalize($('search').value.trim()).split(/\s+/).filter(Boolean)
  const moodTerms = moodFilter ? moodKeywords[moodFilter] : null
  filtered = stations.filter((s, i) => {
    if (saved && !favorites.has(s.url)) return false
    if (moodTerms && !moodTerms.some(k => terms[i].includes(k))) return false
    return words.every(word => terms[i].includes(word))
  })
  $('count').textContent = filtered.length.toLocaleString()
  offset = 0
  results.replaceChildren()
  results.scrollTop = 0
  if (!filtered.length) {
    const empty = document.createElement('div')
    empty.className = 'empty-msg'
    empty.textContent = saved && !favorites.size ? 'Use the heart on the player or a row to save a station.' : 'No matching stations'
    results.append(empty)
  }
  loadMore()
  if (directoryView === 'atlas' && $('directory').open && typeof drawAtlas === 'function') {
    drawAtlas(filtered)
  }
}
for (const chip of document.querySelectorAll('[data-mood]')) {
  chip.onclick = () => {
    moodFilter = chip.dataset.mood
    for (const c of document.querySelectorAll('[data-mood]')) c.ariaPressed = String(c === chip)
    filter()
  }
}
$('search').oninput = () => filter()
$('all').onclick = () => filter(false)
$('saved').onclick = () => filter(true)
results.onscroll = () => { if (results.scrollHeight - results.scrollTop - results.clientHeight < 100) loadMore() }
$('explore').onclick = $('station').onclick = () => {
  volumePanel(false)
  $('search').value = ''
  setDirectoryView('list')
  filter(false)
  $('directory').showModal()
  $('search').focus()
}
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') {
    if (typeof breathActive !== 'undefined' && breathActive && typeof stopBreathwork === 'function') stopBreathwork()
    else if ($('levels').dataset.open === 'true') { volumePanel(false); $('volume').focus() }
    else setStillness(false)
    return
  }
  if (e.target.matches('input')) return
  if (e.code === 'Space' && !e.target.matches('button')) { e.preventDefault(); $('play').click() }
  if (e.key === 'ArrowRight') step(1)
  if (e.key === 'ArrowLeft') step(-1)
  if (e.key.toLowerCase() === 's') $('still').click()
  if (e.key.toLowerCase() === 'f') $('focus').click()
  if (e.key === 'M' && e.shiftKey) {
    if (typeof toggleAllAmbience === 'function') toggleAllAmbience()
    return
  }
  if (e.key.toLowerCase() === 'm') toggleFullscreen()
  if (e.key === '?') { e.preventDefault(); openShortcuts() }
  if (e.key.toLowerCase() === 'v') {
    const order = ['horizon', 'orbital', 'aurora', 'off']
    const cur = window.vizMode || read('vizMode', 'horizon')
    setVizMode(order[(order.indexOf(cur) + 1) % order.length])
  }
  if (e.key === '/') { e.preventDefault(); $('explore').click() }
})

// Fullscreen Wall Mode ('M' or header expand button).
async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen()
      announce('Fullscreen wall mode · Press Esc or M to exit')
    } else {
      await document.exitFullscreen()
    }
  } catch {
    announce('Fullscreen unavailable in this window')
  }
}
function syncFullscreenUI() {
  const btn = $('fullscreenBtn')
  if (!btn) return
  const fs = !!document.fullscreenElement
  btn.ariaPressed = String(fs)
  btn.innerHTML = icon(fs ? 'compress' : 'expand')
  btn.title = btn.ariaLabel = fs ? 'Exit fullscreen (M)' : 'Fullscreen (M)'
  document.body.classList.toggle('is-fullscreen', fs)
}
if ($('fullscreenBtn')) $('fullscreenBtn').onclick = toggleFullscreen
document.addEventListener('fullscreenchange', syncFullscreenUI)
syncFullscreenUI()

// Minimal Keyboard Shortcuts Cheatsheet ('?').
function openShortcuts() {
  const dlg = $('shortcutsDialog')
  if (!dlg) return
  volumePanel(false)
  if (!dlg.open) dlg.showModal()
}

// Ambient visualizer mode switcher ('horizon' | 'orbital' | 'aurora' | 'off').
function setVizMode(mode) {
  window.vizMode = mode
  save('vizMode', mode)
  for (const btn of document.querySelectorAll('[data-viz]')) {
    btn.ariaPressed = String(btn.dataset.viz === mode)
  }
  if (typeof playTactileClick === 'function') playTactileClick()
  announce('Visualizer · ' + mode.charAt(0).toUpperCase() + mode.slice(1))
}
for (const btn of document.querySelectorAll('[data-viz]')) {
  btn.onclick = () => setVizMode(btn.dataset.viz)
}
for (const btn of document.querySelectorAll('[data-viz]')) {
  btn.ariaPressed = String(btn.dataset.viz === read('vizMode', 'horizon'))
}

// Local Audio Drag-and-Drop / File Picker (zero upload, 0ms instant FFT playback!).
let localBlobUrls = []
function loadLocalAudioFiles(fileList) {
  const files = [...(fileList || [])].filter(f => /\.(mp3|wav|flac|m4a|ogg|aac|opus)$/i.test(f.name) || f.type.startsWith('audio/'))
  if (!files.length) {
    announce('No supported audio files found')
    return
  }
  const tracks = files.map((file, i) => {
    const url = URL.createObjectURL(file)
    localBlobUrls.push(url)
    const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim()
    return {
      id: 'local_' + Date.now() + '_' + i,
      name: cleanName || file.name,
      artist: 'Local File',
      album: 'Imported Audio',
      city: 'Local',
      country: 'Device',
      x: 0,
      y: 0,
      url,
      length: 0,
      isTrack: true,
      source: 'local'
    }
  })
  queue = tracks
  closeSpotifyDock()
  if ($('directory').open) $('directory').close()
  tune(tracks[0])
  announce('Loaded ' + tracks.length + ' local ' + (tracks.length === 1 ? 'track' : 'tracks'))
}
if ($('localBtn')) $('localBtn').onclick = () => $('localFileInput')?.click()
if ($('localFileInput')) {
  $('localFileInput').onchange = e => {
    loadLocalAudioFiles(e.target.files)
    e.target.value = ''
  }
}
let dragDepth = 0
document.addEventListener('dragenter', e => {
  if (!e.dataTransfer?.types?.includes('Files')) return
  dragDepth++
  if ($('dropOverlay')) $('dropOverlay').hidden = false
})
document.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0 && $('dropOverlay')) $('dropOverlay').hidden = true
})
document.addEventListener('dragover', e => {
  if (e.dataTransfer?.types?.includes('Files')) e.preventDefault()
})
document.addEventListener('drop', e => {
  if (!e.dataTransfer?.files?.length) return
  e.preventDefault()
  dragDepth = 0
  if ($('dropOverlay')) $('dropOverlay').hidden = true
  loadLocalAudioFiles(e.dataTransfer.files)
})

if (typeof setupCommandPalette === 'function') setupCommandPalette()
if ('serviceWorker' in navigator && location.hostname === '127.0.0.1') {
  navigator.serviceWorker.register('sw.js').catch(() => {})
}

showStation()
updateVolume()
setupFocus()
applySkyGrade()
setStillness(read('stillness', false))
setInterval(() => {
  if (gradeMode === 'sync') applySkyGrade()
}, 60000)

// Live weather overlay switcher ('auto' | 'clear' | 'rain' | 'fog' | 'snow').
function syncWeatherButtons() {
  const mode = typeof weatherMode !== 'undefined' ? weatherMode : read('weatherMode', 'auto')
  for (const btn of document.querySelectorAll('[data-weather]')) {
    btn.ariaPressed = String(btn.dataset.weather === mode)
  }
}
for (const btn of document.querySelectorAll('[data-weather]')) {
  btn.onclick = () => {
    weatherMode = btn.dataset.weather
    save('weatherMode', weatherMode)
    syncWeatherButtons()
    if (typeof playTactileClick === 'function') playTactileClick()
    announce('Weather · ' + btn.textContent)
  }
}
syncWeatherButtons()

if ($('shortcutsHint')) $('shortcutsHint').onclick = openShortcuts
if ($('ambienceToggleAll')) {
  $('ambienceToggleAll').onclick = () => typeof toggleAllAmbience === 'function' && toggleAllAmbience()
}
if ($('tapeWarmth')) {
  $('tapeWarmth').checked = tapeWarmthEnabled
  $('tapeWarmth').onchange = () => {
    tapeWarmthEnabled = $('tapeWarmth').checked
    save('tapeWarmth', tapeWarmthEnabled)
    applyTapeWarmthDSP()
    if (typeof playTactileClick === 'function') playTactileClick()
    announce(tapeWarmthEnabled ? 'Tape warmth · On' : 'Tape warmth · Off')
  }
}

// Shareable Vibe Links & Custom Saved Rooms ("My Rooms").
function currentVibeSnapshot() {
  const qs = read('quoteState', {})
  return {
    scene: (typeof pending !== 'undefined' && pending?.id) || (typeof visibleArt !== 'undefined' && visibleArt?.id) || read('illustration', 'ramen'),
    weather: typeof weatherMode !== 'undefined' ? weatherMode : read('weatherMode', 'auto'),
    viz: window.vizMode || read('vizMode', 'horizon'),
    grade: gradeMode || 'scene',
    quoteMood: qs.mood || 'all',
    tapeWarmth: !!tapeWarmthEnabled,
    mix: typeof getCurrentMixSnapshot === 'function' ? getCurrentMixSnapshot() : {}
  }
}

function applyVibeState(state, label, autoPlayMix = true) {
  if (!state || typeof state !== 'object') return
  if (state.scene && typeof illustrations !== 'undefined') {
    const art = illustrations.find(a => a.id === state.scene)
    if (art && typeof displayArt === 'function') displayArt(art)
  }
  if (state.weather) {
    weatherMode = state.weather
    save('weatherMode', weatherMode)
    syncWeatherButtons()
  }
  if (state.viz && typeof setVizMode === 'function') {
    window.vizMode = state.viz
    save('vizMode', state.viz)
    for (const btn of document.querySelectorAll('[data-viz]')) {
      btn.ariaPressed = String(btn.dataset.viz === state.viz)
    }
  }
  if (state.grade) {
    gradeMode = state.grade
    save('gradeMode', gradeMode)
    applySkyGrade()
  }
  if (typeof state.tapeWarmth === 'boolean') {
    tapeWarmthEnabled = state.tapeWarmth
    save('tapeWarmth', tapeWarmthEnabled)
    if ($('tapeWarmth')) $('tapeWarmth').checked = tapeWarmthEnabled
    applyTapeWarmthDSP()
  }
  if (state.quoteMood && typeof quoteMoodBridge === 'function') {
    quoteMoodBridge(state.quoteMood)
  }
  if (state.mix && Object.keys(state.mix).length) {
    if (autoPlayMix && typeof applyAmbientMix === 'function') {
      setTimeout(() => applyAmbientMix(state.mix), 180)
    } else if (typeof channelState === 'object') {
      for (const [k, v] of Object.entries(state.mix)) channelState[k] = v
      save('ambientMix', channelState)
      if (typeof syncSoundscapeUI === 'function') syncSoundscapeUI()
    }
  }
  if (label) announce(label)
}

async function copyVibeLink() {
  if (typeof encodeVibeHash !== 'function') return
  const hash = encodeVibeHash(currentVibeSnapshot())
  const url = location.origin + location.pathname + hash
  try {
    await navigator.clipboard.writeText(url)
    announce('Copied vibe link')
  } catch {
    announce('Link ready: ' + hash)
  }
}
if ($('copyVibeBtn')) $('copyVibeBtn').onclick = copyVibeLink

let customRooms = read('customRooms', [])
if (!Array.isArray(customRooms)) customRooms = []
function renderCustomRooms() {
  const list = $('myRoomsList')
  if (!list) return
  list.replaceChildren()
  list.hidden = !customRooms.length
  for (const room of customRooms) {
    const chip = document.createElement('div')
    chip.className = 'room-chip'
    const playBtn = document.createElement('button')
    playBtn.type = 'button'
    playBtn.className = 'room-chip-play'
    playBtn.textContent = room.name
    playBtn.title = [room.scene, room.weather, room.viz].filter(Boolean).join(' · ')
    playBtn.onclick = () => {
      $('gallery').close()
      applyVibeState(room, 'Room · ' + room.name, true)
    }
    const delBtn = document.createElement('button')
    delBtn.type = 'button'
    delBtn.className = 'room-chip-del'
    delBtn.ariaLabel = 'Remove room ' + room.name
    delBtn.textContent = '×'
    delBtn.onclick = () => {
      customRooms = customRooms.filter(r => r.id !== room.id)
      save('customRooms', customRooms)
      renderCustomRooms()
    }
    chip.append(playBtn, delBtn)
    list.append(chip)
  }
}
if ($('saveRoomForm')) {
  $('saveRoomForm').onsubmit = e => {
    e.preventDefault()
    const rawName = $('roomNameInput').value
    const name = typeof sanitizeRoomName === 'function' ? sanitizeRoomName(rawName) : rawName.trim().slice(0, 32)
    if (!name) return
    const snap = currentVibeSnapshot()
    const room = {id: 'rm_' + Date.now().toString(36), name, ...snap}
    customRooms = [room, ...customRooms.filter(r => r.name.toLowerCase() !== name.toLowerCase())].slice(0, 12)
    save('customRooms', customRooms)
    $('roomNameInput').value = ''
    renderCustomRooms()
    announce('Saved room · ' + name)
  }
}
renderCustomRooms()

// Hydrate vibe link hash safely on startup (never auto-plays audio before user gesture).
if (location.hash && typeof decodeVibeHash === 'function') {
  const incomingVibe = decodeVibeHash(location.hash)
  if (incomingVibe) {
    setTimeout(() => applyVibeState(incomingVibe, 'Loaded shared vibe', false), 60)
  }
}

// Opt-in tactile switch click setting.
if ($('tactileClick')) {
  $('tactileClick').checked = read('tactileClick', false)
  $('tactileClick').onchange = () => {
    save('tactileClick', $('tactileClick').checked)
    if ($('tactileClick').checked && typeof playTactileClick === 'function') playTactileClick()
  }
}

// Physical "Liquid Glass" pointer-reactive specular rim highlight.
for (const sel of ['#player', '#levels']) {
  const el = document.querySelector(sel)
  if (!el) continue
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%')
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%')
  }, {passive:true})
}

// ---------------------------------------------------------------------------
// Corner Whisper — 160 curated quotes, Shuffle-Bag + LRU, Save/Copy & Scene Sync.
// ---------------------------------------------------------------------------
function setupCornerWhisper() {
  const host = $('quoteWhisper')
  if (!host || typeof drawNextQuote !== 'function') return
  let customQuotes = read('customQuotes', [])
  if (!Array.isArray(customQuotes)) customQuotes = []
  let savedQuoteIds = read('savedQuoteIds', [])
  if (!Array.isArray(savedQuoteIds)) savedQuoteIds = []
  let quoteVisible = read('quoteVisible', true)
  let quoteSceneSync = read('quoteSceneSync', true)
  let quoteState = read('quoteState', {mood:'all', bag:[], seenAt:{}, currentId:null, nextAt:0})
  let activeQuote = null
  let hovered = false

  host.onpointerenter = () => { hovered = true }
  host.onpointerleave = () => { hovered = false }

  function pool() {
    return createQuotePool(customQuotes, quoteState.mood || 'all', savedQuoteIds)
  }

  function syncQuickButtons() {
    const saveBtn = $('quoteSaveBtn')
    if (saveBtn && activeQuote) {
      const isSaved = savedQuoteIds.includes(activeQuote.id)
      saveBtn.ariaPressed = String(isSaved)
      saveBtn.textContent = isSaved ? '★' : '☆'
      saveBtn.title = isSaved ? 'Remove saved quote' : 'Save quote'
    }
  }

  function flashThread() {
    const fill = $('quoteFill')
    if (!fill) return
    fill.classList.remove('pulse')
    void fill.offsetWidth
    fill.classList.add('pulse')
  }

  function applyQuote(animate = false) {
    if (!activeQuote) return
    const textEl = $('quoteText')
    const moodEl = $('quoteMoodTag')
    const update = () => {
      moodEl.textContent = (MOOD_LABELS[activeQuote.mood] || activeQuote.mood)
      textEl.textContent = '“' + activeQuote.text + '”'
      textEl.classList.remove('out')
      moodEl.classList.remove('out')
      syncQuickButtons()
      if (animate) flashThread()
    }
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      textEl.classList.add('out')
      moodEl.classList.add('out')
      setTimeout(update, 260)
    } else {
      update()
    }
    updateBagMeta()
  }

  function advanceQuote(animate = true) {
    const res = drawNextQuote(quoteState, pool())
    activeQuote = res.quote
    quoteState = res.state
    save('quoteState', quoteState)
    applyQuote(animate)
  }

  quoteMoodBridge = (nextMood, fromScene = false) => {
    if (fromScene && !quoteSceneSync) return
    if (!nextMood || quoteState.mood === nextMood) return
    quoteState.mood = nextMood
    quoteState.bag = []
    advanceQuote(true)
  }

  function updateBagMeta() {
    const p = pool()
    if ($('quoteBagInfo')) {
      const left = Array.isArray(quoteState.bag) ? quoteState.bag.length : 0
      const savedNote = savedQuoteIds.length ? ' · ' + savedQuoteIds.length + ' saved' : ''
      $('quoteBagInfo').textContent = left + ' of ' + p.length + ' unseen' + savedNote
    }
    for (const btn of document.querySelectorAll('[data-qmood]')) {
      btn.ariaPressed = String(btn.dataset.qmood === (quoteState.mood || 'all'))
    }
  }

  function renderCustomQuotes() {
    const list = $('customQuoteList')
    if (!list) return
    list.replaceChildren()
    const isSavedTab = quoteState.mood === 'saved'
    const allQuotes = [...DEFAULT_QUOTES, ...customQuotes]
    const items = isSavedTab
      ? allQuotes.filter(q => savedQuoteIds.includes(q.id))
      : customQuotes
    if (!items.length) return
    for (const item of items) {
      const row = document.createElement('div')
      row.className = 'custom-quote-row'
      const body = document.createElement('div')
      const span = document.createElement('span')
      span.textContent = item.text
      const sm = document.createElement('small')
      sm.textContent = (MOOD_LABELS[item.mood] || item.mood) + (isSavedTab ? ' · Saved' : '')
      body.append(span, sm)
      const del = document.createElement('button')
      del.type = 'button'
      del.className = 'row-like'
      del.ariaLabel = isSavedTab ? 'Unsave quote' : 'Remove quote'
      del.textContent = '×'
      del.onclick = () => {
        if (isSavedTab) {
          savedQuoteIds = savedQuoteIds.filter(id => id !== item.id)
          save('savedQuoteIds', savedQuoteIds)
          syncQuickButtons()
        } else {
          customQuotes = customQuotes.filter(q => q.id !== item.id)
          save('customQuotes', customQuotes)
        }
        renderCustomQuotes()
        updateBagMeta()
      }
      row.append(body, del)
      list.append(row)
    }
  }

  function syncVisibility() {
    host.hidden = !quoteVisible
    if ($('quoteShowToggle')) $('quoteShowToggle').checked = quoteVisible
    if ($('quoteSceneSync')) $('quoteSceneSync').checked = quoteSceneSync
  }

  function tick() {
    if (!quoteVisible) return
    if (hovered) {
      if (quoteState.nextAt) quoteState.nextAt += 1000
      return
    }
    const now = Date.now()
    if (!quoteState.nextAt || now >= quoteState.nextAt) {
      advanceQuote(true)
      return
    }
    const remaining = Math.max(0, quoteState.nextAt - now)
    const elapsedPct = Math.min(100, Math.max(0, (1 - remaining / QUOTE_INTERVAL_MS) * 100))
    if ($('quoteFill')) $('quoteFill').style.width = elapsedPct.toFixed(2) + '%'
    if ($('quoteTimerTag')) {
      const mins = Math.max(1, Math.ceil(remaining / 60000))
      $('quoteTimerTag').textContent = '· ' + mins + 'm'
    }
  }

  const p = pool()
  const existing = p.find(q => q.id === quoteState.currentId)
  if (existing && quoteState.nextAt && Date.now() < quoteState.nextAt) {
    activeQuote = existing
    applyQuote(false)
  } else {
    advanceQuote(false)
  }
  syncVisibility()
  renderCustomQuotes()

  $('quoteText').onclick = () => {
    advanceQuote(true)
    if (typeof playTactileClick === 'function') playTactileClick()
  }
  if ($('quoteSaveBtn')) {
    $('quoteSaveBtn').onclick = e => {
      e.stopPropagation()
      if (!activeQuote) return
      const exists = savedQuoteIds.includes(activeQuote.id)
      if (exists) savedQuoteIds = savedQuoteIds.filter(id => id !== activeQuote.id)
      else savedQuoteIds = [activeQuote.id, ...savedQuoteIds].slice(0, 120)
      save('savedQuoteIds', savedQuoteIds)
      syncQuickButtons()
      updateBagMeta()
      announce(exists ? 'Removed saved quote' : 'Saved quote ★')
    }
  }
  if ($('quoteCopyBtn')) {
    $('quoteCopyBtn').onclick = async e => {
      e.stopPropagation()
      if (!activeQuote) return
      try {
        await navigator.clipboard.writeText('“' + activeQuote.text + '”')
        announce('Copied quote')
      } catch {
        announce('Unable to copy')
      }
    }
  }
  $('quoteMeta').onclick = () => {
    updateBagMeta()
    renderCustomQuotes()
    $('quoteDialog').showModal()
  }
  if ($('quoteNextModal')) {
    $('quoteNextModal').onclick = () => advanceQuote(true)
  }
  if ($('quoteShowToggle')) {
    $('quoteShowToggle').onchange = () => {
      quoteVisible = $('quoteShowToggle').checked
      save('quoteVisible', quoteVisible)
      syncVisibility()
    }
  }
  if ($('quoteSceneSync')) {
    $('quoteSceneSync').onchange = () => {
      quoteSceneSync = $('quoteSceneSync').checked
      save('quoteSceneSync', quoteSceneSync)
    }
  }
  for (const chip of document.querySelectorAll('[data-qmood]')) {
    chip.onclick = () => {
      quoteState.mood = chip.dataset.qmood
      quoteState.bag = []
      advanceQuote(true)
      renderCustomQuotes()
    }
  }
  if ($('quoteForm')) {
    $('quoteForm').onsubmit = e => {
      e.preventDefault()
      const text = $('quoteInput').value.trim().replace(/^["“”]|["“”]$/g, '')
      if (!text) return
      const mood = $('quoteInputMood').value || 'inspirational'
      const item = {id:'c_' + Date.now().toString(36), mood, text}
      customQuotes.unshift(item)
      save('customQuotes', customQuotes)
      $('quoteInput').value = ''
      activeQuote = item
      quoteState.currentId = item.id
      quoteState.nextAt = Date.now() + QUOTE_INTERVAL_MS
      save('quoteState', quoteState)
      applyQuote(true)
      renderCustomQuotes()
      announce('Added quote to Corner Whisper')
    }
  }

  tick()
  setInterval(tick, 1000)
}
setupCornerWhisper()
