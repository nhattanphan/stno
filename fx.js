/* LAF STNO Hub: moving background (translucent spin-torque vortex oscillators whose cores gyrate, snow in December), fairy lights, page transitions.
   Two canvases: #sky behind the content (oscillators, far snow) and #snow in front of it (near snow, never takes a click). Both stop when a paper,
   a photo or a full-screen simulation is open. Snow that does not move is never drawn in front: it would cover the text. */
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
/* A spin-torque vortex oscillator seen from the side: the layer stack is one still image, the free layer is a loop of NF images over one
   gyration of the core. Magnetisation angle at z in the unit disk for a core at c: arg(z-c)+arg(1-c*z)+90 deg, tangent to the rim everywhere. */
const NF=48,TILT=.42,ORB=.5;let DR=0,STACK=null,FREE=[];
const rgbW=u=>{u=((u%1)+1)%1*5;const i=Math.floor(u),f=u-i,p=WHEEL[i%5],q=WHEEL[(i+1)%5];return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,p[2]+(q[2]-p[2])*f]};
function stack(){const r=DR,c=mk(2*r+8,Math.ceil(2*r*TILT+r*.62)+8),x=c.getContext("2d"),m=r+4,y0=r*TILT+4;
  const slab=(top,h,side,face)=>{const a=y0+top*r,b=a+h*r;x.beginPath();x.moveTo(m-r,a);x.lineTo(m-r,b);x.ellipse(m,b,r,r*TILT,0,Math.PI,0,true);x.lineTo(m+r,a);x.ellipse(m,a,r,r*TILT,0,0,Math.PI,false);x.closePath();x.fillStyle=side;x.fill();x.beginPath();x.ellipse(m,a,r,r*TILT,0,0,7);x.fillStyle=face;x.fill()};
  const metal=(l,d)=>{const g=x.createLinearGradient(m-r,0,m+r,0);g.addColorStop(0,d);g.addColorStop(.28,l);g.addColorStop(.5,"#f4f8fc");g.addColorStop(.68,l);g.addColorStop(1,d);return g};
  slab(.43,.15,metal("#a9bad0","#6f86a5"),"#c3cfde");slab(.37,.06,metal("#e4ebf3","#b9c7d8"),"#e6edf4");slab(.23,.14,metal("#b7c5d8","#7e93b0"),"#ccd7e4");slab(.17,.06,metal("#fbf6e6","#e2d6b4"),"#f6f1df");
  /* edge of the free layer: at the rim the magnetisation follows the rim, whatever the core does */
  const g=x.createLinearGradient(m-r,0,m+r,0);for(let k=0;k<=24;k++){const u=k/24*2-1,q=rgbW(Math.acos(u)/(2*Math.PI)+.25),d=.80+.2*Math.sqrt(1-u*u);g.addColorStop(k/24,`rgb(${q.map(v=>Math.round(v*d)).join()})`)}
  slab(0,.17,g,"#fff");return c}
function free(k){const r=DR,w=2*r+2,h=Math.ceil(2*r*TILT)+2,c=mk(w,h),x=c.getContext("2d"),im=x.createImageData(w,h),d=im.data,al=k/NF*2*Math.PI,cx0=ORB*Math.cos(al),cy0=ORB*Math.sin(al);
  const ang=(u,v)=>Math.atan2(v-cy0,u-cx0)+Math.atan2(-(cx0*v-cy0*u),1-(cx0*u+cy0*v))+Math.PI/2;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=(i+.5-w/2)/r,v=(j+.5-h/2)/(r*TILT),q=Math.hypot(u,v);if(q>1.02)continue;const t=rgbW(ang(u,v)/(2*Math.PI)),e=Math.exp(-((u-cx0)**2+(v-cy0)**2)/.012),l=.10+.9*e,n=(j*w+i)*4;for(let a=0;a<3;a++)d[n+a]=t[a]+(255-t[a])*l;d[n+3]=255*Math.min(1,Math.max(0,(1.005-q)*r*.7))}
  x.putImageData(im,0,0);x.strokeStyle="rgba(255,255,255,.88)";x.fillStyle="rgba(255,255,255,.95)";x.lineWidth=Math.max(1.2,r*.02);x.lineCap="round";
  for(const [R1,n] of [[.8,14],[.45,8]])for(let a=0;a<n;a++){const b=(a+.5*(R1<.6))/n*2*Math.PI,u=R1*Math.cos(b),v=R1*Math.sin(b);if(Math.hypot(u-cx0,v-cy0)<.17)continue;const f=ang(u,v),L=.105,X=w/2+u*r,Y=h/2+v*r*TILT,dx=Math.cos(f)*L*r,dy=Math.sin(f)*L*r*TILT;
    x.beginPath();x.moveTo(X-dx,Y-dy);x.lineTo(X+dx,Y+dy);x.stroke();const T1=Math.hypot(dx,dy)||1,ux=dx/T1,uy=dy/T1,s=r*.05;x.beginPath();x.moveTo(X+dx+ux*s,Y+dy+uy*s);x.lineTo(X+dx-uy*s*.7,Y+dy+ux*s*.7);x.lineTo(X+dx+uy*s*.7,Y+dy-ux*s*.7);x.fill()}
  /* the core points out of the plane */
  const X=w/2+cx0*r,Y=h/2+cy0*r*TILT,g=x.createRadialGradient(X,Y,0,X,Y,r*.13);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.45,"rgba(255,255,255,.9)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(X-r*.13,Y-r*.13,r*.26,r*.26);return c}
