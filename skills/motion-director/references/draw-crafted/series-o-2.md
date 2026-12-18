# Cutroom 精制画廊动效 · O 经典电影画风中篇（O34–O66）

### O34 · 西区故事

```json
{"parts":["solid"],"events":["特艺七彩红橙晚霞与上西区红砖街谷俯拍展开","之字形铁艺消防梯与屋顶木水塔纵深掠过","街心舞者阵列打响指并定格海报凌空一跃"]}
```

```js
const {BoxGeometry:BG,CylinderGeometry:CG,SphereGeometry:SG,ConeGeometry:KG,MeshStandardMaterial:SM}=T
scene.background=new T.Color(0xe96b38);scene.fog=new T.Fog(0xd9562e,12,48)
key.color.setHex(0xffb56b);key.intensity=3.4;key.position.set(-7,11,6)
const skyRim=new T.DirectionalLight(0xff5236,1.9);skyRim.position.set(8,4,-14);scene.add(skyRim)
const coolFill=new T.DirectionalLight(0x5264a8,1);coolFill.position.set(0,3,10);scene.add(coolFill)
const bldg=(x,y,z,w,h,d,col,r=.76)=>mesh(new BG(w,h,d),col,x,y,z,{roughness:r})
bldg(0,-2.1,-16,12,.22,54,0x362a28,.88);bldg(-4.8,-1.96,-16,2.2,.18,54,0x735b52,.85);bldg(4.8,-1.96,-16,2.2,.18,54,0x735b52,.85)
bldg(0,-1.97,-11,.12,.02,26,0xe8d9b8,.6)
for(let k=0;k<4;k++)bldg(0,-1.97,-4-k*6.5,5.6,.02,.1,0xe8d9b8,.6)
const bricks=[0x9c3824,0x853022,0xb1452b,0x772c21]
for(let i=0;i<16;i++){
 const side=i%2?1:-1,z=-Math.floor(i/2)*5.4+1,h=7.4+rand(i*7)*5.2,x=side*7.6
 bldg(x,-2+h/2,z,4.8,h,5,bricks[i%4],.82);bldg(x,-2+h+.18,z,5.1,.34,5.2,0x4d251d,.7)
 for(let fl=0;fl<4;fl++)for(let w=0;w<2;w++){
  const lit=rand(i*19+fl*5+w)>.42
  bldg(x-side*2.42,-.4+fl*1.65,z+(w?1.15:-1.15),.08,.92,.66,lit?0xffcf77:0x2b1d20,lit?.25:.6)
 }
 for(let fl=0;fl<3;fl++){
  const fx=x-side*2.95,fy=-.7+fl*1.75
  bldg(fx,fy,z,1.1,.08,3.4,0x271e1e,.45);bldg(fx-side*.52,fy+.42,z,.07,.75,3.4,0x271e1e,.45)
  bldg(fx-side*.12,fy+.86,z,.12,.09,3.2,0x1f1718,.4).rotation.x=fl%2?.42:-.42
 }
 if(i%3===0){
  const tx=x-side*.6,ty=-2+h+1.65
  for(const ox of [-.45,.45])for(const oz of [-.45,.45])mesh(new CG(.06,.06,1.4,6),0x36241f,tx+ox,ty-.85,z+oz)
  mesh(new CG(.82,.88,1.55,14),0x6b4735,tx,ty+.45,z,{roughness:.88});mesh(new KG(.95,.65,14),0x3e2a24,tx,ty+1.52,z,{roughness:.8})
 }
}
const mkDancer=(col,pants,x,z)=>{
 const g=new T.Group();g.position.set(x,-1.96,z);group.add(g)
 const p=(geo,c0,px,py,pz)=>{const m=new T.Mesh(geo,new SM({color:c0,roughness:.5}));m.position.set(px,py,pz);g.add(m);return m}
 p(new BG(.44,.76,.24),col,0,1.18,0);p(new SG(.18,12,10),0xf1bc94,0,1.76,0)
 return {g,lA:p(new BG(.13,.66,.13),col,-.34,1.38,0),rA:p(new BG(.13,.66,.13),col,.34,1.38,0),lL:p(new BG(.16,.78,.16),pants,-.14,.42,0),rL:p(new BG(.16,.78,.16),pants,.14,.42,0)}
}
const hero=mkDancer(0xdc3626,0x1f2533,0,-10.5)
const crew=[mkDancer(0xd49635,0x252a38,-2.1,-13.2),mkDancer(0x4b749f,0x1d2330,2.2,-12.8),mkDancer(0xc2492d,0x242129,-1.7,-16.8),mkDancer(0x8c5c3e,0x1d222e,1.9,-16.4)]
mesh(new T.CircleGeometry(7.2,32),0xffcf6b,0,5.2,-42,{emissive:0xff8f3d,emissiveIntensity:1.1,roughness:1})
return {scene,camera,update(t){
 const s=t*params.speed,e=ease(clamp(s/6))
 camera.position.set(sin(s*.75)*.85,12.5-10.9*e,6.5-11.2*e);camera.lookAt(0,1.1+1.3*(1-e),-13.5-8*e)
 const leap=ease(clamp((s-2.4)/2))*Math.sin(clamp((s-2)/3.6)*pi*.86)
 hero.g.position.y=-1.96+leap*1.45;hero.g.rotation.y=-.25+e*.45
 hero.lA.rotation.z=1.15+leap*.95;hero.rA.rotation.z=-1.05-leap*.95;hero.lL.rotation.z=.45+leap*.65;hero.rL.rotation.z=-.5-leap*.68
 crew.forEach((d,i)=>{const sn=sin(s*6.2+i*1.1);d.g.position.y=-1.96+Math.max(0,sn)*.18;d.rA.rotation.z=-.85-sn*.48;d.lA.rotation.z=.55+sn*.25;d.lL.rotation.x=sn*.35;d.rL.rotation.x=-sn*.35})
}}
})
c.save();c.fillStyle='#140d0b';c.fillRect(0,0,1920,84);c.fillRect(0,996,1920,84)
const vig=c.createRadialGradient(960,540,420,960,540,1040);vig.addColorStop(0,'rgba(255,180,90,0)');vig.addColorStop(1,'rgba(44,12,8,.42)')
c.fillStyle=vig;c.fillRect(0,84,1920,912);c.fillStyle='#f6e6c8';c.font='700 22px "Georgia"';c.textAlign='left';c.fillText('WEST SIDE STORY · TECHNICOLOR 70',86,1046)
c.textAlign='right';c.fillStyle='#e8a552';c.fillText('UPPER WEST SIDE · 1961',1834,1046);c.restore()
```

### O35 · 阿拉伯的劳伦斯

```json
{"parts":["brush","paper"],"events":["钴蓝穹顶与琥珀沙丘在厚重水粉笔触中展开","炽烈海市蜃楼红日升起并拉出长脊阴影","白袍骑士策驼跃上沙岭，沙漠热浪横扫全幅"]}
```

```js
bg(grad('#0d2c5e','#1e589c',295))
for(let i=0;i<240;i++)local(rand(i*3)*980-10,rand(i*7+11)*270,-.08+rand(i*5)*.16,()=>box(0,0,26+rand(i*13)*68,3.5+rand(i+2)*4,i%3?'#2a6db538':'#0a224d34'))
const sunX=615-u*18,sunY=136+sin(u*pi)*8
shade(sunX,sunY,220,'#f6b84b77');shade(sunX,sunY,108,'#ffe69e99');dot(sunX,sunY,46,'#fff4cf');dot(sunX,sunY,36,'#ffd26e')
const hz=c.createLinearGradient(0,220,0,310);hz.addColorStop(0,'#e89c4100');hz.addColorStop(1,'#f2b355cc');box(0,220,960,92,hz)
path('M0 296L98 268L178 274L246 254L340 278L460 282L590 258L715 276L840 248L960 274V320H0Z','#b56b38')
path('M-10 318Q180 264 385 304Q620 256 970 302V540H-10Z','#e29a3b');path('M385 304Q510 318 660 356L970 330V540H385Z','#b35a24')
path('M-10 368Q240 294 520 352Q745 398 970 342V540H-10Z','#f0b44c');path('M-10 368Q165 344 318 398Q500 454 645 540H-10Z','#a1451d')
path('M-10 448Q280 374 620 426Q810 455 970 406V540H-10Z','#d97b2c');path('M420 416Q620 426 970 406V540H310Z','#6f2c14')
for(let i=0;i<520;i++){
 const gx=rand(i*5)*960,gy=286+rand(i*9+4)*250
 local(gx,gy,.12*sin(gx*.012)-.08,()=>box(0,0,22+rand(i*17)*52,2.2+rand(i)*2.4,i%4===0?'#ffe29c3a':i%3===0?'#7c2c1230':'#f0a43b34'))
}
const rx=245+ease(u)*255,ry=364-sin(ease(u)*pi*.72)*18
c.save();c.globalAlpha=.42;path(`M${rx-12} ${ry+46}L${rx-175} ${ry+88}L${rx-130} ${ry+104}L${rx+38} ${ry+52}Z`,'#471d0e');c.restore()
local(rx,ry,0,()=>{
 const st=sin(time*4.8)
 line(-22,12,-28+st*14,50,'#2b1a14',6);line(-8,14,-10-st*12,50,'#3b2319',6);line(16,12,24-st*14,50,'#2b1a14',6);line(28,14,34+st*12,50,'#3b2319',6)
 path('M-34 8Q-18-26 6-22Q26-18 34 8Q16 20-26 18Z','#5b351e');path('M28-6Q48-14 54-36Q60-42 70-38L66-28Q56-24 48-4L32 8Z','#4a2917')
 path('M-16-14Q-6-56 12-52L20-10Q2 0-16-14Z','#f7eed8');path(`M-10 -48Q${-38-sin(time*5)*10} -42 ${-54-sin(time*5)*14} -26Q-28 -26 -6 -32Z`,'#fff7e6')
 dot(3,-62,9,'#f4e5c7');line(-6,-65,12,-65,'#261914',3);line(12,-46,38,-88,'#fff4cf',2.4)
})
for(let k=0;k<3;k++)local(rx-105-k*44,378+k*9,0,()=>{c.scale(.34,.34);path('M-26 10Q0-26 28 8L46-32L56-28L32 14H-24Z','#562b16');path('M-10-14L2-52L14-14Z','#f2e1bc')})
for(let i=0;i<70;i++)box((rand(i*11)*1100+time*95)%1100-70,320+rand(i*19)*170,45+rand(i)*65,1.4,'#ffe4a630')
box(0,0,960,42,'#14100e');box(0,498,960,42,'#14100e')
text('LAWRENCE OF ARABIA',480,526,15,'#e7c88a','Georgia',700);text('SUPER PANAVISION 70 · 1962',480,27,10,'#c99342','Georgia',600)
```

### O36 · 汤姆·琼斯

```json
{"parts":["brush","paper"],"events":["乔治王时代泛黄棉纸与椭圆铜版框展开","霍加斯式粗细刻线与交叉排线雕出英伦盛宴绅士","罗兰森式水彩淡彩稍稍出线刷染，讽刺对白气泡浮现"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#e6d5b3')
for(let y=0;y<540;y+=5)line(0,y,960,y,'#c4ad8228',1)
for(let i=0;i<42;i++)dot(rand(i*7)*960,rand(i*13+9)*540,2+rand(i)*9,'#a8875418')
frameBox(44,32,872,476,'#7d634288',1.6);frameBox(54,42,852,456,'#3a281d',2.2)
c.save();c.globalAlpha=phase(.8,3.2)
ink(256,286,95,'#b83a2d1a');ink(472,272,115,'#d49b3a18');ink(665,288,88,'#4e7a5e18')
path('M338 292Q468 242 586 306L612 442H324Z','#b93a2c44');path('M424 294H516L524 438H418Z','#d8a93e52')
path('M138 352H828V446H138Z','#7d604238');dot(436,222,18,'#cf4d3f3a');dot(498,224,18,'#cf4d3f3a');c.restore()
c.save();c.beginPath();c.ellipse(478,274,344,196,0,0,pi*2);c.clip()
box(120,70,720,310,'#dcc79f')
for(let x=130;x<830;x+=12)line(x,76,x,362,'#4a352528',.9)
for(let k=0;k<7;k++)frameBox(152+k*98,104,76,172,'#4b342388',1.4)
local(478,108,.03*sin(time*2),()=>{
 line(0,-42,0,34,'#2d1e15',3);path('M-56 26Q0 50 56 26','#2d1e15',2.4)
 for(const cx of [-52,0,52]){box(cx-4,10,8,18,'#f4e8ca');dot(cx,4,6,'#e89832')}
})
box(148,358,660,110,'#cbb287');line(148,358,808,358,'#261912',3.2)
ps('M218 356Q276 318 334 356Z','#8c522c','#261912',2.2);ps('M618 356L628 292H648L658 356Z','#425e49','#261912',2)
local(468,266+sin(time*2.2)*3,.025*sin(time*1.6),()=>{
 path('M-118 168L-94 34Q0 4 98 36L122 168Z','#231710',3);path('M-44 26L0 74L44 26','#231710',2.2)
 ps('M-18 28Q0 56 18 28Q8 68 0 84Q-8 68-18 28Z','#f6ecd4','#231710',1.6)
 for(let b=0;b<4;b++)dot(32,58+b*24,4,'#231710')
 ps('M-46-62Q-52 8 0 22Q52 8 46-62Q0-92-46-62Z','#eed2ad','#231710',2.4)
 for(const s of [-1,1])for(let r=0;r<3;r++){dot(s*54,-48+r*22,17,'#efe6d2');ring(s*54,-48+r*22,17,'#231710',2)}
 path('M-52-66Q0-116 52-66Q24-86 0-80Q-24-86-52-66Z','#efe6d2');path('M-52-66Q0-116 52-66','#231710',2.4)
 for(const s of [-1,1]){path(`M${s*12} -44Q${s*24} -54 ${s*34} -44`,'#231710',2.2);dot(s*22,-32,3.5,'#231710')}
 path('M-16-2Q0 12 18-4','#231710',2.2)
 for(let h=0;h<18;h++)line(14+h*1.6,-50+h*2.5,38+h*1.1,-44+h*2.5,'#2b1b1288',1)
 local(88,52,-.26+.2*sin(time*2.6),()=>{
  ps('M-12 20L32-54L54-44L14 34Z','#b93a2c44','#231710',2.4);ps('M36-62L52-104H76L62-62Z','#9e242277','#231710',2)
  line(54,-62,54,-38,'#231710',2.4);line(42,-38,66,-38,'#231710',2.4)
 })
})
hatch('#38261a24',.48,7);hatch('#38261a1e',-.56,8);c.restore()
c.save();c.strokeStyle='#231710';c.lineWidth=3.2;c.beginPath();c.ellipse(478,274,344,196,0,0,pi*2);c.stroke()
c.lineWidth=1.2;c.beginPath();c.ellipse(478,274,352,204,0,0,pi*2);c.stroke();c.restore()
const pop=phase(1.4,3.1)
local(726,118,-.06+(1-pop)*.12,()=>{
 c.globalAlpha=pop;ps('M-126-38H126Q136-38 136-28V16Q136 26 126 26H-46L-82 54L-72 26H-126Q-136 26-136 16V-28Q-136-38-126-38Z','#f9f1de','#231710',2.2)
 text('“A TOAST TO FORTUNE!”',0,-2,14,'#231710','Georgia',700);c.globalAlpha=1
})
text('TOM JONES · PLATE XXXVI · 1749 / 1963',480,492,13,'#38261a','Georgia',700)
```

### O37 · 窈窕淑女

