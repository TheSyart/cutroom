# Cutroom drawings · series-o-10

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O90 · The Shape of Water

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const {BoxGeometry:BG,CylinderGeometry:CG,PlaneGeometry:PG,SphereGeometry:SG,ConeGeometry:KG,TorusGeometry:TG,MeshStandardMaterial:SM,MeshBasicMaterial:BM}=T
scene.background=new T.Color(0x041414)
scene.fog=new T.FogExp2(0x041819,.042)
key.color.setHex(0x74e8db);key.intensity=1.65;key.position.set(-2.5,11,2.2)
scene.children.forEach(ch=>{if(ch.isHemisphereLight){ch.color.setHex(0x5fb3a6);ch.groundColor.setHex(0x0c2a24);ch.intensity=1.25}})

const textures=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
function rep(map,rx,ry){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,ry);return map}

// 1. 1962 checkered emerald-jade & seafoam bathroom floor tiles with damp grout & patina
const floorTex=rep(surface(512,512,(p,w,h)=>{
 p.fillStyle='#082626';p.fillRect(0,0,w,h)
 const n=4,sz=w/n
 for(let r=0;r<n;r++)for(let c0=0;c0<n;c0++){
  const dark=(r+c0)%2===0
  p.fillStyle=dark?'#0c4344':'#579d95'
  p.fillRect(c0*sz+5,r*sz+5,sz-10,sz-10)
  const g=p.createLinearGradient(c0*sz,r*sz,(c0+1)*sz,(r+1)*sz)
  g.addColorStop(0,'rgba(170,248,238,.14)');g.addColorStop(1,'rgba(4,24,26,.22)')
  p.fillStyle=g;p.fillRect(c0*sz+5,r*sz+5,sz-10,sz-10)
 }
 for(let i=0;i<7000;i++){p.fillStyle=i%2?'#0314141e':'#b8faf216';p.fillRect(rand(i*5)*w,rand(i*11)*h,3,3)}
}),5,5)

// 2. Emerald subway-tiled bathroom walls with dark wainscoting & aged plaster upper band
const wallTex=rep(surface(512,512,(p,w,h)=>{
 p.fillStyle='#0a3335';p.fillRect(0,0,w,h)
 for(let r=0;r<16;r++){
  const y=r*32,upper=r<5
  for(let c0=0;c0<8;c0++){
   const x=c0*64+(r%2)*32
   p.fillStyle=upper?'#092d30':(rand(r*17+c0)>.45?'#135252':'#0d4244')
   p.fillRect(x+2,y+2,60,28)
   p.fillStyle='rgba(128,235,222,.08)';p.fillRect(x+2,y+2,60,4)
  }
 }
 // Horizontal decorative dark teal border band
 p.fillStyle='#061e20';p.fillRect(0,152,w,16)
 p.fillStyle='#2a7b76';p.fillRect(0,156,w,4)
 for(let i=0;i<6000;i++){p.fillStyle=i%2?'#03121426':'#8ef0e412';p.fillRect(rand(i*3)*w,rand(i*7)*h,3,2)}
}),3,2)

// 3. Seamless glowing aquatic caustic cell network (~1/20 frame bright honeycomb cells)
const causticTex=rep(surface(512,512,(p,w,h)=>{
 p.clearRect(0,0,w,h)
 const pts=[]
 for(let i=0;i<26;i++)pts.push([rand(i*13+1)*w,rand(i*29+3)*h])
 // Draw luminous Voronoi-like intersecting caustic web ribbons
 p.strokeStyle='rgba(142,255,242,0.52)';p.lineWidth=3.6
 for(let i=0;i<pts.length;i++){
  for(let j=i+1;j<pts.length;j++){
   const dx=pts[i][0]-pts[j][0],dy=pts[i][1]-pts[j][1],d=Math.hypot(dx,dy)
   if(d<142){
    p.beginPath();p.moveTo(pts[i][0],pts[i][1])
    p.quadraticCurveTo((pts[i][0]+pts[j][0])/2+sin(i+j)*18,(pts[i][1]+pts[j][1])/2+cos(i*2-j)*18,pts[j][0],pts[j][1])
    p.stroke()
   }
  }
 }
 p.lineWidth=1.5;p.strokeStyle='rgba(232,255,250,0.85)'
 for(let i=0;i<pts.length;i++){
  const [x,y]=pts[i]
  const rg=p.createRadialGradient(x,y,0,x,y,28)
  rg.addColorStop(0,'rgba(220,255,250,0.55)');rg.addColorStop(1,'rgba(120,248,236,0)')
  p.fillStyle=rg;p.beginPath();p.arc(x,y,28,0,pi*2);p.fill()
 }
}),3,3)

// 4. Tall backlit 1962 arched leaded bathroom window glowing warm amber-gold (>= 1/10 frame width!)
const winTex=surface(512,768,(p,w,h)=>{
 const bgG=p.createRadialGradient(w*.5,h*.42,24,w*.5,h*.46,w*.78)
 bgG.addColorStop(0,'#fff6cf');bgG.addColorStop(.38,'#ffcb68');bgG.addColorStop(.78,'#d47a28');bgG.addColorStop(1,'#4d3616')
 p.fillStyle=bgG;p.fillRect(0,0,w,h)
 // Frosted cathedral glass ripple texture
 for(let y=0;y<h;y+=10){
  p.fillStyle=y%20?'rgba(255,248,212,.09)':'rgba(120,66,18,.08)';p.fillRect(0,y,w,5)
 }
 // Leaded diamond & mullion ironwork
 p.strokeStyle='#0d2224';p.lineWidth=14
 for(let x=128;x<w;x+=128){p.beginPath();p.moveTo(x,0);p.lineTo(x,h);p.stroke()}
 for(let y=154;y<h;y+=154){p.beginPath();p.moveTo(0,y);p.lineTo(w,y);p.stroke()}
 p.lineWidth=4;p.strokeStyle='rgba(12,34,36,.45)'
 for(let k=-8;k<16;k++){
  p.beginPath();p.moveTo(k*64,0);p.lineTo(k*64+h*.5,h);p.stroke()
  p.beginPath();p.moveTo(k*64,0);p.lineTo(k*64-h*.5,h);p.stroke()
 }
 p.strokeStyle='#071b1c';p.lineWidth=28;p.strokeRect(0,0,w,h)
})

// 5. Underside of rippled water ceiling surface viewed from below
const surfaceTex=rep(surface(512,512,(p,w,h)=>{
 p.fillStyle='#083034';p.fillRect(0,0,w,h)
 for(let i=0;i<24;i++){
  const x=rand(i*7)*w,y=rand(i*13)*h,rx=55+rand(i*5)*90,ry=22+rand(i*11)*36
  const g=p.createRadialGradient(x,y,2,x,y,rx)
  g.addColorStop(0,'rgba(178,255,246,.52)');g.addColorStop(.5,'rgba(78,196,186,.22)');g.addColorStop(1,'rgba(8,48,52,0)')
  p.fillStyle=g;p.beginPath();p.ellipse(x,y,rx,ry,rand(i)*pi,0,pi*2);p.fill()
 }
}),2,2)

// Bathroom architecture: checkered floor, emerald tiled walls, vaulted water surface ceiling
const flMesh=new T.Mesh(new PG(18,18),new SM({map:floorTex,roughness:.28,metalness:.14}))
flMesh.rotation.x=-pi/2;flMesh.position.set(0,-2.4,-3.2);group.add(flMesh)
const caustFloor=new T.Mesh(new PG(17.6,17.6),new BM({map:causticTex,transparent:true,opacity:.48,blending:T.AdditiveBlending,depthWrite:false}))
caustFloor.rotation.x=-pi/2;caustFloor.position.set(0,-2.37,-3.2);group.add(caustFloor)

const wallMat=new SM({map:wallTex,roughness:.36,metalness:.12})
const backWall=new T.Mesh(new PG(18,10.5),wallMat);backWall.position.set(0,2.5,-9.6);group.add(backWall)
const leftWall=new T.Mesh(new PG(18,10.5),wallMat);leftWall.rotation.y=pi/2;leftWall.position.set(-7.4,2.5,-2.5);group.add(leftWall)
const rightWall=new T.Mesh(new PG(18,10.5),wallMat);rightWall.rotation.y=-pi/2;rightWall.position.set(7.4,2.5,-2.5);group.add(rightWall)
const caustBack=new T.Mesh(new PG(17,9.5),new BM({map:causticTex,transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false}))
caustBack.position.set(0,2.4,-9.48);group.add(caustBack)

// Rippled overhead water ceiling viewed from below
const ceilWater=new T.Mesh(new PG(22,22),new BM({map:surfaceTex,transparent:true,opacity:.72,side:T.DoubleSide}))
ceilWater.rotation.x=pi/2;ceilWater.position.set(0,5.2,-3.2);group.add(ceilWater)

const put=(par,geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);par.add(m);return m}
// Large glowing warm-amber arched leaded window (offset left-of-center to create dramatic Dan Laustsen cyan-vs-gold!)
const winGroup=new T.Group();winGroup.position.set(-2.35,1.25,-9.35);group.add(winGroup)
const winMat=new BM({map:winTex})
put(winGroup,new PG(3.4,4.2),winMat,0,-.3,0)
put(winGroup,new T.CircleGeometry(1.7,28,0,pi),winMat,0,1.8,0)
const frameMat=new SM({color:0x0a2527,roughness:.6})
for(const sx of [-1.76,1.76])put(winGroup,new BG(.24,4.5,.36),frameMat,sx,-.2,.12)
put(winGroup,new TG(1.76,.14,10,28,pi),frameMat,0,1.8,.12)
put(winGroup,new BG(4.0,.22,.62),new SM({color:0x10383a,roughness:.5}),0,-2.45,.22)
const winLight=new T.PointLight(0xffb44c,28,18);winLight.position.set(-2.2,1.6,-7.6);scene.add(winLight)

// Two warm brass practical wall sconces flanking the bathroom + aged vertical copper pipes
const warmSconces=[]
for(const [sx,sz,rotY] of [[2.8,-9.25,0],[-7.15,-5.2,pi/2]]){
 const sg=new T.Group();sg.position.set(sx,1.65,sz);sg.rotation.y=rotY;group.add(sg)
 sg.add(new T.Mesh(new CG(.14,.18,.12,12),new SM({color:0xa87d34,metalness:.78,roughness:.28})).rotateX(pi/2))
 const globe=new T.Mesh(new SG(.32,16,12),new SM({color:0xffe4a6,emissive:0xff9c30,emissiveIntensity:3.4,roughness:.2}))
 globe.position.set(0,.22,.32);sg.add(globe)
 const pl=new T.PointLight(0xff9e38,16,13);pl.position.set(sx,1.8,sz+(rotY?0:1.1));scene.add(pl);warmSconces.push(pl)
}
for(const px of [-5.8,5.6,6.1])mesh(new CG(.08,.08,9.8,10),0x98743a,px,2.2,-9.15,{metalness:.75,roughness:.35})

// Articulated 1962 Cast-Iron Clawfoot Bathtub (curved hollowed basin + rolled rim + brass clawfeet & faucet)
const tub=new T.Group();tub.position.set(-2.7,-1.78,-4.2);tub.rotation.y=.26;group.add(tub)
const tubPorc=new SM({color:0xc9ded9,roughness:.22,metalness:.14})
const tubInner=new SM({color:0x578c87,roughness:.32,metalness:.1})
const brassMat=new SM({color:0xb58d42,metalness:.84,roughness:.25})
// Curved porcelain tub shell using scaled cylinder halves + base
const tubBody=new T.Mesh(new CG(1.15,.94,3.1,20,1,true),tubPorc);tubBody.rotation.z=pi/2;tubBody.scale.set(.74,1,.68);tubBody.position.set(0,.52,0);tub.add(tubBody)
const tubBot=new T.Mesh(new BG(2.9,.18,1.24),tubInner);tubBot.position.set(0,.12,0);tub.add(tubBot)
const rim=new T.Mesh(new TG(1.06,.09,10,32),tubPorc);rim.rotation.x=pi/2;rim.scale.set(1.54,.74,1);rim.position.set(0,.98,0);tub.add(rim)
for(const fx of [-1.1,1.1])for(const fz of [-.52,.52]){
 const foot=new T.Mesh(new CG(.06,.11,.36,8),brassMat);foot.position.set(fx,-.14,fz);tub.add(foot)
}
// Vintage brass gooseneck faucet
const fStem=new T.Mesh(new CG(.05,.06,.75,8),brassMat);fStem.position.set(-1.55,1.25,0);tub.add(fStem)
const fSpout=new T.Mesh(new TG(.22,.04,8,14,pi),brassMat);fSpout.position.set(-1.33,1.58,0);tub.add(fSpout)

// Vintage tiled sink vanity on right side
const sink=new T.Group();sink.position.set(4.5,-1.55,-6.4);group.add(sink)
sink.add(new T.Mesh(new CG(.22,.28,1.5,12),tubPorc))
const basin=new T.Mesh(new BG(1.45,.28,1.05),tubPorc);basin.position.set(0,.82,0);sink.add(basin)
const mirrorFrame=new T.Mesh(new TG(.76,.07,8,28),brassMat);mirrorFrame.scale.set(.82,1.18,1);mirrorFrame.position.set(0,2.45,-.36);sink.add(mirrorFrame)
const mirrorGlass=new T.Mesh(new T.CircleGeometry(.74,24),new SM({color:0x60bbb2,roughness:.08,metalness:.85}));mirrorGlass.scale.set(.82,1.18,1);mirrorGlass.position.set(0,2.45,-.38);sink.add(mirrorGlass)

// Volumetric turquoise light shafts fanning down from the rippled ceiling surface
const shafts=[]
for(let i=0;i<6;i++){
 const sh=new T.Mesh(new KG(1.2+i*.28,10.2,18,1,true),new BM({color:i<2?0xffe8a6:0x78f8ea,transparent:true,opacity:i<2?.085:.075,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}))
 sh.position.set(-2.5+i*1.12,1.55,-5.8+(i%2)*.9)
 sh.rotation.z=-.24+i*.035;sh.rotation.x=.16
 group.add(sh);shafts.push(sh)
}

// Graceful buoyant underwater embrace silhouette (Amphibian Man with cyan bioluminescence + Elisa with crimson ribbon)
const couple=new T.Group();couple.position.set(.85,.45,-3.6);group.add(couple)
const elisaMat=new SM({color:0x15272d,roughness:.58})
const skinGlow=new SM({color:0x113e44,emissive:0x0e6268,emissiveIntensity:.52,roughness:.38})
const bioMat=new BM({color:0x7cfef6})
const elisa=new T.Group();elisa.position.set(-.30,.08,.10);couple.add(elisa)
const skirt=put(elisa,new KG(.64,1.38,14),elisaMat,-.16,-.72,0);skirt.rotation.z=.20
const eTorso=put(elisa,new CG(.17,.22,.76,12),elisaMat,0,.18,0);eTorso.rotation.z=-.12
put(elisa,new SG(.20,12,10),elisaMat,0,.52,0)
put(elisa,new SG(.20,14,12),new SM({color:0xba9580,roughness:.55}),.08,.76,0)
put(elisa,new SG(.22,12,10),new SM({color:0x161313,roughness:.75}),-.02,.79,-.04)
const ribbon=put(elisa,new TG(.17,.042,8,16),new SM({color:0xc9262e,emissive:0x660e12,emissiveIntensity:.65,roughness:.4}),.04,.87,.02);ribbon.rotation.x=pi/2-.3
for(const bs of [-1,1]){const bw=put(elisa,new BG(.14,.08,.05),new SM({color:0xd82e36,emissive:0x6e1014,emissiveIntensity:.6}),.08+bs*.09,.98,.08);bw.rotation.z=bs*.35}
const asset=new T.Group();asset.position.set(.32,.12,-.08);couple.add(asset)
const aTorso=put(asset,new CG(.24,.18,1.02,12),skinGlow,0,.18,0);aTorso.rotation.z=.14
put(asset,new SG(.24,12,10),skinGlow,0,.60,0)
const aLegs=put(asset,new CG(.18,.10,1.25,10),skinGlow,.24,-.82,0);aLegs.rotation.z=.26
const aHead=put(asset,new SG(.22,14,12),skinGlow,-.08,.86,0);aHead.scale.set(.92,1.12,1.08)
const crest=put(asset,new BG(.06,.46,.20),new SM({color:0x2ea8a8,emissive:0x4cfcf2,emissiveIntensity:1.3,transparent:true,opacity:.85}),.12,.92,-.08);crest.rotation.z=-.24
const bioNodes=[]
for(let b=0;b<16;b++){
 bioNodes.push(put(asset,new SG(.034,8,6),bioMat,-.16+rand(b*5)*.42,-.28+b*.085,.17+rand(b*9)*.08))
}
const bioLight=new T.PointLight(0x4cfcf2,6,8);bioLight.position.set(.85,.6,-3.1);scene.add(bioLight)
const armA=put(couple,new CG(.065,.055,.72,8),skinGlow,0,.32,.20);armA.rotation.z=pi/2-.18
const armB=put(couple,new CG(.055,.045,.66,8),new SM({color:0xba9580,roughness:.55}),.04,.44,-.14);armB.rotation.z=pi/2+.22

// Single iconic crimson high-heel shoe slowly drifting down beneath the embrace
const shoe=new T.Group();shoe.position.set(-.12,-1.15,-2.6);group.add(shoe)
const redMat=new SM({color:0xd9252d,emissive:0x580a0e,emissiveIntensity:.55,roughness:.28})
shoe.add(new T.Mesh(new BG(.36,.12,.14),redMat))
const heel=new T.Mesh(new BG(.05,.22,.08),redMat);heel.position.set(-.15,-.14,0);shoe.add(heel)

