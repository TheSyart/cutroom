# Cutroom drawings · native-03

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### KT3 · Mobile type scale

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const s1=phase(0,1.65),s2=phase(1.85,3.45),s3=phase(3.55,5.15)
const invert=phase(1.95,3.05)
const mixCol=(a,b,k)=>{
 const p=a.map((v,i)=>Math.round(v+(b[i]-v)*k))
 return `rgb(${p[0]},${p[1]},${p[2]})`
}
const stageBg=mixCol([245,242,235],[20,22,26],invert)
const inkMain=mixCol([21,23,27],[246,244,238],invert)
const inkMuted=mixCol([98,103,114],[152,158,170],invert)
const ruleCol=mixCol([212,208,198],[46,50,58],invert)
const accent='#e84c1e',emerald='#149a58'
bg(stageBg)
for(let x=48;x<=912;x+=48)line(x,24,x,516,invert>.5?'rgba(255,255,255,.035)':'rgba(20,22,26,.04)',1)
for(let y=36;y<=504;y+=36)line(32,y,928,y,invert>.5?'rgba(255,255,255,.035)':'rgba(20,22,26,.04)',1)
for(let i=0;i<=36;i++){
 const tx=48+i*24,tallTick=i%6===0
 line(tx,22,tx,tallTick?34:28,ruleCol,tallTick?1.5:1)
 line(tx,518,tx,tallTick?506:512,ruleCol,tallTick?1.5:1)
}
const camScale=1+.035*phase(3.4,5.8)
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-480,-270)
const splitK=phase(2.05,3.55)
const deskW=876-304*splitK
const deskX=42,deskY=42,deskH=456
c.save()
c.shadowColor=invert>.5?'rgba(0,0,0,.48)':'rgba(20,22,26,.12)'
c.shadowBlur=28;c.shadowOffsetY=10
box(deskX,deskY,deskW,deskH,invert>.5?'#1c1f26':'#fcfbf8',10)
c.restore()
c.strokeStyle=invert>.5?'rgba(255,255,255,.14)':'#181a1f';c.lineWidth=1.6
c.beginPath();c.roundRect(deskX,deskY,deskW,deskH,10);c.stroke()
c.save()
c.beginPath();c.roundRect(deskX,deskY,deskW,deskH,10);c.clip()
const cardFg=invert>.5?'#f6f4ee':'#16181d'
const cardSub=invert>.5?'#9ca3af':'#5a606d'
line(deskX+26,deskY+52,deskX+deskW-26,deskY+52,invert>.5?'rgba(255,255,255,.12)':'rgba(22,24,29,.14)',1.2)
c.textAlign='left'
c.fillStyle=accent;c.font='700 11px "Menlo",monospace'
c.fillText('1920 × 1080 @{t1} · @{t2}',deskX+26,deskY+34)
const sealW=74,sealX=deskX+deskW-26-sealW
box(sealX,deskY+16,sealW,26,accent,4)
c.textAlign='center';c.fillStyle='#fff';c.font='800 12px "PingFang SC",sans-serif'
c.fillText('@{t3}',sealX+sealW/2,deskY+33)
if(deskW>620){
 c.textAlign='right';c.fillStyle=cardSub;c.font='600 11px "PingFang SC",sans-serif'
 c.fillText('@{t4} 36px ←',sealX-14,deskY+33)
}
const bands=[
 {y:deskY+66,h:76,dir:1,txt:'@{t5}',serif:true,sz:splitK>.5?46:58,wt:900},
 {y:deskY+142,h:74,dir:-1,txt:'@{t6}',serif:false,sz:splitK>.5?44:54,wt:800},
]
bands.forEach((b,idx)=>{
 c.save()
 c.beginPath();c.rect(deskX+20,b.y,deskW-40,b.h);c.clip()
 const slide=(1-phase(idx*.22,1.25+idx*.22))*130*b.dir
 const wipe=1-phase(.15+idx*.2,1.1+idx*.2)
 if(wipe>.01){
  box(deskX+24,b.y+8,(deskW-48)*wipe,b.h-16,idx===0?accent:cardFg,2)
 }
 c.textAlign='left';c.textBaseline='middle'
 c.fillStyle=cardFg
 c.font=`${b.wt} ${b.sz}px ${b.serif?'"Songti SC",Georgia,serif':'"PingFang SC","Helvetica Neue",sans-serif'}`
 c.fillText(b.txt,deskX+28+slide,b.y+b.h*.54)
 const calA=phase(1.0+idx*.25,1.9+idx*.25)
 if(calA>.02){
  c.globalAlpha=calA
  const rx=deskX+deskW-34
  line(rx,b.y+12,rx,b.y+b.h-12,accent,1.5)
  line(rx-6,b.y+12,rx+6,b.y+12,accent,1.5)
  line(rx-6,b.y+b.h-12,rx+6,b.y+b.h-12,accent,1.5)
  c.textAlign='right';c.fillStyle=accent;c.font='700 11px "Menlo",monospace'
  c.fillText(idx===0?'84px @{t7}':'64px @{t8}',rx-10,b.y+b.h*.52)
 }
 c.restore()
})
const tierA=phase(.85,2.05)
c.save();c.globalAlpha=tierA
const subY=deskY+244
box(deskX+28,subY-14,4,48,emerald,2)
c.textAlign='left';c.textBaseline='alphabetic'
c.fillStyle=cardFg;c.font='700 21px "PingFang SC",sans-serif'
c.fillText('@{t9} 38px@{t10}',deskX+42,subY+5)
c.fillStyle=cardSub;c.font='600 15px "PingFang SC",sans-serif'
c.fillText('@{t11} 28px@{t12}',deskX+42,subY+31)
const warnK=phase(2.35,3.4)
const microY=deskY+302
box(deskX+28,microY,deskW-56,42,invert>.5?'rgba(232,76,30,.12)':'#fff3ef',6)
c.textAlign='left';c.fillStyle=invert>.5?'#fca5a5':'#991b1b';c.font='500 11px "PingFang SC",sans-serif'
c.fillText('@{t13} 16px @{t14}',deskX+42,microY+25)
if(warnK>.02){
 line(deskX+38,microY+21,deskX+38+(deskW-150)*warnK,microY+21,accent,2.2)
 box(deskX+deskW-116,microY+9,76,24,accent,4)
 c.textAlign='center';c.fillStyle='#fff';c.font='800 11px "PingFang SC",sans-serif'
 c.fillText('@{t15}',deskX+deskW-78,microY+25)
}
c.restore()
const safeK=phase(1.3,2.5)
const safeY=deskY+deskH-82
c.save();c.globalAlpha=.25+.75*safeK
box(deskX+22,safeY,deskW-44,62,invert>.5?'rgba(20,154,88,.16)':'rgba(20,154,88,.10)',8)
c.setLineDash([6,4]);c.strokeStyle=emerald;c.lineWidth=1.6
c.strokeRect(deskX+22,safeY,deskW-44,62);c.setLineDash([])
c.textAlign='center';c.fillStyle=invert>.5?'#6ee7b7':'#0f766e';c.font='700 14px "PingFang SC",sans-serif'
c.fillText('@{t16}y ≥ 876px · @{t17}',deskX+deskW/2,safeY+36)
c.restore()
if(time>3.4){
 const scanP=(time-3.4)/2.2
 const sy=deskY+48+((scanP%1)*(deskH-96))
 const sg=c.createLinearGradient(0,sy-18,0,sy+4)
 sg.addColorStop(0,'rgba(20,154,88,0)');sg.addColorStop(1,'rgba(20,154,88,.28)')
 box(deskX+4,sy-18,deskW-8,22,sg)
 line(deskX+4,sy,deskX+deskW-4,sy,emerald,1.8)
}
c.restore()
if(splitK>.01){
 const mobX=648+(1-splitK)*320,mobY=42,mobW=270,mobH=456
 c.save()
 c.globalAlpha=splitK
 c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=32;c.shadowOffsetY=14
 box(mobX,mobY,mobW,mobH,'#0e1015',30)
 c.restore()
 c.save();c.globalAlpha=splitK
 c.strokeStyle='#525866';c.lineWidth=2.8
 c.beginPath();c.roundRect(mobX,mobY,mobW,mobH,30);c.stroke()
 box(mobX+mobW/2-36,mobY+12,72,12,'#1e222d',6)
 const scrX=mobX+14,scrY=mobY+34,scrW=mobW-28,scrH=mobH-52
 box(scrX,scrY,scrW,scrH,'#f7f5ee',18)
 c.save();c.beginPath();c.roundRect(scrX,scrY,scrW,scrH,18);c.clip()
 box(scrX,scrY,scrW,32,'#16181d')
 c.textAlign='center';c.fillStyle='#f7f5ee';c.font='700 11px "Menlo",monospace'
 c.fillText('← 390 px @{t18} →',scrX+scrW/2,scrY+20)
 c.textAlign='left';c.fillStyle='#16181d'
 c.font='900 26px "Songti SC",Georgia,serif'
 c.fillText('@{t5}',scrX+18,scrY+74)
 c.font='800 24px "PingFang SC",sans-serif'
 c.fillText('@{t6}',scrX+18,scrY+106)
 line(scrX+18,scrY+120,scrX+scrW-18,scrY+120,accent,2.5)
 const checks=[
  ['@{t19} ≥ 48px','@{t20}',3.2,3.85],
  ['@{t21} ≥ 28px','@{t22}',3.65,4.3],
  ['@{t23} 13.8 : 1','@{t24}',4.1,4.75],
 ]
 checks.forEach(([t1,t2,a,b],i)=>{
  const ok=phase(a,b)
  const cy=scrY+138+i*62+(1-ok)*14
  box(scrX+14,cy,scrW-28,52,ok>.7?'#eafaf1':'#ece9df',9)
  c.strokeStyle=ok>.7?emerald:'#cbd5e1';c.lineWidth=1.5
  c.beginPath();c.roundRect(scrX+14,cy,scrW-28,52,9);c.stroke()
  dot(scrX+34,cy+26,10,ok>.7?emerald:'#94a3b8')
  if(ok>.4){
   path(`M${scrX+29} ${cy+26}L${scrX+33} ${cy+30}L${scrX+40} ${cy+21}`,'#fff',2.2)
  }
  c.textAlign='left'
  c.fillStyle='#16181d';c.font='800 13px "PingFang SC",sans-serif'
  c.fillText(t1,scrX+52,cy+22)
  c.fillStyle='#4b5563';c.font='600 11px "PingFang SC",sans-serif'
  c.fillText(t2,scrX+52,cy+40)
 })
 const mSubY=scrY+scrH-54
 box(scrX+12,mSubY,scrW-24,40,'#16181d',8)
 c.textAlign='center';c.fillStyle='#f7f5ee';c.font='700 13px "PingFang SC",sans-serif'
 c.fillText('“@{t25}”',scrX+scrW/2,mSubY+25)
 if(time>3.7){
  const mp=((time-3.7)/1.9)%1
  const my=scrY+34+mp*(scrH-44)
  line(scrX+6,my,scrX+scrW-6,my,emerald,1.8)
 }
 c.restore()
 c.restore()
}
if(s3>.05){
 c.save();c.globalAlpha=s3
 const bx=596
 box(bx-24,244,82,52,emerald,26)
 c.textAlign='center';c.fillStyle='#fff';c.font='800 12px "PingFang SC",sans-serif'
 c.fillText('@{t26}',bx+17,266)
 c.font='700 11px "Menlo",monospace'
 c.fillText('100% @{t27}',bx+17,283)
 c.restore()
}
c.restore()
```

### TC1 · Risograph register

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const qT=Math.floor(time*12)/12
const stepPhase=(a,b)=>ease((qT-a)/(b-a))
bg('#eae0cc')
for(let x=40;x<=920;x+=40)line(x,20,x,520,'rgba(82,68,48,.06)',1)
for(let y=30;y<=510;y+=40)line(20,y,940,y,'rgba(82,68,48,.06)',1)
many(520,(i,a,b)=>{
 const w=2+rand(i+9)*7,ang=rand(i+33)*pi
 local(a*960,b*540,ang,()=>box(0,0,w,1,'rgba(92,70,44,.09)'))
})
function tornSheet(x,y,w,h,ang,paperCol,seed,drawFn){
 local(x,y,ang,()=>{
  const pts=[]
  const nx=18,ny=12
  for(let i=0;i<=nx;i++)pts.push([-w/2+w*i/nx,-h/2+(rand(seed+i)-.5)*5.5])
  for(let i=1;i<=ny;i++)pts.push([w/2+(rand(seed+40+i)-.5)*5.5,-h/2+h*i/ny])
  for(let i=1;i<=nx;i++)pts.push([w/2-w*i/nx,h/2+(rand(seed+80+i)-.5)*6.5])
  for(let i=1;i<ny;i++)pts.push([-w/2+(rand(seed+120+i)-.5)*5.5,h/2-h*i/ny])
  const d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z'
  c.save();c.translate(5,8);path(d,'rgba(28,22,16,.14)');c.restore()
  c.save();c.translate(2.8,3.2);path(d,'rgba(24,20,16,.28)');c.restore()
  path(d,paperCol)
  c.save()
  const clipP=new Path2D(d);c.clip(clipP)
  drawFn()
  c.restore()
 })
}
function tape(x,y,w,h,ang,col='rgba(235,219,178,.82)'){
 local(x,y,ang,()=>{
  box(-w/2+2,-h/2+2,w,h,'rgba(30,24,18,.14)',1)
  c.beginPath()
  c.moveTo(-w/2,-h/2)
  c.lineTo(w/2,-h/2)
  for(let i=0;i<=5;i++)c.lineTo(w/2-(i%2)*3,-h/2+h*i/5)
  c.lineTo(-w/2,h/2)
  for(let i=5;i>=0;i--)c.lineTo(-w/2+(i%2)*3,-h/2+h*i/5)
  c.closePath()
  c.fillStyle=col;c.fill()
 })
}
function drawEvidenceBoard(isLoupe=false){
 const drop1=stepPhase(0,.95)
 const drop2=stepPhase(.45,1.45)
 const reg=stepPhase(.7,2.35)
 const ox=2.4+(1-reg)*7.5,oy=1.8+(1-reg)*6.0
 if(drop1>.01){
  const s=1+(1-drop1)*.14
  local(338,266+(1-drop1)*-48,-.035+(1-drop1)*.08,()=>{
   c.scale(s,s)
   tornSheet(0,0,516,406,0,'#f7f1e3',11,()=>{
    line(-230,-156,230,-156,'#1e2024',2.2)
    line(-230,-151,230,-151,'#1e2024',.8)
    c.textAlign='left';c.fillStyle='#1e2024'
    c.font='900 13px "Songti SC",Georgia,serif'
    c.fillText('@{t1} · 1974@{t2}11@{t3}',-228,-166)
    c.textAlign='right';c.fillText('@{t4} 047-B',228,-166)
    c.textAlign='left';c.font='900 30px "Songti SC",Georgia,serif'
    c.fillText('@{t5}',-228,-114)
    line(-228,-98,228,-98,'rgba(30,32,36,.25)',1)
    box(-226,-82,296,216,'#efe6d2',2)
    c.save()
    c.beginPath();c.rect(-226,-82,296,216);c.clip()
    c.globalCompositeOperation='multiply'
    c.save();c.translate(-ox,-oy)
    box(-216,-72,276,196,'rgba(20,122,140,.16)')
    c.fillStyle='rgba(16,114,132,.78)'
    c.beginPath();c.rect(-216,-72,276,196)
    c.moveTo(-168,124);c.lineTo(-168,12);c.arc(-78,12,90,pi,0,false);c.lineTo(12,124);c.closePath()
    c.fill('evenodd')
    for(const k of [-1,1]){
     line(-78+k*14,18,-78+k*64,124,'rgba(16,114,132,.85)',3.2)
    }
    for(let r=0;r<7;r++){
     const ry=32+r*14,rw=18+r*9
     line(-78-rw,ry,-78+rw,ry,'rgba(16,114,132,.75)',2)
    }
    c.restore()
    c.save();c.translate(ox,oy)
    dot(-78,14,52,'rgba(217,72,59,.76)')
    path('M-212 88L-132 28L-36 28L48 -42','rgba(217,72,59,.88)',4.5)
    for(const [sx,sy] of [[-132,28],[-78,28],[-36,28],[12,-10]]){
     dot(sx,sy,6.5,'rgba(217,72,59,.95)')
     dot(sx,sy,2.5,'#f7f1e3')
    }
    c.restore()
    c.restore()
    for(let gx=-214;gx<=58;gx+=10){
     for(let gy=-70;gy<=124;gy+=10){
      const d2=(gx+78)**2+(gy-14)**2
      if(d2<68*68)dot(gx,gy,1.5,'rgba(247,241,227,.44)')
     }
    }
    c.textAlign='left';c.fillStyle='#2b2d32';c.font='700 13px "Songti SC",serif'
    c.fillText('@{t6}',86,-62)
    c.fillStyle='#4a463f';c.font='500 11px "PingFang SC",sans-serif'
    const copy=['1974@{t7}','@{t8}','@{t9}','@{t10}','@{t11}']
    copy.forEach((ln,idx)=>c.fillText(ln,86,-36+idx*20))
    body(86,72,132,5,'rgba(45,42,38,.28)')
    c.fillStyle='#1e2024';c.font='700 11px "Menlo",monospace'
    c.fillText('SCALE 1 : 2500 · ARCHIVE',-224,166)
   })
  })
 }
 if(drop2>.01){
  local(742,168+(1-drop2)*-55,.055-(1-drop2)*.09,()=>{
   tornSheet(0,0,282,196,0,'#dfc9a3',55,()=>{
    c.textAlign='left';c.fillStyle='#241f1a';c.font='800 15px "PingFang SC",sans-serif'
    c.fillText('@{t12}',-118,-64)
    line(-118,-50,118,-50,'rgba(36,31,26,.3)',1.2)
    ;[['@{t13}','0 — 4.2m','#8c7355'],['@{t14}','4.2 — 9.8m','#147a8c'],['@{t15}','9.8 — 14.6m','#d9483b']].forEach(([nm,dp,cl],k)=>{
     const y=-32+k*38
     box(-118,y,236,28,'rgba(255,250,240,.58)',3)
     box(-118,y,8,28,cl)
     c.fillStyle='#1e1b18';c.font='700 12px "PingFang SC",sans-serif';c.textAlign='left';c.fillText(nm,-100,y+18)
     c.fillStyle=cl;c.font='700 11px "Menlo",monospace';c.textAlign='right';c.fillText(dp,108,y+18)
    })
   })
  })
 }
 const polK=stepPhase(1.75,2.55)
 if(polK>.01){
  const ps=1+(1-polK)*.18
  local(714,368+(1-polK)*42,-.045,()=>{
   c.scale(ps,ps)
   box(-124,-108,256,222,'rgba(20,18,15,.26)',3)
   box(-128,-112,256,222,'#faf6ec',3)
   c.strokeStyle='rgba(30,28,24,.22)';c.lineWidth=1;c.strokeRect(-128,-112,256,222)
   box(-112,-96,224,154,'#182228',1)
   c.save();c.beginPath();c.rect(-112,-96,224,154);c.clip()
   shade(0,-18,118,'#265463cc')
   path('M-116 62V-98H116V62H68V-18Q68 -78 0 -78Q-68 -78 -68 -18V62Z','#0d1216')
   shade(0,-12,56,'#f6b95ecc')
   dot(0,-14,7,'#fff6d6')
   line(-8,0,-44,60,'rgba(246,185,94,.55)',2)
   line(8,0,44,60,'rgba(246,185,94,.55)',2)
   c.restore()
   c.textAlign='center';c.fillStyle='#2a2622';c.font='700 13px "Songti SC",serif'
   c.fillText('@{t16} · 1974.11',0,86)
  })
 }
 const tapeK=stepPhase(2.15,2.85)
 if(tapeK>.01){
  c.save();c.globalAlpha=tapeK
  tape(136,82,84,22,-.32)
  tape(548,88,78,22,.28)
  tape(712,254,88,22,-.08,'rgba(217,72,59,.78)')
  tape(858,92,72,20,.38)
  c.restore()
 }
 const markP=phase(2.45,3.45)
 if(markP>.01){
  pen('M216 276C222 238 296 234 306 276C316 318 238 334 214 298C198 274 236 244 288 252',markP,'#d93829',3.8)
  if(markP>.55){
   const arrP=clamp((markP-.55)/.45)
   pen('M312 292Q448 342 574 348',arrP,'#d93829',3.2)
  }
 }
 const stampK=stepPhase(3.05,3.65)
 if(stampK>.01){
  local(456,422,-.14,()=>{
   const sc=1+(1-stampK)*.28
   c.scale(sc,sc)
   c.globalAlpha=.88*stampK
   c.strokeStyle='#c93b2b';c.lineWidth=3.2
   c.strokeRect(-92,-28,184,56)
   c.lineWidth=1.4;c.strokeRect(-86,-22,172,44)
   c.textAlign='center';c.fillStyle='#c93b2b';c.font='900 18px "PingFang SC",sans-serif'
   c.fillText('@{t17} · @{t18}',0,2)
   c.font='700 10px "Menlo",monospace'
   c.fillText('VERIFIED FOLIO #1974',0,16)
  })
 }
}
const panK=phase(2.8,5.6)
c.save()
c.translate(480,270)
c.scale(1+.06*panK,1+.06*panK)
c.translate(-480-22*panK,-270-10*panK)
drawEvidenceBoard(false)
c.restore()
const loupeIn=phase(3.55,4.35)
if(loupeIn>.01){
 const drift=phase(3.6,5.85)
 const lx=218+drift*138,ly=318-drift*46,lr=86
 c.save()
 dot(lx+10,ly+14,lr+5,`rgba(20,16,12,${.26*loupeIn})`)
 local(lx,ly,2.32,()=>{
  box(-9,lr+2,18,26,'#b5893a',3)
  box(-12,lr+24,24,112,'#241e1a',8)
  box(-4,lr+32,4,94,'rgba(255,255,255,.16)',2)
 })
 c.beginPath();c.arc(lx,ly,lr,0,pi*2);c.save();c.clip()
 bg('#eae0cc')
 c.translate(lx,ly);c.scale(1.42,1.42);c.translate(-lx-16*panK,-ly-8*panK)
 drawEvidenceBoard(true)
 c.restore()
 const gl=c.createLinearGradient(lx-lr,ly-lr,lx+lr,ly+lr)
 gl.addColorStop(0,'rgba(255,255,255,.32)')
 gl.addColorStop(.38,'rgba(255,255,255,.04)')
 gl.addColorStop(1,'rgba(20,60,70,.12)')
 dot(lx,ly,lr,gl)
 ring(lx,ly,lr,'#c89b46',6.5)
 ring(lx,ly,lr-4,'#fdf3d7',1.5)
 ring(lx,ly,lr+3,'#5c4318',1.5)
 c.restore()
}
```

