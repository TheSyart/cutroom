# Cutroom 精制画廊动效 · O 经典电影画风下篇（O67–O98）

本分片存放 Cutroom 精制画廊动效 O 系列下篇（1990–2025 经典电影画风 `O67–O98`，共 32 款），包含 26 款高精 2D/2.5D Canvas 实时源码与 6 款实时 3D PBR（`O70`、`O80`、`O87`、`O90`、`O96`、`O98`）。

### O67 · 阿甘正传

```json
{"parts":["brush","paper"],"events":["胡桃木书桌上展开阿甘立体书双页与纸板书脊","折纸长椅、萨凡纳橡树、珍妮号渔船与跨洲公路逐层弹起","白色羽毛随清风划过立体纸艺上方并在长椅前轻旋"]}
```

```js
bg(grad('#342118','#1c110c'))
for(let i=0;i<26;i++){const y=i*22+sin(i*1.7)*4;line(0,y,960,y+sin(i)*5,'#4a302226',2+rand(i)*2)}
shade(480,210,500,'#c9934224');local(480,352,0,()=>{c.save();c.shadowColor='#080402bb';c.shadowBlur=32;c.shadowOffsetY=16
path('M-382 -104L0 -92L382 -104L412 118L0 132L-412 118Z','#7a7368');c.restore()
path('M-376 -108L0 -96L376 -108L402 108L0 120L-402 108Z','#cbc2b0');path('M-370 -114L0 -102L370 -114L394 98L0 110L-394 98Z','#e7dfd1')
const sp=c.createLinearGradient(-390,0,390,0)
sp.addColorStop(0,'#e8e0cf');sp.addColorStop(.47,'#f3ecdc');sp.addColorStop(.5,'#bfb49e');sp.addColorStop(.53,'#f5efe0');sp.addColorStop(1,'#ddd3be')
path('M-364 -120L0 -106L364 -120L388 90L0 102L-388 90Z',sp);line(0,-106,0,102,'#8d826f',2)
for(let i=0;i<6;i++){box(-330,-84+i*12,112-i*6,2.6,'#7e715e55');box(212,-84+i*12,118-i*4,2.6,'#7e715e55')}
const card=(x,y,fold,drawCard)=>{const f=clamp(fold)
if(f<.02)return
c.save();c.translate(x,y);c.save();c.globalAlpha=.26*f;c.transform(1,0,-.55,.35,0,0);drawCard('#1c1917',true);c.restore()
line(-56,0,56,0,'#9e9482aa',1.4);c.scale(1,Math.max(.04,f));c.save();c.translate(4,-3);drawCard('#9d9689',true);c.restore()
c.save();c.translate(2,-1.5);drawCard('#fffdf7',true);c.restore();drawCard(null,false);c.restore()}
card(-185,-56,phase(.2,1.5),(sil,isSil)=>{path('M-94 0Q-88 -118 -8 -134Q68 -144 92 -66Q108 -22 86 0Z',isSil?sil:'#5c7550')
if(!isSil){path('M-16 0L-10 -82L-42 -106M-6 -72L32 -98M0 0L12 -74','#4a3426',5)
for(let j=0;j<7;j++)path(`M${-58+j*19} -78Q${-54+j*19} -48 ${-60+j*19} -28`,'#8fa17c',2.4)}
});card(182,-54,phase(.5,1.8),(sil,isSil)=>{path('M-104 0L-86 -108Q0 -132 94 -94L104 0Z',isSil?sil:'#c98f52')
if(!isSil){
path('M-104 -26L-44 -74L22 -48L84 -88L104 -60V0H-104Z','#a6633b');path('M-18 0L-4 -66L16 -66L44 0Z','#46413e')
for(let j=0;j<5;j++)box(4+j*3,-58+j*12,3,6,'#f2d179')}
});card(128,12,phase(.95,2.3),(sil,isSil)=>{
path('M-84 0L-96 -34H96L74 0Z',isSil?sil:'#ded8cb');path('M-46 -34V-82H26V-34Z',isSil?sil:'#36586e')
path('M-6 -82V-132M-6 -116L68 -48M-6 -116L-68 -52',isSil?sil:'#423930',4)
if(!isSil){
box(-86,-34,174,8,'#a83c2c');box(-36,-72,48,20,'#e7dfd1',2);text('JENNY',-6,-14,12,'#1c1917','Georgia',700)}
});card(-24,46,phase(1.3,2.7),(sil,isSil)=>{path('M-126 0V-14H-112V-78H112V-14H126V0H108V-22H-108V0Z',isSil?sil:'#c7bfae')
if(!isSil){for(let j=0;j<4;j++)box(-110,-74+j*14,220,9,'#e9e2d2',2)
box(-110,-28,220,10,'#d4cbb8',2);box(-94,-16,58,42,'#6b4228',4);box(-88,-10,46,30,'#7e5134',2);box(-74,-22,18,7,'#472a18',2)
box(18,-44,44,16,'#f6efe2',2);line(18,-36,62,-36,'#b53f2f',2.5);line(40,-44,40,-28,'#b53f2f',2.5)
box(122,-132,4,132,'#4c4a46');box(106,-132,36,24,'#c99342',3);text('BUS',124,-116,10,'#1c1917','sans-serif',800)}})})
const ft=phase(.4,5.8),fx=140+ft*690+sin(time*2.1)*24,fy=96+sin(time*1.6)*32+ft*118;local(fx,fy,-.45+.32*sin(time*2.2),()=>{
c.save();c.shadowColor='#00000044';c.shadowBlur=12;c.shadowOffsetY=10;path('M-34 4Q-8 -18 36 -4Q8 14 -34 4Z','#fffdf8');line(-38,6,34,-4,'#cbbda2',1.6)
for(let i=0;i<7;i++)line(-18+i*7,2-i*.6,-12+i*7,-7-i*.4,'#dfd5c2',.9)
c.restore()
});text('FORREST GUMP · POP-UP EDITION',480,46,12,'#e7dfd188','Georgia',600);noise(1800,'#fff8e614')
```

### O68 · 勇敢的心

```json
{"parts":["brush","paper"],"events":["中世纪牛皮纸手抄本与青金石朱红边框展开","苏格兰高地斯特灵桥战役细密画拱窗浮现","泥金首字母 F 冲压金箔与 FREEDOM 哥特体题字依次镀金"]}
```

```js
bg('#1c1917');c.save();c.shadowColor='#000000aa';c.shadowBlur=34;box(66,24,828,492,'#e6d7b6',4);c.restore()
shade(160,120,260,'#c9a66b28');shade(780,420,280,'#9e774428');frameBox(86,42,788,456,'#1c3d6e',12)
frameBox(96,52,768,436,'#b83124',3.5);frameBox(104,60,752,420,'#c99342',2)
for(const cx of [100,860])for(const cy of [56,484]){
dot(cx,cy,18,'#c99342');dot(cx,cy,14,'#e8c26b');ring(cx,cy,10,'#1c3d6e',2.4);dot(cx,cy,4,'#b83124')}
for(let i=0;i<15;i++){
const bx=142+i*48,sh=.5+.5*sin(time*2.2+i*.6);dot(bx,48,4.2,sh>.5?'#f7db86':'#c99342');dot(bx,492,4.2,sh<.5?'#f7db86':'#c99342')}
const gProg=phase(.2,2.2);local(130,90,0,()=>{box(0,0,222,222,'#19345e',4);frameBox(6,6,210,210,'#c99342',3)
const gg=c.createLinearGradient(0,0,222,222)
const sw=(sin(time*1.4)+1)*.5
gg.addColorStop(0,'#a67628');gg.addColorStop(clamp(sw-.12),'#f9e29c');gg.addColorStop(clamp(sw+.12),'#d4a243');gg.addColorStop(1,'#8c5e1a');box(16,16,190,190,gg,2)
for(let r=0;r<11;r++)for(let col=0;col<11;col++){dot(26+col*17,26+r*17,1.4,'#7a511455')}
c.save();c.strokeStyle='#b83124';c.lineWidth=3.5;ring(111,111,76,'#b83124',2.5);ring(111,111,68,'#1c3d6e',2)
c.restore();c.save();c.globalAlpha=gProg;text('F',112,176,166,'#182d52','Georgia',700)
text('F',108,172,166,'#fff4d6','Georgia',700);line(66,58,158,58,'#b83124',4);c.restore()})
const wProg=phase(.9,2.8);c.save();c.globalAlpha=wProg;text('R E E D O M',518,142,46,'#b83124','Georgia',700)
line(374,158,668,158,'#c99342',2);line(374,163,668,163,'#1c3d6e',1);c.restore();local(618,320,0,()=>{
c.save();path('M-196 138V-54Q-196 -144 0 -144Q196 -144 196 -54V138Z','#182d52')
c.beginPath();c.moveTo(-188,130);c.lineTo(-188,-52);c.quadraticCurveTo(-188,-134,0,-134);c.quadraticCurveTo(188,-134,188,-52);c.lineTo(188,130);c.closePath();c.clip()
box(-196,-144,392,284,grad('#1e3d70','#d9a653',220));burst(0,-92,20,14,190,'#fce49e44',2.2,time*.08)
path('M-196 28L-108 -42L-24 12L74 -58L196 18V136H-196Z','#344f5c');path('M-196 68L-72 22L44 48L196 12V136H-196Z','#2c4234')
for(let i=0;i<11;i++){
const px=-148+i*28,sway=sin(time*2.6+i*.7)*4;line(px,128,px+14+sway,-22+rand(i)*26,'#1c1917',2.2)
path(`M${px+14+sway} ${-22+rand(i)*26}L${px+18+sway} ${-36+rand(i)*26}L${px+10+sway} ${-24+rand(i)*26}Z`,'#e7dfd1')}
local(-36,-18,.04*sin(time*3.2),()=>{line(0,140,0,-58,'#4f3620',3.5);path('M0 -56Q38 -64 74 -48Q40 -26 0 -16Z','#1e4a8c')
line(2,-54,70,-22,'#f4eedc',3.5);line(2,-18,70,-48,'#f4eedc',3.5)
});line(-4,126,64,14,'#d9c5a0',4);line(14,76,46,94,'#c99342',4.5);c.restore();path('M-192 134V-54Q-192 -140 0 -140Q192 -140 192 -54V134Z','#c99342',5)})
for(let i=0;i<8;i++){const y=338+i*16,rf=phase(1.4+i*.15,2.2+i*.15)
if(rf>.01){box(134,y,214*(.75+.25*rand(i+9))*rf,4.2,i===0?'#b83124':'#2a221c')
if(i%3===0)dot(126,y+2,3,'#c99342')}}
text('ANNO DOMINI MCCXCVII · SCOTIA',240,468,10.5,'#5e4933','Georgia',600);noise(2400,'#3b2a191a')
```

### O69 · 英国病人

```json
{"parts":["brush","paper"],"events":["希罗多德《历史》旧书在琥珀褐桌面上摊开","撒哈拉等高线地图、压花与水彩速写逐层贴入书页","镜头缓推进入游泳者洞穴岩画水彩与双翼机阴影"]}
```

```js
bg(grad('#4a2819','#23130c'));shade(540,220,440,'#c98c4424')
const zm=1+phase(2.2,5.6)*.16;local(480,270,-.028,()=>{
c.scale(zm,zm);c.save();c.shadowColor='#080402aa';c.shadowBlur=30;c.shadowOffsetY=14
box(-386,-222,772,444,'#6e472d',6);c.restore();box(-374,-212,748,424,'#d9c091',3)
const pg=c.createLinearGradient(-374,0,374,0)
pg.addColorStop(0,'#dec596');pg.addColorStop(.47,'#eddab3');pg.addColorStop(.5,'#ad8e5e');pg.addColorStop(.53,'#efdcb7');pg.addColorStop(1,'#d2b684')
box(-368,-206,736,412,pg,2);line(0,-206,0,206,'#85653d',2)
for(let i=0;i<7;i++){ring(-190,-20,42+i*24,'#8f6a4236',1.1)}
for(let x=-340;x<=-24;x+=52)line(x,-184,x,184,'#7a5a3822',.9)
for(let y=-168;y<=168;y+=52)line(-348,y,-18,y,'#7a5a3822',.9)
c.save();c.setLineDash([7,5]);path('M-324 134Q-250 42 -184 58T-52 -96','#a63c24',2.4);c.restore()
;[[-324,134,'CAIRO'],[-184,58,'GILF KEBIR'],[-52,-96,'CAVE']].forEach(([x,y,lb])=>{
dot(x,y,4.5,'#a63c24');text(lb,x,y-10,9,'#4d321c','Georgia',700)
});local(-182,-28,-.06,()=>{
c.save();c.shadowColor='#2b180a55';c.shadowBlur=14;c.shadowOffsetY=6;box(-134,-114,268,218,'#f5ebd2',2);c.restore()
c.save();c.beginPath();c.rect(-122,-102,244,182);c.clip();box(-122,-102,244,182,grad('#e9b86c','#b05b2c',160))
ink(-42,-48,64,'#f6d48828');ink(58,-28,54,'#c9693224');path('M-130 22Q-46 -26 42 18Q100 44 136 -6V90H-130Z','#b86934')
path('M-130 56Q-24 14 78 52L136 32V90H-130Z','#7e3e22')
for(let i=0;i<5;i++){const sx=-74+i*36,sy=-22+sin(i*1.1+time*.7)*14;local(sx,sy,-.35+i*.12,()=>{
path('M-12 0Q0 -8 14 -2M-4 -2L-10 10M4 -3L12 8','#4d2214',2.2);dot(16,-3,3,'#4d2214')})}
const bp=-96+phase(.4,5.4)*210;local(bp,-64,-.12,()=>{
line(-14,0,14,0,'#2b1a10',2.2);line(-12,-4,12,-4,'#2b1a10',1.6);line(0,-6,0,8,'#2b1a10',1.8)
});c.restore();local(-122,-104,-.6,()=>box(-22,-7,44,14,'#efe2bd99'));local(122,94,-.6,()=>box(-22,-7,44,14,'#efe2bd99'))
});text('HERODOTUS · HISTORIES',186,-168,14,'#4f341e','Georgia',700);line(44,-154,328,-154,'#8f6c42',1.2)
for(let i=0;i<11;i++){const rf=phase(.3+i*.18,1.1+i*.18)
if(rf>.01)box(44,-134+i*15,274*(.68+.32*rand(i+3))*rf,2.6,'#4b342199')}
local(126,96,.08,()=>{
c.save();c.shadowColor='#24140a44';c.shadowBlur=10;c.shadowOffsetY=4;box(-68,-54,136,112,'#f2e5c6',2);c.restore()
box(-58,-44,116,78,'#6a442a');path('M-58 14Q-12 -18 58 8V34H-58Z','#3c2214');dot(24,-22,12,'#e8be75aa');text('1938 · WADI',0,50,9,'#5a3c22','Georgia',600)
});local(266,94,-.18+.03*sin(time),()=>{
path('M0 78Q-14 26 2 -32','#57452a',2.2);path('M-4 34Q-28 22 -34 4Q-14 8 -4 34Z','#665b36')
flower(2,-36,36,6,'#a34a2d','#d9a64a',.2);box(-18,18,38,9,'#f0e2bd99')})})
for(let i=0;i<28;i++){
dot((rand(i*5)*960+time*14)%960,(rand(i*9)*540-time*7+540)%540,1+rand(i)*1.8,'#f7d99955')}
noise(2600,'#52321818')
```

### O70 · 泰坦尼克号

```json
{"parts":["solid"],"events":["普鲁士蓝晒图纸上的泰坦尼克号白线框立起透视","船体、四根斜置烟囱与甲板舷窗在夕阳金辉下显影为实体 3D","镜头绕船艏缓缓滑过，洋面泛起余晖并渐入夜色"]}
```

