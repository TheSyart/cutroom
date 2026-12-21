# Cutroom drawings · native-01

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### IH1 · Ceramic and obsidian

```json
{"parts":["solid"],"project":true,"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
scene.background=new T.Color(0xeae5da)
scene.fog=new T.Fog(0xeae5da,18,38)
key.intensity=2.45;key.position.set(-5.2,9.4,6.6)
const fill=new T.DirectionalLight(0xdce8f8,1.15);fill.position.set(6.5,4.2,-5.4);scene.add(fill)
const rimLight=new T.DirectionalLight(0xfff1e0,1.25);rimLight.position.set(-2.5,3.2,-7.2);scene.add(rimLight)
const pulseGlow=new T.PointLight(0xe84c1e,0,8.5);pulseGlow.position.set(1.3,1.1,.2);scene.add(pulseGlow)
const texPool=[]
function makeTex(w,h,fn){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 fn(cv.getContext('2d'),w,h)
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
 texPool.push(tx);return tx
}
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
const detent=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k<=0||k>=1?k:1+2.18*Math.pow(k-1,3)+1.18*Math.pow(k-1,2)}
function flatPlane(parent,w,h,map,x,y,z,opts={}){
 const mat=opts.lit
  ?new T.MeshStandardMaterial({map,roughness:opts.roughness??.42,metalness:opts.metalness??.08,transparent:!!opts.transparent,opacity:opts.opacity??1})
  :new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:opts.opacity??1})
 const m=new T.Mesh(new T.PlaneGeometry(w,h),mat)
 m.rotation.x=-pi/2;m.position.set(x,y,z);parent.add(m);return m
}
const benchTex=makeTex(1280,1280,(p,w,h)=>{
 const g=p.createRadialGradient(w*.48,h*.48,40,w*.5,h*.5,w*.72)
 g.addColorStop(0,'#f7f4ed');g.addColorStop(.56,'#efebe1');g.addColorStop(1,'#d8d2c4')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 for(let x=24;x<w;x+=32)for(let y=24;y<h;y+=32){
  const maj=x%160===24&&y%160===24
  p.fillStyle=maj?'rgba(22,23,26,.24)':'rgba(22,23,26,.11)'
  p.beginPath();p.arc(x,y,maj?2.1:1.3,0,pi*2);p.fill()
 }
 p.strokeStyle='rgba(22,23,26,.09)';p.lineWidth=1.5
 p.beginPath();p.moveTo(0,h*.5);p.lineTo(w,h*.5);p.moveTo(w*.5,0);p.lineTo(w*.5,h);p.stroke()
 for(let k=0;k<22000;k++){
  p.fillStyle=k%2?'rgba(22,23,26,.018)':'rgba(255,255,255,.04)'
  p.fillRect(rand(k)*w,rand(k+911)*h,1.5,1.5)
 }
})
const occTex=makeTex(512,512,(p,w,h)=>{
 for(const [sig,al,ins] of [[38,.34,74],[18,.26,88],[7,.2,98]]){
  p.save();p.filter='blur('+sig+'px)';p.fillStyle='rgba(16,18,23,'+al+')'
  p.beginPath();p.roundRect(ins,ins,w-ins*2,h-ins*2,38);p.fill();p.restore()
 }
})
const deckLegendTex=makeTex(1536,1024,(p,w,h)=>{
 p.fillStyle='#f6f3ec';p.fillRect(0,0,w,h)
 p.strokeStyle='#cfc9bb';p.lineWidth=4;p.strokeRect(26,26,w-52,h-52)
 p.fillStyle='#16171a';p.font='700 30px "Helvetica Neue",Arial,sans-serif';p.fillText('TENSOR DOCK // NPU-384',68,78)
 p.fillStyle='#686d78';p.font='600 20px "Menlo",monospace'
 p.fillText('BACKPLANE · 3x PCIe-G6 · ZERO-WAIT ARBITRATION',68,110);p.fillText('SHUTTER LOCK',922,110);p.fillText('TELEMETRY',1196,110)
 for(let i=0;i<3;i++){
  const cy=282+i*242;p.fillStyle='#16171a';p.font='700 26px "Menlo",monospace';p.fillText('0'+(i+1),56,cy+10)
  p.strokeStyle='rgba(22,23,26,.28)';p.lineWidth=2.5;p.beginPath();p.moveTo(988,cy);p.lineTo(1168,cy);p.stroke()
  for(let k=0;k<6;k++)p.fillRect(1010+k*24,cy-12,2,8)
 }
 p.strokeRect(1176,136,292,764);p.fillText('ENCODER · GAIN',1204,648);p.fillText('SYNC BUS',1204,868)
})
const makeModuleTex=(title,spec,lanes)=>makeTex(1024,256,(p,w,h)=>{
 p.fillStyle='#1d2028';p.fillRect(0,0,w,h);p.strokeStyle='rgba(255,255,255,.14)';p.lineWidth=3;p.strokeRect(8,8,w-16,h-16)
 p.fillStyle='#e84c1e';p.beginPath();p.moveTo(34,36);p.lineTo(58,36);p.lineTo(34,60);p.closePath();p.fill()
 p.fillStyle='#f4f5f7';p.font='700 42px "Helvetica Neue",Arial,sans-serif';p.fillText(title,78,86)
 p.fillStyle='#9299a8';p.font='600 26px "Menlo",monospace';p.fillText(spec,78,136)
 p.fillStyle='#cfd5e0';p.fillText(lanes,78,196)
 for(let i=0;i<14;i++){p.fillStyle=i<11?'rgba(255,255,255,.18)':'#e84c1e';p.fillRect(700+i*18,166,10,34)}
})
const bench=flatPlane(scene,28,28,benchTex,0,-.56,0,{lit:true,roughness:.78,metalness:.02})
bench.material.transparent=false;bench.material.depthWrite=true
flatPlane(group,9.1,6.5,occTex,.14,-.548,.16,{opacity:.92})
slab(0,-.42,0,7.52,.26,4.96,.42,0xd3cdc0,{roughness:.54,metalness:.06})
slab(0,-.17,0,7.36,.24,4.80,.38,0xf5f2e9,{roughness:.28,metalness:.04})
flatPlane(group,7.06,4.50,deckLegendTex,0,.092,0,{lit:true,roughness:.34,metalness:.06})
slab(-.54,.08,.12,4.86,.05,3.52,.22,0x9ca2ad,{roughness:.24,metalness:.82})
slab(-.54,.11,.12,4.62,.05,3.30,.18,0x13151b,{roughness:.44,metalness:.46})
const busBars=[],slotOccs=[]
for(let i=0;i<3;i++){
 const z=(i-1)*1.04+.12
 slab(-2.32,.145,z,.22,.03,.66,.02,0xc89646,{roughness:.24,metalness:.88})
 slab(1.26,.145,z,.38,.03,.54,.02,0xc89646,{roughness:.24,metalness:.88})
 busBars.push(slab(2.06,.135,z,.88,.025,.075,.01,0x2a2e37,{roughness:.28,metalness:.55}))
 slotOccs.push(flatPlane(group,4.55,1.25,occTex,-.58,.168,z,{opacity:0}))
}
for(const sx of [-3.32,3.32])for(const sz of [-2.06,2.06]){
 mesh(new T.CylinderGeometry(.12,.12,.04,24),0xbec3cc,sx,.095,sz,{roughness:.25,metalness:.85})
 mesh(new T.CylinderGeometry(.065,.065,.06,6),0x484d57,sx,.105,sz,{roughness:.32,metalness:.78})
}
const specs=[
 ['MOD-01 · TENSOR','FP8 MATRIX · 512 GB/s','BUS LANE A0-A7'],
 ['MOD-02 · KV-MEM','HBM3e RING · 640 GB/s','BUS LANE B0-B7'],
 ['MOD-03 · ROUTER','ZERO-COPY DMA · 280 GB/s','BUS LANE C0-C7']
]
const mods=[],finGeo=new T.BoxGeometry(.055,.09,.68),finMat=new T.MeshStandardMaterial({color:0x101217,roughness:.34,metalness:.74})
const shellProto=slab(0,0,0,4.16,.24,.84,.12,0x1a1d24,{roughness:.3,metalness:.62});group.remove(shellProto)
for(let i=0;i<3;i++){
 const z=(i-1)*1.04+.12,mg=new T.Group()
 const shell=shellProto.clone();shell.position.set(-.62,.18,z);mg.add(shell)
 flatPlane(mg,2.34,.66,makeModuleTex(specs[i][0],specs[i][1],specs[i][2]),-.12,.448,z,{lit:true,roughness:.28,metalness:.45})
 for(let f=0;f<11;f++){const fin=new T.Mesh(finGeo,finMat);fin.position.set(-2.36+f*.098,.47,z);mg.add(fin)}
 const latch=new T.Mesh(new T.BoxGeometry(.16,.07,.34),new T.MeshStandardMaterial({color:0xd0d4dc,roughness:.22,metalness:.86}))
 latch.position.set(1.24,.46,z);mg.add(latch)
 const led=new T.Mesh(new T.BoxGeometry(.14,.045,.16),new T.MeshStandardMaterial({color:0x2a2322,roughness:.18,metalness:.15}))
 led.position.set(1.02,.458,z+.22);mg.add(led)
 group.add(mg);mods.push({mg,led})
}
const shutterGroup=new T.Group();group.add(shutterGroup)
const shPlate=slab(0,0,0,.86,.08,3.44,.1,0xdce0e7,{roughness:.21,metalness:.86})
group.remove(shPlate);shPlate.position.set(1.26,.49,.12);shutterGroup.add(shPlate)
for(let r=0;r<7;r++){
 const rib=new T.Mesh(new T.BoxGeometry(.035,.03,.46),new T.MeshStandardMaterial({color:0x8c929f,roughness:.28,metalness:.8}))
 rib.position.set(1.04+r*.07,.575,1.42);shutterGroup.add(rib)
}
const lockPip=new T.Mesh(new T.CylinderGeometry(.065,.065,.04,20),new T.MeshStandardMaterial({color:0x2c2625,roughness:.2}))
lockPip.position.set(1.52,.575,-1.28);shutterGroup.add(lockPip)
slab(2.68,.12,.14,1.18,.12,3.42,.16,0x191c22,{roughness:.32,metalness:.58})
const pips=[]
for(let i=0;i<5;i++){
 const pz=-1.06+i*.38
 mesh(new T.CylinderGeometry(.125,.135,.05,24),0x6f7682,2.46,.24,pz,{roughness:.24,metalness:.84})
 pips.push(mesh(new T.CylinderGeometry(.078,.078,.07,20),0x252224,2.46,.26,pz,{roughness:.2,metalness:.1}))
 mesh(new T.BoxGeometry(.36,.045,.13),0x252830,2.88,.245,pz,{roughness:.25,metalness:.2})
}
const dialGroup=new T.Group();dialGroup.position.set(2.68,.26,1.18);group.add(dialGroup)
const knobBase=new T.Mesh(new T.CylinderGeometry(.38,.41,.18,40),new T.MeshStandardMaterial({color:0xcbd0d8,roughness:.22,metalness:.88}))
const knobCap=new T.Mesh(new T.CylinderGeometry(.33,.33,.06,36),new T.MeshStandardMaterial({color:0x1b1e24,roughness:.32,metalness:.52}));knobCap.position.y=.11
const knobMark=new T.Mesh(new T.BoxGeometry(.045,.04,.22),new T.MeshStandardMaterial({color:0xe84c1e,roughness:.2,emissive:0xe84c1e,emissiveIntensity:.6}));knobMark.position.set(0,.135,-.14)
dialGroup.add(knobBase,knobCap,knobMark)
const camKeys=[
 [0.0, 6.6, 5.2, 7.8, -.08, .12, .10, 35, -.025],
 [1.7, 5.1, 3.8, 6.5, -.05, .18, .12, 32, -.012],
 [2.3, 3.45, 2.45, 5.55, .28, .28, .15, 29, .018],
 [3.5, 3.05, 2.65, 5.25, .48, .30, .12, 29.5, .012],
 [4.4, 1.95, 6.95, 5.35, .05, .14, .08, 32, 0],
 [6.0, 2.45, 6.35, 5.75, .08, .14, .06, 31.5, -.008]
]
return {
 scene,camera,
 update(rt){
  const s=clamp(rt*params.speed/6)*6
  let idx=1;while(idx<camKeys.length-1&&s>=camKeys[idx][0])idx++
  const k0=camKeys[idx-1],k1=camKeys[idx],m=smooth(s,k0[0],k1[0]),lp=(a,b)=>a+(b-a)*m
  camera.fov=lp(k0[7],k1[7])/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(lp(k0[1],k1[1]),lp(k0[2],k1[2]),lp(k0[3],k1[3]))
  const rl=lp(k0[8],k1[8]);camera.up.set(sin(rl),cos(rl),0)
  camera.lookAt(lp(k0[4],k1[4]),lp(k0[5],k1[5]),lp(k0[6],k1[6]))
  mods.forEach((mod,i)=>{
   const t0=.25+i*.72,seat=detent(s,t0,t0+.76)
   mod.mg.position.y=Math.max(-.015,(1-seat)*1.85)
   mod.mg.rotation.z=(1-smooth(s,t0,t0+.62))*.06
   slotOccs[i].material.opacity=.18+.68*smooth(s,t0+.2,t0+.75)
   const active=s>=t0+.72,lockDone=s>=3.35
   mod.led.material.emissive.setHex(active?(lockDone?0x149a58:0xe84c1e):0)
   mod.led.material.emissiveIntensity=active?(2.8+.5*sin(s*6+i)):0
   busBars[i].material.emissive.setHex(active?0xe84c1e:0)
   busBars[i].material.emissiveIntensity=active?(1.4+1.6*smooth(s,3.2+i*.18,3.9+i*.18)):0
  })
  const slide=detent(s,2.45,3.38)
  shutterGroup.position.set((1-slide)*.32,0,(1-slide)*1.52)
  const locked=s>=3.36
  lockPip.material.emissive.setHex(locked?0x149a58:(s>2.4?0xe84c1e:0))
  lockPip.material.emissiveIntensity=locked?3.4:(s>2.4?2.6:0)
  dialGroup.rotation.y=-.9+smooth(s,2.8,4.8)*2.35+sin(s*2.2)*.04*smooth(s,4.5,5.4)
  pips.forEach((pip,i)=>{
   const on=s>=3.1+i*.24
   pip.material.emissive.setHex(on?(i===4?0x149a58:0xe84c1e):0)
   pip.material.emissiveIntensity=on?(2.9+.4*sin(s*5+i)):0
  })
  pulseGlow.intensity=1.5*smooth(s,1.0,2.4)+1.2*smooth(s,3.3,4.2)
 },
 dispose(){texPool.forEach(tx=>tx.dispose())}
}
})
c.save();c.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0)
const aMod=view.project(-1.45,.52,-.82),aLock=view.project(1.32,.58,-.52),aBus=view.project(2.68,.36,.15)
const drawLeader=(pt,dx,dy,w,tag,val,accent,alpha)=>{
 if(!pt.visible||alpha<=.01)return
 c.save();c.globalAlpha=alpha
 const x1=Math.max(68,Math.min(1852-w,pt.x+dx)),y1=Math.max(124,Math.min(996,pt.y+dy))
 const anchorX=dx<0?x1+w:x1
 c.strokeStyle='rgba(22,23,26,.58)';c.lineWidth=2.2
 c.beginPath();c.moveTo(pt.x,pt.y);c.lineTo(anchorX,y1-32);c.stroke()
 c.fillStyle=accent;c.beginPath();c.arc(pt.x,pt.y,6.5,0,pi*2);c.fill()
 c.fillStyle='rgba(247,244,237,.95)';c.strokeStyle='#cfc9bb';c.lineWidth=1.6
 c.beginPath();c.roundRect(x1,y1-68,w,64,10);c.fill();c.stroke()
 c.fillStyle=accent;c.fillRect(x1,y1-68,6,64)
 c.textAlign='left';c.fillStyle='#5c606a';c.font='700 16px "Menlo",monospace';c.fillText(tag,x1+18,y1-43)
 c.fillStyle='#16171a';c.font='700 22px "PingFang SC","Helvetica Neue",sans-serif';c.fillText(val,x1+18,y1-16)
 c.restore()
}
const nSeated=time<1.0?1:time<1.75?2:3
drawLeader(aMod,-360,-92,324,'COMPUTE BAY · '+nSeated+'/3 SEATED','@{t1} · 1.43 TB/s',time>=3.36?'#149a58':'#e84c1e',phase(.55,1.25))
drawLeader(aLock,60,-124,312,time>=3.36?'SHUTTER · LOCKED':'SHUTTER ACTUATION','@{t2}',time>=3.36?'#149a58':'#e84c1e',phase(2.35,3.05))
drawLeader(aBus,90,94,326,'BUS ARBITRATION · 99.8%','@{t3}','#149a58',phase(3.75,4.45))
c.restore()
```

