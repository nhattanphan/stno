/* LAF STNO Hub: moving background (translucent bubbles, snow in December), fairy lights, page transitions.
   Everything is drawn behind the content, on one canvas, and stops when a paper, a photo or a full-screen simulation is open. */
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
function bubble(tint){const N=360,c=mk(N),x=c.getContext("2d"),m=N/2,r=m-3;
  let g=x.createRadialGradient(m,m,0,m,m,r);g.addColorStop(0,`rgba(${tint},.05)`);g.addColorStop(.62,`rgba(${tint},.10)`);g.addColorStop(.9,`rgba(${tint},.26)`);g.addColorStop(1,`rgba(${tint},.42)`);
  x.fillStyle=g;x.beginPath();x.arc(m,m,r,0,7);x.fill();
  const k=mk(N),y=k.getContext("2d");let f;
  if(y.createConicGradient){f=y.createConicGradient(-.6,m,m);for(let i=0;i<=10;i++)f.addColorStop(i/10,wheel(i/10))}else f=`rgb(${tint})`;
  y.fillStyle=f;y.beginPath();y.arc(m,m,r,0,7);y.fill();y.globalCompositeOperation="destination-in";
  g=y.createRadialGradient(m,m,r*.7,m,m,r);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(.72,"rgba(0,0,0,.28)");g.addColorStop(.95,"rgba(0,0,0,.85)");g.addColorStop(1,"rgba(0,0,0,.3)");y.fillStyle=g;y.fillRect(0,0,N,N);
  x.globalAlpha=.75;x.drawImage(k,0,0);x.globalAlpha=1;
  x.save();x.translate(m*.62,m*.52);x.rotate(-.7);x.scale(1,.5);g=x.createRadialGradient(0,0,0,0,0,m*.3);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.beginPath();x.arc(0,0,m*.3,0,7);x.fill();x.restore();
  x.strokeStyle="rgba(255,255,255,.6)";x.lineWidth=5;x.lineCap="round";x.beginPath();x.arc(m,m,r*.84,.35,1.15);x.stroke();return c}
function flake(arms){const N=48,c=mk(N),x=c.getContext("2d"),m=N/2;
  if(!arms){const g=x.createRadialGradient(m,m,0,m,m,m);g.addColorStop(0,"#fff");g.addColorStop(.5,"rgba(255,255,255,.92)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,N,N);return c}
  x.translate(m,m);x.strokeStyle="#fff";x.lineWidth=2.6;x.lineCap="round";for(let i=0;i<6;i++){x.rotate(Math.PI/3);x.beginPath();x.moveTo(0,0);x.lineTo(0,-20);x.moveTo(0,-12);x.lineTo(5,-17);x.moveTo(0,-12);x.lineTo(-5,-17);x.stroke()}return c}
let SB=[],SF=[];
function sprites(){SB=(noel?["190,40,62","28,110,80","222,172,74","120,170,215"]:["120,180,240","240,170,145","150,190,235"]).map(bubble);SF=noel?[flake(0),flake(1)]:[]}

/* ---------- the sky canvas ---------- */
const cv=document.createElement("canvas");cv.id="sky";cv.setAttribute("aria-hidden","true");const cx=cv.getContext("2d");
let W=0,H=0,Q=1,B=[],F=[],P=[],mx=-1e4,my=-1e4,T=0,tier=1;
const newB=y=>{const big=phone.matches?58:104,r=rnd(phone.matches?13:18,1)+Math.pow(Math.random(),1.7)*big;return {x:rnd(0,W),y:y==null?rnd(0,H):y+r,r:Math.max(12,r),v:4+r*.11+rnd(0,4),g:rnd(5,14),w:rnd(.25,.6)*(Math.random()<.5?-1:1),p:rnd(0,6.28),s:SB[Math.floor(Math.random()*SB.length)],a:rnd(.55,.95),vx:0,vy:0,rot:rnd(-.5,.5)}};
const newF=y=>{const z=Math.random();return {x:rnd(-20,W+20),y:y==null?rnd(0,H):y,r:1.6+z*3,v:16+z*30,p:rnd(0,6.28),w:rnd(.4,1),s:z>.72&&Math.random()<.55?1:0,a:.55+z*.45,vx:0}};
function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;if(w===W&&h===H)return;const kx=W?w/W:1,ky=H?h/H:1;W=w;H=h;Q=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2.6e6/(W*H)));cv.width=Math.round(W*Q);cv.height=Math.round(H*Q);for(const o of B.concat(F)){o.x*=kx;o.y*=ky}fill();if(!run)draw()}
function fill(){const nb=Math.round(Math.max(7,Math.min(17,W*H/82000))*(tier<1?.6:1)),nf=noel?Math.round((phone.matches?46:Math.min(130,W*H/11000))*(tier<1?.5:1)):0;while(B.length<nb)B.push(newB());B.length=nb;B.sort((a,b)=>a.r-b.r);while(F.length<nf)F.push(newF());F.length=nf}
function draw(){cx.setTransform(Q,0,0,Q,0,0);cx.clearRect(0,0,W,H);
  for(const b of B){const x=b.x+b.g*Math.cos(b.w*T+b.p),y=b.y+b.g*Math.sin(b.w*T+b.p);cx.globalAlpha=b.a;cx.translate(x,y);cx.rotate(b.rot+.06*Math.sin(b.w*T));cx.drawImage(b.s,-b.r,-b.r,2*b.r,2*b.r);cx.setTransform(Q,0,0,Q,0,0)}
  for(const f of F){const x=f.x+9*Math.sin(f.w*T+f.p),r=f.s?f.r*2:f.r;cx.globalAlpha=f.a;if(f.s){cx.translate(x,f.y);cx.rotate(f.w*T*.5+f.p);cx.drawImage(SF[1],-r,-r,2*r,2*r);cx.setTransform(Q,0,0,Q,0,0)}else cx.drawImage(SF[0],x-r,f.y-r,2*r,2*r)}
  for(const p of P){const u=p.t/.45;cx.globalAlpha=(1-u)*.8;cx.strokeStyle=wheel(p.h);cx.lineWidth=2*(1-u)+.4;cx.beginPath();for(let i=0;i<9;i++){const a=i*.698+p.h*6,q=p.r*(.92+.35*u);cx.moveTo(p.x+Math.cos(a)*q,p.y+Math.sin(a)*q);cx.lineTo(p.x+Math.cos(a)*(q+p.r*.16*(1-u)),p.y+Math.sin(a)*(q+p.r*.16*(1-u)))}cx.stroke()}
  cx.globalAlpha=1}
