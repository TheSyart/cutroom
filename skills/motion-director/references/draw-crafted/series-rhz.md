# Cutroom 精制画廊动效 · R 电影赛博 / H 杂志版式 / Z 中国风（34 款）

本分片存放 Cutroom 精制画廊动效的 R（电影赛博 7 款）、H（杂志版式 12 款）、Z（中国风 15 款），共 34 款高精 2D/2.5D Canvas 实时源码。

### R1 · 霓虹雨夜 · 电影感

```json
{"parts":["brush","paper"],"events":["雨夜窄街一点透视与青色雾气展开","两侧竖排霓虹招牌与街尾暖光食堂点亮","红伞行人缓步穿街，湿路面倒影随雨涟漪波动"]}
```

```js
bg(grad('#070d16','#16293d'))
const vpX=480,vpY=262,wetY=306
// Distant skyline silhouettes
for(let i=0;i<26;i++){
 const x=i*40-30,h=52+rand(i*3)*170
 box(x,wetY-h,42,h,'#0d1826')
 for(let j=0;j<10;j++)if(rand(i*17+j)>.68)box(x+8+(j%3)*9,wetY-h+12+j*13,5,7,'#3c607855')
}
// Receding narrow street walls & perspective neon vertical signs
const signsL=['夜食堂','电玩城','不夜巷','24H','霓虹']
const signsR=['深夜酒','映像馆','赛博阁','拉面','茶室']
for(const side of [-1,1]){
 for(let j=0;j<5;j++){
  const d=1-j*.16,dist=84+j*78,x=vpX+side*dist,bw=128*d,bh=220*d
  const bx=side<0?x-bw:x,by=wetY-bh-12
  box(bx,by,bw,bh+14,'#0a1320')
  line(x,by,x,wetY,'#1d3852',1.4)
  // Vertical neon signboard protruding toward alley
  const sw=Math.max(18,34*d),sh=Math.max(54,132*d)
  const sx=side<0?x-sw*.3:x-sw*.7,sy=by+18+j*12
  const neon=side===1?(j%2?'#ff3b7f':'#ff8a3d'):(j%2?'#32f2ff':'#ff3b7f')
  const flk=.86+.14*sin(time*9+j*3+side)
  c.save();c.globalAlpha=flk;c.shadowColor=neon;c.shadowBlur=18*d
  box(sx,sy,sw,sh,'#0c1624',3)
  c.strokeStyle=neon;c.lineWidth=1.8*d;c.strokeRect(sx,sy,sw,sh)
  c.shadowBlur=0
  const txt=(side<0?signsL:signsR)[j]
  for(let k=0;k<txt.length;k++)text(txt[k],sx+sw/2,sy+sh/(txt.length+1)*(k+1)+4*d,Math.max(9,16*d),'#fff4ec','Songti SC',700)
  c.restore()
  // Wet street neon reflection streaks
  for(let k=0;k<22;k++){
   const ry=wetY+10+k*10.5,rw=(14+rand(k*7+j)*34)*d
   const rx=sx+sw/2-rw/2+sin(time*3.4+k*.7+j)*9
   box(rx,ry,rw,2.2,neon+(k<10?'66':'33'))
  }
 }
}
// Dense volumetric cyan alley fog & warm street-end diner glow
shade(vpX,vpY,230,'#39e4f552')
shade(vpX,282,126,'#ffb14a99')
c.save();c.shadowColor='#ffad42';c.shadowBlur=32
box(426,246,108,60,'#d9782b',3)
for(let j=0;j<4;j++)box(433+j*25,253,18,46,'#ffe7a8',2)
box(426,246,108,16,'#6e1d2f',2)
c.restore()
// Wet asphalt horizon & shimmering warm reflection column
const road=c.createLinearGradient(0,wetY,0,540)
road.addColorStop(0,'#091420cc');road.addColorStop(1,'#040911f2')
box(0,wetY,960,540-wetY,road)
for(let j=0;j<38;j++){
 const rw=(36+rand(j*5)*72)*(1+j*.025)
 box(vpX-rw/2+sin(time*2.6+j*.6)*16,wetY+8+j*6.2,rw,2.4,'#ffb25558')
}
for(let j=0;j<32;j++){
 const rx=rand(j*11)*960,ry=wetY+12+rand(j*13+5)*215
 box(rx,ry,24+rand(j*19)*78,1.2,'#62e8ff28')
}
// Anamorphic horizontal cyan flare across alley core
const fl=c.createLinearGradient(140,0,820,0)
fl.addColorStop(0,'#38f2ff00');fl.addColorStop(.5,'#8cf8ff38');fl.addColorStop(1,'#38f2ff00')
box(140,vpY-2,680,4,fl)
// Lone figure with red umbrella walking through foreground
const px=256+u*320,py=364+sin(time*6)*2.5
local(px,py,0,()=>{
 c.globalAlpha=.32
 path('M-28 52Q0 94 28 52Z','#ff3b7f')
 c.globalAlpha=1
 path('M-15 18L-9 -38H9L15 18Z','#08101c');dot(0,-45,10,'#08101c')
 for(const s of [-1,1])line(s*4,14,s*12*sin(time*6),44,'#08101c',6)
 c.save();c.shadowColor='#ff2f68';c.shadowBlur=16
 path('M-52 -52Q0 -106 52 -52Q0 -62 -52 -52Z','#f02e5e')
 c.restore()
 line(0,-54,0,-12,'#cbd5e1',1.6)
})
// Layered slanting rain streaks & pavement splash rings
c.beginPath()
for(let i=0;i<360;i++){
 const rx=(rand(i*3)*1120-time*75+1120)%1120-80
 const ry=(rand(i*7+29)*600+time*480)%600-30
 c.moveTo(rx,ry);c.lineTo(rx-5,ry+22)
}
c.strokeStyle='#9be6ff44';c.lineWidth=1;c.stroke()
many(10,(i,a,b)=>{
 const f=(time*1.8+a*3)%1,rx=120+b*720,ry=wetY+26+a*190
 c.strokeStyle='rgba(155,230,255,'+((1-f)*.45)+')';c.lineWidth=1
 c.beginPath();c.ellipse(rx,ry,4+f*22,1.5+f*5,0,0,pi*2);c.stroke()
})
```

### R2 · 80–90 年代复古日漫

```json
{"parts":["brush","paper"],"events":["赛璐珞夜空高楼仰拍与满月建立","复古跑车在弧形高架飞驰，双道品红尾灯光带拉出","老录像带扫描线、色差边缘与摄录机时间戳定格"]}
```

```js
// 80s Akira/City-Pop cel-shaded twilight gradient
const sky=c.createLinearGradient(0,0,0,540)
sky.addColorStop(0,'#0d0b26');sky.addColorStop(.52,'#2d1c4d');sky.addColorStop(.86,'#9b3b64');sky.addColorStop(1,'#eb7d6e')
bg(sky)
// Luminous cel moon with atmospheric ring
shade(736,118,120,'#ffd7a355')
dot(736,118,46,'#fff4d8')
// Stars
many(36,(i,a,b)=>dot(a*960,b*210,.8+rand(i)*1.3,'#fff6e5aa'))
// Low-angle dramatic cel skyscrapers tilting slightly inward
const blds=[
 [24,140,94,320,'#171333','#3d2b63',-.04],
 [122,82,112,380,'#13102b','#332457',-.025],
 [246,164,88,300,'#1b163a','#4c3370',-.012],
 [586,120,104,340,'#181436','#47316b',.015],
 [700,66,122,400,'#120e29','#322254',.03],
 [834,132,110,330,'#191438','#48316e',.045],
]
blds.forEach(([x,y,w,h,col,hi,ang],idx)=>{
 local(x+w/2,y+h,ang,()=>{
  box(-w/2,-h,w,h,col);box(-w/2,-h,6,h,hi)
  c.strokeStyle='#090717';c.lineWidth=2;c.strokeRect(-w/2,-h,w,h)
  for(let r=0;r<12;r++)for(let k=0;k<4;k++){
   if(rand(idx*53+r*7+k)>.46)box(-w/2+14+k*20,-h+18+r*24,11,13,rand(r+k+idx)>.78?'#4ff0ff':'#ffbe6b')
  }
 })
})
// Sweeping elevated highway overpass
path('M-40 432Q460 326 1000 374L1000 560L-40 560Z','#151129')
path('M-40 432Q460 326 1000 374','#ff6f91',3)
path('M-40 456Q460 352 1000 400','#2c224f',2)
// Perspective highway lane dashes rushing left
for(let i=0;i<11;i++){
 const p=((i/11)-time*.32+10)%1
 const lx=-30+p*1020,ly=472-sin(p*pi)*72+p*16
 line(lx,ly,lx+42,ly-4,'#ffd180aa',3.5)
}
// Blazing Akira twin crimson tail-light ribbons
const carP=clamp(.12+u*.76),cx=140+carP*660,cy=418-sin(carP*pi)*48
c.save()
c.shadowColor='#ff1e56';c.shadowBlur=22
for(const dy of [-8,6]){
 c.beginPath();c.moveTo(cx-24,cy+dy)
 c.quadraticCurveTo(cx-220,cy+dy+28,-40,468+dy*1.4)
 c.strokeStyle='#ff265e';c.lineWidth=7;c.stroke()
 c.strokeStyle='#ffd6e4';c.lineWidth=2.2;c.stroke()
}
c.restore()
// Cel-shaded 80s wedge sports coupe
local(cx,cy,-.08+carP*.07,()=>{
 path('M-76 16L-82 -8L-44 -18L-12 -40H42L72 -12L86 -4V16Z','#e62e53')
 path('M-76 16L-82 -8L-44 -18L-12 -40H42L72 -12L86 -4V16Z','#0b0818',2.6)
 path('M-34 -16L-8 -34H36L56 -14Z','#46e8ff')
 line(-10,-32,12,-14,'#ffffffaa',3)
 box(-80,-4,14,8,'#ff3868',2)
 box(72,-2,14,7,'#fff4b8',2)
 for(const wx of [-48,48]){dot(wx,16,15,'#0b0818');dot(wx,16,8,'#cbd5e1');dot(wx,16,3,'#ff265e')}
})
// Speed streaks across frame
many(24,(i,a,b)=>{
 const sx=((a*960-time*420)%960+960)%960,sy=40+b*460
 line(sx,sy,sx+48+rand(i)*46,sy-4,'#ffe2bd44',1.2)
})
// Authentic VHS CRT scanlines, tracking band & camcorder OSD
for(let y=0;y<540;y+=4)box(0,y,960,1.5,'#09051444')
box(0,(time*95)%540,960,14,'#fff4e818')
c.textAlign='left'
c.fillStyle='#ff3b7f99';c.font='700 18px "Menlo"';c.fillText('PLAY ►  SP',44,48)
c.fillStyle='#f8fafcee';c.fillText('PLAY ►  SP',42,48)
c.fillStyle='#38f2ffaa';c.font='600 15px "Menlo"';c.fillText('1989.11.24  00:04:'+String(Math.floor(time*10)%60).padStart(2,'0'),42,504)
c.textAlign='right';c.fillStyle='#ffd180dd';c.fillText('NEO-TOKYO EXPRESSWAY // CH-02',918,48)
c.textAlign='center'
```

### R3 · 美式漫画 · 潮流涂鸦

```json
{"parts":["brush","paper","extras"],"events":["电光黄底与青品红半调网点铺开","双色锯齿闪电劈开画面并带出爆炸速度线","粗黑描边重拳击出，立体潮流拟声字弹跳定格"]}
```

```js
// Vibrant comic pop yellow field & angled color panels
bg('#ffd934')
path('M-20 0H360L210 540H-20Z','#ff2a78')
path('M670 0H980V540H540Z','#00d9ff')
// Ben-Day halftone overlay along edges
for(let i=0;i<32;i++)for(let j=0;j<18;j++){
 const px=i*31+8,py=j*31+8,dist=Math.hypot(px-480,py-270)
 if(dist>150)dot(px,py,Math.max(.8,Math.min(5.5,(dist-150)*.022+1.2*sin(time*2+i*.3))),'#11121c33')
}
// Explosive radial comic speedlines centered on punch impact
const fx=336,fy=284
local(fx,fy,time*.08,()=>{
 for(let i=0;i<44;i++){
  const a=i*pi*2/44,r0=92+rand(i)*55
  local(0,0,a,()=>path('M'+r0+' -4L560 0L'+r0+' 4Z','#11121c'))
 }
})
// Twin jagged magenta & cyan comic lightning bolts cleaving frame
const boltA='M240 -10L390 150L322 178L500 356L412 372L566 550L348 394L426 368L252 192L318 164Z'
const boltB='M722 -10L578 166L648 188L498 370L578 390L452 550L666 404L594 378L738 194L668 168Z'
path(boltA,'#ff2478');path(boltA,'#11121c',6)
path(boltB,'#00e5ff');path(boltB,'#11121c',6)
// Spray-paint graffiti mist dots
many(46,(i,a,b)=>dot(80+a*800,50+b*440,2+rand(i*5)*6,i%3===0?'#ff2478':i%3===1?'#00e5ff':'#11121c'))
// Comic impact starburst polygon
const imp=phase(.35,1.25),sc=.45+.55*imp+sin(time*5)*.03
local(fx,fy,-.14,()=>{
 c.scale(sc,sc)
 c.beginPath()
 for(let i=0;i<24;i++){
  const a=i*pi/12,r=i%2?152:92
  i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)
 }
 c.closePath();c.fillStyle='#ffffff';c.fill();c.strokeStyle='#11121c';c.lineWidth=7;c.stroke()
 // Foreshortened bold-inked comic fist punching forward
 local(-6,10,sin(time*7)*.04,()=>{
  // Arm sleeve coming from lower-left
  path('M-220 150L-58 28L12 88L-140 220Z','#1b2440')
  path('M-220 150L-58 28L12 88L-140 220Z','#11121c',7)
  // Gloved foreshortened fist
  path('M-74 -34Q-68 -86 -12 -88L58 -76Q94 -64 88 -12L74 44Q62 84 6 82L-62 64Q-88 44 -74 -34Z','#ff3b5c')
  path('M-74 -34Q-68 -86 -12 -88L58 -76Q94 -64 88 -12L74 44Q62 84 6 82L-62 64Q-88 44 -74 -34Z','#11121c',8)
  // Knuckle dividers & specular comic highlight
  line(-32,-82,-22,-8,'#11121c',6);line(10,-80,14,-4,'#11121c',6);line(48,-68,46,6,'#11121c',6)
  path('M-56 12Q-12 -18 52 10Q12 42 -56 12Z','#d91e42');path('M-56 12Q-12 -18 52 10','#11121c',6)
  path('M-46 -62L-14 -66L-18 -46L-48 -42Z','#fff6d6')
 })
})
// Giant 3D street-comic onomatopoeia BOOM!
const pop=phase(.85,1.7)
local(664,258,-.14+.05*sin(time*4),()=>{
 c.scale(pop,pop)
 box(-198,-82,396,158,'#11121c',12)
 box(-208,-92,396,158,'#ffffff',12)
 c.strokeStyle='#11121c';c.lineWidth=7;c.strokeRect(-208,-92,396,158)
 text('BOOM!',8,36,104,'#00e5ff','Impact',900)
 text('BOOM!',4,32,104,'#11121c','Impact',900)
 text('BOOM!',-4,26,104,'#ff2478','Impact',900)
 c.strokeStyle='#11121c';c.lineWidth=4;c.font='900 104px "Impact"';c.strokeText('BOOM!',-4,26)
})
// Top-left comic issue stamp
box(34,26,204,36,'#11121c',4);box(28,20,204,36,'#fff8e1',4)
c.strokeStyle='#11121c';c.lineWidth=3.5;c.strokeRect(28,20,204,36)
text('ISSUE #03 · STREET',130,44,14,'#11121c','Menlo',800)
```

### R4 · 末日工业 · 暗黑科幻