```js
const BX=(w,h,d)=>new T.BoxGeometry(w,h,d);const CY=(a,b,h,s)=>new T.CylinderGeometry(a,b,h,s)
scene.background=new T.Color(0x0c2c59);scene.fog=new T.FogExp2(0x0c2c59,.016);key.intensity=2.8;key.position.set(-9,6,-12)
const sunLight=new T.DirectionalLight(0xff9c4a,2.4);sunLight.position.set(10,3.2,-16);scene.add(sunLight)
const coolFill=new T.HemisphereLight(0x8bb8e8,0x102236,1.1);scene.add(coolFill)
const sunMesh=mesh(new T.SphereGeometry(2.6,32,20),0xffcf7a,9,2.8,-44,{emissive:0xff9a3c,emissiveIntensity:1.8,roughness:1})
const ocean=mesh(new T.PlaneGeometry(140,140,48,48),0x0c2a44,0,-1.18,0,{roughness:.24,metalness:.68});ocean.rotation.x=-pi/2
const oPos=ocean.geometry.attributes.position
const oBase=Float32Array.from(oPos.array)
const ship=new T.Group();group.add(ship)
const shipMats=[]
const mk=(geo,col,x,y,z,props={})=>{
const mat=new T.MeshStandardMaterial({color:col,roughness:.44,metalness:.25,...props});shipMats.push({mat,col,em:props.emissive||0,emI:props.emissiveIntensity||0})
const m=new T.Mesh(geo,mat);m.position.set(x,y,z);ship.add(m);return m}
mk(BX(8.8,.48,1.55),0x7c231c,0,-.96,0,{roughness:.55});mk(BX(9.2,.72,1.62),0x161a22,0,-.36,0,{roughness:.42,metalness:.35})
const bow=mk(new T.ConeGeometry(.86,2.8,4),0x161a22,5.65,-.42,0,{roughness:.42,metalness:.35});bow.rotation.z=-pi/2;bow.rotation.x=pi/4;bow.scale.set(1,1,.92)
const bowRed=mk(new T.ConeGeometry(.8,2.6,4),0x7c231c,5.5,-.96,0,{roughness:.55})
bowRed.rotation.z=-pi/2;bowRed.rotation.x=pi/4;bowRed.scale.set(.6,1,.88);mk(BX(9.28,.06,1.66),0xc99342,0,.02,0,{roughness:.3,metalness:.6})
const decks=[]
for(let i=0;i<3;i++){
const d=mk(BX(6.6-i*1.05,.32,1.38-i*.14),0xefe8d8,-.2,.22+i*.32,0,{roughness:.55});decks.push(d)}
const ports=[]
for(const sz of [-.82,.82]){for(let i=0;i<16;i++){
const p=mk(BX(.16,.09,.03),0xffe29c,-3.6+i*.48,-.22,sz,{emissive:0xffb84d,emissiveIntensity:1.6});ports.push(p)}}
mk(BX(.75,.34,1.56),0xefe8d8,2.52,1.08,0,{roughness:.5})
for(let i=0;i<4;i++){const fx=-2.2+i*1.38
const fn=mk(CY(.25,.28,1.55,18),0xd99b43,fx,1.72,0,{roughness:.46});fn.rotation.z=-.12
const cap=mk(CY(.26,.26,.34,18),0x181a1f,fx+.09,2.42,0,{roughness:.5});cap.rotation.z=-.12}
for(const mx of [-3.7,3.95]){
const mast=mk(CY(.035,.055,3.2,8),0xb68a4d,mx,1.7,0);mast.rotation.z=-.08}
const bpGrid=new T.GridHelper(32,32,0x8cc8ff,0x2a5c99);bpGrid.position.y=-1.14;group.add(bpGrid);camera.position.set(8.2,3.4,11.2);camera.lookAt(.4,.5,0)
return {scene,camera,update(t){const s=t*params.speed
const dev=ease((s-1.8)/1.4)
const dusk=ease((s-4.8)/1.2)
const isBP=dev<.42
const ang=-.35+ease(s/5.6)*1.05
const rad=11.6-ease(s/4.5)*2.1;camera.position.set(sin(ang)*rad+1.2,4.8-ease(s/3)*2.55,cos(ang)*rad);camera.lookAt(.5,.45,0)
const cBP=new T.Color(0x0c2c59),cSun=new T.Color(0xdf8248),cDusk=new T.Color(0x162138)
const sky=cBP.clone().lerp(cSun,dev).lerp(cDusk,dusk*.7);scene.background.copy(sky);scene.fog.color.copy(sky)
bpGrid.visible=dev<.68;sunMesh.visible=dev>.25;sunMesh.position.y=3.4-dusk*2.6
for(const item of shipMats){item.mat.wireframe=isBP
if(isBP){item.mat.color.setHex(0xd6eeff);item.mat.emissive.setHex(0x4ea3e8);item.mat.emissiveIntensity=.45}
else{item.mat.color.setHex(item.col);item.mat.emissive.setHex(item.em);item.mat.emissiveIntensity=item.emI*(.5+dev*.9+dusk*.8)}}
decks.forEach((d,i)=>d.position.y=.22+i*.32+(1-ease(s/2.2))*(i+1)*.45);ship.rotation.z=sin(s*1.1)*.018;ocean.visible=dev>.2
for(let i=0;i<oPos.count;i++){
const ox=oBase[i*3],oy=oBase[i*3+1];oPos.setZ(i,sin(ox*.35+s*1.6)*.12+cos(oy*.42+s*1.2)*.09)}
oPos.needsUpdate=true}}
})
const dev2=ease((time-1.8)/1.4);c.save()
if(dev2<.85){
c.globalAlpha=(1-dev2)*.78;c.strokeStyle='#9fd4ff';c.lineWidth=2;c.strokeRect(72,112,1776,856)
c.fillStyle='#d8eeff';c.font='600 22px "Menlo"';c.textAlign='left';c.fillText('HARLAND & WOLFF · SHIP NO. 401 · RMS TITANIC',96,154)
c.textAlign='right';c.fillText('LOA 882 FT 9 IN · SCALE 1:200',1824,154)}
const g=c.createLinearGradient(0,0,0,1080)
g.addColorStop(0,'rgba(12,24,46,.32)');g.addColorStop(.5,'rgba(255,170,84,'+(dev2*.12)+')');g.addColorStop(1,'rgba(8,14,26,.46)')
c.fillStyle=g;c.fillRect(0,0,1920,1080);c.fillStyle='#0b0a09';c.fillRect(0,0,1920,88);c.fillRect(0,992,1920,88);c.restore()
```

### O71 · 莎翁情史

```json
{"parts":["brush","paper"],"events":["伊丽莎白时代羊皮纸与镶金椭圆细密画盒入画","群青不透明水彩底与贝壳金拉丁题字环绕展开","拉夫领贵族肖像与白色都铎野蔷薇沿框盛放"]}
```

```js
const ov=(x,y,rx,ry,col,r=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,r,0,pi*2);c.fillStyle=col;c.fill()}
bg(grad('#2c1317','#14080a'));c.save();c.shadowColor='#00000099';c.shadowBlur=32;box(164,28,632,484,'#e4d7bc',6)
c.restore();shade(480,270,340,'#c9934218');frameBox(180,44,600,452,'#a8813e66',1.4);local(480,268,0,()=>{ring(0,-206,18,'#d4a64a',4)
path('M-46 -184Q-16 -208 0 -186Q16 -208 46 -184Q18 -174 0 -182Q-18 -174 -46 -184Z','#c99342');c.save();c.shadowColor='#1c120877';c.shadowBlur=22;c.shadowOffsetY=10
ov(0,0,168,202,'#b88936');c.restore();ov(0,0,158,192,'#f3d78a');ov(0,0,150,184,'#7c2224')
for(let i=0;i<36;i++){const a=i*pi*2/36
const px=154*cos(a),py=188*sin(a);dot(px,py,3.2,'#f7efe0');dot(px-1,py-1,1.2,'#ffffff')}
c.save();c.beginPath();c.ellipse(0,0,141,175,0,0,pi*2);c.clip();bg('#1e3870');shade(0,-28,170,'#2c5199aa')
const motto='AMOR · VINCIT · OMNIA · 1593'
const mProg=phase(.3,2.5);c.save();c.globalAlpha=mProg
for(let i=0;i<motto.length;i++){
const ang=-pi*.83+i*(pi*.66/(motto.length-1));local(122*cos(ang),152*sin(ang),ang+pi/2,()=>{
text(motto[i],0,0,11,'#f2d27c','Georgia',700)})}
c.restore()
const sw=.018*sin(time*1.3);local(0,12,sw,()=>{path('M-134 176Q-112 72 -32 58H32Q112 72 134 176Z','#23181b')
path('M-74 78L-42 172M74 78L42 172M-34 68L-18 172M34 68L18 172','#c99342',2.4)
for(let i=-8;i<=8;i++){
const rx=i*11.5,ry=50+Math.abs(i)*2.4;c.beginPath();c.ellipse(rx,ry,14,19,i*.12,0,pi*2)
c.fillStyle=i%2?'#f7f1e3':'#e4dac6';c.fill();c.strokeStyle='#a89d8a';c.lineWidth=1.1;c.stroke()}
box(-16,14,32,42,'#edd2ba',12);ov(0,-30,44,58,'#f3dac3')
shade(-16,-24,36,'#d9958844');shade(18,-24,36,'#d9958833');path('M-46 -34Q-56 -96 0 -104Q56 -96 46 -34Q26 -68 0 -66Q-26 -68 -46 -34Z','#693422')
path('M-24 -42Q-14 -48 -5 -43M5 -43Q14 -48 24 -42','#4f281b',1.8);dot(-15,-34,3.4,'#241614');dot(15,-34,3.4,'#241614');dot(-14,-35,1.1,'#fff');dot(16,-35,1.1,'#fff')
path('M0 -34L-3 -14L3 -12','#c99b82',1.3);path('M-11 0Q0 -5 11 0Q0 8 -11 0Z','#b84743')
dot(-44,-14,4,'#fff8eb');dot(44,-14,4,'#fff8eb');path('M58 104Q88 46 106 -18Q74 28 52 94Z','#f5eedc');line(48,128,104,-16,'#c99342',1.6)
});c.restore();c.beginPath();c.ellipse(0,0,141,175,0,0,pi*2);c.strokeStyle='#e8c46a';c.lineWidth=2.6;c.stroke()
const rProg=phase(.6,3.6);;[[-176,-116],[-198,18],[-154,142],[174,-118],[198,22],[152,144]].forEach(([rx,ry],i)=>{
const f=clamp(rProg*1.5-i*.14)
if(f<.02)return
local(rx,ry,sin(time+i)*.08,()=>{
c.scale(f,f);path('M0 0Q18 24 38 14M0 0Q-22 18 -34 2','#3e5c3a',2.2);dot(16,16,8,'#4e7047');dot(-16,12,7,'#3a5735')
flower(0,0,26,5,'#f7f3e8','#d9a645',i*.4);dot(0,0,4,'#b87f24')})})
});noise(2000,'#42301a16')
```

### O72 · 美国丽人

```json
{"parts":["brush","paper"],"events":["高饱和正面对称郊区白房与红门、红玫瑰花丛展现","画面硬切为低清手摇 DV 录像，扫描线与红色 REC 闪烁","塑料袋在秋夜砖墙前随风旋舞，漂浮玫瑰花瓣叠影掠过"]}
```

```js
if(time<2.75){
bg(grad('#4da4d6','#a6dcf2',340));box(0,338,960,202,'#4f8c46');path('M430 338H530L562 540H398Z','#dcd6c8')
c.save();c.shadowColor='#162b3b44';c.shadowBlur=22;c.shadowOffsetY=10;box(224,136,512,208,'#f6f2e8');c.restore()
for(let y=144;y<342;y+=12)line(224,y,736,y,'#d8d2c3',1)
path('M186 142L480 42L774 142Z','#2b3038');line(186,142,480,42,'#e7dfd1',4);line(480,42,774,142,'#e7dfd1',4)
for(const wx of [278,618]){for(const wy of [172,256]){box(wx-18,wy,16,56,'#202a36');box(wx+66,wy,16,56,'#202a36')
box(wx,wy,64,56,'#1a2736');box(wx+4,wy+4,56,48,'#82b8d6');line(wx+32,wy,wx+32,wy+56,'#f6f2e8',3);line(wx,wy+28,wx+64,wy+28,'#f6f2e8',3)
}}
box(428,224,104,120,'#ece6d8');box(448,238,64,106,'#c41d29')
frameBox(456,246,48,40,'#9c141e',2);frameBox(456,294,48,38,'#9c141e',2);dot(502,292,3.5,'#e8c064');path('M412 224L480 186L548 224Z','#f6f2e8')
for(let i=0;i<11;i++){if(i===5)continue
const rx=62+i*84;dot(rx,362,32,'#264d26');dot(rx+16,356,26,'#316330');flower(rx-8,348,18,7,'#cf1d2e','#7d0c18',u+i);flower(rx+18,364,14,7,'#e02838','#7d0c18',-u+i)}
for(let i=0;i<22;i++){const px=(rand(i*5)*960+time*64)%960,py=(rand(i*9)*480+time*72)%540
local(px,py,time*2+i,()=>path('M-10 0Q0 -9 10 0Q0 7 -10 0Z','#d61e30'))}
if(time>2.55){
for(let i=0;i<14;i++)box(0,rand(i+frame)*540,960,8+rand(i)*18,i%2?'#ffffff66':'#00ffd544')}
}else{const dt=time-2.75;bg('#1c1e22');box(0,0,960,396,'#4d3834')
for(let r=0;r<15;r++){const y=r*26;line(0,y,960,y,'#241917',2)
for(let col=0;col<14;col++){const bx=col*76+(r%2)*38;box(bx+2,y+2,72,22,rand(r*17+col)>.5?'#563e39':'#45322e')}}
box(0,396,960,144,grad('#2b2c2e','#151618',144))
for(let i=0;i<26;i++){const lx=(rand(i*3)*960+sin(dt*2.4+i)*90+dt*65)%960
const ly=388+rand(i*7)*110-Math.abs(sin(dt*3+i))*34;local(lx,ly,dt*4+i,()=>path('M-7 0Q0 -5 7 0Q0 5 -7 0Z','#946238bb'))}
const bx=480+sin(dt*1.35)*158+cos(dt*2.7)*32
const by=252+cos(dt*1.8)*74+sin(dt*3.1)*22;local(bx,by,sin(dt*2.1)*.58,()=>{
const sc=.88+.14*sin(dt*3.2);c.scale(sc,1/sc);c.save();c.globalAlpha=.72
path('M-52 -46Q-62 -76 -38 -84Q-22 -64 -26 -38H24Q20 -68 38 -82Q62 -72 50 -44L64 38Q28 66 -8 54Q-42 68 -64 34Z','#e8ecec')
path('M-40 -34Q-4 8 44 -28L52 28Q8 46 -46 24Z','#ffffff88');path('M-24 -36Q-18 14 -34 38M16 -34Q26 8 10 42','#b8c4cc88',1.6);c.restore()})
for(let i=0;i<8;i++){local((rand(i*11)*960+dt*48)%960,(rand(i*13)*540+dt*32)%540,dt+i,()=>{path('M-8 0Q0 -6 8 0Q0 6 -8 0Z','#d61e3055')
})}
for(let y=0;y<540;y+=4)line(0,y,960,y,'#00000033',1.3)
shade(480,270,560,'#00000000');c.strokeStyle='#ffffffcc';c.lineWidth=2.4;;[[44,40,1,1],[916,40,-1,1],[44,500,1,-1],[916,500,-1,-1]].forEach(([x,y,dx,dy])=>{
line(x,y,x+dx*34,y,'#ffffffcc',2.4);line(x,y,x,y+dy*28,'#ffffffcc',2.4)})
if(time%1<.62)dot(86,78,10,'#eb2629')
text('REC',140,86,25,'#f5f7f5','Menlo',700);text('SP  16BIT',818,86,20,'#f5f7f5cc','Menlo',600)
frameBox(72,448,48,22,'#f5f7f5cc',2);box(120,454,5,10,'#f5f7f5cc');box(76,452,32,14,'#6ee787cc')
const sec=String(Math.floor(time)).padStart(2,'0'),fr=String(frame%30).padStart(2,'0')
text('DV  00:00:'+sec+':'+fr,768,468,23,'#f5f7f5','Menlo',700);noise(3600,'#ffffff1a')}
```

### O73 · 角斗士

```json
{"parts":["brush","paper"],"events":["罗马回纹石块边框与灰浆基底铺展","顺形排列的斗兽场拱廊与金色极乐麦田马赛克成型","金箔玻璃嵌片随日光扫过依次闪烁微光"]}
```

```js
bg('#3b3228')
const ts=13
for(let x=14;x<946;x+=ts){for(const y of [14,28,498,512]){
const k=((Math.floor(x/ts)+Math.floor(y/ts))%4);box(x,y,ts-2,ts-2,k===0?'#1e1b18':k===2?'#8c3b28':'#dfd3b8',1)}}
for(let y=42;y<496;y+=ts){for(const x of [14,28,918,932]){
const k=((Math.floor(x/ts)+Math.floor(y/ts))%4);box(x,y,ts-2,ts-2,k===0?'#1e1b18':k===2?'#8c3b28':'#dfd3b8',1)}}
const glintX=120+(time*165)%860
for(let row=0;row<31;row++){const y=54+row*14
for(let col=0;col<61;col++){const x=52+col*14
const dCenter=Math.hypot((x-480)*1.02,(y-270)*1.12)
if(dCenter<196)continue
const n=rand(row*73+col)
let colr=row<17?(n>.65?'#d8c7a3':n>.3?'#cdb78c':'#bfa476'):(n>.6?'#c99342':n>.25?'#a8752e':'#8a5d22')
const isGold=n>.88&&Math.abs(x-glintX)<68
if(isGold)colr='#fff0b3'
box(x,y,11.6,11.6,colr,1.2)}}
const cx=480,cy=270
const ringSpecs=[[206,'#1e1b18',94],[192,'#dfd3b8',88],[178,'#8c3b28',82],[164,'#c99342',76]]
for(const [rad,col,cnt] of ringSpecs){for(let i=0;i<cnt;i++){const a=i*pi*2/cnt
const px=cx+rad*cos(a),py=cy+rad*sin(a)
const sh=col==='#c99342'&&Math.abs(px-glintX)<55;local(px,py,a,()=>{box(-5.5,-5.5,11,11,sh?'#fff3bd':col,1)})}}
for(let r=12;r<=152;r+=13){const cnt=Math.max(10,Math.floor(r*.46))
for(let i=0;i<cnt;i++){const a=i*pi*2/cnt
const px=cx+r*cos(a),py=cy+r*sin(a)
if(py>292)continue
const sunD=Math.hypot(px-480,py-182)
let col=sunD<48?'#f2cc6c':sunD<95?'#d8a454':'#c7b493'
if(sunD<58&&Math.abs(px-glintX)<75)col='#fff5c4'
local(px,py,a,()=>box(-5.5,-5.5,10.8,10.8,col,1))}}
for(let tier=0;tier<3;tier++){const ty=248-tier*22,w=122-tier*6
for(let i=-9;i<=9;i++){const tx=480+i*(w/9.5)
const isArch=Math.abs(i)%2===1;box(tx-5,ty-8,10.5,18,isArch?'#2a221c':'#d8c6a2',1)
if(tier===2&&i>4)continue
box(tx-5,ty-14,10.5,6,'#b39b74',1)}}
for(let row=0;row<9;row++){const y=298+row*14
for(let x=336;x<=624;x+=13){if(Math.hypot(x-cx,y-cy)>154)continue
const sway=sin(x*.04+time*1.8+row)*2.5
const n=rand(row*37+x)
const gl=Math.abs(x-glintX)<56&&n>.62;local(x+sway,y,.14*sin(time*1.5+x*.02),()=>{
box(-5.2,-5.5,10.4,11,gl?'#fff1ae':n>.55?'#d69f44':n>.25?'#b57e2c':'#6b7a5e',1)})}}
const helmPts=[[0,-42],[12,-38],[22,-26],[26,-10],[22,8],[12,20],[0,24],[-12,20],[-22,8],[-26,-10],[-22,-26],[-12,-38]]
local(480,352,0,()=>{for(let i=-5;i<=5;i++)box(i*8-4,-58+Math.abs(i)*2.4,7.5,11,'#9e2d22',1);helmPts.forEach(([hx,hy])=>box(hx-5,hy-5,10.5,10.5,'#23201d',1))
box(-14,-16,28,28,'#4f4940',1);box(-9,-8,6,14,'#141210',1);box(3,-8,6,14,'#141210',1)
});box(370,48,220,26,'#1e1b18',2);text('SPQR · MAXIMUS',480,66,14,'#e8c775','Georgia',700);noise(2400,'#1c191722')
```

### O74 · 美丽心灵

```json
{"parts":["brush","paper"],"events":["普林斯顿哥特窗格与深绿黑板双层空间建立","纳什均衡与欧拉公式用白色油性笔与粉笔浮现","关键数学符号依次亮起，金色思维连线织成规律网络"]}
```