/* the 48 images are made a few at a time, so opening the page is not held up */
function stvo(done){const r=phone.matches?84:120;if(DR===r&&FREE.length===NF)return done();DR=r;STACK=stack();FREE=[];(function part(){for(let i=0;i<4&&FREE.length<NF;i++)FREE.push(free(FREE.length));FREE.length<NF?setTimeout(part,8):done()})()}
/* near: shaded in ice blue so the snow is also seen on white cards. The round ones are soft, without a rim: a ring means "has files" on the die maps */
function flake(arms,near){const N=near?44:48,c=mk(N),x=c.getContext("2d"),m=N/2;
  if(!arms){const g=x.createRadialGradient(near?m*.8:m,near?m*.74:m,0,m,m,m),C=near?[[0,"rgba(255,255,255,.98)"],[.22,"rgba(240,247,255,.95)"],[.5,"rgba(196,217,241,.8)"],[.78,"rgba(168,197,231,.32)"],[1,"rgba(160,190,226,0)"]]:[[0,"#fff"],[.5,"rgba(255,255,255,.92)"],[1,"rgba(255,255,255,0)"]];for(const [k,v] of C)g.addColorStop(k,v);x.fillStyle=g;x.fillRect(0,0,N,N);return c}
  x.translate(m,m);x.scale(N/48,N/48);x.lineCap="round";const star=(col,w)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3,P=(u,v)=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
    x.moveTo(0,0);x.lineTo(...P(0,-20));x.moveTo(...P(-5,-17));x.lineTo(...P(0,-12));x.lineTo(...P(5,-17));if(near){x.moveTo(...P(-4,-11));x.lineTo(...P(0,-7));x.lineTo(...P(4,-11))}}x.stroke()};
  if(near){star("rgba(118,158,208,.8)",4.4);star("#fff",1.8)}else star("#fff",2.6);return c}
let SF=[];
function sprites(){SF=noel?[flake(0),flake(1),flake(0,1),flake(1,1)]:[]}