```json
{"parts":["brush","paper","extras"],"events":["冷绿毒雾中的巨构反应环与机械桁架显现","顶棚漏下倾斜体积光柱，浮尘与齿轮缓转","高架走道上的红衣背包行者背对镜头前行"]}
```

```js
// Monochromatic toxic-emerald brutalist atmosphere
const atm=c.createLinearGradient(0,0,0,540)
atm.addColorStop(0,'#06110d');atm.addColorStop(.48,'#132e24');atm.addColorStop(1,'#091712')
bg(atm)
// Distant colossal reactor ring in fog
const rx=548,ry=228
shade(rx,ry,275,'#4aa87c66')
local(rx,ry,time*.08,()=>{
 ring(0,0,176,'#1b3f31',22)
 ring(0,0,176,'#62d69f55',3)
 ring(0,0,148,'#0f261e',8)
 for(let i=0;i<24;i++){
  const a=i*pi/12
  line(cos(a)*154,sin(a)*154,cos(a)*198,sin(a)*198,'#0d221b',7)
 }
})
// Giant industrial gears lurking in mid-ground haze
gear(220,196,104,16,'#0f271f',time*.18)
gear(796,174,88,14,'#102920',-time*.22)
// Layered megastructure pillars & brutalist cross-trusses receding into mist
for(let i=0;i<7;i++){
 const px=42+i*148,pw=42+rand(i)*26
 box(px,0,pw,540,'#0c1e18cc')
 for(let y=28;y<460;y+=54){
  line(px,y,px+pw,y+38,'#1b3d30aa',2)
  line(px+pw,y,px,y+38,'#1b3d30aa',2)
 }
}
// Overhead catenary industrial pipes & hanging conduits
for(let i=0;i<4;i++){
 const py=44+i*18
 path('M-20 '+py+'Q480 '+(py+48+i*12)+' 980 '+(py-8),'#081410',4-i*.5)
}
// Volumetric light shafts streaming diagonally from ceiling vents
for(let i=0;i<3;i++){
 const bx=268+i*188+sin(time*.5+i)*14
 const lg=c.createLinearGradient(bx,0,bx+90,460)
 lg.addColorStop(0,'#a6ffd044');lg.addColorStop(1,'#388c6600')
 path('M'+bx+' -10L'+(bx+118)+' -10L'+(bx+250)+' 540L'+(bx+60)+' 540Z',lg)
}
// Drifting industrial dust motes inside the green haze
many(48,(i,a,b)=>{
 const mx=(a*960+time*14+sin(time+i)*12)%960
 const my=(b*460+sin(time*.7+i*2)*16+460)%460
 dot(mx,my,1+rand(i)*1.8,'#b5ffdb66')
})
// Foreground perspective steel catwalk leading into abyss
path('M220 540L440 374H574L794 540Z','#091712')
path('M220 540L440 374H574L794 540Z','#2b5c49',2.2)
for(let i=0;i<9;i++){
 const f=i/8,y=374+f*166,xl=440-f*220,xr=574+f*220
 line(xl,y,xr,y,'#1d4234',1.5)
}
// Catwalk railings
line(220,462,440,334,'#2f6651',2.6);line(794,462,574,334,'#2f6651',2.6)
for(let i=0;i<6;i++){
 const f=i/5
 line(440-f*220,374+f*166,440-f*220,334+f*128,'#255241',2)
 line(574+f*220,374+f*166,574+f*220,334+f*128,'#255241',2)
}
// Solitary vivid crimson-cloaked wanderer with backpack (seen from behind)
const wy=468-u*32,ws=1.08-u*.22
local(506,wy,0,()=>{
 c.scale(ws,ws)
 // Subtle puddle shadow under boots
 c.fillStyle='#040a08aa';c.beginPath();c.ellipse(0,4,22,6,0,0,pi*2);c.fill()
 // Boots & legs walking slowly forward
 const step=sin(time*4.5)*4
 box(-11,-28+step,8,30,'#121a18',2);box(3,-28-step,8,30,'#121a18',2)
 // Iconic scarlet cloak fluttering gently
 path('M-16 -76Q0 -84 16 -76L24 -16Q0 -8 -24 -16Z','#d92638')
 path('M-16 -76L-24 -16L-8 -18L-6 -76Z','#a31827')
 // Hooded head
 dot(0,-86,12,'#c72030');dot(0,-86,8,'#8f1320')
 // Utility backpack strapped on back
 box(-12,-68,24,28,'#2a3330',4)
 c.strokeStyle='#5c7068';c.lineWidth=1.5;c.strokeRect(-12,-68,24,28)
 box(-8,-62,16,6,'#e0a448',1)
})
// Minimal dystopian stencil telemetry
c.textAlign='left';c.fillStyle='#6cd4a4aa';c.font='600 12px "Menlo"'
c.fillText('SECTOR 04 // REACTOR RING',44,44)
c.fillText('ATMOS TOXICITY: 84.2%',44,64)
c.textAlign='center'
```

### R5 · 像素赛博 · 复古游戏

```json
{"parts":["brush","paper"],"events":["俯视像素赛博街道与街尾不夜城大屏点亮","横向钢架天桥与打伞像素行人缓步穿行","像素飞车尾迹与像素雨幕营造16-bit街机氛围"]}
```

```js
// 16-bit top-down pixel cyberpunk street diorama (snapped to 4px grid)
const P4=v=>Math.round(v/4)*4
bg('#0c071f')
// Center vertical wet pixel avenue
box(320,0,320,540,'#15102e')
box(340,0,280,540,'#1d173d')
// Glowing cyan dashed lane center & pixel crosswalk
for(let y=12;y<540;y+=28)box(476,y,8,16,'#32f2ff88')
for(let x=352;x<608;x+=24)box(x,344,14,32,'#d8f8ff55')
// Sidewalk curbs
box(316,0,24,540,'#2b2254');box(620,0,24,540,'#2b2254')
// Pixel buildings flanking left & right
for(const side of [-1,1]){
 for(let r=0;r<5;r++){
  const bx=side<0?20:648,by=16+r*104,bw=292,bh=92
  box(bx,by,bw,bh,'#1b1238');box(bx,by,bw,8,'#312163')
  // Pixel lit windows
  for(let wx=0;wx<10;wx++)for(let wy=0;wy<3;wy++){
   if(rand(r*31+wx*7+wy+side)>.42)box(bx+16+wx*26,by+20+wy*20,14,10,rand(wx+r)>.72?'#32f2ff':'#ffca47')
  }
  // Protruding neon pixel signs over street
  const sx=side<0?284:600,sy=by+24,nc=(r+side)%2?'#ff3b7f':'#32f2ff'
  box(sx,sy,76,24,'#0d0821');box(sx+4,sy+4,68,16,nc)
  box(sx+8,sy+8,16,8,'#fff4dc');box(sx+30,sy+8,32,8,'#15102e')
 }
}
// Giant pixel billboard at street end: "不夜城"
box(348,20,264,84,'#090517')
box(352,24,256,76,'#240d42')
c.strokeStyle='#ff3b7f';c.lineWidth=4;c.strokeRect(352,24,256,76)
text('不夜城',480,76,44,'#32f2ff','PingFang SC',900)
text('不夜城',478,74,44,'#fff4dc','PingFang SC',900)
// Animated equalizer pixels under billboard
for(let i=0;i<14;i++){
 const eh=P4(8+Math.abs(sin(time*5+i*.6))*16)
 box(368+i*16,104-eh,10,eh,i%2?'#ff3b7f':'#ffd84d')
}
// Street cars driving down avenue
for(let i=0;i<3;i++){
 const cy=P4(((i*190+time*110)%580)-40),cx=i%2?384:544
 box(cx,cy,32,52,i%2?'#ff3b7f':'#32f2ff')
 box(cx+4,cy+8,24,20,'#0d0821')
 box(cx+4,cy+46,8,6,'#fff4b8');box(cx+20,cy+46,8,6,'#fff4b8')
 box(cx+4,cy-12,6,12,'#ff245b88');box(cx+22,cy-12,6,12,'#ff245b88')
}
// Elevated horizontal pixel overpass (天桥) across midground
box(0,220,960,64,'#261c4d')
box(0,220,960,8,'#544099');box(0,276,960,8,'#0d0821')
for(let x=12;x<960;x+=32)box(x,228,4,48,'#3a2b73')
// Pixel pedestrians with bright umbrellas crossing the overpass
const umbCols=['#ff3b7f','#32f2ff','#ffd84d','#5ce1a6']
for(let i=0;i<6;i++){
 const dir=i%2?1:-1
 const ux=P4(((140+i*155+dir*time*48)%960+960)%960),uy=P4(238+(i%2)*18)
 box(ux-8,uy-8,20,20,'#09051788')
 box(ux-10,uy-10,20,20,umbCols[i%4])
 box(ux-6,uy-6,12,12,'#fff8e866')
 box(ux-2,uy-2,4,4,'#0d0821')
}
// Hovering pixel flying-car streaking horizontally above overpass
const fx=P4(((time*220+120)%1160)-100),fy=156
box(fx-96,fy+8,96,6,'#32f2ff66');box(fx-64,fy+16,64,4,'#ff3b7f88')
box(fx,fy,52,22,'#ffd84d');box(fx+12,fy+4,24,14,'#32f2ff');box(fx-6,fy+6,6,10,'#ff3b7f')
// Crisp pixel rain dashes
for(let i=0;i<110;i++){
 const rx=P4((rand(i*5)*960-time*40+960)%960)
 const ry=P4((rand(i*9+7)*540+time*260)%540)
 box(rx,ry,4,12,'#8ef6ff44')
}
// 16-bit arcade CRT HUD corners
box(20,16,184,28,'#090517dd');c.strokeStyle='#32f2ff';c.lineWidth=2;c.strokeRect(20,16,184,28)
text('STAGE 05 · NEO',112,35,13,'#32f2ff','Menlo',800)
box(756,16,184,28,'#090517dd');c.strokeStyle='#ffd84d';c.strokeRect(756,16,184,28)
text('SCORE 048200',848,35,13,'#ffd84d','Menlo',800)
for(let y=0;y<540;y+=4)box(0,y,960,1,'#00000033')
```

### R6 · 东方赛博 · 国风幻想

```json
{"parts":["brush","paper"],"events":["纸色天幕红日高悬，远山未来塔楼与飞鹤显现","水岸五层飞檐楼阁亮起霓虹招牌与塔尖青色全息环","红灯笼电缆轻晃，斗笠渔舟划过水墨倒影"]}
```

```js
// Warm xuan-paper sky with giant vermilion sun
bg(grad('#e8dec8','#d1c2a6'))
noise(1800,'#5e4f3c14')
shade(560,164,132,'#e6394644')
dot(560,164,74,'#cc2633')
// Diluted ink futuristic megatowers & distant shanshui mountains
for(const [tx,tw,th] of [[112,48,240],[176,34,190],[732,56,264],[808,40,210]]){
 box(tx,376-th,tw,th,'#5b687344')
 line(tx+tw/2,376-th,tx+tw/2,376-th-36,'#5b687366',2)
}
hills(322,42,.6,'#4d5d6b55')
hills(348,28,2.1,'#2c3b4777')
// Formation of ink cranes gliding past the red sun
for(let i=0;i<5;i++){
 const bx=210+u*360+i*42,by=118+Math.abs(i-2)*18+sin(time*2+i)*5
 bird(bx,by,.55,'#1d242e')
}
// 5-tier upturned-eaves pagoda on waterfront
const px=480,baseY=376
for(let lv=0;lv<5;lv++){
 const y=baseY-lv*42,w=172-lv*24
 box(px-w*.46,y-34,w*.92,34,'#141b26')
 // Upturned eaves roof
 path('M'+(px-w*.68)+' '+(y-32)+'Q'+px+' '+(y-16)+' '+(px+w*.68)+' '+(y-32)+'L'+(px+w*.46)+' '+(y-46)+'H'+(px-w*.46)+'Z','#0e141f')
 path('M'+(px-w*.68)+' '+(y-32)+'Q'+px+' '+(y-20)+' '+(px+w*.68)+' '+(y-32),'#35f2ff',1.6)
 // Warm lattice windows
 for(let k=-2;k<=2;k++)box(px+k*w*.15-3,y-26,6,18,lv%2?'#ffbe5c':'#35f2ff88')
}
// Pagoda spire & rotating cyan holographic halo rings
line(px,baseY-210,px,baseY-264,'#0e141f',4)
c.save();c.shadowColor='#2cf2ff';c.shadowBlur=18
c.strokeStyle='#2cf2ff';c.lineWidth=2.4
c.beginPath();c.ellipse(px,baseY-242,46,12,sin(time)*.12,0,pi*2);c.stroke()
c.beginPath();c.ellipse(px,baseY-254,30,8,-sin(time)*.15,0,pi*2);c.stroke()
c.restore()
// Hanging neon vertical signs on pagoda: "不夜城" & "酒家" + holo panel
c.save();c.shadowColor='#ff2e74';c.shadowBlur=16
box(366,220,30,104,'#1d0d1d',3);c.strokeStyle='#ff2e74';c.lineWidth=2;c.strokeRect(366,220,30,104)
c.shadowBlur=0
for(let i=0;i<3;i++)text('不夜城'[i],381,246+i*30,18,'#ffe9f0','Songti SC',800)
c.shadowColor='#2cf2ff';c.shadowBlur=14
box(564,244,28,74,'#0b1f29',3);c.strokeStyle='#2cf2ff';c.lineWidth=2;c.strokeRect(564,244,28,74)
c.shadowBlur=0
for(let i=0;i<2;i++)text('酒家'[i],578,271+i*30,18,'#e0fcff','Songti SC',800)
box(446,276,68,32,'#19e6f533',3);c.strokeStyle='#2cf2ff';c.lineWidth=1.4;c.strokeRect(446,276,68,32)
c.restore()
// Draped power cables strung with glowing red lanterns
for(const [x1,y1,cx0,cy0,x2,y2] of [[-10,132,190,236,386,214],[572,220,760,254,970,148]]){
 path('M'+x1+' '+y1+'Q'+cx0+' '+cy0+' '+x2+' '+y2,'#1e2633',1.6)
 for(let k=1;k<=5;k++){
  const f=k/6,lx=(1-f)*(1-f)*x1+2*(1-f)*f*cx0+f*f*x2,ly=(1-f)*(1-f)*y1+2*(1-f)*f*cy0+f*f*y2
  local(lx,ly,sin(time*2.6+k)*.12,()=>{
   line(0,0,0,10,'#1e2633',1)
   c.save();c.shadowColor='#ff3b4e';c.shadowBlur=12
   box(-7,10,14,18,'#d92638',6);c.restore()
   line(0,28,0,36,'#d92638',1.4)
  })
 }
}
// Ink-mirror water & diffused neon-ink reflections
box(0,376,960,164,grad('#c6ba9e','#9d9684',164))
for(let i=0;i<26;i++){
 const y=384+i*5.8,w=(164-i*3.8)+sin(time*2.5+i)*18
 box(px-w/2,y,w,3,'#1a222e30')
 if(i<14)box(374+sin(time*3+i)*8,y,18,2.5,'#ff2e7444')
 if(i<12)box(568+sin(time*3+i+2)*8,y,16,2.5,'#2cf2ff44')
}
wave(394,2.5,'#2c394738',6)
// Solitary wooden sampan with conical-hatted boatman
const sx=174+u*280,sy=466+sin(time*2)*3
local(sx,sy,.03*sin(time*2),()=>{
 path('M-64 0Q0 18 68 -2L48 14H-48Z','#151d29')
 // Boatman with conical hat (斗笠)
 path('M-8 -4L-2 -34L10 -4Z','#151d29')
 path('M-22 -34L2 -48L26 -34Z','#263242')
 line(6,-24,42,20,'#151d29',2.2)
})
```

### R7 · 扁平插画 · 黄昏屋顶

