# Cutroom drawings · series-k-04

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### K30 · Instruction manual

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Warm Swedish flat-pack paper stock & subtle grain
bg('#f7f3e8')
noise(900,'rgba(44,38,28,.045)')
const inkC='#181c24',muted='#6e737c',redA='#e4462c',paperHi='#fffdf8'
const clamp01=v=>clamp(v)
// Subtle 3-act editorial camera blocking: focus step 1 -> pan step 2 -> settle full 3-step spread
const camS1=phase(0,1.6),camS2=phase(1.8,3.2),camS3=phase(3.5,4.5)
const camScale=1.10-0.02*camS2-0.08*camS3
const camX=62*(1-camS2)+0*(camS2-camS3)-0*camS3
const camY=16*(1-camS3)
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-480+camX,-270+camY)

// Header bar: authentic furniture model code & flat-pack wrench icon
line(38,68,922,68,inkC,2.4)
c.textAlign='left';c.fillStyle=inkC;c.font='900 24px "Helvetica Neue","PingFang SC"'
c.fillText('KRONA',42,50)
c.fillStyle=muted;c.font='700 13px "Menlo"'
c.fillText('402.819.14   ·   45 × 38 × 46 CM',148,49)
// Top-right Allen key + screwdriver icons
c.save();c.strokeStyle=inkC;c.lineWidth=2.2;c.lineJoin='round'
path('M786 38H832L842 48V58H834V50L828 44H786Z',paperHi)
path('M786 38H832L842 48V58H834V50L828 44H786Z',inkC,2.2)
c.fillStyle=inkC;c.font='800 13px "Menlo"';c.fillText('×1',850,53)
// 1-person assembly silhouette icon
ring(892,36,5.5,inkC,2);path('M884 56Q885 44 892 44Q899 44 900 56Z',inkC,2)
c.fillText('15m',904,53);c.restore()

// Three crisp numbered manual panels
const cols=[38,342,646],pw=276,ph=426,py=84
const p1=phase(0,1.25),p2=phase(1.3,3.3),p3=phase(3.4,4.55)
const pFinish=phase(4.2,5.6)
cols.forEach((px,i)=>{
  box(px,py,pw,ph,paperHi,2)
  frameBox(px,py,pw,ph,inkC,2.1)
  // Step number badge
  dot(px+28,py+28,16,inkC)
  text(String(i+1),px+28,py+34,18,paperHi,'Helvetica Neue',800)
  // Subtle corner page tick
  line(px+pw-22,py+14,px+pw-10,py+14,muted,1.2)
})

// Helper: crisp isometric tabletop slab with wood thickness & side screw holes
function isoSlab(cx,cy,rx,ry,thick){
  local(cx,cy,0,()=>{
    path(`M${-rx} 0L0 ${-ry}L${rx} 0L0 ${ry}Z`,paperHi)
    path(`M${-rx} 0L0 ${-ry}L${rx} 0L0 ${ry}Z`,inkC,2.3)
    path(`M${-rx} 0v${thick}L0 ${ry+thick}L${rx} ${thick}V0`,paperHi)
    path(`M${-rx} 0v${thick}L0 ${ry+thick}L${rx} ${thick}V0`,inkC,2.3)
    line(0,ry,0,ry+thick,inkC,2)
    // Subtle wood grain lines on top surface
    line(-rx*.45,-ry*.15,rx*.35,-ry*.22,'rgba(24,28,36,.22)',1.1)
    line(-rx*.25,ry*.28,rx*.52,ry*.05,'rgba(24,28,36,.22)',1.1)
  })
}
// Helper: tapered wooden leg with dowel pin at top
function woodLeg(x,y,w,h,tilt=0){
  local(x,y,tilt,()=>{
    box(-w*.3,-8,w*.6,8,paperHi,1);frameBox(-w*.3,-8,w*.6,8,inkC,1.6)
    path(`M${-w/2} 0H${w/2}L${w*.38} ${h}H${-w*.38}Z`,paperHi)
    path(`M${-w/2} 0H${w/2}L${w*.38} ${h}H${-w*.38}Z`,inkC,2.1)
  })
}

// ===== PANEL 1: Parts Inventory & Live Checklist (Beat 1) =====
c.save();c.globalAlpha=clamp01(p1*1.4)
const lift1=(1-p1)*14
isoSlab(164,174-lift1,70,30,12)
c.textAlign='right';c.fillStyle=inkC;c.font='800 17px "Menlo"';c.fillText('×1',270,185)
// Divider hairlines inside inventory
line(58,236,294,236,'rgba(24,28,36,.18)',1.2)
// 4 tapered legs lined up neatly
for(let i=0;i<4;i++){
  const lf=phase(.18+i*.12,.75+i*.12)
  c.save();c.globalAlpha=lf
  woodLeg(84+i*30,262+(1-lf)*12,11,88,0)
  c.restore()
}
c.fillStyle=inkC;c.font='800 17px "Menlo"';c.fillText('×4',270,314)
line(58,368,294,368,'rgba(24,28,36,.18)',1.2)
// Cross-braces & 4 hex bolts + Allen key
for(let i=0;i<2;i++){
  box(72,386+i*18,92,9,paperHi,2);frameBox(72,386+i*18,92,9,inkC,1.8)
}
c.fillText('×2',214,404)
// 4 hex screws along bottom row
for(let i=0;i<4;i++){
  const sx=78+i*28,sy=446
  box(sx-6,sy-5,12,6,inkC,1)
  line(sx,sy+1,sx,sy+24,inkC,2.6)
  for(let t=0;t<4;t++)line(sx-3,sy+6+t*4.5,sx+3,sy+7.5+t*4.5,inkC,1.2)
}
c.fillText('×4',214,466)
// Red checkmarks ticking off parts cleanly in right gutter during Beat 1
const checks=[[.65,293,179],[1.05,293,308],[1.45,293,458]]
checks.forEach(([t0,cx,cy])=>{
  const cf=phase(t0,t0+.35)
  if(cf>.02){
    ring(cx,cy,10,redA,1.8)
    c.save();c.strokeStyle=redA;c.lineWidth=2.6;c.lineCap='round';c.lineJoin='round'
    c.beginPath();c.moveTo(cx-5,cy);c.lineTo(cx-1,cy+4*cf);c.lineTo(cx+6,cy-5*cf);c.stroke();c.restore()
  }
})
c.textAlign='center';c.restore()

// ===== PANEL 2: Active Exploded Assembly & Rotating Allen Key (Beat 2) =====
c.save();c.globalAlpha=Math.max(.18,phase(.7,1.45))
const seatP=phase(1.35,2.75)
const drop=(1-seatP)*64
// 4 angled legs standing ready on floor line
line(370,420,590,420,'rgba(24,28,36,.22)',1.3)
woodLeg(434,300,11,116,.11)
woodLeg(526,300,11,116,-.11)
woodLeg(462,314,10,104,.05)
woodLeg(498,314,10,104,-.05)
// Horizontal cross stretcher bar
box(432,366,96,9,paperHi,2);frameBox(432,366,96,9,inkC,2)
// Dashed vertical alignment guides
c.save();c.setLineDash([4,4])
line(434,242-drop,434,296,inkC,1.5)
line(526,242-drop,526,296,inkC,1.5)
line(462,256-drop,462,310,muted,1.2)
line(498,256-drop,498,310,muted,1.2)
c.setLineDash([]);c.restore()
// Tabletop descending onto dowels
isoSlab(480,224-drop,76,34,13)
// Bold red downward guidance arrow
if(seatP<.95){
  const ay=128+sin(time*6)*6*(1-seatP)
  line(480,ay,480,ay+32,redA,3.6)
  path(`M470 ${ay+23}L480 ${ay+36}L490 ${ay+23}`,redA,3.6)
}
// Rotating Allen wrench tightening side bolt (2.4s - 3.6s)
const turnP=phase(2.35,3.55)
if(turnP>.01){
  const wAng=-.6+turnP*pi*2.4
  local(534,284,0,()=>{
    // Circular torque arrow around bolt
    ring(0,0,26,redA,2,-pi*.8,-pi*.8+turnP*pi*1.5)
    // Bolt head
    dot(0,0,5,inkC)
    // L-shaped rotating hex key
    local(0,0,wAng,()=>{
      path('M0 -3H42L48 3V12H41V5H0Z',paperHi)
      path('M0 -3H42L48 3V12H41V5H0Z',inkC,2.2)
    })
  })
}
// Radial CLICK! snap burst when seated
const snapP=phase(2.75,3.45)
if(snapP>.02){
  const sp=Math.min(1,snapP*1.4)
  burst(434,296,8,8,9*sp,redA,2.3,0)
  burst(526,296,8,8,9*sp,redA,2.3,0)
  local(480,458,0,()=>{
    const sc=.85+.15*sp
    c.save();c.scale(sc,sc)
    box(-44,-14,88,28,redA,4)
    text('CLICK!',0,6,13,paperHi,'Menlo',800)
    c.restore()
  })
}
// Bottom-left mini caution box: no hammer!
local(382,466,0,()=>{
  frameBox(-28,-22,56,44,inkC,1.5)
  // Tiny hammer icon crossed out in red
  line(-10,12,8,-8,inkC,2.2);box(2,-14,16,8,inkC,1)
  line(-20,-15,20,15,redA,2.4);line(20,-15,-20,15,redA,2.4)
})
c.restore()