/* ---------- the sky canvas ---------- */
const cv=document.createElement("canvas");cv.id="sky";cv.setAttribute("aria-hidden","true");const cx=cv.getContext("2d");
const sc=document.createElement("canvas");sc.id="snow";sc.setAttribute("aria-hidden","true");const sx=sc.getContext("2d");
let W=0,H=0,Q=1,B=[],F=[],P=[],mx=-1e4,my=-1e4,T=0,tier=1;
/* one oscillator: r radius, v rising speed, th phase of the core on its orbit, f its frequency, q sense of gyration (core polarity) */
const newB=y=>{const r=phone.matches?rnd(20,30)+Math.pow(Math.random(),1.6)*30:rnd(26,40)+Math.pow(Math.random(),1.6)*52;return {x:rnd(0,W),y:y==null?rnd(0,H):y+r*1.2,r,v:4+r*.11+rnd(0,4),g:rnd(5,14),w:rnd(.2,.45)*(Math.random()<.5?-1:1),p:rnd(0,6.28),a:rnd(.42,.66),th:rnd(0,6.28),f:rnd(1.5,2.1),q:Math.random()<.5?-1:1,vx:0,vy:0,rot:rnd(-.22,.22)}};
const newF=(y,n)=>{const z=Math.random();return {n,x:rnd(-20,W+20),y:y==null?rnd(0,H):y,r:n?2.6+z*3.4:1.6+z*2.4,v:n?26+z*34:14+z*20,p:rnd(0,6.28),w:rnd(.4,1),s:z>(n?.5:.72)&&Math.random()<.6?1:0,a:n?.72+z*.2:.55+z*.45,vx:0}};
function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;if(w===W&&h===H)return;const kx=W?w/W:1,ky=H?h/H:1;W=w;H=h;Q=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2.6e6/(W*H)));cv.width=Math.round(W*Q);cv.height=Math.round(H*Q);sc.width=cv.width;sc.height=cv.height;for(const o of B.concat(F)){o.x*=kx;o.y*=ky}fill();if(!run)draw()}
function fill(){const nb=Math.round(Math.max(5,Math.min(13,W*H/110000))*(tier<1?.6:1)),nf=noel?Math.round((phone.matches?46:Math.min(130,W*H/11000))*(tier<1?.5:1)):0;while(B.length<nb)B.push(newB());B.length=nb;B.sort((a,b)=>a.r-b.r);while(F.length<nf)F.push(newF(null,F.length%5<3));F.length=nf}
function draw(){cx.setTransform(Q,0,0,Q,0,0);cx.clearRect(0,0,W,H);
  if(FREE.length===NF)for(const b of B){const x=b.x+b.g*Math.cos(b.w*T+b.p),y=b.y+b.g*Math.sin(b.w*T+b.p),k=b.r/DR,u=(((b.th/6.28318)%1)+1)%1*NF,i=Math.floor(u)%NF,e=u-Math.floor(u),A=FREE[i],C=FREE[(i+1)%NF];
    cx.translate(x,y);cx.rotate(b.rot+.05*Math.sin(b.w*T*1.3));cx.scale(k,k);cx.translate(0,-DR*.28);
    cx.globalAlpha=b.a;cx.drawImage(STACK,-STACK.width/2,-DR*TILT-4);
    /* blend the two nearest images so the core moves smoothly, at constant opacity */
    const o=Math.min(.92,b.a*1.12);cx.globalAlpha=o*(1-e)/(1-o*e);cx.drawImage(A,-A.width/2,-A.height/2);cx.globalAlpha=o*e;cx.drawImage(C,-C.width/2,-C.height/2);
    cx.setTransform(Q,0,0,Q,0,0)}
  const front=noel&&can();if(sc.hidden===front)sc.hidden=!front;if(front){sx.imageSmoothingQuality="high";sx.setTransform(Q,0,0,Q,0,0);sx.clearRect(0,0,W,H)}
  for(const f of F){const n=front&&f.n,c=n?sx:cx,x=f.x+9*Math.sin(f.w*T+f.p),r=f.s?f.r*(n?2.3:2):f.r*(n?1.7:1),I=SF[(n?2:0)+(f.s?1:0)];c.globalAlpha=f.a;if(f.s){c.translate(x,f.y);c.rotate(f.w*T*.5+f.p);c.drawImage(I,-r,-r,2*r,2*r);c.setTransform(Q,0,0,Q,0,0)}else c.drawImage(I,x-r,f.y-r,2*r,2*r)}
  for(const p of P){const u=p.t/.45;cx.globalAlpha=(1-u)*.8;cx.strokeStyle=wheel(p.h);cx.lineWidth=2*(1-u)+.4;cx.beginPath();for(let i=0;i<9;i++){const a=i*.698+p.h*6,q=p.r*(.92+.35*u);cx.moveTo(p.x+Math.cos(a)*q,p.y+Math.sin(a)*q);cx.lineTo(p.x+Math.cos(a)*(q+p.r*.16*(1-u)),p.y+Math.sin(a)*(q+p.r*.16*(1-u)))}cx.stroke()}
  cx.globalAlpha=1}
function step(dt){T+=dt;const damp=Math.exp(-dt*1.5);
  for(let i=0;i<B.length;i++){const b=B[i],dx=b.x-mx,dy=b.y-my,d=Math.hypot(dx,dy),z=b.r+90;if(d<z&&d>1){const k=(1-d/z)*160*dt;b.vx+=dx/d*k;b.vy+=dy/d*k}
    b.th+=b.q*b.f*dt;for(let j=0;j<i;j++){const o=B[j];if(o.q===b.q&&Math.hypot(o.x-b.x,o.y-b.y)<(o.r+b.r)*1.7){const c=1.3*Math.sin(o.th-b.th)*dt;b.th+=c;o.th-=c}}
    b.x+=b.vx*dt;b.y+=(b.vy-b.v)*dt;b.vx*=damp;b.vy*=damp;if(b.y<-b.r-20){B[i]=newB(H)}if(b.x<-b.r-30)b.x=W+b.r;else if(b.x>W+b.r+30)b.x=-b.r}
  for(const f of F){if(f.n){const dx=f.x-mx,dy=f.y-my,d=Math.hypot(dx,dy);if(d<80&&d>1)f.vx+=dx/d*(1-d/80)*260*dt} /* near snow gives way to the mouse */
    f.y+=f.v*dt;f.x+=f.vx*dt;f.vx*=damp;if(f.y>H+8){f.y=-8;f.x=rnd(-20,W+20)}if(f.x<-30)f.x=W+20;else if(f.x>W+30)f.x=-20}
  for(const p of P)p.t+=dt;P=P.filter(p=>p.t<.45)}
