/* 3D bars of a die page: one bar per device at its place on the die, with a value axis (Tan, 2026-12-29).
   The axis stands at the left edge of the plate and changes edge when the view turns; its strip is the colour scale.
   Grid lines run over the two far walls at the ticks, the dashed line is the median. A chosen or pointed device
   draws its own line to the axis. Loaded by mountDist() in index.html, which passes three.js and the values. */
const NICE=[1,2,5],INK="#17283d",MUT="#4c5a6e",NAVY="#1c4166",MED="#c2185b";
const calm=matchMedia("(prefers-reduced-motion:reduce)");
const STOPS=[[0,[29,42,107]],[.5,[63,165,143]],[1,[233,196,64]]];
export const colAt=t=>{t=Math.max(0,Math.min(1,t));let k=0;while(k<STOPS.length-2&&t>STOPS[k+1][0])k++;const [a,A]=STOPS[k],[b,B]=STOPS[k+1],u=(t-a)/(b-a);return A.map((x,i)=>Math.round(x+(B[i]-x)*u))};
/* round axis for the values vs: lo, hi, ticks, minor lines and the position 0..1 of a value */
export function axis(vs,lg){vs=[...vs].sort((a,b)=>a-b);const n=vs.length,max=vs[n-1],min=vs[0];
  if(lg){const all=[];for(let k=Math.floor(Math.log10(min))-1;k<=Math.ceil(Math.log10(max));k++)for(const m of NICE)all.push(+(m*10**k).toPrecision(3));
    const lo=all.filter(x=>x<=min*.85).pop(),hi=all.find(x=>x>=max*.999),r=all.filter(x=>x>=lo&&x<=hi),dec=r.filter(x=>/^10*$|^0\.0*1$/.test(String(x)));const few=r.length>8&&dec.length>1;
    const L=Math.log10(lo),H=Math.log10(hi);return {lo,hi,lg:1,ticks:few?dec:r,minor:few?r.filter(x=>!dec.includes(x)):[],pos:v=>(Math.log10(v)-L)/(H-L)}}
  const p95=vs[Math.floor(.95*(n-1))],lo0=Math.min(0,min);let top=n>=12&&max>p95*1.6&&p95>0?p95*1.25:Math.max(max,0);if(top<=lo0)top=lo0+1;
  const raw=(top-lo0)/5,mag=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(k=>k*mag).find(x=>x>=raw*.999),lo=Math.floor(lo0/st+1e-9)*st,hi=Math.ceil(top/st-1e-6)*st,ticks=[];
  for(let i=0;lo+i*st<=hi+st*1e-6;i++)ticks.push(+(lo+i*st).toPrecision(8));return {lo,hi,st,ticks,minor:[],pos:v=>(v-lo)/(hi-lo)}}
/* tick text and unit: long resistances in kΩ or MΩ */
export function scale(ax,unit){let div=1,u=unit;if(unit==="Ω"){if(ax.hi>=1e7){div=1e6;u="MΩ"}else if(ax.hi>=2e4){div=1e3;u="kΩ"}}
  let dec=0;if(!ax.lg)while(dec<4&&ax.ticks.some(t=>Math.abs(+(t/div).toFixed(dec)-t/div)>ax.st/div*1e-6))dec++;
  const f=v=>{v/=div;const s=ax.lg||!ax.ticks.includes(v*div)?String(+v.toPrecision(3)):v.toFixed(dec);return s.replace("-","−").replace(/^(−?\d+)(\d{3})$/,"$1\u202f$2")};return {u,f}}

