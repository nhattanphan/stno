/* LAF STNO Hub: snow that settles. The near flakes of fx.js land on a bank of snow along the lower edge of the window (on a phone: on top of the tab bar).
   The longer the hub stays open, the higher the bank; it survives a reload, not the end of the visit. A mouse or a finger that goes through it pushes the
   snow aside and throws some of it, then it builds up again. After a few minutes a snowman with the hub's oscillator as a hat comes out.
   The bank never takes a click: what lies under it still works. Its height is given to the page as --drift, so that the end of a page can be scrolled above it. */
(()=>{
const ST=4,TAU=Math.PI*2,phone=matchMedia("(max-width:600px)"),clamp=(x,a,b)=>x<a?a:x>b?b:x,rnd=(a,b)=>a+Math.random()*(b-a);
const cv=document.createElement("canvas");cv.id="drift";cv.setAttribute("aria-hidden","true");const cx=cv.getContext("2d");
let on=false,W=0,CH=0,Q=1,N=0,h=null,pend=null,cap=null,base=0,left=0,age=0,P=[],dirty=true,wait=0,saved=0,pub=-1,rt=0,men=[],px=null,py=0,pt=0;
const seed=(()=>{let s=null;try{s=sessionStorage.getItem("lafhub_snow")}catch(e){}try{s=JSON.parse(s)}catch(e){s=null}return s&&Array.isArray(s.h)?s:null})();
const S0=seed&&seed.s||Math.random()*1e3;
/* smooth hills that stay the same during a visit */
const hash=n=>{const s=Math.sin(n*127.1+S0*311.7)*43758.5453;return s-Math.floor(s)},noise=x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return hash(i)+(hash(i+1)-hash(i))*u};
const hill=x=>.42+.58*(.62*noise(x/290)+.27*noise(x/96+40)+.11*noise(x/34+90));
/* highest the bank can get: most of it in ten minutes, the rest over the hour */
const top=()=>(phone.matches?46:Math.min(104,innerHeight*.125))*(1+.35*clamp(age/2700,0,1));
const at=x=>{const u=clamp((x-left)/ST,0,N-1.001),i=Math.floor(u);return h[i]+(h[i+1]-h[i])*(u-i)};
function place(){const bar=document.querySelector(".tabbar"),host=phone.matches&&bar?bar:document.body;if(cv.parentNode!==host)host.appendChild(cv)}
function size(){place();const w=cv.clientWidth,q=Math.min(2,devicePixelRatio||1),c=Math.round(phone.matches?118:200);if(!w)return;if(w===W&&c===CH&&q===Q&&h){pos();return}const old=h,oN=N;W=w;CH=c;Q=q;cv.style.height=CH+"px";cv.width=Math.round(W*Q);cv.height=Math.round(CH*Q);N=Math.ceil(W/ST)+2;const n=new Float32Array(N),src=old||(seed?seed.h:null),m=old?oN:src?src.length:0;if(m>1)for(let i=0;i<N;i++){const u=i/(N-1)*(m-1),k=Math.min(m-2,Math.floor(u));n[i]=src[k]+(src[k+1]-src[k])*(u-k)}if(!old&&seed)age=seed.t||0;h=n;pend=new Float32Array(N);cap=new Float32Array(N);for(let i=0;i<N;i++)cap[i]=hill(i*ST);men=men.length?men:[{u:.86,z:1,from:150,k:0,a:0,va:0,y:0,vy:0,f:1},{u:.1,z:.68,from:480,k:0,a:0,va:0,y:0,vy:0,f:-1}];pos();dirty=true}
function pos(){const r=cv.getBoundingClientRect();base=r.bottom;left=r.left}
function setOn(v){if(v===on)return;on=v;cv.hidden=!v;if(v){size();if(h){draw();seen=Float32Array.from(h)}}else{P=[];publish(0)}}
const publish=v=>{if(v===pub)return;pub=v;document.documentElement.style.setProperty("--drift",v+"px")};
function save(){let s=[];const m=Math.min(140,N);for(let i=0;i<m;i++)s.push(+h[Math.round(i/(m-1)*(N-1))].toFixed(1));try{sessionStorage.setItem("lafhub_snow",JSON.stringify({s:S0,t:Math.round(age),h:s}))}catch(e){}}
/* a flake of radius r lands at x: its snow is spread a little and comes up softly */
function land(x,r){if(!on||!h)return;const c=(x-left)/ST,w=4+r*.7,a=r*(phone.matches?.2:.36);for(let i=Math.max(0,Math.floor(c-2*w));i<=Math.min(N-1,Math.ceil(c+2*w));i++){const d=(i-c)/w,room=clamp(1.15-h[i]/(cap[i]*top()+1),0,1);pend[i]+=a*Math.exp(-d*d)*room}}
/* the pointer goes through the bank from (x0,y0) to (x1,y1) */
function sweep(x0,y0,x1,y1,dt){const vx=clamp((x1-x0)/dt,-1500,1500),vy=clamp((y1-y0)/dt,-1500,1500),R=phone.matches?20:24,n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/8));let hit=false;
  for(let s=1;s<=n;s++){const x=x0+(x1-x0)*s/n,y=y0+(y1-y0)*s/n;if(y<base-at(x)-10||y>base+6)continue;let got=0;const c=(x-left)/ST;for(let i=Math.max(0,Math.floor(c-R/ST));i<=Math.min(N-1,Math.ceil(c+R/ST));i++){const d=(i-c)*ST/R,keep=Math.max(0,base-y-R*Math.sqrt(Math.max(0,1-d*d))+4),cut=Math.min(h[i]-keep,h[i])*.8;if(cut>0){h[i]-=cut;got+=cut}}
    if(got<.6)continue;hit=true;const dir=Math.sign(vx)||(Math.random()<.5?-1:1);/* half is pushed ahead, some flies, a little is lost */const a=c+dir*(R/ST+3);for(let i=Math.max(0,Math.floor(a-8));i<=Math.min(N-1,Math.ceil(a+8));i++){const d=(i-a)/4;pend[i]+=got*.5/7.1*Math.exp(-d*d)}
    let fly=got*.32;while(fly>.3&&P.length<150){const q=Math.min(fly,rnd(.8,3.2));fly-=q;P.push({x:x+rnd(-R,R)*.6,y:base-at(x)-rnd(0,8),vx:vx*rnd(.15,.5)+rnd(-60,60),vy:Math.min(0,vy)*rnd(.1,.4)-rnd(70,230),r:1.1+q*.75,q})}}
  for(const m of men){if(m.k<.5)continue;const X=left+m.u*W,Y=base-at(X),H=men0(m);if(x1>X-H*.42&&x1<X+H*.42&&y1>Y-H-6&&y1<base){if(m.y===0&&Math.abs(vx)+Math.abs(vy)>40){m.vy=-clamp(90+Math.abs(vy)*.12,90,190);m.va+=clamp(vx*.006,-5,5)}hit=true}}
  if(hit){dirty=true;wake()}}
