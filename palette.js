// Atmosphere Command Palette (Ctrl+K / Cmd+K) — instant fuzzy launcher across
// scenes, Escapes, weather, visualizers, breathwork, quotes, actions, and 4,648 stations.

let paletteItems = []
let paletteIdx = 0

function buildPaletteCommands() {
  const cmds = []
  // User-saved Custom Rooms ("My Rooms") appear right at the top of ⌘K!
  const savedRooms = read('customRooms', [])
  if (Array.isArray(savedRooms)) {
    for (const room of savedRooms) {
      cmds.push({
        group:'My Room',
        label: room.name,
        sub: [room.scene, room.weather, room.viz].filter(Boolean).join(' · '),
        run:() => applyVibeState(room, 'Room · ' + room.name)
      })
    }
  }
  cmds.push(
    // Quick Actions
    {group:'Actions', label:'Drift to Night', sub:'Teleport to a city in night or golden hour', run:() => driftToNight()},
    {group:'Actions', label:'Toggle Stillness', sub:'Minimal clock & ambient view (S)', run:() => $('still').click()},
    {group:'Actions', label:'Open Focus Timer', sub:'Start a deep focus session (F)', run:() => $('focus').click()},
    {group:'Actions', label:'Guided Breathwork · Box (4-4-4-4)', sub:'Serene expanding breathing ring', run:() => startBreathwork('box')},
    {group:'Actions', label:'Guided Breathwork · Calm (4-7-8)', sub:'Deep wind-down breathing', run:() => startBreathwork('calm')},
    {group:'Actions', label:'Next Quote', sub:'Draw an unseen quote from Corner Whisper', run:() => $('quoteText')?.click()},
    {group:'Actions', label:'Open Music (Audius + Archive)', sub:'Fast Audius streams + verified Archive catalog', run:() => { setDirectoryView('archive'); $('directory').showModal() }},
    {group:'Actions', label:'Open Night-Earth Atlas', sub:'Interactive dotted world station map', run:() => { setDirectoryView('atlas'); $('directory').showModal() }},
    {group:'Actions', label:'Open Spotify Dock', sub:'Play your Spotify playlist link', run:() => { setDirectoryView('spotify'); $('directory').showModal() }},
    {group:'Actions', label:'Import Local Audio Files', sub:'Drop MP3/WAV/FLAC/M4A directly', run:() => $('localFileInput')?.click()},
    {group:'Actions', label:'Toggle Auto-Drift Scenes', sub:'Cycle 4K scenes every 5 minutes', run:() => setAutoDriftScenes(!read('autoDriftScenes', false))},
    {group:'Actions', label:'Copy Shareable Vibe Link', sub:'Copy URL with current scene, weather, viz & mix', run:() => copyVibeLink()},
    {group:'Actions', label:'Toggle Tape Warmth', sub:'Gentle analog low-pass tone filter (Audius/local)', run:() => { const cb = $('tapeWarmth'); if (cb) { cb.checked = !cb.checked; cb.dispatchEvent(new Event('change')) } }},
    {group:'Actions', label:'Toggle All Ambience', sub:'Play or pause all 3 scene soundscape layers', run:() => typeof toggleAllAmbience === 'function' && toggleAllAmbience()},
    {group:'Actions', label:'Replay Opening Intro', sub:'Watch the astrolabe loading curtain again', run:() => location.reload()},
    {group:'Actions', label:'Toggle Fullscreen Wall Mode', sub:'Immersive full-monitor frame (M)', run:() => toggleFullscreen()},
    {group:'Actions', label:'Keyboard Shortcuts', sub:'Show minimal cheatsheet (?)', run:() => openShortcuts()},
    {group:'Actions', label:'Sleep Timer · 15 min', sub:'Smooth 20s fade-out', run:() => setSleepTimer(15)},
    {group:'Actions', label:'Sleep Timer · 30 min', sub:'Smooth 20s fade-out', run:() => setSleepTimer(30)},
    {group:'Actions', label:'Sleep Timer · 60 min', sub:'Smooth 20s fade-out', run:() => setSleepTimer(60)},
    {group:'Actions', label:'Sleep Timer · Off', sub:'Cancel active sleep timer', run:() => setSleepTimer(0)}
  )

  // Curated Escape Presets
  for (const [key, label] of [
    ['study', 'Escape · Rainy Study'],
    ['tokyo', 'Escape · Midnight Tokyo'],
    ['train', 'Escape · Last Train Home'],
    ['cafe',  'Escape · Corner Café']
  ]) {
    cmds.push({
      group:'Escapes',
      label,
      sub:'Scene + ambient mix + soundtrack + quote mood',
      run:() => document.querySelector(`[data-escape="${key}"]`)?.click()
    })
  }

  // Visualizer Modes
  for (const [id, name] of [['horizon','Horizon Ribbon'],['orbital','Orbital Ring'],['aurora','Aurora Sky'],['off','Off']]) {
    cmds.push({
      group:'Visualizer',
      label:'Visualizer · ' + name,
      sub:'Audio-reactive canvas layer (V)',
      run:() => setVizMode(id)
    })
  }

  // Weather Modes
  for (const w of ['auto','clear','rain','fog','snow']) {
    cmds.push({
      group:'Weather',
      label:'Weather · ' + w.charAt(0).toUpperCase() + w.slice(1),
      sub:'Override live atmospheric overlay',
      run:() => document.querySelector(`[data-weather="${w}"]`)?.click()
    })
  }

  // Lighting Modes
  for (const [id, label] of [['scene','Scene Default'],['sync','Sky Sync (Station Solar Time)'],['dusk','Dusk'],['night','Night']]) {
    cmds.push({
      group:'Lighting',
      label:'Lighting · ' + label,
      sub:'Ambient color grade overlay',
      run:() => document.querySelector(`[data-grade="${id}"]`)?.click()
    })
  }

  // All 13 4K / Live Scenes
  if (typeof illustrations !== 'undefined') {
    for (const art of illustrations) {
      cmds.push({
        group:'Scenes',
        label: art.title,
        sub: [art.res, art.subtitle].filter(Boolean).join(' · '),
        run:() => displayArt(art)
      })
    }
  }
  return cmds
}

