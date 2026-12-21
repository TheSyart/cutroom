# Cutroom drawings · series-m-02

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### M11 · Life cycle

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M11 · @{t1} — Seamless seasonal life-orbit diorama ("@{t2}")
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const mix=(a,b,k)=>a+(b-a)*k
const mixHex=(h1,h2,k)=>{
 const p=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]
 const a=p(h1),b=p(h2)
 const hex=n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0')
 return '#'+hex(mix(a[0],b[0],k))+hex(mix(a[1],b[1],k))+hex(mix(a[2],b[2],k))
}

// Warm archival paper backdrop with subtle breathing daylight shift across the 4 seasons
const loopU=u%1
const seasonT=loopU*4
const seasonIdx=Math.floor(seasonT)%4
const seasonFrac=seasonT-Math.floor(seasonT)
const skyTops=['#fdf6e3','#edf6fb','#fdf1df','#ebe9f2']
const skyBots=['#f7e7c8','#e1eff5','#f5dfc0','#dfdceb']
const accentCols=['#d97706','#2563eb','#0f766e','#c8432b']
const nextIdx=(seasonIdx+1)%4
const curTop=mixHex(skyTops[seasonIdx],skyTops[nextIdx],eio(seasonFrac))
const curBot=mixHex(skyBots[seasonIdx],skyBots[nextIdx],eio(seasonFrac))
const curAcc=mixHex(accentCols[seasonIdx],accentCols[nextIdx],eio(seasonFrac))

bg(grad(curTop,curBot,540))
// Fine cotton paper fibers
for(let k=0;k<900;k++){
 const fx=rand(k*13)*960,fy=rand(k*29+7)*540
 box(fx,fy,1.5+rand(k+3)*2.5,.7,k%2?'rgba(92,70,40,.045)':'rgba(255,255,255,.16)')
}

// 3-act subtle editorial camera choreography: starts closer on dawn arc -> reveals full astrolabe -> gentle settle
const camOut=seg(1.1,3.3)
const camSettle=seg(4.1,5.9)
const camS=1.14-.14*camOut-.015*sin(camSettle*pi)
const camX=52*(1-camOut)-6*sin(camSettle*pi)
const camY=22*(1-camOut)

c.save()
c.translate(480+camX,276+camY)
c.scale(camS,camS)
c.translate(-480,-276)

const cx=480,cy=284,outerR=184,innerR=126

// Subtle celestial astrolabe guide circles
ring(cx,cy,outerR+22,'rgba(27,27,27,.07)',1)
ring(cx,cy,outerR,'rgba(27,27,27,.11)',7)
burst(cx,cy,72,outerR+10,6,'rgba(27,27,27,.14)',1,0)
burst(cx,cy,12,outerR+6,14,'rgba(27,27,27,.26)',1.4,0)

// 4 seasonal quadrant arcs with sequential reveal + live active emphasis
const stages=[
 {title:'@{t3} · @{t4}',age:'08 @{t5}',sub:'@{t6}',a0:-pi,a1:-pi/2,col:'#d97706',lx:186,ly:154},
 {title:'@{t7} · @{t8}',age:'22 @{t5}',sub:'@{t9}',a0:-pi/2,a1:0,col:'#2563eb',lx:774,ly:154},
 {title:'@{t10} · @{t11}',age:'45 @{t5}',sub:'@{t12}',a0:0,a1:pi/2,col:'#0f766e',lx:774,ly:408},
 {title:'@{t13} · @{t14}',age:'72 @{t5}',sub:'@{t15}',a0:pi/2,a1:pi,col:'#c8432b',lx:186,ly:408}
]
const ringDraw=seg(0,1.4)
stages.forEach((st,idx)=>{
 const span=st.a1-st.a0-.12
 const drawA=st.a0+.06+span*clamp01(ringDraw*4-idx*.6)
 const active=idx===seasonIdx
 if(drawA>st.a0+.06)ring(cx,cy,outerR,st.col,active?9.5:4.5,st.a0+.06,drawA)
 // Hairline leader connecting quadrant midpoint to medallion card
 const midA=(st.a0+st.a1)/2
 const p0x=cx+cos(midA)*(outerR+22),p0y=cy+sin(midA)*(outerR+22)
 const cardF=seg(.25+idx*.35,.95+idx*.35)
 c.save();c.globalAlpha=cardF
 const edgeX=st.lx<cx?st.lx+96:st.lx-96
 line(p0x,p0y,edgeX,st.ly,'rgba(27,27,27,.16)',1.1)
 dot(p0x,p0y,3,st.col)
 // Tactile archival stage card
 c.save();c.shadowColor='rgba(27,27,27,.08)';c.shadowBlur=16;c.shadowOffsetY=5
 box(st.lx-96,st.ly-34,192,68,active?'#1c1e22':'#fffdf8',12)
 c.restore()
 c.strokeStyle=active?st.col:'rgba(27,27,27,.12)';c.lineWidth=active?2:1
 c.beginPath();c.roundRect(st.lx-96,st.ly-34,192,68,12);c.stroke()
 box(st.lx-96,st.ly-34,5,68,st.col,[12,0,0,12])
 c.textAlign='left'
 c.fillStyle=active?st.col:'#78716c';c.font='700 11px "Menlo"';c.fillText(st.age,st.lx-80,st.ly-14)
 c.fillStyle=active?'#fbfaf7':'#1b1b1b';c.font='800 16px "PingFang SC"';c.fillText(st.title,st.lx-80,st.ly+7)
 c.fillStyle=active?'#cbd5e1':'#64748b';c.font='500 11px "PingFang SC"';c.fillText(st.sub,st.lx-80,st.ly+24)
 c.restore()
})

// Seamless loop junction arrow at 9 o'clock (-pi) where Winter hands the ember back to Spring
local(cx-outerR,cy,-pi/2,()=>{
 path('M-9 11L0 -9L9 11L0 6Z','#c8432b')
})

// Center circular diorama window (clipped living seasonal world)
c.save()
c.shadowColor='rgba(27,27,27,.12)';c.shadowBlur=26;c.shadowOffsetY=8
dot(cx,cy,innerR,'#fffdf8')
c.restore()

c.save()
c.beginPath();c.arc(cx,cy,innerR-2,0,pi*2);c.clip()
// Inner sky dome shifting smoothly with life cycle
const inSky=c.createLinearGradient(cx,cy-innerR,cx,cy+innerR)
inSky.addColorStop(0,mixHex('#fde8c8','#1e293b',clamp01((loopU-.62)/.28)*(1-clamp01((loopU-.9)/.1))))
inSky.addColorStop(1,mixHex('#fff8eb','#475569',clamp01((loopU-.65)/.25)*(1-clamp01((loopU-.92)/.08))))
dot(cx,cy,innerR,inSky)

// Orbiting sun & crescent moon inside diorama dome
const celestialA=-pi*0.85+loopU*pi*2
const sunX=cx+cos(celestialA)*82,sunY=cy+sin(celestialA)*76
shade(sunX,sunY,46,'#fcd34d')
dot(sunX,sunY,16,'#fde68a')
const moonX=cx+cos(celestialA+pi)*82,moonY=cy+sin(celestialA+pi)*76
dot(moonX,moonY,11,'#f8fafc')
dot(moonX+4,moonY-2,9,mixHex('#fdf6e3','#1e293b',clamp01((loopU-.55)/.3)))

// Rotating miniature earth hill at the bottom of the diorama
const hillCol=mixHex(mixHex('#84a98c','#3a7d68',clamp01(loopU*2)),mixHex('#c68b59','#334155',clamp01((loopU-.5)*2)),clamp01((loopU-.35)*2.2))
dot(cx,cy+156,118,hillCol)
// Seasonal botanical motif rotating on the mini-hill
const treeSpin=-loopU*pi*2
for(let k=0;k<4;k++){
 const ta=treeSpin+k*pi/2-pi/4
 const tx=cx+cos(ta)*116,ty=cy+156+sin(ta)*116
 local(tx,ty,ta+pi/2,()=>{
  if(k===0){
   // Spring sprout & blossom
   line(0,0,0,-24,'#4d7c0f',2.6)
   dot(-7,-19,6,'#f472b6');dot(7,-22,5,'#fbcfe8');dot(0,-27,6,'#f9a8d4')
  }else if(k===1){
   // Summer lush cypress
   line(0,0,0,-12,'#573b26',3)
   path('M0 -42L-14 -10H14Z','#15803d')
  }else if(k===2){
   // Autumn golden ginkgo
   line(0,0,0,-18,'#5c3d2e',3)
   dot(-8,-24,9,'#f59e0b');dot(8,-22,8,'#d97706');dot(0,-31,9,'#fbbf24')
  }else{
   // Winter lantern post
   line(0,0,0,-30,'#1e293b',2.5)
   line(0,-28,10,-28,'#1e293b',2)
   shade(10,-22,16,'#fbbf24');dot(10,-22,4,'#fef08a')
  }
 })
}

// Bespoke articulated protagonist walking atop the hill, growing & aging seamlessly!
// Height/posture morphs: child (0.64) -> youth (0.94) -> prime (1.06) -> elder (0.86, stooped) -> child
const growCurve=sin(loopU*pi)
const figH=.68+.38*growCurve
const stoop=clamp01((loopU-.66)/.22)*(1-clamp01((loopU-.93)/.07))*.24
const stride=sin(time*5.8)
const figX=cx-4,figY=cy+40
const coatCol=mixHex('#2563eb','#334155',clamp01((loopU-.25)/.5))
const hairTone=loopU>.68&&loopU<.95?'#e2e8f0':'#1e293b'

local(figX,figY,0,()=>{
 c.scale(figH,figH)
 // Contact shadow on curved hill
 box(-22,-2,44,6,'rgba(15,23,42,.18)',3)
 // Articulated legs
 c.strokeStyle='#1e293b';c.lineWidth=7.5;c.lineCap='round'
 c.beginPath();c.moveTo(-3,-32);c.lineTo(-4+stride*16,-14);c.lineTo(-2+stride*22,-2);c.stroke()
 c.beginPath();c.moveTo(3,-32);c.lineTo(4-stride*16,-14);c.lineTo(2-stride*22,-2);c.stroke()
 // Torso tilting gently with age
 local(0,-30,stoop,()=>{
  // Flowing coat silhouette
  path('M-13 -42Q0 -46 13 -42L16 2Q0 6 -16 2Z',coatCol)
  // Flowing scarf accent
  path('M-10 -41Q-24 -36 -30 -28Q-22 -24 -11 -33Z','#e5432b')
  // Back arm
  c.strokeStyle='#334155';c.lineWidth=6.5;c.lineCap='round'
  c.beginPath();c.moveTo(-4,-36);c.lineTo(-14-stride*14,-14);c.stroke()
  // Head & hair
  dot(2,-57,13.5,'#f5d0b5')
  path('M-11 -58Q-10 -73 4 -72Q16 -71 15 -56Q6 -62 -11 -58Z',hairTone)
  dot(7,-58,1.8,'#1e293b')
  // Front arm + age-specific bespoke prop!
  c.strokeStyle=coatCol;c.lineWidth=6.8
  c.beginPath();c.moveTo(5,-36);c.lineTo(18+stride*10,-20);c.stroke()
  const hx=18+stride*10,hy=-20
  if(seasonIdx===0){
   // Childhood: paper plane soaring ahead
   local(hx+14+sin(time*4)*6,hy-18-cos(time*3)*5,-.25,()=>{
    path('M-14 4L16 -6L-6 10Z','#ffffff');path('M-14 4L16 -6L-2 2Z','#e2e8f0')
   })
  }else if(seasonIdx===1){
   // Youth: open journal / sketchbook
   local(hx+6,hy-4,-.2,()=>{
    path('M-12 -8L0 -4L12 -8V8L0 11L-12 8Z','#fef9c3');line(0,-4,0,11,'#b45309',1.4)
   })
  }else if(seasonIdx===2){
   // Prime: architectural scroll & golden compass
   local(hx+6,hy-2,.15,()=>{
    box(-10,-7,22,12,'#fde68a',3);line(-6,-1,8,-1,'#0f766e',1.8)
   })
  }else{
   // Elder: wooden walking staff + warm glowing lantern!
   line(hx+4,hy-6,hx+14,32,'#78350f',4.5)
   line(hx+10,hy-6,hx+26,hy-6,'#78350f',2.5)
   shade(hx+26,hy+8,26,'#fbbf24')
   box(hx+20,hy-2,12,16,'#fef08a',4)
   c.strokeStyle='#b45309';c.lineWidth=1.5;c.strokeRect(hx+20,hy-2,12,16)
  }
 })
})

// Floating seasonal petals / embers drifting softly across the diorama
for(let k=0;k<12;k++){
 const px=cx-110+((rand(k*19)*220+time*22)%220)
 const py=cy-90+((rand(k*31)*180+sin(time*2+k)*14)%180)
 dot(px,py,2.2+rand(k+5)*1.5,seasonIdx===3?'rgba(253,224,71,.75)':'rgba(244,114,182,.55)')
}
c.restore() // end circular clip

// Crisp bezel ring around center diorama
ring(cx,cy,innerR,'rgba(27,27,27,.16)',2)
ring(cx,cy,innerR+6,'rgba(27,27,27,.07)',1)

// Live orbital jewel gliding continuously around outer seasonal ring
const orbA=-pi+loopU*pi*2
const ox=cx+cos(orbA)*outerR,oy=cy+sin(orbA)*outerR
shade(ox,oy,24,curAcc)
dot(ox,oy,11,'#fffdf8')
dot(ox,oy,6.5,curAcc)

c.restore() // end camera

