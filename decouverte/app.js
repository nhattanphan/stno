/* Petits aimants, grands tourbillons. Engine of the exhibit: pages, languages, sound, camera, touch. The experiments are in stations.js, the words in texts.js.
   ?borne : unattended screen (back to the start after 90 s, no outside links). Keys for a presenter: arrows, 1 to 6, H home, T hide the words, F full screen. */
import {THREE,TAU,clamp,ease,wheel,css,studio,dispose,vortex,H0} from "./kit.js?v=17";
import {FR,EN} from "./texts.js?v=17";
import {ST} from "./stations.js?v=17";
const $=(s,e=document)=>e.querySelector(s),calm=matchMedia("(prefers-reduced-motion:reduce)"),Q=new URLSearchParams(location.search),BORNE=Q.has("borne");
/* a way back to the hub, only for someone who came from it or uses the home-screen app; visitors never see it */
const HUB=(()=>{if(BORNE)return null;let r=null;try{const u=new URL(document.referrer);if(u.origin===location.origin&&!u.pathname.includes("/decouverte"))r=u.pathname}catch(e){}return r||(navigator.standalone||matchMedia("(display-mode:standalone)").matches?"../":null)})();if(HUB)$("#bHub").href=HUB;
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
let T=FR;{const l=Q.get("lang")||(BORNE?"fr":LS.get("dec_lang"));if(l==="en")T=EN}
/* hue (degrees), lightness and strength of the colour of each station */
const HUE=[[258,.42,.15],[305,.42,.14],[158,.42,.085],[352,.44,.15],[212,.44,.088],[35,.49,.135],[238,.35,.085],[64,.46,.1]];
const HOME={hue:262};

/* ---------- drawing surface ---------- */
let cur=-1,step=0,ok=[],S=null;
const cv=$("#cv"),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:"high-performance"});
R.shadowMap.enabled=true;R.shadowMap.type=THREE.VSMShadowMap;R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1;R.setClearColor(0,0);
let ENV=studio(R);let W=0,H=0,land=true,qual=1;
const cam=new THREE.PerspectiveCamera(28,1,.1,80),C={at:new THREE.Vector3(),dir:new THREE.Vector3(0,.5,1).normalize(),rx:1,ry:1,ox:0,oy:0,snap:true},Ct={at:new THREE.Vector3(),dir:new THREE.Vector3(),rx:1,ry:1,ox:0,oy:0};
function size(){const f=window.FIT;W=innerWidth;H=f&&f.on?f.H:innerHeight;land=W>H;const pr=Math.min(devicePixelRatio||1,2,Math.sqrt(4.4e6/(W*H)))*qual;R.setPixelRatio(pr);R.setSize(W,H,false);X.land=land;C.snap=true;fit(true)}
/* where the picture sits: right of the words on a wide screen, above them on an upright one */
const area=()=>cur<0?(land?{w:.62,h:1.12,ox:.3,oy:0}:W<700?{w:1.15,h:.4,ox:.25,oy:.395}:{w:1.4,h:.46,ox:.2,oy:.345}):land?{w:.56,h:.8,ox:.205,oy:0}:{w:.95,h:.4,ox:0,oy:.225};
function camera(dt){const v=S&&S.view;if(!v)return;const a=area();Ct.at.set(...v.at);Ct.dir.set(...v.dir).normalize();Ct.rx=v.rx;Ct.ry=v.ry;Ct.ox=a.ox;Ct.oy=a.oy;const k=C.snap||calm.matches?1:1-Math.exp(-dt*4.2);C.snap=false;C.at.lerp(Ct.at,k);C.dir.lerp(Ct.dir,k).normalize();for(const q of ["rx","ry","ox","oy"])C[q]+=(Ct[q]-C[q])*k;
  const tn=Math.tan(cam.fov*Math.PI/360),d=Math.max(C.rx/(a.w*W/H),C.ry/a.h)/tn;cam.aspect=W/H;cam.position.copy(C.dir).multiplyScalar(d).add(C.at);cam.near=Math.max(.05,d*.05);cam.far=d*6+20;cam.lookAt(C.at);cam.setViewOffset(W,H,-C.ox*W,C.oy*H,W,H);cam.updateMatrixWorld()}

