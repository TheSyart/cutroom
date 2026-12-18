# Cutroom 精制画廊动效 · O 经典电影画风上篇（O1–O33）

本分片存放 Cutroom 精制画廊动效的 O 系列经典电影画风上篇（`O1–O33`，涵盖 1927 默片、30–40 年代黑白与彩色转型、50 年代宽银幕与 1960 现代主义片头），包含 5 款 3D 实景（`O1`、`O5`、`O9`、`O21`、`O32`）与 28 款高精 2D/2.5D 电影画风源码。

### O1 · 翼

```json
{"parts":["solid"],"events":["一战双翼战机机身机位掠过琥珀云海","前方敌机翻滚缠斗、螺旋桨高速旋转","1927 正色片琥珀染片、片门抖动与竖向划痕浮现"]}
```

```js
scene.background=new T.Color(0xefe1c4)
scene.fog=new T.FogExp2(0xead9b7,.022)
key.color.set(0xfff1d0);key.intensity=3.4;key.position.set(-7,12,5)
const rim=new T.DirectionalLight(0xc99342,1.5);rim.position.set(8,3,-9);scene.add(rim)
const hero=new T.Group();group.add(hero)
const fuse=mesh(new T.BoxGeometry(.72,.68,4.6),0x4e3928,0,0,0,{roughness:.65,metalness:.18})
const nose=mesh(new T.CylinderGeometry(.32,.42,.85,18),0x30241a,0,.02,-2.65,{roughness:.35,metalness:.62});nose.rotation.x=pi/2
const uWing=mesh(new T.BoxGeometry(7.2,.11,1.28),0x6b5139,0,.92,-.55,{roughness:.72})
const lWing=mesh(new T.BoxGeometry(6.4,.11,1.18),0x5a432f,0,-.34,-.45,{roughness:.72})
const tailH=mesh(new T.BoxGeometry(2.3,.09,.78),0x523c2a,0,.18,2.15,{roughness:.7})
const tailV=mesh(new T.BoxGeometry(.1,1.05,.9),0x3b2a1c,0,.62,2.15,{roughness:.7})
const cock=mesh(new T.CylinderGeometry(.36,.36,.18,16),0x1a140f,0,.36,.45,{roughness:.5})
const gunL=mesh(new T.CylinderGeometry(.035,.035,1.25,10),0x1e1915,-.18,.45,-1.2,{roughness:.3,metalness:.75});gunL.rotation.x=pi/2
const gunR=mesh(new T.CylinderGeometry(.035,.035,1.25,10),0x1e1915,.18,.45,-1.2,{roughness:.3,metalness:.75});gunR.rotation.x=pi/2
hero.add(fuse,nose,uWing,lWing,tailH,tailV,cock,gunL,gunR)
for(const sx of [-2.4,-1.05,1.05,2.4])hero.add(mesh(new T.CylinderGeometry(.032,.032,1.28,8),0x251b13,sx,.29,-.5,{roughness:.5}))
for(const r of [-2.55,2.55])hero.add(mesh(new T.CylinderGeometry(.42,.42,.03,20),0x241911,r,.99,-.55,{roughness:.6}))
const prop=new T.Group();prop.position.set(0,.02,-3.12);hero.add(prop)
prop.add(mesh(new T.BoxGeometry(1.75,.11,.03),0x22170e,0,0,0,{roughness:.35}),mesh(new T.CylinderGeometry(.82,.82,.015,24),0xead9b5,0,0,-.02,{transparent:true,opacity:.22}))
const foe=new T.Group();group.add(foe)
foe.add(mesh(new T.BoxGeometry(.56,.52,3.4),0x2b2017,0,0,0,{roughness:.55}))
for(let k=0;k<3;k++)foe.add(mesh(new T.BoxGeometry(5.2-k*.4,.09,.82),0x1e1712,0,-.25+k*.52,-.3,{roughness:.65}))
foe.add(mesh(new T.BoxGeometry(1.7,.08,.58),0x241a13,0,.15,1.55))
const clouds=[]
for(let i=0;i<54;i++){
const s=1.4+rand(i*5)*2.4
const m=mesh(new T.SphereGeometry(s,14,12),i%3?0xfff3d8:0xf0dcb4,rand(i*7)*42-21,-5.5-rand(i*11)*5,rand(i*13)*52-34,{roughness:.96,metalness:0})
m.scale.set(1.8,.62,1.35);clouds.push(m)
}
return {scene,camera,update(t){
const s=t*params.speed,p=s/6
const weaveX=.035*sin(s*29),weaveY=.028*cos(s*23)
hero.rotation.z=.28*sin(s*1.25)+.08*cos(s*2.7)
hero.rotation.x=-.08+.06*sin(s*.9)
hero.position.y=.4*sin(s*1.1)
prop.rotation.z=s*48
foe.position.set(-2.6+5.4*ease(p)+sin(s*1.6)*1.4,1.35+cos(s*1.8)*.75,-12.5+sin(s*.9)*2.4)
foe.rotation.set(.12*sin(s*2),-.35+.5*ease(p),-.55*sin(s*1.4)-.2)
for(let i=0;i<clouds.length;i++){
clouds[i].position.z=((clouds[i].position.z+s*4.2+42)%64)-42
}
camera.position.set(2.15-ease(p)*.95+weaveX,1.32+.18*sin(s*1.8)+weaveY,2.85+ease(p)*1.8)
camera.lookAt(-.4+foe.position.x*.22,.35+foe.position.y*.22,-4.5)
}}
})
c.save()
const gf=Math.floor(time*24)
c.fillStyle='rgba(196,136,52,0.16)';c.fillRect(0,0,1920,1080)
const vig=c.createRadialGradient(960,540,360,960,540,1040)
vig.addColorStop(0,'rgba(28,25,23,0)');vig.addColorStop(1,'rgba(16,12,8,0.68)')
c.fillStyle=vig;c.fillRect(0,0,1920,1080)
for(let i=0;i<3;i++){
const sx=340+rand(i*19+gf)*1240+sin(time*11+i)*18
c.fillStyle=i===0?'rgba(255,244,210,0.34)':'rgba(24,18,12,0.32)'
c.fillRect(sx,0,1.6,1080)
}
for(let i=0;i<420;i++){
c.fillStyle=i%2?'rgba(255,245,215,0.2)':'rgba(24,18,12,0.22)'
c.fillRect(rand(i*13+gf)*1920,rand(i*29+gf)*1080,3,2)
}
c.fillStyle='#120e0a';c.fillRect(0,0,220,1080);c.fillRect(1700,0,220,1080)
c.strokeStyle='rgba(231,223,209,0.5)';c.lineWidth=2;c.strokeRect(244,28,1432,1024)
c.fillStyle='#e7dfd1';c.font='600 22px "Georgia"';c.textAlign='left';c.fillText('WINGS  ·  1927  ·  ORTHOCHROMATIC AMBER',274,78)
c.textAlign='right';c.fillText('REEL I · CAM-WING MOUNT',1646,78)
c.restore()
```

### O2 · 百老汇旋律

```json
{"parts":["brush","paper"],"events":["黑金装饰艺术放射光芒与阶梯台口展开","镀铬电容麦克风于舞台中央立起并折射银光","有声片声波自麦网层层荡开，百老汇标牌点亮"]}
```

```js
bg(grad('#111015','#1f1b18'))
const cx=480,cy=268,sway=.05*sin(time*1.3)
for(let i=0;i<24;i++){
const a=-pi+i*pi/23+sway*.6
local(cx,392,a,()=>{
const g=c.createLinearGradient(0,0,0,-460)
g.addColorStop(0,i%2?'#c9934244':'#e7dfd128');g.addColorStop(1,'#c9934200')
path('M0 0L-19 -460L19 -460Z',g)
})
}
for(const s of [-1,1]){
beam(cx+s*330,490,78,520,'#e7dfd118',pi+s*(.36+.14*sin(time*1.5+s)))
}
for(let k=0;k<5;k++){
const inset=44+k*36,topY=26+k*20
c.strokeStyle=k%2?'#c99342':'#e7dfd1bb';c.lineWidth=k===0?3.5:1.6
c.strokeRect(inset,topY,960-inset*2,514-topY)
}
for(const s of [-1,1]){
for(let j=0;j<4;j++){
const x=s<0?64+j*24:896-j*24-14
box(x,78+j*18,14,380-j*18,j%2?'#2c2621':'#3c3329')
line(x+(s<0?14:0),78+j*18,x+(s<0?14:0),458,'#c99342aa',1.5)
}
}
for(let j=0;j<6;j++){
const w=680-j*54,y=498-j*20
box(cx-w/2,y,w,19,j%2?'#241f1c':'#312922')
line(cx-w/2,y,cx+w/2,y,'#c99342',2.2)
line(cx-w/2+12,y+5,cx+w/2-12,y+5,'#e7dfd144',1)
}
for(let i=0;i<6;i++){
const f=(u*1.7+i/6)%1,r=62+f*238
c.save();c.globalAlpha=(1-f)*.72
ring(cx,222,r,i%2?'#e7dfd1':'#c99342',2.2-f*1.4)
ring(cx,222,r-8,'#c9934255',.9)
c.restore()
}
const rise=ease(phase(0,1.6))
local(cx,224+(1-rise)*48,0,()=>{
box(-14,88,28,118,'#26221e')
box(-6,88,12,118,'#c99342')
box(-46,196,92,14,'#e7dfd1',4);box(-36,186,72,10,'#c99342',3)
path('M-64 -4C-64 78 -36 106 0 106C36 106 64 78 64 -4','#c99342',5)
for(const s of [-1,1])dot(s*64,-4,8,'#e7dfd1')
const cg=c.createLinearGradient(-48,0,48,0)
cg.addColorStop(0,'#5c5852');cg.addColorStop(.32,'#f6efe2');cg.addColorStop(.55,'#9d9589');cg.addColorStop(.82,'#e7dfd1');cg.addColorStop(1,'#3a3530')
box(-48,-88,96,162,cg,48)
c.strokeStyle='#c99342';c.lineWidth=2.4;c.beginPath();c.roundRect(-48,-88,96,162,48);c.stroke()
for(let j=0;j<9;j++)box(-33,-62+j*12,66,5.5,'#191614',3)
box(-48,46,96,10,'#c99342')
shade(0,-16,66,'#f6d99a44')
})
box(248,452,464,54,'#161311',4)
c.strokeStyle='#c99342';c.lineWidth=2;c.strokeRect(252,456,456,46)
text('THE BROADWAY MELODY',cx,485,26,'#e7dfd1','Georgia',700)
text('1929  ·  ALL TALKING  ·  ALL SINGING',cx,524,11,'#c99342','Georgia',600)
noise(700,'#e7dfd118')
```

### O3 · 西线无战事

```json
{"parts":["brush","paper"],"events":["珂勒惠支式黑白木刻战壕与焦土刀痕刻出","钢盔士兵缓缓伸手探出战壕边缘","独立橙色木刻套版蝴蝶掠过铁丝网，反战标题浮现"]}
```

```js
bg('#e6dcc4')
for(let i=0;i<68;i++){
const y=14+i*4.6,sw=sin(i*.35)*16
line(-20,y,980,y+sw,'#1c191722',1.2)
if(i%3===0)path('M'+(40+rand(i*7)*720)+' '+y+'q80 '+(14*sin(i))+' 190 -10','#1c1917',2.2+rand(i)*2.4)
}
path('M0 0H960V152Q680 112 430 168Q190 212 0 144Z','#1a1715')
for(let i=0;i<95;i++){
const x=rand(i*5)*960,y=rand(i*11)*156
line(x,y,x+22+rand(i)*34,y-7+rand(i+3)*14,'#e6dcc4',1.8+rand(i+7)*1.8)
}
path('M-10 318Q180 264 360 296Q560 250 760 288Q870 272 970 302V540H-10Z','#1c1917')
const trees=[[138,292,118],[276,284,96],[742,278,128],[848,294,88]]
for(const [tx,ty,th] of trees){
path('M'+tx+' '+ty+'L'+(tx-8)+' '+(ty-th)+'L'+(tx+6)+' '+(ty-th+18)+'L'+(tx+14)+' '+ty+'Z','#1c1917')
line(tx-2,ty-th*.62,tx-34,ty-th*.92,'#1c1917',5)
line(tx+4,ty-th*.48,tx+32,ty-th*.78,'#1c1917',4)
line(tx,ty-th*.8,tx-3,ty-th*.15,'#e6dcc4',1.6)
}
for(let i=0;i<7;i++){
const x=76+i*136,y=302+sin(i*1.9)*14
line(x-12,y+24,x+12,y-22,'#1c1917',4.5)
line(x+12,y+24,x-12,y-22,'#1c1917',4.5)
}
path('M40 310Q240 276 480 298T920 290','#1c1917',2.2)
path('M40 294Q260 322 500 288T920 306','#e6dcc488',1.3)
for(let i=0;i<155;i++){
const gx=rand(i*17)*940,gy=308+rand(i*23)*220
line(gx,gy,gx+16+rand(i*3)*28,gy-6+rand(i*9)*10,'#e6dcc4bb',1.3+rand(i)*1.6)
}
path('M-10 398Q230 356 460 392Q710 426 970 374V540H-10Z','#12100e')
const reach=ease(phase(.6,4.2))
local(344,398,0,()=>{
path('M-128 142L-92 18Q-54 -14 -8 -12L58 8L96 142Z','#0d0b0a')
path('M-54 -16Q-52 -78 2 -82Q56 -82 62 -24L74 -12L-64 -8Z','#0d0b0a')
path('M-34 -56Q2 -74 38 -52','#e6dcc4',3.2)
path('M-24 -42Q4 -54 28 -38','#e6dcc4',1.8)
path('M-74 32L-48 92M-56 26L-32 88','#e6dcc4',2.2)
const ex=68+reach*148,ey=-8-reach*44
path('M22 14Q'+(44+reach*64)+' '+(2-reach*26)+' '+ex+' '+ey,'#0d0b0a',20)
path('M26 8Q'+(46+reach*62)+' '+(-4-reach*26)+' '+(ex-4)+' '+(ey-5),'#e6dcc4',2)
dot(ex+6,ey-2,10,'#0d0b0a')
line(ex+10,ey-4,ex+24,ey-10,'#0d0b0a',4);line(ex+10,ey,ex+25,ey-2,'#0d0b0a',3.5)
})
const bx=642-reach*36+sin(time*2.6)*14,by=292-sin(time*4.2)*12,flap=.42+.58*Math.abs(sin(time*7.5))
local(bx,by,-.22+.12*sin(time*2),()=>{
c.save();c.scale(1,flap)
path('M0 0C-18 -26 -44 -20 -36 4C-28 20 -8 14 0 2Z','#cf6d28')
path('M0 0C18 -26 44 -20 36 4C28 20 8 14 0 2Z','#d97b32')
path('M0 2C-14 14 -30 28 -18 32C-6 36 0 18 0 2Z','#b8561e')
path('M0 2C14 14 30 28 18 32C6 36 0 18 0 2Z','#c96726')
c.restore()
line(0,-10,0,12,'#1c1917',2.4)
})
c.strokeStyle='#1c1917';c.lineWidth=14;c.strokeRect(7,7,946,526)
box(24,474,398,38,'#e6dcc4')
text('ALL QUIET ON THE WESTERN FRONT · 1930',223,499,14,'#1c1917','Georgia',700)
noise(1200,'#1c191718')
```

### O4 · 壮志千秋

```json
{"parts":["brush","paper"],"events":["1889 俄克拉何马草原蛋白印相暖褐全景展开","大篷车队与骑手剪影卷起尘暴横越地平线","手工着色琥珀旗帜拂过柔和蛋白暗角与银盐颗粒"]}
```

