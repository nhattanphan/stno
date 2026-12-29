/* Results pages: #res-<sample>~<device>~<start>. One procedure of the lab program, with the four views of its Results tab.
   Uses the globals of index.html (S, DEV, FB, CR, KDB, esc, toast, pdocGet, …). Numbers: results-core.js. Files: results-read.js. */
import * as C from "./results-core.js?v=2";
const NAVY="#1c4166",MAG="#a31969",ORA="#d9822b",INK="#17283d",MUT="#4c5a6e",ZERO="#8fa0b4",GRID="#e6eaf0";
const mn=s=>String(s).replace(/-(?=[\d.])/g,"−"),sg=(x,n)=>mn((x>0?"+":"")+x.toFixed(n)),fmH=h=>mn((h>0?"+":"")+(+h.toFixed(1))),dg=a=>+(+a).toFixed(1)+"°";
const ohm=r=>!isFinite(r)||r==null?"–":r>=1000?(r/1000).toFixed(2)+" kΩ":r.toFixed(0)+" Ω";
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const dt=(s,y=1)=>{const m=s.match(/(\d+)-(\d+)-(\d+)_(\d+)-(\d+)/);return `${+m[3]} ${MON[m[2]-1]}${y?" "+m[1]:""}, ${m[4]}:${m[5]}`};
const day=s=>{const m=s.match(/(\d+)-(\d+)-(\d+)/);return `${+m[3]} ${MON[m[2]-1]} ${m[1]}`};
const KINDS=[["res","Resonance","largest peak"],["bb","Broadband","one sign between two modes"],["one","One sign","widest band, any shape"]];
const words=(k,h)=>k==="res"?[sg(h.v,2)+" mV",mn(`${h.f.toFixed(2)} GHz, ${fmH(h.H)} mT, ${(h.width*1e3).toFixed(0)} MHz wide`)]:[`${h.f1.toFixed(2)} to ${h.f2.toFixed(2)} GHz`,`mean ${sg(h.mean,2)} mV, ${fmH(h.H)} mT${h.width<1?", narrow":""}`];

/* ---------- store: index per sample (pdoc/res_<sid>) and one binary record per procedure (pdoc/rx_<sid>_<id>_<k>) ---------- */
const IDX={},IDL={};
export async function index(sid,fresh){if(!fresh&&IDX[sid])return IDX[sid];if(!IDL[sid])IDL[sid]=(async()=>{const o=(await pdocGet("res_"+sid))||{runs:{}};o.runs=o.runs||{};o.seen=o.seen||{};return IDX[sid]=o})().finally(()=>{delete IDL[sid]});return IDL[sid]}
export const runsOf=(sid,dev)=>Object.entries((IDX[sid]||{}).runs||{}).filter(([,r])=>dxKey(r.dev)===dxKey(dev)).map(([id,r])=>({id,...r})).sort((a,b)=>b.start.localeCompare(a.start));
/* broadband window of each map file, for the die page */
export const bands=sid=>{const o={};for(const r of Object.values((IDX[sid]||{}).runs||{}))for(const f of Object.keys(r.files))if(/_RF_/.test(f))o[f]=r.bb?{w:+(r.bb.f2-r.bb.f1).toFixed(2),f1:r.bb.f1,f2:r.bb.f2,m:r.bb.mean,a:r.bb.a,H:r.bb.H}:null;return o};
const CHUNK=640000;
const rxId=(sid,id,k)=>`rx_${sid}_${id}_${k}`;
async function rxPut(sid,id,u8){const {fs,db}=FB,n=Math.ceil(u8.length/CHUNK);for(let k=0;k<n;k++){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},CR.k,u8.subarray(k*CHUNK,(k+1)*CHUNK));await fs.setDoc(fs.doc(db,"pdoc",rxId(sid,id,k)),{t:fs.serverTimestamp(),iv:eb(iv),ct:eb(ct)})}return n}
const MEM=new Map();
async function rxGet(sid,id,r){const key=sid+"|"+id+"|"+r.rev;if(MEM.has(key))return MEM.get(key);const ck="x:"+sid+"|"+id;
  const P=(async()=>{let raw=await KDB.read(ck);if(!raw||raw.rev!==r.rev){if(!FB||navigator.onLine===false)throw new Error("offline");const {fs,db}=FB,L=[];for(let k=0;k<r.n;k++){const d=await fs.getDoc(fs.doc(db,"pdoc",rxId(sid,id,k)));if(!d.exists())throw new Error("record missing");const x=d.data();L.push({iv:x.iv,ct:x.ct})}raw={rev:r.rev,L};KDB.write(ck,raw)}
    const B=[];for(const x of raw.L)B.push(new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:ub(x.iv)},CR.k,ub(x.ct))));const u=new Uint8Array(B.reduce((a,b)=>a+b.length,0));let o=0;for(const b of B){u.set(b,o);o+=b.length}return C.unpack(u)})();
  MEM.set(key,P);if(MEM.size>6)MEM.delete(MEM.keys().next().value);P.catch(()=>MEM.delete(key));return P}
async function idxPut(sid,change){const {fs,db}=FB,ref=fs.doc(db,"pdoc","res_"+sid),d=await fs.getDoc(ref),o=d.exists()?await decB(CR.k,d.data()):{};o.runs=o.runs||{};o.seen=o.seen||{};change(o);await fs.setDoc(ref,{t:fs.serverTimestamp(),...(await encB(CR.k,o))});IDX[sid]=o;if(SD[sid])delete SD[sid]._d}

/* what the index keeps of a procedure, so that lists need no record */
export function entry(dev,parts){
  const maps=parts.filter(p=>p.V&&/^map/.test(p.stage)),B=C.analyse(maps),rh=parts.find(p=>/^rh/.test(p.stage)),h0=parts.find(p=>p.stage==="h0"),iv=parts.find(p=>p.stage==="iv"),H=maps.flatMap(p=>p.H),f=maps[0].f,o={dev,start:parts.map(p=>p.d).sort()[0],steps:parts.map(p=>p.stage),ang:B.angles.map(q=>q.angle),two:maps.some(p=>p.stage==="map"&&C.legs(p.H).length>1),P:maps[0].P,H:[Math.min(...H),Math.max(...H)],f:[f[0],f[f.length-1]],files:{}};
  const h=B.res&&B.res.res,w=B.bb&&B.bb.bb,n=rh&&C.rhNum(rh.R[0]);if(h)o.res={v:+h.v.toFixed(3),f:+h.f.toFixed(3),H:h.H,a:B.res.angle};if(w)o.bb={f1:+w.f1.toFixed(3),f2:+w.f2.toFixed(3),mean:+w.mean.toFixed(3),H:w.H,a:B.bb.angle};if(n)o.rh={tmr:+n.tmr.toFixed(1),lo:Math.round(n.lo),hi:Math.round(n.hi)};
  if(h0){const z=zeros(h0).filter(q=>q.zero).sort((a,b)=>Math.abs(b.v[b.i])-Math.abs(a.v[a.i]))[0];if(z)o.z={v:+z.v[z.i].toFixed(3),f:+z.f[z.i].toFixed(3)}}
  if(iv){const q=C.ivFit(iv.S[0].I,iv.S[0].V);o.iv={R0:q?Math.round(q.R0):null}}return o}
const zeros=p=>{const o=[];p.H.forEach((h,j)=>{const v=C.col(p,0,j);let i=-1;v.forEach((x,k)=>{if(isFinite(x)&&(i<0||Math.abs(x)>Math.abs(v[i])))i=k});if(i<0||!v[i])return;const z=Math.abs(h)<=5;o.push({key:"h"+j,zero:z,name:z&&j?`H = 0 after ${fmH(p.H[j-1])} mT`:`At ${fmH(h)} mT`,f:p.f,v,i,R:p.R[0][j],angle:p.ang[0],P:p.P})});return o.sort((a,b)=>b.zero-a.zero)};

/* nothing above 0.1 mV: a dead or unconnected device, not kept */
export const alive=e=>!!(e.res&&Math.abs(e.res.v)>=.1||e.bb);

