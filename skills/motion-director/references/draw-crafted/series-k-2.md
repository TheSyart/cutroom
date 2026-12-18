# Cutroom 精制画廊动效 · K 卡通画风下篇（K21–K38）

本分片存放 K 系列画面风格后 18 款（`K21–K38`）精制画廊源码，严格保持原版 2D/3D 通道一致（仅 `K25`、`K26`、`K27` 为 WebGL 3D）。

### K21 · 手工纸艺

```json
{"parts":["brush","paper"],"events":["多层卡纸山丘与剪纸拱框渐次落位","折叠纸云与热气球在暖阳下缓缓升起","手工缝线纸标与细微纤维质感定格"]}
```

```js
bg('#e6d4b7')
noise(1600,'#5d3b1e16')
noise(900,'#fff8eb26')
// Warm cream diorama sky inside proscenium
box(68,44,824,452,'#fbf2e1',22)
const pSun=phase(0,1.2),pFar=phase(.3,1.6),pMid=phase(.7,2.0),pNear=phase(1.1,2.4),pBal=phase(1.5,3.2)
// Layered scalloped cut-paper sun
local(712,154,time*.18,()=>{
 c.save();c.scale(pSun,pSun)
 c.shadowColor='rgba(70,40,16,.22)';c.shadowBlur=14;c.shadowOffsetY=5
 many(16,i=>local(0,0,i*pi/8,()=>dot(0,-54,14,'#f4a24c')))
 dot(0,0,50,'#f7bd56');dot(0,0,34,'#ffd87a');dot(0,0,18,'#fff1c2')
 c.restore()
})
// Folded cut-paper clouds drifting across sky
function paperCloud(cx,cy,sc){
 local(cx,cy,0,()=>{
  c.save();c.scale(sc,sc)
  c.shadowColor='rgba(66,42,20,.18)';c.shadowBlur=12;c.shadowOffsetY=6
  path('M-54 14Q-64 -10 -34 -14Q-24 -36 4 -28Q24 -38 40 -14Q62 -10 54 14Z','#fffaf0')
  c.shadowBlur=0;c.shadowOffsetY=0
  path('M0 -28Q24 -38 40 -14Q62 -10 54 14H0Z','#efe4cf')
  line(0,-28,0,14,'rgba(120,88,52,.18)',1.2)
  c.restore()
 })
}
paperCloud(236+sin(time*.5)*18,136,.95)
paperCloud(510+cos(time*.42)*16,112,.76)
// Stacked cut-paper hill ridges with tactile shadows
function ridge(yOff,amp,ph,col,hiCol){
 c.save()
 c.shadowColor='rgba(44,26,12,.28)';c.shadowBlur=18;c.shadowOffsetY=-4
 c.beginPath();c.moveTo(64,500)
 for(let x=64;x<=896;x+=12)c.lineTo(x,yOff+amp*sin(x*.009+ph)+amp*.32*cos(x*.022+ph))
 c.lineTo(896,500);c.closePath();c.fillStyle=col;c.fill()
 c.shadowBlur=0;c.strokeStyle=hiCol;c.lineWidth=2.5
 c.beginPath()
 for(let x=64;x<=896;x+=12){const yy=yOff+amp*sin(x*.009+ph)+amp*.32*cos(x*.022+ph);if(x===64)c.moveTo(x,yy+1.5);else c.lineTo(x,yy+1.5)}
 c.stroke();c.restore()
}
ridge(318+(1-pFar)*95,28,.4,'#87b0a0','#a8ccb9')
// Rising cut-paper hot air balloon behind middle ridge
local(374+sin(time*.8)*10,278-pBal*78+sin(time*1.6)*6,.04*sin(time*1.4),()=>{
 c.save();c.shadowColor='rgba(50,28,12,.22)';c.shadowBlur=12;c.shadowOffsetY=6
 path('M0 -42C30 -42 40 -10 18 14L10 26H-10L-18 14C-40 -10 -30 -42 0 -42Z','#eb6444')
 c.shadowBlur=0
 path('M0 -42C16 -42 22 -10 10 14L5 26H-5L-10 14C-22 -10 -16 -42 0 -42Z','#f7c552')
 path('M0 -42C7 -42 10 -10 4 14L2 26H-2L-4 14C-10 -10 -7 -42 0 -42Z','#fff3d9')
 line(-8,26,-6,40,'#7b5636',1.5);line(8,26,6,40,'#7b5636',1.5)
 box(-10,38,20,14,'#b97c46',3)
 c.restore()
})
ridge(364+(1-pMid)*110,26,2.1,'#538777','#74a896')
// Two-tone folded cut-paper pine trees
function paperPine(px,py,sc){
 local(px,py,0,()=>{
  c.save();c.scale(sc,sc);c.shadowColor='rgba(36,22,10,.26)';c.shadowBlur=10;c.shadowOffsetY=5
  box(-5,-14,10,18,'#7b4d2b',2)
  path('M0 -88L-30 -24H0Z','#3a6b5c');path('M0 -88L30 -24H0Z','#2b5246')
  path('M0 -62L-36 -8H0Z','#467e6d');path('M0 -62L36 -8H0Z','#336153')
  c.restore()
 })
}
paperPine(210,384+(1-pMid)*110,.95)
paperPine(264,394+(1-pMid)*110,.72)
paperPine(748,378+(1-pMid)*110,.9)
ridge(416+(1-pNear)*115,20,3.8,'#d96c45','#ef8e68')
// Outer kraft-paper cutout frame with arched inner window & stitched border
c.save()
c.shadowColor='rgba(42,24,10,.34)';c.shadowBlur=22;c.shadowOffsetY=4
c.fillStyle='#cfa678'
c.beginPath()
c.rect(0,0,960,540)
c.roundRect(72,48,816,444,24)
c.fill('evenodd')
c.shadowBlur=0
c.strokeStyle='#8e633b';c.lineWidth=1.8;c.setLineDash([7,5])
c.beginPath();c.roundRect(56,32,848,476,28);c.stroke()
c.setLineDash([]);c.restore()
// Tactile stitched kraft label badge
c.save();c.shadowColor='rgba(42,24,10,.22)';c.shadowBlur=10;c.shadowOffsetY=4
box(94,68,214,42,'#fff7e6',8)
c.shadowBlur=0;c.strokeStyle='#c79b68';c.lineWidth=1.4;c.setLineDash([4,3])
c.beginPath();c.roundRect(99,73,204,32,5);c.stroke();c.setLineDash([])
c.textAlign='left';c.fillStyle='#3b2716';c.font='800 15px "PingFang SC"'
c.fillText('手工纸艺 · PAPER CRAFT',112,95);c.restore()
```

### K22 · 折纸

```json
{"parts":["brush","paper"],"events":["切纸垫与山谷折痕参考线展开","平面方纸逐层折叠化作立体折纸鹤","三步折法图例点亮并伴随双翼舒展"]}
```

```js
bg('#dfe6f0')
// Cutting mat subtle grid
grid(32,'rgba(98,125,165,.14)')
for(let x=0;x<=960;x+=128)line(x,0,x,540,'rgba(72,102,145,.22)',1.2)
for(let y=0;y<=540;y+=128)line(0,y,960,y,'rgba(72,102,145,.22)',1.2)
// Origami crease pattern background (mountain red & valley blue)
const cp=phase(0,1.4)
c.save();c.globalAlpha=.42*cp
c.setLineDash([8,5]);line(260,42,700,482,'#e5534b',1.6);line(700,42,260,482,'#e5534b',1.6)
c.setLineDash([3,4]);line(480,26,480,498,'#2c6bb8',1.6);line(244,262,716,262,'#2c6bb8',1.6)
c.setLineDash([]);c.restore()
// Top editorial strip
c.textAlign='left'
c.fillStyle='#1d2b44';c.font='800 22px "PingFang SC"';c.fillText('几何折纸 · 形态折叠演进',48,54)
c.fillStyle='#5c7091';c.font='700 11px "Menlo"';c.fillText('ORIGAMI CREASE & FACET MORPH',48,74)
c.textAlign='center'
box(768,36,144,28,'#1d2b44',6);text('FOLD · 180°',840,55,11,'#f8fafc','Menlo',700)
// Floating mini origami paper darts
const darts=[[164,166,.65,-.28],[806,154,.58,.24]]
darts.forEach(([dx,dy,sc,rot],i)=>{
 const f=phase(.8+i*.4,2.2+i*.4)
 local(dx+sin(time*1.3+i*2)*14,dy+cos(time*1.5+i)*10,rot+sin(time+i)*.06,()=>{
  c.save();c.scale(sc*f,sc*f);c.shadowColor='rgba(26,44,74,.16)';c.shadowBlur=10;c.shadowOffsetY=8
  path('M-46 18L48 -18L6 16Z','#fffaf0')
  path('M-46 18L48 -18L-6 28Z','#cad8ea')
  path('M48 -18L6 16L-2 36Z','#4c7ec2')
  c.restore()
 })
})
// Centerpiece faceted origami crane unfolding & flapping
const fold=phase(.2,2.6),flap=sin(time*2.6)*18*phase(2.0,3.4)
// Ground shadow ellipse breathing with wings
c.save();c.fillStyle='rgba(29,43,68,.14)';c.beginPath()
c.ellipse(480,382,138-flap*.6,18,0,0,pi*2);c.fill();c.restore()
local(480,256+sin(time*2.2)*6,-.04*sin(time*1.4),()=>{
 c.save();c.shadowColor='rgba(26,44,76,.18)';c.shadowBlur=18;c.shadowOffsetY=10
 // Back wing (deep cobalt)
 path(`M-22 18L${-40-26*fold} ${-144*fold-flap}L78 -12Z`,'#2d5a9e')
 // Tail spire (warm ivory + shadow facet)
 path(`M-28 24L${-184*fold-42} ${-68*fold+10}L-86 58Z`,'#eef3f9')
 path(`M-28 24L${-184*fold-42} ${-68*fold+10}L-10 42Z`,'#cad8ea')
 // Neck & coral beak
 path(`M64 16L${138*fold+42} ${-108*fold+16}L106 46Z`,'#fffaf0')
 path(`M${138*fold+42} ${-108*fold+16}L${186*fold+58} ${-76*fold+16}L${126*fold+34} ${-68*fold+20}Z`,'#ee5d42')
 // Central faceted diamond torso
 path('M-86 58L-10 -24L106 46L10 82Z','#fffbf2')
 path('M-10 -24L106 46L10 82Z','#dce6f2')
 // Front sweeping wing (bright sky cobalt + crisp crease highlight)
 path(`M-56 36L${-14+14*fold} ${-156*fold+flap}L88 32Z`,'#477ec7')
 path(`M-56 36L${-14+14*fold} ${-156*fold+flap}L18 34Z`,'#6d9fe0')
 c.shadowBlur=0
 // Crisp origami fold lines
 line(-56,36,-14+14*fold,-156*fold+flap,'rgba(255,255,255,.65)',1.5)
 line(18,34,-14+14*fold,-156*fold+flap,'rgba(29,43,68,.22)',1.2)
 line(-10,-24,10,82,'rgba(29,43,68,.18)',1.2)
 c.restore()
})
// Bottom 3-step crease diagram bar
const stepsList=[
 {n:'01',t:'方纸对角折痕',p:phase(.1,1.1)},
 {n:'02',t:'菱形收拢立面',p:phase(1.1,2.2)},
 {n:'03',t:'展翼立体定型',p:phase(2.2,3.4)},
]
stepsList.forEach((st,i)=>{
 const x=142+i*236,w=204,y=432,act=st.p>.82
 box(x,y,w,64,act?'#1d2b44':'#f7f9fc',10)
 c.strokeStyle=act?'#ee5d42':'rgba(29,43,68,.16)';c.lineWidth=1.5
 c.beginPath();c.roundRect(x,y,w,64,10);c.stroke()
 box(x+14,y+18,32,28,act?'#ee5d42':'#dbe4f0',6)
 text(st.n,x+30,y+37,12,act?'#fff':'#1d2b44','Menlo',800)
 c.textAlign='left';c.fillStyle=act?'#fffaf0':'#1d2b44';c.font='700 15px "PingFang SC"'
 c.fillText(st.t,x+58,y+38);c.textAlign='center'
})
```

### K23 · 拼贴

```json
{"parts":["brush","paper"],"events":["撕边报纸与色卡铺陈在亚麻底板","胶带拍立得照片与锯齿邮票依次贴合","剪贴标题块与曲别针完成混材拼贴"]}
```

