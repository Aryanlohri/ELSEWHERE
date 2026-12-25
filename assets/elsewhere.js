const illustrations=[
 {id:'ramen',name:'Midnight Ramen',weather:'rain',mix:{rain:48,cafe:15,street:9},station:'Lofi 24/7'},
 {id:'train',name:'The Last Train',weather:'clear',mix:{rail:48,wind:12},station:'PAX LO-FI'},
 {id:'cloud',name:'Cloud Nine',weather:'clear',mix:{wind:24,insects:23,birds:12},station:'SomaFM Groove Salad (128k MP3)'},
 {id:'library',name:'Moonlit Pages',weather:'rain',mix:{rain:28,rumble:14,fire:21},station:'Venice Classic Radio Auditorium'}
]
function artwork(){return illustrations.find(a=>a.id===prefs.art)||illustrations[0]}
function preset(a){
 Object.assign(prefs,{mode:'art',art:a.id,mix:{...a.mix},conditions:a.weather,follow:false})
 return stations.find(s=>s.name===a.station)||stations[0]
}