/* ---------- sound, silent until someone asks for it ---------- */
const snd={on:false,ctx:null,ready(){if(!this.ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;this.ctx=new A();this.out=this.ctx.createGain();this.out.gain.value=.5;this.out.connect(this.ctx.destination)}if(this.ctx.state==="suspended")this.ctx.resume();return true},
  set(v){this.on=v;if(v)this.ready();else this.tone(0);$("#bSnd").setAttribute("aria-pressed",String(v))},
  blip(f,d=.09,g=.25,type="triangle"){if(!this.on||!this.ready())return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),a=this.ctx.createGain();o.type=type;o.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.004);a.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(a).connect(this.out);o.start(t);o.stop(t+d+.02)},
  chime(){[523,659,784].forEach((f,i)=>setTimeout(()=>this.blip(f,.5,.16,"sine"),i*95))},
  tone(f,g=.2){if(!f||!this.on){if(this.o){const t=this.ctx.currentTime;this.g.gain.cancelScheduledValues(t);this.g.gain.setTargetAtTime(0,t,.05);const o=this.o,h=this.o2;setTimeout(()=>{try{o.stop();h.stop()}catch(e){}},400);this.o=null}return}
    if(!this.ready())return;const t=this.ctx.currentTime;if(!this.o){this.o=this.ctx.createOscillator();this.o2=this.ctx.createOscillator();this.g=this.ctx.createGain();const h=this.ctx.createGain();h.gain.value=.22;this.o.type="sine";this.o2.type="sine";this.g.gain.value=0;this.o.connect(this.g);this.o2.connect(h).connect(this.g);this.g.connect(this.out);this.o.start();this.o2.start()}
    this.o.frequency.setTargetAtTime(f,t,.03);this.o2.frequency.setTargetAtTime(2*f,t,.03);this.g.gain.setTargetAtTime(g,t,.04)}};