```json
{"parts":["brush","paper"],"events":["黄昏大渐变天色与三层平涂城景剪影铺开","屋顶夜城霓虹牌点亮，远景轻轨缓缓驶过","天台边缘少年与小猫并肩静观日落"]}
```

```js
// Rich flat-vector twilight sunset sky
const sky=c.createLinearGradient(0,0,0,460)
sky.addColorStop(0,'#271b45');sky.addColorStop(.38,'#6d3669');sky.addColorStop(.74,'#e06765');sky.addColorStop(1,'#ffc078')
bg(sky)
// Low glowing flat sun & stylized dusk cloud bands
dot(680,224+u*24,78,'#ffe09e')
dot(680,224+u*24,104,'#ffbe7a33')
for(const [cx,cy,cw] of [[180,104,170],[510,136,210],[810,92,150]]){
 const ox=cx+sin(time*.4+cy)*18
 box(ox,cy,cw,14,'#ffb18c55',7);box(ox+28,cy-10,cw*.6,12,'#ffd19c66',6)
}
// Layer 1 (far) flat city skyline
const drawSky=(yBase,col,winCol,seed,hMax)=>{
 for(let i=0;i<18;i++){
  const w=44+rand(i+seed)*34,h=55+rand(i*3+seed)*hMax,x=i*56-16
  box(x,yBase-h,w,h+140,col)
  if(winCol)for(let r=0;r<6;r++)if(rand(i*11+r+seed)>.56)box(x+8+(r%2)*14,yBase-h+14+r*16,8,10,winCol)
 }
}
drawSky(366,'#5c3866',null,11,118)
// Layer 2 (mid) flat city skyline
drawSky(398,'#3b234d','#ff9a7655',37,138)
// Elevated monorail viaduct & passing illuminated commuter train (轻轨)
box(0,362,960,12,'#261738')
for(let x=40;x<960;x+=120)box(x,374,14,90,'#261738')
const tx=((time*135+80)%1280)-320
for(let carI=0;carI<4;carI++){
 const cx=tx+carI*76
 box(cx,340,70,22,'#1e1330',4)
 for(let w=0;w<4;w++)box(cx+6+w*15,345,11,10,'#ffe194')
}
// Layer 3 (near) flat city silhouette
drawSky(444,'#211433','#ffbf7588',73,108)
// Foreground rooftop terrace & parapet
box(0,418,748,128,'#130f24')
box(0,410,756,14,'#231b3d',2)
box(56,368,66,42,'#1b1530',3);line(64,380,114,380,'#392d5c',3);line(64,392,114,392,'#392d5c',3)
// Rooftop steel frame & iconic glowing "夜城" neon sign
for(const sx of [162,362])line(sx,410,sx,210,'#22193b',6)
line(162,238,362,238,'#22193b',4);line(162,354,362,354,'#22193b',4)
const flk=.9+.1*sin(time*11)
c.save();c.globalAlpha=flk
c.shadowColor='#ff3b82';c.shadowBlur=24
box(176,228,172,116,'#18112b',10)
c.strokeStyle='#38f2ff';c.lineWidth=3.5;c.strokeRect(176,228,172,116)
text('夜城',262,310,66,'#ff5294','PingFang SC',900)
c.shadowBlur=6;text('夜城',262,310,66,'#ffe6f0','PingFang SC',900)
c.restore()
// Person and sitting cat silhouette on rooftop ledge watching sunset
local(634,410,0,()=>{
 // Person seated with dangling legs
 path('M-22 0L-14 -56Q0 -64 14 -56L18 0Z','#0c091a')
 dot(2,-72,13,'#0c091a')
 line(12,-2,28,36+sin(time*2)*4,'#0c091a',9)
 line(2,-2,16,38-sin(time*2)*4,'#0c091a',9)
 // Small sitting cat beside person with gently swaying tail
 local(56,-2,0,()=>{
  path('M-11 2Q-12 -24 0 -28Q12 -24 11 2Z','#0c091a')
  dot(0,-34,9,'#0c091a')
  path('M-8 -40L-5 -51L0 -42ZM8 -40L5 -51L0 -42Z','#0c091a')
  const sw=sin(time*2.8)*9
  path('M9 -4Q'+(24+sw)+' -14 '+(20+sw)+' -30','#0c091a',4)
 })
})
// Distant evening birds
bird(440+u*160,118,.48,'#271b45')
bird(482+u*160,134,.38,'#271b45')
```

### H1 · Biennale Yellow

```json
{"parts":["brush","paper"],"events":["暖羊皮纸与太阳黄光晕柔和浮现","靛蓝建筑细线框架与报头确立版面节奏","衬线主标题与双年展页脚信息优雅定格"]}
```

```js
// Warm parchment paper with subtle grain
bg('#f2e9d2')
noise(1800,'#7a684818')
// Radiant solar-yellow editorial light halo
const gx=370+u*160,gy=258-sin(u*pi)*24
shade(gx,gy,290,'#f6c23eee')
shade(gx+64,gy-32,165,'#ffe156bb')
// Architectural indigo hairline editorial frame
const dk='#1d2a68'
frameBox(44,36,872,468,dk,1.4)
line(44,82,916,82,dk,1)
line(44,448,916,448,dk,1)
// Masthead top editorial metadata
c.textAlign='left'
c.fillStyle=dk;c.font='700 13px "Menlo"';c.fillText('LA BIENNALE DI DESIGN',66,64)
c.textAlign='center'
text('ISSUE NO. 01  ·  ARCHIVE',480,64,13,dk,'Menlo',600)
c.textAlign='right'
c.fillStyle=dk;c.font='700 13px "Menlo"';c.fillText('MILANO / 2026',894,64)
c.textAlign='center'
// Minimal rotating editorial star emblem in upper-right field
local(858,128,time*.4,()=>{
 for(let i=0;i<8;i++)local(0,0,i*pi/4,()=>line(0,-18,0,18,dk,1.4))
 dot(0,0,4,'#f2e9d2')
})
// Commanding high-contrast serif display headline with masked reveal
const rev=phase(.2,1.5)
c.save()
c.beginPath();c.rect(80,140,800,190);c.clip()
text('Biennale',480,292+(1-rev)*68,144,dk,'Georgia',400)
c.restore()
// Italic deck & expanding indigo rule
const deckP=phase(.9,2.1)
c.globalAlpha=deckP
text('Architecture of Light, Rhythm & Form',480,352,24,dk,'Georgia',400)
line(480-310*deckP,388,480+310*deckP,388,dk,1.8)
c.globalAlpha=1
// Bottom 3-column exhibition colophon
c.textAlign='left';c.fillStyle=dk;c.font='600 12px "Menlo"'
c.fillText('PAVILION 04 · GIARDINI',66,480)
c.textAlign='center';text('CURATED MONOGRAPH EDITION',480,480,12,dk,'Menlo',600)
c.textAlign='right';c.fillStyle=dk;c.fillText('OCT 14 — NOV 28',894,480)
c.textAlign='center'
```

### H2 · BlockFrame

```json
{"parts":["brush","paper"],"events":["新粗野主义粗黑边框与硬投影骨架建立","糖果黄、粉、薄荷色功能卡片依次弹入","图形徽章与粗体排版模块稳态定格"]}
```

```js
// Off-white studio paper with technical dot grid
bg('#faf5eb')
for(let x=28;x<960;x+=36)for(let y=28;y<540;y+=36)dot(x,y,1.3,'#14161e26')
const dk='#14161e'
const card=(x,y,w,h,col,p)=>{
 const dy=(1-p)*28
 box(x+10,y+10+dy,w,h,dk,4)
 box(x,y+dy,w,h,col,4)
 c.strokeStyle=dk;c.lineWidth=4.5;c.strokeRect(x,y+dy,w,h)
}
// Top brutalist ticker header
const p0=phase(.1,.8)
card(44,32,872,56,'#ffffff',p0)
c.textAlign='left';c.fillStyle=dk;c.font='900 18px "Menlo"'
c.fillText('BLOCKFRAME // NEO-BRUTAL SYSTEM',68,66)
box(720,44+(1-p0)*28,176,32,'#ff7eb6',4);c.strokeStyle=dk;c.lineWidth=3;c.strokeRect(720,44+(1-p0)*28,176,32)
c.textAlign='center';text('EDITION 02',808,65+(1-p0)*28,13,dk,'Menlo',900)
// Left hero candy-yellow card
const p1=phase(.35,1.15)
card(44,114,458,384,'#ffd43b',p1)
local(0,(1-p1)*28,0,()=>{
 box(72,140,78,30,dk,3);text('01 / CORE',111,160,12,'#ffd43b','Menlo',800)
 c.textAlign='left'
 c.fillStyle=dk;c.font='900 92px "Helvetica Neue"';c.fillText('BOLD',70,282);c.fillText('GRID.',70,376)
 c.font='700 15px "PingFang SC"';c.fillText('高反差粗黑边框 · 实体硬投影版式',72,424)
 c.textAlign='center'
 // Tactile pill CTA inside hero card
 box(76,446,162,32,dk,16);box(72,442,162,32,'#ffffff',16)
 c.strokeStyle=dk;c.lineWidth=3;c.beginPath();c.roundRect(72,442,162,32,16);c.stroke()
 text('EXPLORE →',153,463,13,dk,'Menlo',900)
})
// Top-right bubble-gum pink card with rotating brutalist star
const p2=phase(.65,1.45)
card(528,114,388,180,'#ff7eb6',p2)
local(0,(1-p2)*28,0,()=>{
 c.textAlign='left';c.fillStyle=dk;c.font='900 14px "Menlo"';c.fillText('02 / ACCENT',552,148)
 c.font='900 36px "Helvetica Neue"';c.fillText('CANDY',552,210);c.fillText('POP!',552,250)
 c.textAlign='center'
 local(822,204,time*.65,()=>{
  c.beginPath()
  for(let i=0;i<16;i++){const a=i*pi/8,r=i%2?50:26;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
  c.closePath();c.fillStyle='#ffd43b';c.fill();c.strokeStyle=dk;c.lineWidth=4;c.stroke()
  dot(0,0,10,dk)
 })
})
// Bottom-right split cards: Mint & Cobalt
const p3=phase(.95,1.75)
card(528,318,182,180,'#5ce1a6',p3)
local(0,(1-p3)*28,0,()=>{
 text('03',619,408,72,dk,'Helvetica Neue',900)
 text('MODULAR',619,464,13,dk,'Menlo',900)
})
const p4=phase(1.2,2.0)
card(734,318,182,180,'#5282ff',p4)
local(0,(1-p4)*28,0,()=>{
 for(let r=0;r<3;r++)for(let k=0;k<3;k++)box(768+k*38,348+r*38,30,30,(r+k)%2?'#ffffff':'#ffd43b',3)
 c.strokeStyle=dk;c.lineWidth=3;c.strokeRect(768,348,106,106)
 text('STAMP',825,478,13,'#ffffff','Menlo',900)
})
```

### H3 · Blue Professional

```json
{"parts":["brush","paper"],"events":["左侧钴蓝结构柱与章节索引建立","右侧羊皮纸排版主标题与研究标签呈现","钴蓝指标横条按序生长并定格年度报告封面"]}
```

```js
// Warm parchment right field & cobalt structural pillar
bg('#f4efe4')
noise(1200,'#1944a80c')
const cob='#1944a8',cobDark='#11307d',dk='#14234a'
const colW=312+sin(time*.8)*8
box(0,0,colW,540,cob)
// Subtle architectural vertical hairlines inside cobalt pillar
line(44,0,44,540,'#ffffff26',1);line(colW-32,0,colW-32,540,'#ffffff26',1)
// Oversized translucent index number inside cobalt pillar
c.textAlign='left'
c.fillStyle='#ffffff1f';c.font='800 200px "Helvetica Neue"';c.fillText('03',32,218)
c.fillStyle='#ffffff';c.font='700 13px "Menlo"';c.fillText('ANNUAL REPORT · 2026',58,62)
// Micro table of contents on pillar
;['01  EXECUTIVE SUMMARY','02  MARKET ARCHITECTURE','03  KEY PERFORMANCE','04  STRATEGIC OUTLOOK'].forEach((item,i)=>{
 const f=phase(.2+i*.22,.9+i*.22)
 c.globalAlpha=f
 c.fillStyle=i===2?'#f6c23e':'#dbe7ff';c.font='600 12px "Menlo"';c.fillText(item,58,312+i*34)
})
c.globalAlpha=1
// Crisp geometric grid emblem at bottom-left
local(92,472,0,()=>{
 ring(0,0,22,'#ffffffaa',1.5);line(-22,0,22,0,'#ffffff66',1);line(0,-22,0,22,'#ffffff66',1)
 dot(12*cos(time),12*sin(time),4,'#f6c23e')
})
// Right parchment editorial masthead & headline
const rx=366
line(rx,68,904,68,cob,1.5)
c.fillStyle=cob;c.font='700 13px "Menlo"';c.fillText('BLUE PROFESSIONAL // STRATEGY MONOGRAPH',rx,54)
const tRev=phase(.25,1.2)
c.fillStyle=dk;c.font='800 58px "Helvetica Neue"';c.fillText('Global Insights',rx,154+(1-tRev)*22)
c.fillStyle=cob;c.font='800 34px "PingFang SC"';c.fillText('年度趋势研究报告',rx,206+(1-tRev)*22)
// Clean horizontal cobalt data-rule metrics growing smoothly
const bars=[
 ['CAPITAL EFFICIENCY',.68,'+68%'],
 ['DIGITAL ADOPTION',.86,'+86%'],
 ['OPERATIONAL INDEX',.94,'+94%'],
]
bars.forEach(([lbl,ratio,val],i)=>{
 const f=phase(.7+i*.35,1.8+i*.35),y=276+i*58,bw=448
 c.fillStyle='#5c6e91';c.font='700 12px "Menlo"';c.fillText(lbl,rx,y-10)
 box(rx,y,bw,14,'#dfe6f2',3)
 box(rx,y,bw*ratio*f,14,i===2?cobDark:cob,3)
 c.fillStyle=cob;c.font='800 14px "Menlo"';c.fillText(val,rx+bw+18,y+12)
})
// Bottom editorial pull-box
line(rx,456,904,456,cob,1)
c.fillStyle='#4a5d82';c.font='600 12px "Menlo"'
c.fillText('VERIFIED TELEMETRY  ·  EDITION IV  ·  CONFIDENTIAL BRIEF',rx,484)
c.textAlign='center'
```

### H4 · Bold Poster

```json
{"parts":["brush","paper"],"events":["奶油纸底与朱红杂志版面边框确立","倾斜花体衬线主标题滑入并配以手绘弧线强调","旋转新锐印章徽章与底部刊号落位"]}
```