// 130 rising pearlescent bubbles & suspended aquatic dust motes
const bubbles=[]
const bubMat=new SM({color:0xd6fff9,emissive:0x66f0e4,emissiveIntensity:.65,transparent:true,opacity:.54,roughness:.08,metalness:.2})
for(let i=0;i<130;i++){
 const r=.028+rand(i*3)*.095
 const m=new T.Mesh(new SG(r,8,6),bubMat)
 m.position.set(rand(i*7)*12-6,rand(i*11)*7.6-2.4,rand(i*13)*9.5-8.5)
 group.add(m);bubbles.push({m,sp:.38+rand(i*17)*.95,ox:m.position.x,ph:rand(i*23)*6.28})
}

const camKeys=[
 [0.0,  1.8, -1.25, 8.2,  -.55,  .15, -4.4, 38,  .015],
 [1.9,  1.4,  -.65, 6.3,  -.15,  .32, -4.0, 35,  .008],
 [3.8, -1.35, -.32, 4.9,   .35,  .42, -3.7, 33, -.018],
 [4.7,  -.52, -.48, 4.15,  .18,  .46, -3.7, 31, -.008],
 [6.0,  -.22, -.38, 3.65,  .28,  .52, -3.7, 30,  .004]
]
const ramp=(v,a,b)=>ease((v-a)/(b-a))

return {scene,camera,update(t){
 const s=t*params.speed
 // Smooth keyframed underwater ballet camera
 let idx=1
 while(idx<camKeys.length-1&&s>=camKeys[idx][0])idx++
 const ka=camKeys[idx-1],kb=camKeys[idx],mix=ramp(s,ka[0],kb[0])
 const cx=ka[1]+(kb[1]-ka[1])*mix,cy=ka[2]+(kb[2]-ka[2])*mix,cz=ka[3]+(kb[3]-ka[3])*mix
 const tx=ka[4]+(kb[4]-ka[4])*mix,ty=ka[5]+(kb[5]-ka[5])*mix,tz=ka[6]+(kb[6]-ka[6])*mix
 const fov=ka[7]+(kb[7]-ka[7])*mix,roll=ka[8]+(kb[8]-ka[8])*mix
 camera.fov=fov/params.zoom;camera.updateProjectionMatrix()
 camera.position.set(cx+sin(s*.7)*.14,cy+cos(s*.6)*.09,cz)
 camera.up.set(sin(roll),cos(roll),0);camera.lookAt(tx,ty,tz)

 // Animated caustic honeycomb light cells sliding over floor, walls & surface
 causticTex.offset.set(s*.09,sin(s*.45)*.08+s*.05)
 surfaceTex.offset.set(-s*.06,s*.04)
 caustFloor.material.opacity=.40+.14*sin(s*2.1)
 caustBack.material.opacity=.24+.09*cos(s*1.7)

 // Buoyant motion of embrace, bathtub, crimson shoe & cyan bioluminescence climax
 const bioClimax=ramp(s,3.2,5.0)
 couple.position.y=.35+sin(s*.95)*.26+bioClimax*.18
 couple.rotation.y=-.18+sin(s*.55)*.16+ramp(s,1.5,4.6)*.22
 couple.rotation.z=.05*sin(s*.72)
 tub.position.y=-1.78+sin(s*.8+1)*.11
 tub.rotation.z=.035*sin(s*.65)
 shoe.position.y=-.75-ramp(s,.2,5.5)*1.25+sin(s*1.6)*.08
 shoe.rotation.set(s*.35,s*.48,.3+sin(s*1.2)*.25)
 bioLight.intensity=4+bioClimax*14+sin(s*4.5)*1.8
 bioNodes.forEach((bn,i)=>{bn.scale.setScalar(.85+bioClimax*.65+sin(s*5+i)*.25)})
 winLight.intensity=25+sin(s*2.2)*2.6
 warmSconces.forEach((pl,i)=>{pl.intensity=14+sin(s*3.1+i)*1.8})
 shafts.forEach((sh,i)=>{
  sh.material.opacity=(i<2?.08:.07)+.028*sin(s*1.6+i*1.1)
  sh.rotation.z=-.24+i*.035+sin(s*.6+i)*.025
 })
 bubbles.forEach(b=>{
  const ny=((b.m.position.y+2.4+b.sp*.024)%7.6)-2.4
  b.m.position.y=ny;b.m.position.x=b.ox+sin(s*1.9+b.ph)*.18
 })
},dispose(){textures.forEach(m=>m.dispose())}}
})
c.save()
// Subtle aquatic bloom around window & bioluminescent center + dark vignette + ±3% cinema grain
const aq=c.createRadialGradient(780,450,40,960,540,1040)
aq.addColorStop(0,'rgba(255,212,130,.12)');aq.addColorStop(.38,'rgba(64,228,216,.07)');aq.addColorStop(1,'rgba(2,14,16,.52)')
c.fillStyle=aq;c.fillRect(0,0,1920,1080)
for(let i=0;i<780;i++){
 c.fillStyle=i%2?'rgba(180,255,246,.055)':'rgba(2,14,16,.085)'
 c.fillRect(rand(i*5+frame)*1920,64+rand(i*9+frame)*952,2.2,2.2)
}
c.fillStyle='#020d0f';c.fillRect(0,0,1920,62);c.fillRect(0,1018,1920,62)
c.restore()
```

### O91 · Green Book

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const pushIn=sm(0,2.05),track=sm(1.85,5.6),settle=sm(4.1,5.6)
const camScale=.74+.31*pushIn-.07*settle
const camX=480+(1-pushIn)*(-18)+track*14*(1-settle*.7)
const camY=270+(1-pushIn)*8
const tilt=(1-pushIn)*(-.028)

// Dark walnut 1962 motel desk beneath the linen postcard
bg(grad('#3e2618','#1c1009',540))
for(let g=0;g<24;g++){
 const y=g*24
 line(0,y,960,y+sin(g)*4,'#140b0655',2.2)
 line(0,y+10,960,y+12,'#6b452a24',1.2)
}
shade(480,240,460,'#c9945224')

// Camera push-in from motel desk into the living linen postcard
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-camX,-camY)

// Left desk prop: "THE GREEN BOOK" 1962 motorist travel guide
local(72,298,-.08,()=>{
 c.save();c.shadowColor='#080402bb';c.shadowBlur=18;c.shadowOffsetY=8
 box(-68,-102,136,204,'#216b4a',4);c.restore()
 frameBox(-60,-94,120,188,'#f2df9e',2)
 box(-50,-72,100,44,'#f6e4b8',2)
 text('THE',0,-57,10,'#174a34','Georgia',700)
 text('GREEN BOOK',0,-41,13.5,'#174a34','Arial Black',900)
 text('1962 EDITION',0,12,8.5,'#f6e4b8','Helvetica Neue',700)
 line(-42,26,42,26,'#f2df9e88',1.2)
 text('MOTORIST',0,46,9,'#e5d6a8','Georgia',600)
 text('TRAVEL GUIDE',0,62,9,'#e5d6a8','Georgia',600)
})

// Right desk props: vintage brass motel key tag (Room 24) & red wooden pencil
local(912,182,.26,()=>{
 c.save();c.shadowColor='#080402aa';c.shadowBlur=14;c.shadowOffsetY=7
 path('M-26 -42Q0 -58 26 -42L32 22Q0 42 -32 22Z','#c94a36');c.restore()
 ring(0,-34,7,'#e6c36e',2.2)
 text('MOTEL',0,-12,8,'#f7ebd0','Helvetica Neue',700)
 text('24',0,12,18,'#f7ebd0','Arial Black',900)
 // Brass key shaft
 box(-4,34,8,44,'#d9b458',2);box(4,54,10,6,'#d9b458');box(4,66,8,5,'#d9b458')
})
local(906,368,.38,()=>{
 c.save();c.shadowColor='#080402aa';c.shadowBlur=10;c.shadowOffsetY=5
 box(-8,-64,16,112,'#d43d2e',2);c.restore()
 path('M-8 48L0 72L8 48Z','#ebd0a2');path('M-2.5 64L0 72L2.5 64Z','#221c18')
 box(-8,-74,16,12,'#d9b760');box(-8,-84,16,12,'#eb96a4',3)
})

// Centerpiece: Curt Teich 1962 Linen-Weave Postcard (cream border #f6e4b8)
local(480,270,tilt,()=>{
 c.save();c.shadowColor='#080402cc';c.shadowBlur=30;c.shadowOffsetY=14
 box(-418,-236,836,472,'#f6e4b8',5);c.restore()
 // Inner clipped postcard picture frame
 c.save();c.beginPath();c.rect(-394,-212,788,424);c.clip()

 // Saturated hand-separated airbrush sky (#3fa0dc -> #89cbe8 -> #f08cb0 -> #f8d294)
 const skyG=c.createLinearGradient(0,-212,0,46)
 skyG.addColorStop(0,'#2c86ca');skyG.addColorStop(.38,'#3fa0dc')
 skyG.addColorStop(.72,'#f08cb0');skyG.addColorStop(1,'#f8d38e')
 box(-394,-212,788,266,skyG)
 shade(220,-24,185,'#fff2b288')

 // Airbrushed drifting cream-pink cumulus clouds
 const drift=track*110
 for(let i=0;i<6;i++){
  const cx=((-340+i*155-drift*.35+960)%960)-460,cy=-138+(i%3)*26
  c.beginPath();c.ellipse(cx,cy,86+rand(i)*36,18+rand(i+2)*8,0,0,pi*2)
  c.fillStyle='#ffe8cc88';c.fill()
  c.beginPath();c.ellipse(cx+18,cy+6,66,12,0,0,pi*2)
  c.fillStyle='#f08cb055';c.fill()
 }

 // Rolling Southern pine hills & cypress ridges (#4fae57 grass green & deep emerald parallax)
 const drawHill=(yBase,amp,freq,ph,col)=>{
  c.beginPath();c.moveTo(-420,230)
  for(let x=-420;x<=420;x+=12){
   c.lineTo(x,yBase+sin(x*freq+ph)*amp+cos(x*freq*2.1+ph)*amp*.35)
  }
  c.lineTo(420,230);c.closePath();c.fillStyle=col;c.fill()
 }
 drawHill(34,24,.009,drift*.005,'#4fae57')
 drawHill(58,18,.012,1.6+drift*.011,'#388c48')

 // Scrolling roadside Southern pines & wooden billboards
 for(let i=0;i<11;i++){
  const px=((i*96-drift*1.25+1056)%1056)-528
  const py=62+sin(i*2.3)*8
  path(`M${px} ${py-34}L${px-16} ${py+8}H${px+16}Z`,'#26683a')
  path(`M${px} ${py-22}L${px-19} ${py+14}H${px+19}Z`,'#1f5430')
  box(px-2.5,py+12,5,14,'#4d311f')
 }

 // Grass verge & wide 1962 asphalt highway with rushing yellow dashes
 box(-394,76,788,140,'#4fae57')
 box(-394,96,788,92,'#3f434a')
 line(-394,98,394,98,'#f6e4b8cc',2.5);line(-394,186,394,186,'#f6e4b8aa',2.5)
 // Subtle 1.5px offset registration yellow highway dashes scrolling briskly
 for(let i=0;i<12;i++){
  const dx=((i*86-drift*3.4+1032)%1032)-516
  box(dx,140,42,5,'#f7d052')
 }
 // Foreground grass tufts
 for(let i=0;i<14;i++){
  const gx=((i*74-drift*4.2+1036)%1036)-518
  path(`M${gx} 214L${gx-12} 192L${gx-2} 204L${gx+6} 186L${gx+14} 214Z`,'#2a703a')
 }

 // HERO SUBJECT (side-on, ~half the card height!): 1962 Turquoise Cadillac Sedan DeVille (#2fb5b8)
 const carX=-78+ease(phase(.4,4.4))*146+sin(time*1.6)*6
 const carY=128+sin(time*11)*.9
 local(carX,carY,0,()=>{
  // Ground shadow
  c.beginPath();c.ellipse(0,36,216,19,0,0,pi*2);c.fillStyle='#19222488';c.fill()
  // 1.5px Curt Teich offset ink registration ghost (magenta-cyan misregistration)
  c.save();c.translate(1.8,1.2);c.globalAlpha=.34
  path('M-206 -2L-196 -42L-108 -38L-64 -84H72L126 -38L208 -28L214 14H-208Z','#1a4c6e')
  c.restore()

  // Main sweeping turquoise body (#2fb5b8) with iconic 1962 tailfin & long sculpted hood
  path('M-206 14L-212 -22L-198 -44L-112 -36L-68 -84H76L128 -36L208 -26L214 12Z','#2fb5b8')
  // Airbrush top sheen & lower sea-teal shaded panel
  const bodyG=c.createLinearGradient(0,-84,0,18)
  bodyG.addColorStop(0,'#7ee6e6');bodyG.addColorStop(.45,'#2fb5b8');bodyG.addColorStop(1,'#17757d')
  path('M-204 -18L-196 -40L-110 -34L-66 -80H74L126 -34L204 -24L208 10H-204Z',bodyG)
  path('M-208 -6H212V14H-208Z','#1c828a')

  // Cabin glass & silhouettes (Tony Lip driving at front + Dr. Don Shirley in back seat!)
  path('M-94 -38L-60 -76H68L112 -38Z','#1d3a4f')
  path('M-84 -40L-56 -72H-12V-40Z','#63c2d688')
  path('M-2 -40V-72H62L98 -40Z','#72d2e499')
  // Dr. Shirley silhouette in rear window (neat dark suit & bowtie)
  dot(-44,-54,9,'#2c2420');path('M-58 -40Q-44 -48 -30 -40Z','#191d24')
  // Tony Lip silhouette driving at front (slick black pompadour hair + pale blue sleeve gripping wheel)
  dot(48,-56,9.5,'#e0b394');path('M37 -60Q48 -70 60 -58Q50 -62 37 -60Z','#161414')
  path('M34 -40Q48 -48 64 -40Z','#7cb8d8')
  // B-pillar & crisp chrome window trim
  line(-6,-78,-6,-36,'#f7f3e4',4);path('M-96 -37L-61 -77H69L114 -37','#eef6f8',2.4)

  // Gleaming full-length chrome side trim spear, door handles & iconic tailfin ruby taillight
  line(-198,-14,206,-14,'#fffcf0',4.5);line(-196,-10,204,-10,'#225864',1.8)
  box(-48,-24,18,4,'#f6f8fa',2);box(36,-24,18,4,'#f6f8fa',2)
  // Chrome front & rear dagmar bumpers
  box(-218,-8,22,26,'#e8f0f2',6);box(198,-10,24,28,'#e8f0f2',6)
  box(-214,-2,14,8,'#9cb2ba',2);box(202,-4,16,9,'#9cb2ba',2)
  // Ruby red tailfin lens & warm golden headlight
  box(-208,-38,10,16,'#e53935',2);box(206,-24,8,14,'#fff2a6',2)

  // Whitewall tires & chrome hubcaps rotating smoothly
  for(const wx of [-126,126]){
   dot(wx,16,32,'#191d21');dot(wx,16,23,'#f8f4e6');dot(wx,16,15,'#d4dfe3');dot(wx,16,6,'#2fb5b8')
   local(wx,16,drift*.09,()=>{
    for(let k=0;k<4;k++){line(0,0,cos(k*pi/2)*13,sin(k*pi/2)*13,'#8ea3ab',1.6)}
   })
  }

  // Animated 4-point Curt Teich chrome star glints
  const drawStar=(sx,sy,sz,rot)=>{
   local(sx,sy,rot,()=>{
    path(`M0 ${-sz}L${sz*.18} ${-sz*.18}L${sz} 0L${sz*.18} ${sz*.18}L0 ${sz}L${-sz*.18} ${sz*.18}L${-sz} 0L${-sz*.18} ${-sz*.18}Z`,'#fffef2')
   })
  }
  const g1=.5+.5*sin(time*5.2),g2=.5+.5*cos(time*4.6+1.2)
  drawStar(198,-26,10+g1*15,time*.45)
  drawStar(-196,-40,9+g2*13,-time*.38)
  drawStar(48,-76,6+g1*9,time*.3)
 })

 // Top third: Iconic Curt Teich "GREETINGS FROM THE" red ribbon + big 3D Navy "DEEP SOUTH" letters with mini scenes inside!
 const headP=sm(.15,1.25)
 c.save();c.globalAlpha=headP
 // Waving red ribbon banner above
 path('M-182 -184Q0 -198 182 -184L172 -156Q0 -170 -172 -156Z','#d6322b')
 path('M-182 -184Q0 -198 182 -184L172 -156Q0 -170 -172 -156Z','#f6e4b8',2)
 text('GREETINGS FROM THE',0,-166,14.5,'#fff7e2','Georgia',700)

 // Big 3D navy block letters with white outline & mini-landscape inside each letter
 const titleStr='DEEP SOUTH'
 c.font='900 72px "Arial Black",sans-serif';c.textAlign='center';c.textBaseline='middle'
 // Extruded navy 3D shadow block
 for(let d=7;d>=1;d--){
  c.fillStyle=d>4?'#0f2447':'#1c3f73';c.fillText(titleStr,d, -112+d)
 }
 // Crisp white outer stroke
 c.lineWidth=6;c.strokeStyle='#fff8e6';c.lineJoin='round';c.strokeText(titleStr,0,-112)
 // Mini hand-painted scenic gradient inside letters (sky blue + warm sunset + emerald palm hill!)
 const letG=c.createLinearGradient(0,-144,0,-80)
 letG.addColorStop(0,'#45b3e8');letG.addColorStop(.45,'#f9d678');letG.addColorStop(.68,'#f08cb0');letG.addColorStop(.72,'#368e4b');letG.addColorStop(1,'#1e5a34')
 c.fillStyle=letG;c.fillText(titleStr,0,-112)
 // Tiny palm & river stripes clipped over letter band
 c.lineWidth=1.8;c.strokeStyle='#15325c';c.strokeText(titleStr,0,-112)
 c.restore()

 // Vintage circular cancellation postmark & airmail waves in upper-right corner
 const stampP=sm(2.4,3.4)
 if(stampP>.01){
  c.save();c.globalAlpha=.72*stampP
  local(316,-156,.14,()=>{
   ring(0,0,34,'#1a2a36',1.8);ring(0,0,26,'#1a2a36',1.1)
   text('NOV 1962',0,-3,8.5,'#1a2a36','Menlo',700)
   text('BIRMINGHAM',0,10,6.5,'#1a2a36','Menlo',700)
   for(let w=0;w<4;w++)path(`M36 ${-12+w*8}Q54 ${-17+w*8} 72 ${-12+w*8}`,'#1a2a36',1.4)
  })
  c.restore()
 }

 // Authentic Curt Teich fine linen-weave embossing (~1/300 frame width = 3.2px crosshatch + white specks in hollows!)
 c.save();c.globalAlpha=.16
 for(let x=-394;x<394;x+=3.4)line(x,-212,x,212,'#fff9e6',.9)
 for(let y=-212;y<212;y+=3.4)line(-394,y,394,y,'#2b1e14',.85)
 c.restore()
 for(let k=0;k<420;k++){
  box(-390+rand(k*7)*780,-208+rand(k*13)*416,1.6,1.6,'#fff8e666')
 }

 c.restore() // end inner postcard clip
 // Subtle inner bevel frame on cream card
 frameBox(-394,-212,788,424,'#c9b486',1.5)
})

c.restore() // end camera transform
noise(1400,'#5c3d1e12')
```