// ===== PANEL 3: Completed Stool, Mascot & Dimension Specs (Beat 3) =====
c.save();c.globalAlpha=Math.max(.18,p3)
const settle=(1-p3)*18
// Soft hatched floor ellipse beneath completed stool
local(768,362,0,()=>{
  c.save();c.fillStyle='rgba(24,28,36,.09)';c.beginPath();c.ellipse(0,0,72,15,0,0,pi*2);c.fill();c.restore()
})
// Assembled isometric Scandinavian stool with gentle living settle
local(768,244-settle+sin(time*2.2)*1.5*pFinish,0,()=>{
  woodLeg(-42,24,11,92,.12)
  woodLeg(42,24,11,92,-.12)
  woodLeg(-16,36,10,82,.04)
  woodLeg(16,36,10,82,-.04)
  box(-44,72,88,8,paperHi,2);frameBox(-44,72,88,8,inkC,2)
  isoSlab(0,0,64,29,12)
})
// Dimension callout lines sliding out cleanly inside Panel 3 right margin (4.0s - 5.6s)
const dimP=phase(4.1,5.3)
if(dimP>.02){
  c.save();c.globalAlpha=dimP
  const dh=116*dimP
  line(856,242,856,242+dh,muted,1.4)
  line(850,242,862,242,muted,1.4);line(850,242+dh,862,242+dh,muted,1.4)
  c.textAlign='left';c.fillStyle=inkC;c.font='700 11px "Menlo"';c.fillText('46cm',864,242+dh/2+4)
  // Width dimension below floor
  const dw=120*dimP
  line(768-dw/2,382,768+dw/2,382,muted,1.4)
  line(768-dw/2,377,768-dw/2,387,muted,1.4);line(768+dw/2,377,768+dw/2,387,muted,1.4)
  c.textAlign='center';c.fillText('45 cm',768,398)
  c.restore()
}
// Minimalist friendly IKEA-style rounded-nose mascot with waving thumbs-up
const bob=sin(time*3.2)*2.2*pFinish
local(726,456+bob,0,()=>{
  // Torso sweater
  path('M-22 36Q-20 -2 0 -4Q20 -2 22 36Z',paperHi)
  path('M-22 36Q-20 -2 0 -4Q20 -2 22 36Z',inkC,2.4)
  // Round head + cute round nose + happy eyes
  dot(0,-22,18,paperHi);ring(0,-22,18,inkC,2.4)
  dot(-6,-25,2.2,inkC);dot(6,-25,2.2,inkC)
  path('M0 -24Q4 -20 0 -17',inkC,1.8)
  path('M-7 -13Q0 -8 7 -13',inkC,2)
  // Raised arm holding Allen key proudly
  const waveA=-.15+.14*sin(time*5)*pFinish
  local(18,6,waveA,()=>{
    path('M0 0Q16 -10 22 -24',inkC,2.4)
    dot(22,-24,5,paperHi);ring(22,-24,5,inkC,2)
    path('M22 -28V-42H32',inkC,2.2)
  })
})
// Bold double-ring red OK stamp popping in at 4.0s-4.8s
const okP=phase(3.95,4.75)
if(okP>.02){
  local(844,452,(1-okP)*-.35,()=>{
    const sc=.6+.4*okP+sin(time*4)*.02*pFinish
    c.save();c.scale(sc,sc)
    dot(0,0,34,paperHi);ring(0,0,34,inkC,2.5);ring(0,0,28,redA,1.8)
    c.strokeStyle=redA;c.lineWidth=4.5;c.lineCap='round';c.lineJoin='round'
    c.beginPath();c.moveTo(-14,1);c.lineTo(-3,12);c.lineTo(16,-11);c.stroke()
    c.restore()
  })
}
// Celebration accent ticks around completed stool after 4.6s
if(pFinish>.2){
  const cf=(pFinish-.2)/.8
  burst(784,218,6,74,8+4*sin(time*5),redA,2.2,.2*cf)
}
c.restore()
c.restore()
```

### K31 · Knolling

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Warm studio oak tabletop & stitched linen cutting mat
bg('#e8dcc7')
noise(1100,'rgba(72,54,32,.05)')
// Subtle overhead camera settle (starts slightly zoomed on messy pile, pulls out to crisp full flat-lay)
const camPull=phase(0,3.4)
const camZ=1.12-0.12*camPull+0.012*sin(time*1.3)*phase(3.8,5.8)
c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480,-270)

// Stitched linen studio desk mat with millimeter border ticks
c.save();c.shadowColor='rgba(44,32,16,.18)';c.shadowBlur=18;c.shadowOffsetY=6
box(28,22,904,496,'#f6efe1',14);c.restore()
c.save();c.strokeStyle='rgba(128,104,74,.24)';c.lineWidth=1.4;c.setLineDash([6,5])
c.beginPath();c.roundRect(38,32,884,476,10);c.stroke();c.setLineDash([]);c.restore()
// Cutting mat ruler ticks along top & bottom margins
const tickReveal=phase(2.2,4.2)
if(tickReveal>.02){
  c.save();c.globalAlpha=tickReveal*.35
  for(let x=64;x<=896;x+=16){
    const tall=(x-64)%64===0
    line(x,34,x,tall?44:39,'#7a6348',1.1)
    line(x,506,x,tall?496:501,'#7a6348',1.1)
  }
  c.restore()
}

// Helper: glide each toolkit item from messy center-ish pile into laser-aligned 90° knolling slot
function knoll(tx,ty,sx,sy,ang,t0,t1,drawFn){
  const raw=clamp((time-t0)/(t1-t0))
  // Smooth ease with crisp magnetic settle overshoot
  const e=raw<1?1-Math.pow(1-raw,3)*(Math.cos(raw*pi*1.35)*.14+1):1
  const cx=sx+(tx-sx)*e,cy=sy+(ty-sy)*e,rot=ang*(1-e)
  local(cx,cy,rot,()=>{
    c.save();c.shadowColor='rgba(46,34,18,.18)';c.shadowBlur=13;c.shadowOffsetX=4;c.shadowOffsetY=7
    drawFn(e);c.restore()
  })
}

// 1. Open Cream Sketchbook with Architectural Grid & Drafting Sketch (top-left)
knoll(184,152,360,235,-.42,0.1,1.65,(e)=>{
  box(-116,-88,232,176,'#232833',8);c.shadowBlur=0
  box(-108,-80,104,160,'#fffaf0',3);box(4,-80,104,160,'#faf2e1',3)
  // Spine crease
  const sg=c.createLinearGradient(-10,0,10,0)
  sg.addColorStop(0,'rgba(30,36,48,0)');sg.addColorStop(.5,'rgba(30,36,48,.22)');sg.addColorStop(1,'rgba(30,36,48,0)')
  box(-10,-80,20,160,sg)
  // Left page dot grid & isometric wireframe sketch drawing in Beat 3
  for(let gx=-92;gx<=-20;gx+=16)for(let gy=-60;gy<=60;gy+=16)dot(gx,gy,1.1,'rgba(44,64,96,.22)')
  const skP=phase(2.8,4.8)
  c.save();c.globalAlpha=.35+.65*skP
  path('M-84 -10L-56 -32L-28 -10L-56 12Z','#2a5ca8',1.6)
  path('M-84 -10V18L-56 40L-28 18V-10','#2a5ca8',1.6)
  line(-56,12,-56,40,'#2a5ca8',1.4)
  // Right page lined notes
  for(let y=-56;y<=56;y+=14)line(18,y,92,y,'rgba(56,74,104,.2)',1.1)
  box(18,-62,48,5,'#e4533b',2)
  c.restore()
  // Crimson ribbon bookmark
  path('M58 -80H68V94L63 86L58 94Z','#e4533b')
})

// 2. Vintage Rangefinder Camera with Multi-Coated 50mm Lens (top-center)
knoll(444,148,476,220,.36,0.25,1.85,()=>{
  box(-98,-56,196,118,'#22262f',12);c.shadowBlur=0
  // Brushed silver top deck
  box(-98,-56,196,32,'#dde1e8',9)
  line(-96,-24,96,-24,'#9aa2b0',1.4)
  // Rangefinder prism & shutter button
  box(-32,-70,64,20,'#22262f',6)
  box(-76,-46,24,14,'#141820',3);dot(-64,-39,3,'#78c8ff')
  dot(68,-60,8,'#e54b38');box(36,-50,22,12,'#8d95a3',3)
  // Leatherette grip texture
  box(-86,-16,172,70,'#1b1f27',6)
  // Protruding 50mm lens barrel & multi-coated glass reflections
  dot(0,16,49,'#14171f');ring(0,16,44,'#8f98a6',4);ring(0,16,35,'#3c4352',2)
  dot(0,16,27,'#172d4a');dot(0,16,16,'#0d1829')
  // Live overhead specular reflection sweeping across glass in Beat 3
  const glint=sin(time*1.7)*6
  dot(-9+glint*.5,7-glint*.3,7.5,'rgba(170,228,255,.72)')
  dot(10-glint*.4,24,3.8,'rgba(240,146,255,.55)')
  text('50mm f/1.4',0,55,7.5,'#c7ced9','Menlo',700)
})

// 3. Studio Monitor Headphones with Coiled Cable (top-right)
knoll(738,148,600,256,-.48,0.45,2.05,()=>{
  c.strokeStyle='#232833';c.lineWidth=16;c.lineCap='round'
  c.beginPath();c.arc(0,14,72,pi,0);c.stroke();c.shadowBlur=0
  // Padded leather headband highlight
  c.strokeStyle='#3d4554';c.lineWidth=6
  c.beginPath();c.arc(0,14,72,pi*1.18,pi*1.82);c.stroke()
  // Brushed cobalt earcups + L/R indicator dots
  box(-86,-18,32,78,'#316bb3',12);box(54,-18,32,78,'#316bb3',12)
  box(-60,-12,14,66,'#191d25',6);box(46,-12,14,66,'#191d25',6)
  dot(-70,-2,4,'#f6c449');dot(70,-2,4,'#e54b38')
  // Neat coiled cord tucked beneath left earcup
  c.strokeStyle='#232833';c.lineWidth=2.6
  c.beginPath();c.moveTo(-70,60)
  for(let k=0;k<5;k++)c.arc(-70+k*8,72,5,pi,0,k%2===0)
  c.stroke()
})

// 4. Precision Brass & Yellow Aluminum Studio Ruler (middle horizontal bar)
knoll(444,274,420,310,.28,0.65,2.25,()=>{
  box(-116,-18,232,36,'#f6c449',4);c.shadowBlur=0
  // Specular sheen gliding along anodized metal in Beat 3
  const shX=-120+((time*78)%260)
  const sg=c.createLinearGradient(shX-26,0,shX+26,0)
  sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,.45)');sg.addColorStop(1,'rgba(255,255,255,0)')
  box(-116,-18,232,36,sg,4)
  for(let x=-104;x<=104;x+=8){
    const maj=(x+104)%32===0
    line(x,-18,x,maj?0:-9,'#232833',maj?1.8:1.1)
  }
  text('CM  0   —   10   —   20',0,11,9.5,'#232833','Menlo',800)
})

// 5. Four Pantone-Style Color Swatch Cards (bottom-left)
knoll(184,382,320,348,.35,0.85,2.45,()=>{
  const cols=[['#e5533d','C-04'],['#f6c449','Y-12'],['#316bb3','B-28'],['#3e9474','G-19']]
  cols.forEach(([col,code],i)=>{
    const bx=-112+i*58
    box(bx,-82,50,164,'#ffffff',5);c.shadowBlur=0
    box(bx+5,-77,40,118,col,3)
    text(code,bx+25,58,9,'#232833','Menlo',800)
    box(bx+10,66,30,4,'#d8d2c7',2)
  })
})

// 6. Pocket Field Audio Recorder / Synth with Live OLED Waveform (bottom-center)
knoll(444,398,500,356,-.26,1.05,2.65,()=>{
  box(-116,-64,232,128,'#e9e4d9',10);c.shadowBlur=0
  frameBox(-116,-64,232,128,'rgba(36,41,52,.12)',1.2)
  // Dark OLED screen with live audio waveform & peak bars
  box(-100,-48,124,48,'#151c27',5)
  for(let i=0;i<12;i++){
    const h=7+17*Math.abs(sin(time*3.2+i*.68))
    box(-91+i*9.6,-24-h/2,5,h,i>9?'#f6c449':'#4be3b4',2)
  }
  // 3 machined rotary encoders
  for(let i=0;i<3;i++){
    const kx=46+i*25,ky=-24
    dot(kx,ky,10,'#232833')
    const ka=time*.8*(i===1?-1:1)+i
    line(kx,ky,kx+cos(ka)*7,ky+sin(ka)*7,'#e5533d',2.2)
  }
  // 8 tactile mechanical keys
  for(let i=0;i<8;i++){
    const active=Math.floor(time*3)%8===i
    box(-100+i*25.5,14,19,34,i===0?'#e5533d':active?'#f6c449':'#ffffff',4)
    if(i>0)dot(-90.5+i*25.5,24,2.2,'rgba(35,40,51,.35)')
  }
})

// 7. Ceramic Espresso Cup on Saucer with Latte Art & Rising Steam (bottom-right-left)
knoll(664,344,572,312,.22,1.55,3.25,()=>{
  dot(0,0,58,'#ffffff');c.shadowBlur=0
  ring(0,0,52,'rgba(180,168,150,.28)',1.2)
  box(38,-8,22,16,'#ffffff',6)
  dot(0,0,42,'#ebe5d9');dot(0,0,34,'#4a2c19')
  // Crema latte art heart swirl
  path('M0 10C-14 -2 -14 -14 0 -6C14 -14 14 -2 0 10Z','rgba(232,196,152,.78)')
  // Gentle rising aromatic steam wisps in Beat 3
  const stA=phase(3.2,4.4)
  if(stA>.05){
    c.save();c.globalAlpha=stA*.42;c.strokeStyle='#ffffff';c.lineWidth=2.4;c.lineCap='round'
    for(let k=-1;k<=1;k+=2){
      const sy=-6-((time*14+k*7)%24)
      c.beginPath();c.moveTo(k*8,sy+14);c.quadraticCurveTo(k*14+sin(time*3+k)*5,sy+6,k*6,sy);c.stroke()
    }
    c.restore()
  }
})

// 8. Twin Drafting Pens, 35mm Film Canister & Pocket SSD (bottom-right)
knoll(816,368,660,360,-.38,1.75,3.45,()=>{
  // Drafting pen 1 & 2
  box(-56,-76,14,148,'#232833',7);c.shadowBlur=0;box(-56,-76,14,30,'#e5533d',4);box(-51,58,4,14,'#d8dce3',2)
  box(-32,-76,14,148,'#316bb3',7);box(-32,-76,14,30,'#f6c449',4);box(-27,58,4,14,'#d8dce3',2)
  // Compact NVMe SSD with live status LED
  box(-4,-76,56,94,'#2b313e',9)
  for(let r=0;r<4;r++)line(8,-56+r*10,40,-56+r*10,'rgba(255,255,255,.14)',2)
  dot(24,0,4.5,sin(time*6)>0?'#44df96':'#257a52')
  // 35mm yellow film canister below SSD
  box(-4,32,56,40,'#f6c449',5);box(-4,32,16,40,'#232833',3)
  text('400',32,56,11,'#232833','Menlo',800)
})

// Laser-sharp coral alignment guidelines & 90° spacing callouts flashing during Beat 2-3 lock
const guideEnv=phase(1.8,2.9)*(1-phase(4.8,5.9)*.55)
if(guideEnv>.01){
  c.save();c.globalAlpha=guideEnv*.72
  c.setLineDash([4,4])
  for(const gx of [68,300,328,560,606,872])line(gx,48,gx,484,'#d94f34',1.2)
  for(const gy of [60,240,298,464])line(52,gy,900,gy,'#d94f34',1.2)
  c.setLineDash([])
  // Crisp spacing badge ticks
  const badgeA=phase(2.8,3.6)
  c.globalAlpha=guideEnv*badgeA
  box(294,142,40,18,'#d94f34',4);text('28mm',314,154,9,'#fffaf0','Menlo',800)
  box(564,264,38,18,'#d94f34',4);text('90°',583,276,9.5,'#fffaf0','Menlo',800)
  // Bottom studio inventory tag (authentic desk card, no meta-ID!)
  box(612,442,118,26,'#232833',6)
  text('DESK · 08 ITEMS',671,459,9.5,'#f7f0e3','Menlo',700)
  c.restore()
}
c.restore()
```

