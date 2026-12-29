/* Results pages of the spin-diode devices: reads the measurement files (.nc) inside the browser and packs one procedure into one record.
   Loaded only when someone adds measurements. Used by results.js; format and grouping: NOTES.md, "Results pages". */
let H5=null,FS=null;
export async function ready(mod){if(H5)return;H5=mod||await import("https://cdn.jsdelivr.net/npm/h5wasm@0.11.1/dist/esm/hdf5_hl.js");FS=(await H5.ready).FS}

/* start of a measurement, from its name */
export const stamp=n=>(n.match(/_(\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d)\.nc$/)||[])[1]||null;
export const secs=s=>{const m=s.match(/(\d+)-(\d+)-(\d+)_(\d+)-(\d+)-(\d+)/).slice(1).map(Number);return Date.UTC(m[0],m[1]-1,m[2],m[3],m[4],m[5])/1000};
const STAGE={rh1:0,iv:1,map:2,map1:3,h0:4,rh2:5};
const fin=x=>typeof x==="number"&&isFinite(x);
const r1=x=>fin(x)?+x.toPrecision(5):null;

/* one file -> one part {stage,file,d,...}; null when there is nothing in it */
export function readPart(name,u8){
  const path="res_in.nc";FS.writeFile(path,u8);const f=new H5.File(path,"r");
  try{
    const has=n=>f.keys().includes(n),num=n=>{if(!has(n))return null;const d=f.get(n);const v=d.value;return v==null?null:typeof v==="number"?[v]:Array.from(v,Number)};
    const at=k=>{const a=f.attrs[k];return a?a.value:null};
    const d=stamp(name),base={file:name,d};
    if(has("state_approach")){                                                    /* I-V, one curve per field state */
      const I=num("current"),V=num("voltage"),ap=num("state_approach"),me=num("state_measure")||ap.map(()=>0),n=I.length/ap.length,S=[];
      for(let k=0;k<ap.length;k++){const i=[],v=[];for(let j=0;j<n;j++){const a=I[k*n+j],b=V[k*n+j];if(fin(a)&&fin(b)&&Math.abs(a)<1&&Math.abs(b)<1e3){i.push(+(a*1e6).toPrecision(6));v.push(+(b*1e3).toPrecision(6))}}
        if(i.length>=3)S.push({ap:fin(ap[k])?ap[k]:null,me:fin(me[k])?me[k]:null,I:i,V:v})}
      return S.length?{stage:"iv",...base,S}:null}
    const H=num("field"),A=num("angle");if(!H||!A||!H.length)return null;
    let st=String(at("SETTINGS.sp_stage")||"");if(/^wt/.test(st))return null;
    const rhOnly=Number(at("SETTINGS.rh_curve_only"))===1||/_RH_/.test(name);
    const R=num("resistance"),na=A.length,nh=H.length,RR=a=>R&&R.length===na*nh?R.slice(a*nh,a*nh+nh).map(x=>x>0&&x<1e8?r1(x):null):Array(nh).fill(null);
    if(rhOnly||!has("voltage")){const ang=[],Rs=[];for(let a=0;a<na;a++){const r=RR(a);if(r.filter(fin).length>4){ang.push(A[a]);Rs.push(r)}}
      return ang.length?{stage:STAGE[st]!=null?st:"rh",...base,ang,H:H.map(r1),R:Rs}:null}
    const vd=f.get("voltage"),sh=vd.shape,F=num("frequency"),P=num("power");if(sh.length!==4||!F||!P||F.length<3)return null;
    const [,nf,np]=sh,V=vd.value;
    /* the power closest to -5 dBm at the device (older files hold a power sweep) */
    let ip=0;const off=p=>Math.abs(10*Math.log10(P[p])+5);for(let p=1;p<np;p++)if(off(p)<off(ip))ip=p;
    const ang=[],Rs=[],Vs=[];let part=0;
    for(let a=0;a<na;a++){const v=new Float64Array(nf*nh);let ok=0;for(let i=0;i<nf;i++)for(let j=0;j<nh;j++){const x=Number(V[((a*nf+i)*np+ip)*nh+j]);if(isFinite(x)&&Math.abs(x)<=.5&&x!==0){v[i*nh+j]=x*1e3;ok++}else v[i*nh+j]=x===0?0:NaN}
      for(let j=0;j<nh;j++){let z=1;for(let i=0;i<nf&&z;i++)if(v[i*nh+j]!==0)z=0;if(z){part=1;for(let i=0;i<nf;i++)v[i*nh+j]=NaN}}      /* a field that was not reached */
      if(ok>nf*nh*.02){ang.push(A[a]);Rs.push(RR(a));Vs.push(v)}}
    if(!ang.length)return null;
    if(STAGE[st]==null)st=nh<=8&&H.some(h=>Math.abs(h)<=5)?"h0":nh>=8?"map":"";if(!st)return null;
    return {stage:st,...base,...(part?{part}:{}),ang,H:H.map(r1),f:F.map(x=>+(x/1e9).toPrecision(7)),P:+P[ip].toPrecision(6),R:Rs,V:Vs}}
  finally{f.close();try{FS.unlink(path)}catch(e){}}}

/* parts of one device, in time order -> procedures. A new one starts with a first R(H) check, with a step that comes again, or after 8 hours. Procedures without a map are left out. */
export function group(parts){
  const L=[...parts].sort((a,b)=>secs(a.d)-secs(b.d)),G=[];let g=null,last=null;
  for(const p of L){const o=STAGE[p.stage],t=secs(p.d);let nw=!g||t-last.t>8*3600;
    if(!nw){if(p.stage==="rh")nw=g.some(x=>x.stage==="map"||x.stage==="map1"||x.stage==="rh");else if(last.p.stage==="rh")nw=false;else nw=o<=STAGE[last.p.stage]}
    if(!nw&&p.stage==="rh"&&g.length)nw=true;
    if(nw){g=[];G.push(g)}g.push(p);last={t,p}}
  return G.filter(g=>g.some(x=>x.stage==="map"||x.stage==="map1"))}

/* ---------- packing: a JSON head and the maps as 16-bit numbers (difference to the next field, low and high bytes apart), gzip ---------- */
async function gz(u8){return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer())}
export async function pack(dev,parts){
  const bins=[];let off=0;const head={v:1,dev,start:parts.reduce((a,p)=>p.d<a?p.d:a,parts[0].d),parts:parts.map(p=>{if(!p.V)return p;const {V,...q}=p,nh=p.H.length,nf=p.f.length;
    q.sc=[];q.at=[];for(const v of V){let mx=0;for(const x of v)if(Math.abs(x)>mx)mx=Math.abs(x);const sc=Math.max(mx/32000,p.stage==="h0"?1e-4:1e-3),n=nf*nh,B=new Uint8Array(2*n);
      for(let i=0;i<nf;i++){let pr=0;for(let j=0;j<nh;j++){const x=v[i*nh+j],q0=isFinite(x)?Math.round(x/sc):-32768,dl=(q0-pr)&65535,k=i*nh+j;pr=q0;B[k]=dl&255;B[n+k]=dl>>8}}
      q.sc.push(+sc.toPrecision(6));q.at.push(off);bins.push(B);off+=2*n}return q})};
  const h=new TextEncoder().encode(JSON.stringify(head)),out=new Uint8Array(4+h.length+off);new DataView(out.buffer).setUint32(0,h.length);out.set(h,4);let o=4+h.length;for(const b of bins){out.set(b,o);o+=b.length}
  return gz(out)}
