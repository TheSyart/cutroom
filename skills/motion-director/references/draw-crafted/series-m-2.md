# Cutroom 精制画廊动效 · M 动态与讲解下篇（M21–M40）

本分片存放 M 系列动态讲解与结构镜头后 20 款（`M21–M40`）精制画廊源码，严格保持原版 2D/3D 通道一致（仅 `M29` 为 WebGL 3D）。

### M21 · 原理拆解（它是怎么工作的）

```json
{"parts":["brush","paper","extras"],"events":["机加工齿轮传动组啮合运转","五步公告抓取流水线依次点亮","数据脉冲贯通全链路并触发准点提醒"]}
```

```js
bg('#f7f4ec')
for(let x=48;x<=912;x+=48)line(x,24,x,516,'rgba(27,27,27,.045)',1)
for(let y=48;y<=492;y+=48)line(24,y,936,y,'rgba(27,27,27,.045)',1)
// Top editorial header
c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 26px "PingFang SC"';c.fillText('自动化引擎 · 内部原理拆解',54,58)
c.fillStyle='#6b675f';c.font='600 12px "Menlo"';c.fillText('MECHANISM BREAKDOWN · 5-STAGE PIPELINE',54,78)
c.textAlign='center'
box(762,38,144,30,'#1b1b1b',6);text('CYCLE · 60s',834,58,12,'#fbfaf7','Menlo',700)
// Upper cutaway transmission chamber
box(54,98,852,216,'#ede8dc',14);frameBox(54,98,852,216,'rgba(27,27,27,.16)',1.5)
// Machined rail & axle ticks
line(84,206,876,206,'rgba(27,27,27,.12)',2)
box(74,114,132,24,'rgba(27,27,27,.08)',5);text('DRIVE ASSEMBLY',140,130,10,'#4b4842','Menlo',700)
// Interlocking 3-gear drive with center axles
const gIn=phase(0,.9)
local(238,206,0,()=>{
 c.scale(gIn,gIn)
 gear(0,0,78,18,'#2c3e55',time*.85)
 dot(0,0,22,'#f7f4ec');ring(0,0,22,'#1b1b1b',2.5);dot(0,0,7,'#e5432b')
})
local(378,206,0,()=>{
 c.scale(gIn,gIn)
 gear(0,0,58,13,'#e5432b',-time*1.18+.24)
 dot(0,0,16,'#f7f4ec');ring(0,0,16,'#1b1b1b',2);dot(0,0,5,'#1b1b1b')
})
local(482,166,0,()=>{
 c.scale(gIn,gIn)
 gear(0,0,42,10,'#1b1b1b',time*1.53+.1)
 dot(0,0,12,'#f7f4ec');dot(0,0,4,'#e5432b')
})
// Right telemetry readout panel inside cutaway
box(568,120,312,172,'#1b1b1b',10)
c.textAlign='left'
c.fillStyle='#a8a29e';c.font='600 11px "Menlo"';c.fillText('LIVE TELEMETRY / SIGNAL BUS',588,144)
const metrics=[
 {k:'CRON',v:'09:00:00',p:phase(.3,1.2),col:'#f59e0b'},
 {k:'FETCH',v:'128 PAGES',p:phase(1.0,1.9),col:'#38bdf8'},
 {k:'FILTER',v:'3 MATCHED',p:phase(1.8,2.7),col:'#e5432b'},
 {k:'ALERT',v:'PUSHED OK',p:phase(2.8,3.8),col:'#34d399'},
]
metrics.forEach((m,i)=>{
 const y=170+i*29
 c.fillStyle='#d6d3d1';c.font='700 11px "Menlo"';c.fillText(m.k,588,y)
 box(648,y-10,136,12,'rgba(255,255,255,.1)',4)
 box(648,y-10,Math.max(2,136*m.p),12,m.col,4)
 c.fillStyle=m.p>.8?'#fbfaf7':'#78716c';c.fillText(m.v,794,y)
})
c.textAlign='center'
// Transmission bus line connecting gear drive to 5 stages
const busP=phase(.5,4.2)
line(136,368,824,368,'rgba(27,27,27,.16)',3)
line(136,368,136+688*busP,368,'#e5432b',3.5)
// Five crisp workflow stage cards
const stages=[
 {n:'01',t:'定时触发',s:'CRON 09:00'},
 {n:'02',t:'抓取公告',s:'HTTP PARSE'},
 {n:'03',t:'规则筛选',s:'KEYWORD'},
 {n:'04',t:'要点总结',s:'LLM BRIEF'},
 {n:'05',t:'准点提醒',s:'PUSH SENT'},
]
stages.forEach((st,i)=>{
 const x=54+i*174,w=156,y=344,f=phase(.4+i*.72,1.25+i*.72),act=f>.85
 const lift=(1-f)*18
 c.save();c.globalAlpha=.25+.75*f
 box(x,y+lift,w,144,act?'#1b1b1b':'#fbfaf7',10)
 c.strokeStyle=act?'#e5432b':'rgba(27,27,27,.18)';c.lineWidth=act?2:1.2
 c.beginPath();c.roundRect(x,y+lift,w,144,10);c.stroke()
 // Step index pill
 box(x+14,y+lift+14,34,20,act?'#e5432b':'#e6e1d5',5)
 text(st.n,x+31,y+lift+28,11,act?'#fbfaf7':'#1b1b1b','Menlo',800)
 // Status node
 dot(x+w-20,y+lift+24,4.5,act?'#34d399':'#a8a29e')
 c.textAlign='left'
 c.fillStyle=act?'#fbfaf7':'#1b1b1b';c.font='800 20px "PingFang SC"';c.fillText(st.t,x+14,y+lift+78)
 c.fillStyle=act?'#a8a29e':'#6b675f';c.font='600 11px "Menlo"';c.fillText(st.s,x+14,y+lift+102)
 // Micro progress bar
 box(x+14,y+lift+120,w-28,5,act?'rgba(255,255,255,.15)':'rgba(27,27,27,.1)',3)
 box(x+14,y+lift+120,(w-28)*f,5,act?'#e5432b':'#1b1b1b',3)
 c.restore()
})
c.textAlign='center'
// Live signal pulse racing across bus
const pulseX=136+688*((time*.45)%1)
if(busP>.15){shade(pulseX,368,20,'#e5432b');dot(pulseX,368,5,'#fbfaf7')}
```

### M22 · 配方式步骤

```json
{"parts":["brush","paper"],"events":["配方清单与空量杯依次就位","四份原料按剂量分步倾倒入杯分层","成品徽章落印完成组装"]}
```

```js
bg('#f5efe3')
noise(700,'#8c735518')
// Subtle recipe card hairline border
frameBox(28,24,904,492,'rgba(27,27,27,.14)',1.5)
c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 28px "PingFang SC"';c.fillText('四步配方 · 做出一个小工具',56,66)
c.fillStyle='#7c6f5b';c.font='600 12px "Menlo"';c.fillText('RECIPE BUILDER · LAYER BY LAYER ASSEMBLY',56,88)
c.textAlign='center'
// Four ingredient rows on left
const items=[
 {n:'01',name:'定时触发器',dose:'15 行脚本',col:'#2c3e55',h:64},
 {n:'02',name:'网页抓取层',dose:'1 个节点',col:'#d97736',h:62},
 {n:'03',name:'关键词滤网',dose:'3 条规则',col:'#e5432b',h:58},
 {n:'04',name:'推送摘要顶',dose:'1 个接口',col:'#e8b948',h:50},
]
const gx=576,gy=132,gw=260,gh=316,cupBottom=gy+gh-14
let accH=0
items.forEach((it,i)=>{
 const st=.35+i*.82,en=st+.95,f=phase(st,en),pour=clamp((time-st)/.85)
 const y=126+i*84
 // Left ingredient card
 box(56,y,358,68,f>.1?'#fbfaf7':'#efe8da',10)
 c.strokeStyle=f>.7?it.col:'rgba(27,27,27,.14)';c.lineWidth=f>.7?2:1.2
 c.beginPath();c.roundRect(56,y,358,68,10);c.stroke()
 box(70,y+16,36,36,it.col,8);text(it.n,88,y+40,14,'#fbfaf7','Menlo',800)
 c.textAlign='left'
 c.fillStyle='#1b1b1b';c.font='800 20px "PingFang SC"';c.fillText(it.name,122,y+34)
 c.fillStyle='#6b6256';c.font='600 13px "PingFang SC"';c.fillText('分量 · '+it.dose,122,y+54)
 c.textAlign='right'
 c.fillStyle=f>.85?it.col:'#9c9284';c.font='700 12px "Menlo"';c.fillText(f>.85?'ADDED':'WAIT',396,y+38)
 c.textAlign='center'
 // Pouring arc stream while active
 if(pour>0&&pour<1){
  const sx=418,sy=y+34,ex=gx+gw/2,ey=cupBottom-accH-it.h*f*.5
  c.save();c.strokeStyle=it.col;c.lineWidth=4;c.setLineDash([7,6])
  c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo((sx+ex)/2,Math.min(sy,ey)-38,ex,ey);c.stroke()
  c.restore()
  for(let k=0;k<6;k++){
   const t0=(pour+k*.13)%1
   const px=(1-t0)*(1-t0)*sx+2*(1-t0)*t0*((sx+ex)/2)+t0*t0*ex
   const py=(1-t0)*(1-t0)*sy+2*(1-t0)*t0*(Math.min(sy,ey)-38)+t0*t0*ey
   dot(px,py,4.5,it.col)
  }
 }
 // Stratified liquid layer inside beaker
 const lh=it.h*f
 if(lh>1){
  c.save()
  c.beginPath();c.roundRect(gx+12,gy+12,gw-24,gh-24,[8,8,26,26]);c.clip()
  const ly=cupBottom-accH-lh
  box(gx+10,ly,gw-20,lh+2,it.col,0)
  // Subtle meniscus highlight
  box(gx+10,ly,gw-20,4,'rgba(255,255,255,.28)',0)
  // Tiny rising bubbles
  for(let b=0;b<4;b++){
   const bx=gx+42+b*52+sin(time*2+i+b)*6,by=ly+12+((b*19+time*18)%Math.max(12,lh-8))
   if(by<cupBottom-accH)dot(bx,by,2.5,'rgba(255,255,255,.35)')
  }
  c.restore()
  // Right-side layer tag leader
  if(f>.7){
   const ty=ly+lh/2
   line(gx+gw+4,ty,gx+gw+24,ty,'rgba(27,27,27,.35)',1.2)
   dot(gx+gw+4,ty,3,it.col)
   c.textAlign='left';c.fillStyle='#1b1b1b';c.font='700 11px "Menlo"';c.fillText(it.n,gx+gw+30,ty+4);c.textAlign='center'
  }
 }
 accH+=lh
})
// Glass beaker body, specular reflection & graduated ticks
c.strokeStyle='#1b1b1b';c.lineWidth=3.5
c.beginPath();c.roundRect(gx,gy,gw,gh,[10,10,32,32]);c.stroke()
box(gx-12,gy-6,gw+24,12,'#1b1b1b',6)
box(gx+26,gy+26,12,gh-66,'rgba(255,255,255,.34)',6)
for(let k=1;k<=4;k++){
 const ty=cupBottom-k*58
 line(gx+14,ty,gx+30,ty,'rgba(27,27,27,.45)',1.6)
}
// Completion stamp seal
const done=phase(3.8,4.6)
if(done>0){
 local(706,482,-.04,()=>{
  c.globalAlpha=done
  const sc=1.18-.18*done;c.scale(sc,sc)
  box(-116,-20,232,40,'#e5432b',8)
  text('成品就绪 · 4 步组装完成',0,6,15,'#fbfaf7','PingFang SC',800)
 })
 c.globalAlpha=1
}
```

