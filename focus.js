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

function setupFocus() {
  let task = read('focusTask', null)
  if (!['Focus', 'Break'].includes(task?.mode)) task = newSession()
  const modes = document.querySelectorAll('[data-mode]')
  const intention = $('intention')
  intention.value = read('intention', '')
  $('autoBreak').checked = read('autoBreak', false)
  $('autoBreak').onchange = () => save('autoBreak', $('autoBreak').checked)
  intention.oninput = () => { save('intention', intention.value); draw() }

  function replace(next) {
    task = next
    save('focusTask', task)
    draw()
  }

  function draw() {
    const remaining = remainingSeconds(task)
    if (task.end && !remaining) {
      announce(task.mode === 'Focus' ? 'Focus complete · Take a break' : 'Break complete')
      wake()
      return replace(nextSession(task, $('autoBreak').checked))
    }
    const text = timerText(remaining)
    const paused = !task.end && remaining < task.duration * 60
    const active = !!task.end || paused
    const label = task.mode + (paused ? ' · Paused' : '')
    $('time').textContent = active ? text : new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
    $('phase').textContent = active ? label : ''
    $('purpose').textContent = active && task.mode === 'Break' ? 'Take a breath.' : intention.value
    $('progress').hidden = !active
    $('progress').value = 1 - remaining / (task.duration * 60)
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