```js
bg(grad('#122422','#0c1618'));shade(260,180,220,'#c9934224');shade(700,260,240,'#e8b86420');c.save();c.strokeStyle='#223634';c.lineWidth=10
path('M90 540V180Q90 36 285 36Q480 36 480 180V540M480 540V180Q480 36 675 36Q870 36 870 180V540','#1a2c2b',12)
for(let x=155;x<860;x+=65)line(x,42,x,540,'#29413f88',2)
for(let y=104;y<540;y+=64)line(90,y,870,y,'#29413f88',2)
c.restore();path('M110 0L460 0L780 540L280 540Z','#fff2cc0d');c.save();c.globalAlpha=.26
const bgEq=['∂u/∂s = 0','det(A − λI) = 0','∑ pᵢ xᵢ = 1','ζ(s) = ∑ n⁻ˢ','∇×B = μ₀J','∫ e⁻ˣ² dx = √π']
bgEq.forEach((eq,i)=>text(eq,145+(i%3)*335,102+Math.floor(i/3)*335,20,'#dce8e0','Georgia',400));c.restore()
const nodes=[{x:220,y:152,txt:'uᵢ(sᵢ*, s₋ᵢ*) ≥ uᵢ(sᵢ, s₋ᵢ*)',key:'sᵢ*',kx:212,t0:.2},{x:688,y:168,txt:'e^{iπ} + 1 = 0',key:'iπ',kx:642,t0:.7},{x:268,y:284,txt:'∇ · E = ρ / ε₀',key:'∇',kx:192,t0:1.2},{x:648,y:296,txt:'argmax ∑ p(a) U(a)',key:'∑',kx:636,t0:1.6},{x:480,y:416,txt:'NASH EQUILIBRIUM · x* = F(x*)',key:'x*',kx:596,t0:2.1}]
nodes.forEach((n,i)=>{const f=phase(n.t0,n.t0+.85)
if(f<.01)return
c.save();c.globalAlpha=f;text(n.txt,n.x,n.y,i===4?28:26,'#eef4ec','Georgia',i===4?700:400);line(n.x-120,n.y+12,n.x+120,n.y+12,'#dce6dc33',1.2)
const glow=phase(n.t0+.6,n.t0+1.5)
if(glow>.01){const pulse=.75+.25*sin(time*3.2+i*1.4);shade(n.kx,n.y-8,46*pulse*glow,'#f7c96699')
ring(n.kx,n.y-8,18+4*pulse,'#ffd978',1.8);text(n.key,n.kx,n.y,26,'#fff3bd','Georgia',700)}
c.restore()})
const edges=[[0,1],[0,2],[1,3],[2,3],[2,4],[3,4],[0,4],[1,4]];edges.forEach(([a,b],idx)=>{const p=phase(1.5+idx*.25,2.5+idx*.25)
if(p<.01)return
const A=nodes[a],B=nodes[b]
const mx=(A.kx+B.kx)/2,my=(A.y+B.y)/2-18*sin(idx+1)
const ex=A.kx+(B.kx-A.kx)*p,ey=A.y-8+(B.y-A.y)*p;c.save();c.shadowColor='#f7c659';c.shadowBlur=12;c.beginPath();c.moveTo(A.kx,A.y-8);c.quadraticCurveTo(mx,my,ex,ey)
c.strokeStyle='#f7ca65cc';c.lineWidth=1.8;c.stroke();dot(ex,ey,3.5,'#fff4c2');c.restore()})
for(let i=0;i<44;i++){const dx=(rand(i*5)*960+sin(time*.6+i)*18)%960
const dy=(rand(i*11)*540-time*12+540)%540;dot(dx,dy,1+rand(i)*1.5,'#fff4d255')}
noise(2000,'#e7f0e614')
```

### O75 · 芝加哥

```json
{"parts":["brush","paper"],"events":["漆黑百老汇舞台亮起巨型霓虹 C 牌匾与追光烟雾","六间铁栏牢房切入猩红硬边顶光，福斯剪影舞姿律动","中央白色追光锁定舞台，亮片与红黑镜面地板闪烁"]}
```

```js
bg('#07060a')
const neonPulse=.86+.14*sin(time*6.4);local(480,192,0,()=>{
c.save();c.shadowColor='#ff1e42';c.shadowBlur=38*neonPulse;ring(0,0,148,'#ff294a',11,.46,2*pi-.46);ring(0,0,132,'#ff8a9e',2.4,.52,2*pi-.52);c.restore()
for(let i=0;i<22;i++){const a=.55+i*(2*pi-1.1)/21
const lit=Math.floor(time*8+i)%3!==0;dot(148*cos(a),148*sin(a),3.4,lit?'#fff2c6':'#52121d')}
});box(0,412,960,128,grad('#14080d','#050407',128));line(0,412,960,412,'#ff2a4866',2)
const beat=sin(time*4.2)
for(let i=0;i<6;i++){const cx=115+i*146
const active=phase(i*.28,i*.28+.55)
if(active<.02)continue
c.save();c.globalAlpha=active
const sway=.045*sin(time*1.6+i);beam(cx,24,78,398,'#e81c3a32',sway)
c.beginPath();c.ellipse(cx+sway*120,424,58,12,0,0,pi*2);c.fillStyle='#ff264742';c.fill();local(cx,406,0,()=>{
const hip=sin(time*4.2+i*1.1)*7,arm=cos(time*4.2+i*1.1)*12;c.save();c.globalAlpha=.22;c.scale(1,-.38)
path(`M-16 0L${-8+hip} -72L${8+hip} -72L18 0Z`,'#ff294a');c.restore();c.save();c.shadowColor='#ff2244';c.shadowBlur=14
path(`M-14 0L${-10+hip*.5} -46L${hip} -78L${12+hip*.5} -46L18 0`,'#0a070c',9);path(`M-14 0L${-10+hip*.5} -46L${hip} -78L${12+hip*.5} -46L18 0`,'#ff2c4d',1.6)
path(`M${-12+hip} -76Q${-18+hip} -112 ${-6+hip*.6} -144H${10+hip*.6}Q${18+hip} -112 ${12+hip} -76Z`,'#0a070c')
path(`M${-12+hip} -76Q${-18+hip} -112 ${-6+hip*.6} -144H${10+hip*.6}Q${18+hip} -112 ${12+hip} -76Z`,'#ff2c4d',1.5)
path(`M${-8+hip*.6} -136L${-34} ${-116+arm}L${-24} ${-154+arm}`,'#0a070c',5.5);path(`M${10+hip*.6} -136L${36} ${-124-arm}L${28} ${-162-arm}`,'#0a070c',5.5)
path(`M${-8+hip*.6} -136L${-34} ${-116+arm}L${-24} ${-154+arm}`,'#ff3b5c',1.2);dot(2+hip*.4,-162,13,'#0a070c')
path(`M${-18+hip*.4} -170L${22+hip*.4} -176L${12+hip*.4} -190L${-12+hip*.4} -186Z`,'#0a070c');line(-18+hip*.4,-170,22+hip*.4,-176,'#ff3052',1.6);c.restore()
});frameBox(cx-62,136,124,276,'#d91e3b',2.5)
for(let b=-2;b<=2;b++)line(cx+b*24,136,cx+b*24,412,'#26141a',2.2)
c.restore()}
const spX=480+sin(time*1.1)*95;beam(spX,-20,92,475,'#ffffff1c',-.04*sin(time*1.1));c.beginPath();c.ellipse(spX,430,74,15,0,0,pi*2);c.fillStyle='#ffffff2b';c.fill()
for(let i=0;i<9;i++){shade((i*130+time*24)%1080-60,398-sin(time+i)*26,110,'#ffffff0a')}
for(let i=0;i<38;i++){const sx=(rand(i*5)*960+sin(time*1.8+i)*14)%960
const sy=(rand(i*7)*440+time*36)%440
const tw=.3+.7*Math.abs(sin(time*5+i*2.1));dot(sx,sy,1.6+tw*1.4,i%2?'#ffd87a':'#ff4d6d')}
text('CELL BLOCK TANGO · CHICAGO',480,502,15,'#ff3352cc','Georgia',700);noise(1600,'#ffffff0f')
```

### O76 · 指环王：王者无敌

```json
{"parts":["brush","paper"],"events":["艾伦·李式迷雾水彩与铅笔勾勒白城米那斯提力斯","山脊烽火台沿白色山脉自西向东依次燃起","下方托尔金羊皮纸墨线地图与远征红线同步展开"]}
```

```js
bg('#e7dab7');c.save();c.beginPath();c.rect(0,0,960,298);c.clip();box(0,0,960,298,grad('#b8c3bd','#efe2be',298))
ink(220,90,170,'#6e828718');ink(740,86,180,'#c97e481c');ink(480,150,190,'#e8d5a824');shade(836,216,138,'#d9582644')
path('M-20 298L118 148L244 206L396 106L558 188L716 124L842 184L980 142V298Z','#8c999688')
path('M-20 298L84 198L216 232L356 154L514 226L672 174L834 220L980 186V298Z','#68767099')
path('M118 148L244 206L396 106L558 188L716 124L842 184','#424a4588',1.3);local(306,276,0,()=>{for(let t=0;t<6;t++){
const w=146-t*19,y=-t*19;box(-w/2,y-17,w,17,t%2?'#ece6d6':'#dfd7c4',1);line(-w/2,y-17,w/2,y-17,'#5c594f',1.1)}
path('M-10 -22L18 -22L28 -116L2 -128L-10 -116Z','#f5efe0')
line(2,-128,2,-162,'#57544b',2.2);box(-4,-154,12,28,'#f5efe0');path('M-6 -154L2 -174L10 -154Z','#c9b998')})
const beacons=[[396,106],[486,158],[584,164],[716,124],[836,182]];beacons.forEach(([bx,by],i)=>{const lit=phase(.6+i*.68,1.25+i*.68)
if(lit<.02)return
const fl=1+.2*sin(time*8+i*2);shade(bx,by,34*lit*fl,'#ff9632aa');dot(bx,by,4.5*lit*fl,'#fff0a8')
path(`M${bx} ${by}Q${bx+6} ${by-14*lit} ${bx+2} ${by-26*lit}`,'#4a3c3255',2.2)
});c.restore()
const seam=c.createLinearGradient(0,256,0,322);seam.addColorStop(0,'#e7dab700');seam.addColorStop(1,'#e7dab7')
box(0,256,960,66,seam);frameBox(24,296,912,224,'#574634',2.2);frameBox(30,302,900,212,'#57463466',1)
const mtns=[[142,356],[198,342],[264,362],[358,346],[442,368],[562,344],[644,358],[718,346],[774,398]];mtns.forEach(([mx,my])=>{
path(`M${mx-24} ${my+16}L${mx} ${my-18}L${mx+24} ${my+16}`,'#cbb992');path(`M${mx-24} ${my+16}L${mx} ${my-18}L${mx+24} ${my+16}`,'#4f4030',1.4)
for(let j=0;j<4;j++)line(mx+j*3.5,my-12+j*5,mx+j*3.5-6,my+6+j*2,'#4f4030aa',.9)
});path('M456 304Q486 352 464 406T438 510','#4b667099',4.5);path('M456 304Q486 352 464 406T438 510','#2f454d',1.2)
const pts=[[124,458],[254,404],[386,432],[546,386],[692,418],[812,374]]
const jProg=phase(.4,4.8);c.save();c.setLineDash([7,5]);c.strokeStyle='#962e20';c.lineWidth=3;c.beginPath();c.moveTo(pts[0][0],pts[0][1])
for(let i=1;i<pts.length;i++){const seg=clamp(jProg*(pts.length-1)-(i-1))
if(seg<=0)break
const x=pts[i-1][0]+(pts[i][0]-pts[i-1][0])*seg
const y=pts[i-1][1]+(pts[i][1]-pts[i-1][1])*seg;c.lineTo(x,y)}
c.stroke();c.restore();;[[124,458,'ROHAN'],[386,432,'MINAS TIRITH'],[692,418,'MORANNON'],[812,374,'MT. DOOM']].forEach(([x,y,lb],i)=>{
dot(x,y,5.5,'#3d2e20');dot(x,y,2.8,i===3?'#d94626':'#e8be5d');text(lb,x,y+22,12,'#3a2b1d','Georgia',700)
});local(858,456,.08*sin(time*.8),()=>{
ring(0,0,34,'#4f4030',1.4);ring(0,0,28,'#4f403066',.8);burst(0,0,8,4,26,'#4f4030',1.6,0)
path('M0 -34L6 -6L0 0L-6 -6Z','#962e20');text('N',0,-38,11,'#4f4030','Georgia',700)
});noise(2800,'#5c482e18')
```

### O77 · 百万美元宝贝

```json
{"parts":["brush","paper"],"events":["16-bit 像素拳击馆聚光灯与三层绳圈擂台开启","红绿双方拳手滑步对攻、闪出连击数与命中火花","终结重拳触发血条归零与巨幅街机 K.O. 定格"]}
```

```js
bg('#140f24')
for(let x=0;x<960;x+=64)box(x,0,10,168,'#1f1838')
beam(280,0,130,360,'#fff3c414',.16);beam(680,0,130,360,'#fff3c414',-.16)
for(let row=0;row<3;row++){const by=224+row*26
for(let i=0;i<36;i++){const bounce=Math.floor(time*7+i*1.7)%2*4
const px=16+i*27,py=by-bounce;box(px,py,16,12,row===2?'#362854':'#251b3d');box(px+3,py-10,10,10,i%5===0?'#c99342':'#473569')}}
path('M64 316H896L960 540H0Z','#2b3b5e');path('M112 328H848L906 508H54Z','#3e5482')
for(let i=0;i<3;i++){const ry=268+i*24;line(80,ry,880,ry,i===1?'#e7dfd1':'#c9362b',4)}
box(72,240,22,124,'#c9362b');box(866,240,22,124,'#2d62a8')
const ko=time>=3.55
const hitSpark=time>3.32&&time<3.78
const shake=hitSpark?sin(time*70)*8:0
const p1X=338+ease(clamp(time/2.2))*76+(hitSpark?26:sin(time*7)*8)
const p2X=624-ease(clamp(time/2.2))*62+(ko?ease((time-3.55)/.6)*128:cos(time*6.5)*9)
const p2Fall=ko?ease((time-3.55)/.55):0
const boxer=(x,y,dir,trim,skin,punch,fall)=>{local(x+shake,y+fall*44,fall*1.22*dir,()=>{const s=8
if(fall<.4)box(-42,64,84,12,'#141d30aa',6)
box(-28,44,18,20,trim);box(12,44,18,20,trim);box(-24,18,14,28,skin);box(14,18,14,28,skin)
box(-30,-10,60,30,trim);box(-30,-12,60,8,'#f5efe0');box(-26,-62,52,52,skin);box(-18,-56,36,24,trim)
box(-18,-98,36,36,skin);box(-20,-104,40,14,'#2b1e16');box(dir>0?6:-14,-86,6,6,'#141214')
const reach=punch?52:16;box(dir>0?18:-46,-54,28,14,skin);box(dir>0?22+reach*0.4:-44-reach*0.4,-56,28,24,dir>0?'#d93829':'#2e78c9')
box(dir>0?38+reach*0.4:-44-reach*0.4,-52,8,10,'#ffffff66');box(dir>0?-4:-20,-42,24,22,dir>0?'#b5281c':'#225b9c')})}
boxer(p1X,382,1,'#2d8a5b','#e8b896',time>3.15&&time<3.85,0);boxer(p2X,382,-1,'#c4322b','#dba27d',time>1.2&&time<1.8,p2Fall)
if(hitSpark){local((p1X+p2X)/2,332,time*4,()=>{
burst(0,0,12,12,48,'#ffe375',5,0);burst(0,0,12,6,28,'#ff4a2e',4,.25);dot(0,0,18,'#fffbe6')})}
const hp1=.76,hp2=clamp(1-phase(.8,2.4)*.42-phase(3.2,3.6)*.58);box(42,32,374,30,'#110c1c');frameBox(42,32,374,30,'#f2e5c6',3)
box(46,36,366*hp1,22,'#34c768');box(46,36,366*hp1,7,'#7cf29f');box(544,32,374,30,'#110c1c');frameBox(544,32,374,30,'#f2e5c6',3)
if(hp2>0){
const w2=366*hp2;box(914-w2,36,w2,22,hp2<.25?'#f03a2e':'#e8b838');box(914-w2,36,w2,7,'#fff0a6')}
box(432,20,96,62,'#19112b');frameBox(432,20,96,62,'#fac557',3)
const clk=ko?42:Math.max(42,60-Math.floor(time*5));text(String(clk),480,66,42,'#fff3c4','Menlo',800)
text('P1 · MAGGIE',128,84,16,'#7cf29f','Menlo',800);text('P2 · CHAMP',838,84,16,'#ff7a6b','Menlo',800)
if(time>1.5&&time<3.55){text('3 HITS!',184,164,28,'#fac557','Menlo',800)}
if(time<1.3){text('ROUND 1 · FIGHT!',480,204,42,'#fac557','Menlo',800)
}else if(ko){const pop=ease((time-3.55)/.26);local(480,214,0,()=>{
c.scale(.6+pop*.4,.6+pop*.4);box(-174,-54,348,108,'#140c24dd',6);frameBox(-174,-54,348,108,'#fac557',4)
text('K . O . !',4,28,82,'#b8241c','Menlo',900);text('K . O . !',0,24,82,'#ffd866','Menlo',900)
});text('MILLION DOLLAR BABY · WINNER P1',480,492,16,'#fff3d1','Menlo',700)}
for(let y=0;y<540;y+=4)line(0,y,960,y,'#00000033',1.4)
```

### O78 · 撞车

```json
{"parts":["brush","paper"],"events":["洛杉矶夜空高架桥弧线与钠灯橙、霓虹青天际线亮起","长曝光白红车灯光轨与湿沥青路面反光交错拉长","温暖车灯光柱内浮现漫天飘雪与大光圈焦外光斑"]}
```