### M23 · 五幕讲解（万能讲解模板）

```json
{"parts":["brush","paper"],"events":["五幕叙事画框依次升起定格","五组极简概念图形与叙事弧线贯通","终幕结论高亮并锁定全篇节奏"]}
```

```js
bg(grad('#12182b','#0a0e1a'))
for(let x=48;x<=912;x+=96)line(x,32,x,508,'rgba(255,255,255,.04)',1)
// Top masthead
c.textAlign='left'
c.fillStyle='#fbfaf7';c.font='800 28px "PingFang SC"';c.fillText('五幕讲解骨架 · 讲透一件事',52,64)
c.fillStyle='#8c98b8';c.font='600 12px "Menlo"';c.fillText('FIVE-ACT STORYBOARD · UNIVERSAL EXPLAINER ARC',52,86)
c.textAlign='center'
box(764,42,144,30,'rgba(229,67,43,.18)',6)
c.strokeStyle='#e5432b';c.lineWidth=1.2;c.beginPath();c.roundRect(764,42,144,30,6);c.stroke()
text('ACT 01 → 05',836,61,12,'#ff7a63','Menlo',800)
// Story tension arc threading behind cards
const arcP=phase(.2,4.1)
c.save()
c.beginPath()
for(let k=0;k<=80*arcP;k++){
 const t0=k/80,ax=126+t0*708,ay=294-sin(t0*pi)*78-t0*34
 k?c.lineTo(ax,ay):c.moveTo(ax,ay)
}
c.strokeStyle='#e5432b';c.lineWidth=2.6;c.stroke()
c.restore()
// Five act panels
const acts=[
 {n:'01',t:'疑问',en:'HOOK',sub:'抛出现象冲突',col:'#60a5fa'},
 {n:'02',t:'观察',en:'OBSERVE',sub:'拆开真实细节',col:'#a78bfa'},
 {n:'03',t:'假设',en:'HYPOTHESIS',sub:'给出核心思路',col:'#fbbf24'},
 {n:'04',t:'验证',en:'PROOF',sub:'跑通对比证据',col:'#34d399'},
 {n:'05',t:'结论',en:'TAKEAWAY',sub:'收束金句落地',col:'#e5432b'},
]
acts.forEach((a,i)=>{
 const f=phase(.25+i*.72,1.15+i*.72)
 const x=52+i*176,w=156,y=124+(1-f)*34,h=324
 const hi=i===4&&f>.8
 c.save();c.globalAlpha=clamp(f*1.2)
 if(hi){c.shadowColor='rgba(229,67,43,.45)';c.shadowBlur=28}
 box(x,y,w,h,hi?'#22161c':'#171f36',14)
 c.shadowBlur=0
 c.strokeStyle=hi?'#e5432b':'rgba(255,255,255,.12)';c.lineWidth=hi?2.2:1.2
 c.beginPath();c.roundRect(x,y,w,h,14);c.stroke()
 // Top color accent bar
 box(x+14,y+14,w-28,4,a.col,2)
 // Act number & English tag
 c.textAlign='left'
 c.fillStyle=a.col;c.font='800 13px "Menlo"';c.fillText('ACT '+a.n,x+16,y+40)
 c.fillStyle='#6e7a99';c.font='600 10px "Menlo"';c.fillText(a.en,x+16,y+56)
 // Mini visual emblem viewport
 const cx=x+w/2,cy=y+144
 box(x+16,y+74,w-32,140,'rgba(8,12,24,.65)',10)
 if(i===0){
  ring(cx,cy,32,a.col,3,0,pi*1.55);dot(cx,cy+22,4.5,a.col)
  text('?',cx,cy+10,36,a.col,'Helvetica Neue',800)
 }else if(i===1){
  ring(cx-6,cy-6,26,a.col,3);line(cx+13,cy+13,cx+32,cy+32,a.col,4)
  dot(cx-6,cy-6,8,'rgba(167,139,250,.35)')
 }else if(i===2){
  line(cx-26,cy+18,cx,cy-18,a.col,2.5);line(cx+26,cy+18,cx,cy-18,a.col,2.5)
  dot(cx,cy-18,8,a.col);dot(cx-26,cy+18,6,'#fbfaf7');dot(cx+26,cy+18,6,'#fbfaf7')
 }else if(i===3){
  c.beginPath();c.moveTo(cx-34,cy+18);c.lineTo(cx-10,cy+4);c.lineTo(cx+8,cy+14);c.lineTo(cx+34,cy-22)
  c.strokeStyle=a.col;c.lineWidth=3.5;c.stroke()
  dot(cx+34,cy-22,6,'#fbfaf7')
 }else{
  shade(cx,cy,44,'#e5432b')
  local(cx,cy,time*.5,()=>{
   for(let k=0;k<4;k++)local(0,0,k*pi/2,()=>path('M0 -34L8 -8L0 0L-8 -8Z','#fbfaf7'))
  })
  dot(cx,cy,7,'#fbbf24')
 }
 // Chinese act title & descriptor
 c.textAlign='center'
 text(a.t,cx,y+256,26,'#fbfaf7','PingFang SC',800)
 text(a.sub,cx,y+284,12,'#9aa6c4','PingFang SC',500)
 // Bottom status dot
 dot(cx,y+306,4,f>.85?a.col:'rgba(255,255,255,.2)')
 c.restore()
})
// Bottom timeline progress bar
box(52,478,856,6,'rgba(255,255,255,.1)',3)
box(52,478,856*arcP,6,'#e5432b',3)
text('结构闭环 · 5 / 5 幕完整推进',480,510,12,'#8c98b8','PingFang SC',600)
```

### M24 · 四段式发布片

```json
{"parts":["brush","paper"],"events":["四段发布导航条依次推进痛点与解法","核心效率优势卡片展开定帧","几何品牌标识收束定格完成发布收尾"]}
```

```js
bg('#0b0e16')
shade(480,250,360,'#241c38')
const step=Math.min(3,Math.floor(time/1.25))
// Top 4-chapter keynote progress bar
const chapters=['01 大环境','02 核心痛点','03 解决方案','04 品牌收尾']
chapters.forEach((ch,i)=>{
 const x=72+i*208,w=192,done=time>i*1.25,act=step===i
 box(x,42,w,4,done?'#e5432b':'rgba(255,255,255,.14)',2)
 c.textAlign='left'
 c.fillStyle=act?'#fbfaf7':done?'#9ca3af':'#4b5563'
 c.font=(act?'800':'600')+' 13px "PingFang SC"'
 c.fillText(ch,x,68)
})
c.textAlign='center'
if(time<3.75){
 // Chapters 1-3 dynamic keynote stage
 const loc=clamp((time-step*1.25)/.55),eLoc=ease(loc)
 const cards=[
  {tag:'CONTEXT · 01',title:'素材分散在十几个目录',sub:'工具割裂 · 反复搬运耗掉一半时间',col:'#38bdf8'},
  {tag:'PAIN POINT · 02',title:'重复操作拖慢整条产线',sub:'人工筛选 · 对齐 · 导出全是机械劳动',col:'#e5432b'},
  {tag:'SOLUTION · 03',title:'一句话直达自动流水线',sub:'统一画布 · 实时审片 · 提速 2.4 倍',col:'#34d399'},
 ]
 const cur=cards[step]
 box(96,112,768,348,'#131826',18)
 c.strokeStyle=cur.col+'66';c.lineWidth=1.8
 c.beginPath();c.roundRect(96,112,768,348,18);c.stroke()
 // Left visual metaphor area
 box(126,144,280,284,'#0b0e16',12)
 if(step===0){
  for(let i=0;i<9;i++){
   const px=176+(i%3)*90+sin(time*2+i)*12,py=196+Math.floor(i/3)*84+cos(time*2+i)*10
   box(px-24,py-18,48,36,'#1e293b',6);box(px-18,py-10,24,6,'#38bdf8',3)
  }
 }else if(step===1){
  ring(266,286,74,'rgba(229,67,43,.25)',10)
  ring(266,286,74,'#e5432b',10,-pi/2,-pi/2+pi*1.6*eLoc)
  text('72%',266,296,42,'#e5432b','Menlo',800)
  text('人工耗损',266,326,13,'#9ca3af','PingFang SC',600)
 }else{
  for(let i=0;i<4;i++){
   const by=184+i*56,bw=44+i*48*eLoc
   box(156,by,220,28,'#162235',6)
   box(156,by,bw,28,'#34d399',6)
  }
 }
 // Right keynote copy
 c.textAlign='left'
 box(442,166,138,28,cur.col+'26',6)
 c.fillStyle=cur.col;c.font='800 12px "Menlo"';c.fillText(cur.tag,456,184)
 c.fillStyle='#fbfaf7';c.font='800 34px "PingFang SC"';c.fillText(cur.title,442,256+18*(1-eLoc))
 c.fillStyle='#94a3b8';c.font='500 17px "PingFang SC"';c.fillText(cur.sub,442,302+14*(1-eLoc))
 box(442,344,370,4,'rgba(255,255,255,.1)',2)
 box(442,344,370*eLoc,4,cur.col,2)
 c.textAlign='center'
}else{
 // Chapter 4 (t = 3.75..6.0, iconic hero lockup at t = 4.6s)
 const fin=phase(3.75,4.55)
 shade(480,244,210,'#e5432b')
 ring(480,244,116+16*(1-fin),'rgba(251,250,247,.18)',1.5)
 ring(480,244,152,'rgba(229,67,43,.24)',1.2,time*.4,time*.4+pi*1.4)
 // Four converging brand pillars locking into geometric C mark
 local(480,244,0,()=>{
  const sc=.75+.25*fin;c.scale(sc,sc)
  ring(0,0,76,'#fbfaf7',18,.45,pi*2-.45)
  box(38,-10,44,20,'#e5432b',6)
  dot(0,0,18,'#e5432b')
 })
 c.globalAlpha=fin
 text('CUTROOM',480,398,54,'#fbfaf7','Helvetica Neue',900)
 text('四段发布 · 从复杂痛点到一键交付',480,440,17,'#cbd5e1','PingFang SC',600)
 // Four summary pills below
 ;['背景','痛点','解法','2.4× 提速'].forEach((lbl,i)=>{
  const px=248+i*122
  box(px,464,104,28,i===3?'#e5432b':'rgba(255,255,255,.08)',14)
  text(lbl,px+52,483,12,'#fbfaf7','PingFang SC',700)
 })
 c.globalAlpha=1
}
```