### K32 · Toy bricks

```json
{"parts":["brush","paper","extras"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Bright architectural studio floor with crisp isometric drafting grid
bg(grad('#dceaf8','#eef4fb'))
const camRise=phase(1.2,4.2),camSettle=phase(4.2,5.6)
const zoomB=1.06-0.06*camRise+0.02*sin(camSettle*pi*.5)
const panY=-26+42*camRise
c.save()
c.translate(480,270);c.scale(zoomB,zoomB);c.translate(-480,-270+panY)

// Subtle isometric blueprint grid lines across studio floor
c.save()
for(let i=-14;i<=14;i++){
  line(480+i*42-380,320-190,480+i*42+380,320+190,'rgba(64,104,156,.10)',1)
  line(480+i*42+380,320-190,480+i*42-380,320+190,'rgba(64,104,156,.10)',1)
}
c.restore()

// Isometric projection (unit LEGO grid -> screen, generously scaled hero architecture)
const UX=42,UY=21,UZ=27
function isoPt(gx,gy,gz){return [480+(gx-gy)*UX,414+(gx+gy)*UY-gz*UZ]}

// Tactile 3D isometric LEGO brick with glossy bevels, cylindrical studs & optional translucent glass
function legoBrick(gx,gy,gz,w,d,h,pal,glass=false,glow=0){
  const [cTop,cLeft,cRight]=pal
  const p00=isoPt(gx,gy,gz),p10=isoPt(gx+w,gy,gz),p11=isoPt(gx+w,gy+d,gz),p01=isoPt(gx,gy+d,gz)
  const t00=isoPt(gx,gy,gz+h),t10=isoPt(gx+w,gy,gz+h),t11=isoPt(gx+w,gy+d,gz+h),t01=isoPt(gx,gy+d,gz+h)
  c.save()
  if(glass)c.globalAlpha=.78
  // Left face (y = gy+d)
  path(`M${p01[0]} ${p01[1]}L${p11[0]} ${p11[1]}L${t11[0]} ${t11[1]}L${t01[0]} ${t01[1]}Z`,cLeft)
  // Right face (x = gx+w)
  path(`M${p10[0]} ${p10[1]}L${p11[0]} ${p11[1]}L${t11[0]} ${t11[1]}L${t10[0]} ${t10[1]}Z`,cRight)
  // Top face
  path(`M${t00[0]} ${t00[1]}L${t10[0]} ${t10[1]}L${t11[0]} ${t11[1]}L${t01[0]} ${t01[1]}Z`,cTop)
  // Crisp molded ABS plastic seam & front highlight edges
  line(t01[0],t01[1],t11[0],t11[1],'rgba(255,255,255,.45)',1.3)
  line(t10[0],t10[1],t11[0],t11[1],'rgba(255,255,255,.28)',1.2)
  line(p11[0],p11[1],t11[0],t11[1],'rgba(255,255,255,.24)',1.1)
  if(glass){
    // Diagonal glass reflection stripe
    line(p01[0]+6,p01[1]-4,t11[0]-8,t11[1]+4,'rgba(255,255,255,.55)',2.4)
  }
  if(glow>0){
    c.strokeStyle=`rgba(255,250,210,${glow*.85})`;c.lineWidth=2.4
    path(`M${t00[0]} ${t00[1]}L${t10[0]} ${t10[1]}L${t11[0]} ${t11[1]}L${t01[0]} ${t01[1]}Z`,`rgba(255,250,210,${glow*.85})`,2.2)
  }
  // Cylindrical molded studs on top face
  for(let sx=0;sx<w;sx++){
    for(let sy=0;sy<d;sy++){
      const [cx,cy]=isoPt(gx+sx+.5,gy+sy+.5,gz+h)
      c.fillStyle=cLeft;c.beginPath();c.ellipse(cx,cy,14.5,7.2,0,0,pi*2);c.fill()
      c.fillStyle=cRight;c.fillRect(cx-14.5,cy-7.8,29,7.8)
      c.fillStyle=cTop;c.beginPath();c.ellipse(cx,cy-7.8,14.5,7.2,0,0,pi*2);c.fill()
      c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1.3
      c.beginPath();c.ellipse(cx,cy-7.8,12.2,5.6,0,pi*1.08,pi*1.92);c.stroke()
    }
  }
  c.restore()
}

// Soft studio ground occlusion shadow beneath baseplate
const baseF=phase(0,.55)
const [bx0,by0]=isoPt(0,0,0)
c.save();c.globalAlpha=baseF
path(`M${bx0} ${by0-UY*6+14}L${bx0+UX*6.2} ${by0+14}L${bx0} ${by0+UY*6.2+14}L${bx0-UX*6.2} ${by0+14}Z`,'rgba(32,56,96,.15)')
c.restore()

const PAL={
  wht:['#ffffff','#e4e9f2','#c7d0df'],
  red:['#f25641','#cf3927','#a62719'],
  yel:['#fcd14a','#e3b224','#be8f14'],
  blu:['#3c7ed6','#2961b2','#1c4789'],
  grn:['#39a87a','#288960','#1a6b49'],
  gry:['#9aa6b8','#7c889c','#5e6a7e'],
  gls:['#8ce7ff','#52c5eb','#339ec9'],
}

// Painter's-order modular architectural LEGO tower (15 interlocking pieces across 5 layers!)
const bricks=[
  // Layer 0: Baseplate (6x6 white plate)
  {x:-3,y:-3,z:0,w:6,d:6,h:.55,p:PAL.wht,t0:0,layer:0},
  // Layer 1: Corner foundation modules + garden micro-tree
  {x:-2,y:-2,z:.55,w:2,d:2,h:1.35,p:PAL.blu,t0:.35,layer:1},
  {x:0,y:-2,z:.55,w:2,d:2,h:1.35,p:PAL.grn,t0:.65,layer:1},
  {x:-2,y:0,z:.55,w:2,d:2,h:1.35,p:PAL.red,t0:.95,layer:1},
  {x:0,y:0,z:.55,w:2,d:2,h:1.35,p:PAL.yel,t0:1.25,layer:1},
  // Side architectural accent bricks (stepped entrance & garden block)
  {x:-3,y:1,z:.55,w:1,d:2,h:.8,p:PAL.gry,t0:1.45,layer:1},
  {x:2,y:-2,z:.55,w:1,d:1,h:.9,p:PAL.grn,t0:1.6,layer:1},
  {x:2,y:-2,z:1.45,w:1,d:1,h:.7,p:PAL.grn,t0:1.75,layer:1},
  // Layer 2: Translucent cyan glass atrium + interlocking structural bridge
  {x:-2,y:-2,z:1.9,w:2,d:1,h:1.3,p:PAL.red,t0:1.95,layer:2},
  {x:0,y:-2,z:1.9,w:2,d:2,h:1.3,p:PAL.gls,t0:2.25,glass:true,layer:2},
  {x:-2,y:-1,z:1.9,w:2,d:2,h:1.3,p:PAL.yel,t0:2.55,layer:2},
  {x:0,y:0,z:1.9,w:2,d:2,h:1.3,p:PAL.blu,t0:2.8,layer:2},
  // Layer 3: Cantilevered sky deck & upper core
  {x:-1,y:-2,z:3.2,w:3,d:2,h:1.2,p:PAL.wht,t0:3.1,layer:3},
  {x:-1,y:0,z:3.2,w:2,d:2,h:1.2,p:PAL.red,t0:3.4,layer:3},
  // Layer 4: Roof observatory & beacon spire
  {x:-1,y:-1,z:4.4,w:2,d:2,h:1.25,p:PAL.blu,t0:3.75,layer:4},
  {x:0,y:-1,z:5.65,w:1,d:1,h:1.15,p:PAL.yel,t0:4.05,layer:4},
  {x:0,y:-1,z:6.8,w:1,d:1,h:.7,p:PAL.red,t0:4.3,layer:4},
]

// Beat 3 upward architectural scan pulse (4.4s -> 5.9s)
const scanLayer=(phase(4.45,5.95)*5)
bricks.forEach(b=>{
  const f=phase(b.t0,b.t0+.62)
  if(f<=.01)return
  // Crisp downward drop with slight mechanical snap bounce
  const drop=(1-f)*(1-f)*10.5
  const dist=Math.abs(b.layer-scanLayer)
  const glow=phase(4.45,4.8)*Math.max(0,1-dist*1.1)
  legoBrick(b.x,b.y,b.z+drop,b.w,b.d,b.h,b.p,!!b.glass,glow)
  // Tiny snap dust/spark ticks right as each brick seats
  if(f>.78&&f<.98){
    const sp=1-(f-.78)/.2
    const [sx,sy]=isoPt(b.x+b.w*.5,b.y+b.d*.5,b.z)
    burst(sx,sy,6,22+14*(1-sp),7*sp,'rgba(255,255,255,.85)',2,0)
  }
})

// Beacon spire antenna & glowing pulse atop completed tower (Beat 3)
const topF=phase(4.4,4.95)
if(topF>.02){
  const [tx,ty]=isoPt(.5,-.5,7.5)
  line(tx,ty-4,tx,ty-34*topF,'#293b56',3)
  const pulse=.5+.5*sin(time*7)
  shade(tx,ty-34*topF,26+8*pulse,'#ff6b4a')
  dot(tx,ty-34*topF,5.5,'#fff5d6')
  ring(tx,ty-34*topF,10+12*((time*1.3)%1),'rgba(242,86,65,'+(1-(time*1.3)%1)*.75+')',2)
}

// Technical isometric module callouts sliding out cleanly in Beat 3 (3.9s -> 5.6s)
const callouts=[
  [1.4,-2.2,1.1,'L1 · @{t1}',1,3.7],
  [2.1,-0.9,2.6,'L2 · @{t2}',1,4.1],
  [-1.7,1.8,3.8,'L3 · @{t3}',-1,4.4],
  [.5,-.5,6.9,'L4 · @{t4}',1,4.75],
]
callouts.forEach(([gx,gy,gz,txt,dir,t0])=>{
  const cf=phase(t0,t0+.55)
  if(cf<=.02)return
  const [px,py]=isoPt(gx,gy,gz)
  const ex=px+dir*82*cf,ey=py-14*cf
  c.save();c.globalAlpha=cf
  dot(px,py,3.8,'#192842')
  line(px,py,ex,ey,'rgba(25,40,66,.58)',1.6)
  line(ex,ey,ex+dir*20,ey,'rgba(25,40,66,.58)',1.6)
  const bx=dir>0?ex+24:ex-24-126
  box(bx,ey-15,126,30,'rgba(255,255,255,.94)',6)
  frameBox(bx,ey-15,126,30,'rgba(25,40,66,.22)',1.3)
  text(txt,bx+63,ey+5,12.5,'#192842','PingFang SC',800)
  c.restore()
})
c.restore()

// Clean top-left modular stack indicator (authentic architecture spec, no style ID!)
c.textAlign='left';c.fillStyle='#192842';c.font='800 22px "PingFang SC"'
c.fillText('@{t5}',42,48)
c.fillStyle='#546e91';c.font='700 11px "Menlo"'
c.fillText('17 INTERLOCKING UNITS  ·  4 LEVELS',42,67)
const pips=[PAL.wht[0],PAL.blu[0],PAL.yel[0],PAL.red[0]]
pips.forEach((col,i)=>{
  const on=phase(i*1.05,.55+i*1.05)>.55
  const px=760+i*42
  box(px,34,32,22,on?col:'#cddbef',5)
  frameBox(px,34,32,22,'rgba(25,40,66,.22)',1.2)
  text('0'+(i+1),px+16,49,10,on&&(i===1||i===3)?'#ffffff':'#192842','Menlo',800)
})
c.textAlign='center'
```

