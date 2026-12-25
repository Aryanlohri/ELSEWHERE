const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const {execFile}=require('node:child_process')
const port=5197
const root='http://127.0.0.1:'+port
const files=new Set('index.html style.css scenes.js d3.min.js data.js app.js camera.js room.js ambience.js tokyo.png coast.png'.split(' '))
for(const name of fs.readdirSync(path.join(__dirname,'assets')))if(/\.(png|woff2|js|wav|txt)$/.test(name))files.add('assets/'+name)
const types={wav:'audio/wav',woff2:'font/woff2',txt:'text/plain',html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript; charset=utf-8',png:'image/png'}
const open=()=>execFile('rundll32.exe',['url.dll,FileProtocolHandler',root],{windowsHide:true})
const server=http.createServer((req,res)=>{
 const name=req.url.split('?')[0].slice(1)||'index.html'
 if(req.headers.host!=='127.0.0.1:'+port||!files.has(name)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'X-Drift':'radio','Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':'no-cache','Content-Type':types[name.split('.').pop()]})
 fs.createReadStream(path.join(__dirname,name)).on('error',()=>res.destroy()).pipe(res)
})
server.on('error',err=>{
 if(err.code!=='EADDRINUSE')throw err
 http.get(root,r=>{if(r.headers['x-drift']&&process.argv.includes('--open'))open();else console.log('Port busy',port);r.resume()})
})
server.listen(port,'127.0.0.1',()=>{
 console.log('Elsewhere is ready at '+root+' · Close this window to stop.')
 if(process.argv.includes('--open'))open()
})

