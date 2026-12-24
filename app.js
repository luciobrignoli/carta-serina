'use strict';
const G={x0:555200,y1:5080800,r:.7,W:8786,H:13000},Z=5,$=i=>document.getElementById(i);
// Android dà la quota sull'ellissoide WGS84, iPhone sul livello del mare: qui il geoide è a +48 m (EGM2008).
// In «Sito desktop» Android si dichiara Linux: lo si riconosce dal tocco.
const UA=navigator.userAgent,ANDROID=/Android/.test(UA)||(/Linux/.test(UA)&&navigator.maxTouchPoints>1),GEOIDE=ANDROID?48:0;
// WGS84 -> UTM 32N
function utm(la,lo){const a=6378137,f=1/298.257223563,e2=f*(2-f),k=.9996,R=Math.PI/180,p=la*R,l=(lo-9)*R,s=Math.sin(p),c=Math.cos(p),t=Math.tan(p),ep=e2/(1-e2),N=a/Math.sqrt(1-e2*s*s),T=t*t,C=ep*c*c,A=c*l,
M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*p)-35*e2**3/3072*Math.sin(6*p));
return[5e5+k*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120),k*(M+N*t*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720))]}
const map=L.map('map',{crs:L.CRS.Simple,minZoom:1,maxZoom:7,zoomSnap:.25,zoomControl:false,attributionControl:false,maxBoundsViscosity:.8});
const px=(x,y)=>map.unproject([x/2,y/2],Z),en=(e,n)=>px((e-G.x0)/G.r,(G.y1-n)/G.r);
const B=L.latLngBounds(px(0,G.H),px(G.W,0));map.setMaxBounds(B.pad(.25));
const VUOTO='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
let T=null;
const lista=()=>T||(T=fetch('tiles.json').then(r=>{if(!r.ok)throw Error('tiles.json');return r.json()}).then(l=>{const ok=new Set(l),Ly=L.TileLayer.extend({getTileUrl(c){const n=`t/${this._getZoomForUrl()}/${c.x}_${c.y}.webp`;return ok.has(n)?n:VUOTO}});
new Ly('',{tileSize:256,minZoom:1,maxZoom:7,minNativeZoom:1,maxNativeZoom:5,bounds:B,noWrap:true,keepBuffer:3}).addTo(map);return l}).catch(e=>{T=null;throw e}));
lista().catch(()=>{});
map.setView(en(558280,5075330),4.25);
let ultima=null,w=null,seg=false,centra=false,dot,cir,ult=0;
const say=(a,b)=>{$('alt').textContent=a;$('acc').textContent=b};
function pos(p){const c=p.coords,alt=c.altitude==null?null:c.altitude-GEOIDE,[e,n]=utm(c.latitude,c.longitude),ll=en(e,n),rad=c.accuracy/G.r/2/2**Z;ult=Date.now();ultima={lat:c.latitude,lon:c.longitude,acc:c.accuracy,quota:alt,qacc:c.altitudeAccuracy,t:ult};$('co').textContent=c.latitude.toFixed(5)+', '+c.longitude.toFixed(5);
if(!dot){cir=L.circle(ll,{radius:rad,color:'#0a63d8',weight:1.5,fillOpacity:.13,interactive:false}).addTo(map);dot=L.marker(ll,{icon:L.divIcon({className:'pos',iconSize:[20,20]}),interactive:false}).addTo(map)}
cir.setLatLng(ll).setRadius(rad);dot.setLatLng(ll);
const dentro=B.contains(ll);if(seg&&dentro){if(centra)map.setView(ll,Math.max(map.getZoom(),5));else map.panTo(ll);centra=false}
const q=alt;say(q==null?'– m':Math.round(q)+' m',!dentro?'È fuori dalla carta':(q!=null&&c.altitudeAccuracy>=0&&c.altitudeAccuracy!=null?`quota ± ${Math.round(c.altitudeAccuracy)} m · `:'')+`posizione ± ${Math.round(c.accuracy)} m`);
if(!dentro)seg=false,$('bG').setAttribute('aria-pressed','false')}
function err(e){if(e.code===1){say('– m','Posizione negata: la consenta nelle Impostazioni');ferma()}else if(!ult)say('– m','Cerco il segnale GPS…')}
function avvia(){if(!navigator.geolocation)return say('– m','GPS non disponibile');say($('alt').textContent,'Cerco il segnale GPS…');w=navigator.geolocation.watchPosition(pos,err,{enableHighAccuracy:true,maximumAge:2000,timeout:60000})}
function ferma(){if(w!=null)navigator.geolocation.clearWatch(w);w=null;seg=false;$('bG').setAttribute('aria-pressed','false')}
$('bG').onclick=()=>{seg=true;centra=true;$('bG').setAttribute('aria-pressed','true');if(w==null)avvia();else if(dot&&B.contains(dot.getLatLng())){map.setView(dot.getLatLng(),Math.max(map.getZoom(),5));centra=false}};
map.on('dragstart',()=>{seg=false;$('bG').setAttribute('aria-pressed','false')});
setInterval(()=>{if(w!=null&&ult&&Date.now()-ult>45000)$('acc').textContent=`Posizione di ${Math.round((Date.now()-ult)/60000)||1} min fa`},10000);
let lock=null,vuole=false;
async function acceso(){try{lock=await navigator.wakeLock.request('screen');$('bS').setAttribute('aria-pressed','true')}catch(e){vuole=false;$('bS').setAttribute('aria-pressed','false')}}
$('bS').onclick=()=>{vuole=!vuole;if(vuole)acceso();else{lock&&lock.release();lock=null;$('bS').setAttribute('aria-pressed','false')}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(vuole)acceso();if(w!=null){navigator.geolocation.clearWatch(w);avvia()}}});
$('bL').onclick=()=>$('leg').classList.add('on');$('bC').onclick=()=>$('leg').classList.remove('on');
// offline: scarica tutto e poi VERIFICA
const NOME='carta-v11',BASE=['./','index.html','app.js','note.js','leaflet.js','leaflet.css','manifest.json','icona.png','icona-192.png','legenda.webp','tiles.json'];
const url=x=>new URL(x,location.href.split(/[?#]/)[0]).href,num=k=>+k.split('-v')[1]||0;
async function scarica(nome,l,dico){const c=await caches.open(nome),ha=new Set((await c.keys()).map(r=>r.url)),m=l.filter(x=>!ha.has(url(x)));let i=0,f=l.length-m.length,no=null;
await Promise.all([...Array(6)].map(async()=>{while(!no&&i<m.length)try{const x=m[i++],r=await fetch(x,{cache:'no-cache'});if(!r.ok)throw Error(x);await c.put(url(x),r);f++;if(!no)dico(Math.round(100*f/l.length))}catch(e){no=e}}));if(no)throw no;
const k=new Set((await c.keys()).map(r=>r.url));if(!l.every(x=>k.has(url(x))))throw Error('incompleta');return c}
function avviso(s,ms,tocco){const o=$('off');clearTimeout(avviso.t);o.style.display='';o.textContent=s;o.onclick=tocco||null;if(ms)avviso.t=setTimeout(()=>o.style.display='none',ms)}
// Android: proposta di installazione, quando la carta è già pronta
let pronta=false,invito=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();invito=e;proponi()});
function proponi(){if(!pronta||!invito)return;avviso('✓ Pronta offline. Tocchi qui per installare l’app',20000,()=>{const e=invito;invito=null;$('off').style.display='none';if(e)e.prompt()})}
// iPhone: ciò che è scaricato in Safari può non valere per l'app aggiunta alla Home
const pronto_=()=>navigator.standalone===false?avviso('Per l’uso senza rete: Condividi › Aggiungi a Home, poi apra dall’icona e attenda «Pronta offline».',0,()=>$('off').style.display='none'):avviso('✓ Pronta offline',6000);
// ricarica solo quando non si sta scrivendo una nota
function riavvia(){const e=$('ed');if(!e.classList.contains('on'))return location.reload();
avviso('Versione nuova pronta: l’app riparte quando chiude la nota');new MutationObserver(()=>{if(!e.classList.contains('on'))location.reload()}).observe(e,{attributes:true,attributeFilter:['class']})}
async function offline(){if(!('serviceWorker'in navigator)||!window.caches)return avviso('Offline non disponibile qui');
try{await navigator.serviceWorker.register('sw.js');navigator.storage&&navigator.storage.persist&&navigator.storage.persist();
const l=[...BASE,...await lista()],k=new Set((await(await caches.open(NOME)).keys()).map(r=>r.url));
if(!k.has(url('pronta'))||!l.every(x=>k.has(url(x)))){
// mai mescolare due versioni: il sito deve avere ancora questa, prima e dopo lo scaricamento
const stessa=async()=>{const v=await online();if(v===NOME)return;await caches.delete(NOME);if(num(v)>num(NOME)&&sessionStorage.getItem('ripartita')!==v){sessionStorage.setItem('ripartita',v);riavvia()}throw Error('versione cambiata')};
await stessa();const c=await scarica(NOME,l,p=>avviso(`Scarico la carta: ${p}%`));await stessa();await c.put(url('pronta'),new Response('1'))}
for(const k of await caches.keys())if(/^carta-v\d+$/.test(k)&&num(k)<num(NOME))await caches.delete(k);
pronto_();pronta=true;proponi()}
catch(e){avviso('Carta non ancora completa: tocchi per riprovare',0,()=>{$('off').onclick=null;avviso('Riprovo…');offline()})}}
// aggiornamento: prima scarica tutta la versione nuova, poi la attiva. Le note non vengono toccate.
const rete=async x=>{const r=await fetch(x,{cache:'no-cache'});if(!r.ok)throw Error(x);return r};
const online=async()=>{const m=(await(await rete('sw.js')).text()).match(/carta-v\d+/);if(!m)throw Error('versione');return m[0]};
let occupato=false;
async function aggiorna(){if(occupato||!('serviceWorker'in navigator)||!window.caches)return;occupato=true;$('bA').setAttribute('aria-pressed','true');
try{avviso('Cerco aggiornamenti…');let v;try{v=await online()}catch(e){return avviso('Senza rete non posso cercare aggiornamenti',6000)}
if(num(v)<=num(NOME)){$('bA').classList.remove('nuovo');return avviso(`✓ Ha già l’ultima versione (${num(NOME)})`,6000)}
if(!confirm(`È disponibile la versione ${num(v)}. Scarico circa 20 MB: meglio con il Wi-Fi. Le note restano. Aggiorno ora?`))return avviso('Aggiornamento rimandato',4000);
await caches.delete(v);const a=await(await rete('app.js')).text(),b=a.match(/BASE=(\[[^\]]*\])/);if(!a.includes(v)||!b)throw Error('pubblicazione in corso');
const c=await scarica(v,[...new Set([...JSON.parse(b[1].replace(/'/g,'"')),...await(await rete('tiles.json')).json()])],p=>avviso(`Scarico la versione ${num(v)}: ${p}%`));
if(!(await(await c.match(url('app.js'))).text()).includes(v))throw Error('versioni miste');
await c.put(url('pronta'),new Response('1'));
const g=await navigator.serviceWorker.register('sw.js');await g.update();for(let i=0;i<40&&(g.installing||g.waiting);i++)await new Promise(r=>setTimeout(r,250));
riavvia()}
catch(e){avviso('Aggiornamento non riuscito: resta la versione attuale. Riprovi più tardi.',8000)}
finally{occupato=false;$('bA').setAttribute('aria-pressed','false')}}
$('bA').onclick=aggiorna;
offline().then(()=>online()).then(v=>$('bA').classList.toggle('nuovo',num(v)>num(NOME))).catch(()=>{});
$('leg').querySelector('img').onclick=e=>e.target.classList.toggle('g');
// Android: il tasto Indietro chiude il pannello aperto invece dell'app
if(ANDROID){const P=['leg','ed','el'].map($),aperto=()=>P.some(p=>p.classList.contains('on')),segna=()=>history.pushState({pannello:1},'');let torno=false;
history.replaceState(null,'');
const rivedi=()=>{if(torno)return;const s=!!(history.state&&history.state.pannello);if(aperto()&&!s)segna();else if(!aperto()&&s){torno=true;history.back()}};
const oss=new MutationObserver(rivedi);P.forEach(p=>oss.observe(p,{attributes:true,attributeFilter:['class']}));
addEventListener('popstate',async()=>{if(torno){torno=false;return rivedi()}if(!aperto())return;if($('ed').classList.contains('on')){await $('eA').onclick();if($('ed').classList.contains('on'))segna()}else P.forEach(p=>p.classList.remove('on'))})}