### K33 · Metro map

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Archival Vignelli cream map stock
bg('#faf3df')
// Smooth 3-act camera choreography: wide network growth -> gentle hub push-in (3.6-4.9s) -> full overview glide
const zoomIn=phase(3.4,4.5)*(1-phase(5.1,5.95)*.72)
const mapScale=1+0.24*zoomIn
const focusX=480+(456-480)*zoomIn,focusY=270+(242-270)*zoomIn
c.save()
c.translate(480,270);c.scale(mapScale,mapScale);c.translate(-focusX,-focusY)

// Subtle modernist grid & fare-zone concentric rings
grid(48,'rgba(116,104,78,.065)')
ring(456,242,126,'rgba(116,104,78,.13)',1.4)
ring(456,242,248,'rgba(116,104,78,.10)',1.4)
c.textAlign='left';c.fillStyle='rgba(116,104,78,.45)';c.font='700 10px "Menlo"'
c.fillText('ZONE 1',546,156);c.fillText('ZONE 2',664,104)

// Stylized geometric Vignelli river band cutting cleanly through southeast quadrant
c.save()
c.strokeStyle='#cfe3ee';c.lineWidth=46;c.lineCap='round';c.lineJoin='round'
c.beginPath();c.moveTo(46,520);c.lineTo(290,520);c.lineTo(492,318);c.lineTo(754,318);c.lineTo(940,132);c.stroke()
c.strokeStyle='rgba(250,243,223,.55)';c.lineWidth=3
c.beginPath();c.moveTo(46,520);c.lineTo(290,520);c.lineTo(492,318);c.lineTo(754,318);c.lineTo(940,132);c.stroke()
c.restore()

// Polyline progressive drawer & arc-length sampler
function drawRoute(pts,prog,col,w=11){
  let total=0;const segs=[]
  for(let i=1;i<pts.length;i++){
    const len=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])
    segs.push({a:pts[i-1],b:pts[i],len});total+=len
  }
  let rem=total*clamp(prog)
  c.save();c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round'
  c.beginPath();c.moveTo(pts[0][0],pts[0][1])
  for(const sg of segs){
    if(rem<=0)break
    if(rem>=sg.len){c.lineTo(sg.b[0],sg.b[1]);rem-=sg.len}
    else{const k=rem/sg.len;c.lineTo(sg.a[0]+(sg.b[0]-sg.a[0])*k,sg.a[1]+(sg.b[1]-sg.a[1])*k);rem=0}
  }
  c.stroke();c.restore()
}
function sampleRoute(pts,f){
  let total=0;const segs=[]
  for(let i=1;i<pts.length;i++){
    const len=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])
    segs.push({a:pts[i-1],b:pts[i],len});total+=len
  }
  let rem=total*clamp(f)
  for(const sg of segs){
    if(rem<=sg.len){
      const k=rem/sg.len
      const ang=Math.atan2(sg.b[1]-sg.a[1],sg.b[0]-sg.a[0])
      return [sg.a[0]+(sg.b[0]-sg.a[0])*k,sg.a[1]+(sg.b[1]-sg.a[1])*k,ang]
    }
    rem-=sg.len
  }
  const last=segs[segs.length-1]
  return [last.b[0],last.b[1],Math.atan2(last.b[1]-last.a[1],last.b[0]-last.a[0])]
}

// 4 Vignelli octilinear transit lines (exact 0°/45°/90° elbows, zero overlap with legend card)
const r1=[[80,398],[280,398],[436,242],[702,242],[892,242]]
const r2=[[304,68],[304,242],[460,398],[646,398],[762,282],[892,282]]
const r3=[[378,126],[586,126],[702,242],[702,380],[584,498]]
const r4=[[112,242],[436,242],[552,126],[856,126]]

// Beat 1: progressive octilinear trunk expansion
drawRoute(r4,phase(.55,2.15),'#eea824',9.5)
drawRoute(r3,phase(.35,2.0),'#2b9468',9.5)
drawRoute(r2,phase(.18,1.85),'#2565b5',11)
drawRoute(r1,phase(0,1.65),'#e44538',11)

// Beat 2: Express golden transfer route highlight (@{t1} -> @{t2} -> @{t3} -> @{t4})
const express=[[80,398],[280,398],[436,242],[702,242],[702,380],[584,498]]
const expP=phase(2.15,3.55)
if(expP>.02){
  c.save();c.shadowColor='rgba(245,180,30,.55)';c.shadowBlur=12
  drawRoute(express,expP,'rgba(255,244,200,.82)',18)
  c.restore()
  drawRoute(r1,1,'#e44538',10)
  drawRoute(r3,1,'#2b9468',9)
}

// Station dots & double-ring Vignelli interchange hubs
const stations=[
  {x:80,y:398,n:'@{t1}',t0:.45,hub:true,dy:28},
  {x:280,y:398,n:'@{t5}',t0:.85,hub:true,dy:28},
  {x:304,y:242,n:'@{t6}',t0:1.05,hub:true,dy:-24},
  {x:436,y:242,n:'@{t2}',t0:1.2,hub:true,dy:-26,major:true},
  {x:586,y:126,n:'@{t7}',t0:1.4,hub:true,dy:-24},
  {x:702,y:242,n:'@{t3}',t0:1.55,hub:true,dy:-26,major:true},
  {x:460,y:398,n:'@{t8}',t0:1.3,hub:false,dy:24},
  {x:646,y:398,n:'@{t9}',t0:1.7,hub:false,dy:24},
  {x:892,y:242,n:'@{t10}',t0:1.95,hub:true,dy:-24},
  {x:584,y:498,n:'@{t11}',t0:2.05,hub:true,dy:24},
]
stations.forEach(s=>{
  const f=phase(s.t0,s.t0+.45)
  if(f<=.02)return
  c.save();c.globalAlpha=f
  if(s.major){
    // Pulsing arrival halo at major hubs during Beat 2-3
    const ringR=14+14*((time*.9+(s.x*.01))%1)
    ring(s.x,s.y,ringR,'rgba(228,69,56,'+(1-(time*.9+(s.x*.01))%1)*.45+')',2)
    dot(s.x,s.y,14,'#182230');dot(s.x,s.y,9.2,'#faf3df');dot(s.x,s.y,4.4,'#182230')
  }else if(s.hub){
    dot(s.x,s.y,11,'#182230');dot(s.x,s.y,7,'#faf3df');dot(s.x,s.y,3.2,'#182230')
  }else{
    dot(s.x,s.y,7.5,'#182230');dot(s.x,s.y,4.2,'#faf3df')
  }
  // Crisp pill backing so station names never clash with diagonal lines
  const tw=s.n.length*13+12
  box(s.x-tw/2,s.y+s.dy-12,tw,18,'rgba(250,243,223,.86)',4)
  text(s.n,s.x,s.y+s.dy+1,12,'#182230','PingFang SC',800)
  c.restore()
})

// Live multi-car pill-shaped trains gliding along all 4 lines
function drawTrain(pts,prog,col){
  const [tx,ty,ang]=sampleRoute(pts,prog)
  local(tx,ty,ang,()=>{
    c.save();c.shadowColor='rgba(24,34,48,.28)';c.shadowBlur=6;c.shadowOffsetY=2
    box(-18,-6.5,36,13,'#ffffff',6.5);c.restore()
    c.strokeStyle=col;c.lineWidth=3.2;c.beginPath();c.roundRect(-18,-6.5,36,13,6.5);c.stroke()
    // Tiny cabin windows & warm headlight
    box(-10,-3,7,6,col,2);box(1,-3,7,6,col,2)
    dot(15,0,2.2,'#f6c449')
  })
}
if(phase(1.5,2.0)>.1){
  drawTrain(r1,(time*.23)%1,'#e44538')
  drawTrain(r2,((time*.19)+.32)%1,'#2565b5')
  drawTrain(r3,((time*.21)+.64)%1,'#2b9468')
  drawTrain(r4,((time*.25)+.15)%1,'#eea824')
}
c.restore()

// Crisp Vignelli modernist transit legend card (top-left, screen-space)
c.save();c.shadowColor='rgba(24,34,48,.16)';c.shadowBlur=12;c.shadowOffsetY=4
box(34,28,252,126,'#182230',8);c.restore()
c.textAlign='left';c.fillStyle='#faf3df';c.font='900 16px "PingFang SC"'
c.fillText('@{t12}',52,55)
c.fillStyle='#96a6bc';c.font='700 10px "Menlo"';c.fillText('TRANSIT SYSTEM · 4 LINES',52,72)
const leg=[['M1 @{t13}','#e44538'],['M2 @{t14}','#2565b5'],['M3 @{t15}','#2b9468'],['M4 @{t16}','#eea824']]
leg.forEach(([nm,col],i)=>{
  const lx=52+(i%2)*114,ly=100+Math.floor(i/2)*28
  box(lx,ly-8,20,7,col,3.5)
  c.fillStyle='#dfe6f0';c.font='700 11px "PingFang SC"';c.fillText(nm,lx+26,ly)
})

