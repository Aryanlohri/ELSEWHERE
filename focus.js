// Use wall-clock deadlines so background tabs and reloads keep time.
// Includes 7-day Focus sparkline stats + serene Guided Breathwork companion.

function newSession(mode = 'Focus', duration = mode === 'Focus' ? 25 : 5) {
  return {mode, duration, remaining: duration * 60, end: 0}
}

function remainingSeconds(task, now = Date.now()) {
  return task.end ? Math.max(0, Math.ceil((task.end - now) / 1000)) : task.remaining
}

function nextSession(task, autoBreak, now = Date.now()) {
  if (task.mode === 'Focus' && autoBreak && now < task.end + 300000) {
    return {...newSession('Break'), end: task.end + 300000}
  }
  return newSession('Focus', task.mode === 'Focus' ? task.duration : 25)
}

function timerText(seconds) {
  const pad = n => String(n).padStart(2, '0')
  return pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60)
}

// Guided Breathwork patterns (seconds per phase).
const BREATH_PATTERNS = {
  box: {
    label: 'Box · 4-4-4-4',
    phases: [
      {name:'Inhale', seconds:4, scale:1.36},
      {name:'Hold',   seconds:4, scale:1.36},
      {name:'Exhale', seconds:4, scale:0.86},
      {name:'Rest',   seconds:4, scale:0.86}
    ]
  },
  calm: {
    label: 'Calm · 4-7-8',
    phases: [
      {name:'Inhale', seconds:4, scale:1.38},
      {name:'Hold',   seconds:7, scale:1.38},
      {name:'Exhale', seconds:8, scale:0.84}
    ]
  },
  coherent: {
    label: 'Coherent · 5-5',
    phases: [
      {name:'Inhale', seconds:5, scale:1.32},
      {name:'Exhale', seconds:5, scale:0.86}
    ]
  }
}

function breathPhaseAt(patternKey, elapsedSec) {
  const pat = BREATH_PATTERNS[patternKey] || BREATH_PATTERNS.box
  const total = pat.phases.reduce((s, p) => s + p.seconds, 0)
  let t = ((elapsedSec % total) + total) % total
  for (let i = 0; i < pat.phases.length; i++) {
    const p = pat.phases[i]
    if (t < p.seconds) {
      return {
        index: i,
        name: p.name,
        seconds: p.seconds,
        remaining: Math.ceil(p.seconds - t),
        progress: t / p.seconds,
        scale: p.scale
      }
    }
    t -= p.seconds
  }
  return {index:0, name:'Inhale', seconds:4, remaining:4, progress:0, scale:1.2}
}

function dayKey(ts) {
  const d = new Date(ts)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

function computeSevenDayStats(history = [], now = Date.now()) {
  const byDay = new Map()
  for (const item of history || []) {
    const mins = Number(item?.duration) || 0
    if (mins <= 0) continue
    const key = typeof item.ts === 'number' ? dayKey(item.ts) : null
    if (!key) continue
    byDay.set(key, (byDay.get(key) || 0) + mins)
  }
  const days = []
  let maxMins = 0
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now - offset * 86400000)
    const key = dayKey(d.getTime())
    const mins = byDay.get(key) || 0
    if (mins > maxMins) maxMins = mins
    days.push({
      key,
      label: d.toLocaleDateString('en-GB', {weekday:'narrow'}),
      mins
    })
  }
  // Calculate consecutive day streak ending today (or yesterday if today not started yet).
  let streak = 0
  const startOffset = byDay.has(dayKey(now)) ? 0 : 1
  for (let offset = startOffset; offset < 365; offset++) {
    const k = dayKey(now - offset * 86400000)
    if (byDay.has(k)) streak++
    else break
  }
  return {days, maxMins, streak}
}

let stampTimer = 0
let breathActive = false
let breathStartMs = 0
let breathLastPhase = -1
let breathTimer = 0
let savedStillBeforeBreath = null

