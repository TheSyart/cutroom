# Cutroom 精制画廊动效 · B3 与 K 卡通画风上篇（21 款）

本分片存放 Cutroom 精制画廊动效的 B3（粒子聚形）与 K 卡通画风上篇（K1–K20），共 21 款纯 2D/2.5D Canvas 高精实时源码。

### B3 · 粒子聚形

```json
{"parts":["brush","paper"],"events":["星尘光粒旋涡收拢，凝结为暖灯小屋剪影","粒子流光滑变形，重构为双层发光心形与轨道星环","心形脉动呼吸，青金光晕与连接丝线在夜空闪烁"]}
```

```js
// Deep cosmic twilight canvas with subtle horizon nebula
bg(grad('#080d1c','#151936'))
shade(480,262,320,'#274c8044')
shade(480,256,195,'#ff7fa826')
// Far ambient starfield dust
many(95,(i,a,b)=>{
 const tw=.28+.72*(.5+.5*sin(time*2.6+i*3.1))
 dot(a*960,b*540,.6+rand(i*5)*1.4,'rgba(215,244,255,'+(tw*.55)+')')
})
// Smooth timeline: 0..1.4 gather into House -> 1.8..3.3 morph into pulsing Heart -> 5.4..6.0 soft scatter
const gather=phase(0,1.45),morph=phase(1.85,3.35),scatter=phase(5.45,6)
const form=gather*(1-scatter*.82)
const pulse=1+.048*sin(time*4.8)*morph
const cx=480,cy=268
// Faint luminous halo rings behind formed shape
c.save();c.globalAlpha=form*.34
ring(cx,cy,164+sin(time*2)*6,'#7df9ff55',1.2)
ring(cx,cy,198-sin(time*1.7)*5,'#ffd59a40',1)
for(let k=0;k<6;k++){
 const ka=time*.45+k*pi/3
 dot(cx+cos(ka)*198,cy+sin(ka)*198,2.6,'#ffd59a')
}
c.restore()
// Compute House target point (roof, walls, chimney, glowing window)
function housePt(i,n){
 const f=i/n
 if(f<.34){const s=f/.34;return s<.5?{x:-126+s*252,y:-12-s*212}:{x:(s-.5)*252,y:-118+(s-.5)*212}}
 if(f<.68){const s=(f-.34)/.34;return s<.34?{x:-98,y:-12+s*380}:s<.68?{x:98,y:-12+(s-.34)*380}:{x:-98+(s-.68)/.32*196,y:116}}
 if(f<.82){const s=(f-.68)/.14;return {x:52+((i%2)?18:0),y:-92-s*46}}
 const wx=((i%7)-3)*10,wy=26+(Math.floor(i/7)%5)*12
 return {x:wx,y:wy}
}
// Compute layered parametric Heart target point (outer contour + inner filigree)
function heartPt(i,n){
 const a=i/n*pi*2
 const layer=i%5===0?.62:i%3===0?.84:1.0
 const sc=9.8*layer*pulse
 const hx=sc*16*Math.pow(sin(a),3)
 const hy=-sc*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+10
 return {x:hx,y:hy}
}
// Render luminous connecting filaments along heart contour once formed
if(morph>.2){
 c.save();c.globalAlpha=morph*(1-scatter)*.26
 c.beginPath()
 for(let i=0;i<=90;i++){
  const p=heartPt(i,90)
  i?c.lineTo(cx+p.x,cy+p.y):c.moveTo(cx+p.x,cy+p.y)
 }
 c.strokeStyle='#7df9ff';c.lineWidth=1.4;c.stroke()
 c.restore()
}
// 420 sparkling particles morphing smoothly between nebula, house and heart
const total=420
for(let i=0;i<total;i++){
 const ra=rand(i*7+3),rb=rand(i*13+9)
 const swirlA=ra*pi*2+time*(.55-form*.35)
 const swirlR=120+rb*340
 const sx=cx+cos(swirlA)*swirlR,sy=cy+sin(swirlA)*swirlR*.62
 const hp=housePt(i,total),ht=heartPt(i,total)
 const tx=cx+hp.x*(1-morph)+ht.x*morph+sin(time*2.2+i)*3.2
 const ty=cy+hp.y*(1-morph)+ht.y*morph+cos(time*2.5+i*1.3)*3.2
 const px=sx*(1-form)+tx*form,py=sy*(1-form)+ty*form
 const pr=(1.1+rand(i*19)*2.5)*(1+.25*sin(time*5+i))
 const col=i%7===0?'#ffffff':i%3===0?'#7df9ff':i%2===0?'#ffd59a':'#ff8cb4'
 if(i%9===0)shade(px,py,pr*4.5,col==='#ffffff'?'#7df9ff30':col+'38')
 dot(px,py,Math.max(.5,pr),col)
}
// Center warm heart ember glow
shade(cx,cy+8,78*form,'#ffd59a38')
```

### K1 · 扁平矢量

```json
{"parts":["brush","paper"],"events":["薄荷晴空与明黄暖阳、几何丘陵平涂展开","等粗描边小屋与圆冠松树错落排布","扁平矢量角色挎包招手前行，小鸟掠过云端"]}
```

```js
// Crisp modern flat-vector pastel sky & clean warm sun
bg('#dff3e8')
const inkCol='#1e222c',coral='#ff6b4a',teal='#2d9d8f',navy='#264653',sunY='#ffd15c'
// Flat sun disc with uniform geometric radial ticks
local(728,124,time*.12,()=>{
 dot(0,0,58,sunY);ring(0,0,58,inkCol,2.8)
 for(let i=0;i<12;i++){
  const a=i*pi/6
  line(cos(a)*70,sin(a)*70,cos(a)*84,sin(a)*84,inkCol,2.8)
 }
})
// Flat pill clouds drifting smoothly
for(let i=0;i<3;i++){
 const clx=(110+i*330+time*18)%1080-60,cly=84+i*32
 box(clx,cly,116,28,'#ffffff',14)
 box(clx+24,cly-18,62,28,'#ffffff',14)
 c.strokeStyle=inkCol;c.lineWidth=2.6;c.beginPath();c.roundRect(clx,cly,116,28,14);c.stroke()
}
// Layered flat vector rolling hills with uniform crisp stroke
path('M-20 420Q210 296 470 368T980 330V550H-20Z','#9fd9c0')
path('M-20 420Q210 296 470 368T980 330',inkCol,2.8)
path('M-20 456Q280 362 560 412T980 382V550H-20Z','#63bfa0')
path('M-20 456Q280 362 560 412T980 382',inkCol,2.8)
// Crisp flat-vector townhouse on the right hill
local(706,368,0,()=>{
 box(-72,-106,144,106,'#fff8ee',6);c.strokeStyle=inkCol;c.lineWidth=3;c.strokeRect(-72,-106,144,106)
 path('M-88 -104L0 -174L88 -104Z',coral);path('M-88 -104L0 -174L88 -104Z',inkCol,3)
 box(-20,-56,40,56,navy,4);c.strokeRect(-20,-56,40,56);dot(10,-28,3.5,sunY)
 for(const s of [-1,1]){
  box(s*44-16,-84,32,28,'#a8e6ff',4);c.strokeRect(s*44-16,-84,32,28)
  line(s*44,-84,s*44,-56,inkCol,2.2)
 }
})
// Stylized flat geometric trees
for(const [tx,ty,sc,tc] of [[158,396,1,'#2d9d8f'],[230,410,.78,'#f4a261'],[848,386,.92,'#2d9d8f']]){
 local(tx,ty,sin(time*1.8+tx)*.03,()=>{
  c.scale(sc,sc)
  box(-6,-52,12,52,navy,3);dot(0,-94,42,tc);ring(0,-94,42,inkCol,2.8)
  line(0,-66,0,-116,inkCol,2.4);line(0,-84,-18,-102,inkCol,2.4);line(0,-92,16,-108,inkCol,2.4)
 })
}
// Clean flat paved walkway
box(-10,432,980,118,'#f6ead8');line(-10,432,970,432,inkCol,3)
for(let i=0;i<7;i++)box(34+i*142,478,72,8,'#e7d5bc',4)
// Bespoke flat-vector character strolling & cheerfully waving
const wx=278+phase(0,5.2)*240,step=sin(time*6.2),bob=Math.abs(step)*-6
local(wx,432+bob,0,()=>{
 // Ground pill shadow
 box(-38,-4-bob,76,10,'#d7c5ac',5)
 // Striding legs & crisp sneakers
 for(const m of [-1,1]){
  const a=m*step*28
  path('M'+(m*10)+' -66L'+(m*10+a)+' -12',navy,14)
  path('M'+(m*10)+' -66L'+(m*10+a)+' -12',inkCol,2.6)
  box(m*10+a-10,-16,32,14,'#ffffff',6)
  c.strokeStyle=inkCol;c.lineWidth=2.6;c.beginPath();c.roundRect(m*10+a-10,-16,32,14,6);c.stroke()
 }
 // Back swinging arm with tote bag
 path('M-18 -124Q-42 -96 '+(-32-step*16)+' -68',coral,13)
 box(-48-step*16,-74,34,38,sunY,5);c.strokeStyle=inkCol;c.lineWidth=2.6;c.strokeRect(-48-step*16,-74,34,38)
 // Clean flat coral sweater torso with crisp collar
 box(-30,-138,60,78,coral,18)
 c.strokeStyle=inkCol;c.lineWidth=3;c.beginPath();c.roundRect(-30,-138,60,78,18);c.stroke()
 box(-14,-138,28,12,'#ffffff',6)
 // Front waving arm
 const wv=sin(time*7.5)*16
 path('M22 -124Q56 -136 '+(64+wv*.4)+' '+(-172+wv),'#ffd3b6',12)
 path('M22 -124Q56 -136 '+(64+wv*.4)+' '+(-172+wv),inkCol,2.6)
 dot(64+wv*.4,-172+wv,9,'#ffd3b6');ring(64+wv*.4,-172+wv,9,inkCol,2.4)
 // Friendly flat head, sweeping navy hair & cheerful expression
 dot(0,-174,32,'#ffd3b6');ring(0,-174,32,inkCol,3)
 path('M-34 -176Q-32 -218 8 -212Q36 -208 32 -174Q12 -192 -12 -188Q-26 -186 -34 -176Z',navy)
 path('M-34 -176Q-32 -218 8 -212Q36 -208 32 -174',inkCol,3)
 dot(-6,-172,3.5,inkCol);dot(14,-172,3.5,inkCol)
 dot(-14,-162,5.5,'#ff9a8b');dot(20,-162,5.5,'#ff9a8b')
 path('M-2 -162Q6 -154 14 -162',inkCol,2.6)
})
// Flat geometric companion bird gliding overhead
local(560-time*22+220,164+sin(time*4)*12,0,()=>{
 path('M-26 2Q-6 -20 18 -4Q4 18 -26 2Z',coral);path('M-26 2Q-6 -20 18 -4Q4 18 -26 2Z',inkCol,2.4)
 path('M-8 -4Q-16 '+(-28+sin(time*9)*16)+' 6 -12',sunY);path('M-8 -4Q-16 '+(-28+sin(time*9)*16)+' 6 -12',inkCol,2.2)
 path('M16 -6L28 -2L16 2Z',sunY);dot(8,-5,2.5,inkCol)
})
```

### K2 · Q 版

```json
{"parts":["brush","paper"],"events":["蜜桃奶油柔光与星芒贴纸在柔焦背景浮现","大头小身Q版主角弹跳登场，星眸眨动招手","周边漂浮迷你爱心与高光泡泡随节拍律动"]}
```