```js
bg(grad('#060b16','#162234',310));shade(260,210,260,'#2bc8e620');shade(720,220,280,'#ff8c3824')
for(let i=0;i<24;i++){const bx=i*44-20,bh=48+rand(i*5)*138,bw=38;box(bx,252-bh,bw,bh,'#0b1322')
if(i%4===1)line(bx+4,254-bh,bx+bw-4,254-bh,'#38e4ff88',2)
for(let j=0;j<8;j++)if(rand(i*13+j)>.62)box(bx+7+(j%3)*9,260-bh+j*13,5,6,j%2?'#ffbe6b66':'#5ce6ff55')}
box(0,252,960,288,grad('#0a101b','#05080f',288));path('M-20 318Q340 242 980 296L980 356Q360 300 -20 388Z','#151d2b')
path('M-20 420Q480 338 980 412L980 486Q480 412 -20 510Z','#111724');line(-20,318,980,296,'#2a3a52',2)
const lamps=[120,330,550,780];lamps.forEach((lx,i)=>{
const ly=268-sin(i*.9)*14;line(lx,ly,lx,ly-98,'#1c2536',3.2);line(lx,ly-98,lx+28,ly-94,'#1c2536',2.4)
shade(lx+28,ly-92,98,'#ff9b3855');dot(lx+28,ly-92,4.5,'#ffe6a8');path(`M${lx+28} ${ly-92}L${lx+118} ${ly+130}L${lx-58} ${ly+130}Z`,'#ffb45c14')})
for(let i=0;i<14;i++){const lane=i%2,tOff=(rand(i*7)*1.4+time*.45)%1.4
const yBase=lane?312+(i%4)*8:384+(i%4)*11
const len=160+rand(i*3)*190
const xEnd=lane?(1120-tOff*980):(tOff*1080-120)
const xStart=lane?xEnd+len:xEnd-len
const col=lane?'#ff2e3b':'#e6f8ff'
const g=c.createLinearGradient(xStart,yBase,xEnd,yBase);g.addColorStop(0,col+'00');g.addColorStop(.82,col+'cc');g.addColorStop(1,'#ffffff')
c.save();c.strokeStyle=g;c.lineWidth=lane?3.4:2.8;c.lineCap='round';c.beginPath();c.moveTo(xStart,yBase+sin(xStart*.004)*16)
c.quadraticCurveTo((xStart+xEnd)/2,yBase-12,xEnd,yBase+sin(xEnd*.004)*16);c.stroke();shade(xEnd,yBase+sin(xEnd*.004)*16,28,lane?'#ff2e3b88':'#88eeff88');c.restore()}
for(let j=0;j<42;j++){const rx=rand(j*11)*960,ry=416+rand(j*13)*114
box(rx+sin(time*2.6+j)*8,ry,26+rand(j*19)*68,2,j%3===0?'#ff364844':j%3===1?'#ffaa4844':'#5ee8ff33')}
for(let i=0;i<160;i++){const sx=(rand(i*3)*960+sin(time*1.2+i)*22)%960
const sy=(rand(i*7+19)*540+time*68)%540
let lit=0
for(const lx of lamps){const d=Math.hypot(sx-(lx+28),sy-250)
if(d<135)lit=Math.max(lit,1-d/135)}
if(lit>.08){dot(sx,sy,1+lit*2,'rgba(255,244,224,'+(lit*.85).toFixed(2)+')')}}
const bokehs=[[92,462,42,'#ff9838'],[846,448,54,'#ff2e46'],[184,96,34,'#4ce8ff'],[788,118,46,'#ffb85c'],[634,478,38,'#ff4a58']];bokehs.forEach(([bx,by,br,bc],i)=>{
const px=bx+sin(time*.7+i)*12,py=by+cos(time*.6+i)*8;shade(px,py,br,bc+'38');ring(px,py,br*.82,bc+'44',1.8)
});noise(2000,'#ffffff10')
```

### O79 · 无间行者

```json
{"parts":["brush","paper"],"events":["波士顿风化红砖墙与撕破的州议会金顶糊贴海报建立","多层喷漆模板逐遍喷出栏杆上的老鼠剪影与金顶轮廓","喷雾毛边与顺砖缝流挂的漆滴定格街头涂鸦质感"]}
```

```js
bg('#8c4936')
for(let r=0;r<19;r++){const y=r*29
for(let col=0;col<10;col++){const x=col*106+(r%2)*53-28
const n=rand(r*23+col);box(x+2,y+2,102,25,n>.65?'#9c533e':n>.3?'#844331':'#6e3729',1.5)}
line(0,y,960,y,'#3b251c',3)}
for(let i=0;i<16;i++)box(rand(i*5)*960,0,18+rand(i)*42,540,'#1a100c14')
local(726,262,.05,()=>{c.save();c.shadowColor='#140a0766';c.shadowBlur=12;c.shadowOffsetY=5
path('M-134 -188H126L134 -42L112 24L128 164L62 186L-18 158L-86 184L-132 142L-118 12Z','#e3d7be');c.restore()
box(-112,-164,224,204,'#1c2430');path('M-52 -24Q-52 -106 0 -106Q52 -106 52 -24Z','#d4a03c')
box(-62,-24,124,18,'#dfd7c4');box(-4,-128,8,24,'#d4a03c');text('BOSTON',0,78,34,'#1c1917','Arial Black',900)
text('STATE HOUSE',0,108,16,'#8c241b','sans-serif',800);line(-110,-62,118,-48,'#8c7a5c55',1.5);line(-98,42,108,28,'#8c7a5c55',1.4)})
const p1=phase(.2,2.1),p2=phase(1.4,3.4),p3=phase(2.4,4.4);c.save();c.save();c.beginPath();c.rect(0,0,640*p1,540);c.clip();box(76,344,486,16,'#141518',2)
for(let i=0;i<9;i++)box(102+i*54,360,12,180,'#141518')
local(324,344,0,()=>{path('M-52 -14Q-114 -12 -144 38Q-166 78 -116 94','#141518',7)
path('M-58 -6Q-52 -74 14 -82Q78 -86 112 -44L142 -28L114 -12Q84 -4 52 -2H-58Z','#141518')
dot(52,-82,16,'#141518');dot(74,-76,14,'#141518');path('M-18 -54Q24 -64 62 -44Q24 -42 -18 -54Z','#8c4936')
dot(96,-42,4.5,'#e7dfd1');path('M-26 -2L-34 8M44 -2L52 8M82 -8L92 6','#141518',4)
});c.restore()
if(p2>.02){
c.save();c.globalAlpha=p2*.88;path('M216 218Q216 112 324 112Q432 112 432 218Z','#d9a13b')
box(320,106,8,118,'#8c4936');box(212,164,224,7,'#8c4936');box(318,84,12,28,'#d9a13b');c.restore()}
if(p3>.02){c.save();c.globalAlpha=p3;local(294,458,-.04,()=>{text('NO RATS.',0,0,54,'#b8221d','Arial Black',900)})
for(let i=0;i<18;i++){
const dx=108+rand(i*7)*430,dy=356+rand(i*3)*12;box(dx,dy,2.8,14+rand(i*11)*88*p3,i%3===0?'#b8221dcc':'#141518dd',1)}
c.restore()}
for(let i=0;i<420;i++){const ang=rand(i*5)*pi*2,rad=82+rand(i*9)*145
dot(324+rad*cos(ang),278+rad*sin(ang)*.7,rand(i)*1.8,i%4?'#14151844':'#d9a13b44')}
c.restore();noise(3200,'#1c120d1a')
```

### O80 · 老无所依

```json
{"parts":["solid"],"events":["西德州低饱和荒原与压在地平线上的烈日黄昏显现","公路护柱与荒原灌木投下朝向镜头的超长逆光影","逆光剪影提箱立于荒野公路旁，镜头沉稳缓推"]}
```

```js
const BX=(w,h,d)=>new T.BoxGeometry(w,h,d);const CY=(a,b,h,s)=>new T.CylinderGeometry(a,b,h,s);const SP=(r,a,b)=>new T.SphereGeometry(r,a,b)
scene.background=new T.Color(0xcf8b5e);scene.fog=new T.FogExp2(0xd28e62,.024);key.intensity=3.4;key.color.setHex(0xffcb78);key.position.set(1.5,2.2,-42)
const skyAmb=new T.HemisphereLight(0xd99e6e,0x3a2a24,.85);scene.add(skyAmb);mesh(new T.PlaneGeometry(160,160),0x7c5b42,0,-1.1,0,{roughness:.96}).rotation.x=-pi/2
const road=mesh(BX(3.8,.05,120),0x36312d,0,-1.06,-34,{roughness:.92})
for(let i=0;i<26;i++){mesh(BX(.1,.06,1.6),0xc9a356,0,-1.04,-i*4.2+4,{roughness:.85})}
const mesaSpecs=[[-22,1.2,-52,18,4.6,8],[24,1.6,-58,22,5.6,9],[-8,.4,-62,14,2.8,6]];mesaSpecs.forEach(([x,y,z,w,h,d])=>{
mesh(BX(w,h,d),0x69463c,x,y,z,{roughness:.95})
});mesh(SP(3.2,36,24),0xffe296,.6,1.6,-56,{emissive:0xffbe59,emissiveIntensity:2.2,roughness:1})
for(let i=0;i<18;i++){const z=-2-i*3.4
for(const side of [-1,1]){
const px=side*(3.2+rand(i+side)*1.4);mesh(CY(.06,.08,1.5,6),0x382a24,px,-.38,z,{roughness:.95})
const sh=mesh(BX(.16,.02,6.8),0x2d1e1c,px,-.99,z+3.4,{roughness:1});sh.rotation.y=side*.06}
const bx=(i%2?1:-1)*(5.6+rand(i*7)*14);mesh(new T.DodecahedronGeometry(.45+rand(i)*.45,0),0x4f4e3c,bx,-.82,-4-rand(i*11)*34,{roughness:.95})}
const man=new T.Group();man.position.set(1.15,-1.04,-9.5);group.add(man)
const darkMat=new T.MeshStandardMaterial({color:0x171415,roughness:.88})
const addP=(geo,x,y,z)=>{const m=new T.Mesh(geo,darkMat);m.position.set(x,y,z);man.add(m);return m}
addP(CY(.12,.14,1.05,8),-.14,.52,0);addP(CY(.12,.14,1.05,8),.14,.52,0);addP(BX(.52,.78,.28),0,1.38,0);addP(SP(.17,12,10),0,1.94,0)
addP(CY(.36,.36,.04,16),0,2.04,0);addP(CY(.17,.19,.18,12),0,2.14,0);addP(BX(.14,.38,.54),.38,.86,0);mesh(BX(.65,.02,11.5),0x241716,1.15,-1.01,-3.8,{roughness:1})
camera.position.set(-.4,.75,6.2);camera.lookAt(.3,.4,-16)
return {scene,camera,update(t){
const s=t*params.speed;camera.position.set(-.35+sin(s*.35)*.28,.72+cos(s*.4)*.06,6.4-ease(s/5.8)*8.2);camera.lookAt(.5,.48,-16);man.rotation.y=-.18+.06*sin(s*.5)}}
})
c.save()
const g=c.createLinearGradient(0,0,0,1080);g.addColorStop(0,'rgba(44,24,26,.42)');g.addColorStop(.48,'rgba(245,172,82,.14)');g.addColorStop(1,'rgba(28,20,18,.48)')
c.fillStyle=g;c.fillRect(0,0,1920,1080);c.fillStyle='#0c0a09';c.fillRect(0,0,1920,96);c.fillRect(0,984,1920,96)
for(let i=0;i<600;i++){
c.fillStyle='rgba(255,244,220,.08)';c.fillRect(rand(i*3+frame)*1920,96+rand(i*7+frame)*888,2,2)}
c.restore()
```

### O81 · 贫民窟的百万富翁

```json
{"parts":["brush","paper"],"events":["饱和橙青色孟买屋顶铁皮棚与奔跑剪影开场","硬切至蓝紫金色答题演播室与扫动摇头灯光束","终极 2000 万卢比题目选项 A 锁定并转为翡翠金高光"]}
```

```js
if(time<2.5){
bg(grad('#e87c2a','#f5c668',310));shade(720,118,220,'#fff0a699');box(160,114,680,4,'#ffe49644')
for(let layer=0;layer<4;layer++){const baseY=235+layer*68
for(let i=0;i<11;i++){const x=i*96-24+sin(layer*3+i)*18,w=78+rand(layer*17+i)*36,h=54+layer*14
const roofCol=i%3===0?'#1f8a8c':i%3===1?'#c95c2e':'#9e4b28';box(x,baseY,w,h,'#4d2b1e');path(`M${x-6} ${baseY}L${x+w/2} ${baseY-18}L${x+w+6} ${baseY}Z`,roofCol)
if(i%2===0)box(x+14,baseY+14,16,22,'#19363c')}}
for(let i=0;i<2;i++){const ly=196+i*62;path(`M0 ${ly}Q480 ${ly+42} 960 ${ly-10}`,'#2a1a14',1.6)
for(let j=0;j<8;j++){
const lx=92+j*112,sw=sin(time*5+j)*6;box(lx,ly+16+sin(j*.8)*6,28,34+sw*.4,j%2?'#29c2c9':'#f59b2d',2)}}
for(let k=0;k<2;k++){const rx=160+time*210-k*68,ry=364-Math.abs(sin(time*8+k))*28;local(rx,ry,.12,()=>{
dot(0,-42,9,'#1a1210');path('M-8 -32L6 -32L12 -4L-10 -4Z','#1a1210');line(0,-6,14*sin(time*12),16,'#1a1210',5);line(0,-6,-14*sin(time*12),16,'#1a1210',5)})}
}else{const st=time-2.5;bg(grad('#0d0b2b','#1e154c'))
for(let i=0;i<4;i++){
const sx=120+i*240,ang=(i<2?.48:-.48)+sin(st*1.4+i)*0.22;beam(sx,-10,74,560,i%2?'#6b5cff36':'#f5b84228',ang)}
local(480,224,0,()=>{c.save();c.scale(1,.36)
for(let r=90;r<=310;r+=55)ring(0,0,r,'#5b7cff44',3)
c.restore();shade(0,-24,180,'#4f46e555');ring(0,-48,74,'#e8b948',5);ring(0,-48,62,'#7c98ff88',2)
for(let i=0;i<16;i++){const a=i*pi/8+st*.25;dot(68*cos(a),-48+68*sin(a),2.4,'#fff0b3')}
text('₹ 20,000,000',0,-42,16,'#ffe28a','sans-serif',800);text('FINAL QUESTION',0,-66,10,'#a6baff','sans-serif',700)})
const fl=c.createLinearGradient(80,0,880,0);fl.addColorStop(0,'#6e8bff00');fl.addColorStop(.5,'#c7d6ff55');fl.addColorStop(1,'#6e8bff00');box(80,174,800,3,fl)
const hex=(x,y,w,h,fill,strokeCol)=>{
const d=`M${x-w/2+18} ${y-h/2}H${x+w/2-18}L${x+w/2} ${y}L${x+w/2-18} ${y+h/2}H${x-w/2+18}L${x-w/2} ${y}Z`;path(d,fill);path(d,strokeCol,2.2)}
line(0,318,960,318,'#d4a64a88',1.6);hex(480,318,740,56,'#111842ee','#e8be5a')
text('Who is the third Musketeer alongside Athos and Porthos?',480,324,18,'#f7f5ee','sans-serif',700)
const opts=[['A','Aramis',284,394],['B','D’Artagnan',676,394],['C','Richelieu',284,458],['D','Rochefort',676,458]]
const locked=st>1.0,correct=st>1.75;opts.forEach(([keyL,val,ox,oy],i)=>{const isA=i===0
const fill=isA?(correct?'#168a52':locked?'#d9821e':'#10173dee'):'#10173dee'
const strk=isA&&(locked||correct)?'#ffe58f':'#6a82d9';hex(ox,oy,348,46,fill,strk);dot(ox-136,oy,5,'#f7c95c')
text(keyL+':',ox-114,oy+6,17,isA&&locked?'#141210':'#f7c95c','sans-serif',800);text(val,ox+10,oy+6,18,'#ffffff','sans-serif',700)})
if(correct)shade(284,394,140,'#34f58f44')}
noise(1800,'#ffffff12')
```

### O82 · 拆弹部队

```json
{"parts":["brush","paper"],"events":["美军拆弹教范沙色页与双线战术框建立","点描沙土剖面、155mm 炮弹 IED 线图与排线阴影绘制","带圈编号引线依次指向拆解节点并锁定主引爆线"]}
```

```js
bg('#dfd4b7');shade(720,420,280,'#b89c6a22');frameBox(34,26,892,488,'#1c1917',2.6)
frameBox(42,34,876,472,'#1c1917',1);box(42,34,876,40,'#5d684722');line(42,74,918,74,'#1c1917',1.8)
text('FM 4-30.51 · EOD RENDER-SAFE TECHNICAL MANUAL',268,59,14,'#1c1917','Menlo',700)
text('FIG. 4-12  //  155MM IED ASSEMBLY',744,59,13,'#525e3e','Menlo',700);box(44,376,872,128,'#cbb98f44');line(44,376,916,376,'#1c1917',2)
for(let i=0;i<780;i++){dot(52+rand(i*5)*856,382+rand(i*9)*116,1+rand(i)*1.3,'#4a3e2e66')}
const dProg=phase(.2,2.4);local(560,264,-.08,()=>{path('M-168 -46H82Q156 -44 198 0Q156 44 82 46H-168Z','#66734e55')
path('M-168 -46H82Q156 -44 198 0Q156 44 82 46H-168Z','#1c1917',2.6)
box(-142,-46,24,92,'#c98c3866');frameBox(-142,-46,24,92,'#1c1917',2);line(78,-45,78,45,'#1c1917',2);line(134,-34,134,34,'#1c1917',2)
c.save();c.beginPath();c.rect(-166,10,330,36);c.clip()
for(let x=-190;x<190;x+=7)line(x,0,x-26,56,'#1c191788',1)
c.restore();box(198,-14,34,28,'#c98c3888');frameBox(198,-14,34,28,'#1c1917',2)
path('M232 -6Q268 -6 268 54T192 108','#b52b22',2.6);path('M232 6Q284 18 272 78T192 118','#1c1917',2.2)
box(86,96,108,24,'#5d684755');frameBox(86,96,108,24,'#1c1917',2)
for(let i=0;i<5;i++)line(98+i*20,96,98+i*20,120,'#1c1917',1.4)
});local(184,232,0,()=>{
frameBox(-114,-134,228,248,'#1c1917',1.6);text('PROCEDURE · SEQUENCE',0,-112,12,'#1c1917','Menlo',700);line(-114,-100,114,-100,'#1c1917',1.2)
const stepsTxt=['1. ISOLATE DETONATOR','2. TRACE PRIMARY LEAD','3. NEUTRALIZE FUZE','4. CUT RED TRIGGER'];stepsTxt.forEach((st,i)=>{
const f=phase(.4+i*.6,1.1+i*.6)
if(f<.02)return
c.save();c.globalAlpha=f;text(st,-98,-72+i*30,11.5,i===3?'#a8261e':'#1c1917','Menlo',700);c.restore()
});local(0,56,0,()=>{
ring(0,0,42,'#1c1917',2);ring(0,0,34,'#5d6847',1.4);burst(0,0,24,35,6,'#1c1917',1.3,0)
const ang=time*1.2;line(0,0,28*cos(ang),28*sin(ang),'#b52b22',2.4);dot(0,0,4,'#1c1917')})})
const calls=[{n:'1',cx:406,cy:124,tx:438,ty:228,t0:.5},{n:'2',cx:604,cy:118,tx:648,ty:212,t0:1.2},{n:'3',cx:768,cy:134,tx:768,ty:244,t0:1.9},{n:'4',cx:844,cy:334,tx:792,ty:318,t0:2.6}]
calls.forEach(cl=>{const f=phase(cl.t0,cl.t0+.7)
if(f<.02)return
c.save();c.globalAlpha=f
const lx=cl.cx+(cl.tx-cl.cx)*f,ly=cl.cy+(cl.ty-cl.cy)*f;line(cl.cx,cl.cy,lx,ly,'#1c1917',1.6);dot(lx,ly,3.5,'#b52b22')
dot(cl.cx,cl.cy,16,'#dfd4b7');ring(cl.cx,cl.cy,16,'#1c1917',2.2);text(cl.n,cl.cx,cl.cy+5,14,'#1c1917','Menlo',800);c.restore()})
const lockP=phase(3.1,4.1)
if(lockP>.05){
const rx=826,ry=292,rad=16+4*sin(time*7);c.save();c.globalAlpha=lockP;ring(rx,ry,rad,'#b52b22',2.4)
line(rx-24,ry,rx-8,ry,'#b52b22',2);line(rx+8,ry,rx+24,ry,'#b52b22',2)
line(rx,ry-24,rx,ry-8,'#b52b22',2);line(rx,ry+8,rx,ry+24,'#b52b22',2);text('CUT POINT',rx,ry+38,11,'#b52b22','Menlo',800);c.restore()}
noise(2400,'#3b322218')
```