function loadFocusHistory() {
  const list = read('focusHistory', [])
  return Array.isArray(list) ? list : []
}

function recordFocusSession(task, intentionText) {
  const history = loadFocusHistory()
  const now = new Date()
  const entry = {
    ts: now.getTime(),
    date: now.toLocaleDateString('en-GB', {day:'numeric', month:'short'}),
    time: now.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'}),
    duration: task.duration,
    intention: intentionText || (task.duration + ' min focus'),
    city: typeof current !== 'undefined' && current ? current.city : '',
    scene: typeof visibleArt !== 'undefined' && visibleArt ? visibleArt.title : ''
  }
  history.unshift(entry)
  if (history.length > 80) history.length = 80
  save('focusHistory', history)
  renderFocusHistory()
}

function renderFocusHistory() {
  const host = $('focusHistory')
  const wrap = $('historyWrap')
  if (!host || !wrap) return
  const history = loadFocusHistory()
  wrap.hidden = !history.length
  host.replaceChildren()
  for (const item of history.slice(0, 12)) {
    const li = document.createElement('div')
    li.className = 'history-item'
    const top = document.createElement('div')
    top.className = 'history-top'
    const title = document.createElement('span')
    title.textContent = item.intention
    const dur = document.createElement('b')
    dur.textContent = item.duration + 'm'
    top.append(title, dur)
    const meta = document.createElement('small')
    meta.textContent = [item.date, item.time, item.city, item.scene].filter(Boolean).join(' · ')
    li.append(top, meta)
    host.append(li)
  }
  const totalMins = history.reduce((sum, x) => sum + (Number(x.duration) || 0), 0)
  const spark = $('focusSpark')
  const stats = computeSevenDayStats(history)
  if ($('historyTotal')) {
    const streakTxt = stats.streak > 1 ? ' · ' + stats.streak + 'd streak' : ''
    $('historyTotal').textContent = history.length + ' · ' + totalMins + 'm' + streakTxt
  }
  if (spark) {
    spark.replaceChildren()
    const peak = Math.max(1, stats.maxMins)
    for (const day of stats.days) {
      const col = document.createElement('div')
      col.className = 'spark-col'
      col.title = day.key + ' · ' + day.mins + ' min'
      const barWrap = document.createElement('div')
      barWrap.className = 'spark-track'
      const bar = document.createElement('i')
      bar.style.height = day.mins > 0 ? Math.max(12, Math.round((day.mins / peak) * 100)) + '%' : '3px'
      bar.dataset.active = String(day.mins > 0)
      barWrap.append(bar)
      const lbl = document.createElement('span')
      lbl.textContent = day.label
      col.append(barWrap, lbl)
      spark.append(col)
    }
  }
}

function showSessionStamp(task, intentionText) {
  const stamp = $('stamp')
  if (!stamp || task.mode !== 'Focus') return
  clearTimeout(stampTimer)
  const dateStr = new Date().toLocaleDateString('en-GB', {day:'numeric', month:'short'})
  const place = typeof current !== 'undefined' && current ? [current.city, current.country].filter(Boolean).join(', ') : ''
  const scene = typeof visibleArt !== 'undefined' && visibleArt ? visibleArt.title : ''
  $('stampTitle').textContent = intentionText || (task.duration + ' min focus')
  $('stampMeta').textContent = [dateStr, task.duration + ' min', place, scene].filter(Boolean).join(' · ')
  stamp.hidden = false
  requestAnimationFrame(() => stamp.classList.add('show'))
  const dismiss = () => {
    clearTimeout(stampTimer)
    stamp.classList.remove('show')
    setTimeout(() => { stamp.hidden = true }, 420)
  }
  $('stampDismiss').onclick = dismiss
  stampTimer = setTimeout(dismiss, 9000)
}