// Screen-space refined editorial masthead & live age counter
c.textAlign='left'
c.fillStyle='#1c1e22';c.font='800 28px "PingFang SC"';c.fillText('@{t2} · @{t16}',54,56)
c.fillStyle='#64748b';c.font='500 13px "PingFang SC"';c.fillText('@{t17}',54,78)
const ageNum=Math.round(8+64*clamp01(loopU<.92?loopU/.92:1-(loopU-.92)/.08))
box(804,34,102,42,'#1c1e22',10)
c.textAlign='center'
c.fillStyle=curAcc;c.font='700 10px "Menlo"';c.fillText('@{t18}',855,49)
c.fillStyle='#fbfaf7';c.font='800 17px "Menlo"';c.fillText(String(ageNum).padStart(2,'0')+' @{t5}',855,68)
text('@{t19}',480,516,13,'#64748b','PingFang SC',600)
```

### M12 · Paper shadows

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M12 · @{t1} — Backlit Chinese shadow-puppet theater diorama ("@{t2}")
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const glow=(x,y,r,hex,a)=>{c.save();c.globalAlpha*=a;shade(x,y,r,hex);c.restore()}

// Warm oil-lamp glow behind mulberry-parchment screen
const lampWake=seg(0,1.2)
const hearthLit=seg(1.9,3.7)
const doorOpen=seg(3.8,5.1)
const camDrift=seg(.4,5.8)

// Screen background gradient (backlit amber parchment)
const screenGrad=c.createRadialGradient(460+hearthLit*90,235,30,480,270,560)
screenGrad.addColorStop(0,'#fff3c7')
screenGrad.addColorStop(.38,'#f8bf6b')
screenGrad.addColorStop(.76,'#c85d22')
screenGrad.addColorStop(1,'#5c200d')
bg(screenGrad)

// Breathing warm lamp blooms
glow(300+camDrift*40,185,240+14*sin(time*2.2),'#fff4cc',.45+.2*lampWake)
glow(690,295,210+hearthLit*110,'#ffe496',.25+.42*hearthLit)

// Subtle mulberry-paper fiber strands & backlit texture
for(let k=0;k<750;k++){
 const fx=rand(k*17)*960,fy=rand(k*31+5)*540
 box(fx,fy,2+rand(k+9)*4,.8,k%3?'rgba(120,45,12,.06)':'rgba(255,248,220,.14)')
}

// Layer 0: Paper-cut full moon & drifting translucent paper clouds (parallax 0.15x)
const p0=-camDrift*14
local(p0,0,0,()=>{
 glow(242,136,88,'#fffbe6',.55)
 dot(242,136,42,'#fffbeb')
 // Carved auspicious paper-cut cloud scrolls
 const drawCloud=(x,y,sc,col)=>{
  local(x,y,0,()=>{
   c.scale(sc,sc)
   path('M-64 12Q-58 -6 -38 -6Q-30 -24 -8 -20Q10 -32 32 -16Q52 -16 58 2Q68 4 68 12Z',col)
  })
 }
 drawCloud(180+time*7,118,.85,'rgba(148,56,22,.22)')
 drawCloud(448+time*5,98,1.05,'rgba(148,56,22,.18)')
 drawCloud(742+time*6,132,.78,'rgba(148,56,22,.20)')
})

// Layer 1: Distant layered paper-cut mountains & silhouette pagoda (parallax 0.3x)
const p1=-camDrift*24
local(p1,0,0,()=>{
 hills(344,34,.35,'rgba(116,42,17,.36)')
 // Far distant cut-paper pagoda on ridge
 local(388,314,0,()=>{
  path('M-16 0L-12 -18H12L16 0Z','rgba(92,31,13,.45)')
  path('M-22 -18L0 -30L22 -18Z','rgba(92,31,13,.45)')
  path('M-12 -28L-9 -44H9L12 -28Z','rgba(92,31,13,.45)')
  path('M-18 -44L0 -56L18 -44Z','rgba(92,31,13,.45)')
  line(0,-56,0,-68,'rgba(92,31,13,.45)',2)
 })
 hills(386,24,1.65,'rgba(74,24,10,.62)')
})

// Flapping cut-paper wild geese gliding across the glowing moon
for(let b=0;b<5;b++){
 const bx=110+b*36+time*46
 const by=158+Math.abs(b-2)*15+sin(time*3+b)*5
 const wing=sin(time*7.5+b*1.1)*9
 local(bx,by,0,()=>{
  c.strokeStyle='#2b1007';c.lineWidth=2.6;c.lineCap='round'
  c.beginPath();c.moveTo(-14,wing);c.quadraticCurveTo(-5,-6,0,0);c.quadraticCurveTo(5,-6,14,wing);c.stroke()
 })
}

// Layer 2: Mid-ground arched stone bridge + gnarled left pine + detailed traditional courtyard house
const p2=-camDrift*36
local(p2,0,0,()=>{
 // Arched paper-cut stone bridge
 path('M140 416Q290 356 440 416L440 432H140Z','#220c05')
 path('M204 416Q290 384 376 416Z','rgba(255,214,140,.42)')
 // Bridge wooden railing posts
 for(let i=0;i<=6;i++){
  const u0=i/6,rx=165+u0*250,ry=408-sin(u0*pi)*28
  line(rx,ry,rx,ry-18,'#220c05',3)
  dot(rx,ry-19,2.8,'#220c05')
 }
 c.strokeStyle='#220c05';c.lineWidth=2.5
 c.beginPath();c.moveTo(165,392);c.quadraticCurveTo(290,362,415,392);c.stroke()

 // Gnarled overhanging pine tree on the left
 local(108,418,0,()=>{
  path('M-16 0Q-12 -110 8 -210Q28 -256 96 -264L96 -248Q42 -240 24 -198Q12 -106 16 0Z','#1c0a04')
  path('M18 -176Q68 -188 124 -170L118 -158Q68 -172 16 -160Z','#1c0a04')
  // Cut-paper layered pine needle fans
  ;[[92,-256,34],[128,-248,28],[58,-242,30],[114,-166,32],[74,-170,26],[146,-156,22]].forEach(([nx,ny,nr],idx)=>{
   const sw=sin(time*1.8+idx)*3
   path('M'+(nx-nr+sw)+' '+(ny+6)+'Q'+(nx+sw)+' '+(ny-nr*.72)+' '+(nx+nr+sw)+' '+(ny+6)+'Z','#210d05')
  })
 })

 // Traditional multi-eave courtyard house on right (x ~ 736)
 const hx=736,hy=416
 // Courtyard outer wall & moon-gate
 box(hx-148,hy-74,296,74,'#1c0a04')
 // Main timber house body & upturned flying eaves (@{t3})
 box(hx-104,hy-154,208,154,'#190803')
 path('M'+(hx-134)+' '+(hy-150)+'Q'+(hx-70)+' '+(hy-168)+' '+hx+' '+(hy-214)+'Q'+(hx+70)+' '+(hy-168)+' '+(hx+134)+' '+(hy-150)+'L'+(hx+118)+' '+(hy-138)+'H'+(hx-118)+'Z','#120502')
 // Roof ridge ornaments
 line(hx-54,hy-192,hx+54,hy-192,'#120502',4)
 // Chimney & curling translucent smoke ribbons
 box(hx+68,hy-206,18,44,'#190803')
 for(let s=0;s<6;s++){
  const sm=(time*.38+s/6)%1
  c.save();c.globalAlpha=(1-sm)*(.24+.22*hearthLit)
  dot(hx+77+sin(time*2+s)*14+sm*26,hy-210-sm*88,7+sm*15,'#fff5db')
  c.restore()
 }
 // Two carved lattice windows lighting up sequentially in Beat 2
 const win1=seg(1.7,2.6),win2=seg(2.3,3.3)
 ;[[hx-74,hy-122,42,46,win1],[hx+32,hy-122,42,46,win2]].forEach(([wx,wy,ww,wh,lit])=>{
  box(wx,wy,ww,wh,'#2b1208',2)
  if(lit>.01){
   c.save();c.globalAlpha=lit
   box(wx+2,wy+2,ww-4,wh-4,'#fde68a',1)
   glow(wx+ww/2,wy+wh/2,44,'#fde047',.38)
   c.restore()
  }
  // Delicate traditional lattice mullions (@{t4})
  line(wx+ww/2,wy,wx+ww/2,wy+wh,'#190803',2)
  line(wx,wy+wh/2,wx+ww,wy+wh/2,'#190803',2)
  c.strokeStyle='#190803';c.lineWidth=1.5;c.strokeRect(wx+8,wy+8,ww-16,wh-16)
 })
 // Hanging red-amber paper lantern under eaves
 const lanSw=sin(time*2.6)*.09
 local(hx-104,hy-136,lanSw,()=>{
  line(0,0,0,14,'#120502',1.6)
  glow(0,26,34,'#f97316',.52)
  box(-9,14,18,22,'#f97316',8)
  box(-4,17,8,16,'#fef08a',4)
  line(0,36,0,46,'#b91c1c',2)
 })
 // Courtyard doorway opening in Beat 3 spilling warm golden light trapezoid!
 box(hx-20,hy-82,40,82,'#0e0401')
 if(doorOpen>.01){
  c.save();c.globalAlpha=doorOpen
  box(hx-18,hy-80,36,80,'#fef08a')
  const spill=c.createLinearGradient(hx-18,hy-40,hx-135,hy+10)
  spill.addColorStop(0,'rgba(254,240,138,.62)')
  spill.addColorStop(1,'rgba(254,240,138,0)')
  path('M'+(hx-18)+' '+(hy-80)+'L'+(hx-18)+' '+hy+'L'+(hx-148)+' '+(hy+12)+'L'+(hx-96)+' '+(hy-44)+'Z',spill)
  c.restore()
 }
 // Articulated shadow-puppet Parent & Child walking across bridge toward home!
 const walkP=seg(.15,5.3)
 const px=190+336*walkP
 const bridgeY=px<440?416-sin(clamp01((px-140)/300)*pi)*30:416
 const step=sin(time*5.5)*(1-seg(5.1,5.7))
 // Delicate bamboo control rods (@{t5}) rising subtly into the backlit glow
 line(px+4,bridgeY-102,px+28,96,'rgba(30,10,4,.22)',1.3)
 line(px+72,bridgeY-64,px+94,132,'rgba(30,10,4,.20)',1.1)

 // Parent shadow puppet (articulated robe & arm)
 local(px,bridgeY,0,()=>{
  // Articulated legs
  c.strokeStyle='#140602';c.lineWidth=7.5;c.lineCap='round'
  c.beginPath();c.moveTo(-4,-34);c.lineTo(-4+step*15,-16);c.lineTo(step*20,-2);c.stroke()
  c.beginPath();c.moveTo(4,-34);c.lineTo(4-step*15,-16);c.lineTo(-step*20,-2);c.stroke()
  // Long traditional shadow-cut robe with delicate backlit cutout collar
  path('M-14 -92Q0 -96 14 -92L22 -24Q0 -18 -22 -24Z','#140602')
  // Head silhouette with topknot
  dot(2,-107,13,'#140602');dot(-8,-115,5,'#140602')
  // Articulated arm reaching forward to hold child's hand
  c.lineWidth=5.5
  c.beginPath();c.moveTo(8,-80);c.lineTo(24,-62);c.lineTo(42,-50);c.stroke()
  // Trailing arm
  c.beginPath();c.moveTo(-8,-80);c.lineTo(-20-step*10,-52);c.stroke()
 })

 // Child shadow puppet (slightly ahead, holding a warm glowing paper lantern!)
 const cx2=px+62+doorOpen*18
 const childY=cx2<440?416-sin(clamp01((cx2-140)/300)*pi)*30:416
 const cStep=sin(time*7.2+1)*(1-seg(5.2,5.8))
 // Joined hand link
 line(px+42,bridgeY-50,cx2-16,childY-44,'#140602',4.5)
 local(cx2,childY,0,()=>{
  c.strokeStyle='#140602';c.lineWidth=5.8;c.lineCap='round'
  c.beginPath();c.moveTo(-3,-22);c.lineTo(cStep*12,-2);c.stroke()
  c.beginPath();c.moveTo(3,-22);c.lineTo(-cStep*12,-2);c.stroke()
  path('M-10 -56Q0 -60 10 -56L14 -18H-14Z','#140602')
  dot(0,-68,10,'#140602')
  // Little side hair buns
  dot(-8,-74,4,'#140602');dot(8,-74,4,'#140602')
  // Raised arm holding glowing miniature lantern
  c.lineWidth=4.2
  c.beginPath();c.moveTo(6,-50);c.lineTo(20,-54);c.stroke()
  line(20,-54,20,-42,'#140602',1.6)
  glow(20,-34,26,'#fde047',.7)
  box(14,-42,12,15,'#fb923c',5)
  box(17,-39,6,9,'#fef9c3',3)
 })
})

// Foreground solid stage apron + drifting golden embers/fireflies
box(0,414,960,126,'#120502')
for(let k=0;k<22;k++){
 const fx=(rand(k*13)*880+40+time*16)%920
 const fy=96+rand(k*29)*290+sin(time*2.1+k)*14
 dot(fx,fy,1.8+rand(k+3)*1.8,'rgba(255,243,196,.68)')
}

// Carved sandalwood shadow-theater proscenium frame & corner fretwork
box(0,0,960,28,'#120502');box(0,0,34,540,'#120502');box(926,0,34,540,'#120502')
c.strokeStyle='rgba(254,215,170,.32)';c.lineWidth=1.5;c.strokeRect(42,36,876,374)
// Corner auspicious Chinese fretwork brackets
;[[42,36,1,1],[918,36,-1,1],[42,410,1,-1],[918,410,-1,-1]].forEach(([bx,by,sx,sy])=>{
 c.strokeStyle='rgba(254,215,170,.48)';c.lineWidth=2
 c.beginPath();c.moveTo(bx,by+sy*26);c.lineTo(bx+sx*16,by+sy*26);c.lineTo(bx+sx*16,by+sy*14);c.lineTo(bx+sx*28,by+sy*14);c.lineTo(bx+sx*28,by);c.stroke()
})

// Poetic opening question (fades gently) -> closing carved stage plaque
const qAlpha=seg(.2,.9)*(1-seg(2.5,3.4))
if(qAlpha>.01){
 c.save();c.globalAlpha=qAlpha
 c.textAlign='left'
 c.fillStyle='#3b1407';c.font='800 22px "PingFang SC"';c.fillText('@{t6}',68,78)
 c.restore()
}
const endA=seg(3.7,4.6)
box(286,442,388,64,'rgba(255,243,196,.06)',8)
c.strokeStyle='rgba(254,215,170,.34)';c.lineWidth=1.2;c.strokeRect(286,442,388,64)
c.save();c.globalAlpha=.35+.65*endA
text('@{t7} @{t8} @{t9} @{t10} @{t11} @{t12} @{t13} @{t14} @{t15} @{t16} @{t17}',480,472,21,'#fef3c7','PingFang SC',700)
text('@{t18} @{t19} @{t20} @{t21} · @{t22} @{t23} @{t24} @{t25}',480,494,11,'rgba(254,215,170,.68)','PingFang SC',500)
c.restore()
```

