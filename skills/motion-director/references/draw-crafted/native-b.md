# Cutroom 精制旗舰动效 · 下篇（DT1–PN3）

本分片存放 Cutroom 原生 10 大材质家族后 5 组（15 款）高精 2.5D/3D 实时源码。

### DT1 · 等宽遥测与实体图表

```json
{"parts":["brush"],"events":["暗色精密坐标系与网格刻度建立","四代性能实体柱体依次生长并带出等宽数值","峰值柱高亮与倍数增幅徽章定格"]}
```

```js
bg('#0e1116')
// Subtle architectural telemetry grid
for(let x=92;x<=868;x+=97)line(x,96,x,442,'rgba(148,163,184,.08)',1)
for(let y=126;y<=442;y+=79)line(92,y,868,y,'rgba(148,163,184,.12)',1)
// Top editorial header & unit badge
c.textAlign='left'
c.fillStyle='#f8fafc';c.font='800 28px "PingFang SC"';c.fillText('算力吞吐实测遥测',92,66)
c.fillStyle='#64748b';c.font='600 13px "Menlo"';c.fillText('THROUGHPUT BENCHMARK · UNIT: TFLOPS (FP8)',92,90)
c.textAlign='center'
box(726,44,142,32,'#149a5822',6);c.strokeStyle='#149a58';c.lineWidth=1.2;c.strokeRect(726,44,142,32)
text('+8.17× PEAK',797,65,13,'#34d399','Menlo',800)
// Y-axis ticks
c.textAlign='right'
;['1000','750','500','250','0'].forEach((v,i)=>{
 c.fillStyle='#64748b';c.font='600 12px "Menlo"';c.fillText(v,78,130+i*79)
})
c.textAlign='center'
// Four physical tabular bars with metallic top cap & value readout
const data=[
 {lbl:'GEN 1',val:120,col:'#334155',hi:false},
 {lbl:'GEN 2',val:340,col:'#475569',hi:false},
 {lbl:'GEN 3',val:620,col:'#64748b',hi:false},
 {lbl:'ULTRA',val:980,col:'#149a58',hi:true},
]
data.forEach((d,i)=>{
 const f=phase(.35+i*.48,1.55+i*.48)
 const x=142+i*182,w=112,h=Math.max(4,310*(d.val/1000)*f),y=442-h
 if(d.hi){c.save();c.shadowColor='#149a5855';c.shadowBlur=26}
 box(x,y,w,h,d.col,[6,6,0,0])
 if(d.hi)c.restore()
 // Crisp machined top bevel cap
 box(x,y,w,5,d.hi?'#6ee7b7':'#94a3b8',[6,6,0,0])
 // Value counter above bar
 text(String(Math.round(d.val*f)),x+w/2,y-14,d.hi?26:20,d.hi?'#34d399':'#e2e8f0','Menlo',800)
 text(d.lbl,x+w/2,474,14,d.hi?'#f8fafc':'#94a3b8','Menlo',700)
})
// Baseline axis
line(92,442,868,442,'#94a3b8',2)
// Callout annotation arrow on peak bar
const pk=phase(2.8,3.8)
c.globalAlpha=pk
line(478,156,668,156,'#34d399',1.8);dot(668,156,4.5,'#34d399')
box(320,136,158,38,'#132a22',6);text('980 TFLOPS',399,160,15,'#6ee7b7','Menlo',800)
c.globalAlpha=1
```

### DT2 · 空间航线与流场地图

```json
{"parts":["brush"],"events":["经纬投影底图与全球枢纽节点显现","发光贝塞尔航线弧逐条贯通东西半球","实时流量脉冲与核心节点数据卡片定格"]}
```

```js
bg('#0c121e')
// Subtle latitude / longitude projection curves
c.strokeStyle='rgba(148,163,184,.1)';c.lineWidth=1
for(let i=1;i<7;i++){
 c.beginPath();c.ellipse(480,275,440,i*42,0,0,pi*2);c.stroke()
}
for(let j=-4;j<=4;j++){
 c.beginPath();c.ellipse(480,275,Math.abs(j)*96+24,230,0,0,pi*2);c.stroke()
}
// Stylized vector continent silhouettes (high-contrast matte slate)
const land='#19253a',landEdge='#283a59'
const poly=(pts)=>{
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 c.fillStyle=land;c.fill();c.strokeStyle=landEdge;c.lineWidth=1.4;c.stroke()
}
poly([[110,138],[264,124],[312,208],[242,272],[174,256],[122,192]]) // NA
poly([[232,298],[308,322],[288,438],[240,424],[214,344]]) // SA
poly([[426,126],[534,116],[566,192],[462,216],[414,174]]) // EU
poly([[446,232],[554,238],[576,368],[502,422],[442,324]]) // AF
poly([[564,124],[796,134],[838,238],[732,294],[614,264],[566,196]]) // ASIA
poly([[728,348],[832,356],[818,424],[738,412]]) // AU
// Hub nodes
const hubs=[
 {id:'SFO',x:164,y:212},
 {id:'NYC',x:274,y:204},
 {id:'LON',x:458,y:168},
 {id:'SIN',x:706,y:284},
 {id:'TYO',x:796,y:202},
]
const routes=[[0,1],[1,2],[2,3],[3,4],[0,4],[2,4]]
routes.forEach(([a,b],i)=>{
 const A=hubs[a],B=hubs[b],mx=(A.x+B.x)/2,my=Math.min(A.y,B.y)-46-i*8
 const f=phase(.3+i*.42,1.9+i*.42)
 c.beginPath();c.moveTo(A.x,A.y);c.quadraticCurveTo(mx,my,B.x,B.y)
 c.strokeStyle='rgba(56,189,248,.18)';c.lineWidth=1.8;c.stroke()
 if(f>0){
  c.beginPath()
  for(let k=0;k<=24*f;k++){
   const t0=k/24,qx=(1-t0)*(1-t0)*A.x+2*(1-t0)*t0*mx+t0*t0*B.x,qy=(1-t0)*(1-t0)*A.y+2*(1-t0)*t0*my+t0*t0*B.y
   k?c.lineTo(qx,qy):c.moveTo(qx,qy)
  }
  c.strokeStyle=i===4?'#f97316':'#38bdf8';c.lineWidth=2.6;c.stroke()
  // Moving packet pulse
  const p=(time*.45+i*.19)%1
  const px=(1-p)*(1-p)*A.x+2*(1-p)*p*mx+p*p*B.x,py=(1-p)*(1-p)*A.y+2*(1-p)*p*my+p*p*B.y
  c.save();c.shadowColor='#38bdf8';c.shadowBlur=14;dot(px,py,4.5,'#e0f2fe');c.restore()
 }
})
hubs.forEach((h,i)=>{
 ring(h.x,h.y,8+sin(time*3+i)*4,'rgba(56,189,248,.45)',1.5)
 dot(h.x,h.y,5,'#38bdf8')
 box(h.x-22,h.y+10,44,18,'rgba(12,18,30,.85)',4)
 text(h.id,h.x,h.y+23,11,'#e2e8f0','Menlo',700)
})
box(42,34,314,54,'rgba(15,23,42,.88)',10);c.strokeStyle='rgba(56,189,248,.35)';c.lineWidth=1.2;c.strokeRect(42,34,314,54)
c.textAlign='left';c.fillStyle='#f8fafc';c.font='800 18px "PingFang SC"';c.fillText('全球流场航线 · 5 枢纽互联',60,60)
c.fillStyle='#38bdf8';c.font='600 12px "Menlo"';c.fillText('LATENCY 18.4ms · 6 ACTIVE ROUTES',60,78)
c.textAlign='center'
```

