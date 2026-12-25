/* Home-screen app on an iPhone (iOS 26 and later, opaque status bar). iOS lays the page out as if it had the whole screen, status bar included, and
   reports a top safe area of 0. The frame that carries everything "fixed" is then one status bar taller than what can be seen, and it slides: near the
   top of a page its lower end is off the screen (tab bar cut), after scrolling down its upper end is under the clock. Safari tabs and other phones are
   not concerned: nothing is set there.
   This file measures the hidden part and gives it to the styles:
     --sat  free space to leave at the top of a fixed box      (else env(safe-area-inset-top))
     --sab  free space to leave at the bottom of a fixed box   (else env(safe-area-inset-bottom))
     --fk   height hidden below the screen                     (else unset)
     --fh   full height of the frame, for boxes that cover it  (else unset)
   window.FIT.h is the height that can be seen. Five quick taps on the hub's name show the measurements. */
(function(){
"use strict";
const R=document.documentElement,V=window.visualViewport,F=window.FIT={on:false,t:0,k:0,get h(){return F.on?F.see:innerHeight}};
const app=navigator.standalone===true||(navigator.standalone===false&&matchMedia("(display-mode:standalone)").matches);
const pr=document.createElement("div");pr.setAttribute("aria-hidden","true");pr.style.cssText="position:fixed;left:0;top:0;bottom:0;width:0;visibility:hidden;pointer-events:none;box-sizing:border-box;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)";
const typing=()=>/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||"");
/* height of the status bar by screen height, only used when iOS does not say how much can be seen */
const BAR={812:50,844:47,852:59,874:62,896:48,912:68,926:47,932:59,956:62};
let bar=0,how="",last="",tm=0,q=0,re=0,rn=0;
function measure(){
  if(!pr.isConnected)R.appendChild(pr);
  const H=pr.offsetHeight,cs=getComputedStyle(pr),et=parseFloat(cs.paddingTop)||0,eb=parseFloat(cs.paddingBottom)||0,vh=V?V.height:innerHeight,up=innerHeight>innerWidth;
  F.H=H;F.et=et;F.eb=eb;
  if(V&&V.scale>1.02)return false;
  if(!up||et>=1||H<Math.max(screen.width,screen.height)-1){how="";bar=0;return true}
  const d=H-vh;
  if(d>=15&&d<=80&&!(typing()&&!bar)){bar=d;how="seen"}
  else if(d>80)return false; /* keyboard open: keep the last values */
  else if(eb>0&&how!=="seen"){bar=BAR[Math.max(screen.width,screen.height)]||(H>800?59:20);how="table"}
  else if(d<15&&how==="seen"&&!typing()){how="";bar=0}
  return true}
function calc(){
  /* a moment without a usable reading (page change, turning the phone, keyboard): look again shortly after */
  if(!measure()){if(!typing()&&rn<20){rn++;clearTimeout(re);re=setTimeout(now,250)}return}rn=0;let t=0,k=0;
  if(bar){if(how==="seen"){t=Math.max(0,Math.min(bar,V.offsetTop));k=bar-t}else{const s=window.scrollY;k=Math.max(0,Math.min(bar,bar-s));t=s>0?bar:0}}
  F.on=bar>0;F.t=Math.round(t);F.k=Math.round(k);F.see=F.H-bar;F.how=how}
/* while the page moves only the bars in view follow; everything else gets the values when it has stopped */
function near(){for(const e of document.querySelectorAll(".tabbar,#mini")){if(F.on){e.style.setProperty("--fk",F.k+"px");e.style.setProperty("--sat",F.t+"px")}else{e.style.removeProperty("--fk");e.style.removeProperty("--sat")}}}
function all(){const s=F.on?[F.t,F.k,F.H].join():"";if(s===last)return;last=s;R.classList.toggle("fit",F.on);const P={"--sat":F.t+"px","--sab":`calc(env(safe-area-inset-bottom,0px) + ${F.k}px)`,"--fk":F.k+"px","--fh":F.H+"px"};
  for(const k in P)F.on?R.style.setProperty(k,P[k]):R.style.removeProperty(k);dispatchEvent(new Event("fit"))}
function now(){calc();near();all()}
function moving(){if(q)return;q=requestAnimationFrame(()=>{q=0;const t=F.t,k=F.k,o=F.on;calc();if(t!==F.t||k!==F.k||o!==F.on)near();clearTimeout(tm);tm=setTimeout(now,90)})}
F.now=now;
if(app){now();for(const ms of [120,500,1200])setTimeout(now,ms);
  addEventListener("scroll",moving,{passive:true});addEventListener("resize",now);addEventListener("pageshow",now);addEventListener("orientationchange",()=>setTimeout(now,300));addEventListener("focusout",()=>setTimeout(now,350));document.addEventListener("DOMContentLoaded",now);
  if(V){V.addEventListener("scroll",moving);V.addEventListener("resize",now)}}
/* the measurements, to compare a phone with this file */
let n=0,t0=0;document.addEventListener("click",e=>{if(!e.target.closest||!e.target.closest(".brand,.thh .b"))return;const t=Date.now();n=t-t0<700?n+1:1;t0=t;if(n<5)return;n=0;calc();
  const u=x=>{const d=document.createElement("div");d.style.cssText=`position:absolute;visibility:hidden;height:${x}`;document.body.appendChild(d);const h=d.offsetHeight;d.remove();return h},o=document.createElement("pre");
  o.textContent=["app "+app+"  fit "+(F.how||"none")+"  t "+F.t+"  k "+F.k,"screen "+screen.width+"x"+screen.height+"  frame "+F.H+"  inner "+innerHeight,"seen "+(V?V.height.toFixed(0)+" at "+V.offsetTop.toFixed(0)+", page "+V.pageTop.toFixed(0):"?")+"  scroll "+scrollY.toFixed(0),"dvh "+u("100dvh")+"  svh "+u("100svh")+"  lvh "+u("100lvh"),"safe "+F.et+" / "+F.eb,(navigator.userAgent.match(/OS [\d_]+|Version\/[\d.]+/g)||[]).join(" ")].join("\n");
  o.style.cssText="position:fixed;z-index:3000;left:16px;right:16px;top:38%;margin:0;padding:14px 16px;border-radius:12px;background:#15171c;color:#fff;font:14px/1.6 ui-monospace,Menlo,monospace;white-space:pre-wrap";o.onclick=()=>o.remove();document.body.appendChild(o);setTimeout(()=>o.remove(),20000)});
})();
