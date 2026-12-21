# Cutroom drawings · series-o-08

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O71 · Shakespeare in Love

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const pushIn=sm(0,2.2),midFocus=sm(1.9,3.8),settle=sm(3.8,5.6)
const camScale=.88+.28*pushIn+.12*midFocus-.18*settle
const camX=480-26*pushIn-18*midFocus+14*settle
const camY=270-12*pushIn+16*midFocus-6*settle
const flk=.92+.08*sin(time*7.4)+.04*cos(time*13.1)

// Warm rust-red damask tabletop with woven Elizabethan floral brocade
bg('#3f0d12')
box(-200,-200,1360,940,grad('#6b181f','#2b080c',540))
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-camX,-camY)

// Woven damask repeating motifs across the rust-red cloth
for(let r=-1;r<8;r++){
 for(let col=-1;col<13;col++){
  const dx=col*88+(r%2)*44,dy=r*82
  local(dx,dy,0,()=>{
   path('M0 -28Q18 -14 14 0Q18 14 0 28Q-18 14 -14 0Q-18 -14 0 -28Z','#871e2838')
   path('M0 -18Q9 -9 6 0Q9 9 0 18Q-9 9 -6 0Q-9 -9 0 -18Z','#520f1544')
   path('M-26 0Q-12 -10 0 0Q12 -10 26 0Q12 10 0 0Q-12 10 -26 0Z','#8f202a2e')
   dot(0,0,3.2,'#9c283238')
  })
 }
}
// Warm candlelit damask folds & soft amber pools
for(let f=0;f<5;f++){
 const fx=-40+f*250
 const fg=c.createLinearGradient(fx,0,fx+130,540)
 fg.addColorStop(0,'#1f060900');fg.addColorStop(.45,'#19050744');fg.addColorStop(.75,'#a8202c22');fg.addColorStop(1,'#1f060900')
 box(fx,-40,140,620,fg)
}
shade(390,248,380,'#d6b05c1c');shade(720,310,240,'#d6b05c14')

// Right-side folded vellum manuscript & wax seal on the damask desk
const msReveal=sm(.1,1.5),writeP=sm(.4,3.6)
local(756,334,.08,()=>{
 c.save();c.shadowColor='#160406aa';c.shadowBlur=26;c.shadowOffsetY=12
 path('M-112 -156L106 -164L118 148L-104 162Z','#eadcc0')
 c.restore()
 // Warm vellum tone variation & folded crease
 path('M-112 -156L106 -164L110 -12L-108 -4Z','#f2e7cf88')
 line(-108,-6,112,-14,'#a88a5e66',1.6)
 line(-108,-4,112,-12,'#fff8e888',1.2)
 // Fine red-brown ruled margins
 line(-84,-146,-78,148,'#8f382838',1)
 line(84,-152,90,142,'#8f382838',1)
 // Handwritten Elizabethan sonnet lines progressing with quill
 const lines=['Shall I compare thee','to a summers day?','Thou art more lovely','and more temperate:','Rough winds do shake','the darling buds','of May, and love','hath all too short']
 lines.forEach((ln,i)=>{
  const lp=clamp(writeP*lines.length-i)
  if(lp<=.02)return
  const ly=-122+i*28
  c.save();c.beginPath();c.rect(-82,ly-16,164*lp,24);c.clip()
  c.fillStyle='#4a2318';c.font='italic 500 13px Georgia,serif';c.textAlign='left'
  c.fillText(ln,-76,ly)
  c.restore()
 })
 // Crimson wax seal with rose stamp at bottom right of manuscript
 local(58,112,-.15,()=>{
  dot(2,4,22,'#24080a55');dot(0,0,21,'#8f1822');dot(-1,-1,16,'#a8202c')
  ring(0,0,15,'#6b1018',1.6);ring(0,0,11,'#d4444e44',1.2)
  flower(0,0,8,5,'#c93842','#78141c',.2)
 })
 // Antique inkwell & dipping goose-quill moving along active line
 const curIdx=Math.min(lines.length-1,Math.floor(writeP*lines.length))
 const curFrac=clamp(writeP*lines.length-curIdx)
 const qx=-74+curFrac*132*(writeP<.98?1:.85),qy=-118+curIdx*28
 local(qx+2,qy-1,-.36+.08*sin(time*9.2)*(writeP<.98?1:0),()=>{
  path('M0 0L6 -14Q38 -64 78 -116Q88 -110 74 -86Q52 -46 12 -10Z','#f6f2e8')
  path('M14 -24Q44 -64 76 -110','#c9b99c',1.3)
  for(let b=0;b<9;b++){const t0=b/9;line(10+t0*58,-14-t0*84,22+t0*58,-34-t0*78,'#b5a38588',.85)}
  path('M0 0L7 -12L2 -14Z','#3a1c14');line(0,0,76,-112,'#e8dcc4',1.6)
 })
})

// Helper: granular shell-gold bezel & burnished highlights (never flat yellow)
const shellGoldDots=(cx,cy,rx,ry,n,seed)=>{
 for(let i=0;i<n;i++){
  const a=rand(i*13+seed)*pi*2,rad=.94+.12*rand(i*17+seed)
  const gx=cx+rx*rad*cos(a),gy=cy+ry*rad*sin(a)
  dot(gx,gy,.7+rand(i*7)*.9,i%5===0?'#fff6d6':'#c4963e88')
 }
}

// Helper: Nicholas Hilliard eglantine white wild rose with lead-white edges & verdigris foliage
const wildRose=(x,y,sc,rot,bloom)=>{
 if(bloom<.03)return
 local(x,y,rot,()=>{
  c.scale(sc*bloom,sc*bloom)
  // Verdigris (#346C40) serrated rose leaves with red-brown veins
  for(const [lx,ly,la] of [[-18,12,-2.3],[20,10,-.7],[-6,-20,-1.6]]){
   local(lx,ly,la,()=>{
    path('M0 0Q10 -12 24 -2Q12 10 0 0Z','#346c40')
    path('M0 0Q10 -12 24 -2Q12 10 0 0Z','#5a281d',.8)
    line(2,-1,20,-2,'#1e4226',.8)
   })
  }
  // 5 cupped opaque lead-white petals with carmine shadow blush & fine hatching
  for(let p=0;p<5;p++){
   local(0,0,p*pi*2/5,()=>{
    path('M-4 -4Q-15 -14 -9 -24Q0 -28 9 -24Q15 -14 4 -4Z','#f6f2e8')
    path('M-5 -6Q0 -15 5 -6Q0 -3 -5 -6Z','#d68a8855')
    path('M-4 -4Q-15 -14 -9 -24Q0 -28 9 -24Q15 -14 4 -4Z','#7a3b2e',.85)
    // Fine Hilliard shadow hatching & lead-white lit dot
    line(-4,-10,-2,-18,'#9c594b44',.65);line(3,-10,2,-18,'#9c594b44',.65)
    dot(0,-23,1.5,'#ffffff')
   })
  }
  // Granular shell-gold stamen boss
  dot(0,0,5.5,'#a67828');dot(0,0,4.2,'#d6b05c')
  for(let s=0;s<8;s++){
   const sa=s*pi/4
   dot(cos(sa)*4.6,sin(sa)*4.6,1.1,'#fff2c2')
  }
 })
}

// Center-left Hero: Nicholas Hilliard Elizabethan Oval Locket Miniature
const locketPop=sm(.05,1.35)
local(418,268,.02*sin(time*.8),()=>{
 const sc=.92+.08*locketPop
 c.scale(sc,sc)
 // Hanging silk ribbon & gilt bail ring at top of locket
 path('M-22 -246Q-48 -282 -82 -268Q-64 -244 -14 -226Z','#8a1822')
 path('M22 -246Q52 -280 86 -264Q66 -242 14 -226Z','#a8202c')
 ring(0,-224,18,'#9e762c',5.5);ring(0,-224,18,'#e8c978',2.4)
 path('M-44 -198Q-14 -224 0 -202Q14 -224 44 -198Q18 -188 0 -196Q-18 -188 -44 -198Z','#c4963e')
 path('M-44 -198Q-14 -224 0 -202Q14 -224 44 -198','#fff1bc',1.2)

 // Deep cast shadow on rust-red damask
 c.save();c.shadowColor='#160306cc';c.shadowBlur=32;c.shadowOffsetX=10;c.shadowOffsetY=16
 c.beginPath();c.ellipse(0,0,174,208,0,0,pi*2);c.fillStyle='#8c6522';c.fill()
 c.restore()

 // Multi-stepped shell-gold bezel rim (granular flecks + enamel fillet + pearl beads)
 c.beginPath();c.ellipse(0,0,170,204,0,0,pi*2);c.fillStyle='#b88b35';c.fill()
 c.beginPath();c.ellipse(0,0,164,198,0,0,pi*2);c.fillStyle='#d6b05c';c.fill()
 shellGoldDots(0,0,164,198,160,11)
 // Carmine enamel inner collar & 40 miniature seed pearls
 c.beginPath();c.ellipse(0,0,155,189,0,0,pi*2);c.fillStyle='#781820';c.fill()
 for(let i=0;i<40;i++){
  const a=i*pi*2/40
  const px=159*cos(a),py=193*sin(a)
  dot(px+.8,py+1,3.3,'#4a1414')
  dot(px,py,3.1,'#f2ead8')
  dot(px-1,py-1,1.2,'#ffffff')
 }

 // Clipped oval interior: opaque ultramarine gouache (#203E92) on warm vellum
 c.save()
 c.beginPath();c.ellipse(0,0,146,180,0,0,pi*2);c.clip()
 box(-160,-195,320,390,'#203e92')
 // Granular lapis lazuli pigment texture (flat opaque watercolour, no airbrush)
 for(let k=0;k<420;k++){
  const lx=(rand(k*7)-.5)*300,ly=(rand(k*11)-.5)*368
  box(lx,ly,2+rand(k)*2.5,1.5,k%3?'#18307544':'#2f52ad38')
 }
 // Subtle flat architectural colour bands behind lower rose hedge (Hilliard style)
 box(-150,112,300,80,'#1b347a')
 box(-150,144,300,48,'#26483055')

 // Arcing gold Roman capitals motto along the upper oval rim
 const motto='AMOR · VINCIT · OMNIA · 1593'
 const mProg=sm(.35,2.35)
 for(let i=0;i<motto.length;i++){
  const chVis=clamp(mProg*motto.length-i)
  if(chVis<.05)continue
  const ang=-pi*.82+i*(pi*.64/(motto.length-1))
  local(126*cos(ang),156*sin(ang),ang+pi/2,()=>{
   c.save();c.globalAlpha=chVis
   text(motto[i],.7,1,11.5,'#5e3e12','Georgia',700)
   text(motto[i],0,0,11.5,'#e8c76b','Georgia',700)
   if((i+Math.floor(time*6))%7===0)dot(0,-3,1.2,'#fff9df')
   c.restore()
  })
 }

 // Background thorny eglantine rose briar trellis filling behind the poet
 const briarP=sm(.75,3.2)
 const sw=.016*sin(time*1.5)
 c.save();c.globalAlpha=clamp(briarP*1.2)
 local(0,0,sw*.6,()=>{
  path('M-138 148Q-108 42 -128 -68Q-102 -124 -52 -148','#346c40',3.2)
  path('M136 154Q102 36 126 -72Q98 -126 48 -146','#346c40',3.2)
  path('M-118 24Q-42 -18 112 36','#285432',2.4)
  path('M-126 -42Q-58 -84 122 -52','#285432',2.2)
  // Small thorns along briar vines
  for(const [tx,ty] of [[-116,44],[-122,-32],[112,38],[118,-48],[-68,-112],[72,-108]]){
   path(`M${tx} ${ty}L${tx+6} ${ty-5}L${tx+2} ${ty+3}Z`,'#5e291d')
  }
 })
 c.restore()
 // Background flowering white wild roses tucked inside the ultramarine oval
 const innerRoses=[[-104,-66,.78,.2],[-112,28,.85,-.3],[104,-64,.8,-.2],[112,24,.88,.25],[-76,-122,.64,.5],[78,-120,.66,-.4],[-88,108,.75,.15],[92,102,.78,-.25]]
 innerRoses.forEach(([rx,ry,rs,rr],i)=>{
  wildRose(rx+sin(time*1.4+i)*1.8,ry+cos(time*1.2+i)*1.4,rs,rr+sw*1.8,clamp(briarP*1.5-i*.09))
 })

 // Elizabethan Playwright Portrait (Nicholas Hilliard limning method: flat vellum + fine shadow hatching + lead-white dots)
 const figP=sm(.12,1.45)
 c.save();c.globalAlpha=figP
 local(0,18,sw,()=>{
  // Crimson-lined dark velvet doublet with diagonal shell-gold brocade stripes
  path('M-124 176Q-108 68 -36 52H36Q108 68 124 176Z','#24171c')
  path('M-124 176Q-108 68 -36 52H36Q108 68 124 176Z','#5e271c',1.4)
  // Slashed carmine sleeves peeking through dark doublet
  path('M-104 166Q-88 104 -54 76L-44 166Z','#7d1a24')
  path('M104 166Q88 104 54 76L44 166Z','#7d1a24')
  // Shell-gold braid & buttons down center placket
  path('M-52 68L-30 168M52 68L30 168M-18 60L-12 168M18 60L12 168','#d6b05c',2)
  for(let b=0;b<6;b++){
   dot(0,74+b*16,3.2,'#d6b05c');dot(-.8,73+b*16,1.1,'#fff7d6')
  }

  // Starched pleated Elizabethan figure-eight lace ruff collar (lead white #F6F2E8 + fine shadow hatching)
  for(let i=-7;i<=7;i++){
   const rx=i*11.2,ry=48+Math.abs(i)*2.1
   c.beginPath();c.ellipse(rx,ry,13.5,18.5,i*.13,0,pi*2)
   c.fillStyle=i%2?'#f6f2e8':'#e6decb';c.fill()
   c.strokeStyle='#7a4434';c.lineWidth=.95;c.stroke()
   // Fine shadow hatching inside ruff folds & lead-white lace edge dots
   line(rx-4,ry-6,rx-2,ry+8,'#8f625455',.75)
   dot(rx,ry-15,1.2,'#ffffff')
  }

  // Neck & warm vellum face with red-brown Hilliard contour + fine cheek hatching
  box(-16,12,32,40,'#e8cbb0',11)
  c.beginPath();c.ellipse(0,-30,40,54,0,0,pi*2)
  c.fillStyle='#f3dcc5';c.fill()
  c.strokeStyle='#6e3426';c.lineWidth=1.15;c.stroke()
  // Fine limning hatching along shadow side (right cheek & under jaw)
  for(let h=0;h<12;h++){
   line(16+h*1.8,-44+h*4.6,28+h*1.1,-34+h*4.4,'#8f4c3a44',.7)
  }
  // Carmine rose blush on cheeks
  dot(-18,-18,9,'#c86d6428');dot(16,-18,9,'#c86d6424')
  // Auburn wavy Elizabethan hair & neat pointed beard/moustache
  path('M-42 -30Q-50 -86 0 -92Q50 -86 42 -30Q32 -60 12 -64Q-6 -70 -26 -58Q-38 -48 -42 -30Z','#5c2b1c')
  path('M-42 -30Q-50 -86 0 -92Q50 -86 42 -30','#38160e',1.2)
  // Fine auburn hair strands & gold ear hoop
  for(let s=-3;s<=3;s++)path(`M${s*9} -86Q${s*12} -74 ${s*11} -64`,'#85442e88',.85)
  ring(-41,-15,4.2,'#d6b05c',1.7);dot(-42,-17,1.1,'#fff7d4')
  // Eyes, brows, nose, carmine lips, small Elizabethan beard
  path('M-24 -42Q-15 -47 -6 -42M6 -42Q15 -47 24 -42','#4a2216',1.5)
  c.beginPath();c.ellipse(-15,-34,6,3.4,0,0,pi*2);c.fillStyle='#f6f2e8';c.fill()
  c.beginPath();c.ellipse(15,-34,6,3.4,0,0,pi*2);c.fillStyle='#f6f2e8';c.fill()
  dot(-15,-34,2.8,'#2b1814');dot(15,-34,2.8,'#2b1814')
  dot(-16,-35,1,'#ffffff');dot(14,-35,1,'#ffffff')
  path('M0 -34L-3 -14L4 -12','#9c5944',1.2)
  path('M-12 -1Q0 -5 12 -1Q0 6 -12 -1Z','#a83638')
  path('M-16 -6Q0 -10 16 -6','#5c2b1c',1.5)
  path('M-10 10Q0 22 10 10Q0 16 -10 10Z','#5c2b1c')

  // Raised hand holding a white rose & quill gesture inside the miniature
  const handLift=sin(time*1.8)*3
  local(58,92+handLift,-.18+.06*sin(time*2),()=>{
   path('M-12 24Q-4 4 10 -12Q18 -8 12 8L4 28Z','#f0d4b8')
   path('M-12 24Q-4 4 10 -12','#6e3426',1)
   // Long white rose stem held up
   path('M6 -8Q14 -36 18 -64','#346c40',2.2)
   wildRose(19,-68,.72,.2,sm(1.3,2.7))
  })
 })
 c.restore()
 c.restore() // end oval clip

 // Crisp inner burnished gold rim & traveling specular glint across bezel
 c.beginPath();c.ellipse(0,0,146,180,0,0,pi*2);c.strokeStyle='#d6b05c';c.lineWidth=2.6;c.stroke()
 const glintA=-pi*.6+u*pi*2.4
 const gx=162*cos(glintA),gy=196*sin(glintA)
 shade(gx,gy,34,'#fff4c288');dot(gx,gy,3.4,'#ffffff')

 // Exterior lush eglantine rose wreath blooming around the gold locket on the damask
 const wreathP=sm(1.6,4.2)
 ;[[-174,-108,1.02,-.25],[-196,18,1.12,.1],[-156,138,.98,-.2],[168,-112,.96,.3],[192,24,1.08,-.15],[152,140,1.02,.25]].forEach(([rx,ry,rs,rr],i)=>{
  const f=clamp(wreathP*1.45-i*.11)
  wildRose(rx+sin(time*1.3+i)*2.4,ry+cos(time*1.1+i)*1.8,rs,rr+sin(time+i)*.07,f)
 })
})

// Floating lead-white rose petals drifting gently across the candlelit damask
const petalP=sm(2.4,4.2)
if(petalP>.02){
 for(let i=0;i<16;i++){
  const px=(rand(i*17)*960+time*24+sin(time*1.3+i)*18)%960
  const py=(rand(i*29)*540+time*18+cos(time+i)*10)%540
  c.save();c.globalAlpha=petalP*(.45+.4*rand(i*5))
  local(px,py,time*.8+i,()=>{
   path('M-8 0Q-2 -7 8 0Q2 6 -8 0Z','#f6f2e8')
   path('M-8 0Q-2 -7 8 0','#a8202c44',.7)
  })
  c.restore()
 }
}
c.restore() // end camera