### TC2 · Folded paper light box

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const openK=phase(0,1.85)
const flyK=phase(1.45,4.65)
const cardK=phase(3.55,4.55)
const drift=sin(time*.85)
bg('#141110')
const cx=480,cy=256
const lamp=.35+.65*phase(.1,1.4)+.03*sin(time*3.2)
shade(cx,cy-14,390,'#e88b2e')
shade(cx,cy-18,245,'#ffd88a')
dot(cx,cy-24,56*lamp,'#fff8e3')
const p7x=cx-18*flyK+drift*3,p7y=cy-10*flyK
c.save()
c.globalAlpha=.88*openK
local(p7x+6,p7y+44,0,()=>{
 const pgCol='#a85724'
 box(-4,-98,8,98,pgCol)
 for(let t=0;t<4;t++){
  const w=26+t*14,y=-76+t*20
  path(`M${-w} ${y+10}Q0 ${y-4} ${w} ${y+10}L${w-8} ${y+15}H${-w+8}Z`,pgCol)
 }
})
const bProg=phase(1.2,5.8)
bird(p7x-72+bProg*136,p7y-38-bProg*22,.72,'#6b2f16')
bird(p7x-104+bProg*148,p7y-12-bProg*28,.54,'#873e1d')
c.restore()
const strata=[
 {col:'#f3cb83',edge:'#fff0c7',z:.14,archW:240,archH:156,ridge:338,seed:1},
 {col:'#e2a052',edge:'#fbd79c',z:.26,archW:310,archH:196,ridge:358,seed:2},
 {col:'#c46f33',edge:'#ecae72',z:.42,archW:392,archH:238,ridge:380,seed:3},
 {col:'#8d4527',edge:'#c47044',z:.60,archW:486,archH:284,ridge:404,seed:4},
 {col:'#4a4348',edge:'#7c7275',z:.82,archW:594,archH:334,ridge:430,seed:5},
 {col:'#29333d',edge:'#4f6272',z:1.08,archW:718,archH:392,ridge:462,seed:6},
 {col:'#171d24',edge:'#334150',z:1.38,archW:854,archH:454,ridge:498,seed:7},
]
 strata.forEach((st,i)=>{
 const fold=phase(i*.12,.88+i*.15)
 const zZoom=1+flyK*.34*st.z
 const px=cx+(drift*14-26*sin(flyK*pi*.85))*st.z
 const py=cy+(cos(time*.65)*5-10*flyK)*st.z
 const aw=st.archW*zZoom*.5,ah=st.archH*zZoom*.5
 c.save()
 c.translate(0,520);c.scale(1,.36+.64*fold);c.translate(0,-520)
 c.shadowColor='rgba(8,5,4,.62)'
 c.shadowBlur=18+i*4
 c.shadowOffsetY=5
 c.beginPath()
 c.rect(-120,-1600,1200,2300)
 c.moveTo(px-aw,py+ah)
 c.lineTo(px-aw,py-ah*.18)
 c.bezierCurveTo(px-aw,py-ah*.78,px-aw*.42,py-ah,px,py-ah*1.06)
 c.bezierCurveTo(px+aw*.42,py-ah,px+aw,py-ah*.78,px+aw,py-ah*.18)
 c.lineTo(px+aw,py+ah)
 c.closePath()
 c.fillStyle=st.col;c.fill('evenodd')
 c.restore()
 c.save()
 c.translate(0,520);c.scale(1,.36+.64*fold);c.translate(0,-520)
 c.beginPath()
 c.moveTo(px-aw,py+ah)
 c.lineTo(px-aw,py-ah*.18)
 c.bezierCurveTo(px-aw,py-ah*.78,px-aw*.42,py-ah,px,py-ah*1.06)
 c.bezierCurveTo(px+aw*.42,py-ah,px+aw,py-ah*.78,px+aw,py-ah*.18)
 c.lineTo(px+aw,py+ah)
 c.strokeStyle=st.edge;c.lineWidth=1.5;c.globalAlpha=.58;c.stroke()
 if(i===1||i===3){
  c.globalAlpha=.72
  const sgn=i===1?1:-1,cxCloud=px+sgn*(aw*.58),cyCloud=py-ah*.44
  local(cxCloud,cyCloud,0,()=>{
   dot(0,0,16,st.col);dot(-14,4,11,st.col);dot(15,4,12,st.col)
   box(-26,4,52,11,st.col,5)
   c.strokeStyle=st.edge;c.lineWidth=1;c.beginPath();c.arc(0,0,16,pi,0);c.stroke()
  })
 }
 if(i<6){
  c.globalAlpha=1
  c.beginPath();c.moveTo(-40,560)
  for(let x=-40;x<=1000;x+=16){
   const wx=(x-px)/zZoom
   const waveY=st.ridge+sin(wx*.011+st.seed*1.7)*(24-i*2.2)+cos(wx*.027+st.seed)*9
   c.lineTo(x,waveY)
  }
  c.lineTo(1000,560);c.closePath()
  c.fillStyle=st.col;c.fill()
  c.strokeStyle=st.edge;c.lineWidth=1.1;c.globalAlpha=.45;c.stroke()
 }
 if(i===2){
  c.globalAlpha=.92
  for(let cmIdx=0;cmIdx<3;cmIdx++){
   const cmX=px-74+cmIdx*34+flyK*42
   const cmY=st.ridge-8+sin((cmX-px)/zZoom*.011+st.seed*1.7)*18
   local(cmX,cmY,0,()=>{
    dot(-4,-8,4.5,st.col);dot(3,-9,5,st.col)
    box(-9,-7,17,7,st.col,3)
    line(-7,0,-8,8,st.col,1.8);line(5,0,6,8,st.col,1.8)
    path('M8 -6Q13 -12 13 -16',st.col,2.2);dot(14,-16,2.5,st.col)
   })
  }
 }
 if(i===5){
  c.globalAlpha=1
  local(px-aw+.8,py-ah*.28,0,()=>{
   path('M-16 -24L84 -8L66 8L-16 14Z',st.col)
   many(5,k=>dot(42+k*11,-4+(k%2)*7,12-k,st.col))
  })
 }
 c.restore()
})
many(220,(i,a,b)=>box(a*960,b*540,3+rand(i)*5,1,'rgba(255,238,205,.035)'))
many(26,(i,a,b)=>{
 const mx=220+a*520+sin(time*.7+i)*18
 const my=95+b*310-((time*14+i*19)%180)*.35
 const dist=Math.hypot(mx-cx,my-cy)
 if(dist<280)dot(mx,my,1.2+(i%3)*.6,`rgba(255,236,185,${.18+.22*sin(time*2+i)})`)
})
const railY=458
for(let k=2;k>=0;k--){
 const peek=phase(.9+k*.2,1.9+k*.2)
 box(52+k*8,railY-16-k*6+(1-peek)*30,176,52,k===0?'#2b2623':'#201c1a',4)
 c.strokeStyle='rgba(243,203,131,.28)';c.lineWidth=1
 c.strokeRect(52+k*8,railY-16-k*6+(1-peek)*30,176,52)
}
c.textAlign='left';c.fillStyle='#e7c68d';c.font='700 11px "Menlo",monospace'
c.fillText('@{t1} 01 — 07 / @{t2}',66,railY+8)
c.fillStyle='#a89f91';c.font='600 11px "PingFang SC",sans-serif'
c.fillText('@{t3} 18mm',66,railY+25)
if(cardK>.01){
 c.save()
 const tilt=.32+.68*cardK
 c.translate(658,504);c.scale(1,tilt);c.translate(-658,-504)
 c.globalAlpha=cardK
 c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=28;c.shadowOffsetY=8
 box(456,386,446,112,'#f6efe0',6)
 c.restore()
 if(cardK>.25){
  c.save()
  c.translate(658,504);c.scale(1,.32+.68*cardK);c.translate(-658,-504)
  c.globalAlpha=clamp((cardK-.25)/.75)
  c.strokeStyle='#c9642b';c.lineWidth=1.5
  c.strokeRect(466,395,426,94)
  box(466,395,7,94,'#e84c1e')
  c.textAlign='left'
  c.fillStyle='#c9642b';c.font='700 11px "Menlo",monospace'
  c.fillText('@{t4} · @{t5}257@{t6}',486,416)
  c.fillStyle='#1d1a17';c.font='900 22px "Songti SC",Georgia,serif'
  c.fillText('@{t7}',486,446)
  c.fillStyle='#574f46';c.font='600 13px "PingFang SC",sans-serif'
  c.fillText('@{t8} → @{t9} → @{t10}',486,472)
  for(let s=0;s<7;s++){
   box(836+s*6,410+(6-s)*4,4,26+s*4,strata[s].col,1)
  }
  c.restore()
 }
}
```

### TC3 · Radar and double exposure

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const boot=phase(0,1.35)
const lockK=phase(1.95,3.25)
const liftK=phase(3.45,4.55)
bg('#101317')
for(let x=36;x<=924;x+=36)for(let y=36;y<=504;y+=36){
 dot(x,y,.9,'rgba(244,245,247,.12)')
}
line(36,42,924,42,'rgba(244,245,247,.10)',1)
line(36,502,924,502,'rgba(244,245,247,.10)',1)
c.textAlign='left';c.fillStyle='#f4f5f7';c.font='800 14px "PingFang SC",sans-serif'
c.fillText('@{t1} · @{t2}',42,29)
c.textAlign='right';c.fillStyle='#149a58';c.font='700 12px "Menlo",monospace'
c.fillText('DEPTH SONAR + OTDR OPTICAL TRACE · LIVE',918,29)
const cx=278,cy=272,R0=196
c.save()
c.globalAlpha=boot
for(let d=0;d<72;d++){
 const a=d*pi*2/72,major=d%6===0
 const r1=R0+4,r2=R0+(major?13:8)
 line(cx+cos(a)*r1,cy+sin(a)*r1,cx+cos(a)*r2,cy+sin(a)*r2,major?'rgba(244,245,247,.48)':'rgba(244,245,247,.18)',major?1.5:1)
}
ring(cx,cy,R0,'rgba(244,245,247,.32)',1.8)
ring(cx,cy,R0*.68,'rgba(20,154,88,.24)',1)
ring(cx,cy,R0*.36,'rgba(20,154,88,.20)',1)
line(cx-R0,cy,cx+R0,cy,'rgba(244,245,247,.12)',1)
line(cx,cy-R0,cx,cy+R0,'rgba(244,245,247,.12)',1)
c.save()
c.beginPath();c.arc(cx,cy,R0-2,0,pi*2);c.clip()
box(cx-R0,cy-R0,R0*2,R0*2,'#0c1014')
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
let idxX=0
for(let gx=cx-186;gx<=cx+186;gx+=8){
 let idxY=0
 for(let gy=cy-186;gy<=cy+186;gy+=8){
  const nx=(gx-cx)/186,ny=(gy-cy)/186
  if(nx*nx+ny*ny<.96){
   const rArg=(ny-.22*sin(nx*3.4+.5))*3.1
   const ridge=Math.exp(-rArg*rArg)*.75
   const spire=(Math.abs(nx-.28)<.11&&ny>-.36&&ny<.55)?.68:0
   const density=ridge+spire*.55
   const thresh=(bayer[(idxX%4)*4+(idxY%4)]+.5)/16
   if(density>thresh*.88){
    dot(gx,gy,spire>0?2.1:1.6,spire>0?'rgba(244,245,247,.72)':'rgba(20,154,88,.48)')
   }
  }
  idxY++
 }
 idxX++
}
path(`M${cx-178} ${cy+64}C${cx-82} ${cy+12} ${cx+10} ${cy-54} ${cx+176} ${cy-38}`,'rgba(244,245,247,.42)',2)
const sweepAng=-pi*.65+time*1.45
const beamAlpha=.34-.12*liftK
const wg=c.createRadialGradient(cx,cy,4,cx,cy,R0)
wg.addColorStop(0,`rgba(20,154,88,${beamAlpha})`)
wg.addColorStop(1,'rgba(20,154,88,.02)')
c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,R0,sweepAng-.52,sweepAng);c.closePath()
c.fillStyle=wg;c.fill()
line(cx,cy,cx+cos(sweepAng)*R0,cy+sin(sweepAng)*R0,'#149a58',2.2)
const nodes=[
 {x:cx-96,y:cy+32,code:'R-13',ms:'18 ms',ok:true},
 {x:cx+52,y:cy-42,code:'R-14',ms:'202 ms',ok:false},
 {x:cx+132,y:cy-39,code:'R-15',ms:'21 ms',ok:true},
]
nodes.forEach((nd,i)=>{
 const col=nd.ok?'#149a58':'#e85d2a'
 dot(nd.x,nd.y,nd.ok?4.5:6.5,col)
 if(!nd.ok&&lockK>.02){
  const pulse=(time*1.4)%1
  ring(nd.x,nd.y,8+pulse*24,`rgba(232,93,42,${(1-pulse)*lockK})`,2)
  const br=18+(1-lockK)*16
  c.strokeStyle='#f4f5f7';c.lineWidth=1.8
  for(const sx of [-1,1])for(const sy of [-1,1]){
   path(`M${nd.x+sx*br} ${nd.y+sy*(br-7)}V${nd.y+sy*br}H${nd.x+sx*(br-7)}`,'#f4f5f7',1.8)
  }
 }
 box(nd.x-22,nd.y+12,44,18,'#101317',3)
 c.textAlign='center';c.fillStyle='#f4f5f7';c.font='700 10px "Menlo",monospace'
 c.fillText(nd.code,nd.x,nd.y+24)
})
c.restore()
c.textAlign='center';c.fillStyle='rgba(244,245,247,.48)';c.font='700 10px "Menlo",monospace'
c.fillText('150 KM · @{t3}',cx,cy+R0+24)
c.restore()
if(lockK>.05){
 const tx=cx+52,ty=cy-42
 pen(`M${tx+18} ${ty}L${tx+92} ${ty-42}L518 ${ty-42}`,lockK,'#e85d2a',1.8)
}
const cards=[
 {tab:'@{t4} R-13 · @{t5}',title:'@{t6}',stat:'@{t7} -8.1 dB · 18 ms',ok:true,y0:84},
 {tab:'@{t4} R-15 · @{t8}',title:'@{t9}',stat:'@{t7} -8.6 dB · 21 ms',ok:true,y0:176},
 {tab:'@{t10} R-14 · @{t11}',title:'3,820@{t12}',stat:'@{t13} +184 ms · @{t14}',ok:false,y0:268},
]
cards.forEach((cd,i)=>{
 const enter=phase(.25+i*.25,1.2+i*.25)
 const isHero=i===2
 const lift=isHero?liftK:0
 const dim=isHero?1:(1-.32*liftK)
 const x=524-lift*22+(1-enter)*70
 const y=(isHero?cd.y0-lift*112:cd.y0+lift*(i===0?-6:84))
 const w=392+lift*18,h=isHero?(126+lift*92):78
 c.save()
 c.globalAlpha=enter*dim
 c.shadowColor='rgba(0,0,0,.62)'
 c.shadowBlur=16+lift*26;c.shadowOffsetY=6+lift*12
 const bgCol=isHero?(lift>.15?'#f5f6f8':'#1c2128'):'#171b21'
 const fgCol=isHero&&lift>.15?'#111316':'#f4f5f7'
 const subCol=isHero&&lift>.15?'#4b5563':'#9ca3af'
 const accentCol=cd.ok?'#149a58':'#e85d2a'
 box(x+16,y-18,148,22,accentCol,[6,6,0,0])
 c.textAlign='left';c.fillStyle='#fff';c.font='800 11px "PingFang SC",sans-serif'
 c.fillText(cd.tab,x+28,y-3)
 box(x,y,w,h,bgCol,8)
 c.strokeStyle=isHero?accentCol:'rgba(244,245,247,.14)';c.lineWidth=isHero?2:1.2
 c.beginPath();c.roundRect(x,y,w,h,8);c.stroke()
 if(isHero){
  box(x+w-52,y-8,32,16,'#383e48',3)
  c.strokeStyle='#9ca3af';c.lineWidth=1.5
  c.strokeRect(x+w-46,y+4,20,12)
 }
 c.textAlign='left'
 c.fillStyle=fgCol;c.font='800 18px "PingFang SC",sans-serif'
 c.fillText(cd.title,x+20,y+32)
 c.fillStyle=cd.ok?(isHero&&lift>.15?'#0f766e':'#6ee7b7'):accentCol
 c.font='700 13px "PingFang SC",sans-serif'
 c.fillText(cd.stat,x+20,y+56)
 if(isHero&&lift>.08){
  c.save()
  c.globalAlpha*=clamp((lift-.08)/.75)
  const wx=x+20,wy=y+76,ww=w-40,wh=118
  box(wx,wy,ww,wh,'#111419',6)
  for(let g=1;g<4;g++)line(wx,wy+wh*g/4,wx+ww,wy+wh*g/4,'rgba(244,245,247,.08)',1)
  c.beginPath()
  for(let px=0;px<=ww-16;px+=4){
   const u0=px/(ww-16)
   const drop=u0>.48?46*ease((u0-.48)/.12):0
   const jitter=sin(u0*28+time*5)*(u0>.5?3.5:1.2)
   const py=wy+32+u0*12+drop+jitter
   px===0?c.moveTo(wx+8+px,py):c.lineTo(wx+8+px,py)
  }
  c.strokeStyle='#e85d2a';c.lineWidth=2.2;c.stroke()
  c.beginPath()
  for(let px=0;px<=ww-16;px+=4){
   const u0=px/(ww-16)
   const py=wy+28+u0*10+sin(u0*22-time*4)*1.4
   px===0?c.moveTo(wx+8+px,py):c.lineTo(wx+8+px,py)
  }
  c.strokeStyle='#149a58';c.lineWidth=2.4;c.stroke()
  const fx=wx+8+(ww-16)*.54
  line(fx,wy+8,fx,wy+wh-8,'rgba(232,93,42,.55)',1.2)
  c.textAlign='left';c.font='700 11px "PingFang SC",sans-serif'
  c.fillStyle='#149a58';c.fillText('● @{t15} B@{t16}19 ms @{t17}',wx+14,wy+wh-14)
  c.textAlign='right';c.fillStyle='#fb923c';c.fillText('▲ @{t18} A@{t16}-14.2 dB @{t19}',wx+ww-14,wy+wh-14)
  c.restore()
 }
 c.restore()
})
```

