/* Results pages: unpacking of a record and the numbers shown. Same definitions as the lab program (MTJ_SpinDiode_Glass.py) and its report;
   when one of them changes there, change it here and run the comparison (NOTES.md, "Results pages"). No page code in this file. */
export async function unpack(u8){
  const b=new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),n=new DataView(b.buffer).getUint32(0),head=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),z=4+n;
  for(const p of head.parts){if(!p.at)continue;const nf=p.f.length,nh=p.H.length,N=nf*nh;p.V=p.at.map((o,a)=>{const v=new Float32Array(N),s=p.sc[a],lo=z+o,hi=lo+N;for(let i=0;i<nf;i++){let q=0;for(let j=0;j<nh;j++){const k=i*nh+j;q=(q+b[lo+k]+(b[hi+k]<<8))&65535;const x=q>32767?q-65536:q;v[k]=x===-32768?NaN:x*s}}return v});delete p.at;delete p.sc}
  return head}

const ok=isFinite,sgn=Math.sign;
export const BB_LOBE=.25;
const clean=(f,v)=>{const F=[],V=[];for(let i=0;i<v.length;i++)if(ok(v[i])){F.push(f[i]);V.push(v[i])}return [F,V]};
const amax=(v,a=0,b=v.length)=>{let m=0;for(let i=a;i<b;i++)m=Math.max(m,Math.abs(v[i]));return m};
/* largest peak of |V| that falls below half of its height on both sides; a hump (quality factor under 2) is not a resonance */
export function resonance(f0,v0){const [f,v]=clean(f0,v0),n=v.length;if(n<8)return null;const a=v.map(Math.abs),pk=[];
  for(let i=1;i<n-1;i++)if(a[i]>=a[i-1]&&a[i]>a[i+1])pk.push(i);pk.sort((x,y)=>a[y]-a[x]);
  for(const i of pk.slice(0,12)){const s=sgn(v[i]),y=k=>s*v[k],h=y(i)/2;let l=i,r=i;while(l>0&&y(l)>h)l--;while(r<n-1&&y(r)>h)r++;
    if(y(l)>h||y(r)>h)continue;let top=-1e9;for(let k=l;k<=r;k++)top=Math.max(top,y(k));if(top>y(i))continue;
    const fl=f[l]+(h-y(l))/(y(l+1)-y(l))*(f[l+1]-f[l]),fr=f[r-1]+(y(r-1)-h)/(y(r-1)-y(r))*(f[r]-f[r-1]);
    if(fr-fl<f[i]/2)return {f:f[i],v:v[i],f1:fl,f2:fr,width:fr-fl}}
  return null}
/* broadband (S. Panigrahy, U. Ebels et al.): V keeps one sign between two lobes of opposite sign, each at least a quarter of the largest |V| */
export function window2(f0,v0){const [f,v]=clean(f0,v0),n=v.length;if(n<8)return null;const vm=amax(v);if(vm<.05)return null;
  const dead=Math.max(.01*vm,.005),sg=v.map(x=>x>dead?1:x<-dead?-1:0),R=[];let k=0;
  while(k<n){if(!sg[k]){k++;continue}let e=k,gap=0,j=k+1;while(j<n&&sg[j]!==-sg[k]&&gap<=2){gap=sg[j]===0?gap+1:0;if(sg[j])e=j;j++}R.push([k,e,sg[k]]);k=e+1}
  let out=null;for(let q=1;q<R.length-1;q++){const [a,b,c]=[R[q-1],R[q],R[q+1]];if(a[2]!==-b[2]||c[2]!==-b[2])continue;const la=amax(v,a[0],a[1]+1),lc=amax(v,c[0],c[1]+1);if(Math.min(la,lc)<BB_LOBE*vm)continue;
    const w=v.slice(b[0],b[1]+1).map(Math.abs),u=w.length>4?w.slice(1,-1):w,d={f1:f[b[0]],f2:f[b[1]],sign:b[2],mean:b[2]*w.reduce((x,y)=>x+y,0)/w.length,low:b[2]*Math.min(...u),peak:b[2]*Math.max(...w),lobe1:-b[2]*la,lobe2:-b[2]*lc};d.width=d.f2-d.f1;if(!out||d.width>out.width)out=d}
  return out}
/* band of one sign that stays above a quarter of its largest value, whatever is around it */
export function oneSign(f0,v0){const [f,v]=clean(f0,v0),n=v.length;if(n<8)return null;const vm=amax(v);if(vm<.05)return null;let out=null,b=0;
  for(let e=1;e<=n;e++){if(e<n&&sgn(v[e])===sgn(v[b]))continue;const s=sgn(v[b]),mx=amax(v,b,e);
    let i=b;while(i<e){if(Math.abs(v[i])<.25*mx){i++;continue}let j=i;while(j<e&&Math.abs(v[j])>=.25*mx)j++;
      if(j-i>=3){const w=v.slice(i,j).map(Math.abs),d={f1:f[i],f2:f[j-1],sign:s,mean:s*w.reduce((x,y)=>x+y,0)/w.length,low:s*Math.min(...w),peak:s*Math.max(...w)};d.width=d.f2-d.f1;if(!out||d.width*Math.abs(d.mean)>out.width*Math.abs(out.mean))out=d}i=j}
    b=e}
  return out}