// Warm Elizabethan vellum candle vignette & subtle linen grain
const vig=c.createRadialGradient(460,260,220,480,270,560)
vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#14040688')
box(-40,-40,1040,620,vig)
noise(1800,'#f6e7c810')
```

### O72 · American Beauty

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const cutT=2.92

if(time<cutT){
 // REGISTER 1: Conrad L. Hall dead-on symmetrical sunlit suburban frame
 const push=sm(0,2.85)
 const camS=1+.44*push
 const camY=270-18*push
 c.save()
 c.translate(480,270);c.scale(camS,camS);c.translate(-480,-camY)

 // Bright daylight warm blue sky with soft cumulus clouds
 bg(grad('#4a9bd4','#b4e0f5',310))
 for(let i=0;i<6;i++){
  const cx=(110+i*185+time*8)%1100-70,cy=58+rand(i*7)*68
  dot(cx,cy,38,'#fffdf8cc');dot(cx+28,cy+6,30,'#fffdf8cc');dot(cx-26,cy+8,26,'#fffdf8bb')
 }

 // Background dense orange-red autumn maple trees & saturated green canopies
 const drawTree=(tx,ty,r,c1,c2,c3)=>{
  box(tx-9,ty+10,18,124,'#4f3424')
  for(let k=0;k<18;k++){
   const ang=rand(k*13+tx)*pi*2,d=rand(k*19+ty)*r*.85
   const lr=r*(.26+.24*rand(k*7))
   dot(tx+cos(ang)*d,ty+sin(ang)*d*.78,lr,k%3===0?c3:k%2?c2:c1)
  }
 }
 drawTree(86,192,92,'#c94b20','#e37e2b','#f2ab42')
 drawTree(874,192,92,'#c94b20','#e37e2b','#f2ab42')
 drawTree(182,168,78,'#2c5d2c','#3e7a39','#569649')
 drawTree(778,168,78,'#2c5d2c','#3e7a39','#569649')

 // Sunlit manicured green lawn & symmetrical concrete front walkway
 box(-60,326,1080,240,grad('#4b8c3f','#366b2d',240))
 // Subtle mowing stripes
 for(let s=0;s<14;s++)if(s%2)box(-40+s*78,326,39,240,'#5ba34c28')
 path('M434 326H526L584 560H376Z','#dfd8c8')
 path('M434 326H526L584 560H376Z','#b8b09e',1.8)
 for(let j=1;j<6;j++){
  const py=326+j*44,w=46+j*11
  line(480-w,py,480+w,py,'#ada49288',1.4)
 }

 // Dead-on symmetrical white clapboard colonial Burnham house
 c.save();c.shadowColor='#162b1c55';c.shadowBlur=26;c.shadowOffsetY=10
 box(228,118,504,212,'#f7f3ea')
 c.restore()
 // Soft sunlit 2-tone wall modeling & clapboard siding lines
 box(228,118,504,22,'#dfd8c8')
 for(let y=126;y<328;y+=10)line(228,y,732,y,'#d4ccbc',1)
 // Steep charcoal shingle roof with crisp white cornice trim & twin chimneys
 box(276,46,34,64,'#8f4538');box(650,46,34,64,'#8f4538')
 path('M192 124L480 28L768 124Z','#2e333b')
 path('M192 124L480 28L768 124Z','#1e2228',2)
 line(188,124,480,26,'#f7f3ea',5);line(480,26,772,124,'#f7f3ea',5)
 // Attic semicircular fanlight window
 c.beginPath();c.arc(480,104,24,pi,0);c.fillStyle='#1d2c3b';c.fill()
 c.beginPath();c.arc(480,104,24,pi,0);c.strokeStyle='#f7f3ea';c.lineWidth=3.5;c.stroke()

 // Symmetrical shuttered windows (2 upper, 2 lower) with warm sky reflection
 for(const wx of [276,620]){
  for(const wy of [150,238]){
   box(wx-18,wy,16,60,'#1e2936');box(wx+66,wy,16,60,'#1e2936')
   for(let sl=wy+6;sl<wy+58;sl+=6){line(wx-16,sl,wx-4,sl,'#2e3e52',1.2);line(wx+68,sl,wx+80,sl,'#2e3e52',1.2)}
   box(wx-2,wy-3,68,66,'#f7f3ea')
   box(wx+2,wy+2,60,56,'#263c52')
   box(wx+5,wy+5,54,50,grad('#7cb4d6','#375978',50))
   line(wx+32,wy,wx+32,wy+60,'#f7f3ea',3);line(wx,wy+30,wx+64,wy+30,'#f7f3ea',3)
  }
 }

 // Iconic centered crimson front door (#C3141F) with white fluted pilasters & pediment
 box(426,204,108,126,'#ebe4d6')
 path('M414 206L480 166L546 206Z','#f7f3ea')
 path('M426 204L480 174L534 204Z','#e0d8c8')
 box(430,206,12,124,'#f7f3ea');box(518,206,12,124,'#f7f3ea')
 box(446,216,68,114,'#c3141f')
 box(454,224,52,44,'#a80f19');frameBox(454,224,52,44,'#e0364155',1.5)
 box(454,276,52,44,'#a80f19');frameBox(454,276,52,44,'#e0364155',1.5)
 dot(504,272,3.4,'#e8c264')
 // Two concrete porch steps
 box(420,326,120,8,'#e5dfd2');box(412,334,136,8,'#d4cdbe')

 // Dense manicured shrubs & blooming red rose bushes flanking the white picket fence
 for(let i=0;i<12;i++){
  if(i===5||i===6)continue
  const bx=38+i*80
  for(let k=0;k<7;k++)dot(bx+(rand(i*13+k)-.5)*46,336+(rand(i*17+k)-.5)*24,18+rand(k)*14,k%2?'#265426':'#357033')
  flower(bx-10,326,11,6,'#c3141f','#6e0810',i+u)
  flower(bx+14,340,9,6,'#de212e','#6e0810',-i-u)
  flower(bx+2,316,8,6,'#c3141f','#6e0810',i*2)
 }
 // Symmetrical white picket fence with central opening
 box(-20,368,430,6,'#f4f0e6');box(550,368,430,6,'#f4f0e6')
 box(-20,398,430,6,'#ebe6da');box(550,398,430,6,'#ebe6da')
 for(let x=8;x<960;x+=24){
  if(x>412&&x<548)continue
  path(`M${x} 418V358L${x+6} 348L${x+12} 358V418Z`,'#f7f3ea')
  line(x+12,358,x+12,418,'#c9c2b2',1)
 }

 // Centered protagonist in crisp white shirt & burgundy-striped navy tie holding a long-stemmed red rose
 const figBob=sin(time*2.6)*1.5
 local(480,432+figBob,0,()=>{
  // Ground contact shadow
  c.beginPath();c.ellipse(0,66,34,9,0,0,pi*2);c.fillStyle='#1d331d55';c.fill()
  // Charcoal trousers & shoes
  box(-20,16,17,50,'#2e333b',4);box(3,16,17,50,'#262b33',4)
  box(-22,60,20,8,'#1a1a1d',3);box(2,60,20,8,'#1a1a1d',3)
  // Crisp sunlit white button-down shirt with 2-tone shading
  path('M-32 -44Q-36 10 -24 22H24Q36 10 32 -44Q18 -54 0 -54Q-18 -54 -32 -44Z','#f7f4ec')
  path('M8 -52Q24 -48 32 -44Q36 10 24 22H6Z','#e3ded2')
  // Shirt collar & navy/burgundy striped tie
  path('M-16 -52L0 -36L16 -52L8 -56H-8Z','#ffffff')
  path('M-5 -42L5 -42L8 12L0 20L-8 12Z','#1d2a42')
  for(let st=0;st<5;st++)line(-5,-32+st*10,5,-28+st*10,'#9e1824',2.2)
  // Head & neatly parted suburban hair
  box(-8,-64,16,16,'#e3b898',5)
  c.beginPath();c.ellipse(0,-82,20,24,0,0,pi*2);c.fillStyle='#ecc2a2';c.fill()
  path('M-21 -84Q-22 -108 0 -110Q22 -108 21 -84Q10 -96 -6 -94Q-16 -92 -21 -84Z','#5e3f2c')
  dot(-7,-84,2.2,'#241a16');dot(7,-84,2.2,'#241a16')
  path('M-6 -70Q0 -67 6 -70','#9c594c',1.4)
  // Left arm hanging, right arm extending forward holding single long-stemmed red rose
  path('M-30 -40Q-40 -10 -34 14L-22 14Q-24 -8 -20 -34Z','#f2eee4')
  path('M28 -38Q48 -24 62 -32L66 -20Q48 -8 24 -22Z','#f7f4ec')
  dot(64,-26,7,'#ecc2a2')
  // Long-stemmed red rose held upright
  path('M64 -24Q72 -62 78 -98','#285c28',2.8)
  path('M69 -52Q82 -58 84 -48Q74 -44 69 -52Z','#347534')
  flower(79,-102,16,7,'#c3141f','#6e0810',sin(time*2)*.15)
  dot(77,-105,5,'#e62938')
 })
 c.restore() // end house camera

 // Warm sunlit grade + gentle vignette
 shade(480,140,420,'#fff2cc1a')

 // Transition: Curled crimson rose petals (~1/60 frame width) thickening into a full lens blizzard hiding the cut!
 const storm=sm(1.35,2.88)
 const pCount=Math.floor(24+storm*240)
 for(let i=0;i<pCount;i++){
  const sp=1.2+rand(i*11)*1.8
  const px=(rand(i*5)*1120+time*140*sp*(.4+storm*1.6))%1120-80
  const py=(rand(i*9)*640+time*95*sp*(.5+storm*1.4))%640-50
  const sz=(.75+rand(i*13)*.85)*(1+storm*(i>120?2.1:.9))
  local(px,py,time*3.2+i*1.7,()=>{
   c.scale(sz,sz)
   path('M-9 0Q-2 -8 9 -2Q6 7 -9 0Z',i%3===0?'#e02232':i%2?'#c3141f':'#940b15')
   path('M-5 -2Q2 -5 6 -2','#ff667455',1)
  })
 }
 // Dense rose-petal flash peak right across cutT
 const peak=sm(2.55,2.92)
 if(peak>.01){
  c.save();c.globalAlpha=peak*.92
  for(let k=0;k<48;k++){
   const kx=rand(k*31+7)*960,ky=rand(k*47+3)*540
   local(kx,ky,k*1.1+time*4,()=>{
    path('M-44 -14Q0 -46 46 -8Q14 42 -44 -14Z',k%2?'#b5101b':'#d91c2b')
   })
  }
  c.restore()
 }
}else{
 // REGISTER 2: Ricky's 1990s MiniDV Home Video — translucent plastic bag dancing by red brick wall
 const dt=time-cutT // 0 .. 3.08s
 const panX=-32+sm(2.92,5.8)*76+sin(dt*1.9)*9
 const panY=cos(dt*2.4)*6
 const dvZoom=1.04+sm(2.92,5.9)*.18
 const expPulse=.92+.11*sin(dt*2.1)+.05*cos(dt*5.3) // breathing auto-exposure

 // Soft greenish-shadow DV ground
 bg('#181f1b')
 c.save()
 c.translate(480,270);c.scale(dvZoom,dvZoom);c.translate(-480-panX,-270-panY)

 // Overcast pale-grey autumn sky sliver at top left
 box(-120,-80,1200,90,'#6e7874')

 // Weathered red-brick wall with soft DV softness & greenish shadow falloff
 box(-120,0,1200,404,'#4f3632')
 for(let r=0;r<17;r++){
  const by=r*24
  line(-120,by,1080,by,'#241a18',2.2)
  for(let col=-2;col<17;col++){
   const bx=col*72+(r%2)*36
   const n=rand(r*29+col*7)
   const bcol=n>.7?'#63433b':n>.38?'#543934':'#422d29'
   box(bx+2,by+2,68,20,bcol)
   // Vertical mortar joint
   line(bx,by,bx,by+24,'#241a18',2)
  }
 }
 // Damp dark water staining near base of brick wall & brick cornice ledge
 box(-120,384,1200,22,'#262421')
 box(-120,402,1200,190,grad('#323733','#1a1f1c',190))
 for(let s=0;s<9;s++)line(-80+s*140,402,-140+s*140,580,'#1b211d88',2)

 // Swirling dry autumn leaves along the concrete pavement & caught in wind eddy
 for(let i=0;i<48;i++){
  const swirl=dt*2.3+i*.75
  const lx=(rand(i*13)*1020+sin(swirl)*110+dt*84)%1040-40
  const lift=Math.max(0,sin(dt*2.8+i*1.9))*145*(i%3===0?1:.42)
  const ly=396+rand(i*19)*114-lift
  local(lx,ly,dt*4.8+i,()=>{
   path('M-9 0Q0 -7 10 0Q2 7 -9 0Z',i%3===0?'#b5723acc':i%2?'#945b2ecc':'#704424bb')
  })
 }

 // Iconic translucent white grocery plastic bag dancing in turbulent wind eddies
 const bx=330+sin(dt*1.45)*165+cos(dt*2.9)*34+dt*88
 const by=276-sin(dt*1.65)*88+cos(dt*3.1)*24
 const bagTilt=sin(dt*2.3)*.62+cos(dt*3.7)*.18
 const billow=.92+.18*sin(dt*3.7)
 // Soft shadow of the bag projected onto the red brick wall behind it
 local(bx+24,by+18,bagTilt*.8,()=>{
  c.scale(billow,1/billow)
  path('M-46 -42Q-52 -74 -30 -80Q-18 -60 -22 -36H22Q18 -64 34 -78Q56 -68 44 -40L58 34Q22 60 -6 48Q-38 62 -56 32Z','#140d0c38')
 })
 // Translucent billowing white plastic bag (two-layer opacity + crinkled specular ridges)
 local(bx,by,bagTilt,()=>{
  c.scale(billow,1/billow)
  // Back membrane
  c.save();c.globalAlpha=.46
  path('M-50 -44Q-64 -82 -36 -92Q-18 -70 -24 -40H24Q20 -72 40 -88Q66 -76 50 -42L68 40Q28 70 -10 56Q-46 72 -66 36Z','#cddbd6')
  c.restore()
  // Front billowing pouch
  c.save();c.globalAlpha=.68
  path('M-46 -40Q-56 -74 -32 -84Q-16 -64 -20 -36H20Q18 -66 36 -80Q58 -70 46 -38L60 36Q22 62 -8 48Q-42 64 -58 32Z','#eaf2ef')
  // Wind-inflated bright highlights & soft folds
  path('M-36 -28Q-2 10 40 -22L48 26Q8 46 -42 22Z','#ffffff88')
  path('M-22 -34Q-14 10 -30 38M14 -32Q26 6 8 42M-42 4Q0 24 44 2','#9eb0aa88',1.6)
  // Translucent red/blue faint grocery print smear on bag side
  path('M-16 -4Q0 -10 18 -2Q6 8 -14 6Z','#c94a4a33')
  // Crisp highlight rim catching overcast autumn light
  path('M-46 -40Q-56 -74 -32 -84Q-16 -64 -20 -36H20Q18 -66 36 -80Q58 -70 46 -38','#ffffffbb',1.3)
  c.restore()
 })
 c.restore() // end DV camera

 // Residual crimson rose petals clearing away right after cutT (0..0.45s of DV shot)
 const afterPetal=1-sm(cutT,cutT+.48)
 if(afterPetal>.02){
  c.save();c.globalAlpha=afterPetal*.88
  for(let k=0;k<36;k++){
   const kx=(rand(k*31+7)*960+dt*420)%1060-50,ky=rand(k*47+3)*540
   local(kx,ky,k+dt*6,()=>path('M-34 -12Q0 -36 36 -6Q10 30 -34 -12Z','#c3141f'))
  }
  c.restore()
 }

 // 1990s MiniDV Artifacts: breathing auto-exposure, greenish shadow cast, chroma bleed, macroblocks, interlace
 box(-20,-20,1000,580,`rgba(28,46,34,${(.16*(1.2-expPulse)).toFixed(3)})`)
 // Subtle DV compression macroblocks flickering occasionally
 for(let m=0;m<18;m++){
  const mx=Math.floor(rand(m*19+Math.floor(time*12))*60)*16
  const my=Math.floor(rand(m*23+Math.floor(time*12))*34)*16
  box(mx,my,16,16,m%2?'#324a3e16':'#ffffff0d')
 }
 // Horizontal interlace scanlines
 for(let y=0;y<540;y+=3)line(0,y,960,y,'#00000038',1.2)
 // Viewfinder corner brackets & authentic non-branded 1998 DV OSD
 ;[[46,42,1,1],[914,42,-1,1],[46,498,1,-1],[914,498,-1,-1]].forEach(([vx,vy,dx,dy])=>{
  line(vx,vy,vx+dx*34,vy,'#eef5efcc',2.4);line(vx,vy,vx,vy+dy*26,'#eef5efcc',2.4)
 })
 // Center crosshair reticle
 line(468,270,492,270,'#eef5ef66',1.4);line(480,258,480,282,'#eef5ef66',1.4)
 // Blinking REC lamp & SP 16BIT indicator (with faint chroma bleed ghost)
 if(Math.floor(time*2.2)%2===0){
  dot(88,80,10,'#ff282866');dot(86,80,8.5,'#eb2227')
 }
 text('REC',142,88,24,'#ff383844','Menlo',700);text('REC',140,88,24,'#f0f7f0ee','Menlo',700)
 text('SP  16BIT',814,88,19,'#f0f7f0cc','Menlo',600)
 // Battery meter & date/timecode (OCT. 17 1998 / 12:07:33)
 frameBox(72,448,50,22,'#eef5efcc',2);box(122,454,5,10,'#eef5efcc');box(76,452,32,14,'#7ae090cc')
 const sec=33+Math.floor(dt),fr=String(frame%30).padStart(2,'0')
 text('OCT. 17 1998',232,468,19,'#f0f7f0cc','Menlo',600)
 text(`12:07:${String(sec).padStart(2,'0')}:${fr}`,780,468,22,'#f0f7f0ee','Menlo',700)
 noise(3200,'#d9ede01c')
}
```

### O73 · Gladiator

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const buildArena=sm(0,2.1),buildHero=sm(1.55,3.55),glintPhase=sm(3.3,5.8)
const camScale=1.08-.1*sm(0,2.3)+.08*sm(3.5,5.8)
const camX=480+sin(time*.6)*8,camY=270-6*sm(0,2.2)+4*sm(3.5,5.8)

// Deep aged mortar grout bed (#261E18) — dark 1-2px seams between every stone tessera
bg('#241c16')
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-camX,-camY)

// Sweeping diagonal sun-glint band for gold-leaf glass tesserae
const beamX=80+u*880
const isGlint=(x,y)=>Math.abs((x-beamX)*.85+(y-240)*.42)<74

// Helper: hand-cut irregular Roman stone/glass tessera lit from upper-left
const tess=(x,y,sz,col,ang=0,gold=false,seed=0)=>{
 const jx=(rand(seed*13+.1)-.5)*1.1,jy=(rand(seed*17+.2)-.5)*1.1
 const a=ang+(rand(seed*19+.3)-.5)*.14
 const w=sz*(.88+.2*rand(seed*7)),h=sz*(.88+.2*rand(seed*11))
 const litGold=gold&&isGlint(x,y)
 local(x+jx,y+jy,a,()=>{
  // Lower-right mortar shadow + stone body + upper-left lit bevel
  box(-w/2+.8,-h/2+.9,w,h,'#18120e',.7)
  box(-w/2,-h/2,w,h,litGold?'#fff1b5':col,.7)
  line(-w/2+.5,-h/2+.5,w/2-.5,-h/2+.5,litGold?'#ffffff':'#ffffff2e',.85)
  line(-w/2+.5,-h/2+.5,-w/2+.5,h/2-.5,litGold?'#ffffff':'#ffffff24',.85)
 })
}