### M25 · 歌词卡点

```json
{"parts":["brush","paper"],"events":["重拍切色触发首句双字跳入","声波节拍环随鼓点脉动推进","终句天亮定格高对比暖白舞台"]}
```

```js
const phrases=[
 {w:'风起',bg:'#131326',ink:'#fbfaf7',acc:'#e5432b',sub:'BEAT 01 · INTRO'},
 {w:'云开',bg:'#e5432b',ink:'#fbfaf7',acc:'#1b1b1b',sub:'BEAT 02 · LIFT'},
 {w:'天亮',bg:'#fbfaf7',ink:'#1b1b1b',acc:'#e5432b',sub:'BEAT 03 · DROP'},
]
const pIdx=Math.min(2,Math.floor(time/2))
const cur=phrases[pIdx],pTime=time-pIdx*2
const beat=(time*2)%1,kick=Math.pow(1-beat,3)
bg(cur.bg)
// Subtle editorial framing lines
line(52,52,908,52,cur.ink+'22',1.2)
line(52,468,908,468,cur.ink+'22',1.2)
c.textAlign='left';c.fillStyle=cur.ink+'99';c.font='700 12px "Menlo"';c.fillText('LYRIC SYNC · 120 BPM',52,40)
c.textAlign='right';c.fillText(cur.sub,908,40)
c.textAlign='center'
// Radial kinetic equalizer bars reacting to beat transient
const bars=36
for(let i=0;i<bars;i++){
 const a=i*pi*2/bars+time*.18
 const amp=14+44*kick*(.45+.55*Math.abs(sin(i*1.7+pIdx*2)))
 local(480+cos(a)*176,258+sin(a)*176,a,()=>{
  box(0,-2.5,amp,5,i%3===0?cur.acc:cur.ink+'55',2.5)
 })
}
ring(480,258,154+kick*12,cur.acc+'55',1.8)
// Ghost previous/next phrase markers for rhythmic continuity
phrases.forEach((ph,i)=>{
 const px=340+i*140,act=i===pIdx
 box(px-44,72,88,26,act?cur.acc:cur.ink+'14',13)
 text(ph.w,px,90,13,act?'#fbfaf7':cur.ink+'88','PingFang SC',800)
})
// Two giant kinetic characters popping in on consecutive beats
for(let i=0;i<2;i++){
 const cT=clamp((pTime-i*.62)*3.2),eT=ease(cT)
 const pop=1+.18*sin(eT*pi)
 local(388+i*184,306+46*(1-eT),0,()=>{
  c.globalAlpha=eT
  c.scale(pop,pop)
  // Soft offset depth shadow
  text(cur.w[i],6,6,144,cur.acc+'33','PingFang SC',900)
  text(cur.w[i],0,0,144,i===1&&pIdx===2?cur.acc:cur.ink,'PingFang SC',900)
 })
}
c.globalAlpha=1
// Bottom waveform & beat-marker timeline
for(let i=0;i<44;i++){
 const bx=84+i*18.4,bh=8+26*Math.abs(sin(i*.55+time*5))*(.4+.6*kick)
 box(bx,496-bh/2,6,bh,i%4===0?cur.acc:cur.ink+'44',3)
}
// Moving playhead cursor
const headX=84+792*u
line(headX,476,headX,516,cur.acc,2.5);dot(headX,476,4,cur.acc)
```

### M26 · 节拍切片

```json
{"parts":["brush","paper"],"events":["十六道纵切画幅随鼓点错位弹开","声学瞬态触发切片波浪复位对齐","节拍波形底栏锁定峰值脉冲"]}
```

```js
bg('#0f121d')
// Subtle studio monitor grid
for(let x=60;x<=900;x+=60)line(x,24,x,516,'rgba(255,255,255,.04)',1)
// Top HUD header
c.textAlign='left'
c.fillStyle='#fbfaf7';c.font='800 22px "PingFang SC"';c.fillText('节拍切片 · TRANSIENT SLICER',64,54)
c.fillStyle='#64748b';c.font='600 12px "Menlo"';c.fillText('16 VERTICAL BANDS · AUDIO-TRIGGERED RESET',64,74)
c.textAlign='center'
// Beat phase every 0.75s
const beatIdx=Math.floor(time/.75),bLocal=(time%.75)/.75
const snap=ease(clamp(bLocal*1.35))
const active=1-snap
box(762,36,134,28,'#e5432b',6);text('BEAT #0'+(beatIdx+1),829,55,12,'#fbfaf7','Menlo',800)
// 16 vertical sliced strips rendering a unified graphic poster that splits & resets
const strips=16,sx0=80,sw=50,sy0=102,sh=296
for(let i=0;i<strips;i++){
 const delay=clamp((bLocal-i*.018)*1.55)
 const offset=(1-ease(delay))*108*sin(i*.78+beatIdx*1.9)
 const x=sx0+i*sw
 c.save()
 c.beginPath();c.roundRect(x+2,sy0+offset,sw-4,sh,5);c.clip()
 // Unified poster artwork inside each strip
 box(sx0,sy0+offset,strips*sw,sh,'#181e30',0)
 // Bold diagonal geometric ribbons
 path('M80 '+(280+offset)+'L880 '+(118+offset)+'V'+(230+offset)+'L80 '+(392+offset)+'Z','#e5432b')
 path('M80 '+(334+offset)+'L880 '+(226+offset)+'V'+(274+offset)+'L80 '+(382+offset)+'Z','#fbfaf7')
 // Center emblem circle
 dot(480,250+offset,88,'#101522')
 ring(480,250+offset,74,'#f5c249',5)
 text('SYNC',480,268+offset,56,'#fbfaf7','Helvetica Neue',900)
 // Subtle strip edge highlight
 c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=1;c.strokeRect(x+2,sy0+offset,sw-4,sh)
 c.restore()
 // Top/bottom alignment ticks showing slice displacement
 dot(x+sw/2,sy0+offset-8,2.5,Math.abs(offset)>8?'#e5432b':'#34d399')
}
// Bottom transient oscilloscope & trigger bar
box(80,432,800,72,'#141928',10);frameBox(80,432,800,72,'rgba(255,255,255,.1)',1.2)
line(96,468,864,468,'rgba(255,255,255,.12)',1)
for(let k=0;k<64;k++){
 const wx=100+k*11.8
 const peak=k%8===0?26*(.4+.6*active):6+10*Math.abs(sin(k*.9+time*8))
 box(wx,468-peak,5,peak*2,k%8===0?'#e5432b':'#60a5fa88',2.5)
}
const playX=100+744*u
line(playX,438,playX,498,'#fbfaf7',2)
```

### M27 · 无对白短片，声音讲一半

```json
{"parts":["brush","paper"],"events":["暗室木门响起敲门声波涟漪","门扉缓缓推开倾泻金色斜光","逆光花枝剪影与环境声波静谧定格"]}
```

```js
bg(grad('#231c30','#161120'))
// Subtle wall paneling in dim twilight room
for(let i=0;i<5;i++)box(38+i*186,34,148,404,'rgba(255,255,255,.022)',6)
box(0,438,960,102,'#120e1a')
// Door opening progress (knocks 0.3..2.5s, smooth open 2.7..4.9s)
const open=phase(2.7,4.9)
const dx=316,dy=54,dw=328,dh=384
// Warm light spill cast onto the dark room floor as door opens
if(open>.01){
 c.save()
 const lg=c.createLinearGradient(480,438,480,540)
 lg.addColorStop(0,'rgba(255,222,145,'+(0.62*open)+')')
 lg.addColorStop(1,'rgba(255,222,145,0)')
 c.fillStyle=lg
 c.beginPath()
 c.moveTo(dx+dw*(1-open),438);c.lineTo(dx+dw,438)
 c.lineTo(dx+dw+180*open,540);c.lineTo(dx+dw*(1-open)-220*open,540)
 c.closePath();c.fill()
 c.restore()
}
// Outer door casing
box(dx-20,dy-18,dw+40,dh+18,'#3a2730',6)
// Bright sunlit exterior revealed inside doorway
c.save()
c.beginPath();c.rect(dx,dy,dw,dh);c.clip()
box(dx,dy,dw,dh,grad('#fff0bc','#f4b179',440))
shade(480,190,190,'#fff8dc')
// Silhouette of warm sunlit balcony branch & blossoms outside
path('M310 340Q410 290 488 228Q538 190 618 164','#5c3834',7)
path('M444 260Q460 202 436 154','#5c3834',4)
path('M512 212Q562 222 598 256','#5c3834',4)
if(open>.05){
 flower(436,154,28*open,7,'#e5432b','#ffe28a',time*.2)
 flower(496,216,22*open,7,'#f99caa','#ffe28a',-time*.18)
 flower(578,176,32*open,7,'#fbfaf7','#f4b179',time*.15)
 flower(592,254,20*open,7,'#f6c23e','#fbfaf7',time*.22)
}
// Floating sunlit dust motes
for(let i=0;i<18;i++){
 const mx=dx+30+rand(i+5)*268+sin(time+i)*12,my=dy+40+rand(i+22)*310-time*8
 dot(mx,my,1.8+rand(i)*2,'rgba(255,250,230,'+(.55*open)+')')
}
c.restore()
// Hinged warm-oak door panel swinging inward with perspective foreshortening
const panelW=Math.max(12,dw*(1-open*.86))
box(dx,dy,panelW,dh,'#7c4a38',2)
if(panelW>48){
 frameBox(dx+18,dy+26,panelW-36,dh*.4,'rgba(44,24,20,.35)',2)
 frameBox(dx+18,dy+dh*.52,panelW-36,dh*.38,'rgba(44,24,20,.35)',2)
}
// Brass doorknob
dot(dx+panelW-22*Math.max(.3,1-open*.7),dy+dh*.54,10,'#f2c14e')
// Visualized acoustic knock ripples (t = 0.4, 0.95, 1.55, 2.05s)
for(const kt of [.4,.95,1.55,2.05]){
 const dt=time-kt
 if(dt>0&&dt<.85){
  c.globalAlpha=1-dt/.85
  ring(518,232,14+dt*165,'#fff0bc',3.2)
  ring(518,232,6+dt*105,'#e5432b',1.8)
 }
}
c.globalAlpha=1
// Subtle bottom soundscape waveform bar (pure visual storytelling)
for(let i=0;i<36;i++){
 const wx=268+i*12
 const knockBoost=(time<2.5&&((time%.55)<.18))?1.6:1
 const h=(4+12*Math.abs(sin(i*.45+time*3.2))*knockBoost)*(1-.3*open)+6*open*Math.abs(sin(i*.25+time*1.4))
 box(wx,492-h/2,4,h,open>.5?'#ffe399aa':'rgba(255,240,188,.35)',2)
}
```

