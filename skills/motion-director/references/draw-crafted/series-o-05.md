# Cutroom drawings · series-o-05

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O41 · Oliver!

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const pushIn=sm(0,1.75),track=sm(1.65,3.55),roarP=sm(3.35,4.15),pullOut=sm(4.95,5.95)
const shake=Math.exp(-Math.pow((time-3.85)/.24,2))*sin(time*54)*5.5
const camScale=(.74+.36*pushIn+.18*roarP-.36*pullOut)
const camX=480+(track*42-roarP*26)*(1-pullOut*.85)+shake
const camY=270-(pushIn*12+roarP*16)*(1-pullOut)+shake*.5
const flk=.86+.14*sin(time*11.3)+.06*cos(time*19.7)

// Dark Victorian parlour room & mahogany table outside the toy theatre
bg('#17100c')
box(0,0,960,540,grad('#1e1410','#0f0a08',540))
for(let i=0;i<18;i++)line(i*56,0,i*56,432,'#26181355',1.5)
// Framed parlour wall moulding & brass sconce glow
shade(480,255,440,'#b5793026')
box(-40,420,1040,140,grad('#3d2217','#1d0f09',140))
for(let g=0;g<9;g++)line(-40,430+g*14,1000,430+g*14,'#1a0d0844',1.4)
// Spare cut-out character card resting on the dark mahogany table
local(92,468,-.18,()=>{
 box(-26,-12,52,24,'#f4ecd6',2);box(-22,-9,44,18,'#cbbca0',1)
 dot(-6,0,4,'#2f5a9a');dot(8,-1,3.5,'#c8262c');line(-16,6,16,6,'#1f1916',1.2)
})
// Subtle puppeteer hand reaching from bottom-left on Beat 1 / Beat 3 pull-out
const handVis=clamp(1-pushIn*.85+pullOut*.9)
if(handVis>.02){
 c.save();c.globalAlpha=handVis
 local(82-pushIn*22,492+sin(time*2.2)*3,-.24,()=>{
  path('M-60 44L-18 6Q2-8 22 4L38 14Q46 22 36 28L12 18L-4 44Z','#d5ab89')
  path('M-60 44L-18 6Q2-8 22 4L38 14','#2a1a13',1.6)
  line(34,14,158,-28,'#78634a',2.2)
 })
 c.restore()
}

// Helper: lithographic card cut-out with cream scissor margin (#F4ECD6) and crayon hatching
const cardCut=(d,fill,hatchSide=1)=>{
 c.save();c.lineJoin='round';c.lineCap='round'
 path(d,'#f4ecd6',10.5);path(d,'#d9ceb4',6.5)
 path(d,fill);path(d,'#1d1714',2.2)
 c.save();c.clip(new Path2D(d))
 for(let i=-8;i<14;i++)line(hatchSide*8+i*7,-140,hatchSide*8+i*7-24,40,'#1e161224',1.2)
 c.restore();c.restore()
}

// Camera transform over the entire Victorian toy theatre
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-camX,-camY)

// Theatre stage interior clipped inside the gilt proscenium opening
c.save();c.beginPath();c.rect(112,62,736,374);c.clip()

// Back flat (Plane 0): Workhouse dining hall stone wall & tall gothic arched windows
const px0=-track*12
local(px0,0,0,()=>{
 box(96,58,768,382,grad('#6f685c','#9c927d',382))
 // Stone block masonry litho lines
 for(let r=0;r<9;r++){
  const ry=72+r*38;line(96,ry,864,ry,'#2c262044',1.2)
  for(let col=0;col<12;col++){const sx=108+col*64+(r%2)*32;line(sx,ry,sx,ry+38,'#2c262033',1.1)}
 }
 // Three tall barred workhouse windows with foggy London light
 for(let w=0;w<3;w++){
  const wx=208+w*216
  path(`M${wx} 274V136Q${wx+54} 84 ${wx+108} 136V274Z`,'#d6ccb0')
  path(`M${wx} 274V136Q${wx+54} 84 ${wx+108} 136V274Z`,'#261f1a',2.2)
  for(let b=1;b<4;b++)line(wx+b*27,108,wx+b*27,274,'#383028',2)
  for(let h=0;h<4;h++)line(wx,148+h*32,wx+108,148+h*32,'#383028',1.6)
  // Foggy London chimneys visible outside
  path(`M${wx+8} 272V226H${wx+34}V206H${wx+62}V236H${wx+100}V272Z`,'#7b766c')
 }
 // Wooden signboard on wall
 box(374,94,212,26,'#dfd3b8',2);frameBox(374,94,212,26,'#241d18',1.8)
 text('WORKHOUSE · HALL',480,111,11,'#2a211b','Georgia',700)
})

// Mid flat (Plane 1): Sliding workhouse brick pillars & steaming copper cauldron
const flatSlide=ease(phase(.25,1.85)),px1=-track*28
for(const s of [-1,1]){
 local(px1+s*(1-flatSlide)*128,0,0,()=>{
  const bx=s<0?108:738
  box(bx-5,66,122,334,'#f4ecd6',1);box(bx,70,112,326,'#6d5244')
  frameBox(bx,70,112,326,'#1e1714',2)
  for(let k=0;k<8;k++)line(bx+8,94+k*36,bx+104,94+k*36,'#3d2b2266',1.5)
  // Painted arch bracket
  path(`M${s<0?bx+112:bx} 118Q${s<0?bx+168:bx-56} 118 ${s<0?bx+168:bx-56} 66H${s<0?bx+112:bx}Z`,'#4f3a30')
 })
}

// Long wooden workhouse table & row of cut-out orphan children holding bowls
local(-track*38,0,0,()=>{
 // Enlarged 1.5x flickering candle footlight shadows projected onto back flat!
 c.save();c.globalAlpha=.26*flk
 local(360+track*12,326,0,()=>{c.scale(1.45,1.52);path('M-190 0L-185-86H185L190 0Z','#19110d')})
 c.restore()
 // Row of 6 litho cut-out children behind long bench
 for(let i=0;i<6;i++){
  const cx=232+i*58,bob=sin(time*3.2+i*1.1)*1.8
  local(cx,318+bob,0,()=>{
   cardCut('M-20 18L-22-40Q0-56 22-40L20 18Z','#5b5349',-1)
   path('M-16-12L16-12L18 18H-18Z','#2f5a9a');path('M-16-12L16-12L18 18H-18Z','#1e1714',1.6)
   dot(0,-54,13,'#ead4b5');ring(0,-54,13,'#1e1714',1.8)
   path('M-13-58Q0-72 13-58Q6-64-13-58Z','#5b4432')
   dot(-4,-54,1.6,'#1c1614');dot(4,-54,1.6,'#1c1614')
   // Tiny wooden bowl
   path('M-11-6Q0 6 11-6Z','#b89b72');path('M-11-6Q0 6 11-6Z','#1e1714',1.4)
  })
 }
 // Long dining bench & table flat
 box(186,326,386,66,'#f4ecd6');box(190,330,378,58,'#7c5a3c');frameBox(190,330,378,58,'#1d1612',2)
 for(let p=0;p<3;p++)line(194,344+p*16,564,344+p*16,'#4d342188',1.4)
 // Large steaming iron porridge cauldron on right
 local(684,352,0,()=>{
  for(let s=0;s<4;s++){
   const sy=-64-((time*28+s*22)%68),al=clamp(1-(Math.abs(sy+64))/68)*.55
   c.save();c.globalAlpha=al;path(`M${-16+s*11} ${sy}Q${-26+s*11+sin(time*4+s)*6} ${sy-18} ${-10+s*11} ${sy-34}`,'#efe6cf',3.2);c.restore()
  }
  cardCut('M-54-52H54Q60 22 0 34Q-60 22-54-52Z','#3a3634',1)
  path('M-56-52Q0-62 56-52Q0-42-56-52Z','#d7c79f');path('M-56-52Q0-62 56-52Q0-42-56-52Z','#1e1714',1.8)
 })
})

// Wooden toy theatre stage floor with horizontal metal slider grooves
box(106,384,748,56,'#7d5a3b')
for(let g=0;g<4;g++){
 line(112,394+g*11,848,394+g*11,'#29180d',2.2)
 line(112,396+g*11,848,396+g*11,'#c7a47455',1)
}

// Foreground Hero Cut-outs (Plane 2): Oliver stepping up with empty bowl + Beadle Mr. Bumble roaring
const oliverX=278+ease(phase(.55,2.75))*152
const bowlLift=ease(phase(1.9,2.85))
const flinch=Math.exp(-Math.pow((time-3.95)/.55,2))
const tremble=roarP*(1-pullOut)*sin(time*44)*2.4
const bumbleLean=roarP*.14*(1-pullOut*.6)

// Enlarged 1.5x flickering footlight shadows behind Oliver & Bumble
c.save();c.globalAlpha=.3*flk
local(oliverX-track*46-18,382,0,()=>{c.scale(1.52,1.56);path('M-24 0L-20-84Q0-114 20-84L26 0Z','#150d09')})
local(604-track*46+26,384,0,()=>{c.scale(1.55,1.58);path('M-38 0L-34-118Q0-156 34-118L38 0Z','#150d09')})
c.restore()

// Oliver cut-out on brass slider tab
local(oliverX-track*50+tremble,406-Math.abs(sin(time*5.2))*3*(1-bowlLift),-.04*flinch,()=>{
 // Metal slider rod & card base tab
 line(-150,2,0,2,'#8d7c60',2.4);box(-28,-4,56,8,'#e5d6b3',1);frameBox(-28,-4,56,8,'#231b16',1.4)
 const step=sin(time*6.2)*(1-bowlLift)
 cardCut('M-24 0L-28-46L-22-92Q0-124 22-92L28-46L24 0Z','#7e7160',-1)
 // Trousers & shoes
 line(-8,-30,-11+step*8,-2,'#36302b',8);line(8,-30,11-step*8,-2,'#36302b',8)
 // Blue workhouse jacket with Cruikshank hatching
 path('M-20-82H20L24-30H-24Z','#2f5a9a');path('M-20-82H20L24-30H-24Z','#1d1612',2)
 path('M-8-82L0-64L8-82Z','#efe5cc')
 // Head & expressive face
 dot(0,-100,15,'#ecd2b0');ring(0,-100,15,'#1d1612',2)
 path('M-16-104Q0-122 16-104Q8-112-16-104Z','#5b422d')
 dot(-5,-100,2,'#1d1612');dot(6,-100,2,'#1d1612')
 path(flinch>.2?'M-4-91Q1-95 6-91':'M-4-92Q1-89 6-92','#1d1612',1.6)
 // Raised arms holding the iconic empty wooden porridge bowl!
 const by=-68-bowlLift*36+flinch*6
 path(`M-16-72L14 ${by+6}M14-72L32 ${by+4}`,'#2f5a9a',5.5)
 path(`M-16-72L14 ${by+6}M14-72L32 ${by+4}`,'#1d1612',1.8)
 // Scissor-margin empty bowl
 local(26,by,0,()=>{
  path('M-20-4H20Q16 14 0 14Q-16 14-20-4Z','#f4ecd6',6)
  path('M-18-4H18Q14 12 0 12Q-14 12-18-4Z','#c49c64')
  path('M-18-4H18Q14 12 0 12Q-14 12-18-4Z','#1d1612',1.8)
  path('M-16-4Q0-10 16-4Q0 2-16-4Z','#e8dec3');path('M-16-4Q0-10 16-4','#1d1612',1.3)
 })
})

// Mr. Bumble the Beadle cut-out (cocked tricorne hat, scarlet/navy coat, brass staff, roaring!)
local(592-track*50,410,-bumbleLean,()=>{
 line(0,2,160,2,'#8d7c60',2.4);box(-38,-4,76,8,'#e5d6b3',1);frameBox(-38,-4,76,8,'#231b16',1.4)
 cardCut('M-34 0L-42-56L-34-122Q0-164 34-122L42-56L34 0Z','#2d3a4b',1)
 // Stout waistcoat & scarlet lapel trim
 path('M-32-116H32L38-34H-38Z','#26354d');path('M-14-112H14L18-40H-18Z','#c8262c')
 path('M-32-116H32L38-34H-38Z','#1b1512',2.2)
 for(let b=0;b<4;b++)dot(0,-98+b*15,2.6,'#e0ab36')
 // Brass ladle / staff raised on roar
 line(-36,-72,-66,-126-roarP*14,'#6d4c2c',4.5);dot(-68,-130-roarP*14,8,'#e0ab36')
 // Jowly Cruikshank face & scowling brow
 dot(0,-136,18,'#e4b896');ring(0,-136,18,'#1b1512',2)
 line(-11,-142,-2,-137-roarP*3,'#1b1512',2.8);line(11,-142,2,-137-roarP*3,'#1b1512',2.8)
 dot(-6,-135,2.2,'#1b1512');dot(6,-135,2.2,'#1b1512')
 if(roarP>.15){dot(0,-125,4+roarP*4.5,'#4d1414');ring(0,-125,4+roarP*4.5,'#1b1512',1.6)}
 else path('M-8-126Q0-131 8-126','#1b1512',2)
 // Beadle's gold-braided bicorne hat
 path('M-32-148Q0-176 32-148Q14-142-32-148Z','#1c1715')
 path('M-26-149Q0-169 26-149','#e0ab36',2.2)
 // Speech litho scroll burst on Beat 2/3
 if(roarP>.25){
  c.save();c.globalAlpha=clamp(roarP*1.2)*(1-pullOut)
  path('M-118-174H-24L-18-150L-40-154H-118Z','#f4ecd6');path('M-118-174H-24L-18-150L-40-154H-118Z','#1d1612',1.8)
  text('MORE?!',-70,-158,13,'#c8262c','Georgia',800)
  c.restore()
 }
})

// Deep crimson velvet stage curtains (#C8262C) drawing open
const curtOpen=ease(phase(0,1.5))
for(const s of [-1,1]){
 const edge=s<0?112-curtOpen*52:848+curtOpen*52
 for(let f=0;f<5;f++){
  const fx=s<0?edge-f*22:edge+f*22-22
  box(fx,56,24,386,f%2?'#a61d23':'#c8262c')
  line(fx+3,56,fx+3,440,'#5e0f13',1.6)
 }
 // Gold tassel tieback
 dot(s<0?edge+14:edge-14,264,7,'#e0ab36');ring(s<0?edge+14:edge-14,264,7,'#38240c',1.4)
}
// Top scalloped crimson pelmet with dull-gold fringe (#E0AB36)
for(let v=0;v<7;v++){
 const vx=116+v*104
 path(`M${vx} 62Q${vx+52} 102 ${vx+104} 62Z`,'#c8262c')
 path(`M${vx} 62Q${vx+52} 102 ${vx+104} 62`,'#e0ab36',3.2)
}
c.restore()

// Pollock's Gilt Proscenium Arch & Painted Side Audience Boxes (80-90% width)
// Outer cut-out card surround with cutout hole (evenodd so the painted stage interior stays 100% visible!)
c.save()
c.fillStyle='#f4ecd6'
c.fill(new Path2D('M42 18H918V460H42ZM112 62V436H848V62Z'),'evenodd')
c.fillStyle='#5c161a'
c.fill(new Path2D('M46 22H914V456H46ZM112 62V436H848V62Z'),'evenodd')
c.restore()
frameBox(112,62,736,374,'#e0ab36',5.5)
// Left & Right painted theatre audience boxes (2 tiers per side with tiny painted spectators)
for(const side of [-1,1]){
 const bx=side<0?50:848
 box(bx,62,62,374,'#8f1c22');frameBox(bx,62,62,374,'#e0ab36',3)
 for(let tier=0;tier<2;tier++){
  const ty=88+tier*156
  box(bx+7,ty,48,128,'#2c1415');frameBox(bx+7,ty,48,128,'#e0ab36',2.2)
  // Painted spectators in box
  for(let p=0;p<2;p++){
   const px=bx+21+p*20
   dot(px,ty+64,7,'#e5c5a2');path(`M${px-8} ${ty+94}Q${px} ${ty+70} ${px+8} ${ty+94}Z`,p%2?'#2f5a9a':'#c8262c')
  }
  // Gilt balcony front
  box(bx+4,ty+86,54,42,'#c8262c');frameBox(bx+4,ty+86,54,42,'#e0ab36',2.2)
  for(let r=0;r<3;r++)dot(bx+15+r*16,ty+107,4.5,'#e0ab36')
 }
}
// Top gilt pediment header: "THEATRE ROYAL"
box(46,22,868,42,'#7c171d');frameBox(46,22,868,42,'#e0ab36',3)
path('M334 64Q480 4 626 64Z','#e0ab36');path('M352 60Q480 16 608 60Z','#8f1b22')
path('M334 64Q480 4 626 64Z','#2a1a0c',2)
text('THEATRE ROYAL',480,49,15,'#f4e2ad','Georgia',700)
// Royal crest flourishes
for(const s of [-1,1])path(`M${480+s*156} 44Q${480+s*220} 30 ${480+s*286} 44`,'#e0ab36',2.4)

// Stage Apron & Flickering Candle Footlights with tin reflectors
box(46,434,868,30,'#3b2318');frameBox(46,434,868,30,'#e0ab36',2.4)
for(let i=0;i<7;i++){
 const fx=172+i*102,f2=.85+.15*sin(time*10.4+i*1.9)
 shade(fx,430,72*f2,'#f2c56b48')
 path(`M${fx-16} 454Q${fx} 422 ${fx+16} 454Z`,'#b38632');path(`M${fx-16} 454Q${fx} 422 ${fx+16} 454Z`,'#26180a',1.5)
 path(`M${fx} 436Q${fx-5} 424 ${fx} ${414-f2*6}Q${fx+5} 424 ${fx} 436Z`,'#ffe9a6')
 dot(fx,430,3.2*f2,'#fff9df')
}
c.restore()