```js
// Soft warm peach-cream pastel studio backdrop
bg(grad('#fff6ec','#ffe4d6'))
shade(480,260,290,'#ffffffaa')
// Soft pastel bokeh circles & floating kawaii 4-point sparkles
many(14,(i,a,b)=>{
 const sx=70+a*820,sy=60+b*420+sin(time*1.6+i)*10
 dot(sx,sy,14+rand(i*3)*22,i%2?'#ffd2c244':'#ffe9a855')
})
const outline='#4a3138',skin='#ffe0c8',hair='#5c3a3e',hoodie='#ff7a6b'
// Floating mini sparkles & hearts orbiting around chibi mascot
for(let i=0;i<6;i++){
 const ang=time*.55+i*pi/3,ox=480+cos(ang)*235,oy=258+sin(ang)*142
 local(ox,oy,sin(time*3+i)*.25,()=>{
  if(i%2===0){
   path('M0 -13Q3 -3 13 0Q3 3 0 13Q-3 3 -13 0Q-3 -3 0 -13Z','#ffd166')
   path('M0 -13Q3 -3 13 0Q3 3 0 13Q-3 3 -13 0Q-3 -3 0 -13Z',outline,2)
  }else{
   path('M0 8C-14 -2 -14 -14 -5 -14C-1 -14 0 -9 0 -9C0 -9 1 -14 5 -14C14 -14 14 -2 0 8Z','#ff85a1')
   path('M0 8C-14 -2 -14 -14 -5 -14C-1 -14 0 -9 0 -9C0 -9 1 -14 5 -14C14 -14 14 -2 0 8Z',outline,2)
  }
 })
}
// Bouncy Chibi 1:1 mascot with squash-and-stretch rhythm
const bounce=Math.abs(sin(time*3.8)),sqX=1+(1-bounce)*.045,sqY=1-(1-bounce)*.045
const blink=(time%3.2)>3.02
// Soft pastel floor shadow
c.save();c.fillStyle='#e5baa888';c.beginPath();c.ellipse(480,446,94-bounce*14,18,0,0,pi*2);c.fill();c.restore()
local(480,318-bounce*22,sin(time*1.9)*.04,()=>{
 c.scale(sqX,sqY)
 // Stubby little chibi sneakers & legs
 for(const m of [-1,1]){
  const kick=m*sin(time*3.8)*6
  box(m*28-18,92+kick,36,28,'#fff8f2',14)
  c.strokeStyle=outline;c.lineWidth=3.6;c.beginPath();c.roundRect(m*28-18,92+kick,36,28,14);c.stroke()
  box(m*28-14,108+kick,28,10,hoodie,5)
 }
 // Cute compact chibi hoodie torso
 path('M-56 26Q-62 104 0 104Q62 104 56 26Z',hoodie)
 path('M-56 26Q-62 104 0 104Q62 104 56 26Z',outline,4)
 // Hoodie front pocket & cream drawstrings
 box(-26,64,52,26,'#ff9688',10)
 c.strokeStyle=outline;c.lineWidth=2.6;c.beginPath();c.roundRect(-26,64,52,26,10);c.stroke()
 for(const m of [-1,1]){line(m*12,32,m*14,56,'#fff8f0',3.2);dot(m*14,58,4.2,'#ffd166')}
 // Stubby waving arms
 local(-56,42,-.5+.25*sin(time*5),()=>{
  box(-36,-14,42,26,hoodie,13);c.strokeStyle=outline;c.lineWidth=3.6;c.beginPath();c.roundRect(-36,-14,42,26,13);c.stroke()
  dot(-34,0,12,skin);ring(-34,0,12,outline,3.2)
 })
 local(56,36,-.95+.42*sin(time*6.4),()=>{
  box(-6,-14,46,26,hoodie,13);c.strokeStyle=outline;c.lineWidth=3.6;c.beginPath();c.roundRect(-6,-14,46,26,13);c.stroke()
  dot(38,0,12,skin);ring(38,0,12,outline,3.2)
 })
 // Back chestnut bob hair volume & cat-ear tufts
 dot(0,-66,118,hair);ring(0,-66,118,outline,4.2)
 for(const m of [-1,1]){
  path('M'+(m*62)+' -156L'+(m*96)+' -206L'+(m*102)+' -132Z',hoodie)
  path('M'+(m*62)+' -156L'+(m*96)+' -206L'+(m*102)+' -132Z',outline,4)
  path('M'+(m*72)+' -156L'+(m*91)+' -188L'+(m*94)+' -142Z','#ffd0c7')
 }
 // Soft round oversized chibi face
 c.fillStyle=skin;c.beginPath();c.ellipse(0,-48,104,90,0,0,pi*2);c.fill()
 c.strokeStyle=outline;c.lineWidth=4;c.stroke()
 // Soft rosy cheeks
 for(const m of [-1,1]){
  c.fillStyle='#ff9ea899';c.beginPath();c.ellipse(m*62,-24,18,10,0,0,pi*2);c.fill()
 }
 // Big starry expressive chibi eyes (with periodic happy blink)
 for(const m of [-1,1]){
  const ex=m*42,ey=-46
  if(blink){
   path('M'+(ex-18)+' '+(ey+2)+'Q'+ex+' '+(ey-14)+' '+(ex+18)+' '+(ey+2),outline,4.5)
  }else{
   c.fillStyle=outline;c.beginPath();c.ellipse(ex,ey,21,25,0,0,pi*2);c.fill()
   c.fillStyle='#a85c75';c.beginPath();c.ellipse(ex,ey+8,14,11,0,0,pi*2);c.fill()
   c.fillStyle='#ffcbdc';c.beginPath();c.ellipse(ex,ey+12,9,5,0,0,pi*2);c.fill()
   dot(ex-7,ey-9,7.5,'#ffffff');dot(ex+8,ey+2,3.5,'#ffffff')
  }
 }
 // Cute cat smile & tiny blush lines
 path('M-13 -16Q-6 -8 0 -15Q6 -8 13 -16',outline,3.4)
 // Fluffy layered front bangs + glossy anime halo highlight + star hairpin
 path('M-104 -74Q-96 -166 0 -164Q96 -166 104 -74Q74 -102 48 -72Q24 -104 0 -70Q-26 -104 -54 -72Q-78 -102 -104 -74Z',hair)
 path('M-104 -74Q-96 -166 0 -164Q96 -166 104 -74',outline,4)
 path('M-64 -116Q0 -138 64 -116','#9e6d73',6)
 local(74,-108,.22,()=>{
  box(-18,-7,36,14,'#ffd166',7);c.strokeStyle=outline;c.lineWidth=2.6;c.beginPath();c.roundRect(-18,-7,36,14,7);c.stroke()
 })
})
```

### K3 · 卡哇伊

```json
{"parts":["brush","paper"],"events":["草莓牛奶粉彩彩虹与微笑云朵柔和铺陈","圆滚滚豆豆眼小兔捧着草莓蛋糕摇摆登场","小雏菊与迷你圆黄鸡伴随甜系节奏轻弹"]}
```

```js
// Cotton-candy kawaii sky & pastel rainbow arc
bg(grad('#ffe4f0','#fff8ec'))
const cocoa='#5e4249',pink='#ff9ec4',mint='#a7e8d4',butter='#ffe28a'
// Soft pastel 3-band rainbow arch
for(let i=0;i<3;i++){
 ring(480,455,345-i*24,['#ffb6d2aa','#ffe596aa','#b3ead8aa'][i],22,pi,pi*2)
}
// Puffy smiling kawaii clouds drifting gently
for(const [cx0,cy0,sp] of [[156,118,12],[794,132,-10]]){
 local(cx0+sin(time*.9+cx0)*sp,cy0,0,()=>{
  dot(-34,6,28,'#ffffff');dot(34,8,26,'#ffffff');dot(0,-6,36,'#ffffff');box(-38,6,76,28,'#ffffff',12)
  dot(-11,2,2.6,cocoa);dot(11,2,2.6,cocoa)
  dot(-20,7,4.5,'#ffb8d0');dot(20,7,4.5,'#ffb8d0')
  path('M-4 6Q0 11 4 6',cocoa,2)
 })
}
// Pastel gingham picnic meadow strip at bottom
box(0,396,960,144,'#ffd9e8')
for(let x=0;x<960;x+=48)box(x,396,24,144,'#ffc5dc66')
for(let y=396;y<540;y+=36)box(0,y,960,18,'#ffffff55')
line(0,396,960,396,cocoa,3)
// Blooming pastel daisies along the meadow
for(const [fx,fy,r] of [[126,432,26],[214,468,20],[756,464,22],[848,434,27]]){
 flower(fx,fy,r,6,'#ffffff',butter,time*.4+fx)
 ring(fx,fy,r*.28,cocoa,1.8)
}
// Center marshmallow-round Kawaii Bunny plush character
const sway=sin(time*2.6)*.05,hop=Math.abs(sin(time*2.6))*-10
c.fillStyle='#e5acc288';c.beginPath();c.ellipse(480,432,126,20,0,0,pi*2);c.fill()
local(480,304+hop,sway,()=>{
 // Plump round rabbit ears with pastel pink inner ears
 for(const m of [-1,1]){
  local(m*58,-102,m*(.18+sin(time*3.2+m)*.06),()=>{
   c.fillStyle='#ffffff';c.beginPath();c.ellipse(0,-48,30,66,0,0,pi*2);c.fill()
   c.strokeStyle=cocoa;c.lineWidth=4;c.stroke()
   c.fillStyle='#ffc2da';c.beginPath();c.ellipse(0,-44,15,44,0,0,pi*2);c.fill()
  })
 }
 // Round pastel ribbon bow on right ear
 local(76,-126,.22,()=>{
  path('M0 0C-18 -20 -36 -6 -22 10C-10 20 0 8 0 0Z',pink);path('M0 0C-18 -20 -36 -6 -22 10C-10 20 0 8 0 0Z',cocoa,3)
  path('M0 0C18 -20 36 -6 22 10C10 20 0 8 0 0Z',pink);path('M0 0C18 -20 36 -6 22 10C10 20 0 8 0 0Z',cocoa,3)
  dot(0,2,9,butter);ring(0,2,9,cocoa,3)
 })
 // Ultra-round squishy mochi body
 c.fillStyle='#ffffff';c.beginPath();c.ellipse(0,12,138,118,0,0,pi*2);c.fill()
 c.strokeStyle=cocoa;c.lineWidth=4.2;c.stroke()
 // Soft pink pastel belly oval
 c.fillStyle='#fff0f6';c.beginPath();c.ellipse(0,56,74,48,0,0,pi*2);c.fill()
 // Tiny glossy bean eyes & soft peach cheeks
 for(const m of [-1,1]){
  dot(m*48,-12,8.5,cocoa);dot(m*48-2.5,-15,2.6,'#ffffff')
  c.fillStyle='#ffacc9bb';c.beginPath();c.ellipse(m*72,8,19,11,0,0,pi*2);c.fill()
 }
 // Tiny kawaii nose & w-mouth
 c.fillStyle='#ff8cb8';c.beginPath();c.ellipse(0,-4,6.5,4.5,0,0,pi*2);c.fill()
 path('M-11 6Q-5 14 0 7Q5 14 11 6',cocoa,3.2)
 // Frosted strawberry cupcake held between stubby paws
 local(0,62,0,()=>{
  path('M-26 6L-20 36H20L26 6Z','#ffd28a');path('M-26 6L-20 36H20L26 6Z',cocoa,3)
  dot(-14,2,14,'#ffffff');dot(14,2,14,'#ffffff');dot(0,-6,18,'#ffffff')
  path('M-28 6Q-24 -22 0 -22Q24 -22 28 6Z','#ffffff');path('M-28 6Q-24 -22 0 -22Q24 -22 28 6Z',cocoa,3)
  dot(0,-24,9,'#ff6b8b');ring(0,-24,9,cocoa,2.6)
 })
 // Round little paws hugging the cupcake
 for(const m of [-1,1]){
  c.fillStyle='#ffffff';c.beginPath();c.ellipse(m*44,68,24,18,m*-.3,0,pi*2);c.fill()
  c.strokeStyle=cocoa;c.lineWidth=3.6;c.stroke()
 }
})
// Plump little yellow chick buddy hopping on the right
local(664,394-Math.abs(sin(time*4.2+1))*14,sin(time*4.2)*.08,()=>{
 c.fillStyle=butter;c.beginPath();c.ellipse(0,0,38,34,0,0,pi*2);c.fill()
 c.strokeStyle=cocoa;c.lineWidth=3.6;c.stroke()
 dot(-12,-4,4.5,cocoa);dot(12,-4,4.5,cocoa)
 dot(-21,4,6,'#ffaac6');dot(21,4,6,'#ffaac6')
 path('M-5 2L0 9L5 2Z','#ff925c');path('M-5 2L0 9L5 2Z',cocoa,2)
})
```

### K4 · 极简线条小人

```json
{"parts":["brush","paper"],"events":["留白纸面拉出极简地平线与单线远山","线条小人披着珊瑚红围巾轻松踱步","灵感灯泡与微风飞鸟在负空间轻巧浮现"]}
```

```js
// Generous warm gallery-white negative space with subtle fine paper grain
bg('#faf8f3')
noise(1600,'#1e22280b')
const mono='#1c2028',accent='#ff6b4a'
// Single continuous crisp horizon line + whisper-thin distant hill arc
const drawLine=phase(0,1.2)
line(70,398,70+820*drawLine,398,mono,2.4)
c.save();c.globalAlpha=.24*drawLine
path('M110 398Q270 318 420 398M540 398Q685 336 830 398',mono,1.6)
c.restore()
// Minimalist single-stroke gliding ink birds in open upper sky
for(let i=0;i<3;i++){
 const bx=620+i*64-time*14,by=118+i*24+sin(time*3+i)*6,fl=sin(time*6+i*1.4)*7
 path('M'+(bx-16)+' '+(by-fl)+'Q'+(bx-6)+' '+(by-10)+' '+bx+' '+by+'Q'+(bx+6)+' '+(by-10)+' '+(bx+16)+' '+(by-fl),mono,2.2)
}
// Subtle ink puddle on ground ahead of character
c.save();c.strokeStyle=mono;c.lineWidth=1.8;c.globalAlpha=.45
c.beginPath();c.ellipse(618,408,42,6,0,0,pi*2);c.stroke()
c.beginPath();c.ellipse(618,408,20+sin(time*3)*4,2.5,0,0,pi*2);c.stroke()
c.restore()
// Expressive monoline character strolling smoothly across the negative space
const px=254+phase(0,5.2)*260,walk=sin(time*5.4),bob=Math.abs(walk)*-5
local(px,398+bob,0,()=>{
 // Soft minimal foot contact marks
 c.save();c.globalAlpha=.14;c.fillStyle=mono;c.beginPath();c.ellipse(0,2-bob,26,4,0,0,pi*2);c.fill();c.restore()
 // Fluid bezier legs with crisp little line feet
 for(const m of [-1,1]){
  const sw=m*walk*32,knee=sw*.5+8
  path('M0 -72Q'+knee+' -38 '+sw+' -3',mono,3.8)
  line(sw,-3,sw+13,-3,mono,3.8)
 }
 // Slightly curved relaxed spine
 path('M0 -72Q-6 -112 2 -148',mono,3.8)
 // Expressive swinging arms (front hand holds a floating coral balloon string)
 path('M-2 -134Q-24 -106 '+(-28-walk*18)+' -84',mono,3.6)
 path('M2 -134Q26 -116 48 -124',mono,3.6)
 // Minimalist head tilted slightly with single expressive dot eye & serene smile
 local(4,-176,.06*sin(time*2.7),()=>{
  ring(0,0,26,mono,3.8)
  dot(11,-4,2.8,mono)
  path('M7 8Q14 12 19 6',mono,2.4)
 })
 // Signature flowing coral-red scarf trailing behind in the breeze
 const sf=sin(time*5.5)*8
 path('M-10 -144Q2 -138 14 -144',accent,6.5)
 path('M-8 -143Q-38 '+(-146+sf)+' -66 '+(-130-sf*.8),accent,6.5)
 // Floating coral balloon tethered to front hand
 const blx=66+sin(time*2.2)*9,bly=-246+cos(time*2.6)*7
 path('M48 -124Q'+(56+sin(time*2)*6)+' -184 '+blx+' '+(bly+28),mono,1.6)
 c.fillStyle=accent;c.beginPath();c.ellipse(blx,bly,22,27,0,0,pi*2);c.fill()
 c.strokeStyle=mono;c.lineWidth=2.4;c.stroke()
 path('M'+(blx-9)+' '+(bly-12)+'Q'+(blx-4)+' '+(bly-18)+' '+(blx+2)+' '+(bly-15),'#ffffff',2.4)
})
// Minimalist glowing coral idea-spark blooming above at mid-story
const idea=phase(1.6,2.8)
if(idea>.01){
 local(px+8,118-idea*10,0,()=>{
  c.globalAlpha=idea
  ring(0,0,16,mono,2.6);line(-7,16,7,16,mono,2.6);line(-5,21,5,21,mono,2.4)
  for(let i=0;i<7;i++){
   const a=-pi+i*pi/6,r0=24,r1=33+sin(time*5+i)*3
   line(cos(a)*r0,sin(a)*r0,cos(a)*r1,sin(a)*r1,accent,2.6)
  }
  c.globalAlpha=1
 })
}
// Subtle minimalist caption stamp in lower right
text('LESS IS MORE',826,488,12,'#1c202866','Helvetica Neue',600)
```