### IH2 · Pale optical glass

```json
{"parts":["solid"],"project":true,"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
scene.background=new T.Color(0xfafafa)
scene.fog=new T.Fog(0xfafafa,20,42)
key.intensity=2.35;key.position.set(-5.8,8.8,6.4)
const rimCool=new T.DirectionalLight(0xdbeafe,1.65);rimCool.position.set(6.4,4.5,-5.2);scene.add(rimCool)
const bounce=new T.DirectionalLight(0xffffff,1.1);bounce.position.set(0,-4,5);scene.add(bounce)
const texList=[]
function tex(w,h,fn){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 fn(cv.getContext('2d'),w,h)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 texList.push(map);return map
}
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
// Pure matte #fafafa stage with crisp optical axis hairlines & soft grounded shadow
const stageMap=tex(1536,1536,(p,w,h)=>{
 const bgG=p.createRadialGradient(w*.5,h*.5,30,w*.5,h*.5,w*.72)
 bgG.addColorStop(0,'#ffffff');bgG.addColorStop(.62,'#f8f8fa');bgG.addColorStop(1,'#ededf0')
 p.fillStyle=bgG;p.fillRect(0,0,w,h)
 // Soft grounded shadow + subtle refracted optical caustic ring
 for(const [sig,al,r] of [[44,.11,230],[20,.08,165],[8,.06,118]]){
  p.save();p.filter='blur('+sig+'px)';p.fillStyle='rgba(20,24,34,'+al+')'
  p.beginPath();p.arc(w*.5+18,h*.5+22,r,0,pi*2);p.fill();p.restore()
 }
 const caus=p.createRadialGradient(w*.5-10,h*.5-8,45,w*.5,h*.5,175)
 caus.addColorStop(0,'rgba(224,242,254,0)');caus.addColorStop(.52,'rgba(186,230,253,.28)')
 caus.addColorStop(.72,'rgba(254,215,170,.16)');caus.addColorStop(1,'rgba(255,255,255,0)')
 p.fillStyle=caus;p.beginPath();p.arc(w*.5,h*.5,190,0,pi*2);p.fill()
 // Restrained architectural vernier rings
 p.strokeStyle='#e4e4e7';p.lineWidth=1.5
 for(const r of [240,340,460]){p.beginPath();p.arc(w*.5,h*.5,r,0,pi*2);p.stroke()}
 p.beginPath();p.moveTo(w*.5-540,h*.5);p.lineTo(w*.5+540,h*.5);p.moveTo(w*.5,h*.5-540);p.lineTo(w*.5,h*.5+540);p.stroke()
 for(let a=0;a<72;a++){
  const ang=a*pi/36,r0=340,r1=a%6===0?362:350
  p.beginPath();p.moveTo(w*.5+cos(ang)*r0,h*.5+sin(ang)*r0);p.lineTo(w*.5+cos(ang)*r1,h*.5+sin(ang)*r1);p.stroke()
 }
})
// Laser-engraved titanium barrel focal scale
const barrelMap=tex(2048,256,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#e7e9ee');g.addColorStop(.48,'#cfd4dc');g.addColorStop(1,'#dfe2e8')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 p.fillStyle='#16171a';p.font='700 42px "Menlo","Helvetica Neue",sans-serif'
 p.fillText('APO-PLANAR 1:1.4 / 35mm ASPH.',80,104)
 p.fillText('Ø 62mm · MULTI-COATED FLUORITE',1060,104)
 p.strokeStyle='rgba(22,23,26,.55)';p.lineWidth=3
 for(let i=0;i<64;i++){
  const x=i*(w/64)
  p.beginPath();p.moveTo(x,h-12);p.lineTo(x,h-(i%8===0?64:i%4===0?44:28));p.stroke()
 }
 p.fillStyle='#16171a';p.font='600 28px "Menlo",monospace'
 ;['0.3m','0.5','0.8','1.2','2.0','5.0','INF'].forEach((s,i)=>p.fillText(s,110+i*275,184))
})
// Masked specular rim sweep texture for beveled optical glass
const sweepMap=tex(512,512,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,w,h)
 ;[[0,0],[.34,0],[.46,.08],[.5,.46],[.54,.1],[.66,0],[1,0]].forEach(([u,a])=>g.addColorStop(u,'rgba(255,255,255,'+a+')'))
 p.fillStyle=g;p.fillRect(0,0,w,h)
})
const stage=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshStandardMaterial({map:stageMap,roughness:.86,metalness:.01}))
stage.rotation.x=-pi/2;stage.position.y=-1.24;scene.add(stage)
const rig=new T.Group();rig.position.set(.84,-.04,0);group.add(rig)
const housingOuter=new T.Mesh(
 new T.CylinderGeometry(1.72,1.82,.42,64,1,true),
 new T.MeshStandardMaterial({map:barrelMap,roughness:.24,metalness:.82,side:T.DoubleSide})
)
housingOuter.position.y=-.92;rig.add(housingOuter)
const baseFlange=slab(0,-1.14,0,3.86,.16,3.86,1.85,0xe4e6eb,{roughness:.26,metalness:.78})
group.remove(baseFlange);rig.add(baseFlange)
const baffle=new T.Mesh(new T.CylinderGeometry(1.48,1.32,.38,48),new T.MeshStandardMaterial({color:0x1b1d22,roughness:.58,metalness:.32}))
baffle.position.y=-.93;rig.add(baffle)
const blades=[]
for(let i=0;i<9;i++){
 const piv=new T.Group();piv.rotation.y=i*pi*2/9;piv.position.y=-.72;rig.add(piv)
 const bl=new T.Mesh(new T.BoxGeometry(.82,.018,.34),new T.MeshStandardMaterial({color:0x2a2e36,roughness:.32,metalness:.72}))
 bl.position.set(.58,0,.18);piv.add(bl);blades.push(bl)
}
for(let i=0;i<3;i++){
 const a=i*pi*2/3+.52
 const rod=new T.Mesh(new T.CylinderGeometry(.032,.032,3.15,20),new T.MeshStandardMaterial({color:0xc8cdd6,roughness:.14,metalness:.92}))
 rod.position.set(cos(a)*1.54,.44,sin(a)*1.54);rig.add(rod)
 const cap=new T.Mesh(new T.CylinderGeometry(.065,.065,.08,20),new T.MeshStandardMaterial({color:0x9ca3af,roughness:.2,metalness:.9}))
 cap.position.set(cos(a)*1.54,2.03,sin(a)*1.54);rig.add(cap)
}
const lathePts=[]
for(let i=0;i<=24;i++){const r=(i/24)*1.34;lathePts.push(new T.Vector2(r,.22-.11*r*r))}
for(let i=24;i>=0;i--){const r=(i/24)*1.34;lathePts.push(new T.Vector2(r,-.10-.04*r*r))}
const glassMat1=new T.MeshPhysicalMaterial({
 color:0xf2f7ff,roughness:.035,metalness:.02,transmission:.88,transparent:true,opacity:.92,
 ior:1.52,thickness:.65,clearcoat:1,clearcoatRoughness:.03,attenuationColor:0xdbeafe,attenuationDistance:2.8
})
const lens1Group=new T.Group();rig.add(lens1Group)
const rim1=new T.Mesh(new T.TorusGeometry(1.36,.038,20,64),new T.MeshStandardMaterial({color:0xd1d5db,roughness:.18,metalness:.9}))
rim1.rotation.x=pi/2;rim1.position.y=.02
lens1Group.add(new T.Mesh(new T.LatheGeometry(lathePts,64),glassMat1),rim1)
const hexShape=new T.Shape()
for(let i=0;i<6;i++){const a=i*pi/3+pi/6;i?hexShape.lineTo(cos(a)*1.24,sin(a)*1.24):hexShape.moveTo(cos(a)*1.24,sin(a)*1.24)}
hexShape.closePath()
const prismGeo=new T.ExtrudeGeometry(hexShape,{depth:.32,bevelThickness:.065,bevelSize:.065,bevelSegments:6});prismGeo.rotateX(-pi/2)
const glassMat2=new T.MeshPhysicalMaterial({
 color:0xeef6ff,roughness:.03,metalness:.04,transmission:.86,transparent:true,opacity:.9,
 ior:1.61,thickness:.85,clearcoat:1,clearcoatRoughness:.02,iridescence:.42,iridescenceIOR:1.35
})
const lens2Group=new T.Group();rig.add(lens2Group)
const dichroic=new T.Mesh(new T.PlaneGeometry(1.42,.36),new T.MeshPhysicalMaterial({color:0xbfdbfe,roughness:.05,metalness:.15,transparent:true,opacity:.34,side:T.DoubleSide}))
dichroic.rotation.y=pi/4;dichroic.position.y=.16
lens2Group.add(new T.Mesh(prismGeo,glassMat2),dichroic)
const sqShape=new T.Shape(),W3=1.34,R3=.36
sqShape.moveTo(-W3+R3,-W3);sqShape.lineTo(W3-R3,-W3);sqShape.quadraticCurveTo(W3,-W3,W3,-W3+R3)
sqShape.lineTo(W3,W3-R3);sqShape.quadraticCurveTo(W3,W3,W3-R3,W3);sqShape.lineTo(-W3+R3,W3)
sqShape.quadraticCurveTo(-W3,W3,-W3,W3-R3);sqShape.lineTo(-W3,-W3+R3);sqShape.quadraticCurveTo(-W3,-W3,-W3+R3,-W3)
const frontGeo=new T.ExtrudeGeometry(sqShape,{depth:.18,bevelThickness:.055,bevelSize:.055,bevelSegments:6});frontGeo.rotateX(-pi/2)
const lens3Group=new T.Group();rig.add(lens3Group)
const sweepOverlay=new T.Mesh(new T.ShapeGeometry(sqShape),new T.MeshBasicMaterial({map:sweepMap,transparent:true,opacity:.85,depthWrite:false}))
sweepOverlay.rotation.x=-pi/2;sweepOverlay.position.y=.242
lens3Group.add(new T.Mesh(frontGeo,glassMat1.clone()),sweepOverlay)
const rayCone=new T.Mesh(new T.CylinderGeometry(.52,1.08,2.45,48,1,true),new T.MeshBasicMaterial({color:0xdbeafe,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}))
rayCone.position.y=.48;rig.add(rayCone)
const camKeys=[
 [0.0, 5.25, 1.18, 6.95, .36, -.10, 0, 31],
 [2.0, 5.65, 2.55, 7.25, .24, .18, 0, 30],
 [3.9, 4.95, 3.55, 6.95, .04, .20, 0, 29.5],
 [6.0, 4.25, 2.75, 6.35, .10, .24, 0, 28]
]
return {
 scene,camera,
 update(rt){
  const s=clamp(rt*params.speed/6)*6
  let idx=1;while(idx<camKeys.length-1&&s>=camKeys[idx][0])idx++
  const a=camKeys[idx-1],b=camKeys[idx],m=smooth(s,a[0],b[0]),lp=(u,v)=>u+(v-u)*m
  camera.fov=lp(a[7],b[7])/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(lp(a[1],b[1]),lp(a[2],b[2]),lp(a[3],b[3]))
  camera.lookAt(lp(a[4],b[4]),lp(a[5],b[5]),lp(a[6],b[6]))
  const sweep=smooth(s,1.8,5.5)
  key.position.set(-5.8+sweep*8.2,8.8,6.4-sweep*2.2)
  sweepMap.offset.set(-.45+sweep*.9,0)
  sweepOverlay.material.opacity=.25+.7*Math.sin(sweep*pi)
  const open1=smooth(s,.5,2.4),open2=smooth(s,1.1,3.1),open3=smooth(s,1.6,3.7),breath=sin(s*1.8)*.025*open3
  lens1Group.position.y=-.42+open1*.46+breath*.5
  lens2Group.position.y=-.16+open2*.84+breath
  lens3Group.position.y=.12+open3*1.28+breath*1.3
  lens2Group.rotation.y=-.25+open2*.52+s*.08
  lens3Group.rotation.y=.18-open3*.18
  housingOuter.rotation.y=.4+smooth(s,0,5.2)*.78
  const stopDown=smooth(s,2.2,4.2)
  blades.forEach(bl=>{bl.rotation.y=.12+stopDown*.38})
  rayCone.material.opacity=.16*smooth(s,2.1,3.8)
 },
 dispose(){texList.forEach(tx=>tx.dispose())}
}
})
c.save();c.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0)
const headIn=phase(.35,1.45),specIn=phase(2.1,3.2),lockIn=phase(3.6,4.5)
c.globalAlpha=headIn;c.textAlign='left';c.fillStyle='#16171a'
c.font='700 20px "Menlo",monospace';c.fillText('APO-PLANAR // FLUORITE GLASS',96,132)
c.font='800 66px "Helvetica Neue","PingFang SC",sans-serif';c.fillText('35mm f/1.4',92,208)
c.fillStyle='#52525b';c.font='500 30px "PingFang SC",sans-serif';c.fillText('@{t1}',96,262)
c.strokeStyle='#e4e4e7';c.lineWidth=1.5;c.beginPath();c.moveTo(96,296);c.lineTo(540,296);c.stroke()
c.globalAlpha=specIn
c.fillStyle='rgba(255,255,255,.94)';c.strokeStyle='#e4e4e7';c.lineWidth=1.5
c.beginPath();c.roundRect(96,328,424,168,16);c.fill();c.stroke()
c.fillStyle='#71717a';c.font='600 17px "Menlo",monospace';c.fillText('TRANSMISSION',124,368);c.fillText('DISPERSION IOR',316,368)
c.fillStyle='#16171a';c.font='700 38px "Helvetica Neue",sans-serif';c.fillText('99.4%',124,414);c.fillText('1.61 APO',316,414)
c.fillStyle='#52525b';c.font='500 22px "PingFang SC",sans-serif';c.fillText('@{t2} · @{t3}',124,466)
const pTop=view.project(.84,1.34,0),pMid=view.project(.84,.66,0),pBase=view.project(.84,-.96,0)
const tag3d=(pt,ox,oy,title,sub,al)=>{
 if(!pt.visible||al<=.01)return
 c.save();c.globalAlpha=al
 const tx=Math.max(1220,Math.min(1580,pt.x+ox)),ty=Math.max(140,Math.min(920,pt.y+oy))
 c.strokeStyle='#a1a1aa';c.lineWidth=1.5
 c.beginPath();c.moveTo(pt.x,pt.y);c.lineTo(tx,ty);c.stroke()
 c.fillStyle='#16171a';c.beginPath();c.arc(pt.x,pt.y,4.5,0,pi*2);c.fill()
 c.fillStyle='rgba(255,255,255,.94)';c.strokeStyle='#e4e4e7';c.lineWidth=1.5
 c.beginPath();c.roundRect(tx,ty-34,268,66,10);c.fill();c.stroke()
 c.fillStyle='#16171a';c.font='700 21px "PingFang SC",sans-serif';c.fillText(title,tx+16,ty-6)
 c.fillStyle='#71717a';c.font='600 14px "Menlo",monospace';c.fillText(sub,tx+16,ty+20)
 c.restore()
}
tag3d(pTop,210,-58,'@{t4}','CLEARCOAT Ra 0.03',specIn)
tag3d(pMid,230,10,'@{t5}','DICHROIC SPLITTER',lockIn)
tag3d(pBase,210,48,'@{t6}','9-BLADE IRIS · ±0.2um',lockIn)
c.restore()
```

