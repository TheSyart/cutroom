# Cutroom drawings · series-k-03

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### K21 · Craft paper

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Handcrafted cardstock shadowbox: valley sunrise & hot-air balloon voyage
const t1=phase(0,1.9),t2=phase(1.9,3.9),t3=phase(3.8,5.8)
const camScale=1.08-.08*t2-.02*t3,camX=(1-t1)*14-t2*10+t3*6,camY=(1-t1)*28-t2*20+t3*4
bg('#d7b892');noise(1800,'#5c3a1d18');noise(900,'#fff9ee24')
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-480+camX,-270+camY)
const skyG=c.createLinearGradient(0,36,0,480)
skyG.addColorStop(0,t2>.5?'#fdf4df':'#f8e5cc');skyG.addColorStop(.58,'#fbe9cc');skyG.addColorStop(1,'#f3cfa5')
box(56,36,848,468,skyG,22)
for(let y=48;y<490;y+=16)line(62,y,898,y,'rgba(176,128,74,.055)',1)
const sunY=228-t1*78-t2*26
local(720,sunY,time*.14,()=>{
 c.save();c.globalAlpha=.18+.22*t2
 many(12,i=>local(0,0,i*pi/6,()=>path('M-10 0L-34 -240L34 -240L10 0Z','#ffd87d')))
 c.restore()
})
local(720,sunY,-time*.18,()=>{
 c.save();const sc=.72+.28*t1;c.scale(sc,sc)
 c.shadowColor='rgba(76,42,16,.24)';c.shadowBlur=14;c.shadowOffsetY=6
 many(16,i=>local(0,0,i*pi/8,()=>dot(0,-54,15,'#f19b42')))
 dot(0,0,50,'#f7bd52');c.shadowBlur=6;c.shadowOffsetY=3;dot(0,0,36,'#ffd97a')
 c.shadowBlur=0;dot(0,0,20,'#fff3cb');c.restore()
})
function paperCloud(cx,cy,sc,tint='#fffaf0',shadeCol='#ede0c8'){
 local(cx,cy,0,()=>{
  c.save();c.scale(sc,sc)
  c.shadowColor='rgba(64,38,16,.2)';c.shadowBlur=12;c.shadowOffsetY=7
  path('M-58 16Q-68 -10 -36 -14Q-24 -38 4 -30Q26 -40 44 -14Q68 -10 56 16Z',tint)
  c.shadowBlur=0;c.shadowOffsetY=0
  path('M2 -30Q26 -40 44 -14Q68 -10 56 16H2Z',shadeCol)
  line(2,-30,2,16,'rgba(126,90,52,.2)',1.3);c.restore()
 })
}
paperCloud(204+time*11,132+sin(time*.8)*4,.92)
paperCloud(498+time*7.5,104+cos(time*.7)*3,.72,'#fff7e8','#eadbc2')
paperCloud(802-time*6,192+sin(time*.9)*4,.62)
function deckleRidge(yOff,amp,ph,col,hiCol,step=14,seed=1){
 c.save();c.shadowColor='rgba(44,24,10,.30)';c.shadowBlur=20;c.shadowOffsetY=-6
 c.beginPath();c.moveTo(52,516)
 const pts=[]
 for(let x=52;x<=912;x+=step){
  const yy=yOff+amp*sin(x*.0088+ph)+amp*.34*cos(x*.021+ph)+(rand(x*.13+seed)-.5)*3.4
  pts.push([x,yy]);c.lineTo(x,yy)
 }
 c.lineTo(912,516);c.closePath();c.fillStyle=col;c.fill()
 c.shadowBlur=0;c.strokeStyle=hiCol;c.lineWidth=2.6
 c.beginPath();pts.forEach(([x,yy],i)=>i?c.lineTo(x,yy+1.6):c.moveTo(x,yy+1.6));c.stroke()
 c.strokeStyle='rgba(255,248,232,.22)';c.lineWidth=1.1;c.setLineDash([5,5])
 c.beginPath();pts.forEach(([x,yy],i)=>i?c.lineTo(x,yy+14):c.moveTo(x,yy+14));c.stroke()
 c.setLineDash([]);c.restore()
}
const farLift=(1-phase(0,1.2))*96
deckleRidge(304+farLift,34,.3,'#92b6a6','#b4d4c4',14,11)
local(618+sin(time*.7)*16,258-t2*68-t3*22+cos(time*1.3)*5,.05*sin(time*1.1),()=>{
 c.save();const sc=.54+.12*t2;c.scale(sc,sc)
 c.shadowColor='rgba(48,28,12,.18)';c.shadowBlur=10;c.shadowOffsetY=5
 path('M0 -40C28 -40 38 -8 16 14L8 24H-8L-16 14C-38 -8 -28 -40 0 -40Z','#467ea6')
 c.shadowBlur=0
 path('M0 -40C14 -40 20 -8 9 14L4 24H-4L-9 14C-20 -8 -14 -40 0 -40Z','#f6c75c')
 line(-6,24,-5,36,'#6e4d2e',1.4);line(6,24,5,36,'#6e4d2e',1.4);box(-8,35,16,11,'#a87141',2);c.restore()
})
const midLift=(1-phase(.25,1.5))*112
deckleRidge(356+midLift,28,2.05,'#578a78','#7cb09c',14,27)
local(772,334+midLift,0,()=>{
 c.save();c.shadowColor='rgba(34,20,10,.26)';c.shadowBlur=10;c.shadowOffsetY=5
 path('M-14 36L-9 -24H9L14 36Z','#f6ebd6');path('M0 -24H9L14 36H0Z','#e2d2b5')
 path('M-13 -22L0 -40L13 -22Z','#d65a3c');box(-4,12,8,14,'#6d4628',2);c.shadowBlur=0
 local(0,-16,time*1.65,()=>{
  many(4,i=>local(0,0,i*pi/2,()=>{
   line(0,0,0,-34,'#6b4527',2.2)
   path('M2 -8L13 -10L11 -32L2 -30Z','#fff7e5')
   path('M2 -8L13 -10L11 -32L2 -30Z','rgba(130,90,48,.3)',1)
  }))
  dot(0,0,4.5,'#d65a3c')
 })
 c.restore()
})
function paperPine(px,py,sc){
 local(px,py,sin(time*1.4+px*.02)*.022,()=>{
  c.save();c.scale(sc,sc);c.shadowColor='rgba(30,18,8,.28)';c.shadowBlur=10;c.shadowOffsetY=5
  box(-4.5,-14,9,20,'#764928',2)
  path('M0 -92L-28 -30H0Z','#3a6e5e');path('M0 -92L28 -30H0Z','#295044')
  path('M0 -66L-35 -10H0Z','#478270');path('M0 -66L35 -10H0Z','#326152')
  c.shadowBlur=0;line(0,-92,0,-10,'rgba(255,250,235,.22)',1.1);c.restore()
 })
}
paperPine(168,372+midLift,.92);paperPine(222,384+midLift,.68);paperPine(696,368+midLift,.78)
const balX=344+t2*74+t3*24+sin(time*1.2)*10
const balY=364-phase(.5,2.2)*86-t2*62-t3*10+sin(time*1.8)*5
const burnerGlow=.4+.6*Math.max(0,sin(time*4.5))*phase(1.4,2.4)
local(balX,balY,.045*sin(time*1.5),()=>{
 c.save();if(burnerGlow>.1)shade(0,30,36*burnerGlow,'#ffcf6b')
 c.shadowColor='rgba(48,24,10,.28)';c.shadowBlur=16;c.shadowOffsetY=9
 path('M0 -60C44 -60 56 -14 26 22L14 38H-14L-26 22C-56 -14 -44 -60 0 -60Z','#e85c3d')
 c.shadowBlur=0
 path('M0 -60C28 -60 36 -14 16 22L8 38H-8L-16 22C-36 -14 -28 -60 0 -60Z','#f7c450')
 path('M0 -60C12 -60 16 -14 7 22L3.5 38H-3.5L-7 22C-16 -14 -12 -60 0 -60Z','#fff4da')
 path('M0 -60C44 -60 56 -14 26 22L14 38H0Z','rgba(58,24,12,.11)')
 for(let i=-3;i<=3;i++)dot(i*11,-12+Math.abs(i)*1.4,4.5,i%2?'#366859':'#fff4da')
 if(burnerGlow>.15)path('M-5 44Q0 28 5 44Q0 50 -5 44Z','#ffdf78')
 line(-11,38,-8,54,'#6d4929',1.6);line(11,38,8,54,'#6d4929',1.6)
 line(-4,38,-3,54,'#6d4929',1.2);line(4,38,3,54,'#6d4929',1.2)
 box(-14,52,28,19,'#b97841',4);box(-16,50,32,5,'#d4955a',2)
 line(-10,56,10,56,'rgba(72,40,18,.35)',1.2);line(-10,63,10,63,'rgba(72,40,18,.35)',1.2);c.restore()
})
const flockP=phase(2.1,5.9)
if(flockP>0){
 for(let b=0;b<4;b++){
  const bx=120+flockP*640-b*48+sin(time*2+b)*8,by=184-b*14-flockP*36+cos(time*3+b)*10,fl=sin(time*7+b*1.3)
  local(bx,by,-.12+fl*.08,()=>{
   c.save();const sc=.75-.08*b;c.scale(sc,sc);c.shadowColor='rgba(42,24,10,.2)';c.shadowBlur=6;c.shadowOffsetY=4
   path(`M-18 ${-6*fl}L0 2L18 ${-9*fl}L4 7L-6 5Z`,'#fff7e6')
   path(`M0 2L18 ${-9*fl}L4 7Z`,'#e2cfb2');c.restore()
  })
 }
}
const nearLift=(1-phase(.55,1.85))*124
deckleRidge(414+nearLift,22,3.7,'#d96b42','#f1926c',14,43)
local(238,412+nearLift,0,()=>{
 c.save();c.shadowColor='rgba(38,18,8,.28)';c.shadowBlur=10;c.shadowOffsetY=5
 box(-22,-22,44,30,'#fff5e2',2);box(0,-22,22,30,'#ebd9bc',2)
 path('M-28 -20L0 -44L28 -20Z','#3a6e5e');path('M0 -44L28 -20H0Z','#295044')
 box(-6,-6,12,14,'#8b552e',2);box(-17,-14,8,8,'#ffd873',1);box(9,-14,8,8,'#ffd873',1);c.restore()
})
paperPine(118,434+nearLift,1.08);paperPine(836,426+nearLift,1.02)
const buntP=phase(1.2,2.6)
if(buntP>0){
 c.save();c.globalAlpha=buntP;c.strokeStyle='#875d38';c.lineWidth=1.5
 c.beginPath();c.moveTo(64,62);c.quadraticCurveTo(480,108,896,62);c.stroke()
 const flagCols=['#e85c3d','#f5be4e','#4a8573','#fff5df','#467ea6']
 for(let i=0;i<11;i++){
  const s=(i+.5)/11,fx=64+s*832,fy=62+4*s*(1-s)*46
  local(fx,fy,sin(time*2.2+i*.7)*.08,()=>{
   c.shadowColor='rgba(44,24,10,.2)';c.shadowBlur=5;c.shadowOffsetY=3
   path('M-11 0L11 0L0 22Z',flagCols[i%5])
  })
 }
 c.restore()
}
c.restore()
c.save()
c.shadowColor='rgba(38,20,8,.38)';c.shadowBlur=24;c.shadowOffsetY=4
c.fillStyle='#cda272'
c.beginPath();c.rect(0,0,960,540);c.roundRect(64,42,832,456,24);c.fill('evenodd')
c.shadowBlur=0;c.strokeStyle='#f2dec0';c.lineWidth=3.5
c.beginPath();c.roundRect(64,42,832,456,24);c.stroke()
c.strokeStyle='#7f5430';c.lineWidth=1.8;c.setLineDash([8,5])
c.beginPath();c.roundRect(46,24,868,492,28);c.stroke();c.setLineDash([])
for(const [bx,by] of [[30,28],[930,28],[30,512],[930,512]]){dot(bx,by,6.5,'#9e6e36');dot(bx-1.5,by-1.5,3,'#f6d488')}
const tagP=phase(3.2,4.4)
if(tagP>0){
 local(188,476+(1-tagP)*24,-.02,()=> {
  c.save();c.globalAlpha=tagP;c.shadowColor='rgba(38,20,8,.28)';c.shadowBlur=10;c.shadowOffsetY=4
  box(-102,-18,204,34,'#fff8ea',6);c.shadowBlur=0
  c.strokeStyle='#c79b68';c.lineWidth=1.3;c.setLineDash([4,3])
  c.beginPath();c.roundRect(-97,-13,194,24,4);c.stroke();c.setLineDash([])
  dot(-83,-1,3.5,'#875d38')
  c.textAlign='left';c.fillStyle='#3d2412';c.font='800 13px "PingFang SC"'
  c.fillText('@{t1} · @{t2} 07 @{t3}',-69,4);c.restore()
 })
}
c.restore()
```

### K22 · Origami

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Origami morphogenesis: flat washi square -> bird-base fold -> soaring faceted paper crane flock
const pFold1=phase(0,1.65)     // Beat 1: crease pattern & corner fold into diamond bird-base
const pCrane=phase(1.55,3.25)  // Beat 2: pull neck, tail & unfurl wings, lift off mat
const pSoar=phase(3.15,5.3)    // Beat 3: mat glides away, folded mountain peaks rise, flock forms
// Soft drafting-mat to open-sky background transition
const skyMix=pSoar
const bgG=c.createLinearGradient(0,0,0,540)
bgG.addColorStop(0,skyMix>.4?'#c5d8f0':'#d4dfec')
bgG.addColorStop(.68,skyMix>.4?'#e6eef7':'#d9e3ef')
bgG.addColorStop(1,skyMix>.4?'#f8e3cc':'#c4d3e5')
bg(bgG)
// Warm folded-paper sun disc rising behind peaks in Beat 3
if(pSoar>.05){
 local(760,148+(1-pSoar)*70,time*.12,()=>{
  c.save();c.globalAlpha=pSoar*.88
  path('M0 -52L37 -37L52 0L37 37L0 52L-37 37L-52 0L-37 -37Z','#f7c55c')
  path('M0 -52L37 -37L52 0L37 37L0 52Z','#eba93d')
  c.restore()
 })
}
// Drafting mat grid (slides downward & fades smoothly as crane takes flight in Beat 3)
if(skyMix<.98){
 c.save();c.globalAlpha=1-skyMix;c.translate(0,skyMix*150)
 grid(32,'rgba(86,114,154,.14)')
 for(let x=0;x<=960;x+=128)line(x,0,x,540,'rgba(64,94,136,.22)',1.2)
 for(let y=0;y<=540;y+=128)line(0,y,960,y,'rgba(64,94,136,.22)',1.2)
 // Corner drafting L-marks & metric ruler ticks along bottom edge
 for(let x=64;x<=896;x+=16)line(x,508,x,x%64===0?494:502,'rgba(44,68,104,.35)',1.2)
 // Mountain (vermilion dashed) & valley (cobalt dotted) reference crease guide behind square
 const cpVis=phase(0,.9)*(1-phase(2.1,3.1))
 if(cpVis>0){
  c.save();c.globalAlpha=.46*cpVis
  c.setLineDash([8,5]);line(288,78,672,462,'#e2523d',1.8);line(672,78,288,462,'#e2523d',1.8)
  c.setLineDash([3,4]);line(480,58,480,482,'#2d68b2',1.8);line(268,270,692,270,'#2d68b2',1.8)
  c.setLineDash([]);c.restore()
 }
 c.restore()
}
// Beat 3: Low-relief folded-paper mountain range rising from below as crane soars
if(pSoar>.02){
 const my=(1-pSoar)*210
 c.save();c.globalAlpha=pSoar
 // Distant origami facet peaks
 const peaks=[
  [120,540,260,336,410,540,'#8fb0d4','#5f82ac'],
  [340,540,520,308,710,540,'#aec6e2','#7698c2'],
  [600,540,790,340,980,540,'#98b6d8','#6688b2']
 ]
 peaks.forEach(([x1,y1,px,py,x2,y2,lit,sh])=> {
  const sx=px-time*12*pSoar
  c.shadowColor='rgba(26,44,74,.14)';c.shadowBlur=14;c.shadowOffsetY=4
  path(`M${x1-time*12*pSoar} ${y1+my}L${sx} ${py+my}L${sx+18} ${y1+my}Z`,lit)
  c.shadowBlur=0
  path(`M${sx} ${py+my}L${x2-time*12*pSoar} ${y2+my}L${sx+18} ${y1+my}Z`,sh)
  line(sx,py+my,sx+18,y1+my,'rgba(255,255,255,.55)',1.2)
 })
 // Geometric folded clouds drifting high
 const oClouds=[[176,104,.85],[784,116,.76]]
 oClouds.forEach(([cx,cy,sc],i)=> {
  local(cx-time*9*pSoar+i*12,cy+(1-pSoar)*-40,0,()=> {
   c.save();c.scale(sc,sc)
   path('M-54 12L-18 -20L18 12Z','#fffaf0')
   path('M-18 -20L24 -12L54 12L18 12Z','#e8eef6')
   path('M-18 -20L6 -28L24 -12Z','#ffffff')
   c.restore()
  })
 })
 c.restore()
}
// Helper: draw a crisp multi-faceted origami crane at any scale, color pair & wing phase
function drawCrane(cx,cy,sc,rot,foldAmt,flapAmt,wingLit,wingDark,beakCol='#e8593f',bodyLit='#fffaf0',bodyShade='#d6e1ee'){
 local(cx,cy,rot,()=> {
  c.save();c.scale(sc,sc)
  c.shadowColor='rgba(24,42,72,.20)';c.shadowBlur=16;c.shadowOffsetY=10
  // Back wing
  path(`M-20 14L${-34-24*foldAmt} ${-134*foldAmt-flapAmt*.9}L72 -12Z`,wingDark)
  // Tail spire (two crisp facets)
  path(`M-24 22L${-164*foldAmt-38} ${-66*foldAmt+12}L-78 52Z`,bodyLit)
  path(`M-24 22L${-164*foldAmt-38} ${-66*foldAmt+12}L-10 38Z`,bodyShade)
  // Neck & coral beak
  path(`M58 14L${128*foldAmt+38} ${-102*foldAmt+16}L98 42Z`,bodyLit)
  path(`M58 14L${128*foldAmt+38} ${-102*foldAmt+16}L86 30Z`,bodyShade)
  path(`M${128*foldAmt+38} ${-102*foldAmt+16}L${174*foldAmt+52} ${-72*foldAmt+14}L${116*foldAmt+30} ${-64*foldAmt+18}Z`,beakCol)
  // Faceted diamond torso
  path('M-78 52L-10 -24L98 42L8 76Z',bodyLit)
  path('M-10 -24L98 42L8 76Z',bodyShade)
  // Front sweeping wing (bright + crease highlight facet)
  path(`M-52 32L${-10+14*foldAmt} ${-148*foldAmt+flapAmt}L82 28Z`,wingLit)
  path(`M-52 32L${-10+14*foldAmt} ${-148*foldAmt+flapAmt}L16 30Z`,'#6b9ee0')
  c.shadowBlur=0
  // Crisp origami crease highlights
  line(-52,32,-10+14*foldAmt,-148*foldAmt+flapAmt,'rgba(255,255,255,.72)',1.5)
  line(16,30,-10+14*foldAmt,-148*foldAmt+flapAmt,'rgba(24,42,72,.22)',1.2)
  line(-10,-24,8,76,'rgba(24,42,72,.18)',1.2)
  c.restore()
 })
}
// Beat 1: Folding flat square sheet morphing smoothly into diamond bird-base (fades into 3D crane in Beat 2)
const flatVis=1-phase(1.55,2.25)
if(flatVis>.01){
 local(480,268,(1-pFold1)*-.42,()=> {
  c.save();c.globalAlpha=flatVis
  const sz=146*(1-.12*pFold1),pinch=pFold1*62
  c.shadowColor='rgba(24,42,72,.22)';c.shadowBlur=18;c.shadowOffsetY=10
  // Base square / diamond sheet (vermilion back + ivory front)
  path(`M0 ${-sz}L${sz-pinch*.55} 0L0 ${sz}L${-(sz-pinch*.55)} 0Z`,'#fffaf0')
  c.shadowBlur=0
  // Animated folding flaps turning inward from left & right corners
  const flapX=sz*(1-pFold1*1.15)
  path(`M0 ${-sz}L${Math.max(12,flapX)} 0L0 ${sz*.72}Z`,'#477ec7')
  path(`M0 ${-sz}L${-Math.max(12,flapX)} 0L0 ${sz*.72}Z`,'#6b9ee0')
  // Bottom coral accent corner folding up
  const botTip=sz-pFold1*128
  path(`M-52 ${sz*.38}L52 ${sz*.38}L0 ${botTip}Z`,'#e8593f')
  // Crisp dashed active crease line along fold hinge
  c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=1.6
  line(0,-sz,0,sz*.72,'rgba(24,42,72,.24)',1.4)
  line(-52,sz*.38,52,sz*.38,'rgba(255,255,255,.7)',1.5)
  c.restore()
 })
}
// Beat 2 -> Beat 3: Contact shadow on mat (shrinks & fades as crane lifts into flight)
if(pCrane>.05&&pSoar<.92){
 const shAlpha=(1-pSoar)*phase(1.6,2.2)*.18
 const lift=pSoar*60
 c.save();c.fillStyle=`rgba(26,44,76,${shAlpha.toFixed(3)})`
 c.beginPath();c.ellipse(480,396+lift*.5,134*(1-pSoar*.45),18*(1-pSoar*.35),0,0,pi*2);c.fill();c.restore()
}
// Beat 3: Sweeping wind-ribbon slipstreams trailing behind the soaring flock
if(pSoar>.1){
 c.save();c.globalAlpha=pSoar*.55;c.setLineDash([12,8])
 for(let r=0;r<3;r++){
  const ry=168+r*78
  c.strokeStyle=r===1?'rgba(232,89,63,.45)':'rgba(71,126,199,.38)';c.lineWidth=1.8
  c.beginPath()
  for(let x=40;x<=880;x+=18){
   const yy=ry+sin(x*.011-time*3.2+r*1.8)*16
   if(x===40)c.moveTo(x,yy);else c.lineTo(x,yy)
  }
  c.stroke()
 }
 c.setLineDash([]);c.restore()
}
// Companion origami cranes & darts joining formation in Beat 3
const flock=[
 {x:210,y:168,sc:.44,col1:'#e8593f',col2:'#b83c28',d:0},
 {x:768,y:152,sc:.38,col1:'#f2b646',col2:'#cc8e24',d:.35},
 {x:164,y:318,sc:.34,col1:'#438873',col2:'#2c6150',d:.6},
 {x:808,y:286,sc:.32,col1:'#477ec7',col2:'#2c5794',d:.85}
]
flock.forEach((f,i)=> {
 const fp=phase(2.9+f.d*.7,4.2+f.d*.7)
 if(fp<=.01)return
 const fx=f.x-(1-fp)*120+sin(time*1.3+i*1.9)*14
 const fy=f.y+(1-fp)*48+cos(time*1.7+i)*9
 const fl=sin(time*4.8+i*1.6)*24
 drawCrane(fx,fy,f.sc*fp,-.08+sin(time*1.2+i)*.05,1,fl,f.col1,f.col2,'#1d2b44')
})
// Hero origami crane (morphs from bird-base in Beat 2, banks and soars boldly in Beat 3!)
const craneVis=phase(1.65,2.2)
if(craneVis>.01){
 const flap=sin(time*3.8)*24*phase(2.1,3.2)
 const hx=480+pSoar*34+sin(time*1.4)*10
 const hy=266-pSoar*34+sin(time*2.5)*9
 const hrot=-.05*sin(time*1.6)-pSoar*.09
 c.save();c.globalAlpha=craneVis
 drawCrane(hx,hy,1.14-.06*pSoar,hrot,Math.max(.38,pCrane),flap,'#3b73c4','#1e4682','#e8593f')
 c.restore()
}
// Delicate folding-step compass marker ticks at bottom-left (fades out cleanly in Beat 3 flight)
const dialVis=(1-pSoar)*phase(.2,1.0)
if(dialVis>.02){
 c.save();c.globalAlpha=dialVis
 const marks=[['I','@{t1}',pFold1>.2],['II','@{t2}',pFold1>.85],['III','@{t3}',pCrane>.6]]
 marks.forEach(([num,lbl,on],i)=> {
  const x=156+i*226,y=456
  box(x,y,194,42,on?'#1d2b44':'rgba(255,250,240,.84)',8)
  box(x+10,y+10,28,22,on?'#e8593f':'#d5e0ee',5)
  text(num,x+24,y+25,11,on?'#fff':'#1d2b44','Georgia',700)
  c.textAlign='left';c.fillStyle=on?'#fffaf0':'#243652';c.font='700 13px "PingFang SC"'
  c.fillText(lbl,x+48,y+26);c.textAlign='center'
 })
 c.restore()
}
```

