# Cutroom drawings · series-x-03

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### X21 · Breaking news

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Cable-news breaking broadcast package: deep navy field, wireframe globe, tri-color stinger, studio anchor & data cards
const clamp01=v=>Math.min(1,Math.max(0,v))
const ramp=(a,b)=>ease((time-a)/(b-a))
const win=(a,b,d,e)=>ramp(a,b)*(1-ramp(d,e))
function txt(s,x,y,sz,col,align='left',w=700,fam='"PingFang SC","Helvetica Neue",sans-serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}
function rbox(x,y,w,h,r,fill,stk,lw=1.5){
 c.save();c.beginPath();c.roundRect(x,y,w,h,r)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stk){c.strokeStyle=stk;c.lineWidth=lw;c.stroke()}
 c.restore()
}
// 1. Deep navy broadcast backdrop (#030e29 -> #051129) with technical grid & corner light rays
bg(grad('#051536','#030b20'))
for(let gx=0;gx<960;gx+=40)line(gx,0,gx,540,'rgba(54,181,254,.055)',1)
for(let gy=0;gy<540;gy+=40)line(0,gy,960,gy,'rgba(54,181,254,.045)',1)
c.save()
const rayA=.08+.04*sin(time*1.3)
const gRay1=c.createLinearGradient(0,0,420,380)
gRay1.addColorStop(0,'rgba(54,181,254,'+rayA+')');gRay1.addColorStop(1,'rgba(54,181,254,0)')
path('M0 0L460 0L240 420L0 260Z',gRay1)
const gRay2=c.createLinearGradient(960,0,520,360)
gRay2.addColorStop(0,'rgba(54,181,254,'+(rayA*.85)+')');gRay2.addColorStop(1,'rgba(54,181,254,0)')
path('M960 0L540 0L760 400L960 220Z',gRay2)
c.restore()

// Scene timing: Act 1 globe (0..1.75), Stinger wipe (1.5..2.15), Act 2 map+anchor (1.85..3.75), Act 3 studio+stats (3.65..6.0)
const act1=1-ramp(1.72,1.92),act2=win(1.78,1.96,3.62,3.82),act3=ramp(3.66,3.86)

// Helper: illustrated vector news anchor at glossy studio desk
function drawAnchor(cx,cy,sc){
 c.save();c.translate(cx,cy);c.scale(sc,sc)
 // Softly lit studio wall backdrop with faint skyline bars
 rbox(-168,-146,336,240,8,'rgba(9,25,62,.78)','rgba(54,181,254,.22)',1.2)
 for(let b=0;b<15;b++){
  const bh=28+rand(b*17)*78
  box(-156+b*21,54-bh,16,bh,'rgba(36,86,168,.26)')
  for(let wy=0;wy<3;wy++)if(rand(b*31+wy)>.45)box(-152+b*21,58-bh+wy*14,8,4,'rgba(255,192,47,.32)')
 }
 // Floating wireframe globe watermark behind anchor
 ring(-96,-72,42,'rgba(54,181,254,.22)',1.2)
 ring(-96,-72,26,'rgba(54,181,254,.18)',1,time*.7,time*.7+pi*1.3)
 // Geometric vector anchor figure (subtle breathing sway)
 const sway=2.2*sin(time*2.2)
 c.save();c.translate(sway,0)
 // Suit shoulders & torso
 path('M-64 70Q-58 6 -24 -4H24Q58 6 64 70Z','#0e2046')
 path('M-18 -4L0 42L18 -4Z','#e8f0fe')
 path('M-6 2L6 2L3 38L0 44L-3 38Z','#d6121c')
 path('M-24 -4L-8 38L-26 24Z','#183268')
 path('M24 -4L8 38L26 24Z','#183268')
 // Neck & geometric head silhouette
 box(-11,-26,22,26,'#d8b398',6)
 dot(0,-54,28,'#e6c3a8')
 path('M-29 -56Q-30 -88 0 -88Q30 -88 29 -56Q18 -72 -4 -70Q-20 -68 -29 -56Z','#131b2e')
 c.restore()
 // Glossy broadcast desk with cyan edge light strip
 path('M-164 68H164L144 102H-144Z','#0b1c40')
 box(-164,66,328,5,'#36b5fe')
 box(-156,74,312,6,'rgba(255,255,255,.16)',2)
 box(-46,74,92,20,'#d6121c',3)
 txt('@{t1}',0,84,11,'#ffffff','center',800)
 c.restore()
}

// ACT 1 (0.0s - 1.9s): Rotating wireframe globe & concentric pulsing radar arcs
if(act1>.01){
 c.save();c.globalAlpha=act1
 const gx=480,gy=238,gr=118*(.9+.12*ramp(0,1.4))
 shade(gx,gy,210,'#1e4fd644')
 // Concentric dashed radar rings
 ;[158,194,230].forEach((rr,i)=>{
  c.save();c.setLineDash(i%2?[10,8]:[4,8])
  ring(gx,gy,rr,'rgba(54,181,254,'+(.28-i*.06)+')',1.6,time*(i%2?-.4:.55),time*(i%2?-.4:.55)+pi*1.65)
  c.restore()
 })
 // Radar sweep cone
 local(gx,gy,time*1.9,()=>path('M0 0L178 -42A184 184 0 0 1 178 42Z','rgba(54,181,254,.14)'))
 // Wireframe globe body & rotating meridians
 dot(gx,gy,gr,'rgba(12,33,81,.78)')
 ring(gx,gy,gr,'#36b5fe',2.2)
 for(let m=-3;m<=3;m++){
  const ang=m*.42+((time*.55)%(.42))
  const rx=Math.max(4,Math.abs(sin(ang))*gr)
  c.save();c.beginPath();c.ellipse(gx,gy,rx,gr,0,0,pi*2)
  c.strokeStyle='rgba(54,181,254,.44)';c.lineWidth=1.3;c.stroke();c.restore()
 }
 for(let lat=-2;lat<=2;lat++){
  const ly=gy+lat*36,lw=Math.sqrt(Math.max(0,gr*gr-(lat*36)*(lat*36)))
  line(gx-lw,ly,gx+lw,ly,'rgba(54,181,254,.36)',1.2)
 }
 // Pulsing hub pin on globe
 const px=gx+48,py=gy-24,pr=6+16*((time*1.6)%1)
 ring(px,py,pr,'rgba(214,18,28,'+(1-((time*1.6)%1))+')',2.2)
 dot(px,py,5,'#d6121c');dot(px,py,2,'#ffffff')
 // Headline kicker cleanly above lower-third bar
 rbox(316,356,328,32,4,'#d6121c')
 txt('@{t2}',480,372,16,'#ffffff','center',800)
 c.restore()
}

// ACT 2 (1.8s - 3.8s): Studio Anchor + Zooming Geo-Map Push-In with Radar Pin
if(act2>.01){
 c.save();c.globalAlpha=act2
 drawAnchor(252,256,1.02)
 // Right floating map panel (#0c2151 with #36b5fe top border)
 const mx=454,my=92,mw=462,mh=292
 rbox(mx,my,mw,mh,6,'#0c2151','rgba(54,181,254,.32)',1.2)
 box(mx,my,mw,4,'#36b5fe')
 txt('@{t3}  ·  @{t4}',mx+18,my+24,13,'#36b5fe','left',800)
 txt('ZOOM  '+(1+2.8*ramp(1.9,3.4)).toFixed(1)+'×',mx+mw-18,my+24,12,'#ffc02f','right',700,'Menlo')
 // Clipped zooming map viewport
 c.save();c.beginPath();c.roundRect(mx+14,my+42,mw-28,mh-56,4);c.clip()
 box(mx+14,my+42,mw-28,mh-56,'#071738')
 const mz=1+.95*ramp(1.95,3.45)
 c.save();c.translate(mx+232,my+172);c.scale(mz,mz)
 // Technical map graticule
 for(let i=-5;i<=5;i++){
  line(i*44,-140,i*44,140,'rgba(54,181,254,.1)',.8)
  line(-220,i*32,220,i*32,'rgba(54,181,254,.1)',.8)
 }
 // Stylized East-Asia / coastal landmass contour
 path('M-190 -96L-72 -104L24 -76L78 -26L46 18L68 58L18 96L-64 78L-136 92L-196 34Z','#12306b')
 path('M-190 -96L-72 -104L24 -76L78 -26L46 18L68 58L18 96L-64 78L-136 92L-196 34Z','#36b5fe',1.6)
 path('M112 -44L142 -60L158 -24L134 26L104 42L96 8Z','#12306b')
 path('M112 -44L142 -60L158 -24L134 26L104 42L96 8Z','#36b5fe',1.4)
 // Network link beams converging to target city
 const targetX=36,targetY=12
 ;[[-108,-38],[-64,46],[124,-14],[-18,-68]].forEach(([sx,sy],i)=>{
  c.save();c.setLineDash([4,4])
  line(sx,sy,targetX,targetY,'rgba(255,192,47,.65)',1.2)
  c.restore();dot(sx,sy,3.5,'#ffc02f')
 })
 // Pulsing red geolocation pin & expanding radar rings
 for(let r=0;r<3;r++){
  const rp=((time*1.3+r*.33)%1)
  ring(targetX,targetY,6+rp*44,'rgba(214,18,28,'+(1-rp)+')',2)
 }
 dot(targetX,targetY,6,'#d6121c');dot(targetX,targetY,2.5,'#ffffff')
 c.restore()
 // City telemetry badge over map
 rbox(mx+26,my+222,224,42,4,'rgba(4,16,42,.9)','rgba(214,18,28,.8)',1.2)
 txt('@{t5}  ·  @{t6}',mx+38,my+236,13,'#ffffff','left',800)
 txt('31.23°N  121.47°E  ·  @{t7} 4.2ms',mx+38,my+254,10,'#ffc02f','left',700,'Menlo')
 c.restore()
 c.restore()
}

// ACT 3 (3.65s - 6.0s): Hero Studio Anchor + Dual Stat & Benchmark Cards
if(act3>.01){
 c.save();c.globalAlpha=act3
 const cardIn=ramp(3.7,4.35),barP=ramp(3.9,5.55),strikeP=ramp(4.15,4.7)
 drawAnchor(232,256,1.0)
 // Top stat card: Oversized numeral + struck-through comparison + red % delta pill
 const sx=434,sy=90,sw=484,sh=136
 rbox(sx,sy+(1-cardIn)*18,sw,sh,6,'#0c2151','rgba(54,181,254,.3)',1.2)
 box(sx,sy+(1-cardIn)*18,sw,4,'#36b5fe')
 txt('@{t8}  ·  @{t9}',sx+20,sy+26+(1-cardIn)*18,13,'#36b5fe','left',800)
 const val=(1.2+3.6*ramp(3.75,4.9)).toFixed(1)
 txt(val+'×',sx+22,sy+82+(1-cardIn)*18,58,'#ffffff','left',800,'Helvetica Neue')
 // Struck-through old value + red percentage badge
 txt('@{t10} 1.2×',sx+202,sy+72+(1-cardIn)*18,20,'#6e7f9e','left',700)
 if(strikeP>0)line(sx+200,sy+72+(1-cardIn)*18,sx+200+112*strikeP,sy+72+(1-cardIn)*18,'#d6121c',3)
 rbox(sx+330,sy+54+(1-cardIn)*18,124,34,4,'#d6121c')
 txt('+300% @{t11}',sx+392,sy+71+(1-cardIn)*18,16,'#ffffff','center',800)
 txt('@{t12} 48 @{t13}',sx+20,sy+116+(1-cardIn)*18,12,'#94a3b8','left',500)

 // Bottom benchmark card: 3 horizontal rounded bars filling dynamically through 5.6s
 const by=242,bh=144
 rbox(sx,by+(1-cardIn)*22,sw,bh,6,'#112e72','rgba(54,181,254,.3)',1.2)
 box(sx,by+(1-cardIn)*22,sw,4,'#ffc02f')
 txt('@{t14}  ·  @{t15}',sx+20,by+24+(1-cardIn)*22,13,'#ffc02f','left',800)
 const rows=[
  {nm:'@{t16}',pct:94,col:'#36b5fe'},
  {nm:'@{t17}',pct:81,col:'#ffc02f'},
  {nm:'@{t18}',pct:68,col:'#60a5fa'}
 ]
 rows.forEach((rw,i)=>{
  const ry=by+52+i*31+(1-cardIn)*22
  const fillW=266*(rw.pct/100)*clamp01(barP*1.25-i*.12)
  const liveOsc=sin(time*4+i*1.7)*3*ramp(4.5,5.0)
  txt(rw.nm,sx+20,ry+7,13,'#e2e8f0','left',700)
  rbox(sx+136,ry,266,14,7,'#061433')
  rbox(sx+136,ry,Math.max(12,fillW+liveOsc),14,7,rw.col)
  txt(Math.round(rw.pct*clamp01(barP*1.25-i*.12))+'%',sx+464,ry+7,14,'#ffffff','right',800,'Menlo')
 })
 c.restore()
}

// Diagonal tri-color ribbon stinger sweeping across full frame at t=1.45..2.22s
const stP=ramp(1.45,2.22)
if(stP>0 && stP<1){
 c.save()
 const sx=-340+1640*stP
 path('M'+(sx-140)+' 0H'+(sx-116)+'L'+(sx-296)+' 540H'+(sx-320)+'Z','#ffffff')
 path('M'+(sx-116)+' 0H'+(sx+220)+'L'+(sx+40)+' 540H'+(sx-296)+'Z','#d6121c')
 path('M'+(sx+220)+' 0H'+(sx+246)+'L'+(sx+66)+' 540H'+(sx+40)+'Z','#ffc02f')
 c.save();c.globalAlpha=sin(stP*pi)
 txt('@{t19}',sx-36,246,44,'#ffffff','center',800)
 txt('BREAKING  DISPATCH',sx-46,294,16,'#ffc02f','center',800,'Menlo')
 c.restore()
 c.restore()
}

// Persistent Broadcast HUD Chrome (locked across every single frame!)
// Top-left red channel bug + pulsing LIVE dot
rbox(36,24,78,32,4,'#d6121c')
txt('CN24',75,40,16,'#ffffff','center',800,'Helvetica Neue')
rbox(120,24,84,32,4,'rgba(12,33,81,.9)','rgba(54,181,254,.45)',1)
const livePulse=.45+.55*sin(time*8)
dot(138,40,4.5,'rgba(214,18,28,'+livePulse+')')
txt('LIVE',170,40,14,'#ffffff','center',800,'Helvetica Neue')
// Top-right ticking broadcast clock
rbox(734,24,190,32,4,'rgba(12,33,81,.9)','rgba(54,181,254,.4)',1)
txt('12.20  20:04:'+String(12+Math.floor(time)).padStart(2,'0'),829,40,14,'#ffffff','center',700,'Menlo')

// Persistent Lower-Third Breaking Bar (red tab + white headline plate + gold underline)
const ltY=406
box(36,ltY,108,48,'#d6121c')
txt('@{t20}',90,ltY+24,22,'#ffffff','center',800)
box(144,ltY,780,48,'#ffffff')
const headCopy=time<1.85?'@{t21}  @{t22}':time<3.7?'@{t23} 4.2 @{t24}':'@{t25} 4.8 @{t26}  @{t27}'
txt(headCopy,164,ltY+24,22,'#0b1733','left',800)
box(36,ltY+48,888,5,'#ffc02f')