### IH3 · Light and dark rhythm

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const cache=root.__ih3||(root.__ih3=(()=>{
 const mk=col=>{
  const cv=document.createElement('canvas');cv.width=960;cv.height=540
  const p=cv.getContext('2d')
  for(let x=18;x<960;x+=26)for(let y=18;y<540;y+=26){
   p.fillStyle=col;p.beginPath();p.arc(x,y,1.15,0,Math.PI*2);p.fill()
  }
  return cv
 }
 return {lightDots:mk('rgba(20,22,26,.11)'),darkDots:mk('rgba(255,255,255,.07)')}
})())
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
const w1=smooth(time,1.92,2.68),w2=smooth(time,3.92,4.46)
const x1=960*(1-w1),x2=960*(1-w2)
function hwCard(x,y,w,h,dark,accentBorder=''){
 // Solid extruded base rim + grounded shadow + top specular bevel
 c.save()
 c.shadowColor=dark?'rgba(0,0,0,.46)':'rgba(20,22,26,.13)'
 c.shadowBlur=dark?28:22;c.shadowOffsetY=dark?14:11
 box(x,y+7,w,h,dark?'#0b0c10':'#d5d0c3',16)
 c.restore()
 const g=c.createLinearGradient(0,y,0,y+h)
 g.addColorStop(0,dark?'#23262f':'#ffffff');g.addColorStop(1,dark?'#17191f':'#f5f2eb')
 box(x,y,w,h,g,16)
 c.strokeStyle=accentBorder||(dark?'#353945':'#d5d0c3');c.lineWidth=1.6
 c.beginPath();c.roundRect(x,y,w,h,16);c.stroke()
 c.strokeStyle=dark?'rgba(255,255,255,.14)':'rgba(255,255,255,.92)';c.lineWidth=1.5
 c.beginPath();c.moveTo(x+16,y+1.5);c.lineTo(x+w-16,y+1.5);c.stroke()
}
function txt(s,x,y,sz,col,align='left',wt=700,mono=false){
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle'
 c.font=wt+' '+sz+'px '+(mono?'"Menlo",monospace':'"PingFang SC","Helvetica Neue",sans-serif')
 c.fillText(s,x,y)
}
// ACT 1 (0.0s - 2.3s): Light Ceramic Architecture Bottleneck Diagnosis
function drawAct1(){
 bg('#f4f1ea');c.drawImage(cache.lightDots,0,0)
 txt('PIPELINE DIAGNOSIS // LEGACY SERIAL PATH',58,52,13,'#5c606a','left',700,true)
 txt('@{t1} 520 ms@{t2}',58,92,34,'#16171a','left',800)
 box(742,66,160,40,'#ffffff',10);c.strokeStyle='#e84c1e';c.lineWidth=1.5;c.strokeRect(742,66,160,40)
 dot(762,86,5,'#e84c1e');txt('P99 · 520 ms',778,86,15,'#e84c1e','left',700,true)
 const stages=[
  {t:'01 @{t3}',ms:'142 ms',load:.34,bad:false,sub:'JSON @{t4}'},
  {t:'02 @{t5}',ms:'310 ms',load:.92,bad:true,sub:'@{t6} · @{t7}'},
  {t:'03 @{t8}',ms:'68 ms',load:.22,bad:false,sub:'@{t9}'}
 ]
 stages.forEach((st,i)=>{
  const enter=smooth(time,.08+i*.18,.62+i*.18),cx=58+i*292,cy=154+(1-enter)*24
  c.save();c.globalAlpha=enter
  hwCard(cx,cy,260,236,false,st.bad?'#e84c1e':'')
  box(cx+20,cy+22,46,22,st.bad?'#e84c1e':'#16171a',6)
  txt(st.bad?'BLOCK':'STAGE',cx+43,cy+33,10,'#ffffff','center',700,true)
  txt(st.t,cx+20,cy+72,20,'#16171a','left',800)
  txt(st.sub,cx+20,cy+100,14,'#5c606a','left',500)
  txt(st.ms,cx+20,cy+148,34,st.bad?'#e84c1e':'#16171a','left',800,true)
  box(cx+20,cy+184,220,12,'#e5e0d5',6)
  const fillW=220*st.load*smooth(time,.35+i*.18,1.25+i*.18)
  box(cx+20,cy+184,fillW,12,st.bad?'#e84c1e':'#5c606a',6)
  c.restore()
  if(i<2){
   const ax=cx+266,ay=272
   line(ax,ay,ax+20,ay,i===0?'#e84c1e':'#8a8e99',2.5)
   // Queued packets piling up before bottleneck card
   for(let p=0;p<3;p++){
    const uP=((time*1.3+p/3)%1),px=ax+2+uP*16
    dot(px,ay,3.5,i===0?'#e84c1e':'#5c606a')
   }
  }
 })
 // Bottom timeline summary strip
 hwCard(58,424,844,68,false)
 dot(86,458,5.5,'#e84c1e')
 txt('@{t10} 59.6%@{t11}',106,458,16,'#16171a','left',600)
 txt('QUEUE DEPTH: 18',876,458,14,'#e84c1e','right',700,true)
}
// ACT 2 (1.72s - 4.38s): Dark Obsidian Live Zero-Copy Ring-Buffer Studio
function drawAct2(){
 bg('#131418');c.drawImage(cache.darkDots,0,0)
 txt('LIVE BENCHMARK // ZERO-COPY 4-LANE RING BUFFER',58,52,13,'#8e95a3','left',700,true)
 txt('@{t12} · @{t13}',58,92,34,'#f4f5f7','left',800)
 const drop=smooth(time,2.15,3.45),curMs=Math.round(520-478*drop)
 const isPass=curMs<=65
 box(728,66,174,40,'#1c1f27',10);c.strokeStyle=isPass?'#149a58':'#e84c1e';c.lineWidth=1.5;c.strokeRect(728,66,174,40)
 dot(748,86,5,isPass?'#149a58':'#e84c1e')
 txt('P99 · '+curMs+' ms',764,86,15,isPass?'#149a58':'#e84c1e','left',700,true)
 // Left: 4 parallel SIMD obsidian execution lanes with live streaming packets
 hwCard(58,146,536,258,true)
 txt('MMAP SHARED ARENA · 4 WORKER THREADS',82,176,12,'#8e95a3','left',700,true)
 txt('LOCK-FREE PASS',570,176,12,'#149a58','right',700,true)
 for(let l=0;l<4;l++){
  const ly=206+l*46
  box(82,ly,488,30,'#101216',8)
  c.strokeStyle='#2a2e39';c.lineWidth=1;c.strokeRect(82,ly,488,30)
  txt('LANE 0'+(l+1),98,ly+15,12,'#8e95a3','left',700,true)
  // Streaming emerald data blocks
  for(let b=0;b<5;b++){
   const prog=((time*1.45+b*.2+l*.13)%1)
   const bx=172+prog*320
   box(bx,ly+7,44,16,'#149a58',4)
  }
  txt('10.5 ms',554,ly+15,12,'#f4f5f7','right',700,true)
 }
 // Right: Live telemetry gauge & memory copy elimination readout
 hwCard(618,146,284,258,true)
 txt('CPU COPY OVERHEAD',642,176,12,'#8e95a3','left',700,true)
 const copyPct=Math.round(64*(1-drop))
 txt(copyPct+'%',642,226,48,copyPct<12?'#149a58':'#e84c1e','left',800,true)
 txt('@{t14} GPU @{t15}',642,268,16,'#f4f5f7','left',600)
 for(let k=0;k<12;k++){
  const on=k<Math.round(3+9*drop)
  box(642+k*19,302,13,38,on?'#149a58':'#262a34',3)
 }
 txt('THROUGHPUT: '+(1.0+11.4*drop).toFixed(1)+'x',642,372,15,'#149a58','left',700,true)
 hwCard(58,426,844,64,true)
 dot(86,458,5.5,'#149a58')
 txt('@{t16}9600 @{t17}',106,458,16,'#f4f5f7','left',600)
 txt('VERIFIED · 120 FPS',876,458,14,'#149a58','right',700,true)
}
// ACT 3 (3.82s - 6.0s): Light Ceramic Architecture Payoff Synthesis
function drawAct3(){
 bg('#f4f1ea');c.drawImage(cache.lightDots,0,0)
 txt('ARCHITECTURE PAYOFF // BEFORE vs. AFTER VERIFICATION',58,52,13,'#5c606a','left',700,true)
 txt('@{t18} 92%@{t19} 12.4 @{t20}',58,92,34,'#16171a','left',800)
 // Left recessed obsidian baseline card (retired)
 hwCard(58,146,356,336,true)
 box(82,170,96,24,'#2c303a',6);txt('RETIRED',130,182,11,'#8e95a3','center',700,true)
 txt('@{t21} · @{t22}',82,224,22,'#f4f5f7','left',700)
 txt('520 ms',82,282,52,'#e84c1e','left',800,true)
 box(82,326,300,14,'#262a34',7);box(82,326,288,14,'#e84c1e',7)
 txt('3 @{t23} · @{t24}',82,374,15,'#8e95a3','left',500)
 txt('1.0x @{t25}',82,434,16,'#8e95a3','left',700,true)
 // Right hero ceramic verified architecture card
 const settle=smooth(time,4.15,4.65),gainBar=smooth(time,4.45,5.55)
 hwCard(442,146,460,336,false,'#149a58')
 box(468,170,118,24,'#149a58',6);txt('PRODUCTION',527,182,11,'#ffffff','center',700,true)
 txt('@{t26} · @{t27}',468,224,24,'#16171a','left',800)
 txt('42 ms',468,282,56,'#149a58','left',800,true)
 txt((1+11.4*settle).toFixed(1)+'x',872,280,48,'#16171a','right',800,true)
 txt('@{t28}',872,318,15,'#149a58','right',700)
 box(468,332,404,14,'#e5e0d5',7);box(468,332,44+360*gainBar,14,'#149a58',7)
 // Live heartbeat conduit pips through 6.0s
 for(let i=0;i<4;i++){
  const px=468+i*102,pulse=.5+.5*sin(time*6-i*.9)
  box(px,374,88,36,'#efebe1',8)
  dot(px+18,392,4+pulse*1.6,'#149a58')
  txt('CH-0'+(i+1),px+32,392,13,'#16171a','left',700,true)
 }
 txt('@{t29} · @{t30} · @{t31}',468,442,15,'#5c606a','left',600)
}
// Composite active layers with physical brushed-titanium occlusion shutter blades
if(w1<1){c.save();c.beginPath();c.rect(0,0,x1+2,540);c.clip();drawAct1();c.restore()}
if(w1>0&&w2<1){
 c.save();c.beginPath()
 const left=Math.max(0,x1),right=w2>0?x2+2:960
 c.rect(left,0,Math.max(0,right-left),540);c.clip();drawAct2();c.restore()
}
if(w2>0){c.save();c.beginPath();c.rect(Math.max(0,x2),0,960-Math.max(0,x2),540);c.clip();drawAct3();c.restore()}
function titaniumShutter(sx,prog,accent){
 if(prog<=.004||prog>=.996)return
 c.save();c.shadowColor='rgba(0,0,0,.42)';c.shadowBlur=28
 const g=c.createLinearGradient(sx-22,0,sx+22,0)
 g.addColorStop(0,'#9da3af');g.addColorStop(.28,'#eef0f4');g.addColorStop(.58,'#c8cdd6');g.addColorStop(1,'#7d8390')
 box(sx-22,0,44,540,g)
 c.restore()
 line(sx-22,0,sx-22,540,'#ffffff',1.5);line(sx+22,0,sx+22,540,'#525866',1.5)
 box(sx-2,0,4,540,accent)
 for(const sy of [44,270,496]){dot(sx-11,sy,3.5,'#5c6270');dot(sx+11,sy,3.5,'#5c6270')}
}
titaniumShutter(x1,w1,'#e84c1e')
titaniumShutter(x2,w2,'#149a58')
```

### CN1 · Rotating paper cut

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Strict 3-color folk paper-cut craft: #F1E8D4 window paper, #C8102E vermilion, #8F0B22 deep crimson
const assets=root.__cn1||(root.__cn1=(()=>{
 function mul32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 const rng=mul32(202601)
 // 1. Once-cached 1920x1080 offscreen window paper + 2000 seeded fibers
 const paperCv=document.createElement('canvas');paperCv.width=1920;paperCv.height=1080
 const pp=paperCv.getContext('2d')
 pp.fillStyle='#F1E8D4';pp.fillRect(0,0,1920,1080)
 for(let i=0;i<2000;i++){
  const x=rng()*1920,y=rng()*1080,len=8+rng()*26,ang=rng()*Math.PI*2
  pp.strokeStyle=i%2?'#B9A98A':'#FFFAF0'
  pp.globalAlpha=.05+rng()*.06;pp.lineWidth=.9+rng()*.9
  pp.beginPath();pp.moveTo(x,y);pp.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);pp.stroke()
 }
 pp.globalAlpha=1
 // 2. Base deep crimson layer (#8F0B22) with destination-out polar folk cutouts (spring swallows & plum filigree)
 const S=920,C=S/2
 const baseCv=document.createElement('canvas');baseCv.width=S;baseCv.height=S
 const bp=baseCv.getContext('2d');bp.translate(C,C)
 bp.fillStyle='#8F0B22'
 bp.beginPath()
 for(let i=0;i<48;i++){
  const a0=i*Math.PI*2/48,a1=(i+.5)*Math.PI*2/48,a2=(i+1)*Math.PI*2/48
  if(!i)bp.moveTo(Math.cos(a0)*436,Math.sin(a0)*436)
  bp.quadraticCurveTo(Math.cos(a1)*454,Math.sin(a1)*454,Math.cos(a2)*436,Math.sin(a2)*436)
 }
 bp.closePath();bp.fill()
 bp.globalCompositeOperation='destination-out';bp.fillStyle='#000'
 // 48 outer rim holes
 for(let i=0;i<48;i++){
  bp.save();bp.rotate(i*Math.PI*2/48)
  bp.beginPath();bp.arc(0,-420,6.5,0,Math.PI*2);bp.fill()
  bp.restore()
 }
 // 8 flying spring swallows + botanical plum-branch arches in outer filigree band
 for(let i=0;i<8;i++){
  bp.save();bp.rotate(i*Math.PI*2/8)
  // Swallow silhouette cutout
  bp.beginPath()
  bp.moveTo(0,-394);bp.quadraticCurveTo(28,-382,58,-402);bp.quadraticCurveTo(36,-364,16,-354)
  bp.lineTo(28,-326);bp.lineTo(6,-342);bp.lineTo(0,-324);bp.lineTo(-6,-342);bp.lineTo(-28,-326)
  bp.lineTo(-16,-354);bp.quadraticCurveTo(-36,-364,-58,-402);bp.quadraticCurveTo(-28,-382,0,-394)
  bp.fill()
  // Flanking plum-blossom 5-petal cutouts
  bp.save();bp.rotate(Math.PI/8)
  for(let k=0;k<5;k++){
   const pa=k*Math.PI*2/5
   bp.beginPath();bp.arc(Math.cos(pa)*13,Math.sin(pa)*13-372,8.5,0,Math.PI*2);bp.fill()
  }
  bp.restore();bp.restore()
 }
 // 24 radial lancet window slots
 for(let i=0;i<24;i++){
  bp.save();bp.rotate(i*Math.PI*2/24)
  bp.beginPath();bp.moveTo(0,-312);bp.quadraticCurveTo(15,-274,0,-236);bp.quadraticCurveTo(-15,-274,0,-312);bp.fill()
  bp.restore()
 }
 bp.beginPath();bp.arc(0,0,164,0,Math.PI*2);bp.fill()
 // 3. Top primary vermilion layer (#C8102E) with destination-out 12-fold peony sawtooth & auspicious medallion
 const topCv=document.createElement('canvas');topCv.width=S;topCv.height=S
 const tp=topCv.getContext('2d');tp.translate(C,C)
 tp.fillStyle='#C8102E'
 tp.beginPath()
 for(let i=0;i<24;i++){
  const a0=i*Math.PI*2/24,a1=(i+.5)*Math.PI*2/24,a2=(i+1)*Math.PI*2/24
  if(!i)tp.moveTo(Math.cos(a0)*338,Math.sin(a0)*338)
  tp.quadraticCurveTo(Math.cos(a1)*362,Math.sin(a1)*362,Math.cos(a2)*338,Math.sin(a2)*338)
 }
 tp.closePath();tp.fill()
 tp.globalCompositeOperation='destination-out';tp.fillStyle='#000'
 // 24 rim teardrops
 for(let i=0;i<24;i++){
  tp.save();tp.rotate(i*Math.PI*2/24)
  tp.beginPath();tp.moveTo(0,-334);tp.quadraticCurveTo(11,-308,0,-290);tp.quadraticCurveTo(-11,-308,0,-334);tp.fill()
  tp.restore()
 }
 // 12 major folk peony petals with fine sawtooth notches + 12 rotated diamonds
 for(let i=0;i<12;i++){
  tp.save();tp.rotate(i*Math.PI*2/12)
  tp.beginPath();tp.moveTo(0,-278);tp.bezierCurveTo(36,-254,32,-192,0,-166);tp.bezierCurveTo(-32,-192,-36,-254,0,-278);tp.fill()
  // Re-leave thin red sawtooth vein inside cutout using source-over after? No, carve flanked crescents for genuine paper bridges!
  tp.restore()
  tp.save();tp.rotate((i+.5)*Math.PI*2/12)
  tp.beginPath();tp.moveTo(0,-260);tp.lineTo(14,-232);tp.lineTo(0,-204);tp.lineTo(-14,-232);tp.closePath();tp.fill()
  for(let s=-3;s<=3;s++){tp.beginPath();tp.arc(s*4.5,-174,2.4,0,Math.PI*2);tp.fill()}
  tp.restore()
 }
 // 12 inner lotus petals
 for(let i=0;i<12;i++){
  tp.save();tp.rotate(i*Math.PI*2/12)
  tp.beginPath();tp.ellipse(0,-126,9.5,24,0,0,Math.PI*2);tp.fill()
  tp.restore()
 }
 // Center open ring + separate upright central medallion so @{t1} always locks upright!
 tp.beginPath();tp.arc(0,0,84,0,Math.PI*2);tp.fill()
 tp.globalCompositeOperation='source-over';tp.fillStyle='#C8102E'
 for(let i=0;i<8;i++){tp.save();tp.rotate(i*Math.PI/4);tp.fillRect(-5,-90,10,24);tp.restore()}
 const coreCv=document.createElement('canvas');coreCv.width=200;coreCv.height=200
 const cp=coreCv.getContext('2d');cp.translate(100,100)
 cp.fillStyle='#C8102E';cp.beginPath();cp.arc(0,0,70,0,Math.PI*2);cp.fill()
 cp.globalCompositeOperation='destination-out';cp.fillStyle='#000'
 cp.strokeStyle='#000';cp.lineWidth=3.5;cp.beginPath();cp.arc(0,0,58,0,Math.PI*2);cp.stroke()
 cp.font='900 76px "Songti SC","STSong",serif';cp.textAlign='center';cp.textBaseline='middle'
 cp.fillText('@{t1}',0,4)
 return {paperCv,baseCv,topCv,coreCv,S}
})())
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
// Draw cached 1920x1080 window paper onto 960x540 logical space
c.drawImage(assets.paperCv,0,0,960,540)
// Warm window-paper lantern illumination from behind the wooden lattice in Beat 3
const lantern=smooth(time,3.4,5.2)
if(lantern>0){
 const lg=c.createRadialGradient(480,270,20,480,270,320)
 lg.addColorStop(0,'rgba(255,250,240,'+(.52*lantern)+')')
 lg.addColorStop(1,'rgba(241,232,212,0)')
 box(0,0,960,540,lg)
}
// Traditional wooden window lattice geometry (strictly #8F0B22 & #C8102E)
const frameIn=smooth(time,0,.9)
c.save();c.globalAlpha=frameIn
c.strokeStyle='#8F0B22';c.lineWidth=4;c.strokeRect(24,22,912,496)
c.strokeStyle='#C8102E';c.lineWidth=1.6;c.strokeRect(34,32,892,476)
// Intricate corner key-fret (@{t2}) & paper-cut corner spandrels unfurling in Beat 2
const cornerOpen=smooth(time,1.9,3.3)
for(const [cx,cy,sx,sy] of [[34,32,1,1],[926,32,-1,1],[34,508,1,-1],[926,508,-1,-1]]){
 c.save();c.translate(cx,cy);c.scale(sx,sy)
 c.strokeStyle='#8F0B22';c.lineWidth=2.4
 c.beginPath();c.moveTo(0,44);c.lineTo(44,44);c.lineTo(44,0);c.stroke()
 c.beginPath();c.moveTo(14,28);c.lineTo(28,28);c.lineTo(28,14);c.lineTo(14,14);c.lineTo(14,21);c.stroke()
 if(cornerOpen>0){
  c.scale(cornerOpen,cornerOpen)
  path('M54 8H126Q102 26 84 48Q66 30 54 8Z','#C8102E')
  dot(78,24,4.5,'#F1E8D4');dot(98,18,3.2,'#F1E8D4')
  path('M8 54V122Q26 98 48 84Q30 66 8 54Z','#C8102E')
  dot(24,78,4.5,'#F1E8D4')
 }
 c.restore()
}
c.restore()
// Beat 1 -> Beat 2 -> Beat 3: Fold-by-fold radial unfolding -> counter-rotating multi-ring lattice
const unfold1=smooth(time,.08,.75)   // First wedge appears
const unfold2=smooth(time,.55,1.25)  // Unfolds 1 -> 2 halves
const unfold4=smooth(time,1.05,1.75) // Unfolds 2 -> 4 quadrants
const unfold8=smooth(time,1.55,2.25) // Full 8-fold rosette flat & crisp
const spin=smooth(time,2.0,6.0)
const rotBase=spin*.26,rotTop=-spin*.34
const cx=480,cy=270,drawR=236
function drawFoldedLayer(img,rot,scaleR,shadowY){
 c.save();c.translate(cx,cy)
 if(unfold8>=.995){
  c.save()
  c.shadowOffsetX=3;c.shadowOffsetY=shadowY;c.shadowBlur=7;c.shadowColor='rgba(60,12,18,.28)'
  c.rotate(rot);c.drawImage(img,-scaleR,-scaleR,scaleR*2,scaleR*2)
  c.restore()
 }else{
  // Authentic fold-by-fold symmetry unfolding across 8 sectors
  const activeSectors=unfold4>0?(unfold8>0?8:4):(unfold2>0?2:1)
  for(let s=0;s<8;s++){
   let f=0
   if(s===0)f=unfold1
   else if(s===1)f=unfold2
   else if(s<4)f=unfold4
   else f=unfold8
   if(f<=.01)continue
   c.save()
   const baseAng=Math.floor(s/2)*(pi/2)+(s%2?pi/4:0)
   c.rotate(s*pi/4)
   c.scale(1,s%2?f:1)
   if(s>=1&&f<.99)c.globalAlpha=.75+.25*f
   c.beginPath();c.moveTo(0,0);c.arc(0,0,scaleR+12,-pi/8-.01,pi/8+.01);c.closePath();c.clip()
   c.shadowOffsetX=2;c.shadowOffsetY=shadowY*.7;c.shadowBlur=5;c.shadowColor='rgba(60,12,18,.24)'
   c.rotate(-s*pi/4+rot)
   c.drawImage(img,-scaleR,-scaleR,scaleR*2,scaleR*2)
   c.restore()
   // Crisp paper fold-crease shadow line that softens once flat
   if(f<.98){
    c.save();c.rotate(s*pi/4-pi/8)
    line(0,0,scaleR*.95,0,'rgba(143,11,34,'+(.38*(1-unfold8))+')',1.2)
    c.restore()
   }
  }
 }
 c.restore()
}
const popScale=.84+.16*unfold1
drawFoldedLayer(assets.baseCv,rotBase,drawR*popScale,5.5)
drawFoldedLayer(assets.topCv,rotTop,drawR*.88*popScale,4.5)
drawFoldedLayer(assets.coreCv,0,46*popScale,3.5)
// Beat 3 (3.6s - 6.0s): Vertical carved folk inscription & yin-carved vermilion square seal
const sealIn=smooth(time,3.65,4.45)
if(sealIn>0){
 c.save();c.globalAlpha=sealIn
 const charsL=['@{t3}','@{t4}','@{t5}','@{t6}'],charsR=['@{t1}','@{t7}','@{t8}','@{t9}']
 c.font='800 28px "Songti SC","STSong",serif';c.textAlign='center';c.textBaseline='middle'
 charsL.forEach((ch,i)=>{
  const fy=smooth(time,3.5+i*.14,4.1+i*.14)
  c.globalAlpha=fy;c.fillStyle='#8F0B22';c.fillText(ch,118,162+i*46)
 })
 charsR.forEach((ch,i)=>{
  const fy=smooth(time,3.7+i*.14,4.3+i*.14)
  c.globalAlpha=fy;c.fillStyle='#8F0B22';c.fillText(ch,842,150+i*46)
 })
 // Crisp stamped vermilion seal chop (#C8102E + #F1E8D4 carved relief, zero 4th color!)
 const st=smooth(time,4.15,4.55),sc=1.28-.28*st
 c.globalAlpha=st;c.translate(842,374);c.scale(sc,sc)
 box(-26,-26,52,52,'#C8102E',3)
 c.strokeStyle='#F1E8D4';c.lineWidth=1.8;c.strokeRect(-21,-21,42,42)
 c.fillStyle='#F1E8D4';c.font='700 17px "Songti SC","STSong",serif'
 c.fillText('@{t10}',0,-8);c.fillText('@{t11}',0,12)
 c.restore()
}
```

