# Cutroom drawings · series-o-03

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O21 · Hamlet

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const textures=[]
function makeTex(w,h,paint){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h
  const p=cv.getContext('2d');paint(p,w,h)
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
  textures.push(tx);return tx
}
const ashlarTex=makeTex(512,512,(p,w,h)=>{
  p.fillStyle='#3d4147';p.fillRect(0,0,w,h)
  for(let row=0;row<16;row++){
    const y=row*32,off=(row%2)*44
    for(let col=-1;col<7;col++){
      const x=col*88+off,v=52+Math.floor(rand(row*31+col*13)*34)
      p.fillStyle=`rgb(${v},${v+2},${v+5})`;p.fillRect(x+2,y+2,84,28)
      p.fillStyle='rgba(215,222,230,0.12)';p.fillRect(x+2,y+2,84,3)
      p.fillStyle='rgba(12,14,18,0.52)';p.fillRect(x+2,y+27,84,3);p.fillRect(x,y,2,32)
    }
  }
  for(let k=0;k<4200;k++){
    const a=k%2?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.14)'
    p.fillStyle=a;p.fillRect(rand(k*7)*w,rand(k*13+9)*h,2+rand(k)*4,1.5)
  }
})
ashlarTex.wrapS=ashlarTex.wrapT=T.RepeatWrapping;ashlarTex.repeat.set(2.5,2.5)
const wetFlagTex=makeTex(512,512,(p,w,h)=>{
  p.fillStyle='#1b1e22';p.fillRect(0,0,w,h)
  for(let r=0;r<12;r++)for(let c2=0;c2<8;c2++){
    const x=c2*64+(r%2)*24-16,y=r*42,v=24+Math.floor(rand(r*19+c2*7)*26)
    p.fillStyle=`rgb(${v},${v+3},${v+7})`;p.fillRect(x+2,y+2,60,38)
    if(rand(r*11+c2*29)>.45){
      const g=p.createLinearGradient(x,y,x+60,y+38)
      g.addColorStop(0,'rgba(225,232,240,0.22)');g.addColorStop(1,'rgba(30,36,44,0)')
      p.fillStyle=g;p.fillRect(x+3,y+3,56,34)
    }
  }
})
wetFlagTex.wrapS=wetFlagTex.wrapT=T.RepeatWrapping;wetFlagTex.repeat.set(2,6)
const mistTex=makeTex(256,256,(p,w,h)=>{
  const g=p.createRadialGradient(128,128,12,128,128,122)
  g.addColorStop(0,'rgba(218,224,232,0.58)');g.addColorStop(.55,'rgba(176,184,194,0.26)');g.addColorStop(1,'rgba(140,148,158,0)')
  p.fillStyle=g;p.fillRect(0,0,w,h)
})
const shaftTex=makeTex(256,512,(p,w,h)=>{
  const g=p.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'rgba(242,246,250,0.44)');g.addColorStop(.6,'rgba(212,218,226,0.16)');g.addColorStop(1,'rgba(190,196,204,0)')
  p.fillStyle=g;p.fillRect(0,0,w,h)
})
const laceTex=makeTex(512,256,(p,w,h)=>{
  p.clearRect(0,0,w,h)
  for(let i=0;i<90;i++){
    const x=rand(i*17)*w,y=60+rand(i*23)*120,rx=18+rand(i*5)*48,ry=5+rand(i*11)*14
    const g=p.createRadialGradient(x,y,2,x,y,rx)
    g.addColorStop(0,'rgba(245,248,252,0.72)');g.addColorStop(.7,'rgba(220,226,234,0.22)');g.addColorStop(1,'rgba(220,226,234,0)')
    p.fillStyle=g;p.beginPath();p.ellipse(x,y,rx,ry,0,0,pi*2);p.fill()
  }
})
scene.background=new T.Color(0x8e949c)
scene.fog=new T.FogExp2(0x9ca2aa,.042)
key.color.set(0xdde3eb);key.intensity=1.85;key.position.set(-7,16,9)
const skyLight=new T.DirectionalLight(0xeef3f8,1.15);skyLight.position.set(6,12,-14);scene.add(skyLight)
const stoneMat=new T.MeshStandardMaterial({map:ashlarTex,roughness:.76,metalness:.08})
const darkStoneMat=new T.MeshStandardMaterial({map:ashlarTex,color:0x666b72,roughness:.58,metalness:.16})
const wetMat=new T.MeshStandardMaterial({map:wetFlagTex,roughness:.18,metalness:.36})
const heroMat=new T.MeshStandardMaterial({color:0xd97757,roughness:.48,metalness:.06})
const ivoryMat=new T.MeshStandardMaterial({color:0xf0ece2,roughness:.36,metalness:.05})
const darkCloth=new T.MeshStandardMaterial({color:0x1b1d20,roughness:.75})
const steelMat=new T.MeshStandardMaterial({color:0xc9d0d8,roughness:.24,metalness:.75})
function put(parent,geo,mat,x,y,z){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
}
function bevelBlock(w,h,d,r=.06){
  const s=new T.Shape(),a=w/2-r,b=h/2-r
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r)
  s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b)
  s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
  const g=new T.ExtrudeGeometry(s,{depth:d,steps:1,bevelSegments:2,bevelSize:r,bevelThickness:r})
  g.translate(0,0,-d/2);return g
}
const castleGrp=new T.Group();group.add(castleGrp)
// Cliff headland & jagged coastal reefs
const cliffGeo=new T.CylinderGeometry(6.8,11.8,8.5,11)
put(castleGrp,cliffGeo,darkStoneMat,-2.4,-6.8,-24)
put(castleGrp,new T.DodecahedronGeometry(3.8,1),darkStoneMat,8.2,-4.6,-15)
put(castleGrp,new T.DodecahedronGeometry(2.8,1),darkStoneMat,-9.5,-5.2,-18)
// Wet flagstone battlement walkway
put(castleGrp,new T.BoxGeometry(6.8,.45,28),wetMat,0,-1.25,-12)
// Staggered bevelled battlement parapets & Romanesque piers
const merlonG=bevelBlock(.95,.95,.9,.05),pierG=bevelBlock(1.1,4.8,1.15,.06)
for(let i=0;i<13;i++){
  const z=2.5-i*2.1
  for(const sx of [-1,1]){
    put(castleGrp,bevelBlock(1.05,1.8,2.0,.05),stoneMat,sx*3.6,-.15,z)
    if(i%2===0)put(castleGrp,merlonG,stoneMat,sx*3.6,1.22,z)
  }
}
for(const zArch of [-7.5,-14.5,-21.5]){
  for(const sx of [-1,1])put(castleGrp,pierG,stoneMat,sx*3.5,2.2,zArch)
  const arch=new T.Mesh(new T.TorusGeometry(3.5,.58,10,22,pi),stoneMat)
  arch.position.set(0,4.5,zArch);castleGrp.add(arch)
  put(castleGrp,bevelBlock(8.4,1.1,1.18,.06),darkStoneMat,0,8.2,zArch)
}
// Towering Elsinore keep, grand curtain wall & crenellated turrets (dramatic skyline!)
put(castleGrp,new T.CylinderGeometry(4.2,4.8,17,18),stoneMat,-2.2,5.6,-27)
put(castleGrp,new T.CylinderGeometry(2.1,2.4,22,14),darkStoneMat,3.4,8.0,-25.5)
put(castleGrp,new T.CylinderGeometry(1.9,2.3,15,14),stoneMat,-7.4,4.8,-25)
put(castleGrp,bevelBlock(14,7.5,3.2,.08),darkStoneMat,-2.0,1.2,-25.5)
for(let b=0;b<12;b++){
  const a=b*pi/6
  put(castleGrp,merlonG,darkStoneMat,-2.2+cos(a)*4.1,14.5,-27+sin(a)*4.1)
}
for(let b=0;b<8;b++){
  const a=b*pi/4
  put(castleGrp,new T.BoxGeometry(.65,.9,.65),stoneMat,3.4+cos(a)*2.05,19.2,-25.5+sin(a)*2.05)
}
// Ocean swells & lacy foam strips
put(castleGrp,new T.PlaneGeometry(110,110),new T.MeshStandardMaterial({color:0x2b3036,roughness:.22,metalness:.4}),0,-6.2,-22).rotation.x=-pi/2
const foamStrips=[]
for(let i=0;i<18;i++){
  const fm=new T.Mesh(new T.PlaneGeometry(8+rand(i*5)*7,2.4+rand(i*9)*2.0),new T.MeshBasicMaterial({map:laceTex,transparent:true,opacity:.78,depthWrite:false}))
  fm.rotation.x=-pi/2;fm.position.set(-18+rand(i*13)*42,-5.92+rand(i)*.08,-4-i*2.1)
  castleGrp.add(fm);foamStrips.push({m:fm,bx:fm.position.x,ph:rand(i)*6.28})
}
// Volumetric light shafts & low creeping fog planes
const shafts=[]
for(let i=0;i<4;i++){
  const sh=new T.Mesh(new T.PlaneGeometry(6+i*1.2,26),new T.MeshBasicMaterial({map:shaftTex,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide}))
  sh.position.set(-8+i*5.8,10,-19-i*3.2);sh.rotation.z=-.24;castleGrp.add(sh);shafts.push(sh)
}
const fogCards=[]
for(let i=0;i<14;i++){
  const fc=new T.Mesh(new T.PlaneGeometry(13+rand(i*3)*8,6.5+rand(i*7)*4),new T.MeshBasicMaterial({map:mistTex,transparent:true,opacity:.44,depthWrite:false}))
  fc.position.set(-14+rand(i*19)*28,-2.4+rand(i*11)*2.4,-4-i*1.9)
  castleGrp.add(fc);fogCards.push({m:fc,bx:fc.position.x,sp:.4+rand(i)*.5})
}
// Armoured Ghost (Act 2 luminous silver figure in fog)
const ghost=new T.Group();ghost.position.set(-1.1,-1.0,-15.5);group.add(ghost)
const ghostMat=new T.MeshBasicMaterial({color:0xeef3f8,transparent:true,opacity:.84})
put(ghost,new T.CylinderGeometry(.32,.68,2.1,12),ghostMat,0,1.05,0)
put(ghost,new T.SphereGeometry(.32,12,10),ghostMat,0,2.32,0)
put(ghost,new T.ConeGeometry(.42,.52,6),ghostMat,0,2.68,0)
const ghostArm=new T.Group();ghostArm.position.set(.38,1.72,0);ghost.add(ghostArm)
put(ghostArm,new T.CylinderGeometry(.09,.11,1.0,8),ghostMat,.35,.15,.22).rotation.z=-1.1
// Hero Prince Hamlet (#D97757, ONLY colour in the monochrome world!)
const prince=new T.Group();group.add(prince)
put(prince,bevelBlock(1.45,1.25,.95,.14),heroMat,0,1.05,0)
put(prince,new T.BoxGeometry(1.52,.18,1.02),darkCloth,0,.64,0)
put(prince,new T.BoxGeometry(.34,.18,.14),steelMat,0,.64,.52)
for(let i=0;i<10;i++){
  const a=i*pi/5
  put(prince,new T.SphereGeometry(.12,8,8),ivoryMat,cos(a)*.52,1.68,sin(a)*.36)
}
put(prince,new T.CylinderGeometry(.05,.02,.76,6),steelMat,-.82,.42,.22).rotation.z=.32
put(prince,new T.BoxGeometry(.34,.08,.08),steelMat,-.88,.74,.22)
for(const sx of [-.28,.28])put(prince,new T.BoxGeometry(.16,.16,.08),darkCloth,sx,1.22,.50)
for(const sx of [-.42,.42])put(prince,new T.CylinderGeometry(.14,.14,.48,8),heroMat,sx,.24,0)
// Articulated left arm holding Yorick's skull toward center-left (like 33.jpg Shot 3!)
const skullArm=new T.Group();skullArm.position.set(-.74,1.18,.12);prince.add(skullArm)
put(skullArm,new T.CylinderGeometry(.13,.15,.95,8),heroMat,-.46,.08,.18).rotation.z=1.32
put(skullArm,new T.TorusGeometry(.16,.05,6,10),ivoryMat,-.88,.16,.28)
const skull=new T.Group();skull.position.set(-1.12,.38,.32);skullArm.add(skull)
put(skull,new T.SphereGeometry(.28,12,10),ivoryMat,0,.1,0)
put(skull,new T.BoxGeometry(.26,.18,.24),ivoryMat,0,-.12,.04)
for(const sx of [-.09,.09])put(skull,new T.SphereGeometry(.058,8,8),darkCloth,sx,.08,.24)
// Act 3 coastal precipice rock pedestal
const cliffRock=new T.Group();cliffRock.position.set(1.6,-2.5,-5.8);group.add(cliffRock)
put(cliffRock,new T.DodecahedronGeometry(2.1,1),darkStoneMat,0,.2,0)
put(cliffRock,new T.DodecahedronGeometry(1.4,1),stoneMat,-1.4,-.3,.5)
return {
  scene,camera,
  update(tSec){
    const s=tSec*params.speed
    for(const fm of foamStrips){fm.m.position.x=fm.bx+sin(s*1.6+fm.ph)*1.5}
    for(let i=0;i<fogCards.length;i++){
      const fc=fogCards[i]
      fc.m.position.x=fc.bx+sin(s*fc.sp+i)*2.4
      fc.m.material.opacity=.28+.15*sin(s*.9+i*1.3)
    }
    for(let i=0;i<shafts.length;i++)shafts[i].material.opacity=.24+.14*sin(s*1.1+i)
    if(s<1.95){
      // Shot 1: Wide coastal sea view of Elsinore Castle silhouetted above surf & Prince on right reef!
      const k=ease(s/1.95)
      prince.position.set(8.0,-1.55,-14.6);prince.rotation.y=-.5;prince.scale.setScalar(.86)
      skullArm.rotation.z=.45;skull.visible=false;ghost.visible=false;cliffRock.visible=false
      camera.fov=42-k*4;camera.updateProjectionMatrix()
      camera.position.set(14.5-k*4.2,1.6-k*.6,12.5-k*5.5)
      camera.lookAt(-1.2,4.4,-24)
    }else if(s<3.55){
      // Shot 2: Misty Romanesque parapet — Armoured Ghost beckoning, Prince watching from foreground
      const k=ease((s-1.95)/1.6)
      prince.position.set(1.35,-1.0,-9.2);prince.rotation.y=-2.75;prince.scale.setScalar(.84)
      skullArm.rotation.z=.4;skull.visible=false;cliffRock.visible=false
      ghost.visible=true;ghost.position.set(-1.1+k*.45,-1.0,-16.8+k*2.4)
      ghostMat.opacity=.36+.56*ease(k*1.2);ghostArm.rotation.x=-.35+.42*sin(s*4.2)
      camera.fov=34;camera.updateProjectionMatrix()
      camera.position.set(2.1-k*.8,1.55,-2.4-k*2.4)
      camera.lookAt(-.25,1.15,-16)
    }else{
      // Shot 3: Low-angle precipice monologue — Full Prince raises Yorick's skull before silhouetted Elsinore!
      const k=ease((s-3.55)/2.45)
      const lift=ease((s-3.65)/.95)
      ghost.visible=false;cliffRock.visible=true;skull.visible=true
      prince.position.set(1.55,-.65,-5.6);prince.rotation.y=-.26+.14*k;prince.scale.setScalar(.96)
      skullArm.rotation.z=.52-lift*.92+.06*sin(s*2.4)
      skull.rotation.y=.28*sin(s*1.5)
      camera.fov=36-k*4.0;camera.updateProjectionMatrix()
      camera.position.set(3.4-k*1.5,.25+k*.25,3.4-k*2.3)
      camera.lookAt(-.3,1.8,-14)
    }
  },
  dispose(){for(const tx of textures)tx.dispose()}
}
})
c.save()
const vg=c.createRadialGradient(960,540,380,960,540,1080)
vg.addColorStop(0,'rgba(12,14,18,0)');vg.addColorStop(1,'rgba(8,10,13,0.66)')
c.fillStyle=vg;c.fillRect(0,0,1920,1080)
const flk=.025*sin(time*31.4)+.015*cos(time*17.2)
if(flk>0){c.fillStyle=`rgba(235,240,246,${flk.toFixed(3)})`;c.fillRect(0,0,1920,1080)}
const gf=Math.floor(time*24)
for(let i=0;i<500;i++){
  c.fillStyle=i%2?'rgba(242,246,252,0.13)':'rgba(12,14,18,0.16)'
  c.fillRect(rand(i*19+gf)*1920,rand(i*37+gf)*1080,2.4,2.4)
}
c.fillStyle='#0c0d10';c.fillRect(0,0,1920,62);c.fillRect(0,1018,1920,62)
c.fillStyle='#e7dfd1';c.font='600 22px "Georgia",serif';c.textAlign='left';c.fillText('1948   ·   HAMLET',74,1056)
c.restore()
```

### O22 · All the King's Men

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const PAPER='#EEE3C7',BLUE='#20488C',RED='#C82C28',BLK='#1E1B1E',HERO='#D97757'
bg(PAPER)
function woodFill(x,y,w,h,col,ox=0,oy=0){
  box(x+ox,y+oy,w,h,col)
  c.save();c.beginPath();c.rect(x+ox,y+oy,w,h);c.clip()
  for(let gy=y+oy+2;gy<y+oy+h;gy+=5.5){
    line(x+ox,gy,x+ox+w,gy,PAPER+'28',1.1+rand(gy)*1.1)
  }
  for(let k=0;k<Math.min(60,Math.floor(w*h/1600));k++){
    dot(x+ox+rand(k*13+x)*w,y+oy+rand(k*29+y)*h,1+rand(k)*1.8,PAPER+'44')
  }
  c.restore()
}
function halftoneRect(x,y,w,h,col,step=9,ang=.22){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  c.translate(x+w/2,y+h/2);c.rotate(ang)
  for(let gx=-w;gx<w;gx+=step)for(let gy=-h;gy<h;gy+=step){
    const r=1.4+1.6*rand(Math.floor(gx)*17+Math.floor(gy)*31)
    dot(gx,gy,r,col)
  }
  c.restore()
}
function woodType(str,x,y,sz,col,shadowCol=BLUE){
  text(str,x+3.2,y+2.5,sz,shadowCol,'Impact,Helvetica Neue',900)
  text(str,x,y,sz,col,'Impact,Helvetica Neue',900)
}
function drawOrator(x,y,sc,fistLift,nod=0){
  local(x,y,nod,()=>{
    c.scale(sc,sc)
    // Offset shadow plate
    box(-52+3,-76+2,104,92,BLUE+'88',8)
    // Main hero spot ink (#D97757)
    woodFill(-52,-76,104,92,HERO,0,0)
    c.strokeStyle=BLK;c.lineWidth=4.5;c.beginPath();c.roundRect(-52,-76,104,92,8);c.stroke()
    // Gouged linocut highlight strokes
    line(-42,-66,-22,-66,PAPER,2.2);line(26,-16,44,-16,PAPER,2.2)
    // Eyes & shouting brow
    box(-24,-46,12,14,BLK,2);box(12,-46,12,14,BLK,2)
    // Loosened red-blue striped tie
    path('M-14 14L0 68L14 14Z',BLUE)
    for(let ty=22;ty<58;ty+=9)line(-10+(ty-22)*.14,ty,10-(ty-22)*.14,ty-3,RED,3.5)
    path('M-14 14L0 68L14 14Z',BLK,3)
    // Pushed-back fedora hat tilted jauntily
    local(0,-76,-.11,()=>{
      path('M-76 6Q0 -10 76 6Q0 18 -76 6Z',BLUE)
      path('M-46 0L-36 -38Q0 -48 36 -38L46 0Z',BLK)
      box(-41,-10,82,11,RED)
      path('M-76 6Q0 -10 76 6M-46 0L-36 -38Q0 -48 36 -38L46 0',BLK,3.5)
      line(-28,-28,16,-32,PAPER,2.2)
    })
    // Left arm with rolled speech script
    path('M-52 -24L-82 -4L-74 22L-48 8Z',HERO)
    path('M-52 -24L-82 -4L-74 22L-48 8Z',BLK,3.5)
    local(-82,12,-.5,()=>{box(-8,-26,16,52,PAPER,3);c.strokeStyle=BLK;c.lineWidth=2.6;c.strokeRect(-8,-26,16,52)})
    // Right punching arm & clenched fist
    const ay=-18-fistLift*74,ax=68+fistLift*14
    path(`M48 -24Q72 ${ay+34} ${ax} ${ay}`,BLK,18)
    path(`M48 -24Q72 ${ay+34} ${ax} ${ay}`,HERO,11)
    dot(ax+3,ay-6+2,20,RED);dot(ax,ay-6,20,HERO);ring(ax,ay-6,20,BLK,4)
    line(ax-8,ay-10,ax+8,ay-10,BLK,2.5);line(ax-6,ay-2,ax+8,ay-2,BLK,2.5)
  })
}
function drawBunting(y0,count=10){
  for(let i=0;i<count;i++){
    const bx=i*(960/count)
    path(`M${bx+2} ${y0+2}L${bx+960/count+2} ${y0+2}L${bx+480/count+2} ${y0+48}Z`,i%2?BLUE:RED)
    path(`M${bx} ${y0}L${bx+960/count} ${y0}L${bx+480/count} ${y0+46}Z`,BLK,2.5)
    if(i%2===0)dot(bx+480/count,y0+18,5,PAPER)
  }
}
const beat1=time<2.0,beat2=time>=2.0&&time<3.65
c.save()
if(beat1){
  // Beat 1: Town Square Campaign Podium Panorama
  const k=ease(time/2.0)
  c.translate(480,270);c.scale(1+k*.08,1+k*.08);c.translate(-480,-270)
  woodFill(0,0,960,290,BLUE,2,-2)
  halftoneRect(0,0,960,150,PAPER+'44',11,.3)
  // Town courthouse silhouette & rally banners
  woodFill(40,120,170,220,RED,-3,2);woodFill(750,130,170,210,RED,3,2)
  for(let r=0;r<3;r++)for(let c2=0;c2<3;c2++){
    box(64+c2*44,146+r*44,24,30,PAPER);c.strokeStyle=BLK;c.lineWidth=2.5;c.strokeRect(64+c2*44,146+r*44,24,30)
    box(774+c2*44,154+r*44,24,30,PAPER);c.strokeRect(774+c2*44,154+r*44,24,30)
  }
  // Giant halftone campaign poster behind podium
  box(236+3,54+3,488,256,RED)
  box(236,54,488,256,PAPER);c.strokeStyle=BLK;c.lineWidth=6;c.strokeRect(236,54,488,256)
  halftoneRect(248,66,464,232,BLUE+'77',8,-.25)
  woodType('STARK FOR GOVERNOR',480,120,35,RED,BLK)
  // Podium bunting & orator with half-raised fist
  drawBunting(0,12)
  drawOrator(480,274,.92,.35+.18*sin(time*5.2),.03*sin(time*3))
  woodFill(220,316,520,86,RED,-2,2);woodFill(220,342,520,28,BLUE,2,0)
  c.strokeStyle=BLK;c.lineWidth=5;c.strokeRect(220,316,520,86)
  woodType('WILLIE STARK',480,378,36,PAPER,BLK)
  // Rally crowd with bobbing placards
  for(let i=0;i<14;i++){
    const cx=54+i*66,bob=sin(time*6+i*1.4)*6
    dot(cx+2,436+bob,22,BLUE);dot(cx,434+bob,20,PAPER);ring(cx,434+bob,20,BLK,3.5)
    path(`M${cx-28} 540Q${cx} 454 ${cx+28} 540Z`,i%2?BLK:BLUE)
    if(i===1||i===11){
      local(cx,368+bob,(i===1?-.12:.12)+sin(time*5+i)*.05,()=>{
        line(0,0,0,70,BLK,5);box(-68,-44,136,52,PAPER);c.strokeStyle=BLK;c.lineWidth=3.5;c.strokeRect(-68,-44,136,52)
        woodType(i===1?'STARK!':'KING!',0,-8,26,RED,BLUE)
      })
    }
  }
}else if(beat2){
  // Beat 2: Hard Cut into Roaring Rally Crowd Panning Right
  const k=ease((time-2.0)/1.65)
  c.translate(-k*110,0)
  woodFill(-40,0,1160,210,RED,2,-2)
  halftoneRect(-40,0,1160,210,BLUE+'55',10,.18)
  // Giant crowd placards waving rhythmically
  const signs=[
    {x:165,y:146,w:250,h:112,t1:'STARK FOR',t2:'GOVERNOR',bg:PAPER,fg:BLUE,rot:-.08},
    {x:520,y:126,w:210,h:104,t1:'WILLIE',t2:'STARK',bg:RED,fg:PAPER,rot:.05},
    {x:830,y:144,w:280,h:116,t1:'EVERY MAN',t2:'A KING!',bg:PAPER,fg:RED,rot:-.04}
  ]
  for(let i=0;i<signs.length;i++){
    const sg=signs[i],wy=sin(time*7.5+i*2.1)*12
    local(sg.x,sg.y+wy,sg.rot+sin(time*5+i)*.035,()=>{
      line(0,sg.h/2,0,220,BLK,8)
      box(-sg.w/2+4,-sg.h/2+4,sg.w,sg.h,BLK)
      woodFill(-sg.w/2,-sg.h/2,sg.w,sg.h,sg.bg,0,0)
      c.strokeStyle=BLK;c.lineWidth=5;c.strokeRect(-sg.w/2,-sg.h/2,sg.w,sg.h)
      woodType(sg.t1,0,-8,34,sg.fg,BLK)
      woodType(sg.t2,0,34,38,sg.fg===RED?BLUE:RED,BLK)
    })
  }
  // Linocut shouting crowd rows with raised fists
  for(let row=0;row<2;row++){
    for(let i=0;i<11;i++){
      const cx=42+i*104+row*36,cy=328+row*84+sin(time*8+i*1.7+row)*8
      path(`M${cx-46} 560L${cx-36} ${cy+28}Q${cx} ${cy+6} ${cx+36} ${cy+28}L${cx+46} 560Z`,(i+row)%2?BLUE:BLK)
      // Gouged white coat folds
      line(cx-16,cy+44,cx-22,cy+98,PAPER,2.2);line(cx+16,cy+44,cx+22,cy+98,PAPER,2.2)
      dot(cx+3,cy+2,30,RED+'aa');dot(cx,cy,29,PAPER);ring(cx,cy,29,BLK,4.5)
      // Fedora on alternating figures
      if((i+row)%2===0){path(`M${cx-36} ${cy-18}Q${cx} ${cy-38} ${cx+36} ${cy-18}Z`,BLK);line(cx-44,cy-16,cx+44,cy-16,BLK,4)}
      // Shouting open mouth
      dot(cx+2,cy+12,9,BLK);dot(cx+2,cy+11,4,RED)
      if((i+row)%3===0){
        const fy=cy-62+sin(time*9+i)*14
        line(cx+28,cy+30,cx+38,fy,BLK,11);dot(cx+38,fy-6,14,PAPER);ring(cx+38,fy-6,14,BLK,3.5)
      }
    }
  }
}else{
  // Beat 3: Hero Close-Up Punching Fist Twice with Letterpress Beat Bump!
  const t3=time-3.65
  const punch1=ease(t3/.55),punch2=ease((t3-1.05)/.5)
  const fistLift=.25+punch1*.72-ease((t3-.65)/.35)*.32+punch2*.36
  const bump=(Math.exp(-Math.pow((t3-.55)/.12,2))+Math.exp(-Math.pow((t3-1.55)/.12,2)))*11
  const push=ease(t3/2.35)*.08
  c.translate(480+sin(t3*38)*bump*.35,270-bump);c.scale(1+push,1+push);c.translate(-480,-270)
  woodFill(0,0,960,540,PAPER,0,0)
  // Radiating Hatch Show Print red & blue sunburst strips behind orator
  local(450,250,0,()=>{
    for(let i=0;i<16;i++){
      const a=i*pi/8+t3*.06
      if(i%2===0)local(0,0,a,()=>path('M0 0L-34 -620L34 -620Z',i%4===0?BLUE+'cc':RED+'cc'))
    }
  })
  halftoneRect(0,0,960,540,BLUE+'38',10,.25)
  // Upper campaign banner ribbon
  woodFill(44,24,872,82,BLUE,3,2);c.strokeStyle=BLK;c.lineWidth=6;c.strokeRect(44,24,872,82)
  woodType('EVERY MAN A KING',480,84,58,PAPER,RED)
  // Hero Orator huge in close-up
  drawOrator(425,356,1.62,clamp(fistLift),-.04+punch1*.06+punch2*.04)
  // Impact star burst around fist on beat
  const hit=clamp(punch1*.8+punch2*.6)
  local(585,152,t3*.6,()=>{
    c.scale(.5+hit*.6,.5+hit*.6)
    c.beginPath()
    for(let i=0;i<16;i++){const r=i%2?26:58,a=i*pi/8;if(i===0)c.moveTo(cos(a)*r,sin(a)*r);else c.lineTo(cos(a)*r,sin(a)*r)}
    c.closePath();c.fillStyle=RED;c.fill();c.lineWidth=4;c.strokeStyle=BLK;c.stroke()
    woodType('VOTE!',0,10,24,PAPER,BLK)
  })
  // Bottom podium rail with bold wood-type banner
  woodFill(34,424,892,86,RED,-3,3);c.strokeStyle=BLK;c.lineWidth=6;c.strokeRect(34,424,892,86)
  woodType("ALL THE KING'S MEN  ·  1949",480,482,36,PAPER,BLK)
}
c.restore()
// Letterpress poster frame & coarse paper texture
c.strokeStyle=BLK;c.lineWidth=10;c.strokeRect(8,8,944,524)
c.strokeStyle=RED+'aa';c.lineWidth=2.5;c.strokeRect(20,20,920,500)
noise(1600,'#1e1b1e1c')
```

