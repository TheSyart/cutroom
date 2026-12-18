# Cutroom 精制画廊动效 · M 动态与讲解上篇（M1–M20）

本分片存放 Cutroom 画廊 M 系列上篇（M1–M20）共 20 款高精 2D/2.5D 讲解、金句、转场与科普动效源码。

### M1 · 白板手绘讲解

```json
{"parts":["brush","stroke"],"events":["白板标尺与标题落笔","大模型与工具手脚线稿逐段绘出并上色","红笔圈注闭环与手写笔尖收尾"]}
```

```js
bg('#fbfaf7')
// Subtle architectural dry-erase dot grid
for(let x=48;x<=912;x+=36)for(let y=48;y<=468;y+=36)dot(x,y,1,'rgba(27,27,27,.11)')
// Top editorial whiteboard header & highlighter swoosh
const h0=phase(0,.9)
c.save();c.globalAlpha=.24*h0;box(64,66,288*h0,16,'#facc15',6);c.restore()
c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 28px "PingFang SC"';c.fillText('大模型是大脑，Harness 是手脚',68,78)
c.fillStyle='#64748b';c.font='600 12px "Menlo"';c.fillText('WHITEBOARD EXPLAINER · LLM + AGENT HARNESS LOOP',68,100)
c.textAlign='center'
box(756,52,136,30,'rgba(229,67,43,.1)',15)
text('手绘拆解 · 01',824,72,13,'#e5432b','PingFang SC',700)
const ink='#1f2937',red='#e5432b',blue='#2563eb'
// Soft watercolor wash fills fading in after line-art starts
const fillA=phase(2.0,3.3),fillB=phase(2.8,4.0)
c.save();c.globalAlpha=.88*fillA
path('M178 308Q132 296 138 250Q144 196 196 188Q226 144 282 158Q338 148 360 198Q400 218 386 270Q378 312 332 314Z','#dbeafe')
c.restore()
c.save();c.globalAlpha=.88*fillB
box(588,162,256,64,'#fef3c7',12)
box(588,244,256,64,'#dcfce7',12)
box(588,326,256,64,'#fee2e2',12)
c.restore()
// Left brain/cloud outline drawn by animated marker pen
stroke('M178 308Q132 296 138 250Q144 196 196 188Q226 144 282 158Q338 148 360 198Q400 218 386 270Q378 312 332 314Z',phase(.15,1.55),ink,3.5,true)
stroke('M210 236Q244 214 274 238M256 268Q292 246 326 268M226 276Q258 294 294 278',phase(.95,1.85),blue,2.8,false)
// Right 3 hand-drawn tool cards (Harness arms)
stroke('M588 174Q588 162 600 162H832Q844 162 844 174V214Q844 226 832 226H600Q588 226 588 214Z',phase(1.3,2.3),ink,3,true)
stroke('M588 256Q588 244 600 244H832Q844 244 844 256V296Q844 308 832 308H600Q588 308 588 296Z',phase(1.85,2.85),ink,3,true)
stroke('M588 338Q588 326 600 326H832Q844 326 844 338V378Q844 390 832 390H600Q588 390 588 378Z',phase(2.35,3.3),ink,3,true)
// Connector arrows: Plan -> Execute -> Observe
stroke('M392 224Q486 176 576 194M562 184L578 194L564 205',phase(2.4,3.5),ink,3,false)
stroke('M394 268L576 276M563 267L578 276L563 286',phase(2.7,3.7),ink,3,false)
stroke('M578 362Q464 416 320 330M336 328L318 329L326 346',phase(3.2,4.7),red,3.5,true)
// Labels & step callouts
c.save();c.globalAlpha=phase(1.4,2.2)
text('大语言模型 LLM',264,220,18,'#1e3a8a','PingFang SC',800)
text('推理 · 规划 · 决策',264,344,13,'#475569','PingFang SC',600)
c.restore()
c.save();c.globalAlpha=phase(2.3,3.2)
c.textAlign='left'
;[['01','读取上下文与文件',198,'#b45309'],['02','调用终端与工具',280,'#15803d'],['03','验证结果并反馈',362,'#b91c1c']].forEach(([n,lbl,y,col])=>{
 box(604,y-18,30,24,col,6);c.textAlign='center';text(n,619,y-1,12,'#fff','Menlo',800)
 c.textAlign='left';c.fillStyle='#1b1b1b';c.font='700 17px "PingFang SC"';c.fillText(lbl,646,y)
})
c.textAlign='center';c.restore()
// Red marker emphasis underline under feedback loop
stroke('M394 402Q464 394 532 404',phase(3.8,4.9),red,3.2,false)
c.save();c.globalAlpha=phase(3.8,4.5);text('闭环纠错',464,394,14,red,'PingFang SC',800);c.restore()
// Bottom whiteboard aluminum marker ledge
box(42,482,876,12,'#d6d3cb',4);box(42,482,876,4,'#eceae4',2)
box(112,473,74,9,'#1f2937',4);box(198,473,74,9,red,4);box(284,473,74,9,blue,4)
```

### M2 · 纸感手写笔记

```json
{"parts":["brush","paper","stroke"],"events":["米白活页纸铺展与大字标题落笔","三条手写要点与荧光笔批注依次呈现","深色反转金句贴纸重音定格"]}
```

```js
// Brief dramatic dark-board invert flash around t=2.1..2.75s
const inv=time>2.12&&time<2.72
bg(inv?'#141519':'#e9e1d2')
if(!inv){
 // Subtle desk shadow & notebook paper sheet
 page(480,272,788,452,-.014,'#fbfaf5')
 local(480,272,-.014,()=>{
  // Notebook ruled lines & crimson vertical margin
  for(let y=-150;y<=190;y+=34)line(-370,y,370,y,'rgba(148,175,194,.32)',1)
  line(-312,-226,-312,226,'rgba(229,67,43,.32)',1.4)
  // Spiral binder punch holes on left edge
  for(let i=0;i<9;i++){
   const py=-186+i*46
   dot(-368,py,7,'#d8cfc0');ring(-368,py,7,'rgba(27,27,27,.14)',1)
  }
  // Top editorial headline + highlighter sweep
  const hl=phase(.2,1.1)
  c.save();c.globalAlpha=.36;box(-286,-168,274*hl,26,'#fde047',4);c.restore()
  c.textAlign='left'
  c.fillStyle='#1b1b1b';c.font='800 34px "PingFang SC"';c.fillText('你可以这样做的 3 步',-284,-144)
  c.fillStyle='#78716c';c.font='600 12px "Menlo"';c.fillText('FIELD NOTEBOOK · PAGE 07 / ACTIONABLE PLAYBOOK',-284,-118)
  // 3 handwritten-feel checklist rows
  const items=[
   {n:'01',t:'先锁定一个具体痛点，不要试图面面俱到',s:'痛点越窄，开头 3 秒越锋利',y:-56,a:.55},
   {n:'02',t:'用对比画面讲清前后变化，少讲抽象名词',s:'观众看懂结构，才会继续听细节',y:14,a:1.25},
   {n:'03',t:'每段留一个可复述的结论，帮用户记住你',s:'好笔记 = 一眼能抄走的行动清单',y:84,a:2.75},
  ]
  items.forEach((it,idx)=>{
   const f=phase(it.a,it.a+.7)
   c.save();c.globalAlpha=f
   box(-284,it.y-22,34,26,idx===2?'#e5432b':'#1b1b1b',6)
   c.textAlign='center';text(it.n,-267,it.y-4,13,'#fbfaf5','Menlo',800)
   c.textAlign='left'
   c.fillStyle='#1b1b1b';c.font='700 20px "PingFang SC"';c.fillText(it.t,-236,it.y-2)
   c.fillStyle='#64748b';c.font='500 13px "PingFang SC"';c.fillText(it.s,-236,it.y+20)
   c.restore()
  })
  // Red marker circle around step 01 & wavy underline under step 03
  stroke('M-292 -72Q-268 -90 -240 -68Q-236 -40 -268 -40Q-296 -42 -292 -72',phase(1.05,1.8),'#e5432b',2.6,false)
  stroke('M-236 112Q-172 104 -108 112T20 112T148 112',phase(3.25,4.15),'#e5432b',3,true)
  // Handwritten red margin annotation
  c.save();c.globalAlpha=phase(3.3,4.0)
  c.textAlign='center'
  text('重点！',-340,86,14,'#e5432b','PingFang SC',800)
  c.restore()
 })
 // High-contrast dark-card snap callout pinned bottom-right
 const dk=phase(3.0,3.8)
 if(dk>0){
  local(726,422,.025*(1-dk)+.012,()=>{
   c.save();c.globalAlpha=dk;c.shadowColor='rgba(15,23,42,.32)';c.shadowBlur=20;c.shadowOffsetY=8
   box(-148,-46,296,92,'#16181f',10)
   c.restore();c.save();c.globalAlpha=dk
   box(-148,-46,6,92,'#e5432b',[10,0,0,10])
   c.textAlign='left'
   c.fillStyle='#e5432b';c.font='700 11px "Menlo"';c.fillText('KEY TAKEAWAY',-126,-20)
   c.fillStyle='#fbfaf7';c.font='800 20px "PingFang SC"';c.fillText('少讲道理，多给步骤',-126,10)
   c.fillStyle='#94a3b8';c.font='500 12px "PingFang SC"';c.fillText('反色卡片制造节奏重音',-126,32)
   c.restore()
  })
 }
 noise(900,'rgba(82,66,44,.06)')
}else{
 // Crisp dark invert accent beat (t=2.12..2.72s)
 grid(48,'rgba(255,255,255,.05)')
 box(160,186,640,168,'#1f222b',14)
 line(160,186,800,186,'#e5432b',4)
 text('PAUSE · 划重点',480,236,16,'#e5432b','Menlo',800)
 text('只记最核心的一句话',480,296,46,'#fbfaf7','PingFang SC',800)
 text('DARK BEAT CUT · 0.6s',480,334,13,'#94a3b8','Menlo',600)
}
c.textAlign='center'
```

### M3 · 文字建筑（口播金句专用）

```json
{"parts":["brush"],"events":["底座文字地基与左右承重词柱立起","朱红横梁文字架稳顶部跨度","结尾金句稳立于建筑之巅定格"]}
```