// Outer Roman Greek-key / geometric stone meander border (always anchors the mosaic floor)
const bSz=10
for(let x=14;x<=946;x+=bSz){
 for(let r=0;r<3;r++){
  const idx=Math.floor(x/bSz)
  const colTop=r===1?(idx%3===0?'#8e3c2b':idx%3===1?'#e9ddc4':'#2b221c'):(idx%2?'#d6c4a3':'#5b4332')
  tess(x,14+r*bSz,8.5,colTop,0,false,x+r*99)
  tess(x,526-r*bSz,8.5,colTop,0,false,x+r*199)
 }
}
for(let y=44;y<=496;y+=bSz){
 for(let col=0;col<3;col++){
  const idx=Math.floor(y/bSz)
  const colSide=col===1?(idx%3===0?'#8e3c2b':idx%3===1?'#e9ddc4':'#2b221c'):(idx%2?'#d6c4a3':'#5b4332')
  tess(14+col*bSz,y,8.5,colSide,0,false,y+col*299)
  tess(946-col*bSz,y,8.5,colSide,0,false,y+col*399)
 }
}

// Flat underdrawing inside the mosaic frame (subtle warm plaster so assembling tiles feel grounded)
box(42,42,876,456,'#2d231b')

// 1. Sky & Upper Colosseum Amphitheater Wall in straight horizontal courses (pale grey-blue / cream / warm travertine)
const ts=9.2
for(let row=0;row<17;row++){
 const y=48+row*ts
 const rowVis=clamp(buildArena*2.2-row*.06)
 if(rowVis<.04)continue
 for(let col=0;col<94;col++){
  const x=48+col*ts
  const n=rand(row*131+col*17)
  const wallTop=98+Math.pow((x-480)/440,2)*24
  let tileCol
  if(y<wallTop){
   const sunDist=Math.hypot(x-730,y-74)
   if(sunDist<42)tileCol=n>.4?'#f2cb66':'#e2b24c'
   else tileCol=n>.62?'#b8c6cc':n>.3?'#cfd7d6':'#e3dfd2'
   tess(x,y,7.8,tileCol,0,sunDist<46,row*200+col)
  }else{
   const tier=Math.floor((y-wallTop)/34)
   const archSlot=((x-56)%48)
   const inArch=archSlot>10&&archSlot<38&&((y-wallTop)%34)>6
   if(inArch){
    const cheerWave=sm(2.1,3.7)*Math.sin(time*4.8+col*.35)
    const isSpec=((y-wallTop)%34)>(19-cheerWave*5)
    tileCol=isSpec?(n>.65?'#e4d2b0':n>.35?'#9e3a28':'#6e4e38'):'#221a15'
   }else{
    tileCol=tier%2?(n>.5?'#e8d9bc':'#d6c3a0'):(n>.5?'#f0e5ce':'#dfd0b2')
   }
   tess(x,y,7.9,tileCol,0,false,row*300+col)
  }
 }
}

// 2. Opus vermiculatum contour courses tracing the Colosseum top cornice & arch ribs
if(buildArena>.25){
 for(let i=0;i<90;i++){
  const x=54+i*9.5
  const y=98+Math.pow((x-480)/440,2)*24
  const a=Math.atan2(2*(x-480)/(440*440)*24,1)
  tess(x,y,8,'#2e231b',a,false,900+i)
  tess(x,y+34,7.6,'#5b4332',a,false,1100+i)
 }
}

// 3. Imperial Purple Box (#5E2854 — single purple glass accent!) on left tier + Commodus thumb-down gesture
const boxP=sm(.45,1.8)
if(boxP>.04){
 const bx0=68,by0=136
 for(let r=0;r<11;r++){
  for(let col=0;col<19;col++){
   const px=bx0+col*8.4,py=by0+r*8.4
   if(r<4||(r>=4&&(col<2||col>16))){
    const gcol=(r+col)%3===0?'#7c3870':(r===0?'#e8ba52':'#5e2854')
    tess(px,py,7.6,gcol,0,r===0,1500+r*30+col)
   }else if(r===9||r===10){
    tess(px,py,7.6,col%2?'#efe4cc':'#d4c29e',0,false,1700+r*30+col)
   }
  }
 }
 const thumbAng=sm(.8,2.1)*pi
 local(bx0+80,by0+54,thumbAng,()=>{
  for(let k=0;k<4;k++)tess(0,-k*6.8,6.6,'#efd5b6',0,false,1900+k)
  tess(-7,2,6.6,'#dbb892',0,false,1910);tess(7,2,6.6,'#dbb892',0,false,1911)
 })
}

// 4. Arena Sand Floor & Lower Elysium Golden Wheat Frieze (brighter warm marble sand so dark-outlined figures pop!)
for(let row=0;row<31;row++){
 const y=206+row*ts
 const arenaVis=clamp(buildArena*2.1-.32-row*.025)
 if(arenaVis<.04)continue
 const inWheat=y>416
 for(let col=0;col<94;col++){
  const x=48+col*ts
  const n=rand(row*97+col*31)
  if(inWheat){
   const sway=sin(time*2.2+col*.24)*(1.2+glintPhase*2.2)
   const stalk=(col%3===0)
   const wcol=stalk?(n>.4?'#f0c456':'#d69e38'):(n>.5?'#a87a2e':'#634828')
   tess(x+sway,y,7.8,wcol,.15*sin(time*2+col*.2),stalk&&n>.5,2200+row*120+col)
  }else{
   const dCenter=Math.hypot((x-480)*.68,y-366)
   let scol=n>.7?'#ede0c4':n>.35?'#e2d1b0':'#d1bc96'
   if(dCenter<138&&y>372)scol=n>.5?'#947858':'#7d6245'
   tess(x,y,8.0,scol,0,false,3200+row*120+col)
  }
 }
}

// 5. Left Chained Bengal Tiger (larger, bold burnt orange & charcoal stripes)
const beastP=sm(1.25,2.85)
if(beastP>.04){
 const lx=212,ly=344+sin(time*3.2)*2.5
 for(let i=0;i<11;i++)tess(104+i*9.6,374-sin(i*.3)*8,6.2,i%2?'#362f2b':'#6e655d',-.2,false,4100+i)
 const tigerPts=[
  [-54,-6,'#e08324'],[-44,-10,'#1e1612'],[-34,-12,'#e08324'],[-24,-14,'#e08324'],[-14,-14,'#1e1612'],
  [-4,-14,'#eb9d38'],[6,-12,'#e08324'],[16,-14,'#1e1612'],[26,-16,'#eb9d38'],[36,-22,'#eb9d38'],[46,-18,'#f2e6cf'],
  [-52,6,'#e08324'],[-42,6,'#f2e6cf'],[-30,6,'#e08324'],[-18,6,'#1e1612'],[-6,6,'#f2e6cf'],[6,6,'#e08324'],[18,6,'#f2e6cf'],[32,-6,'#e08324'],
  [-54,20,'#cf731d'],[-44,30,'#cf731d'],[16,20,'#cf731d'],[26,30,'#cf731d'],[-66,-18,'#e08324'],[-76,-24,'#1e1612']
 ]
 const showN=Math.floor(tigerPts.length*beastP)
 for(let i=0;i<showN;i++){
  const [tx,ty,tc]=tigerPts[i]
  tess(lx+tx,ly+ty,9.2,'#1a130e',0,false,4200+i)
  tess(lx+tx,ly+ty,7.4,tc,0,false,4300+i)
 }
}

// 6. Right Opponent Gladiator (Tigris — larger with crimson-gold scutum shield)
if(beastP>.12){
 const rx=754,ry=336
 const oStep=clamp((beastP-.12)*1.25)
 for(let r=-5;r<=5;r++){
  for(let col=-2;col<=2;col++){
   if(oStep<(r+6)/12)continue
   const tc=r<-2?'#7d7973':r<2?'#423329':'#9c3826'
   tess(rx+col*9.2,ry-28+r*9.2,8.4,tc,0,r===-3,4500+r*10+col)
  }
 }
 for(let i=0;i<16;i++){
  const a=i*pi*2/16
  tess(rx-34+cos(a)*28,ry-8+sin(a)*28,7.6,i%2?'#e8ba52':'#241c16',a,true,4700+i)
  if(i%2===0)tess(rx-34+cos(a)*14,ry-8+sin(a)*14,7.6,'#9e3424',a,false,4800+i)
 }
 tess(rx-34,ry-8,8.8,'#f2ca66',0,true,4850)
}

// 7. Center Hero Gladiator (Maximus — large bold Pompeian silhouette with dark stone outline, crimson cloak & gold armor)
if(buildHero>.02){
 const hx=480,hy=326
 // Strong dark stone opus vermiculatum silhouette collar so hero pops unmistakably!
 const outlineRing=[[-66,64],[-70,26],[-68,-14],[-58,-54],[-36,-86],[-14,-110],[0,-118],[14,-110],[36,-86],[58,-54],[68,-14],[70,26],[66,64]]
 outlineRing.forEach(([ox,oy],i)=>{
  if(buildHero<i/outlineRing.length*.55)return
  tess(hx+ox,hy+oy,10.2,'#17110d',0,false,5000+i)
 })
 // Rich terracotta crimson cloak billowing behind Maximus
 for(let r=0;r<10;r++){
  for(let col=-5;col<=5;col++){
   if(Math.abs(col)<2&&r<7)continue
   const sway=sin(time*2.6+r*.45)*2.8
   tess(hx+col*10.5+sway,hy-48+r*10.5,9.2,col%2?'#a63826':'#8a2b1c',0,false,5100+r*10+col)
  }
 }
 // Burnished bronze cuirass, crimson skirt & greaved legs
 for(let r=0;r<12;r++){
  for(let col=-3;col<=3;col++){
   if(buildHero<r/13)continue
   let mc='#4f3828'
   if(r<5)mc=(Math.abs(col)<=1||r===0)?'#e2b24c':'#785636'
   else if(r<7)mc=col%2?'#9e3424':'#5b4332'
   else if(col===0)continue
   else if(Math.abs(col)===3)continue
   else mc=r>9?'#d6aa4e':'#dfc09e'
   tess(hx+col*10,hy-44+r*10,9.0,mc,0,mc==='#e2b24c',5300+r*10+col)
  }
 }
 // Spiked bronze shoulder guard (left) & drawn gladius sword (right)
 for(let p=0;p<4;p++)tess(hx-38-p*5,hy-46+p*8.5,9.0,'#f0c456',-.3,true,5500+p)
 for(let g=0;g<8;g++){
  const gx=hx+38+g*4.6,gy=hy-16+g*9.6
  tess(gx,gy,7.8,g<2?'#f0c456':'#dfe3df',.42,g<2||g>=6,5600+g)
 }
 // Iconic Maximus crested helmet with vivid scarlet horsehair plume & dark visor slits
 for(let cr=-5;cr<=5;cr++){
  const cy=hy-112+Math.abs(cr)*2.6
  tess(hx+cr*7.6,cy,8.2,cr%2?'#bd3424':'#962519',cr*.12,false,5700+cr)
 }
 for(let r=-2;r<=2;r++){
  for(let col=-2;col<=2;col++){
   const isEye=(r===0&&(col===-1||col===1))
   const hcol=isEye?'#120e0b':(col===0?'#f0c456':'#9e8c72')
   tess(hx+col*8.8,hy-80+r*8.8,8.4,hcol,0,col===0,5800+r*10+col)
  }
 }
 box(420,44,120,26,'#1e1712',2)
 for(let i=0;i<13;i++)tess(426+i*9,57,8.0,'#efe4cc',0,false,6000+i)
 text('S · P · Q · R',480,62,14,'#382518','Georgia',800)
}

// 8. Warm diagonal Colosseum sunbeam shaft & golden dust motes sweeping across mosaic
c.save()
const shaft=c.createLinearGradient(beamX-90,40,beamX+110,490)
shaft.addColorStop(0,'#ffe49c00');shaft.addColorStop(.5,`rgba(255,228,156,${(.14+.1*glintPhase).toFixed(2)})`);shaft.addColorStop(1,'#ffe49c00')
path(`M${beamX-40} 40L${beamX+110} 40L${beamX-10} 500L${beamX-160} 500Z`,shaft)
c.restore()

c.restore() // end camera
noise(1800,'#1c161020')
```

### O74 · A Beautiful Mind

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const push1=sm(0,2.05),connectP=sm(1.65,3.25),boardMix=sm(3.15,3.72),climaxP=sm(3.45,4.95),pulseP=sm(4.55,5.95)

// Helper: hand-drawn wax-marker / chalk stroke with subtle organic tremor (never sterile typed HUD)
const chalkLine=(x1,y1,x2,y2,p,col='#f1efe6',w=2.4)=>{
 if(p<=.01)return
 const ex=x1+(x2-x1)*p,ey=y1+(y2-y1)*p
 c.save();c.strokeStyle=col;c.lineWidth=w;c.lineCap='round'
 c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+ex)/2+1.2,(y1+ey)/2-1.4,ex,ey);c.stroke()
 c.restore()
}
const handText=(str,x,y,sz,col,alpha=1,rot=-.015)=>{
 if(alpha<=.01)return
 c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(rot)
 c.fillStyle=col;c.font=`italic 500 ${sz}px Georgia,"Times New Roman",serif`;c.textAlign='left'
 c.fillText(str,0,0)
 c.restore()
}

// =========================================================================
// ACT 1 & ACT 2 (0.0s – 4.2s): Princeton Gothic Library Window + Wax Marker
// =========================================================================
if(boardMix<.98){
 const camS=1+.26*push1+.22*connectP
 const camX=480+24*push1+18*connectP,camY=270-10*push1-8*connectP
 c.save()
 c.translate(480,270);c.scale(camS,camS);c.translate(-camX,-camY)

 // Soft-focus warm overcast autumn Princeton quadrangle outside window (mid-toned, never cold blue!)
 bg(grad('#bfa476','#8a7b58',540))
 // Distant blurred Gothic stone spire & collegiate rooflines
 path('M160 440V232L218 158L276 232V440Z','#7e725c')
 path('M580 440V212L616 122L652 212V440Z','#756b56')
 path('M710 440V248H820V440Z','#6d6452')
 // Soft-focus warm autumn quad foliage clouds (muted gold, olive green, russet)
 for(let i=0;i<28;i++){
  const fx=110+rand(i*13)*740,fy=188+rand(i*19)*210,fr=36+rand(i*7)*54
  const fc=i%3===0?'#b88d4866':i%2?'#6b744d66':'#9e6c3b58'
  shade(fx,fy,fr,fc)
 }
 // Soft sunlit lawn haze at lower quad
 box(120,388,720,130,grad('#7c7e5488','#54593e99',130))

 // Warm dark oak library interior framing the leaded Gothic window
 box(-60,-40,210,620,'#241a14');box(810,-40,210,620,'#241a14')
 box(-60,-40,1080,82,'#211712');box(-60,466,1080,120,'#291d16')
 // Left & right library bookshelves with muted leather spines
 for(const sx of [16,832]){
  for(let sh=0;sh<5;sh++){
   const sy=84+sh*76
   box(sx,sy+62,114,8,'#3a291e')
   for(let b=0;b<7;b++){
    const bh=44+rand(sh*17+b+sx)*16
    box(sx+4+b*15,sy+62-bh,12,bh,b%3===0?'#4d261e':b%2?'#2c3b32':'#57422c',1)
    line(sx+6+b*15,sy+62-bh+8,sx+14+b*15,sy+62-bh+8,'#c9a25255',1.2)
   }
  }
 }
 // Green-shaded banker's desk lamp on right sill casting warm amber (#E0A050) pool
 shade(778,396,195,'#e0a05044');shade(778,412,92,'#f2be6855')
 local(784,462,0,()=>{
  box(-24,-6,48,10,'#7a5926',3);box(-5,-58,10,54,'#8f6a2e')
  path('M-34 -56Q0 -82 34 -56L26 -42H-26Z','#24663c')
  path('M-24 -42H24L20 -36H-20Z','#ffd478')
 })

 // Square leaded-glass Gothic window mullions (#232B26)
 box(142,40,16,432,'#222924');box(802,40,16,432,'#222924')
 box(472,40,14,432,'#222924')
 path('M146 150Q312 22 478 150M478 150Q644 22 810 150','#222924',12)
 for(let x=212;x<800;x+=66)line(x,46,x,468,'#2c342e99',2.6)
 for(let y=106;y<468;y+=64)line(150,y,806,y,'#2c342e99',2.6)
 // Warm sunlit window sill with stacked notebooks
 box(136,464,688,18,'#3d2c20')
 box(198,448,86,16,'#4d2a20',2);box(208,434,74,14,'#d9ceb4',2)

 // Translucent white wax-marker handwriting on ~1/4 of glass panes (stroke-by-stroke feel)
 const wEqs=[
  {x:228,y:152,txt:'uᵢ(sᵢ*, s₋ᵢ*) ≥ uᵢ(sᵢ, s₋ᵢ*)',k:'sᵢ*',kx:274,t0:.12},
  {x:526,y:164,txt:'∑ p(a) · U(a, b) = max',k:'∑',kx:535,t0:.55},
  {x:246,y:252,txt:'det(A − λI) = 0',k:'λ',kx:324,t0:.95},
  {x:548,y:272,txt:'04719   82914',k:'82914',kx:636,t0:1.35},
  {x:356,y:366,txt:'x* = F(x*)   ∀ x ∈ S',k:'x*',kx:368,t0:1.72}
 ]
 wEqs.forEach((eq,i)=>{
  const p=sm(eq.t0,eq.t0+.75)
  if(p<.02)return
  c.save();c.beginPath();c.rect(eq.x-10,eq.y-28,260*p,44);c.clip()
  handText(eq.txt,eq.x,eq.y,21,'#f1efe6cc',.86,-.018+i*.006)
  c.restore()
  // Hand-drawn chalk underline & bracket marks
  chalkLine(eq.x,eq.y+10,eq.x+92,eq.y+8,clamp(p*1.4-.3),'#f1efe666',1.6)
  // Moving wax-marker tip writing during Beat 1
  if(p>.04&&p<.96){
   const tipX=eq.x+190*p,tipY=eq.y-4
   local(tipX,tipY,.52,()=>{
    path('M0 0L-5 -14H5Z','#f1efe6')
    box(-6,-68,12,56,'#242426',2);box(-6,-68,12,14,'#c99a3a',2)
   })
  }
 })

 // Selected symbols brighten & soft golden mind-lines join them into a glowing polygon/star
 if(connectP>.02){
  const edges=[[0,1],[1,3],[3,4],[4,2],[2,0],[0,3],[1,2]]
  edges.forEach(([a,b],idx)=>{
   const ep=clamp(connectP*2.2-idx*.18)
   if(ep<.02)return
   const A=wEqs[a],B=wEqs[b]
   const ex=A.kx+(B.kx-A.kx)*ep,ey=A.y-6+(B.y-A.y)*ep
   c.save();c.shadowColor='#d9b45a';c.shadowBlur=16
   line(A.kx,A.y-6,ex,ey,'#e8c768cc',1.9)
   // Traveling light bead gliding along completed golden edges
   if(ep>.85){
    const lt=(time*.75+idx*.29)%1
    const bx=A.kx+(B.kx-A.kx)*lt,by=A.y-6+(B.y-A.y)*lt
    shade(bx,by,18,'#ffe39699');dot(bx,by,2.8,'#fff8dc')
   }
   c.restore()
  })
  wEqs.forEach((eq,i)=>{
   const gp=clamp(connectP*1.8-i*.14)
   if(gp<.02)return
   const pls=.82+.18*sin(time*3.8+i*1.4)
   shade(eq.kx,eq.y-6,44*gp*pls,'#e0a05077')
   ring(eq.kx,eq.y-6,16+3*pls,'#f2d178aa',1.5)
   handText(eq.k,eq.kx-10,eq.y,22,'#fff7d4',gp,-.01)
  })
 }

 // Warm Deakins volumetric amber light shaft slanting across glass
 path('M170 42L450 42L750 468L310 468Z','#ffdca012')
 c.restore() // end window camera
}

// =========================================================================
// ACT 3 (3.55s – 6.0s): Deep Slate-Green Chalkboard & Golden Heptagram Climax
// =========================================================================
if(boardMix>.01){
 c.save();c.globalAlpha=boardMix
 const bZoom=.98+.1*climaxP+.12*pulseP
 c.translate(480,270);c.scale(bZoom,bZoom);c.translate(-480+pulseP*18,-270)

 // Deep green slate chalkboard (#2F3E35) with wiped chalk ghosts & dusty smudges
 bg('#243129')
 box(-60,-40,1080,620,grad('#2f3e35','#1f2b24',540))
 // Chalk eraser smudges & wiped ghost equations
 for(let s=0;s<14;s++){
  shade(110+rand(s*19)*740,80+rand(s*23)*380,95+rand(s)*80,'#dce6dc0d')
 }
 // Wooden chalk tray along bottom edge
 box(-40,498,1040,46,'#3d281c');line(-40,498,1000,498,'#5e402c',2.5)
 box(220,488,38,9,'#f1efe6',2);box(274,490,26,7,'#e8c768',2);box(690,485,64,12,'#5e4a38',2)

 // Ghost chalk cipher columns (5-digit code groups like Nash's cryptanalysis board)
 const codes=[
  '04719  38105  92641','61508  19472  40823','73294  55018  27610',
  '82914  64390  11582','30947  78215  49361','51820  94637  68049'
 ]
 codes.forEach((rowStr,r)=>{
  handText(rowStr,88,104+r*68,20,'#f1efe655',.65,-.006)
  handText(codes[(r+3)%6],616,112+r*68,20,'#f1efe655',.62,.008)
 })
 // Faint ghost Nash formulas around periphery
 handText('∂u / ∂s = 0',118,452,18,'#f1efe644',.55,-.02)
 handText('∫ e⁻ˣ² dx = √π',708,76,18,'#f1efe644',.55,.015)

 // Seven illuminated equilibrium cipher nodes forming a golden heptagram constellation
 const cx=480,cy=256,radX=224,radY=164
 const labels=['04719','sᵢ*','82914','∑ U(a)','38105','x* = F(x*)','92641']
 const pts=[]
 for(let i=0;i<7;i++){
  const ang=-pi/2+i*pi*2/7
  pts.push({x:cx+radX*cos(ang),y:cy+radY*sin(ang),lbl:labels[i]})
 }

 // Outer heptagon + inner golden 7-pointed star {7/2} & {7/3} drawing themselves in glowing gold
 const drawStar=(step,tStart,col,lw)=>{
  for(let i=0;i<7;i++){
   const segP=clamp((climaxP-tStart)*4.2-i*.28)
   if(segP<.02)continue
   const A=pts[i],B=pts[(i+step)%7]
   const ex=A.x+(B.x-A.x)*segP,ey=A.y+(B.y-A.y)*segP
   c.save();c.shadowColor='#e0a050';c.shadowBlur=18
   line(A.x,A.y,ex,ey,col,lw)
   // Moving spark bead gliding along the golden constellation lines
   if(segP>.9){
    const lt=(time*.65+i*.17+step*.21)%1
    const bx=A.x+(B.x-A.x)*lt,by=A.y+(B.y-A.y)*lt
    shade(bx,by,20,'#ffe79c88');dot(bx,by,2.8,'#fff9df')
   }
   c.restore()
  }
 }
 drawStar(1,.02,'#d9b45a88',1.5)
 drawStar(2,.18,'#f2cf72cc',2.2)
 drawStar(3,.38,'#ffe38fbb',1.6)

 // Center Nash Equilibrium radiant core glyph
 const coreP=clamp((climaxP-.25)*2.2)
 if(coreP>.02){
  const pls=.88+.12*sin(time*3.2)
  shade(cx,cy,96*coreP*pls,'#e0a05055')
  ring(cx,cy,44*coreP,'#d9b45a88',1.4)
  c.save();c.globalAlpha=coreP
  text('NASH · EQUILIBRIUM',cx,cy+6,17,'#fff6d4','Georgia',700)
  c.restore()
 }

 // Glowing cipher nodes around the heptagram
 pts.forEach((pt,i)=>{
  const np=clamp(climaxP*2.6-i*.16)
  if(np<.02)return
  const pls=.85+.15*sin(time*4+i*1.3)
  shade(pt.x,pt.y,48*np*pls,'#e0a05066')
  ring(pt.x,pt.y,17+3*pls,'#f5d682cc',1.6)
  dot(pt.x,pt.y,4.2,'#fff9df')
  c.save();c.globalAlpha=np
  text(pt.lbl,pt.x,pt.y+(pt.y<cy?-26:34),19,'#fff5d0','Georgia',700)
  c.restore()
 })

 // Warm Deakins amber sunlight beam & drifting chalk dust motes
 path('M80 0L410 0L780 540L260 540Z','#f2be6810')
 for(let d=0;d<44;d++){
  const dx=(rand(d*11)*960+sin(time*.7+d)*20)%960
  const dy=(rand(d*17)*540-time*14+540)%540
  dot(dx,dy,.9+rand(d)*1.5,'#fff2cc55')
 }
 c.restore()
}
noise(1800,'#f1efe610')
```