/* o: THREE, sid, q, vals {device: value}, lg, title, unit, show(v), open Set, openText, cells [{n,x,z,w}], dp, W, D (plate), lay (drawn to scale), top (free strip), seps [x], cols [[text,x]], rows [[text,z]], colTitle, pick(n), chosen(), view (kept between redraws) */
export function mount(host,o){const {THREE}=o,W=o.W,D=o.D,vs=Object.values(o.vals).sort((a,b)=>a-b);if(!vs.length)return;
  const ax=axis(vs,o.lg),{u,f}=scale(ax,o.unit),med=vs.length%2?vs[(vs.length-1)/2]:(vs[vs.length/2-1]+vs[vs.length/2])/2,capd=vs[vs.length-1]>ax.hi;
  const small=host.clientWidth<500,H0=Math.max(W,D)*(o.lay?small?.52:.36:small?.6:.46),Y=v=>Math.max(0,Math.min(1,ax.pos(v)))*H0,title=`${o.title} (${u})${o.lg?", log scale":""}`;
  const ren=new THREE.WebGLRenderer({antialias:true,alpha:true}),dpr=Math.min(2,devicePixelRatio||1);ren.setPixelRatio(dpr);const cv=ren.domElement;cv.className="d3cv";
  cv.setAttribute("role","img");cv.setAttribute("aria-label",`3D bars, ${o.title}, ${vs.length} devices, axis from ${f(ax.lo)} to ${f(ax.hi)} ${u}, median ${f(med)} ${u}`);
  host.querySelector(".stkload").remove();const ov=document.createElement("canvas");ov.className="d3ov";ov.setAttribute("aria-hidden","true");host.prepend(cv,ov);const c2=ov.getContext("2d");
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,.1,4000);scene.add(new THREE.AmbientLight(0xffffff,2.35));const dl=new THREE.DirectionalLight(0xffffff,1.75);dl.position.set(5,14,9);scene.add(dl);
  const trash=[],keep=x=>(trash.push(x),x),box=(w,h,d)=>keep(new THREE.BoxGeometry(w,h,d)),std=(c,p)=>keep(new THREE.MeshStandardMaterial({color:c,roughness:.75,...p})),add=(g,m,x=0,y=0,z=0,to=scene)=>{const e=new THREE.Mesh(g,m);e.position.set(x,y,z);to.add(e);return e};

  /* plate, free strip, lines between the columns */
  add(box(W,.12,D),std(0xf1f3f7),0,-.07);if(o.top)add(box(W-.3,.02,o.top-.3),std(0xdfe3eb),0,0,-D/2+o.top/2);
  const len=D-(o.top||0),sg=box(.035,.03,len),sm=keep(new THREE.MeshBasicMaterial({color:0x7d88a0}));(o.seps||[]).forEach(x=>add(sg,sm,x,.01,D/2-len/2));
  /* the two far walls with the grid */
  const wm=keep(new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false})),lm=(c,op=1)=>keep(new THREE.LineBasicMaterial({color:c,transparent:true,opacity:op}));
  const G=lm(0xb4bdcc),Gm=lm(0xb4bdcc,.45),B=lm(0x7d88a0),Md=keep(new THREE.LineDashedMaterial({color:0xc2185b,dashSize:.28,gapSize:.2})),Pt=lm(0x1c4166);
  const wall=L=>{const g=new THREE.Group();const p=add(keep(new THREE.PlaneGeometry(L,H0)),wm,0,H0/2,0,g);p.renderOrder=-2;
    const lines=(ys,m)=>{if(!ys.length)return;const l=new THREE.LineSegments(keep(new THREE.BufferGeometry().setFromPoints(ys.flatMap(y=>[new THREE.Vector3(-L/2,y,.01),new THREE.Vector3(L/2,y,.01)]))),m);l.computeLineDistances();g.add(l);return l};
    lines(ax.minor.map(Y),Gm);lines(ax.ticks.map(Y),G);g.add(new THREE.LineSegments(keep(new THREE.BufferGeometry().setFromPoints([[-L/2,0],[-L/2,H0],[L/2,0],[L/2,H0]].map(([x,y])=>new THREE.Vector3(x,y,.01)))),B));
    if(ax.lo<0)lines([Y(0)],B);if(vs.length>2)lines([Y(med)],Md);g.point=lines([0],Pt);g.point.visible=false;scene.add(g);return g};
  const wz=wall(W),wx=wall(D);wx.rotation.y=Math.PI/2;

  /* bars; devices without a value are flat tiles */
  const tg=box(1,.04,1),tm=std(0xc9ced8),om=std(0x2b2f38),bars=[],byN={},cap=[];
  for(const c of o.cells){const v=o.vals[c.n];if(v==null){const op=o.open.has(c.n),t=add(tg,op?om:tm,c.x,.02,c.z);t.scale.set(c.w,op?3:1,o.dp);if(op){t.userData={n:c.n,txt:o.openText};bars.push(t)}continue}
    const h=Math.max(.05,Y(v)),g=box(c.w,h,o.dp);g.translate(0,h/2,0);const b=add(g,std(0xffffff,{roughness:.55,color:new THREE.Color(`rgb(${colAt(ax.pos(v))})`)}),c.x,0,c.z);b.userData={n:c.n,v,h,x:c.x,z:c.z};byN[c.n]=b;bars.push(b);
    if(v>ax.hi){const k=keep(new THREE.ConeGeometry(Math.max(.2,c.w*.5),.45,4));k.rotateY(Math.PI/4);const e=add(k,std(0xc2185b),c.x,h+.27,c.z);e.userData=b.userData;bars.push(e);cap.push(b.userData)}}
  /* outline of the chosen device, seen through the others */
  const om2=lm(0x1c4166);om2.depthTest=false;const ol=new THREE.LineSegments(keep(new THREE.EdgesGeometry(box(1,1,1))),om2);ol.renderOrder=5;ol.visible=false;scene.add(ol);
  const TOP=H0+(cap.length?.5:0);

  /* camera: turned by th and ph around the plate, distance and shift chosen so that plate, axis and labels fill the frame */
  const V3=(x,y,z)=>new THREE.Vector3(x,y,z),mid=V3(0,H0*.4,0),corner=[];for(const x of [-W/2,W/2])for(const z of [-D/2,D/2])for(const y of [0,TOP])corner.push(V3(x,y,z));
  const kept=o.view.v&&o.view.v.sid===o.sid?o.view.v:null,HOME={th:small?.3:.42,ph:o.lay?.98:1.05,zm:1,fv:26,px:0,pz:0},TOPV={th:0,ph:.0001,zm:1,fv:2,px:0,pz:0};
  let ease=false,v=kept?{...kept.p}:{...HOME},w=0,h=0,dist=1,dirty=true,raf=0,anim=null,pad={l:60,r:30,t:46,b:46},fk="";
  c2.font=`600 12px ${o.font}`;const tw=Math.max(...ax.ticks.map(t=>c2.measureText(f(t)).width));
  const aim=(d,sx=0,sy=0)=>{const t=V3(mid.x+v.px,mid.y,mid.z+v.pz);cam.fov=v.fv;cam.near=d*.02;cam.far=d*4+100;cam.position.set(t.x+d*Math.sin(v.ph)*Math.sin(v.th),t.y+d*Math.cos(v.ph),t.z+d*Math.sin(v.ph)*Math.cos(v.th));cam.up.set(0,1,0);cam.lookAt(t);if(w){cam.aspect=w/h;cam.setViewOffset(w,h,sx,sy,w,h)}cam.updateMatrixWorld()};
  const q=V3(0,0,0),pt=(x,y,z)=>{q.set(x,y,z).project(cam);return [(q.x+1)/2*w,(1-q.y)/2*h]};
  let sx=0,sy=0;
  const fit=()=>{const k=[v.th,v.ph,v.fv,w,h].map(x=>x.toFixed(4)).join();if(k===fk)return;fk=k;const p=[v.px,v.pz];v.px=v.pz=0;let a=1,b=20000,bb;const span=()=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const c of corner){const [x,y]=pt(c.x,c.y,c.z);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return [x0,x1,y0,y1]};
    const iw=w-pad.l-pad.r,ih=h-pad.t-pad.b;a=Math.hypot(W,D,H0)*.6;for(let i=0;i<30;i++){const m=Math.sqrt(a*b);aim(m);bb=span();if(bb[1]-bb[0]<=iw&&bb[3]-bb[2]<=ih)b=m;else a=m}
    dist=b;aim(b);bb=span();sx=(bb[0]+bb[1])/2-(pad.l+iw/2);sy=(bb[2]+bb[3])/2-(pad.t+ih/2);[v.px,v.pz]=p};
  const size=()=>{const W1=host.clientWidth;if(W1===w||!W1)return;w=W1;h=Math.round(w<500?Math.min(430,Math.max(350,w*1.12)):Math.min(680,Math.max(430,w*.7)));ren.setSize(w,h,false);cv.style.height=h+"px";ov.width=Math.round(w*dpr);ov.height=Math.round(h*dpr);pad={l:Math.round(tw)+(w<500?22:34),r:w<500?20:40,t:w<500?52:44,b:w<500?40:42};touch()};

  /* ticks that get a number when the axis is L pixels long: all, else every 2nd, 4th... or only the powers of ten */
  const few=L=>{const room=k=>L/Math.max(1,k-1)>=14;let k=ax.ticks;if(room(k.length))return k;if(ax.lg){k=k.filter(t=>/^0*1$/.test(String(t).replace(/0+$/,"").replace(".","")));return k.length&&room(k.length)?k:[ax.lo,ax.hi]}
    for(const n of [2,4,5]){k=ax.ticks.filter(t=>Math.round(t/ax.st)%n===0);if(room(k.length))return k}return [ax.lo]};
  /* text over the picture: axis, ticks, labels. A label that would cover another one is left out */
  const text=(t,x,y,{al="center",c=MUT,wt=600,sz=12,used,force}={})=>{c2.font=`${wt} ${sz}px ${o.font}`;const m=c2.measureText(t).width;x=al==="left"?Math.min(x,w-m-6):al==="right"?Math.max(x,m+4):Math.max(m/2+4,Math.min(w-m/2-4,x));const l=al==="left"?x:al==="right"?x-m:x-m/2,r=[l-2,y-sz*.55,l+m+2,y+sz*.55];
    if(used){if(!force&&used.some(k=>r[0]<k[2]&&r[2]>k[0]&&r[1]<k[3]&&r[3]>k[1]))return false;used.push(r)}c2.textAlign=al;c2.textBaseline="middle";c2.lineWidth=3.5;c2.lineJoin="round";c2.strokeStyle="rgba(248,249,252,.92)";c2.strokeText(t,x,y+.5);c2.fillStyle=c;c2.fillText(t,x,y+.5);return r};
  const draw=()=>{const fx=Math.sin(v.th)>=0?1:-1,fz=Math.cos(v.th)>=0?1:-1;wz.position.z=-fz*D/2;wz.scale.z=fz;wx.position.x=-fx*W/2;wx.scale.z=fx;const flat=v.ph<.12;wz.visible=wx.visible=!flat;
    const hot=(hov&&hov.userData.v!=null&&hov.userData)||(byN[sel]&&byN[sel].userData)||null;for(const g of [wz,wx]){g.point.visible=!!hot;if(hot)g.point.position.y=hot.h}const ch=byN[sel];ol.visible=!!ch;if(ch){const d=ch.userData,c=ch.geometry.parameters;ol.scale.set(c.width+.05,d.h+.03,c.depth+.05);ol.position.set(d.x,d.h/2,d.z)}ren.render(scene,cam);
    c2.setTransform(dpr,0,0,dpr,0,0);c2.clearRect(0,0,w,h);const used=[];
    /* value axis at the outer edge that is further left */
    const e=[[-fx*W/2,fz*D/2],[fx*W/2,-fz*D/2]].map(([x,z])=>({x,z,p:pt(x,0,z)})).sort((a,b)=>a.p[0]-b.p[0])[0],P=y=>pt(e.x,y,e.z);
    if(!flat){const p0=P(0),p1=P(H0),L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);if(L>24){const N=40;c2.lineWidth=6;c2.lineCap="butt";for(let i=0;i<N;i++){const a=P(H0*i/N),b=P(H0*Math.min(1,(i+1.15)/N));c2.strokeStyle=`rgb(${colAt((i+.5)/N)})`;c2.beginPath();c2.moveTo(a[0]-4,a[1]);c2.lineTo(b[0]-4,b[1]);c2.stroke()}
        let tag=null;if(hot){const p=P(hot.h),t=(hot.v>ax.hi?"> ":"")+(hot.v>ax.hi?f(ax.hi):o.tag(hot.v));c2.font=`700 12px ${o.font}`;const m=c2.measureText(t).width;tag=[p[0]-13-m-12,p[1]-10,p[0]-13,p[1]+10];if(tag[0]<2){tag[2]+=2-tag[0];tag[0]=2}used.push(tag);tag.t=t;tag.p=p}
        c2.lineWidth=1.2;const named=few(L);for(const t of ax.ticks){const p=P(Y(t));c2.strokeStyle=MUT;c2.beginPath();c2.moveTo(p[0]-7,p[1]);c2.lineTo(p[0]-12,p[1]);c2.stroke();if(named.includes(t))text(f(t),p[0]-15,p[1],{al:"right",c:INK,used})}
        if(tag){c2.fillStyle=NAVY;c2.beginPath();c2.roundRect(tag[0],tag[1],tag[2]-tag[0],20,5);c2.fill();c2.beginPath();c2.moveTo(tag[2]-1,tag[1]+5);c2.lineTo(tag.p[0]-6,tag.p[1]);c2.lineTo(tag[2]-1,tag[3]-5);c2.fill();c2.fillStyle="#fff";c2.textAlign="center";c2.textBaseline="middle";c2.font=`700 12px ${o.font}`;c2.fillText(tag.t,(tag[0]+tag[2])/2,tag.p[1]+.5)}
        text(title,Math.max(8,p1[0]-15-tw),p1[1]-23,{al:"left",c:NAVY,wt:700,sz:13,used,force:1})}}
    else{/* from above: the colour scale lies along the bottom */const y=h-15,a=text(title,10,y,{al:"left",c:NAVY,wt:700,used,force:1}),b=text(f(ax.lo),a[2]+8,y,{al:"left",c:INK,used,force:1}),L=Math.min(110,w-b[2]-70);for(let i=0;i<L;i++){c2.fillStyle=`rgb(${colAt(i/L)})`;c2.fillRect(b[2]+5+i,y-4,1.6,8)}text(f(ax.hi),b[2]+L+13,y,{al:"left",c:INK,used,force:1})}
    /* columns along the near edge, rows along the near side */
    const out=(a,b,d)=>{const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);return l<2?[0,d]:[x/l*d,y/l*d]};
    const side=(L,at,ttl)=>{const a=at(L[0][1],0),b=at(L[L.length-1][1],0);if(Math.hypot(a[0]-b[0],a[1]-b[1])<40)return;const o1=out(at(0,0),at(0,1),1),up=o1[1]<-.2?[0,1]:o1;L.forEach(([t,k])=>{const p=at(k,0);text(t,p[0]+up[0]*15,p[1]+up[1]*13,{used})});if(ttl){const p=at(0,0);text(ttl,p[0]+up[0]*40,p[1]+up[1]*33,{c:NAVY,wt:700,used})}};
    side(o.cols,(k,d)=>pt(k,0,fz*(D/2+d)),o.colTitle);side(o.rows,(k,d)=>pt(fx*(W/2+d),0,k));
    if(!flat){for(const d of cap){const p=pt(d.x,d.h+.55,d.z);text(o.show(d.v),p[0],p[1]-9,{c:MED,wt:700,sz:11.5,used})}
      if(vs.length>2){const p=pt(fx*W/2,Y(med),-fz*D/2);text(`median ${o.tag(med)}`,p[0]-6,p[1]-9,{al:"right",c:MED,wt:700,sz:11.5,used})}
      if(hot&&hot!==(hov&&hov.userData)){const p=pt(hot.x,hot.h,hot.z);text(hot.n,p[0],p[1]-11,{c:NAVY,wt:700,used,force:1})}}};

  /* pointing, turning, zooming */
  const ray=new THREE.Raycaster(),mv=new THREE.Vector2(),tip=host.querySelector(".d3tip"),pts=new Map();let hov=null,sel=null,drag=null,moved=0,pd=0,pc=null;
  const save=()=>{o.view.v={sid:o.sid,p:{...v,fv:ease?26:v.fv}}},go=(to,ms=420)=>{const a={...v};to={...to};to.th=a.th+Math.atan2(Math.sin(to.th-a.th),Math.cos(to.th-a.th));if(calm.matches){v=to;touch();save();return}const t0=performance.now();anim=t=>{const k=Math.min(1,(t-t0)/ms),s=k<.5?4*k*k*k:1-(-2*k+2)**3/2;for(const i in v)v[i]=a[i]+(to[i]-a[i])*s;if(k===1){anim=null;save()}touch()};touch()};
  const free=()=>{anim=null;ease=v.fv<26;if(v.ph<.15)v.ph=.15;mark()};
  const pan=(dx,dy)=>{const s=2*dist*v.zm*Math.tan(v.fv*Math.PI/360)/h,c=Math.cos(v.th),n=Math.sin(v.th);v.px=Math.max(-W/2,Math.min(W/2,v.px-(dx*c+dy*n)*s));v.pz=Math.max(-D/2,Math.min(D/2,v.pz-(-dx*n+dy*c)*s));touch()};
  const at=e=>{const r=cv.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mv,cam);const k=ray.intersectObjects(bars)[0];return k?k.object:null};
  const setHov=(b,e)=>{if(b!==hov){touch();if(hov)hov.material.emissive.setHex(0);if(b)b.material.emissive.setHex(0x2a2a2a);hov=b}if(b){const r=host.getBoundingClientRect(),d=b.userData;tip.hidden=false;tip.textContent=`${d.n}: ${d.txt||o.show(d.v)}`;tip.style.left=Math.max(4,Math.min(r.width-tip.offsetWidth-6,e.clientX-r.left+14))+"px";tip.style.top=(e.clientY-r.top+14)+"px";cv.style.cursor="pointer"}else{tip.hidden=true;cv.style.cursor="grab"}};
  cv.addEventListener("pointerdown",e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const [a,b]=[...pts.values()];pd=Math.hypot(a[0]-b[0],a[1]-b[1])}drag=[e.clientX,e.clientY,v.th,v.ph];moved=0;cv.setPointerCapture(e.pointerId)});
  cv.addEventListener("pointermove",e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];anim=null;if(pd)v.zm=Math.max(.15,Math.min(2.5,v.zm*pd/d));if(pc)pan(m[0]-pc[0],m[1]-pc[1]);pd=d;pc=m;moved=9;touch();mark();return}
    if(!drag){if(e.pointerType!=="touch")setHov(at(e),e);return}
    const dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(e.buttons&2||e.shiftKey){anim=null;pan(dx,dy);drag=[e.clientX,e.clientY,v.th,v.ph];moved=9;setHov(null);mark();return}
    moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));if(moved>4){free();v.th=drag[2]-dx*.008;v.ph=Math.max(.15,Math.min(1.5,drag[3]-dy*.006));setHov(null);touch()}});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2){pd=0;pc=null}if(drag&&moved<5&&e.type==="pointerup"){const b=at(e);if(b)o.pick(b.userData.n)}drag=null;save()};
  cv.addEventListener("contextmenu",e=>e.preventDefault());cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);cv.addEventListener("pointerleave",()=>{if(!drag)setHov(null)});
  cv.addEventListener("wheel",e=>{e.preventDefault();anim=null;v.zm=Math.max(.15,Math.min(2.5,v.zm*(1+Math.sign(e.deltaY)*.1)));touch();save();mark()},{passive:false});
  /* 3D (also: back to the start view) and from above */
  const bar=document.createElement("div");bar.className="seg d3v";bar.setAttribute("role","group");bar.setAttribute("aria-label","View");bar.innerHTML=`<button type="button" data-w="3d">3D</button><button type="button" data-w="top">Top</button>`;host.append(bar);
  const same=(a,b)=>["ph","zm","px","pz"].every(k=>Math.abs(a[k]-b[k])<.02),mark=(to=v)=>{bar.children[0].setAttribute("aria-pressed",String(same(to,HOME)&&Math.abs(Math.sin((to.th-HOME.th)/2))<.01));bar.children[1].setAttribute("aria-pressed",String(same(to,TOPV)))};
  bar.addEventListener("click",e=>{const b=e.target.closest("[data-w]");if(!b)return;const to=b.dataset.w==="top"?TOPV:HOME;setHov(null);go(to);mark(to)});mark();
  const wake=()=>{touch()};document.addEventListener("visibilitychange",wake);
  /* drawn only when something changed; a slow look five times a second for a new size or another chosen device */
  function touch(){dirty=true;if(!raf&&cv.isConnected)raf=requestAnimationFrame(frame)}
  function frame(t){raf=0;size();if(!w)return;if(anim)anim(t);else if(ease){v.fv=Math.min(26,v.fv*1.25+.4);ease=v.fv<26;touch()}if(!dirty)return;dirty=false;fit();aim(dist*v.zm,sx,sy);draw();if(anim||ease)touch()}
  const look=setInterval(()=>{if(!cv.isConnected){clearInterval(look);cancelAnimationFrame(raf);document.removeEventListener("visibilitychange",wake);trash.forEach(x=>x.dispose());ren.dispose();return}const n=o.chosen();if(n!==sel){sel=n;touch()}else if(host.clientWidth!==w)touch()},200);sel=o.chosen();touch();
  return {ax,capd}}