### M3D1 · Interlocking mechanical desk

```json
{"parts":["solid"],"project":true,"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
scene.background=new T.Color(0xf2eee5)
scene.fog=new T.Fog(0xf2eee5,18,38)
key.intensity=2.45;key.position.set(-5,9,7)
const fill=new T.DirectionalLight(0xdce8ff,1.25);fill.position.set(7,4,-5);scene.add(fill)
const warmRim=new T.PointLight(0xff783c,2.2,16);warmRim.position.set(1.2,2.6,3.4);scene.add(warmRim)
const textures=[]
function surface(w,h,paint){
 const page=document.createElement('canvas');page.width=w;page.height=h
 paint(page.getContext('2d'),w,h)
 const map=new T.CanvasTexture(page)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
const benchMap=surface(1024,1024,(p,w,h)=>{
 const g=p.createRadialGradient(512,512,24,512,512,680)
 g.addColorStop(0,'#faf7f0');g.addColorStop(.55,'#ede8dc');g.addColorStop(1,'#cfc9bc')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 p.strokeStyle='rgba(38,44,56,.065)';p.lineWidth=1.5
 for(let i=0;i<=w;i+=64){
  p.beginPath();p.moveTo(i,0);p.lineTo(i,h);p.stroke()
  p.beginPath();p.moveTo(0,i);p.lineTo(w,i);p.stroke()
 }
 for(let k=0;k<24000;k++){
  p.fillStyle=k%2?'rgba(25,30,40,.03)':'rgba(255,255,255,.08)'
  p.fillRect(rand(k)*w,rand(k+311)*h,1.5,1.5)
 }
})
const bench=new T.Mesh(new T.PlaneGeometry(34,34),new T.MeshStandardMaterial({map:benchMap,roughness:.72,metalness:.04}))
bench.rotation.x=-pi/2;bench.position.y=-.92;scene.add(bench)
const shadowMap=surface(512,512,(p,w,h)=>{
 for(const [blur,alpha,pad] of [[34,.32,56],[16,.24,72],[6,.20,84]]){
  p.save();p.filter=`blur(${blur}px)`;p.fillStyle=`rgba(18,22,30,${alpha})`
  p.beginPath();p.roundRect(pad,pad+28,w-pad*2,h-pad*2-56,36);p.fill();p.restore()
 }
})
const plinthShadow=new T.Mesh(new T.PlaneGeometry(11.4,7.8),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}))
plinthShadow.rotation.x=-pi/2;plinthShadow.position.set(.15,-.905,.15);scene.add(plinthShadow)
const deckPlateMap=surface(1024,640,(p,w,h)=>{
 p.fillStyle='#191c23';p.fillRect(0,0,w,h)
 for(let i=0;i<9000;i++){
  p.fillStyle=i%2?'rgba(255,255,255,.025)':'rgba(0,0,0,.045)'
  p.fillRect(rand(i)*w,rand(i+97)*h,18+rand(i+5)*42,1)
 }
 const drawDial=(cx,cy,r,ticks)=>{
  p.strokeStyle='rgba(226,216,195,.28)';p.lineWidth=2
  p.beginPath();p.arc(cx,cy,r,0,pi*2);p.stroke()
  for(let i=0;i<ticks;i++){
   const a=i*pi*2/ticks,maj=i%6===0
   p.beginPath()
   p.moveTo(cx+cos(a)*(r-4),cy+sin(a)*(r-4))
   p.lineTo(cx+cos(a)*(r+(maj?16:8)),cy+sin(a)*(r+(maj?16:8)))
   p.strokeStyle=maj?'rgba(232,186,108,.62)':'rgba(226,216,195,.22)'
   p.lineWidth=maj?2.4:1.2;p.stroke()
  }
 }
 drawDial(302,320,186,36)
 drawDial(626,320,146,28)
 drawDial(836,422,102,20)
 p.fillStyle='rgba(232,186,108,.78)';p.font='700 22px "Menlo",monospace'
 p.fillText('TORQUE SYNC BED · RATIO 18 : 14 : 10',54,64)
 p.fillStyle='rgba(244,241,234,.45)';p.font='600 18px "Menlo",monospace'
 p.fillText('GOVERNOR AXIS // 0.02 MM TOLERANCE',54,592)
})
slab(0,-.72,0,8.8,.34,5.6,.42,0x2a2e37,{roughness:.36,metalness:.68})
slab(0,-.44,0,8.2,.18,5.0,.32,0x16181f,{roughness:.44,metalness:.56})
const bedTop=new T.Mesh(new T.PlaneGeometry(7.7,4.5),new T.MeshStandardMaterial({map:deckPlateMap,roughness:.38,metalness:.52}))
bedTop.rotation.x=-pi/2;bedTop.position.y=-.245;group.add(bedTop)
for(const sz of [-2.12,2.12]){
 slab(0,-.22,sz,7.4,.07,.13,.03,0xcfa14e,{roughness:.22,metalness:.88})
}
function buildBeveledGear(pitchR,teeth,thick,col,metal=.8,rough=.24){
 const g=new T.Group()
 const outerR=pitchR+.13,rootR=pitchR-.12
 const sh=new T.Shape()
 const step=pi*2/teeth
 for(let i=0;i<teeth;i++){
  const a=i*step
  const pts=[
   [a-.36*step,rootR],[a-.22*step,rootR],[a-.13*step,outerR],
   [a+.13*step,outerR],[a+.22*step,rootR],[a+.36*step,rootR]
  ]
  pts.forEach(([ang,rr],k)=>{
   const px=cos(ang)*rr,py=sin(ang)*rr
   ;(i===0&&k===0)?sh.moveTo(px,py):sh.lineTo(px,py)
  })
 }
 sh.closePath()
 const hole=new T.Path()
 hole.absarc(0,0,pitchR*.26,0,pi*2,true)
 sh.holes.push(hole)
 const geo=new T.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:true,bevelThickness:.032,bevelSize:.028,bevelSegments:3,curveSegments:2})
 geo.rotateX(-pi/2)
 const bodyMesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,metalness:metal,roughness:rough}))
 bodyMesh.position.y=-thick/2;g.add(bodyMesh)
 const web=new T.Mesh(new T.CylinderGeometry(pitchR*.68,pitchR*.68,thick*.72,36),new T.MeshStandardMaterial({color:0x1b1e26,metalness:.62,roughness:.4}))
 g.add(web)
 for(let s=0;s<5;s++){
  const sp=new T.Mesh(new T.BoxGeometry(pitchR*1.28,thick*.88,.13),new T.MeshStandardMaterial({color:col,metalness:metal,roughness:rough}))
  sp.rotation.y=s*pi*2/5;g.add(sp)
 }
 const hub=new T.Mesh(new T.CylinderGeometry(pitchR*.34,pitchR*.36,thick+.16,28),new T.MeshStandardMaterial({color:0xe2e6ee,metalness:.92,roughness:.16}))
 g.add(hub)
 return g
}
const axA=[-1.56,0],axB=[.84,0],angBC=.58
const axC=[axB[0]+1.80*cos(angBC),axB[1]+1.80*sin(angBC)]
const gearA=buildBeveledGear(1.35,18,.38,0xc4cad4,.86,.21)
const gearB=buildBeveledGear(1.05,14,.38,0xe84c1e,.46,.28)
const gearC=buildBeveledGear(.75,10,.38,0xd4a44a,.88,.20)
gearA.position.set(axA[0],.05,axA[1])
gearB.position.set(axB[0],.05,axB[1])
gearC.position.set(axC[0],.05,axC[1])
group.add(gearA,gearB,gearC)
const statorGroup=new T.Group();statorGroup.position.set(axB[0],.34,axB[1]);group.add(statorGroup)
for(let cIdx=0;cIdx<8;cIdx++){
 const ca=cIdx*pi/4
 const coil=new T.Mesh(new T.TorusGeometry(.16,.055,12,24),new T.MeshStandardMaterial({color:0xd87a38,metalness:.9,roughness:.2}))
 coil.position.set(cos(ca)*.56,0,sin(ca)*.56);coil.rotation.y=-ca;statorGroup.add(coil)
}
const coreCrystal=new T.Mesh(new T.CylinderGeometry(.28,.28,.26,24),new T.MeshStandardMaterial({color:0x149a58,emissive:0x149a58,emissiveIntensity:.6,roughness:.18,metalness:.2}))
statorGroup.add(coreCrystal)
const capGroup=new T.Group();capGroup.position.set(axB[0],.54,axB[1]);group.add(capGroup)
const bezelRing=new T.Mesh(new T.TorusGeometry(.78,.08,18,48),new T.MeshStandardMaterial({color:0x2d323d,metalness:.84,roughness:.22}))
bezelRing.rotation.x=pi/2;capGroup.add(bezelRing)
const sapphireLens=new T.Mesh(new T.CylinderGeometry(.74,.74,.09,40),new T.MeshPhysicalMaterial({color:0xdaf0ff,transparent:true,opacity:.48,roughness:.06,metalness:.05,clearcoat:1}))
capGroup.add(sapphireLens)
const crankArm=new T.Mesh(new T.BoxGeometry(2.15,.09,.14),new T.MeshStandardMaterial({color:0xe5e9f0,metalness:.9,roughness:.18}))
group.add(crankArm)
const sliderBlock=slab(-3.35,-.04,0,.58,.28,.64,.06,0x343944,{metalness:.75,roughness:.26})
const beacons=[]
for(let i=0;i<4;i++){
 beacons.push(mesh(new T.CylinderGeometry(.085,.095,.14,20),0x262a33,-2.1+i*1.15,-.14,2.12,{roughness:.2,metalness:.3}))
}
const camKeys=[
 [0.0, -.25, .24, .10, -2.6, 6.5, 6.6, 34],
 [1.8, -.05, .24, .12,  0.6, 5.2, 7.2, 32],
 [3.7,  .28, .36, .12,  3.4, 4.2, 6.7, 31],
 [6.0,  .20, .32, .10,  2.2, 4.5, 7.0, 31],
]
return {
 scene,camera,
 update(t){
  const s=t*params.speed
  const seat=ease(s/1.35)
  const lift=ease((s-1.85)/1.55)
  const spin=s*.85+ease(Math.max(0,s-1.4)/2.2)*.95
  gearA.position.y=.05+(1-seat)*1.15
  gearB.position.y=.05+(1-ease((s-.2)/1.35))*1.35
  gearC.position.y=.05+(1-ease((s-.4)/1.35))*1.55
  gearA.rotation.y=spin
  gearB.rotation.y=-spin*(18/14)+pi/14
  gearC.rotation.y=spin*(18/10)+.18
  const pinR=.78,px=axA[0]+cos(-spin)*pinR,pz=axA[1]+sin(-spin)*pinR
  const sx=-3.25+.36*cos(-spin)
  sliderBlock.position.set(sx,-.02,0)
  crankArm.position.set((px+sx)/2,.26,pz/2)
  crankArm.rotation.y=-Math.atan2(pz,px-sx)
  statorGroup.position.y=.32+lift*.46
  statorGroup.rotation.y=spin*.5
  capGroup.position.y=.50+lift*.98
  capGroup.rotation.y=-spin*.35
  coreCrystal.material.emissiveIntensity=.4+lift*1.6+.3*sin(s*5)
  beacons.forEach((b,i)=>{
   const on=s>1.1+i*.75
   b.material.emissive.setHex(on?(i===3?0x149a58:0xe84c1e):0x000000)
   b.material.emissiveIntensity=on?2.1:0
  })
  let k=1
  while(k<camKeys.length-1&&s>=camKeys[k][0])k++
  const a=camKeys[k-1],b=camKeys[k],m=ease((s-a[0])/(b[0]-a[0]))
  const v=a.map((av,i)=>av+(b[i]-av)*m)
  camera.fov=v[7]/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(v[4],v[5],v[6])
  camera.lookAt(v[1],v[2],v[3])
 },
 dispose(){textures.forEach(m=>m.dispose())}
}
})
const callA=phase(1.4,2.4),callB=phase(2.4,3.4),callC=phase(3.5,4.4)
function pinLabel(pt,bx,ty,title,sub,accent,alpha){
 if(!pt.visible||alpha<=.02)return
 c.save();c.globalAlpha=alpha
 const anchorX=bx<pt.x?bx+284:bx
 c.strokeStyle='#181a20';c.lineWidth=2.2
 c.beginPath();c.moveTo(pt.x,pt.y);c.lineTo(anchorX,ty);c.stroke()
 c.fillStyle=accent;c.beginPath();c.arc(pt.x,pt.y,6.5,0,pi*2);c.fill()
 c.fillStyle='rgba(24,26,32,.93)';c.fillRect(bx,ty-44,284,50)
 c.fillStyle=accent;c.fillRect(bx,ty-44,6,50)
 c.textAlign='left';c.fillStyle='#f6f3ec';c.font='800 21px "PingFang SC",sans-serif'
 c.fillText(title,bx+16,ty-12)
 c.fillStyle='#334155';c.font='700 16px "Menlo",monospace'
 c.fillText(sub,bx+6,ty+28)
 c.restore()
}
const liftNow=phase(1.85,3.4)
pinLabel(view.project(-1.56,.25,0),96,178,'@{t1} · 18@{t2}','DRIVE SHAFT · 120 RPM','#1b1d24',callA)
pinLabel(view.project(.84,.50+liftNow*.98,0),1340,164,'@{t3}','AXIAL LIFT · @{t4}','#e84c1e',callB)
pinLabel(view.project(2.34,.22,.98),1340,868,'@{t5} · 10@{t2}','RATIO 18:14:10 @{t6}','#149a58',callC)
```