### DT3 · 3B1B几何演化与声波地形

```json
{"parts":["brush"],"events":["黑板坐标系与采样点云对齐原点","连续几何插值变形拟合傅里叶曲线","31 阶声波地形柱律动收束"]}
```

```js
bg('#0c0f16')
// 3Blue1Brown crisp Cartesian coordinate plane
const ox=480,oy=292
for(let x=80;x<=880;x+=50)line(x,56,x,476,'rgba(96,165,250,.08)',1)
for(let y=92;y<=476;y+=50)line(80,y,880,y,'rgba(96,165,250,.08)',1)
line(80,oy,880,oy,'rgba(226,232,240,.45)',1.8)
line(ox,56,ox,476,'rgba(226,232,240,.45)',1.8)
// Morph parameter: raw wave -> harmonic curve -> acoustic terrain
const morph=phase(.8,3.2),bars=phase(2.4,4.4)
// Reference ghost curve (before)
c.beginPath()
for(let i=0;i<=120;i++){
 const f=i/120,x=120+f*720,vx=(f-.5)*4*pi
 const y=oy-sin(vx)*72
 i?c.lineTo(x,y):c.moveTo(x,y)
}
c.strokeStyle='rgba(148,163,184,.28)';c.lineWidth=2;c.setLineDash([6,6]);c.stroke();c.setLineDash([])
// Live morphed Fourier wave
c.save();c.shadowColor='#38bdf8';c.shadowBlur=16
c.beginPath()
for(let i=0;i<=140;i++){
 const f=i/140,x=120+f*720,vx=(f-.5)*4*pi
 const yA=sin(vx)*72
 const yB=(sin(vx)+.48*sin(vx*2+time*1.5)+.28*cos(vx*3-time))*86
 const y=oy-(yA+(yB-yA)*morph)
 i?c.lineTo(x,y):c.moveTo(x,y)
}
c.strokeStyle='#38bdf8';c.lineWidth=3.6;c.stroke();c.restore()
// 31-bar harmonic acoustic terrain pluck underneath
for(let k=0;k<31;k++){
 const f=k/30,x=150+f*660,vx=(f-.5)*4*pi
 const amp=Math.abs(sin(vx+time*1.8)*.7+cos(vx*2.5-time*2.4)*.45)*112*bars
 const col=k%5===0?'#f59e0b':'#38bdf8'
 box(x-5,oy-amp*.55,10,amp,col+'88',3)
 dot(x,oy-amp*.55,3.2,col)
}
// Mathematical label badge
box(72,40,360,46,'rgba(15,23,42,.88)',8);c.strokeStyle='rgba(56,189,248,.4)';c.lineWidth=1.2;c.strokeRect(72,40,360,46)
text('f(x) = sin(x) + 0.48·sin(2x) + 0.28·cos(3x)',252,69,14,'#e0f2fe','Menlo',700)
text('3B1B GEOMETRIC MORPH · ACOUSTIC TERRAIN',480,508,13,'#94a3b8','Menlo',600)
```

### KT1 · 双年展杂志严选版式

```json
{"parts":["brush"],"events":["瑞士网格与高对比杂志色块锁位","巨幅无衬线主标题阶梯切入","副标与期号细线编排定格"]}
```

```js
bg('#f2e9d2')
// Swiss architectural 12-column grid hairlines
for(let i=0;i<=12;i++)line(48+i*72,36,48+i*72,504,'rgba(29,42,104,.09)',1)
// Top masthead bar
line(48,74,912,74,'#1d2a68',3)
c.textAlign='left';c.fillStyle='#1d2a68';c.font='800 15px "Menlo"'
c.fillText('CUTROOM BIENNALE · VOL. 2026',48,62)
c.textAlign='right';c.fillText('SWISS EDITORIAL GRID',912,62)
c.textAlign='center'
// Bold asymmetric sun-yellow hero poster block
const blk=phase(0,1.1)
box(48,96,576*blk,266,'#f6c23e')
// Deep indigo counter-block on right
const rBlk=phase(.5,1.6)
box(648,96,264,266*rBlk,'#1d2a68')
// Massive crisp headline inside yellow block
const h1=phase(.35,1.45),h2=phase(.75,1.85)
c.save();c.beginPath();c.rect(48,96,576,266);c.clip()
c.textAlign='left'
c.fillStyle='#1d2a68';c.font='900 94px "Helvetica Neue","PingFang SC"'
c.fillText('DESIGN',76,204+80*(1-h1))
c.fillText('SYSTEM',76,310+80*(1-h2))
c.restore()
// Indigo right column geometric graphic & edition number
c.globalAlpha=phase(1.2,2.2)
dot(780,192,56,'#f6c23e');dot(780,192,22,'#1d2a68')
text('NO. 04',780,298,28,'#f2e9d2','Menlo',800)
text('3-COLOR DISCIPLINE',780,332,12,'#f6c23e','Menlo',700)
c.globalAlpha=1
// Bottom editorial rule + 3 column footer
line(48,386,912,386,'#1d2a68',2)
const foot=phase(1.6,2.8)
c.globalAlpha=foot;c.textAlign='left'
c.fillStyle='#1d2a68';c.font='800 26px "PingFang SC"';c.fillText('双年展杂志严选 · 极简巨幅排版',48,434)
c.fillStyle='#4b5563';c.font='600 15px "PingFang SC"';c.fillText('90% 留白秩序 + 2~3 色强反差节奏，小屏封面一眼抓人',48,468)
box(768,412,144,46,'#1d2a68');c.textAlign='center';text('2026 / 12',840,441,17,'#f6c23e','Menlo',800)
c.globalAlpha=1
```