### O23 · All About Eve

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const PAPER='#FBFAF6',INK='#131012',HERO='#D97757'
bg(PAPER)
function elasticCurve(pts,prog,col=INK,baseW=3.4){
  const n=pts.length-1,end=n*clamp(prog)
  if(end<=.02)return
  c.save();c.strokeStyle=col;c.lineCap='round';c.lineJoin='round'
  for(let i=0;i<Math.floor(end);i++){
    const f=i/n
    c.lineWidth=baseW*(.38+1.15*Math.pow(Math.abs(sin(f*pi*2.4+.5)),1.3))
    c.beginPath();c.moveTo(pts[i][0],pts[i][1]);c.lineTo(pts[i+1][0],pts[i+1][1]);c.stroke()
  }
  const k=Math.floor(end),rem=end-k
  if(k<n&&rem>0){
    c.lineWidth=baseW*.65;c.beginPath();c.moveTo(pts[k][0],pts[k][1])
    c.lineTo(pts[k][0]+(pts[k+1][0]-pts[k][0])*rem,pts[k][1]+(pts[k+1][1]-pts[k][1])*rem);c.stroke()
  }
  c.restore()
}
function drawMargo(x,y,sc,toastLift,drawP=1){
  local(x,y,0,()=>{
    c.scale(sc,sc)
    // Flat terracotta hero dress/body (#D97757) replacing black block
    if(drawP>.25){
      c.save();c.globalAlpha=clamp((drawP-.25)*2)
      path('M-56 14Q-64 -52 -32 -78H32Q64 -52 56 14Q46 82 64 134H-64Q-46 82 -56 14Z',HERO)
      // Solid black scalloped short theatrical curls
      for(let i=0;i<9;i++){
        const a=-pi*.95+i*(pi*.9/8)
        dot(cos(a)*46,-106+sin(a)*28,17,INK)
      }
      dot(0,-122,22,INK)
      // Pearl necklace
      for(let i=0;i<9;i++){
        const a=.28+i*.32
        dot(cos(a)*34,-54+sin(a)*22,4.5,PAPER);ring(cos(a)*34,-54+sin(a)*22,4.5,INK,1.7)
      }
      c.restore()
    }
    // Elastic face & dramatic arched eyebrows
    elasticCurve([[-40,-96],[-42,-68],[-24,-50],[0,-44],[26,-50],[42,-70],[40,-96]],drawP,INK,3.2)
    elasticCurve([[-56,14],[-58,-52],[-32,-78],[32,-78],[58,-52],[56,14]],drawP,INK,3.6)
    if(drawP>.5){
      path('M-26 -84Q-14 -96 -4 -84M6 -84Q18 -96 30 -84',INK,2.8)
      dot(-15,-76,3.8,INK);dot(17,-76,3.8,INK)
      path('M-14 -60Q2 -52 18 -64',INK,2.6)
      // Left hand draped gracefully on stair banister
      elasticCurve([[-52,-32],[-88,-16],[-108,8],[-96,20]],clamp((drawP-.4)*2),INK,3.2)
      // Right arm raising martini glass on beat!
      const gy=-46-toastLift*54,gx=88+toastLift*12
      elasticCurve([[52,-30],[74,-18],[gx,gy+34]],clamp((drawP-.4)*2),INK,3.4)
      local(gx,gy,-.12+toastLift*.14+.04*sin(time*3),()=>{
        path('M-24 -20H24L0 12Z',PAPER);path('M-24 -20H24L0 12Z',INK,2.6)
        path('M-14 -8H14L0 9Z',HERO+'66')
        line(0,12,0,42,INK,2.6);line(-15,42,15,42,INK,2.8)
        line(-6,-22,12,-2,INK,1.6);dot(4,-10,4.5,INK)
        if(toastLift>.55){
          for(let r=0;r<5;r++){
            const a=-pi*.85+r*.42
            line(cos(a)*30,-16+sin(a)*24,cos(a)*44,-16+sin(a)*34,INK,1.8)
          }
        }
      })
    }
  })
}
function drawPartyScene(panX,drawP){
  c.save();c.translate(panX,0)
  // Architectural interior in fine Hirschfeld ink lines with 60% white paper breathing
  // Tall paned apartment windows & drapes (kept below upper quote breathing strip)
  for(const wx of [340,680,1040]){
    elasticCurve([[wx,144],[wx,286],[wx+116,286],[wx+116,144],[wx,144]],drawP,INK,1.6)
    if(drawP>.3){
      line(wx+58,144,wx+58,286,INK,1.1);line(wx,214,wx+116,214,INK,1.1)
      path(`M${wx-10} 142Q${wx+16} 214 ${wx-4} 288M${wx+126} 142Q${wx+100} 214 ${wx+120} 288`,INK,2.2)
    }
  }
  // Curved grand staircase on left
  elasticCurve([[16,236],[146,244],[264,344],[332,462]],drawP,INK,4.2)
  elasticCurve([[16,326],[138,334],[252,442],[304,518]],drawP,INK,2.6)
  if(drawP>.25){
    for(let i=0;i<9;i++){
      const bx=42+i*32,by=242+Math.max(0,(i-3)*34)
      line(bx,by,bx,by+86,INK,1.8)
    }
    for(let s=0;s<6;s++)line(120+s*26,356+s*28,236+s*22,356+s*28,INK,2.0)
  }
  // Baby grand piano (solid black Hirschfeld mass!) & pianist
  if(drawP>.32){
    c.save();c.globalAlpha=clamp((drawP-.32)*2.2)
    path('M610 306C614 258 728 248 764 294L768 358H612Z',INK)
    path('M620 264L746 218L762 288Z',INK)
    line(626,358,626,456,INK,5.5);line(752,358,752,456,INK,5.5);line(690,358,690,456,INK,4.5)
    // Piano keys strip
    box(616,328,74,14,PAPER);c.strokeStyle=INK;c.lineWidth=1.8;c.strokeRect(616,328,74,14)
    for(let k=624;k<686;k+=9)box(k,328,4,8,INK)
    // Pianist swaying with exuberant hands
    const sway=sin(time*5.6)*6
    path(`M556 462L566 360Q592 344 612 362L604 462Z`,INK)
    dot(582+sway*.4,326,18,PAPER);ring(582+sway*.4,326,18,INK,2.8)
    path(`M566 318Q582 294 606 314Q588 308 566 318Z`,INK)
    path(`M596 364Q622 ${340+sway} 642 336`,INK,3.2)
    c.restore()
  }
  // Exaggerated tuxedoed theatre critic Addison DeWitt (long nose, cigarette holder)
  if(drawP>.4){
    c.save();c.globalAlpha=clamp((drawP-.4)*2.2)
    local(468,368,.03*sin(time*2),()=>{
      path('M-28 118L-22 -24Q0 -38 22 -24L28 118Z',INK)
      path('M-9 -24L0 18L9 -24Z',PAPER)
      dot(0,-54,20,PAPER);ring(0,-54,20,INK,2.8)
      path('M18 -54L38 -48L18 -42',INK,2.4)
      path('M-18 -64Q0 -82 20 -64Z',INK)
      line(18,-10,56,-28,INK,2.8);line(56,-28,96,-48,INK,1.8)
      // Rising sinuous smoke curl
      path(`M96 -48Q${106+sin(time*3)*8} -74 92 -98Q${80-sin(time*3)*6} -122 98 -144`,INK,1.4)
    })
    // Tall socialite guest with swan neck & feathery hat
    local(876,368,-.02*sin(time*2.3),()=>{
      path('M-24 118Q-10 24 -16 -38H16Q10 24 28 118Z',INK)
      line(0,-38,0,-82,INK,4.5)
      dot(0,-98,17,PAPER);ring(0,-98,17,INK,2.6)
      path('M-34 -110Q0 -132 38 -106Q6 -116 -34 -110Z',INK)
      path('M-22 -14Q-56 -32 -66 -64',INK,2.6)
    })
    // Quiet Eve in the far-right doorway shadows staring back across the room
    local(1148,376,0,()=>{
      // Doorframe & sparse parallel Hirschfeld shadow hatching
      line(-64,-236,-64,124,INK,2.6);line(-64,-236,78,-236,INK,2.6)
      for(let y=-220;y<118;y+=12)line(-60,y,64,y-10,INK+'33',1.1)
      path('M-30 124L-22 -16Q0 -30 22 -16L30 124Z',INK)
      path('M-14 -14L0 4L14 -14Z',PAPER)
      dot(0,-48,20,PAPER);ring(0,-48,20,INK,2.8)
      path('M-24 -52Q-26 -82 0 -80Q26 -82 24 -52Q12 -64 -24 -52Z',INK)
      // Intense sideways gaze toward Margo
      dot(-10,-50,3.2,INK);dot(4,-50,3.2,INK)
      path('M-16 -58L-4 -56M2 -56L12 -58',INK,2.2)
    })
    c.restore()
  }
  // Hero Margo on the staircase landing
  drawMargo(176,226,.76,.22+.12*sin(time*2.6),drawP)
  c.restore()
}
if(time<1.95){
  // Beat 1: Entire Broadway cocktail party writes itself onto paper, slight pull-back
  const drawP=ease(time/1.45),zoom=1.08-ease(time/1.95)*.08
  c.save();c.translate(480,270);c.scale(zoom,zoom);c.translate(-480,-270)
  drawPartyScene(0,drawP)
  // Handwritten witty line writing across open upper-right paper
  const qP=ease((time-.65)/1.1)
  if(qP>.02){
    c.save();c.beginPath();c.rect(420,40,510*qP,110);c.clip()
    text('"FASTEN YOUR SEATBELTS,',674,82,21,INK,'Georgia,serif',700)
    text('IT\'S GOING TO BE A BUMPY NIGHT"',674,114,20,INK,'Georgia,serif',700)
    c.restore()
  }
  c.restore()
}else if(time<3.65){
  // Beat 2: Smooth rightward camera pan past guests & piano to Eve in the doorway
  const k=ease((time-1.95)/1.7)
  drawPartyScene(-k*310,1)
  c.save();c.globalAlpha=1-k*.35
  text('"FASTEN YOUR SEATBELTS,',674-k*140,82,21,INK,'Georgia,serif',700)
  text('IT\'S GOING TO BE A BUMPY NIGHT"',674-k*140,114,20,INK,'Georgia,serif',700)
  c.restore()
}else{
  // Beat 3: Iconic Close-Up of Margo on the Staircase Raising Her Martini!
  const t3=time-3.65,zoom=1+ease(t3/2.35)*.11
  const toast=ease(t3/.95)
  c.save();c.translate(480,270);c.scale(zoom,zoom);c.translate(-480,-270)
  // Elegant sweeping staircase rail & balusters behind Margo in thin Hirschfeld line
  elasticCurve([[36,204],[284,218],[642,368],[920,468]],1,INK,4.5)
  for(let i=0;i<11;i++){
    const bx=64+i*82,by=208+Math.max(0,(i-2)*32)
    line(bx,by,bx,540,INK,2.0)
  }
  // Sparse parallel shadow hatching under the railing
  for(let y=340;y<520;y+=14)line(40,y,240,y-36,INK+'28',1.2)
  // Large expressive close-up of Margo raising her martini on beat
  drawMargo(422,334,1.56,toast,1)
  // Hand-lettered theatrical flourish in clean white space
  c.save();c.globalAlpha=.45+.55*ease(t3/.65)
  text('ALL ABOUT EVE',738,112,30,INK,'Georgia,serif',700)
  path('M618 128Q738 118 858 130',HERO,3.4)
  text('"Fasten your seatbelts..."',738,162,19,INK,'Georgia,serif',600)
  c.restore()
  c.restore()
}
// Delicate Broadway ink border & paper tooth
c.strokeStyle=INK+'33';c.lineWidth=1.5;c.strokeRect(18,18,924,504)
noise(650,'#13101210')
```

### O24 · An American in Paris

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const PAPER='#FAF5E8',COBALT='#2258CE',LEMON='#FCE02E',ROSE='#EC3A7C',INK='#1E1E3A',HERO='#D97757'
bg(PAPER)
function washBlob(x,y,rx,ry,col,alpha=.36,ang=0){
  local(x,y,ang,()=>{
    c.save();c.globalAlpha=alpha
    const g=c.createRadialGradient(0,0,rx*.15,0,0,rx)
    g.addColorStop(0,col);g.addColorStop(.78,col);g.addColorStop(1,col+'00')
    c.scale(1,ry/rx);c.fillStyle=g;c.beginPath();c.arc(0,0,rx,0,pi*2);c.fill()
    // Subtle pooled watercolour wet rim
    c.strokeStyle=col;c.globalAlpha=alpha*.45;c.lineWidth=2.5;c.beginPath();c.arc(0,0,rx*.86,0,pi*2);c.stroke()
    c.restore()
  })
}
function flickLine(x1,y1,x2,y2,w=1.6,over=5){
  const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1
  line(x1-dx/d*over,y1-dy/d*over,x2+dx/d*over,y2+dy/d*over,INK,w)
}
function dufyLoops(x,y,w,count,col=INK){
  c.save();c.strokeStyle=col;c.lineWidth=1.6;c.beginPath()
  for(let i=0;i<=count;i++){
    const lx=x+(i/count)*w,ly=y+sin(i*2.1)*9
    if(i===0)c.moveTo(lx,ly);else c.quadraticCurveTo(lx-w/(count*2),ly-14,lx,ly)
  }
  c.stroke();c.restore()
}
function drawJerry(x,y,sc,leap,brushSwing=0){
  local(x,y-leap*38,sin(brushSwing)*.08,()=>{
    c.scale(sc,sc)
    // Dedicated terracotta gouache wash slightly offset right (off cobalt blue!)
    washBlob(12,-14,48,40,HERO,.76,0)
    // Tilted Gene Kelly cobalt beret
    washBlob(4,-68,36,16,COBALT,.88,-.18)
    path('M-34 -64Q-6 -84 32 -66Q2 -56 -34 -64Z',INK,2.0)
    // Rose kerchief fluttering
    path('M-10 -24L22 -14L12 -4L-14 -16Z',ROSE)
    path('M-10 -24L22 -14L12 -4L-14 -16Z',INK,1.6)
    // Expressive ink outline body & springing legs
    path('M-28 -52H26V6H-28Z',INK,2.1)
    dot(-10,-32,3.2,INK);dot(10,-32,3.2,INK)
    path('M-8 -18Q0 -11 9 -19',INK,1.8)
    const kick=sin(time*6.4)*18
    flickLine(-12,6,-26-kick,44,2.4,3);flickLine(12,6,28+kick,42,2.4,3)
    // Paintbrush arm flinging luminous Dufy paint ribbon
    const ax=46+cos(brushSwing)*14,ay=-36+sin(brushSwing)*18
    flickLine(24,-22,ax,ay,2.2,2)
    flickLine(ax,ay,ax+26,ay-18,3.2,2)
    dot(ax+29,ay-20,6,ROSE)
  })
}
function drawLise(x,y,sc,twirl){
  local(x,y,0,()=>{
    c.scale(sc,sc)
    // Offset lemon yellow dress wash
    washBlob(16,-16,44,34,LEMON,.62,.1)
    path('M-34 -8Q0 -36 38 -8Q12 12 -34 -8Z',LEMON+'bb')
    path('M-34 -8Q0 -36 38 -8Q12 12 -34 -8Z',INK,1.8)
    dot(2,-54,10,PAPER);ring(2,-54,10,INK,1.9)
    path('M-6 -62Q6 -74 16 -58',INK,2.8)
    flickLine(2,-44,2,-8,2.2,2)
    flickLine(2,-8,-16+sin(twirl)*12,38,2.0,3);flickLine(2,-8,24-sin(twirl)*12,32,2.0,3)
    path(`M2 -34Q-24 ${-54+sin(twirl)*8} -42 -42M2 -34Q26 ${-62-sin(twirl)*8} 44 -52`,INK,2.0)
  })
}
if(time<1.95){
  // Beat 1: Place de la Concorde Dufy Watercolour Ballet Panorama
  const k=ease(time/1.95)
  c.save();c.translate(480,270);c.scale(1+k*.08,1+k*.08);c.translate(-480,-270)
  // Step 1: Paint loose oversized transparent washes FIRST (slid right by ~28px)
  washBlob(220,108,240,95,COBALT,.32,-.06)
  washBlob(590,98,270,105,COBALT,.28,.05)
  washBlob(830,132,190,90,COBALT,.26,0)
  washBlob(186,286,165,86,ROSE,.30,0)
  washBlob(796,294,175,88,ROSE,.28,0)
  washBlob(496,356,280,108,LEMON,.42,0)
  washBlob(268,438,220,86,LEMON,.34,0)
  washBlob(718,448,210,84,ROSE,.24,0)
  // Step 2: Dense quick blue-black Dufy ink lines over top (intentionally misaligned!)
  dufyLoops(78,74,170,6);dufyLoops(630,66,210,7)
  // Distant Eiffel Tower lacework
  local(706,296,0,()=>{
    path('M-42 0Q-14 -72 -6 -164L0 -184L6 -164Q14 -72 42 0',INK,1.6)
    flickLine(-26,-48,26,-48,1.5,4);flickLine(-15,-98,15,-98,1.4,3)
    path('M-22 0Q0 -28 22 0',INK,1.6)
  })
  // Haussmann colonnade facades with corner overshoots
  for(const [bx,bw] of [[32,216],[732,204]]){
    flickLine(bx,198,bx+bw,198,1.8,6);flickLine(bx,306,bx+bw,306,1.8,6)
    flickLine(bx,198,bx,306,1.8,5);flickLine(bx+bw,198,bx+bw,306,1.8,5)
    flickLine(bx+12,172,bx+bw-12,172,1.5,5);flickLine(bx,198,bx+12,172,1.5,3);flickLine(bx+bw,198,bx+bw-12,172,1.5,3)
    for(let wx=bx+24;wx<bx+bw-18;wx+=34){
      c.strokeStyle=INK;c.lineWidth=1.3;c.strokeRect(wx,214,18,26);c.strokeRect(wx,256,18,34)
    }
  }
  // Obelisk of Luxor in centre
  local(478,318,0,()=>{
    path('M-15 0L-9 -178L0 -204L9 -178L15 0Z',INK,2.0)
    flickLine(-24,0,24,0,2.2,4);c.strokeStyle=INK;c.lineWidth=1.7;c.strokeRect(-20,0,40,26)
    for(let hy=-158;hy<-20;hy+=18)flickLine(-4,hy,4,hy,1.2,1)
  })
  // Twin fountains spraying cobalt arcs
  for(const fx of [292,658]){
    path(`M${fx-44} 352Q${fx} 366 ${fx+44} 352M${fx-22} 352L${fx} 316L${fx+22} 352`,INK,1.8)
    for(let j=-2;j<=2;j++){
      path(`M${fx} 316Q${fx+j*24} ${264+sin(time*5+j)*6} ${fx+j*36} 342`,COBALT,1.8)
    }
  }
  // Plaza arcs & dancing Jerry + Lise
  path('M24 388Q480 356 936 388',INK,1.5);path('M56 462Q480 436 914 466',INK,1.3)
  drawLise(584-k*44,394,1.08,time*4.5)
  drawJerry(364+k*74,404,1.02,Math.abs(sin(time*3.8)),time*4)
  c.restore()
}else if(time<3.65){
  // Beat 2: Mid-Air Leap Close-Up with Paintbrush Sweeping Paint Ribbons!
  const t2=time-1.95,k=ease(t2/1.7)
  c.save();c.translate(480,270);c.scale(1+k*.1,1+k*.1);c.translate(-480,-270)
  washBlob(240,140,290,150,COBALT,.30,-.08)
  washBlob(710,164,260,155,LEMON,.40,.08)
  washBlob(690,382,250,140,ROSE,.34,-.05)
  washBlob(230,418,220,120,LEMON,.32,0)
  dufyLoops(54,84,220,7);dufyLoops(630,94,240,8)
  // Distant ink plaza balustrade & lamps
  flickLine(0,412,960,412,1.8,6);flickLine(0,446,960,446,1.5,6)
  for(let x=40;x<960;x+=54)flickLine(x,412,x,446,1.4,3)
  // Sweeping paint ribbons flung by Jerry's brush across the entire frame!
  const ribP=ease(t2/.85)
  for(let r=0;r<3;r++){
    const col=[ROSE,LEMON,COBALT][r],ry=178+r*22
    c.save();c.beginPath();c.rect(0,0,960*clamp(.25+ribP*.75),540);c.clip()
    path(`M76 ${ry+78}Q310 ${ry-78+sin(time*4+r)*18} 540 ${ry+12}T912 ${ry-34}`,col,15-r*2)
    path(`M76 ${ry+78}Q310 ${ry-78+sin(time*4+r)*18} 540 ${ry+12}T912 ${ry-34}`,INK,1.4)
    c.restore()
  }
  // Jerry leaping high in close-up
  drawJerry(362+k*56,310,1.65,.55+.35*sin(t2*3.4),t2*4.5)
  // Lise's graceful arabesque arm & yellow tutu sweeping in from right
  drawLise(738-k*58,342,1.55,time*3.8)
  c.restore()
}else{
  // Beat 3: La Rue Pavoisée — Festive Parisian Street Draped in Tricolore Flags!
  const t3=time-3.65,k=ease(t3/2.35)
  c.save();c.translate(480,270);c.scale(1+k*.11,1+k*.11);c.translate(-480,-270)
  // Left & right perspective Parisian street facades in pastel Dufy washes (offset!)
  washBlob(154,238,195,210,ROSE,.36,-.08)
  washBlob(338,248,140,170,LEMON,.42,0)
  washBlob(798,236,205,215,COBALT,.30,.06)
  washBlob(640,256,140,165,ROSE,.32,0)
  washBlob(486,104,220,96,COBALT,.28,0)
  washBlob(492,438,290,118,LEMON,.44,0)
  // Perspective street ink lines & Parisian windows/awnings
  flickLine(0,48,384,218,2.0,6);flickLine(960,48,576,218,2.0,6)
  flickLine(0,446,384,334,2.0,6);flickLine(960,446,576,334,2.0,6)
  for(const [x,y,h] of [[96,94,316],[214,146,238],[318,192,164],[642,192,164],[746,146,238],[864,94,316]]){
    flickLine(x,y,x,y+h,1.8,6)
    for(let wy=y+28;wy<y+h-38;wy+=46){
      c.strokeStyle=INK;c.lineWidth=1.4;c.strokeRect(x-16,wy,22,28)
      flickLine(x-20,wy+28,x+10,wy+28,1.6,2)
    }
  }
  // Fluttering French tricolore flags hanging from every balcony!
  for(let f=0;f<8;f++){
    const side=f<4?-1:1,idx=f%4
    const fx=side<0?74+idx*84:886-idx*84,fy=108+idx*34
    const waveF=sin(time*5.2+f*1.3)*8
    local(fx,fy,side*.32,()=>{
      flickLine(0,0,side*-48,-24,1.8,3)
      const fw=42-idx*5,fh=26-idx*3
      box(side<0?8:-8-fw,-18+waveF*.2,fw/3,fh,COBALT+'dd')
      box(side<0?8+fw/3:-8-fw*2/3,-18+waveF*.35,fw/3,fh,PAPER)
      box(side<0?8+fw*2/3:-8-fw/3,-18+waveF*.5,fw/3,fh,ROSE+'dd')
      c.strokeStyle=INK;c.lineWidth=1.4;c.strokeRect(side<0?8:-8-fw,-18+waveF*.3,fw,fh)
    })
  }
  // Strolling ink Parisians along sidewalk
  for(const px of [184,296,678,792]){
    local(px,392,0,()=>{dot(0,-34,7,PAPER);ring(0,-34,7,INK,1.6);path('M-10 0L-6 -26H6L10 0Z',INK,1.6)})
  }
  // Joyous Hero Jerry & Lise dancing down the sunlit boulevard!
  const danceX=412+t3*42
  drawLise(danceX+134,376,1.34,time*4.8)
  drawJerry(danceX-26,386,1.38,Math.abs(sin(time*4.2)),time*4.4)
  // Musical ribbons dancing overhead
  path(`M220 124Q380 ${64+sin(time*3)*16} 534 116T786 92`,ROSE+'aa',4)
  path(`M256 146Q420 ${96+cos(time*3)*14} 574 134T812 118`,LEMON+'cc',3.5)
  c.restore()
}
noise(850,'#1e1e3a12')
```

