# Cutroom drawings · series-m-04

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### M31 · Clay stop-motion music video

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 12fps stop-motion clock for authentic claymation rhythm
const fps=12,step=Math.floor(time*fps),st=step/fps,uStep=st/6
const pIn=ease(st/1.4),pChorus=ease((st-1.8)/1.4),pFinal=ease((st-3.7)/1.4)
const camZ=.94+.08*pIn-.04*pFinal
const camX=18*(1-pIn)-10*pChorus+10*pFinal
const camY=10*(1-pIn)-8*pChorus
c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480-camX,-270-camY)

// Warm studio apricot cyclorama backdrop with bounced fill light
const skyG=c.createLinearGradient(0,0,0,460)
skyG.addColorStop(0,'#f9dec6');skyG.addColorStop(.55,'#f4c7a5');skyG.addColorStop(1,'#e8ad86')
bg(skyG)
shade(210,120,240,'#fff5e4')
shade(780,150,210,'#ffd9b8')

// Helper: sculpted clay orb with thumbprint texture & bounced rim light
function clayOrb(x,y,r,baseCol,hiCol,shCol,seed=1){
 const g=c.createRadialGradient(x-r*.32,y-r*.34,r*.08,x,y,r*1.04)
 g.addColorStop(0,hiCol);g.addColorStop(.52,baseCol);g.addColorStop(1,shCol)
 dot(x,y,r,g)
 // Subtle thumbprint ridges (concentric matte arcs)
 c.save();c.strokeStyle='rgba(255,248,236,.15)';c.lineWidth=1.1
 for(let k=0;k<4;k++){
  const rr=r*(.26+k*.14)
  c.beginPath();c.arc(x-r*.12+rand(seed+k)*6,y-r*.12+rand(seed+k+9)*6,rr,-.9+k*.2,.7+k*.18);c.stroke()
 }
 c.restore()
}

// Sculpted clay sun pulsing on stop-motion beat
const sunX=166,sunY=106+sin(step*.5)*5
const sunR=36+2*sin(step*.8)
for(let i=0;i<10;i++){
 const ang=i*pi*2/10+step*.08
 local(sunX+cos(ang)*(sunR+14),sunY+sin(ang)*(sunR+14),ang,()=>box(-9,-5,18,10,'#f2b949',5))
}
clayOrb(sunX,sunY,sunR,'#f6c453','#ffea9f','#d38b28',11)

// Handmade cotton-clay clouds drifting in 12fps steps
for(let i=0;i<3;i++){
 const cx=250+i*255+sin(st*.75+i*2)*24,cy=92+(i%2)*34+cos(step*.35+i)*3
 clayOrb(cx-26,cy+8,22,'#fff5e9','#ffffff','#e5cfb8',20+i)
 clayOrb(cx+28,cy+9,21,'#fff5e9','#ffffff','#e5cfb8',30+i)
 clayOrb(cx,cy-4,30,'#fff7ee','#ffffff','#e3ccb4',40+i)
}

// Clay rainbow arch springing up behind stage during Beat 1 -> Beat 3
const rbP=ease((st-.4)/1.8)
if(rbP>0){
 const bands=['#e55942','#f2b949','#63a689','#4c7bb8']
 bands.forEach((col,i)=>{
  const rad=258-i*18
  c.save();c.lineCap='round'
  ring(480,418,rad,col,15,pi,pi+pi*rbP)
  ring(480,416,rad+3,'rgba(255,250,240,.22)',3,pi,pi+pi*rbP)
  c.restore()
 })
}

// Layered sculpted clay hills with matte contour rims
hills(362,32,.3+st*.16,'#8fb996')
hills(396,24,1.7+st*.24,'#699676')
hills(430,16,3.1+st*.32,'#4d785e')

// Miniature clay toadstools & cypress trees tucked into midground hills
const props=[{x:126,y:398,s:.9},{x:824,y:392,s:1.05},{x:742,y:414,s:.72}]
props.forEach((pr,idx)=>{
 const sway=sin(step*.45+idx*1.8)*.07
 local(pr.x,pr.y,sway,()=>{
  c.scale(pr.s,pr.s)
  box(-8,-32,16,36,'#f6e7d4',7)
  clayOrb(0,-38,24,'#e55942','#ff8a73','#a93221',50+idx)
  dot(-9,-42,4.5,'#fff4e4');dot(8,-38,3.8,'#fff4e4');dot(0,-48,3.2,'#fff4e4')
 })
})

// Wooden tabletop diorama stage floor with beveled edge & wood grain
box(-80,442,1120,130,'#d4956a')
box(-80,442,1120,10,'#e6ae84')
line(-80,452,1040,452,'#a66941',2.5)
for(let k=0;k<7;k++)line(40+k*132,468+k%2*26,142+k*132,468+k%2*26,'rgba(128,74,40,.16)',2)

// Helper: draw sculpted clay buddy (hero or backup singers)
function clayBuddy(bx,by,sc,mainCol,hiCol,shCol,hatCol,phaseOff,singAmp,seed){
 const hop=Math.abs(sin(step*.52+phaseOff))
 const sq=cos(step*1.04+phaseOff)
 const yPos=by-hop*56*sc
 // Soft studio ground contact shadow
 c.save();c.globalAlpha=.24*(1-hop*.38)
 c.beginPath();c.ellipse(bx,by+74*sc,64*sc*(1-hop*.22),13*sc,0,0,pi*2);c.fillStyle='#5c311c';c.fill()
 c.restore()
 local(bx,yPos,sin(step*.52+phaseOff)*.09,()=>{
  c.scale(sc*(1+.085*sq),sc*(1-.085*sq))
  // Stubby sculpted legs & navy clay boots
  for(const m of [-1,1]){
   const kick=m*sin(step*.52+phaseOff)*13
   box(m*28-13,44,26,38,shCol,13)
   clayOrb(m*28,78+kick*.35,16,'#26384d','#46607d','#162230',seed+m)
  }
  // Waving clay arms
  for(const m of [-1,1]){
   local(m*72,-4,m*(-.55+.55*sin(step*.65+phaseOff)),()=>{
    box(-12,-10,24,54,mainCol,12)
    clayOrb(0,44,12,mainCol,hiCol,shCol,seed+2+m)
   })
  }
  // Main plump sculpted clay torso-head
  clayOrb(0,-6,76,mainCol,hiCol,shCol,seed+10)
  // Tactile knitted clay scarf stripe
  box(-62,28,124,18,hatCol,9)
  box(24,34,18,36,hatCol,8)
  // Rosy clay cheeks
  dot(-40,4,12,'rgba(249,156,170,.72)');dot(40,4,12,'rgba(249,156,170,.72)')
  // Expressive clay eyes with occasional blink
  const blink=(step+seed)%23===0
  for(const m of [-1,1]){
   if(blink){
    line(m*24-11,-18,m*24+11,-18,'#1b1b1b',4.5)
   }else{
    dot(m*24,-18,16,'#fbfaf7')
    dot(m*24+3.5*sin(step*.4+seed),-18+2.5*cos(step*.4+seed),7.5,'#1b1b1b')
    dot(m*24-4,-23,3,'#ffffff')
   }
  }
  // Sculpted singing mouth opening & closing with beat
  const open=4+singAmp*(6+6*Math.abs(sin(step*.85+phaseOff)))
  c.fillStyle='#2a1512';c.beginPath();c.ellipse(0,14,13,open,0,0,pi*2);c.fill()
  dot(0,14+open*.35,5,'#f48a8a')
  // Clay beret cap
  local(-12,-76,-.2,()=>box(-34,-10,68,21,hatCol,10))
  dot(-14,-89,7,mainCol)
 })
}

// Beat 2 backup clay buddies popping up from left and right hills
if(pChorus>0){
 const sideY=368+(1-pChorus)*124
 clayBuddy(234,sideY,.72,'#4473b0','#7ea9e0','#294b78','#f2c14e',1.8,pChorus,81)
 clayBuddy(726,sideY,.72,'#e8ad38','#ffe08a','#ad7514','#e55942',3.4,pChorus,93)
}

// Hero coral-terracotta clay singer hopping from left onto center stage
const heroX=260+220*pIn
const heroY=362-16*pChorus+6*pFinal
clayBuddy(heroX,heroY,1.04,'#df5c47','#ff9d80','#9d3123','#f2c14e',0,1,33)

// Sculpted floating clay eighth-notes & clay confetti rising on rhythm
const noteCount=pChorus>.1?8:4
for(let i=0;i<noteCount;i++){
 const cyc=(st*.55+i*.29)%1
 const ang=-pi*.82+(i/(noteCount-1))*pi*.64
 const nx=480+cos(ang)*(135+cyc*135),ny=290+sin(ang)*(110+cyc*115)-cyc*34
 const na=sin(cyc*pi)
 if(na>.05){
  local(nx,ny,sin(step*.5+i)*.25,()=>{
   c.globalAlpha=na
   const nc=i%3===0?'#e5432b':i%3===1?'#f2c14e':'#3f73b5'
   dot(0,0,9.5,nc);box(6,-26,4.5,26,nc,2);box(6,-26,15,6,nc,2)
   dot(-2,-2,3,'rgba(255,255,255,.5)')
  })
 }
}
c.globalAlpha=1

// Celebratory clay confetti burst in Beat 3
if(pFinal>0){
 for(let i=0;i<16;i++){
  const a=rand(i+601)*pi*2,d=(70+rand(i+641)*260)*pFinal
  const cx=480+cos(a)*d,cy=210+sin(a)*d*.58+pFinal*pFinal*42
  local(cx,cy,step*.2+i,()=>box(-6,-4,12,8,i%3===0?'#e5432b':i%3===1?'#f2c14e':'#4473b0',4))
 }
}

c.restore()

// Handmade paper-clay lyric bunting banner at bottom (authentic MV lyrics, zero meta labels)
const lyric=st<2.0?'@{t1}':st<4.0?'@{t2}':'@{t3}'
const banP=ease(st/.6)
c.save();c.globalAlpha=banP
box(248,478,464,40,'#fbfaf7',20)
c.strokeStyle='#b87950';c.lineWidth=2;c.beginPath();c.roundRect(248,478,464,40,20);c.stroke()
dot(272,498,5.5,'#e5432b');dot(688,498,5.5,'#f2c14e')
text(lyric,480,504,16,'#2b1e16','PingFang SC',800)
c.restore()