### K5 · 孟菲斯扁平人

```json
{"parts":["brush","paper"],"events":["波浪折线与奶油色块拼贴出孟菲斯舞台","长手长脚扁平人物大步迈进并托起创意卡片","几何植物叶与漂浮圆点随动态轻快弹跳"]}
```

```js
// Warm editorial cream canvas with oversized organic Alegria/Memphis color blobs
bg('#fff3da')
const inkM='#1b1f3b',corM='#ff6448',cobM='#2a52be',mintM='#38b29a',lavM='#b8a4f5',goldM='#ffca4b'
// Large flat abstract background shapes & Memphis botanical leaves
path('M-20 420Q130 220 340 270Q520 315 580 550H-20Z','#f7e2bc')
path('M610 -20Q740 160 980 120V-20Z','#dce8ff')
// Stylized flat oversized Memphis botanical leaves on left & right
local(124,442,sin(time*1.8)*.04,()=>{
 path('M0 0Q-64 -110 -12 -220Q48 -120 0 0Z',mintM)
 path('M0 0Q-14 -105 -12 -210','#1f7566',3)
 path('M18 0Q88 -76 112 -164Q30 -128 18 0Z','#2b9580')
})
local(858,452,-sin(time*1.6)*.04,()=>{
 path('M0 0Q54 -128 8 -232Q-52 -136 0 0Z',lavM)
 path('M0 0Q10 -116 8 -216','#7762b8',3)
})
// Classic Memphis confetti: dot grid, zigzag squiggle, triangles & rings
for(let r=0;r<4;r++)for(let k=0;k<5;k++)dot(82+k*18,74+r*18,2.6,inkM)
path('M720 82L740 64L760 82L780 64L800 82L820 64',corM,5)
ring(198,176,18,cobM,5);dot(792,202,11,goldM)
path('M246 462L272 426L294 466Z',goldM)
// Floating editorial UI idea card on upper right
const cardY=148+sin(time*2.6)*9
local(664,cardY,.04*cos(time*2.2),()=>{
 box(-96,-54,192,108,'#ffffff',14)
 c.strokeStyle=inkM;c.lineWidth=3;c.beginPath();c.roundRect(-96,-54,192,108,14);c.stroke()
 dot(-66,-22,14,goldM);box(-40,-32,108,10,inkM,5);box(-40,-14,76,8,'#c9d4e8',4)
 for(let i=0;i<4;i++)box(-74+i*38,16-i*4,24,22+i*4,[corM,mintM,cobM,lavM][i],4)
})
// Ground baseline
line(130,456,830,456,inkM,3)
// Elongated Alegria / Corporate Memphis character with sweeping rubbery limbs & small head
const cx=360+phase(0,5.2)*115,sw=sin(time*3.2)
local(cx,306+sin(time*3.2)*6,.03*sw,()=>{
 // Long exaggerated striding legs in bold navy trousers
 path('M-18 28Q-64 96 -116 144',inkM,34)
 path('M18 28Q74 88 122 142','#28305c',34)
 // Crisp white oversized sneakers
 box(-142,134,54,18,'#ffffff',8);box(106,134,56,18,'#ffffff',8)
 box(-142,146,54,6,corM,3);box(106,146,56,6,corM,3)
 // Long sweeping left arm holding geometric spark
 const lArmY=-34+sin(time*3.6)*24
 path('M-44 -58Q-118 -76 -164 '+lArmY,cobM,24)
 dot(-168,lArmY,15,'#ffba94')
 // Right sweeping arm reaching up enthusiastically toward floating UI card
 const rArmY=-124+cos(time*3.4)*18
 path('M46 -56Q122 -74 176 '+rArmY,cobM,24)
 dot(180,rArmY,15,'#ffba94')
 // Oversized trapezoidal/sculptural coral sweater torso
 path('M-58 -76Q0 -96 58 -76L76 42H-74Z',corM)
 path('M-22 -78Q0 -58 22 -78','#ffffff',5)
 // Distinctively small stylized Alegria head + flowing bold cobalt hair swoop
 path('M-22 -142Q-66 -124 -86 -82Q-36 -74 -12 -108Z',inkM)
 dot(4,-128,24,'#ffba94')
 path('M-20 -132Q-16 -164 16 -156Q36 -150 28 -126Q8 -140 -20 -132Z',inkM)
 dot(12,-128,2.6,inkM);path('M8 -118Q14 -114 20 -118',inkM,2.2)
})
```

### K6 · 清线漫画

```json
{"parts":["brush","paper"],"events":["欧式清线街景与复古敞篷车平涂勾线呈现","清线小记者携小白犬稳步穿行石板街","经典漫画气泡弹出，尽显丁丁式清线质感"]}
```

```js
// Franco-Belgian Ligne Claire comic panel with clean white margin border
bg('#f8f5ec')
const inkL='#181b22',skyL='#b9dff0',brick='#d96846',ochre='#f2c96b',redC='#d93d3d'
// Clip inside crisp comic panel border
c.save();c.beginPath();c.rect(26,24,908,492);c.clip()
box(26,24,908,366,skyL)
// Flat-outlined comic cumulus clouds
for(const [cx,cy,s] of [[186,104,1],[752,96,.85]]){
 local(cx+time*9*s,cy,0,()=>{
  c.scale(s,s)
  path('M-64 14Q-74 -12 -46 -16Q-36 -42 -4 -34Q22 -48 44 -22Q72 -20 68 14Z','#ffffff')
  path('M-64 14Q-74 -12 -46 -16Q-36 -42 -4 -34Q22 -48 44 -22Q72 -20 68 14Z',inkL,2.4)
 })
}
// European stepped-gable townhouses with flat color fills & uniform 2.4px ink lines
local(158,388,0,()=>{
 box(-110,-212,220,212,'#f7e6c4');c.strokeStyle=inkL;c.lineWidth=2.6;c.strokeRect(-110,-212,220,212)
 path('M-116 -212L0 -286L116 -212Z',brick);path('M-116 -212L0 -286L116 -212Z',inkL,2.6)
 for(let r=0;r<2;r++)for(let k=0;k<3;k++){
  const wx=-84+k*64,wy=-184+r*78
  box(wx,wy,40,54,'#8ec5de');c.strokeRect(wx,wy,40,54);line(wx+20,wy,wx+20,wy+54,inkL,2);line(wx,wy+27,wx+40,wy+27,inkL,2)
 }
})
local(726,388,0,()=>{
 box(-138,-238,276,238,'#f3d5a5');c.strokeStyle=inkL;c.lineWidth=2.6;c.strokeRect(-138,-238,276,238)
 path('M-148 -238L-108 -296H108L148 -238Z','#4a6fa5');path('M-148 -238L-108 -296H108L148 -238Z',inkL,2.6)
 // Ground floor bookstore awning
 box(-112,-96,224,96,'#ffffff');c.strokeRect(-112,-96,224,96)
 for(let i=0;i<7;i++){
  box(-114+i*32,-104,32,26,i%2?redC:'#fff9ed');c.strokeRect(-114+i*32,-104,32,26)
 }
 for(let k=0;k<3;k++){
  const wx=-104+k*82
  box(wx,-204,48,66,'#8ec5de');c.strokeRect(wx,-204,48,66)
  line(wx+24,-204,wx+24,-138,inkL,2)
 }
})
// Clean cobblestone sidewalk & road
box(26,388,908,42,'#d8cfc0');line(26,388,934,388,inkL,2.6)
box(26,430,908,86,'#9fa6ad');line(26,430,934,430,inkL,2.6)
for(let i=0;i<14;i++)line(54+i*66,388,42+i*66,430,inkL,1.4)
// Vintage red European touring car parked on the street
local(736,446,0,()=>{
 path('M-104 0V-38L-64 -42L-36 -78H42L70 -40L106 -30V0Z',redC)
 path('M-104 0V-38L-64 -42L-36 -78H42L70 -40L106 -30V0Z',inkL,2.6)
 path('M-54 -42L-30 -70H34L54 -42Z','#c7e8f5');path('M-54 -42L-30 -70H34L54 -42Z',inkL,2.4)
 line(4,-70,4,-42,inkL,2.4);box(-112,-14,22,10,'#e8ecef',3);box(92,-14,22,10,'#e8ecef',3)
 for(const m of [-1,1]){dot(m*62,0,22,inkL);dot(m*62,0,12,'#f7e6c4');ring(m*62,0,12,inkL,2);dot(m*62,0,4,inkL)}
})
// Jaunty Ligne Claire young reporter striding with crisp white terrier
const rx=244+phase(0,5.2)*190,st=sin(time*6.4),rb=Math.abs(st)*-4
local(rx,444+rb,0,()=>{
 for(const m of [-1,1]){
  const lg=m*st*22
  path('M'+(m*6)+' -54L'+(m*6+lg)+' -8',inkL,9)
  path('M'+(m*6)+' -54L'+(m*6+lg)+' -8','#7a5438',5)
  box(m*6+lg-6,-10,24,10,'#3b2a20',4);c.strokeStyle=inkL;c.lineWidth=2.2;c.strokeRect(m*6+lg-6,-10,24,10)
 }
 // Iconic khaki trench coat & blue sweater collar
 path('M-28 -118H24L34 -42H-34Z',ochre);path('M-28 -118H24L34 -42H-34Z',inkL,2.6)
 path('M-16 -118L0 -96L16 -118Z','#3a78b5');path('M-16 -118L0 -96L16 -118Z',inkL,2.2)
 // Head with iconic upward reporter quiff
 dot(0,-144,24,'#ffd8bc');ring(0,-144,24,inkL,2.6)
 path('M-22 -152Q-18 -178 4 -174Q18 -190 28 -172Q18 -166 22 -154Q4 -162 -22 -152Z','#d9843b')
 path('M-22 -152Q-18 -178 4 -174Q18 -190 28 -172Q18 -166 22 -154',inkL,2.4)
 dot(8,-144,2.6,inkL);dot(16,-144,2.6,inkL);path('M8 -134Q13 -130 18 -134',inkL,2)
})
// Scruffy little white terrier trotting ahead
local(rx+94,444-Math.abs(sin(time*8.5))*5,0,()=>{
 box(-20,-24,40,18,'#ffffff',8);c.strokeStyle=inkL;c.lineWidth=2.4;c.beginPath();c.roundRect(-20,-24,40,18,8);c.stroke()
 dot(20,-28,13,'#ffffff');ring(20,-28,13,inkL,2.4);dot(30,-27,3,inkL);dot(22,-31,2,inkL)
 path('M-20 -22L-28 -34',inkL,2.6)
 for(const m of [-12,10])line(m,-6,m+sin(time*8.5+m)*5,2,inkL,3.2)
})
// Crisp Ligne Claire speech balloon popping smoothly
const pop=phase(.7,1.45)
if(pop>.02){
 local(436,154,0,()=>{
  c.scale(pop,pop)
  path('M-142 -42H142Q156 -42 156 -28V22Q156 36 142 36H-18L-46 68L-42 36H-142Q-156 36 -156 22V-28Q-156 -42 -142 -42Z','#ffffff')
  path('M-142 -42H142Q156 -42 156 -28V22Q156 36 142 36H-18L-46 68L-42 36H-142Q-156 36 -156 22V-28Q-156 -42 -142 -42Z',inkL,3)
  text('出发去冒险！',0,8,27,inkL,'PingFang SC',800)
 })
}
c.restore()
// Crisp outer comic frame border
frameBox(26,24,908,492,inkL,4)
```

### K7 · 日式动画

```json
{"parts":["brush","paper"],"events":["黄昏天际与层叠积雨云透出暖金余晖","赛璐珞动漫少女迎风回眸，发丝与领结飘动","樱花瓣与温暖镜头光斑横穿景深飘散"]}
```

