// Work in illustration coordinates so the effects follow object-fit: cover.
// Includes pointer parallax, wet-glass beads, interactive ripples, and the
// procedural parallax "Midnight Skyline" lofi cityscape.

const painters = {}
const motes = Array.from({length:640}, () => [Math.random(), Math.random(), Math.random()])
const glassDrops = Array.from({length:48}, (_, i) => ({
  x: (i * 0.6180339887) % 1,
  y: Math.random(),
  speed: 0.018 + Math.random() * 0.042,
  size: 1.1 + Math.random() * 2.2,
  phase: Math.random() * Math.PI * 2,
  trail: 18 + Math.random() * 44
}))
const ripples = []
const embers = []
const shootingStars = []
const lanterns = []
let nextShootingStar = 14 + Math.random() * 18
const NIGHT_SKY_SCENES = new Set(['skyline','nightdrive','waters','train','konbini','backstreet','tower'])
const FIREFLY_SCENES = new Set(['cornercafe','backstreet','cloud','waters'])
window.vizMode = read('vizMode', 'horizon')
window.fftBins = null

function spawnShootingStar(t, fromX) {
  shootingStars.push({
    x: fromX ?? (220 + Math.random() * 980),
    y: 45 + Math.random() * 165,
    vx: 380 + Math.random() * 210,
    vy: 115 + Math.random() * 75,
    t,
    life: 0.9 + Math.random() * 0.45
  })
}

function spawnWelcomeRipples() {
  if (!motionAllowed()) return
  const now = performance.now() / 1000
  for (let i = 0; i < 3; i++) {
    ripples.push({
      x: 340 + Math.random() * 920,
      y: 720 + Math.random() * 140,
      t: now + i * 0.28
    })
  }
  if (ripples.length > 12) ripples.splice(0, ripples.length - 12)
}

function spawnLantern(sx, sy, t) {
  lanterns.push({
    x: sx,
    y: sy,
    vx: (Math.random() - 0.5) * 14,
    vy: -24 - Math.random() * 18,
    phase: Math.random() * Math.PI * 2,
    t,
    life: 9 + Math.random() * 5
  })
  if (lanterns.length > 14) lanterns.shift()
}

// Double-click open backdrop to release a shooting star or floating paper lantern!
document.addEventListener('dblclick', e => {
  if (e.target.closest('header,footer,dialog,button,input,aside')) return
  if (!visibleArt || !motionAllowed()) return
  const now = performance.now() / 1000
  if (NIGHT_SKY_SCENES.has(visibleArt.id) && e.clientY < innerHeight * 0.55) {
    spawnShootingStar(now, (e.clientX / (innerWidth || 1)) * 1200)
  } else {
    const {width, focalX = 0.5} = visibleArt
    const scale = Math.max(innerWidth / width, innerHeight / 900)
    const ox = (innerWidth - width * scale) * focalX
    const oy = (innerHeight - 900 * scale) / 2
    spawnLantern((e.clientX - ox) / scale, (e.clientY - oy) / scale, now)
  }
}, {passive:true})

// Smooth pointer parallax state.
let targetPX = 0, targetPY = 0, px = 0, py = 0, pointerVelX = 0, pointerVelY = 0
document.addEventListener('pointermove', e => {
  const w = innerWidth || 1, h = innerHeight || 1
  const nx = (e.clientX / w - 0.5) * 2
  const ny = (e.clientY / h - 0.5) * 2
  pointerVelX = (nx - targetPX) * 24
  pointerVelY = (ny - targetPY) * 24
  targetPX = nx
  targetPY = ny
}, {passive:true})

function resetArtParallax() {
  pointerVelX *= 0.2
  pointerVelY *= 0.2
}

// Click/tap backdrop ripples & gentle sparks.
document.addEventListener('pointerdown', e => {
  if (e.target.closest('header,footer,dialog,button,input')) return
  if (!visibleArt || !motionAllowed()) return
  const {width, focalX = 0.5} = visibleArt
  const scale = Math.max(innerWidth / width, innerHeight / 900)
  const ox = (innerWidth - width * scale) * focalX
  const oy = (innerHeight - 900 * scale) / 2
  const sx = (e.clientX - ox) / scale
  const sy = (e.clientY - oy) / scale
  const now = performance.now() / 1000
  if (['waters','ramen','skyline','konbini','neonalley','cornercafe','backstreet','cyberyard'].includes(visibleArt.id)) {
    ripples.push({x:sx, y:sy, t:now})
    if (ripples.length > 10) ripples.shift()
  } else {
    for (let i = 0; i < 6; i++) {
      embers.push({
        x: sx + (Math.random() - 0.5) * 18,
        y: sy + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 22,
        vy: -16 - Math.random() * 28,
        t: now,
        life: 1.6 + Math.random() * 1.4
      })
    }
    if (embers.length > 48) embers.splice(0, embers.length - 48)
  }
}, {passive:true})

function halo(g, x, y, r, color, alpha) {
  const fill = g.createRadialGradient(x, y, 0, x, y, r)
  fill.addColorStop(0, color)
  fill.addColorStop(1, color + '00')
  g.globalAlpha = alpha
  g.fillStyle = fill
  g.fillRect(x - r, y - r, r * 2, r * 2)
  g.globalAlpha = 1
}

