# Cutroom 精制旗舰动效 · 上篇（IH1–UI3）

本分片存放 Cutroom 原生 10 大材质家族前 5 组（15 款）高精 2.5D/3D 实时源码，与 `references/draw.md` 共享 `shared` / `solid` / `stroke` / `brush` 底座函数。

### IH1 · 陶瓷黑曜工作台

```json
{"parts":["solid"],"project":true,"events":["陶瓷基座与机加工卡槽入画","黑曜算力模组与散热鳍片落槽锁定","朱红信号指示灯与铜线依次点亮"]}
```

```js
scene.background=new T.Color(0xebe6dc)
scene.fog=new T.Fog(0xebe6dc,15,32)
key.intensity=2.6;key.position.set(-4,9,6)
const fill=new T.DirectionalLight(0xd9e8ff,1.1);fill.position.set(6,4,-5);scene.add(fill)
const rim=new T.PointLight(0xff6b38,1.8,14);rim.position.set(2.5,2.2,2.8);scene.add(rim)
// Studio plinth & brushed ceramic deck
slab(0,-.78,0,14,.32,10,.2,0xded8cc,{roughness:.82,metalness:.02})
slab(0,-.44,0,6.8,.42,4.6,.42,0xc8c1b3,{roughness:.58,metalness:.06})
slab(0,-.08,0,6.6,.22,4.4,.38,0xf6f2e8,{roughness:.28,metalness:.04})
// Machined aluminum trim rail
slab(0,.07,0,6.25,.05,4.05,.32,0x8b909a,{roughness:.26,metalness:.78})
// Recessed dark anodized bay + 3 gold contact traces
slab(-.58,.14,0,4.3,.06,3.2,.24,0x14161a,{roughness:.42,metalness:.48})
const traces=[]
for(let i=0;i<3;i++){
 const z=(i-1)*.92
 slab(1.75,.15,z,.75,.025,.06,.01,0xc99648,{roughness:.25,metalness:.85})
 traces.push(slab(1.62,.17,z,.45,.02,.04,.01,0x2a2d34,{roughness:.3,metalness:.5}))
}
// Corner hex screws
for(const sx of [-2.85,2.85])for(const sz of [-1.8,1.8]){
 mesh(new T.CylinderGeometry(.11,.11,.08,6),0x9aa0aa,sx,.12,sz,{roughness:.22,metalness:.88})
}
// Three obsidian compute cartridges + cooling fins
const mods=[]
for(let i=0;i<3;i++){
 const g=new T.Group(),z=(i-1)*.96
 const body=slab(-.58,.34,z,3.85,.24,.76,.14,0x1d2026,{roughness:.28,metalness:.62})
 const cap=slab(-.58,.50,z,3.55,.06,.56,.08,0x2c3038,{roughness:.2,metalness:.75})
 g.add(body,cap)
 for(let j=0;j<13;j++){
  g.add(slab(-2.1+j*.25,.57,z,.07,.045,.42,.015,0x111318,{roughness:.35,metalness:.65}))
 }
 const led=mesh(new T.BoxGeometry(.18,.045,.18),0x2a2422,1.02,.55,z,{roughness:.2,metalness:.2})
 g.add(led)
 group.add(g)
 mods.push({g,led,baseY:0})
}
// Right-side tactile telemetry bank (5 indicators + brushed bezel)
slab(2.28,.16,0,.92,.14,3.1,.18,0x1c1e24,{roughness:.32,metalness:.65})
const bank=[]
for(let i=0;i<5;i++){
 mesh(new T.CylinderGeometry(.15,.16,.07,28),0x7f858f,2.28,.24,i*.52-1.04,{roughness:.24,metalness:.82})
 bank.push(mesh(new T.CylinderGeometry(.09,.09,.09,24),0x222024,2.28,.27,i*.52-1.04,{roughness:.22,metalness:.1}))
}
camera.position.set(5.6,6.8,8.4);camera.lookAt(0,.15,0)
return {scene,camera,update(t){
 const s=t*params.speed
 group.rotation.y=-.58+ease(s/2.2)*.42+sin(s*.45)*.06
 camera.position.set(5.4-ease(s/3)*1.1,6.6-ease(s/3)*.9,8.2-ease(s/3)*1.1)
 camera.lookAt(0,.15,0)
 mods.forEach((m,i)=>{
  const drop=1-ease((s-(.7+i*.68))/.78)
  m.g.position.y=drop*1.65
  const on=s>1.55+i*.68
  m.led.material.emissive.set(on?0xff4d1a:0)
  m.led.material.emissiveIntensity=on?3.4:0
  traces[i].material.emissive.set(on?0xff5c28:0)
  traces[i].material.emissiveIntensity=on?2.4:0
 })
 bank.forEach((b,i)=>{
  const lit=s>2.8+i*.28
  b.material.emissive.set(lit?(i<4?0xff4d1a:0x10b981):0)
  b.material.emissiveIntensity=lit?3.2:0
 })
}}
})
// Crisp studio HUD overlay in 1920x1080 space
const p0=view.project(-2.1,.68,-.96),p1=view.project(2.28,.35,-1.04)
c.save()
c.fillStyle='rgba(20,22,26,.88)';c.fillRect(72,64,296,44)
c.fillStyle='#f4f1ea';c.font='700 22px "Menlo","PingFang SC"';c.textAlign='left';c.fillText('IH1 · BRAUN CERAMIC',92,94)
c.fillStyle='#e84c1e';c.fillRect(72,64,6,44)
if(p0.visible){
 c.strokeStyle='rgba(20,22,26,.55)';c.lineWidth=2;c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p0.x-130,p0.y-88);c.lineTo(p0.x-330,p0.y-88);c.stroke()
 c.fillStyle='#e84c1e';c.beginPath();c.arc(p0.x,p0.y,6,0,pi*2);c.fill()
 c.fillStyle='#15161a';c.font='700 24px "PingFang SC"';c.fillText('计算模组 · 3/3 落槽',p0.x-330,p0.y-102)
}
if(p1.visible){
 c.strokeStyle='rgba(20,22,26,.55)';c.lineWidth=2;c.beginPath();c.moveTo(p1.x,p1.y);c.lineTo(p1.x+110,p1.y-92);c.lineTo(p1.x+320,p1.y-92);c.stroke()
 c.fillStyle='#149a58';c.beginPath();c.arc(p1.x,p1.y,6,0,pi*2);c.fill()
 c.fillStyle='#15161a';c.font='700 24px "Menlo"';c.fillText('SYNC · 98.4%',p1.x+118,p1.y-104)
}
c.restore()
```

### IH2 · 光学玻璃与纯净浅色

```json
{"parts":["solid"],"project":true,"events":["纯净光学舞台与折射核心亮相","三层曲面玻璃镜片依次悬浮展开","光带扫掠折射高光与精密参数定格"]}
```

