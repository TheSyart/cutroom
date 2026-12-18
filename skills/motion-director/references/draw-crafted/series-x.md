# Cutroom 精制画廊动效 · X 代码视频系列（30 款）

本分片存放 Cutroom 画廊 X 代码驱动视觉系列（X1–X6、X8–X31）共 30 款高精 2D/2.5D 讲解、品牌、剪贴、复古与教学动效源码。

### X1 · 手绘

```json
{"parts":["brush","paper","stroke"],"events":["素描纸铺底与标题落笔","小屋、树木与小径线稿逐笔绘出","水彩淡晕上色与红笔批注收尾"]}
```

```js
bg('#f4ecd6')
// Subtle sketchbook paper grain & faint drafting frame
for(let y=64;y<=476;y+=34)line(48,y,912,y,'rgba(120,104,82,.09)',1)
frameBox(34,30,892,480,'rgba(20,20,20,.14)',1.5)
// Header chapter badge & highlighter wash
const h0=phase(0,.9)
c.save();c.globalAlpha=.28*h0;box(62,62,216*h0,16,'#f6c959',5);c.restore()
c.textAlign='left'
c.fillStyle='#141414';c.font='800 26px "PingFang SC"';c.fillText('手绘草图 · 场景记录',66,74)
c.fillStyle='#6b6254';c.font='600 11px "Menlo"';c.fillText('SKETCHBOOK LOG // INK + WATERCOLOR WASH',66,94)
c.textAlign='center'
box(764,48,124,28,'rgba(226,59,46,.12)',14)
text('手绘讲解 · X1',826,67,12,'#e23b2e','PingFang SC',700)
// Watercolor washes blooming after ink outline progress
const washA=phase(1.9,3.3),washB=phase(2.5,3.9)
c.save();c.globalAlpha=.68*washA
shade(330,210,165,'#93c5fd66');shade(725,215,120,'#86efac66')
path('M186 242L376 112L566 242Z','#f3a89a')
box(224,242,304,154,'#fbf6e8',2)
box(274,274,64,54,'#fde68a',2);box(428,288,58,108,'#d6b28d',2)
c.restore()
c.save();c.globalAlpha=.74*washB
path('M76 396Q360 384 630 398T884 392L884 448L76 448Z','#dce7c9')
path('M456 396Q442 426 516 446L612 446Q516 420 492 396Z','#e7d7b8')
many(9,(i,a,b)=>dot(718+(a-.5)*112,248+(b-.5)*74,18+a*18,'rgba(92,158,112,.45)'))
c.restore()
// Hand-drawn ink strokes with animated marker tip
const fgCol='#1b1b1b',redCol='#e23b2e'
stroke('M92 396Q480 389 868 396',phase(.1,1.1),fgCol,3.4,false)
stroke('M224 396V242L376 112L528 242V396',phase(.4,2.1),fgCol,3.8,true)
stroke('M186 246L376 106L566 246',phase(1.3,2.3),fgCol,4.2,false)
stroke('M274 274H338V328H274ZM306 274V328M274 301H338',phase(1.9,2.9),fgCol,2.8,false)
stroke('M428 396V288H486V396',phase(2.2,3.1),fgCol,3,false)
stroke('M718 396Q708 338 722 272M716 338L676 300M720 326L764 294',phase(2.4,3.5),fgCol,3.8,true)
// Editorial red annotation arrows & callout tags
stroke('M556 154Q604 142 642 158M632 149L644 159L629 165',phase(3.1,4.0),redCol,2.6,false)
stroke('M204 316Q158 310 132 288',phase(3.3,4.2),redCol,2.6,false)
c.save();c.globalAlpha=phase(3.4,4.3)
c.textAlign='left'
c.fillStyle=redCol;c.font='700 15px "PingFang SC"';c.fillText('坡屋顶留白构图',652,163)
c.fillStyle='#57534e';c.font='500 12px "PingFang SC"';c.fillText('先落主轮廓，再叠淡彩',652,182)
c.textAlign='center'
text('暖光窗格',132,276,14,redCol,'PingFang SC',700)
c.restore()
// Sketchbook bottom pen resting on desk margin
box(616,464,196,12,'#262626',6);path('M812 464L834 470L812 476Z','#e7d2aa');path('M828 468L834 470L828 472Z','#141414')
box(616,464,28,12,redCol,[6,0,0,6])
noise(900,'rgba(72,56,36,.06)')
```

### X2 · 品牌动态图形

```json
{"parts":["brush","paper"],"events":["暗色片头舞台与标尺光环展开","四瓣品牌几何叶片旋合锁位","频道主标与副标锐利定格"]}
```

```js
bg('#0c111b')
// Ambient broadcast studio depth glow & fine grid
shade(480,224,330,'#243b6b66');shade(480,224,180,'#e23b2e33')
for(let x=96;x<=864;x+=96)line(x,44,x,496,'rgba(244,236,214,.04)',1)
for(let y=72;y<=468;y+=72)line(48,y,912,y,'rgba(244,236,214,.04)',1)
// Corner broadcast viewfinder brackets
;[[44,38,1,1],[916,38,-1,1],[44,502,1,-1],[916,502,-1,-1]].forEach(([x,y,dx,dy])=>{
 line(x,y,x+22*dx,y,'rgba(244,236,214,.32)',2);line(x,y,x,y+22*dy,'rgba(244,236,214,.32)',2)
})
// Subtle orbit ticks behind logo
const intro=phase(0,1.6),lock=phase(1.1,3.2)
ring(480,218,142*intro,'rgba(244,236,214,.14)',1.5)
ring(480,218,166*intro,'rgba(244,236,214,.08)',1,time*.4,time*.4+pi*1.35)
burst(480,218,36,148,7,'rgba(244,236,214,.18)',1.2,time*.08)
// 4-blade kinetic brand aperture folding smoothly into lock position
const rot=(1-lock)*pi*1.15+sin(time*.8)*.03
const bladeCols=['#f4ecd6','#e23b2e','#f5c451','#38bdf8']
local(480,218,rot,()=>{
 many(4,i=>local(0,0,i*pi/2,()=>{
  const spread=46*(1-lock)+8,len=76+52*(1-lock*.35)
  c.save();c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=18;c.shadowOffsetY=6
  box(spread,spread,len,46,bladeCols[i],23)
  c.restore()
  // Crisp highlight notch inside each blade
  box(spread+14,spread+14,len-28,6,'rgba(255,255,255,.28)',3)
 }))
 // Core aperture ring
 dot(0,0,28,'#0c111b');ring(0,0,28,'#f4ecd6',2.5);dot(0,0,8,'#e23b2e')
})
// Brand lockup wordmark & tracked subtitle
const fTxt=phase(2.2,3.4),fSub=phase(2.8,3.9)
c.save();c.globalAlpha=fTxt
text('F O L D   S T U D I O',480,418+(1-fTxt)*22,42,'#f4ecd6','Helvetica Neue',800)
c.restore()
c.save();c.globalAlpha=fSub
line(332,438,628,438,'rgba(244,236,214,.25)',1)
box(442,436,76*fSub,4,'#e23b2e',2)
text('CHANNEL IDENT  ·  MOTION GRAPHICS  ·  02',480,466,13,'rgba(244,236,214,.68)','Menlo',600)
c.restore()
// Top-left & top-right broadcast metadata
c.textAlign='left';c.fillStyle='rgba(244,236,214,.55)';c.font='600 11px "Menlo"';c.fillText('IDENT // 16:9 MASTER',64,62)
c.textAlign='right';c.fillText('CH.02 · LIVE',896,62);c.textAlign='center'
```

### X3 · 沙画

```json
{"parts":["brush","paper","stroke"],"events":["暖金背光沙台点亮与细沙漫铺","指尖推沙勾勒月拱与回望轮廓","光影字幕浮现与微尘轻扬"]}
```

```js
// Backlit amber sand-art light table
bg(grad('#c98133','#874619'))
shade(480,248,370,'#ffe194cc')
shade(480,256,210,'#fff3c499')
// Subtle wooden light-table outer vignette frame
frameBox(24,22,912,496,'rgba(56,26,10,.35)',12)
// Procedural multi-layer sand grains forming warm sculpted dunes
const drift=phase(0,3.2)
many(2600,(i,x,y)=>{
 const ang=pi*2*x,rad=(90+240*y)*(.88+.12*sin(ang*3+1))
 const px=480+cos(ang)*rad*1.48,py=268+sin(ang)*rad*.88+16*sin(x*14)
 const dark=y>.46&&Math.abs(px-480)>125-y*70
 dot(px,py,1.1+rand(i+9)*1.7,dark?'rgba(74,34,12,.52)':'rgba(130,68,24,.34)')
})
// Lower sculpted sand ridge silhouette
path('M0 420Q220 358 480 398Q730 434 960 368L960 540L0 540Z','rgba(78,36,13,.86)')
path('M0 448Q280 412 520 438Q760 462 960 416L960 540L0 540Z','rgba(48,21,8,.92)')
// Swept backlit sand illustration: glowing crescent moon, arch bridge & two standing figures
const p1=phase(.2,2.4),p2=phase(1.4,3.6),p3=phase(2.4,4.2)
c.save();c.shadowColor='#ffe6a3';c.shadowBlur=22
stroke('M332 372Q232 162 480 144Q728 162 628 372',p1,'#ffe08a',18,false)
stroke('M272 378Q480 286 688 378',p2,'#ffd269',12,false)
stroke('M392 346V268M568 346V268M358 292Q480 238 602 292',p2,'#ffdf8e',5,false)
c.restore()
// Fine dark sand silhouette details sculpted inside the lit clearing
c.save();c.globalAlpha=p3
dot(480,192,28,'rgba(255,246,208,.92)');dot(492,186,23,'#c98133')
// Two tiny quiet silhouettes on the bridge
dot(454,282,6,'#52240d');box(448,288,12,26,'#52240d',4)
dot(498,285,5.5,'#52240d');box(493,291,10,23,'#52240d',4)
// Floating golden dust motes rising softly
many(36,(i,a,b)=>{
 const mx=120+a*720,my=380-((b*260+time*18*(.5+a))%320)
 dot(mx+sin(time+i)*8,my,1.4+a*1.8,'rgba(255,241,194,.62)')
})
c.restore()
// Quiet reflective typography at bottom sand bar
const fT=phase(2.8,4.1)
c.save();c.globalAlpha=fT
text('光 影 里 的 旧 时 光',480,470,30,'#fff4dc','PingFang SC',700)
text('SAND PAINTING  ·  MEMORY & EMOTION',480,500,11,'rgba(255,224,148,.72)','Menlo',600)
c.restore()
noise(800,'rgba(255,236,184,.08)')
```

### X4 · 歌词 MV

```json
{"parts":["brush","paper"],"events":["暮紫氛围舞台与律动声谱铺开","核心金句歌词随节拍逐字点亮","进度条与双语字幕平稳呼吸"]}
```

```js
bg(grad('#23102b','#100817'))
// Warm rose-magenta & amber stage bokeh glows
shade(260,180,290,'#b8326a55');shade(710,310,270,'#e23b2e44')
many(16,(i,a,b)=>dot(80+a*800+sin(time*.5+i)*14,70+b*320,8+a*18,'rgba(255,196,214,.05)'))
// Top minimal track header
c.textAlign='left'
c.fillStyle='rgba(244,236,214,.58)';c.font='600 11px "Menlo"';c.fillText('NOW PLAYING  //  TRACK 04 · MIDNIGHT ECHO',64,56)
box(804,40,92,24,'rgba(226,59,46,.22)',12)
c.textAlign='center';text('LYRIC MV',850,56,11,'#fca5a5','Menlo',700)
// Reactive 32-bar audio spectrum visualizer with subtle reflections
const barCount=32,bw=16,gap=10,startX=480-(barCount*(bw+gap)-gap)/2
for(let i=0;i<barCount;i++){
 const env=sin((i/(barCount-1))*pi)
 const amp=(26+84*env)*(.42+.58*Math.abs(sin(time*3.8+i*.47)+.35*cos(time*2.1-i*.31)))
 const bx=startX+i*(bw+gap)
 box(bx,430-amp,bw,amp,i%5===0?'rgba(226,59,46,.65)':'rgba(249,156,170,.36)',4)
 box(bx,430-amp-6,bw,3,'#f4ecd6',1.5)
 box(bx,434,bw,amp*.22,'rgba(249,156,170,.12)',3)
}
// Staggered lyric stack: previous (dim) -> active hero karaoke sweep -> next (dim)
const beatIdx=Math.min(2,Math.floor(time/1.75))
const lines=[
 {zh:'穿过长夜的风，听见心跳节拍',en:'THROUGH THE QUIET NIGHT WE HEAR THE BEAT'},
 {zh:'风起云开，天亮之前别回头',en:'CLOUDS BREAK APART BEFORE THE MORNING LIGHT'},
 {zh:'把这一刻写进旋律，永远发光',en:'WRITE THIS MOMENT INTO THE MELODY FOREVER'},
]
const prevL=lines[Math.max(0,beatIdx-1)],currL=lines[beatIdx],nextL=lines[Math.min(2,beatIdx+1)]
c.save();c.globalAlpha=.28
if(beatIdx>0)text(prevL.zh,480,148,22,'#f4ecd6','PingFang SC',600)
c.restore()
// Hero active lyric with glowing karaoke fill sweep
const segP=clamp((time-beatIdx*1.75)/1.45)
text(currL.zh,480,236,46,'rgba(244,236,214,.24)','PingFang SC',800)
c.save()
c.beginPath();c.rect(72,182,816*segP,78);c.clip()
c.shadowColor='#f43f5e';c.shadowBlur=24
text(currL.zh,480,236,46,'#f4ecd6','PingFang SC',800)
c.restore()
// Active English lyric subtitle
text(currL.en,480,278,12,'rgba(249,156,170,.85)','Menlo',600)
// Next upcoming lyric line
if(beatIdx<2){c.save();c.globalAlpha=.34;text(nextL.zh,480,330,22,'#f4ecd6','PingFang SC',600);c.restore()}
// Bottom playback progress scrubber
box(160,478,640,4,'rgba(244,236,214,.18)',2)
box(160,478,640*(.22+.65*u),4,'#e23b2e',2)
dot(160+640*(.22+.65*u),480,6,'#f4ecd6')
c.textAlign='left';c.fillStyle='rgba(244,236,214,.55)';c.font='600 11px "Menlo"';c.fillText('01:4'+Math.floor(time),160,502)
c.textAlign='right';c.fillText('03:28',800,502);c.textAlign='center'
```

