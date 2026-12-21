# Cutroom drawings · series-z-2

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### Z9 · Blue and white porcelain

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z9 Blue & White Porcelain — Rotating Underglaze Cobalt Meiping Vase with Live Brushwork & Glaze Sheen
const cobDeep='#102c6e',cobMid='#1c4aa0',cobWash='#4474c8',cobPale='rgba(28,74,160,0.18)',glzHi='#fcfdf9'
const pDraw=phase(0.1,2.0),pGlaze=phase(3.6,5.35),pSeal=phase(4.05,5.1)
const camPull=phase(1.75,3.55),camZ=1.20-0.20*camPull+0.03*phase(4.0,5.6)
const camX=490-10*camPull,camY=246+24*camPull
// Tuned rotation so the largest hero cobalt lotus faces center-front cleanly around t=4.6s
const rot=time*0.56+phase(1.8,4.0)*0.72-2.95

const bgG=c.createRadialGradient(480,230,40,480,280,580)
bgG.addColorStop(0,'#f7f8f3');bgG.addColorStop(0.58,'#eaeee9');bgG.addColorStop(1,'#d4dde0')
bg(bgG)
noise(1400,'rgba(24,52,110,0.035)')

const drawBgCloud=(cx,cy,sc,alp)=>{
 local(cx,cy,0,()=>{
  c.scale(sc,sc);c.globalAlpha=alp
  path('M-76 6Q-52 -24 -16 -8Q14 -32 48 -10Q78 -20 96 4Q72 18 40 10Q12 24 -22 12Q-52 22 -76 6Z',cobWash)
  path('M-64 4Q-42 -16 -14 -4Q12 -22 42 -6Q68 -14 84 4',cobDeep,2.2)
  ring(-24,-2,9,cobDeep,1.5);ring(30,-2,7,cobDeep,1.4)
  c.globalAlpha=1
 })
}
drawBgCloud(158+sin(time*0.65)*16,138+cos(time*0.5)*6,1.08,0.11+0.12*pGlaze)
drawBgCloud(808-sin(time*0.55+1)*18,162+sin(time*0.45)*7,1.16,0.10+0.12*pGlaze)
drawBgCloud(176-sin(time*0.5+2)*14,398,0.92,0.09+0.10*pGlaze)
drawBgCloud(796+sin(time*0.6+1.5)*15,374,0.98,0.09+0.10*pGlaze)

c.save();c.translate(480,270);c.scale(camZ,camZ);c.translate(-camX,-camY)

const tblG=c.createLinearGradient(0,444,0,560)
tblG.addColorStop(0,'rgba(176,188,200,0.22)');tblG.addColorStop(1,'rgba(148,164,182,0.38)')
box(-80,446,1120,140,tblG);line(-60,446,1020,446,'rgba(28,74,160,0.14)',1.2)

// Contact shadow & carved rosewood stand (@{t1})
c.save();c.fillStyle='rgba(18,40,84,0.15)';c.beginPath();c.ellipse(480,486,154,19,0,0,pi*2);c.fill()
c.fillStyle='rgba(18,40,84,0.20)';c.beginPath();c.ellipse(480,484,114,12,0,0,pi*2);c.fill();c.restore()

const woodG=c.createLinearGradient(368,448,592,486)
woodG.addColorStop(0,'#2b1714');woodG.addColorStop(0.35,'#4b261e');woodG.addColorStop(0.7,'#321814');woodG.addColorStop(1,'#1e0f0d')
path('M378 450H582L594 462H366Z',woodG);path('M386 462H574L568 476H392Z','#23110e')
path('M374 462Q366 480 384 484H416Q410 472 422 468H538Q550 472 544 484H576Q594 480 586 462Z',woodG)
line(382,456,578,456,'rgba(218,176,132,0.30)',1.2)

const vaseW=y=>{
 if(y<84)return 54+(y-64)*0.32
 if(y<122)return 60-(y-84)*0.18
 if(y<196)return 53+105*sin(((y-122)/74)*pi*0.52)
 if(y<346){const k=(y-196)/150;return 158-42*k*k}
 return 116-34*((y-346)/104)
}
const vaseD='M426 66Q480 56 534 66Q538 82 532 96Q526 112 538 126Q638 152 638 222Q638 302 598 372Q572 420 562 452Q480 462 398 452Q388 420 362 372Q322 302 322 222Q322 152 422 126Q434 112 428 96Q422 82 426 66Z'

const glazeG=c.createLinearGradient(322,0,638,0)
glazeG.addColorStop(0,'#c6d3e1');glazeG.addColorStop(0.16,'#eaf0f4');glazeG.addColorStop(0.36,'#ffffff')
glazeG.addColorStop(0.64,'#eef3f6');glazeG.addColorStop(0.86,'#cdd8e5');glazeG.addColorStop(1,'#aebfd4')
path(vaseD,glazeG)

c.save();c.beginPath();c.ellipse(480,67,52,8.5,0,0,pi*2);c.fillStyle='#dbe4ec';c.fill()
c.beginPath();c.ellipse(480,68,42,5.5,0,0,pi*2);c.fillStyle='#9eb2c9';c.fill();c.restore()

const cylPt=(th,y)=>{
 const a=((th%(pi*2))+pi*3)%(pi*2)-pi,w=vaseW(y),vis=cos(a)
 return {x:480+sin(a)*w,y:y+cos(a)*6.5-4,vis,scaleX:Math.max(0.08,vis)}
}

c.save();c.clip(new Path2D(vaseD))

const drawCobaltLotus=(th0,y0,rad,grow)=>{
 if(grow<=0.02)return
 const pt=cylPt(th0+rot,y0)
 if(pt.vis<0.05)return
 c.save();c.translate(pt.x,pt.y);c.scale(pt.scaleX*grow,grow);c.globalAlpha=clamp((pt.vis-0.05)/0.42)
 shade(0,0,rad*1.16,'#2456b83c')
 for(let i=0;i<8;i++){
  local(0,0,i*pi/4+0.15,()=>{
   path('M0 -6Q-13 -'+(rad*0.58)+' 0 -'+rad+'Q13 -'+(rad*0.58)+' 0 -6Z',i%2?cobMid:cobDeep)
   path('M0 -8Q-7.5 -'+(rad*0.52)+' 0 -'+(rad*0.86)+'Q7.5 -'+(rad*0.52)+' 0 -8Z','#f5f8fb')
   path('M0 -10Q-4.5 -'+(rad*0.44)+' 0 -'+(rad*0.72)+'Q4.5 -'+(rad*0.44)+' 0 -10Z',cobDeep)
  })
 }
 dot(0,0,rad*0.32,cobDeep);ring(0,0,rad*0.35,'#f7fafc',1.8)
 for(let k=0;k<6;k++)dot(cos(k*pi/3)*rad*0.16,sin(k*pi/3)*rad*0.16,2.2,'#f7fafc')
 dot(0,0,2.3,'#f7fafc')
 for(let k=0;k<5;k++)dot(cos(k*1.9)*rad*0.64,sin(k*1.9)*rad*0.64,1.8,'#081430')
 c.restore()
}

const drawCylBand=(y,lw,col,prog=1)=>{
 c.beginPath()
 for(let i=0;i<=48;i++){
  const f=i/48;if(f>prog)break
  const pt=cylPt(-pi*0.5+f*pi,y);i?c.lineTo(pt.x,pt.y):c.moveTo(pt.x,pt.y)
 }
 c.strokeStyle=col;c.lineWidth=lw;c.stroke()
}

// Neck key-fret collar (@{t2}) & shoulder Ruyi lappets (@{t3})
const neckP=phase(0.12,1.2),ruyiP=phase(0.5,1.8)
drawCylBand(86,3.4,cobDeep,neckP);drawCylBand(93,1.6,cobMid,neckP)
drawCylBand(116,1.6,cobMid,neckP);drawCylBand(122,3.2,cobDeep,neckP)
for(let k=0;k<18;k++){
 const pt=cylPt(k*(pi*2/18)+rot,104)
 if(pt.vis>0.12&&neckP>k/18*0.55){
  c.save();c.translate(pt.x,pt.y);c.scale(pt.scaleX,1);c.globalAlpha=clamp(pt.vis*1.4)
  path('M-6 -6H6V6H-4V-2H2V2H-1',cobDeep,1.9);c.restore()
 }
}
for(let k=0;k<10;k++){
 const pt=cylPt(k*(pi*2/10)+rot,136)
 if(pt.vis>0.05&&ruyiP>0.05){
  c.save();c.translate(pt.x,pt.y);c.scale(pt.scaleX*ruyiP,ruyiP);c.globalAlpha=clamp(pt.vis*1.35)
  path('M-28 -10Q-22 24 0 34Q22 24 28 -10Z',cobPale)
  path('M-28 -10Q-22 24 0 34Q22 24 28 -10',cobDeep,2.5)
  path('M-18 -6Q-12 16 0 24Q12 16 18 -6',cobMid,1.5)
  path('M-9 2Q0 12 9 2Q0 -4 -9 2Z',cobDeep);dot(0,15,3.4,cobMid)
  c.restore()
 }
}

// Intertwining cobalt lotus scrollwork (@{t4}) wrapping 360°
const vineP=phase(0.85,3.15)
if(vineP>0.01){
 for(let pass=0;pass<2;pass++){
  c.beginPath();let on=false
  for(let i=0;i<=96;i++){
   const f=i/96;if(f>vineP)break
   const th=-pi*0.65+f*pi*2.2+rot,pt=cylPt(th,256+sin(th*3+pass*pi)*48+(pass?22:-14))
   if(pt.vis>0.04){if(!on){c.moveTo(pt.x,pt.y);on=true}else c.lineTo(pt.x,pt.y)}else on=false
  }
  c.strokeStyle=pass?cobWash:cobDeep;c.lineWidth=pass?2.3:3.8;c.lineCap='round';c.stroke()
 }
 for(let k=0;k<16;k++){
  const th=k*(pi*2/16)+rot,pt=cylPt(th,256+sin(th*3)*46)
  if(pt.vis>0.12&&vineP>0.18){
   const d=k%2?1:-1
   c.save();c.translate(pt.x,pt.y);c.scale(pt.scaleX,1);c.globalAlpha=clamp(pt.vis*1.25)*clamp((vineP-0.12)*1.6)
   path('M0 0Q'+(15*d)+' -23 '+(34*d)+' -14Q'+(18*d)+' 4 0 0Z',cobMid)
   path('M0 0Q'+(-12*d)+' 18 '+(-26*d)+' 10',cobDeep,1.9);c.restore()
  }
 }
}