### M3D2 · Continuous PBR corridor flight

```json
{"parts":["solid"],"project":true,"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
scene.background=new T.Color(0x09111c)
scene.fog=new T.FogExp2(0x09111c,.031)
key.intensity=2.4;key.position.set(-4,9,8)
const warmSpot=new T.PointLight(0xff6b2e,5.5,32);warmSpot.position.set(0,3.2,-18);scene.add(warmSpot)
const cyanSpot=new T.PointLight(0x38bdf8,5.2,34);cyanSpot.position.set(0,3.2,-34);scene.add(cyanSpot)
const portalGlow=new T.PointLight(0xff541e,7.0,28);portalGlow.position.set(0,.8,-48);scene.add(portalGlow)
const textures=[]
function surface(w,h,paint){
 const page=document.createElement('canvas');page.width=w;page.height=h
 paint(page.getContext('2d'),w,h)
 const map=new T.CanvasTexture(page)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
const floorMap=surface(1024,2048,(p,w,h)=>{
 p.fillStyle='#101824';p.fillRect(0,0,w,h)
 p.strokeStyle='rgba(148,163,184,.12)';p.lineWidth=2
 for(let y=0;y<=h;y+=128){p.beginPath();p.moveTo(0,y);p.lineTo(w,y);p.stroke()}
 for(let x=0;x<=w;x+=256){p.beginPath();p.moveTo(x,0);p.lineTo(x,h);p.stroke()}
 p.fillStyle='rgba(218,168,84,.55)'
 p.fillRect(w*.36,0,8,h);p.fillRect(w*.64-8,0,8,h)
 for(let y=32;y<h;y+=64){
  p.fillStyle='rgba(56,189,248,.25)'
  p.fillRect(w*.5-18,y,36,4)
 }
 for(let k=0;k<22000;k++){
  p.fillStyle=k%2?'rgba(255,255,255,.02)':'rgba(0,0,0,.04)'
  p.fillRect(rand(k)*w,rand(k+201)*h,2,2)
 }
})
const deck=new T.Mesh(new T.PlaneGeometry(12.6,68),new T.MeshStandardMaterial({map:floorMap,metalness:.62,roughness:.26}))
deck.rotation.x=-pi/2;deck.position.set(0,-2.75,-24);group.add(deck)
const pedShadow=surface(256,256,(p,w,h)=>{
 const g=p.createRadialGradient(128,128,16,128,128,120)
 g.addColorStop(0,'rgba(0,0,0,.68)');g.addColorStop(.6,'rgba(0,0,0,.25)');g.addColorStop(1,'rgba(0,0,0,0)')
 p.fillStyle=g;p.fillRect(0,0,w,h)
})
function makePlaque(idxStr,title,specCol){
 return surface(512,220,(p,w,h)=>{
  p.fillStyle='#162030';p.fillRect(0,0,w,h)
  p.strokeStyle=specCol;p.lineWidth=6;p.strokeRect(10,10,w-20,h-20)
  p.fillStyle=specCol;p.font='800 34px "Menlo",monospace';p.fillText(idxStr,34,64)
  p.fillStyle='#f4f1ea';p.font='800 46px "PingFang SC",sans-serif';p.fillText(title,34,132)
  p.fillStyle='#94a3b8';p.font='600 24px "Menlo",monospace';p.fillText('CONTINUOUS GALLERY EXHIBIT',34,182)
 })
}
for(let i=0;i<15;i++){
 const z=-3.5*i
 const warm=i%3===0
 for(const sgn of [-1,1]){
  mesh(new T.BoxGeometry(.42,6.1,.48),0x182538,sgn*4.4,.2,z,{metalness:.78,roughness:.25})
  mesh(new T.BoxGeometry(.07,5.5,.09),0xffffff,sgn*4.12,.2,z,{
   emissive:warm?0xe84c1e:0x38bdf8,emissiveIntensity:1.75,roughness:.1
  })
 }
 mesh(new T.BoxGeometry(9.22,.36,.48),0x1c2c42,0,3.25,z,{metalness:.74,roughness:.28})
}
const destPortal=new T.Group();destPortal.position.set(0,.35,-49);group.add(destPortal)
destPortal.add(new T.Mesh(new T.TorusGeometry(2.35,.13,24,84),new T.MeshStandardMaterial({color:0xe84c1e,emissive:0xe84c1e,emissiveIntensity:2.3,metalness:.4,roughness:.2})))
destPortal.add(new T.Mesh(new T.TorusGeometry(1.82,.05,16,72),new T.MeshStandardMaterial({color:0xfbbf24,emissive:0xf59e0b,emissiveIntensity:1.6})))
function buildPedestal(x,z,code,title,colHex,colCss){
 const st=new T.Group();st.position.set(x,0,z);group.add(st)
 const sh=new T.Mesh(new T.PlaneGeometry(3.4,3.4),new T.MeshBasicMaterial({map:pedShadow,transparent:true,depthWrite:false}))
 sh.rotation.x=-pi/2;sh.position.y=-2.73;st.add(sh)
 const baseCyl=new T.Mesh(new T.CylinderGeometry(.98,1.12,1.96,40),new T.MeshStandardMaterial({color:0x1b2738,metalness:.64,roughness:.28}))
 baseCyl.position.y=-1.76;st.add(baseCyl)
 const halo=new T.Mesh(new T.TorusGeometry(1.01,.04,16,56),new T.MeshStandardMaterial({color:colHex,emissive:colHex,emissiveIntensity:1.5}))
 halo.rotation.x=pi/2;halo.position.y=-.78;st.add(halo)
 const plaque=new T.Mesh(new T.PlaneGeometry(1.38,.60),new T.MeshStandardMaterial({map:makePlaque(code,title,colCss),roughness:.35,metalness:.2}))
 plaque.position.set(0,-1.52,1.08);st.add(plaque)
 return st
}
const st1=buildPedestal(-2.05,-9.5,'STATION 01','@{t1}',0xf59e0b,'#f59e0b')
const ex1=new T.Group();ex1.position.y=.32;st1.add(ex1)
const balRim=new T.Mesh(new T.TorusGeometry(.88,.085,20,64),new T.MeshStandardMaterial({color:0xe5b55c,metalness:.9,roughness:.16}))
ex1.add(balRim)
for(let i=0;i<3;i++){
 const sp=new T.Mesh(new T.BoxGeometry(1.72,.08,.07),new T.MeshStandardMaterial({color:0xe5b55c,metalness:.88,roughness:.2}))
 sp.rotation.z=i*pi/3;ex1.add(sp)
}
for(let i=0;i<12;i++){
 const a=i*pi/6
 const wt=new T.Mesh(new T.CylinderGeometry(.045,.045,.16,12),new T.MeshStandardMaterial({color:0xfef3c7,metalness:.95,roughness:.12}))
 wt.position.set(cos(a)*.95,sin(a)*.95,0);wt.rotation.z=a+pi/2;ex1.add(wt)
}
const rubyHub=new T.Mesh(new T.CylinderGeometry(.18,.18,.26,24),new T.MeshStandardMaterial({color:0xe11d48,emissive:0xbe123c,emissiveIntensity:.7,roughness:.12}))
rubyHub.rotation.x=pi/2;ex1.add(rubyHub)
const st2=buildPedestal(2.08,-22.5,'STATION 02','@{t2}',0x38bdf8,'#38bdf8')
const gOuter=new T.Group();gOuter.position.y=.36;st2.add(gOuter)
gOuter.add(new T.Mesh(new T.TorusGeometry(.96,.065,18,64),new T.MeshStandardMaterial({color:0xcbd5e1,metalness:.88,roughness:.18})))
const gMid=new T.Group();gOuter.add(gMid)
gMid.add(new T.Mesh(new T.TorusGeometry(.72,.06,18,56),new T.MeshStandardMaterial({color:0x38bdf8,metalness:.76,roughness:.2})))
const gInner=new T.Group();gMid.add(gInner)
gInner.add(new T.Mesh(new T.TorusGeometry(.48,.055,16,48),new T.MeshStandardMaterial({color:0xe84c1e,metalness:.68,roughness:.22})))
gInner.add(new T.Mesh(new T.OctahedronGeometry(.26,0),new T.MeshStandardMaterial({color:0xe0f2fe,emissive:0x38bdf8,emissiveIntensity:1.4,metalness:.2,roughness:.1})))
const st3=buildPedestal(-1.95,-35.5,'STATION 03','@{t3}',0xe84c1e,'#e84c1e')
const ex3=new T.Group();ex3.position.y=.38;st3.add(ex3)
ex3.add(new T.Mesh(new T.TorusGeometry(.68,.16,24,64),new T.MeshPhysicalMaterial({color:0x38bdf8,emissive:0x0284c7,emissiveIntensity:1.1,transparent:true,opacity:.78,roughness:.1})))
for(let i=0;i<10;i++){
 const a=i*pi*2/10
 const cRing=new T.Mesh(new T.TorusGeometry(.26,.048,12,28),new T.MeshStandardMaterial({color:0xd97736,metalness:.92,roughness:.18}))
 cRing.position.set(cos(a)*.68,sin(a)*.68,0);cRing.rotation.x=pi/2;cRing.rotation.y=-a
 ex3.add(cRing)
}
const flight=[
 [0.0,  0.45,  .35,   3.6, -1.10, .18,  -9.5, -.02],
 [1.8, -0.55,  .28,  -4.8,  1.25, .24, -22.5,  .04],
 [3.7,  0.65,  .32, -16.8, -1.15, .28, -35.5, -.04],
 [6.0, -0.25,  .26, -28.6,  0.00, .32, -49.0,  .01],
]
return {
 scene,camera,
 update(t){
  const s=t*params.speed
  ex1.rotation.z=sin(s*3.8)*.75
  ex1.rotation.y=s*.55
  gOuter.rotation.y=s*1.05;gMid.rotation.x=s*1.65;gInner.rotation.z=s*2.35
  ex3.rotation.z=s*.85;ex3.rotation.y=sin(s*.9)*.45
  destPortal.rotation.z=s*.4
  let k=1
  while(k<flight.length-1&&s>=flight[k][0])k++
  const a=flight[k-1],b=flight[k],m=ease((s-a[0])/(b[0]-a[0]))
  const v=a.map((av,i)=>av+(b[i]-av)*m)
  const bx=v[1]+sin(s*1.1)*.18,by=v[2]+cos(s*1.4)*.08
  camera.position.set(bx,by,v[3])
  camera.up.set(sin(v[7]),cos(v[7]),0)
  camera.lookAt(v[4],v[5],v[6])
 },
 dispose(){textures.forEach(m=>m.dispose())}
}
})
const stations=[
 {wx:-2.05,wy:.42,wz:-9.5,sgn:1,code:'@{t4} · @{t5}',sub:'@{t6} 4Hz @{t7}',col:'#f59e0b'},
 {wx:2.08,wy:.46,wz:-22.5,sgn:-1,code:'@{t8} · @{t9}',sub:'@{t10}',col:'#38bdf8'},
 {wx:-1.95,wy:.48,wz:-35.5,sgn:1,code:'@{t11} · @{t12}',sub:'@{t13}',col:'#e84c1e'},
]
stations.forEach((st)=>{
 const pt=view.project(st.wx,st.wy,st.wz)
 if(!pt.visible||pt.x<90||pt.x>1830||pt.y<60||pt.y>1000)return
 const edgeFade=clamp(Math.min(pt.x-90,1830-pt.x)/210)
 c.save();c.globalAlpha=edgeFade
 const px=Math.max(210,Math.min(1710,pt.x+st.sgn*215)),py=Math.max(120,pt.y-118)
 c.strokeStyle=st.col;c.lineWidth=2.4
 c.beginPath();c.moveTo(pt.x,pt.y);c.lineTo(px,py);c.stroke()
 c.fillStyle=st.col;c.beginPath();c.arc(pt.x,pt.y,7,0,pi*2);c.fill()
 c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(pt.x,pt.y,12,0,pi*2);c.stroke()
 c.fillStyle='rgba(11,18,30,.90)';c.fillRect(px-164,py-46,328,82)
 c.strokeStyle=st.col;c.lineWidth=1.8;c.strokeRect(px-164,py-46,328,82)
 c.fillStyle=st.col;c.fillRect(px-164,py-46,6,82)
 c.textAlign='left'
 c.fillStyle='#f8fafc';c.font='800 23px "PingFang SC",sans-serif';c.fillText(st.code,px-144,py-12)
 c.fillStyle='#94a3b8';c.font='600 17px "PingFang SC",sans-serif';c.fillText(st.sub,px-144,py+20)
 c.restore()
})
```

