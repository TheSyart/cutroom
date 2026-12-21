# Cutroom drawings · series-o-04

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O31 · Gigi

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Gigi (1958) · Belle Epoque Maxim's Paris colour lithograph
const p1=ease(phase(0,2.0)),p2=ease(phase(2.0,3.9)),p3=ease(phase(3.9,6.0))
const wobbly=(pts,fill,strokeCol,sw=3.6)=>{
 c.beginPath()
 for(let i=0;i<pts.length;i++){
  const [x,y]=pts[i]
  if(i===0)c.moveTo(x,y)
  else{
   const [px,py]=pts[i-1],mx=(px+x)/2+(rand(i*17+px)-.5)*3.2,my=(py+y)/2+(rand(i*23+py)-.5)*3.2
   c.quadraticCurveTo(mx,my,x,y)
  }
 }
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(strokeCol){
  c.strokeStyle=strokeCol;c.lineCap='round';c.lineJoin='round';c.lineWidth=sw;c.stroke()
  // Split dry-brush tail echo
  c.save();c.globalAlpha=.38;c.lineWidth=sw*.36;c.translate(1.8,-1.2);c.stroke();c.restore()
 }
}
const dryStreaks=(x,y,w,h,col,ang,n)=>{
 c.save();c.translate(x,y);c.rotate(ang);c.fillStyle=col
 for(let i=0;i<n;i++){
  const sx=(rand(i*13+x)-.5)*w,sy=(rand(i*19+y)-.5)*h,len=26+rand(i*7)*64
  c.fillRect(sx-len/2,sy,len,1.3+rand(i*5)*2.1)
 }
 c.restore()
}
const crachis=(cx,cy,rx,ry,col,n,seed)=>{
 c.fillStyle=col
 for(let i=0;i<n;i++){
  const a=rand(seed+i*11)*pi*2,d=Math.sqrt(rand(seed+i*29))
  c.beginPath();c.arc(cx+cos(a)*rx*d,cy+sin(a)*ry*d,.75+rand(seed+i*5)*1.2,0,pi*2);c.fill()
 }
}
// Camera choreography:
// Beat 1 (0-2s): Wide push-in + gentle drift across Maxim's
// Beat 2 (2-3.9s): Pan right along red velvet booths & caricatured profiles
// Beat 3 (3.9-6s): Settle onto medium hero portrait of Gigi & Gaston with wink
const camX=p1*24+p2*108-p3*124
const camY=-p1*6+p2*10-p3*16
const camZ=1+p1*.08+p2*.16+p3*.18
bg('#EFE3C3')
// Fine lithograph stone grain on cream paper
for(let i=0;i<1600;i++)box(rand(i*11)*960,rand(i*23+9)*540,1.4,1.2,i%2?'#3a2f1d12':'#fff9e81e')

c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480-camX,-270-camY)

// Background flat colour plates: golden ochre wall, bottle-teal panelling, olive dado
wobbly([[-120,-40],[1120,-40],[1120,275],[-120,275]],'#F1C232',null,0)
dryStreaks(480,120,1080,220,'#d9a31e44',-.05,130)
// Art Nouveau arched mirrors & bottle-teal alcoves
for(let i=0;i<5;i++){
 const ax=60+i*220
 path(`M${ax} 262V92Q${ax+78} 22 ${ax+156} 92V262Z`,'#2C5954')
 path(`M${ax+12} 262V100Q${ax+78} 40 ${ax+144} 100V262Z`,'#EFE3C3')
 dryStreaks(ax+78,165,110,130,'#8E758130',.18,22)
 path(`M${ax} 262V92Q${ax+78} 22 ${ax+156} 92V262`,'#1D1A16',3.4)
 // Decorative brass scroll flourish inside arch
 path(`M${ax+24} 106Q${ax+78} 64 ${ax+132} 106`,'#E0602C',2.8)
}
// Deep olive upper frieze & red velvet Maxim's banquette band
wobbly([[-120,-40],[1120,-40],[1120,56],[-120,56]],'#6E7036','#1D1A16',3.2)
wobbly([[-120,254],[1120,254],[1120,378],[-120,378]],'#E0602C','#1D1A16',3.6)
dryStreaks(500,318,1100,98,'#9e311648',-.03,140)
// Flat parquet floor plate in muted olive-ochre
wobbly([[-120,376],[1120,376],[1120,590],[-120,590]],'#6E7036','#1D1A16',3.4)
for(let k=-2;k<12;k++)line(-80+k*112,378,-140+k*136,590,'#46482155',2.2)

// Gas-globe Maxim's chandeliers along top
for(const [gx,gy,gr] of [[156,110,24],[396,94,28],[638,98,27],[876,112,24]]){
 crachis(gx,gy,gr*2.4,gr*2.1,'#d4921848',54,gx*7)
 line(gx,-20,gx,gy-gr-8,'#1D1A16',4.2)
 path(`M${gx-22} ${gy-gr+6}Q${gx} ${gy-gr-14} ${gx+22} ${gy-gr+6}`,'#1D1A16',3.2)
 dot(gx,gy,gr,'#EFE3C3');ring(gx,gy,gr,'#1D1A16',3.2)
 dot(gx-5,gy-5,gr*.32,'#F1C232')
}

// Caricatured Maxim's patrons seated along red velvet booths (turn heads & raise lorgnettes in Beat 2!)
const patrons=[
 {x:164,y:296,dir:1,hat:'top',col:'#1D1A16',prop:'monocle',t0:1.2},
 {x:308,y:294,dir:1,hat:'plume',col:'#8E7581',prop:'fan',t0:1.6},
 {x:642,y:292,dir:-1,hat:'top',col:'#1D1A16',prop:'lorgnette',t0:1.9},
 {x:768,y:296,dir:-1,hat:'plume',col:'#2C5954',prop:'fan',t0:2.2},
 {x:886,y:294,dir:-1,hat:'top',col:'#1D1A16',prop:'monocle',t0:2.5}
]
patrons.forEach((pt,idx)=>{
 const turn=ease(phase(pt.t0,pt.t0+1.1))
 const lean=(turn-.4)*8*pt.dir
 local(pt.x,pt.y-18,lean*.008,()=>{
  c.scale(.82,.82)
  // Flat dark cast shadow plate behind booth patron
  path('M-34 86L-28 -18L36 -10L44 86Z','#942e18')
  // Torso flat plate
  wobbly([[-38,88],[-32,-8],[0,-22],[32,-8],[38,88]],pt.col,'#1D1A16',3.2)
  if(pt.hat==='top'){
   // White starched dress shirt V + bow tie
   wobbly([[-12,-14],[0,32],[12,-14]],'#EFE3C3','#1D1A16',2.2)
   path('M-11 -12L11 -12L0 -4Z','#1D1A16')
  }else{
   // High Belle Epoque lace collar & boa
   wobbly([[-22,-14],[0,-2],[22,-14],[16,14],[-16,14]],'#EFE3C3','#1D1A16',2.2)
  }
  // Caricatured Toulouse-Lautrec profile head turning toward Gigi
  const faceDir=turn>.45?(pt.x<480?1:-1):pt.dir
  local(0,-42,0,()=>{
   c.scale(faceDir,1)
   // Pointed nose & strong chin caricature
   wobbly([[-15,-22],[14,-20],[27,-3],[16,2],[19,14],[-14,18],[-19,-4]],'#EFC8A5','#1D1A16',2.8)
   // Expressive arched eyebrow & staring eye
   path('M2 -12Q10 -18 17 -11','#1D1A16',2.2)
   dot(10,-6,2.8,'#1D1A16');dot(11,-7,1,'#EFE3C3')
   if(pt.hat==='top'){
    // Waxed handlebar mustache + tall silk top hat
    path('M12 6Q20 3 26 8M10 7Q16 11 22 9','#1D1A16',2.3)
    wobbly([[-28,-22],[28,-22],[24,-28],[-24,-28]],'#1D1A16','#1D1A16',2.4)
    wobbly([[-18,-28],[-22,-78],[20,-78],[18,-28]],'#1D1A16','#1D1A16',2.6)
    line(-12,-70,-12,-34,'#EFE3C3aa',3.2)
   }else{
    // Rouge cheek dot + plumed Belle Epoque hat
    dot(2,2,5.5,'#E0602C77')
    path('M-26 -18Q0 -46 28 -18Q0 -10 -26 -18Z','#1D1A16')
    path('M-18 -26Q-42 -62 -6 -54Q14 -42 -4 -24Z','#F1C232')
    path('M-18 -26Q-42 -62 -6 -54','#1D1A16',2.4)
   }
   // Lorgnette or folding lace fan raised during Beat 2!
   if(pt.prop==='lorgnette'||pt.prop==='monocle'){
    const lift=turn
    local(18,18-lift*22,-.4+lift*.45,()=>{
     line(0,38,0,6,'#F1C232',3.2)
     ring(0,-2,9,'#1D1A16',2.8);dot(0,-2,7,'#EFE3C388')
    })
   }else{
    const open=turn
    local(16,24-open*14,-.35+open*.5,()=>{
     for(let f=-3;f<=3;f++){
      const fa=f*.18*(.25+.75*open)
      line(0,0,sin(fa)*36,-cos(fa)*36,'#1D1A16',2)
     }
     path(`M${-24*open} -28Q0 -42 ${24*open} -28L0 0Z`,'#F1C232')
     path(`M${-24*open} -28Q0 -42 ${24*open} -28`,'#1D1A16',2.4)
    })
   }
  })
 })
})

// White clothed bistro tables with champagne buckets along banquette edge
for(const tx of [196,742,882]){
 wobbly([[tx-54,368],[tx+54,368],[tx+62,438],[tx-62,438]],'#EFE3C3','#1D1A16',3.2)
 wobbly([[tx-54,368],[tx+54,368],[tx+48,382],[tx-48,382]],'#d9caa4','#1D1A16',2.2)
 // Champagne bottle & flute
 wobbly([[tx-14,370],[tx-10,334],[tx-2,334],[tx+2,370]],'#2C5954','#1D1A16',2.2)
 line(tx+18,370,tx+18,348,'#1D1A16',2.2);path(`M${tx+12} 348L${tx+18} 358L${tx+24} 348Z`,'#F1C232')
}

// HERO COUPLE: Gaston (top hat, cane, evening cloak) & Gigi (Cecil Beaton white gown) stepping forward
const walkIn=ease(phase(0.1,3.2)),settleHero=ease(phase(3.5,5.0))
const heroX=408+walkIn*72+settleHero*16
const heroY=342+walkIn*8
// Flat cast shadow plate under couple + crachis splatter shadow
path(`M${heroX-118} ${heroY+124}Q${heroX} ${heroY+98} ${heroX+128} ${heroY+126}Q${heroX+10} ${heroY+154} ${heroX-118} ${heroY+124}Z`,'#474822')
crachis(heroX+14,heroY+122,124,28,'#1D1A1666',95,901)

// Gaston (left of Gigi): tall silhouette, silk top hat, white bow tie, gold cane
local(heroX-62,heroY-12,sin(time*2.6)*.012*(1-settleHero),()=>{
 // Black evening tailcoat & trousers
 wobbly([[-36,134],[-42,10],[-32,-46],[0,-56],[34,-42],[44,12],[36,134]],'#1D1A16','#1D1A16',3.4)
 // Crisp white dress shirt front & waistcoat
 wobbly([[-12,-46],[2,14],[16,-44]],'#EFE3C3','#1D1A16',2.4)
 path('M-11 -42L13 -42L1 -32Z','#EFE3C3')
 // Orange-red boutonniere on lapel
 dot(-16,-24,5.5,'#E0602C');ring(-16,-24,5.5,'#1D1A16',1.8)
 // Gaston profile looking proudly toward Gigi
 wobbly([[-16,-96],[14,-94],[24,-78],[14,-72],[16,-56],[-14,-54],[-20,-74]],'#EFC8A5','#1D1A16',2.8)
 path('M2 -86Q10 -90 16 -84','#1D1A16',2.2);dot(10,-80,2.6,'#1D1A16')
 path('M10 -66Q16 -64 20 -68','#1D1A16',2)
 // Tall top hat
 wobbly([[-30,-94],[32,-94],[26,-102],[-26,-102]],'#1D1A16','#1D1A16',2.6)
 wobbly([[-20,-102],[-24,-154],[22,-154],[18,-102]],'#1D1A16','#1D1A16',2.8)
 line(-14,-146,-14,-108,'#EFE3C3bb',3.4)
 // Gold-headed walking cane
 line(-38,24,-54,132,'#1D1A16',4.2);dot(-38,22,6,'#F1C232');ring(-38,22,6,'#1D1A16',2)
})

// Gigi (center hero): Cecil Beaton ivory evening gown, coral-red sash, wide plumed hat, iconic wink!
local(heroX+28,heroY+2,-sin(time*2.2)*.014*(1-settleHero),()=>{
 // Sweeping bell-shaped Belle Epoque ivory gown with bold loaded brush contours
 wobbly([[-92,126],[-56,22],[-24,-46],[22,-46],[54,20],[102,124],[0,138]],'#EFE3C3','#1D1A16',4)
 // Gown pleated folds (dry brush lines)
 path('M-22 14Q-38 72 -58 124M4 12Q8 74 12 132M24 14Q46 70 72 122','#8E7581',2.4)
 crachis(-44,72,38,44,'#8E758166',65,311)
 // Vibrant orange-red waist sash & flowing bow ribbon
 wobbly([[-28,-10],[26,-10],[22,12],[-24,12]],'#E0602C','#1D1A16',3)
 wobbly([[20,6],[64,44],[44,64],[14,14]],'#E0602C','#1D1A16',2.8)
 // Long black opera gloves (one linked to Gaston's arm, one poised)
 wobbly([[-22,-42],[-58,-12],[-44,4],[-18,-22]],'#1D1A16','#1D1A16',2.6)
 wobbly([[20,-42],[56,-6],[44,10],[16,-20]],'#1D1A16','#1D1A16',2.6)
 // Neck & delicately caricatured face turning to camera in Beat 3
 wobbly([[-9,-62],[9,-62],[10,-44],[-10,-44]],'#EFC8A5','#1D1A16',2.4)
 wobbly([[-20,-96],[20,-96],[23,-68],[0,-56],[-22,-68]],'#EFC8A5','#1D1A16',3)
 // Cheek blush & crimson smile
 dot(-11,-70,5,'#E0602C66');dot(12,-70,5,'#E0602C66')
 path('M-7 -64Q0 -59 8 -64','#E0602C',2.6)
 // Eyes + iconic Gigi WINK at t = 4.55–5.25s!
 const wink=ease(phase(4.45,4.68))*(1-ease(phase(5.15,5.42)))
 const gazeShift=ease(phase(3.8,4.35))*3.2
 path('M-14 -84Q-8 -88 -3 -84','#1D1A16',2.2)
 dot(-8+gazeShift,-78,3.2,'#1D1A16');dot(-7+gazeShift,-79,1.1,'#EFE3C3')
 path('M3 -85Q9 -89 15 -84','#1D1A16',2.2)
 if(wink>.45){
  path('M4 -78Q10 -73 16 -78','#1D1A16',2.8)
 }else{
  dot(9+gazeShift,-78,3.2,'#1D1A16');dot(10+gazeShift,-79,1.1,'#EFE3C3')
 }
 // Dramatic tilted Belle Epoque picture hat with cream ostrich plumes & gold band
 local(0,-106,-.11+settleHero*.06,()=>{
  wobbly([[-68,4],[0,-18],[70,6],[0,14]],'#1D1A16','#1D1A16',3.2)
  wobbly([[-34,-8],[-26,-34],[26,-34],[34,-8]],'#1D1A16','#1D1A16',2.8)
  wobbly([[-32,-12],[32,-12],[30,-20],[-30,-20]],'#F1C232','#1D1A16',2.2)
  // Sweeping cream & coral ostrich plumes
  path('M-10 -24Q-58 -68 -86 -34Q-48 -24 -12 -14Z','#EFE3C3')
  path('M-10 -24Q-58 -68 -86 -34','#1D1A16',3)
  path('M14 -26Q56 -64 82 -26Q48 -18 12 -14Z','#E0602C')
  path('M14 -26Q56 -64 82 -26','#1D1A16',2.8)
 })
})

// Large foreground Lautrec cropped silhouette on extreme left (moves faster for shallow parallax!)
const fgShift=-(camX*.45)-p3*48
local(64+fgShift,468,0,()=>{
 wobbly([[-110,120],[-98,-128],[-28,-168],[46,-116],[62,120]],'#1D1A16','#1D1A16',3.6)
 // Cropped profile & hat brim
 wobbly([[-46,-234],[18,-230],[36,-202],[20,-192],[18,-162],[-46,-158]],'#1D1A16','#1D1A16',3.2)
 wobbly([[-82,-228],[58,-222],[44,-242],[-76,-244]],'#1D1A16','#1D1A16',3)
 wobbly([[-54,-242],[-58,-312],[32,-312],[28,-242]],'#1D1A16','#1D1A16',3)
 line(-34,-298,-34,-250,'#8E758188',4)
 crachis(58,-60,34,110,'#1D1A1652',70,777)
})
c.restore()