```js
bg('#f7f4ec')
// Architectural elevation grid & ground datum line
for(let x=96;x<=864;x+=96)line(x,52,x,480,'rgba(27,27,27,.06)',1)
for(let y=80;y<=460;y+=76)line(72,y,888,y,'rgba(27,27,27,.06)',1)
line(72,456,888,456,'#1b1b1b',2.5)
// Subtle architectural dimension callouts
c.textAlign='left'
c.fillStyle='#78716c';c.font='600 11px "Menlo"';c.fillText('TYPE ARCHITECTURE · ELEVATION 01',76,46)
c.fillText('DATUM +0.00m',76,476)
c.textAlign='right';c.fillText('APEX +4.20m',884,46)
c.textAlign='center'
// Stage 1: Foundation slab ("地板")
const fBase=phase(.15,1.05)
local(480,424+(1-fBase)*52,0,()=>{
 c.save();c.globalAlpha=fBase
 box(-336,-32,672,64,'#1b1b1b',4)
 text('持 续 积 累  ·  打 牢 根 基',0,10,28,'#fbfaf7','PingFang SC',800)
 c.restore()
})
// Stage 2: Twin load-bearing text columns ("柱子")
const fCol=phase(.9,2.05)
;[{x:212,chars:['深','度','思','考'],tag:'COL-L'},{x:748,chars:['反','复','实','践'],tag:'COL-R'}].forEach(col=>{
 const h=204*fCol
 c.save();c.globalAlpha=fCol
 box(col.x-44,392-h,88,h,'#e8e2d5',3)
 c.strokeStyle='#1b1b1b';c.lineWidth=2;c.strokeRect(col.x-44,392-h,88,h)
 // Capital & base flanges
 box(col.x-54,382,108,10,'#1b1b1b',2)
 if(fCol>.7)box(col.x-54,392-h,108,10,'#1b1b1b',2)
 col.chars.forEach((ch,i)=>{
  const cy=392-h+44+i*42
  if(cy<378)text(ch,col.x,cy,28,'#1b1b1b','PingFang SC',800)
 })
 text(col.tag,col.x,406,10,'#78716c','Menlo',700)
 c.restore()
})
// Center interior brace words ("内撑")
const fMid=phase(1.55,2.45)
c.save();c.globalAlpha=fMid
line(256,388,704,202,'rgba(27,27,27,.14)',1.5)
line(704,388,256,202,'rgba(27,27,27,.14)',1.5)
text('把 每 一 次 试 错',480,292,26,'#57534e','PingFang SC',700)
text('变成向上生长的脚手架',480,332,20,'#78716c','PingFang SC',600)
c.restore()
// Stage 3: Vermilion cross-beam ("大梁") dropping onto the columns
const fBeam=phase(2.15,3.15)
local(480,162-(1-fBeam)*120,0,()=>{
 c.save();c.globalAlpha=fBeam;c.shadowColor='rgba(229,67,43,.24)';c.shadowBlur=18;c.shadowOffsetY=8
 box(-362,-28,724,56,'#e5432b',4)
 c.restore();c.save();c.globalAlpha=fBeam
 ;[-340,340].forEach(rx=>dot(rx,0,5,'#fbfaf7'))
 text('打  破  边  界   ·   向  上  建  造',0,10,26,'#fbfaf7','PingFang SC',800)
 c.restore()
})
// Stage 4: Crown quote standing proudly atop the beam ("站立的金句")
const fTop=phase(3.05,4.15)
local(480,104-(1-fTop)*48,0,()=>{
 c.save();c.globalAlpha=fTop
 // Subtle contact shadow directly on top of the beam
 box(-220,24,440,6,'rgba(27,27,27,.12)',3)
 text('学习，相信自己',0,12,62,'#1b1b1b','PingFang SC',800)
 // Editorial red seal stamp on the right
 box(256,-34,76,26,'#e5432b',4)
 text('金句落点',294,-16,12,'#fbfaf7','PingFang SC',700)
 c.restore()
})
// Vertical height guide on right side
c.save();c.globalAlpha=phase(2.6,3.6)
line(862,134,862,456,'rgba(229,67,43,.45)',1.2)
line(854,134,870,134,'#e5432b',1.5);line(854,456,870,456,'#e5432b',1.5)
c.restore()
```

### M4 · 一个元素串全片

```json
{"parts":["brush","paper"],"events":["橙色圆点从开关出发完成启动","圆点跃为字母圆点并拖出增长曲线","最终落位结尾徽章形成全片视觉暗线"]}
```

```js
bg('#fbfaf7')
// Editorial 4-chapter storyboard panels connected by one continuous orange thread
const panels=[
 {x:48,w:196,bg:'#f3f0e8',num:'01',lbl:'触发开关',dark:false},
 {x:268,w:196,bg:'#181c24',num:'02',lbl:'点亮想法',dark:true},
 {x:488,w:196,bg:'#f3f0e8',num:'03',lbl:'趋势曲线',dark:false},
 {x:708,w:196,bg:'#141821',num:'04',lbl:'归于核心',dark:true},
]
// Top header
c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 26px "PingFang SC"';c.fillText('一枚圆点，串联四个镜头',52,66)
c.fillStyle='#64748b';c.font='600 12px "Menlo"';c.fillText('VISUAL THREAD · SINGLE MOTIF ACROSS SCENES',52,88)
c.textAlign='center'
// Draw 4 modular scene cards
panels.forEach((p,i)=>{
 const act=phase(i*1.05,i*1.05+.6)
 c.save();c.globalAlpha=.35+.65*act
 box(p.x,116,p.w,344,p.bg,14)
 c.strokeStyle=p.dark?'rgba(255,255,255,.1)':'rgba(27,27,27,.1)';c.lineWidth=1.2
 c.beginPath();c.roundRect(p.x,116,p.w,344,14);c.stroke()
 text(p.num,p.x+32,148,13,'#e5432b','Menlo',800)
 text(p.lbl,p.x+p.w/2,434,16,p.dark?'#f8fafc':'#1b1b1b','PingFang SC',700)
 c.restore()
})
// Panel 1 interior: Toggle switch flipped ON by the dot
const sw=phase(.2,1.1)
box(88,256,116,52,sw>.5?'rgba(229,67,43,.18)':'#d6d3cb',26)
c.strokeStyle='#1b1b1b';c.lineWidth=2;c.beginPath();c.roundRect(88,256,116,52,26);c.stroke()
dot(114+64*sw,282,18,'#e5432b')
text(sw>.5?'ON':'OFF',146,342,13,'#475569','Menlo',700)
// Panel 2 interior: Giant letter 'i' whose tittle is the orange dot
const p2=phase(1.15,2.2)
box(352,248,28,118,'#f8fafc',6)
text('dea',408,364,34,'rgba(248,250,252,.45)','Helvetica Neue',700)
c.save();c.globalAlpha=p2;dot(366,216-12*(1-p2),18,'#e5432b');c.restore()
// Panel 3 interior: Spline trend curve traced by the orange dot
const p3=phase(2.2,3.4)
line(516,356,656,356,'rgba(27,27,27,.2)',1.5)
line(516,216,516,356,'rgba(27,27,27,.2)',1.5)
c.beginPath()
for(let k=0;k<=28*p3;k++){
 const t0=k/28,cx=518+t0*134,cy=342-96*ease(t0)-24*sin(t0*pi*2)
 k?c.lineTo(cx,cy):c.moveTo(cx,cy)
}
c.strokeStyle='#e5432b';c.lineWidth=4;c.lineCap='round';c.stroke()
if(p3>0){
 const ex=518+p3*134,ey=342-96*ease(p3)-24*sin(p3*pi*2)
 dot(ex,ey,11,'#e5432b')
}
// Panel 4 interior: Final emblem & concentric pulse rings
const p4=phase(3.4,4.5)
local(806,282,0,()=>{
 ring(0,0,66*p4,'rgba(255,255,255,.14)',1.5)
 ring(0,0,42*p4,'rgba(229,67,43,.45)',2)
 if(p4>.1)shade(0,0,58*p4,'#e5432b')
 dot(0,0,18*p4,'#e5432b')
})
// Continuous connecting dotted trajectory linking all 4 stages
const prog=phase(.35,4.45)
const pts=[[178,282],[366,216],[586,288],[806,282]]
c.save();c.setLineDash([6,6]);c.strokeStyle='rgba(229,67,43,.45)';c.lineWidth=2
c.beginPath()
pts.forEach(([x,y],i)=>{
 if(i===0)c.moveTo(x,y)
 else{
  const [px,py]=pts[i-1]
  c.quadraticCurveTo((px+x)/2,Math.min(py,y)-52,x,y)
 }
})
c.stroke();c.restore()
// Live traveling hero dot gliding along the unified arc
const seg=clamp(prog)*3,si=Math.min(2,Math.floor(seg)),st=seg-si
const [ax,ay]=pts[si],[bx,by]=pts[si+1],mx=(ax+bx)/2,my=Math.min(ay,by)-52
const hx=(1-st)*(1-st)*ax+2*(1-st)*st*mx+st*st*bx
const hy=(1-st)*(1-st)*ay+2*(1-st)*st*my+st*st*by
shade(hx,hy,36,'#e5432b')
dot(hx,hy,13,'#e5432b');ring(hx,hy,19+3*sin(time*5),'rgba(229,67,43,.5)',2)
// Bottom unified progress bar
box(48,484,864,6,'rgba(27,27,27,.1)',3)
box(48,484,864*prog,6,'#e5432b',3)
```

### M5 · 一镜到底

```json
{"parts":["brush","paper"],"events":["手动推进旧场景平滑放大推进","镜头无硬切穿越取景窗进入智能座舱","自动巡航视野与导航轨迹完整定格"]}
```