```js
// Warm editorial cream stock with subtle riso grain
bg('#faebd2')
noise(1600,'#8c543216')
const red='#d63226',dk='#1c1924'
frameBox(34,28,892,484,dk,1.6)
// Top magazine masthead row
c.textAlign='left';c.fillStyle=dk;c.font='700 13px "Menlo"';c.fillText('EDITION  06',56,56)
c.textAlign='center';text('INDEPENDENT CULTURE QUARTERLY',480,56,13,dk,'Menlo',700)
c.textAlign='right';c.fillStyle=red;c.font='800 13px "Menlo"';c.fillText('AUTUMN / 2026',904,56)
line(34,70,926,70,dk,1)
// Subtle editorial halftone oval medallion behind tilted display type
c.save()
c.beginPath();c.ellipse(492,268,210,148,-.18,0,pi*2);c.clip()
box(240,100,520,340,'#f5d7b8')
for(let x=260;x<740;x+=14)for(let y=110;y<430;y+=14)dot(x,y,2.2,'#d6322628')
c.restore()
c.strokeStyle=red;c.lineWidth=1.8;c.beginPath();c.ellipse(492,268,210,148,-.18,0,pi*2);c.stroke()
// Bold slanted italic editorial display headline
const p1=phase(.2,1.4),p2=phase(.55,1.75)
local(478,266,-.14,()=>{
 c.transform(1,0,-.22,1,0,0)
 c.globalAlpha=p1
 text('Dream',-64+(1-p1)*-70,-16,154,red,'Georgia',700)
 c.globalAlpha=p2
 text('Bigger',54+(1-p2)*70,118,136,dk,'Georgia',400)
 c.globalAlpha=1
 // Expressive calligraphic flourish beneath title
 const fl=phase(1.1,2.2)
 if(fl>0)pen('M-190 144Q40 124 260 148',fl,red,4)
})
// Rotating vermilion sticker seal in upper-right
local(822,146,time*.45,()=>{
 c.beginPath()
 for(let i=0;i<24;i++){const a=i*pi/12,r=i%2?46:40;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
 c.closePath();c.fillStyle=red;c.fill()
 text('NEW',0,-3,15,'#faebd2','Menlo',900)
 text('WAVE',0,15,15,'#faebd2','Menlo',900)
})
// Bottom magazine colophon & minimal barcode
line(34,462,926,462,dk,1)
c.textAlign='left';c.fillStyle=dk;c.font='700 13px "Menlo"'
c.fillText('VISUAL ESSAYS  ·  PRINT & MOTION  ·  VOL. IV',56,492)
for(let i=0;i<18;i++)box(816+i*5,472,rand(i*3)>.5?3:1.5,28,dk)
c.textAlign='center'
```

### H5 · Broadside

```json
{"parts":["brush","paper"],"events":["工业复古报纸奶油底与双线报头建立","三栏正文字块与中央版画插图依次显影","火橙色号外印章斜向盖印定格"]}
```

```js
// Aged industrial newsprint broadsheet
bg('#eee0c2')
noise(2400,'#45341e1a')
const dk='#1b1a18',fire='#e64a19'
// Top double-rule broadsheet masthead
line(46,34,914,34,dk,3);line(46,41,914,41,dk,1)
box(46,52,118,54,'#e4d1ab',2);frameBox(46,52,118,54,dk,1.5)
text('NO. 104',105,76,14,dk,'Menlo',800);text('EST. 1928',105,95,11,dk,'Menlo',600)
box(796,52,118,54,'#e4d1ab',2);frameBox(796,52,118,54,dk,1.5)
text('CITY ED.',855,76,14,dk,'Menlo',800);text('2 CENTS',855,95,11,dk,'Menlo',600)
text('The Broadside',480,104,76,dk,'Georgia',700)
line(46,122,914,122,dk,4);line(46,129,914,129,dk,1.2)
// Bold sub-headline deck
text('DESIGNING AT MACHINE SCALE · SPECIAL INDUSTRIAL REPORT',480,156,16,dk,'Menlo',800)
line(46,170,914,170,dk,1.5)
// 3-column editorial newspaper layout with vertical rules
line(332,184,332,502,dk,1.2);line(628,184,628,502,dk,1.2)
// Column 1: Drop-cap T + body text blocks
const c1=phase(.2,1.1)
c.globalAlpha=c1
box(52,190,54,54,dk);text('T',79,234,46,'#eee0c2','Georgia',700)
body(118,194,198,5,dk);body(52,262,264,19,dk)
// Column 2: Woodcut-style industrial graphic inset + caption
const c2=phase(.55,1.45)
c.globalAlpha=c2
box(352,190,256,162,'#24221e');frameBox(352,190,256,162,dk,2)
// Stylized industrial halftone sun & factory silhouette inside inset
dot(480,252,44,fire)
for(let i=0;i<7;i++)box(366+i*34,274+rand(i)*26,28,78-rand(i)*26,'#141311')
for(let y=194;y<350;y+=6)line(354,y,606,y,'#eee0c224',1)
text('FIG. 1 — FOUNDRY SECTOR',480,372,11,dk,'Menlo',700)
body(352,390,256,9,dk)
// Column 3: Editorial headline + body blocks
const c3=phase(.9,1.8)
c.globalAlpha=c3
c.textAlign='left';c.fillStyle=dk;c.font='800 22px "Georgia"';c.fillText('PRESS RUN',648,214)
c.textAlign='center'
line(648,224,906,224,dk,2)
body(648,238,258,21,dk)
c.globalAlpha=1
// Dramatic fiery vermilion-orange EXTRA stamp slamming into place
const st=phase(1.5,2.25)
if(st>0){
 const sc=1.45-.45*st
 local(650,334,-.16+.04*sin(time*1.5),()=>{
  c.scale(sc,sc);c.globalAlpha=st
  box(-156,-48,312,96,fire,4)
  frameBox(-148,-40,296,80,'#eee0c2',2.5)
  text('EXTRA',0,22,60,'#fff5e4','Helvetica Neue',900)
  c.globalAlpha=1
 })
}
line(46,510,914,510,dk,2)
```

### H6 · Capsule

```json
{"parts":["brush","paper"],"events":["奶油纸底与细线椭圆相框确立","六枚糖果色胶囊沿优雅椭圆轨道环绕律动","Bodoni高反差衬线主标题与装饰星芒定格"]}
```

```js
// Warm butter-cream luxury editorial paper
bg('#fff2d9')
noise(1200,'#59344610')
const dk='#422232'
// Delicate hairline editorial border & inner oval track
frameBox(34,28,892,484,'#42223244',1.2)
c.strokeStyle='#4222322e';c.lineWidth=1.2
c.beginPath();c.ellipse(480,270,322,188,0,0,pi*2);c.stroke()
// Corner edition folios
c.textAlign='left';c.fillStyle=dk;c.font='600 12px "Menlo"';c.fillText('NO. 06  ·  CAPSULE',56,56)
c.textAlign='right';c.fillText('SUGAR ARCHIVE / 2026',904,56)
c.textAlign='center'
// 6 candy-colored capsules orbiting gracefully
const cols=['#f58a99','#bba6e8','#ffad52','#86c795','#f27a5e','#79c2e8']
const enter=phase(.15,1.4)
for(let i=0;i<6;i++){
 const a=i*pi/3+time*.34
 const ox=480+cos(a)*322*enter,oy=270+sin(a)*188*enter
 local(ox,oy,a+pi/2,()=>{
  const w=164+34*sin(time*1.4+i),h=76
  c.save();c.shadowColor='#42223228';c.shadowBlur=16;c.shadowOffsetY=6
  box(-w/2,-h/2,w,h,cols[i],h/2)
  c.restore()
  // Crisp inner cream aperture & plum pupil dot
  dot(w/2-h/2,0,24,'#fff2d9')
  dot(w/2-h/2,0,7,dk)
  line(-w/2+24,0,w/2-h-14,0,'#fff2d988',2)
 })
}
// Delicate four-point editorial sparkles
for(const [sx,sy,sp] of [[248,144,0],[712,150,1.5],[240,394,3],[724,386,4.2]]){
 const sr=8+3*sin(time*3+sp)
 local(sx,sy,0,()=>path('M0 '+(-sr)+'Q0 0 '+sr+' 0Q0 0 0 '+sr+'Q0 0 '+(-sr)+' 0Q0 0 0 '+(-sr)+'Z',dk))
}
// Center high-contrast Bodoni display title
const rev=phase(.4,1.6)
local(480,270,0,()=>{
 c.scale(.82+.18*rev,.82+.18*rev);c.globalAlpha=rev
 text('Bonbon',0,22,98,dk,'Bodoni 72',700)
 line(-124,42,124,42,'#42223255',1)
 text('C A P S U L E   E D I T I O N',0,70,13,dk,'Menlo',700)
 c.globalAlpha=1
})
```

### H7 · Cartesian

```json
{"parts":["brush","paper"],"events":["暖羊皮纸笛卡尔精密网格与刻度坐标轴建立","黄金比例圆轨与朱红动点实时投影坐标","极简建筑衬线标题与留白版式静谧定格"]}
```

```js
// Ultra-clean warm monograph parchment
bg('#f7f3e8')
const dk='#1d222b',taupe='#b5ab99',red='#c94836'
// Whisper-fine Cartesian grid
grid(40,'#b5ab9936')
// Origin shifted harmoniously to right-of-center for editorial asymmetry
const ox=590,oy=276,R0=162
// Primary X and Y coordinate axes with graduation ticks
line(ox,36,ox,504,dk,1.4)
line(330,oy,914,oy,dk,1.4)
for(let d=-200;d<=200;d+=40){
 if(d!==0){line(ox-5,oy+d,ox+5,oy+d,dk,1);line(ox+d,oy-5,ox+d,oy+5,dk,1)}
}
// Architectural reference circles & golden ratio inner arc
ring(ox,oy,R0,dk,1.5)
ring(ox,oy,R0*.618,taupe,1)
// Animated point traversing circle with live orthogonal projections
const ang=time*.78-.6
const px=ox+cos(ang)*R0,py=oy+sin(ang)*R0
c.save();c.setLineDash([4,4])
line(px,py,px,oy,red,1.2);line(px,py,ox,py,red,1.2)
c.restore()
line(ox,oy,px,py,taupe,1.2)
dot(px,oy,4,dk);dot(ox,py,4,dk)
dot(px,py,9,red);ring(px,py,15,'#c9483655',1.2)
// Live subtle coordinate readout
c.textAlign='left';c.fillStyle=dk;c.font='600 11px "Menlo"'
c.fillText('x = '+(cos(ang)).toFixed(2)+'   y = '+(-sin(ang)).toFixed(2),ox+16,oy-12)
// Left negative-space monograph typography
const f=phase(.2,1.3)
c.globalAlpha=f
c.fillStyle=taupe;c.font='700 12px "Menlo"';c.fillText('FIG. 07  /  ORTHOGONAL STUDY',54,84)
c.fillStyle=dk;c.font='400 66px "Georgia"';c.fillText('Cartesian',52,248)
line(54,274,54+210*f,274,red,2)
c.fillStyle='#595349';c.font='400 19px "Georgia"';c.fillText('Space, Measure & Ratio',54,312)
c.fillStyle=taupe;c.font='600 11px "Menlo"';c.fillText('MINIMALIST ARCHIVE  ·  1 : 1.618',54,474)
c.globalAlpha=1;c.textAlign='center'
```

### H8 · Cobalt Grid

```json
{"parts":["brush","paper"],"events":["暖羊皮纸铺开钴蓝瑞士模数网格与坐标编号","中央留白岛屿卡片与衬线大标题优雅显影","底部钴蓝滑标沿标尺推进并激活节点"]}
```

```js
// Warm parchment with crisp Swiss cobalt modular grid
bg('#f9f0dc')
const cob='#1a3ca6',cobSoft='#1a3ca644',paper='#f9f0dc'
const step=64
for(let x=32;x<=928;x+=step)line(x,28,x,512,cobSoft,1)
for(let y=28;y<=512;y+=step)line(32,y,928,y,cobSoft,1)
// Grid coordinate indices along top & left margins
c.fillStyle=cob;c.font='700 10px "Menlo"'
for(let i=0;i<14;i++)text(String(i+1).padStart(2,'0'),32+i*step+32,20,10,cob,'Menlo',700)
for(let j=0;j<7;j++)text('ABCDEFG'[j],18,28+j*step+36,10,cob,'Menlo',700)
// Floating un-gridded editorial paper island in center
const rev=phase(.15,1.2)
c.save();c.shadowColor='#1a3ca622';c.shadowBlur=24;c.shadowOffsetY=10
box(160,124,640,256,paper,2)
c.restore()
frameBox(160,124,640,256,cob,2)
// Corner registration crosshairs
for(const [cx,cy] of [[160,124],[800,124],[160,380],[800,380]]){
 line(cx-10,cy,cx+10,cy,cob,2);line(cx,cy-10,cx,cy+10,cob,2)
}
// Editorial Newsreader-style serif headline & module metadata
c.globalAlpha=rev
c.textAlign='left';c.fillStyle=cob;c.font='700 12px "Menlo"'
c.fillText('MODULAR SYSTEM  ·  14 × 7 GRID',192,162)
c.textAlign='right';c.fillText('ISSUE 08 / 2026',768,162)
c.textAlign='center'
text('Cobalt',480,294,142,cob,'Georgia',400)
text('Notes on Editorial Architecture & Print Rhythm',480,344,18,'#2b4a9c','Georgia',400)
c.globalAlpha=1
// Bottom interactive cobalt rail & sweeping indicator node
const railX=160,railW=640,railY=444
line(railX,railY,railX+railW,railY,cob,2)
for(let i=0;i<=4;i++){
 const nx=railX+i*160
 line(nx,railY-8,nx,railY+8,cob,1.5)
 text('M0'+(i+1),nx,railY+26,11,cob,'Menlo',700)
}
const curX=railX+railW*clamp(.15+u*.75)
line(railX,railY,curX,railY,cob,5)
dot(curX,railY,12,cob);dot(curX,railY,4,paper)
```

### H9 · Coral

```json
{"parts":["brush","paper"],"events":["奶油画框与高饱和珊瑚色海报底铺开","超高压缩大写Bebas风主标题竖向揭幕","几何太阳拱门装饰与印刷刊号稳态定格"]}
```

```js
// Warm cream margin frame surrounding rich coral poster field
bg('#fdf2e2')
const coral='#ff8c6e',plum='#4d192b',cream='#fdf2e2'
box(32,26,896,488,coral,4)
// Subtle warm sun-arch graphic window in upper-center
const archG=c.createLinearGradient(0,68,0,340)
archG.addColorStop(0,'#ffb894');archG.addColorStop(1,'#ff8c6e')
c.beginPath();c.arc(480,240,170,pi,0);c.lineTo(650,378);c.lineTo(310,378);c.closePath()
c.fillStyle=archG;c.fill()
// Crisp top cream editorial bar
line(58,66,902,66,cream,1.5)
c.textAlign='left';c.fillStyle=plum;c.font='800 13px "Menlo"';c.fillText('CORAL PRESS  //  POSTER SERIES',58,54)
c.textAlign='right';c.fillText('PRINT  •  09',902,54)
c.textAlign='center'
// Towering condensed all-caps display typography (Bebas Neue feel)
const rev=phase(.2,1.35)
c.save()
c.beginPath();c.rect(58,90,844,310);c.clip()
local(480,278+(1-rev)*120,0,()=>{
 c.scale(.54+.03*sin(time*1.4),1.48)
 text('CORAL',0,66,232,plum,'Helvetica Neue',900)
})
c.restore()
// Crisp contrasting cream rule & secondary condensed deck
line(58,412,902,412,cream,2)
const subP=phase(.85,1.8)
c.globalAlpha=subP
c.textAlign='left';c.fillStyle=plum;c.font='800 18px "Helvetica Neue"';c.fillText('CONDENSED DISPLAY SPECIMEN',58,448)
c.textAlign='right';c.fillStyle=cream;c.font='800 14px "Menlo"';c.fillText('240 PT  ·  ALL CAPS  ·  2026',902,448)
c.globalAlpha=1;c.textAlign='center'
// Small rotating plum burst dot accent
local(858,118,time*.7,()=>{
 for(let i=0;i<10;i++)local(0,0,i*pi/5,()=>box(10,-2,12,4,cream,2))
 dot(0,0,6,plum)
})
```

### H10 · Creative Mode

```json
{"parts":["brush","paper"],"events":["奶油工作室画布与右侧糖果色花轮展开旋转","左侧粗黑Archivo风大字与高亮胶囊标签弹入","工作室编号与几何贴纸点缀定格"]}
```

