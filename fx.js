/* LAF STNO Hub: background of the lab program (LAF gradient with a stack of spin-diode spectra, one line per field), snow in December, fairy
   lights, page transitions. Three canvases: #lines (the spectra) and #sky (far snow) behind the content, #snow in front of it (near snow,
   never takes a click). All stop when a paper, a photo or a full-screen simulation is open. Snow that does not move is never drawn in
   front: it would cover the text. The near snow settles along the lower edge: see drift.js. */
(()=>{
const R=document.documentElement,calm=matchMedia("(prefers-reduced-motion:reduce)"),phone=matchMedia("(max-width:600px)");
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const D=new Date(),mo=D.getMonth(),da=D.getDate(),season=mo===11||(mo===0&&da<=6);
let noel=season&&LS.get("lafhub_noel")!=="0",motion=LS.get("lafhub_motion")!=="0";
R.classList.toggle("noel",noel);
const WHEEL=[[239,138,108],[242,198,109],[124,203,176],[30,146,255],[122,92,196]]; /* the phase wheel of the logo */
const wheel=(u,a)=>{u=((u%1)+1)%1*5;const i=Math.floor(u),f=u-i,p=WHEEL[i%5],q=WHEEL[(i+1)%5];return `rgba(${p.map((v,k)=>Math.round(v+(q[k]-v)*f)).join()},${a==null?1:a})`};
const mk=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h||w;return c},rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- sprites, drawn once ---------- */
/* soft round flakes. The near ones are shaded in ice blue so that they are also seen on white cards, and have no rim: a ring means "has files" on the die maps */
function flake(near){const N=near?44:48,c=mk(N),x=c.getContext("2d"),m=N/2,g=x.createRadialGradient(near?m*.8:m,near?m*.74:m,0,m,m,m),C=near?[[0,"rgba(255,255,255,.98)"],[.22,"rgba(240,247,255,.95)"],[.5,"rgba(196,217,241,.8)"],[.78,"rgba(168,197,231,.32)"],[1,"rgba(160,190,226,0)"]]:[[0,"#fff"],[.5,"rgba(255,255,255,.92)"],[1,"rgba(255,255,255,0)"]];for(const [k,v] of C)g.addColorStop(k,v);x.fillStyle=g;x.fillRect(0,0,N,N);return c}
let SF=[];const DF=window.HubDrift;
function sprites(){SF=noel?[flake(0),flake(1)]:[]}

/* ---------- the spectra ---------- */
/* Same drawing as make_background() in MTJ_SpinDiode_Glass.py: 30 rectified-voltage spectra, field from -1 to +1, each a mix of a symmetric and an
   antisymmetric Lorentzian whose frequency follows |field|. On a computer the field of each line sways slowly; on a phone the drawing is still. */
const lv=document.createElement("canvas");lv.id="lines";lv.setAttribute("aria-hidden","true");const lx=lv.getContext("2d");
const NL=30,NP=150;let lt=-1;
function lines(){const q=lv.width/W;lx.setTransform(q,0,0,q,0,0);lx.clearRect(0,0,W,H);lx.lineWidth=1.1;lx.lineJoin="round";
  for(let k=0;k<NL;k++){const h=-1+2*k/(NL-1),a=Math.min(1.15,Math.abs(h+.07*Math.sin(T*.35+k*.24))),f=.055+.30*a+.02*h,w=.020+.010*a,s=.55,d=-.9*(h<0?1:.55),y0=H*(.30+.74*k/(NL-1)),A=H*.085;
    lx.strokeStyle=`rgba(255,255,255,${((20+46*(1-Math.abs(h)))/255).toFixed(3)})`;lx.beginPath();
    for(let i=0;i<NP;i++){const x=i/(NP-1),u=(x-f)/w;lx.lineTo(x*W,y0-A*(s+d*u)/(1+u*u))}lx.stroke()}
  lt=T}

/* ---------- the snow ---------- */
const cv=document.createElement("canvas");cv.id="sky";cv.setAttribute("aria-hidden","true");const cx=cv.getContext("2d");
const sc=document.createElement("canvas");sc.id="snow";sc.setAttribute("aria-hidden","true");const sx=sc.getContext("2d");
let W=0,H=0,Q=1,F=[],mx=-1e4,my=-1e4,T=0,tier=1;
const newF=(y,n)=>{const z=Math.random();return {n,x:rnd(-20,W+20),y:y==null?rnd(0,H):y,r:n?2+z*z*4.2:1.4+z*2.2,v:n?24+z*32:13+z*18,p:rnd(0,6.28),w:rnd(.35,.9),a:n?.76+z*.2:.55+z*.45,vx:0}};
function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;if(w===W&&h===H)return;const kx=W?w/W:1,ky=H?h/H:1;W=w;H=h;Q=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2.6e6/(W*H)));for(const c of [cv,sc]){c.width=Math.round(W*Q);c.height=Math.round(H*Q)}
  const q=Math.min(window.devicePixelRatio||1,2);lv.width=Math.round(W*q);lv.height=Math.round(H*q);for(const o of F){o.x*=kx;o.y*=ky}fill();lines();if(!run)draw()}
