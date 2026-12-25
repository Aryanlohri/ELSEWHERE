// Approximate local solar time and elevation from station coordinates (lat, lon).
// Pure functions so Node tests and browser modules can share the exact math.

const DEG = Math.PI / 180

function dayOfYear(now = Date.now()) {
  const d = new Date(now)
  const start = Date.UTC(d.getUTCFullYear(), 0, 0)
  return Math.floor((now - start) / 86400000)
}

function stationLocalHour(lon = 0, now = Date.now()) {
  const d = new Date(now)
  const utcHours = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600
  return ((utcHours + lon / 15) % 24 + 24) % 24
}

function formatHour(hour) {
  const wrapped = ((hour % 24) + 24) % 24
  const h = Math.floor(wrapped)
  const m = Math.floor((wrapped - h) * 60)
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0')
}

function stationLocalTime(lon = 0, now = Date.now()) {
  return formatHour(stationLocalHour(lon, now))
}

function solarDeclination(day) {
  return 23.44 * Math.sin((2 * Math.PI / 365) * (day - 81))
}

function solarElevation(lat = 0, lon = 0, now = Date.now()) {
  const dec = solarDeclination(dayOfYear(now)) * DEG
  const phi = Math.max(-89, Math.min(89, lat)) * DEG
  const hourAngle = (stationLocalHour(lon, now) - 12) * 15 * DEG
  const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hourAngle)
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) / DEG
}

function subsolarPoint(now = Date.now()) {
  const d = new Date(now)
  const utcHours = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600
  const lat = solarDeclination(dayOfYear(now))
  let lon = (12 - utcHours) * 15
  while (lon > 180) lon -= 360
  while (lon < -180) lon += 360
  return {lat, lon}
}

function solarPhase(lat = 0, lon = 0, now = Date.now()) {
  const elevation = solarElevation(lat, lon, now)
  const hour = stationLocalHour(lon, now)
  const clock = formatHour(hour)
  const morning = hour < 12
  let id, label, dot, overlay

  if (elevation > 14) {
    id = 'day'
    label = 'Daylight'
    dot = '#ffe9b8'
    overlay = 'linear-gradient(180deg, rgba(255,244,218,.08), transparent 46%, rgba(16,26,44,.08))'
  } else if (elevation > 1) {
    id = morning ? 'dawn' : 'golden'
    label = morning ? 'Dawn' : 'Golden Hour'
    dot = morning ? '#ffd1c2' : '#ffba82'
    overlay = morning
      ? 'linear-gradient(180deg, rgba(255,180,160,.16), rgba(255,205,150,.06) 55%, rgba(28,22,48,.16))'
      : 'linear-gradient(180deg, rgba(255,150,82,.22), rgba(255,120,90,.09) 52%, rgba(26,18,46,.22))'
  } else if (elevation > -10) {
    id = 'twilight'
    label = morning ? 'Blue Hour' : 'Twilight'
    dot = '#a8c2ff'
    overlay = 'linear-gradient(180deg, rgba(72,96,178,.22), rgba(140,86,148,.10) 52%, rgba(10,14,32,.30))'
  } else {
    id = 'night'
    label = 'Night'
    dot = '#7ea2d8'
    overlay = 'linear-gradient(180deg, rgba(6,11,26,.28), rgba(8,12,26,.16) 52%, rgba(2,5,14,.34))'
  }

  return {id, label, elevation, hour, clock, dot, overlay}
}

function moodGradeOverlay(mode, lat = 0, lon = 0, now = Date.now()) {
  if (mode === 'sync') return solarPhase(lat, lon, now).overlay
  if (mode === 'dusk') {
    return 'linear-gradient(180deg, rgba(255,134,88,.18), rgba(128,72,126,.11) 50%, rgba(16,12,32,.28))'
  }
  if (mode === 'night') {
    return 'linear-gradient(180deg, rgba(5,9,24,.36), rgba(6,10,22,.24) 55%, rgba(2,4,12,.42))'
  }
  return 'none'
}

if (typeof module !== 'undefined') {
  module.exports = {
    stationLocalHour,
    stationLocalTime,
    solarElevation,
    subsolarPoint,
    solarPhase,
    moodGradeOverlay
  }
}