/* ---------- adding measurements ---------- */
const uid=()=>Math.random().toString(36).slice(2,10);
/* items: {path,name,size,mtime,get()} */
export async function add(items,say){
  const M=await import("./results-read.js?v=2"),SDM=await import("./sd.js?v=2");await M.ready();
  let live=0;const T={},now=Date.now();
  for(const x of items){if(!/\.nc$/i.test(x.name)||/waiting_time_test/i.test(x.path)||!M.stamp(x.name))continue;const w=SDM.devOf(x.path);if(!w)continue;const sid=dxSid("VB01-23",w.die);if(!sdIs(sid))continue;if(x.mtime&&now-x.mtime<24e4){live++;continue}((T[sid]=T[sid]||{})[w.dev]=T[sid][w.dev]||[]).push({...x,d:M.stamp(x.name)})}
  let nRun=0,nFile=0,bad=0,found=0;
  for(const [sid,D] of Object.entries(T)){const I=await index(sid,1);
    for(const [dev,L] of Object.entries(D)){found+=L.length;const runs=runsOf(sid,dev),known={...I.seen};for(const r of runs)Object.assign(known,r.files);const open=I.part||{},isNew=x=>known[x.name]!==x.size||(open[x.name]&&open[x.name]!==x.mtime),N=L.filter(isNew);if(!N.length)continue;
      /* read again from the procedure before the oldest new file: a run that was not complete the last time is completed */
      const first=N.map(x=>x.d).sort()[0],from=(runs.find(r=>r.start<=first)||{}).start||"",R=L.filter(x=>x.d>=from).sort((a,b)=>a.d.localeCompare(b.d)),parts=[],num={},late={};
      for(const x of R){say(`${dev}: ${x.name}`);try{const u=new Uint8Array(await x.get()),p=M.readPart(x.name,u);if(p){p._s=x.size;if(p.part)late[x.name]=x.mtime||1;parts.push(p)}if(isNew(x)&&/_RF_/.test(x.name)){const q=await SDM.readFile(x.name,u);if(q)num[x.name]={dev,...q}}nFile++}catch(e){bad++;console.warn(x.path,e)}await new Promise(r=>setTimeout(r,0))}
      const G=M.group(parts),E={};for(const g of G){const pp=g.map(({_s,...q})=>q),e=entry(dev,pp);if(!alive(e))continue;g.forEach(p=>{e.files[p.file]=p._s});const id=dev+"_"+e.start,u=await M.pack(dev,pp);say(`${dev}: saving ${dt(e.start)}`);e.sz=u.length;e.rev=uid();e.n=await rxPut(sid,id,u);E[id]=e;nRun++}
      const used=new Set(Object.values(E).flatMap(e=>Object.keys(e.files)));
      await idxPut(sid,o=>{for(const [id,r] of Object.entries(o.runs))if(r.dev===dev&&r.start>=from&&!E[id])delete o.runs[id];Object.assign(o.runs,E);o.part=o.part||{};for(const x of R){if(late[x.name])o.part[x.name]=late[x.name];else delete o.part[x.name]}for(const x of R)if(!used.has(x.name))o.seen[x.name]=x.size;else delete o.seen[x.name]});
      if(Object.keys(num).length)await sdSave(sid,num)}}
  return {nRun,nFile,bad,live,found}}
/* a file made beforehand (format LRES1): the same records, ready to be stored */
export async function addBundle(buf,say){const u=new Uint8Array(buf),v=new DataView(buf),td=new TextDecoder();if(td.decode(u.subarray(0,5))!=="LRES1")throw new Error("not a results file");let o=5,n=0;const cnt=v.getUint32(o);o+=4;const by={},num={};
  for(let k=0;k<cnt;k++){const hl=v.getUint32(o),bl=v.getUint32(o+4);o+=8;const h=JSON.parse(td.decode(u.subarray(o,o+hl)));o+=hl;const b=u.slice(o,o+bl);o+=bl;const sid=dxSid("VB01-23",h.die);if(!sdIs(sid))continue;const id=h.e.dev+"_"+h.e.start;say(`${h.e.dev}: saving ${dt(h.e.start)}`);h.e.rev=uid();h.e.sz=b.length;h.e.n=await rxPut(sid,id,b);(by[sid]=by[sid]||{})[id]=h.e;Object.assign(num[sid]=num[sid]||{},h.sd||{});n++}
  for(const [sid,E] of Object.entries(by))await idxPut(sid,x=>Object.assign(x.runs,E));for(const [sid,F] of Object.entries(num))if(Object.keys(F).length)await sdSave(sid,F);return {nRun:n}}

/* the folder of the lab PC, remembered by the browser (Chrome, Edge); elsewhere the ordinary file dialog */
const canDir=()=>!!window.showDirectoryPicker;
async function walk(h,path,out,deep){for await(const e of h.values()){const p=path+"/"+e.name;if(e.kind==="directory"){if(/^(__pycache__|waiting_time_test)$/.test(e.name))continue;if(deep||/VB01/i.test(e.name))await walk(e,p,out,true)}else if(/\.nc$/i.test(e.name)&&/VB01/i.test(p)){const f=await e.getFile();out.push({path:p,name:e.name,size:f.size,mtime:f.lastModified,get:()=>f.arrayBuffer()})}}return out}
let busy=false;
export async function run(kind,files){if(busy)return;busy=true;const say=t=>{document.querySelectorAll("[data-ressay]").forEach(e=>{e.textContent=t;const D=e.closest("details");if(D)D.open=true})};
  try{let items=[];if(kind==="dir"){let h=kind==="dir"&&files!=="new"?await KDB.read("resdir"):null;if(h&&(await h.queryPermission({mode:"read"}))!=="granted"&&(await h.requestPermission({mode:"read"}))!=="granted")h=null;if(!h){h=await window.showDirectoryPicker({id:"laf-nc",mode:"read"});await KDB.write("resdir",h)}say("Looking for new measurements…");items=await walk(h,h.name,[],/VB01/i.test(h.name))}
    else{const B=[];for(const f of files)if(!/\.nc$/i.test(f.name)&&f.size>9&&await f.slice(0,5).text()==="LRES1")B.push(f);let n=0; /* by content: a phone may change the ending; no accept list, iPhones grey out endings they do not know */
      for(const f of B)n+=(await addBundle(await f.arrayBuffer(),say)).nRun;if(B.length){done(`${n} procedure${n===1?"":"s"} added`);return}
      items=[...files].map(f=>({path:f.webkitRelativePath||f.name,name:f.name,size:f.size,mtime:f.lastModified,get:()=>f.arrayBuffer()}))}
    const r=await add(items,say);done(!r.found&&!r.live?"No VB01-23 measurement found here.":[r.nRun?`${r.nRun} procedure${r.nRun===1?"":"s"} added or completed`:"Nothing new: everything is already here",r.live?`${r.live} file${r.live===1?" is":"s are"} still being written, come back when the run is finished`:"",r.bad?`${r.bad} could not be read`:""].filter(Boolean).join(" · "))}
  catch(e){if(e.name==="AbortError")say("");else{console.warn(e);say("Not added: "+(e.code||e.message))}}finally{busy=false}
  function done(t){render();if(V.el&&V.el.isConnected)mount(V.el);setTimeout(()=>say(t),60);toast(t)}}
export const addBox=()=>`<div class="row rvadd">${canDir()?`<button type="button" class="btn primary sm" data-resadd="dir">Add new measurements</button><button type="button" class="btn ghost sm" data-resadd="new">Another folder</button>`:`<label class="btn primary sm">Choose folder<input type="file" data-resfiles webkitdirectory multiple hidden></label>`}<label class="btn ghost sm">Choose files<input type="file" data-resfiles="files" multiple hidden></label></div><p class="note" data-ressay role="status"></p>`;
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-resadd]");if(b)run("dir",b.dataset.resadd==="new"?"new":null)});
document.addEventListener("change",e=>{if(e.target.matches&&e.target.matches("[data-resfiles]")&&e.target.files.length)run("files",e.target.files)});

/* ---------- plots ---------- */
const RB=["053061","2166ac","4393c3","92c5de","d1e5f0","f7f7f7","fddbc7","f4a582","d6604d","b2182b","67001f"].map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))),LUT=new Uint8Array(1024*4);
for(let i=0;i<1024;i++){const u=i/1023*10,k=Math.min(9,u|0),t=u-k;for(let c=0;c<3;c++)LUT[i*4+c]=RB[k][c]*(1-t)+RB[k+1][c]*t;LUT[i*4+3]=255}
function ticks(a,b,n){const r=(b-a)/Math.max(n,1),m=10**Math.floor(Math.log10(r)),s=[1,2,2.5,5,10].map(k=>k*m).find(k=>k>=r*.999)||m*10,o=[];for(let x=Math.ceil(a/s-1e-9)*s;x<=b+s*1e-9;x+=s)o.push(Math.abs(x)<s*1e-6?0:+x.toPrecision(12));return {o,d:Math.max(0,-Math.floor(Math.log10(s)+1e-9)+(/[^0]25|^25/.test(String(+(s/m).toPrecision(3)).replace(".",""))?1:0))}}
const FT="'Segoe UI',system-ui,sans-serif";
/* order of the columns of a map, for the direction that holds column j */
function side(H,j){const g=C.legs(H),l=j==null?g[0]:g.find(q=>q.includes(j))||g[0],o=[...l].sort((a,b)=>H[a]-H[b]);return {o,up:H[l[l.length-1]]>=H[l[0]],one:g.length<2}}
export const lim=v=>{const s=[];const st=Math.max(1,v.length>>14);for(let i=0;i<v.length;i+=st)if(isFinite(v[i]))s.push(Math.abs(v[i]));s.sort((a,b)=>a-b);return s[Math.floor((s.length-1)*.99)]||1};
export function heat(x,X,Y,W,H,d,p,a,o,L){const w=Math.max(1,Math.round(W*d)),h=Math.max(1,Math.round(H*d)),im=new ImageData(w,h),D=im.data,Hs=o.map(j=>p.H[j]),f=p.f,nh=p.H.length,v=p.V[a],h0=Hs[0],h1=Hs[Hs.length-1],cx=new Int32Array(w),cy=new Int32Array(h);
  let k=0;for(let i=0;i<w;i++){const q=h0+(i+.5)/w*(h1-h0);while(k<Hs.length-1&&Math.abs(Hs[k+1]-q)<=Math.abs(Hs[k]-q))k++;cx[i]=o[k]}
  k=0;for(let i=h-1;i>=0;i--){const q=f[0]+(h-i-.5)/h*(f[f.length-1]-f[0]);while(k<f.length-1&&Math.abs(f[k+1]-q)<=Math.abs(f[k]-q))k++;cy[i]=k*nh}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const z=v[cy[j]+cx[i]],q=(j*w+i)*4;if(!isFinite(z)){D[q]=D[q+1]=D[q+2]=236;D[q+3]=255;continue}let c=Math.round((z/L+1)*511.5);c=(c<0?0:c>1023?1023:c)*4;D[q]=LUT[c];D[q+1]=LUT[c+1];D[q+2]=LUT[c+2];D[q+3]=255}
  const t=document.createElement("canvas");t.width=w;t.height=h;t.getContext("2d").putImageData(im,0,0);x.drawImage(t,X,Y,W,H)}