```js
bg('#d4bf9d')
// Subtle woven linen canvas texture
for(let x=0;x<960;x+=10)line(x,0,x,540,'rgba(110,80,44,.06)',1)
for(let y=0;y<540;y+=10)line(0,y,960,y,'rgba(110,80,44,.05)',1)
noise(1800,'#52381c18')
const p1=phase(0,1.0),p2=phase(.5,1.5),p3=phase(1.0,2.1),p4=phase(1.6,2.7),p5=phase(2.2,3.3)
// 1. Torn-edge vintage newspaper clipping (left)
local(256,274+(1-p1)*65,-.12+(1-p1)*.18,()=>{
 c.save();c.globalAlpha=p1;c.shadowColor='rgba(36,24,12,.26)';c.shadowBlur=18;c.shadowOffsetY=8
 c.beginPath();c.moveTo(-150,-176);c.lineTo(146,-176)
 for(let y=-176;y<=176;y+=14)c.lineTo(146+(rand(y+11)-.5)*14,y)
 for(let x=146;x>=-150;x-=16)c.lineTo(x,176+(rand(x+37)-.5)*14)
 c.closePath();c.fillStyle='#f4ebd9';c.fill();c.shadowBlur=0
 line(-126,-132,118,-132,'#262420',2.5);line(-126,-125,118,-125,'#262420',1)
 c.textAlign='left';c.fillStyle='#1d1b18';c.font='900 24px "Georgia"';c.fillText('DAILY MIX',-126,-142)
 c.font='700 11px "Menlo"';c.fillStyle='#6b6254';c.fillText('ISSUE NO.23 · MIXED MEDIA',-126,-106)
 body(-126,-86,228,16,'rgba(36,33,28,.55)')
 c.restore()
})
// 2. Torn crimson construction paper swatch behind photo
local(478,158-(1-p2)*45,.09,()=>{
 c.save();c.globalAlpha=p2;c.shadowColor='rgba(36,24,12,.22)';c.shadowBlur=14;c.shadowOffsetY=6
 c.beginPath();c.moveTo(-116,-62);c.lineTo(126,-56);c.lineTo(118,52)
 for(let x=118;x>=-116;x-=14)c.lineTo(x,54+(rand(x+9)-.5)*16)
 c.closePath();c.fillStyle='#e5543c';c.fill();c.restore()
})
// 3. Taped Polaroid photograph with vibrant cut-out landscape
local(568,266+(1-p3)*58,-.07+.025*sin(time*1.2),()=>{
 c.save();c.globalAlpha=p3;c.shadowColor='rgba(28,18,10,.32)';c.shadowBlur=22;c.shadowOffsetY=10
 box(-142,-162,284,324,'#fbf8f1',4);c.shadowBlur=0
 // Photo inner frame
 c.save();c.beginPath();c.rect(-124,-142,248,236);c.clip()
 box(-124,-142,248,236,'#203a60')
 dot(52,-68,48,'#f7c54e');dot(52,-68,32,'#ee5d42')
 path('M-130 98L-42 -26L42 46L116 -18L138 98Z','#3f8472')
 path('M-130 98L-10 22L88 98Z','#182a45')
 walker(-28,88,.85,'#fff4dc','#f7c54e')
 c.restore()
 c.textAlign='left';c.fillStyle='#3c362e';c.font='700 16px "Georgia"';c.fillText('Archive #04 — Mixed',-118,132)
 // Translucent masking tape strips at top corners
 local(-112,-154,-.52,()=>box(-42,-14,84,28,'rgba(248,234,192,.76)',2))
 local(112,-148,.48,()=>box(-42,-14,84,28,'rgba(248,234,192,.76)',2))
 c.restore()
})
// 4. Perforated vintage postage stamp (top-right)
local(804,142+(1-p4)*36,.14,()=>{
 c.save();c.globalAlpha=p4;c.shadowColor='rgba(36,24,12,.24)';c.shadowBlur=12;c.shadowOffsetY=5
 box(-54,-66,108,132,'#fbf7ee',3);c.shadowBlur=0
 box(-44,-56,88,112,'#2f62a4',2)
 dot(0,-10,24,'#f6c449');path('M-34 38L0 -2L34 38Z','#fff7e6')
 text('AIR 20c',0,50,11,'#fbf7ee','Menlo',800)
 // Postage cancellation wavy rings
 ring(-42,22,22,'rgba(24,32,48,.5)',1.8);line(-36,12,12,18,'rgba(24,32,48,.45)',1.5)
 line(-36,22,12,28,'rgba(24,32,48,.45)',1.5)
 c.restore()
})
// 5. Cut-out ransom / magazine headline strips (bottom)
const tiles=[
 {s:'混材',x:210,y:414,bg:'#182235',fg:'#fff4dc',a:-.06,sz:28},
 {s:'拼贴',x:324,y:424,bg:'#f6c449',fg:'#182235',a:.05,sz:30},
 {s:'COLLAGE',x:482,y:434,bg:'#e5543c',fg:'#fffaf0',a:-.03,sz:22},
]
tiles.forEach((tl,i)=>{
 const f=phase(2.0+i*.32,2.9+i*.32)
 local(tl.x,tl.y+(1-f)*32,tl.a,()=>{
  c.save();c.globalAlpha=f;c.shadowColor='rgba(28,18,10,.28)';c.shadowBlur=10;c.shadowOffsetY=5
  const tw=tl.s.length*(tl.sz>24?36:18)+26
  box(-tw/2,-24,tw,48,tl.bg,4);c.shadowBlur=0
  text(tl.s,0,10,tl.sz,tl.fg,tl.sz>24?'PingFang SC':'Menlo',900)
  c.restore()
 })
})
// Metallic paperclip accent on top-left corner
local(156,126,-.35,()=>{
 c.save();c.globalAlpha=p5;c.strokeStyle='#4e5968';c.lineWidth=3.5;c.lineCap='round'
 c.beginPath();c.roundRect(-10,-32,20,64,10);c.stroke()
 c.strokeStyle='#8895a7';c.lineWidth=1.5;c.beginPath();c.roundRect(-6,-22,12,44,6);c.stroke()
 c.restore()
})
```

### K24 · 粘土

```json
{"parts":["brush","paper"],"events":["定格拍感软泥山坡与圆润角色弹性入画","手工指纹肌理与陶土高光随呼吸起伏","小蘑菇与软泥云朵点缀轻松游乐氛围"]}
```

```js
// Authentic 8fps stop-motion claymation cadence
const st=Math.floor(time*8)/8,hop=Math.abs(sin(st*3.2)),sq=1+.06*sin(st*6.4)
bg(grad('#f3dfc3','#e0bc8f'))
// Soft sunlit studio halo
shade(480,235,340,'#fff5e2')
// Sculpted clay puffs (clouds)
function clayCloud(cx,cy,sc){
 local(cx,cy,0,()=>{
  c.save();c.scale(sc,sc);c.shadowColor='rgba(122,74,40,.16)';c.shadowBlur=14;c.shadowOffsetY=8
  dot(-30,6,26,'#fff6e8');dot(0,-6,34,'#fff6e8');dot(34,8,24,'#fff6e8')
  c.shadowBlur=0;shade(-8,-18,28,'#ffffff')
  c.restore()
 })
}
clayCloud(186+sin(st*.9)*14,116,.92)
clayCloud(778+cos(st*.8)*14,128,.82)
// Sculpted clay ground hill
c.save();c.shadowColor='rgba(110,60,30,.22)';c.shadowBlur=18;c.shadowOffsetY=-4
path('M-40 540V408Q240 356 480 378Q720 400 1000 364V540Z','#d4875e')
c.shadowBlur=0
path('M-40 416Q240 364 480 386Q720 408 1000 372V388Q720 422 480 400Q240 378 -40 430Z','#ebb08a')
c.restore()
// Flanking clay props: spotted mushroom (left) & stacked clay pebble totem (right)
local(194,386,.04*sin(st*2.4),()=>{
 c.save();c.shadowColor='rgba(70,34,14,.26)';c.shadowBlur=12;c.shadowOffsetY=6
 box(-18,-56,36,64,'#f5e4c8',16);shade(-6,-36,24,'#fff7ea')
 path('M-54 -44Q-52 -106 0 -106Q52 -106 54 -44Q0 -30 -54 -44Z','#e0533c')
 shade(-16,-84,38,'#f78868')
 dot(-22,-70,9,'#fff5e2');dot(16,-82,7,'#fff5e2');dot(26,-58,8,'#fff5e2')
 c.restore()
})
local(768,382,-.03*sin(st*2.1),()=>{
 c.save();c.shadowColor='rgba(70,34,14,.24)';c.shadowBlur=12;c.shadowOffsetY=6
 dot(0,-20,34,'#53947a');shade(-10,-32,26,'#7ec4a8')
 dot(2,-68,26,'#f4c24d');shade(-6,-78,20,'#ffe184')
 dot(-2,-106,18,'#e56248');shade(-6,-112,14,'#fa9478')
 c.restore()
})
// Contact shadow beneath clay hero
c.save();c.fillStyle='rgba(88,42,18,.26)';c.beginPath()
c.ellipse(480,394,104-hop*16,20-hop*3,0,0,pi*2);c.fill();c.restore()
// Hero sculpted terracotta clay character with thumbprint ridges
const enter=phase(0,1.1)
local(480,278+(1-enter)*120-hop*22,0,()=>{
 c.save();c.scale(sq,2-sq)
 // Stubby clay feet
 dot(-46,96,26,'#b94e32');dot(46,96,26,'#b94e32')
 // Waving clay arms
 local(-112,14,-.38+.35*sin(st*4),()=>{box(-26,-16,52,32,'#c95738',16);shade(-8,-6,18,'#f28f66')})
 local(112,14,.38-.35*sin(st*4),()=>{box(-26,-16,52,32,'#c95738',16);shade(-8,-6,18,'#f28f66')})
 // Rounded clay ears
 dot(-82,-96,38,'#c85638');shade(-90,-106,24,'#f08e64');dot(-82,-96,18,'#e89c82')
 dot(82,-96,38,'#c85638');shade(74,-106,24,'#f08e64');dot(82,-96,18,'#e89c82')
 // Main plump spherical clay body
 c.shadowColor='rgba(78,34,14,.28)';c.shadowBlur=20;c.shadowOffsetY=10
 dot(0,0,124,'#c75537');c.shadowBlur=0
 shade(-38,-40,118,'#f5945d')
 shade(-52,-54,48,'#ffbe8c')
 // Subtle tactile handmade fingerprint ridges
 many(16,i=>ring(-34,-26,8+i*5.2,'rgba(82,28,12,.16)',1.3,.3,4.8))
 // Rosy pressed-clay cheeks
 dot(-62,22,18,'#ee826e');dot(62,22,18,'#ee826e')
 // Expressive glossy clay-bead eyes (with periodic blink)
 const blink=(st%2.8)>2.62
 for(const ex of [-40,40]){
  dot(ex,-12,24,'#fffaf0')
  if(blink){line(ex-18,-12,ex+18,-12,'#221b18',5)}
  else{
   dot(ex+4*sin(st*1.8),-10,11,'#1e2330')
   dot(ex-4,-17,5,'#ffffff')
  }
 }
 // Cute sculpted clay smile & button nose
 dot(0,8,9,'#592519')
 path('M-22 26Q0 46 22 26','#592519',5)
 c.restore()
})
// Tactile matte grain & chunky clay title badge
noise(2400,'#5d321414')
c.save();c.shadowColor='rgba(88,46,20,.2)';c.shadowBlur=10;c.shadowOffsetY=4
box(48,42,196,42,'#fff6e7',21);c.shadowBlur=0
dot(72,63,11,'#d45d3c');shade(69,60,8,'#f99f6e')
c.textAlign='left';c.fillStyle='#4a2614';c.font='800 15px "PingFang SC"'
c.fillText('手作粘土 · CLAY',92,69);c.restore()
```

### K25 · 皮克斯式 3D

```json
{"parts":["solid"],"project":true,"events":["圆润大眼角色在暖调摄影棚转台登场","双高光清透大眼与编织围巾展现细腻材质","角色招手呼吸伴随镜头推进定格高光"]}
```

