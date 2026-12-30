/* 3D view of a die: the die as a dark chip with gold contacts, one round pillar per measured device (Tan, 2026-12-30: "vẽ lại 3D plot").
   Height and colour = the value, thickness = the diameter of the column (not to scale). A pillar fades towards its foot, so that the tops, which carry
   the value, stay readable when many stand behind each other. The value axis stands at the left edge and changes edge when the view turns; its strip
   is the colour scale. Grid lines on the two far walls, dashed line = median. Loaded by mountDist() in index.html with three.js and the values. */
const NICE=[1,2,5],INK="#f3f8fd",MUT="#bccde0",MED="#ff8fc2",HALO="rgba(13,30,50,.82)";
const calm=matchMedia("(prefers-reduced-motion:reduce)");
/* dark violet, magenta, orange, yellow: lightness rises all the way, so it also reads in grey */
const STOPS=[[0,[62,74,214]],[.25,[138,62,208]],[.5,[211,64,152]],[.75,[247,133,84]],[1,[255,226,110]]];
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

/* round body and cap of the pillars, drawn in one go for all devices; colours are written as they are (no lamp may change what a colour means much) */
const VS=`attribute float up;varying vec3 vN,vC;varying float vT;void main(){vT=up;vC=instanceColor;vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(viewMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*p;}`;
const FS=`varying vec3 vN,vC;varying float vT;void main(){vec3 n=normalize(vN);float d=.5+.5*dot(n,normalize(vec3(-.55,.5,.67)));vec3 c=vC*(.46+.66*d);c+=vC*pow(1.-max(n.z,0.),2.5)*.35;c+=vec3(1.,.97,.92)*pow(max(dot(n,normalize(vec3(-.42,.36,.83))),0.),38.)*.38*smoothstep(.2,1.,vT);
 c=mix(vec3(.06,.13,.22),c,.16+.84*smoothstep(-.02,.78,vT));gl_FragColor=vec4(min(c,1.),1.);}`;