### X5 · 卡点素材剪辑

```json
{"parts":["brush","paper"],"events":["0.75秒强节拍硬切与画面弹射","人像、跑车、花卉与夜景轮番卡点","底部鼓点波形与切镜编号同步推进"]}
```

```js
// 80 BPM / 0.75s rhythmic beat-synced montage cuts
const beatLen=.75,beat=Math.floor(time/beatLen),bf=(time%beatLen)/beatLen
const punch=1+.11*(1-ease(bf*3.4))
const themes=[
 {bg:'#f4ecd6',fg:'#141414',acc:'#e23b2e',tag:'SHOT A · 人物特写'},
 {bg:'#e23b2e',fg:'#f4ecd6',acc:'#f5c451',tag:'SHOT B · 极速转场'},
 {bg:'#f5c451',fg:'#141414',acc:'#1d3557',tag:'SHOT C · 视觉定格'},
 {bg:'#162236',fg:'#f4ecd6',acc:'#e23b2e',tag:'SHOT D · 霓虹夜幕'},
]
const th=themes[beat%4]
bg(th.bg)
// Punch-zoomed hero cut graphic per beat
local(480,256,(beat%2?1:-1)*.04*(1-bf),()=>{
 c.scale(punch,punch)
 if(beat%4===0){
  // Pop-art editorial portrait card
  burst(0,0,24,112,180,'rgba(226,59,46,.14)',6,time*.3)
  dot(0,0,152,'#e23b2e')
  portrait(0,22,1.12,'#1d3557','#f4ecd6','#141414')
 }else if(beat%4===1){
  // Speed-line retro coupe cutaway
  many(14,i=>box(-440+((i*110+time*720)%880),-140+i*20,120+i*8,4,'rgba(244,236,214,.28)',2))
  box(-380,68,760,6,'#141414',3)
  car(-14+38*ease(bf),68,2.25,'#f5c451')
 }else if(beat%4===2){
  // Bold poster floral kinetic stamp
  ring(0,0,176,'#141414',4);ring(0,0,152,'#e23b2e',2)
  flower(0,0,136,8,'#e23b2e','#141414',time*1.2)
  dot(0,0,28,'#f4ecd6')
 }else{
  // Night skyline flash frame
  shade(0,-40,240,'#e23b2e77')
  local(-480,-256,0,()=>city(410,'#0b111e','#f5c451',beat*45))
  ring(0,-30,118,'#f4ecd6',3)
 }
})
// Subtle white beat-hit flash on first 10% of each beat
if(bf<.12){c.save();c.globalAlpha=(.12-bf)*2.4;bg('#ffffff');c.restore()}
// Top-left cut index & top-right BPM indicator
box(38,32,196,34,th.fg,6)
text(th.tag,136,54,13,th.bg,'PingFang SC',800)
box(796,32,126,34,th.acc,6)
text('CUT 0'+(beat+1)+' // 80BPM',859,54,12,beat%4===2?'#f4ecd6':'#141414','Menlo',800)
// Bottom rhythmic beat timeline strip
box(0,456,960,84,'#141414')
many(8,i=>{
 const bx=48+i*110,active=i===beat%8,passed=i<beat%8
 box(bx,478,96,24,active?'#e23b2e':passed?'#f4ecd6':'rgba(244,236,214,.16)',5)
 text('B0'+(i+1),bx+48,494,11,active?'#f4ecd6':passed?'#141414':'rgba(244,236,214,.5)','Menlo',800)
})
// Beat pulse progress line
box(48,514,864*clamp(u),4,'#e23b2e',2)
```

### X6 · 界面形变

```json
{"parts":["brush","paper"],"events":["胶囊按钮微光聚焦与指针点击","容器平滑弹簧形变为通知中心面板","三级消息卡片与状态开关顺次展开"]}
```

```js
bg(grad('#e3eaf4','#cbd7e6'))
// Subtle precision UI dot grid
for(let x=48;x<=912;x+=36)for(let y=48;y<=492;y+=36)dot(x,y,1,'rgba(20,32,56,.09)')
// Smooth spring-like morph factor (pill -> full dashboard card)
const rawM=phase(.65,2.45),m=clamp(rawM+sin(rawM*pi)*.05)
const w=248+432*m,h=68+324*m,x=480-w/2,y=270-h/2,rad=34-16*m
// Soft elevated container shadow & surface
c.save();c.shadowColor='rgba(15,23,42,.2)';c.shadowBlur=34;c.shadowOffsetY=14
box(x,y,w,h,'#182234',rad)
c.restore()
// Subtle top glass rim highlight
c.save();c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=1.5
c.beginPath();c.roundRect(x+.75,y+.75,w-1.5,h-1.5,rad);c.stroke();c.restore()
// Collapsed Pill State (fades cleanly as card expands)
if(m<.7){
 c.save();c.globalAlpha=clamp(1-m*2.2)
 dot(x+38,y+h/2,12,'#e23b2e')
 text('3',x+38,y+h/2+4,12,'#fff','Menlo',800)
 text('展开通知中心',494,y+h/2+6,20,'#f4ecd6','PingFang SC',700)
 c.restore()
}
// Expanded Interactive Tool Panel State
if(m>.2){
 const fPanel=phase(1.5,2.7)
 c.save();c.beginPath();c.roundRect(x,y,w,h,rad);c.clip()
 // Header bar
 c.globalAlpha=fPanel
 box(x,y,w,64,'#223049')
 c.textAlign='left'
 c.fillStyle='#f4ecd6';c.font='800 20px "PingFang SC"';c.fillText('智能工作台 · 通知中心',x+28,y+39)
 box(x+w-128,y+19,102,26,'rgba(226,59,46,.22)',13)
 c.textAlign='center';text('3 条新动态',x+w-77,y+36,11,'#fca5a5','PingFang SC',700)
 // 3 staggered interactive notification rows
 const rows=[
  {tag:'RENDER',title:'成片渲染完成 · 4K 60fps',sub:'导出耗时 14.2 秒 · 字幕已自动封装',col:'#22c55e',d:1.85},
  {tag:'AGENT',title:'口误精剪审核已通过',sub:'自动清理 11 处气口与重复词，零残余',col:'#38bdf8',d:2.25},
  {tag:'SYNC',title:'MCP 外部客户端已同步画布',sub:'双向工程状态一致 · 可随时续接编辑',col:'#f59e0b',d:2.65},
 ]
 rows.forEach((r,idx)=>{
  const rf=phase(r.d,r.d+.75),ry=y+84+idx*88+(1-rf)*18
  c.save();c.globalAlpha=rf
  box(x+24,ry,w-48,74,'rgba(255,255,255,.06)',12)
  box(x+38,ry+18,62,22,r.col,6)
  c.textAlign='center';text(r.tag,x+69,ry+33,10,'#0f172a','Menlo',800)
  c.textAlign='left'
  c.fillStyle='#f8fafc';c.font='700 16px "PingFang SC"';c.fillText(r.title,x+114,ry+32)
  c.fillStyle='#94a3b8';c.font='500 12px "PingFang SC"';c.fillText(r.sub,x+114,ry+54)
  // Animated toggle switch on right
  const on=idx<2?1:phase(3.2,3.8)
  box(x+w-88,ry+25,44,24,on>.5?'#22c55e':'#475569',12)
  dot(x+w-76+20*on,ry+37,9,'#ffffff')
  c.restore()
 })
 // Bottom status footer
 c.globalAlpha=phase(2.8,3.6)
 line(x+24,y+h-44,x+w-24,y+h-44,'rgba(255,255,255,.08)',1)
 c.textAlign='left';c.fillStyle='#94a3b8';c.font='600 11px "Menlo"';c.fillText('SPRING MORPH · EASE-OUT CUBIC · 60FPS',x+28,y+h-18)
 c.textAlign='center'
 c.restore()
}
// Animated cursor click ripple before morph triggers
const cMove=phase(.05,.65),cClick=phase(.5,.85)
if(time<1.4){
 const cx=630-130*cMove,cy=360-85*cMove
 if(cClick>0&&cClick<1){c.save();c.globalAlpha=1-cClick;ring(498,274,10+34*cClick,'#e23b2e',2.5);c.restore()}
 c.save();c.globalAlpha=1-phase(.95,1.35)
 path('M'+cx+' '+cy+'L'+(cx+16)+' '+(cy+12)+'L'+(cx+8)+' '+(cy+14)+'L'+(cx+12)+' '+(cy+24)+'L'+(cx+8)+' '+(cy+25)+'L'+(cx+4)+' '+(cy+16)+'L'+cx+' '+(cy+20)+'Z','#141414')
 c.restore()
}
```

### X8 · 手账剪贴本

```json
{"parts":["brush","paper","stroke"],"events":["亚麻桌面摊开活页手账本","拍立得照片与和纸胶带贴合入页","三个月里程碑笔记与红笔划线完成"]}
```

```js
bg('#b5c3a8')
// Subtle woven linen desk texture
for(let x=0;x<960;x+=12)line(x,0,x,540,'rgba(255,255,255,.06)',1)
for(let y=0;y<540;y+=12)line(0,y,960,y,'rgba(28,40,26,.04)',1)
// Open ring-bound scrapbook spread
const open=phase(0,1.1)
local(480,274,.025*(1-open)+.012,()=>{
 page(0,0,768,448,0,'#f8f3e6')
 // Subtle dot-grid pages & center spine shadow
 for(let px=-344;px<=344;px+=24)for(let py=-188;py<=188;py+=24)dot(px,py,1,'rgba(82,72,56,.16)')
 box(-14,-224,28,448,'rgba(28,24,18,.07)')
 line(0,-224,0,224,'rgba(28,24,18,.22)',1.5)
 // Binder rings along center spine
 for(let r=-170;r<=170;r+=68){
  box(-16,r-5,32,10,'#3b3b3b',5);box(-12,r-2,24,3,'#9ca3af',1.5)
 }
 // Left page: tilted Polaroid snapshot pinned with washi tape
 const fPhoto=phase(.5,1.65)
 local(-188,-16,-.14+.04*fPhoto,()=>{
  c.save();c.globalAlpha=fPhoto
  photo(0,0,206,194,0,()=>{
   bg(grad('#f9d89c','#e8a56f'))
   hills(108,24,1.2,'#6e9468')
   flower(0,-14,68,7,'#fff4dc','#e23b2e',time*.22)
  })
  text('春末散步 · 05.12',0,104,13,'#57534e','PingFang SC',600)
  // Translucent ochre washi tape on top corners
  local(-64,-108,-.32,()=>box(-42,-12,84,24,'rgba(233,184,119,.82)',2))
  local(68,-104,.28,()=>box(-38,-11,76,22,'rgba(226,59,46,.52)',2))
  c.restore()
 })
 // Left bottom vintage ticket stub collage
 const fStub=phase(1.5,2.4)
 local(-188,154,.04,()=>{
  c.save();c.globalAlpha=fStub
  box(-112,-34,224,68,'#ebe0c9',4);frameBox(-104,-26,208,52,'rgba(20,20,20,.25)',1.2)
  text('季度记录券  ·  NO.03',0,-4,13,'#141414','PingFang SC',800)
  text('MAR — MAY · 90 DAYS LOG',0,16,10,'#78716c','Menlo',600)
  c.restore()
 })
 // Right page: 3-month milestone journal entries
 c.textAlign='left'
 const fHdr=phase(.8,1.7)
 c.save();c.globalAlpha=fHdr
 box(42,-168,268*fHdr,16,'rgba(250,204,21,.42)',4)
 c.fillStyle='#141414';c.font='800 28px "PingFang SC"';c.fillText('记录这三个月',44,-152)
 c.fillStyle='#78716c';c.font='600 11px "Menlo"';c.fillText('SPRING SCRAPBOOK · 3-MONTH JOURNAL',44,-128)
 c.restore()
 const notes=[
  {m:'三月',t:'搭好第一个作品骨架',s:'每天坚持写 30 分钟草稿',y:-66,d:1.3},
  {m:'四月',t:'反复打磨镜头与节奏',s:'删掉多余特效，留住好故事',y:16,d:2.0},
  {m:'五月',t:'完整发布并收到反馈',s:'把零散想法串成了作品集',y:98,d:2.7},
 ]
 notes.forEach((n,i)=>{
  const nf=phase(n.d,n.d+.75)
  c.save();c.globalAlpha=nf
  box(44,n.y-20,52,24,i===2?'#e23b2e':'#141414',6)
  c.textAlign='center';text(n.m,70,n.y-3,12,'#f8f3e6','PingFang SC',700)
  c.textAlign='left'
  c.fillStyle='#141414';c.font='700 17px "PingFang SC"';c.fillText(n.t,108,n.y-3)
  c.fillStyle='#6b6254';c.font='500 12px "PingFang SC"';c.fillText(n.s,108,n.y+18)
  c.restore()
 })
 // Hand-drawn crimson circle & underline on final note
 stroke('M38 74Q70 58 104 76Q102 104 68 104Q36 102 38 74',phase(3.2,4.0),'#e23b2e',2.4,false)
 stroke('M108 124Q198 118 298 125',phase(3.5,4.4),'#e23b2e',2.6,false)
 c.textAlign='center'
})
noise(900,'rgba(72,58,38,.06)')
```

### X9 · 撕纸拼贴

```json
{"parts":["brush","paper"],"events":["底层旧城暖橙海报率先定调","毛边撕纸沿斜线撕开并投影","拼贴人物与红色胶带碎屑层层拼合"]}
```

