// Minimalist Night-Earth Station Atlas rendered purely on canvas from station (x, y) coords.

const atlasState = {
  ready: false,
  hover: null,
  arc: null,
  list: [],
  raf: 0,
  width: 0,
  height: 0
}

function projectLonLat(lon, lat, w, h) {
  // Trim polar extremes slightly for a cleaner widescreen editorial framing.
  const x = ((lon + 180) / 360) * w
  const clampedLat = Math.max(-62, Math.min(78, lat))
  const y = ((78 - clampedLat) / 140) * h
  return [x, y]
}

function triggerAtlasArc(fromStation, toStation) {
  if (!fromStation || !toStation || fromStation === toStation) return
  if (fromStation.isTrack || toStation.isTrack) return
  atlasState.arc = {
    from: fromStation,
    to: toStation,
    start: performance.now()
  }
  recordAtlasTrail(toStation)
}

function recordAtlasTrail(station) {
  if (!station || station.isTrack || !Number.isFinite(station.x) || !Number.isFinite(station.y)) return
  let trail = read('atlasTrail', [])
  if (!Array.isArray(trail)) trail = []
  const last = trail[trail.length - 1]
  if (last && last.city === station.city && last.country === station.country) return
  trail.push({x:station.x, y:station.y, city:station.city, country:station.country})
  if (trail.length > 7) trail = trail.slice(trail.length - 7)
  save('atlasTrail', trail)
}

function drawAtlas(stationList) {
  const canvas = $('atlasCanvas')
  if (!canvas) return
  atlasState.list = stationList || stations
  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const dpr = Math.min(2, devicePixelRatio || 1)
  const w = Math.round(rect.width * dpr)
  const h = Math.round(rect.height * dpr)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  atlasState.width = rect.width
  atlasState.height = rect.height
  const g = canvas.getContext('2d')
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  const cw = rect.width
  const ch = rect.height
  g.clearRect(0, 0, cw, ch)

  const warm = getComputedStyle(document.body).getPropertyValue('--warm').trim() || '#ffd0af'
  const now = Date.now()

  // Subtle deep horizon gradient.
  const bg = g.createRadialGradient(cw * 0.5, ch * 0.45, 0, cw * 0.5, ch * 0.5, cw * 0.7)
  bg.addColorStop(0, 'rgba(255,255,255,0.035)')
  bg.addColorStop(1, 'rgba(4,6,14,0.32)')
  g.fillStyle = bg
  g.fillRect(0, 0, cw, ch)

  // Soft solar terminator glow (daylight hemisphere whisper).
  if (typeof subsolarPoint === 'function') {
    const sun = subsolarPoint(now)
    const [sx, sy] = projectLonLat(sun.lon, sun.lat, cw, ch)
    const glow = g.createRadialGradient(sx, sy, 0, sx, sy, cw * 0.34)
    glow.addColorStop(0, 'rgba(255,220,175,0.13)')
    glow.addColorStop(0.55, 'rgba(255,190,145,0.04)')
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = glow
    g.fillRect(0, 0, cw, ch)
    // Subtle sun dot on horizon.
    g.fillStyle = 'rgba(255,232,190,0.45)'
    g.beginPath()
    g.arc(sx, sy, 2.2, 0, Math.PI * 2)
    g.fill()
  }

  // Whisper-quiet latitude/longitude graticule.
  g.strokeStyle = 'rgba(255,255,255,0.045)'
  g.lineWidth = 1
  for (let lon = -120; lon <= 120; lon += 60) {
    const [x] = projectLonLat(lon, 0, cw, ch)
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ch); g.stroke()
  }
  for (const lat of [-30, 0, 30, 60]) {
    const [, y] = projectLonLat(0, lat, cw, ch)
    g.beginPath(); g.moveTo(0, y); g.lineTo(cw, y); g.stroke()
  }

  // Faint full constellation (all stations trace the world coastlines).
  const activeSet = new Set(atlasState.list)
  g.fillStyle = 'rgba(210,222,255,0.18)'
  for (let i = 0; i < stations.length; i++) {
    const s = stations[i]
    const [x, y] = projectLonLat(s.x, s.y, cw, ch)
    g.fillRect(x, y, 1.35, 1.35)
  }

  // Highlight filtered stations brightly.
  if (atlasState.list.length < stations.length) {
    g.fillStyle = warm
    g.globalAlpha = 0.72
    for (let i = 0; i < atlasState.list.length; i++) {
      const s = atlasState.list[i]
      const [x, y] = projectLonLat(s.x, s.y, cw, ch)
      g.beginPath()
      g.arc(x, y, 1.7, 0, Math.PI * 2)
      g.fill()
    }
    g.globalAlpha = 1
  }

  // Highlight saved favourites softly.
  for (const s of stations) {
    if (!favorites.has(s.url)) continue
    const [x, y] = projectLonLat(s.x, s.y, cw, ch)
    g.fillStyle = warm
    g.globalAlpha = 0.55
    g.beginPath()
    g.arc(x, y, 3.2, 0, Math.PI * 2)
    g.fill()
    g.globalAlpha = 1
  }

  // Faint persistent listening trail across the last few cities visited.
  const trail = read('atlasTrail', [])
  if (Array.isArray(trail) && trail.length > 1) {
    g.save()
    for (let i = 0; i < trail.length - 1; i++) {
      const a = trail[i], b = trail[i + 1]
      const [x1, y1] = projectLonLat(a.x, a.y, cw, ch)
      const [x2, y2] = projectLonLat(b.x, b.y, cw, ch)
      const mx = (x1 + x2) / 2
      const dist = Math.hypot(x2 - x1, y2 - y1)
      const my = Math.min(y1, y2) - Math.min(68, dist * 0.22)
      g.strokeStyle = warm
      g.lineWidth = 0.9
      g.globalAlpha = 0.14 + (i / trail.length) * 0.28
      g.setLineDash([3, 4])
      g.beginPath()
      g.moveTo(x1, y1)
      g.quadraticCurveTo(mx, my, x2, y2)
      g.stroke()
    }
    g.setLineDash([])
    g.restore()
  }

  // Curved arc from previous station to tuned station.
  let needsLoop = false
  if (atlasState.arc) {
    const age = (performance.now() - atlasState.arc.start) / 1400
    if (age < 1.8) {
      needsLoop = true
      const [x1, y1] = projectLonLat(atlasState.arc.from.x, atlasState.arc.from.y, cw, ch)
      const [x2, y2] = projectLonLat(atlasState.arc.to.x, atlasState.arc.to.y, cw, ch)
      const mx = (x1 + x2) / 2
      const dist = Math.hypot(x2 - x1, y2 - y1)
      const my = Math.min(y1, y2) - Math.min(90, dist * 0.28)
      const drawT = Math.min(1, age)
      const alpha = age < 1 ? 0.85 : Math.max(0, 0.85 * (1 - (age - 1) / 0.8))
      g.save()
      g.strokeStyle = warm
      g.lineWidth = 1.35
      g.globalAlpha = alpha
      g.beginPath()
      g.moveTo(x1, y1)
      const steps = 28
      for (let i = 1; i <= steps * drawT; i++) {
        const u = i / steps
        const inv = 1 - u
        const px = inv * inv * x1 + 2 * inv * u * mx + u * u * x2
        const py = inv * inv * y1 + 2 * inv * u * my + u * u * y2
        g.lineTo(px, py)
      }
      g.stroke()
      g.restore()
    } else {
      atlasState.arc = null
    }
  }

  // Active tuned station beacon.
  if (current) {
    const [cx, cy] = projectLonLat(current.x, current.y, cw, ch)
    const pulse = (performance.now() % 2200) / 2200
    const glow = g.createRadialGradient(cx, cy, 0, cx, cy, 16)
    glow.addColorStop(0, warm)
    glow.addColorStop(1, 'rgba(255,208,175,0)')
    g.globalAlpha = 0.55
    g.fillStyle = glow
    g.fillRect(cx - 16, cy - 16, 32, 32)
    g.globalAlpha = (1 - pulse) * 0.6
    g.strokeStyle = warm
    g.lineWidth = 1
    g.beginPath()
    g.arc(cx, cy, 4 + pulse * 14, 0, Math.PI * 2)
    g.stroke()
    g.globalAlpha = 1
    g.fillStyle = '#fff9f2'
    g.beginPath()
    g.arc(cx, cy, 2.9, 0, Math.PI * 2)
    g.fill()
    if (document.body.dataset.state === 'playing' || $('directory').open) needsLoop = true
  }

  // Hovered station ring.
  if (atlasState.hover && activeSet.has(atlasState.hover)) {
    const [hx, hy] = projectLonLat(atlasState.hover.x, atlasState.hover.y, cw, ch)
    g.strokeStyle = '#fff9f2'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(hx, hy, 5.5, 0, Math.PI * 2)
    g.stroke()
  }

  cancelAnimationFrame(atlasState.raf)
  if (needsLoop && $('directory').open && !$('atlasWrap').hidden) {
    atlasState.raf = requestAnimationFrame(() => drawAtlas(atlasState.list))
  }
}