// Tactile stop-motion clay dust & warm paper grain
noise(1500,'#5e34201f')
```

### M32 · Vertical first-person montage

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 3-act vertical 9:16 POV sprint framed inside cinema dark studio stage
const cut=time<1.85?0:time<3.55?1:2
const segT=cut===0?time:cut===1?time-1.85:time-3.55
const segP=clamp(segT/(cut===2?2.45:1.85))
const jolt=Math.max(0,1-segT/.22)
const jx=sin(time*56)*7*jolt,jy=cos(time*62)*5*jolt

const scenes=[
 {bg:'#1d4ed8',sky2:'#60a5fa',road:'#0f172a',acc:'#fbbf24',glow:'#3b82f6',
  title:'@{t1}',sub:'@{t2} 180 @{t3}',badge:'08:27',loc:'@{t4} · @{t5}'},
 {bg:'#dc2626',sky2:'#fb7185',road:'#18101c',acc:'#fbfaf7',glow:'#e5432b',
  title:'@{t6}',sub:'@{t7} 05 @{t8}',badge:'08:28',loc:'@{t9} · B2 @{t10}'},
 {bg:'#0f8a52',sky2:'#34d399',road:'#0a1914',acc:'#fde047',glow:'#10b981',
  title:'@{t11}',sub:'@{t12} 1.2 @{t13}',badge:'08:29',loc:'2 @{t14} · 3 @{t15}'},
]
const sc=scenes[cut]

// Deep cinema studio background with reactive ambient bleed from the 9:16 frame
bg('#080b12')
shade(480,270,380,sc.glow+'38')
for(let y=56;y<=484;y+=48){
 line(34,y,278,y,'rgba(255,255,255,.045)',1)
 line(682,y,926,y,'rgba(255,255,255,.045)',1)
}

// Left flank: authentic commuter mission telemetry & live chapter steps
c.textAlign='left'
box(48,96,110,28,sc.glow,6)
c.fillStyle='#fbfaf7';c.font='800 13px "Menlo"';c.fillText(sc.badge+' AM',62,115)
c.fillStyle='#fbfaf7';c.font='900 24px "PingFang SC"';c.fillText('@{t16}',48,162)
c.fillStyle='#94a3b8';c.font='600 13px "PingFang SC"';c.fillText(sc.loc,48,188)

const stepsList=['01 @{t17}','02 @{t18}','03 @{t19}']
stepsList.forEach((lbl,i)=>{
 const sy=236+i*56,act=i===cut,done=i<cut
 box(48,sy,212,42,act?'rgba(255,255,255,.11)':'rgba(255,255,255,.03)',8)
 if(act)box(48,sy,4,42,sc.acc,[8,0,0,8])
 dot(68,sy+21,5,act?sc.acc:done?'#10b981':'#475569')
 c.fillStyle=act?'#fbfaf7':done?'#94a3b8':'#64748b'
 c.font=(act?'800':'600')+' 14px "PingFang SC"'
 c.fillText(lbl,84,sy+26)
})

// Right flank: live kinetic speed readout + dynamic audio pulse equalizer
const spd=cut===0?Math.round(24+segP*36):cut===1?Math.round(64+segP*48):Math.round(112-segP*18+sin(time*14)*4)
box(700,118,210,126,'rgba(17,24,39,.88)',14)
c.strokeStyle=sc.glow+'88';c.lineWidth=1.5;c.beginPath();c.roundRect(700,118,210,126,14);c.stroke()
c.textAlign='center'
text(String(spd),805,186,58,sc.acc,'Menlo',900)
text('KM / H · @{t20}',805,222,12,'#cbd5e1','PingFang SC',700)

// Live acoustic rhythm bars on right flank reacting to beat tempo
box(700,268,210,136,'rgba(17,24,39,.78)',14)
for(let i=0;i<14;i++){
 const amp=14+72*Math.abs(sin(time*(7+cut*2)+i*.68))*(.45+.55*sin(i*.45+cut))
 box(718+i*12.8,378-amp,8,amp,i%3===0?sc.acc:sc.glow,4)
}
text('@{t21} · 148 BPM',805,396,11,'#94a3b8','Menlo',700)

// Centered 9:16 vertical viewport bezel with subtle impact jolt
const px=327+jx,py=12+jy,pw=306,ph=516
box(px-10,py-10,pw+20,ph+20,'#1b2130',36)
c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=1.5;c.beginPath();c.roundRect(px-10,py-10,pw+20,ph+20,36);c.stroke()

c.save()
c.beginPath();c.roundRect(px,py,pw,ph,28);c.clip()

// Vertical sky-to-horizon gradient
const vSky=c.createLinearGradient(px,py,px,py+260)
vSky.addColorStop(0,sc.bg);vSky.addColorStop(1,sc.sky2)
box(px,py,pw,ph,vSky)

const vx=px+pw/2+sin(time*5)*8*(cut===1?1.5:.6),vy=py+228+cos(time*7)*4
shade(vx,vy,155,'#ffffff')

// Cut-specific architecture horizon
if(cut===0){
 // City skyline silhouettes racing outward on both sides
 for(let i=0;i<6;i++){
  const f=Math.pow((i/6+time*1.1)%1,1.9)
  const w=14+64*f,h=38+180*f
  box(vx-28-140*f-w,vy-h*.65,w,h,'rgba(15,23,42,.55)',2)
  box(vx+28+140*f,vy-h*.65,w,h,'rgba(15,23,42,.55)',2)
 }
}else if(cut===1){
 // Subway tunnel concentric perspective ribs rushing past camera
 for(let i=0;i<8;i++){
  const f=Math.pow((i/8+time*1.7)%1,2.2)
  const rw=36+270*f,rh=44+320*f
  c.strokeStyle='rgba(255,255,255,'+(.15+.6*f)+')';c.lineWidth=2+6*f
  c.beginPath();c.roundRect(vx-rw/2,vy-rh*.58,rw,rh,12*f);c.stroke()
 }
}else{
 // Platform safety doors opening wide with golden finish rays
 const doorOpen=ease(segP*1.35)
 for(let i=0;i<18;i++){
  const a=i*pi*2/18+time*.4
  line(vx,vy,vx+cos(a)*290,vy+sin(a)*290,'rgba(253,224,71,.22)',4)
 }
 const gap=18+98*doorOpen
 box(px,py+104,vx-px-gap,210,'rgba(10,25,20,.82)')
 box(vx+gap,py+104,px+pw-(vx+gap),210,'rgba(10,25,20,.82)')
 box(vx-gap-6,py+104,6,210,'#fde047')
 box(vx+gap,py+104,6,210,'#fde047')
}

// First-person rushing perspective road / platform deck
path('M'+vx+' '+vy+'L'+(px-70)+' '+(py+ph)+'H'+(px+pw+70)+'Z',sc.road)
// Side curb edge neon strips
line(vx,vy,px-42,py+ph,sc.acc,3.5)
line(vx,vy,px+pw+42,py+ph,sc.acc,3.5)

// Rushing perspective lane stripes & speed pylons
const speedMult=cut===0?1.35:cut===1?2.1:1.75
for(let i=0;i<11;i++){
 const f=Math.pow((i/11+time*speedMult)%1,2.15)
 const y=vy+(py+ph-vy)*f
 box(vx-4.5*f,y,9*f,38*f,'#fbfaf7',2)
 for(const s of [-1,1]){
  const lx=vx+s*(18+168*f),lh=22+130*f
  box(lx-4*f,y-lh,8*f,lh,sc.acc,2)
 }
}

// Radial POV kinetic speed lines around viewport perimeter
for(let i=0;i<20;i++){
 const a=i*pi*2/20+time*.55
 const r0=78+20*sin(i*3+time*9)
 line(vx+cos(a)*r0,vy+sin(a)*r0,vx+cos(a)*265,vy+sin(a)*265,'rgba(255,255,255,.26)',1.8)
}

// First-person foreground motion cue: pumping POV hands/watch silhouette at bottom corners
const stride=sin(time*14)
local(px+46,py+ph-24+stride*14,-.25,()=>{
 box(-26,-20,58,76,'#0b0f19',18)
 box(-14,-8,32,12,sc.acc,4)
})
local(px+pw-46,py+ph-24-stride*14,.25,()=>{
 box(-32,-20,58,76,'#0b0f19',18)
})

// Celebratory finish burst & checkmark ribbon on Beat 3
if(cut===2){
 const pop=ease((segT-.28)/.45)
 if(pop>0){
  for(let i=0;i<16;i++){
   const a=rand(i+21)*pi*2,d=(36+rand(i+51)*135)*segP
   box(vx+cos(a)*d-4,vy-20+sin(a)*d-3,8,6,i%2?'#fde047':'#fbfaf7',2)
  }
  local(vx,vy+112,0,()=>{
   c.scale(.65+.35*pop,.65+.35*pop)
   box(-88,-24,176,48,'rgba(6,16,12,.9)',24)
   c.strokeStyle='#fde047';c.lineWidth=2.4;c.beginPath();c.roundRect(-88,-24,176,48,24);c.stroke()
   text('@{t22} · @{t23}',0,6,17,'#fde047','PingFang SC',900)
  })
 }
}

// Top live HUD pill inside 9:16 screen
box(px+16,py+18,98,24,'rgba(8,11,18,.72)',12)
dot(px+30,py+30,4.5,'#e5432b')
text(sc.badge+':'+String(Math.floor(42+time*3)%60).padStart(2,'0'),px+70,py+34,11,'#fbfaf7','Menlo',800)

// Impact kinetic caption banner popping on cut entry
const capScale=1+.12*jolt
local(px+pw/2,py+104,0,()=>{
 c.scale(capScale,capScale)
 box(-128,-40,256,80,'rgba(8,11,18,.82)',16)
 c.strokeStyle=sc.acc+'aa';c.lineWidth=1.8;c.beginPath();c.roundRect(-128,-40,256,80,16);c.stroke()
 text(sc.title,0,-2,32,'#fbfaf7','PingFang SC',900)
 text(sc.sub,0,26,13,sc.acc,'PingFang SC',800)
})

// Bottom 3-segment story progress bar
for(let i=0;i<3;i++){
 const bx=px+20+i*90,fill=i<cut?1:i===cut?segP:0
 box(bx,py+ph-20,82,4.5,'rgba(255,255,255,.26)',2)
 box(bx,py+ph-20,82*fill,4.5,'#fbfaf7',2)
}

// White cut-flash on exact splice frames
if(jolt>.55){
 c.fillStyle='rgba(255,255,255,'+((jolt-.55)*.75)+')';c.fillRect(px,py,pw,ph)
}
c.restore()
```

### M33 · From a point to the cosmos

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Continuous exponential power-of-10 zoom-out: 10^0 (pixel/desk) -> 10^4 (city) -> 10^8 (orbit) -> 10^12 (galaxy)
bg(grad('#040711','#0c1326'))

// Continuous log-scale parameter z from 0.0 -> 4.15 across 0..6s
const z=4.15*ease(time/5.65)+.12*clamp((time-5.2)/.8)
const cx=480,cy=264

// Deep starfield intensifying smoothly as camera leaves atmosphere (z > 1.4)
const starVis=clamp((z-1.0)/1.4)
if(starVis>0){
 for(let i=0;i<210;i++){
  const a=rand(i+7)*pi*2
  const rBase=.08+rand(i+31)*.92
  const dist=rBase*540*(.68+.32*clamp((z-1.2)/2.8))
  const sx=cx+cos(a+time*.018)*dist,sy=cy+sin(a+time*.018)*dist*.62
  const sr=(.6+rand(i+83)*1.8)*starVis*(.65+.35*sin(time*3+i))
  dot(sx,sy,sr,i%11===0?'#fbbf24':i%5===0?'#93c5fd':'rgba(255,255,255,.8)')
 }
}

// Helper: logarithmic layer scale & fade window centered at zCenter
function scaleLayer(zCenter,span,drawFn){
 const dz=z-zCenter
 const sc=Math.pow(2.45,-dz)
 const fadeIn=clamp((z-(zCenter-span))/.75)
 const fadeOut=clamp((zCenter+span*1.25-z)/.85)
 const alpha=fadeIn*fadeOut
 if(alpha<=.01||sc<.02||sc>14)return
 c.save()
 c.globalAlpha=alpha
 c.translate(cx,cy);c.scale(sc,sc)
 drawFn(alpha,sc)
 c.restore()
}

// LAYER 4 (z=3.7): Grand Spiral Galaxy Cosmos (iconic hero poster at t=4.6s, z~3.7)
scaleLayer(3.65,1.85,()=>{
 shade(0,0,340,'#1e3a8a66')
 shade(0,0,185,'#e5432b55')
 shade(0,0,92,'#fbbf2477')
 // 4 logarithmic spiral galaxy arms
 for(let arm=0;arm<4;arm++){
  const baseA=arm*pi/2+time*.08
  for(let k=0;k<84;k++){
   const f=k/84,r=22+f*295
   const ang=baseA+f*3.45+(rand(arm*97+k)-.5)*.38
   const gx=cos(ang)*r,gy=sin(ang)*r*.58
   const sz=(3.1-f*1.8)*(0.7+0.65*rand(k+arm*31))
   dot(gx,gy,sz,k%4===0?'#fbbf24':k%3===0?'#93c5fd':'#f8fafc')
  }
 }
 // Crisp galactic orbital measurement ellipses
 c.save();c.scale(1,.58)
 ring(0,0,145,'rgba(147,197,253,.32)',1.3)
 ring(0,0,248,'rgba(251,191,36,.36)',1.4)
 ring(0,0,342,'rgba(229,67,43,.28)',1.2)
 c.restore()
 // Outer galaxy satellite clusters
 for(let i=0;i<6;i++){
  const a=i*pi/3+time*.12,px=cos(a)*248,py=sin(a)*248*.58
  dot(px,py,5.5,'#fbbf24');ring(px,py,12,'rgba(251,191,36,.45)',1.1)
 }
})