```js
// Continuous single-take camera zoom from Manual Era -> Autonomous Cockpit (no hard cuts)
const z=phase(.2,4.15)
bg('#ece8de')
// Outer world (Manual Push Era) smoothly scaling outward past camera edges
local(480,270,0,()=>{
 const s1=1+z*2.6
 c.save();c.scale(s1,s1)
 // Warm blueprint background of era 1
 grid(40,'rgba(27,27,27,.06)')
 // Left/right manual mechanical gear silhouettes that sweep past edges
 c.globalAlpha=clamp(1-z*1.35)
 ;[-320,320].forEach((gx,idx)=>{
  ring(gx,0,86,'#94a3b8',10)
  burst(gx,0,12,86,18,'#94a3b8',8,time*(idx?-.3:.3))
 })
 text('以前：全靠手动推进',0,-182,22,'#475569','PingFang SC',700)
 c.restore()
 // Portal / Windshield Frame smoothly expanding from small window to full hero cockpit
 const w=240+z*620,h=142+z*314
 c.save()
 c.shadowColor='rgba(15,23,42,.28)';c.shadowBlur=32;c.shadowOffsetY=12
 box(-w/2,-h/2,w,h,'#0f172a',22-z*6)
 c.restore()
 // Clip inside the expanding continuous portal
 c.save()
 c.beginPath();c.roundRect(-w/2+4,-h/2+4,w-8,h-8,18-z*4);c.clip()
 // Deep atmospheric night-to-dawn autonomous horizon inside portal
 const sky=c.createLinearGradient(0,-h/2,0,h/2)
 sky.addColorStop(0,'#0b1324');sky.addColorStop(.52,'#162847');sky.addColorStop(1,'#0d1526')
 c.fillStyle=sky;c.fillRect(-w/2,-h/2,w,h)
 // Horizon radial dawn glow
 shade(0,-14,220+z*80,'#38bdf8')
 // Perspective road & autonomous lane ribbons
 const roadY=24
 line(-w/2,roadY,w/2,roadY,'rgba(148,163,184,.32)',1.5)
 path('M-34 '+roadY+'L34 '+roadY+'L290 250H-290Z','rgba(15,23,42,.86)')
 // Animated glowing lane guides flowing toward camera
 for(let i=0;i<7;i++){
  const d=((i/7)+time*.32)%1,yy=roadY+d*d*210,len=8+d*24
  line(0,yy,0,yy+len,'#38bdf8',2+d*2)
 }
 // Left/right autonomous lane edges
 line(-34,roadY,-240,250,'#38bdf8',2.5)
 line(34,roadY,240,250,'#38bdf8',2.5)
 // Predictive trajectory ribbon curving gently ahead
 const curveX=sin(time*1.4)*26
 c.beginPath();c.moveTo(0,210);c.quadraticCurveTo(curveX,96,curveX*.4,roadY+8)
 c.strokeStyle='rgba(56,189,248,.35)';c.lineWidth=34;c.stroke()
 c.beginPath();c.moveTo(0,210);c.quadraticCurveTo(curveX,96,curveX*.4,roadY+8)
 c.strokeStyle='#7dd3fc';c.lineWidth=3;c.stroke()
 // Cockpit HUD cards emerging smoothly once zoomed in
 const hud=phase(2.4,3.8)
 c.globalAlpha=hud
 // Top-left status badge inside cockpit
 box(-w/2+28,-h/2+26,226,44,'rgba(15,23,42,.72)',10)
 dot(-w/2+48,-h/2+48,5,'#34d399')
 c.textAlign='left';c.fillStyle='#f8fafc';c.font='700 15px "PingFang SC"';c.fillText('自动巡航已接管',-w/2+64,-h/2+53)
 // Right floating telemetry pill
 box(w/2-184,-h/2+26,156,44,'rgba(15,23,42,.72)',10)
 c.textAlign='center';text('ONE-TAKE · 2.0',w/2-106,-h/2+53,13,'#7dd3fc','Menlo',700)
 // Center hero headline above horizon
 text('坐进去，它自己往前走',0,-66,34,'#f8fafc','PingFang SC',800)
 text('CONTINUOUS CAMERA MORPH · ZERO CUTS',0,-34,12,'#94a3b8','Menlo',600)
 // Sleek minimal steering / dashboard silhouette at bottom
 box(-260,h/2-62,520,70,'rgba(15,23,42,.92)',28)
 line(-160,h/2-30,160,h/2-30,'rgba(56,189,248,.5)',2)
 c.restore()
 // Crisp metallic frame stroke
 c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2
 c.beginPath();c.roundRect(-w/2,-h/2,w,h,22-z*6);c.stroke()
})
```

### M6 · 苹果发布会风

```json
{"parts":["brush","paper"],"events":["柔和银白画布与玻璃光晕浮现","钛金硬件视口在连续缓动中展开界面卡片","核心特性胶囊与发布会标题清透定格"]}
```

```js
// Luminous keynote studio surface
bg(grad('#f8fafc','#dce5f2'))
// Soft ambient keynote light blooms
shade(260,150,280,'#bfdbfe')
shade(720,380,260,'#e0e7ff')
// Subtle continuous camera float (never completely static)
const drift=sin(time*.85)*8,tilt=-.05+.04*sin(time*.7)
// Top minimal keynote eyebrow & hero title
const t0=phase(.15,1.1)
c.save();c.globalAlpha=t0
text('SPATIAL WORKSPACE',480,62,12,'#3b82f6','Menlo',800)
text('轻盈于形，全速响应',480,104,36,'#0f172a','PingFang SC',800)
c.restore()
// Centerpiece floating glass hardware frame
const intro=phase(.3,1.5)
local(480,294+drift+(1-intro)*36,tilt*(1-intro*.4),()=>{
 // Deep soft keynote cast shadow
 c.save();c.shadowColor='rgba(15,23,42,.18)';c.shadowBlur=48;c.shadowOffsetY=24
 box(-236,-132,472,264,'#cbd5e1',28)
 c.restore()
 // Machined titanium outer bezel + inner obsidian glass screen
 box(-236,-132,472,264,'#94a3b8',28)
 box(-232,-128,464,256,'#0f172a',24)
 // Clipped live UI inside glass screen
 c.save();c.beginPath();c.roundRect(-224,-120,448,240,18);c.clip()
 const sg=c.createLinearGradient(-224,-120,224,120)
 sg.addColorStop(0,'#0f172a');sg.addColorStop(.55,'#172554');sg.addColorStop(1,'#1e3a8a')
 c.fillStyle=sg;c.fillRect(-224,-120,448,240)
 shade(-60,-20,170,'#3b82f6');shade(120,40,140,'#38bdf8')
 // Top glass window dots & title bar
 ;['#fb7185','#fbbf24','#34d399'].forEach((col,i)=>dot(-196+i*16,-96,4.5,col))
 text('Studio Pro · Live Engine',0,-92,12,'rgba(248,250,252,.72)','Menlo',600)
 // Left frosted widget: real-time audio/compute wave
 box(-198,-66,220,158,'rgba(255,255,255,.1)',14)
 c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=1;c.beginPath();c.roundRect(-198,-66,220,158,14);c.stroke()
 c.textAlign='left';c.fillStyle='#93c5fd';c.font='700 11px "Menlo"';c.fillText('NEURAL PIPELINE',-180,-40)
 c.fillStyle='#f8fafc';c.font='800 32px "Helvetica Neue"';c.fillText('120 FPS',-180,2)
 c.textAlign='center'
 for(let i=0;i<18;i++){
  const bh=14+24*Math.abs(sin(time*3.2+i*.45))
  box(-180+i*10.5,72-bh,6,bh,i>12?'#60a5fa':'#f8fafc',3)
 }
 // Right frosted widget stack: 2 sleek glass status tiles
 box(38,-66,162,72,'rgba(255,255,255,.12)',14)
 text('M4 PRO',119,-22,22,'#ffffff','Helvetica Neue',800)
 text('统一内存架构',119,-2,11,'#bfdbfe','PingFang SC',600)
 box(38,20,162,72,'rgba(59,130,246,.32)',14)
 text('3.8×',119,62,24,'#ffffff','Menlo',800)
 text('实时渲染提速',119,82,11,'#e0f2fe','PingFang SC',600)
 // Diagonal soft glass specular sweep
 const sx=-340+((time*110)%680)
 c.fillStyle='rgba(255,255,255,.08)'
 c.beginPath();c.moveTo(sx,-140);c.lineTo(sx+64,-140);c.lineTo(sx-40,140);c.lineTo(sx-104,140);c.closePath();c.fill()
 c.restore()
})
// Floating frosted glass feature pills on left and right
const pA=phase(1.5,2.5),pB=phase(2.1,3.1)
;[
 {x:132,y:248,t:'流体运镜',s:'0 静止硬切',f:pA},
 {x:828,y:326,t:'液态玻璃',s:'高反差层次',f:pB},
].forEach(c0=>{
 c.save();c.globalAlpha=c0.f
 c.shadowColor='rgba(15,23,42,.08)';c.shadowBlur=18;c.shadowOffsetY=6
 box(c0.x-78,c0.y-30+(1-c0.f)*18,156,60,'rgba(255,255,255,.84)',16)
 c.restore();c.save();c.globalAlpha=c0.f
 c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=1.5
 c.beginPath();c.roundRect(c0.x-78,c0.y-30+(1-c0.f)*18,156,60,16);c.stroke()
 text(c0.t,c0.x,c0.y-2+(1-c0.f)*18,16,'#0f172a','PingFang SC',800)
 text(c0.s,c0.x,c0.y+18+(1-c0.f)*18,11,'#3b82f6','PingFang SC',600)
 c.restore()
})
// Bottom minimal spec footer
text('KEYNOTE MOTION GRAMMAR  ·  SMOOTH CONTINUOUS CAMERA',480,498,12,'#64748b','Menlo',600)
```

### M7 · 极简卡点

```json
{"parts":["brush"],"events":["第一重拍切入表格与周报高频任务","连续重拍以单一强调色切换极简几何符号","终拍聚焦核心行动口号强力定格"]}
```

```js
// 4 punchy Swiss-minimalist beat cuts synced cleanly at 1.15s intervals (beat 3 lands at 3.45..6s -> iconic at t=4.6s)
const step=time<1.15?0:time<2.3?1:time<3.45?2:3
const localT=step===0?time:step===1?time-1.15:step===2?time-2.3:time-3.45
const snap=ease(clamp(localT/.26))
const dark=step%2===1
const bgCol=dark?'#12141a':'#fbfaf7'
const fgCol=dark?'#fbfaf7':'#14161c'
const acc='#e5432b'
bg(bgCol)
// Clean Swiss margin framing & beat index
c.textAlign='left'
c.fillStyle=dark?'rgba(255,255,255,.45)':'rgba(20,22,28,.45)'
c.font='700 13px "Menlo"';c.fillText('BEAT CUT · 104 BPM',68,62)
c.textAlign='right';c.fillText('0'+(step+1)+' / 04',892,62)
c.textAlign='center'
// Center high-contrast single-idea visual emblem (one idea per beat!)
local(480,236,0,()=>{
 const sc=.84+.16*snap
 c.scale(sc,sc)
 if(step===0){
  // Beat 1: Spreadsheet grid
  box(-110,-82,220,164,'rgba(20,22,28,.06)',12)
  for(let r=0;r<3;r++)for(let k=0;k<3;k++){
   box(-92+k*64,-64+r*46,54,36,r===0&&k===2?acc:fgCol,6)
  }
 }else if(step===1){
  // Beat 2: Weekly report bars
  ;[-64,-22,20,62].forEach((yy,i)=>box(-116,yy-12,i===2?168:232,24,i===2?acc:fgCol,6))
 }else if(step===2){
  // Beat 3: Verification stamp ring
  ring(0,0,84,fgCol,10)
  path('M-34 4L-8 30L44 -28',acc,14)
 }else{
  // Beat 4 (Climax at t=4.6s): Precision aperture & lightning action core
  ring(0,0,98+6*sin(time*4),'rgba(229,67,43,.22)',2)
  dot(0,0,78,acc)
  path('M8 -44L-28 6H4L-10 46L30 -6H-2Z','#fbfaf7')
  // Subtle geometric corner ticks
  ;[-1,1].forEach(sx=>[-1,1].forEach(sy=>{
   line(sx*124,sy*92,sx*104,sy*92,fgCol,3)
   line(sx*124,sy*92,sx*124,sy*72,fgCol,3)
  }))
 }
})
// Bold single-line punchy Swiss typography below emblem
const titles=['每天整理的表格','每周要写的周报','反复核对的数据','全部交给 Agent']
const subs=['SPREADSHEETS','WEEKLY REPORTS','MANUAL CHECKS','ONE-CLICK AUTOMATION']
local(480,394+(1-snap)*26,0,()=>{
 c.save();c.globalAlpha=snap
 text(titles[step],0,0,48,step===3?acc:fgCol,'PingFang SC',800)
 text(subs[step],0,34,13,dark?'#94a3b8':'#64748b','Menlo',700)
 c.restore()
})
// Bottom 4-segment beat indicator bar
for(let i=0;i<4;i++){
 const bx=336+i*74
 box(bx,478,60,6,i===step?acc:dark?'rgba(255,255,255,.15)':'rgba(20,22,28,.12)',3)
}
```