```json
{"parts":["brush","paper"],"events":["象牙画纸上玫瑰粉与品红水彩晕染甩点绽开","快速飞白墨线勾勒阿斯科特黑白宽檐礼帽盛装","优雅长裙与阳伞在墨迹节奏中轻旋定格"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#fdf7ee')
const bloom=phase(0,2.8)
c.save();c.globalAlpha=.85*bloom
shade(482,258,238,'#f48db452');shade(610,308,165,'#c924683a');shade(336,214,158,'#f7b1c848')
ink(458,250,152,'#e85a9314');ink(592,294,108,'#b51b5816');c.restore()
c.save();c.globalAlpha=.26*phase(.4,2.4)
for(let k=0;k<4;k++){
 const sx=148+k*214,sy=358+(k%2?14:-8)
 path(`M${sx} ${sy}L${sx-14} ${sy-128}L${sx+16} ${sy-128}L${sx+10} ${sy}Z`,'#2b2226')
 box(sx-14,sy-160,28,28,'#2b2226');line(sx-24,sy-134,sx+26,sy-134,'#2b2226',3)
}
c.restore()
const swp=phase(.2,3.4)
const strokes=[[96,178,340,104,648,144,856,118,5.2],[118,224,380,174,610,206,840,176,3.1],[164,394,396,350,624,392,832,334,4.2],[242,462,482,428,690,456,826,412,2.4]]
strokes.forEach((st,i)=>{
 const f=clamp(swp*1.45-i*.16);if(f<=0)return
 const x3=st[0]+(st[6]-st[0])*f,y3=st[1]+(st[7]-st[1])*f
 c.save();c.strokeStyle=i%2?'#c92468':'#181519';c.lineWidth=st[8];c.lineCap='round'
 c.beginPath();c.moveTo(st[0],st[1]);c.bezierCurveTo(st[2],st[3],st[4],st[5],x3,y3);c.stroke()
 c.globalAlpha=.35;c.lineWidth=st[8]*.35;c.beginPath();c.moveTo(st[0],st[1]+6);c.bezierCurveTo(st[2],st[3]+6,st[4],st[5]+6,x3,y3+6);c.stroke();c.restore()
})
for(let i=0;i<165;i++){
 const ang=rand(i*5)*pi*2,rad=(65+rand(i*9)*345)*bloom
 dot(480+cos(ang)*rad*1.12,256+sin(ang)*rad*.62,.8+rand(i*13)*3.4,i%3===0?'#c92468cc':i%2?'#181519bb':'#f074a4bb')
}
local(478,274,sin(time*1.8)*.045,()=>{
 local(76,-84,.36+.05*sin(time*2.3),()=>{
  path('M-84 0Q0-58 84 0Q42-12 0 0Q-42-12-84 0Z','#19161b');path('M-70-4Q0-46 70-4','#fff7ee',2.4);line(0,-48,0,126,'#19161b',2.6)
 })
 ps('M-26-72L26-72L18-18L68 188Q0 210-78 188L-18-18Z','#fffbf5','#181519',3.2)
 path('M-24-68H24L18-18H-18Z','#181519');path('M-18-18L22-18L44 74L-28 52Z','#181519');path('M-34 94L52 118L64 178L-56 156Z','#181519')
 path(`M16 -22Q${74+sin(time*3.2)*14} -14 ${98+sin(time*3.2)*18} 48Q58 24 14 -6Z`,'#c92468');path('M-34-18Q-64-2-44 16Q-18 8-14-12Z','#181519')
 box(-7,-110,14,40,'#f6d6c4',6);dot(0,-124,18,'#f8dfd0');path('M-10-122Q4-116 14-124','#c92468',2.4)
 local(0,-142,-.14+.03*sin(time*2),()=>{
  const el=(rx,ry,y0,col)=>{c.beginPath();c.ellipse(0,y0,rx,ry,0,0,pi*2);c.fillStyle=col;c.fill()}
  el(126,28,0,'#181519');el(102,18,2,'#fffbf5');el(76,12,0,'#181519')
  path('M-42-8Q-10-46 38-14Z','#181519');path('M-18-24Q-78-62-92-22Q-46-12-16-14Z','#d83376')
  path('M18-22Q72-58 84-16Q44-10 16-14Z','#fffbf5');path('M18-22Q72-58 84-16','#181519',2.4)
 })
 path('M-24-64L-66 4L-32 22','#181519',4.5);path('M24-64L64-18L44 18','#181519',4.5)
})
text('MY FAIR LADY',164,492,22,'#181519','Georgia',700);text('ASCOT · 1964',812,492,14,'#b51b58','Georgia',600)
```

### O38 · 音乐之声

```json
{"parts":["solid"],"events":["直升机越过翠绿雕塑阿尔卑斯山脊与雪峰俯冲","棉花团积云与松林谷湖随气流穿行展开","镜头环绕落向阳光草坡上展臂旋转的玛丽亚"]}
```

```js
const {BoxGeometry:BG,CylinderGeometry:CG,SphereGeometry:SG,ConeGeometry:KG,MeshStandardMaterial:SM}=T
scene.background=new T.Color(0x5296dc);scene.fog=new T.Fog(0x9bc7f0,18,74)
key.color.setHex(0xfff5db);key.intensity=3.4;key.position.set(14,18,12)
const skyB=new T.DirectionalLight(0x88d4ff,1.2);skyB.position.set(-12,8,-14);scene.add(skyB)
mesh(new BG(110,.6,110),0x4f9347,0,-3.3,-18,{roughness:.92})
mesh(new CG(8.5,8.5,.15,32),0x3686b8,-7.5,-2.95,-26,{roughness:.18,metalness:.25})
const peaks=[[-18,-36,13.5,14.5],[-7,-42,16.5,18.2],[7,-40,15.2,17],[19,-34,13,13.8],[-13,-24,9.2,8.6],[14,-25,9.8,9.4],[0,-31,12.5,13.2],[-22,-18,7.8,6.8],[21,-17,8.2,7.2]]
peaks.forEach(([px,pz,rad,h],i)=>{
 const base=mesh(new KG(rad,h,7),i%2?0x3f7e49:0x4b8e4f,px,-3+h/2,pz,{roughness:.88});base.rotation.y=rand(i*5)*pi
 const capH=h*.42;mesh(new KG(rad*.43,capH,7),0xf7fbff,px,-3+h-capH/2+.08,pz,{roughness:.65}).rotation.y=base.rotation.y
})
const hill=mesh(new SG(9.8,28,18),0x6ab344,0,-8.1,-4.5,{roughness:.9});hill.scale.set(1.45,.72,1.15)
const blades=[]
for(let i=0;i<75;i++){
 const ang=rand(i*3)*pi*2,rr=1.2+rand(i*7)*5.8
 blades.push({b:mesh(new KG(.14,.55,4),i%5===0?0xffe46b:i%2?0x80c94e:0x4f963d,cos(ang)*rr,-1.18-rr*rr*.024,-4.5+sin(ang)*rr*.8,{roughness:.85}),p:rand(i*11)*6})
}
for(let i=0;i<36;i++){
 const s=i%2?1:-1,tx=s*(5.2+rand(i*3)*13),tz=-9-rand(i*7)*16,th=2.2+rand(i*5)*2
 mesh(new CG(.12,.18,th*.4,6),0x5a3c28,tx,-2.7,tz);mesh(new KG(th*.36,th,7),0x215b38,tx,-2.5+th*.55,tz,{roughness:.88})
}
const clouds=[]
for(let i=0;i<8;i++){
 const cg=new T.Group(),cx=-24+i*7.2;cg.position.set(cx,8.5+rand(i*9)*4.2,-18-rand(i*13)*22);group.add(cg)
 for(let j=0;j<5;j++){const pf=new T.Mesh(new SG(1.4+rand(i*7+j)*1.3,12,10),new SM({color:0xffffff,roughness:.95}));pf.position.set((j-2)*1.25,sin(j*1.2)*.45,(j%2-.5)*.7);cg.add(pf)}
 clouds.push({cg,x0:cx,sp:.35+rand(i)*.35})
}
const maria=new T.Group();maria.position.set(0,-1.08,-4.5);group.add(maria)
const mp=(geo,col,px,py,pz)=>{const m=new T.Mesh(geo,new SM({color:col,roughness:.55}));m.position.set(px,py,pz);maria.add(m);return m}
mp(new KG(.62,1.02,16),0x3c699c,0,.52,0);mp(new CG(.32,.56,.52,16),0xfbf6ea,0,.54,.08);mp(new CG(.2,.24,.46,12),0x2b4e78,0,1.16,0)
mp(new SG(.19,14,12),0xf6c9a5,0,1.56,0);mp(new SG(.2,12,10),0xc88d42,0,1.62,-.04)
const armL=mp(new BG(.82,.12,.12),0xfbf6ea,-.46,1.3,0),armR=mp(new BG(.82,.12,.12),0xfbf6ea,.46,1.3,0)
return {scene,camera,update(t){
 const s=t*params.speed,e=ease(clamp(s/6)),ang=-.9+e*2.05,rad=18.5-e*11.2
 camera.position.set(sin(ang)*rad,7.8-e*6.1,-4.5+cos(ang)*rad);camera.lookAt(0,-.2-e*.25,-4.5-6*(1-e))
 maria.rotation.y=s*2.1;armL.rotation.z=.26+.14*sin(s*3);armR.rotation.z=-.26-.14*sin(s*3)
 blades.forEach(o=>{o.b.rotation.z=sin(s*3.4+o.p)*.22});clouds.forEach(cl=>{cl.cg.position.x=cl.x0+s*cl.sp})
}}
})
c.save();c.fillStyle='#101a24';c.fillRect(0,0,1920,76);c.fillRect(0,1004,1920,76)
c.fillStyle='#f6efe0';c.font='700 22px "Georgia"';c.textAlign='left';c.fillText('THE SOUND OF MUSIC · TODD-AO 70',84,1048)
c.textAlign='right';c.fillStyle='#d9b25f';c.fillText('SALZBURG ALPS · 1965',1836,1048);c.restore()
```

### O39 · 日月精忠

```json
{"parts":["brush","paper"],"events":["深绿天鹅绒帘幕与烛光罩染肖像轮廓显影","细密貂毛翻领与绯红丝绒袖口逐笔塑形","都铎金链逐环泛起微光，旧画光油龟裂纹浮现"]}
```

```js
bg('#1b221a')
for(let i=0;i<18;i++){
 const gx=i*58-20,f=c.createLinearGradient(gx,0,gx+64,0)
 f.addColorStop(0,'#131e15');f.addColorStop(.45,'#263b2a');f.addColorStop(1,'#0e1710');box(gx,0,64,540,f)
}
shade(340+ease(u)*92,176,290,'#f0bf7246');shade(615,280,220,'#0c0805aa')
local(480,296,.014*sin(time*1.3),()=>{
 path('M-246 254Q-236 108-144 64L-78 86L-112 254Z','#5e151f');path('M246 254Q236 108 144 64L78 86L112 254Z','#471018')
 path('M-228 242Q-210 128-146 84L-114 96Q-174 148-188 242Z','#8f243177');path('M-148 64Q0 34 148 64L178 254H-178Z','#1c1512')
 path('M-158 72Q-114 148-56 196L-12 246H-128L-166 138Z','#5b3b24');path('M158 72Q114 148 56 196L12 246H128L166 138Z','#452b19')
 for(let i=0;i<420;i++){
  const side=i%2?1:-1,t0=rand(i*5),sp=rand(i*11),fx=side*(46+t0*114)+(sp-.5)*28,fy=68+t0*168+(sp-.5)*24,a=side*(.45+t0*.4)
  line(fx,fy,fx+cos(a)*14,fy+sin(a)*14,i%3===0?'#b5865455':i%2?'#361f1299':'#7c543477',1.4)
 }
 path('M-34 52L0 86L34 52L22 36H-22Z','#e8dcc4');box(-28,-4,56,64,'#b98359',14)
 const fg=c.createRadialGradient(-24,-78,10,0,-56,96);fg.addColorStop(0,'#e8be92');fg.addColorStop(.62,'#b87c52');fg.addColorStop(1,'#54301c')
 path('M-58-108Q-62-2 0 18Q62-2 58-108Q0-138-58-108Z',fg);path('M-8-84L-14-42L2-38','#6b3e24',2.2)
 for(const s of [-1,1]){path(`M${s*12} -82Q${s*24} -88 ${s*36} -82`,'#3a2316',2.6);dot(s*24,-70,4,'#261810');dot(s*23,-71,1.3,'#f6e5c3')}
 path('M-18-18Q0-12 18-18','#592e1f',2.6);path('M-68-96Q-76-48-56-16L-50-86Z','#4a3b30');path('M68-96Q76-48 56-16L50-86Z','#342820')
 path('M-94-116Q-18-174 88-126Q96-92 64-92L-64-92Q-98-92-94-116Z','#151211');path('M-76-124Q-16-156 58-126','#3c332d66',4)
 const chRev=phase(.5,3.2)
 c.save();c.globalAlpha=chRev
 for(let i=0;i<23;i++){
  const a=pi*.14+i/22*pi*.72,cx=cos(a)*126,cy=58+sin(a)*128
  ring(cx,cy,9.5,'#875c1d',4.2);ring(cx-1,cy-1,8.5,'#e8bf60',2.2)
  if(.55+.45*sin(time*2.6-i*.35)>.78)dot(cx-3,cy-3,2.6,'#fff4cc')
 }
 dot(0,192,18,'#91611d');dot(0,192,14,'#e8be5b');ring(0,192,15,'#fff2b8',1.6);dot(0,192,6,'#8c2420');c.restore()
 local(-48,224,-.12,()=>{box(-54,-14,108,28,'#dfc89b',6);line(-44,-4,44,-4,'#6e543588',1.6);line(-44,4,28,4,'#6e543588',1.6)})
})
const varn=c.createRadialGradient(480,250,150,480,270,560);varn.addColorStop(0,'#f3c97810');varn.addColorStop(1,'#170d06cc');box(0,0,960,540,varn)
c.save();c.strokeStyle='#1c110838';c.lineWidth=.8
for(let i=0;i<44;i++){const cx=rand(i*7)*960,cy=rand(i*13)*540;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+22-rand(i+2)*44,cy+18-rand(i+5)*36);c.lineTo(cx+38-rand(i+9)*76,cy+44-rand(i+11)*40);c.stroke()}
c.restore();frameBox(18,16,924,508,'#b58b4566',2);text('A MAN FOR ALL SEASONS · MDXXVII / 1966',480,514,11,'#d4b476','Georgia',600)
```

### O40 · 炎热的夜晚

```json
{"parts":["brush","paper","extras"],"events":["三色 Risograph 荧光粉与橙红热浪底版错位印出","深蓝夜城水塔、霓虹餐馆与铁轨剪影叠加网点","路灯留白光晕下两位侦探对峙剪影凝固升温"]}
```

```js
bg('#f8ede1')
const off=2.6+sin(time*2.2)*1.4,lampX=496-u*22,lampY=152
c.save();c.globalCompositeOperation='multiply'
const heat=c.createLinearGradient(0,0,0,540);heat.addColorStop(0,'#ff4d84');heat.addColorStop(.58,'#ff6b35');heat.addColorStop(1,'#ff3c6e')
box(off,0,960,540,heat);c.globalCompositeOperation='source-over'
shade(lampX,lampY,196,'#fff4e6e6');shade(lampX,lampY,92,'#fff9f0ff')
c.globalCompositeOperation='multiply'
const drawTown=(dx,dy,col)=>{
 box(168+dx,118+dy,76,58,col,6);path(`M${164+dx} ${120+dy}L${206+dx} ${92+dy}L${248+dx} ${120+dy}Z`,col)
 line(176+dx,176+dy,162+dx,356+dy,col,5);line(236+dx,176+dy,250+dx,356+dy,col,5);line(206+dx,176+dy,206+dx,356+dy,col,4)
 line(170+dx,235+dy,242+dx,285+dy,col,2.5);line(242+dx,235+dy,170+dx,285+dy,col,2.5)
 box(dx,252+dy,150,158,col);box(274+dx,274+dy,168,136,col);box(588+dx,244+dy,186,166,col);box(792+dx,268+dy,176,142,col);box(622+dx,196+dy,112,34,col,4)
 line(74+dx,146+dy,74+dx,360+dy,col,5);line(52+dx,166+dy,96+dx,166+dy,col,3);line(854+dx,136+dy,854+dx,360+dy,col,5);line(832+dx,158+dy,876+dx,158+dy,col,3)
 path(`M${74+dx} ${166+dy}Q${460+dx} ${212+dy} ${854+dx} ${158+dy}`,col,2)
 line(lampX+128+dx,138+dy,lampX+128+dx,408+dy,col,6);path(`M${lampX+128+dx} ${142+dy}Q${lampX+64+dx} ${124+dy} ${lampX+dx} ${148+dy}`,col,5);box(0,394+dy,960,150,col)
}
drawTown(-off*1.4,off,'#ef4a24aa');drawTown(0,0,'#142854')
c.globalCompositeOperation='source-over'
for(let j=0;j<4;j++)box(608+j*36,282,22,38,'#fff1db')
text('DINER',678,220,18,'#fff4e0','Helvetica Neue',800)
line(256,540,472,394,'#ffe4be',4);line(718,540,518,394,'#ffe4be',4)
for(let k=0;k<7;k++){const y=404+k*21;line(458-k*32,y,534+k*32,y,'#ff6b3588',2.4)}
const stepIn=ease(u)*24;c.globalCompositeOperation='multiply'
const det=(x,y,dir,hat,col)=>local(x,y,0,()=>{c.scale(dir,1);path('M-26 112L-18 22H18L28 112Z',col);path('M-28 24L-34-56Q0-72 32-56L26 24Z',col);dot(0,-84,18,col);if(hat){box(-32,-98,64,7,col,2);path('M-20-98L-14-118H16L22-98Z',col)}})
det(368+stepIn-off*1.5,392,1,false,'#ef4a24aa');det(596-stepIn-off*1.5,392,-1,true,'#ef4a24aa');det(368+stepIn,392,1,false,'#0e1f45');det(596-stepIn,392,-1,true,'#0e1f45')
halftone('#14285430');c.restore()
noise(3000,'#fff5e238');noise(1600,'#14285426');frameBox(22,20,916,500,'#f8ede1',12)
text('IN THE HEAT OF THE NIGHT · 1967',480,502,13,'#142854','Helvetica Neue',800)
```

### O41 · 雾都孤儿

```json
{"parts":["brush","paper"],"events":["镀金维多利亚玩具剧场台口与丝绒幕布缓缓拉开","卡纸剪贴的雾都屋顶与圣保罗穹顶滑槽景片展开","带剪刀白边的奥利弗与机灵鬼在脚灯烛光下踏步登场"]}
```