// LAYER 3 (z=2.45): Planetary System & Orbital Ring Array (dominant around t=2.8..3.8s)
scaleLayer(2.5,1.35,()=>{
 shade(0,0,175,'#2563eb44')
 // Concentric gold & blue orbital tracks
 const orbits=[88,146,214]
 orbits.forEach((or,i)=>{
  ring(0,0,or,i===1?'rgba(251,191,36,.48)':'rgba(147,197,253,.3)',1.5)
  const a=time*(.55-i*.14)+i*2.1
  const px=cos(a)*or,py=sin(a)*or
  dot(px,py,7.5-i*1.2,i===0?'#38bdf8':i===1?'#fbbf24':'#e5432b')
  if(i===1)ring(px,py,14,'rgba(251,191,36,.4)',1.2)
 })
 // Central pale blue planet with stylized continent bands & atmospheric rim
 const pGrad=c.createRadialGradient(-18,-18,6,0,0,58)
 pGrad.addColorStop(0,'#60a5fa');pGrad.addColorStop(.55,'#2563eb');pGrad.addColorStop(1,'#0f2454')
 dot(0,0,56,pGrad)
 // Stylized glowing land networks on planet
 c.save();c.beginPath();c.arc(0,0,56,0,pi*2);c.clip()
 path('M-34 -18Q-10 -30 14 -14Q26 2 8 18Q-16 24 -30 4Z','rgba(52,211,153,.35)')
 path('M18 -34Q42 -22 38 6Q24 14 14 -8Z','rgba(52,211,153,.3)')
 c.restore()
 ring(0,0,58,'rgba(147,197,253,.65)',2)
})

// LAYER 2 (z=1.3): City-Block Fiber Network Grid (dominant around t=2.0..2.5s)
scaleLayer(1.35,1.25,()=>{
 // Glowing architectural grid blocks radiating around central studio
 for(let gx=-4;gx<=4;gx++){
  for(let gy=-3;gy<=3;gy++){
   if(gx===0&&gy===0)continue
   const bx=gx*78-30,by=gy*62-22
   const dist=Math.hypot(gx,gy)
   const act=clamp(1-dist/5.2)
   box(bx,by,60,44,'rgba(30,48,84,'+(.25+.45*act)+')',6)
   c.strokeStyle='rgba(56,189,248,'+(.18+.35*act)+')';c.lineWidth=1.2
   c.beginPath();c.roundRect(bx,by,60,44,6);c.stroke()
   if((gx+gy)%2===0)dot(bx+30,by+22,3,'#fbbf24')
  }
 }
 // Luminous fiber arteries converging on center
 for(let i=0;i<8;i++){
  const a=i*pi/4
  line(0,0,cos(a)*320,sin(a)*240,'rgba(229,67,43,.32)',1.8)
  const pulseD=((time*130+i*42)%280)
  dot(cos(a)*pulseD,sin(a)*pulseD*.75,4,'#fbbf24')
 }
})

// LAYER 1 (z=0.35): Single-Tool Studio Canvas Window (dominant around t=0.8s)
scaleLayer(.35,1.15,()=>{
 const bloom=ease(time/.75)
 c.scale(.25+.75*bloom,.25+.75*bloom)
 box(-196,-122,392,244,'#121b30',16)
 c.strokeStyle='#38bdf8';c.lineWidth=2.5;c.beginPath();c.roundRect(-196,-122,392,244,16);c.stroke()
 // Window top chrome
 box(-180,-106,360,28,'#1c2945',7)
 dot(-164,-92,5,'#e5432b');dot(-148,-92,5,'#fbbf24');dot(-132,-92,5,'#34d399')
 // Left code column & right preview modules
 box(-180,-66,148,170,'#172238',10)
 for(let k=0;k<6;k++){
  box(-164,-48+k*24,62+rand(k+9)*56,8,k===1?'#e5432b':k===3?'#38bdf8':'#475569',4)
 }
 box(-18,-66,198,96,'#1e2d4a',10)
 // Live curve inside workspace canvas
 c.beginPath()
 for(let k=0;k<=24;k++){
  const lx=-4+k*7.2,ly=-18+sin(k*.45+time*4)*22
  k?c.lineTo(lx,ly):c.moveTo(lx,ly)
 }
 c.strokeStyle='#fbbf24';c.lineWidth=2.8;c.stroke()
 box(-18,44,94,60,'#e5432b',10)
 box(86,44,94,60,'#2563eb',10)
})

// Persistent glowing origin point always visible at exact center
const dotGlow=4+3*sin(time*5)
shade(cx,cy,26,'#ffffffaa')
dot(cx,cy,dotGlow,'#fbfaf7')

// Beat 3 onward push-in beacon ring at t > 4.9s signaling next destination
const pushEnd=phase(4.8,5.9)
if(pushEnd>0){
 ring(cx,cy,18+pushEnd*195,'rgba(251,191,36,'+(.85*(1-pushEnd*.45))+')',2.5)
 ring(cx,cy,8+pushEnd*110,'rgba(229,67,43,'+(.7*(1-pushEnd*.3))+')',1.8)
}

// Left vertical logarithmic power-of-10 ruler (authentic scientific scale indicator)
const expNum=(z*5.1).toFixed(1)
box(38,94,86,340,'rgba(10,16,30,.82)',12)
c.strokeStyle='rgba(148,163,184,.2)';c.lineWidth=1.2;c.beginPath();c.roundRect(38,94,86,340,12);c.stroke()
for(let k=0;k<=7;k++){
 const ty=406-k*42
 line(50,ty,k%2===0?72:62,ty,'rgba(255,255,255,.32)',1.2)
 if(k%2===0){
  c.textAlign='left';c.fillStyle='#94a3b8';c.font='600 10px "Menlo"'
  c.fillText('10^'+(k*3),78,ty+4)
 }
}
const markY=406-(z/4.27)*294
box(44,markY-11,74,22,'#e5432b',5)
c.textAlign='center'
text('10^'+expNum,81,markY+4,11,'#fbfaf7','Menlo',800)

// Right-top live scale stage name
const stageName=z<1.05?'@{t1}':z<2.05?'@{t2}':z<3.15?'@{t3}':'@{t4}'
box(752,36,166,34,'rgba(10,16,30,.82)',17)
c.strokeStyle='rgba(251,191,36,.45)';c.lineWidth=1.2;c.beginPath();c.roundRect(752,36,166,34,17);c.stroke()
text(stageName,835,58,13,'#fbbf24','PingFang SC',700)

// Bottom closing editorial sentence revealing gracefully across Beat 3
const thesisP=phase(3.4,4.5)
c.save();c.globalAlpha=.35+.65*thesisP
text('@{t5}',480,498+10*(1-thesisP),23,'#fbfaf7','PingFang SC',800)
c.restore()
```

### M34 · News roundup

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Crisp Swiss broadcast newsroom rundown — warm editorial paper + vermilion breaking masthead
bg('#f5f2eb')
for(let y=104;y<478;y+=28)line(0,y,960,y,'rgba(27,27,27,.035)',1)

// Active story index switching across all 3 acts (0: 0..1.9s, 1: 1.9..3.6s, 2: 3.6..6.0s)
const act=time<1.95?0:time<3.6?1:2
const actT=act===0?time:act===1?time-1.95:time-3.6
const actP=ease(actT/.65)

// Top broadcast masthead bar
box(0,0,960,78,'#161922')
box(0,0,152,78,'#e5432b')
const pulse=.4+.6*Math.abs(sin(time*4.5))
c.globalAlpha=pulse;dot(28,39,5.5,'#fbfaf7');c.globalAlpha=1
c.textAlign='left'
c.fillStyle='#fbfaf7';c.font='900 18px "Menlo"';c.fillText('NEWS / 24',44,45)
c.font='800 24px "PingFang SC"';c.fillText('@{t1} · @{t2}',176,47)
c.textAlign='right'
c.fillStyle='#cbd5e1';c.font='700 14px "Menlo"'
c.fillText('20:04:'+String(12+Math.floor(time)).padStart(2,'0')+' · CST',926,45)
c.textAlign='center'

// Three structured rundown items on the left column
const items=[
 {num:'01',tag:'@{t3}',title:'@{t4} 0.3 @{t5}',
  sub:'@{t6}',metric:'0.3s',col:'#e5432b'},
 {num:'02',tag:'@{t7}',title:'@{t8} 5 @{t9}',
  sub:'@{t10} 600 @{t11}',metric:'600km',col:'#2563eb'},
 {num:'03',tag:'@{t12}',title:'@{t13} 3D @{t14}',
  sub:'@{t15}',metric:'4K 3D',col:'#0f8a52'},
]

items.forEach((it,i)=>{
 const enter=phase(.15+i*.25,.75+i*.25)
 const isFocus=i===act
 const y=102+i*120,x=40-(1-enter)*54,w=516,h=104
 c.save();c.globalAlpha=enter
 // Card surface & active elevation shadow
 if(isFocus){
  c.shadowColor='rgba(22,25,34,.14)';c.shadowBlur=18;c.shadowOffsetY=6
 }
 box(x,y,w,h,isFocus?'#ffffff':'#ece9e0',10)
 c.shadowColor='transparent'
 c.strokeStyle=isFocus?it.col:'rgba(22,25,34,.12)';c.lineWidth=isFocus?2.4:1.1
 c.beginPath();c.roundRect(x,y,w,h,10);c.stroke()
 // Left number block
 box(x+14,y+16,52,72,isFocus?it.col:'#262b38',8)
 text(it.num,x+40,y+59,24,'#fbfaf7','Menlo',900)
 // Category pill + headline + plain-language user takeaway
 box(x+80,y+16,74,22,isFocus?it.col+'1f':'rgba(22,25,34,.08)',5)
 text(it.tag,x+117,y+31,11,isFocus?it.col:'#4b5563','PingFang SC',800)
 // Status check badge for already covered items
 if(i<act){
  box(x+w-88,y+16,72,22,'rgba(15,138,82,.14)',5)
  text('@{t16}',x+w-52,y+31,11,'#0f8a52','PingFang SC',800)
 }else if(isFocus){
  box(x+w-88,y+16,72,22,it.col,5)
  text('@{t17}',x+w-52,y+31,11,'#fbfaf7','PingFang SC',800)
 }
 c.textAlign='left'
 c.fillStyle=isFocus?'#111827':'#374151';c.font='800 19px "PingFang SC"'
 c.fillText(it.title,x+80,y+60)
 c.fillStyle='#5c6270';c.font='500 13px "PingFang SC"'
 c.fillText(it.sub,x+80,y+86)
 c.textAlign='center'
 c.restore()
})

// Right-column Live Visual Feature Monitor adapting to each story!
const mx=580,my=102,mw=342,mh=344
box(mx,my,mw,mh,'#161922',12)
box(mx,my,mw,6,items[act].col,[12,12,0,0])
c.textAlign='left'
c.fillStyle=items[act].col;c.font='800 12px "Menlo"'
c.fillText('FOCUS 0'+(act+1)+' // LIVE BRIEF',mx+22,my+36)
c.fillStyle='#fbfaf7';c.font='800 20px "PingFang SC"'
c.fillText(act===0?'@{t18}':act===1?'@{t19}':'@{t20}',mx+22,my+66)
c.textAlign='center'

// Monitor interior animated data visualization per act
c.save()
c.beginPath();c.roundRect(mx+18,my+84,mw-36,204,10);c.clip()
box(mx+18,my+84,mw-36,204,'#1e2330',10)

if(act===0){
 // Act 1: Live acoustic speech waveform + latency drop bar (2.4s -> 0.3s)
 for(let k=0;k<22;k++){
  const bh=10+36*Math.abs(sin(time*7+k*.55))*actP
  box(mx+40+k*12,my+148-bh/2,7,bh,k%3===0?'#e5432b':'#94a3b8',3)
 }
 c.textAlign='left'
 c.fillStyle='#94a3b8';c.font='600 12px "PingFang SC"';c.fillText('@{t21}',mx+36,my+214)
 box(mx+112,my+202,168,14,'#334155',7)
 c.fillStyle='#cbd5e1';c.font='700 11px "Menlo"';c.fillText('2.4s',mx+286,my+213)
 c.fillStyle='#fbfaf7';c.font='700 12px "PingFang SC"';c.fillText('@{t22}',mx+36,my+250)
 box(mx+112,my+238,24+144*(1-actP*.84),14,'#e5432b',7)
 c.fillStyle='#e5432b';c.font='800 12px "Menlo"';c.fillText((2.4-2.1*actP).toFixed(1)+'s',mx+266,my+249)
 c.textAlign='center'
}else if(act===1){
 // Act 2: Solid-state battery charge curve climbing cleanly to 600 km
 for(let g=0;g<4;g++)line(mx+38,my+114+g*42,mx+304,my+114+g*42,'rgba(255,255,255,.07)',1)
 c.beginPath()
 const pts=26
 for(let k=0;k<=pts;k++){
  const f=k/pts,px=mx+42+f*256*actP,py=my+254-Math.pow(f,.58)*128*actP
  k?c.lineTo(px,py):c.moveTo(px,py)
 }
 c.strokeStyle='#38bdf8';c.lineWidth=4;c.stroke()
 const tipX=mx+42+256*actP,tipY=my+254-128*actP
 dot(tipX,tipY,7,'#fbfaf7');dot(tipX,tipY,4,'#2563eb')
 c.textAlign='left'
 c.fillStyle='#fbfaf7';c.font='900 32px "Menlo"';c.fillText(Math.round(600*actP)+' km',mx+42,my+132)
 c.fillStyle='#93c5fd';c.font='700 12px "PingFang SC"';c.fillText('5 @{t23}',mx+42,my+154)
 c.textAlign='center'
}else{
 // Act 3: Rotating 2.5D isometric lightfield prism + user satisfaction donut
 const rot=time*1.25
 const rX=mx+118,rY=my+186
 for(let layer=-1;layer<=1;layer++){
  const oy=layer*20*actP
  const pts2=[]
  for(let k=0;k<4;k++){
   const a=rot+k*pi/2
   pts2.push([rX+cos(a)*56,rY+oy+sin(a)*26])
  }
  c.beginPath()
  pts2.forEach(([px,py],idx)=>idx?c.lineTo(px,py):c.moveTo(px,py))
  c.closePath()
  c.fillStyle=layer===0?'rgba(16,185,129,.28)':'rgba(56,189,248,.16)';c.fill()
  c.strokeStyle=layer===0?'#34d399':'#93c5fd';c.lineWidth=2;c.stroke()
 }
 // Live satisfaction gauge on right side of monitor
 const pct=Math.round((72+16*ease(actT/1.8))*clamp(actP*1.2))
 ring(mx+248,my+184,42,'rgba(255,255,255,.12)',8)
 ring(mx+248,my+184,42,'#10b981',8,-pi/2,-pi/2+pi*2*(pct/100))
 text(pct+'%',mx+248,my+190,22,'#fbfaf7','Menlo',900)
 text('@{t24}',mx+248,my+248,11,'#94a3b8','PingFang SC',600)
}
c.restore()

// Monitor footer takeaway badge
box(mx+20,my+300,mw-40,30,'rgba(255,255,255,.08)',8)
text('@{t25} · '+items[act].metric+' @{t26}',mx+mw/2,my+320,13,'#fbfaf7','PingFang SC',700)

// Bottom continuous breaking news ticker moving smoothly across 0..6s
box(0,484,960,56,'#161922')
box(0,484,132,56,'#e5432b')
text('@{t27}',66,518,16,'#fbfaf7','PingFang SC',800)
c.save();c.beginPath();c.rect(132,484,828,56);c.clip()
const tickX=960-((time*155)%1620)
c.textAlign='left';c.fillStyle='#e2e8f0';c.font='600 15px "PingFang SC"'
c.fillText('● @{t28} 0.3 @{t29}    ● @{t30} 24 @{t31}    ● @{t13} 3D @{t32}    ● @{t33}',tickX,518)
c.restore();c.textAlign='center'
```