// Persistent Bottom Scrolling Red Ticker Strip
box(0,474,960,40,'#081633')
box(0,474,116,40,'#d6121c')
txt('@{t28}',58,494,15,'#ffffff','center',800)
box(0,474,960,2,'#ffc02f')
c.save();c.beginPath();c.rect(116,474,844,40);c.clip()
const tick='@{t29} 48 @{t30}  •  @{t31} 74%  •  @{t32}  •  @{t29} 48 @{t30}'
txt(tick,950-time*148,494,16,'#f1f5f9','left',700)
c.restore()
box(0,514,960,26,'#03091a')
txt('@{t33}  ·  @{t34}',480,527,11,'rgba(148,163,184,.68)','center',600)
```

### X22 · Detective board

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Detective corkboard investigation: lamp-lit cork, mugshot '?' card, red yarn web, camera pan/pull-back & flash-cut reveal
const ramp=(a,b)=>ease((time-a)/(b-a))
function txt(s,x,y,sz,col,align='center',w=700,fam='"PingFang SC","Helvetica Neue",sans-serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}
function rbox(x,y,w,h,r,fill,stk,lw=1.5){
 c.save();c.beginPath();c.roundRect(x,y,w,h,r)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stk){c.strokeStyle=stk;c.lineWidth=lw;c.stroke()}
 c.restore()
}

// Virtual camera choreography:
// Beat 1 (0..2.1s): Close-up panning from top-left Evidence #01 across center mugshot toward #02
// Beat 2 (2.1..4.0s): Pull back to wide conspiracy board (scale 1.0) showing full red yarn web
// Beat 3 (4.15..6.0s): Slight push-in on revealed Identified Result Card after flash whiteout!
const pullBack=ramp(1.9,3.55),postPush=ramp(4.25,5.75)
const camScale=1.34-.34*pullBack+.12*postPush
const camX=395+85*pullBack+sin(time*.7)*4*(1-pullBack)
const camY=225+45*pullBack-6*postPush

c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-camX,-camY)

// Warm textured cork bulletin board surface (#89552F / #694929 / #917350)
bg('#7c4f2e')
for(let i=0;i<1500;i++){
 const cx=rand(i*13)*1160-100,cy=rand(i*29+7)*740-100
 const r=.8+rand(i*5)*2.1
 dot(cx,cy,r,i%3===0?'rgba(42,22,10,.26)':i%3===1?'rgba(218,176,126,.2)':'rgba(105,73,41,.28)')
}
// Dark walnut outer bulletin frame
frameBox(14,14,932,512,'#311c0f',18)
frameBox(24,24,912,492,'rgba(240,230,206,.16)',1.4)

// Scattered handwritten tilted sticky notes around edges (mustard yellow & dusty pink)
function sticky(x,y,ang,col,l1,l2,showP){
 if(showP<=.01)return
 local(x,y,ang,()=>{
  c.save();c.globalAlpha=showP
  c.shadowColor='rgba(16,8,4,.36)';c.shadowBlur=10;c.shadowOffsetY=5
  rbox(-64,-38,128,76,2,col)
  c.shadowColor='transparent'
  dot(0,-30,4.5,'#c8271d');dot(-1.5,-31.5,1.5,'#ffffff')
  txt(l1,0,-6,12,'#261c12','center',700,'"Kaiti SC","PingFang SC",serif')
  txt(l2,0,15,11,'#4a3726','center',600,'"Kaiti SC","PingFang SC",serif')
  c.restore()
 })
}
sticky(128,434,-.08,'#c9b458','21:14 @{t1}','@{t2}…',ramp(.8,1.5))
sticky(842,438,.09,'#c296a2','@{t3}','@{t4} #03 @{t5} #04',ramp(1.6,2.3))
sticky(838,94,-.06,'#c9b458','@{t6}','@{t7}',ramp(2.1,2.8))

// Lined cream index card helper (#F0E6CE)
function evidenceCard(x,y,ang,num,head,foot,showP,drawInner){
 if(showP<=.01)return
 local(x,y,ang,()=>{
  c.save();c.globalAlpha=showP
  c.shadowColor='rgba(15,8,4,.44)';c.shadowBlur=16;c.shadowOffsetY=7
  rbox(-108,-68,216,136,3,'#f0e6ce')
  c.shadowColor='transparent'
  // Faint ruled index lines
  line(-98,-32,98,-32,'rgba(200,39,29,.28)',1.2)
  for(let ly=-12;ly<=46;ly+=18)line(-98,ly,98,ly,'rgba(90,115,148,.18)',.9)
  // Top-right numbered evidence tag
  rbox(64,-58,34,18,2,'#1e1915')
  txt(num,81,-49,10,'#f0e6ce','center',800,'Menlo')
  // Typewriter headline reveal
  const chars=Math.max(1,Math.floor(head.length*Math.min(1,showP*1.35)))
  txt(head.slice(0,chars),-96,-48,14,'#1a1714','left',800)
  // Custom data visual inside card
  drawInner()
  // Tiny citation line at bottom
  txt(foot,-96,56,9,'#756b5d','left',600,'Menlo')
  c.restore()
 })
}

// 4 Evidence index cards positioned around the central suspect card
const pC1=ramp(.15,.95),pC2=ramp(.85,1.65),pC3=ramp(1.85,2.65),pC4=ramp(2.4,3.15)
// #01 Top-left: Sweeping dial needle + live percentage count-up
evidenceCard(188,154,-.06,'#01','@{t8}','LOG · 21:14:08 UTC',pC1,()=>{
 const pct=Math.round(74*ramp(.45,1.5))
 ring(-44,12,28,'#2c2620',2.2)
 const ang=-pi*.85+pi*1.35*ramp(.45,1.5)
 line(-44,12,-44+cos(ang)*22,12+sin(ang)*22,'#c8271d',2.8)
 dot(-44,12,3.5,'#1a1714')
 txt(pct+'%',44,4,30,'#c8271d','center',800,'Helvetica Neue')
 txt('@{t9}',44,28,11,'#4a4138','center',700)
})
// #02 Top-right: Struck-through old value 38 -> replaced with 12 in red
evidenceCard(744,186,.05,'#02','@{t10}','TRACE · CLUSTER B',pC2,()=>{
 txt('38ms',-44,12,26,'#7c7265','center',800,'Helvetica Neue')
 const st=ramp(1.25,1.85)
 if(st>0)line(-78,22,-78+68*st,2,'#c8271d',3.5)
 txt('→',4,12,20,'#1a1714','center',800)
 const nw=ramp(1.6,2.1)
 c.save();c.globalAlpha=nw
 txt('12ms',56,12,28,'#c8271d','center',800,'Helvetica Neue')
 c.restore()
})
// #03 Bottom-left: Growing bar chart with hand-drawn red circle on peak bar
evidenceCard(212,366,.04,'#03','@{t11}','AUDIT · 00:00–04:00',pC3,()=>{
 const bars=[16,24,48,20,14],grow=ramp(2.15,3.05)
 bars.forEach((bh,i)=>{
  const bx=-74+i*32,h=bh*grow
  box(bx,38-h,18,h,i===2?'#c8271d':'#4b433b',2)
 })
 // Hand-drawn red marker ring circling winning peak bar
 stroke('M-16 -18Q12 -24 14 14Q12 46 -14 42Q-26 22 -16 -18',ramp(2.75,3.45),'#c8271d',2.5,false)
})
// #04 Bottom-right: Cross-check verification ticks
evidenceCard(736,360,-.05,'#04','@{t12}','HASH · VERIFIED',pC4,()=>{
 const items=['@{t13}','@{t14}','@{t15}']
 items.forEach((it,i)=>{
  const f=ramp(2.6+i*.22,3.0+i*.22)
  c.save();c.globalAlpha=f
  dot(-82,-14+i*22,4.5,'#c8271d')
  txt(it,-68,-14+i*22,12,'#1e1915','left',700)
  c.restore()
 })
})

// Taut red yarn strings anchored cleanly behind central card (spoke web + outer perimeter without crossing revealed face!)
const pins=[
 {x:188,y:94,d:.2},{x:744,y:126,d:.9},{x:212,y:306,d:1.9},{x:736,y:300,d:2.45},{x:480,y:132,d:0}
]
c.save();c.shadowColor='rgba(10,4,2,.5)';c.shadowBlur=6;c.shadowOffsetY=4
stroke('M188 94L480 132',ramp(.85,1.65),'#c8271d',3.2,false)
stroke('M744 126L480 132',ramp(1.45,2.2),'#c8271d',3.2,false)
stroke('M212 306L480 132',ramp(2.3,3.05),'#c8271d',3.2,false)
stroke('M736 300L480 132',ramp(2.75,3.45),'#c8271d',3.2,false)
stroke('M188 94L212 306M736 300L744 126',ramp(3.0,3.85),'#e03528',2.4,false)
c.restore()

// Central Card: Mugshot '?' Placeholder (t < 4.16s) -> Flash-cut swaps to IDENTIFIED White Result Card (t >= 4.16s)!
const revealed=time>=4.16
local(480,262,0,()=>{
 c.save()
 c.shadowColor='rgba(12,6,2,.55)';c.shadowBlur=26;c.shadowOffsetY=10
 if(!revealed){
  // Tall grey mugshot placeholder card
  rbox(-94,-138,188,276,4,'#c9c4b8','#8a8275',1.5)
  c.shadowColor='transparent'
  for(let ry=-116;ry<=76;ry+=24){
   line(-84,ry,84,ry,'rgba(30,25,20,.14)',1)
   txt(String(190-Math.round((ry+116)/2.4)),-74,ry-6,8,'rgba(30,25,20,.38)','left',600,'Menlo')
  }
  path('M-64 88Q-58 26 -18 18H18Q58 26 64 88Z','#181615')
  dot(0,-34,38,'#181615')
  txt('?',0,-30,52,'#f0e6ce','center',800,'Georgia')
  box(-94,88,188,50,'#141210')
  txt('@{t16} @{t17} @{t18} @{t19} @{t20}',0,108,17,'#f0e6ce','center',800)
  txt('SUBJECT  UNKNOWN',0,127,9,'#9a9082','center',700,'Menlo')
 }else{
  // Clean white IDENTIFIED result card
  rbox(-112,-144,224,288,4,'#faf7f0','#d6cfc0',1.5)
  c.shadowColor='transparent'
  txt('@{t21} @{t22} @{t23} @{t24} @{t25} @{t26} @{t27}',0,-94,12,'#c8271d','center',800)
  line(-72,-76,72,-76,'rgba(200,39,29,.35)',1.2)
  txt('@{t28}',0,-30,30,'#141210','center',800)
  txt('NTP @{t29} +26ms',0,8,15,'#4a4138','center',700)
  txt('@{t30}',0,34,13,'#6b6154','center',600)
  box(-112,86,224,58,'#141210')
  txt('CASE #04 · @{t31}',0,108,16,'#faf7f0','center',800)
  txt('VERIFIED  &  CLOSED',0,129,10,'#d4a65a','center',700,'Menlo')
  const stampP=ramp(4.35,4.8)
  if(stampP>0){
   local(52,52,-.24,()=>{
    const sc=1.45-.45*stampP
    c.save();c.globalAlpha=stampP;c.scale(sc,sc)
    rbox(-48,-19,96,38,4,'rgba(200,39,29,.08)','#c8271d',3)
    rbox(-44,-15,88,30,2,null,'rgba(200,39,29,.55)',1)
    txt('@{t21} @{t32} @{t33}',0,1,16,'#c8271d','center',800)
    c.restore()
   })
  }
 }
 c.restore()
})

// Round 3D-shaded red pushpins anchored atop every knot
pins.forEach((pn,i)=>{
 const pf=i===4?1:ramp(pn.d,pn.d+.4)
 if(pf<=.01)return
 c.save();c.globalAlpha=pf
 dot(pn.x+2.5,pn.y+3,7.5,'rgba(12,6,2,.42)')
 dot(pn.x,pn.y,7,'#c8271d')
 dot(pn.x-2,pn.y-2,2.4,'#ff8a80')
 c.restore()
})

c.restore()

// Heavy warm desk-lamp radial vignette (#17100A at frame edges)
const lampX=480+14*sin(time*.9),lampY=246
const vig=c.createRadialGradient(lampX,lampY,120,480,270,560)
vig.addColorStop(0,'rgba(255,228,176,.08)')
vig.addColorStop(.52,'rgba(23,16,10,.14)')
vig.addColorStop(1,'rgba(16,10,6,.82)')
box(0,0,960,540,vig)

// Bottom closing caption typing in after flash-cut reveal (t=4.7..5.7s)
if(time>4.65){
 const full='@{t34}'
 const n=Math.min(full.length,Math.floor((time-4.65)*24))
 rbox(220,484,520,34,6,'rgba(16,10,6,.76)')
 txt(full.slice(0,n),480,501,15,'#f0e6ce','center',600)
}

// One-and-only signature camera-flash whiteout at t=4.05..4.34s
const flashA=time>4.04 && time<4.38 ? Math.sin(clamp((time-4.04)/.34)*pi) : 0
if(flashA>0)box(0,0,960,540,'rgba(255,252,244,'+(flashA*.96)+')')
```

### X23 · Picture storybook

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Physical picture storybook on dark wood desk: maroon-gold cover lift, circular locket illustrations, waving terracotta mascot & real 2.5D page curl
const ramp=(a,b)=>ease((time-a)/(b-a))
function txt(s,x,y,sz,col,align='left',w=600,fam='"Songti SC",Georgia,serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}
function rbox(x,y,w,h,r,fill,stk,lw=1.5){
 c.save();c.beginPath();c.roundRect(x,y,w,h,r)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stk){c.strokeStyle=stk;c.lineWidth=lw;c.stroke()}
 c.restore()
}

// 1. Dark warm wood-grain desk surface (#40291a -> #4a3320)
bg(grad('#4a3320','#332013'))
for(let wy=0;wy<540;wy+=14){
 const a=.06+.05*sin(wy*.11)
 path('M0 '+wy+'Q240 '+(wy+4*sin(wy))+' 480 '+wy+'T960 '+(wy+3*cos(wy)),'rgba(24,12,6,'+a+')',2.2)
}
// Warm overhead reading-lamp pool on desk
shade(480,250,480,'#f6d9a822')

// Recurring plush round terracotta chibi mascot (#af6648, dot eyes, waving arm, belly badge, star overhead)
function drawMascot(x,y,sc){
 c.save();c.translate(x,y);c.scale(sc,sc)
 const bob=3*sin(time*3.2),waveA=-.55+.36*sin(time*6.2)
 // Contact shadow
 c.save();c.beginPath();c.ellipse(0,30,22,6,0,0,pi*2);c.fillStyle='rgba(40,26,16,.2)';c.fill();c.restore()
 c.translate(0,bob)
 // Little feet
 dot(-10,24,7,'#8c4c33');dot(10,24,7,'#8c4c33')
 // Left resting arm
 local(-22,2,.35,()=>rbox(-6,-4,12,20,6,'#af6648'))
 // Right perpetually raised waving arm!
 local(22,-4,waveA,()=>rbox(-6,-22,12,24,6,'#af6648'))
 // Plush round body
 dot(0,0,26,'#af6648')
 dot(-7,-8,14,'rgba(255,214,186,.18)')
 // Dot eyes & rosy cheeks
 dot(-8,-6,2.8,'#291c16');dot(8,-6,2.8,'#291c16')
 dot(-14,0,4,'rgba(235,120,104,.48)');dot(14,0,4,'rgba(235,120,104,.48)')
 path('M-4 0Q0 4 4 0','#291c16',1.8)
 // Belly badge pill
 rbox(-10,9,20,10,5,'#f4ead4','#8c4c33',1.1)
 // Pulsing sparkle star overhead
 const sp=.75+.35*sin(time*5.2)
 local(0,-42,0,()=>{
  c.scale(sp,sp)
  path('M0 -9L2.5 -2.5L9 0L2.5 2.5L0 9L-2.5 2.5L-9 0L-2.5 -2.5Z','#f6c754')
 })
 c.restore()
}

// Circular locket illustration window with top leaf sprigs
function drawLocket(cx,cy,r,chapter){
 // Circular clipped pastel scene
 c.save()
 c.beginPath();c.arc(cx,cy,r,0,pi*2);c.clip()
 if(chapter===1){
  // Chapter 1: Dawn golden sky (#feeeb6) over rolling sage hills (#9bc278)
  const sk=c.createLinearGradient(cx,cy-r,cx,cy+r)
  sk.addColorStop(0,'#f6d59c');sk.addColorStop(.55,'#feeeb6');sk.addColorStop(1,'#e2edc5')
  dot(cx,cy,r,sk)
  // Soft rising sun
  shade(cx+38,cy-36,68,'#fff8d6cc');dot(cx+38,cy-36,24,'#fff5c4')
  // Drifting pastel clouds
  const clX=cx-44+18*sin(time*.7)
  dot(clX-14,cy-48,14,'rgba(255,252,245,.88)');dot(clX,cy-54,18,'rgba(255,252,245,.92)');dot(clX+16,cy-48,13,'rgba(255,252,245,.88)')
  // Layered soft green hills
  path('M'+(cx-r)+' '+(cy+32)+'Q'+(cx-30)+' '+(cy-6)+' '+(cx+r)+' '+(cy+36)+'V'+(cy+r)+'H'+(cx-r)+'Z','#9bc278')
  path('M'+(cx-r)+' '+(cy+56)+'Q'+(cx+26)+' '+(cy+16)+' '+(cx+r)+' '+(cy+44)+'V'+(cy+r)+'H'+(cx-r)+'Z','#79a35b')
  // Cozy cottage silhouette on hill
  house(cx+52,cy+34,.36,'#faf3e2','#bc6040','#f5c451')
  drawMascot(cx-20,cy+44,.95)
 }else{
  // Chapter 2: Sky-blue to warm-dusk breezy meadow with birds, cottage & floating hearts
  const sk=c.createLinearGradient(cx,cy-r,cx,cy+r)
  sk.addColorStop(0,'#a9d9f0');sk.addColorStop(.6,'#dceef5');sk.addColorStop(1,'#f8dfad')
  dot(cx,cy,r,sk)
  // Flowing breeze streaks
  for(let b=0;b<3;b++){
   const bx=cx-80+((time*52+b*64)%180),by=cy-58+b*24
   path('M'+bx+' '+by+'Q'+(bx+24)+' '+(by-7)+' '+(bx+48)+' '+by,'rgba(255,255,255,.78)',2.2)
  }
  // White clouds & gliding birds
  const c2=cx+26+14*sin(time*.8)
  dot(c2-16,cy-52,14,'#ffffff');dot(c2,cy-58,18,'#ffffff');dot(c2+18,cy-52,14,'#ffffff')
  bird(cx-46+22*sin(time*.9),cy-30,.46,'#5b4c42')
  bird(cx-12+18*sin(time*.8+1),cy-44,.36,'#5b4c42')
  // Rolling meadow hills & white picket fence
  path('M'+(cx-r)+' '+(cy+40)+'Q'+(cx+10)+' '+(cy+6)+' '+(cx+r)+' '+(cy+42)+'V'+(cy+r)+'H'+(cx-r)+'Z','#8cb875')
  for(let fx=-96;fx<=96;fx+=16){
   box(cx+fx,cy+38,5,26,'#faf4e6',2)
  }
  box(cx-102,cy+46,204,4,'#faf4e6');box(cx-102,cy+56,204,4,'#faf4e6')
  // Mascot waving joyfully + floating warm coral heart
  drawMascot(cx-8,cy+46,.98)
  const hy=cy-4-16*((time*.7)%1),ha=1-((time*.7)%1)
  local(cx+44,hy,0,()=>{
   c.save();c.globalAlpha=ha*.85
   path('M0 5C-8 -2 -12 -10 -5 -12C-1 -13 0 -8 0 -8C0 -8 1 -13 5 -12C12 -10 8 -2 0 5Z','#d9764f')
   c.restore()
  })
 }
 c.restore()
 // Thin warm brown locket ring + twin leaf sprigs pinching top like a brooch
 ring(cx,cy,r,'#78563c',2.2)
 ring(cx,cy,r+5,'rgba(120,86,60,.28)',1)
 local(cx,cy-r,0,()=>{
  path('M0 0Q-14 -14 -28 -6Q-14 4 0 0Z','#79a35b')
  path('M0 0Q14 -14 28 -6Q14 4 0 0Z','#79a35b')
  dot(0,-1,3.5,'#bc6040')
 })
}

