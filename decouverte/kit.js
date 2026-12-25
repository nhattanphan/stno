/* Drawing kit of the exhibit: colours, lighting, and the objects shared by the stations. */
import * as THREE from "./three.module.min.js";
export {THREE};
export const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* OKLCH to linear sRGB: the wheel has the same lightness all around */
const okl=(L,C,h)=>{const a=C*Math.cos(h),b=C*Math.sin(h);let l=L+.3963377774*a+.2158037573*b,m=L-.1055613458*a-.0638541728*b,s=L-.0894841775*a-1.291485548*b;l=l*l*l;m=m*m*m;s=s*s*s;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(v=>clamp(v,0,1))};
export const H0=27; /* hue of a magnet pointing to the right, in degrees */
export const wheel=(a,L=.72,C=.155,c=new THREE.Color())=>c.setRGB(...okl(L,C,a+H0*Math.PI/180));
export const css=(a,L=.72,C=.155)=>"#"+wheel(a,L,C).getHexString();
export const RED=new THREE.Color(...okl(.68,.19,27*Math.PI/180)),BLUE=new THREE.Color(...okl(.66,.17,255*Math.PI/180)),CREAM=new THREE.Color("#fbf6ea"),STEEL=new THREE.Color("#cfd6e2");
export function studio(r){const s=new THREE.Scene(),B=(w,h,q,p,c="#fff")=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(q),side:2}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.MeshBasicMaterial({color:0x8a8f9c,side:1})));B(10,7,7,[-6,11,5]);B(4,12,4,[12,4,2]);B(4,12,3,[-13,3,-2]);B(16,3,3.4,[0,7,-13]);const p=new THREE.PMREMGenerator(r),t=p.fromScene(s,.04).texture;p.dispose();return t}
export function lights(sc,span=3.2,sh=.26){sc.add(new THREE.HemisphereLight(0xffffff,0xc9cfe0,.55));const k=new THREE.DirectionalLight(0xffffff,2.1);k.position.set(-3.2,7,3.6);k.castShadow=true;k.shadow.mapSize.set(1024,1024);;const c=k.shadow.camera;c.left=c.bottom=-span;c.right=c.top=span;c.near=1;c.far=18;k.shadow.radius=4;k.shadow.blurSamples=6;k.shadow.bias=-.0004;k.shadow.normalBias=.02;sc.add(k);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.ShadowMaterial({opacity:sh,color:0x0a1030}));f.rotation.x=-Math.PI/2;f.receiveShadow=true;sc.add(f);return {key:k,floor:f}}
export const paint=(c,o={})=>new THREE.MeshPhysicalMaterial(Object.assign({color:c,roughness:.42,metalness:0,clearcoat:.6,clearcoatRoughness:.3,envMapIntensity:.6},o));
export const metal=(c=0xd9dee8,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.28,metalness:.92,envMapIntensity:1.1},o));
export const mesh=(g,m,par,p,cast=true)=>{const x=new THREE.Mesh(g,m);if(p)x.position.set(...p);x.castShadow=cast;x.receiveShadow=true;if(par)par.add(x);return x};
/* for anything that gives light: added to the objects, and opaque enough to show on the page behind the picture. Plain additive blending leaves colour without
   opacity there, which Edge on the lab PC drops: glows were missing. */
export const GLOW={blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,transparent:true,depthWrite:false};
/* cylinder with rounded edges, centred */
export function puck(R,h,b=Math.min(.05,h*.42),n=96){const p=[[0,-h/2]];for(let i=0;i<=6;i++){const a=i/6*Math.PI/2;p.push([R-b+b*Math.sin(a),-h/2+b-b*Math.cos(a)])}for(let i=0;i<=6;i++){const a=i/6*Math.PI/2;p.push([R-b+b*Math.cos(a),h/2-b+b*Math.sin(a)])}p.push([0,h/2]);return new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n)}
export function rbox(w,h,d,b=.05){const s=new THREE.Shape(),x=w/2-b,y=h/2-b;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:5,curveSegments:1});g.translate(0,0,-(d-2*b)/2);g.computeVertexNormals();return g}
/* flat arrow lying in the xz plane, pointing to +x, length l */
export function arrowGeo(l,w,h,b=.02){const s=new THREE.Shape(),t=w*.36;s.moveTo(-l/2,-t/2);s.lineTo(l*.08,-t/2);s.lineTo(l*.08,-w/2);s.lineTo(l/2,0);s.lineTo(l*.08,w/2);s.lineTo(l*.08,t/2);s.lineTo(-l/2,t/2);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3});g.rotateX(-Math.PI/2);return g}
/* half of a compass needle: a kite from the pivot to the tip at +l (or -l) */
export function needleGeo(l,w,h,dir){const s=new THREE.Shape();s.moveTo(0,-w/2);s.lineTo(dir*l,0);s.lineTo(0,w/2);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:h*.28,bevelThickness:h*.28,bevelSegments:1});g.rotateX(-Math.PI/2);return g}