### M13 · Drawn first-person stop motion

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M13 · @{t1} — Authentic 12fps hand-drawn stop-motion object monologue
const fps=12
const qFrame=Math.floor(time*fps)
const q=qFrame/fps
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const qSeg=(a,b)=>eio((q-a)/(b-a))

// Deterministic stop-motion line-boil jitter helper
const jit=(seed,amp=1.9)=>(rand(qFrame*31+seed)-.5)*2*amp

// Helper: draw hand-inked double-pass boiling rectangle
function boilRect(x,y,w,h,r,fillCol,inkCol='#1c1917',lw=3.4,seed=1){
 c.save()
 c.fillStyle=fillCol
 c.beginPath();c.roundRect(x+jit(seed,.8),y+jit(seed+2,.8),w,h,r);c.fill()
 c.strokeStyle=inkCol;c.lineWidth=lw;c.lineJoin='round'
 for(let pass=0;pass<2;pass++){
  c.beginPath()
  c.roundRect(x+jit(seed+pass*7,1.4),y+jit(seed+pass*11+3,1.4),w+jit(seed+pass*13,1.2),h+jit(seed+pass*17,1.2),r)
  c.stroke()
 }
 c.restore()
}
// Helper: translucent masking tape strip holding cut-paper notes
function tape(x,y,w,ang){
 local(x,y,ang,()=>{
  box(-w/2,-11,w,22,'rgba(245,222,160,.74)',2)
  line(-w/2,-11,w/2,-11,'rgba(161,130,72,.28)',1)
  line(-w/2,11,w/2,11,'rgba(161,130,72,.28)',1)
 })
}

// Warm kraft-sketchbook table backdrop with subtle animator peg-bar holes
bg('#f4ecda')
for(let x=48;x<920;x+=44)line(x,40,x,500,'rgba(140,108,68,.065)',1)
for(let y=44;y<500;y+=44)line(40,y,920,y,'rgba(140,108,68,.065)',1)
for(let k=0;k<1100;k++){
 box(rand(k*19)*960,rand(k*37+5)*540,1.6,1.2,k%2?'rgba(105,78,42,.06)':'rgba(255,253,245,.25)')
}
// Top handmade animation sheet punch holes
for(let i=0;i<5;i++)box(338+i*66,14,24,8,'rgba(120,90,52,.22)',4)

// Gentle stop-motion camera lean toward notes in Beat 2, then pull back for finale
const camPan=qSeg(1.9,2.8)*(1-qSeg(3.8,4.6))
c.save()
c.translate(480-camPan*24+jit(91,.9),270+jit(97,.9))
c.scale(1+camPan*.05,1+camPan*.05)
c.translate(-480,-270)

// Left hero character: First-person hand-drawn "Bulletin Crawler Bot" (@{t2})
const enter=qSeg(0,.75)
const hop=Math.abs(sin(q*6.2))*(q>1.8&&q<2.4?14:q>3.7&&q<4.4?16:3)
const talkActive=(q>.65&&q<1.85)||(q>2.1&&q<3.65)||(q>4.0&&q<5.6)
const proudMode=q>3.95
const charX=226+jit(1,2.2),charY=342+(1-enter)*110-hop+jit(2,1.8)
const charTilt=jit(3,.018)+sin(q*3.8)*.025

local(charX,charY,charTilt,()=>{
 // Grounded pencil hatch shadow
 box(-86,86,172,18,'rgba(92,68,38,.18)',9)
 // Stubby bouncing inked legs
 const legW=sin(q*9)*8
 c.strokeStyle='#1c1917';c.lineWidth=7;c.lineCap='round'
 c.beginPath();c.moveTo(-34,74);c.lineTo(-38+legW,92);c.lineTo(-22+legW,92);c.stroke()
 c.beginPath();c.moveTo(34,74);c.lineTo(38-legW,92);c.lineTo(54-legW,92);c.stroke()

 // Wiggling copper wire antenna with pulsing coral signal arcs
 const antAng=.22*sin(q*8.5)+jit(4,.05)
 local(0,-92,antAng,()=>{
  c.strokeStyle='#1c1917';c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(8,-26,0,-52);c.stroke()
  dot(0,-58,12,'#e5432b')
  c.strokeStyle='#1c1917';c.lineWidth=3.2;c.beginPath();c.arc(0,-58,12,0,pi*2);c.stroke()
  for(let r=1;r<=2;r++){
   const rad=18+r*11+((qFrame*3)%10)
   c.strokeStyle='rgba(229,67,43,'+(0.62-r*.22)+')';c.lineWidth=2.5
   c.beginPath();c.arc(0,-58,rad,-pi*.82,-pi*.18);c.stroke()
  }
 })

 // Cut-paper boxy radio/notebook body
 boilRect(-84,-92,168,168,26,'#fffbf0','#1c1917',4.2,11)
 // Warm crayon shading strokes along right edge
 for(let s=0;s<9;s++)line(64,-70+s*16,74,-62+s*16,'rgba(217,119,6,.25)',3)
 // Expressive slate faceplate screen
 boilRect(-64,-68,128,82,14,'#222c3c','#1c1917',3.2,23)

 // Expressive blinking / squinting eyes looking toward the notes in Beat 2
 const lookX=camPan*7
 const blink=(qFrame%29)===0
 if(proudMode){
  // Proud smiling chevron eyes ^ ^
  c.strokeStyle='#fffbf0';c.lineWidth=4.5;c.lineCap='round'
  c.beginPath();c.moveTo(-40,-30);c.lineTo(-28,-42);c.lineTo(-16,-30);c.stroke()
  c.beginPath();c.moveTo(16,-30);c.lineTo(28,-42);c.lineTo(40,-30);c.stroke()
 }else if(blink){
  line(-40,-34,-16,-34,'#fffbf0',4);line(16,-34,40,-34,'#fffbf0',4)
 }else{
  dot(-28,-35,11.5,'#fffbf0');dot(28,-35,11.5,'#fffbf0')
  dot(-26+lookX,-35,4.8,'#1c1917');dot(30+lookX,-35,4.8,'#1c1917')
  dot(-29+lookX,-38,2,'#ffffff');dot(27+lookX,-38,2,'#ffffff')
 }
 // Lip-synced talking mouth
 const mH=talkActive?7+11*Math.abs(sin(q*13.5)):4
 box(-18,-10,36,mH,'#e5432b',6)
 if(mH>10)box(-10,-8,20,4,'#fffbf0',2)
 // Rosy crayon cheek scribbles
 dot(-48,-14,6,'rgba(229,67,43,.45)');dot(48,-14,6,'rgba(229,67,43,.45)')

 // Chest hand-lettered name tag
 boilRect(-54,28,108,30,7,'#fde68a','#1c1917',2.4,37)
 text('@{t3}',0,48,14,'#1c1917','PingFang SC',800)

 // Left waving arm
 const lArm=-.45+sin(q*8)*.28
 local(-84,2,lArm,()=>{
  c.strokeStyle='#1c1917';c.lineWidth=6.5;c.lineCap='round'
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-24,-10,-40,-28);c.stroke()
  dot(-42,-30,7,'#fffbf0');ring(-42,-30,7,'#1c1917',3)
 })

 // Right prop arm: holds magnifying glass in Beat 1-2 -> raises fresh red-stamped news clipping in Beat 3!
 const rArm=proudMode?-.65+sin(q*7)*.12:-.2+sin(q*6)*.18
 local(84,4,rArm,()=>{
  c.strokeStyle='#1c1917';c.lineWidth=6.5;c.lineCap='round'
  c.beginPath();c.moveTo(0,0);c.lineTo(42,-22);c.stroke()
  if(!proudMode){
   // Hand-drawn magnifying glass
   dot(58,-34,20,'rgba(186,230,253,.65)')
   ring(58,-34,20,'#1c1917',4)
   line(48,-40,56,-46,'#ffffff',3)
  }else{
   // Raised freshly-caught news clipping with red starburst!
   boilRect(16,-88,78,58,6,'#ffffff','#1c1917',3,49)
   line(28,-72,80,-72,'#e5432b',4)
   line(28,-58,74,-58,'#64748b',3)
   line(28,-46,66,-46,'#64748b',3)
   dot(86,-80,14,'#e5432b')
   text('+2',86,-75,12,'#ffffff','Menlo',800)
  }
 })
})

// Beat 1: Top-right torn speech bubble with first-person opening line
const b1=qSeg(.45,1.05)
if(b1>.01){
 c.save();c.globalAlpha=b1
 local(666+jit(51,1.3),136+(1-b1)*24+jit(52,1.3),-.015+jit(53,.01),()=>{
  box(-210,-62,424,132,'rgba(92,68,38,.12)',22)
  boilRect(-216,-68,424,132,22,'#fffdf7','#1c1917',3.8,61)
  // Bubble pointer tail toward bot
  path('M-212 18L-252 44L-198 46Z','#fffdf7')
  line(-212,18,-252,44,'#1c1917',3.6);line(-252,44,-198,46,'#1c1917',3.6)
  c.textAlign='left'
  c.fillStyle='#1c1917';c.font='800 26px "PingFang SC"';c.fillText('“@{t4}”',-188,-16)
  c.fillStyle='#57534e';c.font='600 17px "PingFang SC"';c.fillText('@{t5}',-188,28)
 })
 c.restore()
}

// Beat 2: Two taped sticky-note prop cards slapped onto the sketchbook table!
const n1=qSeg(1.85,2.45),n2=qSeg(2.65,3.25)
if(n1>.01){
 c.save();c.globalAlpha=n1
 local(548+jit(63,1.2),304+(1-n1)*42+jit(64,1.2),-.038+jit(65,.01),()=>{
  box(-88,-56,180,118,'rgba(92,68,38,.13)',8)
  boilRect(-92,-60,180,118,8,'#fef08a','#1c1917',3.2,71)
  tape(0,-62,64,.08)
  c.textAlign='left'
  c.fillStyle='#b45309';c.font='800 13px "Menlo"';c.fillText('08:00 @{t6}',-74,-28)
  c.fillStyle='#1c1917';c.font='800 19px "PingFang SC"';c.fillText('@{t7} 14 @{t8}',-74,4)
  c.fillStyle='#57534e';c.font='600 13px "PingFang SC"';c.fillText('@{t9}',-74,32)
 })
 c.restore()
}
if(n2>.01){
 c.save();c.globalAlpha=n2
 local(786+jit(73,1.2),308+(1-n2)*42+jit(74,1.2),.032+jit(75,.01),()=>{
  box(-88,-56,180,118,'rgba(92,68,38,.13)',8)
  boilRect(-92,-60,180,118,8,'#dcfce7','#1c1917',3.2,81)
  tape(0,-62,64,-.09)
  c.textAlign='left'
  c.fillStyle='#15803d';c.font='800 13px "Menlo"';c.fillText('AI @{t10}',-74,-28)
  c.fillStyle='#1c1917';c.font='800 19px "PingFang SC"';c.fillText('@{t11} 98% @{t12}',-74,4)
  c.fillStyle='#57534e';c.font='600 13px "PingFang SC"';c.fillText('@{t13}',-74,32)
 })
 c.restore()
}

// Hand-drawn red crayon connecting arrow between notes
const arrP=qSeg(2.95,3.55)
if(arrP>.01){
 stroke('M644 298Q668 282 688 298',arrP,'#e5432b',4)
}

// Beat 3: Bold hand-stamped closing pledge strip with starburst accents
const stampF=qSeg(3.9,4.5)
if(stampF>.01){
 c.save();c.globalAlpha=stampF
 const sc=1.22-.22*stampF
 local(666+jit(83,1.2),444+jit(84,1.2),-.018+jit(85,.008),()=>{
  c.scale(sc,sc)
  boilRect(-208,-38,416,76,12,'#1c1917','#1c1917',3,89)
  // Decorative red seal stamp on left
  dot(-162,0,22,'#e5432b')
  text('@{t14}',-162,7,18,'#fffbf0','PingFang SC',800)
  c.textAlign='left'
  c.fillStyle='#fde68a';c.font='800 21px "PingFang SC"';c.fillText('@{t15} 2 @{t16} · @{t17}',-126,8)
 })
 // Hand-drawn ink excitement sparks around the stamp
 ;[[-228,-18,-1],[226,-22,1]].forEach(([sx,sy,dir],idx)=>{
  const sp=1+.15*sin(q*10+idx)
  local(666+sx,444+sy,0,()=>{
   c.scale(sp,sp)
   line(0,0,dir*16,-14,'#e5432b',3.2)
   line(0,6,dir*20,2,'#e5432b',3.2)
   line(0,12,dir*14,16,'#e5432b',3.2)
  })
 })
 c.restore()
}