```js
scene.background=new T.Color(0xf6d4c2)
scene.fog=new T.Fog(0xf6d4c2,14,32)
key.intensity=2.8;key.position.set(-4,8,6)
const fill=new T.DirectionalLight(0xcbe0ff,1.25);fill.position.set(6,4,-4);scene.add(fill)
const rim=new T.PointLight(0xffb478,2.2,16);rim.position.set(-3.2,3.4,-3.5);scene.add(rim)
// Warm studio cyclorama floor & beveled cream turntable plinth
slab(0,-2.15,0,16,.24,12,.3,0xefc3ad,{roughness:.78,metalness:.02})
mesh(new T.CylinderGeometry(2.55,2.75,.42,48),0xfaf3e8,0,-1.82,0,{roughness:.32,metalness:.04})
mesh(new T.CylinderGeometry(2.38,2.42,.08,48),0xf28d66,0,-1.59,0,{roughness:.28,metalness:.06})
// Pixar-style stylized companion character
const hero=new T.Group();hero.position.set(0,-.25,0);group.add(hero)
const furMat={roughness:.44,metalness:.02}
const headGrp=new T.Group();headGrp.position.set(0,.55,0);hero.add(headGrp)
function part(geo,col,x,y,z,props,parent=headGrp){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,roughness:.36,...props}))
 m.position.set(x,y,z);parent.add(m);return m
}
// Chubby slightly squashed head
const head=part(new T.SphereGeometry(1.36,48,32),0xee7845,0,0,0,furMat)
head.scale.set(1.08,.97,.98)
// Soft cream snout muzzle + glossy button nose
const muzzle=part(new T.SphereGeometry(.56,32,24),0xfff1df,0,-.26,1.12,{roughness:.48})
muzzle.scale.set(1.22,.82,.72)
part(new T.SphereGeometry(.18,24,18),0x3b1f22,0,-.12,1.52,{roughness:.12,metalness:.1})
// Oversized rounded ears + inner cream pads
for(const s of [-1,1]){
 part(new T.SphereGeometry(.54,32,24),0xeb7340,s*1.04,.94,-.08,furMat)
 const inner=part(new T.SphereGeometry(.32,24,18),0xffd2b8,s*1.04,.94,.22,{roughness:.5})
 inner.scale.set(1,1,.5)
 // Giant glossy Pixar eyes: sclera + teal iris + deep pupil + dual bright catchlights
 part(new T.SphereGeometry(.37,32,24),0xffffff,s*.48,.16,1.16,{roughness:.06,metalness:.05})
 part(new T.SphereGeometry(.24,24,18),0x2a7b9b,s*.48,.16,1.34,{roughness:.08,metalness:.08})
 part(new T.SphereGeometry(.15,20,16),0x121826,s*.48,.16,1.46,{roughness:.05})
 const hl1=new T.Mesh(new T.SphereGeometry(.065,12,10),new T.MeshBasicMaterial({color:0xffffff}))
 hl1.position.set(s*.48-.08,.26,1.58);headGrp.add(hl1)
 const hl2=new T.Mesh(new T.SphereGeometry(.03,10,8),new T.MeshBasicMaterial({color:0xffffff}))
 hl2.position.set(s*.48+.08,.11,1.57);headGrp.add(hl2)
 // Expressive raised eyebrows & rosy cheeks
 const brow=part(new T.CylinderGeometry(.06,.06,.34,12),0x6e2f20,s*.48,.64,1.18,{roughness:.45})
 brow.rotation.z=s*-.24
 const blush=part(new T.SphereGeometry(.2,16,12),0xff9380,s*.82,-.24,1.02,{roughness:.6})
 blush.scale.set(1.2,.6,.4)
}
// Plump cozy torso, knitted teal scarf & rounded waving paws
const torso=part(new T.SphereGeometry(.98,36,24),0xee7845,0,-.86,-.04,furMat,hero)
torso.scale.set(1.06,1.02,.92)
part(new T.SphereGeometry(.64,28,20),0xfff1df,0,-.88,.48,{roughness:.52},hero)
const scarf=part(new T.TorusGeometry(.78,.2,18,40),0x2f8f83,0,-.34,.02,{roughness:.62},hero)
scarf.rotation.x=Math.PI/2
const leftArm=new T.Group();leftArm.position.set(-1.02,-.62,.1);hero.add(leftArm)
const la=part(new T.SphereGeometry(.34,24,18),0xea723e,-.2,-.12,.14,furMat,leftArm);la.scale.set(1.25,.85,.85)
const rightArm=new T.Group();rightArm.position.set(1.02,-.56,.1);hero.add(rightArm)
const ra=part(new T.SphereGeometry(.34,24,18),0xea723e,.28,.12,.18,furMat,rightArm);ra.scale.set(1.28,.85,.85)
for(const s of [-1,1]){
 const ft=part(new T.SphereGeometry(.36,24,18),0xd96134,s*.52,-1.36,.42,furMat,hero)
 ft.scale.set(1,.62,1.35)
}
// Orbiting glossy pastel spotlight orbs around character
const orbs=[]
for(let i=0;i<6;i++){
 const col=[0xffd460,0x73d2de,0xff8c6b][i%3]
 const o=mesh(new T.SphereGeometry(.14+(i%2)*.06,20,16),col,0,0,0,{roughness:.16,metalness:.1,emissive:col,emissiveIntensity:.28})
 orbs.push(o)
}
camera.position.set(0,1.4,8.6);camera.lookAt(0,.05,0)
return {scene,camera,update(t){
 const s=t*params.speed,intro=ease(s/1.4)
 hero.position.y=-.25+(1-intro)*-1.1+sin(s*2.4)*.08
 const breath=1+sin(s*2.4)*.025
 hero.scale.set(breath,2-breath,breath)
 headGrp.rotation.y=.36*sin(s*1.25)
 headGrp.rotation.z=.09*cos(s*1.6)
 rightArm.rotation.z=.35+sin(s*4.5)*.38
 group.rotation.y=-.45+ease(s/2.8)*.55+sin(s*.55)*.14
 camera.position.set(sin(s*.35)*.6,1.35-ease(s/3.2)*.35,8.6-ease(s/3.2)*1.15)
 camera.lookAt(0,.08,0)
 orbs.forEach((o,i)=>{
  const a=s*.9+i*pi/3
  o.position.set(cos(a)*2.35,.2+sin(s*1.8+i)*.85,sin(a)*1.75)
 })
}}
})
// Crisp 1920x1080 studio character spotlight HUD
const pHead=view.project(1.2,1.1,0)
c.save()
c.fillStyle='rgba(32,24,22,.84)';c.beginPath();c.roundRect(72,62,336,48,24);c.fill()
c.fillStyle='#ee7845';c.beginPath();c.arc(102,86,10,0,pi*2);c.fill()
c.fillStyle='#fff6eb';c.font='700 22px "Menlo","PingFang SC"';c.textAlign='left'
c.fillText('K25 · PIXAR 3D STUDIO',126,94)
if(pHead.visible){
 c.strokeStyle='rgba(44,28,22,.5)';c.lineWidth=2.5
 c.beginPath();c.moveTo(pHead.x,pHead.y);c.lineTo(pHead.x+110,pHead.y-76);c.lineTo(pHead.x+320,pHead.y-76);c.stroke()
 c.fillStyle='#ee7845';c.beginPath();c.arc(pHead.x,pHead.y,7,0,pi*2);c.fill()
 c.fillStyle='#2a1c17';c.font='800 24px "PingFang SC"';c.fillText('柔和次表面 · 角色高光',pHead.x+116,pHead.y-92)
}
c.restore()
```

### K26 · 卡通渲染 3D

```json
{"parts":["solid"],"project":true,"events":["三阶硬边赛璐璐色阶与粗黑外描边成形","悬浮卡通机甲核心与倾斜光环活力旋动","立体几何飞片环绕定格鲜明漫画立体感"]}
```

```js
scene.background=new T.Color(0xffdf76)
key.intensity=2.4;key.position.set(-5,7,6)
// Crisp 3-band stepped toon gradient texture for authentic hard-edge cel shading
const gradData=new Uint8Array([82,82,82,255,176,176,176,255,255,255,255,255])
const gradMap=new T.DataTexture(gradData,3,1,T.RGBAFormat)
gradMap.minFilter=T.NearestFilter;gradMap.magFilter=T.NearestFilter;gradMap.needsUpdate=true
const inkMat=new T.MeshBasicMaterial({color:0x151e30,side:T.BackSide})
function toon(geo,col,x,y,z,out=1.065,parent=group){
 const m=new T.Mesh(geo,new T.MeshToonMaterial({color:col,gradientMap:gradMap}))
 m.position.set(x,y,z)
 const o=new T.Mesh(geo,inkMat);o.scale.setScalar(out);m.add(o)
 parent.add(m);return m
}
// Hard-outlined studio cel podium disc
toon(new T.CylinderGeometry(2.5,2.65,.34,32),0xfff7e2,0,-1.85,0,1.035)
const shadowDisc=new T.Mesh(new T.CircleGeometry(1.42,32),new T.MeshBasicMaterial({color:0x151e30}))
shadowDisc.rotation.x=-Math.PI/2;shadowDisc.position.set(0,-1.67,0);group.add(shadowDisc)
// Stylized cel-shaded arcade bot / capsule hero
const bot=new T.Group();group.add(bot)
toon(new T.CylinderGeometry(.92,1.02,1.45,28),0x3b78d4,0,-.12,0,1.06,bot)
toon(new T.SphereGeometry(.92,28,20),0x3b78d4,0,.62,0,1.06,bot)
// Comic visor band + glowing cel eyes
const visor=toon(new T.BoxGeometry(1.26,.46,.42),0x162236,0,.64,.72,1.07,bot)
for(const s of [-1,1]){
 const eye=new T.Mesh(new T.BoxGeometry(.22,.22,.08),new T.MeshBasicMaterial({color:0x76f3ff}))
 eye.position.set(s*.28,0,.22);visor.add(eye)
}
// Coral chest power core & antenna crest
toon(new T.CylinderGeometry(.32,.32,.2,20),0xf0563c,0,-.06,.96,1.12,bot).rotation.x=Math.PI/2
toon(new T.ConeGeometry(.24,.64,6),0xf0563c,0,1.62,0,1.12,bot)
// Twin chunky jet-fins / side boosters
for(const s of [-1,1]){
 const arm=toon(new T.BoxGeometry(.36,.95,.54),0xf0563c,s*1.26,-.18,0,1.09,bot)
 arm.rotation.z=s*.22
}
// Tilted spinning cel-shaded energy ring
const ringObj=toon(new T.TorusGeometry(2.15,.16,14,48),0xf0563c,0,.18,0,1.09)
ringObj.rotation.set(.52,.15,-.34)
// Orbiting comic speed shards
const shards=[]
for(let i=0;i<5;i++){
 const sh=toon(new T.OctahedronGeometry(.28,0),i%2?0x45c49b:0xfff6e0,0,0,0,1.14)
 shards.push(sh)
}
camera.position.set(0,1.25,8.4);camera.lookAt(0,.05,0)
return {scene,camera,update(t){
 const s=t*params.speed,enter=ease(s/1.2)
 bot.position.y=.18+sin(s*2.8)*.22+(1-enter)*1.6
 bot.rotation.y=-.4+sin(s*1.1)*.52
 bot.rotation.z=sin(s*1.6)*.12
 ringObj.rotation.z=s*1.15
 ringObj.rotation.x=.55+sin(s*.9)*.18
 shadowDisc.scale.setScalar(1-sin(s*2.8)*.12)
 shards.forEach((sh,i)=>{
  const a=s*1.25+i*pi*2/5
  sh.position.set(cos(a)*2.65,.35+sin(s*2.1+i)*.95,sin(a)*1.95)
  sh.rotation.set(s*1.4+i,s*1.8,0)
 })
 camera.position.set(sin(s*.4)*1.1,1.35,8.4-ease(s/3)*.7)
 camera.lookAt(0,.12,0)
}}
})
// Bold comic-ink 1920x1080 HUD badge
const pCore=view.project(0,.75,1.0)
c.save()
c.fillStyle='#151e30';c.fillRect(78,70,322,52)
c.fillStyle='#fff7e2';c.fillRect(70,62,322,52)
c.strokeStyle='#151e30';c.lineWidth=4;c.strokeRect(70,62,322,52)
c.fillStyle='#f0563c';c.fillRect(70,62,18,52)
c.fillStyle='#151e30';c.font='900 24px "Menlo","PingFang SC"';c.textAlign='left'
c.fillText('K26 · CEL TOON 3D',104,96)
if(pCore.visible){
 c.strokeStyle='#151e30';c.lineWidth=3.5
 c.beginPath();c.moveTo(pCore.x+20,pCore.y-20);c.lineTo(pCore.x+140,pCore.y-110);c.lineTo(pCore.x+370,pCore.y-110);c.stroke()
 c.fillStyle='#f0563c';c.beginPath();c.arc(pCore.x+20,pCore.y-20,8,0,pi*2);c.fill()
 c.fillStyle='#151e30';c.font='900 24px "PingFang SC"';c.fillText('硬边色阶 · 反转黑描边',pCore.x+148,pCore.y-126)
}
c.restore()
```