function updateAmbienceMeta() {
  const el = $('ambienceMeta')
  if (!el || typeof current === 'undefined' || !current) return
  const clock = !current.isTrack && typeof stationLocalTime === 'function' ? stationLocalTime(current.x) : ''
  el.textContent = current.isTrack
    ? [current.artist || current.country, current.name].filter(Boolean).join('  ·  ')
    : [current.city, clock, current.name].filter(Boolean).join('  ·  ')
}

function stopBreathwork() {
  if (!breathActive) return
  breathActive = false
  clearInterval(breathTimer)
  document.body.classList.remove('breathing')
  if ($('breathStage')) $('breathStage').hidden = true
  if (savedStillBeforeBreath !== null && typeof setStillness === 'function') {
    setStillness(savedStillBeforeBreath)
  }
  savedStillBeforeBreath = null
}

function startBreathwork(patternKey) {
  const key = BREATH_PATTERNS[patternKey] ? patternKey : read('breathPattern', 'box')
  save('breathPattern', key)
  if (!breathActive) savedStillBeforeBreath = $('quiet') ? !$('quiet').hidden : false
  breathActive = true
  breathStartMs = Date.now()
  breathLastPhase = -1
  document.body.classList.add('breathing')
  if ($('session')?.open) $('session').close()
  if (typeof setStillness === 'function') setStillness(true)
  const stage = $('breathStage')
  if (!stage) return
  stage.hidden = false
  const render = () => {
    if (!breathActive) return
    const elapsed = (Date.now() - breathStartMs) / 1000
    const phase = breathPhaseAt(key, elapsed)
    if ($('breathPhase')) $('breathPhase').textContent = phase.name
    if ($('breathCount')) $('breathCount').textContent = String(phase.remaining)
    if ($('breathLabel')) $('breathLabel').textContent = BREATH_PATTERNS[key].label
    const orb = $('breathOrb')
    if (orb) {
      orb.style.transform = `scale(${phase.scale})`
      orb.style.transitionDuration = phase.seconds + 's'
    }
    if (phase.index !== breathLastPhase) {
      breathLastPhase = phase.index
      if (breathLastPhase === 0 && elapsed > 0.5 && $('chimeEnabled')?.checked && typeof playCompletionChime === 'function') {
        playCompletionChime('Break')
      }
    }
  }
  render()
  clearInterval(breathTimer)
  breathTimer = setInterval(render, 200)
}