```js
// Bottom archival city-poster layer
bg('#e6b384')
hatch('rgba(20,20,20,.05)',-.35,14)
city(422,'#1e2430','#f5c451',-30*u)
c.textAlign='right'
c.fillStyle='rgba(20,20,20,.26)';c.font='800 54px "Helvetica Neue"';c.fillText('MEMORY',918,118)
c.fillStyle='rgba(20,20,20,.55)';c.font='700 13px "Menlo"';c.fillText('LAYER 01 // ARCHIVE SKYLINE',918,144)
c.textAlign='center'
// Animated jagged torn-paper edge sweeping left-to-right (settles at x=648 by t=3.8s)
const tearP=phase(.2,3.7),edgeX=164+484*tearP
function buildTearPath(offsetX){
 c.beginPath();c.moveTo(-20,-20)
 for(let j=0;j<=68;j++){
  const py=-10+j*8.3,jag=(rand(j*3.1)-.5)*28+sin(j*.55)*10
  c.lineTo(offsetX+jag,py)
 }
 c.lineTo(-20,560);c.closePath()
}
// Soft drop-shadow cast by torn paper onto city layer
c.save();c.translate(10,4);buildTearPath(edgeX);c.fillStyle='rgba(20,16,12,.28)';c.fill();c.restore()
// White fibrous torn rim exposed slightly ahead of paper face
c.save();buildTearPath(edgeX+9);c.fillStyle='#fbf7ee';c.fill();c.restore()
// Clipped foreground textured paper collage layer
c.save()
buildTearPath(edgeX)
c.fillStyle='#f4ecd6';c.fill();c.clip()
for(let y=24;y<540;y+=28)line(0,y,960,y,'rgba(20,20,20,.05)',1)
// Geometric red & cobalt collage cutouts behind portrait
local(230,192,-.12,()=>box(-120,-86,240,172,'#e23b2e',2))
local(424,366,.08,()=>box(-140,-72,280,144,'#1d3557',2))
// Stylized paper-cut portrait
portrait(326,282,1.18,'#263852','#f4d4b8','#141414')
// Collage headline strips
local(226,88,-.03,()=>{box(-168,-26,336,52,'#141414',2);text('拼 凑 记 忆 的 碎 片',0,9,24,'#f4ecd6','PingFang SC',800)})
local(468,452,.03,()=>{box(-132,-22,264,44,'#f5c451',2);text('TORN COLLAGE · 09',0,6,14,'#141414','Menlo',800)})
// Red kraft tape & scrap stamps
local(124,132,-.36,()=>box(-46,-12,92,24,'rgba(226,59,46,.82)',1))
local(504,218,.24,()=>box(-42,-11,84,22,'rgba(245,196,81,.85)',1))
c.restore()
// Floating detached paper scrap hovering near tear edge
const scrapP=phase(1.8,3.8)
local(edgeX+122,268+sin(time*2)*8,.18-.08*scrapP,()=>{
 c.save();c.globalAlpha=scrapP;c.shadowColor='rgba(20,16,12,.25)';c.shadowBlur=16;c.shadowOffsetY=6
 box(-74,-52,148,104,'#f4ecd6',2);c.restore()
 c.save();c.globalAlpha=scrapP
 box(-62,-38,124,18,'#e23b2e',2)
 text('碎片 #09',0,-25,11,'#f4ecd6','PingFang SC',700)
 text('旧时光重新拼接',0,14,15,'#141414','PingFang SC',700)
 text('CUT & PASTE',0,36,10,'#78716c','Menlo',600)
 c.restore()
})
noise(900,'rgba(40,28,16,.06)')
```

### X10 · 粒子

```json
{"parts":["brush","paper"],"events":["深空星云微光展开粒子引力场","720颗流体粒子沿玫瑰吸引子旋舞","星轨连线与氛围标题轻柔浮现"]}
```

```js
bg('#070b14')
// Deep atmospheric nebula glows
shade(480,262,360,'#1e3a8a66');shade(360,230,220,'#e23b2e33');shade(610,290,210,'#f5c4512a')
// Subtle orbital field rings
ring(480,264,112,'rgba(244,236,214,.06)',1)
ring(480,264,208,'rgba(244,236,214,.05)',1)
// Harmonic flow-field particle attractor (720 particles)
const spread=phase(0,1.6),pts=[]
many(720,(i,x,y)=>{
 const ang=pi*2*x+time*(.32+y*.52)
 const waveR=118+74*cos(ang*3+time*.85)+26*sin(ang*5-time*.6)
 const r=waveR*(.48+y*.76)*(.35+.65*spread)
 const px=480+1.52*r*cos(ang),py=262+.92*r*sin(ang)
 const sz=.8+y*2.4,alpha=(.28+.65*y)*spread
 const col=i%7===0?'rgba(226,59,46,'+alpha+')':i%3===0?'rgba(245,196,81,'+alpha+')':'rgba(244,236,214,'+alpha+')'
 dot(px,py,sz,col)
 if(i<28)pts.push([px,py])
})
// Subtle constellation filaments connecting hero particles
c.save();c.strokeStyle='rgba(244,236,214,.11)';c.lineWidth=1
for(let i=0;i<pts.length;i++){
 for(let j=i+1;j<pts.length;j++){
  const dx=pts[i][0]-pts[j][0],dy=pts[i][1]-pts[j][1]
  if(dx*dx+dy*dy<15000){c.beginPath();c.moveTo(pts[i][0],pts[i][1]);c.lineTo(pts[j][0],pts[j][1]);c.stroke()}
 }
}
c.restore()
// Luminous central core pulse
const pulse=1+.08*sin(time*3.2)
shade(480,262,56*pulse,'#f4ecd666');dot(480,262,5,'#f4ecd6')
// Minimal atmospheric corner telemetry & center subtitle
const fTxt=phase(1.6,3.0)
c.save();c.globalAlpha=fTxt
text('PARTICLE HARMONICS',480,458,20,'#f4ecd6','Helvetica Neue',700)
text('720 PARTICLES  ·  ATTRACTOR FIELD  ·  AMBIENT',480,484,11,'rgba(244,236,214,.55)','Menlo',600)
c.restore()
c.textAlign='left';c.fillStyle='rgba(244,236,214,.42)';c.font='600 11px "Menlo"';c.fillText('FIELD // 010',48,46)
c.textAlign='right';c.fillText('FPS 30 · SYNC',912,46);c.textAlign='center'
```

### X11 · 翻牌显示板

```json
{"parts":["brush","paper"],"events":["航站楼黑铝机械翻牌箱体亮起","七联大号字母依次机械翻转锁字","航班状态栏绿灯闪烁完成播报"]}
```

```js
bg('#d5d1c6')
// Subtle architectural travertine wall lines
for(let y=54;y<540;y+=54)line(0,y,960,y,'rgba(20,20,20,.05)',1)
// Matte charcoal Solari split-flap housing with drop shadow
c.save();c.shadowColor='rgba(12,16,24,.36)';c.shadowBlur=32;c.shadowOffsetY=12
box(56,66,848,408,'#171a21',16)
c.restore()
box(68,78,824,384,'#0e1015',10)
// Top departure board header bar
c.textAlign='left'
c.fillStyle='#f5c451';c.font='800 18px "Menlo"';c.fillText('DEPARTURES  //  航班动态',96,118)
dot(846,112,6,Math.floor(time*3)%2?'#22c55e':'#14532d')
c.textAlign='right';c.fillStyle='#cbd5e1';c.font='700 15px "Menlo"';c.fillText('GATE 04  ·  14:35',830,118)
c.textAlign='center'
line(92,136,868,136,'rgba(255,255,255,.1)',1.5)
// Primary 7-unit mechanical split-flap letters ("AIRPORT")
const word='AIRPORT',alphaStr='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
many(7,i=>{
 const prog=clamp((time-.2-i*.28)/2.2),flips=Math.floor(prog*7),frac=(prog*7)%1
 const targetIdx=alphaStr.indexOf(word[i])
 const ch=prog>=1?word[i]:alphaStr[(targetIdx+7-flips)%26]
 const fx=104+i*109,fy=158,fw=96,fh=148
 // Flap housing & recessed dark slot
 box(fx,fy,fw,fh,'#1f242f',8)
 box(fx+2,fy+2,fw-4,fh/2-3,'#272d3a',[6,6,0,0])
 box(fx+2,fy+fh/2+1,fw-4,fh/2-3,'#1b202a',[0,0,6,6])
 // Flipping vertical scale animation
 const sy=prog>=1?1:Math.max(.08,Math.abs(cos(frac*pi)))
 local(fx+fw/2,fy+fh/2,0,()=>{
  c.scale(1,sy)
  text(ch,0,28,74,'#f4ecd6','Menlo',800)
 })
 // Horizontal split-flap mechanical hinge bar & side pins
 line(fx,fy+fh/2,fx+fw,fy+fh/2,'#07090d',4)
 box(fx-2,fy+fh/2-6,5,12,'#475569',2);box(fx+fw-3,fy+fh/2-6,5,12,'#475569',2)
})
// Secondary flight status schedule rows (smaller split-flap strip aesthetic)
const flights=[
 {code:'CA 981',dest:'TOKYO HND',tm:'08:40',st:'BOARDING',col:'#22c55e',d:2.1},
 {code:'MU 512',dest:'SHANGHAI',tm:'09:15',st:'ON TIME',col:'#f5c451',d:2.6},
]
flights.forEach((fl,idx)=>{
 const rf=phase(fl.d,fl.d+.8),ry=334+idx*54
 c.save();c.globalAlpha=rf
 box(104,ry,752,40,'#1b202a',6)
 line(104,ry+20,856,ry+20,'rgba(0,0,0,.45)',1.5)
 c.textAlign='left'
 c.fillStyle='#f5c451';c.font='700 16px "Menlo"';c.fillText(fl.code,124,ry+26)
 c.fillStyle='#f4ecd6';c.font='700 16px "Menlo"';c.fillText(fl.dest,262,ry+26)
 c.fillStyle='#cbd5e1';c.font='700 16px "Menlo"';c.fillText(fl.tm,512,ry+26)
 box(696,ry+7,140,26,fl.col,5)
 c.textAlign='center';text(fl.st,766,ry+25,13,'#0b111e','Menlo',800)
 c.restore()
})
```

### X12 · 霓虹灯牌

```json
{"parts":["brush","paper"],"events":["暗夜砖墙与未通电灯管支架现身","电流脉冲闪烁点亮洋红与电青霓虹","金句灯牌稳态发光并映出地面倒影"]}
```

```js
bg('#110a16')
// Subtle dark brick-wall masonry pattern
for(let r=0;r<15;r++){
 const y=r*36,off=(r%2)*44
 line(0,y,960,y,'rgba(255,255,255,.035)',1)
 for(let x=-44;x<1000;x+=88)line(x+off,y,x+off,y+36,'rgba(255,255,255,.03)',1)
}
// Wet pavement reflection band at bottom
box(0,446,960,94,'#09050c')
// Realistic ignition flicker (0..1.4s), then steady subtle electrical hum
const ign=time<1.35?(sin(time*42)>-.25&&time>.25?1:.18):(.94+.06*sin(time*17))
const pink='#ff2e88',cyan='#38f2ff'
// Ambient wall bounce glow cast by neon sign
c.save();c.globalAlpha=.85*ign
shade(480,248,340,'#ff2e8844');shade(480,256,220,'#38f2ff2c')
shade(480,486,250,'#ff2e8836')
c.restore()
// Dark mounting frame & steel brackets behind tubes
frameBox(176,104,608,274,'rgba(255,255,255,.08)',2)
;[[212,104],[748,104],[212,378],[748,378]].forEach(([bx,by])=>dot(bx,by,5,'#37263f'))
// Helper to draw authentic 3-pass glowing neon tube (outer aura + colored glass + hot white core)
function neon(fn,col,w){
 c.save();c.globalAlpha=ign;c.shadowColor=col;c.shadowBlur=32;fn(col,w+5);c.restore()
 c.save();c.globalAlpha=ign;c.shadowColor=col;c.shadowBlur=12;fn(col,w);c.restore()
 c.save();c.globalAlpha=.92*ign;fn('#fff5f9',Math.max(1.5,w*.34));c.restore()
}
// Outer rounded neon sign border (cyan) & inner accent ring (pink)
neon((col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.roundRect(194,120,572,242,36);c.stroke()},cyan,5.5)
neon((col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.roundRect(210,136,540,210,26);c.stroke()},pink,3.5)
// Hero glowing neon quote text ("保持热爱 · OPEN")
c.save();c.globalAlpha=ign
c.shadowColor=pink;c.shadowBlur=36;text('保 持 热 爱',480,236,76,pink,'PingFang SC',800)
c.shadowBlur=14;text('保 持 热 爱',480,236,76,'#fff1f7','PingFang SC',800)
c.shadowColor=cyan;c.shadowBlur=22;text('OPEN  24H  ·  NOCTURNE QUOTE',480,304,22,cyan,'Menlo',800)
c.shadowBlur=8;text('OPEN  24H  ·  NOCTURNE QUOTE',480,304,22,'#e8feff','Menlo',800)
c.restore()
// Decorative neon underline & corner pulse ticks
neon((col,w)=>line(316,326,644,326,col,w),pink,4)
many(5,i=>{
 const lit=i<=Math.floor((time*4)%5)
 dot(252+i*22,164,4,lit?cyan:'rgba(56,242,255,.2)')
 dot(708-i*22,164,4,lit?cyan:'rgba(56,242,255,.2)')
})
// Subtle wet-street reflection smear
c.save();c.globalAlpha=.24*ign
box(240,468,480,8,pink,4);box(310,486,340,6,cyan,3);box(370,504,220,4,pink,2)
c.restore()
```

### X13 · 16-bit 街机

```json
{"parts":["brush","paper","extras"],"events":["复古街机计分栏与星空背景点亮","像素外星编队推进与战机激光齐射","连击得分跳升与关卡横幅闪现"]}
```