// 6 Cobalt Lotuses (large hero blossom centered on belly at t=4.6s)
;[[0.0,256,50,1.15],[1.05,292,35,1.55],[2.1,246,42,1.9],[3.14,286,40,2.2],[4.2,248,38,2.45],[5.24,290,34,2.7]].forEach(([th,ly,lr,t0])=>{
 drawCobaltLotus(th,ly,lr,phase(t0,t0+1.1))
})

const footP=phase(2.25,3.75)
drawCylBand(356,2.4,cobDeep,footP);drawCylBand(362,1.2,cobMid,footP)
for(let k=0;k<12;k++){
 const pt=cylPt(k*(pi*2/12)+rot,410)
 if(pt.vis>0.06&&footP>0.05){
  c.save();c.translate(pt.x,pt.y);c.scale(pt.scaleX,footP);c.globalAlpha=clamp(pt.vis*1.3)
  path('M-18 42V2Q0 -28 18 2V42Z',cobPale);path('M-18 42V2Q0 -28 18 2V42',cobDeep,2.3)
  path('M-10 38V6Q0 -14 10 6V38',cobMid,1.4);dot(0,12,3.4,cobDeep);c.restore()
 }
}
drawCylBand(442,3.5,cobDeep,footP)

// Cylindrical depth rim shading & kiln-glaze vitrification sheen
const edgeSh=c.createLinearGradient(322,0,638,0)
edgeSh.addColorStop(0,'rgba(14,36,86,0.30)');edgeSh.addColorStop(0.18,'rgba(14,36,86,0.02)')
edgeSh.addColorStop(0.82,'rgba(14,36,86,0.02)');edgeSh.addColorStop(1,'rgba(10,28,68,0.36)')
box(316,58,330,404,edgeSh)

const specX=384+sin(time*0.45)*8,specG=c.createLinearGradient(specX-22,0,specX+28,0)
specG.addColorStop(0,'rgba(255,255,255,0)');specG.addColorStop(0.45,'rgba(255,255,255,'+(0.38+0.44*pGlaze)+')')
specG.addColorStop(0.75,'rgba(255,255,255,0.16)');specG.addColorStop(1,'rgba(255,255,255,0)')
path('M'+(specX+22)+' 74Q'+(specX-28)+' 198 '+(specX+8)+' 444H'+(specX+44)+'Q'+(specX+8)+' 198 '+(specX+52)+' 74Z',specG)

if(pGlaze>0&&pGlaze<0.98){
 const sy=56+pGlaze*430,swG=c.createLinearGradient(0,sy-52,0,sy+32)
 swG.addColorStop(0,'rgba(255,255,255,0)');swG.addColorStop(0.55,'rgba(255,255,255,0.72)');swG.addColorStop(1,'rgba(122,182,255,0)')
 box(316,sy-52,330,84,swG)
}
c.restore()

path(vaseD,cobDeep,3.2);path('M430 68Q480 60 530 68',glzHi,2.2)

// Live Underglaze Cobalt Brush anchored directly onto the curved neck & belly surface during Beats 1–2
const bIn=phase(0.08,0.45),bOut=phase(3.2,3.9),bVis=bIn*(1-bOut)
if(bVis>0.01){
 const by=104+phase(0.65,2.75)*168+cos(time*4.1)*14-bOut*90
 const bx=480+sin(time*3.1)*(vaseW(by)*0.68)+(1-bIn)*140+bOut*180
 local(bx,by,-0.48+sin(time*3.4)*0.08,()=>{
  c.globalAlpha=bVis
  path('M0 0Q12 -14 28 -10Q32 4 22 14Q10 10 0 0Z',cobDeep)
  path('M10 -4Q20 -10 30 -7Q30 2 22 9Z',cobWash)
  box(26,-8,14,16,'#d7c8a6',2)
  const bmG=c.createLinearGradient(40,-7,220,7)
  bmG.addColorStop(0,'#c9a66b');bmG.addColorStop(0.5,'#e2c68f');bmG.addColorStop(1,'#9e7b44')
  box(40,-6.5,195,13,bmG,4)
  for(const nx of [98,164])line(nx,-6.5,nx,6.5,'#75572c',2.2)
  dot(-2,0,3.8,cobMid);c.globalAlpha=1
 })
}
c.restore()