// Authentic Belle Epoque Maxim's poster title overlay (slanted lithograph display, no meta-labels)
const posterA=ease(phase(.4,1.5))
c.save();c.globalAlpha=posterA
local(792,86,-.075,()=>{
 wobbly([[-122,-32],[122,-32],[118,30],[-126,30]],'#1D1A16','#F1C232',2.8)
 text("MAXIM'S",0,7,40,'#EFE3C3','Georgia',900)
 text('PARIS · 1958',0,25,11,'#F1C232','Georgia',700)
})
c.restore()
// Crisp lithograph stone border
c.strokeStyle='#1D1A16';c.lineWidth=10;c.strokeRect(5,5,950,530)
c.strokeStyle='#F1C232';c.lineWidth=2;c.strokeRect(14,14,932,512)
```

### O32 · Ben-Hur

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Ben-Hur (1959) · 65mm widescreen 3D Circus Maximus chariot race
const texs=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg)
 if(T.SRGBColorSpace)map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4;texs.push(map);return map
}
function stdMat(props){return new T.MeshStandardMaterial(props)}

// Cobalt sky fading to warm sandy horizon via sky dome texture
const skyTex=surface(1024,512,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#1c4f94');g.addColorStop(.42,'#4b82bd')
 g.addColorStop(.68,'#d5c8a8');g.addColorStop(.86,'#e8bd7b');g.addColorStop(1,'#d99c58')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 // High sunlit desert cloud bands
 for(let i=0;i<24;i++){
  const cx=rand(i*11)*w,cy=90+rand(i*17)*150,cw=110+rand(i*5)*180
  const cg=p.createRadialGradient(cx,cy,6,cx,cy,cw)
  cg.addColorStop(0,'rgba(255,244,218,.42)');cg.addColorStop(1,'rgba(255,244,218,0)')
  p.fillStyle=cg;p.fillRect(cx-cw,cy-40,cw*2,80)
 }
})
const skyDome=new T.Mesh(new T.SphereGeometry(95,32,20),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false}))
scene.add(skyDome)
scene.fog=new T.FogExp2(0xe3b87d,.013)

// Hard high desert sun (~50 deg) + warm bounce
key.color.setHex(0xfff0cc);key.intensity=3.9;key.position.set(18,28,14)
const bounce=new T.DirectionalLight(0xe59d4b,1.25);bounce.position.set(-16,6,-14);scene.add(bounce)

// Procedural CanvasTextures: churned arena sand, fluted travertine stone, packed grandstand crowd, gilded bronze
const sandTex=surface(1024,1024,(p,w,h)=>{
 p.fillStyle='#d8a463';p.fillRect(0,0,w,h)
 // Concentric chariot wheel ruts
 p.strokeStyle='rgba(148,96,42,.38)'
 for(let r=120;r<490;r+=11){
  p.lineWidth=1.5+rand(r)*2.5;p.beginPath();p.arc(w/2,h/2,r,0,pi*2);p.stroke()
 }
 for(let i=0;i<28000;i++){
  p.fillStyle=i%3?'rgba(120,76,32,.14)':'rgba(255,232,182,.16)'
  p.fillRect(rand(i*7)*w,rand(i*13)*h,2.2,1.6)
 }
})
const marbleTex=surface(512,512,(p,w,h)=>{
 p.fillStyle='#e8cfa6';p.fillRect(0,0,w,h)
 // Fluted architectural courses & travertine pores
 for(let y=0;y<h;y+=32){
  p.fillStyle=y%64?'rgba(168,128,82,.22)':'rgba(255,245,222,.18)';p.fillRect(0,y,w,4)
  for(let x=0;x<w;x+=64){p.fillStyle='rgba(125,90,52,.24)';p.fillRect(x+(y%64?32:0),y,3,32)}
 }
 for(let i=0;i<4000;i++){p.fillStyle='rgba(110,78,44,.11)';p.fillRect(rand(i*17)*w,rand(i*29)*h,4,1.5)}
})
marbleTex.wrapS=marbleTex.wrapT=T.RepeatWrapping;marbleTex.repeat.set(3,1)

const crowdTex=surface(1024,256,(p,w,h)=>{
 p.fillStyle='#c99e6b';p.fillRect(0,0,w,h)
 const tunics=['#f2e5cc','#b83a28','#355d87','#d98e32','#7b3f2b','#e6c78c','#5c6e46']
 for(let row=0;row<6;row++){
  const ry=24+row*39
  p.fillStyle='rgba(78,52,28,.45)';p.fillRect(0,ry+18,w,6)
  for(let k=0;k<72;k++){
   const px=k*14.2+(row%2)*7+(rand(row*99+k)-.5)*3
   p.fillStyle=tunics[Math.floor(rand(row*71+k*13)*tunics.length)]
   p.fillRect(px-4,ry,8,18)
   p.fillStyle='#e2b386';p.beginPath();p.arc(px,ry-3,3.5,0,pi*2);p.fill()
  }
 }
})
crowdTex.wrapS=T.RepeatWrapping;crowdTex.repeat.set(8,1)

const graniteTex=surface(256,512,(p,w,h)=>{
 p.fillStyle='#8c3d2d';p.fillRect(0,0,w,h)
 for(let i=0;i<5000;i++){p.fillStyle=i%2?'rgba(225,165,120,.14)':'rgba(42,14,10,.22)';p.fillRect(rand(i*5)*w,rand(i*11)*h,2.5,2.5)}
 p.strokeStyle='rgba(235,190,104,.55)';p.lineWidth=3
 for(let y=40;y<h-40;y+=38){p.strokeRect(48,y,160,22)}
})
const goldTex=surface(256,256,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,w,h)
 g.addColorStop(0,'#f6cf6b');g.addColorStop(.5,'#c98c24');g.addColorStop(1,'#f2c557')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 for(let i=0;i<1600;i++){p.fillStyle='rgba(255,248,210,.15)';p.fillRect(rand(i*7)*w,rand(i*19)*h,3,1)}
})
const dustTex=surface(128,128,(p,w,h)=>{
 const g=p.createRadialGradient(64,64,6,64,64,60)
 g.addColorStop(0,'rgba(244,202,132,.85)');g.addColorStop(.55,'rgba(226,174,104,.38)');g.addColorStop(1,'rgba(226,174,104,0)')
 p.fillStyle=g;p.fillRect(0,0,w,h)
})

const marbleMat=stdMat({map:marbleTex,roughness:.66,metalness:.04})
const crowdMat=stdMat({map:crowdTex,roughness:.84})
const goldMat=stdMat({map:goldTex,roughness:.26,metalness:.76})
const graniteMat=stdMat({map:graniteTex,roughness:.54,metalness:.08})

// Circus Maximus arena floor
const floor=new T.Mesh(new T.CylinderGeometry(24,24,.5,72),stdMat({map:sandTex,roughness:.94}))
floor.position.set(0,-2.6,0);group.add(floor)

// Monumental oval tiered grandstands packed with Roman spectators + colonnade + imperial box
const trackRx=17.8,trackRz=15.6
for(let tier=0;tier<5;tier++){
 const tr=new T.Mesh(new T.CylinderGeometry(18.6+tier*1.35,17.8+tier*1.35,1.25,64,1,true),tier===0?marbleMat:crowdMat)
 tr.scale.set(1.12,1,.96);tr.position.set(0,-1.85+tier*1.12,0);tr.material.side=T.DoubleSide;group.add(tr)
}
// Upper travertine peristyle colonnade & entablature cornice
const cornice=new T.Mesh(new T.TorusGeometry(24.4,.52,10,72),marbleMat)
cornice.rotation.x=pi/2;cornice.scale.set(1.12,.96,1);cornice.position.set(0,8.2,0);group.add(cornice)
for(let i=0;i<56;i++){
 const a=i*2*pi/56,cx=cos(a)*26.8,cz=sin(a)*23.0
 const col=new T.Mesh(new T.CylinderGeometry(.36,.44,4.8,10),marbleMat)
 col.position.set(cx,5.7,cz);group.add(col)
 if(i%4===0){
  // Roman banner standards along upper rim
  const pole=new T.Mesh(new T.CylinderGeometry(.05,.05,2.4,6),goldMat)
  pole.position.set(cx,9.4,cz);group.add(pole)
  const flag=new T.Mesh(new T.BoxGeometry(.95,.6,.06),stdMat({color:i%8?0x9e251d:0xd98e2b,roughness:.6}))
  flag.position.set(cx,9.9,cz);flag.rotation.y=-a;group.add(flag)
 }
}
// Imperial Governor's Box with crimson canopy on far north side
const boxG=new T.Group();boxG.position.set(0,4.8,-22.4);group.add(boxG)
boxG.add(new T.Mesh(new T.BoxGeometry(8.2,1.2,3.4),marbleMat))
const canopy=new T.Mesh(new T.BoxGeometry(8.6,.35,3.8),stdMat({color:0x8c1f1a,roughness:.55}))
canopy.position.set(0,3.2,0);boxG.add(canopy)
for(const bx of [-3.6,-1.2,1.2,3.6]){
 const p=new T.Mesh(new T.CylinderGeometry(.22,.26,3.2,10),goldMat);p.position.set(bx,1.6,1.2);boxG.add(p)
}

// Central Spina: travertine barrier, red granite obelisk, gilded seated Colossus statue, and golden metae turning cones
const spina=new T.Group();spina.position.set(0,-1.8,0);group.add(spina)
const spWall=new T.Mesh(new T.BoxGeometry(11.6,1.65,3.2),marbleMat);spina.add(spWall)
const spCap=new T.Mesh(new T.BoxGeometry(12.2,.28,3.6),marbleMat);spCap.position.y=.94;spina.add(spCap)
for(const sx of [-5.8,5.8]){
 const end=new T.Mesh(new T.CylinderGeometry(1.6,1.6,1.65,24),marbleMat);end.position.set(sx,0,0);spina.add(end)
 // Triple golden Metae turning posts
 for(const [mx,mz] of [[sx*1.12,0],[sx*1.04,-.72],[sx*1.04,.72]]){
  const cone=new T.Mesh(new T.ConeGeometry(.34,3.4,12),goldMat);cone.position.set(mx,2.55,mz);spina.add(cone)
  const orb=new T.Mesh(new T.SphereGeometry(.22,10,8),goldMat);orb.position.set(mx,4.35,mz);spina.add(orb)
 }
}
// Red granite Egyptian obelisk on spina
const obPed=new T.Mesh(new T.BoxGeometry(1.8,1.5,1.8),marbleMat);obPed.position.set(-2.6,1.6,0);spina.add(obPed)
const obShaft=new T.Mesh(new T.CylinderGeometry(.28,.58,7.6,4),graniteMat);obShaft.position.set(-2.6,6.1,0);obShaft.rotation.y=pi/4;spina.add(obShaft)
const obTip=new T.Mesh(new T.ConeGeometry(.28,.65,4),goldMat);obTip.position.set(-2.6,10.2,0);obTip.rotation.y=pi/4;spina.add(obTip)

// Towering Gilded Seated Colossus Statue (the iconic Ben-Hur 1959 poster centerpiece!)
const colG=new T.Group();colG.position.set(1.8,1.0,0);spina.add(colG)
const throne=new T.Mesh(new T.BoxGeometry(2.6,2.8,2.6),marbleMat);throne.position.y=1.4;colG.add(throne)
const tBack=new T.Mesh(new T.BoxGeometry(2.6,4.2,.5),marbleMat);tBack.position.set(0,3.6,-1.05);colG.add(tBack)
const cTorso=new T.Mesh(new T.CylinderGeometry(.78,1.02,3.4,14),goldMat);cTorso.position.set(0,4.2,.1);colG.add(cTorso)
const cHead=new T.Mesh(new T.SphereGeometry(.62,16,14),goldMat);cHead.position.set(0,6.45,.15);colG.add(cHead)
const cCrown=new T.Mesh(new T.CylinderGeometry(.7,.58,.45,12),goldMat);cCrown.position.set(0,6.95,.15);colG.add(cCrown)
const cLaps=new T.Mesh(new T.BoxGeometry(1.9,1.05,1.8),goldMat);cLaps.position.set(0,2.8,.85);colG.add(cLaps)
const cArmL=new T.Mesh(new T.CylinderGeometry(.24,.28,2.3,10),goldMat);cArmL.position.set(-1.15,4.9,.4);cArmL.rotation.z=.55;colG.add(cArmL)
const cArmR=new T.Mesh(new T.CylinderGeometry(.24,.28,2.4,10),goldMat);cArmR.position.set(1.18,5.1,.5);cArmR.rotation.z=-.68;colG.add(cArmR)
const cStaff=new T.Mesh(new T.CylinderGeometry(.08,.08,6.2,8),goldMat);cStaff.position.set(1.85,4.8,.7);colG.add(cStaff)

// Articulated Quadriga Chariot Builder (4 galloping horses + spinning spoked bronze wheels + driver!)
function makeQuadriga(chariotCol,horseCol,cloakCol,spiked){
 const q=new T.Group();group.add(q)
 // Curved Roman chariot car (lathed semi-cylinder front shield + floor)
 const carBody=new T.Mesh(new T.CylinderGeometry(.78,.72,1.18,16,1,false,-pi*.65,pi*1.3),stdMat({color:chariotCol,roughness:.36,metalness:.32}))
 carBody.position.set(0,.98,0);carBody.rotation.y=pi;q.add(carBody)
 const rimTrim=new T.Mesh(new T.TorusGeometry(.78,.06,8,20,pi*1.3),goldMat)
 rimTrim.rotation.x=pi/2;rimTrim.rotation.z=-pi*.15;rimTrim.position.set(0,1.56,0);q.add(rimTrim)
 const axle=new T.Mesh(new T.CylinderGeometry(.07,.07,2.2,8),goldMat)
 axle.rotation.z=pi/2;axle.position.set(0,.56,0);q.add(axle)

 // Spinning spoked bronze wheels (+ Messala's serrated war spikes!)
 const wheels=[]
 for(const sx of [-1.04,1.04]){
  const wg=new T.Group();wg.position.set(sx,.56,0);q.add(wg)
  const tire=new T.Mesh(new T.TorusGeometry(.56,.075,8,22),goldMat);tire.rotation.y=pi/2;wg.add(tire)
  for(let sp=0;sp<6;sp++){
   const spoke=new T.Mesh(new T.CylinderGeometry(.028,.028,1.08,6),goldMat)
   spoke.rotation.x=sp*pi/6;wg.add(spoke)
  }
  if(spiked){
   const hub=new T.Mesh(new T.ConeGeometry(.14,.62,6),stdMat({color:0x4b4a4e,metalness:.88,roughness:.22}))
   hub.rotation.z=sx>0?-pi/2:pi/2;hub.position.x=sx>0?.32:-.32;wg.add(hub)
  }
  wheels.push(wg)
 }

 // Charioteer hero in saturated cloak (Ben-Hur orange #D97757, Messala crimson-dark)
 const drv=new T.Group();drv.position.set(0,1.25,.12);q.add(drv)
 drv.add(new T.Mesh(new T.CylinderGeometry(.24,.32,.95,10),stdMat({color:cloakCol,roughness:.52})))
 const head=new T.Mesh(new T.SphereGeometry(.2,12,10),stdMat({color:0xe5b48a,roughness:.55}));head.position.set(0,.68,0);drv.add(head)
 const band=new T.Mesh(new T.TorusGeometry(.19,.035,6,14),stdMat({color:0xf4ecdc,roughness:.6}));band.rotation.x=pi/2;band.position.set(0,.74,0);drv.add(band)
 const cape=new T.Mesh(new T.PlaneGeometry(.75,1.25),stdMat({color:cloakCol,roughness:.6,side:T.DoubleSide}))
 cape.position.set(0,.2,.42);cape.rotation.x=.42;drv.add(cape)
 const whipArm=new T.Group();whipArm.position.set(.3,.42,-.08);drv.add(whipArm)
 const arm=new T.Mesh(new T.CylinderGeometry(.055,.06,.55,8),stdMat({color:0xe5b48a,roughness:.55}));arm.position.set(.15,.22,0);arm.rotation.z=-.6;whipArm.add(arm)
 const whip=new T.Mesh(new T.CylinderGeometry(.014,.025,1.35,6),stdMat({color:0x3a2416,roughness:.7}));whip.position.set(.45,.75,-.2);whip.rotation.z=-.35;whipArm.add(whip)

 // Four articulated galloping horses abreast
 const hMat=stdMat({color:horseCol,roughness:.56}),maneMat=stdMat({color:horseCol===0xf5efe2?0xdfd3be:0x1b1512,roughness:.7})
 const horses=[]
 for(let h=0;h<4;h++){
  const hx=(h-1.5)*.64,hg=new T.Group();hg.position.set(hx,.92,-2.65);q.add(hg)
  const torso=new T.Mesh(new T.CylinderGeometry(.24,.26,1.38,10),hMat);torso.rotation.x=pi/2;hg.add(torso)
  const chest=new T.Mesh(new T.SphereGeometry(.26,10,8),hMat);chest.position.set(0,.02,-.65);hg.add(chest)
  const rump=new T.Mesh(new T.SphereGeometry(.27,10,8),hMat);rump.position.set(0,.04,.64);hg.add(rump)
  const neck=new T.Mesh(new T.CylinderGeometry(.13,.21,.76,10),hMat);neck.position.set(0,.44,-.88);neck.rotation.x=.52;hg.add(neck)
  const snout=new T.Mesh(new T.BoxGeometry(.18,.22,.52),hMat);snout.position.set(0,.72,-1.18);snout.rotation.x=.22;hg.add(snout)
  const mane=new T.Mesh(new T.BoxGeometry(.08,.56,.14),maneMat);mane.position.set(0,.52,-.72);mane.rotation.x=.52;hg.add(mane)
  const legs=[]
  for(const [lx,lz] of [[-.11,-.48],[.11,-.48],[-.11,.52],[.11,.52]]){
   const lg=new T.Group();lg.position.set(lx,-.14,lz);hg.add(lg)
   const lm=new T.Mesh(new T.CylinderGeometry(.055,.042,.82,8),hMat);lm.position.y=-.38;lg.add(lm)
   legs.push(lg)
  }
  horses.push({hg,legs,ph:h*.65})
 }
 // Reins connecting chariot to horse team
 const pole=new T.Mesh(new T.CylinderGeometry(.04,.05,2.7,6),goldMat);pole.rotation.x=pi/2;pole.position.set(0,.78,-1.4);q.add(pole)
 return {q,wheels,horses,cape,whipArm}
}

const benHur=makeQuadriga(0xf2e4c8,0xf5efe2,0xd97757,false)
const messala=makeQuadriga(0x6e1e18,0x2a211c,0x8c231c,true)

// Golden dust billows & wheel clash sparks
const dustMat=new T.SpriteMaterial({map:dustTex,transparent:true,opacity:.68,depthWrite:false})
const dusts=[]
for(let i=0;i<36;i++){
 const sp=new T.Sprite(dustMat);const sc=1.6+rand(i*7)*2.4;sp.scale.set(sc,sc*.75,1);group.add(sp)
 dusts.push({sp,off:i*.045,team:i%2,spread:(rand(i*13)-.5)*2.2,h:rand(i*19)*1.3})
}
const sparkMat=new T.MeshBasicMaterial({color:0xffe484})
const sparks=[]
for(let i=0;i<18;i++){
 const sm=new T.Mesh(new T.BoxGeometry(.06,.06,.34),sparkMat);group.add(sm)
 sparks.push({sm,vx:(rand(i*5)-.5)*2.4,vy:.6+rand(i*11)*2.2,vz:(rand(i*17)-.5)*2.4})
}

// Oval track coordinates helper
const trackPos=(ang,lane)=>{
 const rx=11.8+lane,rz=9.4+lane
 return [cos(ang)*rx,-2.34,sin(ang)*rz]
}
const trackRot=(ang,lane)=>{
 const rx=11.8+lane,rz=9.4+lane
 const dx=-sin(ang)*rx,dz=cos(ang)*rz
 return Math.atan2(-dx,-dz)
}

function update(tt){
 const s=tt*params.speed
 const p1=ease(clamp(s/2.0)),p2=ease(clamp((s-2.0)/1.9)),p3=ease(clamp((s-3.9)/2.1))
 // Chariots race counter-clockwise; Ben-Hur overtakes Messala through Beat 2->3!
 const aBase=.22+s*.42
 const aBen=aBase-.16+ease(clamp((s-1.2)/3.8))*.36
 const aMes=aBase+.04
 const laneBen=1.45-ease(clamp((s-1.8)/1.4))*.35+ease(clamp((s-3.5)/1.5))*.25
 const laneMes=-1.65+ease(clamp((s-1.8)/1.4))*.35

 const [bx,by,bz]=trackPos(aBen,laneBen)
 benHur.q.position.set(bx,by,bz);benHur.q.rotation.y=trackRot(aBen,laneBen)
 const [mx,my,mz]=trackPos(aMes,laneMes)
 messala.q.position.set(mx,my,mz);messala.q.rotation.y=trackRot(aMes,laneMes)

 // Animate wheels, galloping horses, capes & whip
 ;[benHur,messala].forEach((team,ti)=>{
  team.wheels.forEach(w=>{w.rotation.x=-s*13})
  team.cape.rotation.x=.52+sin(s*14+ti)*.18
  team.whipArm.rotation.x=sin(s*7.5+ti*2)*.48
  team.horses.forEach(h=>{
   const cy=s*11.5+h.ph
   h.hg.position.y=.92+Math.abs(sin(cy))*.22
   h.hg.rotation.x=sin(cy)*.12
   h.legs[0].rotation.x=sin(cy)*.78;h.legs[1].rotation.x=sin(cy+.4)*.78
   h.legs[2].rotation.x=-sin(cy)*.75;h.legs[3].rotation.x=-sin(cy+.4)*.75
  })
 })

 // Dust billows trailing both quadrigas
 dusts.forEach(d=>{
  const a=(d.team?aMes:aBen)-d.off*2.8
  const ln=(d.team?laneMes:laneBen)+d.spread*.55
  const [dx,dy,dz]=trackPos(a,ln)
  d.sp.position.set(dx,dy+.7+d.h+d.off*1.6,dz)
 })

 // Wheel clash sparks during Beat 2 tight duel (2.1s - 3.9s)
 const clash=ease(clamp((s-2.0)/.35))*(1-ease(clamp((s-3.85)/.35)))
 const sx=(bx+mx)/2,sz=(bz+mz)/2
 sparks.forEach((sp,i)=>{
  sp.sm.visible=clash>.05
  const cy=(s*5+i*.19)%1
  sp.sm.position.set(sx+sp.vx*cy*.9,-1.7+sp.vy*cy-1.1*cy*cy,sz+sp.vz*cy*.9)
  sp.sm.rotation.set(cy*6,i,cy*4)
 })

 // 3-Act Camera Blocking (always inside Circus Maximus inner perimeter!):
 // Act 1 (0-2s): High aerial wide dive over Circus Maximus grandstands & turn
 // Act 2 (2-3.9s): Low ground-level wheel-to-wheel tracking shot beside Ben-Hur & Messala
 // Act 3 (3.9-6s): Iconic low-angle poster shot inside track framing Ben-Hur's white team under the Gilded Colossus!
 const fx=-sin(aBen),fz=cos(aBen)
 const nx=cos(aBen),nz=sin(aBen)
 let cx,cy,cz,tx,ty,tz,fov
 if(s<2.0){
  const k=p1
  cx=bx*.78+nx*(10.5-k*4.2)-fx*(9.5-k*4.5)
  cy=13.2-k*8.6
  cz=bz*.78+nz*(10.5-k*4.2)-fz*(9.5-k*4.5)
  tx=bx*.52;ty=.5-k*.8;tz=bz*.52
  fov=42-k*4
 }else if(s<3.9){
  const k=p2
  cx=bx+nx*(4.4-k*.4)+fx*(1.8+k*3.2)
  cy=.95-k*.45+sin(s*16)*.04
  cz=bz+nz*(4.4-k*.4)+fz*(1.8+k*3.2)
  tx=(bx+mx)*.5+fx*1.2;ty=-.85;tz=(bz+mz)*.5+fz*1.2
  fov=37-k*3
 }else{
  const k=p3
  // Stay cleanly inside the arena perimeter (offset slightly outward+ahead, clamped to inner track radius)
  cx=bx+nx*(3.6-k*.5)+fx*(6.8+k*1.6)
  cy=-.55+k*.85
  cz=bz+nz*(3.6-k*.5)+fz*(6.8+k*1.6)
  tx=bx*.42+1.2;ty=1.35+k*.45;tz=bz*.42
  fov=36+k*5
 }
 camera.fov=fov/params.zoom;camera.updateProjectionMatrix()
 camera.position.set(cx,cy,cz);camera.lookAt(tx,ty,tz)
}
return {scene,camera,update,dispose(){texs.forEach(tx=>tx.dispose())}}
})

// 1920x1080 65mm film overlay: warm dust motes, subtle grain, Ultra Panavision letterbox
c.save()
c.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0)
const gf=Math.floor(time*24)
const weaveX=(rand(gf*13)-.5)*1.8,weaveY=(rand(gf*29)-.5)*1.4
c.translate(weaveX,weaveY)
// Warm Technicolor edge contrast & sunlit dust flecks
const vig=c.createRadialGradient(960,540,480,960,540,1120)
vig.addColorStop(0,'rgba(255,220,150,0)');vig.addColorStop(1,'rgba(36,20,8,.34)')
c.fillStyle=vig;c.fillRect(0,90,1920,900)
for(let i=0;i<240;i++){
 c.fillStyle=i%3?'rgba(255,228,168,.24)':'rgba(48,28,12,.14)'
 c.fillRect((rand(i*17+gf*.1)*1920+time*72)%1920,96+rand(i*31+gf*.07)*888,2.5,2.2)
}
c.fillStyle='#100b07';c.fillRect(-10,-10,1940,104);c.fillRect(-10,986,1940,104)
c.fillStyle='#f0cf88';c.font='700 26px "Georgia",serif';c.textAlign='left';c.fillText('BEN-HUR',84,1046)
c.fillStyle='#d8cbb2';c.font='600 18px "Georgia",serif';c.textAlign='right';c.fillText('CIRCUS MAXIMUS · ROMA · MCMLIX',1836,1046)
c.restore()
```

