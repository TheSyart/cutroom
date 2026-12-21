# Cutroom drawings · series-o-01

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O1 · Wings

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O1 Wings (1927) — 3D orthochromatic amber-tinted WWI dogfight with 3-shot cinema cuts
scene.background=new T.Color(0xefe0be)
scene.fog=new T.FogExp2(0xead6ae,.018)
key.color.set(0xfff2d6);key.intensity=3.2;key.position.set(-8,14,7)
const rimL=new T.DirectionalLight(0xffdfb0,1.65);rimL.position.set(10,5,-10);scene.add(rimL)
const underL=new T.HemisphereLight(0xf6e6c4,0x2a2219,1.15);scene.add(underL)
const texPool=[]
function mkTex(w,h,fn){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 fn(cv.getContext('2d'),w,h)
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
 texPool.push(tx);return tx
}
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
// Somme 1918 aerial reconnaissance terrain texture (orthochromatic mid-greys + chalk trenches)
const sommeTex=mkTex(1024,1024,(p,w,h)=>{
 p.fillStyle='#a89778';p.fillRect(0,0,w,h)
 for(let r=0;r<12;r++)for(let col=0;col<12;col++){
  const shadeV=96+Math.floor(rand(r*31+col*17)*78)
  const rr=Math.min(245,Math.round(shadeV*1.12)),gg=Math.min(235,Math.round(shadeV*1.02)),bb=Math.round(shadeV*.82)
  p.fillStyle='rgb('+rr+','+gg+','+bb+')'
  p.fillRect(col*86+2,r*86+2,82,82)
  p.strokeStyle='rgba(36,28,20,0.34)';p.lineWidth=2
  p.strokeRect(col*86+2,r*86+2,82,82)
  for(let k=0;k<6;k++){
   p.strokeStyle='rgba(55,44,30,0.16)';p.lineWidth=1
   const hy=r*86+12+k*12
   p.beginPath();p.moveTo(col*86+4,hy);p.lineTo(col*86+82,hy);p.stroke()
  }
 }
 // Chalk zig-zag frontline trenches
 for(const off of [0,210]){
  p.strokeStyle='#e8d9b8';p.lineWidth=11;p.beginPath()
  for(let i=0;i<=24;i++){
   const x=i*44,y=360+off+(i%2?26:-26)+sin(i*.9)*18
   if(i===0)p.moveTo(x,y);else p.lineTo(x,y)
  }
  p.stroke()
  p.strokeStyle='#241d15';p.lineWidth=4.5;p.stroke()
 }
 // Shell craters across No Man's Land
 for(let i=0;i<110;i++){
  const cx=rand(i*19)*w,cy=260+rand(i*29)*480,cr=5+rand(i*7)*14
  p.fillStyle='rgba(26,20,14,0.42)';p.beginPath();p.arc(cx,cy,cr,0,pi*2);p.fill()
  p.strokeStyle='rgba(236,222,190,0.52)';p.lineWidth=2;p.beginPath();p.arc(cx,cy,cr+2,0,pi*2);p.stroke()
 }
})
sommeTex.wrapS=sommeTex.wrapT=T.RepeatWrapping;sommeTex.repeat.set(3,3)
// Stretched doped-linen wing texture with ribs and orthochromatic roundels
const wingTex=mkTex(1024,256,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#c6b392');g.addColorStop(.55,'#9e8b6c');g.addColorStop(1,'#6d5d46')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 for(let x=18;x<w;x+=24){
  p.fillStyle='rgba(24,18,12,0.22)';p.fillRect(x,0,3,h)
  p.fillStyle='rgba(255,244,218,0.28)';p.fillRect(x+3,0,2,h)
 }
 p.strokeStyle='rgba(28,22,16,0.55)';p.lineWidth=4;p.strokeRect(4,4,w-8,h-8)
 for(const rx of [168,w-168]){
  p.fillStyle='#1f1913';p.beginPath();p.arc(rx,h*.5,66,0,pi*2);p.fill()
  p.fillStyle='#e8dab8';p.beginPath();p.arc(rx,h*.5,44,0,pi*2);p.fill()
  p.fillStyle='#2a2118';p.beginPath();p.arc(rx,h*.5,22,0,pi*2);p.fill()
 }
})
// Sculpted airfoil wing geometry via ExtrudeGeometry
function mkWing(span,chord,thick){
 const s=new T.Shape()
 s.moveTo(-chord*.5,0);s.quadraticCurveTo(-chord*.15,thick,chord*.5,thick*.15)
 s.lineTo(chord*.5,-thick*.25);s.quadraticCurveTo(-chord*.15,-thick*.45,-chord*.5,0)
 const g=new T.ExtrudeGeometry(s,{depth:span,steps:1,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:3})
 g.translate(0,0,-span*.5);g.rotateY(pi/2)
 return g
}
const terrain=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshStandardMaterial({map:sommeTex,roughness:.92,metalness:.02}))
terrain.rotation.x=-pi/2;terrain.position.set(0,-14.5,-24);scene.add(terrain)
// Hero SPAD XIII Biplane
const hero=new T.Group();group.add(hero)
const fuseMat=new T.MeshStandardMaterial({color:0x4b3f30,roughness:.62,metalness:.16})
const darkMat=new T.MeshStandardMaterial({color:0x1b1510,roughness:.52,metalness:.36})
const linenMat=new T.MeshStandardMaterial({map:wingTex,roughness:.74,metalness:.05})
const pilotMat=new T.MeshStandardMaterial({color:0xd97757,roughness:.58,metalness:.06})
const fuseGeo=new T.CylinderGeometry(.34,.44,4.2,12)
fuseGeo.rotateX(pi/2)
const fuse=new T.Mesh(fuseGeo,fuseMat);fuse.scale.set(.92,1.08,1);hero.add(fuse)
const nose=new T.Mesh(new T.CylinderGeometry(.30,.36,.72,18),darkMat)
nose.rotation.x=pi/2;nose.position.set(0,.02,-2.42);hero.add(nose)
const radGrille=new T.Mesh(new T.CylinderGeometry(.27,.27,.08,18),new T.MeshStandardMaterial({color:0x2e251c,roughness:.38,metalness:.65}))
radGrille.rotation.x=pi/2;radGrille.position.set(0,.02,-2.78);hero.add(radGrille)
const uWing=new T.Mesh(mkWing(7.4,1.32,.14),linenMat);uWing.position.set(0,.98,-.55);hero.add(uWing)
const lWing=new T.Mesh(mkWing(6.5,1.16,.12),linenMat);lWing.position.set(0,-.32,-.42);hero.add(lWing)
const tailH=new T.Mesh(mkWing(2.35,.74,.08),linenMat);tailH.position.set(0,.16,2.08);hero.add(tailH)
const tailV=new T.Mesh(new T.BoxGeometry(.09,1.02,.96),darkMat);tailV.position.set(0,.62,2.02);hero.add(tailV)
// Interplane struts, cabane struts, and bracing wires
for(const sx of [-2.55,-1.15,1.15,2.55]){
 for(const sz of [-.86,-.24]){
  const st=new T.Mesh(new T.CylinderGeometry(.028,.028,1.32,8),darkMat)
  st.position.set(sx,.33,sz);hero.add(st)
 }
}
for(const s of [-1,1]){
 const lg=new T.Mesh(new T.CylinderGeometry(.03,.03,.92,8),darkMat)
 lg.position.set(s*.52,-.72,-.95);lg.rotation.z=s*.22;hero.add(lg)
 const wh=new T.Mesh(new T.CylinderGeometry(.32,.32,.1,18),darkMat)
 wh.rotation.z=pi/2;wh.position.set(s*.68,-1.12,-.95);hero.add(wh)
 const wireA=new T.Mesh(new T.CylinderGeometry(.009,.009,1.82,6),darkMat)
 wireA.position.set(s*1.85,.34,-.55);wireA.rotation.z=s*.82;hero.add(wireA)
 const wireB=new T.Mesh(new T.CylinderGeometry(.009,.009,1.82,6),darkMat)
 wireB.position.set(s*1.85,.34,-.55);wireB.rotation.z=-s*.82;hero.add(wireB)
}
// Twin Vickers guns & muzzle flash cones
const flashes=[]
for(const gx of [-.17,.17]){
 const gun=new T.Mesh(new T.CylinderGeometry(.032,.036,1.35,10),darkMat)
 gun.rotation.x=pi/2;gun.position.set(gx,.46,-1.18);hero.add(gun)
 const fl=new T.Mesh(new T.ConeGeometry(.14,.72,8),new T.MeshBasicMaterial({color:0xfff6dc,transparent:true,opacity:0}))
 fl.rotation.x=-pi/2;fl.position.set(gx,.46,-2.22);hero.add(fl);flashes.push(fl)
}
// Hero Pilot (sole colour-retained #D97757 figure + leather helmet, goggles & silk scarf)
const pilot=new T.Group();pilot.position.set(0,.34,.32);hero.add(pilot)
const torso=new T.Mesh(new T.CylinderGeometry(.24,.28,.44,12),pilotMat);torso.position.y=.08;pilot.add(torso)
const pHead=new T.Group();pHead.position.y=.42;pilot.add(pHead)
pHead.add(new T.Mesh(new T.SphereGeometry(.2,14,12),pilotMat))
const helm=new T.Mesh(new T.SphereGeometry(.215,14,10,0,pi*2,0,pi*.62),darkMat);helm.position.y=.02;pHead.add(helm)
for(const ex of [-.08,.08]){
 const gog=new T.Mesh(new T.TorusGeometry(.052,.016,8,16),new T.MeshStandardMaterial({color:0xe8dab8,roughness:.25,metalness:.6}))
 gog.position.set(ex,.11,-.16);gog.rotation.x=-.35;pHead.add(gog)
}
const scarfSegs=[]
for(let k=0;k<5;k++){
 const sc=new T.Mesh(new T.BoxGeometry(.11,.025,.28),new T.MeshStandardMaterial({color:0xf3e8ce,roughness:.7}))
 sc.position.set(.08,.24,.16+k*.24);pilot.add(sc);scarfSegs.push(sc)
}
// Spinning propeller + translucent disc
const prop=new T.Group();prop.position.set(0,.02,-2.88);hero.add(prop)
prop.add(new T.Mesh(new T.BoxGeometry(1.92,.13,.035),darkMat))
prop.add(new T.Mesh(new T.CylinderGeometry(.94,.94,.014,24),new T.MeshBasicMaterial({color:0xf3e4c2,transparent:true,opacity:.24})))
prop.children[1].rotation.x=pi/2
// Pursuing Fokker Dr.I Triplane silhouette + dark smoke trail
const foe=new T.Group();group.add(foe)
const foeMat=new T.MeshStandardMaterial({color:0x1a1510,roughness:.68,metalness:.22})
const foeFuse=new T.Mesh(new T.CylinderGeometry(.25,.34,3.4,10),foeMat);foeFuse.rotation.x=pi/2;foe.add(foeFuse)
for(let k=0;k<3;k++){
 const fw=new T.Mesh(new T.BoxGeometry(5.2-k*.38,.09,.82),foeMat)
 fw.position.set(0,-.26+k*.52,-.25+k*.08);foe.add(fw)
}
const foeTail=new T.Mesh(new T.BoxGeometry(1.75,.08,.62),foeMat);foeTail.position.set(0,.18,1.55);foe.add(foeTail)
const foeProp=new T.Mesh(new T.BoxGeometry(1.45,.1,.03),foeMat);foeProp.position.set(0,0,-1.8);foe.add(foeProp)
const smokePuffs=[]
for(let i=0;i<16;i++){
 const sm=new T.Mesh(new T.SphereGeometry(.26+i*.065,10,8),new T.MeshStandardMaterial({color:0x2b231a,roughness:.98,transparent:true,opacity:.55-i*.03}))
 group.add(sm);smokePuffs.push(sm)
}
// Luminous cream-amber cloud canyon
const clouds=[]
const cloudMatA=new T.MeshStandardMaterial({color:0xf8ecd0,roughness:.96,metalness:0})
const cloudMatB=new T.MeshStandardMaterial({color:0xe8d5ae,roughness:.98,metalness:0})
for(let i=0;i<64;i++){
 const sz=1.5+rand(i*7)*2.7
 const cl=new T.Mesh(new T.SphereGeometry(sz,14,12),i%3?cloudMatA:cloudMatB)
 let cx=(rand(i*13)-.5)*56,cy=-5.8-rand(i*17)*5.2+(i%5===0?5.4:0)
 if(cy>-3.6&&Math.abs(cx)<8.5)cx=cx<0?-8.8-rand(i*3)*8:8.8+rand(i*3)*8
 cl.position.set(cx,cy,(rand(i*23)-.5)*76-18)
 cl.scale.set(2.1,.56,1.45);scene.add(cl);clouds.push({m:cl,z0:cl.position.z})
}
return {scene,camera,update(t){
 const s=t*params.speed,p=s/6
 prop.rotation.z=s*58;foeProp.rotation.z=-s*52
 hero.rotation.z=s<2.0?.32*sin(s*1.2)-.22:s<3.9?.18*sin(s*1.9):.12*sin(s*2.4)
 hero.rotation.x=s<2.0?-.08+.06*sin(s):s<3.9?-.04+.05*cos(s*1.8):.06-.14*smooth(s,3.9,5.8)
 hero.position.set(s<2.0?sin(s*.9)*1.4:0,s<2.0?.4*sin(s*1.3):s<3.9?.2*sin(s*2.1):.25*sin(s*1.6),s<3.9?0:1.6-smooth(s,3.9,6.0)*5.2)
 // Pilot head turn & billowing scarf
 pHead.rotation.y=s>2.0&&s<3.9?smooth(s,2.1,2.7)*1.15-smooth(s,3.3,3.8)*.95:sin(s*1.4)*.2
 scarfSegs.forEach((sc,k)=>{sc.position.x=.08+sin(s*19-k*.8)*.08*(k+1)*.32;sc.position.y=.24+cos(s*15-k)*.04*(k+1)*.25})
 // Muzzle flashes during Beat 2 wing-mount gunnery
 const firing=s>2.45&&s<3.65&&(Math.floor(s*18)%2===0)
 flashes.forEach((fl,i)=>{fl.material.opacity=firing?.88:0;fl.scale.setScalar(.8+.4*rand(Math.floor(s*24)+i))})
 // Enemy Fokker pursuit path & smoke trail
 const fp=clamp((s-.1)/5.6)
 if(s<2.0){
  foe.position.set(-5.8+fp*14.5,1.2+sin(s*1.9)*.9,-13.5+cos(s*1.3)*2.2)
  foe.rotation.set(.14*sin(s*2),-.55+fp*.8,-.42*sin(s*1.7))
 }else if(s<3.9){
  const k2=(s-2.0)/1.9
  foe.position.set(-2.2+k2*5.4+sin(s*2.4)*1.1,1.65+cos(s*2.2)*.65,-11.5+k2*3.4)
  foe.rotation.set(.12,.25-k2*.5,-.38+sin(s*2.8)*.35)
 }else{
  const k3=(s-3.9)/2.1
  foe.position.set(-5.2+k3*2.4,2.8-k3*1.2,-15.5+k3*4.2)
  foe.rotation.set(.08,.32,-.45)
 }
 smokePuffs.forEach((sm,i)=>{
  const lag=i*.42
  sm.position.set(foe.position.x-lag*.45+sin(s*4+i)*.18,foe.position.y+.15+lag*.12+cos(s*3+i)*.12,foe.position.z+1.8+lag*.95)
 })
 terrain.position.z=-24+((s*7.5)%32)
 clouds.forEach(cl=>{cl.m.position.z=((cl.z0+s*8.2+56)%76)-56})
 // 3-Shot Cinema Camera Cuts
 const vibX=.024*sin(s*47),vibY=.022*cos(s*39)
 if(s<2.0){
  // Beat 1: High aerial wide over Somme checkerboard & trenches pushing in
  const k=smooth(s,0,2.0)
  camera.fov=36/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(6.4-k*2.1,5.8-k*1.6,7.2-k*1.4)
  camera.lookAt(-.6+k*.8,-1.8+k*1.2,-4.8)
 }else if(s<3.9){
  // Beat 2: Signature wing-mounted camera looking along strut & pilot toward enemy dogfight
  const k=smooth(s,2.0,3.9)
  camera.fov=40/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(2.95-k*.35+vibX,1.58+.08*sin(s*3)+vibY,2.55-k*.48)
  camera.lookAt(-.25+foe.position.x*.22,.56+foe.position.y*.16,-5.8)
 }else{
  // Beat 3: Dramatic head-on dive toward camera through amber cloud mist (4.6s iconic frame!)
  const k=smooth(s,3.9,6.0)
  camera.fov=(34+k*6)/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(-.35+k*.65+vibX*.4,-.12+k*.36+vibY*.4,-10.8+k*1.6)
  camera.lookAt(hero.position.x,hero.position.y+.24,hero.position.z-.8)
 }
},dispose(){texPool.forEach(tx=>tx.dispose())}}
})
// 1927 orthochromatic amber tint, 24fps gate weave, flicker, scratches, rounded gate & 1s opening iris
c.save()
const gf=Math.floor(time*24)
const flick=.04*sin(gf*3.7)+.02*cos(gf*7.1)
const whiteOut=phase(5.25,6.0)
c.fillStyle='rgba(255,204,128,'+(0.14+flick*.3)+')';c.fillRect(0,0,1920,1080)
if(whiteOut>.01){
 c.fillStyle='rgba(248,236,204,'+(whiteOut*.72)+')';c.fillRect(0,0,1920,1080)
}
// Soft dark vignette
const vig=c.createRadialGradient(960,540,390,960,540,1080)
vig.addColorStop(0,'rgba(22,18,12,0)');vig.addColorStop(.78,'rgba(22,18,12,0.22)');vig.addColorStop(1,'rgba(12,9,6,0.74)')
c.fillStyle=vig;c.fillRect(0,0,1920,1080)
// 1-3 thin vertical nitrate scratches & fine grain
for(let i=0;i<3;i++){
 const sx=260+rand(i*31+Math.floor(gf/3))*1400+sin(gf*1.7+i)*14
 c.fillStyle=i===0?'rgba(255,244,212,0.32)':'rgba(24,18,12,0.28)'
 c.fillRect(sx,0,1.4,1080)
}
for(let i=0;i<360;i++){
 c.fillStyle=i%2?'rgba(255,245,216,0.16)':'rgba(20,15,10,0.18)'
 c.fillRect(rand(i*17+gf)*1920,rand(i*29+gf)*1080,2.6,2)
}
// Opening circular silent-era iris (0 -> 0.9s)
const irisP=phase(0,.92)
if(irisP<.995){
 const ir=60+irisP*1140
 c.save();c.beginPath();c.rect(0,0,1920,1080);c.arc(960,540,ir,0,pi*2,true);c.fillStyle='#0e0b08';c.fill('evenodd');c.restore()
}
// Authentic silent-film rounded projector gate mask (no meta labels)
c.save()
const gx=(rand(gf*11)-.5)*2,gy=(rand(gf*19)-.5)*2
c.beginPath();c.rect(-20,-20,1960,1120)
c.roundRect(84+gx,42+gy,1752,996,38)
c.fillStyle='#0b0907';c.fill('evenodd')
c.restore()
c.restore()
```

### O2 · The Broadway Melody

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O2 The Broadway Melody (1929) — 3-Act Art Deco revue poster (banded gold/silver, marquee, iris mic, chorus)
const groundC='#0a0908',goldD='#805e20',goldM='#d6b560',goldH='#f3e2a2',silvD='#4c5058',silvM='#bfc4c9',silvH='#f1f3f5',creamS='#ebe4d5',heroC='#d97757'
function bandedGrad(x0,y0,x1,y1,gold=true){
 const g=c.createLinearGradient(x0,y0,x1,y1)
 if(gold){
  g.addColorStop(0,goldD);g.addColorStop(.22,goldM);g.addColorStop(.26,goldH);g.addColorStop(.44,goldM)
  g.addColorStop(.48,'#6a4d18');g.addColorStop(.74,goldM);g.addColorStop(.78,goldH);g.addColorStop(1,goldD)
 }else{
  g.addColorStop(0,silvD);g.addColorStop(.24,silvM);g.addColorStop(.28,silvH);g.addColorStop(.46,silvM)
  g.addColorStop(.5,'#3c4048');g.addColorStop(.76,silvM);g.addColorStop(.8,silvH);g.addColorStop(1,silvD)
 }
 return g
}
function drawHeroDancer(x,y,sc,tVal,hatTilt=0){
 local(x,y,0,()=>{
  c.scale(sc,sc)
  const tap=Math.abs(sin(tVal*9.5)),stepL=sin(tVal*9.5),armSw=sin(tVal*4.75)
  // Soft floor reflection shadow
  dot(0,48,38,'rgba(243,226,162,0.14)')
  // Tap legs with banded silver trousers & spats
  line(-12,-4,-18+stepL*12,42,'#262422',10);line(12,-4,18-stepL*12,42-tap*8,'#262422',10)
  box(-28+stepL*12,38,20,8,silvH,4);box(8-stepL*12,38-tap*8,20,8,silvH,4)
  // Elongated Erté tuxedo jacket in sole hero terracotta accent (#D97757)
  path('M-34 -76C-38 -36 -30 -4 -22 2H22C30 -4 38 -36 34 -76Q0 -88 -34 -76Z',heroC)
  path('M-34 -76L-16 -24L0 -38L16 -24L34 -76',goldH,1.8)
  path('M-11 -76L0 -42L11 -76Z',silvH)
  path('M-9 -73L9 -65L9 -73L-9 -65Z','#151311')
  // Left arm holding black cane & right arm tipping straw boater
  path('M-30 -64Q-64 -42 -58 -16',heroC,9);dot(-58,-14,7,creamS)
  line(-64,-22,-44,46,'#141210',4);dot(-64,-22,5,goldH)
  path('M30 -64Q64 -84 54 -106',heroC,9);dot(54,-106,7,creamS)
  // Expressive head with eyes & cheerful smile
  dot(0,-98,21,creamS);ring(0,-98,21,goldD,1.4)
  dot(-7,-100,2.5,'#141210');dot(7,-100,2.5,'#141210')
  path('M-7 -90Q0 -84 7 -90','#141210',2.2)
  // Straw boater hat tilted in rhythm
  local(2,-116,-.14+hatTilt+sin(tVal*4.75)*.08,()=>{
   box(-36,-2,72,7,goldH,3);box(-24,-18,48,17,goldM,3)
   box(-24,-7,48,5,'#181512')
  })
 })
}
function drawChorusGirl(x,y,sc,ph,mirror=1){
 local(x,y,0,()=>{
  c.scale(sc*mirror,sc)
  const kick=Math.max(0,sin(ph)),sway=sin(ph*.5)*.08
  // Elongated Erté legs kicking in chorus wave
  line(-4,4,-8,68,creamS,6.5);line(6,4,16+kick*38,66-kick*54,creamS,6.5)
  box(-14,64,14,7,silvH,3);box(12+kick*38,62-kick*54,14,7,silvH,3)
  // Sequined Art Deco silver/gold bodice & fringe skirt
  path('M-16 -38L-10 6L-26 24H26L10 6L16 -38Z',bandedGrad(-20,-38,20,24,false))
  for(let k=-22;k<=22;k+=7)line(k,14,k+kick*4,26,goldH,1.4)
  // Graceful raised arms
  path('M-14 -32Q-34 -52 -24 -72',creamS,4.5);path('M14 -32Q34 -48 44 -34',creamS,4.5)
  // Face with real features
  dot(0,-54,11,creamS)
  path('M-12 -56Q0 -72 12 -56Q10 -46 6 -48Q0 -58 -12 -56Z','#181512')
  dot(-3.5,-54,1.5,'#141210');dot(3.5,-54,1.5,'#141210')
  path('M-3 -49Q0 -47 3 -49','#8e3e2c',1.4)
  // Feathered Art Deco headdress fan
  local(0,-66,sway,()=>{
   for(let f=-3;f<=3;f++){
    local(0,0,f*.22,()=>{
     path('M0 0Q-6 -22 0 -40Q6 -22 0 0Z',f%2?goldH:silvH)
    })
   }
   dot(0,-4,4.5,goldM)
  })
 })
}
function drawProscenium(tVal){
 // Stepped ziggurat gold proscenium frame + chasing marquee bulbs
 for(let k=0;k<4;k++){
  const ins=14+k*14,ty=12+k*10
  c.strokeStyle=k%2?goldH:goldM;c.lineWidth=k===0?3.4:1.8
  c.strokeRect(ins,ty,960-ins*2,516-ty*2)
 }
 // Stepped corner ziggurats
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const bx=sx<0?14:946,by=sy<0?12:528
  for(let j=0;j<3;j++){
   const sz=34-j*9
   box(sx<0?bx:bx-sz,sy<0?by:by-sz,sz,sz,j%2?goldD:goldM)
  }
 }
 // Chasing bulbs along top & side frame
 const phaseIdx=Math.floor(tVal*14)
 for(let i=0;i<28;i++){
  const bx=54+i*31.5,lit=(i+phaseIdx)%3===0
  dot(bx,22,lit?4.2:2.6,lit?goldH:goldD)
  if(lit)shade(bx,22,12,'#f3e2a255')
 }
 for(let i=0;i<14;i++){
  const by=50+i*33,lit=(i+phaseIdx)%3===0
  for(const bx of [24,936]){
   dot(bx,by,lit?4:2.5,lit?goldH:goldD)
   if(lit)shade(bx,by,11,'#f3e2a244')
  }
 }
}
bg(groundC)
if(time<2.0){
 // BEAT 1 (0.0 - 2.0s): Astor Theatre marquee + parting velvet curtains + tap dancer on left
 const p1=phase(0,2.0),curt=phase(.55,1.95),zoom1=1+p1*.12
 c.save();c.translate(480,270);c.scale(zoom1,zoom1);c.translate(-480,-270)
 // Art Deco gold/silver sunburst behind curtains
 local(480,310,time*.12,()=>{
  for(let i=0;i<24;i++){
   const a=-pi+i*pi/12
   local(0,0,a,()=>{
    const rg=c.createLinearGradient(0,0,0,-520)
    rg.addColorStop(0,i%2?'#d6b56055':'#bfc4c938');rg.addColorStop(1,'#0a090800')
    path('M0 0L-22 -520L22 -520Z',rg)
   })
  }
 })
 // Parting pleated theatre curtains
 for(const s of [-1,1]){
  const shift=curt*275
  for(let f=0;f<6;f++){
   const cx=s<0?(40+f*72-shift):(920-f*72+shift-72)
   const cg=c.createLinearGradient(cx,0,cx+72,0)
   cg.addColorStop(0,'#171310');cg.addColorStop(.5,'#352a1e');cg.addColorStop(1,'#100d0a')
   box(cx,36,74,470,cg)
   line(cx+36,36,cx+36,506,'#d6b56033',1.2)
  }
 }
 // Illuminated Astor Theatre Art Deco Marquee Signboard
 box(168,94,624,186,'#14110e',4)
 box(178,104,604,166,bandedGrad(178,104,782,270,true),2)
 box(188,114,584,146,'#0d0b09',2)
 // Marquee chasing border bulbs
 const mi=Math.floor(time*15)
 for(let i=0;i<20;i++){
  const lx=194+i*30,on=(i+mi)%2===0
  dot(lx,109,on?4.4:2.5,on?goldH:goldD);dot(lx,265,on?4.4:2.5,on?goldH:goldD)
 }
 text('THE BROADWAY MELODY',480,174,42,goldH,'Georgia',800)
 line(228,198,732,198,goldM,2)
 text('ALL TALKING  ·  ALL SINGING  ·  ALL DANCING',480,228,16.5,silvH,'Helvetica Neue',700)
 // Stepped marble theatre sidewalk & columns
 for(let j=0;j<4;j++){
  const w=780-j*54,y=486-j*18
  box(480-w/2,y,w,18,j%2?'#1c1916':'#2a241d')
  line(480-w/2,y,480+w/2,y,goldM,2)
 }
 drawHeroDancer(238,408,.96,time,0)
 c.restore()
}else if(time<3.9){
 // BEAT 2 (2.0 - 3.9s): Giant rotating concentric silver/gold Art Deco iris stage + chrome condenser mic + soundwaves
 const p2=phase(2.0,3.9),zoom2=.94+p2*.24
 c.save();c.translate(480,270);c.scale(zoom2,zoom2);c.translate(-480,-270)
 // Sweeping twin spotlights
 for(const s of [-1,1]){
  beam(480+s*380,530,110,680,'#f3e2a21e',pi+s*(.42+.18*sin(time*2.1+s)))
 }
 // Rotating concentric Art Deco metallic iris discs
 local(480,256,time*.35,()=>{
  for(let r=230;r>=64;r-=28){
   dot(0,0,r,r%56===6?bandedGrad(-r,-r,r,r,true):bandedGrad(-r,r,r,-r,false))
   ring(0,0,r,groundC,2.2)
  }
  for(let i=0;i<16;i++){
   local(0,0,i*pi/8,()=>{
    path('M0 -72L-14 -228L14 -228Z',i%2?'#0a090855':'#f3e2a233')
    line(0,-72,0,-228,goldH,1.4)
   })
  }
 })
 // Radiating golden soundwaves & flying silver notes
 for(let i=0;i<6;i++){
  const wf=((time-2.0)*1.3+i/6)%1,wr=62+wf*280
  c.save();c.globalAlpha=(1-wf)*.85
  ring(480,256,wr,i%2?goldH:silvH,3.2-wf*2.2)
  c.restore()
 }
 for(let n=0;n<8;n++){
  const nf=((time-2.0)*.9+n/8)%1,na=-pi*.85+n*.25+sin(time*3+n)*.15
  const nx=480+cos(na)*(90+nf*260),ny=256+sin(na)*(80+nf*180)
  c.save();c.globalAlpha=(1-nf)*.92
  dot(nx,ny,6,n%2?goldH:silvH);line(nx+5,ny,nx+5,ny-22,n%2?goldH:silvH,2.4)
  path('M'+(nx+5)+' '+(ny-22)+'L'+(nx+19)+' '+(ny-16),n%2?goldH:silvH,3.2)
  c.restore()
 }
 // Towering banded-chrome ring-spring studio microphone
 local(480,256,0,()=>{
  box(-10,108,20,164,bandedGrad(-10,108,10,108,false))
  box(-58,250,116,18,bandedGrad(-58,250,58,250,true),4)
  ring(0,0,92,bandedGrad(-92,-92,92,92,false),11)
  ring(0,0,78,goldH,2.4)
  // 8 coiled suspension springs
  for(let sp=0;sp<8;sp++){
   const a=sp*pi/4
   line(cos(a)*48,sin(a)*48,cos(a)*84,sin(a)*84,goldM,2.6)
  }
  dot(0,0,50,bandedGrad(-50,-40,50,40,false))
  ring(0,0,50,goldH,2.6)
  for(let g=-30;g<=30;g+=10)box(-34,g-2,68,4.2,'#141210',2)
  shade(0,-14,56,'#f3e2a238')
 })
 // Flanking silhouettes of chorus dancers on left/right wings
 drawChorusGirl(146,396,.95,time*6.2,1)
 drawChorusGirl(814,396,.95,time*6.2+1.2,-1)
 c.restore()
}else{
 // BEAT 3 (3.9 - 6.0s): Grand Climax Revue Stage (4.6s iconic hero poster!)
 const p3=phase(3.9,5.8),zoom3=1.06-p3*.06
 c.save();c.translate(480,270);c.scale(zoom3,zoom3);c.translate(-480,-270)
 // Rotating Cassandre gold/silver sunburst backdrop
 local(480,335,sin(time*.8)*.08,()=>{
  for(let i=0;i<28;i++){
   const a=-pi+i*pi/27
   local(0,0,a,()=>{
    const g=c.createLinearGradient(0,0,0,-560)
    g.addColorStop(0,i%2?'#d6b56066':'#bfc4c93d');g.addColorStop(1,'#0a090800')
    path('M0 0L-18 -560L18 -560Z',g)
   })
  }
 })
 // Central theatrical spotlight cone & silver halo rings behind hero
 beam(480,24,186,520,'#f3e2a226',0)
 ring(480,246,162,bandedGrad(318,84,642,408,false),6)
 ring(480,246,144,goldM,2.2)
 for(let r=0;r<4;r++){
  const rf=((time-3.9)*1.1+r/4)%1
  c.save();c.globalAlpha=(1-rf)*.55;ring(480,246,168+rf*160,goldH,1.8);c.restore()
 }
 // Stepped ziggurat Art Deco grand staircase
 for(let j=0;j<6;j++){
  const w=820-j*74,y=502-j*24
  box(480-w/2,y,w,24,j%2?'#1e1b17':'#2b251e')
  box(480-w/2,y,w,4,bandedGrad(480-w/2,y,480+w/2,y,true))
 }
 // Twin synchronized Erté kicking chorus lines rippling toward center
 for(let i=0;i<3;i++){
  const ph=time*6.6-i*.72
  drawChorusGirl(148+i*76,368-i*14,.86-i*.05,ph,1)
  drawChorusGirl(812-i*76,368-i*14,.86-i*.05,ph,-1)
 }
 // Hero tap star leaping front-and-center on upper platform
 const leap=Math.abs(sin((time-3.9)*5.2))*16
 drawHeroDancer(480,298-leap,1.18,time,.16*sin(time*4))
 // Bottom Art Deco plaque cleanly framed above proscenium sill
 box(258,432,444,44,'#0d0b09',3)
 c.strokeStyle=goldM;c.lineWidth=2.2;c.strokeRect(262,436,436,36)
 text('THE BROADWAY MELODY',480,461,22,goldH,'Georgia',800)
 c.restore()
}
// Shared Art Deco proscenium frame, sparkling star glints & fine airbrush grain
drawProscenium(time)
for(let i=0;i<14;i++){
 const gx=70+rand(i*19)*820,gy=56+rand(i*23)*360,tw=.2+.8*Math.abs(sin(time*4.5+i*1.7))
 c.save();c.globalAlpha=tw*.78
 line(gx-7,gy,gx+7,gy,goldH,1.2);line(gx,gy-7,gx,gy+7,goldH,1.2)
 c.restore()
}
noise(850,'#f3e2a218')
```