function step(dt){T+=dt;const damp=Math.exp(-dt*1.5);
  for(let i=0;i<B.length;i++){const b=B[i],dx=b.x-mx,dy=b.y-my,d=Math.hypot(dx,dy),z=b.r+90;if(d<z&&d>1){const k=(1-d/z)*160*dt;b.vx+=dx/d*k;b.vy+=dy/d*k}
    b.x+=b.vx*dt;b.y+=(b.vy-b.v)*dt;b.vx*=damp;b.vy*=damp;if(b.y<-b.r-20){B[i]=newB(H)}if(b.x<-b.r-30)b.x=W+b.r;else if(b.x>W+b.r+30)b.x=-b.r}
  for(const f of F){f.y+=f.v*dt;f.x+=f.vx*dt;f.vx*=damp;if(f.y>H+8){f.y=-8;f.x=rnd(-20,W+20)}if(f.x<-30)f.x=W+20;else if(f.x>W+30)f.x=-20}
  for(const p of P)p.t+=dt;P=P.filter(p=>p.t<.45)}
let run=0,last=0,slow=0,seen=0;
function loop(t){if(!run)return;run=requestAnimationFrame(loop);const el=t-last;if(phone.matches&&el<30)return;last=t;
  if(el<400){seen++;if(el>(phone.matches?52:34))slow++;if(seen>=90){if(slow>45){if(tier===1){tier=.5;fill()}else if(tier===.5&&slow>75){tier=0;stop();return}}seen=slow=0}}
  step(Math.min(.05,el/1e3));draw();lights(t)}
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

/* ---------- pages: cross-fade, the new page comes in from the side of its tab, the bubbles drift the other way ---------- */
const ORD={overview:0,p:.5,samples:1,die:1.5,code:1.7,meetings:2,talks:2,theory:3,papers:3.2,files:3.5,photos:4,meet:-1};
let from=null;
function go(fn,v,same){const o=from==null?0:ORD[from]??0,n=ORD[v]??0,dir=same?0:Math.sign(n-o);from=v;const main=()=>document.getElementById("view");
  if(calm.matches||document.hidden){fn();return}
  if(dir)for(const b of B.concat(F))b.vx-=dir*(b.v||20)*rnd(4,8)*(b.g?1:.5);
  const enter=()=>{const el=main();if(el&&el.animate)el.animate([{transform:dir?`translateX(${dir*(phone.matches?26:34)}px)`:"translateY(12px)",opacity:document.startViewTransition?1:0},{transform:"none",opacity:1}],{duration:300,easing:"cubic-bezier(.2,.8,.2,1)"})};
  if(document.startViewTransition){let done=0;const t=document.startViewTransition(()=>{done=1;fn();enter()});[t.ready,t.finished,t.updateCallbackDone].forEach(p=>p.catch(()=>{}))}
  else{fn();enter()}}