### O33 · The Apartment

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// The Apartment (1960) · Saul Bass crisp white-line 1-point perspective hall + hard cut to overhead grid
// Strict B&W flat steps (#140F0D -> #F4F1E8) + ONE warm orange-red accent (#E2472A) ONLY!
const cutOverhead=time>=3.92
const vpX=480,vpY=232

if(!cutOverhead){
 // === ACT 1 (0–2.0s) & ACT 2 (2.0–3.92s): Black -> white Bass lines -> flat grey hall -> fast push to Baxter & key ===
 const lineP=ease(phase(0,1.45))
 const fillP=ease(phase(.85,2.05))
 const lampP=ease(phase(1.15,2.25))
 const pushP=ease(phase(2.05,3.88))
 const keyLift=ease(phase(2.15,3.25))

 bg('#140F0D')
 c.save()
 // Fast push-in toward front-center Baxter desk during Beat 2
 const z=1+pushP*.64,panY=pushP*52
 c.translate(vpX,vpY);c.scale(z,z);c.translate(-vpX,-vpY-panY)

 // Flat B&W room planes fill in cleanly across 4-5 even steps (#140F0D, #3A3734, #7E7A74, #C6C2B9, #F4F1E8)
 if(fillP>.01){
  c.save();c.globalAlpha=fillP
  // Ceiling (light grey #D8D4CB)
  path(`M-80 -40L1040 -40L${vpX+96} ${vpY-56}L${vpX-96} ${vpY-56}Z`,'#D8D4CB')
  // Left & right walls (#9A968E)
  path(`M-80 -40L${vpX-96} ${vpY-56}L${vpX-96} ${vpY+48}L-80 580Z`,'#9A968E')
  path(`M1040 -40L${vpX+96} ${vpY-56}L${vpX+96} ${vpY+48}L1040 580Z`,'#9A968E')
  // Back wall (#585550) with window grid
  box(vpX-96,vpY-56,192,104,'#585550')
  for(let wx=0;wx<6;wx++)box(vpX-84+wx*29,vpY-44,20,38,'#F4F1E8')
  // Floor (#383532)
  path(`M-80 580L${vpX-96} ${vpY+48}L${vpX+96} ${vpY+48}L1040 580Z`,'#383532')
  c.restore()
 }

 // Saul Bass crisp white perspective lines shooting out from vanishing point (1/800 width ~ 1.25px)
 const rays=[
  [-80,-40],[140,-40],[310,-40],[480,-40],[650,-40],[820,-40],[1040,-40],
  [-80,580],[100,580],[280,580],[480,580],[680,580],[860,580],[1040,580],
  [-80,140],[-80,340],[1040,140],[1040,340]
 ]
 const wireCol=fillP>.55?'#140F0D99':'#F4F1E8dd'
 rays.forEach(([tx,ty],i)=>{
  const f=clamp(lineP*1.4-i*.028)
  if(f>0)line(vpX,vpY,vpX+(tx-vpX)*f,vpY+(ty-vpY)*f,wireCol,1.25)
 })

 // Concentric perspective architectural frames + ceiling fluorescent strips switching on row by row!
 for(let d=0;d<8;d++){
  const f=clamp(lineP*1.45-d*.08)
  if(f<=0)continue
  const tDepth=(d+1)/8,k=.19+tDepth*tDepth*.95
  const rw=960*k,rh=540*k
  c.strokeStyle=fillP>.55?'#140F0D88':'#F4F1E8aa';c.lineWidth=1.2
  c.strokeRect(vpX-rw/2,vpY-rh/2,rw,rh)
  // Ceiling fluorescent light banks snapping ON from back to front
  const rowLit=clamp((lampP*1.5)-d*.11)
  if(rowLit>.05){
   c.save();c.globalAlpha=rowLit
   for(let col=-2;col<=2;col++){
    const lx=vpX+col*rw*.195-rw*.055,ly=vpY-rh*.455,lw=rw*.11,lh=Math.max(2.5,rh*.028)
    box(lx,ly,lw,lh,'#F4F1E8')
    c.strokeStyle='#140F0D';c.lineWidth=1;c.strokeRect(lx,ly,lw,lh)
   }
   c.restore()
  }
 }

 // Repeating 1-point perspective insurance office desks & flat two-tone clerks (6 rows × 5 columns)
 for(let row=0;row<6;row++){
  const dep=(row+1)/6
  const rowIn=clamp(fillP*1.45-row*.10)
  if(rowIn<=0)continue
  const yBase=vpY+48+dep*dep*252
  const deskW=44+dep*114,deskH=14+dep*40,gapX=deskW*1.32
  c.save();c.globalAlpha=rowIn
  for(let col=-2;col<=2;col++){
   const cx=vpX+col*gapX
   const isBaxter=(row===5&&col===0)
   // Clerk seated behind desk (flat two-tone B&W shape)
   if(!isBaxter){
    const sc=.24+dep*.56
    local(cx,yBase-deskH*.36,0,()=>{
     c.scale(sc,sc)
     const typeBob=sin(time*11+row*3+col*5)*1.8
     // Suit shoulders (#221F1D) & white shirt collar (#F4F1E8)
     path('M-28 24L-24 -14Q0 -22 24 -14L28 24Z','#221F1D')
     path('M-28 24L-24 -14Q0 -22 24 -14L28 24','#140F0D',1.6)
     path('M-7 -15L0 2L7 -15Z','#F4F1E8')
     // Head (#C6C2B9) + dark hair cap
     dot(0,-30+typeBob,12,'#C6C2B9');ring(0,-30+typeBob,12,'#140F0D',1.6)
     path(`M-12 ${-32+typeBob}Q0 ${-48+typeBob} 12 ${-32+typeBob}Z`,'#140F0D')
    })
   }
   // Steel office desk top (#C6C2B9) + front panel (#6E6B65) + crisp dark 1/600 outline
   box(cx-deskW/2,yBase-deskH*.22,deskW,deskH*.24,'#C6C2B9')
   box(cx-deskW/2,yBase,deskW,deskH*.78,row%2?'#6E6B65':'#5C5954')
   c.strokeStyle='#140F0D';c.lineWidth=1.5
   c.strokeRect(cx-deskW/2,yBase-deskH*.22,deskW,deskH)
   // Adding machine + paper stack on desk
   box(cx-deskW*.36,yBase-deskH*.42,deskW*.22,deskH*.24,'#2C2927')
   c.strokeRect(cx-deskW*.36,yBase-deskH*.42,deskW*.22,deskH*.24)
   box(cx+deskW*.14,yBase-deskH*.28,deskW*.22,deskH*.12,'#F4F1E8')
  }
  c.restore()
 }

 // HERO: C.C. Baxter at front-center desk (bowler hat, dark suit, ONLY warm orange-red #E2472A figure tie/accent & key tag!)
 if(fillP>.15){
  c.save();c.globalAlpha=clamp(fillP*1.2)
  local(vpX,vpY+262,0,()=>{
   // Baxter's shoulders & charcoal suit jacket
   path('M-52 54L-44 -14Q0 -28 44 -14L52 54Z','#1D1A18')
   path('M-52 54L-44 -14Q0 -28 44 -14L52 54','#140F0D',2)
   // White shirt collar & sole orange-red tie accent
   path('M-14 -18L0 14L14 -18Z','#F4F1E8')
   path('M-4 -14L4 -14L6 20L0 26L-6 20Z','#E2472A')
   // Head & classic bowler hat
   dot(0,-42,20,'#E2DED5');ring(0,-42,20,'#140F0D',2)
   dot(-7,-44,2.4,'#140F0D');dot(7,-44,2.4,'#140F0D')
   path('M-6 -33Q0 -30 6 -33','#140F0D',1.8)
   // Bowler hat dome + curled brim
   path('M-24 -54Q-22 -84 0 -84Q22 -84 24 -54Z','#140F0D')
   box(-34,-57,68,6,'#140F0D',3)
   line(-18,-58,18,-58,'#E2472A',2.4)
   // Raised arm holding THE APARTMENT KEY & #E2472A diamond key tag ("51 W 67")!
   const ky=18-keyLift*74,kx=48+keyLift*10
   path(`M38 14L${kx} ${ky+16}`,'#1D1A18',12)
   dot(kx,ky+14,8,'#E2DED5');ring(kx,ky+14,8,'#140F0D',1.6)
   local(kx+6,ky-8,-.18+keyLift*.18,()=>{
    // Gleaming white-steel key
    ring(0,0,10,'#F4F1E8',3.5);ring(0,0,10,'#140F0D',1.2)
    line(10,0,40,0,'#F4F1E8',3.8);line(26,0,26,9,'#F4F1E8',3.2);line(35,0,35,10,'#F4F1E8',3.2)
    // Iconic #E2472A diamond fob tag ("51 W 67")
    ring(-11,10,5,'#F4F1E8',1.8)
    path('M-14 14L-40 42L-14 70L12 42Z','#E2472A')
    path('M-14 14L-40 42L-14 70L12 42Z','#140F0D',2)
    text('51',-14,38,11,'#F4F1E8','Helvetica Neue',900)
    text('W 67',-14,50,9,'#F4F1E8','Helvetica Neue',800)
   })
  })
  c.restore()
 }
 c.restore()
}else{
 // === ACT 3 (3.92–6.0s): HARD CUT TO STRICT TOP-DOWN OVERHEAD SAUL BASS DESK GRID ===
 const ohP=ease(phase(3.92,6.0))
 const z2=1+ohP*.58
 bg('#2B2826')
 c.save()
 c.translate(480,270);c.scale(z2,z2);c.translate(-480,-270)
 // Crisp overhead floor tile grid
 for(let x=-120;x<1080;x+=48)line(x,-80,x,620,'#3D3A36',1.1)
 for(let y=-80;y<620;y+=48)line(-120,y,1080,y,'#3D3A36',1.1)

 // Strict 5x3 architectural mosaic of overhead desks (grid becoming Saul Bass pattern!)
 const cols=5,rows=3,cw=186,ch=164
 for(let r=0;r<rows;r++){
  for(let col=0;col<cols;col++){
   const dx=480+(col-2)*cw,dy=270+(r-1)*ch
   const center=(r===1&&col===2)
   // Cast crisp shadow block
   box(dx-62+7,dy-40+7,124,80,'#140F0D')
   // Desk surface (clean light-mid grey flat plate)
   box(dx-62,dy-40,124,80,center?'#E6E2D8':'#B8B4AC')
   c.strokeStyle='#140F0D';c.lineWidth=2.2;c.strokeRect(dx-62,dy-40,124,80)
   // Overhead swivel chair behind desk
   dot(dx,dy+56,18,'#524F4B');ring(dx,dy+56,18,'#140F0D',2)
   // Typewriter, blotter & paper sheets
   box(dx-50,dy-28,34,26,'#353230');c.strokeRect(dx-50,dy-28,34,26)
   box(dx+22,dy-26,28,34,'#F4F1E8');c.strokeRect(dx+22,dy-26,28,34)
   line(dx+27,dy-16,dx+44,dy-16,'#140F0D',1.3);line(dx+27,dy-9,dx+42,dy-9,'#140F0D',1.3)

   if(center){
    // Center desk hero: Baxter's bowler hat + glowing solitary #E2472A apartment key & "51 W 67" diamond tag!
    local(dx-18,dy+8,-.14,()=>{
     // Overhead black bowler hat with white hatband glint
     dot(0,0,26,'#140F0D');ring(0,0,26,'#F4F1E8',1.4)
     dot(0,0,17,'#262321');ring(0,0,17,'#E2472A',2.4)
     path('M-10 -6Q-2 -14 8 -9','#F4F1E866',2.2)
    })
    const keySpin=-.28+sin(time*2.8)*.06
    local(dx+20,dy+6,keySpin,()=>{
     // Key shadow
     path('M-4 -2L34 -2L34 5L-4 5Z','#140F0D55')
     // Gleaming brass-white key
     ring(-10,0,11,'#F4F1E8',4);ring(-10,0,11,'#140F0D',1.6)
     line(1,0,36,0,'#F4F1E8',4.4);line(22,0,22,10,'#F4F1E8',3.4);line(31,0,31,11,'#F4F1E8',3.4)
     // Solitary #E2472A orange-red key tag!
     path('M-22 4L-54 34L-22 64L10 34Z','#E2472A')
     path('M-22 4L-54 34L-22 64L10 34Z','#140F0D',2.2)
     dot(-22,14,3,'#F4F1E8')
     text('51 W 67',-22,38,10.5,'#F4F1E8','Helvetica Neue',900)
    })
   }
  }
 }
 c.restore()
}

// Clean Saul Bass title bar (strictly B&W + one #E2472A accent bar)
const tShow=ease(phase(.45,1.3))
c.save();c.globalAlpha=tShow
box(36,28,266,44,'#140F0D')
c.strokeStyle='#F4F1E8';c.lineWidth=1.6;c.strokeRect(36,28,266,44)
box(36,28,8,44,'#E2472A')
text('THE APARTMENT',175,56,21,'#F4F1E8','Helvetica Neue',800)
c.restore()