### O83 · 国王的演讲

```json
{"parts":["brush","paper"],"events":["罗格诊室冷灰绿斑驳油画墙过渡至琥珀金广播间","1939 年 BBC 弹簧悬吊金属话筒与红色 ON AIR 灯亮起","纤细金色声波丝带随演讲节律从话筒振膜向外舒展"]}
```

```js
const morph=phase(1.0,3.2);bg(grad('#3d524e','#273533'))
for(let i=0;i<145;i++){const px=rand(i*5)*960,py=rand(i*9)*460,r=14+rand(i*13)*42
dot(px,py,r,i%3===0?'#56706a26':i%3===1?'#2a3b3828':'#8a96881c')}
box(0,432,960,108,'#262420');line(0,432,960,432,'#6e6556',4);line(0,439,960,439,'#141210',2);c.save();c.globalAlpha=.25+morph*.75
const amb=c.createLinearGradient(220,0,960,0)
amb.addColorStop(0,'#c98c3a00');amb.addColorStop(.52,'#b87c2d88');amb.addColorStop(1,'#8c5618dd');box(220,0,740,432,amb)
for(let x=490;x<950;x+=54){for(let y=34;y<410;y+=54){line(x,y-27,x+27,y,'#4f2d1044',1.2);line(x+27,y,x,y+27,'#4f2d1044',1.2)
line(x,y+27,x-27,y,'#4f2d1044',1.2);line(x-27,y,x,y-27,'#4f2d1044',1.2);dot(x,y,2.4,'#f2c57255')}}
c.restore();path('M42 0L270 0L460 432L120 432Z','#fff1cf14')
const onAir=phase(1.8,2.4);local(480,58,0,()=>{box(-68,-18,136,36,'#1a1412',4);frameBox(-68,-18,136,36,'#8c6b3b',2)
if(onAir>.1){shade(0,0,66,'#e82c2466');box(-62,-12,124,24,'#b81d18',2)}
text('ON AIR',0,6,15,onAir>.5?'#fff2d6':'#523834','Georgia',700)})
const amp=.25+phase(2.0,3.8)*.75
for(let w=0;w<5;w++){c.beginPath()
for(let x=90;x<=870;x+=6){const env=Math.exp(-Math.pow((x-480)/235,2))
const y=268+(w-2)*11+sin(x*.032-time*4.5+w*.9)*28*env*amp*sin(time*2.1+w*.4)
if(x===90)c.moveTo(x,y);else c.lineTo(x,y)}
c.strokeStyle=w===2?'#ffe696cc':'#e0ab4e66';c.lineWidth=w===2?2.4:1.3;c.stroke()}
local(480,268,0,()=>{shade(0,0,155,'#f7bd5c33');box(-6,96,12,172,'#1e1a18');box(-2,96,3,172,'#c9934288')
path('M-56 268H56L34 244H-34Z','#1a1715');ring(0,0,92,'#c99342',6);ring(0,0,86,'#f7df99',1.6)
for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){line(sx*64,sy*64,sx*24,sy*26,'#d8be84',2)
for(let k=1;k<=4;k++){const px=sx*(64-k*9),py=sy*(64-k*9);dot(px,py,2.2,'#f7df99')}}
c.save();c.shadowColor='#00000088';c.shadowBlur=18;box(-32,-56,64,112,'#262422',24);c.restore();frameBox(-28,-50,56,100,'#c9934288',1.6)
for(let i=0;i<9;i++){box(-22,-36+i*9,44,4,i%2?'#d6c7a8':'#8c7d65',2)}
box(-18,32,36,14,'#c99342',2);text('BBC',0,42,9,'#1a1612','Georgia',800)
});text('THE KING’S SPEECH · 3 SEPTEMBER 1939',480,498,13,'#e7dfd188','Georgia',600);noise(2600,'#fff2cc14')
```

### O84 · 艺术家

```json
{"parts":["brush","paper"],"events":["2011 精致银盐黑白 4:3 学院画幅与装饰艺术边框显现","好莱坞舞台追光剪影与镜面舞池高光柔和闪烁","复古默片对白字幕卡浮现，唯有一抹暖金玫瑰徽点亮"]}
```

```js
const flick=.94+.06*sin(time*27)*cos(time*13);bg('#08080a')
for(let x=0;x<124;x+=18){box(x,0,10,540,'#111114');box(960-x-10,0,10,540,'#111114')}
c.save();c.beginPath();c.rect(128,16,704,508);c.clip();box(128,16,704,508,grad('#242426','#0e0e10',524))
shade(480,148,260,'#ffffff26');beam(270,16,130,360,'#ffffff16',.22+.03*sin(time))
beam(690,16,130,360,'#ffffff16',-.22-.03*sin(time));frameBox(152,36,656,468,'#eceae4',2.2);frameBox(162,46,636,448,'#eceae488',1)
for(const [cx,cy,sx,sy] of [[162,46,1,1],[798,46,-1,1],[162,494,1,-1],[798,494,-1,-1]]){local(cx,cy,0,()=>{c.scale(sx,sy)
for(let k=0;k<5;k++)line(0,0,36*cos(k*.39),36*sin(k*.39),'#f2f0ea99',1.4)
box(0,0,14,14,'#0e0e10');frameBox(0,0,14,14,'#eceae4',1.4)})}
local(480,192,0,()=>{
line(-210,48,210,48,'#f2f0ea55',1.2);c.beginPath();c.ellipse(0,52,112,11,0,0,pi*2);c.fillStyle='#ffffff24';c.fill()
const step=sin(time*3.2)*5;local(step,46,0,()=>{line(-8,0,-12,-48,'#0a0a0c',8);line(10,0,16,-48,'#0a0a0c',8)
path('M-20 -46L-16 -96H16L22 -46L10 -56H-10Z','#0a0a0c');path('M-8 -94L0 -68L8 -94Z','#f7f6f2')
line(16,-86,44,-118,'#0a0a0c',5);line(-16,-86,-44,-66,'#0a0a0c',5);line(-44,-66,-64,2,'#dedcd6',2);dot(0,-108,12,'#0a0a0c')
local(8,-122,.22,()=>{box(-16,-4,32,4,'#0a0a0c');box(-11,-24,22,22,'#0a0a0c');line(-11,-6,11,-6,'#e8e6e0',2)})
shade(-10,-80,22,'#e8b85a66');dot(-10,-80,4,'#f0c05e');dot(-10,-80,1.8,'#fff4d6')})})
const tProg=phase(.4,2.0);c.save();c.globalAlpha=tProg*flick;line(290,278,670,278,'#eceae466',1)
text('“With pleasure!”',480,352+sin(frame*1.7)*.6,50,'#faf9f5','Georgia',400);line(338,382,622,382,'#eceae466',1)
text('THE ARTIST  ·  HOLLYWOOD, 1929',480,432,14,'#d8d6cf','Georgia',600);c.restore()
if(rand(frame*3)>.72)line(220+rand(frame)*520,16,220+rand(frame)*520,524,'#ffffff22',1)
noise(2800,'#ffffff16');c.restore()
```

### O85 · 逃离德黑兰

```json
{"parts":["brush","paper"],"events":["制片桌摊开 70 年代泛黄新闻纸杰克·柯比科幻漫画页","粗墨线、四色网点与柯比能量泡爆发宇宙星际战车","镜头切入底格真实跑道出逃：瑞士航空客机拉升冲破封锁"]}
```

```js
bg(grad('#5e3e26','#3a2415'))
for(let i=0;i<16;i++)line(0,i*36,960,i*36+8,'#26160c22',2)
local(480,270,.026,()=>{
c.save();c.shadowColor='#08040299';c.shadowBlur=26;c.shadowOffsetY=12;box(-374,-242,748,484,'#eddcb2',3);c.restore()
for(let x=-356;x<=356;x+=16){for(let y=-226;y<=226;y+=16){dot(x,y,1.6,(x+y)%32===0?'#1b4a7a22':'#b834241c')}}
box(-352,-224,704,46,'#18181a');box(-348,-220,148,38,'#d93829');text('ARGO!',-274,-192,28,'#fff4d1','Arial Black',900)
text('JACK KIRBY CONCEPT STORYBOARD  ·  TEHRAN 1979',112,-196,15,'#f7d86b','sans-serif',800)
c.save();c.beginPath();c.rect(-352,-168,386,192);c.clip();box(-352,-168,386,192,grad('#194680','#28a4b8',192))
burst(-156,-72,28,28,220,'#f7d45955',4,time*.2);local(-156,-74,.06*sin(time*2),()=>{
path('M-112 22L-54 -48H54L112 22L48 44H-48Z','#d93829');path('M-112 22L-54 -48H54L112 22L48 44H-48Z','#141416',4)
path('M-46 -48L0 -84L46 -48Z','#f5c644');path('M-46 -48L0 -84L46 -48Z','#141416',3.5);box(-34,-26,68,28,'#6df0ff');frameBox(-34,-26,68,28,'#141416',3.5)
for(let i=0;i<44;i++){const ang=rand(i*5)*pi*2,rad=48+rand(i*9)*96
dot(rad*cos(ang)+sin(time*3+i)*4,rad*sin(ang)*.68,3+rand(i*11)*9,'#141416')}
});c.restore();frameBox(-352,-168,386,192,'#141416',4.5);c.save();c.beginPath();c.rect(46,-168,306,192);c.clip()
box(46,-168,306,192,'#d63b2b');burst(198,-72,18,18,180,'#f7d046',7,-time*.25)
path('M94 -128L134 -102L178 -142L218 -100L284 -132L262 -76L318 -56L256 -28L286 12L214 -12L172 18L142 -22L78 -12L116 -64Z','#fff2c2')
path('M94 -128L134 -102L178 -142L218 -100L284 -132L262 -76L318 -56L256 -28L286 12L214 -12L172 18L142 -22L78 -12L116 -64Z','#141416',3.5)
text('FAKE FILM.',198,-82,25,'#141416','Arial Black',900)
text('REAL ESCAPE!',198,-50,24,'#c42318','Arial Black',900);c.restore();frameBox(46,-168,306,192,'#141416',4.5)
const jetF=phase(.5,4.8);c.save();c.beginPath();c.rect(-352,36,704,190);c.clip();box(-352,36,704,190,grad('#f2b65a','#d4743b',190))
path('M-352 152L-210 92L-64 134L118 82L276 128L352 96V162H-352Z','#6e4a38');box(-352,158,704,68,'#3a3836')
for(let x=-320;x<340;x+=68)box(x,186,38,6,'#f2d888')
for(let j=0;j<2;j++){
const jx=-270+jetF*330-j*86;box(jx,162,48,18,'#263826',2);frameBox(jx,162,48,18,'#141416',2.5);dot(jx+10,182,7,'#141416');dot(jx+38,182,7,'#141416')
for(let d=0;d<4;d++)dot(jx-12-d*11,176-d*3,8+d*3,'#f0dec088')}
local(-180+jetF*410,152-jetF*76,-.16*jetF,()=>{path('M-110 8L68 -8Q114 -8 122 6Q96 18 54 18H-106Z','#f7f4eb')
path('M-110 8L68 -8Q114 -8 122 6Q96 18 54 18H-106Z','#141416',3.2)
path('M-108 8L-128 -42H-96L-68 4Z','#c92420');path('M-108 8L-128 -42H-96L-68 4Z','#141416',3);box(-108,-26,12,4,'#fff');box(-104,-30,4,12,'#fff')
path('M-22 10L34 32L66 28L18 8Z','#d8d4c8');path('M-22 10L34 32L66 28L18 8Z','#141416',2.8);line(-128,16,-210,24,'#141416',2.5);line(-118,22,-188,30,'#fff2c2',2)
});box(-338,48,214,32,'#f7d95c');frameBox(-338,48,214,32,'#141416',2.8)
text('WHEELS UP · TEHRAN',-231,70,13,'#141416','Arial Black',900);c.restore();frameBox(-352,36,704,190,'#141416',4.5)
});noise(2200,'#2b1e1018')
```

### O86 · 为奴十二年

```json
{"parts":["brush","paper"],"events":["深酒红丝绒盒与雕花黄铜窗框呈现 1850 年代银版盒","氧化汞银版从乳白雾气中缓缓显影出木椅与小提琴","微弱银镜反光扫过琴弦与铜框，留白克制肃穆"]}
```

```js
const ov=(x,y,rx,ry,col,r=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,r,0,pi*2);c.fillStyle=col;c.fill()}
bg(grad('#36101c','#19060d'));shade(480,270,420,'#6e1e3628');local(480,270,0,()=>{
c.save();c.shadowColor='#050103cc';c.shadowBlur=38;c.shadowOffsetY=14;box(-248,-242,496,484,'#9e7334',10);c.restore()
const bm=c.createLinearGradient(-240,-236,240,236)
bm.addColorStop(0,'#d4a857');bm.addColorStop(.32,'#8c6224');bm.addColorStop(.54,'#f0cd7e');bm.addColorStop(.82,'#7c541d');bm.addColorStop(1,'#c79a48')
box(-238,-232,476,464,bm,8);frameBox(-224,-218,448,436,'#523612',2)
for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){local(sx*196,sy*190,0,()=>{ring(0,0,14,'#614116',1.6);dot(0,0,4,'#f5da93')})}
c.save();path('M-178 -196H178L196 -178V178L178 196H-178L-196 178V-178Z','#a8a296');c.beginPath()
c.moveTo(-174,-192);c.lineTo(174,-192);c.lineTo(192,-174);c.lineTo(192,174)
c.lineTo(174,192);c.lineTo(-174,192);c.lineTo(-192,174);c.lineTo(-192,-174);c.closePath();c.clip()
const ag=c.createLinearGradient(-192,-192,192,192);ag.addColorStop(0,'#b8b3a6');ag.addColorStop(.5,'#c9c4b8');ag.addColorStop(1,'#969184');box(-196,-196,392,392,ag)
const dev=phase(.2,4.1);c.save();c.globalAlpha=dev;box(-196,-196,392,392,grad('#4d4942','#2c2924',392))
box(-196,98,392,98,'#3a352e');line(-196,98,196,98,'#635d52',1.6);local(-26,18,0,()=>{
ov(26,118,92,14,'#17151299');box(-72,-128,11,238,'#2e2923');box(46,-128,11,238,'#2e2923');box(-62,-112,110,16,'#3d362e');box(-62,-68,110,13,'#352f28')
for(let s=0;s<4;s++)box(-48+s*26,-96,5,112,'#26221d')
path('M-84 18H68L82 32H-70Z','#4a4238');box(-70,32,12,86,'#26221c');box(64,32,12,86,'#26221c')
});local(46,42,.24,()=>{ov(0,38,44,46,'#2b2520');ov(0,-24,34,36,'#332c26')
c.beginPath();c.ellipse(0,38,40,42,0,0,pi*2);c.strokeStyle='#7a7062';c.lineWidth=1.4;c.stroke()
c.beginPath();c.ellipse(0,-24,30,32,0,0,pi*2);c.strokeStyle='#7a7062';c.lineWidth=1.4;c.stroke()
box(-9,-146,18,148,'#1a1714',3);dot(0,-152,11,'#24201c');path('M-18 16Q-22 32 -14 44M18 16Q22 32 14 44','#141210',2.4)
box(-16,32,32,4,'#8f8574');path('M-9 54H9L5 80H-5Z','#171412')
for(let i=0;i<4;i++)line(-4.5+i*3,-144,-4.5+i*3,58,'#d4cec2aa',.8)
local(58,-22,-.18,()=>{
line(0,-128,4,132,'#26211c',3.5);line(-5,-122,-1,126,'#c7c0b0aa',1.1);box(-6,118,12,16,'#171412')})
});c.restore()
for(let y=-190;y<190;y+=5)line(-192,y,192,y,'#ffffff0c',.8)
const sheenX=-280+(time*120)%660;path(`M${sheenX} -210L${sheenX+84} -210L${sheenX-28} 210L${sheenX-112} 210Z`,'#ffffff16')
const vig=c.createRadialGradient(0,0,115,0,0,226);vig.addColorStop(0,'#2b221800');vig.addColorStop(.72,'#2a323b33');vig.addColorStop(1,'#171310bb')
box(-196,-196,392,392,vig);c.restore();path('M-174 -192H174L192 -174V174L174 192H-174L-192 174V-174Z','#e5be6b',3)
});text('SOLOMON NORTHUP · 1853',480,524,11,'#c7a46b88','Georgia',600);noise(2600,'#fff8e614')
```

### O87 · 鸟人