### K27 · 低多边形

```json
{"parts":["solid"],"project":true,"events":["切面浮空岛与低模山峰平直着色展开","荧光橙晶体与科技线框核心悬空旋转","环绕微岛与几何云块随轨道镜头平推"]}
```

```js
scene.background=new T.Color(0xeae0cf)
scene.fog=new T.Fog(0xeae0cf,15,34)
key.intensity=2.7;key.position.set(5,9,6)
const fill=new T.DirectionalLight(0xaad2ff,1.1);fill.position.set(-6,3,-5);scene.add(fill)
function poly(geo,col,x,y,z,props={},parent=group){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,flatShading:true,roughness:.54,metalness:.08,...props}))
 m.position.set(x,y,z);parent.add(m);return m
}
// Central floating low-poly island assembly
const island=new T.Group();group.add(island)
// Inverted faceted rocky underside + warm stratum + emerald plateau
const rock=poly(new T.ConeGeometry(2.55,2.35,7),0x48586b,0,-1.55,0,{roughness:.76},island)
rock.rotation.x=Math.PI
poly(new T.CylinderGeometry(2.68,2.15,.44,7),0xc99c6b,0,-.22,0,{roughness:.7},island)
poly(new T.CylinderGeometry(2.74,2.68,.26,7),0x3f8c73,0,.12,0,{roughness:.6},island)
// Dual faceted mountain peaks with snow caps
poly(new T.ConeGeometry(1.15,2.15,5),0x2f6359,-.72,1.25,-.45,{},island)
poly(new T.ConeGeometry(.42,.78,5),0xfaf6ee,-.72,1.98,-.45,{roughness:.35},island)
poly(new T.ConeGeometry(.82,1.55,5),0x387467,.18,.95,-.86,{},island)
poly(new T.ConeGeometry(.3,.56,5),0xfaf6ee,.18,1.48,-.86,{roughness:.35},island)
// Five crisp low-poly pine trees
const trees=[[1.45,.25,.65],[1.82,.25,-.18],[.96,.25,1.28],[-1.52,.25,.78],[-1.84,.25,-.28]]
trees.forEach(([tx,ty,tz],i)=>{
 poly(new T.CylinderGeometry(.08,.11,.36,5),0x6b4a33,tx,ty+.16,tz,{},island)
 poly(new T.ConeGeometry(.42,.85,5),i%2?0x226b56:0x2e8268,tx,ty+.62,tz,{},island)
 poly(new T.ConeGeometry(.29,.68,5),i%2?0x2b856b:0x3b9c7e,tx,ty+1.04,tz,{},island)
})
// Glowing low-poly tech crystal cluster + floating wireframe beacon
const crystal=poly(new T.OctahedronGeometry(.58,0),0xff6b38,.45,1.02,.52,{roughness:.2,metalness:.25,emissive:0xff4d1a,emissiveIntensity:.55},island)
crystal.scale.set(.75,1.45,.75)
const subC=poly(new T.OctahedronGeometry(.3,0),0xff914d,.96,.62,.78,{roughness:.22,emissive:0xff5a22,emissiveIntensity:.35},island)
subC.scale.set(.7,1.3,.7);subC.rotation.z=-.35
const wireHalo=new T.LineSegments(new T.EdgesGeometry(new T.IcosahedronGeometry(.92,0)),new T.LineBasicMaterial({color:0x1b2b3d}))
wireHalo.position.set(.45,1.18,.52);island.add(wireHalo)
// Orbiting satellite mini-rocks & low-poly cloud prisms
const sats=[]
for(let i=0;i<4;i++){
 const g=new T.Group()
 const r=poly(new T.ConeGeometry(.48,.62,5),0x55677d,0,-.32,0,{},g);r.rotation.x=Math.PI
 poly(new T.CylinderGeometry(.5,.44,.14,5),0x489c7e,0,.04,0,{},g)
 group.add(g);sats.push(g)
}
const clouds=[]
for(let i=0;i<3;i++){
 const cl=poly(new T.IcosahedronGeometry(.56,0),0xfbf8f2,0,0,0,{roughness:.4})
 cl.scale.set(1.6,.58,.85);clouds.push(cl)
}
camera.position.set(6.4,3.8,6.6);camera.lookAt(0,.3,0)
return {scene,camera,update(t){
 const s=t*params.speed,ang=.55+s*.36
 island.position.y=sin(s*1.5)*.18
 crystal.rotation.y=s*.9
 wireHalo.rotation.set(s*.55,s*.85,0)
 sats.forEach((st,i)=>{
  const a=s*.45+i*pi/2
  st.position.set(cos(a)*4.1,.25+sin(s*1.7+i*1.4)*.45,sin(a)*3.7)
  st.rotation.y=a
 })
 clouds.forEach((cl,i)=>{
  const a=s*.25+i*2.1
  cl.position.set(cos(a)*3.5,2.55+(i%2)*.42,sin(a)*2.9)
 })
 camera.position.set(cos(ang)*8.6,3.45+sin(s*.4)*.35,sin(ang)*8.6)
 camera.lookAt(0,.32,0)
}}
})
// Crisp 1920x1080 tech-facet HUD overlay
const pCry=view.project(.45,1.25,.52)
c.save()
c.fillStyle='rgba(24,36,48,.86)';c.fillRect(72,62,332,46)
c.fillStyle='#ff6b38';c.fillRect(72,62,8,46)
c.fillStyle='#faf6ee';c.font='700 22px "Menlo","PingFang SC"';c.textAlign='left'
c.fillText('K27 · LOW-POLY FACET',96,93)
if(pCry.visible){
 c.strokeStyle='rgba(24,36,48,.58)';c.lineWidth=2
 c.beginPath();c.moveTo(pCry.x,pCry.y);c.lineTo(pCry.x+120,pCry.y-92);c.lineTo(pCry.x+340,pCry.y-92);c.stroke()
 c.fillStyle='#ff6b38';c.beginPath();c.arc(pCry.x,pCry.y,6,0,pi*2);c.fill()
 c.fillStyle='#182430';c.font='700 22px "Menlo"';c.fillText('FLAT SHADING · 168 TRIS',pCry.x+128,pCry.y-106)
}
c.restore()
```

### K28 · 像素

```json
{"parts":["brush","paper"],"events":["十六位复古夜空与像素砖块关卡铺展","像素主角跳跃顶砖并收集旋转金币","顶部街机积分条与弹跳加分同步刷新"]}
```

```js
// Strict 6px logical pixel grid for authentic 16-bit clarity
const P6=6
function px(gx,gy,w,h,col){box(Math.round(gx)*P6,Math.round(gy)*P6,w*P6,h*P6,col)}
// Layered twilight sunset retro sky
bg('#1e1538')
px(0,30,160,12,'#342058')
px(0,42,160,10,'#5c2c66')
px(0,52,160,8,'#a3435d')
px(0,60,160,8,'#dc6f52')
// Pixel dithering seam between sky bands
for(let x=0;x<160;x+=2){px(x,41,1,1,'#5c2c66');px(x+1,51,1,1,'#a3435d');px(x,59,1,1,'#dc6f52')}
// Pixel crescent moon & twinkling cross stars
px(126,12,7,7,'#fff4d2');px(129,12,5,5,'#1e1538')
const stars=[[18,16],[44,12],[72,22],[98,14],[144,24],[30,28],[110,27]]
stars.forEach(([sx,sy],i)=>{
 const tw=Math.floor(time*4+i)%2
 px(sx,sy,1,1,'#fff4d2')
 if(tw){px(sx-1,sy,3,1,'#f8c957');px(sx,sy-1,1,3,'#f8c957')}
})
// Parallax distant pixel mountain & castle silhouette
const scroll=Math.floor(time*6)
for(let i=-1;i<5;i++){
 const bx=i*44-(scroll%44)
 px(bx+4,58,28,10,'#271946');px(bx+10,52,16,6,'#271946');px(bx+14,48,8,4,'#271946')
 px(bx+32,54,10,14,'#271946');px(bx+32,51,3,3,'#271946');px(bx+39,51,3,3,'#271946')
}
// Tiled pixel ground: bright grass cap + mortar brick subsoil
px(0,68,160,3,'#58c477');px(0,71,160,2,'#338a59');px(0,73,160,17,'#7d3e34')
for(let gx=0;gx<160;gx+=8){
 px(gx,73,7,4,'#9e5240');px(gx+4,78,7,4,'#9e5240');px(gx,83,7,4,'#9e5240')
}
// Raised question & brick blocks
const heroX=20+u*108,jumpWave=Math.abs(sin(time*2.6)),heroY=57-Math.round(jumpWave*16)
const blocks=[50,58,66,104,112]
blocks.forEach((bx,i)=>{
 const bumped=Math.abs(heroX-bx)<8&&jumpWave>.72?-2:0
 const gold=i===1||i===3
 px(bx,42+bumped,7,7,gold?'#f7c244':'#b55d42')
 px(bx+1,43+bumped,5,5,gold?'#ffe37d':'#d17352')
 px(bx,42+bumped,7,1,'#fff5cf');px(bx,48+bumped,7,1,'#4a221c')
 if(gold){px(bx+2,44+bumped,3,1,'#4a221c');px(bx+4,45+bumped,1,1,'#4a221c');px(bx+3,46+bumped,1,1,'#4a221c')}
})
// Green pixel warp pipe on right
px(124,56,12,12,'#338a59');px(122,52,16,5,'#58c477')
px(125,53,3,15,'#87e39c');px(133,53,2,15,'#215c3c')
// Spinning pixel gold coins
const coinW=[4,3,1,3][Math.floor(time*8)%4]
const coins=[38,59,84,105]
coins.forEach((cx,i)=>{
 if(heroX>cx+3)return
 const bob=Math.round(sin(time*4+i)*1.5)
 px(cx+Math.floor((4-coinW)/2),32+bob,coinW,5,'#f7c244')
 if(coinW>2)px(cx+1,33+bob,1,3,'#fff7d6')
})
// Crisp custom 10x11 pixel platformer hero sprite
const spr=[
 '0011111000','0111111110','0022232000','0222232200','0022222200',
 '0044544000','0444544400','0044444000','0066066000','0660006600'
]
const pal={'1':'#eb4d3d','2':'#ffd2a6','3':'#1c1726','4':'#3d78d8','5':'#f7c244','6':'#523228'}
const stepOff=Math.floor(time*10)%2
spr.forEach((row,ry)=>{
 for(let rx=0;rx<row.length;rx++){
  const ch=row[rx];if(ch==='0')continue
  const foot=(ry>=8&&jumpWave<.2)?(rx<5?stepOff:-stepOff):0
  px(Math.round(heroX)+rx-5,heroY+ry+foot,1,1,pal[ch])
 }
})
// Floating "+100" pixel score popup
if(heroX>56){
 const popY=Math.max(20,30-Math.round((heroX-56)*.4))
 text('+100',366,popY*P6,16,'#ffe37d','Menlo',800)
}
// Classic arcade top HUD bar
px(0,0,160,8,'#130d24');px(0,8,160,1,'#4d3678')
const scVal=String(1200+Math.floor(u*3200)).padStart(6,'0')
c.textAlign='left';c.fillStyle='#fff4dc';c.font='800 16px "Menlo"'
c.fillText('SCORE '+scVal,30,32)
c.fillStyle='#f7c244';c.fillText('WORLD 1-1',420,32)
c.fillStyle='#73d7ff';c.fillText('8-BIT MODE',812,32);c.textAlign='center'
// Three pixel hearts in HUD
for(let h=0;h<3;h++){
 const hx=112+h*6
 px(hx,3,2,2,'#eb4d3d');px(hx+3,3,2,2,'#eb4d3d');px(hx+1,4,3,2,'#eb4d3d');px(hx+2,6,1,1,'#eb4d3d')
}
```

### K29 · 蓝图

```json
{"parts":["brush","paper"],"events":["普鲁士蓝工程网格与标准图框展开","等距三层机械组件沿纵轴精确爆炸拆解","直径尺寸标注与技术图签完成工程制图"]}
```