// Light 1960 B&W film grain & soft vignette
const vf=c.createRadialGradient(480,270,220,480,270,560)
vf.addColorStop(0,'rgba(20,15,13,0)');vf.addColorStop(1,'rgba(20,15,13,.38)')
box(0,0,960,540,vf)
noise(650,'#ffffff16')
```

### O34 · West Side Story

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// West Side Story (1961) · Stylized Technicolor 3D Upper West Side stage set
const texs=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg)
 if(T.SRGBColorSpace)map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4;texs.push(map);return map
}
function stdMat(props){return new T.MeshStandardMaterial(props)}

// Hand-painted fiery red-orange #E0481E Technicolor sky with gold-edged clouds & violet zenith rim
const skyTex=surface(1024,512,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#4f2042');g.addColorStop(.18,'#a32920')
 g.addColorStop(.52,'#E0481E');g.addColorStop(.82,'#f27d29');g.addColorStop(1,'#f8b048')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 for(let i=0;i<18;i++){
  const cx=rand(i*13)*w,cy=130+rand(i*19)*210,cw=130+rand(i*7)*190,ch=18+rand(i*5)*22
  p.fillStyle='rgba(255,214,112,.38)'
  p.beginPath();p.ellipse(cx,cy+5,cw,ch,0,0,pi*2);p.fill()
  p.fillStyle='rgba(176,38,20,.45)'
  p.beginPath();p.ellipse(cx,cy,cw*.92,ch*.85,0,0,pi*2);p.fill()
 }
})
scene.add(new T.Mesh(new T.SphereGeometry(88,28,18),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false})))
scene.fog=new T.Fog(0xd84c22,18,62)

// Theatrical studio lighting: low raking warm sunset sun + 1/4 cool indigo fill
key.color.setHex(0xffb45c);key.intensity=3.6;key.position.set(-12,7,8)
const rimSun=new T.DirectionalLight(0xff5226,2.1);rimSun.position.set(8,4,-18);scene.add(rimSun)
const coolFill=new T.DirectionalLight(0x4b5fa8,.95);coolFill.position.set(6,8,14);scene.add(coolFill)

// Procedural CanvasTextures: textured NYC tenement brick, asphalt playground with chalk court, tar roof
function makeBrickTex(baseHex,darkHex,litSeed){
 return surface(512,512,(p,w,h)=>{
  p.fillStyle=baseHex;p.fillRect(0,0,w,h)
  // Running-bond brickwork courses
  for(let row=0;row<32;row++){
   const y=row*16
   p.fillStyle='rgba(36,16,12,.32)';p.fillRect(0,y,w,2)
   for(let col=0;col<12;col++){
    const x=col*44+(row%2?22:0)
    p.fillStyle=rand(row*37+col*13+litSeed)>.5?darkHex:'rgba(255,150,90,.12)'
    p.fillRect(x+1,y+2,41,12)
    p.fillStyle='rgba(36,16,12,.26)';p.fillRect(x,y,2,16)
   }
  }
  // Stone cornice bands & recessed apartment windows with pale stone lintels/sills
  for(let fl=0;fl<4;fl++){
   const wy=26+fl*122
   for(let wc=0;wc<2;wc++){
    const wx=wc?286:84
    p.fillStyle='#5c3a2d';p.fillRect(wx-8,wy-10,148,14) // stone lintel
    p.fillStyle='#1f1414';p.fillRect(wx,wy,132,92) // window opening
    const lit=rand(litSeed*19+fl*7+wc)>.38
    p.fillStyle=lit?'#ffcf6e':'#2f2432';p.fillRect(wx+8,wy+8,116,76)
    // Window muntins + sash bar
    p.fillStyle='#241818';p.fillRect(wx+8,wy+44,116,6);p.fillRect(wx+63,wy+8,6,76)
    p.fillStyle='#8c6552';p.fillRect(wx-10,wy+92,152,12) // projecting stone sill
   }
  }
 })
}
const brickMats=[
 stdMat({map:makeBrickTex('#8f2e1e','#6d2015',1),roughness:.84}),
 stdMat({map:makeBrickTex('#78281c','#571a12',2),roughness:.86}),
 stdMat({map:makeBrickTex('#a33922','#7d2817',3),roughness:.82})
]
const streetTex=surface(512,1024,(p,w,h)=>{
 p.fillStyle='#2b2325';p.fillRect(0,0,w,h)
 for(let i=0;i<9000;i++){p.fillStyle=i%2?'rgba(255,175,110,.06)':'rgba(10,6,8,.18)';p.fillRect(rand(i*5)*w,rand(i*13)*h,3,3)}
 // Chalk playground basketball & hopscotch court lines (graphic match to Saul Bass grid!)
 p.strokeStyle='#ebd9b5';p.lineWidth=6
 p.strokeRect(48,80,w-96,h-160)
 p.beginPath();p.moveTo(48,h/2);p.lineTo(w-48,h/2);p.stroke()
 p.beginPath();p.arc(w/2,h/2,76,0,pi*2);p.stroke()
 p.strokeRect(156,80,w-312,180);p.strokeRect(156,h-260,w-312,180)
})
const ironMat=stdMat({color:0x171213,roughness:.44,metalness:.52})
const woodMat=stdMat({color:0x66402e,roughness:.88})
const stoneMat=stdMat({color:0x52342c,roughness:.82})

// Street & raised sidewalks
const street=new T.Mesh(new T.BoxGeometry(11.6,.3,58),stdMat({map:streetTex,roughness:.88}))
street.position.set(0,-2.1,-16);group.add(street)
for(const sx of [-6.4,6.4]){
 const walk=new T.Mesh(new T.BoxGeometry(2.2,.44,58),stoneMat);walk.position.set(sx,-1.96,-16);group.add(walk)
}

// Tenement canyon with dense brick facades, cornices, wrought-iron ZIGZAG fire escapes, clotheslines & rooftop water towers
for(let i=0;i<14;i++){
 const side=i%2?1:-1,row=Math.floor(i/2)
 const z=2-row*6.4,h=10.5+rand(i*7)*4.2,x=side*9.2
 const b=new T.Mesh(new T.BoxGeometry(5.6,h,6.0),brickMats[i%3])
 b.position.set(x,-2+h/2,z);group.add(b)
 // Heavy projecting cornice ledge + parapet wall
 const cor=new T.Mesh(new T.BoxGeometry(6.1,.45,6.3),stoneMat);cor.position.set(x,-2+h+.2,z);group.add(cor)

 // Iconic black crisscrossing wrought-iron fire escapes (3 stories per tenement!)
 for(let fl=0;fl<3;fl++){
  const fx=x-side*3.35,fy=.2+fl*2.65
  const plat=new T.Mesh(new T.BoxGeometry(1.15,.1,4.4),ironMat);plat.position.set(fx,fy,z);group.add(plat)
  const railTop=new T.Mesh(new T.BoxGeometry(.08,.08,4.4),ironMat);railTop.position.set(fx-side*.55,fy+.82,z);group.add(railTop)
  for(let pk=-4;pk<=4;pk++){
   const pBar=new T.Mesh(new T.BoxGeometry(.05,.82,.05),ironMat);pBar.position.set(fx-side*.55,fy+.41,z+pk*.52);group.add(pBar)
  }
  // Diagonal zigzag iron stairway linking stories
  const stair=new T.Mesh(new T.BoxGeometry(.16,.14,3.85),ironMat)
  stair.position.set(fx-side*.12,fy+1.32,z);stair.rotation.x=fl%2?.64:-.64;group.add(stair)
 }

 // Rooftop wooden water tower on steel trestle legs
 if(i%3===0){
  const tx=x-side*.6,ty=-2+h+1.65
  for(const ox of [-.55,.55])for(const oz of [-.55,.55]){
   const leg=new T.Mesh(new T.CylinderGeometry(.06,.07,1.8,6),ironMat);leg.position.set(tx+ox,ty-.85,z+oz);group.add(leg)
  }
  const tank=new T.Mesh(new T.CylinderGeometry(1.05,1.1,1.9,14),woodMat);tank.position.set(tx,ty+.65,z);group.add(tank)
  const roof=new T.Mesh(new T.ConeGeometry(1.22,.82,14),ironMat);roof.position.set(tx,ty+1.98,z);group.add(roof)
 }
 // Strung alley clotheslines between opposite tenements
 if(side===1&&row>0&&row<5){
  const lineMesh=new T.Mesh(new T.CylinderGeometry(.02,.02,12.8,5),ironMat)
  lineMesh.rotation.z=pi/2;lineMesh.position.set(0,5.2+row*.4,z);group.add(lineMesh)
  for(let cl=-2;cl<=2;cl++){
   const cloth=new T.Mesh(new T.BoxGeometry(.55,.68,.05),stdMat({color:cl%2?0xf2e4cc:0xd97757,roughness:.75}))
   cloth.position.set(cl*1.8,4.82+row*.4,z);group.add(cloth)
  }
 }
}

// Articulated stylized mannequin dancers (Jets wedge + hero in saturated #D97757 orange with dark rim!)
function mkDancer(shirtCol,pantCol,x,z,scale=1){
 const g=new T.Group();g.position.set(x,-1.94,z);g.scale.setScalar(scale);group.add(g)
 const mk=(geo,col,px,py,pz)=>{const m=new T.Mesh(geo,stdMat({color:col,roughness:.48}));m.position.set(px,py,pz);g.add(m);return m}
 mk(new T.CylinderGeometry(.20,.25,.82,10),shirtCol,0,1.22,0)
 mk(new T.BoxGeometry(.44,.22,.28),0x1a1414,0,1.58,0) // dark jacket collar/yoke rim
 mk(new T.CylinderGeometry(.22,.22,.1,10),0x181414,0,.84,0) // belt
 mk(new T.SphereGeometry(.21,12,10),0xf0ba92,0,1.88,0)
 mk(new T.SphereGeometry(.22,10,8),0x1a1414,0,1.94,-.04)
 const piv=(px,py,pz)=>{const p=new T.Group();p.position.set(px,py,pz);g.add(p);return p}
 const lA=piv(-.30,1.52,0),rA=piv(.30,1.52,0),lL=piv(-.13,.82,0),rL=piv(.13,.82,0)
 const limb=(par,w,h,col)=>{const m=new T.Mesh(new T.CylinderGeometry(w*.85,w,h,8),stdMat({color:col,roughness:.52}));m.position.y=-h/2;par.add(m)}
 limb(lA,.07,.70,shirtCol);limb(rA,.07,.70,shirtCol);limb(lL,.088,.88,pantCol);limb(rL,.088,.88,pantCol)
 return {g,lA,rA,lL,rL,x0:x,z0:z}
}

const hero=mkDancer(0xd97757,0x1a1d26,0,-11.4,1.12)
const crew=[
 mkDancer(0xe2a83b,0x222938,-2.15,-13.6,1.02),
 mkDancer(0x4b749f,0x1d2330,2.2,-13.4,1.02),
 mkDancer(0xb83822,0x241f24,-3.6,-16.8,.98),
 mkDancer(0x7c5a42,0x1d222e,3.6,-16.5,.98),
 mkDancer(0xc48b3b,0x222733,0,-17.8,.96)
]
// Glowing match-flame ember for final beat nod to Lawrence match-cut
const flame=new T.Mesh(new T.SphereGeometry(.24,12,10),new T.MeshBasicMaterial({color:0xfff3b0}))
flame.visible=false;group.add(flame)

function update(tt){
 const s=tt*params.speed
 const p1=ease(clamp(s/2.0)),p2=ease(clamp((s-2.0)/1.9)),p3=ease(clamp((s-3.9)/2.1))
 // Dancers advance & snap in synchronized Jets wedge during Beat 1-2, then HERO launches iconic parabolic grand jete in Beat 3!
 const march=ease(clamp((s-1.2)/2.6))*2.8
 const leapPhase=clamp((s-3.75)/1.7)
 const leapArc=Math.sin(leapPhase*pi)
 hero.g.position.set(0,-1.94+leapArc*2.85,-11.4+march+leapPhase*1.2)
 hero.g.rotation.y=-.22+p2*.28+leapPhase*.55
 hero.g.rotation.z=-leapArc*.10

 const snap=sin(s*7.2)
 if(leapPhase<.05||leapPhase>.95){
  hero.lA.rotation.z=.5+Math.max(0,snap)*.45;hero.rA.rotation.z=-.85-Math.max(0,snap)*.55
  hero.lA.rotation.x=-.45;hero.rA.rotation.x=-.55
  hero.lL.rotation.x=snap*.48;hero.rL.rotation.x=-snap*.48
  hero.lL.rotation.z=.08;hero.rL.rotation.z=-.08
 }else{
  // Iconic 1961 poster grand jete ballet leap silhouetted upright against red sky & fire escapes!
  hero.lA.rotation.z=2.55;hero.rA.rotation.z=-2.35
  hero.lA.rotation.x=-.15;hero.rA.rotation.x=.12
  hero.lL.rotation.z=.72*leapArc;hero.rL.rotation.z=-.82*leapArc
  hero.lL.rotation.x=-.35*leapArc;hero.rL.rotation.x=.42*leapArc
 }

 crew.forEach((d,i)=>{
  const sn=sin(s*7.2+i*.35)
  const sideLeap=leapPhase>.1?Math.sin(clamp((s-3.85-i*.08)/1.4)*pi)*1.25:0
  d.g.position.set(d.x0,-1.94+Math.max(0,sn)*.22+sideLeap,d.z0+march)
  d.rA.rotation.z=-.95-sn*.52;d.lA.rotation.z=.55+sn*.32
  d.lL.rotation.x=sn*.45;d.rL.rotation.x=-sn*.45
  d.lL.rotation.z=sideLeap*.25;d.rL.rotation.z=-sideLeap*.25
 })

 // Subtle golden flame spark flare in final half-second (5.3s-6.0s)
 const flOn=clamp((s-5.25)/.45)*(1-clamp((s-5.85)/.2))
 flame.visible=flOn>.04
 flame.position.set(hero.g.position.x+.45,hero.g.position.y+1.72,hero.g.position.z+.55)
 flame.scale.setScalar(.6+flOn*1.1)

 // Keyframed 3-Act Camera Blocking:
 // Act 1 (0-2s): Saul Bass overhead Manhattan rooftops & court grid -> dramatic vertical crane drop into street canyon
 // Act 2 (2-3.9s): Street-level push sweeping toward the finger-snapping Jets wedge (full dancers framed cleanly!)
 // Act 3 (3.9-6s): Low-angle upward tilt under black fire escapes framing Hero's soaring leap against fiery red-orange sky!
 let cx,cy,cz,tx,ty,tz,fov
 if(s<2.0){
  const k=p1
  cx=sin(k*pi)*.6
  cy=18.2-k*16.2
  cz=-5.5+k*7.2
  tx=0;ty=-1.8+k*1.6;tz=-13.2+k*2.2
  fov=42-k*4
 }else if(s<3.9){
  const k=p2
  cx=sin(k*pi)*1.6
  cy=2.0-k*1.85
  cz=1.7-k*3.2
  tx=0;ty=.15+k*.45;tz=-11.2+march*.65
  fov=40-k*2
 }else{
  const k=p3
  cx=-1.8+k*2.8
  cy=-1.25-k*.15
  cz=-1.4+k*.9
  tx=0;ty=1.55+leapArc*1.65+k*.85;tz=-9.6
  fov=38+k*4
 }
 camera.fov=fov/params.zoom;camera.updateProjectionMatrix()
 camera.position.set(cx,cy,cz);camera.lookAt(tx,ty,tz)
}
return {scene,camera,update,dispose(){texs.forEach(tx=>tx.dispose())}}
})

// 1920x1080 studio musical film finish: warm vignette, fine ±3% grain, period matte bars
c.save()
c.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0)
const gf=Math.floor(time*24)
const vig=c.createRadialGradient(960,540,420,960,540,1080)
vig.addColorStop(0,'rgba(255,150,70,0)');vig.addColorStop(1,'rgba(44,10,6,.40)')
c.fillStyle=vig;c.fillRect(0,82,1920,916)
for(let i=0;i<220;i++){
 c.fillStyle=i%2?'rgba(255,210,145,.18)':'rgba(32,10,8,.16)'
 c.fillRect(rand(i*17+gf*.2)*1920,84+rand(i*31+gf*.1)*912,2.4,2.4)
}
c.fillStyle='#140a08';c.fillRect(0,0,1920,82);c.fillRect(0,998,1920,82)
c.fillStyle='#f6e4c4';c.font='800 24px "Helvetica Neue",sans-serif';c.textAlign='left';c.fillText('WEST SIDE STORY',86,1048)
c.fillStyle='#e88a42';c.font='600 18px "Helvetica Neue",sans-serif';c.textAlign='right';c.fillText('UPPER WEST SIDE · 1961',1834,1048)
c.restore()
```

### O35 · Lawrence of Arabia

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Lawrence of Arabia (1962) · Howard Terpning 1960s hand-painted epic gouache & oil-highlight poster
const p1=ease(phase(0,1.9)),p2=ease(phase(1.9,3.9)),p3=ease(phase(3.9,5.3)),whip=ease(phase(5.25,6.0))

// Helper: directional hand-painted gouache brushstroke
const dab=(x,y,w,h,ang,col)=>{
 c.save();c.translate(x,y);c.rotate(ang);c.fillStyle=col
 c.beginPath();c.roundRect(-w/2,-h/2,w,h,h*.45);c.fill();c.restore()
}

// Camera: slow push into dawn mirage -> bobbing tracking shot on charging camel -> low close-up on raised scimitar -> whip pan right
const strideBob=sin(time*5.8)*3.8*(p2*(1-whip*.6))
const camZ=1+p1*.10+p2*.26+p3*.18
const camX=-p1*14+p2*36+p3*28+whip*360
const camY=p1*8-p2*18-p3*22+strideBob

c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480-camX,-270-camY)

// Cobalt sky #1F4D97 transitioning to pale blue #A9C3D6 & warming to cream around the low rising sun
const skyG=c.createLinearGradient(0,-40,0,300)
skyG.addColorStop(0,'#1F4D97');skyG.addColorStop(.52,'#4c7fb8')
skyG.addColorStop(.82,'#A9C3D6');skyG.addColorStop(1,'#f6d9a0')
box(-160,-80,1480,390,skyG)

// Directional painterly sky gouache strokes (1/80 to 1/50 width)
for(let i=0;i<165;i++){
 const sx=-120+rand(i*11)*1360,sy=-20+rand(i*19)*265
 const col=sy<105?(i%2?'#183f8255':'#2d62ab48'):sy<200?(i%2?'#89b1d452':'#d4e1e840'):'#ffe4aa4a'
 dab(sx,sy,38+rand(i*5)*64,8+rand(i*7)*9,-.09+rand(i*3)*.18,col)
}

// Giant blazing desert sun rising above horizon in Beat 1 (framed left-of-scimitar so blade pops against cobalt sky!)
const sunX=402-p1*14+p2*10,sunY=212-p1*56-p2*14
shade(sunX,sunY,220,'#ffcf6b68')
shade(sunX,sunY,115,'#fff0b892')
dot(sunX,sunY,46,'#fff8dc');dot(sunX,sunY,34,'#ffd87a')
// Heat shimmer mirage ribbons across sun & horizon
for(let m=0;m<12;m++){
 const my=216+m*8,waveOff=sin(time*4.8+m*1.3)*14
 box(sunX-150+waveOff,my,300,2.2,'#fff3c858')
}