```js
bg('#2a1219')
box(116,56,728,380,grad('#3f4859','#d8ad6c',360));shade(480,224,250,'#f3ce8255')
local(0,(1-ease(phase(0,2.2)))*24,0,()=>{
 path('M116 390V276H224V242H296V268H382V238Q480 142 578 238V270H684V246H748V282H844V390Z','#594b45')
 line(480,162,480,140,'#e8c67e',2.5);line(472,148,488,148,'#e8c67e',2.5)
})
const sl2=ease(phase(.4,2.8))
for(const s of [-1,1])local(s*(1-sl2)*135,0,0,()=>{
 const bx=s<0?120:632,lx=s<0?346:614
 box(bx-4,158,214,242,'#f6ebd2',2);box(bx,162,206,238,'#5b382e')
 path(`M${bx-8} 164L${bx+103} 118L${bx+214} 164Z`,'#34221f')
 for(let k=0;k<3;k++)box(bx+26+k*64,116,18,46,'#442923')
 for(let r=0;r<3;r++)for(let col=0;col<3;col++)box(bx+22+col*60,186+r*56,34,38,'#f3ca74')
 line(lx,244,lx,398,'#261c1a',5);box(lx-10,222,20,24,'#ffe7a0',3);shade(lx,234,54,'#ffd87a55')
})
box(108,386,744,62,'#6e492e');for(let g=0;g<4;g++)line(118,396+g*11,842,396+g*11,'#2c180e',2.4)
const cutout=(x,y,k,coat,hat,ph)=>{
 const st=sin(time*4.8+ph)
 c.save();c.globalAlpha=.28;local(x+(x-480)*.14,y-22,0,()=>{c.scale(k*1.12,k*1.18);path('M-24 0L-18-86Q0-122 18-86L24 0Z','#170c0a')});c.restore()
 local(x,y-Math.abs(st)*4,st*.05,()=>{
  c.scale(k,k);path('M-28 6L-32-28L-24-86Q0-132 24-86L34-28L28 6Z','#faf1dc')
  line(-8,-32,-14+st*10,0,'#2b221e',7);line(8,-32,14-st*10,0,'#2b221e',7);path('M-20-78H20L26-28H-26Z',coat);dot(0,-94,14,'#f1c7a0')
  if(hat){box(-20,-108,40,5,'#1c1614');box(-13,-132,26,24,'#1c1614')}else path('M-16-98Q0-116 16-98Z','#5b4636')
  box(-22,0,44,6,'#c8a66e')
 })
}
const wx=262+ease(u)*278;cutout(wx,402,1.12,'#7c3228',false,0);cutout(wx+98,414,1.22,'#2d4a46',true,1.6)
const open=ease(phase(0,2))
for(const s of [-1,1]){const cx=s<0?108-open*48:852+open*48;for(let f=0;f<5;f++)box(s<0?cx-f*24:cx+f*24-24,46,26,404,f%2?'#8c172b':'#66101f')}
path('M0 0H960V540H0ZM116 66V440H844V66Z','#421622')
frameBox(112,62,736,382,'#d9aa4d',9);frameBox(102,52,756,402,'#8f6522',3)
path('M378 62Q480 8 582 62Z','#d9aa4d');path('M398 58Q480 20 562 58Z','#5c1a28');text('OLIVER! · VICTORIAN TOY THEATRE',480,46,12,'#f6d688','Georgia',700)
box(0,442,960,98,'#210d13')
for(let i=0;i<7;i++){const fx=186+i*98,fl=.88+.12*sin(time*9+i*2.1);shade(fx,442,64*fl,'#ffc96452');path(`M${fx-18} 460Q${fx} 432 ${fx+18} 460Z`,'#c9963d');dot(fx,444,4.5*fl,'#fff4c2')}
```

### O42 · 午夜牛郎

```json
{"parts":["brush","paper","extras"],"events":["沃霍尔银色工厂底版与荧光错位色块同步压印","三连高反差牛仔剪影网点丝网不匀重影展开","时代广场霓虹重影与丝网刮痕定格波普三联画"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#c7c9ce')
for(let i=0;i<160;i++)box(rand(i*3)*960,rand(i*7)*540,40+rand(i)*120,2,i%2?'#e4e7ec44':'#8c909938')
const panels=[{x:164,bg:'#f05288',coat:'#f8d03c',hat:'#38b6d6',ox:-7,oy:5,al:.94},{x:480,bg:'#3cc2d8',coat:'#ff6b42',hat:'#f8d03c',ox:6,oy:-4,al:1},{x:796,bg:'#f4c63d',coat:'#e8477e',hat:'#4b6fd4',ox:-5,oy:4,al:.82}]
const shift=sin(time*1.8)*8
panels.forEach((p,idx)=>{
 const rev=phase(idx*.45,idx*.45+1.4);c.save();c.globalAlpha=rev
 box(p.x-142+p.ox,34+p.oy,284,472,p.bg);box(p.x-78+p.ox*1.6,232+p.oy,156,234,p.coat);box(p.x-74-p.ox,92-p.oy,148,54,p.hat)
 const cowboy=(dx,dy,al,col)=>local(p.x+dx,288+dy,0,()=>{
  c.globalAlpha=al*rev
  path('M-94-154Q0-132 94-154Q68-134 52-136L40-186Q0-198-40-186L-52-136Q-68-134-94-154Z',col)
  ps('M-40-136L-36-66Q0-44 36-66L40-136Z','#f2eee6',col,3.2)
  path('M-34-106H-6L-12-90H-30Z',col);path('M6-106H34L30-90H12Z',col);path('M-4-96L-10-76H6',col,2.6);path('M-16-64Q0-58 16-64',col,3);path('M8-136H40L36-66L12-52L18-94Z',col)
  path('M-84-32L-34-50L0-22L34-50L84-32L98 164H-98Z',col);path('M-26-48L0-6L26-48L14 14L0 42L-14 14Z','#f2eee6')
  for(let f=0;f<9;f++){const fx=-78+f*19.5;line(fx,54,fx+sin(time*3+f+idx)*4,96,'#f2eee6',2.8)}
  box(-26,126,52,28,'#f2eee6',4);frameBox(-20,132,40,16,col,3)
 })
 cowboy(26+shift*(idx-1)*.6,-4,.34,'#14151c');cowboy(0,0,.92*p.al,'#111218');c.restore()
})
halftone('#15161f24');for(let i=0;i<18;i++)box(0,rand(i*17)*540,960,1.6+rand(i)*2.2,'#dcdfe538')
for(const rx of [28,932])for(const ry of [28,512]){line(rx-10,ry,rx+10,ry,'#14151c',1.6);line(rx,ry-10,rx,ry+10,'#14151c',1.6)}
box(322,494,316,28,'#14151c');text('MIDNIGHT COWBOY · SILKSCREEN 1969',480,513,12,'#f4efe4','Helvetica Neue',700)
```

### O43 · 巴顿将军

```json
{"parts":["brush","paper","extras"],"events":["巨幅四十八星条旗波纹石印铺满整个舞台","二战债券海报级平涂褶皱与网点阴影层次显现","舞台中央渺小却挺拔的巴顿将军剪影肃立训话"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#ede0be')
const pad=28,sH=(540-pad*2)/13
c.save();c.beginPath();c.rect(pad,pad,960-pad*2,540-pad*2);c.clip()
for(let i=0;i<13;i++){
 const y0=pad+i*sH;c.beginPath();c.moveTo(pad,y0)
 for(let x=pad;x<=960-pad;x+=24)c.lineTo(x,y0+sin(x*.013+time*1.6+i*.18)*7.5)
 for(let x=960-pad;x>=pad;x-=24)c.lineTo(x,y0+sH+1+sin(x*.013+time*1.6+(i+1)*.18)*7.5)
 c.closePath();c.fillStyle=i%2===0?'#b53129':'#efe0b9';c.fill()
}
const cw=412,ch=sH*7
c.beginPath();c.moveTo(pad,pad);for(let x=pad;x<=pad+cw;x+=22)c.lineTo(x,pad+sin(x*.013+time*1.6)*6)
c.lineTo(pad+cw,pad+ch+sin((pad+cw)*.013+time*1.6)*6);for(let x=pad+cw;x>=pad;x-=22)c.lineTo(x,pad+ch+sin(x*.013+time*1.6)*6)
c.closePath();c.fillStyle='#1b365d';c.fill()
for(let r=0;r<6;r++)for(let col=0;col<8;col++){
 const sx=pad+28+col*48,sy=pad+22+r*40+sin(sx*.013+time*1.6)*6
 local(sx,sy,0,()=>{c.beginPath();for(let k=0;k<10;k++){const a=-pi/2+k*pi/5,rad=k%2?4.2:10;c[k?'lineTo':'moveTo'](cos(a)*rad,sin(a)*rad)};c.closePath();c.fillStyle='#f4e6c1';c.fill()})
}
for(let f=0;f<6;f++){
 const fx=104+f*152+sin(time*1.4+f)*10,g=c.createLinearGradient(fx-44,0,fx+52,0)
 g.addColorStop(0,'#17131100');g.addColorStop(.45,'#17131144');g.addColorStop(.75,'#fff4cf24');g.addColorStop(1,'#17131100');box(fx-44,pad,96,540-pad*2,g)
}
box(pad,432,960-pad*2,80,'#2e221b');shade(480,432,186,'#f6d48b55')
local(480,434+(1-ease(phase(.2,2.2)))*26,0,()=>{
 path('M-16 0L-12-52H-2L-4 0Z','#191512');path('M16 0L12-52H2L4 0Z','#191512')
 path('M-24-50Q-28-78-16-92H16Q28-78 24-50L14-48H-14Z','#8b7956');path('M-24-50Q-28-78-16-92H16Q28-78 24-50','#191512',2)
 ps('M-24-90L-30-150Q0-158 30-150L24-90Z','#4c523c','#191512',2.2)
 box(-25,-98,50,8,'#3a2314');line(-16,-150,18,-96,'#3a2314',5)
 box(-32,-92,10,22,'#2c1b10');box(-30,-96,6,8,'#f6eedb');box(22,-92,10,22,'#2c1b10');box(24,-96,6,8,'#f6eedb')
 box(6,-136,16,10,'#d44a38');box(6,-136,8,5,'#f4d062');dot(0,-168,14,'#d9a074')
 ps('M-19-170Q0-202 19-170Z','#3a422c','#191512',2);path('M-10-184Q0-190 8-182','#f4eed888',2.5)
 for(let s=0;s<4;s++)dot(-9+s*6,-174,1.6,'#fff4d0')
 path('M-28-144L-42-114L-24-94','#4c523c',7);path('M28-144L42-114L24-94','#4c523c',7)
})
halftone('#241a141c');c.restore()
frameBox(pad,pad,960-pad*2,540-pad*2,'#1e1915',4);box(320,456,320,44,'#1b2538');frameBox(324,460,312,36,'#e8c77b',1.6)
text('P A T T O N · 1 9 7 0',480,485,20,'#f4e5c0','Georgia',800);noise(2400,'#523e2422')
```

### O44 · 法国贩毒网

```json
{"parts":["solid"],"events":["布鲁克林高架铁钢梁与冷青雾街谷高速纵深展开","上方高架地铁疾驰呼啸与下方追车在车流间穿梭","16mm 粗颗粒片门抖动与冷灰高反差新闻片质感定格"]}
```

```js
const {BoxGeometry:BG,MeshStandardMaterial:SM}=T
scene.background=new T.Color(0x6e7d88);scene.fog=new T.Fog(0x7c8c94,8,46)
key.color.setHex(0xd6e6f0);key.intensity=2.4;key.position.set(5,12,8)
const cold=new T.DirectionalLight(0x4c6e80,1.4);cold.position.set(-8,4,-12);scene.add(cold)
const mk=(x,y,z,w,h,d,col,r=.82,m=.15)=>mesh(new BG(w,h,d),col,x,y,z,{roughness:r,metalness:m})
mk(0,-2.1,-32,16,.2,110,0x343b42,.65,.1);mk(-7.5,-1.95,-32,3.4,.2,110,0x585e64,.88,0);mk(7.5,-1.95,-32,3.4,.2,110,0x585e64,.88,0)
for(let i=0;i<36;i++)mk(0,-1.98,-i*2.6,.12,.02,1.1,0xc7b98b,.7,0)
for(let i=0;i<20;i++){
 const z=6-i*5.2
 for(const sx of [-4.2,4.2]){mk(sx,.95,z,.46,6.1,.48,0x273238,.55,.6);mk(sx,-1.7,z,.82,.65,.82,0x3c4347,.85,.1)}
 mk(0,3.85,z,9.2,.56,.52,0x222d33,.52,.62);mk(0,3.85,z-2.6,6.4,.22,.28,0x1e282e,.5,.6).rotation.y=.55
 for(const side of [-1,1]){const bh=7.5+rand(i*5+side)*4.5;mk(side*10.2,-2+bh/2,z,4.8,bh,4.9,i%2?0x5c534c:0x4b4a4b,.88,0);mk(side*7.7,-1.05,z,.35,1.7,4.2,i%3?0x3a474f:0x573b32,.7,0)}
}
for(const rx of [-2.4,-.9,.9,2.4])mk(rx,4.25,-38,.22,.28,112,0x1c252b,.4,.75)
const train=new T.Group();group.add(train)
for(let ci=0;ci<4;ci++){
 const cz=-6-ci*7.8,cb=new T.Mesh(new BG(2.8,2.2,7.2),new SM({color:0x4b5c66,roughness:.45,metalness:.55}));cb.position.set(0,5.55,cz);train.add(cb)
 for(let w=0;w<4;w++){const wn=new T.Mesh(new BG(2.86,.72,1.15),new SM({color:0xffe49e,emissive:0xffc966,emissiveIntensity:1.1}));wn.position.set(0,5.75,cz-2.4+w*1.6);train.add(wn)}
}
const cCols=[0x465b69,0x7d4c3b,0x5a6354,0x3c424a,0x85785e]
for(let i=0;i<26;i++){const s=i%2?1:-1,cz=-2-i*3.6;mk(s*5.2,-1.55,cz,1.55,.88,3.2,cCols[i%5],.48,.35);mk(s*5.2,-.95,cz-.1,1.32,.52,1.6,0x252d33,.3,.5)}
const heroCar=new T.Group();group.add(heroCar)
const hc=(w,h,d,col,px,py,pz,em=0)=>{const m=new T.Mesh(new BG(w,h,d),new SM({color:col,roughness:.36,metalness:.48,emissive:em,emissiveIntensity:em?2.2:0}));m.position.set(px,py,pz);heroCar.add(m)}
hc(1.75,.72,3.8,0x7c5a44,0,-1.58,0);hc(1.48,.52,1.85,0x30363c,0,-1.04,-.15)
hc(.34,.18,.08,0xff2a1f,-.62,-1.54,1.92,0xff2a1f);hc(.34,.18,.08,0xff2a1f,.62,-1.54,1.92,0xff2a1f)
return {scene,camera,update(t){
 const s=t*params.speed,zP=4-s*9.2,sw=sin(s*2.8)*1.35,fr=Math.floor(s*30)
 heroCar.position.set(sw,0,zP-6.8);heroCar.rotation.y=-cos(s*2.8)*.12;train.position.z=4-s*11.6
 camera.position.set(sw*.45+(rand(fr*3)-.5)*.08,-.35+(rand(fr*7)-.5)*.07,zP);camera.lookAt(sw*.85,.35,zP-24)
}}
})
c.save()
const cg=c.createRadialGradient(960,540,340,960,540,1080);cg.addColorStop(0,'rgba(24,42,52,0)');cg.addColorStop(1,'rgba(10,20,28,.58)');c.fillStyle=cg;c.fillRect(0,0,1920,1080)
for(let i=0;i<2600;i++){c.fillStyle=i%2?'rgba(14,26,34,.32)':'rgba(216,228,232,.2)';c.fillRect(rand(i+frame*3)*1920,rand(i*17+frame)*1080,3.5,2.5)}
c.fillStyle='#0c1115';c.fillRect(0,0,1920,64);c.fillRect(0,1016,1920,64);c.fillStyle='#cfd9de';c.font='700 20px "Menlo"';c.textAlign='left'
c.fillText('THE FRENCH CONNECTION · 16MM NEWSREEL · BROOKLYN EL',78,1054);c.textAlign='right';c.fillStyle='#89a7b5';c.fillText('1971 · 24FPS',1842,1054);c.restore()
```

### O45 · 教父

```json
{"parts":["brush","paper"],"events":["深琥珀书房百叶窗微光与伦勃朗顶光池缓缓横移","厚重橡木书桌上的红玫瑰与封蜡信封转正入光","油画厚涂受光边缘与光束浮尘在明暗罩染中凝固"]}
```

```js
bg('#0c0806')
box(0,0,960,294,grad('#0a0605','#27150c',294))
for(let i=0;i<11;i++){box(22+i*88,0,6,294,'#090504');frameBox(36+i*88,24,68,242,'#2c180d88',1.4)}
box(56,36,158,214,'#140c08');for(let s=0;s<14;s++)box(64,46+s*14.5,142,4,'#8f5d2b3a')
const lampX=434+ease(u)*92
const deskG=c.createRadialGradient(lampX,334,12,lampX,348,395);deskG.addColorStop(0,'#cf8e3c');deskG.addColorStop(.44,'#6b3c18');deskG.addColorStop(1,'#120a07')
box(0,292,960,248,deskG);line(0,292,960,292,'#3b2110',3)
box(248,314,464,174,'#1f120b',4);frameBox(256,322,448,158,'#9e6e3266',1.4)
local(lampX,0,0,()=>{
 box(-2.5,0,5,104,'#1a1410');path('M-94 134Q0 42 94 134Z','#22140b');path('M-90 132Q0 58 90 132','#6e421b',2)
 box(-86,130,172,7,'#ffd992',3);path('M-84 136L-268 418H268L84 136Z',grad('#ffd48c44','#ffd48c00',410))
})
local(288,376,-.38,()=>{
 path('M0 10Q18 44 48 64','#24361d',3.5);path('M14 34Q34 26 42 40Q26 46 14 34Z','#2e4724')
 dot(0,0,18,'#691216');dot(-3,-2,13,'#9e1c20');dot(2,2,8,'#c92a2a');path('M-6-4Q0-10 6-3','#f2746188',2)
})
local(668,366,0,()=>{
 path('M-22-32H22L18 28H-18Z','#2d1c12aa');path('M-19 2H19L17 26H-17Z','#b3641e99')
 path('M-22-32H22L18 28H-18Z','#f6d59866',1.6);line(-14,-24,-12,20,'#ffe9b355',2.5)
})
local(478,396,-.16+phase(.8,4.2)*.22,()=>{
 c.save();c.shadowColor='#080402';c.shadowBlur=28;c.shadowOffsetY=10;box(-124,-54,248,128,'#b88242',2);c.restore()
 path('M-124-54L0 26L124-54Z','#d49e58');path('M-124-54L0 26L124-54','#ffe2a6aa',1.8);path('M-124 74L-18 14M124 74L18 14','#6b411c88',1.6)
 c.save();c.globalAlpha=phase(1.8,3.6)
 dot(0,26,22,'#4a0d0e');dot(0,24,19,'#9e1d1c');dot(0,24,13,'#781414');ring(0,24,15,'#d9584388',1.4);text('C',0,30,18,'#f0b367','Georgia',700);c.restore()
})
for(let i=0;i<110;i++){
 const dx=lampX+(rand(i*5)-.5)*310,dy=148+(rand(i*11)*240+time*10)%240,al=(1-Math.abs(dx-lampX)/165)*.55
 if(al>0)dot(dx,dy,.9+rand(i)*1.3,'rgba(255,234,176,'+al.toFixed(2)+')')
}
for(let i=0;i<1400;i++){
 const ox=rand(i*7)*960,oy=rand(i*13+5)*540
 if(Math.abs(ox-lampX)<320)local(ox,oy,-.4+sin(oy*.025)*.5,()=>box(0,0,8+rand(i)*16,1.6,i%3?'#f6c47326':'#52220d26'))
}
const vig=c.createRadialGradient(lampX,290,150,480,270,560);vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#070403cc')
box(0,0,960,540,vig);text('THE GODFATHER · 1972',480,516,13,'#d4a259','Georgia',700)
```