// Left vertical porcelain verse & right double-ring cobalt kiln mark
const verseP=phase(3.5,4.6)
if(verseP>0.01){
 const col1='@{t5}',col2='@{t6}'
 for(let i=0;i<7;i++){
  const f1=clamp((verseP-i*0.07)*2.2),f2=clamp((verseP-0.25-i*0.07)*2.2)
  c.globalAlpha=f1*0.88;text(col1[i],116,132+i*34+(1-f1)*8,22,cobDeep,'Songti SC',700)
  c.globalAlpha=f2*0.64;text(col2[i],76,162+i*30+(1-f2)*8,17,cobMid,'Songti SC',600)
 }
 c.globalAlpha=1
}
if(pSeal>0.01){
 local(822,422,0,()=>{
  const sc=1.18-0.18*pSeal;c.scale(sc,sc);c.globalAlpha=pSeal
  dot(0,0,48,'#f7f9f7');ring(0,0,46,cobDeep,2.8);ring(0,0,39,cobMid,1.4)
  text('@{t7}',13,-8,17,cobDeep,'Songti SC',800);text('@{t8}',13,18,17,cobDeep,'Songti SC',800)
  text('@{t9}',-13,-8,17,cobDeep,'Songti SC',800);text('@{t10}',-13,18,17,cobDeep,'Songti SC',800)
  c.globalAlpha=1
 })
}
```

### Z10 · Woodblock print

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z10 Traditional Polychrome Woodblock Print — Live Chisel Carving, Multi-Block Registration & Surging Carved Waves
const pap='#efe0be',inkDk='#161c24',verm='#c72c22',ochre='#d49138',indg='#223b52'
const pCarve=phase(0.08,1.95),pStamp=phase(1.85,3.55),pCart=phase(3.85,4.95)
const camPan=phase(1.9,4.2),camZoom=1.12-0.12*phase(2.2,4.6)

bg(pap)
for(let y=0;y<540;y+=4){
 const a=0.03+rand(y*13)*0.045
 box(0,y,960,1.6+rand(y*7)*1.4,'rgba(116,84,42,'+a.toFixed(3)+')')
}
noise(2400,'rgba(64,44,20,0.065)')

c.save();c.translate(480,270);c.scale(camZoom,camZoom);c.translate(-(492-12*camPan),-(258+12*camPan))

// Authentic polychrome block offset registration (@{t1})
const regDx=(1-pStamp)*6+1.8,regDy=(1-pStamp)*4+1.6
frameBox(34+regDx,24+regDy,892,492,'rgba(199,44,34,0.42)',2.6)
frameBox(34,24,892,492,inkDk,4.2)
for(const [cx,cy,sx,sy] of [[34,24,1,1],[926,24,-1,1],[34,516,1,-1],[926,516,-1,-1]]){
 line(cx+sx*10,cy+sy*10,cx+sx*26,cy+sy*10,inkDk,2.2)
 line(cx+sx*10,cy+sy*10,cx+sx*10,cy+sy*26,inkDk,2.2)
}

c.save();c.beginPath();c.rect(36,26,888,488);c.clip()

const skyG=c.createLinearGradient(0,26,0,340)
skyG.addColorStop(0,'#e8c486');skyG.addColorStop(0.55,'#f1dca9');skyG.addColorStop(1,'#e2b26a')
box(36,26,888,340,skyG)
for(let y=34;y<330;y+=7){
 line(40,y,920,y+rand(y*5)*2,'rgba(239,224,190,'+(0.35+rand(y)*0.35).toFixed(2)+')',1.5)
 if(y%14===0)line(60+sin(y*0.18)*18,y+3,260+rand(y)*580,y+3,'rgba(212,145,56,0.22)',1.2)
}

// 1. Carved Vermilion Rising Sun (@{t2})
const sunX=642,sunY=166,sunR=98,sunP=phase(0.12,1.65)
if(sunP>0.01){
 local(sunX,sunY,time*0.06,()=>{
  for(let i=0;i<24;i++){
   const a=i*pi/12,l1=sunR+14,l2=sunR+36+(i%2?26:12)*sunP
   line(cos(a)*l1,sin(a)*l1,cos(a)*l2,sin(a)*l2,'rgba(199,44,34,'+(0.32*sunP).toFixed(2)+')',i%2?3:1.8)
  }
 })
 c.save();c.beginPath();c.arc(sunX,sunY,sunR*sunP,0,pi*2);c.clip()
 dot(sunX,sunY,sunR,verm)
 for(let y=sunY-sunR;y<=sunY+sunR;y+=8){
  const gLen=clamp((pCarve*1.35)-(y-(sunY-sunR))/(sunR*2.2))
  if(gLen>0)line(sunX-sunR-6,y,sunX-sunR+(sunR*2+12)*gLen,y+rand(y*11)*2.5,pap,1.9)
 }
 c.restore()
 ring(sunX,sunY,sunR*sunP,'rgba(156,28,22,0.52)',2.4)
}

// 2. Ochre & Indigo Midground Woodblock Mountain Ranges
c.beginPath();c.moveTo(36,410)
;[[36,308],[146,248],[242,276],[368,202],[476,258],[584,218],[706,274],[818,214],[924,256],[924,410]].forEach(([x,y])=>c.lineTo(x,y+(1-pStamp)*18))
c.closePath();c.fillStyle=ochre;c.fill()
c.beginPath();c.moveTo(36,410)
;[[36,332],[124,274],[234,306],[344,234],[466,288],[596,240],[728,298],[842,248],[924,284],[924,410]].forEach(([x,y])=>c.lineTo(x,y+(1-pStamp)*14))
c.closePath();c.fillStyle=indg;c.fill()

// 3. Bold Obsidian Key-Block Jagged Crags with Crisp White Chisel-Gouge Hatching
const keyY=(1-pStamp)*26
const cragPoly=[[36,410],[36,326],[112,262],[184,296],[288,216],[394,284],[498,212],[612,292],[742,244],[838,288],[924,252],[924,410]]
c.save();c.beginPath()
cragPoly.forEach(([x,y],i)=>i?c.lineTo(x,y+keyY):c.moveTo(x,y+keyY))
c.closePath();c.fillStyle=inkDk;c.fill();c.clip()
const hP=phase(1.9,3.5)
for(let x=44;x<920;x+=11){
 const prog=clamp((hP*1.25)-(x-44)/1050)
 if(prog<=0)continue
 const yTop=224+sin(x*0.025)*34+rand(x*3)*42,len=(46+rand(x*9)*74)*prog
 const dx=(x%22<11?-1:1)*(16+rand(x*5)*14)*prog
 line(x,yTop,x+dx,yTop+len,pap,1.5+rand(x)*1.2)
}
c.restore()

// Left Foreground Gnarled Cliffside Pine Silhouette (@{t3})
const pineP=phase(2.1,3.55)
if(pineP>0.01){
 local(36,330,0,()=>{
  c.scale(1,pineP)
  path('M-6 58Q42 18 54 -36Q64 -84 128 -116Q166 -134 218 -118',inkDk,12)
  path('M48 -24Q94 -54 152 -46',inkDk,7);path('M76 -76Q118 -108 176 -92',inkDk,6)
  for(const [px,py,pr] of [[126,-116,32],[188,-122,36],[226,-112,26],[152,-52,30],[92,-64,24]]){
   for(let k=-6;k<=6;k++){
    const a=-pi/2+k*0.21
    line(px,py,px+cos(a)*pr,py+sin(a)*pr,inkDk,2.6)
    if(k%2===0)line(px+cos(a)*4,py+sin(a)*4,px+cos(a)*(pr*0.72),py+sin(a)*(pr*0.72),pap,1.1)
   }
  }
 })
}

// 4. Surging Multi-Tier Woodblock Ocean Waves & Hero Junk Skiff
box(36,366,888,150,inkDk)

const boatP=phase(2.4,3.9)
if(boatP>0.01){
 const bx=246+boatP*148+sin(time*1.4)*14,by=382+sin(time*2.6)*8
 local(bx,by,sin(time*2.6+0.6)*0.09,()=>{
  c.scale(1.12*boatP,1.12*boatP)
  path('M-56 -2Q0 16 62 -4L46 14H-42Z',inkDk);path('M-46 2Q0 12 52 1',pap,1.8)
  line(-4,-98,-4,4,inkDk,3.6)
  path('M-2 -92Q44 -72 52 -16L-2 -14Z',pap);path('M-2 -92Q44 -72 52 -16L-2 -14Z',inkDk,2.4)
  for(let r=1;r<=4;r++)line(-2,-92+r*18,46-r*2,-86+r*18,inkDk,1.6)
  dot(-26,-16,5.5,inkDk);path('M-38 -20L-26 -28L-14 -20Z',verm)
 })
}

for(let row=0;row<6;row++){
 const wy=380+row*22,drift=(time*36*(row%2?1:-0.85)+row*29)%72
 for(let x=-36;x<960;x+=68){
  const ox=x+drift,amp=13+row*1.4,wL=sin(time*2.8+ox*0.02+row)*4.5
  path('M'+ox+' '+(wy+14)+'Q'+(ox+24)+' '+(wy-amp+wL)+' '+(ox+56)+' '+(wy+2)+'Q'+(ox+42)+' '+(wy-4+wL)+' '+(ox+34)+' '+(wy+14)+'Z',row%2?indg:inkDk)
  path('M'+(ox+2)+' '+(wy+8)+'Q'+(ox+26)+' '+(wy-amp+wL)+' '+(ox+58)+' '+(wy+1),row%2?pap:ochre,2.5)
  path('M'+(ox+10)+' '+(wy+14)+'Q'+(ox+30)+' '+(wy-amp*0.45+wL)+' '+(ox+52)+' '+(wy+7),pap,1.3)
  if((row+Math.floor(x/68))%2===0)dot(ox+54,wy-amp*0.3+wL,2.2,pap)
 }
}

// 5. Flock of 9 Woodcut Birds Gliding Across the Sun
for(let i=0;i<9;i++){
 const bx=110+((u*340+i*62)%840),by=98+sin(i*1.9+time*1.2)*26+(i%3)*18
 local(bx,by,0,()=>{
  const s=0.68+rand(i)*0.32;c.scale(s,s*(0.45+0.55*cos(time*7.2+i*1.1)))
  path('M-24 -8Q-10 -14 0 2Q10 -14 24 -8Q10 -4 0 8Q-10 -4 -24 -8Z',inkDk)
 })
}

// Live Woodblock Carving Gouge & Flying Wood Curls in Beat 1
const gVis=phase(0.05,0.35)*(1-phase(1.75,2.25))
if(gVis>0.01){
 const gx=544+pCarve*185+sin(time*14)*6,gy=104+pCarve*136
 for(let k=0;k<7;k++){
  const cf=(time*2.4+k*0.23)%1
  local(gx-14-cf*(45+k*12),gy-cf*36+cf*cf*52,cf*5+k,()=>{
   c.globalAlpha=(1-cf)*gVis;path('M-8 0Q0 -8 8 0Q2 5 -4 2',ochre,2.2)
  })
 }
 local(gx,gy,-0.46+sin(time*16)*0.04,()=>{
  c.globalAlpha=gVis
  path('M0 0L46 -7V7Z','#cfd8e2');path('M0 0L46 -7V7Z',inkDk,1.6);line(6,0,44,0,'#69798c',1.4)
  box(46,-8,14,16,'#cfa04a',2);frameBox(46,-8,14,16,inkDk,1.4)
  path('M60 -9Q114 -16 156 -11Q166 0 156 11Q114 16 60 9Z','#6e3a20')
  path('M60 -9Q114 -16 156 -11Q166 0 156 11Q114 16 60 9Z',inkDk,2);c.globalAlpha=1
 })
}
c.restore()

// 6. Vertical Woodcut Cartouche & Carved Vermilion Seal
if(pCart>0.01){
 const cy=56+(1-pCart)*-14
 c.save();c.globalAlpha=pCart
 box(66,cy,52,202,pap,2);frameBox(66,cy,52,202,inkDk,3.4);frameBox(71,cy+5,42,192,verm,1.2)
 for(let i=0;i<4;i++)text('@{t4}'[i],92,cy+38+i*36,24,inkDk,'Songti SC',900)
 box(76,cy+164,32,26,verm,2);text('@{t5}',92,cy+183,15,pap,'Songti SC',800)
 c.restore()
}
c.restore()
```

### Z11 · Opera masks

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z11 Peking & Sichuan Opera Face-Changing Stage — Theatrical Spotlight, Water-Sleeve Sweeps & 3 Ornate Masks
const stageDk='#12090f',crim='#c91d24',gold='#f2be44',ivory='#fbf5e8',azur='#1c4f9c',jade='#298c84',inkB='#121118'
const pIntro=phase(0.05,1.15),sw1=phase(1.92,2.42),sw2=phase(3.62,4.12),pFan=phase(4.15,5.65)
const maskIdx=time<2.16?0:time<3.86?1:2
const snapRecoil=Math.exp(-Math.pow((time-2.16)*6,2))*0.14-Math.exp(-Math.pow((time-3.86)*6,2))*0.16

bg(stageDk)
const spotG=c.createRadialGradient(480,225,24,480,265,365)
spotG.addColorStop(0,'rgba(248,184,74,0.34)');spotG.addColorStop(0.55,'rgba(176,34,42,0.16)');spotG.addColorStop(1,'rgba(18,9,15,0)')
box(0,0,960,540,spotG)
c.save();c.globalAlpha=0.14+0.06*sin(time*2);path('M390 -20L150 560H810L570 -20Z','#ffd480');c.restore()
for(let x=0;x<960;x+=44){box(x,0,22,540,'rgba(44,14,26,0.36)');line(x,0,x,540,'rgba(242,190,68,0.06)',1)}

const auraR=164+sin(time*2.6)*8+(maskIdx===2?22:0)
local(480,286,time*0.18,()=>{
 ring(0,0,auraR,'rgba(242,190,68,0.28)',2.2);ring(0,0,auraR+16,'rgba(201,29,36,0.26)',1.4)
 for(let i=0;i<16;i++){const a=i*pi/8;line(cos(a)*(auraR-6),sin(a)*(auraR-6),cos(a)*(auraR+22),sin(a)*(auraR+22),'rgba(242,190,68,0.24)',1.5)}
})

// Beat 3 Grand Crimson-and-Gold Folding Stage Fan unfurling behind the performer
if(pFan>0.01){
 local(480,326,0,()=>{
  const spread=pFan*2.32,blades=13
  for(let i=0;i<blades;i++){
   local(0,0,(i/(blades-1)-0.5)*spread,()=>{
    path('M0 0L-26 -248Q0 -266 26 -248Z',i%2?crim:'#9e151c')
    path('M-22 -218Q0 -232 22 -218',gold,2.5);line(0,0,0,-242,gold,2.1)
   })
  }
  ring(0,0,256*pFan,gold,3,-pi/2-spread/2,-pi/2+spread/2)
 })
}

const camZ=0.92+0.09*pIntro+0.04*phase(2.0,3.8)-0.06*pFan
const poseTurn=sin(time*1.7)*0.045+snapRecoil+pFan*sin(time*2.6)*0.045
c.save();c.translate(480,296);c.scale(camZ,camZ);c.rotate(poseTurn)

// Twin Sweeping Pheasant Tail Feathers (@{t1})
for(const s of [-1,1]){
 const whip=sin(time*3.6+s)*18+snapRecoil*140
 c.save();c.strokeStyle=gold;c.lineWidth=4.2;c.lineCap='round'
 c.beginPath();c.moveTo(s*58,-154);c.bezierCurveTo(s*154,-244+whip,s*272,-218-whip*0.6,s*310+whip,-108+whip*0.4);c.stroke()
 c.strokeStyle=crim;c.lineWidth=2.2;c.setLineDash([5,9]);c.stroke();c.setLineDash([]);c.restore()
}