function fill(){const nf=noel?Math.round((phone.matches?46:Math.min(130,W*H/11000))*(tier<1?.5:1)):0;while(F.length<nf)F.push(newF(null,F.length%5<3));F.length=nf}
function draw(){cx.setTransform(Q,0,0,Q,0,0);cx.clearRect(0,0,W,H);
  const front=noel&&can();if(sc.hidden===front)sc.hidden=!front;if(DF)DF.setOn(front);if(front){sx.imageSmoothingQuality="high";sx.setTransform(Q,0,0,Q,0,0);sx.clearRect(0,0,W,H)}
  for(const f of F){const n=front&&f.n,c=n?sx:cx,x=f.x+11*Math.sin(f.w*T+f.p),r=f.r*(n?1.7:1);c.globalAlpha=f.a*(n?1:.6);c.drawImage(SF[f.n?1:0],x-r,f.y-r,2*r,2*r)}
  cx.globalAlpha=1}
function step(dt){T+=dt;const damp=Math.exp(-dt*1.5);
  for(const f of F){if(f.n){const dx=f.x-mx,dy=f.y-my,d=Math.hypot(dx,dy);if(d<80&&d>1)f.vx+=dx/d*(1-d/80)*260*dt} /* near snow gives way to the mouse */
    f.y+=f.v*dt;f.x+=f.vx*dt;f.vx*=damp;const x=f.x+11*Math.sin(f.w*T+f.p),floor=f.n&&DF?DF.base:1e9;if(f.y>H+8||(f.y>floor-150&&f.y>=floor-DF.at(x)-1)){if(f.n&&f.y<floor+30&&DF)DF.land(x,f.r);f.y=-8;f.x=rnd(-20,W+20)}if(f.x<-30)f.x=W+20;else if(f.x>W+30)f.x=-20}
  if(DF)DF.step(dt)}
let run=0,last=0,slow=0,seen=0;
function loop(t){if(!run)return;run=requestAnimationFrame(loop);const el=t-last;if(phone.matches&&el<30)return;last=t;
  if(el<400){seen++;if(el>(phone.matches?52:34))slow++;if(seen>=90){if(slow>45){if(tier===1){tier=.5;fill()}else if(tier===.5&&slow>75){tier=0;stop();draw();return}}seen=slow=0}}
  step(Math.min(.05,el/1e3));if(F.length)draw();if(!phone.matches&&T-lt>.066)lines();lights(t)}
const busy=()=>document.hidden||R.classList.contains("stg")||!!document.querySelector("#pv[open],#phv[open]");
const can=()=>motion&&!calm.matches&&tier>0;
function start(){if(run||!can()||busy())return;last=performance.now();seen=slow=0;run=requestAnimationFrame(loop)}
function stop(){if(run)cancelAnimationFrame(run);run=0}
setInterval(()=>{if(busy())stop();else start()},500);
document.addEventListener("visibilitychange",()=>document.hidden?stop():start());