### K23 · Collage

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Mixed-media analog travel zine collage assembled live on raw woven linen board
const t1=phase(0,1.8),t2=phase(1.8,3.8),t3=phase(3.7,5.7)
// Subtle documentary camera pan & pull-out across collage board
const camSc=1.10-.10*t3
const camX=(1-t2)*34-t3*16
const camY=(1-t1)*14-t2*8
bg('#d2bc98')
// Raw woven linen canvas texture + subtle warm studio vignette
for(let x=0;x<960;x+=8)line(x,0,x,540,'rgba(104,74,38,.065)',1)
for(let y=0;y<540;y+=8)line(0,y,960,y,'rgba(104,74,38,.055)',1)
noise(2100,'#54381c1a')
noise(900,'#fff8e81e')
c.save()
c.translate(480,270);c.scale(camSc,camSc);c.translate(-480+camX,-270+camY)
// Helper: rough hand-torn deckle paper sheet (double-pass: white fibrous outer tear + printed interior)
function tornSheet(w,h,fill,seed=1,deckle=true){
 const pts=[]
 for(let x=-w/2;x<=w/2;x+=12)pts.push([x,-h/2+(rand(x*.2+seed)-.5)*7])
 for(let y=-h/2;y<=h/2;y+=12)pts.push([w/2+(rand(y*.2+seed+31)-.5)*11,y])
 for(let x=w/2;x>=-w/2;x-=12)pts.push([x,h/2+(rand(x*.2+seed+73)-.5)*11])
 for(let y=h/2;y>=-h/2;y-=12)pts.push([-w/2+(rand(y*.2+seed+97)-.5)*8,y])
 if(deckle){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*1.022,y*1.022):c.moveTo(x*1.022,y*1.022))
  c.closePath();c.fillStyle='#fbf6ec';c.fill()
 }
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.closePath();c.fillStyle=fill;c.fill()
}
// 1. Corrugated kraft cardboard backing scrap (bottom-center)
const pKraft=phase(.1,.9)
local(472,344+(1-pKraft)*75,.045,()=> {
 c.save();c.globalAlpha=pKraft;c.shadowColor='rgba(36,22,10,.26)';c.shadowBlur=16;c.shadowOffsetY=8
 tornSheet(360,210,'#b58756',7,false);c.shadowBlur=0
 for(let y=-92;y<=92;y+=9)line(-168,y,168,y,'rgba(78,48,20,.22)',2.5)
 c.restore()
})
// 2. Torn vintage coastal broadsheet clipping (left)
const pNews=phase(.25,1.25)
local(236,252+(1-pNews)*80,-.11+(1-pNews)*.15,()=> {
 c.save();c.globalAlpha=pNews;c.shadowColor='rgba(34,20,10,.30)';c.shadowBlur=20;c.shadowOffsetY=9
 tornSheet(284,344,'#f3ead6',19,true);c.shadowBlur=0
 line(-122,-130,118,-130,'#24211d',2.6);line(-122,-123,118,-123,'#24211d',1)
 c.textAlign='left';c.fillStyle='#1d1a16';c.font='900 23px "Georgia","Songti SC"'
 c.fillText('@{t1} · @{t2}',-122,-140)
 c.font='700 10px "Menlo"';c.fillStyle='#6c6152';c.fillText('NO. 1978 · COASTAL LINE',-122,-106)
 // Small halftone harbour sketch inset inside newspaper
 box(-120,-90,114,86,'#dce2df',2)
 dot(-62,-56,22,'#e88b54')
 path('M-120 -4L-82 -42L-42 -16L-6 -46V-4Z','#314a5e')
 // Authentic news columns
 body(6,-88,110,7,'rgba(36,32,26,.54)')
 body(-120,14,234,10,'rgba(36,32,26,.48)')
 c.restore()
})
// 3. Torn vermilion construction-paper swatch behind Polaroid
const pRed=phase(.7,1.65)
local(478,136-(1-pRed)*58,.085,()=> {
 c.save();c.globalAlpha=pRed;c.shadowColor='rgba(34,20,10,.24)';c.shadowBlur=14;c.shadowOffsetY=6
 tornSheet(244,124,'#e4523b',41,true);c.shadowBlur=0
 // Subtle halftone circle cluster printed on coral scrap
 for(let r=0;r<4;r++)for(let k=0;k<6;k++)dot(-88+k*14,-28+r*14,2.4,'rgba(255,244,220,.32)')
 c.restore()
})
// 4. Cut-out pressed botanical fern sprig tucked behind Polaroid
const pFern=phase(1.4,2.5)
local(724,334+(1-pFern)*50,.32+sin(time*1.3)*.03,()=> {
 c.save();c.globalAlpha=pFern;c.shadowColor='rgba(30,20,10,.22)';c.shadowBlur=10;c.shadowOffsetY=5
 line(0,78,0,-92,'#2f6956',3.5)
 for(let i=0;i<7;i++){
  const ly=46-i*20,len=44-i*4.5
  path(`M0 ${ly}Q${len*.5} ${ly-10} ${len} ${ly-18}Q${len*.45} ${ly+4} 0 ${ly+6}Z`,'#3e826b')
  path(`M0 ${ly}Q${-len*.5} ${ly-10} ${-len} ${ly-18}Q${-len*.45} ${ly+4} 0 ${ly+6}Z`,'#2d6653')
 }
 c.restore()
})
// 5. Taped Polaroid photograph with LIVING coastal sunset & passing red tram!
const pPol=phase(1.6,2.75)
local(560,248+(1-pPol)*72,-.06+.024*sin(time*1.3),()=> {
 c.save();c.globalAlpha=pPol;c.shadowColor='rgba(26,16,8,.36)';c.shadowBlur=24;c.shadowOffsetY=12
 box(-144,-166,288,332,'#fcf9f2',4);c.shadowBlur=0
 // Photo viewport with live coastal scene
 c.save();c.beginPath();c.rect(-126,-146,252,240);c.clip()
 const pg=c.createLinearGradient(0,-146,0,94)
 pg.addColorStop(0,'#1e3a63');pg.addColorStop(.55,'#d96c52');pg.addColorStop(1,'#f8c663')
 box(-126,-146,252,240,pg)
 // Animated warm sun & ocean shimmer inside Polaroid
 const sunY=-64+sin(time*1.1)*6
 dot(56,sunY,44,'#fde085');dot(56,sunY,30,'#f26a44')
 path('M-132 96L-44 -20L36 42L118 -14L140 96Z','#347566')
 // Sea strip & glinting waves
 box(-126,46,252,50,'#1d3e66')
 for(let w=0;w<6;w++)box(14+sin(time*2.6+w)*14,54+w*7,68-w*8,2.5,'rgba(255,226,140,.65)')
 // Tiny coastal tram gliding across bridge inside photo
 const tramX=-150+((time*54)%310)
 box(-126,38,252,6,'#16263d')
 box(tramX,16,58,22,'#e54f39',4)
 box(tramX+6,20,12,9,'#fff1c8',1);box(tramX+22,20,12,9,'#fff1c8',1);box(tramX+38,20,12,9,'#fff1c8',1)
 c.restore()
 c.textAlign='left';c.fillStyle='#3b342b';c.font='700 15px "Georgia","Songti SC"'
 c.fillText('@{t3} · 17:40',-120,130)
 // Translucent diagonal masking tape strips snapping onto corners
 const tapeP=phase(2.2,2.8)
 if(tapeP>0){
  c.save();c.globalAlpha=tapeP
  local(-112,-156,-.52,()=>box(-44,-14,88,28,'rgba(248,233,186,.78)',2))
  local(114,-150,.48,()=>box(-44,-14,88,28,'rgba(248,233,186,.78)',2))
  c.restore()
 }
 c.restore()
})
// 6. Perforated vintage airmail postage stamp + animated ink postmark (top-right)
const pStamp=phase(2.35,3.35)
local(806,144+(1-pStamp)*44,.13-(1-pStamp)*.18,()=> {
 c.save();c.globalAlpha=pStamp;c.shadowColor='rgba(34,20,10,.26)';c.shadowBlur=12;c.shadowOffsetY=6
 box(-56,-68,112,136,'#fcf7ee',2);c.shadowBlur=0
 // Serrated postage perforations along edges
 for(let i=-48;i<=48;i+=12){dot(i,-68,3.2,'#d2bc98');dot(i,68,3.2,'#d2bc98')}
 for(let i=-60;i<=60;i+=12){dot(-56,i,3.2,'#d2bc98');dot(56,i,3.2,'#d2bc98')}
 box(-45,-57,90,114,'#2b5d9e',2)
 dot(0,-12,24,'#f6c449');path('M-34 36L0 -4L34 36Z','#fff7e6')
 text('AIR 24c',0,50,11,'#fcf7ee','Menlo',800)
 // Cancellation ink waves stamping down
 const inkP=phase(2.8,3.5)
 if(inkP>0){
  c.save();c.globalAlpha=inkP
  ring(-36,18,22,'rgba(22,30,44,.58)',1.8);ring(-36,18,16,'rgba(22,30,44,.42)',1.1)
  for(let k=0;k<3;k++)line(-26,6+k*10,24,12+k*10,'rgba(22,30,44,.5)',1.6)
  c.restore()
 }
 c.restore()
})
// 7. Red twine thread pinning newspaper, Polaroid & stamp together (Beat 3 synthesis)
const pThread=phase(3.2,4.3)
if(pThread>0){
 c.save();c.globalAlpha=pThread;c.strokeStyle='#c93e2e';c.lineWidth=2.4;c.lineCap='round'
 c.shadowColor='rgba(34,16,8,.24)';c.shadowBlur=6;c.shadowOffsetY=3
 c.beginPath();c.moveTo(156,120);c.quadraticCurveTo(320,76,458,108);c.quadraticCurveTo(640,148,788,92);c.stroke()
 c.shadowBlur=0
 // Glossy red push-pins
 for(const [px,py] of [[156,120],[458,108],[788,92]]){
  dot(px,py,7.5,'#c93e2e');dot(px-2,py-2,2.6,'#ffaba0')
 }
 c.restore()
}
// 8. Vintage railway ticket stub (bottom-right, swings gently in Act 3)
const pTick=phase(3.4,4.4)
local(808,426+(1-pTick)*38,-.09+.025*sin(time*2.2),()=> {
 c.save();c.globalAlpha=pTick;c.shadowColor='rgba(34,20,10,.26)';c.shadowBlur=12;c.shadowOffsetY=5
 box(-72,-32,144,64,'#f5c95c',4);c.shadowBlur=0
 c.strokeStyle='#4e361c';c.lineWidth=1.4;c.setLineDash([4,3])
 line(28,-30,28,30,'#4e361c',1.4);c.setLineDash([])
 c.textAlign='left';c.fillStyle='#2a1d11';c.font='800 13px "Menlo"'
 c.fillText('SEAT 07A',-60,-6);c.font='700 11px "PingFang SC"';c.fillText('@{t4}',-60,16)
 c.fillStyle='#b83b28';c.font='900 16px "Menlo"';c.fillText('78',38,6)
 c.restore()
})
// 9. Cut-out magazine ransom-style story headline tiles (bottom-left, punchy stepped pop in Act 3)
const tiles=[
 {s:'@{t5}',x:184,y:430,bg:'#182338',fg:'#fff4dc',a:-.06,sz:28},
 {s:'@{t6}',x:302,y:440,bg:'#f6c449',fg:'#182338',a:.05,sz:30},
 {s:'1978',x:430,y:444,bg:'#e4523b',fg:'#fffaf0',a:-.035,sz:24}
]
tiles.forEach((tl,i)=> {
 const f=phase(3.4+i*.28,4.1+i*.28)
 if(f<=.01)return
 const pop=1+Math.sin(f*pi)*.12
 local(tl.x,tl.y+(1-f)*36,tl.a+sin(time*1.8+i)*.018,()=> {
  c.save();c.globalAlpha=f;c.scale(pop,pop)
  c.shadowColor='rgba(26,16,8,.30)';c.shadowBlur=12;c.shadowOffsetY=6
  const tw=tl.s.length*(tl.sz>25?38:20)+28
  box(-tw/2,-24,tw,48,tl.bg,3);c.shadowBlur=0
  text(tl.s,0,10,tl.sz,tl.fg,tl.sz>25?'PingFang SC':'Menlo',900)
  c.restore()
 })
})
// Metallic paperclip accent on top-left corner of newspaper
const pClip=phase(3.9,4.7)
local(136,142,-.38,()=> {
 c.save();c.globalAlpha=pClip;c.strokeStyle='#495463';c.lineWidth=3.8;c.lineCap='round'
 c.beginPath();c.roundRect(-10,-32,20,64,10);c.stroke()
 c.strokeStyle='#9aa8ba';c.lineWidth=1.5;c.beginPath();c.roundRect(-6,-22,12,44,6);c.stroke()
 c.restore()
})
c.restore()
```

### K24 · Clay

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Authentic 10fps stop-motion polymer-clay diorama: clay bear waters & blooms a smiling clay sunflower
const st=Math.floor(time*10)/10
const b1=ease(st/1.8),b2=ease((st-1.8)/2.0),b3=ease((st-3.8)/1.8)
// Gentle stop-motion camera push-in during Act 3 celebration
const camSc=1+.08*b3,camX=-18*b2+22*b3,camY=6*b3
bg(grad('#f5e1c3','#e2be90'))
// Soft sunlit studio backdrop halo
shade(480,210,360,'#fff7e6')
c.save()
c.translate(480,270);c.scale(camSc,camSc);c.translate(-480+camX,-270+camY)
// Helper: sculpted clay cloud with thumb-pressed softness
function clayCloud(cx,cy,sc){
 local(cx,cy,sin(st*1.4+cx)*.025,()=> {
  c.save();c.scale(sc,sc)
  c.shadowColor='rgba(122,72,38,.18)';c.shadowBlur=14;c.shadowOffsetY=8
  dot(-32,8,27,'#fff6e8');dot(0,-6,35,'#fff6e8');dot(34,8,25,'#fff6e8')
  c.shadowBlur=0;shade(-10,-20,28,'#ffffff')
  c.restore()
 })
}
clayCloud(176+sin(st*.85)*16,108,.94)
clayCloud(790+cos(st*.75)*16,118,.82)
// Back clay hill (soft sage polymer clay)
c.save();c.shadowColor='rgba(92,56,28,.18)';c.shadowBlur=16;c.shadowOffsetY=-4
path('M-40 540V376Q230 318 470 356Q730 392 1000 326V540Z','#7da88d')
c.shadowBlur=0
path('M-40 384Q230 326 470 364Q730 400 1000 334V352Q730 416 470 380Q230 342 -40 400Z','#9cc4aa')
c.restore()
// Foreground sculpted terracotta clay ground hill
c.save();c.shadowColor='rgba(104,54,24,.24)';c.shadowBlur=18;c.shadowOffsetY=-5
path('M-40 540V416Q250 374 490 394Q740 414 1000 382V540Z','#d4855a')
c.shadowBlur=0
path('M-40 424Q250 382 490 402Q740 422 1000 390V406Q740 436 490 416Q250 396 -40 438Z','#ebb088')
c.restore()
// Left prop: chunky spotted polymer-clay mushroom swaying on stop-motion beats
local(156,408,.05*sin(st*2.6),()=> {
 c.save();c.shadowColor='rgba(70,34,14,.26)';c.shadowBlur=12;c.shadowOffsetY=7
 box(-18,-56,36,64,'#f5e4c8',16);shade(-6,-36,22,'#fff8ec')
 path('M-54 -44Q-52 -106 0 -106Q52 -106 54 -44Q0 -30 -54 -44Z','#e0533c')
 shade(-16,-84,38,'#f78868')
 dot(-22,-70,9,'#fff5e2');dot(16,-82,7,'#fff5e2');dot(26,-58,8,'#fff5e2')
 c.restore()
})
// Right hero prop: Clay Bud -> Blooming Smiling Clay Sunflower (Act 2 -> Act 3 payoff!)
const bloom=ease((st-2.2)/1.45),stemH=32+bloom*126
local(706,406,sin(st*2.4)*.045*bloom,()=> {
 c.save()
 // Little terracotta flower pot / mound
 c.shadowColor='rgba(72,36,16,.24)';c.shadowBlur=10;c.shadowOffsetY=6
 path('M-34 8Q0 -14 34 8Q0 18 -34 8Z','#a85838')
 // Sculpted clay stem
 c.strokeStyle='#4a8e6b';c.lineWidth=14;c.lineCap='round'
 c.beginPath();c.moveTo(0,2);c.quadraticCurveTo(10,-stemH*.5,0,-stemH);c.stroke()
 c.shadowBlur=0
 // Plump clay leaves popping out mid-stem
 const leafSc=ease((st-2.0)/.8)
 if(leafSc>.05){
  for(const s of [-1,1]){
   local(s*8,-stemH*.45,s*(.55-.12*sin(st*3)),()=> {
    c.save();c.scale(leafSc,leafSc)
    path(`M0 0Q${s*28} -22 ${s*46} -4Q${s*24} 18 0 0Z`,'#59a37c')
    shade(s*20,-6,14,'#88cfa6')
    c.restore()
   })
  }
 }
 // Blooming clay sunflower head at top of stem
 local(0,-stemH,sin(st*2.1)*.08,()=> {
  const fsc=.36+.74*bloom
  c.save();c.scale(fsc,fsc)
  c.shadowColor='rgba(72,36,14,.22)';c.shadowBlur=10;c.shadowOffsetY=5
  many(12,i=>local(0,0,i*pi/6+st*.28,()=> {
   box(-11,-58,22,34,'#f6bd3c',11);shade(-3,-48,10,'#ffe588')
  }))
  c.shadowBlur=0
  dot(0,0,34,'#7a4424');shade(-10,-12,24,'#a8643c')
  // Cute tiny clay smile on sunflower once bloomed
  if(bloom>.55){
   dot(-10,-4,4.5,'#231814');dot(10,-4,4.5,'#231814')
   dot(-11,-6,1.6,'#fff');dot(9,-6,1.6,'#fff')
   path('M-9 8Q0 17 9 8','#231814',3)
  }
  c.restore()
 })
 c.restore()
})
// Playful clay bee buzzing toward the newly bloomed sunflower in Act 2 -> Act 3
const beeP=ease((st-2.7)/1.4)
if(beeP>.02){
 const bx=890-beeP*146+sin(st*4.2)*18
 const by=206-sin(st*5)*16
 local(bx,by,sin(st*6)*.12,()=> {
  c.save();c.shadowColor='rgba(60,34,14,.2)';c.shadowBlur=8;c.shadowOffsetY=5
  // Fluttering translucent clay wings
  dot(-4,-14-Math.abs(sin(st*14))*4,10,'#fff8eb')
  dot(6,-14-Math.abs(cos(st*14))*4,9,'#fff8eb')
  // Striped plump clay bee body
  box(-18,-10,36,22,'#f6c43e',11)
  box(-4,-10,8,22,'#3a251a',2);box(8,-9,6,20,'#3a251a',2)
  dot(-11,-2,3.2,'#1e1614');dot(-12,-3,1.2,'#fff')
  c.restore()
 })
}
// Hero clay bear choreography across 3 acts:
// Act 1: hops in from left to center-left; Act 2: leans toward bud & pours watering can; Act 3: joyful double-paw cheer hops!
const hopAct1=Math.abs(sin(st*4.2))*(1-b2*.8)
const cheerHop=Math.abs(sin(st*4.8))*b3
const bearX=246+b1*186+b2*34-b3*28
const bearY=294-hopAct1*24-cheerHop*28
const lean=(b2*(1-b3))*.14
const sq=1+.065*sin(st*8.4)
// Grounded watering can resting near bear's feet once bear sets it down to cheer in Act 3
if(b3>.15){
 local(bearX+134,404-(1-b3)*12,-.08,()=> {
  c.save();c.globalAlpha=b3;c.shadowColor='rgba(58,34,14,.24)';c.shadowBlur=10;c.shadowOffsetY=5
  box(-18,-26,38,34,'#4c9fd0',10);shade(-6,-18,16,'#8cd4f8')
  path('M18 -12L40 -28L46 -20L20 0Z','#4c9fd0');dot(44,-25,7,'#f5c54b');c.restore()
 })
}
// Contact shadow beneath bear
c.save();c.fillStyle='rgba(88,42,18,.26)';c.beginPath()
c.ellipse(bearX,408,96-(hopAct1+cheerHop)*15,19-(hopAct1+cheerHop)*3,0,0,pi*2);c.fill();c.restore()
// Watering arc clay droplets pouring from can during Act 2!
const pourP=ease((st-1.9)/.5)*(1-ease((st-3.3)/.45))
if(pourP>.05){
 for(let d=0;d<6;d++){
  const dp=((st*2.4+d*.17)%1)
  const dx=bearX+134+dp*112
  const dy=bearY+2+dp*dp*108-dp*28
  c.save();c.globalAlpha=pourP
  dot(dx,dy,6.5-dp*2,'#58b4e3');shade(dx-2,dy-2,4,'#b8ecff')
  c.restore()
 }
}
// Hero Polymer-Clay Bear with handmade thumbprint ridges
local(bearX,bearY,lean,()=> {
 c.save();c.scale(sq,2-sq)
 // Stubby clay feet
 dot(-42,92,24,'#b64b30');dot(42,92,24,'#b64b30')
 // Left waving arm (raises high in Act 3 cheer!)
 const lAng=-.42-b3*1.15+.32*sin(st*5.2)
 local(-102,12,lAng,()=> {box(-26,-15,52,30,'#c95738',15);shade(-8,-6,16,'#f29068')})
 // Right arm holding sky-blue clay watering can (tilts in Act 2, cheers up in Act 3)
 const rAng=.28-pourP*.45+b3*1.18-.28*sin(st*5.2)
 local(102,12,rAng,()=> {
  box(-26,-15,52,30,'#c95738',15);shade(-8,-6,16,'#f29068')
  // Cute sculpted clay watering can held in paw (tilts while pouring, dips away in Act 3)
  if(b3<.85){
   local(32,4,pourP*.52,()=> {
    c.save();c.globalAlpha=1-b3
    c.shadowColor='rgba(58,34,14,.22)';c.shadowBlur=8;c.shadowOffsetY=4
    box(-18,-18,38,34,'#4c9fd0',10);shade(-6,-10,16,'#8cd4f8')
    path('M18 -4L42 -22L48 -14L20 8Z','#4c9fd0')
    dot(46,-19,8,'#f5c54b')
    c.restore()
   })
  }
 })
 // Rounded clay ears with inner pressed dimples
 dot(-76,-92,36,'#c85638');shade(-84,-102,22,'#f08e64');dot(-76,-92,16,'#e89c82')
 dot(76,-92,36,'#c85638');shade(68,-102,22,'#f08e64');dot(76,-92,16,'#e89c82')
 // Main plump terracotta clay body
 c.shadowColor='rgba(76,32,12,.28)';c.shadowBlur=20;c.shadowOffsetY=10
 dot(0,0,116,'#c75537');c.shadowBlur=0
 shade(-36,-38,112,'#f5945d');shade(-50,-52,46,'#ffc08e')
 // Authentic hand-pressed thumbprint ridges across clay forehead & cheek
 many(15,i=>ring(-32,-26,7+i*5.1,'rgba(82,28,12,.16)',1.35,.25,4.7))
 many(8,i=>ring(42,36,6+i*4.4,'rgba(82,28,12,.12)',1.1,1.8,5.4))
 // Rosy pressed-clay cheeks
 dot(-58,20,17,'#ef826d');dot(58,20,17,'#ef826d')
 // Expressive glossy clay-bead eyes (look toward flower in Act 2, blink happily in Act 3)
 const blink=(st%2.7)>2.52,lookX=pourP*6+sin(st*1.8)*3
 for(const ex of [-38,38]){
  dot(ex,-12,22,'#fffaf0')
  if(blink){line(ex-16,-12,ex+16,-12,'#221b18',5)}
  else{
   dot(ex+lookX,-10,10.5,'#1d2230')
   dot(ex+lookX-4,-15,4.4,'#ffffff')
   dot(ex+lookX+4,-6,2,'#ffffff')
  }
 }
 // Button nose & smiling clay mouth (opens wider in Act 3 celebration)
 dot(0,8,8.5,'#592519')
 path(b3>.4?'M-24 24Q0 50 24 24':'M-20 26Q0 42 20 26','#592519',5)
 c.restore()
})
// Cheerful floating sculpted clay confetti stars popping in Act 3
if(b3>.1){
 const stars=[[262,158,'#f7c54b'],[536,126,'#59a37c'],[834,196,'#e85c42'],[324,104,'#4c9fd0']]
 stars.forEach(([sx,sy,col],i)=> {
  local(sx,sy-b3*18+sin(st*3.5+i)*8,st*.9+i,()=> {
   c.save();c.scale(b3,b3)
   dot(0,0,11,col);shade(-3,-3,7,'#fff6dc')
   c.restore()
  })
 })
}
c.restore()
// Tactile polymer-clay matte grain overlay
noise(2500,'#5d321414')
noise(800,'#fff9eb18')
```