// Subtle antique lithograph paper grain & parlour vignette
noise(1600,'#3b2a1a1c')
const vig=c.createRadialGradient(480,270,220,480,270,560)
vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#0d080699')
box(0,0,960,540,vig)
```

### O42 · Midnight Cowboy

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const act1=1-sm(1.85,2.25)
const act2=sm(1.9,2.35)
const triple=sm(3.75,4.35)
const handX=(sin(time*17)*.9+cos(time*11)*.7)*3.2*(1-act2*.7)
const handY=(cos(time*14)*.8+sin(time*23)*.5)*2.5*(1-act2*.7)

// Helper: draw 45-degree coarse Warhol halftone ink dots inside clipped silhouette
const warholHalftone=(x0,y0,w,h,step,col,seed=0)=>{
 c.fillStyle=col
 for(let y=y0;y<y0+h;y+=step){
  for(let x=x0;x<x0+w;x+=step){
   const n=rand(Math.floor(x*.3+y*1.7)+seed)
   const blot=n>.82?step*.52:n<.18?0:step*.34
   if(blot>0){c.beginPath();c.arc(x+((y/step)%2)*step*.5,y,blot,0,pi*2);c.fill()}
  }
 }
}

// Base brushed silver Factory paint ground (#BABCC0) with subtle metallic sheen & canvas weave
const silverG=c.createLinearGradient(0,0,960,540)
silverG.addColorStop(0,'#c8cacf');silverG.addColorStop(.5,'#b6b8bc');silverG.addColorStop(1,'#9ea1a7')
bg(silverG)
for(let i=0;i<220;i++){
 const y=rand(i*13)*540,w=80+rand(i*7)*260
 box(rand(i*3)*960-40,y,w,1.6+rand(i)*2.4,i%2?'#dfe1e644':'#7e818838')
}
// Faint canvas weave texture
for(let x=0;x<960;x+=12)line(x,0,x,540,'#8d909618',1)
for(let y=0;y<540;y+=12)line(0,y,960,y,'#ffffff18',1)

// ACT 1 (0.0s - 2.2s): 6th Avenue Crosswalk — Yellow Taxi screeching in, Joe Buck jumping back, Ratso slapping hood!
if(act1>.01){
 c.save();c.globalAlpha=act1
 const push1=1+sm(0,1.9)*.18
 c.translate(480+handX,270+handY);c.scale(push1,push1);c.translate(-480,-270)
 // Faded silver-washed 1969 Manhattan streetscape
 box(0,0,960,290,'#b9bcc0')
 for(let i=0;i<11;i++){
  const bx=i*92-12,bh=130+rand(i*11)*145
  box(bx,290-bh,86,bh,i%2?'#8c8f96':'#757880')
  for(let r=0;r<5;r++)for(let col=0;col<3;col++)box(bx+10+col*24,296-bh+r*24,14,16,'#d8dbe066')
 }
 // Vintage 6th Ave sign & neon cinema marquee in screenprint blocks
 box(58,116,136,42,'#e2462b');box(64,122,124,30,'#efe6cf')
 text('6TH AVE',126,143,16,'#111215','Helvetica Neue',900)
 box(692,88,216,54,'#f3be14');box(698,94,204,42,'#141518')
 text('42ND ST · CINEMA',800,121,15,'#efe6cf','Helvetica Neue',800)

 // Asphalt avenue & crisp white zebra crosswalk stripes
 box(0,288,960,252,'#62656c')
 for(let z=0;z<6;z++){
  const zy=316+z*38
  path(`M${120-z*18} ${zy}H${840+z*18}L${870+z*18} ${zy+20}H${90-z*18}Z`,'#e6e3da')
 }
 // Yellow NYC Checker Cab screeching in from left with offset taxi yellow plate (#F3BE14)!
 const cabX=-140+ease(phase(0,1.15))*420
 const cabBounce=Math.exp(-Math.pow((time-1.08)/.22,2))*sin(time*38)*5
 local(cabX,362+cabBounce,0,()=>{
  // Offset hand-painted taxi yellow color block
  path('M-168-78H86L172-24L184 52H-180Z','#f3be14')
  // High-contrast black silkscreen taxi body
  path('M-176-82H78L164-28L178 48H-186Z','#121317',4)
  path('M-128-76H58L108-26H-148Z','#26282e')
  // Roof "TAXI" light
  box(-48,-102,68,22,'#efe6cf',3);frameBox(-48,-102,68,22,'#121317',2.5)
  text('TAXI',-14,-86,12,'#121317','Helvetica Neue',900)
  // Chrome bumper, grille & glaring headlights
  box(144,-14,34,42,'#d9dce0',3);frameBox(144,-14,34,42,'#121317',2.5)
  for(let g=0;g<4;g++)line(148,-6+g*9,174,-6+g*9,'#121317',2.2)
  dot(162,-26,12,'#fff5c8');ring(162,-26,12,'#121317',2.5)
  // Checker strip along side door
  for(let k=0;k<8;k++)box(-140+k*28,-8,14,12,k%2?'#121317':'#efe6cf')
  dot(-102,50,36,'#121317');dot(-102,50,15,'#d4d7dc')
  dot(102,50,36,'#121317');dot(102,50,15,'#d4d7dc')
  // Skid smoke burst
  if(time>.75)for(let s=0;s<5;s++)dot(-162-s*18,46-s*6,14+s*6,'#e8eaee88')
 })

 // Ratso Rizzo slapping the taxi hood & shouting!
 const slap=ease(phase(.95,1.45))
 local(520-slap*24,358,0,()=>{
  // Offset pink skin & cream coat plates
  box(-32,-124,62,56,'#f2a197',12);box(-48,-54,96,138,'#efe6cf')
  path('M-44-50H44L54 106H-54Z','#16171c');path('M-18-50L0 6L18-50Z','#efe6cf')
  dot(0,-94,24,'#f2a197');ring(0,-94,24,'#121317',3)
  path('M-24-100Q-8-124 22-104L24-88Q4-102-24-92Z','#121317')
  // Shouting mouth & arm slamming taxi hood
  dot(-8,-84,6+slap*3,'#121317')
  path(`M-34-34L${-88-slap*38} ${-18+slap*26}`,'#121317',11)
  if(slap>.35){
   path('M-126-168H88V-126H-84L-104-110L-98-126H-126Z','#efe6cf')
   path('M-126-168H88V-126H-84L-104-110L-98-126H-126Z','#121317',2.5)
   text("I'M WALKIN' HERE!",-19,-142,14,'#e2462b','Helvetica Neue',900)
  }
 })

 // Joe Buck (cowboy in Stetson, red neckerchief, fringed jacket) leaping back!
 const jump=ease(phase(.85,1.35))
 local(714+jump*54,342-Math.sin(jump*pi)*36,jump*.08,()=>{
  box(-44,-66,94,168,'#e2462b');box(-30,-132,64,54,'#f2a197')
  // Black Stetson hat
  path('M-64-126Q0-108 64-126Q44-114 34-116L24-154Q0-164-24-154L-34-116Z','#121317')
  path('M-24-116H24L20-66Q0-52-20-66Z','#f2a197');path('M-24-116H24L20-66Q0-52-20-66Z','#121317',2.6)
  // Surprised eyes
  dot(-8,-94,4,'#121317');dot(8,-94,4,'#121317');dot(0,-76,4.5,'#121317')
  // Fringed suede jacket & red bandanna
  path('M-46-54H46L58 106H-58Z','#16171c')
  path('M-22-54L0-14L22-54Z','#e2462b')
  for(let f=0;f<7;f++)line(-42+f*14,22,-42+f*14,56,'#efe6cf',2.4)
 })
 c.restore()
}

// ACT 2 & ACT 3 (1.9s - 6.0s): Warhol Double -> Triple Elvis Cowboy Photo-Silkscreen!
if(act2>.01){
 c.save();c.globalAlpha=act2
 // Faint drained-to-silver NYC street print ghost in the background
 c.save();c.globalAlpha=.22
 for(let i=0;i<10;i++)box(24+i*94,68+rand(i*5)*110,74,360-rand(i*5)*110,'#6e7178')
 for(let s=0;s<5;s++)box(0,418+s*22,960,10,'#80838a')
 c.restore()

 // Full-length Warhol "Double Elvis" gunslinger cowboy silkscreen plate function
 const drawWarholCowboy=(cx,cy,sc,ox,oy,blockCol,inkAlpha,seed)=>{
  local(cx,cy,0,()=>{
   c.scale(sc,sc)
   // 1. Hand-painted flat colour blocks underneath (offset ~1/100 frame width with wobbly hand edges!)
   c.save();c.translate(ox,oy);c.globalAlpha=.92
   // Hero jacket / neckerchief flat block
   path('M-64-32L-42-56L48-52L68-22L74 102L46 112L54 204H-56L-52 108L-76 96Z',blockCol)
   // Skin pink face wash
   path('M-34-126L34-122L30-56L-26-52Z','#f2a197')
   // Cream trousers & cuffs highlight block
   path('M-50 102H54L64 214H10L2 142L-8 214H-62Z','#efe6cf')
   // Red bandana / holster splash
   path('M-28-54L2-12L30-52L14-18L-16-20Z','#e2462b')
   c.restore()

   // 2. High-contrast black halftone silkscreen photo layer (uneven squeegee pressure!)
   c.save();c.globalAlpha=inkAlpha
   const sil='M-86-148Q0-128 86-148Q58-132 42-134L32-176Q0-188-32-176L-42-134Q-58-132-86-148Z'
   // Stetson hat
   path(sil,'#111216')
   // Face high-contrast shadow split (right cheek flooded dark, left bright)
   path('M-32-134H32L28-66Q0-48-28-66Z','#f4f1ea',0)
   path('M-32-134H32L28-66Q0-48-28-66Z','#111216',3.2)
   path('M4-134H32L28-66L6-54L12-94Z','#111216')
   // Eyes, nose shadow & clenched jaw
   path('M-24-106H-4L-8-94H-22Z','#111216');path('M8-106H26L24-94H10Z','#111216')
   path('M-2-96L-7-78H5','#111216',2.8);path('M-14-68Q0-62 14-68','#111216',3.2)
   // Gunslinger jacket, broad shoulders & outstretched revolver arm (Double Elvis stance!)
   const torso='M-66-32L-28-52L0-24L28-52L68-30L106-6L102 18L56 6L66 106H-66L-58 8L-92 48L-108 32Z'
   path(torso,'#111216')
   // Revolver drawn at hip / aimed across
   path('M96-8H146V4H116L112 22H94Z','#111216')
   // Suede jacket fringes & silver belt buckle
   for(let f=0;f<8;f++){
    const fx=-56+f*16
    line(fx,44,fx+sin(seed+f)*3,84,'#f0ece1',2.6)
   }
   box(-22,94,44,22,'#efe6cf',3);frameBox(-16,98,32,14,'#111216',2.6)
   // Boots & gunslinger stance legs
   path('M-54 114H-6L-16 218H-68Z','#111216');path('M6 114H54L68 218H16Z','#111216')
   // Coarse 45-degree halftone dots & flooded blotches over torso
   c.save();c.clip(new Path2D(torso))
   warholHalftone(-108,-54,220,164,8,'#d7dae044',seed)
   c.restore()
   // Uneven squeegee dry-drag horizontal ink skips & pinholes
   for(let d=0;d<16;d++){
    const dy=-170+rand(seed+d*19)*380
    box(-96,dy,190,1.4+rand(seed+d)*2.4,'#c4c6cb66')
   }
   c.restore()
  })
 }

 // Beat 2 (Double) -> Beat 3 (Triple overlapping repetition across empty silver ground!)
 const doubleSlide=ease(phase(2.05,3.25))
 const tripleSlide=ease(phase(3.8,5.15))
 const subtleShift=sin(time*1.6)*6

 // First (leftmost) ghost print — appears in Double, shifts left in Triple
 const x1=356-doubleSlide*64-tripleSlide*104
 drawWarholCowboy(x1+subtleShift*.3,286,1.02,-11,7,'#f3be14',.68+.12*tripleSlide,11)

 // Center hero print — strongest colour block (#E2462B / #F3BE14)
 const x2=564-doubleSlide*64-tripleSlide*18
 drawWarholCowboy(x2,286,1.06,9,-6,'#f3be14',.96,37)

 // Third (rightmost) print — stamps in during Beat 3 for Warhol Triple repetition!
 if(triple>.02){
  c.save();c.globalAlpha=triple
  const x3=638+tripleSlide*132
  drawWarholCowboy(x3-subtleShift*.35,286,1.02,-8,6,'#e2462b',.82,73)
  c.restore()
 }

 // Uneven squeegee pass streaks & silkscreen registration crosshairs at canvas corners
 for(let i=0;i<28;i++){
  const sy=rand(i*23+7)*540
  box(0,sy,960,1.2+rand(i)*2.8,i%3?'#d7dade48':'#14151a22')
 }
 warholHalftone(0,0,960,540,14,'#14151a14',99)
 for(const rx of [26,934])for(const ry of [26,514]){
  line(rx-9,ry,rx+9,ry,'#14151a99',1.4);line(rx,ry-9,rx,ry+9,'#14151a99',1.4)
  ring(rx,ry,5,'#14151a99',1.2)
 }
 c.restore()
}
```

### O43 · Patton

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const isClose=time>=2.05&&time<3.95
const isWide=time>=3.95

// 1940s US War-Bond Lithograph cream fibrous foxed paper (#E6D5B3)
bg('#e6d5b3')
for(let i=0;i<1600;i++)box(rand(i*5)*960,rand(i*11)*540,1.5+rand(i)*3.5,1.2,i%3?'#b5986726':'#fff4db38')

// Helper: coarse 45-degree lithograph halftone band (1/150 frame width dots)
const lithoBand=(x0,y0,w,h,col,step=7.5)=>{
 c.fillStyle=col
 for(let y=y0;y<y0+h;y+=step){
  for(let x=x0;x<x0+w;x+=step){
   c.beginPath();c.arc(x+((y/step)%2)*step*.5,y,step*.32,0,pi*2);c.fill()
  }
 }
}

// Helper: draw the monumental 48-star US war-bond flag with hard-stepped flat folds & colour-plate offset
const drawMegaFlag=(fx,fy,fw,fh,wavePh)=>{
 c.save();c.beginPath();c.rect(fx,fy,fw,fh);c.clip()
 const sh=fh/13
 // 13 stripes: flat red (#C2342C) and bare cream paper (#E6D5B3) with 1/600 plate offset
 for(let i=0;i<13;i++){
  const y0=fy+i*sh
  c.beginPath();c.moveTo(fx-6,y0)
  for(let x=fx-6;x<=fx+fw+6;x+=28)c.lineTo(x,y0+sin(x*.015+wavePh+i*.14)*6)
  for(let x=fx+fw+6;x>=fx-6;x-=28)c.lineTo(x,y0+sh+1+sin(x*.015+wavePh+(i+1)*.14)*6)
  c.closePath()
  c.fillStyle=i%2===0?'#c2342c':'#e6d5b3';c.fill()
 }
 // Navy union canton (#213261) with 6x8 = 48 cream paper stars
 const cw=fw*.43,ch=sh*7
 c.beginPath();c.moveTo(fx,fy)
 for(let x=fx;x<=fx+cw;x+=24)c.lineTo(x,fy+sin(x*.015+wavePh)*5)
 c.lineTo(fx+cw,fy+ch+sin((fx+cw)*.015+wavePh)*5)
 for(let x=fx+cw;x>=fx;x-=24)c.lineTo(x,fy+ch+sin(x*.015+wavePh)*5)
 c.closePath();c.fillStyle='#213261';c.fill()
 // 48 crisp 5-point stars
 for(let r=0;r<6;r++)for(let col=0;col<8;col++){
  const sx=fx+cw*(col+.5)/8,sy=fy+ch*(r+.5)/6+sin(sx*.015+wavePh)*4.5
  const sr=Math.min(cw/26,ch/22)
  local(sx,sy,0,()=>{
   c.beginPath()
   for(let k=0;k<10;k++){const a=-pi/2+k*pi/5,rd=k%2?sr*.42:sr;c[k?'lineTo':'moveTo'](cos(a)*rd,sin(a)*rd)}
   c.closePath();c.fillStyle='#efe3c6';c.fill()
  })
 }
 // Posterised 3-value vertical drapery fold bands (hard-edged flat ink + coarse 45° halftone shadow)
 for(let f=0;f<6;f++){
  const xFold=fx+fw*(.09+f*.165)+sin(wavePh*.7+f)*8
  // Hard pale highlight band
  box(xFold+18,fy,22,fh,'#f4ebd224')
  // Coarse 45-degree halftone shadow band (NO airbrush gradient!)
  lithoBand(xFold-26,fy,38,fh,'#261c1542',7.5)
  box(xFold-14,fy,14,fh,'#261c152e')
 }
 // Brown-black lithograph keylines printed last
 for(let i=1;i<13;i++)line(fx,fy+i*sh,fx+fw,fy+i*sh,'#261c1538',1.2)
 frameBox(fx,fy,fw,fh,'#261c15',2.6)
 c.restore()
}