### KT2 · 重音快切与机械翻牌

```json
{"parts":["brush"],"events":["机场机械翻牌矩阵高能滚动","重音节拍锁定目标关键数字","朱红警示标签弹出完成视觉冲击"]}
```

```js
bg('#0c0e13')
// Industrial matte enclosure frame
box(56,56,848,428,'#151821',18);c.strokeStyle='rgba(255,255,255,.1)';c.lineWidth=1.5;c.strokeRect(56,56,848,428)
// Top accent bar & beat indicators
box(88,88,184,30,'#e84c1e',6);text('BEAT LOCK · FLAP',180,108,13,'#fff','Menlo',800)
for(let b=0;b<4;b++){
 const active=Math.floor(time*2)%4===b
 dot(810+b*20,103,5,active?'#e84c1e':'#334155')
}
// 5 mechanical split-flap tiles landing on "9 8 0 X !"
const target=['9','8','0','T','+']
const pool='0123456789ABCDEFGHXKT+'
target.forEach((ch,i)=>{
 const x=94+i*158,y=158,w=138,h=214
 const lockAt=1.1+i*.48
 const locked=time>=lockAt
 const flipSpeed=Math.floor(time*14+i*3)
 const shown=locked?ch:pool[flipSpeed%pool.length]
 const flipPhase=locked?0:(time*14+i*3)%1
 // Tile body with realistic mechanical bevel
 c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=18;c.shadowOffsetY=8
 box(x,y,w,h,'#1e2330',12);c.restore()
 box(x+4,y+4,w-8,h/2-5,'#262c3c',[9,9,2,2])
 box(x+4,y+h/2+2,w-8,h/2-6,'#1a1f2b',[2,2,9,9])
 // Glyph
 text(shown,x+w/2,y+146,112,locked&&(i>=3)?'#e84c1e':'#f8fafc','Menlo',800)
 // Center mechanical hinge split & pins
 box(x,y+h/2-2,w,4,'#090b10')
 box(x-3,y+h/2-12,7,24,'#475569',2);box(x+w-4,y+h/2-12,7,24,'#475569',2)
 // Mid-flip shading bar when rolling
 if(!locked){
  const hFlap=Math.abs(cos(flipPhase*pi))*h/2
  box(x+4,y+h/2-hFlap,w-8,hFlap,'rgba(255,255,255,.07)')
 }
})
// Bottom punchline banner
const fin=phase(3.2,4.1)
c.globalAlpha=fin
text('重音快切 · 机械翻牌高能数据冲击',480,432,26,'#f4f1ea','PingFang SC',800)
c.globalAlpha=1
```

### KT3 · 1080p与390px字号保底

```json
{"parts":["brush"],"events":["1080p 桌面画幅与 390px 手机安全尺双屏对照","字号保底标尺与字幕安全区实测高亮","全平台清晰度质检通过印章定格"]}
```

```js
bg('#13161d')
// Left: 1080p desktop frame specimen
box(42,52,552,436,'#1b202b',14);c.strokeStyle='rgba(255,255,255,.1)';c.lineWidth=1.5;c.strokeRect(42,52,552,436)
box(66,76,174,28,'#2563eb',6);text('1920 × 1080 STAGE',153,95,12,'#fff','Menlo',700)
c.textAlign='left'
c.fillStyle='#f8fafc';c.font='800 44px "PingFang SC"';c.fillText('主标题 88px',66,178)
c.fillStyle='#cbd5e1';c.font='700 28px "PingFang SC"';c.fillText('副标题 56px · 手机清晰可读',66,232)
c.fillStyle='#94a3b8';c.font='600 18px "PingFang SC"';c.fillText('正文保底 >= 28px（1080p）绝不糊字',66,278)
// Subtitle safe zone indicator at bottom of 1080p preview
const safe=phase(.8,2.2)
box(66,382,504,76,`rgba(20,154,88,${.18*safe})`,10)
c.strokeStyle='#149a58';c.lineWidth=2;c.setLineDash([6,4]);c.strokeRect(66,382,504,76);c.setLineDash([])
c.textAlign='center';text('底部字幕安全避让区 (y >= 876px)',318,426,16,'#6ee7b7','PingFang SC',700)
// Right: 390px mobile viewport simulation
const mob=phase(.5,1.8)
local(768,270,0,()=>{
 c.scale(.92+.08*mob,.92+.08*mob)
 box(-124,-216,248,432,'#0b0d12',28);c.strokeStyle='#475569';c.lineWidth=3;c.strokeRect(-124,-216,248,432)
 box(-38,-202,76,12,'#1e293b',6)
 box(-108,-172,216,122,'#1e293b',10)
 text('390px 手机实测',0,-132,14,'#38bdf8','PingFang SC',700)
 text('清晰零裁切',0,-94,24,'#f8fafc','PingFang SC',800)
 // Legibility check rows
 const checks=['字号 >= 28px PASS','对比度 >= 7:1 PASS','无字幕重叠 PASS']
 checks.forEach((s,i)=>{
  const ok=phase(1.8+i*.45,2.5+i*.45)
  box(-108,-24+i*62,216,46,'#11241c',8)
  c.strokeStyle=`rgba(52,211,153,${ok})`;c.lineWidth=1.5;c.strokeRect(-108,-24+i*62,216,46)
  text(s,0,4+i*62,14,'#6ee7b7','Menlo',700)
 })
})
```

### TC1 · 离屏纸纹与孔版错位印刷

```json
{"parts":["brush"],"events":["暖档案纸肌理与青红孔版双色分版显现","错位套印视差滑入档案拼贴","手工印戳与高反差编目定格"]}
```