### M8 · 口播 + 逐字字幕

```json
{"parts":["brush","paper"],"events":["白底实景卡片缓推建立口播视觉主线","音频波形脉动伴随逐字卡拉OK字幕精准推进","关键词朱红高亮并完整收束全句"]}
```

```js
bg('#fbfaf7')
// Top editorial minimal meta bar
c.textAlign='left'
c.fillStyle='#94a3b8';c.font='600 12px "Menlo"';c.fillText('EP.12  ·  VOICEOVER & WORD-SYNCED CAPTIONS',68,46)
c.textAlign='right';c.fillStyle='#1b1b1b';c.fillText('00:0'+Math.floor(time)+':'+String(Math.floor((time%1)*30)).padStart(2,'0'),892,46)
c.textAlign='center'
// Upper photographic documentary card with slow Ken Burns drift
const driftX=sin(time*.5)*10,driftScale=1+.04*u
c.save()
c.shadowColor='rgba(15,23,42,.12)';c.shadowBlur=30;c.shadowOffsetY=12
box(118,68,724,274,'#ffffff',16)
c.restore()
c.save()
c.beginPath();c.roundRect(126,76,708,258,12);c.clip()
local(480+driftX,205,0,()=>{
 c.scale(driftScale,driftScale)
 // Crisp illustrated documentary scene (creator studio by sunlit window)
 const sky=c.createLinearGradient(0,-140,0,140)
 sky.addColorStop(0,'#dbeafe');sky.addColorStop(.6,'#f1f5f9');sky.addColorStop(1,'#e2e8f0')
 c.fillStyle=sky;c.fillRect(-380,-140,760,280)
 shade(190,-70,170,'#fde68a')
 hills(46,24,.3,'#94a3b8');hills(86,18,1.4,'#64748b')
 // Architectural window frame & foreground wooden desk
 box(-380,74,760,80,'#334155')
 box(-190,-18,220,126,'#0f172a',10);box(-182,-10,204,110,'#1e293b',6)
 // Live timeline bars on creator monitor
 box(-164,14,120,12,'#38bdf8',4);box(-164,34,162,12,'#e5432b',4);box(-164,54,96,12,'#94a3b8',4)
 // Studio mic silhouette on right
 line(176,108,176,22,'#1e293b',6);box(160,-18,32,48,'#0f172a',16)
 ring(176,12,24,'#475569',3,0,pi)
})
// Subtle caption tag on corner of photo card
box(144,94,132,26,'rgba(15,23,42,.72)',13)
dot(158,107,4,'#e5432b')
text('实景口播素材',216,112,12,'#f8fafc','PingFang SC',700)
c.restore()
// Subtle live voiceover waveform divider
for(let i=0;i<36;i++){
 const wv=4+14*Math.abs(sin(time*7+i*.55))*Math.exp(-((i-18)**2)/140)
 box(228+i*14,370-wv/2,4,wv,Math.abs(i-18)<7?'#e5432b':'rgba(27,27,27,.18)',2)
}
// Word-by-word synced karaoke subtitle lines
const words=[
 {w:'好的视频',t:.25,row:0,x:246},
 {w:'不是堆砌特效，',t:1.05,row:0,x:474},
 {w:'而是让',t:2.05,row:0,x:692},
 {w:'每一句话',t:2.75,row:1,x:288},
 {w:'都精准',t:3.45,row:1,x:470},
 {w:'落地',t:4.15,row:1,x:618},
 {w:'。',t:4.55,row:1,x:678},
]
let activeIdx=-1
words.forEach((wd,i)=>{if(time>=wd.t)activeIdx=i})
words.forEach((wd,i)=>{
 const on=time>=wd.t,cur=i===activeIdx
 const pop=on?phase(wd.t,wd.t+.22):0
 const y=(wd.row===0?432:488)+(1-pop)*10
 if(cur&&wd.w!=='。'){
  const bw=wd.w.length*36+18
  box(wd.x-bw/2,y-33,bw,44,'rgba(229,67,43,.13)',10)
  box(wd.x-bw/2+10,y+8,bw-20,3,'#e5432b',2)
 }
 const col=!on?'rgba(27,27,27,.18)':cur?'#e5432b':'#1b1b1b'
 text(wd.w,wd.x,y,34,col,'PingFang SC',800)
})
```

### M9 · 情绪弧线：混乱、掌控、清晰

```json
{"parts":["brush","paper"],"events":["无序粒子与斜线呈现开头混乱感","所有形状平滑变形收束为有序矩阵","最终聚为清透地平线托起核心结论"]}
```

```js
// Continuous emotional transition: Chaos (0..1.7s) -> Control (1.7..3.4s) -> Clarity (3.4..6s)
const m1=phase(.9,2.5),m2=phase(2.9,4.35)
// Background transitions smoothly from turbulent deep slate to serene crisp ivory-mist
const lerp=(a,b,t0)=>Math.round(a+(b-a)*t0)
const bgR=lerp(18,246,m2),bgG=lerp(24,247,m2),bgB=lerp(38,244,m2)
bg('rgb('+bgR+','+bgG+','+bgB+')')
const fgDark=m2>.5
const fg=fgDark?'#161b26':'#f8fafc'
const muted=fgDark?'#64748b':'#94a3b8'
// Top 3-act emotional arc header
const stage=m2>.55?2:m1>.55?1:0
;[['01 混乱',220],['02 掌控',480],['03 清晰',740]].forEach(([lbl,x],i)=>{
 const on=i===stage
 box(x-64,40,128,32,on?'#e5432b':fgDark?'rgba(22,27,38,.07)':'rgba(255,255,255,.08)',16)
 text(lbl,x,61,14,on?'#ffffff':muted,'PingFang SC',700)
})
line(288,56,412,56,muted,1);line(548,56,672,56,muted,1)
// 48 persistent geometric shapes morphing seamlessly across all 3 emotional states (no hard cut!)
const cols=8,rows=6
for(let i=0;i<cols*rows;i++){
 const gx=i%cols,gy=Math.floor(i/cols)
 // State 0: Chaotic scattered orbiting shards
 const cx=120+rand(i*3+1)*720+sin(time*2.6+i)*52
 const cy=120+rand(i*3+2)*310+cos(time*2.2+i*1.3)*42
 const ca=(rand(i)-.5)*2.4+sin(time*3+i)*.6
 // State 1: Controlled structured 8x6 grid
 const ox=168+gx*88,oy=148+gy*46,oa=0
 // State 2: Clarity — all 48 capsules align into one razor-clean luminous horizon rule
 const fx=136+i*(688/47),fy=326,fa=0
 // Blend 0 -> 1 -> 2
 const x01=cx+(ox-cx)*m1,y01=cy+(oy-cy)*m1,a01=ca+(oa-ca)*m1
 const x=x01+(fx-x01)*m2,y=y01+(fy-y01)*m2,a=a01+(fa-a01)*m2
 const w=24*(1-m1*.25)*(1-m2*.38)+m2*12
 const h=7*(1-m2*.45)
 const col=m2>.6?(i>17&&i<30?'#e5432b':'#1e293b'):(i%5===0?'#e5432b':i%3===0?'#38bdf8':'#94a3b8')
 local(x,y,a,()=>{
  box(-w/2,-h/2,w,h,col,3)
 })
}
// Clarity centerpiece quote emerging cleanly above the aligned horizon bar
c.save();c.globalAlpha=phase(3.45,4.35)
text('穿过噪点，只留本质',480,248,52,'#161b26','PingFang SC',800)
text('FROM TURBULENCE TO SINGULAR CLARITY',480,290,13,'#64748b','Menlo',700)
c.restore()
// Bottom subtle emotional curve telemetry track
c.save();c.globalAlpha=.85
c.beginPath()
for(let k=0;k<=80;k++){
 const t0=k/80,px=136+t0*688
 const amp=Math.max(0,1-t0*1.45)*24
 const py=456+sin(t0*34)*amp
 k?c.lineTo(px,py):c.moveTo(px,py)
}
c.strokeStyle=fgDark?'rgba(22,27,38,.28)':'rgba(255,255,255,.3)'
c.lineWidth=2;c.stroke()
const curX=136+clamp(u/.88)*688
dot(curX,456,6,'#e5432b')
text('情绪平滑弧线 · 无硬切变形',480,498,12,muted,'PingFang SC',600)
c.restore()
```

### M10 · 把一个抽象概念、一种情绪做成画面

```json
{"parts":["brush","paper"],"events":["深靛空间中不安回环与念头碎片不断压缩","核心脉动震荡放大过度思考的情绪张力","清澈呼吸波纹向外舒展化解思绪漩涡"]}
```

```js
// Abstract emotional portrait: "过度思考 / OVERTHINKING"
bg(grad('#0b0e1c','#151630'))
const calm=phase(3.3,4.9)
// Deep atmospheric core aura shifting from tense crimson-violet to tranquil indigo-cyan
shade(480,268,260,calm>.5?'#38bdf8':'#7c3aed')
shade(480,268,140,calm>.5?'#f59e0b':'#e5432b')
// Subtle radial coordinate hairlines
ring(480,268,220,'rgba(255,255,255,.06)',1)
ring(480,268,140,'rgba(255,255,255,.08)',1)
// 18 restless intersecting elliptical orbits that gradually untangle into concentric stillness
for(let i=0;i<18;i++){
 const ang=(i/18)*pi+(1-calm)*(sin(time*1.6+i)*.45)
 const rx=72+i*10.5
 const ry=rx*(.34+.66*calm)
 local(480,268,ang,()=>{
  c.beginPath();c.ellipse(0,0,rx,ry,0,0,pi*2)
  c.strokeStyle=i%4===0?'rgba(229,67,43,.42)':calm>.4?'rgba(125,211,252,.28)':'rgba(196,181,253,.24)'
  c.lineWidth=i%5===0?1.8:1
  c.stroke()
 })
}
// Orbiting abstract thought fragments (no characters or objects, pure typographic/geometric feeling)
const thoughts=['万一呢','来不及','再改改','够好吗','如果...','等一下','哪里错了','重新来']
thoughts.forEach((word,i)=>{
 const baseR=118+(i%3)*54+calm*36
 const a=i*(pi*2/thoughts.length)+time*(.38-.22*calm)
 const tx=480+cos(a)*baseR*1.32,ty=268+sin(a)*baseR*.68
 c.save();c.globalAlpha=.28+.48*(.5+.5*sin(time*2.2+i))
 text(word,tx,ty,14+(i%2)*4,i%3===0?'#fca5a5':'#cbd5e1','PingFang SC',600)
 c.restore()
})
// Expanding calm breathing ripples once clarity begins
for(let k=0;k<3;k++){
 const r=((time*48+k*78)%230)
 c.save();c.globalAlpha=(1-r/230)*.42*calm
 ring(480,268,r,'#7dd3fc',2)
 c.restore()
}
// Central pulsing consciousness core
const coreR=20+4*sin(time*(5-3*calm))
ring(480,268,coreR+12,'rgba(255,255,255,.25)',1.5)
dot(480,268,coreR,'#fbfaf7')
dot(480,268,coreR*.42,'#e5432b')
// Minimal editorial title & emotional state caption
c.textAlign='left'
c.fillStyle='rgba(248,250,252,.88)';c.font='800 24px "PingFang SC"';c.fillText('过度思考的形状',58,64)
c.fillStyle='#94a3b8';c.font='600 12px "Menlo"';c.fillText('ABSTRACT EMOTION · NOISE TO STILLNESS',58,86)
c.textAlign='center'
box(352,462,256,34,'rgba(15,23,42,.72)',17)
c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=1;c.beginPath();c.roundRect(352,462,256,34,17);c.stroke()
text(calm>.5?'情绪状态：逐渐归于平静':'情绪状态：思绪高频回响',480,484,13,calm>.5?'#7dd3fc':'#fca5a5','PingFang SC',700)
```