// Helper: draw 1940s war-bond lithograph General Patton (4-star helmet, medals, ivory revolvers, riding crop, salute)
const drawPatton=(px,py,sc,saluteAmt,cropTap,nod)=>{
 local(px,py,0,()=>{
  c.scale(sc,sc)
  // Slight litho plate offset shadow behind figure
  // Polished cavalry riding boots
  path('M-22 0L-18-62H-4L-6 0Z','#221b17');path('M22 0L18-62H4L6 0Z','#221b17')
  path('M-16-54H-10L-11-6H-15Z','#e6d5b355');path('M10-54H16L15-6H11Z','#e6d5b355')
  // Khaki jodhpurs breeches (#B7975E) with hard 3-value shading
  path('M-28-58Q-34-88-20-108H20Q34-88 28-58L16-56H-16Z','#b7975e')
  path('M4-108H20Q34-88 28-58L14-56L6-82Z','#8f7240')
  path('M-28-58Q-34-88-20-108H20Q34-88 28-58L16-56H-16Z','#261c15',2.2)
  // Olive-drab officer tunic (#5F5C31) with Sam Browne leather belt & twin ivory-handled revolvers
  path('M-27-106L-35-174Q0-184 35-174L27-106Z','#5f5c31')
  path('M6-176L35-174L27-106H4Z','#424020')
  path('M-27-106L-35-174Q0-184 35-174L27-106Z','#261c15',2.4)
  // Shirt collar & khaki tie
  path('M-12-176L0-144L12-176Z','#e6d5b3');path('M-4-170H4L6-126L0-118L-6-126Z','#8c7347')
  // Medal ribbons & brass stars on chest
  box(8,-158,20,7,'#c2342c');box(8,-158,10,7,'#213261');box(8,-150,20,7,'#e6d5b3');box(14,-150,8,7,'#c2342c')
  dot(14,-138,3.2,'#e2b955');dot(22,-138,3.2,'#e2b955')
  // Sam Browne belt & twin ivory-handled holsters
  box(-29,-114,58,10,'#3b2314');line(-20,-174,22,-112,'#3b2314',6)
  box(-38,-106,12,28,'#2c190e',2);box(-36,-113,8,10,'#f4ebd2',2)
  box(26,-106,12,28,'#2c190e',2);box(28,-113,8,10,'#f4ebd2',2)

  // Left arm (holding riding crop tapping into palm)
  const cropY=-112+cropTap*10
  path(`M-32-166L-48-132L-14 ${cropY}`,'#5f5c31',10)
  path(`M-32-166L-48-132L-14 ${cropY}`,'#261c15',2.2)
  line(-16,cropY,-64,cropY+34,'#2b1a10',3.4);dot(-12,cropY,5.5,'#d7a67b')

  // Right arm — snaps crisply up into 4-star military salute!
  const elbowX=36+saluteAmt*22,elbowY=-130-saluteAmt*36
  const handX=18+saluteAmt*6,handY=-112-saluteAmt*78
  path(`M32-166L${elbowX} ${elbowY}L${handX} ${handY}`,'#5f5c31',10)
  path(`M32-166L${elbowX} ${elbowY}L${handX} ${handY}`,'#261c15',2.2)
  dot(handX,handY,5.2,'#d7a67b')

  // Head & iconic glossy 4-star steel helmet (nodding on beat 2 climax)
  local(0,-192+nod*4,nod*.08,()=>{
   // Neck & stern jawed portrait
   box(-9,6,18,18,'#c89268')
   path('M-16-8Q-17 16 0 20Q17 16 16-8Z','#dfae84')
   path('M2-8H16Q16 14 0 20L3 4Z','#b57e55')
   path('M-16-8Q-17 16 0 20Q17 16 16-8Z','#261c15',2.2)
   line(-10,-1,-2,1,'#261c15',2.4);line(10,-1,2,1,'#261c15',2.4)
   dot(-6,3,1.8,'#261c15');dot(6,3,1.8,'#261c15')
   path('M-6 12H6','#261c15',2.2)
   // Glossy olive-drab 4-star steel helmet with hard bare-paper specular crescent
   path('M-24-4Q-24-36 0-38Q24-36 24-4Q0-1-24-4Z','#464927')
   path('M-15-26Q-4-32 10-24Q-2-25-15-26Z','#f2e7cb')
   path('M-24-4Q-24-36 0-38Q24-36 24-4Q0-1-24-4Z','#261c15',2.4)
   // Four crisp white/gold general stars across helmet front
   for(let s=0;s<4;s++)dot(-11+s*7.3,-14,2.1,'#f4ebd2')
  })
 })
}

if(!isClose&&!isWide){
 // ACT 1 (0.0s - 2.05s): Flag stripes fill frame -> slow pull-back as Patton walks up to center stage!
 const pull1=sm(.15,1.95),walkUp=sm(.45,1.95)
 const sc1=1.55-pull1*.55
 c.save();c.translate(480,270);c.scale(sc1,sc1);c.translate(-480,-270)
 drawMegaFlag(24,20,912,412,time*1.3)
 // Stage apron & hard-edged light pool on floor
 box(0,428,960,112,'#34261c')
 path('M220 428H740L820 540H140Z','#e6d5b344')
 drawPatton(480,470+(1-walkUp)*95,1.02,0,0,0)
 c.restore()
}else if(isClose){
 // ACT 2 (2.05s - 3.95s): Crisp cut to medium close-up with slow handheld push-in: snap salute -> hold -> drop -> crop tap & firm nod!
 const t2=time-2.05
 const push2=1.02+ease(t2/1.9)*.18
 const jitX=sin(time*19)*1.6,jitY=cos(time*15)*1.2
 const sal=ease((t2-.18)/.24)*(1-ease((t2-1.08)/.22))
 const tap=Math.exp(-Math.pow((t2-1.46)/.14,2))
 const nod=Math.exp(-Math.pow((t2-1.66)/.18,2))
 c.save();c.translate(480+jitX,270+jitY);c.scale(push2,push2);c.translate(-480,-270)
 drawMegaFlag(-40,-20,1040,580,time*1.1)
 // Dramatic sunburst paper light behind helmet
 for(let r=0;r<12;r++){
  const a=-pi*.85+r*pi*.7/11
  path(`M480 280L${480+cos(a)*580} ${280+sin(a)*580}L${480+cos(a+.06)*580} ${280+sin(a+.06)*580}Z`,'#f4ebd218')
 }
 drawPatton(480,628,2.28,sal,tap,nod)
 c.restore()
}else{
 // ACT 3 (3.95s - 6.0s): Crisp pull-back revealing the entire empty grand theater — red drapes, gilt proscenium, footlights & tiny lone general!
 const pull3=sm(3.95,5.65)
 const sc3=1.42-pull3*.42
 c.save();c.translate(480,270);c.scale(sc3,sc3);c.translate(-480,-270)
 // Dark empty auditorium surround
 bg('#241a15')
 // Grand empty stage & towering flag framed by gilded arch
 drawMegaFlag(142,58,676,348,time*1.0)
 // Wooden stage boards with hard-edged bare-paper spotlight pool
 box(112,402,736,78,'#634a34')
 for(let g=0;g<4;g++)line(112,414+g*15,848,414+g*15,'#261c1544',1.4)
 path('M344 402H616L682 478H278Z','#e6d5b366')
 // Small upright General Patton dead-center before the monumental flag
 drawPatton(480,446,.62,0,Math.exp(-Math.pow((time-4.45)/.2,2)),0)
 // Red theatre side curtains & heavy pelmet in flat litho ink (#C2342C)
 for(const s of [-1,1]){
  const cx=s<0?74:816
  box(cx,48,70,428,'#9e2620')
  for(let f=0;f<3;f++)box(cx+f*22,48,12,428,'#c2342c')
  lithoBand(cx,48,70,428,'#261c1538',8)
  frameBox(cx,48,70,428,'#261c15',2.2)
 }
 box(74,24,812,44,'#b7975e');frameBox(74,24,812,44,'#261c15',2.6)
 for(let k=0;k<18;k++)box(88+k*44,32,26,28,'#e6d5b344')
 // Stage footlight hood shells & dark foreground empty theater seats
 box(0,476,960,64,'#1c1512')
 for(let i=0;i<9;i++){
  const fx=172+i*76
  path(`M${fx-16} 484Q${fx} 464 ${fx+16} 484Z`,'#b7975e')
  path(`M${fx-16} 484Q${fx} 464 ${fx+16} 484Z`,'#261c15',1.6)
  dot(fx,478,3.2,'#f7ebd0')
 }
 // Rows of empty velvet auditorium chair silhouettes in foreground
 for(let s=0;s<14;s++){
  const sx=24+s*70
  path(`M${sx} 540V506Q${sx+28} 494 ${sx+56} 506V540Z`,'#3a1b18')
  path(`M${sx} 540V506Q${sx+28} 494 ${sx+56} 506V540Z`,'#1a120f',1.8)
 }
 c.restore()
}

// Vintage 1940s poster edge wear, foxing spots & litho ink grain
frameBox(14,14,932,512,'#261c15',3)
for(let i=0;i<28;i++)dot(20+rand(i*17)*920,20+rand(i*23)*500,1.4+rand(i)*3.6,'#8765382e')
noise(1800,'#3b2a191a')
```

### O44 · The French Connection

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const {BoxGeometry:BG,CylinderGeometry:CG,PlaneGeometry:PG,SphereGeometry:SG,MeshStandardMaterial:SM,MeshBasicMaterial:BM}=T
scene.background=new T.Color(0xbfc4c2)
scene.fog=new T.Fog(0xa8aeac,14,76)
key.color.setHex(0xeef2ee);key.intensity=2.6;key.position.set(14,22,10)
const cyanFill=new T.DirectionalLight(0x3a5d66,1.35);cyanFill.position.set(-14,6,-12);scene.add(cyanFill)
const warmBounce=new T.DirectionalLight(0x8c6244,.85);warmBounce.position.set(4,-3,10);scene.add(warmBounce)

const textures=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
function repeatTex(map,rx,ry){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,ry);return map}

// 1. Procedural Brooklyn asphalt + painted double yellow lines + sunlit overhead track shadow stripes
const roadTex=repeatTex(surface(512,512,(p,w,h)=>{
 p.fillStyle='#454849';p.fillRect(0,0,w,h)
 for(let i=0;i<14000;i++){p.fillStyle=i%2?'#292d2e33':'#8a8e8d24';p.fillRect(rand(i*5)*w,rand(i*11)*h,3,3)}
 // Oil stains & wet tire tracks
 p.fillStyle='#1d242644';p.fillRect(108,0,58,h);p.fillRect(346,0,58,h)
 // Worn double yellow center line
 p.fillStyle='#b89548';p.fillRect(248,0,6,h);p.fillRect(258,0,6,h)
 // Hard overhead track shadow stripes baked onto asphalt rhythm
 p.fillStyle='rgba(24,36,40,0.42)'
 for(let y=0;y<h;y+=64)p.fillRect(0,y,w,26)
}),1,22)

// 2. Warm-brown Brooklyn brick tenements & vintage 1971 storefronts (#6E4A34 warm-brown midtones)
const brickTex=repeatTex(surface(512,512,(p,w,h)=>{
 p.fillStyle='#6e4a34';p.fillRect(0,0,w,h)
 for(let r=0;r<32;r++){
  const y=r*16;p.fillStyle='#463124';p.fillRect(0,y,w,2)
  for(let c0=0;c0<12;c0++){
   const x=c0*44+(r%2)*22
   p.fillStyle=rand(r*13+c0)>.5?'#7a523b':'#5e3d2b';p.fillRect(x+2,y+2,40,12)
  }
 }
 // Recessed tenement windows with sills & fire-escape bars
 for(let wy=0;wy<3;wy++)for(let wx=0;wx<4;wx++){
  const x=26+wx*122,y=36+wy*142
  p.fillStyle='#242c2e';p.fillRect(x,y,68,94)
  p.fillStyle='#788284';p.fillRect(x+6,y+6,56,38);p.fillStyle='#2b383b';p.fillRect(x+6,y+48,56,40)
  p.fillStyle='#a89882';p.fillRect(x-6,y+94,80,10);p.fillRect(x-4,y-10,76,10)
 }
 // Street-level warm awning & weathered grime
 p.fillStyle='#342720';p.fillRect(0,446,w,66)
 p.fillStyle='#8c4c34';p.fillRect(14,452,210,32);p.fillStyle='#4a585c';p.fillRect(262,452,228,32)
}),2,2)

// 3. Riveted dark steel I-beam texture for Brooklyn El viaduct
const steelTex=repeatTex(surface(256,256,(p,w,h)=>{
 p.fillStyle='#293336';p.fillRect(0,0,w,h)
 p.fillStyle='#4d5758';p.fillRect(0,0,18,h);p.fillRect(w-18,0,18,h)
 for(let y=12;y<h;y+=24){
  p.fillStyle='#192124';p.fillRect(22,y,w-44,3)
  p.fillStyle='#626d6e';p.beginPath();p.arc(34,y+10,4,0,pi*2);p.arc(w-34,y+10,4,0,pi*2);p.fill()
 }
 for(let i=0;i<1600;i++){p.fillStyle=i%2?'#5f402c28':'#141c1f32';p.fillRect(rand(i*7)*w,rand(i*13)*h,4,2)}
}),1,3)

// 4. Elevated NYC subway car aluminum/rust livery texture with warm lit passenger windows
const trainTex=surface(512,256,(p,w,h)=>{
 p.fillStyle='#666f70';p.fillRect(0,0,w,h)
 p.fillStyle='#3c474a';p.fillRect(0,156,w,100)
 p.fillStyle='#8f5236';p.fillRect(0,144,w,14)
 for(let i=0;i<6;i++){
  const x=20+i*82
  p.fillStyle='#21282a';p.fillRect(x-4,44,64,84)
  p.fillStyle='#e8cf96';p.fillRect(x,48,56,76)
  p.fillStyle='#5c504088';p.fillRect(x+14,64,22,60)
 }
 for(let i=0;i<2400;i++){p.fillStyle='#1e282a26';p.fillRect(rand(i*9)*w,rand(i*5)*h,3,2)}
})

// 5. Battered 1971 brown Pontiac sedan paint & chrome trim texture
const carTex=surface(512,256,(p,w,h)=>{
 p.fillStyle='#6e4730';p.fillRect(0,0,w,h)
 p.fillStyle='#8c5c3e';p.fillRect(0,0,w,64)
 p.fillStyle='#b8b6ad';p.fillRect(0,118,w,10)
 p.fillStyle='#462d1f';p.fillRect(0,188,w,68)
 for(let i=0;i<2600;i++){p.fillStyle=i%2?'#36221622':'#d4b4961a';p.fillRect(rand(i*3)*w,rand(i*17)*h,5,2)}
})

// Build long Brooklyn Avenue under the Elevated Railway (z from +18 to -138)
const roadMat=new SM({map:roadTex,roughness:.84,metalness:.06})
const road=new T.Mesh(new PG(16.4,170),roadMat);road.rotation.x=-pi/2;road.position.set(0,-2.05,-60);group.add(road)
const walkMat=new SM({color:0x767876,roughness:.92})
for(const s of [-1,1]){
 const sw=new T.Mesh(new BG(4.4,.28,170),walkMat);sw.position.set(s*10.4,-1.94,-60);group.add(sw)
}

const steelMat=new SM({map:steelTex,roughness:.62,metalness:.55})
const brickMatA=new SM({map:brickTex,roughness:.88,metalness:.04})
const brickMatB=new SM({map:brickTex,color:0xc9b4a2,roughness:.9,metalness:.04})

// Repeating Steel I-beam El Columns, Overhead Cross Girders, Lattice Slats & Warm Brick Tenements
for(let i=0;i<24;i++){
 const z=12-i*6.2
 // Left & Right Steel I-beam pillars with concrete crash plinths
 for(const sx of [-4.6,4.6]){
  const col=new T.Mesh(new BG(.52,6.4,.54),steelMat);col.position.set(sx,1.15,z);group.add(col)
  mesh(new BG(.92,.85,.92),0x6b6d6a,sx,-1.65,z,{roughness:.9})
 }
 // Massive overhead steel cross-girder + diagonal track bracing
 const beamM=new T.Mesh(new BG(10.4,.72,.62),steelMat);beamM.position.set(0,4.28,z);group.add(beamM)
 const cross=new T.Mesh(new BG(6.8,.22,.28),steelMat);cross.position.set(0,4.3,z-3.1);cross.rotation.y=.52;group.add(cross)
 // Wooden sleeper slats across overhead track so overcast sky strobes in hard stripes!
 for(let sl=0;sl<3;sl++){
  mesh(new BG(8.8,.16,.38),0x2b241e,0,4.72,z-sl*2.05,{roughness:.92})
 }
 // Left & Right Brooklyn brick brownstones & shop fronts
 for(const side of [-1,1]){
  const bh=9.5+rand(i*7+side)*5.8
  const bldg=new T.Mesh(new BG(6.2,bh,6.0),i%2?brickMatA:brickMatB)
  bldg.position.set(side*14.6,-2.0+bh/2,z);group.add(bldg)
  // Streetlamp pole & clutter (trash cans / fire hydrants)
  if(i%3===0){
   mesh(new CG(.07,.09,4.2,8),0x2f383a,side*8.4,.05,z+1.4,{roughness:.6})
   mesh(new CG(.24,.26,.78,10),0x5c6264,side*8.6,-1.45,z-1.2,{roughness:.75})
  }
 }
}
// Longitudinal overhead steel track rails
for(const rx of [-3.2,-1.4,1.4,3.2]){
 const rail=new T.Mesh(new BG(.28,.34,168),steelMat);rail.position.set(rx,4.88,-62);group.add(rail)
}

// Overhead speeding Brooklyn Elevated Subway Train (5 cars rattling above!)
const elTrain=new T.Group();group.add(elTrain)
const trainMat=new SM({map:trainTex,roughness:.52,metalness:.42})
for(let ci=0;ci<5;ci++){
 const cz=-4-ci*9.2
 const carBody=new T.Mesh(new BG(3.1,2.55,8.6),trainMat);carBody.position.set(0,6.32,cz);elTrain.add(carBody)
 const roof=new T.Mesh(new CG(1.52,1.52,8.6,10,1,false,0,pi),new SM({color:0x4b5356,roughness:.65}))
 roof.rotation.x=pi/2;roof.rotation.z=-pi/2;roof.position.set(0,7.55,cz);elTrain.add(roof)
}

// Parked 1970s Brooklyn sedans along both curbs (warm brown, olive, faded blue, burgundy)
const parkedCols=[0x6d4a35,0x4c5856,0x7d6d56,0x5a3e38,0x47525c]
for(let i=0;i<28;i++){
 const s=i%2?1:-1,cz=6-i*4.6
 const pCar=new T.Group();pCar.position.set(s*6.4,-1.52,cz)
 const bMat=new SM({color:parkedCols[i%5],roughness:.58,metalness:.26})
 pCar.add(new T.Mesh(new BG(1.88,.84,4.2),bMat))
 const cab=new T.Mesh(new BG(1.56,.62,2.1),new SM({color:0x273236,roughness:.35,metalness:.45}));cab.position.set(0,.68,-.15);pCar.add(cab)
 group.add(pCar)
}

// Hero 1971 Brown Pontiac LeMans Sedan with interior, Popeye Doyle (porkpie hat + orange hero jacket accent #D97757!) & tire smoke
const heroCar=new T.Group();group.add(heroCar)
const pontiacMat=new SM({map:carTex,roughness:.44,metalness:.36})
const bodyLower=new T.Mesh(new BG(1.96,.78,4.6),pontiacMat);bodyLower.position.set(0,-1.44,0);heroCar.add(bodyLower)
// Hood bevel & chrome bumpers
const hood=new T.Mesh(new BG(1.84,.18,1.85),pontiacMat);hood.position.set(0,-1.02,-1.25);heroCar.add(hood)
const bFront=new T.Mesh(new BG(2.04,.24,.18),new SM({color:0xb8bab8,roughness:.3,metalness:.85}));bFront.position.set(0,-1.58,-2.34);heroCar.add(bFront)
const bRear=bFront.clone();bRear.position.z=2.34;heroCar.add(bRear)
// Roof pillars & open driver window so Act 3 side-rig sees Popeye Doyle inside!
const roofTop=new T.Mesh(new BG(1.62,.1,1.85),pontiacMat);roofTop.position.set(0,-.48,.12);heroCar.add(roofTop)
for(const px of [-.76,.76])for(const pz of [-.74,.96]){
 const pil=new T.Mesh(new BG(.09,.62,.1),pontiacMat);pil.position.set(px,-.78,pz);heroCar.add(pil)
}
// Front windshield glass (tinted dark cyan)
const ws=new T.Mesh(new PG(1.54,.62),new SM({color:0x1e2c30,roughness:.2,metalness:.6,transparent:true,opacity:.68}))
ws.position.set(0,-.78,-.76);ws.rotation.x=-.35;heroCar.add(ws)
// Red brake taillights & warm headlights
for(const lx of [-.68,.68]){
 const tl=new T.Mesh(new BG(.38,.18,.08),new BM({color:0xe83824}));tl.position.set(lx,-1.36,2.32);heroCar.add(tl)
 const hl=new T.Mesh(new SG(.12,10,8),new BM({color:0xfff1c8}));hl.position.set(lx,-1.36,-2.32);heroCar.add(hl)
}
// Wheels
const wheels=[]
for(const wx of [-.96,.96])for(const wz of [-1.42,1.42]){
 const wh=new T.Mesh(new CG(.36,.36,.24,14),new SM({color:0x1b1f20,roughness:.85}))
 wh.rotation.z=pi/2;wh.position.set(wx,-1.7,wz);heroCar.add(wh);wheels.push(wh)
 const hub=new T.Mesh(new CG(.18,.18,.26,12),new SM({color:0xadb2b2,roughness:.3,metalness:.8}))
 hub.rotation.z=pi/2;hub.position.set(wx,-1.7,wz);heroCar.add(hub)
}
// Popeye Doyle inside driver seat (herringbone coat + saturated hero rust-orange scarf/lining #D97757 + porkpie hat + hands gripping steering wheel!)
const driver=new T.Group();driver.position.set(-.34,-.98,.05);heroCar.add(driver)
const dCoat=new T.Mesh(new BG(.54,.54,.36),new SM({color:0x4a433b,roughness:.85}));dCoat.position.set(0,-.02,0);driver.add(dCoat)
const dScarf=new T.Mesh(new BG(.26,.36,.38),new SM({color:0xd97757,roughness:.72}));dScarf.position.set(0,.08,-.01);driver.add(dScarf)
const dCollar=new T.Mesh(new BG(.24,.12,.22),new SM({color:0xe8dfd0,roughness:.8}));dCollar.position.set(0,.26,-.02);driver.add(dCollar)
const dHead=new T.Mesh(new SG(.165,14,12),new SM({color:0xdfa984,roughness:.66}));dHead.position.set(0,.44,-.02);driver.add(dHead)
// Expressive grimacing eyes, brows & nose facing forward (-Z)
for(const ex of [-.06,.06]){
 const eye=new T.Mesh(new SG(.022,8,8),new SM({color:0x1a1512,roughness:.5}));eye.position.set(ex,.46,-.16);driver.add(eye)
 const brow=new T.Mesh(new BG(.06,.018,.02),new SM({color:0x2b211a,roughness:.8}));brow.position.set(ex,.50,-.16);brow.rotation.z=ex<0?-.18:.18;driver.add(brow)
}
const nose=new T.Mesh(new BG(.034,.055,.045),new SM({color:0xcf9670,roughness:.7}));nose.position.set(0,.42,-.175);driver.add(nose)
const hatBrim=new T.Mesh(new CG(.27,.27,.038,16),new SM({color:0x26201c,roughness:.82}));hatBrim.position.set(0,.56,-.02);driver.add(hatBrim)
const hatBand=new T.Mesh(new CG(.188,.188,.045,16),new SM({color:0x8c3a28,roughness:.7}));hatBand.position.set(0,.595,-.02);driver.add(hatBand)
const hatCrown=new T.Mesh(new CG(.17,.185,.14,16),new SM({color:0x383029,roughness:.84}));hatCrown.position.set(0,.65,-.02);driver.add(hatCrown)
// Arms reaching forward to grip the steering wheel + chrome side mirror
for(const ax of [-.22,.22]){
 const arm=new T.Mesh(new CG(.065,.06,.46,8),new SM({color:0x4a433b,roughness:.85}))
 arm.rotation.x=pi/2-.22;arm.position.set(ax,.12,-.24);driver.add(arm)
 const hand=new T.Mesh(new SG(.062,8,8),new SM({color:0xdfa984,roughness:.7}));hand.position.set(ax*.86,.16,-.44);driver.add(hand)
}
const wheelRim=new T.Mesh(new T.TorusGeometry(.21,.026,8,18),new SM({color:0x15181a,roughness:.45}))
wheelRim.position.set(0,.16,-.45);wheelRim.rotation.x=.38;driver.add(wheelRim)
const mirror=new T.Mesh(new BG(.18,.12,.08),new SM({color:0xb8bcbc,roughness:.25,metalness:.85}));mirror.position.set(-1.04,-.92,-.72);heroCar.add(mirror)

// Tire smoke puffs behind rear wheels for Act 1 drift
const smokes=[]
for(let k=0;k<8;k++){
 const smk=new T.Mesh(new SG(.35+rand(k)*.3,10,8),new SM({color:0xd0d4d2,transparent:true,opacity:.55,roughness:1}))
 group.add(smk);smokes.push(smk)
}

return {scene,camera,update(t){
 const s=t*params.speed
 const fr=Math.floor(s*30)
 const jitX=(rand(fr*3+1)-.5)*.065,jitY=(rand(fr*7+2)-.5)*.055
 // Hero car hurtles fast down the Brooklyn El avenue, weaving violently around steel I-beams
 const carZ=6-s*17.5
 const swerve=s<1.95?(-2.2+ease(s/1.85)*2.6):sin((s-1.95)*2.9)*1.95
 const yaw=s<1.95?(.48*(1-ease(s/1.9))):(-cos((s-1.95)*2.9)*.18)
 heroCar.position.set(swerve,Math.abs(sin(s*24))*.03,carZ)
 heroCar.rotation.y=yaw
 heroCar.rotation.z=-yaw*.14
 for(const w of wheels)w.rotation.x=-s*18
 wheelRim.rotation.z=yaw*3.2
 elTrain.position.z=10-s*21.5

 // Tire smoke puffs visible on Act 1 corner drift
 smokes.forEach((m,i)=>{
  const active=s<2.1
  m.visible=active
  if(active){
   m.position.set(swerve+(i%2?-.85:.85)+(rand(i*5)-.5)*1.2,-1.65+i*.08,carZ+2.4+i*.48)
   m.material.opacity=clamp(.48-i*.05)*(1-ease((s-1.3)/.7))
  }
 })

 // 3 Hard-Cut Documentary Camera Rigs (matching Friedkin / Owen Roizman!)
 if(s<2.0){
  // ACT 1: Corner wide tracking — overhead train roaring past, brown Pontiac drifting out onto the avenue
  const p1=ease(s/2.0)
  camera.fov=(34+p1*10)/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(-3.2+p1*2.4+jitX,.45+p1*.35+jitY,carZ+9.4-p1*1.4)
  camera.lookAt(swerve*.7,.35,carZ-6)
 }else if(s<3.95){
  // ACT 2: Iconic ultra-low 20mm bumper-cam hurtling forward as steel I-beams strobe past!
  camera.fov=56/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(swerve*.82+jitX*1.6,-1.48+jitY*1.3,carZ-2.55)
  camera.lookAt(swerve*.35+sin(s*3.4)*1.1,-1.05,carZ-32)
 }else{
  // ACT 3: Dramatic three-quarter front-side rig outside rolled-down driver window watching Popeye Doyle grip the wheel while El girders streak behind!
  const p3=ease((s-3.95)/2.05)
  camera.fov=(34-p3*3)/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(swerve-2.85+p3*.45+jitX*1.1,-.42+p3*.08+jitY*1.1,carZ-2.55+p3*.65)
  camera.lookAt(swerve-.22,-.74,carZ+.18)
 }
},dispose(){for(const m of textures)m.dispose()}}
})
// 1971 Pushed 16mm Documentary Film Finish (clumpy grain, cyan shadow crush, gate weave & flicker — ZERO meta labels!)
c.save()
const fr=Math.floor(time*30)
const flicker=.03*sin(time*47)+.02*(rand(fr*13)-.5)
// Subtle cyan shadows & warm highlight split
const grade=c.createRadialGradient(960,520,300,960,540,1120)
grade.addColorStop(0,'rgba(240,224,200,'+(0.05+flicker).toFixed(3)+')')
grade.addColorStop(.62,'rgba(30,42,44,0.08)')
grade.addColorStop(1,'rgba(18,30,34,0.62)')
c.fillStyle=grade;c.fillRect(0,0,1920,1080)
// Clumpy pushed-16mm grain (~1/700 width = ~2.8px clumps) + occasional gate dust & hairline scratch
for(let i=0;i<3200;i++){
 const gx=rand(i*7+fr*19)*1920,gy=rand(i*13+fr*31)*1080
 c.fillStyle=i%2?'rgba(20,34,38,0.28)':'rgba(232,226,214,0.18)'
 c.fillRect(gx,gy,2.8+rand(i)*2.2,2.2+rand(i+5)*1.8)
}
if(fr%7===0){c.fillStyle='rgba(235,230,220,0.22)';c.fillRect(420+rand(fr)*1080,0,1.5,1080)}
// Subtle 1.85:1 theatrical frame matte (clean black, zero text)
c.fillStyle='#0b1012';c.fillRect(0,0,1920,38);c.fillRect(0,1042,1920,38)
c.restore()
```