### O3 · All Quiet on the Western Front

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O3 All Quiet on the Western Front (1930) — Käthe Kollwitz expressionist woodcut (65%+ solid black, single #D97757 hero plate)
const inkB='#17130f',paperC='#e8dfca',heroC='#d97757'
function gouge(x1,y1,x2,y2,w=2.4,col=paperC){
 // Tapered woodcut gouge mark (pointed entry/exit)
 const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,nx=-dy/len*w*.5,ny=dx/len*w*.5
 const mx=(x1+x2)*.5,my=(y1+y2)*.5
 c.fillStyle=col;c.beginPath()
 c.moveTo(x1,y1);c.quadraticCurveTo(mx+nx,my+ny,x2,y2);c.quadraticCurveTo(mx-nx,my-ny,x1,y1)
 c.fill()
}
function woodTexture(){
 // Horizontal woodblock grain streaks & under-inked speckle (±5%)
 for(let i=0;i<36;i++){
  const y=12+i*15+sin(i*2.1)*4,x=rand(i*13)*420,len=140+rand(i*19)*360
  line(x,y,x+len,y+(rand(i*7)-.5)*5,'rgba(232,223,202,0.08)',1.2)
 }
 for(let i=0;i<520;i++){
  const sx=rand(i*29)*960,sy=rand(i*41)*540
  box(sx,sy,2.4,1.6,i%3?'rgba(232,223,202,0.11)':'rgba(23,19,15,0.12)')
 }
}
function drawStahlhelm(x,y,sc,col=inkB){
 local(x,y,0,()=>{
  c.scale(sc,sc)
  path('M-64 12C-66 -46 -36 -74 0 -74C38 -74 64 -44 62 12L78 24L46 28L38 14H-42L-52 28L-76 22Z',col)
  // Bold white woodcut contour highlight along helmet dome
  gouge(-48,-24,-8,-58,5.2,paperC);gouge(-34,-12,8,-44,3.4,paperC);gouge(-58,14,48,14,2.8,paperC)
 })
}
function drawButterfly(x,y,sc,tVal){
 const fl=.36+.64*Math.abs(sin(tVal*8.5))
 local(x,y,-.18+.12*sin(tVal*3.1),()=>{
  c.scale(sc,sc*fl)
  path('M0 0C-18 -26 -46 -18 -36 6C-26 22 -8 14 0 3Z',paperC)
  path('M0 0C18 -26 46 -18 36 6C26 22 8 14 0 3Z',paperC)
  path('M0 3C-14 14 -28 30 -14 34C-4 36 0 18 0 3Z',paperC)
  path('M0 3C14 14 28 30 14 34C4 36 0 18 0 3Z',paperC)
  path('M-8 -8L-26 -12M8 -8L26 -12',inkB,2.2)
  line(0,-12,0,14,inkB,2.8)
 })
}
bg(inkB)
if(time<2.0){
 // BEAT 1 (0.0 - 2.0s): Slow trench pan across 3 Kollwitz carved faces + oversized hands in stark shaft of light
 const pan=phase(0,2.0)*96,zoom1=1+phase(0,2.0)*.08
 c.save();c.translate(480-pan+48,270);c.scale(zoom1,zoom1);c.translate(-480,-270)
 // Single diagonal shaft of light from upper-left trench opening
 path('M-40 -20L320 -20L660 560L180 560Z','rgba(232,223,202,0.12)')
 for(let i=0;i<44;i++){
  const t0=i/44,lx=40+t0*420,ly=20+rand(i*17)*160
  gouge(lx,ly,lx+65+rand(i*5)*55,ly+90+rand(i*9)*45,2.4+rand(i)*2.6,paperC)
 }
 // Carved trench timber beams
 for(let b=0;b<5;b++){
  const bx=-40+b*248
  box(bx,0,34,540,inkB)
  gouge(bx+6,30,bx+8,220,3,paperC);gouge(bx+10,270,bx+8,480,2.5,paperC)
 }
 // Figure 1 (Left): Soldier burying face in huge carved white hands
 local(192,324,0,()=>{
  path('M-112 220L-86 38Q-30 -6 40 2L96 220Z',inkB)
  gouge(-82,46,-46,170,4,paperC);gouge(-64,58,-34,174,2.8,paperC)
  // White carved skull-like face
  path('M-34 -72C-36 -112 36 -112 34 -72C32 -28 22 -2 0 4C-22 -2 -32 -28 -34 -72Z',paperC)
  drawStahlhelm(0,-84,.82,inkB)
  // Oversized dramatic Kollwitz hands covering cheeks
  for(const s of [-1,1]){
   path('M'+(s*48)+' 36L'+(s*38)+' -36C'+(s*22)+' -52 '+(s*8)+' -48 '+(s*10)+' -18L'+(s*18)+' 36Z',paperC)
   path('M'+(s*48)+' 36L'+(s*38)+' -36C'+(s*22)+' -52 '+(s*8)+' -48 '+(s*10)+' -18',inkB,3.5)
   for(let f=0;f<3;f++)line(s*(16+f*8),-42,s*(20+f*8),-12,inkB,2.6)
  }
 })
 // Figure 2 (Center): Wide-eyed soldier staring straight out (1930 poster homage)
 const breath=sin(time*2.6)*3
 local(492,310+breath,0,()=>{
  path('M-136 240L-104 34Q0 -20 108 32L144 240Z',inkB)
  // Collar & jacket white woodcut strokes
  gouge(-96,52,-48,186,4.5,paperC);gouge(92,50,48,184,4.2,paperC);gouge(-34,34,0,78,3.6,paperC);gouge(34,34,0,78,3.6,paperC)
  // Stark white carved face with deep black hollow eyes
  path('M-52 -66C-54 -116 54 -116 52 -66C48 -6 30 28 0 34C-30 28 -48 -6 -52 -66Z',paperC)
  path('M-52 -66C-48 -6 -30 28 0 34C30 28 48 -6 52 -66',inkB,4.5)
  // Deep gouged brow, hollow eyes, gaunt cheekbones
  path('M-36 -56Q-18 -64 -6 -52Q-18 -40 -36 -48Z',inkB);dot(-20,-51,4.5,paperC)
  path('M36 -56Q18 -64 6 -52Q18 -40 36 -48Z',inkB);dot(20,-51,4.5,paperC)
  path('M-3 -42L-7 -12L6 -10',inkB,3.5)
  path('M-22 8Q0 2 22 8Q0 18 -22 8Z',inkB)
  gouge(-38,-18,-18,8,2.6,inkB);gouge(38,-18,18,8,2.6,inkB)
  drawStahlhelm(0,-84,1.16,inkB)
 })
 // Figure 3 (Right): Exhausted leaning soldier
 local(794,352,0,()=>{
  path('M-104 200L-74 28Q-10 -12 72 22L108 200Z',inkB)
  path('M-32 -54C-34 -94 34 -94 32 -54C28 -8 18 16 0 20C-18 16 -28 -8 -32 -54Z',paperC)
  path('M-22 -42Q-12 -36 -4 -42M4 -42Q12 -36 22 -42',inkB,3.2)
  path('M-12 -10Q0 -4 12 -10',inkB,2.8)
  drawStahlhelm(-4,-68,.86,inkB)
 })
 c.restore()
}else if(time<3.9){
 // BEAT 2 (2.0 - 3.9s): Medium shot — Paul (#D97757 overprinted woodblock plate) slowly reaching arm out of embrasure to white butterfly
 const reach=phase(2.15,3.85),zoom2=1+phase(2.0,3.9)*.14
 c.save();c.translate(480+reach*34,270-reach*10);c.scale(zoom2,zoom2);c.translate(-480,-270)
 // Dark sandbagged trench wall with expressive vertical woodcut timber gouges + bright embrasure window on right
 for(let b=0;b<4;b++){
  const bx=46+b*118
  gouge(bx,36,bx+4,230,3.2,paperC);gouge(bx+14,270,bx+10,490,2.4,paperC)
  for(let k=0;k<5;k++)gouge(bx-14+k*8,72+k*36,bx+48+k*6,82+k*36,1.8,paperC)
 }
 box(540,94,340,186,paperC)
 // Diagonal gouges framing window light
 for(let i=0;i<24;i++){
  gouge(548+rand(i*13)*220,104+rand(i*7)*85,520+rand(i*13)*220,132+rand(i*7)*85,2.2,inkB)
 }
 // Tin can on embrasure sill + clearly silhouetted white carved butterfly
 box(712,232,46,52,inkB);gouge(720,240,720,276,3,paperC);gouge(734,242,734,274,2,paperC)
 dot(744+sin(time*4)*4,198-sin(time*6)*4,36,inkB)
 drawButterfly(744+sin(time*4)*4,198-sin(time*6)*4,1.08,time)
 // Sandbag silhouettes along sill
 for(let s=0;s<5;s++){
  const sx=486+s*94,sy=286+(s%2)*8
  path('M'+(sx-52)+' '+sy+'Q'+sx+' '+(sy-28)+' '+(sx+52)+' '+sy+'L'+(sx+46)+' '+(sy+48)+'H'+(sx-46)+'Z',inkB)
  gouge(sx-34,sy-6,sx+28,sy-10,3.2,paperC)
 }
 // Hero Soldier Paul with single flat terracotta woodblock plate (#D97757) + black gouges overprinted
 local(338,348,0,()=>{
  // Coat torso in hero terracotta block
  path('M-158 210L-116 28Q-38 -24 54 -14L114 210Z',heroC)
  // Bold woodcut black shadow & gouges stamped directly over the terracotta block
  path('M-158 210L-116 28Q-70 20 -44 210Z',inkB)
  for(let k=0;k<11;k++)gouge(-92+k*14,24+k*14,-36+k*12,64+k*14,4.2,inkB)
  gouge(-24,10,22,138,4.6,paperC);gouge(-6,18,38,142,3,paperC)
  // Expressive white profile face under heavy German helmet
  path('M-46 -68C-46 -112 42 -114 52 -66L62 -46L44 -34L48 -14C34 10 -24 14 -44 -20Z',paperC)
  path('M-46 -68C-46 -112 42 -114 52 -66L62 -46L44 -34L48 -14C34 10 -24 14 -44 -20Z',inkB,4)
  dot(26,-56,5.5,inkB);path('M10 -66L38 -62',inkB,4);path('M18 -20L40 -22',inkB,3.2)
  drawStahlhelm(-4,-86,1.22,inkB)
  // Extending terracotta sleeve & oversized expressive carved hand reaching toward butterfly
  const ex=162+reach*186,ey=-58-reach*56
  path('M36 16Q'+(106+reach*76)+' '+(-2-reach*26)+' '+ex+' '+ey,heroC,38)
  path('M36 16Q'+(106+reach*76)+' '+(-2-reach*26)+' '+ex+' '+ey,inkB,4.5)
  gouge(58,8,ex-24,ey+8,3.6,paperC)
  // Oversized Kollwitz hand with splayed fingers
  local(ex,ey,-.24,()=>{
   path('M-8 -16L32 -22L64 -34L68 -24L38 -10L74 -12L74 -2L38 2L68 10L64 20L32 14L44 28L34 34L4 18Z',paperC)
   path('M-8 -16L32 -22L64 -34L68 -24L38 -10L74 -12L74 -2L38 2L68 10L64 20L32 14L44 28L34 34L4 18Z',inkB,3.4)
  })
 })
 c.restore()
}else{
 // BEAT 3 (3.9 - 6.0s): Iconic Wide Finale (4.6s poster!) — Flare light over No Man's Land crosses, ghostly marching column & hero hand reaching to butterfly
 const p3=phase(3.9,6.0),zoom3=1.08-p3*.08
 c.save();c.translate(480,270);c.scale(zoom3,zoom3);c.translate(-480,-270)
 // Single glowing cloud opening / flare burst in upper-left sky
 dot(268,128,96,paperC)
 for(let i=0;i<36;i++){
  const a=i*pi/18
  gouge(268+cos(a)*86,128+sin(a)*86,268+cos(a)*(186+rand(i*7)*140),128+sin(a)*(130+rand(i*11)*90),4.2+rand(i)*4,paperC)
 }
 // Stark cratered No Man's Land ridge & shattered tree trunks
 path('M-40 318Q180 278 390 302Q640 264 1000 312V580H-40Z',inkB)
 for(const [tx,ty,th] of [[108,300,136],[204,292,108],[832,292,142]]){
  path('M'+tx+' '+ty+'L'+(tx-9)+' '+(ty-th)+'L'+(tx+6)+' '+(ty-th+22)+'L'+(tx+14)+' '+ty+'Z',inkB)
  gouge(tx-2,ty-th*.8,tx+2,ty-14,2.8,paperC)
  line(tx-4,ty-th*.62,tx-34,ty-th*.9,inkB,5);line(tx+4,ty-th*.46,tx+32,ty-th*.76,inkB,4)
 }
 // Ghostly marching soldier silhouettes fading into horizon
 const ghostA=phase(4.1,5.6)*.72
 c.save();c.globalAlpha=ghostA
 for(let g=0;g<7;g++){
  const gx=140+g*72-p3*28,gy=292+sin(g*1.3)*8,gsc=.44+g*.04
  local(gx,gy,0,()=>{
   c.scale(gsc,gsc)
   path('M-14 0L-10 -46H10L14 0Z',paperC)
   path('M-16 -52C-16 -72 16 -72 16 -52Z',paperC)
   line(12,-58,28,-96,paperC,3)
  })
 }
 c.restore()
 // Rows of stark white woodcut crosses across battlefield
 for(let i=0;i<15;i++){
  const cx=54+i*56+sin(i*3)*12,cy=328+(i%3)*34,ch=38+(i%3)*14,tilt=(rand(i*17)-.5)*.22
  local(cx,cy,tilt,()=>{
   box(-3,-ch,6,ch,paperC);box(-ch*.36,-ch*.72,ch*.72,5,paperC)
   gouge(-2,-ch+4,-2,-6,1.6,inkB)
  })
 }
 // Barbed wire X-stakes across midground
 for(let i=0;i<6;i++){
  const wx=92+i*154,wy=388+sin(i*2)*12
  line(wx-16,wy+24,wx+16,wy-24,paperC,3);line(wx+16,wy+24,wx-16,wy-24,paperC,3)
 }
 // Foreground right hero Paul silhouette (#D97757 overprinted block) reaching up toward white butterfly
 local(742,462,0,()=>{
  path('M-108 98L-72 -44Q-24 -78 44 -68L92 98Z',heroC)
  path('M-108 98L-72 -44Q-34 -34 -24 98Z',inkB)
  gouge(-34,-54,18,64,4,paperC);gouge(-12,-48,36,68,2.8,paperC)
  drawStahlhelm(-12,-104,.94,inkB)
  const lift=p3*18
  path('M-46 -22Q-108 -68 -164 '+(-108-lift),heroC,22)
  path('M-46 -22Q-108 -68 -164 '+(-108-lift),inkB,3.5)
  local(-174,-114-lift,.35,()=>{
   path('M0 0L-34 -18L-38 -8L-12 4L-40 2L-40 12L-10 14L-32 24L-24 32L6 14Z',paperC)
   path('M0 0L-34 -18L-38 -8L-12 4L-40 2L-40 12L-10 14L-32 24L-24 32L6 14Z',inkB,2.6)
  })
 })
 drawButterfly(528-p3*18,248-p3*12+sin(time*4)*6,1.16,time)
 c.restore()
}
// Uncut black woodblock border & woodgrain speckle
c.strokeStyle=inkB;c.lineWidth=18;c.strokeRect(9,9,942,522)
c.strokeStyle=paperC;c.lineWidth=2.5;c.strokeRect(20,20,920,500)
woodTexture()
```

### O4 · Cimarron

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O4 Cimarron (1931) — 1889 gold-toned albumen photograph with horizontal smear, soft edges & single #D97757 hand-tinted hero
const creamH='#f2dcb4',skyMid='#e1c593',prairieA='#b8925d',prairieB='#87633b',umberD='#2e1c0f',umberM='#4d321c',vigC='#785634',heroTint='#d97757'
function drawGallopHorse(x,y,sc,tVal,isHero=false,fire=0){
 // Currier & Ives flying-gallop silhouette + 3-layer horizontal albumen smear
 const stride=sin(tVal*13.5),bob=sin(tVal*13.5+1.1)*4.5
 for(let sm=2;sm>=0;sm--){
  c.save()
  c.globalAlpha=sm===0?1:(sm===1?.24:.12)
  const ox=-sm*11*sc
  local(x+ox,y+bob*sc,0,()=>{
   c.scale(sc,sc)
   const col=sm>0?umberM:umberD
   // Flowing tail
   path('M-42 -26Q-72 -32 -84 -12Q-66 -12 -46 -16Z',col)
   // Powerful horse torso, neck & head
   path('M-46 -18C-38 -36 16 -38 34 -24L56 -52L76 -46L70 -36L52 -32L42 -8C14 4 -28 2 -46 -18Z',col)
   // Flying gallop forelegs & hindlegs
   const f1=stride*24,f2=-stride*22
   path('M28 -14Q'+(44+f1*.4)+' 4 '+(52+f1)+' 24',col,6.5)
   path('M22 -12Q'+(32+f2*.4)+' 8 '+(36+f2)+' 26',col,6)
   path('M-34 -14Q'+(-46+f2*.5)+' 6 '+(-58+f2)+' 24',col,7)
   path('M-26 -12Q'+(-36+f1*.5)+' 8 '+(-44+f1)+' 26',col,6.2)
   // Rider
   if(isHero){
    // Hand-tinted transparent terracotta dye coat (sole color!)
    path('M-18 -26L-12 -74Q4 -82 18 -72L22 -26Z',sm===0?heroTint:'rgba(217,119,87,0.35)')
    // Fluttering scarf
    path('M-10 -68Q-34 -74 -48 -62Q-30 -56 -8 -60Z',sm===0?heroTint:'rgba(217,119,87,0.3)')
    // Expressive face & white wide-brimmed cowboy Stetson hat
    dot(4,-86,11,'#e6cba0')
    path('M-28 -92Q4 -102 36 -90Q4 -82 -28 -92Z','#f5e6c8')
    path('M-14 -94L-10 -114Q4 -118 18 -114L20 -94Z','#ebd5ad')
    line(-14,-97,20,-97,umberM,2.5)
    // Raised arm with revolver when firing in Beat 3
    if(fire>0){
     path('M14 -66L38 -114',sm===0?heroTint:umberM,8)
     path('M36 -116L48 -134L54 -130L42 -112Z',umberD)
     if(fire>.35){
      const fl=(1-Math.abs(fire-.65)*2.8)
      if(fl>0){
       shade(52,-136,48*fl,'#fff5d6cc')
       burst(52,-136,10,6,22*fl,'#fff3d0',2.2,tVal*2)
      }
     }
    }else{
     path('M14 -64Q34 -52 44 -40',sm===0?heroTint:umberM,7.5)
    }
   }else{
    path('M-14 -24L-8 -64L14 -62L16 -24Z',col)
    dot(4,-74,8,col);path('M-16 -78Q4 -86 24 -76Z',col)
   }
  })
  c.restore()
 }
}
function drawWagon(x,y,sc,tVal){
 const bob=sin(tVal*10+x*.05)*2.2*sc
 local(x,y+bob,0,()=>{
  c.scale(sc,sc)
  // Dust cloud behind wheels
  shade(-52,4,46,'#f2dcb470')
  // Canvas prairie schooner bonnet
  path('M-64 -20C-58 -76 42 -80 56 -20Z','#e8d3a9')
  for(let r=-42;r<=34;r+=24)path('M'+r+' -20Q'+(r+4)+' -64 '+(r-2)+' -68','rgba(120,86,52,0.42)',1.8)
  box(-62,-22,118,18,umberD,2)
  // Spinning spoked wheels
  for(const wx of [-42,34]){
   ring(wx,4,17,umberD,3.4);ring(wx,4,10,umberM,1.4)
   for(let sp=0;sp<6;sp++){
    const a=tVal*9+sp*pi/3
    line(wx,4,wx+cos(a)*16,4+sin(a)*16,umberD,1.5)
   }
  }
  // Pulling pair of horses
  for(let h=0;h<2;h++){
   const hx=86+h*44,hy=-10+sin(tVal*12+h)*3
   line(54,-10,hx-10,hy,umberD,1.8)
   path('M'+(hx-18)+' '+(hy-8)+'L'+(hx+14)+' '+(hy-12)+'L'+(hx+26)+' '+(hy-26)+'L'+(hx+32)+' '+(hy-20)+'L'+(hx+18)+' '+(hy+2)+'L'+(hx-16)+' '+(hy+4)+'Z',umberD)
   const lg=sin(tVal*13+h*2)*10
   line(hx-12,hy+2,hx-16+lg,19,umberD,3.2);line(hx+12,hy,hx+14-lg,19,umberD,3.2)
  }
 })
}
function drawPrairie(panX,yHorizon){
 // Luminous cream albumen sky (~90% lightness) + soft prairie mesas + grass tufts
 bg(grad(creamH,skyMid,yHorizon+30))
 box(-140,yHorizon,1240,540-yHorizon+120,grad(prairieA,prairieB,540))
 // Emulsion sky blotches
 shade(260-panX*.08,118,240,'#fff7e288');shade(720-panX*.06,148,220,'#ecd3a255')
 // Distant low mesas (soft tonal bands, no hard black outline)
 path('M-120 '+(yHorizon+8)+'L80 '+(yHorizon-22)+'L210 '+(yHorizon-22)+'L274 '+(yHorizon+4)+'L480 '+(yHorizon-12)+'L620 '+(yHorizon-30)+'L750 '+(yHorizon-28)+'L824 '+(yHorizon+2)+'L1080 '+(yHorizon-8)+'V'+(yHorizon+50)+'H-120Z','rgba(154,116,72,0.58)')
 // Visible dry-point prairie hatching & grass tufts
 for(let i=0;i<68;i++){
  const gx=((i*47-panX*.7)%1160+1160)%1160-80,gy=yHorizon+14+rand(i*19)*(520-yHorizon)
  line(gx,gy,gx+16+rand(i*7)*28,gy,'rgba(92,62,34,0.34)',1.4)
  if(i%3===0){
   line(gx,gy,gx-5,gy-9,'rgba(78,50,26,0.42)',1.3)
   line(gx,gy,gx+3,gy-11,'rgba(78,50,26,0.42)',1.3)
  }
 }
}
if(time<4.05){
 // BEATS 1 & 2 (0.0 - 4.05s): Dramatic ease-out pullback from tight hero galloping close-up to sweeping 1889 Oklahoma Land Rush panorama!
 const pull=ease(clamp(time/3.85))
 const camZ=2.05-pull*1.05,camX=(1-pull)*-46,camY=(1-pull)*98
 c.save();c.translate(480-camX,270-camY);c.scale(camZ,camZ);c.translate(-480,-270)
 drawPrairie(time*155,270)
 // Packed middle band of repeated wagons, stagecoaches & rival horsemen revealed during pullback
 for(let i=0;i<7;i++){
  const rx=((70+i*148+time*(115+i*12))%1140)-90
  drawGallopHorse(rx,304+(i%3)*12,.38+(i%2)*.07,time+i,false,0)
 }
 drawWagon(((44+time*108)%1160)-110,322,.52,time)
 drawWagon(((340+time*132)%1160)-110,342,.66,time+1.3)
 drawWagon(((640+time*118)%1160)-110,332,.58,time+2.4)
 drawWagon(((910+time*124)%1160)-110,350,.72,time+3.1)
 // Billowing prairie dust band
 for(let d=0;d<16;d++){
  const dx=((d*76+time*140)%1140)-70,dy=332+sin(d*2.3)*28
  shade(dx,dy,54+rand(d*7)*44,'#f2dcb475')
 }
 // Rival riders in midground
 drawGallopHorse(((210+time*165)%1140)-80,378,.68,time+.8,false,0)
 drawGallopHorse(((720+time*152)%1140)-80,388,.72,time+2.1,false,0)
 // Hero Yancey Cravat charging ahead in foreground
 drawGallopHorse(412+pull*150,398,1.02,time,true,0)
 c.restore()
}else{
 // BEAT 3 (4.05 - 6.0s): Cut to hero close-medium — raises revolver skyward and fires with recoil jolt (4.6s iconic frame!)
 const p3=phase(4.05,6.0),fireT=clamp((time-4.42)/.65)
 const jolt=fireT>0&&fireT<.5?sin(fireT*pi*6)*11*(1-fireT*2):0
 const camZ=1.08+p3*.14
 c.save();c.translate(480+jolt,270-Math.abs(jolt)*.6);c.scale(camZ,camZ);c.translate(-480,-270)
 drawPrairie(time*220,248)
 // Background charging wagon & riders through sunlit dust
 drawWagon(((140+(time-4.05)*190)%1120)-90,308,.74,time)
 drawGallopHorse(((680+(time-4.05)*210)%1120)-90,318,.68,time+.7,false,0)
 for(let d=0;d<14;d++){
  const dx=((d*88+time*185)%1120)-70,dy=344+sin(d*1.9)*34
  shade(dx,dy,66+rand(d*11)*42,'#f2dcb485')
 }
 // Hero close-medium firing skyward
 drawGallopHorse(456+p3*36,426,1.68,time,true,fireT)
 c.restore()
}
// 1880s Gold-Toned Albumen Print Finish: warm umber vignette, blotchy emulsion, silver-halide grain & hairline scratches
const vg=c.createRadialGradient(480,270,210,480,270,565)
vg.addColorStop(0,'rgba(120,86,52,0)');vg.addColorStop(.72,'rgba(120,86,52,0.28)');vg.addColorStop(1,'rgba(46,28,15,0.84)')
bg(vg)
const gf=Math.floor(time*24)
for(let i=0;i<2;i++){
 const sx=140+rand(i*23+gf)*680
 line(sx,0,sx+(rand(i*5+gf)-.5)*16,540,'rgba(242,220,180,0.22)',1)
}
c.strokeStyle='rgba(242,220,180,0.65)';c.lineWidth=12;c.strokeRect(6,6,948,528)
c.strokeStyle='rgba(77,50,28,0.65)';c.lineWidth=1.8;c.strokeRect(18,18,924,504)
noise(2100,'#f2dcb424')
```

### O5 · Grand Hotel

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O5 Grand Hotel (1932) — 3D MGM silver-nitrate Art Deco circular lobby (overhead rings -> eye-level bellhop track)
scene.background=new T.Color(0x0f1012)
scene.fog=new T.FogExp2(0x111215,.024)
key.color.set(0xf5f7fa);key.intensity=2.95;key.position.set(2,22,4)
const shaftL=new T.PointLight(0xffffff,3.4,36);shaftL.position.set(0,12,0);scene.add(shaftL)
const frontL=new T.DirectionalLight(0xeef2f8,1.55);frontL.position.set(-6,6,12);scene.add(frontL)
const heroL=new T.PointLight(0xd97757,1.4,8);scene.add(heroL)
const texPool=[]
function mkTex(w,h,fn){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 fn(cv.getContext('2d'),w,h)
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
 texPool.push(tx);return tx
}
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
// High-contrast gleaming black-and-white Art Deco checkerboard marble floor
const checkTex=mkTex(1024,1024,(p,w,h)=>{
 const n=16,sz=w/n
 for(let r=0;r<n;r++)for(let col=0;col<n;col++){
  const isW=(r+col)%2===0
  p.fillStyle=isW?'#e4e7ec':'#15161a'
  p.fillRect(col*sz,r*sz,sz,sz)
  // Subtle marble veining
  p.strokeStyle=isW?'rgba(80,86,96,0.14)':'rgba(235,238,244,0.1)'
  p.lineWidth=1.5;p.beginPath()
  p.moveTo(col*sz+rand(r*19+col)*sz,r*sz);p.lineTo(col*sz+rand(r*7+col*13)*sz,r*sz+sz);p.stroke()
 }
 // Concentric silver border inlay rings at center
 p.strokeStyle='#b8bec8';p.lineWidth=6
 p.beginPath();p.arc(w*.5,h*.5,134,0,pi*2);p.stroke()
 p.beginPath();p.arc(w*.5,h*.5,148,0,pi*2);p.stroke()
})
// Fluted Art Deco silver-grey marble column/balcony texture
const marbleTex=mkTex(512,512,(p,w,h)=>{
 p.fillStyle='#c4c8d0';p.fillRect(0,0,w,h)
 for(let x=0;x<w;x+=24){
  const g=p.createLinearGradient(x,0,x+24,0)
  g.addColorStop(0,'#7b808a');g.addColorStop(.45,'#eef1f5');g.addColorStop(1,'#676c75')
  p.fillStyle=g;p.fillRect(x,0,24,h)
 }
 p.fillStyle='#1d1f24';p.fillRect(0,0,w,26);p.fillRect(0,h-26,w,26)
})
// Soft radial contact shadow texture
const occTex=mkTex(256,256,(p,w,h)=>{
 const g=p.createRadialGradient(w*.5,h*.5,12,w*.5,h*.5,w*.48)
 g.addColorStop(0,'rgba(8,9,11,0.68)');g.addColorStop(1,'rgba(8,9,11,0)')
 p.fillStyle=g;p.fillRect(0,0,w,h)
})
// Checkered lobby floor & ceiling
const lobbyFloor=new T.Mesh(new T.CylinderGeometry(13.5,13.5,.28,64),new T.MeshStandardMaterial({map:checkTex,roughness:.14,metalness:.36}))
lobbyFloor.position.set(0,-.14,0);group.add(lobbyFloor)
const chromeMat=new T.MeshStandardMaterial({color:0xebeff5,roughness:.16,metalness:.82})
const darkMarble=new T.MeshStandardMaterial({color:0x1b1d22,roughness:.24,metalness:.32})
const flutedMat=new T.MeshStandardMaterial({map:marbleTex,roughness:.28,metalness:.42})
const lampMat=new T.MeshStandardMaterial({color:0xffffff,emissive:0xf4f7fc,emissiveIntensity:1.55,roughness:.2})
// Central octagonal concierge key-desk tower
const desk=new T.Group();group.add(desk)
const dBase=new T.Mesh(new T.CylinderGeometry(2.15,2.35,.98,8),darkMarble);dBase.position.y=.49;desk.add(dBase)
const dTop=new T.Mesh(new T.CylinderGeometry(2.26,2.26,.1,8),chromeMat);dTop.position.y=1.02;desk.add(dTop)
const dCore=new T.Mesh(new T.CylinderGeometry(.92,.92,1.65,8),flutedMat);dCore.position.y=1.82;desk.add(dCore)
const dLamp=new T.Mesh(new T.SphereGeometry(.38,16,12),lampMat);dLamp.position.y=2.82;desk.add(dLamp)
// 6 stacked concentric circular atrium balconies with chrome railings & 24 fluted columns
for(let fl=0;fl<6;fl++){
 const rad=9.4-fl*.32,y=3.1+fl*2.45
 const slabRing=new T.Mesh(new T.TorusGeometry(rad,.38,14,72),fl%2?flutedMat:darkMarble)
 slabRing.rotation.x=pi/2;slabRing.position.y=y;group.add(slabRing)
 const rail=new T.Mesh(new T.TorusGeometry(rad-.34,.075,8,72),chromeMat)
 rail.rotation.x=pi/2;rail.position.y=y+.68;group.add(rail)
 const railMid=new T.Mesh(new T.TorusGeometry(rad-.34,.04,8,72),chromeMat)
 railMid.rotation.x=pi/2;railMid.position.y=y+.38;group.add(railMid)
 for(let ci=0;ci<24;ci++){
  const a=ci*pi/12
  const col=new T.Mesh(new T.CylinderGeometry(.16,.19,2.45,10),flutedMat)
  col.position.set(cos(a)*(rad+.26),y+1.22,sin(a)*(rad+.26));group.add(col)
  if(ci%3===0){
   const sconce=new T.Mesh(new T.SphereGeometry(.14,10,8),lampMat)
   sconce.position.set(cos(a)*(rad-.46),y+.76,sin(a)*(rad-.46));group.add(sconce)
  }
 }
}
// Ground-floor towering Art Deco columns & hanging cylindrical chandeliers
for(let ci=0;ci<16;ci++){
 const a=ci*pi/8
 const gCol=new T.Mesh(new T.CylinderGeometry(.32,.36,3.2,14),flutedMat)
 gCol.position.set(cos(a)*9.2,1.6,sin(a)*9.2);group.add(gCol)
 if(ci%4===0){
  const ch=new T.Mesh(new T.CylinderGeometry(.34,.22,.68,16),lampMat)
  ch.position.set(cos(a+.22)*5.6,2.68,sin(a+.22)*5.6);group.add(ch)
 }
}
// Spinning Art Deco chrome-and-glass revolving entrance door in background (z = -8.6)
const revDoor=new T.Group();revDoor.position.set(0,1.45,-8.4);group.add(revDoor)
const revRim=new T.Mesh(new T.TorusGeometry(1.85,.12,10,36),chromeMat)
revRim.rotation.x=pi/2;revRim.position.y=1.42;revDoor.add(revRim)
const doorGlass=new T.MeshStandardMaterial({color:0xdce4ee,roughness:.12,metalness:.4,transparent:true,opacity:.48})
for(let w=0;w<4;w++){
 const wg=new T.Group();wg.rotation.y=w*pi/2
 const pane=new T.Mesh(new T.BoxGeometry(1.72,2.72,.06),doorGlass);pane.position.x=.86;wg.add(pane)
 const bar=new T.Mesh(new T.BoxGeometry(1.74,.14,.1),chromeMat);bar.position.set(.86,0,0);wg.add(bar)
 revDoor.add(wg)
}
const backGlow=new T.Mesh(new T.PlaneGeometry(5.2,3.4),lampMat);backGlow.position.set(0,1.6,-10.2);group.add(backGlow)
// Articulated Hero Bellhop (sole #D97757 color accent!) with pillbox cap, walking limbs & labeled leather suitcase
const bellhop=new T.Group();group.add(bellhop)
const heroMat=new T.MeshStandardMaterial({color:0xd97757,roughness:.44,metalness:.1})
const suitMat=new T.MeshStandardMaterial({color:0x6b3a22,roughness:.52,metalness:.14})
const bTorso=new T.Mesh(new T.CylinderGeometry(.26,.3,.72,14),heroMat);bTorso.position.y=1.08;bellhop.add(bTorso)
for(let b=0;b<3;b++){
 const btn=new T.Mesh(new T.SphereGeometry(.03,8,6),chromeMat);btn.position.set(.08,1.22-b*.14,.26);bellhop.add(btn)
}
const bHead=new T.Mesh(new T.SphereGeometry(.22,14,12),new T.MeshStandardMaterial({color:0xe5c4a8,roughness:.5}));bHead.position.y=1.64;bellhop.add(bHead)
const pillbox=new T.Mesh(new T.CylinderGeometry(.16,.18,.14,16),heroMat);pillbox.position.set(.05,1.86,0);pillbox.rotation.z=-.24;bellhop.add(pillbox)
const legL=new T.Mesh(new T.CylinderGeometry(.085,.075,.72,10),darkMarble);legL.position.set(-.12,.38,0);bellhop.add(legL)
const legR=new T.Mesh(new T.CylinderGeometry(.085,.075,.72,10),darkMarble);legR.position.set(.12,.38,0);bellhop.add(legR)
const armL=new T.Mesh(new T.CylinderGeometry(.065,.06,.56,10),heroMat);armL.position.set(-.34,1.08,0);bellhop.add(armL)
const armR=new T.Group();armR.position.set(.34,1.32,0);bellhop.add(armR)
const armRMesh=new T.Mesh(new T.CylinderGeometry(.065,.06,.56,10),heroMat);armRMesh.position.y=-.26;armR.add(armRMesh)
const suitcase=new T.Mesh(new T.BoxGeometry(.2,.46,.68),suitMat);suitcase.position.set(.08,-.64,0);armR.add(suitcase)
const tagS=new T.Mesh(new T.BoxGeometry(.21,.13,.18),chromeMat);tagS.position.set(.08,-.6,.12);armR.add(tagS)
const bShadow=new T.Mesh(new T.PlaneGeometry(1.3,1.3),new T.MeshBasicMaterial({map:occTex,transparent:true,depthWrite:false}))
bShadow.rotation.x=-pi/2;bShadow.position.y=.02;bellhop.add(bShadow)
// Articulated monochrome 1930s hotel guests walking routes across the lobby
const guests=[]
for(let i=0;i<10;i++){
 const g=new T.Group(),isDark=i%2===0
 const gMat=new T.MeshStandardMaterial({color:isDark?0x1b1d21:0xd8dce4,roughness:.46,metalness:.14})
 const gBody=new T.Mesh(new T.CylinderGeometry(.18,.28,.95,12),gMat);gBody.position.y=.98;g.add(gBody)
 const gHead=new T.Mesh(new T.SphereGeometry(.17,12,10),new T.MeshStandardMaterial({color:0xdde0e6,roughness:.5}));gHead.position.y=1.62;g.add(gHead)
 const hat=new T.Mesh(new T.CylinderGeometry(.14,.24,.12,12),darkMarble);hat.position.y=1.78;g.add(hat)
 const gl=new T.Mesh(new T.CylinderGeometry(.065,.06,.56,8),darkMarble);gl.position.set(-.09,.28,0);g.add(gl)
 const gr=new T.Mesh(new T.CylinderGeometry(.065,.06,.56,8),darkMarble);gr.position.set(.09,.28,0);g.add(gr)
 const gs=new T.Mesh(new T.PlaneGeometry(1.05,1.05),new T.MeshBasicMaterial({map:occTex,transparent:true,depthWrite:false}))
 gs.rotation.x=-pi/2;gs.position.y=.02;g.add(gs)
 group.add(g)
 guests.push({g,gl,gr,a:i*pi/5+.4,rad:3.6+(i%3)*1.65,sp:(i%2?1:-1)*(.16+(i%3)*.05)})
}
return {scene,camera,update(t){
 const s=t*params.speed
 revDoor.rotation.y=s*.85
 // Genuine matched-stride bellhop walk across the checkered floor
 const bx=-4.2+s*1.28,bz=4.1-sin(s*.42)*.28
 bellhop.position.set(bx,0,bz);bellhop.rotation.y=pi*.36
 const stepA=sin(s*6.8)*.55
 legL.rotation.x=stepA;legR.rotation.x=-stepA
 armL.rotation.x=-stepA*.7;armR.rotation.x=stepA*.28
 bellhop.position.y=Math.abs(cos(s*6.8))*.055
 heroL.position.set(bx,1.6,bz+.8)
 // Walking guests along circular lobby paths
 for(const gt of guests){
  const a=gt.a+s*gt.sp
  gt.g.position.set(cos(a)*gt.rad,0,sin(a)*gt.rad)
  gt.g.rotation.y=-a+(gt.sp>0?0:pi)
  const st=sin(s*5.8+gt.a)*.45
  gt.gl.rotation.x=st;gt.gr.rotation.x=-st
 }
 if(s<2.1){
  // Beat 1: Iconic straight-down overhead view through concentric circular Art Deco rings
  const k=smooth(s,0,2.1)
  camera.fov=42/params.zoom;camera.updateProjectionMatrix()
  const h=22.4-k*6.4,orb=.55*(1-k*.5)
  camera.position.set(cos(s*.42)*orb,h,sin(s*.42)*orb+.18)
  camera.up.set(0,0,-1);camera.lookAt(0,0,0)
 }else{
  // Beats 2 & 3 (2.1 - 6.0s): Cut to MGM eye-level lateral tracking shot -> smooth hero medium-wide with full bellhop & revolving door (4.6s iconic frame!)
  const k=smooth(s,2.1,6.0),push=smooth(s,3.9,5.8)
  camera.fov=(38-push*4)/params.zoom;camera.updateProjectionMatrix()
  camera.up.set(0,1,0)
  camera.position.set(bx-.75+k*.95,1.68-push*.14,9.8-k*1.55-push*.45)
  camera.lookAt(bx*.55,1.25,-2.4)
 }
},dispose(){texPool.forEach(tx=>tx.dispose())}}
})
// 1930s MGM Silver-Nitrate finish: subtle halation glow, deep vignette, 3% silver grain (no meta labels)
c.save()
const vg=c.createRadialGradient(960,540,360,960,540,1080)
vg.addColorStop(0,'rgba(12,13,15,0)');vg.addColorStop(.75,'rgba(12,13,15,0.22)');vg.addColorStop(1,'rgba(6,7,9,0.74)')
c.fillStyle=vg;c.fillRect(0,0,1920,1080)
// Subtle top chandelier halation sheen during eye-level lobby track
if(time>=2.1){
 const hl=c.createRadialGradient(960,120,20,960,120,420)
 hl.addColorStop(0,'rgba(246,249,255,0.22)');hl.addColorStop(1,'rgba(246,249,255,0)')
 c.fillStyle=hl;c.fillRect(0,0,1920,540)
}
const gf=Math.floor(time*24)
for(let i=0;i<320;i++){
 c.fillStyle=i%2?'rgba(240,244,250,0.12)':'rgba(10,11,14,0.15)'
 c.fillRect(rand(i*17+gf)*1920,rand(i*31+gf)*1080,2.4,2.4)
}
c.fillStyle='#08090b';c.fillRect(0,0,1920,38);c.fillRect(0,1042,1920,38)
c.restore()
```

### O6 · Cavalcade

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O6 Cavalcade (1933) — Alphonse Mucha colour lithograph (brown shadow-weighted contours, muted-teal mosaic, clock halo, New Year 1899 toast)
const brn='#4b3326',creamP='#f5ecd6',sageC='#a9b490',tealA='#87988d',tealB='#788a80',goldC='#cfa55a',goldL='#e7ca88',roseC='#dba49c',roseD='#be8178',heroC='#d97757'
function muchaStroke(d,w=3.2){
 // Shadow-side weighted brown contour (light from upper-left: offset dark shadow contour down-right)
 c.save();c.translate(1.2,1.6);path(d,brn,w*1.55);c.restore()
 path(d,brn,w*.85)
}
function drawMosaic(x0,y0,w,h,sz=20){
 for(let x=x0;x<x0+w;x+=sz){
  for(let y=y0;y<y0+h;y+=sz){
   const idx=((Math.floor(x/sz)+Math.floor(y/sz))%3)
   box(x,y,sz-2,sz-2,idx===0?tealA:(idx===1?tealB:'#93a396'),1.5)
   c.strokeStyle='rgba(75,51,38,0.22)';c.lineWidth=.8;c.strokeRect(x,y,sz-2,sz-2)
  }
 }
}
function drawMuchaRose(x,y,r,rot=0){
 local(x,y,rot,()=>{
  for(let i=0;i<5;i++){
   local(0,0,i*2*pi/5,()=>{
    path('M0 0C'+(-r*.5)+' '+(-r*.3)+' '+(-r*.42)+' '+(-r)+' 0 '+(-r*1.05)+'C'+(r*.42)+' '+(-r)+' '+(r*.5)+' '+(-r*.3)+' 0 0Z',roseC)
    path('M0 0C'+(r*.15)+' '+(-r*.4)+' '+(r*.38)+' '+(-r*.82)+' 0 '+(-r*.98),roseD,r*.14)
    path('M0 0C'+(-r*.5)+' '+(-r*.3)+' '+(-r*.42)+' '+(-r)+' 0 '+(-r*1.05)+'C'+(r*.42)+' '+(-r)+' '+(r*.5)+' '+(-r*.3)+' 0 0Z',brn,1.8)
   })
  }
  dot(0,0,r*.28,goldC);ring(0,0,r*.28,brn,1.6)
 })
}
function drawClockHalo(cx,cy,cr,prog,flash){
 // Concentric Mucha Zodiac/Clock halo with XII midnight strike
 dot(cx,cy,cr+22,'rgba(207,165,90,0.28)')
 dot(cx,cy,cr+12,goldL);ring(cx,cy,cr+12,brn,4)
 dot(cx,cy,cr,creamP);ring(cx,cy,cr,brn,3.2)
 ring(cx,cy,cr-24,goldC,3.5);ring(cx,cy,cr-30,brn,2.2)
 ring(cx,cy,cr-60,brn,1.6)
 // Delicate sunburst ribs inside clock face
 for(let i=0;i<24;i++){
  const a=i*pi/12
  line(cx+cos(a)*28,cy+sin(a)*28,cx+cos(a)*(cr-62),cy+sin(a)*(cr-62),i%2?'rgba(207,165,90,0.65)':'rgba(75,51,38,0.28)',1.4)
 }
 // Roman numerals around outer zodiac ring
 const romans=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
 for(let i=0;i<12;i++){
  const a=-pi/2+i*pi/6
  line(cx+cos(a)*(cr-28),cy+sin(a)*(cr-28),cx+cos(a)*cr,cy+sin(a)*cr,brn,1.8)
  text(romans[i],cx+cos(a)*(cr-14),cy+sin(a)*(cr-14)+4.5,11.5,brn,'Georgia',700)
 }
 // Ornate clock hands converging onto XII
 const minA=-pi/2-(1-prog)*.72,hrA=-pi/2-(1-prog)*.1
 line(cx,cy,cx+cos(minA)*(cr-42),cy+sin(minA)*(cr-42),brn,4.2)
 line(cx,cy,cx+cos(hrA)*(cr-68),cy+sin(hrA)*(cr-68),brn,5.8)
 dot(cx,cy,8,goldC);ring(cx,cy,8,brn,2.4)
 if(flash>.01){
  c.save();c.globalAlpha=flash*.85
  shade(cx,cy,cr*1.35,'#fff5d0cc')
  burst(cx,cy,18,cr*.65,cr*.42,goldL,3,time*.5)
  c.restore()
 }
}
function drawHeroToast(cx,cy,sc,lift){
 local(cx,cy-lift*18,0,()=>{
  c.scale(sc,sc)
  // Tailored evening coat in sole hero accent (#D97757) with hard-edged shadow tone
  path('M-56 96L-44 -28Q0 -44 44 -28L56 96Z',heroC)
  path('M4 -36L44 -28L56 96H12Z','rgba(75,51,38,0.22)')
  muchaStroke('M-56 96L-44 -28Q0 -44 44 -28L56 96Z',2.6)
  // Crisp cream shirt front & white bow tie
  path('M-16 -32L0 20L16 -32Z',creamP);path('M-16 -32L0 20L16 -32Z',brn,1.8)
  path('M-13 -28L13 -19L13 -28L-13 -19Z',creamP);path('M-13 -28L13 -19L13 -28L-13 -19Z',brn,1.6)
  // Expressive Mucha portrait face with almond eyes & heavy lids
  dot(0,-62,25,roseC);path('M8 -85A25 25 0 0 1 8 -39A18 25 0 0 0 8 -85Z',roseD)
  ring(0,-62,25,brn,2.8)
  path('M-14 -64Q-8 -69 -3 -64M3 -64Q8 -69 14 -64',brn,2.4)
  dot(-8,-62,2.2,brn);dot(8,-62,2.2,brn)
  path('M-8 -50Q0 -44 8 -50',brn,2.2)
  // Silk top hat
  path('M-34 -82H34L30 -88H-30Z',brn)
  path('M-24 -86L-26 -134Q0 -140 26 -134L24 -86Z','#34251c')
  box(-24,-96,48,7,goldC);muchaStroke('M-24 -86L-26 -134Q0 -140 26 -134L24 -86Z',2.4)
  // Raised arm holding champagne coupe
  const gx=56,gy=-84-lift*22
  path('M38 -18Q64 -42 '+gx+' '+(gy+24),heroC,14)
  path('M38 -18Q64 -42 '+gx+' '+(gy+24),brn,2.6)
  dot(gx,gy+16,7,roseC);ring(gx,gy+16,7,brn,1.8)
  path('M'+(gx-16)+' '+(gy-6)+'H'+(gx+16)+'Q'+gx+' '+(gy+10)+' '+(gx-16)+' '+(gy-6)+'Z',goldL)
  path('M'+(gx-16)+' '+(gy-6)+'H'+(gx+16)+'Q'+gx+' '+(gy+10)+' '+(gx-16)+' '+(gy-6)+'Z',brn,2)
  line(gx,gy+4,gx,gy+18,brn,2.2);line(gx-8,gy+18,gx+8,gy+18,brn,2.2)
 })
}
function drawJaneAndRobert(lift){
 // Left panel: Jane Marryot in rose Art Nouveau gown raising champagne glass
 local(210,362,0,()=>{
  path('M-64 114C-56 12 -38 -36 0 -42C38 -36 52 12 58 114Z',roseC)
  path('M6 -40C38 -34 52 12 58 114H14Z',roseD)
  muchaStroke('M-64 114C-56 12 -38 -36 0 -42C38 -36 52 12 58 114Z',2.6)
  // Three-tone Mucha wavy hair & almond-eyed face
  path('M-32 -66C-38 -106 34 -106 32 -66C28 -44 -28 -44 -32 -66Z','#8c5d3c')
  path('M-22 -72Q-6 -96 18 -86Q26 -70 22 -56',goldC,2.2)
  dot(0,-68,20,creamP);ring(0,-68,20,brn,2.4)
  path('M-10 -70Q-6 -74 -2 -70M2 -70Q6 -74 10 -70',brn,2);dot(-6,-68,1.8,brn);dot(6,-68,1.8,brn)
  path('M-5 -58Q0 -54 5 -58',brn,1.8)
  const gx=54,gy=-64-lift*22
  path('M28 -20Q52 -36 '+gx+' '+(gy+18),creamP,10);path('M28 -20Q52 -36 '+gx+' '+(gy+18),brn,2.2)
  path('M'+(gx-14)+' '+(gy-4)+'H'+(gx+14)+'Q'+gx+' '+(gy+9)+' '+(gx-14)+' '+(gy-4)+'Z',goldL)
  path('M'+(gx-14)+' '+(gy-4)+'H'+(gx+14)+'Q'+gx+' '+(gy+9)+' '+(gx-14)+' '+(gy-4)+'Z',brn,1.8)
  line(gx,gy+4,gx,gy+16,brn,2)
 })
 // Right panel: Robert Marryot in evening attire raising champagne glass
 local(752,362,0,()=>{
  path('M-54 114L-44 -34Q0 -46 46 -34L62 114Z','#3d352e')
  muchaStroke('M-54 114L-44 -34Q0 -46 46 -34L62 114Z',2.6)
  path('M-12 -36L0 14L12 -36Z',creamP)
  dot(0,-68,21,creamP);ring(0,-68,21,brn,2.4)
  path('M-22 -76Q0 -100 22 -76Q10 -82 -22 -76Z',brn)
  path('M-10 -70Q-6 -74 -2 -70M2 -70Q6 -74 10 -70',brn,2);dot(-6,-68,1.8,brn);dot(6,-68,1.8,brn)
  path('M-8 -58Q0 -61 8 -58',brn,2.2)
  const gx=-56,gy=-66-lift*22
  path('M-30 -20Q-54 -36 '+gx+' '+(gy+18),'#3d352e',11);path('M-30 -20Q-54 -36 '+gx+' '+(gy+18),brn,2.2)
  path('M'+(gx-14)+' '+(gy-4)+'H'+(gx+14)+'Q'+gx+' '+(gy+9)+' '+(gx-14)+' '+(gy-4)+'Z',goldL)
  path('M'+(gx-14)+' '+(gy-4)+'H'+(gx+14)+'Q'+gx+' '+(gy+9)+' '+(gx-14)+' '+(gy-4)+'Z',brn,1.8)
  line(gx,gy+4,gx,gy+16,brn,2)
 })
}
function drawMuchaFrame(){
 // Outer border, arched side panels, whiplash vines & roses filling background density
 drawMosaic(20,20,920,444,22)
 // Top frieze with CAVALCADE & galloping horses motif
 box(28,24,904,54,creamP,4);c.strokeStyle=brn;c.lineWidth=3;c.strokeRect(28,24,904,54)
 box(34,30,892,42,goldL,2)
 for(const s of [-1,1]){
  local(480+s*270,51,0,()=>{
   c.scale(s,1)
   for(let h=0;h<2;h++){
    const hx=-58+h*84
    path('M'+(hx-22)+' 8Q'+hx+' -14 '+(hx+24)+' -8L'+(hx+34)+' -16L'+(hx+38)+' -8L'+(hx+22)+' 4L'+(hx+26)+' 14L'+(hx+14)+' 6L'+(hx-14)+' 14Z',brn)
   }
  })
 }
 text('CAVALCADE',480,60,26,brn,'Georgia',800)
 // Three Art Nouveau arched bays (left, center, right)
 for(const [ax,aw,fillC] of [[42,248,creamP],[308,344,creamP],[670,248,creamP]]){
  const d='M'+ax+' 464V166Q'+(ax+aw/2)+' 74 '+(ax+aw)+' 166V464Z'
  path(d,fillC);muchaStroke(d,3.2)
  const d2='M'+(ax+10)+' 456V170Q'+(ax+aw/2)+' 88 '+(ax+aw-10)+' 170V456Z'
  path(d2,goldC,1.8)
 }
 // Whiplash Art Nouveau vines & roses wrapping outer columns
 for(const s of [-1,1]){
  local(480,270,0,()=>{
   c.scale(s,1)
   path('M424 190C452 110 416 14 452 -66C468 -106 430 -144 400 -164',sageC,6)
   muchaStroke('M424 190C452 110 416 14 452 -66C468 -106 430 -144 400 -164',2.2)
   path('M186 184C212 96 172 16 196 -74',sageC,4.5)
   drawMuchaRose(432,-124,22,s*.4)
   drawMuchaRose(444,44,24,-s*.3)
   drawMuchaRose(428,158,20,s*.6)
  })
 }
 // Bottom inscription ribbon band (1/25 frame height serif capitals)
 box(28,468,904,48,creamP,4)
 c.strokeStyle=brn;c.lineWidth=3.2;c.strokeRect(28,468,904,48)
 c.strokeStyle=goldC;c.lineWidth=1.6;c.strokeRect(34,474,892,36)
 text('LONDON  ·  XXXI DECEMBER MDCCCXCIX  ·  A NEW CENTURY',480,498,17.5,brn,'Georgia',700)
}
bg(creamP)
if(time<2.0){
 // BEAT 1 (0.0 - 2.0s): Tilt down from CAVALCADE frieze & galloping horses onto Midnight Clock Halo; hands meet XII + flash!
 const tilt=phase(0,1.7),clkP=phase(.15,1.82),fl=Math.max(0,1-Math.abs(time-1.85)*5.5)
 const camZ=1.32+tilt*.28,camY=-120+tilt*158
 c.save();c.translate(480,270-camY);c.scale(camZ,camZ);c.translate(-480,-270)
 drawMuchaFrame()
 drawClockHalo(480,248,132,clkP,fl)
 c.restore()
}else if(time<3.9){
 // BEAT 2 (2.0 - 3.9s): Cut to New Year's Eve Toast medium shot — hero jumps & raises champagne coupe with Jane & Robert
 const lift=phase(2.15,3.2),pull2=phase(2.0,3.9)
 const camZ=1.24-pull2*.14
 c.save();c.translate(480,270-26*(1-pull2));c.scale(camZ,camZ);c.translate(-480,-270)
 drawMuchaFrame()
 drawClockHalo(480,224,124,1,Math.max(0,.45-pull2*.45))
 drawJaneAndRobert(lift)
 drawHeroToast(480,368,1.02,lift)
 // Clink sparkle
 if(lift>.5){
  burst(480,224,12,18,22*lift,goldL,2.2,time*.9)
 }
 c.restore()
}else{
 // BEAT 3 (3.9 - 6.0s): Pullback to complete Alphonse Mucha Lithograph Poster (4.6s iconic frame!) with drifting rose petals
 const pull3=phase(3.9,5.4)
 const camZ=1.10-pull3*.10
 c.save();c.translate(480,270);c.scale(camZ,camZ);c.translate(-480,-270)
 drawMuchaFrame()
 drawClockHalo(480,224,124,1,.18+.1*sin(time*3))
 drawJaneAndRobert(1)
 drawHeroToast(480,368,1.02,1+.08*sin(time*4))
 // Floating rose petals drifting gently across the poster
 for(let i=0;i<18;i++){
  const px=(84+rand(i*19)*792+sin(time*1.8+i)*26)%960
  const py=((time*48+rand(i*31)*540)%460)+36
  local(px,py,time*1.6+i,()=>{
   path('M-8 0Q0 -7 8 0Q0 7 -8 0Z',i%2?roseC:goldL)
   path('M-8 0Q0 -7 8 0Q0 7 -8 0Z',brn,1)
  })
 }
 c.restore()
}
// Lithograph stone grain, paper mottle & subtle vignette
const vg=c.createRadialGradient(480,270,250,480,270,560)
vg.addColorStop(0,'rgba(75,51,38,0)');vg.addColorStop(1,'rgba(75,51,38,0.28)')
bg(vg)
noise(1200,'#4b332618')
```