function animateAtmosphere() {
  const canvas = $('atmosphere'), g = canvas.getContext('2d')
  let last = 0, empty = true
  function frame(ms) {
    requestAnimationFrame(frame)
    const enabled = visibleArt && motionAllowed() && !document.hidden
    if ((!enabled && empty) || ms - last < (document.body.classList.contains('still') ? 42 : 30)) return
    last = ms
    const d = Math.min(1.4, devicePixelRatio || 1)
    const w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    g.clearRect(0, 0, w, h)
    empty = !enabled
    if (empty) return

    // Ease pointer parallax & velocity decay.
    px += (targetPX - px) * 0.06
    py += (targetPY - py) * 0.06
    pointerVelX *= 0.92
    pointerVelY *= 0.92

    const {width, focalX = .5} = visibleArt
    const id = visibleArt.id, t = ms / 1000
    const swayY = id === 'train' ? Math.sin(t * 2.15) * 1.6 + Math.sin(t * 5.7) * 0.45 : 0

    // Apply matching opposite parallax shift to backdrop image(s).
    const baseZoom = visibleArt.zoom || 1.032
    const imgs = $('backdrop').querySelectorAll('img')
    for (const img of imgs) {
      const shiftX = (-px * 11).toFixed(2)
      const shiftY = (-py * 7 + swayY).toFixed(2)
      img.style.transform = `translate3d(${shiftX}px,${shiftY}px,0) scale(${baseZoom})`
    }

    // Smooth crossfade alpha when switching scenes.
    const fadeAge = (ms - (typeof artFadeStart === 'number' ? artFadeStart : 0)) / 900
    const sceneAlpha = visibleArt.procedural ? 1 : Math.min(1, Math.max(0.18, fadeAge))

    const scale = Math.max(w / width, h / 900) * 1.028
    g.save()
    g.globalAlpha = sceneAlpha
    g.setTransform(
      scale, 0, 0, scale,
      (w - width * scale) * focalX + px * 8 * d,
      (h - 900 * scale) / 2 + py * 5 * d + swayY * d
    )
    painters[id]?.(g, t)
    painters.weather?.(g, t, id, effect())
    drawSkyMagic(g, t, id)
    drawInteractiveParticles(g, t)
    grain(g, t)
    g.restore()

    // Viewport-space living visualizers (Horizon / Orbital / Aurora) + Stillness glass touch halo.
    drawAmbientVisualizer(g, w, h, d, t)
  }
  requestAnimationFrame(frame)
}
animateAtmosphere()

function drawSkyMagic(g, t, id) {
  // Rare automatic shooting stars across night skies.
  if (NIGHT_SKY_SCENES.has(id) && t > nextShootingStar) {
    spawnShootingStar(t)
    nextShootingStar = t + 18 + Math.random() * 34
  }
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const s = shootingStars[i]
    const age = (t - s.t) / s.life
    if (age >= 1) { shootingStars.splice(i, 1); continue }
    const x = s.x + s.vx * (t - s.t)
    const y = s.y + s.vy * (t - s.t)
    const tailLen = 95 + 55 * Math.sin(age * Math.PI)
    const norm = Math.hypot(s.vx, s.vy)
    const tx = x - (s.vx / norm) * tailLen
    const ty = y - (s.vy / norm) * tailLen
    const alpha = Math.sin(age * Math.PI) * 0.85
    g.save()
    const grad = g.createLinearGradient(tx, ty, x, y)
    grad.addColorStop(0, 'rgba(255,245,228,0)')
    grad.addColorStop(1, `rgba(255,248,234,${alpha.toFixed(3)})`)
    g.strokeStyle = grad
    g.lineWidth = 1.9
    g.lineCap = 'round'
    g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke()
    halo(g, x, y, 8, '#fff7e6', alpha * 0.8)
    g.restore()
  }
  // Floating warm wish lanterns summoned by double-clicking.
  for (let i = lanterns.length - 1; i >= 0; i--) {
    const l = lanterns[i]
    const age = (t - l.t) / l.life
    if (age >= 1) { lanterns.splice(i, 1); continue }
    const lx = l.x + l.vx * (t - l.t) + Math.sin(t * 0.8 + l.phase) * 18
    const ly = l.y + l.vy * (t - l.t)
    const fade = Math.sin(age * Math.PI)
    const scale = 1 - age * 0.45
    g.save()
    g.globalCompositeOperation = 'screen'
    halo(g, lx, ly, 36 * scale, '#ffab5e', 0.34 * fade)
    g.globalAlpha = 0.85 * fade
    g.fillStyle = '#ffe2ab'
    g.beginPath()
    g.roundRect(lx - 5 * scale, ly - 7 * scale, 10 * scale, 13 * scale, 3 * scale)
    g.fill()
    g.restore()
  }
  // Gentle drifting fireflies along outdoor edges.
  if (FIREFLY_SCENES.has(id)) {
    g.save()
    g.globalCompositeOperation = 'screen'
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? 0.08 + (i * 0.017) % 0.24 : 0.68 + (i * 0.019) % 0.24
      const fx = side * 1600 + Math.sin(t * 0.42 + i * 2.1) * 34
      const fy = 430 + ((i * 83) % 340) + Math.cos(t * 0.38 + i * 1.7) * 26
      const glow = Math.pow(0.5 + 0.5 * Math.sin(t * (1.1 + (i % 4) * 0.25) + i * 3.1), 3)
      if (glow > 0.08) halo(g, fx, fy, 10 + 10 * glow, '#ffe69e', 0.42 * glow)
    }
    g.restore()
  }
}