/* ---------- what a station can ask for ---------- */
const tags=new Map(),V=new THREE.Vector3(),ray=new THREE.Raycaster(),ndc=new THREE.Vector2();let pulseAt=null,touched=false;
const proj=v=>{V.copy(v).project(cam);return [(V.x+1)/2*W,(1-V.y)/2*H]};
const X={R,cam,snd,land:true,calm:()=>calm.matches,THREE,scene:null,get t(){return T.st[cur]},get T(){return T},get step(){return step},
  col(L,C1){const h=HUE[Math.max(0,cur)];return wheel((h[0]-H0)*Math.PI/180,L,C1==null?h[2]:C1)},
  ray(e){ndc.set(e.x/W*2-1,1-e.y/H*2);ray.setFromCamera(ndc,cam);return ray},
  hit(e,y){const r=X.ray(e).ray,k=(y-r.origin.y)/r.direction.y;return k>0?r.origin.clone().addScaledVector(r.direction,k):null},
  pick(e,list){const h=X.ray(e).intersectObjects(list,true)[0];if(!h)return null;let o=h.object;while(o&&!list.includes(o))o=o.parent;return o},
  tag(id,html,v,dy=0){let e=tags.get(id);if(html==null){if(e){e.remove();tags.delete(id)}return}if(!e){e=document.createElement("span");$("#tags").appendChild(e);tags.set(id,e)}if(e._h!==html||e._w0!==W){e._h=html;e._w0=W;e.innerHTML=html;e._w=e.offsetWidth/2+6}let [x,y]=proj(v);x=clamp(x,Math.min(e._w,W/2),Math.max(W-e._w,W/2));e.style.transform=`translate(${x.toFixed(1)}px,${(y+dy).toFixed(1)}px) translate(-50%,0)`},
  pulse(v){pulseAt=touched?null:v},
  slider(o){const d=document.createElement("label");d.className="sl";d.innerHTML=`<span class="v"></span><span class="a">${o.a||""}</span><span class="b">${o.b||""}</span><input type="range" min="${o.min}" max="${o.max}" step="${o.step||"any"}" aria-label="${o.label||""}">`;const i=$("input",d),v=$(".v",d);const show=()=>{i.style.setProperty("--p",(1.6+96.8*(i.value-o.min)/(o.max-o.min))+"%");if(o.fmt){const h=o.fmt(+i.value);if(v._h!==h){v._h=h;v.innerHTML=h}}};if(!o.fmt)v.remove();i.value=o.val;show();
    i.addEventListener("input",()=>{show();o.on(+i.value)});i.addEventListener("change",()=>o.end&&o.end(+i.value));$("#ctl").appendChild(d);return {el:d,get v(){return +i.value},set(x){if(document.activeElement===i&&i.matches(":active"))return;i.value=x;show()},show}},
  btn(l,fn,o={}){const b=document.createElement("button");b.type="button";b.className="big "+(o.cls||"");b.textContent=l;if(o.on!=null)b.setAttribute("aria-pressed",String(o.on));b.addEventListener(o.fast?"pointerdown":"click",fn);if(o.fast)b.addEventListener("keydown",e=>{if((e.key===" "||e.key==="Enter")&&!e.repeat){e.preventDefault();fn(e)}});$("#ctl").appendChild(b);return b},
  /* mark (0 to 1): the level to reach; the bar turns green above it */
  gauge(l,mark){const d=document.createElement("div");d.className="gauge";d.innerHTML=`<span>${l}</span><i><b></b>${mark?`<u style="left:${(mark*100).toFixed(1)}%"></u>`:""}</i><span></span>`;$("#ctl").appendChild(d);const b=$("b",d),t=d.lastChild;return (k,x="",full=false)=>{b.style.transform=`scaleX(${clamp(k,0,1).toFixed(3)})`;d.classList.toggle("full",!!full);if(t.textContent!==x)t.textContent=x}},
  /* several bars that share one scale, each with its colour */
  bars(L){const d=document.createElement("div");d.className="bars";d.innerHTML=L.map(([l,c])=>`<span>${l}</span><i><b style="background:${c}"></b></i>`).join("");$("#ctl").appendChild(d);const b=[...d.querySelectorAll("b")];return v=>v.forEach((k,i)=>{b[i].style.transform=`scaleX(${clamp(k,0,1).toFixed(3)})`})},
  scope(){const c=document.createElement("canvas");c.className="scope";$("#ctl").appendChild(c);const x=c.getContext("2d"),b=[];return (v,dt)=>{const w=c.clientWidth,h=c.clientHeight,q=Math.min(2,devicePixelRatio||1);if(!w)return;if(c.width!==Math.round(w*q)){c.width=Math.round(w*q);c.height=Math.round(h*q)}b.push([v,dt]);let s=0,n=b.length;for(let i=n-1;i>=0;i--){s+=b[i][1];if(s>7){b.splice(0,i);break}}x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,w,h);x.strokeStyle="rgba(255,255,255,.3)";x.lineWidth=2;x.beginPath();x.moveTo(0,h/2);x.lineTo(w,h/2);x.stroke();x.strokeStyle="#fff";x.lineWidth=3.5;x.lineJoin=x.lineCap="round";x.beginPath();let t=0;for(let i=b.length-1;i>=0;i--){const px=w-3-t/7*w,py=h/2-b[i][0]*(h/2-4);i===b.length-1?x.moveTo(px,py):x.lineTo(px,py);t+=b[i][1]}x.stroke()}},
  /* two signals drawn over each other, and below them their sum at the same scale */
  duo(l1,l2,cl){const d=document.createElement("div");d.className="duo";d.innerHTML=`<span>${l1}</span><canvas></canvas><span>${l2}<b></b></span>`;$("#ctl").appendChild(d);const c=$("canvas",d),x=c.getContext("2d"),B=[],nb=$("b",d);return (v,dt,txt)=>{if(nb.textContent!==txt)nb.textContent=txt;const w=c.clientWidth,h=c.clientHeight,q=Math.min(2,devicePixelRatio||1);if(!w)return;if(c.width!==Math.round(w*q)||c.height!==Math.round(h*q)){c.width=Math.round(w*q);c.height=Math.round(h*q)}B.push([v,dt]);let s=0;for(let i=B.length-1;i>=0;i--){s+=B[i][1];if(s>9){B.splice(0,i);break}}
    x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,w,h);x.lineJoin=x.lineCap="round";const g=8,u=(h-g)/6-1.3,Y=[u+2,u+2,h-2*u-2];x.strokeStyle="rgba(255,255,255,.28)";x.lineWidth=1.5;for(const y of [Y[0],Y[2]]){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}
    [[2,"#fff",4],[0,cl[0],3],[1,cl[1],3]].forEach(([n,k,lw])=>{x.strokeStyle=k;x.lineWidth=lw;x.beginPath();let t=0;for(let i=B.length-1;i>=0;i--){const px=w-3-t/9*w,py=Y[n]-B[i][0][n]*u;i===B.length-1?x.moveTo(px,py):x.lineTo(px,py);t+=B[i][1]}x.stroke()})}},
  row(){const c=$("#ctl"),d=document.createElement("div"),b=c.lastElementChild,a=b.previousElementSibling;d.className="row";d.append(a,b);c.appendChild(d)}, /* the last two controls side by side */
  html(h){const d=document.createElement("div");d.innerHTML=h;$("#ctl").appendChild(d.firstElementChild);return $("#ctl").lastElementChild},
  say(h){const p=$("#txt");if(p._h===h)return;p._h=h;p.innerHTML=h;if(!calm.matches)p.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:320,easing:"ease-out"})},
  refit(){fit()},
  done(){if(ok[step])return;ok[step]=true;snd.chime();X.say(X.t.s[step].d);bar();fit()}};