/* ---------- fairy lights: a chain of coupled oscillators. They start out of phase and lock together (Kuramoto model); a click kicks them apart ---------- */
const ga=document.createElement("canvas");ga.id="garland";ga.setAttribute("aria-hidden","true");ga.title="Coupled oscillators: click to kick them out of phase";const gx=ga.getContext("2d");
let GW=0,gq=1,base=null,L=[],K=0,GL=[],gt=0;
const sag=(x,s)=>{const u=(x%s)/s;return 7+17*4*u*(1-u)};
function garland(){if(!noel||!ga.isConnected)return;const w=ga.clientWidth;if(!w)return;GW=w;gq=Math.min(2,window.devicePixelRatio||1);ga.width=Math.round(w*gq);ga.height=Math.round(42*gq);
  const n=Math.max(2,Math.round(w/(w<600?130:230))),s=w/n;base=mk(ga.width,ga.height);const b=base.getContext("2d");b.scale(gq,gq);b.lineCap="round";
  for(let x=0;x<=w;x+=1.5){const y=sag(x,s);for(let j=0;j<2;j++){const a=rnd(.15,2.99),l=rnd(3.5,7.5);b.strokeStyle=["#1f5a41","#2b7553","#17452f","#3a8a63"][Math.floor(Math.random()*4)];b.lineWidth=1.1;b.beginPath();b.moveTo(x,y);b.lineTo(x+Math.cos(a)*l*(Math.random()<.5?1:-1),y+Math.sin(a)*l*(Math.random()<.35?-1:1));b.stroke()}}
  const m=Math.round(w/(w<600?25:32)),old=L;L=[];for(let i=0;i<m;i++){const x=(i+.5)*w/m;L.push({x,y:sag(x,s)+8,c:i/m*2,th:old[i]?old[i].th:rnd(0,6.28),w:2.3*(1+rnd(-.14,.14))})}
  GL=[0,1,2,3,4,5,6,7,8,9].map(i=>{const c=mk(64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,wheel(i/10,.95));g.addColorStop(.3,wheel(i/10,.45));g.addColorStop(1,wheel(i/10,0));x.fillStyle=g;x.fillRect(0,0,64,64);return c});
  glow(1)}
function glow(still){if(!base)return;gx.setTransform(1,0,0,1,0,0);gx.clearRect(0,0,ga.width,ga.height);gx.drawImage(base,0,0);gx.scale(gq,gq);
  for(const l of L){const v=still&&!run?.85:.5+.5*Math.cos(l.th),e=v*v,i=Math.round(((l.c%1)+1)%1*10)%10;gx.globalAlpha=.15+.85*e;gx.drawImage(GL[i],l.x-13,l.y-13,26,26);gx.globalAlpha=1;gx.fillStyle=wheel(l.c);gx.beginPath();gx.ellipse(l.x,l.y,2.9,3.7,0,0,7);gx.fill();gx.fillStyle=`rgba(255,255,255,${.25+.6*e})`;gx.beginPath();gx.arc(l.x-.8,l.y-1,1.2,0,7);gx.fill()}}
function lights(t){if(!noel||!base||scrollY>140||t-gt<40)return;const dt=Math.min(.1,(t-gt)/1e3);gt=t;K=Math.min(1.6,K+dt*.16);let a=0,b=0;for(const l of L){a+=Math.cos(l.th);b+=Math.sin(l.th)}const n=L.length,r=Math.hypot(a,b)/n,ps=Math.atan2(b,a);for(const l of L)l.th+=(l.w+K*r*Math.sin(ps-l.th))*dt;glow()}
ga.addEventListener("click",()=>{K=0;for(const l of L)l.th=rnd(0,6.28);if(!run)glow(1)});