```js
// Warm studio cream canvas
bg('#fcf0d8')
const dk='#161a26'
const candy=['#20b372','#ffc83b','#ff6b9d','#ff5238','#3b7bfe']
frameBox(30,26,900,488,'#161a2626',1.2)
// Right-side kinetic blooming candy pinwheel
const wheelP=phase(.15,1.35)
local(676,272,time*.32,()=>{
 for(let i=0;i<10;i++){
  const s=wheelP*(.88+.12*sin(time*2+i))
  local(0,0,i*pi/5,()=>{
   c.scale(s,s)
   box(46,-26,154,52,candy[i%5],26)
   c.strokeStyle=dk;c.lineWidth=2.5;c.beginPath();c.roundRect(46,-26,154,52,26);c.stroke()
   dot(174,0,8,'#fcf0d8')
  })
 }
 dot(0,0,50,'#fcf0d8');ring(0,0,50,dk,3)
 dot(0,0,18,'#ffc83b');ring(0,0,18,dk,2.5)
})
// Left ultra-heavy display stack
const t1=phase(.2,1.0),t2=phase(.5,1.3),t3=phase(.8,1.6)
c.textAlign='left'
c.fillStyle=dk;c.font='800 13px "Menlo"';c.fillText('PLAYGROUND LAB  /  NO. 10',62,68)
// Word 1: MAKE
c.globalAlpha=t1
c.fillStyle=dk;c.font='900 94px "Helvetica Neue"';c.fillText('MAKE',58,194+(1-t1)*28)
// Word 2 inside saturated candy pill badge: CREATIVE
c.globalAlpha=t2
box(58,218+(1-t2)*28,332,82,'#ff6b9d',41)
c.strokeStyle=dk;c.lineWidth=3.5;c.beginPath();c.roundRect(58,218+(1-t2)*28,332,82,41);c.stroke()
c.fillStyle='#ffffff';c.font='900 54px "Helvetica Neue"';c.fillText('CREATIVE',86,278+(1-t2)*28)
// Word 3: MODE
c.globalAlpha=t3
c.fillStyle=dk;c.font='900 94px "Helvetica Neue"';c.fillText('MODE',58,392+(1-t3)*28)
c.globalAlpha=1
// Bottom studio tags & playful candy dots
for(let i=0;i<5;i++)dot(70+i*24,458,7,candy[i])
c.fillStyle='#4a5166';c.font='700 13px "Menlo"';c.fillText('COLOR · MOTION · STUDIO 2026',206,463)
c.textAlign='center'
```

### H11 · Daisy Days

```json
{"parts":["brush","paper"],"events":["粉彩晴空与草地坡面配炭灰粗描边铺开","七朵手绘雏菊伴随硬投影摇曳绽放","奶油黄圆体主标题与花园丝带徽章弹跳定格"]}
```

```js
// Sunny pastel sky & gentle scalloped meadow hills
bg('#c8e1ff')
const dk='#242630',butter='#ffd84d',cream='#fffdf5',mint='#b4e3b2'
// Pastel outlined sun & drifting clouds
local(124,96,time*.25,()=>{
 for(let i=0;i<12;i++)local(0,0,i*pi/6,()=>box(46,-5,18,10,butter,5))
 dot(0,0,38,butter);ring(0,0,38,dk,3)
})
for(const [cx,cy] of [[310,82],[744,96]]){
 const ox=cx+sin(time*.6+cy)*16
 path('M'+(ox-44)+' '+cy+'Q'+(ox-44)+' '+(cy-28)+' '+(ox-16)+' '+(cy-28)+'Q'+(ox-4)+' '+(cy-48)+' '+(ox+22)+' '+(cy-34)+'Q'+(ox+52)+' '+(cy-32)+' '+(ox+50)+' '+cy+'Z',cream)
 path('M'+(ox-44)+' '+cy+'Q'+(ox-44)+' '+(cy-28)+' '+(ox-16)+' '+(cy-28)+'Q'+(ox-4)+' '+(cy-48)+' '+(ox+22)+' '+(cy-34)+'Q'+(ox+52)+' '+(cy-32)+' '+(ox+50)+' '+cy+'Z',dk,3)
}
// Rolling pastel meadow with 3px charcoal outline
path('M-20 426Q240 356 490 404T980 390L980 560H-20Z',mint)
path('M-20 426Q240 356 490 404T980 390',dk,3.5)
// Swaying hand-drawn daisies with 3px charcoal stroke & hard offset shadow
const drawDaisy=(x,y,r,rot)=>{
 // Hard charcoal shadow
 flower(x+6,y+8,r,9,dk,dk,rot)
 // Charcoal 3px outline pass
 flower(x,y,r+3,9,dk,dk,rot)
 // Crisp white petals & sunny butter center
 flower(x,y,r-1,9,cream,butter,rot)
 ring(x,y,r*.27,dk,2.8)
}
const spots=[[112,338,54],[228,452,44],[848,342,56],[744,458,42],[146,184,34],[826,188,36],[480,470,40]]
spots.forEach(([x,y,r],i)=>{
 const s=phase(.15+i*.12,.9+i*.12)
 drawDaisy(x,y+sin(time*1.8+i)*7,Math.max(4,r*s),time*.22*(i%2?1:-1)+i)
})
// Central scalloped ribbon badge & bouncy rounded-bold title
const pop=phase(.35,1.25)
local(480,264,sin(time*1.4)*.02,()=>{
 c.scale(pop,pop)
 box(-278,-78,568,166,dk,44)
 box(-286,-86,568,166,'#fff4d6',44)
 c.strokeStyle=dk;c.lineWidth=3.5;c.beginPath();c.roundRect(-286,-86,568,166,44);c.stroke()
 text('Daisy Days',4,28,82,dk,'Arial Rounded MT Bold',800)
 text('Daisy Days',0,22,82,butter,'Arial Rounded MT Bold',800)
 c.strokeStyle=dk;c.lineWidth=3;c.font='800 82px "Arial Rounded MT Bold"';c.strokeText('Daisy Days',0,22)
 // Sub-pill below title
 box(-112,48,224,26,dk,13)
 text('GARDEN ISSUE · 11',0,66,12,cream,'Menlo',800)
})
```

### H12 · Editorial Forest

```json
{"parts":["brush","paper"],"events":["深森林绿底色与双层腮红粉杂志画框确立","植物叶影在背景微风摇曳，奶油衬线大标题浮现","细粉红分隔线展开，植物志刊号与徽章定格"]}
```

```js
// Deep velvety botanical forest green editorial cover
bg('#133a29')
const blush='#f4a7b8',cream='#faf1dc',leaf='#1c4f38'
// Stylized botanical fern silhouettes swaying gently in background
for(const [bx,by,ang,sc] of [[118,520,.32,1],[842,520,-.36,1.05],[128,60,2.6,.72],[832,54,-2.5,.75]]){
 local(bx,by,ang+sin(time*1.2+bx)*.04,()=>{
  c.scale(sc,sc)
  line(0,0,0,-210,leaf,4)
  for(let k=1;k<=7;k++){
   const ly=-k*26,lw=56-k*5
   path('M0 '+ly+'Q'+(-lw)+' '+(ly-14)+' '+(-lw*1.1)+' '+(ly-30)+'Q'+(-lw*.4)+' '+(ly-26)+' 0 '+ly+'Z',leaf)
   path('M0 '+ly+'Q'+lw+' '+(ly-14)+' '+(lw*1.1)+' '+(ly-30)+'Q'+(lw*.4)+' '+(ly-26)+' 0 '+ly+'Z',leaf)
  }
 })
}
// Double hairline architectural editorial border
frameBox(36,28,888,484,blush,1.4)
frameBox(48,40,864,460,'#faf1dc55',1)
// Top blush emblem & masthead metadata
ring(480,82,22,blush,1.5)
text('XII',480,88,14,cream,'Georgia',400)
c.textAlign='left';c.fillStyle=blush;c.font='600 12px "Menlo"';c.fillText('BOTANICAL MONOGRAPH',72,86)
c.textAlign='right';c.fillText('AUTUMN EDITION / 2026',888,86)
c.textAlign='center'
// Luminous cream serif display headline
const rev=phase(.2,1.35)
c.save()
c.beginPath();c.rect(120,136,720,196);c.clip()
text('Forest',480,298+(1-rev)*76,162,cream,'Georgia',400)
c.restore()
// Italic blush editorial subtitle
const sub=phase(.75,1.75)
c.globalAlpha=sub
text('Botanical Studies in Quiet Light',480,348,22,blush,'Georgia',400)
c.globalAlpha=1
// Fine blush horizontal editorial rules drawing outward
for(let i=0;i<5;i++){
 const f=phase(.9+i*.16,2.1+i*.16),w=310*f
 line(480-w,384+i*7,480+w,384+i*7,'#f4a7b899',1)
}
// Bottom magazine colophon
c.textAlign='left';c.fillStyle=cream;c.font='600 11px "Menlo"';c.fillText('CURATED FLORA  ·  PLATE 12',72,474)
c.textAlign='right';c.fillStyle=blush;c.fillText('GREEN · BLUSH · CREAM',888,474)
c.textAlign='center'
```

### Z1 · 水墨

```json
{"parts":["brush","paper"],"events":["泛黄宣纸与远景淡墨山雾柔和晕染","浓淡交错的水墨竹林随风摇曳，双燕掠过留白","左上角竖排宋楷题字与朱红印章落印"]}
```

```js
// Aged xuan paper with subtle fibrous grain
bg('#ede4d0')
noise(2600,'#5e4f3a16')
// Soft layered ink-wash mist blooms (keeping upper-left negative space open)
for(let i=0;i<6;i++){
 const f=phase(i*.28,1.8+i*.28)
 if(f>0)ink(360+i*104,356+sin(i*1.3)*54,128*f,'#1c25300d')
}
hills(410,36,.4,'#2b36421f')
hills(448,24,1.9,'#1a24302c')
// Layered ink-wash bamboo stalks (background pale mist & foreground deep scorched ink)
const drawBamboo=(x,h,segs,ang,col,leafCol,delay)=>{
 const grow=phase(delay,delay+1.6)
 if(grow<=0)return
 local(x,545,ang+sin(time*1.3+x*.02)*.025,()=>{
  let y=0
  for(let s=0;s<segs;s++){
   const sh=h/segs*clamp(grow*segs-s)
   if(sh<=0)continue
   const w=Math.max(3,9-s*.9)
   path('M'+(-w/2)+' '+y+'Q'+(w*.15)+' '+(y-sh/2)+' '+(-w*.42)+' '+(y-sh)+'H'+(w*.42)+'Q'+(w*.2)+' '+(y-sh/2)+' '+(w/2)+' '+y+'Z',col)
   // Articulated bamboo node ring
   line(-w*.72,y-sh,w*.72,y-sh,col,2.2)
   // Crisp tapered ink-brush bamboo leaves sprouting from upper nodes
   if(s>=1 && sh>h/segs*.7){
    for(const dir of [-1,1]){
     if((s+dir)%2===0)continue
     local(dir*2,y-sh,dir*(.65+sin(time*1.8+s)*.08),()=>{
      for(let k=0;k<3;k++){
       local(0,0,(k-1)*.38,()=>{
        const L=48+k*12
        path('M0 0Q'+(dir*L*.4)+' -10 '+(dir*L)+' 2Q'+(dir*L*.4)+' 8 0 0Z',leafCol)
       })
      }
     })
    }
   }
   y-=sh
  }
 })
}
drawBamboo(620,390,5,-.06,'#3c495755','#3c495748',.1)
drawBamboo(780,450,6,.04,'#2d384577','#2d384566',.25)
drawBamboo(698,490,6,-.03,'#1a222b','#1a222bdd',.45)
drawBamboo(854,430,5,-.08,'#1c2530cc','#1c2530bb',.6)
drawBamboo(126,310,4,.09,'#313e4b44','#313e4b3d',.35)
// Pair of ink swallows gliding across poetic negative space
bird(220+u*340,136,.72,'#1d242e')
bird(278+u*320,164,.52,'#34404e')
// Vertical poetic calligraphy inscription & carved vermilion seal
const txtP=phase(1.4,2.4)
c.globalAlpha=txtP
const poem='清风徐来'
for(let i=0;i<poem.length;i++)text(poem[i],112,118+i*42,30,'#1e252e','Songti SC',700)
box(96,296,32,32,'#c42128',3)
frameBox(99,299,26,26,'#ede4d0aa',1)
text('雅',112,320,18,'#ede4d0','Songti SC',700)
c.globalAlpha=1
```

### Z2 · 工笔

```json
{"parts":["brush","paper"],"events":["仿古绢本底纹与墨线牡丹枝干勾勒成形","石青石绿工笔叶片与铁线描脉络细腻铺色","三朵工笔重彩牡丹层层绽放，金粉蝶轻舞与落款定格"]}
```

```js
// Antique woven silk ground (绢本)
bg('#f3e6cb')
for(let x=0;x<960;x+=8)line(x,0,x,540,'#8c74480b',1)
for(let y=0;y<540;y+=8)line(0,y,960,y,'#8c74480b',1)
noise(1800,'#7a5e3412')
// Arching gnarled ink-outlined peony branch
const br=phase(.05,1.4)
pen('M112 520Q260 368 446 294Q622 224 794 252',br,'#4f3a2a',6)
pen('M372 324Q336 218 278 168',clamp(br*1.2-.2),'#4f3a2a',3.5)
pen('M556 254Q614 172 692 146',clamp(br*1.2-.3),'#4f3a2a',3.5)
// Fine Gongbi malachite-green veined leaves
const drawLeaf=(x,y,ang,sc,p)=>{
 if(p<=0)return
 local(x,y,ang,()=>{
  c.scale(sc*p,sc*p)
  const g=c.createLinearGradient(0,0,0,-96)
  g.addColorStop(0,'#214d3d');g.addColorStop(.65,'#3f7d63');g.addColorStop(1,'#8eb388')
  const d='M0 0Q-34 -32 -26 -68Q-8 -88 0 -100Q8 -88 26 -68Q34 -32 0 0Z'
  path(d,g);path(d,'#1d382c',1.4)
  line(0,-4,0,-92,'#c7d9b0aa',1.1)
  for(let k=1;k<=4;k++){
   const ly=-k*18
   line(0,ly,-16+k*2,ly-12,'#c7d9b088',.8)
   line(0,ly,16-k*2,ly-12,'#c7d9b088',.8)
  }
 })
}
const lfP=phase(.4,1.6)
;[[250,388,-.9,.95],[352,356,2.1,.85],[510,272,.8,1.05],[642,256,2.5,.9],[724,252,1.2,.8],[426,274,-.4,.85]].forEach(([x,y,a,s])=>drawLeaf(x,y,a,s,lfP))
// Exquisite multi-layered Gongbi Peony (重彩工笔牡丹) with iron-wire outline
const drawPeony=(x,y,r,delay,cIn,cOut)=>{
 const s=phase(delay,delay+1.6)
 if(s<=0)return
 local(x,y,sin(time*.8+x)*.03,()=>{
  c.scale(s,s)
  // 3 concentric petal rings from outer broad to inner curled
  for(const [cnt,pr,angOff,colA,colB] of [[10,r,0,cIn,cOut],[8,r*.74,.32,cIn,'#ffd9d6'],[6,r*.48,.12,'#a81c2e','#f59ba2']]){
   for(let i=0;i<cnt;i++){
    local(0,0,i*pi*2/cnt+angOff,()=>{
     const pg=c.createLinearGradient(0,0,0,-pr)
     pg.addColorStop(0,colA);pg.addColorStop(.7,colB);pg.addColorStop(1,'#fff7ec')
     const d='M0 0Q'+(-pr*.52)+' '+(-pr*.52)+' '+(-pr*.26)+' '+(-pr*.92)+'Q0 '+(-pr*1.08)+' '+(pr*.26)+' '+(-pr*.92)+'Q'+(pr*.52)+' '+(-pr*.52)+' 0 0Z'
     path(d,pg);path(d,'#7a222b',1.1)
     line(0,-8,0,-pr*.76,'#b3404a55',.7)
    })
   }
  }
  // Golden stamen crown
  dot(0,0,r*.14,'#d99326')
  for(let i=0;i<16;i++){
   const a=i*pi/8,sr=r*.24+rand(i)*r*.08
   line(0,0,cos(a)*sr,sin(a)*sr,'#f2c14e',1)
   dot(cos(a)*sr,sin(a)*sr,2.4,'#ffe680')
  }
 })
}
drawPeony(468,264,104,.55,'#b82234','#f28b92')
drawPeony(284,182,72,.95,'#c9384a','#f7b0b2')
drawPeony(692,162,64,1.25,'#cf5564','#fad0c8')
// Gilded butterfly hovering gently near main bloom
const bx=610+sin(time*1.8)*28,by=334+cos(time*2.6)*16
local(bx,by,-.3+sin(time*2)*.15,()=>{
 const flp=.45+.55*Math.abs(cos(time*8))
 c.scale(1,flp)
 path('M0 0Q-24 -26 -30 -4Q-18 14 0 4Z','#e8b048');path('M0 0Q-24 -26 -30 -4Q-18 14 0 4Z','#5c3818',1.2)
 path('M0 0Q24 -26 30 -4Q18 14 0 4Z','#e8b048');path('M0 0Q24 -26 30 -4Q18 14 0 4Z','#5c3818',1.2)
})
// Poetic Gongbi inscription & vermilion square seal
const tp=phase(1.6,2.5)
c.globalAlpha=tp
for(let i=0;i<4;i++)text('国色天香'[i],864,116+i*40,28,'#3a2a20','Songti SC',700)
box(849,282,30,30,'#c42128',2);text('工',864,304,17,'#f3e6cb','Songti SC',700)
c.globalAlpha=1
```