// Twin Braided Golden Silk Tassels (@{t2})
for(const s of [-1,1]){
 const sw=sin(time*3.4+s*0.8)*14+snapRecoil*120
 line(s*148,-100,s*168+sw,96,gold,3.6);dot(s*148,-100,11,gold);dot(s*148,-100,5,crim)
 box(s*168+sw-8,92,16,32,crim,4);line(s*168+sw-5,104,s*168+sw+5,104,gold,2.2)
 for(let k=-2;k<=2;k++)line(s*168+sw+k*2.6,124,s*168+sw+k*3.8+sw*0.18,154,gold,1.5)
}

// Ornate Headdress Crown (@{t3} & @{t4})
path('M-154 -94Q0 -212 154 -94L134 -64H-134Z',inkB)
path('M-148 -96Q0 -198 148 -96',gold,4.5);path('M-126 -88Q0 -170 126 -88',crim,3)
path('M-96 -74Q0 -138 96 -74L84 -62H-84Z',gold)
path('M-34 -128L0 -170L34 -128L0 -96Z',gold);path('M-16 -128L0 -150L16 -128L0 -112Z',crim);dot(0,-130,6.5,ivory)
for(let k=-3;k<=3;k++){
 const px=k*42,py=-120-cos(k*0.46)*28+sin(time*5+k)*2.5
 dot(px,py,14.5,k%2?gold:crim);ring(px,py,14.5,gold,1.8);dot(px,py,5,ivory)
}

// Embroidered Brocade Shoulders & Collar
path('M-172 224Q-136 144 -54 148H54Q136 144 172 224Z',maskIdx===1?azur:crim)
path('M-142 224Q-108 164 -48 166H48Q108 164 142 224Z',gold,3.2);path('M-64 148Q0 186 64 148',ivory,6)

// 3 Distinct Symmetrical Opera Face Masks
c.save();c.beginPath();c.ellipse(0,12,138,166,0,0,pi*2)
c.fillStyle=maskIdx===0?crim:maskIdx===1?azur:inkB;c.fill()
c.lineWidth=4.2;c.strokeStyle=gold;c.stroke();c.clip()

const fSh=c.createRadialGradient(-24,-24,20,0,16,184)
fSh.addColorStop(0,'rgba(255,255,255,0.14)');fSh.addColorStop(0.7,'rgba(0,0,0,0)');fSh.addColorStop(1,'rgba(0,0,0,0.34)')
box(-150,-160,300,340,fSh)

if(maskIdx===0){
 // Mask 1: Crimson Loyal Mask (@{t5})
 for(const m of [-1,1])local(0,0,0,()=>{
  c.scale(m,1)
  path('M8 -22Q22 -118 128 -86L106 -36Q46 -62 12 -14Z',ivory);path('M16 -28Q32 -98 114 -76L98 -44Q50 -62 20 -22Z',inkB)
  path('M24 -6Q66 -38 118 -20Q82 22 24 -6Z',inkB);path('M38 -6Q68 -22 98 -14Q76 6 38 -6Z',ivory)
  dot(68,-8,8.5,inkB);dot(71,-10,2.8,gold)
  path('M16 32Q70 18 114 56Q98 114 42 102Q66 68 16 50Z',inkB);path('M24 42Q66 32 96 58Q82 92 50 86',gold,2.8)
  path('M2 -24L18 42L6 54L0 44Z',ivory)
 })
 path('M0 -132Q20 -106 16 -84Q0 -66 -16 -84Q-20 -106 0 -132Z',gold)
 path('M0 -118Q10 -102 8 -88Q0 -76 -8 -88Q-10 -102 0 -118Z',crim)
 path('M-56 108Q0 74 56 108Q0 138 -56 108Z',inkB);path('M-28 106Q0 94 28 106Q0 118 -28 106Z',crim)
}else if(maskIdx===1){
 // Mask 2: Azurite Fierce Three-Tile Mask (@{t6})
 for(const m of [-1,1])local(0,0,0,()=>{
  c.scale(m,1)
  path('M6 -14Q24 -126 124 -94L112 -58L82 -70L68 -44L14 -10Z',ivory);path('M16 -24Q34 -104 106 -84L94 -64L68 -72L52 -46Z',jade)
  path('M22 -8Q64 -44 122 -24Q94 28 22 -8Z',inkB);path('M34 -8Q66 -26 104 -14Q80 12 34 -8Z',ivory)
  path('M22 -8Q32 -16 42 -8Q32 0 22 -8Z',crim);dot(68,-8,9,inkB);dot(70,-11,3,ivory)
  path('M14 26Q68 10 118 48Q104 118 36 106Q62 72 14 48Z',ivory)
  path('M24 38Q66 26 100 54Q88 98 46 92',inkB,5);path('M24 38Q66 26 100 54',crim,2.2)
 })
 dot(0,-102,22,ivory);dot(0,-102,14,crim);dot(0,-102,6,gold)
 path('M-62 110Q0 68 62 110Q0 144 -62 110Z',crim);path('M-46 110Q0 86 46 110Q0 128 -46 110Z',inkB);path('M-18 110H18',ivory,4)
}else{
 // Mask 3: Imperial Obsidian & Gold-Leaf Cross-Gate Mask (@{t7})
 for(const m of [-1,1])local(0,0,0,()=>{
  c.scale(m,1)
  path('M8 -16Q18 -124 126 -90L104 -32Q46 -60 12 -10Z',gold);path('M18 -26Q32 -100 108 -76L94 -46Q48 -62 22 -20Z',crim)
  path('M24 -6Q68 -40 120 -22Q84 26 24 -6Z',ivory);path('M32 -6Q68 -28 106 -16Q78 12 32 -6Z',inkB)
  dot(68,-8,9.5,gold);dot(68,-8,4.2,crim)
  path('M14 30Q72 14 118 54Q100 118 38 108Q64 72 14 50Z',gold)
  path('M24 42Q68 30 100 58Q84 96 48 90',inkB,5.5);path('M28 46Q66 36 94 60',crim,2.2)
 })
 box(-8,-68,16,138,gold,4);box(-3,-64,6,130,crim,2)
 path('M-22 -102A22 22 0 1 0 22 -102A16 16 0 1 1 -22 -102Z',ivory)
 path('M-60 110Q0 72 60 110Q0 142 -60 110Z',crim);path('M-40 110Q0 88 40 110Q0 126 -40 110Z',gold);path('M-22 110Q0 100 22 110',inkB,3.5)
}
c.restore();c.restore()

// Sweeping Embroidered Water-Sleeve physically snapping through the masks
const drawSleeve=(p,dir)=>{
 if(p<=0.01||p>=0.99)return
 local(dir>0?(-260+p*1480):(1220-p*1480),288+sin(p*pi)*-38,dir*(0.24-p*0.44),()=>{
  for(let k=1;k<=3;k++){
   c.globalAlpha=0.18/k
   path('M'+(dir*-60*k)+' -140Q'+(dir*40)+' 0 '+(dir*-90*k)+' 150L'+(dir*-260*k)+' 120Q'+(dir*-120*k)+' 0 '+(dir*-230*k)+' -120Z',ivory)
  }
  c.globalAlpha=0.96
  path('M'+(dir*110)+' -156Q'+(dir*190)+' 0 '+(dir*88)+' 168L'+(dir*-70)+' 144Q'+(dir*14)+' 0 '+(dir*-58)+' -134Z',ivory)
  path('M'+(dir*-54)+' -136Q'+(dir*18)+' 0 '+(dir*-68)+' 146L'+(dir*-210)+' 116Q'+(dir*-120)+' 0 '+(dir*-196)+' -108Z',crim)
  path('M'+(dir*-62)+' -124Q'+(dir*6)+' 0 '+(dir*-74)+' 134',gold,6)
  for(let i=0;i<14;i++)dot(dir*(95+rand(i*7)*90),(rand(i*13)-0.5)*280,2+rand(i*5)*4,i%2?gold:ivory)
  c.globalAlpha=1
 })
}
drawSleeve(sw1,1);drawSleeve(sw2,-1)

// Flanking Gilded Stage Pillars, Palace Lanterns, Top Valance & Floating Stage Dust
for(const [px,s] of [[32,1],[928,-1]]){
 box(px-22,0,44,540,'#2c0e14');line(px+s*22,0,px+s*22,540,gold,2.8);line(px+s*14,0,px+s*14,540,'rgba(242,190,68,0.35)',1.2)
 local(px+s*68,0,sin(time*2.2+s)*0.08,()=>{
  line(0,0,0,58,gold,2.2);shade(0,92,58,'#f8a23042')
  c.fillStyle=crim;c.beginPath();c.ellipse(0,92,24,32,0,0,pi*2);c.fill();c.strokeStyle=gold;c.lineWidth=2;c.stroke()
  line(0,60,0,124,gold,1.2);box(-12,56,24,7,gold,2);box(-12,122,24,7,gold,2);line(0,129,0,158,gold,2.2);dot(0,158,4,crim)
 })
}
path('M0 0H960V24Q840 46 720 24Q600 46 480 24Q360 46 240 24Q120 46 0 24Z','#4a1019')
path('M0 24Q120 46 240 24Q360 46 480 24Q600 46 720 24Q840 46 960 24',gold,2.8)
many(28,(i,a,b)=>dot((a*960+sin(time*0.9+i)*18)%960,(b*540-time*14+540)%540,1.2+rand(i*5)*2,'rgba(255,222,148,'+(0.18+0.25*sin(time*3+i)).toFixed(2)+')'))