```js
// Shinkai-inspired cinematic anime sunset sky gradient
const sky=c.createLinearGradient(0,0,0,540)
sky.addColorStop(0,'#224c8a');sky.addColorStop(.46,'#5c7fb8');sky.addColorStop(.78,'#f2a88a');sky.addColorStop(1,'#ffd7a3')
bg(sky)
// Glowing low sun & warm atmospheric lens bloom
shade(704,316,250,'#ffe5aa88');dot(704,316,44,'#fff8e6')
// Towering cel-shaded anime cumulonimbus clouds with cream highlights & lavender shadows
for(const [cx,cy,r] of [[688,284,84],[784,264,74],[614,306,62],[854,298,66],[226,262,64],[144,292,56]]){
 dot(cx,cy+10,r,'#8d8ab5cc')
 dot(cx-8,cy-4,r*.92,'#fff0df')
}
// Distant coastal city silhouette & iconic anime utility pole with power lines
hills(438,24,.3,'#2a3558')
for(let i=0;i<16;i++)box(i*64+10,432-rand(i*7)*42,36,70,'#1e2948')
line(788,162,788,540,'#1c233d',6);line(756,204,820,204,'#1c233d',4);line(762,226,814,226,'#1c233d',3)
path('M-10 172Q390 248 762 204','#1c233d88',1.6);path('M-10 198Q410 278 814 226','#1c233d77',1.4)
// Cel-shaded anime protagonist portrait (three-quarter view, wind-swept hair & crisp rim light)
const inkA='#181e36',hairD='#1e2c52',hairM='#30487a',skinA='#ffe2cc',skinS='#e8ad94'
const wind=sin(time*3.2),tilt=.028*sin(time*1.8)
local(372,344,tilt,()=>{
 // Back hair silhouette flowing dramatically in golden dusk wind
 path('M-124 -94Q-184 18 '+(-216+wind*22)+' 142Q-112 126 -72 178H92Q128 92 106 -52Z',hairD)
 // Rim-lit golden edge along back hair
 path('M106 -52Q126 32 102 128','#ffd59e',3.5)
 // Sailor/school uniform shoulders with cel shadow & fluttering crimson ribbon
 path('M-128 206Q-116 96 -34 78H36Q118 96 132 206Z','#f5f7fc')
 path('M-128 206Q-116 96 -34 78H36Q118 96 132 206Z',inkA,3)
 path('M-94 94L0 162L94 94L118 134L0 198L-118 134Z','#263d6e')
 path('M0 156L'+(28+wind*10)+' 204L'+(6+wind*7)+' 208L-4 162Z','#e63956')
 path('M-4 156L'+(-30+wind*8)+' 202L'+(-8+wind*6)+' 206L4 162Z','#d42b48')
 dot(0,156,11,'#ff4d6d')
 // Neck with crisp cel-shaded chin shadow
 box(-20,24,40,66,skinA,10);path('M-20 34Q0 64 20 34V62H-20Z',skinS)
 // Sculpted anime face contour & golden rim highlight
 path('M-76 -84Q-80 28 0 60Q80 28 76 -84Q70 -148 0 -148Q-70 -148 -76 -84Z',skinA)
 path('M22 -128Q76 -92 72 -18Q64 34 6 58Q54 22 52 -46Q48 -100 22 -128Z',skinS)
 path('M-76 -84Q-80 28 0 60Q80 28 76 -84',inkA,2.8)
 // Expressive detailed anime eyes (sapphire iris, double specular catchlights, crisp lashes)
 for(const m of [-1,1]){
  const ex=m*34,ey=-22
  path('M'+(ex-22)+' '+(ey+2)+'Q'+ex+' '+(ey-18)+' '+(ex+22)+' '+(ey+1)+'Q'+ex+' '+(ey+16)+' '+(ex-22)+' '+(ey+2)+'Z','#ffffff')
  c.fillStyle='#244b8a';c.beginPath();c.ellipse(ex,ey+1,13,14,0,0,pi*2);c.fill()
  c.fillStyle='#62b6ff';c.beginPath();c.ellipse(ex,ey+6,9,7,0,0,pi*2);c.fill()
  dot(ex,ey+1,5.5,'#111830');dot(ex-5,ey-5,4.2,'#ffffff');dot(ex+5,ey+5,2,'#ffffff')
  path('M'+(ex-24)+' '+(ey+1)+'Q'+ex+' '+(ey-21)+' '+(ex+24)+' '+(ey),inkA,4.4)
  path('M'+(ex-16)+' '+(ey-24)+'Q'+ex+' '+(ey-30)+' '+(ex+16)+' '+(ey-22),inkA,2)
 }
 // Delicate nose shadow & gentle smile
 path('M2 0L-3 8L4 10',skinS,2);path('M-11 26Q0 34 14 25',inkA,2.4)
 // Sculpted front anime bangs + sunlit hair halo band
 path('M-84 -68Q-86 -166 4 -166Q92 -164 88 -54Q64 -102 44 -40Q30 -96 4 -34Q-14 -94 -42 -42Q-60 -98 -84 -68Z',hairM)
 path('M-84 -68Q-86 -166 4 -166Q92 -164 88 -54',inkA,2.8)
 path('M-56 -110Q0 -130 56 -108','#8fb4eb88',5.5)
 // Sweeping foreground hair strand fluttering in breeze
 path('M72 -84Q'+(112+wind*14)+' -10 '+(88+wind*22)+' 78Q'+(74+wind*14)+' 10 56 -64Z',hairD)
})
// Drifting sakura petals & warm anamorphic bokeh lights across foreground
many(36,(i,a,b)=>{
 const px=(a*1040+time*(95+rand(i)*65))%1040-40
 const py=(b*580+sin(time*2.4+i)*36+time*24)%580-20
 local(px,py,time*1.8+i,()=>{
  path('M-8 0Q0 -7 8 0Q0 6 -8 0Z',i%3?'#ffc4d6':'#fff0f5')
 })
})
for(const [lx,ly,lr] of [[612,188,26],[824,382,36],[172,386,28]])shade(lx,ly,lr,'#ffe7b844')
```

### K8 · 绘本

```json
{"parts":["brush","paper"],"events":["暖杏纸纹天幕与柔边手绘丘陵层叠展开","红瓦童话小屋升起炊烟，果树缀满红果","披风旅人提灯沿石径前行，燕群掠过暖空"]}
```

```js
// Warm cream gouache storybook paper canvas
bg(grad('#f9edd8','#f0d9b5'))
shade(708,128,150,'#ffe8b088');dot(708,128,48,'#ffcf77')
// Soft watercolor-gouache pastel sky wisps
for(let i=0;i<5;i++){
 const cx=(120+i*210+time*8)%1040-40,cy=92+i*22
 c.fillStyle='#fff9ee99';c.beginPath();c.ellipse(cx,cy,76+i*8,16,0,0,pi*2);c.fill()
}
// Soft rolling storybook patchwork hills in sage & warm olive
hills(336,48,.4,'#a7be8a')
hills(388,42,1.9,'#86a66c')
// Winding warm pebble path curving from cottage to foreground
path('M286 382Q376 420 434 452T610 550H468Q366 472 248 394Z','#e7d2ad')
for(let i=0;i<14;i++){
 const f=i/13,px=274+f*260+sin(f*4)*18,py=394+f*132
 c.fillStyle='#d1b58a';c.beginPath();c.ellipse(px,py,9+f*6,4+f*2,0,0,pi*2);c.fill()
}
// Cozy storybook cottage with crooked charm, glowing windows & curling smoke
local(284,376,0,()=>{
 // Curling chimney smoke puffs rising gently
 for(let i=0;i<5;i++){
  const sf=(time*.35+i*.2)%1
  dot(46+sin(sf*5+i)*14,-138-sf*86,8+sf*18,'rgba(255,250,240,'+((1-sf)*.68)+')')
 }
 box(36,-142,20,42,'#9c5942',4)
 // Warm stucco cottage body & terracotta shingled roof
 path('M-76 0L-82 -92H82L76 0Z','#f7ebd2')
 path('M-104 -86Q0 -174 104 -86Q0 -96 -104 -86Z','#c66549')
 // Arched wooden door & glowing honey-gold window
 path('M-18 0V-44Q0 -62 18 -44V0Z','#87513c')
 dot(8,-22,2.8,'#f7d07a')
 for(const m of [-1,1]){
  shade(m*48,-52,24,'#ffd87a55')
  box(m*48-14,-66,28,28,'#ffe08c',12)
  line(m*48,-66,m*48,-38,'#9c6348',2);line(m*48-14,-52,m*48+14,-52,'#9c6348',2)
 }
})
// Lush storybook orchard trees with dappled leaf clusters & tiny red apples
for(const [tx,ty,sc,lc] of [[688,386,1.15,'#d4834e'],[796,406,.88,'#6a8e58'],[116,402,.95,'#c77548']]){
 local(tx,ty,sin(time*1.4+tx)*.025,()=>{
  c.scale(sc,sc)
  path('M-10 0Q-6 -56 -2 -96H8Q10 -56 14 0Z','#6e4d3a')
  path('M2 -54L-28 -84M6 -64L32 -88','#6e4d3a',5)
  for(const [lx,ly,lr,c0] of [[-28,-112,38,lc],[28,-108,36,lc],[0,-138,44,'#e39d5c'],[0,-98,38,lc]]){
   dot(lx,ly,lr,c0)
  }
  for(const [ax,ay] of [[-22,-118],[18,-132],[32,-102],[-6,-96]])dot(ax,ay,5,'#d94b43')
 })
}
// Tiny stippled wildflower clusters across foreground meadow
many(28,(i,a,b)=>{
 const fx=40+a*880,fy=408+b*118
 dot(fx,fy,3.2,['#fff7e2','#e87a64','#f5ca69'][i%3])
})
// Small hooded storybook traveler strolling along the path with a warm lantern
const trX=366+phase(0,5.2)*160,trY=446+phase(0,5.2)*46
local(trX,trY-Math.abs(sin(time*5))*4,0,()=>{
 path('M-16 0L-10 -46H10L18 0Z','#c95443')
 dot(0,-54,15,'#c95443');dot(5,-54,9,'#f9dec2');dot(8,-55,1.8,'#4f362c')
 line(12,-34,26,-36,'#5c3d30',2.6)
 shade(26,-22,26,'#ffe18588');box(21,-31,10,15,'#ffe899',3);frameBox(21,-31,10,15,'#6b4735',1.5)
})
// Swallows gliding softly across the warm storybook sky
for(let i=0;i<4;i++)bird(160+time*46+i*58,136+i*18+sin(time*2+i)*8,.85,'#5e4338')
// Warm cold-press storybook paper grain overlay
noise(5200,'#7a4e321e')
```

### K9 · 涂鸦

```json
{"parts":["brush","paper"],"events":["草稿蓝线与手账横纹铺开随性涂鸦本","双重颤动笔触逐笔勾出皇冠火箭与歪扭笑脸","荧光彩笔涂抹与潦草箭头随低帧率手绘抖动"]}
```

```js
// Warm cream sketchbook pad with faint ruled notebook lines & cyan draft margin
bg('#fcf4d4')
for(let y=66;y<520;y+=34)line(36,y,924,y,'#8ab4d833',1.2)
line(108,24,108,516,'#e86f6844',1.6)
// Subtle accidental coffee mug ring on upper right corner
ring(818,112,52,'#b8885633',5);ring(822,115,50,'#b888561e',2)
// Authentic 6fps hand-drawn line-boil jitter helper
const boil=Math.floor(time*6),inkD='#242228',blueDraft='#5496d866'
function rough(pts,col,w=3.4,seed=1){
 for(let pass=0;pass<2;pass++){
  c.beginPath()
  for(let i=0;i<pts.length;i++){
   const jx=(rand(seed*31+i*7+pass*13+boil*5)-.5)*(pass?5.5:2.5)
   const jy=(rand(seed*43+i*11+pass*19+boil*7)-.5)*(pass?5.5:2.5)
   i?c.lineTo(pts[i][0]+jx,pts[i][1]+jy):c.moveTo(pts[i][0]+jx,pts[i][1]+jy)
  }
  c.strokeStyle=pass?blueDraft:col;c.lineWidth=pass?1.5:w;c.lineCap='round';c.lineJoin='round';c.stroke()
 }
}
// Loose rainbow marker squiggle waves behind central doodle badge
const waveCols=['#ff6b5788','#ffcb4799','#4cc3a188','#5b8ff988']
for(let i=0;i<4;i++){
 const rev=phase(i*.35,i*.35+1.3),pts=[]
 for(let k=0;k<=14;k++){
  const f=k/14
  if(f<=rev)pts.push([128+f*704,118+i*104+sin(k*1.3+i)*18])
 }
 if(pts.length>1)rough(pts,waveCols[i],12,i+2)
}
// Left quirky wobbly doodle smiley character with construction guide circle
local(232,272,-.08+.04*sin(time*3),()=>{
 ring(0,0,74,blueDraft,1.4)
 const circ=[]
 for(let i=0;i<=20;i++){const a=i/20*pi*2;circ.push([cos(a)*70,sin(a)*68])}
 rough(circ,inkD,4.2,11)
 rough([[-26,-16],[-14,-20]],inkD,4,12);rough([[16,-22],[28,-14]],inkD,4,13)
 dot(-20,-10,5.5,inkD);dot(22,-12,5.5,inkD)
 rough([[-28,16],[-8,30],[14,28],[30,12]],inkD,4,14)
 // Scribbled crown perched askew on top
 rough([[-38,-68],[-44,-114],[-14,-88],[2,-122],[18,-88],[46,-110],[38,-68],[-38,-68]],'#ff9f1c',4,15)
})
// Right hand-drawn sketchy doodle rocket blasting scribbled stars
local(726,282,.18+.05*cos(time*3.2),()=>{
 rough([[0,-92],[34,-34],[32,48],[-32,48],[-34,-34],[0,-92]],inkD,4,21)
 rough([[-32,18],[-62,56],[-32,48]],'#ff6b57',3.8,22)
 rough([[32,18],[62,56],[32,48]],'#ff6b57',3.8,23)
 ring(0,-20,16,'#4d96ff',3.6)
 // Exhaust flame scribbles
 rough([[-16,54],[-24,96+sin(time*9)*10],[0,78],[14,104-sin(time*9)*10],[18,54]],'#ff6b57',3.8,24)
 // Hatching lines on rocket side
 for(let i=0;i<5;i++)line(10,-26+i*14,26,-34+i*14,inkD,1.8)
})
// Center tilted chunky hand-lettered doodle badge with marker highlight
const popD=phase(.45,1.25)
local(480,264,-.09,()=>{
 c.scale(popD,popD)
 box(-138,-56,276,108,'#ffde59',14)
 rough([[-144,-60],[144,-56],[140,56],[-142,52],[-144,-60]],inkD,4.4,31)
 text('涂鸦手记',3,20,56,'#ff6b57','PingFang SC',900)
 text('涂鸦手记',0,17,56,inkD,'PingFang SC',900)
})
// Energetic scribbled arrows, spirals & stars scattered around the page
for(const [ax,ay,rot] of [[372,148,.4],[594,142,-.35],[370,398,-.45],[598,392,.4]]){
 local(ax,ay,rot,()=>{
  rough([[-36,0],[28,0]],inkD,3.4,ax)
  rough([[12,-14],[30,0],[12,14]],inkD,3.4,ax+1)
 })
}
many(10,(i,a,b)=>{
 const sx=84+a*792,sy=64+b*412
 if(Math.abs(sx-480)>165||Math.abs(sy-264)>90){
  local(sx,sy,i+boil*.08,()=>{
   rough([[-12,0],[12,0]],i%2?'#ff6b57':'#3a86ff',2.4,i+50)
   rough([[0,-12],[0,12]],i%2?'#ff6b57':'#3a86ff',2.4,i+60)
  })
 }
})
noise(3800,'#3b32201c')
```