```js
scene.background=new T.Color(0xf4f6f9)
scene.fog=new T.Fog(0xf4f6f9,16,34)
key.intensity=2.4;key.position.set(-5,8,7)
const cool=new T.DirectionalLight(0x8ec5ff,2.4);cool.position.set(6,3,-4);scene.add(cool)
const under=new T.PointLight(0x3b82f6,2.2,12);under.position.set(0,-1.8,2);scene.add(under)
// Minimal matte pedestal with recessed brushed steel ring
slab(0,-2.0,0,8.2,.24,6.4,.6,0xe8edf3,{roughness:.65,metalness:.05})
mesh(new T.TorusGeometry(1.75,.045,20,72),0x98a4b5,0,-1.84,0,{roughness:.18,metalness:.88}).rotation.x=pi/2
// Precision machined lens core
const coreGroup=new T.Group();group.add(coreGroup)
const core=mesh(new T.OctahedronGeometry(.74,0),0x1d4ed8,0,0,0,{roughness:.12,metalness:.72,emissive:0x102a78,emissiveIntensity:.55})
const ringA=mesh(new T.TorusGeometry(1.08,.035,16,64),0x64748b,0,0,0,{roughness:.16,metalness:.9})
const ringB=mesh(new T.TorusGeometry(1.26,.024,16,64),0x38bdf8,0,0,0,{roughness:.14,metalness:.75})
coreGroup.add(core,ringA,ringB)
// Three physical optical glass plates with brushed corner pins
const plates=[]
for(let i=-1;i<=1;i++){
 const pg=new T.Group()
 const m=new T.MeshPhysicalMaterial({color:i===0?0xdbeeff:0xeef6ff,roughness:.06,metalness:.08,transmission:.62,transparent:true,opacity:.62,ior:1.48,thickness:.4,clearcoat:1,clearcoatRoughness:.05,side:T.DoubleSide})
 const s=new T.Shape(),w=1.85,d=1.85,r=.38
 s.moveTo(-w+r,-d);s.lineTo(w-r,-d);s.quadraticCurveTo(w,-d,w,-d+r);s.lineTo(w,d-r);s.quadraticCurveTo(w,d,w-r,d);s.lineTo(-w+r,d);s.quadraticCurveTo(-w,d,-w,d-r);s.lineTo(-w,-d+r);s.quadraticCurveTo(-w,-d,-w+r,-d)
 const g=new T.ExtrudeGeometry(s,{depth:.16,bevelThickness:.04,bevelSize:.04,bevelSegments:5});g.rotateX(-pi/2)
 const plate=new T.Mesh(g,m);pg.add(plate)
 for(const sx of [-1.45,1.45])for(const sz of [-1.45,1.45]){
  const pin=new T.Mesh(new T.CylinderGeometry(.045,.045,.22,16),new T.MeshStandardMaterial({color:0x94a3b8,metalness:.9,roughness:.18}))
  pin.position.set(sx,.08,sz);pg.add(pin)
 }
 group.add(pg);plates.push(pg)
}
camera.position.set(5.8,3.6,8.8);camera.lookAt(0,0,0)
return {scene,camera,update(t){
 const s=t*params.speed
 group.rotation.y=-.4+s*.32
 key.position.set(6*sin(s*1.1),6,6*cos(s*1.1))
 core.rotation.y=-s*1.2;core.rotation.x=s*.5
 ringA.rotation.x=pi/2+.4*sin(s);ringA.rotation.y=s*.8
 ringB.rotation.x=pi/3;ringB.rotation.z=-s*.7
 const spread=ease((s-1.2)/1.8)
 plates.forEach((p,idx)=>{
  const i=idx-1
  p.position.y=i*(.42+spread*.98)+sin(s*1.6+idx)*.04
  p.rotation.y=spread*i*.16
 })
}}
})
c.save()
c.fillStyle='#0f172a';c.font='800 54px "Helvetica Neue","PingFang SC"';c.textAlign='left';c.fillText('OPTICAL STACK',84,116)
c.fillStyle='#64748b';c.font='600 22px "Menlo"';c.fillText('IOR 1.48 · LAYERED GLASS REFRACTION · 3-AXIS',86,154)
const pt=view.project(1.75,1.15,0)
if(pt.visible){
 c.strokeStyle='#2563eb';c.lineWidth=2;c.beginPath();c.moveTo(pt.x,pt.y);c.lineTo(pt.x+120,pt.y-60);c.lineTo(pt.x+320,pt.y-60);c.stroke()
 c.fillStyle='#2563eb';c.beginPath();c.arc(pt.x,pt.y,6,0,pi*2);c.fill()
 c.fillStyle='#0f172a';c.font='700 24px "PingFang SC"';c.fillText('光学镜组 · 0.06 粗糙度',pt.x+126,pt.y-74)
}
c.restore()
```

### IH3 · 明暗交替视觉节奏

```json
{"parts":["brush"],"events":["浅色陶瓷架构幕建立","钛金属实体遮罩高速擦屏切换","深曜石技术参数幕定格与脉动灯呼应"]}
```

```js
const wipe=phase(1.9,3.15)
const split=960*(1-wipe)
// Left / outgoing Light Ceramic Act
c.save();c.beginPath();c.rect(0,0,split+18,540);c.clip()
bg('#f4f1ea')
grid(48,'rgba(21,22,26,.045)')
box(54,48,852,444,'#faf8f3',18)
c.strokeStyle='#d8d2c5';c.lineWidth=1.5;c.strokeRect(54,48,852,444)
box(88,84,148,30,'#15161a',6);text('ACT 01 · LIGHT',162,104,13,'#f4f1ea','Menlo',700)
text('暖陶瓷浅色叙事幕',296,196,46,'#15161a','PingFang SC',800)
text('高明度建立认知框架，单强调色聚焦核心模块',286,238,18,'#60646e','PingFang SC',500)
for(let i=0;i<3;i++){
 const x=88+i*264,f=phase(.2+i*.28,.85+i*.28)
 box(x,286+24*(1-f),240,164,'#efebe1',12)
 box(x+18,304+24*(1-f),36,6,i===1?'#e84c1e':'#15161a',3)
 text(['01 材质基准','02 核心结构','03 视觉节拍'][i],x+82,344+24*(1-f),18,'#15161a','PingFang SC',700)
 box(x+18,368+24*(1-f),196,8,'#d9d3c6',4)
 box(x+18,386+24*(1-f),144,8,'#d9d3c6',4)
 box(x+18,414+24*(1-f),64,18,i===1?'#e84c1e':'#15161a',9)
}
c.restore()
// Right / incoming Deep Obsidian Act
c.save();c.beginPath();c.rect(split,0,960-split,540);c.clip()
bg('#111318')
grid(48,'rgba(244,241,234,.04)')
box(54,48,852,444,'#181b22',18)
c.strokeStyle='rgba(255,255,255,.09)';c.lineWidth=1.5;c.strokeRect(54,48,852,444)
box(88,84,158,30,'#e84c1e',6);text('ACT 02 · OBSIDIAN',167,104,13,'#fff','Menlo',700)
text('深曜石高反差揭示幕',310,196,46,'#f4f1ea','PingFang SC',800)
text('同家族明暗交替释放情绪峰值，杜绝视觉疲劳',288,238,18,'#9aa3b2','PingFang SC',500)
// Precision telemetry bars on obsidian
const vals=[.42,.68,.94,.81]
for(let i=0;i<4;i++){
 const bx=92+i*198,g=phase(2.7+i*.22,3.7+i*.22),h=126*vals[i]*g
 box(bx,288,176,162,'#111318',12)
 box(bx+20,420-h,136,h,i===2?'#e84c1e':'#2b3140',6)
 text(['GEN-1','GEN-2','GEN-3','PRO'][i],bx+52,316,13,'#8e97a8','Menlo',700)
 text(Math.round(vals[i]*980*g)+'x',bx+128,316,16,i===2?'#ff7043':'#f4f1ea','Menlo',700)
}
c.restore()
// Titanium physical occlusion wipe blade
if(wipe>0.005&&wipe<0.995){
 const blade=grad('#5a6270','#1e222b')
 c.save();c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=32
 box(split-16,0,32,540,blade)
 box(split-2,0,4,540,'#e84c1e')
 c.restore()
}
```