### O75 · Chicago

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const pushIn=sm(1.6,4.1),heroLock=sm(3.8,5.6)
const camS=.96+.24*pushIn+.06*heroLock
const camY=270+18*pushIn+8*heroLock
const jazzBeat=sin(time*5.4)
const flk=.88+.12*sin(time*17.3)+.05*cos(time*29.1)

// Pitch-black Broadway stage with glossy black lacquer floor
bg('#050407')
c.save()
c.translate(480,270);c.scale(camS,camS);c.translate(-480,-camY)

// Deep backstage atmospheric crimson glow (~40% of frame glows signal red #D0202A)
shade(480,224,420,'#d0202a2e')

// Giant glowing orange-red Neon 'C' (#FF5A3C with white-hot core #FFF6E8) high against black backdrop
const neonOn=sm(0,.45)*(time<.35?flk:(.94+.06*sin(time*23)))
const drawNeonC=(cy,sy,alpha)=>{
 c.save();c.globalAlpha=alpha
 c.translate(480,cy);c.scale(1,sy)
 // Wide crimson atmospheric halo
 shade(0,0,220,'#d0202a44')
 c.save();c.shadowColor='#ff3b24';c.shadowBlur=42
 ring(0,0,136,'#d0202a',18,.52,2*pi-.52)
 ring(0,0,136,'#ff5a3c',10,.52,2*pi-.52)
 ring(0,0,136,'#fff5e4',3.2,.54,2*pi-.54)
 // Neon glass tube end-caps & inner double rail
 ring(0,0,118,'#ff5a3c99',3,.56,2*pi-.56)
 dot(136*cos(.52),136*sin(.52),6,'#fff5e4')
 dot(136*cos(-.52),136*sin(-.52),6,'#fff5e4')
 c.restore()
 c.restore()
}
drawNeonC(182,1,neonOn)

// Glossy black lacquer stage floor (y >= 402) with crisp reflections of neon C & red cells
box(-80,402,1120,200,grad('#12060a','#050306',200))
c.save();c.beginPath();c.rect(-80,402,1120,200);c.clip()
drawNeonC(608,-.42,neonOn*.34)
c.restore()
line(-80,402,1040,402,'#ff4a3d55',2)

// Six barred Cell Block Tango prison cells snapping on one-by-one on the jazz beat!
const cellX=[96,232,368,592,728,864]
cellX.forEach((cx,i)=>{
 const snapT=.25+i*.25
 const on=time>=snapT?1:0
 if(!on)return
 const pop=clamp((time-snapT)*14)
 // Hot backlit signal red cell interior through smoky haze (bright center -> dark edges)
 const cg=c.createRadialGradient(cx,276,12,cx,284,124)
 cg.addColorStop(0,'#ff3838dd');cg.addColorStop(.45,'#d0202abb');cg.addColorStop(.82,'#5e0a1288');cg.addColorStop(1,'#09040700')
 box(cx-58,132,116,270,cg)
 // Hard-edged overhead crimson spotlight cone cutting down through haze
 const sw=.03*sin(time*2.2+i*1.1)
 beam(cx,28,68,382,'#d0202a30',sw)
 // Floor specular reflection beneath each lit cell
 c.beginPath();c.ellipse(cx,422,56,12,0,0,pi*2);c.fillStyle='#d0202a44';c.fill()

 // Full-bodied Bob Fosse female dancer black silhouette with crisp 2.5px signal-red rim light!
 local(cx,400,0,()=>{
  const hip=sin(time*5.4+i*1.05)*8*pop
  const arm=cos(time*5.4+i*1.05)*14*pop
  const pose=i%2?1:-1
  // Lacquer floor silhouette reflection
  c.save();c.globalAlpha=.24;c.scale(1,-.34)
  path(`M-18 0L${-8+hip} -82L${10+hip} -82L20 0Z`,'#ff3848')
  c.restore()

  // Helper to draw filled black silhouette + crisp 2.5px signal-red rim light
  const rimShape=(d)=>{
   c.save();c.shadowColor='#ff2e40';c.shadowBlur=10
   path(d,'#ff3344',4.6)
   c.restore()
   path(d,'#080509')
  }
  const rimLimb=(d,w)=>{
   path(d,'#ff3344',w+3.2)
   path(d,'#080509',w)
  }
  // Shapely Jazz-Age legs & heels in Fosse stance
  rimLimb(`M${-16} 0L${-12+hip*.5} -44L${-4+hip} -82`,7.5)
  rimLimb(`M${18} 0L${16+hip*.4} -42L${8+hip} -82`,7.5)
  // Cinched 1920s hourglass bodice & flared fringe hips
  rimShape(`M${-16+hip} -78Q${-24+hip} -94 ${-10+hip*.8} -112Q${-18+hip*.6} -132 ${-8+hip*.5} -150H${10+hip*.5}Q${20+hip*.6} -132 ${12+hip*.8} -112Q${24+hip} -94 ${16+hip} -78Z`)
  // Expressive Fosse bent elbows & splayed wrists gripping prison bars / hip
  rimLimb(`M${-10+hip*.5} -144L${-34} ${-124+arm*pose}L${-26} ${-160+arm*pose}`,5)
  rimLimb(`M${10+hip*.5} -144L${36} ${-130-arm*pose}L${28} ${-166-arm*pose}`,5)
  // Bobbed 1920s hair silhouette & tilted head
  c.save();c.shadowColor='#ff2e40';c.shadowBlur=8
  dot(2+hip*.4,-168,14.5,'#ff3344');c.restore()
  dot(2+hip*.4,-168,12.5,'#080509')
  // Tilted 1920s cloche/fedora hat accent on alternate dancers
  if(i%2===0){
   rimShape(`M${-20+hip*.4} -176L${22+hip*.4} -182L${12+hip*.4} -196L${-12+hip*.4} -192Z`)
  }
 })

 // Dark iron cell frame & vertical prison bars in front of dancer
 frameBox(cx-58,132,116,270,'#3b0d14',3)
 frameBox(cx-58,132,116,270,'#ff384488',1.2)
 for(let b=-2;b<=2;b++)line(cx+b*22,132,cx+b*22,402,'#17090d',2.6)
 line(cx-58,208,cx+58,208,'#1c0a0f',3)
})

// Draped heavy crimson velvet Broadway stage curtains on far left & right wings
for(const side of [-1,1]){
 const bx=side<0?-20:980
 for(let f=0;f<4;f++){
  const ox=bx-side*f*22
  path(`M${ox} -20Q${ox-side*26} 210 ${ox-side*14} 420L${ox-side*36} 420Q${ox-side*46} 210 ${ox-side*24} -20Z`,f%2?'#750d16':'#9c1420')
 }
}

// Theatrical drifting stage smoke plumes catching crimson & white spotlights
for(let s=0;s<10;s++){
 const sx=((s*126+time*26)%1120)-80
 const sy=376+sin(time*.9+s*1.3)*22
 shade(sx,sy,108,'#ffffff0c')
}

// Warm-white Follow Spot (#FFF1D6) locking onto center stage hero (ONLY fully lit figure!)
const spotP=sm(1.3,2.5)
const heroX=480+(1-sm(1.4,3.4))*110*sin(time*1.6)
if(spotP>.02){
 c.save();c.globalAlpha=spotP
 // Hard-edged warm-white follow spot beam & glowing floor pool
 beam(heroX,-40,86,496,'#fff1d628',0)
 beam(heroX,-40,56,496,'#fff8e61e',0)
 c.beginPath();c.ellipse(heroX,436,88,18,0,0,pi*2);c.fillStyle='#fff1d644';c.fill()
 c.beginPath();c.ellipse(heroX,436,64,12,0,0,pi*2);c.fillStyle='#fff9eb66';c.fill()

 // Hero Performer in Fosse Bowler Hat (sequin band), Tuxedo, White Gloves & Black Cane -> Jazz Hands Finale!
 const jazzHands=sm(3.55,4.3)
 const walkPhase=sin(time*6.2)*(1-jazzHands)
 local(heroX,428,0,()=>{
  // Floor contact shadow & crisp shoe reflections
  c.beginPath();c.ellipse(0,8,34,8,0,0,pi*2);c.fillStyle='#060408aa';c.fill()
  // Sleek tuxedo trousers & spats stepping in Fosse walk
  path(`M-16 -74L${-20-walkPhase*12} 4H${-6-walkPhase*12}L-4 -74Z`,'#191820')
  path(`M16 -74L${20+walkPhase*12} 4H${6+walkPhase*12}L4 -74Z`,'#14131a')
  box(-24-walkPhase*12,0,18,7,'#f5f2ea',2);box(6+walkPhase*12,0,18,7,'#f5f2ea',2)

  // Tailored charcoal tuxedo jacket, crimson satin vest & white shirt front
  path('M-28 -144Q-32 -102 -22 -72H22Q32 -102 28 -144Q14 -154 0 -154Q-14 -154 -28 -144Z','#1e1d26')
  path('M-11 -148L0 -106L11 -148Z','#fff5e4')
  path('M-16 -138L-8 -76H8L16 -138L0 -106Z','#b81826')
  // Bowtie
  path('M-9 -146L0 -142L9 -146V-138L0 -142L-9 -138Z','#d0202a')
  // Warm sunlit face peeking under tilted bowler brim
  c.beginPath();c.ellipse(0,-168,18,21,0,0,pi*2);c.fillStyle='#f0cbb0';c.fill()
  path('M-7 -158Q0 -153 7 -158','#8c3834',1.8)
  // Iconic Bob Fosse Black Bowler Hat tilted low with glittering golden sequin band
  local(0,-182,-.14,()=>{
   path('M-34 4Q0 12 34 4Q22 -4 -22 -4Z','#100e14')
   path('M-24 2Q-24 -28 0 -28Q24 -28 24 2Z','#15131c')
   path('M-24 -2Q0 4 24 -2','#ffd9a0',4.2)
   for(let sq=-3;sq<=3;sq++){
    const tw=Math.abs(sin(time*9+sq*1.7))
    dot(sq*6.5,-1,1.6+tw*.8,tw>.6?'#ffffff':'#ffd9a0')
   }
  })

  // Black Broadway show cane (twirling in Beat 2, planted upright in Beat 3)
  const caneX=38+jazzHands*12,caneAng=(1-jazzHands)*sin(time*5.2)*.35+jazzHands*.08
  local(caneX,-58,caneAng,()=>{
   line(0,-48,0,62,'#141218',4.2);line(-1,-48,-1,62,'#ffffff44',1.1)
   path('M0 -48Q0 -62 12 -62Q20 -62 20 -52','#e8c474',3.5)
  })

  // Arms & Crisp White Gloves: transitioning from cane pose into raised Jazz Hands!
  const lHandX=-36-jazzHands*24,lHandY=-104-jazzHands*58+sin(time*11)*jazzHands*3
  const rHandX=36+jazzHands*24,rHandY=-104-jazzHands*58+cos(time*11)*jazzHands*3
  path(`M-24 -138Q-46 -118 ${lHandX} ${lHandY}`,'#1e1d26',10)
  path(`M24 -138Q46 -118 ${rHandX} ${rHandY}`,'#1e1d26',10)
  // Crisp White Gloves with splayed jazz-hand fingers
  const drawGlove=(gx,gy,dir)=>{
   local(gx,gy,dir*(.35+jazzHands*.3),()=>{
    dot(0,0,8.5,'#fffdf8')
    for(let fg=-2;fg<=2;fg++){
     const fa=fg*.34-pi/2
     line(0,0,cos(fa)*15,sin(fa)*15,'#fffdf8',3.4)
    }
   })
  }
  drawGlove(lHandX,lHandY,-1);drawGlove(rHandX,rHandY,1)
 })
 c.restore()
}

// Showering Broadway sequins glittering inside the follow spot & red stage glow
for(let i=0;i<54;i++){
 const sx=(rand(i*11)*960+sin(time*1.9+i)*18)%960
 const sy=(rand(i*17)*440+time*42)%440
 const tw=.25+.75*Math.abs(sin(time*7.5+i*2.3))
 const nearSpot=Math.abs(sx-heroX)<110
 dot(sx,sy,1.2+tw*1.8,nearSpot?'#fff7d6':(i%2?'#ffd9a0':'#ff4d5a'))
}

// Stage apron row of warm Broadway marquee footlight bulbs (#FFD9A0)
box(-60,486,1080,68,'#0d080c');line(-60,486,1020,486,'#3d1820',2)
for(let i=0;i<24;i++){
 const bx=20+i*40
 const lit=Math.floor(time*6+i)%3!==0
 if(lit)shade(bx,504,22,'#ffd9a055')
 dot(bx,504,5.2,lit?'#fff3d4':'#472b20')
 ring(bx,504,6.4,'#8f5a3c',1.4)
}