```js
bg('#102c63')
// Dual-density cyanotype technical grid
grid(24,'rgba(155,196,255,.11)')
for(let x=0;x<=960;x+=96)line(x,0,x,540,'rgba(175,212,255,.22)',1.2)
for(let y=0;y<=540;y+=96)line(0,y,960,y,'rgba(175,212,255,.22)',1.2)
// Technical drawing sheet frame & margin ticks
frameBox(28,24,904,492,'rgba(226,240,255,.78)',2)
frameBox(34,30,892,480,'rgba(175,212,255,.32)',1)
// Center vertical datum axis (Z-AXIS)
c.save();c.setLineDash([12,6,3,6]);line(460,54,460,486,'rgba(128,220,255,.55)',1.4);c.setLineDash([]);c.restore()
// Isometric cylinder / ring helper
function isoEll(cx,cy,rx,ry,col,w=2,fill=null){
 c.save();c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,pi*2)
 if(fill){c.fillStyle=fill;c.fill()}
 c.strokeStyle=col;c.lineWidth=w;c.stroke();c.restore()
}
function isoPart(cx,cy,rx,h,fillTop,col='#eef6ff'){
 const ry=rx*.46
 c.save();c.beginPath();c.ellipse(cx,cy+h,rx,ry,0,0,pi)
 c.lineTo(cx-rx,cy);c.ellipse(cx,cy,rx,ry,0,pi,0,true);c.closePath()
 c.fillStyle='rgba(12,34,78,.72)';c.fill();c.strokeStyle=col;c.lineWidth=2;c.stroke();c.restore()
 isoEll(cx,cy,rx,ry,col,2.2,fillTop)
 line(cx-rx,cy,cx-rx,cy+h,col,2);line(cx+rx,cy,cx+rx,cy+h,col,2)
}
const exp=phase(.3,2.8),d1=exp*58,d2=exp*68
// Bottom mounting flange with 4 radial bolt holes
isoPart(460,318+d1*.45,168,26,'rgba(44,98,186,.35)')
isoEll(460,318+d1*.45,98,45,'rgba(195,225,255,.7)',1.5)
for(let i=0;i<4;i++){
 const a=i*pi/2+pi/4
 isoEll(460+cos(a)*134,318+d1*.45+sin(a)*61,12,5.5,'#93d9ff',1.5)
}
// Vertical exploded assembly guide lines
c.save();c.setLineDash([4,5])
for(const sx of [-112,112])line(460+sx,146-d2*.4,460+sx,318+d1*.45,'rgba(148,216,255,.55)',1.2)
c.setLineDash([]);c.restore()
// Middle precision rotary turbine core
isoPart(460,248,118,34,'rgba(72,138,230,.38)','#9ce2ff')
for(let i=0;i<12;i++){
 const a=i*pi/6+time*.45
 line(460+cos(a)*54,248+sin(a)*25,460+cos(a)*106,248+sin(a)*49,'rgba(220,242,255,.72)',1.4)
}
isoEll(460,248,46,21,'#ffffff',2)
// Upper optical housing cap
isoPart(460,168-d2*.45,132,20,'rgba(48,108,200,.42)')
isoEll(460,168-d2*.45,74,34,'#7ce0ff',2)
// Precision dimension callouts & leader arrows
const dimP=phase(1.4,3.2)
c.save();c.globalAlpha=dimP
// Diameter callout (right upper)
line(592,168-d2*.45,672,114,'#8ae2ff',1.6);line(672,114,832,114,'#8ae2ff',1.6)
dot(592,168-d2*.45,4,'#8ae2ff')
c.textAlign='left';c.fillStyle='#ffffff';c.font='700 20px "Menlo"';c.fillText('Ø 360.0 mm',678,106)
c.fillStyle='#8ae2ff';c.font='600 11px "Menlo"';c.fillText('UPPER HOUSING · ISO-A',678,130)
// Exploded gap height bracket (left)
line(242,168-d2*.45,242,318+d1*.45,'#eef6ff',1.5)
line(232,168-d2*.45,254,168-d2*.45,'#eef6ff',1.5);line(232,318+d1*.45,254,318+d1*.45,'#eef6ff',1.5)
c.fillStyle='#ffffff';c.font='700 15px "Menlo"';c.fillText('H 148',172,248)
// Core rotor callout (right mid)
line(578,248,668,248,'#eef6ff',1.5);dot(578,248,4,'#ffffff')
c.fillStyle='#eef6ff';c.font='700 15px "Menlo"';c.fillText('ROTOR CORE · 12T',678,253)
c.restore()
// Engineering title block (bottom right)
box(660,418,266,92,'rgba(12,34,78,.86)')
frameBox(660,418,266,92,'rgba(226,240,255,.78)',1.6)
line(660,452,926,452,'rgba(175,212,255,.45)',1.2)
line(796,452,796,510,'rgba(175,212,255,.45)',1.2)
c.textAlign='left';c.fillStyle='#ffffff';c.font='800 15px "PingFang SC"'
c.fillText('等距结构蓝图 · K29',676,441)
c.fillStyle='#9ad8ff';c.font='600 11px "Menlo"'
c.fillText('SCALE  1:10',676,474);c.fillText('PROJ   ISO-30',676,496)
c.fillText('REV    04',810,474);c.fillText('TOL   ±0.02',810,496)
c.textAlign='center'
```

### K30 · 说明书线稿

```json
{"parts":["brush","paper"],"events":["极简黑白零件清单与六角扳手清晰列阵","虚线对齐指引与组件落槽咬合发出咔嗒提示","成品线稿与满意小人定格宜家式三步指南"]}
```

```js
bg('#faf9f4')
const inkC='#191c22',redA='#e5432b'
// Clean manual header strip
line(44,74,916,74,inkC,2.2)
c.textAlign='left';c.fillStyle=inkC;c.font='900 24px "Helvetica Neue","PingFang SC"'
c.fillText('K30  ASSEMBLY MANUAL · 组装说明',46,56)
// Minimal hex-key wrench icon in top-right header
path('M828 42H878L888 52V62H880V54L874 48H828Z',inkC,2.2)
c.font='800 14px "Menlo"';c.fillText('×1',896,58);c.textAlign='center'
// Three numbered instructional panels
const cols=[44,344,644],pw=272,ph=414,py=92
const p1=phase(0,1.2),p2=phase(1.1,3.0),p3=phase(2.8,4.1)
cols.forEach((px,i)=>{
 frameBox(px,py,pw,ph,inkC,2)
 // Bold step circle badge
 dot(px+30,py+30,17,inkC)
 text(String(i+1),px+30,py+37,19,'#faf9f4','Helvetica Neue',800)
})
// STEP 1: Parts inventory checklist (panel 1)
c.save();c.globalAlpha=p1
// Tabletop isometric slab
path('M98 206L180 168L262 206L180 244Z','#fff',0)
path('M98 206L180 168L262 206L180 244Z',inkC,2.4)
path('M98 206v14l82 38l82 -38v-14',inkC,2.4)
// 4 legs lined up neatly + quantity label
for(let i=0;i<4;i++){
 const lx=94+i*30
 frameBox(lx,294,10,96,inkC,2.2)
}
c.textAlign='left';c.fillStyle=inkC;c.font='800 22px "Menlo"';c.fillText('×4',226,352)
// 4 dowels & screws
for(let i=0;i<4;i++){dot(100+i*28,434,5,inkC);line(100+i*28,439,100+i*28,456,inkC,2.4)}
c.fillText('×4',226,452);c.textAlign='center';c.restore()
// STEP 2: Active guided assembly with dashed alignment & snap ticks (panel 2)
c.save();c.globalAlpha=Math.max(.2,phase(.8,1.5))
const drop=(1-p2)*58
// Isometric tabletop dropping down onto legs
local(480,224-drop,0,()=>{
 path('M-82 0L0 -38L82 0L0 38Z','#faf9f4')
 path('M-82 0L0 -38L82 0L0 38Z',inkC,2.4)
 path('M-82 0v14l82 38l82 -38v-14',inkC,2.4)
})
// Dashed vertical alignment paths
c.save();c.setLineDash([5,5])
for(const lx of [424,536])line(lx,244-drop,lx,320,inkC,1.6)
c.setLineDash([]);c.restore()
// Legs standing ready below
for(const lx of [420,532])frameBox(lx,320,10,96,inkC,2.2)
for(const lx of [456,496])frameBox(lx,336,10,88,inkC,2)
// Bold red action downward arrow
const ay=142+sin(time*5)*6*(1-p2)
line(480,ay,480,ay+34,redA,3.5)
path(`M470 ${ay+24}L480 ${ay+38}L490 ${ay+24}`,redA,3.5)
// Radial SNAP ticks when locked
if(p2>.86){
 const sp=(p2-.86)/.14
 burst(425,318,8,10,10*sp,redA,2.4,0)
 burst(537,318,8,10,10*sp,redA,2.4,0)
 box(442,442,76,26,redA,4);text('CLICK!',480,460,13,'#fff','Menlo',800)
}
c.restore()
// STEP 3: Completed isometric stool + happy minimalist manual figure (panel 3)
c.save();c.globalAlpha=Math.max(.2,p3)
// Assembled isometric stool
local(780,248,0,()=>{
 path('M-68 0L0 -32L68 0L0 32Z','#faf9f4')
 path('M-68 0L0 -32L68 0L0 32Z',inkC,2.4)
 path('M-68 0v12l68 32l68 -32v-12',inkC,2.4)
 line(-52,24,-52,112,inkC,3);line(52,24,52,112,inkC,3)
 line(-16,38,-16,124,inkC,3);line(16,38,16,124,inkC,3)
 line(-52,78,52,78,inkC,2.2)
})
// Minimalist IKEA-style friendly line mascot giving OK checkmark
local(726,412,0,()=>{
 ring(0,-24,18,inkC,2.4);dot(-6,-27,2.2,inkC);dot(6,-27,2.2,inkC)
 path('M-6 -18Q0 -12 6 -18',inkC,2)
 path('M-20 34Q-18 -2 0 -4Q18 -2 20 34Z',inkC,2.4)
})
// Crisp OK checkmark badge
dot(826,412,30,'#faf9f4');ring(826,412,30,inkC,2.6)
path('M812 412L822 423L842 400',redA,4)
c.restore()
```

### K31 · 平铺整理

```json
{"parts":["brush","paper"],"events":["俯拍工具箱散落器物向正交网格磁吸归位","相机镜头笔记耳机咖啡与色卡整齐排布","微距基准辅助线淡出定格强迫症级平铺"]}
```