### CN1 · 红纸旋转镂空剪纸

```json
{"parts":["brush","paper"],"events":["宣纸暖底与朱红窗花展开","多层几何极坐标镂空旋转成形","金线纹样与传统节庆印章落定"]}
```

```js
bg('#f4ead5')
// Subtle xuan-paper fibers
many(420,(i,a,b)=>box(a*960,b*540,2+rand(i+5)*10,.9,'rgba(148,112,68,.08)'))
// Double ornamental border frame
c.strokeStyle='#b81d2a';c.lineWidth=3;c.strokeRect(26,26,908,488)
c.strokeStyle='rgba(184,29,42,.38)';c.lineWidth=1.2;c.strokeRect(36,36,888,468)
// Corner cloud brackets
for(const [cx,cy,sx,sy] of [[42,42,1,1],[918,42,-1,1],[42,498,1,-1],[918,498,-1,-1]]){
 local(cx,cy,0,()=>{c.scale(sx,sy);box(0,0,28,4,'#b81d2a');box(0,0,4,28,'#b81d2a');box(10,10,14,3,'#d4a24c');box(10,10,3,14,'#d4a24c')})
}
const open=phase(0,1.9),spin=time*.16,cx=480,cy=270
// Warm backlight halo behind paper-cut medallion
shade(cx,cy,235*open,'#e85a3c44')
// Multi-ring polar paper-cut rosette
local(cx,cy,spin,()=>{
 const R0=186*open
 c.save();c.shadowColor='rgba(92,16,22,.28)';c.shadowBlur=22;c.shadowOffsetY=8
 dot(0,0,R0,'#c41628')
 c.restore()
 // Scalloped outer petals
 many(24,i=>local(0,0,i*pi*2/24,()=>{
  dot(0,-R0*.96,17*open,'#c41628')
  dot(0,-R0*.94,7*open,'#f4ead5')
 }))
 // Mid-ring carved teardrop cutouts
 many(12,i=>local(0,0,i*pi*2/12,()=>{
  c.fillStyle='#f4ead5'
  c.beginPath();c.moveTo(0,-R0*.78);c.quadraticCurveTo(22*open,-R0*.56,0,-R0*.38);c.quadraticCurveTo(-22*open,-R0*.56,0,-R0*.78);c.fill()
  dot(0,-R0*.58,6*open,'#c41628')
  ring(0,-R0*.58,11*open,'#e7be67',1.4)
 }))
 // Inner lotus lace
 ring(0,0,R0*.82,'#e7be67',2.2)
 ring(0,0,R0*.36,'#f4ead5',3)
 many(8,i=>local(0,0,i*pi*2/8+pi/8,()=>{
  c.fillStyle='#f4ead5';c.beginPath();c.ellipse(0,-R0*.22,7*open,18*open,0,0,pi*2);c.fill()
 }))
 dot(0,0,R0*.16,'#b31222')
 dot(0,0,R0*.07,'#f2cd72')
})
// Editorial title & vermilion seal
const titleIn=phase(1.6,2.8)
c.globalAlpha=titleIn
text('岁 朝 窗 花',162,256,34,'#8f111f','Songti SC',800)
text('PAPER CUT · 东方镂空工艺',162,292,12,'#7c5a3c','Menlo',600)
text('锦 绣 华 章',798,256,34,'#8f111f','Songti SC',800)
box(774,282,48,48,'#b81d2a',4)
c.strokeStyle='#f4ead5';c.lineWidth=1.5;c.strokeRect(778,286,40,40)
text('国风',798,312,15,'#f4ead5','Songti SC',700)
c.globalAlpha=1
```

### CN2 · 宣纸水墨飞白留白

```json
{"parts":["brush"],"events":["宣纸肌理与淡墨远山晕染展开","焦墨飞白笔锋破空掠过留白","孤舟飞鸟与朱红闲章落款定格"]}
```

```js
bg(grad('#f5efe2','#e7dec9'))
many(520,(i,a,b)=>box(a*960,b*540,3+rand(i)*14,1,'rgba(120,98,70,.065)'))
// Soft misty mountain washes (3 depth planes)
const m1=phase(0,2.2),m2=phase(.6,2.8),m3=phase(1.2,3.4)
const drawPeak=(yBase,amp,seed,alpha,col,prog)=>{
 c.save();c.globalAlpha=alpha*prog
 c.beginPath();c.moveTo(-20,560)
 for(let x=-20;x<=980;x+=8){
  const n=sin(x*.006+seed)*amp+sin(x*.019+seed*2)*amp*.38+cos(x*.041+seed)*amp*.14
  c.lineTo(x,yBase-Math.abs(n))
 }
 c.lineTo(980,560);c.closePath()
 const g=c.createLinearGradient(0,yBase-amp*1.4,0,540)
 g.addColorStop(0,col);g.addColorStop(.68,col.slice(0,7)+'38');g.addColorStop(1,'rgba(245,239,226,0)')
 c.fillStyle=g;c.fill();c.restore()
}
drawPeak(330,115,1.2,.42,'#343942',m1)
drawPeak(388,92,3.7,.68,'#22262e',m2)
drawPeak(455,68,6.1,.92,'#15181d',m3)
// Flying-white calligraphic brush sweep across upper void
const sw=phase(1.1,3.3)
c.save()
for(let k=0;k<7;k++){
 const f=clamp(sw*1.15-k*.04)
 c.strokeStyle=`rgba(20,22,26,${.82-k*.09})`
 c.lineWidth=14-k*1.6;c.lineCap='round'
 c.beginPath()
 for(let s=0;s<=40*f;s++){
  const p=s/40,x=140+p*640,y=188-sin(p*pi)*56+k*3.2+sin(p*11+k)*2.5
  if(s===0)c.moveTo(x,y);else c.lineTo(x,y)
 }
 c.stroke()
}
c.restore()
// Distant skiff & cranes gliding across mist
const bx=220+u*280,by=418+sin(time*2)*3
c.globalAlpha=phase(1.8,3.2)
path(`M${bx-46} ${by}Q${bx} ${by+16} ${bx+52} ${by-2}L${bx+34} ${by+9}H${bx-32}Z`,'#1a1d22')
line(bx-6,by-2,bx-2,by-22,'#1a1d22',2.5)
for(let b=0;b<3;b++){
 const gx=430+b*46+u*150,gy=132+b*18+sin(time*4+b)*5
 path(`M${gx-14} ${gy}Q${gx-5} ${gy-8} ${gx} ${gy}Q${gx+6} ${gy-8} ${gx+14} ${gy}`,'#1e2229',2)
}
// Vertical poem & red seal
const seal=phase(2.8,4.0)
c.globalAlpha=seal
const verse='山光悦鸟性'
Array.from(verse).forEach((ch,i)=>text(ch,838,118+i*42,30,'#1b1d21','Songti SC',700))
box(822,334,32,48,'#b52026',3)
text('墨',838,354,14,'#f5efe2','Songti SC',700)
text('韵',838,373,14,'#f5efe2','Songti SC',700)
c.globalAlpha=1
```