function drawAmbientVisualizer(g, w, h, d, t) {
  const mode = window.vizMode || 'horizon'
  const playing = document.body.dataset.state === 'playing'
  const warm = getComputedStyle(document.documentElement).getPropertyValue('--warm').trim() || '#ffd0af'
  const energy = typeof window.audioEnergy === 'number' ? window.audioEnergy : 0
  const liveFFT = Array.isArray(window.fftBins) && window.fftBins.length > 0 && document.body.classList.contains('fft-live')

  // Subtle backlit glass touch halo following cursor in Stillness mode.
  if (document.body.classList.contains('still')) {
    const cx = (px * 0.5 + 0.5) * w
    const cy = (py * 0.5 + 0.5) * h
    halo(g, cx, cy, 180 * d, '#fff2df', 0.045)
  }

  if (mode === 'off') return
  const strength = playing ? (liveFFT ? (0.42 + energy * 0.85) : 0.38) : 0.12

  if (mode === 'horizon') {
    // Whisper-soft undulating frequency horizon ribbon behind the capsule player.
    g.save()
    g.globalCompositeOperation = 'screen'
    const baseY = h - 42 * d
    for (let layer = 0; layer < 2; layer++) {
      g.beginPath()
      const steps = 48
      for (let i = 0; i <= steps; i++) {
        const u = i / steps
        const env = Math.sin(u * Math.PI)
        const bin = liveFFT ? (window.fftBins[Math.floor(u * (window.fftBins.length - 1))] || 0) : 0
        const wave = Math.sin(u * (7 + layer * 3) + t * (1.35 + layer * 0.45)) * 0.5 +
                     Math.cos(u * (12 - layer * 2) - t * 0.9) * 0.35
        const amp = (10 + layer * 8 + bin * 44) * d * strength * env
        const x = u * w
        const y = baseY - Math.abs(wave * amp) - (layer === 0 ? 4 * d * env : 0)
        if (i === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.strokeStyle = layer === 0 ? warm : '#a8c8ff'
      g.globalAlpha = (layer === 0 ? 0.36 : 0.18) * (playing ? 1 : 0.55)
      g.lineWidth = (layer === 0 ? 1.8 : 1.1) * d
      g.shadowColor = layer === 0 ? warm : '#a8c8ff'
      g.shadowBlur = 14 * d
      g.stroke()
    }
    g.restore()
  } else if (mode === 'orbital') {
    // Delicate celestial vinyl/sonar rings orbiting center viewport.
    g.save()
    g.globalCompositeOperation = 'screen'
    const cx = w * 0.5, cy = h * 0.5
    const baseR = Math.min(w, h) * 0.23
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const pulse = Math.sin(t * (0.9 + rIdx * 0.28) + rIdx * 2.1) * 6 * d
      const r = baseR + rIdx * 36 * d + pulse + energy * (18 + rIdx * 10) * d
      g.beginPath()
      const segs = 72
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2
        const bin = liveFFT ? (window.fftBins[i % window.fftBins.length] || 0) : 0
        const wobble = (Math.sin(a * (5 + rIdx) + t * 1.4) * 3 + bin * 18) * d * strength
        const pxR = cx + Math.cos(a) * (r + wobble)
        const pyR = cy + Math.sin(a) * (r + wobble)
        if (i === 0) g.moveTo(pxR, pyR)
        else g.lineTo(pxR, pyR)
      }
      g.closePath()
      g.strokeStyle = rIdx === 1 ? '#b8d4ff' : warm
      g.globalAlpha = (0.20 - rIdx * 0.045) * (playing ? 1.15 : 0.45)
      g.lineWidth = 1.2 * d
      g.stroke()
    }
    g.restore()
  } else if (mode === 'aurora') {
    // Slow translucent northern-lights ribbons drifting across the upper sky.
    g.save()
    g.globalCompositeOperation = 'screen'
    for (let band = 0; band < 3; band++) {
      const topY = h * (0.04 + band * 0.05)
      const bandH = h * (0.24 + band * 0.04)
      g.beginPath()
      const steps = 42
      for (let i = 0; i <= steps; i++) {
        const u = i / steps
        const drift = Math.sin(u * 4.5 + t * (0.28 + band * 0.09) + band * 1.8) * 38 * d
        const x = u * w
        const y = topY + bandH * 0.4 + drift - energy * 16 * d * Math.sin(u * Math.PI)
        if (i === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      for (let i = steps; i >= 0; i--) {
        const u = i / steps
        const drift = Math.cos(u * 3.8 + t * 0.22 + band) * 34 * d
        g.lineTo(u * w, topY + bandH + drift)
      }
      g.closePath()
      const grad = g.createLinearGradient(0, topY, 0, topY + bandH)
      const col = band === 0 ? warm : band === 1 ? '#72f0d4' : '#96a8ff'
      grad.addColorStop(0, 'rgba(0,0,0,0)')
      grad.addColorStop(0.5, col)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = grad
      g.globalAlpha = (0.065 + energy * 0.065) * (playing ? 1.15 : 0.72)
      g.fill()
    }
    g.restore()
  }
}

function drawInteractiveParticles(g, t) {
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i]
    const age = (t - r.t) / 1.8
    if (age < 0) continue
    if (age >= 1) { ripples.splice(i, 1); continue }
    g.save()
    for (let k = 0; k < 2; k++) {
      const p = age - k * 0.22
      if (p <= 0 || p >= 1) continue
      g.strokeStyle = visibleArt?.id === 'ramen' ? '#ffd3a8' : '#c8e6ff'
      g.globalAlpha = 0.42 * (1 - p)
      g.lineWidth = 1.25
      g.beginPath()
      g.ellipse(r.x, r.y, 4 + 62 * p, 2 + 13 * p, 0, 0, Math.PI * 2)
      g.stroke()
    }
    g.restore()
  }
  for (let i = embers.length - 1; i >= 0; i--) {
    const e = embers[i]
    const age = (t - e.t) / e.life
    if (age >= 1) { embers.splice(i, 1); continue }
    const x = e.x + e.vx * (t - e.t) + Math.sin(t * 3 + i) * 6
    const y = e.y + e.vy * (t - e.t)
    halo(g, x, y, 6 + 6 * (1 - age), '#ffdfa8', 0.48 * Math.sin(age * Math.PI))
  }
}

function windowMask(g, id) {
  g.beginPath()
  if (id === 'tower') {
    g.moveTo(53,0); g.lineTo(605,0); g.lineTo(605,693); g.lineTo(543,696)
    g.lineTo(510,656); g.lineTo(491,608); g.lineTo(474,597)
    g.bezierCurveTo(530,520,447,500,417,524)
    g.bezierCurveTo(367,487,310,545,343,594)
    g.lineTo(312,660); g.lineTo(280,694); g.lineTo(237,694)
    g.lineTo(241,559); g.lineTo(53,539); g.closePath()
    g.moveTo(642,0); g.lineTo(1168,0); g.lineTo(1168,485)
    g.lineTo(1110,490); g.lineTo(1110,698); g.lineTo(912,698)
    g.lineTo(751,673); g.lineTo(667,690); g.lineTo(642,655); g.closePath()
    g.rect(1293,0,147,484)
  } else if (id === 'library') {
    g.moveTo(484,665); g.lineTo(484,200)
    g.bezierCurveTo(484,-120,1153,-120,1153,200); g.lineTo(1153,665)
  } else if (id === 'train') {
    g.roundRect(221,244,1155,348,24)
  } else {
    return
  }
  g.clip()
}