### M35 · Temporal offsets

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Archival chronophotography motion plate — warm linen paper + articulated runner echoes converging
bg(grad('#ede6d7','#dfd5c0'))
noise(750,'#5d4e3818')

// Subtle darkroom edge vignette
const vig=c.createRadialGradient(480,260,240,480,260,560)
vig.addColorStop(0,'rgba(40,30,18,0)');vig.addColorStop(1,'rgba(40,30,18,.14)')
bg(vig)

// Photogrammetry calibration grid & ground track datum
for(let x=64;x<=896;x+=64)line(x,76,x,430,'rgba(27,27,27,.07)',1)
for(let y=110;y<=410;y+=60)line(48,y,912,y,'rgba(27,27,27,.07)',1)
line(44,424,916,424,'#1b1b1b',2.4)

// Archival studio top plate stamps (domain-authentic photographic metadata, zero style meta-labels)
c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 22px "PingFang SC"';c.fillText('@{t1}',52,50)
c.fillStyle='#6d6253';c.font='600 11px "Menlo"';c.fillText('PLATE NO. 04  ·  SHUTTER 1/1000s  ·  INTERVAL 90ms',52,70)
c.textAlign='center'

// 3-act temporal mechanics:
// Beat 1 (0..2.1s): runner advances & exposures fan out (count rises 2 -> 10)
// Beat 2 (2.1..3.8s): full 10-exposure fan glides across plate with velocity curve
// Beat 3 (3.8..6.0s): trailing echoes telescope rapidly into lead figure -> unified pose at 5.5s
const advance=phase(0,5.3)
const leadX=196+572*advance
const gather=phase(3.3,5.45)
const spread=1-gather*.94
const visibleExposures=Math.min(10,Math.floor(2+phase(0,2.2)*8.5))

// Draw parabolic head & hip trajectory curves behind silhouettes
c.save()
c.beginPath()
for(let k=0;k<=72;k++){
 const f=k/72,px=130+f*(leadX-130)
 const gait=f*pi*4.5
 const py=218-Math.abs(sin(gait))*28
 k?c.lineTo(px,py):c.moveTo(px,py)
}
c.strokeStyle='rgba(229,67,43,'+(.65*(1-gather*.3))+')';c.lineWidth=2.2;c.setLineDash([6,5]);c.stroke()
// Secondary foot-strike arc
c.beginPath()
for(let k=0;k<=72;k++){
 const f=k/72,px=130+f*(leadX-130)
 const py=412-Math.abs(sin(f*pi*4.5+1.1))*36
 k?c.lineTo(px,py):c.moveTo(px,py)
}
c.strokeStyle='rgba(44,74,104,.28)';c.lineWidth=1.4;c.setLineDash([3,5]);c.stroke()
c.restore()

// Articulated anatomical runner silhouette helper (2-joint legs & arms, leaning athletic torso)
function drawRunner(rx,phaseVal,col,headCol,alpha,showPin){
 const lift=Math.abs(sin(phaseVal))*26
 const hipY=316-lift
 const lean=.24+.06*sin(phaseVal*2)
 c.save()
 c.globalAlpha=alpha
 c.translate(rx,hipY)
 // Two-joint articulated limbs (back leg & arm first, then torso, then front leg & arm)
 function limb(hipX,hipY0,a1,len1,a2,len2,w1,w2,cLimb){
  const jx=hipX+sin(a1)*len1,jy=hipY0+cos(a1)*len1
  const fx=jx+sin(a1+a2)*len2,fy=jy+cos(a1+a2)*len2
  c.lineCap='round';c.strokeStyle=cLimb
  c.lineWidth=w1;c.beginPath();c.moveTo(hipX,hipY0);c.lineTo(jx,jy);c.stroke()
  c.lineWidth=w2;c.beginPath();c.moveTo(jx,jy);c.lineTo(fx,fy);c.stroke()
  dot(jx,jy,w2*.52,cLimb)
  return [fx,fy]
 }
 const stride=sin(phaseVal)
 const shX=sin(lean)*64,shY=-cos(lean)*64
 // Back leg & back arm
 limb(-4,6,-stride*.85,52,Math.max(.12,stride*.75+.45),48,13,10,col)
 limb(shX-4,shY+8,stride*.8,36,-1.15-.3*stride,32,9,7.5,col)
 // Sculpted tapered athletic torso
 c.save();c.rotate(lean)
 path('M-16 12L-20 -58Q0 -70 20 -58L14 12Q0 20 -16 12Z',col)
 c.restore()
 // Front leg & front arm
 const foot=limb(4,6,stride*.85,52,Math.max(.12,-stride*.75+.45),48,14,10.5,col)
 limb(shX+4,shY+8,-stride*.85,36,-1.15+.3*stride,32,9.5,8,col)
 // Head & sprint headband / hair silhouette
 const hx=shX+sin(lean)*24,hy=shY-cos(lean)*24
 dot(hx,hy,17.5,headCol)
 path('M'+(hx-14)+' '+(hy-6)+'Q'+(hx-28)+' '+(hy-14)+' '+(hx-34)+' '+(hy-4)+'Q'+(hx-22)+' '+(hy+2)+' '+(hx-12)+' '+(hy-2)+'Z',headCol)
 // Joint telemetry pin on ghost exposures
 if(showPin){
  dot(hx,hy-24,3.2,'#e5432b')
  line(0,0,foot[0],foot[1],'rgba(229,67,43,.22)',1)
 }
 // Ground contact tick shadow
 c.globalAlpha=alpha*.2
 c.beginPath();c.ellipse(0,424-hipY,28-lift*.25,5,0,0,pi*2);c.fillStyle='#1b1b1b';c.fill()
 c.restore()
}

// Render stroboscopic echoes from oldest (faintest slate) to lead silhouette (solid obsidian + vermilion head)
const total=10
for(let i=total-visibleExposures;i<total;i++){
 const rev=total-1-i
 const isLead=i===total-1
 const ex=leadX-rev*58*spread
 if(ex<74)continue
 const ph=time*5.6-rev*.62*spread
 const alpha=isLead?1:(.13+.072*i)*(1-gather*.55)
 const bodyCol=isLead?'#181c24':'#385570'
 const headCol=isLead?'#e5432b':'#4c6c8a'
 // Faint vertical shutter flash rule on newest echoes
 if(!isLead&&spread>.2){
  line(ex,96,ex,424,'rgba(27,27,27,.05)',1)
 }
 drawRunner(ex,ph,bodyCol,headCol,alpha,!isLead&&spread>.25&&i%2===0)
}

// Convergence shockwave & peak-stride callout on Beat 3
const unite=phase(3.6,5.3)
if(unite>0){
 const pulseR=44+54*(1-unite*.5)+sin(time*8)*4
 ring(leadX,310,pulseR,'rgba(229,67,43,'+(.72*unite)+')',2.4)
 ring(leadX,310,pulseR+18,'rgba(27,27,27,'+(.22*unite)+')',1.2)
 // Crisp callout box pinned cleanly to upper-left of converged lead figure
 const cxBox=Math.min(520,leadX-242)
 c.save();c.globalAlpha=unite
 line(leadX-20,236,cxBox+186,154,'#e5432b',1.8);dot(leadX-20,236,4.5,'#e5432b')
 box(cxBox,118,192,58,'#181c24',8)
 c.textAlign='left'
 c.fillStyle='#e5432b';c.font='800 11px "Menlo"';c.fillText('PEAK VELOCITY · 9.4 m/s',cxBox+14,139)
 c.fillStyle='#fbfaf7';c.font='800 15px "PingFang SC"';c.fillText('@{t2} 2.18 @{t3} · @{t4}',cxBox+14,161)
 c.textAlign='center'
 c.restore()
}

