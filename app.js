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
  close:'M5 5l14 14M19 5 5 19'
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

let notice, idle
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
    if (!document.querySelector('dialog[open], :focus-visible') && $('levels').hidden) {
      document.body.classList.add('idle')
    }
  }, document.body.classList.contains('still') ? 4500 : 22000)
}
function setStillness(active) {
  document.body.classList.toggle('still', active)
  $('still').ariaPressed = String(active)
  $('still').title = active ? 'Leave Stillness' : 'Enter Stillness'
  volumePanel(false)
  $('quiet').hidden = !active
  save('stillness', active)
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
function showStation() {
  const label = $('stationName')
  if (label.textContent !== current.name && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    label.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:380})
  }
  label.textContent = current.name
  $('tunedName').textContent = current.name
  $('station').title = current.name + ' · Browse stations'
  $('station').ariaLabel = $('station').title
  $('location').textContent = [current.city, current.country].filter(Boolean).join('  ·  ')
  const saved = favorites.has(current.url)
  $('like').ariaPressed = String(saved)
  $('like').title = $('like').ariaLabel = saved ? 'Remove saved station' : 'Save station'
  document.title = current.name + ' · Elsewhere'
}
$('like').onclick = () => {
  if (favorites.has(current.url)) favorites.delete(current.url)
  else favorites.add(current.url)
  save('drift', [...favorites])
  showStation()
}
function playingState(state) {
  document.body.dataset.state = state
  wake()
  $('play').innerHTML = icon(active ? 'pause' : 'play')
  $('play').ariaLabel = $('play').title = active ? 'Pause' : 'Play'
  announce(state === 'connecting' ? 'Connecting…' : state === 'error' ? 'Station unavailable · Try the next station' : '')
}
function dispose(player) {
  if (!player) return
  player.onplaying = player.onerror = player.onended = null
  player.pause()
  player.removeAttribute('src')
  player.load()
}
function stop(state = 'paused') {
  clearTimeout(timeout)
  clearInterval(transition)
  dispose(retiring)
  dispose(active)
  active = retiring = null
  playingState(state)
}
function start() {
  clearTimeout(timeout)
  clearInterval(transition)
  dispose(retiring)
  retiring = active
  const player = active = new Audio()
  const prior = retiring?.volume || 0
  const outgoing = performance.now()
  let incoming
  const fade = () => {
    const now = performance.now()
    if (active !== player) return
    if (retiring) {
      const t = Math.min(1, (now - outgoing) / 950)
      retiring.volume = prior * (1 - t)
      if (t >= 1) { dispose(retiring); retiring = null }
    }
    const t = incoming === undefined ? 0 : Math.max(0,Math.min(1, (now - incoming) / 700))
    player.volume = level.value / 100 * Math.sin(t * Math.PI / 2)
    if (!retiring && t === 1) clearInterval(transition)
  }
  player.volume = 0
  player.muted = muted
  player.onplaying = () => {
    if (active !== player) return
    clearTimeout(timeout)
    incoming ??= performance.now()
    playingState('playing')
  }
  const failed = () => { if (active === player) stop('error') }
  player.onerror = player.onended = failed
  playingState('connecting')
  timeout = setTimeout(failed, 16000)
  player.src = current.url
  player.play().catch(failed)
  transition = setInterval(fade, 32)
}
function tune(station) {
  current = station
  try { localStorage.lastStation = current.url } catch {}
  showStation()
  start()
}
function step(delta) {
  const index = queue.indexOf(current)
  tune(queue[(index + delta + queue.length) % queue.length])
}
$('play').onclick = () => active ? stop() : start()
$('prev').onclick = () => step(-1)
$('next').onclick = () => step(1)
function updateVolume() {
  if (active) active.volume = level.value / 100
  for (const audio of [active,retiring]) if (audio) audio.muted = muted
  level.style.setProperty('--fill',level.value+'%')
  $('percent').value = level.value + '%'
  $('mute').innerHTML = icon(muted || !+level.value ? 'silent' : 'sound')
  $('mute').title = $('mute').ariaLabel = muted ? 'Unmute radio' : 'Mute radio'
  save('volume', +level.value)
}
function volumePanel(show) {
  $('levels').hidden = !show
  $('volume').ariaExpanded = String(show)
  wake()
}
level.oninput = () => { muted = false; updateVolume() }
$('mute').onclick = () => { muted = !muted; updateVolume() }
$('volume').onclick = () => volumePanel($('levels').hidden)
$('player').onwheel = e => {
  if (!e.deltaY || e.ctrlKey) return
  e.preventDefault()
  level.value = +level.value - Math.sign(e.deltaY) * 3
  level.oninput()
  announce('Volume · ' + level.value + '%')
}
document.addEventListener('pointerdown', e => {
  if (!$('levels').hidden && !e.target.closest('#volume,#levels')) volumePanel(false)
})

const normalize = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const terms = stations.map(s => normalize([s.name,s.city,s.country,s.tags].join(' ')))
const results = $('results')
let savedOnly = false, filtered = [], offset
function loadMore() {
  for (const station of filtered.slice(offset,offset+60)) {
    const button = document.createElement('button')
    const label = document.createElement('span')
    const place = document.createElement('small')
    label.textContent = station.name
    place.textContent = [station.city,station.country].filter(Boolean).join(', ')
    button.append(label,place)
    button.ariaCurrent = String(current === station)
    button.onclick = () => {
      queue = filtered.length > 1 ? filtered : stations
      $('directory').close()
      tune(station)
    }
    results.append(button)
  }
  offset += 60
}
function filter(saved = savedOnly) {
  savedOnly = saved
  $('saved').ariaPressed = String(saved)
  $('all').ariaPressed = String(!saved)
  const words = normalize($('search').value.trim()).split(/\s+/)
  filtered = stations.filter((s,i) => (!saved || favorites.has(s.url)) && words.every(word => terms[i].includes(word)))
  $('count').textContent = filtered.length.toLocaleString()
  offset = 0
  results.replaceChildren()
  results.scrollTop = 0
  if (!filtered.length) results.textContent = saved && !favorites.size ? 'Use the heart on the player to save a station.' : 'No matching stations'
  loadMore()
}
$('search').oninput = () => filter()
$('all').onclick = () => filter(false)
$('saved').onclick = () => filter(true)
results.onscroll = () => { if (results.scrollHeight - results.scrollTop - results.clientHeight < 100) loadMore() }
$('explore').onclick = $('station').onclick = () => {
  volumePanel(false)
  $('search').value = ''
  filter(false)
  $('directory').showModal()
  $('search').focus()
}
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') {
    if (!$('levels').hidden) { volumePanel(false); $('volume').focus() }
    else setStillness(false)
    return
  }
  if (e.target.matches('input')) return
  if (e.code === 'Space' && !e.target.matches('button')) { e.preventDefault(); $('play').click() }
  if (e.key === 'ArrowRight') step(1)
  if (e.key === 'ArrowLeft') step(-1)
  if (e.key.toLowerCase() === 's') $('still').click()
  if (e.key.toLowerCase() === 'f') $('focus').click()
  if (e.key === '/') { e.preventDefault(); $('explore').click() }
})
showStation()
updateVolume()
setupFocus()
setStillness(read('stillness', false))