const plP=phase(0.45,1.4)
if(plP>0.01){
 c.save();c.globalAlpha=plP
 const words=maskIdx===0?'@{t8}':maskIdx===1?'@{t9}':'@{t10}'
 for(let i=0;i<4;i++)text(words[i],98,214+i*42,24,gold,'Songti SC',800)
 box(84,376,28,28,crim,3);frameBox(84,376,28,28,gold,1.2);text('@{t11}',98,396,15,ivory,'Songti SC',800)
 c.restore()
}
```

### Z12 · Calligraphy

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z12 Chinese Calligraphy & Stone Stele Rubbing Transition — Variable-Pressure Flying-White Brushwork
const pap='#f2e6cd',inkDk='#151413',verm='#bf2720',redLine='rgba(191,39,32,0.28)'
const pCol=phase(3.25,4.15),pSeal=phase(3.65,4.3),pRub=phase(4.18,5.75)

const cb=(p0,p1,p2,p3,k)=>{
 const m=1-k,x=m*m*m*p0[0]+3*m*m*k*p1[0]+3*m*k*k*p2[0]+k*k*k*p3[0]
 const y=m*m*m*p0[1]+3*m*m*k*p1[1]+3*m*k*k*p2[1]+k*k*k*p3[1]
 const dx=3*m*m*(p1[0]-p0[0])+6*m*k*(p2[0]-p1[0])+3*k*k*(p3[0]-p2[0])
 const dy=3*m*m*(p1[1]-p0[1])+6*m*k*(p2[1]-p1[1])+3*k*k*(p3[1]-p2[1])
 return {x,y,ang:Math.atan2(dy,dx)}
}

const strokes=[
 {pts:[[344,154],[432,144],[524,132],[618,124]],t0:0.12,t1:1.08,w0:18,wm:12,w1:22,dry:0.45},
 {pts:[[302,256],[414,242],[538,232],[662,228]],t0:1.05,t1:2.02,w0:20,wm:14,w1:25,dry:0.55},
 {pts:[[478,140],[474,242],[418,358],[280,438]],t0:1.98,t1:3.04,w0:22,wm:16,w1:6,dry:0.78},
 {pts:[[468,246],[524,334],[596,404],[704,428]],t0:2.96,t1:3.88,w0:14,wm:22,w1:30,dry:0.86}
]

const drawCalligraphyChar=(inkCol,paperCol,isStone)=>{
 let activeTip=null
 strokes.forEach((st,si)=>{
  const q=phase(st.t0,st.t1)
  if(q<=0.005)return
  const [p0,p1,p2,p3]=st.pts,N=58,maxStep=Math.floor(N*q)
  for(let i=0;i<=maxStep;i++){
   const k=i/N,pt=cb(p0,p1,p2,p3,k)
   const pressStart=Math.exp(-k*18)*0.45
   const pressEnd=(si===3?Math.exp(-Math.pow((k-0.84)*8,2))*0.52:Math.exp(-Math.pow((k-0.96)*14,2))*0.28)
   const taper=si===2?(1-0.78*k*k):1
   const w=(st.w0*(1-k)+st.w1*k)*0.55+st.wm*0.55*taper+(pressStart+pressEnd)*14
   const dryAmt=clamp((k-0.38)*1.5)*st.dry
   c.save();c.translate(pt.x,pt.y);c.rotate(pt.ang)
   if(isStone){
    c.fillStyle='rgba(0,0,0,0.55)';c.beginPath();c.ellipse(2.2,2.4,w*0.56,w*0.92,0.35,0,pi*2);c.fill()
   }
   c.fillStyle=inkCol;c.beginPath();c.ellipse(0,0,w*0.55,w*0.88,0.35,0,pi*2);c.fill()
   if(dryAmt>0.12&&i%2===0){
    for(let f=-2;f<=2;f++){
     if(rand(si*97+i*13+f*7)<dryAmt*0.72){c.fillStyle=paperCol;c.fillRect(-w*0.42,f*(w*0.26),w*0.84,1.3+rand(i+f)*1.9)}
    }
   }
   c.restore()
  }
  if(q>0.82){
   const spP=clamp((q-0.82)/0.18),endP=cb(p0,p1,p2,p3,0.94)
   for(let d=0;d<5;d++){
    const a=endP.ang+(rand(si*31+d)-0.5)*1.2,dist=(16+rand(si*17+d*5)*38)*spP
    dot(endP.x+cos(a)*dist,endP.y+sin(a)*dist,1.2+rand(d*9+si)*2.6,inkCol)
   }
  }
  if(q>0.01&&q<0.995)activeTip=cb(p0,p1,p2,p3,q)
 })
 return activeTip
}

const drawScrollScene=(isStone)=>{
 bg(isStone?'#1c1d20':pap)
 if(isStone){
  noise(3600,'rgba(240,236,225,0.065)')
  for(let k=0;k<18;k++){
   const sx=rand(k*19)*960,sy=rand(k*29)*540
   path('M'+sx+' '+sy+'Q'+(sx+42)+' '+(sy+28)+' '+(sx+86)+' '+(sy+12),'rgba(255,252,242,0.075)',1.2)
  }
  frameBox(48,30,864,480,'rgba(242,236,222,0.28)',1.8)
  for(const rx of [162,796])line(rx,30,rx,510,'rgba(242,236,222,0.18)',1.1)
 }else{
  shade(240,160,320,'#dac29238');shade(740,390,340,'#ceb48433')
  noise(2800,'rgba(92,70,38,0.07)')
  frameBox(48,30,864,480,redLine,2);frameBox(54,36,852,468,'rgba(191,39,32,0.14)',1)
  for(const rx of [162,796])line(rx,30,rx,510,'rgba(191,39,32,0.20)',1.1)
  c.save();c.setLineDash([5,5])
  frameBox(278,70,404,400,'rgba(191,39,32,0.18)',1.2)
  line(278,270,682,270,'rgba(191,39,32,0.14)',1);line(480,70,480,470,'rgba(191,39,32,0.14)',1)
  line(278,70,682,470,'rgba(191,39,32,0.10)',1);line(682,70,278,470,'rgba(191,39,32,0.10)',1)
  c.restore()
  // Brass paperweight & Duanxi inkstone
  c.save();c.shadowColor='rgba(40,28,14,0.22)';c.shadowBlur=12;c.shadowOffsetY=5
  const brG=c.createLinearGradient(824,52,854,230)
  brG.addColorStop(0,'#c6a156');brG.addColorStop(0.45,'#ebd08c');brG.addColorStop(1,'#8f6c2e')
  box(828,58,24,168,brG,4);c.restore();line(834,68,834,216,'rgba(255,248,224,0.45)',1.5)
  c.save();c.fillStyle='#24262b';c.beginPath();c.ellipse(106,456,36,24,-0.18,0,pi*2);c.fill()
  c.fillStyle='#0d0e10';c.beginPath();c.ellipse(108,456,26,15,-0.18,0,pi*2);c.fill()
  c.strokeStyle='rgba(255,255,255,0.24)';c.lineWidth=1.5;c.beginPath();c.arc(104,452,14,-2.4,-1.2);c.stroke();c.restore()
 }

 const tip=drawCalligraphyChar(isStone?'#ece5d4':inkDk,isStone?'#1c1d20':pap,isStone)

 if(pCol>0.01){
  c.save();c.globalAlpha=pCol
  for(let i=0;i<4;i++)text('@{t1}'[i],106,120+i*40,25,isStone?'#dfd7c4':'#25211d','Songti SC',700)
  for(let i=0;i<4;i++)text('@{t2}'[i],106,302+i*25,15,isStone?'#a89f8d':'#615547','Songti SC',600)
  c.restore()
 }
 if(pSeal>0.01){
  local(844,398,0,()=>{
   const sc=1.34-0.34*pSeal;c.scale(sc,sc);c.globalAlpha=pSeal
   box(-26,-36,52,72,verm,3);frameBox(-22,-32,44,64,'rgba(242,230,205,0.78)',1.4)
   text('@{t3}',0,-5,23,'#f5ebd4','Songti SC',800);text('@{t4}',0,23,23,'#f5ebd4','Songti SC',800)
   if(pSeal<0.95)ring(0,0,34+pSeal*18,'rgba(191,39,32,'+(0.35*(1-pSeal)).toFixed(2)+')',2)
   c.globalAlpha=1
  })
 }
 return tip
}

const camZ=1.14-0.14*phase(2.1,3.95)
c.save();c.translate(480,270);c.scale(camZ,camZ);c.translate(-480,-270)

const liveTip=drawScrollScene(false)

// Diagonal Carved Stone Stele Rubbing Sweep (cleanly frames the right seal column at 4.6s, full stele by 5.6s)
if(pRub>0.01){
 const sweepX=1048-pRub*930
 c.save();c.beginPath();c.moveTo(sweepX,0);c.lineTo(1060,0);c.lineTo(1060,540);c.lineTo(sweepX-120,540);c.closePath();c.clip()
 drawScrollScene(true);c.restore()
 line(sweepX,0,sweepX-120,540,'rgba(242,230,205,0.72)',3.2)
 line(sweepX+4,0,sweepX-116,540,'rgba(191,39,32,0.55)',1.6)
}

// Live Moving Bamboo-and-Wolf-Hair Calligraphy Brush
const brushFade=1-phase(3.78,4.28)
if(liveTip&&brushFade>0.01){
 local(liveTip.x,liveTip.y,-0.58+sin(time*5)*0.05,()=>{
  c.globalAlpha=brushFade
  path('M0 0Q14 -18 36 -13Q40 4 28 16Q12 12 0 0Z',inkDk)
  path('M18 -8Q32 -11 40 -4Q34 8 24 10Z','#3a342e')
  box(34,-10,16,20,'#e3d2b0',2);box(50,-8.5,240,17,'#7d532c',5)
  box(50,-8.5,240,5,'rgba(246,226,184,0.32)',2)
  for(const nx of [122,202])line(nx,-8.5,nx,8.5,'#472b13',2.8);c.globalAlpha=1
 })
}
c.restore()
```

### Z13 · Ink comics

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z13 Wuxia Ink-Brush Comic — Monochrome Ink-Slash Swordplay, Crimson Scarf Trail, Flying Bamboo & Explosive Strike
const pap='#f5efe2',inkDk='#13161e',inkMid='#2a3242',verm='#d22229'
const pDash=phase(1.85,3.25),pSlash=phase(3.25,4.18),pSplit=phase(4.15,5.85)
const shake=pSlash>0.12&&pSlash<0.82?(1-pSlash)*9:0
const shX=sin(time*68)*shake,shY=cos(time*54)*shake

bg(pap)
noise(2000,'rgba(28,24,20,0.065)')

c.save();c.translate(shX,shY)