```js
bg('#13102e')
// Crisp starfield scrolling downward
many(90,(i,a,b)=>{
 const sy=((b*540+time*(45+a*75))%540)
 box(a*960,sy,a>.7?3:2,a>.7?3:2,i%5===0?'#f5c451':'rgba(244,236,214,.65)')
})
// Parallax 16-bit stepped skyline silhouettes at bottom
for(let i=0;i<24;i++){
 const h=28+Math.floor(rand(i+3)*54)
 box(i*40,466-h,40,h,'#1e1a4a')
}
box(0,466,960,74,'#0d0a22')
line(0,466,960,466,'#38bdf8',3)
// Arcade HUD top bar
box(0,0,960,54,'#0a081c')
line(0,54,960,54,'#e23b2e',3)
const score=String(Math.floor(12400+time*6800)).padStart(6,'0')
c.textAlign='left'
c.fillStyle='#f5c451';c.font='800 18px "Menlo"';c.fillText('1UP  '+score,38,34)
c.textAlign='center'
text('HI-SCORE  099900',480,34,18,'#f4ecd6','Menlo',800)
c.textAlign='right'
c.fillStyle='#38bdf8';c.font='800 16px "Menlo"';c.fillText('STAGE 1-4',830,34)
c.textAlign='center'
// 3 pixel shield/heart lives
many(3,i=>box(854+i*24,18,16,16,'#e23b2e',2))
// Two rows of 16-bit pixel invaders marching across the screen
const marchX=sin(time*1.4)*58
many(7,i=>{
 const ix=206+i*92+marchX,iy=122+14*sin(time*3+i)
 pixel(ix,iy,4.2,'#f472b6','#f4ecd6')
})
many(5,i=>{
 const ix=298+i*92-marchX*.7,iy=198+12*cos(time*3.2+i)
 pixel(ix,iy,4.2,'#38bdf8','#f5c451')
})
// Player pixel starfighter tracking & firing laser bolts
const shipX=480+176*sin(time*1.65)
pixel(shipX,412,5.6,'#f4ecd6','#22c55e')
// Twin animated laser shots & hit-burst pixels
many(2,k=>{
 const cycle=(time*2.2+k*.5)%1,ly=376-cycle*254
 box(shipX-3,ly,6,22,'#f5c451',2)
 box(shipX-1,ly+2,2,18,'#ffffff',1)
 if(cycle>.86){
  const bx=shipX,by=126
  many(8,m=>{
   const a=m*pi/4,r=(cycle-.86)*220
   box(bx+cos(a)*r-3,by+sin(a)*r-3,6,6,m%2?'#f5c451':'#e23b2e')
  })
 }
})
// Bottom arcade status prompt & combo badge
const blink=Math.floor(time*3.2)%2
box(324,484,312,34,'#1d1742',6)
frameBox(324,484,312,34,'#f5c451',2)
text(blink?'READY PLAYER 01 · COMBO x4':'INSERT COIN · PRESS START',480,506,14,'#f5c451','Menlo',800)
// Crisp CRT pixel scanlines
for(let y=0;y<540;y+=4)line(0,y,960,y,'rgba(0,0,0,.16)',1)
```

### X14 · CRT 终端

```json
{"parts":["brush","paper"],"events":["绿磷CRT屏幕点亮与系统自检输出","AI代码任务日志与进度条逐行打印","扫描光带扫过与闪烁光标稳定待命"]}
```

```js
bg('#0c100e')
// Curved vintage CRT outer monitor bezel
box(26,20,908,500,'#1b211e',26)
box(42,34,876,472,'#041309',18)
c.save();c.beginPath();c.roundRect(42,34,876,472,18);c.clip()
// Soft green phosphor CRT center glow
shade(480,268,420,'#16653466')
// Terminal top status header bar
box(42,34,876,36,'rgba(34,197,94,.16)')
c.textAlign='left'
c.fillStyle='#6eff8c';c.font='700 13px "Menlo"';c.fillText('CUTROOM-OS v2.6  //  TTY01  //  AGENT RUNTIME',66,57)
c.textAlign='right';c.fillText('MEM 64%   GPU OK',894,57)
// Progressive terminal session log lines
const logs=[
 {t:'$ cutroom run --pipeline=code-video --fps=30',col:'#86efac',s:.05},
 {t:'[00:00.12] mount workspace  ->  /project/canvas-2d',col:'#4ade80',s:.55},
 {t:'[00:00.48] load model       ->  reasoning-v4 [128k ctx]',col:'#4ade80',s:1.05},
 {t:'[00:01.04] plan beats       ->  hook / proof / payoff (OK)',col:'#facc15',s:1.65},
 {t:'[00:02.10] compile scene    ->  180 frames verified [0 err]',col:'#4ade80',s:2.25},
 {t:'[00:03.40] export master    ->  out_1080p.mp4 (READY)',col:'#6eff8c',s:2.95},
]
c.shadowColor='#22c55e';c.shadowBlur=10
logs.forEach((ln,i)=>{
 const chars=Math.max(0,Math.floor((time-ln.s)*38))
 if(chars>0){
  c.textAlign='left';c.fillStyle=ln.col;c.font='600 17px "Menlo"'
  c.fillText(ln.t.slice(0,chars),68,112+i*42)
 }
})
// Real-time ASCII progress bar & summary telemetry
const prog=phase(1.8,4.1),filled=Math.floor(prog*28)
const barStr='['+'#'.repeat(filled)+'-'.repeat(28-filled)+']  '+Math.round(prog*100)+'%'
c.textAlign='left';c.fillStyle='#facc15';c.font='700 18px "Menlo"'
if(time>1.8)c.fillText('RENDER  '+barStr,68,382)
// Active prompt with blinking block cursor
const promptY=436
c.fillStyle='#6eff8c';c.font='700 18px "Menlo"';c.fillText('agent@cutroom:~$ ready_for_next_prompt',68,promptY)
if(Math.floor(time*2.6)%2)box(482,promptY-16,12,20,'#6eff8c',1)
c.shadowBlur=0
// Rolling phosphor refresh band & dense CRT scanlines
box(42,34+((time*92)%472),876,34,'rgba(110,255,140,.07)')
for(let y=34;y<506;y+=4)line(42,y,918,y,'rgba(0,0,0,.28)',1.2)
// Subtle glass corner specular reflection
path('M64 56Q240 42 420 50Q220 54 64 110Z','rgba(255,255,255,.04)')
c.restore()
// Hardware LED indicator on bottom bezel
dot(872,512,4,'#22c55e');c.textAlign='center'
```

### X15 · 热敏小票

```json
{"parts":["brush","paper"],"events":["热敏打印机出纸口亮灯启动","锯齿边缘账单小票逐行吐纸打印","合计红章与底部条形码清晰落定"]}
```

```js
bg(grad('#203843','#15252d'))
// Subtle matte countertop grid
for(let x=0;x<960;x+=48)line(x,0,x,540,'rgba(255,255,255,.03)',1)
// Overhead thermal printer machine chassis
c.save();c.shadowColor='rgba(0,0,0,.42)';c.shadowBlur=28;c.shadowOffsetY=10
box(208,24,544,96,'#171b22',18)
c.restore()
box(224,36,512,30,'#232a35',8)
dot(252,51,5,'#22c55e');dot(272,51,5,'#f5c451')
c.textAlign='right';c.fillStyle='#94a3b8';c.font='700 11px "Menlo"';c.fillText('THERMAL PRINT · 80MM',718,55)
c.textAlign='center'
// Dark metallic paper dispenser slot
box(264,84,432,16,'#090b0f',6)
// Animated receipt feeding downward from slot
const feed=phase(.15,3.85),hRec=64+356*feed,topY=92,botY=topY+hRec
c.save()
// Clip strictly below the dispenser slot
c.beginPath();c.rect(250,topY,460,440);c.clip()
// Receipt paper body with serrated zigzag bottom edge
c.save();c.shadowColor='rgba(0,0,0,.28)';c.shadowBlur=18;c.shadowOffsetY=6
c.beginPath();c.moveTo(286,topY);c.lineTo(674,topY);c.lineTo(674,botY-8)
for(let x=674;x>=286;x-=16)c.lineTo(x-8,botY+(x%32===0?0:-8))
c.closePath();c.fillStyle='#f8f4e8';c.fill();c.restore()
// Receipt printed contents anchored to bottom so it feeds out naturally
const baseY=botY-396
text('TIME LEDGER · 算一笔账',480,baseY+48,20,'#141414','PingFang SC',800)
text('ORDER #0428   2026-05-18   14:32',480,baseY+70,11,'#64748b','Menlo',600)
line(310,baseY+84,650,baseY+84,'#141414',1.2)
const items=[
 ['01  反复找素材','¥ 120.00'],
 ['02  手动对字幕','¥ 180.00'],
 ['03  废片返工成本','¥ 260.00'],
 ['04  AI 精剪提效','-¥ 420.00'],
]
items.forEach(([nm,val],i)=>{
 const ry=baseY+116+i*34
 c.textAlign='left';c.fillStyle='#1f2937';c.font='600 15px "PingFang SC"';c.fillText(nm,314,ry)
 c.textAlign='right';c.fillStyle=i===3?'#e23b2e':'#141414';c.font='700 15px "Menlo"';c.fillText(val,646,ry)
})
line(310,baseY+242,650,baseY+242,'#141414',1.5)
c.textAlign='left';c.fillStyle='#141414';c.font='800 18px "PingFang SC"';c.fillText('最终实付',314,baseY+274)
c.textAlign='right';c.fillStyle='#e23b2e';c.font='800 22px "Menlo"';c.fillText('¥ 140.00',646,baseY+274)
c.textAlign='center'
// High-density thermal barcode at bottom
many(52,(i,a)=>box(336+i*5.5,baseY+302,1.5+a*2.6,44,'#141414'))
text('* 0428 - CUTROOM - 2026 *',480,baseY+364,10,'#475569','Menlo',600)
// Tilted red stamp appearing near end of print
const st=phase(3.2,3.9)
if(st>0){
 local(574,baseY+206,-.24,()=>{
  c.save();c.globalAlpha=.86*st
  frameBox(-52,-20,104,40,'#e23b2e',2.5)
  text('账目清晰',0,6,15,'#e23b2e','PingFang SC',800)
  c.restore()
 })
}
c.restore()
```

### X16 · 地铁线路图

```json
{"parts":["brush","paper","stroke"],"events":["米白城市轨交底图与图例框定","红绿蓝三条45度折线轨交依次铺轨","站点标注、换乘枢纽与行进列车抵达终点"]}
```

```js
bg('#f1ead9')
// Crisp Beck-style transit map subtle coordinate grid
for(let x=48;x<=912;x+=48)line(x,0,x,540,'rgba(20,20,20,.045)',1)
for(let y=48;y<=492;y+=48)line(0,y,960,y,'rgba(20,20,20,.045)',1)
// Top-left transit map title & legend card
box(42,34,264,82,'#faf6ec',10);frameBox(42,34,264,82,'rgba(20,20,20,.16)',1.5)
c.textAlign='left'
c.fillStyle='#141414';c.font='800 20px "PingFang SC"';c.fillText('成长路线图 · METRO',60,64)
;[['#e23b2e','主线',60],['#2e8b6f','转折',136],['#2b6cb0','支线',212]].forEach(([col,nm,lx])=>{
 box(lx,82,18,7,col,3);c.fillStyle='#475569';c.font='600 12px "PingFang SC"';c.fillText(nm,lx+24,90)
})
c.textAlign='center'
// Octilinear 45-degree metro track paths drawn progressively
const pRed=phase(.15,2.6),pGrn=phase(.85,3.2),pBlu=phase(1.5,3.7)
stroke('M92 224H336L464 352H856',pRed,'#e23b2e',11,false)
stroke('M204 446L416 234H624L724 134H868',pGrn,'#2e8b6f',10,false)
stroke('M148 352H464L592 224H780',pBlu,'#2b6cb0',8,false)
// Station nodes & labels along main red route + interchange hub
const stops=[
 {x:132,y:224,nm:'01 起点探索',sub:'START',dy:-24,d:.5},
 {x:256,y:224,nm:'02 持续试错',sub:'ITERATE',dy:-24,d:1.0},
 {x:396,y:284,nm:'核心转折站',sub:'HUB',dy:34,hub:true,d:1.6},
 {x:564,y:352,nm:'03 方法沉淀',sub:'SYSTEM',dy:34,d:2.2},
 {x:712,y:352,nm:'04 作品爆发',sub:'SCALE',dy:34,d:2.7},
 {x:836,y:352,nm:'稳定输出',sub:'FINAL',dy:-24,d:3.2},
]
stops.forEach(s=>{
 const f=phase(s.d,s.d+.55)
 c.save();c.globalAlpha=f
 if(s.hub){
  dot(s.x,s.y,17,'#faf6ec');ring(s.x,s.y,17,'#141414',4.5);dot(s.x,s.y,7,'#e23b2e')
 }else{
  dot(s.x,s.y,9.5,'#faf6ec');ring(s.x,s.y,9.5,'#141414',3)
 }
 text(s.nm,s.x,s.y+s.dy,14,'#141414','PingFang SC',800)
 text(s.sub,s.x,s.y+s.dy+(s.dy<0?-16:16),10,'#64748b','Menlo',700)
 c.restore()
})
// Green & blue branch stations
;[[254,396,'灵感采集',1.6],[758,134,'跨界联动',2.8],[672,224,'工具提效',2.5]].forEach(([sx,sy,nm,d])=>{
 const f=phase(d,d+.6)
 c.save();c.globalAlpha=f
 dot(sx,sy,8,'#faf6ec');ring(sx,sy,8,'#141414',2.6)
 text(nm,sx,sy-18,12,'#334155','PingFang SC',700)
 c.restore()
})
// Animated train pulse gliding smoothly along the red main route
const tr=phase(1.0,4.5)
let tx,ty
if(tr<.35){tx=92+(336-92)*(tr/.35);ty=224}
else if(tr<.55){const q=(tr-.35)/.2;tx=336+128*q;ty=224+128*q}
else{const q=(tr-.55)/.45;tx=464+(836-464)*q;ty=352}
shade(tx,ty,26,'#e23b2e88');dot(tx,ty,7,'#faf6ec');ring(tx,ty,11,'#e23b2e',3)
// Bottom-right route progress badge
box(686,448,232,48,'#141414',8)
text('NEXT STOP  ·  稳定输出',802,477,13,'#f4ecd6','PingFang SC',700)
```

### X17 · 蓝图

```json
{"parts":["brush","paper","stroke"],"events":["普鲁士蓝晒图底格与工程图框建立","同心机械圆弧与主轴结构逐线放样","朱红标注引线与右下角工程签栏定格"]}
```

