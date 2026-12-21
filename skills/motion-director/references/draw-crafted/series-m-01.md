# Cutroom drawings · series-m-01

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### M1 · Whiteboard explanation

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Whiteboard dry-erase explainer: pure #FBFAF7 board, #1B1B1B double-pass marker & single #E5432B accent
// Strict spec fidelity: no gradients, no shadows, no glow, no 3D, no particles, deterministic mulberry32 jitter
bg('#FBFAF7')
const INK='#1B1B1B',RED='#E5432B',FONT='KaiTi, STKaiti, "Kaiti SC", "PingFang SC", "Microsoft YaHei", sans-serif'
function mulberry(seed){
 let a=seed>>>0
 return ()=>{a|=0;a=(a+0x6D2B79F5)|0;let t0=Math.imul(a^(a>>>15),1|a);t0=(t0+Math.imul(t0^(t0>>>7),61|t0))^t0;return ((t0^(t0>>>14))>>>0)/4294967296}
}
// Subtle dry-erase wipe streaks across the whiteboard (width 20-45px logical = 40-90px at 1920, alpha 0.03-0.055)
const wRng=mulberry(104729)
c.save()
c.lineCap='round'
for(let i=0;i<9;i++){
 const sx=40+wRng()*220,sy=55+i*52+(wRng()-.5)*28
 const ex=sx+260+wRng()*460,ey=sy+(wRng()-.5)*36
 const cx=(sx+ex)*.5,cy=(sy+ey)*.5+(wRng()-.5)*22
 c.strokeStyle='rgba(120,124,132,'+(0.032+wRng()*0.024).toFixed(3)+')'
 c.lineWidth=22+wRng()*22
 c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(cx,cy,ex,ey);c.stroke()
}
c.restore()
// Deterministic point-jitter helper (±1.25px in 960 space = ±2.5px at 1920)
function jitterPts(pts,seed,amp=1.25){
 const r=mulberry(seed)
 return pts.map(([x,y],i)=>{
  const jx=(r()-.5)*2*amp,jy=(r()-.5)*2*amp
  return [x+jx,y+jy]
 })
}
// Build polyline arc lengths for smooth progress sampling
function buildStroke(pts,seed,col=INK,amp=1.25){
 const jp=jitterPts(pts,seed,amp),lens=[0]
 for(let i=1;i<jp.length;i++)lens.push(lens[i-1]+Math.hypot(jp[i][0]-jp[i-1][0],jp[i][1]-jp[i-1][1]))
 return {pts:jp,lens,total:lens[lens.length-1]||1,col}
}
// Double-pass dry-erase marker rendering: pass 1 (5px, 0.93), pass 2 (2.75px, 0.55, offset ±0.75px)
function drawMarkerStroke(st,prog,seedOff=0){
 const p=ease(clamp(prog))
 if(p<=0)return null
 const target=st.total*p,pts=st.pts,lens=st.lens
 const drawn=[pts[0]]
 let tip=pts[0]
 for(let i=1;i<pts.length;i++){
  if(lens[i]<=target){drawn.push(pts[i]);tip=pts[i]}
  else{
   const seg=(target-lens[i-1])/Math.max(1e-4,lens[i]-lens[i-1])
   tip=[pts[i-1][0]+(pts[i][0]-pts[i-1][0])*seg,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*seg]
   drawn.push(tip);break
  }
 }
 if(drawn.length<2)return tip
 const r2=mulberry(9901+seedOff)
 const ox=(r2()-.5)*1.5,oy=(r2()-.5)*1.5
 c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=st.col
 // Pass 1: primary nib ink
 c.globalAlpha=.93;c.lineWidth=5
 c.beginPath();drawn.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
 // Pass 2: secondary fibrous streak offset
 c.globalAlpha=.55;c.lineWidth=2.75
 c.beginPath();drawn.forEach(([x,y],i)=>i?c.lineTo(x+ox,y+oy):c.moveTo(x+ox,y+oy));c.stroke()
 c.restore()
 return tip
}
// Handwritten marker text with strokeText (3.5% font size) + fillText, revealed left-to-right with active tip
function drawMarkerText(str,x,y,size,col,prog,align='center'){
 const p=ease(clamp(prog))
 if(p<=0)return null
 c.save()
 c.font='700 '+size+'px '+FONT
 c.textAlign=align;c.textBaseline='middle'
 const w=c.measureText(str).width
 const left=align==='center'?x-w/2:align==='right'?x-w:x
 const clipW=(w+16)*p
 c.beginPath();c.rect(left-8,y-size*.78,clipW,size*1.56);c.clip()
 c.lineJoin='round';c.lineCap='round'
 c.strokeStyle=col;c.lineWidth=Math.max(1.1,size*.035)
 c.strokeText(str,x,y)
 c.fillStyle=col;c.fillText(str,x,y)
 c.restore()
 const tipX=left+w*p,tipY=y+size*.18*sin(p*pi*7)
 return [tipX,tipY]
}
// 1. Title underline (red, slightly arched hand-drawn stroke)
const uPts=[]
for(let i=0;i<=28;i++){const k=i/28;uPts.push([296+k*368,113+sin(k*pi)*4-sin(k*pi*3)*1.2])}
const sUnderline=buildStroke(uPts,101,RED,1.1)
// 2. Polar cloud-brain: r = R * (1 + 0.11 * |sin(3.5 * theta)|), centered left at (250, 266)
const bPts=[]
for(let i=0;i<=96;i++){
 const th=(i/96)*pi*2-pi*.65
 const rx=104*(1+0.11*Math.abs(sin(3.5*th))),ry=78*(1+0.11*Math.abs(sin(3.5*th)))
 bPts.push([252+cos(th)*rx,266+sin(th)*ry])
}
const sBrain=buildStroke(bPts,202,INK,1.35)
// Inner cerebral wave folds inside the cloud-brain
const foldDefs=[
 [[184,242],[204,228],[226,244],[248,230],[272,246],[296,232],[318,244]],
 [[174,274],[198,260],[222,276],[248,262],[276,278],[302,262],[326,274]],
 [[196,304],[220,294],[246,308],[274,294],[302,305]],
 [[246,204],[252,226],[244,252],[252,280],[246,312]]
]
const sFolds=foldDefs.map((pts,idx)=>{
 const dense=[]
 for(let i=0;i<pts.length-1;i++){
  for(let k=0;k<6;k++){
   const f=k/6;dense.push([pts[i][0]+(pts[i+1][0]-pts[i][0])*f,pts[i][1]+(pts[i+1][1]-pts[i][1])*f])
  }
 }
 dense.push(pts[pts.length-1])
 return buildStroke(dense,300+idx*17,INK,1.15)
})
// 3. Hand-drawn whiteboard marker figure ("Harness") on right around (702, 264)
const headPts=[]
for(let i=0;i<=36;i++){const th=(i/36)*pi*2-pi*.5;headPts.push([702+cos(th)*28,194+sin(th)*27])}
const sHead=buildStroke(headPts,401,INK,1.2)
const sTorso=buildStroke([[702,222],[701,246],[703,274],[700,302]],402,INK,1.15)
const sArmL=buildStroke([[701,242],[668,248],[638,238],[618,224]],403,INK,1.2)
const handLPts=[];for(let i=0;i<=20;i++){const th=i/20*pi*2;handLPts.push([612+cos(th)*9,220+sin(th)*9])}
const sHandL=buildStroke(handLPts,404,INK,.9)
const sArmR=buildStroke([[702,242],[738,244],[770,234],[792,216]],405,INK,1.2)
const handRPts=[];for(let i=0;i<=20;i++){const th=i/20*pi*2;handRPts.push([798+cos(th)*9,212+sin(th)*9])}
const sHandR=buildStroke(handRPts,406,INK,.9)
const sLegL=buildStroke([[700,302],[684,334],[668,368],[654,370]],407,INK,1.2)
const sLegR=buildStroke([[701,302],[720,334],[738,368],[752,370]],408,INK,1.2)
// 4. Curved red accent arrow connecting brain to figure, arrowhead aligned to end tangent
const arrPts=[]
for(let i=0;i<=32;i++){
 const k=i/32,ax=374+k*214,ay=264-sin(k*pi)*56
 arrPts.push([ax,ay])
}
const sArrow=buildStroke(arrPts,501,RED,1.15)
const aEnd=arrPts[arrPts.length-1],aPrev=arrPts[arrPts.length-3]
const aAng=Math.atan2(aEnd[1]-aPrev[1],aEnd[0]-aPrev[0])
const ah1=[aEnd[0]-cos(aAng-.52)*24,aEnd[1]-sin(aAng-.52)*24]
const ah2=[aEnd[0]-cos(aAng+.52)*24,aEnd[1]-sin(aAng+.52)*24]
const sArrowHead=buildStroke([ah1,aEnd,ah2],502,RED,1.0)
// 5. Final red accent bracket underline beneath right subtitle ("@{t1}")
const subRedPts=[]
for(let i=0;i<=20;i++){const k=i/20;subRedPts.push([598+k*208,494+sin(k*pi*2)*2.2])}
const sSubLine=buildStroke(subRedPts,601,RED,1.0)
// Strict sequential timeline (one stroke at a time across 0.0s .. 4.95s, then marker slides smoothly out 4.95..5.65s)
let penTip=null,penActive=false
const track=(res,active)=>{if(res&&active){penTip=res;penActive=true}}
// 0.05..0.68s: Title
const pTitle=(time-.05)/.63
track(drawMarkerText('AI @{t2}',480,72,54,INK,pTitle),time>=.05&&time<.68)
// 0.68..1.05s: Red title underline
const pUnder=(time-.68)/.37
track(drawMarkerStroke(sUnderline,pUnder,1),time>=.68&&time<1.05)
// 1.05..1.85s: Cloud-brain contour
const pBrain=(time-1.05)/.80
track(drawMarkerStroke(sBrain,pBrain,2),time>=1.05&&time<1.85)
// 1.85..2.45s: 4 inner brain folds
sFolds.forEach((sf,idx)=>{
 const st=1.85+idx*.15,pr=(time-st)/.15
 track(drawMarkerStroke(sf,pr,10+idx),time>=st&&time<st+.15)
})
// 2.45..3.35s: Right whiteboard figure strokes sequentially
const figSeq=[
 [sHead,2.45,.22],[sTorso,2.67,.12],[sArmL,2.79,.12],[sHandL,2.91,.07],
 [sArmR,2.98,.12],[sHandR,3.10,.07],[sLegL,3.17,.09],[sLegR,3.26,.09]
]
figSeq.forEach(([sf,st,dur],idx)=>{
 track(drawMarkerStroke(sf,(time-st)/dur,30+idx),time>=st&&time<st+dur)
})
// 3.35..3.92s: Curved red arrow + arrowhead + "@{t3}"
track(drawMarkerStroke(sArrow,(time-3.35)/.32,50),time>=3.35&&time<3.67)
track(drawMarkerStroke(sArrowHead,(time-3.67)/.11,51),time>=3.67&&time<3.78)
track(drawMarkerText('@{t3}',482,190,34,RED,(time-3.78)/.16),time>=3.78&&time<3.94)
// 3.94..4.52s: Left & right main labels + red subtitles; 4.52..4.98s: final red underline; 5.02..5.72s: pen slides out
track(drawMarkerText('@{t4}',252,418,42,INK,(time-3.94)/.16),time>=3.94&&time<4.10)
track(drawMarkerText('@{t5}',252,464,25,RED,(time-4.10)/.13),time>=4.10&&time<4.23)
track(drawMarkerText('Harness',702,418,44,INK,(time-4.23)/.14),time>=4.23&&time<4.37)
track(drawMarkerText('@{t1}',702,464,25,RED,(time-4.37)/.17),time>=4.37&&time<4.54)
track(drawMarkerStroke(sSubLine,(time-4.54)/.44,60),time>=4.54&&time<4.98)
// Dry-erase tilted 55° marker pen (angled down-right from nib like a human hand, never covering text above!)
let drawPenAt=null
if(penActive&&penTip){
 drawPenAt=penTip
}else if(time>=4.98&&time<5.72){
 const exit=ease((time-4.98)/.72)
 const lastPt=subRedPts[subRedPts.length-1]
 drawPenAt=[lastPt[0]+exit*220,lastPt[1]+exit*135]
}
if(drawPenAt){
 // 125° rotation puts barrel down-right at 55° from vertical (matching upstream 04.jpg reference!)
 local(drawPenAt[0],drawPenAt[1],125*pi/180,()=> {
  // Nib tip (black felt cone)
  path('M0 0L-4.5 -13H4.5Z',INK)
  // Tapered grip collar
  path('M-5 -13L-9.5 -32H9.5L5 -13Z','#EAE7DF')
  c.strokeStyle=INK;c.lineWidth=1.8;c.beginPath();c.moveTo(-5,-13);c.lineTo(-9.5,-32);c.lineTo(9.5,-32);c.lineTo(5,-13);c.closePath();c.stroke()
  // Matte black marker barrel
  box(-10.5,-134,21,102,INK,2)
  // Crisp white/ivory studio stripe band on barrel
  box(-10.5,-54,21,8,'#FBFAF7',0)
  // Signature red rear cap (#E5432B)
  box(-11,-168,22,36,RED,4)
  // Cap seam outline
  c.strokeStyle=INK;c.lineWidth=1.6;c.beginPath();c.moveTo(-11,-132);c.lineTo(11,-132);c.stroke()
 })
}
```

### M2 · Handwritten notes

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Tactile paper handwritten notebook with stroke-by-stroke marker annotations & dramatic dark charcoal snap-cut
// Strict palette: cream paper #F5F1E6, ink #1B1B1B, vermilion #E5432B, ochre highlighter #E8B832, charcoal dark #1C1E22
// Zero playback bars, zero timecodes, zero meta-labels
const PAPER='#F5F1E6',INK='#1B1B1B',RED='#E5432B',GOLD='#E8B832',DARK='#1C1E22'
const SANS='"PingFang SC","Helvetica Neue",sans-serif'
const HAND='KaiTi,STKaiti,"Kaiti SC","PingFang SC",sans-serif'
// Squash-and-stretch spring helper with gentle follow-through
function elasticPop(p){
 const k=clamp(p)
 if(k<=0)return 0
 if(k>=1)return 1
 return 1-Math.pow(2,-9*k)*cos(k*pi*2.3)
}
function drawPathStroke(pts,prog,col,w=3.2,alpha=.94){
 const p=ease(clamp(prog))
 if(p<=0||pts.length<2)return
 let total=0;const lens=[0]
 for(let i=1;i<pts.length;i++){total+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);lens.push(total)}
 const target=total*p
 c.save();c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.globalAlpha=alpha
 c.beginPath();c.moveTo(pts[0][0],pts[0][1])
 for(let i=1;i<pts.length;i++){
  if(lens[i]<=target)c.lineTo(pts[i][0],pts[i][1])
  else{
   const f=(target-lens[i-1])/Math.max(1e-4,lens[i]-lens[i-1])
   c.lineTo(pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f);break
  }
 }
 c.stroke();c.restore()
}
function paperGrain(alpha=.045,light=false){
 for(let i=0;i<1800;i++){
  const x=rand(i*13+1)*960,y=rand(i*17+3)*540,w=1+rand(i*7)*2.2
  c.fillStyle=light?'rgba(255,252,245,'+(alpha*.7)+')':'rgba(48,40,28,'+alpha+')'
  c.fillRect(x,y,w,1)
 }
 // Subtle horizontal cotton fibers
 c.save();c.strokeStyle=light?'rgba(255,255,255,.03)':'rgba(92,78,56,.05)';c.lineWidth=.8
 for(let i=0;i<42;i++){
  const fx=rand(i*31)*960,fy=rand(i*47)*540,len=12+rand(i*19)*26
  c.beginPath();c.moveTo(fx,fy);c.lineTo(fx+len,fy+(rand(i*5)-.5)*5);c.stroke()
 }
 c.restore()
}
// Dramatic charcoal dark snap window: t in [3.25s, 4.18s] (captured crisply at 3.8s QA!)
const darkSnap=time>=3.25&&time<4.18
if(darkSnap){
 const dt=time-3.25
 const snapIn=elasticPop(dt/.32)
 const scX=1+(1-snapIn)*.09,scY=1-(1-snapIn)*.06
 bg(DARK)
 paperGrain(.035,true)
 // Subtle dark drafting margin lines
 c.strokeStyle='rgba(245,241,230,.07)';c.lineWidth=1
 for(let y=78;y<=470;y+=44){c.beginPath();c.moveTo(76,y);c.lineTo(884,y);c.stroke()}
 c.strokeStyle='rgba(229,67,43,.32)';c.lineWidth=1.5
 c.beginPath();c.moveTo(126,48);c.lineTo(126,492);c.stroke()
 local(480,264,0,()=>{
  c.scale(scX,scY)
  // Overhead ochre marker tag
  const b0=ease(clamp((dt-.06)/.24))
  c.save();c.globalAlpha=.94*b0
  box(-126,-132,252*b0,36,RED,4)
  c.fillStyle=PAPER;c.font='800 18px '+SANS;c.textAlign='center';c.textBaseline='middle'
  if(b0>.3)c.fillText('@{t1}',0,-114)
  c.restore()
  // Giant bold paper-cream punchline
  c.fillStyle=PAPER;c.font='900 66px '+SANS;c.textAlign='center';c.textBaseline='middle'
  c.fillText('@{t2}',0,-18)
  // Second line handwritten contrast
  c.fillStyle=GOLD;c.font='700 32px '+HAND
  const subP=ease(clamp((dt-.22)/.30))
  c.save();c.beginPath();c.rect(-260,34,520*subP,56);c.clip()
  c.fillText('@{t3}',0,62)
  c.restore()
  // Hand-drawn vermilion marker oval circling the headline
  const ov=[]
  for(let i=0;i<=48;i++){
   const th=-pi*.72+(i/48)*pi*2.08
   ov.push([cos(th)*278+sin(th*3)*4,-18+sin(th)*58+cos(th*2)*3])
  }
  drawPathStroke(ov,(dt-.18)/.55,RED,4.2,.92)
  // Bottom margin double-underline tick
  drawPathStroke([[-170,96],[0,92],[172,98]],(dt-.42)/.34,GOLD,4.5,.88)
 })
}else{
 // Warm tactile notebook desk & cotton paper sheet
 bg('#DDD5C4')
 // Single primary camera motion per act:
 // Beat 1 (0..1.7s): sheet enters with gentle elastic settle; Beat 2 (1.7..3.25s): camera pans slightly lower for diagram;
 // Beat 3 (4.18..6.0s): sheet snaps back crisply showing all 3 points, then gently pushes toward point 03 (4.85..5.9s)
 const enter=elasticPop(clamp(time/.55))
 const pan2=time<3.25?phase(1.55,2.25):0
 const reSnap=time>=4.18?elasticPop(clamp((time-4.18)/.34)):1
 const push3=time>=4.85?phase(4.85,5.85):0
 const camScale=(.96+.04*enter)*(1+push3*.10)*(time>=4.18?(.94+.06*reSnap):1)
 const camY=(1-enter)*36-pan2*42-push3*38
 const camX=-push3*24
 local(480+camX,270+camY,0,()=>{
  c.scale(camScale,camScale)
  // Soft layered sheet shadow on warm desk
  c.save();c.shadowColor='rgba(28,24,18,.18)';c.shadowBlur=28;c.shadowOffsetY=10
  box(-414,-236,828,472,PAPER,6);c.restore()
  // Notebook ruled lines + crimson vertical margin line
  c.strokeStyle='rgba(88,112,134,.22)';c.lineWidth=1
  for(let y=-154;y<=196;y+=38){c.beginPath();c.moveTo(-368,y);c.lineTo(384,y);c.stroke()}
  c.strokeStyle='rgba(229,67,43,.34)';c.lineWidth=1.5
  c.beginPath();c.moveTo(-318,-236);c.lineTo(-318,236);c.stroke()
  // Binder ring punch holes on left edge
  for(let i=0;i<7;i++){
   const py=-180+i*60
   dot(-374,py,8,'#CFC6B4')
   c.strokeStyle='rgba(27,27,27,.15)';c.lineWidth=1.2;c.beginPath();c.arc(-374,py,8,0,pi*2);c.stroke()
  }
  // Oversized bold title with ochre highlighter sweep underneath
  const hl1=phase(.15,.85)
  c.save();c.globalAlpha=.42
  box(-296,-172,334*hl1,28,GOLD,3)
  c.restore()
  c.textAlign='left';c.textBaseline='middle'
  c.fillStyle=INK;c.font='900 40px '+SANS
  c.fillText('@{t4}',-294,-166)
  // Handwritten date/index in margin
  c.fillStyle=RED;c.font='700 18px '+HAND;c.textAlign='center'
  c.fillText('@{t5}',-346,-166)
  // Point 01 (arrives 0.35..1.15s)
  const p1=elasticPop(clamp((time-.35)/.42))
  if(p1>0){
   local(-292,-96,0,()=>{
    c.scale(1,p1)
    box(0,-16,38,32,INK,5)
    c.fillStyle=PAPER;c.font='800 16px '+SANS;c.textAlign='center';c.fillText('01',19,1)
    c.fillStyle=INK;c.font='800 24px '+SANS;c.textAlign='left'
    c.fillText('@{t6}',52,-2)
    c.fillStyle='#57534E';c.font='700 17px '+HAND
    c.fillText('@{t7}',52,24)
   })
   // Red marker circle around "01"
   const c1=[];for(let i=0;i<=28;i++){const th=-pi*.5+(i/28)*pi*2.1;c1.push([-273+cos(th)*26,-96+sin(th)*22])}
   drawPathStroke(c1,(time-.72)/.48,RED,2.8,.9)
  }
  // Point 02 (arrives 1.65..2.45s) + live hand-drawn 3-box mini-flow diagram on right
  const p2=elasticPop(clamp((time-1.65)/.42))
  if(p2>0){
   local(-292,2,0,()=>{
    c.scale(1,p2)
    box(0,-16,38,32,INK,5)
    c.fillStyle=PAPER;c.font='800 16px '+SANS;c.textAlign='center';c.fillText('02',19,1)
    c.fillStyle=INK;c.font='800 24px '+SANS;c.textAlign='left'
    c.fillText('@{t8}',52,-2)
    c.fillStyle='#57534E';c.font='700 17px '+HAND
    c.fillText('@{t9}',52,24)
   })
   // Hand-drawn ochre highlight under "@{t10}"
   const hl2=phase(2.0,2.55)
   c.save();c.globalAlpha=.38;box(-218,-10,104*hl2,18,GOLD,2);c.restore()
   // Hand-drawn margin sketch on right: @{t11} -> @{t12} -> @{t13}
   const sk=phase(2.15,3.05)
   drawPathStroke([[164,-12],[226,-12],[226,22],[164,22],[164,-12]],sk*1.5,INK,2.2,.85)
   drawPathStroke([[232,5],[262,5],[254,-1],[262,5],[254,11]],(sk-.3)/.45,RED,2.4,.9)
   drawPathStroke([[270,-12],[346,-12],[346,22],[270,22],[270,-12]],(sk-.55)/.45,INK,2.2,.85)
   if(sk>.35){
    c.fillStyle=INK;c.font='700 15px '+HAND;c.textAlign='center'
    c.fillText('@{t14}',195,6)
   }
   if(sk>.8){
    c.fillStyle=RED;c.font='700 15px '+HAND;c.textAlign='center'
    c.fillText('@{t15}',308,6)
   }
  }
  // Point 03 (arrives right after dark snap at 4.22s!)
  const p3=elasticPop(clamp((time-4.22)/.38))
  if(p3>0){
   local(-292,102,0,()=>{
    c.scale(1,p3)
    box(0,-16,38,32,RED,5)
    c.fillStyle=PAPER;c.font='800 16px '+SANS;c.textAlign='center';c.fillText('03',19,1)
    c.fillStyle=INK;c.font='800 24px '+SANS;c.textAlign='left'
    c.fillText('@{t16}',52,-2)
    c.fillStyle=RED;c.font='700 18px '+HAND
    c.fillText('@{t17}',52,25)
   })
   // Hand-drawn wavy vermilion underline & bold margin star/arrow (completes across 4.4..5.5s!)
   const wv=[];for(let i=0;i<=26;i++){const k=i/26;wv.push([-240+k*334,136+sin(k*pi*6)*3.2])}
   drawPathStroke(wv,(time-4.38)/.55,RED,3.2,.92)
   // Hand-drawn bold vermilion check & callout box framing Point 03 cleanly without cutting any character
   const box3=[[-298,74],[152,74],[154,144],[-298,144],[-298,74]]
   drawPathStroke(box3,(time-4.88)/.52,RED,2.8,.88)
   drawPathStroke([[164,108],[194,106],[185,99],[194,106],[185,113]],(time-5.22)/.28,INK,2.6,.9)
   const noteA=phase(5.28,5.68)
   if(noteA>0){
    c.save();c.globalAlpha=noteA
    box(202,80,174,54,DARK,6)
    c.fillStyle=PAPER;c.font='800 18px '+SANS;c.textAlign='center'
    c.fillText('@{t18}',289,101)
    c.fillStyle=GOLD;c.font='700 13px '+HAND
    c.fillText('@{t19} · @{t20}',289,122)
    c.restore()
   }
  }
  // Margin handwritten exclamation
  if(time>=4.35){
   const starP=phase(4.35,4.85)
   drawPathStroke([[-354,96],[-338,112],[-346,88],[-346,118],[-356,104],[-334,102]],starP,RED,2.4,.9)
  }
 })
 paperGrain(.04,false)
}
```