### M11 · 人生循环

```json
{"parts":["brush","paper"],"events":["四季环形时间轨道与四大阶段节点展开","中心剪影随周期从童年成长至晚年","尾端箭头无缝回接起点呼应终生学习"]}
```

```js
bg('#faf7f0')
// Editorial header
c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 26px "PingFang SC"';c.fillText('学无止境 · 人生循环',58,64)
c.fillStyle='#64748b';c.font='600 12px "Menlo"';c.fillText('SEAMLESS LIFE CYCLE · CONTINUOUS LOOP',58,86)
c.textAlign='center'
// Main circular life track centered at (480, 274)
const cx=480,cy=274,R0=176
// Subtle outer dial ticks
burst(cx,cy,48,R0+16,6,'rgba(27,27,27,.14)',1.2,0)
ring(cx,cy,R0,'rgba(27,27,27,.12)',8)
// 4 quadrant stage arcs (Childhood -> Youth -> Prime -> Elder -> back to Childhood)
const stages=[
 {lbl:'童年 · 好奇',en:'CHILDHOOD',a0:-pi,a1:-pi/2,col:'#f59e0b',lx:226,ly:156},
 {lbl:'青年 · 探索',en:'YOUTH',a0:-pi/2,a1:0,col:'#2563eb',lx:734,ly:156},
 {lbl:'盛年 · 深耕',en:'PRIME',a0:0,a1:pi/2,col:'#0f766e',lx:734,ly:392},
 {lbl:'晚年 · 传薪',en:'WISDOM',a0:pi/2,a1:pi,col:'#e5432b',lx:226,ly:392},
]
const cycleA=-pi+u*pi*2 // seamlessly loops -pi -> +pi over 6s!
const curIdx=Math.floor(u*4)%4
stages.forEach((st,i)=>{
 const on=i===curIdx
 ring(cx,cy,R0,st.col,on?10:5,st.a0+.08,st.a1-.08)
 // Stage label cards positioned cleanly outside each quadrant
 box(st.lx-84,st.ly-26,168,52,on?'#1b1b1b':'#ffffff',12)
 c.strokeStyle=on?st.col:'rgba(27,27,27,.12)';c.lineWidth=on?2:1
 c.beginPath();c.roundRect(st.lx-84,st.ly-26,168,52,12);c.stroke()
 text(st.lbl,st.lx,st.ly-2,16,on?'#fbfaf7':'#1b1b1b','PingFang SC',800)
 text(st.en,st.lx,st.ly+16,10,on?st.col:'#64748b','Menlo',700)
 // Connecting hairline tick to ring
 const ma=(st.a0+st.a1)/2
 line(cx+cos(ma)*(R0+24),cy+sin(ma)*(R0+24),st.lx+(st.lx<cx?84:-84),st.ly,'rgba(27,27,27,.16)',1.2)
})
// Seamless loop-back arrow glyph at the -pi junction (leftmost point)
local(cx-R0,cy,-pi/2,()=>{path('M-8 10L0 -8L8 10Z','#e5432b')})
// Center circular stage with growing/aging walker silhouette
dot(cx,cy,124,'#ffffff')
ring(cx,cy,124,'rgba(27,27,27,.1)',1.5)
line(cx-84,cy+66,cx+84,cy+66,'#1b1b1b',2)
// Smooth height/posture curve that peaks in Prime and gently returns at loop boundary
const ageCurve=sin(u*pi)
const scaleFig=.62+.58*ageCurve
const hairCol=u>.7?'#cbd5e1':'#1b1b1b'
walker(cx,cy+65,scaleFig,'#1e293b',hairCol)
// Age-specific prop: paper plane (child), book (youth/prime), warm lantern & cane (elder)
if(curIdx===0){
 path('M514 282L542 268L522 294Z','#f59e0b')
}else if(curIdx===1||curIdx===2){
 box(cx+26,cy-8,26,18,'#2563eb',3);line(cx+39,cy-8,cx+39,cy+10,'#ffffff',1.5)
}else{
 line(cx+36,cy+12,cx+42,cy+65,'#78350f',4)
 shade(cx+46,cy-4,24,'#f59e0b');dot(cx+46,cy-4,6,'#f59e0b')
}
// Live orbital marker bead gliding smoothly around the track
const ox=cx+cos(cycleA)*R0,oy=cy+sin(cycleA)*R0
dot(ox,oy,12,'#fbfaf7');dot(ox,oy,7,stages[curIdx].col)
// Bottom poetic tagline
text('从起点到终点，仍是新的起点',480,504,15,'#475569','PingFang SC',700)
```

### M12 · 剪纸皮影

```json
{"parts":["brush","paper"],"events":["暖橘灯影幕布与雕花窗棂亮起","多层剪纸山峦松树与亮灯院落错落排布","牵手归家皮影伴提线缓缓走近家门"]}
```

```js
// Backlit shadow-puppet amber parchment screen
bg(grad('#ffd996','#c85a1c'))
shade(480,230,360,'#fff3c4')
shade(260,180,220,'#fde68a')
// Far warm paper-cut mountain ridges (layered translucency)
hills(336,36,.4,'rgba(124,45,18,.32)')
hills(378,24,1.5,'rgba(88,28,12,.58)')
// Mid-ground silhouetted gnarled pine tree on left & warm courtyard house on right
tree(164,412,150,'#2b1208','#3d1a0c')
// Warm paper-cut moon behind branches
dot(246,138,44,'#fffbeb')
// Courtyard house with warm glowing interior windows
house(718,412,1.38,'#230e06','#140703','#fef08a')
// Subtle hearth smoke curling up from chimney
for(let i=0;i<5;i++){
 const sm=((time*.45+i*.2)%1)
 c.save();c.globalAlpha=(1-sm)*.35
 dot(768+sin(time*2+i)*12+sm*18,228-sm*72,8+sm*14,'#fff7ed')
 c.restore()
}
// Foreground shadow-puppet parent & child walking gently toward home
const walkX=196+268*ease(u)
walker(walkX,412,1.18,'#140703','#140703')
walker(walkX+66,412,.72,'#140703','#140703')
// Joined hand silhouette between parent and child
line(walkX+16,356,walkX+54,370,'#140703',5)
// Delicate traditional shadow-puppet control rods rising subtly upward
line(walkX+8,334,walkX+24,140,'rgba(20,7,3,.26)',1.4)
line(walkX+66,356,walkX+84,176,'rgba(20,7,3,.22)',1.2)
// Foreground solid shadow ground & floating golden paper dust
box(0,410,960,130,'#140703')
for(let i=0;i<18;i++){
 const px=(rand(i)*860+50+time*14)%960
 const py=110+rand(i+31)*270+sin(time*2+i)*12
 dot(px,py,2+rand(i+9)*2,'rgba(255,247,237,.65)')
}
// Ornate dark wooden shadow-box proscenium frame & corner fretwork
box(0,0,960,26,'#140703');box(0,0,34,540,'#140703');box(926,0,34,540,'#140703')
c.strokeStyle='rgba(254,215,170,.28)';c.lineWidth=1.5;c.strokeRect(42,34,876,472)
// Poetic carved-seal title cartouche on lower stage apron
box(322,442,316,52,'rgba(255,243,196,.08)',8)
c.strokeStyle='rgba(254,215,170,.35)';c.lineWidth=1;c.strokeRect(322,442,316,52)
text('灯 火 可 亲  ·  剪 纸 归 家',480,474,22,'#fef3c7','PingFang SC',700)
noise(1100,'rgba(78,34,12,.09)')
```

### M13 · 手绘定格，第一人称

```json
{"parts":["brush","paper","stroke"],"events":["10fps定格纸面抖动与主角桌面雷达小机登场","第一人称手绘气泡逐句自我介绍","公告抓手卡纸弹出展示核心能力"]}
```

```js
// Quantized 10 FPS stop-motion clock for authentic hand-crafted frame jitter
const q=Math.floor(time*10)/10
const jx=(rand(Math.floor(q*10)+1)-.5)*3.2
const jy=(rand(Math.floor(q*10)+9)-.5)*2.6
const jr=(rand(Math.floor(q*10)+17)-.5)*.018
bg('#f6ecd6')
// Subtle craft-paper grid & animator's peg-bar holes at top
for(let x=60;x<=900;x+=48)line(x,46,x,494,'rgba(120,90,50,.06)',1)
for(let i=0;i<5;i++)box(336+i*66,18,26,9,'rgba(120,90,50,.18)',4)
// Top-left stop-motion slate tag
c.textAlign='left'
c.fillStyle='#78350f';c.font='700 12px "Menlo"';c.fillText('STOP-MOTION · 10 FPS · FIRST-PERSON OBJECT',58,56)
c.textAlign='center'
// Main character: Friendly hand-drawn "Bulletin Radar Bot" speaking in first person!
const enter=ease(clamp(q/.85))
const talking=q>.7&&q<5.4
local(304+jx,324+jy+(1-enter)*60,jr,()=>{
 // Soft cut-paper drop shadow
 box(-96,94,192,16,'rgba(92,64,36,.16)',8)
 // Wiggling radar antenna on head
 const antA=.18*sin(q*9)
 local(0,-98,antA,()=>{
  line(0,0,0,-48,'#1b1b1b',5)
  dot(0,-54,13,'#e5432b');ring(0,-54,22+4*sin(q*10),'rgba(229,67,43,.45)',2)
 })
 // Cut-paper boxy body with hand-inked outline
 box(-92,-98,184,186,'#fef9ef',26)
 c.strokeStyle='#1b1b1b';c.lineWidth=4.5;c.beginPath();c.roundRect(-92,-98,184,186,26);c.stroke()
 // Faceplate window
 box(-68,-68,136,84,'#1e293b',14)
 // Blinking expressive eyes
 const blink=(Math.floor(q*10)%27)===0
 if(blink){
  line(-40,-34,-18,-34,'#fef9ef',4);line(18,-34,40,-34,'#fef9ef',4)
 }else{
  dot(-29,-34,11,'#fef9ef');dot(29,-34,11,'#fef9ef')
  dot(-26,-34,4,'#1b1b1b');dot(32,-34,4,'#1b1b1b')
 }
 // Animated stop-motion talking mouth synced to quantized beats
 const mouthH=talking?6+10*Math.abs(sin(q*14)):4
 box(-20,-8,40,mouthH,'#e5432b',6)
 // Warm cheek dots & chest badge
 dot(-52,-12,6,'rgba(229,67,43,.45)');dot(52,-12,6,'rgba(229,67,43,.45)')
 box(-58,34,116,32,'#fde68a',8)
 text('公告小雷达',0,55,15,'#1b1b1b','PingFang SC',800)
 // Cute little waving paper arm holding a fresh bulletin clip
 local(96,6,-.35+.2*sin(q*7),()=>{
  line(0,0,46,-26,'#1b1b1b',6)
  box(34,-66,56,44,'#ffffff',6)
  c.strokeStyle='#1b1b1b';c.lineWidth=3;c.strokeRect(34,-66,56,44)
  line(44,-52,80,-52,'#e5432b',3);line(44,-40,72,-40,'#94a3b8',3)
 })
})
// First-person hand-drawn speech bubble on the right
const b1=ease(clamp((q-.75)/.45)),b2=ease(clamp((q-2.3)/.45))
local(664-jx*.6,204+jy*.6,-jr*.7,()=>{
 c.save();c.globalAlpha=b1
 // Speech bubble shadow + fill + hand-inked border
 box(-198,-88,396,174,'rgba(92,64,36,.12)',22)
 box(-204,-94,396,174,'#fffdf8',22)
 path('M-204 16L-240 38L-194 46Z','#fffdf8')
 c.strokeStyle='#1b1b1b';c.lineWidth=4
 c.beginPath();c.roundRect(-204,-94,396,174,22);c.stroke()
 c.textAlign='left'
 c.fillStyle='#e5432b';c.font='800 13px "Menlo"';c.fillText('FIRST-PERSON MONOLOGUE',-176,-58)
 c.fillStyle='#1b1b1b';c.font='800 26px "PingFang SC"';c.fillText('“嗨！我是帮你抓公告的。”',-176,-16)
 c.globalAlpha=b2
 c.fillStyle='#475569';c.font='700 20px "PingFang SC"';c.fillText('每天早 8 点自动巡检，',-176,24)
 c.fillStyle='#1b1b1b';c.fillText('有新变动第一时间喊你！',-176,54)
 c.restore()
})
// Bottom cut-paper checklist stamp card
const cardF=ease(clamp((q-3.2)/.5))
c.save();c.globalAlpha=cardF
local(664,394+(1-cardF)*20,.018,()=>{
 box(-178,-36,356,72,'#1b1b1b',12)
 text('已盯住 14 个官网 · 今日更新 2 条',0,6,17,'#fde68a','PingFang SC',700)
})
c.restore()
noise(1600,'rgba(88,58,28,.08)')
```