c.restore() // end camera
```

### M14 · Pixel parallax track

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M14 · @{t1} — Crisp 5-layer pixel-art runner with dynamic jumps, turbo boost & biome dawn shift
c.imageSmoothingEnabled=false
const P4=4 // base pixel unit (4 logical px = 8 physical px at 1920x1080)
const snap=v=>Math.floor(v/P4)*P4
const pBox=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(snap(x),snap(y),Math.ceil(w/P4)*P4,Math.ceil(h/P4)*P4)}
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const mix=(a,b,k)=>a+(b-a)*k
const mixHex=(h1,h2,k)=>{
 const f=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]
 const a=f(h1),b=f(h2)
 return 'rgb('+Math.round(mix(a[0],b[0],k))+','+Math.round(mix(a[1],b[1],k))+','+Math.round(mix(a[2],b[2],k))+')'
}

// Smooth world scroll integrating a Beat 2 turbo acceleration!
const turbo=seg(2.05,2.55)*(1-seg(4.4,5.4))
const dawn=seg(3.6,5.5)
// Distance travelled (integral-like smooth monotonic progression)
const dist=time*175+Math.max(0,time-2.1)*135*(1-.25*seg(4.6,5.9))

// Layer 0: Dithered pixel gradient sky (indigo dusk -> vibrant synth violet -> coral sunrise)
const skyBands=[
 [0,72,mixHex('#100e28','#231942',dawn)],
 [72,72,mixHex('#1b1642','#46235c',dawn)],
 [144,68,mixHex('#2d1e5c','#7e2d5e',dawn)],
 [212,68,mixHex('#47276c','#c24652',dawn)],
 [280,124,mixHex('#5f3275','#ec7b4c',dawn)]
]
skyBands.forEach(([y,h,col])=>pBox(0,y,960,h,col))
// Pixel horizontal checkerboard dithering between sky bands
for(let b=1;b<skyBands.length;b++){
 const by=skyBands[b][0],col=skyBands[b-1][2]
 for(let x=0;x<960;x+=8)pBox(x,by,4,4,col)
}

// Twinkling pixel stars & stepped pixel sun/moon
for(let i=0;i<42;i++){
 const sx=snap(rand(i*17)*960),sy=snap(rand(i*29+3)*210)
 const tw=(Math.floor(time*5+i)%5)===0?6:4
 pBox(sx,sy,tw,tw,i%4===0?'#fde047':'rgba(255,255,255,'+(.8-.45*dawn)+')')
}
// Rising pixel dawn sun emerging behind mountains in Beat 3
if(dawn>.05){
 const sunY=340-dawn*136
 const sunRows=[[3,0,6],[2,1,8],[1,2,10],[0,3,12],[0,4,12],[0,5,12],[1,6,10],[2,7,8],[3,8,6]]
 sunRows.forEach(([dx,dy,dw])=>pBox(724+dx*8,sunY+dy*8,dw*8,8,dy<4?'#fef08a':'#fb923c'))
}

// Layer 1 (0.14x): Far stepped pixel mountain silhouettes
const mOff=(dist*.14)%280
for(let i=-1;i<5;i++){
 const mx=snap(i*280-mOff)
 for(let s=0;s<11;s++){
  pBox(mx+s*12,372-s*12,280-s*24,14,mixHex('#1e163d','#391f4d',dawn))
 }
 // Pixel highlight edge on right slope
 for(let s=4;s<11;s++)pBox(mx+264-s*12,372-s*12,8,12,mixHex('#3a2968','#87355e',dawn))
}

// Layer 2 (0.38x): Midground dense neon pixel city skyline with antennas & glowing billboards
const cOff=(dist*.38)%360
const bSpecs=[[0,144,56,0],[64,212,68,1],[140,124,52,2],[200,184,72,0],[280,152,64,1]]
for(let i=-1;i<4;i++){
 const bx=snap(i*360-cOff)
 bSpecs.forEach(([dx,bh,bw,kind],j)=>{
  const x0=bx+dx,y0=400-bh
  pBox(x0,y0,bw,bh,mixHex('#291e52','#32214a',dawn))
  pBox(x0,y0,bw,8,'#4c3682')
  // Rooftop antenna
  if(j===1||j===3){pBox(x0+bw/2-2,y0-28,4,28,'#64748b');pBox(x0+bw/2-4,y0-32,8,8,'#ef4444')}
  // Glowing neon pixel windows
  for(let wy=y0+16;wy<388;wy+=18){
   for(let wx=x0+8;wx<x0+bw-12;wx+=14){
    if(rand(wx*.09+wy*.07+j)>.42){
     pBox(wx,wy,8,10,kind===0?'#38bdf8':kind===1?'#f472b6':'#fde047')
    }
   }
  }
 })
}

// Layer 3 (0.72x): Elevated pixel viaduct arches & glowing street lamps
const vOff=(dist*.72)%160
for(let i=-1;i<8;i++){
 const vx=snap(i*160-vOff)
 pBox(vx,368,160,8,'#1e293b')
 pBox(vx+12,376,16,28,'#1e293b')
 // Street lamp post with glowing cyan/amber pixel lantern
 pBox(vx+84,324,4,76,'#475569')
 pBox(vx+80,320,16,8,'#94a3b8')
 pBox(vx+84,328,12,8,dawn>.4?'#fde047':'#38bdf8')
}

// Layer 4 (1.0x fast): Foreground pixel track deck, speed chevrons & milestone posts
pBox(0,400,960,140,'#111322')
pBox(0,400,960,8,turbo>.3?'#38bdf8':'#e5432b')
const tOff=dist%64
for(let i=-1;i<17;i++){
 const tx=snap(i*64-tOff)
 pBox(tx,408,32,12,'#242746')
 pBox(tx+32,420,32,12,'#1a1c36')
 pBox(tx+8,452,24,4,'#334155')
}

// Interactive world items synced to exact runner X (rx = 292)
const rx=292,groundY=398
// Hurdle world X positions -> runner jumps smoothly right over each one!
const hurdleXs=[520,1040,1460]
let jumpH=0
hurdleXs.forEach(hxWorld=>{
 const sx=hxWorld-dist+260
 // Parabolic jump envelope when runner approaches hurdle
 const dRel=sx-rx
 if(Math.abs(dRel)<118){
  const j=Math.cos((dRel/118)*pi/2)
  jumpH=Math.max(jumpH,j*j*88)
 }
 if(sx>-40&&sx<1000){
  // Striped pixel energy hurdle
  pBox(sx-8,groundY-44,16,44,'#e5432b')
  pBox(sx-4,groundY-44,8,44,'#fef08a')
  pBox(sx-12,groundY-48,24,8,'#f8fafc')
  pBox(sx-12,groundY-8,24,8,'#475569')
 }
})

// Turbo speed pad on ground at world X = 735 (hit right at Beat 2 ~ t = 2.1s!)
const padX=735-dist+260
if(padX>-80&&padX<1020){
 pBox(padX-36,groundY-6,72,10,'#0ea5e9')
 for(let k=0;k<3;k++)pBox(padX-24+k*20,groundY-10,12,6,'#e0f2fe')
}

// Finish beacon gate in Beat 3 (world X = 1780 -> enters view ~ 4.3s, runner zooms past ~ 4.9s)
const gateX=1780-dist+260
if(gateX>-80&&gateX<1020){
 pBox(gateX-6,260,12,140,'#e2e8f0')
 pBox(gateX-48,244,96,32,'#0f172a')
 pBox(gateX-44,248,88,24,'#e5432b')
 text('03 KM',gateX,266,14,'#fef08a','Menlo',800)
}

// Floating collectible golden pixel coins with burst sparkle on pickup!
const coinWorlds=[[420,336],[520,282],[620,336],[920,328],[1040,276],[1150,328],[1350,330],[1460,274],[1580,324]]
let collected=0
coinWorlds.forEach(([cxW,cyW],idx)=>{
 const sx=cxW-dist+260
 if(sx<rx+10){
  collected++
  // Pickup pixel sparkle burst for 140px after passing runner
  const age=rx+10-sx
  if(age<120){
   const sp=age/120
   for(let d=0;d<6;d++){
    const ang=d*pi/3+idx
    pBox(rx+cos(ang)*sp*46,cyW+sin(ang)*sp*38,6,6,d%2?'#fef08a':'#38bdf8')
   }
  }
 }else if(sx<1000){
  const bob=sin(time*6+idx)*6
  pBox(sx-8,cyW+bob-10,16,20,'#eab308')
  pBox(sx-4,cyW+bob-14,8,28,'#eab308')
  pBox(sx-4,cyW+bob-6,8,12,'#fef9c3')
 }
})

// Hero pixel runner sprite drawing function (with 4-frame stride + flowing scarf!)
function drawHero(hx,hy,alpha=1,tint=null){
 c.save();c.globalAlpha=alpha
 const runFrame=Math.floor(time*(turbo>.3?18:12))%4
 const inAir=jumpH>12
 // Fluttering 4-segment vermilion pixel scarf
 for(let k=0;k<4;k++){
  pBox(hx-20-k*10,hy-34+sin(time*16+k*.9)*5+k*2,10,8,tint||'#e5432b')
 }
 // Head & visor
 pBox(hx-10,hy-58,24,20,tint||'#f8fafc')
 pBox(hx-10,hy-58,24,6,tint||'#e5432b') // headband
 pBox(hx+4,hy-50,10,6,tint||'#0f172a') // visor
 pBox(hx+8,hy-48,4,4,tint||'#38bdf8') // eye glint
 // Jacket torso
 pBox(hx-12,hy-38,24,22,tint||'#38bdf8')
 pBox(hx-8,hy-34,16,14,tint||'#0f172a')
 // Animated pixel legs
 if(inAir){
  pBox(hx-14,hy-16,12,10,tint||'#f8fafc')
  pBox(hx+4,hy-18,12,12,tint||'#f8fafc')
 }else{
  const l1=runFrame===0||runFrame===2?-8:runFrame===1?-16:4
  const l2=runFrame===0||runFrame===2?6:runFrame===1?12:-10
  pBox(hx+l1,hy-16,10,16,tint||'#f8fafc')
  pBox(hx+l2,hy-16,10,16,tint||'#cbd5e1')
 }
 c.restore()
}

// Cyan turbo afterimages during Beat 2 high-speed sprint
const heroY=groundY-jumpH
if(turbo>.12){
 drawHero(rx-28,heroY+4,turbo*.35,'#38bdf8')
 drawHero(rx-56,heroY+8,turbo*.18,'#7dd3fc')
}
// Ground dust puffs while running
if(jumpH<8){
 for(let d=0;d<4;d++){
  const dp=(time*9+d)%4
  pBox(rx-26-dp*16,groundY-8-dp*3,10-dp*2,10-dp*2,'rgba(248,250,252,'+(.45-dp*.1)+')')
 }
}
drawHero(rx,heroY,1,null)

// Celebratory pixel fireworks in Beat 3 dawn sky
const fwP=seg(4.2,5.8)
if(fwP>.02){
 ;[[660,156,'#fde047'],[810,132,'#38bdf8'],[540,174,'#f472b6']].forEach(([fx,fy,fCol],idx)=>{
  const lp=clamp01((fwP-idx*.14)/.55)
  if(lp>0&&lp<1){
   for(let a=0;a<12;a++){
    const ang=a*pi/6,rad=lp*56
    pBox(fx+cos(ang)*rad,fy+sin(ang)*rad,6,6,fCol)
   }
  }
 })
}

// Crisp retro arcade telemetry bar at top (concrete game HUD, zero meta labels)
pBox(32,24,896,44,'rgba(15,23,42,.84)')
c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=2;c.strokeRect(32,24,896,44)
c.textAlign='left'
c.fillStyle='#fde047';c.font='800 15px "Menlo"';c.fillText('@{t2} '+(dist/520).toFixed(1)+' KM',54,52)
c.fillStyle=turbo>.3?'#38bdf8':'#94a3b8';c.fillText(turbo>.3?'@{t3} ×2.4':'@{t4} ×1.0',264,52)
c.textAlign='right'
c.fillStyle='#f8fafc';c.fillText('@{t5} ×'+String(collected).padStart(2,'0')+'   @{t6} '+String(Math.floor(dist*3+collected*150)).padStart(5,'0'),906,52)
c.textAlign='center'
text('@{t7}',480,492,15,'#cbd5e1','PingFang SC',700)
```

### M15 · Slit scan

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M15 · @{t1} — Optical chronophotography slit-scan stretching moving oscillators into a time sculpture
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))

// Deep optical darkroom slate backdrop
const bgG=c.createRadialGradient(480,270,40,480,270,560)
bgG.addColorStop(0,'#111827');bgG.addColorStop(1,'#060910')
bg(bgG)

// Precision optical bench coordinate grid & top/bottom vernier scales
const xL=148,xR=876,yTop=96,yBot=446,spanW=xR-xL
for(let i=0;i<=12;i++){
 const gx=xL+i*(spanW/12)
 line(gx,yTop,gx,yBot,'rgba(148,163,184,.08)',1)
 line(gx,yBot,gx,yBot+(i%2===0?12:6),'rgba(148,163,184,.42)',1.2)
 if(i%3===0)text((i*.5).toFixed(1)+'s',gx,yBot+26,11,'#64748b','Menlo',600)
}
for(let j=0;j<=4;j++){
 const gy=yTop+j*((yBot-yTop)/4)
 line(xL,gy,xR,gy,'rgba(148,163,184,.08)',1)
}
line(xL,yBot,xR,yBot,'rgba(148,163,184,.36)',1.4)
line(xL,yTop,xR,yTop,'rgba(148,163,184,.22)',1)

// Slit scan cursor sweeps continuously from left to right across 0.1s -> 5.3s, with living shimmer to 6.0s
const scanP=clamp01(.04+.94*seg(.08,5.25))
const scanX=xL+scanP*spanW

// Harmonic wave function recorded at each vertical time slice s in [0, 1]
// Beat 1 (s<0.35): smooth single wave; Beat 2 (0.35..0.78): harmonic doubling + braided twin wave; Beat 3: grand crest
function sampleWave(s){
 const freqMod=1+1.15*eio((s-.28)/.45)
 const ph=s*11.5*freqMod-time*.55
 const y1=286+sin(ph)*70+cos(ph*.52)*18
 const h1=44*(.62+.38*Math.abs(cos(ph*.85)))*(.75+.25*sin(s*pi))
 const y2=286-sin(ph*1.18+1.1)*58*eio((s-.24)/.35)
 const h2=24*eio((s-.24)/.35)*(.65+.35*sin(ph))
 return {y1,h1,y2,h2}
}