const men0=m=>(phone.matches?38:58)*m.z*m.k;
function move(x,y){if(!on||!h)return;const t=performance.now();if(px!=null&&t-pt<140)sweep(px,py,x,y,Math.max(.008,(t-pt)/1e3));px=x;py=y;pt=t}
addEventListener("pointermove",e=>{if(e.pointerType!=="touch")move(e.clientX,e.clientY)},{passive:true});
/* a finger clears the snow only when it starts on it: scrolling the page leaves it alone */
let fing=false;addEventListener("touchstart",e=>{const t=e.touches[0];fing=on&&!!h&&t.clientY>base-at(t.clientX)-14&&t.clientY<base+4;px=t.clientX;py=t.clientY;pt=performance.now()},{passive:true});addEventListener("touchmove",e=>{if(fing){const t=e.touches[0];move(t.clientX,t.clientY)}},{passive:true});addEventListener("touchend",()=>{fing=false;px=null},{passive:true});
function step(dt,quiet){if(!on)return;if(!h){size();if(!h)return}age+=dt;const T=top(),g=1-Math.exp(-dt/260);let big=0;
  for(let i=0;i<N;i++){const lim=cap[i]*T;if(h[i]<lim)h[i]+=(lim-h[i])*g*.62;const p=pend[i]*(1-Math.exp(-dt*7));h[i]+=p;pend[i]-=p}
  /* snow slides where it is too steep, and rounds off */
  for(let k=0;k<2;k++)for(let i=1;i<N;i++){const d=h[i]-h[i-1],m=ST*1.05;if(Math.abs(d)>m){const e=(Math.abs(d)-m)*.42*Math.sign(d);h[i]-=e;h[i-1]+=e}}
  const s=1-Math.exp(-dt*1.1);let a=h[0];for(let i=1;i<N-1;i++){const b=h[i];h[i]+=((a+h[i+1])/2-b)*s;a=b}h[0]+=(h[1]-h[0])*s;h[N-1]+=(h[N-2]-h[N-1])*s;for(let i=0;i<N;i++){if(h[i]<0)h[i]=0;if(h[i]>CH-14)h[i]=CH-14;if(h[i]>big)big=h[i]}
  for(const p of P){p.vy+=760*dt;p.vx*=Math.exp(-dt*.9);p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<left||p.x>left+W){p.dead=true}else if(p.vy>0&&p.y>=base-at(p.x)){p.dead=true;const c=Math.round((p.x-left)/ST);for(let j=-2;j<=2;j++)if(c+j>=0&&c+j<N)pend[c+j]+=p.q*.18}}
  if(P.length){P=P.filter(p=>!p.dead);dirty=true}
  for(const m of men){const X=left+m.u*W,want=age>m.from&&at(X)>8?1:m.k>.01&&at(X)>4?1:0,k0=m.k;m.k+=(want-m.k)*(1-Math.exp(-dt*(want?1.6:5)));if(Math.abs(m.k-k0)>.0005)dirty=grow=true;if(m.y||m.vy){m.vy+=620*dt;m.y+=m.vy*dt;if(m.y>=0){m.y=0;if(m.vy>70)m.vy*=-.32;else m.vy=0}dirty=true}const i=clamp((X-left)/ST,3,N-4)|0,sl=clamp(Math.atan2(h[i-3]-h[i+3],6*ST),-.3,.3);m.va+=((sl-m.a)*70-m.va*5)*dt;m.a+=m.va*dt;if(Math.abs(m.va)>.02)dirty=true}
  rt-=dt;if(rt<0&&!quiet){rt=.25;pos()}
  saved+=dt;if(saved>4){saved=0;save();let mean=0;for(let i=0;i<N;i++)mean+=h[i];mean/=N;publish(Math.ceil((mean*.5+big*.5)/8)*8)}
  if(quiet)return;wait+=dt;if(dirty||wait>.2){draw();wait=0;dirty=false}}