```js
bg(grad('#f5e5c2','#a98251',360))
box(0,330,960,210,grad('#9e7545','#432d18',540))
shade(286+u*42,138,240,'#fff6dca8')
shade(690-u*25,180,210,'#ebd2a044')
path('M-20 278L94 252L188 252L242 276L430 264L538 242L648 244L720 274L980 266V360H-20Z','#a98254aa')
hills(298,18,u*.4,'#8d663c')
hills(336,15,u*1.1,'#6f4d2b')
for(let i=0;i<18;i++){
const dx=(i*74+u*175)%1080-60,dy=334+sin(i*1.9)*26
shade(dx,dy,54+rand(i)*42,'#edd5a852')
}
const wagons=[{x:148,y:346,s:.52,sp:145},{x:386,y:366,s:.74,sp:185},{x:640,y:394,s:1,sp:235}]
for(let wi=0;wi<wagons.length;wi++){
const w=wagons[wi],wx=((w.x+u*w.sp)%1140)-90,bob=sin(time*9+wi*2)*2.2*w.s
local(wx,w.y+bob,0,()=>{
c.scale(w.s,w.s)
box(-92,-46,86,44,'#60402230',10)
path('M-64 -20C-60 -70 38 -74 52 -20Z','#e8d6b2')
path('M-64 -20C-58 -68 36 -72 50 -20','#4a311a',2.2)
for(let rib=-42;rib<=32;rib+=22)path('M'+rib+' -20Q'+(rib+4)+' -58 '+(rib-2)+' -62','#7a583455',1.6)
box(-62,-22,114,18,'#3a2513',2)
for(const wx2 of [-42,32]){
ring(wx2,4,17,'#2c1b0d',3.5);ring(wx2,4,11,'#5e4124',1.4)
for(let sp=0;sp<6;sp++){
const a=time*7+sp*pi/3
line(wx2,4,wx2+cos(a)*16,4+sin(a)*16,'#3a2513',1.6)
}
}
for(let h=0;h<2;h++){
const hx=82+h*44,hy=-10+sin(time*11+h)*3
line(50,-10,hx-10,hy,'#2e1d0f',1.8)
path('M'+(hx-18)+' '+(hy-8)+'L'+(hx+14)+' '+(hy-12)+'L'+(hx+26)+' '+(hy-26)+'L'+(hx+32)+' '+(hy-20)+'L'+(hx+18)+' '+(hy+2)+'L'+(hx-16)+' '+(hy+4)+'Z','#2c1b0d')
const lg=sin(time*12+h*2)*9
line(hx-12,hy+2,hx-16+lg,19,'#2c1b0d',3.2);line(hx+12,hy,hx+14-lg,19,'#2c1b0d',3.2)
}
if(wi===2){
line(44,-22,44,-82,'#2c1b0d',2.2)
path('M44 -80Q'+(24-sin(time*8)*6)+' -72 4 -76Q22 -64 44 -64Z','#d67d34')
}
})
}
const rx=((260+u*310)%1120)-80,ry=440+sin(time*13)*3.5
local(rx,ry,0,()=>{
path('M-26 -14L18 -18L34 -36L42 -28L26 -4L-24 0Z','#24160b')
path('M-4 -18L-2 -44L12 -42L10 -18Z','#24160b')
dot(5,-50,7,'#24160b');line(-6,-54,18,-56,'#24160b',2.5)
const lg=sin(time*14)*13
line(-18,-2,-24+lg,24,'#24160b',4);line(14,-4,20-lg,24,'#24160b',4)
})
const vg=c.createRadialGradient(480,270,190,480,270,540)
vg.addColorStop(0,'#2b1a0c00');vg.addColorStop(1,'#211408b8')
bg(vg)
c.strokeStyle='#e8d7b799';c.lineWidth=14;c.strokeRect(7,7,946,526)
c.strokeStyle='#4e341c';c.lineWidth=1.5;c.strokeRect(20,20,920,500)
text('CIMARRON  ·  OKLAHOMA LAND RUSH  ·  APRIL 22, 1889',480,506,12,'#f2e2c2','Georgia',600)
noise(2600,'#fff3d424')
```

### O5 · 大饭店

```json
{"parts":["solid"],"events":["米高梅银色黑白大堂由穹顶垂直俯拍展开","五层环形雕花回廊与放射拼花地面层层收束","唯一暖橙旅箱现身中央柜台，镜头缓缓旋降"]}
```

```js
scene.background=new T.Color(0x161618)
scene.fog=new T.FogExp2(0x18181b,.022)
key.color.set(0xf4f6f9);key.intensity=2.9;key.position.set(4,24,6)
const rim=new T.PointLight(0xffffff,2.4,34);rim.position.set(0,11,0);scene.add(rim)
const glow=new T.PointLight(0xe07b2e,2.6,12);glow.position.set(0,-1.8,0);scene.add(glow)
mesh(new T.CylinderGeometry(11.4,11.4,.35,64),0x242528,0,-3.2,0,{roughness:.24,metalness:.32})
for(let r=0;r<4;r++){
const t=mesh(new T.TorusGeometry(2.6+r*2.15,.08,8,64),r%2?0xd7dce2:0x63676e,0,-3.0,0,{roughness:.22,metalness:.45})
t.rotation.x=pi/2
}
for(let i=0;i<16;i++){
const a=i*pi/8
const ray=mesh(new T.BoxGeometry(.16,.04,10.2),i%2?0xb7bcc4:0x42454b,cos(a)*5.1,-3.01,sin(a)*5.1,{roughness:.25,metalness:.4})
ray.rotation.y=-a+pi/2
}
mesh(new T.CylinderGeometry(2.55,2.75,.55,8),0x303237,0,-2.72,0,{roughness:.3,metalness:.35})
mesh(new T.CylinderGeometry(2.65,2.65,.12,8),0xe4e7ec,0,-2.42,0,{roughness:.18,metalness:.55})
mesh(new T.CylinderGeometry(1.15,1.15,.85,8),0x1c1d20,0,-2.35,0,{roughness:.35})
const accent=mesh(new T.BoxGeometry(.72,.44,.48),0xe07b2e,1.55,-2.14,.42,{roughness:.32,metalness:.18,emissive:0xc96218,emissiveIntensity:.65})
for(let fl=0;fl<5;fl++){
const rad=8.4-fl*.22,y=-2.2+fl*2.25
const deck=mesh(new T.TorusGeometry(rad,.34,14,72),fl%2?0xcfd4da:0x9fa5ad,0,y,0,{roughness:.26,metalness:.52})
deck.rotation.x=pi/2
const rail=mesh(new T.TorusGeometry(rad-.34,.08,8,72),0xeef1f5,0,y+.58,0,{roughness:.2,metalness:.7})
rail.rotation.x=pi/2
for(let cIdx=0;cIdx<24;cIdx++){
const a=cIdx*pi/12
mesh(new T.CylinderGeometry(.14,.17,2.25,12),0xb8bec6,cos(a)*(rad+.25),y+1.12,sin(a)*(rad+.25),{roughness:.34,metalness:.45})
if(cIdx%3===0)mesh(new T.SphereGeometry(.12,10,8),0xfafbfd,cos(a)*(rad-.46),y+.65,sin(a)*(rad-.46),{emissive:0xdfe5ee,emissiveIntensity:1.1})
}
}
const guests=[]
for(let i=0;i<14;i++){
const g=new T.Group(),a=i*pi/7,rad=3.7+rand(i*5)*3.4
g.add(mesh(new T.CylinderGeometry(.14,.22,.78,10),i%2?0x111214:0xd8dce0,0,-2.6,0,{roughness:.5}))
g.add(mesh(new T.SphereGeometry(.14,10,8),0xeaecef,0,-2.08,0,{roughness:.4}))
group.add(g);guests.push({g,a,rad,sp:(i%2?1:-1)*(.14+rand(i)*0.16)})
}
return {scene,camera,update(t){
const s=t*params.speed,p=s/6
accent.rotation.y=s*.5
for(const gt of guests){
const a=gt.a+s*gt.sp
gt.g.position.set(cos(a)*gt.rad,0,sin(a)*gt.rad)
}
const h=21.5-ease(p)*9.8,orb=2.2*(1-ease(p)*.55)
camera.position.set(cos(s*.36)*orb,h,sin(s*.36)*orb)
camera.lookAt(0,-2.4,0)
}}
})
c.save()
const vg=c.createRadialGradient(960,540,310,960,540,1040)
vg.addColorStop(0,'rgba(14,14,16,0)');vg.addColorStop(1,'rgba(8,8,10,0.72)')
c.fillStyle=vg;c.fillRect(0,0,1920,1080)
const gf=Math.floor(time*24)
for(let i=0;i<320;i++){
c.fillStyle='rgba(235,238,242,0.14)'
c.fillRect(rand(i*17+gf)*1920,rand(i*31+gf)*1080,2.5,2.5)
}
c.strokeStyle='rgba(231,223,209,0.45)';c.lineWidth=2;c.strokeRect(56,42,1808,996)
c.fillStyle='#e7dfd1';c.font='600 22px "Georgia"';c.textAlign='left';c.fillText('GRAND HOTEL  ·  BERLIN 1932',88,88)
c.textAlign='right';c.fillStyle='#e07b2e';c.fillText('MGM SILVER NITRATE · OVERHEAD CRANE',1832,88)
c.restore()
```

### O6 · 乱世春秋

```json
{"parts":["brush","paper"],"events":["慕夏新艺术烫金马赛克底与褐色卷草框展开","人物身后十二点跨年钟面光环缓缓转动","1899 跨年夜举杯剪影定格在零点钟声中"]}
```

```js
bg('#ecd9b4')
for(let x=36;x<924;x+=24){
for(let y=32;y<508;y+=24){
box(x,y,21,21,((x+y)/24)%2?'#e5ce9f':'#dfc390',2)
c.strokeStyle='#b88e5740';c.lineWidth=.8;c.strokeRect(x,y,21,21)
}
}
path('M136 510V212C136 68 292 28 480 28C668 28 824 68 824 212V510Z','#f4e8cd')
path('M136 510V212C136 68 292 28 480 28C668 28 824 68 824 212V510Z','#6f4428',4.5)
path('M152 498V216C152 84 298 44 480 44C662 44 808 84 808 216V498Z','#c99342',2)
const cx=480,cy=226,cr=162
dot(cx,cy,cr+18,'#c9934244')
dot(cx,cy,cr,'#f8eed6')
ring(cx,cy,cr,'#6e4326',7);ring(cx,cy,cr-14,'#c99342',3.5);ring(cx,cy,cr-36,'#8c5a34',1.8)
const romans=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
for(let i=0;i<12;i++){
const a=-pi/2+i*pi/6
line(cx+cos(a)*(cr-36),cy+sin(a)*(cr-36),cx+cos(a)*(cr-14),cy+sin(a)*(cr-14),'#6e4326',2.2)
text(romans[i],cx+cos(a)*(cr-24),cy+sin(a)*(cr-24)+5,12,'#5e371e','Georgia',700)
}
for(let i=0;i<24;i++){
const a=i*pi/12+u*.18
line(cx+cos(a)*44,cy+sin(a)*44,cx+cos(a)*(cr-40),cy+sin(a)*(cr-40),i%2?'#c9934277':'#8c5a3444',1.4)
}
const prog=ease(phase(.3,4.8)),minA=-pi/2-(1-prog)*.52,hrA=-pi/2-(1-prog)*.08
line(cx,cy,cx+cos(minA)*112,cy+sin(minA)*112,'#5c351c',4.5)
line(cx,cy,cx+cos(hrA)*78,cy+sin(hrA)*78,'#3d2211',6)
dot(cx,cy,9,'#c99342');ring(cx,cy,9,'#5c351c',2.5)
for(const s of [-1,1]){
local(cx,cy,0,()=>{
c.scale(s,1)
path('M240 264C294 180 284 78 214 26C174 -4 196 -52 248 -84','#6e4326',3.2)
path('M258 262C312 166 298 62 232 10','#789175',4.5)
for(let k=0;k<3;k++){
const fx=248+sin(k*1.6)*28,fy=180-k*108
flower(fx,fy,26,6,k%2?'#d89a6a':'#e8be7a','#6e4326',k*.4+u*.4)
ring(fx,fy,26,'#6e432655',1.2)
}
})
}
const toast=ease(phase(.8,4.0))
local(cx,492,0,()=>{
path('M-148 18C-142 -78 -110 -128 -78 -134C-46 -128 -26 -72 -24 18Z','#5b3928')
path('M-148 18C-142 -78 -110 -128 -78 -134C-46 -128 -26 -72 -24 18','#3a2013',3)
dot(-82,-162,21,'#e7c39a');path('M-104 -166Q-104 -196 -74 -192Q-58 -190 -60 -164Q-78 -174 -104 -166Z','#4a2c1c')
path('M22 18L36 -132Q78 -144 126 -126L146 18Z','#322823')
path('M72 -134L84 -86L96 -134Z','#f7eedb')
dot(82,-166,21,'#e4be94');path('M60 -174Q74 -198 104 -184Q108 -168 96 -166Q80 -178 60 -174Z','#32241c')
const gxL=-36+toast*28,gxR=36-toast*28,gy=-136-toast*24
line(-54,-104,gxL,gy+16,'#5b3928',6);line(54,-104,gxR,gy+16,'#322823',6)
for(const gx of [gxL,gxR]){
path('M'+(gx-7)+' '+(gy-12)+'H'+(gx+7)+'L'+(gx+2)+' '+(gy+6)+'H'+(gx-2)+'Z','#f4d482')
path('M'+(gx-7)+' '+(gy-12)+'H'+(gx+7)+'L'+(gx+2)+' '+(gy+6)+'H'+(gx-2)+'Z','#6e4326',1.8)
line(gx,gy+6,gx,gy+20,'#6e4326',2);line(gx-6,gy+20,gx+6,gy+20,'#6e4326',2)
}
if(toast>.72)burst(0,gy-16,12,8,16*toast,'#c99342',2,time*.9)
})
box(282,478,396,36,'#f6ebd2',18)
c.strokeStyle='#6e4326';c.lineWidth=3;c.beginPath();c.roundRect(282,478,396,36,18);c.stroke()
text('CAVALCADE  ·  1899 – 1900',cx,501,15,'#5c351c','Georgia',700)
noise(900,'#5c351c18')
```

### O7 · 一夜风流

```json
{"parts":["brush","paper"],"events":["1934 黑白水彩公路背景与电线杆欢快卷动","饼切眼橡皮管卡通旅人竖起白手套大拇指拦车","复古敞篷车弹跳疾驰而过，赛璐璐颗粒闪烁"]}
```

```js
bg(grad('#d9d5c8','#bbb6a7',320))
const scroll=time*135,wob=sin(time*14)*.025
for(let i=0;i<6;i++){
const cx=((i*195-scroll*.18)%1140+1140)%1140-90,cy=76+sin(i*2.1)*26
shade(cx,cy,72,'#f2efe5aa');shade(cx+46,cy+8,54,'#f2efe588')
}
hills(298,38,time*.42,'#8d8a80')
hills(336,24,time*.95,'#646159')
for(let i=0;i<9;i++){
const px=((i*138-scroll*.55)%1242+1242)%1242-80
line(px,238,px,358,'#3a3833',4);line(px-16,254,px+16,254,'#3a3833',3)
}
path('M-20 256Q240 278 480 256T980 256','#3a383388',1.4)
box(0,352,960,188,'#484640')
line(0,354,960,354,'#22201d',4)
for(let i=0;i<11;i++){
const dx=((i*108-scroll*1.3)%1188+1188)%1188-80
box(dx,432,54,7,'#e7e2d3',3)
}
const carX=((time*270+180)%1320)-220,carBounce=Math.abs(sin(time*11))*9
local(carX,402-carBounce,-.04*sin(time*11),()=>{
for(let p=0;p<3;p++){
const pf=(time*3+p/3)%1
ring(-98-pf*72,-4-pf*26,8+pf*14,'#ede9dc99',2.6-pf*1.6)
}
path('M-84 0C-84 -42 -58 -48 -38 -48L-20 -82H38L58 -46C84 -44 96 -28 96 0Z','#1c1b19')
path('M-84 0C-84 -42 -58 -48 -38 -48L-20 -82H38L58 -46C84 -44 96 -28 96 0Z','#f2eee2',3)
path('M-16 -74H32L46 -46H-30Z','#dcd8ca')
path('M94 -22L186 -48V6Z','#fffbe838')
dot(92,-22,8,'#f5f1e4')
for(const wx of [-48,54]){
c.save();c.translate(wx,4);c.scale(1+.12*sin(time*11),1-.12*sin(time*11))
dot(0,0,22,'#141312');ring(0,0,22,'#f2eee2',3);dot(0,0,9,'#e8e4d8')
c.restore()
}
})
const bounce=Math.abs(sin(time*6.2))*14,lean=.08*sin(time*3.1)
local(338,448-bounce,lean,()=>{
c.save();c.translate(0,bounce+18);c.scale(1.1-bounce*.01,.25);dot(0,0,58,'#18171566');c.restore()
for(const s of [-1,1]){
const k=sin(time*6.2+s)*12
path('M'+(s*14)+' -38Q'+(s*24+k)+' -8 '+(s*22)+' 14','#141312',12)
path('M'+(s*22-14)+' 14Q'+(s*22+22)+' 4 '+(s*22+32)+' 18Q'+(s*22+10)+' 24 '+(s*22-14)+' 18Z','#141312')
path('M'+(s*22-10)+' 15Q'+(s*22+14)+' 10 '+(s*22+24)+' 16','#f2eee2',2)
}
path('M-34 -42C-38 -114 38 -114 34 -42C30 -26 -30 -26 -34 -42Z','#141312')
dot(-7,-66,5,'#f4f0e4');dot(9,-66,5,'#f4f0e4')
path('M-26 -90Q-72 -74 -34 -46','#141312',11)
const thY=-108-sin(time*6.2)*16
path('M26 -90Q88 -82 118 '+thY,'#141312',11)
local(124,thY,-.18+.22*sin(time*6.2),()=>{
dot(0,0,22,'#faf7ee');ring(0,0,22,'#141312',3.5)
path('M-4 -14Q-6 -46 10 -44Q20 -42 14 -12Z','#faf7ee')
path('M-4 -14Q-6 -46 10 -44Q20 -42 14 -12','#141312',3.5)
line(-8,2,8,2,'#141312',2);line(-6,9,8,9,'#141312',2)
})
dot(0,-142,42,'#141312')
path('M-34 -138C-34 -106 34 -106 34 -138C22 -128 -22 -128 -34 -138Z','#f5f1e4')
for(const s of [-1,1]){
c.save();c.translate(s*14,-150);c.scale(.78,1.15)
dot(0,0,12,'#faf7ee')
path('M0 0L12 -6A12 12 0 1 0 12 6Z','#141312')
c.restore()
}
local(-4,-182,-.14,()=>{
path('M-52 6Q0 -8 54 6Q0 16 -52 6Z','#141312')
path('M-34 2L-26 -28Q0 -36 28 -26L34 2Z','#141312')
path('M-33 -4Q0 -10 33 -4','#f4f0e4',4)
})
})
const vg=c.createRadialGradient(480,270,220,480,270,560)
vg.addColorStop(0,'#14131200');vg.addColorStop(1,'#14131280')
bg(vg)
text('IT HAPPENED ONE NIGHT  ·  1934  ·  CARTOON REEL',480,38,13,'#1c1917','Georgia',700)
noise(1600,'#1c19171e')
```