```js
bg('#f1e7d7')
// Subtle overhead studio desk mat with stitched margin
box(32,26,896,488,'#f7f0e3',14)
c.save();c.strokeStyle='rgba(122,102,76,.22)';c.lineWidth=1.4;c.setLineDash([6,5])
c.beginPath();c.roundRect(42,36,876,468,10);c.stroke();c.setLineDash([]);c.restore()
// Helper to smoothly glide each tool from scattered tilt into razor-sharp 90° knolling
function knoll(tx,ty,sx,sy,ang,t0,t1,drawFn){
 const f=phase(t0,t1)
 const cx=sx+(tx-sx)*f,cy=sy+(ty-sy)*f,rot=ang*(1-f)
 local(cx,cy,rot,()=>{
  c.save();c.shadowColor='rgba(48,36,20,.16)';c.shadowBlur=12;c.shadowOffsetX=4;c.shadowOffsetY=6
  drawFn();c.restore()
 })
}
// Alignment guide hairlines visible while organizing, gently fading once locked
const guideA=Math.sin(phase(0,3.6)*pi)*.35
if(guideA>.01){
 c.save();c.globalAlpha=guideA
 for(const gx of [74,316,586,886])line(gx,52,gx,488,'#c95d3e',1)
 for(const gy of [64,254,474])line(56,gy,904,gy,'#c95d3e',1)
 c.restore()
}
// 1. Open Cream Sketchbook (top-left)
knoll(194,158,158,136,-.22,0,1.4,()=>{
 box(-114,-88,228,176,'#242934',8);c.shadowBlur=0
 box(-106,-80,102,160,'#fffaf0',3);box(4,-80,102,160,'#fbf4e4',3)
 line(0,-80,0,80,'rgba(36,41,52,.2)',2)
 for(let y=-58;y<=64;y+=16){line(-94,y,-18,y,'rgba(56,74,104,.16)',1);line(16,y,92,y,'rgba(56,74,104,.16)',1)}
 box(52,-80,10,168,'#e4533b',2)
})
// 2. Mirrorless Camera (top-center)
knoll(450,154,478,128,.26,.2,1.7,()=>{
 box(-96,-54,192,114,'#252932',12);c.shadowBlur=0
 box(-96,-54,192,30,'#d8dce3',8)
 box(-32,-68,64,22,'#252932',6)
 dot(-66,-40,9,'#e54b38');box(48,-46,28,12,'#8d95a3',4)
 dot(0,12,48,'#151820');ring(0,12,42,'#8891a0',4);dot(0,12,26,'#1f3a5c');dot(-8,4,7,'rgba(170,225,255,.65)')
})
// 3. Studio Headphones (top-right)
knoll(734,154,768,176,-.24,.4,1.9,()=>{
 c.strokeStyle='#242934';c.lineWidth=16;c.lineCap='round'
 c.beginPath();c.arc(0,18,74,pi,0);c.stroke();c.shadowBlur=0
 box(-86,-16,32,78,'#3a73b8',12);box(54,-16,32,78,'#3a73b8',12)
 box(-60,-10,14,66,'#1a1e26',6);box(46,-10,14,66,'#1a1e26',6)
})
// 4. Precision Yellow Aluminum Ruler (middle bar)
knoll(450,278,424,298,.12,.6,2.1,()=>{
 box(-114,-18,228,36,'#f6c449',4);c.shadowBlur=0
 for(let x=-102;x<=102;x+=12)line(x,-18,x,x%24===0?-2:-8,'#242934',1.5)
 text('CM 0 — 20',0,10,10,'#242934','Menlo',700)
})
// 5. Color Swatch Palette Cards (bottom-left)
knoll(194,374,166,396,.22,.8,2.3,()=>{
 const cols=['#e5533d','#f6c449','#356eb5','#449477']
 cols.forEach((col,i)=>{
  box(-108+i*56,-76,48,152,'#ffffff',5);c.shadowBlur=0
  box(-103+i*56,-71,38,112,col,3)
  box(-100+i*56,52,32,6,'#d0ccc2',2)
 })
})
// 6. Pocket Audio Recorder / Synth (bottom-center)
knoll(450,396,472,418,-.18,1.0,2.5,()=>{
 box(-114,-62,228,124,'#e8e4da',10);c.shadowBlur=0
 box(-98,-46,118,46,'#18202c',5)
 // Mini waveform bars on OLED
 for(let i=0;i<11;i++){const h=8+16*Math.abs(sin(time*2+i*.7));box(-88+i*10,-23-h/2,5,h,'#54e0b8',2)}
 for(let i=0;i<3;i++){dot(52+i*24,-24,9,'#242934');dot(52+i*24,-24,3,'#e5533d')}
 for(let i=0;i<8;i++)box(-98+i*25,16,18,32,i===0?'#e5533d':'#ffffff',4)
})
// 7. Ceramic Espresso Cup + Parallel Stylus & SSD (bottom-right)
knoll(676,348,696,332,.18,1.2,2.7,()=>{
 dot(0,0,58,'#ffffff');c.shadowBlur=0
 dot(0,0,42,'#ebe5d9');dot(0,0,34,'#4d2e1b');ring(0,0,28,'rgba(218,166,110,.4)',3)
 box(38,-8,22,16,'#ffffff',6)
})
knoll(816,356,842,388,-.3,1.4,2.9,()=>{
 // Twin aligned pens + compact SSD
 box(-40,-68,14,136,'#242934',7);c.shadowBlur=0;box(-40,-68,14,28,'#e5533d',4)
 box(-16,-68,14,136,'#356eb5',7);box(-16,-68,14,28,'#f6c449',4)
 box(12,-42,46,84,'#2b313d',8);box(22,-26,26,8,'#6c7689',3);dot(35,24,4,'#44d692')
})
// Crisp bottom-right minimal label
box(664,448,204,28,'#242934',6)
text('K31 · KNOLLING DESK',766,467,11,'#fbf7ee','Menlo',700)
```

### K32 · 积木

```json
{"parts":["brush","paper","extras"],"events":["等距底板与四色乐高积木自上而下依次落槽","立体圆柱凸点与柔和投影构筑模块化系统","塔楼信标封顶完成积木架构拼装"]}
```

```js
bg('#e2edf9')
// Subtle isometric drafting grid on studio floor
c.save();c.strokeStyle='rgba(72,112,162,.12)';c.lineWidth=1
for(let i=-12;i<=12;i++){
 line(480+i*44-320,270-160,480+i*44+320,270+160,'rgba(72,112,162,.1)',1)
 line(480+i*44+320,270-160,480+i*44-320,270+160,'rgba(72,112,162,.1)',1)
}
c.restore()
// Isometric projection helper (unit grid -> 2D screen)
const UX=36,UY=18,UZ=24
function isoPt(gx,gy,gz){return [480+(gx-gy)*UX,382+(gx+gy)*UY-gz*UZ]}
// Tactile 3D isometric LEGO brick with cylindrical studs
function lego(gx,gy,gz,w,d,h,cTop,cLeft,cRight){
 const p00=isoPt(gx,gy,gz),p10=isoPt(gx+w,gy,gz),p11=isoPt(gx+w,gy+d,gz),p01=isoPt(gx,gy+d,gz)
 const t00=isoPt(gx,gy,gz+h),t10=isoPt(gx+w,gy,gz+h),t11=isoPt(gx+w,gy+d,gz+h),t01=isoPt(gx,gy+d,gz+h)
 // Left shaded face (y = gy+d)
 path(`M${p01[0]} ${p01[1]}L${p11[0]} ${p11[1]}L${t11[0]} ${t11[1]}L${t01[0]} ${t01[1]}Z`,cLeft)
 // Right shaded face (x = gx+w)
 path(`M${p10[0]} ${p10[1]}L${p11[0]} ${p11[1]}L${t11[0]} ${t11[1]}L${t10[0]} ${t10[1]}Z`,cRight)
 // Top face
 path(`M${t00[0]} ${t00[1]}L${t10[0]} ${t10[1]}L${t11[0]} ${t11[1]}L${t01[0]} ${t01[1]}Z`,cTop)
 // Crisp bevel highlight along front top edges
 line(t01[0],t01[1],t11[0],t11[1],'rgba(255,255,255,.35)',1.2)
 line(t10[0],t10[1],t11[0],t11[1],'rgba(255,255,255,.22)',1.2)
 // Cylindrical LEGO studs on top face
 for(let sx=0;sx<w;sx++){
  for(let sy=0;sy<d;sy++){
   const [cx,cy]=isoPt(gx+sx+.5,gy+sy+.5,gz+h)
   c.save()
   c.fillStyle=cLeft;c.beginPath();c.ellipse(cx,cy,13,6.5,0,0,pi*2);c.fill()
   c.fillStyle=cRight;c.fillRect(cx-13,cy-7,26,7)
   c.fillStyle=cTop;c.beginPath();c.ellipse(cx,cy-7,13,6.5,0,0,pi*2);c.fill()
   c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=1.2
   c.beginPath();c.ellipse(cx,cy-7,11,5,0,pi*1.1,pi*1.9);c.stroke()
   c.restore()
  }
 }
}
// Base shadow plate
const [bx,by]=isoPt(0,0,0)
path(`M${bx} ${by+12}L${bx+UX*4.4} ${by+UY*4.4+12}L${bx} ${by+UY*8.8+12}L${bx-UX*4.4} ${by+UY*4.4+12}Z`,'rgba(32,56,92,.14)')
// Modular 4-layer brick architecture dropping in back-to-front painter order
const cols={
 red:['#f05742','#cf3b29','#a82a1c'],
 yel:['#fbd04c','#e2b128','#be8f16'],
 blu:['#3e7dd4','#2a61b0','#1d4887'],
 grn:['#3da67a','#2b8760','#1d6949'],
 wht:['#ffffff','#e5e8ef','#c8cedb'],
}
const stack=[
 // Layer 0: Baseplates
 {x:-2,y:-2,z:0,w:4,d:4,h:.7,c:cols.wht,t0:0},
 // Layer 1: Foundation pillars
 {x:-2,y:-2,z:.7,w:2,d:2,h:1.4,c:cols.blu,t0:.4},
 {x:0,y:-2,z:.7,w:2,d:2,h:1.4,c:cols.grn,t0:.75},
 {x:-2,y:0,z:.7,w:2,d:2,h:1.4,c:cols.red,t0:1.1},
 {x:0,y:0,z:.7,w:2,d:2,h:1.4,c:cols.yel,t0:1.45},
 // Layer 2: Interlocking cross bridge (back-to-front order)
 {x:-1,y:-2,z:2.1,w:2,d:1,h:1.3,c:cols.red,t0:1.95},
 {x:-2,y:-1,z:2.1,w:4,d:2,h:1.3,c:cols.yel,t0:2.25},
 // Layer 3: Upper core & beacon
 {x:-1,y:-1,z:3.4,w:2,d:2,h:1.4,c:cols.blu,t0:2.65},
 {x:-1,y:-1,z:4.8,w:1,d:1,h:1.2,c:cols.red,t0:3.1},
]
stack.forEach(b=>{
 const f=phase(b.t0,b.t0+.75)
 if(f<=.01)return
 const drop=(1-f)*(1-f)*11
 lego(b.x,b.y,b.z+drop,b.w,b.d,b.h,b.c[0],b.c[1],b.c[2])
})
// Top editorial header & layer progress pips
c.textAlign='left';c.fillStyle='#192842';c.font='800 24px "PingFang SC"'
c.fillText('模块化积木系统 · K32',48,54)
c.fillStyle='#526b8f';c.font='700 11px "Menlo"'
c.fillText('MODULAR BRICK ARCHITECTURE · 9 UNITS',48,74)
for(let i=0;i<4;i++){
 const on=phase(i*.85,.8+i*.85)>.6
 box(744+i*42,40,32,24,on?[cols.wht[0],cols.blu[0],cols.yel[0],cols.red[0]][i]:'#cddbeb',6)
 frameBox(744+i*42,40,32,24,'rgba(25,40,66,.22)',1.2)
 text('L'+(i+1),760+i*42,56,10,on&&(i===1||i===3)?'#fff':'#192842','Menlo',800)
}
c.textAlign='center'
```

### K33 · 地铁图

```json
{"parts":["brush","paper"],"events":["四色八向地铁路网按几何折角依次延展","双环换乘枢纽与站点标注清晰亮起","实时列车胶囊沿主干线平稳穿梭运行"]}
```