const star=(x,X,Y,r=7.5)=>{x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;x[i?"lineTo":"moveTo"](X+q*Math.cos(a),Y+q*Math.sin(a))}x.closePath();x.fillStyle="#ffd400";x.fill();x.lineWidth=1;x.strokeStyle="#000";x.stroke()};
const dot=(x,X,Y,c)=>{x.beginPath();x.arc(X,Y,5,0,7);x.fillStyle=c;x.fill();x.lineWidth=1.6;x.strokeStyle="#fff";x.stroke()};
/* s: {title,xl,yl,x:[a,b],y:[a,b],lines:[{x,y,c,w,dots,al,line,name}],bands,vline,zero,star,dot,heat:{p,a,o,L},seg,bar,tip(px,py)->{t,x,y},click(x,y),cat} */
export function paint(x,s,W,H,d){const cb=s.heat?44:0,l=s.yl?52:34,r=(s.right||10)+cb,t=26,b=s.xl?40:22,w=Math.max(20,W-l-r),h=Math.max(20,H-t-b),X=q=>l+(q-s.x[0])/(s.x[1]-s.x[0])*w,Y=q=>t+(1-(q-s.y[0])/(s.y[1]-s.y[0]))*h;
  s._g={l,t,w,h,X,Y};x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);if(s.bg){x.fillStyle="#fff";x.fillRect(0,0,W,H)}
  x.textBaseline="middle";x.font=`600 13px ${FT}`;x.fillStyle=NAVY;x.textAlign="left";let tt=mn(s.title||"");while(tt.length>4&&x.measureText(tt).width>W-l-4)tt=tt.slice(0,-2)+"…";x.fillText(tt,l,11);
  const tx=s.xt?{o:s.xt.filter(q=>q>=s.x[0]&&q<=s.x[1]),d:0}:ticks(s.x[0],s.x[1],Math.max(3.2,w/64)),ty=ticks(s.y[0],s.y[1],h/38);x.font=`11.5px ${FT}`;
  if(!s.heat){x.strokeStyle=GRID;x.lineWidth=1;x.beginPath();for(const q of tx.o){x.moveTo(X(q),t);x.lineTo(X(q),t+h)}for(const q of ty.o){x.moveTo(l,Y(q));x.lineTo(l+w,Y(q))}x.stroke()}
  x.save();x.beginPath();x.rect(l-1,t-1,w+2,h+2);x.clip();
  if(s.heat)heat(x,l,t,w,h,d,s.heat.p,s.heat.a,s.heat.o,s.heat.L);
  for(const q of s.bands||[]){x.fillStyle="rgba(217,130,43,.2)";x.fillRect(X(q[0]),t,X(q[1])-X(q[0]),h)}
  if(s.zero&&s.y[0]<0&&s.y[1]>0){x.strokeStyle=ZERO;x.lineWidth=1;x.beginPath();x.moveTo(l,Y(0));x.lineTo(l+w,Y(0));x.stroke()}
  if(s.zx){x.strokeStyle=ZERO;x.lineWidth=1;x.beginPath();x.moveTo(X(0),t);x.lineTo(X(0),t+h);x.stroke()}
  if(s.vline!=null){x.setLineDash([5,4]);x.strokeStyle=s.vc||ZERO;x.lineWidth=1.3;x.beginPath();x.moveTo(X(s.vline),t);x.lineTo(X(s.vline),t+h);x.stroke();x.setLineDash([])}
  for(const q of s.lines||[]){x.globalAlpha=q.al||1;x.strokeStyle=x.fillStyle=q.c;x.lineWidth=q.w||1.6;x.lineJoin="round";if(q.line!==0){x.beginPath();let on=0;for(let i=0;i<q.x.length;i++){const y=q.y[i];if(y==null||!isFinite(y)){on=0;continue}x[on?"lineTo":"moveTo"](X(q.x[i]),Y(y));on=1}x.stroke()}
    if(q.dots){for(let i=0;i<q.x.length;i++){const y=q.y[i];if(y==null||!isFinite(y))continue;x.beginPath();x.arc(X(q.x[i]),Y(y),q.dots,0,7);x.fill()}}x.globalAlpha=1}
  if(s.seg){x.strokeStyle=ORA;x.lineWidth=4;x.beginPath();x.moveTo(X(s.seg[0]),Y(s.seg[1]));x.lineTo(X(s.seg[0]),Y(s.seg[2]));x.stroke()}
  x.restore();for(const q of s.dotsAt||[])dot(x,X(q[0]),Y(q[1]),q[2]);if(s.star)star(x,X(s.star[0]),Y(s.star[1]));
  x.strokeStyle="#c3ccd8";x.lineWidth=1;x.strokeRect(l+.5,t+.5,w-1,h-1);x.fillStyle=MUT;x.textAlign="center";let last=-1e9;for(const q of tx.o){const u=mn(s.xf?s.xf(q):q.toFixed(tx.d)),z=x.measureText(u).width/2,c=X(q);if(c-z<last+7)continue;last=c+z;x.fillText(u,c,t+h+12)}
  x.textAlign="right";for(const q of ty.o)x.fillText(mn(q.toFixed(ty.d)),l-6,Y(q));x.fillStyle=INK;x.font=`12px ${FT}`;x.textAlign="center";if(s.xl)x.fillText(s.xl,l+w/2,t+h+30);if(s.yl){x.save();x.translate(11,t+h/2);x.rotate(-Math.PI/2);x.fillText(s.yl,0,0);x.restore()}
  if(s.heat){const L=s.heat.L,X0=l+w+8,n=Math.round(h);for(let i=0;i<n;i++){const c=Math.round((1-i/n)*1023)*4;x.fillStyle=`rgb(${LUT[c]},${LUT[c+1]},${LUT[c+2]})`;x.fillRect(X0,t+i,8,1.5)}const q=ticks(-L,L,h/38);x.fillStyle=MUT;x.font=`11px ${FT}`;x.textAlign="left";for(const v of q.o)x.fillText(mn(v.toFixed(q.d)),X0+12,t+(1-(v+L)/2/L)*h)}
  if(s.ramp){const w0=Math.min(150,w*.4),X0=l+w-w0-14,y=t+12;for(let i=0;i<w0;i++){x.fillStyle=angCol(s.ramp[0]+i/w0*(s.ramp[1]-s.ramp[0]));x.fillRect(X0+i,y-4,1.5,8)}x.fillStyle=INK;x.font=`11.5px ${FT}`;x.textAlign="center";for(const q of [s.ramp[0],90,s.ramp[1]])if(q===90?s.ramp[0]<60&&s.ramp[1]>120:1)x.fillText(q+"°",X0+(q-s.ramp[0])/(s.ramp[1]-s.ramp[0])*w0,y+13)}
  const K=(s.ramp?[]:s.lines||[]).filter(q=>q.name).sort((a,b)=>(a.n||0)-(b.n||0));if(K.length>1&&s.key!==0){x.font=`11.5px ${FT}`;x.textAlign="left";let a=l+10,y=t+12;for(const q of K){const u=mn(q.name),z=x.measureText(u).width+32;if(a+z>l+w-4){a=l+10;y+=16}x.globalAlpha=1;x.strokeStyle=q.c;x.lineWidth=2.4;x.beginPath();x.moveTo(a,y);x.lineTo(a+16,y);x.stroke();x.fillStyle=INK;x.fillText(u,a+21,y);a+=z}}}