```json
{"parts":["solid"],"events":["圣詹姆斯剧院后台狭窄走廊开启手持一镜到底长镜头","暖钨丝化妆镜灯泡与冷绿荧光灯管交错掠过红砖门廊","尽头铁门推开，时代广场巨幅霓虹强光倾泻入走廊"]}
```

```js
const BX=(w,h,d)=>new T.BoxGeometry(w,h,d);scene.background=new T.Color(0x131014);scene.fog=new T.FogExp2(0x151116,.042)
key.intensity=.6;key.position.set(0,4,2);scene.add(new T.AmbientLight(0x282026,.9))
mesh(BX(5.6,.2,46),0x33261f,0,-1.85,-18,{roughness:.68,metalness:.08});mesh(BX(5.6,.2,46),0x1a181c,0,2.55,-18,{roughness:.9})
for(let p=-1;p<=1;p++)mesh(new T.CylinderGeometry(.06,.06,44,8),0x3a3d42,p*1.1,2.22,-18,{metalness:.7,roughness:.35}).rotation.x=pi/2
const flLights=[]
for(let i=0;i<11;i++){
const z=2-i*3.6;mesh(BX(.35,4.4,3.55),i%2?0x6e1f1c:0x591817,-2.65,.35,z,{roughness:.88})
mesh(BX(.05,1.25,.88),0xe6d6b5,-2.44,.55,z,{roughness:.6});mesh(BX(.06,.82,.64),i%2?0xb82924:0x1f3a5c,-2.42,.6,z,{roughness:.5})
mesh(BX(.35,4.4,3.55),0x1f2b33,2.65,.35,z,{roughness:.75});mesh(BX(.12,2.7,1.45),0x4f3224,2.44,-.4,z,{roughness:.6})
mesh(BX(.08,1.15,.9),0x9db0ad,2.42,.45,z-1.2,{roughness:.15,metalness:.65})
mesh(new T.SphereGeometry(.12,10,8),0xffd599,2.32,1.25,z-1.2,{emissive:0xff9838,emissiveIntensity:3.2})
const flTube=mesh(BX(.14,.09,1.8),0xd9fff5,0,2.38,z,{emissive:0x66f0d2,emissiveIntensity:2.2});flLights.push(flTube)}
const warmL1=new T.PointLight(0xff8c36,16,12);warmL1.position.set(1.6,1.1,-4);scene.add(warmL1)
const coolL1=new T.PointLight(0x63f2d6,12,13);coolL1.position.set(0,1.9,-13);scene.add(coolL1)
const warmL2=new T.PointLight(0xff7e2e,18,14);warmL2.position.set(1.4,1.0,-22);scene.add(warmL2)
const exitDoor=mesh(BX(2.4,3.2,.16),0x2a2d33,-1.2,-.2,-36.2,{roughness:.45,metalness:.5})
const tsGroup=new T.Group();tsGroup.position.set(0,.4,-39.5);group.add(tsGroup)
const addTS=(w,h,col,x,y,z)=>{
const m=new T.Mesh(BX(w,h,.2),new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:3.6,roughness:.2}));m.position.set(x,y,z);tsGroup.add(m);return m}
addTS(6.8,5.4,0xfff3d1,0,.6,-2.2);addTS(2.4,4.2,0xff2b6d,-2.4,.5,-.6);addTS(2.6,4.0,0x2ce8ff,2.4,.4,-.5);addTS(4.2,1.3,0xffc942,0,2.3,-.2)
const tsLight=new T.PointLight(0xffdfa6,45,28);tsLight.position.set(0,.8,-35.2);scene.add(tsLight);camera.position.set(0,.15,3.5);camera.lookAt(0,.15,-20)
return {scene,camera,update(t){const s=t*params.speed
const travel=ease(s/5.8)*28.5
const bobX=.22*sin(s*4.2)+.09*cos(s*9.5)
const bobY=.12+.11*Math.abs(sin(s*6.8))
const lookX=1.35*sin(s*1.25)*clamp(1-s/5.2);camera.position.set(bobX,bobY,3.6-travel)
camera.lookAt(lookX,.22,-12-travel);camera.rotation.z=.025*sin(s*3.4);flLights.forEach((m,i)=>{
const buzz=sin(s*28+i*7)>.86?.5:2.4;m.material.emissiveIntensity=buzz})
const openP=ease((s-2.6)/1.8);exitDoor.rotation.y=-openP*1.25;exitDoor.position.x=-1.2-openP*.65;tsLight.intensity=18+openP*52}}
})
const open2=ease((time-2.6)/2.2);c.save()
if(open2>.02){const rad=c.createRadialGradient(960,520,40,960,520,860)
rad.addColorStop(0,'rgba(255,244,210,'+(open2*.42).toFixed(2)+')')
rad.addColorStop(.5,'rgba(255,140,84,'+(open2*.16).toFixed(2)+')');rad.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=rad;c.fillRect(0,0,1920,1080)}
c.fillStyle='#080709';c.fillRect(0,0,1920,76);c.fillRect(0,1004,1920,76);c.restore()
```

### O88 · 聚焦

```json
{"parts":["brush","paper"],"events":["波士顿环球报缩微胶片阅读机灰绿玻璃屏点亮","报纸网点版面横向移焦锁定年度教区名录档案","高亮扫描光带扫过被红圈标出的关键记录与扫描线"]}
```

```js
bg('#151d1c');c.save();c.shadowColor='#040807cc';c.shadowBlur=32;box(56,28,848,484,'#222c2a',18);c.restore()
frameBox(66,38,828,464,'#384845',2);c.save();c.beginPath();c.roundRect(86,52,788,412,12);c.clip()
const scrG=c.createRadialGradient(480,258,40,480,258,460)
scrG.addColorStop(0,'#bdd1bc');scrG.addColorStop(.78,'#9ab39c');scrG.addColorStop(1,'#6d8571');box(86,52,788,412,scrG)
const reelX=(1-ease(time/2.6))*340;local(480-reelX,258,0,()=>{
text('THE BOSTON GLOBE · ARCHIVE REEL #76-B',0,-156,14,'#1a2b26','Georgia',700);line(-346,-142,346,-142,'#1a2b26',2.8);line(-346,-136,346,-136,'#1a2b26',1)
text('SPOTLIGHT SPECIAL REPORT',0,-98,38,'#152420','Georgia',700);line(-346,-78,346,-78,'#1a2b26',1.6)
for(let col=0;col<3;col++){const cx=-336+col*236
if(col>0)line(cx-16,-66,cx-16,174,'#1a2b2666',1)
if(col===1){
box(cx,-62,204,116,'#31453e');path(`M${cx+34} 54V-12L${cx+64} -44L${cx+94} -12V54Z`,'#162420');path(`M${cx+112} 54V2H${cx+178}V54Z`,'#1e302a')
for(let hx=cx+4;hx<cx+202;hx+=7)for(let hy=-58;hy<52;hy+=7)dot(hx,hy,1.4,'#bdd1bc55')
text('PARISH DIRECTORY · 1976–1994',cx+102,72,9.5,'#1a2b26','Menlo',700)}
const startRow=col===1?7:0
for(let r=startRow;r<15;r++){const y=-54+r*15.5
const w=196*(.68+.32*rand(col*31+r))
const isHit=(col===0&&r===6)||(col===2&&r===4)||(col===2&&r===10)
if(isHit){box(cx-4,y-10,198,13,'#e8f596aa')
text(col===0?'SICK LEAVE · REASSIGNED':r===4?'UNASSIGNED · ARCHIVE':'EMERGENCY LEAVE · #44',cx+94,y,10,'#11211c','Menlo',800)
}else{box(cx,y-6,w,4.2,'#1e302aaa')}}}
const mkP=phase(2.7,3.6)
if(mkP>.02){c.save();c.globalAlpha=mkP;c.beginPath();c.ellipse(234,12,110,19,-.04,0,pi*2)
c.strokeStyle='#a82820cc';c.lineWidth=3;c.stroke();c.beginPath();c.ellipse(-238,34,104,17,.03,0,pi*2)
c.strokeStyle='#a82820cc';c.lineWidth=3;c.stroke();c.restore()}})
for(let x=92;x<868;x+=12)for(let y=58;y<458;y+=12)dot(x,y,1.15,'#142b242a')
const scanY=62+((time*86)%392)
const sb=c.createLinearGradient(0,scanY-24,0,scanY+24)
sb.addColorStop(0,'#e8ffcc00');sb.addColorStop(.5,'#ecffd688');sb.addColorStop(1,'#e8ffcc00');box(86,scanY-24,788,48,sb)
for(let y=54;y<464;y+=4)line(86,y,874,y,'#0d241c24',1)
for(let i=0;i<24;i++){dot(104+rand(i*7)*752,70+rand(i*11)*376,1+rand(i)*1.4,'#14241e55')}
line(466,258,494,258,'#13262066',1);line(480,244,480,272,'#13262066',1);c.restore()
text('MICROFILM READER · 24X LENS',192,492,12,'#8da696','Menlo',700);dot(788,488,5,'#64d98a');text('LAMP ON',832,492,11,'#8da696','Menlo',700)
```

### O89 · 月光男孩

```json
{"parts":["brush","paper"],"events":["迈阿密深夜大西洋月光海平线与深群青油画底铺开","雕塑感少年侧面肖像以青绿、钴蓝与品红霓虹侧逆光成型","顺形体走向的厚涂油画笔触在月光与洋红之间缓缓呼吸"]}
```

```js
bg(grad('#09132e','#101d42'));box(0,382,960,158,grad('#0a1c36','#060f22',158))
for(let i=0;i<36;i++){
const ry=388+i*4.2,rw=44+rand(i*5)*180;box(480-rw/2+sin(time*1.6+i*.7)*28,ry,rw,1.8,i%3?'#48d8e036':'#c4d8ff24')}
const mgX=665+46*cos(time*.85),mgY=242+18*sin(time*.7);shade(330,192,290,'#22b8c744')
shade(mgX,mgY,270,'#e82c8266');local(472,272,0,()=>{const breath=.012*sin(time*1.1);c.rotate(breath)
path('M-228 268Q-202 156 -88 128L-44 102V54H48V106L98 130Q206 160 228 268Z','#0c1a3d')
path('M-84 -24Q-92 -136 4 -148Q102 -152 106 -38Q108 32 76 74Q42 114 -4 116Q-62 114 -82 54Z','#0f224d')
path('M-84 -24Q-90 -132 0 -146Q-36 -110 -44 -28Q-48 48 -12 114Q-64 110 -82 52Z','#1d8a99aa');path('M-224 268Q-196 164 -86 132L-44 108V162L-128 268Z','#186d8088')
path('M42 -140Q102 -138 106 -36Q106 32 74 74Q48 104 16 112Q56 64 62 -24Q64 -96 42 -140Z','#d9297aaa')
path('M94 132Q196 162 222 268H146L74 162Z','#b8226877');path('M-56 -32Q-28 -44 -4 -34M16 -34Q44 -44 70 -32','#071029',5)
c.beginPath();c.ellipse(-28,-16,14,7,0,0,pi*2);c.fillStyle='#081229';c.fill();c.beginPath();c.ellipse(40,-16,14,7,0,0,pi*2);c.fillStyle='#081229';c.fill()
dot(-31,-17,2.6,'#99f6ff');dot(37,-17,2.6,'#ff9ed2');path('M6 -32L0 20L18 24','#1d8a99bb',4)
path('M14 -24L18 18','#f263a888',2.5);path('M-18 54Q8 44 36 54Q8 62 -18 54Z','#16456b');path('M-16 56Q8 72 34 56Q8 62 -16 56Z','#c9387d99')
path('M-84 -42Q-88 -142 6 -152Q104 -152 106 -46Q86 -108 6 -112Q-66 -110 -84 -42Z','#081024')
for(let i=0;i<420;i++){const a=rand(i*5)*pi*2,rad=22+rand(i*7)*168
const bx=rad*cos(a)*.88,by=rad*sin(a)*1.08-12
if(by>240)continue
const ang=Math.atan2(by+12,bx)+pi/2+sin(i)*.25
const isRight=bx>12+sin(by*.03)*18
const col=isRight?(i%3===0?'#ff4da666':'#c2257044'):(i%3===0?'#42f0f55c':i%2?'#2277a84a':'#8cd8ff33')
const len=10+rand(i*11)*18;local(bx,by,ang+sin(time*.6+i*.1)*.06,()=>{box(-len/2,-1.8,len,3.6,col,1.8)})}
});text('IN MOONLIGHT, BLACK BOYS LOOK BLUE.',480,506,13,'#9eeaf288','Georgia',600);noise(2200,'#9eeaf212')
```

### O90 · 水形物语

```json
{"parts":["solid"],"events":["被水淹没的 1962 复古瓷砖浴室与弧形铅窗浸没在青绿水下","上方水面射下倾斜青绿丁达尔光束，气泡摇曳上升","暖琥珀壁灯点亮青橙电影反差，水面焦散光网在瓷砖摇曳"]}
```

```js
const BX=(w,h,d)=>new T.BoxGeometry(w,h,d);const SP=(r,a,b)=>new T.SphereGeometry(r,a,b)
scene.background=new T.Color(0x073b44);scene.fog=new T.FogExp2(0x08404a,.048)
key.intensity=1.9;key.color.setHex(0x8af5e8);key.position.set(-4,11,3);scene.add(new T.HemisphereLight(0x52e0d4,0x052126,1.2))
const floorG=new T.Group();group.add(floorG)
for(let ix=-6;ix<=6;ix++){for(let iz=-6;iz<=4;iz++){const dark=(ix+iz)%2===0
mesh(BX(1.18,.12,1.18),dark?0x114f52:0x66aba4,ix*1.2,-2.6,iz*1.2-2,{roughness:.32,metalness:.1})}}
mesh(BX(18,10,.3),0x0c454a,0,2.2,-9.2,{roughness:.4});mesh(new T.CircleGeometry(2.1,28,0,pi),0x9ffcf2,0,2.6,-9.0,{emissive:0x5ce8dc,emissiveIntensity:1.5})
mesh(BX(4.2,3.4,.12),0x9ffcf2,0,.9,-9.0,{emissive:0x4ed9cc,emissiveIntensity:1.3})
for(const mx of [-1.05,0,1.05])mesh(BX(.12,5.6,.18),0x092429,mx,1.8,-8.92,{roughness:.6})
for(const my of [-.2,1.2,2.6])mesh(BX(4.3,.12,.18),0x092429,0,my,-8.92,{roughness:.6})
const tub=new T.Group();tub.position.set(-1.8,-1.55,-3.8);group.add(tub)
const tubMat=new T.MeshStandardMaterial({color:0xdcebe6,roughness:.24,metalness:.1})
const addTub=(geo,x,y,z)=>{const m=new T.Mesh(geo,tubMat);m.position.set(x,y,z);tub.add(m);return m}
addTub(BX(3.4,.18,1.5),0,0,0);addTub(BX(3.4,.88,.14),0,.44,.72);addTub(BX(3.4,.88,.14),0,.44,-.72);addTub(BX(.14,.88,1.5),-1.68,.44,0)
addTub(BX(.14,.88,1.5),1.68,.44,0)
for(const sx of [-4.2,4.2]){
mesh(new T.CylinderGeometry(.07,.07,8.5,10),0x9e7a3c,sx*1.12,1.6,-8.6,{roughness:.35,metalness:.75})
mesh(SP(.26,16,12),0xffe2a8,sx,1.65,-8.4,{emissive:0xff9c38,emissiveIntensity:3.4})
const pl=new T.PointLight(0xffa042,14,12);pl.position.set(sx,1.65,-7.6);scene.add(pl)}
const shafts=[]
for(let i=0;i<5;i++){
const sh=mesh(new T.ConeGeometry(1.1+i*.25,9.5,16,1,true),0x8cfcf0,-1.8+i*.95,1.2,-5.6+i*.3,{transparent:true,opacity:.09,roughness:1,side:T.DoubleSide})
sh.rotation.z=-.24;sh.rotation.x=.22;shafts.push(sh)}
const bubbles=[]
for(let i=0;i<115;i++){const r=.04+rand(i*3)*.13
const m=mesh(SP(r,10,8),0xcafcf7,rand(i*7)*11-5.5,rand(i*11)*8-3,rand(i*13)*7-6.5,{transparent:true,opacity:.48,roughness:.08,metalness:.2})
bubbles.push({m,sp:.45+rand(i*17)*.85,ox:m.position.x,ph:rand(i*23)*6.28})}
camera.position.set(1.6,.5,7.2);camera.lookAt(-.2,.2,-5)
return {scene,camera,update(t){
const s=t*params.speed;camera.position.set(2.1*sin(s*.36),.45+.45*cos(s*.45),7.4-ease(s/5.8)*2.4)
camera.lookAt(-.2,.35,-5);tub.position.y=-1.48+sin(s*.85)*.22;tub.rotation.z=.04*sin(s*.65)
shafts.forEach((sh,i)=>{sh.material.opacity=.065+.03*sin(s*1.8+i*1.1)});bubbles.forEach(b=>{
b.m.position.y=((b.m.position.y+3+b.sp*.022)%8)-3;b.m.position.x=b.ox+sin(s*1.6+b.ph)*.22})}}
})
c.save();c.globalCompositeOperation='screen'
for(let i=0;i<7;i++){c.beginPath()
for(let x=0;x<=1920;x+=48){const y=180+i*125+sin(x*.006+time*1.8+i*1.3)*36+cos(x*.013-time*1.2+i)*18
if(x===0)c.moveTo(x,y);else c.lineTo(x,y)}
c.strokeStyle='rgba(122,248,236,.12)';c.lineWidth=14+sin(time+i)*5;c.stroke()}
c.restore();c.save();c.fillStyle='#04181c';c.fillRect(0,0,1920,74);c.fillRect(0,1006,1920,74);c.restore()
```

### O91 · 绿皮书

```json
{"parts":["brush","paper"],"events":["1962 亚麻布纹明信片白边与喷枪饱和南方公路暮色展开","湖绿色凯迪拉克敞篷轿车滑过公路，镀铬尾翼星芒闪烁","复古立体大字 GREETINGS 与航空邮戳活灵活现"]}
```