window.EXPO={X,get S(){return S},get cur(){return cur},get step(){return step},get ok(){return ok},go,C,R,get q(){return qual},ff(s){for(let i=0;i<s*60;i++)S.update(1/60,clock+=1/60)},draw(){C.snap=true;camera(.01);S.update(.001,clock);R.render(X.scene,cam)}}; /* ff: let the simulation run ahead, for tests */

/* ---------- pages ---------- */
let hot=-1;
const root=document.documentElement.style,tint=i=>{const h=i<0?[HOME.hue,.42,.14]:HUE[i];root.setProperty("--h",h[0]);root.setProperty("--L",h[1]);root.setProperty("--C",h[2])};
function homeScene(X){const v=vortex(1,{arrows:.135,rise:.2,seg:256,rings:130,th:.05});X.scene.add(v.g);const l=new THREE.DirectionalLight(0xffffff,1.9);l.position.set(-3,6,2);X.scene.add(l,new THREE.HemisphereLight(0xffffff,0xdfe4f2,.7));let a=2.2,r=.42,x=.3,y=.2;
  return {view:{at:[0,0,0],dir:[.1,1,.62],rx:1,ry:1},update(dt){if(hot>=0){const b=(HUE[hot][0]-H0-90)*Math.PI/180,tx=.6*Math.cos(b),ty=.6*Math.sin(b),k=1-Math.exp(-dt*5);x+=(tx-x)*k;y+=(ty-y)*k;a=Math.atan2(y,x)}else{a+=dt*.5;const k=1-Math.exp(-dt*3);x+=(r*Math.cos(a)-x)*k;y+=(r*Math.sin(a)-y)*k}v.set(x,y)}}}