```js
bg('#f3ebd9')
// Tactile recycled paper grain
many(650,(i,a,b)=>box(a*960,b*540,2+rand(i)*6,1.2,'rgba(98,78,52,.08)'))
// Risograph two-plate misregistration offset (teal + fluorescent coral)
const shift=phase(0,2.4)
const ox=7*(1-shift*.45),oy=5*(1-shift*.45)
// Background geometric risograph shapes (cyan plate then coral plate with multiply feel)
c.save();c.globalCompositeOperation='multiply'
// Teal plate
dot(290-ox,245-oy,134,'rgba(18,124,142,.72)')
box(470-ox,110-oy,384,210,'rgba(18,124,142,.68)',6)
// Coral plate offset
dot(290+ox,245+oy,134,'rgba(232,74,58,.72)')
box(470+ox,110+oy,384,210,'rgba(232,74,58,.68)',6)
c.restore()
// Halftone dots over riso circle
many(16,i=>many(16,j=>{
 const dx=(i-7.5)*16,dy=(j-7.5)*16
 if(dx*dx+dy*dy<122*122)dot(290+dx,245+dy,2.4,'rgba(243,235,217,.35)')
}))
// Tactile archival dossier card pasted on top with sharp offset shadow
const card=phase(.9,2.2)
local(560,308,-.03*card,()=>{
 c.scale(.92+.08*card,.92+.08*card)
 box(-222,-130,456,268,'rgba(24,22,20,.25)',4) // sharp print shadow
 box(-230,-138,456,268,'#fbf7ec',4);c.strokeStyle='#1d1b18';c.lineWidth=2.5;c.strokeRect(-230,-138,456,268)
 // Red tape strips
 box(-200,-152,68,20,'rgba(232,74,58,.78)',2);box(130,-152,68,20,'rgba(18,124,142,.78)',2)
 c.textAlign='left'
 c.fillStyle='#1d1b18';c.font='800 32px "PingFang SC"';c.fillText('孔版错位套印档案',-196,-64)
 c.fillStyle='#e84a3a';c.font='700 14px "Menlo"';c.fillText('RISOGRAPH · 2-PLATE REGISTRATION',-196,-30)
 c.fillStyle='#4a443c';c.font='500 16px "PingFang SC"'
 c.fillText('· 青红油墨叠印产生天然复古厚重感',-196,18)
 c.fillText('· 锐利偏移投影替代廉价高斯发光',-196,52)
 c.fillText('· 适合调查纪实与历史人物专题',-196,86)
})
c.textAlign='center'
text('ARCHIVE #019 · PRINT EDITION',188,468,14,'#1d1b18','Menlo',800)
```

### TC2 · Z轴多层折纸视差灯箱

```json
{"parts":["brush","paper"],"events":["七层暖金剪纸灯箱沿 Z 轴逐层展开","背光景深渐变与呼吸推进机位","中景核心剪影在暖光中浮现"]}
```

```js
bg('#171311')
const zoom=1+phase(0,4.8)*.16
const cx=480,cy=270
// Warm glowing amber heart deep inside the lightbox
shade(cx,cy,320,'#ffd27d99')
shade(cx,cy,180,'#fff5d6cc')
// 7 concentric paper-cut depth planes from back (bright gold) to front (deep umber)
const cols=['#f7d99b','#ebb86a','#d99145','#b86730','#8a4324','#592718','#2e1510']
for(let i=0;i<7;i++){
 const depth=1+(i/6)*.45
 const sc=zoom*(.34+i*.125)*(.94+.06*phase(i*.28,i*.28+1.2))
 const px=cx+sin(time*.8)*14*(i/6),py=cy+cos(time*.6)*8*(i/6)
 const w=880*sc,h=500*sc
 c.save()
 c.shadowColor='rgba(10,5,2,.55)';c.shadowBlur=26;c.shadowOffsetY=6
 // Outer solid frame with carved organic arch opening
 c.beginPath()
 c.rect(-40,-40,1040,620)
 // Cut inner arch clockwise/counterclockwise via evenodd
 const rx=w*.42,ry=h*.41
 c.moveTo(px-rx,py+ry)
 c.lineTo(px-rx,py-ry*.2)
 c.quadraticCurveTo(px-rx,py-ry,px,py-ry)
 c.quadraticCurveTo(px+rx,py-ry,px+rx,py-ry*.2)
 c.lineTo(px+rx,py+ry)
 c.closePath()
 c.fillStyle=cols[i];c.fill('evenodd')
 c.restore()
 // Organic cut hills along bottom of deeper layers
 if(i<5){
  c.beginPath();c.moveTo(0,540)
  for(let x=0;x<=960;x+=16){
   const y=365+i*24-sin(x*.012+i*1.3)*(28-i*3)
   c.lineTo(x,y)
  }
  c.lineTo(960,540);c.closePath()
  c.fillStyle=cols[i+1];c.fill()
 }
}
// Crisp center lightbox focal silhouette (minimal floating beacon)
dot(cx,cy-12,18,'#fffaf0')
box(326,472,308,34,'rgba(23,19,17,.84)',17)
text('Z-PLANE POP-UP LIGHTBOX · 7 LAYERS',480,494,12,'#f7d99b','Menlo',700)
```

### TC3 · 克制点阵雷达与双曝光

```json
{"parts":["brush"],"events":["深石板点阵网格与同心雷达刻度亮起","光学扫掠扇区定位异常瓶颈节点","精准坐标标注与诊断结论定格"]}
```