### M28 · 对称暖色的电影感空镜

```json
{"parts":["brush","paper"],"events":["对称粉暖车厢舞台与窗外四季缓缓流动","中央咖啡杯升起柔光热气","斜射暖阳与精致对称构图定格"]}
```

```js
// Pastel Wes Anderson symmetrical train cabin wall
bg('#f1cbb8')
// Symmetrical wainscot paneling & decorative moldings
box(0,330,960,210,'#b85d4b')
box(0,322,960,12,'#8f3f32')
box(0,32,960,18,'#d7947d')
for(const sx of [68,818]){
 box(sx,76,74,214,'#e4b29c',8);frameBox(sx+8,84,58,198,'rgba(143,63,50,.28)',1.5)
}
// Twin symmetrical vintage brass sconces
for(const lx of [105,855]){
 line(lx,126,lx,174,'#8f3f32',4)
 path('M'+(lx-26)+' 174L'+(lx-16)+' 134H'+(lx+16)+'L'+(lx+26)+' 174Z','#fff1cf')
 shade(lx,166,46,'#ffe299')
}
// Centered panoramic arched train window
const wx=210,wy=68,ww=540,wh=232
box(wx-14,wy-14,ww+28,wh+28,'#8f3f32',24)
box(wx-6,wy-6,ww+12,wh+12,'#d99d66',18)
c.save()
c.beginPath();c.roundRect(wx,wy,ww,wh,14);c.clip()
// Four-season sky & passing hills outside window
const skyTop=time<2?'#f7b7a3':time<4?'#9fd0d6':'#e6967a'
const skyBot=time<2?'#fce4c4':time<4?'#eef0d4':'#f9d399'
box(wx,wy,ww,wh,grad(skyTop,skyBot,300))
// Soft drifting pastel sun & clouds
dot(480+sin(u*pi)*80,128,34,'#fff4d2')
for(let i=0;i<4;i++){
 const cx=wx+((i*170+time*24)%620)-40
 box(cx,104+(i%2)*24,78,18,'rgba(255,250,240,.65)',9)
}
// Parallax rolling hills in seasonal palette
const hCol1=time<2?'#c97b84':time<4?'#6f9e86':'#c27251'
const hCol2=time<2?'#8c5869':time<4?'#476e5c':'#864538'
hills(242,26,u*2.4,hCol1)
hills(274,18,u*4.5+1.2,hCol2)
// Passing telegraph poles outside
for(let i=0;i<3;i++){
 const px=wx+540-((time*140+i*220)%600)
 box(px,140,4,170,'rgba(72,38,34,.35)')
}
c.restore()
// Symmetrical side curtains framing window
for(const m of [-1,1]){
 const cx=480+m*270
 path('M'+cx+' 66H'+(cx-m*56)+'Q'+(cx-m*34)+' 184 '+(cx-m*70)+' 302H'+cx+'Z','#9d4438')
}
// Foreground centered linen café table
box(160,382,640,158,'#fbf5eb',[16,16,0,0])
box(160,382,640,14,'#e3d2bd',[16,16,0,0])
// Symmetrical table props: brass pocket watch (left) & folded postcard (right)
dot(286,442,32,'#d99d66');dot(286,442,24,'#fbfaf7')
line(286,442,286+cos(time*.8)*15,442+sin(time*.8)*15,'#1b1b1b',2.5)
box(636,418,76,48,'#f3d5c0',4);frameBox(642,424,64,36,'#b85d4b',1.2)
dot(690,436,6,'#e5432b')
// Center hero porcelain coffee cup + gentle curling steam
box(426,458,108,10,'#d8cfc2',5)
box(444,394,72,64,'#fbfaf7',[4,4,22,22])
ring(518,424,14,'#fbfaf7',6,-pi/2,pi/2)
box(450,400,60,12,'#6b422e',6)
for(let s=0;s<3;s++){
 c.beginPath()
 for(let k=0;k<=20;k++){
  const sy=392-k*4.2,sx=466+s*14+sin(time*2.6+k*.35+s)*7
  k?c.lineTo(sx,sy):c.moveTo(sx,sy)
 }
 c.strokeStyle='rgba(255,250,242,.48)';c.lineWidth=2.4;c.stroke()
}
// Warm cinematic sunlight beam sweeping across the cabin
beam(480,-20,210,580,'rgba(255,232,168,.16)',.08*sin(time*.7))
```

### M29 · 日落天空的 3D 空镜加一句话

```json
{"parts":["solid"],"events":["紫金日落云海与海面反光建立纵深","镜头贴近海面缓缓前推望向落日","暮色暖光中浮现一句克制独白"]}
```

```js
scene.background=new T.Color(0x2b1b3d)
scene.fog=new T.Fog(0x522949,9,36)
key.color.setHex(0xff9a52);key.intensity=3.4;key.position.set(0,3.2,-14)
const glow=new T.PointLight(0xff6b3d,4.2,28);glow.position.set(0,2.2,-12);scene.add(glow)
const skyLight=new T.DirectionalLight(0xa78bfa,1.4);skyLight.position.set(-5,8,6);scene.add(skyLight)
// Sunset horizon gradient backdrop strips
mesh(new T.PlaneGeometry(64,14),0x7c3b5e,0,6.2,-24,{emissive:0x5a284b,emissiveIntensity:.65,roughness:1})
mesh(new T.PlaneGeometry(64,7),0xe87b58,0,.6,-23.5,{emissive:0xd95f3c,emissiveIntensity:.75,roughness:1})
// Glowing oversized sun disc + translucent atmospheric halo
const sun=mesh(new T.SphereGeometry(2.6,40,28),0xffe299,0,2.1,-19,{emissive:0xff8e3c,emissiveIntensity:2.1,roughness:.2})
const halo=mesh(new T.RingGeometry(2.8,5.4,48),0xffa96b,0,2.1,-19.2,{emissive:0xff6b3d,emissiveIntensity:1.1,transparent:true,opacity:.28,side:T.DoubleSide})
// Sculptural twilight mountain silhouettes flanking horizon
for(let i=0;i<14;i++){
 const side=i%2===0?-1:1
 const x=side*(4.6+rand(i+2)*11),z=-12-rand(i+7)*8,h=2.2+rand(i+11)*4.5,r=2.8+rand(i+15)*3
 mesh(new T.ConeGeometry(r,h,6),i%3?0x3a234a:0x4e2d57,x,-2.1+h*.42,z,{roughness:.88,metalness:.05})
}
// Volumetric purple-rose clouds drifting gently in upper sky
const clouds=[]
for(let i=0;i<18;i++){
 const cg=new T.Group()
 const cx=(rand(i+3)-.5)*22,cy=2.4+rand(i+9)*3.4,cz=-6-rand(i+17)*11
 for(let k=0;k<3;k++){
  const puff=mesh(new T.IcosahedronGeometry(.85+rand(i*3+k)*.65,1),0x6b467a,k*.9-.9,(k%2)*.24,rand(k+i)*.5,{emissive:0x9c4d68,emissiveIntensity:.35,roughness:.92})
  cg.add(puff)
 }
 cg.position.set(cx,cy,cz);group.add(cg);clouds.push({g:cg,x:cx,sp:.18+rand(i)*.2})
}
// Reflective twilight ocean plane + animated golden sun-path shimmer facets
mesh(new T.PlaneGeometry(54,40),0x211936,0,-2.1,-4,{roughness:.18,metalness:.72,emissive:0x2d1832,emissiveIntensity:.3}).rotation.x=-Math.PI/2
const ripples=[]
for(let i=0;i<36;i++){
 const rz=6-i*.62,rw=.55+(i/36)*2.6
 const rp=mesh(new T.BoxGeometry(rw,.035,.14),0xffc278,(rand(i+19)-.5)*(.8+i*.06),-2.06,rz,{emissive:0xff8f42,emissiveIntensity:1.5,roughness:.15})
 ripples.push({m:rp,baseX:rp.position.x,i})
}
camera.position.set(0,.45,9.5);camera.lookAt(0,1.2,-12)
return {scene,camera,update(t){
 const s=t*params.speed
 camera.position.set(sin(s*.32)*.85,.52-.06*sin(s*.5),9.4-s*.72)
 camera.lookAt(0,1.35,-14)
 sun.position.y=2.25-s*.06
 halo.position.y=sun.position.y
 clouds.forEach((cl,i)=>{cl.g.position.x=cl.x+sin(s*cl.sp+i)*.65})
 ripples.forEach(r=>{
  r.m.position.x=r.baseX+sin(s*2.2+r.i*.7)*.22
  r.m.scale.x=.75+.45*Math.abs(sin(s*2.8+r.i*.9))
 })
}}
})
// Crisp 1920x1080 cinematic letterbox matte & poetic quote overlay
const fade=phase(1.1,2.6)
c.save()
c.fillStyle='#0d0914'
c.fillRect(0,0,1920,86);c.fillRect(0,994,1920,86)
c.globalAlpha=fade
c.fillStyle='rgba(255,244,224,.72)';c.font='600 20px "Menlo"';c.textAlign='center'
c.fillText('GOLDEN HOUR  ·  HORIZON STILLNESS',960,148)
c.shadowColor='rgba(15,8,24,.78)';c.shadowBlur=28
c.fillStyle='#fff6e6';c.font='700 66px "Songti SC","PingFang SC"'
c.fillText('现在不就是最好的时候吗',960,884+24*(1-fade))
c.shadowBlur=0
c.fillStyle='#ff9a52';c.fillRect(910,916,100*fade,3)
c.restore()
```

### M30 · 东方意境

```json
{"parts":["brush","paper"],"events":["青绿墨山与朱砂满月铺开画卷","孤舟顺江水缓行飞鸟掠过楼阁","右侧竖排诗词与朱文印章落款定格"]}
```