### O45 · The Godfather

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const pull1=sm(0,1.85),push2=sm(1.9,3.75),marionette=sm(3.85,5.65)
const camSc=1.34-pull1*.34+push2*.22-marionette*.24
const camY=270-pull1*10+push2*18-marionette*22
const strokeCat=sin(time*1.55)
const blink=Math.exp(-Math.pow((time-2.65)/.09,2))

// 70% readable warm-umber dark chiaroscuro canvas (#24150B -> #070403 in deepest corners)
bg('#140b06')
c.save()
c.translate(480,270);c.scale(camSc,camSc);c.translate(-480,-camY)

// Dark panelled study walls in thin translucent Rembrandt glazes
box(-80,-60,1120,420,grad('#0a0603','#28170c',420))
for(let i=0;i<11;i++){
 const px=28+i*88
 box(px,0,6,360,'#110905')
 frameBox(px+12,26,64,296,'#361e0f77',1.5)
}
// Framed oil portrait & bookshelves barely emerging from umber glaze on left
box(42,58,156,226,'#1a0f08');frameBox(42,58,156,226,'#4b2c1588',2)
for(let r=0;r<5;r++)for(let b=0;b<9;b++){
 box(52+b*15,74+r*42,11,30,b%3?'#2d190d':'#3f2111')
}

// Warm backlit Venetian blinds on right — glowing sunlit outdoor wedding garden outside!
box(712,38,196,268,'#2c190c');frameBox(712,38,196,268,'#120a05',4)
const winGlow=c.createLinearGradient(718,44,900,300)
winGlow.addColorStop(0,'#e8be72');winGlow.addColorStop(.6,'#b37836');winGlow.addColorStop(1,'#543014')
box(720,46,180,252,winGlow)
for(let s=0;s<16;s++){
 box(718,52+s*15.5,184,9.5,'#21130a')
 line(720,62+s*15.5,900,62+s*15.5,'#f4cf8655',1.2)
}
// Warm amber light spill cast onto adjacent wall moulding
shade(810,172,186,'#c7883a28')

// Single Gordon Willis overhead key light pool (#E2B673 top planes, #8F5D2A amber midtones)
const keyBeam=c.createRadialGradient(476,122,20,476,278,348)
keyBeam.addColorStop(0,'rgba(242,202,132,0.44)')
keyBeam.addColorStop(.45,'rgba(166,108,46,0.22)')
keyBeam.addColorStop(1,'rgba(20,11,6,0)')
path('M352-40L158 520H794L600-40Z',keyBeam)

// High-backed dark leather wing chair behind Don Corleone
local(476,274,0,()=>{
 path('M-136 96L-148-108Q-146-148-96-142L-78-118H78L96-142Q146-148 148-108L136 96Z','#21120a')
 path('M-112 90L-118-102Q0-124 118-102L112 90Z','#301b0e')
 // Overhead impasto highlight along top wing ridges (#E2B673)
 path('M-144-112Q-136-144-94-140L-76-116H76L94-140Q136-144 144-112','#c48c4688',3.2)
 // Brass upholstery studs catching warm top glaze
 for(let k=0;k<7;k++)dot(-124,-90+k*24,2,'#c9944a88')
 for(let k=0;k<7;k++)dot(124,-90+k*24,2,'#c9944a88')
})

// Don Corleone seated in the single overhead light pool (brows shading eyes, impasto cheek/shoulder planes, crimson rose #9C1A1A!)
local(476,288,0,()=>{
 // Broad tuxedo shoulders in dark umber-black with warm golden top-plane highlights
 path('M-126 112L-108-14Q-64-48 0-48Q64-48 108-14L126 112Z','#130c08')
 path('M-104-12Q-60-44-24-44L-18-32Q-56-28-92 0Z','#8f5d2a77')
 path('M104-12Q60-44 24-44L18-32Q56-28 92 0Z','#8f5d2a77')
 // Wing collar shirt & crisp black bow tie
 path('M-28-46L0 18L28-46Z','#e2c99e')
 path('M-24-44L-10-28L0-38L10-28L24-44Z','#f0ddb6')
 path('M-24-34L-3-26L-24-18Z M24-34L3-26L24-18Z','#120b07');dot(0,-26,5.5,'#1e140e')

 // Saturated crimson rose accent (#9C1A1A) pinned on left tuxedo lapel!
 local(44,6,-.18,()=>{
  path('M0 10L6 24','#2c3a1d',2.6)
  dot(0,0,12,'#6b1010');dot(-2,-2,9,'#9c1a1a');dot(2,1,5.5,'#c92a22')
  path('M-5-4Q0-8 5-3','#f0866699',1.8)
 })

 // Head: Rembrandt overhead illumination — bright forehead/nose ridge (#E2B673), deep shadowed eye sockets!
 path('M-34-114Q-38-58 0-44Q38-58 34-114Q0-142-34-114Z','#784b26')
 // Overhead-lit forehead, nose bridge & cheekbones in impasto amber
 path('M-28-112Q0-132 28-112Q22-94-22-94Z','#d4a05c')
 path('M-8-92H8L11-68H-11Z','#c7904c')
 path('M-26-76Q-14-82-8-66Q-18-60-26-76Z','#b87f3e')
 path('M26-76Q14-82 8-66Q18-60 26-76Z','#b87f3e')
 // Deep Gordon Willis brow shadow burying the eyes in umber darkness
 path('M-30-94Q-14-98-4-90Q-14-80-28-84Z','#21120a')
 path('M30-94Q14-98 4-90Q14-80 28-84Z','#21120a')
 if(blink<.5){dot(-15,-88,1.8,'#d4a05c66');dot(15,-88,1.8,'#d4a05c66')}
 // Grey swept-back hair & thin moustache
 path('M-36-102Q-34-142 0-144Q34-142 36-102Q26-126 0-124Q-26-126-36-102Z','#6e655a')
 path('M-34-108Q0-134 34-108','#b8aa9688',3)
 path('M-15-64Q0-70 15-64Q0-60-15-64Z','#3b2d22')
 path('M-12-56Q0-52 12-56','#28170e',2)

 // Grey tabby cat curled in lap & Don's warm-lit hand slowly stroking its back!
 local(-18,74,0,()=>{
  path('M-56 26Q-52-18 8-14Q54-10 62 24Z','#665b50')
  path('M-46-4Q-18-16 24-10Q36-4 44 10Q0 2-46-4Z','#9e8b74')
  // Cat ears & closed drowsy eyes
  path('M-46-2L-54-22L-34-12Z M-24-8L-18-24L-12-8Z','#5c5146')
  dot(-36,-2,15,'#756758');path('M-44-2Q-39 2-34-2 M-30-2Q-25 2-20-2','#211610',1.6)
  // Don's white shirt cuff & stroking hand moving gently across cat's back
  const hx=12+strokeCat*24,hy=-14+Math.abs(strokeCat)*4
  box(hx+26,hy-12,26,20,'#e8d5b0',3)
  path(`M${hx-22} ${hy+4}Q${hx} ${hy-10} ${hx+28} ${hy-4}L${hx+26} ${hy+12}Q${hx} ${hy+14} ${hx-22} ${hy+4}Z`,'#cfa066')
  path(`M${hx-18} ${hy}Q${hx} ${hy-8} ${hx+22} ${hy-3}`,'#ebd09c',2.4)
 })
})

// Heavy dark mahogany desk foreground with amber top glaze, wax-sealed letter & crystal whiskey glass
const deskG=c.createRadialGradient(476,412,18,476,434,420)
deskG.addColorStop(0,'#a66c30');deskG.addColorStop(.45,'#4c2b14');deskG.addColorStop(1,'#0d0704')
box(-60,378,1080,210,deskG)
line(-60,378,1020,378,'#d49b5277',2.6)
// Green-black desk blotter
box(256,396,448,132,'#19110a',4);frameBox(262,402,436,120,'#9e6c3255',1.4)
// Wax-sealed Corleone envelope gleaming in top light
local(358,448,-.12,()=>{
 c.save();c.shadowColor='#080402';c.shadowBlur=20;c.shadowOffsetY=6
 box(-68,-30,136,64,'#c99c62',2);c.restore()
 path('M-68-30L0 12L68-30Z','#e2b673');path('M-68-30L0 12L68-30','#f7deb0aa',1.5)
 dot(0,12,12,'#9c1a1a');dot(-1,11,7.5,'#c22a24')
})
// Cut-crystal amber whiskey tumbler on right of desk
local(642,432,0,()=>{
 path('M-18-28H18L15 24H-15Z','#2e1b0faa');path('M-15 0H15L13 22H-13Z','#c97c2c99')
 path('M-18-28H18L15 24H-15Z','#e8c28277',1.6);line(-11,-22,-9,18,'#fae2b066',2.2)
})
// Small practical brass banker's lamp glow on far left (minor glow, not a second key!)
local(148,376,0,()=>{
 box(-18,0,36,8,'#3a2514',2);box(-3,-52,6,52,'#5e3e20')
 path('M-28-52Q0-72 28-52Z','#2a3824');shade(0,-42,58,'#d9953c38')
})