### K25 · Sculpted 3D

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
scene.background=new T.Color(0xf6d6c4);scene.fog=new T.Fog(0xf6d6c4,14,34)
key.intensity=2.6;key.position.set(-4.5,8.5,6.5)
const fill=new T.DirectionalLight(0xcce2ff,1.35);fill.position.set(6.5,4.2,-4.5);scene.add(fill)
const rim=new T.PointLight(0xffb474,2.6,18);rim.position.set(-3.4,3.8,-3.8);scene.add(rim)
const textures=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h;paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
const floorMap=surface(1024,1024,(p,w,h)=>{
 const g=p.createRadialGradient(w*.5,h*.5,20,w*.5,h*.5,w*.5)
 g.addColorStop(0,'#fff1e4');g.addColorStop(.55,'#f3c9b2');g.addColorStop(1,'#e2b097')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 for(let i=0;i<18000;i++){p.fillStyle=i%2?'rgba(92,48,24,.025)':'rgba(255,255,255,.04)';p.fillRect(rand(i)*w,rand(i+311)*h,1.6,1.6)}
})
const floor=new T.Mesh(new T.PlaneGeometry(34,34),new T.MeshStandardMaterial({map:floorMap,roughness:.84,metalness:.02}))
floor.rotation.x=-Math.PI/2;floor.position.y=-2.08;scene.add(floor)
const shadowMap=surface(512,512,(p,w,h)=>{
 for(const [r,a] of [[210,.18],[152,.22],[92,.24]]){
  const g=p.createRadialGradient(w/2,h/2,8,w/2,h/2,r)
  g.addColorStop(0,`rgba(62,28,16,${a})`);g.addColorStop(1,'rgba(62,28,16,0)')
  p.fillStyle=g;p.fillRect(0,0,w,h)
 }
})
const plinthAO=new T.Mesh(new T.PlaneGeometry(7.6,7.6),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}))
plinthAO.rotation.x=-Math.PI/2;plinthAO.position.y=-2.06;scene.add(plinthAO)
const plinthBandMap=surface(1024,192,(p,w,h)=>{
 p.fillStyle='#233146';p.fillRect(0,0,w,h)
 p.fillStyle='#f08558';p.fillRect(0,0,w,26);p.fillRect(0,h-22,w,22)
 p.strokeStyle='#f4c35d';p.lineWidth=4
 for(let x=0;x<w;x+=64){
  p.beginPath();p.moveTo(x,76);p.lineTo(x+32,54);p.lineTo(x+64,76);p.stroke()
  p.fillStyle='#f4c35d';p.beginPath();p.arc(x+32,126,5,0,pi*2);p.fill()
 }
 p.fillStyle='#fff6e6';p.font='800 32px "Helvetica Neue",sans-serif';p.textAlign='center'
 for(let k=0;k<4;k++)p.fillText('EDITION 01',128+k*256,112)
})
plinthBandMap.wrapS=T.RepeatWrapping
const plinthTopMap=surface(512,512,(p,w,h)=>{
 const g=p.createRadialGradient(256,256,24,256,256,256)
 g.addColorStop(0,'#fffaf0');g.addColorStop(.82,'#f6ead8');g.addColorStop(1,'#e6d2b8')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 p.strokeStyle='#df9c52';p.lineWidth=6;p.beginPath();p.arc(256,256,222,0,pi*2);p.stroke()
 p.strokeStyle='rgba(240,133,88,.45)';p.lineWidth=3;p.setLineDash([12,10]);p.beginPath();p.arc(256,256,198,0,pi*2);p.stroke()
})
const plinthGrp=new T.Group();group.add(plinthGrp)
const pSideMat=new T.MeshPhysicalMaterial({map:plinthBandMap,roughness:.24,clearcoat:.55,clearcoatRoughness:.2})
const pTopMat=new T.MeshPhysicalMaterial({map:plinthTopMap,roughness:.26,clearcoat:.5,clearcoatRoughness:.2})
const plinthMesh=new T.Mesh(new T.CylinderGeometry(2.48,2.68,.46,64),[pSideMat,pTopMat,pTopMat])
plinthMesh.position.y=-1.82;plinthGrp.add(plinthMesh)
const trimRing=new T.Mesh(new T.TorusGeometry(2.51,.055,16,64),new T.MeshStandardMaterial({color:0xf4c35d,metalness:.65,roughness:.22}))
trimRing.rotation.x=Math.PI/2;trimRing.position.y=-1.59;plinthGrp.add(trimRing)
const pawAO=new T.Mesh(new T.PlaneGeometry(3.1,2.6),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.72}))
pawAO.rotation.x=-Math.PI/2;pawAO.position.set(0,-1.582,.15);plinthGrp.add(pawAO)
const bellyMap=surface(512,512,(p,w,h)=>{
 p.fillStyle='#fff2e0';p.fillRect(0,0,w,h)
 p.strokeStyle='rgba(208,148,108,.45)';p.lineWidth=5;p.setLineDash([14,10])
 p.beginPath();p.arc(256,256,198,0,pi*2);p.stroke();p.setLineDash([])
 p.fillStyle='#f07d4f';p.beginPath();p.arc(256,246,34,0,pi*2);p.fill()
 p.fillStyle='#fff2e0';p.beginPath();p.arc(256,246,16,0,pi*2);p.fill()
})
const hero=new T.Group();hero.position.set(0,-.26,0);plinthGrp.add(hero)
const vinylMat=new T.MeshPhysicalMaterial({color:0xef7744,roughness:.30,metalness:.02,clearcoat:.42,clearcoatRoughness:.28})
const creamMat=new T.MeshPhysicalMaterial({color:0xfff2e0,roughness:.44,metalness:.01,clearcoat:.18})
const tealMat=new T.MeshPhysicalMaterial({color:0x2d8d82,roughness:.58,metalness:.02,clearcoat:.1})
const capMat=new T.MeshPhysicalMaterial({color:0xf8c64e,roughness:.22,metalness:.08,clearcoat:.75,clearcoatRoughness:.15})
const headGrp=new T.Group();headGrp.position.set(0,.58,0);hero.add(headGrp)
function mk(geo,mat,x,y,z,parent=headGrp){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m}
const head=mk(new T.SphereGeometry(1.34,48,36),vinylMat,0,0,0);head.scale.set(1.09,.96,.98)
const muzzle=mk(new T.SphereGeometry(.55,32,24),creamMat,0,-.25,1.12);muzzle.scale.set(1.24,.82,.72)
mk(new T.SphereGeometry(.175,24,18),new T.MeshPhysicalMaterial({color:0x321a1d,roughness:.10,clearcoat:1}),0,-.10,1.52)
const smileCurve=new T.QuadraticBezierCurve3(new T.Vector3(-.22,-.34,1.46),new T.Vector3(0,-.44,1.54),new T.Vector3(.22,-.34,1.46))
headGrp.add(new T.Mesh(new T.TubeGeometry(smileCurve,16,.032,10,false),new T.MeshStandardMaterial({color:0x4a221c,roughness:.3})))
const ears=[],lids=[]
for(const s of [-1,1]){
 const earG=new T.Group();earG.position.set(s*1.02,.92,-.06);headGrp.add(earG)
 mk(new T.SphereGeometry(.52,32,24),vinylMat,0,0,0,earG)
 mk(new T.SphereGeometry(.31,24,18),new T.MeshStandardMaterial({color:0xffcfb3,roughness:.52}),0,0,.28,earG).scale.set(1,1,.48)
 ears.push(earG)
 mk(new T.SphereGeometry(.37,32,24),new T.MeshPhysicalMaterial({color:0xffffff,roughness:.05,clearcoat:1}),s*.48,.17,1.15)
 mk(new T.SphereGeometry(.24,24,18),new T.MeshPhysicalMaterial({color:0x227799,roughness:.08,clearcoat:.9}),s*.48,.17,1.33)
 mk(new T.SphereGeometry(.15,20,16),new T.MeshBasicMaterial({color:0x0f1524}),s*.48,.17,1.45)
 mk(new T.SphereGeometry(.068,12,10),new T.MeshBasicMaterial({color:0xffffff}),s*.48-.08,.27,1.56)
 mk(new T.SphereGeometry(.032,10,8),new T.MeshBasicMaterial({color:0xffffff}),s*.48+.08,.12,1.56)
 const lid=mk(new T.SphereGeometry(.388,24,16,0,pi*2,0,pi*.52),vinylMat,s*.48,.17,1.15);lid.rotation.x=-.92;lids.push(lid)
 mk(new T.CapsuleGeometry(.055,.24,8,12),new T.MeshStandardMaterial({color:0x6d2f1f,roughness:.42}),s*.48,.66,1.18).rotation.z=s*1.32
 mk(new T.SphereGeometry(.20,16,12),new T.MeshStandardMaterial({color:0xff8f7a,roughness:.55}),s*.82,-.23,1.02).scale.set(1.22,.58,.4)
}
const hatG=new T.Group();hatG.position.set(-.34,1.24,.12);hatG.rotation.set(.12,0,.32);headGrp.add(hatG)
mk(new T.CylinderGeometry(.34,.42,.24,24),capMat,0,0,0,hatG)
mk(new T.SphereGeometry(.14,16,12),new T.MeshPhysicalMaterial({color:0xfff6e2,roughness:.18,clearcoat:.8}),0,.20,0,hatG)
mk(new T.SphereGeometry(.96,36,24),vinylMat,0,-.86,-.04,hero).scale.set(1.06,1.0,.92)
mk(new T.SphereGeometry(.64,32,24),new T.MeshStandardMaterial({map:bellyMap,roughness:.52}),0,-.88,.48,hero).rotation.y=-Math.PI/2
mk(new T.TorusGeometry(.76,.19,18,44),tealMat,0,-.34,.02,hero).rotation.x=Math.PI/2
mk(new T.CapsuleGeometry(.14,.42,8,14),tealMat,.44,-.64,.66,hero).rotation.z=.36
const leftArm=new T.Group();leftArm.position.set(-1.0,-.60,.08);hero.add(leftArm)
mk(new T.CapsuleGeometry(.25,.38,10,16),vinylMat,-.22,-.08,.12,leftArm).rotation.z=1.18
const rightArm=new T.Group();rightArm.position.set(1.0,-.56,.08);hero.add(rightArm)
mk(new T.CapsuleGeometry(.25,.40,10,16),vinylMat,.26,.12,.14,rightArm).rotation.z=-1.06
for(const s of [-1,1])mk(new T.SphereGeometry(.36,24,18),new T.MeshPhysicalMaterial({color:0xd85e32,roughness:.32,clearcoat:.38}),s*.52,-1.34,.40,hero).scale.set(1,.62,1.34)
const orbs=[]
for(let i=0;i<8;i++){
 const col=[0xffd65e,0x6fd4e0,0xff8666,0xf7a8c4][i%4]
 const geo=i%3===0?new T.OctahedronGeometry(.20,0):new T.SphereGeometry(.14+(i%2)*.055,20,16)
 const o=new T.Mesh(geo,new T.MeshPhysicalMaterial({color:col,roughness:.12,metalness:.06,clearcoat:1,emissive:col,emissiveIntensity:.24}))
 group.add(o);orbs.push(o)
}
const camKeys=[[0,0,-.1,0,-.62,.14,7.6,36],[1.9,0,.06,0,-.22,.15,7.0,34],[3.4,.06,.24,0,.42,.12,6.3,32],[4.6,0,.06,0,-.18,.18,7.6,34],[6,0,.04,0,.28,.20,7.9,34]]
const ramp=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
camera.position.set(-4.5,1.2,6.2);camera.lookAt(0,0,0)
return {scene,camera,update(t){
 const s=t*params.speed,intro=ramp(s,0,1.45),cheer=ramp(s,3.8,4.9)
 let idx=1;while(idx<camKeys.length-1&&s>=camKeys[idx][0])idx++
 const a=camKeys[idx-1],b=camKeys[idx],m=ramp(s,a[0],b[0])
 const [,tx,ty,tz,az,el,dist,fov]=a.map((v,i)=>v+(b[i]-v)*m)
 camera.fov=fov/params.zoom;camera.updateProjectionMatrix()
 camera.position.set(tx+Math.sin(az)*Math.cos(el)*dist,ty+Math.sin(el)*dist,tz+Math.cos(az)*Math.cos(el)*dist)
 camera.lookAt(tx,ty,tz)
 const hop=Math.abs(sin(s*3.8))*cheer*.24
 hero.position.y=-.26-(1-intro)*1.25+sin(s*2.6)*.06+hop
 const sq=1+sin(s*2.6)*.028+hop*.14;hero.scale.set(sq,2-sq,sq);pawAO.scale.setScalar(1-hop*.5)
 headGrp.rotation.set(-.08*sin(s*1.9),.28*sin(s*1.35)-cheer*.08,.10*cos(s*1.65))
 ears[0].rotation.z=.12*sin(s*4.2);ears[1].rotation.z=-.12*sin(s*4.2+.6)
 const blinkAmt=(s%2.65)>2.46?Math.sin(((s%2.65)-2.46)/.19*pi):0
 lids.forEach(l=>{l.rotation.x=-.92+blinkAmt*.96})
 rightArm.rotation.z=.32+sin(s*5.2)*.42+cheer*.48
 leftArm.rotation.z=-.18-cheer*(.78+sin(s*5.2)*.28)
 // Choreograph plinth turn so bear faces 3/4 front hero angle at 4.6s poster frame!
 plinthGrp.rotation.y=-.52*(1-intro)+sin(s*1.15)*.34+cheer*.08
 rim.position.set(cos(s*.7)*4.2,3.6+sin(s*1.1)*.5,sin(s*.7)*-3.8)
 orbs.forEach((o,i)=>{
  const ang=s*.85+i*pi/4,rad=2.55+(i%2)*.42
  o.position.set(cos(ang)*rad,.18+sin(s*1.9+i*1.1)*.92,sin(ang)*rad*.82)
  o.rotation.set(s*1.1+i,s*1.5,0)
 })
},dispose(){textures.forEach(m=>m.dispose())}}
})
```

### K26 · Toon shading

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Bold Anime Cel-Shaded 3D Mecha Pilot with inverted-hull ink outlines, stepped toon shading & dynamic orbit
scene.background=new T.Color(0xffde6e)
key.intensity=2.6;key.position.set(-5.5,8.0,6.5)
const textures=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
// 1. Crisp 4-band stepped cel-shading gradient DataTexture
const gradData=new Uint8Array([72,72,72,255, 148,148,148,255, 224,224,224,255, 255,255,255,255])
const gradMap=new T.DataTexture(gradData,4,1,T.RGBAFormat)
gradMap.minFilter=T.NearestFilter;gradMap.magFilter=T.NearestFilter;gradMap.needsUpdate=true
textures.push(gradMap)
const inkMat=new T.MeshBasicMaterial({color:0x131b2c,side:T.BackSide})
function toon(geo,col,x,y,z,out=1.065,parent=group,extra={}){
 const m=new T.Mesh(geo,new T.MeshToonMaterial({color:col,gradientMap:gradMap,...extra}))
 m.position.set(x,y,z)
 const o=new T.Mesh(geo,inkMat);o.scale.setScalar(out);m.add(o)
 parent.add(m);return m
}
// 2. Curved comic-sunburst & Ben-Day halftone backdrop wall behind mecha
const comicBgMap=surface(1024,512,(p,w,h)=> {
 p.fillStyle='#ffde6e';p.fillRect(0,0,w,h)
 p.save();p.translate(w*.5,h*.52)
 for(let i=0;i<24;i++){
  p.rotate(pi/12)
  p.fillStyle=i%2?'rgba(244,180,46,.32)':'rgba(255,247,216,.28)'
  p.beginPath();p.moveTo(0,0);p.lineTo(-28,-700);p.lineTo(28,-700);p.closePath();p.fill()
 }
 p.restore()
 p.fillStyle='rgba(240,94,58,.14)'
 for(let y=18;y<h;y+=22)for(let x=18;x<w;x+=22){
  const d=Math.hypot(x-w*.5,y-h*.52)/460
  if(d>.45){p.beginPath();p.arc(x,y,3.8*Math.min(1,d),0,pi*2);p.fill()}
 }
})
const bgPlane=new T.Mesh(new T.PlaneGeometry(36,20),new T.MeshBasicMaterial({map:comicBgMap,depthWrite:false}))
bgPlane.position.set(0,.6,-11);scene.add(bgPlane)
// 3. Hard-inked Hangar Podium Disc with diegetic radial launch markings
const podiumMap=surface(512,512,(p,w,h)=> {
 p.fillStyle='#fff6df';p.fillRect(0,0,w,h)
 p.strokeStyle='#131b2c';p.lineWidth=10;p.beginPath();p.arc(256,256,232,0,pi*2);p.stroke()
 p.strokeStyle='#ee553a';p.lineWidth=14;p.setLineDash([42,26])
 p.beginPath();p.arc(256,256,192,0,pi*2);p.stroke();p.setLineDash([])
 p.fillStyle='#131b2c';p.beginPath();p.arc(256,256,118,0,pi*2);p.fill()
 p.fillStyle='#2a3954';p.beginPath();p.arc(256,256,102,0,pi*2);p.fill()
})
const podium=new T.Mesh(new T.CylinderGeometry(2.65,2.85,.36,36),[
 new T.MeshToonMaterial({color:0xfff6df,gradientMap:gradMap}),
 new T.MeshBasicMaterial({map:podiumMap}),
 new T.MeshToonMaterial({color:0x131b2c,gradientMap:gradMap})
])
podium.position.set(0,-1.88,0)
const podInk=new T.Mesh(new T.CylinderGeometry(2.65,2.85,.36,36),inkMat);podInk.scale.set(1.035,1.12,1.035);podium.add(podInk)
group.add(podium)
// Hard-edged cel contact shadow disc + animated landing shockwave ring
const shadowDisc=new T.Mesh(new T.CircleGeometry(1.32,32),new T.MeshBasicMaterial({color:0x131b2c}))
shadowDisc.rotation.x=-Math.PI/2;shadowDisc.position.set(0,-1.69,0);group.add(shadowDisc)
const shockRing=new T.Mesh(new T.RingGeometry(1.2,1.45,36),new T.MeshBasicMaterial({color:0xee553a,side:T.DoubleSide,transparent:true}))
shockRing.rotation.x=-Math.PI/2;shockRing.position.set(0,-1.68,0);group.add(shockRing)
// 4. Diegetic Mecha Chest Armor Decal CanvasTexture ("07" + hazard stripes + panel lines)
const chestMap=surface(512,512,(p,w,h)=> {
 p.fillStyle='#3874d2';p.fillRect(0,0,w,h)
 p.fillStyle='#fff6df';p.fillRect(0,38,w,92)
 p.fillStyle='#131b2c';p.fillRect(0,32,w,10);p.fillRect(0,126,w,10)
 // Diagonal hazard accent stripes on bottom armor belt
 p.fillStyle='#f5c342';p.fillRect(0,390,w,74)
 p.fillStyle='#131b2c'
 for(let x=-80;x<w+80;x+=48){p.beginPath();p.moveTo(x,390);p.lineTo(x+22,390);p.lineTo(x+44,464);p.lineTo(x+22,464);p.closePath();p.fill()}
 p.fillStyle='#131b2c';p.font='900 72px "Helvetica Neue",sans-serif';p.textAlign='center';p.fillText('07',256,108)
})
// 5. Stylized Articulated Anime Mecha Pilot Rig
const bot=new T.Group();group.add(bot)
// Armored torso cylinder + beveled chest plate with decal texture
toon(new T.CylinderGeometry(.94,1.06,1.48,28),0x3874d2,0,-.12,0,1.06,bot)
const chestPlate=toon(new T.BoxGeometry(1.28,1.05,.46),0xffffff,0,-.06,.78,1.07,bot,{map:chestMap})
// Glowing cyan chest reactor core
toon(new T.CylinderGeometry(.32,.32,.20,20),0xee553a,0,-.02,1.04,1.12,bot).rotation.x=Math.PI/2
const coreGlow=new T.Mesh(new T.CylinderGeometry(.19,.19,.24,18),new T.MeshBasicMaterial({color:0x6cf4ff}))
coreGlow.rotation.x=Math.PI/2;coreGlow.position.set(0,-.02,1.05);bot.add(coreGlow)
// Articulated Head Group with V-Fin Crest & Scanning Visor
const headG=new T.Group();headG.position.set(0,.78,0);bot.add(headG)
toon(new T.SphereGeometry(.88,28,20),0x3874d2,0,0,0,1.065,headG)
toon(new T.BoxGeometry(1.32,.48,.46),0x131b2c,0,.02,.68,1.07,headG)
const visorScan=new T.Mesh(new T.BoxGeometry(.34,.18,.08),new T.MeshBasicMaterial({color:0x6cf4ff}))
visorScan.position.set(0,.02,.93);headG.add(visorScan)
// Iconic anime V-fin crest on forehead
for(const s of [-1,1]){
 const fin=toon(new T.BoxGeometry(.14,.74,.12),0xf5c342,s*.32,.96,.34,1.14,headG)
 fin.rotation.z=s*-.58
}
toon(new T.OctahedronGeometry(.22,0),0xee553a,0,.92,.42,1.16,headG)
// Articulated Left Shield Arm & Right Thruster-Blade Arm
const leftArmG=new T.Group();leftArmG.position.set(-1.26,.22,0);bot.add(leftArmG)
toon(new T.BoxGeometry(.48,.48,.58),0xee553a,0,.06,0,1.09,leftArmG)
toon(new T.BoxGeometry(.36,.88,.44),0xfff6df,-.08,-.54,.08,1.09,leftArmG)
const rightArmG=new T.Group();rightArmG.position.set(1.26,.22,0);bot.add(rightArmG)
toon(new T.BoxGeometry(.48,.48,.58),0xee553a,0,.06,0,1.09,rightArmG)
toon(new T.BoxGeometry(.36,.88,.44),0xfff6df,.08,-.54,.14,1.09,rightArmG)
// Glowing cel energy baton held by right arm
const blade=new T.Mesh(new T.CylinderGeometry(.06,.10,1.35,8),new T.MeshBasicMaterial({color:0x6cf4ff}))
blade.position.set(.12,-1.15,.55);blade.rotation.x=Math.PI*.36;rightArmG.add(blade)
// Twin backpack rocket boosters + animated cel plasma cones
const flames=[]
for(const s of [-1,1]){
 toon(new T.CylinderGeometry(.22,.28,.62,16),0x1d2b44,s*.48,-.24,-.98,1.1,bot)
 const fl=new T.Mesh(new T.ConeGeometry(.20,.72,10),new T.MeshBasicMaterial({color:0x6cf4ff}))
 fl.rotation.x=Math.PI;fl.position.set(s*.48,-.86,-.98);bot.add(fl);flames.push(fl)
}
// Dual Saturn-tilted Cel-Shaded Energy Rings (wrap diagonally around waist without ever blocking face/visor!)
const ringA=toon(new T.TorusGeometry(2.32,.13,12,48),0xee553a,0,-.18,0,1.10)
const ringB=toon(new T.TorusGeometry(2.85,.085,10,48),0x36c7a0,0,-.06,0,1.14)
const shards=[]
for(let i=0;i<7;i++){
 const col=[0x36c7a0,0xfff6df,0xee553a][i%3]
 const sh=toon(new T.OctahedronGeometry(.26+(i%2)*.07,0),col,0,0,0,1.15)
 shards.push(sh)
}
// Keyframed 3-Act Anime Camera Blocking: [t, tx, ty, azim, elev, dist, fov]
const camKeys=[
 [0.0, 0.0, -.30, -.44, -.04, 9.4, 38],
 [1.7, 0.0,  .16, -.18,  .08, 7.9, 35],
 [3.4, 0.0,  .22,  .74,  .18, 7.6, 34],
 [4.6, 0.0,  .12, -.28,  .16, 8.6, 34],
 [6.0, 0.0,  .16,  .28,  .18, 8.6, 34]
]
const ramp=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
camera.position.set(-3.5,-.2,8.6);camera.lookAt(0,0,0)
return {scene,camera,update(t){
 const s=t*params.speed,drop=ramp(s,0,1.15),surge=ramp(s,1.85,3.3),heroPose=ramp(s,3.4,4.5)
 let idx=1;while(idx<camKeys.length-1&&s>=camKeys[idx][0])idx++
 const a=camKeys[idx-1],b=camKeys[idx],m=ramp(s,a[0],b[0])
 const [,tx,ty,az,el,dist,fov]=a.map((v,i)=>v+(b[i]-v)*m)
 camera.fov=fov/params.zoom;camera.updateProjectionMatrix()
 camera.position.set(tx+Math.sin(az)*Math.cos(el)*dist,ty+Math.sin(el)*dist,Math.cos(az)*Math.cos(el)*dist)
 camera.lookAt(tx,ty,0)
 // Keep comic sunburst backdrop billboarded behind camera orbit
 bgPlane.position.set(-Math.sin(az)*12,.6,-Math.cos(az)*12)
 bgPlane.lookAt(camera.position.x,bgPlane.position.y,camera.position.z)
 // Mecha drop landing -> dynamic battle hover
 bot.position.y=.18+(1-drop)*2.5+sin(s*3.1)*.18
 bot.rotation.y=-.26+sin(s*1.2)*.32+surge*.18
 bot.rotation.z=sin(s*1.8)*.08
 headG.rotation.y=.32*sin(s*2.1)
 visorScan.position.x=sin(s*4.8)*.36
 // Articulated arms swing into heroic cel pose in Act 2 -> Act 3
 rightArmG.rotation.x=-.25-surge*1.25+sin(s*3.4)*.14
 rightArmG.rotation.z=.22+heroPose*.28
 leftArmG.rotation.x=-.15+surge*.42
 leftArmG.rotation.z=-.24-heroPose*.18
 blade.scale.setScalar(.25+.85*surge)
 // Shockwave burst upon landing (Act 1) + pulsing thruster cones
 const sw=clamp((s-.85)/1.1)
 shockRing.scale.setScalar(.6+sw*2.4)
 shockRing.material.opacity=sw>0&&sw<1?(1-sw)*.88:0
 shadowDisc.scale.setScalar(1.06-sin(s*3.1)*.14-(1-drop)*.4)
 flames.forEach((fl,i)=>{fl.scale.set(1,.7+.5*Math.abs(sin(s*14+i)),1)})
 // Dual Saturn-tilted energy rings spin & orbit cleanly around the mecha
 ringA.rotation.set(1.24+sin(s*1.1)*.18,.28*cos(s*.9),s*1.45)
 ringB.rotation.set(1.12-cos(s*.9)*.20,-.36*sin(s*.8),-s*1.12)
 ringB.scale.setScalar(.74+.32*surge)
 shards.forEach((sh,i)=> {
  const ang=s*1.25+i*pi*2/7,rad=2.75+.52*surge
  sh.position.set(cos(ang)*rad,.28+sin(s*2.2+i*1.3)*1.05,sin(ang)*rad*.75)
  sh.rotation.set(s*1.5+i,s*2.0,0)
 })
},dispose(){textures.forEach(m=>m.dispose())}}
})
```