```js
bg(grad('#f3ecdd','#e6decb'))
noise(900,'#5d53451a')
// Subtle silk scroll border margins
box(0,0,960,26,'#dfd5c0');box(0,514,960,26,'#dfd5c0')
line(36,26,924,26,'rgba(43,61,68,.24)',1.2)
line(36,514,924,514,'rgba(43,61,68,.24)',1.2)
// Cinnabar-vermilion full moon with soft mineral halo
shade(648,148,128,'#e5432b')
dot(648,148,66,'#d94b38')
// Distant layered mineral-celadon & ink mountain ridges
hills(278,64,.4+u*.18,'#9cb0a8')
hills(326,48,1.7+u*.32,'#627d7d')
// Soft horizontal ink mist veil between mountain ranges
const mist=c.createLinearGradient(0,290,0,378)
mist.addColorStop(0,'rgba(243,236,221,0)');mist.addColorStop(.5,'rgba(243,236,221,.68)');mist.addColorStop(1,'rgba(243,236,221,0)')
box(0,290,960,88,mist)
hills(358,32,2.8+u*.45,'#2f4348')
// Left rocky promontory & classic waterside pavilion (楼阁)
path('M0 374Q118 336 236 376L278 398H0Z','#223136')
local(134,352,0,()=>{
 // Pavilion columns & double upturned eaves
 box(-48,-36,96,36,'#1c272b')
 box(-32,-26,18,22,'#f2c572',2);box(14,-26,18,22,'#f2c572',2)
 path('M-74 -36Q0 -50 74 -36L46 -56H-46Z','#182124')
 box(-32,-76,64,22,'#1c272b')
 path('M-58 -74Q0 -90 58 -74L0 -106Z','#141b1e')
})
// Gnarled ink pine branch framing top-left corner
path('M-10 88Q98 118 196 106M108 106Q154 78 214 74','#1f2d30',5)
for(const [px,py,r] of [[186,104,18],[216,74,15],[146,88,16],[94,98,17]]){
 dot(px,py,r,'#2e4644');dot(px+10,py-4,r*.7,'#3c5955')
}
// Calm river surface & mirrored moon shimmer
box(0,388,960,126,grad('#799694','#486266',514))
for(let i=0;i<7;i++){
 const rw=92-i*9+sin(time*2+i)*8
 box(648-rw/2,404+i*14,rw,3.2,'rgba(235,134,104,'+(.55-i*.06)+')',2)
}
wave(404,2.8,'rgba(243,236,221,.34)',7)
// Solitary skiff gliding gently across the river
boat(280+156*u,426,.64,'#182226','#f7f1e3')
// Distant cranes in flight
bird(420+u*128,154,.68,'#243236')
bird(468+u*142,130,.52,'#243236')
bird(506+u*112,172,.44,'#384c50')
// Right-side vertical Songti calligraphy & carved vermilion chop
const cal=phase(.6,2.4)
c.globalAlpha=cal
;['月','色','入','江','流'].forEach((ch,i)=>{
 text(ch,836,126+i*48,34,'#1b2428','Songti SC',700)
})
// Carved red seal stamp
box(822,366,28,28,'#c83c2b',3)
text('静',836,386,16,'#f3ecdd','Songti SC',800)
c.globalAlpha=1
```

### M31 · 粘土定格 MV

```json
{"parts":["brush","paper"],"events":["定格拍频驱动手作粘土小人弹跳起舞","纸粘土云朵与软毡丘陵逐帧律动","音符贴片与定格帧率徽章定格收束"]}
```

```js
// Authentic 10fps stop-motion frame clock
const step=Math.floor(time*10),st=step/10
bg('#f8d7bc')
// Handmade paper-clay backdrop clouds & soft felt hills
for(let i=0;i<3;i++){
 const cx=168+i*305+sin(st*.9+i)*14,cy=104+(i%2)*28
 dot(cx-28,cy+6,24,'#fff4e8');dot(cx,cy-6,32,'#fff4e8');dot(cx+30,cy+6,24,'#fff4e8')
}
hills(386,28,.4+st*.14,'#8ab893')
hills(438,20,1.5+st*.24,'#5d8d6d')
// Tabletop diorama stage floor
box(0,456,960,84,'#d99d73')
line(0,456,960,456,'#b87950',3)
// Contact shadow beneath jumping clay buddy
const hop=Math.abs(sin(step*.42)),sq=cos(step*.84)
const cy=334-hop*68
dot(480,464,96-hop*24,'rgba(92,50,34,.22)')
// Handcrafted terracotta clay character with thumbprint specular shading
local(480,cy,sin(step*.42)*.07,()=>{
 c.scale(1+.09*sq,1-.09*sq)
 // Stubby clay legs
 for(const m of [-1,1]){
  const ly=96+m*sin(step*.42)*14
  box(m*38-16,66,32,48,'#c64f3e',16)
  dot(m*38,ly+16,18,'#2c3e55')
 }
 // Waving clay arms
 for(const m of [-1,1]){
  local(m*102,10,m*(-.4+.45*sin(step*.52)),()=>{
   box(-15,-12,30,66,'#d95c48',15)
  })
 }
 // Rounded clay torso/head body with soft tactile radial lighting
 shade(10,18,136,'#8d3428')
 dot(0,0,108,'#df5f4b')
 shade(-34,-42,96,'#ffb685')
 // Rosy clay cheeks
 dot(-54,18,16,'#f99caa');dot(54,18,16,'#f99caa')
 // Expressive googly clay eyes (blink occasionally)
 const blink=step%19===0
 for(const m of [-1,1]){
  if(blink){
   line(m*36-14,-14,m*36+14,-14,'#1b1b1b',5)
  }else{
   dot(m*36,-14,22,'#fbfaf7')
   dot(m*36+5*sin(step*.3),-14+3*cos(step*.3),10,'#1b1b1b')
   dot(m*36-4,-20,4,'#ffffff')
  }
 }
 // Happy sculpted mouth
 ring(0,22,22,'#1b1b1b',5,.15*pi,.85*pi)
 // Tiny clay beret on top
 local(-18,-102,-.22,()=>{
  box(-42,-12,84,26,'#f2c14e',13);dot(0,-14,8,'#e5432b')
 })
})
// Bouncing clay stars & musical beat discs around character
for(let i=0;i<6;i++){
 const a=i*pi/3+st*.45,r=178+24*sin(step*.3+i)
 const px=480+cos(a)*r,py=278+sin(a)*r*.68
 dot(px,py,12+4*sin(step+i),i%2?'#f2c14e':'#4572af')
 dot(px-3,py-3,4,'rgba(255,255,255,.55)')
}
// Tactile stop-motion grain & editorial badge
noise(1600,'#5e342024')
box(42,34,212,34,'#1b1b1b',8)
dot(62,51,5,'#e5432b')
text('CLAY MV · 10 FPS',154,56,13,'#fbfaf7','Menlo',800)
box(768,34,150,34,'rgba(27,27,27,.1)',8)
text('FRAME #'+String(step+1).padStart(3,'0'),843,56,13,'#1b1b1b','Menlo',700)
```

### M32 · 竖屏快节奏 POV

```json
{"parts":["brush","paper"],"events":["九比十六竖屏视口锁定时速推进","三段高饱和冲刺通道快切震动","第一人称速度线与冲线标语定格"]}
```

```js
bg('#0a0c14')
// Subtle dark studio side telemetry outside the 9:16 phone viewport
for(let y=64;y<=476;y+=52)line(44,y,274,y,'rgba(255,255,255,.05)',1)
for(let y=64;y<=476;y+=52)line(686,y,916,y,'rgba(255,255,255,.05)',1)
c.textAlign='left'
c.fillStyle='#fbfaf7';c.font='800 20px "PingFang SC"';c.fillText('竖屏 3 秒钩子',52,190)
c.fillStyle='#64748b';c.font='600 12px "Menlo"';c.fillText('9:16 VERTICAL POV',52,216)
c.fillText('FAST CUT · 0.6s BEAT',52,238)
c.textAlign='center'
// Right-side speed readout
const cut=time<1.8?0:time<3.6?1:2
const spd=Math.round(68+time*42)
box(714,174,174,88,'#131826',12);frameBox(714,174,174,88,'rgba(255,255,255,.1)',1.2)
text(String(spd),801,222,38,'#e5432b','Menlo',900)
text('KM/H · POV',801,246,11,'#94a3b8','Menlo',700)
// Micro camera-shake jolt on each fast-cut boundary
const jolt=Math.max(0,1-((time%1.8)/.25))
const jx=sin(time*48)*5*jolt,jy=cos(time*54)*4*jolt
// Centered 9:16 mobile device bezel
const px=336+jx,py=18+jy,pw=288,ph=504
box(px-8,py-8,pw+16,ph+16,'#1f2433',32)
c.save()
c.beginPath();c.roundRect(px,py,pw,ph,26);c.clip()
const themes=[
 {bg:'#2563eb',road:'#0f172a',acc:'#fbbf24',lbl:'01 · 出发',sub:'别眨眼'},
 {bg:'#e5432b',road:'#18121e',acc:'#fbfaf7',lbl:'02 · 加速',sub:'节奏拉满'},
 {bg:'#149a58',road:'#0b1915',acc:'#fde047',lbl:'03 · 冲线',sub:'直接抓人'},
]
const th=themes[cut]
box(px,py,pw,ph,th.bg)
// Horizon glow & first-person speed tunnel road
const vx=px+pw/2,vy=py+214
shade(vx,vy,130,'#ffffff')
path('M'+vx+' '+vy+'L'+(px-60)+' '+(py+ph)+'H'+(px+pw+60)+'Z',th.road)
// Rushing perspective gates & lane stripes
for(let i=0;i<10;i++){
 const f=Math.pow(((i/10+time*1.35)%1),2.1)
 const y=vy+(py+ph-vy)*f
 // Center lane dashes
 box(vx-4*f,y,8*f,34*f,'#fbfaf7',2)
 // Side speed pylons
 for(const s of [-1,1]){
  const lx=vx+s*(16+168*f),lh=26+140*f
  box(lx-5*f,y-lh,10*f,lh,th.acc,2)
 }
}
// Radial POV speed streaks
for(let i=0;i<16;i++){
 const a=i*pi*2/16+time*.3
 line(vx+cos(a)*68,vy+sin(a)*68,vx+cos(a)*240,vy+sin(a)*240,'rgba(255,255,255,.22)',1.8)
}
// Top mobile REC & cut indicator HUD
box(px+18,py+20,86,24,'rgba(10,12,20,.68)',12)
dot(px+32,py+32,4.5,'#e5432b')
text('REC 00:0'+Math.floor(time),px+66,py+36,10,'#fbfaf7','Menlo',700)
// Bold vertical kinetic caption card
box(px+24,py+76,pw-48,88,'rgba(10,12,20,.78)',14)
text(th.lbl,vx,py+116,28,'#fbfaf7','PingFang SC',900)
text(th.sub,vx,py+146,16,th.acc,'PingFang SC',800)
// Bottom 3-bar stories progress
for(let i=0;i<3;i++){
 const bx=px+22+i*84,fill=i<cut?1:i===cut?clamp((time-cut*1.8)/1.8):0
 box(bx,py+ph-24,76,4,'rgba(255,255,255,.28)',2)
 box(bx,py+ph-24,76*fill,4,'#fbfaf7',2)
}
c.restore()
```