// Draw full book spread contents for a given chapter (1 or 2)
function drawSpread(chapter,revealStart){
 // Left page circular locket + brushed chapter caption + page number
 drawLocket(286,238,118,chapter)
 txt(chapter===1?'@{t1} · @{t2}':'@{t3} · @{t4}',286,386,18,'#6a4a35','center',700,'"Kaiti SC","Songti SC",serif')
 txt(chapter===1?'— 04 —':'— 06 —',286,448,12,'#8d7761','center',600,'Georgia')

 // Right page: serif heading + diamond ornament divider + progressive copy + terracotta data callout
 const rx=524,pHead=ramp(revealStart,revealStart+.7),pBody=ramp(revealStart+.35,revealStart+1.3),pData=ramp(revealStart+.85,revealStart+1.85)
 c.save();c.globalAlpha=pHead
 txt(chapter===1?'@{t5}':'@{t6}',rx,118,28,'#241c17','left',800)
 // Thin rule with centered diamond mark
 line(rx,146,824,146,'#b39c82',1.2)
 path('M674 140L680 146L674 152L668 146Z','#bc6040')
 c.restore()

 if(chapter===1){
  const l1='@{t7}',l2='@{t8}'
  txt(l1.slice(0,Math.ceil(l1.length*pBody)),rx,186,16,'#4d4035','left',500)
  txt(l2.slice(0,Math.ceil(l2.length*clamp((pBody-.35)/.65))),rx,218,16,'#4d4035','left',500)
  // Old -> New rounded tag chip with strikethrough
  c.save();c.globalAlpha=pData
  txt('@{t9}',rx,272,15,'#5e4f42','left',600)
  rbox(rx,296,102,34,17,'#e7dcc7')
  txt('18 @{t10}',rx+51,313,16,'#8a7865','center',700)
  line(rx+20,313,rx+82,313,'#bc6040',2.4)
  txt('→',rx+122,313,20,'#bc6040','center',800)
  rbox(rx+144,296,112,34,17,'#bc6040')
  txt('@{t11} 6 @{t10}',rx+200,313,17,'#faf3e2','center',800)
  txt('@{t12}',rx,366,14,'#706050','left',500)
  c.restore()
 }else{
  const l1='@{t13}',l2='@{t14}'
  txt(l1.slice(0,Math.ceil(l1.length*pBody)),rx,184,16,'#4d4035','left',500)
  txt(l2.slice(0,Math.ceil(l2.length*clamp((pBody-.35)/.65))),rx,214,16,'#4d4035','left',500)
  // Terracotta key phrase + hand-drawn underline stroke
  c.save();c.globalAlpha=pData
  txt('@{t15}',rx,264,16,'#4d4035','left',600)
  txt('3.2 @{t16}',rx+106,262,28,'#bc6040','left',800,'Georgia')
  stroke('M626 280Q676 286 726 278',ramp(revealStart+1.0,revealStart+1.75),'#bc6040',3,false)
  // Flat horizontal comparison bars (taupe vs terracotta) + warm closing seal
  const barGrow=ramp(revealStart+.85,revealStart+2.15)
  txt('@{t17}',rx,314,12,'#7c6c5c','left',600)
  rbox(rx+66,306,208*barGrow,16,4,'#bda081')
  txt('48 @{t18}',rx+282,314,12,'#7c6c5c','left',700,'Menlo')
  txt('@{t19}',rx,346,12,'#bc6040','left',700)
  rbox(rx+66,338,72*barGrow,16,4,'#bc6040')
  txt('15 @{t18}',rx+146,346,13,'#bc6040','left',800,'Menlo')
  const finP=ramp(4.55,5.35)
  if(finP>0){
   c.save();c.globalAlpha=finP
   rbox(rx,376,296,42,8,'rgba(188,96,64,.12)','rgba(188,96,64,.42)',1.2)
   txt('@{t20}  ·  @{t21}',rx+148,397,14,'#8c4c33','center',700)
   c.restore()
  }
  c.restore()
 }
 txt(chapter===1?'— 05 —':'— 07 —',676,448,12,'#8d7761','center',600,'Georgia')
}

// 2. Physical Hardcover Book Object (maroon leather binding #542119 + gold double rule)
const coverOpen=ramp(0,.78)
const turnP=ramp(1.82,3.02)
c.save()
c.shadowColor='rgba(12,6,2,.55)';c.shadowBlur=36;c.shadowOffsetY=14
rbox(76,44,808,452,10,'#542119')
c.restore()
// Gold double-rule edge peeking around leather cover
rbox(82,50,796,440,8,null,'rgba(178,150,94,.52)',1.4)
// Layered paper-block page edges left & right
rbox(92,58,776,424,5,'#e4d7be')
rbox(98,55,764,424,4,'#f4ead4')

// Render base spread underneath
if(turnP<.01){
 drawSpread(1,.55)
}else if(turnP>=.99){
 drawSpread(2,3.05)
}else{
 // Mid physical page-turn! Left half = Ch1 left, Right half = Ch2 right underneath!
 c.save();c.beginPath();c.rect(98,55,382,424);c.clip()
 drawSpread(1,.55)
 c.restore()
 c.save();c.beginPath();c.rect(480,55,382,424);c.clip()
 drawSpread(2,2.45)
 c.restore()
 // Cast shadow onto right page as leaf lifts
 const curlX=862-764*turnP
 const shGrad=c.createLinearGradient(curlX,0,curlX+90,0)
 shGrad.addColorStop(0,'rgba(44,28,16,'+(.36*sin(turnP*pi))+')');shGrad.addColorStop(1,'rgba(44,28,16,0)')
 box(Math.max(480,curlX),55,Math.min(382,90),424,shGrad)
 // Turning curved paper leaf
 const leafW=Math.abs(curlX-480),lx=Math.min(480,curlX)
 c.save();c.beginPath();c.rect(lx,55,leafW,424);c.clip()
 const leafGrad=c.createLinearGradient(lx,0,lx+leafW,0)
 if(curlX>480){
  leafGrad.addColorStop(0,'#e8dcc3');leafGrad.addColorStop(.72,'#faf3e2');leafGrad.addColorStop(1,'#dfd0b2')
 }else{
  leafGrad.addColorStop(0,'#dfd0b2');leafGrad.addColorStop(.28,'#faf3e2');leafGrad.addColorStop(1,'#e5d7bc')
 }
 box(lx,55,leafW,424,leafGrad)
 // Subtle horizontal squash of content on turning leaf
 c.translate(480,0);c.scale((curlX-480)/382,1);c.translate(-480,0)
 if(curlX>480)drawSpread(1,.55)
 else drawSpread(2,2.45)
 c.restore()
 line(curlX,55,curlX,479,'rgba(120,92,64,.35)',1.5)
}

// Center spine gutter shadow & tiny bottom triangular page-fold notch
const spG=c.createLinearGradient(452,0,508,0)
spG.addColorStop(0,'rgba(52,32,16,0)');spG.addColorStop(.48,'rgba(52,32,16,.24)');spG.addColorStop(.52,'rgba(52,32,16,.14)');spG.addColorStop(1,'rgba(52,32,16,0)')
box(452,55,56,424,spG)
line(480,55,480,479,'rgba(72,46,24,.3)',1.2)
path('M474 479L480 469L486 479Z','#4a3320')

// Opening leather cover lift flap (t=0.0..0.78s)
if(coverOpen<1){
 const cw=394*(1-coverOpen)
 c.save();c.shadowColor='rgba(12,6,2,.45)';c.shadowBlur=18
 rbox(480,44,cw,452,8,'#542119')
 c.restore()
 if(cw>48){
  rbox(492,58,cw-24,424,4,null,'#b2965e',1.5)
  c.save();c.translate(480+cw/2,250);c.scale(1-coverOpen,1)
  txt('@{t22} @{t23} @{t24} @{t25}',0,-10,32,'#e5c882','center',800)
  txt('STORYBOOK',0,28,12,'#b2965e','center',700,'Georgia')
  c.restore()
 }
}

// Gentle floating golden dust/light motes over desk & book
for(let m=0;m<24;m++){
 const mx=(rand(m*19)*960+time*(8+rand(m*7)*12))%960
 const my=(rand(m*23)*540-time*(6+rand(m*11)*8)+540)%540
 const ma=.18+.22*sin(time*2.4+m)
 dot(mx,my,1.4+rand(m*3)*1.8,'rgba(255,240,196,'+ma+')')
}
```

### X24 · RPG quest

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 16-bit console RPG cutscene: starry castle town -> dungeon quest meters -> radial-burst LEVEL UP & loot card + CRT scanlines
const ramp=(a,b)=>ease((time-a)/(b-a))
function ptxt(s,x,y,sz,col,align='left',w=800,fam='"PingFang SC","Menlo",monospace'){
 c.save();c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle'
 c.fillStyle='#080614';c.fillText(s,x+2.5,y+2.5)
 c.fillStyle=col;c.fillText(s,x,y);c.restore()
}
// Steel-bordered navy JRPG UI box with optional speaker name-plate tab
function rpgBox(x,y,w,h,tab){
 c.save()
 box(x-3,y-3,w+6,h+6,'#080614',10)
 box(x,y,w,h,'#243068',8)
 c.strokeStyle='#cfd8ef';c.lineWidth=3;c.beginPath();c.roundRect(x+2,y+2,w-4,h-4,6);c.stroke()
 c.strokeStyle='#6d82be';c.lineWidth=1.5;c.beginPath();c.roundRect(x+6,y+6,w-12,h-12,4);c.stroke()
 if(tab){
  box(x+18,y-18,128,26,'#18224e',6)
  c.strokeStyle='#cfd8ef';c.lineWidth=2.2;c.beginPath();c.roundRect(x+18,y-18,128,26,6);c.stroke()
  ptxt(tab,x+82,y-5,13,'#f7d972','center',800)
 }
 c.restore()
}
// Cross-shaped 16-bit sparkle '+'
function sparkle(x,y,s,col,a=1){
 c.save();c.globalAlpha=a
 box(x-s,y-s*.28,s*2,s*.56,col);box(x-s*.28,y-s,s*.56,s*2,col)
 c.restore()
}
// Crisp 16-bit pixel knight hero sprite (animated idle / triumph bounce)
function drawHero(cx,cy,px,triumph=false){
 const bob=triumph?-Math.abs(sin(time*7))*10:Math.floor(time*3)%2*-3
 const rows=[
  '...YYYY...',
  '..YYYYYY..',
  '..BBBBBB..',
  '.BSSWWSSB.',
  '.BSKSSKSB.',
  '..SSSSSS..',
  '.RRBBBBBB.',
  'RR.BYYB.RR',
  'R..BBBB..R',
  '...B..B...',
  '..DD..DD..'
 ]
 const pal={Y:'#f7d972',B:'#4674e8',S:'#f6cfa6',W:'#ffffff',K:'#131526',R:'#d63c48',D:'#382738'}
 rows.forEach((row,ry)=>{
  for(let rx=0;rx<row.length;rx++){
   const ch=row[rx]
   if(ch!=='.')box(cx+(rx-5)*px,cy+(ry-6)*px+bob,px,px,pal[ch])
  }
 })
 // Raised golden sword on triumph!
 if(triumph){
  const sy=cy-4*px+bob
  box(cx+5*px,sy-5*px,px,6*px,'#e2ecff')
  box(cx+4*px,sy,3*px,px,'#f7d972')
  box(cx+5*px,sy+px,px,2*px,'#8c4f2b')
 }
}

// Scene cuts: Act 1 Castle Night (0..1.92), Act 2 Dungeon Quest Log (1.92..3.72), Act 3 LEVEL UP Burst (3.72..6.0)
if(time<1.92){
 // ACT 1: Starry night pixel-art castle town diorama + JRPG dialogue box
 bg(grad('#0c0a22','#2b174d'))
 // Twinkling '+' pixel stars & crescent moon
 for(let i=0;i<26;i++){
  const sx=42+rand(i*17)*876,sy=24+rand(i*31)*195
  sparkle(sx,sy,3+rand(i*5)*4,i%3?'#fdf2d2':'#93c5fd',.45+.55*sin(time*4+i))
 }
 box(774,48,48,48,'#fdf2d2');box(790,42,38,38,'#130e30')
 // Pixel castle silhouette on distant hill with glowing amber windows
 box(0,276,960,110,'#171336')
 ;[[180,150,76],[256,120,96],[352,164,64],[416,96,128],[544,158,74],[618,136,84]].forEach(([bx,by,bw],idx)=>{
  box(bx,by,bw,280-by,'#141030')
  for(let cx=bx;cx<bx+bw;cx+=16)box(cx,by-10,10,10,'#141030')
  for(let wy=by+24;wy<246;wy+=26){
   for(let wx=bx+14;wx<bx+bw-18;wx+=22){
    if(rand(wx*7+wy)>.45)box(wx,wy,10,14,'#e6b85a')
   }
  }
 })
 // Stone road & pixel pine trees
 box(0,330,960,210,'#221c44')
 for(let tx=36;tx<920;tx+=84)box(tx,334,44,10,'#2f275c')
 ;[96,214,748,864].forEach(tx=>{
  box(tx-6,296,12,34,'#4d3128')
  box(tx-28,274,56,24,'#1c4f44');box(tx-20,254,40,22,'#266958');box(tx-10,238,20,18,'#32856d')
 })
 // Hero facing glowing crystal quest shrine
 drawHero(328,284,8,false)
 const bobC=6*sin(time*4)
 box(598,254+bobC,32,48,'#38bdf8');box(606,244+bobC,16,68,'#7dd3fc')
 sparkle(614,230+bobC,9,'#fdf2d2',.85)
 // Bottom steel-bordered JRPG dialogue box with typewriter narration
 rpgBox(68,380,824,132,'@{t1}')
 const msg='@{t2}'
 const cnt=Math.min(msg.length,Math.floor(time*30))
 ptxt(msg.slice(0,Math.min(26,cnt)),104,424,22,'#ffffff','left',700)
 if(cnt>26)ptxt(msg.slice(26,cnt),104,462,22,'#f7d972','left',700)
 if(Math.floor(time*4)%2)path('M856 480H874L865 494Z','#f7d972')
}else if(time<3.72){
 // ACT 2: Dungeon brick corridor with wall torches + Quest Log progress bars & Complete ribbons
 bg('#140f2c')
 // Pixel dungeon brick wall
 for(let by=0;by<540;by+=36){
  const off=(by/36)%2?28:0
  for(let bx=-28;bx<988;bx+=64)box(bx+off,by,60,32,'#1e1740')
 }
 // Flickering left & right wall torches
 ;[82,878].forEach((tx,i)=>{
  const fl=sin(time*18+i*3)*3
  shade(tx,196,130,'#e6b85a44')
  box(tx-7,212,14,42,'#6b4428');box(tx-12,206,24,10,'#9aa4be')
  box(tx-10,180+fl,20,26,'#f97316');box(tx-6,172-fl,12,22,'#fdf2d2')
 })
 // Center Quest Log Panel
 rpgBox(152,62,656,422,'@{t3}')
 ptxt('@{t4} · @{t5}',190,104,24,'#f7d972','left',800)
 ptxt('LV.12  @{t6}',772,104,15,'#93c5fd','right',700)
 const quests=[
  {nm:'01  @{t7}',xp:'+120 EXP',a:1.98,b:2.48},
  {nm:'02  @{t8}',xp:'+150 EXP',a:2.42,b:2.94},
  {nm:'03  @{t9}',xp:'+180 EXP',a:2.86,b:3.38}
 ]
 quests.forEach((q,i)=>{
  const ry=148+i*96,p=ramp(q.a,q.b)
  box(188,ry,584,78,'#18214a',6)
  ptxt(q.nm,206,ry+24,18,'#ffffff','left',700)
  ptxt(Math.round(p*100)+'%',752,ry+24,18,p>.98?'#4ade80':'#f7d972','right',800,'Menlo')
  // Bordered game meter bar (#BE674C orange-terracotta fill + white reference tick)
  box(206,ry+46,440,18,'#0e1430',3)
  c.strokeStyle='#94a3b8';c.lineWidth=1.5;c.strokeRect(206,ry+46,440,18)
  box(208,ry+48,Math.max(0,436*p),14,'#be674c',2)
  box(208,ry+48,Math.max(0,436*p),5,'#e0896b',1)
  // Reference benchmark tick mark at 65%
  line(206+286,ry+42,206+286,ry+68,'#ffffff',2)
  // Complete stamp ribbon & floating +EXP particle pop
  if(p>.92){
   const st=clamp((p-.92)/.08)
   local(712,ry+52,-.14,()=>{
    c.save();c.scale(1.2-.2*st,1.2-.2*st)
    box(-44,-13,88,26,'#d62828',4);c.strokeStyle='#f7d972';c.lineWidth=2;c.strokeRect(-44,-13,88,26)
    ptxt('@{t10}!',0,1,13,'#f7d972','center',800)
    c.restore()
   })
   const popT=clamp((time-q.b)/.65)
   if(popT<1){
    c.save();c.globalAlpha=1-popT
    ptxt(q.xp,640,ry+28-popT*32,14,'#4ade80','center',800,'Menlo')
    for(let k=0;k<6;k++)box(640+cos(k)*popT*36,ry+40+sin(k)*popT*24,6,6,k%2?'#4ade80':'#ffffff')
    c.restore()
   }
  }
 })
 // Bottom total EXP gauge
 const tot=ramp(2.0,3.55)
 ptxt('TOTAL EXP  '+Math.round(350+450*tot)+' / 800',190,452,14,'#f7d972','left',800,'Menlo')
 box(424,442,348,18,'#0d1229',4)
 box(426,444,344*(.44+.56*tot),14,'#4ade80',3)
}else{
 // ACT 3 (3.72s - 6.0s): Iconic Radial-Burst LEVEL UP! Screen + Stat Gains & Loot Card
 bg('#160d34')
 // Rotating radial sunburst rays
 local(480,270,time*.28,()=>{
  for(let i=0;i<24;i++){
   local(0,0,i*pi/12,()=>path('M0 0L680 -36L680 36Z',i%2?'rgba(82,42,148,.48)':'rgba(40,22,82,.36)'))
  }
 })
 shade(480,270,320,'#7c3aed33')
 // Drifting '+' pixel sparkles
 for(let i=0;i<28;i++){
  const sx=(rand(i*19)*960+time*18*(i%2?1:-1)+960)%960
  const sy=(rand(i*29)*540-time*22+540)%540
  sparkle(sx,sy,4+rand(i*7)*6,i%2?'#f7d972':'#ffffff',.55+.45*sin(time*6+i))
 }
 // Bouncing chunky pixel letters "LEVEL UP!"
 const letters=Array.from('LEVEL UP!')
 letters.forEach((ch,i)=>{
  const f=ramp(3.75+i*.045,4.1+i*.045)
  const bnc=sin(time*7+i*.6)*5*f
  c.save();c.globalAlpha=f
  ptxt(ch,256+i*56,74+(1-f)*-36+bnc,48,i>=6?'#4ade80':'#f7d972','center',800,'Menlo')
  c.restore()
 })
 ptxt('@{t11}  ·  LV.12  →  LV.13',480,122,17,'#e2e8f0','center',700)

 // Left: Hero on glowing golden spotlight pedestal
 const spotG=c.createLinearGradient(0,150,0,460)
 spotG.addColorStop(0,'rgba(247,217,114,0)');spotG.addColorStop(.5,'rgba(247,217,114,.18)');spotG.addColorStop(1,'rgba(247,217,114,.32)')
 path('M176 150H276L324 446H128Z',spotG)
 c.save();c.beginPath();c.ellipse(226,438,84,18,0,0,pi*2);c.fillStyle='#2b3778';c.fill()
 c.strokeStyle='#f7d972';c.lineWidth=3;c.stroke();c.restore()
 drawHero(226,332,12,true)
 sparkle(144,274,10,'#f7d972',.9);sparkle(308,248,8,'#ffffff',.85)

 // Right: Steel-bordered Stat-Up & Loot Acquired Panel
 rpgBox(378,162,522,306,'@{t12}')
 const stats=[
  {nm:'@{t13}',old:'45s',nw:'12s',tag:'▲ +275%',d:3.92},
  {nm:'@{t14}',old:'720P',nw:'4K HD',tag:'▲ MAX',d:4.24},
  {nm:'@{t15}',old:'¥800',nw:'¥90',tag:'▼ -88%',d:4.56}
 ]
 stats.forEach((st,i)=>{
  const f=ramp(st.d,st.d+.42),ry=198+i*58
  c.save();c.globalAlpha=f
  box(402,ry,474,46,'#172048',6)
  ptxt(st.nm,420,ry+23,17,'#cfd8ef','left',700)
  ptxt(st.old,572,ry+23,16,'#94a3b8','center',700,'Menlo')
  line(542,ry+23,602,ry+23,'#ef4444',3)
  ptxt('→',624,ry+23,16,'#f7d972','center',800)
  ptxt(st.nw,686,ry+23,20,'#4ade80','center',800,'Menlo')
  box(756,ry+10,104,26,'rgba(74,222,128,.16)',4)
  ptxt(st.tag,808,ry+23,13,'#4ade80','center',800,'Menlo')
  c.restore()
 })
 // Loot reward row at bottom of panel (glowing golden crown/badge + QUEST CLEAR ribbon)
 const lootF=ramp(4.25,4.78),clearF=ramp(4.88,5.45)
 c.save();c.globalAlpha=lootF
 box(402,380,474,66,'#1f2c64',8)
 c.strokeStyle='#f7d972';c.lineWidth=2;c.beginPath();c.roundRect(402,380,474,66,8);c.stroke()
 shade(442,413,34,'#f7d97266')
 box(426,412,32,14,'#f7d972');box(426,402,8,10,'#f7d972');box(438,398,8,14,'#f7d972');box(450,402,8,10,'#f7d972')
 dot(442,418,3,'#ef4444')
 ptxt('@{t16}',478,402,18,'#f7d972','left',800)
 ptxt('QUEST CLEAR  ·  @{t17}',478,426,12,'#cbd5e1','left',700,'Menlo')
 c.restore()
 if(clearF>0){
  local(226,482,0,()=>{
   c.save();c.globalAlpha=clearF;c.scale(.86+.14*clearF,.86+.14*clearF)
   box(-114,-20,228,40,'#d62828',6);c.strokeStyle='#f7d972';c.lineWidth=2.5;c.strokeRect(-114,-20,228,40)
   ptxt('★  STAGE CLEAR  ★',0,1,16,'#f7d972','center',800,'Menlo')
   c.restore()
  })
 }
}

// Crisp white flash transitions on scene hard-cuts (t=1.92s & t=3.72s)
;[1.92,3.72].forEach(ct=>{
 const d=Math.abs(time-ct)
 if(d<.09)box(0,0,960,540,'rgba(255,255,255,'+((1-d/.09)*.9)+')')
})

// Constant subtle horizontal CRT scanline texture across every frame
for(let sy=0;sy<540;sy+=4)box(0,sy,960,1.2,'rgba(0,0,0,.18)')
```