### M14 · 像素视差跑道

```json
{"parts":["brush","paper","extras"],"events":["暮紫像素星空与三层视差城市错速滚动","像素主角跃步冲刺并收集金色积分方块","顶栏街机仪表与里程路牌实时推进"]}
```

```js
// Retro-modern multi-layer pixel parallax runner
bg(grad('#171130','#352359'))
// Layer 0: Pixel stars & chunky stepped pixel moon
for(let i=0;i<36;i++){
 const sx=Math.floor((rand(i)*960)/6)*6,sy=Math.floor((rand(i+21)*230)/6)*6
 const tw=(Math.floor(time*4+i)%4)===0?6:4
 box(sx,sy,tw,tw,i%3===0?'#fde047':'rgba(255,255,255,.72)')
}
// Chunky pixel moon
;[[2,0,4,1],[1,1,6,1],[0,2,8,4],[1,6,6,1],[2,7,4,1]].forEach(([x,y,w,h])=>box(748+x*8,78+y*8,w*8,h*8,'#fef08a'))
// Layer 1: Slow far pixel mountains (scroll speed 30px/s)
const off1=(time*30)%240
for(let i=-1;i<6;i++){
 const mx=Math.floor((i*240-off1)/8)*8
 for(let s=0;s<9;s++)box(mx+s*12,356-s*12,240-s*24,14,'#261a47')
}
// Layer 2: Mid-speed neon pixel skyline (scroll speed 95px/s)
const off2=(time*95)%320
for(let i=-1;i<5;i++){
 const bx=Math.floor((i*320-off2)/6)*6
 const specs=[[0,148,54],[66,204,66],[144,126,54],[210,176,72]]
 specs.forEach(([dx,h,w],j)=>{
  box(bx+dx,396-h,w,h,'#3b2a66')
  // Pixel lit windows
  for(let wy=396-h+14;wy<384;wy+=20)for(let wx=bx+dx+10;wx<bx+dx+w-14;wx+=16){
   if(rand(wx*.1+wy*.07+j)>.45)box(wx,wy,8,10,(j%2===0)?'#38bdf8':'#f472b6')
  }
 })
}
// Layer 3: Fast foreground pixel track & milestone flags (scroll speed 260px/s)
box(0,396,960,144,'#181826')
box(0,396,960,10,'#e5432b')
const off3=(time*260)%64
for(let i=-1;i<18;i++){
 const tx=Math.floor((i*64-off3)/4)*4
 box(tx,406,32,12,'#312e81')
 box(tx+32,418,32,12,'#1e1b4b')
}
// Scrolling distance milestone signs
for(let i=0;i<4;i++){
 const sx=960-((time*260+i*280)%1160)
 box(sx,346,6,50,'#94a3b8')
 box(sx-26,324,58,24,'#0f172a')
 text((i+1)+'00M',sx+3,341,12,'#fde047','Menlo',800)
}
// Collectible pixel coins floating ahead of runner
for(let i=0;i<5;i++){
 const cx=960-((time*220+i*190)%1040)
 const cy=296+sin(time*5+i)*12
 if(cx>360){
  box(cx-8,cy-10,16,20,'#facc15')
  box(cx-4,cy-6,8,12,'#fef9c3')
 }
}
// Hero pixel runner with trailing scarf & jump arc
const jump=Math.abs(sin(time*3.6))*44
const rx=332,ry=360-jump
// Pixel dust puffs behind runner
for(let i=0;i<4;i++){
 const dp=(time*8+i)%4
 box(rx-44-dp*18,386-dp*4,10-dp*2,10-dp*2,'rgba(248,250,252,.45)')
}
// Trailing red pixel scarf
for(let k=0;k<4;k++)box(rx-38-k*11,ry-6+sin(time*12+k)*5,10,8,'#e5432b')
pixel(rx,ry,9,'#f8fafc','#e5432b')
// Crisp arcade HUD bar at top
box(36,28,888,46,'rgba(15,23,42,.82)',8)
c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=1.5;c.strokeRect(36,28,888,46)
c.textAlign='left'
c.fillStyle='#fde047';c.font='800 16px "Menlo"';c.fillText('STAGE 04 · PARALLAX RUN',56,57)
c.fillStyle='#38bdf8';c.fillText('SPEED 2.6×',368,57)
c.textAlign='right'
c.fillStyle='#f8fafc';c.fillText('SCORE '+String(Math.floor(time*480)).padStart(5,'0'),904,57)
c.textAlign='center'
text('近景快移 · 中景楼宇 · 远景山脉三层错速视差',480,486,15,'#cbd5e1','PingFang SC',700)
```

### M15 · 狭缝扫描

```json
{"parts":["brush","paper"],"events":["精密光学标尺与暗黑暗房坐标系建立","狭缝扫描线向右逐片拉出连续时空彩带","实时采样探针与曝光参数读数定格"]}
```

```js
bg('#0a0e18')
// Precision optical darkroom grid & top/bottom timecode rulers
for(let x=96;x<=864;x+=64)line(x,86,x,452,'rgba(148,163,184,.08)',1)
for(let y=126;y<=412;y+=72)line(96,y,864,y,'rgba(148,163,184,.08)',1)
line(96,452,864,452,'rgba(148,163,184,.32)',1.5)
for(let i=0;i<=24;i++){
 const rx=96+i*32
 line(rx,452,rx,i%4===0?464:458,'rgba(148,163,184,.45)',1.2)
}
// Top header
c.textAlign='left'
c.fillStyle='#f8fafc';c.font='800 24px "PingFang SC"';c.fillText('狭缝扫描 · 连续时间切片',96,56)
c.fillStyle='#64748b';c.font='600 12px "Menlo"';c.fillText('SLIT-SCAN CHRONOPHOTOGRAPHY · Δt = 33.3ms / SLICE',96,76)
c.textAlign='center'
// Active scan sweep x position (reaches ~82% across at t=4.6s, full sculptural ribbon visible)
const scanP=clamp(.12+u*.92)
const scanX=96+scanP*768
// Render 128 continuous temporal vertical slices captured behind the slit cursor
const slices=128
for(let i=0;i<slices;i++){
 const s=i/(slices-1),sx=96+s*768
 if(sx>scanX)break
 const ph=time*2.6-s*5.4
 // Multi-band optical harmonic displacement (sculptural ribbon)
 const cy=268+sin(ph)*74+sin(ph*2.1)*18
 const env=Math.sqrt(Math.max(.08,1-((s-.5)*1.75)**2))
 const hh=64*env*(.72+.28*cos(ph*1.5))
 // Outer cyan halo slice
 box(sx,cy-hh*1.12,6.5,hh*2.24,'rgba(56,189,248,.16)')
 // Primary vermilion-coral body slice
 box(sx,cy-hh,6.5,hh*2,'#e5432b')
 // Inner warm amber core ribbon
 box(sx,cy-hh*.48,6.5,hh*.96,'#f59e0b')
 // Crisp white specular crest line
 box(sx,cy-hh*.14,6.5,hh*.28,'#fff7ed')
}
// Vertical luminous slit aperture beam at scanX
const probeY=268+sin(time*2.6-scanP*5.4)*74+sin((time*2.6-scanP*5.4)*2.1)*18
c.save()
c.shadowColor='#38bdf8';c.shadowBlur=18
line(scanX,92,scanX,450,'#7dd3fc',2)
c.restore()
// Live moving object captured right at the slit aperture
shade(scanX,probeY,54,'#f59e0b')
dot(scanX,probeY,24,'#facc15')
ring(scanX,probeY,32,'#f8fafc',2.5)
dot(scanX,probeY,7,'#0a0e18')
// Floating slit readout badge following cursor
const bx=clamp((scanX-160)/600)*600+96
box(bx,98,158,30,'rgba(15,23,42,.88)',6)
c.strokeStyle='#38bdf8';c.lineWidth=1.2;c.strokeRect(bx,98,158,30)
text('SLIT X='+Math.round(scanX)+'px',bx+79,118,12,'#7dd3fc','Menlo',700)
// Bottom editorial legend
text('运动轨迹在时间轴上被拉展为连续形态带',480,498,14,'#94a3b8','PingFang SC',600)
```

### M16 · 磁性翻点屏

```json
{"parts":["brush","paper"],"events":["铝制机械翻点屏框与288枚暗面圆片就位","对角波浪扫过驱动双面圆片逐列三维翻转","高亮黄与朱红点阵清晰拼出前进箭头与GO标识"]}
```