### K27 · Low poly

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Multi-tiered Low-Poly Floating Island Diorama: sky windmill, crystal waterfall, golden-hour sweep & 3-act aerial camera
scene.background=new T.Color(0xe9dfd0)
scene.fog=new T.Fog(0xeadfce,18,40)
key.intensity=2.6;key.position.set(6,10,7)
const fill=new T.DirectionalLight(0x9ecbff,1.15);fill.position.set(-7,3,-6);scene.add(fill)
const warmRim=new T.PointLight(0xff7738,2.2,14);warmRim.position.set(.5,1.6,.7);scene.add(warmRim)
const textures=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
// 1. Atmospheric sky dome CanvasTexture (rich cerulean zenith -> sunlit cream -> golden apricot horizon)
const skyMap=surface(1024,512,(p,w,h)=> {
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#6c9dc4');g.addColorStop(.38,'#bdd6e2');g.addColorStop(.64,'#f5dfbe');g.addColorStop(1,'#dcad88')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 const sg=p.createRadialGradient(w*.74,h*.36,12,w*.74,h*.36,190)
 sg.addColorStop(0,'rgba(255,244,196,.85)');sg.addColorStop(1,'rgba(255,244,196,0)')
 p.fillStyle=sg;p.fillRect(0,0,w,h)
})
const skyDome=new T.Mesh(new T.SphereGeometry(32,20,14),new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,depthWrite:false}))
scene.add(skyDome)
// 2. Subtle architectural matte mineral grain for flat-shaded low-poly facets
const mineralMap=surface(256,256,(p,w,h)=> {
 p.fillStyle='#ffffff';p.fillRect(0,0,w,h)
 for(let i=0;i<6000;i++){p.fillStyle=i%2?'rgba(24,36,52,.045)':'rgba(255,255,255,.06)';p.fillRect(rand(i)*w,rand(i+219)*h,2,2)}
})
function poly(geo,col,x,y,z,props={},parent=group){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,flatShading:true,roughness:.58,metalness:.06,map:mineralMap,...props}))
 m.position.set(x,y,z);parent.add(m);return m
}
// 3. Central Multi-Tiered Floating Island Assembly
const island=new T.Group();group.add(island)
// Underside jagged basalt cones + suspended crystal stalactite
const rockMain=poly(new T.ConeGeometry(2.65,2.55,7),0x485a6f,0,-1.65,0,{roughness:.78},island);rockMain.rotation.x=Math.PI
const rockSub=poly(new T.ConeGeometry(1.45,1.85,6),0x39485b,.95,-1.58,.65,{roughness:.8},island);rockSub.rotation.x=Math.PI
const stalactite=poly(new T.OctahedronGeometry(.38,0),0x56c7d8,-.65,-2.72,.35,{roughness:.22,emissive:0x1b7c96,emissiveIntensity:.35},island)
stalactite.scale.set(.7,1.7,.7)
// Terraced sedimentary cliff & dual-level emerald grass plateau
poly(new T.CylinderGeometry(2.78,2.22,.46,7),0xc79867,0,-.22,0,{roughness:.72},island)
poly(new T.CylinderGeometry(2.86,2.78,.28,7),0x3f8f73,0,.14,0,{roughness:.62},island)
poly(new T.CylinderGeometry(1.55,1.75,.34,6),0x4ba685,-.55,.42,-.45,{roughness:.6},island)
// Faceted turquoise spring pool feeding cliff waterfall (front-left)
poly(new T.CylinderGeometry(.68,.72,.08,6),0x54cbe0,-.95,.32,.98,{roughness:.18,metalness:.14,emissive:0x2289a8,emissiveIntensity:.24},island)
const drops=[]
for(let i=0;i<7;i++){
 const d=poly(new T.OctahedronGeometry(.14+(i%2)*.04,0),i%2?0x6de0f4:0xdff9ff,-1.42,.18-i*.35,1.38,{roughness:.16,emissive:0x329db8,emissiveIntensity:.28},island)
 drops.push(d)
}
// Twin faceted snow-capped peaks (back-left)
poly(new T.ConeGeometry(1.18,2.28,5),0x2f6459,-.88,1.52,-.58,{},island)
poly(new T.ConeGeometry(.44,.82,5),0xfbf7f0,-.88,2.28,-.58,{roughness:.36},island)
poly(new T.ConeGeometry(.84,1.62,5),0x397668,.06,1.18,-1.04,{},island)
poly(new T.ConeGeometry(.31,.58,5),0xfbf7f0,.06,1.73,-1.04,{roughness:.36},island)
// Animated Low-Poly Sky Windmill on right ridge!
const millG=new T.Group();millG.position.set(1.36,.28,-.48);millG.rotation.y=-.52;island.add(millG)
poly(new T.CylinderGeometry(.26,.40,1.22,6),0xf6efe2,0,.61,0,{roughness:.52},millG)
poly(new T.ConeGeometry(.36,.42,6),0xe85f3d,0,1.36,0,{roughness:.45},millG)
const millWin=new T.Mesh(new T.BoxGeometry(.16,.20,.08),new T.MeshBasicMaterial({color:0xffdf78}))
millWin.position.set(0,.42,.34);millG.add(millWin)
const rotorG=new T.Group();rotorG.position.set(0,1.02,.34);millG.add(rotorG)
poly(new T.CylinderGeometry(.07,.07,.14,6),0x5d402b,0,0,0,{},rotorG).rotation.x=Math.PI/2
for(let i=0;i<4;i++){
 const arm=new T.Group();arm.rotation.z=i*Math.PI/2;rotorG.add(arm)
 poly(new T.BoxGeometry(.05,.88,.04),0x6b4a32,0,.44,0,{},arm)
 poly(new T.BoxGeometry(.22,.64,.03),0xfff6e2,.12,.54,.02,{'roughness':.45},arm)
}
// Tiny faceted wooden cabin with warm glowing lantern window
const cabG=new T.Group();cabG.position.set(-.05,.32,1.38);cabG.rotation.y=.35;island.add(cabG)
poly(new T.BoxGeometry(.56,.42,.48),0xead9be,0,.21,0,{},cabG)
const roof=poly(new T.ConeGeometry(.48,.36,4),0xd9593a,0,.58,0,{},cabG);roof.rotation.y=Math.PI/4
const cabWin=new T.Mesh(new T.BoxGeometry(.16,.14,.06),new T.MeshBasicMaterial({color:0xffdf72}))
cabWin.position.set(0,.22,.24);cabG.add(cabWin)
// Low-poly pine forest cluster
const trees=[[1.84,.28,.55],[1.24,.28,1.22],[-1.78,.28,.45],[-1.94,.28,-.52],[.62,.28,-1.56],[1.98,.28,-.82]]
trees.forEach(([tx,ty,tz],i)=> {
 const sc=.82+(i%3)*.14
 poly(new T.CylinderGeometry(.06*sc,.09*sc,.34*sc,5),0x6b4a33,tx,ty+.16*sc,tz,{},island)
 poly(new T.ConeGeometry(.38*sc,.78*sc,5),i%2?0x226a55:0x2e8268,tx,ty+.58*sc,tz,{},island)
 poly(new T.ConeGeometry(.26*sc,.62*sc,5),i%2?0x2b856b:0x3c9d7f,tx,ty+.96*sc,tz,{},island)
})
// Glowing Low-Poly Coral Crystal Spire + Geodesic Wireframe Telemetry Beacon
const crystal=poly(new T.OctahedronGeometry(.54,0),0xff6a36,.46,1.15,.36,{roughness:.18,metalness:.22,emissive:0xff4a18,emissiveIntensity:.58},island)
crystal.scale.set(.74,1.52,.74)
const subCry=poly(new T.OctahedronGeometry(.28,0),0xff944d,.94,.72,.66,{roughness:.2,emissive:0xff5a22,emissiveIntensity:.40},island)
subCry.scale.set(.68,1.35,.68);subCry.rotation.z=-.36
const wireHalo=new T.LineSegments(new T.EdgesGeometry(new T.IcosahedronGeometry(.98,0)),new T.LineBasicMaterial({color:0x1b2c3f}))
wireHalo.position.set(.46,1.28,.36);island.add(wireHalo)
// Orbiting Satellite Mini-Islets & Drifting Faceted Poly-Clouds
const sats=[],clouds=[]
for(let i=0;i<4;i++){
 const sg=new T.Group()
 const r=poly(new T.ConeGeometry(.46,.62,5),0x52657a,0,-.32,0,{},sg);r.rotation.x=Math.PI
 poly(new T.CylinderGeometry(.48,.42,.14,5),0x489c7e,0,.04,0,{},sg)
 if(i%2===0)poly(new T.ConeGeometry(.20,.46,5),0x297a62,0,.32,0,{},sg)
 else poly(new T.OctahedronGeometry(.18,0),0xff7340,0,.30,0,{emissive:0xff4d1a,emissiveIntensity:.4},sg)
 group.add(sg);sats.push(sg)
}
for(let i=0;i<4;i++){
 const cg=new T.Group()
 poly(new T.IcosahedronGeometry(.48,0),0xfdfaf4,0,0,0,{roughness:.44},cg).scale.set(1.5,.55,.85)
 poly(new T.IcosahedronGeometry(.34,0),0xf6efe4,.46,.08,.12,{roughness:.46},cg).scale.set(1.2,.52,.8)
 group.add(cg);clouds.push(cg)
}
// Keyframed 3-Act Aerial Camera Choreography (stays in unobstructed hero hemisphere for iconic 4.6s vista!): [t, azim, elev, dist, targetY, fov]
const camKeys=[
 [0.0,  .32, .56, 11.4, .28, 36],
 [1.9, 1.98, .28,  8.6, .32, 34],
 [3.5, 1.48, .22,  8.0, .44, 33],
 [4.6,  .88, .33,  9.2, .32, 34],
 [6.0,  .42, .38,  9.8, .30, 34]
]
const ramp=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
const dayCol=new T.Color(0xfff7e8),goldCol=new T.Color(0xffb56c)
camera.position.set(7.6,5.2,7.8);camera.lookAt(0,.3,0)
return {scene,camera,update(t){
 const s=t*params.speed,golden=ramp(s,1.8,4.6)
 let idx=1;while(idx<camKeys.length-1&&s>=camKeys[idx][0])idx++
 const a=camKeys[idx-1],b=camKeys[idx],m=ramp(s,a[0],b[0])
 const [,az,el,dist,ty,fov]=a.map((v,i)=>v+(b[i]-v)*m)
 camera.fov=fov/params.zoom;camera.updateProjectionMatrix()
 camera.position.set(Math.cos(az)*Math.cos(el)*dist,ty+Math.sin(el)*dist,Math.sin(az)*Math.cos(el)*dist)
 camera.lookAt(0,ty,0)
 // Sunlit-to-golden-hour key light sweep
 key.color.copy(dayCol).lerp(goldCol,golden)
 key.position.set(6-golden*9,10-golden*4.8,7-golden*3)
 warmRim.intensity=1.8+golden*1.8+sin(s*3.2)*.35
 // Island hover, spinning windmill sails, cascading waterfall crystals & glowing telemetry spire
 island.position.y=sin(s*1.55)*.18
 rotorG.rotation.z=-s*2.35
 crystal.rotation.y=s*1.05
 crystal.position.y=1.15+sin(s*2.4)*.10
 wireHalo.rotation.set(s*.6,s*.95,0)
 drops.forEach((d,i)=> {
  const f=((s*1.35+i/drops.length)%1)
  d.position.set(-1.38-f*.32,.24-f*2.25,1.34+f*.26)
  d.scale.setScalar(.55+Math.sin(f*pi)*.85)
  d.rotation.set(s*2+i,s*1.6,0)
 })
 sats.forEach((st,i)=> {
  const ang=s*.48+i*pi/2
  st.position.set(cos(ang)*4.25,.28+sin(s*1.75+i*1.5)*.46,sin(ang)*3.85)
  st.rotation.y=ang*.8
 })
 clouds.forEach((cl,i)=> {
  const ang=s*.26+i*1.58
  cl.position.set(cos(ang)*3.8,2.52+(i%2)*.48,sin(ang)*3.3)
  cl.rotation.y=-ang
 })
},dispose(){textures.forEach(m=>m.dispose())}}
})
```

### K28 · Pixel art

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Authentic 8-bit side-scrolling retro platformer: run, bump ?-block, leap pipe, raise castle victory flag!
c.imageSmoothingEnabled=false
const P6=6 // Strict 160x90 logical pixel grid (rendered crisp at 1920x1080)
function px(gx,gy,w,h,col){box(Math.round(gx)*P6,Math.round(gy)*P6,Math.round(w)*P6,Math.round(h)*P6,col)}
// Timeline acts: Act 1 (0..2.0s) meadow run + slime + ?-block; Act 2 (2.0..3.8s) warp pipe + coin arc; Act 3 (3.8..6s) castle flagpole & fireworks!
const worldLen=262
const heroWorldX=18+ease(time/4.45)*214
const camW=clamp((heroWorldX-54)/(worldLen-160))*(worldLen-160)
const gxOf=wx=>Math.round(wx-camW)
// 1. Layered 8-bit twilight sunset sky with authentic Bayer-style pixel dithering seams
bg('#1a1233')
px(0,26,160,12,'#301d52')
px(0,38,160,11,'#5a2b63')
px(0,49,160,9,'#9f425b')
px(0,58,160,10,'#d96e50')
for(let x=0;x<160;x+=2){
 px(x,25,1,1,'#301d52');px(x+1,37,1,1,'#5a2b63');px(x,48,1,1,'#9f425b');px(x+1,57,1,1,'#d96e50')
}
// Crescent pixel moon & twinkling cross stars
px(132,12,7,7,'#fff4d2');px(135,12,5,5,'#1a1233')
const stars=[[16,14],[38,18],[64,13],[88,21],[110,14],[148,22],[26,28],[78,27],[120,26]]
stars.forEach(([sx,sy],i)=> {
 const tw=Math.floor(time*4.5+i)%2
 px(sx,sy,1,1,'#fff4d2')
 if(tw){px(sx-1,sy,3,1,'#f8c957');px(sx,sy-1,1,3,'#f8c957')}
})
// Slow-parallax pixel clouds
const clScroll=Math.floor(camW*.25+time*2)
for(let i=0;i<4;i++){
 const cx=((i*52-clScroll)%192+192)%192-18,cy=22+(i%2)*8
 px(cx+2,cy,10,3,'#f2d8c4');px(cx,cy+2,14,3,'#e3b5a4');px(cx+3,cy-2,6,2,'#fff2e2')
}
// Mid-parallax pixel mountains & distant castle silhouettes
const bgOff=Math.floor(camW*.45)
for(let i=-1;i<6;i++){
 const bx=i*44-(bgOff%44)
 px(bx+2,58,28,10,'#271946');px(bx+8,52,16,6,'#271946');px(bx+12,48,8,4,'#271946')
 px(bx+30,54,10,14,'#22153d');px(bx+30,51,3,3,'#22153d');px(bx+37,51,3,3,'#22153d')
}
// 2. Tiled pixel ground (bright grass cap + staggered brick subsoil)
px(0,68,160,3,'#58c477');px(0,71,160,2,'#328757');px(0,73,160,17,'#7b3d33')
const tileOff=Math.floor(camW)%8
for(let gx=-8;gx<168;gx+=8){
 const tx=gx-tileOff
 px(tx,73,7,4,'#9e513f');px(tx+4,78,7,4,'#9e513f');px(tx,83,7,4,'#9e513f')
 px(tx+2,68,2,1,'#8ce8a2')
}
// Compute hero jump trajectory cleanly synchronized with obstacles (slime, ?-block, warp pipe, stairs, flagpole!)
let heroJump=0
if(heroWorldX>44&&heroWorldX<74){const k=(heroWorldX-44)/30;heroJump=Math.round(Math.sin(k*pi)*20)}
else if(heroWorldX>112&&heroWorldX<152){const k=(heroWorldX-112)/40;heroJump=Math.round(Math.sin(k*pi)*25)}
else if(heroWorldX>176&&heroWorldX<222){const k=(heroWorldX-176)/46;heroJump=Math.round(Math.sin(k*pi)*23)}
const atGoal=heroWorldX>=229
if(atGoal)heroJump=Math.round(Math.abs(sin((time-4.4)*7.5))*9)
const heroY=58-heroJump
// 3. Raised ?-blocks & brick platforms (world coordinates)
const blocks=[{x:52,g:0},{x:59,g:1},{x:66,g:0},{x:168,g:0},{x:175,g:1},{x:182,g:0}]
blocks.forEach((bl)=> {
 const bx=gxOf(bl.x);if(bx<-10||bx>168)return
 const hit=bl.g&&Math.abs(heroWorldX-bl.x)<7&&heroJump>14?-2:0
 const used=bl.g&&heroWorldX>bl.x+6
 px(bx,42+hit,7,7,used?'#7a5446':bl.g?'#f7c244':'#b55d42')
 px(bx+1,43+hit,5,5,used?'#966b5b':bl.g?'#ffe37d':'#d17352')
 px(bx,42+hit,7,1,'#fff5cf');px(bx,48+hit,7,1,'#4a221c')
 if(bl.g&&!used){px(bx+2,44+hit,3,1,'#4a221c');px(bx+4,45+hit,1,1,'#4a221c');px(bx+3,46+hit,1,1,'#4a221c')}
})
if(heroWorldX>58&&heroWorldX<90){
 const pop=Math.round((heroWorldX-58)*.55)
 px(gxOf(61),34-Math.min(12,pop),3,4,'#ffe37d');px(gxOf(62),35-Math.min(12,pop),1,2,'#fff9e2')
}
// 4. Patrolling pixel slime enemy near start
const slimeWX=54-Math.sin(time*1.8)*8,slimeGX=gxOf(slimeWX)
if(slimeGX>-10&&slimeGX<168){
 const sq=Math.floor(time*6)%2
 px(slimeGX,63+sq,8,5-sq,'#8c4be0');px(slimeGX+1,62+sq,6,1,'#b57dff')
 px(slimeGX+2,64+sq,1,2,'#fff');px(slimeGX+5,64+sq,1,2,'#fff')
}
// 5. Emerald warp pipe (mid-level)
const pipeGX=gxOf(126)
if(pipeGX>-20&&pipeGX<168){
 px(pipeGX+2,55,10,13,'#328757');px(pipeGX,51,14,5,'#58c477')
 px(pipeGX+2,52,3,16,'#8be8a1');px(pipeGX+10,52,2,16,'#205939')
}
// 6. Spinning collectible gold pixel coins in mid-air arc over pipe
const coinW=[4,3,1,3][Math.floor(time*9)%4]
const coins=[[88,48],[124,35],[132,31],[140,35],[188,33],[198,37]]
let collected=0
coins.forEach(([cx,cy],i)=> {
 if(heroWorldX>cx+3){collected++;return}
 const sx=gxOf(cx);if(sx<-8||sx>168)return
 const bob=Math.round(sin(time*4.5+i)*1.5)
 px(sx+Math.floor((4-coinW)/2),cy+bob,coinW,5,'#f7c244')
 if(coinW>2)px(sx+1,cy+1+bob,1,3,'#fff7d6')
})
// 7. End-of-stage Pixel Flagpole & Brick Fortress Castle (worldX 224..258)
const flagGX=gxOf(226)
if(flagGX<168){
 px(flagGX,65,4,3,'#b55d42');px(flagGX+1,24,2,41,'#e6ecf5');px(flagGX,22,4,3,'#f7c244')
 const flagRise=phase(4.1,4.85)
 const fy=Math.round(48-flagRise*21)
 px(flagGX-9,fy,10,6,'#eb4d3d');px(flagGX-7,fy+2,3,2,'#ffe37d')
 const cGX=gxOf(236)
 px(cGX,46,20,22,'#9c5040');px(cGX+3,38,14,8,'#b55d42')
 for(let m=0;m<4;m++)px(cGX+3+m*4,35,2,3,'#b55d42')
 px(cGX+7,56,6,12,'#1e132b');px(cGX+8,54,4,2,'#1e132b')
 px(cGX+5,41,3,3,'#ffe37d');px(cGX+12,41,3,3,'#ffe37d')
}
// 8. Crisp 10x10 Custom Pixel Platformer Hero Sprite (running, jumping, victory arms-up!)
const sprRun=[
 '0011111000','0111111110','0022232000','0222232200','0022222200',
 '0044544000','0444544400','0044444000','0066066000','0660006600'
]
const sprWin=[
 '0011111000','0111111110','0022232000','0222232200','4022222204',
 '4444544444','0044544000','0044444000','0066066000','0066066000'
]
const pal={'1':'#eb4d3d','2':'#ffd2a6','3':'#1a1228','4':'#3d78d8','5':'#f7c244','6':'#523228'}
const spr=atGoal?sprWin:sprRun
const stepOff=Math.floor(time*11)%2,heroGX=gxOf(heroWorldX)
spr.forEach((row,ry)=> {
 for(let rx=0;rx<row.length;rx++){
  const ch=row[rx];if(ch==='0')continue
  const foot=(!atGoal&&ry>=8&&heroJump===0)?(rx<5?stepOff:-stepOff):0
  px(heroGX+rx-5,heroY+ry+foot,1,1,pal[ch])
 }
})
// 9. Act 3 Pixel Fireworks bursting over the castle sky (2 celebratory waves!)
const fwP=phase(4.2,5.9)
if(fwP>0){
 const bursts=[[122,22,'#ffe37d',0],[144,28,'#73d7ff',.24],[102,25,'#ff6e5a',.48],[132,19,'#7ef5a8',.88],[112,30,'#ffe37d',1.08]]
 bursts.forEach(([fx,fy,col,del])=> {
  const k=clamp((time-4.25-del)/.85);if(k<=0||k>=1)return
  const rad=Math.round(k*12)
  for(let a=0;a<8;a++){
   const ang=a*pi/4
   px(fx+Math.round(cos(ang)*rad),fy+Math.round(sin(ang)*rad),2,2,col)
  }
 })
}
// Classic arcade top HUD bar (diegetic game metrics only!)
px(0,0,160,8,'#120c22');px(0,8,160,1,'#4d3678')
const scVal=String(1200+collected*200+(atGoal?1000:0)+Math.floor(u*800)).padStart(6,'0')
c.textAlign='left';c.fillStyle='#fff4dc';c.font='800 16px "Menlo"'
c.fillText('SCORE '+scVal,30,32)
c.fillStyle='#f7c244';c.fillText('WORLD 1-1',420,32)
c.fillStyle='#73d7ff';c.fillText('COIN x0'+collected,806,32);c.textAlign='center'
// Three crisp pixel hearts in HUD
for(let h=0;h<3;h++){
 const hx=112+h*6
 px(hx,3,2,2,'#eb4d3d');px(hx+3,3,2,2,'#eb4d3d');px(hx+1,4,3,2,'#eb4d3d');px(hx+2,6,1,1,'#eb4d3d')
}
```

