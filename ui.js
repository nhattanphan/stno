/* LAF STNO Hub: the interface layer. Device sheet on phones, search from anywhere, compact bar, mouse preview, chart read-out,
   pinch in the PDF reader, offline state. Uses the globals of index.html (S, DEV, LV, RH, devGet, pickDev, …). */
(()=>{
const calm=matchMedia("(prefers-reduced-motion:reduce)"),narrow=matchMedia("(max-width:900px)"),phoneW=matchMedia("(max-width:600px)");
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
/* the account: top right on a computer or a tablet, at the end of the bottom bar on a phone */
const seat=()=>{const a=document.getElementById("acct"),h=document.querySelector(phoneW.matches?".tabbar>.wrap":"body>header>.wrap");if(a&&h&&a.parentNode!==h)h.appendChild(a)};seat();phoneW.addEventListener("change",seat);
const smp=sid=>S.samples.find(x=>x._id===sid),sname=sid=>{const s=smp(sid);return s?shortName(s):sid};
const typing=()=>{const a=document.activeElement;return !!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)};

/* ---------- sheet: the chosen device over its die map ---------- */
const sh=el("section","",'<div class="sgrab"><i></i></div><div class="sbody"></div>');sh.id="sheet";sh.hidden=true;sh.setAttribute("role","dialog");document.body.appendChild(sh);
const sb=sh.querySelector(".sbody");let snap="half",shH="",shN="";
const seen=()=>window.FIT?FIT.h:innerHeight,hOf=k=>k==="full"?seen()-(phoneW.matches?14:40):Math.round(seen()*.54);
const setH=(px,an)=>{sh.classList.toggle("anim",!!an&&!calm.matches);sh.style.height=px+"px"};
function fill(html,key){if(html===shH)return;const same=key===shN;
  /* do not replace the panel under someone's fingers */
  if(same&&sh.contains(document.activeElement)&&typing())return;
  const y=sb.scrollTop,keep={};if(same)["dvNote","rmmIn"].forEach(id=>{const e=document.getElementById(id);if(e&&e.value!==e.defaultValue)keep[id]=e.value});
  shH=html;shN=key;sb.innerHTML=html;sb.scrollTop=same?y:0;for(const k in keep){const e=document.getElementById(k);if(e)e.value=keep[k]}
  if(!same&&!sh.hidden&&!calm.matches)sb.firstElementChild&&sb.firstElementChild.animate([{opacity:.2},{opacity:1}],{duration:170})}
function clear(n){/* keep the chosen device visible above the sheet */
  const b=document.querySelector(`#view .dv.on`);if(!b)return;const r=b.getBoundingClientRect(),ft=window.FIT?FIT.t:0,top=70+ft,bot=ft+seen()-hOf("half")-18;if(r.top<top||r.bottom>bot)window.scrollBy({top:r.top-Math.max(top+20,(top+bot)/2-r.height/2),behavior:calm.matches?"auto":"smooth"})}
function openSheet(sid,n){const first=sh.hidden,key=sid+"~"+n,moved=key!==shN;sh.setAttribute("aria-label","Device "+n);fill(devPanel(sid,n),key);
  if(first){snap="half";sh.hidden=false;document.body.classList.add("sheeton");setH(hOf("half"));if(!calm.matches)sh.animate([{transform:"translateY(100%)"},{transform:"none"}],{duration:300,easing:"cubic-bezier(.2,.85,.2,1)"})}
  if(first||moved)requestAnimationFrame(()=>clear(n));rhLoad()}
function closeSheet(){if(sh.hidden)return;document.body.classList.remove("sheeton");shH=shN="";const end=()=>{sh.hidden=true;sb.innerHTML=""};
  if(calm.matches)end();else{const a=sh.animate([{transform:"none"},{transform:"translateY(105%)"}],{duration:210,easing:"ease-in"});a.onfinish=a.oncancel=()=>{if(!document.body.classList.contains("sheeton"))end()}}}
function dev(){const sid=view()==="die"?dieId():null,n=sid&&dieDev();if(n&&narrow.matches&&S.dmode!=="stack"&&DEV&&DEV.maps[sid])openSheet(sid,n);else closeSheet()}
/* drag the handle or the title line: up = full height, down = half, further down = close; a sideways swipe goes to the next measured device */
let dr=null;
sh.addEventListener("pointerdown",e=>{if(!e.target.closest(".sgrab,.dph")||e.target.closest("button"))return;dr={y:e.clientY,x:e.clientX,h:sh.offsetHeight,t:e.timeStamp,ly:e.clientY,v:0,ax:""};sh.setPointerCapture(e.pointerId)});
sh.addEventListener("pointermove",e=>{if(!dr)return;const dy=e.clientY-dr.y,dx=e.clientX-dr.x;if(!dr.ax){if(Math.hypot(dx,dy)<7)return;dr.ax=Math.abs(dx)>Math.abs(dy)*1.2?"x":"y"}if(dr.ax==="x"){sb.style.transform=`translateX(${dx*.6}px)`;return}
  dr.v=(e.clientY-dr.ly)/Math.max(1,e.timeStamp-dr.t);dr.ly=e.clientY;dr.t=e.timeStamp;setH(Math.max(60,Math.min(hOf("full"),dr.h-dy)))});
const drop=e=>{if(!dr)return;const d=dr;dr=null;sb.style.transform="";if(d.ax==="x"){const dx=e.clientX-d.x;if(Math.abs(dx)>50)stepDev(dx<0?1:-1);return}
  if(!d.ax){if(e.type==="pointerup"){snap=snap==="full"?"half":"full";setH(hOf(snap),1)}return}
  const h=sh.offsetHeight,F=hOf("full"),M=hOf("half");if(d.v>.55?h<M*1.1:h<M*.62){pickDev(dieId(),null);return}snap=d.v<-.45?"full":d.v>.45?"half":h>(F+M)/2?"full":"half";setH(hOf(snap),1)};
sh.addEventListener("pointerup",drop);sh.addEventListener("pointercancel",drop);
addEventListener("resize",()=>{if(!sh.hidden&&!typing())setH(hOf(snap))});
narrow.addEventListener("change",()=>{if(view()==="die"&&dieDev())applyDev();else closeSheet()});

/* ---------- from device to device ---------- */
function stepDev(d){const sid=dieId(),n=dieDev();if(!n)return;const {i,M}=measPos(sid,n);if(M.length>1)pickDev(sid,M[(i+d+M.length)%M.length])}
function neighbour(k){const A=[...document.querySelectorAll("#view .dmap .dv[data-dev]")],c=A.find(b=>b.dataset.dev===dieDev());if(!c)return null;const p=c.getBoundingClientRect(),cx=p.left+p.width/2,cy=p.top+p.height/2,h=k==="ArrowLeft"||k==="ArrowRight",s=k==="ArrowRight"||k==="ArrowDown"?1:-1;let best=null,bd=1e9;
  for(const b of A){if(b===c)continue;const r=b.getBoundingClientRect(),dx=r.left+r.width/2-cx,dy=r.top+r.height/2-cy,a=(h?dx:dy)*s,o=Math.abs(h?dy:dx);if(a<3||(h&&o>4))continue;const D=a+o*2.5;if(D<bd){bd=D;best=b}}return best}
document.addEventListener("click",async e=>{const s=e.target.closest("[data-dstep]");if(s){stepDev(+s.dataset.dstep);return}
  if(e.target.closest("[data-dlink]")){const u=location.origin+location.pathname+devHash(dieId(),dieDev());try{await navigator.clipboard.writeText(u);toast("Link copied")}catch(x){prompt("Link to this device",u)}}});
document.addEventListener("keydown",e=>{if(e.defaultPrevented)return;const k=e.key;
  if((k==="k"||k==="K")&&(e.ctrlKey||e.metaKey)){e.preventDefault();openSearch();return}
  if(typing()||e.ctrlKey||e.metaKey||e.altKey||document.querySelector("dialog[open]")||document.documentElement.classList.contains("stg")||document.body.classList.contains("locked"))return;
  if(k==="/"){e.preventDefault();openSearch();return}
  if(view()!=="die"||!dieDev())return;
  if(k==="Escape"){pickDev(dieId(),null);return}
  if(/^Arrow/.test(k)){const b=neighbour(k);if(b){e.preventDefault();pickDev(dieId(),b.dataset.dev);b.focus({preventScroll:true});b.scrollIntoView({block:"nearest"})}}});

/* ---------- preview while the mouse is over a device ---------- */
let hc=null,hcT=0,hcB=null;const hcOff=()=>{clearTimeout(hcT);hcB=null;if(hc){hc.remove();hc=null}};
function spark(c){const x=c.H,y=c.R,x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),h=Math.floor(x.length/2)||x.length,P=(a,b)=>x.slice(a,b).map((v,i)=>(i?"L":"M")+((v-x0)/(x1-x0||1)*206+2).toFixed(1)+" "+(54-(y[a+i]-y0)/(y1-y0||1)*50).toFixed(1)).join("");return `<svg viewBox="0 0 210 58" aria-hidden="true"><path d="${P(h,x.length)}" fill="none" stroke="#c8007a" stroke-width="1.3" opacity=".75"/><path d="${P(0,h)}" fill="none" stroke="#1b2a5c" stroke-width="1.6"/></svg>`}
function hcOn(b){const sid=dieId(),n=b.dataset.dev,d=devGet(sid,n);if(!d)return;const st=d.st||"untested",m=DEV.maps[sid]||{},L=(RH[sid]&&RH[sid].dev&&RH[sid].dev[n])||[],hr=headRH(sid,n),c=hr?hr.c:L.slice(-1)[0],sd=sdOf(sid,n),dia=d.d||(m.colInfo&&/Ø/.test(m.colUnit||"")&&m.colInfo[d.col]);
  const tm=c&&c.tmr!=null?c.tmr:d.tmr,rp=c&&c.rp>0?c.rp:d.rmin,R=[["Diameter",dia&&dia+" nm"],["TMR",tm!=null&&(+tm).toFixed(+tm<9.95?1:0)+" %"+(hr&&hr.low?` (${hr.low})`:"")],["R parallel",rp!=null&&fmtR(+rp)],["Sensitivity",sd&&sd.s.toFixed(1)+" mV/mW"],["Pillars",d.n&&d.n+(d.cfg?" · "+d.cfg:"")],["Files",devFiles(sid,n).length&&"on sDrive"]].filter(x=>x[1]);
  if(hc)hc.remove();hc=el("div","",`<div><b>${esc(n)}</b><span class="hs"><i style="--c:var(${STV[st]||"--idle"})"></i>${esc(STL[st]||st)}</span></div>${R.length?`<dl>${R.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`:""}${c&&c.H?spark(c):""}${d.note?`<p>${esc(d.note)}</p>`:""}`);hc.id="hc";document.body.appendChild(hc);
  const r=b.getBoundingClientRect(),w=hc.offsetWidth,h=hc.offsetHeight;let x=r.right+12,y=r.top-8;if(x+w>innerWidth-8)x=r.left-w-12;hc.style.left=Math.max(8,x)+"px";hc.style.top=Math.max(8,Math.min(innerHeight-h-8,y))+"px"}
document.addEventListener("pointerover",e=>{if(e.pointerType!=="mouse"||view()!=="die")return;const b=e.target.closest&&e.target.closest("#view .dv[data-dev]");if(b===hcB)return;const quick=!!hc;hcOff();if(!b)return;hcB=b;hcT=setTimeout(()=>{if(b.isConnected)hcOn(b)},quick?0:130)});
addEventListener("scroll",hcOff,{passive:true});document.addEventListener("pointerdown",hcOff);addEventListener("hashchange",hcOff);

/* ---------- R(H): read values with the finger or the mouse, save as CSV or PNG ---------- */
const RC={};let rcN=0;const G={W:460,H:230,L:46,R:10,T:10,B:34};
const axes=c=>{let x0=Math.min(...c.H),x1=Math.max(...c.H),y0=Math.min(...c.R),y1=Math.max(...c.R);const py=(y1-y0)*.06||1;y0-=py;y1+=py;return {X:v=>G.L+(v-x0)/(x1-x0||1)*(G.W-G.L-G.R),Y:v=>G.T+(1-(v-y0)/(y1-y0||1))*(G.H-G.T-G.B)}};
rhSvg=(o=>c=>{const id=++rcN;RC[id]=c;return o(c).replace("<svg ",`<svg data-rc="${id}" `)})(rhSvg);
rhDraw=(o=>function(box,list,k){o.apply(this,arguments);let x=box.querySelector(".rhx");if(!x){x=el("div","rhx",'<button type="button" data-rx="csv">Save CSV</button><button type="button" data-rx="png">Save PNG</button>');box.querySelector(".rhp").after(x)}})(rhDraw);
const NS="http://www.w3.org/2000/svg";
function readAt(svg,e){const c=RC[svg.dataset.rc];if(!c)return;const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*G.W,py=(e.clientY-r.top)/r.height*G.H,a=axes(c),touch=e.pointerType!=="mouse";let bi=0,bd=1e12;for(let i=0;i<c.H.length;i++){const dx=a.X(c.H[i])-px,dy=(a.Y(c.R[i])-py)*(touch?.25:.6),d=dx*dx+dy*dy;if(d<bd){bd=d;bi=i}}
  let g=svg.querySelector(".ro");if(!g){g=document.createElementNS(NS,"g");g.setAttribute("class","ro");g.setAttribute("pointer-events","none");svg.appendChild(g)}
  const x=a.X(c.H[bi]),y=a.Y(c.R[bi]),t=`${c.H[bi].toFixed(1)} mT · ${c.R[bi]>=100?c.R[bi].toFixed(0):c.R[bi].toFixed(1)} Ω`,w=t.length*6.6+14,tx=Math.max(G.L,Math.min(G.W-G.R-w,x-w/2)),ty=y<48?y+14:y-34;
  g.innerHTML=`<line x1="${x}" x2="${x}" y1="${G.T}" y2="${G.H-G.B}" stroke="#15171c" stroke-opacity=".35"/><circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="${bi<Math.floor(c.H.length/2)?"#1b2a5c":"#c8007a"}" stroke-width="2.4"/><rect x="${tx}" y="${ty}" width="${w}" height="21" rx="6" fill="#15171c"/><text x="${tx+w/2}" y="${ty+14.5}" text-anchor="middle" font-size="12" font-weight="600" fill="#fff">${t}</text>`}
document.addEventListener("pointermove",e=>{const s=e.target.closest&&e.target.closest("svg[data-rc]");if(s)readAt(s,e)});document.addEventListener("pointerdown",e=>{const s=e.target.closest&&e.target.closest("svg[data-rc]");if(s)readAt(s,e)});
document.addEventListener("pointerout",e=>{const s=e.pointerType==="mouse"&&e.target.closest&&e.target.closest("svg[data-rc]");if(s&&!s.contains(e.relatedTarget)){const g=s.querySelector(".ro");if(g)g.remove()}});
const save=(blob,name)=>{const a=el("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)};
document.addEventListener("click",async e=>{const b=e.target.closest("[data-rx]");if(!b)return;const box=b.closest(".rhbox"),svg=box.querySelector(".rhp svg"),c=svg&&RC[svg.dataset.rc];if(!c)return;const [sid,n]=box.dataset.rh.split("|"),name=[sname(sid),n,"RH",String(c.d||"").replace(/ · .*$/,"").replace(/:/g,"h").replace(/\s+/g,"_"),c.src?"Veeco":""].filter(Boolean).join("_").replace(/[^\w.\-]+/g,"-");
  if(b.dataset.rx==="csv"){const h=Math.floor(c.H.length/2);save(new Blob(["field_mT,resistance_ohm,sweep\n"+c.H.map((v,i)=>`${v},${c.R[i]},${i<h?1:2}`).join("\n")+"\n"],{type:"text/csv"}),name+".csv");return}
  const k=svg.cloneNode(true),ro=k.querySelector(".ro");if(ro)ro.remove();k.setAttribute("xmlns",NS);k.setAttribute("width",G.W*3);k.setAttribute("height",G.H*3);k.setAttribute("font-family","Arial, Helvetica, sans-serif");const im=new Image();im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(k));
  try{await im.decode()}catch(x){toast("Could not make the image");return}const q=el("canvas");q.width=G.W*3;q.height=G.H*3;const x=q.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,q.width,q.height);x.drawImage(im,0,0);q.toBlob(B=>save(B,name+".png"),"image/png")});

/* ---------- search ---------- */
const norm=s=>plain(s).replace(/ø/g,"o");let IDX=[],HIT=[],cur=0,sd=null;
const REC={get(){try{return JSON.parse(localStorage.getItem("lafhub_recent")||"[]")}catch(e){return []}},put(k){try{localStorage.setItem("lafhub_recent",JSON.stringify([k,...REC.get().filter(x=>x!==k)].slice(0,8)))}catch(e){}}};
let SIMS=null;function sims(){if(SIMS)return SIMS;if(!MOD)return [];try{const d=new DOMParser().parseFromString(MOD.learn(S,"all"),"text/html"),o={};d.querySelectorAll("h3 [data-sim]").forEach(b=>{o[b.dataset.sim]=[b.textContent.trim(),(b.closest(".simt")||b).textContent.replace(/\s+/g," ")]});SIMS=Object.entries(o)}catch(e){SIMS=[]}return SIMS}
function flash(e){if(!e)return;e.scrollIntoView({block:"center",behavior:calm.matches?"auto":"smooth"});e.classList.remove("hit");void e.offsetWidth;e.classList.add("hit")}
/* go to a page, then act once it is drawn */
function goTo(h,then){freshNav=Date.now();if(location.hash===h){then&&then();return}location.hash=h;let n=0;const w=()=>{if(++n>40)return;if($("#view")._k===view()+"|"+baseHash())setTimeout(()=>then&&then(),340);else setTimeout(w,50)};setTimeout(w,60)}
function build(){const I=[],add=(key,type,t,s,more,o)=>I.push({key,type,t,s,h:norm([t,s,more].join(" ")),...o}),ad=ACCESS==="admin";
  if(ad){
    const P=[["Overview","#overview","home"],["Samples","#samples","grid"],["Meetings and talks","#meetings","cal"],["Theory and simulations","#theory","book"],["Papers","#papers","doc"],["Photos","#photos","image"],["Meeting room","#meet","video"]];P.forEach(([t,h,ic])=>add("g:"+h,"Go to",t,"","page",{ic,href:h}));
    S.projects.forEach(p=>add("p:"+p.key,"Go to",PJ[p.key]||p.name,"Project",p.name+" "+(p.goal||""),{ic:"slides",href:"#p-"+p.key}));
    [["meetings","Add a meeting"],["talks","Add a talk or poster"],["refs","Add a paper"]].forEach(([c,t])=>add("a:"+c,"Do",t,"","new create",{ic:"plus",go:()=>openEd(c,null)}));
    add("a:upd","Do","Post a result or next step","","note update",{ic:"pen",go:()=>goTo("#overview",()=>{const i=$("#updIn");if(i)i.focus()})});add("a:bk","Do","Download backup","","export save",{ic:"download",go:()=>bkDialog()});
    if(drive("root"))add("a:drive","Do","Open sDrive","","folder files cnrs",{ic:"folder",ext:drive("root")});add("a:gdrive","Do","Backup files on Google Drive","","folder files",{ic:"lifebuoy",ext:"drive.html"});
    for(const s of S.samples)add("s:"+s._id,"Samples",s.name,s.subtitle||"",(s.info||[]).map(i=>i.v).join(" "),{ic:"grid",href:"#die-"+s._id});
    for(const sid of Object.keys((DEV&&DEV.maps)||{})){const nm=sname(sid),code=(sid.match(/-([a-z]{2}|s\d)$/)||[])[1]||"";for(const n of devNames(sid)){const d=devGet(sid,n)||{},st=d.st||"untested",z=n.replace(/[_\-]/g,""),ms=isMeas(sid,n);I.push({key:"d:"+sid+"~"+n,type:"Devices",t:n,s:nm+" · "+(STL[st]||st)+(d.tmr!=null?" · TMR "+Math.round(d.tmr)+" %":"")+(ms?" · measured":""),h:norm([n,z,code+z,nm,st,d.note].join(" ")),dev:norm(z),c:STV[st]||"--idle",b:ms?3:st==="untested"?0:1,href:devHash(sid,n)})}}
    for(const m of S.meetings)add("m:"+m._id,"Meetings",m.title,fmtD(m.date)+(m.who?" · "+m.who:""),[m.notes,m.decisions,m.actions].join(" "),{ic:"cal",x:m.slides&&["Slides",m.slides],go:()=>{S.mf=S.my="all";S.mq="";goTo("#meetings",()=>{const b=document.querySelector(`[data-edit="meetings"][data-id="${CSS.escape(m._id)}"]`);flash(b&&b.closest(".mt"))})}});
    for(const t of S.talks)add("t:"+t._id,"Talks",t.title,fmtD(t.date)+(t.conf?" · "+t.conf:""),t.kind,{ic:"mic",x:t.files&&["Open",t.files],go:()=>goTo("#meetings",()=>{const b=document.querySelector(`[data-edit="talks"][data-id="${CSS.escape(t._id)}"]`);flash(b&&(b.closest("article")||b.parentNode))})});
    for(const u of LV.updates)add("u:"+u.id,"Notes",u.text,(u.name||"")+" · "+ago(u.t),u.kind,{ic:"pen",href:"#overview"});
    try{if(PH.got)for(const p of phList())add("h:"+p.id,"Photos",p.title||"Photo",[p.album,p.date].filter(Boolean).join(" · "),p.caption,{ic:"image",go:()=>{PH.alb="all";goTo("#photos",()=>{const i=PH.list.findIndex(x=>x.id===p.id);if(i>=0)phShow(i)})}})}catch(e){}
    const seen=new Set(),file=(id,n,s)=>{if(!id||seen.has(id)||/^~\$/.test(n))return;seen.add(id);add("f:"+id,"Files on sDrive",n,s,"",{ic:"file",ext:"https://sdrive.cnrs.fr/f/"+id})};
    if(DEV&&DEV.files)for(const [sid,D] of Object.entries(DEV.files))for(const [n,F] of Object.entries(D))for(const f of F){(f.sl||[]).forEach(x=>file(x[1],x[0],sname(sid)+" · "+n));(f.df||[]).forEach(x=>file(x[1],x[0],sname(sid)+" · "+n))}
    ((DEV&&DEV.proj)||[]).forEach(f=>file(f.id,f.p.split("/").pop(),f.p.split("/").slice(0,-1).join(" › ")));((DEV&&DEV.code)||[]).forEach(f=>file(f.id,f.p.split("/").pop(),"Code · "+f.p.split("/").slice(0,-1).join(" › ")))}
  else[["Theory and simulations","#theory","book"],["Papers","#papers","doc"]].forEach(([t,h,ic])=>add("g:"+h,"Go to",t,"","page",{ic,href:h}));
  add("g:dec","Go to","Exhibit","One magnet, six jobs: hands-on experiments for visitors, in French and English","decouverte palais public museum visiteurs tourbillons drone applications multifunctional",{ic:"expo",href:"#exhibit"});
  for(const r of S.refs)add("r:"+r._id,"Papers",r.title,[String(r.authors||"").split(",")[0]+(/,/.test(r.authors||"")?" et al.":""),r.year].filter(Boolean).join(" · "),[r.authors,r.journal,r.summary,r.points,PJ[r.project]].join(" "),{ic:"doc",pdf:ad&&r.pdfx,go:()=>{S.rf="all";S.rq="";goTo("#papers",()=>{if(document.getElementById("papers-"+r._id)==null)render();flash(document.getElementById("papers-"+r._id))})}});
  for(const t of (MOD&&MOD.topics)||[])add("y:"+t.id,"Theory",String(t.t||t.title||t.id).replace(/<[^>]+>/g,""),"Theory page",String(t.lead||"").replace(/<[^>]+>/g,""),{ic:"book",href:"#theory-"+t.id});
  for(const [id,[t,x]] of sims())add("z:"+id,"Theory",t,"Simulation",x,{ic:"layers",go:()=>goTo("#theory",()=>window.__simOpen&&window.__simOpen(id))});
  return I}
const LIM={"Devices":8,"Samples":5,"Papers":7,"Meetings":5,"Talks":4,"Theory":5,"Files on sDrive":7,"Photos":4,"Notes":4,"Go to":4,"Do":4};
function find(q){const K=norm(q).split(/[\s,]+/).filter(Boolean);if(!K.length)return null;const O=[];
  for(const it of IDX){let sc=it.b||0,ok=true;const T=norm(it.t);for(const k0 of K){const k=it.dev?k0.replace(/[_\-]/g,"")||k0:k0,i=it.h.indexOf(k);if(i<0){ok=false;break}
      if(it.dev){sc+=it.dev===k?14:it.dev.startsWith(k)?7:1}else{const j=T.indexOf(k);sc+=j===0?8:j>0&&/[^a-z0-9]/.test(T[j-1])?6:j>0?3:i===0||/[^a-z0-9]/.test(it.h[i-1])?1.5:.5}}
    if(ok)O.push([sc-(it.type==="Files on sDrive"?2.5:0),it])}
  O.sort((a,b)=>b[0]-a[0]||a[1].t.length-b[1].t.length);const g=new Map(),n={};for(const [sc,it] of O){n[it.type]=(n[it.type]||0)+1;if(!g.has(it.type))g.set(it.type,[]);const L=g.get(it.type);if(L.length<(LIM[it.type]||5))L.push(it)}return [...g].map(([t,L])=>[t,L,n[t]])}
const mark=(t,K)=>{if(!K.length)return esc(t);const re=new RegExp("("+K.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")","ig");return String(t).split(re).map((x,i)=>i%2?`<mark>${esc(x)}</mark>`:esc(x)).join("")};
function draw(){const q=sd.querySelector("input").value,K=q.trim().split(/[\s,]+/).filter(Boolean),R=find(q),L=sd.querySelector(".srl");let G0;
  if(R)G0=R;else{const M=new Map(IDX.map(x=>[x.key,x])),rec=REC.get().map(k=>M.get(k)).filter(Boolean).slice(0,6);G0=[rec.length&&["Recent",rec],["Go to",IDX.filter(x=>x.type==="Go to").slice(0,ACCESS==="admin"?11:3)],["Do",IDX.filter(x=>x.type==="Do")]].filter(x=>x&&x[1].length)}
  HIT=[];cur=0;L.innerHTML=G0.map(([t,A,n])=>`<h4>${esc(t)}${n>A.length?` · ${A.length} of ${n}`:""}</h4>`+A.map(it=>{const i=HIT.push(it)-1;return `<div class="srr" role="option" id="srr${i}" data-i="${i}" aria-selected="${i===0}"><span class="si">${it.c?`<b style="--c:var(${it.c})"></b>`:IC(it.ic||"file")}</span><span><span class="st">${mark(it.t,K)}</span>${it.s?`<span class="ss" style="display:block">${mark(it.s,K)}</span>`:""}</span>${it.pdf?`<button type="button" class="sx" data-spdf="${i}">Read PDF</button>`:it.x&&/^https?:/.test(it.x[1])?`<a class="sx" href="${esc(it.x[1])}" target="_blank" rel="noopener">${esc(it.x[0])} ↗</a>`:it.ext?'<span class="note">↗</span>':""}</div>`}).join("")).join("")||`<p class="sre">Nothing found for “${esc(q)}”. Try a device name (EN A2J1), an author or a word from a title.</p>`;
  sd.querySelector("input").setAttribute("aria-activedescendant",HIT.length?"srr0":"");L.scrollTop=0}
function sel(i){if(!HIT.length)return;cur=(i+HIT.length)%HIT.length;sd.querySelectorAll(".srr").forEach((r,j)=>r.setAttribute("aria-selected",String(j===cur)));const r=sd.querySelector("#srr"+cur);if(r)r.scrollIntoView({block:"nearest"});sd.querySelector("input").setAttribute("aria-activedescendant","srr"+cur)}
function run(it){if(!it)return;REC.put(it.key);if(sd.open)sd.close();if(it.ext)window.open(it.ext,"_blank","noopener");else if(it.go)it.go();else if(it.href){if(it.key[0]==="d")S.dmode="map";goTo(it.href)}}
function openSearch(){if(document.body.classList.contains("locked")||!ACCESS)return;const top=document.querySelector("dialog[open]");if(top)return;
  if(!sd){sd=el("dialog","",`<div class="srb"><div class="srh">${IC("search")}<input type="text" role="combobox" aria-expanded="true" aria-controls="srl" aria-label="Search the hub" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Device, paper, meeting, file…"><button type="button" class="ibtn" data-sclose aria-label="Close search">${IC("close")}</button></div><div class="srl" id="srl" role="listbox" aria-label="Results"></div><div class="sft"><span><kbd>↑</kbd> <kbd>↓</kbd> choose</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>`);sd.id="srch";sd.setAttribute("aria-label","Search");document.body.appendChild(sd);
    const inp=sd.querySelector("input");let t=0;inp.addEventListener("input",()=>{clearTimeout(t);t=setTimeout(draw,50)});
    inp.addEventListener("keydown",e=>{if(e.key==="ArrowDown"){e.preventDefault();sel(cur+1)}else if(e.key==="ArrowUp"){e.preventDefault();sel(cur-1)}else if(e.key==="Enter"){e.preventDefault();clearTimeout(t);if(inp.value!==inp._q){inp._q=inp.value;const c=cur;draw();if(c)sel(c)}run(HIT[cur])}});
    sd.addEventListener("click",e=>{if(e.target===sd||e.target.closest("[data-sclose]")){sd.close();return}const p=e.target.closest("[data-spdf]");if(p){const it=HIT[+p.dataset.spdf];REC.put(it.key);sd.close();openPdf(it.pdf,it.t);return}if(e.target.closest("a"))return;const r=e.target.closest(".srr");if(r)run(HIT[+r.dataset.i])});
    sd.addEventListener("pointermove",e=>{const r=e.pointerType==="mouse"&&e.target.closest(".srr");if(r&&+r.dataset.i!==cur){cur=+r.dataset.i;sd.querySelectorAll(".srr").forEach((x,j)=>x.setAttribute("aria-selected",String(j===cur)))}})}
  IDX=build();const inp=sd.querySelector("input");inp.value="";inp._q="";draw();sd.querySelector("input").placeholder=ACCESS==="guest"?"Theory page or paper…":"Device, paper, meeting, file…";sd.showModal();inp.focus()}
document.addEventListener("click",e=>{if(e.target.closest("[data-search]"))openSearch()});

/* ---------- compact bar: where you are, back, search ---------- */
const mini=el("div","",`<button type="button" class="mi" data-mback aria-label="Back">${IC("prev")}</button><button type="button" class="mt1" data-mtop aria-label="Back to the top"></button><button type="button" class="mi" data-search aria-label="Search">${IC("search")}</button>`);mini.id="mini";document.body.appendChild(mini);
const parent=()=>{const v=view();if(v==="res"){const [a,b]=resAt();return devHash(a,b)}if(v==="die"){const s=smp(dieId());return SCR["#p-"+(s&&s.project)]!=null&&lastFrom==="p"?"#p-"+s.project:"#samples"}if(v==="p")return psub()?"#p-"+pkey():"#overview";if(v==="meet"||v==="code"||v==="files")return "#overview";return ""};
let lastFrom="";
function title(){const v=view(),T={overview:"LAF STNO Hub",samples:"Samples",meetings:"Meetings & talks",talks:"Meetings & talks",theory:"Theory",papers:"Papers",photos:"Photos",meet:"Meeting room",code:"Code",files:"Files"};return v==="res"?resAt()[1]+" results":v==="die"?sname(dieId()):v==="p"?PJ[pkey()]||"Project":T[v]||"LAF STNO Hub"}
let mt="",mp=null;function bar(){const t=title(),p=parent();if(t!==mt){mt=t;mini.querySelector(".mt1").textContent=t}if(p!==mp){mp=p;mini.querySelector("[data-mback]").style.visibility=p?"visible":"hidden"}mini.classList.toggle("on",phoneW.matches&&scrollY>120&&!document.body.classList.contains("locked"))}
let bq=0;addEventListener("scroll",()=>{if(!bq)bq=requestAnimationFrame(()=>{bq=0;bar()})},{passive:true});
document.addEventListener("click",e=>{const top=()=>window.scrollTo({top:0,behavior:calm.matches?"auto":"smooth"});
  if(e.target.closest("[data-mtop]")){top();return}if(e.target.closest("[data-mback]")){const p=parent();if(p)location.hash=p;return}
  /* tapping the tab you are on goes back to the top */
  const t=e.target.closest(".tab[aria-current]");if(t&&t.getAttribute("href")===location.hash&&scrollY>0)top()});
addEventListener("hashchange",e=>{const o=(new URL(e.oldURL).hash||"#overview").slice(1).replace(/-.*/,"");if(o!=="die")lastFrom=o;bar()});

/* ---------- PDF reader: pinch and double tap ---------- */
(()=>{const box=$("#pvPages"),main=$(".pvmain");if(!box)return;let p=null,lt=0,lx=0,ly=0;const mid=t=>[(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2],dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  async function zoomAt(z,x,y){z=Math.max(1,Math.min(4,z));const k=z/PV.zoom;if(Math.abs(k-1)<.02)return;const r=box.getBoundingClientRect(),mx=x-r.left,my=y-r.top,sx=(box.scrollLeft+mx)*k-mx,sy=(box.scrollTop+my)*k-my;PV.zoom=z;await layoutPdf();box.scrollLeft=sx;box.scrollTop=sy;pvPage()}
  box.addEventListener("touchstart",e=>{if(e.touches.length===2&&PV.doc){const m=mid(e.touches),r=box.getBoundingClientRect();p={d:dist(e.touches),m,k:1};box.classList.add("pinch");box.style.transformOrigin=`${m[0]-r.left}px ${m[1]-r.top}px`}},{passive:true});
  box.addEventListener("touchmove",e=>{if(!p||e.touches.length<2)return;e.preventDefault();p.k=Math.max(1/PV.zoom*.85,Math.min(4/PV.zoom,dist(e.touches)/p.d));box.style.transform=`scale(${p.k})`},{passive:false});
  const end=e=>{if(p&&e.touches.length<2){const q=p;p=null;box.classList.remove("pinch");zoomAt(PV.zoom*q.k,q.m[0],q.m[1]).finally(()=>{});box.style.transform="";lt=0;return}
    if(e.type==="touchend"&&!e.touches.length&&e.changedTouches.length===1&&PV.doc){const t=e.changedTouches[0],now=e.timeStamp;if(now-lt<320&&Math.hypot(t.clientX-lx,t.clientY-ly)<26){lt=0;e.preventDefault();zoomAt(PV.zoom>1.05?1:2,t.clientX,t.clientY)}else{lt=now;lx=t.clientX;ly=t.clientY}}};
  box.addEventListener("touchend",end,{passive:false});box.addEventListener("touchcancel",end)})();

/* ---------- connection ---------- */
let np=null;function net(){const off=navigator.onLine===false;if(!off){if(np){np.remove();np=null}return}if(!np){np=el("div");np.id="netp";np.setAttribute("role","status");document.body.appendChild(np)}
  const d=LV.saved&&new Date(LV.saved);np.textContent="Offline"+(d?` · saved copy from ${d.getDate()} ${MON[d.getMonth()]}, ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`:"")}
addEventListener("online",net);addEventListener("offline",net);
/* the page was opened without a connection: join the live data now, or offer a reload */
addEventListener("online",()=>{if(ACCESS!=="admin"||LV.on)return;startLive();setTimeout(()=>{if(!LV.on&&navigator.onLine!==false)toast("The connection is back.",()=>location.reload(),"Reload")},7000)});
if("serviceWorker" in navigator&&(location.hostname==="stnolaf.cloud"||window.__sw))addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));

render=(o=>function(){const r=o.apply(this,arguments);bar();return r})(render);
window.HubUI={phone:()=>narrow.matches,dev,net,search:openSearch};
net();if(S.base){render()}else bar();
})();