### O8 · 叛舰喋血记

```json
{"parts":["brush","paper"],"events":["18 世纪英国海军部羊皮海图与 32 向恒向线展开","手工淡彩塔希提岛海岸线与水深数字逐一浮现","邦蒂号三桅帆船沿红褐航迹驶向南太平洋"]}
```

```js
bg(grad('#ebd5ab','#d8bc89'))
const rx=214,ry=272
c.strokeStyle='#3b2a19';c.lineWidth=3.5;c.strokeRect(24,22,912,496)
c.lineWidth=1.4;c.strokeRect(34,32,892,476)
for(let x=34;x<=926;x+=36)box(x,22,18,10,((x-34)/36)%2?'#3b2a19':'#ebd5ab'),box(x,508,18,10,((x-34)/36)%2?'#3b2a19':'#ebd5ab')
for(let y=32;y<=508;y+=34)box(24,y,10,17,((y-32)/34)%2?'#3b2a19':'#ebd5ab'),box(926,y,10,17,((y-32)/34)%2?'#3b2a19':'#ebd5ab')
for(let i=0;i<32;i++){
const a=i*pi/16
line(rx,ry,rx+cos(a)*860,ry+sin(a)*860,i%4===0?'#5a422866':'#75593933',i%4===0?1.3:.7)
}
for(let x=140;x<900;x+=140)line(x,32,x,508,'#6c513224',.8)
for(let y=120;y<500;y+=120)line(34,y,926,y,'#6c513224',.8)
const islands=[
'M612 162Q664 114 736 128Q796 144 824 198Q844 252 794 294Q744 328 676 312Q624 292 602 238Q586 196 612 162Z',
'M784 358Q826 340 854 368Q868 402 828 418Q786 420 772 390Q766 372 784 358Z'
]
for(const d of islands){
path(d,'#8da38266');path(d,'#3b2a19',2.2)
}
for(let i=0;i<22;i++){
const a=i*pi/11,r1=64+sin(i*3)*10
line(718+cos(a)*r1,218+sin(a)*r1*.78,718+cos(a)*(r1-18),218+sin(a)*(r1-18)*.78,'#4e3a2477',1.2)
}
text('OTAHEITE',718,224,15,'#3b2a19','Georgia',700)
text('PITCAIRN I.',816,392,10,'#3b2a19','Georgia',600)
const depths=['14','22','38','19','45','62','12','28','54','31','17','49','73','26','41','18','33','58']
for(let i=0;i<depths.length;i++){
const dx=106+rand(i*17)*720,dy=74+rand(i*23)*380
if(Math.hypot(dx-rx,dy-ry)>95)text(depths[i],dx,dy,9.5,'#4c3823aa','Georgia',400)
}
local(rx,ry,0,()=>{
ring(0,0,76,'#3b2a19',2.2);ring(0,0,68,'#3b2a19',1);ring(0,0,22,'#c99342',2)
for(let i=0;i<16;i++){
local(0,0,i*pi/8,()=>{
const len=i%4===0?72:(i%2===0?54:38)
path('M0 -'+len+'L7 -12L0 0Z','#3b2a19')
path('M0 -'+len+'L-7 -12L0 0Z',i%4===0?'#c99342':'#ebd5ab')
path('M0 -'+len+'L-7 -12L0 0Z','#3b2a19',1)
})
}
path('M0 -94L-8 -76L0 -80L8 -76Z','#3b2a19')
text('N',0,-99,13,'#3b2a19','Georgia',700)
})
const prog=ease(phase(.2,5.0))
const segs=44
c.save();c.strokeStyle='#8f3224';c.lineWidth=2.6;c.setLineDash([7,5]);c.beginPath()
let sx=164,sy=428,ang=0
for(let i=0;i<=Math.floor(segs*prog);i++){
const k=i/segs
const px=(1-k)*(1-k)*164+2*(1-k)*k*448+k*k*646
const py=(1-k)*(1-k)*428+2*(1-k)*k*404+k*k*232
if(i===0)c.moveTo(px,py);else c.lineTo(px,py)
sx=px;sy=py
}
c.stroke();c.restore()
local(sx,sy+sin(time*3)*2.5,.04*sin(time*2.6),()=>{
c.scale(.85,.85)
path('M-46 -4H48L34 16H-34Z','#2e2014')
line(-40,3,40,3,'#c99342',1.6)
for(const [mx,mh,sw] of [[-24,62,22],[2,78,28],[26,56,19]]){
line(mx,-mh,mx,0,'#2e2014',2.4)
path('M'+(mx-sw*.5)+' '+(-mh+12)+'Q'+(mx+4)+' '+(-mh+22)+' '+(mx+sw*.5)+' '+(-mh+12)+'L'+(mx+sw*.6)+' '+(-mh+34)+'Q'+(mx+4)+' '+(-mh+42)+' '+(mx-sw*.6)+' '+(-mh+34)+'Z','#f7ebd2')
path('M'+(mx-sw*.5)+' '+(-mh+12)+'Q'+(mx+4)+' '+(-mh+22)+' '+(mx+sw*.5)+' '+(-mh+12)+'L'+(mx+sw*.6)+' '+(-mh+34)+'Q'+(mx+4)+' '+(-mh+42)+' '+(mx-sw*.6)+' '+(-mh+34)+'Z','#3b2a19',1.4)
}
path('M2 -78L24 -74L2 -69Z','#c95328')
})
box(56,50,282,66,'#f2e0ba',4)
c.strokeStyle='#3b2a19';c.lineWidth=2;c.strokeRect(60,54,274,58)
text('H.M.S. BOUNTY',197,78,18,'#2e2014','Georgia',700)
text('ADMIRALTY CHART · SOUTH SEAS · 1789',197,99,9.5,'#6b4a2b','Georgia',600)
noise(1100,'#4c361e20')
```

### O9 · 歌舞大王齐格飞

```json
{"parts":["solid"],"events":["深黑剧场中米高梅银色螺旋婚礼蛋糕舞台升起","百级缎面旋梯与珍珠灯珠随丝绸垂幔旋转","唯一金橙焦点立于舞台顶端，强光束扫过全场"]}
```

```js
scene.background=new T.Color(0x0b0b0e)
scene.fog=new T.FogExp2(0x0c0c10,.028)
key.color.set(0xf5f7fb);key.intensity=3.4;key.position.set(8,16,10)
const rimL=new T.PointLight(0xdce6f5,2.4,32);rimL.position.set(-10,7,-6);scene.add(rimL)
const apexLight=new T.PointLight(0xe58b38,3.6,15);apexLight.position.set(0,5.2,0);scene.add(apexLight)
mesh(new T.CylinderGeometry(13,13,.25,64),0x16161a,0,-3.35,0,{roughness:.18,metalness:.55})
for(let tier=0;tier<5;tier++){
const rad=5.6-tier*.94,y=-2.85+tier*1.35
mesh(new T.CylinderGeometry(rad,rad+.18,1.15,48),tier%2?0xd9dce2:0xbec3cc,0,y,0,{roughness:.24,metalness:.48})
const trim=mesh(new T.TorusGeometry(rad+.04,.1,10,64),0xf4f6fa,0,y+.58,0,{roughness:.16,metalness:.72})
trim.rotation.x=pi/2
const cols=16-tier*2
for(let cIdx=0;cIdx<cols;cIdx++){
const a=cIdx*2*pi/cols
mesh(new T.CylinderGeometry(.09,.11,1.18,10),0xe6e9ef,cos(a)*(rad-.12),y,sin(a)*(rad-.12),{roughness:.22,metalness:.62})
}
}
for(let i=0;i<60;i++){
const f=i/60,a=i*.26,r=5.85-f*4.55,y=-3.1+f*6.9
const step=mesh(new T.BoxGeometry(1.55,.14,.62),0xeaecef,cos(a)*r,y,sin(a)*r,{roughness:.22,metalness:.5})
step.rotation.y=-a
if(i%2===0){
mesh(new T.SphereGeometry(.095,10,8),0xffffff,cos(a)*(r+.68),y+.42,sin(a)*(r+.68),{emissive:0xf0f4ff,emissiveIntensity:1.5})
}
if(i%5===2&&i<52){
const fig=mesh(new T.ConeGeometry(.2,.72,10),0xc8cdd6,cos(a)*(r-.1),y+.45,sin(a)*(r-.1),{roughness:.35,metalness:.3})
fig.rotation.y=-a
mesh(new T.SphereGeometry(.11,10,8),0xf2f4f8,cos(a)*(r-.1),y+.92,sin(a)*(r-.1),{roughness:.28})
}
}
const star=new T.Group();star.position.set(0,4.35,0);group.add(star)
star.add(mesh(new T.ConeGeometry(.42,1.35,16),0xe58b38,0,0,0,{roughness:.24,metalness:.45,emissive:0xc96c22,emissiveIntensity:.85}))
star.add(mesh(new T.SphereGeometry(.22,14,12),0xffcf88,0,.86,0,{roughness:.2,emissive:0xe58b38,emissiveIntensity:1.1}))
for(let i=0;i<10;i++){
const a=i*pi/5
const plume=mesh(new T.BoxGeometry(.07,1.45,.04),0xf4f6fa,cos(a)*.5,.55,sin(a)*.5,{roughness:.2,emissive:0xffffff,emissiveIntensity:.35})
plume.rotation.z=cos(a)*.45;plume.rotation.x=sin(a)*.45;star.add(plume)
}
return {scene,camera,update(t){
const s=t*params.speed,p=s/6
group.rotation.y=s*.52
star.rotation.y=-s*.9
const camY=1.2+ease(p)*4.2,camZ=16.8-ease(p)*2.8
camera.position.set(sin(s*.25)*3.4,camY,camZ)
camera.lookAt(0,1.2,0)
}}
})
c.save()
for(const s of [-1,1]){
const g=c.createLinearGradient(960+s*760,0,960,860)
g.addColorStop(0,'rgba(244,246,252,0.18)');g.addColorStop(1,'rgba(244,246,252,0)')
c.fillStyle=g;c.beginPath();c.moveTo(960+s*760,0);c.lineTo(960+s*520,0);c.lineTo(960+s*60,940);c.lineTo(960-s*120,940);c.fill()
}
c.fillStyle='#09090b';c.fillRect(0,0,1920,66);c.fillRect(0,1014,1920,66)
c.fillStyle='#e7dfd1';c.font='600 22px "Georgia"';c.textAlign='left';c.fillText('THE GREAT ZIEGFELD  ·  1936',76,42)
c.textAlign='right';c.fillStyle='#c99342';c.fillText('A PRETTY GIRL IS LIKE A MELODY · 175-STEP SPIRAL',1844,42)
c.restore()
```

### O10 · 左拉传

```json
{"parts":["brush","paper"],"events":["1898 泛黄《震旦报》木活字报头与铅字专栏排印","巨幅《我控诉》标题油墨压印，排线版画左拉肖像浮现","朱红编辑批注斜划纸面，新闻纸纤维颗粒显现"]}
```

```js
bg(grad('#eadcc0','#dccba8'))
const press=ease(phase(0,1.5))
box(54,28,852,4,'#1c1917');box(54,36,852,1.5,'#1c1917')
text("L'AURORE",480,82,46,'#1c1917','Georgia',800)
text('LITTÉRAIRE · ARTISTIQUE · SOCIALE',196,62,9.5,'#3d342a','Georgia',600)
text('PARIS · JEUDI 13 JANVIER 1898',764,62,9.5,'#3d342a','Georgia',600)
box(54,94,852,5,'#1c1917');box(54,103,852,1.5,'#1c1917')
c.save();c.globalAlpha=.32*press
text("J'ACCUSE...!",482,190,104,'#3a2c1e','Georgia',900)
c.globalAlpha=press
text("J'ACCUSE...!",480,188,104,'#161310','Georgia',900)
c.restore()
box(54,204,852,3,'#1c1917')
text('LETTRE AU PRÉSIDENT DE LA RÉPUBLIQUE  ·  PAR ÉMILE ZOLA',480,224,13.5,'#1c1917','Georgia',700)
box(54,234,852,2,'#1c1917')
const cols=[56,274,492,710]
for(let ci=0;ci<4;ci++){
const cx=cols[ci]
if(ci>0)line(cx-12,244,cx-12,512,'#1c191766',1)
for(let r=0;r<22;r++){
const y=252+r*11.5
if((ci===1||ci===2)&&r>=1&&r<=18)continue
const w=(r%7===0?140:188)*(0.74+0.26*rand(ci*37+r))
box(cx,y,w,4.2,rand(ci*19+r)>.2?'#221e1a':'#3d352d99')
if(r%7===1)box(cx,y-3,92,2.2,'#1c1917')
}
}
const px=480,py=362
box(px-198,248,396,232,'#efe3ca')
c.strokeStyle='#1c1917';c.lineWidth=2.5;c.strokeRect(px-198,248,396,232)
c.strokeStyle='#1c1917';c.lineWidth=1;c.strokeRect(px-192,254,384,220)
c.save();c.beginPath();c.rect(px-192,254,384,220);c.clip()
for(let y=258;y<474;y+=4.2)line(px-190,y,px+190,y,'#2d251d2e',1)
path('M378 478L398 398Q440 378 480 382Q520 378 562 398L582 478Z','#1d1915')
path('M458 382L480 416L502 382Z','#efe3ca')
path('M474 402L480 442L486 402Z','#1d1915')
path('M444 316C444 274 516 274 516 316C516 364 504 388 480 390C456 388 444 364 444 316Z','#e7d7b8')
path('M444 316C444 274 516 274 516 316','#1c1917',3)
path('M445 344Q446 392 480 396Q514 392 515 344Q496 362 480 356Q464 362 445 344Z','#231e19')
ring(464,324,12,'#1c1917',2.4);ring(496,324,12,'#1c1917',2.4);line(476,324,484,324,'#1c1917',2.4)
path('M508 326Q524 358 518 392','#1c1917',1.4)
for(let i=0;i<42;i++){
line(340+i*8,254,280+i*8,476,'#241d1722',1)
}
c.restore()
const slash=ease(phase(1.4,3.4))
if(slash>.02){
line(292,468,292+376*slash,468-216*slash,'#c95224cc',5.5)
}
line(480,0,480,540,'#52402c28',5)
noise(1800,'#2c221622')
```

### O11 · 浮生若梦

```json
{"parts":["brush","paper"],"events":["30 年代 WPA 六色丝网平涂与轻微套印错位展开","美国社区木屋、榆树与暖光门廊在红日山丘间立起","后院烟花与风筝升空，粗衬线海报字体落版"]}
```