### O46 · 骗中骗

```json
{"parts":["brush","paper"],"events":["星期六晚邮报封面版式与1936芝加哥下注厅展开","块面受光与平行油画笔触勾勒礼帽骗徒神态","黑桃 A 牌面轻弹入画，复古杂志金黄光油定格"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#e7d1a3');frameBox(28,22,904,496,'#523824',2.5)
c.save();c.beginPath();c.rect(36,30,888,480);c.clip()
box(36,30,888,480,grad('#d8b474','#b8884c',480));box(56,112,356,192,'#263834');frameBox(56,112,356,192,'#6b4423',6)
text('TRACK ODDS · RACE 4',234,142,14,'#efe1bc','Georgia',700)
for(let r=0;r<4;r++){
 line(74,162+r*34,394,162+r*34,'#efe1bc33',1)
 text(['LUCKY DAN','BLUE STREAK','RED BARON','SYNDICATE'][r],146,184+r*34,13,'#e8d5a8','Georgia',600)
 text(['8-1','3-1','12-1','2-1'][r],342,184+r*34,13,'#f5c55a','Georgia',700)
}
local(772,88,0,()=>{line(0,-64,0,28,'#3a271b',4);ps('M-76 58Q0 2 76 58Z','#235c46','#182e24',2.6);shade(0,96,178,'#ffe39652')})
local(424,336,.03*sin(time*1.8),()=>{
 ps('M-168 188L-142 36Q0-4 142 36L168 188Z','#2a3e54','#1c1714',3.2);path('M-140 38L-64 16L-78 186H-164Z','#3e5c7a')
 for(let s=-7;s<=7;s++)line(s*20,24,s*23,186,'#dce8f530',1.4)
 path('M-34 8L0 74L34 8Z','#f9f1de');path('M-12 18H12L16 146L0 170L-16 146Z','#942625');path('M-34 8L0 74L34 8','#1c1714',2.4)
 box(-26,-42,52,62,'#d9986b',10);path('M-58-124Q-64-26 0-10Q64-26 58-124Q0-152-58-124Z','#f2bd8d')
 path('M8-134H58Q60-36 0-10L12-64Z','#c47f5288');path('M-58-124Q-64-26 0-10Q64-26 58-124','#1c1714',2.8)
 for(const s of [-1,1]){line(s*12,-86,s*38,-90,'#2b1c14',3.4);dot(s*24,-74,4,'#1c1714')}
 path('M-4-76L-10-48H6','#8c4d2d',2.2);path('M-16-32Q4-24 22-38','#59281b',2.6)
 local(-4,-134,-.11,()=>{
  ps('M-112 12Q0 34 112 12Q78-4 62-2L48-58Q0-72-48-58L-62-2Q-78-4-112 12Z','#8f7b64','#1c1714',2.8)
  path('M-58-2Q0 12 58-2L54-18Q0-4-54-18Z','#261f1c');path('M-46-52L-8-58L-24-8L-56-6Z','#bfa98e88')
 })
})
local(664,342,-.18+ease(phase(.6,3.2))*.32+.06*sin(time*2.6),()=>{
 c.save();c.shadowColor='#24150c66';c.shadowBlur=18;c.shadowOffsetY=8;box(-64,-92,128,184,'#fbf5e6',10);c.restore()
 frameBox(-64,-92,128,184,'#1c1714',2.8);text('A',-44,-58,24,'#1a1716','Georgia',800);text('A',44,78,24,'#1a1716','Georgia',800)
 path('M0-36Q32 4 28 20Q24 36 4 24L12 48H-12L-4 24Q-24 36-28 20Q-32 4 0-36Z','#1a1716')
 box(16,58,68,94,'#d99568',22);frameBox(16,58,68,94,'#1c1714',2.2)
 for(let f=0;f<3;f++){box(-2+f*17,44+f*6,16,52,'#f2bd8d',8);frameBox(-2+f*17,44+f*6,16,52,'#1c1714',1.8)}
})
for(let i=0;i<780;i++){const hx=36+rand(i*5)*888,hy=30+rand(i*11)*480;line(hx,hy,hx+14,hy-12,i%2?'#fff2c626':'#522e1824',1.8)}
box(36,30,888,58,'#f4e6c6ee');line(36,88,924,88,'#1c1714',2.6)
text('THE STING · SATURDAY EVENING EDITION',480,68,24,'#9e2521','Georgia',800);c.restore();noise(2000,'#5238201e')
```

### O47 · 教父2

```json
{"parts":["brush","paper"],"events":["泛黄撕角银盐旧照在深褐相册底板上缓缓转正","1901 埃利斯岛轮船驶入港湾，自由女神铜绿晕开","红漆烟囱与少年维托剪影局部手工淡彩显影"]}
```

```js
bg('#2b251f')
for(let i=0;i<320;i++)box(rand(i*5)*960,rand(i*9)*540,12+rand(i)*24,1,'#473d3328')
local(480,270,.055-ease(u)*.075,()=>{
 c.save();c.shadowColor='#120e0b';c.shadowBlur=38;c.shadowOffsetY=14;box(-362,-226,724,452,'#d9c8a6');c.restore()
 c.save();c.beginPath();c.rect(-336,-202,672,390);c.clip()
 box(-336,-202,672,262,grad('#8a7a68','#ebd8b0',256))
 const tint=phase(.8,3.6)
 c.save();c.globalAlpha=tint*.28;box(-336,-202,672,180,grad('#547b8c','#9bb8b8',180));c.restore()
 local(212,-14,0,()=>{
  box(-14,34,28,46,'#615546');path('M-10 34L-7-28L0-36L7-28L10 34Z','#5c584a')
  line(6,-24,14,-54,'#5c584a',3);dot(14,-58,5,'#f4d48e')
  c.save();c.globalAlpha=tint*.55;path('M-10 34L-7-28L0-36L7-28L10 34Z','#5f9684');c.restore()
 })
 for(let i=0;i<18;i++){
  const bx=-336+i*32,bh=32+rand(i*7)*84;box(bx,62-bh,30,bh,'#695d4c')
  for(let w=0;w<4;w++)box(bx+6+(w%2)*12,62-bh+10+Math.floor(w/2)*16,5,8,'#d6c29f66')
 }
 box(-336,60,672,130,grad('#6e6253','#3d342b',190))
 for(let i=0;i<220;i++)box(-330+rand(i*3)*640,66+rand(i*11)*116,10+rand(i)*34,1.2,'#f7dfad48')
 local(-178+ease(u)*245,58+sin(time*2.6)*2.5,0,()=>{
  path('M-132-14H138L106 24H-96Z','#2d261f');box(-86,-42,164,28,'#ded0b0')
  for(let p=0;p<9;p++)dot(-72+p*18,-28,3.2,'#3d3328')
  for(const fx of [-42,14]){
   box(fx,-94,22,52,'#4d3b2c');c.save();c.globalAlpha=tint;box(fx,-86,22,18,'#a84130');c.restore()
   for(let s=0;s<6;s++)dot(fx+4-s*15,-104-s*8+sin(time*2+s)*3,9+s*2.4,'#d9ccb04a')
  }
  c.save();c.globalAlpha=tint;box(-98,16,204,5,'#8c3127');c.restore()
  line(-88,-42,-88,-108,'#3a3127',2.2);line(76,-42,76,-104,'#3a3127',2.2);line(-88,-104,76,-98,'#3a312788',1)
 })
 box(-336,144,672,8,'#2c241d');box(-336,174,672,18,'#241d17')
 for(let r=0;r<12;r++)box(-320+r*60,144,4,36,'#2c241d')
 local(-214,174,0,()=>{path('M-16 0L-14-48Q0-56 14-48L16 0Z','#241d17');dot(0,-62,11,'#241d17');path('M-12-66Q0-76 12-66Z','#3a3026');box(4,-34,7,11,'#f2e5c6')})
 const vig=c.createRadialGradient(-40,-50,40,0,0,410);vig.addColorStop(0,'#fff4d448');vig.addColorStop(.6,'#d9c39b18');vig.addColorStop(1,'#1c130ecc')
 box(-336,-202,672,390,vig)
 for(let i=0;i<18;i++)box(-330+rand(i*17)*660,-202,1,390,'#fff6dc22')
 for(let i=0;i<36;i++)dot(-330+rand(i*13)*660,-196+rand(i*23)*380,1.5+rand(i)*5,'#6b482834')
 for(let i=0;i<2200;i++)dot(-336+rand(i*3)*672,-202+rand(i*7+19)*390,1.1,i%2?'#2c180a36':'#fff4dc38')
 c.restore()
 path('M-362-226H-308L-322-204L-340-198L-362-170Z','#2b251f');path('M362 226H300L322 206L334 184L362 154Z','#2b251f')
 path('M-334-192L-282-162L-268-134 M332 164L276 122L244 118','#fff6da88',1.6)
 text('ELLIS ISLAND · NEW YORK HARBOR · 1901',0,212,12,'#4a3e32','Georgia',700)
})
```

### O48 · 飞越疯人院

```json
{"parts":["brush","paper"],"events":["爱德华·霍珀淡绿病房墙面与硬边晨光平行四边形展开","铁栅高窗投下冷暖交错的静谧几何光影","沉默分隔的病患剪影与破窗微风打破秩序"]}
```

```js
bg('#aebca6')
const wg=c.createLinearGradient(0,0,960,390);wg.addColorStop(0,'#c8d4be');wg.addColorStop(.55,'#a6b59f');wg.addColorStop(1,'#7d8d79')
box(0,0,960,382,wg);box(0,264,960,10,'#8d9c87');box(0,274,960,108,'#91a18b')
box(0,382,960,158,grad('#6d6250','#4c4337',158));for(let x=0;x<960;x+=68)line(x,382,x-96,540,'#3b332a38',1.2)
const shift=ease(u)*64
for(let w=0;w<2;w++){
 const wx=84+w*208,wy=58,ww=148,wh=232
 box(wx-10,wy-8,ww+20,wh+16,'#6d7b69');box(wx,wy,ww,wh,grad('#d8e6df','#f8e8b8',wh))
 for(let b=1;b<4;b++){line(wx+b*37,wy,wx+b*37,wy+wh,'#455244',3.5);line(wx,wy+b*58,wx+ww,wy+b*58,'#455244',3)}
 path(`M${wx+10} ${wy+wh}L${wx+230+shift} 540H${wx+ww+212+shift}L${wx+ww-8} ${wy+wh}Z`,'#fff3bd4c')
 for(let b=1;b<4;b++)line(wx+b*37,wy+wh,wx+b*37+220+shift,540,'#69614a44',4)
 if(w===1){
  c.save();c.globalAlpha=phase(1.6,3.4)
  path(`M${wx+42} ${wy+134}L${wx+86} ${wy+102}L${wx+126} ${wy+152}L${wx+96} ${wy+214}L${wx+48} ${wy+198}Z`,'#e8f1eb')
  path(`M${wx+42} ${wy+134}L${wx+86} ${wy+102}L${wx+126} ${wy+152}`,'#2e382e',1.8)
  path(`M${wx+ww} ${wy}Q${wx+ww+18+sin(time*3)*12} ${wy+92} ${wx+ww+34+sin(time*3)*16} ${wy+196}L${wx+ww} ${wy+210}Z`,'#f5f1df99');c.restore()
 }
}
box(768,84,192,298,'#859480');frameBox(774,92,180,156,'#526050',5);box(778,96,172,148,'#c8d4c555')
dot(652,118,22,'#e9e6d8');ring(652,118,22,'#364036',3.5);line(652,118,652,104,'#2b332b',2.4);line(652,118,664,122,'#2b332b',2)
box(18,328,118,128,'#8c9288');box(22,324,110,12,'#c7ccc0');dot(52,366,10,'#4e574e');dot(96,366,10,'#4e574e')
const pat=(x,y,coat,hair,tilt)=>local(x,y,0,()=>{
 box(-32,-56,64,74,'#535c4e');line(-26,18,-34,76,'#2d332c',6);line(26,18,34,76,'#2d332c',6)
 path('M-24 18L-20-46Q0-58 20-46L24 18Z',coat);path('M-18 18L-26 68H-10L-4 18Z','#4a4e46');path('M18 18L26 68H10L4 18Z','#3c4039')
 local(0,-66,tilt,()=>{dot(0,0,15,'#d9b496');path('M-15-4Q0-20 15-4Q12-14-12-14Z',hair)})
})
pat(532,374,'#606e62','#362922',-.08+.04*sin(time*1.2));pat(674,386,'#54625b','#6b6258',.12)
for(let i=0;i<720;i++)box(rand(i*5)*960,rand(i*9)*540,14+rand(i)*28,2,i%2?'#f4ebd014':'#2f382e14')
text('ONE FLEW OVER THE CUCKOO’S NEST · 1975',480,516,12,'#d8d2bc','Georgia',600)
```

### O49 · 洛奇

```json
{"parts":["solid"],"events":["清晨冷蓝到琥珀金的费城博物馆72级石阶3D纵深展开","新古典立柱山花与晨雾长影沐浴在低角度朝阳下","剪影拳手奔上台阶顶峰高举双臂，镜头升镜环绕定格"]}
```

```js
const {BoxGeometry:BG,CylinderGeometry:CG,SphereGeometry:SG,ConeGeometry:KG,MeshStandardMaterial:SM}=T
scene.background=new T.Color(0x6d8eb3);scene.fog=new T.Fog(0xd9a882,12,62)
key.color.setHex(0xffc97a);key.intensity=3.6;key.position.set(16,8,-14)
const dawn=new T.DirectionalLight(0x7aa4d6,1.3);dawn.position.set(-10,12,14);scene.add(dawn)
const mk=(x,y,z,w,h,d,col,r=.84)=>mesh(new BG(w,h,d),col,x,y,z,{roughness:r})
for(let i=0;i<72;i++){
 const y=i*.16,z=-i*.46,w=13.4-Math.floor(i/24)*.7
 mk(0,y,z,w,.18,.52,i%2?0xbba891:0xb09d87,.86);mk(0,y+.095,z+.21,w,.022,.08,0x616778,.72)
}
for(const s of [-1,1])for(let k=0;k<6;k++){const sz=-k*5.5-2.5,sy=k*1.92+.9;mk(s*7.1,sy,sz,.75,2.2,5.8,0x9e8c77,.85);mk(s*7.1,sy+1.35,sz+2.6,1.15,.55,1.15,0xc9b59b,.8)}
const topY=11.55,topZ=-35.8
mk(0,topY-.2,topZ-1.5,24,.5,9,0xc9b69c,.82)
for(let i=0;i<8;i++){const cx=-7.7+i*2.2;mesh(new CG(.36,.44,6.4,18),0xe0cba8,cx,topY+3.2,topZ-3.2,{roughness:.72});mk(cx,topY+6.45,topZ-3.2,1.15,.36,1.15,0xd4bc96,.78)}
mk(0,topY+7.05,topZ-3.2,19.4,.95,4.2,0xd1b890,.8)
const ped=mesh(new KG(10.8,2.9,3),0xc29362,0,topY+8.8,topZ-3.2,{roughness:.82});ped.scale.set(1.22,1,.32);ped.rotation.y=pi/6
mesh(new T.CircleGeometry(5.8,32),0xffe296,15,15.5,-54,{emissive:0xffb852,emissiveIntensity:1.5,roughness:1})
const rocky=new T.Group();group.add(rocky)
const rp=(geo,col,px,py,pz)=>{const m=new T.Mesh(geo,new SM({color:col,roughness:.75}));m.position.set(px,py,pz);rocky.add(m);return m}
rp(new BG(.48,.76,.26),0x5a6168,0,1.16,0);rp(new SG(.18,12,10),0x484d54,0,1.76,0)
const armL=rp(new BG(.14,.72,.14),0x5a6168,-.34,1.38,0),armR=rp(new BG(.14,.72,.14),0x5a6168,.34,1.38,0)
const legL=rp(new BG(.17,.78,.17),0x4d545c,-.14,.4,0),legR=rp(new BG(.17,.78,.17),0x4d545c,.14,.4,0)
return {scene,camera,update(t){
 const s=t*params.speed,p=clamp(s/6),climb=ease(clamp(p/.66)),tri=ease(clamp((p-.62)/.24)),idx=climb*71,ry=idx*.16+.12,rz=-idx*.46
 rocky.position.set(0,ry+Math.abs(sin(s*11))*.14*(1-tri)+Math.abs(sin(s*6))*.16*tri,rz);rocky.rotation.y=tri*pi*.85
 const run=sin(s*11)*(1-tri)
 legL.rotation.x=run*.65;legR.rotation.x=-run*.65;armL.rotation.x=-run*.55;armR.rotation.x=run*.55
 armL.rotation.z=tri*2.65;armR.rotation.z=-tri*2.65;armL.position.y=1.38+tri*.38;armR.position.y=1.38+tri*.38
 const orb=tri*1.35;camera.position.set(sin(orb)*6.8+.3*sin(s*4)*(1-tri),ry+2.1+tri*1.8,rz+6.4*cos(orb)+2.2);camera.lookAt(0,ry+1.65+tri*.5,rz-4*(1-tri))
}}
})
c.save()
const sunG=c.createRadialGradient(1480,260,30,1480,260,680);sunG.addColorStop(0,'rgba(255,224,142,.42)');sunG.addColorStop(.5,'rgba(244,166,86,.14)');sunG.addColorStop(1,'rgba(255,200,120,0)')
c.fillStyle=sunG;c.fillRect(0,0,1920,1080)
for(let i=0;i<1400;i++){c.fillStyle=i%2?'rgba(32,26,22,.16)':'rgba(255,244,218,.16)';c.fillRect(rand(i*5+frame)*1920,rand(i*13+frame)*1080,2.5,2.5)}
c.fillStyle='#141820';c.fillRect(0,0,1920,66);c.fillRect(0,1014,1920,66);c.fillStyle='#f4e6c6';c.font='700 22px "Georgia"';c.textAlign='left'
c.fillText('ROCKY · 72 STEPS · 35MM DAWN',84,1054);c.textAlign='right';c.fillStyle='#e5b15c';c.fillText('PHILADELPHIA · 1976',1836,1054);c.restore()
```