### O92 · Parasite

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const craneDown=sm(1.55,3.65),pullFull=sm(3.65,5.15),storm=sm(1.65,3.2)
const camScale=1.68-.18*craneDown-.62*pullFull
const camX=318+craneDown*58+pullFull*104
const camY=148+craneDown*164-pullFull*30

// Crisp daylight-to-moonlit-rain sky backdrop (pale architectural paper -> 35% moonlit blue storm!)
const skyTop=storm<.5?'#e4e8e4':'#8da1b8'
bg(grad(storm<.1?'#e8ece8':'#b7c4d1','#dce2df',540))
if(storm>.01){
 c.save();c.globalAlpha=storm*.42;bg(grad('#233856','#3b5470',540));c.restore()
}

// Continuous single-take vertical crane + zoom-out over the architectural section axonometric
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-camX,-camY)

// Low dimetric projection helper: cut face along subtle 7° tilt, depth along 42° at half scale!
const dx7=Math.cos(.122),dy7=Math.sin(.122)
const px=x=>x,py=(x,y)=>y+(x-120)*.075

// 1. EARTH & CONCRETE POCHÉ CUT MASS (Seoul hillside sloping down left-to-right from +18.0M to -12.0M)
const hillContour='M-60 198L452 228L532 292L616 356L702 418L1020 436V580H-60Z'
path(hillContour,'#3e4146')
// 45° architectural earth hatching + scattered granite pebbles inside clipped earth poché
c.save();c.clip(new Path2D(hillContour))
for(let x=-240;x<1240;x+=11)line(x,190,x-240,580,'#565a6044',1)
for(let i=0;i<110;i++){
 const ex=rand(i*7)*980,ey=230+rand(i*13)*310
 dot(ex,ey,1.6+rand(i)*2.4,i%2?'#6b6e72':'#282a2e')
}
c.restore()
// Crisp 1px section cut rim
path(hillContour,'#222427',1.4)

// Thick dark concrete structural foundation slabs (poiché aggregate)
const drawConcrete=(x,y,w,h)=>{
 box(x,y,w,h,'#42454a');frameBox(x,y,w,h,'#1f2124',1.2)
 for(let i=0;i<Math.floor(w*h/140);i++){
  dot(x+3+rand(i*11+x)*(w-6),y+3+rand(i*17+y)*(h-6),1.1,'#94908766')
 }
}

// ==================== STRATUM 1 (+18.0M): PARK FAMILY MODERNIST GLASS HOUSE & STRIPED LAWN ====================
local(56,64,0,()=>{
 // Back garden pine trees & cypress hedge (#3f6b3e)
 for(let t=0;t<6;t++){
  const tx=260+t*30,ty=124+t*2
  path(`M${tx} ${ty-52}Q${tx-18} ${ty-18} ${tx-14} ${ty}H${tx+14}Q${tx+18} ${ty-18} ${tx} ${ty-52}Z`,t%2?'#3f6b3e':'#335933')
  line(tx,ty-44,tx,ty,'#223b22',1)
 }
 // Striped manicured garden lawn (42° half-depth dimetric plane!)
 path('M224 128L418 140L466 102L272 90Z','#5d8f4f')
 for(let s=0;s<6;s++){
  const sx=234+s*32
  path(`M${sx} ${128+s*2}L${sx+16} ${129+s*2}L${sx+64} ${91+s*2}L${sx+48} ${90+s*2}Z`,'#4f7d43')
 }
 path('M224 128L418 140L466 102L272 90Z','#26282b',1)

 // Da-song's little striped Indian teepee tent on the right edge of the lawn (matching 42.jpg!)
 path('M388 124L412 72L436 126Z','#e7e1d1');path('M396 124L412 72L420 125Z','#4e7a94')
 path('M388 124L412 72L436 126Z','#26282b',1)
 line(408,72,418,62,'#5e4934',1.2);line(416,72,406,62,'#5e4934',1.2)

 // Park House Upper Floor & Cantilevered Concrete Roof Slab (concrete #b3ada2 + white walls + warm oak #d6b58a)
 // Interior back depth plane (42° dimetric receding wall)
 path('M18 22L244 36L282 6L56 -8Z','#c7c2b8')
 box(18,22,226,104,'#f0ece2') // Crisp white gallery interior wall
 // Warm oak floor & architectural staircase inside living room
 path('M18 126L244 140L282 110L56 96Z','#d6b58a')
 box(22,30,218,94,storm>.2?'#f4d89e':'#f5f2ea')
 // Recessed ceiling warm spotlight wash during rainstorm
 if(storm>.1){
  c.save();c.globalAlpha=storm*.75
  shade(82,54,68,'#ffdf9699');shade(176,62,68,'#ffdf9699')
  c.restore()
 }
 // Minimalist modern wooden stairs rising to upper gallery
 for(let st=0;st<7;st++){
  box(30+st*9,116-st*10,22,4,'#b89466');frameBox(30+st*9,116-st*10,22,4,'#3e4146',.8)
 }
 // Designer modernist sofa, oak coffee table & sculptural floor lamp
 box(104,104,76,12,'#8d877d');box(108,96,68,10,'#aba59a') // Sofa
 box(116,118,54,6,'#8c6642');line(120,124,120,132,'#3e4146',1.2);line(166,124,166,132,'#3e4146',1.2) // Coffee table
 line(198,128,198,74,'#26282b',1.2);path('M188 74L198 62L208 74Z','#e8d29c');path('M188 74L198 62L208 74Z','#26282b',1)

 // Simple architectural scale figures: Ki-woo holding scholar's rock on the lawn (Beat 1) -> ducking beside coffee table in storm (Beat 2)!
 const figPos=sm(1.4,2.4)
 const fx=278-figPos*144,fy=120+figPos*6
 local(fx,fy,0,()=>{
  dot(0,-20,4.2,'#26282b');box(-3.5,-15,7,12,'#c95c40',1);line(-2,-3,-3,8,'#26282b',1.8);line(2,-3,3,8,'#26282b',1.8)
  // Scholar's rock held above head / clutched close
  if(figPos<.5){
   line(-3,-14,-5,-25,'#26282b',1.4);line(3,-14,5,-25,'#26282b',1.4)
   path('M-7 -27Q0 -35 7 -27Q5 -22 -7 -27Z','#6b665d')
  }
 })
 // Standing Park family figure on lawn
 local(338,122,0,()=>{dot(0,-20,4,'#26282b');box(-3,-15,6,14,'#3c4957',1);line(-1.5,-1,-2,9,'#26282b',1.6);line(1.5,-1,2,9,'#26282b',1.6)})

 // Iconic floor-to-ceiling glass mullions & thin 1px black frames
 for(const mx of [78,154,230])line(mx,24,mx,132,'#26282b',1.2)
 // Concrete roof & floor poché cut slabs
 drawConcrete(8,10,248,14)
 drawConcrete(8,126,248,16)
 drawConcrete(8,24,12,104)
 // Subtle architectural elevation tag
 text('+18.0M  PARK RESIDENCE',132,2,9,'#26282b','Menlo',700)
})

// ==================== STRATUM 2 (-4.5M): HIDDEN KITCHEN PASSAGE & MORSE-CODE BUNKER ====================
local(92,248,0,()=>{
 // Hidden descending concrete bunker staircase cutting diagonally through foundation earth
 path('M186 -42L218 -42L242 26L210 26Z','#5c5852')
 for(let s=0;s<7;s++){
  box(192+s*5,-36+s*9,22,5,'#9c968b');frameBox(192+s*5,-36+s*9,22,5,'#26282b',.9)
 }
 // Stark subterranean concrete bunker room
 box(0,0,226,96,'#27282b')
 // Interior depth walls (concrete #87837c shaded dark)
 path('M0 0L28 -18H226V78L198 96H0Z','#36383c')
 box(16,8,194,80,'#212226')
 // Exposed electrical conduit & hanging bare bulb blinking real SOS Morse code!
 const mIdx=Math.floor(time*5.8)%14
 const morseOn=[0,2,4,7,8,10,11].includes(mIdx)
 line(86,8,86,34,'#7a7670',1.1)
 if(morseOn){
  shade(86,38,88,'#ffd36e99')
  shade(86,38,34,'#fff5ccdd')
 }
 dot(86,38,3.6,morseOn?'#fff8d6':'#524d42')
 // Bunk bed, food shelves & crouched silhouette inside bunker
 box(18,64,66,6,'#6e665c');line(20,70,20,86,'#524d47',1.4);line(82,70,82,86,'#524d47',1.4)
 box(142,26,48,5,'#6b655c');box(142,46,48,5,'#6b655c')
 // Scale figure reaching up toward Morse switch
 dot(112,56,4.2,'#b8b2a6');box(108,61,8,16,'#6e6a63',1);line(112,66,94,52,'#b8b2a6',1.5)
 // Thick bunker concrete casing
 drawConcrete(-10,-10,246,12)
 drawConcrete(-10,94,246,12)
 drawConcrete(-10,0,12,96)
 drawConcrete(224,0,12,96)
 text('-4.5M  SUBTERRANEAN BUNKER',112,118,8.5,'#d4cec2','Menlo',700)
})

// ==================== HILLSIDE DESCENT: RAIN-DRENCHED LONG STONE STAIRS & ROAD TUNNEL ====================
// Continuous stone steps plunging from Park gate down the slope
for(let s=0;s<16;s++){
 const sx=448+s*15.5,sy=224+s*12.2
 box(sx,sy,19,8,'#b3ada2');frameBox(sx,sy,19,8,'#26282b',.9)
}
// Overhead highway road-bridge tunnel crossing over the stairs
path('M526 246H642V264H526Z','#8a867e');frameBox(526,246,116,18,'#26282b',1.1)
path('M544 264Q584 246 624 264V316H544Z','#1f242b99')
// Descending lone scale figure carrying scholar's rock down the hillside stairs during rainstorm!
if(storm>.15){
 const stepP=sm(2.1,4.8)
 const dx=456+stepP*222,dy=216+stepP*174
 local(dx,dy,0,()=>{
  dot(0,-16,3.8,'#e8e2d6');box(-3,-12,6,11,'#c95c40',1);line(-2,-1,-3,7,'#e8e2d6',1.4);line(2,-1,3,7,'#e8e2d6',1.4)
  path('M-6 -22Q0 -28 6 -22Z','#8f8a80')
 })
}

// ==================== STRATUM 3 (-12.0M): KIM FAMILY FLOODED SEMI-BASEMENT ====================
local(676,386,0,()=>{
 // Street pavement above the half-window
 box(-18,-10,266,12,'#8f8b83');frameBox(-18,-10,266,12,'#26282b',1)
 box(0,2,238,116,'#363e3c')
 // Iconic street-level barred half-window looking onto alley
 box(16,8,116,26,'#92aab3')
 for(let b=0;b<6;b++)line(28+b*18,8,28+b*18,34,'#1f2124',1.4)
 frameBox(16,8,116,26,'#1f2124',1.4)
 // Elevated porcelain toilet niche on the right platform!
 box(172,44,58,64,'#636b68');frameBox(172,44,58,64,'#1f2124',1.2)
 box(186,24,24,20,'#e2ded2',3);frameBox(186,24,24,20,'#26282b',1)
 // Warm cramped lamp & folding dining table
 shade(106,38,44,'#f5d28466');dot(106,16,3,'#fff2c2')
 box(42,84,68,6,'#a38764')
 // Rising translucent storm blue floodwater filling the semi-basement!
 const waterH=18+sm(1.8,5.5)*56
 c.save();c.beginPath();c.rect(2,116-waterH,234,waterH);c.clip()
 box(2,116-waterH,234,waterH,'#356982aa')
 for(let w=0;w<15;w++){
  const wx=6+w*16,wy=118-waterH+sin(time*4.5+w)*.8*3
  line(wx,wy,wx+11,wy,'#a6d8e8aa',1.5)
 }
 c.restore()
 drawConcrete(-8,0,10,118);drawConcrete(236,0,10,118);drawConcrete(-8,116,254,12)
 text('-12.0M  SEMI-BASEMENT',118,140,8.5,'#d4cec2','Menlo',700)
})

// Continuous red architectural vertical-descent datum line linking all 3 class levels
const routePts=[[184,186],[324,198],[452,226],[682,406],[774,458]]
const routeP=sm(1.3,4.9)
c.save();c.strokeStyle='#b83228';c.lineWidth=1.8;c.setLineDash([6,4]);c.beginPath()
c.moveTo(routePts[0][0],routePts[0][1])
for(let i=1;i<routePts.length;i++){
 const seg=clamp(routeP*(routePts.length-1)-(i-1))
 if(seg<=0)break
 const rx=routePts[i-1][0]+(routePts[i][0]-routePts[i-1][0])*seg
 const ry=routePts[i-1][1]+(routePts[i][1]-routePts[i-1][1])*seg
 c.lineTo(rx,ry)
}
c.stroke();c.restore()
routePts.forEach(([rx,ry],i)=>{if(routeP>=i/(routePts.length-1))dot(rx,ry,3.2,'#b83228')})

// Diagonal monsoon storm rain streaks sweeping across the hillside once storm begins
if(storm>.05){
 c.save();c.globalAlpha=storm*.52
 for(let i=0;i<110;i++){
  const rx=rand(i*5)*1020-30,ry=(rand(i*9)*580+time*420)%580
  line(rx,ry,rx-9,ry+24,'#b8d6eb',1.1)
 }
 c.restore()
}

c.restore() // end crane transform