### M3D3 · Isometric teardown and phone rotation

```json
{"parts":["solid"],"project":true,"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
scene.background=new T.Color(0x13161d)
scene.fog=new T.Fog(0x13161d,16,34)
key.intensity=2.55;key.position.set(-5,9,7)
const rimB=new T.DirectionalLight(0x7dd3fc,1.65);rimB.position.set(7,4,-6);scene.add(rimB)
const emGlow=new T.PointLight(0x149a58,2.6,14);emGlow.position.set(0,1.5,2.5);scene.add(emGlow)
const textures=[]
function surface(w,h,paint){
 const page=document.createElement('canvas');page.width=w;page.height=h
 paint(page.getContext('2d'),w,h)
 const map=new T.CanvasTexture(page)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
const stageMap=surface(1024,1024,(p,w,h)=>{
 const g=p.createRadialGradient(512,512,20,512,512,560)
 g.addColorStop(0,'#1e232e');g.addColorStop(.6,'#151922');g.addColorStop(1,'#0f1218')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 p.strokeStyle='rgba(148,163,184,.08)';p.lineWidth=1.5
 for(let i=0;i<=w;i+=64){
  p.beginPath();p.moveTo(i,0);p.lineTo(i,h);p.stroke()
  p.beginPath();p.moveTo(0,i);p.lineTo(w,i);p.stroke()
 }
})
const floorMesh=new T.Mesh(new T.PlaneGeometry(32,32),new T.MeshStandardMaterial({map:stageMap,roughness:.75,metalness:.15}))
floorMesh.rotation.x=-pi/2;floorMesh.position.y=-2.35;scene.add(floorMesh)
const occMap=surface(512,512,(p,w,h)=>{
 const g=p.createRadialGradient(256,256,18,256,256,220)
 g.addColorStop(0,'rgba(0,0,0,.72)');g.addColorStop(.55,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,0)')
 p.fillStyle=g;p.fillRect(0,0,w,h)
})
const occPlane=new T.Mesh(new T.PlaneGeometry(5.6,7.6),new T.MeshBasicMaterial({map:occMap,transparent:true,depthWrite:false}))
occPlane.rotation.x=-pi/2;occPlane.position.y=-2.33;scene.add(occPlane)
const oledMap=surface(512,1024,(p,w,h)=>{
 p.fillStyle='#0d1118';p.fillRect(0,0,w,h)
 p.fillStyle='#18202c';p.fillRect(28,32,w-56,56)
 p.fillStyle='#149a58';p.fillRect(28,32,10,56)
 p.fillStyle='#f4f5f7';p.font='800 24px "PingFang SC",sans-serif';p.fillText('@{t1} · 390px',56,69)
 const vg=p.createLinearGradient(28,116,w-28,386)
 vg.addColorStop(0,'#1e3a5f');vg.addColorStop(1,'#0f172a')
 p.fillStyle=vg;p.fillRect(28,116,w-56,264)
 p.fillStyle='#f59e0b';p.beginPath();p.arc(165,246,54,0,pi*2);p.fill()
 p.fillStyle='#38bdf8';p.fillRect(256,192,182,28);p.fillStyle='#e2e8f0';p.fillRect(256,238,140,18);p.fillRect(256,270,162,18)
 p.fillStyle='#f8fafc';p.font='900 44px "PingFang SC",sans-serif';p.fillText('@{t2}',34,462)
 p.fillStyle='#94a3b8';p.font='600 27px "PingFang SC",sans-serif';p.fillText('@{t3} · @{t4} · @{t5}',34,512)
 for(let i=0;i<24;i++){
  const bh=24+Math.round(rand(i+12)*74)
  p.fillStyle=i>16?'#e84c1e':'#149a58'
  p.fillRect(36+i*18.5,650-bh/2,11,bh)
 }
 p.fillStyle='rgba(20,154,88,.22)';p.fillRect(28,820,w-56,156)
 p.strokeStyle='#149a58';p.lineWidth=4;p.setLineDash([12,8]);p.strokeRect(28,820,w-56,156);p.setLineDash([])
 p.fillStyle='#6ee7b7';p.font='800 28px "PingFang SC",sans-serif';p.fillText('@{t6} PASS',118,908)
})
const pcbMap=surface(512,768,(p,w,h)=>{
 p.fillStyle='#0d3b28';p.fillRect(0,0,w,h)
 p.strokeStyle='rgba(218,172,78,.58)';p.lineWidth=3
 for(let i=0;i<18;i++){
  const x=44+i*24
  p.beginPath();p.moveTo(x,40);p.lineTo(x,280);p.lineTo(x+(i%2?22:-22),420);p.lineTo(x,720);p.stroke()
 }
 p.fillStyle='#14171f';p.fillRect(146,230,220,220)
 p.strokeStyle='#e8b954';p.lineWidth=5;p.strokeRect(146,230,220,220)
 p.fillStyle='#f4f5f7';p.font='800 34px "Menlo",monospace';p.fillText('NPU CORE',176,336)
 p.fillStyle='#149a58';p.font='700 22px "Menlo",monospace';p.fillText('4.2 TOPS/W',188,378)
})
const rig=new T.Group();group.add(rig)
const sChassis=new T.Group();rig.add(sChassis)
sChassis.add(slab(0,0,0,2.62,.18,5.12,.38,0x525b6c,{metalness:.88,roughness:.22}))
sChassis.add(slab(-.64,-.12,-1.56,1.12,.14,1.24,.22,0x2c323f,{metalness:.84,roughness:.2}))
for(const [lx,lz] of [[-.88,-1.84],[-.38,-1.56],[-.88,-1.28]]){
 const ringM=new T.Mesh(new T.CylinderGeometry(.21,.21,.18,28),new T.MeshStandardMaterial({color:0xcbd5e1,metalness:.92,roughness:.15}))
 ringM.position.set(lx,-.15,lz);sChassis.add(ringM)
 const glassM=new T.Mesh(new T.CylinderGeometry(.16,.16,.20,24),new T.MeshStandardMaterial({color:0x0f172a,metalness:.2,roughness:.05}))
 glassM.position.set(lx,-.15,lz);sChassis.add(glassM)
}
const sBattery=new T.Group();rig.add(sBattery)
sBattery.add(slab(0,0,.32,2.16,.16,3.36,.16,0x1f242e,{metalness:.38,roughness:.44}))
for(const r of [.64,.42]){
 const coil=new T.Mesh(new T.TorusGeometry(r,.055,16,56),new T.MeshStandardMaterial({color:0xd9823b,metalness:.92,roughness:.18}))
 coil.rotation.x=pi/2;coil.position.set(0,.22,.32);sBattery.add(coil)
}
const sBoard=new T.Group();rig.add(sBoard)
sBoard.add(slab(0,0,-.34,2.22,.10,3.42,.12,0x114b33,{metalness:.32,roughness:.42}))
const pcbFace=new T.Mesh(new T.PlaneGeometry(2.08,3.22),new T.MeshStandardMaterial({map:pcbMap,roughness:.36,metalness:.35}))
pcbFace.rotation.x=-pi/2;pcbFace.position.set(0,.145,-.34);sBoard.add(pcbFace)
const dieCap=slab(0,.15,-.38,.86,.11,.86,.06,0x14171e,{metalness:.78,roughness:.18,emissive:0x149a58,emissiveIntensity:.55})
sBoard.add(dieCap)
const sScreen=new T.Group();rig.add(sScreen)
sScreen.add(slab(0,0,0,2.56,.09,5.04,.35,0x1f2633,{metalness:.65,roughness:.18}))
const oledFace=new T.Mesh(new T.PlaneGeometry(2.34,4.74),new T.MeshBasicMaterial({map:oledMap}))
oledFace.rotation.x=-pi/2;oledFace.position.set(0,.136,0);sScreen.add(oledFace)
const caliperBar=new T.Mesh(new T.BoxGeometry(2.74,.045,.07),new T.MeshStandardMaterial({color:0x149a58,emissive:0x149a58,emissiveIntensity:2.4}))
caliperBar.position.set(0,.18,0);sScreen.add(caliperBar)
const guides=[]
for(const gx of [-1.08,1.08])for(const gz of [-2.25,2.25]){
 const rod=new T.Mesh(new T.CylinderGeometry(.014,.014,3.3,12),new T.MeshBasicMaterial({color:0x149a58,transparent:true,opacity:0}))
 rod.position.set(gx,0,gz);rig.add(rod);guides.push(rod)
}
const strata=[
 {g:sChassis,y0:-.22,y:-1.36},
 {g:sBattery,y0:-.12,y:-.42},
 {g:sBoard,y0:.01,y:.52},
 {g:sScreen,y0:.18,y:1.48},
]
const camKeys=[
 [0.0, 0, .1, 0,  3.8, 5.8, 6.2, 33],
 [2.0, 0, .1, 0,  5.6, 4.1, 6.8, 32],
 [4.2, .25, .12, 0, 6.4, 3.3, 6.5, 30],
 [6.0, .20, .10, 0, 5.8, 3.6, 6.9, 30],
]
return {
 scene,camera,
 update(t){
  const s=t*params.speed
  const explode=ease((s-1.05)/2.05)
  rig.rotation.y=-.55+s*.28
  rig.rotation.x=.16+.04*sin(s*1.2)
  strata.forEach((st,i)=>{
   const hover=explode*sin(s*2.2+i*.9)*.04
   st.g.position.y=st.y0+st.y*explode+hover
  })
  guides.forEach(r=>{
   r.scale.y=Math.max(.01,explode)
   r.material.opacity=explode*.42
  })
  caliperBar.position.z=-2.1+((s*1.35)%4.2)
  caliperBar.visible=s>.9
  dieCap.material.emissiveIntensity=.35+explode*1.4+.3*sin(s*5)
  const shadowScale=1+explode*.28
  occPlane.scale.set(shadowScale,shadowScale,1)
  occPlane.material.opacity=.85-.25*explode
  let k=1
  while(k<camKeys.length-1&&s>=camKeys[k][0])k++
  const a=camKeys[k-1],b=camKeys[k],m=ease((s-a[0])/(b[0]-a[0]))
  const v=a.map((av,i)=>av+(b[i]-av)*m)
  camera.fov=v[7]/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(v[4],v[5],v[6])
  camera.lookAt(v[1],v[2],v[3])
 },
 dispose(){textures.forEach(m=>m.dispose())}
}
})
const expK=phase(1.35,3.15)
if(expK>.02){
 const labels=[
  ['04 @{t7}','390px @{t8}',1.58,'#149a58'],
  ['03 @{t9}','@{t10}',.54,'#38bdf8'],
  ['02 @{t11}','@{t12}',-.48,'#f59e0b'],
  ['01 @{t13}','CNC @{t14}',-1.48,'#cbd5e1'],
 ]
 const yaw=-.55+time*.28
 const anchorX=cos(yaw)*1.28,anchorZ=-sin(yaw)*1.28
 labels.forEach(([t1,t2,ly,col],i)=>{
  const itemA=phase(1.6+i*.32,2.45+i*.32)
  const pt=view.project(anchorX,ly*expK,anchorZ)
  if(!pt.visible||itemA<=.02)return
  c.save();c.globalAlpha=itemA
  const tx=Math.min(1430,Math.max(pt.x+95,1040)),ty=190+i*184
  c.strokeStyle=col;c.lineWidth=2.2
  c.beginPath();c.moveTo(pt.x,pt.y);c.lineTo(tx-16,ty);c.lineTo(tx,ty);c.stroke()
  c.fillStyle=col;c.beginPath();c.arc(pt.x,pt.y,6.5,0,pi*2);c.fill()
  c.fillStyle='rgba(17,20,27,.92)';c.fillRect(tx,ty-40,428,80)
  c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1.4;c.strokeRect(tx,ty-40,428,80)
  c.fillStyle=col;c.fillRect(tx,ty-40,6,80)
  c.textAlign='left'
  c.fillStyle='#f4f5f7';c.font='800 23px "PingFang SC",sans-serif';c.fillText(t1,tx+20,ty-8)
  c.fillStyle='#94a3b8';c.font='600 17px "PingFang SC",sans-serif';c.fillText(t2,tx+20,ty+22)
  c.restore()
 })
}
```