// Distant Wadi Rum sandstone mesas in violet shadow #6C6394 & warm ochre highlight
path('M-140 286L22 252L86 246L134 268L228 242L312 248L364 274L510 264L616 238L702 244L766 268L884 236L1012 248L1160 286V328H-140Z','#6C6394')
path('M22 252L86 246L106 274L32 282ZM228 242L312 248L326 278L244 276ZM616 238L702 244L718 276L632 274ZM884 236L1012 248L1026 284L898 280Z','#b87c52')

// Sculpted desert dunes in 3 values: sunlit #EEC27A, ochre-red #B56A33 mid, violet-umber #6C6394/#6b3822 shadow
path('M-160 318Q120 268 380 306Q640 264 960 304Q1120 294 1280 312V580H-160Z','#EEC27A')
path('M380 306Q530 320 684 364L1280 330V580H380Z','#c88440')
path('M-160 368Q210 304 514 358Q760 404 1280 348V580H-160Z','#f2c97e')
path('M-160 368Q142 352 332 414Q520 468 690 580H-160Z','#B56A33')
path('M-160 448Q270 388 624 438Q860 468 1280 412V580H-160Z','#d99142')
path('M440 426Q650 444 1280 412V580H320Z','#733822')

// Directional gouache strokes following every dune slope!
for(let i=0;i<280;i++){
 const gx=-100+rand(i*7)*1320,gy=292+rand(i*13)*250
 const slope=sin(gx*.009)*.22-.06
 const col=i%5===0?'#fff0c252':i%3===0?'#6C63943c':i%2?'#B56A3348':'#EEC27A48'
 dab(gx,gy,28+rand(i*17)*52,5+rand(i*3)*5.5,slope,col)
}

// Distant receding Arab camel cavalry (looser dry-brush strokes behind Lawrence)
const chargeShift=p1*46+p2*122+p3*64
const riders=[
 {x:210,y:344,sc:.38,ph:1.1},{x:294,y:336,sc:.32,ph:2.4},
 {x:712,y:348,sc:.36,ph:3.7},{x:806,y:356,sc:.42,ph:.6}
]
riders.forEach(r=>{
 local(r.x+chargeShift*.55,r.y+sin(time*6+r.ph)*2,0,()=>{
  c.scale(r.sc,r.sc)
  // Cast violet-umber shadow
  path('M-34 46L-112 66L-78 78L24 52Z','#6C639477')
  // Loose gouache camel + white-robed rider + banner lance
  path('M-34 10Q-10 -28 24 -18L44 -42L56 -36L36 10L30 48H18L14 14H-16L-22 48H-34Z','#8c4d26')
  path('M-12 -14L2 -58L18 -14Z','#f5ead4')
  line(12,-42,32,-104,'#382115',3)
  path(`M29 -98Q${54+sin(time*8+r.ph)*8} -90 48 -78L26 -84Z`,'#B56A33')
 })
})

// HERO: Lawrence astride charging camel (centered & largest, bold diagonal gesture, streaming white robes & raised scimitar!)
const lx=342+p1*74+p2*88+p3*22
const ly=358-p2*14+sin(time*5.8)*4.5
const lSc=.62+p1*.18+p2*.36+p3*.12

// Long violet-ochre desert shadow cast across dune
path(`M${lx-24*lSc} ${ly+84*lSc}L${lx-240*lSc} ${ly+136*lSc}L${lx-170*lSc} ${ly+156*lSc}L${lx+62*lSc} ${ly+92*lSc}Z`,'#5a343888')

local(lx,ly,0,()=>{
 c.scale(lSc,lSc)
 const st=sin(time*6.6),st2=cos(time*6.6)
 // Four striding camel legs in ochre-red & deep shadow
 const leg=(x0,y0,x1,y1,x2,y2,col)=>{
  path(`M${x0} ${y0}L${x1} ${y1}L${x2} ${y2}`,col,11)
  path(`M${x0+2} ${y0}L${x1+2} ${y1}L${x2+2} ${y2}`,'#fff0c255',2.5)
 }
 leg(-34,18,-48+st*22,52,-38+st*30,90,'#6d381d')
 leg(28,16,44-st*20,50,58-st*28,88,'#6d381d')
 leg(-18,20,-12-st2*22,54,-24-st2*26,90,'#B56A33')
 leg(40,18,52+st2*20,52,42+st2*26,88,'#B56A33')

 // Solid modelled camel torso, hump, curved neck & head (3 values: cream highlight, ochre mid, umber shadow)
 path('M-56 14Q-32 -44 12 -36Q46 -30 58 14Q32 34 -44 30Z','#B56A33')
 path('M-46 6Q-22 -36 10 -28Q36 -22 44 4Q16 14 -36 12Z','#d99142')
 path('M-34 -18Q-6 -32 22 -24','#fff2cc',4)
 // Ornate crimson-gold saddle blanket
 path('M-28 -26Q4 -34 32 -22L28 24Q0 34 -30 22Z','#8f2a1f')
 path('M-24 -12L24 -10M-24 2L24 4M-22 14L22 16','#f0c464',2.6)
 // Camel arched neck & proud head
 path('M42 -8Q74 -16 86 -54Q96 -68 118 -58L114 -42Q96 -42 84 -10Q68 18 46 20Z','#B56A33')
 path('M50 -10Q76 -20 88 -52Q98 -62 114 -56','#f2c97e',4.5)
 dot(102,-54,3.2,'#26140c')
 // Bridle tassel swinging
 path(`M104 -44Q${92+st*8} -20 62 -16`,'#702016',2.5)

 // LAWRENCE OF ARABIA: flowing white thawb robes, billowing keffiyeh & golden agal headband!
 // Billowing white outer robe streaming dynamically behind him
 const billow=sin(time*7.2)*14
 path(`M-8 -88Q${-72-billow} -74 ${-116-billow} -34Q${-78-billow*.6} -6 ${-38} -8L6 -18Z`,'#e8dcc8')
 path(`M-6 -84Q${-62-billow} -70 ${-98-billow} -42`,'#fff9ea',5)
 // Solid seated robe torso (cream sunlit right, violet-blue shadow left!)
 path('M-24 -22Q-18 -86 14 -84L30 -20Q4 -8 -24 -22Z','#f7efde')
 path('M-24 -22Q-18 -86 -4 -84L-2 -18Z','#8b9ab888')
 path('M14 -84L30 -20','#fffdf2',4.5)
 // Flowing keffiyeh headcloth & sculpted face
 path(`M-4 -116Q-34 -102 ${-44-billow*.5} -68Q-22 -64 -2 -74Z`,'#f5ebd6')
 dot(6,-102,15,'#d99564')
 path('M14 -112Q22 -104 18 -92L6 -88Z','#f0bd8f') // lit cheek
 // White keffiyeh crown & double golden agal headband
 path('M-11 -108Q6 -124 22 -108L20 -116Q6 -128 -10 -116Z','#fff8ea')
 line(-11,-112,22,-111,'#c98c24',4.2);line(-10,-116,21,-115,'#fff0b5',1.8)

 // Raised arm & CURVED ARAB SCIMITAR lifting on the beat (Beat 2 -> Beat 3 Hero peak!)
 const raise=ease(phase(2.05,3.75))
 const armAng=-.55-raise*1.05
 local(18,-68,armAng,()=>{
  // White sleeved arm
  path('M-6 0L42 -6L44 10L-4 14Z','#f7efde')
  path('M-4 0L40 -6','#fffef5',3)
  dot(46,2,7,'#d99564')
  // Curved scimitar hilt & gleaming steel-cream blade!
  line(44,-10,50,14,'#c98c24',4.2)
  path('M48 0Q96 -12 132 -54Q104 4 48 8Z','#d8e4ef')
  path('M48 0Q96 -12 132 -54','#ffffff',3.5)
  // Razor-sharp oil specular star glint on blade tip at Beat 3 (t = 4.2–5.0s)!
  const glint=ease(phase(3.85,4.55))*(1-ease(phase(4.85,5.35)))
  if(glint>.04){
   local(124,-46,time*1.2,()=>{
    c.globalAlpha=glint
    shade(0,0,44,'#fff8d6cc')
    path('M0 -34L4 -4L34 0L4 4L0 34L-4 4L-34 0L-4 -4Z','#ffffff')
   })
  }
 })
})

// Kicked-up dry-brush golden sand dust & wind streaks across foreground
for(let i=0;i<78;i++){
 const dx=((rand(i*11)*1260+time*(110+whip*420))%1260)-120
 const dy=330+rand(i*19)*190
 dab(dx,dy,32+rand(i*5)*68+whip*95,2.2+rand(i*3)*3.6,-.05,i%3?'#fff0c238':'#d9914234')
}
c.restore()

// Warm Terpning poster board grain & subtle amber vignette + period matte bars
const vig=c.createRadialGradient(480,270,220,480,270,560)
vig.addColorStop(0,'rgba(255,220,140,0)');vig.addColorStop(1,'rgba(44,18,6,.36)')
box(0,0,960,540,vig)
noise(750,'#fff2cf1e')
box(0,0,960,36,'#140f0c');box(0,504,960,36,'#140f0c')
text('LAWRENCE OF ARABIA',480,527,15,'#f0cfa0','Georgia',700)
text('WADI RUM · 1962',480,22,10,'#c99342','Georgia',600)
```

### O36 · Tom Jones

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Tom Jones (1963) · 18th-century Georgian Hogarth copperplate engraving + Rowlandson hand-colour washes
const washIn=ease(phase(.25,1.85))
const pZoom=ease(phase(1.9,2.85))
const pGlide=ease(phase(2.4,3.85))
const pBack=ease(phase(3.85,4.85))
const pHat=ease(phase(4.8,5.9))

// Camera: hold full plate (0-1.9s) -> brisk zoom & glide right across banquet to Mrs. Waters -> swing to two-shot & Tom tipping tricorn hat!
const camZ=1+pZoom*.36-pBack*.14+pHat*.18
const camX=pGlide*148-pBack*164-pHat*64
const camY=pZoom*12-pBack*8-pHat*12

// Helper: burin engraved stroke (brown-black #261810, heavier shadow side)
const burin=(d,w=2.4)=>{
 path(d,'#261810',w)
 c.save();c.translate(1.1,.8);c.globalAlpha=.45;path(d,'#3b2416',w*.45);c.restore()
}
// Helper: curved form-following copperplate hatching
const curveHatch=(x0,y0,x1,y1,cx,cy,n,w=.95,col='#2b1a10aa')=>{
 c.strokeStyle=col;c.lineWidth=w
 for(let i=0;i<n;i++){
  const f=i/(n-1)
  c.beginPath()
  c.moveTo(x0+(x1-x0)*f,y0+(y1-y0)*f)
  c.quadraticCurveTo(cx+(x1-x0)*f*.4,cy+(y1-y0)*f*.4,x0+(x1-x0)*f+16,y0+(y1-y0)*f+20)
  c.stroke()
 }
}

// Sepia laid paper ground + subtle laid horizontal ribs & foxing spots
bg('#e7d7b6')
for(let y=0;y<540;y+=4)line(0,y,960,y,'#bda37728',.9)
for(let i=0;i<56;i++)dot(rand(i*7)*960,rand(i*13+4)*540,1.6+rand(i*5)*6.5,'#9d7a4a1a')

c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480-camX,-270-camY)

// Engraved plate-mark border (classic Georgian folio copperplate)
box(42,26,876,488,'#e3d0ab')
frameBox(34,20,892,500,'#9e815877',1.4)
frameBox(44,30,872,480,'#261810',2.8)
frameBox(50,36,860,468,'#261810',1.1)

// === BACKGROUND: Upton Inn Oak Wainscoting, Leaded Casement Window & Brass Candelabra ===
// Full hand-tinted umber/ochre wash slightly spilling off wall lines (NO blank paper!)
box(52,38,856,316,'#d2b688')
c.save();c.globalAlpha=.72*washIn
box(56,42,852,312,'#c79e6144')
box(378,52,206,184,'#6D8AA655') // slate-blue window sky wash spilling slightly over mullions
box(54,344,854,158,'#a37b4b55') // warm table-cloth & floor ochre wash
c.restore()

// Ruled flat hatching on Georgian oak paneling
for(let x=56;x<904;x+=9)line(x,40,x,348,'#2b1b1224',.85)
for(let p=0;p<6;p++){
 const px=68+p*140
 if(p!==2&&p!==3){
  frameBox(px,74,112,188,'#261810',1.8)
  frameBox(px+8,82,96,172,'#261810',1.0)
  for(let y=86;y<250;y+=7)line(px+10,y,px+102,y,'#26181028',.8)
 }
}
// Mullioned leaded Georgian tavern window (center back)
box(384,58,192,174,'#e9dec4')
c.save();c.globalAlpha=.58*washIn;box(380,54,198,178,'#6D8AA658');c.restore()
frameBox(384,58,192,174,'#261810',2.8)
for(let wx=384;wx<=576;wx+=32)line(wx,58,wx,232,'#261810',1.6)
for(let wy=58;wy<=232;wy+=29)line(384,wy,576,wy,'#261810',1.4)
// Hanging Hogarth framed portrait on left wall + brass sconce on right
frameBox(86,96,78,96,'#261810',2.2);box(92,102,66,84,'#b59362')
dot(125,134,14,'#26181044');path('M102 184Q125 148 148 184Z','#26181055')

// Swinging wrought-brass Georgian candelabra overhead
local(480,46,.025*sin(time*2.1),()=>{
 line(0,-10,0,58,'#261810',3.4)
 path('M-84 44Q-42 66 0 46Q42 66 84 44','#261810',2.8)
 path('M-54 34Q0 54 54 34','#261810',2.2)
 for(const cx of [-80,-48,0,48,80]){
  box(cx-5,18,10,24,'#f5ebd2');frameBox(cx-5,18,10,24,'#261810',1.4)
  c.save();c.globalAlpha=.75*washIn;dot(cx,11,11,'#D8A93A55');c.restore()
  path(`M${cx} 0Q${cx+6} 10 ${cx} 17Q${cx-6} 10 ${cx} 0Z`,'#D8A93A')
  burin(`M${cx} 0Q${cx+6} 10 ${cx} 17Q${cx-6} 10 ${cx} 0Z`,1.2)
 }
})

// === LEFT HERO: TOM JONES (gold-trimmed tricorn hat, scarlet coat, cheek lipstick mark, biting roast drumstick!) ===
const tomX=284,tomY=266
local(tomX,tomY,sin(time*2.4)*.02,()=>{
 // Rowlandson hand-colour washes intentionally spilling 3-5px outside engraved ink lines!
 c.save();c.globalAlpha=.86*washIn
 path('M-104 114L-84 -6Q-4 -32 82 -4L98 118Z','#B3262E') // claret coat
 path('M-34 2L38 4L42 114H-36Z','#D8A93A') // brass-gold waistcoat
 path('M-46 -92Q-48 -24 2 -14Q50 -24 44 -90Q0 -116 -46 -92Z','#F0C4A4') // warm flesh
 dot(18,-48,14,'#B3262E55') // rosy Hogarth cheek
 c.restore()

 // Engraved coat contours, heavy shadow cross-hatching & lace cravat
 burin('M-98 110L-80 -8Q0 -34 78 -6L94 110Z',3)
 burin('M-30 -2L0 44L32 -2',2.2)
 path('M-22 -4Q0 28 22 -4Q12 40 0 56Q-12 40 -22 -4Z','#f6eed8')
 burin('M-22 -4Q0 28 22 -4Q12 40 0 56Q-12 40 -22 -4Z',1.8)
 // Heavy directional coat hatching + cross-hatching on shadow side
 curveHatch(-86,10,-42,88,-76,54,12,1.1)
 curveHatch(36,12,78,86,68,48,11,1.0)
 for(let b=0;b<4;b++)dot(24,26+b*20,3.8,'#261810')

 // Caricatured big-nosed Georgian portrait of Tom Jones
 burin('M-42 -88Q-46 -22 0 -12Q46 -22 42 -88Q0 -112 -42 -88Z',2.6)
 // Powdered Georgian side-curls
 for(const s of [-1,1])for(let r=0;r<3;r++){
  dot(s*48,-76+r*18,14,'#efe4cc');ring(s*48,-76+r*18,14,'#261810',2)
 }
 // Expressive Hogarth big nose, arched brows, cheeky eyes & lipstick kiss mark on cheek!
 burin('M-24 -76Q-14 -84 -4 -76M8 -76Q18 -84 28 -76',2.2)
 dot(-13,-64,3.4,'#261810');dot(17,-64,3.4,'#261810')
 burin('M2 -70Q16 -52 6 -44Q-2 -42 -6 -48',2.2)
 // Cheeky crimson lipstick print on Tom's left cheek!
 c.save();c.globalAlpha=.85*washIn
 path('M-30 -48Q-22 -54 -14 -48Q-22 -44 -30 -48ZM-29 -45Q-22 -39 -15 -45Z','#B3262E')
 c.restore()
 // Grinning mouth chomping toward roast drumstick
 burin('M-12 -32Q4 -20 20 -34',2.4)
 curveHatch(-36,-70,-22,-28,-40,-48,7,.95)

 // Gold-trimmed Tricorn Hat (tips jauntily toward viewer in Beat 3!)
 local(0,-98,-.08-pHat*.34,()=>{
  c.save();c.translate(pHat*24,pHat*-28)
  c.save();c.globalAlpha=.86*washIn;path('M-76 6Q0 -48 76 6Q36 -6 0 -2Q-36 -6 -76 6Z','#261810');c.restore()
  path('M-74 4Q0 -46 74 4Q34 -6 0 -2Q-34 -6 -74 4Z','#2a1c14')
  burin('M-74 4Q0 -46 74 4Q34 -6 0 -2Q-34 -6 -74 4Z',2.8)
  path('M-68 2Q0 -38 68 2','#D8A93A',3.6) // gold braid trim
  c.restore()
 })

 // Tom's raised right arm holding a succulent roast turkey drumstick!
 const chew=sin(time*6.2)*5
 local(58,28,-.18+sin(time*3.2)*.12,()=>{
  c.save();c.globalAlpha=.85*washIn;path('M-8 14L24 -36L46 -26L14 26Z','#B3262E');c.restore()
  burin('M-8 14L24 -36L46 -26L14 26Z',2.4)
  dot(36,-32,12,'#F0C4A4');ring(36,-32,12,'#261810',2)
  // Roast drumstick with bone knuckle
  c.save();c.globalAlpha=.88*washIn;path(`M30 ${-36+chew*.4}Q52 ${-82+chew*.4} 78 ${-64+chew*.4}Q84 ${-34+chew*.4} 42 ${-26+chew*.4}Z`,'#a85826');c.restore()
  burin(`M30 ${-36+chew*.4}Q52 ${-82+chew*.4} 78 ${-64+chew*.4}Q84 ${-34+chew*.4} 42 ${-26+chew*.4}Z`,2.2)
  path(`M22 ${-24+chew*.4}L36 ${-34+chew*.4}`,'#f7eed8',6);burin(`M22 ${-24+chew*.4}L36 ${-34+chew*.4}`,1.8)
  dot(18,-22+chew*.4,4.5,'#f7eed8');ring(18,-22+chew*.4,4.5,'#261810',1.6)
 })
})

// === RIGHT CHARACTER: MRS. WATERS (powdered curls, slate-blue bodice, raising wine glass & winking!) ===
const mrsX=692,mrsY=268
local(mrsX,mrsY,-sin(time*2.0)*.018,()=>{
 c.save();c.globalAlpha=.84*washIn
 path('M-86 112L-64 -2Q0 -28 66 -2L88 112Z','#6D8AA6') // slate-blue Georgian gown
 path('M-24 2L24 2L14 82L-14 82Z','#D8A93A') // gold stomacher
 path('M-38 -84Q-42 -20 0 -10Q42 -20 38 -84Q0 -108 -38 -84Z','#F0C4A4')
 dot(-16,-44,11,'#B3262E55');dot(16,-44,11,'#B3262E55')
 c.restore()
 burin('M-82 110L-62 -4Q0 -26 62 -4L84 110Z',2.8)
 burin('M-22 2L22 2L12 80L-12 80Z',2)
 curveHatch(-70,12,-34,92,-64,50,10,1)
 curveHatch(34,12,72,92,64,50,10,1)
 // Powdered Georgian coiffure + lace cap + feather
 for(const s of [-1,1])for(let r=0;r<3;r++){
  dot(s*40,-72+r*16,12,'#f2e8d2');ring(s*40,-72+r*16,12,'#261810',1.8)
 }
 path('M-40 -86Q0 -132 42 -84Q18 -96 0 -92Q-18 -96 -40 -86Z','#f5ecd8')
 burin('M-40 -86Q0 -132 42 -84Q18 -96 0 -92Q-18 -96 -40 -86Z',2.4)
 path('M18 -110Q48 -144 62 -118Q42 -112 22 -102Z','#B3262E')
 burin('M18 -110Q48 -144 62 -118',2)
 // Face looking left toward Tom, winking playfully at Beat 2!
 burin('M-36 -82Q-40 -22 0 -12Q40 -22 36 -82Q0 -104 -36 -82Z',2.4)
 const mrsWink=ease(phase(2.85,3.15))*(1-ease(phase(3.65,3.95)))
 burin('M-24 -70Q-14 -76 -4 -70M6 -70Q16 -76 26 -70',2)
 dot(-16,-60,3.2,'#261810')
 if(mrsWink>.45)burin('M6 -59Q15 -53 24 -59',2.4)
 else dot(14,-60,3.2,'#261810')
 burin('M-10 -32Q0 -22 12 -32',2.2)
 // Raised claret wine glass!
 local(-62,18,.14-sin(time*2.5)*.08,()=>{
  burin('M0 16L-24 -28L-44 -20L-18 28Z',2.2)
  dot(-34,-26,10,'#F0C4A4');ring(-34,-26,10,'#261810',1.8)
  line(-34,-26,-34,-54,'#261810',2.2);line(-46,-26,-22,-26,'#261810',2.2)
  c.save();c.globalAlpha=.86*washIn;path('M-48 -78H-20L-26 -54H-42Z','#B3262E');c.restore()
  burin('M-50 -84H-18L-26 -54H-42Z',2)
 })
})

// === LAVISH 18TH-CENTURY BANQUET TABLE (oysters, roast pheasant, wine flagons, steaming pie) ===
box(56,348,848,150,'#dfd0b2')
c.save();c.globalAlpha=.72*washIn;box(52,350,856,148,'#d4b68455');c.restore()
line(56,348,904,348,'#261810',3.4)
for(let x=66;x<896;x+=14)line(x,354,x-18,496,'#26181022',.9)
// Center roast pheasant platter + claret decanter + pewter tankards + oyster bowl
c.save();c.globalAlpha=.86*washIn
path('M406 346Q480 296 554 346Z','#a8602c') // roast fowl
path('M328 346L336 286H358L366 346Z','#B3262E') // claret bottle
path('M588 346Q618 322 648 346Z','#6D8AA6') // oyster platter
c.restore()
burin('M392 350Q480 364 568 350Q480 338 392 350Z',2.4)
burin('M408 346Q480 298 552 346Z',2.4)
burin('M330 346L338 286H356L364 346Z',2.2)
burin('M586 348Q618 322 650 348Z',2.2)
// Rising wisps of tavern roast steam
for(let s=0;s<4;s++){
 const sx=446+s*22,sy=296-((time*28+s*18)%36)
 path(`M${sx} ${sy}Q${sx+6} ${sy-14} ${sx-4} ${sy-28}`,'#26181055',1.4)
}
// Sneaky Hogarth tavern hound peeking under tablecloth at bottom-left!
local(152,446,0,()=>{
 c.save();c.globalAlpha=.8*washIn;path('M-34 38Q-16 -12 24 -6L42 12L26 24L22 40Z','#9c6f44');c.restore()
 burin('M-34 38Q-16 -12 24 -6L42 12L26 24L22 40Z',2.2)
 dot(26,4,3,'#261810');burin('M2 -2Q-12 12 -4 26',2)
})

// Slanted handwritten Georgian speech balloon from Mrs. Waters ("@{t1}")
const popBalloon=ease(phase(2.45,3.25))
if(popBalloon>.02){
 local(542,118,-.05+(1-popBalloon)*.10,()=>{
  c.save();c.globalAlpha=popBalloon
  const bd='M-148 -38H148Q162 -38 162 -24V22Q162 36 148 36H88L124 72L56 36H-148Q-162 36 -162 22V-24Q-162 -38 -148 -38Z'
  path(bd,'#faf1dc');burin(bd,2.4)
  c.fillStyle='#261810';c.font='italic 700 20px Georgia,"Songti SC",serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('“@{t1}”',0,-1)
  c.restore()
 })
}

// Fine global copperplate shadow hatch overlay
hatch('#26181014',.45,10)
c.restore()

// Authentic Georgian engraved plate caption at lower margin
text('TOM JONES  ·  THE UPTON INN FEAST  ·  MDCCXLIX',480,524,11,'#261810','Georgia',700)
```