### K10 · 粉笔黑板

```json
{"parts":["brush","paper"],"events":["深绿粉笔黑板与擦痕底纹、木质槽架铺陈","勾股几何图形与彩色粉笔公式逐笔手绘成型","星球草图与细碎粉笔灰在黑板暖光中轻飘"]}
```

```js
// Authentic dusty classroom slate-green chalkboard with subtle eraser clouds
bg('#1b362e')
shade(480,250,420,'#2b524566')
// Soft chalk-eraser smudge clouds across slate
for(const [sx,sy,sr] of [[280,210,120],[640,290,145],[470,150,110]])shade(sx,sy,sr,'#dbe8de14')
// Faint classroom graph ruling
grid(54,'#d9ebd80d')
// Dusty multi-pass chalk polyline helper
function chalk(pts,col,w=3.2,prog=1){
 const maxSeg=(pts.length-1)*clamp(prog)
 if(maxSeg<=0)return
 for(let p=0;p<3;p++){
  c.beginPath()
  for(let i=0;i<pts.length;i++){
   if(i>maxSeg){
    const prev=pts[i-1],cur=pts[i],t0=maxSeg-(i-1)
    c.lineTo(prev[0]+(cur[0]-prev[0])*t0,prev[1]+(cur[1]-prev[1])*t0)
    break
   }
   const jx=(rand(i*17+p*29)-.5)*2.4,jy=(rand(i*23+p*31)-.5)*2.4
   i?c.lineTo(pts[i][0]+jx,pts[i][1]+jy):c.moveTo(pts[i][0]+jx,pts[i][1]+jy)
  }
  c.strokeStyle=col;c.globalAlpha=p===0?.85:.32;c.lineWidth=w*(p===0?1:.6);c.lineCap='round';c.lineJoin='round';c.stroke()
 }
 c.globalAlpha=1
}
// Left side: Classic chalkboard Pythagorean right-triangle proof diagram
const pTri=phase(.15,1.8),pSq=phase(1.1,2.6)
const ax=192,ay=356,bx=384,by=356,cx=384,cy=164
chalk([[ax,ay],[bx,by],[cx,cy],[ax,ay]],'#f7f9f2',4.2,pTri)
// Right-angle corner mark
if(pTri>.7)chalk([[bx-22,by],[bx-22,by-22],[bx,by-22]],'#ffd97d',2.6,1)
// Side squares & chalk hatch fill
chalk([[ax,ay],[ax,ay+72],[bx,by+72],[bx,by]],'#7fd4c2',2.4,pSq)
chalk([[bx,by],[bx+64,by],[cx+64,cy],[cx,cy]],'#ff9e8a',2.4,pSq)
if(pSq>.5){
 c.save();c.globalAlpha=.25*pSq
 for(let i=1;i<6;i++){
  line(ax+i*32,ay+4,ax+i*32-12,ay+68,'#7fd4c2',1.6)
  line(bx+4,cy+i*32,bx+60,cy+i*32-12,'#ff9e8a',1.6)
 }
 c.restore()
}
// Chalk labels a, b, c around triangle
c.save();c.globalAlpha=phase(.8,1.5)
text('a',288,388,26,'#7fd4c2','Georgia',700)
text('b',410,268,26,'#ff9e8a','Georgia',700)
text('c',268,244,28,'#ffd97d','Georgia',700)
c.restore()
// Right side: Chalk title, main formula & wavy highlight underline
const pEq=phase(1.4,2.8)
c.save();c.globalAlpha=pEq
text('黑板小课堂 · 几何原理',684,116,24,'#e9f2ea','PingFang SC',700)
text('a² + b² = c²',684,234,54,'#ffe285','Georgia',700)
c.restore()
// Wavy chalk underline & circling accent
const waveU=[];for(let i=0;i<=16;i++)waveU.push([542+i*18,260+sin(i*1.6)*5])
chalk(waveU,'#ff9e8a',3.2,phase(2.0,3.1))
// Hand-drawn chalk ringed Saturn planet & constellation sketch on lower right
const pAst=phase(2.2,3.5)
local(694,364,-.18,()=>{
 c.save();c.globalAlpha=pAst
 ring(0,0,34,'#9ce0ff',3.2)
 c.beginPath();c.ellipse(0,0,72,18,0,0,pi*2);c.strokeStyle='#ffd97d';c.lineWidth=2.8;c.stroke()
 c.restore()
})
// Curly chalk pointer arrow from triangle to formula
chalk([[422,208],[474,186],[524,206]],'#f7f9f2',2.8,phase(1.6,2.5))
chalk([[508,194],[524,206],[508,218]],'#f7f9f2',2.8,phase(2.2,2.8))
// Wooden chalkboard ledge at bottom with colored chalk sticks & felt eraser
box(0,498,960,42,'#7c5338');box(0,498,960,8,'#9c6c4a');line(0,498,960,498,'#42291a',2.5)
box(142,486,58,12,'#f7f9f2',3);box(212,488,46,10,'#ffd97d',3);box(268,487,52,11,'#ff9e8a',3)
box(720,474,88,24,'#4a3528',4);box(720,490,88,8,'#2c2b30',2)
// Chalk dust grain & drifting chalk motes
noise(5400,'#ffffff26')
many(24,(i,a,b)=>dot((a*960+time*10)%960,(b*470+sin(time+i)*12+470)%470,1.2+rand(i)*1.4,'#ffffff55'))
```

### K11 · 手账笔记

```json
{"parts":["brush","paper"],"events":["木桌双页活页手账本摊开，点阵纸纹与装订环清晰可见","荧光笔划重点、待办打勾与鹅黄便利贴依次落纸","拍立得小画与和纸胶带、手绘雏菊点缀生活感"]}
```

```js
// Warm oak desk background with soft wood grain streaks
bg('#cbb08c')
for(let i=0;i<22;i++)line(0,i*26+sin(i)*5,960,i*26+14,'#a3835a24',2)
const inkN='#2e2a28',coralTape='#ff8c7a99',mintTape='#7bd3b899'
// Open two-page cream bullet-journal spread with realistic drop shadow
c.save();c.shadowColor='#3d281448';c.shadowBlur=28;c.shadowOffsetY=12
box(112,56,736,432,'#fcf7ea',12)
c.restore()
// Center book spine crease shadow & metallic binder rings
const spine=c.createLinearGradient(452,0,508,0)
spine.addColorStop(0,'#8c745800');spine.addColorStop(.5,'#8c745838');spine.addColorStop(1,'#8c745800')
box(452,56,56,432,spine)
for(let i=0;i<6;i++){
 const ry=96+i*70
 dot(470,ry,5,'#a69888');dot(490,ry,5,'#a69888')
 path('M470 '+ry+'Q480 '+(ry-9)+' 490 '+ry,'#52565e',3.6)
}
// Crisp bullet-journal dot grid on both pages
for(let x=142;x<826;x+=24){
 if(Math.abs(x-480)<26)continue
 for(let y=88;y<468;y+=24)dot(x,y,1.15,'#b5a89488')
}
// Left page: Title with animated yellow highlighter swipe & checklist
const hi=phase(.15,1.1)
box(154,104,218*hi,22,'#ffe46b99',5)
text('周计划 · 方法三步',264,122,22,inkN,'PingFang SC',800)
const tasks=['拆解核心步骤','圈出关键结论','复盘沉淀模板']
for(let i=0;i<3;i++){
 const ty=176+i*56,chk=phase(.7+i*.6,1.35+i*.6)
 frameBox(158,ty-16,22,22,inkN,2.2)
 if(chk>.05){
  path('M162 '+(ty-5)+'L169 '+(ty+2)+'L183 '+(ty-14),'#2e9b74',3.4)
 }
 text(tasks[i],266,ty+2,19,inkN,'PingFang SC',600)
 box(196,ty+10,168*chk,3,'#2e9b7444',2)
}
// Tilted yellow sticky note pinned with translucent coral washi tape on lower left
const noteIn=phase(1.4,2.2)
local(286,396,-.045+.02*sin(time*1.8),()=>{
 c.scale(noteIn,noteIn)
 c.save();c.shadowColor='#4f382033';c.shadowBlur=12;c.shadowOffsetY=5
 box(-108,-54,216,108,'#fff099',4)
 c.restore()
 local(0,-54,.06,()=>box(-42,-12,84,22,coralTape,2))
 text('TIP: 先写框架',0,-8,17,'#6e4d26','PingFang SC',700)
 text('再填细节更高效',0,20,16,'#7a5a32','PingFang SC',600)
})
// Right page: Polaroid mini-sketch taped with mint washi tape + pressed daisy sticker
local(664,202,.04,()=>{
 c.save();c.shadowColor='#4f38202c';c.shadowBlur=14;c.shadowOffsetY=6
 box(-114,-96,228,192,'#ffffff',4)
 c.restore()
 box(-96,-78,192,126,'#d8eef7',2)
 c.save();c.beginPath();c.rect(-96,-78,192,126);c.clip()
 path('M-96 48Q-34 0 22 24T98 12V54H-96Z','#82b888')
 path('M-96 52Q-12 20 98 34V56H-96Z','#6aa373')
 dot(48,-44,18,'#ffd36e')
 c.restore()
 local(-78,-92,-.38,()=>box(-36,-10,72,20,mintTape,2))
 local(82,88,-.34,()=>box(-34,-10,68,20,coralTape,2))
 text('晴朗的周末灵感',0,78,15,'#5e554d','PingFang SC',600)
})
// Hand-drawn coral red loop circling key insight on lower right + pressed flower
const loopP=phase(2.0,3.1)
text('核心要点：坚持输出',654,386,20,inkN,'PingFang SC',700)
c.save();c.strokeStyle='#e85447';c.lineWidth=2.6;c.globalAlpha=loopP
c.beginPath();c.ellipse(654,378,108,28,-.04,0,pi*2*loopP);c.stroke();c.restore()
flower(776,422,34,7,'#ff9eb5','#ffd666',time*.22)
// Sleek brass-tipped gel pen resting diagonally on right desk margin
local(884,306,.16,()=>{
 c.save();c.shadowColor='#3d281440';c.shadowBlur=10;c.shadowOffsetX=4
 box(-8,-132,16,246,'#2f3e4f',8)
 c.restore()
 path('M-8 114L0 144L8 114Z','#d9b677');box(-8,-112,16,28,'#d9b677',2)
})
noise(2800,'#6e523214')
```

### K12 · 报纸四格

```json
{"parts":["brush","paper"],"events":["复古泛黄报头与双线边栏展开四格连环画","四格幽默小故事按节拍依次亮起演绎反转","黑白钢笔网点阴影与气泡对白还原报纸漫画"]}
```