// Background misty ink-wash bamboo silhouettes (sliced cleanly along crimson seam in Beat 3)
const drawBambooStalk=(bx,ang,w,col,cutOff=0)=>{
 local(bx,540,ang,()=>{
  box(-w/2,-240,w,250,col);for(const ny of [-60,-150,-236])box(-w*0.8,ny,w*1.6,3.5,col)
  local(cutOff*42,cutOff*18,cutOff*0.09,()=>{
   box(-w/2,-520,w,276,col);for(const ny of [-320,-420])box(-w*0.8,ny,w*1.6,3.5,col)
   for(const [lx,ly,la] of [[0,-320,-0.6],[0,-320,0.45],[0,-420,-0.85],[0,-420,0.65]]){
    local(lx,ly,la+sin(time*3+bx)*0.06,()=>{
     path('M0 0Q18 -8 46 -2Q22 7 0 0Z',col);path('M0 0Q14 -14 34 -18Q14 -2 0 0Z',col)
    })
   }
  })
 })
}
drawBambooStalk(132,-0.04,9,'rgba(24,30,42,0.14)',0)
drawBambooStalk(258,0.03,7,'rgba(24,30,42,0.11)',0)
drawBambooStalk(732,-0.03,13,'rgba(24,30,42,0.22)',pSplit)
drawBambooStalk(826,0.05,16,'rgba(24,30,42,0.28)',pSplit*1.15)
drawBambooStalk(894,-0.02,10,'rgba(24,30,42,0.16)',pSplit*0.9)

const cloudSc=0.65+0.45*pDash+0.12*pSlash
c.save();c.globalAlpha=0.22+0.18*pDash
ink(596+pDash*52,256,148*cloudSc,'rgba(19,22,30,0.16)')
ink(412+pDash*36,336,118*cloudSc,'rgba(19,22,30,0.13)')
ink(742,208,92*pSlash,'rgba(210,34,41,0.10)');c.restore()

const lineBoost=0.45+0.55*pDash
for(let i=0;i<34;i++){
 const y0=46+i*14,len=(160+rand(i*5)*340)*lineBoost+sin(time*11+i)*26
 const x0=-20+(time*420*(0.6+rand(i)*0.7)+i*37)%340-180
 line(x0,y0,x0+len,y0-len*0.24,i%6===0?'rgba(210,34,41,0.34)':'rgba(19,22,30,0.36)',0.9+rand(i*3)*2.2)
}

// Hero Wuxia Conical-Hat Swordsman (@{t1})
const sx=312+pDash*196+pSlash*38+sin(time*2.2)*6,sy=362-sin(pDash*pi)*24
local(sx,sy,-0.04+pDash*0.18-pSlash*0.06,()=>{
 const w1=sin(time*9.5)*22,w2=cos(time*8.2)*26
 path('M-14 -116C-88 '+(-132+w1)+',-168 '+(-76-w2)+',-258 '+(-108+w1*1.1)+'L-244 '+(-86+w1*1.1)+'C-158 '+(-54-w2)+',-82 '+(-106+w1)+',-12 -98Z',verm)
 path('M-16 -112C-76 '+(-102-w1*0.6)+',-144 '+(-48+w2*0.8)+',-216 '+(-54-w1)+'L-204 '+(-38-w1)+'C-138 '+(-34+w2*0.8)+',-72 '+(-88-w1*0.6)+',-14 -96Z','#a8181e')

 const fl=sin(time*10.5)*16
 path('M-18 -120L-196 '+(18+fl)+'L-112 36L-164 '+(74-fl)+'L-28 56L28 24L30 -114Z',inkDk)
 path('M-34 -96L-154 '+(22+fl),pap,3.2);path('M-22 -64L-118 '+(54-fl*0.7),'rgba(245,239,226,0.45)',2)

 path('M-24 -114H28L46 18H-34Z',inkMid);path('M-28 -26H38L34 -10H-30Z',verm)
 path('M-16 14L-78 96L-54 102L4 22Z',inkDk);path('M14 14L68 42L88 100L62 102L44 54L-4 22Z',inkDk)
 line(-68,84,-52,92,pap,2);line(66,86,84,92,pap,2)

 local(16,-92,pSlash>0?(-0.22+pSlash*0.58):(-0.72+pDash*0.45),()=>{
  path('M-6 -10L86 -12L88 10L-4 14Z',inkDk);box(84,-18,8,34,'#c99c46',2)
  path('M92 -5L242 -1L92 5Z','#ffffff');path('M92 -5L242 -1L92 5Z',inkDk,2.2)
  path('M82 12Q62 '+(36+fl*0.5)+' 42 '+(48-fl*0.4),verm,3.4)
 })

 local(2,-130,-0.08+pDash*0.06,()=>{
  path('M-84 8L2 -44L88 8Q2 24 -84 8Z',inkDk);path('M-66 4L2 -34L70 4','rgba(245,239,226,0.52)',2.2)
  for(let k=-3;k<=3;k++)line(2,-36,k*22,12,'rgba(245,239,226,0.22)',1.2)
  line(-48,10,56,8,pap,2)
 })
})

// Razor-Smooth Sweeping Cubic Crescent Sword-Qi Slash (@{t2})
if(pSlash>0.01){
 const arcD='M374 114C698 54,874 156,864 268C854 378,690 448,468 456'
 const coreD='M390 124C684 72,852 164,844 268C836 368,682 432,482 442'
 c.save();c.shadowColor=verm;c.shadowBlur=22
 pen(arcD,pSlash,verm,24);pen(coreD,pSlash,'#fff6ea',9)
 if(pSplit>0.05){
  c.shadowBlur=0
  pen('M348 148C664 102,832 184,824 276C816 364,668 424,452 464',clamp(pSplit*1.35),'rgba(19,22,30,0.40)',5)
 }
 c.restore()
 if(pSplit>0.02){
  c.save();c.globalAlpha=clamp(1.2-pSplit*0.75)
  line(590,342,950,196,verm,5.5);line(590,342,950,196,'#ffffff',2);c.restore()
 }
}

for(let i=0;i<18;i++){
 const lx=(80+rand(i*17)*860+time*(95+rand(i*3)*80))%1020-30
 const ly=(70+rand(i*23)*400-time*(28+rand(i*7)*36)+540)%540
 local(lx,ly,time*2.6*(i%2?1:-1)+i,()=>{
  const sc=0.65+rand(i*11)*0.85;c.scale(sc,sc);path('M-18 0Q0 -7 22 0Q0 7 -18 0Z',i%5===0?verm:inkDk)
 })
}
many(36,(i,a,b)=>dot(140+a*760+pSlash*28*(a-0.5),68+b*400,1.4+rand(i*13)*5.2,i%4===0?verm:inkDk))

path('M0 0H960V56L0 22Z',inkDk);path('M0 510L960 478V540H0Z',inkDk)
line(0,22,960,56,verm,2.2);line(0,510,960,478,verm,2.2)

const sfxP=phase(2.85,3.75)
if(sfxP>0.01){
 const slam=1+(1-sfxP)*0.65+sin(time*18)*0.018*(pSlash<0.95?1:0.25)
 local(192,196,-0.13+sin(time*12)*0.012,()=>{
  c.scale(slam,slam);c.globalAlpha=sfxP
  for(let k=0;k<12;k++){const a=k*pi/6;line(cos(a)*64,sin(a)*64,cos(a)*(96+rand(k*7)*26),sin(a)*(96+rand(k*7)*26),k%3===0?verm:inkDk,2.6)}
  text('@{t3}',8,8,118,inkDk,'Songti SC',900);text('@{t3}',0,0,118,verm,'Songti SC',900)
  text('@{t3}',-2,-2,118,'rgba(255,248,236,0.28)','Songti SC',900);c.globalAlpha=1
 })
}