### Z3 · 写意

```json
{"parts":["brush","paper"],"events":["生宣纸上大笔斜扫泼墨枝干与飞墨点","青灰与焦墨块面写意舒展，意到笔不到","朱红点厾梅花逐朵绽开，写意题款落印"]}
```

```js
// Raw fibrous xuan paper
bg('#e9dec7')
noise(2800,'#4c3d291a')
// Expressive large splashed-ink wash clouds (泼墨气韵)
const w1=phase(.1,1.5)
if(w1>0){
 ink(486,294,168*w1,'#293b3c0e')
 ink(340,350,118*w1,'#18202b0c')
}
// Bold gestural Xieyi diagonal plum/ink branches sweeping fearlessly across canvas
const s1=phase(.15,1.35),s2=phase(.6,1.7),s3=phase(1.0,2.0)
const sweep=(d,f,col,w)=>{
 if(f<=0)return
 pen(d,f,col,w)
 // Parallel dry-brush bristle filaments for authentic expressive brushwork
 for(let k=-2;k<=2;k++){
  local(k*2.4,k*1.6,0,()=>pen(d,f*(.95+k*.015),col+'66',Math.max(1.2,w*.18)))
 }
}
sweep('M124 510Q310 380 510 250T846 138',s1,'#1a2028',16)
sweep('M384 328Q310 220 228 146',s2,'#26323d',10)
sweep('M566 232Q660 288 790 326',s3,'#2a3a3d',8)
// Expressive gestural leaf/rock ink strokes (大笔挥洒)
const lP=phase(.8,1.8)
if(lP>0){
 local(210,468,0,()=>{
  c.scale(lP,lP)
  path('M-90 60Q-30 -24 72 -10Q10 38 -90 60Z','#2d3f42bb')
  path('M24 56Q94 -34 186 8Q102 42 24 56Z','#1b242fcc')
 })
}
// Vibrant vermilion dotting blossoms (点厾法梅花) blooming along swept branches
const buds=[[494,252,18],[548,224,14],[628,188,20],[712,164,16],[788,144,13],[320,236,15],[262,174,18],[658,282,15],[736,312,17]]
buds.forEach(([bx,by,br],i)=>{
 const bp=phase(1.1+i*.14,1.9+i*.14)
 if(bp<=0)return
 local(bx,by,i+sin(time+i)*.06,()=>{
  c.scale(bp,bp)
  for(let k=0;k<5;k++){
   const a=k*pi*2/5
   dot(cos(a)*br*.65,sin(a)*br*.65,br*.55,i%3===0?'#c8262e':'#d93b3b')
  }
  dot(0,0,br*.25,'#f4c553')
 })
})
// Expressive flying ink splatter droplets off brush trajectory
many(26,(i,a,b)=>{
 if(s1<.4)return
 dot(180+a*660,110+b*320,1.2+rand(i*7)*3.4,i%4===0?'#c8262e77':'#1a202866')
})
// Bold calligraphic title & vermilion seal
const tp=phase(1.7,2.6)
c.globalAlpha=tp
text('写',126,144,58,'#1a2028','Songti SC',800)
text('意',126,214,58,'#1a2028','Songti SC',800)
box(108,242,34,34,'#c42128',3);text('逸',125,266,20,'#e9dec7','Songti SC',700)
c.globalAlpha=1
```

### Z4 · 山水

```json
{"parts":["brush","paper"],"events":["青绿与墨韵五重山峦推开，云岚丝带轻浮","近景崖畔古亭与迎客松轮廓清晰勾勒","碧水行舟悠然划过，千里江山竖题与印章定格"]}
```

```js
// Aged silk-scroll landscape sky with soft luminous moon
bg(grad('#e9e5d4','#f4edd9'))
noise(2000,'#5e533d12')
shade(738,118,86,'#fff8e6cc');dot(738,118,34,'#fffaf0')
// 5 receding blue-green & ink-wash shanshui mountain layers with mist ribbons
const mtn=(y,amp,freq,off,col,ridge)=>{
 c.beginPath();c.moveTo(-20,560)
 for(let x=-20;x<=980;x+=8){
  const h=amp*(sin(x*freq+off)+.45*sin(x*freq*2.3+off*1.7)+.2*cos(x*freq*4.1))
  c.lineTo(x,y-Math.abs(h))
 }
 c.lineTo(980,560);c.closePath();c.fillStyle=col;c.fill()
 if(ridge){c.strokeStyle=ridge;c.lineWidth=2;c.stroke()}
}
mtn(248,74,.0052,.8+u*.12,'#8fa99f66',null)
// Drifting cloud mist ribbon 1
box(0,224,960,42,grad('#f4edd900','#f4edd9aa',42))
mtn(292,86,.0065,2.2+u*.2,'#4d7c7a99','#d9c48c66')
mtn(336,78,.0078,4.1+u*.32,'#2c585cCC','#d9bc7588')
// Cream cloud-mist veil separating mid peaks & foreground crag
for(let i=0;i<5;i++){
 const cx=((i*230+time*16)%1120)-80
 shade(cx,346+sin(i)*14,116,'#f3ecd8aa')
}
// Foreground right cliff crag with traditional upturned-eaves pavilion (古亭) & pine
path('M586 430Q656 320 756 312Q860 304 976 370V460H586Z','#1c3036')
// Traditional Chinese pavilion perched on cliff
local(742,312,0,()=>{
 // Columns & platform
 box(-38,-6,76,8,'#3a2c24',1)
 for(const cx of [-26,-10,10,26])line(cx,-6,cx,-38,'#782422',3)
 // Double upturned eaves roof
 path('M-52 -36Q0 -26 52 -36L32 -52H-32Z','#182229')
 path('M-38 -52Q0 -44 38 -52L0 -74Z','#182229')
 line(0,-74,0,-84,'#d9ad5b',2)
})
// Stylized cliffside pine tree
local(828,322,sin(time)*.02,()=>{
 path('M0 0Q-14 -34 10 -68M-4 -36L-36 -54M4 -48L32 -60','#212a2e',4)
 for(const [lx,ly,lr] of [[-34,-58,18],[10,-72,22],[32,-62,16],[-6,-56,16]]){
  c.fillStyle='#24473d';c.beginPath();c.ellipse(lx,ly,lr,lr*.48,0,0,pi*2);c.fill()
 }
})
// Tranquil river below with gentle shimmering ripples
box(0,398,960,142,grad('#d5dbcb','#b9c7bd',142))
wave(412,2.4,'#385e6144',7)
// Solitary wooden skiff (一叶扁舟) gliding smoothly left-to-right
const bx=176+u*350,by=454+sin(time*2.2)*2.5
local(bx,by,.025*sin(time*2),()=>{
 path('M-54 0Q0 14 58 -2L40 12H-42Z','#1a252e')
 path('M-16 -2Q-4 -24 12 -2Z','#3d4f52')
 path('M-28 -2L-24 -22L-18 -2Z','#1a252e')
 path('M-34 -22L-24 -30L-14 -22Z','#2a363f')
 line(-18,-14,8,14,'#1a252e',1.8)
})
// Flying distant cranes
bird(340+u*150,126,.46,'#2a3b42');bird(384+u*140,144,.38,'#2a3b42')
// Vertical title & vermilion seal
const tp=phase(.9,1.9)
c.globalAlpha=tp
for(let i=0;i<4;i++)text('千里江山'[i],88,108+i*38,28,'#1f3038','Songti SC',700)
box(74,264,28,28,'#c42128',2);text('山',88,285,16,'#f4edd9','Songti SC',700)
c.globalAlpha=1
```

### Z5 · 剪纸

```json
{"parts":["brush","paper"],"events":["暖米纸窗格底与四角祥云角花铺开","十二瓣对称朱红镂空窗花逐瓣旋转展开","外圈剪纸花环合拢，中央镂空春字隆重定格"]}
```

```js
// Warm sunlit cream windowpane backing with subtle wood-lattice grid
bg('#fcf0d4')
const red='#c21f27',gold='#e8b853',paper='#fcf0d4'
// Subtle traditional Chinese window wooden lattice
for(const lx of [52,908])line(lx,26,lx,514,'#d9c39e',2)
for(const ly of [32,508])line(44,ly,916,ly,'#d9c39e',2)
frameBox(34,24,892,492,'#c21f2755',1.5)
// Auspicious corner papercut motifs (四角福云角花)
for(const [cx,cy,sx,sy] of [[68,58,1,1],[892,58,-1,1],[68,482,1,-1],[892,482,-1,-1]]){
 local(cx,cy,0,()=>{
  c.scale(sx,sy)
  path('M0 0H76Q54 18 32 18Q18 18 18 32Q18 54 0 76Z',red)
  dot(14,14,5,paper);dot(32,10,3,paper);dot(10,32,3,paper)
 })
}
// Center 12-fold symmetrical crimson papercut medallion with subtle cut-paper elevation shadow
local(480,270,time*.14,()=>{
 c.save();c.shadowColor='#5916162c';c.shadowBlur=14;c.shadowOffsetY=5
 for(let i=0;i<12;i++){
  local(0,0,i*pi/6,()=>{
   const s=.18+.82*phase(i*.08,1.5+i*.08)
   c.scale(s,s)
   // Outer scalloped crimson petal silhouette
   path('M0 0L-46 -172Q-12 -184 0 -226Q12 -184 46 -172Z',red)
   // Intricate crescent & teardrop negative-space cutouts (镂空刀纹)
   path('M0 -68Q-38 -116 0 -168Q38 -116 0 -68Z',paper)
   path('M0 -88Q-22 -116 0 -148Q22 -116 0 -88Z',red)
   dot(0,-118,7,paper)
   // Sawtooth side cutouts
   for(let j=0;j<4;j++){
    dot(-19-j*3.8,-88-j*18,3.2,paper)
    dot(19+j*3.8,-88-j*18,3.2,paper)
   }
  })
 }
 c.restore()
 // Delicate outer lace ring drawing around medallion
 const rp=phase(1.1,2.6)
 ring(0,0,206,red,5.5,0,pi*2*rp)
 ring(0,0,218,red,1.8,0,pi*2*rp)
 if(rp>.4){
  for(let i=0;i<24;i++){
   const a=i*pi/12
   if(a<=pi*2*rp)dot(cos(a)*212,sin(a)*212,3.4,paper)
  }
 }
})
// Central carved hollow medallion & auspicious character "春"
dot(480,270,74,red);ring(480,270,66,gold,2)
dot(480,270,60,paper);ring(480,270,54,red,2)
const cp=phase(1.8,2.9)
local(480,270,0,()=>{
 c.scale(cp,cp)
 text('春',0,29,82,red,'Songti SC',900)
})
```

### Z6 · 年画

```json
{"parts":["brush","paper"],"events":["喜庆朱红年画底色与金色吉祥光芒铺开","双侧大红宫灯与金边春联卷轴依次展开","中央金莲斗方福字盛放，祥云梅瓣喜庆定格"]}
```

```js
// Festive crimson New Year woodblock print backdrop
bg('#b81d24')
noise(1800,'#fff3c414')
const gold='#f5c453',cream='#fff3d4',redDark='#8c1218'
// Radiating golden auspicious rays behind central medallion
local(480,270,time*.08,()=>{
 for(let i=0;i<36;i++)local(0,0,i*pi/18,()=>path('M76 -3L310 -12V12L76 3Z','#f5c45318'))
})
// Golden woodblock outer decorative frame
frameBox(28,22,904,496,gold,3)
frameBox(36,30,888,480,'#f5c45377',1.2)
// Twin hanging palace lanterns flanking upper corners (红灯笼)
for(const lx of [164,796]){
 local(lx,30,sin(time*2+lx)*.07,()=>{
  line(0,0,0,34,gold,2.5)
  box(-18,32,36,10,gold,3)
  c.save();c.shadowColor='#ffcf54';c.shadowBlur=18
  c.fillStyle='#e0242a';c.beginPath();c.ellipse(0,82,42,46,0,0,pi*2);c.fill()
  c.restore()
  c.strokeStyle=gold;c.lineWidth=1.8
  c.beginPath();c.ellipse(0,82,42,46,0,0,pi*2);c.stroke()
  c.beginPath();c.ellipse(0,82,22,46,0,0,pi*2);c.stroke()
  box(-18,124,36,10,gold,3)
  // Swaying golden silk tassel
  for(let k=-2;k<=2;k++)line(k*4,134,k*6+sin(time*3+k)*4,174,gold,1.8)
 })
}
// Vertical Spring Festival couplets (对联) unfurling smoothly on left & right
const cp=phase(.2,1.5)
const couplet=(x,txt)=>{
 const h=276*cp
 box(x-28,208,56,h,redDark,4)
 c.strokeStyle=gold;c.lineWidth=2.4;c.strokeRect(x-28,208,56,h)
 if(cp>.3){
  c.globalAlpha=clamp((cp-.3)/.7)
  for(let i=0;i<txt.length;i++)text(txt[i],x,256+i*62,36,gold,'Songti SC',800)
  c.globalAlpha=1
 }
}
couplet(94,'花开富贵')
couplet(866,'岁岁平安')
// Central ornate golden lotus rosette & rotated crimson diamond "福" (斗方)
const rp=phase(.4,1.6)
local(480,270,0,()=>{
 c.scale(rp,rp)
 flower(0,0,174,12,gold,redDark,time*.15)
 ring(0,0,186,'#f5c453aa',2.4)
 // Rotated diamond square (斗方)
 local(0,0,pi/4,()=>{
  box(-92,-92,184,184,redDark,6)
  frameBox(-84,-84,168,168,gold,3)
  frameBox(-76,-76,152,152,'#f5c45388',1.2)
 })
 text('福',0,40,116,gold,'Songti SC',900)
})
// Floating golden auspicious petals
many(16,(i,a,b)=>{
 const px=(a*960+sin(time+i)*26+960)%960
 const py=((b*540+time*34)%540)
 dot(px,py,2.8+rand(i)*2.4,'#ffe08288')
})
```

### Z7 · 皮影

```json
{"parts":["brush","paper"],"events":["琥珀透光油纸戏幕与传统雕花戏台亮起","镂空彩透皮影武将登场，翎子与彩甲透出背光","多关节肢体与竹签操杆联动演武定格"]}
```