/* ---------- the magnetic vortex: a disk whose colour is the direction of the magnetisation, computed on the graphics card from the position of the core.
   Field angle at z for a core at c, in the unit disk: arg(z-c)+arg(1-c*z)+90 deg (tangent to the rim everywhere). ---------- */
const NOISE=`float hs(float n){return fract(sin(n*91.17)*43758.5453);}float vn(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(i),hs(i+1.),f);}`;
export function vortex(R,o={}){o=Object.assign({th:.16,arrows:.24,rise:.34,seg:160,rings:70,mono:0,groove:1},o);const U={uC:{value:new THREE.Vector2()},uR:{value:R},uH:{value:o.rise},uMono:{value:o.mono},uPh:{value:0},uG:{value:o.groove},uHot:{value:0}};
  const P=[],N=[],A=[],I=[],NS=o.seg,add=(r,y,nr,ny,t)=>{const k=P.length/3;for(let s=0;s<NS;s++){const a=s/NS*TAU;P.push(r*Math.cos(a),y,r*Math.sin(a));N.push(nr*Math.cos(a),ny,nr*Math.sin(a));A.push(t)}return k},b=Math.min(.05*R,o.th*.45);P.push(0,0,0);N.push(0,1,0);A.push(1);const rg=[];
  for(let i=1;i<=o.rings;i++)rg.push(add((R-b)*i/o.rings,0,0,1,1));for(let i=1;i<=5;i++){const a=i/5*Math.PI/2;rg.push(add(R-b+b*Math.sin(a),-b+b*Math.cos(a),Math.sin(a),Math.cos(a),1))}rg.push(add(R,-o.th,1,0,1));
  for(let s=0;s<NS;s++)I.push(0,rg[0]+(s+1)%NS,rg[0]+s);for(let i=0;i+1<rg.length;i++)for(let s=0;s<NS;s++){const a=rg[i]+s,c=rg[i]+(s+1)%NS,d=rg[i+1]+s,e=rg[i+1]+(s+1)%NS;I.push(a,c,e,a,e,d)}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(N,3));g.setAttribute("aT",new THREE.Float32BufferAttribute(A,1));g.setIndex(I);
  const HG=`uniform vec2 uC;uniform float uR,uH;float hg(vec2 q){vec2 d=q-uC;float r=dot(d,d);return uH*(exp(-r/.0085)-.17*(r/.05)*exp(1.-r/.05));}`;
  const m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.34,clearcoat:.8,clearcoatRoughness:.18,envMapIntensity:.55});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 vQ;varying vec3 vx,vy,vz;"+HG).replace("#include <begin_vertex>","vQ=vec2(position.x,-position.z)/uR;vec3 transformed=position;transformed.y+=hg(vQ)*smoothstep(1.,.93,length(vQ));vx=normalMatrix[0];vy=normalMatrix[1];vz=normalMatrix[2];");
    s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vQ;varying vec3 vx,vy,vz;uniform float uMono,uPh,uG,uHot;"+HG+NOISE+`
vec3 okl(float L,float C,float h){float a=C*cos(h),b=C*sin(h);float l=L+.3963377774*a+.2158037573*b,m=L-.1055613458*a-.0638541728*b,s=L-.0894841775*a-1.291485548*b;l=l*l*l;m=m*m*m;s=s*s*s;return clamp(vec3(4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s),0.,1.);}`)
    .replace("#include <color_fragment>",`#include <color_fragment>
{vec2 q=vQ;float lq=length(q);if(lq>1.)q/=lq;vec2 d=q-uC,e=vec2(1.-dot(uC,q),-(uC.x*q.y-uC.y*q.x));float a=atan(d.y,d.x)+atan(e.y,e.x)+1.5707963;float psi=length(d)/max(length(e),1e-3);
vec3 c=okl(.71,.158,mix(a,uPh,step(.5,uMono))+${(H0*Math.PI/180).toFixed(5)});if(uMono>.5)c=mix(c,okl(.71,.158,a+${(H0*Math.PI/180).toFixed(5)}),.12);
float gr=(vn(psi*46.)-.5)*.13+(vn(psi*121.+7.)-.5)*.08;c*=1.+gr*uG;float k=exp(-dot(d,d)/.0062);c=mix(c,vec3(1.),smoothstep(.12,.8,k));diffuseColor.rgb=c;}`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
if(length(vQ)<.94){float e=.006;vec3 no=normalize(vec3(hg(vQ-vec2(e,0.))-hg(vQ+vec2(e,0.)),2.*e*uR,-(hg(vQ-vec2(0.,e))-hg(vQ+vec2(0.,e)))));normal=normalize(vx*no.x+vy*no.y+vz*no.z);}`)
    .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n{vec2 d=vQ-uC;totalEmissiveRadiance+=vec3(1.)*exp(-dot(d,d)/.006)*(.25+uHot);}")};
  const G=new THREE.Group(),me=new THREE.Mesh(g,m);me.castShadow=me.receiveShadow=true;G.add(me);
  let ar=null;const pos=[];if(o.arrows){const s=o.arrows,n=Math.floor(.93/s);for(let k=1;k<=n;k++){const r=k*s-.02,c=Math.max(5,Math.round(TAU*r/(s*1.2)));for(let j=0;j<c;j++){const a=(j+(k%2)*.5)/c*TAU;pos.push([r*Math.cos(a),r*Math.sin(a)])}}ar=new THREE.InstancedMesh(arrowGeo(s*R*.66,s*R*.3,.012*R,.006*R),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.4,emissive:0xffffff,emissiveIntensity:.12}),pos.length);ar.castShadow=true;ar.frustumCulled=false;G.add(ar)}
  const M=new THREE.Matrix4(),QQ=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),S=new THREE.Vector3();
  return {g:G,mesh:me,U,R,cx:0,cy:0,top(){return o.rise},
    set(x,y){this.cx=x;this.cy=y;U.uC.value.set(x,y);if(ar){pos.forEach(([u,v],i)=>{const dx=u-x,dy=v-y,d2=dx*dx+dy*dy,a=Math.atan2(dy,dx)+Math.atan2(-(x*v-y*u),1-(x*u+y*v))+Math.PI/2,k=clamp((Math.sqrt(d2)-.1)/.13,.001,1);QQ.setFromAxisAngle(Y,a);V.set(u*R,.012*R+o.rise*(Math.exp(-d2/.0085)-.17*d2/.05*Math.exp(1-d2/.05)),-v*R);M.compose(V,QQ,S.setScalar(k));ar.setMatrixAt(i,M)});ar.instanceMatrix.needsUpdate=true}}}}