### O37 · My Fair Lady

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// My Fair Lady (1964) · Bob Peak fast-ink & pink-magenta watercolour fashion frieze + Cecil Beaton Ascot
const veilLift=ease(phase(0,1.25))
const washBloom=ease(phase(.25,2.2))
const drift=ease(phase(1.5,4.1))
const glassLift=ease(phase(3.75,4.65))
const irisClose=ease(phase(4.85,6.0))

// Warm bare art paper #FBF7F1
bg('#FBF7F1')
for(let i=0;i<1100;i++)box(rand(i*11)*960,rand(i*29+7)*540,1.5,1.2,'#9c7a880e')

// Helper: wet-edge soft watercolour pool (darker pigment bloom along drying perimeter!)
const pool=(x,y,rx,ry,rot,innerCol,edgeCol,a)=>{
 c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha=a
 c.scale(1,ry/rx)
 const g=c.createRadialGradient(0,0,rx*.18,0,0,rx)
 g.addColorStop(0,innerCol);g.addColorStop(.76,innerCol);g.addColorStop(.94,edgeCol);g.addColorStop(1,edgeCol.slice(0,7)+'00')
 c.fillStyle=g;c.beginPath();c.arc(0,0,rx,0,pi*2);c.fill()
 c.restore()
}
// Helper: Bob Peak fast calligraphic flicking ink stroke (thicker in curves, dry-brush split tail)
const inkFlick=(x0,y0,cx1,cy1,cx2,cy2,x1,y1,w,col,prog)=>{
 const f=clamp(prog);if(f<=0)return
 const ex=x0+(x1-x0)*f,ey=y0+(y1-y0)*f
 c.save();c.strokeStyle=col;c.lineCap='round'
 c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(cx1,cy1,cx2,cy2,ex,ey);c.stroke()
 c.globalAlpha=.38;c.lineWidth=w*.34;c.beginPath();c.moveTo(x0,y0+3.5);c.bezierCurveTo(cx1,cy1+4,cx2,cy2+3.5,ex,ey+2.5);c.stroke()
 c.restore()
}

// Camera: graceful horizontal fashion drift along the elongated 9-head Ascot frieze!
const camX=-48+drift*92
const camZ=1.06-veilLift*.06+glassLift*.07

c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480-camX,-270)

// === WATERCOLOUR FIELD (covers 65–80% of canvas in pink #EE84B2, rose #F4B2CC, magenta #CE3076, plum #80285C) ===
pool(220,256,220*washBloom,168*washBloom,-.12,'#F4B2CC88','#EE84B2cc',.92)
pool(484,264,264*washBloom,188*washBloom,.06,'#EE84B28a','#CE3076cc',.94)
pool(748,252,216*washBloom,160*washBloom,-.08,'#F4B2CC84','#EE84B2cc',.90)
pool(592,326,154*washBloom,112*washBloom,.18,'#CE307668','#80285Cbb',.86)
pool(356,204,132*washBloom,92*washBloom,-.22,'#CE307655','#80285C99',.78)

// Minimalist Ascot Grandstand architectural ink gestures washed into the pink field
inkFlick(24,132,260,108,680,114,980,126,2.2,'#80285C66',washBloom*1.3)
inkFlick(44,442,320,428,680,434,970,422,2.6,'#18151955',washBloom*1.2)
for(let p=0;p<6;p++)line(96+p*168,118,96+p*168,426,'#80285C28',1.3)

// Directional Bob Peak ink & magenta splatters sweeping diagonally across the sheet
for(let i=0;i<155;i++){
 const ang=-.38+(rand(i*7)-.5)*.9,rad=(60+rand(i*13)*420)*washBloom
 const sx=470+cos(ang)*rad*(i%2?1:-1),sy=256+sin(ang)*rad*.72+(rand(i*19)-.5)*160
 dot(sx,sy,.8+rand(i*5)*2.8,i%3===0?'#CE3076cc':i%2?'#181519bb':'#80285C99')
}

// === HORIZONTAL ASCOT FRIEZE: Elongated 9–10-head-tall Cecil Beaton B&W Aristocrats ===
// Secondary aristocrats flanking Eliza (warm grey wash + crisp black morning coats, top hats, striped gowns!)
const frieze=[
 {x:108,y:284,kind:'gent',dir:1,shade:'#584b52'},
 {x:208,y:280,kind:'lady',dir:1,shade:'#463b42'},
 {x:316,y:286,kind:'gent',dir:1,shade:'#3a3137'},
 {x:646,y:286,kind:'gent',dir:-1,shade:'#3a3137'},
 {x:758,y:280,kind:'lady',dir:-1,shade:'#463b42'},
 {x:862,y:284,kind:'gent',dir:-1,shade:'#584b52'}
]
frieze.forEach((fg,idx)=>{
 const rev=ease(phase(.4+idx*.12,1.65+idx*.12))
 c.save();c.globalAlpha=rev*.92
 local(fg.x,fg.y,0,()=>{
  c.scale(fg.dir,1)
  if(fg.kind==='gent'){
   // Ultra-slender 9.5-head Edwardian gentleman in grey morning coat & silk top hat
   path('M-16 172L-12 36L12 36L18 172H6L0 68L-6 172Z','#2b2429') // pinstripe trousers
   path('M-22 48L-16 -78Q0 -88 18 -76L24 58L10 42L-12 42Z',fg.shade) // tailcoat
   path('M-18 -76L-12 38L12 38L18 -76','#181519',2.2)
   path('M-4 -76L2 -44L8 -76Z','#FBF7F1') // crisp white ascot cravat
   // Bare paper #FBF7F1 profile face (zero dark fill!)
   path('M-10 -106Q12 -106 16 -92L10 -86L10 -76H-10Z','#FBF7F1')
   path('M-10 -106Q12 -106 16 -92L10 -86','#181519',2.0)
   dot(7,-96,2,'#181519')
   // Tall black Ascot silk top hat
   path('M-22 -106H24V-111H-22Z','#181519')
   path('M-15 -111L-18 -154H16L14 -111Z','#181519')
   line(-10,-148,-10,-116,'#FBF7F199',2.2)
  }else{
   // Ultra-slender 9.5-head Cecil Beaton Ascot lady in B&W striped gown & enormous feathered hat
   path('M-14 -72L14 -72L10 -22L44 172Q0 182 -44 172L-10 -22Z','#FBF7F1')
   path('M-14 -72L14 -72L10 -22L44 172Q0 182 -44 172L-10 -22Z','#181519',2.4)
   // Crisp black Cecil Beaton graphic stripes
   path('M-12 -64H12L10 -34H-10Z','#181519')
   path('M-16 14L18 14L24 38L-22 38Z','#181519')
   path('M-30 92L32 92L38 122L-36 122Z','#181519')
   // Bare paper #FBF7F1 face
   path('M-9 -104Q11 -104 14 -90L8 -84L8 -74H-8Z','#FBF7F1')
   path('M-9 -104Q11 -104 14 -90L8 -84','#181519',1.8)
   // Wide tilted black Ascot hat with sweeping feather
   local(0,-108,-.16,()=>{
    c.beginPath();c.ellipse(0,0,58,12,0,0,pi*2);c.fillStyle='#181519';c.fill()
    path('M-16 -6Q14 -34 52 -12Q22 -8 -16 -6Z','#FBF7F1');path('M-16 -6Q14 -34 52 -12','#181519',1.8)
   })
  }
  // Synchronized opera-glasses / binoculars raised in Beat 3!
  const liftY=-14-glassLift*76
  path(`M6 -56L26 ${liftY+14}L22 ${liftY}`,'#181519',3.2)
  if(glassLift>.15){
   local(24,liftY-4,0,()=>{
    box(-6,-6,20,11,'#181519',2)
    ring(14,-1,5,'#CE3076',2)
   })
  }
 })
 c.restore()
})

// === CENTER HERO: ELIZA DOOLITTLE IN ICONIC CECIL BEATON BLACK-AND-WHITE ASCOT GOWN & GIANT PLUMED HAT ===
const chinLift=ease(phase(2.2,3.4))
local(482,278,sin(time*1.9)*.022,()=>{
 // Tall slender silhouette (9.5-head fashion proportions)
 // Open lacy B&W parasol tilted gracefully over right shoulder
 local(78,-88,.34+.04*sin(time*2.1),()=>{
  path('M-88 0Q0 -62 88 0Q44 -14 0 0Q-44 -14 -88 0Z','#181519')
  path('M-74 -4Q0 -48 74 -4','#FBF7F1',2.6)
  path('M-46 -6Q0 -32 46 -6','#FBF7F1',1.8)
  line(0,-50,0,152,'#181519',2.8)
 })
 // Crisp white Cecil Beaton lace dress with high black choker, striped bodice & tiered B&W skirt!
 path('M-22 -76L22 -76L14 -16L62 194Q0 212 -68 194L-14 -16Z','#FBF7F1')
 path('M-22 -76L22 -76L14 -16L62 194Q0 212 -68 194L-14 -16Z','#181519',3.4)
 // High-contrast graphic Cecil Beaton ribbon bands
 path('M-18 -72H18L14 -52H-14Z','#181519')
 path('M-14 -18H16L28 32L-22 22Z','#181519')
 path('M-34 86L42 102L52 146L-48 130Z','#181519')
 // Fluttering hot-magenta Bob Peak silk waist sash!
 const flt=sin(time*3.4)*14
 path(`M12 -20Q${78+flt} -10 ${106+flt} 54Q62 24 12 -4Z`,'#CE3076')
 path(`M12 -20Q${78+flt} -10 ${106+flt} 54`,'#181519',2.2)
 path('M-26 -18Q-58 -2 -42 16Q-18 8 -12 -12Z','#181519')

 // Long slender neck & bare-paper #FBF7F1 high-fashion profile turning chin upward!
 box(-6,-116,12,42,'#FBF7F1',4);line(-6,-110,-6,-76,'#181519',1.8);line(6,-110,6,-76,'#181519',1.8)
 box(-8,-94,16,7,'#181519',2) // black velvet choker
 local(0,-128,-chinLift*.09,()=>{
  dot(0,0,17,'#FBF7F1');ring(0,0,17,'#181519',2.2)
  // Minimalist high-fashion arched brows, lashes & magenta lip accent
  path('M-10 -6Q-5 -10 0 -6M4 -6Q9 -10 13 -6','#181519',1.8)
  dot(-5,-2,2.2,'#181519');dot(8,-2,2.2,'#181519')
  path('M-5 8Q1 12 7 7','#CE3076',2.6)

  // ICONIC ENORMOUS CECIL BEATON BLACK-AND-WHITE STRIPED ASCOT HAT WITH OSTRICH PLUMES & ROSES!
  local(0,-18,-.15+chinLift*.05,()=>{
   c.beginPath();c.ellipse(0,0,136,30,0,0,pi*2);c.fillStyle='#181519';c.fill()
   c.beginPath();c.ellipse(0,2,112,20,0,0,pi*2);c.fillStyle='#FBF7F1';c.fill()
   c.beginPath();c.ellipse(0,0,84,13,0,0,pi*2);c.fillStyle='#181519';c.fill()
   // Sweeping white & magenta ostrich plumes + ribbon roses
   path('M-16 -12Q-88 -64 -108 -18Q-56 -8 -14 -12Z','#CE3076')
   path('M-16 -12Q-88 -64 -108 -18','#181519',2.4)
   path('M18 -14Q84 -62 104 -14Q54 -6 16 -12Z','#FBF7F1')
   path('M18 -14Q84 -62 104 -14','#181519',2.6)
   dot(-24,-12,9,'#EE84B2');dot(-8,-16,10,'#CE3076');dot(12,-14,8,'#FBF7F1');ring(12,-14,8,'#181519',1.6)
  })
 })
 // Calligraphic gloved arms (left raises opera glasses in Beat 3!)
 path('M20 -68L60 -18L44 18','#181519',4.2)
 const eGlass=glassLift
 path(`M-20 -68L${-58+eGlass*22} ${-4-eGlass*74}L${-28+eGlass*16} ${12-eGlass*124}`,'#181519',4.2)
 if(eGlass>.15){
  box(-34,-128,28,12,'#181519',3)
  ring(-32,-122,6,'#CE3076',2.2);ring(-8,-122,6,'#CE3076',2.2)
 }
})

// Dynamic fast flicking calligraphic Bob Peak foreground ink ribbons
inkFlick(72,188,330,118,640,152,890,112,4.8,'#181519',ease(phase(.2,1.6)))
inkFlick(114,418,386,368,618,408,874,342,3.4,'#CE3076',ease(phase(.5,2.0)))
c.restore()

// Beat 1 Opening: Black hat-brim veil sweeping smoothly upward from darkness (0–1.25s)
if(veilLift<1){
 const vy=-560*veilLift
 path(`M-20 ${vy}H980V${vy+560}Q480 ${vy+470} -20 ${vy+560}Z`,'#141115')
}