// Architectural sheet margin frame & delicate paper grain
frameBox(14,14,932,512,'#26282b55',1)
noise(1500,'#1f21240e')
```

### O93 · Nomadland

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const drift=sm(0,5.8),dusk=sm(1.3,5.2),sitP=sm(2.4,4.2)
const camScale=1.0+.09*sm(0,5.6)
const panX=-28+drift*56

// Grey-violet toned pastel paper base (#7d7079)
bg('#7d7079')

// Soft-blended magic-hour sky drifting from gold (#f6cf7a) -> rose (#c9738a) -> violet (#4b3f78) -> dusk blue (#2b2d5c)
const lerpHex=(a,b,k)=>{
 const pa=[parseInt(a.slice(1,3),16),parseInt(a.slice(3,5),16),parseInt(a.slice(5,7),16)]
 const pb=[parseInt(b.slice(1,3),16),parseInt(b.slice(3,5),16),parseInt(b.slice(5,7),16)]
 return `rgb(${Math.round(pa[0]+(pb[0]-pa[0])*k)},${Math.round(pa[1]+(pb[1]-pa[1])*k)},${Math.round(pa[2]+(pb[2]-pa[2])*k)})`
}
const topSky=lerpHex('#594c82','#2b2d5c',dusk)
const midSky=lerpHex('#a46888','#4b3f78',dusk)
const lowSky=lerpHex('#e59482','#c9738a',dusk)
const horSky=lerpHex('#f6cf7a','#e5a46c',dusk)

c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-480-panX,-270)

const horY=272
const skyG=c.createLinearGradient(0,0,0,horY+8)
skyG.addColorStop(0,topSky);skyG.addColorStop(.42,midSky)
skyG.addColorStop(.76,lowSky);skyG.addColorStop(1,horSky)
box(-140,-40,1240,horY+48,skyG)

const hexA=(hex,a)=>hex+Math.round(clamp(a)*255).toString(16).padStart(2,'0')
// Soft golden magic-hour glow along the long mid-frame horizon (sinking gradually as twilight deepens)
const sunX=640-drift*16,sunY=258+dusk*28
shade(sunX,sunY,240,hexA('#f6cf7a',.52-.24*dusk))
shade(sunX,sunY,110,hexA('#ffe8a8',.44-.22*dusk))

// Subtle twilight stars emerging in high dusk sky during Beat 3
if(dusk>.35){
 c.save();c.globalAlpha=(dusk-.35)*1.1
 for(let i=0;i<26;i++){
  dot(-40+rand(i*13)*1040,14+rand(i*7)*118,.8+rand(i)*1.1,'#fff4dc')
 }
 c.restore()
}

// Long thin horizontal pastel cloud bands rubbed softly across sky
for(let i=0;i<16;i++){
 const cx=-110+rand(i*5)*1120-drift*(10+i*1.4)
 const cy=36+rand(i*11)*196
 const cw=120+rand(i*17)*240,ch=5+rand(i*3)*9
 const col=cy<115?'#4b3f7858':cy<185?'#c9738a55':'#f6cf7a66'
 c.save();c.filter='blur(2px)'
 box(cx,cy,cw,ch,col,ch/2)
 c.restore()
}

// Far flat-topped Nevada mesas & desert buttes in muted violet-dusk (#4b3f78 -> #2b2d5c)
const mesaCol=lerpHex('#65537a','#353058',dusk)
const farCol=lerpHex('#524468','#2b2d5c',dusk)
path('M-160 274L-40 248L82 246L134 264L324 258L392 238L518 240L574 260L752 252L828 232L954 236L1040 264L1120 256V292H-160Z',mesaCol)
path('M-160 280Q140 264 460 276T1120 268V306H-160Z',farCol)

// Vast open desert prairie: dry-grass ochre dulled toward grey-violet paper (#7d7079)
const landG=c.createLinearGradient(0,horY,0,560)
landG.addColorStop(0,lerpHex('#87746e','#494058',dusk))
landG.addColorStop(.32,lerpHex('#947b62','#534652',dusk))
landG.addColorStop(.75,lerpHex('#7a6554','#3d3544',dusk))
landG.addColorStop(1,lerpHex('#4e4042','#282538',dusk))
box(-160,horY,1280,298,landG)

// Subtle dirt road track curving across the lower prairie
path('M-160 368Q220 338 560 342T1120 318L1120 336Q560 366 220 366T-160 404Z',lerpHex('#8a7262','#3f374a',dusk))

// Distant roadside wooden fence posts receding along the long horizon
for(let i=0;i<14;i++){
 const px=-90+i*86-drift*12
 line(px,286,px,268,'#3a324888',1.4)
}

// Mid-ground upright dry-grass pastel strokes (thinner toward horizon, ±15% value variance)
for(let i=0;i<360;i++){
 const gx=-110+rand(i*7)*1180
 const depth=rand(i*13)
 const gy=286+depth*130
 const len=7+depth*12
 const sway=sin(time*1.6+i*.4)*(1.2+depth*1.8)
 const bright=rand(i*19)
 const col=bright>.68?'#c7a47455':bright>.32?'#8f786852':'#3d354d58'
 line(gx,gy,gx+sway,gy-len,col,1.4+depth*.9)
}

// HERO MID-SIZED LONE WHITE NOMAD VAN ("Vanguard") with open side door, warm interior light & soft diagonal pastel hatching
const vanArr=ease(phase(0,1.75))
const vanX=226+vanArr*132
const vanY=358+sin(time*5)*(1-vanArr)*.8
const lampGlow=.35+.65*dusk
local(vanX,vanY,0,()=>{
 // Soft dusk-blue pastel ground shadow (#2b2d5c)
 c.beginPath();c.ellipse(0,12,102,13,0,0,pi*2);c.fillStyle='#2b2d5c88';c.fill()
 // Warm headlight cone brightening gently as twilight deepens
 c.save();c.globalAlpha=.28*lampGlow
 path('M88 -16L255 -34L255 18L88 -2Z','#ffde8a')
 c.restore()

 // White Econoline camper van body with broken soft pastel edges
 path('M-88 4V-58Q-88 -70 -74 -70H34L66 -38L88 -28V4Z',lerpHex('#ded5cc','#a89ea8',dusk*.7))
 // Roof luggage rack & spare solar box
 box(-66,-77,78,6,'#524858',1);line(-58,-70,-58,-76,'#3a3242',2);line(4,-70,4,-76,'#3a3242',2)
 // Warm sunlit / twilight rose-ochre roof highlight
 path('M-74 -70H34L54 -50H-84Q-84 -68 -74 -70Z',lerpHex('#f2d7b6','#c48b94',dusk*.65))
 // Soft diagonal pastel hatching over van side panel (broken edges, never sharp vector!)
 c.save();c.beginPath();c.rect(-86,-66,170,68);c.clip()
 for(let h=-6;h<18;h++)line(-90+h*14,-70,-116+h*14,10,'#4b3f7822',3.2)
 c.restore()
 // Iconic side accent stripe
 line(-85,-22,85,-22,'#8d6668',3.4)
 // Open side sliding doorway glowing warm amber as night falls!
 box(-26,-54,44,54,'#332838',2)
 const doorG=c.createRadialGradient(-4,-28,4,-4,-28,42)
 doorG.addColorStop(0,`rgba(255,224,142,${(.55+.42*lampGlow).toFixed(2)})`)
 doorG.addColorStop(1,`rgba(235,146,74,${(.15+.3*lampGlow).toFixed(2)})`)
 box(-24,-52,40,50,doorG,1)
 // Warm light spill pooling onto dry grass outside open van door
 shade(-4,12,72,hexA('#ffcc70',.16+.28*lampGlow))
 // Rear window & windshield
 box(-72,-54,32,20,'#48405a',2)
 path('M36 -63L64 -38H36Z','#463e58')
 // Headlight, ruby taillight & dusty tires
 dot(86,-12,4,'#fff2b8');dot(-86,-14,3.2,'#c95246')
 for(const wx of [-54,54]){
  dot(wx,4,16,'#262230');dot(wx,4,7.5,'#9e959c')
 }
})

// Striped camp blanket, glowing warm camp lantern & lone Nomad figure (Fern) walking to sit facing the horizon!
const campX=542,campY=378
// Warm glowing camp lantern beside the striped blanket
shade(campX+42,campY-8,86,hexA('#ffce70',.22+.48*lampGlow))
shade(campX+42,campY-8,28,hexA('#fff2bc',.45+.5*lampGlow))
box(campX+36,campY-16,12,18,'#423640',2);box(campX+38,campY-13,8,10,'#fff0a8',1)

// Striped wool camp blanket on the prairie grass
path(`M${campX-46} ${campY+10}L${campX-24} ${campY-8}L${campX+36} ${campY-4}L${campX+24} ${campY+16}Z`,'#8c534e')
for(let st=0;st<4;st++){
 line(campX-34+st*16,campY+10,campX-16+st*16,campY-6,st%2?'#e0b878':'#3d4e66',3.2)
}

// Lone figure (Fern) slowly walking from the open van doorway to sit quietly on the blanket gazing at the horizon
const walkP=sm(1.1,2.75)
const fx=366+walkP*170,fy=368+walkP*8
const stepBob=walkP<1&&walkP>0?Math.abs(sin(time*7))*2.5:0
local(fx,fy-stepBob,0,()=>{
 // Soft dusk shadow
 c.beginPath();c.ellipse(0,8,16,5,0,0,pi*2);c.fillStyle='#2b2d5c77';c.fill()
 if(sitP<.5){
  // Walking silhouette in warm parka
  const sw=sin(time*7)*(1-sitP*2)
  line(-3,-14,-4+sw*6,6,'#2f2b40',4.5);line(3,-14,4-sw*6,6,'#2f2b40',4.5)
  path('M-11 -36Q0 -42 11 -36L13 -12H-13Z','#494256')
  dot(0,-45,8,'#3a3244')
 }else{
  // Seated quietly on blanket facing the vast horizon, warm lantern rim on back/shoulder
  path('M-13 4Q-14 -24 -2 -30Q12 -28 14 -6L22 5H-13Z','#3f3950')
  dot(-1,-37,8,'#352f44')
  // Warm golden rim-light from camp lantern
  path('M4 -30Q12 -24 14 -6','#f6cf7a88',2.2)
 }
})

// Dense foreground upright dry-grass pastel strokes (1/400 width ~2.4px, 1/40 length ~24px, ±15% value!)
for(let i=0;i<540;i++){
 const gx=-120+rand(i*5)*1200
 const gy=406+rand(i*11)*148
 const len=16+rand(i*17)*22
 const sway=sin(time*1.8+i*.35)*3.4
 const v=rand(i*23)
 const col=v>.72?lerpHex('#d6b27c','#8c7572',dusk):v>.36?lerpHex('#9c8164','#5c4e5c',dusk):lerpHex('#52444d','#2b283f',dusk)
 line(gx,gy,gx+sway,gy-len,col,2.1+rand(i)*1.1)
}

c.restore() // end gentle pan/push-in

// Universal grey-violet toned paper tooth speckle (±8% brightness everywhere!)
for(let k=0;k<3600;k++){
 const sx=rand(k*7)*960,sy=rand(k*13)*540
 box(sx,sy,1.6,1.6,k%2?'#fff2e219':'#231b2c1a')
}
```

### O94 · CODA

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const pushIn=sm(.2,1.95),panRight=sm(1.9,3.85),pullBack=sm(3.85,5.25)
const camScale=.96+.44*pushIn-.38*pullBack
const camX=480+(-78*pushIn+158*panRight)*(1-pullBack)
const camY=270+(10*pushIn-8*panRight)*(1-pullBack)

// Warm dark New England oak workbench planks with woodgrain & directional tabletop lighting
bg(grad('#573520','#2e1a0e',540))
for(let i=0;i<15;i++){
 const y=i*38
 line(0,y,960,y+2,'#1d0f0777',2.4)
 for(let j=0;j<5;j++){
  const gx=rand(i*13+j)*760
  line(gx,y+10+j*4,gx+160+rand(i+j)*140,y+11+j*4,'#7a4d302a',1.3)
 }
}
shade(480,220,460,'#d4a2621e')

// Smooth tabletop push-in -> scrimshaw pan -> full tooth settle
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-camX,-camY)

// Tabletop Prop 1 (upper-right): Faceted glass India-ink bottle with cork & brass-nib engraving stylus
local(842,96,.08,()=>{
 c.save();c.shadowColor='#120804cc';c.shadowBlur=16;c.shadowOffsetY=9
 path('M-28 24L-34 -12L-16 -24H16L34 -12L28 24Z','#181514');c.restore()
 path('M-24 20L-28 -10L-14 -20H14L28 -10L24 20Z','#2b2522')
 path('M-20 -10L-12 -18H12L20 -10Z','#59514a66')
 box(-11,-36,22,14,'#8f6742',2);frameBox(-11,-36,22,14,'#24160c',1.4)
 box(-14,-4,28,16,'#efe2c0',1);text('INK',0,7,8.5,'#17110c','Georgia',700)
})
// Steel-tipped scrimshaw scribe needle resting diagonally on oak table
local(798,468,-.18,()=>{
 c.save();c.shadowColor='#120804aa';c.shadowBlur=10;c.shadowOffsetY=6
 box(-86,-5,126,10,'#3b2314',4);c.restore()
 box(40,-4,14,8,'#c8a04b',1);path('M54 -3L88 0L54 3Z','#cfd4d6')
})

// Tabletop Prop 2 (lower-left): 19th-century sailor's wood-handle folding jackknife
local(124,462,.16,()=>{
 c.save();c.shadowColor='#120804cc';c.shadowBlur=14;c.shadowOffsetY=8
 path('M-74 -12Q0 -20 74 -8Q78 10 66 16Q-6 22 -74 10Q-80 -2 -74 -12Z','#6e3f24');c.restore()
 path('M-74 -12Q-52 -16 -46 -14V14Q-56 14 -74 10Z','#b59454')
 path('M50 -11Q66 -10 74 -8Q78 10 66 16Q56 17 48 16Z','#b59454')
 for(const rx of [-24,4,30])dot(rx,2,2.6,'#d9ba72')
 // Partially open gleaming steel blade
 path('M58 -10L114 -28Q108 -10 66 -2Z','#b8c0c4');path('M58 -10L114 -28','#ffffff88',1.2)
})