```js
bg('#0c1210')
// Anodized mechanical flip-dot board chassis
c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=34;c.shadowOffsetY=14
box(66,74,828,392,'#16211d',18)
c.restore()
c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=2;c.beginPath();c.roundRect(66,74,828,392,18);c.stroke()
// Corner mounting screws
;[[84,92],[876,92],[84,448],[876,448]].forEach(([sx,sy])=>{
 dot(sx,sy,5,'#33413c');line(sx-3,sy,sx+3,sy,'#0c1210',1.5)
})
// Top bezel status header
c.textAlign='left'
c.fillStyle='#e2e8f0';c.font='800 15px "Menlo"';c.fillText('FLIP-DOT MATRIX · 24 × 10',106,106)
c.textAlign='right'
dot(782,101,4,'#facc15')
c.fillStyle='#94a3b8';c.font='600 12px "Menlo"';c.fillText('MECHANICAL MAGNETIC ARRAY',854,106)
c.textAlign='center'
// 24x10 pixel-art bitmap pattern: bold "GO" + crisp right chevron arrow ">>"
const map=[
 '000000000000000000000000',
 '001111000111100020002000',
 '011001101100110002000200',
 '011000001100110000200020',
 '011011101100110000020002',
 '011001101100110000200020',
 '011001101100110002000200',
 '001111000111100020002000',
 '000000000000000000000000',
 '000000000000000000000000',
]
// Render 240 physical flip-discs with staggered diagonal wave flip
for(let r=0;r<10;r++){
 for(let k=0;k<24;k++){
  const dx=114+k*31.8,dy=136+r*30.5
  const cell=map[r][k]
  // Recessed dark socket behind disc
  dot(dx,dy,12.5,'#0a100e')
  // Diagonal flip wave across columns & rows (fully flipped by t=3.8s, gentle shimmer after)
  const delay=.25+(k*.095+r*.06)
  const f=phase(delay,delay+.55)
  const cVal=cos(f*pi)
  const flipped=f>.5
  const faceCol=!flipped?'#2a3833':cell==='1'?'#facc15':cell==='2'?'#e5432b':'#26342f'
  local(dx,dy,0,()=>{
   c.scale(Math.max(.08,Math.abs(cVal)),1)
   dot(0,0,11.2,faceCol)
   // Specular glint on the flipping disc edge
   if(Math.abs(cVal)<.45)dot(0,0,11.2,'rgba(255,255,255,.35)')
   // Subtle inner dimple
   dot(0,0,2.2,flipped&&cell!=='0'?'rgba(255,255,255,.35)':'rgba(0,0,0,.22)')
  })
 }
}
// Bottom mechanical progress & label bar
const pct=Math.round(phase(.25,3.8)*100)
box(106,432,540,6,'#0a100e',3)
box(106,432,540*(pct/100),6,'#facc15',3)
c.textAlign='right';c.fillStyle='#facc15';c.font='700 12px "Menlo"';c.fillText('REFRESH '+pct+'%',854,439)
c.textAlign='center'
text('双面磁片按列翻转 · 实体机械点阵动效',480,504,15,'#94a3b8','PingFang SC',700)
```

### M17 · 焦散折射

```json
{"parts":["brush","paper"],"events":["浅碧水池与米白纸页搭建光学投影载体","双组正弦波纹折射交织出清透亮蓝焦散光网","高亮光斑随波流转映照光学参数排版"]}
```

```js
// Sunlit pool-teal refractive surface
bg(grad('#2c7a82','#164c56'))
// Soft submerged light pools beneath the card
shade(260,180,260,'#5eead4')
shade(700,360,280,'#38bdf8')
// Tilted sunlit archival paper card receiving the caustic light projection
page(480,270,644,368,-.042,'#f7f4eb')
local(480,270,-.042,()=>{
 // Subtle architectural margin & clean editorial typography printed on paper
 c.strokeStyle='rgba(22,76,86,.16)';c.lineWidth=1;c.strokeRect(-294,-156,588,312)
 c.textAlign='left'
 c.fillStyle='#0f4c5c';c.font='700 12px "Menlo"';c.fillText('OPTICAL STUDY 17  ·  REFRACTIVE CAUSTICS',-268,-122)
 c.fillStyle='#132a33';c.font='800 44px "PingFang SC"';c.fillText('水波焦散折射',-268,-54)
 c.fillStyle='#476570';c.font='500 16px "PingFang SC"';c.fillText('光线穿过起伏液面，在纸面汇聚出流动的明暗光网。',-268,-14)
 // Minimal technical index specs
 ;[['REFRACTIVE INDEX','n = 1.333',-268],['WAVELENGTH','λ = 520 nm',-64],['WAVE PHASE','ω = 1.8 rad/s',124]].forEach(([k,v,x])=>{
  line(x,56,x+148,56,'rgba(15,76,92,.22)',1.2)
  c.fillStyle='#64748b';c.font='600 10px "Menlo"';c.fillText(k,x,76)
  c.fillStyle='#0f4c5c';c.font='800 18px "Menlo"';c.fillText(v,x,102)
 })
 c.textAlign='center'
})
// Additive refractive caustic web cast across BOTH pool & paper
c.save()
c.globalCompositeOperation='screen'
// Family A: horizontal undulating caustic filaments
for(let i=0;i<24;i++){
 c.beginPath()
 for(let j=0;j<=64;j++){
  const x=j*16-32
  const w1=sin(x*.015+time*1.3+i*.42)*28
  const w2=cos(x*.029-time*.9+i*.27)*14
  const y=i*24+w1+w2-12
  j?c.lineTo(x,y):c.moveTo(x,y)
 }
 c.strokeStyle='rgba(125,235,240,.34)'
 c.lineWidth=1.8+1.4*sin(i*.7+time*1.5)
 c.stroke()
}
// Family B: diagonal intersecting refractive filaments forming crisp caustic cells
for(let i=0;i<20;i++){
 c.beginPath()
 for(let j=0;j<=48;j++){
  const y=j*12-16
  const x=i*56+sin(y*.022+time*1.1+i*.55)*44+cos(y*.035-time*1.4)*18-40
  j?c.lineTo(x,y):c.moveTo(x,y)
 }
 c.strokeStyle='rgba(186,248,255,.26)'
 c.lineWidth=1.5+1.2*cos(i+time*1.8)
 c.stroke()
}
// Shimmering focal hot-spots where caustic waves converge
for(let k=0;k<9;k++){
 const fx=180+k*78+sin(time*1.2+k)*34
 const fy=150+(k%3)*110+cos(time*1.4+k*1.7)*28
 shade(fx,fy,54+14*sin(time*2+k),'#99f6e4')
}
c.restore()
// Clean corner caption chip on top-right
box(736,34,174,30,'rgba(12,42,49,.68)',15)
text('焦散光纹 · 实时投影',823,54,12,'#ccfbf1','PingFang SC',700)
```

### M18 · 数学/科学讲解（3Blue1Brown 那种）

```json
{"parts":["brush","paper"],"events":["深蓝黑板坐标系与黄金抛物线精准绘出","黎曼矩形面积逐条升起展示积分逼近","珊瑚红切线与斜率三角形沿曲线平滑推导"]}
```

```js
// Iconic 3Blue1Brown-grade dark mathematical chalkboard
bg('#0c111b')
const ox=480,oy=418,scX=118,scY=92
// Precision coordinate grid
for(let gx=-3;gx<=3;gx++)line(ox+gx*scX,68,ox+gx*scX,468,'rgba(148,163,184,.11)',1)
for(let gy=0;gy<=3;gy++)line(96,oy-gy*scY,864,oy-gy*scY,'rgba(148,163,184,.11)',1)
// Main X / Y axes with crisp arrowheads
line(96,oy,868,oy,'#cbd5e1',2);path('M868 418L856 412V424Z','#cbd5e1')
line(ox,468,ox,62,'#cbd5e1',2);path('M480 62L474 74H486Z','#cbd5e1')
// Axis tick numbers
;[-3,-2,-1,1,2,3].forEach(n=>text(String(n),ox+n*scX,oy+22,12,'#64748b','Menlo',600))
;[1,2,3].forEach(n=>text(String(n),ox-18,oy-n*scY+4,12,'#64748b','Menlo',600))
text('x',878,oy+4,15,'#94a3b8','Georgia',700);text('y',ox+16,74,15,'#94a3b8','Georgia',700)
// Stage 1: Translucent Riemann integral rectangles on left half (x in [-2.2, 0])
const rP=phase(.9,2.4)
const fn=x=>.42*x*x
const dfn=x=>.84*x
const rects=10
for(let i=0;i<rects;i++){
 const x0=-2.2+i*.22,y0=fn(x0+.11)
 const f=clamp(rP*rects-i)
 const rx=ox+x0*scX,rw=.22*scX-2,rh=y0*scY*ease(f)
 box(rx,oy-rh,rw,rh,'rgba(56,189,248,.22)',2)
 if(rh>2){c.strokeStyle='rgba(56,189,248,.65)';c.lineWidth=1.2;c.strokeRect(rx,oy-rh,rw,rh)}
}
// Stage 2: Golden parabola f(x) = 0.42 x^2 drawing smoothly
const cP=phase(.15,1.85)
c.save();c.shadowColor='rgba(250,204,21,.4)';c.shadowBlur=12
c.beginPath()
for(let k=0;k<=120*cP;k++){
 const xv=-2.85+(k/120)*5.7,px=ox+xv*scX,py=oy-fn(xv)*scY
 k?c.lineTo(px,py):c.moveTo(px,py)
}
c.strokeStyle='#facc15';c.lineWidth=3.8;c.lineCap='round';c.stroke()
c.restore()
// Stage 3: Gliding coral-red tangent line + explicit Δx / Δy slope triangle
const tSlide=phase(1.8,4.7)
const tx=-1.45+tSlide*2.95 // lands cleanly at x ≈ +1.45 around t=4.6s!
const ty=fn(tx),slope=dfn(tx)
const px=ox+tx*scX,py=oy-ty*scY
// Tangent line segment
const dxSeg=.95,x1=ox+(tx-dxSeg)*scX,y1=oy-(ty-slope*dxSeg)*scY
const x2=ox+(tx+dxSeg)*scX,y2=oy-(ty+slope*dxSeg)*scY
c.save();c.globalAlpha=phase(1.6,2.2)
line(x1,y1,x2,y2,'#f97316',3)
// Explicit right triangle showing Δx = 1 and Δy = f'(x)
const rx2=ox+(tx+.7)*scX,ry2=oy-(ty+slope*.7)*scY
c.setLineDash([4,4])
line(px,py,rx2,py,'#34d399',2)
line(rx2,py,rx2,ry2,'#f97316',2)
c.setLineDash([])
text('Δx',(px+rx2)/2,py+16,13,'#34d399','Menlo',700)
text('Δy',rx2+22,(py+ry2)/2+4,13,'#fb923c','Menlo',700)
shade(px,py,24,'#f97316');dot(px,py,6.5,'#fff7ed');ring(px,py,10,'#f97316',2)
c.restore()
// Top-left crisp formula & derivation card
box(56,36,276,108,'rgba(15,23,42,.88)',12)
c.strokeStyle='rgba(250,204,21,.35)';c.lineWidth=1.2;c.beginPath();c.roundRect(56,36,276,108,12);c.stroke()
c.textAlign='left'
c.fillStyle='#94a3b8';c.font='700 11px "Menlo"';c.fillText('CALCULUS VISUALIZATION',74,60)
c.fillStyle='#facc15';c.font='700 24px "Georgia"';c.fillText('f(x) = 0.42 x²',74,94)
c.fillStyle='#fb923c';c.font='700 18px "Georgia"';c.fillText("f'(x) = 0.84 x  =  "+slope.toFixed(2),74,126)
// Top-right live coordinate readout badge
box(704,36,200,56,'rgba(15,23,42,.88)',10)
c.strokeStyle='rgba(56,189,248,.35)';c.lineWidth=1.2;c.beginPath();c.roundRect(704,36,200,56,10);c.stroke()
c.fillStyle='#7dd3fc';c.font='700 12px "Menlo"';c.fillText('x = '+tx.toFixed(2)+'   y = '+ty.toFixed(2),722,60)
c.fillStyle='#e2e8f0';c.font='700 12px "PingFang SC"';c.fillText('瞬时斜率与积分面积同步演示',722,80)
c.textAlign='center'
```