```js
bg('#faf4e2')
// Subtle transit zone rings & map grid
grid(48,'rgba(116,104,78,.07)')
ring(480,270,138,'rgba(116,104,78,.12)',1.5)
ring(480,270,256,'rgba(116,104,78,.1)',1.5)
// Polyline progressive drawer (pure Canvas, zero DOM dependency)
function drawRoute(pts,prog,col,w=11){
 let total=0
 const segs=[]
 for(let i=1;i<pts.length;i++){
  const dx=pts[i][0]-pts[i-1][0],dy=pts[i][1]-pts[i-1][1],len=Math.hypot(dx,dy)
  segs.push({a:pts[i-1],b:pts[i],len});total+=len
 }
 let rem=total*clamp(prog),tip=pts[0]
 c.save();c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round'
 c.beginPath();c.moveTo(pts[0][0],pts[0][1])
 for(const sg of segs){
  if(rem<=0)break
  if(rem>=sg.len){c.lineTo(sg.b[0],sg.b[1]);tip=sg.b;rem-=sg.len}
  else{const t=rem/sg.len;tip=[sg.a[0]+(sg.b[0]-sg.a[0])*t,sg.a[1]+(sg.b[1]-sg.a[1])*t];c.lineTo(tip[0],tip[1]);rem=0}
 }
 c.stroke();c.restore();return tip
}
function sampleRoute(pts,f){
 let total=0;const segs=[]
 for(let i=1;i<pts.length;i++){const len=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);segs.push({a:pts[i-1],b:pts[i],len});total+=len}
 let rem=total*clamp(f)
 for(const sg of segs){if(rem<=sg.len){const t=rem/sg.len;return [sg.a[0]+(sg.b[0]-sg.a[0])*t,sg.a[1]+(sg.b[1]-sg.a[1])*t]}rem-=sg.len}
 return pts[pts.length-1]
}
// 4 octilinear Vignelli-style transit lines
const r1=[[84,394],[288,394],[444,238],[686,238],[876,238]]
const r2=[[216,96],[216,258],[376,418],[646,418],[766,298],[876,298]]
const r3=[[346,126],[566,126],[686,238],[686,356],[546,474]]
const r4=[[120,238],[444,238],[566,126],[836,126]]
drawRoute(r4,phase(.6,2.3),'#eda928',9)
drawRoute(r3,phase(.4,2.2),'#2f966a',9)
drawRoute(r2,phase(.2,2.0),'#2a68b8',11)
drawRoute(r1,phase(0,1.8),'#e5483a',11)
// Regular stations + prominent double-ring transfer hubs
const hubs=[
 {x:288,y:394,n:'起点枢纽',t0:.7,hub:true,dy:28},
 {x:444,y:238,n:'中心换乘站',t0:1.2,hub:true,dy:-28},
 {x:686,y:238,n:'研发东站',t0:1.6,hub:true,dy:-28},
 {x:566,y:126,n:'北环广场',t0:1.4,hub:true,dy:-24},
 {x:376,y:418,n:'南岸公园',t0:1.3,hub:false,dy:26},
 {x:646,y:418,n:'创意园区',t0:1.8,hub:false,dy:26},
 {x:876,y:238,n:'终点站',t0:2.1,hub:true,dy:-26},
]
hubs.forEach(h=>{
 const f=phase(h.t0,h.t0+.55)
 c.save();c.globalAlpha=f
 if(h.hub){
  dot(h.x,h.y,13,'#1a2232');dot(h.x,h.y,8.5,'#faf4e2');dot(h.x,h.y,4,'#1a2232')
 }else{
  dot(h.x,h.y,8,'#1a2232');dot(h.x,h.y,4.5,'#faf4e2')
 }
 text(h.n,h.x,h.y+h.dy,13,'#1a2232','PingFang SC',800)
 c.restore()
})
// Animated live train capsules gliding along Line 1 and Line 2
const t1=sampleRoute(r1,(time*.24)%1),t2=sampleRoute(r2,((time*.2)+.35)%1)
dot(t1[0],t1[1],10,'#ffffff');ring(t1[0],t1[1],10,'#e5483a',4)
dot(t2[0],t2[1],9,'#ffffff');ring(t2[0],t2[1],9,'#2a68b8',3.5)
// Crisp Vignelli transit legend box (top-left)
box(42,36,246,124,'#192232',10)
c.textAlign='left';c.fillStyle='#faf4e2';c.font='800 16px "PingFang SC"'
c.fillText('地铁线路图 · METRO MAP',60,64)
const leg=[['M1 主干线','#e5483a'],['M2 纵贯线','#2a68b8'],['M3 环城线','#2f966a'],['M4 快线','#eda928']]
leg.forEach(([nm,col],i)=>{
 const lx=60+(i%2)*114,ly=94+Math.floor(i/2)*32
 box(lx,ly-9,22,8,col,4)
 c.fillStyle='#d8dfea';c.font='700 12px "PingFang SC"';c.fillText(nm,lx+28,ly)
})
c.textAlign='center'
```

### K34 · 赛博霓虹

```json
{"parts":["brush","paper"],"events":["切片落日与电光洋红青色晕光点亮夜空","赛博摩天楼群与霓虹竖牌映出都市剪影","透视激光网格滚动伴悬浮霓虹车疾驰"]}
```

```js
bg(grad('#09091a','#1a0d30',376))
// Atmospheric cyber bloom behind horizon
shade(480,224,290,'#d91e88')
shade(480,250,180,'#22d6ff')
// Retro-futuristic sliced synthwave sun
const sunP=phase(0,1.2)
c.save();c.beginPath();c.arc(480,218,128*sunP,0,pi*2);c.clip()
const sg=c.createLinearGradient(0,90,0,346)
sg.addColorStop(0,'#ffe169');sg.addColorStop(.52,'#ff4f87');sg.addColorStop(1,'#8a1c7c')
box(340,80,280,280,sg)
// Horizontal scanline slices across lower sun
for(let i=0;i<6;i++)box(340,228+i*19,280,4+i*1.8,'#130b26')
c.restore()
// Distant silhouetted cyber megacity skyline with lit neon windows
const bldgs=[
 [24,136,56],[86,184,64],[158,122,48],[214,226,58],[280,148,54],
 [636,162,56],[700,238,62],[770,142,52],[828,196,60],[894,126,54]
]
bldgs.forEach(([bx,bh,bw],i)=>{
 box(bx,376-bh,bw,bh,'#0b0c1e')
 frameBox(bx,376-bh,bw,bh,i%2?'rgba(34,229,255,.35)':'rgba(255,46,151,.35)',1.2)
 // Lit cyber window grid
 for(let wy=376-bh+14;wy<362;wy+=16){
  for(let wx=bx+8;wx<bx+bw-10;wx+=14){
   if(rand(wx*13+wy*7)>.42)box(wx,wy,7,8,rand(wx+wy)>.5?'#2ef2ff':'#ff46a6',1)
  }
 }
})
// Glowing vertical neon signboards on hero skyscrapers
function neonSign(x,y,h,txt,col){
 c.save();c.shadowColor=col;c.shadowBlur=18
 box(x,y,26,h,'#0d0a20',4);frameBox(x,y,26,h,col,2)
 c.fillStyle=col;c.font='800 12px "Menlo"';c.textAlign='center'
 Array.from(txt).forEach((ch,i)=>c.fillText(ch,x+13,y+19+i*16))
 c.restore()
}
neonSign(230,174,88,'NEO9','#2ef2ff')
neonSign(716,156,88,'2099','#ff3da5')
// Perspective receding neon laser grid floor (y = 376..540)
box(0,376,960,164,'#0a081a')
c.save();c.shadowColor='#ff2e97';c.shadowBlur=12
line(0,376,960,376,'#ff54b8',3)
// Perspective radial floor lines
for(let i=-9;i<=9;i++)line(480+i*42,376,480+i*188,540,'rgba(217,38,169,.55)',1.5)
// Scrolling horizontal depth lines
for(let j=0;j<9;j++){
 const p=((j/9)+(time*.45)%1)%1,yy=376+p*p*164
 line(0,yy,960,yy,'rgba(46,242,255,'+(.22+p*.7)+')',1+p*1.6)
}
c.restore()
// Sleek glowing hover-car streaking across horizon highway
const cx=110+((time*165)%860)
c.save();c.shadowColor='#2ef2ff';c.shadowBlur=16
line(cx-190,372,cx-48,372,'#ff3da5',4)
line(cx-140,366,cx-36,366,'#2ef2ff',3)
path(`M${cx-52} 374L${cx-32} 354H${cx+24}L${cx+56} 366V374Z`,'#161b3a')
path(`M${cx-52} 374L${cx-32} 354H${cx+24}L${cx+56} 366V374Z`,'#2ef2ff',2)
dot(cx+46,368,5,'#fff2a6');dot(cx-48,368,5,'#ff3da5')
c.restore()
// Crisp top-left synth HUD badge
c.save();c.shadowColor='#2ef2ff';c.shadowBlur=10
box(42,36,216,38,'rgba(12,11,32,.86)',6);frameBox(42,36,216,38,'#2ef2ff',1.5)
text('K34 · CYBER NEON',150,60,13,'#2ef2ff','Menlo',800);c.restore()
```

### K35 · 旧学院风

```json
{"parts":["brush","paper"],"events":["暗胡桃木书案上的泛黄羊皮古卷平展开页","左页古典衬线手稿与火漆印章渐次浮现","右页黄铜星盘蚀刻随微弱烛光缓缓旋动"]}
```

```js
bg('#36281c')
// Subtle warm candlelight vignette over walnut desk
shade(480,260,440,'#5d4329')
const openP=phase(0,1.2)
// Open antique parchment folio spread with center spine shadow
local(480,274,0,()=>{
 c.save();c.scale(.92+.08*openP,.92+.08*openP)
 c.shadowColor='rgba(14,8,4,.52)';c.shadowBlur=28;c.shadowOffsetY=12
 box(-378,-212,756,424,'#4f3622',8);c.shadowBlur=0
 // Left & right aged parchment pages
 box(-362,-198,362,396,'#e9d9b4',3)
 box(0,-198,362,396,'#e3d0a6',3)
 // Deep spine crease gradient
 const sp=c.createLinearGradient(-28,0,28,0)
 sp.addColorStop(0,'rgba(72,48,24,0)');sp.addColorStop(.5,'rgba(56,36,16,.38)');sp.addColorStop(1,'rgba(72,48,24,0)')
 box(-28,-198,56,396,sp)
 // Double copperplate borders on both pages
 for(const px of [-342,20]){
  frameBox(px,-178,322,356,'rgba(78,52,28,.55)',1.5)
  frameBox(px+6,-172,310,344,'rgba(78,52,28,.28)',1)
 }
 // Crimson silk bookmark ribbon draped at bottom
 path('M-8 198V238L4 226L16 238V198Z','#8e2126')
 // LEFT PAGE: Classical serif title, drop-cap & manuscript lines
 const pTxt=phase(.5,2.2)
 c.save();c.globalAlpha=pTxt
 text('ANNALES · MDCCCXCIV',-181,-134,13,'#6b4c2d','Georgia',700)
 line(-296,-122,-66,-122,'rgba(78,52,28,.45)',1.2)
 text('Historia',-181,-78,40,'#2c1e12','Georgia',700)
 // Illuminated crimson drop-cap initial box
 box(-316,-44,54,54,'#8b2429',3);frameBox(-312,-40,46,46,'#e9d9b4',1.2)
 text('A',-289,-4,36,'#f6ead0','Georgia',700)
 // Classical manuscript text columns
 body(-248,-40,186,5,'rgba(56,38,22,.65)')
 body(-316,28,254,7,'rgba(56,38,22,.56)')
 // Embossed crimson wax seal stamp (bottom-left of left page)
 local(-256,134,0,()=>{
  c.shadowColor='rgba(44,14,10,.35)';c.shadowBlur=8;c.shadowOffsetY=4
  dot(0,0,26,'#96252a');c.shadowBlur=0
  ring(0,0,19,'#c8544b',1.6);text('IV',0,6,14,'#f3dfc1','Georgia',700)
 })
 c.textAlign='left';c.fillStyle='#5c4026';c.font='italic 13px "Georgia"'
 c.fillText('Folio XXXV · Archival',-216,139);c.textAlign='center'
 c.restore()
 // RIGHT PAGE: Rotating antique astronomical astrolabe engraving
 const pAst=phase(.9,2.8)
 local(181,-18,0,()=>{
  c.save();c.globalAlpha=pAst
  ring(0,0,112,'#3b2817',2.2);ring(0,0,98,'rgba(59,40,23,.55)',1.2)
  burst(0,0,36,100,12,'#3b2817',1.4,0)
  // Rotating celestial inner rings & pointer
  local(0,0,time*.24,()=>{
   ring(0,0,74,'#7a4c22',1.8)
   c.beginPath();c.ellipse(0,0,74,34,.5,0,pi*2);c.strokeStyle='#3b2817';c.lineWidth=1.4;c.stroke()
   c.beginPath();c.ellipse(0,0,74,34,-.5,0,pi*2);c.stroke()
   line(-96,0,96,0,'#8b2429',1.8);dot(74,0,5,'#8b2429')
  })
  dot(0,0,14,'#3b2817');dot(0,0,7,'#e3d0a6')
  c.restore()
 })
 // Moon phase engraving strip below astrolabe
 for(let i=0;i<5;i++){
  const mx=93+i*44,my=132
  dot(mx,my,12,'#3b2817')
  if(i===1)dot(mx+5,my,11,'#e3d0a6')
  if(i===2)dot(mx,my,10,'#e3d0a6')
  if(i===3)dot(mx-5,my,11,'#e3d0a6')
 }
 text('TABULA CAELESTIS',181,164,11,'#5c4026','Georgia',700)
 c.restore()
})
// Subtle copperplate crosshatching & antique parchment dust
hatch('#4a331918',.38,10)
noise(1800,'#52381c18')
```

### K36 · 丝网印刷

```json
{"parts":["brush","paper","extras"],"events":["红蓝黄三色丝网印版错位入画叠印混色","印版逐步校准保留克制手作微错位边缘","四角套准十字与网点颗粒完成海报定格"]}
```