export const FIND={res:resonance,bb:window2,one:oneSign};
export const col=(p,a,j)=>{const nf=p.f.length,nh=p.H.length,o=new Array(nf);for(let i=0;i<nf;i++)o[i]=p.V[a][i*nh+j];return o};
export const score={res:h=>Math.abs(h.v),bb:h=>h.width*Math.abs(h.mean),one:h=>h.width*Math.abs(h.mean)};
/* best point of each kind at one angle; it must also be seen at a neighbouring field, so that a jump during one spectrum does not count */
export function bestOf(p,a){const H=p.H,n=H.length,f=p.f,C=H.map((_,j)=>col(p,a,j)),near=j=>[j-1,j+1].filter(q=>q>=0&&q<n),o={angle:p.ang[a],part:p,a,res:null,bb:null,one:null};
  const R=C.map(v=>resonance(f,v));
  for(const j of H.map((_,j)=>j).filter(j=>R[j]).sort((x,y)=>Math.abs(R[y].v)-Math.abs(R[x].v))){const r=R[j];
    if(near(j).some(q=>{const d=.2+.03*Math.abs(H[q]-H[j]);let m=-1e9;f.forEach((x,i)=>{if(x>=r.f-d&&x<=r.f+d&&ok(C[q][i]))m=Math.max(m,sgn(r.v)*C[q][i])});return m>.3*Math.abs(r.v)})){o.res={...r,j,H:H[j]};break}}
  for(const k of ["bb","one"]){const S=C.map(v=>FIND[k](f,v));S.forEach((w,j)=>{if(!w)return;if(near(j).some(q=>{const x=S[q];return x&&x.sign===w.sign&&Math.min(w.f2,x.f2)-Math.max(w.f1,x.f1)>.5*w.width})&&(!o[k]||score[k](w)>score[k](o[k])))o[k]={...w,j,H:H[j]}})}
  let t=0;for(const x of p.V[a])if(ok(x))t=Math.max(t,Math.abs(x));o.top=t;return o}
/* all angles of the map(s) of a procedure and the best of each kind */
export function analyse(maps){const A=maps.flatMap(p=>p.ang.map((_,a)=>bestOf(p,a))).sort((x,y)=>x.angle-y.angle),B={angles:A};for(const k in FIND)B[k]=A.reduce((b,q)=>q[k]&&(!b||score[k](q[k])>score[k](b[k]))?q:b,null);return B}

/* index ranges of a field sweep, one per direction; the turning point belongs to both */
export function legs(H){const n=H.length,all=H.map((_,i)=>i);if(n<3)return [all];const s=[];for(let i=1;i<n;i++)s.push(H[i]-H[i-1]<0?-1:1);const out=[];let a=0;for(let c=1;c<=n-1;c++)if(c===n-1||s[c]!==s[c-1]){if(c-a>=2)out.push(all.slice(a,c+1));a=c}return out.length?out:[all]}
export const upAt=(H,i)=>{const g=legs(H).find(g=>g.includes(i));return !g||g.length<2||H[g[g.length-1]]>=H[g[0]]};
export function pct(v,q){const s=v.filter(x=>x!=null&&ok(x)).sort((a,b)=>a-b);if(!s.length)return NaN;const k=(s.length-1)*q/100,i=Math.floor(k);return s[i]+(k-i)*((s[i+1]??s[i])-s[i])}
/* change of R with the numbers of the report: 2 and 98 % of all values */
export function rhNum(R){const g=R.filter(x=>x!=null&&ok(x));if(g.length<5)return null;const lo=pct(g,2),hi=pct(g,98);return {lo,hi,tmr:100*(hi-lo)/lo}}
/* zero-field resistance and current responsivity: cubic fit of I(V) within ±300 mV */
export function ivFit(I,V){const x=[],y=[];V.forEach((v,k)=>{if(Math.abs(v)<=300){x.push(v/300);y.push(I[k])}});const n=x.length;if(n<10)return null;
  const S=(p,w)=>{let s=0;for(let k=0;k<n;k++)s+=x[k]**p*(w?w[k]:1);return s},M=[0,1,2,3].map(r=>[0,1,2,3].map(c=>S(r+c))),B=[0,1,2,3].map(r=>S(r,y)),A=M.map((r,i)=>[...r,...[0,1,2,3].map(c=>+(c===i))]);
  for(let i=0;i<4;i++){let p=i;for(let r=i+1;r<4;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];const d=A[i][i];A[i]=A[i].map(z=>z/d);for(let r=0;r<4;r++)if(r!==i){const q=A[r][i];A[r]=A[r].map((z,c)=>z-q*A[i][c])}}
  const inv=A.map(r=>r.slice(4)),c=inv.map(r=>r.reduce((s,z,k)=>s+z*B[k],0));let e=0;for(let k=0;k<n;k++)e+=(y[k]-c[0]-c[1]*x[k]-c[2]*x[k]**2-c[3]*x[k]**3)**2;
  const g=c[1]/300*1e-3,q=c[2]/300**2;                                             /* g in A/V, q in uA/mV2 = A/V2 */
  return {R0:1/g,RI:1e3*q/g,dRI:1e3*Math.sqrt(inv[2][2]*e/(n-4))/300**2/Math.abs(g)}}
/* absorbed part of the incident power for a resistive load on a 50 ohm line */
export const absorbed=R=>4*50*R/(50+R)**2;