// ACT 3 CLIMAX (3.85s - 6.0s): Iconic Corleone Marionette Cross-bar & Puppeteer Hand descending clearly from upper darkness!
if(marionette>.01){
 c.save();c.globalAlpha=marionette
 const dropY=-92+marionette*176
 // Taut luminous ivory puppet strings stretching down to the Don's shoulders & hands
 const anchors=[[-132,-106,274],[-62,-56,282],[62,56,282],[132,106,274]]
 for(const [tx,bx,by] of anchors){
  line(476+tx,dropY+46,476+bx,by,'#f2e2beaa',1.65)
 }
 // Sculpted puppeteer hand & wooden marionette control bar catching warm amber rim light
 local(476,dropY,0,()=>{
  box(-148,34,296,14,'#140d09',3);box(-144,35,288,3.5,'#c9944e99')
  // Stylized S. Neil Fujita / painted silhouette hand gripping the cross-bar
  path('M-56-34L-46 38H-20L-22 10L-8 38H14L12 10L30 38H52L46-24Q0-54-56-34Z','#110b08')
  path('M-50-24Q0-46 44-22','#d49e58aa',2.6)
  // Vertical control peg & subtle specular catchlight on knuckles
  box(-10,4,20,34,'#26170e',2)
  for(let k=0;k<4;k++)dot(-32+k*21,14,3.2,'#c9944e77')
 })
 c.restore()
}

// Oil-painting impasto brush ridges in the lit center & floating dust motes in the overhead beam
for(let i=0;i<90;i++){
 const dx=310+rand(i*5)*332,dy=40+(rand(i*11)*340+time*8)%340
 dot(dx,dy,.9+rand(i)*1.3,'rgba(248,220,162,'+(0.18+0.32*(1-Math.abs(dx-476)/180)).toFixed(2)+')')
}
for(let i=0;i<950;i++){
 const ox=220+rand(i*7)*520,oy=40+rand(i*13)*460
 local(ox,oy,-.35+sin(oy*.02)*.4,()=>box(0,0,7+rand(i)*14,1.8,i%3?'#e2b6731a':'#3b1c0a1c'))
}
c.restore()

// Warm amber varnish canvas weave & heavy Gordon Willis vignette (zero meta labels!)
noise(1600,'#54321418')
const vig=c.createRadialGradient(476,264,140,480,270,545)
vig.addColorStop(0,'#00000000');vig.addColorStop(.68,'#140b0655');vig.addColorStop(1,'#070403e8')
box(0,0,960,540,vig)
```

### O46 · The Sting

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
// One single long, smooth Leyendecker/Rockwell push-in across the entire 6s shot!
const push=sm(0,5.25)
const noseTap=sm(2.45,3.25)*(1-sm(4.15,4.75))
const brimTip=sm(4.1,4.85)
const wink=sm(4.55,4.95)*(1-sm(5.55,5.9))
const cardReveal=sm(1.65,3.45)

// Smooth continuous camera push-in toward Hooker at (558, 306)
const camSc=.98+push*1.12
const camX=480+push*74
const camY=270+push*18

// 1930s Saturday Evening Post warm plaster/oak palette:
// plaster #E2C492, oak #764626, slate #28322C, brass #E2B046, ink #341E18
bg('#d9b984')
c.save()
c.translate(480,270);c.scale(camSc,camSc);c.translate(-camX,-camY)

// Warm sunlit plaster walls & ceiling beams (upper-left warm key light)
box(-60,-40,1080,418,grad('#e5c896','#c59c62',418))
// One-point perspective oak ceiling coffers & wainscoting (#764626)
path('M-40-20L240 94H720L1000-20Z','#633a1f')
for(let b=0;b<5;b++)line(-20+b*245,-20,240+b*120,94,'#341e18',2.2)
// Perspective hardwood floor & wainscot dado
box(-40,378,1040,210,grad('#764626','#3c2214',210))
for(let f=-4;f<=10;f++)line(480+f*74,378,480+f*185,560,'#341e1844',1.5)
// Upper-left warm window sunlight shaft cutting across the wire-room haze
path('M-20 18L360 18L610 470H120Z','#f5dfb026')

// Left Wall: Slate Race-Track Odds Blackboard (#28322C) framed in heavy oak
box(42,102,324,186,'#28322c');frameBox(42,102,324,186,'#5c351c',8)
frameBox(48,108,312,174,'#e2b04666',1.5)
text('WIRE ROOM · RACE 4',204,132,13,'#e8d4a6','Georgia',700)
for(let r=0;r<4;r++){
 const ry=152+r*31
 line(58,ry,350,ry,'#e2c49238',1)
 text(['LUCKY DAN','BLUE NOTE','IRON DUKE','GONDORFF'][r],136,ry+21,11,'#e2c492','Georgia',600)
 text(['8 - 1','5 - 2','12 - 1','3 - 1'][r],308,ry+21,12,'#e2b046','Georgia',700)
}

// Center-Back: Ornate Brass Cashier Teller Cage with Gondorff visible inside!
box(394,126,226,246,'#5c361d');frameBox(394,126,226,246,'#341e18',2.6)
box(416,154,182,124,'#2b231d')
// Gondorff silhouette behind brass grille
local(506,248,0,()=>{
 path('M-34 30Q-30-6 0-8Q30-6 34 30Z','#3a4448')
 dot(0,-24,16,'#d8ad7f');path('M-22-32Q0-48 22-32Z','#4e3a2b')
 dot(-5,-24,2,'#341e18');dot(5,-24,2,'#341e18')
})
// Brass cashier bars & arched sign
for(let b=0;b<9;b++)line(426+b*20,156,426+b*20,278,'#e2b046',2.8)
box(436,134,142,20,'#28322c',2);frameBox(436,134,142,20,'#e2b046',1.4)
text('PAYOUT · WINDOW',507,148,9.5,'#e2b046','Georgia',700)
// Oak counter shelf
box(384,278,246,16,'#764626');line(384,278,630,278,'#e2b046aa',2)

// Secondary 1936 bettors in fedoras along the betting counter (Rockwell period crowd!)
const drawPatron=(px,py,sc,coat,hat,dir)=>{
 local(px,py,sin(time*1.3+px)*.015,()=>{
  c.scale(sc*dir,sc)
  path('M-28 96L-32 10Q0-12 32 10L28 96Z',coat)
  path('M4-6L32 10L28 96H6Z','#25181255')
  path('M-28 96L-32 10Q0-12 32 10L28 96Z','#341e18',2)
  dot(0,-14,16,'#d8ae80');path('M-26-20Q0-12 26-20L16-38Q0-44-16-38Z',hat)
  path('M-26-20Q0-12 26-20L16-38Q0-44-16-38Z','#341e18',1.8)
 })
}
drawPatron(142,326,.92,'#3c4743','#4a3b2c',1)
drawPatron(252,332,.96,'#5e4633','#76624c',1)
drawPatron(748,324,.94,'#313e46','#3a342e',-1)
drawPatron(846,334,1.0,'#63432b','#524030',-1)

// Hanging green glass banker's lamps glowing warm brass overhead
for(const lx of [224,734]){
 local(lx,64,0,()=>{
  line(0,-84,0,28,'#341e18',3.4)
  path('M-56 54Q0 4 56 54Z','#2b5642');path('M-56 54Q0 4 56 54Z','#341e18',2.2)
  path('M-44 48Q-14 22 0 18Q-18 32-30 50Z','#6ba38288')
  shade(0,86,126,'#e8be6644')
 })
}

// HERO CON-MAN (Hooker): Light fedora, crisp cream shirt, red bow tie, suspenders, Leyendecker blocky planes & blended oil strokes!
local(560,342,.018*sin(time*1.6),()=>{
 // Suit trousers & oak-shadowed waistcoat/shirt torso
 path('M-84 196L-72 28Q0-6 72 28L84 196Z','#e5d5b3')
 // Right shadow-side plane (upper-left warm key light!)
 path('M12 8L72 28L84 196H16Z','#b89968')
 // Warm bounce highlight along left sleeve & lapel
 path('M-72 28L-34 10L-44 194H-84Z','#f2e5c6')
 // Thick dark ink contour on shadow side (1/300 width), thin on lit side (1/800)
 path('M-84 196L-72 28Q0-6 72 28','#341e18',1.6)
 path('M72 28L84 196','#341e18',3.8)
 // Striped suspenders (#5c351c / #e2b046) & brass clips
 box(-42,14,16,178,'#5c351c');box(26,14,16,178,'#452614')
 line(-34,14,-34,192,'#e2b046aa',2.4);line(34,14,34,192,'#e2b04688',2.4)
 box(-44,126,20,10,'#e2b046',2);box(24,126,20,10,'#e2b046',2)
 // Collar & crisp crimson bow tie (#A82820)
 path('M-24 6L0 34L24 6Z','#f5ebd2');path('M-24 6L0 34L24 6','#341e18',2)
 path('M-26 20L-3 28L-26 38Z M26 20L3 28L26 38Z','#a82820')
 path('M-26 20L-3 28L-26 38Z M26 20L3 28L26 38Z','#341e18',1.8)
 dot(0,29,6,'#851d17')

 // Leyendecker-faceted head & neck (warm lit left plane, cool-oak shadow right plane, warm brass bounce under jaw!)
 box(-18,-26,36,44,'#c99162',8)
 path('M-40-96Q-44-24 0-12Q44-24 40-96Q0-118-40-96Z','#e5ba8a')
 // Blocky sunlit left cheek & nose plane
 path('M-36-90Q-14-106 2-94L-4-44Q-26-34-36-90Z','#f2d0a2')
 // Shadow-side right cheek plane
 path('M4-96H40Q42-28 0-12L10-54Z','#b5794c')
 // Warm brass bounce light along lower jaw
 path('M-24-20Q0-10 24-22Q0-16-24-20Z','#e2b04699')
 path('M-40-96Q-44-24 0-12','#341e18',1.6)
 path('M0-12Q44-24 40-96','#341e18',3.4)

 // Expressive Rockwell eyebrows, sly eyes & Beat 3 wink!
 line(-26,-70,-8,-74,'#341e18',3.2);line(8,-74,26,-68-wink*4,'#341e18',3.2)
 dot(-16,-60,3.6,'#341e18')
 if(wink>.35){
  path('M8-60Q17-66 26-59','#341e18',2.8)
 }else{
  dot(17,-60,3.6,'#341e18')
 }
 // Sculpted nose & confident grin
 path('M-2-64L-7-42H7','#8f532d',2.2)
 path('M-14-30Q4-21 18-33','#5c2618',2.6)

 // Light cream-tan 1930s Fedora (tips downward subtly on Beat 3!)
 local(-2,-98+brimTip*7,-.1+brimTip*.11,()=>{
  path('M-78 10Q0 28 78 10Q52-4 42-2L34-44Q0-56-34-44L-42-2Q-52-4-78 10Z','#d6be96')
  // Left warm key highlight plane + right shadow plane
  path('M-34-42L-4-48L-14-4L-40-4Z','#efe0be')
  path('M6-46L34-42L42-2L8 4Z','#a68a62')
  // Dark slate hatband (#28322C)
  path('M-42-2Q0 10 42-2L39-14Q0-2-39-14Z','#28322c')
  path('M-78 10Q0 28 78 10','#341e18',3)
  path('M-42-2L-34-44Q0-56 34-44L42-2','#341e18',2.2)
 })

 // Left arm: articulated shoulder -> elbow -> hand rising naturally to tap side of nose (Beat 2) then tip fedora brim (Beat 3!)
 const raise=clamp(noseTap+brimTip)
 const handX=-66+noseTap*52+brimTip*14
 const handY=78-noseTap*122-brimTip*162
 const elbX=-86-raise*26,elbY=72-raise*56
 path(`M-64 36L${elbX} ${elbY}L${handX-6} ${handY+12}`,'#e5d5b3',21)
 path(`M-64 36L${elbX} ${elbY}L${handX-6} ${handY+12}`,'#341e18',2.2)
 local(handX,handY,-.35*noseTap-.25*brimTip,()=>{
  box(-11,-9,24,22,'#e5ba8a',8);frameBox(-11,-9,24,22,'#341e18',2)
  // Extended forefinger for nose tap / brim tip
  box(3,-24,8,22,'#f0caa0',4);frameBox(3,-24,8,22,'#341e18',1.8)
 })

 // Right hand fanning & turning the gleaming Ace of Spades card into view (stays cleanly framed in Beat 3!)
 local(82-cardReveal*16,52-cardReveal*24-brimTip*12,-.22+cardReveal*.26+sin(time*2.2)*.04,()=>{
  c.save();c.shadowColor='#24140a55';c.shadowBlur=14;c.shadowOffsetY=5
  box(-38,-54,76,108,'#f7efdc',6);c.restore()
  frameBox(-38,-54,76,108,'#341e18',2.4)
  text('A',-24,-32,16,'#28322c','Georgia',800);text('A',24,44,16,'#28322c','Georgia',800)
  path('M0-22Q20 2 17 12Q14 22 2 14L7 30H-7L-2 14Q-14 22-17 12Q-20 2 0-22Z','#28322c')
  // Fingers gripping card corner
  box(16,28,36,42,'#d9a070',12);frameBox(16,28,36,42,'#341e18',2)
  for(let f=0;f<3;f++){box(4+f*10,20+f*4,10,28,'#ecc092',4);frameBox(4+f*10,20+f*4,10,28,'#341e18',1.6)}
 })
})

// Leyendecker directional parallel oil brush strokes following the warm upper-left light
for(let i=0;i<780;i++){
 const hx=-20+rand(i*5)*1000,hy=-20+rand(i*11)*580
 const len=10+rand(i*17)*16
 line(hx,hy,hx+len,hy-len*.72,i%2?'#f4dfb01e':'#4a2a141c',2.1)
}
c.restore()

// Grainy illustration board (±3%) & warm golden-brown magazine vignette (zero meta labels!)
noise(1700,'#4f341b1c')
const vig=c.createRadialGradient(480,270,220,480,270,560)
vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#341e1878')
box(0,0,960,540,vig)
```

### O47 · The Godfather Part II

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const isAct1=time<2.0
const isAct2=time>=2.0&&time<3.9
const isAct3=time>=3.9

// Full-range 1900 sepia silver print palette: #281A12 (deepest >= 20% area), #987048 midtone, #EEE0C2 cream highlight
bg('#241710')

// Helper: draw loose transparent hand-colour dye wash slightly spilling past edges
const dyeWash=(d,col,alpha)=>{
 c.save();c.globalAlpha=alpha;c.translate(3,-2);path(d,col);c.restore()
}