function renderPaletteResults(query) {
  const host = $('paletteResults')
  if (!host) return
  const q = normalize(String(query || '').trim())
  const base = buildPaletteCommands()
  let matches = q
    ? base.filter(c => normalize(c.group + ' ' + c.label + ' ' + c.sub).includes(q))
    : base

  // Append top matching radio stations when searching.
  if (q.length >= 2) {
    const stationHits = []
    for (let i = 0; i < stations.length && stationHits.length < 8; i++) {
      if (terms[i].includes(q)) {
        const s = stations[i]
        stationHits.push({
          group:'Station',
          label: s.name,
          sub: [s.city, s.country].filter(Boolean).join(', '),
          run:() => { queue = stations; tune(s) }
        })
      }
    }
    matches = [...matches.slice(0, 14), ...stationHits]
  } else {
    matches = matches.slice(0, 30)
  }

  paletteItems = matches
  paletteIdx = 0
  host.replaceChildren()
  if (!matches.length) {
    const empty = document.createElement('div')
    empty.className = 'empty-msg'
    empty.textContent = 'No matching commands or stations'
    host.append(empty)
    return
  }
  matches.forEach((item, i) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'palette-item'
    btn.setAttribute('aria-selected', String(i === 0))
    const left = document.createElement('div')
    const title = document.createElement('span')
    title.textContent = item.label
    const sub = document.createElement('small')
    sub.textContent = item.sub || ''
    left.append(title, sub)
    const tag = document.createElement('i')
    tag.textContent = item.group
    btn.append(left, tag)
    btn.onmouseenter = () => selectPaletteIdx(i)
    btn.onclick = () => {
      $('commandPalette').close()
      item.run()
    }
    host.append(btn)
  })
}

function selectPaletteIdx(idx) {
  if (!paletteItems.length) return
  paletteIdx = (idx + paletteItems.length) % paletteItems.length
  const nodes = $('paletteResults').querySelectorAll('.palette-item')
  nodes.forEach((n, i) => {
    n.setAttribute('aria-selected', String(i === paletteIdx))
    if (i === paletteIdx) n.scrollIntoView({block:'nearest'})
  })
}

function openCommandPalette() {
  const dlg = $('commandPalette')
  if (!dlg) return
  volumePanel(false)
  if (!dlg.open) {
    $('paletteInput').value = ''
    renderPaletteResults('')
    dlg.showModal()
    $('paletteInput').focus()
  }
}

function setupCommandPalette() {
  const dlg = $('commandPalette')
  const input = $('paletteInput')
  if (!dlg || !input) return
  input.oninput = () => renderPaletteResults(input.value)
  input.onkeydown = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); selectPaletteIdx(paletteIdx + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); selectPaletteIdx(paletteIdx - 1) }
    else if (e.key === 'Enter' && paletteItems[paletteIdx]) {
      e.preventDefault()
      e.stopPropagation()
      const target = paletteItems[paletteIdx]
      dlg.close()
      requestAnimationFrame(() => target.run())
    }
  }
  if ($('cmdBtn')) $('cmdBtn').onclick = openCommandPalette
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (dlg.open) dlg.close()
      else openCommandPalette()
    }
  })
}