// HERO OBJECT: Broad, flat-sided polished sperm-whale tooth (~85% width x ~68% height, NEVER a slim horn!)
local(480,276,0,()=>{
 const toothD='M-388 12Q-396 -116 -248 -144Q-42 -176 174 -138Q316 -106 404 -18Q314 114 146 146Q-84 182 -268 136Q-382 106 -388 12Z'
 c.save();c.shadowColor='#100703dd';c.shadowBlur=34;c.shadowOffsetY=18
 path(toothD,'#e8d5ad');c.restore()

 c.save();c.clip(new Path2D(toothD))
 // Warm ivory enamel gradient with honey-amber tip on right & shaded cylindrical edges
 const ivG=c.createLinearGradient(-390,-150,390,150)
 ivG.addColorStop(0,'#cdb382');ivG.addColorStop(.16,'#f6ebd0');ivG.addColorStop(.52,'#fbf2dc')
 ivG.addColorStop(.82,'#ebd29d');ivG.addColorStop(1,'#c6934c')
 box(-410,-190,830,380,ivG)
 // Edge curvature shading top & bottom (3D tooth roundness without warping artwork)
 const edgeV=c.createLinearGradient(0,-172,0,172)
 edgeV.addColorStop(0,'rgba(78,52,24,.32)');edgeV.addColorStop(.16,'rgba(78,52,24,0)')
 edgeV.addColorStop(.82,'rgba(78,52,24,0)');edgeV.addColorStop(1,'rgba(64,40,16,.38)')
 box(-410,-190,830,380,edgeV)

 // Hollow beveled tooth root cavity on the far-left base
 path('M-388 12Q-372 -62 -334 -88Q-318 10 -336 96Q-372 74 -388 12Z','#9e8254')
 path('M-376 12Q-364 -44 -342 -64Q-332 10 -344 72Q-366 56 -376 12Z','#594326')

 // Natural faint growth rings & fine polishing scratches across ivory
 for(let k=0;k<9;k++){
  path(`M${-320+k*24} -158Q${-292+k*24} 8 ${-322+k*24} 162`,'#9c7d4e2a',1.4)
 }
 for(let s=0;s<36;s++){
  const sx=-340+rand(s*7)*700,sy=-140+rand(s*11)*280
  line(sx,sy,sx+24+rand(s)*38,sy+(rand(s+3)-.5)*14,'#82653b1e',.75)
 }

 // ==================== SCRIMSHAW NEEDLE-ENGRAVED FOLK COMPOSITION (#17110c ink) ====================
 const inkC='#17110c'
 // Folk twisted rope border framing the broad ivory face
 const ropeD='M-304 6Q-296 -112 -184 -128Q24 -152 214 -116Q312 -86 346 -12Q296 92 152 122Q-76 152 -224 114Q-304 88 -304 6Z'
 path(ropeD,inkC,1.5)
 c.save();c.setLineDash([5,4]);path(ropeD,'#3d2f22',3.2);c.restore()

 // Light fine horizontal needle sky hatching (upper ~35% of tooth)
 for(let y=-124;y<=18;y+=5.2){
  const span=280-Math.abs(y+40)*.75
  line(-span,y,span+36,y,'#17110c2a',.75)
 }

 // Folk rayed nautical sun in upper-left/mid sky with small warm yellow #e9b526 touch
 local(-186,-72,0,()=>{
  dot(0,0,17,'#e9b52688');ring(0,0,17,inkC,1.5)
  for(let r=0;r<16;r++){
   const a=r*pi/8+time*.08
   line(cos(a)*20,sin(a)*20,cos(a)*(r%2?38:29),sin(a)*(r%2?38:29),inkC,1.1)
  }
 })

 // Distant engraved Gloucester harbor headland & lighthouse on far-left horizon
 path('M-304 28L-268 4L-218 14L-172 28Z','#17110c1c');path('M-304 28L-268 4L-218 14L-172 28',inkC,1.4)
 for(let hx=-296;hx<-182;hx+=5)line(hx,28,hx+8,12,inkC,.8)
 // Tiny lighthouse tower
 box(-252,-20,9,28,'#f6ebd0');frameBox(-252,-20,9,28,inkC,1.2)
 path('M-254 -20L-247.5 -28L-241 -20Z','#9a2a22')

 // Dense rows of rhythmic stylized animated scrimshaw ocean swells (#17110c + maritime blue #2b4a78 touches!)
 for(let row=0;row<9;row++){
  const wy=24+row*12.5
  c.beginPath()
  for(let x=-306;x<=334;x+=6){
   const y=wy+sin(x*.048-time*2.2+row*1.15)*4.6+cos(x*.092+time*1.4+row)*1.6
   if(x===-306)c.moveTo(x,y);else c.lineTo(x,y)
  }
  c.strokeStyle=row%3===1?'#2b4a78aa':inkC
  c.lineWidth=row%2?1.45:1.05;c.stroke()
  // Fine stipple dots in wave troughs
  for(let sx=-260+row*14;sx<290;sx+=34){
   dot(sx,wy+4,0.85,inkC)
  }
 }

 // HERO GLOUCESTER FISHING TRAWLER (~1/3 tooth height!) rocking gently on the carved swells
 const boatBob=sin(time*2.4)*3.2,boatPitch=sin(time*2.0)*.026
 local(-18,36+boatBob,boatPitch,()=>{
  // Engraved hull silhouette with swelling ink outline, needle cross-hatching & small red #9a2a22 waterline touch
  const hullD='M-158 -16H168L132 30H-126Z'
  path(hullD,'#f4e6c4')
  path('M-154 -14H164L156 -2H-146Z','#9a2a22bb')
  path(hullD,inkC,2.2)
  // Dense scrimshaw needle hatching on lower hull
  for(let hx=-134;hx<142;hx+=5.5){
   line(hx,-2,hx-9,28,inkC,.95)
   if(hx%11===0)line(hx-4,8,hx+10,20,'#17110c77',.75)
  }
  // Wheelhouse cabin on stern-left with blue #2b4a78 accent panel
  box(-118,-72,74,56,'#f6ebd2');box(-118,-36,74,20,'#2b4a7866')
  frameBox(-118,-72,74,56,inkC,1.9)
  for(const wx of [-108,-78]){box(wx,-62,20,20,'#faf2de');frameBox(wx,-62,20,20,inkC,1.3)}
  // Tall wooden mast, boom derrick & rigging shrouds
  line(-12,-124,-12,-16,inkC,2.8);line(-12,-108,82,-52,inkC,1.9)
  line(-12,-118,-108,-72,inkC,1.1);line(-12,-116,138,-16,inkC,1.1)
  // Hauling fishing net bursting with cross-hatched diamond mesh
  path('M-22 -16Q18 -64 62 -16Q28 12 -22 -16Z','#17110c1a')
  path('M-22 -16Q18 -64 62 -16',inkC,1.6)
  for(let n=0;n<7;n++){
   line(-14+n*11,-16,-2+n*9,-46,inkC,.85)
   line(-18+n*11,-24,8+n*8,-14,inkC,.85)
  }

  // Father Frank & brother Leo mid-deck hauling net; Frank flashes the iconic ASL "I Love You" hand-sign with subtle visual wave ripples!
  for(const [fx,blueShirt] of [[-24,true],[8,false]]){
   local(fx,-16,0,()=>{
    path('M-9 0L-11 -32Q0 -38 11 -32L9 0Z',blueShirt?'#2b4a7899':'#17110c33')
    path('M-9 0L-11 -32Q0 -38 11 -32L9 0Z',inkC,1.5)
    dot(0,-42,8,'#f5e8c8');ring(0,-42,8,inkC,1.6)
    path('M-9 -45Q0 -54 9 -45Z',inkC) // Beanie cap
    if(blueShirt){
     // Raised arm signing "I Love You" + quiet engraved concentric hand-sign ripple arcs
     line(8,-26,22,-46,inkC,2.2)
     line(22,-46,19,-54,inkC,1.3);line(22,-46,24,-55,inkC,1.3);line(22,-46,29,-49,inkC,1.3)
     for(let r=0;r<3;r++){
      const rr=((time*24+r*12)%36)+8,ra=clamp(1-rr/44)*.65
      c.save();c.globalAlpha=ra;ring(23,-50,rr,'#2b4a78',1.2,-pi*.85,pi*.15);c.restore()
     }
    }
   })
  }

  // HERO RUBY standing on bow fish-crate in bright yellow waterproof fisherman's hat & slicker (#e9b526), singing!
  local(112,-16,0,()=>{
   // Wooden fish crate
   box(-14,-16,28,16,'#d9be8c');frameBox(-14,-16,28,16,inkC,1.4)
   line(-14,-8,14,-8,inkC,1)
   // Ruby figure (hero sized & brightly colored in yellow oilskin slicker #e9b526!)
   path('M-13 -16L-16 -58Q0 -66 16 -58L13 -16Z','#e9b526')
   path('M-13 -16L-16 -58Q0 -66 16 -58L13 -16Z',inkC,1.8)
   for(let h=-10;h<12;h+=4)line(h,-54,h-3,-18,'#17110c44',.8)
   dot(0,-70,9.5,'#f7ebd0');ring(0,-70,9.5,inkC,1.6)
   // Iconic yellow sou'wester waterproof fisherman's hat
   path('M-15 -73Q0 -90 14 -74L20 -68Q0 -72 -18 -68Z','#e9b526')
   path('M-15 -73Q0 -90 14 -74L20 -68Q0 -72 -18 -68Z',inkC,1.6)
   // Upraised singing arm releasing a flowing 5-line engraved musical staff & notes!
   line(11,-50,30,-68,inkC,2.4)
   const staffP=sm(1.6,4.2)
   if(staffP>.02){
    c.save();c.globalAlpha=staffP
    for(let sl=0;sl<5;sl++){
     c.beginPath()
     for(let sx=0;sx<=136*staffP;sx+=6){
      const sy=-66+sl*4.2-sx*.32+sin(sx*.08-time*3.5)*5.5
      if(sx===0)c.moveTo(32+sx,sy);else c.lineTo(32+sx,sy)
     }
     c.strokeStyle='#17110c99';c.lineWidth=.95;c.stroke()
    }
    // Floating engraved eighth & quarter notes dancing along the staff
    for(let n=0;n<5;n++){
     const f=((time*.45+n*.2)%1)*staffP
     const nx=38+f*118,ny=-62-f*38+sin(f*8-time*3.5)*5.5+(n%3)*4
     dot(nx,ny,3.2,inkC);line(nx+2.8,ny,nx+2.8,ny-13,inkC,1.3)
     if(n%2===0)line(nx+2.8,ny-13,nx+9,ny-10,inkC,1.3)
    }
    c.restore()
   }
  })
 })

 // Engraved soaring New England sea gulls
 for(let g=0;g<4;g++){
  const gx=-95+g*92+sin(time*1.3+g*1.8)*14,gy=-84+g*12+cos(time*1.7+g)*4
  path(`M${gx-13} ${gy}Q${gx-5} ${gy-9} ${gx} ${gy}Q${gx+5} ${gy-9} ${gx+13} ${gy}`,inkC,1.6)
 }

 // Folk ribbon motto banner along lower ivory curve ("GLOUCESTER · MASS.")
 path('M-136 108Q-10 128 118 108L110 128Q-10 146 -128 128Z','#f5e8c8')
 path('M-136 108Q-10 128 118 108L110 128Q-10 146 -128 128Z',inkC,1.4)
 text('GLOUCESTER  ·  MASS.',-8,125,10.5,inkC,'Georgia',700)

 // Crisp single curved window specular reflection streak across the polished whale tooth enamel
 c.save();c.globalAlpha=.24
 path('M-268 -108Q14 -148 278 -86Q244 -70 16 -122Q-234 -88 -268 -108Z','#ffffff')
 c.restore()

 c.restore() // end tooth clip
 path(toothD,'#5e462688',2)
})

c.restore() // end tabletop camera transform
noise(1800,'#24140814')
```

### O95 · Everything Everywhere All at Once

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
// 4 distinct multiverse chapters across 0–6s:
// [0] 0.00–1.72s: Cold green fluorescent IRS office (QA 0.8s!)
// [1] 1.72–2.88s: Candy-pink Hot-Dog-Finger grand piano studio (QA 2.3s!)
// [2] 2.88–3.52s: Silent desert canyon with two googly-eye rocks
// [3] 3.52–6.00s: Everything Bagel black-hole vortex (QA 3.8s!) -> Giant Rainbow Googly-Eye Mandala Ring bloom (QA 4.6s & 5.6s!)
const k=time<1.72?0:time<2.88?1:time<3.52?2:3
const segT=k===0?time:k===1?time-1.72:k===2?time-2.88:time-3.52

// Eye-zoom & RGB-split jump flash pulses around each universe cut (1.72s, 2.88s, 3.52s)
const jumpPulse=Math.max(
 Math.exp(-Math.pow((time-1.72)/.16,2)),
 Math.exp(-Math.pow((time-2.88)/.14,2)),
 Math.exp(-Math.pow((time-3.52)/.16,2))
)

// Reusable crisp googly-eye sticker renderer
const drawEye=(x,y,r,ang)=>{
 c.save();c.shadowColor='#00000077';c.shadowBlur=r*.38
 dot(x,y,r,'#fafbfd');ring(x,y,r,'#18181c',Math.max(1.4,r*.07));c.restore()
 const px=cos(ang)*r*.34,py=sin(ang)*r*.34
 dot(x+px,y+py,r*.47,'#111116')
 dot(x+px-r*.16,y+py-r*.16,r*.14,'#ffffffdd')
}

// ==================== UNIVERSE 0: COLD GREEN FLUORESCENT IRS AUDIT OFFICE (0.0–1.72s) ====================
if(k===0){
 const push=sm(0,1.62)
 const sc=1+.38*push+jumpPulse*.85
 local(480,270,0,()=>{
  c.scale(sc,sc)
  bg('#122620')
  // Perspective office ceiling grid & buzzing cold-green fluorescent tubes
  for(let i=-6;i<=6;i++){
   line(0,-24,i*170,-280,'#459c7e38',1.4)
   line(0,28,i*180,290,'#275c4b44',1.4)
  }
  for(let r=1;r<=5;r++){
   const y=-36-r*40,w=r*128
   box(-w/2,y,w,9,'#d4ffe8aa',2);shade(0,y+4,w*.5,'#6ef2b824')
  }
  // Dense steel filing cabinets, cubicle partitions & overflowing desks
  for(const sx of [-380,-250,150,280]){
   box(sx,-72,96,216,'#213b33',2);frameBox(sx,-72,96,216,'#0d1e19',2)
   for(let d=0;d<4;d++){
    box(sx+8,-58+d*50,80,38,'#2c4c42',1);box(sx+38,-42+d*50,20,5,'#a3c4b7',1)
   }
  }
  // Auditor steel desk & towering stacks of tax receipts
  box(-168,62,336,124,'#29443c',3);frameBox(-168,62,336,124,'#12241e',2)
  for(let s=0;s<9;s++){
   box(-148+s*34,42-rand(s*5)*32,26,38+rand(s*3)*24,'#e3ebe0',1)
  }
  // Swirling blizzard of flying IRS Form 1040 receipts
  for(let i=0;i<26;i++){
   const ang=i*.58+time*2.1,rad=92+rand(i*5)*290
   local(rad*cos(ang),rad*sin(ang)*.64,ang+time,()=>{
    box(-18,-23,36,46,'#eef4ebdd',1)
    line(-11,-11,11,-11,'#294a3d',1.5);line(-11,-1,9,-1,'#294a3d',1.3);box(-11,8,20,7,'#c9382e88')
   })
  }
  // Central Evelyn silhouette in red-plaid vest & waist fanny pack with BIG googly eye on forehead!
  path('M-64 164L-54 46Q0 28 54 46L64 164Z','#7a302d')
  box(-38,94,76,22,'#24282b',8) // Fanny pack
  dot(0,-6,46,'#e2b99b')
  path('M-48 -14Q-42 -68 0 -64Q44 -68 48 -14Q24 -44 -48 -14Z','#19181b')
  // Signature googly-eye sticker centered on forehead (~1/10+ frame height, pulling camera in!)
  drawEye(0,-14,24+push*12,time*4.5)
 })
}

// ==================== UNIVERSE 1: CANDY-PINK HOT-DOG-FINGER PIANO STUDIO (1.72–2.88s) ====================
else if(k===1){
 const sc=1+.16*ease(segT/1.15)+jumpPulse*.7
 local(480,270,0,()=>{
  c.scale(sc,sc)
  // Candy-pink studio sweep with hot pink & electric cyan commercial rim lights!
  bg(grad('#f58cb6','#d64886',540))
  shade(-320,-120,340,'#4fdcff66');shade(340,-110,340,'#ff2e8877')
  // Glossy black grand piano lid & chrome reflections
  path('M-440 -140L440 -140L390 36H-390Z','#19121c')
  path('M-380 -128H380L352 -96H-352Z','#4fdcff33')
  // Full 24-key glossy grand piano keyboard with lively animated key presses
  box(-410,32,820,174,'#140d16',8)
  for(let i=0;i<24;i++){
   const kx=-394+i*33
   const pressed=Math.floor(time*11+i*2)%6===0
   box(kx,42,29,146,pressed?'#ffe588':'#fff8f2',2)
   if(pressed)box(kx,42,29,146,'#ff4fa833',2)
   if(i%7!==2&&i%7!==6&&i<23)box(kx+19,42,19,88,'#151018',2)
  }
  // Playful glossy hot-dog fingers flopping & tapping chords on the piano keys!
  for(let f=0;f<6;f++){
   const fx=-255+f*102,fy=-28+sin(time*7+f*1.4)*26
   local(fx,fy,.18*sin(time*5+f),()=>{
    // Cyan & pink commercial rim shadow
    box(-19,-74,38,118,'#4fdcff55',18)
    box(-15,-72,30,114,'#d95c43',15)
    box(-6,-62,8,72,'#ffa88e77',4)
    // Glossy mustard squiggle on one hot-dog finger
    if(f%2===0)path('M-4 -46Q6 -34 -4 -22Q6 -10 -4 2','#f7c928',3.2)
   })
  }
  // Persistent googly-eye sticker floating at center-top preparing next jump
  drawEye(0,-138,32+ease(segT/1.1)*18,time*5.5+1)
 })
}

// ==================== UNIVERSE 2: SILENT CANYON WITH TWO GOOGLY-EYE ROCKS (2.88–3.52s) ====================
else if(k===2){
 local(480,270,0,()=>{
  c.scale(1+segT*.14,1+segT*.14)
  bg(grad('#d98d52','#f4cb8e',340))
  path('M-520 54L-280 -58L-110 8L68 -74L276 4L430 -52L520 38V290H-520Z','#a84d2d')
  path('M-520 116Q-170 68 180 108T520 82V290H-520Z','#7c3521')
  // Two iconic desert boulders wearing lively googly eyes
  ;[[-154,96,1.12],[168,112,.92]].forEach(([rx,ry,sc],i)=>{
   local(rx,ry,0,()=>{
    c.scale(sc,sc)
    path('M-68 34Q-74 -26 -18 -50Q52 -56 76 10Q78 38 46 42H-52Z','#8f7b6d')
    path('M-56 26Q-42 -22 14 -36Q50 -20 54 26Z','#ad988866')
    drawEye(-18,-6,12.5,time*3.2+i)
    drawEye(14,-6,12.5,time*3.2+i+.5)
   })
  })
  // Crisp white silent-film subtitle from the canyon scene
  text("We're all small and stupid.",0,192,24,'#ffffff','Helvetica Neue',600)
 })
}

// ==================== UNIVERSE 3: EVERYTHING BAGEL BLACK HOLE + BLOOMING RAINBOW MANDALA (3.52–6.00s) ====================
else{
 const mandP=sm(4.02,4.85) // Blooms right into the 4.6s iconic poster frame!
 const vortexPull=sm(3.52,4.35)
 bg('#05050a')

 local(480,270,0,()=>{
  // Deep cosmic gravitational-lensing rings warping around the Everything Bagel
  for(let r=1;r<=8;r++){
   const rad=112+r*38+sin(time*2.2+r)*6
   ring(0,0,rad,r%2?'#f7d9941e':'#4fdcff1c',1.8)
  }

  // Kaleidoscopic multiverse portal cards & shards spiraling into the Everything Bagel black hole!
  const shardCols=['#1fa39a','#e0478f','#f7c928','#2a6fc0','#e5322d']
  for(let i=0;i<24;i++){
   const ang=i*(pi/12)+segT*.42*(i%2?1:-1)
   const rad=(340-vortexPull*72+mandP*48)*(0.62+rand(i*5)*.58)
   local(cos(ang)*rad,sin(ang)*rad*.74,ang+segT*.5,()=>{
    const col=shardCols[i%5]
    box(-22,-15,44,30,col+'cc',3);frameBox(-22,-15,44,30,'#fff8e6aa',1.2)
    // Mini universe motif inside each swirling multiverse card (receipt lines / piano keys / rock)
    if(i%3===0){line(-14,-5,14,-5,'#fff',1.4);line(-14,3,10,3,'#fff',1.4)}
    else if(i%3===1){for(let k0=-14;k0<=10;k0+=7)box(k0,2,5,10,'#fff')}
    else dot(0,0,7,'#111')
   })
  }

  // GIANT EVERYTHING BAGEL BLACK HOLE (dense textured poppy/sesame/salt/onion ring + void event horizon!)
  const bagelR=122-mandP*16
  shade(0,0,bagelR*2.25,'#f7c92852')
  shade(0,0,bagelR*1.65,'#e0478f3c')
  ring(0,0,bagelR,'#241b14',52)
  ring(0,0,bagelR,'#4d3b28',38)
  ring(0,0,bagelR,'#755a3b',18)
  // Accretion ring of bright sesame seeds, dark poppy seeds, rock salt & toasted garlic flakes
  for(let i=0;i<96;i++){
   const ang=i*.31+segT*.68,rad=bagelR-20+rand(i*7)*40
   local(cos(ang)*rad,sin(ang)*rad,ang+rand(i)*2,()=>{
    const t0=i%4
    box(-4.8,-2.2,9.6,4.4,t0===0?'#fff4d6':t0===1?'#171310':t0===2?'#e8b35a':'#ffffffdd',2)
   })
  }
  // Event horizon pitch-black center + blazing accretion rim
  ring(0,0,bagelR-26,'#ffe9a8cc',2.8)
  dot(0,0,bagelR-27,'#020205')

  // SIGNATURE BLOOMING RAINBOW COLOR-SEGMENT MANDALA RING (~80% of frame height = radius ~212px!)
  // Palette exact from spec: #e5322d, #f7c928, #1fa39a, #2a6fc0, #e0478f studded with googly eyes & pink beads!
  if(mandP>.01){
   const mR=206*mandP
   const segCols=['#e5322d','#f7c928','#1fa39a','#2a6fc0','#e0478f']
   const segN=20
   c.save();c.rotate(segT*.24)
   // Outer scalloped rainbow ring segments
   for(let s=0;s<segN;s++){
    const a0=s*(2*pi/segN),a1=(s+1)*(2*pi/segN)
    c.beginPath();c.arc(0,0,mR,a0,a1);c.arc(0,0,mR*.76,a1,a0,true);c.closePath()
    c.fillStyle=segCols[s%5];c.fill()
    c.strokeStyle='#fff8f0aa';c.lineWidth=1.4;c.stroke()
    // Inner glowing rainbow petal scallops
    const am=(a0+a1)/2
    dot(cos(am)*mR*1.04,sin(am)*mR*1.04,10*mandP,'#ff8fc4') // Glossy pink mandala beads!
    dot(cos(am)*mR*1.04-2,sin(am)*mR*1.04-2,3*mandP,'#ffffffcc')
    // Googly eyes studded around the mandala ring!
    if(s%2===0){
     drawEye(cos(am)*mR*.88,sin(am)*mR*.88,16*mandP,time*4+s)
    }
   }
   c.restore()
  }

  // Outstretched hero silhouette at the center of the Everything Bagel / Rainbow Mandala + signature forehead googly eye!
  const heroA=clamp(.4+.6*mandP)
  c.save();c.globalAlpha=heroA
  // Arms thrown wide open in cosmic embrace
  path('M-64 8L-18 16L-16 66H16L18 16L64 8L62 -6L18 4H-18L-62 -6Z','#1b1724')
  path('M-64 8L-18 16L-16 66H16L18 16L64 8','#f7c928aa',1.8)
  dot(0,-14,22,'#e8c2a6')
  path('M-23 -18Q-20 -42 0 -40Q20 -42 23 -18Q8 -30 -23 -18Z','#141218')
  drawEye(0,-16,14+mandP*4,time*3.2)
  c.restore()
 })
}

// RGB chromatic separation & white transition flash during universe jumps!
if(jumpPulse>.04){
 c.save();c.globalCompositeOperation='screen'
 c.globalAlpha=jumpPulse*.55
 ring(480-18*jumpPulse,270,120+jumpPulse*180,'#ff2e4c',16)
 ring(480+18*jumpPulse,270,120+jumpPulse*180,'#2ef2ff',16)
 ring(480,270,95+jumpPulse*140,'#f7c928',10)
 c.fillStyle=`rgba(255,252,245,${(jumpPulse*.72).toFixed(2)})`;c.fillRect(0,0,960,540)
 c.restore()
}
```