// Live arrival ETA pill (bottom-right, updating in Beat 2-3)
const etaP=phase(2.4,3.2)
if(etaP>.02){
  c.save();c.globalAlpha=etaP
  box(712,474,214,36,'#182230',8)
  dot(732,492,5,sin(time*5)>0?'#42e092':'#27915c')
  const mins=time>4.3?'@{t17}':'@{t18} 2 @{t19}'
  c.fillStyle='#faf3df';c.font='800 12px "PingFang SC"';c.fillText('@{t2} · '+mins,746,496)
  c.restore()
}
c.textAlign='center'
```

### K34 · Cyberpunk neon

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Deep synthwave ultraviolet night sky
bg(grad('#060514','#1d0a34',362))
// Twinkling starfield across upper twilight sky
many(64,(i,a,b)=>{
  const tw=.35+.65*Math.abs(sin(time*2.6+i*1.9))
  dot(a*960,b*210,rand(i+9)*1.5+.5,`rgba(225,235,255,${tw*.75})`)
})

// Subtle dynamic overdrive camera bank & low road push-in during Beat 3
const boostP=phase(3.8,5.6)
const bankAng=sin(time*1.4)*.022*boostP
c.save()
c.translate(480,350);c.rotate(bankAng);c.scale(1+.045*boostP,1+.045*boostP);c.translate(-480,-350)

// Atmospheric horizon magenta & electric cyan bloom
shade(480,234,330,'#d41c84')
shade(480,270,210,'#22d6ff')

// Beat 1: Giant Outrun sliced synthwave sun rising cleanly above horizon
const sunRise=phase(0,1.4)
const sunY=292-84*sunRise
c.save()
c.beginPath();c.arc(480,sunY,132,0,pi*2);c.clip()
const sg=c.createLinearGradient(0,sunY-132,0,sunY+132)
sg.addColorStop(0,'#fff078');sg.addColorStop(.45,'#ff607c');sg.addColorStop(.82,'#cc1c84');sg.addColorStop(1,'#5e1278')
box(340,sunY-136,280,272,sg)
// Classic horizontal Outrun scanline slices scrolling gently down lower sun
for(let i=0;i<7;i++){
  const slY=sunY+12+i*17+((time*8)%17)
  box(340,slY,280,3.2+i*1.65,'#150828')
}
c.restore()

// Jagged twin neon-wireframe mountain skyline flanking the sun
function wirePeak(pts,col){
  let d=`M${pts[0][0]} 362`
  pts.forEach(([x,y])=>{d+=`L${x} ${y}`})
  d+=`L${pts[pts.length-1][0]} 362Z`
  path(d,'#0b071d')
  // Glowing ridge line & faceted wireframe ribs
  c.save();c.strokeStyle=col;c.lineWidth=1.8
  c.beginPath();pts.forEach(([x,y],i)=>{if(i===0)c.moveTo(x,y);else c.lineTo(x,y)});c.stroke()
  pts.forEach(([x,y],i)=>{if(i>0&&i<pts.length-1)line(x,y,x+(x<480?-22:22),362,'rgba(255,66,174,.32)',1.1)})
  c.restore()
}
wirePeak([[0,320],[72,262],[138,298],[216,222],[298,294],[364,264],[418,362]],'#ff42ae')
wirePeak([[542,362],[606,258],[678,294],[754,218],[828,284],[898,246],[960,312]],'#2ef2ff')

// Distant cyber megacity silhouette towers with lit pixel windows & vertical neon signs
const bldgs=[
  [18,128,48],[74,174,56],[140,118,44],[194,206,54],[260,136,48],
  [652,148,48],[712,216,56],[778,132,48],[834,186,54],[896,120,50]
]
const cityGlow=phase(.5,1.8)
bldgs.forEach(([bx,bh,bw],i)=>{
  box(bx,362-bh,bw,bh,'#09081b')
  frameBox(bx,362-bh,bw,bh,i%2?'rgba(46,242,255,.36)':'rgba(255,54,158,.36)',1.2)
  c.save();c.globalAlpha=cityGlow
  for(let wy=362-bh+14;wy<350;wy+=14){
    for(let wx=bx+8;wx<bx+bw-10;wx+=13){
      if(rand(wx*11+wy*7)>.44)box(wx,wy,6,7,rand(wx+wy)>.5?'#2ef2ff':'#ff46a6',1)
    }
  }
  c.restore()
})
// Authentic glowing vertical city signs (no style IDs!)
function vSign(x,y,h,txt,col){
  c.save();c.shadowColor=col;c.shadowBlur=16;c.globalAlpha=cityGlow
  box(x,y,24,h,'#0d0a22',4);frameBox(x,y,24,h,col,1.8)
  c.fillStyle=col;c.font='800 11px "Menlo"';c.textAlign='center'
  Array.from(txt).forEach((ch,i)=>c.fillText(ch,x+12,y+17+i*15))
  c.restore()
}
vSign(210,188,82,'2089','#2ef2ff')
vSign(728,172,82,'OPEN','#ff3da5')

// Perspective receding neon wireframe highway floor (y = 362..540)
box(0,362,960,178,'#070515')
const spd=1+boostP*1.25
c.save();c.shadowColor='#ff2e97';c.shadowBlur=12
line(0,362,960,362,'#ff62c2',3)
// Radial vanishing perspective grid lines
for(let i=-11;i<=11;i++){
  const col=Math.abs(i)<=2?'rgba(46,242,255,.68)':'rgba(217,38,169,.52)'
  line(480+i*36,362,480+i*212,540,col,Math.abs(i)<=2?1.8:1.4)
}
// Scrolling horizontal depth grid lines with quadratic perspective foreshortening
for(let j=0;j<11;j++){
  const p=((j/11)+(time*.58*spd)%1)%1,yy=362+p*p*178
  line(0,yy,960,yy,`rgba(46,242,255,${.18+p*.78})`,1+p*1.8)
}
c.restore()

// Rushing glowing roadside neon chevron arches in Beat 2-3 for exhilarating depth velocity
const gateVis=phase(1.6,2.3)
if(gateVis>.02){
  for(let g=0;g<4;g++){
    const gp=((g/4)+(time*.46*spd)%1)%1
    const sc=.14+gp*gp*1.35
    const gx=480,gy=362+gp*gp*140
    const hw=240*sc,hh=140*sc
    c.save();c.globalAlpha=gateVis*Math.min(1,gp*2.2)*(1-Math.max(0,(gp-.88)/.12))
    c.strokeStyle=g%2?'#2ef2ff':'#ff3da5';c.lineWidth=1.5+gp*2.5
    c.shadowColor=c.strokeStyle;c.shadowBlur=14
    c.beginPath();c.moveTo(gx-hw,gy);c.lineTo(gx-hw*.75,gy-hh);c.lineTo(gx+hw*.75,gy-hh);c.lineTo(gx+hw,gy);c.stroke()
    c.restore()
  }
}

// Beat 2-3 Hero: Chrome-trimmed 80s Outrun Sports Car (3/4 rear perspective racing into the sunset!)
const carIn=phase(1.5,2.85)
const carX=252+228*carIn+sin(time*1.9)*26*boostP
const carY=490-36*carIn+sin(time*7)*1.4
const carS=.88+.26*carIn+.05*boostP
local(carX,carY,sin(time*1.9)*.025*boostP,()=>{
  c.save();c.scale(carS,carS)
  // Neon underglow reflection on road grid
  shade(0,22,126,'#ff2e97')
  shade(0,18,74,'#2ef2ff')
  // Twin glowing taillight / exhaust trails stretching forward & back in Beat 3 overdrive
  const trailLen=58+96*boostP
  c.save();c.shadowColor='#ff2e7a';c.shadowBlur=18
  path(`M-64 6L-112 ${26+trailLen*.22}L-92 ${26+trailLen*.22}L-50 8Z`,'rgba(255,46,122,.58)')
  path(`M64 6L112 ${26+trailLen*.22}L92 ${26+trailLen*.22}L50 8Z`,'rgba(255,46,122,.58)')
  if(boostP>.15){
    // Blue-white turbo plasma jets
    const jf=.7+.3*sin(time*24)
    path(`M-28 16L-20 ${28+28*boostP*jf}L-12 16Z`,'#9bf6ff')
    path(`M12 16L20 ${28+28*boostP*jf}L28 16Z`,'#9bf6ff')
  }
  c.restore()
  // Wide retro rubber rear tires
  box(-92,-4,26,34,'#0a0b16',5);box(66,-4,26,34,'#0a0b16',5)
  // Lower bumper & rear diffuser
  path('M-94 12L-86 -16H86L94 12Z','#13142a')
  // Sculpted wedge body & chrome horizon reflection
  const cg=c.createLinearGradient(0,-54,0,12)
  cg.addColorStop(0,'#46f0ff');cg.addColorStop(.38,'#1b1f48');cg.addColorStop(.52,'#ff4fa8');cg.addColorStop(1,'#14122e')
  path('M-88 -12L-64 -44H64L88 -12Z',cg)
  path('M-88 -12L-64 -44H64L88 -12Z','#2ef2ff',2)
  // Louvered DeLorean rear glass window
  path('M-56 -40H56L68 -18H-68Z','#0c0d20')
  for(let lv=0;lv<4;lv++)line(-52-lv*3,-36+lv*4.8,52+lv*3,-36+lv*4.8,'rgba(46,242,255,.55)',1.5)
  // Iconic full-width segmented neon taillight bar
  c.save();c.shadowColor='#ff2b70';c.shadowBlur=16
  box(-78,-10,156,11,'#ff2b70',2)
  box(-72,-8,44,6,'#ffe17d',1.5);box(28,-8,44,6,'#ffe17d',1.5)
  box(-20,-8,40,6,'#18122b',1)
  text('OUTRUN',0,-3.5,6.5,'#2ef2ff','Menlo',800)
  c.restore()
  // Twin exhaust pipes
  dot(-20,14,5,'#2ef2ff');dot(20,14,5,'#2ef2ff')
  c.restore()
})
c.restore()

// Subtle bottom synth audio equalizer bar & retro digital speed readout (authentic car HUD, no style ID!)
const kmh=Math.round(88+140*phase(1.5,5.2)+sin(time*9)*3)
c.save();c.shadowColor='#2ef2ff';c.shadowBlur=8
c.textAlign='left';c.fillStyle='#2ef2ff';c.font='800 18px "Menlo"'
c.fillText(kmh+' KM/H',34,514)
c.fillStyle='#ff54b8';c.font='700 10px "Menlo"';c.fillText('TURBO OVERDRIVE',34,494)
for(let b=0;b<14;b++){
  const bh=6+18*Math.abs(sin(time*4.5+b*.55))*(.5+.5*boostP)
  box(792+b*9.5,516-bh,5.5,bh,b%2?'#2ef2ff':'#ff46a6',1.5)
}
c.restore();c.textAlign='center'
```

### K35 · Dark academia

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Deep antique walnut desk surface & warm flickering candlelight pool
bg('#291c12')
const flicker=sin(time*7.3)*.06+sin(time*13.1)*.04
shade(480,256,470,'#5c3f24')
shade(760,120,240,'#8f5c28')

// Gentle scholarly camera push-in during Beat 2-3 as astrolabe & gilded drop-cap glow
const openP=phase(0,1.25),camZoom=1+0.055*phase(2.8,5.6)
c.save()
c.translate(480,270);c.scale(camZoom,camZoom);c.translate(-480,-270)