function drawWetGlassBeads(g, t, width, alphaScale = 1) {
  g.save()
  for (const drop of glassDrops) {
    const stutter = 0.55 + 0.45 * Math.sin(t * 1.4 + drop.phase)
    const y = ((drop.y + t * drop.speed * (0.72 + 0.28 * stutter)) % 1.15 - 0.08) * 900
    const x = drop.x * width + Math.sin(y * 0.025 + drop.phase) * 3.5
    // Soft wet vertical trail.
    const grad = g.createLinearGradient(x, y - drop.trail, x, y)
    grad.addColorStop(0, 'rgba(215,232,255,0)')
    grad.addColorStop(1, `rgba(215,232,255,${(0.24 * alphaScale).toFixed(3)})`)
    g.strokeStyle = grad
    g.lineWidth = drop.size * 0.65
    g.beginPath()
    g.moveTo(x - Math.sin((y - drop.trail) * 0.025 + drop.phase) * 1.2, y - drop.trail)
    g.lineTo(x, y)
    g.stroke()
    // Luminous bead highlight.
    g.fillStyle = `rgba(236,246,255,${(0.55 * alphaScale).toFixed(3)})`
    g.beginPath()
    g.ellipse(x, y, drop.size * 0.85, drop.size * 1.2, 0, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
}

painters.weather = (g, t, id, weather) => {
  g.save()
  windowMask(g, id)
  if (weather === 'fog' || weather === 'cloud') {
    for (let i = 0; i < 6; i++) {
      halo(g, (t * 12 + i * 440) % 2400 - 400, 530 + 140 * Math.cos(i), 565, '#cedbeb', weather === 'fog' ? .32 : .085)
    }
    if (weather === 'fog') {
      const fogBand = g.createLinearGradient(0, 380, 0, 900)
      fogBand.addColorStop(0, 'rgba(206,219,235,0)')
      fogBand.addColorStop(0.65, 'rgba(186,204,226,0.16)')
      fogBand.addColorStop(1, 'rgba(18,24,38,0.20)')
      g.fillStyle = fogBand
      g.fillRect(-60, 380, 1720, 520)
    }
  }
  if (weather === 'snow') {
    g.fillStyle = '#fff9e9'
    for (const [a, b, z] of motes) {
      g.globalAlpha = .22 + .65 * z
      g.beginPath()
      g.arc(a * 1600 + 26 * Math.sin(t * .74 + b * 80), (b + t * (.04 + .075 * z)) % 1 * 900, .5 + z * z * 2.6, 0, 7)
      g.fill()
    }
  }
  if (weather === 'rain') {
    const baked = !!visibleArt?.bakedRain
    if (!baked) {
      g.lineWidth = id === 'skyline' ? .95 : 1.1
      const density = .75 + .14 * Math.sin(t * .125) + .11 * Math.cos(t * .307)
      let count = 0
      for (const [a, b, z] of motes) {
        if (++count > motes.length * density) break
        const y = (b + t * (.65 + z * .53)) % 1 * 980 - 55
        const x = a * 1680 - 40 + y * .024
        // Warm lantern-tinted rain near Midnight Ramen's eaves.
        const nearLantern = id === 'ramen' && y > 240 && y < 600 && x > 310 && x < 1290
        g.strokeStyle = nearLantern ? '#ffd4a6' : '#d4e5ff'
        g.globalAlpha = nearLantern ? .12 + .34 * z * z : .07 + .34 * z * z
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + .9, y + 8 + z * z * 33)
        g.stroke()
        if ((id === 'ramen' || id === 'skyline') && z < .22) {
          const p = (t * 1.8 + z * 28) % 1
          g.globalAlpha = (id === 'ramen' ? .26 : .22) * (1 - p)
          g.strokeStyle = id === 'ramen' ? '#ffcfaa' : '#b8d7ff'
          g.beginPath()
          g.ellipse(a * 1600, (id === 'ramen' ? 756 : 785) + b * 115, 2 + 14 * p, 1 + 1.8 * p, 0, 0, 7)
          g.stroke()
        }
      }
    } else if (id === 'konbini') {
      // Angle-matched subtle drifting rain mist so painted-in downpour breathes
      // naturally without ever creating conflicting double streaks.
      g.save()
      for (let i = 0; i < 6; i++) {
        const y = ((t * 0.24 + i / 6) % 1) * 1100 - 150
        const x = 320 + i * 210 + y * 0.14
        halo(g, x, y, 220, '#d8eeff', 0.032)
      }
      g.restore()
    } else if (id === 'cornercafe') {
      // Soft ambient street mist drifting across the corner bistro.
      for (let i = 0; i < 4; i++) {
        halo(g, (t * 14 + i * 480) % 2200 - 300, 560 + 48 * Math.sin(i * 1.8), 320, '#cbe2ee', 0.038)
      }
    }
    // Realistic condensation droplets sliding down indoor window glass.
    if (id === 'tower') drawWetGlassBeads(g, t, 1440, 0.92)
    else if (id === 'library') drawWetGlassBeads(g, t, 1600, 0.62)
    else if (id === 'train') drawWetGlassBeads(g, t, 1600, 0.50)
  }
  g.restore()
}

let nextCar = 0, passStart = -10
painters.ramen = (g, t) => {
  if (t > nextCar) {
    if (nextCar) passStart = t
    nextCar = t + 17 + Math.random() * 48
  }
  const pass = (t - passStart) / 5
  if (pass < 1) {
    halo(g, pass * 2300 - 350, 620, 430, '#ffe7bb', .2 * Math.sin(Math.PI * pass))
    halo(g, pass * 2100 - 260, 850, 245, '#ffbea0', .14 * Math.sin(Math.PI * pass))
  }
  for (const [x, y, z] of motes.slice(0, 90)) {
    const u = 1600 * x, v = 738 + 162 * y
    g.fillStyle = '#ffc482'
    g.globalAlpha = .12 * Math.max(0, Math.sin(t * 3.1 + z * 34))
    g.fillRect(u + 4 * Math.cos(t + z * 14), v, 5 + 27 * z, 1)
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = 'screen'
  for (let i = 0; i < 8; i++) {
    halo(g, 421 + i * 111.45 + 4 * Math.sin(t * 1.45 + i * .3), 347, 77, '#ff7527', .17 + .065 * Math.sin(i + t * 2.1) + .027 * Math.cos(i * 5 + t * 5))
  }
  for (let i = 0; i < 38; i++) {
    const p = (t * .26 + i / 38) % 1
    const x = 792 + Math.sin(i * 8) * 14 + p * 17 * Math.sin(6 * p + t * 1.5)
    halo(g, x, 523 - p * (118 + 10 * Math.sin(t * .4)), 9 + p * 26, '#fff3db', .042 * Math.sin(p * Math.PI))
  }
  g.globalCompositeOperation = 'source-over'
}

painters.train = (g, t) => {
  g.save()
  windowMask(g, 'train')
  // Distant passing coastline town lights.
  for (let i = 0; i < 18; i++) {
    const x = 1520 - (t * 112 + i * 94) % 1520
    halo(g, x, 548 + 15 * Math.cos(i), 8, '#ffda94', .48)
  }
  // Occasional warm blurred station platform flash.
  const stationPass = (t % 22) / 2.2
  if (stationPass < 1) {
    const pxLight = 1620 - stationPass * 1900
    halo(g, pxLight, 455, 290, '#ffe2a6', 0.22 * Math.sin(stationPass * Math.PI))
  }
  // Passing catenary pole & rail fence.
  g.fillStyle = '#030b1bd9'
  const post = (t * 410) % 1860 - 55
  g.fillRect(post, 228, 19, 380)
  g.fillRect(post - 28, 301, 75, 6)
  g.fillRect(195, 577, 1240, 9)
  for (let i = 0; i < 7; i++) g.fillRect((i * 235 + t * 635) % 1645, 563, 6, 40)
  g.restore()
  halo(g, 1720 - (t * 390) % 3600, 377, 330, '#ffe3aa', .11)
}

painters.cloud = (g, t) => {
  const pulse = typeof window.audioEnergy === 'number' ? window.audioEnergy * 0.08 : 0
  // Slow golden sun breathing bloom + delicate diagonal volumetric light shafts.
  halo(g, 250, 210, 310 + 36 * Math.sin(t * 0.45), '#ffba82', .12 + .04 * Math.sin(t * 0.38) + pulse)
  g.save()
  g.globalCompositeOperation = 'screen'
  for (let i = 0; i < 3; i++) {
    const beam = g.createLinearGradient(120 + i * 190, 0, 720 + i * 240, 780)
    beam.addColorStop(0, `rgba(255,214,162,${(0.055 + 0.02 * Math.sin(t * 0.35 + i) + pulse * 0.35).toFixed(3)})`)
    beam.addColorStop(1, 'rgba(255,214,162,0)')
    g.fillStyle = beam
    g.beginPath()
    g.moveTo(80 + i * 200, 0); g.lineTo(220 + i * 200, 0)
    g.lineTo(860 + i * 260, 820); g.lineTo(540 + i * 250, 820)
    g.closePath(); g.fill()
  }
  g.restore()
  // Drifting warm cloud wisps across foreground and horizon.
  for (let i = 0; i < 7; i++) {
    halo(g, (t * (10 + i * 1.4) + i * 380) % 2400 - 400, 620 + 115 * Math.sin(i * 1.3), 380, '#ffefdd', .12)
  }
  for (const [a, b, z] of motes.slice(0, 75)) {
    const x = 1600 * ((a + t * .012 * z) % 1)
    const y = 195 + 690 * b + Math.sin(t * .65 + 90 * z) * 27
    halo(g, x, y, 2 + 6 * z, '#ffed99', .45 + .42 * Math.sin(87 * a + t * 1.35))
  }
}

painters.library = (g, t) => {
  const pulse = typeof window.audioEnergy === 'number' ? window.audioEnergy * 0.1 : 0
  // Warm flickering candles & brass desk lamp.
  for (const [x, y] of [[192,648],[1220,639],[1488,141],[736,594]]) {
    halo(g, x, y, 108, '#ff9828', .18 + .05 * Math.sin(4 * t + x) + .04 * Math.cos(8.7 * t + y) + pulse)
  }
  // Cool diagonal moonbeam shafts through the arched window.
  g.save()
  g.globalCompositeOperation = 'screen'
  windowMask(g, 'library')
  const moonRay = g.createLinearGradient(880, 40, 620, 680)
  moonRay.addColorStop(0, `rgba(190,218,255,${(0.085 + 0.02 * Math.sin(t * 0.4)).toFixed(3)})`)
  moonRay.addColorStop(1, 'rgba(190,218,255,0)')
  g.fillStyle = moonRay
  g.beginPath()
  g.moveTo(860, 0); g.lineTo(1080, 0); g.lineTo(780, 680); g.lineTo(500, 680); g.closePath(); g.fill()
  g.restore()
  // Dust motes dancing gently in the brass desk-lamp cone (subtle pointer drift).
  g.save()
  g.globalCompositeOperation = 'screen'
  halo(g, 740, 610, 220, '#ffd48a', 0.08 + 0.02 * Math.sin(t * 0.8))
  for (const [a, b, z] of motes.slice(0, 56)) {
    const mx = 610 + a * 280 + Math.sin(t * 0.65 + z * 20) * 14 + pointerVelX * z * 3.2
    const my = 500 + b * 240 + Math.cos(t * 0.45 + a * 18) * 12 + pointerVelY * z * 2.4
    halo(g, mx, my, 1.8 + z * 3.8, '#ffeaad', 0.25 + 0.35 * Math.sin(t * 1.7 + a * 40))
  }
  g.restore()
  // Soft distant lightning glow behind the arched window during rain.
  if (effect() === 'rain') halo(g, 876, 162, 648, '#bfdbff', .15 * Math.exp(-(((t % 28 - 7) * 3) ** 2)))
}

painters.tower = (g, t) => {
  g.save()
  g.globalCompositeOperation = 'screen'
  for (const [x, y, r] of [[1183,616,85],[564,701,32],[596,700,33],[893,718,43],[27,517,48]]) {
    const shimmer = .18 + .05 * Math.sin(t * 4.2 + x) + .035 * Math.cos(t * 8.6 + y)
    halo(g, x, y, r, '#ff8c32', shimmer)
  }
  halo(g, 964, 78, 11, '#ff3150', .62 * Math.pow(.5 + .5 * Math.cos(t * 3.1), 6))
  g.restore()
}

painters.waters = (g, t) => {
  // Slow drifting sky reflections across the mirror water surface.
  g.save()
  for (let i = 0; i < 4; i++) {
    halo(g, (t * 8 + i * 480) % 2100 - 300, 560 + 24 * Math.sin(i * 2), 340, '#8dd4ff', 0.045)
  }
  for (const [a, b, z] of motes) {
    const x = 1440 * a + 4 * Math.sin(t * .7 + z * 40)
    const y = 525 + 160 * b + 4 * Math.sin(a * 15 + t * .5)
    const glint = Math.max(0, Math.sin(49 * z + 1.1 * t + 12 * b))
    g.globalAlpha = .17 * glint * glint * Math.sin(b * Math.PI)
    g.fillStyle = z > .3 ? '#b0e9ff' : '#052038'
    g.fillRect(x, y, 3 + (6 + 22 * b) * glint, .5 + z * .7)
  }
  if (effect() === 'rain') {
    for (const [a, b, z] of motes.slice(0, 95)) {
      const age = (t * .92 + z * 22) % 1
      g.strokeStyle = '#baddf1'
      g.globalAlpha = .25 * (1 - age)
      g.beginPath()
      g.ellipse(1440 * a, 520 + 168 * b, 2 + 18 * age, .4 + 2 * age, 0, 0, Math.PI * 2)
      g.stroke()
    }
  }
  g.restore()
}

// ---------------------------------------------------------------------------
// Painters for user-added cityscape & alley scenes
// ---------------------------------------------------------------------------
painters.konbini = (g, t) => {
  // Glowing convenience-store awning, vending bank & wet asphalt reflections.
  g.save()
  g.globalCompositeOperation = 'screen'
  halo(g, 790, 300, 260, '#ff9c42', 0.14 + 0.03 * Math.sin(t * 1.9))
  for (const [vx, color] of [[390,'#ffd28a'],[520,'#ffaa70'],[625,'#c6ecff']]) {
    halo(g, vx, 530, 120, color, 0.11 + 0.04 * Math.sin(t * 3.1 + vx))
  }
  halo(g, 225, 315, 95, '#3ef09e', 0.12 + 0.04 * Math.sin(t * 2.4))
  halo(g, 1300, 235, 110, '#ff684f', 0.10 + 0.03 * Math.cos(t * 1.7))
  g.restore()
  for (const [a, b, z] of motes.slice(0, 70)) {
    const p = (t * 1.45 + z * 18) % 1
    g.strokeStyle = a > 0.35 && a < 0.65 ? '#ffcf99' : '#9ee5ff'
    g.globalAlpha = 0.18 * (1 - p)
    g.beginPath()
    g.ellipse(1440 * a, 700 + 185 * b, 2 + 12 * p, 0.8 + 1.5 * p, 0, 0, Math.PI * 2)
    g.stroke()
  }
  g.globalAlpha = 1
}

painters.nightdrive = (g, t) => {
  // Twinkling high-altitude stars, gentle streetlamp pools & tail-light breath.
  for (const [a, b, z] of motes.slice(0, 48)) {
    g.fillStyle = '#e8f0ff'
    g.globalAlpha = (0.18 + 0.42 * z) * (0.55 + 0.45 * Math.sin(t * (1.2 + z) + a * 40))
    g.fillRect(a * 820, b * 240, 1.4, 1.4)
  }
  g.globalAlpha = 1
  g.save()
  g.globalCompositeOperation = 'screen'
  const breath = 0.22 + 0.06 * Math.sin(t * 1.5)
  halo(g, 378, 692, 62, '#ff3545', breath)
  halo(g, 458, 692, 62, '#ff3545', breath)
  halo(g, 326, 700, 48, '#ffdca8', 0.08 + 0.02 * Math.sin(t * 3.8))
  // Distant amber streetlamps receding down the alley.
  for (const [lx, ly, r] of [[425,212,38],[410,368,26],[398,472,20],[182,535,28],[125,515,30]]) {
    halo(g, lx, ly, r, '#ffae66', 0.16 + 0.03 * Math.sin(t * 2.2 + lx))
  }
  g.restore()
}

painters.neonalley = (g, t) => {
  // Shimmering Hong Kong neon reflections + gentle rain mist drift.
  g.save()
  g.globalCompositeOperation = 'screen'
  for (const [nx, ny, r, col] of [
    [1250, 290, 150, '#78ffe8'],
    [1030, 310, 140, '#ff4d6a'],
    [435,  330, 125, '#e86bff'],
    [650,  475, 110, '#ffd48a'],
    [780,  180, 180, '#5eaaff']
  ]) {
    const flicker = 0.13 + 0.045 * Math.sin(t * 3.4 + nx) + 0.02 * Math.cos(t * 11 + ny)
    halo(g, nx, ny, r, col, flicker)
  }
  g.restore()
  for (const [a, b, z] of motes.slice(0, 75)) {
    g.fillStyle = z > 0.5 ? '#ff7ea6' : '#7ae8ff'
    g.globalAlpha = 0.08 + 0.11 * Math.max(0, Math.sin(t * 2.3 + a * 30))
    g.fillRect(360 + a * 880, 650 + b * 230, 8 + 26 * z, 1.5)
  }
  g.globalAlpha = 1
}

painters.cornercafe = (g, t) => {
  // Warm amber corner café lamps + misty blue-green canopy rain shimmer.
  g.save()
  g.globalCompositeOperation = 'screen'
  for (const [lx, ly, r] of [[255,345,105],[505,405,72],[735,408,72],[185,175,90],[650,275,65]]) {
    halo(g, lx, ly, r, '#ffa940', 0.18 + 0.045 * Math.sin(t * 2.9 + lx))
  }
  halo(g, 1150, 260, 360, '#9bd8e6', 0.06 + 0.02 * Math.sin(t * 0.6))
  g.restore()
}

painters.backstreet = (g, t) => {
  // Glowing wooden doorway lantern + cool misty streetlamps down the alley.
  g.save()
  g.globalCompositeOperation = 'screen'
  halo(g, 525, 420, 145, '#ff9848', 0.18 + 0.04 * Math.sin(t * 2.4))
  halo(g, 372, 390, 120, '#ffbc70', 0.12 + 0.03 * Math.cos(t * 1.8))
  for (const [sx, sy, r] of [[1210,120,165],[1085,320,95],[1145,425,65]]) {
    halo(g, sx, sy, r, '#a8d8ff', 0.14 + 0.03 * Math.sin(t * 1.6 + sx))
  }
  g.restore()
}

painters.cyberyard = (g, t) => {
  // Subtle industrial steam drift & pulsing vending/billboard reflections.
  g.save()
  g.globalCompositeOperation = 'screen'
  halo(g, 710, 445, 130, '#6ed8ff', 0.11 + 0.03 * Math.sin(t * 2.1))
  halo(g, 920, 235, 165, '#ff5f88', 0.09 + 0.03 * Math.cos(t * 1.4))
  halo(g, 1315, 560, 120, '#ffaa4d', 0.12 + 0.03 * Math.sin(t * 3.2))
  // Soft drifting steam near the laundromat exhaust.
  for (let i = 0; i < 20; i++) {
    const p = (t * 0.19 + i / 20) % 1
    const x = 830 + Math.sin(i * 4 + t * 0.9) * 18 + p * 32
    halo(g, x, 540 - p * 110, 14 + p * 38, '#d4e2f0', 0.045 * Math.sin(p * Math.PI))
  }
  g.restore()
}

// ---------------------------------------------------------------------------
// Procedural Parallax Lofi Cityscape ("Midnight Skyline")
// Zero-download vector/canvas art tuned for Stillness clock + player capsule.
// ---------------------------------------------------------------------------
function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function buildSkylineLayer(count, baseW, minH, maxH, seedOffset) {
  const towers = []
  let x = -80
  for (let i = 0; i < count; i++) {
    const w = baseW * (0.58 + seeded(i + seedOffset) * 0.92)
    const h = minH + seeded(i * 3 + seedOffset + 7) * (maxH - minH)
    const gap = seeded(i * 5 + seedOffset + 19) * 16 - 4
    const antenna = seeded(i * 7 + seedOffset + 3) > 0.68
    const litStyle = seeded(i * 11 + seedOffset + 23)
    const windows = []
    const cols = Math.max(2, Math.floor((w - 16) / 14))
    const rows = Math.max(3, Math.floor((h - 32) / 18))
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = seeded((i + seedOffset) * 97 + r * 31 + c * 13)
        if (p > 0.66) {
          windows.push({
            cx: c * 14 + 10,
            ry: r * 18 + 16,
            hue: p > 0.93 ? '#ff9d7a' : p > 0.85 ? '#7de0f2' : '#ffd59a',
            phase: p * Math.PI * 10
          })
        }
      }
    }
    towers.push({x, w, h, antenna, litStyle, windows})
    x += w + gap
  }
  return towers
}