### O96 · Oppenheimer

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const {BoxGeometry:BG,CylinderGeometry:CG,PlaneGeometry:PG,SphereGeometry:SG,TorusGeometry:TG,IcosahedronGeometry:IG,MeshStandardMaterial:SM,MeshBasicMaterial:BM}=T
scene.background=new T.Color(0x162038)
scene.fog=new T.FogExp2(0x19233b,.018)
key.color.setHex(0xffbe72);key.intensity=1.0;key.position.set(0,5,-4)
scene.children.forEach(ch=>{if(ch.isHemisphereLight){ch.color.setHex(0x2a3654);ch.groundColor.setHex(0x16120e);ch.intensity=.95}})

const textures=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
function rep(map,rx,ry){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,ry);return map}

// 1. Pre-dawn New Mexico desert floor + straight Trinity test road (#16120e dark earth catching warm #ffd8a0 glow!)
const desertTex=rep(surface(512,512,(p,w,h)=>{
 p.fillStyle='#1b1511';p.fillRect(0,0,w,h)
 for(let i=0;i<14000;i++){
  p.fillStyle=i%3===0?'#34261c44':i%2?'#0f0c0955':'#523b2826'
  p.fillRect(rand(i*5)*w,rand(i*11)*h,4,3)
 }
 // Desert asphalt access road running down center
 p.fillStyle='#24201f';p.fillRect(210,0,92,h)
 p.fillStyle='#6e5c4288';p.fillRect(254,0,4,h)
}),1,6)

// 2. High-contrast Berlyn Brixner turbulent orange-gold plasma fireball billow texture (white-gold core, #ff9a50 billows, <15% thin dark smoke veins!)
const fireTex=surface(512,512,(p,w,h)=>{
 const bgG=p.createRadialGradient(256,256,12,256,256,256)
 bgG.addColorStop(0,'#fffce0');bgG.addColorStop(.32,'#ffd16e');bgG.addColorStop(.72,'#ff8c38');bgG.addColorStop(1,'#b83a0c')
 p.fillStyle=bgG;p.fillRect(0,0,w,h)
 // Billowing cellular fire clouds
 for(let i=0;i<75;i++){
  const x=rand(i*7)*w,y=rand(i*13)*h,r=22+rand(i*5)*48
  const g=p.createRadialGradient(x,y,2,x,y,r)
  g.addColorStop(0,i%3===0?'rgba(255,250,214,.75)':'rgba(255,154,80,.68)')
  g.addColorStop(.7,'rgba(218,74,16,.38)');g.addColorStop(1,'rgba(120,30,6,0)')
  p.fillStyle=g;p.beginPath();p.arc(x,y,r,0,pi*2);p.fill()
 }
 // Thin dark charcoal veins (<12% area — NEVER smoke-shrouded!)
 p.strokeStyle='rgba(36,16,8,0.42)';p.lineWidth=2.6
 for(let i=0;i<22;i++){
  const x=rand(i*19)*w,y=rand(i*23)*h
  p.beginPath();p.arc(x,y,18+rand(i)*26,0,pi*1.3);p.stroke()
 }
})

// 3. Pre-dawn New Mexico sky backdrop with cloud undersides that ignite warm gold (#ffd8a0) during detonation!
const skyTex=surface(1024,512,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#11192e');g.addColorStop(.52,'#2a3654');g.addColorStop(.86,'#383344');g.addColorStop(1,'#1c1614')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 for(let i=0;i<28;i++){
  const x=rand(i*7)*w,y=60+rand(i*11)*260,rw=90+rand(i*5)*180,rh=14+rand(i*3)*24
  const cg=p.createRadialGradient(x,y+rh*.4,4,x,y,rw)
  cg.addColorStop(0,'rgba(255,216,160,.26)');cg.addColorStop(.5,'rgba(82,78,106,.22)');cg.addColorStop(1,'rgba(24,32,54,0)')
  p.fillStyle=cg;p.beginPath();p.ellipse(x,y,rw,rh,0,0,pi*2);p.fill()
 }
})

// Desert ground plane + distant mesa silhouettes + pre-dawn sky backdrop
const groundMat=new SM({map:desertTex,roughness:.92,metalness:.04})
const ground=new T.Mesh(new PG(160,160),groundMat);ground.rotation.x=-pi/2;ground.position.set(0,-2.6,-12);group.add(ground)
const skyBack=new T.Mesh(new PG(140,64),new BM({map:skyTex}));skyBack.position.set(0,16,-48);group.add(skyBack)
// Distant dark mountain ridge silhouettes along horizon
for(let i=0;i<11;i++){
 const m=new T.Mesh(new T.ConeGeometry(8+rand(i*5)*7,3.2+rand(i*7)*3.8,5),new SM({color:0x131620,roughness:.95}))
 m.scale.set(2.2,1,.6);m.position.set(-44+i*9,-1.2,-34-rand(i)*6);group.add(m)
}

const put=(par,geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);par.add(m);return m}
// 100-foot Trinity Steel Shot-Tower Lattice at ground zero (visible in Beat 1 before vaporization!)
const towerG=new T.Group();towerG.position.set(0,-2.6,-6.5);group.add(towerG)
const steelMat=new SM({color:0x364256,roughness:.6,metalness:.55})
for(const sx of [-.55,.55])for(const sz of [-.55,.55]){
 const leg=put(towerG,new CG(.045,.075,5.8,6),steelMat,sx*.75,2.9,sz*.75)
 leg.rotation.z=sx*.09;leg.rotation.x=-sz*.09
}
for(let lv=1;lv<=5;lv++){
 const w=1.18-lv*.12
 put(towerG,new BG(w,.04,.04),steelMat,0,lv*1.02,w/2)
 put(towerG,new BG(w,.04,.04),steelMat,0,lv*1.02,-w/2)
}
put(towerG,new BG(1.05,.92,1.05),new SM({color:0x545d6b,roughness:.5}),0,6.15,0)
const beacon=put(towerG,new SG(.12,10,8),new BM({color:0xff3c28}),0,6.8,0)

// Quantum Fission Vision Rings (glowing golden-amber & incandescent core rings around Trinity shot-tower!)
const orbits=[]
const orbGroup=new T.Group();orbGroup.position.set(0,2.4,-6.5);group.add(orbGroup)
const qCore=put(orbGroup,new SG(.48,16,12),new SM({color:0xfff2b8,emissive:0xffa638,emissiveIntensity:3.4}),0,0,0)
const towerSpot=new T.PointLight(0xffb654,18,22);towerSpot.position.set(0,2.4,-4.5);scene.add(towerSpot)
for(let i=0;i<5;i++){
 const og=new T.Group()
 const r=2.1+i*.62
 const ringM=new T.Mesh(new TG(r,.036,8,64),new SM({color:0xffd478,emissive:i%2?0xff9428:0xffd86b,emissiveIntensity:3.2,transparent:true,opacity:.86}))
 og.add(ringM)
 const eDot=new T.Mesh(new SG(.12,10,8),new BM({color:0xfff6d2}));eDot.position.x=r;og.add(eDot)
 og.rotation.set(.45+i*.52,i*.72,.28*i);orbGroup.add(og);orbits.push(og)
}

// MASSIVE TRINITY PARTICLE FIREBALL EVENT (white-gold core + 480 turbulent textured orange-gold billow clusters + fiery stem + dust shockwave!)
const fireGroup=new T.Group();fireGroup.position.set(0,-1.8,-6.5);group.add(fireGroup)
const fireLight=new T.PointLight(0xff9c3e,18,65);fireLight.position.set(0,2.4,-4.5);scene.add(fireLight)
const groundGlow=new T.PointLight(0xffd8a0,12,48);groundGlow.position.set(0,1.2,2.5);scene.add(groundGlow)

// Overexposed white-gold core + textured billowing incandescent inner dome
const core=new T.Mesh(new SG(1.15,24,18),new BM({color:0xfffbe2}))
core.position.set(0,2.2,0);fireGroup.add(core)
const domeMat=new SM({map:fireTex,emissiveMap:fireTex,emissive:0xffa042,emissiveIntensity:2.2,roughness:.55})
const dome=new T.Mesh(new SG(2.4,28,22),domeMat);dome.position.set(0,2.6,0);fireGroup.add(dome)

// 480 instanced billowing textured orange-gold fireball cells + rolling toroid + dusty stem
const pCount=480
const pGeo=new IG(.38,1)
const pMat=new SM({map:fireTex,emissiveMap:fireTex,emissive:0xff8b2c,emissiveIntensity:2.1,roughness:.62})
const pInst=new T.InstancedMesh(pGeo,pMat,pCount);fireGroup.add(pInst)
const pData=[]
for(let i=0;i<pCount;i++){
 const th=rand(i*5)*pi*2,ph=Math.acos(2*rand(i*9)-1)
 const stem=i<85,toroid=!stem&&i<220
 const r0=stem?(.45+rand(i*13)*.95):toroid?(2.2+rand(i*13)*2.1):(.8+rand(i*13)*3.0)
 const sc=.48+rand(i*17)*1.45
 const cPick=i%7===0?0xfff6c2:i%6===0?0x3a1e12:i%2===0?0xff9a50:0xe85a16
 pInst.setColorAt(i,new T.Color(cPick))
 pData.push({th,ph,r0,sc,sp:.28+rand(i*23)*.65,stem,toroid,hSeed:rand(i*31)})
}
pInst.instanceColor.needsUpdate=true

// Sweeping ground dust wall / shockwave ring racing outward across the desert
const shock=new T.Mesh(new TG(2.2,.26,10,64),new SM({color:0xffc67a,emissive:0xff9838,emissiveIntensity:1.6,transparent:true,opacity:.68,roughness:.85}))
shock.rotation.x=pi/2;shock.position.set(0,-2.35,-6.5);group.add(shock)

// 140 rising hot glowing embers drifting past camera in foreground
const emberCount=140
const eGeo=new SG(.045,6,5)
const eMat=new BM({color:0xffd888})
const eInst=new T.InstancedMesh(eGeo,eMat,emberCount);group.add(eInst)
const eData=[]
for(let i=0;i<emberCount;i++)eData.push({x:(rand(i*5)-.5)*16,y:-2.2+rand(i*11)*9,z:-3+rand(i*17)*12,sp:.6+rand(i*7)*1.6,ph:rand(i*13)*6.28})

// HERO FOREGROUND SILHOUETTE: Oppenheimer standing centered on desert road wearing flat-brimmed camel porkpie hat + hot rim light!
const oppie=new T.Group();oppie.position.set(0,-2.65,5.1);group.add(oppie)
const coatMat=new SM({color:0x1b1718,roughness:.78})
const hatMat=new SM({color:0x9c7b58,roughness:.72})
put(oppie,new CG(.28,.46,1.52,14),coatMat,0,.78,0)
const shBar=put(oppie,new SG(.42,14,12),coatMat,0,1.42,0);shBar.scale.set(1.22,.56,.62)
put(oppie,new CG(.11,.14,.22,10),new SM({color:0xc99c7c,roughness:.65}),0,1.68,0)
put(oppie,new SG(.19,14,12),new SM({color:0xc99c7c,roughness:.65}),0,1.86,0)
put(oppie,new CG(.42,.42,.042,20),hatMat,0,2.00,0)
put(oppie,new CG(.22,.25,.18,20),hatMat,0,2.10,0)
put(oppie,new CG(.24,.24,.042,20),new SM({color:0x2b2019,roughness:.8}),0,2.04,0)
for(const [tx,tz,ry] of [[-4.8,-1.8,.32],[5.2,-2.2,-.28]]){
 const trk=new T.Group();trk.position.set(tx,-2.15,tz);trk.rotation.y=ry;group.add(trk)
 put(trk,new BG(2.4,.85,1.25),new SM({color:0x24211e,roughness:.85}),0,0,0)
 put(trk,new BG(1.1,.68,1.16),new SM({color:0x1d1b18,roughness:.8}),-.4,.72,0)
}

const dummy=new T.Object3D()
const ramp=(v,a,b)=>ease((v-a)/(b-a))