c.restore() // end camera
noise(1600,'#ffffff0c')
```

### O76 · The Lord of the Rings: The Return of the King

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const mapToMtns=sm(1.55,1.98),mtnsToMordor=sm(3.92,4.24)

// Helper: granulated Alan Lee watercolour bloom + darker pooled edge
const washBloom=(x,y,rx,ry,col,edgeCol,seed)=>{
 c.save();c.translate(x,y)
 c.beginPath();c.ellipse(0,0,rx,ry,rand(seed)*pi,0,pi*2)
 c.fillStyle=col;c.fill()
 c.strokeStyle=edgeCol;c.lineWidth=1.8;c.stroke()
 c.restore()
}
// Helper: Alan Lee mountain ridge with dark-brown pencil contour (#3A2418) & short shadow hatching
const paintRidge=(pts,fill,lineCol,hatchCol,hatchStep=18)=>{
 c.beginPath();c.moveTo(pts[0][0],580)
 for(const [px,py] of pts)c.lineTo(px,py)
 c.lineTo(pts[pts.length-1][0],580);c.closePath()
 c.fillStyle=fill;c.fill()
 // Crisp dark-brown pencil ridge contour (~1/800 width)
 c.beginPath();c.moveTo(pts[0][0],pts[0][1])
 for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1])
 c.strokeStyle=lineCol;c.lineWidth=1.35;c.stroke()
 // Short pencil shadow-side hatching strokes cascading off peaks
 for(let i=1;i<pts.length-1;i++){
  const [px,py]=pts[i]
  if(pts[i+1][1]>py){
   for(let h=0;h<4;h++){
    const hx=px+h*hatchStep*.42,hy=py+h*9
    line(hx,hy,hx+14,hy+24,hatchCol,.95)
   }
  }
 }
}

// =========================================================================
// ACT 1 (0.0s – 2.05s): Tolkien Parchment Map of Middle-earth + Red Route
// =========================================================================
if(mapToMtns<.98){
 const mapP=sm(0,1.75)
 const mZoom=1+.38*mapP
 const mPanX=480-120*(1-mapP)+165*mapP,mPanY=270+32*(1-mapP)-24*mapP
 c.save();c.globalAlpha=1-mapToMtns
 bg('#e9dcc0')
 c.translate(480,270);c.scale(mZoom,mZoom);c.translate(-mPanX,-mPanY)

 // Aged parchment blooms & tea-stain patina
 washBloom(220,160,260,160,'#decba255','#b59c6e22',1)
 washBloom(720,360,290,170,'#d4bd9044','#a88c5c22',2)
 frameBox(34,28,892,484,'#3a2418',2.4);frameBox(42,36,876,468,'#3a241866',1.1)

 // Tolkien ink-hatched mountain ranges (Misty Mountains, White Mountains, Ephel Duath)
 const mtnNodes=[[154,158],[194,142],[232,162],[318,228],[364,210],[416,226],[468,214],[528,236],[642,196],[692,182],[742,196],[784,238],[796,294],[772,348],[686,348],[638,312]]
 mtnNodes.forEach(([mx,my],i)=>{
  path(`M${mx-26} ${my+18}L${mx} ${my-22}L${mx+26} ${my+18}Z`,'#d9c7a0')
  path(`M${mx-26} ${my+18}L${mx} ${my-22}L${mx+26} ${my+18}`,'#3a2418',1.4)
  for(let h=0;h<4;h++)line(mx+2+h*4.5,my-14+h*7,mx-4+h*4.5,my+10+h*2,'#3a241899',.9)
 })
 // Great River Anduin & Fangorn forest ink stipple clusters
 path('M498 54Q524 148 502 246T532 396Q516 452 468 492','#6b828888',6)
 path('M498 54Q524 148 502 246T532 396Q516 452 468 492','#3a2418',1.1)
 for(let f=0;f<28;f++){
  const fx=264+rand(f*13)*148,fy=146+rand(f*17)*86
  ring(fx,fy,5+rand(f)*4,'#3a241866',1)
 }

 // Vermilion dashed Fellowship expedition trail from Shire -> Rohan -> Minas Tirith -> Mt. Doom
 const route=[[126,214],[248,266],[386,304],[546,326],[668,292],[742,268]]
 const trailP=sm(.12,1.62)
 c.save();c.setLineDash([8,6]);c.strokeStyle='#b23a1e';c.lineWidth=3.2
 c.beginPath();c.moveTo(route[0][0],route[0][1])
 let curX=route[0][0],curY=route[0][1]
 for(let i=1;i<route.length;i++){
  const seg=clamp(trailP*(route.length-1)-(i-1))
  if(seg<=0)break
  curX=route[i-1][0]+(route[i][0]-route[i-1][0])*seg
  curY=route[i-1][1]+(route[i][1]-route[i-1][1])*seg
  c.lineTo(curX,curY)
 }
 c.stroke();c.restore()
 // Moving traveler ring emblem along trail
 shade(curX,curY,24,'#e07a2e88');ring(curX,curY,7.5,'#b23a1e',2.4);dot(curX,curY,3,'#fff0b5')

 // Map place calligraphy
 ;[[126,238,'THE SHIRE'],[386,332,'ROHAN'],[546,356,'MINAS TIRITH'],[742,298,'MT. DOOM']].forEach(([lx,ly,txt],i)=>{
  dot(lx,ly-24,4.5,'#3a2418');dot(lx,ly-24,2.2,i===3?'#b23a1e':'#e07a2e')
  text(txt,lx,ly,13,'#3a2418','Georgia',700)
 })
 // Ornate sepia compass rose in lower-left
 local(154,418,.08*sin(time),()=>{
  ring(0,0,42,'#3a2418',1.5);ring(0,0,34,'#3a241877',.9);burst(0,0,8,5,32,'#3a2418',1.6,0)
  path('M0 -42L7 -7L0 0L-7 -7Z','#b23a1e');text('N',0,-48,13,'#3a2418','Georgia',700)
 })
 c.restore()
}

// =========================================================================
// ACT 2 (1.55s – 4.15s): Alan Lee White Mountains & Lighting of the Beacons
// =========================================================================
if(mapToMtns>.01&&mtnsToMordor<.98){
 const vis=mapToMtns*(1-mtnsToMordor)
 const panP=sm(1.65,3.95)
 const panX=-45+panP*135,panZoom=1.08-.08*panP
 c.save();c.globalAlpha=vis
 bg('#e9dcc0')
 c.translate(480,270);c.scale(panZoom,panZoom);c.translate(-480-panX,-270)

 // Watercolour twilight sky wash on warm parchment paper (cool lavender distance -> warm amber horizon)
 box(-140,-40,1300,620,grad('#8f88a8','#e9dcc0',340))
 washBloom(260,110,280,120,'#b8a8c844','#7c729422',11)
 washBloom(780,150,260,130,'#e07a2e2e','#b23a1e18',12)

 // 5 Receding Planes of Alan Lee Watercolour Snow Peaks with strong aerial perspective
 paintRidge([[-160,210],[40,144],[190,196],[355,112],[520,178],[690,94],[860,162],[1040,118],[1180,180]],'#b8a8c8cc','#756888','#75688844',22)
 // Painted cloud sea drifting between far and mid mountain ranges
 for(let cl=0;cl<12;cl++){
  const cx=-120+cl*118+time*9,cy=268+sin(cl*1.7)*18
  shade(cx,cy,98,'#efe5cf88')
 }
 paintRidge([[-160,276],[20,192],[175,244],[310,162],[465,232],[615,152],[778,218],[942,146],[1160,224]],'#8d7f94dd','#4f3c38','#4f3c3855',18)
 paintRidge([[-160,348],[85,242],[240,298],[395,212],[555,274],[712,198],[880,262],[1060,204],[1180,288]],'#5e4a44ee','#3a2418','#3a241866',16)

 // White-tiered Minas Tirith Citadel sculpted into the left mountain flank
 local(152,324,0,()=>{
  for(let t=0;t<6;t++){
   const tw=126-t*17,ty=-t*16
   box(-tw/2,ty-14,tw,14,t%2?'#e9dcc0':'#d8c8a8',1)
   line(-tw/2,ty-14,tw/2,ty-14,'#3a2418',1.1)
  }
  path('M-10 -18L16 -18L24 -102L0 -116L-10 -102Z','#f2e8d2')
  path('M-4 -116L0 -152L4 -116Z','#e9dcc0');line(0,-116,0,-154,'#3a2418',1.4)
 })

 // Foreground dark umber rocky crag framing the lower half
 paintRidge([[-160,446],[90,358],[280,418],[510,368],[760,412],[980,352],[1180,420]],'#3a2418','#21130c','#21130c99',14)

 // Chain of 6 Mountain Signal Beacons igniting peak-by-peak from west to east!
 const beacons=[[152,172],[310,162],[395,212],[615,152],[712,198],[942,146]]
 beacons.forEach(([bx,by],i)=>{
  const lit=sm(1.75+i*.32,2.15+i*.32)
  if(lit<.02)return
  const flk=1+.22*sin(time*11+i*2.3)
  // Painted curling smoke plume
  c.save();c.globalAlpha=lit*.55
  path(`M${bx} ${by}Q${bx+12} ${by-26*lit} ${bx+28+sin(time*2+i)*6} ${by-54*lit}`,'#4a383288',5.5)
  c.restore()
  // Ember-orange (#E07A2E) glow halo + hot-red (#B23A1E) & incandescent gold core
  shade(bx,by,56*lit*flk,'#e07a2e99')
  shade(bx,by,26*lit*flk,'#b23a1ecc')
  dot(bx,by,5.5*lit*flk,'#fff0b0')
  // Drifting watercolour ember sparks
  for(let sp=0;sp<5;sp++){
   const sy=by-((time*28+sp*16+i*9)%42)
   const sx=bx+sin(time*4+sp+i)*12
   dot(sx,sy,1.5*lit,'#ffd275')
  }
 })
 c.restore()
}

// =========================================================================
// ACT 3 (3.65s – 6.0s): Alan Lee Mordor, Barad-dur Eye & Ringbearer Climax
// =========================================================================
if(mtnsToMordor>.01){
 const cP=sm(3.7,5.9)
 const mScale=1+.14*cP
 c.save();c.globalAlpha=mtnsToMordor
 bg('#241612')
 c.translate(480,270);c.scale(mScale,mScale);c.translate(-480-cP*16,-270+cP*8)

 // Moody Alan Lee deep umber & smoky violet watercolour sky lit from below by molten fire
 box(-80,-40,1120,620,grad('#291c22','#6b2f1c',370))
 washBloom(260,180,310,160,'#52384a55','#2e1b2633',21)
 washBloom(640,260,340,180,'#e07a2e44','#b23a1e22',22)
 shade(210,152,210,'#e07a2e44')

 // Distant jagged obsidian peaks of Mordor with dark pencil contours
 paintRidge([[-60,340],[70,224],[180,282],[340,178],[470,256],[620,168],[770,238],[910,154],[1020,248]],'#362324','#1c100d','#1c100d66',18)

 // Left Background: Iron Spire of Barad-dur crowned by the Burning Eye of Sauron
 local(212,332,0,()=>{
  // Dark fortified iron tower with twin curved horns
  path('M-46 0L-30 -186L-18 -216L-8 -182H8L18 -216L30 -186L46 0Z','#1c1210')
  path('M-46 0L-30 -186L-18 -216M30 -186L18 -216','#e07a2e66',1.2)
  // Burning Eye sweeping a smoky amber searchlight beam across Mordor!
  const sweep=.12+sin(time*1.35)*.22
  local(0,-196,0,()=>{
   shade(0,0,74,'#e07a2e77');shade(0,0,34,'#b23a1ebb')
   // Sweeping fiery gaze beam
   local(0,0,sweep,()=>{
    path('M0 0L680 -52L680 96Z','#e07a2e22')
    path('M0 0L680 -14L680 34Z','#ffd2781c')
   })
   c.beginPath();c.ellipse(0,0,18,10,0,0,pi*2);c.fillStyle='#ff9a2e';c.fill()
   c.beginPath();c.ellipse(0,0,12,7,0,0,pi*2);c.fillStyle='#ffe896';c.fill()
   box(-2.2,-9,4.4,18,'#1a0906',2)
  })
 })

 // Molten lava plain & glowing fissure river cutting across lower-left chasm
 box(-60,340,1080,220,'#261712')
 const lavaGlow=.88+.12*sin(time*4.4)
 path('M-40 486Q180 412 360 448T740 426Q860 418 980 468L980 540H-40Z','#451b10')
 // Glowing incandescent molten lava veins (#E07A2E / #B23A1E / #FFE69C)
 ;['M-40 492Q140 434 310 464T620 438Q780 432 980 484','M40 532Q230 472 440 492T880 464'].forEach((d,i)=>{
  c.save();c.shadowColor='#e07a2e';c.shadowBlur=24*lavaGlow
  path(d,'#b23a1e',14-i*4);path(d,'#e07a2e',7-i*2);path(d,'#ffe496',2.5)
  c.restore()
 })

 // Foreground dark basalt rock tongue jutting out over the fiery chasm
 path('M410 560L518 378L698 352L990 398V560Z','#241612')
 path('M518 378L698 352L990 398','#e07a2e99',1.6)
 // Short Alan Lee ink-pencil shadow hatching on basalt cliff face
 for(let h=0;h<18;h++)line(530+h*22,386+rand(h)*18,516+h*22,448+rand(h)*24,'#120a08aa',1.2)

 // Hero Ringbearer silhouette in grey-green Elven cloak lifting the glowing One Ring!
 const lift=sm(4.1,5.25)
 local(646,356,0,()=>{
  c.scale(1.22,1.22)
  const flap=sin(time*4.5)*5
  path(`M-32 4Q-56 -38 ${-46+flap} -78L-12 -96H14L26 -42L20 4Z`,'#2b3026')
  path(`M-32 4Q-56 -38 ${-46+flap} -78L-12 -96`,'#e07a2ecc',1.6)
  dot(0,-108,14,'#1f1714');dot(6,-108,13,'#241c18')
  dot(4,-86,3.4,'#96b884')
  const rY=-124-lift*32
  path(`M10 -86Q28 -102 36 ${rY+12}`,'#2b3026',7)
  dot(36,rY+10,4.5,'#d9b392')
  const rPulse=.92+.18*sin(time*6.2)
  shade(36,rY,78*rPulse,'#e07a2eaa')
  shade(36,rY,34*rPulse,'#fff2b0cc')
  ring(36,rY,9.2,'#f7d060',3.0);ring(36,rY,9.2,'#fff9df',1.2)
 })

 // Rising glowing volcanic ash embers across Mordor
 for(let e=0;e<38;e++){
  const ex=(rand(e*13)*960+sin(time*1.8+e)*28)%960
  const ey=(rand(e*29)*540-time*48+540)%540
  dot(ex,ey,1+rand(e)*2.2,e%3===0?'#fff0a8':'#e07a2e')
 }
 c.restore()
}

// Warm textured watercolour paper grain across all 3 acts
noise(2200,'#3a241818')
```

### O77 · Million Dollar Baby

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Authentic 16-bit arcade fighter drawn on an exact 320x180 pixel buffer and upscaled 3x nearest-neighbour!
const W0=320,H0=180
const off=document.createElement('canvas')
off.width=W0;off.height=H0
const g=off.getContext('2d')
g.imageSmoothingEnabled=false
const px=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}