const skyFar  = buildSkylineLayer(30, 74, 150, 390, 10)
const skyMid  = buildSkylineLayer(24, 96, 175, 430, 70)
const skyNear = buildSkylineLayer(15, 132, 130, 290, 140)

painters.skyline = (g, t) => {
  // 1. Deep nocturnal indigo → dusky plum sky.
  const sky = g.createLinearGradient(0, 0, 0, 900)
  sky.addColorStop(0, '#090f21')
  sky.addColorStop(0.42, '#131d38')
  sky.addColorStop(0.72, '#242544')
  sky.addColorStop(1, '#090c16')
  g.fillStyle = sky
  g.fillRect(-60, -40, 1720, 980)

  // Soft city horizon glow.
  halo(g, 800, 620, 680, '#ff8e6b', 0.14)
  halo(g, 380, 560, 420, '#5a94ff', 0.11)
  halo(g, 1240, 520, 440, '#8d7dff', 0.10)

  // 2. Crisp twinkling stars in the calm upper sky.
  for (let i = 0; i < 85; i++) {
    const sx = seeded(i * 19 + 1) * 1600
    const sy = seeded(i * 29 + 3) * 340
    const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * (0.8 + seeded(i) * 1.4) + i))
    g.fillStyle = '#e8f0ff'
    g.globalAlpha = twinkle * (1 - sy / 380)
    g.fillRect(sx, sy, 1.5 + seeded(i + 4) * 1.2, 1.5 + seeded(i + 4) * 1.2)
  }
  g.globalAlpha = 1

  // 3. Soft glowing moon tucked delicately off-center.
  halo(g, 1185, 195, 140, '#fff0d4', 0.22)
  g.fillStyle = '#fff5e2'
  g.beginPath()
  g.arc(1185, 195, 34, 0, Math.PI * 2)
  g.fill()

  // Slow drifting night clouds.
  for (let i = 0; i < 6; i++) {
    halo(g, (t * (6 + i * 1.2) + i * 380) % 2300 - 350, 260 + 55 * Math.sin(i * 1.7), 310, '#303b66', 0.28)
  }

  // Subtle distant sweeping city searchlight beam drifting behind far clouds.
  g.save()
  g.globalCompositeOperation = 'screen'
  const beamX = 520 + Math.sin(t * 0.19) * 260
  const beamAngle = Math.sin(t * 0.24) * 0.34
  g.translate(beamX, 620)
  g.rotate(beamAngle)
  const beamGrad = g.createLinearGradient(0, 0, 0, -560)
  beamGrad.addColorStop(0, 'rgba(182,212,255,0.085)')
  beamGrad.addColorStop(1, 'rgba(182,212,255,0)')
  g.fillStyle = beamGrad
  g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.lineTo(76, -560); g.lineTo(-76, -560); g.closePath(); g.fill()
  g.restore()

  // 4. Far skyline layer (soft slate silhouette).
  const horizonY = 740
  drawTowerLayer(g, skyFar, horizonY - 25, '#12192e', t, px * -6, 0.45)

  // Low atmospheric mist veil separating far & mid skyline.
  const mist1 = g.createLinearGradient(0, 470, 0, 760)
  mist1.addColorStop(0, 'rgba(30,36,68,0)')
  mist1.addColorStop(0.75, 'rgba(54,56,96,0.34)')
  mist1.addColorStop(1, 'rgba(20,24,44,0.65)')
  g.fillStyle = mist1
  g.fillRect(-60, 470, 1720, 300)

  // 5. Midground elevated commuter train viaduct + glowing gliding train.
  g.save()
  g.translate(px * -12, 0)
  g.fillStyle = '#0c1222'
  g.fillRect(-80, 566, 1780, 10)
  for (let i = 0; i < 12; i++) g.fillRect(i * 155 - 20, 574, 14, 180)
  const trainX = ((t * 145) % 2500) - 520
  // Train cars with warm amber passenger windows.
  for (let car = 0; car < 5; car++) {
    const cx = trainX + car * 76
    g.fillStyle = '#192238'
    g.fillRect(cx, 540, 70, 25)
    g.fillStyle = '#ffe0a8'
    for (let win = 0; win < 5; win++) g.fillRect(cx + 6 + win * 12, 546, 8, 10)
    halo(g, cx + 35, 554, 34, '#ffc682', 0.14)
  }
  g.restore()

  // 6. Mid skyline layer (deeper shadows, richer window lights).
  drawTowerLayer(g, skyMid, horizonY, '#0d1324', t, px * -16, 0.85)

  // Distant highway taillight/headlight ribbons.
  g.save()
  for (let i = 0; i < 12; i++) {
    const dir = i % 2 === 0 ? 1 : -1
    const lx = dir > 0 ? (t * (95 + i * 8) + i * 190) % 1840 - 120 : 1720 - (t * (80 + i * 6) + i * 210) % 1840
    halo(g, lx, 694 + (i % 2) * 8, 28, dir > 0 ? '#ffe7b8' : '#ff6f7a', 0.35)
  }
  g.restore()

  // 7. Near rooftop parapet silhouettes framing edges (center stays clean).
  drawTowerLayer(g, skyNear.filter(tw => tw.x < 340 || tw.x > 1120), 775, '#070a14', t, px * -24, 0.72)

  // 8. Rain-slick dark foreground terrace & mirror puddle reflections.
  const floor = g.createLinearGradient(0, 710, 0, 900)
  floor.addColorStop(0, '#0a0d19')
  floor.addColorStop(0.28, '#101526')
  floor.addColorStop(1, '#05070e')
  g.fillStyle = floor
  g.fillRect(-60, 710, 1720, 220)

  // Shimmering vertical light reflections in wet foreground puddles.
  g.save()
  for (let i = 0; i < 62; i++) {
    const rx = seeded(i * 17 + 9) * 1600
    const ry = 730 + seeded(i * 31 + 2) * 155
    const rw = 10 + seeded(i * 13) * 44
    const pulse = 0.06 + 0.1 * Math.max(0, Math.sin(t * 2.1 + i * 1.9))
    g.fillStyle = i % 3 === 0 ? '#ffbc8a' : i % 3 === 1 ? '#7cd8f0' : '#ffb0a2'
    g.globalAlpha = pulse
    g.fillRect(rx + Math.sin(t * 1.2 + i) * 3, ry, rw, 1.5 + seeded(i + 5) * 1.6)
  }
  // Faint shimmering reflection of the gliding elevated train crossing below.
  const reflX = ((t * 145) % 2500) - 520 + px * -12
  for (let car = 0; car < 5; car++) {
    const cx = reflX + car * 76
    const rg = g.createLinearGradient(cx + 35, 742, cx + 35, 868)
    rg.addColorStop(0, 'rgba(255,216,154,0.12)')
    rg.addColorStop(1, 'rgba(255,216,154,0)')
    g.fillStyle = rg
    g.fillRect(cx + 6 + Math.sin(t * 2.2 + car) * 4, 742, 58, 126)
  }
  g.restore()

  // Warm foreground railing & cozy hanging string bulbs tucked left/right.
  g.strokeStyle = 'rgba(20,26,44,0.85)'
  g.lineWidth = 4
  g.beginPath(); g.moveTo(-40, 714); g.lineTo(1640, 714); g.stroke()
  g.lineWidth = 2
  for (let i = 0; i < 14; i++) {
    const bx = i * 130 - 20
    g.beginPath(); g.moveTo(bx, 714); g.lineTo(bx, 765); g.stroke()
  }
  // Subtle string of warm balcony bulbs at far left and far right corners.
  for (const [bx, by] of [[70, 76],[145, 118],[225, 148],[1375, 146],[1455, 115],[1530, 74]]) {
    const flicker = 0.24 + 0.06 * Math.sin(t * 2.8 + bx)
    halo(g, bx, by, 44, '#ffab5e', flicker)
    g.fillStyle = '#fff1d2'
    g.beginPath(); g.arc(bx, by, 3.6, 0, Math.PI * 2); g.fill()
  }
}