```js
// Aged vintage newsprint paper with authentic subtle grain
bg('#ebe4d3')
const inkP='#19191b',grayTone='#19191b22'
// Classic newspaper comic strip masthead header
line(46,24,914,24,inkP,3.5);line(46,30,914,30,inkP,1.2)
text('每日四格 · THE DAILY STRIP',480,58,24,inkP,'Songti SC',900)
text('VOL. 42 · SUNDAY EDITION',146,54,11,'#4d483f','Menlo',700)
text('NO. 108',858,54,11,'#4d483f','Menlo',700)
line(46,68,914,68,inkP,2.2)
// Helper: charming little bowler-hatted comic guy in crisp black ink
function hatGuy(x,y,mood,umb){
 local(x,y,0,()=>{
  // Little black trousers & walking shoes
  line(-8,0,-12,34,inkP,4.5);line(8,0,12,34,inkP,4.5)
  box(-20,30,16,7,inkP,3);box(6,30,16,7,inkP,3)
  // Inked trench torso with white buttons
  path('M-20 4L-14 -42H14L20 4Z',inkP)
  dot(0,-26,2.2,'#ebe4d3');dot(0,-14,2.2,'#ebe4d3')
  // Round comic head + bowler hat
  dot(0,-62,19,'#f7f2e4');ring(0,-62,19,inkP,2.8)
  box(-24,-80,48,6,inkP,3);path('M-16 -78Q-16 -102 0 -102Q16 -102 16 -78Z',inkP)
  // Expressive eyes & mouth per panel beat
  dot(-5,-64,2.4,inkP);dot(7,-64,2.4,inkP)
  if(mood===0)path('M-5 -54Q2 -48 9 -54',inkP,2.2)
  else if(mood===1)ring(2,-53,4,inkP,2)
  else if(mood===2)path('M-6 -50Q2 -57 10 -50',inkP,2.2)
  else path('M-7 -55Q2 -46 11 -55',inkP,2.4)
  // Optional open comic umbrella
  if(umb){
   line(18,-26,18,-108,inkP,2.6)
   path('M-26 -102Q18 -144 62 -102Q40 -110 18 -102Q-4 -110 -26 -102Z',inkP)
  }
 })
}
// 2x2 Classic 4-panel gag strip revealing sequentially (all crisp & alive by t=3.2s)
const labels=['1. 好天气!','2. 怎么只淋我?','3. 撑伞也没用!','4. 一起躲雨吧']
for(let i=0;i<4;i++){
 const col=i%2,row=Math.floor(i/2)
 const px=48+col*442,py=84+row*222,pw=422,ph=206
 const rev=phase(i*.75,i*.75+.65)
 c.save();c.globalAlpha=rev
 box(px,py,pw,ph,'#f6f1e4',2)
 // Newsprint halftone dot sky strip inside each panel
 for(let hx=px+14;hx<px+pw-10;hx+=14)for(let hy=py+14;hy<py+116;hy+=14)dot(hx,hy,1.4,grayTone)
 // Panel ground horizon line
 line(px,py+174,px+pw,py+174,inkP,2)
 // Panel-specific 4-beat gag storytelling
 if(i===0){
  // Panel 1: Bright comic sun & happy stroll
  dot(px+342,py+54,22,'#ebe4d3');ring(px+342,py+54,22,inkP,2.5)
  burst(px+342,py+54,10,27,10,inkP,2,time*.25)
  hatGuy(px+142+sin(time*2)*8,py+140,0,false)
 }else if(i===1){
  // Panel 2: Single stubborn tiny raincloud directly over his head
  const cy=py+42+sin(time*4)*3
  dot(px+166,cy,18,inkP);dot(px+192,cy-6,22,inkP);dot(px+218,cy,18,inkP)
  for(let r=0;r<6;r++)line(px+164+r*11,cy+22,px+160+r*11,cy+44+(time*40+r*9)%22,inkP,1.8)
  hatGuy(px+192,py+140,1,false)
 }else if(i===2){
  // Panel 3: He opens umbrella, tiny cloud drops lower & rains sideways!
  hatGuy(px+168,py+140,2,true)
  const cy=py+102+sin(time*5)*4
  dot(px+282,cy,16,inkP);dot(px+304,cy-4,19,inkP);dot(px+324,cy,15,inkP)
  for(let r=0;r<5;r++)line(px+268,cy+r*6-8,px+226,cy+r*6+2,inkP,1.8)
 }else{
  // Panel 4: Shares umbrella with a tiny cheerful duck!
  hatGuy(px+172,py+140,3,true)
  local(px+236,py+168,0,()=>{
   c.fillStyle='#f6f1e4';c.beginPath();c.ellipse(0,-8,14,10,0,0,pi*2);c.fill();c.strokeStyle=inkP;c.lineWidth=2.4;c.stroke()
   dot(10,-20,9,'#f6f1e4');ring(10,-20,9,inkP,2.4);path('M18 -20L27 -17L18 -14Z',inkP);dot(12,-22,1.8,inkP)
  })
 }
 // Crisp comic speech caption box at top-left of panel
 box(px+10,py+10,148,28,'#ffffff',2);frameBox(px+10,py+10,148,28,inkP,2)
 text(labels[i],px+84,py+29,14,inkP,'PingFang SC',800)
 frameBox(px,py,pw,ph,inkP,3.5)
 c.restore()
}
noise(4200,'#2c261c18')
```

### K13 · 美漫网点

```json
{"parts":["brush","paper"],"events":["高对比明黄背景与红蓝本戴网点、放射速度线炸开","粗墨硬影美漫主角前倾登场，镜头张力拉满","锯齿爆炸框与美漫拟声词弹出定格高光瞬间"]}
```

```js
// Vivid Silver-Age American comic splash panel in canary yellow
bg('#ffd52e')
const inkC='#10121a',redC='#e6243d',cyanC='#00b4e6',creamC='#fff8e3'
// Bold crimson Ben-Day halftone dot screen sweeping across right & corners
for(let x=14;x<960;x+=20){
 for(let y=14;y<540;y+=20){
  const dist=Math.hypot(x-420,y-286)
  const r=clamp((dist-130)/360)*6.2
  if(r>.8)dot(x,y,r,x>500?'#e6243d88':'#00b4e655')
 }
}
// Dramatic radial black ink comic speedlines converging toward hero
local(418,274,time*.09,()=>{
 for(let i=0;i<56;i++){
  const a=i*pi*2/56,r0=124+rand(i*5)*68
  local(0,0,a,()=>path('M'+r0+' -3.5L560 0L'+r0+' 3.5Z',inkC))
 }
})
// Crisp white spotlight ring behind comic protagonist
dot(418,288,168,creamC);ring(418,288,168,inkC,7)
// Bold-inked Silver-Age comic character portrait with hard noir shadow planes
local(418,320,.03*sin(time*3),()=>{
 // Broad cyan blazer shoulders with heavy black ink shadow fills
 path('M-164 218L-132 58Q0 34 132 58L164 218Z',cyanC)
 path('M14 48L132 58L164 218H44Z',inkC)
 path('M-164 218L-132 58Q0 34 132 58L164 218',inkC,7)
 // Crisp white shirt V & bright crimson comic tie
 path('M-46 52L0 142L46 52Z','#ffffff');path('M-46 52L0 142L46 52Z',inkC,5)
 path('M-14 70H14L22 178L0 206L-22 178Z',redC);path('M-14 70H14L22 178L0 206L-22 178Z',inkC,4.5)
 // Jawline & dramatic split-shadow comic face
 box(-28,12,56,54,'#ffd1a8',8);box(0,12,28,54,inkC,4)
 path('M-76 -116H76L68 8L0 48L-68 8Z','#ffd1a8')
 // Hard classic comic-book ink shadow down right cheek & brow
 path('M10 -116H76L68 8L0 48L18 -24Z','#10121a28')
 path('M-76 -116H76L68 8L0 48L-68 8Z',inkC,6.5)
 // Swept pompadour comic hair with cyan specular highlight streaks
 path('M-84 -92Q-92 -184 8 -188Q98 -188 86 -88Q42 -128 -26 -118Q-62 -114 -84 -92Z',inkC)
 path('M-46 -156Q6 -172 48 -144',cyanC,6);path('M-32 -136Q8 -148 38 -132',cyanC,4)
 // Sharp expressive brows & glinty retro comic sunglasses
 path('M-58 -68L-12 -58M12 -58L58 -68',inkC,6)
 box(-62,-54,54,30,inkC,6);box(8,-54,54,30,inkC,6);line(-8,-42,8,-42,inkC,6)
 path('M-52 -48L-36 -48L-46 -30L-56 -30Z','#ffffff');path('M18 -48L34 -48L24 -30L14 -30Z','#ffffff')
 // Confident gleaming comic grin
 path('M-30 6Q0 30 34 2Z','#ffffff');path('M-30 6Q0 30 34 2Z',inkC,4.5)
})
// Jagged comic starburst & bold impact callout on upper right
const burstPop=phase(.45,1.25)
local(734,158,-.12+.03*sin(time*4),()=>{
 c.scale(burstPop,burstPop)
 c.beginPath()
 for(let i=0;i<22;i++){
  const a=i*pi/11,r=i%2?134:86
  i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)
 }
 c.closePath();c.fillStyle=redC;c.fill();c.strokeStyle=inkC;c.lineWidth=6.5;c.stroke()
 text('POW!',6,26,64,inkC,'Impact',900)
 text('POW!',0,20,64,'#ffe44d','Impact',900)
 c.strokeStyle=inkC;c.lineWidth=3.5;c.font='900 64px "Impact"';c.strokeText('POW!',0,20)
})
// Bold rectangular comic narrator caption banner at top-left
box(34,26,248,46,inkC,3);box(26,18,248,46,creamC,3);frameBox(26,18,248,46,inkC,4)
text('高能名场面 · 秘籍公开',150,48,18,inkC,'PingFang SC',900)
frameBox(14,14,932,512,inkC,8)
```

### K14 · 波普

```json
{"parts":["brush","paper"],"events":["红黄蓝粉四格丝网波普矩阵撞色铺开","波普墨镜女郎在四象限中交错律动与网点叠印","中央漫画爆裂气泡炸出高饱和波普视觉锚点"]}
```

```js
// Warhol-meets-Lichtenstein 2x2 high-impact Pop Art silkscreen grid
const inkPop='#11121a'
const quads=[
 {bg:'#ffdf2b',hair:'#11121a',skin:'#fff4d2',glass:'#ff2e63',dot:'#ff2e6355',lip:'#ff2e63'},
 {bg:'#00b4ff',hair:'#ff2e63',skin:'#fff7e0',glass:'#ffdf2b',dot:'#11121a38',lip:'#ffdf2b'},
 {bg:'#ff2e63',hair:'#ffdf2b',skin:'#e6fbff',glass:'#00b4ff',dot:'#ffdf2b55',lip:'#11121a'},
 {bg:'#ff7cc8',hair:'#0055ff',skin:'#fff2d6',glass:'#11121a',dot:'#0055ff44',lip:'#ff2e63'}
]
for(let i=0;i<4;i++){
 const q=quads[i],qx=(i%2)*480,qy=Math.floor(i/2)*270
 c.save();c.beginPath();c.rect(qx,qy,480,270);c.clip()
 box(qx,qy,480,270,q.bg)
 // Pop Art Ben-Day dot screen inside quadrant
 for(let dx=qx+12;dx<qx+480;dx+=20){
  for(let dy=qy+12;dy<qy+270;dy+=20){
   dot(dx,dy,2.8+1.2*sin(dx*.04+time*2+i),q.dot)
  }
 }
 // Stylized Pop-Art retro cat-eye sunglasses portrait per silkscreen plate
 const pulse=1+.035*sin(time*4+i*1.5)
 local(qx+240,qy+152,sin(time*2+i)*.035,()=>{
  c.scale(pulse,pulse)
  // Graphic pop shoulder silhouette
  path('M-112 128Q-94 56 0 56Q94 56 112 128Z',q.glass)
  path('M-112 128Q-94 56 0 56Q94 56 112 128',inkPop,5.5)
  // Bold sculpted bob hair silhouette
  path('M-94 44Q-114 -92 0 -106Q114 -92 94 44Q62 24 54 -28H-54Q-62 24 -94 44Z',q.hair)
  path('M-94 44Q-114 -92 0 -106Q114 -92 94 44',inkPop,5.5)
  // Clean graphic pop face & bold neck
  box(-20,24,40,42,q.skin,6);path('M-56 -56Q-58 34 0 46Q58 34 56 -56Q48 -94 0 -94Q-48 -94 -56 -56Z',q.skin)
  path('M-56 -56Q-58 34 0 46Q58 34 56 -56',inkPop,5)
  // Front asymmetric pop fringe
  path('M-64 -58Q-44 -106 16 -102Q66 -98 62 -52Q22 -74 -14 -58Q-38 -74 -64 -58Z',q.hair)
  path('M-64 -58Q-44 -106 16 -102Q66 -98 62 -52',inkPop,5)
  // Iconic oversized cat-eye Pop Art sunglasses with graphic white shine
  path('M-68 -36L-8 -30L-14 -4Q-44 6 -60 -12Z',q.glass);path('M-68 -36L-8 -30L-14 -4Q-44 6 -60 -12Z',inkPop,5)
  path('M68 -36L8 -30L14 -4Q44 6 60 -12Z',q.glass);path('M68 -36L8 -30L14 -4Q44 6 60 -12Z',inkPop,5)
  line(-8,-26,8,-26,inkPop,5)
  line(-50,-28,-38,-14,'#ffffff',3.5);line(24,-26,36,-12,'#ffffff',3.5)
  // Bold pop-art glossy lips
  path('M-22 14Q-8 6 0 13Q8 6 22 14Q0 32 -22 14Z',q.lip)
  path('M-22 14Q-8 6 0 13Q8 6 22 14Q0 32 -22 14Z',inkPop,3.6)
  line(-10,16,8,16,'#ffffff',2.4)
 })
 c.restore()
}
// Bold black silkscreen panel dividers & outer frame
line(480,0,480,540,inkPop,9);line(0,270,960,270,inkPop,9)
frameBox(5,5,950,530,inkPop,10)
// Central Pop Art comic speech bubble overlapping the 4-grid intersection
const popB=phase(.5,1.3)
local(480,270,-.08+.04*sin(time*4.5),()=>{
 c.scale(popB,popB)
 path('M-118 -46H118Q136 -46 136 -28V22Q136 40 118 40H26L4 70L-12 40H-118Q-136 40 -136 22V-28Q-136 -46 -118 -46Z',inkPop)
 local(-8,-8,0,()=>{
  path('M-118 -46H118Q136 -46 136 -28V22Q136 40 118 40H26L4 70L-12 40H-118Q-136 40 -136 22V-28Q-136 -46 -118 -46Z','#ffffff')
  path('M-118 -46H118Q136 -46 136 -28V22Q136 40 118 40H26L4 70L-12 40H-118Q-136 40 -136 22V-28Q-136 -46 -118 -46Z',inkPop,5.5)
  text('POP ART!',0,14,42,'#ff2e63','Impact',900)
  c.strokeStyle=inkPop;c.lineWidth=2.5;c.font='900 42px "Impact"';c.strokeText('POP ART!',0,14)
 })
})
```

### K15 · 橡皮管 1930

```json
{"parts":["brush","paper"],"events":["泛黄赛璐珞银幕暗角与老剧场黑白地砖显现","饼形大眼橡皮管主角戴草帽随摇摆爵士屈膝欢舞","复古留声机喇叭吐出跳动音符，胶片划痕轻闪"]}
```