### X25 · Weather forecast

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// TV nightly weather forecast graphics package: deep navy vertical gradient, storm radar & wind gauge -> diagonal yellow wipe -> 5-day sunlit outlook + temperature curve
const ramp=(a,b)=>ease((time-a)/(b-a))
function txt(s,x,y,sz,col,align='left',w=700,fam='"PingFang SC","Helvetica Neue",sans-serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}
function rbox(x,y,w,h,r,fill,stk,lw=1.5){
 c.save();c.beginPath();c.roundRect(x,y,w,h,r)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stk){c.strokeStyle=stk;c.lineWidth=lw;c.stroke()}
 c.restore()
}
// Soft 2.5D fluent weather icons with warm sun gradient & sculpted drop-shadow clouds
function drawSun(x,y,r){
 shade(x,y,r*2.1,'#fef2a466')
 const sg=c.createRadialGradient(x-r*.25,y-r*.25,r*.1,x,y,r)
 sg.addColorStop(0,'#fef2a4');sg.addColorStop(.65,'#fdd118');sg.addColorStop(1,'#fe9d18')
 dot(x,y,r,sg)
}
function drawCloud(x,y,s,col='#eef6ff'){
 c.save();c.shadowColor='rgba(3,16,42,.38)';c.shadowBlur=12;c.shadowOffsetY=5
 dot(x-20*s,y+4*s,15*s,col);dot(x,y-8*s,20*s,col);dot(x+22*s,y+3*s,16*s,col)
 box(x-22*s,y+2*s,44*s,16*s,col,8*s)
 c.restore()
}
function drawWeatherIcon(type,x,y,s){
 if(type==='rain'){
  drawCloud(x,y-4*s,s,'#cbd9ec')
  for(let k=-1;k<=1;k++){
   const drop=(time*28+k*9)%14
   line(x+k*12*s,y+16*s+drop*.5,x+k*12*s-3*s,y+24*s+drop*.5,'#38bdf8',2.5*s)
  }
 }else if(type==='cloud'){
  drawCloud(x,y,s,'#dbe8f8')
 }else if(type==='partly'){
  drawSun(x+14*s,y-14*s,15*s);drawCloud(x-4*s,y+4*s,s*.92,'#f2f7ff')
 }else{
  drawSun(x,y,20*s)
  burst(x,y,10,24*s,6*s,'rgba(254,242,164,.75)',2.2*s,time*.45)
 }
}

// 1. Consistent vertical deep-navy broadcast background (#09316b -> #031433)
bg(grad('#09316b','#031433'))
for(let gx=0;gx<960;gx+=48)line(gx,0,gx,540,'rgba(147,197,253,.04)',1)
for(let gy=0;gy<540;gy+=48)line(0,gy,960,gy,'rgba(147,197,253,.04)',1)

// Scene split: Scene 1 (Storm Radar + Wind Gauge + Live Temp, 0..2.18s) -> Fast Diagonal Wipe -> Scene 2 (5-Day Outlook + Glowing Temp Curve, 2.18..6.0s)
const wipeP=ramp(1.98,2.46)
const inScene2=wipeP>.5

if(!inScene2){
 // SCENE 1: Rotating dot-matrix storm spiral + Wind Speed Gauge & Thermometer Cards
 // Ambient drifting wind streaks behind cards
 for(let w=0;w<18;w++){
  const wx=(rand(w*17)*960+time*(110+rand(w*5)*70))%1040-40
  const wy=80+rand(w*23)*380
  line(wx,wy,wx+42+rand(w*3)*46,wy,'rgba(147,197,253,.14)',1.5)
 }
 // Upper-left title block with vertical yellow accent bar (#fdd118)
 box(48,92,6,46,'#fdd118',3)
 txt('@{t1}',68,106,26,'#f7ffff','left',800)
 txt('@{t2}  ·  @{t3}',68,132,14,'#93b4d8','left',600)

 // Left card: Semicircular Wind-Speed & Mood Gauge (#092348)
 c.save();c.shadowColor='rgba(2,10,28,.45)';c.shadowBlur=22;c.shadowOffsetY=8
 rbox(48,164,424,292,14,'#092348')
 c.restore()
 txt('@{t4}',74,196,15,'#93c5fd','left',700)
 // Gauge arc segments
 const gcx=260,gcy=326,gr=104
 ring(gcx,gcy,gr,'#143668',18,pi,pi*2)
 ring(gcx,gcy,gr,'#38bdf8',18,pi,pi*1.38)
 ring(gcx,gcy,gr,'#fdd118',18,pi*1.38,pi*1.74)
 ring(gcx,gcy,gr,'#fe7e18',18,pi*1.74,pi*2)
 // Sweeping gauge needle
 const ndP=ramp(.2,1.65)
 const nAng=pi+.15+ndP*pi*.56+sin(time*4)*.03
 line(gcx,gcy,gcx+cos(nAng)*82,gcy+sin(nAng)*82,'#ffffff',4)
 dot(gcx,gcy,10,'#fdd118');dot(gcx,gcy,4,'#092348')
 txt((1.2+1.6*ndP).toFixed(1)+' @{t5}',gcx,368,36,'#fdd118','center',800,'Helvetica Neue')
 txt('@{t6}  ·  @{t7}',gcx,406,14,'#cbd5e1','center',600)

 // Right card: Rotating Storm-Spiral Radar + Live Thermometer Readout
 c.save();c.shadowColor='rgba(2,10,28,.45)';c.shadowBlur=22;c.shadowOffsetY=8
 rbox(494,164,418,292,14,'#092348')
 c.restore()
 txt('@{t8}',520,196,15,'#93c5fd','left',700)
 // Rotating storm spiral made of soft glowing dots
 const rcx=626,rcy=318
 ring(rcx,rcy,84,'rgba(56,189,248,.22)',1.2);ring(rcx,rcy,52,'rgba(56,189,248,.26)',1.2)
 for(let arm=0;arm<4;arm++){
  for(let k=1;k<=14;k++){
   const ang=arm*pi/2+k*.36-time*1.35,rad=k*5.6
   dot(rcx+cos(ang)*rad,rcy+sin(ang)*rad,1.6+(15-k)*.18,k<6?'rgba(253,209,24,.78)':'rgba(56,189,248,.6)')
  }
 }
 // Right thermometer column + live temp warming 17° -> 20°
 const tVal=Math.round(17+3*ramp(.2,1.8))
 rbox(764,238,18,128,9,'#143668')
 const fillH=42+54*ramp(.2,1.8)
 rbox(768,364-fillH,10,fillH,5,'#fdd118')
 dot(773,372,16,'#fe9d18');dot(773,372,10,'#fef2a4')
 txt(tVal+'°',846,288,58,'#ffffff','center',800,'Helvetica Neue')
 txt('@{t9}',846,340,16,'#fdd118','center',800)
 txt('@{t10} 54%',846,374,13,'#94a3b8','center',600)
}else{
 // SCENE 2: 5-Day Mood & Weather Forecast Strip + Glowing Sun Aura + Hourly Warm-Up Curve!
 const s2In=ramp(2.22,2.85),hiDay=ramp(3.85,4.65),day5Shift=ramp(4.85,5.6)
 // Warm sunlit glow swelling in upper-right sky as forecast clears up
 shade(780,120,280*(.45+.55*hiDay),'#fe9d1844')
 // Floating warm bokeh particles behind cards
 for(let i=0;i<22;i++){
  const bx=(rand(i*19)*960+time*14)%960,by=(rand(i*23)*460-time*12+460)%460
  dot(bx,by,1.8+rand(i*7)*2.6,'rgba(254,242,164,'+(.14+.16*sin(time*3+i))+')')
 }
 // Upper-left title block
 box(48,92,6,46,'#fdd118',3)
 txt('@{t11}',68,106,26,'#f7ffff','left',800)
 txt('@{t12}  ·  @{t13} 24° @{t14}',68,132,14,'#93b4d8','left',600)
 // Top-right warm-up delta pill popping in Act 3
 const pillF=ramp(4.0,4.55)
 if(pillF>0){
  c.save();c.globalAlpha=pillF
  rbox(720,94,192,40,20,'rgba(253,209,24,.18)','#fdd118',1.6)
  txt('@{t15}  +7°C  @{t16}',816,114,15,'#fdd118','center',800)
  c.restore()
 }
 // 5 rounded navy forecast cards popping up left-to-right
 const days=[
  {d:'@{t17}',st:'@{t18}',tp:17,ic:'rain'},
  {d:'@{t19}',st:'@{t20}',tp:19,ic:'cloud'},
  {d:'@{t21}',st:'@{t22}',tp:21,ic:'partly'},
  {d:'@{t23}',st:'@{t16}',tp:24,ic:'sun'},
  {d:'@{t24}',st:'@{t25}',tp:26,ic:'sun'}
 ]
 const activeIdx=day5Shift>.5?4:3
 days.forEach((dy,i)=>{
  const f=ramp(2.26+i*.16,2.76+i*.16)
  const cx=48+i*176,cy=162+(1-f)*24,cw=160,ch=212
  const isHi=(i===activeIdx && hiDay>.25)
  c.save();c.globalAlpha=f
  c.shadowColor=isHi?'rgba(253,209,24,.28)':'rgba(2,10,28,.42)';c.shadowBlur=isHi?24:16;c.shadowOffsetY=7
  rbox(cx,cy,cw,ch,14,isHi?'#103468':'#092348',isHi?'#fdd118':'rgba(147,197,253,.14)',isHi?2.2:1)
  c.shadowColor='transparent'
  txt(dy.d,cx+80,cy+26,15,isHi?'#fdd118':'#cbd5e1','center',800)
  drawWeatherIcon(dy.ic,cx+80,cy+86,1.08)
  txt(dy.st,cx+80,cy+144,14,'#e2e8f0','center',700)
  txt(dy.tp+'°',cx+80,cy+178,28,isHi?'#fdd118':'#ffffff','center',800,'Helvetica Neue')
  c.restore()
 })
 // Bottom smooth temperature trend card & glowing curve connecting all 5 days
 rbox(48,390,864,74,12,'#092348','rgba(147,197,253,.14)',1)
 txt('@{t26}',72,427,13,'#93c5fd','left',700)
 const curveP=ramp(3.05,4.45)
 const pts=days.map((dy,i)=>[168+i*172,448-(dy.tp-15)*3.4])
 // Soft area glow under curve
 c.save();c.beginPath();c.rect(148,390,740*curveP,74);c.clip()
 c.beginPath();c.moveTo(pts[0][0],456)
 pts.forEach(([px,py])=>c.lineTo(px,py))
 c.lineTo(pts[4][0],456);c.closePath()
 const ag=c.createLinearGradient(0,400,0,458)
 ag.addColorStop(0,'rgba(253,209,24,.32)');ag.addColorStop(1,'rgba(253,209,24,0)')
 c.fillStyle=ag;c.fill()
 c.beginPath()
 pts.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py))
 c.strokeStyle='#fdd118';c.lineWidth=3;c.stroke()
 pts.forEach(([px,py],i)=>{
  dot(px,py,i===activeIdx?6:4,i===activeIdx?'#fef2a4':'#fdd118')
 })
 c.restore()
 // Moving scan indicator along curve through 5.6s
 const scanX=168+(pts[4][0]-168)*(clamp((time-3.3)/2.5))
 if(time>3.3)line(scanX,396,scanX,458,'rgba(254,242,164,.35)',1.5)
}

// Fast diagonal yellow-leading-edge broadcast wipe (t=1.98..2.46s)
if(wipeP>0 && wipeP<1){
 const wx=-240+1440*wipeP
 path('M'+(wx-90)+' 0H'+(wx+28)+'L'+(wx-130)+' 540H'+(wx-248)+'Z','#09316b')
 path('M'+(wx+28)+' 0H'+(wx+52)+'L'+(wx-106)+' 540H'+(wx-130)+'Z','#fdd118')
}

// Persistent Broadcast Weather Chrome (unchanged across every scene!)
// Top-left logo pill with spinning radar emblem
rbox(44,22,172,38,19,'rgba(9,35,72,.92)','rgba(147,197,253,.28)',1.2)
ring(66,41,11,'#38bdf8',2,time*1.6,time*1.6+pi*1.4)
dot(66,41,4,'#fdd118')
txt('@{t27}',88,41,15,'#f7ffff','left',800)
// Top-right live status/date badge with glowing red dot
rbox(728,22,188,38,19,'rgba(9,35,72,.92)','rgba(147,197,253,.28)',1.2)
dot(748,41,5,'#fe4544')
txt('12@{t28}20@{t29}  @{t30}',762,41,13,'#dee4e7','left',700)