### M33 · 从一个点拉远到宇宙

```json
{"parts":["brush","paper","extras"],"events":["微光单点展开为桌面工作区视图","镜头指数级拉远化作星系网络核心","宏观宇宙星轨与尺度标尺完整定格"]}
```

```js
bg(grad('#060914','#0d1428'))
const zOut=phase(.6,4.8)
// Deep parallax starfield revealing as camera pulls back to cosmic scale
for(let i=0;i<180;i++){
 const a=rand(i+3)*pi*2,d=(.08+rand(i+19)*.92)*520*(.45+.55*zOut)
 const sx=480+cos(a+time*.02)*d,sy=270+sin(a+time*.02)*d*.66
 const sr=(.6+rand(i+41)*1.9)*clamp(zOut*1.4)
 if(sr>.1)dot(sx,sy,sr,i%9===0?'#fbbf24':i%5===0?'#93c5fd':'rgba(255,255,255,.72)')
}
// Cosmic galactic aura behind center origin
shade(480,270,220*zOut+40,'#1e3a8a')
shade(480,270,96*zOut+20,'#e5432b')
// Concentric logarithmic scale rings (10^2 -> 10^9)
const rings=[
 {r:68,lbl:'10² 桌面',col:'#38bdf8',st:1.0},
 {r:134,lbl:'10⁵ 协同网',col:'#a78bfa',st:1.8},
 {r:208,lbl:'10⁹ 系统宇宙',col:'#e5432b',st:2.6},
]
rings.forEach((rg,i)=>{
 const f=phase(rg.st,rg.st+1.2)
 if(f>0){
  c.globalAlpha=f
  ring(480,270,rg.r*f,rg.col+'66',1.4)
  // Orbiting system nodes on each scale ring
  const cnt=3+i*2
  for(let k=0;k<cnt;k++){
   const ang=k*pi*2/cnt+time*(.45-i*.1)*(i%2?-1:1)
   const nx=480+cos(ang)*rg.r*f,ny=270+sin(ang)*rg.r*f
   dot(nx,ny,4.5-i*.5,rg.col)
   if(i===1)line(480,270,nx,ny,'rgba(167,139,250,.18)',1)
  }
  box(480+rg.r*f-32,270-rg.r*f*.35-11,88,22,'rgba(10,15,30,.84)',6)
  text(rg.lbl,480+rg.r*f+12,270-rg.r*f*.35+4,11,'#e2e8f0','PingFang SC',700)
 }
})
c.globalAlpha=1
// Central origin: miniature desktop window shrinking smoothly into a glowing cosmic core
const coreScale=Math.max(.14,Math.exp(-2.1*zOut))
local(480,270,0,()=>{
 c.scale(coreScale,coreScale)
 box(-156,-98,312,196,'#141c30',14)
 c.strokeStyle='#38bdf8';c.lineWidth=3;c.beginPath();c.roundRect(-156,-98,312,196,14);c.stroke()
 box(-138,-78,276,24,'#1e293b',6)
 dot(-122,-66,5,'#e5432b');dot(-106,-66,5,'#fbbf24');dot(-90,-66,5,'#34d399')
 box(-138,-40,124,118,'#1d2a44',8)
 box(0,-40,138,54,'#e5432b',8)
 box(0,24,138,54,'#38bdf8',8)
})
dot(480,270,6+4*sin(time*4),'#fbfaf7')
// Left logarithmic power-of-ten scale ruler
const expVal=(zOut*9).toFixed(1)
box(42,102,88,336,'rgba(12,18,34,.82)',10);frameBox(42,102,88,336,'rgba(255,255,255,.12)',1.2)
for(let k=0;k<=9;k++){
 const ty=410-k*30
 line(56,ty,k%3===0?78:68,ty,'rgba(255,255,255,.35)',1.2)
 if(k%3===0){c.textAlign='left';c.fillStyle='#94a3b8';c.font='600 10px "Menlo"';c.fillText('10^'+k,84,ty+4)}
}
const markY=410-zOut*270
box(48,markY-10,76,20,'#e5432b',4);text('10^'+expVal,86,markY+4,10,'#fbfaf7','Menlo',800)
// Bottom editorial thesis title
c.textAlign='center'
text('从单点工具 · 拉远到完整系统',480,492,24,'#fbfaf7','PingFang SC',800)
```

### M34 · 新闻快讯盘点

```json
{"parts":["brush","paper"],"events":["新闻直播顶栏与实时时钟同步激活","三条本周焦点快讯卡片逐条滑入","底部滚动快讯条与数据聚焦卡定格"]}
```

```js
bg('#f3f1ea')
// Top breaking broadcast masthead
box(0,0,960,82,'#161922')
box(0,0,16,82,'#e5432b')
// Pulsing LIVE indicator
const pulse=.45+.55*Math.abs(sin(time*4))
box(36,24,78,34,'#e5432b',6)
c.globalAlpha=pulse;dot(54,41,5,'#fbfaf7');c.globalAlpha=1
text('LIVE',84,46,14,'#fbfaf7','Menlo',900)
c.textAlign='left'
c.fillStyle='#fbfaf7';c.font='800 26px "PingFang SC"';c.fillText('本周 AI 热点快讯盘点',134,50)
c.textAlign='right'
c.fillStyle='#94a3b8';c.font='700 14px "Menlo"';c.fillText('VOL.48 · 00:0'+Math.floor(time)+':'+String(Math.floor((time%1)*30)).padStart(2,'0'),924,47)
c.textAlign='center'
// Three structured briefing cards sliding in on the left
const news=[
 {n:'01',tag:'模型更新',title:'多模态推理提速 3.2 倍',desc:'长视频理解延迟降至亚秒级，支持本地离线调度',stat:'+320%'},
 {n:'02',tag:'协议开放',title:'跨宿主 Agent 工具面统一',desc:'一套工程画布双向续接，零弹窗完成审片交付',stat:'35 TOOLS'},
 {n:'03',tag:'创作提效',title:'实时动效引擎上线 4K 输出',desc:'零外链离线渲染，口播配画自动对齐语音节拍',stat:'4K 60FPS'},
]
news.forEach((it,i)=>{
 const f=phase(.35+i*.85,1.25+i*.85)
 const x=42-(1-f)*72,y=106+i*116,w=588,h=100
 c.save();c.globalAlpha=f
 box(x,y,w,h,'#fbfaf7',10)
 c.strokeStyle=i===2&&f>.8?'#e5432b':'rgba(22,25,34,.14)';c.lineWidth=i===2&&f>.8?2:1.2
 c.beginPath();c.roundRect(x,y,w,h,10);c.stroke()
 // Number block
 box(x+14,y+16,48,68,i===0?'#e5432b':'#161922',8)
 text(it.n,x+38,y+58,22,'#fbfaf7','Menlo',900)
 // Tag & headline
 box(x+76,y+16,76,22,'rgba(229,67,43,.12)',4)
 text(it.tag,x+114,y+31,11,'#e5432b','PingFang SC',800)
 c.textAlign='left'
 c.fillStyle='#161922';c.font='800 20px "PingFang SC"';c.fillText(it.title,x+164,y+34)
 c.fillStyle='#5c6270';c.font='500 13px "PingFang SC"';c.fillText(it.desc,x+76,y+68)
 // Key metric pill on right edge
 box(x+w-96,y+52,82,28,'#ece9e0',6)
 c.textAlign='center';text(it.stat,x+w-55,y+71,12,'#161922','Menlo',800)
 c.restore()
})
// Right column highlight spotlight panel
const sp=phase(1.6,2.8)
box(654,106,264,332,'#161922',12)
box(654,106,264,6,'#e5432b',[12,12,0,0])
c.textAlign='left'
c.fillStyle='#e5432b';c.font='800 12px "Menlo"';c.fillText('WEEKLY HIGHLIGHT',676,142)
c.fillStyle='#fbfaf7';c.font='800 22px "PingFang SC"';c.fillText('效率跃迁指数',676,174)
c.textAlign='center'
// Animated donut gauge
ring(786,274,66,'rgba(255,255,255,.12)',12)
ring(786,274,66,'#e5432b',12,-pi/2,-pi/2+pi*1.65*sp)
text(Math.round(84*sp)+'%',786,284,34,'#fbfaf7','Menlo',900)
text('自动化覆盖率',786,310,12,'#94a3b8','PingFang SC',600)
box(678,378,216,38,'rgba(255,255,255,.08)',8)
text('3 条看点 · 全部验证通过',786,402,13,'#fbfaf7','PingFang SC',700)
// Bottom continuous news ticker
box(0,486,960,54,'#161922')
box(0,486,128,54,'#e5432b')
text('快讯滚动',64,519,16,'#fbfaf7','PingFang SC',800)
c.save();c.beginPath();c.rect(128,486,832,54);c.clip()
const tx=960-((time*120)%1460)
c.textAlign='left';c.fillStyle='#e2e8f0';c.font='600 15px "PingFang SC"'
c.fillText('● 多模态推理延迟降至 0.4s    ● Cutroom 外部插件支持五大宿主一键同步    ● 实时动效画廊 100% 离线渲染',tx,519)
c.restore();c.textAlign='center'
```

### M35 · 时差摄影

```json
{"parts":["brush","paper"],"events":["九道残影沿步态弧线依次展开","红线轨迹标尺记录头部与脚步位移","后段残影加速收束与主体合二为一"]}
```