```js
bg('#f4e2bc')
dot(622,168,118,'#e0a54a66')
dot(618,164,116,'#cf5534')
path('M-10 296Q190 226 420 278Q660 224 970 282V430H-10Z','#467c72')
path('M-10 342Q240 286 520 330Q760 292 970 326V430H-10Z','#2b5656')
const hx=316,hy=364
box(hx-94,hy-106,188,108,'#e8c26d')
box(hx-98,hy-110,188,108,'#c85d38')
for(let y=hy-98;y<hy-8;y+=12)line(hx-98,y,hx+90,y,'#9d4124',1.5)
path('M'+(hx-118)+' '+(hy-108)+'L'+(hx-4)+' '+(hy-186)+'L'+(hx+112)+' '+(hy-108)+'Z','#1d2a38')
box(hx+44,hy-176,22,46,'#253445')
box(hx-112,hy-28,214,28,'#f4e2bc')
for(let px=hx-102;px<=hx+90;px+=48)box(px,hy-108,8,82,'#f4e2bc')
for(const wx of [hx-72,hx-16,hx+42]){
box(wx,hy-86,32,38,'#f5cb5c')
c.strokeStyle='#1d2a38';c.lineWidth=2.5;c.strokeRect(wx,hy-86,32,38)
line(wx+16,hy-86,wx+16,hy-48,'#1d2a38',2);line(wx,hy-67,wx+32,hy-67,'#1d2a38',2)
}
local(156,374,.02*sin(time*1.8),()=>{
path('M-14 0L-6 -120H8L16 0Z','#1c242b')
dot(-28,-132,48,'#3a6e63');dot(24,-138,44,'#2d5952');dot(0,-166,46,'#4d8879')
})
const fw=ease(phase(.5,3.8))
for(let k=0;k<3;k++){
const fx=588+k*108,fy=134+sin(k*2.3)*34,rad=(26+k*12)*fw
local(fx,fy,time*.35+k,()=>{
for(let r=0;r<12;r++){
const a=r*pi/6
line(cos(a)*8,sin(a)*8,cos(a)*rad,sin(a)*rad,r%2?'#f4e2bc':'#e5a63e',2.4)
dot(cos(a)*(rad+6),sin(a)*(rad+6),2.8,k%2?'#cf5534':'#f4e2bc')
}
})
}
const kx=456+sin(time*1.6)*36+u*44,ky=138+cos(time*2.2)*16
path('M'+kx+' '+ky+'Q'+(kx-42)+' '+(ky+72)+' '+(hx+56)+' '+(hy-110),'#1d2a3888',1.5)
local(kx,ky,.28+.12*sin(time*2.4),()=>{
path('M0 -24L18 0L0 26L-18 0Z','#e8b347');path('M0 -24L18 0L0 26L-18 0Z','#1d2a38',2.2)
line(-18,0,18,0,'#1d2a38',1.5);line(0,-24,0,26,'#1d2a38',1.5)
})
box(0,398,960,142,'#1b2128')
box(0,394,960,6,'#e5a63e')
text("YOU CAN'T TAKE IT WITH YOU",482,462,43,'#cf553488','Helvetica Neue',900)
text("YOU CAN'T TAKE IT WITH YOU",480,460,43,'#f4e2bc','Helvetica Neue',900)
text('FEDERAL ART PROJECT  ·  NEW YORK  ·  1938',480,504,14,'#e5a63e','Georgia',700)
c.strokeStyle='#f4e2bc';c.lineWidth=14;c.strokeRect(7,7,946,526)
noise(1800,'#2b221820')
```

### O12 · 乱世佳人

```json
{"parts":["brush","paper"],"events":["特艺七彩厚涂油画由金黄燃至血红天际","刮刀油彩棱线随晚霞流云层层堆叠","塔拉庄园红土山丘、古橡树与人物剪影立于烈日下"]}
```

```js
const sky=c.createLinearGradient(0,0,0,365)
sky.addColorStop(0,'#3e1222');sky.addColorStop(.32,'#8d211b');sky.addColorStop(.68,'#d95a22');sky.addColorStop(1,'#f8c456')
bg(sky)
const sunX=616,sunY=274
shade(sunX,sunY,245,'#ffd46699')
dot(sunX,sunY,68,'#fff0b5')
dot(sunX,sunY,54,'#ffe07d')
const sw=time*14
for(let i=0;i<260;i++){
const y=18+rand(i*11)*290
const x=((rand(i*5)*1120+sw*(.4+rand(i*3)*.8))%1120)-80
const w=24+rand(i*7)*58,h=4+rand(i*13)*6.5
const col=y<105?(i%2?'#5b1525aa':'#9c281eaa'):(y<210?(i%2?'#c9441eaa':'#ee7b2eaa'):(i%2?'#f7b848aa':'#ffe08888'))
local(x,y,-.08+.16*sin(i+time*.5),()=>{
box(-w/2,-h/2,w,h,col,2)
box(-w/2,-h/2,w,1.4,'#fff2c433',1)
})
}
path('M-10 326Q180 284 410 318Q670 286 970 314V540H-10Z','#6b1c20')
path('M-10 388Q220 332 480 374Q740 412 970 358V540H-10Z','#1f0d10')
for(let i=0;i<110;i++){
const x=rand(i*19)*960,y=368+rand(i*29)*168
box(x,y,18+rand(i)*38,4.2,i%3?'#4d171566':'#8f2d1b44',2)
}
local(248,376,.012*sin(time*1.4),()=>{
path('M-22 24C-16 -46 -12 -118 -24 -178L-10 -184C2 -128 8 -46 18 24Z','#120809')
path('M-14 -138Q-86 -172 -156 -160','#120809',11)
path('M-6 -156Q68 -204 166 -184','#120809',10)
path('M-10 -168Q-42 -232 -98 -246','#120809',8)
path('M4 -172Q46 -238 118 -232','#120809',8)
const boughs=[[-132,-176,56],[-64,-214,68],[18,-228,74],[106,-208,64],[164,-178,48],[-18,-178,58],[74,-176,52]]
for(const [bx,by,br] of boughs){
dot(bx+sin(time*1.4+bx)*3,by,br,'#14090b')
ring(bx+5,by,br-2,'#f6b64c38',2.2,-.6,.8)
}
for(let m=0;m<9;m++){
const mx=-140+m*36,my=-148-sin(m)*24
path('M'+mx+' '+my+'Q'+(mx+sin(time*2+m)*8)+' '+(my+24)+' '+(mx+sin(time*2+m)*5)+' '+(my+46),'#1a0b0e',2.4)
}
})
local(438,378,0,()=>{
path('M-34 8C-24 -28 -10 -46 -6 -66H6C12 -46 28 -26 42 8Q0 16 -34 8Z','#120809')
path('M-8 -66L-10 -94H10L8 -66Z','#120809')
dot(0,-106,9.5,'#120809');dot(-6,-108,5,'#120809')
path('M6 -88Q22 -106 34 -122','#120809',4.2)
path('M8 -94L12 -64C22 -42 36 -20 42 6','#f7ba4e66',1.8)
})
c.strokeStyle='#1b0c0d';c.lineWidth=14;c.strokeRect(7,7,946,526)
c.strokeStyle='#c9934288';c.lineWidth=1.5;c.strokeRect(20,20,920,500)
text('GONE WITH THE WIND  ·  TARA  ·  1939',480,504,13,'#f4d593','Georgia',700)
noise(1100,'#fff0cc18')
```

### O13 · 蝴蝶梦

```json
{"parts":["brush","paper"],"events":["粗纹画纸上哥特炭笔夜空与擦除月晕浮现","雾中曼德利庄园剪影与长窗微光隐现于林道尽头","东翼暗火橙光随海雾翻涌亮起，炭笔肌理弥漫"]}
```

```js
bg(grad('#121113','#464442',340))
box(0,310,960,230,grad('#3a3836','#0e0d0e',540))
const mx=712,my=116
shade(mx,my,195,'#e7e4dc55')
dot(mx,my,48,'#ebe8e0')
shade(mx+14,my-8,38,'#c8c5bc55')
path('M-10 380L22 146L52 248L78 118L114 268L142 184L178 360V540H-10Z','#151416')
path('M792 368L828 192L860 278L894 128L930 256L970 162V540H792Z','#151416')
const fire=ease(phase(2.2,5.4))
local(478,312,0,()=>{
if(fire>.02){
shade(88,-54,148*fire,'#d96a2688')
shade(104,-68,86*fire,'#ffad4a99')
}
box(-196,-92,392,94,'#1b1a1c')
path('M-212 -92L-154 -156L-96 -92Z','#151416')
path('M-76 -92L0 -174L76 -92Z','#151416')
path('M96 -92L154 -156L212 -92Z','#151416')
for(const cx of [-174,-134,-34,34,134,174])box(cx-5,-178,10,88,'#151416')
for(let i=0;i<9;i++){
const wx=-168+i*42,east=i>=5
const col=east&&fire>.15?(i%2?'#f4a242':'#e06824'):'#d7d4ca'
const al=east?(.25+fire*.75):(.38+.14*sin(time*2+i))
c.save();c.globalAlpha=al
box(wx-7,-74,14,34,col,3);box(wx-7,-30,14,22,col,2)
c.restore()
}
path('M-18 2V-42C-18 -58 18 -58 18 -42V2Z','#0d0c0e')
})
path('M352 540Q438 438 468 314H492Q526 438 648 540Z','#6d6a6444')
path('M392 540Q456 444 476 314H484Q504 444 584 540Z','#c8c4b838')
for(let i=0;i<16;i++){
const fx=((i*78+time*16*(i%2?1:-.7))%1140+1140)%1140-90
const fy=316+sin(i*1.7)*34+(i%3)*26
shade(fx,fy,82+rand(i)*48,'#d7d4cc38')
}
hatch('#0e0d0f2a',.64,4)
hatch('#f2efe814',-.52,7)
const vg=c.createRadialGradient(480,270,190,480,270,560)
vg.addColorStop(0,'#0e0d0f00');vg.addColorStop(1,'#0b0a0cb8')
bg(vg)
text('REBECCA  ·  MANDERLEY  ·  1940',480,506,13,'#dfdbd2','Georgia',600)
noise(2800,'#ebe8e01c')
```

### O14 · 青山翠谷

```json
{"parts":["brush","paper"],"events":["1941 原海报金黄天际与威尔士深绿山谷水粉铺色","矿井卷扬架、煤黑渣山与阶梯石屋剪影展开","矿工头灯微光摇曳，歌声陪伴沿山路归家"]}
```

```js
bg(grad('#ebd05e','#d3a43b',290))
box(0,270,960,270,'#1e342c')
for(let i=0;i<44;i++){
const x=rand(i*11)*960,y=24+rand(i*17)*190,w=46+rand(i*5)*96
box(x,y,w,10+rand(i)*12,i%2?'#f6e38f44':'#c8922f33',5)
}
path('M-10 256L134 166L298 228L478 144L674 218L848 158L970 212V350H-10Z','#466941')
path('M-10 256L134 166L298 228L478 144L674 218L848 158L970 212','#1c2a1d',3)
path('M-10 318L186 226L374 282L572 206L784 274L970 232V420H-10Z','#254537')
path('M-10 318L186 226L374 282L572 206L784 274L970 232','#14221d',3.2)
path('M524 316L632 162L748 316Z','#151817')
local(664,274,0,()=>{
line(-26,44,-10,-124,'#151817',5);line(26,44,10,-124,'#151817',5)
line(10,-124,62,44,'#151817',4.5)
for(let y=-104;y<=20;y+=28)line(-18,y,18,y,'#151817',2.5)
ring(0,-126,24,'#151817',4.5)
for(let sp=0;sp<6;sp++){
const a=time*1.3+sp*pi/3
line(0,-126,cos(a)*23,-126+sin(a)*23,'#151817',2)
}
box(-72,-112,18,156,'#181b1a')
for(let s=0;s<6;s++){
const sx=-64+s*22+sin(time*1.5+s)*8,sy=-122-s*12
dot(sx,sy,12+s*4,'#25292444')
}
})
for(let i=0;i<7;i++){
const cx=58+i*56,cy=364-i*14
box(cx,cy-36,48,38,i%2?'#36493f':'#2a3b34')
path('M'+(cx-4)+' '+(cy-36)+'L'+(cx+24)+' '+(cy-54)+'L'+(cx+52)+' '+(cy-36)+'Z','#161e1b')
box(cx+8,cy-26,10,12,'#f2c95b');box(cx+28,cy-26,10,12,'#e5b344')
box(cx+34,cy-60,7,14,'#18201d')
}
path('M-10 422Q280 378 580 416Q790 442 970 402V540H-10Z','#17261f')
path('M-10 468Q310 426 620 460Q810 482 970 448V540H-10Z','#111b17')
for(let m=0;m<6;m++){
const mx=((148+m*96+u*210)%1040)-40
const my=444+sin(m*1.4)*14+Math.abs(sin(time*5.5+m))*3
local(mx,my,0,()=>{
const step=sin(time*5.5+m)*7
line(-3,-22,-4+step,4,'#0d1210',5.5);line(3,-22,4-step,4,'#0d1210',5.5)
path('M-11 -20L-9 -52H9L11 -20Z','#0d1210')
dot(0,-61,8.5,'#0d1210');box(-10,-69,22,4.5,'#0d1210',2)
dot(9,-63,3.2,'#ffe484')
shade(14,-63,24,'#ffd86655')
})
}
c.strokeStyle='#151d18';c.lineWidth=12;c.strokeRect(6,6,948,528)
text('HOW GREEN WAS MY VALLEY  ·  1941',480,508,14,'#ebd05e','Georgia',700)
noise(1600,'#14201824')
```

### O15 · 忠勇之家

```json
{"parts":["brush","paper"],"events":["二战英国四色石印海报告白与被炸毁的教堂穹顶","金色天光穿过破碎木梁照亮坚守唱诗的村民剪影","喷火式战机编队掠过屋顶破洞，战时标语升起"]}
```

```js
bg('#ebe0c4')
box(168,36,624,254,'#607e92')
for(let i=0;i<7;i++)shade(240+i*86,104+sin(i*1.9)*28,74,'#f3ead288')
const spShift=u*460-80
for(let k=0;k<3;k++){
const sx=270+spShift-k*66,sy=114+k*24-sin(u*pi)*26
local(sx,sy,-.18,()=>{
c.scale(.72-k*.08,.72-k*.08)
path('M-34 0L38 0L46 4L38 8L-34 6L-44 12V-6Z','#2b3f4c')
path('M-6 -32C8 -32 16 -12 16 0C16 14 8 34 -6 34C-14 26 -14 -24 -6 -32Z','#2b3f4c')
dot(4,-18,4,'#9e3a2b');dot(4,18,4,'#9e3a2b')
})
}
for(let i=0;i<4;i++){
beam(340+i*92,52,58,410,'#f8e8b836',.28)
}
path('M0 0H242L218 88L254 152L204 206V450H0Z','#314a3e')
path('M960 0H718L744 92L702 158L756 218V450H960Z','#314a3e')
for(const [x1,y1,x2,y2] of [[190,64,342,118],[214,132,318,162],[772,72,624,126],[748,144,650,174]]){
line(x1,y1,x2,y2,'#1e2e27',8)
line(x1,y1+4,x2,y2+4,'#9e3a2b',2.5)
}
path('M426 392V226C426 172 534 172 534 226V392Z','#24372e')
path('M440 384V232C440 188 520 188 520 232V384Z','#4c6a7d')
line(480,192,480,384,'#24372e',5);line(440,276,520,276,'#24372e',4)
box(164,382,632,68,'#1d2d26')
for(let i=0;i<11;i++){
const px=238+i*48,h=38+rand(i*7)*16
path('M'+(px-14)+' 392L'+(px-11)+' '+(392-h)+'Q'+px+' '+(384-h)+' '+(px+11)+' '+(392-h)+'L'+(px+14)+' 392Z','#16221c')
dot(px,376-h,8.5,'#16221c')
}
const rise=ease(phase(.2,1.6))
box(0,442,960,98,'#9e3a2b')
box(0,438,960,5,'#ebe0c4')
text('MRS. MINIVER  ·  LONDON 1942',480,486+(1-rise)*22,30,'#ebe0c4','Georgia',800)
text('ENDURE  ·  HOME FRONT LITHOGRAPH',480,518,12,'#f4d898','Georgia',700)
c.strokeStyle='#ebe0c4';c.lineWidth=14;c.strokeRect(7,7,946,526)
hatch('#21302820',.55,5)
noise(2000,'#1f282222')
```

### O16 · 卡萨布兰卡

```json
{"parts":["brush","paper"],"events":["好莱坞片厂柔光黑白下里克咖啡馆百叶窗斜影落下","旋转吊扇与探照灯光柱划破烟雾弥漫的夜室","里克礼帽剪影与一点琥珀烟火定格经典剧照光影"]}
```

```js
bg(grad('#0d0d0f','#2d2d30'))
path('M512 468V154C512 82 624 58 672 58C720 58 832 82 832 154V468Z','#232326')
path('M536 468V162C536 102 626 82 672 82C718 82 808 102 808 162V468Z','#3b3b40')
beam(892,24,132,760,'#f2f0e826',.68+.14*sin(time*.85))
beam(120,-30,115,690,'#f2f0e818',-.44+.05*cos(time*.7))
local(664,134,0,()=>{
for(let b=0;b<4;b++){
const a=time*1.35+b*pi/2
path('M0 0L'+(cos(a)*118)+' '+(sin(a)*28-6)+'L'+(cos(a)*118)+' '+(sin(a)*28+6)+'Z','#101012aa')
}
dot(0,0,10,'#101012')
})
shade(338,242,218,'#e7e4dc58')
local(342,356,0,()=>{
path('M-164 190L-126 16Q-68 -24 0 -22Q72 -24 128 18L164 190Z','#121214')
path('M-46 -20L-64 -48L-16 -24Z','#1a1a1d');path('M46 -20L64 -48L16 -24Z','#1a1a1d')
path('M-22 -18L0 42L22 -18Z','#dcdad2')
path('M-18 -8L0 0L18 -8L18 6L0 -2L-18 6Z','#101012')
path('M-44 -96C-44 -148 44 -148 44 -96C44 -52 28 -22 0 -18C-28 -22 -44 -52 -44 -96Z','#1b1b1e')
path('M36 -112C45 -92 42 -62 24 -34','#f5f2ea88',3.2)
dot(18,-96,2.8,'#ffffff')
path('M-84 -128Q0 -150 92 -120Q12 -114 -84 -128Z','#0f0f11')
path('M-52 -134L-38 -182Q4 -192 44 -178L56 -128Z','#121214')
path('M-48 -140Q4 -148 52 -136','#d9d6ce88',4.5)
dot(88,-56,4.2,'#e58632')
shade(88,-56,28,'#e5863266')
line(44,-46,85,-55,'#d4d0c8',2.4)
})
for(let s=0;s<5;s++){
const f=(u*1.1+s/5)%1
const sx=430+sin(time*1.8+s*1.5)*28+f*46,sy=296-f*235
c.save();c.globalAlpha=(1-f)*.26
path('M'+sx+' '+sy+'Q'+(sx-24)+' '+(sy-28)+' '+(sx+18)+' '+(sy-58),'#f2f0ea',7+f*14)
c.restore()
}
for(let i=0;i<9;i++){
local(480,26+i*62,-.28,()=>{
box(-620,0,1240,22,'#07070966')
})
}
const vg=c.createRadialGradient(480,270,180,480,270,560)
vg.addColorStop(0,'#0a0a0c00');vg.addColorStop(1,'#060608c4')
bg(vg)
box(0,0,960,26,'#08080a');box(0,514,960,26,'#08080a')
text("CASABLANCA  ·  RICK'S CAFÉ AMÉRICAIN  ·  1942",480,531,11,'#e7dfd1','Georgia',600)
noise(1800,'#f2efe616')
```

