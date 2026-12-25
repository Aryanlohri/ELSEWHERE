// Use wall-clock deadlines so background tabs and reloads keep time.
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

let stampTimer = 0
function loadFocusHistory() {
  const list = read('focusHistory', [])
  return Array.isArray(list) ? list : []
}

function recordFocusSession(task, intentionText) {
  const history = loadFocusHistory()
  const now = new Date()
  const entry = {
    date: now.toLocaleDateString('en-GB', {day:'numeric', month:'short'}),
    time: now.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'}),
    duration: task.duration,
    intention: intentionText || (task.duration + ' min focus'),
    city: typeof current !== 'undefined' && current ? current.city : '',
    scene: typeof visibleArt !== 'undefined' && visibleArt ? visibleArt.title : ''
  }
  history.unshift(entry)
  if (history.length > 50) history.length = 50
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
  if ($('historyTotal')) {
    $('historyTotal').textContent = history.length + ' · ' + totalMins + 'm total'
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
  const clock = typeof stationLocalTime === 'function' ? stationLocalTime(current.x) : ''
  el.textContent = [current.city, clock, current.name].filter(Boolean).join('  ·  ')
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

    // Hairline progress bar + glowing leading dot.
    $('progressWrap').hidden = !active
    $('progress').value = ratio
    if ($('progressDot')) $('progressDot').style.left = (ratio * 100).toFixed(2) + '%'

    // Minimalist SVG circular progress ring / breathing break cadence ring.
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
  $('begin').onclick = () => {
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
    $('session').showModal()
  }
  draw()
  setInterval(draw, 1000)
}

if (typeof module !== 'undefined') module.exports = {newSession, remainingSeconds, nextSession, timerText}