// Render 190 crisp vertical temporal slices painted behind the glowing slit aperture
const slices=190,slW=spanW/slices+1.2
for(let i=0;i<slices;i++){
 const s=i/(slices-1),sx=xL+s*spanW
 if(sx>scanX)break
 const wv=sampleWave(s)
 // Subtle vertical exposure scanline brightness modulation
 const micro=.88+.12*sin(i*1.9+time*4)
 // Secondary cyan-indigo harmonic ribbon (emerges in Beat 2!)
 if(wv.h2>2){
  box(sx,wv.y2-wv.h2*1.35,slW,wv.h2*2.7,'rgba(56,189,248,.13)')
  box(sx,wv.y2-wv.h2,slW,wv.h2*2,'rgba(56,189,248,'+(.68*micro)+')')
  box(sx,wv.y2-wv.h2*.34,slW,wv.h2*.68,'rgba(224,242,254,'+(.82*micro)+')')
 }
 // Primary sculptural vermilion-gold-ivory time ribbon
 box(sx,wv.y1-wv.h1*1.28,slW,wv.h1*2.56,'rgba(229,67,43,.16)')
 box(sx,wv.y1-wv.h1,slW,wv.h1*2,'rgba(229,67,43,'+(.92*micro)+')')
 box(sx,wv.y1-wv.h1*.52,slW,wv.h1*1.04,'rgba(245,158,11,'+(.94*micro)+')')
 box(sx,wv.y1-wv.h1*.16,slW,wv.h1*.32,'rgba(255,248,231,.95)')
 // Crisp hairline slice demarcation every 6th slice to reinforce time-slice physicality
 if(i%6===0)box(sx,wv.y1-wv.h1,1,wv.h1*2,'rgba(10,14,24,.28)')
}

// Left vertical source chamber: shows the live bobbing physical orb BEFORE it gets stretched by the slit!
box(44,yTop,82,yBot-yTop,'rgba(15,23,42,.86)',10)
c.strokeStyle='rgba(148,163,184,.28)';c.lineWidth=1.2;c.beginPath();c.roundRect(44,yTop,82,yBot-yTop,10);c.stroke()
line(85,yTop+18,85,yBot-18,'rgba(148,163,184,.22)',1)
const liveW=sampleWave(scanP)
// Live secondary cyan orb
if(liveW.h2>3){
 shade(85,liveW.y2,24,'#38bdf8');dot(85,liveW.y2,9,'#7dd3fc')
}
// Live primary golden-coral orb oscillating in vertical chamber
shade(85,liveW.y1,38,'#f59e0b')
dot(85,liveW.y1,18,'#e5432b')
dot(85,liveW.y1,10,'#fde047')
dot(85,liveW.y1,4,'#ffffff')
text('@{t2}',85,yBot+26,11,'#94a3b8','PingFang SC',600)
// Subtle horizontal projection guide from live orb right into the moving slit
c.save();c.setLineDash([4,5])
line(104,liveW.y1,scanX,liveW.y1,'rgba(253,224,71,.36)',1.2)
c.restore()

// Luminous vertical slit aperture beam sweeping across the frame
c.save()
c.shadowColor='#38bdf8';c.shadowBlur=20
line(scanX,yTop-6,scanX,yBot+6,'#e0f2fe',2.4)
c.restore()
// Aperture jaws top & bottom
path('M'+(scanX-7)+' '+(yTop-10)+'H'+(scanX+7)+'L'+scanX+' '+(yTop+2)+'Z','#38bdf8')
path('M'+(scanX-7)+' '+(yBot+10)+'H'+(scanX+7)+'L'+scanX+' '+(yBot-2)+'Z','#38bdf8')
// Capture lens ring right at the intersection of slit & orb
shade(scanX,liveW.y1,42,'#fbbf24')
ring(scanX,liveW.y1,22,'#ffffff',2.2)
dot(scanX,liveW.y1,5,'#fef08a')

// Beat 3: Dual optical caliper callouts comparing slow crest vs fast harmonic compression
const cal1=seg(3.65,4.3),cal2=seg(4.15,4.8)
const drawCaliper=(sPos,title,note,alpha,col)=>{
 if(alpha<.02)return
 const cx0=xL+sPos*spanW,wv=sampleWave(sPos)
 c.save();c.globalAlpha=alpha
 c.setLineDash([3,3]);line(cx0,yTop+12,cx0,wv.y1-wv.h1-6,col,1.4);c.setLineDash([])
 dot(cx0,wv.y1,5,col);ring(cx0,wv.y1,10,col,1.5)
 box(cx0-68,yTop+10,136,44,'rgba(10,14,24,.9)',8)
 c.strokeStyle=col;c.lineWidth=1.2;c.beginPath();c.roundRect(cx0-68,yTop+10,136,44,8);c.stroke()
 text(title,cx0,yTop+28,12,col,'PingFang SC',800)
 text(note,cx0,yTop+45,10,'#cbd5e1','Menlo',600)
 c.restore()
}
drawCaliper(.22,'@{t3}','@{t4} · @{t5}',cal1,'#fbbf24')
drawCaliper(.68,'@{t6}','@{t7} · @{t8}',cal2,'#38bdf8')

// Clean documentary masthead & optical readout
c.textAlign='left'
c.fillStyle='#f8fafc';c.font='800 26px "PingFang SC"';c.fillText('@{t9}',44,54)
c.fillStyle='#94a3b8';c.font='500 13px "PingFang SC"';c.fillText('@{t10}',44,76)
// Live exposure slice badge top-right
box(728,32,148,40,'rgba(15,23,42,.88)',8)
c.strokeStyle='rgba(56,189,248,.42)';c.lineWidth=1.2;c.beginPath();c.roundRect(728,32,148,40,8);c.stroke()
c.textAlign='center'
c.fillStyle='#7dd3fc';c.font='700 11px "Menlo"';c.fillText('@{t11} '+Math.round(scanP*190)+' / 190',802,49)
c.fillStyle='#cbd5e1';c.font='600 10px "Menlo"';c.fillText('Δt = 16.7 ms',802,64)
text('@{t12}',480,512,13,'#94a3b8','PingFang SC',600)
```

### M16 · Magnetic flip dots

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M16 · @{t1} — Tactile 28x12 physical electromechanical flip-dot board cycling 3 kinetic patterns
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}

// Dark studio concrete wall backdrop with soft overhead gallery spotlight
const wallG=c.createRadialGradient(480,140,60,480,290,580)
wallG.addColorStop(0,'#1b2321');wallG.addColorStop(1,'#090d0c')
bg(wallG)

// Brushed dark-anodized aluminum board chassis with multi-layer shadow
c.save()
c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=40;c.shadowOffsetY=18
box(52,66,856,412,'#141c1a',18)
c.restore()
// Subtle metallic outer bevel rim
const rimG=c.createLinearGradient(52,66,908,478)
rimG.addColorStop(0,'rgba(255,255,255,.22)');rimG.addColorStop(.5,'rgba(255,255,255,.04)');rimG.addColorStop(1,'rgba(255,255,255,.14)')
c.strokeStyle=rimG;c.lineWidth=2.2;c.beginPath();c.roundRect(52,66,856,412,18);c.stroke()
// Recessed inner display well
box(74,116,812,320,'#090e0c',10)
c.strokeStyle='rgba(255,255,255,.07)';c.lineWidth=1;c.strokeRect(74,116,812,320)

// 4 corner brass slotted mounting screws
;[[70,84],[890,84],[70,460],[890,460]].forEach(([sx,sy])=>{
 dot(sx,sy,5.5,'#374440');dot(sx-.8,sy-.8,4.2,'#4b5c57')
 line(sx-3.5,sy-1.5,sx+3.5,sy+1.5,'#090d0c',1.6)
})

// Industrial station bezel header (authentic transit board copy, zero meta labels)
c.textAlign='left'
c.fillStyle='#e2e8f0';c.font='800 16px "PingFang SC"';c.fillText('04 @{t2} · @{t3}',96,97)
const secTick=Math.floor(time)
const clk='08:42:'+String(12+secTick).padStart(2,'0')
c.textAlign='right'
dot(782,92,4.5,time>3.7?'#e5432b':'#f6cf3a')
c.fillStyle='#cbd5e1';c.font='700 14px "Menlo"';c.fillText(clk,866,97)

// Three distinct 28x12 flip-dot bitmaps ('0'=matte charcoal, '1'=signal yellow, '2'=vermilion accent)
// Pattern A (Beat 1: 0.0–1.9s): Bold departure chevrons + "03"
const patA=[
 '0000000000000000000000000000',
 '0011000011000000022220022220',
 '0001100001100000220022000022',
 '0000110000110000220022000022',
 '0000011000011000220022002220',
 '0000001100001100220022000022',
 '0000001100001100220022000022',
 '0000011000011000220022000022',
 '0000110000110000220022000022',
 '0001100001100000022220022220',
 '0011000011000000000000000000',
 '0000000000000000000000000000'
]
// Pattern B (Beat 2: 1.9–3.8s): Rising kinetic growth bar-chart + bold ascending arrow!
const patB=[
 '0000000000000000000000000000',
 '0000000000000000000002222200',
 '0000000000000000000000022200',
 '0000000000000000000000220200',
 '0000000000000000011102200000',
 '0000000000001110011122000000',
 '0000000111001110011100000000',
 '0011100111001110011100000000',
 '0011100111001110011100000000',
 '0011100111001110011100000000',
 '0011111111111111111111111100',
 '0000000000000000000000000000'
]
// Pattern C (Beat 3: 3.8–6.0s): Iconic high-contrast "GO >>" with animated marching vermilion chevrons!
const patC=[
 '0000000000000000000000000000',
 '0001111100011110000000000000',
 '0011000110110011002200022000',
 '0011000000110011000220002200',
 '0011000000110011000022000220',
 '0011011110110011000002200022',
 '0011000110110011000002200022',
 '0011000110110011000022000220',
 '0011000110110011000220002200',
 '0001111100011110002200022000',
 '0000000000000000000000000000',
 '0000000000000000000000000000'
]

const cols=28,rows=12
const discColor=ch=>ch==='1'?'#f6cf3a':ch==='2'?'#e5432b':'#222d2a'

// Marching wave offset for Pattern C right-hand chevrons after 4.6s so Beat 3 stays alive!
const march=Math.floor(Math.max(0,time-4.4)*5)%3

for(let r=0;r<rows;r++){
 for(let k=0;k<cols;k++){
  const dx=96+k*28.4,dy=136+r*25.4
  // Recessed dark mechanical socket with subtle inner lip
  dot(dx,dy,10.8,'#050807')
  ring(dx,dy,10.8,'rgba(255,255,255,.04)',.8)

  // Sample pattern C with subtle marching shift on the chevron zone (k >= 17)
  let cChar=patC[r][k]
  if(k>=17&&time>4.5){
   const srcK=17+((k-17-march+11)%11)
   cChar=patC[r][srcK]
  }
  const aChar=patA[r][k]
  const bChar=patB[r][k]

  // Determine active transition state for this disc (3 crisp staggered mechanical waves!)
  let fromCol='#222d2a',toCol=discColor(aChar),flipP=0
  if(time<1.85){
   // Wave 1: diagonal left-to-right flip into Pattern A
   const t0=.12+k*.032+r*.026
   flipP=eio((time-t0)/.36)
  }else if(time<3.65){
   // Wave 2: radial ripple from center flipping Pattern A -> Pattern B
   const distC=Math.hypot(k-13.5,r-5.5)
   const t0=1.88+distC*.065
   fromCol=discColor(aChar);toCol=discColor(bChar)
   flipP=eio((time-t0)/.38)
  }else{
   // Wave 3: column-by-column mechanical waterfall flipping Pattern B -> Pattern C
   const t0=3.68+k*.028+(r%2)*.03
   fromCol=discColor(bChar);toCol=discColor(cChar)
   flipP=eio((time-t0)/.34)
  }

  // Only physically flip if color actually changes (or during dramatic Wave 2/3 sweep impulse)
  const needsFlip=fromCol!==toCol
  const effP=needsFlip?flipP:1
  const cosA=cos(effP*pi)
  const showingNew=effP>.5
  const faceCol=showingNew?toCol:fromCol
  const scaleX=Math.max(.09,Math.abs(cosA))
  const edgeGlint=needsFlip&&Math.abs(cosA)<.48?(1-Math.abs(cosA)/.48):0

  local(dx,dy,-.12,()=>{
   // Cast flip shadow inside socket
   c.save();c.scale(scaleX,1)
   dot(1.2,1.6,9.8,'rgba(0,0,0,.45)')
   dot(0,0,9.6,faceCol)
   // Specular metallic sheen as disc rotates through 90 degrees
   if(edgeGlint>.01)dot(0,0,9.6,'rgba(255,255,255,'+(.52*edgeGlint)+')')
   // Subtle top crescent highlight + center magnetic dimple
   if(faceCol!=='#222d2a'){
    dot(-2,-2.2,3.2,'rgba(255,255,255,.22)')
   }
   dot(0,0,1.7,'rgba(0,0,0,.28)')
   c.restore()
  })
 }
}

// Bottom status strip synced cleanly to the 3 phases
const phaseIdx=time<1.85?0:time<3.65?1:2
const phaseNames=['@{t4} · @{t5}','@{t6} · @{t7}','@{t8} · @{t9}']
const barProg=clamp01(time/5.4)
box(96,450,470,6,'#090e0c',3)
box(96,450,470*barProg,6,phaseIdx===2?'#e5432b':'#f6cf3a',3)
c.textAlign='right'
c.fillStyle=phaseIdx===2?'#fb7185':'#f6cf3a';c.font='700 13px "PingFang SC"';c.fillText(phaseNames[phaseIdx],866,457)
c.textAlign='center'
text('@{t10} · @{t11}',480,514,13,'#94a3b8','PingFang SC',600)
```

### M17 · Caustic refraction

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M17 · @{t1} — Refractive water caustic interference network & chromatic dispersion over sunlit archival sheet
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const glow=(x,y,r,hex,a)=>{c.save();c.globalAlpha*=a;shade(x,y,r,hex);c.restore()}

// Beat-driven sunlight warmth & wave interference intensity
const wave2=seg(1.75,3.35)
const diagramP=seg(2.2,4.1)
const goldSun=seg(3.6,5.6)

// Sunlit shallow Mediterranean pool gradient
const poolG=c.createLinearGradient(0,0,960,540)
poolG.addColorStop(0,'#217b85')
poolG.addColorStop(.52,'#145b66')
poolG.addColorStop(1,'#0c3a44')
bg(poolG)

// Deep submerged pool tile hints & caustic floor depth blooms
for(let x=0;x<960;x+=120)line(x,0,x-40,540,'rgba(255,255,255,.04)',1)
for(let y=0;y<540;y+=120)line(0,y,960,y+24,'rgba(255,255,255,.04)',1)
glow(230+sin(time*.8)*36,150,270,'#5eead4',.38)
glow(740+cos(time*.7)*30,370,290,'#38bdf8',.32)
if(goldSun>.02)glow(480+goldSun*70,210,320,'#fde047',.22*goldSun)