### O17 · 与我同行

```json
{"parts":["brush","paper"],"events":["逆光哥特彩色玻璃铅条骨架与沙特尔蓝红宝石边框展开","窗顶金色星章玫瑰窗与格里赛尔剪影唱诗班点亮","随日光移动的彩色光柱洒向教堂地面"]}
```

```js
bg('#0c111e')
const sunShift=sin(time*.65)*145
for(let i=0;i<3;i++){
const col=['#2b65b832','#c93d3a2c','#e6b24432'][i]
beam(340+i*140,180,82,420,col,-.28+sunShift*.0014)
}
const lancets=[248,480,712]
for(let li=0;li<3;li++){
const lx=lancets[li],w=li===1?196:148,topY=li===1?46:84
c.save()
c.beginPath()
c.moveTo(lx-w/2,446);c.lineTo(lx-w/2,topY+92)
c.quadraticCurveTo(lx-w/2,topY+12,lx,topY)
c.quadraticCurveTo(lx+w/2,topY+12,lx+w/2,topY+92)
c.lineTo(lx+w/2,446);c.closePath()
c.clip()
const cols=['#1f4f9c','#a82c2f','#266d5c','#d99a34','#2d68b8','#c44332']
for(let r=0;r<12;r++){
for(let k=0;k<6;k++){
const px=lx-w/2+k*(w/6),py=topY+r*34
const pulse=.82+.18*sin(time*1.6+r+k+li)
c.globalAlpha=pulse
box(px,py,w/6+1,35,cols[(r*3+k+li)%cols.length])
c.globalAlpha=1
c.strokeStyle='#0c0e14';c.lineWidth=3.2;c.strokeRect(px,py,w/6,34)
}
}
if(li===1){
dot(lx,topY+108,58,'#e5ab3e')
ring(lx,topY+108,58,'#0c0e14',6);ring(lx,topY+108,42,'#9c282b',6)
for(let r=0;r<8;r++){
const a=r*pi/4+u*.2
path('M'+lx+' '+(topY+108)+'L'+(lx+cos(a)*46)+' '+(topY+108+sin(a)*46)+'L'+(lx+cos(a+.22)*18)+' '+(topY+108+sin(a+.22)*18)+'Z','#fff2be')
}
box(lx-82,306,164,142,'#d4ccb8aa')
path('M'+(lx-28)+' 448L'+(lx-20)+' 332H'+(lx+20)+'L'+(lx+28)+' 448Z','#181a22')
box(lx-8,332,16,7,'#f6efe0')
dot(lx,316,15,'#dfd7c5');ring(lx,316,15,'#181a22',3)
for(const s of [-1,1]){
path('M'+(lx+s*56-16)+' 448L'+(lx+s*56-12)+' 362H'+(lx+s*56+12)+'L'+(lx+s*56+16)+' 448Z','#232630')
dot(lx+s*56,348,11,'#dfd7c5');ring(lx+s*56,348,11,'#181a22',2.5)
}
for(let st=0;st<4;st++)line(lx-90,260+st*6,lx+90,260+st*6,'#0c0e14',1.6)
for(let n=0;n<5;n++){
const nx=lx-64+n*32,ny=264+sin(n*1.7)*10
dot(nx,ny,4.5,'#0c0e14');line(nx+4,ny,nx+4,ny-18,'#0c0e14',2)
}
}
shade(lx+sunShift*.55,210,165,'#fff2c468')
c.restore()
path('M'+(lx-w/2)+' 446V'+(topY+92)+'Q'+(lx-w/2)+' '+(topY+12)+' '+lx+' '+topY+'Q'+(lx+w/2)+' '+(topY+12)+' '+(lx+w/2)+' '+(topY+92)+'V446Z','#090d17',7)
}
box(0,446,960,94,'#0a0e18')
for(let i=0;i<9;i++){
const rx=180+i*76+sunShift*.25,ry=472+(i%2)*18
shade(rx,ry,48,['#2d68b844','#c93d3a3a','#e5ab3e44'][i%3])
}
text('GOING MY WAY  ·  ST. DOMINIC CHAPEL  ·  1944',480,522,12,'#e7dfd1','Georgia',600)
noise(900,'#fff2d016')
```

### O18 · 失去的周末

```json
{"parts":["brush","paper"],"events":["泛黄稿纸与红色页边线上的 pica 打字机网格展开","等宽字符逐行敲出第三大道高架铁轨与当铺三球","唯一橙色色带叠打片名与移动字车，色带浓淡不匀"]}
```

```js
bg(grad('#f2e6cf','#e3d3b4'))
line(92,0,92,540,'#c95c4866',1.6)
line(96,0,96,540,'#c95c4833',1)
const cols=60,rows=26,cw=13.4,rh=18.2,ox=106,oy=44
const total=cols*rows
const typed=Math.floor(total*clamp(phase(0,4.2)*.92+.08))
const glyphs=' .:-=+*#%@'
c.textAlign='center'
for(let r=0;r<rows;r++){
for(let col=0;col<cols;col++){
const idx=r*cols+col
if(idx>typed)break
const x=ox+col*cw,y=oy+r*rh
let d=0,accent=false
const bH=8+Math.floor(rand(Math.floor(col/5)*13)*9)
if(r>=26-bH&&(col<20||col>42))d=.52+.22*rand(idx)
if(d>.4&&r%3===1&&col%3===1)d=.14
if(Math.hypot(col-13,r-9)<2.6||Math.hypot(col-10.5,r-12.5)<2.3||Math.hypot(col-15.5,r-12.5)<2.3){
d=.88;accent=true
}
const bx=Math.abs(col-31)
if((r>=5&&r<=10&&bx<=2)||(r>=11&&r<=23&&bx<=6)){
d=.78-.08*bx+.15*sin(r+time)
if(r>=14&&r<=19&&bx<=4){d=.25;accent=r===16}
}
if(r===21||r===22||(r>22&&col%8===0))d=Math.max(d,.86)
if(d===0&&rand(idx*7)>.86)d=.12
if(d>.08){
const ch=glyphs[Math.min(9,Math.floor(clamp(d)*9.9))]
const inkAlpha=.58+.42*rand(idx*3)
c.fillStyle=accent?'#cf6d28':'rgba(28,25,23,'+inkAlpha.toFixed(2)+')'
c.font=(d>.75?'700 ':'500 ')+'14px "Menlo","Courier New"'
c.fillText(ch,x,y)
}
}
}
const titleStr='THE LOST WEEKEND · 1945'
const showN=Math.floor(titleStr.length*ease(phase(1.2,3.6)))
c.font='700 17px "Menlo","Courier New"'
c.textAlign='left'
c.fillStyle='#cf6d28'
c.fillText(titleStr.slice(0,showN),326,336)
const curRow=Math.min(rows-1,Math.floor(typed/cols)),curCol=typed%cols
const curX=ox+curCol*cw,curY=oy+curRow*rh
if(typed<total){
box(curX-5,curY-12,10,15,'#cf6d2855')
line(curX,curY+4,curX,curY+16,'#1c1917',2)
}
box(96,502,812,20,'#26221e',3)
for(let i=0;i<=60;i+=2){
line(ox+i*cw,502,ox+i*cw,i%10===0?516:510,'#e7dfd1',1)
}
noise(1500,'#3a2e1e1c')
```

### O19 · 黄金时代

```json
{"parts":["brush","paper"],"events":["1946 战后画报铜版纸双页与中缝折痕展开","深焦半调黑白摄影呈现延伸至地平线的 B-17 机群坟场","专色橙版归乡身影步入机头队列，画报专栏与网点定格"]}
```

```js
bg('#6e6357')
c.save();c.shadowColor='#14100d77';c.shadowBlur=24;c.shadowOffsetY=8
box(56,34,848,472,'#ece5d6',3)
c.restore()
const px=82,py=66,pw=796,ph=292
c.save();c.beginPath();c.rect(px,py,pw,ph);c.clip()
box(px,py,pw,166,grad('#a8a49c','#e3ded2',232))
box(px,py+166,pw,126,grad('#8a857c','#2e2b27',358))
const vpX=480,vpY=230
for(let depth=9;depth>=0;depth--){
const f=1-depth/10,scale=.16+f*f*.98
const y=vpY+10+f*f*112
for(const side of [-1,1]){
const x=vpX+side*(44+f*f*310)
local(x,y,0,()=>{
c.scale(scale,scale)
path('M-118 -6L118 -6L108 8L-108 8Z','#3a3733')
for(const eng of [-64,-34,34,64])dot(eng,0,8,'#1b1917')
dot(0,-8,26,'#57534d');dot(0,-8,20,'#cfc9bc')
ring(0,-8,19,'#23201d',2.2);line(-18,-8,18,-8,'#23201d',1.5);line(0,-27,0,11,'#23201d',1.5)
path('M-6 -32L0 -74L8 -32Z','#2d2a26')
})
}
}
const walk=ease(phase(.2,4.6))
const vx=480,vy=248+walk*88,vs=.32+walk*.62
local(vx,vy,0,()=>{
c.scale(vs,vs)
path('M-12 0L-9 -42H9L12 0Z','#d8732c')
dot(0,-52,9,'#d8732c')
const st=sin(time*5.5)*8
line(-4,-4,-6+st,24,'#d8732c',5);line(4,-4,6-st,24,'#d8732c',5)
})
for(let hx=px;hx<px+pw;hx+=9){
for(let hy=py;hy<py+ph;hy+=9){
const r=1.1+1.1*sin(hx*.09+hy*.07)
dot(hx,hy,r,'#1a17152e')
}
}
c.restore()
c.strokeStyle='#1c1917';c.lineWidth=1.4;c.strokeRect(px,py,pw,ph)
box(82,66,94,38,'#d45a28')
text('1946',129,94,25,'#f5efe0','Helvetica Neue',900)
text('THE BEST YEARS OF OUR LIVES',274,386,16,'#1c1917','Georgia',800)
text('SCRAPPED B-17 GRAVEYARD · DEEP FOCUS PHOTO ESSAY',678,386,10.5,'#4a4239','Georgia',600)
for(let col=0;col<4;col++){
const cx=84+col*198+(col>=2?16:0)
for(let r=0;r<7;r++){
box(cx,400+r*11,168*(.7+.3*rand(col*17+r)),4.2,'#2d2823bb')
}
}
const gut=c.createLinearGradient(462,0,498,0)
gut.addColorStop(0,'#1c191700');gut.addColorStop(.5,'#1c191744');gut.addColorStop(1,'#1c191700')
box(462,34,36,472,gut)
line(480,34,480,506,'#1c191755',1)
noise(1000,'#2b241c18')
```

### O20 · 君子协定

```json
{"parts":["brush","paper"],"events":["40 年代杂志铅笔构图辅助线与酒店前台透视起稿","平行石墨排线逐层铺出前台礼宾与钥匙格墙面","一笔暖橙彩铅落于登记簿，礼貌而冰冷的拒绝定格"]}
```

```js
bg(grad('#f0e6d2','#e4d7be'))
const sketch=ease(phase(0,1.6)),shadeP=ease(phase(1.0,4.2))
const vpX=588,vpY=232
c.save();c.globalAlpha=.36*sketch
for(const [x,y] of [[60,40],[60,232],[60,490],[900,40],[900,490],[240,540],[420,540]]){
line(x,y,vpX,vpY,'#5e5346',.9)
}
line(40,232,920,232,'#5e5346',.8)
c.restore()
local(0,0,0,()=>{
c.globalAlpha=sketch
box(122,74,316,196,'#ddd0b8')
c.strokeStyle='#383028';c.lineWidth=2;c.strokeRect(122,74,316,196)
for(let gx=122;gx<=438;gx+=39.5)line(gx,74,gx,270,'#4f443888',1.2)
for(let gy=74;gy<=270;gy+=39)line(122,gy,438,gy,'#4f443888',1.2)
for(let r=0;r<4;r++)for(let k=0;k<7;k++){
if(rand(r*13+k)>.35)dot(142+k*39.5,96+r*39,4.5,'#4b4034aa')
}
box(484,96,174,64,'#e8dcc4')
c.strokeStyle='#383028';c.lineWidth=1.8;c.strokeRect(484,96,174,64)
text('HOTEL DESK',571,126,13,'#383028','Georgia',700)
text('RESERVATIONS ONLY',571,146,9,'#5c5042','Georgia',600)
c.globalAlpha=1
})
local(342,298,0,()=>{
shade(0,-42,88,'#3d342b33')
path('M-76 32L-58 -58Q0 -74 58 -58L76 32Z','#362f28')
path('M-18 -58L0 -14L18 -58Z','#efe5d0')
path('M-10 -44L0 -38L10 -44L10 -34L0 -40L-10 -34Z','#2a241e')
path('M-28 -106C-28 -144 28 -144 28 -106C28 -74 16 -58 0 -58C-16 -58 -28 -74 -28 -106Z','#e5d7be')
path('M-28 -106C-28 -144 28 -144 28 -106C28 -74 16 -58 0 -58C-16 -58 -28 -74 -28 -106Z','#2d261f',2.4)
path('M-30 -112Q-26 -148 4 -146Q32 -144 30 -110Q8 -124 -30 -112Z','#2b251e')
line(-14,-104,-4,-104,'#2b251e',2);line(6,-104,16,-104,'#2b251e',2)
line(-8,-82,8,-84,'#2b251e',1.8)
})
path('M76 324H786L846 376H118Z','#dfd2ba')
path('M76 324H786L846 376H118Z','#2d261f',2.6)
path('M118 376H846V488H118Z','#c7b99f')
path('M118 376H846V488H118Z','#2d261f',2.4)
path('M216 346C216 326 254 326 254 346Z','#4a4035');box(212,346,46,6,'#2d261f',2)
const accentP=ease(phase(1.8,3.8))
local(486,348,-.04,()=>{
path('M-64 -16L58 -16L74 18L-48 18Z','#f6eedb')
path('M-64 -16L58 -16L74 18L-48 18Z','#2d261f',2)
line(-2,-16,14,18,'#2d261f',1.5)
if(accentP>.02){
for(let k=0;k<6;k++){
line(-44,k*4-10,-44+94*accentP,k*4-10,'#d47a32bb',2.2)
}
}
})
path('M676 540L712 378Q786 352 872 384L908 540Z','#2b2520')
dot(756,432,7,'#d47a32')
c.save();c.globalAlpha=.24+.48*shadeP
for(let i=0;i<68;i++){
const y=378+i*1.6
line(122,y,842,y+sin(i*.4)*2,'#2c251e28',1)
}
hatch('#2c251e26',.58,6)
hatch('#695a491c',-.62,9)
c.restore()
path('M152 354L694 354','#fff9ec66',5)
text("GENTLEMAN'S AGREEMENT  ·  1947  ·  GRAPHITE ILLUSTRATION",480,516,12,'#3a3128','Georgia',600)
noise(1700,'#3b31261e')
```

### O21 · 王子复仇记

```json
{"parts":["solid"],"events":["艾尔西诺湿石城垛与高耸古塔在深焦体积雾中现身","月光反照雨湿石道与远处翻涌白沫海浪","唯一暖橙火炬伫立雾中城头，深焦镜头缓缓推进"]}
```