### CN3 · 敦煌矿物青花皮影

```json
{"parts":["brush"],"events":["暖金背光幕布与敦煌飞天藻井点亮","青金朱砂皮影关节剪影入场起舞","丝路星轨与矿物金边纹饰收束"]}
```

```js
// Backlit silk shadow-puppet screen (warm mineral ochre + deep lapis border)
bg('#172238')
const screenG=c.createRadialGradient(480,260,30,480,260,440)
screenG.addColorStop(0,'#f6dfb0');screenG.addColorStop(.68,'#d69b4e');screenG.addColorStop(1,'#5e2c18')
box(56,42,848,456,screenG,14)
// Dunhuang ceiling mandala halo behind puppet
const halo=phase(0,1.8)
local(480,224,time*.12,()=>{
 ring(0,0,152*halo,'rgba(148,54,28,.45)',2)
 ring(0,0,122*halo,'rgba(32,78,132,.52)',3)
 many(16,i=>local(0,0,i*pi*2/16,()=>{
  path(`M0 ${-122*halo}L${8*halo} ${-148*halo}L0 ${-154*halo}L${-8*halo} ${-148*halo}Z`,'rgba(182,66,34,.55)')
 }))
})
// Flowing mineral ribbons (lapis blue + cinnabar + malachite green)
const drawRibbon=(col,yOff,amp,ph)=>{
 c.beginPath()
 for(let x=96;x<=864;x+=10){
  const y=yOff+sin(x*.015+time*2.2+ph)*amp
  if(x===96)c.moveTo(x,y);else c.lineTo(x,y)
 }
 c.strokeStyle=col;c.lineWidth=11;c.lineCap='round';c.stroke()
 c.strokeStyle='#f7d88a';c.lineWidth=1.8;c.stroke()
}
c.globalAlpha=.86
drawRibbon('#1f5f99',290,34,0)
drawRibbon('#b83426',250,28,1.7)
drawRibbon('#2f7d67',332,24,3.1)
c.globalAlpha=1
// Articulated shadow-puppet figure with brass joint pins
const px=480+sin(time*1.3)*56,py=256+cos(time*2.1)*12
local(px,py,sin(time*1.5)*.08,()=>{
 // Torso & ornate layered robe
 path('M-22 -24L22 -24L44 74L-44 74Z','#19253b')
 path('M-18 -18L18 -18L34 62L-34 62Z','#b83426')
 // Decorative gold filigree on robe
 line(-24,18,24,18,'#f3c969',2.5);line(-30,44,30,44,'#2f7d67',3)
 // Head + Dunhuang halo crown
 dot(0,-54,20,'#1b2230')
 path('M-24 -64Q0 -102 24 -64L16 -54H-16Z','#d99b38')
 dot(0,-82,6,'#b83426')
 // Articulated left & right arms with brass rivets
 const aL=-.6+.5*sin(time*2.6),aR=.6-.5*cos(time*2.4)
 local(-22,-14,aL,()=>{box(-42,-6,42,12,'#19253b',6);dot(0,0,4,'#f3c969');local(-40,0,aL*.6,()=>{box(-34,-5,34,10,'#b83426',5);dot(0,0,3.5,'#f3c969')})})
 local(22,-14,aR,()=>{box(0,-6,42,12,'#19253b',6);dot(0,0,4,'#f3c969');local(40,0,aR*.6,()=>{box(0,-5,34,10,'#b83426',5);dot(0,0,3.5,'#f3c969')})})
 // Puppeteer control rods
 line(-62,18,-78,240,'rgba(24,20,16,.48)',2)
 line(62,18,86,240,'rgba(24,20,16,.48)',2)
})
// Ornate lapis theater frame
c.strokeStyle='#d9a441';c.lineWidth=3.5;c.strokeRect(56,42,848,456)
box(324,458,312,42,'#172238',6);c.strokeStyle='#d9a441';c.lineWidth=1.5;c.strokeRect(324,458,312,42)
text('敦煌矿物 · 关节皮影剧场',480,486,18,'#f6dfb0','Songti SC',700)
```

### EI1 · 暖纸钢笔排线世界

```json
{"parts":["brush"],"events":["档案暖纸与双栏版式框架展开","钢笔建筑线稿与手工排线阴影生成","朱红批注下划线与核心论点定格"]}
```

```js
bg('#f8f4ea')
many(500,(i,a,b)=>box(a*960,b*540,2+rand(i)*8,.8,'rgba(92,76,54,.06)'))
// Double editorial frame
c.strokeStyle='#1c1b18';c.lineWidth=2;c.strokeRect(42,38,876,464)
line(42,92,918,92,'#1c1b18',1.2)
text('ESSAY · ISSUE 04',124,72,14,'#1c1b18','Menlo',700)
text('EDITORIAL INK & PAPER',812,72,13,'#6b655a','Menlo',600)
// Left column: architectural pen-hatched cube & sphere illustration
const draw=phase(0,2.6)
c.save();c.beginPath();c.rect(68,116,420,360);c.clip()
box(68,116,420,360,'#fbf8f0',4);c.strokeStyle='#1c1b18';c.lineWidth=1.2;c.strokeRect(68,116,420,360)
// Isometric engraved monolith with hand-hatched right face
const cx=278,cy=296
c.strokeStyle='#1c1b18';c.lineWidth=2.4
path(`M${cx} ${cy-116}L${cx+118} ${cy-56}L${cx} ${cy+4}L${cx-118} ${cy-56}Z`,'#1c1b18',2.4)
path(`M${cx-118} ${cy-56}V${cy+84}L${cx} ${cy+144}V${cy+4}`,'#1c1b18',2.4)
path(`M${cx+118} ${cy-56}V${cy+84}L${cx} ${cy+144}`,'#1c1b18',2.4)
// Fine diagonal pen hatching on shaded right face
const nHatch=Math.floor(24*draw)
for(let i=0;i<nHatch;i++){
 const f=i/24,x0=cx+f*118,y0=cy+4-f*60,y1=y0+136
 line(x0,y0,x0,y1,'rgba(28,27,24,.72)',1.1)
}
// Cross-hatching on ground shadow
for(let i=0;i<Math.floor(18*draw);i++){
 line(cx+118+i*5,cy+84-i*1.5,cx+60+i*6,cy+136-i*1.2,'rgba(28,27,24,.35)',1)
}
// Signal vermilion focal ring orbiting top vertex
const ringF=phase(1.6,3.1)
ring(cx,cy-56,48*ringF,'#d94126',2.8)
dot(cx+cos(time*2)*48*ringF,cy-56+sin(time*2)*48*ringF,5.5,'#d94126')
c.restore()
// Right column: crisp editorial thesis + animated red underline + ink notes
const tx=phase(.8,2.4)
c.globalAlpha=tx
c.textAlign='left'
c.fillStyle='#1c1b18';c.font='800 40px "Songti SC","PingFang SC"'
c.fillText('先讲透因果',522,184)
c.fillText('再谈视觉质感',522,238)
const uLine=phase(1.8,3.2)
line(522,252,522+240*uLine,252,'#d94126',4)
c.fillStyle='#4a463f';c.font='500 17px "PingFang SC"'
c.fillText('· 暖白档案纸降低高亮度眩光疲劳',522,304)
c.fillText('· 单一朱红笔触锁定论点转折点',522,338)
c.fillText('· 钢笔排线承载结构景深与手温感',522,372)
box(522,412,172,38,'#1c1b18',4)
c.fillStyle='#f8f4ea';c.font='700 15px "Menlo"';c.textAlign='center';c.fillText('READ THESIS →',608,436)
c.globalAlpha=1
```