```js
bg('#102b54')
shade(400,265,360,'#1e4e8c66')
// Major and minor cyanotype drafting grid
grid(24,'rgba(224,242,254,.07)')
grid(96,'rgba(224,242,254,.16)')
// Double engineering border frame with coordinate ticks
frameBox(28,24,904,492,'rgba(224,242,254,.72)',2)
frameBox(36,32,888,476,'rgba(224,242,254,.28)',1)
;['A','B','C','D'].forEach((ch,i)=>text(ch,148+i*220,48,10,'rgba(224,242,254,.55)','Menlo',700))
// Crosshair centerlines for main circular structural assembly
const cx=364,cy=268
c.save();c.setLineDash([8,6])
line(124,cy,604,cy,'rgba(224,242,254,.36)',1.2)
line(cx,74,cx,462,'rgba(224,242,254,.36)',1.2)
c.restore()
// Concentric technical arcs & structural rings drawing smoothly
const pArc=phase(.15,2.5),pDet=phase(1.1,3.2)
ring(cx,cy,146,'rgba(244,236,214,.92)',2.4,-pi/2,-pi/2+2*pi*pArc)
ring(cx,cy,106,'rgba(147,197,253,.88)',1.8,0,2*pi*pArc)
ring(cx,cy,62,'rgba(244,236,214,.85)',2,pi*.2,pi*.2+2*pi*pArc)
ring(cx,cy,26,'#e23b2e',2.4,0,2*pi*pDet)
// Precision radial ribs & bolt-hole pitch circle
c.save();c.globalAlpha=pDet
burst(cx,cy,12,62,44,'rgba(224,242,254,.45)',1.2,time*.08)
many(8,i=>{
 const a=i*pi/4+time*.08
 dot(cx+cos(a)*126,cy+sin(a)*126,4,'#102b54')
 ring(cx+cos(a)*126,cy+sin(a)*126,4.5,'#f4ecd6',1.5)
})
// Orthogonal structural flange box on left
frameBox(152,216,66,104,'#f4ecd6',2)
line(152,244,218,244,'rgba(224,242,254,.5)',1);line(152,292,218,292,'rgba(224,242,254,.5)',1)
c.restore()
// Dimension extension lines & vermilion leader callouts
stroke('M456 164L572 108H848',phase(1.8,3.0),'#f05e43',2.4,false)
stroke('M498 286L592 250H848',phase(2.3,3.5),'#f4ecd6',1.8,false)
stroke('M364 434H510',phase(2.6,3.6),'#93c5fd',1.6,false)
c.save();c.globalAlpha=phase(2.6,3.6)
c.textAlign='left'
c.fillStyle='#f05e43';c.font='700 12px "Menlo"';c.fillText('CALLOUT 01  //  R = 146.0 mm',586,98)
c.fillStyle='#f4ecd6';c.font='700 17px "PingFang SC"';c.fillText('主承力核心环结构',586,134)
c.fillStyle='#93c5fd';c.font='700 12px "Menlo"';c.fillText('CALLOUT 02  //  8x BOLT SYNC',604,240)
c.fillStyle='#f4ecd6';c.font='700 16px "PingFang SC"';c.fillText('模块化接口与定位销',604,276)
text('R 146',438,426,13,'#93c5fd','Menlo',700)
c.restore()
// Bottom-right blueprint architectural title block
box(618,402,298,98,'rgba(10,27,54,.85)',2);frameBox(618,402,298,98,'rgba(224,242,254,.7)',1.5)
line(618,434,916,434,'rgba(224,242,254,.4)',1);line(772,434,772,500,'rgba(224,242,254,.4)',1)
c.textAlign='left'
c.fillStyle='#f4ecd6';c.font='800 14px "PingFang SC"';c.fillText('系统架构蓝图 · SPEC X17',632,424)
c.fillStyle='#93c5fd';c.font='600 11px "Menlo"';c.fillText('SCALE 1:20',632,462);c.fillText('UNIT: MM',632,484)
c.fillText('REV 04',786,462);c.fillText('APPROVED',786,484)
c.textAlign='center'
```

### X18 · 漫画书

```json
{"parts":["brush","paper"],"events":["漫画封面快闪翻页切入正文跨页","三联墨框分格依次弹出气泡与速度线","分格叙事与音效贴纸完整定格"]}
```

```js
bg('#cbb28b')
// Subtle comic halftone background dots
for(let x=16;x<960;x+=22)for(let y=16;y<540;y+=22)dot(x,y,1.4,'rgba(20,20,20,.08)')
// Main angled comic book spread page
local(480,272,-.018,()=>{
 page(0,0,828,468,0,'#fbf7ee')
 // Top comic strip issue header
 c.textAlign='left'
 c.fillStyle='#141414';c.font='800 14px "Menlo"';c.fillText('ISSUE #18  ·  THREE-ACT STORYBOARD',-386,-204)
 c.textAlign='right';c.fillStyle='#e23b2e';c.font='800 14px "PingFang SC"';c.fillText('分格讲故事',386,-204)
 c.textAlign='center'
 // 3 dynamic ink-bordered comic panels
 const panels=[
  {x:-386,bg:'#dbeafe',col:'#2b6cb0',bubble:'怎么回事？',sfx:'01 遇到难题',d:.55},
  {x:-122,bg:'#fee2e2',col:'#e23b2e',bubble:'灵光一闪！',sfx:'02 找到线索',d:1.45},
  {x:142,bg:'#fef3c7',col:'#d97706',bubble:'原来如此！',sfx:'03 破局收尾',d:2.35},
 ]
 panels.forEach((p,idx)=>{
  const f=phase(p.d,p.d+.7),pw=244,ph=374,py=-184
  c.save();c.globalAlpha=f
  c.beginPath();c.rect(p.x,py,pw,ph);c.clip()
  box(p.x,py,pw,ph,p.bg)
  // Comic action rays or Ben-Day halftone pattern inside panel
  if(idx===1){
   burst(p.x+pw/2,py+210,24,30,190,'rgba(226,59,46,.16)',5,time*.2)
  }else{
   for(let dx=p.x+12;dx<p.x+pw;dx+=18)for(let dy=py+12;dy<py+ph;dy+=18)dot(dx,dy,1.6,'rgba(20,20,20,.08)')
  }
  // Character portrait inside panel
  portrait(p.x+pw/2,py+258,.72,p.col,'#f4ecd6','#141414')
  // Speech bubble with crisp ink tail
  box(p.x+24,py+24,196,58,'#ffffff',22)
  c.strokeStyle='#141414';c.lineWidth=3;c.beginPath();c.roundRect(p.x+24,py+24,196,58,22);c.stroke()
  path('M'+(p.x+110)+' '+(py+82)+'L'+(p.x+122)+' '+(py+104)+'L'+(p.x+138)+' '+(py+82)+'Z','#ffffff')
  line(p.x+110,py+82,p.x+122,py+104,'#141414',3);line(p.x+122,py+104,p.x+138,py+82,'#141414',3)
  text(p.bubble,p.x+122,py+60,20,'#141414','PingFang SC',800)
  // Bottom panel caption strip
  box(p.x,py+ph-42,pw,42,'#141414')
  text(p.sfx,p.x+pw/2,py+ph-15,15,'#f5c451','PingFang SC',800)
  c.restore()
  c.save();c.globalAlpha=f;frameBox(p.x,py,pw,ph,'#141414',5);c.restore()
 })
})
// Quick dynamic comic-cover flip opening (t=0..0.9s) that clears cleanly before act 1
if(time<.92){
 const flip=phase(.15,.92)
 local(480,270,0,()=>{
  c.scale(Math.max(.02,cos(flip*pi/2)),1)
  box(-380,-214,760,428,'#f5c451',4);frameBox(-380,-214,760,428,'#141414',8)
  burst(0,0,28,70,320,'rgba(226,59,46,.22)',10,0)
  text('COMIC STORY',0,18,96,'#141414','Helvetica Neue',800)
  box(-120,58,240,38,'#e23b2e',4);text('第 18 话 · 开篇',0,83,18,'#f4ecd6','PingFang SC',800)
 })
}
```

### X19 · 纪录片

```json
{"parts":["brush","paper","stroke"],"events":["暖棕档案影像背景与胶片颗粒缓慢推进","历史卷宗与旧宅照片叠加铺展","朱红档案连线与底部纪录片字幕条定格"]}
```

```js
// Ken Burns archival documentary backdrop
bg(grad('#352d26','#1c1714'))
shade(480,210,360,'#c29b6b33')
// Slow drifting vintage city silhouette in muted sepia
c.save();c.globalAlpha=.34
city(420,'#54483e','#e6c998',-48*u)
c.restore()
// Archival 35mm subtle top/bottom film sprocket guides
box(0,0,960,26,'rgba(12,10,9,.75)')
many(24,i=>box(18+i*40,7,18,12,'rgba(244,236,214,.14)',2))
// Pinned historical dossier page on left
const fDoc=phase(.2,1.3),fPic=phase(.85,1.95)
local(324,218,-.045+.015*fDoc,()=>{
 c.save();c.globalAlpha=fDoc
 page(0,0,308,332,0,'#f2e9d5')
 c.textAlign='left'
 c.fillStyle='#e23b2e';c.font='700 11px "Menlo"';c.fillText('ARCHIVE FILE // NO.1974-08',-132,-132)
 c.fillStyle='#141414';c.font='800 20px "PingFang SC"';c.fillText('老城改造口述档案',-132,-102)
 line(-132,-88,132,-88,'rgba(20,20,20,.25)',1.2)
 body(-132,-68,260,13,'rgba(28,28,28,.45)')
 // Red archive classification stamp
 frameBox(34,86,96,32,'rgba(226,59,46,.72)',2)
 c.textAlign='center';text('历史原件',82,107,13,'rgba(226,59,46,.85)','PingFang SC',800)
 c.restore()
})
// Aged documentary photograph pinned on right
local(664,214,.055-.015*fPic,()=>{
 c.save();c.globalAlpha=fPic
 photo(0,0,248,196,0,()=>{
  bg(grad('#c9b28d','#8d785b'))
  hills(126,18,.5,'#6b5d4c')
  house(0,64,1.02,'#e5d6ba','#523f31','#f5c451')
 })
 text('东街旧宅 · 摄于 1978',0,104,12,'#57534e','PingFang SC',600)
 dot(0,-104,7,'#e23b2e')
 c.restore()
})
// Red documentary evidence connector linking dossier to photograph
stroke('M386 196L514 252L656 172',phase(1.9,3.5),'#e23b2e',3.5,false)
c.save();c.globalAlpha=phase(2.8,3.6)
ring(386,196,10,'#e23b2e',2.4);ring(656,172,12,'#e23b2e',2.4)
c.restore()
// Film grain overlay across archival frame
noise(1800,'rgba(255,244,220,.07)')
// Broadcast documentary lower-third title plate
box(0,420,960,120,'rgba(14,13,12,.92)')
box(0,420,960,3,'rgba(244,236,214,.15)')
const fBar=phase(.4,1.5)
box(64,446,6,58,'#e23b2e',2)
c.save();c.globalAlpha=fBar
c.textAlign='left'
c.fillStyle='#f4ecd6';c.font='800 32px "PingFang SC"';c.fillText('老城记忆 · 一座街区的六十年',88,480)
c.fillStyle='#a8a29e';c.font='600 13px "Menlo"';c.fillText('DOCUMENTARY SERIES  ·  EPISODE 04  ·  1974 — 1980',88,506)
c.textAlign='right'
c.fillStyle='#e23b2e';c.font='700 12px "Menlo"';c.fillText('REC  ●  TC 00:04:1'+Math.floor(time),896,472)
c.fillStyle='#78716c';c.fillText('35MM ARCHIVE SCAN',896,496)
c.restore();c.textAlign='center'
```

### X20 · 博物馆展览

```json
{"parts":["brush","paper"],"events":["暗调展厅顶灯射束缓缓扫落","玻璃展柜与金色雕艺展品旋转呈现","展台铜牌与右侧策展说明牌柔和定格"]}
```

```js
// Architectural museum gallery walls & stone floor horizon
bg(grad('#2c2623','#1b1715'))
box(0,398,960,142,grad('#3d3530','#221d1a'))
line(0,398,960,398,'rgba(244,236,214,.14)',1.5)
// Subtle architectural wainscoting & ceiling track bar
box(180,0,600,16,'#141110')
;[[250,16],[480,16],[710,16]].forEach(([lx,ly])=>box(lx-14,ly,28,12,'#3f3834',3))
// Soft overhead museum track spotlights
const sway=.08*sin(time*.9)
beam(480,24,185,430,'rgba(255,241,196,.13)',sway)
beam(250,24,96,380,'rgba(255,241,196,.05)',-.06)
shade(480,262,210,'#f5c4512e')
// Secondary distant gallery pedestal on left (depth staging)
c.save();c.globalAlpha=.42
box(134,344,126,112,'#5e534a',2);box(144,234,106,110,'rgba(255,255,255,.04)',2)
frameBox(144,234,106,110,'rgba(255,255,255,.16)',1)
ring(197,290,26,'#c2a878',3);dot(197,290,10,'#a16207')
c.restore()
// Center hero stone plinth with beveled top & shadow
const rise=phase(.1,1.3)
box(348,354,264,158,'#9d8f7e',2)
box(348,354,264,14,'#b8aa98',2)
box(348,368,264,6,'rgba(20,16,14,.2)')
// Museum glass display vitrine enclosing hero sculpture
box(366,144,228,210,'rgba(255,252,242,.05)',3)
frameBox(366,144,228,210,'rgba(244,236,214,.28)',1.5)
path('M374 152L432 152L374 268Z','rgba(255,255,255,.07)')
// Sculptural golden botanical artifact hovering & rotating gently inside vitrine
local(480,254+5*sin(time*1.6),0,()=>{
 dot(0,78,44,'rgba(20,16,14,.24)')
 ring(0,0,76,'rgba(245,196,81,.35)',1.5)
 flower(0,0,72*rise,12,'#f5c451','#e23b2e',time*.28)
 dot(0,0,15,'#fff4dc');ring(0,0,26,'#f5c451',2)
})
// Brass exhibit plaque mounted on front of pedestal
box(406,396,148,54,'#1c1917',4);frameBox(410,400,140,46,'#d4af37',1.2)
text('EXHIBIT  No. 020',480,420,13,'#f5c451','Georgia',700)
text('黄金律星花 · 2026',480,438,11,'#f4ecd6','PingFang SC',600)
// Curator wall placard on right side
const fCard=phase(1.4,2.5)
c.save();c.globalAlpha=fCard
box(666,148,236,184,'#f4ecd6',4)
box(666,148,236,6,'#e23b2e',[4,4,0,0])
c.textAlign='left'
c.fillStyle='#78716c';c.font='700 10px "Menlo"';c.fillText('CURATOR NOTE // HALL 02',686,178)
c.fillStyle='#141414';c.font='800 20px "PingFang SC"';c.fillText('一件件摆出来讲',686,210)
c.fillStyle='#57534e';c.font='500 13px "PingFang SC"'
c.fillText('用展柜与聚光灯建立仪式感，',686,242)
c.fillText('把每个知识点当作独立展品',686,264)
c.fillText('逐一呈现给观众。',686,286)
c.fillStyle='#e23b2e';c.font='700 11px "Menlo"';c.fillText('ITEM 01 OF 04  ->',686,314)
c.restore();c.textAlign='center'
// Subtle ambient dust particles floating inside spotlight beam
many(28,(i,a,b)=>dot(360+a*240+sin(time+i)*6,70+b*280,1.2+a,'rgba(255,244,214,.35)'))
```