// Full-width bottom broadcast ticker bar (red chip + scrolling forecast text)
box(0,486,960,54,'#061836')
box(0,486,960,2.5,'#fdd118')
box(0,486,126,54,'#df2122')
txt('@{t31}',63,513,16,'#ffffff','center',800)
c.save();c.beginPath();c.rect(126,486,834,54);c.clip()
const tk='@{t32} 26°  •  @{t33} AQI 28  •  @{t34}  •  @{t35}'
txt(tk,940-time*132,513,16,'#f7ffff','left',700)
c.restore()
```

### X26 · Home-shopping infomercial

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Late-night TV home-shopping infomercial parody: single-hue sunburst cuts, comic shout outlines, cartoon props & price-drop slam
const ramp=(a,b)=>ease((time-a)/(b-a))
function comicTxt(s,x,y,sz,fill,strokeCol='#141414',sw=6,align='center'){
 c.save();c.font='900 '+sz+'px "PingFang SC","Helvetica Neue",sans-serif'
 c.textAlign=align;c.textBaseline='middle';c.lineJoin='round'
 c.fillStyle='rgba(0,0,0,.55)';c.fillText(s,x+4,y+5)
 c.strokeStyle=strokeCol;c.lineWidth=sw;c.strokeText(s,x,y)
 c.fillStyle=fill;c.fillText(s,x,y);c.restore()
}
function txt(s,x,y,sz,col,align='center',w=800,fam='"PingFang SC","Helvetica Neue",sans-serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}
function sunburst(cx,cy,c1,c2,rot){
 bg(c1)
 local(cx,cy,rot,()=>{
  for(let i=0;i<24;i++){
   if(i%2)local(0,0,i*pi/12,()=>path('M0 0L780 -48L780 48Z',c2))
  }
 })
}
function star4(x,y,r,col){
 local(x,y,0,()=>path('M0 '+(-r)+'L'+(r*.26)+' '+(-r*.26)+'L'+r+' 0L'+(r*.26)+' '+(r*.26)+'L0 '+r+'L'+(-r*.26)+' '+(r*.26)+'L'+(-r)+' 0L'+(-r*.26)+' '+(-r*.26)+'Z',col))
}
// Thick-outlined cartoon blob customer (gloomy gray before / pumped colorful after)
function drawBlob(x,y,sc,happy){
 c.save();c.translate(x,y);c.scale(sc,sc)
 const col=happy?'#ff9f1c':'#b8bec7',bob=happy?Math.abs(sin(time*9))*-14:sin(time*3)*3
 c.translate(0,bob)
 c.fillStyle=col;c.strokeStyle='#141414';c.lineWidth=5
 c.beginPath();c.arc(0,0,54,0,pi*2);c.fill();c.stroke()
 // Arms
 c.lineCap='round'
 if(happy){
  line(-48,-8,-76,-44,'#141414',10);line(-48,-8,-76,-44,col,4)
  line(48,-8,76,-44,'#141414',10);line(48,-8,76,-44,col,4)
  dot(-18,-10,5,'#141414');dot(18,-10,5,'#141414')
  path('M-18 8Q0 28 18 8Z','#d80011');path('M-18 8Q0 28 18 8Z','#141414',3)
 }else{
  line(-48,14,-66,44,'#141414',10);line(48,14,66,44,'#141414',10)
  line(-24,-10,-10,-4,'#141414',4);line(24,-10,10,-4,'#141414',4)
  path('M-16 20Q0 8 16 20','#141414',4)
  // Blue comic sweat drop
  path('M42 -36Q52 -20 42 -12Q32 -20 42 -36Z','#38bdf8')
  path('M42 -36Q52 -20 42 -12Q32 -20 42 -36Z','#141414',2.5)
 }
 c.restore()
}
// Jagged starburst price badge
function jaggedBadge(cx,cy,rOut,rIn,pts,col,stk='#141414'){
 c.save();c.translate(cx,cy);c.beginPath()
 for(let i=0;i<pts*2;i++){
  const a=i*pi/pts,r=i%2?rIn:rOut
  i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)
 }
 c.closePath();c.fillStyle=col;c.fill();c.strokeStyle=stk;c.lineWidth=4;c.stroke();c.restore()
}

// 3 Hard-Cut Infomercial Beats with 2-frame Impact Flash Cards!
if(time<1.76){
 // BEAT 1: Gloomy Charcoal Sunburst (#151515/#242424) + Sad Blob + Ticking Bomb!
 sunburst(480,256,'#141416','#222228',time*.22)
 comicTxt('@{t1}?!',480,108,42,'#fed300','#141414',7)
 drawBlob(268,298,1.15,false)
 // Heavy gray price tag crushing the gloomy buyer
 local(270,192,-.08,()=>{
  box(-92,-24,184,48,'#dddddd',8);c.strokeStyle='#141414';c.lineWidth=4;c.strokeRect(-92,-24,184,48)
  txt('@{t2}  ¥999',0,1,24,'#3f3f46','center',800,'Menlo')
 })
 // Cartoon ticking bomb with burning sparking fuse on right!
 const shake=sin(time*38)*3
 local(664+shake,296,.08*sin(time*12),()=>{
  // Bomb sphere
  dot(0,18,74,'#22242c');ring(0,18,74,'#141414',6)
  path('M-34 -18Q-18 -38 4 -34','rgba(255,255,255,.35)',8)
  box(-22,-66,44,22,'#444854',4);c.strokeStyle='#141414';c.lineWidth=4;c.strokeRect(-22,-66,44,22)
  // Burning rope fuse
  path('M0 -66Q24 -110 64 -96','#d6b078',7);path('M0 -66Q24 -110 64 -96','#141414',2)
  // Fiery sparks exploding at fuse tip
  const sp=1+.25*sin(time*28)
  local(64,-96,time*5,()=>{c.scale(sp,sp);jaggedBadge(0,0,26,11,8,'#fed300','#d80011');dot(0,0,8,'#ffffff')})
  comicTxt('@{t3}!',0,20,24,'#ffffff','#141414',5)
 })
}else if(time<1.9){
 // 2-frame impact flash card bridging Beat 1 -> Beat 2
 bg('#fff6c8')
 jaggedBadge(480,266,184,116,12,'#ffffff','#141414')
 comicTxt('@{t4} @{t5} @{t6} !!',480,266,54,'#d80011','#141414',7)
}else if(time<3.62){
 // BEAT 2: Hype Golden Sunburst (#FEB812/#FED84A) + Isometric Satire Product Box + Ringing Phone!
 sunburst(480,256,'#feb812','#fed84a',time*.38)
 for(let i=0;i<10;i++)star4(90+i*92,110+(i%3)*120,10+sin(time*8+i)*4,'#ffffff')
 comicTxt('@{t7} · @{t8}!',480,104,40,'#ffffff','#141414',7)
 // Isometric cartoon product box popping in center-left
 const pop=ramp(1.9,2.35),wob=.07*sin(time*7)
 local(320,294,wob,()=>{
  c.scale(.7+.32*pop,.7+.32*pop)
  // Top face
  path('M-112 -74L0 -126L112 -74L0 -22Z','#385bfd');path('M-112 -74L0 -126L112 -74L0 -22Z','#141414',4.5)
  // Left face
  path('M-112 -74L0 -22V106L-112 54Z','#1c38ff');path('M-112 -74L0 -22V106L-112 54Z','#141414',4.5)
  // Right face
  path('M112 -74L0 -22V106L112 54Z','#1224a8');path('M112 -74L0 -22V106L112 54Z','#141414',4.5)
  comicTxt('@{t9}',-54,18,28,'#fed300','#141414',5)
  comicTxt('@{t10}',56,18,28,'#ffffff','#141414',5)
 })
 // Ecstatic blob mascot cheering on right
 drawBlob(642,324,1.02,true)
 // Ringing corded cartoon phone receiver with vibrating sound arcs
 local(762,216,.18*sin(time*32),()=>{
  path('M-46 12Q0 -32 46 12L34 26Q0 -2 -34 26Z','#d80011')
  path('M-46 12Q0 -32 46 12L34 26Q0 -2 -34 26Z','#141414',4)
  dot(-42,18,14,'#d80011');ring(-42,18,14,'#141414',4)
  dot(42,18,14,'#d80011');ring(42,18,14,'#141414',4)
  ring(0,-22,30,'#141414',3.5,-pi*.82,-pi*.18)
  ring(0,-22,44,'#d80011',3.5,-pi*.82,-pi*.18)
 })
}else if(time<3.76){
 // 2-frame impact flash card bridging Beat 2 -> Beat 3
 bg('#ffe1e1')
 jaggedBadge(480,266,196,124,14,'#fed300','#141414')
 comicTxt('@{t11} @{t12} @{t13} @{t14}!',480,266,54,'#d80011','#141414',7)
}else{
 // BEAT 3 (3.76s - 6.0s): Iconic Alert-Red Sunburst PRICE DROP! Comparison Card & Starburst Slam!
 sunburst(480,256,'#d80011','#b8000e',time*.48)
 for(let i=0;i<12;i++)star4(74+i*78,104+((i*53)%290),9+sin(time*9+i)*4,'#fed300')

 // Giant comic-shout headline
 comicTxt('@{t15}!  PRICE DROP!',480,104,46,'#fed300','#141414',8)

 // Heavy-black-outlined white comparison card (matching upstream X26!)
 const cardPop=ramp(3.76,4.12)
 local(368,290,0,()=>{
  c.scale(.86+.14*cardPop,.86+.14*cardPop)
  box(-284,-136,568,272,'#141414',18)
  box(-278,-130,556,260,'#ffffff',14)
  // Row 1: Old inflated price struck through in red
  txt('@{t16}',-244,-82,19,'#52525b','left',800)
  box(-244,-54,488,36,'#dddddd',8)
  txt('@{t2}  ¥999  /  @{t17}',-224,-36,18,'#52525b','left',800)
  const slash=ramp(3.98,4.45)
  if(slash>0){
   line(-244,-54,-244+488*slash,-18,'#d80011',6)
   line(244,-54,244-488*slash,-18,'#d80011',6)
  }
  // Row 2: New disruptive offer slamming onto ¥9.9 cleanly before 4.6s!
  const drop=ramp(3.98,4.48)
  txt('@{t18}',-244,18,20,'#141414','left',800)
  box(-244,44,Math.max(24,488*drop),64,'#fe7a19',10)
  c.strokeStyle='#141414';c.lineWidth=3.5;c.beginPath();c.roundRect(-244,44,488,64,10);c.stroke()
  const pr=drop<.98?Math.round(999-989*drop):'9.9'
  comicTxt('@{t19}  ¥ '+pr,0,76,34,'#ffffff','#141414',5)
 })

 // Right jagged spinning yellow starburst badge ("-99%") + pulsing green checkmark CTA
 local(768,214,sin(time*4)*.14,()=>{
  const bs=1+.08*sin(time*9)
  c.scale(bs,bs)
  jaggedBadge(0,0,98,74,14,'#fed300','#141414')
  comicTxt('-99%',0,-10,38,'#d80011','#141414',5)
  txt('@{t20}!',0,28,16,'#141414','center',900)
 })
 // Circular green checkmark confirmation badge stamping in cleanly by 4.6s & pulsing through 5.6s
 const chkP=ramp(4.32,4.78),rushP=ramp(4.85,5.45)
 local(768,364,0,()=>{
  const sc=.86+.14*chkP+.05*sin(time*9)
  c.save();c.globalAlpha=.25+.75*chkP;c.scale(sc,sc)
  box(-108,-36,216,72,rushP>.5&&Math.floor(time*5)%2?'#fed300':'#18b44b',36);c.strokeStyle='#141414';c.lineWidth=4.5;c.beginPath();c.roundRect(-108,-36,216,72,36);c.stroke()
  dot(-68,0,22,'#ffffff');path('M-78 0L-70 9L-56 -9','#18b44b',5)
  txt(rushP>.5?'@{t21}!':'@{t22}!',22,1,24,rushP>.5&&Math.floor(time*5)%2?'#141414':'#ffffff','center',900)
  c.restore()
 })
}

// Persistent Top-Left LIVE Pill + Show Tag (locked in every frame!)
box(28,20,76,32,'#e70010',16);c.strokeStyle='#141414';c.lineWidth=3;c.beginPath();c.roundRect(28,20,76,32,16);c.stroke()
dot(46,36,5,Math.floor(time*5)%2?'#ffffff':'#fed300')
txt('LIVE',76,36,14,'#ffffff','center',900,'Helvetica Neue')
box(112,20,148,32,'rgba(20,20,20,.88)',16)
txt('@{t23}',186,36,14,'#fed300','center',800)

// Persistent Bottom Ticker Bar (red label chip + bright yellow #FED300 scrolling bar!)
box(0,480,960,60,'#fed300')
box(0,476,960,5,'#141414')
box(0,481,148,59,'#e80012')
txt('@{t24}',74,510,20,'#ffffff','center',900)
c.save();c.beginPath();c.rect(148,481,812,59);c.clip()
const tk='@{t25} 999@{t26} 199@{t27} 99% @{t28} 9.9@{t29}  ★  @{t30} 10 @{t31}  ★  @{t32} 400-888-9999  ★  @{t33}  ★  @{t25} 999@{t29}'
txt(tk,950-time*178,511,22,'#141414','left',900)
c.restore()
```

### X27 · Sports broadcast

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Live TV sports broadcast package: night-stadium floodlights, tactical pitch pass-chain, lane-sprint telemetry, diagonal orange wipe & GOAL! MVP scorecard
const ramp=(a,b)=>ease((time-a)/(b-a))
const clamp01=v=>Math.min(1,Math.max(0,v))
function txt(s,x,y,sz,col,align='center',w=800,fam='"PingFang SC","Helvetica Neue",sans-serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}
function rbox(x,y,w,h,r,fill,stk,lw=1.5){
 c.save();c.beginPath();c.roundRect(x,y,w,h,r)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stk){c.strokeStyle=stk;c.lineWidth=lw;c.stroke()}
 c.restore()
}

// Persistent stadium background & night floodlights (#091330 -> #0f172f)
bg(grad('#091330','#0b1224'))
// Crossed stadium floodlight beams from upper-left & upper-right towers
c.save()
const fl1=c.createLinearGradient(80,0,580,460)
fl1.addColorStop(0,'rgba(255,244,214,.18)');fl1.addColorStop(1,'rgba(255,244,214,0)')
path('M40 0L180 0L680 480L340 480Z',fl1)
const fl2=c.createLinearGradient(880,0,380,460)
fl2.addColorStop(0,'rgba(254,200,61,.15)');fl2.addColorStop(1,'rgba(254,200,61,0)')
path('M780 0L920 0L620 480L280 480Z',fl2)
c.restore()
// Distant dot-matrix LED crowd & scoreboard wall along upper stand
for(let cx=24;cx<940;cx+=20){
 for(let cy=68;cy<132;cy+=14){
  const tw=.14+.22*sin(time*4.5+cx*.11+cy*.2)
  dot(cx,cy,2.1,rand(cx*7+cy)>.78?'rgba(253,119,44,'+tw+')':'rgba(226,232,240,'+(tw*.6)+')')
 }
}

const wipeP=ramp(3.62,4.08)
const inScorecard=wipeP>.5
const shotP=ramp(2.75,3.58)
const scored=time>=3.52