function plot(host,h){host.innerHTML=`<canvas></canvas><canvas class="ov"></canvas>`;const [c,o]=host.children,P={host,s:null,set(s){P.s=s;P.draw()},draw(){const s=P.s,W=host.clientWidth,H=h||host.clientHeight;if(!s||W<40)return;const d=Math.min(3,devicePixelRatio||1);for(const q of [c,o]){q.width=W*d;q.height=H*d;q.style.width=W+"px";q.style.height=H+"px"}paint(c.getContext("2d"),s,W,H,d);P.W=W;P.H=H;P.d=d;c.setAttribute("role","img");c.setAttribute("aria-label",mn(s.title||s.yl||""))}};
  const at=e=>{const s=P.s,g=s&&s._g;if(!g)return null;const r=o.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;if(px<g.l-6||px>g.l+g.w+6||py<g.t-4||py>g.t+g.h+8)return null;return [s.x[0]+(Math.min(Math.max(px,g.l),g.l+g.w)-g.l)/g.w*(s.x[1]-s.x[0]),s.y[0]+(1-(Math.min(Math.max(py,g.t),g.t+g.h)-g.t)/g.h)*(s.y[1]-s.y[0]),px,py]};
  const off=()=>{const x=o.getContext("2d");x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,o.width,o.height);host.classList.remove("hot")};
  const tip=e=>{off();const a=at(e);if(!a||!P.s.tip)return;const t=P.s.tip(a[0],a[1],a[2],a[3]);if(!t)return;const x=o.getContext("2d"),g=P.s._g;x.setTransform(P.d,0,0,P.d,0,0);const X=g.X(t.x),Y=t.y==null?null:g.Y(t.y);x.strokeStyle="rgba(23,40,61,.35)";x.lineWidth=1;x.beginPath();x.moveTo(X,g.t);x.lineTo(X,g.t+g.h);if(P.s.heat&&Y!=null){x.moveTo(g.l,Y);x.lineTo(g.l+g.w,Y)}x.stroke();if(Y!=null&&!P.s.heat)dot(x,X,Math.max(g.t,Math.min(g.t+g.h,Y)),t.c||NAVY);
    x.font=`600 12px ${FT}`;const u=mn(t.t),w=x.measureText(u).width+16,tx=Math.max(2,Math.min(P.W-w-2,X-w/2)),y0=(Y==null?a[3]:Y),ty=y0-34>g.t-4?y0-34:y0+14;x.fillStyle=INK;x.beginPath();x.roundRect(tx,ty,w,22,6);x.fill();x.fillStyle="#fff";x.textAlign="left";x.textBaseline="middle";x.fillText(u,tx+8,ty+11.5);if(P.s.click)host.classList.add("hot")};
  o.addEventListener("pointermove",tip);o.addEventListener("pointerleave",off);o.addEventListener("click",e=>{const a=at(e);if(a&&P.s.click){P.s.click(...a);if(e.pointerType==="touch"||matchMedia("(hover:none)").matches)tip(e);else off()}});return P}
const span=(v,z=0,m=.08)=>{let a=1e99,b=-1e99;for(const x of v)if(x!=null&&isFinite(x)){a=Math.min(a,x);b=Math.max(b,x)}if(a>b)return [0,1];if(z){a=Math.min(a,0);b=Math.max(b,0)}const d=(b-a||Math.abs(a)||1)*m;return [a-d,b+d]};
const nearest=(L,x)=>{let b=0;for(let i=1;i<L.length;i++)if(Math.abs(L[i]-x)<Math.abs(L[b]-x))b=i;return b};
/* 0° blue, in plane grey, beyond 90° orange */
const FEW=["#4e86b8",ORA,MAG,NAVY,"#1b7f5c","#6b7f96"];
const angCol=a=>{if(V.B.angles.length<=6){const i=V.B.angles.findIndex(q=>Math.abs(q.angle-a)<1);return FEW[Math.max(0,i)%6]}const t=Math.min(1,Math.abs(a-90)/90),A=a<=90?[24,96,190]:[205,92,24],g=[120,128,140];return `rgb(${A.map((c,i)=>Math.round(g[i]+(c-g[i])*t**.8)).join(",")})`};

/* ---------- the page ---------- */
const V={el:null};
export const hash=(sid,dev,start)=>`#res-${sid}~${encodeURIComponent(dev)}${start?"~"+start:""}`;
export async function mount(el){V.el=el;const sid=el.dataset.sid,dev=el.dataset.dev,want=el.dataset.run;const smp=S.samples.find(s=>s._id===sid);
  const crumb=`<nav class="crumb" aria-label="Breadcrumb"><a href="#samples">Samples</a><i></i><a href="#die-${esc(sid)}">${esc(smp?smp.name:sid)}</a><i></i><a href="${devHash(sid,dev)}">${esc(dev)}</a></nav>`;
  if(!el.firstChild)el.innerHTML=`<div class="rvh">${crumb}<h2 class="dtitle">${esc(dev)} results</h2></div>${SKEL("list")}`;
  try{await index(sid)}catch(e){el.innerHTML=`<div class="rvh">${crumb}<h2 class="dtitle">${esc(dev)} results</h2></div><div class="empty">The results could not be loaded (${esc(e.message)}). <button type="button" class="btn sm" data-rvagain>Try again</button></div>`;el.querySelector("[data-rvagain]").onclick=()=>{el.innerHTML="";mount(el)};return}
  if(!el.isConnected)return;const R=runsOf(sid,dev);
  if(!R.length){el.innerHTML=`<div class="rvh">${crumb}<h2 class="dtitle">${esc(dev)} results</h2></div><div class="empty">No spin-diode procedure of this device is here yet.</div><section class="rvsec"><h3>Add measurements</h3><p class="note">On the lab PC, choose the folder <span class="mono">D:\\Tan</span>. The files are read on this computer; the hub keeps the curves, encrypted.</p>${addBox()}</section>`;return}
  const r=R.find(x=>x.start===want)||R[0];V.sid=sid;V.dev=dev;V.R=R;V.r=r;
  el.innerHTML=`<div class="rvh">${crumb}<div class="rvt"><h2 class="dtitle">${esc(dev)} results</h2><div class="rvtool">${R.length>1?`<button type="button" class="ibtn" data-rvstep="1" aria-label="Earlier procedure" title="Earlier procedure"${r===R[R.length-1]?" disabled":""}>${IC("prev")}</button><select id="rvrun" aria-label="Procedure">${R.map(x=>`<option value="${x.start}"${x===r?" selected":""}>${esc(dt(x.start))} · ${x.ang.length} angle${x.ang.length===1?"":"s"}${x.two?" · both directions":""}</option>`).join("")}</select><button type="button" class="ibtn" data-rvstep="-1" aria-label="Later procedure" title="Later procedure"${r===R[0]?" disabled":""}>${IC("next")}</button>`:""}<button type="button" class="ibtn" data-rvlink aria-label="Copy the link to this page" title="Copy link">${IC("link")}</button></div></div>
    <p class="note rvsub">${esc(dt(r.start))}. ${mn(`${(10*Math.log10(r.P)).toFixed(0)} dBm`)} at the device, ${r.ang.length} angle${r.ang.length===1?"":"s"}, ${mn(`${r.H[0]} to ${r.H[1]>0?"+":""}${r.H[1]} mT`)}${r.two?" and back":""}, ${r.f[0].toFixed(1)} to ${r.f[1].toFixed(1)} GHz. θ from the film normal: 0° out of plane, 90° in plane.</p></div>
    <div class="rvviews" role="tablist" aria-label="Measurement"></div><div class="rvbody" id="rvbody">${SKEL("list")}</div>
    <details class="rmmbulk rvmore"><summary>Add measurements, and how the numbers are computed</summary><p class="note">On the lab PC, choose the folder <span class="mono">D:\\Tan</span> once; after that, one click adds what is new. The files are read on that computer; the hub keeps the curves, encrypted, for the team.</p>${addBox()}<p class="note"><b>Resonance:</b> largest peak of |V| that falls below half of its height on both sides. <b>Broadband</b> (after S. Panigrahy, U. Ebels et al.): V keeps one sign between two lobes of opposite sign, each at least 25 % of the largest |V|; best = width × mean |V|. <b>One sign:</b> widest band of one sign that stays above a quarter of its largest value. Each point must also show at a neighbouring field. <b>Absorbed</b> assumes a purely resistive load on 50 Ω: no S₁₁, cable or bond-wire losses.</p></details>`;
  const body=el.querySelector("#rvbody");
  try{const h=await rxGet(sid,r.id,r);if(V.r!==r||!el.isConnected)return;V.h=h;const maps=h.parts.filter(p=>p.V&&/^map/.test(p.stage));V.B=C.analyse(maps);V.E={};const A=V.B.angles;V.sel=Object.fromEntries(KINDS.map(([k])=>[k,V.B[k]?A.indexOf(V.B[k]):-1]));V.j={};V.f={};V.at={};V.rh=null;V.same=true;V.kind=V.kind||"res";V.view=V.view||"map";extra()}
  catch(e){console.warn(e);body.innerHTML=`<div class="empty">This procedure could not be loaded (${esc(e.message)}). <button type="button" class="btn sm" data-rvagain>Try again</button></div>`;body.querySelector("[data-rvagain]").onclick=()=>mount(el);return}
  views();draw()}