let run=0,last=0,slow=0,seen=0;
function loop(t){if(!run)return;run=requestAnimationFrame(loop);const el=t-last;if(phone.matches&&el<30)return;last=t;
  if(el<400){seen++;if(el>(phone.matches?52:34))slow++;if(seen>=90){if(slow>45){if(tier===1){tier=.5;fill()}else if(tier===.5&&slow>75){tier=0;stop();draw();return}}seen=slow=0}}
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

/* ---------- pages: cross-fade, the new page comes in from the side of its tab, the oscillators drift the other way ---------- */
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
function setNoel(on){noel=on;LS.set("lafhub_noel",on?"1":"0");R.classList.toggle("noel",on);{const m=document.querySelector("meta[name=theme-color]");if(m)m.content=on?"#cbdbe9":"#e6effa"}sprites();B=[];F=[];fill();dress();garland();if(!run)draw();mark()}
function setMotion(on){motion=on;LS.set("lafhub_motion",on?"1":"0");tier=1;if(on)start();else{stop();draw();glow(1)}}
const sw=(id,l,on)=>`<button type="button" role="menuitemcheckbox" class="sw" data-fx="${id}" aria-checked="${on}">${l}<i aria-hidden="true"></i></button>`;
const menu=()=>(season?sw("noel","Christmas look",noel):"")+(calm.matches?"":sw("motion","Moving background",motion));
const foot=()=>season?` <button type="button" class="fxfoot" data-fx="noel">${noel?"Turn off the Christmas look":"Turn on the Christmas look"}</button>`:"";
document.addEventListener("click",e=>{const b=e.target.closest("[data-fx]");
  if(b){const k=b.dataset.fx;if(k==="noel")setNoel(!noel);else setMotion(!motion);if(b.classList.contains("fxfoot"))b.textContent=noel?"Turn off the Christmas look":"Turn on the Christmas look";else b.setAttribute("aria-checked",String(k==="noel"?noel:motion));return}
  /* a click on an oscillator in the empty background reverses its core: it then turns the other way */
  if(!run||e.target.closest("a,button,input,select,textarea,label,canvas,svg,dialog,.card,.panel,.tile,.feed,.log,.tl,.help,.empty,.lbox,p,h1,h2,h3,li"))return;
  for(let i=B.length-1;i>=0;i--){const q=B[i];if(Math.hypot(e.clientX-q.x,e.clientY-q.y)<q.r+6){P.push({x:q.x,y:q.y,r:q.r,t:0,h:Math.random()});q.q=-q.q;q.vy=-60;break}}});
addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){mx=e.clientX;my=e.clientY}},{passive:true});document.addEventListener("pointerleave",()=>{mx=my=-1e4});

const HAT='<svg class="hat" viewBox="0 0 62 44" aria-hidden="true"><path d="M8 34C12 15 27 3 42 6c7 1.500 11 8 13 17l-6-3c-1-4-3-6-6-6 5 7 7 13 7 20z" fill="#bf2f45"/><path d="M29 8c-6 7-9 16-9 26H8C12 18 19 10 29 8z" fill="#d94a5e" opacity=".55"/><rect x="3" y="31" width="51" height="11" rx="5.500" fill="#fff" stroke="#cfdae5" stroke-width="1"/><circle cx="55" cy="25" r="6" fill="#fff" stroke="#cfdae5" stroke-width="1"/></svg>';
function dress(){const h=document.querySelector("body>header");if(!h)return;if(!ga.isConnected)h.appendChild(ga);const a=h.querySelector(".brand");if(a&&!a.querySelector(".hat"))a.insertAdjacentHTML("beforeend",HAT);
  const w=h.querySelector(".wrap");if(w&&season&&!w.querySelector(".greet")){const s=document.createElement("p");s.className="greet";s.style.marginBlock=0;s.lang="fr";s.textContent=mo===11&&da<=26?"Joyeux Noël":`Bonne année ${mo===11?D.getFullYear()+1:D.getFullYear()}`;w.insertBefore(s,w.querySelector(".hbtns"))}}

function init(){document.body.prepend(cv);document.body.appendChild(sc);sprites();dress();size();garland();draw();mark();stvo(()=>{if(!run)draw()});start();
  const r0=window.render;if(typeof r0==="function")window.render=function(){const out=r0.apply(this,arguments);mark();return out};
  let rt=0;addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{size();if(ga.clientWidth!==GW)garland();mark()},120)});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mark);
  calm.addEventListener("change",()=>{if(calm.matches){stop();draw();glow(1)}else start()});
  from=typeof view==="function"?view():"overview"}
window.HubFX={go,menu,foot,mark,_:{get B(){return B},get FREE(){return FREE},get STACK(){return STACK},get s(){return {run:!!run,tier,B:B.length,F:F.length,noel,motion,W,H,Q,r:L.length?Math.hypot(L.reduce((a,l)=>a+Math.cos(l.th),0),L.reduce((a,l)=>a+Math.sin(l.th),0))/L.length:0}}}};
init();
})();