if(isAct1){
 // ACT 1 (0.0s - 2.0s): Slow documentary pan across crowded immigrant steamship deck with subtle ocean heave
 const pan1=sm(0,1.95)*88
 const heaveY=sin(time*2.6)*5,heaveR=sin(time*2.6)*.012
 c.save();c.translate(480,270+heaveY);c.rotate(heaveR);c.translate(-480-pan1+38,-270)
 // Misty sepia harbor sky & distant shoreline
 box(-100,-40,1240,310,grad('#d8c49e','#9d7e58',310))
 // Distant Ellis Island pier & steamship rigging lines
 path('M-80 264L120 244H360L420 226H560L620 248H1120V290H-80Z','#634a34')
 for(let r=0;r<6;r++)line(-40+r*220,-20,90+r*220,380,'#3b281c55',2)
 // Heavy iron ship railing & wet wooden deck
 box(-100,284,1240,290,grad('#59412d','#281a12',290))
 box(-100,282,1240,10,'#362418');box(-100,326,1240,8,'#2c1d13')
 for(let p=0;p<16;p++)box(-60+p*82,282,7,84,'#2f1f14')

 // Row of realistic-proportion 1901 immigrant passengers standing shoulder-to-shoulder facing the lens / gazing out
 const crowd=[
  {x:86,h:1.08,coat:'#332318',hat:'bowler',dye:null},
  {x:210,h:1.02,coat:'#3d2a1d',hat:'shawl',dye:'#5c7d8a44'},
  {x:342,h:1.12,coat:'#2a1c13',hat:'cap',dye:null},
  {x:476,h:.72,coat:'#4f3220',hat:'cap',dye:'#d97757aa',vito:true},
  {x:604,h:1.06,coat:'#2f1f15',hat:'shawl',dye:'#8c4b3a44'},
  {x:742,h:1.14,coat:'#281a12',hat:'bowler',dye:null},
  {x:882,h:1.04,coat:'#3b281c',hat:'cap',dye:null},
  {x:1012,h:1.08,coat:'#2a1c13',hat:'bowler',dye:null}
 ]
 for(const p of crowd){
  local(p.x,496,0,()=>{
   c.scale(p.h,p.h)
   // Realistic wool overcoat (head ~ 1/7 height)
   const coatPath='M-48 48L-44-168Q0-192 44-168L48 48Z'
   path(coatPath,p.coat)
   // Soft upper-left daylight illumination on left shoulder
   path('M-44-166Q-18-184 0-182L-8 44H-48Z','#7a583855')
   if(p.dye)dyeWash(coatPath,p.dye,.68)
   // Softly modelled portrait head & period headwear
   dot(0,-206,24,'#c9a67d');path('M4-228A24 24 0 0 1 4-184Q-6-206 4-228Z','#5c3f2866')
   dot(-7,-208,2.2,'#281a12');dot(7,-208,2.2,'#281a12');line(-5,-195,5,-195,'#4a3220',1.6)
   if(p.hat==='bowler'){
    path('M-32-222Q0-214 32-222Q22-246 0-248Q-22-246-32-222Z','#281a12')
   }else if(p.hat==='shawl'){
    path('M-28-218Q0-242 28-218L36-172H-36Z','#4d3726')
   }else{
    path('M-28-218Q0-240 28-220L36-214Q0-212-28-218Z','#5e4a38')
   }
   if(p.vito){
    // Small paper arrival tag pinned to young Vito's coat!
    box(-14,-142,28,36,'#eee0c2',2);line(-8,-132,8,-132,'#4a3524',1.4);line(-8,-122,6,-122,'#4a3524',1.4)
   }
  })
 }
 c.restore()
}else if(isAct2){
 // ACT 2 (2.0s - 3.9s): Vito's POV across New York Harbor mist — Statue of Liberty emerging with translucent copper-green wash (#5F9684) + red-funnel steamship!
 const t2=sm(2.0,3.88)
 const push2=1+t2*.18
 c.save();c.translate(480,270);c.scale(push2,push2);c.translate(-480,-270)
 // Soft misty sepia harbor sky fading down to dark water
 box(0,0,960,342,grad('#e4d2ad','#9c7950',342))
 // Faint translucent cool harbor dye tint in upper sky
 c.save();c.globalAlpha=.24;box(0,0,960,210,grad('#5b7c86','#9cb5b0',210));c.restore()

 // Monumental Statue of Liberty emerging from harbor fog on right-center!
 local(618,242,0,()=>{
  // Stone pedestal & Fort Wood star base
  path('M-46 98L-34 20H34L46 98Z','#6e543a');path('M-34 20H34V-8H-34Z','#8a6c4c')
  path('M4 20H34L46 98H8Z','#3a281c88')
  // Draped classical statue figure
  const lib='M-22-8L-16-102L0-118L16-102L24-8Z'
  path(lib,'#756752')
  // Raised torch arm & spiked crown
  path('M10-96L26-152L34-148L18-92Z','#756752')
  for(let r=0;r<7;r++){const a=-pi+.28+r*(pi-.56)/6;line(cos(a)*10,-116+sin(a)*10,cos(a)*22,-116+sin(a)*22,'#756752',1.8)}
  // Loose hand-tinted copper verdigris dye (#5F9684) spilling softly past statue edges!
  dyeWash(lib,'#5f9684',.52+.16*t2)
  dyeWash('M8-96L26-154L36-148L18-90Z','#5f9684',.48)
  // Soft sunlit torch halation
  shade(31,-158,36,'#f6e4b4aa');dot(31,-158,5.5,'#fff5d4')
 })

 // Distant lower Manhattan 1901 silhouette
 for(let i=0;i<16;i++){
  const bx=i*36,bh=24+rand(i*7)*68
  box(bx,342-bh,34,bh,'#7c614488')
 }
 // Harbor water in deep sepia silver tones with shimmering sunlit ripples
 box(0,340,960,200,grad('#6a4f36','#281a12',200))
 for(let i=0;i<240;i++){
  box(rand(i*5)*960,348+rand(i*13)*186,14+rand(i)*42,1.4,'#eee0c238')
 }

 // 1901 transatlantic immigrant steamship gliding left-to-right across the harbor!
 local(192+t2*156,344+sin(time*2.5)*3,0,()=>{
  // Dark iron hull (deepest sepia tone)
  path('M-164-18H172L134 28H-122Z','#281a12')
  // Hand-tinted red waterline stripe
  dyeWash('M-124 18H138L134 26H-122Z','#a84030',.72)
  // Cream superstructure decks & portholes
  box(-108,-50,206,32,'#dfd0ae')
  for(let p=0;p<10;p++)dot(-92+p*20,-34,3.4,'#3b281c')
  // Twin funnels with loose hand-painted rust-red bands & trailing coal smoke!
  for(const fx of [-52,18]){
   box(fx,-112,26,62,'#463324')
   dyeWash(`M${fx-2}-102H${fx+28}V-78H${fx-2}Z`,'#b54430',.78)
   for(let s=0;s<7;s++)dot(fx+4-s*18,-122-s*8+sin(time*2+s)*3,11+s*3.2,'#d4c29e44')
  }
  line(-112,-50,-112,-128,'#2c1d13',2.6);line(96,-50,96,-124,'#2c1d13',2.6)
  line(-112,-126,96,-120,'#3b281c88',1.2)
 })
 // Foreground dark ferry rail silhouette framing bottom
 box(0,478,960,62,'#22150e')
 c.restore()
}else{
 // ACT 3 (3.9s - 6.0s): Iconic Lewis Hine frontal portrait of young Vito Andolini (grey tweed flat cap, "VITO ANDOLINI" paper tag, hand-tinted #D97757 coat!)
 const t3=sm(3.9,5.85)
 const pull3=1.08-t3*.1
 // Head looks down at his new paper name tag, then lifts his gaze toward America!
 const lookUp=sm(4.55,5.35)
 const headPitch=(1-lookUp)*10
 const tiptoe=sm(4.95,5.65)*12

 c.save();c.translate(480,270);c.scale(pull3,pull3);c.translate(-480,-270)
 // Soft sepia Ellis Island boarding hall backdrop (large dark sepia regions >= 25%)
 box(0,0,960,540,grad('#9e7c55','#302016',540))
 // Arched Ellis Island inspection hall window softly glowing from upper left
 path('M72 340V92Q182 18 292 92V340Z','#e8d8b588')
 for(let b=1;b<4;b++)line(72+b*55,44,72+b*55,340,'#4a352455',4)

 // Towering wool-coated adults flanking young Vito in deep shadow (#281A12)
 for(const [ax,sc] of [[156,1.15],[808,1.18],[266,.98],[704,1.02]]){
  local(ax,540,0,()=>{
   c.scale(sc,sc)
   path('M-112 0L-96-318Q0-354 96-318L112 0Z','#281a12')
   path('M-92-312Q-34-344 0-340L-18 0H-108Z','#4a342466')
   dot(0,-386,44,'#8a6a4a');path('M-56-404Q0-446 56-404Z','#22150e')
  })
 }

 // Young Vito standing frontal center, rising slightly on tiptoe at the end!
 local(480,536-tiptoe,0,()=>{
  // Wool jacket with soft upper-left lighting & strong loose hand-tinted terracotta dye (#D97757, 65% opacity)!
  const coat='M-112 18L-98-184Q0-212 98-184L112 18Z'
  path(coat,'#543b28')
  path('M-94-180Q-34-206 2-200L-8 14H-108Z','#9e7850')
  dyeWash(coat,'#d97757',.64)
  // Collar & knitted scarf
  path('M-46-192L0-144L46-192Z','#3d2a1c')
  // Cream paper Ellis Island arrival tag pinned to chest: "VITO ANDOLINI"
  local(0,-108,sin(time*1.8)*.02,()=>{
   line(-18,-56,-14,-30,'#3b281c',1.4);line(18,-56,14,-30,'#3b281c',1.4)
   box(-52,-30,104,64,'#eee0c2',3);frameBox(-52,-30,104,64,'#59412d88',1.5)
   dot(0,-20,3,'#4a3524')
   text('VITO',0,2,15,'#281a12','Georgia',700)
   text('ANDOLINI',0,21,12,'#3c281b','Georgia',700)
  })

  // Young Vito's softly lit 1900s portrait head & grey tweed flat cap
  local(0,-244+headPitch,0,()=>{
   box(-20,30,40,34,'#a8845c',8)
   // Softly modelled realistic portrait oval
   path('M-48-44Q-50 38 0 48Q50 38 48-44Q0-72-48-44Z','#d8ba92')
   // Soft upper-left key highlight & right shadow gradient
   path('M-44-36Q-18-58 4-48L-4 40Q-42 30-44-36Z','#efe0c288')
   path('M10-50H48Q48 34 0 48L14 4Z','#694b3288')
   // Expressive dark eyes shifting from down (reading tag) to up (looking at America)
   const ey=-8+(1-lookUp)*6
   dot(-18,ey,4.2,'#281a12');dot(18,ey,4.2,'#281a12')
   dot(-19,ey-1.2,1.2,'#eee0c2');dot(17,ey-1.2,1.2,'#eee0c2')
   line(-27,-20,-9,-22,'#463020',2.2);line(9,-22,27,-20,'#463020',2.2)
   path('M-3-10L-6 10H6','#825e3e',2);path('M-12 24Q0 28 12 24','#593c28',2.2)
   // Grey tweed flat cap with subtle hand-tinted slate wash
   const cap='M-62-36Q-52-84 4-82Q58-80 68-42L84-30Q24-22-62-36Z'
   path(cap,'#6e6252');dyeWash(cap,'#7a868c',.32)
   path('M-56-42Q0-74 60-44','#eee0c244',2.5)
   for(let h=0;h<18;h++)line(-52+h*7,-72,-44+h*7,-36,'#281a1230',1.1)
  })
 })
 c.restore()
}

// Authentic 1900 toned silver print finish: soft halation, midtone grain (±5%), silvered grey-blue dark borders, light foxing & ONE cracked corner!
const silverEdge=c.createRadialGradient(480,270,210,480,270,565)
silverEdge.addColorStop(0,'rgba(244,232,202,0.08)')
silverEdge.addColorStop(.68,'rgba(40,26,18,0.18)')
silverEdge.addColorStop(.88,'rgba(92,108,118,0.34)')
silverEdge.addColorStop(1,'rgba(28,20,16,0.84)')
box(0,0,960,540,silverEdge)
// Midtone silver grain & fine vertical archival scratches
noise(2100,'#281a1222')
for(let i=0;i<14;i++)line(rand(i*19)*960,0,rand(i*19)*960,540,'#eee0c218',1)
// Small subtle foxing specks
for(let i=0;i<22;i++)dot(34+rand(i*13)*892,28+rand(i*29)*484,1.2+rand(i)*3.2,'#6b45222a')
// At most ONE cracked top-right corner crease (per spec!)
path('M960 0H892L914 26L934 38L960 72Z','#241710')
path('M892 0L914 26L934 38L960 72','#eee0c277',1.6)
path('M878 22L918 52L938 82','#eee0c255',1.3)
```

### O48 · One Flew Over the Cuckoo's Nest

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
// Beat 1 (0.0-2.1s): Still Hopper dayroom, quiet dread, sun parallelogram creeping
// Beat 2 (2.1-3.85s): Rebel squats, heaves heavy marble hydrotherapy console & hurls it + whip-pan toward back window!
// Beat 3 (3.85-6.0s): Window explodes in bright dawn shards, curtain billows, rebel throws both arms skyward in victory!
const heave=sm(1.65,2.45)
const throwP=sm(2.45,3.38)
const whip=sm(2.65,3.45)*(1-sm(4.15,5.05)*.58)
const smash=sm(3.32,3.92)
const flash=Math.exp(-Math.pow((time-3.62)/.22,2))
const cheer=sm(4.05,5.15)

// Wide virtual dayroom world (x = 0..1460) so the whip-pan sweeps cleanly from the console to the back window and settles framing both hero & shattered dawn window!
const panX=sm(0,1.65)*36+whip*380
const blurAmt=Math.exp(-Math.pow((time-3.05)/.22,2))+Math.exp(-Math.pow((time-4.48)/.2,2))

// Edward Hopper restrained institutional palette:
// walls #9EB8A0 & #5E7C66, floor #7E8876, cream #ECE6D2, hard morning sun #FCE6AC
bg('#9eb8a0')
c.save()
c.translate(-panX,0)

// Pale cream-green Hopper ceiling & institutional green walls (large flat painted planes, NO heavy outlines!)
box(-60,0,1580,58,'#dce2d2')
box(-60,58,1580,214,'#9eb8a0')
// Lower wainscot wall in deeper institutional green (#5E7C66)
box(-60,272,1580,104,'#5e7c66')
box(-60,266,1580,8,'#7c9882')
// Grey-green linoleum hospital floor (#7E8876) with subtle one-point perspective tile seams
box(-60,376,1580,184,'#7e8876')
for(let t=-2;t<22;t++)line(t*82,376,t*112-180,540,'#636e5d55',1.2)

// Long dragged oil-paint brush strokes (~1/80 frame width = 12px) 5-10% off base colour (Hopper canvas feel!)
for(let i=0;i<160;i++){
 const bx=rand(i*5)*1440,by=62+rand(i*9)*304
 box(bx,by,48+rand(i*13)*110,9,by<272?(i%2?'#a9c3ab44':'#90ab9244'):(i%2?'#69887144':'#526d5944'))
}

// Left Nurses' Station glass booth & round institutional wall clock
box(42,102,216,274,'#748f79')
box(56,116,188,136,'#cad6c6');box(64,124,172,120,'#b5c7b7')
for(let m=1;m<3;m++)box(56+m*62,116,5,136,'#5e7c66')
// Wall clock above station
dot(336,122,22,'#ece6d2');ring(336,122,22,'#516354',3)
line(336,122,336,108,'#3a463c',2.2);line(336,122,348,125,'#3a463c',1.8)

// Tall barred institutional windows on the right-center wall (including the breakout window at x=980!)
const winXs=[526,954]
for(let wi=0;wi<winXs.length;wi++){
 const wx=winXs[wi],wy=72,ww=188,wh=236
 const isBreakWin=wi===1
 // Window recess & pale cream-green morning sky outside
 box(wx-10,wy-8,ww+20,wh+16,'#738e78')
 box(wx,wy,ww,wh,isBreakWin&&smash>.1?grad('#fff7d6','#fce6ac',wh):grad('#d9e4d4','#fce6ac',wh))

 // Hard-edged Edward Hopper low side-sunlight parallelogram (#FCE6AC) cutting across wall and floor!
 const sunShift=ease(u)*24
 path(`M${wx+8} ${wy+wh}L${wx-224-sunShift} 540H${wx-224+ww-sunShift}L${wx+ww-4} ${wy+wh}Z`,'#fce6ac8c')
 // Crisp window-mullion shadows crossing the sunlit floor parallelogram
 for(let b=1;b<4;b++){
  const bx=wx+b*(ww/4)
  if(!isBreakWin||smash<.25){
   line(bx,wy+wh,bx-228-sunShift,540,'#7c826e66',5.5)
  }
 }
 // Horizontal sash shadow on floor
 path(`M${wx-108-sunShift*.5} 454H${wx-108+ww-sunShift*.5}L${wx-118-sunShift*.5} 462H${wx-118+ww-sunShift*.5}Z`,'#7c826e55')

 // Window security bars (intact on left window; blasted open on right window at smash!)
 if(!isBreakWin||smash<.2){
  for(let b=1;b<4;b++)box(wx+b*(ww/4)-2.5,wy,5,wh,'#4f6152')
  for(let h=1;h<4;h++)box(wx,wy+h*(wh/4)-2,ww,4,'#4f6152')
 }else{
  // Blasted jagged opening + bent bars + billowing cream curtain in crisp dawn air!
  for(let b=1;b<4;b++){
   const bx=wx+b*(ww/4)
   line(bx,wy,bx+(b-2)*16*smash,wy+62,'#4f6152',5)
   line(bx+(b-2)*14*smash,wy+wh-56,bx,wy+wh,'#4f6152',5)
  }
  // Radiant golden dawn shafts pouring inward through shattered opening!
  path(`M${wx+16} ${wy+36}L${wx-340} 540H${wx+ww+120}L${wx+ww-12} ${wy+36}Z`,'rgba(255,244,202,'+(.42*smash).toFixed(2)+')')
  // Billowing sheer curtain
  const flutter=sin(time*8)*18*smash
  path(`M${wx+ww} ${wy}Q${wx+ww-34-flutter} ${wy+92} ${wx+ww-68-flutter*1.2} ${wy+212}L${wx+ww} ${wy+224}Z`,'#f4eedb99')
 }
}

// Quiet separated patients painted in Hopper 3-4 soft-edged overlapping value shapes (NO outlines!)
const hopperPatient=(px,py,shirt,pants,lookDir)=>{
 local(px,py,0,()=>{
  // Soft shadow on floor
  path('M-34 78H34L18 92H-46Z','#5a645466')
  // Wooden hospital chair in flat olive-brown
  box(-26,-44,52,58,'#6a634f');box(-24,14,7,62,'#4c4738');box(17,14,7,62,'#4c4738')
  // Trousers & shoes (no outlines!)
  path('M-18 14L-24 72H-6L0 18Z',pants);path('M18 14L24 72H6L0 18Z','#3f4a40')
  // Shirt in darkened institutional green with warm side highlight plane
  path('M-22 16L-20-40Q0-50 20-40L22 16Z',shirt)
  path('M-20-40Q-4-48 4-42L2 16H-22Z','#8aa38c66')
  // Warmed-cream head in 3 overlapping value shapes
  dot(0,-58,15,'#dfc39e')
  path('M-14-62A15 15 0 0 1 2-72L0-44A15 15 0 0 1-14-62Z','#f2dbb488')
  path(`M${-14*lookDir}-62Q0-76 ${15*lookDir}-62Q8-70 ${-10*lookDir}-68Z`,'#4f453b')
 })
}
hopperPatient(214,376,'#4d6253','#3d473f',1)
hopperPatient(744,382,'#586d5c','#455046',-1)

// Heavy Marble Hydrotherapy Control Console (starts anchored left-center -> heaved overhead -> hurled through window!)
const consoleX=424+(throwP*598)
const consoleY=342-heave*152-Math.sin(throwP*pi)*138+throwP*28
const consoleRot=heave*.16+throwP*1.25
if(smash<.85){
 c.save();c.globalAlpha=1-sm(3.55,3.95)
 local(consoleX,consoleY,consoleRot,()=>{
  // Soft marble pedestal shadow when seated
  if(heave<.1)box(-52,52,118,18,'#4f594a66')
  // Marble block planes (lit cream top, warm-grey front, cool-green shadow side — no outline!)
  box(-48,-42,96,98,'#d4d6cb');box(22,-42,26,98,'#9ea69a');box(-52,-48,104,14,'#ece6d2')
  // Brass hydrotherapy dials & chrome lever
  dot(-18,-10,9,'#6c7568');dot(16,-10,9,'#6c7568')
  dot(-18,-10,4,'#d9c38c');dot(16,-10,4,'#d9c38c')
  box(-28,16,56,8,'#7c8578')
 })
 c.restore()
}

// HERO REBEL (McMurphy / Chief spirit in black knit beanie & plaid collar — soft Hopper value planes, NO outlines!)
const heroX=424+sm(.4,1.65)*16+cheer*245
const heroSquat=heave*(1-throwP)*28
local(heroX,388+heroSquat,0,()=>{
 // Soft floor cast shadow
 path('M-44 82H44L22 98H-58Z','#525c4c77')
 // Legs & work boots
 path('M-24 14L-30 82H-10L-2 16Z','#3e4a44');path('M24 14L30 82H10L2 16Z','#2f3934')
 // Dark denim work shirt + warm Hopper sunlit shoulder plane
 path('M-30 18L-32-56Q0-68 32-56L30 18Z','#42534d')
 path('M-32-56Q-8-66 4-58L0 18H-30Z','#637b72')
 // Plaid shirt collar accent
 path('M-16-62L0-42L16-62Z','#b86952')
 // Arms: squatting down -> lifting console overhead -> hurling -> throwing both arms skyward in victory!
 const armUp=clamp(heave+cheer)
 const lArmX=-36-cheer*26+throwP*28,lArmY=-52-armUp*72
 const rArmX=36+cheer*26+throwP*38,rArmY=-52-armUp*72
 path(`M-28-48L${lArmX} ${lArmY}`,'#42534d',14)
 path(`M28-48L${rArmX} ${rArmY}`,'#556b62',14)
 dot(lArmX,lArmY,7,'#e4c39c');dot(rArmX,rArmY,7,'#e4c39c')
 // Head (warmed cream value shapes) & iconic black knit beanie!
 dot(0,-82,19,'#e4c39c')
 path('M-18-86A19 19 0 0 1 4-100L2-64A19 19 0 0 1-18-86Z','#f4deb888')
 // Black knit watch cap beanie
 path('M-21-88Q-18-114 0-116Q18-114 21-88Q0-84-21-88Z','#232926')
 box(-22,-92,44,8,'#313834',3)
})

// Flying sparkling glass shards exploding outward during Beat 3 breakout!
if(smash>.05){
 for(let i=0;i<36;i++){
  const sp=(time-3.38)*.95
  if(sp>0){
   const gx=1048-(40+rand(i*5)*420)*sp,gy=184+(rand(i*11)-.46)*280*sp+sp*sp*140
   const sz=5+rand(i*17)*13
   local(gx,gy,sp*(4+i),()=>{
    path(`M0 ${-sz}L${sz*.7} ${sz*.4}L${-sz*.6} ${sz*.7}Z`,i%2?'#fffbe4cc':'#d5e6dcbb')
   })
  }
 }
}
c.restore()

// Whip-pan horizontal motion-blur streaks during the rapid camera swing
if(blurAmt>.08){
 c.save();c.globalAlpha=blurAmt*.38
 for(let i=0;i<26;i++)box(0,rand(i*19)*540,960,4+rand(i)*12,i%2?'#fce6ac':'#9eb8a0')
 c.restore()
}
// Blinding morning breakout light flash at impact
if(flash>.02){
 box(0,0,960,540,'rgba(255,248,224,'+(flash*.62).toFixed(2)+')')
}
// Subtle Hopper canvas tooth (±3%) — zero meta text!
noise(1300,'#42504218')
```