return {scene,camera,update(t){
 const s=t*params.speed
 // Beat 1 (0–1.75s): Pre-dawn tower & contracting quantum rings; Beat 2 (1.75–3.6s): Criticality flash -> billowing Trinity dome; Beat 3 (3.6–6.0s): Slow low-angle IMAX push-in on silhouetted Oppenheimer & fiery halo!
 const det=ramp(s,1.72,3.45)
 const post=ramp(s,3.0,6.0)
 const fr=Math.floor(s*24)
 // Subtle authentic 65mm IMAX gate weave
 const weaveX=(rand(fr*3+1)-.5)*.024,weaveY=(rand(fr*7+2)-.5)*.018

 if(s<1.75){
  const p1=ramp(s,0,1.75)
  camera.fov=(34-p1*4)/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(-1.1+p1*1.1+weaveX,-.95+p1*.35+weaveY,4.2-p1*1.6)
  camera.lookAt(0,1.8,-6.5)
  oppie.visible=false
 }else{
  const p2=ramp(s,1.75,6.0)
  camera.fov=(42-p2*5)/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(weaveX,-.92+p2*.18+weaveY,10.6-p2*2.2)
  camera.lookAt(0,.55+post*.55,-6.5)
  oppie.visible=true
 }

 towerG.visible=s<2.05
 beacon.visible=Math.floor(s*6)%2===0

 // Quantum rings compress violently before detonation, then subtly shimmer as faint halo arcs
 const comp=1-ramp(s,.55,1.75)*.78+ramp(s,2.1,4.8)*.55
 orbGroup.scale.setScalar(comp)
 orbGroup.visible=s<2.2||s>3.4
 qCore.visible=s<1.9
 qCore.scale.setScalar(.8+.45*sin(s*14))
 towerSpot.intensity=s<1.8?(14+6*sin(s*8)):0
 orbits.forEach((og,i)=>{
  og.rotation.z=s*(1.4+i*.35)*(i%2?1:-1)
  og.rotation.y=s*(.9+i*.25)
  og.children[0].material.opacity=s<2.2?.86:.22
 })

 // Fireball evolution: hidden until criticality -> explosive billowing Trinity dome -> rolling glowing toroid halo!
 fireGroup.visible=s>=1.68
 const fScale=.22+det*1.08+post*.24
 const rise=det*1.15+post*1.45
 core.scale.setScalar(fScale*(.85-post*.28)+sin(s*14)*.04)
 core.position.y=1.6+rise*.65
 dome.scale.set(fScale*1.12,fScale*.92,fScale*1.08)
 dome.position.y=1.75+rise*.75
 dome.rotation.y=s*.28
 fireLight.intensity=s<1.68?4:(38+det*78+sin(s*13)*6)
 fireLight.position.y=1.8+rise*.7
 groundGlow.intensity=s<1.68?1:(16+det*36)

 // Sweeping dust shockwave ring
 const swP=ramp(s,1.8,4.6)
 shock.visible=s>1.8
 shock.scale.setScalar(.8+swP*9.2)
 shock.material.opacity=clamp(.74-swP*.58)

 // 480 billowing orange-gold fireball cells
 for(let i=0;i<pCount;i++){
  const p=pData[i],sw=s*p.sp
  let x,y,z
  if(p.stem){
   const hy=p.hSeed*(2.4+rise*1.45)-.4
   const sr=p.r0*(.45+det*.55)*(1+Math.abs(hy-1.2)*.14)
   x=cos(p.th+sw)*sr;z=sin(p.th+sw)*sr;y=hy
  }else if(p.toroid){
   const R=p.r0*(.35+det*.85+post*.18)
   const rollA=p.ph+s*1.2
   const tr=.85+det*.75
   x=(R+tr*cos(rollA))*cos(p.th+sw*.35)
   z=(R+tr*cos(rollA))*sin(p.th+sw*.35)
   y=1.6+rise+tr*sin(rollA)*.78
  }else{
   const r=p.r0*(.28+det*.92+post*.2)
   x=r*sin(p.ph)*cos(p.th+sw*.45)
   y=r*cos(p.ph)*.76+1.85+rise
   z=r*sin(p.ph)*sin(p.th+sw*.45)
  }
  dummy.position.set(x,y,z)
  dummy.scale.setScalar(p.sc*(.35+det*.72))
  dummy.rotation.set(s*.7+i,s*.5+i*.3,0)
  dummy.updateMatrix();pInst.setMatrixAt(i,dummy.matrix)
 }
 pInst.instanceMatrix.needsUpdate=true

 // Floating foreground glowing sparks/embers
 for(let i=0;i<emberCount;i++){
  const e=eData[i]
  const ey=((e.y+2.2+s*e.sp)%9)-2.2
  dummy.position.set(e.x+sin(s*2+e.ph)*.55,ey,e.z)
  dummy.scale.setScalar(s>1.75?(.6+.6*sin(s*9+i)):.01)
  dummy.updateMatrix();eInst.setMatrixAt(i,dummy.matrix)
 }
 eInst.instanceMatrix.needsUpdate=true
},dispose(){textures.forEach(m=>m.dispose())}}
})
c.save()
// Criticality white-gold detonation flash right at ~1.80s + warm IMAX halation glow + ±3% 65mm film grain + vignette
const flashA=Math.exp(-Math.pow((time-1.82)/.22,2))*.86
const fireOn=clamp((time-1.65)/.6)
const hal=c.createRadialGradient(960,470,40,960,520,960)
hal.addColorStop(0,`rgba(255,228,158,${(.26*fireOn).toFixed(2)})`)
hal.addColorStop(.42,`rgba(255,142,64,${(.14*fireOn).toFixed(2)})`)
hal.addColorStop(1,'rgba(8,12,24,.48)')
c.fillStyle=hal;c.fillRect(0,0,1920,1080)
if(flashA>.01){c.fillStyle=`rgba(255,248,225,${flashA.toFixed(2)})`;c.fillRect(0,0,1920,1080)}
for(let i=0;i<1100;i++){
 c.fillStyle=i%2?'rgba(255,236,204,.075)':'rgba(10,14,26,.095)'
 c.fillRect(rand(i*5+frame)*1920,56+rand(i*11+frame)*968,2.4,2.4)
}
c.fillStyle='#06080e';c.fillRect(0,0,1920,56);c.fillRect(0,1024,1920,56)
c.restore()
```

### O97 · Anora

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
// 3 Sean Baker 2–3s snow-night neon angles (no strobing — rare organic tube flicker):
// Act 1 (0.0–1.95s, QA 0.8s): Coney Island / Brighton Beach glowing Ferris wheel + fireworks over wet snowy boardwalk
// Act 2 (1.95–3.85s, QA 2.3s): Brighton Beach Russian neon storefronts (РЕСТОРАН / BRIGHTON) + Anora & Ivan on wet plank boardwalk!
// Act 3 (3.85–6.00s, QA 3.8s/4.6s/5.6s): Dazzling Las Vegas arrow-pierced neon heart "WEDDING CHAPEL" marquee + snowy reflections & bokeh!
const act=time<1.95?0:time<3.85?1:2
const actT=act===0?time:act===1?time-1.95:time-3.85
const push=1+.085*ease(actT/1.95)

// Authentic multi-layer glass neon tube renderer: dark mounting clips/jumpers + colored halo + saturated glass + white-hot plasma core!
const neon=(drawFn,col,glow=24,w=4.4,alpha=1)=>{
 c.save();c.globalAlpha=alpha;c.lineCap='round';c.lineJoin='round'
 // Outer atmospheric bloom
 c.shadowColor=col;c.shadowBlur=glow;c.strokeStyle=col;c.lineWidth=w*1.55;drawFn()
 // Bright saturated glass tube
 c.shadowBlur=glow*.45;c.strokeStyle=col;c.lineWidth=w;drawFn()
 // White-hot incandescent plasma core
 c.shadowBlur=3;c.strokeStyle='#fff8fd';c.lineWidth=Math.max(1.2,w*.32);drawFn()
 c.restore()
}
const neonTxt=(s,x,y,sz,col,font='Helvetica Neue',wt=800,alpha=1)=>{
 c.save();c.globalAlpha=alpha;c.textAlign='center';c.textBaseline='middle'
 c.font=wt+' '+sz+'px "'+font+'"'
 c.shadowColor=col;c.shadowBlur=26;c.fillStyle=col;c.fillText(s,x,y)
 c.shadowBlur=8;c.fillStyle='#fff4fb';c.fillText(s,x,y)
 c.restore()
}
// Rare natural gas-tube hum/flicker (only dips once briefly, never strobes!)
const hum1=1-(Math.exp(-Math.pow((time-2.7)/.06,2))*.38)
const hum2=1-(Math.exp(-Math.pow((time-5.1)/.05,2))*.32)

// Deep purple-blue 35mm night sky (#1e1838)
bg(grad('#14102b','#2a1742',370))

c.save()
const panX=act===1?(-26+ease(actT/1.9)*52):0
c.translate(480,270);c.scale(push,push);c.translate(-480-panX,-270)

// ==================== ACT 1 (0.0–1.95s): CONEY ISLAND FERRIS WHEEL & NEW YEAR FIREWORKS ====================
if(act===0){
 // Distant glowing Brooklyn skyline & ocean horizon
 for(let i=0;i<16;i++){
  const bx=-20+i*66,bh=54+rand(i*7)*96
  box(bx,364-bh,60,bh,'#120e24')
  for(let wy=364-bh+10;wy<354;wy+=14)if(rand(i*13+wy)>.45)box(bx+8+rand(wy)*36,wy,6,5,'#ffba6e66')
 }
 // Iconic Coney Island Parachute Jump steel tower silhouette on left
 local(208,214,0,()=>{
  path('M-22 150L-8 -116H8L22 150Z','#19152e')
  for(let y=-100;y<140;y+=24)line(-14,y,14,y+12,'#4fdcff44',1.4)
  neon(()=>{c.beginPath();c.arc(0,-116,42,pi,0);c.stroke()},'#4fdcff',18,3)
 })
 // Towering illuminated Wonder Wheel Ferris wheel on right-center
 local(588,218,0,()=>{
  // Steel A-frame legs
  line(-64,148,0,0,'#17132c',6);line(64,148,0,0,'#17132c',6)
  // Neon pink & cyan spoked Ferris wheel turning serenely
  neon(()=>{c.beginPath();c.arc(0,0,126,0,2*pi);c.stroke()},'#ff4fa8',26,4)
  neon(()=>{c.beginPath();c.arc(0,0,84,0,2*pi);c.stroke()},'#4fdcff',18,2.6)
  for(let sp=0;sp<12;sp++){
   const a=sp*pi/6+time*.22
   line(0,0,cos(a)*126,sin(a)*126,'#ff9a2e77',1.4)
   const gx=cos(a)*124,gy=sin(a)*124
   box(gx-6,gy-4,12,10,sp%3===0?'#ff4fa8':sp%3===1?'#4fdcff':'#ff9a2e',2)
  }
 })
 // Blooming New Year's fireworks bursts in the purple night sky
 ;[[352,116,'#ff9a2e',.15],[746,98,'#ff4fa8',.55],[442,84,'#4fdcff',.95]].forEach(([fx,fy,fc,st],idx)=>{
  const fp=ease((actT-st)/1.1)
  if(fp>.02){
   const fa=clamp(1-(actT-st-1.0)*.9)
   c.save();c.globalAlpha=fa
   shade(fx,fy,94*fp,fc+'44')
   for(let r=0;r<24;r++){
    const a=r*pi/12+idx*.2,rad=(18+fp*84)*(0.75+rand(r*5+idx)*.4)
    line(fx+cos(a)*rad*.55,fy+sin(a)*rad*.55,fx+cos(a)*rad,fy+sin(a)*rad+fp*14,fc,2.2)
    dot(fx+cos(a)*rad,fy+sin(a)*rad+fp*14,2.2,'#fff7e8')
   }
   c.restore()
  }
 })
 // Warm sodium boardwalk streetlamps
 for(const lx of [104,356,844]){
  line(lx,368,lx,226,'#181329',4)
  shade(lx,224,78,'#ffba6255');dot(lx,224,6,'#fff0c2')
 }
}

// ==================== ACT 2 (1.95–3.85s): BRIGHTON BEACH SNOWY RUSSIAN NEON BOARDWALK ====================
else if(act===1){
 // Elevated subway steel trestle in background & angled Brighton Beach shopfronts
 box(0,174,960,14,'#120e22')
 for(let x=42;x<960;x+=148)box(x,188,12,182,'#120e22')
 // Distant faint Ferris wheel glowing in soft snowy mist on left
 local(260,218,0,()=>{ring(0,0,78,'#ff4fa844',3);ring(0,0,54,'#4fdcff33',2)})

 // Row of Russian-English neon storefronts along right-to-center perspective boardwalk (matching 43.jpg!)
 box(518,86,456,284,'#181129');box(366,144,162,226,'#140f24')
 // Warm glowing storefront window interiors
 box(548,224,154,136,grad('#8a4b34','#381d2a',136));box(734,218,176,142,grad('#325b78','#1b2138',142))
 // Dark jumper wires & metal mounting brackets behind neon signs
 line(540,124,710,124,'#0d0917',3);line(724,116,920,116,'#0d0917',3)

 // Neon Sign 1 (Cyan + Pink): "BRIGHTON · БРАЙТОН"
 shade(446,192,126,'#4fdcff36')
 neon(()=>{c.strokeRect(380,152,132,88)},'#4fdcff',22,3.4,1)
 neonTxt('BRIGHTON',446,184,18,'#4fdcff','Helvetica Neue',800,1)
 neonTxt('БРАЙТОН',446,214,17,'#ff4fa8','Helvetica Neue',700,hum1)

 // Neon Sign 2 (Blazing Pink & Orange Russian storefront): "РЕСТОРАН"
 shade(646,156,148,'#ff4fa846')
 neon(()=>{c.strokeRect(542,102,208,96)},'#ff4fa8',28,4.2,hum1)
 neonTxt('РЕСТОРАН',646,144,32,'#ff4fa8','Helvetica Neue',800,hum1)
 neonTxt('OPEN 24H',646,178,13,'#3dff9a','Menlo',700,1)

 // Neon Sign 3 (Warm Orange & Green Cocktail bar neon glass)
 shade(846,162,132,'#ff9a2e42')
 neon(()=>{
  c.beginPath();c.moveTo(816,112);c.lineTo(876,112);c.lineTo(846,154);c.closePath()
  c.moveTo(846,154);c.lineTo(846,196);c.moveTo(826,196);c.lineTo(866,196);c.stroke()
 },'#ff9a2e',24,3.8,1)
 neon(()=>{c.beginPath();c.arc(846,132,8,0,2*pi);c.stroke()},'#3dff9a',16,2.8,1)

 // HERO FIGURES strolling on snowy boardwalk (Anora in cream fur earflap ushanka hat & collar + Ivan waving!)
 // Warm key light on faces + crisp pink/cyan neon rims on both sides!
 local(308+actT*16,322,0,()=>{
  // Ivan waving joyfully beside Anora
  local(96,-14,0,()=>{
   path('M-22 60L-26 -14Q0 -28 26 -14L22 60Z','#221f36')
   path('M-26 -14Q-28 20 -22 60','#4fdcffaa',2.4);path('M26 -14Q28 20 22 60','#ff4fa8aa',2.4)
   dot(0,-42,18,'#f0c4a4') // Warm sodium face key
   line(22,-8,46,-46,'#221f36',11);dot(47,-48,7,'#f0c4a4')
  })
  // Anora in iconic cream fur ushanka hat, fluffy fur collar & glowing pink/cyan neon rim highlights!
  path('M-34 52L-38 -22Q0 -38 38 -22L34 52Z','#2b1d2e')
  path('M-38 -22Q-40 16 -34 52','#4fdcffcc',2.8);path('M38 -22Q40 16 34 52','#ff4fa8cc',2.8)
  // Fluffy cream fur collar
  path('M-38 -24Q-22 -42 0 -32Q22 -42 38 -24Q24 -10 0 -14Q-24 -10 -38 -24Z','#f2e6d4')
  dot(0,-54,22,'#f2c9aa') // Warm key-lit face
  // Cream fur earflap ushanka hat
  path('M-28 -58Q-26 -90 0 -88Q26 -90 28 -58L32 -32Q22 -28 18 -46H-18Q-22 -28 -32 -32Z','#efe3d0')
  ring(22,-42,6,'#ffd97d',1.8) // Large gold hoop earring
 })
}

// ==================== ACT 3 (3.85–6.00s): ICONIC LAS VEGAS "WEDDING CHAPEL" NEON CLIMAX (4.6s HERO!) ====================
else{
 // Silhouette of classic white Vegas wedding chapel roof & distant Coney/Vegas lights
 path('M72 366V214L174 146L276 214V366Z','#1b1530')
 path('M174 146V96M158 112H190','#ff4fa888',2.4)
 box(692,164,224,202,'#161128')
 // Distant blurred neon signage bokeh on sides
 shade(146,246,84,'#ff9a2e44');shade(818,224,96,'#3dff9a38')
 // Supporting steel marquee truss & dark jumper cables
 box(468,266,24,104,'#120d22');box(274,232,412,96,'#19122b',6);frameBox(274,232,412,96,'#4fdcff55',2)

 // Towering blazing arrow-pierced Pink Neon Heart + Cyan Arrow ("WEDDING" / "CHAPEL")!
 shade(480,152,188,'#ff4fa855');shade(480,266,176,'#4fdcff48')
 local(480,156,0,()=>{
  // Dark tube mounting brackets
  for(const [cx,cy] of [[-56,-36],[56,-36],[-42,26],[42,26]])dot(cx,cy,4,'#120c20')
  // Giant pink neon heart
  neon(()=>{
   c.beginPath();c.moveTo(0,72)
   c.bezierCurveTo(-114,12,-118,-86,-52,-94)
   c.bezierCurveTo(-14,-98,0,-60,0,-50)
   c.bezierCurveTo(0,-60,14,-98,52,-94)
   c.bezierCurveTo(118,-86,114,12,0,72);c.stroke()
  },'#ff4fa8',32,5.6,hum2)
  // Piercing electric cyan Cupid's arrow
  neon(()=>{
   c.beginPath();c.moveTo(-148,46);c.lineTo(154,-72)
   c.moveTo(126,-78);c.lineTo(156,-72);c.lineTo(138,-46)
   c.moveTo(-148,46);c.lineTo(-168,38);c.moveTo(-148,46);c.lineTo(-140,66);c.stroke()
  },'#4fdcff',26,4.2,1)
  neonTxt('Wedding',0,-8,46,'#ff9a2e','Georgia',700,hum2)
 })

 // Glowing Cyan & Green "CHAPEL" marquee lightbox below heart
 neon(()=>{c.strokeRect(284,242,392,76)},'#4fdcff',24,4,1)
 neonTxt('CHAPEL',480,281,48,'#4fdcff','Arial Black',900,1)
 // Chasing marquee perimeter incandescent bulbs (warm amber-gold)
 for(let b=0;b<22;b++){
  const bx=296+b*17.5,lit=(Math.floor(time*6+b)%3)!==0
  dot(bx,236,3,lit?'#ffe596':'#4d3b24');dot(bx,324,3,lit?'#ffe596':'#4d3b24')
 }
 // Side Russian-Vegas secondary neon palm & "24 HRS" green tube
 neon(()=>{c.strokeRect(722,196,158,64)},'#3dff9a',20,3.2,1)
 neonTxt('OPEN 24H',801,229,22,'#3dff9a','Helvetica Neue',800,1)
}

// ==================== WET BOARDWALK / PAVEMENT LOWER QUARTER (y = 366..540) WITH STRETCHED REFLECTIONS ====================
box(-40,366,1040,184,grad('#18102d','#090616',184))
// Long vertical neon reflections stretched across wet planks & broken by horizontal plank gaps!
const reflList=act===0
 ?[[208,'#4fdcff'],[356,'#ffba62'],[588,'#ff4fa8'],[588,'#4fdcff'],[746,'#ff9a2e']]
 :act===1
  ?[[446,'#4fdcff'],[646,'#ff4fa8'],[646,'#3dff9a'],[846,'#ff9a2e'],[310,'#ff4fa8']]
  :[[174,'#ff9a2e'],[480,'#ff4fa8'],[480,'#4fdcff'],[480,'#ff9a2e'],[801,'#3dff9a']]

reflList.forEach(([rx,rc],idx)=>{
 for(let j=0;j<24;j++){
  const ry=372+j*7.2
  const rw=(44+rand(j*9+idx)*88)*(1+j*.032)
  const ox=sin(time*2.6+j*.65+idx)*11
  box(rx-rw/2+ox,ry,rw,3.4,rc+(j<9?'66':'30'),1.5)
 }
})
// Dark horizontal wooden boardwalk plank seams cutting crisply across every reflection!
for(let py=370;py<540;py+=11)line(-40,py,1000,py,'#0b0718cc',1.9)

// Neon-tinted snowdrifts piled along the boardwalk curb & edges
path('M-40 374Q74 344 196 368Q264 382 324 374V386H-40Z','#c9b8d8aa')
path('M648 374Q768 346 894 364Q952 372 1000 356V386H648Z','#b8d8e8aa')
shade(110,368,94,'#ff4fa834');shade(824,368,108,'#4fdcff34')

c.restore() // end gentle slow push-in

// Falling snow illuminated by nearest neon spill + distant soft foreground bokeh orbs + ±3% 35mm night grain
for(let i=0;i<145;i++){
 const sx=(rand(i*5)*960+sin(time*1.4+i)*24+960)%960
 const sy=(rand(i*9)*540+time*(52+rand(i)*26))%540
 const sc=sx<320?'#ffc2e2':sx<650?'#c4f7ff':'#ffdcb5'
 dot(sx,sy,1.1+rand(i)*2.1,sc+'cc')
}
;[[68,476,34,'#ff4fa8'],[296,496,26,'#4fdcff'],[684,484,30,'#ff9a2e'],[894,462,38,'#3dff9a']].forEach(([bx,by,br,bc],i)=>{
 shade(bx+sin(time*.7+i)*8,by,br,bc+'32')
 ring(bx+sin(time*.7+i)*8,by,br*.78,bc+'38',1.4)
})
// Soft 35mm dark vignette & fine film grain
const vig=c.createRadialGradient(480,260,180,480,270,560)
vig.addColorStop(0,'rgba(12,8,26,0)');vig.addColorStop(1,'rgba(8,5,18,.52)')
box(0,0,960,540,vig)
noise(1700,'#ffffff12')
```