const tagP=phase(3.8,4.6)
if(tagP>0.01){
 c.save();c.globalAlpha=tagP;box(54,352,38,116,pap,2);frameBox(54,352,38,116,inkDk,2.4)
 for(let i=0;i<4;i++)text('@{t4}'[i],73,376+i*24,17,inkDk,'Songti SC',800);c.restore()
}
c.restore()
```

### Z14 · Colored pencils

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z14 Colored Pencil on Textured Cold-Press Paper — Layered Cross-Hatching Persimmon Botanical Study
const desk='#e0cfb2',pap='#fbf3e2',sep='#5e432b',verm='#df4b2e',tang='#f29642',goldY='#f4ca62',sage='#538a55',pine='#2c5231'
const pSketch=phase(0.05,1.35),pSky=phase(0.1,1.65),pFruit=phase(2.05,3.85),pFinish=phase(3.8,5.35)
const camZ=1.08+0.07*phase(1.6,3.2)-0.15*phase(3.65,5.0),camX=480+18*phase(1.6,3.2)-18*phase(3.65,5.0)

bg(desk)
for(let x=0;x<960;x+=8)line(x,0,x,540,'rgba(110,82,46,0.055)',1)
for(let y=0;y<540;y+=8)line(0,y,960,y,'rgba(110,82,46,0.045)',1)

c.save();c.translate(480,270);c.scale(camZ,camZ);c.translate(-camX,-270)

c.save();c.shadowColor='rgba(72,48,24,0.22)';c.shadowBlur=24;c.shadowOffsetY=9;box(38,28,884,484,pap,6);c.restore()
frameBox(48,38,864,464,'rgba(140,107,72,0.32)',1.2)

c.save();c.beginPath();c.rect(48,38,864,464);c.clip()
noise(4200,'rgba(124,86,44,0.10)')
many(800,(i,a,b)=>dot(48+a*864,38+b*464,0.8+rand(i*5)*0.8,'rgba(255,252,244,0.55)'))

const hatchClip=(drawShape,fillCol,c1,c2,step,prog,ang1=0.56,ang2=-0.42)=>{
 if(prog<=0.01)return
 c.save();drawShape();c.clip()
 if(fillCol){c.fillStyle=fillCol;c.globalAlpha=prog*0.9;c.fill();c.globalAlpha=1}
 local(480,270,ang1,()=>{
  const maxX=-560+1120*prog
  for(let x=-560;x<=maxX;x+=step)line(x,-380,x+rand(x)*4,380,c1,1.4+rand(x*3)*0.55)
 })
 if(c2&&prog>0.3){
  const p2=clamp((prog-0.3)/0.7)
  local(480,270,ang2,()=>{
   const maxX=-560+1120*p2
   for(let x=-560;x<=maxX;x+=step*1.25)line(x,-380,x-rand(x)*3,380,c2,1.2)
  })
 }
 c.restore()
}

// 1. Dusty-Cerulean & Warm Apricot Colored-Pencil Hatched Sky Band
hatchClip(()=>{c.beginPath();c.rect(48,38,864,224)},'rgba(182,212,232,0.28)','rgba(78,136,184,0.30)','rgba(232,168,106,0.22)',6,pSky,0.48,-0.22)

// 2. Layered Autumn Ochre & Sage Rolling Hills
const drawPencilHill=(y0,amp,off,baseCol,h1,h2,stCol,prog)=>{
 const shape=()=>{
  c.beginPath();c.moveTo(48,502)
  for(let x=48;x<=912;x+=14)c.lineTo(x,y0+amp*sin(x*0.0085+off)+amp*0.3*cos(x*0.021+off))
  c.lineTo(912,502);c.closePath()
 }
 hatchClip(shape,baseCol,h1,h2,6.5,prog,0.62,-0.34)
 if(prog>0.1){shape();c.strokeStyle=stCol;c.lineWidth=1.9;c.globalAlpha=prog*0.8;c.stroke();c.globalAlpha=1}
}
drawPencilHill(350,32,0.45,'rgba(244,206,132,0.56)','rgba(210,138,44,0.38)','rgba(188,110,36,0.22)','#ad6e24',phase(0.25,1.65))
drawPencilHill(412,22,2.1,'rgba(146,188,128,0.62)','rgba(54,104,58,0.40)','rgba(86,136,74,0.24)','#3d6940',phase(0.55,1.95))

// 3. Graphite Under-Drawing & Gnarled Persimmon Branch
const brD='M148 332Q322 252 512 224Q658 202 778 138'
if(pSketch>0.01){
 c.save();c.setLineDash([4,4]);c.globalAlpha=(1-pFruit*0.65)*pSketch*0.6
 for(const [fx,fy,fr] of [[322,268,40],[518,228,46],[674,186,34]])ring(fx,fy,fr,'#725e4b',1.3)
 c.restore()
 pen(brD,pSketch,'#633e24',8);pen(brD,pSketch,'#9c6d45',2.6)
 pen('M338 258Q386 174 468 122',clamp(pSketch*1.25-0.18),'#633e24',4.6)
 pen('M534 220Q588 268 654 276',clamp(pSketch*1.3-0.28),'#633e24',3.8)
}

// 4. Layered Colored-Pencil Botanical Leaves
;[[248,284,-0.58,1.04,0],[418,162,0.34,0.94,0.2],[462,232,0.68,0.9,0.35],[604,202,-0.46,0.98,0.5],[632,268,0.84,0.86,0.64],[736,158,-0.28,0.8,0.78]].forEach(([lx,ly,la,sc,dl],i)=>{
 const lp=phase(1.15+dl,2.25+dl)
 if(lp<=0.01)return
 local(lx,ly,la+sin(time*1.4+i)*0.035,()=>{
  c.scale(sc*lp,sc*lp)
  const lpth=()=>{c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-30,-28,0,-74);c.quadraticCurveTo(30,-28,0,0);c.closePath()}
  c.save();lpth();c.fillStyle=i%2?'rgba(94,154,92,0.82)':'rgba(118,168,94,0.82)';c.fill();c.clip()
  for(let y=-72;y<=0;y+=4){
   line(-26,y,26,y+12,'rgba(36,78,40,0.44)',1.35)
   if(y>-46)line(-24,y+6,24,y-8,'rgba(218,164,62,0.30)',1.1)
  }
  c.restore();lpth();c.strokeStyle=pine;c.lineWidth=1.8;c.stroke()
  line(0,-3,0,-68,pine,1.6)
  for(let v=1;v<=4;v++){const vy=-v*13;line(0,vy,-13,vy-9,'rgba(36,78,40,0.72)',1.1);line(0,vy,13,vy-9,'rgba(36,78,40,0.72)',1.1)}
 })
})

// 5. Plump Ripe Colored-Pencil Persimmons with 3-Layer Cross-Hatch Shading
;[[322,268,41,1.95],[518,228,47,2.35],[674,186,35,2.75]].forEach(([fx,fy,fr,t0],i)=>{
 const sp=phase(t0,t0+1.15)
 if(sp<=0.01)return
 local(fx,fy,sin(time*1.1+i)*0.028,()=>{
  c.scale(sp,sp)
  c.fillStyle='rgba(116,56,28,0.18)';c.beginPath();c.ellipse(6,fr*0.86,fr*0.74,fr*0.24,0,0,pi*2);c.fill()
  const fS=()=>{c.beginPath();c.ellipse(0,2,fr*1.04,fr*0.92,0,0,pi*2)}
  c.save();fS()
  const fG=c.createRadialGradient(-fr*0.32,-fr*0.3,fr*0.08,0,4,fr*1.15)
  fG.addColorStop(0,goldY);fG.addColorStop(0.42,tang);fG.addColorStop(0.84,verm);fG.addColorStop(1,'#962414')
  c.fillStyle=fG;c.fill();c.clip()
  for(let k=-fr;k<=fr;k+=4)path('M'+k+' '+(-fr)+'Q'+(k+14)+' 0 '+k+' '+fr,'rgba(164,34,16,0.38)',1.5)
  for(let k=-fr;k<=fr;k+=5.8)line(-fr,k,fr,k+14,'rgba(244,196,82,0.30)',1.2)
  for(let h=0;h<5;h++)line(-fr*0.48+h*3.8,-fr*0.42+h*2,-fr*0.28+h*3.8,-fr*0.18+h*2,'rgba(255,250,238,0.72)',2.2)
  c.restore();fS();c.strokeStyle='#7a2816';c.lineWidth=2.0;c.stroke()
  path('M-18 '+(-fr*0.78)+'Q0 '+(-fr*0.56)+' 18 '+(-fr*0.78)+'L9 '+(-fr*0.98)+'L0 '+(-fr*0.84)+'L-9 '+(-fr*0.98)+'Z',pine)
  path('M-14 '+(-fr*0.74)+'Q0 '+(-fr*0.62)+' 14 '+(-fr*0.74),sage,2);line(0,-fr*0.84,0,-fr*1.14,'#5c3b22',3)
 })
})

const blP=phase(3.1,4.2)
if(blP>0.01)for(const [bx,by,br] of [[458,128,12],[484,144,9.5],[754,132,10.5]]){
 flower(bx,by,br*blP,5,'#fff9eb',goldY,time*0.2+bx);ring(bx,by,br*0.95*blP,'rgba(140,104,68,0.34)',1)
}

// 6. Left-Margin Botanical Swatches & Field Note (Zero meta-labels)
const swP=phase(3.55,4.85)
if(swP>0.01){
 ;[[verm,'@{t1}'],[tang,'@{t2}'],[sage,'@{t3}'],[sep,'@{t4}']].forEach(([col,nm],i)=>{
  const f=clamp((swP-i*0.16)*2.4),sy=128+i*36
  if(f<=0)return
  c.save();c.globalAlpha=f
  for(let x=0;x<46*f;x+=3.4)line(76+x,sy+sin(x*1.4)*2,76+x+5,sy+13+cos(x)*2,col,2.2)
  c.textAlign='left';c.fillStyle='#634931';c.font='600 12px "Songti SC"';c.fillText(nm,134,sy+11);c.restore()
 })
 c.save();c.globalAlpha=swP*0.9;c.textAlign='left'
 c.fillStyle='#523820';c.font='700 22px "Songti SC"';c.fillText('@{t5} · @{t6}',74,84)
 c.fillStyle='#84674a';c.font='600 12px "Songti SC"';c.fillText('@{t7}',74,106);c.restore()
}

// 7. Drifting Autumn Leaf & Warm Sunbeam Dapple Across Paper
if(pFinish>0.01){
 const lfT=clamp((time-3.85)/2.2)
 local(640-lfT*220+sin(time*3.2)*26,96+lfT*310+cos(time*2.6)*14,0.6+lfT*2.2+sin(time*4)*0.3,()=>{
  c.globalAlpha=sin(lfT*pi)*0.94
  path('M-16 0Q0 -12 18 0Q0 12 -16 0Z',tang);path('M-16 0Q0 -12 18 0Q0 12 -16 0Z','#8f351c',1.2)
  line(-14,0,16,0,'#8f351c',1);c.globalAlpha=1
 })
 const sunX=120+pFinish*540,sunG=c.createLinearGradient(sunX-140,0,sunX+140,360)
 sunG.addColorStop(0,'rgba(255,244,210,0)');sunG.addColorStop(0.5,'rgba(255,244,210,0.22)');sunG.addColorStop(1,'rgba(255,244,210,0)')
 box(48,38,864,464,sunG)
}
c.restore()

// 8. Live Drawing Vermilion Pencil -> Resting Alongside Sibling Pencils & Cedar Shavings
const drawPencil=(px,py,ang,bodyCol,tipCol)=>{
 local(px,py,ang,()=>{
  c.fillStyle='rgba(70,46,24,0.16)';c.beginPath();c.roundRect(-114,-3,210,15,4);c.fill()
  box(-110,-8,162,16,bodyCol,2);box(-110,-8,162,5,'rgba(255,255,255,0.28)',1);box(-110,4,162,4,'rgba(0,0,0,0.16)',1)
  box(-122,-8,12,16,'#e8d4ac',2);line(-110,-8,-110,8,'#c99c46',2.5)
  path('M52 -8L92 0L52 8Z','#efd1a4');path('M52 -8L92 0L52 2Z','#f7e2be');path('M76 -3.2L92 0L76 3.2Z',tipCol)
 })
}
drawPencil(804,464,-0.32,sage,sage);drawPencil(832,486,-0.25,goldY,'#d69b2e')
local(664,462,0.25,()=>{path('M-18 4Q-6 -14 14 -6Q24 4 12 14Q-2 16 -18 4Z','#edd0a2');path('M-18 4Q-6 -14 14 -6Q24 4 12 14',verm,2.2)})

const parkP=phase(3.6,4.4)
const actX=334+phase(0.65,3.35)*340+sin(time*14)*(1-parkP)*16
const actY=252-phase(0.65,3.35)*58+cos(time*18)*(1-parkP)*14
drawPencil(actX*(1-parkP)+772*parkP,actY*(1-parkP)+434*parkP,(-0.62+sin(time*12)*0.04)*(1-parkP)-0.39*parkP,verm,verm)
c.restore()
```