// Illuminated antique parchment folio spread with leather cover & brass corner clasps
local(480,276,0,()=>{
  c.save();c.scale(.9+.1*openP,.9+.1*openP)
  // Deep shadow under leather-bound codex
  c.shadowColor='rgba(10,5,2,.6)';c.shadowBlur=30;c.shadowOffsetY=14
  box(-384,-216,768,432,'#462d1b',10);c.shadowBlur=0
  // Engraved brass corner clasps on leather cover
  for(const sx of [-1,1])for(const sy of [-1,1]){
    path(`M${sx*384} ${sy*216}L${sx*346} ${sy*216}L${sx*384} ${sy*178}Z`,'#b8893c')
    dot(sx*372,sy*204,2.8,'#462d1b')
  }
  // Stacked deckled page edges on left & right
  box(-370,-204,740,408,'#cbb488',4)
  box(-364,-200,364,400,'#eedeb9',3)
  box(0,-200,364,400,'#e6d2a6',3)
  // Subtle aged parchment foxing & edge patina
  shade(-310,-150,95,'#b8915a')
  shade(320,160,110,'#b38950')
  // Deep center spine binding crease
  const sp=c.createLinearGradient(-32,0,32,0)
  sp.addColorStop(0,'rgba(68,44,20,0)');sp.addColorStop(.5,'rgba(44,26,10,.45)');sp.addColorStop(1,'rgba(68,44,20,0)')
  box(-32,-200,64,400,sp)
  // Double illuminated copperplate borders + gold corner rosettes
  for(const px of [-344,20]){
    frameBox(px,-180,324,360,'rgba(82,54,28,.58)',1.6)
    frameBox(px+7,-173,310,346,'rgba(176,128,48,.5)',1.1)
    for(const cx of [px+7,px+317])for(const cy of [-173,173]){
      dot(cx,cy,4.5,'#c8963e');ring(cx,cy,7,'rgba(82,54,28,.45)',1)
    }
  }
  // Crimson silk bookmark ribbon draped past bottom margin
  path('M-7 200V242L5 229L17 242V200Z','#8f2026')
  line(5,200,5,229,'rgba(245,200,140,.35)',1.2)

  // ===== LEFT PAGE: Gilded Drop-Cap "H", Calligraphy & Crimson Wax Seal =====
  const pTitle=phase(.4,1.5),pWrite=phase(1.2,3.4)
  c.save();c.globalAlpha=pTitle
  text('CODEX ASTRONOMICUS · MCDXCII',-182,-142,11.5,'#75522d','Georgia',700)
  line(-306,-130,-58,-130,'rgba(82,54,28,.45)',1.2)
  text('Historia Coelestis',-182,-92,28,'#2b1c10','Georgia',700)
  // Ornate gilded illuminated drop-cap box ("H")
  box(-318,-62,64,64,'#8d2226',4)
  frameBox(-318,-62,64,64,'#c9963b',2.2)
  frameBox(-312,-56,52,52,'#ebd4a4',1.1)
  // Gold leaf botanical corner dots inside cartouche
  for(const dx of [-306,-266])for(const dy of [-50,-10])dot(dx,dy,2.5,'#e5b852')
  // Shimmering gold leaf drop-cap "H"
  const goldG=c.createLinearGradient(-310,-52,-262,2)
  goldG.addColorStop(0,'#f8e096');goldG.addColorStop(.5+flicker,'#d8a13a');goldG.addColorStop(1,'#f2d178')
  text('H',-286,-16,42,goldG,'Georgia',800)
  c.restore()

  // Live handwritten manuscript ink lines revealing stroke-by-stroke (Beat 1-2)
  const linesSpec=[
    [-242,-52,178],[-242,-36,164],[-242,-20,174],[-242,-4,142],
    [-318,22,254],[-318,38,242],[-318,54,250],[-318,70,226],[-318,86,184]
  ]
  let quillPos=[-318,86]
  linesSpec.forEach(([lx,ly,lw],idx)=>{
    const lf=clamp((pWrite*linesSpec.length)-idx)
    if(lf<=0)return
    const curW=lw*lf
    // Slightly organic sepia ink ribbon stroke
    c.save();c.strokeStyle='rgba(52,34,18,.74)';c.lineWidth=3.2;c.lineCap='round'
    c.beginPath();c.moveTo(lx,ly)
    for(let s=0;s<=curW;s+=14)c.lineTo(lx+s,ly+sin(s*.22+idx*2.1)*1.4)
    c.stroke();c.restore()
    if(lf>0&&lf<1)quillPos=[lx+curW,ly]
  })
  // Feathered goose quill gliding along active ink line during Beat 2, then resting gracefully on left margin
  const qRest=phase(3.35,4.1)
  const qx=quillPos[0]*(1-qRest)+(-78)*qRest
  const qy=quillPos[1]*(1-qRest)+(104)*qRest
  const qAng=-.55+.15*sin(time*11)*(1-qRest)+.38*qRest
  local(qx,qy,qAng,()=>{
    // Nib & quill shaft
    path('M0 0L8 -22L13 -19Z','#3d2916')
    path('M10 -20Q36 -66 72 -106','#efe2c4',2.6)
    // Cream & sepia plume barbs
    path('M18 -32Q46 -94 84 -116Q66 -66 26 -24Z','#f5ead2')
    path('M18 -32Q46 -94 84 -116Q66 -66 26 -24Z','rgba(82,54,28,.4)',1.2)
  })

  // Embossed crimson wax seal stamping onto bottom-left at Beat 2 end (2.8s - 3.6s)
  const sealP=phase(2.8,3.55)
  if(sealP>.02){
    local(-262,134,0,()=>{
      const sc=1.35-.35*sealP
      c.save();c.globalAlpha=sealP;c.scale(sc,sc)
      c.shadowColor='rgba(40,12,8,.42)';c.shadowBlur=10;c.shadowOffsetY=4
      // Organic wax puddle ring
      dot(0,0,28,'#8c1d22');dot(-14,10,9,'#8c1d22');dot(16,-11,8,'#8c1d22');c.shadowBlur=0
      ring(0,0,21,'#c7534a',1.8);ring(0,0,17,'#691216',1)
      text('XIV',0,5,13,'#f4dfc0','Georgia',700)
      c.restore()
    })
    c.textAlign='left';c.fillStyle='#5c4026';c.font='italic 12px "Georgia"'
    c.fillText('Folio XXXV · Verbatim',-220,138);c.textAlign='center'
  }

  // ===== RIGHT PAGE: Rotating Engraved Brass Astrolabe & Lunar Phases =====
  const pAst=phase(.9,2.4),pAlign=phase(3.2,5.6)
  local(182,-22,0,()=>{
    c.save();c.globalAlpha=pAst
    // Graduated outer brass limb ring
    dot(0,0,114,'rgba(196,152,72,.14)')
    ring(0,0,114,'#3c2716',2.6);ring(0,0,100,'#7d5324',1.5)
    burst(0,0,36,102,11,'#3c2716',1.3,0)
    // Cardinal Roman numerals on astrolabe rim
    text('XII',0,-120,10,'#593c1f','Georgia',700)
    text('VI',0,129,10,'#593c1f','Georgia',700)
    text('IX',-126,4,10,'#593c1f','Georgia',700)
    text('III',127,4,10,'#593c1f','Georgia',700)
    // Rotating celestial zodiac rete (Beat 2 -> Beat 3 continuous motion)
    local(0,0,time*.32,()=>{
      ring(0,0,82,'#9c6b27',2.2)
      ring(0,-16,54,'#3c2716',1.5)
      c.beginPath();c.ellipse(0,0,82,36,.45,0,pi*2);c.strokeStyle='#3c2716';c.lineWidth=1.3;c.stroke()
      c.beginPath();c.ellipse(0,0,82,36,-.45,0,pi*2);c.stroke()
      // Golden star pointers on rete
      for(let k=0;k<6;k++){
        const a=k*pi/3
        dot(cos(a)*68,sin(a)*68,3.6,'#c89232')
      }
    })
    // Counter-rotating crimson alidade sighting rule aligning toward star in Beat 3
    const ruleA=-.9+pAlign*1.65+sin(time*1.2)*.05
    local(0,0,ruleA,()=>{
      line(-104,0,104,0,'#8d2226',2.4)
      path('M82 -5L104 0L82 5Z','#8d2226')
      dot(-84,0,4.5,'#c89232')
    })
    // Central brass pivot rivet
    dot(0,0,13,'#3c2716');dot(0,0,7,'#d9a543');dot(0,0,2.5,'#3c2716')
    c.restore()
  })

  // Engraved 5-stage lunar phase diagram along bottom of right page
  const moonP=phase(2.2,3.6)
  c.save();c.globalAlpha=moonP
  for(let i=0;i<5;i++){
    const mx=78+i*52,my=132
    dot(mx,my,13,'#3c2716')
    if(i===1)dot(mx+5.5,my,12,'#e6d2a6')
    if(i===2)dot(mx,my,11.5,'#f4e5c3')
    if(i===3)dot(mx-5.5,my,12,'#e6d2a6')
    ring(mx,my,13,'#7d5324',1.2)
  }
  text('TABULA CAELESTIS · LUNA',182,163,10.5,'#5c4026','Georgia',700)
  c.restore()
  c.restore()
})
c.restore()