### O50 · 安妮·霍尔

```json
{"parts":["brush","paper"],"events":["纽约客单格漫画大面积暖白纸与细黑墨框展开","灵动钢笔线与淡彩勾出厨房逃窜龙虾与斗嘴男女","底部经典衬线手写图说浮现定格曼哈顿喜剧瞬间"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#fcf8ef')
for(let i=0;i<420;i++)dot(rand(i*5)*960,rand(i*11)*540,.9,'#c9bfa640')
frameBox(148,46,664,376,'#1f1c19',2.2)
c.save();c.globalAlpha=phase(.4,2.4);box(164,296,632,114,'#efe3cc');box(588,78,154,146,'#d8e6ee');box(176,126,118,224,'#e4e1d4');c.restore()
path('M176 124H294V352H176ZM176 206H294','#1f1c19',2);line(276,154,276,184,'#1f1c19',3);line(276,226,276,266,'#1f1c19',3)
ps('M308 264H610V352H308Z','#f9f3e6','#1f1c19',2);box(428,220,76,44,'#d9d6cc',4);frameBox(428,220,76,44,'#1f1c19',2)
for(let s=0;s<3;s++){const sy=208-(time*24+s*18)%46;path(`M${446+s*18} ${sy}Q${440+s*18} ${sy-14} ${450+s*18} ${sy-26}`,'#5c575088',1.6)}
frameBox(588,78,154,146,'#1f1c19',2);line(665,78,665,224,'#1f1c19',1.6);line(588,152,742,152,'#1f1c19',1.6)
path('M604 224V156H628V224M638 224V132H660V224M674 224V146H702V224M710 224V168H732V224','#5c697388',1.4)
for(let i=0;i<7;i++)line(164+i*104,352,126+i*116,420,'#1f1c1938',1)
const pan=sin(time*4.5)
local(354,322,0,()=>{
 path('M-18-10L-24 68M12-10L18 68','#1f1c19',3.2);ps('M-30-88Q0-100 28-88L32-6H-32Z','#cbb998','#1f1c19',2.2)
 dot(0,-116,20,'#fcf8ef');ring(0,-116,20,'#1f1c19',2.2);path('M-22-124Q-12-144 8-140Q24-138 20-118','#1f1c19',2.4)
 ring(-7,-116,6,'#1f1c19',2.2);ring(9,-116,6,'#1f1c19',2.2);line(-1,-116,3,-116,'#1f1c19',2);path('M-6-103Q2-99 8-105','#1f1c19',1.8)
 path(`M22 -72L58 -52L94 ${-20+pan*8}`,'#1f1c19',2.4);line(34,-76,124,42+pan*8,'#6e4d2e',3)
 ps(`M114 ${34+pan*8}L136 ${50+pan*8}L120 ${58+pan*8}Z`,'#d4b678','#1f1c19',1.8)
})
local(618,324,0,()=>{
 ps('M-22-6L-28 70H-4L0 8L6 70H30L22-6Z','#d9c49c','#1f1c19',2.2);ps('M-24-86H24L22-6H-22Z','#fcf8ef','#1f1c19',2)
 path('M-18-84H18L16-18H-16Z','#343230');path('M-3-82H3L7-22L0-14L-7-22Z','#b8362e')
 dot(0,-112,18,'#fcf8ef');ring(0,-112,18,'#1f1c19',2.2);path('M-22-118Q-28-86-16-76M22-118Q28-86 18-78','#1f1c19',2.2)
 ps('M-38-124Q0-116 38-124L22-144Q0-150-22-144Z','#4a423a','#1f1c19',2)
 path('M-8-104Q0-96 8-104','#1f1c19',2);path(`M-22 -72L-54 -44L-44 ${-24-pan*6}`,'#1f1c19',2.4)
})
local(496+sin(time*2.8)*42,384+cos(time*5.6)*4,.08*sin(time*6),()=>{
 ps('M-26 0Q-8-14 14-6Q28-2 34 6Q14 14-26 0Z','#cf3a2b','#1f1c19',1.8)
 path('M-22-4L-38-16Q-48-24-38-28Q-30-20-36-14','#cf3a2b',4.5);path('M-22 4L-38 14Q-48 22-36 24','#cf3a2b',4)
 path('M-24-2Q-46-26-62-16M-24 2Q-44-14-58-4','#1f1c19',1.2)
})
c.save();c.globalAlpha=phase(1,2.6);text('“它就在冰箱后面，而且看起来很有主见。”',480,468,20,'#1f1c19','Songti SC',600);text('ANNIE HALL · NEW YORK · 1977',480,502,11,'#6e655a','Georgia',600);c.restore()
```

### O51 · 猎鹿人

```json
{"parts":["brush","paper"],"events":["安德鲁·怀斯干细蛋彩笔触铺开苍白宾州秋空","草黄与灰绿山坡间远谷钢厂烟雾缓缓流动","千根细草迎风轻伏，山脊独鹿剪影定格寂静一枪"]}
```

```js
bg(grad('#c9ccc2','#b2b7aa',255))
for(let i=0;i<260;i++){const sx=rand(i*5)*960,sy=rand(i*9)*245;line(sx,sy,sx+28+rand(i)*40,sy-3+rand(i+2)*6,i%2?'#dfe1d73a':'#8e94872c',1.4)}
hills(226,34,.22,'#7b8478');hills(258,28,.85,'#646e62')
for(let s=0;s<4;s++){const mx=138+s*28;box(mx,220,4,28,'#494f49');for(let p=0;p<5;p++)dot(mx+p*14+time*6%18,214-p*7+sin(time+p)*3,6+p*3.5,'#d4d8cf36')}
path('M-10 294Q260 242 540 288Q770 326 970 264V540H-10Z','#9b8a60')
path('M-10 342Q310 298 635 352Q820 382 970 332V540H-10Z','#7e6d47')
path('M-10 414Q280 378 580 416Q790 442 970 396V540H-10Z','#594b32')
local(726,282,0,()=>{
 path('M-54 14V-34L0-62L54-34V14Z','#5b5044');path('M-60-32L0-66L60-32L54-28L0-58L-54-28Z','#3a322a')
 for(let b=0;b<10;b++)line(-50+b*11,-32,-50+b*11,14,'#3c332b66',1)
 box(-14,-14,16,28,'#2b241e');box(16,-22,16,16,'#3a352e')
 for(let f=0;f<5;f++){const fx=-64-f*32,fy=12+f*7;line(fx,fy,fx+2,fy-18,'#473c30',2.4);line(fx,fy-12,fx-32,fy-5,'#4d4034',1.8);line(fx,fy-5,fx-32,fy+2,'#4d4034',1.8)}
})
local(304,290,0,()=>{
 c.save();c.globalAlpha=phase(.3,2.2)
 line(-16,12,-18,46,'#2f2720',3);line(-8,12,-6,46,'#3a3026',2.8);line(14,10,18,46,'#2f2720',3);line(20,10,26,46,'#3a3026',2.6)
 path('M-22 10Q-14-14 14-10Q26-8 24 12Q6 18-22 10Z','#4a3d2f');path('M14-8L24-36L38-32L34-24L24-22L18 6Z','#3e3226')
 path('M24-36L16-56M24-36L32-58M19-46L10-50M28-48L38-52','#2b221a',1.8);c.restore()
})
const wind=sin(time*1.9)*.5+.5
for(let i=0;i<1400;i++){
 const gx=rand(i*3)*960,gy=308+rand(i*7+13)*236,h=10+((gy-308)/232)*24,ln=(5+wind*11+sin(gx*.02+time*2.6)*4)*(h/22)
 line(gx,gy,gx+ln,gy-h,i%5===0?'#d5c39388':i%3===0?'#4d3f26aa':'#9c885699',.9+rand(i)*.7)
}
hatch('#3b332614',.72,11);noise(2400,'#e8e2cc22');text('THE DEER HUNTER · ONE SHOT · 1978',480,516,12,'#e8dfc6','Georgia',600)
```

### O52 · 克莱默夫妇

```json
{"parts":["brush","paper"],"events":["儿童奶油素描本上的笑脸太阳与蜡笔涂色厨房展开","歪扭天蓝冰箱与平底锅翻面法式吐司热气升腾","比利与爸爸笑脸简笔配童趣箭头标注温情定格"]}
```

```js
bg('#fdf2cf')
for(let i=0;i<1600;i++)dot(rand(i*5)*960,rand(i*13)*540,1.4,i%2?'#e3cf9a48':'#fffaf060')
const cs=(d,col,w=4)=>{for(let k=0;k<3;k++)local((rand(k*7)-.5)*2.8,(rand(k*13)-.5)*2.8,0,()=>path(d,col,w*(.65+k*.2)))}
const cf=(x,y,w,h,col)=>{for(let r=0;r<h;r+=4.5){const j=(rand(r+x)-.5)*14;line(x-5+j,y+r,x+w+5-j,y+r+(rand(r*3)-.5)*5,col,3.6)}}
local(112,96,.08*sin(time*2.2),()=>{
 for(let r=0;r<10;r++){const a=r*pi/5+time*.18;line(cos(a)*46,sin(a)*46,cos(a)*72,sin(a)*72,'#f29b24',4.5)}
 dot(0,0,40,'#ffd23b');cs('M-38 0A38 38 0 1 0 38 0A38 38 0 1 0-38 0','#e68a1e',3.5)
 dot(-13,-8,4,'#33241c');dot(13,-8,4,'#33241c');cs('M-16 8Q0 24 16 8','#33241c',3)
})
cs('M34 446Q480 434 926 448','#8c5d3a',5)
cf(136,192,164,248,'#6fb4c788');cs('M136 442L132 192L298 188L302 442ZM134 278L299 276M268 220V256M270 302V354','#253c59',4)
cf(336,288,308,154,'#c98c5888');cs('M336 442V290H642V442ZM354 316H494V412H354ZM376 340H472V388H376Z','#4d2b1a',4)
cs('M372 286H476L534 268','#2b2524',5)
const flip=sin(time*3.2)*.5+.5
local(424,244-flip*42,flip*pi*.35,()=>{cf(-26,-16,52,32,'#e89c30cc');cs('M-28-18H28V18H-28Z','#7d4517',3.5)})
for(let s=0;s<3;s++){const sy=236-(time*34+s*26)%72;cs(`M${396+s*28} ${sy}Q${384+s*28} ${sy-16} ${398+s*28} ${sy-32}`,'#e36c2e',3.2)}
cf(546,232,42,54,'#d94b4377');cs('M546 286V236L567 216L588 236V286Z','#2d2522',3.5)
const kid=(x,y,sc,col)=>local(x,y,sin(time*2.5+x)*.04,()=>{
 c.scale(sc,sc);cf(-22,-112,44,68,col);cs('M-22-112H22V-44H-22Z','#2b221e',3.5)
 cs('M-12-44L-18 0M12-44L18 0M-22-96L-48-68M22-96L48-116','#2b221e',4)
 dot(0,-138,24,'#ffd8b0');cs('M-24-138A24 24 0 1 0 24-138A24 24 0 1 0-24-138','#2b221e',3.5)
 dot(-8,-142,3.5,'#2b221e');dot(8,-142,3.5,'#2b221e');cs('M-10-128Q0-118 10-128','#c9382e',3)
})
kid(738,442,1.12,'#4b7ec4aa');kid(836,442,.74,'#e35344aa')
c.save();c.globalAlpha=phase(.8,2.6)
cs('M484 128Q458 156 440 186M432 168L440 186L458 176','#c9382e',3.2);text('FRENCH TOAST!',536,118,22,'#c9382e','Comic Sans MS',700)
cs('M742 184Q742 212 738 242M728 228L738 242L750 228','#254c82',3);text('DAD',744,172,22,'#254c82','Comic Sans MS',700)
text('ME',838,274,20,'#3b7a44','Comic Sans MS',700);text('KRAMER vs. KRAMER · 1979',480,506,13,'#5c4530','Georgia',700);c.restore()
```

### O53 · 普通人

```json
{"parts":["brush","paper"],"events":["冷压水彩纸上秋日灰蓝天空与湿画法湖水晕染展开","金黄与锈红枫树林倒映水面并渗出回流花边线","孤舟缓缓划过湖面，留白纸面拉出粼粼水纹"]}
```

```js
bg('#f5ecda')
for(let i=0;i<1100;i++)dot(rand(i*5)*960,rand(i*9)*540,1.2,i%2?'#d6c7a838':'#fffaf055')
const blooms=[[180,108,185,'#6b92b522'],[420,92,215,'#8aa8c220'],[720,118,195,'#5e82a322'],[580,174,170,'#dfb3681e'],[260,186,155,'#d49b5a1a']]
blooms.forEach(([x,y,r,col])=>{shade(x,y,r,col);ink(x,y,r*.78,col)})
hills(248,26,.18,'#6c859648');hills(264,20,.65,'#4d687858')
const maples=[[76,258,74,'#c96f2d'],[156,252,86,'#d99c36'],[244,262,68,'#9e3a28'],[338,256,78,'#cf842e'],[618,254,84,'#b5452b'],[712,248,92,'#dba23b'],[814,258,76,'#9c3525'],[894,252,82,'#c77a2e']]
maples.forEach(([tx,ty,tr,col],i)=>{
 c.save();c.globalAlpha=.46;dot(tx,ty-tr*.45,tr*.65,col);dot(tx-tr*.32,ty-tr*.2,tr*.45,col);dot(tx+tr*.34,ty-tr*.22,tr*.48,col)
 c.globalAlpha=.24;ring(tx,ty-tr*.45,tr*.66,col,3.5);c.restore()
 line(tx,ty+14,tx+sin(i)*4,ty-tr*.6,'#4d3c3088',2.4)
 c.save();c.globalAlpha=.22;box(tx-tr*.5,274,tr,96,grad(col,col+'00',96));c.restore()
})
box(0,268,960,272,grad('#6d8fa866','#3a566e88',272))
for(let i=0;i<14;i++)box(60+rand(i*7)*540+sin(time*1.4+i)*12,282+i*18,160+rand(i*13)*260,3.2,'#f7efdc66',2)
const bx=172+ease(u)*496,by=368+sin(time*1.8)*3
c.save();c.strokeStyle='#faf3e3aa';c.lineWidth=2.6
for(let w=0;w<4;w++){c.beginPath();c.moveTo(bx-68,by+10);c.quadraticCurveTo(bx-140-w*38,by+18+w*11,bx-220-w*52,by+24+w*18);c.stroke()}
c.restore()
local(bx,by,.025*sin(time*1.8),()=>{
 c.save();c.globalAlpha=.24;path('M-76 14H72L52 28H-56Z','#2d3f4d');c.restore()
 path('M-84 4Q0 12 88 2L62 12H-62Z','#593622');path('M-84 4Q0 12 88 2','#2c1a10',1.8)
 const st=sin(time*2.6)
 path(`M${-6+st*6} 4L${-12+st*12} -24L${6+st*12} -22L8 4Z`,'#2d3e4f');dot(st*12,-32,7,'#d9b492');line(st*10,-16,st*28-28,16,'#6e4c32',2.4)
 if(st<.2)ring(st*28-28,16,8+Math.abs(st)*14,'#faf3e399',1.6)
})
for(let i=0;i<18;i++)local((rand(i*5)*960+time*24+sin(time*2+i)*18)%960,(rand(i*11)*360+time*18)%460,time*1.4+i,()=>path('M-6 0Q0-5 6 0Q0 5-6 0Z',i%2?'#c95c2b99':'#d99c3699'))
frameBox(22,20,916,500,'#f5ecda',14);text('ORDINARY PEOPLE · LAKE FOREST · 1980',480,504,12,'#4a5c6b','Georgia',600)
```

### O54 · 烈火战车