### PN1 · Portrait-safe inset

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const enterK=phase(0,.95)
const curveA=phase(.55,2.05)
const curveB=phase(1.95,3.45)
const zoomK=phase(3.65,4.85)
bg('#f3f0e7')
for(let x=48;x<=912;x+=48)line(x,24,x,516,'rgba(22,23,26,.035)',1)
c.save()
c.shadowColor='rgba(22,23,26,.08)';c.shadowBlur=24;c.shadowOffsetY=8
box(36,34,578,390,'#ffffff',14)
c.restore()
c.strokeStyle='#dedad0';c.lineWidth=1.5
c.beginPath();c.roundRect(36,34,578,390,14);c.stroke()
c.save()
c.beginPath();c.roundRect(36,34,578,390,14);c.clip()
c.translate(290,210);c.scale(1+.045*zoomK,1+.045*zoomK);c.translate(-290,-210)
box(60,54,88,22,'#4f5dff',5)
c.textAlign='center';c.fillStyle='#fff';c.font='800 11px "PingFang SC",sans-serif'
c.fillText('@{t1}',104,69)
c.textAlign='left';c.fillStyle='#16171a';c.font='900 24px "PingFang SC",sans-serif'
c.fillText('@{t2} 15 @{t3} 70% @{t4}',158,72)
line(60,88,590,88,'#ebe7de',1.2)
const gx0=88,gy0=272,gw=482,gh=148
;[100,75,50,25].forEach((pct,i)=>{
 const py=gy0-gh*(pct/100)
 line(gx0,py,gx0+gw,py,'#efece4',1)
 c.textAlign='right';c.fillStyle='#8c9099';c.font='600 10px "Menlo",monospace'
 c.fillText(pct+'%',gx0-10,py+4)
})
;[['0s',0],['15s @{t5}',.28],['30s',.55],['60s',1]].forEach(([lbl,u0],i)=>{
 const px=gx0+gw*u0
 line(px,gy0,px,gy0+5,'#9ca3af',1.2)
 c.textAlign='center';c.fillStyle=i===1?'#4f5dff':'#6b7280';c.font='700 10px "PingFang SC",sans-serif'
 c.fillText(lbl,px,gy0+18)
})
const hookX=gx0+gw*.28
box(gx0,gy0-gh,gw*.28,gh,'rgba(79,93,255,.055)')
c.setLineDash([4,4]);line(hookX,gy0-gh,hookX,gy0,'#4f5dff',1.4);c.setLineDash([])
if(curveA>.01){
 const maxX=gw*curveA
 c.beginPath()
 for(let dx=0;dx<=maxX;dx+=4){
  const u0=dx/gw
  const val=100*Math.exp(-u0*2.6)*.76+22*(1-u0*.35)
  const py=gy0-gh*(val/100)
  dx===0?c.moveTo(gx0+dx,py):c.lineTo(gx0+dx,py)
 }
 c.strokeStyle='#94a3b8';c.lineWidth=2.6;c.stroke()
 if(curveA>.55){
  const a1=clamp((curveA-.55)/.45)
  c.save();c.globalAlpha=a1
  dot(hookX,gy0-gh*.42,4.5,'#64748b')
  c.textAlign='left';c.fillStyle='#64748b';c.font='700 12px "PingFang SC",sans-serif'
  c.fillText('@{t6}42% @{t7}',hookX+10,gy0-gh*.42+14)
  c.restore()
 }
}
if(curveB>.01){
 const maxX=gw*curveB
 c.save()
 c.beginPath();c.moveTo(gx0,gy0)
 for(let dx=0;dx<=maxX;dx+=4){
  const u0=dx/gw
  const val=100-.18*100*(1-Math.exp(-u0*4.2))-u0*11
  c.lineTo(gx0+dx,gy0-gh*(val/100))
 }
 c.lineTo(gx0+maxX,gy0);c.closePath()
 const ag=c.createLinearGradient(0,gy0-gh,0,gy0)
 ag.addColorStop(0,'rgba(79,93,255,.22)');ag.addColorStop(1,'rgba(79,93,255,0)')
 c.fillStyle=ag;c.fill();c.restore()
 c.beginPath()
 for(let dx=0;dx<=maxX;dx+=4){
  const u0=dx/gw
  const val=100-.18*100*(1-Math.exp(-u0*4.2))-u0*11
  const py=gy0-gh*(val/100)
  dx===0?c.moveTo(gx0+dx,py):c.lineTo(gx0+dx,py)
 }
 c.strokeStyle='#4f5dff';c.lineWidth=3.4;c.stroke()
 if(curveB>.35){
  const pop=ease((curveB-.35)/.45)
  const topY=gy0-gh*.82,botY=gy0-gh*.42
  c.save();c.globalAlpha=pop
  line(hookX,topY,hookX,botY,'#e84c1e',2.4)
  dot(hookX,topY,5.5,'#4f5dff')
  ring(hookX,topY,9+sin(time*4)*2.5,'rgba(79,93,255,.45)',1.8)
  box(hookX+12,topY-14,158,28,'#16171a',6)
  c.textAlign='center';c.fillStyle='#f8fafc';c.font='800 12px "PingFang SC",sans-serif'
  c.fillText('@{t8} +40% @{t9}',hookX+91,topY+4)
  c.restore()
 }
}
const takeaways=[
 ['01 @{t10}','3@{t11}',.45,1.25],
 ['02 @{t12}','@{t13}',1.95,2.75],
 ['03 @{t14}','@{t15}',3.45,4.25],
]
takeaways.forEach(([h1,h2,tA,tB],i)=>{
 const fk=phase(tA,tB)
 const cx0=60+i*180,cy0=308+(1-fk)*18
 c.save();c.globalAlpha=fk
 const active=(i===0&&time<2.0)||(i===1&&time>=2.0&&time<3.55)||(i===2&&time>=3.55)
 box(cx0,cy0,168,94,active?'#16171a':'#f7f5ef',10)
 c.strokeStyle=active?'#4f5dff':'#e4e0d5';c.lineWidth=active?2:1
 c.beginPath();c.roundRect(cx0,cy0,168,94,10);c.stroke()
 box(cx0+12,cy0+12,36,6,active?'#4f5dff':'#9ca3af',3)
 c.textAlign='left'
 c.fillStyle=active?'#f8fafc':'#16171a';c.font='800 14px "PingFang SC",sans-serif';c.fillText(h1,cx0+12,cy0+42)
 c.fillStyle=active?'#cbd5e1':'#575b66';c.font='500 11px "PingFang SC",sans-serif'
 c.fillText(h2.slice(0,9),cx0+12,cy0+63)
 c.fillText(h2.slice(9),cx0+12,cy0+79)
 c.restore()
})
const curtainLift=phase(1.05,1.85)
if(curtainLift<1){
 c.save()
 c.translate(0,-240*curtainLift)
 box(48,96,554,196,'#161822',12)
 box(48,96,8,196,'#4f5dff')
 c.textAlign='left';c.fillStyle='#818cf8';c.font='800 12px "Menlo",monospace'
 c.fillText('RETENTION HOOK STUDY · 1,200 @{t16}',74,132)
 c.fillStyle='#f8fafc';c.font='900 30px "PingFang SC",sans-serif'
 c.fillText('@{t17} 15 @{t18} = @{t19} 58% @{t20}',74,182)
 c.fillStyle='#94a3b8';c.font='600 15px "PingFang SC",sans-serif'
 c.fillText('@{t21} →',74,224)
 c.restore()
}
c.restore()
const pipX=636,pipY=34,pipW=288,pipH=390
c.save()
c.shadowColor='rgba(15,20,32,.22)';c.shadowBlur=28;c.shadowOffsetY=10
box(pipX,pipY,pipW,pipH,'#181d28',20)
c.restore()
c.save()
c.beginPath();c.roundRect(pipX,pipY,pipW,pipH,20);c.clip()
box(pipX,pipY,pipW,pipH,grad('#232b3b','#121620'))
for(let sx=pipX+22;sx<pipX+pipW;sx+=26){
 box(sx,pipY,10,pipH,'rgba(255,255,255,.025)')
}
shade(pipX+152,pipY+156,155,'#f59e0b40')
shade(pipX+82,pipY+110,120,'#4f5dff30')
const breath=sin(time*2.3)*2.5
const nod=sin(time*1.9)*.032+(curveB>.1&&curveB<.8?-.035:0)
const gestureLift=phase(1.85,2.45)*(1-.35*phase(4.4,5.4))
local(pipX+148,pipY+390+breath,0,()=>{
 path('M-112 10C-104 -82 -56 -112 0 -112C56 -112 104 -82 112 10Z','#283142')
 path('M-42 -110L0 -42L42 -110Z','#e8e2d5')
 path('M-54 -110L-18 -34L-2 -42L-34 -112Z','#1d2432')
 path('M54 -110L18 -34L2 -42L34 -112Z','#1d2432')
 box(-19,-152,38,48,'#dfa985',14)
 path('M-19 -132Q0 -116 19 -132V-148H-19Z','rgba(120,68,44,.22)')
 local(0,-192,nod,()=>{
  dot(-47,4,10,'#d9a17c');dot(47,4,10,'#d9a17c')
  box(-45,-56,90,108,'#e7b490',38)
  path('M-48 -14C-54 -58 -24 -74 6 -72C38 -70 54 -48 48 -10C38 -34 18 -44 -10 -42C-30 -40 -40 -28 -48 -14Z','#181b22')
  path('M-46 -22Q-22 -56 18 -48Q-8 -34 -46 -22Z','#262b36')
  const browY=-18-gestureLift*3
  path(`M-28 ${browY}Q-17 ${browY-5} -7 ${browY-1}`,'#181b22',3.2)
  path(`M7 ${browY-1}Q17 ${browY-5} 28 ${browY}`,'#181b22',3.2)
  const blink=Math.sin(time*1.7)>.97?.15:1
  for(const ex of [-17,17]){
   c.save();c.translate(ex,-6);c.scale(1,blink)
   dot(0,0,5.2,'#181b22');dot(-1.6,-1.6,1.6,'#fff')
   c.restore()
  }
  path('M0 -6L-3 10L3 12','rgba(145,84,56,.45)',2)
  const talk=.25+.75*Math.abs(sin(time*7.4))*((time%2.4)<1.95?1:.2)
  box(-11,21,22,4+talk*8,'#8c382d',4)
  if(talk>.45)box(-7,22,14,2.5,'#fff8f2',1)
 })
 const hx=-74-gestureLift*14,hy=-36-gestureLift*68
 local(hx,hy,-.28-gestureLift*.35,()=>{
  box(-16,0,32,68,'#323d52',12)
  box(-13,-6,26,10,'#f4f1ea',3)
  box(-12,-34,24,30,'#e7b490',9)
  path('M-12 -20L-26 -30','rgba(231,180,144,1)',7)
  path('M-6 -34V-48M2 -35V-50M10 -33V-45','rgba(231,180,144,1)',5.5)
 })
})
box(pipX+16,pipY+pipH-44,132,28,'rgba(15,19,28,.82)',14)
dot(pipX+32,pipY+pipH-30,4.5,'#149a58')
for(let b=0;b<7;b++){
 const bh=5+Math.abs(sin(time*8+b*1.1))*12
 box(pipX+46+b*11,pipY+pipH-30-bh/2,5,bh,'#e2e8f0',2)
}
c.restore()
c.strokeStyle='#ffffff';c.lineWidth=3
c.beginPath();c.roundRect(pipX,pipY,pipW,pipH,20);c.stroke()
const subText=time<2.05
 ?'“@{t22}”'
 :time<3.85
  ?'“@{t23}”'
  :'“@{t24}”'