```js
bg('#f7e7c6')
// Poster margin border & 4 corner printer registration crosshairs
frameBox(34,26,892,488,'rgba(36,28,38,.25)',1.2)
for(const rx of [58,902])for(const ry of [50,490]){
 ring(rx,ry,8,'#241c26',1.4);line(rx-13,ry,rx+13,ry,'#241c26',1.2);line(rx,ry-13,rx,ry+13,'#241c26',1.2)
}
// Three Risograph / Screenprint ink plates gliding toward intentional micro-misregistration
const lock=phase(.2,3.1)
const spread=(1-lock)*44+4.5,drift=sin(time*1.4)*1.8
const plates=[
 {col:'#f04b3e',dx:-spread+drift,dy:-spread*.55,rot:-.03*(1-lock)},
 {col:'#1f5ec2',dx:spread-drift,dy:spread*.48,rot:.03*(1-lock)},
 {col:'#f4bc2c',dx:drift*.7,dy:spread*.72,rot:.015*(1-lock)},
]
c.save()
c.globalCompositeOperation='multiply'
plates.forEach((pl,idx)=>{
 local(480+pl.dx,254+pl.dy,pl.rot,()=>{
  // Bold Bauhaus / Pop poster composition repeated across each ink plate
  if(idx===0){
   dot(-134,-54,112,pl.col)
   path('M-288 148L-108 -18L42 148Z',pl.col)
   box(88,-132,208,280,pl.col,8)
  }else if(idx===1){
   dot(-134,-54,112,pl.col)
   path('M-288 148L-42 148L142 -68L296 148Z',pl.col)
   ring(188,-16,74,pl.col,26)
  }else{
   dot(-120,-48,96,pl.col)
   for(let k=0;k<5;k++)box(-284+k*118,-138,44,286,pl.col,2)
  }
  // Overprinted bold Swiss poster headline
  text('RISO PRINT',0,20,76,pl.col,'Helvetica Neue',900)
 })
})
c.restore()
// Crisp halftone screenprint texture grain
halftone('rgba(46,32,52,.13)')
noise(1100,'#2b1e3412')
// Bottom ink plate color-separation swatch bar
const sw=[['PLATE 01 · CORAL','#f04b3e'],['PLATE 02 · COBALT','#1f5ec2'],['PLATE 03 · GOLD','#f4bc2c']]
sw.forEach(([nm,col],i)=>{
 const sx=116+i*256
 box(sx,466,24,18,col,3);frameBox(sx,466,24,18,'#241c26',1.2)
 c.textAlign='left';c.fillStyle='#241c26';c.font='800 11px "Menlo"';c.fillText(nm,sx+34,479)
})
c.textAlign='center'
```

### K37 · 哥特

```json
{"parts":["brush","paper"],"events":["暗紫绯红教堂穹顶与尖拱窗格冷峻立起","中央哥特玫瑰彩窗在暗夜中缓缓旋转","弯月暗鸦与微弱烛火烘托压迫诡谲氛围"]}
```

```js
bg(grad('#090511','#1c0b22'))
// Deep crimson & plum cathedral aura
shade(480,224,310,'#6e1435')
shade(480,204,150,'#a61f46')
// Pale high crescent moon & gliding dark ravens
dot(782,88,28,'#efe2cf');dot(794,82,25,'#0d0718')
bird(210+((time*54)%620),92+sin(time*2)*14,.62,'#190d22')
bird(640-((time*42)%560),128+cos(time*1.8)*12,.48,'#22112e')
// Soaring sharp Gothic spire silhouettes flanking frame
for(const sx of [56,904]){
 path(`M${sx-44} 540L${sx} 34L${sx+44} 540Z`,'#07040d')
 path(`M${sx-24} 540L${sx} 118L${sx+24} 540Z`,'#260e24',2)
}
// Three elongated pointed Gothic lancet arches
const archP=phase(0,1.5)
const arches=[{x:222,w:78,h:340},{x:480,w:116,h:412},{x:738,w:78,h:340}]
arches.forEach((ar,idx)=>{
 const topY=500-ar.h*archP
 const d=`M${ar.x-ar.w} 510V${topY+ar.w*1.15}Q${ar.x-ar.w} ${topY+ar.w*.3} ${ar.x} ${topY}Q${ar.x+ar.w} ${topY+ar.w*.3} ${ar.x+ar.w} ${topY+ar.w*1.15}V510Z`
 path(d,idx===1?'#1e0a1c':'#150819')
 path(d,idx===1?'#a32347':'#5c1b3b',idx===1?5:3.5)
 // Inner pointed stone tracery mullion
 const iw=ar.w*.68,it=topY+24
 path(`M${ar.x-iw} 504V${it+iw*1.1}Q${ar.x-iw} ${it+iw*.3} ${ar.x} ${it}Q${ar.x+iw} ${it+iw*.3} ${ar.x+iw} ${it+iw*1.1}V504`,'rgba(218,196,174,.28)',1.6)
 if(idx!==1){
  line(ar.x,it+12,ar.x,504,'rgba(163,35,71,.38)',1.6)
  dot(ar.x,topY+ar.w*.95,18,'#4d1432');ring(ar.x,topY+ar.w*.95,18,'#a32347',2)
 }
})
// Grand rotating stained-glass Gothic Rose Window inside central arch
const roseP=phase(.8,2.6)
local(480,236,time*.22,()=>{
 c.save();c.scale(roseP,roseP)
 dot(0,0,86,'#120618');ring(0,0,86,'#d8c2a8',3.5);ring(0,0,76,'#8f1c3d',3)
 // 12 stained-glass ruby & amethyst petals
 many(12,i=>local(0,0,i*pi/6,()=>{
  path('M0 -18Q16 -46 0 -72Q-16 -46 0 -18Z',i%2?'#a61d40':'#4b1963')
  path('M0 -18Q16 -46 0 -72Q-16 -46 0 -18Z','#0b0512',2)
  dot(0,-58,5,'#e3b254')
 }))
 dot(0,0,22,'#c92a4d');ring(0,0,22,'#e3b254',2.5);dot(0,0,9,'#f5e4c8')
 c.restore()
})
// Flickering elongated cathedral candles along bottom stone sill
box(0,498,960,42,'#07040d')
for(const cx of [146,348,612,814]){
 const fl=3*sin(time*11+cx)
 box(cx-6,446,12,56,'#d8cbb8',2)
 shade(cx,436,34,'#e87c35')
 path(`M${cx} ${422+fl}Q${cx+7} 436 ${cx} 445Q${cx-7} 436 ${cx} ${422+fl}Z`,'#ffe28a')
}
// Fine gothic engraving crosshatch & editorial title
hatch('#07030c55',-.48,11)
text('GOTHIC · 暗夜尖拱',480,524,13,'#cbb8a2','Georgia',700)
```

### K38 · 情景喜剧

```json
{"parts":["brush","paper"],"events":["经典客厅沙发挂画与落地灯平涂场景铺展","两位黄皮肤角色冷幽默眨眼与对话气泡切换","双人节奏一问一答定格复古动画情景喜剧"]}
```

```js
const inkK='#181c24'
// Mint-teal sitcom living room wall & terracotta carpet floor
bg('#8fd1bd')
box(0,384,960,156,'#c26552')
box(0,370,960,18,'#e5d6b8')
line(0,370,960,370,inkK,3);line(0,388,960,388,inkK,3)
// Classic slightly tilted framed sailboat painting on wall
local(480,148,-.035,()=>{
 box(-94,-58,188,116,'#8d5738',4);frameBox(-94,-58,188,116,inkK,3)
 box(-80,-44,160,88,'#a3d9f2');frameBox(-80,-44,160,88,inkK,2)
 box(-80,10,160,34,'#3c7bc4')
 path('M-34 12H36L20 26H-20Z','#c94c38');path('M-34 12H36L20 26H-20Z',inkK,2)
 path('M0 -30V12M2 -26L30 6H2Z','#fff8e6');path('M0 -30V12M2 -26L30 6H2Z',inkK,2)
})
// Left wooden side table + yellow pleated sitcom lampshade
box(76,306,96,94,'#9c5c3b',4);frameBox(76,306,96,94,inkK,3)
box(116,252,16,54,'#3b72ad',4);frameBox(116,252,16,54,inkK,2.5)
path('M82 254L98 188H150L166 254Z','#f6cf4e');path('M82 254L98 188H150L166 254Z',inkK,3)
// Potted living-room plant on right
path('M806 394L818 332H874L886 394Z','#d46e48');path('M806 394L818 332H874L886 394Z',inkK,3)
for(const a of [-.55,-.2,.2,.55])local(846,332,a,()=>{
 path('M0 0Q-14 -44 0 -86Q14 -44 0 0Z','#46996b');path('M0 0Q-14 -44 0 -86Q14 -44 0 0Z',inkK,2.5)
})
// Iconic chunky orange sitcom couch
box(204,244,552,166,'#e8663a',24)
c.strokeStyle=inkK;c.lineWidth=3.5;c.beginPath();c.roundRect(204,244,552,166,24);c.stroke()
// Seat cushion dividers & armrests
box(248,326,464,46,'#f27b4e',14)
c.beginPath();c.roundRect(248,326,464,46,14);c.stroke()
line(402,326,402,372,inkK,3);line(558,326,558,372,inkK,3)
box(188,284,54,126,'#d9552c',22);c.beginPath();c.roundRect(188,284,54,126,22);c.stroke()
box(718,284,54,126,'#d9552c',22);c.beginPath();c.roundRect(718,284,54,126,22);c.stroke()
// Flat-cel sitcom cartoon character helper (minimal deadpan animation)
function sitter(cx,cy,shirt,hair,flip,talking,mug){
 const blink=(time+flip*1.3)%3.1>2.96,nod=talking?sin(time*7)*.04:0
 local(cx,cy,nod,()=>{
  // Torso
  path('M-54 114Q-50 38 0 36Q50 38 54 114Z',shirt)
  path('M-54 114Q-50 38 0 36Q50 38 54 114Z',inkK,3)
  // Neck & classic flat yellow head
  box(-14,14,28,30,'#fbd24d',6);frameBox(-14,14,28,30,inkK,2.8)
  box(-38,-68,76,90,'#fbd24d',34)
  c.strokeStyle=inkK;c.lineWidth=3;c.beginPath();c.roundRect(-38,-68,76,90,34);c.stroke()
  // Distinct flat spiky/bob hair silhouette
  if(hair===0){
   path('M-38 -36L-44 -70L-22 -64L-10 -86L8 -66L28 -82L38 -52L36 -36Z','#3d291f')
   path('M-38 -36L-44 -70L-22 -64L-10 -86L8 -66L28 -82L38 -52L36 -36Z',inkK,2.8)
  }else{
   path('M-44 -18Q-48 -84 0 -84Q48 -84 44 -18Q28 -44 -28 -44Z','#4a6eb5')
   path('M-44 -18Q-48 -84 0 -84Q48 -84 44 -18Q28 -44 -28 -44Z',inkK,2.8)
  }
  // Oversized white sitcom eyes with pinpoint deadpan pupils
  const look=flip*4
  for(const ex of [-14,14]){
   dot(ex,-22,14,'#ffffff');ring(ex,-22,14,inkK,2.6)
   if(blink){line(ex-12,-22,ex+12,-22,inkK,3)}
   else{dot(ex+look,-22,3.5,inkK)}
  }
  // Minimal mouth (opens slightly while speaking)
  if(talking){
   dot(0,4,7,'#7d2727');ring(0,4,7,inkK,2.4)
  }else{
   path('M-12 6Q0 11 12 6',inkK,2.6)
  }
  // Small prop: coffee mug or TV remote
  if(mug){
   const lift=sin(time*1.6)>0.4?-10:0
   box(32,52+lift,24,26,'#fff8e6',4);frameBox(32,52+lift,24,26,inkK,2.5)
  }else{
   box(-56,64,26,12,'#2c3342',3);frameBox(-56,64,26,12,inkK,2.4)
  }
 })
}
const beat2=time>=2.7
sitter(368,260,'#457ec4',0,1,!beat2&&time>.4,true)
sitter(592,260,'#52a475',1,-1,beat2,false)
// Bold black-outlined comic dialogue bubble switching between beats
function bubble(bx,by,txt,tailDir,pop){
 local(bx,by,0,()=>{
  c.save();c.scale(pop,pop)
  const w=txt.length*22+42
  box(-w/2,-28,w,56,'#ffffff',20)
  c.strokeStyle=inkK;c.lineWidth=3;c.beginPath();c.roundRect(-w/2,-28,w,56,20);c.stroke()
  path(`M${tailDir*18} 26L${tailDir*34} 46L${tailDir*4} 26Z`,'#ffffff')
  line(tailDir*18,26,tailDir*34,46,inkK,3);line(tailDir*34,46,tailDir*4,26,inkK,3)
  text(txt,0,8,20,inkK,'PingFang SC',800)
  c.restore()
 })
}
if(!beat2){
 bubble(340,124,'几点了？',1,phase(.25,.6))
}else{
 bubble(618,124,'已经周末了！',-1,phase(2.7,3.05))
}
// Retro TV episode tag (top-left)
box(38,34,178,34,'#181c24',8);text('EP.04 · 客厅日常',127,56,14,'#fbd24d','PingFang SC',800)
```