function setupFocus() {
  let task = read('focusTask', null)
  if (!['Focus', 'Break'].includes(task?.mode)) task = newSession()
  const modes = document.querySelectorAll('[data-mode]')
  const intention = $('intention')
  intention.value = read('intention', '')
  $('autoBreak').checked = read('autoBreak', false)
  $('autoBreak').onchange = () => save('autoBreak', $('autoBreak').checked)
  if ($('chimeEnabled')) {
    $('chimeEnabled').checked = read('chimeEnabled', true)
    $('chimeEnabled').onchange = () => save('chimeEnabled', $('chimeEnabled').checked)
  }
  if ($('clearHistory')) {
    $('clearHistory').onclick = () => {
      save('focusHistory', [])
      renderFocusHistory()
    }
  }
  if ($('breathStop')) $('breathStop').onclick = stopBreathwork
  for (const btn of document.querySelectorAll('[data-bpattern]')) {
    btn.onclick = () => startBreathwork(btn.dataset.bpattern)
  }
  renderFocusHistory()
  intention.oninput = () => { save('intention', intention.value); draw() }

  const ringCirc = 2 * Math.PI * 120
  const ringFill = $('ringFill')
  if (ringFill) {
    ringFill.style.strokeDasharray = String(ringCirc)
  }

  function replace(next) {
    task = next
    save('focusTask', task)
    draw()
  }

  function draw() {
    const remaining = remainingSeconds(task)
    if (task.end && !remaining) {
      if ($('chimeEnabled')?.checked && typeof playCompletionChime === 'function') {
        playCompletionChime(task.mode)
      }
      if (task.mode === 'Focus') {
        recordFocusSession(task, intention.value.trim())
        showSessionStamp(task, intention.value.trim())
      }
      announce(task.mode === 'Focus' ? 'Focus complete · Take a break' : 'Break complete')
      wake()
      return replace(nextSession(task, $('autoBreak').checked))
    }
    const text = timerText(remaining)
    const paused = !task.end && remaining < task.duration * 60
    const active = !!task.end || paused
    const ratio = Math.max(0, Math.min(1, 1 - remaining / (task.duration * 60)))
    const label = task.mode + (paused ? ' · Paused' : '')
    const nextClockText = active ? text : new Date().toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'})
    if ($('time').textContent !== nextClockText) {
      if ($('time').textContent && !active && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        $('time').animate([
          {opacity:0.35, transform:'translateY(4px)', filter:'blur(2px)'},
          {opacity:1, transform:'none', filter:'blur(0)'}
        ], {duration:360, easing:'cubic-bezier(.22,.8,.2,1)'})
      }
      $('time').textContent = nextClockText
    }
    $('phase').textContent = active ? label : ''
    $('purpose').textContent = active && task.mode === 'Break' ? 'Take a breath.' : intention.value

    $('progressWrap').hidden = !active
    $('progress').value = ratio
    if ($('progressDot')) $('progressDot').style.left = (ratio * 100).toFixed(2) + '%'

    const quiet = $('quiet')
    if (quiet) {
      quiet.dataset.mode = active ? (task.mode === 'Break' && task.end ? 'break' : 'focus') : 'clock'
    }
    document.body.classList.toggle('focus-running', active)
    if (ringFill) {
      ringFill.style.strokeDashoffset = String(ringCirc * (1 - ratio))
    }

    updateAmbienceMeta()

    $('focus').querySelector('span').textContent = active ? text : 'Focus'
    $('readTime').textContent = text
    $('minutes').disabled = !!task.end
    if (document.activeElement !== $('minutes')) $('minutes').value = task.duration
    $('begin').textContent = task.end ? 'Pause' : paused ? 'Resume' : 'Start ' + task.mode.toLowerCase()
    for (const button of modes) {
      button.ariaPressed = String(button.dataset.mode === task.mode)
      button.disabled = !!task.end && button.dataset.mode !== task.mode
    }
  }

  for (const button of modes) button.onclick = () => {
    if (task.mode !== button.dataset.mode) replace(newSession(button.dataset.mode))
  }
  $('minutes').onchange = event => {
    const duration = Math.max(1, Math.min(240, Math.round(+event.target.value || 1)))
    event.target.value = duration
    replace(newSession(task.mode, duration))
  }
  for (const btn of document.querySelectorAll('[data-preset-min]')) {
    btn.onclick = () => {
      if (task.end) return
      const duration = Math.max(1, Math.min(240, Number(btn.dataset.presetMin) || 25))
      replace(newSession(task.mode, duration))
      if (typeof playTactileClick === 'function') playTactileClick()
    }
  }
  $('begin').onclick = () => {
    stopBreathwork()
    if (task.end) {
      if (!remainingSeconds(task)) return draw()
      replace({...task, remaining:remainingSeconds(task), end:0})
    } else {
      replace({...task, end:Date.now() + task.remaining * 1000})
      $('session').close()
      setStillness(true)
    }
  }
  $('reset').onclick = () => replace(newSession(task.mode, task.duration))
  $('focus').onclick = $('time').onclick = () => {
    draw()
    renderFocusHistory()
    $('session').showModal()
  }
  draw()
  setInterval(draw, 1000)
}

if (typeof module !== 'undefined') {
  module.exports = {
    newSession,
    remainingSeconds,
    nextSession,
    timerText,
    BREATH_PATTERNS,
    breathPhaseAt,
    computeSevenDayStats
  }
}