function drawTowerLayer(g, towers, baseY, color, t, shiftX, winAlpha) {
  g.save()
  g.translate(shiftX, 0)
  for (const tw of towers) {
    const topY = baseY - tw.h
    g.fillStyle = color
    g.fillRect(tw.x, topY, tw.w, tw.h + 40)
    // Soft rim edge facing horizon glow.
    g.fillStyle = 'rgba(130,160,220,0.06)'
    g.fillRect(tw.x, topY, tw.w, 2)
    // Rooftop aviation beacon on taller buildings.
    if (tw.antenna) {
      g.fillStyle = color
      g.fillRect(tw.x + tw.w * 0.5 - 1, topY - 26, 2, 26)
      const blink = Math.pow(0.5 + 0.5 * Math.sin(t * 2.6 + tw.x), 6)
      if (blink > 0.1) halo(g, tw.x + tw.w * 0.5, topY - 26, 10, '#ff4560', 0.58 * blink)
    }
    // Twinkling window grid.
    for (const win of tw.windows) {
      const a = winAlpha * (0.55 + 0.35 * Math.sin(t * 0.45 + win.phase))
      if (a < 0.05) continue
      g.globalAlpha = a
      g.fillStyle = win.hue
      g.fillRect(tw.x + win.cx, topY + win.ry, 6, 8)
    }
    g.globalAlpha = 1
  }
  g.restore()
}

function renderProceduralThumbnails() {
  for (const canvas of document.querySelectorAll('canvas[data-procedural="skyline"]')) {
    const g = canvas.getContext('2d')
    g.save()
    g.clearRect(0, 0, canvas.width, canvas.height)
    const sx = canvas.width / 1600, sy = canvas.height / 900
    g.scale(sx, sy)
    painters.skyline(g, 14)
    g.restore()
  }
}

const grainTile = document.createElement('canvas')
grainTile.width = grainTile.height = 160
const grainContext = grainTile.getContext('2d')
const noise = grainContext.createImageData(160, 160)
for (let i = 0; i < noise.data.length; i += 4) {
  noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = Math.random() * 255
  noise.data[i + 3] = 255
}
grainContext.putImageData(noise, 0, 0)
let grainPattern
function grain(g, t) {
  grainPattern ??= g.createPattern(grainTile, 'repeat')
  g.save()
  g.globalAlpha = .023
  g.globalCompositeOperation = 'soft-light'
  const step = Math.floor(t * 8)
  g.translate(-step * 51 % 160, -step * 31 % 160)
  g.fillStyle = grainPattern
  g.fillRect(0, 0, 1760, 1060)
  g.restore()
}