// Subtle camera float + gentle buoyant tilt of the submerged archival card
const cardTilt=-.042+.024*sin(time*.7)+.018*goldSun
const cardY=272+sin(time*1.2)*4+(1-seg(0,1.2))*24

// Submerged soft water-refracted shadow underneath paper card
local(488,cardY+16,cardTilt,()=>{
 box(-326,-186,652,372,'rgba(6,28,34,.42)',6)
})

// Cotton archival specimen sheet receiving the refracted light
local(480,cardY,cardTilt,()=>{
 // Paper base with subtle warm ivory gradient
 const pg=c.createLinearGradient(-326,-186,326,186)
 pg.addColorStop(0,'#fbf8f0');pg.addColorStop(1,'#efe9d8')
 box(-326,-186,652,372,pg,4)
 // Paper fibers
 for(let k=0;k<420;k++){
  box(-320+rand(k*17)*640,-180+rand(k*29+3)*360,2,.8,'rgba(20,76,86,.045)')
 }
 // Double hairline architectural border
 c.strokeStyle='rgba(15,76,92,.22)';c.lineWidth=1.2;c.strokeRect(-300,-162,600,324)
 c.strokeStyle='rgba(15,76,92,.10)';c.lineWidth=1;c.strokeRect(-294,-156,588,312)

 // Left editorial column: domain-authentic optics notes
 const txtA=seg(.2,1.1)
 c.save();c.globalAlpha=txtA
 c.textAlign='left'
 c.fillStyle='#0f5b69';c.font='700 12px "Menlo"';c.fillText('@{t2} n = 1.333  ·  @{t3} 520 nm',-272,-124)
 c.fillStyle='#102a33';c.font='800 40px "PingFang SC"';c.fillText('@{t4}',-272,-68)
 c.fillStyle='#3b5b66';c.font='500 15px "PingFang SC"';c.fillText('@{t5}',-272,-28)
 c.fillText('@{t6}',-272,-6)

 // Key physical metrics on bottom-left
 const metA=seg(1.4,2.4)
 c.globalAlpha=metA
 ;[['@{t7}','@{t8} 1.00',-272],['@{t9}','@{t10} 1.33',-136]].forEach(([k,v,x0])=>{
  line(x0,68,x0+112,68,'rgba(15,76,92,.24)',1.2)
  c.fillStyle='#64748b';c.font='600 11px "PingFang SC"';c.fillText(k,x0,88)
  c.fillStyle='#0f4c5c';c.font='800 18px "Menlo"';c.fillText(v,x0,114)
 })
 c.restore()

 // Right inset optical refraction ray diagram (draws progressively in Beat 2 -> Beat 3!)
 if(diagramP>.02){
  c.save();c.globalAlpha=diagramP
  const dx=126,dy=-10
  box(dx-134,dy-114,268,242,'rgba(15,76,92,.05)',8)
  c.strokeStyle='rgba(15,76,92,.18)';c.lineWidth=1;c.strokeRect(dx-134,dy-114,268,242)
  // Animated wavy water surface line inside diagram
  c.beginPath()
  for(let j=0;j<=40;j++){
   const rx=dx-118+j*5.9,ry=dy-26+sin(j*.32+time*2.6)*10
   j?c.lineTo(rx,ry):c.moveTo(rx,ry)
  }
  c.strokeStyle='#0e7490';c.lineWidth=2.6;c.stroke()
  // Parallel incoming rays bending at wave slope & focusing into caustic peak on floor!
  const floorY=dy+88
  line(dx-118,floorY,dx+118,floorY,'#0f4c5c',1.6)
  for(let r=0;r<7;r++){
   const rx=dx-96+r*32
   const slope=cos(((rx-(dx-118))/5.9)*.32+time*2.6)
   const wy=dy-26+sin(((rx-(dx-118))/5.9)*.32+time*2.6)*10
   const refrX=rx-slope*34
   const rayLen=clamp01(diagramP*2.2-r*.12)
   // Incoming beam
   line(rx,dy-96,rx,dy-96+(wy-(dy-96))*rayLen,'rgba(217,119,6,.68)',1.6)
   // Refracted converging beam
   if(rayLen>.85){
    line(rx,wy,refrX,floorY,'rgba(14,116,144,.75)',1.8)
    dot(refrX,floorY,3.4,'#d97706')
   }
  }
  // Highlight bright caustic focus zone on diagram floor
  const focX=dx+sin(time*2.6)*28
  glow(focX,floorY,22,'#f59e0b',.55)
  c.textAlign='center'
  c.fillStyle='#0f5b69';c.font='700 12px "PingFang SC"';c.fillText('@{t11} · @{t12}',dx,floorY+26)
  c.restore()
 }
})

// Real-time additive caustic interference web cast across BOTH pool & cotton paper!
c.save()
c.globalCompositeOperation='screen'

// Compute 2D refracted caustic lattice: where cells pinch together, light intensifies with RGB dispersion!
const drawCausticBand=(col,dxOff,dyOff,lwBase,phaseShift)=>{
 // Family A: sweeping primary wave filaments
 for(let i=-1;i<16;i++){
  c.beginPath()
  for(let j=0;j<=44;j++){
   const x=j*24-48
   const w1=sin(x*.014+time*1.35+i*.52+phaseShift)*34
   const w2=cos(x*.026-time*1.05+i*.33)*16*wave2
   const y=i*38+w1+w2-18+dyOff
   j?c.lineTo(x+dxOff,y):c.moveTo(x+dxOff,y)
  }
  c.strokeStyle=col
  c.lineWidth=lwBase+1.1*sin(i*.8+time*1.6)
  c.stroke()
 }
 // Family B: intersecting diagonal secondary wave train (intensifies in Beat 2!)
 if(wave2>.05){
  for(let i=-1;i<15;i++){
   c.beginPath()
   for(let j=0;j<=34;j++){
    const y=j*18-24
    const x=i*72+sin(y*.02+time*1.2+i*.6+phaseShift)*46+cos(y*.033-time*1.4)*18-30+dxOff
    j?c.lineTo(x,y+dyOff):c.moveTo(x,y+dyOff)
   }
   c.strokeStyle=col
   c.lineWidth=(lwBase*.85+.9*cos(i+time*1.8))*wave2
   c.stroke()
  }
 }
}

// Subtle optical chromatic dispersion: cyan + sunlight gold + delicate coral fringe
drawCausticBand('rgba(94,234,212,.30)',-2.5,-1.5,1.8,0)
drawCausticBand('rgba(254,240,138,'+(.22+.18*goldSun)+')',0,0,1.5,.15)
drawCausticBand('rgba(253,164,175,.14)',2.5,1.5,1.1,.3)

// Shimmering diamond caustic focal nodes where wave crests intersect
for(let k=0;k<11;k++){
 const fx=130+k*74+sin(time*1.3+k*1.1)*38
 const fy=110+(k%3)*145+cos(time*1.5+k*1.7)*32
 const pulse=.65+.35*sin(time*3.2+k)
 glow(fx,fy,46*pulse,k%2?'#99f6e4':'#fef08a',k%2?.55:.48)
 dot(fx,fy,2.4*pulse,'rgba(255,255,255,.85)')
}
c.restore()