### CN2 · Dry ink on rice paper

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Song-dynasty xuan-paper shanshui scroll: >=45% breathing negative space, deterministic ink bleed & feibai
const scroll=root.__cn2||(root.__cn2=(()=>{
 function mul32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 const rng=mul32(1088)
 const cv=document.createElement('canvas');cv.width=1120;cv.height=540
 const p=cv.getContext('2d')
 const g=p.createLinearGradient(0,0,1120,540)
 g.addColorStop(0,'#F6F1E5');g.addColorStop(.55,'#F3EDE0');g.addColorStop(1,'#EAE1CE')
 p.fillStyle=g;p.fillRect(0,0,1120,540)
 // Aged xuan-paper mulberry bark fibers & faint foxing specks
 for(let i=0;i<1800;i++){
  const x=rng()*1120,y=rng()*540,l=5+rng()*22,a=rng()*Math.PI*2
  p.strokeStyle=i%3?'rgba(140,137,130,.07)':'rgba(255,252,244,.14)'
  p.lineWidth=.8+rng()*.7
  p.beginPath();p.moveTo(x,y);p.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);p.stroke()
 }
 // Pre-generated radial harmonic ink-bleed lobe parameters
 const blobs=[]
 for(let i=0;i<9;i++){
  blobs.push({p1:rng()*6.28,p2:rng()*6.28,p3:rng()*6.28})
 }
 return {cv,blobs}
})())
const expoOut=x=>{const k=clamp(x);return k===1?1:1-Math.pow(2,-10*k)}
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
// Gentle horizontal handscroll camera drift across 0-6s
const camX=-52*smooth(time,.3,5.8)
c.save()
c.drawImage(scroll.cv,camX,0)
c.translate(camX,0)
// Deterministic radial-harmonic ink wash blob: r(theta)=R*(1+0.14*sin(3t+p1)+0.08*cos(7t+p2))
function inkWashBlob(cx,cy,rx,ry,idx,prog,col,baseAlpha){
 if(prog<=.01)return
 const b=scroll.blobs[idx%scroll.blobs.length],e=expoOut(prog)
 for(let ringIdx=0;ringIdx<3;ringIdx++){
  const sc=(.62+ringIdx*.21)*(.35+.65*e)
  const al=baseAlpha*(.55-.15*ringIdx)*(.5+.5*e)
  c.save();c.globalAlpha=al;c.fillStyle=col
  c.beginPath()
  for(let k=0;k<=48;k++){
   const th=k*pi*2/48
   const harm=1+.14*sin(3*th+b.p1)+.08*cos(7*th+b.p2)+.04*sin(11*th+b.p3)
   const px=cx+cos(th)*rx*sc*harm,py=cy+sin(th)*ry*sc*harm
   k?c.lineTo(px,py):c.moveTo(px,py)
  }
  c.closePath();c.fill();c.restore()
 }
}
// Beat 1 (0.0s - 2.2s): Distant Song-dynasty misty peaks + dry-brush feibai cliff & pine
// Upper-right & center-top kept open (>=45% breathing negative space)
inkWashBlob(230,248,190,82,0, (time-.05)/1.8,'#8C8982',.42)
inkWashBlob(395,232,165,94,1, (time-.22)/1.8,'#8C8982',.36)
inkWashBlob(145,305,175,92,2, (time-.40)/1.9,'#4B4A47',.48)
// Layered distant mountain silhouette wash
function shanshuiRidge(pts,yFloor,col,al,prog){
 if(prog<=.01)return
 c.save();c.globalAlpha=al*smooth(prog,0,1)
 c.beginPath();c.moveTo(pts[0][0],yFloor)
 for(let i=0;i<pts.length;i++){
  const [x,y]=pts[i]
  if(i<pts.length-1){
   const [nx,ny]=pts[i+1]
   c.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2)
  }else c.lineTo(x,y)
 }
 c.lineTo(pts[pts.length-1][0],yFloor);c.closePath()
 const g=c.createLinearGradient(0,120,0,yFloor)
 g.addColorStop(0,col);g.addColorStop(.72,'rgba(140,137,130,.12)');g.addColorStop(1,'rgba(243,237,224,0)')
 c.fillStyle=g;c.fill();c.restore()
}
shanshuiRidge([[10,282],[118,214],[215,172],[318,228],[420,184],[535,256],[665,296]],360,'#8C8982',.52,time/1.7)
shanshuiRidge([[-10,336],[86,256],[178,238],[274,286],[386,318]],410,'#4B4A47',.68,(time-.35)/1.7)
// Dry-brush Feibai (@{t1}) helper: 6 parallel micro-strands along Bezier with staggered fibrous gaps
function feibaiStroke(p0,p1,p2,p3,prog,wMax,col='#1A1918'){
 if(prog<=.01)return
 const p=clamp(prog)
 for(let s=0;s<6;s++){
  const off=(s-2.5)*1.65,strandEnd=clamp(p*1.12-s*.035)
  if(strandEnd<=0)continue
  c.save()
  c.strokeStyle=col;c.globalAlpha=(.86-Math.abs(s-2.5)*.14)
  c.lineWidth=Math.max(.8,(wMax-Math.abs(s-2.5)*.85))
  c.lineCap='round'
  if(s===0||s===5)c.setLineDash([18+s*3,5+s,26,7])
  else if(s===1||s===4)c.setLineDash([42,4,28,3])
  c.beginPath()
  const steps=32,lim=Math.max(1,Math.round(steps*strandEnd))
  for(let i=0;i<=lim;i++){
   const u0=i/steps,iu=1-u0
   const bx=iu*iu*iu*p0[0]+3*iu*iu*u0*p1[0]+3*iu*u0*u0*p2[0]+u0*u0*u0*p3[0]
   const by=iu*iu*iu*p0[1]+3*iu*iu*u0*p1[1]+3*iu*u0*u0*p2[1]+u0*u0*u0*p3[1]
   const nx=off*.6,ny=off+sin(u0*14+s)*1.1
   i?c.lineTo(bx+nx,by+ny):c.moveTo(bx+nx,by+ny)
  }
  c.stroke();c.restore()
 }
}
// Grounded Song-dynasty foreground cliff ink-wash mass + crisp dry-brush feibai contours
shanshuiRidge([[-20,468],[56,348],[144,316],[244,368],[322,442]],492,'#1A1918',.46,(time-.42)/1.5)
feibaiStroke([18,452],[72,338],[146,312],[248,368],smooth(time,.45,1.85),3.4,'#1A1918')
feibaiStroke([54,478],[124,386],[198,374],[312,424],smooth(time,.70,2.05),2.6,'#4B4A47')
// Axe-cut texture strokes (@{t2}) on cliff face
feibaiStroke([88,362],[112,388],[132,412],[148,438],smooth(time,.95,1.95),2.1,'#4B4A47')
feibaiStroke([138,348],[162,374],[182,396],[206,418],smooth(time,1.05,2.05),1.9,'#4B4A47')
// Gnarled pine trunk & needle clusters reaching from left cliff into the void
feibaiStroke([106,356],[152,306],[214,294],[286,312],smooth(time,1.15,2.35),2.8,'#1A1918')
feibaiStroke([192,304],[224,274],[256,268],[296,278],smooth(time,1.45,2.50),1.8,'#1A1918')
const pineIn=smooth(time,1.55,2.65)
if(pineIn>0){
 for(const [nx,ny,r] of [[254,272,18],[286,278,16],[292,308,19],[228,294,15]]){
  c.save();c.globalAlpha=pineIn*.82
  for(let k=0;k<9;k++){
   const a=-pi+.14+k*.31
   line(nx,ny,nx+cos(a)*r,ny+sin(a)*r*.75,'#1A1918',1.35)
  }
  c.restore()
 }
}
// Beat 2 (1.9s - 4.2s): Drifting valley mist + gliding fishing skiff + flying wild geese
for(let m=0;m<3;m++){
 const mx=160+m*145+sin(time*.45+m)*28+time*14,my=298+m*26
 const mistA=smooth(time,1.3+m*.3,2.6+m*.3)*.58
 if(mistA>0){
  const mg=c.createRadialGradient(mx,my,10,mx,my,155)
  mg.addColorStop(0,'rgba(243,237,224,'+mistA+')');mg.addColorStop(1,'rgba(243,237,224,0)')
  box(mx-160,my-50,320,100,mg)
 }
}
// Gliding scholar skiff on open water negative space
const boatIn=smooth(time,1.85,2.85)
const bx=352+time*32,by=426+sin(time*1.9)*2.2
if(boatIn>0){
 c.save();c.globalAlpha=boatIn;c.translate(bx,by);c.rotate(sin(time*1.7)*.018)
 // Water reflection ripples
 for(let r=0;r<3;r++){
  const rw=42+r*22+sin(time*2.6+r)*6
  line(-rw*.5,10+r*6,rw*.6,10+r*6,'rgba(75,74,71,'+(.32-r*.08)+')',1.1)
 }
 // Curved ink hull, woven canopy, and oarsman silhouette
 path('M-54 0Q-12 11 58 -3Q32 9 -38 8Z','#1A1918')
 path('M-16 -1Q0 -22 22 -1','rgba(75,74,71,.82)',2.2)
 path('M-14 -1Q0 -19 20 -1Z','rgba(75,74,71,.36)')
 dot(-28,-13,3.2,'#1A1918')
 path('M-33 -9L-23 -9L-20 2L-35 2Z','#1A1918')
 path('M-35 -14L-21 -14L-28 -19Z','#4B4A47')
 line(-22,-5,-46,13,'#4B4A47',1.4)
 c.restore()
}
// 5 ink-brush wild geese banking across the upper sky void
const birdsIn=smooth(time,2.15,3.25)
if(birdsIn>0){
 for(let b=0;b<5;b++){
  const gx=430+b*34+time*24,gy=158-b*13+sin(time*3.2+b)*3.5
  const flap=.45+.55*sin(time*6.4+b*1.1),sc=.88-b*.08
  c.save();c.globalAlpha=birdsIn*(.92-b*.1);c.translate(gx,gy);c.scale(sc,sc)
  path(`M-13 ${-5*flap}Q-5 ${-10*flap} 0 0Q6 ${-10*flap} 14 ${-4*flap}`,'#1A1918',1.9)
  c.restore()
 }
}
c.restore()
// Beat 3 (3.4s - 6.0s): Vertical calligraphy brushed character-by-character + single #B82925 seal chop
const col1=['@{t3}','@{t4}','@{t5}','@{t6}','@{t7}'],col2=['@{t8}','@{t9}','@{t10}','@{t11}','@{t12}']
function brushColumn(chars,x,y0,tStart){
 chars.forEach((ch,i)=>{
  const p=smooth(time,tStart+i*.22,tStart+.38+i*.22)
  if(p<=0)return
  c.save()
  c.beginPath();c.rect(x-24,y0+i*42-22,48,44*p);c.clip()
  c.globalAlpha=.92*p
  c.fillStyle='#1A1918';c.textAlign='center';c.textBaseline='middle'
  c.font='700 28px "Kaiti SC","STKaiti","Songti SC",serif'
  c.fillText(ch,x,y0+i*42)
  c.restore()
 })
}
brushColumn(col1,874,94,3.25)
brushColumn(col2,824,116,3.85)
// Single authentic cinnabar seal chop (#B82925) stamping at t=4.4s
const chop=smooth(time,4.35,4.78)
if(chop>0){
 c.save();c.globalAlpha=chop
 const sc=1.22-.22*chop
 c.translate(824,358);c.scale(sc,sc)
 box(-16,-24,32,48,'#B82925',2.5)
 c.strokeStyle='#F3EDE0';c.lineWidth=1.2;c.strokeRect(-13,-21,26,42)
 c.fillStyle='#F3EDE0';c.textAlign='center';c.textBaseline='middle'
 c.font='700 13px "Songti SC",serif'
 c.fillText('@{t13}',0,-9);c.fillText('@{t14}',0,10)
 c.restore()
}
```

### CN3 · Minerals, porcelain and shadows

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mural=root.__cn3||(root.__cn3=(()=>{
 function mul32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 const rng=mul32(3099),cv=document.createElement('canvas');cv.width=960;cv.height=540
 const p=cv.getContext('2d')
 p.fillStyle='#1C3852';p.fillRect(0,0,960,540)
 p.fillStyle='#F6F8FA';p.fillRect(16,14,928,512)
 p.fillStyle='#EADBC2';p.fillRect(42,40,876,460)
 p.strokeStyle='#1C448E';p.lineWidth=2.4;p.strokeRect(20,18,920,504);p.strokeRect(38,36,884,468)
 p.lineWidth=1.5
 for(let x=46;x<910;x+=24)for(const y of [22,506]){
  p.beginPath();p.moveTo(x,y+10);p.lineTo(x,y+2);p.lineTo(x+16,y+2);p.lineTo(x+16,y+10);p.lineTo(x+6,y+10);p.lineTo(x+6,y+6);p.lineTo(x+11,y+6);p.stroke()
 }
 for(const [cx,cy] of [[29,27],[931,27],[29,513],[931,513]]){
  p.fillStyle='#4A74B8';p.beginPath();p.arc(cx,cy,7,0,Math.PI*2);p.fill()
  p.fillStyle='#F6F8FA';p.beginPath();p.arc(cx,cy,2.8,0,Math.PI*2);p.fill()
 }
 for(let i=0;i<2400;i++){
  p.fillStyle=i%3===0?'rgba(35,28,24,.045)':i%3===1?'rgba(255,248,232,.07)':'rgba(42,92,122,.035)'
  p.fillRect(42+rng()*876,40+rng()*460,1.6,1.6)
 }
 return {cv}
})())
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
c.drawImage(mural.cv,0,0)
const lampOn=smooth(time,.05,1.25),flicker=1+.028*sin(time*11.3)+.018*cos(time*17.7)
const scrG=c.createRadialGradient(470+sin(time*1.4)*14,266+cos(time*1.9)*8,22,480,270,455)
scrG.addColorStop(0,'#FFF4D9');scrG.addColorStop(.45,'#F5E6C8');scrG.addColorStop(.82,'#DEC193');scrG.addColorStop(1,'#B58852')
box(54,50,852,440,scrG,8)
if(lampOn<1){c.save();c.globalAlpha=1-lampOn;box(54,50,852,440,'#231C18',8);c.restore()}
c.save();c.beginPath();c.roundRect(54,50,852,440,8);c.clip()
c.save();c.globalAlpha=.16*(2-flicker);box(54,50,852,440,'#231C18');c.restore()
const haloOpen=smooth(time,.2,1.9),haloSpin=time*.14
local(472,244,0,()=>{
 c.save();c.globalAlpha=.76*haloOpen
 local(0,0,haloSpin,()=>{
  ring(0,0,188*haloOpen,'#2A5C7A',2.5);ring(0,0,166*haloOpen,'#3D7A68',4)
  for(let i=0;i<24;i++)local(0,0,i*pi*2/24,()=>path(`M0 ${-168*haloOpen}L${8*haloOpen} ${-186*haloOpen}L0 ${-194*haloOpen}L${-8*haloOpen} ${-186*haloOpen}Z`,i%2?'#C44832':'#2A5C7A'))
 })
 local(0,0,-haloSpin*1.35,()=>{
  ring(0,0,126*haloOpen,'#C99342',2.2)
  for(let i=0;i<12;i++)local(0,0,i*pi*2/12,()=>path(`M0 ${-92*haloOpen}Q${16*haloOpen} ${-112*haloOpen} 0 ${-126*haloOpen}Q${-16*haloOpen} ${-112*haloOpen} 0 ${-92*haloOpen}Z`,i%3===0?'#C44832':i%3===1?'#3D7A68':'#2A5C7A'))
 })
 ring(0,0,66*haloOpen,'#C44832',1.8);c.restore()
})
function mineralCloud(x,y,sc,col,al){
 c.save();c.globalAlpha=al;c.translate(x,y);c.scale(sc,sc)
 path('M-58 8Q-46 -16 -22 -10Q-8 -32 20 -18Q44 -24 56 -2Q72 4 64 18H-54Q-68 18 -58 8Z',col)
 path('M-42 10Q-24 -4 -4 6Q16 -8 38 8','#F5E6C8',2);c.restore()
}
mineralCloud(146+sin(time*.7)*16,128,.92,'#2A5C7A',.46*haloOpen)
mineralCloud(784-sin(time*.6)*18,146,.85,'#3D7A68',.44*haloOpen)
mineralCloud(164+cos(time*.8)*14,418,1.05,'#C99342',.42*haloOpen)
const enter1=smooth(time,.35,1.85)
const px=370+(1-enter1)*(-180)+smooth(time,2.0,4.5)*54+sin(time*1.6)*14,py=252+cos(time*2.2)*11
for(const [col,offY,amp,ph,w] of [['#2A5C7A',-36,28,0,9.5],['#C44832',6,24,1.8,8.5],['#3D7A68',42,21,3.4,7.5]]){
 c.save();c.globalAlpha=.78*enter1;c.beginPath()
 for(let s=0;s<=28;s++){
  const u0=s/28,rx=px-28-u0*255,ry=py+offY+sin(u0*4.6-time*3.1+ph)*amp*u0
  s?c.lineTo(rx,ry):c.moveTo(rx,ry)
 }
 c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()
 c.strokeStyle='#EADBC2';c.lineWidth=1.3;c.stroke();c.restore()
}
function limbSeg(len,th,col,trimCol){
 c.save();c.globalAlpha=.88;box(-4,-th/2,len+8,th,col,th/2)
 c.strokeStyle='#231C18';c.lineWidth=1.6;c.beginPath();c.roundRect(-4,-th/2,len+8,th,th/2);c.stroke()
 for(let x=10;x<len-6;x+=11)dot(x,0,2.1,'#F5E6C8')
 line(4,0,len-4,0,trimCol,1.1);c.restore()
 dot(0,0,3.8,'#C99342');ring(0,0,3.8,'#231C18',1);dot(0,0,1.4,'#231C18')
}
const torsoTilt=-.14+.12*sin(time*1.8)+.1*smooth(time,2.0,3.6)
local(px,py,torsoTilt,()=>{
 c.scale(1.24,1.24)
 const legSwing=.18*sin(time*2.3)+.16*smooth(time,1.8,3.4)
 local(-6,34,legSwing,()=>{
  c.save();c.globalAlpha=.86
  path('M-16 0L22 -4L52 84Q18 98 -28 76Z','#3D7A68');path('M-16 0L22 -4L52 84Q18 98 -28 76Z','#231C18',1.8)
  path('M-8 14L16 12L36 68L-16 62Z','#C44832')
  for(const [hx,hy] of [[6,28],[16,46],[-2,44],[10,60]])dot(hx,hy,3.2,'#F5E6C8')
  path('M36 82Q54 78 60 68Q58 90 34 90Z','#231C18');c.restore()
  dot(0,0,4,'#C99342');ring(0,0,4,'#231C18',1)
 })
 c.save();c.globalAlpha=.9
 path('M-18 -30L20 -30L16 36L-16 36Z','#C44832');path('M-18 -30L20 -30L16 36L-16 36Z','#231C18',1.8)
 path('M-22 -28Q0 -10 22 -28L16 -14Q0 -2 -16 -14Z','#2A5C7A')
 for(let y=-6;y<=22;y+=10)dot(0,y,2.6,'#F5E6C8')
 c.restore()
 local(10,-12,-.52+.1*sin(time*2.8),()=>{
  c.save();c.globalAlpha=.92
  path('M-14 0Q-16 -28 0 -36Q16 -28 14 0Q12 22 0 26Q-12 22 -14 0Z','#C99342')
  path('M-14 0Q-16 -28 0 -36Q16 -28 14 0Q12 22 0 26Q-12 22 -14 0Z','#231C18',1.8)
  box(-3,-78,6,44,'#231C18',2);dot(0,-6,5,'#F5E6C8');ring(0,-6,5,'#C44832',1.4)
  for(let s=-2;s<=2;s+=2)line(s,-72,s,18,'#231C18',.8)
  c.restore()
 })
 local(2,-42,.09*sin(time*2.4-.6),()=>{
  ring(0,-10,26,'#C99342',2.2)
  path('M-12 8Q-15 -14 0 -18Q16 -16 18 -2L22 2L17 6Q15 15 2 15Z','#EADBC2')
  path('M-12 8Q-15 -14 0 -18Q16 -16 18 -2L22 2L17 6Q15 15 2 15Z','#231C18',1.7)
  path('M-14 4Q-18 -18 2 -22Q14 -22 14 -10Q2 -12 -6 2Z','#231C18');line(6,-4,13,-4,'#231C18',1.8)
  path('M-12 -18L-18 -36L-5 -27L3 -42L10 -27L20 -34L13 -16Z','#C99342')
  path('M-12 -18L-18 -36L-5 -27L3 -42L10 -27L20 -34L13 -16Z','#231C18',1.4)
  dot(3,-28,2.6,'#C44832');dot(0,12,3.5,'#C99342');ring(0,12,3.5,'#231C18',1)
 })
 const shL=-2.15+.36*sin(time*3.1),elL=1.25+.42*cos(time*3.1)
 local(-16,-24,shL,()=>{
  limbSeg(36,10,'#2A5C7A','#F5E6C8')
  local(36,0,elL,()=>{limbSeg(34,8.5,'#C44832','#F5E6C8');c.save();c.rotate(-shL-elL-torsoTilt);line(32,0,12,240,'rgba(35,28,24,.52)',1.6);c.restore()})
 })
 const shR=-.58+.32*cos(time*2.7),elR=-.72+.35*sin(time*2.7)
 local(16,-24,shR,()=>{
  limbSeg(38,10,'#2A5C7A','#F5E6C8')
  local(38,0,elR,()=>{limbSeg(34,8.5,'#3D7A68','#F5E6C8');c.save();c.rotate(-shR-elR-torsoTilt);line(32,0,54,250,'rgba(35,28,24,.52)',1.6);c.restore()})
 })
 c.save();c.rotate(-torsoTilt);line(0,8,-16,240,'rgba(35,28,24,.45)',1.8);c.restore()
})
const deerIn=smooth(time,1.95,3.45)
if(deerIn>0){
 const dx=686+(1-deerIn)*210+sin(time*1.5)*10,dy=338+cos(time*2.6)*7
 local(dx,dy,-.06*sin(time*2.2),()=>{
  c.save();c.scale(1.22,1.22);c.globalAlpha=.88*deerIn
  path('M-38 -8Q-10 -22 28 -10Q42 4 32 18H-32Q-46 10 -38 -8Z','#C99342')
  path('M-38 -8Q-10 -22 28 -10Q42 4 32 18H-32Q-46 10 -38 -8Z','#231C18',1.7)
  for(const sx of [-18,-4,10,20])dot(sx,2,2.8,'#F5E6C8')
  local(-30,-8,-.22+.12*sin(time*2.4),()=>{
   path('M-6 6L-22 -36L-8 -42L8 2Z','#C99342');path('M-22 -36L-42 -32L-38 -24L-16 -26Z','#EADBC2')
   path('M-18 -40Q-24 -64 -8 -74M-19 -54Q-34 -60 -38 -72M-14 -58Q-2 -64 2 -74','#231C18',2.2)
   dot(-28,-31,2,'#231C18');dot(0,0,3.2,'#C44832')
  })
  const stride=.42*sin(time*3.4)
  local(-26,14,-.5+stride,()=>limbSeg(34,6.5,'#2A5C7A','#F5E6C8'))
  local(-14,14,-.2-stride*.7,()=>limbSeg(32,6.5,'#3D7A68','#F5E6C8'))
  local(22,14,.45-stride,()=>limbSeg(36,7,'#C44832','#F5E6C8'))
  line(-8,8,-14,165,'rgba(35,28,24,.46)',1.5);line(20,10,32,165,'rgba(35,28,24,.46)',1.5)
  c.restore()
 })
}
const dustIn=smooth(time,3.5,4.8)
if(dustIn>0)for(let i=0;i<34;i++){
 const mx=90+rand(i*13)*780,my=470-((rand(i*29)*380+time*(22+rand(i)*18))%400)
 c.save();c.globalAlpha=dustIn*(.35+.65*Math.abs(sin(time*3.2+i)))*.78
 dot(mx,my,1.4+rand(i+7)*1.8,i%3===0?'#C44832':'#C99342');c.restore()
}
const tagIn=smooth(time,3.8,4.65)
if(tagIn>0){
 c.save();c.globalAlpha=tagIn;box(836,76,46,184,'#EADBC2',3)
 c.strokeStyle='#231C18';c.lineWidth=1.8;c.strokeRect(836,76,46,184)
 c.strokeStyle='#C44832';c.lineWidth=1;c.strokeRect(840,80,38,176)
 c.fillStyle='#231C18';c.textAlign='center';c.textBaseline='middle';c.font='700 18px "Songti SC","STSong",serif'
 ;['@{t1}','@{t2}','@{t3}','@{t4}','@{t5}','@{t6}'].forEach((ch,i)=>c.fillText(ch,859,102+i*26))
 c.restore()
}
c.restore()
c.strokeStyle='#231C18';c.lineWidth=3.2;c.strokeRect(54,50,852,440)
```