```js
bg('#eae3d2')
noise(650,'#6b5d4716')
// Archival chronophotography measurement grid
for(let x=64;x<=896;x+=64)line(x,84,x,438,'rgba(27,27,27,.07)',1)
for(let y=120;y<=420;y+=60)line(48,y,912,y,'rgba(27,27,27,.07)',1)
line(48,420,912,420,'#1b1b1b',2.2)
// Top archival header
c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 24px "PingFang SC"';c.fillText('时差摄影 · CHRONOPHOTOGRAPHY',52,54)
c.fillStyle='#736858';c.font='600 11px "Menlo"';c.fillText('MULTI-EXPOSURE MOTION STUDY · CONVERGENCE PHASE',52,74)
c.textAlign='center'
// Gather phase: spread cleanly first, then converge into lead silhouette around t=3.2..5.0s
const spread=1-phase(3.1,5.1)*.82
const leadX=198+548*phase(0,5.2)
// Motion trajectory curve tracing head bob across stride
c.beginPath()
for(let k=0;k<=80;k++){
 const f=k/80,px=160+f*(leadX-160),py=206-Math.abs(sin(f*pi*5))*16
 k?c.lineTo(px,py):c.moveTo(px,py)
}
c.strokeStyle='rgba(229,67,43,.58)';c.lineWidth=2;c.setLineDash([5,5]);c.stroke();c.setLineDash([])
// Nine stroboscopic silhouette echoes converging toward the lead figure
const count=9
for(let i=0;i<count;i++){
 const rev=count-1-i
 const ex=leadX-rev*54*spread
 const isLead=i===count-1
 const alpha=isLead?1:.12+.085*i
 const stridePhase=time*6-rev*.58*spread
 local(ex,418,0,()=>{
  c.globalAlpha=alpha
  const bob=Math.abs(sin(stridePhase))*10
  const legA=sin(stridePhase)*28,armA=-sin(stridePhase)*26
  const col=isLead?'#1b1b1b':'#3d5a73'
  // Legs
  line(0,-78-bob,legA,0,col,10);line(0,-78-bob,-legA,0,col,10)
  // Arms
  line(0,-148-bob,armA,-96-bob,col,8);line(0,-148-bob,-armA,-96-bob,col,8)
  // Torso & head
  box(-18,-162-bob,36,92,col,16)
  dot(2,-190-bob,22,isLead?'#e5432b':'#5c7890')
  // Subtle knee/head telemetry pin on echoes
  if(!isLead&&spread>.25){
   dot(2,-216-bob,3,'#e5432b')
  }
 })
}
c.globalAlpha=1
// Convergence aura ring around lead figure as echoes unite
const unite=phase(3.5,5.1)
if(unite>0){
 ring(leadX,310,64+34*(1-unite),'rgba(229,67,43,'+(.75*unite)+')',2.5)
}
// Bottom millisecond exposure ruler
for(let i=0;i<8;i++){
 const tx=96+i*108
 line(tx,420,tx,432,'#1b1b1b',1.5)
 text('+'+(i*120)+'ms',tx,450,11,'#6b6255','Menlo',700)
}
box(724,36,184,32,'#1b1b1b',6)
text(unite>.5?'STATE · UNIFIED':'EXPOSURES · 09',816,57,12,unite>.5?'#e5432b':'#fbfaf7','Menlo',800)
```

### M36 · 破框

```json
{"parts":["brush","paper"],"events":["瑞士极简海报边框稳态建立","朱红立体球体强势冲破右侧画框","边框飞片崩裂并带出打破边界宣言"]}
```

```js
bg('#ecd5cc')
noise(550,'#7a4d4214')
// Framed Swiss typographic poster centered slightly left
const fx=156,fy=78,fw=460,fh=384
// Poster drop shadow onto gallery wall
box(fx+14,fy+16,fw,fh,'rgba(27,27,27,.14)',4)
box(fx,fy,fw,fh,'#fbfaf7',2)
// Subtle interior poster grid
for(let x=fx+46;x<fx+fw;x+=46)line(x,fy+18,x,fy+fh-18,'rgba(27,27,27,.06)',1)
for(let y=fy+48;y<fy+fh;y+=48)line(fx+18,y,fx+fw-18,y,'rgba(27,27,27,.06)',1)
// Poster typography inside frame
c.textAlign='left'
c.fillStyle='#1b1b1b';c.font='800 13px "Menlo"';c.fillText('ISSUE 09 // COMFORT ZONE',fx+30,fy+46)
c.font='900 48px "PingFang SC"';c.fillText('原有边界',fx+28,fy+118)
c.fillStyle='#78716c';c.font='600 16px "PingFang SC"';c.fillText('规矩 · 模板 · 默认答案',fx+30,fy+152)
c.fillStyle='#1b1b1b';c.font='700 12px "Menlo"';c.fillText('INSIDE THE FRAME',fx+30,fy+fh-28)
c.textAlign='center'
// Thick obsidian poster frame (with right edge visibly cracked open upon impact)
const brk=phase(1.0,3.6),shat=phase(1.9,3.4)
c.strokeStyle='#1b1b1b';c.lineWidth=14
c.beginPath()
c.moveTo(fx+fw,fy+100-shat*22);c.lineTo(fx+fw,fy);c.lineTo(fx,fy);c.lineTo(fx,fy+fh);c.lineTo(fx+fw,fy+fh);c.lineTo(fx+fw,fy+288+shat*22)
c.stroke()
// Shattered obsidian frame shards bursting outward on impact
if(shat>0){
 const shards=[
  {dx:72,dy:-96,w:26,h:12,r:.6},{dx:118,dy:-54,w:18,h:14,r:1.2},
  {dx:92,dy:88,w:24,h:12,r:-.8},{dx:136,dy:44,w:16,h:10,r:-1.4},
  {dx:56,dy:-126,w:14,h:14,r:.9},{dx:68,dy:116,w:18,h:10,r:-.5},
 ]
 shards.forEach((s,i)=>{
  local(fx+fw+s.dx*shat,270+s.dy*shat,s.r*shat,()=>{
   c.globalAlpha=1-shat*.35
   box(-s.w/2,-s.h/2,s.w,s.h,i%2?'#1b1b1b':'#e5432b',2)
  })
 })
 c.globalAlpha=1
}
// High-impact vermilion 3D-shaded sphere bursting straight through the right border
const bx=356+338*brk,by=274-12*sin(brk*pi)
// Motion speed streaks trailing inside & outside frame
if(brk>.1){
 for(let i=0;i<5;i++){
  const sy=226+i*24,sl=68+i*18
  line(bx-118-sl*brk,sy,bx-98,sy,'rgba(229,67,43,.32)',3)
 }
}
// Realistic offset wall shadow
dot(bx+18,by+24,96,'rgba(27,27,27,.22)')
// Sculpted sphere with highlight
dot(bx,by,96,'#e5432b')
shade(bx-34,by-36,84,'#ff9a7a')
ring(bx,by,96,'rgba(255,255,255,.22)',2,-pi*.8,-pi*.2)
// Bold callout appearing outside the broken frame on the right
const out=phase(2.7,3.9)
if(out>0){
 c.globalAlpha=out
 c.textAlign='left'
 box(642,404,254,74,'#1b1b1b',10)
 box(642,404,8,74,'#e5432b',[10,0,0,10])
 c.fillStyle='#fbfaf7';c.font='800 24px "PingFang SC"';c.fillText('跳出原有框架',666,438)
 c.fillStyle='#e5432b';c.font='700 12px "Menlo"';c.fillText('OUT OF FRAME · BREAKTHROUGH',666,462)
 c.textAlign='center'
 c.globalAlpha=1
}
```

### M37 · Logo 慢慢拼出来（片头片尾）

```json
{"parts":["brush","paper"],"events":["十二片精密几何翼片从四周旋入聚拢","朱红核心锁扣就位触发高光扫掠","品牌字标与极细分隔线稳态定格"]}
```

```js
bg('#0c0f17')
// Subtle architectural construction circles & crosshairs
const gAlpha=1-phase(3.2,4.6)*.65
c.globalAlpha=gAlpha
ring(480,224,148,'rgba(255,255,255,.07)',1)
ring(480,224,98,'rgba(255,255,255,.09)',1)
line(300,224,660,224,'rgba(255,255,255,.06)',1)
line(480,58,480,390,'rgba(255,255,255,.06)',1)
c.globalAlpha=1
// Ambient warm glow blooming as logo locks
const lock=phase(2.4,3.8)
shade(480,224,180*lock+30,'#e5432b')
// Twelve precision aperture blades spiraling from outer space into a crisp geometric emblem
const n=12
for(let i=0;i<n;i++){
 const f=phase(.15+i*.14,1.75+i*.14)
 const ang=i*pi*2/n+(1-f)*1.15
 const dist=46+220*(1-f)
 const isAcc=i%4===0
 local(480,224,ang,()=>{
  c.globalAlpha=clamp(f*1.4)
  // Faceted chamfered blade
  const x=dist,w=54,h=16
  path('M'+x+' '+(-h/2)+'L'+(x+w-8)+' '+(-h/2)+'L'+(x+w)+' 0L'+(x+w-8)+' '+(h/2)+'L'+x+' '+(h/2)+'Z',isAcc?'#e5432b':i%2?'#fbfaf7':'#8f9bb3')
 })
}
c.globalAlpha=1
// Central keystone hex locking in last
const core=phase(1.9,3.1)
if(core>0){
 local(480,224,(1-core)*pi/3,()=>{
  c.scale(core,core)
  dot(0,0,28,'#0c0f17')
  ring(0,0,28,'#fbfaf7',3.5)
  dot(0,0,11,'#e5432b')
 })
}
// Crisp lock shockwave ring
const waveP=phase(2.8,4.1)
if(waveP>0&&waveP<1){
 c.globalAlpha=1-waveP
 ring(480,224,96+waveP*94,'#e5432b',2.2)
 c.globalAlpha=1
}
// Brand wordmark & subtitle reveal beneath logo
const txt=phase(2.9,4.2)
c.globalAlpha=txt
text('C U T R O O M',480,404+16*(1-txt),46,'#fbfaf7','Helvetica Neue',800)
box(480-136*txt,424,272*txt,2.5,'#e5432b',2)
text('AI-NATIVE MOTION STUDIO',480,456,13,'#94a3b8','Menlo',700)
c.globalAlpha=1
```

### M38 · 一个形状变到底

```json
{"parts":["brush","paper"],"events":["单枚胶囊依次变形为开关与加载圈","鼠标真实点击触发滑块与播放器形态","四项高频应用场景随形态无缝切换"]}
```