// Delicate rising underwater micro-bubbles for living depth through 6.0s
for(let b=0;b<14;b++){
 const bx=60+rand(b*19)*840+sin(time*2+b)*8
 const by=540-((time*34+rand(b*31)*540)%560)
 ring(bx,by,2.5+rand(b+7)*3.5,'rgba(224,247,250,.42)',1)
}
```

### M18 · Mathematical intuition

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M18 · @{t1}/@{t2}3Blue1Brown @{t3}— Authentic 3B1B geometric derivative proof (Secant -> Tangent -> Derivative Graph)
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))

// Iconic 3Blue1Brown deep chalkboard vignette
const boardG=c.createRadialGradient(480,260,60,480,270,600)
boardG.addColorStop(0,'#131b26');boardG.addColorStop(1,'#090d13')
bg(boardG)

// Signature 3B1B palette: Blue #58c4dd, Gold #f5c542, Coral #fc6255, Emerald #83c167, Ivory #eef2f7
const C_BLUE='#58c4dd',C_GOLD='#f5c542',C_CORAL='#fc6255',C_GREEN='#83c167',C_TXT='#eef2f7'

// Main coordinate space on left-center (shifts subtly left in Beat 3 to welcome derivative graph on right!)
const panelShift=seg(3.75,4.45)
const ox=356-panelShift*36,oy=438,scX=92,scY=78
const fn=x=>.36*x*x+.35
const dfn=x=>.72*x

// Beat 1: Coordinate grid & axes smoothly drawing outward from origin
const gridP=seg(0,.78)
const xMin=-2.6,xMax=2.9,yMin=-.3,yMax=4.1
for(let gx=-2;gx<=2;gx++){
 const px=ox+gx*scX
 line(px,oy-yMax*scY*gridP,px,oy-yMin*scY*gridP,'rgba(88,196,221,.10)',1)
}
for(let gy=1;gy<=4;gy++){
 const py=oy-gy*scY
 line(ox+xMin*scX*gridP,py,ox+xMax*scX*gridP,py,'rgba(88,196,221,.10)',1)
}
// Primary axes with crisp arrowheads
line(ox+xMin*scX*gridP,oy,ox+xMax*scX*gridP,oy,'#94a3b8',1.8)
line(ox,oy-yMin*scY*gridP,ox,oy-yMax*scY*gridP,'#94a3b8',1.8)
if(gridP>.8){
 path('M'+(ox+xMax*scX)+' '+oy+'L'+(ox+xMax*scX-10)+' '+(oy-5)+'V'+(oy+5)+'Z','#94a3b8')
 path('M'+ox+' '+(oy-yMax*scY)+'L'+(ox-5)+' '+(oy-yMax*scY+10)+'H'+(ox+5)+'Z','#94a3b8')
 ;[-2,-1,1,2].forEach(n=>text(String(n),ox+n*scX,oy+20,12,'#64748b','Georgia',600))
 ;[1,2,3].forEach(n=>text(String(n),ox-16,oy-n*scY+4,12,'#64748b','Georgia',600))
 c.fillStyle='#cbd5e1';c.font='italic 700 16px "Georgia"';c.textAlign='center'
 c.fillText('x',ox+xMax*scX+12,oy+5);c.fillText('y',ox+14,oy-yMax*scY+8)
}

// Golden parabola f(x) = 0.36 x^2 + 0.35 drawing continuously
const curveP=seg(.2,1.25)
// Beat 1 translucent Riemann area bars rising smoothly on left half (fades smoothly during Beat 2 limit focus!)
const riemA=seg(.25,1.1)*(1-seg(1.9,2.65))
if(riemA>.01){
 c.save();c.globalAlpha=riemA
 const nBars=9
 for(let b=0;b<nBars;b++){
  const bx0=-2.25+b*.25,bh=fn(bx0+.125)*scY*clamp01(seg(.3+b*.08,.95+b*.08))
  const rx=ox+bx0*scX,rw=.25*scX-2
  box(rx,oy-bh,rw,bh,'rgba(88,196,221,.22)',2)
  if(bh>2){c.strokeStyle='rgba(88,196,221,.62)';c.lineWidth=1.2;c.strokeRect(rx,oy-bh,rw,bh)}
 }
 c.restore()
}
c.save();c.shadowColor='rgba(245,197,66,.35)';c.shadowBlur=12
c.beginPath()
const stepsN=120
for(let i=0;i<=stepsN*curveP;i++){
 const xv=-2.5+(i/stepsN)*5.25
 const px=ox+xv*scX,py=oy-fn(xv)*scY
 i?c.lineTo(px,py):c.moveTo(px,py)
}
c.strokeStyle=C_GOLD;c.lineWidth=3.6;c.lineCap='round';c.stroke()
c.restore()

// Beat 1 -> Beat 2 -> Beat 3 core mathematical morph!
// Beat 1 (0.7..2.0s): Secant line between x0=0.8 and x0+dx (dx=1.45)
// Beat 2 (2.0..3.7s): Limit morph dx: 1.45 -> 0.04 (Secant pivots into Tangent!)
// Beat 3 (3.7..5.9s): Tangent point glides smoothly along curve x0: 0.8 -> -1.6 -> +1.85 (clean showcase at t=4.6s!)
const limitMorph=seg(1.95,3.55)
const glideP=seg(3.7,5.85)
const dxVal=1.45*(1-limitMorph)+.03*limitMorph
const x0=glideP<.001?.8:(.8+sin(glideP*pi*1.35)*1.25-glideP*.15)
const y0=fn(x0)
const x1=x0+dxVal,y1=fn(x1)
const secSlope=(y1-y0)/dxVal

const p0x=ox+x0*scX,p0y=oy-y0*scY
const p1x=ox+x1*scX,p1y=oy-y1*scY

// Draw Secant -> Tangent line + Δx/Δy slope triangle
const geomA=seg(.75,1.35)
if(geomA>.01){
 c.save();c.globalAlpha=geomA
 // Extended secant/tangent line through P and Q
 const spanSeg=1.55
 const lx1=ox+(x0-spanSeg)*scX,ly1=oy-(y0-secSlope*spanSeg)*scY
 const lx2=ox+(x0+spanSeg)*scX,ly2=oy-(y0+secSlope*spanSeg)*scY
 c.save();c.shadowColor='rgba(252,98,85,.45)';c.shadowBlur=10
 line(lx1,ly1,lx2,ly2,C_CORAL,2.8)
 c.restore()

 // Explicit Δx and Δy legs (fade into crisp unit-step tangent triangle once dx -> 0!)
 const triDx=limitMorph<.85?dxVal:.85
 const tx2=ox+(x0+triDx)*scX,ty2=oy-(y0+secSlope*triDx)*scY
 // Translucent emerald/coral right-triangle fill
 path('M'+p0x+' '+p0y+'L'+tx2+' '+p0y+'L'+tx2+' '+ty2+'Z','rgba(131,193,103,.13)')
 c.save();c.setLineDash([5,4])
 line(p0x,p0y,tx2,p0y,C_GREEN,2.1)
 line(tx2,p0y,tx2,ty2,C_CORAL,2.1)
 c.restore()
 c.font='italic 700 14px "Georgia"';c.textAlign='center'
 c.fillStyle=C_GREEN;c.fillText(limitMorph>.85?'dx':'Δx',(p0x+tx2)/2,p0y+17)
 c.fillStyle=C_CORAL;c.fillText(limitMorph>.85?'dy':'Δy',tx2+18,(p0y+ty2)/2+4)

 // Second point Q gliding down to merge with P during Beat 2
 if(limitMorph<.92){
  c.save();c.globalAlpha=1-limitMorph
  dot(p1x,p1y,6,C_BLUE);ring(p1x,p1y,10,C_BLUE,1.6)
  c.fillStyle=C_BLUE;c.font='italic 700 14px "Georgia"';c.fillText('Q',p1x-12,p1y-12)
  c.restore()
 }
 // Anchor point P
 shade(p0x,p0y,22,C_CORAL)
 dot(p0x,p0y,6.5,'#ffffff');ring(p0x,p0y,9.5,C_CORAL,2.2)
 c.fillStyle='#ffffff';c.font='italic 700 14px "Georgia"';c.fillText('P',p0x-14,p0y-12)
 c.restore()
}

// Right side Panel A (Beat 2): Local-linearity magnifying loupe zooming into P as Δx -> 0!
const loupeA=seg(1.85,2.45)*(1-seg(3.85,4.22))
if(loupeA>.01){
 c.save();c.globalAlpha=loupeA
 const lx=758,ly=286,lr=122
 // Connecting luminous cone from P to loupe
 const coneG=c.createLinearGradient(p0x,p0y,lx-lr,ly)
 coneG.addColorStop(0,'rgba(88,196,221,.22)');coneG.addColorStop(1,'rgba(88,196,221,.05)')
 path('M'+p0x+' '+p0y+'L'+(lx-lr*.7)+' '+(ly-lr*.7)+'L'+(lx-lr*.7)+' '+(ly+lr*.7)+'Z',coneG)
 dot(lx,ly,lr,'#122033')
 c.save();c.beginPath();c.arc(lx,ly,lr-2,0,pi*2);c.clip()
 // Zoomed local grid
 for(let g=-4;g<=4;g++){
  line(lx+g*30,ly-lr,lx+g*30,ly+lr,'rgba(88,196,221,.18)',1)
  line(lx-lr,ly+g*30,lx+lr,ly+g*30,'rgba(88,196,221,.18)',1)
 }
 // Ultra-zoomed parabola looks almost completely straight!
 const zoomK=1+limitMorph*9
 c.beginPath()
 for(let s=-40;s<=40;s++){
  const du=(s/40)*1.1/zoomK
  const px=lx+du*zoomK*102
  const py=ly-(fn(x0+du)-y0)*zoomK*102
  s===-40?c.moveTo(px,py):c.lineTo(px,py)
 }
 c.strokeStyle=C_GOLD;c.lineWidth=4.2;c.stroke()
 // Zoomed tangent line coinciding with curve
 const sl=dfn(x0)
 line(lx-110,ly+sl*110,lx+110,ly-sl*110,C_CORAL,2.4)
 dot(lx,ly,5.5,'#ffffff')
 c.restore()
 ring(lx,ly,lr,C_BLUE,3)
 ring(lx,ly,lr+6,'rgba(88,196,221,.25)',1.5)
 text('@{t4} ×'+Math.round(zoomK),lx,ly+lr+24,14,C_BLUE,'PingFang SC',800)
 text('@{t5}',lx,ly+lr+44,12,'#cbd5e1','PingFang SC',600)
 c.restore()
}

// Right side Panel B (Beat 3): Synchronized live Derivative Graph y = f'(x) = 0.72x!
const derivA=seg(3.98,4.45)
if(derivA>.01){
 c.save();c.globalAlpha=derivA
 const dx0=596,dy0=176,dw=318,dh=276
 box(dx0,dy0,dw,dh,'rgba(18,30,48,.92)',14)
 c.strokeStyle='rgba(88,196,221,.48)';c.lineWidth=1.8;c.beginPath();c.roundRect(dx0,dy0,dw,dh,14);c.stroke()
 const dox=dx0+dw/2,doy=dy0+dh/2+14,dsx=52,dsy=48
 // Sub-axes
 line(dx0+22,doy,dx0+dw-22,doy,'#64748b',1.3)
 line(dox,dy0+48,dox,dy0+dh-24,'#64748b',1.3)
 // Dashed reference straight line f'(x) = 0.72 x
 c.save();c.setLineDash([4,4])
 line(dox-2.2*dsx,doy+2.2*.72*dsy,dox+2.2*dsx,doy-2.2*.72*dsy,'rgba(88,196,221,.35)',1.8)
 c.restore()
 // Luminous shaded area triangle between x-axis and derivative line up to x0
 const traceStart=-1.6
 const sxA=dox+traceStart*dsx,syA=doy-dfn(traceStart)*dsy
 const dpx=dox+x0*dsx,dpy=doy-dfn(x0)*dsy
 path('M'+dox+' '+doy+'L'+dpx+' '+doy+'L'+dpx+' '+dpy+'Z','rgba(88,196,221,.22)')
 // Solid traced portion up to current gliding x0
 c.save();c.shadowColor='rgba(88,196,221,.5)';c.shadowBlur=10
 line(sxA,syA,dpx,dpy,C_BLUE,3.6)
 c.restore()
 // Synchronized live slope dot on derivative plane
 line(dpx,doy,dpx,dpy,C_CORAL,2)
 dot(dpx,dpy,6.5,'#ffffff');ring(dpx,dpy,10,C_BLUE,2.2)
 c.textAlign='left'
 c.fillStyle=C_BLUE;c.font='italic 700 18px "Georgia"';c.fillText("f'(x) = 0.72 x",dx0+20,dy0+32)
 c.textAlign='right'
 c.fillStyle=C_CORAL;c.font='700 14px "Menlo"';c.fillText('@{t6} = '+dfn(x0).toFixed(2),dx0+dw-18,dy0+32)
 c.textAlign='center'
 text('@{t7}',dx0+dw/2,dy0+dh-12,12,'#cbd5e1','PingFang SC',600)
 c.restore()
}

// Top formula & conceptual narration bar (cleanly morphs across the 3 beats!)
box(42,28,452,102,'rgba(15,23,42,.88)',12)
c.strokeStyle='rgba(245,197,66,.35)';c.lineWidth=1.2;c.beginPath();c.roundRect(42,28,452,102,12);c.stroke()
c.textAlign='left'
const beatTitle=time<1.95?'01 · @{t8}':time<3.7?'02 · @{t9} Δx @{t10} 0':'03 · @{t11} x @{t12}'
c.fillStyle=C_BLUE;c.font='700 14px "PingFang SC"';c.fillText(beatTitle,62,56)
c.fillStyle=C_GOLD;c.font='italic 700 22px "Georgia"';c.fillText('f(x) = 0.36x² + 0.35',62,88)
c.fillStyle=C_CORAL;c.font='italic 700 18px "Georgia"'
if(time<1.95){
 c.fillText('Δy / Δx = '+secSlope.toFixed(2)+'   (Δx = '+dxVal.toFixed(2)+')',62,116)
}else{
 c.fillText("f'(x) = lim(Δx→0) Δy/Δx = 0.72x  =  "+secSlope.toFixed(2),62,116)
}
// Top-right live coordinate pill
box(698,28,214,62,'rgba(15,23,42,.88)',10)
c.strokeStyle='rgba(131,193,103,.36)';c.lineWidth=1.2;c.beginPath();c.roundRect(698,28,214,62,10);c.stroke()
c.fillStyle=C_GREEN;c.font='700 13px "Menlo"';c.fillText('x = '+x0.toFixed(2)+'    Δx = '+dxVal.toFixed(2),716,54)
c.fillStyle='#cbd5e1';c.font='600 12px "PingFang SC"';c.fillText('@{t13}',716,76)
c.textAlign='center'
```

### M19 · Science for beginners

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M19 · @{t1} — Kurzgesagt-inspired joyful science explainer (Everyday Flashlight -> Sun & Tilted Earth -> Terminology)
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))

// Deep Kurzgesagt cosmic space gradient
const spaceG=c.createRadialGradient(220,250,40,480,270,640)
spaceG.addColorStop(0,'#172b52')
spaceG.addColorStop(.55,'#0e1b38')
spaceG.addColorStop(1,'#081024')
bg(spaceG)

// Tactile cosmic stars & subtle nebula ring
for(let i=0;i<56;i++){
 const sx=rand(i*19)*960,sy=rand(i*31+7)*440
 const r=1+rand(i+5)*1.6
 dot(sx,sy,r,i%5===0?'rgba(253,224,71,.7)':'rgba(226,232,240,.52)')
}
ring(626,246,162,'rgba(125,211,252,.07)',1.5)

// Transition from Beat 1 (Everyday Flashlight on Orange) -> Beat 2/3 (Cosmic Sun & Rotating Tilted Earth)
const morph=seg(1.75,2.75)
const termReveal=seg(3.45,4.25)

// LEFT SIDE: Flashlight (Beat 1) morphing smoothly into Layered Radiant Sun (Beat 2-3)!
const srcX=162,srcY=246
// Beat 1 Flashlight body (fades smoothly out during morph)
if(morph<.98){
 c.save();c.globalAlpha=1-morph
 // Warm flashlight beam cone hitting the ball
 const coneG=c.createLinearGradient(srcX+46,srcY,520,srcY)
 coneG.addColorStop(0,'rgba(254,240,138,.48)')
 coneG.addColorStop(1,'rgba(254,240,138,.06)')
 path('M'+(srcX+42)+' '+(srcY-30)+'L534 '+(srcY-108)+'V'+(srcY+108)+'L'+(srcX+42)+' '+(srcY+30)+'Z',coneG)
 // Tactile rounded vector flashlight illustration
 box(srcX-86,srcY-26,96,52,'#38bdf8',14)
 box(srcX-86,srcY-26,96,14,'#7dd3fc',[14,14,0,0])
 box(srcX-44,srcY-32,24,10,'#e5432b',4) // power switch
 path('M'+(srcX+6)+' '+(srcY-26)+'L'+(srcX+42)+' '+(srcY-40)+'V'+(srcY+40)+'L'+(srcX+6)+' '+(srcY+26)+'Z','#0284c7')
 box(srcX+38,srcY-38,10,76,'#fef08a',4)
 text('@{t2}',srcX-16,srcY+66,14,'#fde047','PingFang SC',700)
 c.restore()
}

// Beat 2-3 Layered Kurzgesagt Sun with animated corona flares & parallel photon beams
if(morph>.02){
 c.save();c.globalAlpha=morph
 const sunR=66*morph
 c.save();c.globalAlpha*=0.52;shade(srcX,srcY,196,'#f59e0b');c.restore()
 // Rotating solar corona petals
 local(srcX,srcY,time*.35,()=>{
  for(let k=0;k<12;k++){
   local(0,0,k*pi/6,()=>{
    dot(0,-sunR-12,12,'rgba(251,146,60,.42)')
   })
  }
 })
 dot(srcX,srcY,sunR+14,'rgba(251,191,36,.24)')
 dot(srcX,srcY,sunR,'#f59e0b')
 dot(srcX,srcY,sunR*.82,'#fbbf24')
 dot(srcX,srcY,sunR*.6,'#fef08a')
 // Parallel sunlight streams & traveling photon capsules
 for(let i=-2;i<=2;i++){
  const by=srcY+i*42
  line(srcX+84,by,492,by,'rgba(253,224,71,.36)',2.4)
  const px=srcX+92+((time*138+i*54)%216)
  if(px<486)box(px-10,by-2.5,20,5,'#fef08a',2.5)
 }
 text('@{t3}',366,136,14,'#fde047','PingFang SC',700)
 c.restore()
}

// RIGHT-CENTER: Orange/Ball (Beat 1) morphing into Rich Tilted Rotating Earth (Beat 2-3)!
const ex=626,ey=246,er=106

// 23.5° tilted rotational axis (0.41 rad) + angle arc annotation in Beat 2-3
if(morph>.1){
 c.save();c.globalAlpha=morph
 // Vertical reference line
 c.save();c.setLineDash([4,5]);line(ex,ey-er-46,ex,ey+er+38,'rgba(148,163,184,.34)',1.2);c.restore()
 // Tilted Earth rotational axis
 local(ex,ey,.41,()=>{
  c.save();c.setLineDash([6,5]);line(0,-er-44,0,er+40,'#7dd3fc',1.8);c.restore()
  dot(0,-er-44,4,'#7dd3fc')
  text('@{t4} N',0,-er-54,12,'#bae6fd','PingFang SC',700)
 })
 // Highlighted 23.5° angle wedge
 ring(ex,ey,er+26,'#fbbf24',2.6,-pi/2,-pi/2+.41)
 text('23.5°',ex+38,ey-er-28,14,'#fde047','Menlo',800)
 c.restore()
}

// Atmosphere aura
if(morph>.1){
 c.save();c.globalAlpha=morph
 ring(ex,ey,er+8,'rgba(56,189,248,.28)',8)
 ring(ex,ey,er+15,'rgba(56,189,248,.11)',4)
 c.restore()
}