// Beat 3 Closing: Seamless figure-8 Ascot binocular aperture mask closing smoothly toward center (4.85–6.0s)
if(irisClose>.02){
 const rad=460-irisClose*296,sep=118-irisClose*14,cy=266
 c.save();c.fillStyle='#141115';c.beginPath()
 c.rect(0,0,960,540)
 if(rad>sep){
  const ang=Math.acos(sep/rad)
  c.moveTo(480,cy-Math.sqrt(rad*rad-sep*sep))
  c.arc(480-sep,cy,rad,-ang,ang,true)
  c.arc(480+sep,cy,rad,pi-ang,pi+ang,true)
  c.closePath()
 }else{
  c.moveTo(480-sep+rad,cy);c.arc(480-sep,cy,rad,0,pi*2,true)
  c.moveTo(480+sep+rad,cy);c.arc(480+sep,cy,rad,0,pi*2,true)
 }
 c.fill('evenodd');c.restore()
}

// High-fashion editorial title mark
text('MY FAIR LADY',152,504,22,'#181519','Georgia',700)
text('ASCOT · 1964',814,504,13,'#CE3076','Georgia',600)
```

### O38 · The Sound of Music

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// The Sound of Music (1965) · Storybook 3D sculpted Austrian Alps helicopter aerial + grass-level orbit
const texs=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg)
 if(T.SRGBColorSpace)map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4;texs.push(map);return map
}
function stdMat(props){return new T.MeshStandardMaterial(props)}

// Cobalt 1960s widescreen storybook sky dome #2F6FD0 fading cleanly toward bright horizon
const skyTex=surface(1024,512,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#1b52b8');g.addColorStop(.45,'#2F6FD0')
 g.addColorStop(.78,'#7fb3ee');g.addColorStop(1,'#dbeeff')
 p.fillStyle=g;p.fillRect(0,0,w,h)
})
scene.add(new T.Mesh(new T.SphereGeometry(110,32,20),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false})))
// Subtle 25% lilac atmospheric haze on farthest ridges ONLY
scene.fog=new T.Fog(0x9cb4e0,34,96)

// Bright high sun behind camera + warm sky bounce
key.color.setHex(0xfff7e2);key.intensity=3.6;key.position.set(16,24,18)
const skyFill=new T.DirectionalLight(0x8ecaff,1.25);skyFill.position.set(-14,10,-16);scene.add(skyFill)

// Procedural CanvasTextures: Miyazaki emerald wildflower meadow + smooth sculpted Alpine snow-and-rock slopes
const meadowTex=surface(1024,1024,(p,w,h)=>{
 p.fillStyle='#3FA33A';p.fillRect(0,0,w,h)
 // Rolling sunlit grass patches & soft cloud-shadow dapples
 for(let i=0;i<36;i++){
  const cx=rand(i*7)*w,cy=rand(i*13)*h,r=60+rand(i*5)*130
  const g=p.createRadialGradient(cx,cy,8,cx,cy,r)
  g.addColorStop(0,i%3?'rgba(116,204,74,.38)':'rgba(32,102,48,.28)')
  g.addColorStop(1,'rgba(63,163,58,0)')
  p.fillStyle=g;p.fillRect(cx-r,cy-r,r*2,r*2)
 }
 // Painterly directional grass blades & alpine wildflowers (buttercups, edelweiss, gentian)
 for(let i=0;i<14000;i++){
  p.fillStyle=i%4===0?'#5bc248':i%3===0?'#2d7d34':'#49ad3d'
  p.fillRect(rand(i*3)*w,rand(i*11)*h,2,7)
 }
 const flowerCols=['#ffe659','#ffffff','#66b8ff','#ffd24c']
 for(let i=0;i<900;i++){
  p.fillStyle=flowerCols[i%4]
  p.beginPath();p.arc(rand(i*17)*w,rand(i*23)*h,2.2+rand(i*5)*1.8,0,pi*2);p.fill()
 }
})
meadowTex.wrapS=meadowTex.wrapT=T.RepeatWrapping;meadowTex.repeat.set(3,3)

const peakTex=surface(512,512,(p,w,h)=>{
 // Sculpted snow cap smoothly transitioning along slope into warm grey-ochre Alpine rock & emerald foothills!
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#ffffff');g.addColorStop(.26,'#eef5ff')
 g.addColorStop(.40,'#8d867c');g.addColorStop(.62,'#5e764e');g.addColorStop(1,'#3FA33A')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 // Organic snowlines & sculpted rock ridges
 for(let i=0;i<36;i++){
  const x=rand(i*7)*w,len=58+rand(i*11)*96
  p.fillStyle='#ffffff';p.beginPath();p.moveTo(x-22,126);p.lineTo(x,126+len);p.lineTo(x+22,126);p.fill()
  p.fillStyle='rgba(92,82,70,.48)';p.beginPath();p.moveTo(x-18,195);p.lineTo(x+6,335);p.lineTo(x+24,195);p.fill()
 }
})
const valleyTex=surface(512,512,(p,w,h)=>{
 p.fillStyle='#3b943a';p.fillRect(0,0,w,h)
 // Patchwork Austrian farmland fields below the mountain
 const cols=['#53ad42','#338234','#6ebb4e','#479c3f','#82bf54']
 for(let r=0;r<8;r++)for(let c0=0;c0<8;c0++){
  p.fillStyle=cols[(r*5+c0*3)%cols.length];p.fillRect(c0*64,r*64,62,62)
 }
})

// Valley floor & gleaming Alpine lake
const valley=new T.Mesh(new T.PlaneGeometry(160,160),stdMat({map:valleyTex,roughness:.92}))
valley.rotation.x=-pi/2;valley.position.set(0,-4.4,-22);group.add(valley)
const lake=new T.Mesh(new T.CylinderGeometry(11,11,.15,36),stdMat({color:0x2b82c2,roughness:.18,metalness:.26}))
lake.scale.set(1.5,1,.85);lake.position.set(-14,-4.25,-30);group.add(lake)

// Sculpted smooth rounded Alpine ridges (layered foothills + majestic distant snow-capped Salzburg peaks!)
const peakMat=stdMat({map:peakTex,roughness:.76})
const ridgeSpecs=[
 [-28,-54,18,22,1.35],[-10,-62,21,28,1.2],[12,-60,20,26,1.25],[30,-52,18,21,1.35],
 [-22,-36,12,10,1.4],[22,-38,13,11,1.35],[0,-48,16,19,1.3],[-34,-28,11,8.5,1.2],[34,-26,11,9,1.2]
]
ridgeSpecs.forEach(([px,pz,rad,h,sx],i)=>{
 const g=new T.SphereGeometry(rad,28,18,0,pi*2,0,pi*.56)
 const m=new T.Mesh(g,peakMat)
 m.scale.set(sx,h/rad,.95);m.position.set(px,-5.2,pz);m.rotation.y=rand(i*9)*pi
 group.add(m)
})

// Sculpted foreground emerald hilltop meadow (where Maria spins!)
const hill=new T.Mesh(new T.SphereGeometry(12.2,40,24),stdMat({map:meadowTex,roughness:.88}))
hill.scale.set(1.52,.62,1.24);hill.position.set(0,-8.65,-4.5);group.add(hill)

// Rounded storybook Alpine spruce groves framing the meadow slopes
const pineMat=stdMat({color:0x1f6b36,roughness:.84}),pineLit=stdMat({color:0x2d853e,roughness:.82})
const trunkMat=stdMat({color:0x5e3c26,roughness:.9})
for(let i=0;i<44;i++){
 const side=i%2?1:-1,tx=side*(6.8+rand(i*5)*16),tz=-8.5-rand(i*9)*19,th=2.4+rand(i*7)*2.2
 const tr=new T.Mesh(new T.CylinderGeometry(.12,.18,th*.45,8),trunkMat);tr.position.set(tx,-3.9,tz);group.add(tr)
 for(let tier=0;tier<3;tier++){
  const cn=new T.Mesh(new T.ConeGeometry(th*(.38-tier*.08),th*.52,12),tier===2?pineLit:pineMat)
  cn.position.set(tx,-3.2+tier*th*.34,tz);group.add(cn)
 }
}

// Knee-high living Miyazaki grass blades & wildflowers bending in rolling wind gusts!
const bladeGeo=new T.ConeGeometry(.11,.74,5);bladeGeo.translate(0,.37,0)
const flowerGeo=new T.SphereGeometry(.09,8,6)
const grassMats=[stdMat({color:0x3fa33a,roughness:.82}),stdMat({color:0x66c449,roughness:.8}),stdMat({color:0x2d8534,roughness:.85})]
const flwMats=[stdMat({color:0xffe45c,roughness:.6}),stdMat({color:0xffffff,roughness:.6}),stdMat({color:0x78c4ff,roughness:.6})]
const tufts=[]
for(let i=0;i<145;i++){
 const ang=rand(i*7)*pi*2,rr=1.0+rand(i*13)*7.4
 const gx=cos(ang)*rr*1.25,gz=-4.5+sin(ang)*rr*1.05
 // Project onto ellipsoid hill surface
 const gy=-8.65+Math.sqrt(Math.max(0,1-(gx*gx)/(18.5*18.5)-((gz+4.5)*(gz+4.5))/(15.1*15.1)))*7.56
 const bm=new T.Mesh(bladeGeo,grassMats[i%3])
 bm.position.set(gx,gy-.04,gz);bm.scale.setScalar(.8+rand(i*19)*.75);group.add(bm)
 if(i%4===0){
  const fl=new T.Mesh(flowerGeo,flwMats[i%3]);fl.position.set(0,.68,0);bm.add(fl)
 }
 tufts.push({m:bm,x:gx,z:gz,ph:rand(i*11)*6})
}

// Lit white cotton-ball cumulus clouds drifting across the Alpine sky!
const cloudMat=stdMat({color:0xffffff,roughness:.92})
const clouds=[]
for(let i=0;i<11;i++){
 const cg=new T.Group(),cx=-30+i*6.4,cy=7.8+rand(i*9)*4.8,cz=-15-rand(i*13)*28
 cg.position.set(cx,cy,cz);group.add(cg)
 for(let j=0;j<6;j++){
  const puff=new T.Mesh(new T.SphereGeometry(1.5+rand(i*7+j)*1.5,14,12),cloudMat)
  puff.position.set((j-2.5)*1.35,sin(j*1.4)*.55,(j%2-.5)*.85);cg.add(puff)
 }
 clouds.push({cg,x0:cx,sp:.42+rand(i*3)*.32})
}

// HERO: MARIA spinning joyously on the sunlit Alpine crest (blue dirndl, crisp white pinafore apron, wide arms, carpet bag & guitar case!)
const maria=new T.Group();maria.position.set(0,-1.12,-4.5);group.add(maria)
const mp=(geo,col,px,py,pz,par=maria)=>{const m=new T.Mesh(geo,stdMat({color:col,roughness:.52}));m.position.set(px,py,pz);par.add(m);return m}
// Twirling flared alpine blue skirt + crisp white apron
mp(new T.ConeGeometry(.76,1.16,22),0x305e96,0,.58,0)
mp(new T.CylinderGeometry(.32,.66,.92,18,1,false,-pi*.42,pi*.84),0xfdf8ee,0,.62,.06)
// Bodice, puffed blouse & chestnut head
mp(new T.CylinderGeometry(.22,.26,.52,14),0x244875,0,1.26,0)
mp(new T.SphereGeometry(.22,16,14),0xf6c9a5,0,1.72,0)
mp(new T.SphereGeometry(.235,14,12),0xa66e38,0,1.78,-.04)
// Tiny white edelweiss blossom tucked in hair
mp(new T.SphereGeometry(.07,8,6),0xffffff,.16,1.92,.06)
// Articulated outstretched joyful arms!
const armL=new T.Group();armL.position.set(-.24,1.44,0);maria.add(armL)
const armR=new T.Group();armR.position.set(.24,1.44,0);maria.add(armR)
mp(new T.CylinderGeometry(.065,.075,.88,10),0xfdf8ee,-.44,0,0,armL).rotation.z=pi/2
mp(new T.CylinderGeometry(.065,.075,.88,10),0xfdf8ee,.44,0,0,armR).rotation.z=pi/2
mp(new T.SphereGeometry(.075,8,6),0xf6c9a5,-.9,0,0,armL)
mp(new T.SphereGeometry(.075,8,6),0xf6c9a5,.9,0,0,armR)
// Carpet-stripe travel bag & acoustic guitar case resting nearby on the grass crest!
const bag=mp(new T.BoxGeometry(.48,.38,.24),0xb3382c,-1.42,.18,.42)
bag.rotation.y=.42
const gCase=mp(new T.BoxGeometry(.96,.18,.34),0x694228,1.36,.1,.54)
gCase.rotation.y=-.52

function update(tt){
 const s=tt*params.speed
 const p1=ease(clamp(s/2.0)),p2=ease(clamp((s-2.0)/2.0)),p3=ease(clamp((s-4.0)/2.0))
 // Maria spins continuously across all 3 beats, lifting arms skyward in Beat 3!
 maria.rotation.y=s*2.35
 const armLift=.18+p3*.48+sin(s*3.2)*.08
 armL.rotation.z=-armLift;armR.rotation.z=armLift

 // Rolling Miyazaki wind wave across all 145 meadow grass tufts!
 tufts.forEach(tf=>{
  const gust=sin(s*3.2+tf.x*.45+tf.z*.35+tf.ph*.15)
  tf.m.rotation.z=.22+gust*.28;tf.m.rotation.x=.12+gust*.14
 })
 clouds.forEach(cl=>{cl.cg.position.x=cl.x0+s*cl.sp})

 // One continuous Ted McCord helicopter shot:
 // Act 1 (0-2s): High flight weaving through sunlit cumulus clouds & snow peaks
 // Act 2 (2-4s): Swooping descent across pine forest & valley onto hilltop meadow
 // Act 3 (4-6s): Low grass-level orbit around spinning Maria (~22 deg/s, Maria ~1/4 frame height against snow peaks & blue sky!)
 let cx,cy,cz,tx,ty,tz,fov
 if(s<2.0){
  const k=p1
  cx=-11.5+k*7.2
  cy=13.2-k*5.6
  cz=17.5-k*10.2
  tx=-2+k*2;ty=1.2-k*1.5;tz=-28+k*17
  fov=42-k*4
 }else if(s<4.0){
  const k=p2
  const ang=-.52+k*.84,rad=13.5-k*7.2
  cx=sin(ang)*rad
  cy=7.6-k*7.15
  cz=-4.5+cos(ang)*rad
  tx=0;ty=-.2+k*.65;tz=-10+k*5.5
  fov=38-k*4
 }else{
  const k=p3
  const ang=.32+k*1.02,rad=6.3-k*.4
  cx=sin(ang)*rad
  cy=.45-k*.18
  cz=-4.5+cos(ang)*rad
  tx=0;ty=.78+k*.25;tz=-4.5
  fov=34
 }
 camera.fov=fov/params.zoom;camera.updateProjectionMatrix()
 camera.position.set(cx,cy,cz);camera.lookAt(tx,ty,tz)
}
return {scene,camera,update,dispose(){texs.forEach(tx=>tx.dispose())}}
})

// 1920x1080 widescreen Todd-AO overlay: sunlit alpine breeze motes & clean framing bars
c.save()
c.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0)
for(let i=0;i<90;i++){
 const px=(rand(i*17)*1920+time*68)%1920,py=90+rand(i*23)*900+sin(time*2+i)*12
 c.fillStyle='rgba(255,252,230,.36)';c.beginPath();c.arc(px,py,1.6+rand(i*5)*1.8,0,pi*2);c.fill()
}
c.fillStyle='#0d1824';c.fillRect(0,0,1920,76);c.fillRect(0,1004,1920,76)
c.fillStyle='#f6efe0';c.font='700 24px "Georgia",serif';c.textAlign='left';c.fillText('THE SOUND OF MUSIC',84,1050)
c.fillStyle='#d9b25f';c.font='600 18px "Georgia",serif';c.textAlign='right';c.fillText('SALZBURG ALPS · 1965',1836,1050)
c.restore()
```

### O39 · A Man for All Seasons

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// A Man for All Seasons (1966) · Hans Holbein the Younger Northern Renaissance Tudor oil portrait
const p1=ease(phase(0,1.95)),p2=ease(phase(1.95,3.95)),p3=ease(phase(3.95,6.0))
const candleFade=ease(phase(4.85,6.0))

// Camera: Beat 1 tight close-up on face & SS gold chain -> Beat 2 pull back to full 1527 Holbein portrait -> Beat 3 pull back into dark candlelit Tudor oak room!
const camZ=1.74-p1*.18-p2*.64-p3*.12
const camY=-44+p1*10+p2*40+p3*14

// Dark oak Tudor chamber visible as camera pulls back in Beat 3
bg('#141113')
c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480,-270-camY)

// Oak-paneled Tudor chamber background (revealed on far left/right during pull-back)
box(-140,-100,1240,740,'#1b140e')
for(let x=-120;x<1080;x+=78){
 box(x,-80,68,680,'#221912');frameBox(x+6,20,56,480,'#130d09',2)
}
// Leaded Tudor casement window on far left catching faint amber dusk light
box(-30,68,144,248,'#2c261c')
for(let gx=-30;gx<=114;gx+=36)line(gx,68,gx,316,'#141113',2.2)
for(let gy=68;gy<=316;gy+=42)line(-30,gy,114,gy,'#141113',2.2)

// Deep emerald-green Holbein damask velvet curtain (#1F4A26) draped across portrait background
for(let i=0;i<15;i++){
 const gx=96+i*54
 const fg=c.createLinearGradient(gx,0,gx+58,0)
 fg.addColorStop(0,'#0f2814');fg.addColorStop(.42,'#1F4A26');fg.addColorStop(.68,'#2c6134');fg.addColorStop(1,'#0d2211')
 box(gx,-70,58,660,fg)
}
// Subtle woven Tudor gold damask motifs faintly visible in green curtain
c.save();c.globalAlpha=.12
for(let r=0;r<7;r++)for(let col=0;col<10;col++){
 const dx=124+col*76+(r%2)*38,dy=16+r*82
 path(`M${dx} ${dy-14}L${dx+12} ${dy}L${dx} ${dy+14}L${dx-12} ${dy}Z`,'#B0801E')
}
c.restore()
// Soft upper-left Holbein chiaroscuro key light glow across curtain & sitter
shade(332+p1*24,158,340,'#f7d08458')