### EI1 · Pen hatching on warm paper

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Warm ivory archival paper (#f4f1ea) + fountain-pen cross-hatching (#15161a / #4a4e57) + Signal Vermilion (#e84c1e)
const paperSheet=root.__ei1||(root.__ei1=(()=>{
 function mul32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 const rng=mul32(4107)
 const cv=document.createElement('canvas');cv.width=960;cv.height=540
 const p=cv.getContext('2d')
 const g=p.createLinearGradient(0,0,960,540)
 g.addColorStop(0,'#f7f4ed');g.addColorStop(1,'#eee9dd')
 p.fillStyle=g;p.fillRect(0,0,960,540)
 for(let i=0;i<2200;i++){
  const x=rng()*960,y=rng()*540,l=4+rng()*16,a=rng()*Math.PI*2
  p.strokeStyle=i%2?'rgba(21,22,26,.042)':'rgba(255,255,255,.16)'
  p.lineWidth=.8
  p.beginPath();p.moveTo(x,y);p.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);p.stroke()
 }
 return cv
})())
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
c.drawImage(paperSheet,0,0)
// Helper: progressive fountain-pen line & hatched polygon
function penLine(x0,y0,x1,y1,prog,col='#15161a',lw=1.5){
 if(prog<=0)return
 const p=clamp(prog)
 c.save();c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round'
 c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+(x1-x0)*p,y0+(y1-y0)*p);c.stroke();c.restore()
}
function hatchPoly(pts,angle,spacing,prog,col='#4a4e57',lw=.95){
 if(prog<=.01)return
 c.save()
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip()
 let minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9
 for(const [x,y] of pts){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y}
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2,diag=Math.hypot(maxX-minX,maxY-minY)
 c.translate(cx,cy);c.rotate(angle)
 const total=Math.ceil(diag/spacing),lim=Math.round(total*clamp(prog))
 c.strokeStyle=col;c.lineWidth=lw
 c.beginPath()
 for(let i=0;i<lim;i++){
  const lx=-diag/2+i*spacing
  c.moveTo(lx,-diag/2);c.lineTo(lx,diag/2)
 }
 c.stroke();c.restore()
}
// Outer archival plate drafting borders & ruler ticks (stay razor-sharp while left viewport zooms!)
const frameP=smooth(time,0,.65)
c.save();c.globalAlpha=frameP
c.strokeStyle='#15161a';c.lineWidth=1.8;c.strokeRect(36,32,888,476)
c.lineWidth=.8;c.strokeRect(42,38,876,464)
line(42,84,918,84,'#15161a',1);line(604,84,604,502,'#15161a',1)
for(let x=60;x<600;x+=20)line(x,496,x,x%100===0?486:491,'#4a4e57',.9)
c.fillStyle='#15161a';c.textAlign='left';c.font='700 13px "Menlo",monospace'
c.fillText('ARCHIVAL PLATE NO. 04 // CHRONOMETER ESCAPEMENT CUTAWAY',58,64)
c.textAlign='right';c.fillStyle='#4a4e57';c.fillText('SCALE 5:1 · FOUNTAIN NIB 0.25mm',900,64)
c.restore()
const contourP=smooth(time,.15,1.65),hatch1=smooth(time,1.65,3.05),hatch2=smooth(time,2.25,3.55)
// Zoomed inspection pan clipped cleanly inside left cutaway viewport (44..602 x 86..498)
const inspect=smooth(time,3.55,5.05),zScale=1+.34*inspect
c.save();c.beginPath();c.rect(44,86,558,412);c.clip()
c.translate(324,268);c.scale(zScale,zScale);c.translate(-(324*(1-inspect)+332*inspect),-(268*(1-inspect)+246*inspect))
const topFace=[[118,358],[284,274],[498,366],[332,450]]
const leftFace=[[118,358],[332,450],[332,484],[118,392]]
const rightFace=[[332,450],[498,366],[498,400],[332,484]]
const groundShadow=[[498,400],[568,424],[394,500],[332,484]]
hatchPoly(groundShadow,.68,4.2,hatch1,'rgba(21,22,26,.42)',.9)
hatchPoly(groundShadow,-.52,5.5,hatch2,'rgba(74,78,87,.35)',.8)
for(const poly of [topFace,leftFace,rightFace]){
 c.save();c.fillStyle='#f6f3eb';c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.restore()
}
hatchPoly(leftFace,.78,4.5,hatch1,'#4a4e57',.95)
hatchPoly(rightFace,.78,3.6,hatch1,'#15161a',1.0)
hatchPoly(rightFace,-.78,4.6,hatch2,'#4a4e57',.9)
for(const poly of [topFace,leftFace,rightFace])for(let i=0;i<poly.length;i++){
 const a=poly[i],b=poly[(i+1)%poly.length]
 penLine(a[0],a[1],b[0],b[1],clamp(contourP*1.3-i*.08),'#15161a',1.6)
}
const secFace=[[136,184],[238,142],[238,208],[184,232],[184,352],[136,374]]
c.save();c.fillStyle='#f4f1ea';c.beginPath();secFace.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.restore()
hatchPoly(secFace,-.785,4.2,hatch1,'#15161a',1.05)
for(let i=0;i<secFace.length;i++){
 const a=secFace[i],b=secFace[(i+1)%secFace.length]
 penLine(a[0],a[1],b[0],b[1],smooth(time,.35+i*.08,1.25+i*.08),'#15161a',1.8)
}
const tickStep=Math.floor(time*3.2),tickFrac=clamp((time*3.2-tickStep)/.28),wheelAng=(tickStep+ease(tickFrac))*(pi*2/15)
const wx=292,wy=284,wr=82,wheelDraw=smooth(time,.45,1.8)
if(wheelDraw>0){
 c.save();c.translate(wx,wy)
 c.save();c.globalAlpha=hatch1*.55;ring(3,8,wr,'#4a4e57',4.5);c.restore()
 c.rotate(wheelAng)
 ring(0,0,wr*.76,'#15161a',1.8*wheelDraw,0,pi*2*wheelDraw)
 ring(0,0,wr*.22,'#15161a',1.8*wheelDraw,0,pi*2*wheelDraw)
 for(let s=0;s<Math.round(5*wheelDraw);s++)local(0,0,s*pi*2/5,()=>{
  line(-4,wr*.22,-2.5,wr*.76,'#15161a',1.5);line(4,wr*.22,2.5,wr*.76,'#15161a',1.5)
  if(hatch1>0)for(let h=22;h<60;h+=5)line(-3,h,3,h+3,'#4a4e57',.85)
 })
 for(let k=0;k<Math.round(15*wheelDraw);k++)local(0,0,k*pi*2/15,()=>path(`M-3.5 ${-wr*.76}L4 ${-wr*1.04}L10 ${-wr*.98}L4.5 ${-wr*.75}`,'#15161a',1.55))
 dot(0,0,5,'#15161a');dot(0,0,2,'#f4f1ea');c.restore()
}
const forkRock=(tickStep%2?1:-1)*(.16*ease(tickFrac)-.08),forkDraw=smooth(time,.75,1.95)
if(forkDraw>0)local(386,224,forkRock,()=>{
 c.save();c.globalAlpha=forkDraw
 for(const d of ['M0 0L-58 -18L-72 4L-52 8L-10 -4Z','M0 0L-18 56L-38 72L-26 46L-6 6Z','M0 -5L74 -22L78 -12L2 5Z']){path(d,'#f4f1ea');path(d,'#15161a',1.7)}
 if(hatch2>0)for(let s=10;s<66;s+=6)line(s,-4-s*.22,s+3,3-s*.22,'#4a4e57',.85)
 path('M-70 1L-78 13L-68 15L-61 4Z','#e84c1e');path('M-35 67L-47 75L-42 82L-30 73Z','#e84c1e')
 dot(0,0,6.5,'#15161a');dot(0,0,2.5,'#f4f1ea');c.restore()
})
const balAng=.58*sin(time*10.05),bx=492,by=198,br=66,balDraw=smooth(time,.95,2.15)
if(balDraw>0){
 local(bx,by,balAng,()=>{
  c.save();c.globalAlpha=balDraw
  ring(0,0,br,'#15161a',2.2,0,pi*2*balDraw);ring(0,0,br-7,'#15161a',1.2,0,pi*2*balDraw)
  for(let k=0;k<12;k++){const a=k*pi/6;line(cos(a)*br,sin(a)*br,cos(a)*(br+6),sin(a)*(br+6),'#15161a',2.2)}
  line(-br+7,0,br-7,0,'#15161a',2);line(0,-br+7,0,br-7,'#15161a',2);c.restore()
 })
 c.save();c.globalAlpha=balDraw;c.strokeStyle='#15161a';c.lineWidth=1.15;c.beginPath()
 const breath=1+.045*sin(time*10.05)
 for(let i=0;i<=Math.round(90*balDraw);i++){
  const th=(i/90)*3.6*pi*2,rr=(5+i*.34)*breath
  i?c.lineTo(bx+cos(th)*rr,by+sin(th)*rr):c.moveTo(bx+cos(th)*rr,by+sin(th)*rr)
 }
 c.stroke();dot(bx,by,4.5,'#e84c1e');c.restore()
}
const callP=smooth(time,2.75,3.85),zoomCall=smooth(time,3.85,4.65)
if(callP>0){
 ring(316,232,26*callP,'#e84c1e',2.2)
 penLine(336,216,382,138,callP,'#e84c1e',1.6);penLine(382,138,538,138,callP,'#e84c1e',1.6)
 c.save();c.globalAlpha=callP;dot(316,232,3.5,'#e84c1e')
 c.fillStyle='#e84c1e';c.textAlign='left';c.font='700 12px "Menlo",monospace';c.fillText('IMPULSE LOCK · 0.08 mm',386,129)
 c.fillStyle='#15161a';c.font='700 14px "PingFang SC",sans-serif';c.fillText('@{t1}',386,154);c.restore()
}
if(zoomCall>0){
 penLine(210,390,374,390,zoomCall,'#e84c1e',1.4)
 line(210,384,210,396,'#e84c1e',1.4);line(374,384,374,396,'#e84c1e',1.4)
 c.save();c.globalAlpha=zoomCall;c.fillStyle='#15161a';c.textAlign='center';c.font='700 12px "Menlo",monospace'
 c.fillText('Ø 16.40 mm · 28,800 VPH',292,407);c.restore()
}
c.restore()
// Fixed right editorial notebook column (unclipped across all camera inspections)
const noteIn=smooth(time,1.2,2.4)
c.save();c.globalAlpha=noteIn;c.textAlign='left'
c.fillStyle='#4a4e57';c.font='700 12px "Menlo",monospace';c.fillText('FIG. 4B · CONSTANT-FORCE MECHANISM',626,118)
c.fillStyle='#15161a';c.font='800 28px "Songti SC","PingFang SC",serif';c.fillText('@{t2}',626,162);c.fillText('@{t3}',626,198)
penLine(626,214,832,214,smooth(time,2.2,3.2),'#e84c1e',3.2)
c.fillStyle='#15161a';c.font='500 15px "PingFang SC",sans-serif'
c.fillText('1. @{t4}',626,252)
c.fillText('2. @{t5} 24° @{t6}',626,284)
c.fillText('3. @{t7}',626,316)
c.strokeStyle='#15161a';c.lineWidth=1.2;c.strokeRect(626,348,256,68)
hatchPoly([[626,348],[714,348],[714,416],[626,416]],.785,4.5,hatch1,'#4a4e57',.9)
c.fillStyle='#15161a';c.font='700 13px "Menlo",monospace';c.fillText('DRIFT < +0.4s / DAY',726,376)
c.fillStyle='#4a4e57';c.font='600 13px "PingFang SC",sans-serif';c.fillText('@{t8}',726,398)
const stP=smooth(time,4.1,4.6)
if(stP>0){
 c.save();c.globalAlpha=stP;c.translate(716,458);c.rotate(-.04)
 c.strokeStyle='#e84c1e';c.lineWidth=2.2;c.strokeRect(-82,-18,164,36)
 c.fillStyle='#e84c1e';c.textAlign='center';c.font='800 15px "Songti SC","PingFang SC",serif';c.fillText('@{t9} · @{t10}',0,5);c.restore()
}
c.restore()
```

### EI2 · Two-pass whiteboard

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Strict 2-color live whiteboard derivation: #FBFAF7 board, #1B1B1B black marker, #E5432B red marker ONLY
const wb=root.__ei2||(root.__ei2=(()=>{
 function mul32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 const rng=mul32(8204)
 const cv=document.createElement('canvas');cv.width=960;cv.height=540
 const p=cv.getContext('2d')
 p.fillStyle='#FBFAF7';p.fillRect(0,0,960,540)
 // 4 faint once-cached dry-erase smudge streaks (alpha 0.03-0.055, strictly #1B1B1B)
 for(const [x,y,w,h,ang,al] of [[190,140,260,54,-.08,.038],[540,260,310,66,.05,.034],[310,410,280,48,-.04,.042],[710,150,210,52,.09,.032]]){
  p.save();p.translate(x,y);p.rotate(ang);p.filter='blur(14px)'
  p.fillStyle='rgba(27,27,27,'+al+')';p.fillRect(-w/2,-h/2,w,h);p.restore()
 }
 // Subtle whiteboard border & marker ledge in muted #1B1B1B alpha
 p.strokeStyle='rgba(27,27,27,.14)';p.lineWidth=3;p.strokeRect(20,18,920,504)
 // Pre-perturb polyline helper: subdivides segments & jitters vertices once via mulberry32
 function buildPath(rawPts,closed=false,seed=1){
  const r2=mul32(seed*977+31),dense=[]
  const list=closed?[...rawPts,rawPts[0]]:rawPts
  for(let i=0;i<list.length-1;i++){
   const [x0,y0]=list[i],[x1,y1]=list[i+1],dist=Math.hypot(x1-x0,y1-y0)
   const steps=Math.max(2,Math.round(dist/18))
   for(let s=0;s<steps;s++){
    const u0=s/steps
    const jx=(r2()-.5)*2.4,jy=(r2()-.5)*2.4
    dense.push([x0+(x1-x0)*u0+jx,y0+(y1-y0)*u0+jy])
   }
  }
  const last=list[list.length-1]
  dense.push([last[0]+(r2()-.5)*1.6,last[1]+(r2()-.5)*1.6])
  // Second pass slightly offset vertices
  const pass2=dense.map(([x,y])=>[x+.9+(r2()-.5)*1.4,y-.8+(r2()-.5)*1.4])
  const cum=[0]
  for(let i=1;i<dense.length;i++)cum.push(cum[i-1]+Math.hypot(dense[i][0]-dense[i-1][0],dense[i][1]-dense[i-1][1]))
  return {p1:dense,p2:pass2,cum,total:cum[cum.length-1]||1}
 }
 function ovalPts(cx,cy,rx,ry,turns=1.08,n=36){
  const arr=[]
  for(let i=0;i<=n;i++){
   const a=-pi*.65+(i/n)*pi*2*turns
   arr.push([cx+Math.cos(a)*(rx+(i/n)*2.5),cy+Math.sin(a)*(ry-(i/n)*1.8)])
  }
  return arr
 }
 // Complete sequential causal derivation stroke schedule across 0.1s -> 5.42s!
 const strokes=[
  // Beat 1: Title underline -> Concurrent Request box -> Arrow 1 -> Row Lock Hotspot box
  {t0:.10,t1:.52,col:'#E5432B',path:buildPath([[62,92],[290,89],[538,93]],false,1)},
  {t0:.56,t1:1.08,col:'#1B1B1B',path:buildPath([[62,156],[244,154],[246,256],[60,258]],true,2)},
  {t0:1.12,t1:1.42,col:'#1B1B1B',path:buildPath([[254,206],[312,202],[358,206]],false,3),arrow:true},
  {t0:1.46,t1:2.02,col:'#1B1B1B',path:buildPath([[368,152],[566,154],[564,260],[366,258]],true,4)},
  // Beat 2: False hypothesis box below -> Red Strikethrough X elimination -> Red Retry Storm feedback loop!
  {t0:2.08,t1:2.62,col:'#1B1B1B',path:buildPath([[368,348],[568,346],[566,438],[366,440]],true,5)},
  {t0:2.66,t1:2.92,col:'#1B1B1B',path:buildPath([[466,266],[468,340]],false,6),arrow:true},
  {t0:3.00,t1:3.34,col:'#E5432B',path:buildPath([[354,340],[580,446]],false,7)},
  {t0:3.36,t1:3.66,col:'#E5432B',path:buildPath([[578,342],[356,444]],false,8)},
  {t0:3.70,t1:4.16,col:'#E5432B',path:buildPath([[358,392],[236,390],[152,340],[152,268]],false,9),arrow:true},
  // Beat 3: Breakthrough causal branch right -> Async Memory Batch box -> Double-loop Red Verdict Oval!
  {t0:4.20,t1:4.52,col:'#E5432B',path:buildPath([[574,206],[632,196],[686,204]],false,10),arrow:true},
  {t0:4.55,t1:5.02,col:'#1B1B1B',path:buildPath([[696,144],[898,146],[896,294],[694,292]],true,11)},
  {t0:5.05,t1:5.48,col:'#E5432B',path:buildPath(ovalPts(796,246,84,30,1.16,40),false,12)}
 ]
 return {cv,strokes}
})())
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
c.drawImage(wb.cv,0,0)
// Sample point & tangent on prebuilt polyline at progress p in [0,1]
function evalPoly(poly,p){
 const target=clamp(p)*poly.total
 let idx=1
 while(idx<poly.cum.length-1&&poly.cum[idx]<target)idx++
 const d0=poly.cum[idx-1],d1=poly.cum[idx],seg=Math.max(1e-4,d1-d0),f=(target-d0)/seg
 const a=poly.p1[idx-1],b=poly.p1[idx]
 return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,ang:Math.atan2(b[1]-a[1],b[0]-a[0]),idx,f}
}
function drawPartial(pts,idx,f){
 c.beginPath();c.moveTo(pts[0][0],pts[0][1])
 for(let i=1;i<idx;i++)c.lineTo(pts[i][0],pts[i][1])
 const a=pts[idx-1],b=pts[idx]
 c.lineTo(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)
 c.stroke()
}
// Hand-lettered title & progressive labels appearing strictly AFTER their box/arrow lands
function wbText(s,x,y,sz,col,al,align='left',wt=700,mono=false){
 if(al<=.01)return
 c.save();c.globalAlpha=al;c.fillStyle=col;c.textAlign=align;c.textBaseline='middle'
 c.font=wt+' '+sz+'px '+(mono?'"Menlo",monospace':'"PingFang SC","Helvetica Neue",sans-serif')
 c.fillText(s,x,y);c.restore()
}
wbText('@{t1}',62,64,29,'#1B1B1B',smooth(time,.02,.38),'left',800)
wbText('LIVE CAUSAL DERIVATION // LOCK CONTENTION',896,66,13,'#E5432B',smooth(time,.2,.6),'right',700,true)
// Render all double-pass marker strokes up to current time & track live active nib!
let tipX=990,tipY=560,tipCol='#1B1B1B',penVis=0
for(let i=0;i<wb.strokes.length;i++){
 const st=wb.strokes[i]
 if(time<st.t0)continue
 const p=clamp((time-st.t0)/(st.t1-st.t0))
 const ev=evalPoly(st.path,p)
 c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=st.col
 // Pass 1: 5px (=10px @ 1080p), alpha 0.93
 c.globalAlpha=.93;c.lineWidth=5;drawPartial(st.path.p1,ev.idx,ev.f)
 // Pass 2: 2.75px (=5.5px @ 1080p), alpha 0.55 offset pass
 const p2=clamp(p*1.04-.03)
 if(p2>0){
  const ev2=evalPoly(st.path,p2)
  c.globalAlpha=.55;c.lineWidth=2.75;drawPartial(st.path.p2,ev2.idx,ev2.f)
 }
 // Arrowhead aligned to tail tangent once stroke reaches tip
 if(st.arrow&&p>.82){
  const ap=clamp((p-.82)/.18)
  c.save();c.translate(ev.x,ev.y);c.rotate(ev.ang);c.globalAlpha=.93*ap;c.lineWidth=4.5
  c.beginPath();c.moveTo(-14,-8);c.lineTo(0,0);c.lineTo(-14,8);c.stroke();c.restore()
 }
 c.restore()
 if(time>=st.t0&&time<=st.t1){
  tipX=ev.x;tipY=ev.y;tipCol=st.col;penVis=1
 }else if(i<wb.strokes.length-1&&time>st.t1&&time<wb.strokes[i+1].t0){
  const nx=wb.strokes[i+1],m=smooth(time,st.t1,nx.t0)
  const endPt=st.path.p1[st.path.p1.length-1],startPt=nx.path.p1[0]
  tipX=endPt[0]+(startPt[0]-endPt[0])*m
  tipY=endPt[1]+(startPt[1]-endPt[1])*m-14*Math.sin(m*pi)
  tipCol=nx.col;penVis=1
 }
}
// Smooth offstage slide after final stroke finishes at t=5.48s
if(time>5.48){
 const lastSt=wb.strokes[wb.strokes.length-1]
 const endPt=lastSt.path.p1[lastSt.path.p1.length-1]
 const ex=smooth(time,5.48,5.92)
 tipX=endPt[0]+ex*220;tipY=endPt[1]+ex*180;tipCol='#E5432B';penVis=1-ex
}
// Strict causal labels appearing AFTER each shape/arrow lands
wbText('8x @{t2}',153,194,20,'#1B1B1B',smooth(time,1.02,1.32),'center',800)
wbText('24,000 QPS @{t3}',153,226,13,'#1B1B1B',smooth(time,1.08,1.38),'center',600,true)
wbText('@{t4}',306,184,14,'#1B1B1B',smooth(time,1.38,1.62),'center',700)

wbText('@{t5}',466,192,21,'#1B1B1B',smooth(time,1.94,2.24),'center',800)
wbText('ROW MUTEX · @{t6}',466,226,13,'#E5432B',smooth(time,2.0,2.3),'center',700,true)

const dimFalse=1-.38*smooth(time,3.3,3.7)
wbText('@{t7} +16 @{t8}',467,382,19,'#1B1B1B',smooth(time,2.55,2.85)*dimFalse,'center',700)
wbText('@{t9}',467,412,13,'#1B1B1B',smooth(time,2.60,2.90)*dimFalse,'center',600)
wbText('@{t10} 94% !',467,466,16,'#E5432B',smooth(time,3.45,3.78),'center',800)
wbText('@{t11}',234,364,16,'#E5432B',smooth(time,3.95,4.28),'center',800)

wbText('@{t12}',630,180,15,'#E5432B',smooth(time,4.44,4.70),'center',800)
const winWash=smooth(time,4.95,5.38)
if(winWash>0){c.save();c.globalAlpha=.11*winWash;box(698,148,196,142,'#E5432B',6);c.restore()}
wbText('@{t13}',796,182,21,'#1B1B1B',smooth(time,4.92,5.20),'center',800)
wbText('@{t14} 11.6x',796,246,24,'#E5432B',smooth(time,5.08,5.38),'center',800,true)
wbText('10ms @{t15} · @{t16}',796,326,14,'#1B1B1B',smooth(time,5.20,5.52),'center',700)

// 330px (=165px in 960x540 space) 55-degree angled physical whiteboard marker locked on (tipX, tipY)
if(penVis>.01){
 c.save();c.globalAlpha=penVis
 // Soft directional shadow cast onto whiteboard by hovering marker
 local(tipX+10,tipY+14,55*pi/180,()=>{
  box(0,-7,165,15,'rgba(27,27,27,.14)',7)
 })
 local(tipX,tipY,55*pi/180,()=>{
  // Chisel felt nib locked at (0,0)
  path('M0 0L13 -4.5L13 4.5Z',tipCol)
  // Dark tapered grip collar
  path('M13 -5.5L34 -9.5L34 9.5L13 5.5Z','#1B1B1B')
  // Off-white cylindrical aluminum/plastic marker barrel (total length ~165px = 330px @ 1080p)
  box(34,-10.5,108,21,'#FBFAF7',3)
  c.strokeStyle='#1B1B1B';c.lineWidth=1.6;c.strokeRect(34,-10.5,108,21)
  // Color indicator band & rear cap strictly in #1B1B1B or #E5432B
  box(44,-10.5,14,21,tipCol)
  box(142,-11,23,22,tipCol,4)
  c.strokeStyle='#1B1B1B';c.lineWidth=1.5;c.strokeRect(142,-11,23,22)
  line(68,-4,126,-4,'rgba(27,27,27,.35)',1.5)
 })
 c.restore()
}
```