### X21 · 突发新闻

```json
{"parts":["brush","paper"],"events":["深蓝新闻演播室与雷达环网亮起","朱红突发快讯主条高速切入定格","底部白色滚屏字幕与直播角标持续运行"]}
```

```js
bg(grad('#111d3a','#080e1f'))
// Broadcast globe meridian arcs & technical studio grid
for(let x=0;x<960;x+=48)line(x,0,x,540,'rgba(147,197,253,.06)',1)
ring(720,192,168,'rgba(56,189,248,.16)',1.5)
ring(720,192,118,'rgba(56,189,248,.22)',1.2,time*.5,time*.5+pi*1.4)
ring(720,192,66,'rgba(226,59,46,.32)',2,-time*.8,-time*.8+pi*1.2)
// Night city skyline silhouette in newsroom background
c.save();c.globalAlpha=.72
city(342,'#192b52','#f5c451',-18*u)
c.restore()
// Top-left LIVE crimson broadcast bug & clock
box(42,32,96,34,'#e23b2e',4)
dot(62,49,5,Math.floor(time*3)%2?'#ffffff':'#fca5a5')
text('LIVE',98,55,16,'#ffffff','Helvetica Neue',800)
box(144,32,126,34,'rgba(15,23,42,.88)',4)
text('20:04:1'+Math.floor(time),207,54,15,'#f4ecd6','Menlo',700)
// Top-right channel watermark
c.textAlign='right';c.fillStyle='rgba(244,236,214,.72)';c.font='800 15px "Menlo"';c.fillText('CUTROOM NEWS  //  CH.21',918,54)
c.textAlign='center'
// Dramatic angled breaking-news lower-third banner sliding in
const slide=phase(.1,1.15),subP=phase(.65,1.65)
const bx=-960*(1-slide)
// Alert kicker bar ("突发快讯")
box(bx,288,332,42,'#f5c451')
path('M'+(bx+332)+' 288L'+(bx+356)+' 288L'+(bx+332)+' 330Z','#f5c451')
c.textAlign='left';c.fillStyle='#141414';c.font='800 18px "PingFang SC"';c.fillText('突发快讯  ·  BREAKING NEWS',bx+42,315)
// Primary crimson breaking news headline plate
box(bx,330,960,108,'#d92d20')
box(bx,330,960,6,'#ff6b5c')
// Subtle diagonal sheen sweep across banner
const sheenX=((time*460)%1400)-220
c.save();c.beginPath();c.rect(0,330,960,108);c.clip()
path('M'+sheenX+' 330H'+(sheenX+70)+'L'+(sheenX+14)+' 438H'+(sheenX-56)+'Z','rgba(255,255,255,.14)')
c.restore()
c.save();c.globalAlpha=subP
c.fillStyle='#ffffff';c.font='800 40px "PingFang SC"';c.fillText('AI 原生视频工作流全面升级',44,386)
c.fillStyle='#fde68a';c.font='600 16px "PingFang SC"';c.fillText('单人即可完成脚本拆解、精剪与动态视觉整片交付',44,418)
c.restore()
// Bottom crisp white continuous scrolling ticker strip
box(0,438,960,56,'#f4ecd6')
box(0,438,142,56,'#141414')
c.textAlign='center';text('滚动快讯',71,472,18,'#f5c451','PingFang SC',800)
c.save();c.beginPath();c.rect(142,438,818,56);c.clip()
const tickStr='实时快讯  •  新引擎渲染提速 300%  •  支持 30+ 精制代码视觉风格  •  内外 Agent 双向续接同一工程  •  实时快讯  •  新引擎渲染提速 300%'
c.textAlign='left';c.fillStyle='#141414';c.font='700 20px "PingFang SC"'
c.fillText(tickStr,940-time*145,473)
c.restore()
box(0,494,960,46,'#090e1c');c.textAlign='center'
text('URGENT DISPATCH  ·  SPECIAL REPORT',480,522,12,'rgba(244,236,214,.48)','Menlo',600)
```

### X22 · 侦探线索板

```json
{"parts":["brush","paper","stroke"],"events":["软木线索板与四组证据卡依次钉入","红色推理毛线从图钉逐段串联","关键线索画圈锁定形成完整闭环"]}
```

```js
// Textured detective corkboard framed in dark walnut
bg('#82573c')
many(1600,(i,a,b)=>dot(a*960,b*540,1+rand(i+5)*1.5,i%2?'rgba(54,30,16,.24)':'rgba(224,180,136,.16)'))
frameBox(14,14,932,512,'#3b2214',20)
frameBox(24,24,912,492,'rgba(244,236,214,.14)',1.5)
// Top-left pinned case header index card
local(184,68,-.025,()=>{
 box(-138,-28,276,56,'#f4ecd6',3);dot(0,-20,6,'#e23b2e')
 text('CASE #22 · 线索推理板',0,6,18,'#141414','PingFang SC',800)
})
// 4 evidence cards / Polaroids pinned across corkboard
const cards=[
 {x:164,y:252,ang:-.09,tag:'线索 A',title:'异常时间差',sub:'21:14 信号中断',col:'#2b6cb0',d:.2},
 {x:402,y:178,ang:.06,tag:'线索 B',title:'核心目击点',sub:'档案室留有脚印',col:'#438873',d:.7},
 {x:608,y:348,ang:-.06,tag:'线索 C',title:'数据交叉比对',sub:'3 组日志吻合',col:'#d97706',d:1.2},
 {x:796,y:206,ang:.08,tag:'结论锁定',title:'因果闭环成立',sub:'真相水落石出',col:'#e23b2e',d:1.8},
]
cards.forEach((cd,idx)=>{
 const f=phase(cd.d,cd.d+.65)
 local(cd.x,cd.y,cd.ang,()=>{
  c.save();c.globalAlpha=f
  photo(0,0,132,126,0,()=>{
   bg(idx===3?'#fee2e2':'#e9e1d2')
   if(idx===0){dial(0,-6,42,'#141414')}
   else if(idx===1){portrait(0,18,.44,cd.col,'#f4ecd6','#141414')}
   else if(idx===2){many(5,k=>box(-46+k*20,28-k*14,12,24+k*14,k===4?'#e23b2e':'#141414',2))}
   else{ring(0,-4,36,'#e23b2e',5);text('!',0,14,48,'#e23b2e','Helvetica Neue',800)}
  })
  text(cd.tag+' · '+cd.title,0,76,12,'#141414','PingFang SC',800)
  text(cd.sub,0,92,10,'#57534e','PingFang SC',600)
  c.restore()
 })
})
// Yellow sticky note in bottom-left asking key question
const fNote=phase(1.5,2.2)
local(234,432,.05,()=>{
 c.save();c.globalAlpha=fNote;c.shadowColor='rgba(20,12,6,.3)';c.shadowBlur=12;c.shadowOffsetY=5
 box(-84,-46,168,92,'#fde047',2);c.restore()
 c.save();c.globalAlpha=fNote
 text('谁在 21:14 修改了记录？',0,-8,13,'#141414','PingFang SC',800)
 text('对比 B + C 即可验证',0,18,11,'#713f12','PingFang SC',600)
 c.restore()
})
// Taut crimson detective yarn connecting pins progressively into a deductive loop
const pinPts='M164 176L402 102L608 272L796 130L164 176M402 102L796 130'
c.save();c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=6;c.shadowOffsetY=4
stroke(pinPts,phase(1.5,3.8),'#e23b2e',3.6,false)
c.restore()
// Realistic pushpins anchored on top of yarn knots
cards.forEach((cd,i)=>{
 const f=phase(cd.d,cd.d+.5)
 c.save();c.globalAlpha=f
 dot(cd.x+2,cd.y-74,8,'rgba(0,0,0,.32)')
 dot(cd.x,cd.y-76,7.5,i===3?'#f5c451':'#e23b2e')
 dot(cd.x-2,cd.y-78,2.5,'#ffffff')
 c.restore()
})
// Red marker circle locking final conclusion card
stroke('M714 114Q798 86 882 128Q894 252 802 314Q706 300 714 114',phase(3.5,4.4),'#f5c451',3.2,false)
```

### X23 · 绘本

```json
{"parts":["brush","paper"],"events":["木质桌面展开精装温情绘本双页","右页夕阳山丘、暖窗小屋与归人入画","左页诗意故事文字与飞鸟微风轻拂"]}
```

```js
// Warm wooden storybook desk surface
bg(grad('#9e7a5d','#7d5c43'))
for(let y=0;y<540;y+=26)line(0,y,960,y,'rgba(52,32,18,.08)',1.2)
// Hardcover picture-book outer binding cover
c.save();c.shadowColor='rgba(24,14,8,.42)';c.shadowBlur=32;c.shadowOffsetY=12
box(76,42,808,456,'#4b5d4e',12)
c.restore()
// Open cream double-page spread with gentle spine shading
box(90,54,780,432,'#faf3e2',6)
box(462,54,36,432,'rgba(44,32,20,.08)')
line(480,54,480,486,'rgba(44,32,20,.24)',1.5)
// Left page: poetic warm children's picture-book typography
const fText=phase(.3,1.6),fLine2=phase(1.3,2.5)
c.save();c.globalAlpha=fText
c.textAlign='left'
c.fillStyle='#c26a4a';c.font='700 12px "Georgia"';c.fillText('CHAPTER IV  ·  HOMEWARD',136,118)
line(136,132,256,132,'rgba(194,106,74,.4)',1.5)
c.fillStyle='#292524';c.font='800 32px "PingFang SC"';c.fillText('回家的路',136,184)
c.fillStyle='#57534e';c.font='500 16px "PingFang SC"'
c.fillText('傍晚的风轻轻吹过山坡，',136,238)
c.fillText('远处山谷里亮起了一盏橘色的灯。',136,272)
c.restore()
c.save();c.globalAlpha=fLine2
c.textAlign='left';c.fillStyle='#57534e';c.font='500 16px "PingFang SC"'
c.fillText('走得慢一点也没关系，',136,322)
c.fillText('每一步，都在靠近温暖的故事。',136,356)
c.fillStyle='#a8a29e';c.font='600 12px "Georgia"';c.fillText('— 14 —',268,454)
c.restore()
// Small floral ornament on bottom of left page
flower(164,424,18,6,'#e29578','#f5c451',time*.2)
// Right page: lush framed pastel sunset illustration
c.save()
c.beginPath();c.roundRect(508,82,334,376,12);c.clip()
box(508,82,334,376,grad('#f6c387','#f4e2bd',440))
// Warm golden setting sun
shade(738,162,92,'#fff3c4aa');dot(738,162,36,'#fff4dc')
// Layered rolling pastel hills
local(508,0,0,()=>{
 hills(318,28,.4+u*.5,'#93ae86')
 hills(364,22,1.6+u*.8,'#6c8e67')
})
// Cozy hillside cottage with warm lit windows & swaying tree
house(742,368,.62,'#f7ecd6','#c85a44','#f5c451')
tree(566,374,94,'#5c4332','#4d7a57')
// Winding cream footpath & little traveler walking toward the cottage
path('M524 458Q626 408 732 374L746 378Q646 420 568 458Z','#eddcb8')
const wx=558+126*phase(.2,4.8)
walker(wx,416-32*phase(.2,4.8),.68,'#e23b2e','#f7d9b9')
// Two gentle silhouettes of birds gliding across sunset sky
bird(580+62*u,148,.68,'#57463b');bird(626+52*u,174,.52,'#57463b')
c.restore()
frameBox(508,82,334,376,'rgba(82,66,52,.22)',1.5)
c.textAlign='center'
noise(700,'rgba(72,52,32,.05)')
```

### X24 · RPG 任务

```json
{"parts":["brush","paper","extras"],"events":["暗金魔幻冒险面板与勇者属性栏展开","三条主线学习任务逐一勾选点亮","经验条蓄满触发任务升级与徽章奖励"]}
```

```js
bg('#0f1626')
// Subtle tactical adventure grid & mystic glow
grid(36,'rgba(245,196,81,.05)')
shade(234,268,240,'#2b6cb044');shade(654,268,280,'#f5c45126')
// Left Hero Character Card (ornate gold-trimmed dark frame)
box(48,66,276,408,'#172136',14)
c.strokeStyle='#d4a64a';c.lineWidth=3;c.beginPath();c.roundRect(48,66,276,408,14);c.stroke()
box(66,86,240,186,'#0e1524',10);frameBox(66,86,240,186,'rgba(212,166,74,.4)',1.5)
// Floating 8-bit pixel adventurer inside hero portrait
pixel(186,184+6*sin(time*3.2),11,'#f5c451','#22c55e')
text('LV.12  创作者勇者',186,304,19,'#f4ecd6','PingFang SC',800)
text('CLASS · MOTION DIRECTOR',186,326,11,'#94a3b8','Menlo',700)
// HP & animated XP progress bars
const xpFill=phase(.4,4.0)
c.textAlign='left'
c.fillStyle='#86efac';c.font='700 11px "Menlo"';c.fillText('HP  100 / 100',70,362)
box(70,370,232,12,'#0b111e',6);box(70,370,232,12,'#22c55e',6)
c.fillStyle='#f5c451';c.fillText('XP  '+Math.round(320+450*xpFill)+' / 800',70,410)
box(70,418,232,14,'#0b111e',7);box(70,418,232*(.4+.56*xpFill),14,'#f5c451',7)
c.textAlign='center'
// Right Main Quest Log Panel
box(356,66,556,408,'#172136',14)
c.strokeStyle='#d4a64a';c.lineWidth=3;c.beginPath();c.roundRect(356,66,556,408,14);c.stroke()
// Quest Header Ribbon
box(378,86,512,54,'#22304d',8)
box(392,98,84,30,'#e23b2e',6);text('MAIN',434,118,13,'#f4ecd6','Menlo',800)
c.textAlign='left'
c.fillStyle='#f5c451';c.font='800 22px "PingFang SC"';c.fillText('主线任务 · 攻克知识副本',492,121)
c.textAlign='center'
// 3 Quest Objectives ticking off progressively with golden checkmarks
const quests=[
 {nm:'01  拆解核心原理，绘制知识地图',xp:'+120 XP',d:.9},
 {nm:'02  完成交互演示，突破实操难关',xp:'+150 XP',d:2.0},
 {nm:'03  复盘沉淀模板，通关成片交付',xp:'+180 XP',d:3.1},
]
quests.forEach((q,i)=>{
 const done=phase(q.d,q.d+.55),ry=166+i*74
 box(378,ry,512,58,done>.5?'rgba(34,197,94,.12)':'rgba(255,255,255,.04)',10)
 c.strokeStyle=done>.5?'rgba(34,197,94,.55)':'rgba(212,166,74,.28)';c.lineWidth=1.5
 c.beginPath();c.roundRect(378,ry,512,58,10);c.stroke()
 // Checkbox ring & crisp vector checkmark
 ring(410,ry+29,14,done>.5?'#22c55e':'#d4a64a',2.2)
 if(done>.2){
  c.save();c.globalAlpha=done
  dot(410,ry+29,11,'#22c55e')
  path('M404 '+(ry+29)+'L408 '+(ry+34)+'L417 '+(ry+24),'#0b111e',2.8)
  c.restore()
 }
 c.textAlign='left'
 c.fillStyle=done>.5?'#f4ecd6':'#cbd5e1';c.font='700 17px "PingFang SC"';c.fillText(q.nm,438,ry+35)
 c.textAlign='right'
 c.fillStyle='#f5c451';c.font='700 13px "Menlo"';c.fillText(q.xp,870,ry+34)
 c.textAlign='center'
})
// Quest Clear Reward Banner lighting up at bottom
const clearF=phase(3.4,4.2)
c.save();c.globalAlpha=.35+.65*clearF
box(378,396,512,56,clearF>.5?'#d4a64a':'#22304d',10)
text(clearF>.5?'QUEST COMPLETE  ·  获得「精进徽章」 +450 XP':'IN PROGRESS  ·  完成全部步骤解锁奖励',634,430,16,clearF>.5?'#0f1626':'#94a3b8','PingFang SC',800)
c.restore()
```

