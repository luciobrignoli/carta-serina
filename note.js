'use strict';
// Note con foto: tutto in IndexedDB, nulla esce dal telefono se non con "Esporta"
const DB=new Promise((s,n)=>{const r=indexedDB.open('note-carta',1);r.onupgradeneeded=()=>{r.result.createObjectStore('note',{keyPath:'id'})};r.onsuccess=()=>s(r.result);r.onerror=()=>n(r.error)});
const tx=async(m,f)=>{const d=await DB;return new Promise((s,n)=>{const t=d.transaction('note',m),q=f(t.objectStore('note'));t.oncomplete=()=>s(q.result);t.onerror=t.onabort=()=>n(t.error)})};
const tutte=()=>tx('readonly',o=>o.getAll()),strato=L.layerGroup().addTo(map);
const f2=n=>String(n).padStart(2,'0'),data=t=>{const d=new Date(t);return`${f2(d.getDate())}/${f2(d.getMonth()+1)}/${d.getFullYear()}, ${f2(d.getHours())}:${f2(d.getMinutes())}`};
const dove=n=>`${n.manuale?'Posizione dal centro della carta':n.quota==null?'Quota non disponibile':'Quota '+Math.round(n.quota)+' m'} · ${n.lat.toFixed(5)}, ${n.lon.toFixed(5)}${n.manuale?'':` (± ${Math.round(n.acc)} m)`}`;
// UTM -> WGS84 per la posizione manuale (Newton su utm())
function geo(e,n){let la=n/110950+.2,lo=9+(e-5e5)/77500;for(let i=0;i<8;i++){const[a,b]=utm(la,lo),h=1e-5,[a1,b1]=utm(la+h,lo),[a2,b2]=utm(la,lo+h),A=(a1-a)/h,B_=(a2-a)/h,C=(b1-b)/h,D=(b2-b)/h,q=A*D-B_*C,x=e-a,y=n-b;la+=(D*x-B_*y)/q;lo+=(A*y-C*x)/q}return[la,lo]}
let cur=null,urls=[];
function foto(){urls.forEach(URL.revokeObjectURL);urls=[];const F=$('eF');F.textContent='';cur.foto.forEach((b,i)=>{const d=document.createElement('div'),m=document.createElement('img'),x=document.createElement('button');m.src=URL.createObjectURL(b);urls.push(m.src);m.alt='Foto '+(i+1);x.textContent='×';x.setAttribute('aria-label','Togli foto '+(i+1));x.onclick=()=>{cur.foto.splice(i,1);foto()};d.append(m,x);F.append(d)})}
function apri(n,nuova){cur={...n,foto:[...n.foto]};$('eT').textContent=nuova?'Nuova nota':'Nota del '+data(n.t);$('eP').textContent=dove(n);$('eX').value=n.testo;$('eD').hidden=!!nuova;$('eK').disabled=false;foto();$('el').classList.remove('on');$('ed').classList.add('on')}
const chiudi=()=>{$('ed').classList.remove('on');cur=null};
function nuova(){let p;if(ultima&&Date.now()-ultima.t<120000)p={...ultima};else{
if(!confirm('Il GPS non dà una posizione recente. Uso il centro della carta?')){if(w==null)$('bG').click();return}
const q=map.project(map.getCenter(),Z),[la,lo]=geo(G.x0+q.x*2*G.r,G.y1-q.y*2*G.r);p={lat:la,lon:lo,acc:0,quota:null,qacc:null,manuale:true}}
const t=Date.now();apri({id:t+'-'+Math.random().toString(36).slice(2,6),...p,t,testo:'',foto:[]},true)}
$('bN').onclick=nuova;
async function riduci(f){const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,2000/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));c.width=c.height=0;if(!b)throw 0;return b}finally{URL.revokeObjectURL(u)}}
async function salva(){cur.testo=$('eX').value.trim();const n=cur;await tx('readwrite',o=>o.put(n))}
async function prendi(e){const l=[...e.target.files];e.target.value='';for(const f of l){try{const b=await riduci(f);if(!cur)return;cur.foto.push(b);foto();await salva()}catch(x){alert('Non riesco a leggere questa foto.')}}disegna()}
$('eS').onchange=prendi;$('eL').onchange=prendi;
$('eK').onclick=async()=>{if(!$('eX').value.trim()&&!cur.foto.length)return alert('Scriva qualcosa o aggiunga una foto.');$('eK').disabled=true;try{await salva();chiudi();disegna()}catch(e){$('eK').disabled=false;alert('Nota non salvata: lo spazio sul telefono potrebbe essere esaurito.')}};
let prima=null;const apriEs=n=>{prima=n;apri(n)};
$('eA').onclick=async()=>{const c=cur,es=$('eD').hidden===false;if((c.foto.length!==(es?prima.foto.length:0)||$('eX').value.trim()!==(es?prima.testo:''))&&!confirm('Abbandono le modifiche?'))return;if(es)await tx('readwrite',o=>o.put(prima));else await tx('readwrite',o=>o.delete(c.id));chiudi();disegna()};
$('eD').onclick=async()=>{if(!confirm('Elimino questa nota e le sue foto? Non si può annullare.'))return;await tx('readwrite',o=>o.delete(cur.id));chiudi();disegna()};
async function disegna(){const N=await tutte();strato.clearLayers();for(const n of N){const[e,k]=utm(n.lat,n.lon);L.marker(en(e,k),{icon:L.divIcon({className:'nt',iconSize:[26,26],iconAnchor:[13,30]}),title:n.testo||'Nota'}).on('click',()=>apriEs(n)).addTo(strato)}return N}
async function elenco(){const N=(await disegna()).sort((a,b)=>b.t-a.t),l=$('lL');l.textContent='';$('lP').textContent=N.length?`${N.length} ${N.length===1?'nota':'note'}, solo su questo telefono.`:'Ancora nessuna nota. Sul sentiero tocchi «Nota qui».';$('lE').hidden=!N.length;
for(const n of N){const b=document.createElement('button');b.className='vn';if(n.foto[0]){const i=document.createElement('img');i.src=URL.createObjectURL(n.foto[0]);i.alt='';i.onload=()=>URL.revokeObjectURL(i.src);b.append(i)}const s=document.createElement('span'),m=document.createElement('small');s.textContent=n.testo||'Senza testo';m.textContent=data(n.t)+(n.quota==null?'':` · ${Math.round(n.quota)} m`);s.append(m);b.append(s);b.onclick=()=>apriEs(n);l.append(b)}$('el').classList.add('on')}
$('bE').onclick=elenco;$('lC').onclick=()=>$('el').classList.remove('on');
// ZIP senza compressione: note.csv, note.gpx e foto
const CT=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?i>>>1^0xEDB88320:i>>>1;return i>>>0}),crc=u=>{let c=~0;for(const b of u)c=CT[(c^b)&255]^c>>>8;return~c>>>0};
function zip(F){const P=[],D=[];let o=0;for(const[n,u]of F){const N=new TextEncoder().encode(n),h=new DataView(new ArrayBuffer(30)),d=new DataView(new ArrayBuffer(46)),c=crc(u);
h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,33,true);h.setUint32(14,c,true);h.setUint32(18,u.length,true);h.setUint32(22,u.length,true);h.setUint16(26,N.length,true);
d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(14,33,true);d.setUint32(16,c,true);d.setUint32(20,u.length,true);d.setUint32(24,u.length,true);d.setUint16(28,N.length,true);d.setUint32(42,o,true);
P.push(h.buffer,N,u);D.push(d.buffer,N);o+=30+N.length+u.length}const z=D.reduce((a,x)=>a+x.byteLength,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,F.length,true);e.setUint16(10,F.length,true);e.setUint32(12,z,true);e.setUint32(16,o,true);return new Blob([...P,...D,e.buffer],{type:'application/zip'})}
async function pacchetto(){const N=(await tutte()).sort((a,b)=>a.t-b.t),F=[],T_=new TextEncoder(),q=s=>`"${String(s).replace(/"/g,'""')}"`,x=s=>String(s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));let c='\ufeffdata;latitudine;longitudine;precisione_m;quota_gps_m;posizione;testo;foto\r\n',g='<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Carta Serina" xmlns="http://www.topografix.com/GPX/1/1">\n',i=0;
for(const n of N){i++;const nomi=[];for(let j=0;j<n.foto.length;j++){const f=`foto/nota${String(i).padStart(3,'0')}_${j+1}.jpg`;nomi.push(f);F.push([f,new Uint8Array(await n.foto[j].arrayBuffer())])}
c+=[data(n.t),n.lat.toFixed(6),n.lon.toFixed(6),n.manuale?'':Math.round(n.acc),n.quota==null?'':Math.round(n.quota),n.manuale?'manuale':'GPS',q(n.testo),q(nomi.join(', '))].join(';')+'\r\n';
g+=`<wpt lat="${n.lat}" lon="${n.lon}">${n.quota==null?'':`<ele>${n.quota.toFixed(1)}</ele>`}<time>${new Date(n.t).toISOString()}</time><name>${x((n.testo||'Nota '+i).slice(0,40))}</name><desc>${x(n.testo)}</desc></wpt>\n`}
F.unshift(['note.csv',T_.encode(c)],['note.gpx',T_.encode(g+'</gpx>')]);return zip(F)}
let pronto=null;
$('lE').onclick=async()=>{const b=$('lE');try{if(!pronto){b.disabled=true;b.textContent='Preparo…';const d=new Date();pronto=new File([await pacchetto()],`note_carta_${d.getFullYear()}${f2(d.getMonth()+1)}${f2(d.getDate())}.zip`,{type:'application/zip'});b.disabled=false}
if(navigator.canShare&&navigator.canShare({files:[pronto]})){try{await navigator.share({files:[pronto]})}catch(e){if(e.name==='NotAllowedError'){b.textContent='Pronto: tocchi per condividere';return}if(e.name!=='AbortError')throw e}}
else{const a=document.createElement('a');a.href=URL.createObjectURL(pronto);a.download=pronto.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);if(ANDROID)alert('File salvato nella cartella Download del telefono.')}}catch(e){alert('Esportazione non riuscita.')}pronto=null;b.disabled=false;b.textContent='Esporta note e foto'};
disegna();