```js
// Glowing warm backlit oiled-paper shadow theatre screen
const glow=c.createRadialGradient(480,264,28,480,264,460)
glow.addColorStop(0,'#fff5c2');glow.addColorStop(.52,'#f0ad54');glow.addColorStop(.86,'#a84a20');glow.addColorStop(1,'#3a180d')
bg(glow)
noise(1600,'#52240d14')
// Articulated shadow puppet warrior performing behind the illuminated screen
const px=376+sin(time*.9)*72+u*80,py=274+sin(time*3)*6
local(px,py,.05*sin(time*2),()=>{
 const ink='#1c1110',jade='#2a8c6c',crim='#c92b2b',gold='#f5c445'
 // Ornate pheasant-feather headdress (双翎子) swaying fluidly
 const sw=sin(time*4)*18
 path('M-8 -116Q-66 -196 '+(-138+sw)+' -164',ink,4)
 path('M8 -116Q72 -192 '+(144-sw)+' -158',ink,4)
 // Crown & head profile silhouette with translucent amber cutout eye
 path('M-34 -92L-42 -142L-14 -126L0 -158L16 -124L40 -138L30 -92Z',ink)
 dot(0,-132,5,gold);dot(-18,-116,4,crim);dot(18,-116,4,jade)
 path('M-28 -96Q-32 -56 -2 -52Q32 -54 28 -92Z',ink)
 dot(12,-82,5,'#fff2b2')
 // Openwork carved torso armor letting amber/jade/crimson light shine through
 path('M-30 -50H30L64 78H-60Z',ink)
 path('M-18 -38H18L36 58H-34Z',crim)
 for(let r=0;r<3;r++)for(let k=-1;k<=1;k++)dot(k*14,-18+r*22,5.5,r%2?gold:jade)
 // Articulated arms + bamboo control rods (操杆)
 for(const s of [-1,1]){
  const ex=s*76,ey=-10+34*sin(time*3.2+s*1.2)
  const hx=s*126,hy=ey-42*cos(time*2.6+s)
  line(s*24,-34,ex,ey,ink,15);dot(ex,ey,5,gold)
  line(ex,ey,hx,hy,ink,12);dot(hx,hy,4,gold)
  // Slender bamboo manipulation rod extending down below stage
  line(hx,hy,hx+s*88,280,'#3b2218aa',2.4)
  // Articulated legs & boots
  const kx=s*24+16*sin(time*3.2+s*pi),ky=138
  line(s*18,74,kx,ky,ink,16);dot(s*18,74,5,gold)
  line(kx,ky,kx+s*14,186,ink,13)
 }
 // Ceremonial carved fan / weapon held in right hand
 const rhY=-10+34*sin(time*3.2+1.2)-42*cos(time*2.6+1)
 fan(126,rhY,11,56,ink,-.4+sin(time*3)*.25)
 // Central spine control rod
 line(0,18,0,280,'#3b2218aa',2.6)
})
// Traditional mahogany wood theatre proscenium arch & carved corner brackets
box(0,0,960,44,'#24110b');box(0,486,960,54,'#24110b')
box(0,0,46,540,'#24110b');box(914,0,46,540,'#24110b')
frameBox(46,44,868,442,'#d99c43',3)
for(const [cx,cy,sx,sy] of [[46,44,1,1],[914,44,-1,1],[46,486,1,-1],[914,486,-1,-1]]){
 local(cx,cy,0,()=>{c.scale(sx,sy);path('M0 0H54V16H16V54H0Z','#6e2c1a');line(0,26,26,0,'#d99c43',2)})
}
text('非遗皮影戏 · 光影演武',480,520,15,'#f5c453','Songti SC',700)
```

### Z8 · 敦煌

```json
{"parts":["brush","paper"],"events":["赭红矿物壁画墙面与顶棚藻井莲瓣纹展开","金色背光圆环升起，敦煌飞天剪影轻盈凌空","石青石绿与金赭飘带连绵起伏，祥云盛莲定格"]}
```

```js
// Weathered Mogao Grottoes mineral-ochre plaster wall
bg(grad('#9e4e35','#703322'))
noise(3800,'#f2d0a01c')
const gold='#ebb957',jade='#358274',lapis='#22527d',ochre='#d97f43',cream='#f7e4bc'
// Decorative Mogao top caisson lotus-petal border (藻井边饰)
box(0,0,960,52,'#4f2218')
line(0,52,960,52,gold,2.5);line(0,58,960,58,jade,2)
for(let x=24;x<960;x+=48){
 path('M'+(x-20)+' 50Q'+x+' 8 '+(x+20)+' 50Z',x%96<48?jade:lapis)
 path('M'+(x-10)+' 50Q'+x+' 24 '+(x+10)+' 50Z',gold)
}
// Luminous concentric golden halo (飞天背光)
const fx=480,fy=228+sin(time*1.5)*10
shade(fx,fy,168,'#ebb95755')
ring(fx,fy,122,gold,5);ring(fx,fy,108,jade,2.5);ring(fx,fy,94,cream,1.5)
for(let i=0;i<24;i++){
 const a=i*pi/12+time*.12
 dot(fx+cos(a)*115,fy+sin(a)*115,3,gold)
}
// Sweeping undulating celestial silk ribbons (飞天飘带) across full mural width
for(let i=0;i<9;i++){
 const y0=176+i*14,amp=44+i*6
 const d='M-20 '+y0+'Q240 '+(y0+110+sin(time*1.6+i*.3)*amp)+' 480 '+(y0+12)+'T980 '+(y0+36+cos(time*1.4+i*.25)*32)
 path(d,i%3===0?gold:i%3===1?jade:'#c94932',i%3===0?5:3.5)
}
// Graceful soaring Dunhuang Apsaras silhouette inside golden halo
local(fx,fy,.08*sin(time*1.6),()=>{
 // Flowing skirt curving upward in flight
 path('M-28 24Q-78 44 -112 8Q-68 68 8 56Q44 48 36 16Z',jade)
 path('M-28 24Q-78 44 -112 8',gold,2.5)
 // Upper torso, poised arms & serene head with high chignon (高髻)
 path('M-16 26Q-22 -14 0 -22Q22 -14 18 26Z',ochre)
 dot(0,-42,16,'#e8b882')
 path('M-16 -46Q0 -76 16 -46Q0 -54 -16 -46Z','#1f1818')
 dot(0,-64,6,gold)
 // Raised graceful arms holding celestial pipa/lotus gesture
 path('M-14 -12Q-46 -32 -66 -12','#e8b882',7)
 path('M14 -12Q48 -36 72 -18','#e8b882',7)
})
// Swirling Dunhuang mineral clouds & lower blooming lotus border
for(const [cx,cy,col] of [[156,148,cream],[814,154,gold],[196,356,jade],[784,344,cream]]){
 const ox=cx+sin(time+cy)*14
 path('M'+(ox-36)+' '+cy+'Q'+(ox-14)+' '+(cy-22)+' '+(ox+12)+' '+cy+'Q'+(ox+34)+' '+(cy+12)+' '+(ox+52)+' '+(cy-6),col,3)
}
for(let i=0;i<7;i++){
 flower(84+i*132,468+sin(time+i)*8,36,8,i%2?jade:lapis,gold,time*.15+i)
}
text('敦煌飞天 · 藻井遗韵',480,524,15,cream,'Songti SC',700)
```

### Z9 · 青花

```json
{"parts":["brush","paper"],"events":["温润青白瓷釉底色与经典梅瓶轮廓显现","如意云头、回纹与莲瓣青花带逐层落釉","缠枝青花莲纹舒展盛放，底款青花窑印定格"]}
```

```js
// Celadon-tinted porcelain white glaze ground
bg('#f0f0e8')
const cob='#1a4396',cobLight='#3b6ac2',cobPale='#1a439622'
// Delicate background blue-and-white ink cloud curls
for(const [cx,cy] of [[148,144],[812,158],[172,418],[804,398]]){
 local(cx+sin(time*.8+cy)*10,cy,0,()=>{
  path('M-44 0Q-22 -24 6 -4Q32 14 54 -8',cobPale,5)
  ring(-24,-6,12,cobPale,2.5)
 })
}
// Classic Ming Meiping porcelain vase silhouette path
const vase='M412 66H548Q532 108 594 146Q674 202 642 326Q614 416 556 474H404Q346 416 318 326Q286 202 366 146Q428 108 412 66Z'
// Subtle porcelain 3D ceramic glaze gradient & soft table shadow
c.fillStyle='#1a43961a';c.beginPath();c.ellipse(480,478,108,14,0,0,pi*2);c.fill()
const glaze=c.createLinearGradient(310,0,650,0)
glaze.addColorStop(0,'#dfe5eb');glaze.addColorStop(.3,'#ffffff');glaze.addColorStop(.68,'#eef2f5');glaze.addColorStop(1,'#cfd8e3')
path(vase,glaze)
// Clip intricate underglaze cobalt blue motifs inside vase body
c.save()
c.clip(new Path2D(vase))
// Neck key-fret band (回纹) & Ruyi cloud collar (如意云头)
line(380,96,580,96,cob,3);line(380,116,580,116,cob,2)
for(let x=394;x<570;x+=18)frameBox(x,100,12,12,cob,1.8)
for(let x=336;x<630;x+=36){
 path('M'+x+' 136Q'+(x+18)+' 168 '+(x+36)+' 136',cob,2.8)
 dot(x+18,148,4,cobLight)
}
// Intertwining cobalt lotus scrollwork (缠枝莲) blooming across vase belly
const bl=phase(.25,1.8)
pen('M334 294Q408 220 480 274T626 248',bl,cobLight,3)
pen('M352 332Q428 386 480 318T612 342',bl,cobLight,2.4)
const blooms=[[480,278,44,.4],[382,256,30,.8],[578,262,30,1.0],[426,356,24,1.25],[538,354,24,1.4]]
blooms.forEach(([bx,by,br,dl],i)=>{
 const s=phase(dl,dl+1.2)
 if(s>0)flower(bx,by,br*s,8,cob,'#ffffff',time*.14*(i%2?1:-1)+i)
})
// Foot lotus petal lappets (莲瓣纹)
line(360,418,600,418,cob,2.5)
for(let x=384;x<580;x+=26){
 path('M'+x+' 474V434Q'+(x+13)+' 418 '+(x+26)+' 434V474',cob,2.2)
 dot(x+13,446,3.5,cobLight)
}
// Luminous ceramic glaze vertical specular highlight
const spec=c.createLinearGradient(376,0,418,0)
spec.addColorStop(0,'#ffffff00');spec.addColorStop(.5,'#ffffffaa');spec.addColorStop(1,'#ffffff00')
box(376,72,42,396,spec)
c.restore()
// Crisp cobalt vase contour outline
path(vase,cob,4)
// Under-glaze kiln seal stamp on bottom-right
frameBox(794,418,52,52,cob,2.2);frameBox(799,423,42,42,cob,1)
text('青',820,441,15,cob,'Songti SC',700);text('花',820,460,15,cob,'Songti SC',700)
```

### Z10 · 木版画

```json
{"parts":["brush","paper"],"events":["暖米木刻套色印版边框与朱红刻日显现","黑白刀法排线山岳与飞鸟剪影分层套印","木刻卷浪刀痕律动，版画题跋印签定格"]}
```

```js
// Warm vintage buff woodblock paper with registration frame
bg('#edd4a4')
const dk='#19202b',red='#c72c22',ochre='#d4923b',paper='#edd4a4'
// Slight multi-block offset color border for authentic woodblock print feel
frameBox(38,30,888,484,'#c72c2255',3)
frameBox(34,26,888,484,dk,4)
// Carved vermilion sun disk sliced by horizontal chisel woodgrain lines
dot(646,164,96,red)
for(let y=74;y<258;y+=9)line(542,y,752,y+rand(y)*3,paper,1.6)
// Ochre woodblock middle mountain layer (offset registration)
hills(308,68,.5+u*.18,ochre)
// Bold jagged carved obsidian mountain range
hills(326,76,1.2+u*.24,dk)
// Crisp white chisel-gouge hatching lines (刀法排线) across dark mountain faces
c.save()
c.beginPath();c.rect(36,204,884,210);c.clip()
for(let x=40;x<920;x+=16){
 const len=44+rand(x)*54
 line(x,286+rand(x*3)*66,x-18,286+rand(x*3)*66+len,paper,1.6)
}
c.restore()
// Stylized carved woodblock ocean waves below with dynamic chisel curves
box(36,386,884,122,dk)
for(let row=0;row<6;row++){
 const wy=404+row*19
 for(let x=44;x<900;x+=54){
  const ox=x+((row%2)*27)+sin(time*1.6+row)*8
  path('M'+ox+' '+wy+'Q'+(ox+22)+' '+(wy-14)+' '+(ox+46)+' '+wy,row%2?paper:ochre,2.2)
 }
}
// Flock of dark woodcut birds crossing the sky
for(let i=0;i<7;i++){
 bird(150+u*220+i*56,118+sin(i*1.6)*32,.56,dk)
}
// Vertical carved woodblock cartouche on left
box(66,56,48,176,paper,2);frameBox(66,56,48,176,dk,3)
for(let i=0;i<4;i++)text('木刻印痕'[i],90,94+i*36,24,dk,'Songti SC',900)
box(75,204,30,22,red);text('印',90,220,13,paper,'Songti SC',700)
```

### Z11 · 京剧脸谱

```json
{"parts":["brush","paper"],"events":["深漆黑戏台聚光与朱红脸谱基面登场","对称黑白蝶翅眉、丹凤眼与窝纹威严绘成","绒球盔头与金色双穗随韵律轻摆定格"]}
```

```js
// Deep theatrical lacquer-black stage backdrop with warm spot glow
bg('#140c14')
shade(480,270,295,'#f0a83a44')
for(let x=0;x<960;x+=48)box(x,0,20,540,'#22121f44')
// Symmetrical Peking Opera ceremonial facial makeup (京剧脸谱)
const breath=1+.02*sin(time*2.6),sway=.035*sin(time*1.8)
const crim='#c81d25',dk='#111015',gold='#f2be42',ivory='#faf4e6'
local(480,282,sway,()=>{
 c.scale(breath,breath)
 // Twin swaying golden silk tassels flanking the headdress
 for(const s of [-1,1]){
  const ts=sin(time*3.2+s)*10
  line(s*156,-98,s*176+ts,110,gold,3.5)
  box(s*170+ts-6,104,12,26,crim,3)
  dot(s*156,-98,10,gold)
 }
 // Opera headdress crown (盔头) & bouncy velvet pom-poms (绒球)
 path('M-158 -92Q0 -206 158 -92L134 -62H-134Z',dk)
 path('M-142 -96Q0 -184 142 -96',gold,5)
 for(let k=-3;k<=3;k++){
  const px=k*42,py=-126-Math.cos(k*.5)*26
  dot(px,py,14,k%2?gold:crim);dot(px,py,5,ivory)
 }
 // Crimson lacquer face oval
 c.fillStyle=crim;c.beginPath();c.ellipse(0,12,148,176,0,0,pi*2);c.fill()
 c.strokeStyle=gold;c.lineWidth=4;c.stroke()
 // Symmetrical iconic opera face patterns (mirror left & right)
 for(const m of [-1,1]){
  local(0,0,0,()=>{
   c.scale(m,1)
   // Sweeping white & obsidian bat-wing brow arch (蝶翅眉)
   path('M10 -18Q18 -118 134 -88L108 -34Q46 -62 14 -12Z',ivory)
   path('M18 -26Q32 -98 118 -76L100 -42Q52 -62 22 -22Z',dk)
   // Fierce upturned phoenix eye socket (丹凤眼) & golden pupil
   path('M28 -6Q68 -36 118 -22Q84 22 28 -6Z',dk)
   path('M42 -6Q70 -20 100 -14Q78 6 42 -6Z',ivory)
   dot(70,-8,8,dk);dot(72,-10,2.5,gold)
   // Sculpted cheek scrolls (窝纹)
   path('M18 32Q72 18 116 56Q98 114 44 102Q66 68 18 52Z',dk)
   path('M26 42Q68 32 98 58Q82 92 52 86',ivory,3.5)
  })
 }
 // Golden auspicious forehead emblem (额纹)
 path('M0 -132L20 -98L0 -68L-20 -98Z',gold)
 dot(0,-98,6,crim)
 // Bold black mouth arch & crimson lip accent
 path('M-58 114Q0 76 58 114Q0 144 -58 114Z',dk)
 path('M-28 112Q0 98 28 112Q0 124 -28 112Z',crim)
})
// Subtle vertical opera title & seal
for(let i=0;i<4;i++)text('国粹脸谱'[i],86,156+i*42,26,gold,'Songti SC',700)
box(72,334,28,28,crim,2);text('戏',86,355,16,ivory,'Songti SC',700)
```