box(114,446,732,54,'#16171a',12)
c.textAlign='center';c.fillStyle='#f8f6f0';c.font='700 18px "PingFang SC",sans-serif'
c.fillText(subText,480,479)
```

### PN2 · Eight-pose companion

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const stageStep=time<1.55?0:time<2.95?1:time<4.15?2:3
const pose=stageStep===0?0:stageStep===1?3:stageStep===2?1:2
const beatLocal=stageStep===0?phase(0,.65):stageStep===1?phase(1.55,2.15):stageStep===2?phase(2.95,3.5):phase(4.15,4.65)
bg('#f5f1e7')
for(let y=44;y<=496;y+=44)line(36,y,924,y,'rgba(24,25,30,.035)',1)
c.save()
c.shadowColor='rgba(24,25,30,.08)';c.shadowBlur=22;c.shadowOffsetY=8
box(42,32,876,306,'#ffffff',16)
c.restore()
c.strokeStyle='#e2ddd2';c.lineWidth=1.5
c.beginPath();c.roundRect(42,32,876,306,16);c.stroke()
box(68,54,96,24,'#18191e',6)
c.textAlign='center';c.fillStyle='#f4f1ea';c.font='800 11px "PingFang SC",sans-serif'
c.fillText('@{t1}',116,70)
c.textAlign='left';c.fillStyle='#18191e';c.font='900 25px "PingFang SC",sans-serif'
c.fillText('@{t2}',178,73)
line(68,92,892,92,'#ece8de',1.2)
const p1A=phase(.15,.95)
c.save();c.globalAlpha=p1A
const c1Act=stageStep<=1
box(68,110,258,204,stageStep===0?'#18191e':(stageStep===1?'#fff7ed':'#f7f5ef'),12)
c.strokeStyle=c1Act?'#ea580c':'#e2ddd2';c.lineWidth=c1Act?2:1.2
c.beginPath();c.roundRect(68,110,258,204,12);c.stroke()
c.textAlign='left';c.fillStyle=stageStep===0?'#f8fafc':'#18191e';c.font='800 15px "PingFang SC",sans-serif'
c.fillText('01 @{t3}42 @{t4}',86,138)
for(let r=0;r<6;r++){
 let cx0=86
 for(let seg=0;seg<4;seg++){
  const sw=24+Math.round(rand(r*9+seg)*38)
  if(cx0+sw<308){
   box(cx0,154+r*19,sw,13,r===2&&seg===2?'#c8350e':(r%2?'#64748b':'#94a3b8'),3)
  }
  cx0+=sw+5
 }
}
const phX=88+((time*68)%212)
line(phX,148,phX,268,'#c8350e',1.8)
c.fillStyle=stageStep===0?'#cbd5e1':'#78716c';c.font='600 12px "PingFang SC",sans-serif'
c.fillText('@{t5}',86,294)
c.restore()
const p2A=phase(.55,1.35)
c.save();c.globalAlpha=p2A
const c2Act=stageStep===2
box(351,110,258,204,c2Act?'#261212':(stageStep===1?'#1e222d':'#f7f5ef'),12)
c.strokeStyle=c2Act?'#e84c1e':'#e2ddd2';c.lineWidth=c2Act?2.4:1.2
c.beginPath();c.roundRect(351,110,258,204,12);c.stroke()
const p2Dark=c2Act||stageStep===1
c.textAlign='left';c.fillStyle=p2Dark?'#f8fafc':'#18191e';c.font='800 15px "PingFang SC",sans-serif'
c.fillText('02 @{t6}',369,138)
const gcx=480,gcy=226,gr=58
ring(gcx,gcy,gr,p2Dark?'#374151':'#e5e7eb',10,pi,pi*2)
ring(gcx,gcy,gr,'#e84c1e',10,pi*1.68,pi*2)
const needlePct=stageStep===0?.34:stageStep===1?.64:stageStep===2?(.92+.05*sin(time*18)):.20
const nAng=pi+needlePct*pi
line(gcx,gcy,gcx+cos(nAng)*(gr-8),gcy+sin(nAng)*(gr-8),p2Dark?'#f8fafc':'#18191e',3.5)
dot(gcx,gcy,6,'#e84c1e')
c.textAlign='center';c.fillStyle=c2Act?'#fb923c':(p2Dark?'#e2e8f0':'#475569');c.font='800 18px "Menlo",monospace'
c.fillText(c2Act?'99% @{t7}':stageStep===3?'18m @{t8}':'64% @{t9}',gcx,256)
c.textAlign='left';c.fillStyle=p2Dark?'#cbd5e1':'#78716c';c.font='600 12px "PingFang SC",sans-serif'
c.fillText('@{t10}',369,294)
c.restore()
const p3A=phase(1.15,2.0)
c.save();c.globalAlpha=p3A
const c3Act=pose===2
box(634,110,258,204,c3Act?'#161922':'#f7f5ef',12)
c.strokeStyle=c3Act?'#0e7a46':'#e2ddd2';c.lineWidth=c3Act?2.2:1.2
c.beginPath();c.roundRect(634,110,258,204,12);c.stroke()
c.textAlign='left';c.fillStyle=c3Act?'#f8fafc':'#18191e';c.font='800 15px "PingFang SC",sans-serif'
c.fillText('03 @{t11} · @{t12}',652,138)
;[['@{t13}','@{t14}'],['@{t15}','@{t16}'],['@{t17}','@{t18}']].forEach(([k1,k2],idx)=>{
 const ry=156+idx*42
 box(652,ry,222,34,c3Act?'#222734':'#ece9e0',7)
 dot(668,ry+17,5,c3Act?'#10b981':'#94a3b8')
 c.fillStyle=c3Act?'#f8fafc':'#18191e';c.font='800 12px "PingFang SC",sans-serif';c.fillText(k1,680,ry+15)
 c.fillStyle=c3Act?'#94a3b8':'#64748b';c.font='500 10px "PingFang SC",sans-serif';c.fillText(k2,680,ry+28)
})
c.restore()
const rigX=804,rigY=436
const bob=sin(time*4.8)*(pose===1?4.5:2.5)
const squash=1+.06*Math.exp(-beatLocal*5)*sin(beatLocal*18)
local(rigX,rigY,0,()=>{
 box(-54,48,108,12,'rgba(24,25,30,.14)',6)
 c.save()
 c.translate(0,48);c.scale(2-squash,squash);c.translate(0,-48+bob)
 const tilt=pose===0?-.08:pose===1?.09:.03*sin(time*3)
 local(0,18,tilt,()=>{
  path('M-46 32C-44 -18 -26 -34 0 -34C26 -34 44 -18 46 32Z','#d94e28')
  c.strokeStyle='#18191e';c.lineWidth=3;path('M-46 32C-44 -18 -26 -34 0 -34C26 -34 44 -18 46 32Z','#18191e',3)
  path('M-14 -32L0 8L14 -32Z','#fbf8f1')
  const headRot=pose===0?-.14+sin(time*3)*.04:pose===1?.12+sin(time*16)*.04:-.04+sin(time*2.5)*.03
  local(0,-66,headRot,()=>{
   box(-34,-34,68,66,'#f3c6a5',26)
   c.strokeStyle='#18191e';c.lineWidth=3;c.beginPath();c.roundRect(-34,-34,68,66,26);c.stroke()
   path('M-36 -10C-38 -42 -12 -52 12 -48C34 -44 40 -26 35 -8C24 -22 4 -26 -36 -10Z','#18191e')
   path('M6 -46Q16 -60 28 -52Q18 -42 14 -44Z','#18191e')
   if(pose===0){
    line(-22,-10,-8,-5,'#18191e',3.2);line(22,-10,8,-5,'#18191e',3.2)
    dot(-14,2,4,'#18191e');dot(14,2,4,'#18191e')
    path('M-10 18Q0 12 10 18','#18191e',2.8)
   }else if(pose===1){
    line(-24,-18,-8,-22,'#18191e',3.4);line(8,-22,24,-18,'#18191e',3.4)
    dot(-14,-3,8.5,'#ffffff');ring(-14,-3,8.5,'#18191e',2.6);dot(-14,-3,3.5,'#18191e')
    dot(14,-3,8.5,'#ffffff');ring(14,-3,8.5,'#18191e',2.6);dot(14,-3,3.5,'#18191e')
    box(-9,11,18,14,'#8f1d14',7);c.strokeStyle='#18191e';c.lineWidth=2.5;c.beginPath();c.roundRect(-9,11,18,14,7);c.stroke()
    line(-42,-44,-54,-56,'#c8350e',3);line(0,-56,0,-70,'#c8350e',3);line(42,-44,54,-56,'#c8350e',3)
   }else if(pose===3){
    line(-22,-6,-7,-12,'#18191e',3.2);line(22,-6,7,-12,'#18191e',3.2)
    path('M-20 1L-9 4L-20 7','#18191e',2.6);path('M20 1L9 4L20 7','#18191e',2.6)
    path('M-11 19Q0 11 11 19','#18191e',2.8)
    dot(26,-16,4.5,'#38bdf8')
   }else{
    path('M-22 -14Q-14 -20 -6 -14','#18191e',3)
    path('M6 -14Q14 -20 22 -14','#18191e',3)
    dot(-14,-3,4.8,'#18191e');dot(-15.5,-4.5,1.6,'#fff')
    dot(14,-3,4.8,'#18191e');dot(12.5,-4.5,1.6,'#fff')
    path('M-13 12Q0 25 14 11Z','#18191e')
    local(-48,-46,time*1.4,()=>{
     path('M0 -14Q2 -2 14 0Q2 2 0 14Q-2 2 -14 0Q-2 -2 0 -14Z','#f59e0b')
    })
   }
  })
  if(pose===0){
   local(-42,-8,-.45+sin(time*4)*.08,()=>{
    box(-26,-7,28,14,'#d94e28',7);c.strokeStyle='#18191e';c.lineWidth=2.6;c.beginPath();c.roundRect(-26,-7,28,14,7);c.stroke()
    dot(-32,0,8,'#f3c6a5')
    line(-34,-2,-44,-16,'#18191e',4)
    ring(-52,-28,15,'#18191e',3.5);dot(-52,-28,13,'rgba(56,189,248,.28)')
   })
  }else if(pose===1){
   for(const sgn of [-1,1]){
    local(sgn*38,-18,sgn*.55,()=>{
     box(-8,-34,16,34,'#d94e28',7);c.strokeStyle='#18191e';c.lineWidth=2.6;c.beginPath();c.roundRect(-8,-34,16,34,7);c.stroke()
     dot(0,-38,9,'#f3c6a5');ring(0,-38,9,'#18191e',2.4)
    })
   }
  }else if(pose===3){
   local(-34,-28,.45,()=>{
    box(-8,-38,16,38,'#d94e28',7);c.strokeStyle='#18191e';c.lineWidth=2.6;c.beginPath();c.roundRect(-8,-38,16,38,7);c.stroke()
    dot(4,-42,9,'#f3c6a5');ring(4,-42,9,'#18191e',2.4)
   })
  }else{
   local(-40,-14,-.35,()=>{
    box(-24,-8,26,15,'#d94e28',7);c.strokeStyle='#18191e';c.lineWidth=2.6;c.beginPath();c.roundRect(-24,-8,26,15,7);c.stroke()
    dot(-28,-2,9,'#f3c6a5');ring(-28,-2,9,'#18191e',2.4)
    box(-32,-18,7,14,'#f3c6a5',3)
   })
  }
 })
 c.restore()
})
const bubbles=[
 {bg:'#18191e',fg:'#f8fafc',tag:'@{t19}',tagCol:'#38bdf8',copy:'“@{t20}”'},
 {bg:'#3b2316',fg:'#fef3c7',tag:'@{t21}',tagCol:'#fbbf24',copy:'“@{t22}”'},
 {bg:'#c8350e',fg:'#ffffff',tag:'@{t23}',tagCol:'#fde047',copy:'“@{t24}”'},
 {bg:'#0e7a46',fg:'#ffffff',tag:'@{t25}',tagCol:'#a7f3d0',copy:'“@{t26}”'},
]
const curB=bubbles[stageStep]
const popScale=.78+.22*beatLocal+.04*Math.sin(beatLocal*pi)
local(442,418,0,()=>{
 c.scale(popScale,popScale)
 c.globalAlpha=clamp(beatLocal*2.2)
 c.save()
 c.shadowColor='rgba(24,25,30,.20)';c.shadowBlur=22;c.shadowOffsetY=7
 box(-264,-38,528,74,curB.bg,18)
 c.restore()
 path('M260 -8L290 6L260 18Z',curB.bg)
 box(-244,-22,72,22,'rgba(0,0,0,.26)',6)
 c.textAlign='center';c.fillStyle=curB.tagCol;c.font='800 11px "PingFang SC",sans-serif'
 c.fillText(curB.tag,-208,-7)
 c.textAlign='left';c.fillStyle=curB.fg;c.font='800 18px "PingFang SC",sans-serif'
 c.fillText(curB.copy,-160,6)
 for(let d=0;d<4;d++){
  dot(-238+d*13,18,3.2,d===stageStep?curB.tagCol:'rgba(255,255,255,.28)')
 }
})
```