function findNearestAtlasStation(clientX, clientY) {
  const canvas = $('atlasCanvas')
  if (!canvas) return null
  const rect = canvas.getBoundingClientRect()
  const mx = clientX - rect.left
  const my = clientY - rect.top
  let best = null, bestDist = 18
  for (const s of atlasState.list) {
    const [x, y] = projectLonLat(s.x, s.y, rect.width, rect.height)
    const d = Math.hypot(mx - x, my - y)
    if (d < bestDist) {
      bestDist = d
      best = s
    }
  }
  return best
}

function setupAtlas() {
  const canvas = $('atlasCanvas')
  const tip = $('atlasTip')
  if (!canvas || atlasState.ready) return
  atlasState.ready = true

  canvas.onpointermove = e => {
    const hit = findNearestAtlasStation(e.clientX, e.clientY)
    if (hit !== atlasState.hover) {
      atlasState.hover = hit
      drawAtlas(atlasState.list)
    }
    if (!hit) {
      tip.hidden = true
      canvas.style.cursor = 'crosshair'
      return
    }
    canvas.style.cursor = 'pointer'
    const phase = solarPhase(hit.y, hit.x)
    tip.hidden = false
    tip.innerHTML = '<b></b><span class="tip-place"></span><span class="tip-solar"></span>'
    tip.querySelector('b').textContent = hit.name
    tip.querySelector('.tip-place').textContent = [hit.city, hit.country].filter(Boolean).join(', ')
    tip.querySelector('.tip-solar').textContent = phase.clock + ' · ' + phase.label
    const rect = canvas.getBoundingClientRect()
    const left = Math.max(12, Math.min(rect.width - 210, e.clientX - rect.left + 12))
    const top = Math.max(12, e.clientY - rect.top - 48)
    tip.style.left = left + 'px'
    tip.style.top = top + 'px'
  }
  canvas.onpointerleave = () => {
    atlasState.hover = null
    tip.hidden = true
    drawAtlas(atlasState.list)
  }
  canvas.onclick = e => {
    const hit = findNearestAtlasStation(e.clientX, e.clientY)
    if (!hit) return
    const previous = current
    queue = atlasState.list.length > 1 ? atlasState.list : stations
    triggerAtlasArc(previous, hit)
    $('directory').close()
    tune(hit)
  }
}