/* calm weather: once a second, and a new drawing only when the bank has changed. Something moves (thrown snow, the snowman): drawn frame by frame until it is still again */
let raf=0,lt=0,grow=false,seen=null;
const lively=()=>P.length>0||grow||men.some(m=>m.y||m.vy||Math.abs(m.va)>.03);
function frame(t){raf=0;const dt=Math.min(.05,Math.max(.004,(t-lt)/1e3));lt=t;grow=false;step(dt);if(on&&lively())raf=requestAnimationFrame(frame);else if(h)seen=Float32Array.from(h)}
function wake(){if(!raf&&on){lt=performance.now();raf=requestAnimationFrame(frame)}}
function tick(s){if(!on||raf)return;grow=false;for(let i=0;i<s*20;i++)step(.05,true);if(!h)return;pos();if(lively()){wake();return}let d=seen&&seen.length===N?0:9;if(!d)for(let i=0;i<N;i++){const e=Math.abs(h[i]-seen[i]);if(e>d)d=e}if(d>.35){draw();seen=Float32Array.from(h);dirty=false}}
function line(off,k){cx.beginPath();cx.moveTo(-6,CH+4);cx.lineTo(-6,CH-h[0]*k+off);for(let i=0;i<N-1;i++){const x=i*ST,y=CH-h[i]*k+off,X=(i+1)*ST,Y=CH-h[i+1]*k+off;cx.quadraticCurveTo(x,y,(x+X)/2,(y+Y)/2)}cx.lineTo(W+8,CH-h[N-1]*k+off);cx.lineTo(W+8,CH+4);cx.closePath()}
function draw(){cx.setTransform(Q,0,0,Q,0,0);cx.clearRect(0,0,W,CH);let big=0;for(let i=0;i<N;i++)if(h[i]>big)big=h[i];if(big<.4&&!P.length)return;
  for(const m of men)if(m.k>.02)man(m);
  cx.save();cx.shadowColor="rgba(52,84,128,.26)";cx.shadowBlur=9*Q;cx.shadowOffsetY=-1.5*Q;line(0,1);cx.fillStyle="#fff";cx.fill();cx.restore();
  /* flat tones that follow the hills */
  line(0,1);cx.save();cx.clip();cx.fillStyle="#fdfeff";cx.fillRect(0,0,W,CH);line(7,.94);cx.fillStyle="#f1f6fc";cx.fill();line(16,.78);cx.fillStyle="#e4edf7";cx.fill();line(26,.56);cx.fillStyle="#d7e4f2";cx.fill();
  cx.fillStyle="rgba(140,170,208,.34)";for(let i=0;i<W/13;i++){const x=hash(i+500)*W,d=6+hash(i+900)*big,y=CH-h[Math.min(N-1,Math.round(x/ST))]+d;if(y<CH){cx.beginPath();cx.arc(x,y,.7+hash(i+1300)*.7,0,TAU);cx.fill()}}cx.restore();
  line(.4,1);cx.strokeStyle="rgba(128,160,200,.5)";cx.lineWidth=1;cx.stroke();
  for(const p of P){const x=p.x-left,y=CH-(base-p.y);cx.beginPath();cx.arc(x,y,p.r,0,TAU);cx.fillStyle="#b9cde4";cx.fill();cx.beginPath();cx.arc(x-p.r*.16,y-p.r*.22,p.r*.8,0,TAU);cx.fillStyle="#fff";cx.fill()}}
