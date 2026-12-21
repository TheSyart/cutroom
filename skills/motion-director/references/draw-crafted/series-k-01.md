# Cutroom drawings · series-k-01

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### K1 · Flat vector

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K1 Flat Vector Studio: uniform charcoal strokes, strictly flat solid fills (zero shading/gradients)
const inkC='#1c212c',cream='#fff7ea',wall='#f7ebd6',mint='#8dd4bb',mintD='#5ab398'
const skyC='#a4dcf2',coral='#ff6b4a',sunY='#ffd15c',teal='#2a9488',navy='#243b53',wood='#e09f67',woodD='#c47e48',catO='#f59842'
// 3-act camera choreography: wide room establish -> push into desk action -> balanced hero pullout & gentle drift
const pEnter=phase(0,1.65),pSit=phase(1.3,2.05),pZoom=phase(1.85,3.25),pClimax=phase(3.75,4.55),pOutro=phase(4.65,6.0)
const camZ=1+pZoom*.17-pClimax*.08+pOutro*.03
const camX=pZoom*34-pClimax*16+pOutro*12
const camY=pZoom*16-pClimax*12-pOutro*8
// Helper for crisp uniform-stroke flat shapes
function flatBox(x,y,w,h,fill,r=0,sw=2.8){
 box(x,y,w,h,fill,r)
 c.strokeStyle=inkC;c.lineWidth=sw;c.beginPath();c.roundRect(x,y,w,h,r);c.stroke()
}
function flatPath(d,fill,sw=2.8){
 if(fill)path(d,fill)
 path(d,inkC,sw)
}
bg(wall)
c.save()
c.translate(480-camX,270-camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Studio wall wainscoting & flat floor
box(-80,-60,1120,415,wall)
box(-80,355,1120,260,'#efe0c6')
line(-80,355,1040,355,inkC,2.8)
// Large picture window showing sunlit flat-vector town & hills
c.save()
c.beginPath();c.roundRect(218,38,536,274,14);c.clip()
box(218,38,536,274,skyC)
// Rotating flat sun with uniform geometric rays
local(664,104,time*.24,()=>{
 dot(0,0,34,sunY);ring(0,0,34,inkC,2.6)
 for(let i=0;i<12;i++){
  const a=i*pi/6
  line(cos(a)*42,sin(a)*42,cos(a)*54,sin(a)*54,inkC,2.6)
 }
})
// Drifting flat pill clouds
for(let i=0;i<3;i++){
 const clx=200+((i*195+time*24)%620)-40,cly=84+i*28
 flatBox(clx,cly,84,22,'#ffffff',11,2.4)
 box(clx+18,cly-13,44,18,'#ffffff',9)
 path('M'+(clx+18)+' '+cly+'Q'+(clx+18)+' '+(cly-13)+' '+(clx+27)+' '+(cly-13)+'H'+(clx+53)+'Q'+(clx+62)+' '+(cly-13)+' '+(clx+62)+' '+cly,inkC,2.4)
}
// Layered flat vector hills & distant gable rooftops
flatPath('M190 282Q360 198 524 246T780 218V330H190Z',mint,2.6)
flatPath('M190 302Q410 236 592 268T780 250V330H190Z',mintD,2.6)
local(560,244,0,()=>{
 flatBox(-28,-40,56,40,cream,2,2.4)
 flatPath('M-34 -38L0 -68L34 -38Z',coral,2.4)
 flatBox(-8,-22,16,22,navy,2,2.2)
})
for(const [tx,ty,tc] of [[284,256,teal],[334,268,'#f4a261'],[694,250,teal]]){
 local(tx,ty,sin(time*2+tx)*.04,()=>{
  flatBox(-4,-26,8,26,navy,2,2.2);dot(0,-48,22,tc);ring(0,-48,22,inkC,2.4)
  line(0,-34,0,-58,inkC,2);line(0,-44,-10,-52,inkC,2)
 })
}
// Companion bluebird: perches on window sill in Beat 2, flies across sky in Beat 3!
const birdFly=phase(4.15,5.95)
const bx=birdFly>.01?296+birdFly*440:296-sin(time*3)*2
const by=birdFly>.01?292-sin(birdFly*pi)*168-birdFly*45:292-Math.abs(sin(time*4))*4*pZoom
local(bx,by,birdFly>.01?-.18:0,()=>{
 flatPath('M-22 2Q-4 -16 16 -4Q4 14 -22 2Z','#3f8efc',2.4)
 const flap=birdFly>.01?sin(time*18)*18:-6
 flatPath('M-6 -2Q-12 '+(-18+flap)+' 8 -10',sunY,2.2)
 flatPath('M15 -6L26 -2L15 2Z',coral,2.2)
 dot(8,-4,2.4,inkC)
})
c.restore()
// Crisp outer window frame & mullion bars
c.strokeStyle=inkC;c.lineWidth=3.2;c.beginPath();c.roundRect(218,38,536,274,14);c.stroke()
flatBox(206,304,560,16,cream,6,2.8)
line(486,38,486,304,inkC,2.8)
// Wall shelf & framed flat poster on left wall
flatBox(54,104,116,136,cream,8,2.8)
flatBox(68,118,88,78,teal,4,2.4)
dot(112,150,18,sunY);ring(112,150,18,inkC,2.2)
flatPath('M68 196L98 164L124 184L142 170L156 196Z',coral,2.2)
line(74,214,148,214,inkC,2.6);line(74,226,126,226,inkC,2.6)
// Potted flat monstera plant on left floor
local(112,398,sin(time*1.7)*.025,()=>{
 flatPath('M-24 -64H24L18 0H-18Z',coral,2.8)
 flatBox(-30,-74,60,14,coral,4,2.8)
 for(const [ang,len,col] of [[-.68,78,teal],[-.22,94,mintD],[.26,88,teal],[.66,72,mint]]){
  local(0,-72,ang+sin(time*2+ang)*.04,()=>{
   line(0,0,0,-len*.45,inkC,2.6)
   flatPath('M0 -24Q-24 '+(-len*.65)+' 0 '+(-len)+'Q24 '+(-len*.65)+' 0 -24Z',col,2.6)
   line(0,-24,0,-len*.85,inkC,2.2)
  })
 }
})
// Bookshelf on right wall
flatBox(794,142,118,224,cream,6,2.8)
for(const sy of [214,286]){
 line(794,sy,912,sy,inkC,2.8)
}
const bCols=[coral,teal,sunY,navy,mintD,coral,sunY,teal]
for(let r=0;r<2;r++){
 for(let k=0;k<4;k++){
  const bh=36+(k*7+r*11)%20
  flatBox(806+k*24,214+r*72-bh,19,bh,bCols[r*4+k],2,2.4)
 }
}
// Chair behind desk
flatBox(382,312,92,18,navy,6,2.8)
flatBox(392,238,72,76,teal,10,2.8)
line(396,330,390,418,inkC,3.2);line(460,330,466,418,inkC,3.2)
// Flat-vector character acting across 3 beats:
// Beat 1: strides in from left & sits down; Beat 2: types excitedly; Beat 3: lifts both arms celebrating & waving!
const walkP=pEnter*(1-pSit),charX=170+pEnter*258
const walkStep=sin(time*8)*walkP,charY=368-Math.abs(walkStep)*8-pSit*14
const cheer=pClimax,typeBob=pZoom*(1-cheer)*sin(time*14)*3.5
local(charX,charY+typeBob,0,()=>{
 // Striding legs while entering (hidden behind desk once seated)
 if(pSit<.95){
  for(const m of [-1,1]){
   const lg=m*walkStep*24
   path('M'+(m*10)+' -44L'+(m*10+lg)+' 14',navy,14)
   path('M'+(m*10)+' -44L'+(m*10+lg)+' 14',inkC,2.6)
   flatBox(m*10+lg-10,8,28,12,'#ffffff',5,2.4)
  }
 }
 // Coral sweater torso & crisp collar
 flatBox(-34,-128,68,84,coral,18,2.8)
 flatPath('M-16 -128L0 -108L16 -128Z','#ffffff',2.4)
 // Satchel strap when walking in
 if(pSit<.8){
  line(-26,-126,26,-62,sunY,6);line(-26,-126,26,-62,inkC,2.2)
 }
 // Expressive arms: typing in Beat 2, joyful outward-upward wave in Beat 3 (left rotates +CW outward, right rotates -CCW outward)
 const lArmAng=.38+cheer*(2.15+sin(time*7.2)*.22)+(1-cheer)*pZoom*sin(time*14)*.15
 const rArmAng=-.38-cheer*(2.15+cos(time*8)*.24)-(1-cheer)*pZoom*cos(time*14)*.15
 local(-30,-112,lArmAng,()=>{
  flatBox(-12,0,22,58,coral,11,2.6)
  dot(0,62,10,'#ffd2b4');ring(0,62,10,inkC,2.6)
 })
 local(30,-112,rArmAng,()=>{
  flatBox(-10,0,22,58,coral,11,2.6)
  dot(0,62,10,'#ffd2b4');ring(0,62,10,inkC,2.6)
 })
 // Head tilting with expression
 const headTilt=sin(time*3.2)*.05+cheer*.08*sin(time*5)
 local(0,-164,headTilt,()=>{
  dot(0,0,34,'#ffd2b4');ring(0,0,34,inkC,2.8)
  // Crisp flat navy bob hair with playful cowlick
  flatPath('M-36 -4Q-38 -44 4 -42Q38 -40 36 -2Q16 -22 -10 -18Q-26 -16 -36 -4Z',navy,2.8)
  flatPath('M4 -42Q14 -58 26 -46',navy,2.6)
  // Flat spectacles & happy eyes
  ring(-11,-2,10,inkC,2.4);ring(13,-2,10,inkC,2.4);line(-1,-2,3,-2,inkC,2.4)
  if(cheer>.5){
   path('M-16 -1Q-11 -7 -6 -1M8 -1Q13 -7 18 -1',inkC,2.6)
   flatPath('M-9 12Q2 25 13 12Z','#ff8577',2.4)
  }else{
   dot(-11,-2,3,inkC);dot(13,-2,3,inkC)
   path('M-6 14Q2 20 10 14',inkC,2.6)
  }
  dot(-22,10,5.5,'#ff9b8e');dot(24,10,5.5,'#ff9b8e')
 })
})
// Main studio desk in front of character
flatBox(242,332,486,20,wood,6,2.8)
flatBox(268,352,20,96,woodD,4,2.8)
flatBox(682,352,20,96,woodD,4,2.8)
// Laptop opening smoothly in Beat 1 -> glowing screen badge in Beat 2 -> finished star card in Beat 3
const lidOpen=phase(.85,1.95)
local(430,332,0,()=>{
 flatBox(-56,-9,112,9,'#dfe7ef',4,2.6)
 local(-48,-9,-pi*.06-(1-lidOpen)*pi*.42,()=>{
  flatBox(0,-68,94,68,navy,7,2.6)
  dot(47,-34,8,sunY);ring(47,-34,8,inkC,2.2)
 })
})
// Steaming coffee mug on desk
local(324,332,0,()=>{
 flatBox(-18,-32,34,32,sunY,6,2.6)
 ring(16,-16,9,inkC,2.6,-pi/2,pi/2)
 for(let s=0;s<2;s++){
  const sy=(time*22+s*16)%32
  path('M'+(-6+s*12)+' '+(-38-sy)+'Q'+(-12+s*12)+' '+(-46-sy)+' '+(-4+s*12)+' '+(-54-sy),inkC,2.2)
 }
})
// Orange studio cat: sleeping curled in Beat 1 -> stretches & hops up in Beat 2 -> sits proudly wagging tail in Beat 3!
const catWake=phase(1.9,2.95),catJump=phase(2.85,3.55)
const catX=622-catJump*26,catY=332-sin(catJump*pi)*48
local(catX,catY,0,()=>{
 // Wagging flat tail
 const tw=sin(time*5.5)*16*(.3+catWake*.7)
 path('M32 -14Q'+(56+tw*.5)+' '+(-36-catWake*26)+' '+(46+tw)+' '+(-58-catWake*18),catO,10)
 path('M32 -14Q'+(56+tw*.5)+' '+(-36-catWake*26)+' '+(46+tw)+' '+(-58-catWake*18),inkC,2.6)
 if(catWake<.45){
  // Curled sleeping cat loaf
  flatBox(-34,-26,68,26,catO,14,2.6)
  dot(-18,-18,16,catO);ring(-18,-18,16,inkC,2.6)
  flatPath('M-30 -28L-26 -42L-16 -32Z',catO,2.4)
  flatPath('M-14 -32L-4 -42L-4 -26Z',catO,2.4)
  path('M-24 -16Q-20 -12 -16 -16M-12 -16Q-8 -12 -4 -16',inkC,2.2)
 }else{
  // Sitting alert cat with cute paws & whiskers
  flatPath('M-26 0Q-30 -44 0 -46Q30 -44 26 0Z',catO,2.6)
  flatBox(-12,-14,24,14,cream,6,2.2)
  dot(0,-58,20,catO);ring(0,-58,20,inkC,2.6)
  flatPath('M-18 -70L-14 -88L-4 -74Z',catO,2.4)
  flatPath('M18 -70L14 -88L4 -74Z',catO,2.4)
  dot(-7,-60,2.8,inkC);dot(7,-60,2.8,inkC)
  path('M-4 -52Q0 -48 4 -52',inkC,2.2)
  line(-26,-56,-14,-55,inkC,2);line(14,-55,26,-56,inkC,2)
 }
})
// Paper plane swooping across desk in Beat 2->3!
const planeP=phase(2.25,4.2)
if(planeP>.01&&planeP<.99){
 const ppx=470+planeP*340-sin(planeP*pi*2)*35
 const ppy=238-sin(planeP*pi)*98
 local(ppx,ppy,-.25+cos(planeP*pi)*.35,()=>{
  flatPath('M-28 4L30 -8L-10 16Z','#ffffff',2.4)
  flatPath('M-10 16L30 -8L-4 22Z',mint,2.2)
 })
}
// Beat 2->3 flat-vector creative spark cards & geometric celebration burst above desk
const ideaPop=phase(2.45,3.2),heroPop=phase(3.85,4.55)
if(ideaPop>.02){
 local(490,174-ideaPop*14+sin(time*3.2)*5,sin(time*2.2)*.05,()=>{
  c.scale(ideaPop,ideaPop)
  flatBox(-48,-36,96,64,'#ffffff',12,2.6)
  dot(0,-6,14,sunY);ring(0,-6,14,inkC,2.4)
  flatBox(-7,8,14,10,navy,3,2.2)
  for(let i=0;i<6;i++){
   const a=-pi+i*pi/5
   line(cos(a)*20,sin(a)*20-6,cos(a)*28,sin(a)*28-6,coral,2.6)
  }
 })
}
if(heroPop>.02){
 // Crisp flat-vector celebratory geometric shapes popping out around studio
 const shapes=[[270,136,coral,0],[686,154,sunY,1],[574,102,teal,2],[338,108,mintD,0],[744,234,coral,1]]
 shapes.forEach(([sx,sy,sc,tp],idx)=>{
  const sp=clamp(heroPop*1.3-idx*.08)
  const drift=pOutro*(14+idx*6)
  local(sx+(idx%2?drift:-drift),sy-drift*.7+sin(time*4+idx)*5,time*.8+idx,()=>{
   c.scale(sp,sp)
   if(tp===0){dot(0,0,11,sc);ring(0,0,11,inkC,2.4)}
   else if(tp===1){flatPath('M0 -13L13 10H-13Z',sc,2.4)}
   else{flatBox(-10,-10,20,20,sc,4,2.4)}
  })
 })
}
c.restore()
```

### K2 · Super-deformed figures

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K2 Chibi Pastel Studio: oversized 1:1.2 head, stubby short limbs, huge starry eyes, bouncy squash-and-stretch
const ol='#4d2f3a',skin='#ffe1cb',hair='#5c3a40',hood='#ff7c6e',hoodL='#ff9c90',cream='#fff8f0'
const butter='#ffd76a',mint='#8fe0c9',berry='#ff88aa',lav='#c8b4f8'
// 3-act choreography: Beat 1 trot to gift box -> Beat 2 jump & pop open kitten -> Beat 3 hug kitten, wink & rising balloons
const pTrot=phase(0,1.7),pJump=phase(1.85,2.75),pOpen=phase(2.45,3.45),pHug=phase(3.65,4.55),pFloat=phase(4.4,6.0)
const camZ=1+phase(1.8,3.2)*.14-phase(3.8,4.6)*.05
const camX=phase(1.8,3.2)*22-phase(3.8,4.6)*22
const camY=phase(1.8,3.2)*10-pFloat*14
// Soft warm peach-cream backdrop with pastel radial glow
bg(grad('#fff7ee','#ffe3d4'))
shade(480,250,360,'#ffffffbb')
c.save()
c.translate(480-camX,270-camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Pastel arched window & cozy striped wallpaper floor
box(-60,378,1080,220,'#ffd9cc')
for(let x=-60;x<1020;x+=64)box(x,378,32,220,'#ffccb966')
line(-60,378,1020,378,ol,3.4)
// Arched studio window behind
c.save()
c.beginPath();c.arc(480,192,162,pi,0);c.lineTo(642,340);c.lineTo(318,340);c.closePath();c.clip()
box(318,24,324,320,grad('#d8f3ff','#fff2d9'))
dot(564,104,28,butter);ring(564,104,28,ol,2.6)
for(let i=0;i<2;i++){
 const cx=360+((i*170+time*18)%340)-30,cy=124+i*38
 dot(cx,cy,22,'#ffffff');dot(cx-22,cy+6,16,'#ffffff');dot(cx+22,cy+6,16,'#ffffff')
}
path('M300 326Q410 250 520 294T660 278V350H300Z','#b2e7d2')
c.restore()
c.strokeStyle=ol;c.lineWidth=3.6
c.beginPath();c.arc(480,192,162,pi,0);c.lineTo(642,340);c.lineTo(318,340);c.closePath();c.stroke()
line(480,30,480,340,ol,3);line(318,214,642,214,ol,3)
// Floating pastel bokeh bubbles
many(14,(i,a,b)=>{
 const sx=60+a*840,sy=48+b*320+sin(time*1.8+i)*12
 dot(sx,sy,10+rand(i*5)*18,i%2?'#ffd2c655':'#ffeaa055')
})
// Pastel balloons rising from Beat 3 onward (big motion between 3.8s -> 4.6s -> 5.6s!)
if(pOpen>.05){
 const bals=[[158,berry],[234,butter],[742,mint],[824,lav]]
 bals.forEach(([bx0,col],idx)=>{
  const rise=pOpen*135+pFloat*(120+idx*24)
  const bx=bx0+sin(time*2.2+idx)*16,by=488-rise
  path('M'+bx+' '+(by+36)+'Q'+(bx+sin(time*3+idx)*12)+' '+(by+84)+' '+bx+' '+(by+126),ol,2.2)
  c.fillStyle=col;c.beginPath();c.ellipse(bx,by,28,34,0,0,pi*2);c.fill()
  c.strokeStyle=ol;c.lineWidth=3;c.stroke()
  c.fillStyle='#ffffffaa';c.beginPath();c.ellipse(bx-9,by-12,6,10,-.3,0,pi*2);c.fill()
 })
}
// Pastel gift box on right side (shakes in Beat 1, pops lid open in Beat 2, moves aside as cushion in Beat 3)
const boxShake=pTrot*(1-pOpen)*sin(time*16)*4
const boxX=638-pHug*28,boxY=394
c.fillStyle='#e2b4a688';c.beginPath();c.ellipse(boxX,412,72,14,0,0,pi*2);c.fill()
local(boxX+boxShake,boxY,0,()=>{
 // Box body
 box(-58,-86,116,86,cream,12);c.strokeStyle=ol;c.lineWidth=3.6;c.beginPath();c.roundRect(-58,-86,116,86,12);c.stroke()
 box(-14,-86,28,86,berry,0);c.strokeRect(-14,-86,28,86)
 // Popping lid flies up & tilts right in Beat 2!
 local(pOpen*66,-92-sin(pOpen*pi)*78+pOpen*36,pOpen*1.05,()=>{
  box(-66,-22,132,26,mint,10);c.strokeStyle=ol;c.lineWidth=3.6;c.beginPath();c.roundRect(-66,-22,132,26,10);c.stroke()
  // Bow on lid
  path('M0 -22C-24 -48 -44 -28 -20 -18Z',berry);path('M0 -22C-24 -48 -44 -28 -20 -18Z',ol,3)
  path('M0 -22C24 -48 44 -28 20 -18Z',berry);path('M0 -22C24 -48 44 -28 20 -18Z',ol,3)
  dot(0,-22,8,butter);ring(0,-22,8,ol,2.8)
 })
})
// Confetti stars & hearts bursting when box opens
if(pOpen>.05){
 for(let i=0;i<10;i++){
  const ang=-pi*.9+i*(pi*.8/9),dist=(pOpen*140+pFloat*55)*(0.7+rand(i*7)*.5)
  const ox=boxX+cos(ang)*dist,oy=312+sin(ang)*dist-pFloat*25
  local(ox,oy,time*2+i,()=>{
   if(i%2===0){
    path('M0 -11Q3 -3 11 0Q3 3 0 11Q-3 3 -11 0Q-3 -3 0 -11Z',butter)
    path('M0 -11Q3 -3 11 0Q3 3 0 11Q-3 3 -11 0Q-3 -3 0 -11Z',ol,2.2)
   }else{
    path('M0 7C-11 -2 -11 -12 -4 -12C-1 -12 0 -7 0 -7C0 -7 1 -12 4 -12C11 -12 11 -2 0 7Z',berry)
    path('M0 7C-11 -2 -11 -12 -4 -12C-1 -12 0 -7 0 -7C0 -7 1 -12 4 -12C11 -12 11 -2 0 7Z',ol,2.2)
   }
  })
 }
}
// Chibi character kinematics: Beat 1 trot -> Beat 2 high happy jump -> Beat 3 hero center sway hugging kitten
const chX=230+pTrot*218+pHug*28
const trotHop=Math.abs(sin(time*7.5))*(1-pJump)*16
const jumpArc=sin(pJump*pi)*78
const heroSway=pHug*Math.abs(sin(time*3.8))*14
const chY=322-trotHop-jumpArc-heroSway
const sqX=1+((jumpArc>5)?-.06:sin(time*7.5)*.03*(1-pHug))
const sqY=1/sqX
const blink=(time%3.1)>2.92
const happyEyes=pOpen>.55
// Soft pastel floor shadow under Chibi
c.fillStyle='#dfae9f88';c.beginPath();c.ellipse(chX,428,84-jumpArc*.35,15,0,0,pi*2);c.fill()
// Draw Chibi protagonist
local(chX,chY,sin(time*2.6)*.045*(.4+pHug*.6),()=>{
 c.scale(sqX,sqY)
 // Stubby little chibi sneakers & kicking legs
 for(const m of [-1,1]){
  const kick=m*sin(time*7.5)*(1-pHug)*12+m*sin(time*4)*pHug*5
  box(m*26-17,84+kick,34,26,cream,13)
  c.strokeStyle=ol;c.lineWidth=3.6;c.beginPath();c.roundRect(m*26-17,84+kick,34,26,13);c.stroke()
  box(m*26-13,98+kick,26,9,hood,4)
 }
 // Compact cute hoodie torso (classic 1:1.2 chibi ratio)
 path('M-50 22Q-56 96 0 96Q56 96 50 22Z',hood)
 path('M-50 22Q-56 96 0 96Q56 96 50 22Z',ol,3.8)
 box(-24,56,48,24,hoodL,9);c.strokeStyle=ol;c.lineWidth=2.6;c.beginPath();c.roundRect(-24,56,48,24,9);c.stroke()
 for(const m of [-1,1]){line(m*11,26,m*13,48,cream,3);dot(m*13,50,4,butter)}
 // Back chestnut hair sphere & cat-ear hoodie tufts
 dot(0,-66,108,hair);ring(0,-66,108,ol,4)
 for(const m of [-1,1]){
  path('M'+(m*54)+' -148L'+(m*88)+' -196L'+(m*94)+' -126Z',hood)
  path('M'+(m*54)+' -148L'+(m*88)+' -196L'+(m*94)+' -126Z',ol,3.8)
  path('M'+(m*64)+' -148L'+(m*82)+' -178L'+(m*86)+' -134Z','#ffd0c7')
 }
 // Oversized round plush chibi face
 c.fillStyle=skin;c.beginPath();c.ellipse(0,-48,96,84,0,0,pi*2);c.fill()
 c.strokeStyle=ol;c.lineWidth=3.8;c.stroke()
 // Soft rosy cheeks
 for(const m of [-1,1]){
  c.fillStyle='#ff9ca899';c.beginPath();c.ellipse(m*58,-24,17,9.5,0,0,pi*2);c.fill()
 }
 // Huge starry anime chibi eyes (curious wide -> joyful ^ ^ -> winking hero at 5.0s+)
 const wink=pFloat>.42
 for(const m of [-1,1]){
  const ex=m*38,ey=-46
  if(blink||(happyEyes&&!wink)||(wink&&m===1)){
   path('M'+(ex-18)+' '+(ey+2)+'Q'+ex+' '+(ey-16)+' '+(ex+18)+' '+(ey+2),ol,4.6)
  }else{
   c.fillStyle=ol;c.beginPath();c.ellipse(ex,ey,20,24,0,0,pi*2);c.fill()
   c.fillStyle='#a85c75';c.beginPath();c.ellipse(ex,ey+8,13,10,0,0,pi*2);c.fill()
   c.fillStyle='#ffd2e2';c.beginPath();c.ellipse(ex,ey+12,8,4.5,0,0,pi*2);c.fill()
   dot(ex-7,ey-9,7.5,'#ffffff');dot(ex+7,ey+2,3.5,'#ffffff')
  }
 }
 // Cute cat mouth (open excited smile in Beat 2/3)
 if(pJump>.3||pHug>.2){
  path('M-14 -16Q0 -2 14 -16Z','#ff7d91');path('M-14 -16Q0 -2 14 -16Z',ol,3.2)
 }else{
  path('M-12 -16Q-6 -9 0 -15Q6 -9 12 -16',ol,3.2)
 }
 // Layered fluffy bangs + glossy anime highlight + star clip
 path('M-96 -72Q-88 -158 0 -156Q88 -158 96 -72Q68 -98 44 -68Q22 -98 0 -66Q-24 -98 -50 -68Q-72 -98 -96 -72Z',hair)
 path('M-96 -72Q-88 -158 0 -156Q88 -158 96 -72',ol,3.8)
 path('M-58 -110Q0 -132 58 -110','#9e6d73',5.5)
 local(68,-102,.24,()=>{
  box(-17,-6.5,34,13,butter,6.5);c.strokeStyle=ol;c.lineWidth=2.6;c.beginPath();c.roundRect(-17,-6.5,34,13,6.5);c.stroke()
 })
 // Stubby arms: left arm hugs kitten in Beat 3, right arm waves enthusiastically!
 const lAng=pHug>.3?.42:-.5+sin(time*6)*.3
 const rAng=pHug>.3?-1.25+sin(time*8)*.42:-.9+cos(time*6)*.35
 local(-50,40,lAng,()=>{
  box(-32,-12,38,24,hood,12);c.strokeStyle=ol;c.lineWidth=3.6;c.beginPath();c.roundRect(-32,-12,38,24,12);c.stroke()
  dot(-30,0,11,skin);ring(-30,0,11,ol,3.2)
 })
 local(50,36,rAng,()=>{
  box(-6,-12,42,24,hood,12);c.strokeStyle=ol;c.lineWidth=3.6;c.beginPath();c.roundRect(-6,-12,42,24,12);c.stroke()
  dot(34,0,11,skin);ring(34,0,11,ol,3.2)
 })
})
// Surprise chibi calico kitten: pops out of gift box in Beat 2 -> hops right into protagonist's hug in Beat 3!
if(pOpen>.05){
 const kPop=clamp(pOpen*1.4)
 const kx=boxX*(1-pHug)+(chX-20)*pHug
 const ky=(318-sin(kPop*pi)*56)*(1-pHug)+(chY+44)*pHug-sin(pHug*pi)*72
 local(kx,ky,sin(time*5)*.08,()=>{
  c.scale(kPop,kPop)
  // Plump round chibi kitten head & stubby body
  c.fillStyle=cream;c.beginPath();c.ellipse(0,16,26,20,0,0,pi*2);c.fill();c.strokeStyle=ol;c.lineWidth=3;c.stroke()
  c.fillStyle=cream;c.beginPath();c.ellipse(0,-14,34,28,0,0,pi*2);c.fill();c.strokeStyle=ol;c.lineWidth=3.2;c.stroke()
  // Calico ear & patch
  path('M-28 -28L-24 -48L-8 -34Z',butter);path('M-28 -28L-24 -48L-8 -34Z',ol,3)
  path('M28 -28L24 -48L8 -34Z',hoodL);path('M28 -28L24 -48L8 -34Z',ol,3)
  // Sparkling big kitten eyes & tiny meow mouth
  for(const m of [-1,1]){
   dot(m*14,-14,6.5,ol);dot(m*14-2,-16,2.4,'#ffffff')
   dot(m*22,-6,5,'#ffacc4')
  }
  path('M-5 -6Q-2 -2 0 -6Q2 -2 5 -6',ol,2.4)
  // Tiny paws
  dot(-14,26,7,cream);ring(-14,26,7,ol,2.6);dot(14,26,7,cream);ring(14,26,7,ol,2.6)
 })
}
c.restore()
```

### K3 · Kawaii

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K3 Kawaii Mochi Picnic: ultra-rounded plush buddies, glossy bean eyes, tiny w-mouths, strawberry-milk pastels
const cocoa='#5e404a',pink='#ff9bc2',pinkL='#ffd5e6',mint='#9de3cf',mintL='#d4f5ea',butter='#ffe286',berry='#ff6b8b',cream='#fffaf2'
// 3-act choreography: Beat 1 bunny waddles in with basket -> Beat 2 cake revealed & mint bear joins -> Beat 3 trio celebrates with sparkles & petals
const pWalk=phase(0,1.75),pCake=phase(1.85,2.8),pBear=phase(2.35,3.7),pParty=phase(3.8,4.65),pOutro=phase(4.65,6.0)
const camZ=1+phase(1.8,3.2)*.14-phase(3.8,4.7)*.05
const camX=phase(1.8,3.2)*18-phase(3.8,4.7)*14
const camY=phase(1.8,3.2)*14-pOutro*10
// Cotton-candy sky
bg(grad('#ffe2ef','#fff8eb'))
c.save()
c.translate(480-camX,270-camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Pastel 3-band rainbow unrolling across the sky
const rbProg=phase(.05,1.55)
const rbEnd=pi+pi*rbProg
for(let i=0;i<3;i++){
 ring(480,446,356-i*25,['#ffb5d2aa','#ffe694aa','#aee9d6aa'][i],23,pi,rbEnd)
}
// Puffy smiling kawaii clouds drifting gently
for(const [cx0,cy0,sp] of [[156,108,22],[786,120,-18]]){
 local(cx0+sin(time*.8+cx0)*sp+pOutro*(sp>0?18:-18),cy0,0,()=>{
  dot(-34,6,27,'#ffffff');dot(34,8,25,'#ffffff');dot(0,-6,35,'#ffffff');box(-36,6,72,26,'#ffffff',12)
  dot(-11,2,2.8,cocoa);dot(11,2,2.8,cocoa)
  dot(-20,8,4.8,'#ffb8d0');dot(20,8,4.8,'#ffb8d0')
  path('M-4 6Q0 11 4 6',cocoa,2.2)
 })
}
// Rolling soft pastel hills behind meadow
path('M-80 412Q180 326 440 374T1040 348V560H-80Z','#d7f2e3')
path('M-80 412Q180 326 440 374T1040 348',cocoa,3)
// Pink gingham picnic meadow cloth at foreground
box(-80,394,1120,200,'#ffd9e8')
for(let x=-80;x<1040;x+=48)box(x,394,24,200,'#ffc4dc66')
for(let y=394;y<594;y+=36)box(-80,y,1120,18,'#ffffff55')
line(-80,394,1040,394,cocoa,3.2)
// Swaying pastel daisies along meadow edge
for(const [fx,fy,r] of [[104,424,24],[182,468,18],[778,468,20],[862,428,25]]){
 flower(fx,fy,r,6,'#ffffff',butter,sin(time*1.5+fx)*.35)
 ring(fx,fy,r*.28,cocoa,1.8)
}
// Mint Mochi Bear peeking & waddling in from right hill in Beat 2->3!
const bx=824-pBear*162,bHop=Math.abs(sin(time*5.2))*(pBear>0&&pBear<1?12:pParty*10)
c.fillStyle='#e5acc277';c.beginPath();c.ellipse(bx,424,78,14,0,0,pi*2);c.fill()
local(bx,342-bHop,sin(time*3.2+1)*.06,()=>{
 // Round bear ears
 for(const m of [-1,1]){
  dot(m*52,-68,22,mint);ring(m*52,-68,22,cocoa,3.6)
  dot(m*52,-68,11,mintL)
 }
 // Ultra-round squishy mochi bear body
 c.fillStyle=mint;c.beginPath();c.ellipse(0,0,82,76,0,0,pi*2);c.fill()
 c.strokeStyle=cocoa;c.lineWidth=3.8;c.stroke()
 c.fillStyle=cream;c.beginPath();c.ellipse(0,22,42,30,0,0,pi*2);c.fill()
 // Glossy bean eyes & peach cheeks
 for(const m of [-1,1]){
  dot(m*28,-14,6.5,cocoa);dot(m*28-2,-16,2,'#ffffff')
  c.fillStyle='#ffacc9aa';c.beginPath();c.ellipse(m*44,0,12,7,0,0,pi*2);c.fill()
 }
 c.fillStyle=cocoa;c.beginPath();c.ellipse(0,-4,6,4,0,0,pi*2);c.fill()
 path('M-8 4Q-4 10 0 5Q4 10 8 4',cocoa,2.8)
 // Stubby paws waving tea cup in Beat 3
 const pawUp=pParty*26+sin(time*5.5)*pParty*6
 for(const m of [-1,1]){
  c.fillStyle=mint;c.beginPath();c.ellipse(m*62,18-pawUp*(m===-1?1:.4),18,14,m*-.3,0,pi*2);c.fill()
  c.strokeStyle=cocoa;c.lineWidth=3.2;c.stroke()
 }
 if(pParty>.3){
  local(-68,-14-pawUp*.4,-.15,()=>{
   box(-11,-14,22,22,cream,6);c.strokeStyle=cocoa;c.lineWidth=2.4;c.beginPath();c.roundRect(-11,-14,22,22,6);c.stroke()
   box(-11,-6,22,8,pink,2)
  })
 }
})
// Main Marshmallow-Round Kawaii Bunny waddling in from left -> serving cake -> celebrating!
const bunX=188+pWalk*168,bunHop=Math.abs(sin(time*4.8))*(1-pCake*.4+pParty*.5)*14
c.fillStyle='#e5acc288';c.beginPath();c.ellipse(bunX,432,110,18,0,0,pi*2);c.fill()
local(bunX,322-bunHop,sin(time*2.8)*.055,()=>{
 // Plump round rabbit ears with pastel pink inner ears & ribbon bow
 for(const m of [-1,1]){
  local(m*46,-88,m*(.18+sin(time*3.6+m)*.08),()=>{
   c.fillStyle='#ffffff';c.beginPath();c.ellipse(0,-42,26,56,0,0,pi*2);c.fill()
   c.strokeStyle=cocoa;c.lineWidth=3.8;c.stroke()
   c.fillStyle='#ffc2da';c.beginPath();c.ellipse(0,-38,13,38,0,0,pi*2);c.fill()
  })
 }
 local(60,-108,.24,()=>{
  path('M0 0C-16 -18 -32 -5 -20 9C-9 18 0 7 0 0Z',pink);path('M0 0C-16 -18 -32 -5 -20 9C-9 18 0 7 0 0Z',cocoa,2.8)
  path('M0 0C16 -18 32 -5 20 9C9 18 0 7 0 0Z',pink);path('M0 0C16 -18 32 -5 20 9C9 18 0 7 0 0Z',cocoa,2.8)
  dot(0,2,8,butter);ring(0,2,8,cocoa,2.8)
 })
 // Ultra-round squishy mochi bunny body
 c.fillStyle='#ffffff';c.beginPath();c.ellipse(0,8,114,98,0,0,pi*2);c.fill()
 c.strokeStyle=cocoa;c.lineWidth=4;c.stroke()
 c.fillStyle='#fff0f6';c.beginPath();c.ellipse(0,44,62,38,0,0,pi*2);c.fill()
 // Tiny glossy bean eyes & soft peach cheeks
 for(const m of [-1,1]){
  if(pParty>.65&&sin(time*3.2)>.7){
   path('M'+(m*40-10)+' -12Q'+(m*40)+' -20 '+(m*40+10)+' -12',cocoa,3.6)
  }else{
   dot(m*40,-14,7.5,cocoa);dot(m*40-2.5,-16.5,2.4,'#ffffff')
  }
  c.fillStyle='#ffacc9bb';c.beginPath();c.ellipse(m*60,4,16,9.5,0,0,pi*2);c.fill()
 }
 c.fillStyle='#ff8cb8';c.beginPath();c.ellipse(0,-6,6,4,0,0,pi*2);c.fill()
 path('M-10 4Q-5 11 0 5Q5 11 10 4',cocoa,3)
 // Round paws (carrying basket in Beat 1, clapping/raising milk cup in Beat 3)
 const armLift=pParty*28+sin(time*6)*pParty*7
 for(const m of [-1,1]){
  c.fillStyle='#ffffff';c.beginPath();c.ellipse(m*62,36-armLift*(m===1?1:.5),22,16,m*-.35,0,pi*2);c.fill()
  c.strokeStyle=cocoa;c.lineWidth=3.4;c.stroke()
 }
 // Woven pastel picnic basket carried in Beat 1 before cake appears
 if(pCake<.5){
  local(84,38,sin(time*4.8)*.08,()=>{
   c.globalAlpha=1-pCake*2
   ring(0,-14,22,cocoa,3.6,pi,0)
   path('M-28 -12H28L22 24H-22Z','#f7cf86');path('M-28 -12H28L22 24H-22Z',cocoa,3)
   line(-24,2,24,2,cocoa,2);line(-10,-12,-8,24,cocoa,2);line(10,-12,8,24,cocoa,2)
   c.globalAlpha=1
  })
 }
 if(pParty>.3){
  local(86,6-armLift*.5,.14,()=>{
   box(-11,-14,22,22,cream,6);c.strokeStyle=cocoa;c.lineWidth=2.4;c.beginPath();c.roundRect(-11,-14,22,22,6);c.stroke()
   box(-11,-6,22,8,mint,2)
  })
 }
})
// Giant frosted strawberry shortcake on pastel plate popping up in center in Beat 2!
if(pCake>.02){
 const sc=pCake*(1+.05*sin(time*5)*pParty)
 local(516,418,0,()=>{
  c.scale(sc,sc)
  c.fillStyle='#ffffff';c.beginPath();c.ellipse(0,10,72,18,0,0,pi*2);c.fill();c.strokeStyle=cocoa;c.lineWidth=3.2;c.stroke()
  // Sponge cake base & pink frosting layer
  box(-48,-36,96,44,'#ffe7b0',10);c.strokeStyle=cocoa;c.lineWidth=3.2;c.beginPath();c.roundRect(-48,-36,96,44,10);c.stroke()
  box(-48,-18,96,12,pinkL,0)
  // Fluffy scalloped cream topping
  path('M-52 -24Q-42 -48 -24 -42Q0 -56 24 -42Q42 -48 52 -24Q34 -14 20 -24Q0 -12 -20 -24Q-34 -14 -52 -24Z','#ffffff')
  path('M-52 -24Q-42 -48 -24 -42Q0 -56 24 -42Q42 -48 52 -24',cocoa,3)
  // Big glossy strawberries on top
  for(const [sx,sy] of [[-24,-48],[0,-58],[24,-48]]){
   dot(sx,sy,11,berry);ring(sx,sy,11,cocoa,2.6);dot(sx-3,sy-3,2.5,'#ffffff')
  }
  // Floating sweet aroma hearts rising during Beat 2->3
  for(let h=0;h<3;h++){
   const hf=(time*.6+h*.33)%1
   local(-16+h*16+sin(hf*6+h)*8,-72-hf*58,0,()=>{
    c.globalAlpha=(1-hf)*pCake
    path('M0 5C-8 -2 -8 -9 -3 -9C-1 -9 0 -5 0 -5C0 -5 1 -9 3 -9C8 -9 8 -2 0 5Z',pink)
    c.globalAlpha=1
   })
  }
 })
}
// Plump butter-yellow mochi chick buddy hopping beside bunny
const chkX=bunX-136+pWalk*30+pParty*35,chkHop=Math.abs(sin(time*5.8+1))*16
local(chkX,406-chkHop,sin(time*5.8)*.1,()=>{
 c.fillStyle=butter;c.beginPath();c.ellipse(0,0,34,30,0,0,pi*2);c.fill()
 c.strokeStyle=cocoa;c.lineWidth=3.4;c.stroke()
 dot(-11,-4,4.5,cocoa);dot(11,-4,4.5,cocoa)
 dot(-19,4,5.5,'#ffaac6');dot(19,4,5.5,'#ffaac6')
 path('M-5 2L0 8L5 2Z','#ff925c');path('M-5 2L0 8L5 2Z',cocoa,2)
})
// Drifting pastel cherry blossom petals & sugar stars in Beat 3
if(pParty>.05){
 many(22,(i,a,b)=>{
  const px=(a*1040+time*(55+rand(i)*40))%1040-40
  const py=(b*460+time*(26+rand(i+3)*20)+sin(time*3+i)*14)%500-20
  local(px,py,time*2+i,()=>{
   c.globalAlpha=pParty*.9
   if(i%3===0)dot(0,0,4.5,butter)
   else path('M-7 0Q0 -6 7 0Q0 6 -7 0Z',i%2?pink:'#ffffff')
   c.globalAlpha=1
  })
 })
}
c.restore()
```

### K4 · Stick figures

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K4 Minimalist Monoline Stickman: generous empty gallery paper, crisp single-weight charcoal line, one coral-red balloon
const mono='#1b1f27',coral='#ff5a43',paper='#faf7f0'
// 3-act pantomime: Beat 1 walk up to puddle -> Beat 2 wind lifts stickman via red balloon over puddle -> Beat 3 lands, releases balloon to crescent moon
const pDraw=phase(0,1.1),pWalk=phase(.15,1.85),pLeap=phase(2.05,3.75),pRelease=phase(3.85,5.9)
// Subtle camera tracking follows the balloon leap & gently widens in Beat 3
const camX=pWalk*40+pLeap*120-phase(4.4,5.9)*50
const camY=-sin(pLeap*pi)*56-phase(3.85,5.2)*22
const camZ=1+sin(pLeap*pi)*.08-phase(4.4,5.9)*.06
// Warm gallery-white negative space with ultra-fine subtle paper grain
bg(paper)
noise(1800,'#1b1f2709')
c.save()
c.translate(480-camX,270-camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Single minimalist ink horizon line + gentle hill bump on right
const hLen=1040*pDraw
path('M-40 412H'+(460*pDraw)+'Q'+(590*pDraw)+' 412 '+(710*pDraw)+' 368T'+(hLen)+' 368',mono,2.4)
// Minimalist crescent moon appearing in upper-right empty space (Beat 2->3)
const moonA=phase(2.4,3.8)
if(moonA>.01){
 local(818,118,-.22,()=>{
  c.globalAlpha=moonA*.82
  path('M0 -24A24 24 0 1 0 18 16A19 19 0 1 1 0 -24Z',mono,2.4)
  c.globalAlpha=1
 })
}
// Minimalist single-stroke gliding ink birds traversing the open negative space
for(let i=0;i<3;i++){
 const bx=790+i*74-time*(28+i*4),by=118+i*28+sin(time*3.2+i)*7,fl=sin(time*6.5+i*1.5)*7
 path('M'+(bx-15)+' '+(by-fl)+'Q'+(bx-5)+' '+(by-9)+' '+bx+' '+by+'Q'+(bx+5)+' '+(by-9)+' '+(bx+15)+' '+(by-fl),mono,2.1)
}
// Minimalist oval ink puddle in center-left that the stickman leaps over!
if(pDraw>.45){
 c.save();c.globalAlpha=clamp((pDraw-.45)*2)*.65
 c.strokeStyle=mono;c.lineWidth=1.9
 c.beginPath();c.ellipse(478,416,66,9,0,0,pi*2);c.stroke()
 const rip=(time*1.1)%1
 c.globalAlpha*=1-rip
 c.beginPath();c.ellipse(478,416,12+rip*44,2+rip*5,0,0,pi*2);c.stroke()
 c.restore()
}
// Curled wind gusts sweeping across during Beat 2 lift!
const windShow=phase(1.85,2.45)*(1-phase(3.55,4.15))
if(windShow>.02){
 c.save();c.globalAlpha=windShow*.62
 for(let w=0;w<3;w++){
  const wx=140+w*150+((time*220+w*90)%460),wy=205+w*58
  path('M'+wx+' '+wy+'Q'+(wx+54)+' '+(wy-14)+' '+(wx+96)+' '+(wy-4)+'Q'+(wx+118)+' '+(wy-12)+' '+(wx+104)+' '+(wy-26)+'Q'+(wx+90)+' '+(wy-22)+' '+(wx+98)+' '+(wy-10),mono,1.9)
 }
 c.restore()
}
// Stickman trajectory: Beat 1 walks 160->368 on y=412; Beat 2 flies in graceful arc 368->664 over puddle; Beat 3 lands at 664, y=376 & looks up!
const groundY=x=>x<460?412:x<710?412-ease((x-460)/250)*36:376
const sx=168+pWalk*202+pLeap*294
const airLift=sin(pLeap*pi)*142
const walking=pWalk>0&&pWalk<1
const step=walking?sin(time*7.5):0
const bob=walking?Math.abs(step)*-5:0
const sy=groundY(sx)-airLift+bob
const inAir=airLift>8
// Subtle ground shadow shrinking as he flies high
c.save();c.globalAlpha=.16*(1-airLift/220)
c.fillStyle=mono;c.beginPath();c.ellipse(sx,groundY(sx)+2,24,4,0,0,pi*2);c.fill();c.restore()
// Hand anchor in world coords (to attach balloon string cleanly!)
const figSc=1.22
const handOffX=(inAir?24:pRelease>.05?34:42)*figSc
const handOffY=(inAir?-168:pRelease>.05?-154-sin(pRelease*pi)*18:-118)*figSc
const handWX=sx+handOffX,handWY=sy+handOffY
// Draw minimalist expressive monoline stickman
local(sx,sy,inAir?-.16+sin(time*5)*.06:0,()=>{
 c.scale(figSc,figSc)
 // Legs: striding in Beat 1, dangling/kicking in mid-air in Beat 2, relaxed stance in Beat 3
 if(inAir){
  const kick=sin(time*9)*16
  path('M0 -68Q'+(10+kick*.4)+' -36 '+(-16+kick)+' -8',mono,3.4)
  path('M0 -68Q'+(18-kick*.4)+' -38 '+(18-kick)+' -12',mono,3.4)
 }else{
  for(const m of [-1,1]){
   const sw=walking?m*step*28:m*14
   const kn=sw*.5+(walking?6:2)
   path('M0 -68Q'+kn+' -36 '+sw+' -2',mono,3.4)
   line(sw,-2,sw+11,-2,mono,3.4)
  }
 }
 // Slightly curved poetic spine
 path('M0 -68Q-5 -106 2 -142',mono,3.4)
 // Arms: back arm swings / balances, front arm holds balloon string then waves farewell!
 const backArmX=inAir?-36:walking?-24-step*16:-22
 const backArmY=inAir?-110:-86
 const locHX=handOffX/figSc,locHY=handOffY/figSc
 path('M-1 -128Q'+(backArmX*.6)+' -108 '+backArmX+' '+backArmY,mono,3.3)
 path('M2 -128Q'+(locHX*.55)+' '+(inAir?-152:-118)+' '+locHX+' '+locHY,mono,3.3)
 // Head tilted gently upward in Beat 3 to watch the released red balloon float to the moon
 const headLook=inAir?-.22:pRelease>0?-clamp(pRelease*2.4)*.32:sin(time*2.5)*.05
 local(4,-168,headLook,()=>{
  ring(0,0,24,mono,3.4)
  dot(10,-4,2.8,mono)
  path('M6 8Q13 13 18 6',mono,2.2)
 })
 // Signature flowing coral-red scarf trailing in the breeze
 const sf=sin(time*6.2)*(inAir?14:7)
 path('M-9 -138Q2 -133 13 -138',coral,6)
 path('M-7 -137Q-36 '+(-142+sf)+' '+(-62-windShow*18)+' '+(-126-sf*.7),coral,6)
})
// The iconic coral-red balloon: held in Beats 1 & 2 -> floats freely up toward the crescent moon in Beat 3!
const freeFloat=pRelease
const blX=handWX+24+sin(time*2.6)*10+freeFloat*124
const blY=handWY-112+cos(time*2.8)*7-freeFloat*208
// Graceful curved balloon string
const strBotX=freeFloat>.01?blX-18-sin(time*3)*10:handWX
const strBotY=freeFloat>.01?blY+116:handWY
path('M'+strBotX+' '+strBotY+'Q'+((strBotX+blX)/2+sin(time*2.5)*10)+' '+((strBotY+blY)/2)+' '+blX+' '+(blY+30),mono,1.7)
// Balloon body with crisp highlight & little tied knot
local(blX,blY,sin(time*2.2)*.08,()=>{
 c.fillStyle=coral;c.beginPath();c.ellipse(0,0,26,32,0,0,pi*2);c.fill()
 c.strokeStyle=mono;c.lineWidth=2.5;c.stroke()
 path('M-3 32L0 37L3 32Z',coral);path('M-3 32L0 37L3 32Z',mono,1.8)
 path('M-11 -14Q-4 -22 4 -17','#ffffff',2.6)
})
// Warm coral poetic spark blooming beside the stickman in Beat 3 after he lets go
const sparkA=phase(4.25,5.1)
if(sparkA>.02){
 local(sx-36,sy-216-sparkA*8,0,()=>{
  c.globalAlpha=sparkA
  for(let i=0;i<8;i++){
   const a=i*pi/4+time*.5,r0=7,r1=17+sin(time*5+i)*3
   line(cos(a)*r0,sin(a)*r0,cos(a)*r1,sin(a)*r1,coral,2.4)
  }
  dot(0,0,4.5,coral)
  c.globalAlpha=1
 })
}
c.restore()
```

### K5 · Memphis figures

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K5 Corporate Memphis / Alegria Flat Vector People: elongated rubbery limbs, small heads, sculptural flat shapes, zero outlines on figures
const cream='#fff3dc',inkM='#1b203d',corM='#ff6448',cobM='#2b54c2',mintM='#2ea88e',lavM='#b49cf5',goldM='#ffca47',skin1='#ffb892',skin2='#d9865c'
// 3-act choreography: Beat 1 Left Alegria strides in carrying chart -> Beat 2 Right Alegria leaps in & snaps module -> Beat 3 both high-five as dashboard illuminates
const pIn1=phase(0,1.8),pIn2=phase(1.65,3.2),pSnap=phase(2.8,3.8),pHi5=phase(3.85,4.65),pGlow=phase(4.5,6.0)
const camZ=1+phase(1.8,3.3)*.08-phase(3.9,4.7)*.05
const camX=phase(1.8,3.3)*18-phase(3.9,4.7)*18
bg(cream)
c.save()
c.translate(480-camX,270);c.scale(camZ,camZ);c.translate(-480,-270)
// Oversized organic flat background color blobs
path('M-60 440Q120 198 356 266Q546 318 608 580H-60Z','#f7e1ba')
path('M590 -40Q730 164 1020 116V-40Z','#dce8ff')
// Giant swaying Corporate Memphis botanical leaves framing left & right
local(104,462,sin(time*1.8)*.05,()=>{
 path('M0 0Q-68 -122 -14 -244Q52 -130 0 0Z',mintM)
 path('M0 0Q-14 -116 -14 -232','#1d7866',3.2)
 path('M18 0Q92 -78 118 -174Q30 -134 18 0Z','#25917b')
})
local(874,468,-sin(time*1.6)*.05,()=>{
 path('M0 0Q58 -134 10 -248Q-54 -144 0 0Z',lavM)
 path('M0 0Q10 -124 10 -234','#7b64bd',3.2)
 path('M-16 0Q-84 -74 -102 -156Q-24 -120 -16 0Z','#9980e3')
})
// Classic Memphis confetti patterns (dot grid, bold zigzag, geometric rings & triangles)
for(let r=0;r<4;r++)for(let k=0;k<5;k++)dot(64+k*18,62+r*18,2.6,inkM)
path('M740 76L760 58L780 76L800 58L820 76L840 58',corM,5.5)
ring(196,136,18,cobM,5);dot(804,174,11,goldM)
path('M178 462L204 426L226 466Z',goldM)
// Dynamic celebratory confetti drifting outward in Beat 3
if(pHi5>.05){
 const conf=[[318,98,corM],[648,92,mintM],[484,64,goldM],[266,186,lavM],[702,188,cobM]]
 conf.forEach(([cx0,cy0,cc],idx)=>{
  const spread=pHi5*22+pGlow*26
  const ang=idx*1.25+time*.7
  local(cx0+cos(ang)*spread,cy0-spread*.45,time*1.6+idx,()=>{
   if(idx%3===0)ring(0,0,10,cc,3.6)
   else if(idx%3===1)path('M-10 8L0 -10L10 8Z',cc)
   else dot(0,0,7,cc)
  })
 })
}
// Ground baseline
line(96,464,864,464,inkM,3.2)
// Floating editorial white dashboard canvas in upper center (lifts cleanly above high-five arms!)
const boardY=136-pSnap*14+sin(time*2.6)*6
local(480,boardY,.022*cos(time*2.1)*(1-pSnap*.5),()=>{
 box(-154,-82,308,164,'#ffffff',16)
 c.strokeStyle=inkM;c.lineWidth=3.2;c.beginPath();c.roundRect(-154,-82,308,164,16);c.stroke()
 // Top header dots & skeleton bars
 dot(-126,-56,7,corM);dot(-104,-56,7,goldM);dot(-82,-56,7,mintM)
 box(-54,-61,116,10,inkM,5);box(74,-61,56,10,'#d4dff2',5)
 // Left module: ascending colorful bar chart (snapped by Left character in Beat 1->2)
 const barP=phase(.9,2.1)+pHi5*.35
 for(let i=0;i<4;i++){
  const bh=(24+i*16)*clamp(barP)*(1+pGlow*.18*sin(time*4+i))
  box(-126+i*34,54-bh,24,bh,[corM,mintM,cobM,lavM][i],5)
 }
 // Right module: snapped pie-chart card delivered by Right character in Beat 2!
 const modOffX=(1-pSnap)*140,modOffY=(1-pSnap)*56
 local(76+modOffX,12+modOffY,(1-pSnap)*.22,()=>{
  c.globalAlpha=phase(1.8,2.5)
  box(-56,-44,112,88,'#f4f7ff',12)
  c.strokeStyle=cobM;c.lineWidth=2.6;c.beginPath();c.roundRect(-56,-44,112,88,12);c.stroke()
  // Crisp geometric pie chart
  dot(0,0,28,goldM)
  c.fillStyle=corM;c.beginPath();c.moveTo(0,0);c.arc(0,0,28,-pi/2,pi*.35+pGlow*.6);c.closePath();c.fill()
  c.fillStyle=mintM;c.beginPath();c.moveTo(0,0);c.arc(0,0,28,pi*.35+pGlow*.6,pi*1.1);c.closePath();c.fill()
  dot(0,0,10,'#ffffff')
  c.globalAlpha=1
 })
 // Green completion check badge pops on top-right corner in Beat 3!
 if(pHi5>.05){
  local(146,-74,0,()=>{
   c.scale(pHi5,pHi5)
   dot(0,0,22,mintM)
   path('M-9 1L-2 8L10 -6','#ffffff',4.5)
  })
 }
})
// Character 1 (Left): Elongated Alegria figure in coral sweater & deep navy rubbery trousers
const c1x=140+pIn1*174+pHi5*28,sw1=sin(time*3.4)
local(c1x,326+sin(time*3.4)*5-pHi5*10,.03*sw1,()=>{
 // Long exaggerated striding legs
 path('M-16 26Q-62 84 -106 132',inkM,32)
 path('M16 26Q64 82 106 132','#2a3466',32)
 box(-132,124,52,16,'#ffffff',7);box(-132,135,52,5,corM,2)
 box(90,124,52,16,'#ffffff',7);box(90,135,52,5,corM,2)
 // Left sweeping arm (balances behind)
 path('M-40 -52Q-112 -64 -146 '+(-22+sin(time*3.6)*18),cobM,22)
 dot(-150,-22+sin(time*3.6)*18,13,skin1)
 // Right long rubbery arm: lifts dashboard in Beat 1-2, arches UP to high-five cleanly below dashboard in Beat 3!
 const r1x=136+pHi5*20,r1y=-96-pHi5*14+cos(time*4)*8
 path('M42 -54Q104 -68 '+r1x+' '+r1y,cobM,22)
 dot(r1x+4,r1y,14,skin1)
 // Sculptural flat coral sweater torso
 path('M-52 -72Q0 -90 52 -72L68 38H-66Z',corM)
 path('M-20 -74Q0 -56 20 -74','#ffffff',4.5)
 // Small Alegria head with flowing cobalt-navy hair swoop
 path('M-18 -134Q-60 -116 -76 -78Q-30 -72 -10 -102Z',inkM)
 dot(4,-120,22,skin1)
 path('M-18 -124Q-14 -154 14 -146Q32 -140 24 -118Q6 -132 -18 -124Z',inkM)
 dot(11,-120,2.5,inkM);path('M7 -111Q13 -107 18 -111',inkM,2.2)
})
// Character 2 (Right): Elongated Alegria figure in mustard tunic & lilac rubbery trousers leaps in from right!
const c2x=868-pIn2*216-pHi5*24,c2Jump=sin(pIn2*pi)*48
local(c2x,326-c2Jump+cos(time*3.2)*5-pHi5*10,-.03*sin(time*3.2),()=>{
 // Long rubbery lilac legs
 path('M-14 26Q-62 84 -102 132','#6e58b8',30)
 path('M16 26Q66 84 110 132',lavM,30)
 box(-128,124,50,16,'#ffffff',7);box(-128,135,50,5,mintM,2)
 box(94,124,50,16,'#ffffff',7);box(94,135,50,5,mintM,2)
 // Right trailing arm
 path('M40 -52Q106 -68 142 '+(-28-sin(time*3.5)*18),mintM,22)
 dot(146,-28-sin(time*3.5)*18,13,skin2)
 // Left long rubbery arm: pushes pie-card into dashboard in Beat 2, meets Character 1 for high-five cleanly below dashboard in Beat 3!
 const l2x=-136-pHi5*20,l2y=-96-pHi5*14+sin(time*4)*8
 path('M-40 -54Q-104 -68 '+l2x+' '+l2y,mintM,22)
 dot(l2x-4,l2y,14,skin2)
 // Sculptural flat mustard tunic torso
 path('M-50 -70Q0 -88 50 -70L64 38H-62Z',goldM)
 path('M-18 -72Q0 -54 18 -72',inkM,4)
 // Small Alegria head with sculptural bun hairstyle
 dot(18,-144,15,inkM)
 dot(-4,-120,22,skin2)
 path('M-24 -120Q-20 -150 8 -146Q24 -142 18 -120Q0 -132 -24 -120Z',inkM)
 dot(-11,-120,2.5,inkM);path('M-17 -111Q-11 -107 -6 -111',inkM,2.2)
})
// Crisp starburst flash right at the high-five impact point in Beat 3!
if(pHi5>.25){
 const hfA=clamp((pHi5-.25)*1.5)
 local(484,218,time*.5,()=>{
  c.globalAlpha=hfA
  for(let i=0;i<8;i++){
   const a=i*pi/4,r0=14,r1=28+sin(time*9+i)*5
   line(cos(a)*r0,sin(a)*r0,cos(a)*r1,sin(a)*r1,corM,3.5)
  }
  c.globalAlpha=1
 })
}
c.restore()
```

### K6 · Clear line comics

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K6 Ligne Claire Franco-Belgian Adventure Comic: crisp uniform 2.4px black ink outlines, pure flat fills, white comic gutter
const inkL='#171a22',skyL='#b8dff0',brick='#d96846',ochre='#f2c868',redC='#d93d3d',cream='#f9f5eb',slate='#4a6ea3',blueS='#3b7ab8'
// 3-act Tintin-style chase: Beat 1 bursts from bookshop with map -> Beat 2 sprints to red touring car -> Beat 3 jumps in & drives off with terrier on hood!
const pSprint=phase(.35,2.45),pBoard=phase(2.35,3.25),pDrive=phase(3.35,5.95)
// Pan camera smoothly rightward across a wider European boulevard!
const panX=pSprint*120+pDrive*245
bg(cream)
// Clip cleanly inside crisp comic panel margin
c.save()
c.beginPath();c.rect(24,22,912,496);c.clip()
box(24,22,912,370,skyL)
// Flat-outlined Ligne Claire cumulus clouds (slow parallax)
for(const [cx,cy,sc] of [[186,96,1],[568,84,.82],[892,102,.95]]){
 local(cx-panX*.22+time*8*sc,cy,0,()=>{
  c.scale(sc,sc)
  path('M-64 14Q-74 -12 -46 -16Q-36 -42 -4 -34Q22 -48 44 -22Q72 -20 68 14Z','#ffffff')
  path('M-64 14Q-74 -12 -46 -16Q-36 -42 -4 -34Q22 -48 44 -22Q72 -20 68 14Z',inkL,2.4)
 })
}
// World layer scrolled by panX
c.save();c.translate(-panX,0)
// Building 1: Brussels bookshop with stepped gable & striped awning
local(184,392,0,()=>{
 box(-138,-228,276,228,'#f7e6c4');c.strokeStyle=inkL;c.lineWidth=2.4;c.strokeRect(-138,-228,276,228)
 path('M-144 -228L-104 -268H-68V-296L0 -326L68 -296V-268H104L144 -228Z',brick)
 path('M-144 -228L-104 -268H-68V-296L0 -326L68 -296V-268H104L144 -228Z',inkL,2.4)
 // Upper windows
 for(let k=0;k<3;k++){
  const wx=-102+k*78
  box(wx,-196,46,60,'#8ec5de');c.strokeRect(wx,-196,46,60)
  line(wx+23,-196,wx+23,-136,inkL,2);line(wx,-166,wx+46,-166,inkL,2)
 }
 // Bookshop storefront & doorway
 box(-114,-98,228,98,'#fff9ee');c.strokeRect(-114,-98,228,98)
 box(-26,-84,52,84,'#5a3d2b');c.strokeRect(-26,-84,52,84);dot(14,-42,3,ochre)
 for(let i=0;i<7;i++){
  box(-116+i*33,-108,33,24,i%2?redC:'#fff9ee');c.strokeRect(-116+i*33,-108,33,24)
 }
})
// Building 2: Classic ochre corner townhouse
local(560,392,0,()=>{
 box(-138,-248,276,248,'#f3d5a3');c.strokeStyle=inkL;c.lineWidth=2.4;c.strokeRect(-138,-248,276,248)
 path('M-148 -248L-112 -306H112L148 -248Z',slate)
 path('M-148 -248L-112 -306H112L148 -248Z',inkL,2.4)
 for(let r=0;r<2;r++)for(let k=0;k<3;k++){
  const wx=-102+k*78,wy=-214+r*88
  box(wx,wy,46,58,'#8ec5de');c.strokeRect(wx,wy,46,58)
  line(wx+23,wy,wx+23,wy+58,inkL,2);line(wx,wy+29,wx+46,wy+29,inkL,2)
 }
})
// Building 3: European belfry clocktower (revealed as camera pans right in Beat 2->3!)
local(966,392,0,()=>{
 box(-132,-234,264,234,'#e8d9c0');c.strokeStyle=inkL;c.lineWidth=2.4;c.strokeRect(-132,-234,264,234)
 // Clocktower spire
 box(-54,-332,108,98,'#f7ebd4');c.strokeRect(-54,-332,108,98)
 path('M-62 -332L0 -382L62 -332Z',slate);path('M-62 -332L0 -382L62 -332Z',inkL,2.4)
 dot(0,-284,26,'#ffffff');ring(0,-284,26,inkL,2.4)
 line(0,-284,0,-300,inkL,2.4);line(0,-284,14,-280,inkL,2.4)
 // Ground archways
 for(let k=0;k<3;k++){
  const ax=-88+k*88
  path('M'+(ax-26)+' 0V-66Q'+ax+' -96 '+(ax+26)+' -66V0Z','#6a7f96')
  path('M'+(ax-26)+' 0V-66Q'+ax+' -96 '+(ax+26)+' -66V0Z',inkL,2.4)
 }
})
// Streetlamp between buildings
local(374,392,0,()=>{
 line(0,0,0,-176,inkL,4.5);path('M0 -176Q22 -192 34 -176',inkL,3.2)
 path('M24 -176H44L40 -156H28Z',ochre);path('M24 -176H44L40 -156H28Z',inkL,2.2)
})
// Cobblestone sidewalk & road stretching full pan length
box(-20,392,1380,40,'#d9d0c1');line(-20,392,1360,392,inkL,2.6)
box(-20,432,1380,96,'#9ea5ad');line(-20,432,1360,432,inkL,2.6)
for(let i=0;i<24;i++)line(24+i*58,392,12+i*58,432,inkL,1.4)
for(let i=0;i<16;i++)box(24+i*92,474,44,6,'#e8e2d5',2)
// Vintage red European open-top touring car (parked at x=668, accelerates to x=1060 in Beat 3!)
const carX=668+pDrive*380,carBounce=pDrive>.02?sin(time*24)*2.2:0
const wheelRot=pDrive*22
// Exhaust smoke puffs behind car when driving
if(pDrive>.02){
 for(let e=0;e<4;e++){
  const ef=(time*2.2+e*.25)%1
  const ex=carX-118-ef*76,ey=446-ef*24
  dot(ex,ey,8+ef*14,'#ffffff');ring(ex,ey,8+ef*14,inkL,2)
 }
 // Crisp flat horizontal Ligne Claire speed lines behind car
 for(let s=0;s<4;s++){
  const sy=396+s*18
  line(carX-136-s*18,sy,carX-210-s*26,sy,inkL,2.2)
 }
}
// Draw car chassis & seated reporter once boarded
local(carX,454+carBounce,0,()=>{
 // Seated reporter inside open cockpit when pBoard > 0.55
 if(pBoard>.55){
  local(-16,-44,0,()=>{
   path('M-22 -48H18L24 0H-24Z',ochre);path('M-22 -48H18L24 0H-24Z',inkL,2.4)
   // Flying trenchcoat scarf in wind
   path('M-18 -40Q-48 '+(-44+sin(time*14)*6)+' -70 '+(-30-sin(time*14)*5),blueS,7)
   path('M-18 -40Q-48 '+(-44+sin(time*14)*6)+' -70 '+(-30-sin(time*14)*5),inkL,2.2)
   // Raised cheering hand holding treasure map while steering
   path('M10 -34L36 -56',ochre,8);path('M10 -34L36 -56',inkL,2.4)
   box(30,-74,18,22,'#fff4d2',2);c.strokeStyle=inkL;c.lineWidth=2;c.strokeRect(30,-74,18,22)
   dot(0,-68,20,'#ffd9bc');ring(0,-68,20,inkL,2.4)
   path('M-18 -74Q-14 -96 4 -92Q16 -108 26 -90Q16 -84 18 -74Q2 -80 -18 -74Z','#d9843b')
   path('M-18 -74Q-14 -96 4 -92Q16 -108 26 -90Q16 -84 18 -74',inkL,2.4)
   dot(7,-68,2.4,inkL);dot(14,-68,2.4,inkL);path('M6 -60Q11 -56 16 -60',inkL,2)
  })
 }
 // Classic touring car body (flat red, uniform outline)
 path('M-108 0V-40L-66 -44L-46 -64H18L42 -42L108 -34V0Z',redC)
 path('M-108 0V-40L-66 -44L-46 -64H18L42 -42L108 -34V0Z',inkL,2.6)
 // Angled windshield
 path('M18 -64L34 -94L42 -94L28 -64Z','#c7e8f5')
 path('M18 -64L34 -94L42 -94L28 -64Z',inkL,2.4)
 // Chrome bumpers & headlight
 box(-116,-14,20,10,'#e8ecef',3);c.strokeStyle=inkL;c.lineWidth=2.2;c.strokeRect(-116,-14,20,10)
 box(98,-14,20,10,'#e8ecef',3);c.strokeRect(98,-14,20,10)
 dot(108,-26,8,ochre);ring(108,-26,8,inkL,2.2)
 // Spinning spoked vintage wheels
 for(const m of [-1,1]){
  local(m*66,0,wheelRot,()=>{
   dot(0,0,22,inkL);dot(0,0,12,'#f7e6c4');ring(0,0,12,inkL,2)
   line(-10,0,10,0,inkL,2);line(0,-10,0,10,inkL,2);dot(0,0,4,inkL)
  })
 }
})
// Running reporter outside car during Beat 1 & Beat 2 (leaps into car at pBoard!)
if(pBoard<=.55){
 const rx=188+pSprint*392+pBoard*82
 const jumpIn=sin(clamp(pBoard/.55)*pi)*46
 const st=sin(time*11),rb=Math.abs(st)*-6
 // Comic dust puffs kicking up behind running heels
 if(pSprint>.08&&pSprint<.95){
  for(let d=0;d<3;d++){
   const df=(time*2.6+d*.33)%1
   dot(rx-32-df*38,444-df*14,6+df*7,'#ffffff');ring(rx-32-df*38,444-df*14,6+df*7,inkL,1.8)
  }
 }
 local(rx,450+rb-jumpIn,.08*pSprint,()=>{
  for(const m of [-1,1]){
   const lg=m*st*28
   path('M'+(m*6)+' -52L'+(m*6+lg)+' -8',inkL,9)
   path('M'+(m*6)+' -52L'+(m*6+lg)+' -8','#7a5438',5)
   box(m*6+lg-6,-10,24,10,'#3b2a20',4);c.strokeStyle=inkL;c.lineWidth=2.2;c.strokeRect(m*6+lg-6,-10,24,10)
  }
  path('M-26 -116H22L32 -40H-32Z',ochre);path('M-26 -116H22L32 -40H-32Z',inkL,2.5)
  path('M-15 -116L0 -94L15 -116Z',blueS);path('M-15 -116L0 -94L15 -116Z',inkL,2.2)
  // Front arm clutching rolled treasure map
  path('M18 -102L46 -94',ochre,9);path('M18 -102L46 -94',inkL,2.4)
  box(40,-112,18,22,'#fff4d2',2);c.strokeStyle=inkL;c.lineWidth=2;c.strokeRect(40,-112,18,22)
  // Head with iconic upward quiff
  dot(0,-142,23,'#ffd8bc');ring(0,-142,23,inkL,2.5)
  path('M-22 -150Q-18 -176 4 -172Q18 -188 28 -170Q18 -164 22 -152Q4 -160 -22 -150Z','#d9843b')
  path('M-22 -150Q-18 -176 4 -172Q18 -188 28 -170Q18 -164 22 -152',inkL,2.4)
  dot(8,-142,2.5,inkL);dot(16,-142,2.5,inkL);path('M7 -132Q13 -128 18 -132',inkL,2)
 })
}
// Scruffy little white terrier: sprints ahead in Beats 1-2, hops onto car hood in Beat 3!
const dogX=pBoard>.5?carX+68:268+pSprint*428+pBoard*46
const dogY=pBoard>.5?414+carBounce:452-Math.abs(sin(time*12))*8
local(dogX,dogY,0,()=>{
 box(-19,-22,38,16,'#ffffff',7);c.strokeStyle=inkL;c.lineWidth=2.4;c.beginPath();c.roundRect(-19,-22,38,16,7);c.stroke()
 dot(18,-26,12,'#ffffff');ring(18,-26,12,inkL,2.4);dot(28,-25,3,inkL);dot(20,-29,2,inkL)
 path('M-19 -20L-27 -32',inkL,2.6)
 for(const m of [-11,10])line(m,-6,m+(pBoard>.5?0:sin(time*12+m)*7),2,inkL,3)
})
c.restore() // end panX world
// Crisp Ligne Claire comic speech balloons (Beat 1 clue -> Beat 3 departure!)
const bub1=phase(.25,.7)*(1-phase(1.85,2.2))
if(bub1>.03){
 local(338,128,0,()=>{
  c.scale(bub1,bub1)
  path('M-116 -36H116Q128 -36 128 -24V18Q128 30 116 30H-22L-48 58L-42 30H-116Q-128 30 -128 18V-24Q-128 -36 -116 -36Z','#ffffff')
  path('M-116 -36H116Q128 -36 128 -24V18Q128 30 116 30H-22L-48 58L-42 30H-116Q-128 30 -128 18V-24Q-128 -36 -116 -36Z',inkL,2.8)
  text('@{t1}',0,7,25,inkL,'PingFang SC',800)
 })
}
const bub2=phase(3.25,3.65)
if(bub2>.03){
 local(588+pDrive*82,122,0,()=>{
  c.scale(bub2,bub2)
  path('M-128 -38H128Q142 -38 142 -24V20Q142 34 128 34H18L-8 64L-2 34H-128Q-142 34 -142 20V-24Q-142 -38 -128 -38Z','#ffffff')
  path('M-128 -38H128Q142 -38 142 -24V20Q142 34 128 34H18L-8 64L-2 34H-128Q-142 34 -142 20V-24Q-142 -38 -128 -38Z',inkL,2.8)
  text('@{t2}',0,8,26,inkL,'PingFang SC',800)
 })
}
c.restore() // end panel clip
frameBox(24,22,912,496,inkL,4)
```

### K7 · Anime

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K7 Anime Cel (Shinkai Golden-Hour Sky): crisp cel-shaded linework, sculpted hair rim light, big jewel eyes, cinematic tilt-down & push-in
const inkA='#181e38',hairD='#1d2c54',hairM='#2e487e',skinA='#ffe3cc',skinS='#e8ad94',rimGold='#ffd79e'
// 3-act cinema camera: Beat 1 sky tilt-down revealing coastal train -> Beat 2 push-in & girl turns toward camera -> Beat 3 hero gaze, blink, sakura & lens flare
const pTilt=phase(0,1.95),pTurn=phase(2.0,3.7),pHero=phase(3.75,4.65),pDrift=phase(4.5,6.0)
const camZ=1+pTurn*.18+pDrift*.04
const camY=-96*(1-pTilt)+pTurn*22
const camX=-pTurn*28
// Shinkai twilight-to-apricot sunset sky gradient
const skyG=c.createLinearGradient(0,0,0,540)
skyG.addColorStop(0,'#1b4382');skyG.addColorStop(.42,'#5078b5');skyG.addColorStop(.74,'#f09f84');skyG.addColorStop(1,'#ffd9a6')
bg(skyG)
c.save()
c.translate(480-camX,270-camY);c.scale(camZ,camZ);c.translate(-480,-270)
// High-altitude jet contrail slicing diagonally across upper sky
c.save();c.globalAlpha=.72
const jetX=160+time*62,jetY=-30+time*10
path('M-80 -64L'+jetX+' '+jetY,'#fff7ee',3.2)
path('M-80 -58L'+(jetX-12)+' '+(jetY+4),'#ffd8c277',5.5)
dot(jetX,jetY,3,'#ffffff')
c.restore()
// Glowing low sunset sun & warm atmospheric bloom
const sunFlare=1+pHero*.38+sin(time*2.6)*.06
shade(714,296,245*sunFlare,'#ffe3a888')
dot(714,296,42,'#fff9eb')
// Towering painterly cel-shaded Shinkai cumulonimbus clouds (sculpted coral-lit tops, lavender-blue bases)
const cloudBank=[
 [708,292,142,58],[766,246,102,52],[652,258,92,48],[728,196,68,46],[838,278,96,46],
 [198,278,118,50],[146,240,86,44],[264,254,78,42]
]
for(const [cx,cy,rx,ry] of cloudBank){
 c.fillStyle='#6e71a8cc';c.beginPath();c.ellipse(cx+10,cy+14,rx,ry,0,0,pi*2);c.fill()
 c.fillStyle='#f7c6b4';c.beginPath();c.ellipse(cx,cy+2,rx*.94,ry*.9,0,0,pi*2);c.fill()
 c.fillStyle='#fff2e3';c.beginPath();c.ellipse(cx-10,cy-10,rx*.76,ry*.7,0,0,pi*2);c.fill()
}
// Distant coastal bay, city skyline & commuter train crossing sunset bridge!
box(-120,418,1200,150,'#2e3c63')
// Shimmering sunset reflection on coastal water
for(let r=0;r<7;r++){
 box(642+sin(time*3+r)*14,426+r*11,132-r*12,4,'#ffd79e66',2)
}
hills(414,22,.3,'#243054')
for(let i=0;i<18;i++)box(i*62-30,414-rand(i*7)*42,36,52,'#1c2747')
// Elevated railway bridge & glowing commuter train sliding left-to-right across Beats 1-2!
box(-100,404,1160,8,'#18213c')
const trX=-260+phase(0,3.8)*1280
for(let carI=0;carI<4;carI++){
 const cx=trX+carI*86
 box(cx,382,80,22,'#263458',3)
 for(let w=0;w<4;w++)box(cx+8+w*17,388,11,9,'#ffe8a3',1.5)
}
// Iconic anime utility pole & sweeping power lines on right
line(816,120,816,560,'#171e36',6.5)
line(780,174,852,174,'#171e36',4.2);line(788,198,844,198,'#171e36',3.2)
path('M-100 132Q380 226 788 174','#171e3688',1.6)
path('M-100 162Q400 258 844 198','#171e3677',1.4)
// Overpass steel guardrail behind protagonist
line(-100,442,1060,442,'#283454',7);line(-100,440,1060,440,rimGold,2)
for(let p=0;p<11;p++)line(-40+p*106,442,-40+p*106,560,'#1e2742',7)
// Cel-shaded anime protagonist portrait: graceful asymmetric wind-swept hair, turning smoothly from looking right -> warm 3/4 gaze!
const wind=sin(time*3.4),gust=sin(time*6.2)*.4
const turnAmt=pTurn // 0 = looking right toward sea, 1 = turning back toward viewer
const faceOff=(1-turnAmt)*18
const blink=(time>4.05&&time<4.22)||(time>5.45&&time<5.58)
local(372,368,.022*sin(time*1.8)-turnAmt*.018,()=>{
 // Layered asymmetric wind-swept anime hair locks streaming gracefully to the LEFT in coastal breeze!
 path('M-76 -84Q-136 -30 '+(-192+wind*24)+' 54Q-136 52 '+(-164+wind*18)+' 132Q-98 118 -72 178H78Q96 108 82 -42Z',hairD)
 // Tapered secondary wind-blown locks
 path('M-84 -42Q-156 14 '+(-224+wind*30+gust*12)+' 74Q-166 70 -116 42Z',hairM)
 path('M-78 16Q-142 74 '+(-196+wind*26)+' 142Q-132 128 -86 92Z',hairD)
 // Warm golden sunset rim light tracing right hair edge
 path('M82 -42Q98 32 76 122',rimGold,4)
 // Refined sailor uniform shoulders, navy collar & fluttering crimson ribbon
 path('M-112 214Q-102 104 -32 82H34Q104 104 118 214Z','#f5f7fc')
 path('M-112 214Q-102 104 -32 82H34Q104 104 118 214Z',inkA,2.8)
 path('M-86 98L0 162L86 98L108 136L0 198L-108 136Z','#243a6b')
 path('M-80 106L0 152L80 106','#ffffff',2.4)
 // Fluttering ribbon tails blown left
 path('M0 158L'+(-38+wind*14)+' 206L'+(-14+wind*9)+' 212L4 164Z','#e63956')
 path('M4 158L'+(22+wind*10)+' 202L'+(4+wind*7)+' 208L-4 164Z','#cf2947')
 dot(0,158,10.5,'#ff5470')
 // Slender neck with crisp cel-shaded shadow
 box(-18,26,36,64,skinA,10)
 path('M-18 36Q0 64 18 36V62H-18Z',skinS)
 // Sculpted anime face contour & golden sunset rim light along right jaw
 path('M-68 -80Q-72 24 0 58Q72 24 68 -80Q62 -142 0 -142Q-62 -142 -68 -80Z',skinA)
 path('M18 -124Q68 -88 64 -16Q56 32 6 56Q48 20 46 -44Q42 -96 18 -124Z',skinS)
 path('M64 -70Q70 12 22 48',rimGold,3.2)
 path('M-68 -80Q-72 24 0 58Q72 24 68 -80',inkA,2.6)
 // Big jewel-like sapphire anime eyes (narrowing slightly on far eye when in 3/4 profile!)
 for(const m of [-1,1]){
  const ex=m*31+faceOff*.85,ey=-20
  const eyeW=m===1?21-(1-turnAmt)*4:21
  if(blink){
   path('M'+(ex-eyeW)+' '+(ey+2)+'Q'+ex+' '+(ey+11)+' '+(ex+eyeW)+' '+(ey+2),inkA,4)
  }else{
   path('M'+(ex-eyeW)+' '+(ey+2)+'Q'+ex+' '+(ey-17)+' '+(ex+eyeW)+' '+(ey+1)+'Q'+ex+' '+(ey+15)+' '+(ex-eyeW)+' '+(ey+2)+'Z','#ffffff')
   c.fillStyle='#204788';c.beginPath();c.ellipse(ex+faceOff*.2,ey+1,12,13.5,0,0,pi*2);c.fill()
   c.fillStyle='#66baff';c.beginPath();c.ellipse(ex+faceOff*.2,ey+6,8.5,7,0,0,pi*2);c.fill()
   dot(ex+faceOff*.2,ey+1,5,'#0f1730')
   dot(ex-4.5+faceOff*.12,ey-4.5,4,'#ffffff');dot(ex+4.5+faceOff*.12,ey+4.5,2,'#ffffff')
   path('M'+(ex-eyeW-2)+' '+(ey+1)+'Q'+ex+' '+(ey-20)+' '+(ex+eyeW+2)+' '+(ey),inkA,4.2)
   path('M'+(ex-14)+' '+(ey-22)+'Q'+ex+' '+(ey-28)+' '+(ex+14)+' '+(ey-20),inkA,2)
  }
 }
 // Delicate nose shadow & blossoming serene smile
 path('M'+(2+faceOff*.55)+' 0L'+(-3+faceOff*.55)+' 8L'+(4+faceOff*.55)+' 10',skinS,2)
 path('M'+(-10+faceOff*.4)+' 24Q'+(faceOff*.4)+' '+(29+turnAmt*7)+' '+(13+faceOff*.4)+' 23',inkA,2.3)
 // Sculpted tapered front anime bangs + glossy angelic hair halo
 path('M-76 -66Q-78 -162 4 -162Q86 -158 80 -50Q60 -98 40 -36Q26 -92 4 -30Q-14 -90 -38 -38Q-54 -94 -76 -66Z',hairM)
 path('M-76 -66Q-78 -162 4 -162Q86 -158 80 -50',inkA,2.6)
 path('M-50 -106Q0 -128 50 -104','#99beff99',5)
 // Sweeping foreground cheek-framing hair strands blowing in breeze
 path('M64 -76Q'+(88+wind*12)+' -6 '+(74+wind*18)+' 76Q'+(62+wind*10)+' 10 52 -58Z',hairD)
 path('M-68 -64Q'+(-102+wind*16)+' 6 '+(-96+wind*26)+' 92Q'+(-74+wind*14)+' 18 -58 -48Z',hairD)
})
c.restore()
// Foreground sakura petals & warm anamorphic bokeh lens flares sweeping across depth!
const petalBoost=1+pHero*.8
many(42,(i,a,b)=>{
 const px=(a*1080+time*(92+rand(i)*78)*petalBoost)%1080-60
 const py=(b*580+sin(time*2.6+i)*36+time*(22+rand(i+5)*18))%580-20
 const sc=(i%5===0?1.65:1)*(.8+rand(i+2)*.5)
 local(px,py,time*2.1+i,()=>{
  c.scale(sc,sc)
  path('M-8 0Q0 -7 8 0Q0 6 -8 0Z',i%3?'#ffc4d8':'#fff2f7')
 })
})
// Warm cinematic anamorphic lens flare streak & hexagonal bokeh in Beat 2->3
const flA=.25+pHero*.55+sin(time*3)*.08
c.save();c.globalAlpha=flA
for(const [lx,ly,lr,lc] of [[656,238,34,'#ffe8b855'],[548,292,22,'#ffd0b844'],[814,374,42,'#ffe4b044'],[192,412,32,'#ffd8c044']]){
 shade(lx+sin(time)*8,ly,lr,lc)
}
// Subtle anamorphic horizontal sun streak
const streak=c.createLinearGradient(340,296,960,296)
streak.addColorStop(0,'#ffe7b000');streak.addColorStop(.6,'#ffe7b044');streak.addColorStop(1,'#ffe7b000')
box(340,291,620,10,streak,5)
c.restore()
```

### K8 · Picture book

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K8 Picture Book / Ghibli-esque Warm Gouache Countryside: soft organic shapes, no harsh outlines, cold-press paper texture, warm sunset homecoming
const pWalk=phase(.2,4.4),pDusk=phase(1.6,4.2),pDoor=phase(3.8,4.7),pNight=phase(4.4,6.0)
// Subtle storybook camera glide toward the warm hillside cottage
const camZ=1+phase(1.4,4.4)*.12+pNight*.03
const camX=-phase(1.4,4.4)*46
const camY=phase(1.4,4.4)*14
// Sky smoothly deepens from warm apricot afternoon to honey-amber storybook dusk!
function mixHex(a,b,f){
 const k=clamp(f),pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16)
 const r=Math.round(((pa>>16)&255)*(1-k)+((pb>>16)&255)*k)
 const g=Math.round(((pa>>8)&255)*(1-k)+((pb>>8)&255)*k)
 const bl=Math.round((pa&255)*(1-k)+(pb&255)*k)
 return 'rgb('+r+','+g+','+bl+')'
}
bg(grad(mixHex('#f9ebd2','#e3b888',pDusk),mixHex('#f1d8b0','#d4926a',pDusk)))
c.save()
c.translate(480-camX,270-camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Setting warm gouache sun sinking softly toward the hill crest
const sunY=114+pDusk*78
shade(714,sunY,175,'#ffe2a088')
dot(714,sunY,46,'#ffca6e')
// Soft watercolor-gouache pastel clouds drifting gently
for(let i=0;i<5;i++){
 const cx=((90+i*220+time*10)%1080)-60,cy=86+i*20
 c.fillStyle='#fff6e68c';c.beginPath();c.ellipse(cx,cy,82+i*8,17,0,0,pi*2);c.fill()
 c.fillStyle='#ffdfba55';c.beginPath();c.ellipse(cx+18,cy+6,56,11,0,0,pi*2);c.fill()
}
// Distant misty mountain ridges & rolling patchwork storybook hills
hills(308,42,.2,'#b8c79b')
hills(348,46,1.1,'#9ab37c')
hills(394,40,2.2,'#7c9d62')
// Winding warm pebble path curving up to the cottage doorstep
path('M286 382Q376 418 446 456T646 564H482Q374 476 248 394Z','#e8d1a9')
for(let i=0;i<16;i++){
 const f=i/15,px=274+f*286+sin(f*4)*16,py=392+f*138
 c.fillStyle='#cfb286';c.beginPath();c.ellipse(px,py,9+f*6,4+f*2,0,0,pi*2);c.fill()
}
// Cozy crooked Ghibli-esque stucco cottage with curling chimney smoke & welcoming doorway!
local(286,378,0,()=>{
 // Curling cream smoke puffs rising from chimney
 for(let i=0;i<6;i++){
  const sf=(time*.34+i*.166)%1
  dot(46+sin(sf*5.2+i)*15,-144-sf*96,9+sf*19,'rgba(255,248,236,'+((1-sf)*.66)+')')
 }
 box(36,-146,22,46,'#9b563f',4)
 // Warm cream stucco walls & gently sagging terracotta shingle roof
 path('M-80 0L-86 -94H86L80 0Z','#f7ebd0')
 path('M-86 -94H86V-78H-86Z','#e3d1b0')
 path('M-110 -86Q0 -182 110 -86Q0 -98 -110 -86Z','#c66246')
 // Soft shingle texture dabs on roof
 for(let r=0;r<3;r++)for(let k=-3;k<=3;k++){
  c.fillStyle='#b2513866';c.beginPath();c.ellipse(k*20,-106-r*16,10,5,0,0,pi*2);c.fill()
 }
 // Warm golden light spilling onto doorstep when door opens in Beat 3!
 if(pDoor>.04){
  const sp=c.createRadialGradient(0,-16,6,0,28,108*pDoor)
  sp.addColorStop(0,'rgba(255,226,130,'+(pDoor*.72)+')');sp.addColorStop(1,'rgba(255,226,130,0)')
  c.fillStyle=sp;c.beginPath();c.moveTo(-18,0);c.lineTo(18,0);c.lineTo(86,78);c.lineTo(-42,78);c.closePath();c.fill()
 }
 // Arched wooden doorway (swings open revealing glowing golden hearth!)
 path('M-19 0V-46Q0 -66 19 -46V0Z',pDoor>.1?'#ffe58f':'#854e39')
 if(pDoor<.95){
  // Swinging wooden door leaf
  const dw=38*(1-pDoor*.82)
  path('M-19 0V-46Q'+(-19+dw/2)+' -62 '+(-19+dw)+' -46V0Z','#854e39')
  dot(-19+dw*.76,-22,2.6,'#f6cf78')
 }
 // Glowing honey-gold arched windows brightening with dusk
 const glowA=.35+pDusk*.65
 for(const m of [-1,1]){
  shade(m*50,-52,32*glowA,'#ffd47077')
  box(m*50-15,-68,30,30,'#ffe492',13)
  line(m*50,-68,m*50,-38,'#9b6246',2);line(m*50-15,-53,m*50+15,-53,'#9b6246',2)
 }
})
// Lush storybook orchard trees with painterly gouache leaf dabs & tiny red apples
for(const [tx,ty,sc,lc,lc2] of [[696,392,1.16,'#d4824d','#e5a15e'],[814,412,.88,'#6a8f57','#86ab6c'],[104,404,.96,'#c77447','#df9558']]){
 local(tx,ty,sin(time*1.4+tx)*.028,()=>{
  c.scale(sc,sc)
  path('M-11 0Q-6 -58 -2 -98H8Q10 -58 15 0Z','#6d4b38')
  path('M2 -54L-28 -86M6 -64L34 -90','#6d4b38',5.5)
  for(const [lx,ly,lr,c0] of [[-30,-112,40,lc],[30,-108,38,lc],[0,-140,46,lc2],[0,-98,40,lc],[-12,-124,28,lc2]]){
   dot(lx,ly,lr,c0)
  }
  for(const [ax,ay] of [[-24,-118],[18,-134],[32,-102],[-6,-94],[8,-112]])dot(ax,ay,5.2,'#d94b43')
 })
}
// Stippled wildflower meadow across foreground
many(36,(i,a,b)=>{
 const fx=30+a*900,fy=404+b*124
 dot(fx,fy,3.4,['#fff7e2','#e87a64','#f5ca69','#f7c6b4'][i%4])
})
// Little red-hooded storybook traveler walking up the pebble path toward the welcoming cottage!
const trX=542-pWalk*196,trY=496-pWalk*88
const trStep=sin(time*6.2)*(1-pDoor)
local(trX,trY-Math.abs(trStep)*4,0,()=>{
 c.scale(1.32,1.32)
 // Soft warm ground shadow
 c.fillStyle='#5c453444';c.beginPath();c.ellipse(0,2,20,5,0,0,pi*2);c.fill()
 // Cozy red cloak & hood
 path('M-18 0L-11 -48H11L19 0Z','#c95241')
 dot(0,-56,16,'#c95241');dot(-5,-56,9.5,'#f9dec2');dot(-8,-57,1.9,'#4e352b')
 // Holding out warm glowing honey lantern swinging gently!
 const lSwing=sin(time*5)*.14
 local(-14,-36,lSwing,()=>{
  line(0,0,-14,2,'#5e3e30',2.6)
  shade(-14,16,38*(.7+pDusk*.6),'#ffe080aa')
  box(-19,6,10,16,'#ffec9e',3);frameBox(-19,6,10,16,'#6e4936',1.5)
 })
})
// Fluffy little cream fox/pup trotting cheerfully behind the traveler!
const fxX=trX+64+sin(time*4)*4,fxY=trY+16-Math.abs(sin(time*7.5))*(1-pDoor)*5
local(fxX,fxY,0,()=>{
 c.scale(1.28,1.28)
 // Fluffy curving tail
 path('M14 -10Q32 -22 30 -4Q24 4 12 -4Z','#e68e4e')
 dot(29,-12,5,'#fff5e2')
 c.fillStyle='#e68e4e';c.beginPath();c.ellipse(0,-8,16,10,0,0,pi*2);c.fill()
 dot(-14,-18,11,'#e68e4e')
 path('M-20 -26L-18 -36L-11 -27Z','#e68e4e');path('M-10 -26L-6 -35L-4 -25Z','#e68e4e')
 dot(-19,-19,1.8,'#4e352b');dot(-24,-17,2.4,'#4e352b')
})
// Flock of swallows gliding gracefully across the warm apricot sunset sky
for(let i=0;i<5;i++){
 bird(92+time*64+i*54,126+i*18+sin(time*2.5+i)*9,.88,'#5c4136')
}
// Warm fireflies rising softly across the meadow in Beat 2->3!
if(pDusk>.2){
 many(20,(i,a,b)=>{
  const ffx=80+a*800+sin(time*1.8+i)*18
  const ffy=486-b*165-pNight*42+cos(time*2.2+i)*12
  const tw=.35+.65*(.5+.5*sin(time*5+i*2.1))
  shade(ffx,ffy,14*tw,'#ffe98a66')
  dot(ffx,ffy,2.4*tw,'#fff8c4')
 })
}
c.restore()
// Tactile cold-press watercolor storybook paper grain overlay
noise(5600,'#7a4e3222')
```

### K9 · Doodles

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K9 Loose Sketchbook Doodle: wobbly hand-drawn lines, visible cyan construction guides, 6fps line-boil, relatable "past me" rocket story
const paper='#fcf4d6',inkD='#242129',blueDraft='#4d92d66b',coral='#ff654f',yellow='#ffde59',mint='#42c49e',sky='#4d96ff'
// Authentic 6fps hand-drawn line-boil frame counter
const boil=Math.floor(time*6)
// 3-act sketchbook gag: Beat 1 frazzled doodle over tangled scribbles & crossed-out draft -> Beat 2 lightbulb & highlighter swipe -> Beat 3 crooked rocket blasts diagonally across page!
const pConfused=phase(0,1.85),pIdea=phase(1.9,3.15),pLaunch=phase(3.25,5.95)
const camZ=1+pIdea*.07-phase(4.2,5.8)*.05
const camX=pIdea*16+pLaunch*14
// Helper: loose double-pass wobbly stroke with visible cyan construction guide line underneath
function rough(pts,col,w=3.4,seed=1,prog=1){
 const maxI=(pts.length-1)*clamp(prog)
 if(maxI<=0)return
 for(let pass=0;pass<2;pass++){
  c.beginPath()
  for(let i=0;i<pts.length;i++){
   const jx=(rand(seed*31+i*7+pass*13+boil*5)-.5)*(pass?6.2:2.8)
   const jy=(rand(seed*43+i*11+pass*19+boil*7)-.5)*(pass?6.2:2.8)
   if(i>maxI){
    const prev=pts[i-1],cur=pts[i],f=maxI-(i-1)
    c.lineTo(prev[0]+(cur[0]-prev[0])*f+jx,prev[1]+(cur[1]-prev[1])*f+jy)
    break
   }
   i?c.lineTo(pts[i][0]+jx,pts[i][1]+jy):c.moveTo(pts[i][0]+jx,pts[i][1]+jy)
  }
  c.strokeStyle=pass?blueDraft:col;c.lineWidth=pass?1.5:w;c.lineCap='round';c.lineJoin='round';c.stroke()
 }
}
// Ruled notebook pad with red left margin, spiral punch holes & coffee mug ring
bg(paper)
for(let y=58;y<526;y+=34)line(42,y,936,y,'#84b0d836',1.2)
line(104,18,104,524,'#e86f6848',1.7)
for(let h=0;h<8;h++){dot(42,56+h*64,9,'#dfd5b8');ring(42,56+h*64,9,'#b8ad90',1.6)}
// Accidental coffee cup stain in upper right
ring(834,98,48,'#b5834e2e',5.5);ring(838,101,46,'#b5834e1c',2.2)
c.save()
c.translate(480-camX,270);c.scale(camZ,camZ);c.translate(-480,-270)
// Faint cyan blueprint sketch of the rocket already visible in Beat 1 (gives rich notebook drafting feel!)
if(pLaunch<.08){
 local(616,318,.52,()=>{
  c.save();c.setLineDash([6,5]);c.strokeStyle='#4d92d688';c.lineWidth=1.8
  c.beginPath();c.moveTo(0,-98);c.lineTo(38,-32);c.lineTo(34,52);c.lineTo(-34,52);c.lineTo(-38,-32);c.closePath();c.stroke()
  ring(0,-20,17,'#4d92d688',1.6)
  c.restore()
 })
}
// Bold translucent highlighter swipes sweeping across page in Beat 2!
const hiP=phase(1.55,2.75)
if(hiP>.01){
 c.save();c.globalAlpha=.56
 rough([[128,420],[320,396],[530,418],[760,382],[868,392]],yellow,32,70,hiP)
 rough([[156,144],[360,128],[590,148],[812,118]],'#ff9d8c',22,71,clamp(hiP*1.2-.2))
 c.restore()
}
// Left side: Crossed-out "old draft" stick box & tangled confusion cloud (Beat 1 storytelling!)
local(236,344,-.04,()=>{
 // Faint cyan construction grid & circle
 ring(0,0,66,blueDraft,1.4);line(-78,0,78,0,blueDraft,1.1);line(0,-78,0,78,blueDraft,1.1)
 // Crooked failed first-draft cube
 rough([[-44,-36],[42,-40],[46,38],[-40,42],[-44,-36]],inkD,2.8,10,phase(.1,.9))
 // Tangled spiral scribble of confusion above it
 const sp=[];for(let i=0;i<=26;i++){const a=i*.65,r=6+i*1.4;sp.push([cos(a)*r,-88+sin(a)*r*.7])}
 rough(sp,inkD,2.6,12,phase(.25,1.25))
 // Bold red ballpoint X crossing out the messy draft!
 const xP=phase(1.15,1.8)
 if(xP>.02){
  rough([[-54,-48],[56,48]],coral,4.6,13,xP)
  rough([[54,-46],[-52,50]],coral,4.6,14,clamp(xP*1.3-.3))
 }
})
// Curved sketchy arrow connecting old crossed-out draft -> new rocket idea!
const arrP=phase(1.85,2.65)
if(arrP>.02){
 rough([[318,324],[392,292],[454,306],[514,274]],inkD,3.4,18,arrP)
 if(arrP>.85)rough([[494,264],[518,272],[500,290]],inkD,3.4,19,1)
}
// Wobbly doodle character:
// Beats 1-2: stands at (396, 356) scratching head -> lightbulb pops!
// Beat 3: hops onto the handmade doodle rocket & clings on cheering with a crooked crown!
const onRocket=pLaunch>.08
const rktX=616+pLaunch*146,rktY=318-pLaunch*168
const rktAng=.52-pLaunch*.14+sin(time*7)*.04
if(!onRocket){
 local(396,356,-.04+.03*sin(time*4),()=>{
  // Visible cyan construction guide circle for head
  ring(0,-76,42,blueDraft,1.4)
  const headPts=[];for(let i=0;i<=18;i++){const a=i/18*pi*2;headPts.push([cos(a)*40,-76+sin(a)*38])}
  rough(headPts,inkD,3.6,21,phase(.05,.65))
  // Expressive sketchy face: bewildered in Beat 1 -> wide excited eyes in Beat 2
  dot(-14,-82,4.5,inkD);dot(14,-84,4.5,inkD)
  if(pIdea<.4){
   rough([[-18,-96],[-6,-90]],inkD,2.6,22);rough([[8,-92],[20,-98]],inkD,2.6,23)
   rough([[-14,-58],[-4,-64],[6,-56],[16,-62]],inkD,3,24)
  }else{
   rough([[-16,-62],[0,-48],[18,-62]],inkD,3.2,25)
  }
  // Loose noodle body & legs
  rough([[0,-38],[-6,18],[4,42]],inkD,3.6,26)
  rough([[4,42],[-18,84],[-28,84]],inkD,3.4,27)
  rough([[4,42],[24,84],[36,82]],inkD,3.4,28)
  // Arms: scratching head in Beat 1, pointing triumphantly at rocket in Beat 2!
  if(pIdea<.35){
   rough([[-2,-14],[-38,-36],[-30,-84]],inkD,3.4,29)
   rough([[2,-14],[34,6],[24,28]],inkD,3.4,30)
  }else{
   rough([[-2,-14],[-36,-28]],inkD,3.4,29)
   rough([[2,-14],[46,-46],[74,-58]],inkD,3.4,30)
  }
  // Scribbled "?" in Beat 1 -> glowing scribbled lightbulb in Beat 2!
  if(pIdea<.35){
   text('?',54,-118,34,coral,'Comic Sans MS',700)
   text('?',-56,-104,24,sky,'Comic Sans MS',700)
  }else{
   local(4,-154,sin(time*6)*.08,()=>{
    dot(0,0,18,yellow)
    const lb=[];for(let i=0;i<=12;i++){const a=i/12*pi*2;lb.push([cos(a)*18,sin(a)*18])}
    rough(lb,inkD,3,32);rough([[-8,20],[8,20]],inkD,2.8,33)
    for(let r=0;r<7;r++){
     const a=-pi+r*pi/6
     rough([[cos(a)*24,sin(a)*24],[cos(a)*34,sin(a)*34]],coral,2.8,34+r)
    }
   })
  }
 })
}
// Center-right crooked handmade Doodle Rocket (assembled in Beat 2 -> blasts off diagonally across notebook in Beat 3!)
const rktBuild=phase(1.35,2.75)
if(rktBuild>.02){
 // Furious wobbly exhaust smoke trail left behind along diagonal flight path in Beat 3!
 if(pLaunch>.04){
  const trailPts=[]
  for(let k=0;k<=14;k++){
   const f=k/14*pLaunch
   trailPts.push([602+f*134-36+sin(k*2+boil)*7,348-f*156+44+cos(k*2+boil)*6])
  }
  rough(trailPts,'#ff8c42aa',14,55)
  rough(trailPts,yellow,6,56)
 }
 local(rktX,rktY,rktAng,()=>{
  c.scale(rktBuild,rktBuild)
  // Visible cyan blueprint guide axis
  line(0,-124,0,98,blueDraft,1.4);line(-68,12,68,12,blueDraft,1.4)
  // Sketchy paper-taped rocket body & side fins
  path('M0 -98L38 -32L34 52H-34L-38 -32Z','#ffffff')
  rough([[0,-98],[38,-32],[34,52],[-34,52],[-38,-32],[0,-98]],inkD,4.2,40)
  path('M-34 16L-68 62L-34 52Z',coral);rough([[-34,16],[-68,62],[-34,52]],inkD,3.6,41)
  path('M34 16L68 62L34 52Z',coral);rough([[34,16],[68,62],[34,52]],inkD,3.6,42)
  // Tape strips holding the crooked wings on!
  box(-46,24,22,9,'#ffe894cc',2);box(24,24,22,9,'#ffe894cc',2)
  // Porthole window & hand-drawn cross-hatching shading
  dot(0,-20,17,'#bfe2ff');ring(0,-20,17,sky,3.6)
  for(let h=0;h<5;h++)line(12,-24+h*14,28,-32+h*14,inkD,1.8)
  // Roaring boiling flame scribbles during Beat 3 launch!
  const flLen=34+pLaunch*56+sin(time*18)*14
  rough([[-18,54],[-28,54+flLen*.8],[0,54+flLen*.58],[16,54+flLen],[20,54]],coral,4,43)
  rough([[-10,56],[0,54+flLen*.65],[10,56]],yellow,3.5,44)
  // Doodle character clinging happily to the side of the rocket wearing a crooked yellow crown!
  if(onRocket){
   local(-54,-38,-.38+sin(time*8)*.08,()=>{
    const hPts=[];for(let i=0;i<=14;i++){const a=i/14*pi*2;hPts.push([cos(a)*26,sin(a)*25])}
    dot(0,0,25,paper);rough(hPts,inkD,3.4,45)
    dot(-8,-4,3.5,inkD);dot(10,-5,3.5,inkD)
    rough([[-10,8],[2,18],[14,6]],inkD,3,46)
    // Crooked doodle crown bouncing above head
    rough([[-22,-26],[-26,-54],[-8,-38],[2,-58],[12,-38],[28,-52],[22,-26],[-22,-26]],'#ff9f1c',3.4,47)
    // Clinging arm & waving cheering arm
    rough([[16,22],[44,18]],inkD,3.4,48)
    rough([[-14,22],[-44,-10+sin(time*12)*12]],inkD,3.4,49)
    rough([[0,26],[-12,62]],inkD,3.4,50);rough([[8,26],[18,58]],inkD,3.4,51)
   })
  }
 })
}
// Energetic scribbled stars, spirals & exclamation marks popping across page in Beat 3!
many(14,(i,a,b)=>{
 const sx=128+a*754,sy=58+b*418
 const appear=phase(1.8+i*.14,2.3+i*.14)
 if(appear>.05){
  local(sx,sy,i+boil*.12,()=>{
   c.scale(appear,appear)
   const col=[coral,sky,mint,'#ff9f1c'][i%4]
   if(i%3===0){
    rough([[-11,0],[11,0]],col,2.6,80+i);rough([[0,-11],[0,11]],col,2.6,95+i)
   }else if(i%3===1){
    rough([[-8,-6],[8,-6],[-6,8],[8,8]],col,2.4,110+i)
   }else{
    ring(0,0,7,col,2.4)
   }
  })
 }
})
c.restore()
noise(3800,'#3b32201c')
```

### K10 · Blackboard chalk

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// K10 Dusty Classroom Chalkboard: slate-green board with eraser smudges, wooden chalk ledge, live colored chalk drawing & orbiting astronomy sketch
const chW='#f4f7f0',chY='#ffe285',chM='#7fd6c2',chC='#ff9e8a',chB='#9ce0ff'
// 3-act lesson progression: Beat 1 draw Pythagorean triangle + a²/b² squares with live chalk -> Beat 2 c² square + formula & wavy underline -> Beat 3 ringed Saturn orbit animates & chalk star shines!
const pTri=phase(0,.85),pSqAB=phase(.5,1.65),pSqC=phase(1.35,2.35),pEq=phase(1.65,2.45),pOrbit=phase(2.85,4.05),pStar=phase(4.15,5.55)
const camZ=1+phase(1.3,2.7)*.09-phase(3.8,4.7)*.05
const camX=phase(1.3,2.7)*22-phase(3.8,4.7)*16
// Dusty classroom slate-green chalkboard with subtle warm overhead glow & eraser cloud smudges
bg('#19342c')
shade(360+phase(1.0,2.8)*240,210,440,'#2e5c4e70')
for(const [sx,sy,sr] of [[240,210,135],[664,280,155],[460,140,120],[760,150,95]]){
 shade(sx,sy,sr,'#dbe8de14')
}
grid(52,'#d9ebd80c')
// Multi-pass grainy chalk polyline helper returning current tip position for animated chalk stick!
let tipX=-100,tipY=-100,tipCol=chW
function chalk(pts,col,w=3.2,prog=1,trackTip=false){
 const maxSeg=(pts.length-1)*clamp(prog)
 if(maxSeg<=0)return
 let lx=pts[0][0],ly=pts[0][1]
 for(let p=0;p<3;p++){
  c.beginPath()
  for(let i=0;i<pts.length;i++){
   if(i>maxSeg){
    const prev=pts[i-1],cur=pts[i],t0=maxSeg-(i-1)
    lx=prev[0]+(cur[0]-prev[0])*t0;ly=prev[1]+(cur[1]-prev[1])*t0
    c.lineTo(lx,ly)
    break
   }
   const jx=(rand(i*17+p*29)-.5)*2.5,jy=(rand(i*23+p*31)-.5)*2.5
   lx=pts[i][0]+jx;ly=pts[i][1]+jy
   i?c.lineTo(lx,ly):c.moveTo(lx,ly)
  }
  c.strokeStyle=col;c.globalAlpha=p===0?.88:.34;c.lineWidth=w*(p===0?1:.62);c.lineCap='round';c.lineJoin='round';c.stroke()
 }
 c.globalAlpha=1
 if(trackTip&&prog>.01&&prog<.99){tipX=lx;tipY=ly;tipCol=col}
}
c.save()
c.translate(480-camX,270);c.scale(camZ,camZ);c.translate(-480,-270)
// Left board section: Visual Pythagorean proof (a=136, b=136 right triangle with tilted c² square!)
const ax=192,ay=326,bx=334,by=326,cx=334,cy=184
chalk([[ax,ay],[bx,by],[cx,cy],[ax,ay]],chW,4.2,pTri,true)
if(pTri>.7)chalk([[bx-20,by],[bx-20,by-20],[bx,by-20]],chY,2.6,1)
// Side a² square (below) in mint chalk + hatched chalk fill
chalk([[ax,ay],[ax,ay+92],[bx,by+92],[bx,by]],chM,2.6,pSqAB,true)
// Side b² square (right) in coral chalk + hatched chalk fill
chalk([[bx,by],[bx+92,by],[cx+92,cy],[cx,cy]],chC,2.6,pSqAB,true)
if(pSqAB>.35){
 c.save();c.globalAlpha=.3*pSqAB
 for(let i=1;i<7;i++){
  line(ax+i*20,ay+4,ax+i*20-12,ay+88,chM,1.6)
  line(bx+4,cy+i*20,bx+88,cy+i*20-12,chC,1.6)
 }
 c.restore()
}
// Hypotenuse c² square (tilted above hypotenuse) blooming in warm yellow chalk in Beat 2!
const dx=cx-ax,dy=cy-ay // (142, -142) -> perpendicular upward-left = (-142, -142) * .68
const nx=-96,ny=-96
chalk([[ax,ay],[ax+nx,ay+ny],[cx+nx,cy+ny],[cx,cy]],chY,2.8,pSqC,true)
if(pSqC>.4){
 c.save();c.globalAlpha=.28*pSqC
 for(let i=1;i<6;i++){
  const f=i/6
  const p0x=ax+dx*f,p0y=ay+dy*f
  line(p0x,p0y,p0x+nx*.94,p0y+ny*.94,chY,1.6)
 }
 c.restore()
}
// Hand-lettered chalk labels cleanly separated (a,b,c inside triangle; a²,b²,c² centered in colored squares!)
c.save();c.globalAlpha=phase(.45,1.05)
text('a',262,312,24,chM,'Georgia',700)
text('b',314,262,24,chC,'Georgia',700)
text('c',268,248,25,chY,'Georgia',700)
c.restore()
c.save();c.globalAlpha=phase(1.1,1.85)
text('a²',262,382,28,chM,'Georgia',700)
text('b²',380,264,28,chC,'Georgia',700)
c.restore()
c.save();c.globalAlpha=phase(2.05,2.75)
text('c²',214,206,29,chY,'Georgia',700)
c.restore()
// Curly chalk connector arrow from geometric proof to equation on right
chalk([[438,216],[476,192],[514,204]],chW,2.8,phase(1.85,2.55),true)
if(phase(2.35,2.7)>.1)chalk([[498,192],[516,204],[498,216]],chW,2.8,1)
// Right upper board: Formula reveal + chalk highlight box + wavy coral underline
c.save();c.globalAlpha=pEq
text('a² + b² = c²',692,168,54,chY,'Georgia',700)
c.restore()
// Dashed chalk frame around equation in Beat 2->3
chalk([[546,114],[838,114],[838,192],[546,192],[546,114]],chW,2.2,phase(2.4,3.35),true)
const waveU=[];for(let i=0;i<=18;i++)waveU.push([548+i*16,208+sin(i*1.6)*5])
chalk(waveU,chC,3.2,phase(2.65,3.5),true)
// Right lower board: Hand-drawn chalk astronomy orbital diagram that actually ORBITS alive in Beat 3!
if(pOrbit>.02){
 local(696,356,-.12,()=>{
  c.save();c.globalAlpha=pOrbit
  // Dashed chalk elliptical planetary orbit
  c.save();c.setLineDash([7,6]);c.strokeStyle='#e8f3ea99';c.lineWidth=2.4
  c.beginPath();c.ellipse(0,0,158,72,0,0,pi*2);c.stroke();c.restore()
  // Glowing hand-drawn chalk Sun at left focus
  const sunFx=-56
  // Swept Kepler sector area shaded softly in mint chalk behind orbiting planet!
  const orbA=-.95+pOrbit*1.3+(time-2.9)*1.25
  const plX=cos(orbA)*158,plY=sin(orbA)*72
  c.fillStyle='#7fd6c22a';c.beginPath();c.moveTo(sunFx,0)
  for(let k=0;k<=14;k++){const a=orbA-.55+k/14*.55;c.lineTo(cos(a)*158,sin(a)*72)}
  c.closePath();c.fill()
  dot(sunFx,0,24,chY);ring(sunFx,0,28,chC,2.2)
  for(let r=0;r<8;r++){
   const a=r*pi/4+time*.6
   line(sunFx+cos(a)*32,sin(a)*32,sunFx+cos(a)*42,sin(a)*42,chY,2.2)
  }
  // Radius vector line from sun focus to planet (Kepler visual!)
  c.save();c.setLineDash([4,4]);line(sunFx,0,plX,plY,chM,2);c.restore()
  local(plX,plY,-.22,()=>{
   dot(0,0,22,'#19342c');ring(0,0,22,chB,3.5)
   line(-15,-5,15,-5,chB,1.8);line(-17,5,17,5,chM,1.8)
   c.beginPath();c.ellipse(0,0,46,12,0,0,pi*2);c.strokeStyle=chY;c.lineWidth=3;c.stroke()
  })
  // Tiny orbiting moon dot around planet
  const mA=time*4.8
  dot(plX+cos(mA)*34,plY+sin(mA)*21,4.5,chW)
  c.restore()
 })
}
// Celebratory chalk star & checkmark drawn in Beat 3!
if(pStar>.02){
 const stPts=[[858,82],[866,102],[888,104],[871,118],[876,138],[858,126],[840,138],[845,118],[828,104],[850,102],[858,82]]
 chalk(stPts,chY,2.8,pStar,true)
 chalk([[494,352],[508,368],[536,334]],chM,4,phase(4.4,5.1),true)
}
// Animated moving chalk stick held at the active drawing tip!
if(tipX>0){
 local(tipX,tipY,.55,()=>{
  box(-4,-44,8,44,tipCol,2.5);box(-4,-12,8,12,'#ffffff',2)
  // Tiny puff of fresh chalk dust at tip
  for(let d=0;d<4;d++)dot(sin(time*14+d)*8,cos(time*12+d)*6,1.6,'#ffffff88')
 })
}
c.restore()
// Tactile wooden chalkboard ledge at bottom with colored chalk sticks & felt eraser
box(0,496,960,44,'#7a5136');box(0,496,960,8,'#9d6c49');line(0,496,960,496,'#3f2618',2.5)
box(116,484,58,12,chW,3);box(186,486,46,10,chY,3);box(244,485,52,11,chC,3);box(308,486,44,10,chM,3)
box(726,472,92,24,'#4d3628',4);box(726,488,92,8,'#2c2b30',2)
// Authentic chalk dust surface grain & gently drifting sunlit chalk motes
noise(5200,'#ffffff24')
many(28,(i,a,b)=>{
 const mx=(a*960+time*(14+rand(i)*10))%960
 const my=(b*472+sin(time*1.6+i)*14+472)%472
 dot(mx,my,1.1+rand(i+2)*1.5,'#ffffff55')
})
```