/* the stack under the disk */
export function pillar(par,R,y,scale=1,seg=96){const L=[[.055,"#f5edd6",.55,.1],[.1,"#b9c4d6",.28,.85],[.03,"#efc062",.3,.85],[.13,"#8f9fba",.3,.85],[.03,"#d98760",.34,.85],[.09,"#c9d1df",.24,.88],[.03,"#5f6f8d",.4,.8],[.15,"#8292ae",.32,.85],[.05,"#e3b655",.28,.9]];for(const [h,c,ro,me] of L){const H=h*scale;y-=H/2+.007;mesh(puck(R*.985,H,Math.min(.03,H*.3),seg),new THREE.MeshStandardMaterial({color:c,roughness:ro,metalness:me,envMapIntensity:.9}),par,[0,y,0]);y-=H/2}return y}
/* Rings spreading on the floor, soft on both edges, drawn as ordinary geometry with a standard material (an earlier version used its own shader, which was
   missing on Tan's computer once, without any error). set([{x,z,r,a,w,c}]): centre, radius, strength 0 to 1, half-width, colour [r,g,b]; dim(x,z) fades places. */
export function waves(par,o={}){const n=o.n||24,sg=o.seg||128,P=new Float32Array(n*sg*9),C=new Float32Array(n*sg*12),I=[],cs=[],sn=[];for(let s=0;s<sg;s++){cs.push(Math.cos(s/sg*TAU));sn.push(Math.sin(s/sg*TAU))}
  for(let k=0;k<n;k++)for(let j=0;j<2;j++)for(let s=0;s<sg;s++){const b=k*3*sg,a=b+j*sg+s,c=b+j*sg+(s+1)%sg;I.push(a,c,c+sg,a,c+sg,a+sg)}
  const g=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(P,3),ca=new THREE.BufferAttribute(C,4);pa.setUsage(THREE.DynamicDrawUsage);ca.setUsage(THREE.DynamicDrawUsage);g.setAttribute("position",pa);g.setAttribute("color",ca);g.setIndex(I);g.setDrawRange(0,0);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:2,toneMapped:false}));m.position.y=o.y||.02;m.frustumCulled=false;m.renderOrder=1;par.add(m);const dim=o.dim||(()=>1),W1=[1,1,1];
  return {m,set(L){let k=0;for(const q of L){if(k===n)break;if(q.a<.004||q.r<=0)continue;const w=q.w||.12,c=q.c||W1,R=[Math.max(0,q.r-w),q.r,q.r+w];for(let j=0;j<3;j++)for(let s=0;s<sg;s++){const i=(k*3+j)*sg+s,x=q.x+R[j]*cs[s],z=q.z+R[j]*sn[s];P[3*i]=x;P[3*i+1]=0;P[3*i+2]=z;C[4*i]=c[0];C[4*i+1]=c[1];C[4*i+2]=c[2];C[4*i+3]=j===1?q.a*dim(x,z):0}k++}
    g.setDrawRange(0,k*2*sg*6);pa.needsUpdate=ca.needsUpdate=true}}}
export function dispose(o){o.traverse(x=>{if(x.geometry)x.geometry.dispose();if(x.material)(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>{for(const k in m)if(m[k]&&m[k].isTexture&&k!=="envMap")m[k].dispose();m.dispose()});if(x.isInstancedMesh)x.dispose()})}