### EI2 · 双遍笔尖跟随白板

```json
{"parts":["stroke"],"events":["暖白板面与双遍手绘标题落笔","黑红马克笔尖实时跟随绘制因果框图","重点红圈批注与结论箭头收尾"]}
```

```js
bg('#fbfaf7')
// Subtle dry-erase board frame & bottom marker tray
c.strokeStyle='#dedad0';c.lineWidth=3;c.strokeRect(26,24,908,482)
box(320,504,320,16,'#d8d4ca',4);box(356,498,58,8,'#1b1b1b',3);box(426,498,58,8,'#e5432b',3)
// Faint dot grid on whiteboard
for(let x=64;x<900;x+=36)for(let y=60;y<470;y+=36)dot(x,y,1,'rgba(27,27,27,.08)')
// Title + double-pass red underline
text('双遍笔尖跟随 · 因果推导板书',480,86,32,'#1b1b1b','PingFang SC',800)
stroke('M244 102Q480 96 716 104',phase(.1,.9),'#e5432b',4,false)
// Node 1: Input box (double-pass stroke)
const p1=phase(.4,1.6)
stroke('M92 192L284 188L288 318L90 322Z',p1,'#1b1b1b',4,p1>0&&p1<1)
stroke('M96 196L280 193L283 314L95 317Z',clamp(p1*1.1-.1),'rgba(27,27,27,.45)',2,false)
c.globalAlpha=phase(1.0,1.6);text('输入变量',188,248,22,'#1b1b1b','PingFang SC',700);text('RAW SIGNAL',188,280,13,'#6b6b6b','Menlo',600);c.globalAlpha=1
// Curved arrow 1 -> 2
const a1=phase(1.5,2.3)
stroke('M294 252Q344 224 388 252M374 238L392 252L372 264',a1,'#e5432b',4.5,a1>0&&a1<1)
// Node 2: Mechanism circle
const p2=phase(2.1,3.3)
stroke('M482 174C542 170 580 210 578 258C576 312 536 346 480 344C422 342 388 304 390 254C392 204 430 176 482 174',p2,'#1b1b1b',4.2,p2>0&&p2<1)
c.globalAlpha=phase(2.6,3.3);text('核心机制',484,250,24,'#1b1b1b','PingFang SC',800);text('TRANSFORM',484,282,13,'#e5432b','Menlo',700);c.globalAlpha=1
// Curved arrow 2 -> 3
const a2=phase(3.2,3.9)
stroke('M586 254Q634 282 676 252M660 242L680 252L664 268',a2,'#e5432b',4.5,a2>0&&a2<1)
// Node 3: Result box + red highlight highlight wash
const p3=phase(3.7,4.7)
c.globalAlpha=phase(4.2,4.9)*.22;box(688,188,184,132,'#e5432b',10);c.globalAlpha=1
stroke('M688 188L872 190L870 320L686 318Z',p3,'#1b1b1b',4,p3>0&&p3<1)
c.globalAlpha=phase(4.1,4.8);text('可见结果',780,248,24,'#b91c1c','PingFang SC',800);text('VERIFIED',780,280,13,'#1b1b1b','Menlo',700);c.globalAlpha=1
// Bottom annotation note
const note=phase(4.4,5.2)
stroke('M160 404Q480 442 786 382',note,'#e5432b',3,note>0&&note<1)
c.globalAlpha=note;text('笔尖先画路径再显文字，静音也可读懂因果',480,456,18,'#444','PingFang SC',600);c.globalAlpha=1
```

### EI3 · 搪瓷实物简报墙

```json
{"parts":["brush"],"events":["冷灰搪瓷磁力板墙与轨道展开","三张对比简报卡依次磁吸上墙","红线连结证据与优胜结论盖章"]}
```

```js
bg('#e4e7ec')
// Enamel wall panel grid seams + metallic top rail
for(let x=0;x<=960;x+=192)line(x,0,x,540,'rgba(30,41,59,.07)',1.5)
for(let y=0;y<=540;y+=180)line(0,y,960,y,'rgba(30,41,59,.07)',1.5)
box(0,0,960,52,'#242933')
text('ENAMEL BRIEFING WALL · 方案对比证据墙',248,33,17,'#f1f5f9','PingFang SC',700)
box(792,14,134,24,'#e84c1e',4);text('LIVE AUDIT',859,31,12,'#fff','Menlo',700)
// Three physical magnetic briefing cards
const cards=[
 {x:64,y:106,rot:-.025,tag:'PLAN A',title:'传统串行',metric:'420 ms',bar:.42,hi:false},
 {x:356,y:96,rot:.012,tag:'PLAN B',title:'异步缓存',metric:'185 ms',bar:.68,hi:false},
 {x:648,y:102,rot:-.018,tag:'PLAN C',title:'零拷贝并行',metric:'48 ms',bar:.96,hi:true},
]
const pins=[]
cards.forEach((d,i)=>{
 const f=phase(.2+i*.55,1.25+i*.55)
 const cy=d.y+48*(1-f)
 pins.push([d.x+124,cy+18])
 local(d.x+124,cy+166,d.rot*f,()=>{
  c.save();c.shadowColor='rgba(15,23,42,.22)';c.shadowBlur=24;c.shadowOffsetY=10
  box(-124,-166,248,332,'#fdfcf8',8)
  c.restore()
  box(-124,-166,248,46,d.hi?'#149a58':'#1f2430',[8,8,0,0])
  text(d.tag,-62,-136,13,'#fff','Menlo',700)
  // Magnetic pin
  dot(0,-148,9,d.hi?'#e84c1e':'#64748b');dot(-2,-151,3,'#ffffff88')
  text(d.title,0,-84,26,'#15161a','PingFang SC',800)
  text(d.metric,0,-30,36,d.hi?'#149a58':'#334155','Menlo',800)
  box(-92,12,184,14,'#e5e7eb',7)
  box(-92,12,184*d.bar*f,14,d.hi?'#149a58':'#475569',7)
  box(-92,52,156,8,'#cbd5e1',4)
  box(-92,72,122,8,'#cbd5e1',4)
  if(d.hi){
   const st=phase(3.2,4.0)
   c.save();c.globalAlpha=st;c.rotate(-.12)
   c.strokeStyle='#e84c1e';c.lineWidth=3;c.strokeRect(-72,96,144,40)
   text('推荐方案',0,122,20,'#e84c1e','PingFang SC',800)
   c.restore()
  }
 })
})
// Tensioned red investigation cord linking magnetic pins
const cord=phase(2.1,3.3)
c.save();c.strokeStyle='#e84c1e';c.lineWidth=2.6
if(cord>0){
 c.beginPath();c.moveTo(pins[0][0],pins[0][1])
 const pA=clamp(cord*2),pB=clamp(cord*2-1)
 c.quadraticCurveTo(310,160,pins[0][0]+(pins[1][0]-pins[0][0])*pA,pins[0][1]+(pins[1][1]-pins[0][1])*pA)
 if(pB>0)c.quadraticCurveTo(600,152,pins[1][0]+(pins[2][0]-pins[1][0])*pB,pins[1][1]+(pins[2][1]-pins[1][1])*pB)
 c.stroke()
}
c.restore()
```