// Bottom millisecond exposure ruler & dynamic timeline cursor
for(let i=0;i<9;i++){
 const tx=86+i*98
 line(tx,424,tx,438,'#1b1b1b',1.6)
 text('+'+(i*90)+'ms',tx,456,11,'#5e5548','Menlo',700)
}
// Moving red index needle tracking lead figure X
path('M'+leadX+' 424L'+(leadX-7)+' 436H'+(leadX+7)+'Z','#e5432b')

// Top-right exposure phase status pill
box(728,36,184,32,'#181c24',6)
text(unite>.65?'@{t5} · 10→1':'@{t6} · '+String(visibleExposures).padStart(2,'0')+' @{t7}',820,57,12,unite>.65?'#e5432b':'#fbfaf7','PingFang SC',800)
```

### M36 · Breaking the frame

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Editorial frame-breaking gallery illusion — poster on warm plaster wall + crimson orb shattering right border
const wallG=c.createRadialGradient(540,240,60,480,270,580)
wallG.addColorStop(0,'#f2ddd4');wallG.addColorStop(.65,'#e8cbc0');wallG.addColorStop(1,'#d6b2a6')
bg(wallG)
noise(650,'#7a4d4214')

// Beat timings:
// Beat 1 (0..1.8s): tension buildup inside intact frame (orb leans & pulses against right border)
// Beat 2 (1.8..3.7s): explosive border crack & orb launching outside right frame
// Beat 3 (3.7..6.0s): triumphant exterior hover, deep 3D wall shadow, drifting shards & right-side thesis reveal
const tense=phase(.2,1.65)
const brk=phase(1.65,3.85)
const shat=phase(2.15,4.1)
const post=phase(3.4,4.9)

// Micro camera recoil on impact moment (~t=2.2s)
const impactJolt=Math.exp(-Math.pow((time-2.25)/.18,2))
const camShakeX=sin(time*68)*6*impactJolt,camShakeY=cos(time*54)*4*impactJolt
c.save()
c.translate(camShakeX,camShakeY)

// Framed Swiss typographic poster mounted on gallery wall
const fx=132,fy=68,fw=448,fh=404
// Multi-layer gallery drop shadow
box(fx+18,fy+22,fw,fh,'rgba(44,24,18,.16)',3)
box(fx+6,fy+8,fw,fh,'rgba(44,24,18,.1)',3)
// Warm cotton poster stock
box(fx,fy,fw,fh,'#fbf9f4',2)

// Clipped poster interior layout (Swiss grid + authentic editorial poster typography)
c.save()
c.beginPath();c.rect(fx+6,fy+6,fw-12,fh-12);c.clip()
for(let x=fx+44;x<fx+fw;x+=44)line(x,fy+14,x,fy+fh-14,'rgba(27,27,27,.055)',1)
for(let y=fy+44;y<fy+fh;y+=44)line(fx+14,y,fx+fw-14,y,'rgba(27,27,27,.055)',1)

// Subtle warm halftone field in lower-left of poster
for(let ix=0;ix<8;ix++)for(let iy=0;iy<5;iy++){
 dot(fx+36+ix*18,fy+288+iy*18,1.8,'rgba(27,27,27,.12)')
}

c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 12px "Menlo"';c.fillText('EDITION 09  /  2026',fx+28,fy+42)
c.font='900 46px "PingFang SC"';c.fillText('@{t1}',fx+26,fy+112)
c.fillStyle='#78716c';c.font='600 15px "PingFang SC"';c.fillText('@{t2} · @{t3} · @{t4}',fx+28,fy+146)
line(fx+28,fy+170,fx+232,fy+170,'#1b1b1b',2)
c.fillStyle='#57534e';c.font='600 12px "PingFang SC"'
c.fillText('01  @{t5}',fx+28,fy+342)
c.fillText('02  @{t6}',fx+28,fy+364)
c.fillStyle='#a8a29e';c.font='700 11px "Menlo"';c.fillText('LIMIT 448 × 404 MM',fx+28,fy+388)
c.textAlign='center'

// Interior crimson velocity ribbons originating inside the poster
if(brk>.05){
 for(let i=0;i<5;i++){
  const ry=232+i*22
  line(fx+196,ry,fx+fw+20,ry,'rgba(229,67,43,'+(.22+.12*(i===2?1:0))+')',i===2?5:2.5)
 }
}
c.restore()

// Heavy obsidian poster frame border — right side physically tears open on impact!
const tearTop=fy+130-shat*56,tearBot=fy+276+shat*54
c.strokeStyle='#18181b';c.lineWidth=14;c.lineJoin='miter'
c.beginPath()
c.moveTo(fx+fw,tearTop);c.lineTo(fx+fw,fy);c.lineTo(fx,fy)
c.lineTo(fx,fy+fh);c.lineTo(fx+fw,fy+fh);c.lineTo(fx+fw,tearBot)
c.stroke()

// Stress cracks on right border just before breakthrough
if(tense>.4&&shat<.2){
 const crA=(tense-.4)*1.6*(1-shat*5)
 c.strokeStyle='rgba(229,67,43,'+clamp(crA)+')';c.lineWidth=2.5
 line(fx+fw-14,270,fx+fw+12,254,'rgba(229,67,43,'+clamp(crA)+')',2.5)
 line(fx+fw-10,274,fx+fw+14,290,'rgba(229,67,43,'+clamp(crA)+')',2.2)
}

// Radiating Swiss impact burst lines at the exact breach seam
if(shat>0){
 const rayLen=42+64*shat
 for(let i=0;i<14;i++){
  const a=-pi*.52+(i/13)*pi*1.04
  const r0=44+14*shat,r1=r0+rayLen*(.5+.5*rand(i+88))
  c.globalAlpha=.85-shat*.35
  line(fx+fw+cos(a)*r0,270+sin(a)*r0,fx+fw+cos(a)*r1,270+sin(a)*r1,i%3===0?'#e5432b':'#18181b',2.2)
 }
 c.globalAlpha=1
}

// Shattered obsidian & vermilion border splinters flying outward & drifting gently through Beat 3
if(shat>0){
 const drift=1+phase(3.8,6.0)*.22
 const shards=[
  {dx:68,dy:-114,w:28,h:12,r:.7,col:'#18181b'},
  {dx:128,dy:-68,w:20,h:14,r:1.3,col:'#e5432b'},
  {dx:96,dy:104,w:26,h:11,r:-.85,col:'#18181b'},
  {dx:148,dy:54,w:18,h:12,r:-1.4,col:'#18181b'},
  {dx:52,dy:-146,w:14,h:14,r:.95,col:'#e5432b'},
  {dx:74,dy:138,w:20,h:10,r:-.6,col:'#18181b'},
  {dx:186,dy:-18,w:12,h:12,r:1.8,col:'#e5432b'},
 ]
 shards.forEach((s,i)=>{
  const sx=fx+fw+s.dx*shat*drift,sy=270+s.dy*shat*drift+sin(time*2.5+i)*4*post
  local(sx,sy,s.r*shat+time*.25*(i%2?1:-1),()=>{
   box(-s.w/2+5,-s.h/2+7,s.w,s.h,'rgba(44,24,18,.15)',2)
   box(-s.w/2,-s.h/2,s.w,s.h,s.col,2)
  })
 })
}

// Hero 3D-shaded vermilion sphere physically bursting out of the frame!
// Beat 1: winds up slightly left then presses against border; Beat 2: launches right; Beat 3: hovers freely outside
const windUp=-18*sin(tense*pi)
const hoverY=sin(time*2.8)*9*post
const bx=386+windUp+338*brk+18*sin(post*pi*.5)
const by=272-18*sin(brk*pi)+hoverY
const bRad=88+8*brk

// Exterior velocity ribbon bridging inside-poster to outside-wall
if(brk>.12){
 for(let i=0;i<3;i++){
  const sy=by-26+i*26
  const gTrail=c.createLinearGradient(bx-240,sy,bx-bRad*.8,sy)
  gTrail.addColorStop(0,'rgba(229,67,43,0)');gTrail.addColorStop(1,'rgba(229,67,43,.45)')
  line(bx-220*brk,sy,bx-bRad*.7,sy,gTrail,i===1?6:3)
 }
}

// Dynamic wall drop shadow that grows deeper & further offset as orb lifts off the poster plane!
const shOffX=12+24*brk,shOffY=14+30*brk
const shGrad=c.createRadialGradient(bx+shOffX,by+shOffY,12,bx+shOffX,by+shOffY,bRad*1.12)
shGrad.addColorStop(0,'rgba(44,20,14,.32)');shGrad.addColorStop(.68,'rgba(44,20,14,.16)');shGrad.addColorStop(1,'rgba(44,20,14,0)')
dot(bx+shOffX,by+shOffY,bRad*1.12,shGrad)

// Sculpted 3D vermilion sphere with warm studio key & cool rim reflection
const orbG=c.createRadialGradient(bx-bRad*.34,by-bRad*.36,bRad*.08,bx,by,bRad*1.04)
orbG.addColorStop(0,'#ffaa8a');orbG.addColorStop(.38,'#e8492e');orbG.addColorStop(.84,'#b32614');orbG.addColorStop(1,'#7a180d')
dot(bx,by,bRad,orbG)
// Crisp specular crescent & subtle equatorial orbiting ring proving spatial depth
ring(bx,by,bRad-4,'rgba(255,244,230,.36)',2.5,-pi*.82,-pi*.25)
c.save()
c.translate(bx,by);c.rotate(-.28+time*.18);c.scale(1,.32)
ring(0,0,bRad+20,'rgba(24,24,27,'+(.55*brk)+')',2.5,0,pi*1.3)
c.restore()

// Editorial thesis card appearing cleanly on the open gallery wall outside the broken frame
if(post>0){
 c.save();c.globalAlpha=post
 const cyCard=386+(1-post)*18
 box(614,cyCard,288,78,'#18181b',10)
 box(614,cyCard,8,78,'#e5432b',[10,0,0,10])
 c.textAlign='left'
 c.fillStyle='#fbfaf7';c.font='800 24px "PingFang SC"';c.fillText('@{t7}',638,cyCard+37)
 c.fillStyle='#f8a694';c.font='600 13px "PingFang SC"';c.fillText('@{t8}',638,cyCard+61)
 c.textAlign='center'
 c.restore()
}

c.restore()
```

### M37 · Logo assembly

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Cinematic brand intro/outro reveal — sculpted geometric shutter blades converging into precision emblem
bg(grad('#080c15','#111a2c'))

const cx=480,cy=212
const guideIn=phase(0,.75)
const guideFade=1-phase(3.0,4.5)*.68
const lockP=phase(2.2,3.45)
const sheenP=phase(3.25,4.45)
const sheen2=phase(4.75,5.85)
const wordP=phase(2.85,4.15)

// Ambient radial studio bloom rising smoothly as emblem locks
shade(cx,cy,280*lockP+90,'#e5432b3d')
shade(cx,cy,220*guideIn+60,'#3b82f62b')