```js
// Antique 1930s sepia-cream celluloid animation frame with subtle flicker
const flk=.97+.03*sin(time*38)
bg('#efe0bb')
const ink30='#1c1916',cream30='#faf2dc'
// Vintage arched cartoon stage backdrop & perspective checkerboard floor
box(0,390,960,150,'#dfd0a8');line(0,390,960,390,ink30,3.5)
for(let i=-4;i<14;i++){
 const x0=i*88,x1=480+(x0-480)*1.95
 line(x0,390,x1,540,'#1c191644',2)
}
for(const y of [426,470,520])line(0,y,960,y,'#1c191633',1.8)
// Classic 1930s sun-burst vintage spotlight halo behind dancer
shade(432,276,260,'#fff9e899')
// Vintage brass-horn gramophone on right emitting bouncing musical notes
const hornBeat=1+.06*sin(time*7.5)
local(756,392,0,()=>{
 box(-58,-54,116,54,ink30,6);box(-48,-46,96,38,'#c8a66b',3)
 box(-66,-60,132,12,ink30,4);dot(0,-27,10,ink30)
 local(-8,-60,0,()=>{
  c.scale(hornBeat,hornBeat)
  path('M-10 0Q-14 -64 -76 -112L-112 -46Q-42 -36 -10 0Z',ink30)
  c.fillStyle='#d4b170';c.beginPath();c.ellipse(-94,-79,22,42,.52,0,pi*2);c.fill()
  c.strokeStyle=ink30;c.lineWidth=4;c.stroke()
  dot(-90,-79,10,ink30)
 })
})
// Bouncing vintage black eighth-notes floating out of the gramophone horn
for(let i=0;i<4;i++){
 const nf=(time*.55+i*.25)%1
 const nx=654-nf*190,ny=296-nf*165+sin(nf*12+i)*18
 local(nx,ny,sin(time*6+i)*.18,()=>{
  c.globalAlpha=sin(nf*pi)
  c.fillStyle=ink30;c.beginPath();c.ellipse(0,0,10,7,-.35,0,pi*2);c.fill()
  line(8,-2,8,-34,ink30,3.4);path('M8 -34Q24 -28 22 -14',ink30,3.4)
  c.globalAlpha=1
 })
}
// Authentic 1930s Rubber-Hose Pie-Eyed Cartoon Dancer!
const beat=sin(time*7.5),bounceY=Math.abs(beat)*-18,lean=sin(time*3.75)*.11
c.fillStyle='#1c191633';c.beginPath();c.ellipse(416,422,82-bounceY*.4,15,0,0,pi*2);c.fill()
local(416,282+bounceY,lean,()=>{
 // Bendy S-curve rubber-hose legs & oversized rounded cartoon shoes
 for(const m of [-1,1]){
  const kneeX=m*58+beat*18,footX=m*48,footY=128-Math.max(0,m*beat)*22
  path('M'+(m*16)+' 44Q'+kneeX+' 88 '+footX+' '+footY,ink30,20)
  c.fillStyle=ink30;c.beginPath();c.ellipse(footX+m*18,footY+6,32,16,0,0,pi*2);c.fill()
  c.fillStyle=cream30;c.beginPath();c.ellipse(footX+m*22,footY+2,11,5,0,0,pi*2);c.fill()
 }
 // Smooth curving rubber-hose noodle arms ending in puffy 3-knuckle white cartoon gloves
 for(const m of [-1,1]){
  const hx=m*148,hy=16+sin(time*7.5+m*1.6)*48
  path('M'+(m*24)+' -8Q'+(m*94)+' '+(58*sin(time*3.75+m))+' '+hx+' '+hy,ink30,17)
  // Puffy white vintage cartoon glove with 3 classic knuckle lines
  dot(hx,hy,24,cream30);ring(hx,hy,24,ink30,4)
  for(let k=-1;k<=1;k++)line(hx+k*7,hy-10,hx+k*6,hy+2,ink30,2.2)
 }
 // Plump black pear-shaped 1930s torso with 2 big white suspender buttons
 c.fillStyle=ink30;c.beginPath();c.ellipse(0,22,42,52,0,0,pi*2);c.fill()
 dot(-13,34,7.5,cream30);dot(13,34,7.5,cream30)
 // Classic round black cartoon head + white face mask + iconic PIE-CUT EYES
 dot(0,-66,64,ink30)
 dot(-24,-126,22,ink30);dot(24,-126,22,ink30)
 c.fillStyle=cream30;c.beginPath();c.ellipse(0,-58,48,46,0,0,pi*2);c.fill()
 // Twin vertical oval pie-cut eyes (with classic Pac-Man wedge slice!)
 for(const m of [-1,1]){
  c.fillStyle=ink30;c.beginPath();c.ellipse(m*18,-74,11,22,0,0,pi*2);c.fill()
  path('M'+(m*18)+' -74L'+(m*18+16)+' -84V-64Z',cream30)
 }
 // Button snout & wide joyful 1930s grin
 c.fillStyle=ink30;c.beginPath();c.ellipse(0,-52,12,7,0,0,pi*2);c.fill()
 path('M-30 -40Q0 -16 30 -40Q0 -26 -30 -40Z',ink30)
 path('M-34 -42Q0 -14 34 -42',ink30,3.2)
 // Jaunty vintage straw boater hat bouncing atop head
 local(0,-124,-.12+beat*.06,()=>{
  box(-46,0,92,10,'#e6c878',5);c.strokeStyle=ink30;c.lineWidth=3.5;c.strokeRect(-46,0,92,10)
  box(-30,-26,60,26,'#e6c878',4);c.strokeRect(-30,-26,60,26);box(-30,-10,60,10,ink30)
 })
})
// Authentic 1930s film vignette, subtle vertical celluloid scratches & film grain
const vig=c.createRadialGradient(480,270,210,480,270,560)
vig.addColorStop(0,'#1c191600');vig.addColorStop(1,'rgba(28,22,16,'+(0.52*flk)+')')
bg(vig)
for(let i=0;i<3;i++){
 const sx=(rand(Math.floor(time*12)+i*19)*960)
 line(sx,0,sx+2,540,'#1c19161a',1)
}
noise(3600,'#2b22141a')
```

### K16 · 中世纪现代

```json
{"parts":["brush","paper"],"events":["牛油果绿与暖奶油色块拼出五十年代原子时代客厅","锥脚赤陶沙发、几何龟背竹与原子星爆钟悉数亮相","极简几何小猫与回旋镖地毯在克制配色中律动"]}
```

```js
// 1950s Mid-Century Modern bold limited-palette editorial poster
bg('#f4e8ce')
const ink50='#1d2226',terra='#c95135',avocado='#4f7c72',mustard='#e5a836',tealD='#2d4d4a'
// Asymmetric architectural color-block wall & avocado-teal floor plane
box(0,0,340,348,'#ecdcb8');box(0,348,960,192,avocado)
// Organic 1950s kidney-shaped mustard boomerang area rug on floor
local(478,448,0,()=>{
 path('M-266 -12Q-210 -66 12 -52Q248 -38 272 16Q230 74 -48 64Q-252 54 -266 -12Z',mustard)
 path('M-182 -6Q-112 -34 26 -24Q164 -16 178 14Q122 42 -42 36Q-166 28 -182 -6Z','#f4e8ce88')
})
// Wall-mounted Sputnik Atomic Starburst Clock ticking smoothly on upper right
local(748,144,0,()=>{
 for(let i=0;i<12;i++){
  const a=i*pi/6
  line(cos(a)*28,sin(a)*28,cos(a)*82,sin(a)*82,ink50,2.4)
  dot(cos(a)*84,sin(a)*84,i%2?7:4.5,i%2?mustard:terra)
 }
 dot(0,0,30,ink50);dot(0,0,22,'#f4e8ce')
 line(0,0,cos(-pi/2+time*.35)*16,sin(-pi/2+time*.35)*16,ink50,3)
 line(0,0,cos(-pi/2+time*1.8)*19,sin(-pi/2+time*1.8)*19,terra,2)
 dot(0,0,4,ink50)
})
// Bold 1950s Saul-Bass-style geometric wall art print on left
local(172,158,0,()=>{
 box(-72,-86,144,172,'#fcf5e6',3);frameBox(-72,-86,144,172,ink50,4)
 dot(-16,-24,38,terra);path('M-52 66L12 -18L56 66Z',tealD);dot(34,-48,14,mustard)
})
// Iconic 1950s Mid-Century Terracotta Credenza / Lounge Chair on splayed stiletto legs
local(438,312,0,()=>{
 // Splayed tapered black stiletto legs
 line(-142,42,-162,124,ink50,7);line(142,42,162,124,ink50,7)
 line(-102,42,-110,112,ink50,5);line(102,42,110,112,ink50,5)
 // Sculptural slanted backrest & sleek tufted seat cushions
 path('M-164 -58Q0 -74 164 -58L154 22H-154Z',terra)
 path('M-172 16Q0 4 172 16L164 52H-164Z','#a83f28')
 // Crisp tufted buttons & geometric mustard throw pillow
 for(let i=-2;i<=2;i++)dot(i*56,-18,4.5,ink50)
 local(-94,-16,-.18,()=>{
  box(-34,-34,68,68,mustard,10);dot(0,0,9,ink50)
 })
})
// Stylized mid-century brass tripod planter & architectural cutout botanical leaves
local(756,374,0,()=>{
 line(-26,18,-44,78,ink50,5);line(26,18,44,78,ink50,5);line(0,18,0,76,ink50,4)
 path('M-44 -28H44L32 24H-32Z','#f4e8ce');path('M-44 -28H44L32 24H-32Z',ink50,3)
 box(-40,-28,80,14,mustard,2)
 const sw=sin(time*2)*.04
 for(const [lx,ly,rot,col] of [[-12,-88,-.38+sw,tealD],[16,-106,.24-sw,avocado],[-2,-132,sw,'#2d4d4a']]){
  local(0,-24,rot,()=>{
   line(0,0,lx,ly,ink50,3)
   c.fillStyle=col;c.beginPath();c.ellipse(lx,ly,26,44,rot*.5,0,pi*2);c.fill()
   line(lx,ly+28,lx,ly-28,'#f4e8ce88',2)
  })
 }
})
// Charley-Harper-style geometric mid-century cat relaxing on the boomerang rug
local(496,446,0,()=>{
 path('M-46 12Q-42 -36 10 -34Q48 -32 54 12Z',ink50)
 dot(-34,-28,20,ink50)
 path('M-48 -42L-42 -66L-28 -46Z',ink50);path('M-34 -46L-20 -66L-16 -42Z',ink50)
 dot(-40,-30,3.5,mustard);dot(-26,-30,3.5,mustard)
 // Swishing curved geometric tail
 path('M48 4Q86 '+(-16+sin(time*3.2)*18)+' 98 '+(-42+sin(time*3.2)*22),ink50,7)
})
// Floating 1950s atomic four-point diamonds
for(const [dx,dy,s] of [[582,118,14],[326,112,11],[632,204,9]]){
 local(dx,dy,0,()=>{
  const sc=1+.15*sin(time*4+dx)
  c.scale(sc,sc)
  path('M0 '+(-s)+'Q2 -2 '+s+' 0Q2 2 0 '+s+'Q-2 2 '+(-s)+' 0Q-2 -2 0 '+(-s)+'Z',terra)
 })
}
```

### K17 · 几何

```json
{"parts":["brush","paper"],"events":["包豪斯结构网格与黑白双极底盘精确确立","红黄蓝纯几何圆方三角沿轨道精准拼合旋转","半圆滑块与平行线构成秩序感动态结构系统"]}
```

```js
// Bauhaus & Constructivist pure geometric architecture canvas
bg('#f4eee0')
const inkG='#141824',redG='#e03c2c',blueG='#1d5bbf',yelG='#f2b705',creamG='#f4eee0'
// Bold asymmetric dark architectural anchor block on left third
box(0,0,296,540,inkG)
// Crisp Bauhaus drafting grid & registration crosshairs
grid(60,'#14182410')
line(296,0,296,540,redG,3)
line(0,384,960,384,'#14182433',1.5)
// Left column: Bauhaus stacked pure-shape structural totem
const sl=sin(time*1.8)
box(74,78,148,148,blueG)
dot(148,152,52,yelG)
path('M74 358L148 232L222 358Z',redG)
// Sliding geometric toggle bars on lower left
for(let i=0;i<3;i++){
 const bx=74+((sin(time*2+i*1.1)+1)*.5)*92
 box(74,412+i*28,148,12,'#2a3246',6)
 box(bx,412+i*28,56,12,[yelG,redG,blueG][i],6)
}
// Main right-center kinetic Bauhaus geometric sculpture (strictly circles, squares, triangles & arcs)
const gx=612,gy=268,asm=phase(0,1.6)
// Precision orbital guide rings & cardinal ticks
ring(gx,gy,196,'#14182438',1.6);ring(gx,gy,132,'#14182428',1.2)
for(let i=0;i<8;i++){
 const a=i*pi/4
 line(gx+cos(a)*188,gy+sin(a)*188,gx+cos(a)*204,gy+sin(a)*204,inkG,2)
}
// Rotating inner Bauhaus composition
local(gx,gy,time*.28,()=>{
 // Split red & cobalt semicircle discs counter-balancing
 c.fillStyle=blueG;c.beginPath();c.arc(0,0,126*asm,0,pi);c.closePath();c.fill()
 c.fillStyle=inkG;c.beginPath();c.arc(0,0,126*asm,pi,pi*2);c.closePath();c.fill()
 // Precision tilted cream square cut out in center
 local(0,0,-time*.56,()=>{
  box(-62*asm,-62*asm,124*asm,124*asm,creamG)
  c.strokeStyle=inkG;c.lineWidth=4;c.strokeRect(-62*asm,-62*asm,124*asm,124*asm)
 })
})
// Bold red equilateral triangle rising cleanly into structural equilibrium
local(gx,gy+10-(1-asm)*45,0,()=>{
 path('M-112 96L0 -116L112 96Z',redG)
 path('M-112 96L0 -116L112 96Z',inkG,3.5)
 // Inner crisp white circle punched in triangle center
 dot(0,22,42,creamG);ring(0,22,42,inkG,3.5)
 // Inner oscillating cobalt core square
 local(0,22,time*.7,()=>box(-16,-16,32,32,blueG))
})
// Orbiting Bauhaus primary satellite circle & triangle around outer track
const orbA=time*.85-.6
dot(gx+cos(orbA)*196,gy+sin(orbA)*196,26,yelG)
ring(gx+cos(orbA)*196,gy+sin(orbA)*196,26,inkG,3)
const orbB=orbA+pi
local(gx+cos(orbB)*196,gy+sin(orbB)*196,orbB,()=>{
 path('M-22 18L0 -22L22 18Z',inkG)
})
// Crisp Bauhaus typographic header & structural coordinate stamp
text('BAUHAUS · FORM & SYSTEM',612,52,18,inkG,'Helvetica Neue',800)
box(336,464,196,10,inkG);box(336,482,126,10,redG);box(470,482,62,10,yelG)
text('01 / CIRCLE · SQUARE · TRIANGLE',728,488,12,'#141824aa','Menlo',700)
```