```json
{"parts":["brush","paper","extras"],"events":["1924 巴黎奥运四色石印海报赭红烈日升起","苏格兰海滩斜向海浪线与参差套色条纹展开","四位白衣蓝带古典跑者在石版颗粒中齐步奔腾"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#f4dca2');frameBox(24,20,912,500,'#1c2738',3)
c.save();c.beginPath();c.rect(30,26,900,488);c.clip()
const off=2.4
dot(536+off,196-off,148,'#d44428');ring(536-off,196+off,156,'#24497a',3)
for(let i=0;i<8;i++){const yL=316+i*34,yR=212+i*34;path(`M20 ${yL}L940 ${yR}L940 ${yR+16}L20 ${yL+16}Z`,i%2?'#24497a':'#f4dca2');line(20,yL+2,940,yR+2,'#fbf3de',2.4)}
path('M20 402L940 288V520H20Z','#e2b668');for(let k=0;k<4;k++)line(20,418+k*26,940,304+k*26,'#1c273844',2)
const runners=[[110,418,1.18,0],[270,398,1.06,1.4],[420,378,.94,2.8],[556,360,.82,4.2]]
runners.forEach(([x0,y0,sc,ph])=>{
 const px=x0+ease(u)*224,py=y0-ease(u)*28,str=sin(time*6.6+ph),lift=-Math.abs(cos(time*6.6+ph))*8
 c.save();c.globalAlpha=.26;local(px,py+26,0,()=>{c.scale(sc,-sc*.45);path('M-24 0L0-96L26 0Z','#1c2738')});c.restore()
 const ath=(dx,dy,sng,sash,ik,sk)=>local(px+dx,py+dy+lift,-.09,()=>{
  c.scale(sc,sc)
  path(`M-4 -42L${-26+str*32} -14L${-44+str*40} 18`,sk,10);path(`M6 -42L${24-str*32} -12L${14-str*38} 20`,sk,10)
  path(`M-4 -42L${-26+str*32} -14L${-44+str*40} 18`,ik,2.2);path(`M6 -42L${24-str*32} -12L${14-str*38} 20`,ik,2.2)
  ps('M-20-52H22L18-26H-22Z',sng,ik,2.2);ps('M-18-108H20L22-52H-20Z',sng,ik,2.2);path('M-18-106L20-54L10-52L-20-94Z',sash)
  path(`M-16 -96L${-38-str*18} -74L${-22-str*24} -54`,sk,8);path(`M18 -96L${42+str*18} -78L${52+str*14} -98`,sk,8)
  dot(6,-126,15,sk);ring(6,-126,15,ik,2);path('M-8-134Q6-146 18-132Q8-138-6-130Z',ik)
 })
 ath(-off*1.2,off,'#d4442844','#d4442844','#d4442844','#d4442844');ath(0,0,'#fbf3de','#24497a','#1c2738','#e6a973')
})
text('PARIS',154,108,52,'#1c2738','Georgia',800);text('1924',154,174,64,'#d44428','Georgia',800)
line(68,192,240,192,'#24497a',4);text('CHARIOTS OF FIRE',154,218,14,'#1c2738','Helvetica Neue',800)
halftone('#1c273818');noise(2400,'#45341e22');c.restore()
```

### O55 · 甘地传

```json
{"parts":["brush","paper"],"events":["未漂白手纺土布经纬纹理与拉贾斯坦木刻印花边框铺开","靛蓝、茜草红与姜黄莲花纹错位手工盖印成型","中央纺车曼陀罗旋转，下方食盐进军行列步向大海"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#e7d1a4')
for(let x=0;x<960;x+=5)line(x,0,x,540,'#b89a6a22',1)
for(let y=0;y<540;y+=5)line(0,y,960,y,'#fff6dc2c',1)
const off=2.2
frameBox(22,18,916,504,'#1e335c',6);frameBox(34,30,892,480,'#962b26',3)
for(let i=0;i<22;i++){const bx=54+i*40.5+(rand(i*7)-.5)*2.4;for(const by of [44,496]){flower(bx,by,12,6,i%2?'#962b26':'#1e335c','#d99c2b',.3);ring(bx+off,by,11,'#1e191555',1)}}
for(let i=0;i<10;i++)for(const bx of [52,908])flower(bx,86+i*41,12,6,i%2?'#1e335c':'#962b26','#d99c2b',.5)
c.save();c.globalAlpha=.34
for(let r=0;r<3;r++)for(let col=0;col<7;col++){
 const fx=132+col*116+(r%2)*42,fy=118+r*118;if(Math.hypot(fx-480,fy-232)<135)continue
 flower(fx+off,fy-off,28,8,'#d99c2b','#962b26',r*.4);flower(fx,fy,26,8,col%2?'#1e335c':'#962b26','#e7d1a4',r*.4);ring(fx,fy,32,'#1e191555',1.2)
}
c.restore()
local(480,224,0,()=>{
 shade(0,0,152,'#d99c2b44');dot(0,0,126,'#efe0ba');ring(0,0,126,'#1e335c',6);ring(0,0,114,'#962b26',3)
 local(0,0,time*.55,()=>{
  ring(0,0,94,'#1e335c',7);ring(0,0,82,'#962b26',2.2)
  for(let k=0;k<24;k++){const a=k*pi/12;line(cos(a)*20,sin(a)*20,cos(a)*92,sin(a)*92,'#1e335c',2.4);dot(cos(a)*94,sin(a)*94,3.4,'#d99c2b')}
  dot(0,0,22,'#962b26');dot(0,0,11,'#e7d1a4');ring(0,0,22,'#1c1714',2)
 })
 for(const sx of [-1,1])for(const sy of [-1,1])local(sx*128,sy*88,sx*sy*.5,()=>{ps('M0-18Q18-8 12 14Q0 24-12 12Q-16-6 0-18Z','#962b26','#1c1714',1.6);dot(0,2,5,'#d99c2b')})
})
box(76,368,808,96,'#efe0ba');frameBox(76,368,808,96,'#1e335c',3.5)
for(let w=0;w<4;w++)path(`M726 ${402+w*14}Q754 ${392+w*14} 782 ${402+w*14}T838 ${402+w*14}T878 ${402+w*14}`,'#1e335c',2.8)
const mSh=ease(u)*146
for(let i=0;i<9;i++){
 const mx=128+i*58+mSh;if(mx>728)continue
 const lead=i===8,st=sin(time*5+i*.9)
 local(mx,446,0,()=>{
  path('M-11 0L-8-34Q0-40 10-34L12 0Z',lead?'#962b26':'#1e335c');dot(1,-44,7,lead?'#962b26':'#1e335c')
  line(-4,0,-8+st*7,12,'#1c1714',2.6);line(4,0,8-st*7,12,'#1c1714',2.6)
  if(lead||i%3===0)line(12,-52,20+st*4,12,'#5e3d1e',2.4)
 })
}
noise(2400,'#5c412422');text('GANDHI · KHADI BLOCK PRINT · 1982',480,356,12,'#1e335c','Georgia',700)
```

### O56 · 母女情深

```json
{"parts":["brush","paper"],"events":["摊开的复古布面家庭相册与发青奶油色调宝丽来展开","黑白相角固定三十年母女记忆快照与手写年份","右侧宝丽来定格海滩敞篷飞车与浪花在相框内活过来"]}
```

```js
bg('#4f3325')
for(let y=0;y<540;y+=9)line(0,y,960,y,'#38211744',2)
c.save();c.shadowColor='#170d08aa';c.shadowBlur=32;c.shadowOffsetY=12;box(58,34,844,472,'#362218',8);c.restore()
box(74,46,404,448,'#d4c09e',3);box(482,46,404,448,'#d9c6a5',3)
const spG=c.createLinearGradient(452,0,508,0);spG.addColorStop(0,'#2c1e1400');spG.addColorStop(.5,'#1f140dcc');spG.addColorStop(1,'#2c1e1400');box(452,46,56,448,spG)
const pol=(cx,cy,w,h,ang,yr,cap,fn)=>local(cx,cy,ang,()=>{
 c.save();c.shadowColor='#1e140d66';c.shadowBlur=18;c.shadowOffsetY=6;box(-w/2-14,-h/2-14,w+28,h+56,'#f6efe0',3);c.restore()
 for(const sx of [-1,1])for(const sy of [-1,1]){const px=sx*(w/2+15),py=sy<0?-h/2-15:h/2+43;path(`M${px} ${py}L${px-sx*18} ${py}L${px} ${py-sy*18}Z`,'#221c18')}
 c.save();c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();fn();box(-w/2,-h/2,w,h,grad('#f7e4bc26','#1c495736',h));c.restore()
 text(yr+' · '+cap,0,h/2+26,12,'#54473a','Georgia',600)
})
pol(214,174,174,142,-.09,'1958','Houston Porch',()=>{
 box(-90,-75,180,150,grad('#a8c4c2','#e8d6b0',150));box(-90,14,180,62,'#7b9474')
 dot(-16,-24,14,'#d9ad8c');path('M-34 52L-26-8H-4L4 52Z','#b8544b');dot(24,0,10,'#e2b898');path('M12 52L16 12H32L36 52Z','#e3b856')
})
pol(318,366,184,136,.07,'1974','Morning Coffee',()=>{
 box(-95,-72,190,144,grad('#d8c096','#8c7558',144));box(-95,22,190,52,'#6e4d36')
 dot(-28,-16,15,'#d9a882');path('M-48 48L-40 2H-14L-8 48Z','#4a6c73');dot(30,-12,14,'#e3b58f');path('M12 48L18 4H44L50 48Z','#c76444')
 box(-6,18,16,18,'#f4ebda',2);box(14,20,16,16,'#f4ebda',2)
})
pol(686,258,296,246,-.04+sin(time*1.2)*.015,'1983','Galveston Beach',()=>{
 box(-152,-128,304,132,grad('#6ca3ba','#f5deb3',132));shade(72,-74,88,'#fff4c288');dot(72,-74,24,'#fff8dc');box(-152,2,304,54,'#3e7a8c')
 for(let w=0;w<4;w++)box(((time*45+w*72)%340)-170,14+w*11,56,2.5,'#f7f1df99',2)
 bird(-64+u*44,-68,.42,'#2d424f');bird(-26+u*56,-84,.36,'#2d424f');box(-152,52,304,78,grad('#dfc08c','#b59262',78))
 local(-72+ease(u)*142,78+sin(time*12)*1.6,0,()=>{
  const tk=Math.floor(time*12)
  for(let s=0;s<14;s++)dot(-64-rand(s*5+tk)*54,6-rand(s*9+tk)*28,2+rand(s)*4,'#fff9ebaa')
  path('M-68 4V-18L-36-22L18-20L64-14L72 4Z','#b53832');path('M-64-4H68','#f6e8ccaa',2.4)
  line(16,-20,28,-38,'#dceef2',3);dot(-6,-28,9,'#e8be9c');dot(12,-28,9,'#d49b76')
  path(`M-12 -28Q${-38-sin(time*8)*8} -42 ${-58-sin(time*8)*10} -30`,'#f4d678',3.5)
  for(const wx of [-40,42]){dot(wx,8,14,'#1c2429');dot(wx,8,7,'#e8e2d4')}
 })
})
c.save();c.globalAlpha=phase(.6,2.8);text('Terms of Endearment',686,456,20,'#543c2c','Georgia',700);text('THIRTY YEARS · 1983',686,478,10,'#7a5f49','Georgia',600);c.restore()
noise(2400,'#2b1e141c')
```

### O57 · 莫扎特传

```json
{"parts":["brush","paper"],"events":["维也纳金色歌剧院马蹄形包厢与红丝绒幕布逐层点亮","镶金边黑纸洛可可剪影贵族满座，莫扎特在星空舞台挥棒","暗处包厢中披风萨列里侧影凝视，烛光剧场华丽定格"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#22090e');shade(480,224,390,'#d9953832')
const row=(y,h,n)=>{
 for(let i=0;i<n;i++){
  const x=28+i*(904/n),w=(904/n)-10;if(x>246&&x+w<714&&y>142)continue
  box(x,y,w,h,'#4d0f1a',4);frameBox(x,y,w,h,'#d9a848',2.4)
  local(x+w/2,y+h-6,.03*sin(time*1.6+i),()=>{path('M-16 0Q-14-16 0-18Q14-16 16 0Z','#0b090b');dot(0,-28,10,'#0b090b');ring(0,-28,10.5,'#e8bc5c',1.4);dot(-8,-30,5,'#0b090b');dot(8,-30,5,'#0b090b')})
  const fl=.85+.15*sin(time*8+i*1.7);dot(x,y+h*.45,3*fl,'#fff0b5');shade(x,y+h*.45,22*fl,'#ffb84d44')
 }
}
row(44,68,9);row(132,76,9);row(230,82,9)
box(248,144,464,268,'#0a1530');box(256,152,448,252,grad('#08102b','#182e63',252))
for(let i=0;i<64;i++)dot(268+rand(i*5)*424,162+rand(i*9)*168,1.2+(.4+.6*sin(time*3.2+i))*1.8,'#ffe9a8')
local(480,218,0,()=>{
 dot(0,0,34,'#f0c45c');dot(12,-6,28,'#0d1a40')
 path('M-196 98Q-136 52-66 86Q0 48 76 86Q142 54 196 98V162H-196Z','#15254d')
 path('M-196 98Q-136 52-66 86Q0 48 76 86Q142 54 196 98','#e6ba5c88',1.6)
})
frameBox(248,144,464,268,'#e0af4b',8);frameBox(238,134,484,288,'#91651e',2.5)
path('M248 144Q336 186 276 318L248 412Z','#7a1222');path('M712 144Q624 186 684 318L712 412Z','#7a1222')
path('M248 144Q364 196 480 156Q596 196 712 144Z','#8c1528');path('M248 144Q364 196 480 156Q596 196 712 144','#e6b856',2.6)
local(480,68,.02*sin(time*1.5),()=>{
 shade(0,18,96,'#ffd87a55');line(0,-68,0,8,'#e0af4b',3);path('M-56 16Q0 46 56 16L42-6H-42Z','#e0af4b',2)
 for(let c0=-3;c0<=3;c0++)dot(c0*15,8+Math.abs(c0)*3,3.2,'#fff4c2')
})
box(0,412,960,128,'#13070a');line(0,412,960,412,'#d9a848',4)
for(let m=0;m<8;m++){const mx=276+m*58;box(mx-10,438,20,14,'#d9a84888');line(mx,452,mx,496,'#090608',3);if(m!==3)line(mx+8,442,mx+18+sin(time*6+m)*6,418,'#e8be62',1.4)}
const beat=sin(time*5.2)
local(480,452,0,()=>{
 ps('M-26 68L-20 4Q0-8 20 4L26 68Z','#090608','#e6b856',1.6);dot(0,-14,14,'#090608');ring(0,-14,14.5,'#e6b856',1.6)
 path('M-14-16Q-22-2-14 6','#090608',5);path(`M-18 8L-42 ${-14-beat*14}`,'#090608',5);path(`M18 8L46 ${-22+beat*18}`,'#090608',5);line(46,-22+beat*18,84,-52+beat*26,'#fff1bd',2.2)
})
local(858,412,0,()=>{ps('M-64 128L-48-24Q0-46 52-24L68 128Z','#080507','#c9963a88',1.6);dot(-6,-52,20,'#080507');ring(-6,-52,20.5,'#d9a848aa',1.8);path('M-22-56L-32-48L-22-42Z','#080507')})
text('AMADEUS · VIENNA PREMIERE · 1791 / 1984',480,524,11,'#e6bc64','Georgia',700)
```

### O58 · 走出非洲

```json
{"parts":["solid"],"events":["铬黄色双翼机低空掠过东非大裂谷苏打湖面","琥珀色薄雾与裂谷阶地间上百只火烈鸟成片惊起","双翼机优雅侧倾，夕阳薄雾定格肯尼亚飞翔诗意"]}
```