// Architectural golden-ratio compass circles & animated sweeping calibration arcs
c.save()
c.globalAlpha=guideIn*guideFade
ring(cx,cy,164,'rgba(226,232,240,.16)',1.1)
ring(cx,cy,116,'rgba(226,232,240,.22)',1.3)
ring(cx,cy,56,'rgba(229,67,43,.32)',1.2)
// Sweeping luminous golden calibration arcs visible right from 0.8s
ring(cx,cy,164,'rgba(251,191,36,.45)',2,time*.9,time*.9+pi*.55)
ring(cx,cy,164,'rgba(56,189,248,.4)',1.8,time*.9+pi,time*.9+pi*1.45)
line(cx-220,cy,cx+220,cy,'rgba(226,232,240,.1)',1)
line(cx,cy-182,cx,cy+182,'rgba(226,232,240,.1)',1)
// 36 outer radial compass degree ticks
for(let i=0;i<36;i++){
 const a=i*pi*2/36+time*.04
 const r0=164,r1=i%9===0?180:i%3===0?172:168
 line(cx+cos(a)*r0,cy+sin(a)*r0,cx+cos(a)*r1,cy+sin(a)*r1,'rgba(226,232,240,.32)',i%9===0?2:1)
}
c.restore()

// Magnetic snap-target brackets flashing as blades converge into Beat 2
const snapFlash=phase(1.5,2.45)*(1-phase(2.9,3.7))
if(snapFlash>0){
 c.save();c.globalAlpha=snapFlash
 for(let i=0;i<4;i++){
  const a=i*pi/2+pi/4,r=126-14*snapFlash
  local(cx+cos(a)*r,cy+sin(a)*r,a+pi/4,()=>{
   line(-12,0,12,0,'#fbbf24',2.2);line(0,-12,0,12,'#fbbf24',2.2)
  })
 }
 c.restore()
}

// Twelve sleek tapered sculptural aperture blades spiraling along logarithmic tracks into clean ring emblem
const n=12
const settleRot=time*.07*lockP
for(let i=0;i<n;i++){
 const f=phase(.04+i*.11,1.95+i*.11)
 const ang=i*pi*2/n+(1-f)*1.38+settleRot
 const dist=54+195*Math.pow(1-f,1.25)
 const isRed=i%4===0
 const isIvory=i%2===1
 local(cx,cy,ang,()=>{
  c.globalAlpha=.25+.75*clamp(f*1.4)
  // Luminous orbital wake behind incoming geometric shard
  if(f<.96){
   const wakeG=c.createLinearGradient(dist+52,0,dist+135,0)
   wakeG.addColorStop(0,isRed?'rgba(229,67,43,.5)':'rgba(147,197,253,.35)')
   wakeG.addColorStop(1,'rgba(255,255,255,0)')
   line(dist+52,0,dist+52+84*(1-f),0,wakeG,2.4)
  }
  // Tapered angled turbine-blade shard with crisp 2-facet metallic relief
  const x=dist,w=54,h1=6,h2=15
  // Upper lit bevel facet
  path('M'+x+' '+(-h1/2)+'L'+(x+w-8)+' '+(-h2/2)+'L'+(x+w)+' 0L'+x+' 0Z',
   isRed?'#f45d43':isIvory?'#fbfaf7':'#cbd5e1')
  // Lower shadow bevel facet
  path('M'+x+' 0L'+(x+w)+' 0L'+(x+w-8)+' '+(h2/2)+'L'+x+' '+(h1/2)+'Z',
   isRed?'#b02515':isIvory?'#b8c4d6':'#64748b')
  // Razor specular edge highlight
  line(x+3,-h1/2+.5,x+w-8,-h2/2+.5,'rgba(255,255,255,.65)',1.1)
 })
}
c.globalAlpha=1

// Precision inner architectural ring & sculptural vermilion prism keystone locking in Beat 2
const coreP=phase(1.85,3.05)
if(coreP>0){
 local(cx,cy,(1-coreP)*pi*.7-settleRot*.5,()=>{
  const sc=.25+.75*coreP
  c.scale(sc,sc)
  dot(0,0,42,'#090e18')
  ring(0,0,42,'#fbfaf7',2.8)
  ring(0,0,32,'rgba(229,67,43,.5)',1.4)
  // Faceted central origami diamond prism
  path('M0 -20L20 0L0 20L-20 0Z','#e5432b')
  path('M0 -20L20 0L0 0Z','#ff9778')
  path('M0 0L-20 0L0 20Z','#9e1d10')
  dot(0,0,4,'#fbfaf7')
 })
}

// Clipped diagonal specular light-sweep gliding across the emblem facets (Beat 2->3 and Beat 3 encore)
for(const sp of [sheenP,sheen2]){
 if(sp>0&&sp<1){
  c.save()
  c.beginPath();c.arc(cx,cy,118,0,pi*2);c.clip()
  const sx=cx-200+sp*400
  const sg=c.createLinearGradient(sx-42,cy-120,sx+42,cy+120)
  sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,.55)');sg.addColorStop(1,'rgba(255,255,255,0)')
  c.fillStyle=sg;c.fillRect(cx-130,cy-130,260,260)
  c.restore()
 }
}

// Expanding crisp shockwave rings on exact emblem lock moment
const wave1=phase(2.8,4.25)
if(wave1>0&&wave1<1){
 c.save();c.globalAlpha=(1-wave1)*.85
 ring(cx,cy,112+wave1*128,'#e5432b',2.5)
 ring(cx,cy,96+wave1*162,'rgba(251,250,247,.5)',1.3)
 c.restore()
}

// Floating micro light motes & subtle horizontal studio lens flare in Beat 3
if(lockP>0){
 const flA=lockP*(.35+.35*sin(time*2.6))
 const flG=c.createLinearGradient(cx-240,cy,cx+240,cy)
 flG.addColorStop(0,'rgba(229,67,43,0)');flG.addColorStop(.5,'rgba(255,214,196,'+flA+')');flG.addColorStop(1,'rgba(229,67,43,0)')
 box(cx-240,cy-1,480,2,flG)
 for(let i=0;i<20;i++){
  const a=rand(i+301)*pi*2+time*.14
  const r=132+rand(i+341)*165+sin(time*2+i)*14
  const mx=cx+cos(a)*r,my=cy+sin(a)*r*.68
  c.globalAlpha=lockP*(.28+.55*Math.abs(sin(time*2.4+i)))
  dot(mx,my,1.7+rand(i+381)*1.9,i%3===0?'#fbbf24':'#fbfaf7')
 }
 c.globalAlpha=1
}

// Brand wordmark & subtitle reveal beneath emblem with crisp letter-by-letter glide & sheen
if(wordP>0){
 const letters=['C','U','T','R','O','O','M']
 letters.forEach((ch,i)=>{
  const lf=phase(2.9+i*.09,3.7+i*.09)
  c.save();c.globalAlpha=lf
  const lx=480+(i-3)*44
  const ly=394+16*(1-lf)
  text(ch,lx,ly,44,'#fbfaf7','Helvetica Neue',800)
  c.restore()
 })
 const ruleW=164*phase(3.25,4.25)
 box(480-ruleW,415,ruleW*2,2.5,'#e5432b',2)
 const subP=phase(3.55,4.45)
 c.save();c.globalAlpha=subP
 text('@{t1} @{t2} @{t3} @{t4} @{t5} @{t6}',480,452+8*(1-subP),15,'#cbd5e1','PingFang SC',600)
 c.restore()
}
```

### M38 · Continuous transformation

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Continuous single-shape spring morph triggered by real cursor clicks + seamless loop-back
bg(grad('#f9f6ee','#efeae0'))

// Subtle architectural studio dot matrix
for(let x=48;x<=912;x+=36)for(let y=48;y<=492;y+=36)dot(x,y,1,'rgba(27,27,27,.09)')

// Damped spring helper for tactile overshoot on every morph transition
function spring(t0,dur){
 const k=clamp((time-t0)/dur)
 if(k<=0)return 0
 if(k>=1)return 1
 return 1-Math.exp(-6.5*k)*cos(k*pi*2.4)
}

// 4 distinct UI states + seamless spring return to State 0 at t=5.0..5.85s (matching first & last frame!)
const m1=spring(1.45,.65) // Toggle -> Circular Loader (active around 2.3s)
const m2=spring(2.95,.65) // Loader -> Wide Scrubber Slider (active around 3.8s)
const m3=spring(4.1,.58)  // Slider -> Hero Media Player (iconic poster at 4.6s!)
const m4=spring(5.1,.72)  // Media Player -> Spring Return to Toggle (active at 5.6s!)

// Helper to blend RGB arrays cleanly (never passes rgb(...) strings back into hex parser!)
function mixRgb(a,b,f){
 const k=clamp(f)
 return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
}

// Interpolated single primitive geometry: width, height, corner-radius, camera zoom & color
let w=264,h=112,r=56,cam=1.02,rgb=[37,99,235]
w=w+(148-w)*m1; h=h+(148-h)*m1; r=r+(74-r)*m1; cam=cam+(1.13-cam)*m1; rgb=mixRgb(rgb,[229,67,43],m1)
w=w+(468-w)*m2; h=h+(62-h)*m2;  r=r+(31-r)*m2; cam=cam+(.97-cam)*m2;  rgb=mixRgb(rgb,[15,118,110],m2)
w=w+(536-w)*m3; h=h+(146-h)*m3; r=r+(30-r)*m3; cam=cam+(1.03-cam)*m3; rgb=mixRgb(rgb,[24,28,38],m3)
w=w+(264-w)*m4; h=h+(112-h)*m4; r=r+(56-r)*m4; cam=cam+(1.02-cam)*m4; rgb=mixRgb(rgb,[37,99,235],m4)
const col='rgb('+Math.round(rgb[0])+','+Math.round(rgb[1])+','+Math.round(rgb[2])+')'

const activeIdx=time<1.55?0:time<3.05?1:time<4.15?2:time<5.25?3:0
const taskLabels=['@{t1}','@{t2}','@{t3}','@{t4}']

// Top minimal 4-pill capability ribbon
taskLabels.forEach((lbl,i)=>{
 const bx=116+i*186,isAct=i===activeIdx
 box(bx,42,168,34,isAct?'#181c26':'#e8e4d9',17)
 dot(bx+18,59,4.5,isAct?'#e5432b':'#a8a29e')
 text(lbl,bx+92,64,13,isAct?'#fbfaf7':'#6b665c','PingFang SC',700)
})

// Camera gently scales to let every morphed state command the frame
c.save()
c.translate(480,270);c.scale(cam,cam);c.translate(-480,-270)

const sx=480-w/2,sy=270-h/2
// Soft multi-layer studio contact shadow beneath the single morphing shape
c.save()
c.shadowColor='rgba(24,28,38,.22)';c.shadowBlur=38;c.shadowOffsetY=16
box(sx,sy,w,h,col,Math.max(4,r))
c.restore()
// Crisp top inner bevel rim highlight
c.save()
c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=1.8
c.beginPath();c.roundRect(sx+1,sy+1,w-2,h-2,Math.max(4,r));c.stroke()
c.restore()

// Interior live UI controls corresponding strictly to each phase of the SAME primitive
const w0=(1-clamp(m1*1.4))+clamp(m4*1.4-.3)
if(w0>.02){
 // State 0 / Loop Return: Tactile Toggle Switch snapping ON
 const sw=m4>.2?1-ease((time-5.2)/.55):spring(.45,.55)
 c.save();c.globalAlpha=clamp(w0)
 const kx=sx+56+(w-112)*clamp(sw)
 box(sx+26,266,w-52,8,'rgba(255,255,255,.18)',4)
 dot(kx,270,40,'#fbfaf7')
 dot(kx,270,12,sw>.5?'#2563eb':'#94a3b8')
 text(sw>.5?'ON':'OFF',sx+(sw>.5?56:w-56),276,15,'rgba(255,255,255,.88)','Menlo',800)
 c.restore()
}

const w1=clamp(m1*1.5)*(1-clamp(m2*1.5))
if(w1>.02){
 // State 1: Circular Progress Loader spinning & counting percentage
 c.save();c.globalAlpha=w1
 const prog=clamp((time-1.5)/1.35)
 ring(480,270,44,'rgba(255,255,255,.24)',8)
 ring(480,270,44,'#fbfaf7',8,-pi/2+time*2.6,-pi/2+time*2.6+pi*(.45+1.3*prog))
 text(Math.round(18+78*prog)+'%',480,277,24,'#fbfaf7','Menlo',900)
 c.restore()
}

const w2=clamp(m2*1.5)*(1-clamp(m3*1.5))
if(w2>.02){
 // State 2: Precision Scrubber Slider dragged live by cursor
 c.save();c.globalAlpha=w2
 const drag=ease((time-3.05)/.9)
 const tx0=sx+34,tw=w-68,kx=tx0+tw*(.18+.68*drag)
 box(tx0,264,tw,12,'rgba(255,255,255,.22)',6)
 box(tx0,264,kx-tx0,12,'#fbfaf7',6)
 // Precision ruler ticks under slider track
 for(let k=0;k<=10;k++){
  line(tx0+tw*k/10,284,tx0+tw*k/10,k%5===0?292:288,'rgba(255,255,255,.35)',1.2)
 }
 dot(kx,270,21,'#fbfaf7');dot(kx,270,8,'#e5432b')
 box(kx-26,214,52,24,'#181c26',6)
 text(Math.round(18+68*drag)+'%',kx,230,11,'#fbfaf7','Menlo',800)
 c.restore()
}

const w3=clamp(m3*1.5)*(1-clamp(m4*1.5))
if(w3>.02){
 // State 3 (Hero Poster at 4.6s): Sleek Studio Media Player with vermilion play disc & dancing EQ
 c.save();c.globalAlpha=w3
 const playX=sx+68
 dot(playX,270,38,'#e5432b')
 path('M'+(playX-10)+' 254L'+(playX+18)+' 270L'+(playX-10)+' 286Z','#fbfaf7')
 // Live 20-bar stereo waveform spectrum
 for(let i=0;i<20;i++){
  const bh=14+44*Math.abs(sin(i*.62+time*6.5))*(.5+.5*sin(i*.32+1))
  box(sx+132+i*15.5,270-bh/2,8.5,bh,i<13?'#fbfaf7':'rgba(255,255,255,.3)',4)
 }
 // Timecode & crisp output pill
 text('00:46',sx+w-48,256,14,'#fbfaf7','Menlo',800)
 box(sx+w-78,272,60,22,'rgba(229,67,43,.24)',6)
 text('4K READY',sx+w-48,287,9,'#fca5a5','Menlo',800)
 c.restore()
}

// Real interactive vector cursor gliding & clicking every single transformation!
let curX=538,curY=282,clickP=0
if(time<1.45){
 curX=424+114*spring(.45,.55);curY=278
 clickP=Math.exp(-Math.pow((time-.45)/.11,2))+Math.exp(-Math.pow((time-1.42)/.1,2))
}else if(time<2.95){
 const k=ease((time-1.45)/.55)
 curX=538+(480-538)*k;curY=278+(284-278)*k
 clickP=Math.exp(-Math.pow((time-2.92)/.1,2))
}else if(time<4.1){
 const drag=ease((time-3.05)/.9)
 curX=280+314*(.18+.68*drag);curY=278
 clickP=Math.exp(-Math.pow((time-3.02)/.1,2))+Math.exp(-Math.pow((time-4.08)/.1,2))
}else if(time<5.1){
 const k=ease((time-4.1)/.5)
 curX=548+(280-548)*k;curY=278
 clickP=Math.exp(-Math.pow((time-5.08)/.1,2))
}else{
 const k=ease((time-5.1)/.65)
 curX=280+(424-280)*k;curY=278
}

// Click shockwave ring beneath cursor tip
if(clickP>.08){
 ring(curX,curY,8+34*(1-clickP),'rgba(229,67,43,'+clamp(clickP)+')',2.5)
}
local(curX,curY+clickP*5,0,()=>{
 c.shadowColor='rgba(0,0,0,.28)';c.shadowBlur=10;c.shadowOffsetY=4
 path('M0 0L4 38L14 26L32 26Z','#181c26')
 c.shadowColor='transparent'
 path('M3 6L6 31L13 22L26 22Z','#fbfaf7')
})

c.restore()

// Clean bottom capability headline updating in sync with every click
const footSub=['@{t5}','@{t6}','@{t7} 120 @{t8}','@{t9}']
text(taskLabels[activeIdx],480,446,24,'#181c26','PingFang SC',800)
text(footSub[activeIdx],480,476,14,'#6b665c','PingFang SC',600)
```