```js
scene.background=new T.Color(0x2c3035)
scene.fog=new T.FogExp2(0x8c929a,.062)
key.color.set(0xe4ecf5);key.intensity=2.6;key.position.set(-10,14,6)
const moonRim=new T.DirectionalLight(0xcbd5e1,1.6);moonRim.position.set(8,10,-16);scene.add(moonRim)
const torchGlow=new T.PointLight(0xe07b2c,4.5,14);torchGlow.position.set(1.7,1.4,-11.5);scene.add(torchGlow)
for(let i=0;i<24;i++){
const z=3-i*1.15
mesh(new T.BoxGeometry(5.2,.32,1.12),i%3?0x393d42:0x2a2d32,0,-1.15,z,{roughness:i%2?.12:.45,metalness:.25})
}
for(let i=0;i<15;i++){
const z=2.5-i*1.85
for(const s of [-1,1]){
mesh(new T.BoxGeometry(1.15,2.2,1.82),0x484b50,s*3.15,-.1,z,{roughness:.82})
if(i%2===0){
mesh(new T.BoxGeometry(1.22,.95,1.08),0x62666c,s*3.15,1.45,z,{roughness:.75})
}
}
}
mesh(new T.CylinderGeometry(3.4,3.8,14,20),0x4f5359,0,4.5,-24.5,{roughness:.85})
for(let b=0;b<12;b++){
const a=b*pi/6
mesh(new T.BoxGeometry(.85,1.1,.85),0x6e737a,cos(a)*3.35,11.6,-24.5+sin(a)*3.35,{roughness:.8})
}
mesh(new T.BoxGeometry(1.2,5.6,1.2),0x4e5258,-2.7,1.7,-13.5,{roughness:.8})
mesh(new T.BoxGeometry(1.2,5.6,1.2),0x4e5258,2.7,1.7,-13.5,{roughness:.8})
mesh(new T.BoxGeometry(6.8,1.2,1.3),0x565a60,0,4.6,-13.5,{roughness:.78})
const foams=[]
for(let i=0;i<22;i++){
const f=mesh(new T.BoxGeometry(3.4+rand(i)*2.4,.12,1.2+rand(i+5)*1.4),0xdde2e8,7.5+rand(i*7)*9,-3.4,-i*1.3+2,{roughness:.3,emissive:0x9aa4b0,emissiveIntensity:.35})
foams.push({f,bx:f.position.x,ph:rand(i)*6.28})
}
mesh(new T.CylinderGeometry(.22,.32,1.3,10),0x1a1c1f,1.7,-.3,-11.5,{roughness:.5})
const flame=mesh(new T.ConeGeometry(.26,.72,10),0xe88834,1.7,.68,-11.5,{emissive:0xe07b2c,emissiveIntensity:2.2})
const prince=new T.Group();prince.position.set(-.65,-.95,-10.2);group.add(prince)
prince.add(mesh(new T.ConeGeometry(.42,1.65,10),0x15171a,0,.85,0,{roughness:.7}),mesh(new T.SphereGeometry(.2,10,8),0xbfc5cc,0,1.82,0,{roughness:.5}))
return {scene,camera,update(t){
const s=t*params.speed,p=s/6
flame.scale.set(1+.12*sin(s*14),1+.18*cos(s*11),1)
torchGlow.intensity=4.2+.9*sin(s*13)
for(const fm of foams){
fm.f.position.x=fm.bx-sin(s*1.8+fm.ph)*1.1
}
camera.position.set(.55*sin(s*.55),1.55-.25*ease(p),4.8-ease(p)*9.8)
camera.lookAt(-.2,1.35,-20)
}}
})
c.save()
const vg=c.createRadialGradient(960,540,340,960,540,1040)
vg.addColorStop(0,'rgba(18,20,24,0)');vg.addColorStop(1,'rgba(10,12,15,0.74)')
c.fillStyle=vg;c.fillRect(0,0,1920,1080)
const gf=Math.floor(time*24)
for(let i=0;i<360;i++){
c.fillStyle='rgba(232,236,242,0.16)'
c.fillRect(rand(i*19+gf)*1920,rand(i*37+gf)*1080,2.5,2.5)
}
c.fillStyle='#0d0e11';c.fillRect(0,0,1920,68);c.fillRect(0,1012,1920,68)
c.fillStyle='#e7dfd1';c.font='600 22px "Georgia"';c.textAlign='left';c.fillText('HAMLET  ·  ELSINORE CASTLE  ·  1948',76,43)
c.textAlign='right';c.fillStyle='#e07b2c';c.fillText('DEEP-FOCUS MONOCHROME · SEA MIST',1844,43)
c.restore()
```

### O22 · 国王班底

```json
{"parts":["brush","paper"],"events":["南方竞选木活字凸版红蓝黑三色错位压印米黄纸面","粗木纹实底与半调演讲肖像、欢呼人群剪影浮现","第四版专色橙印竞选星章落版，震撼口号定格"]}
```

```js
bg('#e7d8ae')
c.strokeStyle='#181615';c.lineWidth=10;c.strokeRect(42,26,876,488)
c.strokeStyle='#b83226';c.lineWidth=3;c.strokeRect(56,40,848,460)
box(72,56,816,104,'#1c3557')
for(let y=60;y<158;y+=5)line(72,y,888,y,'#e7d8ae22',1.2)
text('VOTE  WILLIE  STARK',483,128,62,'#b8322655','Helvetica Neue',900)
text('VOTE  WILLIE  STARK',480,126,62,'#f2e6c6','Helvetica Neue',900)
local(232,292,0,()=>{
dot(3,3,102,'#d6752a66')
dot(0,0,100,'#f2e6c6');ring(0,0,100,'#181615',6);ring(0,0,90,'#b83226',2.5)
c.save();c.beginPath();c.arc(0,0,88,0,pi*2);c.clip()
path('M-64 92L-48 18Q0 4 48 18L64 92Z','#1c3557')
path('M-14 14L0 48L14 14Z','#f2e6c6')
dot(0,-24,26,'#181615')
path('M34 26L58 -36','#181615',16);dot(62,-44,13,'#181615')
for(let x=-88;x<=88;x+=8)for(let y=-88;y<=88;y+=8)dot(x,y,1.6,'#18161544')
c.restore()
})
const stamp=ease(phase(.2,1.6))
c.save();c.globalAlpha=stamp
text('THE',620,236,56,'#181615','Georgia',900)
text('PEOPLE',624,316,84,'#1c355744','Helvetica Neue',900)
text('PEOPLE',620,312,84,'#b83226','Helvetica Neue',900)
box(384,330,474,10,'#181615')
text('SHALL  RULE  THE  STATE',620,368,26,'#181615','Georgia',800)
c.restore()
const badge=ease(phase(1.4,2.8))
local(798,214,-.18+badge*.18,()=>{
c.scale(.5+badge*.5,.5+badge*.5)
dot(0,0,46,'#d6752a');ring(0,0,46,'#181615',3.5)
c.beginPath()
for(let i=0;i<10;i++){
const r=i%2?14:32,a=-pi/2+i*pi/5
if(i===0)c.moveTo(cos(a)*r,sin(a)*r);else c.lineTo(cos(a)*r,sin(a)*r)
}
c.closePath();c.fillStyle='#f2e6c6';c.fill()
})
box(72,418,816,66,'#181615')
for(let i=0;i<22;i++){
const cx=94+i*37,waveH=sin(time*5.2+i*1.3)*8
dot(cx,428,11,'#181615')
if(i%3===0)line(cx+8,426,cx+12,396+waveH,'#181615',5)
}
text("ALL THE KING'S MEN  ·  CAMPAIGN RALLY  ·  1949",480,460,16,'#e7d8ae','Georgia',700)
for(let y=40;y<500;y+=7)line(56,y,904,y,'#e7d8ae1c',1.4)
noise(1900,'#3b2b1824')
```

### O23 · 彗星美人

```json
{"parts":["brush","paper"],"events":["赫希菲尔德式流畅粗细墨线在奶油画纸上连绵滑出","百老汇派对人物夸张侧影、黑礼服色块与高脚杯成型","一抹剧场暖橙光带与手写签名定格剧场版漫画神韵"]}
```

```js
bg('#fcf6e8')
const drawP=ease(phase(0,3.6))
function sweep(pts,prog,col,w=3.2){
const n=pts.length-1,end=n*clamp(prog)
if(end<=.02)return
c.save();c.strokeStyle=col;c.lineCap='round';c.lineJoin='round'
for(let i=0;i<Math.floor(end);i++){
const f=i/n
c.lineWidth=w*(.55+.85*Math.abs(sin(f*pi*3+.4)))
c.beginPath();c.moveTo(pts[i][0],pts[i][1]);c.lineTo(pts[i+1][0],pts[i+1][1]);c.stroke()
}
const k=Math.floor(end),rem=end-k
if(k<n&&rem>0){
c.lineWidth=w*.8
c.beginPath();c.moveTo(pts[k][0],pts[k][1])
c.lineTo(pts[k][0]+(pts[k+1][0]-pts[k][0])*rem,pts[k][1]+(pts[k+1][1]-pts[k][1])*rem);c.stroke()
}
c.restore()
}
const scarfP=ease(phase(.8,3.2))
if(scarfP>.02){
path('M176 374Q346 292 508 338Q642 376 774 282Q664 416 492 384Q334 356 176 374Z','#e0782c')
}
const blockA=ease(phase(.6,2.2))
c.save();c.globalAlpha=blockA
path('M244 520C258 410 318 332 378 312L448 314C504 342 544 418 558 520Z','#141210')
path('M334 156C328 74 446 66 462 146C426 118 368 124 334 156Z','#141210')
dot(344,108,24,'#141210')
path('M676 520L694 342Q748 322 798 344L818 520Z','#181614')
path('M732 332L748 386L764 332Z','#fcf6e8')
path('M734 346L748 354L762 346L762 358L748 350L734 358Z','#141210')
c.restore()
const facePts=[[354,154],[344,192],[346,232],[366,262],[398,274],[432,262],[450,236],[466,226],[452,208],[456,174],[448,148]]
sweep(facePts,drawP,'#141210',4.2)
const armPts=[[418,274],[432,312],[492,324],[548,292],[588,242],[618,228]]
sweep(armPts,ease(phase(.4,3.4)),'#141210',4)
if(drawP>.45){
path('M378 182Q396 164 416 178','#141210',3.4)
path('M426 178Q440 164 452 176','#141210',3.0)
dot(402,196,4.5,'#141210');dot(438,194,4.5,'#141210')
path('M406 238Q426 246 444 232','#141210',3.2)
for(let i=0;i<9;i++){
const a=.25+i*.32
dot(396+cos(a)*42,302+sin(a)*28,4.2,'#fcf6e8')
ring(396+cos(a)*42,302+sin(a)*28,4.2,'#141210',1.6)
}
local(626,210,.14+.05*sin(time*2.2),()=>{
path('M-26 -24H26L0 10Z','#fcf6e8')
path('M-26 -24H26L0 10Z','#141210',2.8)
path('M-16 -10H16L0 8Z','#e0782c55')
line(0,10,0,46,'#141210',2.8);line(-16,46,16,46,'#141210',3)
dot(5,-8,4.5,'#141210')
})
}
const criticPts=[[718,248],[714,284],[700,302],[716,312],[724,332],[758,332],[782,304],[784,262],[762,238],[728,238]]
sweep(criticPts,ease(phase(.7,3.8)),'#141210',3.6)
if(drawP>.65){
ring(732,276,12,'#141210',2.2);dot(732,276,3.5,'#141210')
path('M722 288Q732 318 742 336','#141210',1.4)
}
const sig=ease(phase(2.2,4.4))
c.save();c.globalAlpha=sig
text('ALL ABOUT EVE',178,108,34,'#141210','Georgia',700)
line(66,120,292,120,'#e0782c',3)
text('BROADWAY · 1950 · CARICATURE',178,142,11,'#4a4138','Georgia',600)
text('Fasten your seatbelts...',732,126,18,'#141210','Georgia',600)
c.restore()
noise(700,'#1c191712')
```

### O24 · 一个美国人在巴黎

```json
{"parts":["brush","paper"],"events":["杜飞式钴蓝、柠檬黄与玫瑰红透明水彩自由平铺","轻快蓝黑墨线错位勾勒巴黎协和广场方尖碑与喷泉","两位芭蕾舞者跃过色块与彩带，巴黎浪漫乐章跃动"]}
```

```js
bg('#f8f1dc')
const washes=[[248,148,225,'#255ba826'],[488,128,195,'#3574c422'],[722,162,210,'#255ba820'],[530,278,188,'#f5c63b30'],[324,338,166,'#f5c63b26'],[712,354,176,'#d85c752b'],[212,388,158,'#d85c7522'],[492,438,215,'#2b6e681e']]
for(let i=0;i<washes.length;i++){
const [wx,wy,wr,wc]=washes[i]
shade(wx+sin(time*.8+i)*8,wy+cos(time*.7+i)*5,wr,wc)
}
box(42,68,412,86,'#255ba818',28)
box(436,154,474,98,'#f5c63b1c',32)
box(118,324,724,108,'#d85c7518',36)
const inkCol='#142e57'
path('M38 318L92 262H186L212 318M244 318V238H348V318M614 318V246H734V318M768 318L812 266H918',inkCol,2.2)
for(let x=262;x<=330;x+=22)box(x,256,12,20,'#142e5733'),box(x,286,12,20,'#142e5733')
for(let x=632;x<=718;x+=22)box(x,264,12,20,'#142e5733'),box(x,292,12,20,'#142e5733')
local(478,334,0,()=>{
path('M-16 0L-10 -198L0 -226L10 -198L16 0Z',inkCol,2.5)
line(-26,0,26,0,inkCol,3);box(-22,0,44,24,'#f5c63b33');c.strokeStyle=inkCol;c.lineWidth=2.2;c.strokeRect(-22,0,44,24)
for(let y=-184;y<-24;y+=16)line(-4,y,4,y,inkCol,1.5)
})
for(const fx of [266,692]){
path('M'+(fx-36)+' 364Q'+fx+' 378 '+(fx+36)+' 364M'+(fx-24)+' 364L'+fx+' 334L'+(fx+24)+' 364',inkCol,2.2)
for(let j=-2;j<=2;j++){
const sp=sin(time*4+j)*6
path('M'+fx+' 334Q'+(fx+j*22)+' '+(284+sp)+' '+(fx+j*34)+' 352','#255ba888',1.6)
}
}
path('M28 398Q260 374 480 398T932 396',inkCol,2)
path('M64 446Q320 426 560 448T910 442','#142e5777',1.4)
const leap=Math.abs(sin(time*2.6)),dx=312+u*288,dy=378-leap*46
local(dx,dy,0,()=>{
shade(24,-34,42,'#d85c7555')
path('M0 -28Q24 -44 54 -30Q28 -14 0 -28Z','#d85c7599')
path('M0 -28Q24 -44 54 -30Q28 -14 0 -28Z',inkCol,2.2)
dot(22,-66,9,inkCol)
path('M22 -56L20 -26M20 -26L-8 14M20 -26L56 4M20 -48Q-6 -72 -18 -58M22 -48Q46 -78 62 -68',inkCol,2.6)
shade(-54,-44,36,'#255ba844')
dot(-52,-82,9.5,inkCol)
path('M-52 -72L-48 -28M-48 -28L-76 12M-48 -28L-16 8M-50 -62L-82 -44M-50 -62L-14 -72',inkCol,2.8)
})
for(let r=0;r<3;r++){
const col=['#255ba888','#f5c63b99','#d85c7588'][r]
path('M'+(92+r*34)+' '+(148+r*22)+'Q'+(290+sin(time*2+r)*42)+' '+(82+r*18)+' '+(512+r*36)+' '+(128+cos(time*2+r)*22)+'T888 '+(112+r*24),col,3.4)
}
for(let i=0;i<5;i++)bird(156+i*148+u*72,96+sin(i*1.9)*26,.62,inkCol)
text('AN AMERICAN IN PARIS  ·  PLACE DE LA CONCORDE  ·  1951',480,506,13,inkCol,'Georgia',700)
noise(1000,'#142e5714')
```

### O25 · 戏王之王

```json
{"parts":["brush","paper"],"events":["Strobridge 马戏团铬黄朱红钴蓝彩色石印海报展开","大帐篷放射红黄幕布与三圈马戏聚光舞台旋转","空中飞人凌空飞跃中央环，复古卷轴大字点亮"]}
```

```js
bg('#f2bf38')
const cx=480,cy=268
for(let i=0;i<24;i++){
const a=i*pi/12+u*.22
if(i%2===0){
local(cx,cy,a,()=>{
path('M0 0L-34 -560L34 -560Z','#cf3d2a')
})
}
}
for(let i=0;i<12;i++){
const sx=i*80
path('M'+sx+' 0H'+(sx+80)+'V48Q'+(sx+40)+' 78 '+sx+' 48Z',i%2?'#234d8a':'#cf3d2a')
path('M'+sx+' 48Q'+(sx+40)+' 78 '+(sx+80)+' 48','#181512',3.2)
dot(sx+40,68,5,'#f2bf38')
}
for(const [rx,rr] of [[218,84],[742,84],[480,108]]){
c.save();c.translate(rx,436);c.scale(1,.32)
dot(0,0,rr,'#234d8a');ring(0,0,rr,'#f6ebd2',6);ring(0,0,rr+5,'#181512',3.5)
c.restore()
}
dot(cx+3,cy+3,148,'#cf3d2a77')
dot(cx,cy,148,'#234d8a')
ring(cx,cy,148,'#181512',7);ring(cx,cy,136,'#f2bf38',4);ring(cx,cy,128,'#181512',2.5)
beam(cx-92,cy+118,46,240,'#f6e09534',.38)
beam(cx+92,cy+118,46,240,'#f6e09534',-.38)
const sw=sin(time*2.7)*.58
local(cx,cy-136,sw,()=>{
line(-26,0,-26,118,'#f6ebd2',2.6);line(26,0,26,118,'#f6ebd2',2.6)
line(-32,118,32,118,'#181512',5)
local(0,118,-sw*.55,()=>{
path('M-16 0L-10 34H10L16 0','#f6ebd2',4.5)
path('M-12 28L-16 74L16 74L12 28Z','#e67e2c')
path('M-12 28L-16 74L16 74L12 28Z','#181512',2.6)
dot(0,18,11,'#f6ebd2');ring(0,18,11,'#181512',2.4)
path('M-8 74L-24 114M8 74L28 106','#f6ebd2',5)
path('M-8 74L-24 114M8 74L28 106','#181512',2)
})
})
box(164,46,632,64,'#f6ebd2',8)
c.strokeStyle='#181512';c.lineWidth=4;c.beginPath();c.roundRect(164,46,632,64,8);c.stroke()
text('THE GREATEST SHOW ON EARTH',cx+2,90,33,'#234d8a55','Georgia',900)
text('THE GREATEST SHOW ON EARTH',cx,88,33,'#cf3d2a','Georgia',900)
box(242,462,476,46,'#181512',6)
c.strokeStyle='#f2bf38';c.lineWidth=2.5;c.beginPath();c.roundRect(246,466,468,38,4);c.stroke()
text('CECIL B. DEMILLE  ·  THREE-RING SPECTACLE  ·  1952',cx,491,13,'#f6ebd2','Georgia',700)
c.strokeStyle='#181512';c.lineWidth=10;c.strokeRect(5,5,950,530)
noise(1800,'#18151220')
```

