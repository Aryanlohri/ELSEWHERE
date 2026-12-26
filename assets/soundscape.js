// Scene-curated 3-channel local ambient soundscape mixer + gentle tuning whisper.
// Uses only pre-existing local WAV loops; preload is 'none' until activated.

const SOUND_LIBRARY = {
  rain:    {label:'Rain',    src:'assets/rain.wav',    icon:'rain'},
  street:  {label:'Street',  src:'assets/street.wav',  icon:'city'},
  vinyl:   {label:'Vinyl',   src:'assets/vinyl.wav',   icon:'disc'},
  rail:    {label:'Rail',    src:'assets/rail.wav',    icon:'train'},
  rumble:  {label:'Cabin',   src:'assets/rumble.wav',  icon:'wave'},
  wind:    {label:'Wind',    src:'assets/wind.wav',    icon:'wind'},
  birds:   {label:'Birds',   src:'assets/birds.wav',   icon:'feather'},
  fire:    {label:'Hearth',  src:'assets/fire.wav',    icon:'flame'},
  water:   {label:'Water',   src:'assets/water.wav',   icon:'drop'},
  insects: {label:'Night',   src:'assets/insects.wav', icon:'spark'},
  cafe:    {label:'Cafe',    src:'assets/cafe.wav',    icon:'cup'},
  car:     {label:'Drive',   src:'assets/car.wav',     icon:'wave'}
}

const channelPool = new Map()
const channelState = read('ambientMix', {})
if (channelState.rain == null) channelState.rain = read('rainVolume', 34)

let ambientActive = false
let ambientFadeScale = 1
let tuningCtx = null

function getChannelAudio(id) {
  let audio = channelPool.get(id)
  if (!audio) {
    audio = new Audio()
    audio.loop = true
    audio.preload = 'none'
    audio.src = SOUND_LIBRARY[id].src
    channelPool.set(id, audio)
  }
  return audio
}

function channelLevel(id) {
  const value = channelState[id]
  return typeof value === 'number' ? Math.max(0, Math.min(100, Math.round(value))) : 0
}

function applyChannelVolume(id) {
  const audio = channelPool.get(id)
  if (!audio) return
  const v = channelLevel(id)
  audio.volume = Math.pow(v / 100, 1.45) * ambientFadeScale
}

function setAmbientFadeScale(scale) {
  ambientFadeScale = Math.max(0, Math.min(1, scale))
  for (const [id] of channelPool) applyChannelVolume(id)
}

function stopAllAmbience() {
  for (const [, audio] of channelPool) {
    if (!audio.paused) audio.pause()
  }
  ambientFadeScale = 1
  ambientActive = false
  raining = false
  syncSoundscapeUI()
}

function applyAmbientMix(mix) {
  if (!mix) return
  for (const [id, audio] of channelPool) {
    if (!(id in mix) && !audio.paused) audio.pause()
  }
  ambientFadeScale = 1
  for (const [id, vol] of Object.entries(mix)) {
    if (!SOUND_LIBRARY[id]) continue
    channelState[id] = Math.max(0, Math.min(100, Math.round(vol)))
    save('ambientMix', channelState)
    if (vol > 0) setChannelPlaying(id, true, vol)
  }
  syncSoundscapeUI()
}

function currentLayers() {
  const list = (typeof visibleArt !== 'undefined' && visibleArt?.layers) ||
    (typeof pending !== 'undefined' && pending?.layers) ||
    ['rain', 'street', 'vinyl']
  return list.slice(0, 3)
}

function isAmbientPlaying() {
  for (const [, audio] of channelPool) {
    if (!audio.paused && audio.volume > 0.001) return true
  }
  return false
}

function isRainActive() {
  const rain = channelPool.get('rain')
  return !!rain && !rain.paused && channelLevel('rain') > 0
}

function setChannelPlaying(id, on, fallbackVolume) {
  const audio = getChannelAudio(id)
  if (on) {
    if (channelLevel(id) === 0) {
      channelState[id] = fallbackVolume ?? (id === 'rain' ? 34 : 26)
      save('ambientMix', channelState)
    }
    applyChannelVolume(id)
    audio.play().catch(e => {
      if (e.name === 'AbortError') return
      syncSoundscapeUI()
    })
  } else {
    audio.pause()
  }
  ambientActive = isAmbientPlaying()
  if (id === 'rain') {
    raining = isRainActive()
    save('rainVolume', channelLevel('rain'))
  }
  syncSoundscapeUI()
  if (typeof wake === 'function') wake()
}

function setChannelVolume(id, value) {
  const v = Math.max(0, Math.min(100, Math.round(+value || 0)))
  channelState[id] = v
  save('ambientMix', channelState)
  if (id === 'rain') save('rainVolume', v)
  if (v > 0) setChannelPlaying(id, true, v)
  else setChannelPlaying(id, false)
}