/* o: THREE, sid, q, vals {device: value}, lg, title, unit, show(v), tag(v), open Set, openText, cells [{n,x,z,w,d}] (d = diameter in nm or 0), dp, W, D (plate), lay (drawn to scale), top (free strip), seps [x], cols [[text,x]], rows [[text,z]], colTitle, pick(n), chosen(), view (kept between redraws) */
export function mount(host,o){const {THREE}=o,W=o.W,D=o.D,vs=Object.values(o.vals).sort((a,b)=>a-b);if(!vs.length)return;
  const ax=axis(vs,o.lg),{u,f}=scale(ax,o.unit),med=vs.length%2?vs[(vs.length-1)/2]:(vs[vs.length/2-1]+vs[vs.length/2])/2;
  const small=host.clientWidth<500,H0=Math.max(W,D)*(small?.5:.3),pos=v=>Math.max(0,Math.min(1,ax.pos(v))),Y=v=>pos(v)*H0,title=`${o.title} (${u})${o.lg?", log scale":""}`;
  const ren=new THREE.WebGLRenderer({antialias:true,alpha:true}),dpr=Math.min(2,devicePixelRatio||1);ren.setPixelRatio(dpr);const cv=ren.domElement;cv.className="d3cv";
  cv.setAttribute("role","img");cv.setAttribute("aria-label",`3D view of the die, ${o.title}, ${vs.length} devices, axis from ${f(ax.lo)} to ${f(ax.hi)} ${u}, median ${f(med)} ${u}`);
  host.querySelector(".stkload").remove();const ov=document.createElement("canvas");ov.className="d3ov";ov.setAttribute("aria-hidden","true");host.prepend(cv,ov);const c2=ov.getContext("2d");
  const scene=new THREE.Scene(),FV=13,cam=new THREE.PerspectiveCamera(FV,1,.1,4000),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
  const trash=[ren],keep=x=>(trash.push(x),x),add=(g,m,x=0,y=0,z=0,to=scene)=>{const e=new THREE.Mesh(g,m);e.position.set(x,y,z);to.add(e);return e},pic=c=>{const t=keep(new THREE.CanvasTexture(c));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ren.capabilities.getMaxAnisotropy();return t},sheet=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return [c,c.getContext("2d")]};

  /* the measured devices: place, height, colour, thickness */
  const near=(()=>{let p=1e9;const R={};for(const c of o.cells)(R[c.z.toFixed(3)]=R[c.z.toFixed(3)]||[]).push(c.x);for(const k in R){R[k].sort((a,b)=>a-b);for(let i=1;i<R[k].length;i++)p=Math.min(p,R[k][i]-R[k][i-1])}return p<1e8?p:1})();
  const ds=o.cells.map(c=>c.d||0).filter(Boolean),d0=Math.min(...ds),d1=Math.max(...ds),rad=c=>near*(o.lay?.42:.34)*(c.d&&d1>d0?.56+.44*(c.d-d0)/(d1-d0):.86);
  const old=o.view.h&&o.view.h.sid===o.sid?o.view.h.m:{},dev=[],byN={},rest=[];
  for(const c of o.cells){const val=o.vals[c.n],r=rad(c);if(val==null){rest.push({...c,r,op:o.open.has(c.n)});continue}
    const p=pos(val),d={n:c.n,v:val,x:c.x,z:c.z,w:c.w,r,p,h:Math.max(r*.5,p*H0),c:colAt(p),over:val>ax.hi,from:old[c.n]==null?0:old[c.n]*H0};d.now=d.h;d.wait=(c.x/W+.5)*.5+(.5-c.z/D)*.2;dev.push(d);byN[c.n]=d}
  o.view.h={sid:o.sid,m:Object.fromEntries(dev.map(d=>[d.n,d.h/H0]))};const cap=dev.filter(d=>d.over);

  /* the chip: rounded slab, its face drawn once */
  const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)},px=Math.min(small?1400:2048,ren.capabilities.maxTextureSize)/Math.max(W,D),R0=Math.min(W,D)*.022;
  {const [c,g]=sheet(Math.round(W*px),Math.round(D*px)),X=x=>(x+W/2)*px,Z=z=>(z+D/2)*px;
    let k=g.createLinearGradient(0,0,c.width,c.height);k.addColorStop(0,"#24466a");k.addColorStop(.55,"#19334f");k.addColorStop(1,"#142a43");g.fillStyle=k;g.fillRect(0,0,c.width,c.height);
    if(o.top){const h=o.top*px;g.save();g.beginPath();g.rect(0,0,c.width,h);g.clip();g.fillStyle="rgba(8,20,36,.34)";g.fillRect(0,0,c.width,h);g.strokeStyle="rgba(170,200,235,.10)";g.lineWidth=px*.03;for(let i=-h;i<c.width+h;i+=px*.24){g.beginPath();g.moveTo(i,h);g.lineTo(i+h,0);g.stroke()}g.restore()}
    g.lineWidth=px*.02;g.strokeStyle="rgba(170,200,235,.34)";for(const x of o.seps||[]){g.beginPath();g.moveTo(X(x),(o.top||0)*px+px*.12);g.lineTo(X(x),c.height-px*.12);g.stroke()}
    const pad=(e,on)=>{const w=Math.max(e.w,e.r*2.1)*px,h=o.dp*px,x=X(e.x)-w/2,y=Z(e.z)-h/2;rr(g,x,y,w,h,Math.min(w,h)*.2);if(on){const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,"#f0d08a");q.addColorStop(1,"#a97e35");g.fillStyle=q;g.fill()}else{g.fillStyle=e.op?"rgba(255,120,110,.32)":"rgba(210,178,110,.13)";g.fill();g.lineWidth=px*.018;g.strokeStyle=e.op?"rgba(255,140,130,.95)":"rgba(222,190,120,.42)";g.stroke()}};
    for(const e of rest)pad(e,false);
    g.globalCompositeOperation="lighter";for(const d of dev){const x=X(d.x),y=Z(d.z),q=Math.min(d.r*4.2,near*1.05+d.r*.6)*px,s=g.createRadialGradient(x,y,0,x,y,q),a=.2+.2*d.p;s.addColorStop(0,`rgba(${d.c},${a})`);s.addColorStop(.35,`rgba(${d.c},${a*.45})`);s.addColorStop(1,`rgba(${d.c},0)`);g.fillStyle=s;g.fillRect(x-q,y-q,2*q,2*q)}
    g.globalCompositeOperation="source-over";for(const d of dev)pad(d,true);for(const d of dev){const x=X(d.x),y=Z(d.z),q=d.r*1.5*px,s=g.createRadialGradient(x,y,d.r*.7*px,x,y,q);s.addColorStop(0,"rgba(6,14,26,.72)");s.addColorStop(1,"rgba(6,14,26,0)");g.fillStyle=s;g.beginPath();g.arc(x,y,q,0,7);g.fill()}
    g.lineWidth=px*.05;g.strokeStyle="rgba(190,215,245,.4)";rr(g,0,0,c.width,c.height,R0*px);g.stroke();
    const S=new THREE.Shape(),a=W/2,b=D/2,r=R0;S.moveTo(-a+r,-b);S.lineTo(a-r,-b);S.absarc(a-r,-b+r,r,-Math.PI/2,0);S.lineTo(a,b-r);S.absarc(a-r,b-r,r,0,Math.PI/2);S.lineTo(-a+r,b);S.absarc(-a+r,b-r,r,Math.PI/2,Math.PI);S.lineTo(-a,-b+r);S.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5);
    const fg=keep(new THREE.ShapeGeometry(S,8)),uv=fg.attributes.uv,p=fg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/W+.5,p.getY(i)/D+.5);const face=add(fg,keep(new THREE.MeshBasicMaterial({map:pic(c)})));face.rotation.x=-Math.PI/2;
    const T=Math.max(W,D)*.028,sg=keep(new THREE.ExtrudeGeometry(S,{depth:T,bevelEnabled:false,curveSegments:8})),side=add(sg,[keep(new THREE.MeshBasicMaterial({color:0x0c1d31})),keep(new THREE.MeshBasicMaterial({color:0x2d4f74}))]);side.rotation.x=-Math.PI/2;side.position.y=-T-.004;
    const [sc,s2]=sheet(256,256),q=s2.createRadialGradient(128,128,20,128,128,128);q.addColorStop(0,"rgba(2,8,18,.75)");q.addColorStop(.6,"rgba(2,8,18,.34)");q.addColorStop(1,"rgba(2,8,18,0)");s2.fillStyle=q;s2.fillRect(0,0,256,256);const sh=add(keep(new THREE.PlaneGeometry(W*1.36,D*1.36)),keep(new THREE.MeshBasicMaterial({map:pic(sc),transparent:true,depthWrite:false})),0,-T*2.4,D*.02);sh.rotation.x=-Math.PI/2;sh.renderOrder=-5}

  /* the two far walls: only the grid, brighter near the corner where they meet */
  const lm=(c,op=1)=>keep(new THREE.LineBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false})),G=lm(0x9db9d9,.36),Gm=lm(0x9db9d9,.14),B=lm(0xc4d8ef,.7),Pt=lm(0xffffff,.95),Md=keep(new THREE.LineDashedMaterial({color:0xff8fc2,dashSize:Math.max(W,D)*.018,gapSize:Math.max(W,D)*.012,transparent:true,depthWrite:false})),wm=keep(new THREE.MeshBasicMaterial({color:0x9cc0ea,transparent:true,opacity:.045,side:THREE.DoubleSide,depthWrite:false}));
  const wall=L=>{const g=new THREE.Group();add(keep(new THREE.PlaneGeometry(L,H0)),wm,0,H0/2,0,g).renderOrder=-2;
    const lines=(ys,m)=>{if(!ys.length)return;const l=new THREE.LineSegments(keep(new THREE.BufferGeometry().setFromPoints(ys.flatMap(y=>[V3(-L/2,y,.01),V3(L/2,y,.01)]))),m);l.computeLineDistances();l.renderOrder=-1;g.add(l);return l};
    lines(ax.minor.map(Y),Gm);lines(ax.ticks.map(Y),G);if(ax.lo<0)lines([Y(0)],B);if(vs.length>2)lines([Y(med)],Md);g.point=lines([0],Pt);g.point.visible=false;scene.add(g);return g};
  const wz=wall(W),wx=wall(D);wx.rotation.y=Math.PI/2;

  /* the pillars */
  const seg=small?20:28,bg=keep(new THREE.CylinderGeometry(1,1,1,seg,1,true));bg.translate(0,.5,0);const prof=[[1,0]];for(let i=1;i<=6;i++){const a=i/6*Math.PI/2;prof.push([.62+.38*Math.cos(a),.38*Math.sin(a)])}prof.push([0,.38]);const cg=keep(new THREE.LatheGeometry(prof.map(([x,y])=>new THREE.Vector2(x,y)),seg));
  {const p=bg.attributes.position,a=new Float32Array(p.count);for(let i=0;i<p.count;i++)a[i]=p.getY(i);bg.setAttribute("up",new THREE.BufferAttribute(a,1));cg.setAttribute("up",new THREE.BufferAttribute(new Float32Array(cg.attributes.position.count).fill(1),1))}
  const pm=keep(new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS})),body=new THREE.InstancedMesh(bg,pm,dev.length),tops=new THREE.InstancedMesh(cg,pm,dev.length);for(const m of [body,tops]){m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(dev.length*3),3);m.frustumCulled=false;scene.add(m);trash.push(m)}
  const mat=new THREE.Matrix4(),place=()=>{dev.forEach((d,i)=>{const r=d.r,b=Math.max(.001,d.now-r*.38);body.setMatrixAt(i,mat.makeScale(r,b,r).setPosition(d.x,0,d.z));tops.setMatrixAt(i,mat.makeScale(r,Math.min(r,d.now/.38+.001),r).setPosition(d.x,b,d.z))});body.instanceMatrix.needsUpdate=tops.instanceMatrix.needsUpdate=true};
  const paint=()=>{const s=byN[sel];dev.forEach((d,i)=>{const on=d===hov||d===s,k=s&&!on?.5:1,l=on?.22:0;for(const m of [body,tops])m.instanceColor.setXYZ(i,...d.c.map(x=>(x/255*(1-l)+l)*k))});body.instanceColor.needsUpdate=tops.instanceColor.needsUpdate=true};
  /* ring at the foot of the pointed or chosen device */
  const ring=add(keep(new THREE.RingGeometry(1.35,1.75,48)),keep(new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthTest:false,depthWrite:false})));ring.rotation.x=-Math.PI/2;ring.position.y=.02;ring.renderOrder=4;ring.visible=false;

  /* camera: turned by th and ph around the chip, distance and shift chosen so that chip, axis and labels fill the frame */
  const TOP=H0*(cap.length?1.06:1),mid=V3(0,H0*.4,0),corner=[];for(const x of [-W/2,W/2])for(const z of [-D/2,D/2])for(const y of [0,TOP])corner.push(V3(x,y,z));
  const kept=o.view.v&&o.view.v.sid===o.sid?o.view.v:null,HOME={th:small?.4:.5,ph:small?.86:.84,zm:1,fv:FV,px:0,pz:0},TOPV={th:0,ph:.0001,zm:1,fv:2,px:0,pz:0};
  let ease=false,v=kept?{...kept.p}:{...HOME},w=0,h=0,dist=1,dirty=true,raf=0,anim=null,rise=null,pad={l:60,r:30,t:46,b:46},fk="",hov=null,sel=null;
  c2.font=`600 12px ${o.font}`;const tw=Math.max(...ax.ticks.map(t=>c2.measureText(f(t)).width));
  const aim=(d,sx=0,sy=0)=>{const t=V3(mid.x+v.px,mid.y,mid.z+v.pz);cam.fov=v.fv;cam.near=d*.02;cam.far=d*4+100;cam.position.set(t.x+d*Math.sin(v.ph)*Math.sin(v.th),t.y+d*Math.cos(v.ph),t.z+d*Math.sin(v.ph)*Math.cos(v.th));cam.up.set(0,1,0);cam.lookAt(t);if(w){cam.aspect=w/h;cam.setViewOffset(w,h,sx,sy,w,h)}cam.updateMatrixWorld()};
  const q=V3(0,0,0),pt=(x,y,z)=>{q.set(x,y,z).project(cam);return [(q.x+1)/2*w,(1-q.y)/2*h,q.z]};
  let sx=0,sy=0;
  const fit=()=>{const k=[v.th,v.ph,v.fv,w,h].map(x=>x.toFixed(4)).join();if(k===fk)return;fk=k;const p=[v.px,v.pz];v.px=v.pz=0;let a=1,b=20000,bb;const span=()=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const c of corner){const [x,y]=pt(c.x,c.y,c.z);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return [x0,x1,y0,y1]};
    const iw=w-pad.l-pad.r,ih=h-pad.t-pad.b-30*Math.max(0,1-v.ph/.4); /* from above the colour scale needs a line at the bottom */
    a=Math.hypot(W,D,H0)*.6;for(let i=0;i<30;i++){const m=Math.sqrt(a*b);aim(m);bb=span();if(bb[1]-bb[0]<=iw&&bb[3]-bb[2]<=ih)b=m;else a=m}
    dist=b;aim(b);bb=span();sx=(bb[0]+bb[1])/2-(pad.l+iw/2);sy=(bb[2]+bb[3])/2-(pad.t+ih/2);[v.px,v.pz]=p};
  const size=()=>{const W1=host.clientWidth;if(W1===w||!W1)return;w=W1;h=Math.round(w<500?Math.min(430,Math.max(340,w*1.04)):Math.min(700,Math.max(440,w*.7)));ren.setSize(w,h,false);cv.style.height=h+"px";ov.width=Math.round(w*dpr);ov.height=Math.round(h*dpr);pad={l:Math.round(tw)+(w<500?24:40),r:w<500?20:40,t:w<500?62:52,b:w<500?44:50};touch()};

  /* ticks that get a number when the axis is L pixels long: all, else every 2nd, 4th... or only the powers of ten */
  const few=L=>{const room=k=>L/Math.max(1,k-1)>=14;let k=ax.ticks;if(room(k.length))return k;if(ax.lg){k=k.filter(t=>/^0*1$/.test(String(t).replace(/0+$/,"").replace(".","")));return k.length&&room(k.length)?k:[ax.lo,ax.hi]}
    for(const n of [2,4,5]){k=ax.ticks.filter(t=>Math.round(t/ax.st)%n===0);if(room(k.length))return k}return [ax.lo]};
  /* text over the picture: axis, ticks, labels. A label that would cover another one is left out */
  const text=(t,x,y,{al="center",c=MUT,wt=600,sz=12,used,force}={})=>{c2.font=`${wt} ${sz}px ${o.font}`;const m=c2.measureText(t).width;x=al==="left"?Math.min(x,w-m-6):al==="right"?Math.max(x,m+4):Math.max(m/2+4,Math.min(w-m/2-4,x));const l=al==="left"?x:al==="right"?x-m:x-m/2,r=[l-2,y-sz*.55,l+m+2,y+sz*.55];
    if(used){if(!force&&used.some(k=>r[0]<k[2]&&r[2]>k[0]&&r[1]<k[3]&&r[3]>k[1]))return false;used.push(r)}c2.textAlign=al;c2.textBaseline="middle";c2.lineWidth=3.5;c2.lineJoin="round";c2.strokeStyle=HALO;c2.strokeText(t,x,y+.5);c2.fillStyle=c;c2.fillText(t,x,y+.5);return r};
  const chip=(t,x,y,used,al="center")=>{c2.font=`700 12.5px ${o.font}`;const m=c2.measureText(t).width+18;let l=al==="right"?x-m:x-m/2;l=Math.max(4,Math.min(w-m-4,l));c2.fillStyle="#fff";c2.shadowColor="rgba(4,12,24,.5)";c2.shadowBlur=10;c2.shadowOffsetY=3;c2.beginPath();c2.roundRect(l,y-12,m,24,12);c2.fill();c2.shadowColor="transparent";c2.shadowBlur=c2.shadowOffsetY=0;c2.fillStyle="#1c4166";c2.textAlign="center";c2.textBaseline="middle";c2.fillText(t,l+m/2,y+.5);used.push([l,y-12,l+m,y+12])};
  const draw=()=>{const fx=Math.sin(v.th)>=0?1:-1,fz=Math.cos(v.th)>=0?1:-1;wz.position.z=-fz*D/2;wz.scale.z=fz;wx.position.x=-fx*W/2;wx.scale.z=fx;const flat=v.ph<.12;wz.visible=wx.visible=!flat;
    const hot=hov&&hov.v!=null?hov:byN[sel]||null;for(const g of [wz,wx]){g.point.visible=!!hot;if(hot)g.point.position.y=Y(hot.v)}ring.visible=!!hot;if(hot){ring.position.x=hot.x;ring.position.z=hot.z;ring.scale.setScalar(hot.r)}ren.render(scene,cam);
    c2.setTransform(dpr,0,0,dpr,0,0);c2.clearRect(0,0,w,h);const used=[];if(hot){const p=pt(hot.x,hot.now,hot.z);chip(`${hot.n}  ${o.tag(hot.v)}`,p[0],p[1]-20,used)}
    /* value axis at the outer edge that is further left */
    const e=[[-fx*W/2,fz*D/2],[fx*W/2,-fz*D/2]].map(([x,z])=>({x,z,p:pt(x,0,z)})).sort((a,b)=>a.p[0]-b.p[0])[0],P=y=>pt(e.x,y,e.z);
    if(!flat){const p0=P(0),p1=P(H0),L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);if(L>24){const N=48;c2.lineCap="round";c2.lineWidth=7;for(const i of [0,N-1]){const a=P(H0*(i+.5)/N);c2.strokeStyle=`rgb(${colAt((i+.5)/N)})`;c2.beginPath();c2.moveTo(a[0]-9,a[1]);c2.lineTo(a[0]-9,a[1]+.01);c2.stroke()}c2.lineCap="butt";for(let i=0;i<N;i++){const a=P(H0*i/N),b=P(H0*Math.min(1,(i+1.2)/N));c2.strokeStyle=`rgb(${colAt((i+.5)/N)})`;c2.beginPath();c2.moveTo(a[0]-9,a[1]);c2.lineTo(b[0]-9,b[1]);c2.stroke()}
        const named=few(L),hy=hot?P(Y(hot.v)):null;if(hy){c2.fillStyle="#fff";c2.beginPath();c2.moveTo(hy[0]-14,hy[1]);c2.lineTo(hy[0]-22,hy[1]-5);c2.lineTo(hy[0]-22,hy[1]+5);c2.fill()}
        for(const t of named){const p=P(Y(t));text(f(t),p[0]-(hy?26:19),p[1],{al:"right",c:INK,used})}
        text(title,Math.max(12,p1[0]-19-tw),p1[1]-24,{al:"left",c:"#fff",wt:700,sz:13.5,used,force:1})}}
    else{/* from above: the colour scale lies along the bottom */const y=h-16,a=text(title,14,y,{al:"left",c:"#fff",wt:700,sz:13,used,force:1}),b=text(f(ax.lo),a[2]+10,y,{al:"left",c:INK,used,force:1}),L=Math.min(130,w-b[2]-70);c2.save();c2.beginPath();c2.roundRect(b[2]+6,y-4,L,8,4);c2.clip();for(let i=0;i<L;i++){c2.fillStyle=`rgb(${colAt(i/L)})`;c2.fillRect(b[2]+6+i,y-4,1.6,8)}c2.restore();text(f(ax.hi),b[2]+L+14,y,{al:"left",c:INK,used,force:1})}
    /* columns along the near edge, rows along the near side */
    const out=(a,b,d)=>{const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);return l<2?[0,d]:[x/l*d,y/l*d]};
    const side=(L,at,ttl)=>{const a=at(L[0][1],0),b=at(L[L.length-1][1],0);if(Math.hypot(a[0]-b[0],a[1]-b[1])<40)return;const o1=out(at(0,0),at(0,1),1),up=o1[1]<-.2?[0,1]:o1;L.forEach(([t,k])=>{const p=at(k,0);text(t,p[0]+up[0]*17,p[1]+up[1]*17,{used})});if(ttl){const p=at(0,0);text(ttl,p[0]+up[0]*40,p[1]+up[1]*37,{c:"#fff",wt:700,used})}};
    side(o.cols,(k,d)=>pt(k,0,fz*(D/2+d)),o.colTitle);side(o.rows,(k,d)=>pt(fx*(W/2+d),0,k));
    if(!flat){for(const d of cap){const p=pt(d.x,d.now,d.z);if(d!==hot&&text("▴ "+o.tag(d.v),p[0],p[1]-12,{c:MED,wt:700,sz:11.5,used}));}
      if(vs.length>2){const p=pt(fx*W/2,Y(med),-fz*D/2);text(`median ${o.tag(med)}`,p[0]-6,p[1]-10,{al:"right",c:MED,wt:700,sz:11.5,used})}}};

  /* pointing, turning, zooming. A device is found by the distance on screen to its pillar, so that thin ones are easy to touch */
  const tip=host.querySelector(".d3tip"),pts=new Map();let drag=null,moved=0,pd=0,pc=null;
  const save=()=>{o.view.v={sid:o.sid,p:{...v,fv:ease?FV:v.fv}}},go=(to,ms=480)=>{const a={...v};to={...to};to.th=a.th+Math.atan2(Math.sin(to.th-a.th),Math.cos(to.th-a.th));if(calm.matches){v=to;touch();save();return}const t0=performance.now();anim=t=>{const k=Math.min(1,(t-t0)/ms),s=k<.5?4*k*k*k:1-(-2*k+2)**3/2;for(const i in v)v[i]=a[i]+(to[i]-a[i])*s;if(k===1){anim=null;save()}touch()};touch()};
  const free=()=>{anim=null;ease=v.fv<FV;if(v.ph<.15)v.ph=.15;mark()};
  const pan=(dx,dy)=>{const s=2*dist*v.zm*Math.tan(v.fv*Math.PI/360)/h,c=Math.cos(v.th),n=Math.sin(v.th);v.px=Math.max(-W/2,Math.min(W/2,v.px-(dx*c+dy*n)*s));v.pz=Math.max(-D/2,Math.min(D/2,v.pz-(-dx*n+dy*c)*s));touch()};
  const at=e=>{const b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,slack=e.pointerType==="touch"?14:5;let hit=null,best=null;for(const d of [...dev,...rest.filter(r=>r.op)]){const a=pt(d.x,0,d.z),t=pt(d.x,d.now||0,d.z),r=Math.abs(pt(d.x+d.r*Math.cos(v.th),0,d.z-d.r*Math.sin(v.th))[0]-a[0]),X=t[0]-a[0],Z=t[1]-a[1],k=Math.max(0,Math.min(1,((x-a[0])*X+(y-a[1])*Z)/(X*X+Z*Z||1))),g=Math.hypot(x-a[0]-k*X,y-a[1]-k*Z)-r;
      if(g<=0){if(!hit||a[2]<hit.z)hit={d,z:a[2]}}else if(g<slack&&(!best||g<best.g))best={d,g}}return hit?hit.d:best?best.d:null};
  const setHov=(d,e)=>{if(d!==hov){hov=d;paint();touch()}if(d&&d.v==null){const r=host.getBoundingClientRect();tip.hidden=false;tip.textContent=`${d.n}: ${o.openText}`;tip.style.left=Math.max(4,Math.min(r.width-tip.offsetWidth-6,e.clientX-r.left+14))+"px";tip.style.top=(e.clientY-r.top+14)+"px"}else tip.hidden=true;cv.style.cursor=d?"pointer":"grab"};
  cv.addEventListener("pointerdown",e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const [a,b]=[...pts.values()];pd=Math.hypot(a[0]-b[0],a[1]-b[1])}drag=[e.clientX,e.clientY,v.th,v.ph];moved=0;cv.setPointerCapture(e.pointerId)});
  cv.addEventListener("pointermove",e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];anim=null;if(pd)v.zm=Math.max(.15,Math.min(2.5,v.zm*pd/d));if(pc)pan(m[0]-pc[0],m[1]-pc[1]);pd=d;pc=m;moved=9;touch();mark();return}
    if(!drag){if(e.pointerType!=="touch")setHov(at(e),e);return}
    const dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(e.buttons&2||e.shiftKey){anim=null;pan(dx,dy);drag=[e.clientX,e.clientY,v.th,v.ph];moved=9;setHov(null);mark();return}
    moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));if(moved>4){free();v.th=drag[2]-dx*.008;v.ph=Math.max(.15,Math.min(1.5,drag[3]-dy*.006));setHov(null);touch()}});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2){pd=0;pc=null}if(drag&&moved<5&&e.type==="pointerup"){const d=at(e);if(d)o.pick(d.n)}drag=null;save()};
  cv.addEventListener("contextmenu",e=>e.preventDefault());cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);cv.addEventListener("pointerleave",()=>{if(!drag)setHov(null)});
  cv.addEventListener("wheel",e=>{e.preventDefault();anim=null;v.zm=Math.max(.15,Math.min(2.5,v.zm*(1+Math.sign(e.deltaY)*.1)));touch();save();mark()},{passive:false});
  /* 3D (also: back to the start view) and from above */
  const bar=document.createElement("div");bar.className="seg d3v";bar.setAttribute("role","group");bar.setAttribute("aria-label","View");bar.innerHTML=`<button type="button" data-w="3d">3D</button><button type="button" data-w="top">Top</button>`;host.append(bar);
  const same=(a,b)=>["ph","zm","px","pz"].every(k=>Math.abs(a[k]-b[k])<.02),mark=(to=v)=>{bar.children[0].setAttribute("aria-pressed",String(same(to,HOME)&&Math.abs(Math.sin((to.th-HOME.th)/2))<.01));bar.children[1].setAttribute("aria-pressed",String(same(to,TOPV)))};
  bar.addEventListener("click",e=>{const b=e.target.closest("[data-w]");if(!b)return;const to=b.dataset.w==="top"?TOPV:HOME;setHov(null);go(to);mark(to)});mark();
  /* the pillars rise from the chip once, or go from the quantity shown before to the new one */
  if(!calm.matches&&dev.some(d=>Math.abs(d.from-d.h)>H0*.004)){let t0=0;dev.forEach(d=>{d.now=d.from});rise=t=>{t0=t0||t;const k=(t-t0)/620;let on=false;for(const d of dev){const s=Math.max(0,Math.min(1,k-d.wait)),e=1-(1-s)**3;d.now=d.from+(d.h-d.from)*e;if(s<1)on=true}place();if(!on)rise=null}}
  const wake=()=>{touch()};document.addEventListener("visibilitychange",wake);
  /* drawn only when something changed; a slow look five times a second for a new size or another chosen device */
  function touch(){dirty=true;if(!raf&&cv.isConnected)raf=requestAnimationFrame(frame)}
  function frame(t){raf=0;size();if(!w)return;if(rise)rise(t);if(anim)anim(t);else if(ease){v.fv=Math.min(FV,v.fv*1.25+.4);ease=v.fv<FV;touch()}if(!dirty)return;dirty=false;fit();aim(dist*v.zm,sx,sy);draw();if(anim||ease||rise)touch()}
  const look=setInterval(()=>{if(!cv.isConnected){clearInterval(look);cancelAnimationFrame(raf);document.removeEventListener("visibilitychange",wake);trash.reverse().forEach(x=>x.dispose());return}const n=o.chosen();if(n!==sel){sel=n;paint();touch()}else if(host.clientWidth!==w)touch()},200);sel=o.chosen();place();paint();touch();
  return {ax}}