### O26 · 乱世忠魂

```json
{"parts":["brush","paper"],"events":["1953 高调黑白银幕下红滤镜暗空与热带烈日晕开","哈洛纳海湾泛白浪沫翻卷拍打黑色熔岩与湿沙滩","浪中相拥剪影与礁石上唯一暖橙军号手定格银幕经典"]}
```

```js
bg(grad('#1c1c1e','#76767a',265))
box(0,252,960,288,grad('#d9d9dc','#363638',540))
const sx=676,sy=114
shade(sx,sy,175,'#ffffffaa')
dot(sx,sy,46,'#ffffff')
for(let i=0;i<6;i++){
const cx=120+i*155+sin(time*.3+i)*14,cy=168+sin(i*2.1)*22
shade(cx,cy,68,'#e8e8ec55')
}
path('M-10 256Q140 222 276 248L352 258H-10Z','#222224')
for(let i=0;i<28;i++){
box(510+rand(i*7)*320,258+i*3.2,24+rand(i*3)*54,1.6,'#ffffffaa')
}
const surge=sin(time*1.75)*26
for(let k=0;k<6;k++){
const wy=294+k*32+surge*(.35+k*.14)
c.beginPath();c.moveTo(-10,540)
for(let x=-10;x<=970;x+=12){
c.lineTo(x,wy+sin(x*.018+time*2.2+k)*11+cos(x*.045-k)*4)
}
c.lineTo(970,540);c.fillStyle=k%2?'#f4f4f6cc':'#d4d4d888';c.fill()
c.beginPath()
for(let x=0;x<=960;x+=10){
const y=wy+sin(x*.018+time*2.2+k)*11+cos(x*.045-k)*4
if(x===0)c.moveTo(x,y);else c.lineTo(x,y)
}
c.strokeStyle='#ffffff';c.lineWidth=3.5-k*.3;c.stroke()
}
const wet=c.createLinearGradient(0,418,0,540)
wet.addColorStop(0,'#98989c66');wet.addColorStop(1,'#1c1c1e')
box(0,418,960,122,wet)
local(424,394+surge*.18,0,()=>{
shade(0,18,96,'#ffffff88')
path('M-84 18Q-46 -12 -8 -8Q24 -18 58 -4Q82 4 92 22Q0 34 -84 18Z','#141416')
dot(-16,-16,16,'#141416');dot(14,-12,15,'#141416')
path('M-76 8Q-42 -12 -14 -24Q4 -30 22 -22Q54 -14 82 10','#ffffffaa',2.4)
})
path('M692 438L744 276L794 252L856 268L918 224L970 256V540H658Z','#121214')
path('M744 276L794 252L856 268','#e8e8ec55',2)
local(802,254,0,()=>{
path('M-11 0L-8 -44H8L11 0Z','#d88032')
dot(0,-54,9,'#d88032')
path('M6 -50L34 -64L38 -56L8 -46Z','#f5b856')
dot(37,-60,6,'#fff4cc')
for(let r=0;r<3;r++){
const f=(u*1.8+r/3)%1
c.save();c.globalAlpha=(1-f)*.65
ring(40,-60,12+f*46,'#f5b856',1.8,-.7,.5)
c.restore()
}
})
box(0,0,960,34,'#0d0d0f');box(0,506,960,34,'#0d0d0f')
text('FROM HERE TO ETERNITY  ·  HALONA COVE  ·  1953',480,527,11.5,'#e7dfd1','Georgia',600)
noise(2000,'#ffffff20')
```

### O27 · 码头风云

```json
{"parts":["brush","paper"],"events":["本·沙恩式灰蓝砖红赭黄蛋彩平涂与颤抖转印墨线铺开","霍博肯码头起重机、钢梁仓库与雾中货轮现身","大手长脸码头工人昂首走过木桩，屋顶白鸽盘旋"]}
```

```js
bg(grad('#c9b796','#a99573',310))
box(0,296,960,244,'#536770')
box(44,126,262,172,'#9a4938bb')
box(326,162,216,136,'#4b6472cc')
box(616,144,296,154,'#b98e54aa')
const shipX=442+u*138
local(shipX,314,0,()=>{
path('M-158 0H148L124 38H-138Z','#323e46')
box(-68,-44,116,44,'#dfd6c1');box(-22,-88,28,44,'#9a4938');box(-22,-88,28,12,'#1e1c1a')
for(let w=-52;w<=32;w+=22)dot(w,-22,4.5,'#1e1c1a')
})
function shaky(x1,y1,x2,y2,col,w=2.2){
c.beginPath();c.moveTo(x1,y1)
for(let s=1;s<=7;s++){
const f=s/7,jx=(rand(x1+y1+s*17)-.5)*3.4,jy=(rand(x2+y2+s*23)-.5)*3.4
c.lineTo(x1+(x2-x1)*f+jx,y1+(y2-y1)*f+jy)
}
c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
for(const [x1,y1,x2,y2] of [[52,296,52,130],[52,130,298,130],[298,130,298,296],[124,130,124,296],[214,130,214,296],[648,296,684,92],[684,92,864,148],[684,92,728,296],[864,148,864,244]]){
shaky(x1,y1,x2,y2,'#1e1a18',3)
}
for(let i=0;i<11;i++){
const px=56+i*88
box(px-7,332,14,116,'#2a231e')
shaky(px-7,332,px-7,448,'#161210',2)
}
wave(342,4.5,'#232d3288',5)
box(0,412,960,128,'#7c684e')
for(let y=416;y<540;y+=16)shaky(0,y,960,y,'#261e1988',1.6)
const wx=184+u*320,stride=sin(time*4.8)
local(wx,462,0,()=>{
path('M-22 -148L36 -144L46 -58L-30 -62Z','#b87f44cc')
shaky(-8,-62,-16+stride*24,28,'#181513',11)
shaky(14,-62,20-stride*24,28,'#181513',11)
shaky(-28,-146,34,-146,'#181513',4);shaky(34,-146,42,-60,'#181513',3.5)
shaky(-28,-146,-34,-60,'#181513',3.5);shaky(-34,-60,42,-60,'#181513',3.5)
shaky(-28,-132,-42-stride*16,-56,'#181513',7)
dot(-44-stride*16,-48,11,'#d4b18a');ring(-44-stride*16,-48,11,'#181513',2.2)
shaky(34,-132,50+stride*16,-58,'#181513',7)
dot(52+stride*16,-50,11,'#d4b18a');ring(52+stride*16,-50,11,'#181513',2.2)
path('M-16 -184L18 -184L14 -148L-12 -148Z','#d8b792')
shaky(-16,-184,18,-184,'#181513',2.5);shaky(18,-184,14,-148,'#181513',2.5);shaky(-16,-184,-12,-148,'#181513',2.5)
path('M-24 -184Q4 -204 32 -184L26 -178H-20Z','#1c262c')
})
for(let p=0;p<6;p++){
const bx=(180+p*126+time*48)%1040-40,by=92+sin(time*2.2+p*1.4)*26
bird(bx,by,.75,'#f4efe2')
}
text('ON THE WATERFRONT  ·  HOBOKEN PIER  ·  1954',480,516,13,'#f2e7d0','Georgia',700)
hatch('#2b20161e',.28,5)
noise(1500,'#1e18121e')
```

### O28 · 君子好逑

```json
{"parts":["brush","paper"],"events":["1955 布朗克斯暖色客厅壁纸与红木电视机柜入画","凸面黑白显像管荧幕亮起直播剧画面与滚动扫描线","荧光晕、雪花噪点与画面中唯一暖橙点缀同步闪烁"]}
```

```js
bg(grad('#6b3b2c','#3a1e18'))
for(let x=18;x<960;x+=44)box(x,0,14,540,'#824a3828')
shade(148,136,245,'#f4c47244')
box(0,456,960,84,'#2d1a14');line(0,458,960,458,'#8c5c3e66',3)
c.save();c.shadowColor='#0d070588';c.shadowBlur=28;c.shadowOffsetY=12
box(118,52,724,412,'#46271d',30)
c.restore()
c.strokeStyle='#7a4d36';c.lineWidth=4;c.beginPath();c.roundRect(126,60,708,396,26);c.stroke()
box(666,86,144,344,'#2f1a14',14)
for(let y=104;y<224;y+=8)line(682,y,794,y,'#9d816255',2.5)
for(let x=686;x<=790;x+=12)line(x,102,x,224,'#5a423044',1.5)
for(const [dy,lbl,ang] of [[276,'VHF',.6+sin(time*.5)*.2],[364,'UHF',2.1-sin(time*.4)*.15]]){
dot(738,dy,32,'#c99342');dot(738,dy,26,'#1f1512')
line(738,dy,738+cos(ang)*22,dy+sin(ang)*22,'#e7dfd1',4)
text(lbl,738,dy+45,10,'#d4b894','Helvetica Neue',700)
}
box(150,82,494,352,'#191716',36)
const sx=166,sy=98,sw=462,sh=320
c.save();c.beginPath();c.roundRect(sx,sy,sw,sh,28);c.clip()
const crt=c.createRadialGradient(sx+sw/2,sy+sh/2,40,sx+sw/2,sy+sh/2,280)
crt.addColorStop(0,'#d9d7cc');crt.addColorStop(.72,'#96948a');crt.addColorStop(1,'#3b3a36')
box(sx,sy,sw,sh,crt)
box(sx,sy+228,sw,96,'#2f2e2b')
box(sx+46,sy+34,370,118,'#4f4e48',8)
box(sx+56,sy+44,350,98,'#6c6b64',4)
local(sx+142,sy+238,0,()=>{
path('M-64 68L-48 -28Q0 -46 48 -28L64 68Z','#262523')
path('M-16 -26L0 14L16 -26Z','#e3e0d4')
dot(0,-62,28,'#dad7cb');path('M-28 -68Q0 -96 28 -68Q12 -80 -28 -68Z','#262523')
})
local(sx+324,sy+242,0,()=>{
path('M-56 64L-38 -22Q0 -38 38 -22L56 64Z','#383733')
dot(0,-56,24,'#e2dfd2');path('M-28 -54Q-30 -88 0 -86Q30 -88 28 -54Q14 -72 -28 -54Z','#22211e')
})
dot(sx+232,sy+214,15,'#d97c30')
shade(sx+232,sy+214,44,'#d97c3066')
box(sx+166,sy+232,134,12,'#e5e2d6',3)
const barY=sy+((time*68)%sh)
const barG=c.createLinearGradient(0,barY-26,0,barY+26)
barG.addColorStop(0,'#ffffff00');barG.addColorStop(.5,'#fffbe838');barG.addColorStop(1,'#ffffff00')
box(sx,barY-26,sw,52,barG)
for(let y=sy;y<sy+sh;y+=4)line(sx,y,sx+sw,y,'#18181a44',1.2)
const gf=Math.floor(time*24)
for(let i=0;i<160;i++){
box(sx+rand(i*17+gf)*sw,sy+rand(i*29+gf)*sh,3.5,2,'#ffffff38')
}
path('M186 156Q204 114 274 114','#ffffff48',7)
c.restore()
box(352,438,124,18,'#c99342',3)
text('MARTY · 1955',414,451,10.5,'#26150f','Georgia',800)
text('BRONX LIVING ROOM  ·  LIVE TELEVISION KINESCOPE',480,506,12,'#e7dfd1','Georgia',600)
noise(900,'#1c120d1c')
```

### O29 · 环游地球八十天

```json
{"parts":["brush","paper"],"events":["50 年代 UPA 现代主义错位套印地球与轨道环展开","条纹维多利亚热气球与蒸汽机车沿赤道环绕启程","怀表刻度计数奔向 80 天，索尔·巴斯几何标题落版"]}
```

```js
bg('#f5e5c4')
const cx=480,cy=262
ring(cx,cy,214,'#1c191744',1.5)
for(let i=0;i<40;i++){
const a=-pi/2+i*pi/20,lit=i/40<=clamp(u*1.12)
line(cx+cos(a)*204,cy+sin(a)*204,cx+cos(a)*218,cy+sin(a)*218,lit?'#d64e36':'#1c191755',i%5===0?3:1.4)
}
dot(cx-6,cy+5,146,'#2e7e8a')
ring(cx+4,cy-3,146,'#1c1917',3.2)
c.save();c.beginPath();c.arc(cx-6,cy+5,144,0,pi*2);c.clip()
const shift=((time*34)%320)-160
for(const dx of [-320,0,320]){
path('M'+(cx-86+shift+dx)+' '+(cy-54)+'L'+(cx-26+shift+dx)+' '+(cy-78)+'L'+(cx+12+shift+dx)+' '+(cy-22)+'L'+(cx-42+shift+dx)+' '+(cy+12)+'Z','#e5b03e')
path('M'+(cx+48+shift+dx)+' '+(cy-28)+'L'+(cx+122+shift+dx)+' '+(cy-44)+'L'+(cx+104+shift+dx)+' '+(cy+46)+'L'+(cx+36+shift+dx)+' '+(cy+28)+'Z','#d64e36')
path('M'+(cx-62+shift+dx)+' '+(cy+48)+'L'+(cx+22+shift+dx)+' '+(cy+38)+'L'+(cx+6+shift+dx)+' '+(cy+96)+'Z','#e5b03e')
}
for(let k=-2;k<=2;k++){
line(cx-150,cy+k*44,cx+150,cy+k*44,'#1c191744',1.4)
}
c.restore()
local(cx,cy,-.22,()=>{
c.save();c.scale(1,.36)
c.setLineDash([10,8]);ring(0,0,224,'#1c1917',2.4);c.setLineDash([])
c.restore()
})
const ba=-.85+u*1.85,bx=cx+cos(ba)*202,by=cy+sin(ba)*132-28
local(bx,by,.08*sin(time*2.6),()=>{
dot(-3,2,36,'#d64e36')
path('M-16 -32Q0 -38 16 -32L10 26H-10Z','#e5b03e')
path('M-34 0C-34 -44 34 -44 34 0C34 22 14 34 10 42H-10C-14 34 -34 22 -34 0Z','#1c1917',2.6)
line(-8,42,-8,56,'#1c1917',1.8);line(8,42,8,56,'#1c1917',1.8)
box(-11,56,22,15,'#8a522b',2);c.strokeStyle='#1c1917';c.lineWidth=2;c.strokeRect(-11,56,22,15)
})
const la=2.45-u*1.4,lx=cx+cos(la)*218,ly=cy+sin(la)*118+24
local(lx,ly,0,()=>{
box(-26,-16,52,22,'#1c1917',4);box(-22,-28,18,14,'#d64e36',2);box(12,-28,8,14,'#1c1917',1)
dot(-16,8,7,'#e5b03e');dot(0,8,7,'#e5b03e');dot(16,8,7,'#e5b03e')
for(let s=0;s<3;s++)dot(22+s*11,-34-s*6,4+s*2,'#1c191733')
})
const day=Math.min(80,Math.max(1,Math.round(ease(phase(0,4.6))*80)))
box(44,42,154,58,'#1c1917',6)
box(48,46,146,50,'#d64e36',4)
text('DAY '+String(day).padStart(2,'0'),121,81,28,'#f5e5c4','Helvetica Neue',900)
text('AROUND THE WORLD IN 80 DAYS',cx,506,24,'#1c1917','Helvetica Neue',800)
text('1956  ·  MODERNIST TITLE GRAPHICS',cx,528,11,'#2e7e8a','Helvetica Neue',700)
noise(1300,'#1c191718')
```

### O30 · 桂河大桥

```json
{"parts":["brush","paper"],"events":["钉在绘图桌上的普鲁士蓝氰版总布置图展开","白线网格与七跨木构桁架铁路大桥立面精准绘出","红铅笔修改圈与爆破标注沿桥身中段迅速划出"]}
```