### K18 · 水彩

```json
{"parts":["brush","paper"],"events":["湿画法水彩晕染在冷压棉纸上柔和扩散","青蓝远山与柔粉花影层叠出透明水痕边缘","细笔花茎与飘散彩墨水滴营造温润情绪氛围"]}
```

```js
// Cold-press off-white cotton watercolor paper canvas
bg('#fbf6ec')
// Wet-on-wet translucent watercolor wash helper (soft pigment pool + capillary dark edge ring)
function wash(x,y,r,hex,edgeHex,seed){
 c.save()
 for(let k=0;k<5;k++){
  const ox=(rand(seed+k*7)-.5)*r*.38,oy=(rand(seed+k*13+3)-.5)*r*.32
  const rk=r*(.76+rand(seed+k*19)*.34)
  const g=c.createRadialGradient(x+ox,y+oy,rk*.1,x+ox,y+oy,rk)
  g.addColorStop(0,hex+'28');g.addColorStop(.78,hex+'22');g.addColorStop(.94,edgeHex+'36');g.addColorStop(1,hex+'00')
  dot(x+ox,y+oy,rk,g)
 }
 c.restore()
}
// Soft blooming sky & horizon wet-on-wet pastel pigment washes
const bloom=phase(0,1.9)
wash(240,152,185*bloom,'#7db4d8','#4a85b0',11)
wash(510,126,210*bloom,'#f3a4a8','#cf6b73',22)
wash(760,164,175*bloom,'#f5cf84','#d49e46',33)
// Misty translucent indigo-lavender watercolor mountain silhouettes
for(let j=0;j<3;j++){
 const my=326+j*44,cols=['#95b3cc44','#7b9ab852','#6b8f8248'][j]
 c.beginPath();c.moveTo(-20,560)
 for(let x=-20;x<=980;x+=12){
  c.lineTo(x,my+sin(x*.009+j*1.7+time*.08)*34+cos(x*.023+j)*12)
 }
 c.lineTo(980,560);c.closePath();c.fillStyle=cols;c.fill()
}
// Delicate botanical watercolor flower trio swaying gently in foreground
const stems=[
 {x:302,y:284,r:76,c1:'#f2889b',c2:'#c74c68',s:41},
 {x:486,y:236,r:94,c1:'#f7b377',c2:'#cf773c',s:52},
 {x:664,y:296,r:72,c1:'#7fb3d5',c2:'#4578a3',s:63}
]
for(let i=0;i<stems.length;i++){
 const fl=stems[i],sw=sin(time*1.3+i*1.4)*10,flB=phase(.4+i*.35,1.8+i*.35)
 // Delicate translucent watercolor stem & leaves
 path('M'+(fl.x-12)+' 546Q'+(fl.x-4+sw*.5)+' 418 '+(fl.x+sw)+' '+(fl.y+24),'#6a8f7499',3.4)
 wash(fl.x-34+sw*.4,424,38*flB,'#8bbf9f','#4e8565',fl.s+9)
 wash(fl.x+32+sw*.6,386,34*flB,'#9dc796','#588a55',fl.s+17)
 // Multi-petal wet-on-wet translucent floral bloom
 for(let p=0;p<5;p++){
  const a=p*pi*2/5+time*.06+i,px=fl.x+sw+cos(a)*fl.r*.36*flB,py=fl.y+sin(a)*fl.r*.34*flB
  wash(px,py,fl.r*.56*flB,fl.c1,fl.c2,fl.s+p*11)
 }
 // Soft golden stamen dots in flower center
 for(let d=0;d<7;d++){
  const da=d*pi*2/7
  dot(fl.x+sw+cos(da)*12*flB,fl.y+sin(da)*12*flB,3.2,'#d99b38aa')
 }
}
// Stray artistic watercolor splatter droplets floating softly across the sheet
many(32,(i,a,b)=>{
 const sx=70+a*820,sy=64+b*412+sin(time*1.1+i)*5
 dot(sx,sy,1.5+rand(i*7)*4.8,['#f2889b44','#7db4d848','#f5cf8455','#8bbf9f44'][i%4])
})
// Tactile cold-press watercolor paper tooth grain
noise(6200,'#7c674f16')
noise(2800,'#ffffff38')
```

### K19 · 厚涂

```json
{"parts":["brush","paper"],"events":["深蓝油画底色铺底，旋涡星夜与暖金月晕旋转浮现","数百道方向性厚涂油画笔触层叠出立体颜料肌理","暗翠柏树剪影与金黄麦田起伏呼应高情绪张力"]}
```

```js
// Expressive Van-Gogh-inspired Impasto oil painting on deep ultramarine ground
bg('#17223b')
// Rich impasto hog-bristle dab helper (dark underside shadow + thick pigment + bright highlight ridge)
function dab(x,y,ang,len,thick,col,hi){
 local(x,y,ang,()=>{
  box(-len/2,-thick/2+2,len,thick,'#0b112055',thick*.4)
  box(-len/2,-thick/2,len,thick,col,thick*.45)
  box(-len*.36,-thick*.32,len*.72,Math.max(1.8,thick*.26),hi,2)
 })
}
// Swirling starry-night cobalt & cerulean sky current strokes
const skyCols=['#1f3c6e','#2c5794','#447ab8','#689fd1','#335285']
const skyHis=['#8ec4f088','#b8dcff77','#ffd97d66']
for(let i=0;i<260;i++){
 const gx=(i%26)*38+rand(i*5)*22,gy=Math.floor(i/26)*34+rand(i*7)*20
 // Vector field swirling around golden moon (736,126) & central spiral eddy (370,170)
 const dx1=gx-370,dy1=gy-170,d1=Math.hypot(dx1,dy1)+1
 const dx2=gx-736,dy2=gy-126,d2=Math.hypot(dx2,dy2)+1
 let ang=Math.atan2(dy1,dx1)+pi/2
 if(d2<175)ang=Math.atan2(dy2,dx2)+pi/2
 else if(d1>185)ang=sin(gx*.011+time*.35)*.55
 const isGold=d2<135||Math.abs(d1-96)<24
 const col=isGold?(i%2?'#e8aa35':'#f5cc5d'):skyCols[i%skyCols.length]
 const hi=isGold?'#fff4b8aa':skyHis[i%skyHis.length]
 dab(gx,gy,ang+sin(time*.8+i)*.05,36+rand(i*11)*24,10+rand(i*13)*6,col,hi)
}
// Radiant swirling crescent moon & glowing golden impasto star halos
for(const [sx,sy,sr] of [[736,126,42],[370,170,22],[546,104,16],[198,112,18]]){
 shade(sx,sy,sr*2.8,'#ffe38244')
 for(let r=sr;r>10;r-=12){
  const n=Math.max(6,Math.floor(r*.38))
  for(let k=0;k<n;k++){
   const a=k*pi*2/n+time*(.25+sr*.003)
   dab(sx+cos(a)*r,sy+sin(a)*r,a+pi/2,20,7,'#f7ca4d','#fff7ccaa')
  }
 }
 dot(sx,sy,sr*.42,'#fff7cc')
}
// Fiery ochre & vermilion sunset horizon impasto band
for(let i=0;i<56;i++){
 const hx=i*18-10,hy=338+sin(hx*.012)*16+rand(i*3)*16
 dab(hx,hy,sin(hx*.015)*.2,42,12,i%3?'#d96c2b':'#f09c38','#ffe28a88')
}
// Rolling golden-amber wheatfield & deep emerald impasto hills in foreground
for(let i=0;i<165;i++){
 const fx=(i%22)*46-12+rand(i*9)*20,fy=368+Math.floor(i/22)*24+rand(i*17)*12
 const waveA=sin(fx*.016+time*.45)*.32-.12
 const col=fy<432?(i%3?'#c97e28':'#e5a93c'):(i%3?'#275447':'#3a7358')
 const hi=fy<432?'#ffe69499':'#92c98e77'
 dab(fx,fy,waveA,46+rand(i*5)*22,12+rand(i*3)*5,col,hi)
}
// Bold flame-like dark cypress tree silhouette rising dramatically on left foreground
local(158,548,sin(time*.9)*.025,()=>{
 for(let i=0;i<44;i++){
  const f=i/43,cy=-f*410,w=(1-f*.82)*44+sin(f*18)*8
  const cx=sin(f*9+time*.6)*14+(rand(i*13)-.5)*w
  dab(cx,cy,-pi/2+sin(f*7)*.25,38*(1-f*.4),11,i%3?'#112126':'#1c3832','#49755a55')
 }
})
```

### K20 · 剪纸

```json
{"parts":["brush","paper"],"events":["暖杏背光纸雕天幕中旭日与云纹纸片徐徐升起","五层渐变彩纸山峦携真实投影与纸边亮线层叠展开","剪纸苍松、山亭与飞鹤穿行光影纵深画框"]}
```

```js
// Warm golden backlit layered paper-cutout shadowbox diorama
bg(grad('#fce3b4','#f2b079'))
// Rising crisp circular cream paper sun behind soft cutout cloud strata
const sunY=252-116*phase(0,3.2)
shade(568,sunY,190,'#fff5d699')
c.save();c.shadowColor='#7a3b2044';c.shadowBlur=18;c.shadowOffsetY=4
dot(568,sunY,76,'#fff9e2')
c.restore()
// Layered scalloped paper-cut clouds floating across the warm glow
for(const [cx,cy,sc,sp] of [[248,144,1,10],[728,162,.86,-8]]){
 local(cx+time*sp,cy,0,()=>{
  c.scale(sc,sc)
  c.save();c.shadowColor='#7a3b2038';c.shadowBlur=14;c.shadowOffsetY=6
  path('M-112 22Q-118 -8 -84 -10Q-66 -44 -20 -34Q14 -56 54 -26Q96 -26 106 22Z','#fff5de')
  c.restore()
  path('M-112 22Q-118 -8 -84 -10Q-66 -44 -20 -34Q14 -56 54 -26Q96 -26 106 22','#ffffffaa',1.6)
 })
}
// Five distinct parallax paper-cut mountain strata with realistic shadow & crisp paper-edge highlight
const strata=['#db7c65','#b35a58','#685175','#2c5064','#142d40']
const rims=['#f7b8a3aa','#e29a94aa','#a48eb588','#6899b088','#4c7c9688']
for(let j=0;j<5;j++){
 const rise=phase(j*.32,1.65+j*.34)
 const baseY=212+j*58+(1-rise)*48
 let d='M-60 580',edge=''
 for(let x=-60;x<=1020;x+=12){
  const y=baseY+sin(x*.0075+j*1.6+time*.06*(j+1))*42+cos(x*.019+j*2.3)*14
  d+=' L'+x+' '+y
  edge+=(x===-60?'M':' L')+x+' '+y
 }
 c.save()
 c.shadowColor='#08172666';c.shadowBlur=22;c.shadowOffsetY=-7
 path(d+' L1020 580 Z',strata[j])
 c.restore()
 // Tactile backlit pale highlight along the scissor-cut paper ridge edge
 path(edge,rims[j],1.6)
 // Layer 2: Crisp cutout Chinese mountain pavilion perched on the mid-ridge
 if(j===2){
  const px=646,py=baseY+sin(px*.0075+j*1.6+time*.18)*42+cos(px*.019+j*2.3)*14+4
  local(px,py,0,()=>{
   c.save();c.shadowColor='#08172655';c.shadowBlur=12;c.shadowOffsetY=-4
   path('M-34 0V-30H34V0Z',strata[2])
   path('M-52 -28Q0 -46 52 -28L38 -42H-38Z',strata[2])
   path('M-38 -42Q0 -64 38 -42L0 -74Z',strata[2])
   c.restore()
   box(-14,-24,28,20,'#ffe4a3cc',2)
  })
 }
 // Layer 3: Silhouette paper-cut conifer pine forest along the ridge
 if(j===3){
  for(let i=0;i<11;i++){
   const tx=68+i*88-time*7,ty=baseY+sin(tx*.0075+j*1.6+time*.24)*42+cos(tx*.019+j*2.3)*14+8
   local(tx,ty,0,()=>{
    path('M-18 14L0 -52L18 14Z',strata[3]);path('M-13 -12L0 -68L13 -12Z',strata[3])
   })
  }
 }
}
// Flapping paper-cut crane silhouettes gliding across the golden backlight
for(let i=0;i<5;i++){
 const bx=(120+time*54+i*58)%1040-40,by=118+i*14+sin(time*1.8+i)*12
 local(bx,by,0,()=>{
  c.scale(1,.35+.65*cos(time*5.4+i))
  path('M-18 -6Q-5 -12 0 0Q5 -12 18 -6Q6 -4 0 4Q-6 -4 -18 -6Z','#382530')
 })
}
// Foreground curved paper-cut shadowbox vignette framing corners
c.save();c.shadowColor='#050d1688';c.shadowBlur=24;c.shadowOffsetY=4
path('M-20 -20H240Q106 32 54 148Q22 220 -20 260Z','#0d1f2e')
path('M980 -20H720Q854 32 906 148Q938 220 980 260Z','#0d1f2e')
c.restore()
noise(2600,'#fff3db12')
```