```js
bg('#0b0f14')
// Crisp fine dot-matrix substrate
for(let x=48;x<=912;x+=24)for(let y=48;y<=492;y+=24)dot(x,y,1,'rgba(148,163,184,.16)')
const cx=360,cy=270
// Concentric optical radar rings & crosshairs
;[56,112,168,216].forEach((r,i)=>ring(cx,cy,r,`rgba(56,189,248,${.14+i*.06})`,i===3?2:1.2))
line(cx-230,cy,cx+230,cy,'rgba(56,189,248,.16)',1)
line(cx,cy-230,cx,cy+230,'rgba(56,189,248,.16)',1)
// Sweeping optical beam wedge
const ang=time*1.35-pi/2
c.save()
const g=c.createRadialGradient(cx,cy,0,cx,cy,216)
g.addColorStop(0,'rgba(56,189,248,.32)');g.addColorStop(1,'rgba(56,189,248,.02)')
c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,216,ang-.65,ang);c.closePath()
c.fillStyle=g;c.fill()
line(cx,cy,cx+cos(ang)*216,cy+sin(ang)*216,'#38bdf8',2.4)
c.restore()
// Detected anomaly targets with restrained pulse rings
const targets=[
 {x:cx+88,y:cy-74,lbl:'BOTTLENECK #1',ms:'142 ms',hot:true},
 {x:cx-108,y:cy+58,lbl:'CACHE MISS',ms:'68 ms',hot:false},
 {x:cx+116,y:cy+84,lbl:'IO WAIT',ms:'41 ms',hot:false},
]
targets.forEach((tg,i)=>{
 const p=(time*.9+i*.3)%1
 ring(tg.x,tg.y,6+p*22,tg.hot?`rgba(249,115,22,${1-p})`:`rgba(56,189,248,${1-p})`,2)
 dot(tg.x,tg.y,5.5,tg.hot?'#f97316':'#38bdf8')
})
// Right-side restrained diagnostic telemetry card
box(616,96,296,348,'#111722',12);c.strokeStyle='rgba(56,189,248,.28)';c.lineWidth=1.4;c.strokeRect(616,96,296,348)
c.textAlign='left'
c.fillStyle='#38bdf8';c.font='700 12px "Menlo"';c.fillText('OPTICAL DIAGNOSTIC · SCAN',640,132)
c.fillStyle='#f8fafc';c.font='800 24px "PingFang SC"';c.fillText('性能瓶颈定位',640,168)
targets.forEach((tg,i)=>{
 const ry=198+i*74
 box(640,ry,248,58,'#0b0f14',8)
 box(640,ry,5,58,tg.hot?'#f97316':'#38bdf8',[8,0,0,8])
 c.fillStyle='#e2e8f0';c.font='700 13px "Menlo"';c.fillText(tg.lbl,658,ry+24)
 c.fillStyle=tg.hot?'#fb923c':'#7dd3fc';c.font='700 16px "Menlo"';c.fillText(tg.ms,658,ry+46)
})
c.textAlign='center'
```

### M3D1 · CSS 3D活体啮合机械台

```json
{"parts":["solid"],"project":true,"events":["精加工钛铝齿轮基座与传动轴落位","三组精密啮合齿轮联动咬合运转","机械状态指示灯与传动比读数定格"]}
```

```js
scene.background=new T.Color(0xede7da)
scene.fog=new T.Fog(0xede7da,14,30)
key.intensity=2.6;key.position.set(-4,9,6)
const rim=new T.DirectionalLight(0xc2dcff,1.2);rim.position.set(7,4,-6);scene.add(rim)
// Precision machined plinth + dark anodized gear bed
slab(0,-.76,0,8.2,.36,5.2,.4,0x272a32,{roughness:.38,metalness:.62})
slab(0,-.48,0,7.6,.18,4.6,.3,0x16181e,{roughness:.45,metalness:.55})
// Brass rail accents
slab(0,-.36,-1.95,6.8,.06,.12,.02,0xc89a4b,{roughness:.25,metalness:.86})
slab(0,-.36,1.95,6.8,.06,.12,.02,0xc89a4b,{roughness:.25,metalness:.86})
// Helper to build detailed multi-part precision gear
function makeGear(r,teeth,thick,color,x,z,metal=.78){
 const g=new T.Group();g.position.set(x,0,z)
 const rimMesh=new T.Mesh(new T.CylinderGeometry(r,r,thick,48),new T.MeshStandardMaterial({color,metalness:metal,roughness:.24}))
 g.add(rimMesh)
 const recess=new T.Mesh(new T.CylinderGeometry(r*.72,r*.72,thick+.04,36),new T.MeshStandardMaterial({color:0x1b1e25,metalness:.65,roughness:.38}))
 g.add(recess)
 // Inner hub + 4 spokes
 g.add(new T.Mesh(new T.CylinderGeometry(r*.32,r*.32,thick+.16,28),new T.MeshStandardMaterial({color:0xd8dde6,metalness:.9,roughness:.18})))
 for(let s=0;s<4;s++){
  const sp=new T.Mesh(new T.BoxGeometry(r*1.36,thick*.7,.14),new T.MeshStandardMaterial({color,metalness:metal,roughness:.26}))
  sp.rotation.y=s*pi/4;g.add(sp)
 }
 // Gear teeth around perimeter
 for(let i=0;i<teeth;i++){
  const a=i*pi*2/teeth
  const tooth=new T.Mesh(new T.BoxGeometry(.26,thick*.92,.2),new T.MeshStandardMaterial({color,metalness:metal,roughness:.22}))
  tooth.position.set(cos(a)*(r+.09),0,sin(a)*(r+.09));tooth.rotation.y=-a;g.add(tooth)
 }
 group.add(g);return g
}
const g1=makeGear(1.32,18,.44,0xc2c8d2,-1.52,0,.85)
const g2=makeGear(1.02,14,.44,0xe84c1e,.98,0,.52)
const g3=makeGear(.68,10,.44,0xd4a448,2.62,.78,.88)
// Status LEDs along front rail
const leds=[]
for(let i=0;i<4;i++){
 leds.push(mesh(new T.CylinderGeometry(.09,.09,.12,20),0x242830,-1.8+i*1.2,-.34,1.95,{roughness:.2,metalness:.2}))
}
camera.position.set(2.4,6.4,6.6);camera.lookAt(.3,-.2,0)
return {scene,camera,update(t){
 const s=t*params.speed
 camera.position.set(2.2*sin(s*.35)+.8,6.2-ease(s/3)*.7,6.8-ease(s/3)*.8)
 camera.lookAt(.3,-.2,0)
 g1.rotation.y=s*.7
 g2.rotation.y=-s*.7*(18/14)+pi/14
 g3.rotation.y=s*.7*(18/10)
 leds.forEach((m,i)=>{
  const on=s>.6+i*.7
  m.material.emissive.set(on?(i===3?0x149a58:0xe84c1e):0)
  m.material.emissiveIntensity=on?2.2:0
 })
}}
})
const pG=view.project(.98,.35,0)
c.save()
c.fillStyle='rgba(20,22,26,.9)';c.fillRect(72,62,338,44)
c.fillStyle='#e84c1e';c.fillRect(72,62,6,44)
c.fillStyle='#f4f1ea';c.font='700 21px "Menlo"';c.textAlign='left';c.fillText('M3D1 · LIVING APPARATUS',92,92)
if(pG.visible){
 c.strokeStyle='#16181e';c.lineWidth=2;c.beginPath();c.moveTo(pG.x,pG.y);c.lineTo(pG.x+90,pG.y-112);c.lineTo(pG.x+320,pG.y-112);c.stroke()
 c.fillStyle='#e84c1e';c.beginPath();c.arc(pG.x,pG.y,6,0,pi*2);c.fill()
 c.fillStyle='#16181e';c.font='700 22px "Menlo"';c.fillText('RATIO 18:14:10 SYNC',pG.x+98,pG.y-124)
}
c.restore()
```