### O49 · Rocky

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const {BoxGeometry:BG,CylinderGeometry:CG,SphereGeometry:SG,ConeGeometry:KG,PlaneGeometry:PG,MeshStandardMaterial:SM,MeshBasicMaterial:BM}=T
// 1976 35mm Sunrise Sky: cool blue #7FA3CF, golden-pink horizon haze
scene.background=new T.Color(0x7fa3cf)
scene.fog=new T.Fog(0xd9a882,22,128)

// Low sunrise key light at ~8 degrees elevation, warm orange #F0A060 lighting Rocky from three-quarter side/front!
key.color.setHex(0xf4a864);key.intensity=3.4;key.position.set(28,11,26)
const skyHemi=new T.HemisphereLight(0x88acd6,0x586882,1.25);scene.add(skyHemi)
const backCool=new T.DirectionalLight(0x6e8cb8,1.0);backCool.position.set(-18,14,-22);scene.add(backCool)

const textures=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 paint(pg.getContext('2d'),w,h)
 const map=new T.CanvasTexture(pg);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 textures.push(map);return map
}
function repeatTex(map,rx,ry){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,ry);return map}

// 1. Weathered Philadelphia Travertine Limestone texture (treads, parapets, museum facade)
const stoneTex=repeatTex(surface(512,512,(p,w,h)=>{
 p.fillStyle='#c9b69a';p.fillRect(0,0,w,h)
 for(let r=0;r<8;r++){
  const y=r*64;p.fillStyle='#8c7d68';p.fillRect(0,y,w,3)
  for(let col=0;col<4;col++){
   const x=col*128+(r%2)*64
   p.fillStyle=rand(r*7+col)>.5?'#d1bfa4':'#bea98b';p.fillRect(x+3,y+3,122,58)
  }
 }
 for(let i=0;i<9000;i++){p.fillStyle=i%2?'#6b5e4e18':'#fff3dc1c';p.fillRect(rand(i*5)*w,rand(i*13)*h,3,2)}
}),3,2)

// 2. Fluted Classical Column stone texture
const colTex=repeatTex(surface(256,512,(p,w,h)=>{
 p.fillStyle='#d8c4a4';p.fillRect(0,0,w,h)
 for(let x=0;x<w;x+=16){
  const g=p.createLinearGradient(x,0,x+16,0)
  g.addColorStop(0,'#9e8b70');g.addColorStop(.45,'#e6d4b6');g.addColorStop(1,'#8f7d64')
  p.fillStyle=g;p.fillRect(x,0,16,h)
 }
 for(let y=0;y<h;y+=96){p.fillStyle='#78685244';p.fillRect(0,y,w,3)}
}),2,1)

// 3. Sunrise Sky Dome backdrop texture (cool blue #7FA3CF -> pink clouds #E6B2AE -> warm golden horizon #F0A060)
const skyTex=surface(1024,512,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#5d84b8');g.addColorStop(.38,'#7fa3cf');g.addColorStop(.68,'#e6b2ae');g.addColorStop(.88,'#f4ae6c');g.addColorStop(1,'#c79578')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 // Soft pink-bottomed morning clouds
 for(let i=0;i<24;i++){
  const cx=rand(i*7)*w,cy=90+rand(i*11)*220,rw=90+rand(i)*160,rh=18+rand(i*3)*22
  const cg=p.createLinearGradient(cx,cy-rh,cx,cy+rh)
  cg.addColorStop(0,'rgba(255,244,232,0.42)');cg.addColorStop(1,'rgba(230,178,174,0.52)')
  p.fillStyle=cg;p.beginPath();p.ellipse(cx,cy,rw,rh,0,0,pi*2);p.fill()
 }
})

// 4. Benjamin Franklin Parkway plaza pavement & warm autumn tree avenue texture
const parkwayTex=repeatTex(surface(512,512,(p,w,h)=>{
 p.fillStyle='#6c7076';p.fillRect(0,0,w,h)
 p.fillStyle='#b8a88e';p.fillRect(0,0,74,h);p.fillRect(w-74,0,74,h)
 p.fillStyle='#d8be88';p.fillRect(250,0,12,h)
 for(let i=0;i<6000;i++){p.fillStyle=i%2?'#363c4422':'#e8d8be18';p.fillRect(rand(i*3)*w,rand(i*9)*h,3,3)}
}),1,8)

// Surrounding sunrise sky cylinder so 180-degree orbit reveals genuine 360-degree sunrise horizon!
const skyDome=new T.Mesh(new CG(115,115,82,32,1,true),new BM({map:skyTex,side:T.BackSide,fog:false}))
skyDome.position.set(0,22,-14);group.add(skyDome)

// Low glowing 8-degree sunrise sun disk over the Philadelphia skyline (+Z east direction behind the climber!)
const sunDisk=new T.Mesh(new T.CircleGeometry(7.2,32),new BM({color:0xffe4a8,fog:false}))
sunDisk.position.set(28,19,82);sunDisk.lookAt(0,12,-28);group.add(sunDisk)

const stoneMat=new SM({map:stoneTex,roughness:.84,metalness:.05})
const stoneDarkMat=new SM({map:stoneTex,color:0x9e8f7e,roughness:.88})
const colMat=new SM({map:colTex,roughness:.76,metalness:.06})

// Monumental 72-Step Philadelphia Museum of Art Staircase (grouped into 3 grand flights + landings)
for(let i=0;i<72;i++){
 const flight=Math.floor(i/24)
 const y=i*.165
 const z=-i*.44-flight*1.2
 const w=15.6-flight*.9
 const stepM=new T.Mesh(new BG(w,.19,.52),i%2?stoneMat:stoneDarkMat)
 stepM.position.set(0,y,z);group.add(stepM)
 // Cool-blue morning riser shadow strip for crisp 72-step architectural rhythm
 mesh(new BG(w,.03,.07),0x627086,0,y+.095,z+.23,{roughness:.8})
}
// Mid-flight broad stone landings
for(let l=1;l<=2;l++){
 const ly=l*24*.165-.1,lz=-l*24*.44-l*1.2+.65
 const land=new T.Mesh(new BG(16.2,.3,1.8),stoneMat);land.position.set(0,ly,lz);group.add(land)
}
// Massive stepped limestone side balustrades & bronze urn plinths
for(const s of [-1,1]){
 for(let k=0;k<6;k++){
  const bz=-k*5.6-2.4,by=k*2.02+1.1
  const wall=new T.Mesh(new BG(.95,2.5,5.9),stoneMat);wall.position.set(s*8.2,by,bz);group.add(wall)
  const cap=new T.Mesh(new BG(1.35,.48,1.35),stoneDarkMat);cap.position.set(s*8.2,by+1.45,bz+2.6);group.add(cap)
 }
}

// Top Summit Plaza & Neoclassical East Facade of the Philadelphia Museum of Art
const topY=72*.165+.05,topZ=-72*.44-2.4-2.2
const plaza=new T.Mesh(new BG(34,.6,14),stoneMat);plaza.position.set(0,topY-.32,topZ-3.4);group.add(plaza)
// Classical colonnade (8 tall fluted Ionic columns + capitals + architrave + triangular Greek pediment)
for(let i=0;i<8;i++){
 const cx=-9.1+i*2.6
 const column=new T.Mesh(new CG(.42,.48,7.2,20),colMat);column.position.set(cx,topY+3.6,topZ-6.2);group.add(column)
 const plinth=new T.Mesh(new BG(1.3,.42,1.3),stoneMat);plinth.position.set(cx,topY+.2,topZ-6.2);group.add(plinth)
 const cap=new T.Mesh(new BG(1.35,.45,1.35),stoneMat);cap.position.set(cx,topY+7.3,topZ-6.2);group.add(cap)
}
// Recessed museum sanctuary wall behind columns
const cella=new T.Mesh(new BG(24,7.6,2.2),stoneDarkMat);cella.position.set(0,topY+3.8,topZ-9.4);group.add(cella)
// Entablature & carved triangular pediment
const entab=new T.Mesh(new BG(22.4,1.15,4.8),stoneMat);entab.position.set(0,topY+8.05,topZ-6.2);group.add(entab)
const pedShape=new T.Shape();pedShape.moveTo(-11.4,0);pedShape.lineTo(11.4,0);pedShape.lineTo(0,3.4);pedShape.closePath()
const pedGeo=new T.ExtrudeGeometry(pedShape,{depth:4.2,bevelEnabled:true,bevelThickness:.12,bevelSize:.12,bevelSegments:2})
const pedMesh=new T.Mesh(pedGeo,stoneMat);pedMesh.position.set(0,topY+8.6,topZ-8.3);group.add(pedMesh)

// Below the steps (+Z): Sweeping Benjamin Franklin Parkway, autumn trees & sunlit Philadelphia skyline towers!
const ground=new T.Mesh(new PG(180,160),new SM({color:0x636b72,roughness:.92}))
ground.rotation.x=-pi/2;ground.position.set(0,-.15,62);group.add(ground)
const ave=new T.Mesh(new PG(16,130),new SM({map:parkwayTex,roughness:.85}))
ave.rotation.x=-pi/2;ave.position.set(0,-.08,65);group.add(ave)
// Parkway flanking trees & warm morning lamps
for(let i=0;i<14;i++){
 const tz=8+i*7.2
 for(const s of [-1,1]){
  mesh(new CG(.22,.28,2.2,8),0x4f3e30,s*10.5,1.0,tz,{roughness:.9})
  mesh(new SG(1.45+rand(i*5+s)*.5,10,8),i%2?0x8a6d48:0x6e785c,s*10.5,2.8,tz,{roughness:.9})
 }
}
// Distant Philadelphia skyline towers bathed in cool-blue shadows & golden sunlit east edges!
for(let i=0;i<26;i++){
 const sx=-58+i*4.6+rand(i*3)*1.8,sz=58+rand(i*7)*36,sh=8+rand(i*11)*24,sw=2.4+rand(i*17)*2.6
 mesh(new BG(sw,sh,sw),i%3?0x7e8a9c:0x96897f,sx,sh/2-.2,sz,{roughness:.72})
}

// Articulated 3D Hero Runner (Rocky: grey hooded sweatshirt, sweatpants, white shoulder towel, sunlit face & red wraps!)
const rocky=new T.Group();group.add(rocky)
const greyHoodMat=new SM({color:0x868c94,roughness:.82})
const greyPantMat=new SM({color:0x6e747c,roughness:.86})
const skinMat=new SM({color:0xe2ad86,roughness:.68})
const towelMat=new SM({color:0xf2ece0,roughness:.88})
const wrapMat=new SM({color:0xb8362a,roughness:.75})
const rPart=(geo,mat,px,py,pz,parent=rocky)=>{const m=new T.Mesh(geo,mat);m.position.set(px,py,pz);parent.add(m);return m}

// Soft contact shadow disk right beneath feet
const footShadow=new T.Mesh(new T.CircleGeometry(.72,18),new BM({color:0x2b3648,transparent:true,opacity:.42}))
footShadow.rotation.x=-pi/2;footShadow.position.set(0,.04,0);rocky.add(footShadow)

const torso=rPart(new BG(.58,.86,.34),greyHoodMat,0,1.28,0)
// Draped white training towel over shoulders
rPart(new BG(.72,.14,.42),towelMat,0,1.72,0)
rPart(new BG(.15,.46,.1),towelMat,-.26,1.46,.2)
rPart(new BG(.15,.42,.1),towelMat,.26,1.48,.2)
// Head & raised sweatshirt hood framing Rocky's sunlit face with expressive facial features!
rPart(new SG(.2,14,12),skinMat,0,1.94,.04)
for(const ex of [-.065,.065]){
 rPart(new SG(.024,8,8),new SM({color:0x231d19,roughness:.5}),ex,1.97,.215)
 rPart(new BG(.065,.02,.02),new SM({color:0x362a22,roughness:.8}),ex,2.01,.21)
}
rPart(new BG(.038,.055,.04),new SM({color:0xd19874,roughness:.7}),0,1.93,.22)
rPart(new BG(.09,.028,.02),new SM({color:0x7a382c,roughness:.7}),0,1.87,.215)
rPart(new SG(.245,14,12,0,pi*2,0,pi*.72),greyHoodMat,0,1.97,-.03)
// Hoodie drawstrings on chest
rPart(new CG(.012,.012,.34,6),towelMat,-.08,1.58,.18)
rPart(new CG(.012,.012,.34,6),towelMat,.08,1.58,.18)

// Articulated Shoulder & Hip Pivots for athletic sprint -> triumphant V-arm jump!
const armLPiv=new T.Group();armLPiv.position.set(-.38,1.62,0);rocky.add(armLPiv)
rPart(new CG(.09,.08,.68,10),greyHoodMat,0,-.32,0,armLPiv)
rPart(new SG(.1,10,8),wrapMat,0,-.68,0,armLPiv)

const armRPiv=new T.Group();armRPiv.position.set(.38,1.62,0);rocky.add(armRPiv)
rPart(new CG(.09,.08,.68,10),greyHoodMat,0,-.32,0,armRPiv)
rPart(new SG(.1,10,8),wrapMat,0,-.68,0,armRPiv)

const legLPiv=new T.Group();legLPiv.position.set(-.16,.84,0);rocky.add(legLPiv)
rPart(new CG(.11,.09,.78,10),greyPantMat,0,-.38,0,legLPiv)
rPart(new BG(.16,.12,.32),new SM({color:0x363a40,roughness:.8}),0,-.78,.06,legLPiv)

const legRPiv=new T.Group();legRPiv.position.set(.16,.84,0);rocky.add(legRPiv)
rPart(new CG(.11,.09,.78,10),greyPantMat,0,-.38,0,legRPiv)
rPart(new BG(.16,.12,.32),new SM({color:0x363a40,roughness:.8}),0,-.78,.06,legRPiv)