/* R(H), I-V and zero-field spectra of this procedure; what it does not have comes from the procedure closest in time, with its date */
function extra(){const t=x=>Date.parse(x.start.replace("_","T").replace(/-(\d\d)-(\d\d)$/,":$1:$2")),near=k=>V.R.filter(x=>x!==V.r&&x.steps.some(s=>k==="rh"?/^rh/.test(s):s===k)).sort((a,b)=>Math.abs(t(a)-t(V.r))-Math.abs(t(b)-t(V.r)))[0];
  for(const k of ["rh","iv","h0"]){const own=V.h.parts.some(p=>k==="rh"?/^rh/.test(p.stage):p.stage===k);V.E[k]={own,from:own?V.r:near(k)||null}}}
async function partsOf(k){const e=V.E[k];if(e.parts)return e.parts;if(!e.from)return e.parts=[];const h=e.own?V.h:await rxGet(V.sid,e.from.id,e.from);return e.parts=h.parts.filter(p=>k==="rh"?/^rh/.test(p.stage):p.stage===k)}
function views(){const r=V.r,b=V.B.res&&V.B.res.res,E=V.E,tag=(k,t)=>E[k].from?t(E[k].from)+(E[k].own?"":`, ${day(E[k].from.start).replace(/ \d{4}$/,"")}`):"not measured";
  const T={map:b?sg(b.v,2)+" mV":"no resonance",rh:tag("rh",x=>x.rh?`TMR ${x.rh.tmr.toFixed(0)} %`:"measured"),iv:tag("iv",x=>x.iv&&x.iv.R0?ohm(x.iv.R0):"measured"),h0:tag("h0",x=>x.z?sg(x.z.v,2)+" mV":"measured")};
  if(!E.rh.from&&V.B.angles.length)T.rh="during the map";
  V.el.querySelector(".rvviews").innerHTML=[["map","Spin-diode map"],["rh","R(H)"],["iv","I–V"],["h0","Zero-field spectra"]].map(([k,n])=>`<button type="button" role="tab" data-rvview="${k}" aria-selected="${V.view===k}"><b>${n}</b><span>${esc(T[k])}</span></button>`).join("")}
const PL=[];
function draw(){PL.length=0;const b=V.el.querySelector("#rvbody");({map:vMap,rh:vRH,iv:vIV,h0:vH0})[V.view](b)}
const redo=()=>PL.forEach(p=>p.draw());let rz=0;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{if(V.el&&V.el.isConnected)redo()},120)});
const mk=(host,h)=>{const p=plot(host,h);PL.push(p);return p};
const none=(k)=>({rh:"No R(H) for this device yet.",iv:"No I–V for this device yet. Switch on “I–V at zero field” in the procedure.",h0:"No zero-field spectra for this device yet. They are a step of the procedure."})[k];
const fromNote=k=>V.E[k].from&&!V.E[k].own?`<p class="rvfrom">Not measured in this procedure: shown from ${esc(dt(V.E[k].from.start))}.</p>`:"";
const tools=`<div class="rhx rvx"><button type="button" data-rvpng>Save as picture</button><button type="button" data-rvcsv>Save the curves (CSV)</button></div>`;

/* spin-diode map */
function cell(k,q,i,top){const h=q[k];if(!h)return `<span class="rvc none">none</span>`;const [a,b]=words(k,h),best=V.B[k]===q;return `<button type="button" class="rvc${best?" best":""}" data-rvc="${k}|${i}" aria-pressed="${V.sel[k]===i}"><i style="--g:${Math.max(.06,C.score[k](h)/top).toFixed(3)}"></i><b>${a}</b><small>${b}</small></button>`}
function vMap(b){const A=V.B.angles,many=A.length>6,top=Object.fromEntries(KINDS.map(([k])=>[k,Math.max(...A.map(q=>q[k]?C.score[k](q[k]):0),1e-9)]));
  const list=`<div class="rvlist${many?" many":""}"><span></span>${KINDS.map(([k,n,s])=>`<div class="rvk" data-k="${k}"><b>${n}</b><small>${s}</small></div>`).join("")}${A.map((q,i)=>`<span class="rva">${dg(q.angle)}</span>${KINDS.map(([k])=>`<div class="rvw" data-k="${k}">${cell(k,q,i,top[k])}</div>`).join("")}`).join("")}</div>`;
  b.innerHTML=`<div class="seg dseg rvpick" role="group" aria-label="What to look for">${KINDS.map(([k,n])=>`<button type="button" data-rvkind="${k}" aria-pressed="${V.kind===k}">${n}</button>`).join("")}</div>
   ${many?`<div class="rvcols rvang">${KINDS.map(([k,n,s])=>`<section data-k="${k}"><div class="rvk"><b>${n}</b><small>${s}</small></div><div class="rvp" data-p="a_${k}" style="height:170px"></div></section>`).join("")}</div>`:list}
   <div class="rvcols${many?"":" ind"}">${KINDS.map(([k])=>`<section data-k="${k}"><div class="rvp" data-p="s_${k}" style="height:230px"></div><div class="rvp" data-p="m_${k}" style="height:270px"></div><dl class="rvnum" data-n="${k}"></dl></section>`).join("")}</div>${tools}
   <section class="rvsec"><div class="rvsh"><h3>Maps at all angles</h3><label class="rvsw"><input type="checkbox" data-rvsame${V.same?" checked":""}> Same colour scale</label></div><div class="rvminis${A.length<5?" few":A.length>16?" nine":""}">${A.map((q,i)=>`<button type="button" data-rvm="${i}"><canvas></canvas><span>${dg(q.angle)}</span></button>`).join("")}</div></section>
   ${many?`<section class="rvsec"><h3>Best points at each angle</h3>${list}</section>`:""}
   <section class="rvsec"><div class="rvsh"><h3>Largest signal at each angle</h3><button type="button" class="btn ghost sm" data-rvcopy>Copy the table</button></div>${numTable()}</section>`;
  b.dataset.kind=V.kind;const P={};b.querySelectorAll("[data-p]").forEach(e=>{P[e.dataset.p]=mk(e,parseInt(e.style.height))});V.P=P;if(many)KINDS.forEach(([k])=>drawAng(k));KINDS.forEach(([k])=>drawKind(k));minis()}
function drawAng(k){const A=V.B.angles,p=V.P["a_"+k];if(!p)return;const y=A.map(q=>q[k]?C.score[k](q[k]):null),x=A.map(q=>q.angle),b=V.B[k];
  p.set({title:"",yl:k==="res"?"|V| (mV)":"width × |V| (GHz·mV)",xl:"angle θ (°)",x:[Math.min(...x)-4,Math.max(...x)+4],y:[0,span(y,1)[1]*1.04],xt:Math.max(...x)>100?[0,30,60,90,120,150,180]:[0,15,30,45,60,75,90],lines:[{x,y,c:NAVY,w:1.4,dots:3.4}],dotsAt:[...(b?[[b.angle,C.score[k](b[k]),MAG]]:[]),...(V.sel[k]>=0&&A[V.sel[k]][k]&&A[V.sel[k]]!==b?[[A[V.sel[k]].angle,C.score[k](A[V.sel[k]][k]),NAVY]]:[])],
    tip:q=>{const i=nearest(x,q),h=A[i][k];return h?{x:x[i],y:y[i],t:`${dg(x[i])}: ${words(k,h)[0]}, ${fmH(h.H)} mT`}:{x:x[i],y:0,t:`${dg(x[i])}: none`}},click:q=>{const i=nearest(x,q);if(A[i][k])pick(k,i)}})}