```js
bg('#f5f4ef')
// Clean architectural dot grid
for(let x=60;x<=900;x+=40)for(let y=60;y<=480;y+=40)dot(x,y,1.1,'rgba(27,27,27,.11)')
// 4 continuous morph states: 0=Toggle, 1=Loader, 2=Slider, 3=Media Player (iconic at t=4.6s)
const st=time<1.5?0:time<3.0?1:time<4.2?2:3
const labels=['01 整理表格','02 写周报','03 批量改文件','04 做自媒体']
// Top 4-step pill breadcrumb
labels.forEach((lb,i)=>{
 const bx=144+i*172,act=i===st
 box(bx,46,154,34,act?'#1b1b1b':'#eae8e0',17)
 text(lb,bx+77,68,13,act?'#fbfaf7':'#6b6962','PingFang SC',700)
})
// Smoothly interpolated width, height & radius of the SINGLE morphing shape
const p1=phase(1.3,1.8),p2=phase(2.8,3.3),p3=phase(4.0,4.5)
const w=240-128*p1+328*p2+80*p3
const h=104+8*p1-68*p2+88*p3
const r=52+4*p1-34*p2+2*p3
const x=480-w/2,y=268-h/2
// Tactile soft shadow & hero morphing shell
c.save();c.shadowColor='rgba(27,27,27,.16)';c.shadowBlur=32;c.shadowOffsetY=14
box(x,y,w,h,st===3?'#1b1b1b':st===1?'#e5432b':'#2563eb',r)
c.restore()
// Interior live UI controls matching each morph state
if(st===0){
 // Interactive toggle switch snapping ON
 const sw=phase(.45,1.05)
 dot(x+52+136*sw,268,38,'#fbfaf7')
 text(sw>.5?'ON':'OFF',x+52+136*sw,274,16,'#1b1b1b','Menlo',800)
}else if(st===1){
 // Circular loader spinner
 ring(480,268,30,'rgba(255,255,255,.28)',7)
 ring(480,268,30,'#fbfaf7',7,time*5,time*5+3.6)
}else if(st===2){
 // Precision scrubber slider
 const sl=phase(3.1,4.0)
 box(x+24,262,w-48,12,'rgba(255,255,255,.28)',6)
 box(x+24,262,(w-48)*sl,12,'#fbfaf7',6)
 dot(x+24+(w-48)*sl,268,18,'#fbfaf7')
 dot(x+24+(w-48)*sl,268,7,'#e5432b')
}else{
 // Sleek media player bar with vermilion play button & live waveform
 const playIn=phase(4.1,4.65)
 c.globalAlpha=playIn
 dot(x+62,268,34,'#e5432b')
 path('M'+(x+52)+' 254L'+(x+78)+' 268L'+(x+52)+' 282Z','#fbfaf7')
 // Live audio bars inside player
 for(let i=0;i<22;i++){
  const bh=12+34*Math.abs(sin(i*.65+time*5))
  box(x+122+i*16,268-bh/2,8,bh,i<14?'#fbfaf7':'rgba(255,255,255,.28)',4)
 }
 text('00:46',x+w-50,274,14,'#94a3b8','Menlo',700)
 c.globalAlpha=1
}
// Real interactive vector cursor clicking each transformation
const cTargets=[[546,282],[480,282],[596,276],[296,282]]
const curPos=cTargets[st]
const clickBeat=clamp(1-Math.abs(((time%.75)-.35)*4))
// Click ripple ring
if(clickBeat>.15){
 ring(curPos[0],curPos[1],10+clickBeat*28,'rgba(229,67,43,'+(1-clickBeat)+')',2.4)
}
local(curPos[0],curPos[1]+clickBeat*4,0,()=>{
 path('M0 0L4 42L16 28L36 28Z','#1b1b1b')
 path('M3 6L6 34L14 24L29 24Z','#fbfaf7')
})
// Bottom active capability headline
text('一形多态 · '+labels[st].slice(3),480,446,24,'#1b1b1b','PingFang SC',800)
text('ONE MORPHING PRIMITIVE · CONTINUOUS INTERACTION',480,476,11,'#78716c','Menlo',600)
```

### M39 · 投影接力

```json
{"parts":["brush","paper"],"events":["三块斜置投影玻璃屏在暗场建立层次","发光几何核心依次穿越三块投影平面","跨屏光束接力并点亮终屏交付态"]}
```

```js
bg(grad('#0b1322','#132036'))
// Overhead architectural projector light cones
for(let i=0;i<3;i++){
 const px=190+i*290
 beam(px,-10,126,340,'rgba(148,197,255,.06)',(i-1)*.05)
 box(px-20,24,40,10,'#334155',4)
 dot(px,36,4,'#38bdf8')
}
// Ambient floor reflection strip
box(0,444,960,96,'#080e1a')
line(48,444,912,444,'rgba(56,189,248,.16)',1.4)
// Global orb position gliding continuously across all 3 screens (lands center of panel 3 at t=4.6s)
const orbX=110+690*phase(.2,5.1)
const orbY=272+26*sin(time*1.6)
// Faint dotted relay trajectory bridging the gaps between projection planes
c.save();c.strokeStyle='rgba(250,197,87,.35)';c.lineWidth=2;c.setLineDash([5,7])
c.beginPath()
for(let k=0;k<=60;k++){
 const lx=110+690*(k/60),ly=272+26*sin((k/60)*4.9*1.6+.3)
 k?c.lineTo(lx,ly):c.moveTo(lx,ly)
}
c.stroke();c.restore()
// Three tilted projection monolith planes
const panels=[
 {x:190,a:-.14,tag:'01 · 采集面',col:'#38bdf8',sub:'RAW SIGNAL'},
 {x:480,a:0,tag:'02 · 解构面',col:'#a78bfa',sub:'PROCESSING'},
 {x:770,a:.14,tag:'03 · 呈现面',col:'#e5432b',sub:'DELIVERY'},
]
panels.forEach((p,i)=>{
 const dist=Math.abs(orbX-p.x),hit=clamp(1-dist/150)
 local(p.x,272,p.a,()=>{
  // Glass slab drop shadow & frame
  box(-108,-146,216,292,'rgba(15,28,48,.88)',14)
  c.strokeStyle=hit>.15?p.col:'rgba(148,163,184,.28)';c.lineWidth=hit>.15?2.4:1.4
  c.beginPath();c.roundRect(-108,-146,216,292,14);c.stroke()
  // Clipped local projection inside glass surface
  c.save()
  c.beginPath();c.roundRect(-104,-142,208,284,12);c.clip()
  // Subtle interior scanlines
  for(let y=-120;y<=120;y+=24)line(-104,y,104,y,'rgba(255,255,255,.04)',1)
  // Projected object mapped into this plane's local space
  const lx=orbX-p.x,ly=orbY-272
  shade(lx,ly,105,i===2?'#e5432b':'#f5c249')
  dot(lx,ly,54,i===0?'#38bdf8':i===1?'#a78bfa':'#e5432b')
  ring(lx,ly,66,'#fbfaf7',2.2,time*2,time*2+pi*1.3)
  dot(lx-14,ly-14,14,'rgba(255,255,255,.45)')
  // Surface edge flash when active
  if(hit>.1){
   box(-104,-142,208,5,p.col,0)
  }
  c.restore()
  // Top-left panel badge
  box(-92,-130,96,24,'rgba(8,14,26,.85)',6)
  text(p.tag,-44,-114,11,hit>.2?p.col:'#cbd5e1','PingFang SC',700)
  text(p.sub,0,126,10,'#64748b','Menlo',700)
 })
 // Floor glow reflection under each plane
 shade(p.x,454,70*hit+24,p.col)
})
// Top title bar
c.textAlign='left';c.fillStyle='#fbfaf7';c.font='800 22px "PingFang SC"';c.fillText('投影接力 · PROJECTION RELAY',54,58)
c.textAlign='center'
```

### M40 · 反向剖切

```json
{"parts":["brush","paper","extras"],"events":["等轴测蓝图线框定位立体核心结构","朱红激光扫描面自下而上逐层实体化","内部芯片层与顶盖还原并锁定标注"]}
```

```js
bg('#0c1018')
// Subtle isometric blueprint diamond grid
c.strokeStyle='rgba(96,165,250,.06)';c.lineWidth=1
for(let i=-6;i<=6;i++){
 line(480+i*90-360,90,480+i*90+360,460,'rgba(96,165,250,.06)',1)
 line(480+i*90+360,90,480+i*90-360,460,'rgba(96,165,250,.06)',1)
}
// Top technical header
c.textAlign='left'
c.fillStyle='#fbfaf7';c.font='800 24px "PingFang SC"';c.fillText('反向剖切 · 立体结构逐层还原',54,56)
c.fillStyle='#64748b';c.font='600 12px "Menlo"';c.fillText('ISOMETRIC CT RECONSTRUCTION · Z-AXIS SCAN',54,76)
c.textAlign='center'
// Rising laser scan plane Z progress (reaches ~82% at t=4.6s)
const scanP=phase(.2,5.4)
const scanY=436-scanP*320
// 12 stacked isometric structural slices
const layers=12
for(let i=0;i<layers;i++){
 const ly=424-i*24
 const isCore=i>=4&&i<=7,isCap=i>=10
 const w=isCore?98:isCap?132:148
 const solid=clamp((ly-scanY+22)/28)
 if(solid>.02){
  // Materialized solid isometric slice below the laser plane
  const topCol=isCore?'#e5432b':isCap?'#e2e8f0':'#38bdf8'
  const leftCol=isCore?'#a32918':isCap?'#94a3b8':'#1d4ed8'
  const rightCol=isCore?'#f59e0b':isCap?'#cbd5e1':'#0f2d6b'
  c.globalAlpha=solid
  isobox(480,ly,w*(.85+.15*solid),18,topCol,leftCol,rightCol)
  c.globalAlpha=1
 }else{
  // Unscanned wireframe blueprint slice above the laser plane
  local(480,ly,0,()=>{
   c.scale(w/100,w/100)
   path('M-100 0L0 52L100 0L0 -52Z','rgba(148,163,184,.24)',1.4)
  })
 }
}
// Glowing vermilion laser scan plane cutting across the assembly
c.save()
local(480,scanY,0,()=>{
 path('M-196 0L0 98L196 0L0 -98Z','rgba(229,67,43,.12)')
 path('M-196 0L0 98L196 0L0 -98Z','#e5432b',2.2)
})
line(188,scanY,772,scanY,'rgba(229,67,43,.5)',1.5)
shade(480,scanY,86,'#e5432b')
c.restore()
// Left Z-axis depth ruler
box(54,116,80,320,'rgba(15,23,42,.84)',10);frameBox(54,116,80,320,'rgba(255,255,255,.12)',1.2)
box(88,136,12,280,'rgba(255,255,255,.1)',6)
box(88,scanY,12,Math.max(4,416-scanY),'#e5432b',6)
text(Math.round(scanP*100)+'%',94,458,15,'#e5432b','Menlo',800)
// Right-side architectural layer callouts unlocking as scan passes them
const notes=[
 {y:394,lbl:'01 基座底板',sub:'CHASSIS',col:'#38bdf8'},
 {y:298,lbl:'02 算力核心',sub:'CORE DIE',col:'#e5432b'},
 {y:178,lbl:'03 封装顶盖',sub:'SHELL CAP',col:'#e2e8f0'},
]
notes.forEach(nt=>{
 const vis=clamp((nt.y-scanY+14)/34)
 if(vis>0){
  c.globalAlpha=vis
  line(628,nt.y,706,nt.y,nt.col,1.8);dot(628,nt.y,4,nt.col)
  box(712,nt.y-22,192,44,'rgba(15,23,42,.9)',8)
  c.strokeStyle=nt.col+'66';c.lineWidth=1.2;c.beginPath();c.roundRect(712,nt.y-22,192,44,8);c.stroke()
  c.textAlign='left'
  c.fillStyle='#fbfaf7';c.font='800 15px "PingFang SC"';c.fillText(nt.lbl,726,nt.y-2)
  c.fillStyle=nt.col;c.font='600 10px "Menlo"';c.fillText(nt.sub,726,nt.y+14)
  c.textAlign='center'
 }
})
c.globalAlpha=1
```