### K29 · Blueprint

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Precision Prussian-blue isometric engineering blueprint: planetary turbine assembly, exploded view & live cross-section
const pDraft=phase(0,1.65),pExp=phase(1.65,3.55),pDiag=phase(3.45,5.2)
// Subtle cyanotype blueprint wash & archival paper grain
const bpG=c.createRadialGradient(450,260,30,450,260,560)
bpG.addColorStop(0,'#153d82');bpG.addColorStop(1,'#0b224f')
bg(bpG)
noise(1600,'#a6d4ff12')
// Dual-density Prussian blueprint drafting grid
grid(24,'rgba(155,198,255,.11)')
for(let x=0;x<=960;x+=96)line(x,0,x,540,'rgba(176,216,255,.22)',1.2)
for(let y=0;y<=540;y+=96)line(0,y,960,y,'rgba(176,216,255,.22)',1.2)
// ISO technical sheet double frame with alphanumeric zone ticks (A-D / 1-6)
frameBox(26,22,908,496,'rgba(226,242,255,.82)',2)
frameBox(34,30,892,480,'rgba(170,214,255,.32)',1)
c.fillStyle='rgba(176,216,255,.68)';c.font='700 9px "Menlo"';c.textAlign='center'
for(let i=0;i<6;i++){
 const zx=106+i*150;line(zx,22,zx,30,'rgba(200,230,255,.6)',1);line(zx,510,zx,518,'rgba(200,230,255,.6)',1)
 c.fillText(String(i+1),zx-72,29)
}
;['A','B','C','D'].forEach((ch,i)=> {
 const zy=94+i*116;line(26,zy,34,zy,'rgba(200,230,255,.6)',1);c.fillText(ch,30,zy-46)
})
// Subtle camera zoom-in & horizontal pan toward assembly in Act 2 -> Act 3
const camSc=1+.06*pExp-.02*pDiag,camX=-12*pExp+8*pDiag
c.save()
c.translate(454,264);c.scale(camSc,camSc);c.translate(-454+camX,-264)
// Vertical Z-datum centerline & subtle angular tilt oscillation in Act 3
const cx=454,isoRatio=.45+.03*sin(time*1.1)*pDiag
c.save();c.setLineDash([12,6,3,6])
line(cx,48,cx,490,'rgba(128,224,255,.55)',1.3)
c.setLineDash([]);c.restore()
// Helpers for crisp isometric blueprint cylinders, rings & hidden dashed seams
function isoEll(x,y,rx,ry,col,w=2,fill=null,dash=[]){
 c.save();c.setLineDash(dash);c.beginPath();c.ellipse(x,y,rx,ry,0,0,pi*2)
 if(fill){c.fillStyle=fill;c.fill()}
 c.strokeStyle=col;c.lineWidth=w;c.stroke();c.restore()
}
function isoCyl(x,y,rx,h,fillTop,col='#eef6ff',alpha=1){
 const ry=rx*isoRatio
 c.save();c.globalAlpha*=alpha
 c.beginPath();c.ellipse(x,y+h,rx,ry,0,0,pi)
 c.lineTo(x-rx,y);c.ellipse(x,y,rx,ry,0,pi,0,true);c.closePath()
 c.fillStyle='rgba(10,30,72,.74)';c.fill();c.strokeStyle=col;c.lineWidth=2;c.stroke()
 // Hidden rear base edge (dashed engineering line)
 c.beginPath();c.setLineDash([4,4]);c.ellipse(x,y+h,rx,ry,0,pi,pi*2)
 c.strokeStyle='rgba(155,212,255,.35)';c.lineWidth=1.1;c.stroke();c.setLineDash([])
 isoEll(x,y,rx,ry,col,2.1,fillTop)
 line(x-rx,y,x-rx,y+h,col,2);line(x+rx,y,x+rx,y+h,col,2)
 c.restore()
}
// Exploded vertical displacements (assembled tightly in Act 1, precision vertical separation in Act 2-3)
const dBot=pExp*54,dMid=pExp*4,dBear=pExp*34,dTop=pExp*72,dBolt=pExp*94
// 1. Bottom mounting flange with 4 bolt holes, machined recess & isometric compass protractor arc
const yBot=308+dBot
isoEll(cx,yBot+26,198,198*isoRatio,'rgba(130,218,255,.32)',1.2,null,[6,6])
for(let i=0;i<24;i++){
 const a=i*pi/12+time*.22
 line(cx+cos(a)*190,yBot+26+sin(a)*190*isoRatio,cx+cos(a)*204,yBot+26+sin(a)*204*isoRatio,'rgba(150,224,255,.5)',1.1)
}
isoCyl(cx,yBot,168,26,'rgba(44,102,194,.36)','#eef6ff',Math.max(.65,pDraft))
isoEll(cx,yBot,102,102*isoRatio,'rgba(195,228,255,.72)',1.5)
isoEll(cx,yBot,52,52*isoRatio,'rgba(128,224,255,.7)',1.3,null,[5,4])
for(let i=0;i<4;i++){
 const a=i*pi/2+pi/4
 isoEll(cx+cos(a)*136,yBot+sin(a)*136*isoRatio,12,12*isoRatio,'#8ce0ff',1.5)
}
// Vertical exploded assembly guide rails (appear during Act 2 explosion)
if(pExp>.05){
 c.save();c.globalAlpha=pExp*.65;c.setLineDash([4,5])
 for(const a of [pi/4,3*pi/4,5*pi/4,7*pi/4]){
  const bx=cx+cos(a)*136,byB=yBot+sin(a)*136*isoRatio,byT=194-dTop+sin(a)*136*isoRatio
  line(bx,byT,bx,byB,'rgba(148,220,255,.58)',1.1)
 }
 c.setLineDash([]);c.restore()
}
// 2. Internal Precision Planetary Turbine Rotor Core (continuous smooth rotation!)
const yCore=252+dMid,rot=time*.68
isoCyl(cx,yCore,118,32,'rgba(68,138,232,.40)','#9ce4ff',phase(.2,1.3))
for(let i=0;i<12;i++){
 const a=i*pi/6+rot
 line(cx+cos(a)*48,yCore+sin(a)*48*isoRatio,cx+cos(a)*108,yCore+sin(a)*108*isoRatio,'rgba(226,246,255,.82)',1.5)
}
isoEll(cx,yCore,48,48*isoRatio,'#ffffff',2)
isoEll(cx,yCore,22,22*isoRatio,'#7ce2ff',1.6,'rgba(124,226,255,.22)')
// 3. Precision Ball-Bearing Spacer Ring (emerges cleanly in Act 2 exploded view)
const yBear=224-dBear
isoCyl(cx,yBear,84,12,'rgba(92,168,248,.34)','#bceaff',phase(.4,1.5))
for(let i=0;i<10;i++){
 const a=i*pi/5-rot*1.3
 dot(cx+cos(a)*68,yBear+sin(a)*68*isoRatio,3.2,'#dff6ff')
}
// 4. Upper Optical Shroud Cap + 4 Rising Hex Mounting Bolts
const yTop=194-dTop
isoCyl(cx,yTop,134,20,'rgba(46,112,206,.44)','#eef6ff',phase(.55,1.7))
isoEll(cx,yTop,76,76*isoRatio,'#7ce2ff',2)
for(let i=0;i<4;i++){
 const a=i*pi/2+pi/4
 const hx=cx+cos(a)*136,hy=yTop-12-dBolt*.28+sin(a)*136*isoRatio
 isoCyl(hx,hy,10,12,'rgba(140,224,255,.45)','#bceaff',phase(.8,1.9))
}
// Act 3 Live Cyan Diagnostic Scan Plane sweeping vertically through the assembly
if(pDiag>.05){
 const scanY=110+((time*72)%260)
 c.save();c.globalAlpha=pDiag*.45
 isoEll(cx,scanY,176,176*isoRatio,'#78ecff',1.8,'rgba(120,236,255,.08)',[8,4])
 c.restore()
}
// Precision engineering dimension callouts & leader lines (draw in smoothly Act 2 -> Act 3)
const dimP=phase(2.0,3.4)
if(dimP>.02){
 c.save();c.globalAlpha=dimP
 // Outer diameter leader (upper right)
 line(cx+134,yTop,cx+218,yTop-44,'#8ae4ff',1.6);line(cx+218,yTop-44,cx+382,yTop-44,'#8ae4ff',1.6)
 dot(cx+134,yTop,4,'#8ae4ff')
 c.textAlign='left';c.fillStyle='#ffffff';c.font='700 19px "Menlo"';c.fillText('Ø 360.0 mm',cx+224,yTop-52)
 c.fillStyle='#8ae4ff';c.font='600 11px "Menlo"';c.fillText('OPTICAL SHROUD · ISO-A',cx+224,yTop-28)
 // Exploded vertical stack height bracket (left)
 const bx=226
 line(bx,yTop,bx,yBot,'#eef6ff',1.5)
 line(bx-10,yTop,bx+12,yTop,'#eef6ff',1.5);line(bx-10,yBot,bx+12,yBot,'#eef6ff',1.5)
 c.fillStyle='#ffffff';c.font='700 15px "Menlo"';c.fillText('H '+(86+Math.round(pExp*62.5)),bx-72,(yTop+yBot)*.5+5)
 // Core rotor callout (right mid)
 line(cx+118,yCore,cx+208,yCore,'#eef6ff',1.5);dot(cx+118,yCore,4,'#ffffff')
 c.fillStyle='#eef6ff';c.font='700 14px "Menlo"';c.fillText('ROTOR CORE · 12T',cx+218,yCore+5)
 // Live angular sweep readout
 const deg=Math.round((rot*180/pi)%360)
 c.fillStyle='#7ce2ff';c.font='600 12px "Menlo"';c.fillText('ANG '+String(deg).padStart(3,'0')+'°',cx+218,yCore+24)
 c.restore()
}
c.restore()
// Bottom-left Orthographic Cross-Section Auxiliary View Inset (syncs live with exploded heights!)
const secP=phase(2.8,4.0)
if(secP>.02){
 c.save();c.globalAlpha=secP
 box(46,374,176,124,'rgba(10,28,66,.86)')
 frameBox(46,374,176,124,'rgba(196,228,255,.72)',1.4)
 c.textAlign='left';c.fillStyle='#8ae4ff';c.font='700 10px "Menlo"';c.fillText('SEC A-A · LIVE',56,392)
 // Synced miniature cross-section bars
 const sy0=466,gap=pExp*16
 frameBox(72,sy0,124,14,'#eef6ff',1.5)
 frameBox(88,440-gap*.3,92,16,'#8ce0ff',1.5)
 frameBox(80,414-gap*.9,108,12,'#eef6ff',1.5)
 line(134,398,134,486,'rgba(128,224,255,.5)',1)
 c.restore()
}
// Authentic Engineering Title Block (bottom-right, diegetic assembly spec only)
box(666,414,252,92,'rgba(10,28,68,.88)')
frameBox(666,414,252,92,'rgba(226,242,255,.78)',1.6)
line(666,448,918,448,'rgba(175,216,255,.45)',1.2)
line(792,448,792,506,'rgba(175,216,255,.45)',1.2)
c.textAlign='left';c.fillStyle='#ffffff';c.font='800 14px "PingFang SC"'
c.fillText('@{t1} · @{t2}',680,437)
c.fillStyle='#9ad8ff';c.font='600 11px "Menlo"'
c.fillText('SCALE  1:10',680,470);c.fillText('PROJ   ISO-30',680,492)
c.fillText('REV    04',806,470);c.fillText('TOL   ±0.02',806,492)
c.textAlign='center'
```