```js
bg(grad('#3d2a1c','#21160e'));local(480,270,-.016,()=>{
c.save();c.shadowColor='#080402aa';c.shadowBlur=28;c.shadowOffsetY=12;box(-432,-242,864,484,'#f5ebd2',6)
c.restore();c.save();c.beginPath();c.rect(-406,-216,812,432);c.clip()
const sky=c.createLinearGradient(0,-216,0,64)
sky.addColorStop(0,'#2c8899');sky.addColorStop(.45,'#7bc2b5');sky.addColorStop(.78,'#f5c478');sky.addColorStop(1,'#e8875a')
box(-406,-216,812,286,sky);shade(190,-18,165,'#fff0a888')
for(let i=0;i<5;i++){
c.beginPath();c.ellipse(-260+i*145,-106+sin(i*2)*24,92,20,0,0,pi*2);c.fillStyle='#fbe0b599';c.fill()}
path('M-420 58Q-240 -22 -40 36T360 12L420 44V100H-420Z','#3e7a64');path('M-420 82Q-150 28 110 68T420 48V120H-420Z','#2b5c49');box(-406,82,812,138,'#7c6848')
path('M-406 220Q-80 122 142 82H214Q64 134 -68 220Z','#36383b');c.save();c.setLineDash([18,14]);path('M-220 220Q-14 132 178 82','#f5cc5c',3.5);c.restore()
const cx=-230+ease(phase(0,5.2))*450,cy=156-ease(phase(0,5.2))*18;local(cx,cy,-.04,()=>{
c.beginPath();c.ellipse(0,18,128,15,0,0,pi*2);c.fillStyle='#1c181466';c.fill();path('M-126 -14L-118 -40L-58 -36L-32 -68H48L84 -36L128 -26V8H-126Z','#52b5a8')
path('M-126 -14H128V8H-126Z','#3d9187');path('M-48 -38L-26 -62H44L72 -38Z','#1d3a4a')
path('M-22 -60L-8 -38H18L6 -60Z','#8ee3eb66');line(-120,-14,122,-14,'#fff8e6',4);box(-132,-12,16,18,'#e6edf0',4);box(116,-14,18,20,'#e6edf0',4)
for(const wx of [-74,74]){
dot(wx,8,22,'#1a1c1e');dot(wx,8,15,'#f7f3e8');dot(wx,8,9,'#cfd8dc');dot(wx,8,3.5,'#52b5a8')}
const gl=.5+.5*sin(time*5.4)
const star=(sx,sy,sr)=>{local(sx,sy,time*.7,()=>{
path(`M0 ${-sr}L${sr*.22} ${-sr*.22}L${sr} 0L${sr*.22} ${sr*.22}L0 ${sr}L${-sr*.22} ${sr*.22}L${-sr} 0L${-sr*.22} ${-sr*.22}Z`,'#fffef2')
})}
star(-114,-36,10+gl*12);star(122,-12,8+(1-gl)*11)})
const titleP=phase(.15,1.4);c.save();c.globalAlpha=titleP;text('GREETINGS',4,-114,82,'#1d2428','Arial Black',900)
text('GREETINGS',0,-118,82,'#e64c35','Arial Black',900);text('GREETINGS',-1,-120,82,'#f7d972','Arial Black',900)
box(-198,-92,396,34,'#1c3d38dd',4);text('from the Deep South · 1962 Green Book',0,-70,15,'#f7ebd0','Georgia',600);c.restore();local(312,-148,.14,()=>{
ring(0,0,34,'#1e292688',1.6);ring(0,0,26,'#1e292666',1);text('NOV 1962',0,4,9,'#1e2926aa','Menlo',700)
for(let i=0;i<3;i++)path(`M36 ${-10+i*10}Q54 ${-15+i*10} 72 ${-10+i*10}`,'#1e292677',1.4)})
for(let x=-406;x<406;x+=5)line(x,-216,x,216,'#fff8e612',.8)
for(let y=-216;y<216;y+=5)line(-406,y,406,y,'#3b241212',.8)
c.restore()
});noise(1800,'#52381c14')
```

### O92 · 寄生虫

```json
{"parts":["brush","paper"],"events":["首尔山坡建筑剖面图展开：山顶朴社长玻璃豪宅与草坪","地下密室暗灯摩尔斯电码闪烁，石阶暴雨纵贯山坡","底层金家半地下室积水上涨，红色阶级落差剖面线贯穿全图"]}
```

```js
bg('#e6e2d6');grid(36,'#1c24200e');text('SEOUL HILLSIDE SECTION  //  VERTICAL CLASS TOPOGRAPHY',276,34,12,'#262421','Menlo',700)
text('ELEV. +18.0M  →  -12.0M',824,34,12,'#a83226','Menlo',700);line(28,46,932,46,'#262421',1.6)
path('M0 176H438L512 246L596 318L668 386H960V540H0Z','#463e38');path('M0 184H432L506 254L590 326L662 394H960V540H0Z','#332d29')
c.save();c.beginPath();c.moveTo(0,184);c.lineTo(432,184);c.lineTo(662,394);c.lineTo(960,394);c.lineTo(960,540);c.lineTo(0,540);c.closePath();c.clip()
for(let x=-300;x<1200;x+=14)line(x,180,x-180,540,'#5c524a44',1)
c.restore();local(42,64,0,()=>{
box(0,98,392,14,'#5c874e');box(16,12,262,14,'#c9c4b8');box(16,12,14,98,'#b5b0a4');box(264,12,14,98,'#b5b0a4')
box(30,26,234,84,grad('#f5dfad','#d9ae68',84));box(98,84,96,7,'#5c3e26');line(108,91,108,110,'#5c3e26',3);line(184,91,184,110,'#5c3e26',3)
for(let sx of [68,146,224])shade(sx,32,36,'#fff5d199')
for(let mx of [108,186])line(mx,26,mx,110,'#22201e',1.8)
frameBox(16,12,262,98,'#1c1917',2.2);text('+18.0M · PARK HOUSE',146,6,10.5,'#262421','Menlo',700)
});local(72,226,0,()=>{box(0,0,224,96,'#1a1918');frameBox(0,0,224,96,'#9e9688',3)
for(let s=0;s<6;s++)box(176+s*6,-42+s*11,14,8,'#6e685f')
const morse=(Math.floor(time*5)%7===0)||(Math.floor(time*5)%7===2)||(Math.floor(time*5)%7===4);line(82,0,82,28,'#8c8578',1.5)
if(morse)shade(82,34,62,'#ffcf6699')
dot(82,34,4.5,morse?'#fff6cc':'#4d4638');box(16,68,68,8,'#4f483f');dot(126,64,7,'#383430');box(118,72,16,22,'#383430')
text('-4.5M · SECRET BUNKER',112,114,10,'#d4c8b4','Menlo',700)})
for(let s=0;s<14;s++){
const sx=434+s*16,sy=182+s*15;box(sx,sy,18,7,'#9e978b');line(sx,sy,sx+18,sy,'#262421',1.4)}
for(let i=0;i<90;i++){
const rx=430+rand(i*5)*520,ry=(rand(i*9)*540+time*360)%540;line(rx,ry,rx-8,ry+18,'#6c8ea655',1.2)}
local(664,378,0,()=>{
box(0,0,254,116,'#282f2d');frameBox(0,0,254,116,'#1c1917',2.6);box(22,8,124,24,'#7a9196')
for(let b=0;b<5;b++)line(42+b*22,8,42+b*22,32,'#1c1917',2)
line(0,40,254,40,'#525c58',2.5);box(192,46,42,46,'#59635f');box(202,28,22,18,'#d4d0c4',2)
const wl=24+phase(.8,4.6)*44;c.save();c.beginPath();c.rect(2,114-wl,250,wl);c.clip();box(2,114-wl,250,wl,'#3d524c99')
for(let i=0;i<16;i++){const wx=10+i*16,wy=116-wl+sin(time*4+i)*2.5;line(wx,wy,wx+10,wy,'#8cb5aa88',1.6)}
c.restore();text('-12.0M · SEMI-BASEMENT',127,134,10.5,'#d4c8b4','Menlo',700)})
const pathPts=[[182,116],[434,182],[662,388],[788,454]]
const sp=phase(.3,4.4);c.save();c.strokeStyle='#b82e24';c.lineWidth=3.2;c.beginPath();c.moveTo(pathPts[0][0],pathPts[0][1])
for(let i=1;i<pathPts.length;i++){const seg=clamp(sp*(pathPts.length-1)-(i-1))
if(seg<=0)break
const x=pathPts[i-1][0]+(pathPts[i][0]-pathPts[i-1][0])*seg
const y=pathPts[i-1][1]+(pathPts[i][1]-pathPts[i-1][1])*seg;c.lineTo(x,y)
if(seg<1)dot(x,y,5,'#b82e24')}
c.stroke();c.restore();pathPts.forEach(([x,y])=>dot(x,y,4,'#b82e24'));noise(2000,'#1c191714')
```

### O93 · 无依之地

```json
{"parts":["brush","paper"],"events":["灰紫底色粉纸上渲染金黄、玫瑰与暮紫魔幻时刻天空","荒原低矮平顶山与电线杆沿漫长空旷地平线延展","白色旧房车缓行荒野并亮起暖色车灯，色粉笔触细腻透气"]}
```

```js
const sky=c.createLinearGradient(0,0,0,368)
sky.addColorStop(0,'#423759');sky.addColorStop(.38,'#785675');sky.addColorStop(.72,'#cf7c79');sky.addColorStop(1,'#f2ba72');bg(sky)
const sunY=282+u*28;shade(648,sunY,190,'#ffdf9677');dot(648,sunY,46,'#ffe6a8')
for(let i=0;i<42;i++){const cx=(rand(i*5)*1080-time*8+1080)%1080-60
const cy=42+rand(i*9)*240
const cw=70+rand(i*11)*180
const col=cy<130?'#8a688c36':cy<210?'#e6968844':'#fad0894c';box(cx,cy,cw,6+rand(i)*10,col,6)}
path('M-20 356L112 318L228 322L284 344L478 338L592 316L744 320L836 342L980 332V380H-20Z','#634a61')
path('M-20 368Q240 348 520 362T980 354V410H-20Z','#4c394f');box(0,378,960,162,grad('#463547','#2b212e',162))
for(let i=0;i<60;i++){box(rand(i*7)*960,384+rand(i*13)*148,40+rand(i)*110,4,i%2?'#5e465c36':'#8c626626',3)}
line(0,386,960,386,'#9e7a7266',2)
for(let i=0;i<11;i++){
const px=(i*104-time*22+1144)%1144-70;line(px,386,px,338,'#322433',2);line(px-8,348,px+8,348,'#322433',1.6)}
const vx=238+ease(u)*420,vy=388+sin(time*4)*.8;local(vx,vy,0,()=>{
c.beginPath();c.ellipse(-18,10,96,11,0,0,pi*2);c.fillStyle='#1d142177';c.fill();path('M82 -14L235 -28L235 12L82 -4Z','#ffe59e24')
path('M-84 0V-58Q-84 -68 -72 -68H48L78 -36L86 -28V0Z','#ebe4d8',0);box(-66,-76,84,8,'#7c6c6e',2)
box(-62,-54,48,22,'#f0b868');shade(-38,-43,34,'#ffd48255');path('M46 -62L72 -36H46Z','#4e455c')
line(-82,-22,82,-22,'#a87b6c',3);dot(84,-10,3.5,'#fff2b8');dot(-84,-14,3,'#d94a3d')
for(const wx of [-50,52]){dot(wx,2,15,'#1e1921');dot(wx,2,7,'#8c8288')}
});hatch('#e8c2b416',1.15,4);hatch('#2c1f3314',-.45,6);text('NOMADLAND  ·  SEE YOU DOWN THE ROAD',480,506,12.5,'#e8cfc488','Georgia',600);noise(3200,'#fff0e018')
```

### O94 · 健听女孩

```json
{"parts":["brush","paper"],"events":["橡木桌面上放置一颗抛光弧形抹香鲸牙骨雕","格洛斯特渔船、渔网与海浪以细密黑线及红蓝黄骨雕显影","船头鲁比纵声歌唱的音符与海鸥随潮汐微动"]}
```

```js
bg(grad('#5c3822','#382012'))
for(let i=0;i<16;i++){const y=i*35;line(0,y,960,y+3,'#24130a44',2.2)
for(let j=0;j<4;j++)line(rand(i*9+j)*700,y+12,rand(i*9+j)*700+210,y+14,'#7a4d3028',1.4)}
local(874,458,time*.06,()=>{ring(0,0,54,'#b88d42',5);ring(0,0,46,'#e8c77588',1.2)
burst(0,0,16,38,8,'#c99a48',1.4,0);line(-26,0,26,0,'#c99a48',1.6);line(0,-26,0,26,'#c99a48',1.6)
});local(480,278,0,()=>{
const toothD='M-362 96Q-112 206 162 118Q324 58 394 -158Q248 -68 58 -58Q-172 -44 -348 -88Q-386 6 -362 96Z'
c.save();c.shadowColor='#120804cc';c.shadowBlur=32;c.shadowOffsetY=16;path(toothD,'#e6d2a8');c.restore();c.save();c.clip(new Path2D(toothD))
const iv=c.createLinearGradient(0,-140,0,180)
iv.addColorStop(0,'#d4b986');iv.addColorStop(.26,'#f7ebd0');iv.addColorStop(.68,'#e6d0a3');iv.addColorStop(1,'#b59460');box(-410,-200,840,420,iv)
for(let k=0;k<7;k++)path(`M${-350+k*16} -96Q${-326+k*16} 10 ${-352+k*16} 104`,'#9c7d4e33',1.3)
const engP=phase(.15,3.2);c.save();c.globalAlpha=engP;local(192,-46,0,()=>{
ring(0,0,20,'#c98c2e',1.8);burst(0,0,18,24,18,'#c98c2e88',1.2,time*.1)})
for(let r=0;r<7;r++){const wy=54+r*15;c.beginPath()
for(let x=-360;x<=340;x+=8){const y=wy+sin(x*.04+time*1.6+r*.9)*6
if(x===-360)c.moveTo(x,y);else c.lineTo(x,y)}
c.strokeStyle=r%2?'#1d2428':'#2c517899';c.lineWidth=r%2?1.6:1.3;c.stroke()}
local(-24+sin(time*.8)*14,42+sin(time*2)*3,.035*sin(time*1.8),()=>{
path('M-136 -8H126L94 26H-104Z','#211f1d',2.4);path('M-132 -6H122L116 4H-124Z','#a63228')
for(let x=-102;x<92;x+=9)line(x,4,x-8,24,'#211f1d99',1)
box(-92,-56,64,48,'#2c517833');frameBox(-92,-56,64,48,'#211f1d',2.2);box(-82,-46,18,18,'#f5ebd2');frameBox(-82,-46,18,18,'#211f1d',1.5)
box(-56,-46,18,18,'#f5ebd2');frameBox(-56,-46,18,18,'#211f1d',1.5);line(4,-108,4,-8,'#211f1d',3);line(4,-96,76,-42,'#211f1d',2.2);line(4,-96,-64,-56,'#211f1d',1.4)
path('M18 -8Q54 -48 82 -8Q62 12 18 -8Z','#211f1d22')
for(let k=0;k<6;k++)line(24+k*10,-8,34+k*7,-32,'#211f1d88',1)
for(const fx of [24,44]){dot(fx,-34,5,'#211f1d');line(fx,-28,fx,-8,'#211f1d',3.5)}
dot(98,-36,5.5,'#a63228');line(98,-30,98,-8,'#211f1d',3.5);line(98,-24,114,-34,'#211f1d',2)
for(let n=0;n<4;n++){const f=(time*.8+n*.25)%1
const nx=116+f*68,ny=-42-f*44+sin(time*4+n)*6;c.save();c.globalAlpha=(1-f)*engP;dot(nx,ny,3,'#211f1d');line(nx+2.5,ny,nx+2.5,ny-12,'#211f1d',1.3);c.restore()}})
for(let g=0;g<4;g++){const gx=-168+g*118+sin(time+g)*12,gy=-58+g*10
path(`M${gx-12} ${gy}Q${gx-4} ${gy-8} ${gx} ${gy}Q${gx+4} ${gy-8} ${gx+12} ${gy}`,'#211f1d',1.6)}
path('M-220 128Q-70 156 80 122','#211f1d',1.4);text('GLOUCESTER  ·  MASS.',-76,128,11,'#211f1d','Georgia',700);c.restore();c.restore();path(toothD,'#7a5e3488',2)
});noise(2200,'#2b1a0c16')
```

### O95 · 瞬息全宇宙

```json
{"parts":["brush","paper"],"events":["大眼睛贴纸作为时空门在国税局、热狗钢琴与峡谷石头宇宙间跳切","画面跃迁至终极万物贝果黑洞：芝麻吸积盘与引力透镜扭曲","三个平行宇宙碎片环绕黑洞旋转，白色大眼睛静静凝视中心"]}
```

