const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const {execFile} = require('node:child_process')
const port = 5197
const root = 'http://127.0.0.1:' + port
const files = new Set('index.html style.css solar.js spotify.js archive.js audius.js quotes.js focus.js atlas.js palette.js vibe.js data.js app.js manifest.webmanifest sw.js'.split(' '))
for (const name of ['geist','geist-mono','instrument-serif']) {
  files.add('assets/' + name + '.woff2')
  files.add('assets/' + name + '-license.txt')
}
for (const name of [
  'ramen.png','train.png','library.png','cloud.png','tower.png','waters.png','icon.svg',
  'rain.wav','street.wav','vinyl.wav','rail.wav','rumble.wav','wind.wav','birds.wav','fire.wav','water.wav','insects.wav','cafe.wav','car.wav','click.wav',
  'soundscape.js','atmosphere.js','illustrations.js'
]) {
  files.add('assets/' + name)
}
const aliases = {
  'assets/ramen.webp':      'assets/4k/ramen.webp',
  'assets/train.webp':      'assets/4k/train.webp',
  'assets/cloud.webp':      'assets/4k/cloud.webp',
  'assets/library.webp':    'assets/4k/library.webp',
  'assets/tower.webp':      'assets/4k/tower.webp',
  'assets/waters.webp':     'assets/4k/waters.webp',
  'assets/konbini.webp':    'assets/4k/konbini.webp',
  'assets/nightdrive.webp': 'assets/4k/nightdrive.webp',
  'assets/neonalley.webp':  'assets/4k/neonalley.webp',
  'assets/cyberyard.webp':  'assets/4k/cyberyard.webp',
  'assets/cornercafe.webp': 'assets/4k/cornercafe.webp',
  'assets/backstreet.webp': 'assets/4k/backstreet.webp'
}
const types = {
  png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',
  wav:'audio/wav',woff2:'font/woff2',txt:'text/plain',webmanifest:'application/manifest+json',
  html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript; charset=utf-8'
}
const open = () => {
  if (process.platform === 'win32') execFile('rundll32.exe', ['url.dll,FileProtocolHandler', root], {windowsHide:true})
  else if (process.platform === 'darwin') execFile('open', [root])
  else execFile('xdg-open', [root])
}
const server = http.createServer((req, res) => {
  const name = req.url.split('?')[0].slice(1) || 'index.html'
  const target = aliases[name] || (files.has(name) ? name : null)
  if (req.headers.host !== '127.0.0.1:' + port || !target) { res.writeHead(404); res.end(); return }
  res.writeHead(200, {'X-Drift':'radio','Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':'no-cache','Content-Type':types[target.split('.').pop().toLowerCase()]})
  fs.createReadStream(path.join(__dirname, target)).on('error', () => res.destroy()).pipe(res)
})
server.on('error', err => {
  if (err.code !== 'EADDRINUSE') throw err
  http.get(root, r => { if (r.headers['x-drift'] && process.argv.includes('--open')) open(); else console.log('Port busy', port); r.resume() })
})
server.listen(port, '127.0.0.1', () => {
  console.log('Elsewhere is ready at ' + root + ' · Close this window to stop.')
  if (process.argv.includes('--open')) open()
})