### M3D2 · Three.js PBR连续飞行长廊

```json
{"parts":["solid"],"project":true,"events":["深空金属 PBR 长廊架构纵深展开","镜头一镜到底掠过三座悬浮雕塑展台","投影 HUD 指示针精准锁定展品收束"]}
```

```js
scene.background=new T.Color(0x07111e)
scene.fog=new T.FogExp2(0x0b182a,.038)
key.intensity=2.8;key.position.set(0,8,6)
const pLight=new T.PointLight(0xff6b2c,4,28);pLight.position.set(0,2,-16);scene.add(pLight)
const cLight=new T.PointLight(0x38bdf8,4,32);cLight.position.set(0,2,-38);scene.add(cLight)
// Reflective gallery floor + machined ceiling ribs
mesh(new T.BoxGeometry(11,.18,68),0x121d2d,0,-2.95,-26,{metalness:.72,roughness:.22})
for(let i=0;i<16;i++){
 const z=-3.6*i
 for(const sign of [-1,1]){
  mesh(new T.BoxGeometry(.38,6,.46),0x17263c,sign*4.2,0,z,{metalness:.76,roughness:.26})
  mesh(new T.BoxGeometry(.06,5.5,.08),0xe0f2fe,sign*3.92,0,z,{emissive:i%3===0?0xff5c28:0x38bdf8,emissiveIntensity:1.8})
 }
 mesh(new T.BoxGeometry(8.8,.34,.46),0x1a2d46,0,3,z,{metalness:.7,roughness:.3})
}
// Glowing destination portal ring at far end
mesh(new T.TorusGeometry(2.1,.12,20,72),0xff5c28,0,.1,-55,{emissive:0xff4400,emissiveIntensity:2.2})
// Three sculpted metallic exhibits on ceramic plinths
const geos=[new T.IcosahedronGeometry(.88,0),new T.TorusKnotGeometry(.56,.18,96,16),new T.OctahedronGeometry(.95,0)]
const cols=[0xf0b86e,0x67e8f9,0xf472b6]
const exhibits=geos.map((g,i)=>{
 const x=i===1?2.1:-2.1,z=-11-i*14
 mesh(new T.CylinderGeometry(.92,1.04,2.15,36),0x1e2e44,x,-1.82,z,{metalness:.65,roughness:.28})
 mesh(new T.TorusGeometry(.96,.04,16,48),cols[i],x,-.74,z,{emissive:cols[i],emissiveIntensity:1.2}).rotation.x=pi/2
 return mesh(g,cols[i],x,.45,z,{metalness:.82,roughness:.16})
})
return {scene,camera,update(t){
 const s=t*params.speed
 exhibits.forEach((m,i)=>{m.rotation.y=s*1.1+i;m.rotation.x=s*.4;m.position.y=.45+sin(s*2+i)*.14})
 const z=5.5-Math.min(5.6,s)*6.8
 camera.position.set(1.1*sin(s*.7),.38*cos(s*1.1),z)
 camera.lookAt(0,.1,z-12);camera.rotateZ(.06*sin(s*.9))
}}
})
// Razor-sharp projected HTML/Canvas HUD pins locked onto 3D exhibits
for(let i=0;i<3;i++){
 const sign=i===1?1:-1
 const pt=view.project(2.1*sign,.45,-11-i*14)
 if(!pt.visible||pt.x<80||pt.x>1840)continue
 c.save()
 c.globalAlpha=clamp(Math.min(pt.x-80,1840-pt.x)/220)
 const x=pt.x+sign*190,y=pt.y-130
 c.strokeStyle='#38bdf8';c.lineWidth=2.5;c.beginPath();c.moveTo(pt.x,pt.y);c.lineTo(x,y);c.stroke()
 c.fillStyle='#ff6b2c';c.beginPath();c.arc(pt.x,pt.y,7,0,pi*2);c.fill()
 c.fillStyle='rgba(10,18,32,.9)';c.fillRect(x-124,y-34,248,64)
 c.strokeStyle='#38bdf8';c.lineWidth=1.5;c.strokeRect(x-124,y-34,248,64)
 c.fillStyle='#f8fafc';c.font='700 26px "PingFang SC"';c.textAlign='center'
 c.fillText(['01 算力核','02 拓扑流','03 架构晶体'][i],x,y+8)
 c.restore()
}
```

### M3D3 · 等距爆炸拆解与旋转手机QA

```json
{"parts":["solid"],"project":true,"events":["旗舰终端等距 3D 整机旋转亮相","屏幕/芯片主板/电池/钛合金背壳四层垂直爆炸拆解","分层结构引线标注与工程参数定格"]}
```