### PN3 · Group portrait in depth

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const openK=phase(0,1.25)
const splitK=phase(1.85,3.55)
const heroK=phase(3.75,4.85)
bg('#111318')
shade(480,248,410,'#2b395044')
shade(480,256,240,'#e84c1e24')
c.save()
c.translate(480,318);c.scale(1,.26)
ring(0,0,382,'rgba(244,241,234,.11)',1.5)
ring(0,0,285,'rgba(244,241,234,.15)',1.2)
c.restore()
const pioneers=[
 {yr:'1924',title:'@{t1}',role:'@{t2}',col:'#64748b',kind:0},
 {yr:'1956',title:'@{t3}',role:'@{t4}',col:'#475569',kind:1},
 {yr:'1971',title:'@{t5}',role:'@{t6}',col:'#3b82f6',kind:2},
 {yr:'1989',title:'@{t7}',role:'@{t8}',col:'#6366f1',kind:0},
 {yr:'2004',title:'@{t9}',role:'@{t10}',col:'#0ea5e9',kind:1},
 {yr:'2015',title:'@{t11}',role:'@{t12}',col:'#149a58',kind:2},
 {yr:'2022',title:'@{t13}',role:'@{t14}',col:'#f59e0b',kind:0},
 {yr:'2026',title:'@{t15}',role:'@{t16}3D@{t17}',col:'#e84c1e',kind:3},
]
const baseRot=-pi*1.32+ease(clamp(time/5.3))*pi*1.58+(time>4.8?(time-4.8)*.08:0)
const N0=pioneers.length
const ringItems=pioneers.map((d,i)=>{
 const theta=baseRot+i*(pi*2/N0)
 const depth=sin(theta)
 const rx=362,ry=44
 const isHeroCard=i===7
 const xOrb=480+cos(theta)*rx
 const yOrb=326+depth*ry
 const x=isHeroCard?xOrb+(480-xOrb)*heroK*.72:xOrb
 const y=isHeroCard?yOrb+(302-yOrb)*heroK*.65:yOrb
 const sc=(.46+(depth+1)*.23)*(isHeroCard?1+.22*heroK:1-.06*heroK)
 return {...d,i,theta,depth,x,y,sc,isHeroCard}
})
function drawArchivalCard(it){
 const frontFactor=clamp((it.depth+.3)/1.3)
 const alpha=(.30+.70*frontFactor)*openK
 const warmPaper=it.depth>.35
 c.save()
 c.translate(it.x,it.y+(1-openK)*45)
 c.scale(it.sc,it.sc)
 c.globalAlpha=alpha
 c.save()
 c.shadowColor='rgba(0,0,0,.62)'
 c.shadowBlur=18+frontFactor*18;c.shadowOffsetY=8+frontFactor*8
 box(-96,-116,192,232,warmPaper?'#f5f1e6':'#1c212b',10)
 c.restore()
 c.strokeStyle=it.isHeroCard&&it.depth>.4?'#e84c1e':(warmPaper?'#d6d0c2':'rgba(255,255,255,.14)')
 c.lineWidth=it.isHeroCard&&it.depth>.4?3.2:1.4
 c.beginPath();c.roundRect(-96,-116,192,232,10);c.stroke()
 box(-82,-102,164,122,warmPaper?'#181c24':'#11151c',6)
 c.save();c.beginPath();c.rect(-82,-102,164,122);c.clip()
 shade(0,-34,88,it.col+'55')
 dot(-18,-56,19,'#0a0c10')
 path('M-54 22C-48 -18 -34 -32 -18 -32C-2 -32 12 -18 18 22Z','#0a0c10')
 if(it.kind===0){
  ring(38,-56,18,it.col,3);dot(38,-56,5,it.col)
  ring(64,-44,13,it.col,2.5);line(38,-38,64,-31,it.col,1.8)
 }else if(it.kind===1){
  box(22,-72,48,36,it.col,4);box(27,-67,38,24,'#0d1017',2)
  line(30,-55,42,-61,it.col,2);line(42,-61,58,-51,it.col,2)
 }else if(it.kind===2){
  for(let p=0;p<3;p++)box(24+p*6,-70+p*12,42,8,it.col,2)
 }else{
  ring(42,-52,22,'#e84c1e',2.8)
  dot(42,-52,7,'#fbbf24')
  line(20,-52,6,-46,'#fbbf24',2)
 }
 c.restore()
 box(-82,30,58,22,it.col,4)
 c.textAlign='center';c.fillStyle='#ffffff';c.font='800 12px "Menlo",monospace'
 c.fillText(it.yr,-53,45)
 c.textAlign='left'
 c.fillStyle=warmPaper?'#16181d':'#e2e8f0';c.font='800 16px "PingFang SC",sans-serif'
 c.fillText(it.title,-82,76)
 c.fillStyle=warmPaper?'#575c66':'#94a3b8';c.font='500 11px "PingFang SC",sans-serif'
 c.fillText(it.role,-82,97)
 c.restore()
}
function drawCentralMonolith(){
 const mw=384,mh=138,mx=480-mw/2,my=64
 const fadeM=(1-.22*heroK)*openK
 c.save();c.globalAlpha=fadeM
 box(mx,my,mw,mh,'#181c24',12)
 c.strokeStyle='rgba(244,241,234,.22)';c.lineWidth=1.5
 c.beginPath();c.roundRect(mx,my,mw,mh,12);c.stroke()
 c.save();c.beginPath();c.roundRect(mx,my,mw,mh,12);c.clip()
 const divX=mx+mw*(.82-.58*splitK)
 box(mx,my,divX-mx,mh,'#1e222b')
 c.save();c.beginPath();c.rect(mx,my,divX-mx,mh);c.clip()
 c.textAlign='left';c.fillStyle='#94a3b8';c.font='700 11px "PingFang SC",sans-serif'
 c.fillText('@{t18} · @{t19}',mx+18,my+28)
 c.fillStyle='#cbd5e1';c.font='800 28px "Menlo",monospace'
 c.fillText('16.0 @{t20}',mx+18,my+68)
 for(let r=0;r<2;r++)box(mx+18,my+88+r*18,120+rand(r)*80,10,'rgba(148,163,184,.25)',2)
 c.restore()
 box(divX,my,mx+mw-divX,mh,'#231917')
 c.save();c.beginPath();c.rect(divX,my,mx+mw-divX,mh);c.clip()
 c.textAlign='right';c.fillStyle='#fb923c';c.font='700 11px "PingFang SC",sans-serif'
 c.fillText('@{t21} · @{t22}',mx+mw-18,my+28)
 c.fillStyle='#f8fafc';c.font='900 28px "Menlo",monospace'
 c.fillText('18 @{t23}',mx+mw-18,my+68)
 ;['@{t24}','@{t25}'].forEach((s,k)=>{
  box(mx+mw-148,my+84+k*24,130,18,'rgba(232,76,30,.24)',4)
  c.fillStyle='#fed7aa';c.font='700 11px "PingFang SC",sans-serif';c.fillText(s,mx+mw-26,my+97+k*24)
 })
 c.restore()
 line(divX,my,divX,my+mh,'#e84c1e',2.5)
 dot(divX,my+mh/2,7,'#e84c1e')
 c.restore()
 c.restore()
}
const backLayer=ringItems.filter(it=>it.depth<0).sort((a,b)=>a.depth-b.depth)
const frontLayer=ringItems.filter(it=>it.depth>=0).sort((a,b)=>a.depth-b.depth)
backLayer.forEach(drawArchivalCard)
drawCentralMonolith()
frontLayer.forEach(drawArchivalCard)
box(0,0,960,46,'#0a0c10')
box(0,494,960,46,'#0a0c10')
line(42,46,918,46,'rgba(244,241,234,.16)',1)
line(42,494,918,494,'rgba(244,241,234,.16)',1)
c.textAlign='left';c.fillStyle='#e84c1e';c.font='800 12px "Menlo",monospace'
c.fillText('CHAPTER IV · @{t26}',44,29)
c.textAlign='right';c.fillStyle='#d6d3cb';c.font='600 12px "PingFang SC",sans-serif'
c.fillText('@{t27}1924 — 2026@{t28}',916,29)
const citeA=phase(2.4,3.8)
c.save();c.globalAlpha=.45+.55*citeA
c.textAlign='left';c.fillStyle='#94a3b8';c.font='600 12px "PingFang SC",sans-serif'
c.fillText('@{t29}',44,521)
if(heroK>.1){
 c.globalAlpha=heroK
 c.textAlign='right';c.fillStyle='#f59e0b';c.font='800 13px "PingFang SC",sans-serif'
 c.fillText('@{t30} 53× · @{t31}',916,521)
}
c.restore()
```