### O25 · The Greatest Show on Earth

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const PAPER='#EBD9B4',YEL='#F4C416',VERM='#D62C24',COB='#1E4EA0',BLK='#181210',HERO='#D97757'
bg(PAPER)
function lithoShape(drawFn,fillCol,ox=2,oy=-1.5,lw=3.2){
  c.save();c.translate(ox,oy);drawFn();c.fillStyle=fillCol;c.fill();c.restore()
  c.save();drawFn();c.strokeStyle=BLK;c.lineWidth=lw;c.lineJoin='round';c.stroke();c.restore()
}
function screenDots(x,y,w,h,col,step=10){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  for(let gx=x;gx<x+w;gx+=step)for(let gy=y;gy<y+h;gy+=step){
    dot(gx+(gy%20?step/2:0),gy,1.6,col)
  }
  c.restore()
}
function drawSpectatorRow(y,count,x0,w,sc=1){
  for(let i=0;i<count;i++){
    const sx=x0+(i+.5)*(w/count),cCol=i%3===0?COB:i%3===1?VERM:YEL
    path(`M${sx-11*sc} ${y+14*sc}Q${sx} ${y-2*sc} ${sx+11*sc} ${y+14*sc}Z`,cCol)
    path(`M${sx-11*sc} ${y+14*sc}Q${sx} ${y-2*sc} ${sx+11*sc} ${y+14*sc}Z`,BLK,1.5)
    dot(sx,y-4*sc,5.5*sc,PAPER);ring(sx,y-4*sc,5.5*sc,BLK,1.5)
    if(i%2===0)line(sx-7*sc,y-8*sc,sx+7*sc,y-8*sc,BLK,2.2)
  }
}
function drawSebastian(x,y,sc,capeWave,armOpen=0){
  local(x,y,0,()=>{
    c.scale(sc,sc)
    // Golden-edged scalloped sequin cape billowing
    path(`M-32 10Q${-72+capeWave} 34 ${-54+capeWave} 78Q-22 68 0 82Q22 68 ${54+capeWave} 78Q${72+capeWave} 34 32 10Z`,YEL)
    path(`M-32 10Q${-72+capeWave} 34 ${-54+capeWave} 78Q-22 68 0 82Q22 68 ${54+capeWave} 78Q${72+capeWave} 34 32 10Z`,BLK,3.2)
    // Inverted Sebastian hanging by knees from trapeze bar!
    // Solid orange hero body (yellow under vermilion -> flat #D97757)
    box(-26+2,16-1,52,64,YEL,6)
    box(-26,16,52,64,HERO,6)
    c.strokeStyle=BLK;c.lineWidth=3.6;c.beginPath();c.roundRect(-26,16,52,64,6);c.stroke()
    // Crescent litho shading on right edge
    box(10,18,14,60,VERM+'88',3)
    // Legs hooked over trapeze bar at y=0
    path('M-16 18L-18 -8L-6 -14M16 18L18 -8L6 -14',BLK,9)
    path('M-16 18L-18 -8L-6 -14M16 18L18 -8L6 -14',HERO,4.5)
    // Determined eyes & triumphant grin (inverted at bottom of torso)
    dot(-10,58,3.6,BLK);dot(10,58,3.6,BLK)
    path('M-10 46Q0 38 10 46',BLK,2.4)
    // Left arm reaching down to catch flyer, right arm flinging out to audience!
    path('M-24 64L-54 106',BLK,10);path('M-24 64L-54 106',HERO,5)
    const rx=48+armOpen*36,ry=88-armOpen*44
    path(`M24 64L${rx} ${ry}`,BLK,10);path(`M24 64L${rx} ${ry}`,HERO,5)
    dot(rx,ry,8,PAPER);ring(rx,ry,8,BLK,2.6)
  })
}
if(time<1.9){
  // Beat 1: Grand Three-Ring Big-Top Panorama Tilting Upward Toward the High Trapeze!
  const k=ease(time/1.9),tiltY=k*132
  c.save();c.translate(0,tiltY)
  // Big-top radial striped canvas dome
  local(480,-120,0,()=>{
    for(let i=0;i<24;i++){
      const a=i*pi/12
      local(0,0,a,()=>path('M0 0L-66 820L66 820Z',i%2?VERM:YEL))
    }
  })
  screenDots(0,-140,960,260,COB+'44',11)
  // Tent poles & radiating guy ropes
  for(const px of [240,720]){
    box(px-7,-120,14,580,BLK);box(px-4,-120,6,580,YEL)
    for(let r=-3;r<=3;r++)line(px,-90,px+r*135,340,BLK,1.8)
  }
  // Curved arena bowl bleachers with real individual spectators!
  path('M0 244Q480 184 960 244V410H0Z',COB)
  path('M0 244Q480 184 960 244',BLK,4)
  drawSpectatorRow(258,28,16,928,.75)
  drawSpectatorRow(286,26,16,928,.82)
  drawSpectatorRow(318,24,16,928,.9)
  // Tan sawdust hippodrome floor & three blue-rimmed rings
  box(0,342,960,220,PAPER);line(0,342,960,342,BLK,4)
  screenDots(0,342,960,220,VERM+'24',12)
  for(const [rx,rr] of [[186,104],[774,104],[480,136]]){
    c.save();c.translate(rx,424);c.scale(1,.32)
    dot(2,2,rr,VERM);dot(0,0,rr,COB);ring(0,0,rr,YEL,8);ring(0,0,rr+6,BLK,4)
    c.restore()
  }
  // Tiny parading elephants in lower hippodrome
  for(let e=0;e<4;e++){
    const ex=160+e*195+time*26
    local(ex,472,0,()=>{
      box(-28,-22,52,30,COB,10);c.strokeStyle=BLK;c.lineWidth=2.5;c.strokeRect(-28,-22,52,30)
      box(-14,-22,26,20,VERM);dot(26,-10,12,COB);ring(26,-10,12,BLK,2.4)
      path('M36 -6Q44 8 34 16',BLK,5)
    })
  }
  // High trapeze hanging near top of tent (revealed as camera tilts up!)
  const sw=sin(time*3.2)*.26
  local(480,-116,sw,()=>{
    line(-28,0,-28,136,BLK,2.6);line(28,0,28,136,BLK,2.6);line(-36,136,36,136,YEL,6);line(-36,136,36,136,BLK,2.2)
    drawSebastian(0,136,.68,sin(time*6)*8,0)
  })
  c.restore()
}else if(time<3.55){
  // Beat 2: Lateral Dolly Following the Plumed Elephant Parade!
  const t2=time-1.9,pan=t2*145
  // Striped big-top backdrop & packed arena tiers scrolling slower (parallax)
  box(0,0,960,180,YEL)
  for(let i=-2;i<16;i++){
    const sx=i*84-(pan*.35)%168
    box(sx,0,42,180,VERM)
    path(`M${sx} 176Q${sx+21} 198 ${sx+42} 176`,BLK,3)
  }
  box(0,182,960,118,COB);line(0,182,960,182,BLK,4)
  drawSpectatorRow(206,22,-(pan*.45)%44,1040,.92)
  drawSpectatorRow(244,20,-(pan*.45)%48,1040,1.0)
  box(0,290,960,250,PAPER);line(0,290,960,290,BLK,4)
  screenDots(0,290,960,250,YEL+'44',11)
  // Three grand parading elephants trunk-to-tail with sparkling riders!
  for(let e=0;e<3;e++){
    const ex=820-e*310+pan*.45-160,step=sin(time*5.8+e*1.6)*6
    local(ex,364+Math.abs(step)*.5,0,()=>{
      // Legs
      for(const lx of [-58,-22,24,54]){
        box(lx-12,18,24,68+(lx>0?step:-step),COB,6)
        c.strokeStyle=BLK;c.lineWidth=3.5;c.beginPath();c.roundRect(lx-12,18,24,68+(lx>0?step:-step),6);c.stroke()
      }
      // Massive grey-cobalt elephant body with crescent shadow
      lithoShape(()=>{c.beginPath();c.ellipse(0,-12,84,56,0,0,pi*2)},COB,3,-2,4)
      // Vermilion & gold scalloped parade blanket
      lithoShape(()=>{c.beginPath();c.moveTo(-54,-58);c.lineTo(48,-58);c.lineTo(54,14);c.quadraticCurveTo(24,28,0,12);c.quadraticCurveTo(-24,28,-54,14);c.closePath()},VERM,2,-1,3.5)
      box(-38,-48,72,14,YEL);c.strokeStyle=BLK;c.lineWidth=2.5;c.strokeRect(-38,-48,72,14)
      // Head, feathered crown, tusk & raised trunk linking to next tail
      lithoShape(()=>{c.beginPath();c.arc(82,-24,38,0,pi*2)},COB,2,-2,4)
      path('M112 -18Q142 6 126 36Q118 44 106 34',BLK,16)
      path('M112 -18Q142 6 126 36Q118 44 106 34',COB,10)
      path('M104 -2Q126 4 134 -12',PAPER,7);path('M104 -2Q126 4 134 -12',BLK,2.2)
      // Red plume crest
      path('M76 -60Q88 -98 106 -76Q94 -72 88 -58Z',VERM);path('M76 -60Q88 -98 106 -76',BLK,2.5)
      // Balancing acrobat on elephant's back!
      local(-4,-94,sin(time*4+e)*.08,()=>{
        path('M-22 -2L0 -36L22 -2Z',YEL);path('M-22 -2L0 -36L22 -2Z',BLK,2.8)
        dot(0,-48,11,PAPER);ring(0,-48,11,BLK,2.6)
        line(0,-34,-28,-54,BLK,4);line(0,-34,28,-54,BLK,4)
        line(-6,-2,-10,36,BLK,4.5);line(6,-2,10,36,BLK,4.5)
      })
    })
  }
  // Foreground arena rail & front-row audience hats rushing past!
  box(0,468,960,14,VERM);line(0,468,960,468,BLK,3.5);line(0,482,960,482,BLK,3.5)
  for(let i=0;i<9;i++){
    const hx=((i*132-pan*1.4)%1188+1188)%1188-90
    dot(hx,526,34,BLK);path(`M${hx-42} 508Q${hx} 488 ${hx+42} 508Z`,i%2?YEL:COB);line(hx-46,508,hx+46,508,BLK,3.5)
  }
}else{
  // Beat 3: Cut on Action — High-Wire Trapeze Catch Swinging Right!
  const t3=time-3.55,k=ease(t3/2.45)
  const swing=-.52+ease(t3/1.25)*.94+.08*sin(t3*3.2)
  const armOpen=ease((t3-.55)/.85)
  c.save()
  c.translate(480,270);c.rotate(-.04+k*.07);c.scale(1+k*.1,1+k*.1);c.translate(-480,-270)
  // Dramatic radial Strobridge litho sunburst converging on the trapeze catch
  local(520,248,0,()=>{
    for(let i=0;i<24;i++){
      const a=i*pi/12+t3*.08
      local(0,0,a,()=>path('M0 0L-38 -660L38 -660Z',i%2?YEL:VERM))
    }
  })
  // Deep cobalt big-top arena bowl far below with tiny cheering spectators
  path('M-40 374Q480 314 1000 374V580H-40Z',COB)
  path('M-40 374Q480 314 1000 374',BLK,5)
  drawSpectatorRow(396,30,-20,1000,.72)
  drawSpectatorRow(426,28,-20,1000,.78)
  // Diagonal crossing spotlight cones (flat pale litho wedges)
  beam(140,460,54,-560,PAPER+'44',.48);beam(820,460,54,-560,PAPER+'44',-.48)
  // Swinging Trapeze Rig with Inverted Sebastian Catching the Flying Acrobat (centered cleanly in golden frame!)
  local(496,-12,swing*.82,()=>{
    line(-34,0,-34,154,PAPER,4.5);line(34,0,34,154,PAPER,4.5)
    line(-34,0,-34,154,BLK,1.8);line(34,0,34,154,BLK,1.8)
    box(-44,148,88,12,YEL,4);c.strokeStyle=BLK;c.lineWidth=3.5;c.strokeRect(-44,148,88,12)
    drawSebastian(0,154,1.16,sin(t3*7)*14,armOpen)
    // Flying acrobat caught by Sebastian's left hand!
    const fSwing=.18-ease(t3/1.1)*.26+.08*sin(t3*4)
    local(-62,276,fSwing,()=>{
      // Raised arms gripping Sebastian's hand
      path('M-10 4L0 -2M10 4L0 -2',BLK,7)
      // Vermilion-cream sequined leotard (solid chromolitho)
      lithoShape(()=>{c.beginPath();c.moveTo(-18,22);c.lineTo(18,22);c.lineTo(28,62);c.lineTo(-28,62);c.closePath()},VERM,2,-1,3.2)
      box(-14,22,28,32,PAPER);c.strokeStyle=BLK;c.lineWidth=2.6;c.strokeRect(-14,22,28,32)
      dot(0,10,12,PAPER);ring(0,10,12,BLK,2.8)
      // Graceful arched trailing legs
      path('M-10 62Q-28 96 -14 126M10 62Q26 94 42 114',BLK,7.5)
      path('M-10 62Q-28 96 -14 126M10 62Q26 94 42 114',PAPER,3.5)
    })
  })
  // Classic Strobridge poster banner cleanly clear of lower edge
  box(156,432,648,54,PAPER,8);c.strokeStyle=BLK;c.lineWidth=4.5;c.beginPath();c.roundRect(156,432,648,54,8);c.stroke()
  text('THE GREATEST SHOW ON EARTH',482,469,30,COB,'Georgia,serif',900)
  text('THE GREATEST SHOW ON EARTH',480,467,30,VERM,'Georgia,serif',900)
  c.restore()
}
c.strokeStyle=BLK;c.lineWidth=9;c.strokeRect(5,5,950,530)
noise(1600,'#1812101c')
```

### O26 · From Here to Eternity

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
function softCloud(x,y,rx,ry,bright=248,a=.72){
  for(let i=-2;i<=2;i++){
    const g=c.createRadialGradient(x+i*rx*.34,y+Math.abs(i)*ry*.12,4,x+i*rx*.34,y+Math.abs(i)*ry*.12,rx*.46)
    g.addColorStop(0,`rgba(${bright},${bright},${bright},${a})`)
    g.addColorStop(.65,`rgba(${bright-14},${bright-14},${bright-12},${a*.48})`)
    g.addColorStop(1,`rgba(${bright-24},${bright-24},${bright-22},0)`)
    c.fillStyle=g;c.beginPath();c.ellipse(x+i*rx*.34,y+Math.abs(i)*ry*.12,rx*.48,ry*.48,0,0,pi*2);c.fill()
  }
}
function lavaTexture(x0,y0,w,h,seed=1){
  for(let k=0;k<180;k++){
    const lx=x0+rand(k*17+seed)*w,ly=y0+rand(k*29+seed)*h
    dot(lx,ly,1+rand(k*7)*2.8,k%3?'rgba(14,15,17,0.48)':'rgba(220,224,228,0.22)')
  }
}
function lacyFoam(yBase,amp,crestX,alpha=.9){
  // Blown-out photographic lace surf without any hard outlines
  const g=c.createLinearGradient(0,yBase-26,0,yBase+48)
  g.addColorStop(0,`rgba(255,255,255,${alpha})`)
  g.addColorStop(.45,`rgba(232,235,238,${alpha*.76})`)
  g.addColorStop(1,'rgba(195,200,206,0)')
  c.fillStyle=g;c.beginPath();c.moveTo(-20,yBase+54)
  for(let x=-20;x<=980;x+=12){
    const bump=Math.exp(-Math.pow((x-crestX)/160,2))*16
    c.lineTo(x,yBase-bump+sin(x*.022+time*2.6)*amp+cos(x*.061-time*1.9)*4)
  }
  c.lineTo(980,yBase+54);c.closePath();c.fill()
  // Fine blown-out white spray droplets & lace holes
  for(let i=0;i<56;i++){
    const fx=rand(i*19)*960,fy=yBase-6+sin(fx*.022+time*2.6)*amp+rand(i*7)*26
    const r=2+rand(i*13)*6.5
    const rg=c.createRadialGradient(fx,fy,0,fx,fy,r)
    rg.addColorStop(0,'rgba(255,255,255,0.88)');rg.addColorStop(1,'rgba(255,255,255,0)')
    dot(fx,fy,r,rg)
  }
}
function drawBugler(x,y,sc,blowP){
  local(x,y,0,()=>{
    c.scale(sc,sc)
    // Short crisp midday cast shadow on dark lava ledge
    const sh=c.createRadialGradient(14,10,2,14,10,38)
    sh.addColorStop(0,'rgba(12,13,15,0.72)');sh.addColorStop(1,'rgba(12,13,15,0)')
    dot(14,10,38,sh)
    // Photographically shaded #D97757 hero figure (NO flat cartoon fill or outline!)
    const bodyG=c.createLinearGradient(-26,-74,26,6)
    bodyG.addColorStop(0,'#f2a07e');bodyG.addColorStop(.42,'#d97757');bodyG.addColorStop(.82,'#9c492d');bodyG.addColorStop(1,'#6d311d')
    box(-26,-62,52,66,bodyG,10)
    // Legs seated over basalt ledge
    box(-20,-2,14,22,'#8d4228',4);box(6,-2,14,22,'#7b3922',4)
    // Olive garrison side-cap shaded photographically
    const capG=c.createLinearGradient(-22,-84,22,-58)
    capG.addColorStop(0,'#b6b08a');capG.addColorStop(.55,'#7e7b5a');capG.addColorStop(1,'#4c4a35')
    path('M-26 -62Q-8 -86 24 -70L20 -58H-24Z',capG)
    // Soft photographic face features
    dot(-10,-38,2.6,'#3a1d13');dot(8,-38,2.6,'#3a1d13')
    // Raised arm & gleaming brass bugle lifting to lips on beat!
    const ang=.58-blowP*.66
    local(-18,-36,ang,()=>{
      const armG=c.createLinearGradient(0,-8,0,10)
      armG.addColorStop(0,'#e89474');armG.addColorStop(1,'#8c4128')
      box(-22,-6,26,12,armG,5)
      // Brass bugle tube & bell catching midday sun halation
      const brG=c.createLinearGradient(-56,-12,-14,12)
      brG.addColorStop(0,'#fff3c4');brG.addColorStop(.45,'#d99c43');brG.addColorStop(1,'#7d521a')
      path('M-18 -2L-54 -4L-74 -15V13L-54 3L-18 3Z',brG)
      c.save();c.strokeStyle='#c98e3a';c.lineWidth=2.6;c.beginPath();c.ellipse(-36,5,12,5,0,0,pi*2);c.stroke();c.restore()
      if(blowP>.45){
        const hg=c.createRadialGradient(-74,-1,2,-74,-1,36)
        hg.addColorStop(0,'rgba(255,250,235,0.68)');hg.addColorStop(1,'rgba(255,250,235,0)')
        dot(-74,-1,36,hg)
      }
    })
  })
}
if(time<1.7){
  // Beat 1: High-key sunlit sky above Halona Cove with planes, tilting smoothly down to ocean!
  const k=ease(time/1.7),tiltY=-k*210
  c.save();c.translate(0,tiltY)
  const skyG=c.createLinearGradient(0,0,0,540)
  skyG.addColorStop(0,'#9ea4ac');skyG.addColorStop(.45,'#c7ccd2');skyG.addColorStop(1,'#e6e9ec')
  box(0,-40,960,580,skyG)
  // Bright midday sun halation
  const sunG=c.createRadialGradient(710,92,10,710,92,220)
  sunG.addColorStop(0,'rgba(255,255,255,0.96)');sunG.addColorStop(.35,'rgba(245,247,250,0.52)');sunG.addColorStop(1,'rgba(230,234,238,0)')
  dot(710,92,220,sunG)
  softCloud(190,126,180,58,252,.82);softCloud(520,164,220,66,250,.78);softCloud(810,138,160,52,248,.74)
  // Distant V-formation of 1941 monoplanes gliding across bright sky
  for(let p=0;p<5;p++){
    const px=190+p*44+time*86,py=112+Math.abs(p-2)*18-time*12
    local(px,py,-.06,()=>{
      box(-14,-1.5,28,3,'#4a4e54',1);box(-2,-8,4,16,'#3a3e44',1);box(-15,-4,3,8,'#5c6066')
    })
  }
  // Sparkling ocean horizon & volcanic headlands rising into view as camera tilts down
  const seaG=c.createLinearGradient(0,420,0,780)
  seaG.addColorStop(0,'#bfc5cc');seaG.addColorStop(.35,'#dfe3e8');seaG.addColorStop(1,'#8f959c')
  box(0,420,960,360,seaG)
  path('M-10 426Q130 374 284 416L364 432H-10Z','#464a50')
  path('M648 432L764 366L970 398V446H648Z','#32353a')
  for(let i=0;i<42;i++)box(240+rand(i*13)*520,432+i*5.5,18+rand(i*7)*64,1.8,'rgba(255,255,255,0.75)')
  lacyFoam(548,9,480,.92);lacyFoam(638,11,540,.88)
  c.restore()
}else if(time<3.6){
  // Beat 2: Tight Level Frame of the Iconic Surf Embrace — Wave Sweeping Over & Receding Into Lace!
  const t2=time-1.7,k=ease(t2/1.9)
  c.save();c.translate(480,270);c.scale(1+k*.07,1+k*.07);c.translate(-480-k*28,-270)
  // High-key ocean & sky reflection
  const bgG=c.createLinearGradient(0,0,0,540)
  bgG.addColorStop(0,'#bcc2c9');bgG.addColorStop(.26,'#dfe3e7');bgG.addColorStop(.52,'#c8cdd4');bgG.addColorStop(.78,'#e8ebee');bgG.addColorStop(1,'#9fa5ad')
  bg(bgG)
  // Distant sunlit surf rollers
  lacyFoam(148,6,340,.75);lacyFoam(214,8,620,.82)
  // Wet sand mirroring the bright sky with subtle diagonal sheen
  const wetG=c.createLinearGradient(0,300,0,540)
  wetG.addColorStop(0,'#cfd4da');wetG.addColorStop(.55,'#eef1f4');wetG.addColorStop(1,'#a7adb4')
  box(0,300,960,240,wetG)
  // Sculpted photographic silhouettes of the embracing lovers in the surf (no outlines!)
  local(456,348,0,()=>{
    const embG=c.createLinearGradient(-150,-40,140,60)
    embG.addColorStop(0,'#5c6066');embG.addColorStop(.45,'#26292e');embG.addColorStop(.82,'#464a50');embG.addColorStop(1,'#1e2125')
    path('M-168 38C-132 -12 -64 -26 -14 -20C28 -36 86 -28 134 2C158 18 172 34 156 48C64 68 -86 68 -168 38Z',embG)
    // Highlighted sunlit shoulders & heads
    const hiG=c.createRadialGradient(-24,-22,4,-24,-22,44)
    hiG.addColorStop(0,'#e2e6ea');hiG.addColorStop(.5,'#72777e');hiG.addColorStop(1,'#24272b')
    dot(-22,-22,26,hiG);dot(18,-18,24,hiG)
    // Specular sunlit rim on wet skin
    const rimG=c.createLinearGradient(-120,-24,110,12)
    rimG.addColorStop(0,'rgba(255,255,255,0.68)');rimG.addColorStop(1,'rgba(255,255,255,0.22)')
    path('M-118 8Q-62 -22 -12 -32Q26 -36 74 -14',rimG,4.5)
  })
  // Dramatic surging wave crest rolling over them & retreating to sparkling lace foam!
  const surge=sin(t2*2.2)*95
  lacyFoam(318+surge*.55,14,460+surge,.96)
  lacyFoam(392+surge*.35,11,510-surge*.4,.88)
  c.restore()
}else{
  // Beat 3: Iconic Halona Cove Wide Composition — Bugler on Basalt Cliff Blowing Bugle Over Surf Lovers!
  const t3=time-3.6,k=ease(t3/2.4),blow=ease(t3/.9)
  const sc=1.09-k*.09
  c.save();c.translate(480,270);c.scale(sc,sc);c.translate(-480,-270)
  // High-key luminous Hawaiian sky (>70% bright above mid-grey)
  const skyG=c.createLinearGradient(0,0,0,260)
  skyG.addColorStop(0,'#9fa5ad');skyG.addColorStop(.62,'#cbd0d6');skyG.addColorStop(1,'#e6e9ec')
  box(0,0,960,265,skyG)
  softCloud(230,96,210,56,252,.84);softCloud(640,86,195,52,254,.82)
  // Sunlit Pacific Ocean & wet mirrored beach
  const seaG=c.createLinearGradient(0,256,0,540)
  seaG.addColorStop(0,'#9ea4ac');seaG.addColorStop(.32,'#d4d9de');seaG.addColorStop(.68,'#eff2f5');seaG.addColorStop(1,'#a6acb3')
  box(0,256,960,284,seaG)
  // Far volcanic headland silhouette in atmospheric haze
  path('M-10 264Q128 214 274 252L346 266H-10Z','#646a72')
  // Rolling blown-out white lace surf waves
  const sw=sin(t3*2.4)*18
  lacyFoam(304+sw*.4,8,340,.86);lacyFoam(358+sw*.7,10,410,.94);lacyFoam(422+sw*.5,9,290,.9)
  // Lovers in the receding foam in lower-left cove
  local(286,416+sw*.25,0,()=>{
    const lg=c.createLinearGradient(-84,-16,84,22)
    lg.addColorStop(0,'#4e5258');lg.addColorStop(.5,'#1d2024');lg.addColorStop(1,'#464a50')
    path('M-88 18Q-46 -10 -6 -8Q32 -16 74 4Q88 16 74 24Q0 34 -88 18Z',lg)
    dot(-14,-14,13,'#26292e');dot(12,-10,12,'#2d3036')
    lacyFoam(14,4,0,.85)
  })
  // Jagged dark pitted basalt lava cliff on right
  const rockG=c.createLinearGradient(610,200,960,540)
  rockG.addColorStop(0,'#4a4e54');rockG.addColorStop(.38,'#26292e');rockG.addColorStop(1,'#141619')
  path('M578 540L648 344L694 268L768 244L842 256L914 214L970 238V540Z',rockG)
  // Sunlit cliff facets
  path('M694 268L768 244L842 256L792 292L716 298Z','rgba(220,225,232,0.22)')
  lavaTexture(620,248,330,280,19)
  // Hero Bugler (#D97757) seated on lava ledge blowing gleaming brass bugle!
  drawBugler(772,246,1.34,blow)
  // Luminous airy shimmer arcs drifting from bugle bell into the bright sea breeze
  if(blow>.45){
    for(let r=0;r<4;r++){
      const fp=((t3*.95+r/4)%1)
      c.save();c.globalAlpha=(1-fp)*.62
      ring(668-fp*160,196-fp*22,18+fp*52,'#ffffff',2.4,pi*.65,pi*1.35)
      c.restore()
    }
  }
  c.restore()
}
// High-key print finish: gentle halation vignette, fine 24fps silver grain (±4%), subtle flicker
const vg=c.createRadialGradient(480,270,220,480,270,560)
vg.addColorStop(0,'rgba(255,255,255,0)');vg.addColorStop(1,'rgba(24,26,30,0.34)')
bg(vg)
const gf=Math.floor(time*24)
for(let i=0;i<720;i++){
  c.fillStyle=i%2?'rgba(255,255,255,0.14)':'rgba(20,22,26,0.12)'
  c.fillRect(rand(i*23+gf)*960,rand(i*41+gf)*540,1.6,1.6)
}
box(0,0,960,28,'#111214');box(0,512,960,28,'#111214')
text('1953   ·   FROM HERE TO ETERNITY',480,530,11.5,'#e7dfd1','Georgia,serif',600)
```