```js
scene.background=new T.Color(0x12151c)
scene.fog=new T.Fog(0x12151c,14,30)
key.intensity=2.7;key.position.set(-5,9,7)
const rim=new T.DirectionalLight(0x60a5fa,1.9);rim.position.set(7,3,-5);scene.add(rim)
// Four-layer exploded flagship device assembly
const layers=[]
// Layer 0 (Bottom): Titanium rear chassis + camera bump
const gBack=new T.Group()
gBack.add(slab(0,0,0,2.5,.16,4.9,.38,0x475060,{metalness:.86,roughness:.24}))
gBack.add(slab(-.55,-.14,-1.45,1.05,.14,1.15,.22,0x2a303c,{metalness:.8,roughness:.22}))
layers.push({g:gBack,off:-1.55})
// Layer 1: High-density battery cell + copper coil
const gBat=new T.Group()
gBat.add(slab(0,0,.35,2.05,.18,3.2,.14,0x1c212b,{metalness:.35,roughness:.45}))
const coil=new T.Mesh(new T.TorusGeometry(.56,.07,16,48),new T.MeshStandardMaterial({color:0xd98a42,metalness:.9,roughness:.2}))
coil.rotation.x=pi/2;coil.position.set(0,.12,.35);gBat.add(coil)
layers.push({g:gBat,off:-.48})
// Layer 2: Green PCB logic board + flagship SoC silicon die
const gPcb=new T.Group()
gPcb.add(slab(0,0,-.55,2.1,.1,2.2,.1,0x145338,{metalness:.3,roughness:.42}))
gPcb.add(slab(0,.1,-.55,.82,.12,.82,.06,0x111318,{metalness:.75,roughness:.18,emissive:0xe84c1e,emissiveIntensity:.35}))
for(let k=0;k<6;k++)gPcb.add(slab(-.75+k*.3,.08,.22,.14,.08,.24,.02,0xd4a448,{metalness:.88,roughness:.2}))
layers.push({g:gPcb,off:.55})
// Layer 3 (Top): Edge-to-edge OLED glass display
const gGlass=new T.Group()
gGlass.add(slab(0,0,0,2.46,.1,4.84,.36,0x0b0f18,{metalness:.2,roughness:.08}))
gGlass.add(slab(0,.07,0,2.28,.04,4.58,.28,0x1d4ed8,{metalness:.1,roughness:.05,transparent:true,opacity:.65,emissive:0x1e40af,emissiveIntensity:.6}))
layers.push({g:gGlass,off:1.6})
layers.forEach(l=>group.add(l.g))
camera.position.set(6.4,4.2,7.4);camera.lookAt(0,0,0)
return {scene,camera,update(t){
 const s=t*params.speed
 const explode=ease((s-.8)/2.1)
 group.rotation.y=-.5+s*.36
 group.rotation.x=.22
 layers.forEach(l=>{l.g.position.y=l.off*explode})
}}
})
// Clean technical exploded callout lines
const notes=[['04 光学 OLED 屏',1.6],['03 旗舰算力主板',.55],['02 铜感无线电池',-.48],['01 钛合金机身壳',-1.55]]
const exp=phase(.8,2.9)
c.save();c.globalAlpha=exp
notes.forEach(([txt,yOff],i)=>{
 const pt=view.project(1.3,yOff*exp,0)
 if(!pt.visible)return
 c.strokeStyle=i===1?'#e84c1e':'#38bdf8';c.lineWidth=2
 c.beginPath();c.moveTo(pt.x,pt.y);c.lineTo(pt.x+160,pt.y);c.stroke()
 c.fillStyle=i===1?'#e84c1e':'#38bdf8';c.beginPath();c.arc(pt.x,pt.y,6,0,pi*2);c.fill()
 c.fillStyle='#f8fafc';c.font='700 24px "PingFang SC"';c.textAlign='left'
 c.fillText(txt,pt.x+176,pt.y+8)
})
c.fillStyle='#94a3b8';c.font='700 20px "Menlo"';c.fillText('M3D3 · EXPLODED HARDWARE TEARDOWN',84,88)
c.restore()
```

### PN1 · 人像安全小窗stage_pip协同

```json
{"parts":["brush","paper"],"events":["主舞台信息区与右侧人像安全小窗协同划分","演示重点在左侧舞台逐项高亮展开","人像焦点保持居中零遮挡收束"]}
```

```js
bg('#f4f2ec')
// Left 62% clean explainer stage (leaves right 34% clear for real presenter PiP)
box(38,40,564,460,'#ffffff',16)
c.strokeStyle='#e2ded4';c.lineWidth=1.5;c.strokeRect(38,40,564,460)
c.textAlign='left'
box(66,68,142,26,'#15161a',6);c.textAlign='center';text('STAGE + PIP',137,86,12,'#f4f1ea','Menlo',700)
c.textAlign='left';c.fillStyle='#15161a';c.font='800 32px "PingFang SC"';c.fillText('口播讲解 · 黄金焦点协同',66,144)
const items=[
 ['01 视觉焦点分离','左侧展示图表与机制，右侧固定人像小窗'],
 ['02 人像安全避让','所有动效标注严格止步 x <= 602px 边界'],
 ['03 底部字幕保护','主视觉上移至安全线以上，不压口播字幕'],
]
items.forEach(([t0,sub],i)=>{
 const f=phase(.35+i*.75,1.25+i*.75)
 const y=176+i*88+14*(1-f)
 c.globalAlpha=f
 box(66,y,508,72,i===1?'#fff5f1':'#f7f5f0',12)
 box(66,y,6,72,i===1?'#e84c1e':'#15161a',[12,0,0,12])
 c.fillStyle='#15161a';c.font='800 18px "PingFang SC"';c.fillText(t0,88,y+30)
 c.fillStyle='#5c6068';c.font='500 14px "PingFang SC"';c.fillText(sub,88,y+54)
 c.globalAlpha=1
})
// Right 34% Portrait Presenter PiP frame (stage_pip safe mockup)
const pip=phase(.2,1.2)
c.save();c.shadowColor='rgba(15,23,42,.18)';c.shadowBlur=28;c.shadowOffsetY=12
box(634,40,288,386,'#1c2331',22);c.restore()
c.save();c.beginPath();c.roundRect(634,40,288,386,22);c.clip()
box(634,40,288,386,grad('#273248','#141923'))
// Warm rim light behind presenter silhouette
shade(778,210,130,'#fbbf2444')
// Clean stylized studio presenter bust (architectural portrait)
const bob=sin(time*2.2)*3
path(`M670 430Q690 318 778 318Q866 318 886 430Z`,'#334155')
dot(778,218+bob,52,'#e2b898')
path(`M726 206Q732 146 778 146Q826 146 832 206Q806 184 778 184Q750 184 726 206Z`,'#1e222b')
// Subtle speaking audio ring around live presenter badge
box(656,368,148,34,'rgba(15,23,42,.82)',17)
dot(674,385,5,'#149a58')
c.textAlign='center';text('PRESENTER PIP',742,390,11,'#f8fafc','Menlo',700)
c.restore()
c.strokeStyle='#ffffff';c.lineWidth=3;c.beginPath();c.roundRect(634,40,288,386,22);c.stroke()
// Bottom subtitle zone indicator
box(634,448,288,52,'#15161a',12)
text('安全字幕区 · 零重叠',778,479,15,'#f4f1ea','PingFang SC',700)
```

### PN2 · 8姿态参数化捧哏小人气泡

```json
{"parts":["brush"],"events":["主舞台科普内容呈现","右下角参数化捧哏小人切换姿态","高反差吐槽气泡随重音弹出收束"]}
```