return {scene,camera,update(t){
 const s=t*params.speed
 // Act 1 (0.0-2.1s): Athletic sprint climbing flights 1-2; Act 2 (2.1-3.5s): Final dash to summit + spin + V-arm victory leap;
 // Act 3 (3.5-6.0s): Iconic 180-degree rising & pulling-back helicopter orbit unveiling the steps, Parkway & Philadelphia skyline!
 const climb=ease(clamp(s/3.05))
 const turn=ease(clamp((s-2.85)/.75))
 const triumph=ease(clamp((s-3.1)/.65))
 const orbit=ease(clamp((s-3.2)/2.8))

 const stepIdx=climb*71
 const flight=Math.floor(stepIdx/24)
 const ry=stepIdx*.165+.12
 const rz=-stepIdx*.44-flight*1.2-turn*1.35

 // Rhythmic sprint bounce during climb + joyful celebratory hop at summit!
 const sprintStride=sin(s*12.5)*(1-turn)
 const hop=Math.abs(sin(s*12.5))*.18*(1-turn)+Math.abs(sin((s-3.1)*5.4))*.38*triumph
 rocky.position.set(0,ry+hop,rz)
 // Climbs facing -Z (toward museum columns), spins around +pi to face +Z (sunrise & Philadelphia skyline!)
 rocky.rotation.y=pi-turn*pi
 torso.rotation.x=-.14*(1-turn)

 legLPiv.rotation.x=sprintStride*.78;legRPiv.rotation.x=-sprintStride*.78
 armLPiv.rotation.x=-sprintStride*.72*(1-triumph)
 armRPiv.rotation.x=sprintStride*.72*(1-triumph)
 // Both arms thrown wide into triumphant V skyward!
 armLPiv.rotation.z=-triumph*2.65
 armRPiv.rotation.z=triumph*2.65

 // Keyframed Garrett Brown Steadicam Follow -> Rising 180° Helicopter Orbit!
 const steadiBob=sin(s*12.5)*.08*(1-turn)
 if(s<3.2){
  const p1=ease(s/3.2)
  // Low Steadicam behind & three-quarter left chasing up the limestone steps toward the golden colonnade
  camera.fov=(42-p1*4)/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(-1.9+p1*1.4,ry+1.65+steadiBob,rz+5.8-p1*.9)
  camera.lookAt(0,ry+2.1+p1*.6,rz-9.5)
 }else{
  // Continuous 180-degree rising & pulling-back orbit around Rocky atop the summit!
  // Keeps Rocky heroically framed in foreground center while unveiling the 72 steps, Parkway & Philadelphia skyline behind him!
  const ang=.36+orbit*2.66
  const rad=5.0+orbit*5.2
  const camH=ry+1.75+orbit*3.6
  camera.fov=(38+orbit*8)/params.zoom;camera.updateProjectionMatrix()
  camera.position.set(sin(ang)*rad,camH,rz+cos(ang)*rad)
  camera.lookAt(0,ry+1.25-orbit*.38,rz+orbit*1.65)
 }
},dispose(){for(const m of textures)m.dispose()}}
})
// 1976 35mm Warm-Highlight / Cool-Shadow Film Finish (sun flare ONLY when sun enters frame on Act 3 orbit, ZERO meta labels!)
c.save()
const fr=Math.floor(time*30)
const orbitAmt=ease(clamp((time-3.8)/2.0))
// Subtle optical lens flare & golden morning halation ONLY as camera orbits toward the sunrise!
if(orbitAmt>.05){
 const fx=1360+orbitAmt*140,fy=250-orbitAmt*30
 const flare=c.createRadialGradient(fx,fy,24,fx,fy,620)
 flare.addColorStop(0,'rgba(255,232,168,'+(0.34*orbitAmt).toFixed(2)+')')
 flare.addColorStop(.4,'rgba(240,160,96,'+(0.14*orbitAmt).toFixed(2)+')')
 flare.addColorStop(1,'rgba(240,160,96,0)')
 c.fillStyle=flare;c.fillRect(0,0,1920,1080)
 // Subtle 35mm anamorphic ghost ring
 c.strokeStyle='rgba(255,214,158,'+(0.12*orbitAmt).toFixed(2)+')';c.lineWidth=3
 c.beginPath();c.arc(960-(fx-960)*.35,540-(fy-540)*.35,68,0,pi*2);c.stroke()
}
// Fine 35mm film grain (±3%) & gentle cool-edge theatrical vignette
for(let i=0;i<1600;i++){
 c.fillStyle=i%2?'rgba(38,44,58,0.13)':'rgba(255,244,218,0.13)'
 c.fillRect(rand(i*5+fr*11)*1920,rand(i*17+fr*7)*1080,2.2,2.2)
}
const vig=c.createRadialGradient(960,540,480,960,540,1160)
vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(26,34,48,0.34)')
c.fillStyle=vig;c.fillRect(0,0,1920,1080)
c.restore()
```

### O50 · Annie Hall

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const isClose=time<1.75
// Full-bleed New Yorker single-panel cartoon on cold-press paper (#FBF8F1 fading softly to white at edges, NO border box!)
bg('#fbf8f1')
for(let i=0;i<900;i++)dot(rand(i*5)*960,rand(i*11)*540,.9,'#cfc4ae38')

// Helpers: variable-weight nib-pen ink lines (overlapping corners!) & pooled watercolor wash slipping slightly past lines
const wash=(d,col,alpha=.42)=>{
 c.save();c.globalAlpha=alpha;c.translate(3,2);path(d,col);c.restore()
 c.save();c.globalAlpha=alpha*.45;c.translate(3,2);path(d,col,3.5);c.restore()
}
const nibBox=(x,y,w,h,ov=5,lw=1.7)=>{
 const j=k=>(rand(k+x*.1+y*.1)-.5)*2.2
 line(x-ov,y+j(1),x+w+ov,y+j(2),'#1d1a17',lw)
 line(x+w+j(3),y-ov,x+w+j(4),y+h+ov,'#1d1a17',lw*1.25)
 line(x+w+ov,y+h+j(5),x-ov,y+h+j(6),'#1d1a17',lw)
 line(x+j(7),y+h+ov,x+j(8),y-ov,'#1d1a17',lw*1.15)
}
// Hand-drawn wobbling live lobster in rust watercolor (#C45C32) + lively nib-pen claws & long sweeping antennae
const drawLobster=(lx,ly,sc,dir,wobPh)=>{
 const w=sin(time*11+wobPh)*2.2
 local(lx,ly,sin(time*7+wobPh)*.06,()=>{
  c.scale(sc*dir,sc)
  const bod='M-24 2Q-6-15 16-6Q30-1 36 8Q16 16-24 2Z'
  wash(bod,'#c45c32',.72)
  path(bod,'#1d1a17',1.8)
  // Tail fan & segmented carapace ink ticks
  path('M32 6L46-4L44 10L48 16L30 12Z','#c45c32');path('M32 6L46-4L44 10L48 16L30 12Z','#1d1a17',1.5)
  for(let s=0;s<3;s++)path(`M${4+s*8}-7Q${2+s*8} 3 ${6+s*8} 10`,'#1d1a17',1.3)
  // Snapping front claws waving!
  const snap=Math.abs(sin(time*9+wobPh))
  path(`M-18-3L-36 ${-14-w}Q-48 ${-24-snap*8} -36 ${-28-snap*4}Q-26 ${-18-w} -34 ${-10-w}`,'#c45c32',4.2)
  path(`M-18-3L-36 ${-14-w}Q-48 ${-24-snap*8} -36 ${-28-snap*4}`,'#1d1a17',1.6)
  path(`M-18 5L-34 ${16+w}Q-46 ${22+snap*6} -34 ${26+snap*4}`,'#c45c32',3.8)
  path(`M-18 5L-34 ${16+w}Q-46 ${22+snap*6} -34 ${26+snap*4}`,'#1d1a17',1.5)
  // Long whip-like Thurber antennae
  path(`M-22-2Q-46 ${-26+w*2} -70 ${-16-w}`,'#1d1a17',1.15)
  path(`M-22 2Q-44 ${-10-w} -66 ${2+w*1.5}`,'#1d1a17',1.15)
  // Tiny scuttling legs
  for(let l=0;l<4;l++)line(-8+l*9,8,-12+l*9+sin(time*14+l)*3,18,'#1d1a17',1.3)
 })
}

if(isClose){
 // ACT 1 (0.0s - 1.75s): Close drift on the shadowed gap behind the vintage refrigerator as a bold lobster peeks out!
 const drift=sm(0,1.75)
 c.save();c.translate(480-drift*28,270-drift*12);c.scale(1.12+drift*.14,1.12+drift*.14);c.translate(-480,-270)
 // Kitchen floor tiles & wall skirting in pale sand (#E2CCA0) and grey (#9698A0) washes
 wash('M0 326H960V540H0Z','#e2cca0',.36)
 wash('M0 0H428V398H0Z','#9698a0',.22)
 wash('M428 0H514V398H428Z','#9698a0',.42)
 // Giant curved 1970s refrigerator edge on left with overlapping nib lines
 nibBox(-30,-20,458,424,8,2.4)
 path('M382 146V268','#1d1a17',4.2);path('M382 146Q394 146 394 160V254Q394 268 382 268','#1d1a17',2)
 // Tiled kitchen backsplash on right
 for(let r=0;r<5;r++)line(514,42+r*64,960,42+r*64,'#9698a055',1.1)
 for(let c0=0;c0<7;c0++)line(520+c0*68,0,520+c0*68,364,'#9698a055',1.1)
 // Floor perspective seams
 for(let t=0;t<8;t++)line(120+t*115,364,40+t*140,540,'#1d1a1733',1.1)
 // Dark gap behind fridge & the audacious lobster creeping out!
 const peek=ease(phase(.15,1.55))
 drawLobster(446+peek*138,386+sin(time*8)*3,2.35,-1,0)
 // Second smaller lobster peeking antennae from higher gap
 drawLobster(418+peek*62,316,1.45,-1,2.2)
 c.restore()
}else{
 // ACT 2 & 3 (1.75s - 6.0s): Full-bleed Manhattan kitchen slapstick — Annie flashing 35mm camera & jumping, Alvy wrestling boiling pot & runaway lobsters + New Yorker caption!
 const t2=time-1.75
 const driftX=sin(time*.85)*8,driftY=cos(time*.7)*4
 const pull2=1.06-sm(1.75,3.4)*.07
 // Two crisp 35mm camera flash pops from Annie (at 2.35s and 3.05s)
 const camFlash=Math.exp(-Math.pow((time-2.38)/.09,2))+Math.exp(-Math.pow((time-3.08)/.09,2))
 // Annie jumps when lobster scuttles right up to her boot at 3.55s!
 const annieJump=Math.exp(-Math.pow((time-3.68)/.24,2))*44

 c.save();c.translate(480+driftX,262+driftY);c.scale(pull2,pull2);c.translate(-480,-262)

 // Loose pale watercolor washes over kitchen interior (pooled edges, fading to white paper at outer edges!)
 wash('M102 328H862V438H102Z','#e2cca0',.36)
 wash('M118 88H248V358H118Z','#9698a0',.28)
 wash('M642 74H814V218H642Z','#78a0be',.36)
 wash('M278 242H636V356H278Z','#e2cca0',.24)
 wash('M686 242H838V358H686Z','#9698a0',.24)

 // Kitchen Refrigerator on left (overlapping nib-pen corners!)
 nibBox(120,86,126,272,6,2.1);line(116,184,250,184,'#1d1a17',1.8)
 line(228,118,228,162,'#1d1a17',3.4);line(228,208,228,262,'#1d1a17',3.4)
 // Wall cabinets & open shelves with plates/cups
 nibBox(292,76,278,86,5,1.7);line(384,74,384,164,'#1d1a17',1.4);line(476,74,476,164,'#1d1a17',1.4)
 // Manhattan apartment window with sea-blue skyline wash (#78A0BE)
 nibBox(644,74,170,144,6,1.9);line(729,70,729,222,'#1d1a17',1.4);line(640,146,818,146,'#1d1a17',1.4)
 path('M662 218V154H688V218M698 218V124H726V218M738 218V142H768V218M776 218V166H802V218','#56748a88',1.5)
 // Kitchen counter, stove & steaming boiling lobster pot!
 nibBox(278,242,356,114,6,1.9)
 nibBox(688,242,148,114,6,1.9)
 // Boiling stockpot on stove with rising curly steam
 wash('M720 194H804V242H720Z','#9698a0',.45);nibBox(720,194,84,48,4,1.9)
 for(let s=0;s<4;s++){
  const sy=186-((time*26+s*18)%48)
  path(`M${736+s*18} ${sy}Q${728+s*18+sin(time*4+s)*4} ${sy-14} ${740+s*18} ${sy-28}`,'#7a7d8499',1.5)
 }
 // Perspective kitchen floor linoleum lines
 for(let f=0;f<8;f++)line(120+f*104,356,74+f*116,442,'#1d1a172e',1)

 // ALVY SINGER (right-center): tousled curly hair, thick glasses, corduroy jacket, nervously wielding a wooden spatula & pot lid!
 const alvyWob=sin(time*5.4)
 local(596,316,alvyWob*.025,()=>{
  // Sand corduroy trousers & jacket washes (#E2CCA0)
  wash('M-24 2L-30 88H-6L0 20L6 88H30L24 2Z','#9698a0',.38)
  wash('M-34-84Q0-96 34-84L38 4H-38Z','#e2cca0',.62)
  path('M-20 4L-28 88M14 4L24 88','#1d1a17',2.6)
  path('M-34-84Q0-96 34-84L36 4H-36Z','#1d1a17',2.1)
  path('M-10-82L0-36L10-82','#1d1a17',1.5)
  // Expressive Thurber/Sempé caricatured head with black-rimmed glasses & neurotic frown!
  dot(0,-112,21,'#fbf8f1');ring(0,-112,21,'#1d1a17',2.1)
  // Tousled messy hair scribbles
  path('M-22-122Q-14-146 6-140Q26-142 22-116Q8-132-22-122Z','#1d1a17',2.2)
  // Iconic Woody Allen thick-rimmed glasses
  ring(-8,-112,6.5,'#1d1a17',2.2);ring(9,-112,6.5,'#1d1a17',2.2);line(-1,-112,2,-112,'#1d1a17',2)
  dot(-9,-112,1.8,'#1d1a17');dot(8,-112,1.8,'#1d1a17')
  path('M-6-99Q2-104 9-98','#1d1a17',1.8)
  // Arms brandishing long wooden spatula & holding a lid like a shield!
  path(`M-28-68L-64-48L-94 ${-12+alvyWob*10}`,'#1d1a17',2.4)
  line(-84,-24+alvyWob*10,-138,44+alvyWob*12,'#8c6238',2.8)
  wash(`M-150 ${38+alvyWob*12}L-128 ${48+alvyWob*12}L-140 ${62+alvyWob*12}Z`,'#e2cca0',.7)
  path(`M-150 ${38+alvyWob*12}L-128 ${48+alvyWob*12}L-140 ${62+alvyWob*12}Z`,'#1d1a17',1.7)
  // Other hand gripping metallic pot lid
  path('M28-68L56-48L44-16','#1d1a17',2.4)
  wash('M24-30Q44-42 64-30Q44-18 24-30Z','#9698a0',.55);path('M24-30Q44-42 64-30Q44-18 24-30Z','#1d1a17',1.8)
 })

 // ANNIE HALL (left-center): Diane Keaton wide-brimmed hat, oversized white shirt, black vest, striped tie, holding 35mm camera flashing twice + jumping in glee!
 local(364,316-annieJump,-annieJump*.003+sin(time*3.2)*.015,()=>{
  // Baggy khaki trousers (#E2CCA0)
  wash('M-26 2L-34 88H-6L0 24L8 88H34L26 2Z','#e2cca0',.6)
  path('M-26 2L-34 88H-6L0 24L8 88H34L26 2Z','#1d1a17',2.1)
  // Loose white shirt, black waistcoat & rust-striped tie (#C45C32)
  path('M-28-84H28L26 2H-26Z','#fbf8f1');path('M-28-84H28L26 2H-26Z','#1d1a17',1.9)
  wash('M-20-82H20L18-16H-18Z','#9698a0',.75);path('M-20-82H20L18-16H-18Z','#1d1a17',1.8)
  wash('M-4-80H4L9-18L0-8L-9-18Z','#c45c32',.85);path('M-4-80H4L9-18L0-8L-9-18Z','#1d1a17',1.5)
  // Laughing expressive face & flowing hair
  dot(0,-110,19,'#fbf8f1');ring(0,-110,19,'#1d1a17',2.1)
  path('M-20-114Q-28-82-16-70M20-114Q28-82 16-72','#1d1a17',2.1)
  dot(-6,-112,2,'#1d1a17');dot(7,-112,2,'#1d1a17')
  // Big open laugh!
  path('M-8-102Q1-91 10-102Z','#1d1a17',1.8)
  // Iconic Annie Hall wide-brimmed slouch hat
  wash('M-46-122Q0-112 46-122L28-146Q0-154-28-146Z','#9698a0',.75)
  path('M-46-122Q0-112 46-122L28-146Q0-154-28-146Z','#1d1a17',2.1)
  // Hands holding 35mm SLR camera snapping Alvy!
  path('M-24-66L10-58M24-66L36-58','#1d1a17',2.2)
  box(14,-74,28,20,'#9698a0',2);nibBox(14,-74,28,20,2,1.8);dot(30,-64,6,'#1d1a17')
  // Camera flash star burst on beats!
  if(camFlash>.08){
   c.save();c.globalAlpha=clamp(camFlash)
   shade(38,-68,88,'#fff4b8cc')
   for(let r=0;r<10;r++){const a=r*pi/5;line(38,-68,38+cos(a)*(34+camFlash*28),-68+sin(a)*(34+camFlash*28),'#1d1a17',1.5)}
   c.restore()
  }
 })

 // Two runaway rust-red lobsters scuttling across the kitchen floor — one charging toward Annie's shoes!
 const lob1X=492-sm(1.8,3.65)*94+sin(time*4.2)*16
 drawLobster(lob1X,396+cos(time*7)*3,1.22,1,0)
 drawLobster(284+sm(1.8,5.6)*82,368+sin(time*5.5)*3,1.04,-1,1.7)

 // Subtle camera flash wash over the whole kitchen on Annie's two snapshots
 if(camFlash>.12){
  box(0,0,960,540,'rgba(255,253,245,'+(camFlash*.32).toFixed(2)+')')
 }
 c.restore()

 // Soft cold-press paper vignette fading cleanly to white at all 4 edges (full-bleed New Yorker aesthetic!)
 const fadeEdge=c.createRadialGradient(480,256,310,480,270,560)
 fadeEdge.addColorStop(0,'rgba(251,248,241,0)');fadeEdge.addColorStop(1,'rgba(255,254,250,0.88)')
 box(0,0,960,540,fadeEdge)

 // ACT 3 (3.4s - 6.0s): Classic New Yorker deadpan hand-lettered caption appearing letter-by-letter underneath (~1/24 frame height, super crisp!)
 const caption='“@{t1}”'
 const chars=Math.floor(clamp((time-3.35)/1.75)*caption.length)
 if(chars>0){
  const shown=caption.slice(0,chars)
  c.save()
  c.fillStyle='#181512';c.font='italic 700 24px "Songti SC","Georgia",serif';c.textAlign='center'
  c.fillText(shown,480,494)
  c.restore()
 }
}
```