### M39 · Passing a projection

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Multi-screen cinema projection relay — 3 angled monolith screens lit by overhead volumetric projector beams
bg(grad('#070d18','#101c30'))

// Subtle architectural cinema gallery ceiling rail & dark polished floor
box(0,0,960,24,'#050912')
box(0,438,960,102,grad('#060b14','#0b1424',102))
line(36,438,924,438,'rgba(148,197,255,.18)',1.5)

// Three angled monolith screens positioned across the cinema room
const panels=[
 {x:184,a:-.13,code:'SCREEN A',lbl:'@{t1}',col:'#38bdf8',beamCol:'rgba(56,189,248,'},
 {x:480,a:0,   code:'SCREEN B',lbl:'@{t2}',col:'#a78bfa',beamCol:'rgba(167,139,250,'},
 {x:776,a:.13, code:'SCREEN C',lbl:'@{t3}',col:'#e5432b',beamCol:'rgba(229,67,43,'},
]

// Continuous object relay path: enters Screen A (~0.8s) -> crosses Screen B (~2.3s) -> bridges B->C (~3.8s) -> locks Screen C (~4.6s)
const travelP=phase(.1,4.75)
const syncP=phase(4.75,5.85) // Beat 3 finale: synchronized triptych illumination!
const orbX=112+664*travelP
const orbY=262+32*sin(travelP*pi*2.4-.5)

// Overhead ceiling projectors & volumetric light cones sweeping down onto each monolith
panels.forEach((p,i)=>{
 const dist=Math.abs(orbX-p.x)
 const active=Math.max(clamp(1-dist/165),syncP*.85)
 // Overhead projector housing
 box(p.x-26,14,52,14,'#1e293b',4)
 box(p.x-10,26,20,6,'#334155',2)
 dot(p.x,32,4.5,active>.2?p.col:'#64748b')
 // Volumetric diagonal light beam cone
 const bGrad=c.createLinearGradient(p.x,32,p.x,430)
 bGrad.addColorStop(0,p.beamCol+(.32+.28*active)+')')
 bGrad.addColorStop(.65,p.beamCol+(.09+.14*active)+')')
 bGrad.addColorStop(1,p.beamCol+'0)')
 local(p.x,30,(i-1)*.04,()=>{
  path('M-10 0L138 396H-138L10 0Z',bGrad)
 })
 // Floating cinema dust motes sparkling inside active projector beam
 for(let d=0;d<7;d++){
  const mx=p.x+(rand(i*31+d)-.5)*150
  const my=74+((rand(i*47+d)*300+time*18)%300)
  c.globalAlpha=.15+.45*active
  dot(mx,my,1.4,p.col)
 }
 c.globalAlpha=1
})

// Subtle luminous relay arc bridging the dark air gaps between screens
c.save()
c.beginPath()
for(let k=0;k<=72;k++){
 const f=k/72,lx=112+664*f,ly=262+32*sin(f*pi*2.4-.5)
 k?c.lineTo(lx,ly):c.moveTo(lx,ly)
}
c.strokeStyle='rgba(251,191,36,.24)';c.lineWidth=1.8;c.setLineDash([5,8]);c.stroke()
c.restore()

// Inter-screen laser relay sparks when the orb leaps across the two dark gaps (x~332 and x~628)
for(const gapX of [332,628]){
 const gHit=clamp(1-Math.abs(orbX-gapX)/68)
 if(gHit>0){
  c.save();c.globalAlpha=gHit
  line(gapX-42,orbY,gapX+42,orbY,'#fbbf24',3)
  shade(gapX,orbY,46,'#fbbf2466')
  dot(orbX,orbY,9,'#fbfaf7')
  c.restore()
 }
}

// Render the three angled glass projection monolith screens with clipped local optical projections!
panels.forEach((p,i)=>{
 const dist=Math.abs(orbX-p.x)
 const hit=clamp(1-dist/165)
 const glowLvl=Math.max(hit,syncP)
 local(p.x,262,p.a,()=>{
  // Monolith mounting stand foot
  box(-46,144,92,16,'#1e293b',4)
  box(-8,134,16,14,'#334155',2)
  // Dark glass slab body + luminous border frame
  box(-112,-148,224,296,'rgba(11,22,40,.92)',14)
  c.strokeStyle=glowLvl>.15?p.col:'rgba(148,163,184,.25)';c.lineWidth=glowLvl>.15?2.4:1.3
  c.beginPath();c.roundRect(-112,-148,224,296,14);c.stroke()

  // Clipped interior projection surface — the orb is genuinely clipped to each screen's glass!
  c.save()
  c.beginPath();c.roundRect(-107,-143,214,286,11);c.clip()
  // Fine optical screen scanlines
  for(let y=-132;y<=132;y+=16)line(-108,y,108,y,'rgba(255,255,255,.035)',1)
  // Top active screen accent strip
  if(glowLvl>.08)box(-107,-143,214,5,p.col)

  // Local projected coordinates of the traveling orb on this screen
  const lx=orbX-p.x,ly=orbY-262
  // Also show triptych echo rings during Beat 3 sync finale!
  const echoX=syncP>0?0:lx,echoY=syncP>0?0:ly

  if(i===0){
   // Screen A: Cyan blueprint signal & waveform oscilloscope
   shade(lx,ly,115,'#38bdf866')
   ring(lx,ly,58,'#38bdf8',2.5)
   ring(lx,ly,40,'rgba(255,255,255,.7)',1.5,time*2,time*2+pi*1.4)
   ring(lx,ly,20,'#38bdf8',2)
   line(lx-72,ly,lx+72,ly,'rgba(56,189,248,.45)',1.2)
   line(lx,ly-72,lx,ly+72,'rgba(56,189,248,.45)',1.2)
   dot(lx,ly,10,'#fbfaf7')
   if(syncP>0){
    c.globalAlpha=syncP*.85
    ring(0,0,54*syncP,'#38bdf8',2);dot(0,0,16*syncP,'#38bdf8')
    c.globalAlpha=1
   }
  }else if(i===1){
   // Screen B: Violet-gold prism refraction rings & harmonic bars
   shade(lx,ly,122,'#a78bfa77')
   dot(lx,ly,46,'rgba(167,139,250,.35)')
   for(let r=0;r<3;r++){
    local(lx,ly,time*(1.2-r*.4)+r,()=>path('M0 -54L47 27H-47Z',r===0?'#fbbf24':'#a78bfa',2.2))
   }
   dot(lx,ly,22,'#fbbf24')
   dot(lx-6,ly-6,6,'#fbfaf7')
   if(syncP>0){
    c.globalAlpha=syncP*.85
    local(0,0,time*.8,()=>path('M0 -48L42 24H-42Z','#fbbf24',2.2))
    dot(0,0,14*syncP,'#a78bfa')
    c.globalAlpha=1
   }
  }else{
   // Screen C: Full warm vermilion-gold finished cinema core + expanding triumph ripples
   shade(lx,ly,138,'#e5432b88')
   const gCore=c.createRadialGradient(lx-16,ly-18,6,lx,ly,58)
   gCore.addColorStop(0,'#ffe39c');gCore.addColorStop(.45,'#e5432b');gCore.addColorStop(1,'#8c1a0e')
   dot(lx,ly,54,gCore)
   ring(lx,ly,68,'#fbfaf7',2.2,time*1.8,time*1.8+pi*1.35)
   ring(lx,ly,82+sin(time*4)*6,'rgba(251,191,36,.55)',1.5)
   if(syncP>0){
    ring(echoX,echoY,54+syncP*58,'rgba(251,191,36,'+(1-syncP*.4)+')',2.4)
   }
  }
  c.restore()

  // Crisp architectural screen base caption (authentic gallery screen tags)
  box(-92,-128,84,22,'rgba(7,13,24,.84)',6)
  text(p.code,-50,-113,10,glowLvl>.2?p.col:'#94a3b8','Menlo',800)
  text(p.lbl,0,126,12,glowLvl>.2?'#fbfaf7':'#64748b','PingFang SC',700)
 })

 // Polished cinema floor mirrored light reflection directly under each screen
 c.save();c.globalAlpha=.22+.48*glowLvl
 const rf=c.createRadialGradient(p.x,462,8,p.x,462,96)
 rf.addColorStop(0,p.col);rf.addColorStop(1,p.col+'00')
 c.beginPath();c.ellipse(p.x,462,92,22,0,0,pi*2);c.fillStyle=rf;c.fill()
 c.restore()
})