```js
bg('#f7f4ec')
// Main faceless explainer card above subtitle line
box(54,48,852,324,'#ffffff',18)
c.strokeStyle='#e4dfd4';c.lineWidth=1.5;c.strokeRect(54,48,852,324)
c.textAlign='left'
box(88,78,166,28,'#15161a',6);c.textAlign='center';text('NO-FACE EXPLAINER',171,97,11,'#f4f1ea','Menlo',700)
c.textAlign='left';c.fillStyle='#15161a';c.font='800 34px "PingFang SC"';c.fillText('为什么参数越多，反而越难调？',88,154)
// Clean 3-step visual diagram on stage
;['过载配置','认知噪音','AI 原生收敛'].forEach((s,i)=>{
 const x=88+i*264,f=phase(.3+i*.5,1.2+i*.5)
 box(x,196+16*(1-f),236,134,i===2?'#111827':'#f3efe6',14)
 c.textAlign='center'
 text('0'+(i+1),x+118,244+16*(1-f),28,i===2?'#f59e0b':'#94a3b8','Menlo',800)
 text(s,x+118,292+16*(1-f),20,i===2?'#f8fafc':'#15161a','PingFang SC',800)
})
// Docked Banter Mascot Rig on right above subtitle safe line (y = 438px)
const poseIdx=Math.floor(time/1.5)%3
const bounce=Math.abs(sin(time*5.2))*6
local(792,438-bounce,sin(time*3)*.05,()=>{
 // Soft ground contact shadow
 box(-36,42+bounce,72,10,'rgba(21,22,26,.14)',5)
 // Rounded terracotta studio mascot body (Crisp architectural character, zero emoji)
 c.save();c.shadowColor='rgba(21,22,26,.2)';c.shadowBlur=16;c.shadowOffsetY=6
 box(-42,-36,84,68,'#e85d3f',22);c.restore()
 c.strokeStyle='#15161a';c.lineWidth=3.2;c.beginPath();c.roundRect(-42,-36,84,68,22);c.stroke()
 // Expressive eyes switching across poses (alert / joy / gasp)
 for(const sx of [-15,15]){
  if(poseIdx===1){c.beginPath();c.arc(sx,-6,7,pi,0);c.strokeStyle='#15161a';c.lineWidth=3.2;c.stroke()}
  else{dot(sx,-8,5.5,'#15161a');dot(sx+2,-10,2,'#fff')}
 }
 // Little feet & gesturing hand
 box(-26,30,16,14,'#15161a',5);box(10,30,16,14,'#15161a',5)
 const armY=poseIdx===2?-24:0
 local(-44,armY,-.45+sin(time*7)*.25,()=>{box(-22,-6,22,12,'#e85d3f',6);c.strokeStyle='#15161a';c.lineWidth=2.6;c.strokeRect(-22,-6,22,12)})
})
// High-contrast banter speech bubble docked left of mascot
const bub=phase(.9,1.8)
const lines=['等等，这 40 个滑块谁调得过来?!','难怪要交给 Agent 统一编排!','核心只留 3 步就够了!']
const txt=lines[poseIdx]
local(524,424,0,()=>{
 c.scale(bub,bub)
 c.save();c.shadowColor='rgba(21,22,26,.16)';c.shadowBlur=20;c.shadowOffsetY=6
 box(-196,-34,386,68,'#15161a',18);c.restore()
 path('M186 -8L212 4L186 16Z','#15161a')
 text(txt,-4,8,18,'#f6c23e','PingFang SC',800)
})
```

### PN3 · 纪实档案与环绕景深群像

```json
{"parts":["brush","paper"],"events":["暗色纪实档案舞台与多景深卡环绕排布","镜头沿景深环平移依次聚焦核心人物卡","高亮档案卡放大定格并亮起时间注脚"]}
```

```js
bg('#101319')
shade(480,260,380,'#3b82f624')
// Subtle depth-ring floor tracks
ring(480,356,360,'rgba(148,163,184,.1)',1.2)
ring(480,356,230,'rgba(148,163,184,.14)',1.2)
// 7 archival documentary cards arranged along a 3D depth ring (sorted back-to-front!)
const cards=[
 {yr:'1997',name:'深蓝 · 规则搜索',col:'#64748b'},
 {yr:'2012',name:'AlexNet · 深度卷积',col:'#3b82f6'},
 {yr:'2017',name:'Transformer · 注意力',col:'#8b5cf6'},
 {yr:'2022',name:'ChatGPT · 对话范式',col:'#10b981'},
 {yr:'2024',name:'推理链 · 长程思考',col:'#f59e0b'},
 {yr:'2025',name:'多工具 · MCP 协议',col:'#38bdf8'},
 {yr:'2026',name:'Cutroom · 原生编导',col:'#e84c1e'},
]
const rot=time*.32-.8
const items=cards.map((d,i)=>{
 const a=rot+i*(pi*2/cards.length)
 const z=cos(a),x=480+sin(a)*336,y=264+z*44
 return {...d,x,y,z,sc:.58+(z+1)*.32}
}).sort((a,b)=>a.z-b.z)
items.forEach((it)=>{
 const isFront=it.z>.82
 local(it.x,it.y,0,()=>{
  c.scale(it.sc,it.sc)
  c.globalAlpha=.38+(it.z+1)*.31
  c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=28;c.shadowOffsetY=12
  box(-108,-132,216,264,isFront?'#f8f5ee':'#1d2330',12);c.restore()
  if(isFront){c.strokeStyle=it.col;c.lineWidth=3.5;c.strokeRect(-108,-132,216,264)}
  // Top portrait / archival visual frame
  box(-90,-112,180,142,isFront?'#151922':'#11151d',8)
  dot(0,-54,28,it.col);path('M-44 26Q0 -16 44 26Z',it.col)
  // Year badge & title
  box(-90,46,66,24,it.col,5);text(it.yr,-57,63,13,'#fff','Menlo',800)
  text(it.name,0,104,17,isFront?'#15161a':'#e2e8f0','PingFang SC',800)
 })
 c.globalAlpha=1
})
box(296,474,368,34,'rgba(15,23,42,.86)',17)
text('ARCHIVAL DEPTH-RING · 群像纪实环绕聚焦',480,496,13,'#cbd5e1','PingFang SC',700)
```