### CC1 · 斜切网点翻页漫画

```json
{"parts":["brush"],"events":["新闻纸漫画分格与半调网点展开","斜切动作框速度线爆发冲击","红黄高反差反转大标题砸落"]}
```

```js
bg('#f4ecd6')
// Newsprint halftone backdrop
many(36,i=>many(20,j=>dot(i*28,j*28,1.8+sin(i*.3+j*.2)*.8,'rgba(20,20,20,.085)')))
// Slanted 3-panel comic page layout
const p1=phase(0,.9),p2=phase(.7,1.6),p3=phase(1.5,2.6)
const panel=(pts,fill,prog)=>{
 c.save();c.globalAlpha=prog
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 c.fillStyle=fill;c.fill();c.lineWidth=6;c.strokeStyle='#141414';c.stroke();c.restore()
}
// Left vertical tension panel
panel([[36,36],[316,36],[262,504],[36,504]],'#1e3a5f',p1)
c.save();c.beginPath();c.moveTo(36,36);c.lineTo(316,36);c.lineTo(262,504);c.lineTo(36,504);c.closePath();c.clip()
burst(155,270,28,36,240,'rgba(255,255,255,.16)',3,time*.2)
box(76,120,148,260,'#141414',12);box(92,142,116,180,'#f6c23e',6)
text('01',150,248,62,'#141414','Helvetica Neue',900)
c.restore()
// Center hero diagonal impact panel
panel([[336,36],[690,36],[636,504],[282,504]],'#e63928',p2)
c.save();c.beginPath();c.moveTo(336,36);c.lineTo(690,36);c.lineTo(636,504);c.lineTo(282,504);c.closePath();c.clip()
// Radial comic speed lines
burst(490,268,42,72,260,'rgba(255,244,214,.32)',4,-time*.35)
// Action burst star behind headline
local(490,268,sin(time*4)*.04,()=>{
 const s=phase(1.1,2.1)*(1+.04*sin(time*8))
 c.scale(s,s)
 c.beginPath()
 for(let i=0;i<20;i++){
  const r=i%2?152:96,a=i*pi/10
  i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)
 }
 c.closePath();c.fillStyle='#f6c23e';c.fill();c.lineWidth=6;c.strokeStyle='#141414';c.stroke()
 text('反转!',0,18,64,'#141414','PingFang SC',900)
})
c.restore()
// Right top & bottom beat panels
panel([[710,36],[924,36],[924,254],[684,254]],'#f6c23e',p3)
text('BOOM',806,162,40,'#141414','Helvetica Neue',900)
panel([[680,274],[924,274],[924,504],[656,504]],'#141414',p3)
text('NEXT →',798,396,34,'#f4ecd6','Helvetica Neue',900)
// Bottom caption ribbon
const cap=phase(2.4,3.4)
local(480,468,-.02,()=>{c.globalAlpha=cap;box(-210,-26,420,52,'#141414');box(-204,-20,408,40,'#f4ecd6');text('斜切网点 · 英雄漫画高能翻页',0,7,20,'#141414','PingFang SC',800);c.globalAlpha=1})
```

### CC2 · 12帧手绘线条沸腾

```json
{"parts":["brush"],"events":["12fps 限帧暖纸画桌展开","炭笔线稿角色与咖啡杯逐帧沸腾呼吸","手作标注与情感气泡温暖收尾"]}
```

```js
// Quantize clock to authentic 12fps cel animation step
const step12=Math.floor(time*12)
const jit=(seed,amp=2.6)=>((sin(seed*19.3+step12*7.13)*43758.5)%1)*amp
bg('#f6efe2')
many(460,(i,a,b)=>box(a*960,b*540,2+rand(i)*9,1,'rgba(130,104,76,.07)'))
// Hand-drawn wobbly rectangle helper
const wobBox=(x,y,w,h,fill,ink='#231f20',lw=3)=>{
 c.beginPath()
 c.moveTo(x+jit(1),y+jit(2))
 c.lineTo(x+w+jit(3),y+jit(4))
 c.lineTo(x+w+jit(5),y+h+jit(6))
 c.lineTo(x+jit(7),y+h+jit(8))
 c.closePath()
 if(fill){c.fillStyle=fill;c.fill()}
 c.strokeStyle=ink;c.lineWidth=lw;c.lineJoin='round';c.stroke()
}
// Framed animation cel sheet with peg holes at top
wobBox(108,58,744,424,'#fffdf8','#231f20',3.5)
for(const px of [330,480,630]){box(px-18,70,36,9,'#d8cfc0',4)}
// Warm gouache color wash behind subject
c.save();c.globalAlpha=.82
dot(480+jit(11,3),288+jit(12,3),122,'#fde4b8')
dot(362+jit(13,3),318+jit(14,3),64,'#f7c5b4')
dot(598+jit(15,3),264+jit(16,3),56,'#c5e3d8')
c.restore()
// Boiling-line hand-drawn lamp + notebook + steaming mug scene
// Desk line
line(168,376+jit(20,1.5),792,376+jit(21,1.5),'#231f20',3.5)
// Expressive hand-drawn mug with rising boiling steam
wobBox(426,282,108,94,'#e86f51','#231f20',3.5)
c.beginPath();c.arc(534,326,26+jit(22,1.5),-pi/2,pi/2);c.strokeStyle='#231f20';c.lineWidth=3.5;c.stroke()
for(let s=0;s<3;s++){
 c.beginPath()
 for(let k=0;k<=12;k++){
  const f=k/12,sx=454+s*26+sin(f*6+step12*.6+s)*9+jit(30+k+s,1.5),sy=270-f*84
  k?c.lineTo(sx,sy):c.moveTo(sx,sy)
 }
 c.strokeStyle='#231f20';c.lineWidth=2.6;c.stroke()
}
// Open sketch notebook on left
wobBox(208,322,158,54,'#fff9ec','#231f20',3)
line(287,322+jit(41),287,376+jit(42),'#231f20',2.5)
// Warm desk lamp on right
line(676,376,650+jit(50),240+jit(51),'#231f20',4)
line(650,240,594+jit(52),214+jit(53),'#231f20',4)
c.beginPath();c.moveTo(576+jit(54),194);c.lineTo(622+jit(55),214);c.lineTo(596+jit(56),244);c.lineTo(558+jit(57),224);c.closePath()
c.fillStyle='#f4c95d';c.fill();c.lineWidth=3.2;c.strokeStyle='#231f20';c.stroke()
// Hand-lettered badge
text('12 FPS · 线条沸腾手作感',480,144+jit(60,1.6),30,'#231f20','PingFang SC',800)
text('CEL LINE BOIL · FRAME '+(step12%24+1).toString().padStart(2,'0'),480,432,14,'#7a6b58','Menlo',700)
```