### X25 · 天气预报

```json
{"parts":["brush","paper"],"events":["阴郁天色随云层散开渐变为晴朗暖蓝","金色太阳光晕升起与云团轻盈飘过","右侧情绪天气卡片与温度曲线同步回暖"]}
```

```js
// Sky transitioning emotionally from cool overcast to sunlit clear azure
const clear=phase(.3,3.8)
const topR=Math.round(52-12*clear),topG=Math.round(78+44*clear),topB=Math.round(112+88*clear)
const botR=Math.round(138+42*clear),botG=Math.round(166+52*clear),botB=Math.round(196+44*clear)
bg(grad('rgb('+topR+' '+topG+' '+topB+')','rgb('+botR+' '+botG+' '+botB+')'))
// Warm rising sun emerging behind parting clouds
const sunX=258,sunY=252-44*clear
shade(sunX,sunY,205*(.6+.4*clear),'#fde68a99')
c.save();c.globalAlpha=.55+.45*clear
rays(sunX,sunY,132,'rgba(255,244,214,.62)')
dot(sunX,sunY,68,'#f5c451')
dot(sunX-14,sunY-14,44,'#fde68a')
c.restore()
// Soft sculpted multi-puff clouds parting gently horizontally
function cloud(cx,cy,s,alp){
 c.save();c.globalAlpha=alp
 dot(cx-46*s,cy+8*s,34*s,'#ffffff');dot(cx,cy-12*s,46*s,'#ffffff')
 dot(cx+48*s,cy+6*s,36*s,'#ffffff');box(cx-52*s,cy+2*s,104*s,36*s,'#ffffff',16*s)
 c.restore()
}
cloud(172-54*clear+sin(time*.7)*8,312,1.05,.92)
cloud(344+68*clear-sin(time*.6)*6,272,.82,.85-.25*clear)
cloud(198+26*u,138,.55,.42)
// Subtle bottom atmospheric horizon haze
box(0,456,960,84,grad('rgba(255,255,255,0)','rgba(255,255,255,.18)',84))
// Frosted modern weather-mood broadcast card on right
c.save();c.shadowColor='rgba(15,23,42,.2)';c.shadowBlur=28;c.shadowOffsetY=10
box(478,66,430,408,'rgba(16,28,48,.76)',22)
c.restore()
c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=1.5
c.beginPath();c.roundRect(478,66,430,408,22);c.stroke()
// Card header & live temperature readout warming from 19° to 24°
c.textAlign='left'
c.fillStyle='#93c5fd';c.font='700 11px "Menlo"';c.fillText('MOOD FORECAST  //  情绪气象台',508,104)
const temp=Math.round(19+5*clear)
c.fillStyle='#ffffff';c.font='800 94px "Helvetica Neue"';c.fillText(temp+'°',504,204)
box(668,136,112,30,'rgba(245,196,81,.22)',15)
c.textAlign='center';text(clear>.55?'多云转晴':'局部多云',724,156,14,'#fde047','PingFang SC',800)
c.textAlign='left'
c.fillStyle='#f4ecd6';c.font='700 20px "PingFang SC"';c.fillText('乌云散去，情绪正在回暖',508,248)
c.fillStyle='#cbd5e1';c.font='500 13px "PingFang SC"';c.fillText('体感舒适  ·  微风 2 级  ·  能见度极佳',508,274)
line(508,298,878,298,'rgba(255,255,255,.14)',1)
// 4 hourly mood-forecast slots
const slots=[
 {t:'09:00',s:'阴',v:'18°',col:'#94a3b8'},
 {t:'12:00',s:'多云',v:'20°',col:'#cbd5e1'},
 {t:'15:00',s:'转晴',v:'24°',col:'#f5c451'},
 {t:'18:00',s:'晚霞',v:'22°',col:'#f97316'},
]
slots.forEach((sl,i)=>{
 const sx=508+i*94,act=i===2
 box(sx,318,82,126,act?'rgba(245,196,81,.2)':'rgba(255,255,255,.06)',12)
 if(act){c.strokeStyle='#f5c451';c.lineWidth=1.5;c.beginPath();c.roundRect(sx,318,82,126,12);c.stroke()}
 c.textAlign='center'
 text(sl.t,sx+41,344,11,'#cbd5e1','Menlo',700)
 dot(sx+41,376,12,sl.col)
 text(sl.s,sx+41,408,13,'#f4ecd6','PingFang SC',700)
 text(sl.v,sx+41,430,13,'#fde047','Menlo',800)
})
```

### X26 · 电视购物

```json
{"parts":["brush","paper"],"events":["高饱和放射光束与卖课神盒旋转登场","原价9999遭红叉腰斩跳水至9.9","闪烁抢购按钮与讽刺热线字幕拉满"]}
```

```js
// Loud 90s infomercial magenta-gold radial burst backdrop
bg('#c8285c')
burst(292,262,36,42,360,'rgba(250,204,21,.28)',14,time*.55)
shade(292,262,240,'#fde04755')
// Flashing top urgent TV-shopping ticker bar
const flash=Math.floor(time*4)%2
box(0,0,960,52,flash?'#facc15':'#e23b2e')
text('最后 3 个名额!!  错过今天再等一年!!  限时疯抢!!',480,35,23,flash?'#141414':'#ffffff','PingFang SC',800)
// Bouncing absurd satire course box on glowing pedestal
const wob=.11*sin(time*4.2)
local(284,274,wob,()=>{
 c.save();c.shadowColor='rgba(20,10,20,.45)';c.shadowBlur=28;c.shadowOffsetY=14
 box(-106,-132,212,258,'#1d4ed8',16)
 c.restore()
 box(-94,-120,188,234,'#2563eb',10)
 box(-94,-120,188,46,'#facc15',[10,10,0,0])
 text('大师秘籍',0,-90,22,'#141414','PingFang SC',800)
 text('三天精通',0,-18,34,'#ffffff','PingFang SC',800)
 text('全宇宙',0,30,42,'#fde047','PingFang SC',800)
 box(-72,62,144,32,'#e23b2e',16)
 text('100% 包会?!',0,83,15,'#ffffff','PingFang SC',800)
})
// Spinning yellow starburst badge overlapping box corner
local(156,144,-time*.6,()=>{
 burst(0,0,16,32,22,'#facc15',10,0);dot(0,0,38,'#facc15')
})
text('买1送9',156,150,18,'#e23b2e','PingFang SC',800)
// Right-hand aggressive price-slash offer card
box(476,84,442,362,'#141414',18)
c.strokeStyle='#facc15';c.lineWidth=4;c.beginPath();c.roundRect(476,84,442,362,18);c.stroke()
box(504,108,166,34,'#e23b2e',6);text('电视购物特供',587,130,16,'#ffffff','PingFang SC',800)
text('原价 ¥9999',784,132,24,'#94a3b8','Menlo',700)
// Animated crimson slash crossing out original price
const slash=phase(.5,1.3)
line(704,114,704+160*slash,140,'#e23b2e',5)
line(864,114,864-160*slash,140,'#e23b2e',5)
// Dramatic plunging discount price landing on ¥9.9
const drop=phase(.9,2.8),priceVal=drop<.99?Math.round(999-989*drop):'9.9'
const pScale=1+.06*sin(time*7)
local(697,252,0,()=>{
 c.scale(pScale,pScale)
 text('今日只要',0,-66,22,'#fde047','PingFang SC',800)
 text('¥ '+priceVal,0,26,96,'#ffffff','Helvetica Neue',800)
})
// Pulsing CTA button ("立刻拨打")
box(522,354,350,62,flash?'#facc15':'#22c55e',31)
text('不要 998 · 立刻抢购!',697,393,26,'#141414','PingFang SC',800)
// Bottom infomercial hotline disclaimer strip
box(0,476,960,64,'#0b0d12')
text('订购热线  400-888-HYPE   |   前 10 位再送空气空气吉他   |   本画面纯属讽刺',480,515,17,'#f4ecd6','PingFang SC',700)
```

### X27 · 体育直播

```json
{"parts":["brush","paper"],"events":["条纹绿茵赛场与转播比分牌上线","前锋沿边路高速推进并绘出弧线射门轨迹","皮球破门触发进球闪光与比分跳变"]}
```

```js
// Striped broadcast stadium emerald turf
bg('#226847')
for(let i=0;i<12;i+=2)box(i*80,0,80,540,'rgba(255,255,255,.045)')
// Crisp white stadium pitch markings
frameBox(44,82,846,406,'rgba(255,255,255,.88)',3.5)
line(467,82,467,488,'rgba(255,255,255,.88)',3)
ring(467,285,78,'rgba(255,255,255,.88)',3)
dot(467,285,5,'#ffffff')
// Left & right penalty boxes + goal net box
frameBox(44,174,116,222,'rgba(255,255,255,.82)',3)
frameBox(774,174,116,222,'rgba(255,255,255,.82)',3)
box(890,224,34,122,'rgba(255,255,255,.16)',2)
frameBox(890,224,34,122,'#ffffff',4)
for(let gy=240;gy<346;gy+=16)line(890,gy,924,gy,'rgba(255,255,255,.4)',1)
// Broadcast tactical dashed pass trajectory arrow
const runP=phase(.1,3.2),shotP=phase(2.8,4.0)
c.save();c.setLineDash([10,8])
path('M162 346Q420 356 648 296Q762 266 902 272','rgba(250,204,21,.75)',3.5)
c.restore()
// Defender silhouettes & attacking striker sprinting with the ball
const pX=168+492*runP,pY=338-42*runP+10*sin(time*8)
walker(580,224,.72,'#1d4ed8','#f4ecd6')
walker(738,348,.72,'#1d4ed8','#f4ecd6')
walker(pX,pY,.82,'#e23b2e','#f4ecd6')
// Soccer ball: dribbled until t=2.8s, then rocketed into the net!
const bx=shotP>0?668+238*shotP:pX+28,by=shotP>0?296-24*sin(shotP*pi)-16*shotP:pY-4
dot(bx+3,by+8,11,'rgba(0,0,0,.28)')
dot(bx,by,12,'#ffffff');ring(bx,by,12,'#141414',2);dot(bx,by,4,'#141414')
// Top-left TV broadcast scoreboard bug (updates to 1 - 0 when ball crosses goal line!)
const scored=shotP>.85
box(44,18,374,46,'#0f172a',8)
box(44,18,96,46,'#e23b2e',[8,0,0,8]);text('CUT',92,48,18,'#ffffff','Menlo',800)
box(140,18,92,46,'#1e293b');text(scored?'1 - 0':'0 - 0',186,48,22,'#facc15','Menlo',800)
box(232,18,96,46,'#1d4ed8');text('OPP',280,48,18,'#ffffff','Menlo',800)
text('88:4'+Math.floor(time),372,47,16,'#86efac','Menlo',700)
// Top-right LIVE SPORTS broadcast badge
box(764,18,160,46,'rgba(15,23,42,.86)',8)
dot(786,41,5,'#e23b2e');text('LIVE HD · 60P',856,47,13,'#f4ecd6','Menlo',700)
// Dramatic GOAL! broadcast banner flashing in when shot scores
if(scored){
 const gf=phase(3.85,4.35)
 local(480,282,0,()=>{
  c.save();c.globalAlpha=gf;c.scale(.86+.14*gf,.86+.14*gf)
  box(-184,-46,368,92,'rgba(15,23,42,.92)',14)
  box(-184,-46,12,92,'#facc15',[14,0,0,14])
  text('G O A L !',0,6,48,'#facc15','Helvetica Neue',800)
  text('88\'  绝杀破门  ·  解说高潮',0,34,14,'#f4ecd6','PingFang SC',700)
  c.restore()
 })
}
// Bottom tactical telemetry bar
box(44,500,880,26,'rgba(15,23,42,.72)',6)
c.textAlign='left';c.fillStyle='#f4ecd6';c.font='600 12px "Menlo"';c.fillText('POSSESSION  64%  |  SHOT SPEED  112 KM/H  |  TACTICAL CAM',62,517)
c.textAlign='center'
```

### X28 · 组装说明书

```json
{"parts":["brush","paper","stroke"],"events":["极简北欧说明书步骤徽章与零件清单就位","桌面沿虚线定位轴精准下降对接四条桌腿","螺栓旋紧箭头与锁紧提示泡完成步骤"]}
```