if(!inScorecard){
 // ACT 1 & ACT 2 (0.0s - 3.85s): Emerald Night-Match Tactical Pitch + Pass Chain + Lane-Track Sprint Telemetry!
 // Mowed emerald stadium pitch (#0b3318 / #16442a)
 rbox(34,126,892,360,10,'#0e3c20','rgba(255,255,255,.22)',2)
 c.save();c.beginPath();c.roundRect(34,126,892,360,10);c.clip()
 for(let s=0;s<12;s+=2)box(34+s*76,126,76,360,'rgba(255,255,255,.045)')
 // Crisp stadium white pitch markings
 frameBox(56,144,812,324,'rgba(255,255,255,.82)',2.5)
 line(462,144,462,468,'rgba(255,255,255,.82)',2.5)
 ring(462,306,64,'rgba(255,255,255,.82)',2.5)
 dot(462,306,4,'#ffffff')
 // Left & right penalty boxes + 3D goal net box
 frameBox(56,214,98,184,'rgba(255,255,255,.76)',2.2)
 frameBox(770,214,98,184,'rgba(255,255,255,.76)',2.2)
 const netRip=scored?sin((time-3.52)*28)*6*Math.max(0,1-(time-3.52)*2):0
 box(868,256,36+netRip*.4,100,'rgba(255,255,255,.15)')
 frameBox(868,256,36+netRip*.4,100,'#ffffff',3.2)
 for(let ny=268;ny<352;ny+=14)line(868,ny,904+netRip*.4,ny,'rgba(255,255,255,.38)',1)

 // Pass Chain & Curving Through-Ball Tactical Trajectories (warm orange #fd772c & gold #fec83d)
 c.save();c.setLineDash([8,6])
 stroke('M178 364Q314 398 438 338',ramp(.15,1.25),'rgba(254,200,61,.85)',3,false)
 stroke('M438 338Q568 250 676 286',ramp(1.15,2.25),'rgba(253,119,44,.95)',3.5,false)
 stroke('M676 286Q780 264 888 282',shotP,'#fec83d',4.2,false)
 c.restore()

 // Tactical player discs (Orange attack vs Slate-Blue defense)
 function player(x,y,num,col,hl=false){
  if(hl)ring(x,y,22+4*sin(time*8),'rgba(254,200,61,.75)',2)
  dot(x+2,y+4,15,'rgba(0,0,0,.35)')
  dot(x,y,15,col);ring(x,y,15,'#ffffff',2)
  txt(num,x,y+1,11,'#ffffff','center',800,'Menlo')
 }
 // Defenders (Slate Blue #586b8b) shifting dynamically
 const defShift=ramp(.6,3.2)
 player(384+defShift*48,262+defShift*18,'04','#586b8b')
 player(574+defShift*56,346-defShift*16,'05','#586b8b')
 player(714+defShift*28,244+defShift*24,'02','#586b8b')
 player(848,312-defShift*14,'01','#334155')

 // Attackers (Warm Orange #fd772c) executing 3-touch pass & sprint
 const p1Run=ramp(1.1,2.85)
 player(178+p1Run*72,364-p1Run*12,'08','#fd772c')
 player(438+p1Run*66,338-p1Run*24,'10','#fd772c',time>1.0 && time<2.2)
 const strikerX=562+124*ramp(1.3,2.8),strikerY=294-12*ramp(1.3,2.8)
 player(strikerX,strikerY,'09','#fd772c',time>=2.2)

 // Soccer ball moving along pass 1 -> pass 2 -> curving rocket shot into net!
 let bx=178,by=364
 if(time<1.25){
  const f=ramp(.15,1.25)
  bx=178+(438-178)*f;by=364+(338-364)*f+sin(f*pi)*24
 }else if(time<2.75){
  const f=ramp(1.25,2.5)
  bx=438+(676-438)*f;by=338+(286-338)*f-sin(f*pi)*36
 }else{
  const f=shotP
  bx=676+(888-676)*f;by=286+(282-286)*f-sin(f*pi)*18
 }
 // Motion-trail ghost dots behind rocket shot
 if(time>2.65){
  for(let g=1;g<=5;g++){
   const gf=Math.max(0,shotP-g*.07)
   const gx=676+(888-676)*gf,gy=286+(282-286)*gf-sin(gf*pi)*18
   dot(gx,gy,8-g*1.1,'rgba(254,200,61,'+(.55-g*.09)+')')
  }
 }
 dot(bx,by,8,'#ffffff');ring(bx,by,8,'#0f172f',2);dot(bx,by,3,'#0f172f')

 // Impact flare when ball crosses goal line!
 if(scored){
  const imp=clamp01((time-3.52)/.3)
  shade(886,282,110*(1-imp*.4),'#fec83dcc')
  ring(886,282,16+imp*64,'rgba(254,200,61,'+(1-imp)+')',3)
 }
 c.restore()

 // ACT 2 Overlay (t=1.75..3.8s): Broadcast Lane-Track Sprint Telemetry Card (inspired by upstream X27!)
 const telF=ramp(1.78,2.22)
 if(telF>.01){
  c.save();c.globalAlpha=telF
  const tx=58,ty=146,tw=354,th=116
  rbox(tx,ty,tw,th,10,'rgba(15,23,47,.92)','#fd772c',1.8)
  txt('@{t1}  ·  SPRINT',tx+16,ty+22,12,'#fec83d','left',800,'Menlo')
  txt(Math.round(68+44*ramp(1.85,3.3))+' KM/H',tx+tw-16,ty+22,13,'#ffffff','right',800,'Menlo')
  // Two race lanes: Orange attacker vs Slate-blue defender
  const spO=ramp(1.9,3.35),spB=ramp(1.9,3.35)*.58
  // Lane 1 (Orange)
  rbox(tx+16,ty+44,322,22,5,'#172347')
  rbox(tx+16,ty+44,44,22,5,'#fd772c')
  txt('@{t2}09',tx+38,ty+55,10,'#ffffff','center',800)
  for(let g=0;g<4;g++)dot(tx+74+Math.max(0,spO-g*.08)*242,ty+55,5-g,'rgba(253,119,44,'+(.75-g*.18)+')')
  dot(tx+74+spO*242,ty+55,6.5,'#fec83d')
  // Lane 2 (Slate)
  rbox(tx+16,ty+76,322,22,5,'#172347')
  rbox(tx+16,ty+76,44,22,5,'#586b8b')
  txt('@{t3}05',tx+38,ty+87,10,'#ffffff','center',800)
  dot(tx+74+spB*242,ty+87,5.5,'#94a3b8')
  // Golden lead delta pill
  rbox(tx+214,ty+78,118,18,9,'rgba(254,200,61,.2)','#fec83d',1)
  txt('2.3× @{t4}',tx+273,ty+87,10,'#fec83d','center',800)
  c.restore()
 }
}else{
 // ACT 3 (3.85s - 6.0s): Explosive GOAL! Broadcast Banner + Head-to-Head Jersey-Pinstripe Stat Cards + Confetti!
 const s3In=ramp(3.84,4.28),cntP=ramp(3.88,4.9),winGlow=ramp(4.3,4.95)
 // Diagonal faint jersey pinstripe texture over deep navy stage
 c.save();c.beginPath();c.rect(0,72,960,420);c.clip()
 for(let px=-200;px<1160;px+=24)line(px,72,px-140,492,'rgba(255,255,255,.028)',2)
 c.restore()

 // Top Hero GOAL! Celebration Lockup with golden MVP star badge
 local(480,152,0,()=>{
  c.save();c.scale(.88+.12*s3In,.88+.12*s3In)
  rbox(-392,-52,784,104,12,'rgba(15,23,47,.94)','#fd772c',2.4)
  path('M-392 -52H-150L-196 52H-392Z','#fd772c')
  txt('88\' @{t5}',-290,-10,28,'#0b1224','center',900)
  txt('MATCH WINNER',-290,22,11,'#ffffff','center',800,'Menlo')
  txt('G O A L !',64,-8,54,'#fec83d','center',900,'Helvetica Neue')
  txt('@{t6}  ·  @{t7} 1 : 0',64,30,14,'#e2e8f0','center',700)
  // Golden star MVP seal top-right
  local(336,0,sin(time*4)*.15,()=>{
   shade(0,0,46,'#ffd13666')
   path('M0 -24L7 -8L24 -6L11 6L14 23L0 14L-14 23L-11 6L-24 -6L-7 -8Z','#ffd136')
   txt('MVP',0,3,9,'#0b1224','center',900,'Menlo')
  })
  c.restore()
 })

 // Twin Head-to-Head Broadcast Stat Cards (Warm Orange Winner vs Cool Slate-Blue)
 const cards=[
  {x:88,hdr:'#fd772c',nm:'@{t8}  ·  ATTACK',lead:true,stats:[['@{t9}',64,'%'],['@{t10}',8,'@{t11}'],['@{t12}',34.2,'km/h']]},
  {x:496,hdr:'#586b8b',nm:'@{t13}  ·  DEFENSE',lead:false,stats:[['@{t9}',36,'%'],['@{t10}',3,'@{t11}'],['@{t12}',28.4,'km/h']]}
 ]
 cards.forEach(cd=>{
  const isW=cd.lead && winGlow>.2
  c.save()
  if(isW){c.shadowColor='rgba(253,119,44,.42)';c.shadowBlur=26}
  rbox(cd.x,224,376,246,12,'#0f172f',isW?'#fec83d':'rgba(148,163,184,.25)',isW?2.4:1.2)
  c.restore()
  rbox(cd.x,224,376,44,[12,12,0,0],cd.hdr)
  txt(cd.nm,cd.x+20,246,16,'#ffffff','left',800)
  if(cd.lead){
   rbox(cd.x+290,234,70,24,12,'#ffd136')
   txt('@{t14} ▲',cd.x+325,246,11,'#0b1224','center',900)
  }
  cd.stats.forEach(([k,v,u],i)=>{
   const ry=296+i*54,cur=(v*cntP),str=Number.isInteger(v)?Math.round(cur):cur.toFixed(1)
   txt(k,cd.x+20,ry,14,'#94a3b8','left',700)
   txt(str+' '+u,cd.x+356,ry,22,cd.lead?'#ffffff':'#cbd5e1','right',800,'Menlo')
   rbox(cd.x+20,ry+18,336,10,5,'#19264a')
   const frac=v>50?v/100:v>10?v/40:v/10
   rbox(cd.x+20,ry+18,Math.max(10,336*frac*cntP),10,5,cd.lead?'#fd772c':'#586b8b')
  })
 })

 // Celebratory stadium metallic confetti drifting continuously through 5.6s!
 for(let i=0;i<36;i++){
  const cx=(rand(i*17)*960+sin(time*2.5+i)*26+960)%960
  const cy=(rand(i*23)*480+time*(56+rand(i*7)*42))%480
  local(cx,cy,time*4+i,()=>box(-5,-2.5,10,5,i%3===0?'#ffd136':i%3===1?'#fd772c':'#ffffff',1))
 }
}

// Diagonal orange broadcast color-block wipe (t=3.62..4.08s)
if(wipeP>0 && wipeP<1){
 const wx=-260+1480*wipeP
 path('M'+(wx-120)+' 0H'+(wx+70)+'L'+(wx-110)+' 540H'+(wx-300)+'Z','#fd772c')
 path('M'+(wx+70)+' 0H'+(wx+98)+'L'+(wx-82)+' 540H'+(wx-110)+'Z','#fec83d')
}

// Persistent Broadcast Chrome (locked across every single cut!)
// Top-left mini score bug
rbox(34,18,390,42,8,'rgba(15,23,47,.95)','rgba(255,255,255,.18)',1.2)
rbox(34,18,96,42,[8,0,0,8],'#fd772c');txt('@{t8}',82,39,16,'#0b1224','center',900)
box(130,18,86,42,'#1e293b');txt(scored?'1 : 0':'0 : 0',173,39,22,'#fec83d','center',900,'Menlo')
box(216,18,96,42,'#586b8b');txt('@{t13}',264,39,16,'#ffffff','center',900)
txt('88:4'+Math.floor(time),368,39,15,'#86efac','center',800,'Menlo')
// Top-right LIVE pill + season badge
rbox(748,18,178,42,8,'rgba(15,23,47,.95)','rgba(255,255,255,.18)',1.2)
rbox(756,26,64,26,13,'#991b1b')
dot(771,39,4,'#ff4d4d');txt('LIVE',796,39,11,'#ffffff','center',900,'Helvetica Neue')
txt('@{t15}',874,39,13,'#e2e8f0','center',800)

// Bottom scrolling broadcast ticker strip
box(0,498,960,42,'#081022')
box(0,498,960,2,'#fd772c')
box(0,498,118,42,'#fd772c')
txt('@{t16}',59,519,14,'#0b1224','center',900)
c.save();c.beginPath();c.rect(118,498,842,42);c.clip()
const tk='@{t17} 88 @{t18} 9 @{t19}  •  @{t20} 112 km/h  •  @{t21} 64% @{t22}  •  @{t23}'
txt(tk,950-time*140,519,14,'#e2e8f0','left',700)
c.restore()
```

### X28 · Assembly manual

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// IKEA-style flat-pack assembly manual: cream paper #F0EEE4, bold warm-black ink #191A18, tan/salmon comparison, sliding page seam & orange approval stamp
const ramp=(a,b)=>ease((time-a)/(b-a))
function txt(s,x,y,sz,col,align='left',w=800,fam='"PingFang SC","Helvetica Neue",sans-serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}
function outlineRect(x,y,w,h,r,fill,stk='#191a18',lw=2.6){
 c.save();c.beginPath();c.roundRect(x,y,w,h,r)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stk){c.strokeStyle=stk;c.lineWidth=lw;c.stroke()}
 c.restore()
}
// Charming IKEA-style flat-pack stick-figure mascot (for scale or approval!)
function drawMascotFig(x,y,sc,cheer=false){
 c.save();c.translate(x,y);c.scale(sc,sc)
 c.strokeStyle='#191a18';c.lineWidth=3.4;c.lineCap='round';c.lineJoin='round'
 // Head
 c.fillStyle='#f0eee4';c.beginPath();c.arc(0,-64,17,0,pi*2);c.fill();c.stroke()
 dot(-5,-66,2,'#191a18');dot(5,-66,2,'#191a18')
 if(cheer)path('M-6 -58Q0 -52 6 -58','#191a18',2.2)
 else line(-4,-57,4,-57,'#191a18',2)
 // Rounded torso & legs
 path('M-16 -42H16L20 4H-20Z','#f0eee4');path('M-16 -42H16L20 4H-20Z','#191a18',3.2)
 line(-9,4,-12,42,'#191a18',3.6);line(9,4,12,42,'#191a18',3.6)
 line(-12,42,-20,42,'#191a18',3.6);line(12,42,20,42,'#191a18',3.6)
 if(cheer){
  const wv=sin(time*7)*6
  line(-16,-34,-36,-64+wv,'#191a18',3.4);line(16,-34,36,-64-wv,'#191a18',3.4)
 }else{
  line(-16,-34,-32,-12,'#191a18',3.4)
  line(16,-34,36,-22,'#191a18',3.4)
  // Holding tiny L-shaped hex key
  path('M36 -22L48 -36L56 -30','#d0643a',3.2)
 }
 c.restore()
}
// Page base with warm cream paper (#F0EEE4) & soft vignette (#E1DDD1)
function drawPaperBg(ox){
 c.save();c.translate(ox,0)
 box(0,0,960,540,'#f0eee4')
 const vg=c.createRadialGradient(480,270,210,480,270,620)
 vg.addColorStop(0,'rgba(240,238,228,0)');vg.addColorStop(1,'rgba(212,206,192,.72)')
 box(0,0,960,540,vg)
 frameBox(24,22,912,496,'rgba(25,26,24,.18)',1.2)
 c.restore()
}

// PAGE 1 (Step 1): Parts Inventory + Isometric Dowel & Tabletop Alignment
function drawPage1(){
 drawPaperBg(0)
 // Oversized chapter numeral "1" + grotesque bold sans headline
 txt('1',68,86,78,'#191a18','center',900,'Helvetica Neue')
 txt('@{t1}',118,70,26,'#191a18','left',800)
 txt('@{t2} · @{t3}',118,102,14,'#6d6a61','left',600)
 line(44,132,916,132,'#191a18',1.6)

 // Top-right Parts Inventory Box
 outlineRect(690,42,226,76,4,'#f7f5ee','#191a18',2)
 txt('@{t4}',706,60,12,'#191a18','left',800)
 // Wood dowel icon ×4
 outlineRect(712,78,10,26,3,'#e4e0d1','#191a18',2);txt('×4',730,92,15,'#191a18','left',800,'Menlo')
 // Bolt icon ×4
 line(784,80,784,104,'#191a18',3);line(775,80,793,80,'#191a18',4);txt('×4',800,92,15,'#191a18','left',800,'Menlo')
 // L-wrench ×1
 path('M856 79H878V105','#d0643a',3.2);txt('×1',886,92,15,'#191a18','left',800,'Menlo')

 // Isometric Table Frame & Descending Tabletop Slab (Step 1 animation 0.2..2.1s)
 const dropP=ramp(.25,2.0)
 line(176,446,720,446,'rgba(25,26,24,.3)',1.6)
 // 4 orthographic legs in neutral tan/putty (#E4E0D1 lit / #CCC6B6 shaded)
 const legs=[[260,318,128],[336,342,104],[540,342,104],[616,318,128]]
 legs.forEach(([lx,ly,lh])=>{
  outlineRect(lx,ly,20,lh,2,'#e4e0d1','#191a18',2.4)
  box(lx+12,ly+2,6,lh-4,'#ccc6b6')
  dot(lx+10,ly+7,3,'#191a18')
 })
 // Dashed terracotta alignment axes guiding dowels & tabletop down
 const topY=176+116*dropP
 c.save();c.setLineDash([6,6])
 ;[270,346,550,626].forEach(gx=>line(gx,topY+32,gx,318,'#d0643a',2))
 c.restore()
 // Wooden dowels floating into alignment holes
 ;[270,626].forEach(dx=>{
  const dy=topY+36+(298-(topY+36))*dropP
  outlineRect(dx-5,dy,10,20,3,'#d0643a','#191a18',2)
 })
 // Tabletop slab in blush-salmon (#F4D7CA) descending cleanly
 outlineRect(216,topY,464,30,3,'#f4d7ca','#191a18',2.8)
 line(216,topY+11,680,topY+11,'rgba(25,26,24,.22)',1.4)
 // Downward terracotta arrow hint
 const arY=topY-28+6*sin(time*6)
 line(448,arY-18,448,arY+8,'#d0643a',3.5)
 path('M438 '+(arY+2)+'L448 '+(arY+14)+'L458 '+(arY+2),'#d0643a',3.5)

 // Stick-figure mascot standing right for human scale
 drawMascotFig(794,394,1.15,false)
 // Footer citation & page number
 txt('@{t5} · @{t6}',44,496,11,'#7d796f','left',600)
 txt('1 / 2',916,496,12,'#7d796f','right',700,'Menlo')
}

// PAGE 2 (Step 2 -> Completion): Two-Column Old-vs-New Hardware Comparison + Bolt Rotation + Terracotta Approval Stamp!
function drawPage2(ox){
 c.save();c.translate(ox,0)
 drawPaperBg(0)
 // Oversized numeral "2" + headline
 txt('2',68,86,78,'#191a18','center',900,'Helvetica Neue')
 txt('@{t7} 67%',118,70,26,'#191a18','left',800)
 txt('@{t8}',118,102,14,'#6d6a61','left',600)
 line(44,132,916,132,'#191a18',1.6)

 // Vertical divider for strict 2-column Before vs After comparison
 line(468,156,468,452,'rgba(25,26,24,.28)',1.5)

 // LEFT COLUMN: Old structure (12 parts, neutral tan, diagonal X cross-out & pale dashed ghost outlines!)
 txt('@{t9}  ·  12 @{t10}',72,174,16,'#6d6a61','left',800)
 const crossP=ramp(2.75,3.45)
 for(let r=0;r<3;r++){
  for(let k=0;k<4;k++){
   const bx=76+k*86,by=212+r*64
   const removed=(r>0)
   if(removed && crossP>.5){
    // Pale dashed ghost outline left behind instead of deletion!
    c.save();c.setLineDash([4,4])
    outlineRect(bx,by,64,40,4,null,'rgba(125,121,111,.48)',1.6)
    c.restore()
   }else{
    outlineRect(bx,by,64,40,4,'#e4e0d1','#191a18',2.2)
    box(bx+46,by+2,16,36,'#ccc6b6')
    dot(bx+22,by+20,5,'#191a18')
   }
  }
 }
 // Diagonal red/terracotta cross-out over removed lower 8 parts
 if(crossP>0){
  line(72,272,72+336*crossP,386,'#d0643a',3.5)
  line(408,272,408-336*crossP,386,'#d0643a',3.5)
 }
 outlineRect(76,408,162,34,4,'#e4e0d1','#191a18',2)
 txt('@{t11} 24 @{t12}',157,425,14,'#57534e','center',800)
 if(crossP>.4)line(96,425,218,425,'#d0643a',2.8)

 // RIGHT COLUMN: New streamlined joint (blush-salmon #F4D7CA + circular screw-rotation arrow + CLICK! + Approval Stamp!)
 txt('@{t13}  ·  4 @{t14}',504,174,16,'#d0643a','left',800)
 // Assembled isometric desk miniature in blush-salmon & tan
 outlineRect(524,254,228,22,3,'#f4d7ca','#191a18',2.6)
 ;[546,592,684,730].forEach((lx,i)=>{
  outlineRect(lx,276,14,i%2?68:82,2,'#e4e0d1','#191a18',2.2)
 })
 // Animated circular bolt-tightening arrow (t=3.0..4.25s)
 const turnA=ramp(3.0,4.25)
 local(638,242,0,()=>{
  dot(0,0,10,'#d0643a');ring(0,0,10,'#191a18',2)
  local(0,0,turnA*pi*2,()=>line(-6,0,6,0,'#f0eee4',2.5))
 })
 stroke('M606 234A34 34 0 1 1 666 254',turnA,'#d0643a',3.2,false)
 if(turnA>.85){
  txt('CLICK!',638,202,15,'#d0643a','center',900,'Menlo')
 }

 // Stick-figure mascot jumping & raising both arms in celebration!
 const hop=time>4.55?Math.abs(sin((time-4.55)*7))*-10:0
 drawMascotFig(842,324+hop,1.02,time>4.2)
 if(time>4.65){
  // Crisp comic celebration lines around mascot
  line(802,248+hop,790,238+hop,'#d0643a',2.4)
  line(842,238+hop,842,224+hop,'#d0643a',2.4)
  line(882,248+hop,894,238+hop,'#d0643a',2.4)
 }

 // Bold circular terracotta-orange Rubber Approval Stamp slamming down at t=4.15..4.62s!
 const stampP=ramp(4.15,4.62)
 if(stampP>0){
  local(584,388,-.12,()=>{
   const sc=1.42-.42*stampP
   c.save();c.globalAlpha=stampP;c.scale(sc,sc)
   ring(0,0,50,'#d0643a',4.5)
   ring(0,0,42,'rgba(208,100,58,.45)',1.5)
   path('M-18 -2L-4 14L22 -14','#d0643a',6)
   txt('@{t15}',0,27,12,'#d0643a','center',900)
   c.restore()
  })
 }

 // Bottom right step verification ticks lighting up 4.35s -> 5.15s + bold terracotta hero summary banner expanding 4.75s -> 5.45s!
 const checks=['@{t16}','@{t17}','@{t18}']
 checks.forEach((ck,i)=>{
  const cf=ramp(4.3+i*.32,4.65+i*.32)
  const cx=664,cy=360+i*24
  outlineRect(cx,cy-8,16,16,3,cf>.5?'#d0643a':'#f0eee4','#191a18',1.8)
  if(cf>.5)path('M'+(cx+3)+' '+cy+'L'+(cx+7)+' '+(cy+4)+'L'+(cx+13)+' '+(cy-4),'#f0eee4',2.2)
  txt(ck,cx+24,cy,13,cf>.5?'#191a18':'#7d796f','left',700)
 })
 const banP=ramp(4.72,5.42)
 if(banP>0){
  c.save();c.globalAlpha=banP
  const bw=416*banP
  outlineRect(496,434,bw,42,6,'#d0643a','#191a18',2.4)
  if(banP>.45)txt('@{t19} 67%   ·   5 @{t20} ✓',704,455,16,'#f0eee4','center',800)
  c.restore()
 }

 txt('@{t5} · @{t21}',44,496,11,'#7d796f','left',600)
 txt('2 / 2',916,496,12,'#7d796f','right',700,'Menlo')
 c.restore()
}

// Horizontal manual page-slide wipe (t=2.1..2.75s) with moving vertical seam shadow!
const slideP=ramp(2.1,2.75)
if(slideP<=.001){
 drawPage1()
}else if(slideP>=.999){
 drawPage2(0)
}else{
 drawPage1()
 const px=960*(1-slideP)
 // Thin drop-shadow along sliding left edge of Page 2
 const seamG=c.createLinearGradient(px-34,0,px,0)
 seamG.addColorStop(0,'rgba(25,26,24,0)');seamG.addColorStop(1,'rgba(25,26,24,.3)')
 box(px-34,0,34,540,seamG)
 drawPage2(px)
 line(px,0,px,540,'rgba(25,26,24,.45)',1.5)
}
```