### Z15 · Watercolor science cards

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Z15 Warm Friendly Watercolor Educational Card — Fibonacci Phyllotaxis Floral Spiral & Golden-Angle Proof
const pap='#faf0da',cardBg='#fffdf6',inkDk='#26342c',inkMid='#57685d',sage='#3e7854',sageBg='#e3f0e5',apr='#e89c52',aprBg='#f7e5cc',coral='#d9634a',coralBg='#fae1da'
const pAngle=phase(1.75,3.05),pSpiral=phase(3.15,4.85),pPulse=phase(4.2,5.9)

bg(pap)
noise(2000,'rgba(128,104,68,0.06)')
const wcBloom=(x,y,r,col)=>{
 shade(x,y,r,col);shade(x+r*0.18,y-r*0.12,r*0.72,col);ring(x,y,r*0.76,col.slice(0,7)+'20',2.2)
}
wcBloom(108,88,168,'#eba05c34');wcBloom(856,452,180,'#66a47a34')
wcBloom(844,96,132,'#e87d6826');wcBloom(126,456,126,'#f2c46d28')

c.save();c.shadowColor='rgba(92,70,40,0.15)';c.shadowBlur=30;c.shadowOffsetY=12
box(58,42,844,456,cardBg,26);c.restore()
c.strokeStyle='#e2cfa9';c.lineWidth=1.8;c.beginPath();c.roundRect(58,42,844,456,26);c.stroke()
c.strokeStyle='rgba(226,207,169,0.48)';c.lineWidth=1;c.beginPath();c.roundRect(66,50,828,440,21);c.stroke()

// ---- LEFT HERO BOTANICAL WATERCOLOR DIAGRAM ZONE ----
const fx=278,fy=264
wcBloom(fx-14,fy+10,148,'#75ad822e');wcBloom(fx+24,fy-22,110,'#f2ad5c2a')

const leafP=phase(0.05,1.25),petP=phase(0.15,1.55)
local(fx,fy,sin(time*0.8)*0.035,()=>{
 for(let i=0;i<6;i++)local(0,0,i*pi/3+0.28,()=>{
  c.scale(leafP,leafP)
  path('M0 0Q-34 -78 0 -144Q34 -78 0 0Z','rgba(104,162,118,0.38)')
  path('M0 0Q-24 -68 0 -128Q24 -68 0 0Z','rgba(132,184,138,0.32)')
  line(0,-12,0,-124,'rgba(62,120,84,0.42)',1.4)
 })

 // 13 Warm Apricot & Coral Watercolor Petals (Fibonacci count)
 local(0,0,time*0.10,()=>{
  for(let i=0;i<13;i++)local(0,0,i*pi*2/13,()=>{
   c.scale(petP,petP)
   const sunHi=pPulse>0?(0.12*sin(i*0.6+time*3.2)):0
   path('M0 -24Q-24 -68 0 -124Q24 -68 0 -24Z',i%2?'rgba(244,170,92,'+(0.76+sunHi).toFixed(2)+')':'rgba(248,194,114,'+(0.78+sunHi).toFixed(2)+')')
   path('M0 -30Q-14 -70 0 -108Q14 -70 0 -30Z','rgba(224,110,78,0.38)')
   path('M0 -24Q-24 -68 0 -124Q24 -68 0 -24Z','rgba(192,104,58,0.30)',1.1)
  })
 })

 dot(0,0,72*leafP,'#3f634a');ring(0,0,72*leafP,'rgba(255,248,230,0.72)',2.5)
 shade(-12,-14,56*leafP,'#f8d68038')

 // Vogel Golden-Angle Phyllotaxis Seed Bed (55 seeds at θ = k × 137.508°)
 const goldenAng=137.507764*pi/180,seedCount=55,shownSeeds=Math.floor(seedCount*phase(0.25,2.45))
 const seedPos=k=>{const a=k*goldenAng+time*0.09,r=Math.sqrt(k)*8.8;return [cos(a)*r,sin(a)*r]}

 // Beat 3: Bold Intersecting 8-Arm Sage & 13-Arm Coral-Gold Parastichy Spirals
 if(pSpiral>0.01){
  const drawPara=(step,col,lw,prog,pulseAmt)=>{
   c.save();c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.globalAlpha=prog*(0.55+0.45*pulseAmt)
   for(let s=1;s<=step;s++){
    c.beginPath();let first=true
    for(let k=s;k<=seedCount;k+=step){
     if(k/seedCount>prog)break
     const [sx,sy]=seedPos(k);first?(c.moveTo(sx,sy),first=false):c.lineTo(sx,sy)
    }
    c.stroke()
   }
   c.restore()
  }
  const hi13=0.5+0.5*sin(time*3.2)
  drawPara(8,'#9ee6b2',2.5,clamp(pSpiral*1.25),1-hi13*0.4)
  drawPara(13,'#ffd073',2.7,clamp(pSpiral*1.25-0.18),0.55+hi13*0.45)

  // Outer Logarithmic Golden Spiral Overlay sweeping outward in Beat 3 (@{t1})
  const spP=phase(3.85,5.65)
  if(spP>0.01){
   c.save();c.strokeStyle=coral;c.lineWidth=2.6;c.globalAlpha=spP*0.82;c.beginPath()
   const steps=Math.floor(76*spP)
   for(let i=0;i<=steps;i++){
    const a=i*0.11+time*0.14,r=10*Math.exp(a*0.295)
    if(r>144)break
    i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)
   }
   c.stroke();c.restore()
  }
 }

 for(let k=1;k<=shownSeeds;k++){
  const [sx,sy]=seedPos(k),sr=2.2+Math.sqrt(k)*0.22
  dot(sx,sy,sr,k%8===0&&pSpiral>0.35?'#ffdf8a':'#fff7e2');dot(sx-0.5,sy-0.5,sr*0.42,'#ffffff')
 }

 // Beat 2–3: Sweeping Hand-Inked Compass Protractor Measuring Exact 137.5° Golden Angle
 if(pAngle>0.01){
  const sweepAng=pPulse*2.35 // Continuous compass rotation demonstrating invariant 137.5° across petals
  const a1=-1.2+sweepAng,a2=a1+goldenAng,prR=98
  c.save();c.globalAlpha=pAngle
  c.beginPath();c.moveTo(0,0);c.arc(0,0,prR*0.72,a1,a2);c.closePath()
  c.fillStyle='rgba(232,156,82,0.38)';c.fill()
  c.setLineDash([4,4]);ring(0,0,prR,'rgba(62,120,84,0.48)',1.5);c.setLineDash([])
  ring(0,0,prR*0.72,coral,3.4,a1,a2)
  line(0,0,cos(a1)*prR,sin(a1)*prR,sage,2.4);line(0,0,cos(a2)*prR,sin(a2)*prR,coral,2.6)
  dot(cos(a1)*prR,sin(a1)*prR,4.8,sage);dot(cos(a2)*prR,sin(a2)*prR,5.2,coral)
  const midA=(a1+a2)/2,bx=cos(midA)*(prR+22),by=sin(midA)*(prR+22)
  box(bx-35,by-13,70,26,'#fffdf6',13);c.strokeStyle=coral;c.lineWidth=1.7;c.beginPath();c.roundRect(bx-35,by-13,70,26,13);c.stroke()
  text('137.5°',bx,by+5,13,coral,'Menlo',800);c.restore()
 }
})

const capP=phase(1.2,2.1)
if(capP>0.01){c.save();c.globalAlpha=capP;text('8 @{t2} × 13 @{t3} @{t4}',fx,446,13.5,sage,'PingFang SC',700);c.restore()}

const wP=phase(1.4,2.3)
if(wP>0.01){wire('356 206L448 148H504',sage,2.3,wP);dot(356,206,5,coral)}

// ---- RIGHT STRUCTURED FRIENDLY EDUCATIONAL COLUMN ----
const rx=518
c.save();c.textAlign='left'
const hP=phase(0.2,1.15)
c.globalAlpha=hP
box(rx,78,128,28,sageBg,14);dot(rx+18,92,4.2,sage)
c.fillStyle=sage;c.font='700 12.5px "PingFang SC"';c.fillText('@{t5}',rx+30,97)
c.fillStyle=inkDk;c.font='800 34px "PingFang SC"';c.fillText('@{t6}',rx,150)
c.fillStyle=inkMid;c.font='600 14.5px "PingFang SC"';c.fillText('@{t7} 137.5° @{t8}',rx,180)
c.globalAlpha=1

;[['01','137.5° @{t9}','@{t10}',aprBg,'#c97226'],
 ['02','@{t11}','@{t12}',sageBg,sage],
 ['03','8 × 13 @{t13}','@{t14}',coralBg,coral]
].forEach(([num,title,desc,bgC,acc],i)=>{
 const f=phase(1.15+i*0.65,2.05+i*0.65),y=206+i*74
 if(f<=0.01)return
 const dy=(1-f)*16
 c.save();c.globalAlpha=f
 box(rx,y+dy,344,62,bgC,15)
 if(i===2&&pSpiral>0.25){
  c.strokeStyle='rgba(217,99,74,'+(0.52*pSpiral).toFixed(2)+')';c.lineWidth=2
  c.beginPath();c.roundRect(rx,y+dy,344,62,15);c.stroke()
 }
 box(rx+12,y+14+dy,36,34,acc,10)
 c.textAlign='center';text(num,rx+30,y+36+dy,14,'#fffdf6','Menlo',800)
 c.textAlign='left'
 c.fillStyle=inkDk;c.font='800 16px "PingFang SC"';c.fillText(title,rx+60,y+28+dy)
 c.fillStyle=inkMid;c.font='500 12.5px "PingFang SC"';c.fillText(desc,rx+60,y+49+dy)
 c.restore()
})

// Beat 3 Bottom Interactive Fibonacci Progression Strip
const fibP=phase(3.25,4.65)
if(fibP>0.01){
 c.save();c.globalAlpha=fibP
 c.fillStyle=inkMid;c.font='700 11.5px "PingFang SC"';c.fillText('@{t15}',rx,454)
 ;[1,1,2,3,5,8,13,21].forEach((n,i)=>{
  const bx=rx+88+i*32,isPair=(n===8||n===13)&&pPulse>0.05
  box(bx-13,438,26,22,isPair?(n===8?sage:coral):'#f2e8d4',8)
  c.textAlign='center';text(String(n),bx,454,12,isPair?'#fffdf6':inkDk,'Menlo',isPair?800:700)
 })
 c.restore()
}
c.restore()
```