// Crisp self-drawn 5x7 arcade bitmap font (zero anti-aliasing!)
const GLYPHS={
 A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],
 C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],
 E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],
 G:['01111','10000','10000','10111','10001','10001','01110'],H:['10001','10001','10001','11111','10001','10001','10001'],
 I:['11111','00100','00100','00100','00100','00100','11111'],K:['10001','10010','10100','11000','10100','10010','10001'],
 L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],
 N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],
 P:['11110','10001','10001','11110','10000','10000','10000'],R:['11110','10001','10001','11110','10100','10010','10001'],
 S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],
 U:['10001','10001','10001','10001','10001','10001','01110'],W:['10001','10001','10001','10101','10101','11011','10001'],
 '0':['01110','10011','10101','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],
 '2':['01110','10001','00001','00110','01000','10000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],
 '4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','11110','00001','00001','10001','01110'],
 '6':['01110','10000','11110','10001','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],
 '8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],
 '!':['00100','00100','00100','00100','00100','00000','00100'],'.':['00000','00000','00000','00000','00000','00100','00100'],
 ' ':['00000','00000','00000','00000','00000','00000','00000']
}
const pxText=(str,cx,cy,sc,col,shCol='#120a1c')=>{
 const chars=str.toUpperCase().split('')
 const totW=chars.length*6*sc-sc
 const sx=Math.round(cx-totW/2),sy=Math.round(cy-3.5*sc)
 chars.forEach((ch,idx)=>{
  const bmp=GLYPHS[ch]||GLYPHS[' ']
  for(let r=0;r<7;r++)for(let cl=0;cl<5;cl++){
   if(bmp[r][cl]==='1'){
    px(sx+idx*6*sc+cl*sc+sc,sy+r*sc+sc,sc,sc,shCol)
    px(sx+idx*6*sc+cl*sc,sy+r*sc,sc,sc,col)
   }
  }
 })
}

// Choreography Timeline (1-shot fixed side-on 16-bit fight!)
// Beat 1 (0.0-2.0s): ROUND 1 / FIGHT!, Shadow swings hook, Maggie ducks
// Beat 2 (2.0-3.95s): Maggie double-jab combo (2 HITS!), rising knockout uppercut @ 3.78s with hit-stop + white flash
// Beat 3 (4.0-6.0s): Shadow knocked flying to canvas, huge K.O.! @ 4.6s + WINNER MAGGIE & pixel confetti @ 5.6s
const hit1=time>2.12&&time<2.42,hit2=time>2.78&&time<3.06
const hitStop=time>=3.76&&time<=3.92
const upperHit=time>=3.68&&time<=3.98
const ko=time>=4.02
const shakeX=(hit1||hit2||upperHit)?Math.round(sin(time*95)*(upperHit?5:2)):0
const shakeY=(upperHit)?Math.round(cos(time*85)*3):0

// 1. Dark Purple Arena Backdrop (#1D1435) + Pixel Rafters + Sweeping Spotlight Cones
px(0,0,W0,H0,'#140d26')
px(0,0,W0,74,'#1d1435')
for(let rx=0;rx<W0;rx+=24)px(rx,0,3,52,'#281c47')
// Stepped pixel spotlight shafts from arena ceiling
const spShift=Math.round(sin(time*1.4)*14)
for(let y=0;y<108;y+=2){
 const w1=10+Math.floor(y*.45)
 px(86+spShift-Math.floor(w1/2),y,w1,2,'#2c224d')
 px(234-spShift-Math.floor(w1/2),y,w1,2,'#2c224d')
}
// Animated 3-tier 16-bit Arena Crowd Band (bouncing faster after K.O.!)
const cheerSpd=ko?11:5.5
for(let tier=0;tier<3;tier++){
 const cy=68+tier*11
 for(let i=0;i<38;i++){
  const bx=i*9+(tier%2)*4
  const hop=(Math.floor(time*cheerSpd+i*1.9+tier)%2)*(ko?2:1)
  px(bx,cy-hop,6,7,tier===2?'#362859':tier===1?'#291d47':'#201638')
  px(bx+1,cy-4-hop,4,4,i%7===0?'#e8c266':i%5===0?'#b54a42':'#574285')
  // Camera flashes popping randomly in the dark purple crowd
  if(Math.floor(time*9+i*13+tier*7)%29===0)px(bx+2,cy-5,3,3,'#fff8d6')
 }
}

// 2. Side-on 16-bit Boxing Ring (apron, canvas deck, 3-tier ropes, red & blue corner posts)
const ox=shakeX,oy=shakeY
px(0,114+oy,W0,66,'#1e2947')
px(14+ox,114+oy,292,42,'#364d7d')
px(22+ox,118+oy,276,34,'#47649e')
// Pixel perspective mat stripes & dark blue apron skirt
for(let sx=32;sx<288;sx+=32)px(sx+ox,118+oy,2,34,'#3c568a')
px(0,156+oy,W0,24,'#16203a');px(0,156+oy,W0,3,'#273861')
// Three horizontal ring ropes (red / white / blue) with post pads
const ropes=[[88,'#c9362b','#8c2019'],[99,'#e7dfd1','#a89f90'],[110,'#3569b8','#21457d']]
ropes.forEach(([ry,cTop,cBot])=>{
 px(16+ox,ry+oy,288,2,cTop);px(16+ox,ry+2+oy,288,1,cBot)
})
// Left red & right blue corner posts with 1px highlights
px(10+ox,78+oy,12,48,'#140d26');px(11+ox,79+oy,10,46,'#c9362b');px(12+ox,80+oy,2,44,'#f06e65')
px(298+ox,78+oy,12,48,'#140d26');px(299+ox,79+oy,10,46,'#2d63b8');px(300+ox,80+oy,2,44,'#6da1f2')

// 3. Fighters' Positions & Animation States
const approach=ease(clamp(time/1.4))
const duck=(time>1.55&&time<1.95)?1:0
const jab1=(time>2.05&&time<2.45)?1:0
const jab2=(time>2.72&&time<3.08)?1:0
const upper=(time>3.58&&time<4.12)?1:0
const winDance=ko&&time>4.35
const p1X=Math.round(88+approach*42+(jab1||jab2?14:0)+(upper?18:0)+(winDance?sin(time*10)*2:0))
const p1Y=Math.round(138+(duck?7:0)-(upper&&time>3.72?6:0))

const sHook=(time>1.48&&time<1.88)?1:0
const koFly=ko?ease(clamp((time-4.02)/.52)):0
const p2X=Math.round(230-approach*40+(sHook?-14:0)+(hit1||hit2?7:0)+(upperHit?10:0)+koFly*68)
const p2Y=Math.round(138-(upperHit?10:0)-sin(koFly*pi)*24+(koFly>.65?10:0))
const p2Down=koFly>.62

// Helper: Chunky ~50px tall 16-bit Pixel Boxer Sprite (1px dark outline + 1px highlight)
const drawBoxer=(bx,by,dir,isHero,state)=>{
 const bob=state==='down'?0:Math.floor(time*7)%2
 const x=bx+ox,y=by+oy-bob
 // Oval pixel ground shadow
 px(x-16,142+oy,32,5,'#233357')
 if(state==='down'){
  // Knocked flat on the ring canvas with stars circling head!
  px(x-22,y+2,44,12,'#100b1a');px(x-20,y+4,40,8,'#26345c')
  px(x+14,y,10,10,'#1b2542');px(x-24,y+2,10,8,'#1a243d')
  const stA=time*7
  px(x+18+cos(stA)*8,y-6+sin(stA)*3,3,3,'#f5c53a')
  px(x+18-cos(stA)*8,y-6-sin(stA)*3,3,3,'#fff7c2')
  return
 }
 const robe=isHero?'#258a54':'#253054'
 const robeHi=isHero?'#48c47d':'#41538a'
 const trim=isHero?'#f2ede2':'#7a8ec4'
 const skin=isHero?'#ebbd98':'#39446e'
 const skinSh=isHero?'#c48e6a':'#222947'
 const glove=isHero?'#d93429':'#5a4ca8'
 const gloveHi=isHero?'#ff756b':'#8e7ee0'
 const d=dir
 const lean=state==='duck'?6:0

 // Boots & Legs with 1px dark outlines
 px(x-12,y-8,8,10,'#100b1a');px(x-11,y-7,6,8,isHero?'#e8e2d5':'#1c233d')
 px(x+4,y-8,8,10,'#100b1a');px(x+5,y-7,6,8,isHero?'#e8e2d5':'#1c233d')
 px(x-10,y-18,6,11,skin);px(x+4,y-18,6,11,skin)

 // Emerald-green / Navy Boxing Trunks with white waistband stripe
 px(x-13,y-29,26,13,'#100b1a');px(x-12,y-28,24,11,robe)
 px(x-12,y-28,24,3,trim);px(x-11,y-24,4,6,robeHi)

 // Torso (green satin top with white trim for Maggie, dark shadow torso for Rival)
 px(x-12,y-47+lean,24,20,'#100b1a');px(x-11,y-46+lean,22,18,robe)
 px(x-10,y-45+lean,5,16,robeHi);px(x-2,y-46+lean,4,18,trim)

 // Head with headband/ponytail or shadowy faceless visor
 px(x-8,y-60+lean,16,14,'#100b1a');px(x-7,y-59+lean,14,12,skin)
 px(x-7,y-52+lean,14,5,skinSh)
 if(isHero){
  // Auburn hair + ponytail + determined pixel eye
  px(x-8,y-62+lean,16,5,'#6b3520');px(x-12,y-59+lean,5,8,'#6b3520')
  px(x+2,y-55+lean,2,2,'#140d26')
 }else{
  // Faceless dark-blue shadow fighter with glowing red eye glint
  px(x-8,y-62+lean,16,6,'#161d36');px(x-5,y-55+lean,3,2,'#ff4a4a')
 }

 // Arms & Chunky Boxing Gloves (guard / jab / uppercut / victory raise!)
 if(state==='win'){
  px(x-17,y-64,6,22,skin);px(x+11,y-64,6,22,skin)
  px(x-20,y-72,11,10,'#100b1a');px(x-19,y-71,9,8,glove);px(x-18,y-70,3,3,gloveHi)
  px(x+9,y-72,11,10,'#100b1a');px(x+10,y-71,9,8,glove);px(x+11,y-70,3,3,gloveHi)
 }else if(state==='upper'){
  // Rising knockout uppercut!
  px(x+8*d,y-60,10,20,skin)
  px(x+10*d-5,y-72,13,12,'#100b1a');px(x+10*d-4,y-71,11,10,glove);px(x+10*d-2,y-70,4,3,gloveHi)
  px(x-6*d-4,y-44,10,9,glove)
 }else if(state==='punch'){
  // Extended horizontal jab / hook
  px(x+(d>0?10:-28),y-43+lean,18,6,skin)
  px(x+(d>0?24:-38),y-46+lean,14,12,'#100b1a')
  px(x+(d>0?25:-37),y-45+lean,12,10,glove)
  px(x+(d>0?27:-35),y-44+lean,4,3,gloveHi)
 }else{
  // Classic boxing high guard
  px(x+(d>0?6:-17),y-46+lean,11,10,'#100b1a');px(x+(d>0?7:-16),y-45+lean,9,8,glove);px(x+(d>0?8:-15),y-44+lean,3,2,gloveHi)
  px(x+(d>0?-1:-10),y-41+lean,11,10,'#100b1a');px(x+(d>0?0:-9),y-40+lean,9,8,glove)
 }
}

const p1State=winDance?'win':upper?'upper':(jab1||jab2)?'punch':duck?'duck':'idle'
const p2State=p2Down?'down':sHook?'punch':'idle'
drawBoxer(p1X,p1Y,1,true,p1State)
drawBoxer(p2X,p2Y,-1,false,p2State)

// 4. Pixel Hit Sparks & Hit-Stop White Impact Flash!
if(hit1||hit2||upperHit){
 const hx=Math.round((p1X+p2X)/2)+4,hy=upperHit?86:98
 if(hitStop)px(0,0,W0,H0,'#ffffff66')
 for(let sp=0;sp<8;sp++){
  const a=sp*pi/4+time*4,rad=upperHit?18:11
  px(hx+cos(a)*rad,hy+sin(a)*rad,3,3,'#ff5733')
  px(hx+cos(a)*rad*.55,hy+sin(a)*rad*.55,4,4,'#f5c53a')
 }
 px(hx-5,hy-5,10,10,'#fffce6')
}

// 5. 16-bit Arcade HUD: Dual Health Bars (#F5C53A + red damage trail), Timer & Nameplates
const p1Hp=.84
const p2Hp=clamp(1-(time>2.12?.24:0)-(time>2.78?.28:0)-(time>3.74?.48:0))
const p2Trail=clamp(1-ease(clamp((time-2.12)/.45))*.24-ease(clamp((time-2.78)/.45))*.28-ease(clamp((time-3.74)/.55))*.48)

px(14,10,120,12,'#100b1a');px(15,11,118,10,'#f2e5c6');px(16,12,116,8,'#3a1420')
const w1=Math.round(116*p1Hp)
px(16+116-w1,12,w1,8,'#f5c53a');px(16+116-w1,12,w1,3,'#fff0a6')
px(186,10,120,12,'#100b1a');px(187,11,118,10,'#f2e5c6');px(188,12,116,8,'#3a1420')
const wt=Math.round(116*p2Trail),w2=Math.round(116*p2Hp)
if(wt>0)px(188,12,wt,8,'#d93028')
if(w2>0){px(188,12,w2,8,'#f5c53a');px(188,12,w2,3,'#fff0a6')}

px(142,6,36,22,'#100b1a');px(143,7,34,20,'#f5c53a');px(145,9,30,16,'#1d1435')
const secLeft=ko?51:Math.max(51,59-Math.floor(time*2))
pxText(String(secLeft),160,17,2,'#fff3c4')
pxText('MAGGIE',42,28,1,'#7cf29f')
pxText('SHADOW',278,28,1,'#94a9ff')
pxText('TITLE BOUT',160,33,1,'#e8c468')

// Dynamic Arcade Callouts: ROUND 1 -> FIGHT! -> 2 HITS / 3 HITS! -> K.O.! + WINNER MAGGIE
if(time<.92){
 pxText('ROUND 1',160,64,3,'#f5c53a')
}else if(time<1.55){
 pxText('FIGHT!',160,64,4,'#ff6b35')
}else if(time>2.12&&time<4.02){
 const hits=time>3.68?'3 HITS!':time>2.78?'2 HITS!':'1 HIT!'
 pxText(hits,74,52,2,'#f5c53a')
}else if(ko){
 const kPop=ease(clamp((time-4.02)/.26))
 const kSc=kPop>.55?4:3
 px(88,42,144,38,'#100b1add');px(90,44,140,34,'#f5c53a');px(92,46,136,30,'#1d1435')
 pxText('K.O.!',160,62,kSc,'#ff4a30')
 pxText('K.O.!',159,61,kSc,'#ffd866')
 if(time>4.5){
  if(time>4.95||Math.floor(time*6)%2===0)pxText('WINNER MAGGIE',160,168,2,'#fff3c4')
  for(let cf=0;cf<34;cf++){
   const cfx=(rand(cf*13)*320+sin(time*3+cf)*14)%320
   const cfy=(rand(cf*29)*160+(time-4.4)*64)%176
   px(cfx,cfy,3,3,cf%3===0?'#f5c53a':cf%2?'#7cf29f':'#ff5c5c')
  }
 }
}

// Blit the exact 320x180 pixel buffer onto the 960x540 canvas with ZERO anti-aliasing!
c.save()
c.imageSmoothingEnabled=false
c.drawImage(off,0,0,960,540)
c.restore()

// Crisp CRT Scanlines (alternate horizontal lines ~15% darker)
for(let y=0;y<540;y+=3)box(0,y,960,1.2,'rgba(8,5,16,0.22)')
```

### O78 · Crash

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
// One continuous J. Michael Muro camera move: high freeway interchange -> tilt down past crash -> pan & rack-focus tight onto hero under sodium lamp!
const tiltP=sm(.15,2.35),panRight=sm(1.85,4.15),rackHero=sm(3.35,5.35)
const camX=345+panRight*245+rackHero*24,camY=172+tiltP*136+rackHero*38
const camS=1.18-.14*tiltP+.28*rackHero

// Deep cyan-tinged LA night sky (#070E18 — never muddy grey)
bg('#060c14')
c.save()
c.translate(480,270);c.scale(camS,camS);c.translate(-camX,-camY)

// Atmospheric sodium-vapour orange (#F2A24A) vs cyan neon (#3FD0D8) city glow dome
box(-140,-120,1360,520,grad('#07101c','#16222e',420))
shade(680,180,380,'#f2a24a2c');shade(260,160,320,'#3fd0d822')

// Distant Downtown Los Angeles night skyline silhouettes with amber & cyan windows
for(let i=0;i<26;i++){
 const bx=-80+i*48,bh=56+rand(i*7)*142,bw=40
 box(bx,232-bh,bw,bh,'#0a1320')
 if(i%4===1)line(bx+4,234-bh,bx+bw-4,234-bh,'#3fd0d888',2)
 for(let j=0;j<9;j++){
  if(rand(i*17+j)>.58)box(bx+6+(j%3)*10,242-bh+j*13,5,6,j%2?'#f2a24a77':'#3fd0d866')
 }
}

// UPPER THIRD: LA Four-Level Freeway Interchange Overpasses with Continuous Long-Exposure Light Ribbons!
// Concrete freeway pillars & curved bridge decks washed in warm sodium orange
for(const px of [40,220,430,660,890])box(px,158,24,186,'#141c26')
path('M-120 142Q380 86 1120 132L1120 176Q380 132 -120 192Z','#131b26')
path('M-120 206Q460 156 1120 198L1120 242Q460 202 -120 256Z','#182230')
line(-120,142,1120,132,'#f2a24a44',2.2);line(-120,206,1120,198,'#3fd0d844',1.8)

// Continuous unbroken long-exposure headlight (#FFF4E0) & taillight (#E0303A) ribbons (~1/150 frame width)
const drawRibbon=(y0,y1,cy,col,core,lw,dir,phaseOff)=>{
 const prog=(time*.38+phaseOff)%1.5
 const xA=dir>0?(-180+prog*1050):(1180-prog*1050)
 const xB=xA-dir*420
 const g=c.createLinearGradient(xB,y0,xA,y0)
 g.addColorStop(0,col+'00');g.addColorStop(.55,col+'bb');g.addColorStop(.92,col+'ff');g.addColorStop(1,'#ffffff')
 c.save();c.lineCap='round'
 // Outer bloom ribbon
 c.strokeStyle=g;c.lineWidth=lw*2.8;c.globalAlpha=.32
 c.beginPath();c.moveTo(xB,y0);c.quadraticCurveTo((xA+xB)/2,cy,xA,y1);c.stroke()
 // Main luminous ribbon
 c.globalAlpha=1;c.lineWidth=lw
 c.beginPath();c.moveTo(xB,y0);c.quadraticCurveTo((xA+xB)/2,cy,xA,y1);c.stroke()
 // Hot inner filament core
 c.strokeStyle=core;c.lineWidth=lw*.35
 c.beginPath();c.moveTo(xB+(xA-xB)*.45,y0);c.quadraticCurveTo((xA+xB)/2,cy,xA,y1);c.stroke()
 // Leading hot specular lens flare
 shade(xA,y1,24,col+'88')
 c.restore()
}
for(let r=0;r<12;r++){
 const topBridge=r<6,isRed=r%2===0
 const yb=topBridge?(150+(r%3)*8):(212+(r%3)*9)
 drawRibbon(yb,yb+sin(r)*5,yb-22,isRed?'#e0303a':'#fff4e0',isRed?'#ffc4c8':'#ffffff',3.2,isRed?-1:1,r*.21)
}

// MID-GROUND: Wet Los Angeles Avenue, Sodium-Washed Shopfronts & Cyan Neon Signs
box(-120,242,1300,136,'#101822')
// Lit shopfront blocks washed in warm sodium orange (#F2A24A) & cyan neon (#3FD0D8)
const shops=[[30,138,'#f2a24a','MOTEL'],[210,162,'#3fd0d8','24H DINER'],[415,126,'#f2a24a','LIQUOR'],[745,152,'#3fd0d8','AUTO']]
shops.forEach(([sx,sw,sc,lbl],i)=>{
 box(sx,254,sw,118,'#161f2b')
 box(sx+10,296,sw-20,66,i%2?'#f2a24a2c':'#3fd0d822')
 frameBox(sx+10,296,sw-20,66,sc+'55',1.5)
 // Glowing vertical/horizontal neon sign
 c.save();c.shadowColor=sc;c.shadowBlur=18
 box(sx+16,264,sw-32,20,'#090f18',3);frameBox(sx+16,264,sw-32,20,sc,1.6)
 text(lbl,sx+sw/2,279,11,sc,'Helvetica Neue',700)
 c.restore()
})

// Rain-slick wet asphalt street & sidewalk curb (y >= 368)
box(-140,368,1360,240,grad('#121a24','#070c14',240))
box(-140,366,1360,8,'#2c3642')

// Crash / Police Tape Scene on left-mid street (seen during Beat 2 pan!)
const strobe=Math.floor(time*7.5)%2
const policeCol=strobe?'#ff2e3a':'#2e8bff'
local(324,394,0,()=>{
 // Angled crashed sedan silhouette + hood steam
 path('M-84 8V-18L-44 -22L-18 -46H34L62 -20L88 -12V8Z','#0b111a')
 path('M-34 -22L-14 -40H30L48 -22Z','#1f2d3e')
 dot(-52,8,13,'#070a0f');dot(52,8,13,'#070a0f')
 // Bright warm headlights casting wet beam on asphalt
 shade(88,-4,36,'#fff4e088');path('M88 -4L210 -22L210 26Z','#fff4e01c')
 // Flashing red/blue police lightbar on cruiser behind
 shade(-118,-42,84,policeCol+'44');box(-132,-46,28,6,policeCol,2)
 // Yellow crime/accident caution tape stretching across foreground
 line(-164,18,128,8,'#f2c438cc',3.5)
 for(let t=-150;t<120;t+=22)line(t,18-(t+164)*.03,t+8,18-(t+164)*.03,'#1a1408',3.5)
})

// Wet Asphalt Specular Reflections (sodium orange, cyan neon, red/blue police strobe)
for(let j=0;j<58;j++){
 const rx=-60+rand(j*13)*1180,ry=382+rand(j*17)*154
 const rw=26+rand(j*19)*92
 const rc=j%5===0?policeCol+'44':j%3===0?'#f2a24a44':j%2?'#3fd0d833':'#e0303a38'
 box(rx+sin(time*2.2+j)*6,ry,rw,2.2,rc)
}

// Sodium-Vapour Streetlamps lining the avenue — Hero stands sharp inside the right-center lamp cone!
const lampXs=[128,452,658,920]
lampXs.forEach((lx,i)=>{
 const isHeroLamp=(i===2)
 line(lx,376,lx,178,'#18202c',4.2);line(lx,178,lx-34,174,'#18202c',3)
 const bx=lx-34,by=176
 // Two-level warm sodium bloom (#F2A24A)
 shade(bx,by,isHeroLamp?145:92,'#f2a24a44')
 shade(bx,by,isHeroLamp?52:34,'#ffd89c77')
 dot(bx,by,5,'#fff4dc')
 // Volumetric downward sodium light cone
 path(`M${bx} ${by}L${bx+136} 472L${bx-136} 472Z`,isHeroLamp?'#f2a24a24':'#f2a24a12')
})

// HERO FIGURE standing sharp in the glowing golden sodium cone (x = 624), lifting arm to catch falling snow!
const catchSnow=sm(3.85,5.3)
local(624,442,0,()=>{
 // Soft ground shadow on wet pavement
 c.beginPath();c.ellipse(0,18,32,8,0,0,pi*2);c.fillStyle='#05080faa';c.fill()
 // Dark wool winter overcoat silhouette with warm sodium rim light on shoulders
 path('M-24 14L-28 -78Q-14 -92 0 -92Q14 -92 28 -78L24 14Z','#10161f')
 path('M-28 -78Q-14 -92 0 -92Q14 -92 28 -78','#f2a24a99',2)
 // Hand-knit deep-teal scarf (#287A82) draped around neck & fluttering gently
 path('M-18 -86Q0 -76 18 -86L22 -70Q0 -62 -18 -72Z','#287a82')
 path(`M8 -74L${18+sin(time*2.1)*4} -36L6 -34L2 -72Z`,'#1f6168')
 // Head tilted gently upward watching the rare Los Angeles snow
 c.beginPath();c.ellipse(0,-108,14,17,-.12,0,pi*2);c.fillStyle='#141b24';c.fill()
 path('M-12 -118Q0 -126 12 -116','#f2a24a88',1.6)
 // Right arm lifting gracefully upward into the golden light cone to catch a snowflake
 const ax=26+catchSnow*16,ay=-58-catchSnow*46
 path(`M20 -78Q34 -72 ${ax} ${ay}`,'#10161f',8)
 path(`M20 -78Q34 -72 ${ax} ${ay}`,'#f2a24a66',1.4)
 dot(ax,ay,4.8,'#d4a684')
 // Tiny illuminated snowflake landing softly on the upturned palm
 if(catchSnow>.65)dot(ax+2,ay-6-(1-catchSnow)*20,2,'#fff8e6')
})

// THREE-LAYER SOFT SNOW STREAKS — ONLY visible inside the warm streetlamp & headlight cones!
for(let i=0;i<260;i++){
 const layer=i%3
 const spd=42+layer*30
 const sx=((rand(i*7)*1240+sin(time*1.1+i)*24+time*(8+layer*6))%1240)-120
 const sy=((rand(i*13)*560+time*spd)%560)-40
 let vis=0
 for(const lx of lampXs){
  const cx=lx-34
  if(sy>172&&sy<486){
   const coneW=32+(sy-172)*.5
   const dx=Math.abs(sx-cx)
   if(dx<coneW)vis=Math.max(vis,(1-dx/coneW)*(1-(sy-172)/355))
  }
 }
 if(vis>.06){
  const a=clamp(vis*(.75+layer*.35))
  c.save();c.strokeStyle=`rgba(255,244,224,${a.toFixed(2)})`;c.lineWidth=1.2+layer*.75;c.lineCap='round'
  c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+2.5+layer,sy+6+layer*3.5);c.stroke()
  c.restore()
 }
}

// Horizontal Anamorphic Blue Lens Flare Streaks across bright freeway headlights & police strobe
const flareY=174+sin(time*.9)*4
const flG=c.createLinearGradient(80,flareY,960,flareY)
flG.addColorStop(0,'#3fd0d800');flG.addColorStop(.5,'#3fd0d855');flG.addColorStop(1,'#3fd0d800')
box(80,flareY-2,880,4,flG)

c.restore() // end continuous camera

// Foreground Out-of-Focus Edge Bokeh Discs + Subtle Cinema Vignette + Moving Film Grain
const bokeh=[[64,468,46,'#f2a24a'],[894,452,58,'#e0303a'],[118,86,38,'#3fd0d8'],[866,104,48,'#f2a24a'],[748,492,36,'#ff4a58']]
bokeh.forEach(([bx,by,br,bc],i)=>{
 const px=bx+sin(time*.6+i)*14,py=by+cos(time*.5+i)*9
 shade(px,py,br,bc+'32');ring(px,py,br*.82,bc+'3a',1.6)
})
const vig=c.createRadialGradient(480,270,220,480,270,560)
vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#04080f77')
box(-40,-40,1040,620,vig)
noise(2200,'#ffffff12')
```

### O79 · The Departed

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const spray1=sm(.05,1.85),spray2=sm(1.55,3.35),ratRun=sm(2.2,4.45),settle=sm(4.2,5.8)
const camS=1+.12*sm(1.5,3.4)-.08*settle
const camX=480-28*(1-sm(1.5,3.4))+34*sm(1.5,3.4)-16*settle

// Bright soft raking daylight Boston red-brick wall (#7A3224 — never a dark wall!)
bg('#7a3224')
c.save()
c.translate(480,270);c.scale(camS,camS);c.translate(-camX,-270)

// 1. Base Old Boston Red-Brick Masonry with weathered variation & mortar grooves
for(let r=-1;r<21;r++){
 const by=r*27
 for(let col=-1;col<13;col++){
  const bx=col*86+(r%2)*43-18
  const n=rand(r*31+col*11)
  const bcol=n>.72?'#8c3d2d':n>.42?'#7a3224':n>.18?'#6b2a1e':'#5e241a'
  box(bx+2,by+2,82,23,bcol,1.5)
  // Upper-left brick relief highlight catching raking daylight
  line(bx+3,by+3,bx+82,by+3,'#a8564244',1.2)
 }
 line(-60,by,1040,by,'#42241c',2.6)
}
// Vertical mortar joints
for(let r=-1;r<21;r++){
 const by=r*27
 for(let col=-1;col<13;col++){
  const bx=col*86+(r%2)*43-18
  line(bx,by,bx,by+27,'#42241c',2.4)
 }
}

// 2. Rough Brushed Cream Paint Patch under the main stencil piece (#E2D6BE)
local(374,274,0,()=>{
 path('M-282 -196L262 -208L286 -64L274 166L138 194L-246 184L-296 34Z','#e2d6beee')
 // Brush-roller ragged edges around the cream patch
 for(let i=0;i<36;i++){
  const ang=i*pi*2/36
  box(cos(ang)*272-12,sin(ang)*188-8,28+rand(i*7)*22,12+rand(i*11)*10,'#e2d6becc',2)
 }
})

// Helper: stencil overspray scatter mist around cut edges
const overspray=(cx,cy,rx,ry,n,col,seed)=>{
 for(let i=0;i<n;i++){
  const a=rand(i*17+seed)*pi*2,d=.65+rand(i*23+seed)*.55
  dot(cx+cos(a)*rx*d,cy+sin(a)*ry*d,.7+rand(i*7)*1.4,col)
 }
}

// 3. Multi-Layer Street Stencil Mural (spraying on layer-by-layer with visible aerosol mist & stencil bridges!)
// LAYER A: Mid-Grey (#8C8A85) & Black (#151312) Boston State House Classical Pediment & Golden Dome (#C99A2E)
const domeP=sm(.12,1.55)
if(domeP>.02){
 c.save();c.globalAlpha=domeP
 local(268,256,0,()=>{
  // Soft overspray mist beneath golden dome
  overspray(0,-58,92,62,120,'#c99a2e44',1)
  // Golden Dome with horizontal & vertical stencil bridge gaps!
  path('M-68 -24Q-68 -112 0 -112Q68 -112 68 -24Z','#c99a2e')
  // Stencil bridges cutting cleanly across dome
  box(-4,-114,7,92,'#e2d6be');box(-72,-66,144,5,'#e2d6be')
  // Golden cupola lantern spire
  box(-10,-138,20,26,'#c99a2e');path('M-13 -138L0 -158L13 -138Z','#151312')
  // Classical grey portico & black shadow colonnade
  box(-112,-22,224,18,'#8c8a85');box(-104,-4,208,72,'#151312')
  for(let col=-4;col<=4;col++)box(col*22-5,-2,10,66,'#8c8a85')
  // Distant Boston skyline stencil silhouettes flanking left
  box(-156,-12,38,80,'#8c8a85');box(-152,2,10,12,'#e2d6be');box(-136,2,10,12,'#e2d6be')
 })
 c.restore()
}

// LAYER B: Heavy Black Wrought-Iron Balcony Railing across the foreground (#151312)
const railP=sm(.65,1.95)
if(railP>.02){
 c.save();c.beginPath();c.rect(76,300,564*railP,210);c.clip()
 box(86,338,538,14,'#151312',1)
 box(86,442,538,12,'#151312',1)
 for(let b=0;b<11;b++){
  const rx=104+b*50
  box(rx,352,11,116,'#151312')
  // Stencil decorative iron rings between vertical balusters
  if(b<10)ring(rx+25,368,10,'#151312',4)
 }
 overspray(350,344,240,18,110,'#15131233',2)
 c.restore()
}

// LAYER C: Undercover Mole Silhouette holding flip phone to ear + ringing signal arcs!
const moleP=sm(1.1,2.35)
if(moleP>.02){
 const phoneDrop=sm(4.1,5.1) // lowers flip phone slightly at climax
 c.save();c.globalAlpha=moleP
 local(526,334,0,()=>{
  overspray(0,-60,64,95,90,'#15131230',3)
  // Stenciled dark jacket & grey highlight shoulder layer with stencil bridge gaps
  path('M-56 108L-48 -24Q-24 -42 0 -42Q24 -42 48 -24L56 108Z','#151312')
  path('M-34 -34L-18 -20L-26 42L-44 26Z','#8c8a85') // grey jacket highlight stencil
  // White shirt collar & skinny tie stencil cutout
  path('M-14 -40L0 -18L14 -40Z','#e2d6be');path('M-4 -22H4L7 32L0 42L-7 32Z','#151312')
  // Stenciled profile head with sharp brow & eyes darting sideways
  path('M-22 -48Q-28 -96 0 -100Q28 -96 24 -48Q12 -38 -12 -38Z','#151312')
  path('M-14 -82Q0 -88 14 -82L12 -52Q0 -46 -12 -52Z','#8c8a85')
  dot(-6,-70,3,'#151312');dot(8,-70,3,'#151312')
  // Hand gripping classic 2006 silver/black flip phone (held to ear, lowering slightly in Beat 3)
  local(28,-62+phoneDrop*28,.22+phoneDrop*.45,()=>{
   box(-5,-22,12,24,'#151312',2);box(-3,-18,8,10,'#8c8a85')
   line(4,-22,6,-34,'#151312',2.5)
   // Ringing stencil arcs pulsing during Beat 2
   const ringVis=sm(1.9,2.5)*(1-phoneDrop)
   if(ringVis>.05){
    for(let a=1;a<=3;a++){
     const rPop=((time*2.6+a*.33)%1)
     ring(10,-16,10+rPop*26,'#c3261f',2.2,-.8,.8)
    }
   }
  })
 })
 c.restore()
}

// LAYER D: Banksy-Style Stenciled Black Rat scurrying across the iron railing toward the State House Dome!
const ratVis=sm(1.65,2.25)
if(ratVis>.02){
 // Discrete stencil-stepped scurry along the top iron bar from left to right!
 const stepProg=Math.floor(ratRun*12)/12
 const rx=154+stepProg*196,ry=338
 c.save();c.globalAlpha=ratVis
 local(rx,ry,0,()=>{
  // Curled rat tail draping down over rail
  path('M-42 -8Q-86 -6 -104 28Q-114 52 -84 62','#151312',5.5)
  // Chunky arched Banksy rat silhouette with grey back highlight & stencil bridges
  path('M-46 -4Q-42 -58 8 -62Q58 -64 84 -32L106 -20L84 -8Q60 -2 36 0H-46Z','#151312')
  path('M-18 -44Q18 -54 52 -36Q20 -34 -18 -44Z','#8c8a85') // stencil highlight cutout
  // Rounded rat ears & crisp cream cutout eye
  dot(36,-62,13,'#151312');dot(54,-56,11,'#151312')
  dot(36,-62,5,'#8c8a85');dot(74,-32,3.8,'#e2d6be')
  // Scurrying feet alternating on steps
  const stride=(Math.floor(ratRun*12)%2)?6:-6
  path(`M-22 0L${-28+stride} 9M22 0L${28-stride} 9M54 -4L${62+stride} 7`,'#151312',4)
 })
 c.restore()
}

// LAYER E: Hand-Sprayed Red Stencil Slogan ("WHO'S THE RAT?") + Dripping Crimson Paint (#C3261F)
const sloganP=sm(1.85,3.2)
if(sloganP>.02){
 c.save();c.globalAlpha=sloganP
 local(264,104,-.045,()=>{
  overspray(0,0,175,32,140,'#c3261f38',4)
  c.save();c.beginPath();c.rect(-190,-40,380*sloganP,90);c.clip()
  text("WHO'S THE RAT?",0,10,36,'#c3261f','Arial Black',900)
  // Vertical stencil bridges cutting through letters so it looks genuinely stenciled!
  for(let b=-148;b<=148;b+=38)box(b,-24,2.8,44,'#e2d6beaa')
  c.restore()
  // Gravity paint drips running slowly down from letters into brick joints
  const dripGrow=sm(2.3,4.8)
  for(let d=0;d<11;d++){
   const dx=-146+d*29,dl=(12+rand(d*13)*52)*dripGrow
   box(dx,16,2.6,dl,'#c3261fdd',1.2);dot(dx+1.3,16+dl,2.2,'#c3261f')
  }
 })
 // Black paint drips below the balcony railing
 const bDrip=sm(1.5,4.2)
 for(let d=0;d<14;d++){
  const dx=102+rand(d*19)*490,dl=(10+rand(d*7)*58)*bDrip
  box(dx,350,2.5,dl,'#151312cc',1)
 }
 c.restore()
}

// 4. Right Side: Torn Halftone Wheatpaste Poster stuck directly on the weathered red brick
local(792,268,.035,()=>{
 c.save();c.shadowColor='#240e0966';c.shadowBlur=12;c.shadowOffsetX=4;c.shadowOffsetY=5
 // Ragged torn paper silhouette
 path('M-112 -184L104 -188L114 -52L96 18L110 156L48 182L-24 158L-84 180L-114 134L-98 14Z','#dfd4bc')
 c.restore()
 // High-contrast black & crimson halftone graphic inside poster
 box(-94,-162,188,214,'#18181a')
 // Crossed Boston streets / silhouette graphic & halftone dot field
 path('M-94 -162L94 52M94 -162L-94 52','#c3261f',22)
 for(let r=0;r<14;r++)for(let cl=0;cl<12;cl++){
  if((r+cl)%2===0)dot(-84+cl*15.5,-152+r*15.5,2.4,'#dfd4bc22')
 }
 text('THE',0,-86,30,'#dfd4bc','Arial Black',900)
 text('DEPARTED',0,-46,31,'#dfd4bc','Arial Black',900)
 text('SOUTH BOSTON',0,104,19,'#18181a','Arial Black',900)
 text('NO RATS · 2006',0,132,14,'#c3261f','Helvetica Neue',800)
 // Paste wrinkles & folded torn corner
 line(-94,-32,102,-46,'#5c4e3d44',1.8);line(-86,62,98,48,'#5c4e3d44',1.6)
})

// 5. CRITICAL MATERIALITY: Brick mortar joints, relief cracks & rain streaks showing THROUGH the paint so paint sinks into bricks!
for(let r=-1;r<21;r++){
 const by=r*27
 line(-60,by,1040,by,'#381c1466',2.2)
 for(let col=-1;col<13;col++){
  const bx=col*86+(r%2)*43-18
  line(bx,by,bx,by+27,'#381c1455',1.9)
 }
}
// Subtle vertical rainwater weathering streaks down the whole brick facade
for(let w=0;w<18;w++)box(rand(w*11)*960,0,14+rand(w*7)*36,540,'#1f0e0a14')

// Brief police cruiser red/blue light wash sweeping across the wall during Beat 2 rat scurry!
const copFlash=sm(2.55,2.85)*(1-sm(3.65,4.05))
if(copFlash>.02){
 const isRed=Math.floor(time*8)%2===0
 c.save();c.globalAlpha=copFlash
 shade(isRed?220:720,270,420,isRed?'#dc262644':'#2676f544')
 c.restore()
}

// Soft raking daylight diagonal glow + gently swaying overhead telephone-wire shadow across the wall!
const wireSway=sin(time*1.4)*14
path(`M-60 ${118+wireSway*.5}Q480 ${186+wireSway} 1020 ${136+wireSway*.6}`,'#1f0f0b33',5.5)
path(`M-60 ${146+wireSway*.4}Q480 ${212+wireSway*.9} 1020 ${168+wireSway*.5}`,'#1f0f0b28',3.8)
const sunRake=c.createLinearGradient(0,0,960,540)
sunRake.addColorStop(0,'#fff2d418');sunRake.addColorStop(.5,'#ffffff00');sunRake.addColorStop(1,'#1c0c081c')
box(-60,-40,1080,620,sunRake)

c.restore() // end camera
noise(2400,'#26140e1a')
```

### O80 · No Country for Old Men

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Roger Deakins West Texas Dusk Highway in real-time Three.js (EV1-standard CanvasTextures + keyframed telephoto blocking + dispose)
const createdTex=[]
function surface(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h
 const p=pg.getContext('2d');paint(p,w,h)
 const map=new T.CanvasTexture(pg);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 createdTex.push(map);return map
}
const ramp=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}

// 1. Procedural High-DPI CanvasTextures (created ONCE at setup, disposed cleanly in dispose())
// (A) West Texas Dusk Sky Dome Backdrop: dusty ochre #D8A060 at horizon up to pale cream & cool dusk taupe, lit-from-below streak clouds
const skyMap=surface(1024,512,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#5d5b5a')
 g.addColorStop(.32,'#8f857b')
 g.addColorStop(.60,'#d4c09e')
 g.addColorStop(.82,'#d8a060')
 g.addColorStop(1,'#9c6b42')
 p.fillStyle=g;p.fillRect(0,0,w,h)
 // Thin elongated horizontal dusk clouds lit warmly on their undersides (Deakins restraint, zero neon orange!)
 for(let i=0;i<22;i++){
  const cx=rand(i*17)*w,cy=90+rand(i*23)*290,cw=130+rand(i*11)*280,ch=8+rand(i*7)*18
  const cg=p.createLinearGradient(cx,cy-ch,cx,cy+ch)
  cg.addColorStop(0,'rgba(72,64,62,0.34)');cg.addColorStop(.65,'rgba(110,88,72,0.22)');cg.addColorStop(1,'rgba(232,188,128,0.42)')
  p.fillStyle=cg;p.beginPath();p.ellipse(cx,cy,cw*.5,ch*.5,0,0,pi*2);p.fill()
 }
 // Compact horizon sun glow (< 10% of frame)
 const sg=p.createRadialGradient(w*.515,h*.85,6,w*.515,h*.85,115)
 sg.addColorStop(0,'rgba(255,248,224,0.95)');sg.addColorStop(.28,'rgba(240,196,126,0.52)');sg.addColorStop(1,'rgba(216,160,96,0)')
 p.fillStyle=sg;p.fillRect(0,0,w,h)
})

// (B) Arid West Texas Hardpan Earth Texture (#2A2622 base with pebbles, ochre dust & dry scrub soil)
const desertMap=surface(1024,1024,(p,w,h)=>{
 p.fillStyle='#4a3c30';p.fillRect(0,0,w,h)
 for(let i=0;i<28000;i++){
  const x=rand(i*13)*w,y=rand(i*29)*h,s=1+rand(i*7)*3.2
  p.fillStyle=i%4===0?'#2a262288':i%3===0?'#6e594566':i%2?'#594a3c55':'#8a735844'
  p.fillRect(x,y,s,s)
 }
 // Subtle dry wind-scoured erosion streaks
 for(let s=0;s<40;s++){
  p.fillStyle='rgba(36,30,26,0.12)';p.fillRect(0,rand(s*41)*h,w,4+rand(s)*16)
 }
})
desertMap.wrapS=desertMap.wrapT=T.RepeatWrapping;desertMap.repeat.set(9,9)

// (C) Cracked West Texas Asphalt Highway Texture (faded dashed yellow center line, sandy edges, tar cracks)
const roadMap=surface(512,1024,(p,w,h)=>{
 p.fillStyle='#2f2b28';p.fillRect(0,0,w,h)
 // Sandy dust blown across asphalt shoulders
 const shL=p.createLinearGradient(0,0,90,0);shL.addColorStop(0,'#5e4c3c');shL.addColorStop(1,'rgba(94,76,60,0)')
 p.fillStyle=shL;p.fillRect(0,0,90,h)
 const shR=p.createLinearGradient(w,0,w-90,0);shR.addColorStop(0,'#5e4c3c');shR.addColorStop(1,'rgba(94,76,60,0)')
 p.fillStyle=shR;p.fillRect(w-90,0,90,h)
 // Fine asphalt aggregate grit
 for(let i=0;i<16000;i++){
  p.fillStyle=i%2?'rgba(18,16,15,0.22)':'rgba(155,142,126,0.12)'
  p.fillRect(rand(i*11)*w,rand(i*19)*h,2,2)
 }
 // Tar-sealed transverse & longitudinal cracks
 p.strokeStyle='#171412aa';p.lineWidth=2.5
 for(let c0=0;c0<14;c0++){
  const cy=c0*74+rand(c0*7)*30
  p.beginPath();p.moveTo(48+rand(c0)*80,cy)
  p.lineTo(240+rand(c0+3)*90,cy+12);p.lineTo(440-rand(c0+5)*70,cy-6);p.stroke()
 }
 // Weathered white shoulder lines & faded dashed West Texas yellow center stripes
 p.fillStyle='rgba(205,194,174,0.42)';p.fillRect(34,0,8,h);p.fillRect(w-42,0,8,h)
 p.fillStyle='rgba(204,162,76,0.72)'
 for(let y=24;y<h;y+=128)p.fillRect(w/2-7,y,14,68)
})
roadMap.wrapS=roadMap.wrapT=T.RepeatWrapping;roadMap.repeat.set(1,16)

// (D) Multi-Sigma Soft Directional Long-Shadow Plane Texture (stretching straight toward the lens!)
const longShadowMap=surface(128,512,(p,w,h)=>{
 for(const [blur,alpha] of [[16,.38],[7,.44]]){
  p.save();p.filter=`blur(${blur}px)`;p.fillStyle=`rgba(18,14,12,${alpha})`
  p.beginPath();p.moveTo(w*.34,12);p.lineTo(w*.66,12);p.lineTo(w*.84,h-14);p.lineTo(w*.16,h-14);p.closePath();p.fill()
  p.restore()
 }
})

// 2. Atmospheric Lighting & Sky Backdrop (Roger Deakins neutral low-saturation dusk lighting)
scene.background=new T.Color(0xc99c68)
scene.fog=new T.FogExp2(0xc49868,.0135)
key.color.setHex(0xffd79a);key.intensity=3.6;key.position.set(1.2,2.1,-68)
const rimLight=new T.DirectionalLight(0xe8b474,2.4);rimLight.position.set(-1.5,1.4,-55);scene.add(rimLight)
const amb=new T.HemisphereLight(0xd4b68c,0x2a241f,.72);scene.add(amb)

// Distant Sky Backdrop Plane (fills upper ~60% of frame)
const skyPlane=new T.Mesh(new T.PlaneGeometry(240,104),new T.MeshBasicMaterial({map:skyMap,fog:false,depthWrite:false}))
skyPlane.position.set(0,30,-96);scene.add(skyPlane)

// Low Horizon Sun Disc (just 1.5 deg above ridge)
const sunDisc=new T.Mesh(new T.SphereGeometry(2.35,28,20),new T.MeshBasicMaterial({color:0xfff7dc,fog:false}))
sunDisc.position.set(1.3,1.75,-88);scene.add(sunDisc)

// 3. Textured Desert Floor & Cracked West Texas Two-Lane Highway
const ground=new T.Mesh(new T.PlaneGeometry(220,220),new T.MeshStandardMaterial({map:desertMap,roughness:.96,metalness:0}))
ground.rotation.x=-pi/2;ground.position.set(0,-1.08,-45);scene.add(ground)

const road=new T.Mesh(new T.PlaneGeometry(4.4,170),new T.MeshStandardMaterial({map:roadMap,roughness:.92,metalness:.03}))
road.rotation.x=-pi/2;road.position.set(0,-1.05,-46);scene.add(road)

// Distant Sculpted West Texas Mesas & Ridges with Subtle Sun-Burned Rim Edge
const ridgeMat=new T.MeshStandardMaterial({color:0x3f332c,roughness:.96})
const rimBurnMat=new T.MeshBasicMaterial({color:0xebb878,transparent:true,opacity:.45})
;[[-36,1.6,-76,46,6.8,10],[38,2.1,-82,52,8.4,12],[-6,.6,-84,32,3.4,8],[16,.9,-80,24,4.2,8]].forEach(([x,y,z,w,h,d])=>{
 const m=new T.Mesh(new T.CylinderGeometry(w*.34,w*.56,h,7),ridgeMat)
 m.scale.set(1,1,.32);m.position.set(x,y-1.1,z);group.add(m)
 const burn=new T.Mesh(new T.BoxGeometry(w*.62,.14,.4),rimBurnMat)
 burn.position.set(x,y-1.1+h*.5,z+1.4);group.add(burn)
})

// 4. Receding Wooden Utility Poles, Sagging Power Lines (TubeGeometry), Fence Posts & Hundreds of Desert Scrub Clumps
const woodMat=new T.MeshStandardMaterial({color:0x2b221d,roughness:.95})
const wireMat=new T.MeshBasicMaterial({color:0x1e1816})
const scrubMats=[0x464a38,0x3c4232,0x52523d,0x38362a].map(col=>new T.MeshStandardMaterial({color:col,roughness:.96}))
const poleTopsL=[],poleTopsR=[]
for(let i=0;i<11;i++){
 const pz=6-i*7.6,px=-4.35
 const pole=new T.Mesh(new T.CylinderGeometry(.08,.11,4.8,7),woodMat)
 pole.position.set(px,1.3,pz);group.add(pole)
 const arm=new T.Mesh(new T.BoxGeometry(1.45,.1,.1),woodMat)
 arm.position.set(px,3.35,pz);group.add(arm)
 poleTopsL.push(new T.Vector3(px-.62,3.35,pz))
 poleTopsR.push(new T.Vector3(px+.62,3.35,pz))
 // Long shadow of utility pole stretching forward toward camera
 const pSh=new T.Mesh(new T.PlaneGeometry(.45,11),new T.MeshBasicMaterial({map:longShadowMap,transparent:true,opacity:.68,depthWrite:false}))
 pSh.rotation.x=-pi/2;pSh.position.set(px-.18,-1.04,pz+5.4);group.add(pSh)
 // Right-side roadside wooden fence posts
 const fp=new T.Mesh(new T.CylinderGeometry(.045,.055,1.15,6),woodMat)
 fp.position.set(3.4,-.52,pz+2.2);group.add(fp)
}
// Sagging power lines connecting consecutive utility poles
for(let i=0;i<poleTopsL.length-1;i++){
 for(const arr of [poleTopsL,poleTopsR]){
  const a=arr[i],b=arr[i+1]
  const mid=new T.Vector3((a.x+b.x)/2,a.y-.42,(a.z+b.z)/2)
  const curve=new T.QuadraticBezierCurve3(a,mid,b)
  group.add(new T.Mesh(new T.TubeGeometry(curve,8,.014,5,false),wireMat))
 }
}

// 140 Low-saturation grey-green desert creosote scrub clumps & scattered stones receding to horizon
const bushGeo=new T.DodecahedronGeometry(.36,0)
const stoneGeo=new T.DodecahedronGeometry(.14,0)
for(let i=0;i<140;i++){
 const side=i%2?1:-1
 const bx=side*(3.2+Math.pow(rand(i*17),1.3)*34)
 const bz=6-rand(i*23)*76
 const bs=.55+rand(i*7)*1.45
 const b=new T.Mesh(bushGeo,scrubMats[i%4])
 b.scale.set(bs*1.2,bs*.75,bs);b.position.set(bx,-1.06+bs*.22,bz);b.rotation.y=rand(i)*pi
 group.add(b)
 if(i%4===0){
  const st=new T.Mesh(stoneGeo,woodMat)
  st.position.set(bx+side*.55,-1.03,bz+.4);group.add(st)
 }
}

// Distant dust-covered pickup truck silhouette parked off the right highway shoulder
const truck=new T.Group();truck.position.set(4.8,-1.04,-27);truck.rotation.y=-.42;group.add(truck)
const truckMat=new T.MeshStandardMaterial({color:0x2b2522,roughness:.88})
const addTk=(geo,x,y,z)=>{const m=new T.Mesh(geo,truckMat);m.position.set(x,y,z);truck.add(m)}
addTk(new T.BoxGeometry(1.75,.68,4.1),0,.68,0)
addTk(new T.BoxGeometry(1.58,.58,1.55),0,1.26,.25)
for(const wx of [-.85,.85])for(const wz of [-1.25,1.25]){
 const wh=new T.Mesh(new T.CylinderGeometry(.36,.36,.24,10),truckMat)
 wh.rotation.z=pi/2;wh.position.set(wx,.36,wz);truck.add(wh)
}

// Two wind-blown tumbleweeds rolling slowly across the cracked desert asphalt
const tumbleMat=new T.MeshStandardMaterial({color:0x69543c,roughness:.96,wireframe:true})
const tumbles=[0,1].map(i=>{
 const tw=new T.Group()
 tw.add(new T.Mesh(new T.IcosahedronGeometry(.42+i*.12,1),tumbleMat))
 tw.add(new T.Mesh(new T.DodecahedronGeometry(.3+i*.08,0),scrubMats[2]))
 group.add(tw);return tw
})

// 5. Stark Backlit Hero Silhouette (Anton Chigurh striding down center line carrying steel captive-bolt air cylinder + hose)
const chigurh=new T.Group();group.add(chigurh)
const coatMat=new T.MeshStandardMaterial({color:0x151314,roughness:.84,metalness:.06})
const steelMat=new T.MeshStandardMaterial({color:0x7c8082,roughness:.36,metalness:.78})
const addPart=(parent,geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m}

// Articulated legs for steady menacing stride down the yellow center line
const legL=new T.Group();legL.position.set(-.15,.96,0);chigurh.add(legL)
const legR=new T.Group();legR.position.set(.15,.96,0);chigurh.add(legR)
addPart(legL,new T.CylinderGeometry(.105,.095,.96,10),coatMat,0,-.48,0)
addPart(legR,new T.CylinderGeometry(.105,.095,.96,10),coatMat,0,-.48,0)
addPart(legL,new T.BoxGeometry(.16,.12,.3),coatMat,0,-.92,.06)
addPart(legR,new T.BoxGeometry(.16,.12,.3),coatMat,0,-.92,.06)

// Sculpted dark jacket torso & broad shoulders
addPart(chigurh,new T.CylinderGeometry(.28,.22,.82,12),coatMat,0,1.34,0)
addPart(chigurh,new T.BoxGeometry(.64,.22,.28),coatMat,0,1.66,0)
// Unmistakable shoulder-length bob hair silhouette & head
addPart(chigurh,new T.SphereGeometry(.155,14,12),coatMat,0,1.94,0)
addPart(chigurh,new T.CylinderGeometry(.17,.20,.26,12),coatMat,0,1.89,-.02)

// Left arm carrying weathered leather money satchel
const armL=new T.Group();armL.position.set(-.34,1.62,0);chigurh.add(armL)
addPart(armL,new T.CylinderGeometry(.075,.065,.68,8),coatMat,0,-.34,0)
addPart(armL,new T.BoxGeometry(.16,.36,.52),coatMat,-.06,-.76,.04)

// Right arm carrying the iconic brushed-steel captive-bolt air cylinder + curved hose (TubeGeometry)
const armR=new T.Group();armR.position.set(.34,1.62,0);chigurh.add(armR)
addPart(armR,new T.CylinderGeometry(.075,.065,.66,8),coatMat,0,-.33,0)
const tank=new T.Group();tank.position.set(.08,-.72,.08);armR.add(tank)
addPart(tank,new T.CylinderGeometry(.11,.11,.54,14),steelMat,0,0,0)
addPart(tank,new T.SphereGeometry(.11,12,8),steelMat,0,.27,0)
addPart(tank,new T.CylinderGeometry(.035,.04,.12,8),steelMat,0,.38,0)
const hoseCurve=new T.CatmullRomCurve3([new T.Vector3(0,.38,0),new T.Vector3(.12,.22,.16),new T.Vector3(.08,-.04,.24),new T.Vector3(-.02,-.14,.14)])
tank.add(new T.Mesh(new T.TubeGeometry(hoseCurve,12,.018,6,false),coatMat))

// Long stark dusk shadow stretching from Chigurh's boots straight toward the camera lens!
const heroShadow=new T.Mesh(new T.PlaneGeometry(1.15,15.5),new T.MeshBasicMaterial({map:longShadowMap,transparent:true,opacity:.82,depthWrite:false}))
heroShadow.rotation.x=-pi/2;heroShadow.position.set(0,-1.04,7.6);chigurh.add(heroShadow)

// 6. Keyframed 3-Act Roger Deakins Low-Angle Telephoto Camera Blocking
// [t, camX, camY, camZ, targetX, targetY, targetZ, fov]
const camKeys=[
 [0.0, -.58, .44,  9.2,  .12,  .82, -24, 38],
 [2.0, -.34, .38,  6.2,  .08,  .88, -20, 34],
 [3.9, -.16, .34,  3.2,  .04,  .94, -15, 29],
 [4.6, -.10, .35,  2.2,  .02,  .96, -13, 27],
 [6.0, -.05, .36,  1.2,  .00,  .98, -12, 25.5]
]

return {
 scene,camera,
 update(t){
  const s=t*params.speed
  let idx=1;while(idx<camKeys.length-1&&s>=camKeys[idx][0])idx++
  const A=camKeys[idx-1],B=camKeys[idx],mx=ramp(s,A[0],B[0])
  const cx=A[1]+(B[1]-A[1])*mx,cy=A[2]+(B[2]-A[2])*mx,cz=A[3]+(B[3]-A[3])*mx
  const tx=A[4]+(B[4]-A[4])*mx,ty=A[5]+(B[5]-A[5])*mx,tz=A[6]+(B[6]-A[6])*mx
  const fov=(A[7]+(B[7]-A[7])*mx)/params.zoom
  camera.fov=fov;camera.updateProjectionMatrix()
  camera.position.set(cx,cy,cz);camera.lookAt(tx,ty,tz)

  // Chigurh strides steadily forward along the cracked yellow center line (heroically framed head-to-boots at 4.6s & 5.6s)
  const walkZ=-16.4+s*1.12
  const stride=sin(s*3.8)
  chigurh.position.set(.06,-1.05+Math.abs(stride)*.035,walkZ)
  legL.rotation.x=stride*.34;legR.rotation.x=-stride*.34
  armL.rotation.x=-stride*.18;armR.rotation.x=stride*.14
  chigurh.rotation.y=-.04+.03*sin(s*.9)

  // Sun dips subtly toward the West Texas horizon over the 6 seconds
  sunDisc.position.y=1.92-s*.14
  key.position.y=2.25-s*.12

  // Wind-blown tumbleweeds bounce and roll diagonally across the desert asphalt
  tumbles.forEach((tw,i)=>{
   const p=(s*.45+i*.55)%1.4
   tw.position.set(-7.5+p*12.5,-.68+Math.abs(sin(s*4.2+i*2))*.22,-5.5-i*9.5-p*2.4)
   tw.rotation.z=-s*3.6;tw.rotation.x=s*1.8
  })
 },
 dispose(){
  for(const tex of createdTex)tex.dispose()
 }
}
})

// 7. 1920x1080 Screen-Space Cinema Overlay: Neutral Deakins Vignette, 2.39:1 Letterbox, Spinning 1958 Brass/Silver Quarter Coin Glint & 35mm Grain
c.save()
// Subtle warm horizon grade & edge vignette
const vig=c.createRadialGradient(960,520,380,960,540,1140)
vig.addColorStop(0,'rgba(245,204,142,0.03)');vig.addColorStop(.68,'rgba(28,22,18,0.12)');vig.addColorStop(1,'rgba(14,11,9,0.52)')
c.fillStyle=vig;c.fillRect(0,0,1920,1080)

// Spinning 1958 Quarter Coin Glint in lower-right foreground during Beat 3 ("Call it.")
const coinIn=ease((time-3.35)/.65)
if(coinIn>.02){
 const spinSpeed=14*(1-ease((time-4.3)/1.7)*.78)
 const phaseA=time*spinSpeed
 const sx=Math.max(.09,Math.abs(cos(phaseA)))
 const wobble=(1-ease((time-4.4)/1.6))*.14*sin(time*9.5)
 const cx=1688,cy=844,r=62
 c.save();c.globalAlpha=coinIn
 // Soft coin cast shadow on dark dusk vignette
 c.beginPath();c.ellipse(cx+6,cy+58,52*sx+10,11,0,0,pi*2);c.fillStyle='rgba(10,8,6,0.58)';c.fill()
 c.translate(cx,cy);c.rotate(wobble)
 // Metallic coin edge thickness when turning edge-on
 const edgeW=Math.max(4,12*(1-sx))
 c.fillStyle='#8c7a5c';c.beginPath();c.ellipse(edgeW*.5,0,r*sx,r,0,0,pi*2);c.fill()
 // Brushed silver-brass coin face with specular flash glint
 const cg=c.createLinearGradient(-r*sx,-r,r*sx,r)
 cg.addColorStop(0,'#e8dec8');cg.addColorStop(.45,'#a69578');cg.addColorStop(.78,'#f7edd4');cg.addColorStop(1,'#5e5240')
 c.fillStyle=cg;c.beginPath();c.ellipse(0,0,r*sx,r,0,0,pi*2);c.fill()
 c.strokeStyle='#fff4d6aa';c.lineWidth=2.5;c.beginPath();c.ellipse(0,0,(r-7)*sx,r-7,0,0,pi*2);c.stroke()
 // Embossed 1958 year & profile glint
 if(sx>.32){
  c.save();c.scale(sx,1);c.fillStyle='#4a3f30';c.font='700 18px Georgia,serif';c.textAlign='center'
  c.fillText('1958',0,42);c.font='700 11px Georgia,serif';c.fillText('LIBERTY',0,-34)
  c.beginPath();c.arc(0,-4,18,0,pi*2);c.fillStyle='rgba(74,63,48,0.35)';c.fill()
  c.restore()
 }
 // Specular star glint whenever the spinning coin catches the low dusk sun
 const glint=Math.pow(Math.abs(sin(phaseA)),8)
 if(glint>.35){
  const gl=c.createRadialGradient(0,-14,2,0,-14,56*glint)
  gl.addColorStop(0,'rgba(255,250,224,0.92)');gl.addColorStop(1,'rgba(255,240,196,0)')
  c.fillStyle=gl;c.beginPath();c.arc(0,-14,56*glint,0,pi*2);c.fill()
 }
 c.restore()
}

// 2.39:1 CinemaScope matte bars & fine 35mm film grain
c.fillStyle='#0a0908';c.fillRect(0,0,1920,104);c.fillRect(0,976,1920,104)
for(let i=0;i<900;i++){
 c.fillStyle=i%2?'rgba(255,244,218,0.065)':'rgba(16,13,10,0.075)'
 c.fillRect(rand(i*5+frame)*1920,104+rand(i*11+frame)*872,2.2,2.2)
}
c.restore()
```
