/* Spin-diode figures of merit per device, read from the measurement files (.nc) inside the browser. Loaded only when someone picks files.
   Nothing but the few numbers returned here leaves this module. Definitions: see NOTES.md, "Spin-diode numbers". */
let H5=null,FS=null;
async function ready(){if(H5)return;H5=await import("https://cdn.jsdelivr.net/npm/h5wasm@0.11.1/dist/esm/hdf5_hl.js");FS=(await H5.ready).FS}
export const PREF=-5,PTOL=1.1;
/* VB01-23 die and device from the path: .../VB01-23-DM/C5J1/VB01-23_DM_C5J1_RF_....nc and the older VB01_DM_G5J1_RF_... */
/* files saved under a wrong die name: checked against R(H) */
const FIX={"VB01_DM_A2J1_RF_2026-09-25_14-41-25.nc":{die:"EN",dev:"A2J1"}};
export function devOf(path){const b=path.split(/[\\/]/).pop();if(FIX[b])return {...FIX[b]};if(!/VB01/i.test(path))return null;
  const m=b.match(/(?:^|[_-])([A-I])(\d)[_-]?J(\d)(?=[_.-])/i)||path.match(/[\\/]([A-I])(\d)[_-]?J(\d)[\\/]/i);
  const d=b.match(/VB01(?:-23)?[_-](EN|DM|IO|IN|FN)[_-]/i)||path.match(/VB01(?:-23)?[_-](EN|DM|IO|IN|FN)(?=[\\/_-])/i);
  return m&&d?{die:d[1].toUpperCase(),dev:(m[1]+m[2]+"J"+m[3]).toUpperCase()}:null}
export function analyse(V,F,H,A,P,shape){
  const [na,nf,np,nh]=shape,out=[];
  for(let p=0;p<np;p++){const dBm=10*Math.log10(P[p]);if(!(Math.abs(dBm-PREF)<PTOL))continue;
    const s={P:P[p],m:0,z:0,nz:0,bb:null};
    for(let a=0;a<na;a++)for(let j=0;j<nh;j++){const L=new Array(nf);let n=0;
      for(let i=0;i<nf;i++){const x=Number(V[((a*nf+i)*np+p)*nh+j])*1e3;if(isFinite(x)&&Math.abs(x)<500){L[i]=x;n++}else L[i]=NaN}
      if(n<nf*.6)continue;
      const G=L.filter(isFinite).sort((x,y)=>x-y),med=Math.abs(G[G.length>>1]);let mx=0,im=0;
      /* a maximum needs a neighbour in frequency of the same sign and at least 40 % of it: single bad points are left out */
      for(let i=0;i<nf;i++){const x=L[i],ax=Math.abs(x);if(ax>mx&&[L[i-1],L[i+1]].some(y=>y*x>0&&Math.abs(y)>=.4*ax)){mx=ax;im=i}}
      if(!mx)continue;
      /* flat background over the whole band (|median| above half the maximum) is not a rectification peak */
      if(med<=.5*mx){if(mx>s.m){s.m=mx;s.mc=[A[a],H[j],F[im]/1e9]}
        if(Math.abs(H[j])<=5){s.nz=1;if(mx>s.z){s.z=mx;s.zc=[A[a],H[j],F[im]/1e9]}}}
      if(nf<20)continue;
      const S=L.map((x,i)=>{const w=[L[i-1],x,L[i+1]].filter(isFinite);return w.length?w.reduce((q,r)=>q+r,0)/w.length:0}),R=[];let b=0;
      for(let i=1;i<=nf;i++)if(i===nf||Math.sign(S[i])!==Math.sign(S[b])){let pk=0,su=0;for(let k=b;k<i;k++){pk=Math.max(pk,Math.abs(S[k]));su+=S[k]}R.push({b,e:i-1,pk,mean:su/(i-b)});b=i}
      const top=Math.max(...R.map(r=>r.pk));
      for(let k=1;k<R.length-1;k++){const r=R[k],w=(F[r.e]-F[r.b])/1e9;
        if(w<.5||Math.abs(r.mean)<.2||R[k-1].pk<.25*top||R[k+1].pk<.25*top)continue;
        const c={w,f1:F[r.b]/1e9,f2:F[r.e]/1e9,m:r.mean,a:A[a],H:H[j]};if(better(c,s.bb))s.bb=c}}
    if(s.m>.3)out.push(s)}
  return out}
/* windows of 1 GHz or more first, then width x mean voltage */
export const better=(a,b)=>!b||((a.w>=1)!==(b.w>=1)?a.w>=1:a.w*Math.abs(a.m)>b.w*Math.abs(b.m));
const r2=x=>+(+x).toFixed(2);
export async function readFile(name,u8){await ready();FS.writeFile("sd.nc",u8);const f=new H5.File("sd.nc","r");
  try{const num=n=>{const d=f.get(n);return d&&d.shape?Array.from(d.value,Number):null};const v=f.get("voltage"),F=num("frequency"),H=num("field"),A=num("angle"),P=num("power");
    if(!v||!v.shape||v.shape.length!==4||!F||!H||!A||!P)return null;
    const L=analyse(v.value,F,H,A,P,v.shape);if(!L.length)return null;
    const s=L.reduce((x,y)=>y.m>x.m?y:x);const o={P:+s.P.toFixed(4),m:r2(s.m),mc:s.mc.map(r2),d:(name.match(/\d{4}-\d\d-\d\d/)||[""])[0]};
    if(s.nz&&s.z){o.z=r2(s.z);o.zc=s.zc.map(r2)}if(s.bb)o.bb=Object.fromEntries(Object.entries(s.bb).map(([k,x])=>[k,r2(x)]));return o}
  finally{f.close();try{FS.unlink("sd.nc")}catch(e){}}}