### O7 · It Happened One Night

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O7 It Happened One Night (1934) — Fleischer B&W rubber-hose cartoon over mid-grey watercolour background + sole #D97757 hero
const inkC='#141414',celW='#faf8f0',celG='#cbc7bd',heroC='#d97757'
function wcBg(pan){
 // Disney Silly Symphonies mid-grey watercolour background (strictly 30%-80% mid-grey, never pure black/white!)
 bg(grad('#c9c5bb','#b2aea4',290))
 // Soft watercolour clouds with pooled edges
 for(let i=0;i<5;i++){
  const cx=((i*215-pan*.12)%1140+1140)%1140-80,cy=74+sin(i*1.9)*22
  shade(cx,cy,68,'#dedbd3b8');shade(cx+44,cy+8,50,'#d8d5cca6')
  path('M'+(cx-42)+' '+(cy+12)+'Q'+cx+' '+(cy-22)+' '+(cx+48)+' '+(cy+8),'rgba(98,95,88,0.34)',1.4)
 }
 // Watercolour rolling hills & graphite pencil contour lines
 hills(268,36,pan*.0015,'#98948a')
 hills(306,24,pan*.0032,'#817d74')
 // Roadside watercolour trees & wooden fence
 for(let i=0;i<7;i++){
  const tx=((i*172-pan*.45)%1204+1204)%1204-80
  path('M'+tx+' 314V242','rgba(84,81,74,0.75)',6)
  dot(tx,224,34,'#77746b');dot(tx-22,238,24,'#858178');dot(tx+22,236,24,'#6e6b62')
  ring(tx,224,34,'rgba(80,77,70,0.42)',1.4)
 }
 // Graphite telegraph poles receding along highway
 for(let i=0;i<8;i++){
  const px=((i*148-pan*.65)%1184+1184)%1184-60
  line(px,218,px,322,'#5e5b54',3.2);line(px-14,232,px+14,232,'#5e5b54',2.4)
 }
 path('M-20 234Q240 254 480 234T980 234','rgba(90,87,80,0.52)',1.2)
 // Country highway ribbon
 box(0,320,960,220,grad('#79766e','#5b5851',540))
 line(0,322,960,322,'#53504a',3)
 for(let i=0;i<10;i++){
  const dx=((i*116-pan*1.1)%1160+1160)%1160-60
  box(dx,416,58,6,'#bab6ac',3)
 }
}
function pieEye(x,y,r,pop=0){
 c.save();c.translate(x,y);c.scale(.82,1.18+pop*.45)
 dot(0,0,r*(1+pop*.35),celW);ring(0,0,r*(1+pop*.35),inkC,2.8)
 const pr=r*.68
 path('M0 0L'+pr+' '+(-pr*.48)+'A'+pr+' '+pr+' 0 1 0 '+pr+' '+(pr*.48)+'Z',inkC)
 c.restore()
}
function drawHeroPeter(x,y,sc,tVal,mode=0,shock=0){
 // Rubber-hose Peter Warne (#D97757 hero color, fedora, loosened tie, moustache, white gloves, squash & stretch!)
 const bounce=mode===2?shock*22:Math.abs(sin(tVal*6.4))*11
 const sqX=1+(bounce>8?-.05:.05),sqY=1+(bounce>8?.06:-.05)
 local(x,y-bounce,0,()=>{
  c.scale(sc*sqX,sc*sqY)
  // Ground contact shadow
  c.save();c.translate(0,bounce+68);c.scale(1.1,.24);dot(0,0,52,'rgba(36,34,30,0.38)');c.restore()
  // Rubber-hose noodle legs & glossy black cartoon shoes
  for(const s of [-1,1]){
   const bend=sin(tVal*6.4+s)*10
   path('M'+(s*14)+' 12Q'+(s*24+bend)+' 38 '+(s*20)+' 60',inkC,11)
   path('M'+(s*20-14)+' 58Q'+(s*20+24)+' 48 '+(s*20+32)+' 64Q'+(s*20+10)+' 70 '+(s*20-14)+' 64Z',inkC)
   path('M'+(s*20-8)+' 59Q'+(s*20+12)+' 54 '+(s*20+20)+' 60',celW,2.2)
  }
  // Torso jacket in sole hero terracotta (#D97757) with thick-thin shadow-side ink
  path('M-34 14C-40 -52 40 -52 34 14C28 24 -28 24 -34 14Z',heroC)
  path('M10 -34C32 -28 36 0 32 14C20 20 8 18 10 -34Z','rgba(20,20,20,0.16)')
  path('M-34 14C-40 -52 40 -52 34 14C28 24 -28 24 -34 14Z',inkC,4.2)
  // Shirt collar & loosened striped tie
  path('M-12 -36L0 -18L12 -36Z',celW);path('M-12 -36L0 -18L12 -36Z',inkC,2.2)
  path('M-4 -20L6 8L0 14L-8 6Z',inkC);line(-3,-10,3,-6,celW,1.8);line(-4,-2,4,2,celW,1.8)
  // Rubber-hose arms + oversized white 4-finger gloves
  if(mode<2){
   // Left hand on hip, right arm pumping oversized white-gloved hitchhiking thumb!
   path('M-28 -26Q-66 -12 -36 10',inkC,10)
   dot(-36,10,12,celW);ring(-36,10,12,inkC,3)
   const thY=-38-sin(tVal*6.4)*14
   path('M28 -26Q78 -18 112 '+thY,inkC,10)
   local(118,thY,-.16+.24*sin(tVal*6.4),()=>{
    dot(0,0,22,celW);ring(0,0,22,inkC,3.6)
    path('M-4 -14Q-6 -48 12 -46Q22 -42 14 -12Z',celW)
    path('M-4 -14Q-6 -48 12 -46Q22 -42 14 -12',inkC,3.6)
    line(-8,2,8,2,inkC,2.2);line(-6,9,8,9,inkC,2.2)
   })
  }else{
   // Shocked arms thrown wide open!
   for(const s of [-1,1]){
    path('M'+(s*28)+' -24Q'+(s*72)+' -58 '+(s*94)+' -76',inkC,10)
    dot(s*96,-78,18,celW);ring(s*96,-78,18,inkC,3.2)
    for(let f=-1;f<=1;f++)line(s*96+f*6,-88,s*96+f*10,-102,inkC,2.6)
   }
  }
  // Round cartoon head (terracotta + cream snout/chin), pie-cut eyes & jaunty moustache
  dot(0,-66,38,heroC);ring(0,-66,38,inkC,4.2)
  path('M-30 -62C-30 -34 30 -34 30 -62C18 -54 -18 -54 -30 -62Z',celW)
  path('M-30 -62C-30 -34 30 -34 30 -62',inkC,2.4)
  pieEye(-13,-74,11,shock);pieEye(13,-74,11,shock)
  // Moustache & mouth (smug grin vs shocked O!)
  path('M-16 -54Q-6 -60 0 -54Q6 -60 16 -54',inkC,3.6)
  if(mode===2){
   dot(0,-42,10+shock*4,inkC);dot(0,-40,5,celG)
  }else{
   path('M-14 -48Q0 -38 14 -48',inkC,2.8)
  }
  // Grey fedora hat (pops high into the air on car screech!)
  const hatJump=mode===2?shock*52:0
  local(-2,-102-hatJump,-.14-shock*.26,()=>{
   path('M-50 6Q0 -8 52 6Q0 16 -50 6Z',celG);path('M-50 6Q0 -8 52 6Q0 16 -50 6Z',inkC,3.4)
   path('M-32 2L-24 -28Q0 -36 26 -28L32 2Z',celG);path('M-32 2L-24 -28Q0 -36 26 -28L32 2Z',inkC,3.4)
   path('M-31 -4Q0 -10 31 -4',inkC,5)
  })
 })
}
function drawEllieOnFence(x,y,sc,hike){
 // Ellie Andrews (pure B&W Fleischer flapper sitting on wooden fence hiking skirt hem!)
 local(x,y,0,()=>{
  c.scale(sc,sc)
  // Wooden roadside fence rails behind/under Ellie
  for(const fx of [-66,66])box(fx-6,-18,12,102,'#6e6b62',2)
  box(-92,-6,184,12,'#8a867c',2);box(-92,32,184,12,'#7c786e',2)
  c.strokeStyle=inkC;c.lineWidth=2.4;c.strokeRect(-92,-6,184,12);c.strokeRect(-92,32,184,12)
  // Slender swinging cartoon legs & Mary Jane shoes
  const legSw=hike*26
  path('M-8 14Q-14 48 -24 72',inkC,7);path('M8 14Q24 38 '+(36+legSw*.5)+' '+(66-legSw*.4),inkC,7)
  dot(-26,74,9,inkC);dot(38+legSw*.5,68-legSw*.4,9,inkC)
  // Flapper dress skirt lifted on one side as hike progresses
  path('M-22 -44H22L36 '+(18-hike*22)+'Q0 '+(28-hike*12)+' -34 20Z',inkC)
  path('M-18 -40H18L24 -12H-24Z',celW);path('M-22 -44H22L36 '+(18-hike*22)+'Q0 '+(28-hike*12)+' -34 20Z',inkC,3)
  // Rubber-hose arms lifting skirt hem playfully
  path('M-20 -36Q-42 -12 -32 8',inkC,6.5);dot(-32,8,9,celW);ring(-32,8,9,inkC,2.4)
  path('M20 -36Q46 -18 32 '+(12-hike*20),inkC,6.5);dot(32,12-hike*20,9,celW);ring(32,12-hike*20,9,inkC,2.4)
  // Glossy bobbed black hair with white highlight arc & pie-cut eyes
  dot(0,-68,26,celW);ring(0,-68,26,inkC,3.4)
  path('M-30 -62C-34 -102 34 -102 30 -62Q24 -44 16 -52Q18 -82 0 -86Q-18 -82 -16 -52Q-24 -44 -30 -62Z',inkC)
  path('M-18 -88Q0 -96 16 -86',celW,2.6)
  pieEye(-9,-68,7.5,0);pieEye(9,-68,7.5,0)
  path('M-5 -54Q0 -49 6 -54',inkC,2.4)
 })
}
function drawRoadster(x,y,sc,tVal,screech=0){
 // 1934 B&W cartoon roadster with squashing brake pitch & pop-eyed driver!
 local(x,y,screech*.12,()=>{
  c.scale(sc*(1+screech*.08),sc*(1-screech*.06))
  // Tire skid & cartoon brake smoke puffs
  if(screech>.05){
   for(let p=0;p<4;p++){
    const pf=((tVal*4+p*.25)%1)
    dot(-76-pf*56,12-pf*26,14+pf*18,celW);ring(-76-pf*56,12-pf*26,14+pf*18,inkC,2.4)
   }
  }
  // Glossy black car body with white cel highlights
  path('M-88 4C-88 -38 -64 -44 -42 -44L-24 -78H34L54 -44C82 -42 94 -24 94 4Z',inkC)
  path('M-88 4C-88 -38 -64 -44 -42 -44L-24 -78H34L54 -44C82 -42 94 -24 94 4Z',celW,3)
  path('M-18 -70H28L42 -44H-30Z',celG)
  // Pop-eyed cartoon driver inside windshield!
  dot(4,-56,12,celW);ring(4,-56,12,inkC,2.2)
  if(screech>.15){
   // Eyeballs popping right out on cartoon noodle stalks!
   line(12,-58,34+screech*22,-66,inkC,2.8);line(12,-54,32+screech*20,-50,inkC,2.8)
   dot(36+screech*22,-66,9,celW);ring(36+screech*22,-66,9,inkC,2.6);dot(39+screech*22,-66,3.5,inkC)
   dot(34+screech*20,-50,9,celW);ring(34+screech*20,-50,9,inkC,2.6);dot(37+screech*20,-50,3.5,inkC)
  }else{
   dot(10,-57,3,inkC)
  }
  // Headlight & bumper
  dot(92,-18,9,celW);ring(92,-18,9,inkC,2.6)
  // Rubber-hose squashing tires
  for(const wx of [-50,54]){
   c.save();c.translate(wx,6);c.scale(1+.1*sin(tVal*14),1-.1*sin(tVal*14))
   dot(0,0,23,inkC);ring(0,0,23,celW,3.2);dot(0,0,9,celW);ring(0,0,9,inkC,2)
   c.restore()
  }
 })
}
// 24fps subtle gate weave
const gf=Math.floor(time*24),gwX=(rand(gf*13)-.5)*2,gwY=(rand(gf*23)-.5)*2
c.save();c.translate(gwX,gwY)
if(time<2.0){
 // BEAT 1 (0.0 - 2.0s): Tight close-up of Peter smugly thumbing along 1-point perspective highway; distant coupe zooms right past!
 const p1=phase(0,2.0),zoom1=1+p1*.12
 c.save();c.translate(480,270);c.scale(zoom1,zoom1);c.translate(-480,-270)
 wcBg(time*95)
 // 1-point perspective country road vanishing into hillcrest on right
 path('M540 318L760 318L980 540L340 540Z','#6a6760')
 line(650,318,690,540,'#c6c2b8',4)
 // Approaching coupe speeding past without stopping
 const passP=phase(.25,1.9)
 drawRoadster(660-passP*720,336+passP*88,.34+passP*.56,time,0)
 drawHeroPeter(264,458,1.76,time,0,0)
 c.restore()
}else if(time<3.9){
 // BEAT 2 (2.0 - 3.9s): Cut to Roadside Two-Shot — Peter keeps thumbing left while Ellie sits on fence hiking skirt hem right!
 const p2=phase(2.0,3.9),hike=phase(2.3,3.55),zoom2=1.08-p2*.08
 c.save();c.translate(480,270);c.scale(zoom2,zoom2);c.translate(-480,-270)
 wcBg(220+(time-2.0)*35)
 drawHeroPeter(248,420,1.16,time,1,0)
 drawEllieOnFence(716,382,1.22,hike)
 // Sparkle emphasis around Ellie's lifted ankle
 if(hike>.5){
  burst(754,444,8,12,18*hike,celW,2.6,time*2)
 }
 c.restore()
}else{
 // BEAT 3 (3.9 - 6.0s): Slapstick Screeching-Halt Climax (4.6s iconic frame!) — Giant Roadster screeches to stop between them, camera jolts, Peter's hat jumps!
 const brake=phase(3.9,4.35),shock=phase(4.25,4.65)
 const jolt=time>4.2&&time<4.65?sin((time-4.2)*46)*10*(1-(time-4.2)/.45):0
 c.save();c.translate(480+jolt,270-Math.abs(jolt)*.5);c.scale(1.04,1.04);c.translate(-480,-270)
 wcBg(290)
 const carX=-140+brake*625
 // Tire skid tracks on road
 if(brake>.2)for(const sy of [432,452])line(30,sy,carX-58,sy,'#262420',4.5)
 drawHeroPeter(186,426,1.08,time,2,shock)
 drawEllieOnFence(796,386,1.12,1)
 drawRoadster(carX,414,1.34,time,shock)
 // Slapstick comic surprise impact lines around Peter & driver
 if(shock>.2){
  burst(186,246,10,38,26*shock,inkC,2.8,0)
  burst(carX+52,324,8,28,22*shock,celW,2.8,.4)
 }
 c.restore()
}
// 1934 nitrate film grain, subtle vignette & rare scratch (no meta labels!)
const vg=c.createRadialGradient(480,270,260,480,270,560)
vg.addColorStop(0,'rgba(20,20,20,0)');vg.addColorStop(1,'rgba(20,20,20,0.42)')
bg(vg)
if(gf%5===0){const sx=120+rand(gf*7)*720;line(sx,0,sx,540,'rgba(250,248,240,0.25)',1.2)}
noise(1500,'#1414141e')
c.restore()
```

### O8 · Mutiny on the Bounty

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O8 Mutiny on the Bounty (1935) — 18th-century British Admiralty copperplate sea chart (single unbroken glide into ship vignette!)
const paperC='#efe3c4',paperD='#dfd0a8',inkE='#1c1610',seaW='#9ebcbc',landW='#b8c08c',heroC='#d97757'
// Single unbroken 6s camera glide from full Admiralty chart into engraved H.M.S. Bounty vignette (chart remains visible around edges!)
const glide=phase(.85,4.35),settle=phase(4.35,6.0)
const camZ=1.0+glide*.56+settle*.05
const camX=glide*-58+settle*24
const camY=glide*16
bg(grad(paperC,paperD))
c.save()
c.translate(480-camX,270-camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Subtle vertical laid-paper lines & center map fold crease
for(let x=12;x<960;x+=14)line(x,0,x,540,'rgba(120,96,64,0.06)',1)
line(480,0,480,540,'rgba(86,66,42,0.16)',4)
line(482,0,482,540,'rgba(255,248,230,0.34)',1.5)
// Graduated black-and-cream Admiralty latitude/longitude border
c.strokeStyle=inkE;c.lineWidth=3.2;c.strokeRect(20,18,920,504)
c.lineWidth=1.2;c.strokeRect(30,28,900,484)
for(let x=30;x<920;x+=36){
 const alt=Math.floor((x-30)/36)%2
 box(x,18,18,10,alt?inkE:paperC);box(x,512,18,10,alt?inkE:paperC)
}
for(let y=28;y<508;y+=34){
 const alt=Math.floor((y-28)/34)%2
 box(20,y,10,17,alt?inkE:paperC);box(930,y,10,17,alt?inkE:paperC)
}
// 32-point Compass Rose rhumb-line web radiating across chart
const rx=620,ry=224
for(let i=0;i<32;i++){
 const a=i*pi/16
 line(rx,ry,rx+cos(a)*820,ry+sin(a)*820,i%4===0?'rgba(28,22,16,0.34)':'rgba(28,22,16,0.16)',i%4===0?1.1:.65)
}
// Secondary left rhumb web
for(let i=0;i<16;i++){
 const a=i*pi/8
 line(124,412,124+cos(a)*540,412+sin(a)*540,'rgba(28,22,16,0.14)',.65)
}
// Hand-coloured thin watercolour coastal washes (#9EBCBC water edge, #B8C08C land) + burin hachured islands
const islands=[
 {d:'M718 124Q768 88 834 106Q888 128 892 186Q884 242 826 264Q762 274 720 228Q692 178 718 124Z',cx:798,cy:182,name:'OTAHEITE',r:68},
 {d:'M758 346Q802 324 844 348Q862 384 824 410Q778 416 752 384Q744 362 758 346Z',cx:800,cy:372,name:'TOFOA',r:38},
 {d:'M92 318Q132 296 172 318Q184 352 148 372Q102 374 84 344Z',cx:132,cy:340,name:'TIMOR',r:34}
]
for(const isl of islands){
 c.save();c.shadowColor=seaW;c.shadowBlur=16;path(isl.d,'rgba(158,188,188,0.44)');c.restore()
 path(isl.d,'rgba(184,192,140,0.52)');path(isl.d,inkE,1.6)
 // Coastal burin hachures
 for(let i=0;i<22;i++){
  const a=i*pi/11,rr=isl.r*.78
  line(isl.cx+cos(a)*rr,isl.cy+sin(a)*rr*.78,isl.cx+cos(a)*(rr-14),isl.cy+sin(a)*(rr-14)*.78,'rgba(28,22,16,0.52)',.9)
 }
 text(isl.name,isl.cx,isl.cy+4,isl.r>50?13:9.5,inkE,'Georgia',700)
}
// Sounding depth numbers & engraved spouting sea-monster ornament
const depths=['14','26','42','19','58','33','17','49','64','22','37','28','51','16']
for(let i=0;i<depths.length;i++){
 const dx=86+rand(i*19)*780,dy=64+rand(i*29)*410
 if(Math.hypot(dx-370,dy-288)>135&&Math.hypot(dx-rx,dy-ry)>76){
  text(depths[i],dx,dy,9,'rgba(28,22,16,0.68)','Georgia',400)
 }
}
// Ornate engraved sea serpent ornament in lower right
local(726,456,0,()=>{
 path('M-46 6Q-32 -14 -14 4Q4 20 22 0Q36 -12 46 2',inkE,2.6)
 path('M-46 6Q-58 -6 -52 -16Q-42 -18 -38 -6Z',inkE)
 path('M-48 -18Q-56 -32 -64 -26M-46 -18Q-42 -34 -34 -26',inkE,1.2)
 for(let k=-38;k<=40;k+=12)line(k,12,k+8,12,'rgba(28,22,16,0.55)',1)
})
// Ornate 32-point Admiralty Compass Rose
local(rx,ry,0,()=>{
 ring(0,0,66,inkE,1.8);ring(0,0,58,inkE,.9);ring(0,0,18,inkE,1.4)
 for(let i=0;i<16;i++){
  local(0,0,i*pi/8,()=>{
   const len=i%4===0?62:(i%2===0?46:32)
   path('M0 -'+len+'L6 -10L0 0Z',inkE)
   path('M0 -'+len+'L-6 -10L0 0Z',paperC)
   path('M0 -'+len+'L-6 -10L0 0Z',inkE,.9)
  })
 }
 path('M0 -80L-7 -64L0 -68L7 -64Z',inkE)
 text('N',0,-85,11,inkE,'Georgia',700)
})
// Ornate Baroque Admiralty Cartouche (top-left)
local(164,88,0,()=>{
 path('M-118 -36Q0 -48 118 -36Q128 0 118 36Q0 48 -118 36Q-128 0 -118 -36Z',paperC)
 path('M-118 -36Q0 -48 118 -36Q128 0 118 36Q0 48 -118 36Q-128 0 -118 -36Z',inkE,2)
 path('M-108 -28Q0 -38 108 -28Q116 0 108 28Q0 38 -108 28Q-116 0 -108 -28Z',inkE,1)
 text('H.M.S. BOUNTY',0,-5,15.5,inkE,'Georgia',700)
 text('SOUTH PACIFIC OCEAN · 1789',0,14,8.5,'#4a3a26','Georgia',600)
})
// Dotted voyage route inking itself across the chart (approach to Tofoa)
const route1=phase(0,2.4)
c.save();c.strokeStyle=inkE;c.lineWidth=1.8;c.setLineDash([4,4]);c.beginPath()
for(let i=0;i<=Math.floor(32*route1);i++){
 const k=i/32,px=748-k*310,py=218+sin(k*pi)*42+k*76
 if(i===0)c.moveTo(px,py);else c.lineTo(px,py)
}
c.stroke();c.restore()
// Unboxed Engraved Vignette: H.M.S. Bounty (cross-hatched sails, hull, rigging, fading sea strokes + #D97757 Fletcher Christian with cutlass!)
const shipBob=sin(time*2.6)*3.2,cutlassRaise=phase(2.7,3.8),glint=Math.max(0,1-Math.abs(time-3.95)*4.2)
local(382,296+shipBob,sin(time*1.9)*.024,()=>{
 // Soft sea-blue wash & fading burin wave hatching beneath hull
 shade(0,46,132,'#9ebcbc57')
 for(let r=0;r<7;r++){
  const wy=34+r*9,hw=118-r*11
  for(let x=-hw;x<hw;x+=18){
   path('M'+x+' '+wy+'Q'+(x+9)+' '+(wy-3+sin(time*3+x*.1)*2)+' '+(x+18)+' '+wy,'rgba(28,22,16,'+(0.62-r*.07)+')',1.1)
  }
 }
 // Engraved 18th-century frigate hull with gunports & shadow cross-hatching
 path('M-112 -4L-92 34Q0 42 96 32L118 -14L88 -12L74 -2H-86Z',paperD)
 path('M-112 -4L-92 34Q0 42 96 32L118 -14',inkE,2.6)
 path('M-104 10H106M-98 22H100',inkE,1.4)
 // Hull shadow cross-hatching
 for(let x=-88;x<=92;x+=7){
  line(x,10,x-6,32,'rgba(28,22,16,0.58)',.95)
  line(x-4,16,x+6,30,'rgba(28,22,16,0.36)',.8)
 }
 for(let g=-62;g<=62;g+=20)box(g,12,7,6,inkE)
 // Bowsprit & three tall masts with billowing cross-hatched square sails
 line(-102,-6,-156,-34,inkE,2.8)
 const masts=[[-58,142,42],[2,174,54],[64,132,38]]
 for(const [mx,mh,sw] of masts){
  line(mx,-mh,mx,0,inkE,2.8)
  for(const [sy,sh,wMul] of [[-mh+18,38,.78],[-mh+64,46,1.0]]){
   const w=sw*wMul
   const sd='M'+(mx-w)+' '+sy+'Q'+(mx-w*.3)+' '+(sy+10)+' '+(mx+w)+' '+sy+'Q'+(mx+w*1.12)+' '+(sy+sh*.5)+' '+(mx+w*.92)+' '+(sy+sh)+'Q'+(mx-w*.2)+' '+(sy+sh+8)+' '+(mx-w*1.04)+' '+(sy+sh)+'Q'+(mx-w*.82)+' '+(sy+sh*.5)+' '+(mx-w)+' '+sy+'Z'
   path(sd,'#f8eed6');path(sd,inkE,1.6)
   // Fine vertical & shadow-side burin sail hatching
   for(let hx=-w*.7;hx<=w*.85;hx+=8){
    line(mx+hx,sy+4,mx+hx+2,sy+sh-3,'rgba(28,22,16,'+(hx>0?.38:.16)+')',.85)
   }
  }
  // Rigging shrouds & stays
  line(mx,-mh+8,mx-36,0,'rgba(28,22,16,0.48)',.9);line(mx,-mh+8,mx+34,0,'rgba(28,22,16,0.48)',.9)
 }
 // Pennant streaming in trade wind
 path('M2 -174Q24 '+( -178+sin(time*5)*4)+' 42 -170Q24 -166 2 -166Z',heroC)
 // Hero Fletcher Christian on quarterdeck (sole #D97757 accent!) raising bicorne hat & cutlass!
 local(64,-12,0,()=>{
  path('M-12 12L-9 -20Q0 -26 9 -20L12 12Z',heroC);path('M-12 12L-9 -20Q0 -26 9 -20L12 12Z',inkE,1.8)
  dot(0,-30,7,paperC);ring(0,-30,7,inkE,1.6)
  // Transverse naval bicorne hat
  path('M-18 -34Q0 -48 18 -34Q0 -30 -18 -34Z',inkE)
  // Raised right arm brandishing curved naval cutlass
  const ca=-.35-cutlassRaise*1.05
  local(8,-16,ca,()=>{
   line(0,0,20,0,heroC,5);line(0,0,20,0,inkE,1.6)
   path('M20 0Q38 -6 52 -16',inkE,2.6)
   if(glint>.05){
    burst(46,-13,8,4,18*glint,'#fff9e6',2.2,time*3)
   }
  })
 })
})
// Beat 3: Lieutenant Bligh's open launch drifting away from stern + crimson dotted track to Timor!
const drift=phase(3.85,5.95)
if(drift>.02){
 // Dotted course line from Bounty astern toward Timor
 c.save();c.strokeStyle='#943824';c.lineWidth=2.2;c.setLineDash([5,4]);c.beginPath()
 for(let i=0;i<=Math.floor(24*drift);i++){
  const k=i/24,tx=262-k*116,ty=338+sin(k*pi)*14+k*8
  if(i===0)c.moveTo(tx,ty);else c.lineTo(tx,ty)
 }
 c.stroke();c.restore()
 // Open boat with tiny figures drifting astern
 const bx=262-drift*96,by=338+sin(time*4)*2+drift*8
 local(bx,by,sin(time*3)*.06,()=>{
  path('M-24 -2H24L16 9H-16Z',inkE)
  for(const ox of [-10,0,10])dot(ox,-6,3,inkE)
  line(-4,4,-14,12,inkE,1.3);line(6,4,16,12,inkE,1.3)
 })
 if(drift>.35)text('LAUNCH TO TIMOR · 3,618 MI',210,378,8.5,'#7a2d1e','Georgia',700)
}
c.restore()
// Antique foxing spots & fine copperplate paper vignette
for(let i=0;i<24;i++){
 shade(60+rand(i*37)*840,50+rand(i*43)*440,14+rand(i*11)*24,'#94704015')
}
const vg=c.createRadialGradient(480,270,270,480,270,560)
vg.addColorStop(0,'rgba(28,22,16,0)');vg.addColorStop(1,'rgba(28,22,16,0.34)')
bg(vg)
noise(950,'#3b2a1918')
```