// Synchronized golden return pulse beam sweeping left across all 3 screens during Beat 3 finale (4.8..5.9s)
if(syncP>0){
 const bx=776-592*syncP
 line(bx,262,776,262,'rgba(251,191,36,'+(.7*(1-syncP*.3))+')',2.5)
 dot(bx,262,7,'#fbbf24')
}

// Clean minimal exhibition header at bottom-left
c.textAlign='left'
c.fillStyle='#fbfaf7';c.font='800 18px "PingFang SC"';c.fillText('@{t4} · @{t5}',52,506)
c.textAlign='right'
c.fillStyle='#94a3b8';c.font='700 12px "Menlo"';c.fillText(syncP>.35?'SYNC · ALL 3 MONOLITHS':'ACTIVE BEAM · 0'+(travelP<.33?1:travelP<.68?2:3),908,505)
c.textAlign='center'
```

### M40 · Reverse section cut

```json
{"parts":["brush","paper","extras"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Isometric reverse cutaway — 4 articulated hardware strata materializing through rising crimson laser scan plane
bg(grad('#090e19','#111b2e'))

// Precision 30-degree isometric architectural blueprint grid
for(let i=-7;i<=7;i++){
 line(480+i*84-380,60,480+i*84+380,480,'rgba(96,165,250,.055)',1)
 line(480+i*84+380,60,480+i*84-380,480,'rgba(96,165,250,.055)',1)
}
shade(480,280,260,'#1e3a8a33')

// Top hardware architecture title (authentic product cutaway header, zero style meta-label)
c.textAlign='left'
c.fillStyle='#fbfaf7';c.font='800 22px "PingFang SC"';c.fillText('M-CORE X1 · @{t1}',50,50)
c.fillStyle='#64748b';c.font='600 11px "Menlo"';c.fillText('ARCHITECTURE CUTAWAY  ·  4-STRATUM MODULE  ·  48 MM',50,70)
c.textAlign='center'

// 3-act choreography:
// Beat 1 (0..2.0s): laser rises from bottom -> materializes Chassis Base + Thermal Manifold
// Beat 2 (2.0..3.9s): laser slices through Compute Core Die -> silicon traces glow solid
// Beat 3 (3.9..6.0s): Optical Glass Cap materializes (4.6s poster!), strata gently expand/hover, then re-lock at 5.2..6.0s
const scanUp=phase(.02,4.15)
const scanBack=phase(4.85,5.95)
const explode=phase(3.75,4.6)*(1-phase(5.05,5.95)*.82)
const scanProg=.14+scanUp*.86-scanBack*.65
const scanY=438-scanProg*316

// Helper: draw custom isometric diamond polygon
function isoPoly(cx,cy,rx,ry,fillCol,strokeCol,lw=1.2){
 c.beginPath()
 c.moveTo(cx,cy-ry);c.lineTo(cx+rx,cy);c.lineTo(cx,cy+ry);c.lineTo(cx-rx,cy);c.closePath()
 if(fillCol){c.fillStyle=fillCol;c.fill()}
 if(strokeCol){c.strokeStyle=strokeCol;c.lineWidth=lw;c.stroke()}
}

// Helper: draw isometric slab with thickness
function isoSlab(cx,cy,w,thick,topC,leftC,rightC,alpha=1){
 const rx=w,ry=w*.52
 c.save();c.globalAlpha*=alpha
 // Left face
 c.beginPath();c.moveTo(cx-rx,cy);c.lineTo(cx,cy+ry);c.lineTo(cx,cy+ry+thick);c.lineTo(cx-rx,cy+thick);c.closePath()
 c.fillStyle=leftC;c.fill()
 // Right face
 c.beginPath();c.moveTo(cx+rx,cy);c.lineTo(cx,cy+ry);c.lineTo(cx,cy+ry+thick);c.lineTo(cx+rx,cy+thick);c.closePath()
 c.fillStyle=rightC;c.fill()
 // Top face
 isoPoly(cx,cy,rx,ry,topC,'rgba(255,255,255,.18)',1)
 c.restore()
}

// 4 articulated hardware strata (bottom to top)
const strata=[
 {baseY:398,w:152,h:22,expOff:14,lbl:'01 @{t2}',sub:'CHASSIS · 04mm',col:'#38bdf8',type:'base'},
 {baseY:334,w:136,h:26,expOff:4, lbl:'02 @{t3}',sub:'THERMAL · 16mm',col:'#f59e0b',type:'fins'},
 {baseY:266,w:116,h:18,expOff:-10,lbl:'03 @{t4}',sub:'SILICON · 28mm',col:'#e5432b',type:'core'},
 {baseY:192,w:146,h:14,expOff:-26,lbl:'04 @{t5}',sub:'OPTICAL · 44mm',col:'#e2e8f0',type:'glass'},
]

const cx=466
strata.forEach((s,idx)=>{
 const sy=s.baseY+s.expOff*explode
 // Determine materialization ratio based on rising laser scan height
 const mat=clamp((s.baseY-scanY+34)/44)
 const lockedSolid=Math.max(mat,scanUp>.92?1:0)

 // Always draw crisp blueprint wireframe ghost above or before materialization
 if(lockedSolid<.98){
  c.save();c.globalAlpha=1-lockedSolid*.7
  isoPoly(cx,sy,s.w,s.w*.52,'rgba(56,189,248,.04)','rgba(148,163,184,.3)',1.3)
  isoPoly(cx,sy+s.h,s.w,s.w*.52,null,'rgba(148,163,184,.18)',1)
  line(cx-s.w,sy,cx-s.w,sy+s.h,'rgba(148,163,184,.22)',1)
  line(cx+s.w,sy,cx+s.w,sy+s.h,'rgba(148,163,184,.22)',1)
  line(cx,sy+s.w*.52,cx,sy+s.w*.52+s.h,'rgba(148,163,184,.22)',1)
  c.restore()
 }

 if(lockedSolid>.03){
  c.save();c.globalAlpha=lockedSolid
  if(s.type==='base'){
   isoSlab(cx,sy,s.w,s.h,'#2b4368','#1a2c4a','#13223b')
   // Corner mounting bosses & copper ground bus
   for(const [ox,oy] of [[-82,0],[82,0],[0,-42],[0,42]])dot(cx+ox,sy+oy,5,'#38bdf8')
   isoPoly(cx,sy,92,48,'#1b2e4d','rgba(56,189,248,.45)',1.2)
  }else if(s.type==='fins'){
   isoSlab(cx,sy,s.w,s.h,'#334155','#1e293b','#0f172a')
   // Finned copper thermal array on top of manifold
   for(let f=-5;f<=5;f++){
    const fx=cx+f*17,fy=sy-f*8.8
    line(fx-44,fy-23,fx+44,fy+23,'#f59e0b',2.4)
   }
   // Twin copper heatpipes running diagonally across fins
   line(cx-78,sy+14,cx+78,sy-14,'#fbbf24',4.5)
  }else if(s.type==='core'){
   isoSlab(cx,sy,s.w,s.h,'#3a1d24','#241016','#190b0f')
   // Glowing vermilion-gold compute silicon die & gold trace bus
   isoSlab(cx,sy-6,62,10,'#e5432b','#a82615','#7d1a0d')
   isoPoly(cx,sy-6,36,19,'#ff785a','#fde047',1.4)
   for(let t=-2;t<=2;t++){
    line(cx-88+t*10,sy+6+t*5,cx-48+t*6,sy-4+t*3,'#fbbf24',1.4)
    line(cx+88+t*10,sy-6+t*5,cx+48+t*6,sy+4+t*3,'#fbbf24',1.4)
   }
  }else{
   // Translucent optical sapphire glass top cap with diagonal sheen
   isoSlab(cx,sy,s.w,s.h,'rgba(226,232,240,.28)','rgba(148,163,184,.36)','rgba(100,116,139,.28)')
   isoPoly(cx,sy,s.w-8,(s.w-8)*.52,'rgba(255,255,255,.08)','rgba(255,255,255,.65)',1.5)
   // Specular glass highlight stripe
   const glShift=sin(time*1.8)*34
   line(cx-68+glShift,sy-16,cx+24+glShift,sy+30,'rgba(255,255,255,.45)',6)
  }
  c.restore()
 }
})

// Glowing crimson-vermilion laser cross-section cutting plane sweeping Z-axis
c.save()
isoPoly(cx,scanY,188,97,'rgba(229,67,43,.13)','#e5432b',2.2)
// Inner bright intersection wireframe diamond right on the cutting plane
isoPoly(cx,scanY,132,68,null,'rgba(255,180,150,.78)',1.4)
line(178,scanY,686,scanY,'rgba(229,67,43,.45)',1.5)
shade(cx,scanY,96,'#e5432b66')
c.restore()

// Left Z-axis elevation depth gauge (0 mm -> 48 mm)
box(46,112,84,336,'rgba(10,16,28,.86)',12)
c.strokeStyle='rgba(148,163,184,.2)';c.lineWidth=1.2;c.beginPath();c.roundRect(46,112,84,336,12);c.stroke()
box(80,134,12,292,'rgba(255,255,255,.1)',6)
const barH=Math.max(6,426-scanY)
box(80,scanY,12,barH,'#e5432b',6)
dot(86,scanY,6,'#fbfaf7')
text(Math.round(clamp(scanProg)*48)+' mm',88,468,14,'#e5432b','Menlo',800)

// Right-side precision architectural callout leaders unlocking cleanly as scan passes each stratum
strata.forEach((s,idx)=>{
 const sy=s.baseY+s.expOff*explode
 const vis=Math.max(clamp((s.baseY-scanY+18)/36),scanUp>.92?1:0)
 if(vis>.02){
  const cardY=392-idx*82
  c.save();c.globalAlpha=vis
  // Angled engineering leader line from stratum edge to callout card
  const edgeX=cx+s.w*.78
  line(edgeX,sy,658,cardY,s.col,1.6)
  line(658,cardY,698,cardY,s.col,1.6)
  dot(edgeX,sy,4.2,s.col)
  box(704,cardY-24,206,48,'rgba(12,20,36,.92)',9)
  c.strokeStyle=s.col+'77';c.lineWidth=1.3;c.beginPath();c.roundRect(704,cardY-24,206,48,9);c.stroke()
  c.textAlign='left'
  c.fillStyle='#fbfaf7';c.font='800 15px "PingFang SC"';c.fillText(s.lbl,718,cardY-3)
  c.fillStyle=s.col;c.font='700 10px "Menlo"';c.fillText(s.sub,718,cardY+14)
  c.textAlign='center'
  c.restore()
 }
})

// Bottom status bar showing live reconstruction phase
box(164,484,520,30,'rgba(12,20,36,.82)',15)
const statusCopy=scanBack>.1?'@{t6} · @{t7}':scanUp>.85?'@{t8} · @{t9}':'@{t10} · @{t11}'
text(statusCopy,424,504,13,'#cbd5e1','PingFang SC',700)
```