/* ---------- pages: cross-fade, the new page comes in from the side of its tab, the oscillators drift the other way ---------- */
const ORD={overview:0,p:.5,samples:1,die:1.5,code:1.7,meetings:2,talks:2,theory:3,papers:3.2,files:3.5,photos:4,meet:-1};
let from=null;
function go(fn,v,same){const o=from==null?0:ORD[from]??0,n=ORD[v]??0,dir=same?0:Math.sign(n-o);from=v;const main=()=>document.getElementById("view");
  if(calm.matches||document.hidden){fn();return}
  if(dir)for(const f of F)f.vx-=dir*(f.v||20)*rnd(2,4);
  const enter=()=>{const el=main();if(el&&el.animate)el.animate([{transform:phone.matches&&dir?`translateX(${dir*26}px)`:`translateY(${dir<0?-10:10}px)`,opacity:document.startViewTransition?1:0},{transform:"none",opacity:1}],{duration:240,easing:"cubic-bezier(.2,.8,.2,1)"})};
  if(document.startViewTransition){let done=0;const t=document.startViewTransition(()=>{done=1;fn();enter()});[t.ready,t.finished,t.updateCallbackDone].forEach(p=>p.catch(()=>{}))}
  else{fn();enter()}}

/* white tab behind the chosen page: it slides in the side menu (computer) and in the bar (phone). The menu is written anew with each page,
   so the place it comes from is kept here, and a page drawn twice during the slide carries on where it was */
let trip=null;
function mark(){const nav=document.querySelector("nav.tabs");if(!nav)return;let i=document.getElementById("tabInd");const a=[...nav.querySelectorAll('.tab[aria-current="page"]')].find(x=>x.offsetWidth);
  if(!i||i.parentNode!==nav){i=document.createElement("i");i.id="tabInd";i.setAttribute("aria-hidden","true");nav.appendChild(i)}
  if(!a){i.hidden=true;trip=null;return}i.hidden=false;
  /* --ind (controls.css): page = as far as the sheet, icon = a capsule behind the icon */
  const how=getComputedStyle(nav).getPropertyValue("--ind").trim(),t=a.querySelector(".ti");let b=[a.offsetLeft,a.offsetTop,a.offsetWidth,a.offsetHeight];
  if(how==="page")b[2]=nav.offsetWidth-b[0];else if(how==="icon"&&t){const n=nav.getBoundingClientRect(),r=t.getBoundingClientRect();b=[r.left-n.left+nav.scrollLeft+r.width/2-29,r.top-n.top+r.height/2-15,58,30]}
  const css=r=>({transform:`translate(${r[0]}px,${r[1]}px)`,width:r[2]+"px",height:r[3]+"px"}),k=how+a.getAttribute("href"),now=performance.now(),D=320;Object.assign(i.style,css(b));
  if(!trip||!trip.k.startsWith(how))trip={k,to:b};else if(trip.k!==k)trip={k,from:trip.to,to:b,t0:now};else trip.to=b;
  if(trip.from&&now-trip.t0<D&&!calm.matches&&i.animate&&!(i.getAnimations&&i.getAnimations().length)){const w=i.animate([css(trip.from),css(b)],{duration:D,easing:"cubic-bezier(.3,1.14,.4,1)"});w.currentTime=now-trip.t0}}

/* switches (All / One, 3D / Top, Theory / Papers): the white piece slides from the side chosen before, also when the page is drawn again */
const SEG=".libnav,.dseg,.seg,.pvtabs,.rvviews",ON='[aria-pressed="true"],[aria-selected="true"],[aria-current="page"]',segKey=g=>(g.getAttribute("aria-label")||"")+g.className,segAt=b=>[b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight];
function slide(e){const g=e.target.closest&&e.target.closest(SEG),a=g&&g.querySelector(ON);if(!a||calm.matches)return;const k=segKey(g),from=segAt(a),t0=performance.now();
  (function look(){const n=[...document.querySelectorAll(SEG)].find(x=>segKey(x)===k),b=n&&n.querySelector(ON),to=b&&segAt(b);
    if(to&&to[2]&&Math.abs(to[0]-from[0])+Math.abs(to[1]-from[1])>2){try{b.animate([{left:from[0]-to[0]+"px",top:from[1]-to[1]+"px",width:from[2]+"px",height:from[3]+"px"},{left:0,top:0,width:to[2]+"px",height:to[3]+"px"}],{duration:280,easing:"cubic-bezier(.3,1.2,.4,1)",pseudoElement:"::before"})}catch(x){}}
    else if(performance.now()-t0<700)requestAnimationFrame(look)})()}