```js
const {BoxGeometry:BG,CylinderGeometry:CG,SphereGeometry:SG,ConeGeometry:KG,MeshStandardMaterial:SM}=T
scene.background=new T.Color(0xeab47c);scene.fog=new T.FogExp2(0xebb986,.032)
key.color.setHex(0xffe0a3);key.intensity=3.4;key.position.set(-14,10,-16)
const wAmb=new T.DirectionalLight(0xffa65c,1.3);wAmb.position.set(12,4,10);scene.add(wAmb)
mesh(new BG(110,.3,140),0x5d9d9a,0,-2.2,-42,{roughness:.24,metalness:.28})
for(const side of [-1,1])for(let i=0;i<7;i++){
 const z=-10-i*14,h=3.2+rand(i*7+side)*4.4,x=side*(24+rand(i)*4)
 mesh(new BG(22,h,16),i%2?0x9e6c45:0x8c5b39,x,-2.2+h/2,z,{roughness:.92});mesh(new BG(22.4,.35,16.4),0xb5864f,x,-2.1+h,z,{roughness:.9})
}
mesh(new T.CircleGeometry(7.6,32),0xffe6a6,-8,7.5,-66,{emissive:0xffb85c,emissiveIntensity:1.4,roughness:1})
const plane=new T.Group();group.add(plane)
const pp=(geo,col,px,py,pz,r=.36,m=.25)=>{const o=new T.Mesh(geo,new SM({color:col,roughness:r,metalness:m}));o.position.set(px,py,pz);plane.add(o);return o}
pp(new BG(.64,.62,3.4),0xf2b922,0,0,0);pp(new KG(.38,1.3,8),0xf2b922,0,0,2.3).rotation.x=pi/2
pp(new BG(.1,.85,.85),0xf2b922,0,.45,2.2);pp(new BG(1.7,.08,.55),0xf2b922,0,.15,2.3)
pp(new BG(5.6,.09,.98),0xf5c22c,0,.68,-.45);pp(new BG(5.2,.09,.92),0xe6af1e,0,-.22,-.32)
for(const sx of [-2.1,-.75,.75,2.1])pp(new CG(.03,.03,.92,6),0x26211c,sx,.23,-.38)
pp(new SG(.17,10,8),0x362820,0,.46,-.45);pp(new SG(.17,10,8),0x362820,0,.46,.32)
const scarf=pp(new BG(.1,.06,.75),0xfaf1dc,.14,.42,-.05)
const prop=new T.Group();prop.position.set(0,0,-1.76);plane.add(prop)
prop.add(new T.Mesh(new BG(1.5,.1,.04),new SM({color:0x2a211a,roughness:.4})))
const birds=[]
for(let i=0;i<150;i++){
 const bg0=new T.Group(),bx=(rand(i*3)-.5)*28,bz=-8-rand(i*7)*44;bg0.position.set(bx,-1.85,bz);group.add(bg0)
 const bm=(geo,col,px,py,pz)=>{const m=new T.Mesh(geo,new SM({color:col,roughness:.6}));m.position.set(px,py,pz);bg0.add(m);return m}
 bm(new SG(.15,8,6),0xe36b82,0,0,0);bm(new CG(.03,.04,.46,6),0xfc8fa4,0,.2,-.22).rotation.x=.55
 birds.push({g:bg0,wL:bm(new BG(.65,.04,.24),0xff9eb0,-.34,.04,0),wR:bm(new BG(.65,.04,.24),0xff9eb0,.34,.04,0),bx,bz,r:rand(i*13)})
}
return {scene,camera,update(t){
 const s=t*params.speed,zF=4-s*5.2
 plane.position.set(sin(s*.9)*1.4,.95+sin(s*1.4)*.24,zF-6.4);plane.rotation.z=-cos(s*.9)*.22;plane.rotation.y=sin(s*.9)*.08
 prop.rotation.z=s*34;scarf.rotation.y=sin(s*12)*.26
 camera.position.set(sin(s*.9)*.7+2.2,2.25+sin(s*.8)*.2,zF+1.6);camera.lookAt(plane.position.x-.5,plane.position.y-.35,plane.position.z-8)
 birds.forEach((b,i)=>{
  const lift=ease(clamp((10-(b.bz-plane.position.z))/14)),fl=sin(s*9.5+i)*.72
  b.g.position.y=-1.85+lift*(1.6+b.r*4.2);b.g.position.x=b.bx+lift*(b.bx>0?1.8:-1.8);b.wL.rotation.z=fl;b.wR.rotation.z=-fl
 })
}}
})
c.save()
const hz=c.createRadialGradient(840,340,60,960,540,1040);hz.addColorStop(0,'rgba(255,224,158,.24)');hz.addColorStop(1,'rgba(72,38,16,.38)')
c.fillStyle=hz;c.fillRect(0,0,1920,1080);c.fillStyle='#1b130d';c.fillRect(0,0,1920,66);c.fillRect(0,1014,1920,66)
c.fillStyle='#f6e6c4';c.font='700 22px "Georgia"';c.textAlign='left';c.fillText('OUT OF AFRICA · GREAT RIFT VALLEY',84,1054)
c.textAlign='right';c.fillStyle='#e5ae54';c.fillText('KENYA · 1985',1836,1054);c.restore()
```

### O59 · 野战排

```json
{"parts":["brush","paper"],"events":["随军速写本留白纸页铺开橄榄绿、土黄与烟灰淡彩","急促有力的钢笔速写线勾出越战丛林与远空直升机","橙红信号烟雾升腾，单膝跪地步兵与密排阴影定格"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#f3e3c2')
for(let i=0;i<1000;i++)dot(rand(i*5)*960,rand(i*11)*540,1.1,i%2?'#c7b08438':'#fff8e644')
frameBox(44,34,872,472,'#4d3e2c',1.8);frameBox(50,40,860,460,'#4d3e2c44',1)
const flY=294-ease(u)*68
c.save();c.globalAlpha=phase(0,2.2)
ink(262,254,154,'#5d6e451e');ink(664,218,168,'#7c7c681c');ink(470,382,186,'#8c734418')
shade(672,flY,134,'#ff6b2448');ink(672,flY-22,86,'#e85a1c22');c.restore()
for(let i=0;i<11;i++){
 const bx=74+i*78+(rand(i*3)-.5)*28;line(bx,468,bx+(rand(i*7)-.5)*36,78+rand(i*5)*92,'#2a3023aa',2.4)
 for(let f=0;f<3;f++){const fy=108+rand(i*9+f)*120,dir=f%2?1:-1;path(`M${bx} ${fy}Q${bx+dir*48} ${fy-18} ${bx+dir*86} ${fy+22}`,'#242a1e88',1.6)}
}
local(736-ease(u)*112,136+sin(time*2.6)*5,-.08,()=>{
 path('M-34 4Q-24-12 8-10L34-4L56-6L62-16L66 2L32 8L-26 12Z','#26241f');line(-4,-10,-4,-20,'#26241f',2.2)
 const rw=42+Math.abs(sin(time*28))*26;line(-rw,-20,rw,-20,'#26241faa',2);line(-16,12,18,12,'#26241f',2);line(-8,8,-8,12,'#26241f',1.8);line(10,8,10,12,'#26241f',1.8)
})
c.save();c.globalAlpha=phase(.3,2.8)
local(378,318,0,()=>{
 path('M-76 134L-62 12Q-20-36 32-12L86 68L52 134Z','#4c593c77')
 for(let k=0;k<2;k++)local((k-.5)*2.2,(k-.5)*1.8,0,()=>{
  ps('M-32-98Q8-154 58-104L68-80Q14-68-42-78Z','#3a4530','#1c1a16',2.6);path('M-22-84Q18-96 54-84','#1c1a16',1.8)
  path('M42-78L52-48L36-40L32-22L-8-30L-18-76','#1c1a16',2.2);line(18,-62,36,-64,'#1c1a16',2.2)
  path('M-36-26L-88-12L-104 86L-44 96','#1c1a16',2.4);path('M-34-26Q8-32 46-8L92 52L68 82L18 46L34 132H-68L-52 38Z','#1c1a16',2.5)
  line(-48,54,116,-16,'#1c1a16',5.5);line(62,8,98,-8,'#1c1a16',3)
 })
 for(let h=0;h<72;h++){const hx=-74+rand(h*5)*158,hy=-14+rand(h*9)*148;line(hx,hy,hx-14,hy+12,'#1e1d1899',1.1)}
})
for(let i=0;i<95;i++){const gx=66+rand(i*7)*828,gy=428+rand(i*13)*64;line(gx,gy,gx+(rand(i)-.5)*16,gy-18-rand(i*3)*38,'#26291eaa',1.4)}
c.restore();text('PLATOON · FIELD SKETCH · 1967 / 1986',480,492,12,'#3b3226','Georgia',700)
```

### O60 · 末代皇帝

```json
{"parts":["brush","paper"],"events":["绢本工笔界画勾出太和殿三重金瓦飞檐与石青斗拱","朱砂宫柱与玉阶御道间明黄绢帘随风拂动展开","丹墀广场上百官伏拜阵列与旭日泥金映照盛典"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#c7b892');box(0,0,960,210,grad('#6c968e','#c8ba94',210))
for(let x=0;x<960;x+=6)line(x,0,x,540,'#e8dab818',1)
for(let y=0;y<540;y+=4)line(0,y,960,y,'#8f7a5216',1)
shade(480,108,162,'#f2ce7455');dot(480,108,58,'#e6bc5e');ring(480,108,60,'#9e7326',1.4)
for(const s of [-1,1]){const px=480+s*336;box(px-96,178,192,86,'#942b1f');frameBox(px-96,178,192,86,'#2b1e16',1.4);ps(`M${px-116} 180Q${px} 122 ${px+116} 180Z`,'#d4a43b','#2b1e16',1.6)}
const tier=(y,hw,h,ed)=>{
 box(480-hw,y,hw*2,h,'#a32c20');box(480-hw,y,hw*2,16,'#1f5c57')
 for(let d=0;d<16;d++)box(480-hw+6+d*(hw*2-12)/16,y+3,8,10,d%2?'#29527a':'#d9a841')
 for(let k=0;k<=8;k++){const cx=480-hw+k*(hw/4);box(cx-4,y+16,8,h-16,'#821f17');line(cx-4,y+16,cx-4,y+h,'#2b1a12',1);if(k<8)frameBox(cx+6,y+22,hw/4-12,h-26,'#e3b554',1.2)}
 ps(`M${480-hw-44} ${y+2}Q${480-hw} ${y-ed*.3} ${480-hw*.55} ${y-ed}H${480+hw*.55}Q${480+hw} ${y-ed*.3} ${480+hw+44} ${y+2}Z`,'#dda836','#2b1e16',1.8)
 for(let r=-16;r<=16;r++){const f=r/16;line(480+f*hw*.55,y-ed,480+f*(hw+36),y+1,'#7d541488',1)}
 line(480-hw*.55,y-ed,480+hw*.55,y-ed,'#f6d67a',3.5)
 for(const m of [-1,1]){dot(480+m*(hw+44),y-2,4,'#1f5c57');dot(480+m*hw*.55,y-ed-3,4,'#d9a434')}
}
tier(108,162,48,44);tier(176,248,66,50)
for(let t0=0;t0<3;t0++){const ty=242+t0*24,tw=280+t0*54;box(480-tw,ty,tw*2,22,'#ebe3ce');frameBox(480-tw,ty,tw*2,22,'#5e5344',1.4);for(let b=0;b<22;b++)line(480-tw+b*(tw/11),ty,480-tw+b*(tw/11),ty+22,'#8f826c66',1)}
ps('M444 242H516L544 334H416Z','#e3d7ba','#5e5344',1.4)
const bil=sin(time*2.2)*16;ps(`M448 242Q${466+bil} 274 440 318L522 318Q${542+bil} 274 512 242Z`,'#e8b22e','#8c5c12',1.6)
local(480,238,0,()=>{ps('M-8 0L-6-18H6L8 0Z','#f2c238','#2b1e16',1.2);dot(0,-23,5,'#f4d4a8');path('M-7-26L0-32L7-26Z','#2b1e16')})
box(0,314,960,226,grad('#d8c8a0','#b5a179',226))
for(let k=-8;k<=8;k++)line(480+k*38,314,480+k*118,540,'#8c7a5855',1)
for(let r=0;r<7;r++)line(0,328+r*32,960,328+r*32,'#8c7a5844',1)
const bowW=phase(.6,3.8)
for(let r=0;r<6;r++){
 const ry=336+r*32,sc=.62+r*.11,bow=ease(clamp(bowW*1.5-r*.14))
 for(let col=0;col<16;col++){
  const cx=480+(col-7.5)*(46+r*6)+(col<8?-24:24);if(Math.abs(cx-480)<56+r*8)continue
  local(cx,ry,0,()=>{c.scale(sc,sc);path(`M-11 0Q0 ${-22+bow*12} 11 0Z`,'#1f324d');dot(0,-20+bow*14,5,'#1c1816');dot(0,-22+bow*14,2,'#b82b24')})
 }
}
bird(156+ease(u)*640,86,.72,'#f7f1de');bird(212+ease(u)*610,112,.58,'#f7f1de')
box(882,58,30,68,'#a32920',2);frameBox(885,61,24,62,'#f4e5c088',1);text('宣',897,86,15,'#f4e5c0','Songti SC',700);text('统',897,112,15,'#f4e5c0','Songti SC',700)
frameBox(16,14,928,512,'#8a6a38',2);text('THE LAST EMPEROR · FORBIDDEN CITY · 1987',480,518,11,'#3d2e1e','Georgia',700)
```

### O61 · 雨人

```json
{"parts":["brush","paper"],"events":["80年代平滑喷枪暮色渐变天空与拉斯维加斯剪影展开","镀铬高光1949别克敞篷车沿粉绿霓虹网格公路疾驰","雷蒙眼中的青色计数标注瞬间算出246根牙签与牌面"]}
```

```js
bg(grad('#120a33','#b83c7c',315))
shade(480,296,300,'#ff7a5266');shade(720,248,180,'#2ae3cf44')
c.save();c.beginPath();c.arc(480,264,88,0,pi*2);c.clip();box(390,174,180,180,grad('#fff099','#ff4f7a',180))
for(let k=0;k<6;k++)box(390,268+k*15,180,3+k*1.3,'#240e42');c.restore()
for(let i=0;i<22;i++){const bx=24+i*44,bh=26+rand(i*5)*76;box(bx,312-bh,34,bh,'#1a103b');if(i%3===0)box(bx+10,312-bh-12,14,12,'#2ef2df66')}
box(0,312,960,228,grad('#170b36','#090517',228))
for(let k=-9;k<=9;k++)line(480+k*36,312,480+k*175,540,'#ff4a9c48',1.4)
for(let r=0;r<10;r++){const p=((r/10)+(time*.45)%1)%1,y=312+p*p*228;line(0,y,960,y,'#2df2de55',1+p*1.6)}
local(256+ease(u)*338,374+sin(time*4)*1.8,0,()=>{
 shade(0,22,124,'#2df2de3a')
 const bg1=c.createLinearGradient(0,-42,0,18);bg1.addColorStop(0,'#fff3cc');bg1.addColorStop(.42,'#e8c484');bg1.addColorStop(.68,'#6c4e5c');bg1.addColorStop(1,'#241438')
 path('M-118 8V-18Q-98-34-56-34L-22-44H42L72-26Q108-22 122-8V8Z',bg1);path('M-118-6H122','#ffffffcc',3)
 for(let p=0;p<4;p++){dot(52+p*13,-14,4,'#18122b');ring(52+p*13,-14,4.2,'#fff7d6',1.6)}
 line(28,-28,44,-54,'#8af7f2',3);dot(-12,-46,11,'#1c1238');dot(16,-44,11,'#1c1238')
 for(const wx of [-68,68]){dot(wx,12,21,'#141024');dot(wx,12,14,'#f5ebd6');dot(wx,12,8,'#7cf2eb')}
 shade(-122,-4,36,'#ff365e88');box(-124,-10,8,12,'#ff4f73',2)
})
const cp=phase(.5,3.8),tp=Math.floor(cp*246)
box(42,36,274,118,'#0a1a2acc',4);frameBox(42,36,274,118,'#4ef7eb',1.4)
text('TOOTHPICKS · SCAN',179,60,11,'#4ef7eb','Menlo',700);text('82 + 82 + 82 = '+String(tp).padStart(3,'0'),179,96,17,'#ffffff','Menlo',700)
for(let i=0;i<24;i++){const tx=64+i*9.6,ty=118+(rand(i*5)-.5)*14;line(tx,ty,tx+12,ty+14,i/24<=cp?'#4ef7eb':'#2a4f5e',1.3)}
box(666,36,252,118,'#0a1a2acc',4);frameBox(666,36,252,118,'#ff5aa4',1.4);text('DECK COUNT · CAESARS',792,60,11,'#ff85bc','Menlo',700)
const cds=[['K',0],['A',1],['10',2],['Q',3]]
cds.forEach(([rk,st],i)=>{
 const on=phase(1+i*.38,1.5+i*.38),cx=707+i*56,sc=st%2?'#ff6b8b':'#4ef7eb'
 c.save();c.globalAlpha=.25+.75*on;box(684+i*56,74,46,62,'#162a3d',4);frameBox(684+i*56,74,46,62,'#4ef7eb',1.2)
 text(rk,cx,98,16,st%2?'#ff6b8b':'#e6fffc','Menlo',700)
 local(cx,118,0,()=>{if(st===1)path('M0-9L8 0L0 9L-8 0Z',sc);else if(st===3)path('M0 8Q-10 0-8-6Q-5-10 0-4Q5-10 8-6Q10 0 0 8Z',sc);else if(st===0)path('M0-9Q9 0 7 5Q4 8 1 5L3 10H-3L-1 5Q-4 8-7 5Q-9 0 0-9Z',sc);else{dot(0,-5,4,sc);dot(-4,1,4,sc);dot(4,1,4,sc);box(-1.5,1,3,8,sc)}})
 c.restore()
})
for(let i=0;i<36;i++)line(56+i*24,492,56+i*24,i%5?500:508,'#4ef7eb88',1.2)
text('RAIN MAN · 246 · 1988',480,478,14,'#7cf9f0','Menlo',700)
```

### O62 · 为黛西小姐开车

```json
{"parts":["brush","paper"],"events":["亚特兰大午后暖阳透过老橡树冠洒满林荫街景","经典鼠尾草绿哈德逊轿车缓缓驶过木廊红砖宅院","霍克与黛西小姐在洛克威尔暖色调笔触中温情同行"]}
```