### M3 · Typographic architecture

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Pure Kinetic Typographic Architecture on deep obsidian ground (#141519) with paper-cream type (#F5F1E8) & vermilion beam (#E5432B)
// Strictly typography as structural engineering: bedrock slab -> load-bearing columns -> truss -> cross-beam -> standing hero quote
const BG='#141519',PAPER='#F5F1E8',RED='#E5432B',STONE='#2A2D35',MUTED='#8A8D96'
const SANS='"PingFang SC","Helvetica Neue",sans-serif'
bg(BG)
// Subtle architectural matte stone grain
for(let i=0;i<1400;i++){
 c.fillStyle=i%2?'rgba(245,241,232,.025)':'rgba(0,0,0,.18)'
 c.fillRect(rand(i*19)*960,rand(i*37)*540,1.2,1.2)
}
// 3-act architectural camera choreography:
// Beat 1 (0..1.7s): close low elevation focused on the foundation slab
// Beat 2 (1.7..3.8s): camera pulls back & tilts upward as columns and vermilion beam assemble
// Beat 3 (3.8..6.0s): full monument reveal at 4.6s, followed by proud upward hero push-in & light sweep through 5.8s
const pull2=phase(1.35,3.25),push3=phase(4.72,5.88)
const camScale=1.24-.24*pull2+.11*push3
const camY=-52*(1-pull2)+38*push3
// Physical compression rebound when the vermilion cross-beam impacts columns at t=3.28s
const beamImpact=clamp((time-3.22)/.26)
const settle=time>=3.22&&time<3.85?sin(beamImpact*pi)*Math.exp(-beamImpact*3.2)*5:0
local(480,270+camY,0,()=>{
 c.scale(camScale,camScale)
 // Subtle architectural elevation grid hairlines
 c.strokeStyle='rgba(245,241,232,.05)';c.lineWidth=1
 for(let x=-360;x<=360;x+=120){c.beginPath();c.moveTo(x,-230);c.lineTo(x,214);c.stroke()}
 for(let y=-180;y<=180;y+=90){c.beginPath();c.moveTo(-410,y);c.lineTo(410,y);c.stroke()}
 // Ground datum line
 const datumW=820*phase(.02,.48)
 c.strokeStyle='rgba(245,241,232,.42)';c.lineWidth=2
 c.beginPath();c.moveTo(-datumW/2,196);c.lineTo(datumW/2,196);c.stroke()
 // Left vertical elevation scale ticks (pure architectural drafting numbers, no meta-labels)
 const rulerA=phase(1.5,2.5)
 if(rulerA>0){
  c.save();c.globalAlpha=.45*rulerA;c.strokeStyle=PAPER;c.fillStyle=MUTED
  c.font='600 10px "Helvetica Neue",sans-serif';c.textAlign='right';c.textBaseline='middle'
  ;[196,120,-62,-124].forEach((ey,idx)=>{
   c.beginPath();c.moveTo(-402,ey);c.lineTo(-390,ey);c.stroke()
   c.fillText(['+0.0','+1.2','+3.6','+4.8'][idx],-408,ey)
  })
  c.restore()
 }
 // === ACT 1: FOUNDATION SLAB ("@{t1} @{t2}") ===
 const f1=phase(.10,.88)
 if(f1>0){
  const drop=(1-f1)*46
  c.save();c.beginPath();c.rect(-420,104,840,94);c.clip()
  // Heavy architectural bedrock block built directly from monumental letterforms
  local(0,156+drop,0,()=>{
   box(-342,-36,684,74,PAPER,2)
   // Inner mortise groove
   box(-334,-28,668,58,BG,1)
   // Massive structural glyph blocks anchored flush to floor
   c.fillStyle=PAPER;c.font='900 54px '+SANS;c.textAlign='center';c.textBaseline='middle'
   c.fillText('@{t1}   @{t2}   @{t3}   @{t4}',0,-2)
   // Corner structural rivets / registration ticks
   ;[-312,312].forEach(rx=>{box(rx-4,-20,8,40,RED,0)})
  })
  c.restore()
  // Crisp impact ticks on floor baseline
  if(f1>.82&&f1<1){
   const sp=(f1-.82)/.18
   c.strokeStyle='rgba(245,241,232,'+(1-sp)*.6+')';c.lineWidth=1.5
   c.beginPath();c.moveTo(-360-sp*28,196);c.lineTo(-344-sp*12,196);c.moveTo(344+sp*12,196);c.lineTo(360+sp*28,196);c.stroke()
  }
 }
 // === ACT 2A: TWIN LOAD-BEARING TYPOGRAPHIC COLUMNS ("@{t5} @{t6}" & "@{t7} @{t8}") ===
 const colL=phase(1.05,2.05),colR=phase(1.25,2.25)
 const colTopY=-58+settle,colBotY=118
 const colH=colBotY-colTopY
 ;[
  {x:-246,p:colL,chars:['@{t5}','@{t9}','@{t10}','@{t11}'],sub:'@{t12} @{t13} @{t14} @{t15}'},
  {x:246,p:colR,chars:['@{t16}','@{t17}','@{t18}','@{t8}'],sub:'@{t12} @{t19} @{t20} @{t21}'}
 ].forEach((col,ci)=>{
  if(col.p<=0)return
  const curH=colH*col.p
  c.save()
  c.beginPath();c.rect(col.x-62,colBotY-curH,124,curH+4);c.clip()
  // Structural column frame formed by vertical hairline pilasters
  box(col.x-50,colTopY,100,colH,STONE,2)
  c.strokeStyle='rgba(245,241,232,.55)';c.lineWidth=2
  c.strokeRect(col.x-50,colTopY,100,colH)
  // Top & bottom architectural plinths
  box(col.x-60,colBotY-10,120,10,PAPER,1)
  box(col.x-60,colTopY,120,10,PAPER,1)
  // Load-bearing vertical Chinese characters stacked edge-to-edge inside column
  c.fillStyle=PAPER;c.font='900 32px '+SANS;c.textAlign='center';c.textBaseline='middle'
  col.chars.forEach((ch,i)=>{
   c.fillText(ch,col.x,colTopY+32+i*36)
  })
  c.restore()
 })
 // === ACT 2B: DIAGONAL TYPOGRAPHIC TRUSS BRACING ("@{t22} @{t23} @{t24} @{t25} @{t26} @{t27} @{t28} @{t3} @{t29} @{t30} @{t31}") ===
 const truss=phase(1.95,2.95)
 if(truss>0){
  c.save();c.globalAlpha=truss
  // Diagonal cross-bracing hairlines between columns
  c.strokeStyle='rgba(245,241,232,.18)';c.lineWidth=1.4
  c.beginPath()
  c.moveTo(-194,114);c.lineTo(-194+388*truss,114-166*truss)
  c.moveTo(194,114);c.lineTo(194-388*truss,114-166*truss)
  c.stroke()
  // Central tension keystone text framed inside the structural bay
  c.fillStyle=MUTED;c.font='700 22px '+SANS;c.textAlign='center';c.textBaseline='middle'
  c.fillText('@{t32}',0,18+(1-truss)*14)
  c.fillStyle='rgba(245,241,232,.86)';c.font='800 24px '+SANS
  c.fillText('@{t33}',0,54+(1-truss)*18)
  c.restore()
 }
 // === ACT 2C: VERMILION CROSS-BEAM / LINTEL ("@{t3} @{t34} @{t35} @{t36}") DROPPING ONTO COLUMNS ===
 const fBeam=phase(2.55,3.30)
 if(fBeam>0){
  const by=-88+settle-(1-fBeam)*130
  local(0,by,0,()=>{
   c.save();c.globalAlpha=clamp(fBeam*2)
   // Main vermilion architectural steel beam
   box(-356,-30,712,60,RED,2)
   // Upper & lower flange highlight edges
   box(-356,-30,712,4,'rgba(255,255,255,.28)',0)
   box(-356,26,712,4,'rgba(0,0,0,.28)',0)
   // Structural bearing pins aligned directly over the twin columns at ±246
   ;[-246,246].forEach(px=>{
    dot(px,0,6,PAPER);dot(px,0,2.5,BG)
   })
   c.fillStyle=PAPER;c.font='900 30px '+SANS;c.textAlign='center';c.textBaseline='middle'
   c.fillText('@{t37}  @{t38}  @{t39}  @{t40}   ·   @{t36}  @{t41}  @{t42}  @{t43}',0,1)
   c.restore()
  })
 }
 // === ACT 3: CROWN HERO QUOTE STANDING PHYSICALLY ON TOP OF THE BEAM ("@{t44}") ===
 const fCrown=phase(3.48,4.38)
 if(fCrown>0){
  const beamTop=-118+settle
  // Clip strictly above the vermilion beam so the phrase rises directly off the beam's upper surface!
  c.save()
  c.beginPath();c.rect(-420,beamTop-120,840,120);c.clip()
  const riseY=beamTop-38+(1-fCrown)*96
  // Subtle structural contact shadow resting on top of the beam
  box(-250,beamTop-4,500*fCrown,4,'rgba(0,0,0,.35)',0)
  // Monumental hero typography standing physically flush on the lintel
  c.fillStyle=PAPER;c.font='900 78px '+SANS;c.textAlign='center';c.textBaseline='middle'
  c.fillText('@{t45} @{t46} @{t47} @{t48}',0,riseY)
  // Small red architectural apex keystone directly above center
  const apex=phase(4.15,4.65)
  if(apex>0){
   box(-4,beamTop-102,8,14*apex,RED,0)
  }
  c.restore()
 }
 // Diagonal architectural light sheen gliding smoothly across the finished monument (4.65..5.95s)
 const sheen=phase(4.65,5.95)
 if(sheen>0&&sheen<1){
  const sx=-520+sheen*1040
  c.save()
  const lg=c.createLinearGradient(sx-90,-220,sx+90,220)
  lg.addColorStop(0,'rgba(245,241,232,0)')
  lg.addColorStop(.5,'rgba(245,241,232,.11)')
  lg.addColorStop(1,'rgba(245,241,232,0)')
  c.fillStyle=lg;c.fillRect(-440,-240,880,450)
  c.restore()
 }
})
```

### M4 · A recurring element

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Single crimson dot (#E5432B) continuously linking 4 full-frame scenes with zero teleport, zero gradients, zero glow, seamless 6s loop
const IVORY='#FBFAF7',INK='#18191D',RED='#E5432B',MUTED='#8B8A84'
const SANS='"Helvetica Neue","PingFang SC",sans-serif'
// Crisp mechanical ease with tiny controlled overshoot
function snapEase(x){
 const k=clamp(x)
 return k<.85?ease(k/.85)*1.03:1.03-.03*ease((k-.85)/.15)
}
// Timeline phases across 6.0s seamless loop:
// [0.00..1.50] Scene 1: Full-frame Toggle Switch (Ivory) -> flips ON -> morphs upward into Scene 2
// [1.50..3.00] Scene 2: Giant lowercase 'idea' (Ink) -> dot lands on 'i', rolls over 'dea' -> drops to axis
// [3.00..4.35] Scene 3: Minimalist Growth Curve (Ivory) -> dot traces rising cubic curve -> arcs to center
// [4.35..6.00] Scene 4: Swiss Concentric Emblem (Ink -> wipes back to Ivory switch at 5.35..6.00)
const t12=phase(1.22,1.58),t23=phase(2.74,3.10),t34=phase(4.08,4.42),t41=phase(5.36,5.92)
// Helper for continuous dot position & radius across all 4 scenes (never teleports!)
let dotX=408,dotY=260,dotR=30
// Base background driven by physical wipe curtains tied to the dot's path (no crossfade!)
if(time<1.58){
 bg(IVORY)
 if(t12>0){
  // Vertical ink curtain rising cleanly behind the ascending dot
  box(0,540*(1-t12),960,540*t12,INK)
 }
}else if(time<3.10){
 bg(INK)
 if(t23>0){
  // Left-to-right ivory wipe driven as the dot dives to bottom-left origin
  box(0,0,960*t23,540,IVORY)
 }
}else if(time<4.42){
 bg(IVORY)
 if(t34>0){
  // Radial crisp flat ink circle expanding cleanly from center (no gradient!)
  dot(480,260,600*t34,INK)
 }
}else{
 bg(INK)
 if(t41>0){
  // Crisp horizontal ivory wipe returning cleanly to Scene 1 switch frame
  box(0,540*(1-t41),960,540*t41,IVORY)
 }
}
// === SCENE 1: FULL-FRAME TOGGLE SWITCH (0.00..1.55s) ===
if(time<1.55){
 const flip=snapEase((time-.28)/.56)
 const morph=t12
 const trackW=232*(1-morph*.85),trackH=96*(1-morph*.18)+morph*110
 const trackX=480-trackW/2-morph*162,trackY=260-trackH/2+morph*38
 // Track pill turning solid ink as switch flips ON
 const fillCol=flip>.52?INK:'#E7E3D8'
 c.save()
 box(trackX,trackY,trackW,trackH,fillCol,trackH/2)
 c.strokeStyle=INK;c.lineWidth=4
 c.beginPath();c.roundRect(trackX,trackY,trackW,trackH,trackH/2);c.stroke()
 c.restore()
 // Clean Swiss caption below switch, clipped cleanly out as transition begins
 const capOut=1-phase(1.12,1.38)
 c.save();c.beginPath();c.rect(240,340,480,90);c.clip()
 c.fillStyle=INK;c.font='800 32px '+SANS;c.textAlign='center';c.textBaseline='middle'
 c.fillText(flip>.52?'@{t1}':'@{t2}',480,378+(1-capOut)*54)
 c.fillStyle=MUTED;c.font='700 13px '+SANS
 c.fillText(flip>.52?'ACTIVE':'STANDBY',480,412+(1-capOut)*54)
 c.restore()
 // Continuous dot position: left knob (408,260) -> right knob (552,260) -> rises cleanly to 'i' tittle (318,176)
 const swX=408+144*flip,swY=260
 dotX=swX+(318-swX)*morph
 dotY=swY+(176-swY)*morph-sin(morph*pi)*42
 dotR=30-6*morph
}
// === SCENE 2: GIANT LOWERCASE "idea" WITH DOT AS TITTLE (1.42..3.06s) ===
if(time>=1.42&&time<3.06){
 const enter=phase(1.42,1.82)
 const roll=phase(2.02,2.76)
 const exit=t23
 // Stem of 'i' + 'dea' bold geometric wordmark
 c.save()
 c.beginPath();c.rect(220,160,540,210);c.clip()
 const slideY=(1-enter)*140+exit*160
 // Crisp geometric stem of 'i' directly aligned under (318, 176)
 box(301,222+slideY,34,126,IVORY,4)
 // Letters d, e, a with subtle physical bounce-depress as the crimson dot rolls across their tops
 const letters=[['d',408,.18],['e',516,.52],['a',624,.84]]
 c.fillStyle=IVORY;c.font='900 176px '+SANS;c.textAlign='center';c.textBaseline='alphabetic'
 letters.forEach(([ch,lx,at])=>{
  const press=Math.exp(-Math.pow((roll-at)/.13,2))*12
  c.fillText(ch,lx,348+slideY+press)
 })
 c.restore()
 // Minimal subtitle beneath wordmark
 const subIn=phase(1.68,2.05)*(1-phase(2.68,2.92))
 c.save();c.beginPath();c.rect(260,388,440,54);c.clip()
 c.fillStyle='#D8D6D0';c.font='700 22px '+SANS;c.textAlign='center';c.textBaseline='middle'
 c.fillText('@{t3}',480,412+(1-subIn)*44)
 c.restore()
 // Continuous dot path: settles on 'i' (318,176) -> rolls over 'd-e-a' -> dives to Scene 3 origin (192,388)
 if(time>=1.58){
  if(exit<=0){
   const hop=sin(roll*pi*3)*14*(roll>0&&roll<1?1:0)
   dotX=318+roll*346
   dotY=176+roll*34-Math.abs(hop)
   dotR=24
  }else{
   dotX=664+(192-664)*exit
   dotY=210+(388-210)*exit-sin(exit*pi)*56
   dotR=24-8*exit
  }
 }
}
// === SCENE 3: MINIMALIST GROWTH CURVE TRACED BY THE DOT (2.96..4.38s) ===
if(time>=2.96&&time<4.38){
 const axisP=phase(3.00,3.30)
 const trace=phase(3.16,4.06)
 const exit=t34
 // Crisp Swiss coordinate axes
 c.save();c.strokeStyle=INK;c.lineWidth=3;c.lineCap='round'
 c.beginPath()
 c.moveTo(192,388);c.lineTo(192+580*axisP,388)
 c.moveTo(192,388);c.lineTo(192,388-252*axisP)
 c.stroke()
 // Clean subtle grid ticks & milestone labels
 const mil=['@{t4}','@{t5}','@{t6}','@{t7}']
 c.fillStyle=MUTED;c.font='700 14px '+SANS;c.textAlign='center'
 for(let i=0;i<4;i++){
  const mx=192+i*186
  if(axisP>i*.22){
   c.beginPath();c.moveTo(mx,388);c.lineTo(mx,398);c.stroke()
   c.fillText(mil[i],mx,420)
  }
 }
 // Curve function: monotonic smooth exponential S-curve from (192,388) to (750,152)
 const curvePt=k=>[192+k*558,388-236*ease(k)-24*sin(k*pi*2)*(1-k*.5)]
 // Draw traced vermilion ribbon up to current dot position (retracts cleanly as dot enters Scene 4!)
 const startK=exit,endK=trace
 if(endK>startK){
  c.strokeStyle=RED;c.lineWidth=7;c.lineCap='round'
  c.beginPath()
  for(let i=0;i<=48;i++){
   const k=startK+(endK-startK)*(i/48)
   const [cx,cy]=curvePt(k)
   i?c.lineTo(cx,cy):c.moveTo(cx,cy)
  }
  c.stroke()
 }
 // Milestone nodes lighting up cleanly as the dot passes
 for(let i=1;i<=3;i++){
  const mk=i/3
  if(trace>=mk&&exit<mk){
   const [nx,ny]=curvePt(mk)
   dot(nx,ny,7,INK);dot(nx,ny,3.5,IVORY)
  }
 }
 // Top-left bold statement masked cleanly
 c.beginPath();c.rect(192,72,560,60);c.clip()
 c.fillStyle=INK;c.font='800 32px '+SANS;c.textAlign='left';c.textBaseline='middle'
 c.fillText('@{t8}',214,104+(1-axisP)*48+exit*64)
 c.restore()
 if(time>=3.10){
  const [ex,ey]=curvePt(trace)
  dotX=ex+(480-ex)*exit
  dotY=ey+(246-ey)*exit-sin(exit*pi)*36
  dotR=16+18*exit
 }
}
// === SCENE 4: HERO GEOMETRIC EMBLEM -> SEAMLESS LOOP BACK TO SWITCH (4.24..6.00s) ===
if(time>=4.24){
 const build=snapEase((time-4.32)/.48)
 const back=t41
 // Iconic poster frame at t=4.6s: crisp Bauhaus/Swiss orbital frame around the crimson core dot
 if(back<.95){
  const ringScale=build*(1-back*.42)
  local(480,242,0,()=>{
   c.save()
   c.strokeStyle=IVORY;c.lineWidth=5;c.lineCap='round'
   // Outer split architectural ring arcs rotating gently
   const rot=(time-4.35)*.45
   c.beginPath();c.arc(0,0,122*ringScale,rot,rot+pi*.74);c.stroke()
   c.beginPath();c.arc(0,0,122*ringScale,rot+pi,rot+pi*1.74);c.stroke()
   // Inner thin calibrated ring
   c.strokeStyle='rgba(251,250,247,.42)';c.lineWidth=1.8
   c.beginPath();c.arc(0,0,78*ringScale,0,pi*2);c.stroke()
   // Cardinal precision ticks
   for(let i=0;i<4;i++){
    const a=i*pi/2
    c.strokeStyle=IVORY;c.lineWidth=3.2
    c.beginPath();c.moveTo(cos(a)*92*ringScale,sin(a)*92*ringScale)
    c.lineTo(cos(a)*108*ringScale,sin(a)*108*ringScale);c.stroke()
   }
   c.restore()
  })
  // Hero statement below emblem (clipped cleanly out during return wipe)
  c.save();c.beginPath();c.rect(200,384,560,84);c.clip()
  c.fillStyle=IVORY;c.font='800 40px '+SANS;c.textAlign='center';c.textBaseline='middle'
  c.fillText('@{t9}',480,420+(1-build)*52+back*72)
  c.restore()
 }
 // Returning switch silhouette forming cleanly in final 0.55s so frame 180 === frame 0!
 if(back>.15){
  const swP=ease((back-.15)/.85)
  const w=68+164*swP,h=96
  c.save()
  box(480-w/2,260-h/2,w,h,'#E7E3D8',h/2)
  c.strokeStyle=INK;c.lineWidth=4
  c.beginPath();c.roundRect(480-w/2,260-h/2,w,h,h/2);c.stroke()
  c.restore()
 }
 if(time>=4.42){
  dotX=480+(408-480)*back
  dotY=242+(260-242)*back
  dotR=38-8*back
 }
}
// Draw THE single continuous crimson hero dot (flat crisp vector, zero glow, zero shadow)
dot(dotX,dotY,dotR,RED)
```

### M5 · One continuous take

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// True One-Take Continuous Morph (NO fades, NO blur, NO hard cuts!)
// Act 1 (0..1.9s): Horizontal razor line -> headline rises out of clip -> line thickens into vermilion pill button
// Act 2 (1.9..3.6s): Vermilion pill floods 100% of screen -> dark workspace window unfolds out of center -> route card expands
// Act 3 (3.6..6.0s): Route card zooms continuously into full-screen panoramic autonomous road horizon & glides forward
const IVORY='#F7F4EC',INK='#151821',RED='#E5432B',SLATE='#2A3142',SKY='#4B8BFF'
const SANS='"PingFang SC","Helvetica Neue",sans-serif'
// Single smooth easing per act segment
const a1Line=phase(0,.55),a1Text=phase(.22,.98),a1Btn=phase(1.18,1.88)
const a2Flood=phase(1.92,2.52),a2Page=phase(2.58,3.38)
const a3Zoom=phase(3.48,4.35),a3Head=phase(4.15,4.78)
bg(IVORY)
// === ACT 1: HORIZONTAL LINE -> RISING HEADLINE -> MECHANICAL MANUAL ERA ===
if(a2Flood<1){
 // Subtle crisp drafting baseline grid on ivory
 c.strokeStyle='rgba(21,24,33,.06)';c.lineWidth=1
 for(let x=96;x<960;x+=96){c.beginPath();c.moveTo(x,0);c.lineTo(x,540);c.stroke()}
 // Hand-pushed mechanical wheel icon on left/right rolling away smoothly as button forms
 const pushOut=a1Btn*220
 c.save();c.strokeStyle='#B6B1A4';c.lineWidth=3
 ;[-1,1].forEach(dir=>{
  const gx=480+dir*(296+pushOut),gy=270
  c.beginPath();c.arc(gx,gy,58,0,pi*2);c.stroke()
  for(let k=0;k<8;k++){
   const ang=k*pi/4+time*.6*dir
   c.beginPath();c.moveTo(gx+cos(ang)*44,gy+sin(ang)*44);c.lineTo(gx+cos(ang)*68,gy+sin(ang)*68);c.stroke()
  }
 })
 c.restore()
 // Razor horizontal line expanding from center, then morphing into pill button
 const lineW=620*a1Line*(1-a1Btn*.64)
 // Headline rising cleanly out of a hard clip-mask directly above the line (zero fade!)
 c.save()
 c.beginPath();c.rect(120,104,720,166);c.clip()
 c.fillStyle=INK;c.font='900 48px '+SANS;c.textAlign='center';c.textBaseline='middle'
 c.fillText('@{t1}',480,224+(1-a1Text)*78-a1Btn*140)
 c.fillStyle='#4B4942';c.font='700 18px '+SANS
 c.fillText('@{t2}',480,154+(1-a1Text)*124-a1Btn*140)
 c.restore()
 // Beneath line: subtle counter label sliding out cleanly
 c.save()
 c.beginPath();c.rect(200,272,560,96);c.clip()
 c.fillStyle='#8D897E';c.font='700 16px '+SANS;c.textAlign='center';c.textBaseline='middle'
 c.fillText('@{t3} · @{t4}',480,312-(1-a1Text)*48+a1Btn*88)
 c.restore()
 // The line itself morphs continuously into the vermilion pill button!
 const bw=lineW*(1-a1Btn)+248*a1Btn
 const bh=3*(1-a1Btn)+64*a1Btn
 const br=bh/2
 box(480-bw/2,270-bh/2,bw,bh,a1Btn>.08?RED:INK,br)
 // Button text clipped inside button
 if(a1Btn>.35){
  const bt=ease((a1Btn-.35)/.65)
  c.save();c.beginPath();c.roundRect(480-bw/2,270-bh/2,bw,bh,br);c.clip()
  c.fillStyle=IVORY;c.font='800 22px '+SANS;c.textAlign='center';c.textBaseline='middle'
  c.fillText('@{t5}  →',480,270+(1-bt)*44)
  c.restore()
 }
}
// === ACT 2: BUTTON EXPANDS TO FLOOD SCREEN IN VERMILION -> UNFOLDS WORKSPACE PAGE ===
if(a2Flood>0&&a3Zoom<1){
 // Full-screen vermilion flood expanding continuously from the pill button!
 const fw=248+(1040-248)*a2Flood
 const fh=64+(620-64)*a2Flood
 const fr=32*(1-a2Flood)
 box(480-fw/2,270-fh/2,fw,fh,RED,fr)
 // Inside the vermilion flood, bold white bridge typography rises briefly before the page unfolds
 if(a2Flood>.35&&a2Page<.65){
  const midIn=phase(2.08,2.45),midOut=phase(2.55,2.92)
  c.save();c.beginPath();c.rect(160,180,640,180);c.clip()
  c.fillStyle=IVORY;c.font='900 56px '+SANS;c.textAlign='center';c.textBaseline='middle'
  c.fillText('@{t6}',480,270+(1-midIn)*90-midOut*120)
  c.restore()
 }
 // Dark architectural workspace window unfolds directly from the center line (zero fade!)
 if(a2Page>0){
  const pw=820*a2Page,ph=446*a2Page
  const px=480-pw/2,py=270-ph/2
  box(px,py,pw,ph,INK,18*(1-a3Zoom))
  c.save();c.beginPath();c.roundRect(px,py,pw,ph,18*(1-a3Zoom));c.clip()
  // Top sleek app header bar unfolding
  box(px,py,pw,48,'#1D2230',0)
  dot(px+26,py+24,5,RED);dot(px+46,py+24,5,'#F59E0B');dot(px+66,py+24,5,'#34D399')
  c.fillStyle=IVORY;c.font='700 15px '+SANS;c.textAlign='left';c.textBaseline='middle'
  c.fillText('@{t7}',px+92,py+24)
  // Left modular sidebar cards unfolding from hairlines
  const sb=phase(2.86,3.38)
  const cardX=px+24,cardW=216
  ;['@{t8}','@{t9}','@{t10}'].forEach((lbl,i)=>{
   const cy=py+74+i*112,ch=94*clamp(sb*1.4-i*.2)
   if(ch>2){
    box(cardX,cy,cardW,ch,'#202636',10)
    box(cardX,cy,5,ch,i===0?RED:SKY,[10,0,0,10])
    if(ch>50){
     c.fillStyle=IVORY;c.font='700 16px '+SANS;c.textAlign='left'
     c.fillText(lbl,cardX+20,cy+38)
     box(cardX+20,cy+62,(cardW-44)*(i===0?.92:i===1?.78:.85),6,i===0?RED:SKY,3)
    }
   }
  })
  c.restore()
 }
}
// === ACT 3: ROUTE MAP VIEWPORT CONTINUOUSLY ZOOMS INTO FULL-SCREEN PANORAMIC HORIZON ===
if(a2Page>.35){
 const vp=clamp((a2Page-.35)/.65)
 // Starts as the right-hand route viewport inside the workspace page (x:334..866, y:122..470)
 // and expands continuously with a3Zoom (0 -> 1) into the entire 960x540 full-bleed cinema frame!
 const x0=334*(1-a3Zoom),y0=122*(1-a3Zoom)
 const w0=532*vp+(960-532*vp)*a3Zoom
 const h0=348*vp+(540-348*vp)*a3Zoom
 const r0=12*(1-a3Zoom)
 c.save()
 c.beginPath();c.roundRect(x0,y0,w0,h0,r0);c.clip()
 // Deep nocturnal-to-dawn sky inside the continuous viewport
 const skyG=c.createLinearGradient(0,y0,0,y0+h0)
 skyG.addColorStop(0,'#0E1525');skyG.addColorStop(.52,'#192B48');skyG.addColorStop(1,'#101520')
 c.fillStyle=skyG;c.fillRect(x0,y0,w0,h0)
 // Center coordinates of the viewport
 const cx=x0+w0/2,hy=y0+h0*.50
 // Crisp geometric horizon & distant architectural skyline silhouette
 c.strokeStyle='rgba(247,244,236,.32)';c.lineWidth=1.5
 c.beginPath();c.moveTo(x0,hy);c.lineTo(x0+w0,hy);c.stroke()
 // Layered distant mountain / architectural ridge silhouettes
 c.fillStyle='#131E33'
 c.beginPath();c.moveTo(x0,hy)
 for(let i=0;i<=16;i++){
  const px=x0+(i/16)*w0,ph=12+18*Math.abs(sin(i*1.3+.4))
  c.lineTo(px,hy-ph*a3Zoom)
 }
 c.lineTo(x0+w0,hy);c.closePath();c.fill()
 // Perspective highway deck expanding toward bottom edge
 const roadBottom=y0+h0
 c.fillStyle='#141A29'
 c.beginPath();c.moveTo(cx-26,hy);c.lineTo(cx+26,hy);c.lineTo(cx+360,roadBottom);c.lineTo(cx-360,roadBottom);c.closePath();c.fill()
 // Continuously streaming lane guides & roadside architectural light-arches (keeps 4.6s -> 5.6s clearly alive!)
 const travel=time*1.35
 for(let i=0;i<7;i++){
  const d=((i/7)+travel*.38)%1,d2=d*d
  const ly=hy+d2*(roadBottom-hy),lw=2+d2*4,llen=8+d2*34
  c.strokeStyle='rgba(247,244,236,'+(0.22+d*.65)+')';c.lineWidth=lw;c.lineCap='round'
  c.beginPath();c.moveTo(cx,ly);c.lineTo(cx,ly+llen);c.stroke()
  // Roadside distance pillars sweeping past left & right
  const spread=28+d2*348,ph=10+d2*92
  c.strokeStyle='rgba(75,139,255,'+(0.18+d*.5)+')';c.lineWidth=1.5+d*2
  c.beginPath()
  c.moveTo(cx-spread,ly);c.lineTo(cx-spread,ly-ph)
  c.moveTo(cx+spread,ly);c.lineTo(cx+spread,ly-ph)
  c.stroke()
 }
 // Bold outer lane borders
 c.strokeStyle=SKY;c.lineWidth=2.5
 c.beginPath();c.moveTo(cx-26,hy);c.lineTo(cx-340,roadBottom);c.moveTo(cx+26,hy);c.lineTo(cx+340,roadBottom);c.stroke()
 // Dynamic vermilion autonomous predictive path curving gently ahead
 const bend=sin(time*1.55)*44*a3Zoom
 c.strokeStyle='rgba(229,67,43,.28)';c.lineWidth=34*a3Zoom+10;c.lineCap='round'
 c.beginPath();c.moveTo(cx,roadBottom+10);c.quadraticCurveTo(cx+bend,hy+105,cx+bend*.35,hy+6);c.stroke()
 c.strokeStyle=RED;c.lineWidth=4.5
 c.beginPath();c.moveTo(cx,roadBottom+10);c.quadraticCurveTo(cx+bend,hy+105,cx+bend*.35,hy+6);c.stroke()
 // Destination beacon at vanishing point
 dot(cx+bend*.35,hy,5+2*sin(time*5),RED)
 // Hero panoramic headline rising cleanly from the horizon line (zero fade!)
 if(a3Head>0){
  c.save()
  c.beginPath();c.rect(x0,hy-175,w0,152);c.clip()
  c.fillStyle=IVORY;c.font='900 46px '+SANS;c.textAlign='center';c.textBaseline='middle'
  c.fillText('@{t11}',cx,hy-96+(1-a3Head)*110)
  c.fillStyle='#93C5FD';c.font='700 18px '+SANS
  c.fillText('@{t12} · @{t13}',cx,hy-46+(1-a3Head)*90)
  c.restore()
 }
 // Sleek minimal cockpit dashboard lip rising smoothly at bottom
 if(a3Zoom>.45){
  const dash=ease((a3Zoom-.45)/.55)
  const dy=roadBottom-54*dash
  box(cx-280,dy,560,72,'#101726',28)
  c.strokeStyle='rgba(247,244,236,.32)';c.lineWidth=1.8
  c.beginPath();c.roundRect(cx-280,dy,560,72,28);c.stroke()
  // Active steering status bar
  box(cx-110,dy+22,220,5,RED,3)
  dot(cx-165,dy+25,5,'#34D399')
  c.fillStyle=IVORY;c.font='700 13px '+SANS;c.textAlign='left';c.fillText('@{t14}',cx-152,dy+26)
  c.fillStyle='#93C5FD';c.textAlign='right';c.fillText(Math.round(78+sin(time*1.2)*4)+' km/h',cx+178,dy+26)
 }
 c.restore()
}
```

### M6 · Minimal product launch

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Apple Keynote style: soft luminous silver-white, vibrant sky/cobalt blue (#0071E3, #38BDF8), optical glass
// STRICT REDLINE: ZERO purple, ZERO magenta, ZERO orange! Continuous camera motion — never cuts on a static frame!
const BLUE='#0071E3',SKY='#38BDF8',ICE='#E0F2FE',INK='#0F172A',SLATE='#475569',SILVER='#CBD5E1'
const INTER='"Inter","Helvetica Neue","PingFang SC",sans-serif'
// Luminous soft studio cyclorama backdrop (pure silver-white & gentle sky-blue glow)
const studioBg=c.createLinearGradient(0,0,0,540)
studioBg.addColorStop(0,'#FFFFFF');studioBg.addColorStop(.58,'#F4F7FB');studioBg.addColorStop(1,'#E2EBF6')
bg(studioBg)
function softBloom(x,y,r,rgba0){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,rgba0);g.addColorStop(1,'rgba(224,242,254,0)')
 c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()
}
softBloom(220,120,300,'rgba(186,230,253,.42)')
softBloom(760,410,290,'rgba(147,197,253,.32)')
// Helper: machined optical glass card with specular bevel edge
function glassPanel(x,y,w,h,r,fill='rgba(255,255,255,.76)',border='rgba(255,255,255,.95)',shadow=.11){
 c.save();c.shadowColor='rgba(15,23,42,'+shadow+')';c.shadowBlur=32;c.shadowOffsetY=14
 box(x,y,w,h,fill,r);c.restore()
 c.save();c.strokeStyle=border;c.lineWidth=1.4
 c.beginPath();c.roundRect(x,y,w,h,r);c.stroke();c.restore()
}
// === SHOT 1 (0.00s .. 1.85s, QA 0.8s): CONTINUOUS DIAGONAL MONOLITH EDGE SWEEP ===
if(time<1.85){
 const p=time/1.85
 // Enters already moving, slows gently through hero middle, accelerates out-left with motion echo!
 const travel=ease(clamp(p/.72))*1.0+Math.pow(clamp((p-.72)/.28),2.2)*2.6
 const mx=640-travel*280,my=290-travel*24
 const rot=-.16+p*.08
 // Motion-blur echo trail during exit acceleration
 const trail=clamp((p-.68)/.32)
 if(trail>0){
  for(let k=1;k<=3;k++){
   c.save();c.globalAlpha=.14*trail*(1-k*.25)
   local(mx+k*26*trail,my+k*4*trail,rot,()=>{box(-210,-116,420,232,'#93C5FD',26)})
   c.restore()
  }
 }
 // Opposite-parallax keynote typography entering smoothly
 const tx=220+travel*58
 c.save();c.globalAlpha=clamp(1-trail*1.2)
 c.textAlign='left';c.textBaseline='middle'
 c.fillStyle=BLUE;c.font='700 15px '+INTER;c.fillText('AIR ARCHITECTURE',tx-138,142)
 c.fillStyle=INK;c.font='800 46px '+INTER;c.fillText('@{t1}',tx-138,194)
 c.fillStyle=SLATE;c.font='500 18px '+INTER;c.fillText('@{t2}',tx-138,242)
 c.restore()
 // Sculpted titanium-silver & sapphire-glass hardware monolith
 local(mx+130,my+26,rot,()=>{
  // Soft studio floor reflection shadow
  c.save();c.shadowColor='rgba(15,23,42,.16)';c.shadowBlur=44;c.shadowOffsetY=26
  box(-216,-120,432,240,'#94A3B8',28);c.restore()
  // Chamfered aluminum body gradient
  const alu=c.createLinearGradient(-216,-120,216,120)
  alu.addColorStop(0,'#E2E8F0');alu.addColorStop(.45,'#F8FAFC');alu.addColorStop(.75,'#CBD5E1');alu.addColorStop(1,'#94A3B8')
  box(-216,-120,432,240,alu,28)
  // Deep sapphire-blue glass screen inset
  box(-206,-110,412,220,'#0B1930',20)
  c.save();c.beginPath();c.roundRect(-206,-110,412,220,20);c.clip()
  const scr=c.createLinearGradient(-206,-110,206,110)
  scr.addColorStop(0,'#0C1F3F');scr.addColorStop(.5,'#005BB5');scr.addColorStop(1,'#38BDF8')
  c.fillStyle=scr;c.fillRect(-206,-110,412,220)
  // Flowing cyan-white optical wave arcs on display
  c.strokeStyle='rgba(255,255,255,.32)';c.lineWidth=2
  for(let i=0;i<5;i++){
   c.beginPath()
   for(let x=-210;x<=210;x+=12){
    const y=i*22-36+sin(x*.018+time*2.6+i*.7)*28
    x===-210?c.moveTo(x,y):c.lineTo(x,y)
   }
   c.stroke()
  }
  // Sweeping diagonal glass highlight reflection
  const sx=-280+p*640
  c.fillStyle='rgba(255,255,255,.22)'
  c.beginPath();c.moveTo(sx,-130);c.lineTo(sx+74,-130);c.lineTo(sx-42,130);c.lineTo(sx-116,130);c.closePath();c.fill()
  c.restore()
 })
}
// === SHOT 2 (1.85s .. 3.65s, QA 2.3s): EXPLODED FROSTED-GLASS SPATIAL STACK ===
else if(time<3.65){
 const p=(time-1.85)/1.80
 // Enters gliding upward, hovers smoothly in exploded isometric stack, snaps cleanly together at exit
 const enterLift=(1-ease(clamp(p/.38)))*80
 const exitCompress=ease(clamp((p-.72)/.28))
 const gap=(58-exitCompress*44)+sin(p*pi*1.5)*6
 // Top floating keynote header gliding smoothly
 c.save();c.globalAlpha=1-exitCompress*.6
 c.textAlign='center';c.textBaseline='middle'
 c.fillStyle=BLUE;c.font='700 13px '+INTER;c.fillText('NEURAL GLASS ENGINE',480,68+enterLift*.3)
 c.fillStyle=INK;c.font='800 36px '+INTER;c.fillText('@{t3}',480,108+enterLift*.3)
 c.restore()
 // 3 stacked 2.5D perspective glass planes
 const layers=[
  {dy:gap,fill:'rgba(148,163,184,.36)',edge:'#94A3B8',lbl:'@{t4}',accent:'#334155'},
  {dy:0,fill:'rgba(0,113,227,.22)',edge:'#38BDF8',lbl:'3.8× @{t5}',accent:BLUE},
  {dy:-gap,fill:'rgba(255,255,255,.72)',edge:'#FFFFFF',lbl:'120 Hz @{t6}',accent:INK}
 ]
 layers.forEach((ly,idx)=>{
  local(480,308+ly.dy+enterLift*(1+idx*.22),0,()=>{
   c.save()
   c.scale(1,.44)
   c.rotate(-pi/4+.06*sin(p*pi))
   c.shadowColor='rgba(15,23,42,.12)';c.shadowBlur=28;c.shadowOffsetY=16
   box(-145,-145,290,290,ly.fill,28)
   c.strokeStyle=ly.edge;c.lineWidth=2.5
   c.beginPath();c.roundRect(-145,-145,290,290,28);c.stroke()
   // Middle layer: glowing cobalt compute grid (strictly blue + white!)
   if(idx===1){
    for(let gx=-96;gx<=96;gx+=48)for(let gy=-96;gy<=96;gy+=48){
     const on=sin(time*4+gx*.04+gy*.04)>0
     box(gx-14,gy-14,28,28,on?'rgba(56,189,248,.85)':'rgba(0,113,227,.35)',6)
    }
   }
   // Top layer: crisp specular reflection band
   if(idx===2){
    c.fillStyle='rgba(255,255,255,.45)'
    c.beginPath();c.moveTo(-130,-70);c.lineTo(130,-110);c.lineTo(130,-60);c.lineTo(-130,-20);c.closePath();c.fill()
   }
   c.restore()
   // Clean keynote callout lines on left/right
   if(exitCompress<.6){
    const side=idx%2===0?1:-1
    const cx=side*234
    c.save();c.globalAlpha=clamp(1-exitCompress*1.8)
    c.strokeStyle='rgba(0,113,227,.42)';c.lineWidth=1.6
    c.beginPath();c.moveTo(side*152,0);c.lineTo(cx-side*18,0);c.stroke()
    dot(side*152,0,4,BLUE)
    c.textAlign=side>0?'left':'right';c.textBaseline='middle'
    c.fillStyle=ly.accent;c.font='800 18px '+INTER
    c.fillText(ly.lbl,cx-side*8,0)
    c.restore()
   }
  })
 })
}
// === SHOT 3 (3.65s .. 6.00s, QA 3.8s, 4.6s HERO POSTER, 5.6s LIVE PUSH-IN): FLOATING HERO DISPLAY ===
else{
 const p=(time-3.65)/2.35
 const arrive=ease(clamp(p/.32))
 // Continuous smooth luxury camera push-in (never freezes static!)
 const camZoom=.95+.07*arrive+.075*ease(clamp((p-.32)/.68))
 const floatY=sin(time*1.4)*5+(1-arrive)*56
 const exitGlaze=clamp((p-.86)/.14)
 local(480,270,0,()=>{
  c.scale(camZoom,camZoom)
  // Top crisp Inter keynote headline
  c.save();c.globalAlpha=arrive
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=BLUE;c.font='700 13px '+INTER;c.fillText('SPATIAL STUDIO PRO',0,-206+(1-arrive)*16)
  c.fillStyle=INK;c.font='800 38px '+INTER;c.fillText('@{t7}',0,-164+(1-arrive)*22)
  c.restore()
  // Centerpiece floating machined-titanium display frame
  local(0,30+floatY,(-.025+.022*sin(p*pi))*(1-arrive*.35),()=>{
   c.save();c.shadowColor='rgba(15,23,42,.18)';c.shadowBlur=48;c.shadowOffsetY=24
   box(-246,-136,492,272,'#94A3B8',28);c.restore()
   // Machined outer titanium rim
   const rim=c.createLinearGradient(-246,-136,246,136)
   rim.addColorStop(0,'#E2E8F0');rim.addColorStop(.5,'#94A3B8');rim.addColorStop(1,'#CBD5E1')
   box(-246,-136,492,272,rim,28)
   box(-240,-130,480,260,'#0B1426',24)
   // Clipped live spatial interface (pure cobalt, sky-blue, crisp white — ZERO purple/orange!)
   c.save();c.beginPath();c.roundRect(-232,-122,464,244,18);c.clip()
   const sg=c.createLinearGradient(-232,-122,232,122)
   sg.addColorStop(0,'#09172E');sg.addColorStop(.55,'#0D326D');sg.addColorStop(1,'#0071E3')
   c.fillStyle=sg;c.fillRect(-232,-122,464,244)
   softBloom(-90,-24,180,'rgba(56,189,248,.34)')
   softBloom(130,60,150,'rgba(147,197,253,.28)')
   // Minimalist top status dots strictly in icy silver/blue tones
   ;['rgba(255,255,255,.35)','rgba(255,255,255,.55)','#38BDF8'].forEach((col,i)=>dot(-202+i*15,-98,4,col))
   c.fillStyle='rgba(255,255,255,.78)';c.font='600 12px '+INTER;c.textAlign='center';c.textBaseline='middle'
   c.fillText('Live Neural Engine',0,-98)
   // Left frosted glass live waveform card
   box(-206,-70,236,166,'rgba(255,255,255,.11)',14)
   c.strokeStyle='rgba(255,255,255,.24)';c.lineWidth=1;c.beginPath();c.roundRect(-206,-70,236,166,14);c.stroke()
   c.textAlign='left';c.fillStyle='#BAE6FD';c.font='700 11px '+INTER;c.fillText('REAL-TIME PIPELINE',-188,-46)
   c.fillStyle='#FFFFFF';c.font='800 34px '+INTER;c.fillText('120 FPS',-188,-10)
   for(let i=0;i<18;i++){
    const bh=14+30*Math.abs(sin(time*3.8+i*.42))
    box(-188+i*11.2,78-bh,6.5,bh,i>11?'#38BDF8':'rgba(255,255,255,.88)',3)
   }
   // Right stacked glass metric tiles
   box(44,-70,162,76,'rgba(255,255,255,.14)',14)
   c.textAlign='center';c.fillStyle='#FFFFFF';c.font='800 24px '+INTER;c.fillText('M4 PRO',125,-38)
   c.fillStyle='#BAE6FD';c.font='600 12px '+INTER;c.fillText('@{t8}',125,-12)
   box(44,20,162,76,'rgba(56,189,248,.28)',14)
   c.strokeStyle='rgba(186,230,253,.45)';c.lineWidth=1;c.beginPath();c.roundRect(44,20,162,76,14);c.stroke()
   c.fillStyle='#FFFFFF';c.font='800 26px '+INTER;c.fillText('3.8×',125,52)
   c.fillStyle='#E0F2FE';c.font='600 12px '+INTER;c.fillText('@{t9}',125,78)
   // Continuous diagonal optical specular sweep
   const sx=-320+((p*680)%720)
   c.fillStyle='rgba(255,255,255,.11)'
   c.beginPath();c.moveTo(sx,-130);c.lineTo(sx+68,-130);c.lineTo(sx-44,130);c.lineTo(sx-112,130);c.closePath();c.fill()
   c.restore()
  })
  // Left & right floating frosted glass spec pills drifting gently in parallax
  const pillA=phase(3.95,4.52),pillB=phase(4.12,4.68)
  const parX=sin(p*pi)*8
  ;[
   {x:-318-parX,y:-12,t:'@{t10}',s:'@{t11}',f:pillA},
   {x:318+parX,y:74,t:'@{t12}',s:'@{t13}',f:pillB}
  ].forEach(pl=>{
   if(pl.f<=0)return
   const py=pl.y+(1-pl.f)*26
   c.save();c.globalAlpha=pl.f
   glassPanel(pl.x-82,py-32,164,64,16,'rgba(255,255,255,.86)','rgba(255,255,255,.98)',.09)
   c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=INK;c.font='800 17px '+INTER;c.fillText(pl.t,pl.x,py-8)
   c.fillStyle=BLUE;c.font='600 12px '+INTER;c.fillText(pl.s,pl.x,py+15)
   c.restore()
  })
  // Clean exit acceleration luminous veil near 6.0s
  if(exitGlaze>0){
   box(-520,-320,1040,640,'rgba(244,247,251,'+(exitGlaze*.45)+')')
  }
 })
}
```

### M7 · Sparse beat cuts

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Swiss Minimalist Beat-Cut: one idea per shot, vast negative space, single accent (#E5432B), tight-tracked sans-serif
// STRICT REDLINES: mask-reveal text only, steady camera, NO periods, NO shockwaves, NO particles, NO glow, NO bounce, NO meta-labels
const IVORY='#FBFAF7',INK='#14161A',RED='#E5432B'
const SANS='"Helvetica Neue","PingFang SC",sans-serif'
// 5 crisp beat cuts aligned cleanly to 5 QA frames:
// Beat 0 [0.00..1.50] (QA 0.8s): Ivory — @{t1}
// Beat 1 [1.50..3.00] (QA 2.3s): Obsidian — @{t2}
// Beat 2 [3.00..4.20] (QA 3.8s): Ivory — @{t3}
// Beat 3 [4.20..5.20] (QA 4.6s HERO POSTER): Full Vermilion — @{t4}
// Beat 4 [5.20..6.00] (QA 5.6s): Obsidian — @{t5}
const cuts=[0,1.50,3.00,4.20,5.20,6.00]
let step=0
for(let i=0;i<5;i++)if(time>=cuts[i])step=i
const lt=time-cuts[step],dur=cuts[step+1]-cuts[step]
// Crisp non-bouncy cubic ease-out for rhythmic UI actions & text mask reveals
const qOut=x=>{const k=clamp(x);return 1-Math.pow(1-k,3)}
const reveal=qOut(lt/.24)
const subBeat=qOut((lt-.38)/.22)
const themes=[
 {bg:IVORY,fg:INK,acc:RED,dim:'rgba(20,22,26,.12)',num:'01',title:'@{t1}'},
 {bg:INK,fg:IVORY,acc:RED,dim:'rgba(251,250,247,.14)',num:'02',title:'@{t2}'},
 {bg:IVORY,fg:INK,acc:RED,dim:'rgba(20,22,26,.12)',num:'03',title:'@{t3}'},
 {bg:RED,fg:IVORY,acc:INK,dim:'rgba(251,250,247,.26)',num:'04',title:'@{t4}'},
 {bg:INK,fg:IVORY,acc:RED,dim:'rgba(251,250,247,.14)',num:'05',title:'@{t5}'}
]
const th=themes[step]
bg(th.bg)
// Crisp ultra-minimal Swiss index corner (no BPM meta-label!)
c.save()
c.fillStyle=th.fg;c.globalAlpha=.46
c.font='700 14px '+SANS;c.textAlign='left';c.textBaseline='middle'
c.fillText(th.num,72,64)
c.textAlign='right';c.fillText('05',888,64)
// Minimal thin horizontal hairline spanning top margin
c.fillStyle=th.dim;c.fillRect(108,63,744,1.2)
c.fillStyle=th.acc;c.fillRect(108,62.5,744*((step+clamp(lt/dur))/5),2.2)
c.restore()
// Center generous-whitespace single-idea Swiss geometric icon (steady camera, crisp beat-synced sub-action!)
local(480,226,0,()=>{
 if(step===0){
  // Beat 1: Clean 3x3 spreadsheet matrix — accent cell snaps crisply across row on sub-beat
  const cols=3,rows=3,cw=66,ch=40,gap=10
  const ox=-(cols*cw+(cols-1)*gap)/2,oy=-(rows*ch+(rows-1)*gap)/2
  for(let r=0;r<rows;r++){
   for(let k=0;k<cols;k++){
    const idx=r*cols+k,st=qOut((lt-idx*.022)/.18)
    const cx=ox+k*(cw+gap),cy=oy+r*(ch+gap)
    const isHit=(r===1&&k===1&&subBeat<.5)||(r===1&&k===2&&subBeat>=.5)
    c.save();c.beginPath();c.rect(cx,cy,cw,ch);c.clip()
    box(cx,cy+(1-st)*ch,cw,ch,isHit?th.acc:th.dim,4)
    if(r===0)box(cx,cy+(1-st)*ch,cw,8,th.fg,2)
    c.restore()
   }
  }
 }else if(step===1){
  // Beat 2: Clean weekly report editorial bars snapping horizontally to exact column grid
  const widths=[240,196,268,144]
  widths.forEach((w,i)=>{
   const bw=w*(i===2?(.45+.55*subBeat):qOut((lt-i*.04)/.20))
   box(-134,-66+i*40,bw,22,i===2?th.acc:th.fg,3)
  })
  // Crisp right margin rule
  box(144,-66,3,142,th.dim,0)
 }else if(step===2){
  // Beat 3: Verification aperture ring + precision vermilion checkmark drawn on the beat
  const r=74
  c.strokeStyle=th.dim;c.lineWidth=8
  c.beginPath();c.arc(0,0,r,0,pi*2);c.stroke()
  c.strokeStyle=th.fg;c.lineWidth=8;c.lineCap='butt'
  c.beginPath();c.arc(0,0,r,-pi/2,-pi/2+pi*2*reveal);c.stroke()
  // Precision checkmark snapping cleanly in on sub-beat
  if(subBeat>0){
   c.strokeStyle=th.acc;c.lineWidth=11;c.lineCap='square';c.lineJoin='miter'
   c.beginPath();c.moveTo(-30,2)
   const s1=clamp(subBeat*2.2),s2=clamp((subBeat-.45)*1.82)
   c.lineTo(-30+22*s1,2+22*s1)
   if(s2>0)c.lineTo(-8+44*s2,24-48*s2)
   c.stroke()
  }
 }else if(step===3){
  // Beat 4 (4.6s HERO POSTER on full-bleed vermilion!): Bold Swiss directional execution chevron
  const s=reveal
  // Crisp minimalist outer square architectural frame
  c.strokeStyle='rgba(251,250,247,.35)';c.lineWidth=2.5
  c.strokeRect(-92,-76,184,152)
  // Twin kinetic forward chevrons sliding cleanly into exact alignment inside hard mask
  c.save();c.beginPath();c.rect(-92,-76,184,152);c.clip()
  const shift=(1-s)*120+subBeat*14
  ;[-36,22].forEach((ox,i)=>{
   c.strokeStyle=IVORY;c.lineWidth=14;c.lineCap='square';c.lineJoin='miter'
   c.beginPath()
   c.moveTo(ox-22-shift,-36);c.lineTo(ox+14-shift,0);c.lineTo(ox-22-shift,36)
   c.stroke()
  })
  c.restore()
 }else{
  // Beat 5 (5.6s finale): Singular solid vermilion square anchor & calm precision crosshair
  const sz=68*reveal
  box(-sz/2,-sz/2,sz,sz,th.acc,0)
  // Minimal expanding architectural corner brackets
  const br=62+subBeat*18
  c.strokeStyle=th.fg;c.lineWidth=2.5
  ;[-1,1].forEach(sx=>[-1,1].forEach(sy=>{
   c.beginPath();c.moveTo(sx*br,sy*(br-18));c.lineTo(sx*br,sy*br);c.lineTo(sx*(br-18),sy*br);c.stroke()
  }))
 }
})
// Tight-tracked sans-serif headline revealed strictly via clean horizontal clip-mask (ZERO periods, ZERO bounce!)
c.save()
c.beginPath();c.rect(80,348,800,82);c.clip()
c.fillStyle=th.fg;c.font='900 54px '+SANS;c.textAlign='center';c.textBaseline='middle'
c.fillText(th.title,480,388+(1-reveal)*78)
c.restore()
// Minimal bottom 5-step Swiss beat bar
for(let i=0;i<5;i++){
 const bx=338+i*60
 box(bx,474,44,4,i===step?th.acc:th.dim,0)
}
```

### M8 · Spoken word captions

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Voiceover + Word-Synced Captions: pure white/warm paper (#FBFAF7), SINGLE font family, crisp black type
// STRICT REDLINES: NO period, NO highlight/selection box behind words, slow single drift per cut, 16th-note scene cuts, NO meta-labels!
const PAPER='#FBFAF7',INK='#1B1B1B',RED='#E5432B',SOFT='#B8B4AC'
const FONT='"PingFang SC","Helvetica Neue",sans-serif'
bg(PAPER)
// 4 documentary visual scenes switching cleanly on musical 16th-note cuts (0..1.75s, 1.75..3.15s, 3.15..4.25s, 4.25..6.0s)
// Each scene performs ONE continuous gentle Ken Burns drift!
const scIdx=time<1.75?0:time<3.15?1:time<4.25?2:3
const scT=scIdx===0?time/1.75:scIdx===1?(time-1.75)/1.40:scIdx===2?(time-3.15)/1.10:(time-4.25)/1.75
// Upper framed photographic editorial plate (clean thin hairline border, zero badges/watermarks)
const fx=110,fy=54,fw=740,fh=292
c.save()
c.shadowColor='rgba(24,24,22,.08)';c.shadowBlur=24;c.shadowOffsetY=10
box(fx,fy,fw,fh,'#FFFFFF',10)
c.restore()
c.save()
c.beginPath();c.roundRect(fx+6,fy+6,fw-12,fh-12,7);c.clip()
if(scIdx===0){
 // Scene 0 (0.0..2.0s, QA 0.8s): Sunlit minimalist creator studio desk by tall window (slow drift right)
 local(480-16+scT*32,200,0,()=>{
  c.scale(1.03+scT*.035,1.03+scT*.035)
  const wall=c.createLinearGradient(-380,-150,380,150)
  wall.addColorStop(0,'#EEF2F6');wall.addColorStop(.55,'#F8F6F0');wall.addColorStop(1,'#E4DFD3')
  c.fillStyle=wall;c.fillRect(-400,-160,800,320)
  // Tall architectural studio window casting angled morning light shafts
  box(-290,-145,210,205,'#DCEAF7',2)
  // Distant hazy urban ridge outside window
  c.fillStyle='#B4C7DC'
  c.beginPath();c.moveTo(-290,60);c.lineTo(-240,18);c.lineTo(-180,36);c.lineTo(-120,6);c.lineTo(-80,26);c.lineTo(-80,60);c.closePath();c.fill()
  // Crisp window mullions
  box(-188,-145,6,205,'#F5F3EE');box(-290,-45,210,6,'#F5F3EE')
  // Diagonal warm sunlight shaft across room
  c.fillStyle='rgba(255,246,214,.32)'
  c.beginPath();c.moveTo(-280,-140);c.lineTo(-80,-140);c.lineTo(150,150);c.lineTo(-140,150);c.closePath();c.fill()
  // Warm oak tabletop in foreground
  box(-400,56,800,110,'#C9A982');box(-400,56,800,6,'#DFC5A2')
  // Minimalist aluminum studio monitor & open sketchbook on desk
  box(-38,-68,236,136,'#1E2430',8);box(-30,-60,220,116,'#0F172A',4)
  box(64,68,32,20,'#94A3B8');box(36,86,88,6,'#CBD5E1',3)
  // Clean editorial layout blocks on screen
  box(-14,-44,188,12,'#334155',3);box(-14,-22,118,52,'#1E293B',4);box(114,-22,60,52,'#E5432B',4)
  // Ceramic coffee cup on right with delicate rising steam curl
  box(236,34,42,46,'#FAF8F3',6);c.strokeStyle='#FAF8F3';c.lineWidth=4;c.beginPath();c.arc(280,57,11,-pi/2,pi/2);c.stroke()
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2;c.lineCap='round'
  c.beginPath();c.moveTo(256,24);c.quadraticCurveTo(248+sin(time*3)*4,10,258,-2);c.stroke()
 })
}else if(scIdx===1){
 // Scene 1 (2.0..3.9s, QA 2.3s & 3.8s): Warm acoustic podcast / voiceover studio (slow steady push-in)
 local(480,200,0,()=>{
  c.scale(1.0+scT*.085,1.0+scT*.085)
  const room=c.createLinearGradient(0,-150,0,150)
  room.addColorStop(0,'#1B1E26');room.addColorStop(1,'#292524')
  c.fillStyle=room;c.fillRect(-400,-160,800,320)
  // Vertical warm walnut acoustic wood slats
  for(let x=-360;x<=360;x+=26){box(x,-150,14,300,'#3B3028',0)}
  // Soft warm overhead key lamp pool
  const lamp=c.createRadialGradient(140,-80,10,140,-60,260)
  lamp.addColorStop(0,'rgba(253,230,138,.36)');lamp.addColorStop(1,'rgba(253,230,138,0)')
  c.fillStyle=lamp;c.fillRect(-400,-160,800,320)
  // Studio boom arm & broadcast condenser microphone silhouette
  c.strokeStyle='#0F1218';c.lineWidth=9;c.lineCap='round'
  c.beginPath();c.moveTo(-290,145);c.lineTo(-140,-18);c.lineTo(-26,-22);c.stroke()
  // Shock mount ring & capsule
  c.strokeStyle='#64748B';c.lineWidth=3;c.beginPath();c.arc(-8,-22,36,0,pi*2);c.stroke()
  box(-34,-38,76,34,'#111318',16)
  box(16,-36,24,30,'#334155',10)
  dot(-18,-21,4,RED)
  // Subtle foreground desk console with soft warm acoustic meter ticks
  box(-400,82,800,84,'#14161C')
  for(let i=0;i<24;i++){
   const lv=6+16*Math.abs(sin(time*5.2+i*.5))*Math.exp(-Math.pow((i-12)/7,2))
   box(60+i*11,116-lv,5,lv,i>16?RED:'#94A3B8',2)
  }
 })
}else if(scIdx===2){
 // Scene 2 (3.15..4.25s, QA 3.8s): Overhead warm-sunlight editorial script pages & fountain pen (gentle drift left)
 local(480+14-scT*28,200,0,()=>{
  c.scale(1.03+scT*.04,1.03+scT*.04)
  // Warm limestone studio desk surface
  const desk=c.createLinearGradient(-380,-150,380,150)
  desk.addColorStop(0,'#D9D2C5');desk.addColorStop(1,'#C4BBAE')
  c.fillStyle=desk;c.fillRect(-400,-160,800,320)
  // Layered crisp manuscript sheets with soft cast shadow
  local(-12,8,-.04,()=>{
   c.save();c.shadowColor='rgba(28,24,18,.18)';c.shadowBlur=22;c.shadowOffsetY=10
   box(-210,-118,420,236,'#FAF8F3',4);c.restore()
   // Printed editorial paragraph bars & vermilion margin highlight
   box(-172,-82,164,14,'#1E2430',2)
   for(let r=0;r<5;r++)box(-172,-46+r*24,336-(r%2)*58,7,'#CBD5E1',2)
   box(-172,2,188,8,'rgba(229,67,43,.32)',2)
   box(-172,78,128,16,'#E5432B',3)
  })
  // Matte black & brass fountain pen resting diagonally across lower right
  local(168,54,-.48,()=>{
   box(-132,-7,228,14,'#181A20',6);box(92,-5,24,10,'#C9A25B',2);box(-48,-7,8,14,'#C9A25B',0)
  })
  // Angled afternoon window-blind light bars across desk
  c.fillStyle='rgba(255,250,232,.22)'
  for(let k=-2;k<=2;k++){
   c.beginPath();c.moveTo(-400,k*76-60);c.lineTo(400,k*76-150);c.lineTo(400,k*76-112);c.lineTo(-400,k*76-22);c.closePath();c.fill()
  }
 })
}else{
 // Scene 3 (4.25..6.0s, QA 4.6s HERO POSTER & 5.6s): Expansive serene twilight horizon (slow upward pan)
 local(480,208-scT*20,0,()=>{
  c.scale(1.03+scT*.05,1.03+scT*.05)
  const dusk=c.createLinearGradient(0,-160,0,150)
  dusk.addColorStop(0,'#1D2B44');dusk.addColorStop(.52,'#496280');dusk.addColorStop(.82,'#D9A782');dusk.addColorStop(1,'#F3D5B5')
  c.fillStyle=dusk;c.fillRect(-400,-160,800,330)
  // Warm setting sun glow behind distant layered ridges
  const sun=c.createRadialGradient(110,44,8,110,44,190)
  sun.addColorStop(0,'rgba(255,244,214,.75)');sun.addColorStop(.5,'rgba(236,158,108,.28)');sun.addColorStop(1,'rgba(236,158,108,0)')
  c.fillStyle=sun;c.fillRect(-400,-160,800,330)
  // 3 layered distant atmospheric mountain ridges
  const drawRidge=(y0,amp,freq,ph,col)=>{
   c.fillStyle=col;c.beginPath();c.moveTo(-400,170)
   for(let x=-400;x<=400;x+=16)c.lineTo(x,y0+sin(x*freq+ph)*amp+cos(x*freq*2.1)*amp*.35)
   c.lineTo(400,170);c.closePath();c.fill()
  }
  drawRidge(48,26,.007,1.2,'#364963')
  drawRidge(78,20,.009,3.1,'#243145')
  drawRidge(112,14,.011,.6,'#151C28')
  // Calm warm architectural railing silhouette in lower foreground
  c.strokeStyle='rgba(248,246,240,.22)';c.lineWidth=1.5
  c.beginPath();c.moveTo(-400,126);c.lineTo(400,126);c.stroke()
 })
}
c.restore()
// Clean subtle frame hairline
c.strokeStyle='rgba(27,27,27,.10)';c.lineWidth=1
c.beginPath();c.roundRect(fx+6,fy+6,fw-12,fh-12,7);c.stroke()
// Minimalist acoustic speech rhythm hairlines (understated editorial cadence, no flashy bars)
for(let i=0;i<44;i++){
 const env=Math.exp(-Math.pow((i-22)/13,2))
 const amp=3+11*Math.abs(sin(time*6.4+i*.62))*env
 box(216+i*12,374-amp/2,2,amp,Math.abs(i-22)<5?'rgba(229,67,43,.65)':'rgba(27,27,27,.18)',1)
}
// Word-by-word synced spoken captions (SINGLE font, pure black + optional vermilion key text, ZERO selection boxes, ZERO periods!)
const seg1=[
 {w:'@{t1}',t:.18,key:false},
 {w:'@{t2}',t:.82,key:false},
 {w:'@{t3}',t:1.48,key:true}
]
const seg2=[
 {w:'@{t4}',t:2.88,key:false},
 {w:'@{t5}',t:3.45,key:false},
 {w:'@{t6}',t:4.12,key:true}
]
const activeSeg=time<2.75?seg1:seg2
// Compute natural centered inline word layout with crisp spacing
c.font='700 40px '+FONT
c.textAlign='left';c.textBaseline='middle'
const gap=22
const widths=activeSeg.map(it=>c.measureText(it.w).width)
const totalW=widths.reduce((a,b)=>a+b,0)+gap*(activeSeg.length-1)
let curX=480-totalW/2
activeSeg.forEach((it,i)=>{
 const on=time>=it.t
 const pop=on?ease(clamp((time-it.t)/.18)):0
 const y=438+(1-pop)*10
 c.save()
 c.globalAlpha=on?(.25+.75*pop):.14
 c.fillStyle=on&&it.key?RED:INK
 c.fillText(it.w,curX,y)
 c.restore()
 curX+=widths[i]+gap
})
// Second gentle closing line emerging smoothly at 4.95..5.75s (zero box, zero period!)
const tail=phase(4.92,5.62)
if(tail>0){
 c.save();c.globalAlpha=tail*.68
 c.fillStyle=INK;c.font='500 18px '+FONT;c.textAlign='center';c.textBaseline='middle'
 c.fillText('@{t7}   @{t8}',480,488+(1-tail)*8)
 c.restore()
}
```

### M9 · From disorder to clarity

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Continuous Emotional Arc: Chaos -> Control -> Clarity (ZERO particles, ZERO hard cuts, ZERO UI chrome, poster-worthy every frame!)
// Same 9 sculpted architectural ledger planes morph smoothly from tangled entropy -> rhythmic parallel order -> singular calm horizon
const SANS='"PingFang SC","Helvetica Neue",sans-serif'
// Smooth macro blend phases
const toOrder=phase(1.35,3.25)
const toClear=phase(3.48,4.62)
const afterGlow=phase(4.65,5.95)
// Background transitions seamlessly from turbulent nocturnal slate (#121620) -> warm mist -> crisp ivory (#F7F5EF)
const mix=(a,b,k)=>Math.round(a+(b-a)*k)
const bgR=mix(mix(18,46,toOrder),247,toClear)
const bgG=mix(mix(22,52,toOrder),245,toClear)
const bgB=mix(mix(32,64,toOrder),239,toClear)
bg('rgb('+bgR+','+bgG+','+bgB+')')
// Subtle directional studio light depth (shifting from tense narrow overhead beam to wide warm daylight)
const lightG=c.createRadialGradient(480,140+toClear*80,20,480,240,420+toClear*220)
lightG.addColorStop(0,toClear>.5?'rgba(255,253,246,.85)':'rgba(148,176,214,'+(.14+.12*toOrder)+')')
lightG.addColorStop(1,'rgba(0,0,0,0)')
c.fillStyle=lightG;c.fillRect(0,0,960,540)
// Subtle depth-of-field ambient architectural grid emerging softly during Control, fading cleanly in Clarity
const gridA=toOrder*(1-toClear)*.12
if(gridA>.005){
 c.strokeStyle='rgba(247,245,239,'+gridA+')';c.lineWidth=1
 for(let x=120;x<=840;x+=80){c.beginPath();c.moveTo(x,70);c.lineTo(x,470);c.stroke()}
 for(let y=100;y<=440;y+=68){c.beginPath();c.moveTo(100,y);c.lineTo(860,y);c.stroke()}
}
// 9 persistent sculpted architectural planes (inspired by editorial ledger sheets)
// Staggered quintic easing gives luxury tactile choreography
const quint=x=>{const k=clamp(x);return k*k*k*(10+k*(-15+6*k))}
const N=9
for(let i=0;i<N;i++){
 const f=i/(N-1)
 const stag=i*.085
 const m1=quint((time-1.25-stag)/1.65)
 const m2=quint((time-3.35-stag*.75)/1.12)
 // Act 1 (Chaos): steeply tilted, clashing angles, crowded overlapping depth planes
 const chaosX=240+rand(i*17+3)*480+sin(time*1.35+i*1.9)*26
 const chaosY=152+rand(i*29+5)*236+cos(time*1.15+i*2.3)*22
 const chaosAng=(rand(i*41+7)-.5)*1.65+sin(time*1.1+i)*.14
 const chaosW=230+rand(i*11)*90,chaosH=54+rand(i*13)*34
 // Act 2 (Control): crisp rhythmic parallel vertical columns / precision deck
 const ordX=156+i*81
 const ordY=272+sin(i*.55)*12*(1-m1*.7)
 const ordAng=0
 const ordW=58,ordH=216
 // Act 3 (Clarity): all 9 planes rotate/thin seamlessly into ONE continuous minimalist horizon rule at y=334
 const clrX=164+i*79
 const clrY=336
 const clrAng=0
 const clrW=76,clrH=5.5
 // Continuous interpolation 0 -> 1 -> 2
 const x01=chaosX+(ordX-chaosX)*m1,y01=chaosY+(ordY-chaosY)*m1,a01=chaosAng+(ordAng-chaosAng)*m1
 const w01=chaosW+(ordW-chaosW)*m1,h01=chaosH+(ordH-chaosH)*m1
 const x=x01+(clrX-x01)*m2,y=y01+(clrY-y01)*m2,ang=a01+(clrAng-a01)*m2
 const w=w01+(clrW-w01)*m2,h=h01+(clrH-h01)*m2
 const isHero=i===4 // Center plane is the signature vermilion focal anchor!
 // Smooth color evolution per plane
 const darkShade=28+i*7
 const fillCol=isHero?'#E5432B':m2>.55?'#1C2029':'rgb('+(darkShade+Math.round(m1*24))+','+(darkShade+6+Math.round(m1*28))+','+(darkShade+18+Math.round(m1*34))+')'
 local(x,y,ang,()=>{
  // Soft layered contact shadow (fades cleanly as planes become crisp horizon hairlines)
  if(m2<.85){
   c.save()
   c.shadowColor='rgba(6,8,14,'+(.38*(1-m2))+')'
   c.shadowBlur=22*(1-m2*.6);c.shadowOffsetY=10*(1-m2)
   box(-w/2,-h/2,w,h,fillCol,4*(1-m2*.6))
   c.restore()
  }else{
   box(-w/2,-h/2,w,h,fillCol,2)
  }
  // Crisp rim highlight & subtle interior architectural ledger lines on each plane during Chaos & Control
  if(m2<.72){
   c.save();c.globalAlpha=1-m2*1.35
   c.strokeStyle=isHero?'rgba(255,255,255,.38)':'rgba(247,245,239,.18)';c.lineWidth=1.1
   c.beginPath();c.roundRect(-w/2,-h/2,w,h,4);c.stroke()
   // Interior calibrated data ticks (jumbled in Chaos, neatly spaced in Control)
   const lines=3
   for(let l=0;l<lines;l++){
    const ly=-h*.28+l*(h*.28)
    box(-w*.34,ly,w*(.48+rand(i*7+l)*.22),2.5,isHero?'rgba(255,255,255,.55)':'rgba(247,245,239,.25)',1)
   }
   c.restore()
  }
 })
}
// Act 1 -> Act 2 subtle poetic whisper words that dissolve gracefully before Clarity
const chaosWordA=(1-phase(1.45,2.15))*phase(.15,.75)
if(chaosWordA>.01){
 c.save();c.globalAlpha=.38*chaosWordA
 c.fillStyle='#E2E8F0';c.font='700 22px '+SANS;c.textAlign='center';c.textBaseline='middle'
 c.fillText('@{t1}',480,468)
 c.restore()
}
const ctrlWordA=phase(2.05,2.65)*(1-phase(3.42,3.92))
if(ctrlWordA>.01){
 c.save();c.globalAlpha=.72*ctrlWordA
 c.fillStyle='#F7F5EF';c.font='700 22px '+SANS;c.textAlign='center';c.textBaseline='middle'
 c.fillText('@{t2}',480,468)
 c.restore()
}
// === ACT 3: CLARITY POSTER STATEMENT RISING CALMLY ABOVE THE UNIFIED HORIZON ===
const quoteP=phase(3.95,4.68)
if(quoteP>0){
 c.save()
 c.beginPath();c.rect(120,170,720,152);c.clip()
 c.fillStyle='#171A21';c.font='900 58px '+SANS;c.textAlign='center';c.textBaseline='middle'
 c.fillText('@{t3}',480,254+(1-quoteP)*64)
 c.restore()
 // Refined vermilion registration dot above center horizon
 dot(480,312,3.5*quoteP,'#E5432B')
}
// Calm secondary conclusion line & warm sunlight sweep through 4.7..5.95s
const subP=phase(4.78,5.55)
if(subP>0){
 c.save();c.globalAlpha=subP*.84
 c.fillStyle='#3A3F4B';c.font='700 22px '+SANS;c.textAlign='center';c.textBaseline='middle'
 c.fillText('@{t4}',480,388+(1-subP)*16)
 c.restore()
}
// Delicate architectural outer margin hairline arriving smoothly during final hold
if(afterGlow>0){
 c.save();c.strokeStyle='rgba(23,26,33,'+(.14*afterGlow)+')';c.lineWidth=1.2
 c.strokeRect(56,42,848,456);c.restore()
 // Subtle diagonal morning sunlight sheen across the serene ivory poster
 const sx=-220+afterGlow*1220
 const sheen=c.createLinearGradient(sx-120,0,sx+120,540)
 sheen.addColorStop(0,'rgba(255,255,255,0)');sheen.addColorStop(.5,'rgba(255,252,240,.32)');sheen.addColorStop(1,'rgba(255,255,255,0)')
 c.fillStyle=sheen;c.fillRect(0,0,960,540)
}
```

### M10 · Making an abstraction visible

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Abstract Emotional Portrait: "@{t1} (Overthinking)" -> "@{t2} (Open Stillness)"
// Pure form, typography & atmospheric color evolution — ZERO literal people, ZERO objects, ZERO UI status chrome!
const SERIF='Georgia,"Songti SC","STSong","PingFang SC",serif'
const SANS='"PingFang SC","Helvetica Neue",sans-serif'
// Continuous emotional metamorphosis across 0..6s:
// Act 1 (0.0..1.9s, QA 0.8s): Tense, compressed, high-frequency intersecting indigo/vermilion loops + claustrophobic overlapping thoughts
// Act 2 (1.9..3.9s, QA 2.3s & 3.8s): Loops physically unspool and widen, color temperature opens from midnight indigo to serene twilight
// Act 3 (3.9..6.0s, QA 4.6s HERO POSTER & 5.6s): Serene luminous dawn-mist horizon, wide calm breath-waves, weightless poetic stillness
const unwind=phase(1.85,4.15)
const dawn=phase(3.45,5.15)
const breathe=phase(4.45,5.95)
const lerp=(a,b,k)=>Math.round(a+(b-a)*k)
// Atmospheric sky gradient morphing smoothly from dense midnight indigo -> twilight teal -> serene warm dawn alabaster
const topCol='rgb('+lerp(11,lerp(20,34,dawn),unwind)+','+lerp(14,lerp(34,54,dawn),unwind)+','+lerp(30,lerp(56,82,dawn),unwind)+')'
const midCol='rgb('+lerp(22,lerp(34,196,dawn),unwind)+','+lerp(22,lerp(58,205,dawn),unwind)+','+lerp(48,lerp(82,212,dawn),unwind)+')'
const botCol='rgb('+lerp(15,lerp(26,244,dawn),unwind)+','+lerp(16,lerp(42,239,dawn),unwind)+','+lerp(36,lerp(62,230,dawn),unwind)+')'
const sky=c.createLinearGradient(0,0,0,540)
sky.addColorStop(0,topCol);sky.addColorStop(.54,midCol);sky.addColorStop(1,botCol)
bg(sky)
// Core emotional luminosity: tense crimson-ember pulse in Act 1 -> wide golden-alabaster calm aura in Act 3
const auraR=190+unwind*210+breathe*90
const auraY=266+dawn*36
const aura=c.createRadialGradient(480,auraY,8,480,auraY,auraR)
if(dawn<.5){
 aura.addColorStop(0,'rgba(229,67,43,'+(.42*(1-dawn*1.6))+')')
 aura.addColorStop(.48,'rgba(124,92,196,'+(.22*(1-dawn))+')')
 aura.addColorStop(1,'rgba(15,20,40,0)')
}else{
 const dk=(dawn-.5)*2
 aura.addColorStop(0,'rgba(255,244,218,'+(.68*dk)+')')
 aura.addColorStop(.45,'rgba(229,142,102,'+(.24*dk)+')')
 aura.addColorStop(1,'rgba(244,239,230,0)')
}
c.fillStyle=aura;c.fillRect(0,0,960,540)
// === MORPHING GEOMETRY: 22 TENSE ELLIPTICAL THOUGHT-LOOPS UNSPOOLING INTO CALM BREATHING CONTOURS ===
const N=22
for(let i=0;i<N;i++){
 const f=i/(N-1)
 // Act 1: tightly pinched overlapping ellipses vibrating around center
 const tenseRx=64+i*8.5
 const tenseRy=22+i*3.2
 const tenseAng=(i/N)*pi+sin(time*2.6+i*.9)*.34
 const jitterX=sin(time*4.8+i*1.7)*7*(1-unwind)
 const jitterY=cos(time*4.2+i*2.1)*6*(1-unwind)
 // Act 2 -> 3: ellipses smoothly expand, untangle to horizontal, and flatten into serene wide oceanic breath waves
 const calmRx=110+i*26+breathe*44
 const calmRy=calmRx*(.82-.58*dawn)
 const ang=tenseAng*(1-unwind)
 const rx=tenseRx+(calmRx-tenseRx)*unwind
 const ry=tenseRy+(calmRy-tenseRy)*unwind
 const cy=266+dawn*(158+(i-N/2)*5.2)+jitterY
 local(480+jitterX,cy,ang,()=>{
  c.save()
  c.beginPath()
  if(dawn<.68){
   c.ellipse(0,0,rx,ry,0,0,pi*2)
  }else{
   // Smoothly open closed ellipses into wide horizontal breathing ribbons
   const openK=(dawn-.68)/.32
   const span=320+i*16
   for(let x=-span;x<=span;x+=24){
    const waveY=sin(x*.009+time*.8+i*.42)*(10+4*sin(time*.9))*(1-openK*.35)
    x===-span?c.moveTo(x,waveY):c.lineTo(x,waveY)
   }
  }
  const strokeCol=i%5===0
   ?'rgba(229,67,43,'+(.52-.24*dawn)+')'
   :dawn>.55
    ?'rgba(28,42,64,'+(.14+.16*(1-f))+')'
    :'rgba(226,232,248,'+(.16+.24*(1-f))+')'
  c.strokeStyle=strokeCol
  c.lineWidth=i%5===0?1.8:1.05
  c.stroke()
  c.restore()
 })
}
// === ACT 1 -> ACT 2: CLAUSTROPHOBIC OVERLAPPING THOUGHT FRAGMENTS DRIFTING APART & DISSOLVING ===
const thoughts=[
 {w:'@{t3}',r:86,a:.2,s:1.1},{w:'@{t4}',r:128,a:1.1,s:.9},
 {w:'@{t5}',r:104,a:2.0,s:1.25},{w:'@{t6}',r:148,a:2.9,s:.85},
 {w:'@{t7}',r:92,a:3.8,s:1.15},{w:'@{t8}',r:136,a:4.7,s:.95},
 {w:'@{t9}',r:118,a:5.5,s:1.05},{w:'@{t10}',r:156,a:.65,s:.8}
]
const noiseAlpha=1-phase(2.85,4.10)
if(noiseAlpha>.01){
 thoughts.forEach((th,i)=>{
  const rad=(th.r*(.82+.32*sin(time*1.8+i)))+unwind*185
  const ang=th.a+time*(.46-.30*unwind)*(i%2?1:-1)
  const tx=480+cos(ang)*rad*1.42
  const ty=266+sin(ang)*rad*.66
  const tilt=(sin(time*2.2+i)*.18)*(1-unwind)
  local(tx,ty,tilt,()=>{
   c.save()
   c.globalAlpha=noiseAlpha*(.34+.52*(.5+.5*sin(time*3.2+i*1.4)))
   c.fillStyle=i%3===0?'#FCA5A5':'#E2E8F0'
   c.font='700 '+(15+(i%3)*4)+'px '+SANS
   c.textAlign='center';c.textBaseline='middle'
   c.fillText(th.w,0,0)
   c.restore()
  })
 })
}
// === CENTRAL CONSCIOUSNESS CORE: TREMBLING CONTRACTED KNOT -> SERENE WEIGHTLESS PEARL ===
const corePulse=sin(time*(6.2-4.6*unwind))*(5.5-4.0*unwind)
const coreR=18+corePulse+dawn*14
const coreY=266-dawn*78
// Expanding tranquil breathing rings in Act 2 & Act 3
for(let k=0;k<3;k++){
 const r=((time*46+k*95)%285)
 const a=(1-r/285)*.38*unwind
 if(a>.01){
  c.strokeStyle=dawn>.5?'rgba(229,67,43,'+(a*.65)+')':'rgba(186,230,253,'+a+')'
  c.lineWidth=1.4
  c.beginPath();c.arc(480,coreY,r,0,pi*2);c.stroke()
 }
}
// Luminous inner orb
c.strokeStyle=dawn>.5?'rgba(28,42,64,.22)':'rgba(255,255,255,.32)'
c.lineWidth=1.5;c.beginPath();c.arc(480,coreY,coreR+13+breathe*8,0,pi*2);c.stroke()
dot(480,coreY,coreR,dawn>.5?'#FAF7F0':'#F8FAFC')
dot(480,coreY,coreR*(.44-.18*dawn),'#E5432B')
// === ACT 3: SERENE POETIC TYPOGRAPHY BREATHING INTO OPEN SPACE (ZERO CHROME!) ===
const poemA=phase(3.85,4.68)
if(poemA>0){
 c.save();c.globalAlpha=poemA
 // Crisp spacious editorial serenity centered cleanly between luminous pearl and tranquil horizon waves
 c.fillStyle='#162030'
 c.font='700 52px '+SERIF
 c.textAlign='center';c.textBaseline='middle'
 c.fillText('@{t11}',480,296+(1-poemA)*20)
 // Subtle second breath line emerging softly from 4.75..5.65s
 const subA=phase(4.75,5.58)
 if(subA>0){
  c.globalAlpha=subA*.78
  c.fillStyle='#2E3E54'
  c.font='600 19px '+SANS
  c.fillText('@{t12}',480,350+(1-subA)*12)
 }
 c.restore()
}
```