function clear(){snd.tone(0);tags.forEach(e=>e.remove());tags.clear();pulseAt=null;$("#pulse").hidden=true;if(S&&S.off)S.off();if(X.scene){dispose(X.scene);X.scene.environment=null}S=null}
/* what has been done is kept until the visitor goes back to the entrance; going back from a first step opens the last step of the experiment before */
let OKS=[],atEnd=false;
function build(i){clear();cur=i;step=0;if(i<0)OKS=[];ok=i<0?[]:OKS[i]||(OKS[i]=[]);touched=false;X.scene=new THREE.Scene();X.scene.environment=ENV;tint(i);document.body.className=(i<0?"home":"lab")+(document.body.classList.contains("notext")?" notext":"");$("#home").hidden=i>=0;$("#st").hidden=i<0;$("#bHome").hidden=i<0;S=i<0?homeScene(X):ST[i](X);C.snap=true;words();fit(true);if(i>=0)setStep(atEnd?X.t.s.length-1:0);atEnd=false;$("#bHub").hidden=i>=0||!HUB;$("meta[name=theme-color]").content=getComputedStyle(document.body).backgroundColor;try{R.compile(X.scene,cam)}catch(e){}}
let moving=null,want=null;/* asked for while the page is still changing: done right after */
function go(i,from){if(moving){want=i;return}if(i===cur){atEnd=false;return}const w=$("#wipe"),h=i<0?null:HUE[i];w.style.background=h?`oklch(${h[1]} ${h[2]} ${h[0]})`:"#eceff6";const p=from||[W*.7,H*.5];if(calm.matches){build(i);return}
  moving=w.animate([{clipPath:`circle(0px at ${p[0]}px ${p[1]}px)`},{clipPath:`circle(${Math.hypot(W,H)}px at ${p[0]}px ${p[1]}px)`}],{duration:460,easing:"cubic-bezier(.5,0,.3,1)",fill:"forwards"});
  moving.onfinish=()=>{build(i);frame(performance.now(),true);const o=w.animate([{opacity:1},{opacity:0}],{duration:360,easing:"ease-out"});o.onfinish=()=>{moving.cancel();moving=null;if(want!=null){const n=want;want=null;go(n)}};o.oncancel=()=>{moving=null}}}
const nav=(i,from)=>{at0=from;const h=i<0?"":"#"+(i+1);if(location.hash===h||(!h&&!location.hash))go(i,from);else if(h)location.hash=h;else{history.pushState(null,"",location.pathname+location.search);go(-1,from)}};let at0=null;
addEventListener("hashchange",()=>{const n=parseInt(location.hash.slice(1),10);go(n>=1&&n<=ST.length?n-1:-1,at0);at0=null});addEventListener("popstate",()=>{if(!location.hash)go(-1)});
/* smaller letters when the words do not fit (small screens, long texts); they stay small until the next station */
let fz=0;function fit(reset){const h=document.documentElement,st=$("#st");if(reset){fz=0;h.style.fontSize=""}if(cur<0)return;for(let i=0;i<9&&(st.scrollHeight>st.clientHeight+2||$(".steps").scrollWidth>$(".steps").clientWidth+1||$(".act").scrollWidth>$(".act").clientWidth+1);i++){fz=(fz||parseFloat(getComputedStyle(h).fontSize))*.955;h.style.fontSize=fz+"px"}}
function setStep(k){step=k;touched=false;pulseAt=null;tags.forEach(e=>e.remove());tags.clear();S.step(k);ui();$("#txt")._h=null;X.say(ok[k]?X.t.s[k].d:X.t.s[k].t);bar();fit()}
function ui(){$("#ctl").textContent="";if(S.ui)S.ui(step)}
/* step buttons and "next" */
function bar(){const t=X.t,p=$(".steps");p.classList.toggle("four",t.s.length>3);p.innerHTML=t.s.map((s,i)=>`<button type="button" data-k="${i}" class="${ok[i]?"ok":""}"${i===step?' aria-current="step"':""}><i>${ok[i]?"✓":i+1}</i>${s.v}</button>`).join("");const n=$("#bNext"),last=step===t.s.length-1;n.textContent=!ok[step]?T.skip:!last?T.next:cur<ST.length-1?T.nextq:T.end;n.classList.toggle("go",!!ok[step]);$("#bPrev").setAttribute("aria-label",step>0?T.prev:cur>0?T.prevq:T.end)}
const compass=a=>`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="${css(a,.74,.15)}"/><g transform="rotate(${-a*180/Math.PI} 20 20)"><path d="M8 17.200h11v-6.200l14 9-14 9v-6.200H8z" fill="#fff"/></g></svg>`;
function words(){document.documentElement.lang=T.code;document.title=cur<0?T.title:`${X.t.q} · ${T.title}`;$("#bLang").textContent=T.other;$("#bLang").lang=T===FR?"en":"fr";$("#bSnd").setAttribute("aria-label",T.snd);$("#bFull").setAttribute("aria-label",T.full);$("#bClose").setAttribute("aria-label",T.close);$("#bHome span").textContent=T.home;$("#bHub span").textContent=T.back;$("#bMore").textContent=T.more;
  $("#home h1").textContent=T.title;$("#home .lead").textContent=T.lead;$("#home .by").textContent=T.by;$("#list").innerHTML=T.st.map((s,i)=>`<li><button type="button" data-i="${i}">${compass((HUE[i][0]-H0)*Math.PI/180)}<span>${s.q}</span></button></li>`).join("");
  if(cur>=0){$("#st h2").textContent=X.t.q;$("#ndl").parentNode.style.transform="";$("#bHome svg").style.transform=`rotate(${90-(HUE[cur][0]-H0)}deg)`;cv.setAttribute("aria-label",X.t.q)}}