// Clipped sphere body (smoothly crossfades warm tangerine orange -> ocean/continents Earth!)
c.save()
c.beginPath();c.arc(ex,ey,er,0,pi*2);c.clip()
// Beat 1: Bright warm tangerine orange with tactile dimples
if(morph<.98){
 dot(ex,ey,er,'#f97316')
 dot(ex-26,ey-26,er*.72,'#fb923c')
 for(let d=0;d<28;d++){
  dot(ex-84+rand(d*13)*168,ey-84+rand(d*29)*168,2.2,'rgba(154,52,18,.26)')
 }
}
// Beat 2-3: Lush Kurzgesagt Earth with spinning emerald continents & drifting white cloud bands
if(morph>.02){
 c.save();c.globalAlpha=morph
 dot(ex,ey,er,'#1877b8')
 dot(ex-34,ey-28,er*.78,'#2693d6')
 const spin=(time*44)%360
 // Layered rounded continents drifting eastward (simulating 24h rotation)
 ;[[0,-56,74,36],[96,-14,88,46],[198,28,72,34],[284,-42,68,38],[146,56,64,28]].forEach(([cx0,cy0,cw,ch])=>{
  const lx=ex-180+((cx0+spin)%360)
  box(lx,ey+cy0,cw,ch,'#22c55e',16)
  box(lx+8,ey+cy0+6,cw-22,ch-18,'#4ade80',10)
 })
 // Soft floating cloud capsules
 ;[[40,-34,54,12],[170,10,66,13],[290,-18,48,11]].forEach(([cx0,cy0,cw,ch])=>{
  const lx=ex-180+((cx0+spin*1.28)%360)
  box(lx,ey+cy0,cw,ch,'rgba(255,255,255,.72)',6)
 })
 c.restore()
}
// Sharp Night-Hemisphere shadow on right half (facing away from light)
box(ex,ey-er-4,er+10,er*2+8,'rgba(6,13,32,.74)')
// Twinkling warm city lights on Earth's night hemisphere!
if(morph>.25){
 c.save();c.globalAlpha=morph
 for(let i=0;i<14;i++){
  const cx=ex+16+rand(i*17)*78,cy=ey-72+rand(i*23)*144
  if((cx-ex)**2+(cy-ey)**2<(er-14)**2){
   dot(cx,cy,2.1+sin(time*4+i)*.5,'#fde047')
  }
 }
 c.restore()
}
c.restore() // end sphere clip

// Beat 1 direct-vs-oblique intuition labels on the orange
if(morph<.9){
 c.save();c.globalAlpha=1-morph
 box(ex-92,ey-18,74,36,'rgba(255,251,235,.92)',8)
 text('@{t5}',ex-55,ey+5,14,'#c2410c','PingFang SC',800)
 box(ex+18,ey-18,74,36,'rgba(15,23,42,.82)',8)
 text('@{t6}',ex+55,ey+5,14,'#93c5fd','PingFang SC',800)
 c.restore()
}

// Beat 3: Vivid ruby-coral Terminator Line ("@{t7}") & Day/Night Hemisphere labels
if(termReveal>.02){
 c.save();c.globalAlpha=termReveal
 c.save();c.shadowColor='rgba(229,67,43,.6)';c.shadowBlur=12
 line(ex,ey-er-10,ex,ey+er+10,'#f43f5e',3)
 c.restore()
 box(ex-38,ey+er+14,76,26,'#e5432b',13)
 text('@{t7}',ex,ey+er+31,13,'#ffffff','PingFang SC',800)
 text('@{t8}',ex-54,ey-4,17,'#fef9c3','PingFang SC',800)
 text('@{t9}',ex-54,ey+16,11,'#fde047','PingFang SC',600)
 text('@{t10}',ex+54,ey-4,17,'#bfdbfe','PingFang SC',800)
 text('@{t11}',ex+54,ey+16,11,'#60a5fa','PingFang SC',600)
 c.restore()
}

// Top clean question masthead
c.textAlign='left'
c.fillStyle='#f8fafc';c.font='800 28px "PingFang SC"';c.fillText('@{t12}',48,58)
c.fillStyle='#7dd3fc';c.font='600 13px "PingFang SC"'
c.fillText(time<1.9?'@{t13}':time<3.5?'@{t14}':'@{t15}',48,82)

// Bottom 3-step pedagogical ladder cards highlighting sequentially across all 3 beats!
const ladder=[
 {tag:'01 · @{t16}',t:'@{t17}',d:'@{t18}',x:184,on:time>=.25,hi:time<2.0},
 {tag:'02 · @{t19}',t:'@{t20}',d:'23.5° @{t21}',x:480,on:time>=1.85,hi:time>=2.0&&time<3.6},
 {tag:'03 · @{t22}',t:'@{t23}',d:'@{t24}',x:776,on:time>=3.45,hi:time>=3.6}
]
ladder.forEach((cd,idx)=>{
 const f=seg(idx===0?.2:idx===1?1.85:3.45,idx===0?.85:idx===1?2.5:4.1)
 if(f<.01)return
 c.save();c.globalAlpha=f
 const y0=414+(1-f)*22
 box(cd.x-132,y0,264,84,cd.hi?'rgba(30,49,84,.94)':'rgba(15,23,42,.78)',14)
 c.strokeStyle=cd.hi?(idx===2?'#f43f5e':'#38bdf8'):'rgba(148,163,184,.22)'
 c.lineWidth=cd.hi?2.2:1.1
 c.beginPath();c.roundRect(cd.x-132,y0,264,84,14);c.stroke()
 c.textAlign='left'
 c.fillStyle=idx===2?'#fb7185':'#7dd3fc';c.font='800 12px "PingFang SC"';c.fillText(cd.tag,cd.x-114,y0+24)
 c.fillStyle='#f8fafc';c.font='800 16px "PingFang SC"';c.fillText(cd.t,cd.x-114,y0+49)
 c.fillStyle='#94a3b8';c.font='500 12px "PingFang SC"';c.fillText(cd.d,cd.x-114,y0+70)
 c.restore()
})
```

### M20 · Historical timeline

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// M20 · @{t1}/@{t2} — Smooth panning & zoom-in/zoom-out archival documentary timeline (1956 — 2025 AI Evolution)
const clamp01=v=>Math.min(1,Math.max(0,v))
const eio=v=>{const k=clamp01(v);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const mix=(a,b,k)=>a+(b-a)*k

// Warm archival museum cream paper backdrop
bg('#f5f0e2')
for(let k=0;k<800;k++){
 box(rand(k*19)*960,rand(k*37+5)*540,1.6,.9,k%2?'rgba(92,72,44,.055)':'rgba(255,253,245,.25)')
}

// 4 historical milestone plates positioned cleanly across the timeline rail
const nodes=[
 {yr:1956,title:'@{t3}',desc:'@{t4}',x:152,up:true,t0:.2,kind:0},
 {yr:1997,title:'@{t5}',desc:'@{t6}',x:372,up:false,t0:1.25,kind:1},
 {yr:2017,title:'@{t7}',desc:'Transformer @{t8}',x:592,up:true,t0:2.2,kind:2},
 {yr:2025,title:'@{t9}',desc:'@{t10}',x:812,up:false,t0:3.35,kind:3,hero:true}
]

// 3-Act Virtual Camera Pan & Zoom Choreography:
// Beat 1 (0.0..1.8s): Focused closer (1.36x) gliding from 1956 -> 1997
// Beat 2 (1.8..3.7s): Smoothly pans & zooms in (1.34x) to inspect 2017 Attention Architecture plate
// Beat 3 (3.7..6.0s): Pulls back smoothly to grand full-timeline overview (1.0x at t=4.6s) + gentle living settle on 2025!
const k1=seg(.1,1.75),k2=seg(1.85,2.85),k3=seg(3.55,4.48),k4=seg(4.8,5.9)
let camX=mix(210,375,k1)
camX=mix(camX,585,k2)
camX=mix(camX,480,k3)
camX+=12*k4

let camY=mix(274,304,k1)
camY=mix(camY,264,k2)
camY=mix(camY,284,k3)

let camScale=mix(1.26,1.20,k1)
camScale=mix(camScale,1.24,k2)
camScale=mix(camScale,1.0,k3)
camScale+=.035*k4

// World-space camera transform
c.save()
c.translate(480,286)
c.scale(camScale,camScale)
c.translate(-camX,-camY)

// Archival ledger grid lines in world space
for(let gx=40;gx<=920;gx+=55)line(gx,96,gx,492,'rgba(27,27,27,.05)',1)
for(let gy=120;gy<=470;gy+=70)line(40,gy,920,gy,'rgba(27,27,27,.045)',1)

// Horizontal documentary rail & graduated decade ruler ticks
const ay=292,xStart=72,xEnd=888
line(xStart,ay,xEnd,ay,'rgba(27,27,27,.18)',3.5)
for(let i=0;i<=48;i++){
 const tx=xStart+i*((xEnd-xStart)/48)
 line(tx,ay-(i%4===0?7:3),tx,ay+(i%4===0?7:3),'rgba(27,27,27,.22)',1)
}

// Animated vermilion progress track surging across 70 years
const prog=seg(.15,4.25)
const headX=xStart+(xEnd-xStart)*prog
line(xStart,ay,headX,ay,'#d9442b',4.2)

// Helper: bespoke mini-illustration inside each archival milestone card
function drawMiniArt(kind,cx,cy,act){
 c.save()
 if(kind===0){
  // 1956: Vintage logic relay nodes & vacuum tube glow
  for(let i=0;i<3;i++){
   box(cx-46+i*36,cy-14,20,28,'#e7e0cf',4)
   dot(cx-36+i*36,cy-2,5,i===1?'#d9442b':'#1c2229')
   line(cx-36+i*36,cy+14,cx-36+i*36,cy+22,'#78716c',1.5)
  }
  line(cx-36,cy+22,cx+36,cy+22,'#78716c',1.5)
 }else if(kind===1){
  // 1997: Crisp chessboard grid + glowing knight L-move
  for(let r=0;r<3;r++)for(let col=0;col<5;col++){
   box(cx-40+col*16,cy-18+r*12,16,12,(r+col)%2?'#1c2229':'#e7e0cf')
  }
  c.strokeStyle='#d9442b';c.lineWidth=2.4
  c.beginPath();c.moveTo(cx-24,cy+10);c.lineTo(cx-24,cy-12);c.lineTo(cx+8,cy-12);c.stroke()
  dot(cx+8,cy-12,4,'#d9442b')
 }else if(kind===2){
  // 2017: Animated multi-head Self-Attention web!
  const pts=[-44,-15,15,44]
  pts.forEach((p1,i)=>pts.forEach((p2,j)=>{
   const w=.18+.65*Math.abs(sin(time*2.4+i*1.3+j*.9))*act
   line(cx+p1,cy+14,cx+p2,cy-14,'rgba(217,68,43,'+w+')',1.4)
  }))
  pts.forEach(px=>{dot(cx+px,cy+14,4,'#1c2229');dot(cx+px,cy-14,4,'#c89b3c')})
 }else{
  // 2025: Autonomous Agent orchestrator core + orbiting live tool nodes
  ring(cx,cy,18,'rgba(245,197,66,.55)',1.5)
  dot(cx,cy,7,'#d9442b')
  for(let k=0;k<4;k++){
   const a=time*1.8+k*pi/2
   const nx=cx+cos(a)*28,ny=cy+sin(a)*16
   line(cx,cy,nx,ny,'rgba(250,204,21,.45)',1.2)
   dot(nx,ny,4.2,'#facc15')
  }
 }
 c.restore()
}

// Render all 4 illustrated archival milestone plates
nodes.forEach((nd,idx)=>{
 const f=seg(nd.t0,nd.t0+.7)
 if(f<.01)return
 const dir=nd.up?-1:1
 const plateY=ay+dir*114+(1-f)*dir*18
 const isHero=!!nd.hero

 c.save();c.globalAlpha=f
 // Vertical brass/ink stem & axis milestone jewel
 line(nd.x,ay+dir*10,nd.x,ay+dir*44,isHero?'#d9442b':'#1c2229',2)
 if(isHero&&f>.75){
  ring(nd.x,ay,15+5*sin(time*4.5),'rgba(217,68,43,.45)',2)
 }
 dot(nd.x,ay,10.5*f,isHero?'#d9442b':'#1c2229')
 dot(nd.x,ay,4.2*f,'#f5f0e2')

 // Archival milestone card with soft elevation shadow
 c.save();c.shadowColor='rgba(27,27,27,.11)';c.shadowBlur=18;c.shadowOffsetY=7
 box(nd.x-92,plateY-64,184,128,isHero?'#191e26':'#fffdf7',12)
 c.restore()
 c.strokeStyle=isHero?'#d9442b':'rgba(27,27,27,.14)';c.lineWidth=isHero?2.2:1.2
 c.beginPath();c.roundRect(nd.x-92,plateY-64,184,128,12);c.stroke()
 // Top color bar
 box(nd.x-92,plateY-64,184,5,isHero?'#d9442b':'#1c2229',[12,12,0,0])

 // Mini illustration stage inside top half of card
 box(nd.x-78,plateY-50,156,48,isHero?'rgba(255,255,255,.06)':'rgba(27,27,27,.035)',7)
 drawMiniArt(nd.kind,nd.x,plateY-26,f)

 // Crisp editorial year + title + concise description
 c.textAlign='left'
 c.fillStyle=isHero?'#facc15':'#d9442b';c.font='700 18px "Georgia"';c.fillText(String(nd.yr),nd.x-78,plateY+21)
 c.fillStyle=isHero?'#fbfaf7':'#1c2229';c.font='800 15px "PingFang SC"';c.fillText(nd.title,nd.x-24,plateY+20)
 c.fillStyle=isHero?'#cbd5e1':'#57534e';c.font='500 11px "PingFang SC"';c.fillText(nd.desc,nd.x-78,plateY+46)
 c.restore()
})

// Active glowing playhead bead gliding along the timeline rail
shade(headX,ay,20,'#d9442b')
dot(headX,ay,6.5,'#d9442b')
dot(headX,ay,2.8,'#ffffff')

c.restore() // end camera transform

// Screen-space refined documentary masthead (stays rock-steady while timeline camera glides!)
box(0,0,960,86,'rgba(245,240,226,.92)')
line(44,86,916,86,'rgba(27,27,27,.14)',1.2)
c.textAlign='left'
c.fillStyle='#1c2229';c.font='800 26px "PingFang SC"';c.fillText('@{t11}',46,46)
c.fillStyle='#64748b';c.font='500 12px "PingFang SC"';c.fillText('@{t12} · @{t13}',46,68)

// Live rolling year odometer pill top-right
const curYr=Math.round(1956+69*prog)
box(796,24,118,44,'#1c2229',10)
c.textAlign='center'
c.fillStyle='#d9442b';c.font='700 10px "Menlo"';c.fillText('@{t14}',855,40)
c.fillStyle='#fbfaf7';c.font='700 18px "Georgia"';c.fillText(String(curYr),855,60)
```