### EI3 · Enamel briefing wall

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Continuous sunlit enamel briefing wall (#F3EFE4) + strict 3-ink rule (#1c1e22, #1d5fa7, #d9381e)
const wall=root.__ei3||(root.__ei3=(()=>{
 const cv=document.createElement('canvas');cv.width=1160;cv.height=640
 const p=cv.getContext('2d')
 // Warm sunlit enamel surface with diagonal window-light falloff
 const g=p.createLinearGradient(0,0,1160,640)
 g.addColorStop(0,'#FAF7F0');g.addColorStop(.52,'#F3EFE4');g.addColorStop(1,'#E3DDD0')
 p.fillStyle=g;p.fillRect(0,0,1160,640)
 // Diagonal warm morning window light bands
 p.save();p.translate(420,240);p.rotate(-.42)
 for(const y of [-260,-60,150]){
  const wg=p.createLinearGradient(0,y,0,y+110)
  wg.addColorStop(0,'rgba(255,255,255,0)');wg.addColorStop(.5,'rgba(255,255,255,.32)');wg.addColorStop(1,'rgba(255,255,255,0)')
  p.fillStyle=wg;p.fillRect(-700,y,1500,110)
 }
 p.restore()
 // Subtle architectural rule grid & faint erased-marker ghost formulas on enamel board
 p.strokeStyle='rgba(28,30,34,.055)';p.lineWidth=1
 for(let x=40;x<1160;x+=40){p.beginPath();p.moveTo(x,0);p.lineTo(x,600);p.stroke()}
 for(let y=40;y<600;y+=40){p.beginPath();p.moveTo(0,y);p.lineTo(1160,y);p.stroke()}
 p.save();p.globalAlpha=.065;p.fillStyle='#1d5fa7';p.font='600 18px "Menlo",monospace'
 p.fillText('T_total = T_io + N * T_copy',94,118)
 p.fillText('DMA_RING >= 4096 FRAMES',680,96)
 p.restore()
 return cv
})())
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
// Continuous camera: gentle lateral tracking during card placement -> push-in on winning 10.4x card in Beat 3!
const track=smooth(time,.1,2.2),push=smooth(time,4.05,5.35)
const camScale=1+.12*push
const camFocusX=480*(1-track)+496*track+44*push
const camFocusY=270+14*push
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-camFocusX,-camFocusY)
c.drawImage(wall,-80,-40)
// Top graphite header rule & brushed aluminum bottom marker tray on the continuous wall
line(52,66,948,66,'#1c1e22',1.8)
c.fillStyle='#1c1e22';c.textAlign='left';c.font='800 22px "PingFang SC","Helvetica Neue",sans-serif'
c.fillText('4K @{t1} · @{t2}',54,46)
c.fillStyle='#1d5fa7';c.textAlign='right';c.font='700 13px "Menlo",monospace'
c.fillText('BENCHMARK CORPUS: 1,800 FRAMES · PRO-RES 422',946,46)
// Brushed aluminum bottom rail
const trayG=c.createLinearGradient(0,504,0,524)
trayG.addColorStop(0,'#d5d8de');trayG.addColorStop(.5,'#eef0f3');trayG.addColorStop(1,'#9ea4b0')
box(20,506,960,18,trayG,3)
box(140,501,64,6,'#1c1e22',3);box(218,501,64,6,'#1d5fa7',3);box(296,501,64,6,'#d9381e',3)