function more(){const m=X.t.more;$("#moreB").innerHTML=`<h3>${m[0]}</h3>${m[1].map(p=>`<p>${p}</p>`).join("")}<h4>${T.model}</h4><p class="src">${m[2]}</p>${m[3].length?`<h4>${T.src}</h4><p class="src">${m[3].join("<br>")}</p>`:""}`;if(BORNE)$("#moreB").querySelectorAll("a").forEach(a=>a.replaceWith(a.textContent));$("#more").showModal();$("#more").scrollTop=0}
function lang(t){T=t;if(!BORNE)LS.set("dec_lang",T.code);words();if(cur>=0){ui();$("#txt")._h=null;X.say(ok[step]?X.t.s[step].d:X.t.s[step].t);bar();fit(true);tags.forEach(e=>e.remove());tags.clear()}}
const next=()=>{const last=step===X.t.s.length-1;if(!last)setStep(step+1);else nav(cur<ST.length-1?cur+1:-1)};
const prev=()=>{if(step>0)setStep(step-1);else{atEnd=cur>0;nav(cur-1,[60,H-60])}};

/* ---------- touch, mouse, keys ---------- */
let idle=performance.now();const wake=()=>{idle=performance.now()};
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.i!=null)nav(+b.dataset.i,[e.clientX||W*.7,e.clientY||H*.5]);else if(b.dataset.k!=null)setStep(+b.dataset.k);else if(b.id==="bHome")nav(-1,[60,40]);else if(b.id==="bLang")lang(T===FR?EN:FR);else if(b.id==="bSnd")snd.set(!snd.on);else if(b.id==="bFull"){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}else if(b.id==="bNext")next();else if(b.id==="bPrev")prev();else if(b.id==="bMore")more();else if(b.id==="bClose")$("#more").close()});
$("#more").addEventListener("click",e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
const L=$("#list");for(const ev of ["pointerover","focusin"])L.addEventListener(ev,e=>{const b=e.target.closest("button");if(b)hotRow(+b.dataset.i)});for(const ev of ["pointerleave","focusout"])L.addEventListener(ev,()=>hotRow(-1));
function hotRow(i){hot=i;L.querySelectorAll("button").forEach((b,k)=>b.classList.toggle("hot",k===i))}
const pts=new Map();let pinch=0;
cv.addEventListener("pointerdown",e=>{wake();pts.set(e.pointerId,[e.clientX,e.clientY]);try{cv.setPointerCapture(e.pointerId)}catch(x){}if(pts.size===2){const [a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);return}if(cur>=0&&S.down){if(S.down({x:e.clientX,y:e.clientY})!==false){touched=true;pulseAt=null}}});
cv.addEventListener("pointermove",e=>{if(pts.has(e.pointerId)){wake();pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(cur>=0&&S.zoom&&pinch)S.zoom(d/pinch);pinch=d;return}if(cur>=0&&S.move)S.move({x:e.clientX,y:e.clientY})}else if(cur>=0&&e.pointerType==="mouse"&&S.hover)cv.style.cursor=S.hover({x:e.clientX,y:e.clientY})?"grab":""});
for(const ev of ["pointerup","pointercancel"])cv.addEventListener(ev,e=>{pts.delete(e.pointerId);if(!pts.size&&cur>=0&&S.up)S.up()});
cv.addEventListener("wheel",e=>{if(cur>=0&&S.zoom){e.preventDefault();wake();S.zoom(Math.exp(-e.deltaY*.0016))}},{passive:false});
for(const ev of ["pointerdown","keydown","input"])addEventListener(ev,wake,{capture:true,passive:true});if(BORNE)addEventListener("contextmenu",e=>e.preventDefault());
addEventListener("keydown",e=>{if(e.metaKey||e.ctrlKey||e.altKey||$("#more").open)return;const inp=e.target.matches&&e.target.matches("input"),k=e.key;
  if(/^[1-9]$/.test(k)&&+k<=ST.length){nav(+k-1);return}if(k==="h"||k==="H"||(k==="Escape"&&cur>=0&&!document.fullscreenElement)){nav(-1);return}if(k==="f"||k==="F"){$("#bFull").click();return}if(k==="t"||k==="T"){document.body.classList.toggle("notext");return}if(cur<0)return;
  if(e.target===cv&&S.key&&/^Arrow| $/.test(k)){if(S.key(k)){e.preventDefault();touched=true;pulseAt=null;return}}if(!inp&&(k==="ArrowRight"||k==="PageDown")){e.preventDefault();next()}else if(!inp&&(k==="ArrowLeft"||k==="PageUp")){e.preventDefault();prev()}});