function renderSoundscapeControls() {
  const host = $('soundscape')
  if (!host) return
  const layers = currentLayers()
  host.replaceChildren()
  layers.forEach((id, index) => {
    const meta = SOUND_LIBRARY[id]
    if (!meta) return
    const row = document.createElement('div')
    row.className = 'mix sound-row'
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.dataset.layer = id
    btn.innerHTML = icon(meta.icon in paths ? meta.icon : 'rain')
    btn.ariaLabel = 'Toggle ' + meta.label
    btn.ariaPressed = 'false'
    const label = document.createElement('label')
    label.textContent = meta.label
    const slider = document.createElement('input')
    slider.type = 'range'
    slider.min = '0'
    slider.max = '100'
    slider.dataset.layer = id
    const out = document.createElement('output')
    out.dataset.layer = id
    if (index === 0) {
      slider.id = 'rain'
      out.id = 'rainValue'
      btn.id = 'rainToggle'
      label.htmlFor = 'rain'
    } else {
      const sid = 'layer-' + id
      slider.id = sid
      label.htmlFor = sid
      out.htmlFor = sid
    }
    const defaultVol = channelState[id] ?? (index === 0 ? 34 : index === 1 ? 22 : 18)
    slider.value = String(defaultVol)
    slider.oninput = () => setChannelVolume(id, slider.value)
    btn.onclick = () => {
      const audio = channelPool.get(id)
      const playing = !!audio && !audio.paused
      setChannelPlaying(id, !playing, index === 0 ? 34 : 26)
    }
    row.append(btn, label, slider, out)
    host.append(row)
  })
  syncSoundscapeUI()
}

function getCurrentMixSnapshot() {
  const out = {}
  const layers = currentLayers()
  for (const id of layers) {
    const audio = channelPool.get(id)
    const activeVol = channelLevel(id)
    if (audio && !audio.paused && activeVol > 0) out[id] = activeVol
  }
  return out
}

function toggleAllAmbience() {
  if (isAmbientPlaying()) {
    stopAllAmbience()
    if (typeof announce === 'function') announce('Ambience paused')
    return false
  }
  const layers = currentLayers()
  const defaults = [34, 22, 18]
  layers.forEach((id, i) => {
    const vol = channelLevel(id) || defaults[i] || 22
    setChannelPlaying(id, true, vol)
  })
  if (typeof announce === 'function') announce('Ambience playing')
  return true
}

function syncSoundscapeUI() {
  const host = $('soundscape')
  if (host) {
    for (const row of host.querySelectorAll('.sound-row')) {
      const btn = row.querySelector('button')
      const slider = row.querySelector('input')
      const out = row.querySelector('output')
      const id = btn.dataset.layer
      const meta = SOUND_LIBRARY[id]
      const audio = channelPool.get(id)
      const playing = !!audio && !audio.paused && channelLevel(id) > 0
      const v = channelState[id] ?? +slider.value
      slider.value = String(v)
      slider.style.setProperty('--fill', v + '%')
      out.value = v + '%'
      btn.ariaPressed = String(playing)
      btn.title = (playing ? 'Mute ' : 'Play ') + meta.label
      btn.ariaLabel = btn.title
    }
  }
  const wet = isAmbientPlaying()
  $('volume').classList.toggle('wet', wet)
  $('volume').innerHTML = icon(wet || visibleArt?.rain ? 'rain' : 'sound')
  if ($('ambienceToggleAll')) {
    $('ambienceToggleAll').textContent = wet ? 'Stop all' : 'Play mix'
    $('ambienceToggleAll').setAttribute('aria-pressed', String(wet))
  }
}

function crossfadeSceneSoundscape(previousLayers, nextLayers) {
  // Keep any shared layers running; gently pause layers that no longer fit
  // only if they weren't manually turned up loud—actually preserve user's
  // active rain/ambience smoothly by fading out removed scene layers.
  if (!isAmbientPlaying()) {
    renderSoundscapeControls()
    return
  }
  const nextSet = new Set(nextLayers || [])
  for (const id of previousLayers || []) {
    if (!nextSet.has(id)) {
      const audio = channelPool.get(id)
      if (audio && !audio.paused) audio.pause()
    }
  }
  renderSoundscapeControls()
}

// Gentle ~240ms warm analog static/filter sweep when tuning stations.
function playTuningWhisper() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    tuningCtx ??= new AudioCtx()
    if (tuningCtx.state === 'suspended') return
    const ctx = tuningCtx
    const duration = 0.24
    const length = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 3.2
    const now = ctx.currentTime
    filter.frequency.setValueAtTime(620, now)
    filter.frequency.exponentialRampToValueAtTime(1950, now + duration * 0.55)
    filter.frequency.exponentialRampToValueAtTime(780, now + duration)
    const gain = ctx.createGain()
    const scale = Math.min(0.06, Math.max(0.008, (+$('level').value / 100) * 0.055))
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(scale, now + 0.045)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    source.connect(filter).connect(gain).connect(ctx.destination)
    source.start(now)
    source.stop(now + duration)
  } catch {}
}

function unlockTuningAudio() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    tuningCtx ??= new AudioCtx()
    if (tuningCtx.state === 'suspended') tuningCtx.resume().catch(() => {})
  } catch {}
}
document.addEventListener('pointerdown', unlockTuningAudio, {once: true, passive: true})

// Opt-in tactile mechanical switch click (uses existing local assets/click.wav).
let clickAudio = null
function playTactileClick() {
  if (!read('tactileClick', false)) return
  try {
    if (!clickAudio) {
      clickAudio = new Audio('assets/click.wav')
      clickAudio.volume = 0.24
    }
    clickAudio.currentTime = 0
    clickAudio.play().catch(() => {})
  } catch {}
}

// Gentle warm singing-bowl chime for Focus/Break completion (zero external files).
function playCompletionChime(kind = 'Focus') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    tuningCtx ??= new AudioCtx()
    if (tuningCtx.state === 'suspended') return
    const ctx = tuningCtx
    const now = ctx.currentTime
    const freqs = kind === 'Focus' ? [396, 594, 792] : [330, 495, 660]
    freqs.forEach((hz, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(hz, now)
      const peak = i === 0 ? 0.11 : i === 1 ? 0.05 : 0.025
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2 - i * 0.45)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + i * 0.08)
      osc.stop(now + 3.4)
    })
  } catch {}
}