### O27 · On the Waterfront

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const BOARD='#F0E9DA',SLATE='#768492',SLATE_D='#55626E',BRICK='#9E4834',BRICK_D='#773424',OCHRE='#C89852',OCHRE_D='#9B7338',INK='#1F1A1A',HERO='#D97757',SKIN='#DFC39B'
bg(BOARD)
function temperaBlock(x,y,w,h,col,darkCol,ox=3,oy=-2,seed=1){
  // Flat rough-edged tempera block shifted 2-4px off ink + dry-brush bristle streaks
  box(x+ox,y+oy,w,h,col)
  if(darkCol)box(x+ox+w*.64,y+oy,w*.36,h,darkCol)
  c.save();c.beginPath();c.rect(x+ox,y+oy,w,h);c.clip()
  const count=Math.max(4,Math.floor(h/10))
  for(let i=0;i<count;i++){
    if(rand(i*17+seed)<.38){
      const sy=y+oy+rand(i*31+seed)*h
      line(x+ox,sy,x+ox+w*(.4+rand(i*11+seed)*.6),sy,BOARD+'55',3.2+rand(i)*4.5)
    }
  }
  c.restore()
}
function shahnLine(x1,y1,x2,y2,w=2.1,seed=1,ghost=true){
  const segs=8
  function strokePass(dx,dy,col,lw){
    c.beginPath();c.moveTo(x1+dx,y1+dy)
    for(let s=1;s<=segs;s++){
      const f=s/segs
      const jx=(rand(seed*29+s*17)-.5)*3.6+sin(f*pi*2+seed)*1.4
      const jy=(rand(seed*43+s*19)-.5)*3.6+cos(f*pi*2+seed)*1.2
      c.lineTo(x1+(x2-x1)*f+jx+dx,y1+(y2-y1)*f+jy+dy)
    }
    c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.stroke()
  }
  if(ghost)strokePass(3.2,-1.8,INK+'44',w*.7)
  strokePass(0,0,INK,w)
}
function shahnRect(x,y,w,h,seed=1){
  // Unclosed Ben Shahn broken outline (split into separate trembling strokes)
  shahnLine(x,y,x+w-4,y+1,2.2,seed+1)
  shahnLine(x+w,y+3,x+w-1,y+h-3,2.1,seed+2)
  shahnLine(x+w-2,y+h,x+3,y+h-1,2.2,seed+3)
  shahnLine(x+1,y+h-4,x,y+2,2.0,seed+4,false)
}
function drawPigeon(x,y,sc,flap=0,perched=false){
  local(x,y,0,()=>{
    c.scale(sc,sc)
    // Flat grey-white body
    path('M-16 4Q-8 -12 8 -8Q20 -4 24 8Q8 14 -16 4Z','#D5D9DC')
    path('M-16 4Q-8 -12 8 -8Q20 -4 24 8Q8 14 -16 4Z',INK,1.8)
    dot(-14,-10,7,'#E6E9EC');ring(-14,-10,7,INK,1.7)
    path('M-21 -10L-28 -8L-20 -6Z',OCHRE)
    dot(-16,-11,1.6,INK)
    if(!perched){
      const wy=-26*sin(flap)
      path(`M-4 -6Q8 ${-24+wy} 22 ${-14+wy}Q8 -2 -4 -6Z`,'#BFC6CC')
      path(`M-4 -6Q8 ${-24+wy} 22 ${-14+wy}`,INK,1.8)
    }else{
      path('M-4 -2Q10 -6 18 4',INK,1.7)
      line(-2,10,-4,18,BRICK,2);line(4,10,6,18,BRICK,2)
    }
  })
}
function drawTerry(x,y,sc,handLift=0){
  local(x,y,0,()=>{
    c.scale(sc,sc)
    // Warm #D97757 plaid-collared dockworker jacket (the ONE warm accent!)
    temperaBlock(-52,-42,104,96,HERO,'#B35638',3,-2,21)
    shahnRect(-52,-42,104,96,21)
    // Red-black plaid upturned collar & cuffs
    box(-38,-56,76,22,BRICK);box(-38,-56,24,22,INK);box(14,-56,24,22,INK)
    for(let cx=-36;cx<36;cx+=12)line(cx,-56,cx,-34,INK,2)
    shahnRect(-38,-56,76,22,33)
    // Dark navy knit watch-cap
    temperaBlock(-34,-110,68,30,'#2B3642','#1C242C',2,-2,41)
    for(let kx=-28;kx<30;kx+=10)shahnLine(kx,-106,kx,-82,1.6,kx+50,false)
    shahnRect(-34,-110,68,30,45)
    // Ben Shahn long heavy-jawed face (pale ochre)
    temperaBlock(-26,-82,52,32,SKIN,'#C7A87D',2,-1,52)
    shahnLine(-26,-82,-24,-52,2.1,53);shahnLine(26,-82,24,-52,2.1,54)
    shahnLine(-22,-50,22,-50,2.2,55,false)
    dot(-10,-68,3.2,INK);dot(10,-68,3.2,INK)
    shahnLine(-14,-74,-4,-72,1.8,56,false);shahnLine(4,-72,14,-74,1.8,57,false)
    // Oversized Ben Shahn working hand cradling the grey pigeon
    const hy=-6-handLift*16
    local(58,hy,0,()=>{
      temperaBlock(-18,-10,36,22,SKIN,'#C7A87D',2,-1,62)
      shahnRect(-18,-10,36,22,63)
      for(let f=0;f<4;f++)shahnLine(-14+f*9,-10,-14+f*9,2,1.6,70+f,false)
      drawPigeon(2,-22,1.12,0,true)
    })
  })
}
if(time<1.85){
  // Beat 1: Dawn Shape-Up at PIER B — Longshoremen Thrusting Big Hands for Brass Work-Tabs!
  const k=ease(time/1.85)
  c.save();c.translate(480,270);c.scale(1+k*.09,1+k*.09);c.translate(-480,-270)
  temperaBlock(0,0,960,210,SLATE,SLATE_D,0,0,1)
  // Pier B brick warehouse facade & steel shed
  temperaBlock(24,84,912,270,BRICK,BRICK_D,3,-2,3)
  shahnRect(24,84,912,270,4)
  // Giant arched loading gate
  temperaBlock(328,154,304,200,SLATE_D,'#3B4650',2,-2,7)
  shahnRect(328,154,304,200,8)
  // PIER B painted sign above gate
  temperaBlock(342,96,276,46,BOARD,OCHRE+'55',2,-1,9)
  shahnRect(342,96,276,46,10)
  text('PIER B  ·  HOBOKEN',480,128,26,INK,'Helvetica Neue',900)
  // Union boss tossing glinting ochre brass work-tabs from upper gate steps
  for(let t=0;t<4;t++){
    const tx=468+(t-1.5)*54,ty=214+sin(time*5+t*1.6)*18-t*6
    dot(tx,ty,7.5,OCHRE);ring(tx,ty,7.5,INK,2)
  }
  // Crowded Ben Shahn longshoremen with big heads, drooping coats & giant reaching hands!
  for(let i=0;i<10;i++){
    const wx=82+i*88,wy=352+(i%2)*18,reach=sin(time*6.2+i*1.4)*14
    const cCol=i%3===0?SLATE:i%3===1?OCHRE:BRICK_D
    temperaBlock(wx-36,wy+14,72,180,cCol,SLATE_D,3,-2,20+i)
    shahnRect(wx-36,wy+14,72,180,30+i)
    // Heavy-jawed head & flat docker cap
    temperaBlock(wx-18,wy-32,36,44,SKIN,'#C7A87D',2,-1,40+i)
    shahnRect(wx-18,wy-32,36,44,50+i)
    path(`M${wx-24} ${wy-30}Q${wx} ${wy-46} ${wx+26} ${wy-30}Z`,'#2A323A')
    shahnLine(wx-26,wy-29,wx+28,wy-29,2.4,60+i,false)
    // Giant reaching hands clawing upward for brass tabs!
    const hx=wx+(i<5?18:-18),hy=wy-84+reach
    shahnLine(wx+(i<5?20:-20),wy+24,hx,hy+18,7,70+i,false)
    temperaBlock(hx-14,hy-12,28,28,SKIN,'#C7A87D',2,-1,80+i)
    shahnRect(hx-14,hy-12,28,28,90+i)
    for(let f=0;f<4;f++)shahnLine(hx-11+f*7,hy-12,hx-11+f*7,hy-24,2.2,100+i*5+f,false)
  }
  c.restore()
}else if(time<3.65){
  // Beat 2: Quiet Hoboken Rooftop Pigeon Coop — Water Tower, Skyline & Rising Flock!
  const t2=time-1.85,k=ease(t2/1.8)
  c.save();c.translate(480,270+k*24);c.scale(1+k*.08,1+k*.08);c.translate(-480,-270)
  // Overcast Ben Shahn slate sky & Manhattan skyline silhouettes
  temperaBlock(0,0,960,310,SLATE,SLATE_D,0,0,1)
  for(let i=0;i<14;i++){
    const bx=20+i*68,bh=70+rand(i*17)*110
    temperaBlock(bx,304-bh,56,bh,SLATE_D,'#424D58',2,-1,10+i)
    shahnRect(bx,304-bh,56,bh,20+i)
  }
  // Wooden Hoboken water tower on right rooftop
  temperaBlock(738,94,116,96,OCHRE,OCHRE_D,3,-2,31)
  shahnRect(738,94,116,96,32)
  path('M726 94L796 52L866 94Z',BRICK_D);shahnLine(726,94,796,52,2.4,33);shahnLine(796,52,866,94,2.4,34)
  for(const lx of [756,796,836])shahnLine(lx,190,lx+(lx-796)*.22,316,4.5,lx)
  shahnLine(752,248,840,248,2.2,37)
  // Rooftop pigeon coop wire hutch on left
  temperaBlock(46,164,196,178,BRICK,BRICK_D,3,-2,41)
  shahnRect(46,164,196,178,42)
  for(let gx=64;gx<232;gx+=22)shahnLine(gx,196,gx,318,1.3,gx,false)
  for(let gy=204;gy<318;gy+=24)shahnLine(58,gy,232,gy,1.3,gy,false)
  // Tar-and-brick rooftop parapet floor
  temperaBlock(0,336,960,204,OCHRE_D,'#78592C',0,0,46)
  shahnLine(0,338,960,338,3,47)
  // Edie standing beside Terry in pale coat
  local(318,378,0,()=>{
    temperaBlock(-32,-64,64,142,BOARD,SLATE+'55',2,-1,51)
    shahnRect(-32,-64,64,142,52)
    dot(0,-84,18,SKIN);ring(0,-84,18,INK,2.2)
    path('M-20 -88Q0 -110 20 -88Q10 -98 -20 -88Z',OCHRE_D)
  })
  // Terry holding pigeon aloft
  drawTerry(486,384,1.02,sin(t2*2.4)*.5+.5)
  // Flock of pigeons bursting upward into the slate sky!
  for(let p=0;p<9;p++){
    const px=156+p*78+t2*92,py=218-p*14-t2*68+sin(time*4+p)*14
    drawPigeon(px,py,.92+rand(p)*.3,time*12+p*1.7,false)
  }
  c.restore()
}else{
  // Beat 3: Close-Up of Terry & His Grey Pigeon Before Freighter & Hoboken Harbor!
  const t3=time-3.65,k=ease(t3/2.35)
  c.save();c.translate(480,270);c.scale(1+k*.09,1+k*.09);c.translate(-480,-270)
  temperaBlock(0,0,960,320,SLATE,SLATE_D,0,0,1)
  // Harbor crane & moored Hudson freighter behind Terry's shoulder
  temperaBlock(620,174,310,136,BRICK,BRICK_D,3,-2,12)
  shahnRect(620,174,310,136,13)
  temperaBlock(712,96,52,78,OCHRE,OCHRE_D,2,-1,14)
  shahnRect(712,96,52,78,15)
  box(712,96,52,18,INK)
  // Steel gantry crane truss on left background
  shahnLine(84,320,138,76,4,17);shahnLine(138,76,326,126,3.5,18);shahnLine(138,76,184,320,3.5,19)
  shahnLine(104,196,172,196,2.2,20)
  // Wooden water tower silhouette mid-left
  temperaBlock(194,162,88,74,OCHRE_D,'#7C5D30',2,-1,22)
  shahnRect(194,162,88,74,23)
  // Hudson River & Hoboken wharf parapet
  temperaBlock(0,308,960,232,SLATE_D,'#414D58',0,0,26)
  shahnLine(0,310,960,310,3,27)
  // Circling rooftop pigeons in background
  for(let p=0;p<4;p++){
    drawPigeon(120+p*210+t3*56,104+sin(time*3.2+p)*18,.78,time*11+p*2,false)
  }
  // Iconic Close-Up of Terry (#D97757) cradling his pigeon — then releasing it skyward in Beat 3!
  const flyUp=ease((t3-1.15)/1.0)
  drawTerry(428,392,1.62,ease(t3/.85)*.85)
  if(flyUp>.04){
    drawPigeon(530+flyUp*190,268-flyUp*165,1.25,time*14,false)
  }
  // Quiet period credit on ochre placard left side (clear of corner badges)
  temperaBlock(42,456,282,46,BOARD,OCHRE+'55',2,-1,88)
  shahnRect(42,456,282,46,89)
  text('ON THE WATERFRONT · 1954',183,485,14,INK,'Georgia,serif',700)
  c.restore()
}
noise(1100,'#1f1a1a18')
```

### O28 · Marty

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
function drawBallroomScene(camX,stagePhase,inviteP){
  // Cool phosphor-tinted monochrome kinescope world (#DCE6EA whites, lifted darks #262C30)
  const bgG=c.createRadialGradient(480,230,40,480,270,560)
  bgG.addColorStop(0,'#dce6ea');bgG.addColorStop(.58,'#9ba8b0');bgG.addColorStop(1,'#3a434a')
  bg(bgG)
  c.save();c.translate(camX,0)
  // Stardust Ballroom arch & marquee banner with twinkling bulbs
  box(190,26,580,82,'#2c3338',10)
  c.strokeStyle='#dce6ea';c.lineWidth=3;c.beginPath();c.roundRect(198,34,564,66,7);c.stroke()
  text('STARDUST BALLROOM',480,78,34,'#dce6ea','Georgia,serif',700)
  for(let i=0;i<18;i++){
    const bx=212+i*31.5,on=(Math.floor(time*6)+i)%3!==0
    dot(bx,38,3.2,on?'#edf4f7':'#6c767e');dot(bx,96,3.2,on?'#edf4f7':'#6c767e')
  }
  // Ballroom columns & dance floor perspective lines
  box(0,362,1180,180,'#4f5960')
  for(let x=-40;x<=1160;x+=92)line(x,362,x+(x-480)*.42,540,'#2c343a',1.8)
  for(const px of [124,846]){
    box(px-26,96,52,292,'#7c8890');box(px-26,96,16,292,'#c7d3d9')
    box(px-34,88,68,14,'#dce6ea');box(px-34,380,68,14,'#384148')
  }
  // Background dancing couples swaying softly
  for(const [dx,sp] of [[318,1],[496,-1],[668,1]]){
    const sw=sin(time*2.6+dx*.02)*10
    local(dx+sw,326,0,()=>{
      path('M-34 52L-24 -26Q-8 -36 4 -22L10 52Z','#2d343a')
      path('M-2 52L8 -22Q22 -30 34 -16L42 52Z','#8c98a0')
      dot(-10,-46,14,'#cfdbe0');dot(18,-42,13,'#dce6ea')
    })
  }
  // Hero Marty (#D97757 — ONLY colour inside the kinescope, white butcher cap & striped tie!)
  const martyX=stagePhase===0?214:stagePhase===1?232+inviteP*260:406
  const martyY=stagePhase===2?362:352
  const mSc=stagePhase===2?1.52:1.0
  local(martyX,martyY,0,()=>{
    c.scale(mSc,mSc)
    // Shy terracotta body
    box(-38,-48,76,82,'#d97757',12)
    box(10,-48,28,82,'#b6583a',8)
    // Crisp white paper butcher's cap!
    path('M-34 -48L-26 -84H26L34 -48Z','#e6eff2')
    path('M-26 -84L0 -74L26 -84', '#9aa8b0',2)
    box(-36,-54,72,9,'#cfdbe0',2)
    // Striped tie
    path('M-8 14L0 52L8 14Z','#2b343b')
    for(let ty=20;ty<46;ty+=8)line(-5,ty,5,ty-2,'#dce6ea',2)
    // Gentle eyes & warm expression
    dot(-12,-24,3.4,'#22282d');dot(12,-24,3.4,'#22282d')
    path('M-8 -8Q0 -2 8 -9','#22282d',2.4)
    // Extended hand inviting Clara to dance in Act 3!
    if(stagePhase===2){
      const reach=ease(inviteP)
      path(`M34 4Q${56+reach*28} ${6-reach*10} ${74+reach*44} ${-2-reach*14}`,'#d97757',12)
      dot(78+reach*44,-4-reach*14,9,'#e3967a')
    }
  })
  // Clara on the right side of the dance floor — looking up & smiling in Act 3!
  const claraX=stagePhase===2?616:746
  const claraY=stagePhase===2?366:354
  const cSc=stagePhase===2?1.44:1.0
  local(claraX,claraY,0,()=>{
    c.scale(cSc,cSc)
    path('M-34 78L-24 -28Q0 -42 24 -28L36 78Z','#5b666e')
    path('M-16 -24L0 -6L16 -24Z','#dce6ea')
    dot(0,-58,24,'#dce6ea')
    path('M-26 -60Q-28 -92 0 -90Q28 -92 26 -60Q12 -74 -26 -60Z','#2b333a')
    // Eyes lifting warmly toward Marty + shy hand reaching back to accept his dance invitation!
    const look=stagePhase===2?ease((inviteP-.28)/.52):0
    dot(-8,-60-look*2,3.2,'#242b30');dot(8,-60-look*2,3.2,'#242b30')
    if(look>.2){
      path(`M-11 -46Q0 ${-42+look*12} 11 -46`,'#242b30',2.8)
      path(`M-28 6Q${-46-look*22} ${6-look*8} ${-62-look*30} ${0-look*10}`,'#cfdbe0',9)
    }else{
      line(-7,-46,7,-46,'#242b30',2)
    }
  })
  c.restore()
}
function applyKinescopeArtefacts(sx,sy,sw,sh){
  // Horizontal tearing shimmer band
  const tearY=sy+((time*140+110)%sh)
  box(sx,tearY,sw,5,'rgba(220,234,242,0.18)')
  // Slow rolling dark AC hum bar
  const humY=sy+((time*62)%sh)
  const humG=c.createLinearGradient(0,humY-36,0,humY+36)
  humG.addColorStop(0,'rgba(18,24,28,0)');humG.addColorStop(.5,'rgba(18,24,28,0.28)');humG.addColorStop(1,'rgba(18,24,28,0)')
  box(sx,humY-36,sw,72,humG)
  // Crisp ~180 logical (360 rendered) CRT scanlines
  for(let y=sy;y<sy+sh;y+=3)line(sx,y,sx+sw,y,'rgba(14,20,24,0.34)',1.15)
  // Light 24fps phosphor snow & edge halation
  const gf=Math.floor(time*24)
  for(let i=0;i<110;i++)box(sx+rand(i*17+gf)*sw,sy+rand(i*29+gf)*sh,3,1.8,'rgba(224,238,246,0.34)')
  // Curved glass specular highlight & corner phosphor vignette
  path(`M${sx+22} ${sy+64}Q${sx+44} ${sy+20} ${sx+128} ${sy+18}`,'rgba(240,248,255,0.28)',6)
  const cvg=c.createRadialGradient(sx+sw/2,sy+sh/2,sw*.25,sx+sw/2,sy+sh/2,sw*.68)
  cvg.addColorStop(0,'rgba(0,0,0,0)');cvg.addColorStop(1,'rgba(12,18,22,0.52)')
  box(sx,sy,sw,sh,cvg)
}
if(time<2.15){
  // Beat 1: Warm 1955 Bronx Living Room -> Signature Camera Push Right Into the Convex CRT Glass!
  const push=ease((time-.65)/1.5)
  const sc=1+push*1.32
  c.save()
  c.translate(480,270);c.scale(sc,sc);c.translate(-424,-258)
  // Warm ochre patterned Bronx living room wallpaper
  bg('#B68348')
  for(let x=12;x<960;x+=42){
    box(x,0,12,540,'#A1703B')
    for(let y=24;y<460;y+=56)dot(x+6,y,3.5,'#C9985A')
  }
  // Warm cream table lamp glow on left vs COLD phosphor-blue glow cast by TV onto nearby wall!
  shade(108,210,230,'#FFE2A288')
  shade(430,256,310,'#9CD2F266')
  // Side table, glowing table lamp & 1950s black rotary telephone on left
  box(18,348,162,192,'#5C3422');box(12,340,174,14,'#75442D')
  path('M58 176H142L158 262H42Z','#F5E6C4');path('M58 176H142L158 262H42Z','#7D5634',2.5)
  box(92,262,16,78,'#C99342',4);box(74,328,52,12,'#8C5C32',4)
  // Rotary telephone
  box(114,318,48,22,'#1D1A18',6);path('M108 312Q138 300 168 312','#1D1A18',9);dot(138,329,6,'#E7DFD1')
  // Mother's floral wingback armchair peeking on right
  path('M828 242Q868 228 960 246V540H812Q804 374 828 242Z','#6B4B3E')
  path('M828 242Q868 228 960 246','#422B22',3)
  // Mahogany TV cabinet (filling ~60% of the frame before push-in)
  box(196,74,568,376,'#4E2A1C',22)
  c.strokeStyle='#7D4A31';c.lineWidth=4;c.beginPath();c.roundRect(204,82,552,360,18);c.stroke()
  // Speaker grille & VHF/UHF tuning dials on right panel
  box(634,104,106,316,'#361C12',10)
  for(let gy=118;gy<234;gy+=8)line(648,gy,726,gy,'#B89B7666',2.4)
  for(const [dy,lbl] of [[282,'VHF'],[358,'UHF']]){
    dot(687,dy,24,'#C99342');dot(687,dy,18,'#24140E')
    line(687,dy,687+12,dy-10,'#E7DFD1',3.2);text(lbl,687,dy+36,9.5,'#D9C3A3','Helvetica Neue',700)
  }
  // Convex rounded CRT bezel & live Stardust Ballroom broadcast inside!
  box(222,98,396,326,'#1E1D1B',36)
  c.save();c.beginPath();c.roundRect(236,112,368,298,34);c.clip()
  c.save();c.translate(236,112);c.scale(368/960,298/540)
  drawBallroomScene(0,0,0)
  c.restore()
  applyKinescopeArtefacts(236,112,368,298)
  c.restore()
  // Wooden TV legs & brass nameplate
  box(234,450,24,86,'#3A1D12');box(702,450,24,86,'#3A1D12')
  box(384,424,104,16,'#C99342',3);text('PHILCO · 1955',436,435,9,'#2A160D','Georgia,serif',800)
  c.restore()
}else if(time<3.8){
  // Beat 2: Inside the Kinescope Broadcast — Marty Crosses the Stardust Dance Floor Toward Clara!
  const k=ease((time-2.15)/1.65)
  drawBallroomScene(-k*90,1,k)
  applyKinescopeArtefacts(0,0,960,540)
}else{
  // Beat 3: Live TV Studio Mid Close-Up — Marty Extends His Hand, Clara Looks Up & Smiles!
  const t3=time-3.8,k=ease(t3/2.2)
  c.save();c.translate(480,270);c.scale(1+k*.08,1+k*.08);c.translate(-480-k*16,-270)
  drawBallroomScene(0,2,clamp(t3/1.35))
  c.restore()
  applyKinescopeArtefacts(0,0,960,540)
  // Soft rounded CRT corner mask framing the live broadcast
  c.strokeStyle='#15191c';c.lineWidth=26;c.beginPath();c.roundRect(-8,-8,976,556,42);c.stroke()
}
```