/* ---------- clock ---------- */
let last=0,clock=0,slow=0,seen=0;
function frame(t,one){if(!one)requestAnimationFrame(frame);if(document.hidden)return;const el=(t-last)/1e3,dt=clamp(el,.001,.05);last=t;clock+=dt;if(!S)return;
  if(!one&&el<.3){seen++;if(el>.03)slow++;if(seen===90){if(slow>60&&qual>.75){qual*=.88;size()}seen=slow=0}}
  camera(dt);S.update(dt,clock);const p=$("#pulse");if(ok[step])pulseAt=null;if(pulseAt){const [x,y]=proj(pulseAt);p.style.transform=`translate(${x}px,${y}px)`}if(p.hidden===!!pulseAt)p.hidden=!pulseAt;R.render(X.scene,cam);
  if(BORNE&&cur>=0&&t-idle>90e3){if($("#more").open)$("#more").close();snd.set(false);T=FR;nav(-1)}}
addEventListener("resize",size);addEventListener("fit",size);
/* the graphics card can restart under the page (screen switched off, remote desktop): lighting and pictures are made again, the visitor stays at the same step */
cv.addEventListener("webglcontextrestored",()=>{const k=step,o=ok,i=cur;ENV=studio(R);build(i);if(i>=0){ok=o;setStep(k)}});
if(!document.documentElement.requestFullscreen)$("#bFull").hidden=true;
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>fit(true));
size();{const n=parseInt(location.hash.slice(1),10);build(n>=1&&n<=ST.length?n-1:-1)}snd.set(false);requestAnimationFrame(frame);
if("serviceWorker" in navigator&&location.hostname==="stnolaf.cloud")addEventListener("load",()=>navigator.serviceWorker.register("../sw.js").then(()=>navigator.serviceWorker.ready).then(()=>caches.open("hub-page-1")).then(c=>c.addAll([location.origin+location.pathname,...performance.getEntriesByType("resource").map(e=>e.name).filter(u=>u.startsWith(location.origin+location.pathname))])).catch(()=>{})); /* the whole exhibit is kept, so it also starts without a connection */