### O98 · One Battle After Another

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const {BoxGeometry:BG,CylinderGeometry:CG,PlaneGeometry:PG,SphereGeometry:SG,DodecahedronGeometry:DG,MeshStandardMaterial:SM,MeshBasicMaterial:BM}=T
scene.background=new T.Color(0x7fb0e0)
scene.fog=new T.Fog(0xece4d2,46,158)
key.color.setHex(0xfff0d8);key.intensity=3.4;key.position.set(16,28,-12)
scene.children.forEach(ch=>{if(ch.isHemisphereLight){ch.color.setHex(0xa8c8e8);ch.groundColor.setHex(0xb8986c);ch.intensity=1.25}})

const textures=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
function rep(map,rx,ry){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,ry);return map}

// 1. Cracked sun-bleached California dark asphalt with double yellow center line & tar seams
const roadTex=rep(surface(512,512,(p,w,h)=>{
 p.fillStyle='#363432';p.fillRect(0,0,w,h)
 for(let i=0;i<16000;i++){
  p.fillStyle=i%2?'#24222044':'#78736a28'
  p.fillRect(rand(i*5)*w,rand(i*11)*h,3,3)
 }
 // Sun-bleached tire tracks & dark tar crack veins
 p.fillStyle='#2b292855';p.fillRect(92,0,64,h);p.fillRect(356,0,64,h)
 p.strokeStyle='#1d1c1a99';p.lineWidth=2.5
 for(let c0=0;c0<14;c0++){
  const x=rand(c0*9)*w,y=rand(c0*13)*h
  p.beginPath();p.moveTo(x,y);p.lineTo(x+(rand(c0)-.5)*90,y+45+rand(c0+2)*55);p.stroke()
 }
 // Crisp faded white edge lines & California double-yellow centerline
 p.fillStyle='#e8e0ccbb';p.fillRect(26,0,10,h);p.fillRect(w-36,0,10,h)
 p.fillStyle='#ebbf48';p.fillRect(247,0,7,h);p.fillRect(259,0,7,h)
}),1,36)

// 2. Pale California Mojave desert sand (#d2ae80 — NEVER orange!) with gravel & scrub patches
const sandTex=rep(surface(512,512,(p,w,h)=>{
 p.fillStyle='#d2ae80';p.fillRect(0,0,w,h)
 for(let i=0;i<18000;i++){
  p.fillStyle=i%3===0?'#b5916440':i%2?'#e6cfa838':'#7a684a22'
  p.fillRect(rand(i*7)*w,rand(i*13)*h,4,3)
 }
 for(let r=0;r<18;r++){
  p.fillStyle='rgba(128,108,76,.14)';p.fillRect(0,rand(r*11)*h,w,6+rand(r)*12)
 }
}),6,32)

// 3. Bleached midday sky-to-horizon-haze backdrop (#7fb0e0 -> #ece4d2)
const skyTex=surface(512,512,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#6ba2da');g.addColorStop(.48,'#8dbbe4');g.addColorStop(.82,'#dce2e0');g.addColorStop(1,'#ece4d2')
 p.fillStyle=g;p.fillRect(0,0,w,h)
})
const skyWall=new T.Mesh(new PG(280,96),new BM({map:skyTex,fog:false}))
skyWall.position.set(0,30,-165);group.add(skyWall)

// Giant sinusoidal rollercoaster desert highway height function
const hillY=z=>sin(z*.135)*2.45+cos(z*.062)*1.05
const hillSlope=z=>.135*2.45*cos(z*.135)-.062*1.05*sin(z*.062)

// Continuous smoothly-subdivided undulating asphalt ribbon + pale sand terrain embankments (zero seams!)
function buildRibbon(width,yOff,zStart,zEnd,steps,mat,edgeRise=0){
 const geo=new PG(width,zStart-zEnd,edgeRise?6:1,steps)
 geo.rotateX(-pi/2)
 const pos=geo.attributes.position
 const zMid=(zStart+zEnd)/2
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i)+zMid
  const sideBank=edgeRise?Math.pow(Math.max(0,Math.abs(x)-4.4)/18,1.5)*edgeRise*(.6+.4*sin(z*.08+x*.2)):0
  pos.setZ(i,z);pos.setY(i,hillY(z)+yOff+sideBank)
 }
 geo.computeVertexNormals()
 const m=new T.Mesh(geo,mat);group.add(m);return m
}
buildRibbon(9.2,0,34,-196,230,new SM({map:roadTex,roughness:.86,metalness:.05}),0)
buildRibbon(96,-.18,34,-196,230,new SM({map:sandTex,roughness:.96,metalness:.02}),3.4)

// Dense green Mojave creosote desert scrub (#3d5230 / #53663f), roadside reflector posts & wooden utility poles marching over every crest!
const poleMat=new SM({color:0x4c3a28,roughness:.92})
const postMat=new SM({color:0xd8d2c4,roughness:.7})
const scrubMatA=new SM({color:0x3f5331,roughness:.94})
const scrubMatB=new SM({color:0x596b42,roughness:.94})
for(let z=24;z>=-172;z-=2.8){
 const y=hillY(z)
 // Wooden utility poles on right embankment every ~14m
 if(Math.abs(Math.round(z))%14<3){
  const px=6.6
  mesh(new CG(.09,.12,5.6,6),0x4c3a28,px,y+2.5,z,{roughness:.94})
  mesh(new BG(1.9,.11,.11),0x4c3a28,px,y+4.9,z,{roughness:.94})
 }
 // Crisp white roadside highway reflector posts along both shoulders
 if(Math.abs(Math.round(z))%8<3){
  for(const sx of [-5.0,5.0]){
   const rp=new T.Mesh(new BG(.12,.92,.08),postMat);rp.position.set(sx,y+.35,z);group.add(rp)
  }
 }
 // Dense dark-green Mojave desert scrub bushes providing rich foreground contrast
 for(const side of [-1,1]){
  const iSeed=Math.round((z+200)*10)+(side>0?1:0)
  const bx=side*(5.6+rand(iSeed*7)*14.5)
  const br=.48+rand(iSeed*13)*.68
  const bush=new T.Mesh(new DG(br,0),iSeed%2?scrubMatA:scrubMatB)
  bush.scale.set(1.25,.68,1.15);bush.position.set(bx,y+.18,z);group.add(bush)
 }
}

const put=(par,geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);par.add(m);return m}
// Articulated 1970s Desert Chase Vehicles builder (with chrome bumpers, blazing red brake lights, undercarriage shadow & spinning wheels!)
function makeCar(bodyCol,isConvertible=false){
 const g=new T.Group();group.add(g)
 const bMat=new SM({color:bodyCol,roughness:.36,metalness:.34})
 const chrome=new SM({color:0xe2e6e8,roughness:.18,metalness:.88})
 const glass=new SM({color:0x1b262e,roughness:.18,metalness:.65})
 const darkM=new SM({color:0x18191b,roughness:.85})
 const sh=put(g,new PG(2.35,4.35),new BM({color:0x1a1612,transparent:true,opacity:.58}),0,.05,0)
 sh.rotation.x=-pi/2
 put(g,new BG(1.88,.58,3.95),bMat,0,.52,0)
 put(g,new BG(1.94,.16,.18),chrome,0,.34,2.0)
 put(g,new BG(1.94,.16,.18),chrome,0,.34,-2.0)
 for(const sx of [-.95,.95])put(g,new BG(.04,.06,3.7),chrome,sx,.58,0)

 let raisedArm=null
 if(isConvertible){
  const ws=put(g,new BG(1.66,.46,.08),glass,0,.98,-.64);ws.rotation.x=.42
  put(g,new BG(1.74,.06,.08),chrome,0,1.18,-.56)
  put(g,new BG(1.56,.34,1.65),new SM({color:0x2b2420,roughness:.85}),0,.78,.28)
  const drv=new T.Group();drv.position.set(-.34,.96,.18);g.add(drv)
  put(drv,new BG(.52,.42,.34),new SM({color:0xc85838,roughness:.75}),0,.02,0)
  put(drv,new SG(.18,12,10),new SM({color:0xd8a882,roughness:.65}),0,.34,0)
  put(drv,new BG(.24,.06,.16),new SM({color:0x241d18,roughness:.8}),0,.47,0)
  raisedArm=new T.Group();raisedArm.position.set(-.30,.12,0);drv.add(raisedArm)
  const armM=put(raisedArm,new CG(.07,.06,.68,8),new SM({color:0xd8a882,roughness:.65}),-.18,.28,0)
  armM.rotation.z=.48
 }else{
  put(g,new BG(1.56,.46,1.88),glass,0,1.02,.12)
  put(g,new BG(1.52,.08,1.52),bMat,0,1.26,.16)
 }

 const brakes=[]
 for(const sx of [-.64,.64]){
  brakes.push(put(g,new BG(.44,.16,.08),new SM({color:0xff2818,emissive:0xff1808,emissiveIntensity:3.2}),sx,.56,1.98))
  put(g,new SG(.12,8,8),new BM({color:0xfff6d8}),sx,.56,-1.98)
 }
 const whs=[]
 for(const wx of [-.92,.92])for(const wz of [-1.22,1.22]){
  const w=put(g,new CG(.34,.34,.24,12),darkM,wx,.32,wz);w.rotation.z=pi/2;whs.push(w)
  const hc=put(g,new CG(.16,.16,.26,10),chrome,wx,.32,wz);hc.rotation.z=pi/2
 }
 const dust=[]
 for(let d=0;d<5;d++){
  dust.push(put(g,new SG(.32+d*.18,8,6),new SM({color:0xd8be96,transparent:true,opacity:.42-d*.07,roughness:1}),(d%2?-.65:.65),.28+d*.12,2.2+d*.68))
 }
 return {g,sh,whs,dust,brakes,raisedArm}
}

// 3 Iconic Pursuit Vehicles: Lead faded seafoam-green convertible (#86b5ad), chasing dark-green sedan, chasing slate-grey sedan!
const leadCar=makeCar(0x86b5ad,true)
const chaseA=makeCar(0x284031,false)
const chaseB=makeCar(0x42474e,false)
const fleet=[
 {car:leadCar,lane:-.22,zOff:0},
 {car:chaseA,lane:-1.65,zOff:11.0},
 {car:chaseB,lane:1.55,zOff:21.5}
]

const ramp=(v,a,b)=>ease((v-a)/(b-a))

return {scene,camera,update(t){
 const s=t*params.speed
 // Phase-aligned rollercoaster desert chase so lead seafoam convertible & both pursuit sedans crest stacked waves cleanly across ALL 5 QA frames!
 const leadZ=-15.5-s*16.2

 fleet.forEach((item,idx)=>{
  const cz=leadZ+item.zOff+sin(s*1.6+idx*1.8)*1.1
  const roadY=hillY(cz)
  const slope=hillSlope(cz)
  const crestLift=Math.max(0,sin(cz*.135)-.56)*1.38
  const bounce=Math.abs(sin(s*14+idx))*.045
  item.car.g.position.set(item.lane+sin(s*1.2+idx*2)*.24,roadY+crestLift+bounce,cz)
  item.car.g.rotation.x=Math.atan(slope)*.85-crestLift*.12
  item.car.g.rotation.z=cos(s*1.2+idx*2)*.035
  item.car.sh.position.y=.05-crestLift
  item.car.whs.forEach(w=>{w.rotation.x=-s*22})
  const brakeGlow=2.2+2.8*Math.max(0,cos(cz*.135))
  item.car.brakes.forEach(b=>{b.material.emissiveIntensity=brakeGlow})
  const dustBoost=1+clamp((.5-crestLift)*1.4)*.65
  item.car.dust.forEach((dm,d)=>{
   dm.scale.setScalar((.75+.35*sin(s*15+d*2+idx))*dustBoost)
   dm.position.y=.28+d*.12-crestLift*.6
  })
 })

 if(leadCar.raisedArm){
  const armUp=ramp(s,4.0,4.85)
  leadCar.raisedArm.rotation.z=-.85+armUp*1.15
  leadCar.raisedArm.position.y=.06+armUp*.26
 }

 // 3 Telephoto Camera Setups — ALL guaranteeing all 3 cars + stacked asphalt waves + bleached sky band cleanly in frame!
 const leadY=leadCar.g.position.y,midY=chaseA.g.position.y,tailY=chaseB.g.position.y
 if(s<2.0){
  // ACT 1 (QA 0.8s): Ultra-telephoto front-looking shot (fov 14.5°) looking back down the stacked rollercoaster crests as all 3 cars surge toward camera!
  const p1=ramp(s,0,2.0)
  const camZ=leadZ-38+p1*4.0
  const camY=Math.max(hillY(camZ)+2.6,leadY+2.9,tailY+2.2)
  camera.fov=14.5/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(.4*sin(s*1.4),camY,camZ)
  camera.lookAt(0,(leadY+tailY)*.5+1.35,leadZ+11)
 }else if(s<3.85){
  // ACT 2 (QA 2.3s): Elevated right-shoulder telephoto pursuit angle (fov 16°) framing all 3 cars vaulting over the undulating crest!
  const p2=ramp(s,2.0,3.85)
  const camZ=leadZ+44-p2*4.5
  const camY=Math.max(hillY(camZ)+3.4,tailY+3.8,leadY+3.2)
  camera.fov=16.0/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(3.8-p2*1.4,camY,camZ)
  camera.lookAt(-.15,(leadY+midY)*.5+1.15,leadZ+7)
 }else{
  // ACT 3 (QA 3.8s, 4.6s HERO, 5.6s): Iconic Paul Thomas Anderson front-telephoto tracking rig (fov 14.2°)!
  // Frames lead seafoam convertible (with raised arm!) cleanly in midground-foreground + both dark pursuit sedans cresting stacked waves behind against sky!
  const p3=ramp(s,3.85,6.0)
  const camZ=leadZ-33-p3*3.5
  const camY=Math.max(hillY(camZ)+2.8,leadY+3.1,midY+2.5)
  camera.fov=14.2/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(-.85+p3*1.1,camY,camZ)
  camera.lookAt(0,(leadY+midY)*.5+1.35,leadZ+10)
 }
 skyWall.position.set(camera.position.x,camera.position.y+12,camera.position.z-150)
},dispose(){textures.forEach(m=>m.dispose())}}
})
c.save()
// Hard bleached midday California sun glare + shimmering desert road heat-mirage bands + ±2% VistaVision fine grain
const glare=c.createRadialGradient(1180,150,30,1040,260,960)
glare.addColorStop(0,'rgba(255,248,224,.24)');glare.addColorStop(.45,'rgba(236,228,210,.09)');glare.addColorStop(1,'rgba(36,28,18,.18)')
c.fillStyle=glare;c.fillRect(0,0,1920,1080)
for(let i=0;i<11;i++){
 const hy=240+i*58+sin(time*8.5+i*2.1)*7
 c.fillStyle='rgba(248,242,226,.048)';c.fillRect(0,hy,1920,5)
}
for(let i=0;i<720;i++){
 c.fillStyle=i%2?'rgba(255,248,232,.045)':'rgba(48,38,24,.06)'
 c.fillRect(rand(i*5+frame)*1920,62+rand(i*9+frame)*956,2,2)
}
c.fillStyle='#100d0b';c.fillRect(0,0,1920,60);c.fillRect(0,1020,1920,60)
c.restore()
```