### X29 · Whiteboard lecture

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Physical whiteboard lecture: silver aluminum double-bezel, smudge & ghost palimpsest layer, live hand+navy sleeve holding eraser/markers drawing compound vs linear growth
const ramp=(a,b)=>ease((time-a)/(b-a))
const clamp01=v=>Math.min(1,Math.max(0,v))
function txt(s,x,y,sz,col,align='left',w=700,fam='"Kaiti SC","PingFang SC",sans-serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}

// Parametric polyline progressive tracer (returns current tip [x,y] when actively drawing!)
function traceLine(pts,prog,col,w=3.8){
 const p=clamp01(prog)
 if(p<=0)return null
 let tot=0
 const segs=[]
 for(let i=1;i<pts.length;i++){
  const dx=pts[i][0]-pts[i-1][0],dy=pts[i][1]-pts[i-1][1],len=Math.hypot(dx,dy)
  segs.push({a:pts[i-1],b:pts[i],len});tot+=len
 }
 let rem=tot*p,tip=pts[0]
 c.save();c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(pts[0][0],pts[0][1])
 for(const sg of segs){
  if(rem>=sg.len){c.lineTo(sg.b[0],sg.b[1]);rem-=sg.len;tip=sg.b}
  else{
   const k=sg.len>0?rem/sg.len:0
   tip=[sg.a[0]+(sg.b[0]-sg.a[0])*k,sg.a[1]+(sg.b[1]-sg.a[1])*k]
   c.lineTo(tip[0],tip[1]);break
  }
 }
 c.stroke();c.restore()
 return p<1?tip:null
}

// Hand & forearm in navy sleeve (#2F4A77) + warm skin (#F0C3A2) entering diagonally from bottom-right holding dry-erase marker or blue block eraser!
function drawHandTool(tx,ty,col,isEraser=false){
 c.save();c.translate(tx,ty);c.rotate(.58)
 // Subtle contact shadow on whiteboard
 c.save();c.globalAlpha=.18;c.translate(8,12)
 box(-10,-16,28,150,'#1e293b',10)
 c.restore()
 if(isEraser){
  // Blue block eraser (#2F5BD6 body + gray felt base)
  box(-34,-20,68,26,'#64748b',5)
  box(-34,-34,68,20,'#2f5bd6',5)
  // Fingers gripping eraser
  box(-22,-18,46,20,'#f0c3a2',9)
  path('M-18 -2L30 -16L138 68L92 114L-8 24Z','#e4b28e')
  // Navy sleeve forearm extending off bottom-right
  local(104,88,.66,()=>box(-12,-34,240,68,'#2f4a77',12))
 }else{
  // Dry-erase marker tip, white barrel & colored cap
  path('M0 0L-6 -18H6Z',col)
  box(-9,-128,18,110,'#f1f2f0',4)
  c.strokeStyle='#cbd5e1';c.lineWidth=1;c.strokeRect(-9,-128,18,110)
  box(-9,-132,18,30,col,4)
  box(-6,-62,12,26,col,2)
  // Articulated right hand gripping marker
  path('M4 -24Q26 -42 54 -34L126 32L86 78L16 14Q-6 0 4 -24Z','#e6b490')
  // Curled fingers over barrel
  for(let f=0;f<3;f++)box(-14+f*3,-58+f*16,34,14,'#f0c3a2',7)
  // Thumb resting opposite
  path('M-16 -32Q-2 -44 16 -34L12 -18Q-6 -18 -16 -32Z','#f7d2b5')
  // Navy sleeve cuff & forearm
  local(96,50,.68,()=>box(-10,-36,260,72,'#2f4a77',12))
 }
 c.restore()
}

// 1. Physical whiteboard inside silver/gray beveled aluminum double-frame (#B4B8C0 -> #F5F5F3)
bg('#cfd4dc')
box(16,14,928,512,'#a4aab4',10)
box(24,22,912,496,'#e4e7ec',7)
box(32,30,896,480,'#f7f7f5',4)
// Pre-existing faint dry-erase cleaning-smudge arcs baked onto board
c.save();c.lineCap='round'
for(let i=0;i<7;i++){
 path('M'+(90+i*98)+' '+(88+(i%3)*110)+'Q'+(240+i*76)+' '+(128+(i%2)*90)+' '+(380+i*62)+' '+(96+(i%3)*115),'rgba(120,128,140,.045)',28)
}
c.restore()

// 2. Signature palimpsest / faint ghost echo watermark of previous lecture behind current drawing
c.save();c.globalAlpha=.075
txt('@{t1}: y = kx + b',114,220,24,'#24262e','left',700)
line(110,248,360,248,'#24262e',2)
txt('@{t2}',580,152,20,'#24262e','left',700)
c.restore()

// 3. Beat 1 (0.0..0.75s): Blue block eraser wipes away old wrong note on top-right!
const eraseP=ramp(.05,.72)
c.save();c.beginPath();c.rect(558+250*eraseP,62,270,56);c.clip()
txt('@{t3}: 10@{t4} 2 @{t5}',568,90,20,'#6b7280','left',700)
c.restore()

// Section slug: circled numeral ① + handwritten title + orange accent underline (0.65..1.45s)
const headP=ramp(.65,1.25)
const ulPts=[[116,112],[210,114],[312,110],[418,113]]
let activeTip=null,activeCol='#24262e',activeEraser=false
if(eraseP<1){
 activeTip=[566+236*eraseP,94+sin(eraseP*pi*6)*12];activeEraser=true
}
// Circled ① drawn in black ink
const c1Pts=[]
for(let a=0;a<=18;a++){const ang=-pi/2+a*pi*2/18;c1Pts.push([84+cos(ang)*19,86+sin(ang)*19])}
const tC1=traceLine(c1Pts,ramp(.62,.92),'#24262e',2.8)
if(tC1){activeTip=tC1;activeCol='#24262e'}
c.save();c.globalAlpha=headP
txt('1',84,87,20,'#24262e','center',800,'Helvetica Neue')
const titleStr='@{t6}'
txt(titleStr.slice(0,Math.ceil(titleStr.length*headP)),116,86,28,'#24262e','left',800)
c.restore()
const tUl=traceLine(ulPts,ramp(1.05,1.42),'#de7426',4)
if(tUl){activeTip=tUl;activeCol='#de7426'}

// 4. Hand-drawn wavy Coordinate Axes (t=1.25..1.95s)
const yAxis=[[136,422],[135,342],[137,256],[136,164]]
const xAxis=[[136,422],[288,424],[456,420],[634,422]]
const tYA=traceLine(yAxis,ramp(1.22,1.62),'#24262e',3.4)
const tXA=traceLine(xAxis,ramp(1.58,1.98),'#24262e',3.4)
if(tYA){activeTip=tYA;activeCol='#24262e'}
if(tXA){activeTip=tXA;activeCol='#24262e'}
c.save();c.globalAlpha=ramp(1.75,2.05)
path('M130 174L136 160L142 174','#24262e',3)
path('M622 416L636 422L622 428','#24262e',3)
txt('@{t7} V',82,174,15,'#24262e','center',700)
txt('@{t8} T (@{t9})',592,448,15,'#24262e','center',700)
// Hand-drawn year ticks along X axis
;[[236,'3@{t9}'],[356,'6@{t9}'],[476,'9@{t9}'],[586,'12@{t9}']].forEach(([tx,lb])=>{
 line(tx,418,tx,428,'#24262e',2.2);txt(lb,tx,444,12,'#475569','center',600)
})
c.restore()

// 5. Beat 2 (2.0..3.85s): Blue marker draws Linear Growth line, Red/Orange marker sweeps Compound Curve!
const linPts=[]
for(let k=0;k<=16;k++)linPts.push([138+k*28,420-k*8.2+sin(k*1.3)*1.1])
const tLin=traceLine(linPts,ramp(2.0,2.72),'#1b4dc6',4)
if(tLin){activeTip=tLin;activeCol='#1b4dc6'}
c.save();c.globalAlpha=ramp(2.55,2.9)
txt('@{t10}',514,316,16,'#1b4dc6','left',700)
c.restore()

const compPts=[]
for(let k=0;k<=24;k++){
 const f=k/24,cx=138+f*448,cy=420-264*Math.pow(f,2.38)+sin(k*.9)*1.1
 compPts.push([cx,cy])
}
const compP=ramp(2.75,3.95)
const tComp=traceLine(compPts,compP,'#d5382b',4.8)
if(tComp){activeTip=tComp;activeCol='#d5382b'}

// Hand-hatched orange gap fill once compound curve pulls away (t=3.75..4.35s)
const hatchP=ramp(3.75,4.35)
if(hatchP>0){
 c.save();c.globalAlpha=.26*hatchP
 for(let hx=360;hx<=574;hx+=18){
  const f=(hx-138)/448,yTop=420-264*Math.pow(f,2.38),yBot=420-f*131
  if(yBot-yTop>8)line(hx,yTop+4,hx-6,yBot-4,'#de7426',2.2)
 }
 c.restore()
 txt('@{t11}',596,162,19,'#d5382b','left',800)
}

// 6. Beat 3 (4.0..5.8s): Red hand-drawn oval circling inflection point + Struck-through comparison + Green Checkmark Shield!
const ovalPts=[]
for(let a=0;a<=20;a++){const ang=a*pi*2/20;ovalPts.push([388+cos(ang)*32,334+sin(ang)*22])}
const tOv=traceLine(ovalPts,ramp(4.02,4.52),'#d5382b',3.2)
if(tOv){activeTip=tOv;activeCol='#d5382b'}
c.save();c.globalAlpha=ramp(4.35,4.7)
txt('@{t12}',388,374,15,'#d5382b','center',800)
c.restore()

// Right-side comparison block: "12@{t13}: 3.4× (red strike) -> 9.8× (blue)"
const cmpF=ramp(4.5,4.95)
if(cmpF>0){
 c.save();c.globalAlpha=cmpF
 txt('12 @{t14}',666,222,16,'#24262e','left',700)
 txt('3.4×',684,262,24,'#64748b','left',700,'Helvetica Neue')
 const stT=traceLine([[676,272],[742,250]],ramp(4.65,4.95),'#d5382b',3.5)
 if(stT){activeTip=stT;activeCol='#d5382b'}
 txt('→',756,262,22,'#24262e','left',800)
 txt('9.8×',784,262,30,'#1b4dc6','left',800,'Helvetica Neue')
 c.restore()
}

// Green checkmark shield drawn at bottom-right (t=5.0..5.55s)
const shPts=[[692,324],[728,312],[764,324],[758,368],[728,386],[698,368],[692,324]]
const tSh=traceLine(shPts,ramp(5.0,5.38),'#158a45',3.2)
const tCk=traceLine([[712,348],[724,362],[748,334]],ramp(5.32,5.6),'#158a45',4.2)
if(tSh){activeTip=tSh;activeCol='#158a45'}
if(tCk){activeTip=tCk;activeCol='#158a45'}
c.save();c.globalAlpha=ramp(5.2,5.6)
txt('@{t15}',780,342,16,'#158a45','left',800)
txt('@{t16}',780,368,14,'#475569','left',700)
c.restore()

// Running handwritten source footer bottom-left
txt('@{t17} · @{t18}',56,486,12,'#8b929e','left',500)

// Bottom aluminum marker tray & resting colored dry-erase pens
box(252,506,456,16,'#b4b8c0',4)
box(286,498,66,8,'#24262e',4);box(366,498,66,8,'#1b4dc6',4);box(446,498,66,8,'#d5382b',4);box(526,498,66,8,'#158a45',4)

// Draw live hand + tool (withdraws gently off bottom-right after 5.62s)
if(activeTip){
 drawHandTool(activeTip[0],activeTip[1],activeCol,activeEraser)
}else if(time>5.58){
 const outP=ramp(5.58,6.0)
 drawHandTool(748+180*outP,334+140*outP,'#158a45',false)
}
```

### X30 · Movie trailer

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Prestige luxury movie trailer teaser: 2.5:1 letterbox, warm dark-umber dust sky, gilded serif stat card -> dusk skyline lighting up -> wide-tracked title '@{t1} @{t2} @{t3} @{t4}'
const ramp=(a,b)=>ease((time-a)/(b-a))
const win=(a,b,d,e)=>ramp(a,b)*(1-ramp(d,e))
function stxt(s,x,y,sz,col,align='center',w=600,fam='Georgia,"Songti SC",serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}

// 1. Warm near-black umber atmosphere (#150B09 -> #080404) with subtle radial vignette
bg('#0c0605')
const umb=c.createRadialGradient(480,270,30,480,270,520)
umb.addColorStop(0,'#26140f');umb.addColorStop(.55,'#140a08');umb.addColorStop(1,'#050202')
box(0,0,960,540,umb)

// Slow cinematic push-in across entire 6s runtime
const drift=ramp(0,5.8)

// 2. Layered atmospheric dusk city skyline awakening window-by-window behind lower horizon
const cityGlow=ramp(1.7,3.9)
shade(480,432,380*(.45+.55*cityGlow),'#e2a88233')
// Far skyline layer
for(let i=0;i<22;i++){
 const bw=34+rand(i*13)*32,bh=42+rand(i*29)*118
 const bx=i*46-18-drift*18,by=456-bh
 box(bx,by,bw,bh,'rgba(18,10,9,.85)')
 // Tiny warm champagne skyscraper windows lighting progressively
 for(let wy=by+10;wy<448;wy+=14){
  for(let wx=bx+6;wx<bx+bw-8;wx+=10){
   const thr=.3+rand(wx*7+wy*11)*.7
   const litA=clamp((cityGlow*1.45-thr)/.35)
   if(litA>0 && rand(wx*13+wy)>.58)box(wx,wy,4,5,'rgba(251,230,203,'+(litA*.55)+')')
  }
 }
}
// Near dark skyline silhouette framing left & right edges
const nearB=[[0,148,58],[58,108,46],[104,76,42],[794,88,52],[846,136,56],[902,164,62]]
nearB.forEach(([bx,bh,bw],i)=>{
 const by=456-bh
 box(bx,by,bw,bh,'#090505')
 for(let wy=by+12;wy<448;wy+=16){
  for(let wx=bx+8;wx<bx+bw-10;wx+=12){
   const litA=clamp((cityGlow*1.35-rand(wx*11+wy)*.9)/.3)
   if(litA>0 && rand(wx*5+wy)>.52)box(wx,wy,5,6,'rgba(229,175,129,'+(litA*.72)+')')
  }
 }
})

// 3. Sparse warm drifting dust/gold particles across the widescreen aperture
for(let i=0;i<44;i++){
 const px=(rand(i*19)*960+time*(9+rand(i*7)*14))%960
 const py=86+((rand(i*29)*360-time*(7+rand(i*11)*10)+360)%360)
 const pa=(.2+.38*sin(time*2.2+i))*(.65+.35*cityGlow)
 dot(px,py,.9+rand(i*3)*1.7,i%3?'rgba(255,250,240,'+pa+')':'rgba(229,175,129,'+pa+')')
}

// 4. Horizontal Anamorphic Champagne Lens-Flare Hairline (blooms on beats!)
const flare1=win(.25,.85,1.65,2.1)
const sweepP=ramp(2.15,3.75)
const flare3=ramp(3.75,4.55)
const baseFlare=Math.max(flare1*.75,win(2.1,2.6,3.4,3.85)*.9,flare3*.85)
if(baseFlare>.01){
 c.save();c.globalAlpha=baseFlare
 const fx=sweepP>0 && sweepP<1 ? 140+680*sweepP : 480
 shade(fx,266,240,'#e5af8144')
 const hg=c.createLinearGradient(0,266,960,266)
 hg.addColorStop(0,'rgba(255,249,240,0)');hg.addColorStop(.5,'rgba(255,249,240,.82)');hg.addColorStop(1,'rgba(255,249,240,0)')
 box(0,265,960,2.2,hg)
 c.restore()
}

// ACT 1 (0.0s - 2.05s): Prestige Hero Stat Screen ('4–13 MIN' template from upstream X30!)
const a1=win(.12,.68,1.72,2.15)
if(a1>.01){
 c.save();c.globalAlpha=a1
 local(480,264,0,()=>{
  const sc=.97+.05*ramp(0,2.1)
  c.scale(sc,sc)
  shade(0,-12,180,'#e5af8133')
  stxt('@{t5}  @{t6}  @{t7}  @{t8}  @{t9}',0,-76,13,'#e5af81','center',700,'"PingFang SC",sans-serif')
  c.shadowColor='rgba(255,245,220,.45)';c.shadowBlur=22
  stxt('4 – 13  MIN',0,-16,66,'#fff9f0','center',700,'Georgia,serif')
  c.shadowBlur=0
  line(-120,30,120,30,'#9a7562',1.2)
  stxt('@{t10}',0,58,18,'#fbe6cb','center',500,'"Songti SC",serif')
  stxt('@{t11}  ·  @{t12}',0,86,12,'#b0a6a5','center',500,'"PingFang SC",sans-serif')
 })
 c.restore()
}

// ACT 2 (2.05s - 3.75s): Hushed Poetic Bridge Over Awakening Skyline + Travelling Light Sweep
const a2=win(2.05,2.55,3.35,3.8)
if(a2>.01){
 c.save();c.globalAlpha=a2
 local(480,264,0,()=>{
  const sc=.96+.06*ramp(2.05,3.8)
  c.scale(sc,sc)
  stxt('CHAPTER  XI  ·  NEXT  EPISODE',0,-42,12,'#e5af81','center',700,'Menlo')
  stxt('@{t13}  @{t1}  @{t2}  @{t14}  @{t15}  @{t16}  @{t17}  @{t18}  @{t19}  @{t20}',0,6,30,'#fff9f0','center',600,'"Songti SC",Georgia,serif')
  line(-96,42,96,42,'#9a7562',1)
  stxt('@{t21}',0,66,14,'#b0a6a5','center',500,'"PingFang SC",sans-serif')
 })
 c.restore()
}

// ACT 3 (3.55s - 6.0s): Monumental Wide-Tracked Gilded Serif Title '@{t1} @{t2} @{t3} @{t4}' + Champagne Light Sweep!
const a3=ramp(3.55,4.35),sub3=ramp(4.25,4.95),date3=ramp(4.85,5.5)
if(a3>.01){
 c.save();c.globalAlpha=a3
 local(480,254,0,()=>{
  const sc=.94+.09*ramp(3.75,5.9)
  c.scale(sc,sc)
  shade(0,-4,230,'#e2a88238')
  // Vertical champagne-gold gradient fill on wide-tracked serif wordmark
  const tg=c.createLinearGradient(0,-44,0,32)
  tg.addColorStop(0,'#fff9f0');tg.addColorStop(.55,'#fbe6cb');tg.addColorStop(1,'#d5a37e')
  c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=26
  stxt('@{t1}   @{t2}   @{t3}   @{t4}',0,-8,68,tg,'center',700,'"Songti SC",Georgia,serif')
  c.shadowBlur=0
  // Horizontal bronze divider expanding from center
  const dw=168*sub3
  line(-dw,42,dw,42,'#9a7562',1.3)
  c.save();c.globalAlpha=sub3
  stxt('@{t22}  @{t23}  @{t24}  @{t25}  @{t26}  @{t27}    ·    @{t28}  @{t29}  @{t23}  @{t30}',0,68,15,'#e5af81','center',600,'"PingFang SC",sans-serif')
  c.restore()
  c.save();c.globalAlpha=date3
  stxt('2 0 2 6   ·   @{t31}  @{t32}  @{t33}  @{t34}',0,96,12,'#b0a6a5','center',600,'Menlo')
  c.restore()
 })
 c.restore()
 // Travelling light sweep across the title on arrival (3.85..4.65s)
 const lsP=ramp(3.85,4.65)
 if(lsP>0 && lsP<1){
  const sx=180+600*lsP
  shade(sx,246,110,'#fff9f055')
 }
}

// 5. Permanent Ultra-Wide ~2.5:1 Matte-Black Cinema Letterbox Bars
box(0,0,960,82,'#000000')
box(0,458,960,82,'#000000')
// Subtle dim gray persistent source/trailer credit inside lower letterbox
stxt('@{t35}  ·  @{t36}',480,499,11,'rgba(176,166,165,.58)','center',500,'"PingFang SC",sans-serif')
```

### X31 · Math proof lecture

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 3Blue1Brown-meets-textbook math proof lecture: near-black #0a0b0f panel, live Pythagorean area-shearing proof (a² + b² -> c²) & color-coded Q.E.D. deduction
const ramp=(a,b)=>ease((time-a)/(b-a))
function txt(s,x,y,sz,col,align='left',w=600,fam='Georgia,"Songti SC",serif'){
 c.save();c.fillStyle=col;c.font=w+' '+sz+'px '+fam;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}
function poly(pts,fill,stk,lw=2){
 c.save();c.beginPath()
 pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.closePath()
 if(fill){c.fillStyle=fill;c.fill()}
 if(stk){c.strokeStyle=stk;c.lineWidth=lw;c.stroke()}
 c.restore()
}
function lerpPt(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function lerpPoly(p1,p2,t){return p1.map((pt,i)=>lerpPt(pt,p2[i],t))}

// 1. Flat near-black navy lecture canvas (#0a0b0f) with faint off-center radial glow
bg('#0a0b0f')
shade(300,275,380,'#17253a55')
// Faint textbook coordinate grid lines on left proof stage
for(let gx=48;gx<=520;gx+=32)line(gx,106,gx,484,'rgba(199,199,201,.04)',1)
for(let gy=106;gy<=484;gy+=32)line(48,gy,520,gy,'rgba(199,199,201,.04)',1)

// 2. Consistent Academic Slide Header Anatomy (small serif series title + gold lemma subtitle)
const hdrP=ramp(0,.65)
c.save();c.globalAlpha=hdrP
txt('@{t1}  ·  @{t2} 47',50,42,14,'#c7c7c9','left',600)
const lemmaTxt=time<2.05?'@{t3} 1.  @{t4}':time<3.95?'@{t3} 2.  @{t5}':'@{t6} 1.  @{t7}'
txt(lemmaTxt,50,68,18,'#fed74b','left',700,'"PingFang SC",sans-serif')
line(50,88,910,88,'rgba(199,199,201,.14)',1)
c.restore()

// 3. Exact Geometric Coordinates for 3-4-5 Right Triangle & Euclid/3B1B Area-Shearing Proof (1 unit = 30px: c=150, a=90, b=120, AH=54, HB=96, CH=72)
// Right triangle vertices: (196,314), (250,242), (346,314); altitude foot (250,314).
// Shear 1 slides a² & b² parallel to legs until top vertices meet at (250,92); Shear 2 slides vertically into exact 54×150 & 96×150 halves of c²!
const sqA=[[196,314],[250,242],[178,188],[124,260]]
const paraA=[[196,314],[250,242],[250,92],[196,164]]
const rectA=[[196,314],[250,314],[250,464],[196,464]]

const sqB=[[250,242],[346,314],[418,218],[322,146]]
const paraB=[[250,242],[346,314],[346,164],[250,92]]
const rectB=[[250,314],[346,314],[346,464],[250,464]]

// Animation phases across 0..6s:
// Beat 1 (0..2.0s): Triangle draws on + squares a² & b² unfold outward
// Beat 2 (2.0..3.9s): Area-preserving shear (sqA->paraA->rectA, sqB->paraB->rectB) with dashed altitude & guide rails
// Beat 3 (3.9..6.0s): Gold hypotenuse square c² locks with 5x5 lattice + Q.E.D. golden reveal box!
const pTri=ramp(.15,1.05),pSq=ramp(.85,1.85)
const shA1=ramp(2.05,2.72),shA2=ramp(2.8,3.45)
const shB1=ramp(2.35,3.02),shB2=ramp(3.1,3.78)
const pFuse=ramp(3.85,4.55)

// Subtle dashed guide lines during shear (vertical rails at x=196, 250, 346)
const guideA=ramp(1.9,2.35)*(1-.55*ramp(4.0,4.6))
if(guideA>.01){
 c.save();c.globalAlpha=guideA;c.setLineDash([4,5])
 line(196,154,196,468,'rgba(90,196,220,.45)',1.2)
 line(250,92,250,468,'rgba(254,215,75,.55)',1.4)
 line(346,154,346,468,'rgba(138,182,121,.45)',1.2)
 c.restore()
}

// Ghost original outlines of a² & b² remaining faintly behind during shear (so viewer sees where area came from!)
if(shA1>.02){
 c.save();c.setLineDash([4,4])
 poly(sqA,null,'rgba(90,196,220,.26)',1.2)
 poly(sqB,null,'rgba(138,182,121,.26)',1.2)
 c.restore()
}

// Hypotenuse square c² target outline beneath AB
const cBoxA=ramp(1.4,2.1)
if(cBoxA>0){
 c.save();c.globalAlpha=cBoxA
 poly([[196,314],[346,314],[346,464],[196,464]],'rgba(254,215,75,'+(.04+.12*pFuse)+')','rgba(254,215,75,'+(.35+.65*pFuse)+')',pFuse>.5?2.6:1.3)
 // 5x5 unit lattice fading in as squares fuse
 if(pFuse>.1){
  c.save();c.globalAlpha=pFuse*.28
  for(let k=1;k<5;k++){
   line(196+k*30,314,196+k*30,464,'#fed74b',1)
   line(196,314+k*30,346,314+k*30,'#fed74b',1)
  }
  c.restore()
 }
 c.restore()
}

// Active morphing polygon for a² (cyan #5ac4dc)
if(pSq>.01){
 const curA=shA2>0?lerpPoly(paraA,rectA,shA2):shA1>0?lerpPoly(sqA,paraA,shA1):lerpPoly([[196,314],[250,242],[250,242],[196,314]],sqA,pSq)
 const gA=c.createLinearGradient(124,140,250,464)
 gA.addColorStop(0,'rgba(90,196,220,.36)');gA.addColorStop(1,'rgba(35,71,85,.52)')
 poly(curA,gA,'#5ac4dc',2)
 const cAx=(curA[0][0]+curA[1][0]+curA[2][0]+curA[3][0])/4
 const cAy=(curA[0][1]+curA[1][1]+curA[2][1]+curA[3][1])/4
 txt('a² = 9',cAx,cAy,15,'#9be3f4','center',700)
}
// Active morphing polygon for b² (sage green #8ab679)
if(pSq>.01){
 const curB=shB2>0?lerpPoly(paraB,rectB,shB2):shB1>0?lerpPoly(sqB,paraB,shB1):lerpPoly([[250,242],[346,314],[346,314],[250,242]],sqB,pSq)
 const gB=c.createLinearGradient(250,140,418,464)
 gB.addColorStop(0,'rgba(138,182,121,.34)');gB.addColorStop(1,'rgba(44,78,48,.48)')
 poly(curB,gB,'#8ab679',2)
 const cBx=(curB[0][0]+curB[1][0]+curB[2][0]+curB[3][0])/4
 const cBy=(curB[0][1]+curB[1][1]+curB[2][1]+curB[3][1])/4
 txt('b² = 16',cBx,cBy,16,'#b9deab','center',700)
}

// Right Triangle Rt△ABC drawn crisply on top
stroke('M196 314L250 242L346 314Z',pTri,'#f4f5f7',3,false)
c.save();c.globalAlpha=pTri
// Right angle bracket at C(250,242)
path('M243 251L252 258L259 249','#fed74b',2)
txt('a = 3',210,268,13,'#5ac4dc','right',700)
txt('b = 4',308,268,13,'#8ab679','left',700)
txt('c = 5',271,302,13,'#fed74b','center',700)
c.restore()

// Gold fused c² label appearing once both halves lock inside the hypotenuse square
if(pFuse>.2){
 c.save();c.globalAlpha=pFuse
 box(220,428,102,26,'rgba(10,11,15,.84)',6)
 txt('c² = 25',271,441,16,'#fed74b','center',800)
 c.restore()
}

// 4. Right-Hand Worked Proof Deduction Panel (color-coded equations building term-by-term!)
const rx=494,rw=416
box(rx,108,rw,376,'rgba(255,255,255,.025)',10)
c.strokeStyle='rgba(199,199,201,.14)';c.lineWidth=1.2;c.beginPath();c.roundRect(rx,108,rw,376,10);c.stroke()

// Step 1: Given values (t=0.5..1.6s)
const s1=ramp(.55,1.25)
c.save();c.globalAlpha=s1
txt('STEP 01  ·  @{t8}',rx+22,136,11,'#807f7d','left',700,'Menlo')
txt('S₁ = a² = 9',rx+24,166,22,'#5ac4dc','left',700)
txt(',',rx+146,166,22,'#c7c7c9','left',600)
txt('S₂ = b² = 16',rx+166,166,22,'#8ab679','left',700)
txt('@{t9} Rt△ABC @{t10} a = 3@{t11}b = 4',rx+24,194,12,'#8e94a0','left',500,'"PingFang SC",sans-serif')
c.restore()

// Step 2: Area-preserving shear (t=2.1..3.4s)
const s2=ramp(2.1,2.85)
c.save();c.globalAlpha=s2
line(rx+22,216,rx+rw-22,216,'rgba(199,199,201,.1)',1)
txt('STEP 02  ·  @{t12}',rx+22,238,11,'#ca6f74','left',700,'Menlo')
txt('S₁ → 54 × 150',rx+24,268,18,'#5ac4dc','left',700)
txt('+',rx+168,268,18,'#ca6f74','center',700)
txt('S₂ → 96 × 150',rx+184,268,18,'#8ab679','left',700)
txt('@{t13}',rx+24,296,12,'#8e94a0','left',500,'"PingFang SC",sans-serif')
c.restore()

// Step 3: Color-coded numeric summation building left-to-right (t=3.45..4.45s)
const s3a=ramp(3.45,3.85),s3b=ramp(3.75,4.15),s3c=ramp(4.05,4.45)
if(s3a>.01){
 line(rx+22,318,rx+rw-22,318,'rgba(199,199,201,.1)',1)
 c.save();c.globalAlpha=s3a
 txt('STEP 03  ·  @{t14}',rx+22,340,11,'#fed74b','left',700,'Menlo')
 txt('9',rx+34,372,28,'#5ac4dc','left',700)
 c.restore()
 c.save();c.globalAlpha=s3b
 txt('+',rx+68,372,26,'#ca6f74','center',700)
 txt('16',rx+92,372,28,'#8ab679','left',700)
 c.restore()
 c.save();c.globalAlpha=s3c
 txt('=',rx+146,372,26,'#c7c7c9','center',700)
 txt('25  =  c²',rx+168,372,28,'#fed74b','left',700)
 c.restore()
}

// Step 4: Gold-outlined Q.E.D. Reveal Box (t=4.15..5.6s) + final perimeter gold trace sweep!
const s4=ramp(4.15,4.72),qedPulse=ramp(4.85,5.6)
if(s4>.01){
 c.save();c.globalAlpha=s4
 box(rx+20,402,rw-40,64,'rgba(254,215,75,'+(.1+.06*sin(time*5))+')',8)
 c.strokeStyle='#fed74b';c.lineWidth=2;c.beginPath();c.roundRect(rx+20,402,rw-40,64,8);c.stroke()
 txt('∴   a²  +  b²  =  c²',rx+42,434,26,'#fed74b','left',700)
 const qs=10+2.5*sin(time*6)*qedPulse
 box(rx+rw-56-qs/2,434-qs/2,qs,qs,'#fed74b',1.5)
 txt('Q.E.D.',rx+rw-72,434,11,'#c7c7c9','right',700,'Menlo')
 c.restore()
}
// Golden verification perimeter sweep tracing c² square between 4.5s and 5.65s
if(time>4.5)stroke('M196 314H346V464H196Z',ramp(4.5,5.65),'#fff3b0',3.2,false)

// 5. Dim gray persistent academic citation bottom-left
txt('@{t15} · @{t2} 47  |  @{t16}',50,512,11,'#676b74','left',500,'"PingFang SC",sans-serif')
```