/* a snowman of our own: the hat is a small oscillator, a stack of layers with the colour wheel of the hub around the free layer */
function man(m){const X=m.u*W,H=men0(m),i=Math.min(N-1,Math.round(X/ST));cx.save();cx.translate(X,CH-h[i]+H*.07+m.y+(1-m.k)*H*.5);cx.rotate(m.a);cx.scale(H/60*m.f,H/60);cx.lineJoin=cx.lineCap="round";
  const ball=(y,r)=>{const g=cx.createRadialGradient(-r*.35*m.f,y-r*.4,r*.1,0,y,r*1.05);g.addColorStop(0,"#fff");g.addColorStop(.62,"#f3f8fd");g.addColorStop(1,"#ccdcee");cx.beginPath();cx.arc(0,y,r,0,TAU);cx.fillStyle=g;cx.fill();cx.strokeStyle="rgba(120,152,194,.55)";cx.lineWidth=1;cx.stroke()};
  cx.strokeStyle="#6b4a37";cx.lineWidth=1.9;for(const s of [-1,1]){cx.beginPath();cx.moveTo(s*11,-22);cx.lineTo(s*23,-29-s*3);cx.moveTo(s*19,-27-s*2);cx.lineTo(s*21,-33-s*2);cx.stroke()}
  ball(-13,16);ball(-35,11.5);cx.fillStyle="#2a3140";for(const y of [-20,-13]){cx.beginPath();cx.arc(1.5,y,1.4,0,TAU);cx.fill()}
  cx.fillStyle="#bf2f45";cx.beginPath();cx.roundRect(-10,-28.5,20,5,2.5);cx.fill();cx.beginPath();cx.roundRect(4,-27,5,12,2);cx.fill();
  cx.fillStyle="#2a3140";for(const s of [-3.4,4.6]){cx.beginPath();cx.arc(s,-38,1.45,0,TAU);cx.fill()}cx.fillStyle="#e98a4d";cx.beginPath();cx.moveTo(.6,-36);cx.lineTo(10.5,-33.6);cx.lineTo(.8,-32.6);cx.closePath();cx.fill();
  const L=(y,w,k,c)=>{cx.fillStyle=c;cx.beginPath();cx.roundRect(-w/2,y,w,k,1.2);cx.fill()};L(-46,21,2.8,"#5b708f");L(-51,14,5,"#8ea4c0");const g=cx.createLinearGradient(-7,0,7,0);["#ef8a6c","#f2c66d","#7ccbb0","#1e92ff","#7a5cc4"].forEach((c,k)=>g.addColorStop(k/4,c));L(-56,14,5,g);L(-57.2,14,1.6,"#f4f8fc");cx.restore()}
let rz=0;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{if(on)size()},140)});addEventListener("pagehide",()=>{if(on&&h)save()});phone.addEventListener("change",()=>{if(on)size()});
window.HubDrift={setOn,step,tick,land,at:x=>on&&h?at(x):0,get base(){return on&&h?base:Infinity},_:{get h(){return h},get age(){return age},set age(v){age=v},get men(){return men},get P(){return P},get base(){return base},draw}};
})();