### CC3 · 一点透视雨夜倒影

```json
{"parts":["brush","paper"],"events":["一点透视雨夜深巷与青橙霓虹点亮","湿润路面波纹倒影与薄雾景深推进","电影宽银幕画幅与主标定格"]}
```

```js
// Deep atmospheric twilight sky + cinema gradient
bg(grad('#090d1b','#1d1633'))
// Distant city silhouette along vanishing horizon (y=302)
const vx=480,vy=302
for(let i=0;i<26;i++){
 const bx=i*40-20,bh=34+rand(i*7)*112
 box(bx,vy-bh,36,bh,'#121528')
 for(let w=0;w<6;w++)if(rand(i*13+w)>.55)box(bx+7+(w%2)*14,vy-bh+10+Math.floor(w/2)*18,7,5,'#f7b26766')
}
// Cyan vanishing-point atmospheric mist
shade(vx,vy-12,240,'#3be8f544')
shade(vx,vy+8,160,'#ff6a3d33')
// 1-point perspective street canyon buildings (left cyan, right amber)
for(let d=0;d<6;d++){
 const z=(d+(time*.35)%1)/6
 const s=Math.pow(z,1.55)
 const gap=38+s*390,h=34+s*270
 const xL=vx-gap,xR=vx+gap
 box(xL-140*s-24,vy-h*.86,140*s+24,h*1.12,'#0d1122')
 box(xR,vy-h*.86,140*s+24,h*1.12,'#0f1224')
 // Glowing neon vertical signs
 const nL='#3be8f5',nR='#ff7b3b'
 c.save();c.shadowBlur=18;c.shadowColor=nL;box(xL-4,vy-h*.65,3+s*5,h*.55,nL);c.restore()
 c.save();c.shadowBlur=18;c.shadowColor=nR;box(xR-s*2,vy-h*.65,3+s*5,h*.55,nR);c.restore()
}
// Wet asphalt street with shimmering perspective reflections
box(0,vy,960,238,grad('#0a0e1d','#16152b'))
// Perspective road lines
for(const dx of [-420,-180,0,180,420]){
 line(vx,vy,vx+dx,540,'rgba(120,210,255,.16)',dx===0?2:1.2)
}
// Horizontal wet reflection streaks
for(let k=0;k<48;k++){
 const y=vy+8+k*4.8,spread=(y-vy)/238
 const col=k%2?'rgba(59,232,245,.26)':'rgba(255,123,59,.24)'
 box(vx-190*spread+sin(k*2.1+time*4)*14,y,60+rand(k)*120*spread,2,col)
 box(vx+60*spread+cos(k*1.7+time*3.5)*14,y,50+rand(k+9)*110*spread,2,col)
}
// Slanted rain streaks
c.beginPath()
for(let i=0;i<240;i++){
 const rx=(rand(i)*1060-time*80+1060)%1060-50,ry=(rand(i+51)*580+time*480)%580-40
 c.moveTo(rx,ry);c.lineTo(rx-5,ry+22)
}
c.strokeStyle='rgba(186,230,253,.28)';c.lineWidth=1.1;c.stroke()
// Anamorphic cinema letterbox bars & crisp title
box(0,0,960,44,'#05060a');box(0,496,960,44,'#05060a')
c.globalAlpha=phase(.8,2.2)
text('NOIR RAIN · 一点透视雨夜电影感',480,104,28,'#eef6ff','PingFang SC',700)
c.globalAlpha=1
```

### UI1 · 2.5D倾斜实景窗口光标

```json
{"parts":["brush","paper"],"events":["2.5D 斜切软件产品窗口浮现","精密光标平滑轨迹移入按钮点击","实时状态面板响应更新与微光反馈"]}
```

```js
bg('#11141b')
grid(44,'rgba(255,255,255,.032)')
shade(540,250,360,'#149a5824')
// 2.5D perspective-skewed studio application window
const enter=phase(0,1.1),click=phase(2.1,2.6),done=phase(2.5,3.4)
local(480,278,-.045*(1-done*.35),()=>{
 c.transform(1,.055,-.12,.96,0,26*(1-enter))
 // Soft drop shadow
 c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=48;c.shadowOffsetY=24
 box(-330,-196,660,392,'#191d27',16)
 c.restore()
 c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=1.5;c.strokeRect(-330,-196,660,392)
 // Window titlebar
 box(-330,-196,660,40,'#202533',[16,16,0,0])
 ;['#ef4444','#f59e0b','#10b981'].forEach((col,i)=>dot(-304+i*18,-176,5,col))
 text('cutroom.app / workspace',0,-171,12,'#8d96a8','Menlo',600)
 // Left sidebar navigation
 box(-316,-142,146,322,'#131720',10)
 for(let i=0;i<5;i++){
  box(-302,-124+i*42,118,30,i===1?'rgba(20,154,88,.22)':'rgba(255,255,255,.04)',6)
  box(-288,-113+i*42,74,8,i===1?'#34d399':'#4b5563',4)
 }
 // Main interactive table & metrics
 box(-154,-142,468,128,'#131720',10)
 text('LIVE PRODUCT STAGE',-62,-112,12,'#6b7280','Menlo',700)
 text(done>.5?'BUILD DEPLOYED':'READY TO SHIP',-30,-74,24,done>.5?'#34d399':'#f8fafc','Menlo',800)
 // Action button (responds to cursor click!)
 const press=sin(click*pi)*.12
 local(212,-82,0,()=>{
  c.scale(1-press,1-press)
  box(-72,-22,144,44,done>.5?'#149a58':'#2563eb',10)
  text(done>.5?'已发布 ✓':'一键部署',0,6,15,'#fff','PingFang SC',700)
 })
 // Progress rows below
 box(-154,2,468,178,'#131720',10)
 for(let r=0;r<3;r++){
  const ry=24+r*52,p=r===0?1:r===1?.78+.22*done:.35+.65*done
  box(-132,ry,424,38,'#1b2130',8)
  text(['01 资产校验','02 管线编译','03 实时预览'][r],-76,ry+24,14,'#d1d5db','PingFang SC',600)
  box(26,ry+13,240,12,'#2a3245',6)
  box(26,ry+13,240*p,12,p>.95?'#149a58':'#38bdf8',6)
 }
 // Crisp vector cursor flying to button & clicking with ripple
 const cx=-140+ease((time-.6)/1.4)*352,cy=96-ease((time-.6)/1.4)*174
 if(click>0&&click<1)ring(212,-82,12+click*36,`rgba(52,211,153,${1-click})`,2.5)
 local(cx,cy,0,()=>{
  path('M0 0L0 26L7 20L13 30L17 28L11 18L20 18Z','#fff')
  path('M0 0L0 26L7 20L13 30L17 28L11 18L20 18Z','#0f172a',1.6)
 })
})
```