```js
bg('#133c66')
const bgG=c.createRadialGradient(480,270,120,480,270,540)
bgG.addColorStop(0,'#1d528544');bgG.addColorStop(1,'#09213b99')
bg(bgG)
for(let x=40;x<=920;x+=24)line(x,26,x,514,x%120===40?'#dce8f838':'#dce8f818',1)
for(let y=26;y<=514;y+=24)line(40,y,920,y,y%120===26?'#dce8f838':'#dce8f818',1)
c.strokeStyle='#e8f1fc';c.lineWidth=2.4;c.strokeRect(40,26,880,488)
c.lineWidth=1;c.strokeRect(48,34,864,472)
for(const [tx,ty] of [[62,48],[898,48],[62,492],[898,492]]){
dot(tx+2,ty+3,8,'#07172988');dot(tx,ty,7,'#d9a54c');ring(tx,ty,7,'#855a1c',1.5);dot(tx-2,ty-2,2,'#fff3c4')
}
path('M48 338L164 338L234 428H726L796 338L912 338','#e8f1fc',2.4)
for(let i=0;i<4;i++){
const y=378+i*14
line(210+i*12,y,750-i*12,y,'#dce8f866',1.2)
}
const build=ease(phase(0,2.8))
const bays=7,bx0=130,bw=100,deckY=316,topY=212
line(74,deckY,74+812*build,deckY,'#ffffff',4.5)
line(74,deckY+12,74+812*build,deckY+12,'#dce8f8aa',2)
line(bx0,topY,bx0+bays*bw*build,topY,'#ffffff',3.2)
for(let i=0;i<bays;i++){
const f=clamp(build*bays-i)
if(f<=0)continue
const x=bx0+i*bw
c.save();c.globalAlpha=f
path('M'+x+' '+deckY+'L'+(x+bw/2)+' '+topY+'L'+(x+bw)+' '+deckY,'#ffffff',2.6)
line(x+bw/2,topY,x+bw/2,deckY,'#dce8f8cc',1.6)
line(x,topY,x,deckY,'#dce8f899',1.6)
if(i>=1&&i<=5){
line(x,deckY+12,x-14,428,'#dce8f8cc',2.4)
line(x,deckY+12,x+14,428,'#dce8f8cc',2.4)
line(x-10,368,x+10,368,'#dce8f888',1.4)
}
c.restore()
}
line(bx0,176,bx0+bays*bw,176,'#dce8f8aa',1.2)
line(bx0,166,bx0,186,'#dce8f8aa',1.2);line(bx0+bays*bw,166,bx0+bays*bw,186,'#dce8f8aa',1.2)
text('SPAN 700 FT  ·  TIMBER TRUSS ELEVATION',480,166,11.5,'#e8f1fc','Menlo',600)
ring(242,126,38,'#ffffff1a',5);ring(246,128,31,'#09203833',2)
line(480,26,480,514,'#071b3155',5);line(482,26,482,514,'#ffffff24',1.5)
const redP=ease(phase(2.0,4.5))
if(redP>.02){
const segs=48,end=Math.floor(segs*redP)
c.save();c.strokeStyle='#df4f3a';c.lineWidth=4.5;c.lineCap='round';c.beginPath()
for(let i=0;i<=end;i++){
const a=-.4+i/segs*pi*2.08
const rx=480+cos(a)*148+sin(i*1.7)*3,ry=272+sin(a)*86+cos(i*2.1)*2.5
if(i===0)c.moveTo(rx,ry);else c.lineTo(rx,ry)
}
c.stroke()
if(redP>.75){
const xp=ease((redP-.75)/.25)
line(438,240,438+84*xp,240+68*xp,'#df4f3a',4)
line(522,240,522-84*xp,240+68*xp,'#df4f3a',4)
}
c.restore()
}
box(616,442,286,58,'#103357')
c.strokeStyle='#e8f1fc';c.lineWidth=1.8;c.strokeRect(616,442,286,58)
line(616,472,902,472,'#e8f1fc',1.2)
text('THE BRIDGE ON THE RIVER KWAI',759,462,12,'#ffffff','Menlo',700)
text('PLAN NO. 30  ·  COL. NICHOLSON  ·  1957',759,490,10,'#b8d4f2','Menlo',600)
noise(1000,'#ffffff18')
```

### O31 · 金粉世界

```json
{"parts":["brush","paper"],"events":["罗特列克美好年代石印姜黄与朱红大色块铺陈","马克西姆餐厅煤气灯球与礼帽绅士讽刺剪影回头注视","琪琪白色礼服剪影步入焦点，喷溅墨点与斜排巴黎海报字定格"]}
```

```js
bg('#edc868')
path('M0 0H960V212Q620 176 340 226Q160 258 0 218Z','#1c1a15')
path('M0 368Q360 338 960 356V540H0Z','#cf4d32')
for(const [gx,gy,gr] of [[158,92,38],[346,72,46],[626,84,42],[814,104,34]]){
shade(gx,gy,gr*2.1,'#f6e59a55')
dot(gx,gy,gr,'#f7efd8');ring(gx,gy,gr,'#1c1a15',3)
line(gx,0,gx,gy-gr,'#1c1a15',4)
}
dot(486,262,144,'#df5d34')
ring(486,262,144,'#1c1a15',4)
const gents=[[154,376,.92,1],[274,394,1.02,1],[738,388,.96,-1],[842,374,.86,-1]]
for(const [gx,gy,gs,dir] of gents){
local(gx,gy,0,()=>{
c.scale(gs*dir,gs)
path('M-46 98L-36 -38Q0 -52 38 -36L48 98Z','#181612')
path('M-10 -38L4 6L18 -38Z','#f6eedc')
path('M-14 -72L18 -72L28 -58L16 -52L14 -36H-16Z','#f1dfb9')
dot(10,-62,3,'#181612');ring(10,-62,7,'#181612',1.4)
path('M-34 -72H36L32 -78H-30Z','#181612')
path('M-22 -78L-26 -136H26L22 -78Z','#181612')
line(-16,-126,-16,-84,'#f6eedc66',3)
})
}
const stepIn=ease(phase(.2,3.4))
local(486,434-(1-stepIn)*24,.02*sin(time*1.6),()=>{
path('M-84 86C-64 -26 -34 -96 -18 -134H18C38 -92 64 -24 94 86Q0 104 -84 86Z','#f8f1df')
path('M-84 86C-64 -26 -34 -96 -18 -134H18C38 -92 64 -24 94 86','#1c1a15',3.4)
path('M-26 -88Q0 -76 28 -88L24 -72Q0 -62 -22 -72Z','#cf4d32')
path('M-18 -126Q-52 -96 -62 -52M18 -126Q56 -102 68 -64','#1c1a15',5)
dot(0,-162,18,'#f5e5c4');ring(0,-162,18,'#1c1a15',2.6)
path('M-54 -176Q0 -208 58 -172Q0 -164 -54 -176Z','#1c1a15')
path('M14 -184Q58 -226 84 -198Q52 -192 22 -176Z','#f8f1df')
path('M14 -184Q58 -226 84 -198','#cf4d32',3.5)
})
for(let i=0;i<680;i++){
const ang=rand(i*13)*pi*2,rad=118+rand(i*17)*260
dot(486+cos(ang)*rad*1.2,276+sin(ang)*rad*.85,1.2+rand(i*5)*1.4,'#1c1a1548')
}
local(728,158,-.14,()=>{
text("MAXIM'S",0,0,58,'#f8f1df','Georgia',900)
text('PARIS · 1958',0,28,16,'#edc868','Georgia',700)
})
text('GIGI  ·  LAUTREC BELLE ÉPOQUE LITHOGRAPH',212,516,13,'#f8f1df','Georgia',700)
c.strokeStyle='#1c1a15';c.lineWidth=10;c.strokeRect(5,5,950,530)
noise(1000,'#1c1a151c')
```

### O32 · 宾虚

```json
{"parts":["solid"],"events":["65mm 宽银幕烈日下 3D 古罗马大竞技场列柱全景展开","金色巨神方尖碑环绕沙尘赛道，双驾战车绕弯疾驰","史诗机位自高空俯冲贴地跟拍，金色沙尘弥漫"]}
```

```js
scene.background=new T.Color(0xf2c27d)
scene.fog=new T.FogExp2(0xeab874,.017)
key.color.set(0xfff1cc);key.intensity=3.6;key.position.set(16,22,12)
const sunRim=new T.DirectionalLight(0xffb454,1.8);sunRim.position.set(-14,8,-14);scene.add(sunRim)
mesh(new T.CylinderGeometry(18.5,18.5,.45,72),0xd89d58,0,-2.6,0,{roughness:.92,metalness:.02})
for(let tier=0;tier<4;tier++){
const tr=mesh(new T.TorusGeometry(13.2+tier*.85,.38,8,72),tier%2?0xe6c391:0xd4aa74,0,-2.1+tier*.68,0,{roughness:.76})
tr.rotation.x=pi/2
}
for(let i=0;i<44;i++){
const a=i*2*pi/44,r=16.5
mesh(new T.CylinderGeometry(.38,.44,5.4,12),0xecd0a2,cos(a)*r,.8,sin(a)*r,{roughness:.66})
const cap=mesh(new T.BoxGeometry(1.45,.55,1.15),0xc9965b,cos(a)*r,3.65,sin(a)*r,{roughness:.62})
cap.rotation.y=-a
}
mesh(new T.BoxGeometry(2.6,1.3,9.2),0xd8b17b,0,-1.8,0,{roughness:.68})
mesh(new T.CylinderGeometry(1.3,1.3,1.3,24),0xd8b17b,0,-1.8,-4.6,{roughness:.68})
mesh(new T.CylinderGeometry(1.3,1.3,1.3,24),0xd8b17b,0,-1.8,4.6,{roughness:.68})
for(const oz of [-3.4,3.4]){
mesh(new T.CylinderGeometry(.14,.42,4.8,4),0xe8b54f,0,1.2,oz,{roughness:.3,metalness:.65})
}
const colossus=new T.Group();colossus.position.set(0,-.8,0);group.add(colossus)
colossus.add(
mesh(new T.BoxGeometry(1.8,1.5,1.8),0xc29258,0,.4,0,{roughness:.6}),
mesh(new T.CylinderGeometry(.52,.72,3.4,14),0xe2a83c,0,2.8,0,{roughness:.28,metalness:.72}),
mesh(new T.SphereGeometry(.48,14,12),0xf2c258,0,4.95,0,{roughness:.24,metalness:.75}),
mesh(new T.BoxGeometry(2.4,.28,.32),0xe2a83c,0,3.65,0,{roughness:.28,metalness:.72})
)
function makeChariot(bodyCol,accentCol){
const ch=new T.Group()
ch.add(mesh(new T.BoxGeometry(1.15,.85,1.45),bodyCol,0,.62,0,{roughness:.35,metalness:.45}))
for(const sx of [-.68,.68]){
const wh=mesh(new T.TorusGeometry(.42,.08,8,18),accentCol,sx,.42,0,{roughness:.25,metalness:.78})
wh.rotation.y=pi/2;ch.add(wh)
}
for(let h=0;h<4;h++){
const hx=(h-1.5)*.46
ch.add(mesh(new T.BoxGeometry(.32,.68,1.35),h%2?0xeee3cf:0x4b3523,hx,.68,-2.15,{roughness:.65}))
ch.add(mesh(new T.BoxGeometry(.26,.46,.42),h%2?0xeee3cf:0x4b3523,hx,1.18,-2.68,{roughness:.65}))
}
group.add(ch);return ch
}
const c1=makeChariot(0xf4ead2,0xe2a83c),c2=makeChariot(0x8c231c,0xd48e3c)
const dusts=[]
for(let i=0;i<26;i++){
const m=mesh(new T.SphereGeometry(.65+rand(i)*.8,10,8),0xf0c98a,0,-2.05,0,{transparent:true,opacity:.45,roughness:.95})
dusts.push({m,off:i*.16})
}
return {scene,camera,update(t){
const s=t*params.speed,p=s/6
const a1=s*.78+.6,a2=s*.78+.18
const rx=9.4,rz=10.6
c1.position.set(cos(a1)*rx,-2.35,sin(a1)*rz);c1.rotation.y=-a1
c2.position.set(cos(a2)*(rx-1.45),-2.35,sin(a2)*(rz-1.45));c2.rotation.y=-a2
for(let i=0;i<dusts.length;i++){
const da=a1-dusts[i].off*.42
dusts[i].m.position.set(cos(da)*(rx-.6+sin(i)*1.2),-2.05+rand(i)*.7,sin(da)*(rz-.6+cos(i)*1.2))
}
const camA=.35+s*.36
camera.position.set(cos(camA)*21,12.5-ease(p)*7.2,sin(camA)*21)
camera.lookAt(0,.4,0)
}}
})
c.save()
const gf=Math.floor(time*24)
for(let i=0;i<260;i++){
c.fillStyle='rgba(255,232,174,0.34)'
c.beginPath();c.arc((rand(i*13)*1920+time*85)%1920,rand(i*29+gf*.05)*1080,2+rand(i)*2.4,0,pi*2);c.fill()
}
c.fillStyle='#120c07';c.fillRect(0,0,1920,124);c.fillRect(0,956,1920,124)
c.fillStyle='#f4d48e';c.font='700 24px "Georgia"';c.textAlign='left';c.fillText('BEN-HUR  ·  CIRCUS MAXIMUS  ·  1959',84,74)
c.textAlign='right';c.fillStyle='#e7dfd1';c.fillText('MGM CAMERA 65 · ULTRA PANAVISION',1836,74)
c.restore()
```

### O33 · 桃色公寓

```json
{"parts":["brush","paper"],"events":["索尔·巴斯极简白线在深黑幕布上由灭点滑出","一点透视无尽保险公司办公大厅与灰调工位列阵成型","唯一暖橙公寓钥匙牌 4B 滑入聚光焦点，经典片头定格"]}
```

```js
bg('#111113')
const vpX=480,vpY=232
const linesP=ease(phase(0,2.2)),fillsP=ease(phase(1.0,3.2)),keyP=ease(phase(2.2,4.4))
const raysOut=[[-120,0],[120,0],[320,0],[640,0],[840,0],[1080,0],[-120,540],[80,540],[260,540],[480,540],[700,540],[880,540],[1080,540]]
for(let i=0;i<raysOut.length;i++){
const [tx,ty]=raysOut[i]
const f=clamp(linesP*1.35-i*.03)
line(vpX,vpY,vpX+(tx-vpX)*f,vpY+(ty-vpY)*f,'#e7dfd1bb',1.35)
}
for(let d=0;d<7;d++){
const f=clamp(linesP*1.4-d*.08)
if(f<=0)continue
const k=.12+d*.145,w=920*k,h=470*k
c.save();c.globalAlpha=f*.68
c.strokeStyle='#e7dfd1';c.lineWidth=d>4?1.8:1.1
c.strokeRect(vpX-w/2,vpY-h/2,w,h)
if(fillsP>.02){
c.globalAlpha=f*fillsP*.28
for(let lx=-2;lx<=2;lx++)box(vpX+lx*w*.18-w*.05,vpY-h*.46,w*.1,h*.04,'#f4f2ec')
}
c.restore()
}
for(let row=0;row<6;row++){
const f=clamp(fillsP*1.4-row*.12)
if(f<=0)continue
const depth=(row+1)/6,y=vpY+26+depth*depth*236
const dw=56+depth*118,dh=12+depth*34,cols=5
c.save();c.globalAlpha=f
for(let col=-2;col<=2;col++){
const dx=vpX+col*(dw*1.28)-dw/2
box(dx,y,dw,dh,row%2?'#2c2d31':'#3a3b40')
c.strokeStyle='#e7dfd1aa';c.lineWidth=1.2;c.strokeRect(dx,y,dw,dh)
box(dx+dw*.16,y-dh*.26,dw*.24,dh*.24,'#6e7076')
}
c.restore()
}
box(0,vpY-1,960,2,'#e7dfd144')
if(keyP>.02){
const kx=480+(1-keyP)*260,ky=384
local(kx,ky,-.12+.12*keyP,()=>{
shade(0,0,92,'#e07b2e44')
ring(-48,0,18,'#e07b2e',5.5)
line(-30,0,28,0,'#e07b2e',5.5)
line(10,0,10,12,'#e07b2e',4.5);line(22,0,22,14,'#e07b2e',4.5)
ring(-66,0,7,'#e7dfd1',2)
path('M-72 0L-118 -24L-164 0L-118 24Z','#e07b2e')
path('M-72 0L-118 -24L-164 0L-118 24Z','#f5efe4',1.8)
text('4B',-118,5,15,'#111113','Helvetica Neue',900)
})
}
const titleP=ease(phase(.6,2.0))
c.save();c.globalAlpha=titleP
box(42,36,282,52,'#111113ee')
c.strokeStyle='#e7dfd1';c.lineWidth=1.8;c.strokeRect(42,36,282,52)
text('THE APARTMENT',183,69,24,'#f5efe4','Helvetica Neue',800)
box(42,36,7,52,'#e07b2e')
text('CONSOLIDATED LIFE  ·  19TH FLOOR  ·  1960',480,520,11,'#e7dfd199','Menlo',600)
c.restore()
noise(700,'#ffffff12')
```