```js
// Authentic crisp Scandinavian flat-pack manual paper
bg('#f7f4eb')
frameBox(28,24,904,492,'#141414',2)
// Top-left bold circular Step Badge ("01")
dot(84,78,30,'#141414')
text('01',84,88,26,'#f7f4eb','Helvetica Neue',800)
c.textAlign='left'
c.fillStyle='#141414';c.font='800 22px "PingFang SC"';c.fillText('步骤一 · 对齐桌面与支架',130,74)
c.fillStyle='#57534e';c.font='600 12px "Menlo"';c.fillText('ASSEMBLY GUIDE  //  STEP 01 OF 03  //  NO TOOLS NEEDED',130,96)
c.textAlign='center'
// Top-right Parts Inventory Box (screws & hex key icon)
frameBox(698,46,204,106,'#141414',1.8)
line(698,74,902,74,'#141414',1.2)
text('PARTS LIST · 零件清单',800,65,11,'#141414','Menlo',800)
// Screw & L-wrench line icons
line(734,98,734,132,'#141414',3);line(724,98,744,98,'#141414',4)
text('×4',766,120,16,'#141414','Menlo',800)
path('M824 96H854V132','#141414',3.5)
text('×1',876,120,16,'#141414','Menlo',800)
// Bottom four orthographic table legs anchored cleanly on datum floor
line(144,446,720,446,'rgba(20,20,20,.25)',1.5)
const legXs=[264,344,516,596]
legXs.forEach((lx,i)=>{
 const ly=i%2===0?318:342,lh=446-ly
 box(lx,ly,20,lh,'#ede8dc',2);frameBox(lx,ly,20,lh,'#141414',2.5)
 // Pre-drilled mounting hole at top of each leg
 dot(lx+10,ly+8,3,'#141414')
})
// Animated tabletop descending smoothly along vertical dashed alignment guides
const dropP=phase(.5,3.2),topY=144+154*dropP
c.save();c.setLineDash([6,6])
;[274,606].forEach(gx=>line(gx,topY+28,gx,318,'#e23b2e',2))
c.restore()
// Crisp line-art tabletop slab with isometric depth bevel
box(222,topY,436,28,'#ffffff',3);frameBox(222,topY,436,28,'#141414',3)
line(222,topY+10,658,topY+10,'rgba(20,20,20,.2)',1.2)
;[274,606].forEach(bx=>{dot(bx,topY-12*(1-dropP),5,'#e23b2e')})
// Animated bolt-tightening circular arrows & confirmation bubble at t=3.2..4.5s
stroke('M190 250A28 28 0 1 1 212 288M206 278L214 290L200 292',phase(2.8,3.9),'#e23b2e',2.8,false)
const lockF=phase(3.4,4.2)
if(lockF>0){
 local(756,342,0,()=>{
  c.save();c.globalAlpha=lockF
  box(-98,-46,196,92,'#141414',12)
  dot(-58,0,18,'#f5c451')
  path('M-66 0L-60 7L-49 -6','#141414',3)
  c.textAlign='left'
  c.fillStyle='#f7f4eb';c.font='800 18px "PingFang SC"';c.fillText('CLICK!',-28,-4)
  c.fillStyle='#f5c451';c.font='600 12px "PingFang SC"';c.fillText('四点锁紧到位',-28,20)
  c.restore()
 })
}
c.textAlign='center'
```

### X29 · 白板讲课

```json
{"parts":["brush","paper","pen"],"events":["白板板擦抹去旧公式并点明复利主题","手持马克笔绘出坐标系与单利直线","复利红线陡峭分离并标出拐点突破"]}
```

```js
// Warm lecture-room wall backdrop
bg(grad('#dfd0b6','#c8b493'))
// Slightly angled anodized-aluminum framed magnetic whiteboard
local(480,268,-.022,()=>{
 c.save();c.shadowColor='rgba(36,24,14,.32)';c.shadowBlur=34;c.shadowOffsetY=14
 box(-404,-226,808,452,grad('#f4f4f2','#8b929a',240),14)
 c.restore()
 box(-394,-216,788,432,'#7c8791',10)
 box(-386,-208,772,416,'#f9f8f2',7)
 // Faint classroom whiteboard dot-matrix grid
 for(let gx=-340;gx<=340;gx+=24)for(let gy=-168;gy<=168;gy+=24)dot(gx,gy,1,'rgba(100,116,139,.18)')
 // Step 1: Felt eraser wiping away old formula on top right (t=0.25..1.05s)
 const wipe=phase(.25,1.05)
 c.save();c.beginPath();c.rect(24+320*wipe,-188,330,64);c.clip()
 text('收益 = 本金 × 利率',186,-148,20,'#78868a','PingFang SC',600)
 c.restore()
 if(time<1.12){
  box(14+320*wipe,-174,56,42,'#eab308',6);box(14+320*wipe,-138,56,8,'#334155',3)
 }
 // Lecture title & subtle highlighter underline
 c.textAlign='left'
 c.fillStyle='#1e293b';c.font='800 28px "PingFang SC"';c.fillText('复利是怎样发生的？',-332,-144)
 c.fillStyle='#64748b';c.font='600 11px "Menlo"';c.fillText('LECTURE 29 · LINEAR VS COMPOUND GROWTH',-332,-120)
 c.textAlign='center'
 // Shaded growth-gap wedge fading in once compound curve pulls away
 const gapF=phase(3.8,4.6)
 if(gapF>0){
  c.save();c.globalAlpha=.14*gapF
  path('M-282 146C-72 114 128 74 266 -136L266 -14Z','#e23b2e')
  c.restore()
 }
 // Step 2..4: Hand-held marker (via pen helper when root.id==='artX29') draws axes, linear & compound curve
 stroke('M-282 -96V146H298',phase(.2,1.35),'#334155',3.8,true)
 stroke('M-282 144L266 -14',phase(1.3,2.55),'#2f858a',4,true)
 stroke('M-282 144C-72 114 128 74 266 -136',phase(2.55,4.35),'#e23b2e',5.5,true)
 // Axis arrowheads & curve callout annotations
 c.save();c.globalAlpha=phase(1.1,1.6)
 path('M-288 -86L-282 -100L-276 -86Z','#334155');path('M288 140L302 146L288 152Z','#334155')
 text('价值 V',-322,-84,13,'#475569','PingFang SC',700);text('时间 T',284,174,13,'#475569','PingFang SC',700)
 c.restore()
 c.save();c.globalAlpha=phase(3.9,4.65)
 // Inflection point ring & key takeaway label
 ring(68,62,15,'#e23b2e',2.4)
 text('拐点分离',68,98,13,'#e23b2e','PingFang SC',800)
 box(168,-166,118,30,'rgba(226,59,46,.12)',8)
 text('复利曲线',227,-146,16,'#e23b2e','PingFang SC',800)
 text('单利直线',234,20,16,'#2f858a','PingFang SC',800)
 c.restore()
 // Bottom aluminum marker tray & colorful dry-erase pens
 box(-260,214,520,16,'#cbd5e1',4)
 box(-190,206,68,8,'#1e293b',4);box(-108,206,68,8,'#e23b2e',4);box(-26,206,68,8,'#2f858a',4)
})
```

### X30 · 电影预告片

```json
{"parts":["brush","paper"],"events":["2.39:1宽银幕暗青橙光大气层拉开","剪影城市与横向电影镜头眩光横扫","宽字距预告片名缓慢推近定格"]}
```

```js
// Dramatic teal-and-orange cinema atmosphere sky
bg(grad('#09111f','#172438'))
const drift=phase(0,5.6)
// Burning amber horizon flare sweeping behind skyline
shade(360+210*drift,278,340,'#d96a2b99')
shade(480,290,240,'#f5c45144')
// Distant layered atmospheric metropolis silhouettes
c.save();c.globalAlpha=.48;city(404,'#142033','#f5c451',-32*drift);c.restore()
city(438,'#070b14','#f5c451',-64*drift)
// Anamorphic cyan horizontal cinema lens flare streak
const flareA=.32+.18*sin(time*1.4)
c.save();c.globalAlpha=flareA
box(0,268,960,3,'#38bdf8')
shade(480,270,180,'#38bdf833')
c.restore()
// Drifting warm embers across frame
many(46,(i,a,b)=>{
 const ex=(a*960+time*(22+b*36))%960,ey=440-((b*320+time*(18+a*28))%340)
 dot(ex,ey,1+a*1.8,i%3?'rgba(253,186,116,.65)':'rgba(255,244,214,.45)')
})
// Monumental wide-tracked trailer title with subtle cinematic slow push-in
const fTitle=phase(.8,2.6),fSub=phase(2.2,3.6)
local(480,266,0,()=>{
 const sc=.94+.09*drift
 c.scale(sc,sc)
 c.save();c.globalAlpha=fTitle
 c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=24
 text('暮   色   将   至',0,12,68,'#f4ecd6','PingFang SC',800)
 c.restore()
 c.save();c.globalAlpha=fSub
 line(-176,38,176,38,'rgba(245,196,81,.65)',1.5)
 text('N E X T   E P I S O D E   ·   C O M I N G   S O O N',0,68,14,'#f5c451','Menlo',700)
 c.restore()
})
// Subtle 35mm cinema grain before letterbox bars
noise(1200,'rgba(255,244,220,.05)')
// Authentic 2.39:1 anamorphic matte-black letterbox bars
box(0,0,960,72,'#000000')
box(0,468,960,72,'#000000')
c.save();c.globalAlpha=phase(2.6,3.8)
text('下 期 预 告   ·   频 道 特 别 企 划   ·   EP.11',480,508,12,'rgba(244,236,214,.58)','PingFang SC',600)
c.restore()
```

### X31 · 数学证明讲课

```json
{"parts":["brush","paper","stroke"],"events":["深蓝黑板坐标网格与直角三角形落笔","三边几何面积方块依次展开可视化验证","右侧四步严谨推演与金色结论框定格"]}
```

```js
// 3Blue1Brown-inspired deep slate mathematics chalkboard
bg('#101824')
shade(300,285,320,'#1e3a5f55')
grid(32,'rgba(148,163,184,.07)')
// Top lecture header bar
c.textAlign='left'
c.fillStyle='#94a3b8';c.font='600 11px "Menlo"';c.fillText('MATHEMATICAL PROOF // PYTHAGOREAN THEOREM',48,46)
c.fillStyle='#f4ecd6';c.font='800 24px "PingFang SC"';c.fillText('勾股定理 · 几何面积证明',48,78)
c.textAlign='center'
// Left visual proof stage: right triangle (a=3, b=4, c=5) scaled cleanly (1 unit = 32px)
// Vertices: C=(354,366), A=(258,366) [a=96px], B=(354,238) [b=128px]
const pTri=phase(.15,1.5),pSqA=phase(1.2,2.2),pSqB=phase(1.8,2.8),pSqC=phase(2.5,3.7)
// Square on side a (3x3 = 9, bottom cobalt square)
if(pSqA>0){
 c.save();c.globalAlpha=.85*pSqA
 box(258,366,96,96,'rgba(56,189,248,.22)',2);frameBox(258,366,96,96,'#38bdf8',2)
 for(let k=1;k<3;k++){line(258+k*32,366,258+k*32,462,'rgba(56,189,248,.35)',1);line(258,366+k*32,354,366+k*32,'rgba(56,189,248,.35)',1)}
 text('a² = 9',306,420,16,'#7dd3fc','Georgia',700)
 c.restore()
}
// Square on side b (4x4 = 16, right emerald square)
if(pSqB>0){
 c.save();c.globalAlpha=.85*pSqB
 box(354,238,128,128,'rgba(52,211,153,.2)',2);frameBox(354,238,128,128,'#34d399',2)
 for(let k=1;k<4;k++){line(354+k*32,238,354+k*32,366,'rgba(52,211,153,.32)',1);line(354,238+k*32,482,238+k*32,'rgba(52,211,153,.32)',1)}
 text('b² = 16',418,308,17,'#6ee7b7','Georgia',700)
 c.restore()
}
// Square on hypotenuse c (5x5 = 25, tilted warm gold square)
if(pSqC>0){
 c.save();c.globalAlpha=.88*pSqC
 path('M258 366L354 238L226 142L130 270Z','rgba(245,196,81,.22)')
 path('M258 366L354 238L226 142L130 270Z','#f5c451',2.2)
 text('c² = 25',242,262,18,'#fde047','Georgia',800)
 c.restore()
}
// Crisp animated right-triangle outline & right-angle marker
stroke('M258 366H354V238Z',pTri,'#f4ecd6',3.6,false)
c.save();c.globalAlpha=pTri
frameBox(338,350,16,16,'#f5c451',2)
text('a = 3',306,356,14,'#7dd3fc','Georgia',700)
text('b = 4',380,308,14,'#6ee7b7','Georgia',700)
text('c = 5',290,296,15,'#fde047','Georgia',800)
c.restore()
// Right-hand formal step-by-step deduction panel
box(534,88,378,396,'rgba(255,255,255,.04)',14)
frameBox(534,88,378,396,'rgba(148,163,184,.18)',1.2)
const proof=[
 {step:'GIVEN',eq:'Rt△ABC 中，∠C = 90°',sub:'已知两直角边 a = 3，b = 4',col:'#cbd5e1',d:.6},
 {step:'STEP 01',eq:'a² + b² = 3² + 4²',sub:'分别以两直角边向外作正方形',col:'#7dd3fc',d:1.5},
 {step:'STEP 02',eq:'9 + 16 = 25 = c²',sub:'两小正方形面积之和等于斜边面积',col:'#6ee7b7',d:2.4},
 {step:'Q.E.D.',eq:'c = √(9 + 16) = 5',sub:'推演完毕，斜边长度唯一确定',col:'#f5c451',d:3.3,final:true},
]
proof.forEach((p,i)=>{
 const pf=phase(p.d,p.d+.75),ry=114+i*88
 c.save();c.globalAlpha=pf
 if(p.final){
  box(554,ry-8,338,74,'rgba(245,196,81,.14)',10)
  c.strokeStyle='#f5c451';c.lineWidth=2;c.beginPath();c.roundRect(554,ry-8,338,74,10);c.stroke()
 }
 c.textAlign='left'
 c.fillStyle=p.final?'#f5c451':'#94a3b8';c.font='700 10px "Menlo"';c.fillText(p.step,568,ry+12)
 c.fillStyle=p.col;c.font='700 22px "Georgia"';c.fillText(p.eq,568,ry+38)
 c.fillStyle='#94a3b8';c.font='500 12px "PingFang SC"';c.fillText(p.sub,568,ry+58)
 c.restore()
})
c.textAlign='center'
```