### M19 · 零基础科普

```json
{"parts":["brush","paper"],"events":["太阳平行光束照亮旋转地球直观建立昼夜机制","晨昏线分隔昼夜半球并标出23.5度地轴倾角","底部三步概念卡片由日常直觉自然过渡到专业词"]}
```

```js
// Kurzgesagt-grade layered vector science explainer: Why do we have Day & Night?
bg(grad('#0b1528','#132342'))
// Crisp subtle starfield
for(let i=0;i<44;i++)dot(rand(i)*960,rand(i+51)*430,1+rand(i+9)*1.4,'rgba(248,250,252,.45)')
// Top clean editorial science header
c.textAlign='left'
c.fillStyle='#f8fafc';c.font='800 26px "PingFang SC"';c.fillText('为什么会有昼夜交替？',58,60)
c.fillStyle='#7dd3fc';c.font='600 12px "Menlo"';c.fillText('POPULAR SCIENCE 101 · EVERYDAY INTUITION → MECHANISM',58,82)
c.textAlign='center'
// Left: Layered radiant Sun casting parallel light rays rightward
const sunX=156,sunY=254
shade(sunX,sunY,176,'#f59e0b')
dot(sunX,sunY,82,'rgba(251,191,36,.22)')
dot(sunX,sunY,64,'#fbbf24')
dot(sunX,sunY,50,'#fef08a')
// Parallel solar light beams moving rightward toward Earth
const beamP=phase(.2,1.4)
for(let i=-2;i<=2;i++){
 const by=sunY+i*42,bxEnd=248+(472-248)*beamP
 line(242,by,bxEnd,by,'rgba(253,224,71,.38)',2)
 // Animated photon pulse along beam
 const px=248+((time*110+i*46)%210)
 if(px<bxEnd)dot(px,by,3.5,'#fef08a')
}
text('太阳平行光',356,144,14,'#fde047','PingFang SC',700)
// Center-right: Rotating Earth with 23.5° axial tilt & sharp Day/Night terminator
const ex=614,ey=254,er=114
// Tilted rotational axis line (23.5 deg = 0.41 rad)
local(ex,ey,.41,()=>{
 c.save();c.setLineDash([5,5]);line(0,-er-38,0,er+38,'rgba(248,250,252,.45)',1.5);c.restore()
 text('N',0,-er-46,12,'#cbd5e1','Menlo',700)
})
// Earth atmosphere glow
ring(ex,ey,er+8,'rgba(56,189,248,.22)',6)
// Clipped rotating Earth continents
c.save()
c.beginPath();c.arc(ex,ey,er,0,pi*2);c.clip()
dot(ex,ey,er,'#1d6fa5')
// Stylized drifting emerald land masses simulating axial rotation
const spin=(time*36)%340
;[[0,-46,56,34],[118,12,68,42],[226,-28,52,32],[298,48,58,28]].forEach(([cx0,cy0,w,h])=>{
 const lx=ex-170+((cx0+spin)%340)
 box(lx,ey+cy0,w,h,'#2ea073',14)
})
// Sharp Night Hemisphere shadow on the right half (facing away from Sun)
box(ex,ey-er,er+6,er*2,'rgba(7,15,34,.72)')
// Glowing city lights appearing only on the night side!
for(let i=0;i<10;i++){
 const cx=ex+18+rand(i*7)*76,cy=ey-68+rand(i*11)*136
 if((cx-ex)**2+(cy-ey)**2<(er-14)**2)dot(cx,cy,2.2,'#fde047')
}
c.restore()
// Crisp Terminator line ("晨昏线") highlighted vertically down the center of Earth
c.save();c.globalAlpha=phase(1.6,2.6)
line(ex,ey-er-10,ex,ey+er+10,'#e5432b',2.6)
box(ex-34,ey-er-38,68,24,'#e5432b',12)
text('晨昏线',ex,ey-er-21,12,'#ffffff','PingFang SC',800)
c.restore()
// Day / Night hemisphere labels
c.save();c.globalAlpha=phase(1.0,2.0)
text('昼半球',ex-56,ey+6,18,'#fef9c3','PingFang SC',800)
text('DAY',ex-56,ey+24,11,'#fde047','Menlo',700)
text('夜半球',ex+56,ey+6,18,'#93c5fd','PingFang SC',800)
text('NIGHT',ex+56,ey+24,11,'#60a5fa','Menlo',700)
c.restore()
// Bottom 3-step pedagogical progression cards (Everyday -> Mechanism -> Science Term)
const cards=[
 {n:'STEP 1 · 直觉',t:'每天日出与日落',s:'同一位置交替见光',x:184,a:1.2},
 {n:'STEP 2 · 机制',t:'地球 24h 持续自转',s:'受光面不断轮换',x:480,a:2.1},
 {n:'STEP 3 · 术语',t:'晨昏线划分昼夜',s:'明暗交界的大圆',x:776,a:3.0},
]
cards.forEach((cd,i)=>{
 const f=phase(cd.a,cd.a+.7)
 c.save();c.globalAlpha=f
 box(cd.x-124,424+(1-f)*18,248,74,'rgba(15,23,42,.82)',12)
 c.strokeStyle=i===2?'#e5432b':'rgba(125,211,252,.28)';c.lineWidth=1.4
 c.beginPath();c.roundRect(cd.x-124,424+(1-f)*18,248,74,12);c.stroke()
 text(cd.n,cd.x,446+(1-f)*18,11,i===2?'#fb7185':'#7dd3fc','Menlo',700)
 text(cd.t,cd.x,469+(1-f)*18,16,'#f8fafc','PingFang SC',800)
 text(cd.s,cd.x,488+(1-f)*18,12,'#94a3b8','PingFang SC',500)
 c.restore()
})
```

### M20 · 时间线/历史

```json
{"parts":["brush","paper"],"events":["历史时间轴基线与刻度尺横向铺展","四个时代里程碑节点按年份错落弹出卡片","进度指针抵达最新阶段并高亮当前里程碑"]}
```

```js
bg('#f5f1e6')
// Subtle archival ruled paper grid
for(let x=64;x<=896;x+=64)line(x,96,x,474,'rgba(27,27,27,.05)',1)
// Top editorial documentary header
c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 28px "PingFang SC"';c.fillText('AI 协作演进时间轴',64,66)
c.fillStyle='#78716c';c.font='600 12px "Menlo"';c.fillText('HISTORICAL TIMELINE  ·  2022 — 2026 MILESTONES',64,88)
c.textAlign='center'
box(768,46,128,30,'#1b1b1b',15)
text('4 大关键阶段',832,66,12,'#fbfaf7','PingFang SC',700)
// Horizontal main timeline axis & fine tick ruler
const ay=292,xStart=92,xEnd=868
line(xStart,ay,xEnd,ay,'rgba(27,27,27,.18)',4)
for(let i=0;i<=36;i++){
 const tx=xStart+i*((xEnd-xStart)/36)
 line(tx,ay-4,tx,ay+4,'rgba(27,27,27,.22)',1)
}
// Animated vermilion progress track gliding across all 4 milestones
const prog=phase(.2,4.25)
const headX=xStart+(xEnd-xStart)*prog
line(xStart,ay,headX,ay,'#e5432b',4.5)
// 4 staggered alternating upper/lower milestone cards
const nodes=[
 {yr:'2022',t:'对话问答',d:'单轮提示词生成文本',x:176,up:true,a:.45},
 {yr:'2023',t:'插件互联',d:'接入联网与代码执行',x:380,up:false,a:1.35},
 {yr:'2024',t:'工具调用',d:'多步推理与文件读写',x:584,up:true,a:2.25},
 {yr:'2026',t:'自主协同',d:'全链路工程与画布制作',x:788,up:false,a:3.15,hi:true},
]
nodes.forEach(nd=>{
 const f=phase(nd.a,nd.a+.75)
 const dir=nd.up?-1:1
 const cy=ay+dir*118
 // Connecting vertical stem from axis to milestone card
 c.save();c.globalAlpha=f
 line(nd.x,ay+dir*12,nd.x,ay+dir*54,nd.hi?'#e5432b':'#1b1b1b',2)
 // Milestone card with soft elevation shadow
 c.save();c.shadowColor='rgba(27,27,27,.09)';c.shadowBlur=16;c.shadowOffsetY=6
 box(nd.x-90,cy-48+(1-f)*dir*16,180,96,nd.hi?'#1b1b1b':'#ffffff',12)
 c.restore()
 c.strokeStyle=nd.hi?'#e5432b':'rgba(27,27,27,.14)';c.lineWidth=nd.hi?2.2:1.2
 c.beginPath();c.roundRect(nd.x-90,cy-48+(1-f)*dir*16,180,96,12);c.stroke()
 // Accent top bar inside card
 box(nd.x-90,cy-48+(1-f)*dir*16,180,5,nd.hi?'#e5432b':'#1b1b1b',[12,12,0,0])
 // Year + title + concise description
 text(nd.yr,nd.x,cy-18+(1-f)*dir*16,20,nd.hi?'#facc15':'#e5432b','Georgia',700)
 text(nd.t,nd.x,cy+10+(1-f)*dir*16,18,nd.hi?'#fbfaf7':'#1b1b1b','PingFang SC',800)
 text(nd.d,nd.x,cy+32+(1-f)*dir*16,12,nd.hi?'#cbd5e1':'#64748b','PingFang SC',500)
 // Axis milestone dot & active ripple
 if(nd.hi&&f>.8)ring(nd.x,ay,16+4*sin(time*4),'rgba(229,67,43,.42)',2)
 dot(nd.x,ay,11*f,nd.hi?'#e5432b':'#1b1b1b')
 dot(nd.x,ay,4.5*f,'#fbfaf7')
 c.restore()
})
// Active traveling timeline playhead bead
shade(headX,ay,22,'#e5432b')
dot(headX,ay,7,'#e5432b')
dot(headX,ay,3,'#ffffff')
noise(800,'rgba(92,72,44,.05)')
```