// Fine copperplate hatching, warm floating candle dust motes & parchment grain
hatch('#3d281214',.38,11)
many(18,(i,a,b)=>{
  const mx=(a*960+time*14*(.4+b))%960
  const my=(b*540-time*11*(.3+a)+540)%540
  const alpha=.22+.28*sin(time*2.5+i)
  dot(mx,my,1.4+rand(i)*1.6,`rgba(255,222,158,${alpha})`)
})
noise(1300,'#4f351814')
```

### K36 · Screen print

```json
{"parts":["brush","paper","extras"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Warm uncoated cream Risograph art paper stock
bg('#f5e8cc')
noise(1400,'rgba(64,46,28,.065)')

// Authentic print-shop sheet margin, crop marks, densitometer color bar & 4 corner registration crosshairs
frameBox(32,24,896,492,'rgba(36,28,38,.22)',1.2)
// Corner crop hairlines outside sheet border
for(const [cx,sx] of [[32,-1],[928,1]])for(const [cy,sy] of [[24,-1],[516,1]]){
  line(cx+sx*4,cy,cx+sx*16,cy,'#231b26',1.1)
  line(cx,cy+sy*4,cx,cy+sy*16,'#231b26',1.1)
}
const regPulse=phase(4.2,5.6)
for(const rx of [56,904])for(const ry of [48,492]){
  ring(rx,ry,8.5,'#231b26',1.4)
  line(rx-14,ry,rx+14,ry,'#231b26',1.2)
  line(rx,ry-14,rx,ry+14,'#231b26',1.2)
  if(regPulse>.1)ring(rx,ry,12+3*sin(time*6),'rgba(240,74,66,'+regPulse*.45+')',1.2)
}
// Vertical ink-density step wedge along right print-shop margin
const densCols=['#f4be2a','#1d63c6','#f24b42','#1f7a68','#5b2a66','#df682e']
densCols.forEach((col,i)=>{
  const dy=126+i*44
  box(896,dy,14,34,col,2)
  frameBox(896,dy,14,34,'rgba(35,27,38,.35)',1)
})

// 3-act soy-ink plate registration choreography:
// Beat 1 (0-2.0s): Yellow stamps first, Cobalt slides in wide from right, Coral enters from top-left
// Beat 2 (2.0-3.8s): Plates converge smoothly to tactile handmade 4.5px micro-misregistration
// Beat 3 (3.8-6.0s): Press-proof inspection pulses each ink plate subtly in sequence with ink-strip highlight!
const yIn=phase(0,.95),bIn=phase(.45,1.65),rIn=phase(1.0,2.2)
const regLock=phase(1.6,3.7)
const spread=(1-regLock)*74+4.8
// Sequential proof-inspection micro-nudge in Beat 3 (4.2s - 5.9s)
const inspStage=phase(4.2,5.9)*3
const nudge=idx=>Math.sin(clamp(inspStage-idx)*pi)*13.5

const plates=[
  {
    name:'YELLOW',col:'#f4be2a',alpha:yIn,
    dx:-spread*.4+nudge(0),dy:spread*.45-24*(1-yIn),rot:-.04*(1-regLock)
  },
  {
    name:'COBALT',col:'#1d63c6',alpha:bIn,
    dx:spread*1.05+90*(1-bIn)+nudge(1),dy:spread*.32,rot:.045*(1-regLock)
  },
  {
    name:'CORAL',col:'#f24b42',alpha:rIn,
    dx:-spread*.95-80*(1-rIn)-nudge(2),dy:-spread*.58-40*(1-rIn),rot:-.035*(1-regLock)
  }
]

// Authentic multiply overprint rendering (Yellow+Blue=Teal, Blue+Coral=Deep Plum, Yellow+Coral=Vermilion!)
c.save()
c.globalCompositeOperation='multiply'
plates.forEach((pl,idx)=>{
  if(pl.alpha<=.02)return
  c.save();c.globalAlpha=pl.alpha
  local(480+pl.dx,254+pl.dy,pl.rot,()=>{
    if(idx===0){
      // PLATE 1 (Sunflower Yellow): Giant solstice sun, Ben-Day halftone gradient disc, architectural arch grid & striped horizon
      dot(-152,-46,124,pl.col)
      for(let r=18;r<=112;r+=18){
        const cnt=Math.max(6,Math.floor(r*.38))
        for(let k=0;k<cnt;k++){
          const a=k*2*pi/cnt
          dot(-152+cos(a)*r,-46+sin(a)*r,1.8+r*.018,'rgba(244,190,42,.55)')
        }
      }
      for(let k=0;k<6;k++)box(-334,44+k*20,360,11,pl.col,2)
      // Right architectural columns & checkerboard dots
      box(78,-148,256,296,pl.col,6)
      for(let gx=-280;gx<=280;gx+=44)dot(gx,-146,11,pl.col)
    }else if(idx===1){
      // PLATE 2 (Federal Cobalt): Stylized mid-century profile silhouette, mountain range & Bauhaus moon
      // Mountain & geometric sea wave overlapping Yellow -> rich Risograph emerald teal!
      path('M-342 152L-158 -34L22 152Z',pl.col)
      path('M-108 152L96 -62L334 152Z',pl.col)
      // Stylized modernist human profile facing the sun on right half
      local(194,-16,0,()=>{
        dot(0,-42,62,pl.col)
        path('M-46 -42L-76 -12L-48 -2L-46 58H58V-10Q58 -68 0 -68Z',pl.col)
        // Cutout negative-space eye (drawn via ring contrast in coral/yellow)
      })
      // Bold Swiss poster headline & year on Cobalt plate (overprinted by Coral -> crisp deep plum ink!)
      text('SOLSTICE',-104,-96,54,pl.col,'Helvetica Neue',900)
      text('1978',202,-104,40,pl.col,'Helvetica Neue',900)
    }else{
      // PLATE 3 (Fluorescent Coral): Offset sun aura, botanical frond leaves, bold headline & geometric ring
      ring(-152,-46,108,pl.col,24)
      // Mid-century botanical leaves climbing up left edge
      for(let lf=0;lf<4;lf++){
        local(-312+lf*18,128-lf*52,-.45+lf*.12,()=>{
          path('M0 0Q32 -28 66 -8Q34 22 0 0Z',pl.col)
        })
      }
      // Geometric architectural archway frame on right
      path('M98 152V-28A96 96 0 0 1 290 -28V152H248V-28A54 54 0 0 0 140 -28V152Z',pl.col)
      // Overprinted poster headline slightly offset from Cobalt plate -> iconic deep-plum + coral halo!
      text('SOLSTICE',-104,-96,54,pl.col,'Helvetica Neue',900)
      text('1978',202,-104,40,pl.col,'Helvetica Neue',900)
    }
  })
  c.restore()
})
c.restore()

// Crisp negative-space paper accents stamped on top (cutout geometric details)
if(rIn>.4){
  c.save();c.globalAlpha=phase(1.6,2.4)
  dot(634,218,11,'#f5e8cc');dot(631,218,4.5,'#231b26')
  // Subtle halftone screenprint grain across the entire poster
  halftone('rgba(42,28,46,.12)')
  c.restore()
}

// Squeegee press-pass sheen sweeping horizontally across paper during Beat 2 registration (2.4s - 3.6s)
const sqP=phase(2.3,3.55)
if(sqP>.01&&sqP<.99){
  const sx=40+sqP*880
  const sg=c.createLinearGradient(sx-36,0,sx+36,0)
  sg.addColorStop(0,'rgba(255,250,235,0)');sg.addColorStop(.5,'rgba(255,250,235,.48)');sg.addColorStop(1,'rgba(255,250,235,0)')
  box(sx-36,36,72,468,sg)
  line(sx,36,sx,504,'rgba(35,27,38,.22)',1.5)
}

// Bottom soy-ink color separation swatch bar & edition stamp (authentic print-shop footer, no style ID!)
const sw=[['01 · SUNFLOWER','#f4be2a'],['02 · COBALT','#1d63c6'],['03 · FLUORO CORAL','#f24b42']]
sw.forEach(([nm,col],i)=>{
  const sx=86+i*226
  const active=Math.abs(inspStage-(i+.5))<.55&&regPulse>.05
  box(sx,458,26,18,col,3)
  frameBox(sx,458,26,18,active?'#231b26':'rgba(35,27,38,.55)',active?2.4:1.2)
  c.textAlign='left';c.fillStyle='#231b26';c.font=(active?'900':'700')+' 11px "Menlo"'
  c.fillText(nm,sx+34,471)
})
c.textAlign='right';c.fillStyle='rgba(35,27,38,.72)';c.font='800 11px "Menlo"'
c.fillText('ED. 04 / 50  ·  SOY INK',874,471)
c.textAlign='center'
```

### K37 · Gothic

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Deep obsidian-plum cathedral vault atmosphere
bg(grad('#06030c','#1b0821'))
// Slow ceremonial vertical push-in toward the glowing rose window during Beat 3
const camIn=phase(3.5,5.8)
c.save()
c.translate(480,248);c.scale(1+.085*camIn,1+.085*camIn);c.translate(-480,-248+12*camIn)

// Deep crimson & plum backlight aura behind the stained-glass nave
const ignite=phase(.7,2.4)
shade(480,224,340*Math.max(.35,ignite),'#6e1234')
shade(480,206,180*Math.max(.35,ignite),'#b51e48')

// Pale high crescent moon & soaring dark ravens beyond upper cathedral spires
dot(788,82,26,'#efe2cd');dot(800,76,23,'#090512')
bird(160+((time*62)%690),86+sin(time*2.2)*12,.64,'#14081d')
bird(720-((time*48)%620),122+cos(time*1.9)*11,.5,'#1d0c28')
bird(340+((time*38)%520),66+sin(time*2.7)*9,.38,'#251033')

// Pointed Gothic ribbed vault arches spanning the upper cathedral ceiling
for(let v=-2;v<=2;v++){
  const vx=480+v*172
  path(`M${vx-120} 510Q${vx-110} 160 ${vx} 22Q${vx+110} 160 ${vx+120} 510`,'rgba(104,28,66,.26)',2.2)
}

// Soaring razor-sharp flanking Gothic spire silhouettes
for(const sx of [46,914]){
  path(`M${sx-46} 540L${sx} 24L${sx+46} 540Z`,'#050209')
  path(`M${sx-24} 540L${sx} 106L${sx+24} 540Z`,'#2d0f28',1.8)
  // Tiny pointed gable crockets
  for(let k=0;k<4;k++){
    const cy=120+k*56
    line(sx-8-k*5,cy,sx-18-k*5,cy-12,'#3c1434',1.8)
    line(sx+8+k*5,cy,sx+18+k*5,cy-12,'#3c1434',1.8)
  }
}

// Beat 1: Three elongated pointed Gothic lancet arches rising from stone floor
const archP=phase(0,1.45)
const arches=[
  {x:210,w:84,h:362,side:true},
  {x:480,w:126,h:436,side:false},
  {x:750,w:84,h:362,side:true}
]
arches.forEach(ar=>{
  const topY=506-ar.h*archP
  const d=`M${ar.x-ar.w} 510V${topY+ar.w*1.15}Q${ar.x-ar.w} ${topY+ar.w*.28} ${ar.x} ${topY}Q${ar.x+ar.w} ${topY+ar.w*.28} ${ar.x+ar.w} ${topY+ar.w*1.15}V510Z`
  path(d,ar.side?'#130618':'#1d081c')
  // Glowing stained-glass leaded panels inside side lancets (Beat 2 ignition)
  if(ar.side&&ignite>.1){
    c.save();c.beginPath();c.moveTo(ar.x-ar.w+10,502);c.lineTo(ar.x-ar.w+10,topY+ar.w*1.15)
    c.quadraticCurveTo(ar.x-ar.w+10,topY+ar.w*.34,ar.x,topY+14)
    c.quadraticCurveTo(ar.x+ar.w-10,topY+ar.w*.34,ar.x+ar.w-10,topY+ar.w*1.15)
    c.lineTo(ar.x+ar.w-10,502);c.closePath();c.clip()
    c.globalAlpha=.35+.65*ignite
    const cols=['#7a1638','#282a72','#561964','#b82448','#c98c2e']
    for(let row=0;row<9;row++){
      for(let col=-1;col<=0;col++){
        const gx=ar.x+col*ar.w*.92,gy=topY+88+row*46
        box(gx,gy,ar.w*.9,44,cols[(row+col+6)%cols.length])
        frameBox(gx,gy,ar.w*.9,44,'#08030e',3.2)
      }
    }
    // Side lancet upper trefoil rose medallion
    dot(ar.x,topY+ar.w*.88,24,'#a81d42');ring(ar.x,topY+ar.w*.88,24,'#08030e',3.5)
    dot(ar.x,topY+ar.w*.88,10,'#e8b34a')
    c.restore()
  }
  // Stone arch frame & pointed mullion tracery
  path(d,ar.side?'#5d1a3d':'#a82349',ar.side?3.8:5.2)
  const iw=ar.w*.74,it=topY+22
  path(`M${ar.x-iw} 504V${it+iw*1.1}Q${ar.x-iw} ${it+iw*.3} ${ar.x} ${it}Q${ar.x+iw} ${it+iw*.3} ${ar.x+iw} ${it+iw*1.1}V504`,'rgba(222,198,176,.26)',1.6)
})

// Beat 2: Grand 12-petal Stained-Glass Gothic Rose Window with heavy black lead cames
const roseP=phase(.85,2.45)
const shimmer=.86+.14*sin(time*3.4)
local(480,236,time*.14,()=>{
  c.save();c.scale(roseP,roseP)
  // Backlit jewel radiance behind rose glass
  shade(0,0,124,'#d12858')
  dot(0,0,98,'#0a0410')
  // Outer stone surround & leaded rim
  ring(0,0,98,'#cbb39a',4.2);ring(0,0,89,'#8e1b3c',3.4)
  // 12 ruby, cobalt & amethyst stained-glass petals separated by thick black lead cames
  const pCols=['#c21f46','#284299','#6d1d7d']
  many(12,i=>local(0,0,i*pi/6,()=>{
    const col=pCols[i%3]
    c.globalAlpha=shimmer
    path('M0 -20Q20 -52 0 -84Q-20 -52 0 -20Z',col)
    c.globalAlpha=1
    path('M0 -20Q20 -52 0 -84Q-20 -52 0 -20Z','#08030e',3.2)
    // Outer trefoil gold glass jewel
    dot(0,-72,6.5,'#efb64c');ring(0,-72,6.5,'#08030e',2)
    // Inner lancet rib
    line(0,-20,0,-65,'#08030e',2)
  }))
  // Luminous central amber-ruby medallion
  dot(0,0,26,'#d42c52');ring(0,0,26,'#e8b44c',3)
  dot(0,0,14,'#f0b84e');ring(0,0,14,'#08030e',2.4);dot(0,0,6,'#fff1cf')
  c.restore()
})

// Beat 2-3: Shifting volumetric shafts of ruby, cobalt & gold light sweeping across the cathedral nave!
const shaftP=phase(1.75,3.1)
if(shaftP>.02){
  const sweep=-.42+phase(1.8,5.8)*.78
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=shaftP*.46
  const beams=[
    [480,236,94,370,'#e83b6d',sweep],
    [480,236,58,370,'#f5c052',sweep+.16],
    [210,232,68,340,'#426ee6',sweep-.14],
    [750,232,68,340,'#c43272',sweep+.22],
  ]
  beams.forEach(([bx,by,bw,bh,col,ang])=>{
    local(bx,by,ang,()=>{
      const bgGrad=c.createLinearGradient(0,0,0,bh)
      bgGrad.addColorStop(0,col);bgGrad.addColorStop(.82,col+'66');bgGrad.addColorStop(1,'rgba(0,0,0,0)')
      path(`M${-bw*.35} 0L${bw*.35} 0L${bw*1.4} ${bh}L${-bw*1.4} ${bh}Z`,bgGrad)
    })
    // Colored stained-glass light pool projected across cathedral stone floor
    const fx=bx-Math.sin(ang)*260
    shade(fx,498,96,col)
  })
  c.restore()
  // Shimmering illuminated dust motes drifting slowly through colored shafts
  many(24,(i,a,b)=>{
    const dx=170+a*620+sin(time*1.2+i)*18
    const dy=140+((b*340+time*18)%340)
    dot(dx,dy,1.3+rand(i)*1.5,`rgba(255,224,185,${shaftP*(.3+.4*sin(time*3+i))})`)
  })
}

// Foreground stone altar sill & 6 tall flickering cathedral candles (Beat 1-3 living flicker)
box(0,496,960,44,'#06030a')
line(0,496,960,496,'#4d1c36',2)
const candles=[118,296,388,572,664,842]
candles.forEach((cx,i)=>{
  const lit=phase(.5+i*.16,1.1+i*.16)
  const ch=44+(i%2)*16
  const cy=498-ch
  box(cx-6.5,cy,13,ch+4,'#d9cbb5',2)
  // Wax drips along candle edge
  box(cx-6.5,cy+4,3,10+(i%3)*4,'#ece1cf',1.5)
  if(lit>.1){
    const fl=3.2*sin(time*12+cx*.3)+1.4*cos(time*19+i)
    c.save();c.globalAlpha=lit
    shade(cx,cy-12,38+4*sin(time*9+i),'#e87c35')
    path(`M${cx} ${cy-26+fl}Q${cx+7.5} ${cy-10} ${cx} ${cy-2}Q${cx-7.5} ${cy-10} ${cx} ${cy-26+fl}Z`,'#ffdf82')
    dot(cx,cy-9,3,'#fffdf2')
    c.restore()
  }
})
c.restore()

// Fine gothic woodcut atmospheric crosshatching (no meta-titles!)
hatch('#06020b48',-.46,12)
```

### K38 · Sitcom

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Iconic flat-cel American animated sitcom living room with uniform bold black ink outlines
const inkK='#161a22'
// Pastel mint wall, cream baseboard & warm terracotta carpet
bg('#8fd1bd')
box(0,386,960,154,'#c7634f')
box(0,370,960,18,'#eadbc0')
line(0,370,960,370,inkK,3);line(0,388,960,388,inkK,3)
// Subtle geometric carpet oval rug beneath couch
c.save();c.fillStyle='#b2503e';c.strokeStyle=inkK;c.lineWidth=2.6
c.beginPath();c.ellipse(480,456,340,42,0,0,pi*2);c.fill();c.stroke();c.restore()

// Couch landing shockwave triggers at ~1.1s & Beat 3 comedic drop at ~4.1s
const hop1=phase(.35,1.25),hop2=phase(.6,1.5)
const cushionSquash=Math.sin(phase(1.1,1.65)*pi)*11+Math.sin(phase(4.1,4.65)*pi)*6
const frameTilt=-.025-.055*phase(1.15,1.65)-.05*phase(4.15,4.65)

// Classic tilted framed sailboat painting on living-room wall
local(480,142,frameTilt,()=>{
  box(-92,-56,184,112,'#8d5738',4);frameBox(-92,-56,184,112,inkK,3)
  box(-78,-42,156,84,'#9fd9f4');frameBox(-78,-42,156,84,inkK,2.2)
  box(-78,10,156,32,'#3c7bc4');line(-78,10,78,10,inkK,2)
  path('M-34 12H36L20 26H-20Z','#cc4c38');path('M-34 12H36L20 26H-20Z',inkK,2.2)
  path('M0 -28V12M2 -24L28 6H2Z','#fff8e6');path('M0 -28V12M2 -24L28 6H2Z',inkK,2.2)
})

// Wall calendar on left wall flipping from MON -> SAT during Beat 3 punchline!
const isSat=time>=3.75
local(156,138,0,()=>{
  box(-38,-44,76,88,'#ffffff',6);frameBox(-38,-44,76,88,inkK,2.8)
  box(-38,-44,76,24,isSat?'#e85a3c':'#447cc4',4);frameBox(-38,-44,76,24,inkK,2.8)
  text(isSat?'SAT':'MON',0,-27,13,'#ffffff','Helvetica Neue',900)
  text(isSat?'18':'13',0,24,32,inkK,'Helvetica Neue',900)
})

// Wooden side table & yellow pleated sitcom lampshade (left)
box(68,308,98,94,'#9c5c3b',4);frameBox(68,308,98,94,inkK,3)
box(108,254,18,54,'#3c74b0',4);frameBox(108,254,18,54,inkK,2.6)
path('M74 256L90 190H144L160 256Z','#f6cf4e');path('M74 256L90 190H144L160 256Z',inkK,3)
line(106,190,100,256,inkK,1.6);line(128,190,134,256,inkK,1.6)

// Potted living-room plant (right background)
path('M820 392L832 332H886L898 392Z','#d46e48');path('M820 392L832 332H886L898 392Z',inkK,3)
for(const a of [-.52,-.18,.18,.52])local(859,332,a+sin(time*1.6+a)*.03,()=>{
  path('M0 0Q-14 -42 0 -82Q14 -42 0 0Z','#45996b');path('M0 0Q-14 -42 0 -82Q14 -42 0 0Z',inkK,2.4)
})

// Iconic chunky bright-orange 3-cushion sitcom couch (squashes dynamically on couch-gag landing!)
local(480,334+cushionSquash*.35,0,()=>{
  c.save();c.scale(1+cushionSquash*.003,1-cushionSquash*.006)
  // Backrest
  box(-266,-90,532,164,'#e86538',24)
  c.strokeStyle=inkK;c.lineWidth=3.4;c.beginPath();c.roundRect(-266,-90,532,164,24);c.stroke()
  // 3 seat cushions
  box(-226,-8,452,48,'#f37c4f',14)
  c.beginPath();c.roundRect(-226,-8,452,48,14);c.stroke()
  line(-76,-8,-76,40,inkK,3);line(76,-8,76,40,inkK,3)
  // Chunky armrests
  box(-282,-48,54,122,'#d9552b',22);c.beginPath();c.roundRect(-282,-48,54,122,22);c.stroke()
  box(228,-48,54,122,'#d9552b',22);c.beginPath();c.roundRect(228,-48,54,122,22);c.stroke()
  c.restore()
})

// Expressive flat-cel sitcom character drawer (classic yellow skin, big white eyes, bold ink outline)
function sitter(cx,cy,shirt,hair,flip,talking,surprised,prop){
  const blink=(time+flip*1.2)%2.95>2.82
  const nod=talking?sin(time*8)*.045:0
  local(cx,cy,nod,()=>{
    // Torso
    path('M-52 112Q-48 38 0 36Q48 38 52 112Z',shirt)
    path('M-52 112Q-48 38 0 36Q48 38 52 112Z',inkK,3)
    // Collar detail
    path('M-18 38L0 54L18 38','#ffffff');path('M-18 38L0 54L18 38',inkK,2.4)
    // Neck & classic flat yellow sitcom head
    box(-14,14,28,28,'#fbd24d',6);frameBox(-14,14,28,28,inkK,2.8)
    box(-38,-68,76,90,'#fbd24d',34)
    c.strokeStyle=inkK;c.lineWidth=3;c.beginPath();c.roundRect(-38,-68,76,90,34);c.stroke()
    // Characteristic flat cartoon hair
    if(hair===0){
      path('M-38 -36L-44 -70L-22 -64L-10 -86L8 -66L28 -82L38 -52L36 -36Z','#3d291f')
      path('M-38 -36L-44 -70L-22 -64L-10 -86L8 -66L28 -82L38 -52L36 -36Z',inkK,2.8)
    }else{
      path('M-44 -16Q-48 -84 0 -84Q48 -84 44 -16Q28 -44 -28 -44Z','#466cb5')
      path('M-44 -16Q-48 -84 0 -84Q48 -84 44 -16Q28 -44 -28 -44Z',inkK,2.8)
    }
    // Big round white eyes with pinpoint deadpan pupils
    const look=flip*3.5,er=surprised?15.5:14
    for(const ex of [-14,14]){
      dot(ex,-22,er,'#ffffff');ring(ex,-22,er,inkK,2.6)
      if(blink){line(ex-12,-22,ex+12,-22,inkK,3)}
      else{dot(ex+look,-22,surprised?2.8:3.6,inkK)}
    }
    // Cartoon overbite nose & mouth
    path('M-2 -12Q10 -12 8 -4Q5 0 -2 -2','#fbd24d');path('M-2 -12Q10 -12 8 -4Q5 0 -2 -2',inkK,2.2)
    if(surprised){
      dot(0,8,8.5,'#7d2727');ring(0,8,8.5,inkK,2.4)
    }else if(talking){
      box(-9,2,18,12,'#7d2727',6);c.strokeStyle=inkK;c.lineWidth=2.4;c.beginPath();c.roundRect(-9,2,18,12,6);c.stroke()
    }else{
      path('M-11 7Q0 12 11 7',inkK,2.6)
    }
    // Held sitcom prop: ceramic coffee mug or TV remote with click aim
    if(prop==='mug'){
      const sip=time>4.8?-14*Math.abs(sin(time*2.2)):0
      box(30,52+sip,24,26,'#fff8e6',4);frameBox(30,52+sip,24,26,inkK,2.6)
      ring(56,65+sip,6,inkK,2.5,-pi/2,pi/2)
    }else{
      const aim=phase(2.4,2.85)*(1-phase(3.4,3.8))
      local(-54,62,-aim*.45,()=>{
        box(-14,-7,28,14,'#2b3242',3);frameBox(-14,-7,28,14,inkK,2.4)
        dot(-8,0,2.5,'#e8523a')
      })
    }
  })
}

// Beat 1 Couch-Gag Jump arcs: characters leap onto the orange couch from left & right!
const c1x=180+186*hop1,c1y=260-Math.sin(hop1*pi)*88+cushionSquash*.5
const c2x=780-192*hop2,c2y=260-Math.sin(hop2*pi)*84+cushionSquash*.5
const tvOn=time>=2.75
const beat2=time>=3.7
sitter(c1x,c1y,'#457ec4',0,1,time>1.55&&time<3.4,time>2.8&&time<3.7,'mug')
sitter(c2x,c2y,'#4da474',1,-1,beat2&&time<5.6,false,'remote')

// Beat 3 Couch Gag Bonus: Playful orange tabby cat hops onto right armrest (4.0s - 4.7s)!
const catIn=phase(3.95,4.65)
if(catIn>.02){
  const kx=810-76*catIn,ky=268-Math.sin(catIn*pi)*62
  local(kx,ky,0,()=>{
    // Curled tail wagging gently
    const wag=sin(time*5)*.18
    local(18,10,wag,()=>{path('M0 0Q22 -8 18 -26',inkK,5);path('M0 0Q22 -8 18 -26','#f4a83a',2.2)})
    box(-18,-10,36,26,'#f4a83a',12);c.strokeStyle=inkK;c.lineWidth=2.6;c.beginPath();c.roundRect(-18,-10,36,26,12);c.stroke()
    dot(-10,-16,13,'#f4a83a');ring(-10,-16,13,inkK,2.6)
    path('M-20 -24L-16 -36L-8 -26Z','#f4a83a');path('M-20 -24L-16 -36L-8 -26Z',inkK,2.4)
    path('M-4 -26L4 -36L2 -22Z','#f4a83a');path('M-4 -26L4 -36L2 -22Z',inkK,2.4)
    dot(-14,-17,2.2,inkK);dot(-6,-17,2.2,inkK)
  })
}

// Foreground Left-Corner Retro CRT Television turning on with colorful broadcast glow in Beat 2-3!
local(118,452,0,()=>{
  // Rabbit-ear antennas
  line(-16,-48,-46,-88,inkK,3);line(16,-48,44,-84,inkK,3)
  dot(-46,-88,4,inkK);dot(44,-84,4,inkK)
  // Chunky walnut CRT cabinet
  box(-82,-48,164,104,'#7a472d',14)
  c.strokeStyle=inkK;c.lineWidth=3.2;c.beginPath();c.roundRect(-82,-48,164,104,14);c.stroke()
  // Glass CRT screen (dark before 2.75s, SMPTE broadcast bars -> lively animated cartoon show in Beat 3!)
  const scrCol=tvOn?(time>4.2?'#36b8e8':'#38c9f0'):'#28303b'
  box(-68,-34,106,76,scrCol,12)
  if(tvOn&&time<=4.2){
    const bars=['#f6d448','#4be3d4','#4dc46a','#e556b8','#e84b3a','#3a68d4']
    const shift=Math.floor(time*2)%2
    bars.forEach((col,i)=>box(-64+i*16.2,-30,16.5,68,bars[(i+shift)%bars.length]))
    box(-64,-24,98,8,'rgba(255,255,255,.28)',4)
  }else if(time>4.2){
    // Mini Saturday-morning cartoon broadcast inside CRT screen!
    box(-64,12,98,26,'#52b868')
    dot(-44,-14,12,'#fbd24d')
    const rx=-56+((time-4.2)*44)%92,ry=-4+sin(time*7)*6
    path(`M${rx-10} ${ry}L${rx+12} ${ry-6}L${rx+12} ${ry+6}Z`,'#e84b3a')
    box(-64,-24,98,8,'rgba(255,255,255,.28)',4)
  }
  c.strokeStyle=inkK;c.lineWidth=2.8;c.beginPath();c.roundRect(-68,-34,106,76,12);c.stroke()
  // Rotary channel dials
  dot(56,-14,10,'#e8dec8');ring(56,-14,10,inkK,2.4);line(56,-14,62,-18,inkK,2.2)
  dot(56,14,10,'#e8dec8');ring(56,14,10,inkK,2.4)
})
// Subtle cyan glow cast from active TV across carpet in Beat 2-3
if(tvOn){
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.22+.06*sin(time*9)
  shade(190,450,140,'#4be3ff')
  c.restore()
}
// Comic CLICK! burst near remote when TV switches on (2.65s - 3.3s)
const clickP=phase(2.65,3.25)
if(clickP>.02&&clickP<.98){
  local(500,320,0,()=>{
    burst(0,0,7,10,12*clickP,'#e8523a',2.8,0)
    box(-34,-12,68,24,'#fbd24d',6);frameBox(-34,-12,68,24,inkK,2.4)
    text('CLICK!',0,5,12,inkK,'Helvetica Neue',900)
  })
}

// Bold black-outlined comic dialogue bubbles switching across Beat 2 & Beat 3
function speechBubble(bx,by,txt,tailDir,pop){
  if(pop<=.02)return
  local(bx,by,0,()=>{
    c.save();c.scale(pop,pop)
    const w=txt.length*21+44
    box(-w/2,-28,w,56,'#ffffff',20)
    c.strokeStyle=inkK;c.lineWidth=3.2;c.beginPath();c.roundRect(-w/2,-28,w,56,20);c.stroke()
    path(`M${tailDir*16} 26L${tailDir*34} 46L${tailDir*2} 26Z`,'#ffffff')
    line(tailDir*16,26,tailDir*34,46,inkK,3.2);line(tailDir*34,46,tailDir*2,26,inkK,3.2)
    text(txt,0,8,19,inkK,'PingFang SC',900)
    c.restore()
  })
}
if(time>=1.5&&!beat2){
  speechBubble(292,114,'@{t1}',1,phase(1.5,1.88))
}else if(beat2){
  speechBubble(678,114,'@{t2}',-1,phase(3.7,4.08))
}
```