### UI2 · 终端到画布MCP信号弧

```json
{"parts":["brush"],"events":["左侧终端发出 MCP 剪辑指令","发光贝塞尔信号弧跨越总线传向右侧画布","右侧工程画布实时生成节点并亮起绿灯"]}
```

```js
bg('#0e1117')
grid(40,'rgba(255,255,255,.03)')
// Left Terminal Window
box(42,74,368,392,'#161b22',14);c.strokeStyle='#30363d';c.lineWidth=1.5;c.strokeRect(42,74,368,392)
box(42,74,368,36,'#1f252f',[14,14,0,0])
;['#f87171','#fbbf24','#34d399'].forEach((col,i)=>dot(64+i*16,92,4.5,col))
text('cutroom-mcp · stdio',226,97,12,'#8b949e','Menlo',600)
const cmds=[
 '$ cutroom_project open',
 '> bound: demo-project',
 '$ video_resource_search',
 '> hit: IH1 · M1 · DT1',
 '$ video_motion_begin',
 '> workId: active [OK]',
 '$ video_motion_finish',
 '> revision: 4 synced ✓',
]
c.textAlign='left'
cmds.forEach((lineStr,i)=>{
 const show=phase(.2+i*.42,.55+i*.42)
 if(show<=0)return
 const n=Math.floor(lineStr.length*show)
 c.fillStyle=lineStr.startsWith('$')?'#79c0ff':lineStr.includes('✓')||lineStr.includes('[OK]')?'#3fb950':'#c9d1d9'
 c.font='600 13.5px "Menlo"';c.fillText(lineStr.slice(0,n),64,146+i*36)
})
// Center glowing MCP signal conduits (3 curved Bezier arcs)
for(let a=0;a<3;a++){
 const y0=186+a*84,y1=174+a*94
 const prog=phase(1.1+a*.65,2.5+a*.65)
 c.beginPath();c.moveTo(410,y0);c.bezierCurveTo(468,y0,492,y1,548,y1)
 c.strokeStyle='rgba(52,211,153,.2)';c.lineWidth=2.5;c.stroke()
 if(prog>0){
  const t0=prog,mx=410+138*t0,my=y0+(y1-y0)*ease(t0)
  c.save();c.shadowColor='#34d399';c.shadowBlur=16
  dot(mx,my,5.5,'#34d399');c.restore()
 }
}
box(444,244,72,34,'#161b22',17);c.strokeStyle='#34d399';c.lineWidth=1.5;c.strokeRect(444,244,72,34)
c.textAlign='center';text('MCP',480,266,13,'#34d399','Menlo',800)
// Right Live Cutroom Canvas
box(548,74,370,392,'#161b22',14);c.strokeStyle='#30363d';c.lineWidth=1.5;c.strokeRect(548,74,370,392)
box(548,74,370,36,'#1f252f',[14,14,0,0])
text('Cutroom Canvas · Live Sync',733,97,12,'#e6edf3','Menlo',700)
// 16:9 Stage preview inside right panel
box(572,132,322,174,'#0d1117',10)
const stageOn=phase(2.2,3.4)
box(592,154,282,130,'#1c2432',8)
box(614,228-52*stageOn,56,52*stageOn,'#38bdf8',4)
box(688,228-78*stageOn,56,78*stageOn,'#34d399',4)
box(762,228-104*stageOn,56,104*stageOn,'#f97316',4)
// Timeline clips lighting up below
for(let k=0;k<3;k++){
 const on=phase(1.6+k*.8,2.4+k*.8)
 box(572+k*108,334,100,44,on>.5?'#1f3a2e':'#1c212b',8)
 box(572+k*108,334,100*on,4,'#34d399',2)
 text(['ACT 1','ACT 2','ACT 3'][k],622+k*108,362,13,on>.5?'#34d399':'#6e7681','Menlo',700)
}
box(572,404,322,36,'#12261e',8);text('双向无弹窗续接 · REV 04',733,427,13,'#34d399','PingFang SC',700)
```

### UI3 · 零红框实录丝滑推拉变焦

```json
{"parts":["brush"],"events":["纯净桌面工作台全景呈现","边缘钳制平滑摄影机推近核心控件组","停留读清配对标签与动作按钮后缓退"]}
```

```js
// Smooth edge-clamped camera zoom (Cause -> Action -> Result, ZERO red callout boxes!)
const zIn=phase(.7,2.4),zOut=phase(4.4,5.6)
const zoomAmt=1+1.05*(zIn-zOut*.55)
const fx=480+(640-480)*(zIn-zOut*.55),fy=270+(336-270)*(zIn-zOut*.55)
bg('#eceff4')
c.save()
c.translate(480,270);c.scale(zoomAmt,zoomAmt);c.translate(-fx,-fy)
// Clean macOS-like desktop & crisp SaaS window
box(86,58,788,424,'#ffffff',16)
c.save();c.shadowColor='rgba(15,23,42,.12)';c.shadowBlur=32;c.shadowOffsetY=12
box(86,58,788,424,'#ffffff',16);c.restore()
box(86,58,788,42,'#f8fafc',[16,16,0,0])
line(86,100,874,100,'#e2e8f0',1)
;['#f87171','#fbbf24','#34d399'].forEach((col,i)=>dot(110+i*16,79,4.5,col))
text('Cutroom Studio · 导出设置',480,84,13,'#475569','PingFang SC',600)
// Left clean preview pane
box(114,124,332,330,'#0f172a',12)
text('1920 × 1080 · 30 FPS',280,294,16,'#94a3b8','Menlo',600)
// Right clean control panel with paired label + button (focal target)
box(470,124,376,330,'#f8fafc',12)
const rows=[['字幕导出 (.srt)','已开启',false],['音画自动响度','-16 LUFS',false],['无损母带导出','立即导出',true]]
rows.forEach(([lbl,act,primary],i)=>{
 const ry=150+i*92
 box(492,ry,332,72,'#ffffff',10)
 c.strokeStyle='#e2e8f0';c.lineWidth=1;c.strokeRect(492,ry,332,72)
 c.textAlign='left';c.fillStyle='#0f172a';c.font='700 16px "PingFang SC"';c.fillText(lbl,512,ry+42)
 c.textAlign='center'
 const done=primary&&time>3.0
 box(712,ry+18,96,36,primary?(done?'#149a58':'#0f172a'):'#eef2f6',8)
 text(done?'已完成 ✓':act,760,ry+41,13,primary?'#fff':'#334155','PingFang SC',700)
})
// Subtle clean pointer hovering paired button
const px=560+phase(1.4,2.8)*196,py=360-phase(1.4,2.8)*10
local(px,py,0,()=>{path('M0 0L0 20L5 15L10 24L13 22L8 13L15 13Z','#0f172a');path('M0 0L0 20L5 15L10 24L13 22L8 13L15 13Z','#fff',1.2)})
c.restore()
// Clean subtle HUD corner pill showing camera zoom factor (never over UI!)
box(28,486,214,30,'rgba(15,23,42,.82)',15)
text(`CLEAN CAM · ${zoomAmt.toFixed(2)}×`,135,506,12,'#f8fafc','Menlo',700)
```