function cur(k){const i=V.sel[k];if(i<0)return null;const q=V.B.angles[i],j=V.j[k]!=null?V.j[k]:q[k]?q[k].j:null;if(j==null)return null;const v=C.col(q.part,q.a,j),best=q[k]&&q[k].j===j,h=best?q[k]:C.FIND[k](q.part.f,v);return {q,j,v,h,best,H:q.part.H[j],R:q.part.R[q.a][j]}}
function drawKind(k){const s=V.P["s_"+k],m=V.P["m_"+k],N=V.el.querySelector(`[data-n="${k}"]`),c=cur(k);if(!c){const t={title:"none on this device",x:[0,1],y:[0,1]};s.set(t);m.host.hidden=true;N.innerHTML="";return}m.host.hidden=false;
  const {q,j,v,h,best,H,R}=c,p=q.part,f=p.f,x=[f[0],f[f.length-1]],col=best&&q===V.B[k]?MAG:NAVY,o=side(p.H,j),L=lim(p.V[q.a]),fi=V.f[k]!=null?nearest(f,V.f[k]):null;
  const setF=y=>{V.f[k]=y;drawKind(k)};
  s.set({title:`${dg(q.angle)}, ${fmH(H)} mT${h?"":": nothing here"}`,xl:"f (GHz)",yl:"V (mV)",x,y:span(v,1),zero:1,bands:h?[[h.f1,h.f2]]:[],lines:[{x:f,y:v,c:NAVY}],star:h&&k==="res"?[h.f,h.v]:null,dotsAt:fi!=null?[[f[fi],v[fi],MAG]]:[],tip:u=>{const i=nearest(f,u);return isFinite(v[i])?{x:f[i],y:v[i],t:`${f[i].toFixed(2)} GHz: ${sg(v[i],3)} mV`}:null},click:setF});
  const Hs=o.o.map(i=>p.H[i]);m.set({title:`Map at ${dg(q.angle)} (mV), field going ${o.up?"up":"down"}`,xl:"μ₀H (mT)",yl:"f (GHz)",x:[Hs[0],Hs[Hs.length-1]],y:x,heat:{p,a:q.a,o:o.o,L},vline:H,vc:col,star:h&&k==="res"?[H,h.f]:null,seg:h&&k!=="res"?[H,h.f1,h.f2]:null,
    tip:(a,b)=>{const i=o.o[nearest(Hs,a)],l=nearest(f,b),z=p.V[q.a][l*p.H.length+i];return {x:p.H[i],y:f[l],t:`${fmH(p.H[i])} mT, ${f[l].toFixed(2)} GHz: ${isFinite(z)?sg(z,3)+" mV":"not measured"}`}},click:a=>{V.j[k]=o.o[nearest(Hs,a)];drawKind(k)}});
  const M=R?C.absorbed(R):null,w=fi!=null?v[fi]:h?(k==="res"?h.v:h.mean):null,rows=[];
  if(h&&k==="res")rows.push(["Peak",`${sg(h.v,2)} mV at ${h.f.toFixed(2)} GHz`],["Width at half height",`${(h.width*1e3).toFixed(0)} MHz, Q ${(h.f/h.width).toFixed(1)}`]);
  if(h&&k!=="res")rows.push(["Band",`${h.f1.toFixed(2)} to ${h.f2.toFixed(2)} GHz (${h.width.toFixed(2)} GHz)`],["Mean, weakest, largest",`${sg(h.mean,2)}, ${sg(h.low,2)}, ${sg(h.peak,2)} mV`]);if(h&&k==="bb")rows.push(["Lobes on both sides",`${sg(h.lobe1,2)} and ${sg(h.lobe2,2)} mV`]);
  if(fi!=null)rows.push(["At the marked frequency",`${sg(v[fi],3)} mV at ${f[fi].toFixed(2)} GHz`]);
  if(w!=null)rows.push([k==="res"||fi!=null?"Sensitivity":"Mean sensitivity",`${(Math.abs(w)/p.P).toFixed(1)} mV/mW`+(M?`; ${(Math.abs(w)/p.P/M).toFixed(0)} per mW absorbed`:"")]);if(R)rows.push(["Resistance",`${ohm(R)}, ${(100*M).toFixed(1)} % absorbed`]);
  N.innerHTML=rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${mn(b)}</dd></div>`).join("")+(best&&fi==null?"":`<div><button type="button" class="rvback" data-rvbest="${k}">Back to the best point</button></div>`)}
function pick(k,i){V.sel[k]=i;delete V.j[k];delete V.f[k];V.el.querySelectorAll(`[data-rvc^="${k}|"]`).forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.rvc.split("|")[1]===i)));drawAng(k);drawKind(k);markMini()}
function markMini(){const i=V.sel[V.kind];V.el.querySelectorAll("[data-rvm]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.rvm===i)))}
function minis(){const A=V.B.angles,L=A.map(q=>lim(q.part.V[q.a])),T=Math.max(...L);V.el.querySelectorAll("[data-rvm]").forEach(b=>{const i=+b.dataset.rvm,q=A[i],c=b.firstChild,W=b.clientWidth,H=Math.round(W*.62),d=Math.min(2,devicePixelRatio||1);if(W<20)return;c.width=W*d;c.height=H*d;c.style.height=H+"px";const x=c.getContext("2d");x.setTransform(d,0,0,d,0,0);heat(x,0,0,W,H,d,q.part,q.a,side(q.part.H).o,V.same?T:L[i])});
  const n=V.el.querySelector(".rvsw");if(n)n.title=`±${T.toFixed(2)} mV`;markMini()}
const rowsNum=()=>V.B.angles.map(q=>{const v=q.part.V[q.a],nh=q.part.H.length;let m=-1;for(let i=0;i<v.length;i++)if(isFinite(v[i])&&(m<0||Math.abs(v[i])>Math.abs(v[m])))m=i;const j=m%nh,i=(m-j)/nh,R=q.part.R[q.a][j],z=nearest(q.part.H,0);let v0=0;for(let l=0;l<q.part.f.length;l++){const y=v[l*nh+z];if(isFinite(y)&&Math.abs(y)>Math.abs(v0))v0=y}return [q.angle,v[m],q.part.H[j],q.part.f[i],R,Math.abs(v[m])/q.part.P,R?Math.abs(v[m])/q.part.P/C.absorbed(R):null,v0]});
function numTable(){return `<div class="dxtw"><table class="dxtab rvtab"><thead><tr><th>Angle</th><th class="r">Largest V (mV)</th><th class="r">Field (mT)</th><th class="r">f (GHz)</th><th class="r">R</th><th class="r">Sensitivity (mV/mW)</th><th class="r">per mW absorbed</th><th class="r">Largest V at H = 0 (mV)</th></tr></thead><tbody>${rowsNum().map(r=>`<tr><td><b>${dg(r[0])}</b></td><td class="r">${sg(r[1],2)}</td><td class="r">${fmH(r[2])}</td><td class="r">${r[3].toFixed(2)}</td><td class="r">${ohm(r[4])}</td><td class="r">${r[5].toFixed(1)}</td><td class="r">${r[6]==null?"–":r[6].toFixed(0)}</td><td class="r">${sg(r[7],2)}</td></tr>`).join("")}</tbody></table></div>`}

/* R(H) */
function card(key,name,big,small,on){return `<button type="button" class="rvcard" data-rvcard="${key}" aria-pressed="${on}"><small>${esc(name)}</small><b>${esc(mn(big))}</b><small>${esc(mn(small))}</small></button>`}
async function vRH(b){let P;try{P=await partsOf("rh")}catch(e){P=[]}if(V.view!=="rh"||!b.isConnected)return;const nm={rh1:"Check",rh2:"Check at the end",rh:"R(H)"},L=[];
  for(const p of P)p.ang.forEach((a,i)=>{const n=C.rhNum(p.R[i]);if(n)L.push({key:p.stage+(i||""),name:`${nm[p.stage]}, ${dg(a)}`,angle:a,H:p.H,R:p.R[i],...n})});
  V.B.angles.forEach((q,i)=>{const R=q.part.R[q.a],n=C.rhNum(R);if(n)L.push({key:"m"+i,name:`During the map, ${dg(q.angle)}`,angle:q.angle,H:q.part.H,R,map:q,...n})});
  if(!L.length){b.innerHTML=`<div class="empty">${none("rh")}</div>`;return}
  const M=L.filter(e=>e.map);if(!V.rh||!(V.rh==="all"||L.some(e=>e.key===V.rh)))V.rh=L[0].key;const sub=e=>e.hi>=1000?`${(e.lo/1e3).toFixed(2)} to ${(e.hi/1e3).toFixed(2)} kΩ`:`${e.lo.toFixed(0)} to ${e.hi.toFixed(0)} Ω`;
  b.innerHTML=`${fromNote("rh")}<div class="rvcards">${L.filter(e=>!e.map).map(e=>card(e.key,e.name,`TMR ${e.tmr.toFixed(0)} %`,sub(e),V.rh===e.key)).join("")}${M.length>1?card("all","All angles of the map","Compare",`${dg(M[0].angle)} to ${dg(M[M.length-1].angle)}`,V.rh==="all"):""}</div><div class="rvcards sm">${M.map(e=>card(e.key,M.length>6?"Map, "+dg(e.angle):e.name,`ΔR/R ${e.tmr.toFixed(0)} %`,sub(e),V.rh===e.key)).join("")}</div>
   <div class="rvtwo"><div class="rvp" style="height:360px"></div><div class="rvp" style="height:360px"></div></div>${tools}<p class="note">TMR and ΔR/R: from the 2 % and 98 % values of the curve, as in the report. Click a field to see R there, and the spectrum of the same angle and field.</p>`;
  const [h1,h2]=b.querySelectorAll(".rvp"),a=mk(h1,360),s=mk(h2,360),many=V.rh==="all",E=many?M:[L.find(e=>e.key===V.rh)];V.csv=()=>[["H (mT)",...E.map(e=>`R ${e.name} (ohm)`)],...E[0].H.map((h,i)=>[h,...E.map(e=>e.R[i])])];
  const mapAt=an=>V.B.angles.find(q=>Math.abs(q.angle-an)<1),idx=e=>{let at=V.at.rh;if(!at){const m=mapAt(e.angle);at=m&&m.res?[m.res.H,C.upAt(m.part.H,m.res.j)]:[0,true]}const g=C.legs(e.H),G=g.filter(q=>(e.H[q[q.length-1]]>=e.H[q[0]])===at[1]);let bi=null;for(const q of (G.length?G:g).flat())if(e.R[q]!=null&&(bi==null||Math.abs(e.H[q]-at[0])<Math.abs(e.H[bi]-at[0])))bi=q;return bi==null?0:bi};
  const ramp=many&&M.length>8?[M[0].angle,M[M.length-1].angle]:null;
  const go=()=>{const u=Math.max(...E.map(e=>e.hi))>=1000?1e3:1,lines=[],pts=[],spec=[];if(!many&&/^rh2/.test(E[0].key)){const x=L.find(e=>/^rh1/.test(e.key));if(x)lines.push({x:x.H,y:x.R.map(r=>r&&r/u),c:"#b9c3cf",w:3,name:"at the start"})}
    for(const e of E){const i=idx(e),up=C.upAt(e.H,i);C.legs(e.H).forEach((g,n)=>{const U=e.H[g[g.length-1]]>=e.H[g[0]];lines.push({x:g.map(q=>e.H[q]),y:g.map(q=>e.R[q]&&e.R[q]/u),c:many?angCol(e.angle):U?NAVY:MAG,w:1.5,dots:many?0:2,name:many?(n?null:dg(e.angle)):`field ${U?"up":"down"}`})});pts.push([e.H[i],e.R[i]/u,many?angCol(e.angle):up?NAVY:MAG]);
      const m=mapAt(e.angle);if(m){const g=C.legs(m.part.H),G=g.filter(q=>(m.part.H[q[q.length-1]]>=m.part.H[q[0]])===up),J=(G.length?G:g).flat();let j=J[0];for(const q of J)if(Math.abs(m.part.H[q]-e.H[i])<Math.abs(m.part.H[j]-e.H[i]))j=q;if(Math.abs(m.part.H[j]-e.H[i])<=15)spec.push([e,m,j])}}
    const xs=E.flatMap(e=>e.H),i0=idx(E[0]),ys=span(lines.flatMap(l=>l.y));const kr=ramp?1.3:Math.ceil(lines.filter(l=>l.name).length/6);ys[1]+=(ys[1]-ys[0])*.075*kr;
    a.set({title:many?"R(H) at the angles of the map":`${dg(E[0].angle)}, ${fmH(E[0].H[i0])} mT, field going ${C.upAt(E[0].H,i0)?"up":"down"}: ${ohm(E[0].R[i0])}`,xl:"μ₀H (mT)",yl:u===1e3?"R (kΩ)":"R (Ω)",x:[Math.min(...xs),Math.max(...xs)],y:ys,ramp,lines,dotsAt:pts,vline:!many||V.at.rh?E[0].H[i0]:null,
      tip:(x,y,px,py)=>{const w=hit(px,py);return w&&{x:w[1].H[w[2]],y:w[1].R[w[2]]/u,t:`${many?dg(w[1].angle)+", ":""}${fmH(w[1].H[w[2]])} mT: ${ohm(w[1].R[w[2]])}`,c:many?angCol(w[1].angle):C.upAt(w[1].H,w[2])?NAVY:MAG}},click:(x,y,px,py)=>{const w=hit(px,py);if(w){V.at.rh=[w[1].H[w[2]],C.upAt(w[1].H,w[2])];go()}}});
    function hit(px,py){const g=a.s._g;let w=null;for(const e of E)e.H.forEach((h,i)=>{if(e.R[i]==null)return;const d=Math.hypot(g.X(h)-px,(g.Y(e.R[i]/u)-py)*.5);if(!w||d<w[0])w=[d,e,i]});return w}
    if(!spec.length){s.set({title:"No spin-diode spectrum at this angle and field",x:[0,1],y:[0,1]});return}
    const f=spec[0][1].part.f,Ls=spec.map(([e,m,j])=>({x:m.part.f,y:C.col(m.part,m.a,j),c:many?angCol(e.angle):NAVY,name:many?`${dg(e.angle)}, ${fmH(m.part.H[j])} mT`:null})),y2=span(Ls.flatMap(l=>l.y),1);if(many)y2[1]+=(y2[1]-y2[0])*.075*(ramp?1.3:Math.ceil(spec.length/4));
    s.set({title:many?"Spin diode at the marked fields":`Spin diode at ${dg(spec[0][1].angle)}, ${fmH(spec[0][1].part.H[spec[0][2]])} mT`,xl:"f (GHz)",yl:"V (mV)",x:[f[0],f[f.length-1]],y:y2,zero:1,ramp,lines:Ls,tip:(x,y)=>{const i=nearest(f,x);let w=null;for(const l of Ls){const z=l.y[i];if(isFinite(z)&&(!w||Math.abs(z-y)<Math.abs(w.z-y)))w={z,l}}return w&&{x:f[i],y:w.z,c:w.l.c,t:`${w.l.name?w.l.name+", ":""}${f[i].toFixed(2)} GHz: ${sg(w.z,3)} mV`}}})};
  go()}

/* I-V */
async function vIV(b){let P;try{P=await partsOf("iv")}catch(e){P=[]}if(V.view!=="iv"||!b.isConnected)return;if(!P.length){b.innerHTML=`<div class="empty">${none("iv")}</div>`;return}
  const L=P.flatMap(p=>p.S.map((s,k)=>({key:p.d+k,name:s.me==null?"Field not changed":Math.abs(s.me)<=5?`After ${fmH(s.ap)} mT`:`${fmH(s.ap)} → ${fmH(s.me)} mT`,...s,fit:C.ivFit(s.I,s.V)})));if(!L.some(e=>e.key===V.iv))V.iv=L[0].key;const CO=[NAVY,MAG,ORA,"#4e86b8"];
  b.innerHTML=`${fromNote("iv")}<div class="rvcards">${L.map(e=>card(e.key,e.name,e.fit?ohm(e.fit.R0):"–",e.fit?`ℜI ${sg(e.fit.RI,0)} ± ${e.fit.dRI.toFixed(0)} mA/W`:`${e.V.length} points`,e.key===V.iv)).join("")}</div><div class="rvtwo"><div class="rvp" style="height:360px"></div><div class="rvp" style="height:360px"></div></div>${tools}<p class="note">R₀ and ℜI (current responsivity at zero bias): cubic fit within ±300 mV, as in the report.</p>`;
  const [h1,h2]=b.querySelectorAll(".rvp"),a=mk(h1,360),c=mk(h2,360),now=L.find(e=>e.key===V.iv);V.csv=()=>[["V (mV)","I (uA)"],...now.V.map((v,i)=>[v,now.I[i]])];const O=L.map((e,n)=>({e,c:CO[n%4]})).sort((x,y)=>(x.e===now)-(y.e===now));
  const RR=e=>{const mv=Math.max(...e.V.map(Math.abs)),mi=Math.max(...e.I.map(Math.abs));return e.V.map((v,i)=>Math.abs(v)>.04*mv&&Math.abs(e.I[i])>.04*mi?v/e.I[i]:null)},x=span(L.flatMap(e=>e.V),0,.03);
  const tip=(y,u)=>v=>{const i=nearest(now.V,v);return y(i)==null?null:{x:now.V[i],y:y(i),t:`${sg(now.V[i],1)} mV: ${u(i)}`}};
  a.set({title:now.name,xl:"V (mV)",yl:"I (µA)",x,y:span(L.flatMap(e=>e.I),1),zero:1,zx:1,lines:O.map(({e,c})=>({n:L.indexOf(e),x:e.V,y:e.I,c,al:e===now?1:.3,dots:e===now?2.4:1.6,name:e.name})),tip:tip(i=>now.I[i],i=>sg(now.I[i],2)+" µA")});const r=RR(now);
  c.set({title:"Resistance V/I",xl:"V (mV)",yl:"V/I (kΩ)",x,y:span(L.flatMap(RR)),zx:1,lines:O.map(({e,c})=>({n:L.indexOf(e),x:e.V,y:RR(e),c,al:e===now?1:.3,dots:e===now?2.8:1.8,line:0,name:e.name})),tip:tip(i=>r[i],i=>ohm(r[i]*1e3))})}

/* spectra at H = 0 */
async function vH0(b){let P;try{P=await partsOf("h0")}catch(e){P=[]}if(V.view!=="h0"||!b.isConnected)return;const L=P.flatMap(p=>zeros(p));if(!L.length){b.innerHTML=`<div class="empty">${none("h0")}</div>`;return}
  if(!L.some(e=>e.key===V.h0))V.h0=L[0].key;const now=L.find(e=>e.key===V.h0),CO=[NAVY,MAG,ORA,"#4e86b8"],Z=L.filter(e=>e===now||(e.zero&&now.zero));
  b.innerHTML=`${fromNote("h0")}<div class="rvcards">${L.map(e=>card(e.key,`${e.name}, ${dg(e.angle)}`,sg(e.v[e.i],2)+" mV",`at ${e.f[e.i].toFixed(2)} GHz${e.R?", "+ohm(e.R):""}`,e===now)).join("")}</div><div class="rvp" style="height:380px"></div>${tools}
   <section class="rvsec"><h3>Numbers at H = 0</h3><div class="dxtw"><table class="dxtab rvtab"><thead><tr><th>State</th><th class="r">Largest V (mV)</th><th class="r">f (GHz)</th><th class="r">R</th><th class="r">Sensitivity (mV/mW)</th><th class="r">1 − |Γ|²</th><th class="r">per mW absorbed</th><th class="r">V if matched to 50 Ω (mV)</th><th class="r">A/W, absorbed</th></tr></thead><tbody>${L.filter(e=>e.zero).map(e=>{const v=e.v[e.i],M=e.R?C.absorbed(e.R):null;return `<tr><td><b>${esc(e.name)}</b></td><td class="r">${sg(v,2)}</td><td class="r">${e.f[e.i].toFixed(2)}</td><td class="r">${ohm(e.R)}</td><td class="r">${(Math.abs(v)/e.P).toFixed(1)}</td><td class="r">${M?M.toFixed(3):"–"}</td><td class="r">${M?(Math.abs(v)/e.P/M).toFixed(0):"–"}</td><td class="r">${M?sg(v/M,1):"–"}</td><td class="r">${M?(v/e.P/M/e.R).toFixed(3):"–"}</td></tr>`}).join("")}</tbody></table></div></section>`;
  const p=mk(b.querySelector(".rvp"),380),f=now.f;V.csv=()=>[["f (GHz)",...L.map(e=>`V ${e.name} (mV)`)],...f.map((x,i)=>[x,...L.map(e=>e.v[i])])];const li=V.f.h0!=null?nearest(f,V.f.h0):null;
  p.set({title:`${now.name}, ${dg(now.angle)}: ${sg(now.v[li??now.i],3)} mV at ${f[li??now.i].toFixed(2)} GHz`,xl:"f (GHz)",yl:"V (mV)",x:[f[0],f[f.length-1]],y:span(Z.flatMap(e=>e.v),1),zero:1,lines:Z.map(e=>({n:L.indexOf(e),x:e.f,y:e.v,c:CO[L.indexOf(e)%4],al:e===now?1:.4,w:e===now?1.6:1.2,name:e.name})).sort((a,b)=>a.al-b.al),star:li==null?[f[now.i],now.v[now.i]]:null,dotsAt:li!=null?[[f[li],now.v[li],MAG]]:[],tip:x=>{const i=nearest(f,x);return {x:f[i],y:now.v[i],t:`${f[i].toFixed(2)} GHz: ${sg(now.v[i],3)} mV`}},click:x=>{V.f.h0=x;draw()}})}

/* ---------- actions ---------- */
function save(name,blob){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}
const fname=x=>`${V.dev}_${V.r.start}_${x}`;
async function png(){const L=PL.filter(p=>p.s&&!p.host.hidden&&p.host.offsetWidth>40&&p.s.yl),B=V.el.querySelector("#rvbody").getBoundingClientRect(),R=L.map(p=>{const r=p.host.getBoundingClientRect();return {p,x:r.left-B.left,y:r.top,w:r.width,h:r.height}}),y0=Math.min(...R.map(r=>r.y)),W=Math.max(...R.map(r=>r.x+r.w))+12,H=Math.max(...R.map(r=>r.y+r.h))-y0+46,d=2.5,c=document.createElement("canvas");c.width=W*d;c.height=H*d;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);
  for(const r of R){const t=document.createElement("canvas");t.width=r.w*d;t.height=r.h*d;const s={...r.p.s};paint(t.getContext("2d"),s,r.w,r.h,d);x.drawImage(t,r.x*d,(r.y-y0+40)*d)}
  const smp=S.samples.find(s=>s._id===V.sid);x.setTransform(d,0,0,d,0,0);x.fillStyle=NAVY;x.font=`700 16px ${FT}`;x.textBaseline="middle";x.fillText(`${smp?smp.name:""} ${V.dev}, ${dt(V.r.start)}`,14,20);c.toBlob(b=>save(fname(V.view)+".png",b))}
function csv(){let R;if(V.view==="map"){const c=cur(V.kind);if(!c)return;const p=c.q.part,o=side(p.H,c.j).o;R=[["f (GHz) / H (mT)",...o.map(j=>p.H[j])],...p.f.map((f,i)=>[f,...o.map(j=>p.V[c.q.a][i*p.H.length+j])])]}else R=V.csv?V.csv():null;if(!R)return;save(fname(V.view==="map"?`map_${cur(V.kind).q.angle}deg_mV`:V.view)+".csv",new Blob([R.map(r=>r.map(x=>x==null||(typeof x==="number"&&!isFinite(x))?"":typeof x==="number"?+x.toPrecision(6):x).join(",")).join("\n")],{type:"text/csv"}))}
const go=start=>{history.replaceState(history.state,"",hash(V.sid,V.dev,start));V.el.dataset.run=start;const v=document.querySelector("#view");mount(V.el).then(()=>{if(v)v._h=window.HubRes.page()})};
document.addEventListener("change",e=>{if(e.target.id==="rvrun")go(e.target.value);if(e.target.matches&&e.target.matches("[data-rvsame]")){V.same=e.target.checked;minis()}});
document.addEventListener("click",async e=>{const q=s=>e.target.closest&&e.target.closest(s);if(!V.el||!V.el.isConnected||!q("#resv"))return;let b;
  if(b=q("[data-rvview]")){V.view=b.dataset.rvview;views();draw();const t=V.el.querySelector(`[data-rvview="${V.view}"]`);if(t)t.focus({preventScroll:true})}
  else if(b=q("[data-rvstep]")){const i=V.R.indexOf(V.r)+(+b.dataset.rvstep);if(V.R[i])go(V.R[i].start)}
  else if(q("[data-rvlink]")){const u=location.origin+location.pathname+hash(V.sid,V.dev,V.r.start);try{await navigator.clipboard.writeText(u);toast("Link copied")}catch(x){prompt("Link to this page",u)}}
  else if(b=q("[data-rvc]")){const [k,i]=b.dataset.rvc.split("|");pick(k,+i)}
  else if(b=q("[data-rvkind]")){V.kind=b.dataset.rvkind;V.el.querySelector("#rvbody").dataset.kind=V.kind;V.el.querySelectorAll("[data-rvkind]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));redo();markMini()}
  else if(b=q("[data-rvm]")){const i=+b.dataset.rvm;V.f={};V.j={};for(const [k] of KINDS){if(V.B.angles[i][k])pick(k,i);else if(k===V.kind){V.sel[k]=i;V.j[k]=nearest(V.B.angles[i].part.H,0);drawKind(k);markMini()}}const t=V.el.querySelector('.rvcols:not(.rvang)');if(t)t.scrollIntoView({behavior:"smooth",block:"nearest"})}
  else if(b=q("[data-rvbest]")){const k=b.dataset.rvbest;delete V.j[k];delete V.f[k];drawKind(k)}
  else if(b=q("[data-rvcard]")){V[V.view]=b.dataset.rvcard;delete V.f.h0;draw()}
  else if(q("[data-rvpng]"))png();else if(q("[data-rvcsv]"))csv();
  else if(q("[data-rvcopy]")){const t=[["Angle (deg)","Largest V (mV)","Field (mT)","f (GHz)","R (ohm)","Sensitivity (mV/mW)","per mW absorbed","Largest V at H=0 (mV)"],...rowsNum()].map(r=>r.map(x=>typeof x==="number"?+x.toPrecision(5):x??"").join("\t")).join("\n");try{await navigator.clipboard.writeText(t);toast("Table copied")}catch(x){toast("Could not copy")}}});
document.addEventListener("keydown",e=>{const t=e.target.closest&&e.target.closest("[data-rvview]");if(!t||!/^Arrow(Left|Right)$/.test(e.key))return;const L=[...t.parentNode.children],n=L[(L.indexOf(t)+(e.key==="ArrowRight"?1:-1)+L.length)%L.length];e.preventDefault();n.click()});