### O29 · Around the World in 80 Days

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const PAPER='#F2E9D3',AQUA='#CDE6E3',MUSTARD='#E3A92B',MUSTARD_D='#C28D1F',TEAL='#2B8C86',TEAL_D='#21716C',ORNG='#D4452B',ORNG_D='#B2351F',INK='#221C19',HERO='#D97757'
function upaPoly(pts,fillCol,ox=3,oy=-2.5,strokeW=2.4){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x+ox,y+oy):c.moveTo(x+ox,y+oy));c.closePath()
  c.fillStyle=fillCol;c.fill()
  if(strokeW>0){
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
    c.strokeStyle=INK;c.lineWidth=strokeW;c.lineJoin='round';c.stroke()
  }
}
function drawFogg(x,y,sc,champagneLift=0){
  local(x,y,0,()=>{
    c.scale(sc,sc)
    // Flat off-register terracotta gentleman Fogg
    upaPoly([[-24,-24],[24,-24],[24,24],[-24,24]],HERO,3,-2,2.4)
    upaPoly([[6,-24],[24,-24],[24,24],[6,24]],'#B95B3D',3,-2,0)
    // Tall Victorian silk top hat!
    upaPoly([[-22,-24],[22,-24],[18,-72],[-18,-72]],INK,2,-2,2.2)
    box(-18,-36,36,8,ORNG)
    line(-32,-24,32,-24,INK,4.5)
    // Crisp eyes & dapper moustache
    dot(-8,-8,2.8,INK);dot(8,-8,2.8,INK)
    path('M-12 4Q-4 -1 0 4Q4 -1 12 4',INK,2.4)
    // Furled umbrella on left
    line(-24,6,-38,44,INK,3.2);path('M-44 42Q-38 52 -32 42',INK,2.6)
    // Raised sparkling champagne coupe on right!
    const cy=-18-champagneLift*18
    line(22,2,42,cy+18,INK,3)
    upaPoly([[30,cy],[54,cy],[42,cy+12]],MUSTARD,2,-1.5,2.2)
    line(42,cy+12,42,cy+26,INK,2.2);line(34,cy+26,50,cy+26,INK,2.4)
    if(champagneLift>.2){
      for(let b=0;b<4;b++)dot(36+b*4,cy-6-(time*18+b*7)%18,2.2,PAPER)
    }
  })
}
function drawBalloon(x,y,sc,bob=0){
  local(x,y+bob,sin(time*1.8)*.04,()=>{
    c.scale(sc,sc)
    // Giant off-register Mustard balloon envelope with dark shadow facet
    dot(4,-34-3,76,MUSTARD)
    c.save();c.beginPath();c.arc(4,-37,76,0,pi*2);c.clip()
    // Shadow right facet (15% darker, NO gradient!)
    box(22,-118,64,164,MUSTARD_D)
    // Iconic blue-teal checkerboard belt around equator!
    for(let row=0;row<2;row++)for(let col=-4;col<5;col++){
      if((row+col)%2===0)box(col*22-8,-46+row*18,22,18,TEAL)
    }
    // Red vertical decorative ribs
    box(-6,-116,12,156,ORNG+'cc')
    c.restore()
    // Broken UPA ink contour around balloon
    ring(0,-34,76,INK,2.8,.15,pi*1.88)
    line(-42,30,-18,74,INK,2.0);line(42,30,18,74,INK,2.0);line(0,42,0,74,INK,1.8)
    // Miniature Fogg inside gondola
    drawFogg(0,66,.46,.3)
    // Woven wicker gondola basket
    upaPoly([[-24,74],[24,74],[18,108],[-18,108]],'#C78B46',2,-2,2.4)
    line(-20,86,20,86,INK,1.6);line(-18,98,18,98,INK,1.6)
  })
}
if(time<1.9){
  // Beat 1: Saul Bass Modernist Map Insert — Spinning Teal Globe & Red Route Racing 5 Cities!
  const k=ease(time/1.9)
  bg(PAPER)
  // Flat pale aqua geometric wedge ray
  upaPoly([[0,0],[460,0],[220,540],[0,540]],AQUA,0,0,0)
  const cx=378,cy=270
  // Rotating faceted teal globe (colour offset 4px from broken ink ring!)
  dot(cx-5,cy+4,164,TEAL)
  c.save();c.beginPath();c.arc(cx-5,cy+4,164,0,pi*2);c.clip()
  // Right dark facet of globe
  box(cx+46,cy-170,130,340,TEAL_D)
  // Geometric continents scrolling across globe
  const rot=((time*46)%320)-160
  for(const dx of [-320,0,320]){
    upaPoly([[cx-98+rot+dx,cy-68],[cx-24+rot+dx,cy-96],[cx+24+rot+dx,cy-22],[cx-48+rot+dx,cy+18]],MUSTARD,3,-2,2.2)
    upaPoly([[cx+52+rot+dx,cy-42],[cx+138+rot+dx,cy-54],[cx+122+rot+dx,cy+48],[cx+42+rot+dx,cy+30]],PAPER,3,-2,2.2)
    upaPoly([[cx-72+rot+dx,cy+52],[cx+26+rot+dx,cy+42],[cx+8+rot+dx,cy+118]],MUSTARD_D,2,-2,2.0)
  }
  for(let lat=-100;lat<=100;lat+=50)line(cx-170,cy+lat,cx+170,cy+lat,INK+'44',1.4)
  c.restore()
  ring(cx,cy,164,INK,3.2,.12,pi*1.92)
  // Red animated route hopping London -> Suez -> Bombay -> Yokohama -> San Francisco!
  const stops=[['LONDON',266,214],['SUEZ',346,248],['BOMBAY',422,272],['YOKOHAMA',498,236],['SAN FRANCISCO',524,202]]
  const rProg=clamp(k*1.12)*4
  c.save();c.setLineDash([8,6]);c.strokeStyle=ORNG;c.lineWidth=4;c.beginPath()
  for(let i=0;i<=Math.floor(rProg);i++){
    const [nm,sx,sy]=stops[i]
    if(i===0)c.moveTo(sx,sy);else c.lineTo(sx,sy)
  }
  const fi=Math.floor(rProg),fr=rProg-fi
  if(fi<4){
    const [,x1,y1]=stops[fi],[,x2,y2]=stops[fi+1]
    c.lineTo(x1+(x2-x1)*fr,y1+(y2-y1)*fr)
  }
  c.stroke();c.restore()
  for(let i=0;i<stops.length;i++){
    const [nm,sx,sy]=stops[i],hit=rProg>=i
    if(hit){
      dot(sx,sy,8.5,ORNG);ring(sx,sy,8.5,INK,2.2)
      box(sx-nm.length*4-6,sy-30,nm.length*8+12,18,PAPER+'dd',3)
      text(nm,sx,sy-16,12.5,INK,'Helvetica Neue',900)
    }
  }
  // Small floating striped balloon carrying Fogg on right + Saul Bass day counter!
  drawBalloon(774,244-k*28,.88,sin(time*3)*8)
  const day=Math.max(1,Math.round(1+k*35))
  upaPoly([[686,44],[866,44],[866,104],[686,104]],ORNG,4,-3,2.8)
  text('DAY '+String(day).padStart(2,'0'),776,84,30,PAPER,'Helvetica Neue',900)
  text('AROUND THE WORLD IN 80 DAYS',378,486,23,INK,'Helvetica Neue',900)
}else if(time<3.85){
  // Beat 2: Iconic UPA Alpine Panorama — Balloon Gliding Over Faceted Peaks & Swiss Town!
  const t2=time-1.9,pan=t2*46
  bg(AQUA)
  // Flat pale paper sun wedge & crescent moon
  upaPoly([[640,0],[960,0],[760,540],[420,540]],PAPER+'66',0,0,0)
  dot(148,96,34,MUSTARD);dot(162,88,30,AQUA)
  // Stylized UPA flat clouds drifting slowly
  for(const [cx,cy,w] of [[240,104,132],[618,86,158],[822,126,118]]){
    upaPoly([[cx-pan*.2,cy],[cx+w-pan*.2,cy],[cx+w*.82-pan*.2,cy-22],[cx+w*.24-pan*.2,cy-22]],PAPER,3,-2,1.8)
  }
  // Faceted Alpine peaks (cream lit facet + slate-teal shadow facet, NO gradients!)
  const peaks=[[70,418,194,134,312,418],[220,418,376,104,524,418],[468,418,622,126,766,418],[686,418,846,112,996,418]]
  for(const [x1,y1,px,py,x2,y2] of peaks){
    const s=-pan*.45
    upaPoly([[x1+s,y1],[px+s,py],[px+s,y1]],PAPER,3,-2,2.4)
    upaPoly([[px+s,py],[x2+s,y2],[px+s,y1]],'#90B3BA',3,-2,2.2)
    // Jagged dark teal lower mountain facets
    upaPoly([[x1+s,y1],[x1+54+s,292],[px+s,324],[px+s,y1]],TEAL,2,-2,2.0)
    upaPoly([[px+s,324],[x2-48+s,286],[x2+s,y2],[px+s,y1]],TEAL_D,2,-2,2.0)
  }
  // Swiss Alpine valley floor & tiny angular chalets + chugging locomotive
  upaPoly([[-20,414],[980,414],[980,540],[-20,540]],'#A5C28E',0,0,2.2)
  for(let i=0;i<6;i++){
    const hx=104+i*152-pan*.8
    upaPoly([[hx,418],[hx+52,418],[hx+52,462],[hx,462]],PAPER,3,-2,2.0)
    upaPoly([[hx-8,418],[hx+26,390],[hx+60,418]],i%2?ORNG:MUSTARD,2,-2,2.0)
    box(hx+18,434,14,26,TEAL)
  }
  // Tiny puffing steam locomotive racing rightward along valley track
  const lx=120+t2*160
  upaPoly([[lx,482],[lx+68,482],[lx+68,508],[lx,508]],INK,2,-2,2)
  upaPoly([[lx+6,464],[lx+32,464],[lx+32,482],[lx+6,482]],ORNG,2,-2,2)
  for(const wx of [14,34,56])dot(lx+wx,510,7,MUSTARD)
  // Hero Mustard & Blue-Checkered Hot-Air Balloon floating majestically over Alps!
  drawBalloon(386+t2*86,216,1.24,sin(time*2.8)*10)
  const day=Math.min(72,Math.round(36+t2*18))
  upaPoly([[40,36],[184,36],[184,84],[40,84]],MUSTARD,3,-2,2.4)
  text('DAY '+day,112,69,24,INK,'Helvetica Neue',900)
}else{
  // Beat 3: Iconic Close-Up Inside Balloon Gondola — Fogg Toasts Champagne While Passepartout Scoops Alpine Snow!
  const t3=time-3.85,k=ease(t3/2.15)
  c.save();c.translate(480,270);c.scale(1+k*.09,1+k*.09);c.translate(-480,-270)
  bg(AQUA)
  // Flat pale sunburst rays behind the peak
  local(480,260,0,()=>{
    for(let i=0;i<10;i++)local(0,0,i*pi/5+t3*.08,()=>upaPoly([[0,0],[-28,-540],[28,-540]],PAPER+'55',0,0,0))
  })
  // Faceted Alpine snow summit rising right beside the balloon basket!
  upaPoly([[564,540],[774,174],[774,540]],PAPER,4,-3,2.8)
  upaPoly([[774,174],[980,540],[774,540]],'#8DB1B8',4,-3,2.6)
  // Balloon rigging ropes rising overhead & lower edge of checkered balloon envelope
  upaPoly([[120,-20],[580,-20],[510,58],[190,58]],MUSTARD,4,-3,2.8)
  for(let i=0;i<7;i++)if(i%2===0)box(160+i*56,12,56,36,TEAL)
  line(210,58,236,336,INK,2.8);line(490,58,472,336,INK,2.8);line(350,58,350,336,INK,2.2)
  // Hero Fogg (#D97757) raising champagne coupe inside basket!
  drawFogg(314,296,1.56,ease(t3/.85))
  // Passepartout leaning eagerly over right basket rim scooping snow into a silver ice bucket!
  const scoop=ease(t3/.95)
  local(468,312,.14+scoop*.18,()=>{
    upaPoly([[-22,-22],[22,-22],[22,28],[-22,28]],TEAL,3,-2,2.4)
    dot(0,-38,16,PAPER);ring(0,-38,16,INK,2.4)
    // Flat cap & reaching arm holding bucket to snow peak
    upaPoly([[-20,-48],[20,-48],[14,-60],[-14,-60]],ORNG,2,-1.5,2.2)
    line(18,-10,74+scoop*22,-26-scoop*10,INK,4.5)
    upaPoly([[74+scoop*22,-46-scoop*10],[114+scoop*22,-46-scoop*10],[106+scoop*22,-8-scoop*10],[82+scoop*22,-8-scoop*10]],'#BCC7CC',2,-2,2.4)
    // Snow scoop cresting inside bucket!
    if(scoop>.4)dot(94+scoop*22,-48-scoop*10,14,PAPER)
  })
  // Large woven wicker balloon gondola foreground
  upaPoly([[192,336],[518,336],[484,524],[226,524]],'#C78B46',4,-3,3.2)
  upaPoly([[396,336],[518,336],[484,524],[384,524]],'#A87236',4,-3,0)
  for(let gy=368;gy<510;gy+=34)line(206,gy,502,gy,INK,2.0)
  for(let gx=254;gx<480;gx+=48)line(gx,336,gx,522,INK,1.8)
  // Celebratory DAY 80 geometric ribbon badge
  upaPoly([[46,42],[214,42],[214,104],[46,104]],ORNG,4,-3,2.8)
  text('DAY 80!',130,84,32,PAPER,'Helvetica Neue',900)
  c.restore()
}
// All-over subtle 1950s UPA crayon grain & paper flecks
noise(1200,'#221c1916')
noise(420,'#f2e9d338')
```

### O30 · The Bridge on the River Kwai

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const BLUE='#143874',BLUE_D='#0D2857',CYAN_EDGE='#1F5B6B',WHT='#ECF4FF',RED='#D63426',HERO='#D97757',HERO_D='#B35536',HERO_L='#F09A7A'
function cyanSheetBase(){
  bg(BLUE)
  // Uneven photochemical exposure mottling + greenish over-exposed border margin
  const m1=c.createRadialGradient(340,220,40,340,220,420)
  m1.addColorStop(0,'#1D4C9466');m1.addColorStop(1,'#0D285744');bg(m1)
  const m2=c.createRadialGradient(780,410,30,780,410,340)
  m2.addColorStop(0,'#1F5B6B48');m2.addColorStop(1,'#14387400');bg(m2)
  // Greenish over-exposed edges
  c.strokeStyle=CYAN_EDGE+'77';c.lineWidth=26;c.strokeRect(13,13,934,514)
  // Fine drafting grid
  for(let x=32;x<=928;x+=28)line(x,22,x,518,x%112===32?WHT+'28':WHT+'12',.8)
  for(let y=22;y<=518;y+=28)line(32,y,928,y,y%112===22?WHT+'28':WHT+'12',.8)
  // Blueprint double drafting border
  c.strokeStyle=WHT+'dd';c.lineWidth=2.0;c.strokeRect(32,22,896,496)
  c.lineWidth=.9;c.strokeRect(40,30,880,480)
  // Paper fold creases & faint coffee/water stain rings
  line(480,22,480,518,'#07173355',4.5);line(482,22,482,518,WHT+'22',1.2)
  line(32,270,928,270,'#07173344',3.5);line(32,272,928,272,WHT+'1c',1.0)
  ring(214,122,44,WHT+'18',6);ring(218,124,36,'#081d4233',2)
}
function drawNicholson(x,y,sc,whistlePhase){
  // Hand-painted opaque gouache Col. Nicholson (#D97757) oversized above blueprint scale!
  local(x,y,0,()=>{
    c.scale(sc,sc)
    // Soft painted gouache shadow on blueprint paper
    dot(6,44,34,'#07193644')
    // Opaque warm terracotta body & officer khaki-terracotta shorts/tunic
    box(-34,-54,68,72,HERO,8)
    box(8,-54,26,72,HERO_D,6)
    box(-30,-48,18,58,HERO_L+'66',4)
    // Sam Browne officer cross-belt & pocket flaps
    line(-30,-48,30,12,'#8A3B22',6);box(-34,-2,68,9,'#8A3B22')
    // Legs striding proudly
    box(-22,18,14,28,HERO_D,4);box(8,18,14,28,HERO,4)
    // British officer peaked service cap
    path('M-34 -54Q0 -82 34 -54Z',HERO_L)
    box(-32,-60,64,8,'#7D341D',2)
    path('M-28 -52Q0 -46 38 -52L34 -46H-28Z','#5E2514')
    // Determined eyes & whistling mouth
    dot(-10,-32,3,'#4A1C0E');dot(10,-32,3,'#4A1C0E')
    dot(0,-18,3.6,'#4A1C0E')
    // Officer swagger stick tucked jauntily under arm
    line(24,-10,64,12,'#6B2B17',4);dot(66,13,3.5,HERO_L)
    // Floating white-and-red-pencil whistled musical notes!
    for(let n=0;n<3;n++){
      const fp=((whistlePhase+n/3)%1)
      const nx=18+fp*44,ny=-26-fp*66+sin(fp*8+n)*6
      c.save();c.globalAlpha=1-fp
      dot(nx,ny,4.5,WHT);line(nx+4,ny,nx+4,ny-16,WHT,1.8);line(nx+4,ny-16,nx+13,ny-12,WHT,2)
      c.restore()
    }
  })
}
function drawBridgeStructure(buildP,explodeP=0){
  // Riverbank contour lines & hatched water
  path('M40 338L164 338L236 436H724L796 338L920 338',WHT,2.2)
  for(let r=0;r<5;r++){
    const ry=388+r*11
    line(214+r*10,ry,746-r*10,ry,WHT+'55',1.1)
  }
  const bays=7,bx0=132,bw=98,deckY=306,topY=214
  // Horizontal rail deck & top chord
  if(explodeP<.05){
    line(62,deckY,62+836*buildP,deckY,WHT,3.4)
    line(62,deckY+10,62+836*buildP,deckY+10,WHT+'bb',1.6)
    line(bx0,topY,bx0+bays*bw*buildP,topY,WHT,2.4)
  }
  // 7 timber-trestle bays with diagonal X-bracing & river piers (collapsing into river in Beat 3!)
  for(let i=0;i<bays;i++){
    const f=clamp(buildP*bays-i)
    if(f<=0)continue
    const isCenter=i>=2&&i<=4
    const drop=isCenter?explodeP*explodeP*146*(i===3?1.2:.78):explodeP*18
    const rot=isCenter?(i===2?.34:i===4?-.36:.18)*explodeP:0
    const x=bx0+i*bw
    local(x+bw/2,deckY+drop,rot,()=>{
      c.save();c.globalAlpha=f
      line(-bw/2,0,bw/2,0,WHT,3.2);line(-bw/2,10,bw/2,10,WHT+'aa',1.5)
      line(-bw/2,topY-deckY,bw/2,topY-deckY,WHT,2.2)
      // Timber trestle X-bracing & verticals
      line(-bw/2,0,0,topY-deckY,WHT,2.0);line(0,topY-deckY,bw/2,0,WHT,2.0)
      line(-bw/2,topY-deckY,bw/2,0,WHT+'88',1.2);line(bw/2,topY-deckY,-bw/2,0,WHT+'88',1.2)
      line(-bw/2,topY-deckY,-bw/2,0,WHT+'aa',1.5);line(0,topY-deckY,0,0,WHT+'aa',1.3)
      // Underwater trestle pilings
      if(i>=1&&i<=5){
        line(-bw/2,10,-bw/2-12,126-drop*.5,WHT+'cc',2.2)
        line(-bw/2,10,-bw/2+12,126-drop*.5,WHT+'cc',2.2)
        line(-bw/2-9,66,-bw/2+9,66,WHT+'99',1.3)
      }
      c.restore()
    })
  }
  // Dimension chain & engineering callout above bridge
  line(bx0,174,bx0+bays*bw,174,WHT+'99',1.0)
  line(bx0,164,bx0,184,WHT+'99',1.2);line(bx0+bays*bw,164,bx0+bays*bw,184,WHT+'99',1.2)
  text('SPAN 420 FT  ·  TIMBER TRESTLE ELEVATION  ·  SCALE 1:200',480,162,11,WHT,'Menlo,monospace',600)
  // Title block lower right
  box(628,448,280,54,BLUE_D);c.strokeStyle=WHT;c.lineWidth=1.5;c.strokeRect(628,448,280,54)
  line(628,476,908,476,WHT,1.0)
  text('THE BRIDGE ON THE RIVER KWAI',768,466,11.5,WHT,'Menlo,monospace',700)
  text('DWG NO. 30  ·  RIVER KWAI  ·  1957',768,493,9.5,WHT+'cc','Menlo,monospace',600)
}
function drawBlueprintTrain(x,y,rot=0){
  local(x,y,rot,()=>{
    c.strokeStyle=WHT;c.lineWidth=2.0
    // Locomotive boiler, cab & smokestack in crisp white blueprint line
    c.strokeRect(-42,-34,84,26);c.strokeRect(12,-50,30,16);c.strokeRect(-32,-52,12,18)
    for(const wx of [-28,-8,14,32])ring(wx,-4,6,WHT,1.8)
    // Two coupled passenger/supply cars behind
    for(let k=1;k<=2;k++){
      const cx=k*94
      c.strokeRect(cx-38,-36,78,28)
      for(let wx=cx-28;wx<=cx+24;wx+=16)c.strokeRect(wx,-30,10,12)
      ring(cx-22,-4,5.5,WHT,1.6);ring(cx+22,-4,5.5,WHT,1.6)
    }
  })
}
if(time<2.0){
  // Beat 1: Full Bridge Elevation — Col. Nicholson Whistling, POWs Marching, Train Approaching!
  const k=ease(time/2.0)
  c.save();c.translate(480,270);c.scale(1+k*.08,1+k*.08);c.translate(-480,-270)
  cyanSheetBase()
  drawBridgeStructure(ease(time/1.15),0)
  // Detail loupe circle highlighting central demolition pier
  ring(476,348,54,WHT+'cc',1.4);c.setLineDash([4,4]);ring(476,348,48,RED,2.2);c.setLineDash([])
  text('SEC. A-A',476,416,10,WHT,'Menlo,monospace',600)
  // Red-pencil demolition wire snaking from right bank detonator to center pier!
  const wP=ease((time-.4)/1.2)
  c.save();c.beginPath();c.rect(470,290,460,200);c.clip()
  path(`M844 334Q740 378 632 362T476 346`,RED,2.8)
  c.restore()
  // Right bank detonator box
  c.strokeStyle=WHT;c.lineWidth=1.8;c.strokeRect(838,312,26,24);line(851,312,851,298,RED,2.5);line(841,298,861,298,RED,3)
  // Marching POW column in white single-stroke drafting lines lower-left
  for(let p=0;p<6;p++){
    const px=64+p*24+time*16,st=sin(time*8+p)*4
    dot(px,472,4,WHT);line(px,476,px,490,WHT,1.8);line(px,490,px-4+st,502,WHT,1.6);line(px,490,px+4-st,502,WHT,1.6)
  }
  // Blueprint locomotive steaming onto the bridge from the right!
  drawBlueprintTrain(860-k*235,306,0)
  // Oversized opaque gouache Col. Nicholson proudly standing on deck whistling!
  drawNicholson(374,244,1.24,time*.85)
  c.restore()
}else if(time<3.65){
  // Beat 2: Cut to Magnified Detonator Detail View — T-Handle Plunging Down & Red Pencil Wire Firing!
  const t2=time-2.0,k=ease(t2/1.65),plunge=ease((t2-.35)/.75)
  c.save();c.translate(480,270);c.scale(1+k*.08,1+k*.08);c.translate(-480,-270)
  cyanSheetBase()
  // Magnified blueprint detail circle & dimension arrows
  ring(480,270,218,WHT+'bb',2.2);c.setLineDash([7,5]);ring(480,270,208,WHT+'55',1.2);c.setLineDash([])
  // Engineering detonator plunger box in detailed white cross-section
  const ty=106+plunge*114
  // Moving T-handle & rack rod
  box(384,ty-14,192,24,BLUE_D);c.strokeStyle=WHT;c.lineWidth=3.2;c.strokeRect(384,ty-14,192,24)
  line(472,ty+10,472,268,WHT,4);line(488,ty+10,488,268,WHT,4)
  for(let g=ty+24;g<264;g+=14)line(472,g,488,g,WHT+'aa',1.5)
  // Wooden blasting box body with cross-hatched interior coils
  box(358,262,244,174,BLUE_D);c.strokeStyle=WHT;c.lineWidth=3.0;c.strokeRect(358,262,244,174)
  c.strokeStyle=WHT+'88';c.lineWidth=1.4;c.strokeRect(374,278,212,142)
  for(let x=384;x<576;x+=16)line(x,286,x+14,412,WHT+'33',1.1)
  text('PLUNGER  —  ONE PUSH',480,356,22,WHT,'Menlo,monospace',700)
  // Red-pencil downward force arrows & energetic ignition spark along wire!
  for(const ax of [332,628]){
    line(ax,124,ax,224,RED,4.2)
    path(`M${ax-14} 204L${ax} 228L${ax+14} 204`,RED,4.2)
  }
  text('PUSH!',292,174,20,RED,'Menlo,monospace',900)
  // Red-pencil circuit wire racing out right toward bridge charges
  path('M602 396Q716 396 764 342T912 318',RED,4.2)
  if(plunge>.65){
    const sp=(plunge-.65)/.35
    const sx=602+sp*304,sy=396-sp*78+sin(sp*14)*16
    for(let r=0;r<10;r++){
      const a=r*pi/5+t2*9
      line(sx,sy,sx+cos(a)*28,sy+sin(a)*28,RED,3.2)
    }
  }
  c.restore()
}else{
  // Beat 3: Dramatic Blueprint Explosion — Red Pencil Scribbled Fireball, Hatched Smoke & Pull-Back to Walnut Table!
  const t3=time-3.65,exp=ease(t3/1.15),pull=ease(t3/2.35)
  // Warm walnut drafting table peeking around edges as camera pulls back!
  bg('#5A3825')
  for(let y=0;y<540;y+=9)line(0,y,960,y,'#472A1B66',2.2)
  const sc=1.02-pull*.11
  c.save();c.translate(480,270);c.scale(sc,sc);c.translate(-480,-270)
  c.shadowColor='#00000088';c.shadowBlur=24;c.shadowOffsetY=10
  cyanSheetBase()
  c.shadowBlur=0;c.shadowOffsetY=0
  // Brass thumbtacks pinning the cyanotype sheet to the walnut drafting table
  for(const [tx,ty] of [[44,34],[916,34],[44,506],[916,506]]){
    dot(tx+2,ty+3,8,'#06142A88');dot(tx,ty,7,'#D9A54C');ring(tx,ty,7,'#855A1C',1.5);dot(tx-2,ty-2,2,'#FFF2C6')
  }
  // Collapsing timber trestle bridge bays!
  drawBridgeStructure(1,exp)
  // Blueprint locomotive & cars pitching downward into the river gap!
  drawBlueprintTrain(558-exp*72,306+exp*exp*118,-.42*exp)
  // Explosion rendered ENTIRELY in blueprint drafting grammar: white hatched smoke puffs + red-pencil scribbled fireball!
  for(let s=0;s<7;s++){
    const a=-pi*.88+s*(pi*.76/6),sr=(26+s%3*16)*exp+t3*14
    const sx=478+cos(a)*sr*1.4,sy=274+sin(a)*sr*1.1-exp*36
    const rad=26+exp*34+sin(s*2.1)*10
    c.save();c.beginPath();c.arc(sx,sy,rad,0,pi*2);c.clip()
    for(let h=-rad*2;h<rad*2;h+=7)line(sx+h,sy-rad,sx+h-26,sy+rad,WHT+'88',1.4)
    c.restore()
    ring(sx,sy,rad,WHT+'cc',1.8)
  }
  // Energetic red-pencil wild scribble fireball & jagged blast rays!
  c.save();c.strokeStyle=RED;c.lineWidth=3.6;c.lineCap='round';c.beginPath()
  const loops=Math.floor(14+exp*28)
  for(let i=0;i<=loops;i++){
    const a=i*1.38+t3*.4,rad=(16+rand(i*17)*86)*(.4+exp*.75)
    const fx=478+cos(a)*rad*1.25,fy=282+sin(a)*rad*.95-exp*22
    if(i===0)c.moveTo(fx,fy);else c.lineTo(fx,fy)
  }
  c.stroke()
  for(let r=0;r<12;r++){
    const a=-pi*.95+r*(pi*.9/11),r0=42*exp,r1=(106+rand(r*11)*68)*exp
    line(478+cos(a)*r0,282+sin(a)*r0,478+cos(a)*r1,282+sin(a)*r1,RED,3.0)
  }
  c.restore()
  // Red-pencil engineering demolition stamp (appears on peak detonation >4.2s) & startled Nicholson on left abutment!
  drawNicholson(188,244,1.16,0)
  const stP=ease((t3-.45)/.35)
  if(stP>.02){
    c.save();c.globalAlpha=stP
    local(478,96,-.05,()=>{
      c.strokeStyle=RED;c.lineWidth=3.4;c.strokeRect(-146,-26,292,50)
      text('DEMOLITION  CONFIRMED',0,8,20,RED,'Menlo,monospace',900)
    })
    c.restore()
  }
  c.restore()
}
noise(850,'#ecf4ff18')
```