document.addEventListener("click",slide,true);

/* ---------- switches ---------- */
function setNoel(on){noel=on;LS.set("lafhub_noel",on?"1":"0");R.classList.toggle("noel",on);sprites();F=[];fill();dress();garland();draw();mark()}
function setMotion(on){motion=on;LS.set("lafhub_motion",on?"1":"0");tier=1;if(on)start();else{stop();draw();glow(1)}}
const sw=(id,l,on)=>`<button type="button" role="menuitemcheckbox" class="sw" data-fx="${id}" aria-checked="${on}">${l}<i aria-hidden="true"></i></button>`;
const menu=()=>(season?sw("noel","Christmas look",noel):"")+(calm.matches?"":sw("motion","Moving background",motion));
const foot=()=>season?` <button type="button" class="fxfoot" data-fx="noel">${noel?"Turn off the Christmas look":"Turn on the Christmas look"}</button>`:"";
document.addEventListener("click",e=>{const b=e.target.closest("[data-fx]");
  if(b){const k=b.dataset.fx;if(k==="noel")setNoel(!noel);else setMotion(!motion);if(b.classList.contains("fxfoot"))b.textContent=noel?"Turn off the Christmas look":"Turn on the Christmas look";else b.setAttribute("aria-checked",String(k==="noel"?noel:motion));return}});
addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){mx=e.clientX;my=e.clientY}},{passive:true});document.addEventListener("pointerleave",()=>{mx=my=-1e4});

const HAT='<svg class="hat" viewBox="0 0 62 44" aria-hidden="true"><path d="M8 34C12 15 27 3 42 6c7 1.500 11 8 13 17l-6-3c-1-4-3-6-6-6 5 7 7 13 7 20z" fill="#bf2f45"/><path d="M29 8c-6 7-9 16-9 26H8C12 18 19 10 29 8z" fill="#d94a5e" opacity=".55"/><rect x="3" y="31" width="51" height="11" rx="5.500" fill="#fff" stroke="#cfdae5" stroke-width="1"/><circle cx="55" cy="25" r="6" fill="#fff" stroke="#cfdae5" stroke-width="1"/></svg>';
function dress(){const h=document.querySelector("body>header");if(!h)return;if(!ga.isConnected)h.appendChild(ga);const a=h.querySelector(".brand");if(a&&!a.querySelector(".hat"))a.insertAdjacentHTML("beforeend",HAT);
  const w=h.querySelector(".wrap");if(w&&season&&!w.querySelector(".greet")){const s=document.createElement("p");s.className="greet";s.style.marginBlock=0;s.lang="fr";s.textContent=mo===11&&da<=26?"Joyeux Noël":`Bonne année ${mo===11?D.getFullYear()+1:D.getFullYear()}`;w.insertBefore(s,w.querySelector(".hbtns"))}}

function init(){document.body.prepend(lv,cv);document.body.appendChild(sc);sprites();dress();size();garland();draw();mark();start();
  const r0=window.render;if(typeof r0==="function")window.render=function(){try{return r0.apply(this,arguments)}finally{mark()}};
  let rt=0;addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{size();if(ga.clientWidth!==GW)garland();mark()},120)});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mark);
  calm.addEventListener("change",()=>{if(calm.matches){stop();draw();glow(1)}else start()});
  from=typeof view==="function"?view():"overview"}
window.HubFX={go,menu,foot,mark,_:{get s(){return {run:!!run,tier,F:F.length,noel,motion,W,H,Q,r:L.length?Math.hypot(L.reduce((a,l)=>a+Math.cos(l.th),0),L.reduce((a,l)=>a+Math.sin(l.th),0))/L.length:0}}}};
init();
})();
