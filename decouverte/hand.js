/* The visitor's hand on the pendulums. The shape (main.bin) is the generic hand of the WebXR Input Profiles (MIT licence, see main.LICENCE.txt), made finer; the skin, nails,
   creases, veins and relief (peau*.webp) are painted for this page. In the files one unit is one metre. Axes of the hand: fingers +y, back of the hand +z, thumb -x. */
import {THREE,clamp,mix,mesh} from "./kit.js?v=16";
const V=(...a)=>new THREE.Vector3(...a),DEG=Math.PI/180,PAR=[-1,0,1,2,3,0,5,6,7,8,0,10,11,12,13,0,15,16,17,18,0,20,21,22,23,0],F="?v=2";
let files=null;const load=()=>files||(files=Promise.all([fetch("main.bin"+F).then(r=>{if(!r.ok)throw Error("main.bin "+r.status);return r.arrayBuffer()}),...["peau","peau_n","peau_r"].map(n=>new THREE.TextureLoader().loadAsync(n+".webp"+F))]).catch(e=>{files=null;throw e}));
/* angles in degrees: t = thumb [base, middle, tip, spread, turn]; i m a p = the four fingers [knuckle, middle, tip, spread] */
const POSE={pinch:{t:[33.8,-5,-15,34.3,-16.8],i:[56.4,46.7,5,-7.8],m:[57,47,17,-11],a:[50,46,22,-4],p:[44,42,20,2]},open:{t:[27,4,4,30,-14],i:[42,30,8,-5],m:[40,34,14,-6],a:[36,34,16,-1],p:[30,30,14,5]},brush:{t:[16,10,8,14,-6],i:[30,24,10,3],m:[34,26,12,0],a:[36,28,14,-2],p:[34,28,14,-6]}};
const PIN=V(-.016,.0924,-.0753); /* where thumb and first finger meet */
const PADS=V(.259,.935,-.241).normalize(),TIPS=V(.1,-.28,-.96); /* from the thumb to the first finger; where the fingertips point */
/* a sleeve of white cotton: rings along the arm, with folds that press together towards the wrist */
const vn=(()=>{const G=[];let s=9;for(let i=0;i<4096;i++){s=(s*16807)%2147483647;G.push(s/2147483647)}const g=(x,y)=>G[((x&63)+64*(y&63))&4095];return (x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(g(i,j),g(i+1,j),u),mix(g(i,j+1),g(i+1,j+1),u),v)}})();
const weave=()=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.fillStyle="#8080ff";x.fillRect(0,0,128,128);for(let j=0;j<32;j++)for(let i=0;i<32;i++){const o=(i+j)%2;x.fillStyle=o?"rgba(158,128,240,.8)":"rgba(128,158,240,.8)";x.fillRect(i*4,j*4,3,3);x.fillStyle=o?"rgba(98,128,240,.8)":"rgba(128,98,240,.8)";x.fillRect(i*4+2,j*4+2,2,2)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(16,46);t.anisotropy=4;return t};
const sleeve=(L=.95)=>{const nr=190,ns=84,P=[],U=[],I=[],E0=.17,E1=.33,EB=.62,r0=s=>mix(.0385,.0520,clamp(s/.17,0,1))+.004*Math.exp(-(((s-.25)/.07)**2))+.012*clamp((s-.3)/.5,0,1),fold=(a,s)=>{const x=Math.cos(a),y=Math.sin(a);let h=0;const k=clamp(s/.05,0,1),el=Math.exp(-(((s-.25)/.08)**2));/* long soft folds, wrapped slantwise, closer together near the wrist and in the bend of the elbow */const w=s*52*(1-.55*clamp(s/.45,0,1))+1.5*x+1.1*vn(3+x*1.6,5+y*1.6+s*9)*3;h+=(Math.abs(Math.sin(w))**.7-.6)*.0062*k*(.35+.65*vn(20+x*1.3+s*7,9+y*1.3)+.9*el*clamp(.3+y,0,1));h+=(vn(40+x*2.2+s*22,30+y*2.2)-.5)*.0075*k;h+=(vn(11+x*5+s*60,17+y*5)-.5)*.0020*k;return h};
  /* the line in the middle of the arm: forearm, then the elbow turns by EB towards the back of the hand, then the upper arm */
  const mid=[];{let y=0,z=0,ps=0;for(let i=0;i<=600;i++){const s=L*i/600,u=clamp((s-E0)/(E1-E0),0,1),t=EB*u*u*(3-2*u);if(i){y-=(s-ps)*Math.cos(t);z+=(s-ps)*Math.sin(t)}ps=s;mid.push([y,z,t])}}
  for(let i=0;i<=nr;i++){const u=i/nr,s=L*u**1.4,m=mid[Math.round(s/L*600)];for(let j=0;j<=ns;j++){const a=j/ns*Math.PI*2,hem=s<.024?.0007*(1-Math.abs(s-.012)/.012):0,st=Math.abs(s-.0245)<.0022?-.0007:0,r=r0(s)+fold(j===ns?0:a,s)+hem+st,q=r*.86*Math.sin(a);P.push(r*1.06*Math.cos(a),m[0]+q*Math.sin(m[2]),m[1]+q*Math.cos(m[2]));U.push(j/ns,u)}}
  for(let i=0;i<nr;i++)for(let j=0;j<ns;j++){const a=i*(ns+1)+j,b=a+ns+1;I.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<=nr;i++){const a=i*(ns+1),b=a+ns,v=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
  /* the inside: the edge turns in, then a dark lining */
  const li=new THREE.LatheGeometry([[.0388,0],[.0382,.0012],[.0368,.0008],[.0362,-.004],[.0345,-.05]].map(q=>new THREE.Vector2(...q)),ns);li.scale(1.06,1,.86);return [g,li]};
const mixPose=(a,b,k)=>{const o={};for(const q in a)o[q]=a[q].map((v,n)=>v+(b[q][n]-v)*k);return o};

export function hand(then){const G=new THREE.Group(),body=new THREE.Group();G.add(body);G.visible=false;let pose=null,arm=null,bend=()=>{};const st={ready:false,g:G,
  /* pinch: fingers close on the point pt; tilt = lean of the rod, k = 0 open .. 1 closed, the arm comes down from the upper right, a little in front */
  take(pt,tilt,k,sc=5.6){if(!pose)return;pose(mixPose(POSE.open,POSE.pinch,k));bend(ARM.wrist-tilt*.3);B.copy(X1).applyAxisAngle(Y1,-ARM.yaw).applyAxisAngle(Z1,ARM.rise+tilt*(tilt>0?.12:.42)).negate();/* from thumb to finger: to the left */D.set(0,-1,0).applyAxisAngle(Z1,tilt*.35);fit(PADS,TIPS,B,D);set(pt,PIN,sc)},
  /* a loose hand that brushes from right to left: pt is where the fingertips are */
  brush(pt,w,sc=5.6){if(!pose)return;const q=POSE.brush,s=Math.sin(w)*3;pose({t:q.t,i:q.i.map((v,n)=>n<3?v+s:v),m:q.m.map((v,n)=>n<3?v+s*.6:v),a:q.a.map((v,n)=>n<3?v-s*.4:v),p:q.p});bend(.86);B.set(-1,-.12,-.42).normalize();D.set(-.1,-1,-.12);fit(Y1,ZM,B,D);tip(14,Tp);body.updateMatrixWorld(true);set(pt,Tp,sc)},
show(v){G.visible=!!pose&&v}};
  const ARM={yaw:.55,rise:.22,wrist:.72},X1=V(1,0,0),Y1=V(0,1,0),Z1=V(0,0,1),ZM=V(0,0,-1),B=V(),D=V(),Tp=V(),e1=V(),e2=V(),e3=V(),M1=new THREE.Matrix4(),M2=new THREE.Matrix4(),tmp=V();let tip=()=>{};
  /* turn the hand so that its own directions a, b fall on A, B of the scene (a exactly) */
  const base=(m,a,b)=>{e1.copy(a).normalize();e2.copy(b).addScaledVector(e1,-b.dot(e1)).normalize();e3.crossVectors(e1,e2);return m.makeBasis(e1,e2,e3)};
  const fit=(a,b,A,B_)=>{base(M1,a,b).transpose();base(M2,A,B_);G.quaternion.setFromRotationMatrix(M2.multiply(M1))};
  const set=(pt,loc,sc)=>{body.scale.setScalar(sc);G.position.copy(pt).sub(tmp.copy(loc).multiplyScalar(sc).applyQuaternion(G.quaternion))};
  load().then(([buf,map,nor,rou])=>{const [nv,nt,nb]=new Uint32Array(buf,0,4),jt=new Float32Array(buf,16,nb*9);let o=16+nb*36;const get=(T,n)=>{const a=new T(buf,o,n);o+=a.byteLength;return a},pos=get(Int16Array,nv*3),nrm=get(Int16Array,nv*3),uv=get(Uint16Array,nv*2),si=get(Uint8Array,nv*4),sw=get(Uint8Array,nv*4),ix=get(Uint16Array,nt*3);
    const g=new THREE.BufferGeometry(),P=new Float32Array(nv*3);for(let i=0;i<P.length;i++)P[i]=pos[i]/32767*.14;const at=(n,a,k,z)=>g.setAttribute(n,new THREE.BufferAttribute(a,k,z));at("position",P,3);at("normal",nrm,3,true);at("uv",uv,2,true);at("skinIndex",si,4);at("skinWeight",sw,4,true);g.setIndex(new THREE.BufferAttribute(ix,1));
    map.colorSpace=THREE.SRGBColorSpace;for(const t of [map,nor,rou]){t.flipY=false;t.anisotropy=8;t.needsUpdate=true}
    const skin=new THREE.MeshPhysicalMaterial({map,normalMap:nor,roughnessMap:rou,envMapIntensity:.75,sheen:.35,sheenRoughness:.5,sheenColor:new THREE.Color(.9,.42,.3),specularIntensity:.55});skin.normalScale.set(1.1,1.1);
    /* light goes a little way into skin: the edge of the shade is soft and red */
    skin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <lights_physical_pars_fragment>",THREE.ShaderChunk.lights_physical_pars_fragment.replace("vec3 irradiance = dotNL * directLight.color;","float rawNL = dot( geometryNormal, directLight.direction ); vec3 wrapNL = vec3( .42, .16, .10 ); vec3 irradiance = clamp( ( rawNL + wrapNL ) / ( 1. + wrapNL ), 0., 1. ) * directLight.color;"))};
    const J=i=>V(jt[9*i],jt[9*i+1],jt[9*i+2]),ax=[],up=[],bones=[];for(let i=0;i<nb;i++){ax.push(V(jt[9*i+3],jt[9*i+4],jt[9*i+5]).normalize());up.push(V(jt[9*i+6],jt[9*i+7],jt[9*i+8]).normalize());const b=new THREE.Bone(),p=PAR[i];b.position.copy(J(i));if(p>=0){b.position.sub(J(p));bones[p].add(b)}bones.push(b)}
    const m=new THREE.SkinnedMesh(g,skin);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.add(bones[0]);m.bind(new THREE.Skeleton(bones,bones.map((b,i)=>{const q=J(i);return new THREE.Matrix4().makeTranslation(-q.x,-q.y,-q.z)})),new THREE.Matrix4());
    const inn=new THREE.Group(),f=J(11).sub(J(0)).multiplyScalar(2).sub(J(10).sub(J(0))).normalize(),u=up[6].clone().add(up[11]).add(up[16]);u.addScaledVector(f,-u.dot(f)).normalize();inn.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(f,u),f,u)).invert();inn.position.copy(J(0)).negate().applyQuaternion(inn.quaternion);inn.add(m);body.add(inn);
    const [sg,li]=sleeve(),cl=new THREE.MeshStandardMaterial({color:0xd3d2cd,roughness:.9,envMapIntensity:.62,normalMap:weave(),side:THREE.DoubleSide}),lm=new THREE.MeshStandardMaterial({color:0xb9b6ad,roughness:.95,side:THREE.DoubleSide,envMapIntensity:.4});cl.normalScale.set(.5,.5);const A=new THREE.Group();body.add(A);arm=A;mesh(sg,cl,A,[0,-.011,0]);mesh(li,lm,A,[0,-.011,0],false);
    const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),C={i:[6,7,8],m:[11,12,13],a:[16,17,18],p:[21,22,23]},dir=J(2).sub(J(1)).normalize();
    pose=o=>{for(const k in C)C[k].forEach((b,n)=>{q1.setFromAxisAngle(ax[b],-o[k][n]*DEG);if(!n)q1.premultiply(q2.setFromAxisAngle(up[b],o[k][3]*DEG));bones[b].quaternion.copy(q1)});[1,2,3].forEach((b,n)=>{q1.setFromAxisAngle(ax[b],-o.t[n]*DEG);if(!n)q1.premultiply(q2.setFromAxisAngle(up[b],o.t[3]*DEG)).premultiply(q2.setFromAxisAngle(dir,o.t[4]*DEG));bones[b].quaternion.copy(q1)})};
    /* the wrist bends backwards by a radians: the forearm rises behind the hand */
    const side=V().crossVectors(f,u);bend=a=>{bones[25].quaternion.setFromAxisAngle(side,-a);arm.rotation.x=-a};
    /* place of a joint, in the axes of the hand */
    tip=(b,v)=>{v.set(0,0,0);for(let i=b;i>=0;i=PAR[i])v.applyQuaternion(bones[i].quaternion).add(bones[i].position);v.applyQuaternion(inn.quaternion).add(inn.position)};
    st.ready=true;if(then)then(st)}).catch(e=>console.warn("hand:",e.message));
  return st}