```js
const k=time<1.25?0:time<2.45?1:time<3.65?2:3
const segT=k===0?time:k===1?time-1.25:k===2?time-2.45:time-3.65
const zoomS=1+clamp(segT/1.2)*.14;local(480,270,0,()=>{c.scale(zoomS,zoomS)
if(k===0){bg('#142b22')
for(let i=-5;i<=5;i++){line(0,-42,i*160,-280,'#6ef2b833',1.6);line(0,42,i*160,280,'#3b8c6e33',1.4)}
for(let r=1;r<=6;r++){const y=-42-r*34;box(-r*72,y,r*144,10,'#b8ffd944',2)}
for(let i=0;i<22;i++){
const ang=i*.6+time*2.2,rad=110+rand(i*5)*260;local(rad*cos(ang),rad*sin(ang)*.6,ang,()=>{
box(-18,-24,36,48,'#e8f0e4cc',2);line(-12,-10,12,-10,'#2b4a3d',1.5);line(-12,0,10,0,'#2b4a3d',1.5);box(-10,8,20,8,'#c9362b88')})}
text('AUDIT · FORM 1040',0,-206,16,'#8ef5c8aa','Menlo',800)
}else if(k===1){
bg(grad('#4a1424','#1c0916'));shade(-220,-120,240,'#ff8c3844');shade(240,-100,240,'#ff3b7f44');box(-390,46,780,152,'#140c10',6)
for(let i=0;i<22;i++){const kx=-372+i*34
const pressed=Math.floor(time*9+i)%7===0;box(kx,54,30,134,pressed?'#ffe599':'#faf4e8',2)
if(i%7!==2&&i%7!==6&&i<21)box(kx+21,54,18,82,'#120f12',2)}
for(let f=0;f<5;f++){const fx=-210+f*105,fy=-38+sin(time*6+f)*24;local(fx,fy,.15*sin(time*4+f),()=>{
box(-13,-54,26,94,'#d96248',13);box(-5,-44,7,54,'#ff9e8266',4)})}
text('HOT DOG UNIVERSE',0,-204,16,'#ffd27acc','Georgia',700)
}else if(k===2){bg(grad('#d98448','#f2c886',340));path('M-520 74L-280 -42L-140 16L40 -68L260 12L420 -48L520 42V290H-520Z','#a84d2e')
path('M-520 126Q-180 76 160 112T520 88V290H-520Z','#7d3622');;[[-158,108,1.08],[172,118,.88]].forEach(([rx,ry,sc],i)=>{
local(rx,ry,0,()=>{
c.scale(sc,sc);path('M-64 32Q-72 -24 -18 -46Q48 -54 72 8Q76 36 44 40H-48Z','#8f7b6d');path('M-54 24Q-42 -22 14 -34Q48 -18 52 24Z','#a6928266')
for(const ex of [-16,12]){
dot(ex,-6,11,'#ffffff');ring(ex,-6,11,'#1c1917',1.4);dot(ex+3*cos(time+i),-4+3*sin(time+i),5,'#141416')}})
});text('“JUST BE A ROCK.”',0,-168,28,'#fff7e6','sans-serif',700)
}else{bg('#07060a')
for(let r=1;r<=6;r++){ring(0,0,126+r*36,r%2?'#ffffff18':'#d4a25922',1.6)}
const shardCols=['#4ee0a8','#ff4f86','#e88c48','#6ee8ff']
for(let i=0;i<24;i++){
const ang=i*pi/12+segT*.38,rad=165+rand(i*5)*190;local(rad*cos(ang),rad*sin(ang)*.72,ang+segT,()=>{
path('M-18 -8L14 -14L22 10L-10 16Z',shardCols[i%4]+'99');path('M-18 -8L14 -14L22 10L-10 16Z','#ffffff66',1)})}
shade(0,0,224,'#f5d28c44');ring(0,0,136,'#181512',48);ring(0,0,136,'#332b24',34)
for(let i=0;i<68;i++){
const ang=i*.37+segT*.55,rad=118+rand(i*7)*36;local(rad*cos(ang),rad*sin(ang),ang,()=>{
box(-4,-1.8,8,3.6,i%3===0?'#f2e2be':i%3===1?'#2a2420':'#c99c58',2)})}
dot(0,0,104,'#030305');text('EVERYTHING · EVERYWHERE · ALL AT ONCE',0,218,13,'#e7dfd188','sans-serif',700)}
const eyeR=k===3?44:62;c.save();c.shadowColor='#00000088';c.shadowBlur=22;dot(0,0,eyeR,'#f8f9fa');ring(0,0,eyeR,'#1c1917',3);c.restore()
const px=cos(time*2.8+k*1.6)*(eyeR*.34),py=sin(time*2.3+k*1.6)*(eyeR*.34);dot(px,py,eyeR*.46,'#111114');dot(px-eyeR*.16,py-eyeR*.16,eyeR*.12,'#ffffffcc')})
```

### O96 · 奥本海默

```json
{"parts":["solid"],"events":["黎明前新墨西哥荒原深蓝夜幕与三位一体铁塔剪影显现","炽白橙金核火球粒子壳层爆发翻涌，冲击波横扫荒漠","旋转量子轨道与干涉波环绕火球，IMAX 银盐颗粒浮现"]}
```

```js
const SP=(r,a,b)=>new T.SphereGeometry(r,a,b);scene.background=new T.Color(0x091224);scene.fog=new T.FogExp2(0x0c162b,.024)
key.intensity=.8;key.color.setHex(0xffb866);key.position.set(0,6,8);scene.add(new T.HemisphereLight(0x1f365c,0x140d0a,.7))
mesh(new T.PlaneGeometry(160,160),0x16141a,0,-2.6,0,{roughness:.94}).rotation.x=-pi/2
for(const sx of [-.24,.24])for(const sz of [-.24,.24]){mesh(new T.CylinderGeometry(.02,.03,2.5,5),0x1e222b,sx,-1.35,sz,{roughness:.7})}
const fireLight=new T.PointLight(0xff8c24,55,34);fireLight.position.set(0,.6,0);scene.add(fireLight)
const core=mesh(SP(.75,28,20),0xfff5cc,0,.4,0,{emissive:0xffdf85,emissiveIntensity:4.5,roughness:.2})
const shock=mesh(new T.RingGeometry(1.1,1.38,64),0xffb95e,0,-2.52,0,{emissive:0xff9c38,emissiveIntensity:2.2,transparent:true,opacity:.65,side:T.DoubleSide})
shock.rotation.x=-pi/2
const pCount=420
const pGeo=new T.IcosahedronGeometry(.11,0)
const pMat=new T.MeshStandardMaterial({color:0xff9830,emissive:0xe84c0c,emissiveIntensity:2.8,roughness:.4})
const pInst=new T.InstancedMesh(pGeo,pMat,pCount);group.add(pInst)
const pData=[]
for(let i=0;i<pCount;i++){const th=rand(i*5)*pi*2,ph=Math.acos(2*rand(i*9)-1)
const r0=.35+rand(i*13)*2.25
const sc=.45+rand(i*17)*1.45
const col=new T.Color(i%5===0?0xfff0a6:i%2===0?0xff8c24:0xc9320a);pInst.setColorAt(i,col);pData.push({th,ph,r0,sc,sp:.4+rand(i*23)*.9,stem:i<70})}
pInst.instanceColor.needsUpdate=true
const orbits=[]
for(let i=0;i<4;i++){const og=new T.Group();og.position.y=.55;group.add(og)
const ringM=new T.Mesh(new T.TorusGeometry(2.9+i*.52,.018,8,72),new T.MeshStandardMaterial({color:0xffd47a,emissive:i%2?0xffa438:0x5ce0ff,emissiveIntensity:2.2,transparent:true,opacity:.68}))
og.add(ringM)
const eDot=new T.Mesh(SP(.09,10,8),new T.MeshStandardMaterial({color:0xffffff,emissive:0xffe49e,emissiveIntensity:4}))
eDot.position.x=2.9+i*.52;og.add(eDot);og.rotation.set(.5+i*.55,i*.8,.3*i);orbits.push(og)}
const dummy=new T.Object3D();camera.position.set(0,.8,10.5);camera.lookAt(0,.55,0)
return {scene,camera,update(t){const s=t*params.speed
const exp=ease(s/2.1)
const rise=ease((s-.6)/4.8)*1.35
const ang=-.35+s*.18
const dist=11.4-ease(s/4.5)*2.2;camera.position.set(sin(ang)*dist,.95+rise*.25,cos(ang)*dist)
camera.lookAt(0,.45+rise*.65,0);core.scale.setScalar(.35+exp*1.25+sin(s*11)*.04);core.position.y=.15+rise*.85
fireLight.intensity=24+exp*68+sin(s*15)*8;fireLight.position.y=core.position.y
const sw=1+ease((s-.3)/4.2)*8.5;shock.scale.set(sw,sw,1);shock.material.opacity=clamp(.78-ease((s-1.2)/4.4)*.62)
for(let i=0;i<pCount;i++){const p=pData[i]
const swirl=s*p.sp*.65
const r=p.r0*(.22+exp*.96)
let x,y,z
if(p.stem){const h=(rand(i*31)*2.4-2.2)+rise*.9
const sr=.35+Math.abs(h)*.18;x=cos(p.th+swirl)*sr;z=sin(p.th+swirl)*sr;y=h
}else{
x=r*sin(p.ph)*cos(p.th+swirl);y=r*cos(p.ph)*.84+.35+rise+sin(s*3+i)*.08;z=r*sin(p.ph)*sin(p.th+swirl)}
dummy.position.set(x,y,z);dummy.scale.setScalar(p.sc*(.4+exp*.72));dummy.rotation.set(s+i,s*.7,0);dummy.updateMatrix();pInst.setMatrixAt(i,dummy.matrix)}
pInst.instanceMatrix.needsUpdate=true;orbits.forEach((og,i)=>{
og.position.y=core.position.y;og.rotation.z+=.018*(i%2?1:-1);og.rotation.y+=.012})}}
})
c.save()
const bl=c.createRadialGradient(960,500,30,960,500,720)
bl.addColorStop(0,'rgba(255,230,158,.24)');bl.addColorStop(.4,'rgba(255,120,32,.12)');bl.addColorStop(1,'rgba(8,14,28,.34)');c.fillStyle=bl;c.fillRect(0,0,1920,1080)
for(let i=0;i<900;i++){c.fillStyle=i%2?'rgba(255,238,200,.09)':'rgba(10,16,28,.12)'
c.fillRect(rand(i*5+frame)*1920,rand(i*11+frame)*1080,2.5,2.5)}
c.fillStyle='#06080d';c.fillRect(0,0,1920,66);c.fillRect(0,1014,1920,66);c.restore()
```

### O97 · 阿诺拉

```json
{"parts":["brush","paper"],"events":["布莱顿海滩雪夜高架轨与湿润木栈道深紫夜幕展开","粉、青、橙玻璃霓虹招牌与维加斯婚礼霓虹心形交替闪烁","彩色霓虹倒影在湿栈道摇曳，霓虹照亮的飘雪与虚焦光斑浮现"]}
```

```js
bg(grad('#0c0b1f','#2b1236',330));box(0,224,960,16,'#0e0c1a')
for(let x=44;x<960;x+=138)box(x,240,14,96,'#0e0c1a')
for(let i=0;i<7;i++){box(i*146-12,134+rand(i)*52,138,202,'#100d21')}
box(0,334,960,206,grad('#120c24','#070511',206))
for(let y=342;y<540;y+=14)line(0,y,960,y,'#24193866',1.3)
const neonTube=(drawFn,col,glowR=22,w=4.5,flk=1)=>{c.save();c.globalAlpha=flk
c.shadowColor=col;c.shadowBlur=glowR;c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';drawFn()
c.shadowBlur=6;c.strokeStyle='#fff7fc';c.lineWidth=w*.34;drawFn();c.restore()}
const f1=.88+.12*sin(time*11);shade(172,216,128,'#ff339944')
neonTube(()=>{c.strokeRect(86,138,172,148)},'#ff3399',26,4,f1);c.save();c.shadowColor='#ff3399';c.shadowBlur=22
text('BRIGHTON',172,196,24,'#ff66b8','sans-serif',800)
text('БРАЙТОН',172,232,19,'#ffd4eb','sans-serif',700);text('24 HOURS',172,262,13,'#36f4ff','Menlo',700);c.restore()
const f2=.9+.1*sin(time*7.5+1);shade(480,192,165,'#36f4ff38');shade(480,224,130,'#ff2e8844');local(480,198,0,()=>{neonTube(()=>{
c.beginPath();c.moveTo(0,56);c.bezierCurveTo(-84,8,-88,-68,-38,-74);c.bezierCurveTo(-10,-78,0,-48,0,-40)
c.bezierCurveTo(0,-48,10,-78,38,-74);c.bezierCurveTo(88,-68,84,8,0,56);c.stroke()
},'#ff2e88',28,5,f2);neonTube(()=>{
c.beginPath();c.moveTo(-98,28);c.lineTo(104,-58);c.moveTo(84,-64);c.lineTo(106,-58);c.lineTo(94,-38);c.stroke()
},'#36f4ff',24,4,1);c.save();c.shadowColor='#36f4ff';c.shadowBlur=18;text('CHAPEL',0,-2,28,'#e8feff','Georgia',700);c.restore()})
const f3=.86+.14*cos(time*13+2);shade(788,208,136,'#ff882644');local(788,210,0,()=>{neonTube(()=>{
c.beginPath();c.moveTo(-4,88);c.quadraticCurveTo(10,18,-2,-44);c.stroke()
for(const [dx,dy] of [[-52,-54],[-36,-78],[14,-82],[48,-58],[56,-28]]){
c.beginPath();c.moveTo(-2,-44);c.quadraticCurveTo(dx*.5,dy-14,dx,dy);c.stroke()}
},'#ff8c2e',26,4.2,f3);neonTube(()=>{c.strokeRect(-72,-94,144,188)},'#36f4ff',18,3,1)
c.save();c.shadowColor='#ff8c2e';c.shadowBlur=16;text('VEGAS',0,64,22,'#ffe4b5','Arial Black',900);c.restore()})
const reflSpecs=[[172,'#ff3399'],[480,'#36f4ff'],[480,'#ff2e88'],[788,'#ff8c2e']];reflSpecs.forEach(([rx,rc],idx)=>{
for(let j=0;j<28;j++){const y=342+j*7.2,w=(42+rand(j*7+idx)*76)*(1+j*.025)
const ox=sin(time*3.2+j*.7+idx)*16;box(rx-w/2+ox,y,w,2.6,rc+(j<12?'58':'2c'))}})
for(let i=0;i<150;i++){const sx=(rand(i*5)*960+sin(time*1.5+i)*26)%960
const sy=(rand(i*9)*540+time*62)%540
const sc=sx<330?'#ffb8de':sx<640?'#bdfaff':'#ffd8ad';dot(sx,sy,1.2+rand(i)*2.1,sc+'cc')}
;[[82,468,38,'#ff3399'],[334,488,30,'#36f4ff'],[656,472,34,'#ff8c2e'],[876,456,44,'#ff2e88']].forEach(([bx,by,br,bc],i)=>{
shade(bx+sin(time*.8+i)*10,by,br,bc+'36');ring(bx+sin(time*.8+i)*10,by,br*.82,bc+'44',1.5)
});noise(2000,'#ffffff12')
```

### O98 · 一战再战

```json
{"parts":["solid"],"events":["超长焦压缩镜头锁定起伏如过山车的加州荒漠公路","三辆追逐轿车翻越一道道沥青波峰、扬起尘土并亮起刹车灯","灼目漂白日光、热浪畸变与细颗粒强化极致压迫追车感"]}
```

```js
const BX=(w,h,d)=>new T.BoxGeometry(w,h,d);const CY=(a,b,h,s)=>new T.CylinderGeometry(a,b,h,s)
scene.background=new T.Color(0xe6c896);scene.fog=new T.Fog(0xead0a0,18,78);camera.fov=22/params.zoom;camera.updateProjectionMatrix()
key.intensity=3.6;key.color.setHex(0xfff1c9);key.position.set(6,14,-12);scene.add(new T.HemisphereLight(0xfff0cc,0xa87e4c,1.3))
const hillY=z=>sin(z*.16)*2.15+cos(z*.075)*.85
const segN=125
for(let i=0;i<segN;i++){
const z=6-i*1.1,y=hillY(z);mesh(BX(36,.4,1.25),0xc99c63,0,y-.42,z,{roughness:.96});mesh(BX(7.2,.24,1.18),0x3d3a38,0,y,z,{roughness:.88})
if(i%2===0)mesh(BX(.14,.05,.72),0xf5d473,0,y+.14,z,{roughness:.7})
if(i%8===0){mesh(CY(.07,.09,3.8,6),0x523c28,4.6,y+1.8,z,{roughness:.95})
mesh(BX(1.4,.08,.08),0x523c28,4.6,y+3.3,z,{roughness:.95})}
if(i%5===0){const side=i%2?1:-1
mesh(new T.DodecahedronGeometry(.55+rand(i)*.4,0),0x7c7048,side*(5.2+rand(i*7)*5.5),y+.15,z,{roughness:.95})}}
const makeCar=(bodyCol,laneX)=>{const g=new T.Group();group.add(g)
const mAdd=(geo,col,x,y,z,props={})=>{
const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,roughness:.36,metalness:.35,...props}));m.position.set(x,y,z);g.add(m);return m}
mAdd(BX(1.48,.48,3.05),bodyCol,0,.38,0);mAdd(BX(1.52,.14,.16),0xdcdcdc,0,.22,1.54,{metalness:.85,roughness:.2})
mAdd(BX(1.26,.42,1.52),0x1c242b,0,.78,-.1,{roughness:.18,metalness:.6})
for(const sx of [-.48,.48]){
mAdd(BX(.34,.14,.08),0xff2a1a,sx,.44,1.54,{emissive:0xff2210,emissiveIntensity:3.4})
for(const sz of [-.92,.92]){
const wh=mAdd(CY(.28,.28,.22,12),0x1a191b,sx*1.52,.22,sz,{roughness:.85});wh.rotation.z=pi/2}}
const dust=[]
for(let d=0;d<4;d++){
const dm=mAdd(new T.SphereGeometry(.26+d*.14,8,6),0xdfc292,(d%2?-.4:.4),.22+d*.08,1.8+d*.55,{transparent:true,opacity:.38-d*.07,roughness:1});dust.push(dm)}
g.position.x=laneX
return {g,laneX,dust}}
const cars=[makeCar(0x9e2c1e,-1.35),makeCar(0xc4953f,1.25),makeCar(0x20242c,-.15)];camera.position.set(0,3.2,14);camera.lookAt(0,1.2,-26)
return {scene,camera,update(t){const s=t*params.speed
const travel=s*7.6
const camZ=13.5-travel
const camY=hillY(camZ)+2.55;camera.position.set(.55*sin(s*1.2),camY,camZ)
camera.lookAt(0,Math.max(hillY(camZ-22)+1.5,camY-.35),camZ-30);cars.forEach((carObj,i)=>{const cz=camZ-13.5-i*6.8+sin(s*1.8+i*2.1)*1.8
const cy=hillY(cz)+.14
const dy=hillY(cz-.8)-hillY(cz+.8);carObj.g.position.set(carObj.laneX+sin(s*1.4+i)*.28,cy,cz)
carObj.g.rotation.x=Math.atan2(dy,1.6);carObj.dust.forEach((dm,d)=>{dm.scale.setScalar(.8+.35*sin(s*12+d*2+i))})})}}
})
c.save()
const glare=c.createRadialGradient(960,260,40,960,340,920)
glare.addColorStop(0,'rgba(255,248,220,.32)');glare.addColorStop(.5,'rgba(242,202,130,.14)');glare.addColorStop(1,'rgba(68,46,24,.18)')
c.fillStyle=glare;c.fillRect(0,0,1920,1080)
for(let i=0;i<9;i++){
const hy=360+i*54+sin(time*7+i*1.9)*8;c.fillStyle='rgba(255,246,220,.05)';c.fillRect(0,hy,1920,6)}
for(let i=0;i<680;i++){
c.fillStyle='rgba(80,56,30,.08)';c.fillRect(rand(i*5+frame)*1920,86+rand(i*9+frame)*908,2,2)}
c.fillStyle='#120e0b';c.fillRect(0,0,1920,86);c.fillRect(0,994,1920,86);c.restore()
```