// === HALF-LENGTH TUDOR SITTER: SIR THOMAS MORE (1527 Holbein composition) ===
const breath=sin(time*1.35)*1.5
const nod=ease(phase(2.9,3.45))*(1-ease(phase(3.75,4.25)))*6
local(480,290+breath,0,()=>{
 // Rich crimson velvet pleated sleeves (#6E0C15) with sharp bright velvet specular ridges!
 path('M-244 268Q-234 104 -142 58L-76 84L-110 268Z','#7d121d')
 path('M244 268Q234 104 142 58L76 84L110 268Z','#580b13')
 // Sharp Holbein velvet light-ridges on sleeves
 path('M-220 256Q-202 128 -142 78L-122 88Q-176 144 -190 256Z','#c83240aa')
 path('M-168 256Q-156 154 -116 96L-100 104Q-136 162 -146 256Z','#ab253388')
 path('M176 256Q166 154 128 96L114 104Q148 162 158 256Z','#991e2b7a')

 // Heavy pitch-black velvet robe body (#141113)
 path('M-148 58Q0 28 148 58L184 268H-184Z','#141113')

 // Sumptuous dark-brown SABLE FUR COLLAR (#3E2818) rendered hair-by-hair!
 path('M-162 66Q-114 150 -54 202L-10 268H-134L-172 140Z','#4a301d')
 path('M162 66Q114 150 54 202L10 268H134L172 140Z','#321f12')
 for(let i=0;i<520;i++){
  const side=i%2?1:-1,t0=rand(i*5),sp=rand(i*13)
  const fx=side*(42+t0*118)+(sp-.5)*28,fy=64+t0*184+(sp-.5)*24
  const ang=side*(.42+t0*.42)+(rand(i*17)-.5)*.22
  const fCol=i%5===0?'#d6a36b88':i%3===0?'#94653f99':i%2?'#24140a99':'#5c3b2399'
  line(fx,fy,fx+cos(ang)*14,fy+sin(ang)*14,fCol,1.3)
 }

 // Crisp ivory Tudor linen under-collar & modelled neck
 path('M-38 46L0 86L38 46L24 30H-24Z','#f2e7cf')
 box(-26,-4,52,62,'#bd845a',14)

 // Fully modelled Northern Renaissance portrait head (soft upper-left light, sculpted Tudor cheekbones!)
 local(0,nod,0,()=>{
  const fg=c.createRadialGradient(-24,-84,8,0,-58,92)
  fg.addColorStop(0,'#f6d4a8');fg.addColorStop(.50,'#d49b6f');fg.addColorStop(.84,'#875032');fg.addColorStop(1,'#422415')
  path('M-52 -110Q-56 -38 -40 -6Q-16 20 0 22Q16 20 40 -6Q56 -38 52 -110Q0 -136 -52 -110Z',fg)
  // Soft temple & cheek bone glazes + subtle Tudor jawline stubble shading
  shade(-20,-68,26,'#ffe6c455');shade(24,-40,30,'#4a241448')
  path('M-34 -16Q0 22 34 -16Q18 14 0 16Q-18 14 -34 -16Z','#422a1d38')
  path('M-6 -84L-11 -42Q-4 -34 5 -38','#6b3e24',2.2)
  line(-8,-78,-10,-46,'#ffe5be88',2.2) // sunlit nasal bridge highlight
  // Subtle gaze shift: looks slightly left in Beat 1, then meets viewer's eyes, then glances down to letter in Beat 2!
  const gazeX=-3.2+ease(phase(.65,1.25))*3.2
  const gazeY=ease(phase(2.8,3.4))*2.5
  const blink=ease(phase(1.35,1.52))*(1-ease(phase(1.58,1.76)))
  for(const s of [-1,1]){
   path(`M${s*12} -82Q${s*24} -88 ${s*36} -81`,'#3a2316',2.6)
   if(blink>.5){
    path(`M${s*16} -70Q${s*24} -66 ${s*32} -70`,'#3a2316',2.2)
   }else{
    c.beginPath();c.ellipse(s*24,-70,8,4.6,0,0,pi*2);c.fillStyle='#ebe0cc';c.fill()
    dot(s*24+gazeX,-70+gazeY,3.8,'#261810')
    dot(s*24+gazeX-1.5,-71.5+gazeY,1.2,'#fff5dc')
   }
  }
  // Composed resolute mouth & silver-brown hair tufts under cap
  path('M-18 -18Q0 -13 18 -18','#592e1f',2.6)
  path('M-14 -16Q0 -11 14 -16','#c48b6644',1.4)
  path('M-68 -96Q-76 -46 -56 -14L-50 -86Z','#4a3b30')
  path('M68 -96Q76 -46 56 -14L50 -86Z','#2d221b')
  // Black velvet Tudor flat cap with soft crown sheen
  path('M-98 -116Q-18 -176 90 -126Q98 -90 64 -90L-64 -90Q-100 -90 -98 -116Z','#141113')
  path('M-78 -124Q-18 -158 58 -126','#3e352f77',4.5)
 })

 // === COLLAR OF ESSES (TUDOR SS GOLD CHAIN #B0801E) — DOUBLE SPECULAR HIGHLIGHTS ON EVERY LINK! ===
 const glSweep=time*2.2
 for(let i=0;i<23;i++){
  const a=pi*.13+i/22*pi*.74,cx=cos(a)*126,cy=58+sin(a)*132
  // Shadow underneath gold link
  dot(cx+2,cy+4,10,'#0e080488')
  // Burnished gold S-link
  ring(cx,cy,9.6,'#6e4c10',4.4)
  ring(cx-.5,cy-.5,8.6,'#B0801E',2.8)
  // Holbein signature: TWO crisp specular highlight glints per metal piece!
  const pulse=.55+.45*sin(glSweep-i*.35)
  dot(cx-3.2,cy-3.4,1.9+pulse*.9,'#fff4c2')
  dot(cx+3.0,cy+2.6,1.2+pulse*.5,'#f4d274')
 }
 // Tudor Rose gold pendant at nadir of chain
 dot(0,196,20,'#6e4c10');dot(0,196,15.5,'#B0801E');ring(0,196,16,'#f5d478',1.8)
 dot(0,196,7,'#6E0C15');dot(-4,191,2.6,'#fff8d6');dot(4,200,1.6,'#f4d274')

 // Rolled parchment letter sealed with crimson Tudor wax held in foreground hands
 local(-22,226,-.08,()=>{
  box(-68,-20,136,38,'#eedbb2',6)
  line(-54,-7,52,-7,'#6e5435aa',1.7);line(-54,3,38,3,'#6e5435aa',1.7)
  // Crimson wax seal with specular highlight
  dot(26,4,10,'#8c121e');ring(26,4,10,'#42060b',1.6);dot(23,1,2.8,'#f29494aa')
 })
})

// Flickering brass candlestick on oak side table (right margin, revealed as camera pulls back in Beat 3!)
const flk=.80+.20*sin(time*14)+.10*cos(time*23)
const candBright=(1-candleFade*.86)*flk
local(818,376,0,()=>{
 // Brass candlestick pedestal
 path('M-22 110H22L10 92H-10Z','#d6a236');box(-4,18,8,76,'#9e7019')
 path('M-16 18H16L10 26H-10Z','#d6a236')
 // Tallow candle
 box(-7,-42,14,60,'#efe4cc',2)
 if(candBright>.08){
  shade(0,-58,185*candBright,'#f8c25c72')
  path(`M0 ${-82-candBright*12}Q10 -62 0 -46Q-10 -62 0 ${-82-candBright*12}Z`,'#ffd25c')
  dot(0,-56,4.2,'#fffce0')
 }
})
c.restore()

// Aged warm gallery varnish glaze + dramatic candle-out darkening in final second!
const varn=c.createRadialGradient(480,250,155,480,270,565)
varn.addColorStop(0,`rgba(248,210,132,${.12*(1-candleFade*.7)})`)
varn.addColorStop(.72,`rgba(26,15,6,${.30+candleFade*.48})`)
varn.addColorStop(1,`rgba(10,6,3,${.76+candleFade*.20})`)
box(0,0,960,540,varn)

// Authentic subtle oil-painting craquelure hairline cracks across canvas
c.save();c.strokeStyle='#180e0644';c.lineWidth=.75
for(let i=0;i<58;i++){
 const cx=rand(i*7)*960,cy=rand(i*13)*540
 c.beginPath();c.moveTo(cx,cy)
 c.lineTo(cx+24-rand(i+2)*48,cy+18-rand(i+5)*36)
 c.lineTo(cx+44-rand(i+9)*88,cy+44-rand(i+11)*42)
 c.stroke()
}
c.restore()

// Subtle antique gold frame inlay & caption
frameBox(16,14,928,512,'#B0801E66',2)
text('A MAN FOR ALL SEASONS  ·  MDXXVII',480,516,11,'#d4b476','Georgia',600)
```

### O40 · In the Heat of the Night

```json
{"parts":["brush","paper","extras"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// In the Heat of the Night (1967) · Strict 3-ink Risograph night print (#EC5032 orange-red, #162C76 deep blue, #FF48B0 fluorescent pink on #F7F2E7 paper)
// Light IS the absence of ink (bare warm paper #F7F2E7 ringed in #FF48B0)!
const boil=Math.floor(time*8)
const misX=2.6+(rand(boil*7)-.5)*1.6
const misY=2.2+(rand(boil*13)-.5)*1.4
const p1=ease(phase(0,2.0)),p2=ease(phase(2.0,3.9)),p3=ease(phase(3.9,6.0))

// Handheld camera choreography: sweep -> tense reverse push -> electric standoff push-in!
const shakeX=sin(time*7.4)*2.2+cos(time*11.3)*1.1
const shakeY=cos(time*6.2)*1.8
const camZ=1+p1*.08+p2*.22+p3*.18
const camX=-26+p1*26+p2*16-p3*12+shakeX
const camY=shakeY-p2*10-p3*14

// Warm bare Risograph paper #F7F2E7
bg('#F7F2E7')

c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480-camX,-270-camY)

// === INK PLATE 1: DOMINANT ORANGE-RED #EC5032 HEAT FIELD (~60% frame, vertical squeegee drip streaks!) ===
box(-60+misX,-40+misY,1080,620,'#EC5032')
// Vertical ink drip / squeegee roller streaks in darker orange-red density
for(let i=0;i<68;i++){
 const dx=-40+rand(i*17)*1040,dw=2+rand(i*5)*9,dh=120+rand(i*11)*440
 box(dx+misX,-30+rand(i*23)*120,dw,dh,i%3?'#d63c2066':'#f7f2e718')
}
// Angled orange-red halftone dots near top sky where deep blue night ink creeps in
c.fillStyle='#162C7638'
for(let gx=-40;gx<1000;gx+=14){
 for(let gy=-20;gy<165;gy+=14){
  const r=clamp((165-gy)/165)*4.2
  if(r>.5){c.beginPath();c.arc(gx+(gy%28?7:0),gy,r,0,pi*2);c.fill()}
 }
}

// === LIGHT = ABSENCE OF INK! Bare paper #F7F2E7 beams & halos ringed in FLUORESCENT PINK #FF48B0 ===
const beamSweep=-120+p1*138-p2*18
const lampX=496,lampY=118

// Hanging railway platform lamp halo (bare paper center + fluorescent pink ring!)
dot(lampX-misX,lampY+misY,108,'#FF48B088')
dot(lampX,lampY,74,'#F7F2E7')

// Handheld deputy flashlight beam sweeping across platform in Beat 1, locking onto Virgil Tibbs!
const b1EndX=352+beamSweep*(1-p2)
path(`M78 332L${b1EndX-48} 214L${b1EndX+74} 458L78 358Z`,'#FF48B0aa')
path(`M82 336L${b1EndX-36} 230L${b1EndX+60} 446L82 354Z`,'#F7F2E7')

// Second & third crisscrossing flashlight beams igniting in Beat 2–3!
if(p2>.08){
 c.save();c.globalAlpha=clamp(p2*1.4)
 path('M892 318L428 218L364 446L892 348Z','#FF48B099')
 path('M888 322L436 232L378 436L888 344Z','#F7F2E7')
 c.restore()
}
// Patrol car flashing roof beacon (bare paper flash + fluorescent pink pulse!)
const flash=.5+.5*sin(time*12.5)
if(p2>.15){
 dot(762-misX,326+misY,54+flash*34,'#FF48B099')
 dot(762,326,24+flash*22,'#F7F2E7')
}

// === INK PLATE 2: DEEP BLUE #162C76 KNOCKOUT SILHOUETTES (Sparta water tower, Diner, tracks, patrol car) ===
// Subtle fluorescent pink rim plate offset behind silhouettes!
const drawSparta=(dx,dy,col)=>{
 // Sparta, Mississippi municipal water tower
 box(142+dx,88+dy,92,66,col,6)
 path(`M136 ${90+dy}L188 ${56+dy}L240 ${90+dy}Z`,col)
 line(152+dx,154+dy,134+dx,372+dy,col,5.5)
 line(224+dx,154+dy,242+dx,372+dy,col,5.5)
 line(188+dx,154+dy,188+dx,372+dy,col,4.2)
 line(144+dx,222+dy,232+dx,286+dy,col,2.6);line(232+dx,222+dy,144+dx,286+dy,col,2.6)
 line(138+dx,292+dy,238+dx,348+dy,col,2.4);line(238+dx,292+dy,138+dx,348+dy,col,2.4)
 // Town station buildings & neon DINER
 box(-50+dx,248+dy,178,158,col)
 box(258+dx,264+dy,146,142,col)
 box(578+dx,236+dy,198,170,col)
 box(792+dx,260+dy,210,146,col)
 box(610+dx,182+dy,132,38,col,4) // DINER rooftop sign box
 // Utility poles & sagging Mississippi power lines
 line(66+dx,128+dy,66+dx,374+dy,col,5);line(42+dx,148+dy,90+dx,148+dy,col,3.2)
 line(878+dx,120+dy,878+dx,374+dy,col,5);line(854+dx,142+dy,902+dx,142+dy,col,3.2)
 path(`M${66+dx} ${148+dy}Q${470+dx} ${204+dy} ${878+dx} ${142+dy}`,col,2.2)
 path(`M${66+dx} ${164+dy}Q${470+dx} ${218+dy} ${878+dx} ${158+dy}`,col,1.8)
 // Station platform lamp post
 line(lampX+126+dx,104+dy,lampX+126+dx,404+dy,col,6)
 path(`M${lampX+126+dx} ${108+dy}Q${lampX+64+dx} ${88+dy} ${lampX+dx} ${114+dy}`,col,5)
 // Patrol car silhouette on right roadside
 path(`M${684+dx} ${398+dy}V${366+dy}L${718+dx} ${362+dy}L${742+dx} ${338+dy}H${816+dx}L${842+dx} ${362+dy}L${874+dx} ${368+dy}V${398+dy}Z`,col)
 // Dark ground platform
 box(-60,394+dy,1080,180,col)
}
// Fluorescent pink rim halo pass offset by misregistration
drawSparta(-misX*1.3,-misY*1.1,'#FF48B0')
// Crisp deep blue #162C76 silhouette knockout pass
drawSparta(0,0,'#162C76')

// Bare paper #F7F2E7 glowing signage & Diner windows + railway crossing tracks!
text('SPARTA',188,128,15,'#F7F2E7','Helvetica Neue',900)
text('DINER',676,208,22,'#F7F2E7','Helvetica Neue',900)
for(let w=0;w<4;w++){
 box(598+w*40-misX*.6,274+misY*.6,24,42,'#FF48B0')
 box(598+w*40,274,24,42,'#F7F2E7')
}
// Perspective steel railway tracks & wooden ties glinting with bare paper light
line(220,560,468,396,'#F7F2E7',4.5);line(748,560,518,396,'#F7F2E7',4.5)
for(let k=0;k<8;k++){
 const ry=406+k*21
 line(452-k*34,ry,536+k*34,ry,'#EC5032aa',2.6)
}

// === HERO STANDOFF: VIRGIL TIBBS (left, erect posture, white collar, slim tie, suitcase) vs CHIEF GILLESPIE (right, campaign hat, aviator glasses) ===
const standTall=ease(phase(3.6,4.65))
const stepClose=p2*24+p3*18

const drawTibbs=(dx,dy,col,details)=>{
 local(348+stepClose+dx,372+dy,0,()=>{
  c.scale(1.26,1.26)
  // Suitcase at feet
  box(-72,56,42,36,col,3);path('M-58 56V48H-44V56',col,2.6)
  // Suit trousers & tailored jacket straightening proudly in Beat 3!
  path(`M-24 118L-18 18H18L24 118Z`,col)
  path(`M-28 24L-32 ${-62-standTall*6}Q0 ${-76-standTall*6} 32 ${-62-standTall*6}L28 24Z`,col)
  // Head
  dot(0,-92-standTall*6,19,col)
  if(details){
   // Crisp bare-paper white shirt collar & slim dark tie + warm orange-halftone lit cheek!
   path(`M-11 ${-68-standTall*6}L0 ${-42-standTall*6}L11 ${-68-standTall*6}Z`,'#F7F2E7')
   path(`M-3 ${-64-standTall*6}L3 ${-64-standTall*6}L4 ${-20-standTall*6}L0 ${-14-standTall*6}L-4 ${-20-standTall*6}Z`,'#162C76')
   // Lit profile cheek in orange-red ink + paper highlight!
   path(`M2 ${-108-standTall*6}Q19 ${-104-standTall*6} 18 ${-82-standTall*6}L4 ${-76-standTall*6}Z`,'#EC5032')
   dot(10,-94-standTall*6,2.8,'#F7F2E7')
  }
 })
}

const drawGillespie=(dx,dy,col,details)=>{
 local(618-stepClose+dx,370+dy,0,()=>{
  c.scale(1.26,1.26)
  // Broad-shouldered Mississippi police chief uniform
  path('M-28 118L-22 20H22L28 118Z',col)
  path('M-34 26L-38 -58Q0 -74 38 -58L32 26Z',col)
  dot(0,-88,20,col)
  // Campaign sheriff hat
  box(-38,-104,76,7,col,2)
  path('M-24 -104L-16 -128H16L24 -104Z',col)
  if(details){
   // Sheriff badge star & glinting aviator sunglasses!
   dot(16,-36,5.5,'#F7F2E7')
   // Lit cheek in orange-red + paper-white aviator reflection
   path('M-18 -102Q-20 -78 -4 -74L-2 -102Z','#EC5032')
   box(-16,-94,12,7,'#F7F2E7',2);box(-1,-94,10,7,'#FF48B0',2)
  }
 })
}

// Fluorescent pink rim-light offset pass (giving unmistakable Risograph rim glow!)
drawTibbs(misX*1.6,-misY,'#FF48B0',false)
drawGillespie(-misX*1.6,-misY,'#FF48B0',false)
// Pure deep blue #162C76 knockout figure pass + bare-paper details
drawTibbs(0,0,'#162C76',true)
drawGillespie(0,0,'#162C76',true)

// Angled Risograph halftone dots & ink grain/pinholes across composition
c.fillStyle='#162C7626'
for(let gx=-40;gx<1000;gx+=16){
 for(let gy=-20;gy<560;gy+=16){
  const r=1.5+1.1*sin(gx*.02+gy*.03+boil*.3)
  c.beginPath();c.arc(gx+misX,gy+misY,r,0,pi*2);c.fill()
 }
}
c.restore()

// Risograph pinholes (bare paper specks) + deep blue ink grain + crisp warm paper print margin
noise(1800,'#F7F2E730')
noise(1100,'#162C7622')
frameBox(16,14,928,512,'#F7F2E7',14)
text('IN THE HEAT OF THE NIGHT  ·  1967',480,522,12,'#162C76','Helvetica Neue',900)
```