### Z12 · 书法

```json
{"parts":["brush","paper"],"events":["朱丝栏米字格宣纸展开，笔意蓄势","粗细顿挫与飞白枯笔交织，逐笔书就『天』字","竖排题跋渐显，朱红『书道』方印稳重盖落"]}
```

```js
// Xuan paper with classic red-ruled scroll columns (朱丝栏) & subtle Mi-zi-ge guide
bg('#f2e7ce')
noise(2600,'#5e4b2e16')
const dk='#171717',red='#bf2822'
// Traditional scroll vertical borders & central faint square grid
frameBox(56,34,848,472,'#bf282244',1.8)
for(const rx of [162,798])line(rx,34,rx,506,'#bf282230',1)
// Faint central calligraphy practice square (米字格)
c.save();c.setLineDash([5,5])
frameBox(280,70,400,400,'#bf282228',1.2)
line(280,270,680,270,'#bf282222',1);line(480,70,480,470,'#bf282222',1)
line(280,70,680,470,'#bf28221a',1);line(680,70,280,470,'#bf28221a',1)
c.restore()
// Authentic 4-stroke calligraphy character "天" with brush-pressure pools & dry-brush flying white (飞白)
const strokes=[
 {d:'M346 146Q480 128 618 124',t0:.2,t1:1.1,w:22},
 {d:'M306 248Q480 222 656 226',t0:1.05,t1:2.05,w:24},
 {d:'M478 134Q462 324 274 436',t0:1.95,t1:3.05,w:26},
 {d:'M466 242Q542 368 692 426',t0:2.85,t1:3.85,w:28},
]
strokes.forEach((st,i)=>{
 const q=phase(st.t0,st.t1)
 if(q<=0)return
 // Heavy brush entry ink pool (起笔顿笔)
 const tip=pen(st.d,q,dk,st.w)
 // Fine parallel dry-brush filaments (飞白纹理)
 for(let k=-4;k<=4;k++){
  local(k*2.2,k*1.6,0,()=>pen(st.d,clamp(q*(.96+k*.01)),k%2?'#17171788':'#f2e7ce36',Math.max(1.2,st.w*.12)))
 }
 // Active wet ink drop at brush tip while writing
 if(q<1)dot(tip.x,tip.y,st.w*.48,dk)
})
// Vertical poetic colophon on left margin
const colP=phase(2.8,3.8)
c.globalAlpha=colP
for(let i=0;i<4;i++)text('笔走龙蛇'[i],108,128+i*38,24,'#2b2622','Songti SC',700)
for(let i=0;i<3;i++)text('丙午秋'[i],108,308+i*28,17,'#5c5247','Songti SC',600)
c.globalAlpha=1
// Carved vermilion square seal stamping firmly at right-bottom
const sp=phase(3.4,4.2)
if(sp>0){
 local(850,398,0,()=>{
  const sc=1.35-.35*sp
  c.scale(sc,sc);c.globalAlpha=sp
  box(-24,-34,48,68,red,3)
  frameBox(-20,-30,40,60,'#f2e7ceaa',1.2)
  text('书',0,-4,22,'#f2e7ce','Songti SC',800)
  text('道',0,22,22,'#f2e7ce','Songti SC',800)
  c.globalAlpha=1
 })
}
```

### Z13 · 水墨漫画

```json
{"parts":["brush","paper"],"events":["倾斜漫画分镜框与高速毛笔速度线撕裂背景","水墨云团爆开，斗笠剑客披风猎猎挥出朱红剑气","巨型笔刷拟声字『风！』伴随飞墨点震荡定格"]}
```

```js
// Crisp off-white manga xuan paper
bg('#f6f1e6')
noise(1600,'#26211c12')
const dk='#14171f',red='#d1262c'
// Dramatic slanted comic-panel gutters framing the action
path('M0 0H960V64L0 26Z',dk)
path('M0 502L960 472V540H0Z',dk)
// Sweeping wet-ink wash clouds exploding behind swordsman
ink(644,244,162,'#19233018')
ink(416,320,124,'#19233012')
// High-velocity converging diagonal brush speedlines
for(let i=0;i<28;i++){
 const y0=56+i*15.5,len=220+rand(i*5)*320+sin(time*7+i)*22
 line(24,y0,24+len,y0-58,i%5===0?'#d1262c44':'#14171f55',1+rand(i)*2.4)
}
// Kinetic ink-brush wuxia swordsman lunging forward
const sx=462+sin(time*2.2)*28+u*72,sy=368
local(sx,sy,-.06,()=>{
 // Dynamic fluttering ink-brushed cloak
 const fl=sin(time*8)*18
 path('M-16 -124L-178 '+(22+fl)+'L-96 42L-144 '+(74-fl)+'L18 32L24 -120Z',dk)
 path('M-40 -96L-134 '+(30+fl),'#f6f1e6aa',3)
 // Body & wide martial stance legs
 path('M-18 -118H26L46 16H-28Z','#1c222e')
 line(-12,10,-48,96,dk,16);line(18,10,64,92,dk,16)
 // Iconic bamboo conical hat (斗笠) tilted low
 path('M-74 -130L4 -172L82 -130Q4 -114 -74 -130Z',dk)
 path('M-52 -132L4 -160L60 -132','#f6f1e655',1.8)
 // Extended sword arm
 line(14,-96,102,-116,dk,12)
})
// Gleaming vermilion & white crescent sword-qi arc slashing across right half
const sl=phase(.35,1.35)
if(sl>0){
 c.save();c.shadowColor=red;c.shadowBlur=18
 pen('M430 148Q736 102 848 272Q742 396 516 426',sl,red,14)
 pen('M444 156Q726 116 832 270Q734 382 528 412',sl,'#ffffff',5)
 c.restore()
}
// Dramatic flying ink splatter droplets
many(28,(i,a,b)=>dot(160+a*720,86+b*360,1.5+rand(i*9)*5.2,i%4===0?red:dk))
// Bold expressive brush-painted comic sound effect "风！"
const sfx=phase(.5,1.3)
local(204,196,-.12+sin(time*12)*.015,()=>{
 c.scale(sfx,sfx)
 text('风！',6,6,112,dk,'Songti SC',900)
 text('风！',0,0,112,red,'Songti SC',900)
})
```

### Z14 · 彩铅手绘

```json
{"parts":["brush","paper"],"events":["冷压素描纸肌理与彩铅排线山坡柔和铺底","手绘柿子枝与向阳花卉以细腻彩铅排线叠色","右下角斜置两支彩色铅笔与手写植物写生注记定格"]}
```

```js
// Cold-pressed textured sketching paper
bg('#fbf3e2')
noise(4200,'#7852281c')
// Soft colored-pencil diagonal hatching sky & pastel hills
const hatchRegion=(x0,y0,w,h,col,ang,step)=>{
 c.save();c.beginPath();c.rect(x0,y0,w,h);c.clip()
 local(x0+w/2,y0+h/2,ang,()=>{
  for(let x=-w;x<=w;x+=step)line(x,-h,x,h,col,1.3)
 })
 c.restore()
}
// Soft dusty-blue pencil-shaded sky band
hatchRegion(44,36,872,190,'#6d9ec426',.52,6)
// Layered warm colored-pencil rolling hills with visible diagonal crosshatching
const drawHill=(y,amp,off,fill,stroke,hCol)=>{
 c.beginPath();c.moveTo(44,484)
 for(let x=44;x<=916;x+=12)c.lineTo(x,y+amp*sin(x*.009+off))
 c.lineTo(916,484);c.closePath()
 c.save();c.fillStyle=fill;c.fill();c.clip()
 local(480,380,.62,()=>{for(let lx=-520;lx<=520;lx+=7)line(lx,-260,lx,260,hCol,1.4)})
 c.restore()
 c.strokeStyle=stroke;c.lineWidth=2;c.stroke()
}
drawHill(346,34,.4,'#f5d89a88','#c98c3e','#d9983844')
drawHill(404,24,1.9,'#9dc48c99','#4b7a4f','#3d6e434a')
// Hand-drawn botanical persimmon & blossom branch (彩铅植物写生)
const pB=phase(.15,1.4)
pen('M140 318Q340 236 532 212Q674 196 764 148',pB,'#6e472d',5)
pen('M358 242Q394 166 456 124',clamp(pB*1.2-.2),'#6e472d',3.5)
// Colored-pencil leaves with fine vein strokes
const pL=phase(.5,1.6)
;[[270,264,-.5],[446,220,.45],[616,192,-.4],[466,134,.25]].forEach(([lx,ly,la],i)=>{
 if(pL<=0)return
 local(lx,ly,la+sin(time*1.3+i)*.04,()=>{
  c.scale(pL,pL)
  const d='M0 0Q-26 -24 0 -64Q26 -24 0 0Z'
  path(d,'#6ba368cc');path(d,'#355c37',1.8)
  for(let k=-14;k<=14;k+=5)line(k,-10,k+4,-52,'#355c3744',1)
  line(0,-4,0,-58,'#2c4d2e',1.2)
 })
})
// Vibrant colored-pencil persimmons & marigold blooms with crosshatch shading
const fruits=[[340,256,34,'#e35d3b','#f59753'],[546,222,38,'#e04e34','#f5a254'],[684,186,28,'#e87a38','#fad06b']]
fruits.forEach(([fx,fy,fr,c1,c2],i)=>{
 const s=phase(.8+i*.25,1.8+i*.25)
 if(s<=0)return
 local(fx,fy,sin(time+i)*.03,()=>{
  c.scale(s,s)
  dot(0,0,fr,c1);dot(-fr*.24,-fr*.24,fr*.48,c2)
  // Colored-pencil crosshatch shading lines inside fruit
  c.save();c.beginPath();c.arc(0,0,fr,0,pi*2);c.clip()
  for(let x=-fr;x<=fr;x+=5)line(x,-fr,x+14,fr,'#9c291838',1.2)
  c.restore()
  ring(0,0,fr,'#7a2b1c',2)
  // Green calyx star on top
  path('M-14 -'+fr+'L0 -'+(fr-8)+'L14 -'+fr+'L6 -'+(fr+8)+'H-6Z','#416e3f')
 })
})
// Two colored pencils resting obliquely in lower-right corner
for(const [px,py,ang,col] of [[756,432,-.42,'#e04e34'],[794,458,-.34,'#4f8754']]){
 local(px,py,ang,()=>{
  box(-92,-7,156,14,col,2);box(-92,-7,156,5,'#ffffff33',1)
  path('M64 -7L96 0L64 7Z','#f2d5ad');path('M84 -2.5L96 0L84 2.5Z',col)
  box(-104,-7,12,14,'#d9c5a0',2)
 })
}
// Sketchbook paper frame & handwritten-style botanical title
frameBox(44,36,872,468,'#8c6b4855',1.6)
c.textAlign='left';c.fillStyle='#5c4128';c.font='700 22px "PingFang SC"'
c.fillText('彩铅手绘 · 秋日柿枝写生',74,84)
c.font='600 12px "Menlo"';c.fillStyle='#8a6b4e'
c.fillText('COLORED PENCIL ON COLD-PRESSED PAPER  ·  NO. 14',74,108)
c.textAlign='center'
```

### Z15 · 温暖水彩科普卡

```json
{"parts":["brush","paper"],"events":["柔和杏色与鼠尾草绿水彩晕染底纸铺开","左侧黄金螺旋花瓣植物图解随动效盛放","引线标注连接右侧三条知识胶囊，科普卡片清晰定格"]}
```

```js
// Warm friendly watercolor paper backdrop with gentle wet-on-wet corner blooms
bg('#faf0d9')
noise(1800,'#806a4510')
ink(118,96,124,'#e89c5a18')
ink(846,442,136,'#6ba37c1a')
ink(832,102,94,'#e87d6812')
// Crisp rounded cream educational card with soft paper elevation shadow
c.save();c.shadowColor='#5c47281e';c.shadowBlur=28;c.shadowOffsetY=10
box(66,48,828,444,'#fffaf0',24)
c.restore()
c.strokeStyle='#e3d2b4';c.lineWidth=1.8;c.beginPath();c.roundRect(66,48,828,444,24);c.stroke()
// Left visual botanical watercolor diagram zone
ink(286,272,126,'#79ad8220')
ink(318,242,88,'#f0ad5e1a')
// Blooming watercolor phyllotaxis flower (花瓣的黄金螺旋)
const flP=phase(.15,1.5)
local(286,272,time*.14,()=>{
 c.scale(flP,flP)
 // Soft outer sage leaves
 for(let i=0;i<5;i++){
  local(0,0,i*pi*2/5+.3,()=>path('M0 0Q-26 -84 0 -132Q26 -84 0 0Z','#78a88255'))
 }
 // Warm apricot & coral layered watercolor petals
 flower(0,0,108,9,'#f2a85cCC','#e06f51',0)
 flower(0,0,74,9,'#f7ca7cDD','#4a6e54',.35)
 // Golden-angle spiral seed dots inside flower heart
 for(let k=1;k<=18;k++){
  const a=k*2.39996,r=Math.sqrt(k)*7.4
  dot(cos(a)*r,sin(a)*r,2.6,'#fff8e6')
 }
})
// Clean leader callout wire connecting flower diagram to knowledge panel
const wP=phase(.85,1.85)
wire('336 226L448 156H516','#528564',2.6,wP)
dot(336,226,5.5,'#e06f51')
// Right structured friendly educational content column
const rx=534
c.textAlign='left'
// Top category pill
box(rx,88,162,28,'#e7f2e8',14)
c.fillStyle='#3b7350';c.font='700 12px "PingFang SC"';c.fillText('自然科普卡片 · NO. 15',rx+16,107)
// Friendly editorial headline
const tP=phase(.5,1.4)
c.globalAlpha=tP
c.fillStyle='#2b3630';c.font='800 36px "PingFang SC"';c.fillText('花瓣的排列奥秘',rx,164)
c.fillStyle='#6c7a70';c.font='600 15px "PingFang SC"';c.fillText('为什么自然界偏爱黄金螺旋生长？',rx,196)
c.globalAlpha=1
// 3 concise numbered watercolor knowledge pills animating sequentially
const items=[
 ['01','137.5° 黄金角','相邻花瓣互不遮挡，精准错位生长','#f5e4cb','#c97328'],
 ['02','采光最大化','每片叶子与花瓣均能充分承接阳光','#e3f0e5','#3b7350'],
 ['03','斐波那契数列','常见花瓣数多为 3、5、8、13 等数字','#fae2dc','#c94f3d'],
]
items.forEach(([num,title,desc,bgC,acc],i)=>{
 const f=phase(1.1+i*.42,2.0+i*.42),y=224+i*76
 c.globalAlpha=f
 box(rx,y+(1-f)*14,324,62,bgC,14)
 box(rx+12,y+15+(1-f)*14,34,32,acc,10)
 c.textAlign='center';text(num,rx+29,y+36+(1-f)*14,14,'#fffaf0','Menlo',800)
 c.textAlign='left'
 c.fillStyle='#2b3630';c.font='800 16px "PingFang SC"';c.fillText(title,rx+58,y+28+(1-f)*14)
 c.fillStyle='#5c665f';c.font='500 12.5px "PingFang SC"';c.fillText(desc,rx+58,y+49+(1-f)*14)
})
c.globalAlpha=1
// Bottom gentle caption
c.fillStyle='#8c948c';c.font='600 11px "Menlo"';c.fillText('WARM WATERCOLOR EXPLAINER  ·  PHYLLOTAXIS',rx,468)
c.textAlign='center'
```