const cards=[
 {id:'01',title:'@{t3}',sub:'@{t4} + @{t5}',ms:498,bar:1.0,mem:'3.8 GB',win:false,x:64,y:106,rot:-.016},
 {id:'02',title:'@{t6}',sub:'@{t7} + @{t8}',ms:192,bar:.386,mem:'2.1 GB',win:false,x:368,y:102,rot:.011},
 {id:'03',title:'@{t9}',sub:'@{t10} · @{t11}',ms:48,bar:.096,mem:'0.6 GB',win:true,x:672,y:104,rot:-.008}
]
const fadeLose=smooth(time,3.15,3.95)
// Blueprint Blue (#1d5fa7) orthogonal flow & projection leaders drawn on the enamel wall behind/between cards
const blueFlow=smooth(time,2.05,3.25)
if(blueFlow>0){
 c.save();c.strokeStyle='#1d5fa7';c.lineWidth=1.8;c.setLineDash([5,4])
 const lxEnd=188+608*blueFlow
 c.beginPath();c.moveTo(188,448);c.lineTo(lxEnd,448);c.stroke()
 c.setLineDash([])
 for(let i=0;i<3;i++){
  const px=cards[i].x+122
  if(lxEnd>=px){
   line(px,422,px,454,'#1d5fa7',1.8)
   dot(px,448,3.5,'#1d5fa7')
  }
 }
 c.fillStyle='#1d5fa7';c.textAlign='left';c.font='700 12px "Menlo",monospace'
 c.fillText('P99 LATENCY BASELINE PROJECTION  --->  -90.4% REDUCTION',194,468)
 c.restore()
}
// Render tactile physical enamel/cardstock briefing cards sliding onto magnetic desk/wall
cards.forEach((d,i)=>{
 const slide=smooth(time,.18+i*.42,.92+i*.42)
 if(slide<=0)return
 const ghost=d.win?1:(1-.58*fadeLose)
 const cx=d.x+122+(1-slide)*95,cy=d.y+154+(1-slide)*38
 const curRot=d.rot*slide*(d.win?1-push*.8:1)
 local(cx,cy,curRot,()=>{
  c.save();c.globalAlpha=slide*ghost
  // Grounded physical card shadow a few millimeters off the enamel wall
  c.save()
  c.shadowColor='rgba(28,30,34,'+(d.win?.24:.16)+')'
  c.shadowBlur=d.win?24:16;c.shadowOffsetX=4;c.shadowOffsetY=d.win?12:8
  box(-122,-154,244,308,'#FCFBF7',6)
  c.restore()
  c.strokeStyle=d.win&&time>3.8?'#d9381e':'rgba(28,30,34,.22)'
  c.lineWidth=d.win&&time>3.8?2.2:1.2
  c.beginPath();c.roundRect(-122,-154,244,308,6);c.stroke()
  // Top graphite index header + magnetic pin
  line(-104,-114,104,-114,'#1c1e22',1.2)
  c.fillStyle='#1c1e22';c.textAlign='left';c.font='700 13px "Menlo",monospace'
  c.fillText('OPTION '+d.id,-104,-128)
  dot(0,-136,6.5,d.win&&time>3.8?'#d9381e':'#1c1e22');dot(-1.8,-138,2,'#FCFBF7')
  // Pinned miniature frame-timing capture slip (real evidence artifact with crisp shadow)
  c.save()
  c.shadowColor='rgba(28,30,34,.18)';c.shadowBlur=6;c.shadowOffsetY=3
  box(-104,-100,208,64,'#F4F6F9',3)
  c.restore()
  c.strokeStyle='rgba(29,95,167,.28)';c.lineWidth=1;c.strokeRect(-104,-100,208,64)
  // Oscilloscope frame-time trace inside pinned evidence slip
  c.beginPath()
  for(let s=0;s<=32;s++){
   const sx=-96+s*6,amp=d.win?3.5:(i===1?12:22)
   const sy=-64-Math.abs(sin(s*.7+i*2))*amp-(d.win?0:amp*.4)
   s?c.lineTo(sx,sy):c.moveTo(sx,sy)
  }
  c.strokeStyle='#1d5fa7';c.lineWidth=1.6;c.stroke()
  c.fillStyle='#1d5fa7';c.font='600 10px "Menlo",monospace'
  c.fillText('FRAME CAPTURE #104',-96,-86)
  // Card title & description (Graphite #1c1e22)
  c.fillStyle='#1c1e22';c.font='800 21px "PingFang SC",sans-serif'
  c.fillText(d.title,-104,-8)
  c.font='500 13px "PingFang SC",sans-serif'
  c.fillText(d.sub,-104,16)
  // Blueprint Blue (#1d5fa7) progressive metric comparison bar
  const barP=smooth(time,1.65+i*.25,2.75+i*.25)
  const shownMs=Math.round(d.ms*barP)
  c.fillStyle=d.win&&time>3.9?'#d9381e':'#1d5fa7'
  c.font='800 34px "Menlo",monospace'
  c.fillText(shownMs+' ms',-104,64)
  box(-104,80,208,12,'#E6E4DC',6)
  box(-104,80,Math.max(10,208*d.bar*barP),12,'#1d5fa7',6)
  c.fillStyle='#1c1e22';c.font='600 12px "Menlo",monospace'
  c.fillText('PEAK RAM: '+d.mem,-104,116)
  // Rejected ghost slash on eliminated options
  if(!d.win&&fadeLose>0){
   c.save();c.globalAlpha=fadeLose*.85
   line(-96,134,96,134,'#1c1e22',1.4)
   c.fillStyle='#1c1e22';c.font='700 12px "PingFang SC",sans-serif'
   c.fillText('@{t12} 60fps @{t13} · @{t14}',-104,142)
   c.restore()
  }
  // BEAT 3: Winning card flip-down verification flap + Signal Red (#d9381e) 10.4x stamp!
  if(d.win){
   const flip=smooth(time,3.65,4.35)
   if(flip>0){
    c.save()
    c.translate(0,126);c.scale(1,flip)
    c.shadowColor='rgba(28,30,34,.2)';c.shadowBlur=10;c.shadowOffsetY=5
    box(-114,0,228,54,'#FFFDF9',5)
    c.strokeStyle='#d9381e';c.lineWidth=1.8;c.strokeRect(-114,0,228,54)
    c.fillStyle='#d9381e';c.textAlign='left';c.font='800 22px "Menlo",monospace'
    c.fillText('10.4x SPEEDUP',-98,24)
    c.fillStyle='#1c1e22';c.font='700 12px "PingFang SC",sans-serif'
    c.fillText('@{t15} 120fps · @{t16}',-98,43)
    c.restore()
   }
   const stamp=smooth(time,4.15,4.58)
   if(stamp>0){
    c.save();c.globalAlpha=stamp
    const sc=1.3-.3*stamp
    c.translate(58,52);c.rotate(-.14);c.scale(sc,sc)
    c.strokeStyle='#d9381e';c.lineWidth=2.6;c.strokeRect(-48,-18,96,36)
    c.strokeStyle='#d9381e';c.lineWidth=1;c.strokeRect(-44,-14,88,28)
    c.fillStyle='#d9381e';c.textAlign='center';c.textBaseline='middle'
    c.font='800 16px "PingFang SC",sans-serif';c.fillText('@{t17}',0,1)
    c.restore()
   }
  }
  c.restore()
 })
})
c.restore()
```

### CC1 · Halftone page turn

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const comic=root.__cc1||(root.__cc1=(()=>{
 function mul32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 const rng=mul32(7719)
 const makeTone=(bgCol,dotCol,pitch,r)=>{
  const cv=document.createElement('canvas');cv.width=960;cv.height=540;const p=cv.getContext('2d')
  p.fillStyle=bgCol;p.fillRect(0,0,960,540);p.fillStyle=dotCol
  for(let y=0,row=0;y<560;y+=pitch*.866,row++){
   const off=(row%2)*(pitch*.5)
   for(let x=-pitch;x<980;x+=pitch){p.beginPath();p.arc(x+off,y,r,0,Math.PI*2);p.fill()}
  }
  return cv
 }
 const paper=document.createElement('canvas');paper.width=960;paper.height=540;const pp=paper.getContext('2d')
 pp.fillStyle='#F4ECD6';pp.fillRect(0,0,960,540)
 for(let i=0;i<2200;i++){pp.fillStyle=i%2?'rgba(20,20,20,.045)':'rgba(255,255,255,.15)';pp.fillRect(rng()*960,rng()*540,1.5+rng()*2,1.2)}
 return {paper,cobaltTone:makeTone('#2A6FDB','#59C3E8',12,2.6),redTone:makeTone('#E23B2E','#141414',11,2.1),yellowTone:makeTone('#FFD43B','#E23B2E',13,2.2)}
})())
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
function clipPoly(pts,fn){
 c.save();c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 c.save();c.clip();fn();c.restore()
 c.lineWidth=7;c.lineJoin='miter';c.strokeStyle='#141414';c.stroke();c.restore()
}
function narrationBox(x,y,w,h,copy,al){
 if(al<=.01)return
 c.save();c.globalAlpha=al;box(x+5,y+5,w,h,'#141414');box(x,y,w,h,'#FFD43B')
 c.strokeStyle='#141414';c.lineWidth=3.2;c.strokeRect(x,y,w,h)
 c.fillStyle='#141414';c.textAlign='left';c.textBaseline='middle';c.font='900 16px "PingFang SC","Helvetica Neue",sans-serif'
 c.fillText(copy,x+14,y+h/2+1);c.restore()
}
function speechBalloon(cx,cy,rx,ry,tailX,tailY,line1,line2,al){
 if(al<=.01)return
 c.save();c.globalAlpha=al;c.fillStyle='#F4ECD6';c.strokeStyle='#141414';c.lineWidth=3.5
 c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,pi*2);c.fill();c.stroke()
 c.beginPath();c.moveTo(cx-12,cy+ry-3);c.lineTo(tailX,tailY);c.lineTo(cx+14,cy+ry-3);c.closePath();c.fill()
 c.beginPath();c.moveTo(cx-11,cy+ry-2);c.lineTo(tailX,tailY);c.lineTo(cx+13,cy+ry-2);c.stroke()
 c.fillStyle='#141414';c.textAlign='center';c.textBaseline='middle';c.font='900 17px "PingFang SC",sans-serif'
 if(line2){c.fillText(line1,cx,cy-10);c.fillText(line2,cx,cy+12)}else c.fillText(line1,cx,cy+1)
 c.restore()
}
function radialSpeedLines(cx,cy,rInner,rOuter,n,col){
 c.save();c.fillStyle=col
 for(let i=0;i<n;i++){
  const a=i*pi*2/n,w=.018+(i%3)*.011,r0=rInner*(.82+.32*rand(i*19))
  c.beginPath();c.moveTo(cx+cos(a)*r0,cy+sin(a)*r0);c.lineTo(cx+cos(a-w)*rOuter,cy+sin(a-w)*rOuter);c.lineTo(cx+cos(a+w)*rOuter,cy+sin(a+w)*rOuter);c.closePath();c.fill()
 }
 c.restore()
}
function drawSpread1(){
 c.drawImage(comic.paper,0,0)
 const p1=smooth(time,.04,.62)
 if(p1>0){
  c.save();c.translate(-(1-p1)*120,0)
  clipPoly([[26,26],[436,26],[362,514],[26,514]],()=>{
   c.drawImage(comic.cobaltTone,0,0)
   path('M210 514L246 138L318 104L394 148L422 514Z','#141414')
   dot(286,174,9,'#E23B2E');dot(334,178,7,'#E23B2E')
   for(let r=0;r<24;r++){const rx=(r*47-time*120)%440+20,ry=(r*73+time*260)%500;line(rx,ry,rx-14,ry+36,'#59C3E8',1.6)}
   path('M18 424L276 388L296 520H18Z','#141414')
   const cape=sin(time*7)*8
   local(146,396,0,()=>{
    path('M-18 0L-10 -66L-24 -108L16 -112L24 -64L34 0Z','#141414')
    path(`M-18 -96Q${-68+cape} -66 ${-96+cape*1.4} -18Q-52 -32 -14 -48Z`,'#E23B2E')
    path(`M-18 -96Q${-68+cape} -66 ${-96+cape*1.4} -18Q-52 -32 -14 -48Z`,'#141414',3.5)
    dot(2,-126,16,'#141414');path('M4 -130L18 -126L6 -121Z','#59C3E8')
   })
  })
  narrationBox(42,42,276,38,'@{t1} · @{t2} 03 @{t3}',smooth(time,.35,.85))
  speechBalloon(214,264,104,38,164,322,'@{t4}','@{t5}——',smooth(time,.68,1.18))
  c.restore()
 }
 const p2=smooth(time,1.55,2.18)
 if(p2>0){
  c.save();c.translate((1-p2)*160,(1-p2)*-40)
  clipPoly([[456,26],[934,26],[934,344],[408,344]],()=>{
   c.drawImage(comic.redTone,0,0);radialSpeedLines(686,188,108,340,44,'#FFD43B')
   path('M418 96L940 72L940 298L398 318Z','#F4ECD6')
   line(418,96,940,72,'#141414',6);line(398,318,940,298,'#141414',6)
   path('M410 88L530 88L478 164L514 176L454 266L488 318L396 318Z','#141414')
   path('M856 72L942 72L942 302L868 302L902 220L858 198L896 132Z','#141414')
   for(let h=0;h<6;h++)line(566+h*14,256,556+h*14,274,'#141414',2.2)
   const fn=smooth(time,2.05,2.85),gazeX=-6+smooth(time,2.1,3.1)*12
   local(686,188,0,()=>{
    path(`M-118 ${-42+fn*8}L-14 ${-18+fn*10}L112 ${-54+fn*6}L102 ${-68+fn*6}L-12 ${-34+fn*10}L-124 ${-56+fn*8}Z`,'#141414')
    c.beginPath();c.moveTo(-98,8);c.quadraticCurveTo(-12,-42+fn*10,96,-8);c.quadraticCurveTo(18,46-fn*8,-98,8);c.closePath()
    c.fillStyle='#FFFFFF';c.fill();c.lineWidth=5.5;c.strokeStyle='#141414';c.stroke()
    dot(gazeX,4,27,'#141414');dot(gazeX,4,22,'#2A6FDB')
    c.beginPath();c.arc(gazeX,10,16,0,pi);c.fillStyle='#59C3E8';c.fill()
    dot(gazeX,4,10-fn*2,'#141414');dot(gazeX-9,-7,6.5,'#FFFFFF');dot(gazeX+10,9,3.5,'#FFD43B')
   })
  })
  speechBalloon(564,296,126,34,624,244,'@{t6}——@{t7}','',smooth(time,2.25,2.75))
  c.restore()
 }
 const p3=smooth(time,2.55,3.15)
 if(p3>0){
  c.save();c.translate(0,(1-p3)*90)
  clipPoly([[402,364],[934,364],[934,514],[380,514]],()=>{
   c.drawImage(comic.yellowTone,0,0);radialSpeedLines(660,440,55,320,32,'#141414')
   path('M568 520L598 418L678 398L716 436L696 520Z','#141414')
   path('M486 462L624 426L606 402L774 388L658 446L682 468Z','#59C3E8')
   path('M486 462L624 426L606 402L774 388L658 446L682 468Z','#141414',3.5)
  })
  narrationBox(704,454,212,42,'@{t8} · @{t9}!',smooth(time,2.95,3.45))
  c.restore()
 }
}
function drawSpread2(){
 c.drawImage(comic.paper,0,0)
 box(32,26,342,54,'#141414');box(26,20,342,54,'#E23B2E')
 c.strokeStyle='#141414';c.lineWidth=4;c.strokeRect(26,20,342,54)
 c.fillStyle='#F4ECD6';c.textAlign='left';c.textBaseline='middle';c.font='900 26px "PingFang SC","Helvetica Neue",sans-serif'
 c.fillText('@{t10} · @{t11}',46,48)
 clipPoly([[26,90],[934,26],[934,514],[26,514]],()=>{
  c.drawImage(comic.cobaltTone,0,0);radialSpeedLines(395,286,96,640,56,'#F4ECD6')
  path('M46 498L884 44L934 128L128 520Z','#FFD43B')
  line(46,498,884,44,'#141414',6);line(128,520,934,128,'#141414',6)
  path('M96 504L908 76L924 104L134 514Z','#59C3E8')
  const surge=smooth(time,4.05,5.6)
  local(342+surge*34,298-surge*18,-.12,()=>{
   path('M-24 -56Q-128 -96 -196 -42Q-118 -26 -34 -18Z','#E23B2E')
   path('M-24 -56Q-128 -96 -196 -42Q-118 -26 -34 -18Z','#141414',4)
   path('M-34 -54L26 -74L68 -36L32 24L74 88L38 104L-4 42L-68 96L-94 72L-38 8Z','#141414')
   dot(22,-96,24,'#141414');path('M28 -102L48 -95L30 -88Z','#FFD43B')
   path('M56 -48L246 -142L254 -128L62 -32Z','#F4ECD6');path('M56 -48L246 -142L254 -128L62 -32Z','#141414',3.5)
  })
  const burstIn=smooth(time,4.15,4.58),vib=sin(time*22)*2.2*(1-smooth(time,5.0,5.9))
  local(704+vib,318-vib,.06,()=>{
   c.scale(burstIn,burstIn)
   for(const [ox,oy,fill] of [[8,8,'#141414'],[0,0,'#FFD43B']]){
    c.beginPath()
    for(let i=0;i<18;i++){const r=i%2?156:104,a=i*pi/9;i?c.lineTo(ox+cos(a)*r,oy+sin(a)*(r*.76)):c.moveTo(ox+cos(a)*r,oy+sin(a)*(r*.76))}
    c.closePath();c.fillStyle=fill;c.fill();if(!ox){c.lineWidth=6;c.strokeStyle='#141414';c.stroke()}
   }
   c.fillStyle='#E23B2E';c.textAlign='center';c.textBaseline='middle';c.font='900 26px "Helvetica Neue",Arial,sans-serif'
   c.fillText('CRITICAL HIT!',0,-32)
   c.fillStyle='#141414';c.font='900 44px "PingFang SC",sans-serif';c.fillText('@{t12}!',2,18)
  })
 })
 // Slanted victory cut-in badge punching in at 4.8s -> 5.4s for living Act 3 follow-through
 const finCut=smooth(time,4.82,5.38)
 if(finCut>0){
  c.save();c.translate((1-finCut)*140,0)
  clipPoly([[614,22],[926,22],[904,102],[592,102]],()=>{
   c.drawImage(comic.redTone,0,0)
   c.fillStyle='#FFD43B';c.textAlign='center';c.textBaseline='middle';c.font='900 24px "Menlo","PingFang SC",sans-serif'
   c.fillText('0.00s // @{t13}!',760,62)
  })
  c.restore()
 }
 narrationBox(54,446,326,44,'@{t14} · @{t15}!',smooth(time,4.35,4.85))
}
const turn=smooth(time,3.68,4.34)
if(turn<=0)drawSpread1()
else if(turn>=1)drawSpread2()
else{
 const foldX=960*(1-turn)
 c.save();c.beginPath();c.rect(foldX,0,960-foldX,540);c.clip();drawSpread2();c.restore()
 c.save();c.beginPath();c.rect(0,0,foldX,540);c.clip();drawSpread1()
 const sg=c.createLinearGradient(foldX-48,0,foldX,0);sg.addColorStop(0,'rgba(20,20,20,0)');sg.addColorStop(1,'rgba(20,20,20,.38)')
 box(foldX-48,0,48,540,sg);c.restore()
 const flapW=Math.min(130,960*turn*.42,foldX+80.5)
 c.save();c.shadowColor='rgba(20,20,20,.45)';c.shadowBlur=26;c.shadowOffsetX=14
 const curlG=c.createLinearGradient(foldX,0,foldX+flapW,0);curlG.addColorStop(0,'#D8CEB4');curlG.addColorStop(.45,'#FAF4E4');curlG.addColorStop(1,'#CFC4A8')
 c.beginPath();c.moveTo(foldX,0);c.lineTo(foldX+flapW,-12);c.lineTo(foldX+flapW*.82,552);c.lineTo(foldX,540);c.closePath();c.fillStyle=curlG;c.fill();c.restore()
 c.strokeStyle='#141414';c.lineWidth=4;c.beginPath();c.moveTo(foldX,0);c.lineTo(foldX,540);c.stroke()
}
```