```js
bg(grad('#f0d8a8','#e8c584',320));shade(746,96,230,'#fff0b577')
hills(348,24,.35,'#98a662');box(0,378,960,162,grad('#7a7262','#595246',162));line(0,378,960,378,'#d4c6a8',5)
local(304,352,0,()=>{
 box(-152,-112,304,112,'#f4ead2');box(78,-178,28,74,'#8f4232');path('M-174-110L0-184L174-110Z','#6e3c2c')
 box(-156,-42,312,12,'#854834');box(-152,-30,304,30,'#7c6c56')
 for(let c0=-3;c0<=3;c0++)box(c0*46-4,-108,8,86,'#fbf5e4')
 for(const wx of [-92,-28,36,96])box(wx-14,-92,28,42,'#4c5c5e');box(-16,-68,32,68,'#633426')
})
local(774,382,0,()=>{
 path('M-22 10Q-14-88-8-164M-8-124Q-92-174-176-166M-4-146Q76-196 146-184','#4d3524',18);path('M-14 6Q-8-88-4-160','#6b4c34',7)
 const bgs=[[-142,-182,76],[-64,-216,88],[24,-228,94],[108,-196,82],[-12,-176,78]]
 bgs.forEach(([bx,by,br])=>{dot(bx,by,br,'#5a733a');dot(bx-14,by-14,br*.74,'#7c9446');dot(bx+18,by+12,br*.55,'#3f5429')})
 for(let i=0;i<34;i++)dot(-190+rand(i*5)*340,-270+rand(i*9)*150,3+3*sin(time*2+i),'#fff0a888')
})
local(262+ease(u)*318,436+sin(time*3.2)*1.2,0,()=>{
 box(-128,12,256,14,'#2b251e66',7)
 const cd='M-136 8V-20Q-124-38-74-38L-42-74H48L84-36Q126-34 140-14V8Z'
 path(cd,'#4a6c64');path(cd,'#243330',2.2);path('M-38-70H46L76-38H-66Z','#6a8f8566');path('M-128-10H132','#f4ead2',3.2)
 path('M-34-66H6V-38H-56Z','#d6dfcf');path('M14-66H44L68-38H14Z','#d6dfcf')
 dot(-16,-48,9,'#f0bf99');path('M-26-54Q-16-66-6-54Z','#8c382c');box(-26,-40,20,14,'#7d3428',4)
 dot(36,-48,9,'#9e6440');path('M26-54Q38-64 48-52Z','#2b363b');box(26,-40,20,14,'#38454a',4)
 for(const wx of [-84,86]){dot(wx,10,22,'#1e2124');dot(wx,10,14,'#f5ebd6');dot(wx,10,8,'#9cb0a8')}
})
for(let i=0;i<680;i++){const bx=rand(i*7)*960,by=rand(i*13)*540;line(bx,by,bx+12,by-6,i%2?'#fff2c420':'#5c3d221c',2.2)}
frameBox(22,20,916,500,'#f4e8ce',10);frameBox(28,26,904,488,'#6e5034',1.8);text('DRIVING MISS DAISY · ATLANTA · 1989',480,502,12,'#3d2e1e','Georgia',700)
```

### O63 · 与狼共舞

```json
{"parts":["brush","paper"],"events":["泛黄皮革野外日记摊开，布浆纸页与墨水手迹显现","左页淡彩与铅笔速写渐显大草原地平线与奔腾野牛","双白袜灰狼在铅笔笔触中步出草坡与邓巴手记共鸣"]}
```

```js
const ps=(d,a,b,w=2)=>{path(d,a);path(d,b,w)}
bg('#6e4e31')
c.save();c.shadowColor='#1f130a99';c.shadowBlur=34;c.shadowOffsetY=14;box(66,34,828,472,'#4a301c',10);c.restore()
box(86,50,392,440,'#f2e2be',3);box(482,50,392,440,'#f5e7c6',3)
const gut=c.createLinearGradient(458,0,502,0);gut.addColorStop(0,'#452d1a00');gut.addColorStop(.5,'#3b2413aa');gut.addColorStop(1,'#452d1a00');box(458,50,44,440,gut)
for(let i=0;i<850;i++)dot(86+rand(i*5)*788,50+rand(i*11)*440,1.1,'#9e7d4b26')
c.save();c.beginPath();c.rect(108,76,348,386);c.clip()
c.save();c.globalAlpha=phase(0,2.4)*.72;ink(276,158,128,'#7c9ea620');ink(296,296,148,'#c99c5222');ink(198,342,118,'#6a7d521e');c.restore()
path('M108 248Q218 228 326 244Q396 254 456 238','#42362a',1.4)
for(let t0=0;t0<3;t0++){const tx=152+t0*34;ps(`M${tx-11} 240L${tx} 216L${tx+11} 240Z`,'#e8d5ab','#42362a',1.3);line(tx-2,216,tx+3,210,'#42362a',1);line(tx+2,216,tx-3,210,'#42362a',1)}
for(let b=0;b<4;b++)local(432-((time*28+b*66)%340),274+sin(time*5+b)*2+b*5,0,()=>{path('M-16 0Q-12-14 4-12Q16-10 14 2Q2 6-16 0Z','#453729aa');line(-10,0,-12,8,'#453729',1.8);line(8,0,10,8,'#453729',1.8)})
local(198+ease(u)*96,368+sin(time*3.2)*2,0,()=>{
 ps('M-44 6Q-28-26 20-20Q44-16 46 6Q14 16-44 6Z','#8a7d6844','#2d251e',2)
 path('M-42 0Q-68 12-74 34Q-56 28-38 10','#2d251e',2);path('M38-14L52-36L60-22L78-18L72-8L52-4L44 8','#2d251e',2);dot(58,-18,2,'#2d251e')
 const st=sin(time*4.5)
 line(-28,6,-34+st*10,42,'#2d251e',3);line(-16,8,-18-st*8,42,'#2d251e',2.8)
 line(24,4,28-st*10,30,'#2d251e',3.2);line(28-st*10,30,30-st*12,42,'#fffaf0',4)
 line(34,4,42+st*10,30,'#2d251e',3.2);line(42+st*10,30,44+st*12,42,'#fffaf0',4)
})
for(let g=0;g<75;g++){const gx=114+rand(g*7)*336,gy=396+rand(g*11)*56;line(gx,gy,gx+6,gy-12,'#45382a77',1)}
c.restore();frameBox(108,76,348,386,'#5c4a3666',1.2);text('Fig. IV — “Two Socks” on the Dakota Plain',282,478,11,'#4d3d2c','Georgia',600)
text('FORT SEDGWICK · 1863',678,108,18,'#2e241b','Georgia',700);line(524,122,832,122,'#5e4b36',1.4)
const notes=['May 14 — The prairie stretches','endless beneath a pale sky.','Today the white-footed wolf','came within twenty paces of','the post. Neither of us ran.','I have begun to hear the','rhythm of the plains itself.']
notes.forEach((ln,i)=>{
 const ly=162+i*34;line(520,ly+8,836,ly+8,'#8f775544',1)
 c.save();c.globalAlpha=phase(.4+i*.32,1.1+i*.32);c.fillStyle='#34281e';c.font='italic 15px "Georgia"';c.textAlign='left';c.fillText(ln,526,ly);c.restore()
})
local(724,426,-.24,()=>{path('M-68 0Q0-22 72 0Q0 18-68 0Z','#6e5a4444');path('M-76 2Q0-16 74-2','#382b20',1.8);for(let k=-5;k<=5;k++)line(k*11,0,k*11-8,-12,'#382b2088',1)})
text('DANCES WITH WOLVES · 1990',678,478,11,'#5e4b36','Georgia',700)
```

### O64 · 沉默的羔羊

```json
{"parts":["brush","paper"],"events":["博物学铜版图版双细框与暗处囚室竖影缓缓浮现","鬼脸天蛾对称双翼以细密点刻与手工淡彩逐笔显影","胸背骷髅斑纹清晰定格，双翼微颤呼应拉丁标本铭文"]}
```

```js
bg('#e7d7b4')
for(let i=0;i<1000;i++)dot(rand(i*5)*960,rand(i*11)*540,1.1,'#947e5628')
c.save();c.globalAlpha=.11*phase(.5,3.2);for(let b=0;b<9;b++)box(96+b*96,0,16,540,'#171512');c.restore()
frameBox(38,28,884,484,'#6e5a3e66',1.4);frameBox(48,38,864,464,'#221c16',2);frameBox(54,44,852,452,'#221c1666',.9)
text('TAB. LXIV',116,74,12,'#2a221a','Georgia',700);text('LEPIDOPTERA · SPHINGIDAE',804,74,11,'#4a3d2e','Georgia',600)
const flap=.055*sin(time*2.6),tA=phase(.6,3)
for(const side of [-1,1])local(480,256,0,()=>{
 c.scale(side,1);local(0,0,flap,()=>{
  const fw='M14-24Q112-142 268-118Q294-110 274-64Q228 4 128 24Q58 32 14 14Z'
  path(fw,'#3a3026')
  c.save();c.globalAlpha=tA;path('M28-18Q114-108 242-96Q216-34 114 8Z','#6e5a38aa');path('M96-74Q178-86 238-74Q198-44 122-32Z','#c49a4e77');c.restore()
  path(fw,'#181410',2.2)
  for(let v=0;v<8;v++)line(22,-10+v*3,168+v*12,-106+v*18,'#181410aa',1.1)
  dot(118,-48,9,'#efe0b8');ring(118,-48,14,'#d9aa5288',2)
  for(let s=0;s<48;s++)dot(42+rand(s*7)*210,-102+rand(s*11)*110,1.2,s%2?'#efe0b877':'#14100d88')
  const hw='M14 18Q124 22 186 78Q174 134 94 144Q36 146 12 78Z'
  path(hw,'#d49f42');path('M28 54Q104 54 156 98Q142 118 96 120Q48 112 24 72Z','#2b221a');path('M22 36Q96 36 168 78','#2b221a',5.5);path(hw,'#181410',2)
 })
})
local(480,256,0,()=>{
 path('M-8-62Q-28-118-56-126','#1c1713',2);path('M8-62Q28-118 56-126','#1c1713',2)
 const ab='M-22 12Q-26 98 0 144Q26 98 22 12Z'
 path(ab,'#c99438');for(let r=0;r<6;r++)box(-18+r*1.5,24+r*18,36-r*3,7,'#211b15',2);box(-6,16,12,120,'#3b4b5488',4);path(ab,'#181410',2)
 path('M-28-54Q0-72 28-54Q34-12 22 16H-22Q-34-12-28-54Z','#211b16')
 path('M-16-38Q0-54 16-38Q18-20 10-12L9-2H-9L-10-12Q-18-20-16-38Z','#efe2c2')
 dot(-6,-30,4.2,'#181410');dot(6,-30,4.2,'#181410');path('M0-24L-2-18H2Z','#181410')
 for(let t0=-2;t0<=2;t0++)line(t0*3,-10,t0*3,-3,'#181410',1.2);dot(0,-58,3,'#c99c42')
})
text('Acherontia styx — Death’s-Head Hawkmoth',480,456,16,'#241c15','Georgia',700);text('THE SILENCE OF THE LAMBS · 1991',480,480,10,'#5e4d3a','Georgia',600)
```

### O65 · 不可饶恕

```json
{"parts":["brush","paper"],"events":["雷明顿金红晚霞厚涂铺开西部平原与孤树坟冢剪影","暮色随镜头沉入冷冽蓝绿雨夜，小镇木屋暖黄窗光亮起","斜雨与粗犷油画厚涂笔触交错，定格西部双调诗意"]}
```

```js
const dusk=ease(phase(1.6,4.8)),sunY=252+dusk*56
bg(grad('#5e1e2c','#e68b3e',330));shade(336,sunY,210,'#ffb85277');dot(336,sunY,56,'#ffe196')
hills(294,28,.35,'#4f2524');path('M-10 342Q240 314 540 346Q780 370 970 332V540H-10Z','#2e1918')
local(232,334,0,()=>{
 path('M-4 4L0-96M0-54Q-34-74-58-68M0-68Q38-96 74-84M-12-86Q-42-118-64-112','#170e0e',6)
 for(let b=0;b<14;b++)dot(-68+rand(b*5)*144,-118+rand(b*9)*58,8+rand(b)*12,'#1b1010')
 path('M46 14Q74 0 102 14Z','#1a0f0f');line(74,10,74,-22,'#170e0e',3.5);line(64,-12,84,-12,'#170e0e',3)
 path('M16 14L20-26Q28-32 36-26L40 14Z','#140c0c');dot(28,-38,8,'#140c0c');line(14,-42,42,-42,'#140c0c',3.2)
})
local(724,344,0,()=>{
 box(-114,-82,228,82,'#261918');box(-118,-98,236,18,'#1c1211');box(-126,-38,252,8,'#140d0d')
 for(let p=0;p<5;p++)box(-112+p*54,-34,5,36,'#140d0d')
 for(const wx of [-84,-34,34,84])box(wx-14,-70,28,26,'#f2b24a');box(-14,-30,28,30,'#e89c38')
})
c.save();c.globalAlpha=dusk*.86
bg(grad('#091b26','#153442',340));box(0,336,960,204,grad('#0b1c26','#060f16',204))
local(232,334,0,()=>{path('M-4 4L0-96M0-54Q-34-74-58-68M0-68Q38-96 74-84','#060e14',6);line(74,10,74,-22,'#060e14',3.5);line(64,-12,84,-12,'#060e14',3)})
local(724,344,0,()=>{box(-114,-82,228,82,'#0a1720');box(-118,-98,236,18,'#071118')});c.restore()
c.save();c.globalAlpha=.35+.65*dusk;shade(724,304,158,'#ffbe4d66')
local(724,344,0,()=>{
 for(const wx of [-84,-34,34,84])box(wx-14,-70,28,26,'#ffd978');box(-14,-30,28,30,'#ffc559')
 for(let k=0;k<18;k++)box(-92+rand(k*5)*184,8+k*9,18+rand(k)*32,2.5,'#ffbf4f44')
});c.restore()
if(dusk>.15){
 c.save();c.globalAlpha=dusk*.55;c.strokeStyle='#a8d8e6';c.lineWidth=1.1;c.beginPath()
 for(let i=0;i<220;i++){const rx=(rand(i*3)*1080-time*95+1080)%1080-60,ry=(rand(i*7+13)*580+time*420)%580-20;c.moveTo(rx,ry);c.lineTo(rx-7,ry+24)}
 c.stroke();c.restore()
}
for(let i=0;i<540;i++)local(rand(i*5)*960,rand(i*9)*540,-.22+rand(i)*.44,()=>box(0,0,14+rand(i+3)*26,3,dusk>.5?(i%2?'#44829422':'#ffcf7518'):(i%2?'#ffbe6b26':'#4d181e24')))
box(0,0,960,36,'#090a0c');box(0,504,960,36,'#090a0c');text('UNFORGIVEN · BIG WHISKEY · 1992',480,527,12,'#e6c382','Georgia',700)
```

### O66 · 辛德勒的名单

```json
{"parts":["brush","paper"],"events":["冷灰高反差黑白克拉科夫石板街巷与粗颗粒胶片展开","深灰大衣人群在迷雾阴影中缓缓穿行，高光微微晕开","全幅唯一一抹深红大衣的小女孩缓步走过，角落烛火微明"]}
```

```js
bg(grad('#9e9f9d','#6d6f70',270));shade(480,124,270,'#ededeb55')
for(const side of [-1,1])for(let j=0;j<5;j++){
 const d=1-j*.16,x=side<0?j*62:960-j*62-128*d,bw=132*d,bh=248*d,by=336-bh
 box(x,by,bw,bh+24,j%2?'#363839':'#444647');line(x,by,x,360,'#1f2021',1.6)
 for(let r=0;r<4;r++)for(let col=0;col<2;col++)box(x+(16+col*48)*d,by+(24+r*48)*d,26*d,32*d,'#1d1f20')
}
box(0,334,960,206,grad('#545657','#252728',206))
for(let i=0;i<90;i++){const cy=342+rand(i*7)*190;box(rand(i*3)*960,cy,10+((cy-342)/190)*26,2.2,i%2?'#c4c6c424':'#14151644')}
const fig=(x,y,sc,coat,hat,ph,kid=false)=>{
 const st=sin(time*3.8+ph)
 local(x,y-Math.abs(st)*2,0,()=>{
  c.scale(sc,sc);dot(0,4,18,'#12131444');line(-5,-26,-8+st*9,2,'#161718',6);line(5,-26,8-st*9,2,'#161718',6)
  if(kid){path('M-16-24L-11-66Q0-72 11-66L17-24Q0-20-16-24Z',coat);path('M-8-65L0-57L8-65Z','#e8e6e2');dot(0,-78,10,'#d4d4d2');path('M-11-80Q0-92 11-80L12-70H-12Z','#2a2b2c')}
  else{path('M-19-20L-16-86Q0-94 16-86L19-20Z',coat);dot(0,-102,11,'#a8aaa8');path('M-15-106Q0-118 15-106Z',hat)}
 })
}
for(let i=0;i<11;i++)fig(((i*94+time*14)%1040)-40,372+sin(i*1.7)*12,.76+rand(i)*.14,i%2?'#2c2e2f':'#3b3d3e','#1c1d1e',i*.8)
shade(480,356,340,'#d9dbd928')
const gX=206+ease(u)*424;shade(gX,396,56,'#cf1d2224');fig(gX,442,1.22,'#c81b22','#242526',0,true)
for(let i=0;i<4;i++){const fx=((i*285-time*22+1200)%1120)-80;if(Math.abs(fx-gX)>=96)fig(fx,514,1.28,'#1b1c1d','#121314',i*1.9)}
const cf=.88+.12*sin(time*7.5)
local(884,468,0,()=>{shade(0,-22,42*cf,'#f0943238');box(-4,-14,8,34,'#d9d7d2',2);path(`M0 -14Q-6 -24 0 ${-34*cf}Q6 -24 0 -14Z`,'#f28b26');path(`M0 -16Q-3 -22 0 ${-28*cf}Q3 -22 0 -16Z`,'#fff1ba')})
for(let i=0;i<3400;i++)box(rand(i*3+frame)*960,rand(i*7+frame)*540,1.8,1.5,i%2?'#0a0a0a36':'#f2f2f02c')
const vig=c.createRadialGradient(480,270,180,480,270,560);vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#090a0bcc')
box(0,0,960,540,vig);box(0,0,960,36,'#08090a');box(0,504,960,36,'#08090a');text('SCHINDLER’S LIST · 1993',480,527,12,'#d4d6d6','Georgia',700)
```