### O9 · The Great Ziegfeld

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O9 The Great Ziegfeld (1936) — 3D MGM silver-nitrate monumental rotating spiral wedding-cake stage (curtain rise -> crane up -> apex star V-pose!)
scene.background=new T.Color(0x07070a)
scene.fog=new T.FogExp2(0x08080c,.024)
key.color.set(0xf3f6fc);key.intensity=2.4;key.position.set(4,12,14)
const rimLeft=new T.DirectionalLight(0xffffff,2.8);rimLeft.position.set(-14,10,-8);scene.add(rimLeft)
const rimRight=new T.DirectionalLight(0xeef3ff,2.6);rimRight.position.set(14,12,-8);scene.add(rimRight)
const apexLight=new T.PointLight(0xffeedd,3.2,16);apexLight.position.set(0,7.2,2.4);scene.add(apexLight)
const texPool=[]
function mkTex(w,h,fn){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 fn(cv.getContext('2d'),w,h)
 const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
 texPool.push(tx);return tx
}
const smooth=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
// Fluted Art Deco wedding-cake tier texture with scalloped garland swags & satin sheen
const tierTex=mkTex(1024,256,(p,w,h)=>{
 const bgG=p.createLinearGradient(0,0,0,h)
 bgG.addColorStop(0,'#e6e9ef');bgG.addColorStop(.5,'#bcc1cb');bgG.addColorStop(1,'#848a96')
 p.fillStyle=bgG;p.fillRect(0,0,w,h)
 // Vertical fluted columns & satin highlights
 for(let x=0;x<w;x+=32){
  const g=p.createLinearGradient(x,0,x+32,0)
  g.addColorStop(0,'rgba(40,44,52,0.34)');g.addColorStop(.45,'rgba(255,255,255,0.44)');g.addColorStop(1,'rgba(32,35,42,0.38)')
  p.fillStyle=g;p.fillRect(x,0,32,h)
 }
 // Scalloped Art Deco garland swags & beaded molding
 p.strokeStyle='#f7f9fc';p.lineWidth=7
 for(let x=0;x<w;x+=128){
  p.beginPath();p.arc(x+64,34,62,.12*pi,.88*pi);p.stroke()
  p.fillStyle='#ffffff';p.beginPath();p.arc(x+64,102,8,0,pi*2);p.fill()
 }
 p.fillStyle='#f4f6fa';p.fillRect(0,0,w,16);p.fillRect(0,h-14,w,14)
})
tierTex.wrapS=T.RepeatWrapping;tierTex.repeat.set(3,1)
// Pleated silver-chiffon theatre curtain texture
const pleatTex=mkTex(512,512,(p,w,h)=>{
 for(let x=0;x<w;x+=24){
  const g=p.createLinearGradient(x,0,x+24,0)
  g.addColorStop(0,'#262830');g.addColorStop(.38,'#c8cdd8');g.addColorStop(.55,'#eef1f7');g.addColorStop(1,'#1c1e24')
  p.fillStyle=g;p.fillRect(x,0,24,h)
 }
})
// Glossy dark theatre stage floor with concentric satin rings
const stageTex=mkTex(512,512,(p,w,h)=>{
 p.fillStyle='#101116';p.fillRect(0,0,w,h)
 for(let r=40;r<250;r+=36){
  p.strokeStyle='rgba(220,226,236,0.22)';p.lineWidth=3
  p.beginPath();p.arc(w*.5,h*.5,r,0,pi*2);p.stroke()
 }
})
// Dark gleaming theatre floor
const floorM=new T.Mesh(new T.CylinderGeometry(16,16,.24,64),new T.MeshStandardMaterial({map:stageTex,roughness:.18,metalness:.55}))
floorM.position.y=-3.25;scene.add(floorM)
// Background pleated theatre backdrop cylinder
const backCurtain=new T.Mesh(new T.CylinderGeometry(15.5,15.5,24,48,1,true,pi*.65,pi*1.7),new T.MeshStandardMaterial({map:pleatTex,roughness:.55,metalness:.18,side:T.BackSide,color:0x787d88}))
backCurtain.position.y=4.5;scene.add(backCurtain)
// Rising translucent silver-chiffon proscenium curtains (Beat 1 reveal — already parting cleanly at 0.8s!)
const veilMat=new T.MeshStandardMaterial({map:pleatTex,roughness:.38,metalness:.22,transparent:true,opacity:.78,side:T.DoubleSide})
const veilL=new T.Mesh(new T.PlaneGeometry(10.5,14),veilMat);veilL.position.set(-4.6,3.6,8.8);scene.add(veilL)
const veilR=new T.Mesh(new T.PlaneGeometry(10.5,14),veilMat);veilR.position.set(4.6,3.6,8.8);scene.add(veilR)
// Rotating Wedding-Cake Stage Assembly
const cake=new T.Group();group.add(cake)
const tierMat=new T.MeshStandardMaterial({map:tierTex,roughness:.26,metalness:.36})
const pearlMat=new T.MeshStandardMaterial({color:0xf5f7fb,roughness:.18,metalness:.65})
const satinMat=new T.MeshStandardMaterial({color:0xd8dde6,roughness:.28,metalness:.32})
const bulbMat=new T.MeshStandardMaterial({color:0xffffff,emissive:0xf4f8ff,emissiveIntensity:1.5,roughness:.2})
const skinMat=new T.MeshStandardMaterial({color:0xe2e4e8,roughness:.45})
for(let tier=0;tier<6;tier++){
 const rad=6.2-tier*.92,y=-2.65+tier*1.32
 const tCyl=new T.Mesh(new T.CylinderGeometry(rad,rad+.18,1.22,48),tierMat);tCyl.position.y=y;cake.add(tCyl)
 const rimT=new T.Mesh(new T.TorusGeometry(rad+.08,.11,10,64),pearlMat)
 rimT.rotation.x=pi/2;rimT.position.y=y+.62;cake.add(rimT)
 // Fluted decorative columns around lower tiers
 if(tier<4){
  const cols=16-tier*2
  for(let ci=0;ci<cols;ci++){
   const a=ci*2*pi/cols
   const col=new T.Mesh(new T.CylinderGeometry(.09,.11,1.24,10),pearlMat)
   col.position.set(cos(a)*(rad+.04),y,sin(a)*(rad+.04));cake.add(col)
  }
 }
}
// 80 spiraling satin steps + pearl footlights + articulated costumed Ziegfeld chorus performers with feathered fans!
const chorusFans=[]
for(let i=0;i<80;i++){
 const f=i/80,a=i*.24,r=6.45-f*4.95,y=-3.05+f*7.65
 const st=new T.Mesh(new T.BoxGeometry(1.5,.15,.62),satinMat)
 st.position.set(cos(a)*r,y,sin(a)*r);st.rotation.y=-a;cake.add(st)
 if(i%2===0){
  const b=new T.Mesh(new T.SphereGeometry(.085,8,6),bulbMat)
  b.position.set(cos(a)*(r+.68),y+.26,sin(a)*(r+.68));cake.add(b)
 }
 // Articulated chorus performer every 3rd step (head, satin gown, raised arms holding fanned ostrich plume!)
 if(i%3===1&&i<70){
  const fig=new T.Group()
  fig.position.set(cos(a)*(r-.08),y+.08,sin(a)*(r-.08));fig.rotation.y=-a+pi*.5
  const gown=new T.Mesh(new T.CylinderGeometry(.11,.34,.72,12),satinMat);gown.position.y=.36;fig.add(gown)
  const bodice=new T.Mesh(new T.CylinderGeometry(.12,.1,.28,10),pearlMat);bodice.position.y=.84;fig.add(bodice)
  const headM=new T.Mesh(new T.SphereGeometry(.12,10,8),skinMat);headM.position.y=1.1;fig.add(headM)
  // Raised arms & feathered fan
  const fArm=new T.Group();fArm.position.set(0,.94,0);fig.add(fArm)
  const fanP=new T.Mesh(new T.CircleGeometry(.34,12,0,pi),pearlMat)
  fanP.position.set(0,.34,.12);fanP.material.side=T.DoubleSide;fArm.add(fanP)
  for(const s of [-1,1]){
   const arm=new T.Mesh(new T.CylinderGeometry(.032,.03,.38,6),skinMat)
   arm.position.set(s*.18,.14,.04);arm.rotation.z=-s*.55;fArm.add(arm)
  }
  cake.add(fig);chorusFans.push({fArm,phase:i*.4})
 }
}
// Pinnacle Hero Star (sole #D97757 terracotta figure atop cake!) with rhinestone headband, ostrich plume fountain & raising V-arms!
const star=new T.Group();star.position.set(0,4.68,0);cake.add(star)
const heroMat=new T.MeshStandardMaterial({color:0xd97757,roughness:.34,metalness:.12})
const heroHeadMat=new T.MeshStandardMaterial({color:0xd97757,roughness:.32,metalness:.08})
const eyeMat=new T.MeshBasicMaterial({color:0x141210})
// Sculpted beveled satin hero figure
const hBody=new T.Mesh(new T.CylinderGeometry(.38,.52,1.08,16),heroMat);hBody.position.y=.56;star.add(hBody)
const hHead=new T.Mesh(new T.SphereGeometry(.32,16,14),heroHeadMat);hHead.position.y=1.38;star.add(hHead)
for(const ex of [-.11,.11]){
 const ey=new T.Mesh(new T.SphereGeometry(.048,8,6),eyeMat);ey.position.set(ex,1.42,.29);star.add(ey)
}
// Sparkling rhinestone headband
const crown=new T.Mesh(new T.TorusGeometry(.31,.04,8,24),bulbMat);crown.rotation.x=pi/2;crown.position.y=1.56;star.add(crown)
// Fountain of 14 curved luminous silver-white ostrich plumes arcing from crown!
const plumes=[]
for(let i=0;i<14;i++){
 const a=i*2*pi/14
 const curve=new T.CatmullRomCurve3([
  new T.Vector3(0,1.58,0),
  new T.Vector3(cos(a)*.42,2.28,sin(a)*.42),
  new T.Vector3(cos(a)*.98,2.56,sin(a)*.98),
  new T.Vector3(cos(a)*1.24,2.18,sin(a)*1.24)
 ])
 const pl=new T.Mesh(new T.TubeGeometry(curve,12,.048,6,false),pearlMat)
 star.add(pl);plumes.push(pl)
}
// Articulated hero arms throwing wide into a celebratory V-pose
const starArmL=new T.Group();starArmL.position.set(-.4,.96,0);star.add(starArmL)
const starArmR=new T.Group();starArmR.position.set(.4,.96,0);star.add(starArmR)
for(const [ag,s] of [[starArmL,-1],[starArmR,1]]){
 const am=new T.Mesh(new T.CylinderGeometry(.075,.065,.78,10),heroMat)
 am.position.set(s*.24,.26,0);am.rotation.z=-s*.65;ag.add(am)
}
return {scene,camera,update(t){
 const s=t*params.speed
 // Slow dignified ~9°/s wedding-cake rotation
 cake.rotation.y=s*.16
 // Chorus feathered fans swaying rhythmically
 for(const cf of chorusFans){cf.fArm.rotation.z=sin(s*3.2+cf.phase)*.26}
 // Rising & parting silver chiffon proscenium curtains in Beat 1 (framed like 32.jpg Frame 1!)
 const curt=smooth(s,0,1.85)
 veilL.position.set(-5.8-curt*4.4,3.4+curt*6.2,8.8)
 veilR.position.set(5.8+curt*4.4,3.4+curt*6.2,8.8)
 veilL.material.opacity=.76*(1-curt*.82)
 // Pinnacle hero turn, bounce & triumphant V-arm fling in Beat 3!
 const vPose=smooth(s,4.1,4.85)
 star.rotation.y=-cake.rotation.y+(1-vPose)*pi*.55
 star.position.y=4.68+Math.abs(sin(vPose*pi))*.32
 starArmL.rotation.z=-.55+vPose*.78;starArmR.rotation.z=.55-vPose*.78
 plumes.forEach((pl,i)=>{pl.rotation.x=sin(s*2.8+i)*.05})
 if(s<2.0){
  // Beat 1: Low front wide shot — chiffon curtains rise revealing towering rotating spiral wedding-cake stage
  const k=smooth(s,0,2.0)
  camera.fov=40/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(sin(s*.25)*1.2,1.1+k*1.5,19.4-k*2.2)
  camera.lookAt(0,1.9+k*.5,0)
 }else if(s<3.9){
  // Beat 2: Sweeping crane-up gliding closely past the satin chorus tiers & pearl footlights
  const k=smooth(s,2.0,3.9)
  camera.fov=36/params.zoom;camera.updateProjectionMatrix()
  const ang=-.42+k*.92
  camera.position.set(sin(ang)*10.8,1.8+k*3.2,cos(ang)*10.8)
  camera.lookAt(0,1.4+k*2.8,0)
 }else{
  // Beat 3: Cut to level hero medium shot at apex (4.6s iconic frame matching 32.jpg!)
  const k=smooth(s,3.9,6.0)
  camera.fov=(34-k*4)/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(sin(k*.4)*.55,6.15+k*.18,6.2-k*1.15)
  camera.lookAt(0,6.12,0)
 }
},dispose(){texPool.forEach(tx=>tx.dispose())}}
})
// 1936 MGM silver-nitrate theatrical spotlight shafts, soft vignette & 3% film grain (no meta labels)
c.save()
for(const s of [-1,1]){
 const gx=960+s*720+sin(time*1.4+s)*120
 const g=c.createLinearGradient(gx,0,960,920)
 g.addColorStop(0,'rgba(244,247,255,0.2)');g.addColorStop(.65,'rgba(244,247,255,0.06)');g.addColorStop(1,'rgba(244,247,255,0)')
 c.fillStyle=g;c.beginPath();c.moveTo(gx-110,0);c.lineTo(gx+110,0);c.lineTo(960+s*220,980);c.lineTo(960-s*180,980);c.fill()
}
const vg=c.createRadialGradient(960,540,360,960,540,1080)
vg.addColorStop(0,'rgba(8,8,12,0)');vg.addColorStop(.76,'rgba(8,8,12,0.24)');vg.addColorStop(1,'rgba(4,4,6,0.78)')
c.fillStyle=vg;c.fillRect(0,0,1920,1080)
const gf=Math.floor(time*24)
for(let i=0;i<320;i++){
 c.fillStyle=i%2?'rgba(242,246,255,0.12)':'rgba(8,8,12,0.16)'
 c.fillRect(rand(i*19+gf)*1920,rand(i*29+gf)*1080,2.4,2.4)
}
c.fillStyle='#060608';c.fillRect(0,0,1920,38);c.fillRect(0,1042,1920,38)
c.restore()
```

### O10 · The Life of Emile Zola

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O10 The Life of Emile Zola (1937) — 1898 French newspaper letterpress + 1890s line engraving + offset #D97757 hero plate
const newsP='#e8e0cc',newsD='#dad0b8',inkW='#17130f',inkSoft='#3a3229',heroC='#d97757'
function drawShowThrough(){
 // Faint mirrored reverse-page show-through & newsprint vertical fiber lines
 c.save();c.globalAlpha=.055
 c.translate(960,0);c.scale(-1,1)
 for(let ci=0;ci<5;ci++){
  const x=54+ci*174
  for(let r=0;r<22;r++)box(x,46+r*22,132*(.7+.3*rand(ci*23+r)),5,inkW)
 }
 c.restore()
 line(480,0,480,540,'rgba(78,62,42,0.16)',4)
}
function drawMasthead(yTop){
 box(42,yTop,876,4,inkW);box(42,yTop+7,876,1.6,inkW)
 text("L'AURORE",480,yTop+56,52,inkW,'Georgia',900)
 text('LITTÉRAIRE · ARTISTIQUE · SOCIALE',176,yTop+36,9.5,inkSoft,'Georgia',700)
 text('PARIS · JEUDI 13 JANVIER 1898',784,yTop+36,9.5,inkSoft,'Georgia',700)
 box(42,yTop+68,876,4.5,inkW);box(42,yTop+76,876,1.4,inkW)
}
function drawColumns(yStart,yEnd,skipCenter=false){
 const cols=[46,222,398,574,750]
 for(let ci=0;ci<5;ci++){
  const cx=cols[ci]
  if(ci>0)line(cx-10,yStart,cx-10,yEnd,'rgba(23,19,15,0.45)',1)
  for(let y=yStart+6;y<yEnd-8;y+=9.5){
   if(skipCenter&&ci>=1&&ci<=3&&y>yStart+8)continue
   const w=(Math.floor(y)%3===0?124:156)*(.75+.25*rand(ci*41+y))
   box(cx,y,w,3.4,rand(ci*17+y)>.18?inkW:'rgba(23,19,15,0.45)')
  }
 }
}
function drawEngravedZola(cx,cy,sc,raise){
 // Emile Zola with offset #D97757 accent plate (misregistered 1.8px!) + 1890s black line-engraving hatching over it
 local(cx,cy-raise*16,0,()=>{
  c.scale(sc,sc)
  // Slightly misregistered terracotta accent plate
  c.save();c.translate(2,1.5)
  path('M-76 112L-58 -24Q0 -42 58 -24L76 112Z',heroC)
  dot(0,-66,34,heroC)
  c.restore()
  // Crisp engraved black jacket contours & form-following hatching
  path('M-76 112L-58 -24Q0 -42 58 -24L76 112Z',inkW,3.4)
  for(let y=-22;y<106;y+=7){
   line(-64,y,64,y,'rgba(23,19,15,0.34)',1.1)
   line(12,y,66,y+12,'rgba(23,19,15,0.32)',.9)
  }
  // White collar & dark cravat
  path('M-18 -34L0 8L18 -34Z',newsP);path('M-18 -34L0 8L18 -34Z',inkW,2)
  path('M-6 -14L0 32L6 -14Z',inkW)
  // Engraved face, dark beard & pince-nez spectacles
  dot(0,-66,33,newsP);ring(0,-66,33,inkW,3)
  path('M-32 -52Q-30 -16 0 -14Q30 -16 32 -52Q16 -38 0 -42Q-16 -38 -32 -52Z',inkW)
  for(let b=-20;b<=20;b+=5)line(b,-42,b,-18,newsP,.9)
  path('M-30 -82Q0 -106 30 -82Q16 -90 -30 -82Z',inkW)
  // Pince-nez glasses + hanging cord
  ring(-12,-68,10,inkW,2.4);ring(12,-68,10,inkW,2.4);line(-2,-68,2,-68,inkW,2.4)
  dot(-12,-68,2.2,inkW);dot(12,-68,2.2,inkW)
  path('M22 -66Q34 -42 28 -14',inkW,1.4)
  // Left hand holding folded L'Aurore newspaper
  local(-56,28,-.18,()=>{
   box(-34,-26,68,52,newsP,2);c.strokeStyle=inkW;c.lineWidth=2.2;c.strokeRect(-34,-26,68,52)
   text("J'Accuse",0,-6,12,inkW,'Georgia',800)
   for(let r=0;r<4;r++)box(-26,4+r*5,52,2,inkW)
  })
  // Right arm thrusting white goose-quill pen triumphantly aloft!
  const qx=66,qy=-58-raise*34
  path('M44 -14Q74 -26 '+qx+' '+(qy+28),heroC,16)
  path('M44 -14Q74 -26 '+qx+' '+(qy+28),inkW,3)
  dot(qx,qy+20,9,newsP);ring(qx,qy+20,9,inkW,2.2)
  local(qx,qy+14,-.42,()=>{
   path('M0 10L4 -66Q18 -46 12 -14Q8 2 0 10Z',newsP)
   path('M0 10L4 -66Q18 -46 12 -14Q8 2 0 10Z',inkW,2.2)
   line(1,8,4,-64,inkW,1.6)
  })
 })
}
function drawNewsboy(cx,cy,sc,waveT){
 local(cx,cy,0,()=>{
  c.scale(sc,sc)
  path('M-34 86L-24 -18H24L34 86Z',newsD);path('M-34 86L-24 -18H24L34 86Z',inkW,2.6)
  for(let y=-14;y<82;y+=8)line(-24,y,24,y,'rgba(23,19,15,0.3)',1)
  dot(0,-42,19,newsP);ring(0,-42,19,inkW,2.4)
  // Parisian newsboy flat cap
  path('M-24 -50Q0 -68 24 -52L30 -46H-22Z',inkW)
  dot(-6,-44,2,inkW);dot(6,-44,2,inkW);dot(2,-33,5,inkW)
  // Waving fresh newspaper overhead
  local(-28,-22,-.35+sin(waveT*8)*.25,()=>{
   line(0,0,-24,-42,inkW,6)
   box(-46,-74,44,34,newsP,1);c.strokeStyle=inkW;c.lineWidth=2;c.strokeRect(-46,-74,44,34)
   text("L'AURORE", -24, -56, 7.5, inkW, 'Georgia', 800)
  })
 })
}
bg(grad(newsP,newsD))
drawShowThrough()
if(time<2.0){
 // BEAT 1 (0.0 - 2.0s): L'Aurore front page — grained wood-type letters of J'Accuse...! slam down one by one with final jolt!
 const slamAll=time>=1.62
 const jolt=slamAll&&time<1.95?sin((time-1.62)*48)*9*(1-(time-1.62)/.33):0
 const camZ=1.04+phase(0,1.95)*.14
 c.save();c.translate(480+jolt,270-Math.abs(jolt)*.5);c.scale(camZ,camZ);c.translate(-480,-270)
 drawMasthead(24)
 // Individual wood-type blocks slamming down onto newsprint
 const chars=["J","'","A","c","c","u","s","e",".",".",".","!"]
 const xs=[106,158,218,290,356,424,486,554,606,642,678,728]
 for(let i=0;i<chars.length;i++){
  const tStart=.12+i*.125
  if(time<tStart)continue
  const k=clamp((time-tStart)/.14)
  const sc=1.45-k*.45+(k>.8?sin((k-.8)*5*pi)*.08:0)
  c.save()
  c.translate(xs[i]+42,208);c.scale(sc,sc)
  // Slight ink-spread ghost + crisp wood-type character with woodgrain scratches
  c.globalAlpha=.28;text(chars[i],2.2,1.8,116,inkSoft,'Georgia',900)
  c.globalAlpha=1;text(chars[i],0,0,116,inkW,'Georgia',900)
  // Woodblock texture gouges across letter face
  for(let g=0;g<3;g++)line(-28,-74+g*26,28,-72+g*26,'rgba(232,224,204,0.28)',1.2)
  c.restore()
 }
 box(42,232,876,3.2,inkW)
 text('LETTRE AU PRÉSIDENT DE LA RÉPUBLIQUE  ·  PAR ÉMILE ZOLA',480,254,14.5,inkW,'Georgia',700)
 box(42,266,876,2,inkW)
 drawColumns(272,516,false)
 c.restore()
}else if(time<3.9){
 // BEAT 2 (2.0 - 3.9s): Cut to Engraved Front-Page Vignette — Zola (#D97757 plate) pops up raising quill pen while newsboy hawks papers right!
 const raise=phase(2.25,3.25),pull2=phase(2.0,3.9)
 const camZ=1.08-pull2*.06
 c.save();c.translate(480,270);c.scale(camZ,camZ);c.translate(-480,-270)
 drawMasthead(18)
 text("J'Accuse...!",480,184,96,inkW,'Georgia',900)
 box(42,202,876,2.8,inkW)
 text('LETTRE AU PRÉSIDENT DE LA RÉPUBLIQUE',480,222,13.5,inkW,'Georgia',700)
 box(42,232,876,1.8,inkW)
 drawColumns(238,518,true)
 // Framed central line-engraving panel
 box(220,244,520,264,newsP);c.strokeStyle=inkW;c.lineWidth=2.6;c.strokeRect(220,244,520,264)
 c.save();c.beginPath();c.rect(222,246,516,260);c.clip()
 // Background horizontal engraving sky/wall hatching
 for(let y=252;y<504;y+=6)line(224,y,736,y,'rgba(23,19,15,0.16)',1)
 drawEngravedZola(424,398,1.02,raise)
 drawNewsboy(628,426,.94,time)
 c.restore()
 c.restore()
}else{
 // BEAT 3 (3.9 - 6.0s): Cut to Marinoni Rotary Pressroom Climax (4.6s iconic frame!) — dense line-engraved pressroom, spinning cylinders & flying J'Accuse sheets!
 const p3=phase(3.9,6.0),pan3=p3*36
 c.save();c.translate(480-pan3+18,270);c.scale(1.04-p3*.04,1.04-p3*.04);c.translate(-480,-270)
 // Engraved Parisian pressroom arched wall & cross-hatching backdrop
 for(let y=28;y<512;y+=8)line(24,y,936,y,'rgba(23,19,15,0.11)',1)
 box(444,24,478,48,newsP);c.strokeStyle=inkW;c.lineWidth=2.2;c.strokeRect(444,24,478,48)
 text("L'AURORE · 300 000 EXEMPLAIRES",683,55,19,inkW,'Georgia',800)
 // Heavy engraved Marinoni rotary press iron frame & spinning ink cylinders on left
 box(46,112,344,380,newsD);c.strokeStyle=inkW;c.lineWidth=3.6;c.strokeRect(46,112,344,380)
 box(46,112,344,24,inkW)
 for(let y=144;y<486;y+=6){
  line(50,y,386,y,'rgba(23,19,15,0.28)',1)
  if(y%12===0)line(50,y,140,y+18,'rgba(23,19,15,0.18)',.9)
 }
 // Three interlocking engraved press cylinders & gears rotating continuously
 const cyls=[[158,248,78,1],[298,218,58,-1.35],[256,374,70,1.1]]
 for(const [cx,cy,cr,dir] of cyls){
  local(cx,cy,time*2.6*dir,()=>{
   dot(0,0,cr,newsP);ring(0,0,cr,inkW,4.2);ring(0,0,cr-14,inkW,2)
   for(let i=0;i<12;i++){
    const a=i*pi/6
    line(cos(a)*14,sin(a)*14,cos(a)*(cr-14),sin(a)*(cr-14),inkW,2.6)
    box(cos(a)*(cr-3)-4,sin(a)*(cr-3)-4,8,8,inkW)
   }
   dot(0,0,15,inkW)
  })
 }
 // Continuous paper web feeding out of rotary press
 path('M158 172L316 164L456 266L602 224',newsP,18)
 path('M158 172L316 164L456 266L602 224',inkW,2.8)
 // Engraved Zola & newsboy pressman hoisting wet newspapers
 drawEngravedZola(494,398,.96,1)
 drawNewsboy(682,424,.9,time*1.2)
 // Crisp flying J'Accuse...! newspaper sheets tumbling cleanly below masthead banner
 for(let i=0;i<5;i++){
  const f=((time-3.9)*.52+i/5)%1
  const sx=430+f*490,sy=276-sin(f*pi)*112+i*18-24,ang=-.32+f*.75+sin(time*4+i)*.16
  local(sx,sy,ang,()=>{
   box(-56,-36,112,72,newsP,2);c.strokeStyle=inkW;c.lineWidth=2.2;c.strokeRect(-56,-36,112,72)
   text("L'AURORE",0,-18,8.5,inkW,'Georgia',800)
   line(-46,-11,46,-11,inkW,1.2)
   text("J'Accuse!",0,6,17,i%2===0?heroC:inkW,'Georgia',900)
   for(let r=0;r<3;r++)box(-44,16+r*5.5,88,2,inkW)
  })
 }
 c.restore()
}
// Newsprint ink-spread border, paper grain & subtle aging vignette
c.strokeStyle='rgba(23,19,15,0.35)';c.lineWidth=2;c.strokeRect(14,14,932,512)
const vg=c.createRadialGradient(480,270,280,480,270,560)
vg.addColorStop(0,'rgba(23,19,15,0)');vg.addColorStop(1,'rgba(23,19,15,0.28)')
bg(vg)
noise(1700,'#17130f1e')
```