/* marker under the active tab */
function mark(){const nav=document.querySelector("nav.tabs");if(!nav)return;let i=document.getElementById("tabInd");const a=nav.querySelector('.tab[aria-current="page"]');
  if(!i||i.parentNode!==nav){i=document.createElement("i");i.id="tabInd";i.setAttribute("aria-hidden","true");nav.appendChild(i)}
  if(!a||!a.offsetWidth){nav.classList.remove("ind");i.hidden=true;return}
  const first=i.hidden||!nav.classList.contains("ind");i.hidden=false;nav.classList.add("ind");if(first)i.classList.remove("go");i.style.transform=`translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth/100})`;if(first)requestAnimationFrame(()=>requestAnimationFrame(()=>i.classList.add("go")))}

/* ---------- switches ---------- */
function setNoel(on){noel=on;LS.set("lafhub_noel",on?"1":"0");R.classList.toggle("noel",on);sprites();B=[];F=[];fill();dress();garland();if(!run)draw();mark()}
function setMotion(on){motion=on;LS.set("lafhub_motion",on?"1":"0");tier=1;if(on)start();else{stop();draw();glow(1)}}
const sw=(id,l,on)=>`<button type="button" role="menuitemcheckbox" class="sw" data-fx="${id}" aria-checked="${on}">${l}<i aria-hidden="true"></i></button>`;
const menu=()=>(season?sw("noel","Christmas look",noel):"")+(calm.matches?"":sw("motion","Moving background",motion));
const foot=()=>season?` <button type="button" class="fxfoot" data-fx="noel">${noel?"Turn off the Christmas look":"Turn on the Christmas look"}</button>`:"";
document.addEventListener("click",e=>{const b=e.target.closest("[data-fx]");
  if(b){const k=b.dataset.fx;if(k==="noel")setNoel(!noel);else setMotion(!motion);if(b.classList.contains("fxfoot"))b.textContent=noel?"Turn off the Christmas look":"Turn on the Christmas look";else b.setAttribute("aria-checked",String(k==="noel"?noel:motion));return}
  /* a click on the empty background pops the bubble under it */
  if(!run||e.target.closest("a,button,input,select,textarea,label,canvas,svg,dialog,.card,.panel,.tile,.feed,.log,.tl,.help,.empty,.lbox,p,h1,h2,h3,li"))return;
  for(let i=B.length-1;i>=0;i--){const q=B[i];if(Math.hypot(e.clientX-q.x,e.clientY-q.y)<q.r+6){P.push({x:q.x,y:q.y,r:q.r,t:0,h:Math.random()});B[i]=newB(H);break}}});
addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){mx=e.clientX;my=e.clientY}},{passive:true});document.addEventListener("pointerleave",()=>{mx=my=-1e4});

const HAT='<svg class="hat" viewBox="0 0 62 44" aria-hidden="true"><path d="M8 34C12 15 27 3 42 6c7 1.500 11 8 13 17l-6-3c-1-4-3-6-6-6 5 7 7 13 7 20z" fill="#bf2f45"/><path d="M29 8c-6 7-9 16-9 26H8C12 18 19 10 29 8z" fill="#d94a5e" opacity=".55"/><rect x="3" y="31" width="51" height="11" rx="5.500" fill="#fff" stroke="#cfdae5" stroke-width="1"/><circle cx="55" cy="25" r="6" fill="#fff" stroke="#cfdae5" stroke-width="1"/></svg>';
function dress(){const h=document.querySelector("body>header");if(!h)return;if(!ga.isConnected)h.appendChild(ga);const a=h.querySelector(".brand");if(a&&!a.querySelector(".hat"))a.insertAdjacentHTML("beforeend",HAT);
  const w=h.querySelector(".wrap");if(w&&season&&!w.querySelector(".greet")){const s=document.createElement("p");s.className="greet";s.style.marginBlock=0;s.lang="fr";s.textContent=mo===11&&da<=26?"Joyeux Noël":`Bonne année ${mo===11?D.getFullYear()+1:D.getFullYear()}`;w.insertBefore(s,w.querySelector(".hbtns"))}}

function init(){document.body.prepend(cv);sprites();dress();size();garland();draw();start();mark();
  const r0=window.render;if(typeof r0==="function")window.render=function(){const out=r0.apply(this,arguments);mark();return out};
  let rt=0;addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{size();if(ga.clientWidth!==GW)garland();mark()},120)});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mark);
  calm.addEventListener("change",()=>{if(calm.matches){stop();draw();glow(1)}else start()});
  from=typeof view==="function"?view():"overview"}
window.HubFX={go,menu,foot,mark,_:{get s(){return {run:!!run,tier,B:B.length,F:F.length,noel,motion,W,H,Q,r:L.length?Math.hypot(L.reduce((a,l)=>a+Math.cos(l.th),0),L.reduce((a,l)=>a+Math.sin(l.th),0))/L.length:0}}}};
init();
})();
