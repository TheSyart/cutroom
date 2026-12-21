# Cutroom drawings · series-k-02

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### K11 · Notebook

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Warm oak study desk, sunlit window shadow bands, open dot-grid ring journal, highlighter, sticky note & Polaroid
const p1=phase(0,1.7),p2=phase(1.85,3.7),p3=phase(3.85,5.55)
const camX=-22*(1-p1)+26*p2-24*p3,camS=1.07-.07*p1+.045*p2-.045*p3
c.save()
c.translate(480,270);c.scale(camS,camS);c.translate(-480-camX,-270+9*(1-p1)-5*p2+4*p3)
// Oak tabletop base with subtle horizontal wood planks & grain streaks
const deskG=c.createLinearGradient(0,0,960,540)
deskG.addColorStop(0,'#d4b996');deskG.addColorStop(.55,'#c7a880');deskG.addColorStop(1,'#b5936a')
bg(deskG)
for(let i=0;i<34;i++){
 const gy=i*18+sin(i*1.3)*4
 line(-80,gy,1040,gy+10+(rand(i*7)-.5)*14,i%3?'#8f6e481a':'#f6e5c818',1.5+rand(i*5)*2.2)
}
line(-80,178,1040,182,'#7c5b3826',1.6);line(-80,382,1040,388,'#7c5b3824',1.6)
// Faint coffee mug ring & pressed eucalyptus sprig on left oak margin
ring(62,84,40,'#7d532d22',4.2);ring(64,86,37,'#7d532d14',2)
local(52,374,-.24+.03*sin(time*1.4),()=>{
 path('M0 112Q-8 24 8 -96','#527358',2.8)
 for(let k=0;k<6;k++){
  const ly=72-k*30,sd=k%2?1:-1
  c.fillStyle=k%2?'#6d9172':'#5b7f62'
  c.beginPath();c.ellipse(sd*16,ly,16,9,sd*.55,0,pi*2);c.fill()
 }
})
const inkCol='#2b2725',coralTape='#f48a78b0',mintTape='#74ccb2b0',lemonTape='#f3cf68b0'
// Open two-page ring-bound journal settling smoothly during Beat 1
const bookY=(1-p1)*34
c.save()
c.translate(0,bookY)
c.save();c.shadowColor='#3c251052';c.shadowBlur=32;c.shadowOffsetY=14;c.shadowOffsetX=4
box(94,46,772,452,'#5e493b',14)
c.restore()
// Stacked cream paper edges on both outer margins
for(let s=3;s>=1;s--){
 box(106-s*2,54+s*1.2,374,434,'#ede4d2',8)
 box(480,54+s*1.2,374+s*2,434,'#ebe2cf',8)
}
box(106,54,748,434,'#fcf7eb',9)
const spineG=c.createLinearGradient(444,0,516,0)
spineG.addColorStop(0,'#8c735600');spineG.addColorStop(.45,'#6f594030');spineG.addColorStop(.5,'#4a382548');spineG.addColorStop(.55,'#6f59402e');spineG.addColorStop(1,'#8c735600')
box(444,54,72,434,spineG)
// Delicate bullet-journal dot grid on both spreads
for(let x=132;x<836;x+=22){
 if(Math.abs(x-480)<26)continue
 for(let y=82;y<466;y+=22)dot(x,y,1.05,'#b8aa957a')
}
// Six metallic twin-wire binder rings along spine
for(let i=0;i<6;i++){
 const ry=96+i*69
 dot(468,ry,5.4,'#9d9080');dot(492,ry,5.4,'#9d9080')
 path('M468 '+(ry-2)+'Q480 '+(ry-13)+' 492 '+(ry-2),'#434852',3.2)
 path('M468 '+(ry+3)+'Q480 '+(ry-7)+' 492 '+(ry+3),'#6f7682',2.4)
}
// Left page header, date & animated yellow chisel-tip highlighter sweep
text('OCT 18 · SUN',184,88,11,'#8c7e6e','Menlo',700)
const hiProg=phase(.18,1.12)
box(134,104,258*hiProg,26,'#ffe15ca8',5)
text('@{t1} · @{t2}',262,124,22,inkCol,'PingFang SC',800)
line(134,142,432,142,'#d8cbb8',1.4)
// Three checklist items ticking progressively from 0.4s to 2.5s
const items=['@{t3}','@{t4}','@{t5}']
for(let i=0;i<3;i++){
 const ty=182+i*54
 const rowIn=phase(.35+i*.46,.85+i*.46)
 const chk=phase(.82+i*.66,1.38+i*.66)
 c.save();c.globalAlpha=rowIn
 frameBox(140,ty-15,21,21,inkCol,2.1)
 if(chk>.02){
  const c1=clamp(chk*2),c2=clamp((chk-.45)*1.9)
  path('M144 '+(ty-4)+'L'+(144+6*c1)+' '+(ty-4+7*c1),'#24946d',3.3)
  if(c2>0)path('M150 '+(ty+3)+'L'+(150+14*c2)+' '+(ty+3-17*c2),'#24946d',3.3)
 }
 c.textAlign='left';c.fillStyle=inkCol;c.font='600 18px "PingFang SC"';c.fillText(items[i],176,ty+2)
 box(174,ty+9,192*chk,3,'#24946d40',2)
 c.restore()
}
// Moving yellow highlighter pen sliding during Beat 1
if(hiProg>.02&&hiProg<.99){
 local(134+258*hiProg,118,-.42,()=>{
  box(-6,-68,14,56,'#f6c93b',4);path('M-6 -12L0 2L8 -12Z','#ffe054');box(-6,-72,14,12,'#343942',2)
 })
}
// Tilted lemon-yellow sticky note landing on lower-left page during Beat 2
const noteP=phase(1.7,2.5),tapeP=phase(2.25,2.85)
if(noteP>.01){
 local(276,400,-.055+.016*sin(time*1.9),()=>{
  const sc=.82+.18*noteP
  c.scale(sc,sc);c.globalAlpha=noteP
  c.save();c.shadowColor='#4d351a34';c.shadowBlur=14;c.shadowOffsetY=6
  path('M-112 -58H112V46Q92 54 68 58H-112Z','#fff199')
  c.restore()
  path('M112 46Q94 42 84 58L112 46Z','#e7d26a')
  if(tapeP>.01){
   local(0,-58,.05,()=>{
    box(-44,-11,88*tapeP,22,coralTape,2)
    for(let k=-32;k<36*tapeP;k+=12)line(k,-11,k-4,11,'#ffffff38',1.2)
   })
  }
  text('KEY NOTE',0,-26,11,'#a37024','Menlo',800)
  text('@{t6}',0,2,18,'#5b3f19','PingFang SC',700)
  text('@{t7}',0,28,16,'#735327','PingFang SC',600)
 })
}
// Right page Beat 2: Polaroid mountain sunrise sketch taped with two washi strips
const polP=phase(1.9,2.8)
if(polP>.01){
 local(666,192,.042+.01*sin(time*1.5)-(1-polP)*.08,()=>{
  c.scale(.86+.14*polP,.86+.14*polP);c.globalAlpha=polP
  c.save();c.shadowColor='#3f2b1630';c.shadowBlur=16;c.shadowOffsetY=7
  box(-122,-98,244,196,'#ffffff',4)
  c.restore()
  c.save();c.beginPath();c.rect(-104,-82,208,132);c.clip()
  const skyG=c.createLinearGradient(0,-82,0,50)
  skyG.addColorStop(0,'#bdddf2');skyG.addColorStop(.6,'#fae0be');skyG.addColorStop(1,'#f6b888')
  box(-104,-82,208,132,skyG)
  dot(52,-44,21,'#ffe070')
  path('M-104 42Q-46 -14 8 18T104 4V54H-104Z','#72a882')
  path('M-104 50Q-14 8 104 28V56H-104Z','#4f8262')
  path('M-34 50Q8 32 48 50Z','#94c3d4')
  c.restore()
  local(-86,-92,-.42,()=>box(-38,-10,76,20,mintTape,2))
  local(90,88,-.38,()=>box(-36,-10,72,20,lemonTape,2))
  text('@{t8}',0,76,15,'#5e5449','PingFang SC',600)
 })
}
// Red fountain-pen margin doodles & curved arrow linking left checklist to right insight
const arrP=phase(2.6,3.45)
if(arrP>.01){
 pen('M410 318Q486 298 542 342',arrP,'#d94f3d',2.5)
 if(arrP>.85)path('M530 330L544 343L527 346','#d94f3d',2.5)
}
// Right page Beat 3: Takeaway text writes in progressively (3.1s->3.8s), then coral oval circles it (3.7s->4.6s)!
const txtP=phase(3.05,3.75),circP=phase(3.75,4.65),stampP=phase(4.2,4.9)
if(txtP>.01){
 c.save();c.beginPath();c.rect(520,340,280*txtP,110);c.clip()
 text('@{t9} 20 @{t10}',658,382,19,inkCol,'PingFang SC',800)
 text('@{t11} · @{t12}',658,418,14,'#7a6f63','PingFang SC',600)
 c.restore()
}
if(circP>.01){
 c.save();c.strokeStyle='#e34b3b';c.lineCap='round'
 c.lineWidth=2.6;c.beginPath();c.ellipse(658,376,118,27,-.03,0,pi*2*circP);c.stroke()
 c.lineWidth=1.6;c.globalAlpha=.62;c.beginPath();c.ellipse(661,379,114,24,.02,0,pi*2*clamp(circP*1.2-.15));c.stroke()
 c.restore()
 // Small hand-drawn coral doodle star on margin
 local(536,376,time*.25,()=>{
  c.globalAlpha=circP
  path('M0 -10L2.5 -2.5L10 0L2.5 2.5L0 10L-2.5 2.5L-10 0L-2.5 -2.5Z','#e34b3b')
 })
}
// Red circular rubber stamp ("DONE") pressing down on upper-right corner of right page
if(stampP>.01){
 const bounce=1+(1-stampP)*.45
 local(794,104,-.24,()=>{
  c.scale(bounce,bounce);c.globalAlpha=.86*stampP
  ring(0,0,28,'#cf4436',2.8);ring(0,0,22,'#cf4436',1.2)
  text('DONE',0,4,13,'#cf4436','Helvetica Neue',900)
 })
}
// Hand-drawn pressed daisy sticker on lower right
const flwP=phase(3.95,4.7)
if(flwP>.01){
 local(792,430,time*.18,()=>{
  c.scale(flwP,flwP)
  flower(0,0,34,8,'#ff9db4','#ffd55e',0)
  ring(0,0,8,'#d49b28',1.6)
 })
}
c.restore() // end bookY
// Sleek brass-tipped navy gel pen resting & rolling slightly on right oak margin
const penShift=sin(time*1.3)*5+p3*12
local(898,294+penShift,.14+.025*sin(time*1.1),()=>{
 c.save();c.shadowColor='#38220e44';c.shadowBlur=12;c.shadowOffsetX=5;c.shadowOffsetY=5
 box(-8,-138,16,252,'#263445',8)
 c.restore()
 box(-8,-112,16,26,'#d8b36c',2);box(7,-106,4,64,'#d8b36c',2)
 path('M-8 114L0 148L8 114Z','#d8b36c');path('M-2.2 138L0 148L2.2 138Z','#20242b')
})
// Warm afternoon sunlit window light bars sweeping gently across desk & pages through 6.0s
c.save()
const sunShift=-110+u*250
c.globalCompositeOperation='screen'
for(let b=0;b<3;b++){
 const bx=130+b*280+sunShift
 path('M'+bx+' -40L'+(bx+128)+' -40L'+(bx-55)+' 600L'+(bx-185)+' 600Z','#fff4d622')
}
c.restore()
c.restore()
noise(2800,'#5e432612')
```

### K12 · Newspaper strip

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Classic 4-panel Sunday newspaper comic strip in crisp black dip-pen ink & Ben-Day newsprint halftone
const p1=phase(0,1.4),p2=phase(1.6,3.3),p3=phase(3.5,5.0)
// Clean editorial camera settle: never crops masthead or panels, gentle zoom-out across 3 acts
const camS=1.05-.05*p3
const camX=-16*(1-p1)+12*p2*(1-p3)
const camY=-12*(1-p2)+10*p2*(1-p3)
c.save()
c.translate(480,270);c.scale(camS,camS);c.translate(-480-camX,-270-camY)
// Aged newsprint paper base with subtle edge yellowing vignette
bg('#ede5d2')
const edgeV=c.createRadialGradient(480,270,220,480,270,580)
edgeV.addColorStop(0,'#f5efe000');edgeV.addColorStop(1,'#8f7d5b28')
bg(edgeV)
const inkP='#18181b',paperC='#f7f2e5',toneDot='#18181b20'
// Vintage newspaper comic masthead with double rules & authentic edition typography
line(44,24,916,24,inkP,3.6);line(44,30,916,30,inkP,1.2)
text('@{t1} · @{t2}',480,56,23,inkP,'Songti SC',900)
text('SUNDAY COMICS · NO. 108',142,53,11,'#4d473d','Menlo',700)
text('@{t3}',852,53,12,'#4d473d','Songti SC',700)
line(44,68,916,68,inkP,2.2)
// Helper: crisp comic speech bubble with pointer tail
function bubble(x,y,w,h,tailX,tailY,txt){
 c.save()
 path('M'+(x+12)+' '+y+'H'+(x+w-12)+'Q'+(x+w)+' '+y+' '+(x+w)+' '+(y+12)+'V'+(y+h-12)+'Q'+(x+w)+' '+(y+h)+' '+(x+w-12)+' '+(y+h)+'H'+(x+w*.5+10)+'L'+tailX+' '+tailY+'L'+(x+w*.5-8)+' '+(y+h)+'H'+(x+12)+'Q'+x+' '+(y+h)+' '+x+' '+(y+h-12)+'V'+(y+12)+'Q'+x+' '+y+' '+(x+12)+' '+y+'Z','#ffffff')
 path('M'+(x+12)+' '+y+'H'+(x+w-12)+'Q'+(x+w)+' '+y+' '+(x+w)+' '+(y+12)+'V'+(y+h-12)+'Q'+(x+w)+' '+(y+h)+' '+(x+w-12)+' '+(y+h)+'H'+(x+w*.5+10)+'L'+tailX+' '+tailY+'L'+(x+w*.5-8)+' '+(y+h)+'H'+(x+12)+'Q'+x+' '+(y+h)+' '+x+' '+(y+h-12)+'V'+(y+12)+'Q'+x+' '+y+' '+(x+12)+' '+y+'Z',inkP,2.2)
 text(txt,x+w/2,y+h/2+5,14,inkP,'PingFang SC',800)
 c.restore()
}
// Helper: bowler-hatted newspaper comic gentleman in expressive ink linework
function gent(x,y,mood,umbMode){
 local(x,y,0,()=>{
  c.fillStyle='#18181b2a';c.beginPath();c.ellipse(0,36,28,6,0,0,pi*2);c.fill()
  const step=mood===0?sin(time*5)*8:0
  line(-8,0,-12+step,33,inkP,4.4);line(8,0,12-step,33,inkP,4.4)
  box(-22+step,29,18,8,inkP,4);box(4-step,29,18,8,inkP,4)
  path('M-22 6L-15 -42H15L22 6Z',inkP)
  path('M-6 -42L0 -26L6 -42Z',paperC)
  dot(0,-19,2.2,paperC);dot(0,-7,2.2,paperC)
  if(mood===0){
   line(-15,-32,-32,-12+step*.6,inkP,3.6);line(15,-32,32,-16-step*.6,inkP,3.6)
  }else if(mood===1){
   line(-15,-32,-28,-46,inkP,3.6);line(15,-32,32,-42,inkP,3.6)
  }else if(mood===2){
   line(-15,-32,-28,-14,inkP,3.6);line(15,-32,26,-34,inkP,3.6)
  }else{
   line(-15,-32,-26,-8,inkP,3.6);line(15,-32,30,-12,inkP,3.6)
  }
  dot(0,-62,19,paperC);ring(0,-62,19,inkP,2.8)
  path('M18 -64Q24 -61 18 -58',inkP,2.2)
  box(-25,-81,50,6.5,inkP,3.2);path('M-16 -79Q-16 -104 0 -104Q16 -104 16 -79Z',inkP)
  line(-14,-82,14,-82,paperC,1.5)
  if(mood===0){
   dot(-4,-65,2.3,inkP);dot(8,-65,2.3,inkP);path('M-4 -54Q3 -46 11 -54',inkP,2.2)
  }else if(mood===1){
   dot(-4,-65,2.5,inkP);dot(8,-65,2.5,inkP);line(-10,-72,-1,-70,inkP,2);line(12,-72,4,-70,inkP,2)
   ring(3,-52,4.2,inkP,2.1)
  }else if(mood===2){
   path('M-8 -67L-1 -63L-8 -59',inkP,2.2);path('M11 -67L4 -63L11 -59',inkP,2.2)
   path('M-6 -50Q3 -58 12 -50',inkP,2.4)
  }else{
   path('M-8 -65Q-4 -70 0 -65',inkP,2.2);path('M4 -65Q8 -70 12 -65',inkP,2.2)
   path('M-6 -55Q3 -44 13 -55',inkP,2.5)
  }
  if(umbMode===1){
   line(26,-24,26,-116,inkP,2.8)
   path('M-28 -108Q26 -152 80 -108Q54 -117 26 -108Q-2 -117 -28 -108Z',inkP)
   line(26,-132,26,-142,inkP,2.8)
  }
 })
}
// Helper: mischievous personal raincloud with expressive furrowed brow
function grumpyCloud(x,y,sc=1,sideRain=false){
 local(x,y,0,()=>{
  c.scale(sc,sc)
  dot(-22,4,16,inkP);dot(0,-6,22,inkP);dot(22,4,16,inkP);box(-22,2,44,18,inkP,6)
  dot(-6,-4,2.5,paperC);dot(8,-4,2.5,paperC)
  line(-12,-10,-2,-7,paperC,1.8);line(14,-10,4,-7,paperC,1.8)
  if(!sideRain){
   for(let r=0;r<6;r++){
    const rx=-22+r*9,ry=22+((time*64+r*11)%28)
    line(rx,ry,rx-3,ry+14,inkP,1.9)
   }
  }else{
   for(let r=0;r<6;r++){
    const rf=((time*2.8+r*.17)%1)
    const rx=-24-rf*64,ry=-10+r*6+rf*10
    line(rx,ry,rx-16,ry+4,inkP,2.2)
   }
  }
 })
}
// 2x2 Classic 4-panel gag strip revealing beat-by-beat across 0.05s -> 1.2s -> 2.4s -> 3.6s
const reveals=[phase(.05,.7),phase(1.15,1.85),phase(2.35,3.05),phase(3.55,4.3)]
for(let i=0;i<4;i++){
 const col=i%2,row=Math.floor(i/2)
 const px=46+col*444,py=82+row*218,pw=424,ph=202
 const rev=reveals[i]
 box(px,py,pw,ph,'#e7dec9',2);frameBox(px,py,pw,ph,'#18181b22',1.5)
 if(rev<=.01)continue
 c.save()
 c.beginPath();c.rect(px-2,py-2,pw+4,ph+4);c.clip()
 c.globalAlpha=rev
 c.translate(0,(1-rev)*12)
 box(px,py,pw,ph,paperC,2)
 // Newsprint Ben-Day halftone sky tone band inside each panel
 for(let hx=px+12;hx<px+pw-8;hx+=13){
  for(let hy=py+12;hy<py+112;hy+=13)dot(hx,hy,1.35,toneDot)
 }
 line(px,py+170,px+pw,py+170,inkP,2.2)
 for(let gx=px+18;gx<px+pw-14;gx+=28)line(gx,py+180,gx+14,py+180,'#18181b44',1.4)
 if(i===0||i===1){
  for(let tx=px+44;tx<px+pw-20;tx+=124){
   line(tx,py+170,tx,py+142,inkP,2.2)
   dot(tx,py+130,16,paperC);ring(tx,py+130,16,inkP,2)
  }
 }
 if(i===0){
  dot(px+352,py+48,21,paperC);ring(px+352,py+48,21,inkP,2.6)
  burst(px+352,py+48,10,26,11,inkP,2.1,time*.32)
  bird(px+264,py+50,.42,inkP);bird(px+292,py+64,.34,inkP)
  gent(px+132+sin(time*1.8)*14,py+134,0,0)
  bubble(px+142,py+16,154,34,px+148,py+66,'@{t4}!')
 }else if(i===1){
  dot(px+372,py+42,15,paperC);ring(px+372,py+42,15,inkP,2.2)
  burst(px+372,py+42,8,19,7,inkP,1.8,time*.25)
  const cx=px+138,cy=py+42+sin(time*4.2)*3
  grumpyCloud(cx,cy,.9,false)
  gent(cx,py+134,1,0)
  const sp=(time*2)%1
  c.strokeStyle=inkP;c.lineWidth=1.6;c.beginPath();c.ellipse(cx,py+172,26+sp*12,4+sp*2,0,0,pi*2);c.stroke()
  bubble(px+192,py+20,148,34,px+172,py+72,'@{t5}?')
 }else if(i===2){
  gent(px+140,py+134,2,1)
  const cy=py+104+sin(time*5.4)*4
  grumpyCloud(px+298,cy,.84,true)
  // Comic shock burst lines & flying sweat drops
  line(px+92,py+58,px+78,py+46,inkP,2.3);line(px+88,py+72,px+72,py+70,inkP,2.3);line(px+92,py+86,px+78,py+96,inkP,2.3)
  bubble(px+214,py+16,166,34,px+174,py+64,'@{t6}?!')
 }else{
  // Panel 4: Comedic twist — upside-down umbrella becomes a splash pool for a happy duck!
  gent(px+104,py+134,3,0)
  const ux=px+284,uy=py+166
  path('M'+(ux-64)+' '+(uy-24)+'Q'+ux+' '+(uy+18)+' '+(ux+64)+' '+(uy-24)+'Z',inkP)
  path('M'+(ux-52)+' '+(uy-22)+'Q'+ux+' '+(uy+6)+' '+(ux+52)+' '+(uy-22)+'Z',paperC)
  line(ux,uy-22,ux,uy+4,inkP,2.8);path('M'+ux+' '+(uy+4)+'Q'+(ux+8)+' '+(uy+10)+' '+(ux+14)+' '+(uy+2),inkP,2.6)
  // Plump joyful white duckling bobbing & splashing inside the inverted umbrella pool
  const bob=sin(time*6.2)*3.5
  local(ux+4,uy-24+bob,sin(time*4)*.09,()=>{
   c.fillStyle='#ffffff';c.beginPath();c.ellipse(0,-4,21,13,0,0,pi*2);c.fill()
   c.strokeStyle=inkP;c.lineWidth=2.6;c.stroke()
   dot(14,-19,11,'#ffffff');ring(14,-19,11,inkP,2.5)
   path('M24 -20L36 -16L24 -12Z',inkP);dot(16,-21,2.1,inkP)
   path('M-19 -6L-29 -14L-17 -12Z',inkP)
  })
  grumpyCloud(ux,py+50+sin(time*3.8)*3,.84,false)
  const sp2=sin(time*5)*.2+1
  local(px+374,py+98,0,()=>{c.scale(sp2,sp2);path('M0 -12L2.4 -2.4L12 0L2.4 2.4L0 12L-2.4 2.4L-12 0L-2.4 -2.4Z',inkP)})
  bubble(px+32,py+16,178,34,px+102,py+64,'@{t7}!')
 }
 box(px,py,24,22,inkP);text(String(i+1),px+12,py+16,13,paperC,'Menlo',800)
 frameBox(px,py,pw,ph,inkP,3.6)
 c.restore()
}
text('— @{t8} · @{t9} —',836,521,12,'#3b362d','Songti SC',700)
c.restore()
noise(4200,'#28211818')
```

### K13 · Halftone comics

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Roy Lichtenstein / Silver-Age American Pop Comic splash panel — satirical "course-selling guru"
const p1=phase(0,1.25),p2=phase(1.4,2.45),p3=phase(3.35,4.4)
const tilt=-.022*p2+.04*p3+.008*sin(time*3.6)
const zoomC=1.08-.08*p1+.045*p2-.035*p3
c.save()
c.translate(480,270);c.rotate(tilt);c.scale(zoomC,zoomC);c.translate(-480,-270)
// Vivid canary-yellow Silver-Age splash background
bg('#ffd629')
const inkC='#0f1119',redC='#e8203a',cyanC='#00b4e8',creamC='#fff8e0',goldC='#ffbe2e'
// Dense directional Ben-Day halftone dot screen pulsing dynamically across quadrants
for(let x=12;x<960;x+=18){
 for(let y=12;y<540;y+=18){
  const dist=Math.hypot(x-430,y-284)
  const r=clamp((dist-120)/340)*6.4+.45*sin(x*.03+time*2.6)
  if(r>.85)dot(x,y,r,x>485?'#e8203a96':'#00b4e866')
 }
}
// Dramatic radial black ink comic speedlines spinning continuously behind hero
local(424,284,time*.11,()=>{
 for(let i=0;i<60;i++){
  const a=i*pi*2/60,r0=128+rand(i*7)*72
  local(0,0,a,()=>path('M'+r0+' -4L580 0L'+r0+' 4Z',inkC))
 }
})
// Expanding comic shockwave rings triggered across beats
for(let k=0;k<2;k++){
 const wf=((time*.65+k*.5)%1)
 ring(424,284,158+wf*240,'#0f1119'+(wf<.7?'55':'18'),4*(1-wf)+1)
}
// Crisp cream comic spotlight disc with heavy ink outline
dot(424,292,166,creamC);ring(424,292,166,inkC,7.5)
// Flying satirical green comic bills erupting around him during Beat 2 & 3 (already lively by 2.3s!)
if(p2>.05){
 for(let i=0;i<7;i++){
  const ba=-2.5+i*.78+sin(time*1.8+i)*.12
  const br=170+p2*(78+rand(i*9)*82)+sin(time*3+i)*12
  const bx=424+cos(ba)*br,by=282+sin(ba)*br*.72
  local(bx,by,ba+sin(time*3.5+i)*.35,()=>{
   c.globalAlpha=p2
   box(-26,-13,52,26,'#52c472',3);frameBox(-26,-13,52,26,inkC,3)
   dot(0,0,7,'#c8f5c8');ring(0,0,7,inkC,2)
  })
 }
}
// Silver-Age satirical "Guru" character with sculpted comic jawline, ears & noir ink shadows
const heroIn=phase(0,1.0)
local(424,328+(1-heroIn)*86,.024*sin(time*3.4),()=>{
 path('M-168 224L-136 56Q0 30 136 56L168 224Z',cyanC)
 path('M16 46L136 56L168 224H48Z',inkC)
 path('M-168 224L-136 56Q0 30 136 56L168 224',inkC,7.5)
 // Lapels, crisp white shirt V & crimson striped tie
 path('M-48 50L0 146L48 50Z','#ffffff');path('M-48 50L0 146L48 50Z',inkC,5.5)
 path('M-15 68H15L23 182L0 212L-23 182Z',redC);path('M-15 68H15L23 182L0 212L-23 182Z',inkC,4.5)
 line(-10,98,12,112,'#ffd629',3);line(-13,132,14,148,'#ffd629',3)
 // Ears, sculpted comic neck & dramatic split-shadow face
 dot(-76,-44,14,'#ffd2a6');ring(-76,-44,14,inkC,5)
 dot(76,-44,14,'#f0b88a');ring(76,-44,14,inkC,5)
 box(-28,12,56,52,'#ffd2a6',8);box(2,12,26,52,inkC,4)
 path('M-74 -116H74L68 -4Q54 32 0 50Q-54 32 -68 -4Z','#ffd2a6')
 path('M14 -116H74L68 -4Q54 32 0 50L22 -22Z','#0f11192e')
 for(let dx=-56;dx<-18;dx+=9)for(let dy=-20;dy<10;dy+=9)dot(dx,dy,1.6,'#e8203a48')
 path('M-74 -116H74L68 -4Q54 32 0 50Q-54 32 -68 -4Z',inkC,6.8)
 // High-volume sculpted pompadour hair with cyan ink-gloss streaks
 path('M-84 -92Q-94 -188 12 -192Q102 -190 88 -86Q42 -128 -26 -118Q-62 -114 -84 -92Z',inkC)
 path('M-48 -158Q8 -174 52 -144',cyanC,6.5);path('M-32 -138Q10 -150 40 -132',cyanC,4)
 // Sharp eyebrows & mirrored comic sunglasses with traveling specular streak
 path('M-60 -68L-12 -58M12 -58L60 -68',inkC,6.5)
 box(-64,-54,56,31,inkC,6);box(8,-54,56,31,inkC,6);line(-8,-42,8,-42,inkC,6)
 const glint=(time*48)%34
 path('M'+(-56+glint*.5)+' -48L'+(-40+glint*.5)+' -48L'+(-50+glint*.5)+' -30L'+(-60+glint*.5)+' -30Z','#ffffff')
 path('M'+(14+glint*.5)+' -48L'+(30+glint*.5)+' -48L'+(20+glint*.5)+' -30L'+(10+glint*.5)+' -30Z','#ffffff')
 // Wide gleaming toothy grin with animated sparkle star
 path('M-34 4Q0 34 38 0Z','#ffffff');path('M-34 4Q0 34 38 0Z',inkC,4.8)
 line(-16,12,18,12,inkC,2)
 const spk=.6+.5*sin(time*8)
 local(36,2,time*.9,()=>{c.scale(spk,spk);path('M0 -14L3 -3L14 0L3 3L0 14L-3 3L-14 0L-3 -3Z','#ffffff');path('M0 -14L3 -3L14 0L3 3L0 14L-3 3L-14 0L-3 -3Z',inkC,1.5)})
 // Left hand whipping out golden "@{t1} 999" hardcover book during Beat 2 (fully up by 2.3s!)
 if(p2>.02){
  local(-168,50+(1-p2)*130,-.22+.06*sin(time*4.5),()=>{
   c.scale(p2,p2)
   box(-52,-72,104,136,inkC,6)
   box(-46,-66,92,124,goldC,4);frameBox(-46,-66,92,124,inkC,4.5)
   box(-46,-66,18,124,redC,2);line(-28,-66,-28,58,inkC,3.5)
   text('@{t2}',8,-18,22,inkC,'PingFang SC',900)
   text('@{t3}',8,10,22,inkC,'PingFang SC',900)
   box(-18,26,54,22,redC,3);text('999',9,42,15,'#ffffff','Impact',900)
   // Bold inked comic fingers gripping book spine
   for(let f=0;f<3;f++){box(36,-16+f*18,22,13,'#ffd2a6',5);frameBox(36,-16+f*18,22,13,inkC,3.2)}
  })
 }
})
// Beat 2 Speech Balloon on upper-left pitching the exaggerated promise (visible by 2.3s!)
const spPop=phase(1.45,2.1)
if(spPop>.01){
 local(162,158,-.04+.02*sin(time*3.2),()=>{
  c.scale(spPop,spPop)
  path('M-118 -40H108Q126 -40 126 -22V20Q126 38 108 38H52L76 68L22 38H-118Q-136 38 -136 20V-22Q-136 -40 -118 -40Z',inkC)
  local(-6,-6,0,()=>{
   path('M-118 -40H108Q126 -40 126 -22V20Q126 38 108 38H52L76 68L22 38H-118Q-136 38 -136 20V-22Q-136 -40 -118 -40Z','#ffffff')
   path('M-118 -40H108Q126 -40 126 -22V20Q126 38 108 38H52L76 68L22 38H-118Q-136 38 -136 20V-22Q-136 -40 -118 -40Z',inkC,4.8)
   text('@{t4}!',-4,6,19,inkC,'PingFang SC',900)
  })
 })
}
// Beat 3 Climax: Giant jagged crimson comic starburst with bold 3D "POW!" on upper right
const burstPop=phase(3.2,3.95)
if(burstPop>.01){
 const throb=1+.055*sin(time*7.5)
 local(752,166,-.11+.035*sin(time*4.8),()=>{
  c.scale(burstPop*throb,burstPop*throb)
  local(9,9,0,()=>{
   c.beginPath()
   for(let i=0;i<24;i++){const a=i*pi/12,r=i%2?148:94;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
   c.closePath();c.fillStyle=inkC;c.fill()
  })
  c.beginPath()
  for(let i=0;i<24;i++){const a=i*pi/12,r=i%2?146:92;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
  c.closePath();c.fillStyle=redC;c.fill();c.strokeStyle=inkC;c.lineWidth=6.5;c.stroke()
  c.beginPath()
  for(let i=0;i<24;i++){const a=i*pi/12,r=i%2?110:76;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
  c.closePath();c.strokeStyle='#ffd629';c.lineWidth=3.5;c.stroke()
  text('POW!',7,26,66,inkC,'Impact',900)
  text('POW!',0,19,66,'#ffe44d','Impact',900)
  c.strokeStyle=inkC;c.lineWidth=3.5;c.font='900 66px "Impact"';c.strokeText('POW!',0,19)
 })
}
c.restore() // keep narrator boxes & outer splash border razor-sharp
// Top-left Silver-Age narrator box (Beat 1)
const topBoxP=phase(.15,.8)
c.save();c.globalAlpha=topBoxP
box(36,28,274,46,inkC,2);box(28,20,274,46,creamC,2);frameBox(28,20,274,46,inkC,4.2)
text('@{t5} 1 @{t6}',165,50,18,inkC,'PingFang SC',900)
c.restore()
// Bottom-right satirical punchline narrator box elevated cleanly above subtitle margin (Beat 3, 4.15s->4.8s)
const punchP=phase(4.15,4.78)
if(punchP>.01){
 local(724,442,(1-punchP)*.08,()=>{
  c.scale(.78+.22*punchP,.78+.22*punchP);c.globalAlpha=punchP
  box(-170,-24,344,50,inkC,2);box(-178,-32,344,50,'#ffe44d',2);frameBox(-178,-32,344,50,inkC,4.2)
  text('@{t7}',-6,-1,19,inkC,'PingFang SC',900)
 })
}
frameBox(12,12,936,516,inkC,9)
```

### K14 · Pop art

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Andy Warhol 4-plate Pop Art Silkscreen Matrix cycling vibrant ink registrations + Lichtenstein burst bubble
const inkPop='#10121a'
const palSets=[
 [
  {bg:'#ffe024',hair:'#10121a',skin:'#fff4d2',glass:'#ff245b',dot:'#ff245b66',lip:'#ff245b',coat:'#00a8ff'},
  {bg:'#00b4ff',hair:'#ff245b',skin:'#fff7e0',glass:'#ffe024',dot:'#10121a44',lip:'#ffe024',coat:'#10121a'},
  {bg:'#ff245b',hair:'#ffe024',skin:'#e4faff',glass:'#00b4ff',dot:'#ffe02466',lip:'#10121a',coat:'#ffe024'},
  {bg:'#ff76c6',hair:'#0047ff',skin:'#fff1d4',glass:'#10121a',dot:'#0047ff52',lip:'#ff245b',coat:'#00e096'}
 ],
 [
  {bg:'#00df8a',hair:'#5218ff',skin:'#fff6d8',glass:'#ff245b',dot:'#5218ff55',lip:'#ff245b',coat:'#ffe024'},
  {bg:'#ff6b1a',hair:'#10121a',skin:'#e8fbff',glass:'#00b4ff',dot:'#10121a44',lip:'#ff245b',coat:'#5218ff'},
  {bg:'#5218ff',hair:'#00df8a',skin:'#ffe8f4',glass:'#ffe024',dot:'#00df8a55',lip:'#ff76c6',coat:'#ff6b1a'},
  {bg:'#ffe024',hair:'#ff245b',skin:'#f0fff4',glass:'#0047ff',dot:'#ff245b55',lip:'#0047ff',coat:'#10121a'}
 ],
 [
  {bg:'#ffdf24',hair:'#10121a',skin:'#fff5d6',glass:'#ff245b',dot:'#ff245b66',lip:'#ff245b',coat:'#0047ff'},
  {bg:'#00a6ff',hair:'#ffdf24',skin:'#fff8e8',glass:'#ff245b',dot:'#10121a40',lip:'#ff245b',coat:'#ff245b'},
  {bg:'#ff245b',hair:'#0047ff',skin:'#fff4d2',glass:'#ffdf24',dot:'#ffdf2466',lip:'#10121a',coat:'#00a6ff'},
  {bg:'#1447e6',hair:'#ff76c6',skin:'#fff6e0',glass:'#ffdf24',dot:'#ff76c655',lip:'#ff245b',coat:'#ffdf24'}
 ]
]
// Squeegee wipe transitions at 2.05s->2.75s (set 0->1) and 3.55s->4.15s (set 1->2)
const sweep1=phase(2.05,2.75),sweep2=phase(3.55,4.15)
function drawPlate(q,qx,qy,i,regShift){
 box(qx,qy,480,270,q.bg)
 for(let dx=qx+12;dx<qx+480;dx+=19){
  for(let dy=qy+12;dy<qy+270;dy+=19){
   const r=2.6+1.35*sin(dx*.035+dy*.02+time*3.2+i*1.4)
   dot(dx,dy,r,q.dot)
  }
 }
 local(qx+240,qy+156,0,()=>{
  for(let k=0;k<12;k++){
   const a=k*pi/6+time*.12*(i%2?1:-1)
   path('M'+cos(a)*145+' '+sin(a)*145+'L'+cos(a)*290+' '+sin(a)*290,'#ffffff28',8)
  }
 })
 const pulse=1+.042*sin(time*4.2+i*1.6)
 const tilt=sin(time*2.6+i*1.3)*.048
 local(qx+240,qy+156,tilt,()=>{
  c.scale(pulse,pulse)
  // Intentional silkscreen color-plate misregistration pass
  c.save();c.translate(regShift,-regShift*.6)
  path('M-116 124Q-94 52 0 52Q94 52 116 124Z',q.coat)
  path('M-98 46Q-118 -94 0 -108Q118 -94 98 46Q64 24 54 -28H-54Q-64 24 -98 46Z',q.hair)
  box(-21,24,42,42,q.skin,6)
  path('M-58 -56Q-60 36 0 48Q60 36 58 -56Q48 -96 0 -96Q-48 -96 -58 -56Z',q.skin)
  path('M-66 -58Q-44 -108 16 -104Q68 -98 64 -52Q22 -74 -14 -58Q-38 -74 -66 -58Z',q.hair)
  c.restore()
  // Crisp black keyline screen print pass
  path('M-116 124Q-94 52 0 52Q94 52 116 124',inkPop,5.5)
  path('M-34 56L0 96L34 56',inkPop,4.5)
  path('M-98 46Q-118 -94 0 -108Q118 -94 98 46',inkPop,5.5)
  path('M-58 -56Q-60 36 0 48Q60 36 58 -56',inkPop,5.2)
  path('M-66 -58Q-44 -108 16 -104Q68 -98 64 -52',inkPop,5)
  // Graphic sculpted bob hair highlight arcs
  path('M-74 -44Q-78 -86 -34 -92',q.bg,4);path('M58 -68Q84 -42 78 6',q.bg,3.5)
  // Iconic oversized cat-eye Pop Art sunglasses with animated specular flash
  path('M-72 -38L-8 -30L-14 -2Q-46 8 -64 -12Z',q.glass);path('M-72 -38L-8 -30L-14 -2Q-46 8 -64 -12Z',inkPop,5.2)
  path('M72 -38L8 -30L14 -2Q46 8 64 -12Z',q.glass);path('M72 -38L8 -30L14 -2Q46 8 64 -12Z',inkPop,5.2)
  line(-8,-26,8,-26,inkPop,5.2)
  const gl=sin(time*5+i)*5
  line(-54+gl,-28,-40+gl,-12,'#ffffff',4);line(22+gl,-26,36+gl,-10,'#ffffff',4)
  path('M-3 -4L4 4L-2 6',inkPop,3)
  path('M-24 16Q-8 7 0 14Q8 7 24 16Q0 34 -24 16Z',q.lip)
  path('M-24 16Q-8 7 0 14Q8 7 24 16Q0 34 -24 16Z',inkPop,3.8)
  line(-11,17,9,17,'#ffffff',2.6)
  dot(-68,16,9,q.glass);ring(-68,16,9,inkPop,3.2)
  dot(68,16,9,q.glass);ring(68,16,9,inkPop,3.2)
 })
}
// Render all 4 quadrants with Beat-1 sequential printing + Beat-2/3 horizontal squeegee color shifts
bg('#fff4dc')
for(let i=0;i<4;i++){
 const qx=(i%2)*480,qy=Math.floor(i/2)*270
 const introP=phase(i*.32,i*.32+.58)
 const regShift=3.2*sin(time*2.2+i*1.7)
 c.save();c.beginPath();c.rect(qx,qy,480,270);c.clip()
 if(introP>.01){
  c.save();c.beginPath();c.rect(qx,qy,480,270*introP);c.clip()
  drawPlate(palSets[0][i],qx,qy,i,regShift)
  c.restore()
 }
 if(sweep1>.005){
  const cut1=sweep1*960
  if(cut1>qx){
   c.save();c.beginPath();c.rect(qx,qy,Math.min(480,cut1-qx),270);c.clip()
   drawPlate(palSets[1][i],qx,qy,i,-regShift)
   c.restore()
  }
 }
 if(sweep2>.005){
  const cut2=960*(1-sweep2)
  if(cut2<qx+480){
   const sx=Math.max(qx,cut2)
   c.save();c.beginPath();c.rect(sx,qy,qx+480-sx,270);c.clip()
   drawPlate(palSets[2][i],qx,qy,i,regShift*.8)
   c.restore()
  }
 }
 c.restore()
}
// Visible silkscreen ink squeegee bar during active sweeps
if(sweep1>.01&&sweep1<.99){
 const sx=sweep1*960
 box(sx-12,0,24,540,inkPop);box(sx-4,0,8,540,'#ffe024')
}
if(sweep2>.01&&sweep2<.99){
 const sx=960*(1-sweep2)
 box(sx-12,0,24,540,inkPop);box(sx-4,0,8,540,'#ff245b')
}
line(480,0,480,540,inkPop,9.5);line(0,270,960,270,inkPop,9.5)
frameBox(5,5,950,530,inkPop,10)
// Beat 3 Climax: Explosive Pop Art starburst + comic dialogue bubble + docked reversal ribbon cleanly centered!
const burstP=phase(3.85,4.5),subP=phase(4.55,5.15)
if(burstP>.01){
 const throb=1+.048*sin(time*6.2)
 local(480,262,-.06+.03*sin(time*4.4),()=>{
  c.scale(burstP*throb,burstP*throb)
  c.beginPath()
  for(let k=0;k<20;k++){const a=k*pi/10+time*.25,r=k%2?174:124;k?c.lineTo(cos(a)*r,sin(a)*r*.68):c.moveTo(cos(a)*r,sin(a)*r*.68)}
  c.closePath();c.fillStyle='#ffe024';c.fill();c.strokeStyle=inkPop;c.lineWidth=6;c.stroke()
  path('M-126 -46H126Q144 -46 144 -28V22Q144 40 126 40H28L6 74L-14 40H-126Q-144 40 -144 22V-28Q-144 -46 -126 -46Z',inkPop)
  local(-8,-8,0,()=>{
   path('M-126 -46H126Q144 -46 144 -28V22Q144 40 126 40H28L6 74L-14 40H-126Q-144 40 -144 22V-28Q-144 -46 -126 -46Z','#ffffff')
   path('M-126 -46H126Q144 -46 144 -28V22Q144 40 126 40H28L6 74L-14 40H-126Q-144 40 -144 22V-28Q-144 -46 -126 -46Z',inkPop,5.5)
   text('WOW!',3,14,48,inkPop,'Impact',900)
   text('WOW!',0,11,48,'#ff245b','Impact',900)
   c.strokeStyle=inkPop;c.lineWidth=2.6;c.font='900 48px "Impact"';c.strokeText('WOW!',0,11)
  })
  // Secondary yellow comic punch ribbon docked cleanly beneath center bubble (never covers portrait faces!)
  if(subP>.01){
   local(0,82,.08,()=>{
    c.scale(subP,subP)
    box(-88,-18,180,38,inkPop,4);box(-93,-23,180,38,'#ffe024',4);frameBox(-93,-23,180,38,inkPop,4)
    text('@{t1}!',-3,3,18,inkPop,'PingFang SC',900)
   })
  }
 })
}
```

### K15 · Rubber hose

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Authentic 1930s Fleischer/Disney-era Rubber-Hose Sepia Cel Animation with iris-in, bouncing dancer & gramophone
const flk=.965+.035*sin(time*41)+.018*sin(time*17)
const gateX=(rand(Math.floor(time*18)*3)-.5)*1.6,gateY=(rand(Math.floor(time*18)*7)-.5)*1.6
const ink30='#1b1714',cream30='#faf1da',sepiaBg='#efe0b9',brass='#cca662'
c.save()
c.translate(gateX,gateY)
bg(sepiaBg)
// Vintage vaudeville sunburst spotlight backdrop rotating slowly behind stage
local(440,266,time*.08,()=>{
 for(let i=0;i<18;i++){
  const a=i*pi/9
  path('M0 0L'+cos(a)*680+' '+sin(a)*680+'L'+cos(a+.15)*680+' '+sin(a+.15)*680+'Z','#fff8e436')
 }
})
// Perspective vaudeville checkerboard theater floor
box(0,388,960,152,'#dcc99c');line(0,388,960,388,ink30,3.8)
for(let row=0;row<4;row++){
 const y0=388+row*38,y1=y0+38
 for(let col=-2;col<12;col++){
  if((row+col)%2===0){
   const s0=1+row*.24,s1=1+(row+1)*.24
   const x0a=480+(col*96-480)*s0,x0b=480+((col+1)*96-480)*s0
   const x1a=480+(col*96-480)*s1,x1b=480+((col+1)*96-480)*s1
   path('M'+x0a+' '+y0+'L'+x0b+' '+y0+'L'+x1b+' '+y1+'L'+x1a+' '+y1+'Z','#1b171426')
  }
 }
}
// Scalloped vintage proscenium curtains framing left, right & top
path('M-10 -10H136Q96 140 112 280Q62 340 44 430H-10Z',ink30)
path('M970 -10H824Q864 140 848 280Q898 340 916 430H970Z',ink30)
path('M-10 -10H970V48Q820 82 660 48Q480 82 300 48Q140 82 -10 48Z',ink30)
// Beat 3 vintage theater banner ribbon dropping cleanly below top scalloped curtain
const banP=phase(3.45,4.3)
if(banP>.01){
 local(480,20+banP*76,sin(time*2.2)*.016,()=>{
  line(-124,-64,-124,-22,ink30,2.5);line(124,-64,124,-22,ink30,2.5)
  path('M-174 -22H174L158 0L174 22H-174L-158 0Z',cream30)
  path('M-174 -22H174L158 0L174 22H-174L-158 0Z',ink30,3.6)
  text('SWING REVUE · 1932',0,7,18,ink30,'Georgia',900)
 })
}
// Vintage brass-horn gramophone on right stage pulsing to the ragtime beat
const beat=sin(time*7.8),hornS=1+.078*Math.abs(beat)
local(756,396,0,()=>{
 c.fillStyle='#1b171436';c.beginPath();c.ellipse(0,10,72,14,0,0,pi*2);c.fill()
 box(-60,-56,120,56,ink30,6);box(-50,-48,100,40,brass,3)
 box(-68,-63,136,12,ink30,4);dot(0,-28,11,ink30);dot(0,-28,4,cream30)
 c.fillStyle=ink30;c.beginPath();c.ellipse(0,-66,46,9,0,0,pi*2);c.fill()
 c.fillStyle=cream30;c.beginPath();c.ellipse(0,-66,14,3.5,0,0,pi*2);c.fill()
 const crA=time*4.5
 line(60,-30,78,-30,ink30,4);line(78,-30,78+cos(crA)*14,-30+sin(crA)*14,ink30,3.5);dot(78+cos(crA)*14,-30+sin(crA)*14,5,ink30)
 local(-10,-64,sin(time*7.8)*.05,()=>{
  c.scale(hornS,hornS)
  path('M-8 0Q-14 -68 -80 -120L-118 -48Q-44 -36 -8 0Z',ink30)
  c.fillStyle='#dfc07d';c.beginPath();c.ellipse(-98,-84,24,46,.52,0,pi*2);c.fill()
  c.strokeStyle=ink30;c.lineWidth=4.2;c.stroke()
  dot(-93,-84,11,ink30)
 })
})
// Streaming black cartoon eighth-notes floating from gramophone horn
for(let i=0;i<5;i++){
 const nf=(time*.52+i*.2)%1
 const nx=642-nf*220,ny=294-nf*170+sin(nf*13+i)*20
 local(nx,ny,sin(time*6+i)*.22,()=>{
  c.globalAlpha=sin(nf*pi)
  c.fillStyle=ink30;c.beginPath();c.ellipse(0,0,10.5,7.2,-.36,0,pi*2);c.fill()
  line(8,-2,8,-35,ink30,3.5);path('M8 -35Q26 -29 24 -14',ink30,3.5)
  c.globalAlpha=1
 })
}
// Beat 2-3 Bouncing rubber-hose pie-eyed Teacup sidekick on left stage!
const cupIn=phase(1.45,2.25)
if(cupIn>.01){
 const cJump=Math.abs(sin(time*7.8+1.1))*-22
 const cx=208-(1-cupIn)*110
 c.fillStyle='#1b17142e';c.beginPath();c.ellipse(cx,426,34,7,0,0,pi*2);c.fill()
 local(cx,372+cJump,sin(time*3.9)*.14,()=>{
  path('M-10 18Q-18 34 -14 48',ink30,7);path('M10 18Q18 34 14 48',ink30,7)
  c.fillStyle=ink30;c.beginPath();c.ellipse(-18,50,12,6,0,0,pi*2);c.fill()
  c.fillStyle=ink30;c.beginPath();c.ellipse(18,50,12,6,0,0,pi*2);c.fill()
  ring(24,-2,12,ink30,5)
  path('M-24 -22H24L18 20Q0 28 -18 20Z',cream30);path('M-24 -22H24L18 20Q0 28 -18 20Z',ink30,3.6)
  for(const m of [-1,1]){
   c.fillStyle=ink30;c.beginPath();c.ellipse(m*8,-6,4.5,8.5,0,0,pi*2);c.fill()
   path('M'+(m*8)+' -6L'+(m*8+7)+' -11V-1Z',cream30)
  }
  path('M-10 6Q0 16 10 6',ink30,2.5)
 })
}
// Hero 1930s Pie-Eyed Rubber-Hose Dancer: enters left (Beat 1), airborne hat-toss (Beat 2 at 2.3s!), high-kick finale (Beat 3)!
const enterP=phase(.15,1.5),finaleP=phase(3.7,4.55)
const dx=290+enterP*142+sin(time*2.1)*26
const bounceY=Math.abs(beat)*-22
const squashX=1+.08*Math.abs(beat),squashY=1-.06*Math.abs(beat)
const lean=sin(time*3.9)*.13*(1-.4*finaleP)
c.fillStyle='#1b171436';c.beginPath();c.ellipse(dx,428,84-bounceY*.45,16,0,0,pi*2);c.fill()
local(dx,296+bounceY,lean,()=>{
 c.scale(squashX,squashY)
 for(const m of [-1,1]){
  const kick=(m===1&&finaleP>.1)?finaleP*(56+sin(time*7.8)*14):0
  const kneeX=m*58+beat*20+kick*.4
  const footX=m*50+kick*.85
  const footY=126-Math.max(0,m*beat)*24-kick*.72
  path('M'+(m*16)+' 44Q'+kneeX+' 88 '+footX+' '+footY,ink30,20)
  c.fillStyle=ink30;c.beginPath();c.ellipse(footX+m*18,footY+6,32,16,-kick*.005,0,pi*2);c.fill()
  c.fillStyle=cream30;c.beginPath();c.ellipse(footX+m*22,footY+2,11,5,0,0,pi*2);c.fill()
 }
 for(const m of [-1,1]){
  const hx=m*(146+finaleP*22)
  const hy=18+sin(time*7.8+m*1.6)*48-finaleP*62
  const ctrlY=58*sin(time*3.9+m)-finaleP*26
  path('M'+(m*24)+' -6Q'+(m*94)+' '+ctrlY+' '+hx+' '+hy,ink30,17)
  dot(hx,hy,24,cream30);ring(hx,hy,24,ink30,4)
  for(let k=-1;k<=1;k++)line(hx+k*7,hy-10,hx+k*6,hy+2,ink30,2.3)
 }
 path('M-34 38Q-82 48 -92 14Q-98 -6 -82 -4',ink30,7)
 c.fillStyle=ink30;c.beginPath();c.ellipse(0,22,42,52,0,0,pi*2);c.fill()
 dot(-13,34,7.5,cream30);dot(13,34,7.5,cream30)
 dot(0,-66,64,ink30)
 dot(-32,-124,23,ink30);dot(32,-124,23,ink30)
 c.fillStyle=cream30;c.beginPath();c.ellipse(0,-58,48,46,0,0,pi*2);c.fill()
 for(const m of [-1,1]){
  c.fillStyle=ink30;c.beginPath();c.ellipse(m*18,-74,11.5,22.5,0,0,pi*2);c.fill()
  path('M'+(m*18)+' -74L'+(m*18+16)+' -85V-63Z',cream30)
 }
 c.fillStyle=ink30;c.beginPath();c.ellipse(0,-52,12,7,0,0,pi*2);c.fill()
 path('M-31 -40Q0 -10 31 -40Q0 -26 -31 -40Z',ink30)
 path('M-35 -42Q0 -12 35 -42',ink30,3.2)
 // Airborne straw boater hat toss peaking right around t=2.3s (1.75s->3.0s)
 const hatToss=Math.sin(clamp((time-1.7)/1.3)*pi)
 local(0,-124-hatToss*64,-.12+beat*.06+hatToss*pi*2,()=>{
  box(-48,0,96,10,'#e6c878',5);c.strokeStyle=ink30;c.lineWidth=3.5;c.strokeRect(-48,0,96,10)
  box(-31,-26,62,26,'#e6c878',4);c.strokeRect(-31,-26,62,26);box(-31,-10,62,10,ink30)
 })
})
// Beat 3 vintage vaudeville footlight shells & warm stage glow bulbs along bottom edge
if(finaleP>.05){
 for(let f=0;f<7;f++){
  const fx=150+f*110
  shade(fx,518,46*finaleP,'#fff2b055')
  path('M'+(fx-18)+' 542Q'+fx+' 506 '+(fx+18)+' 542Z',ink30)
  dot(fx,530,6*finaleP,'#fff5c8')
 }
}
// Classic 1930s circular iris-in matte opening smoothly across 0.0s->1.45s (clearly visible at 0.8s!)
const irisP=phase(0,1.45)
if(irisP<.99){
 c.save()
 c.fillStyle='#14100c'
 c.beginPath();c.rect(-20,-20,1000,580)
 c.arc(460,280,95+irisP*560,0,pi*2,true)
 c.fill('evenodd')
 c.restore()
}
// Antique projector vignette, subtle vertical celluloid scratches & film grain
const vig=c.createRadialGradient(480,270,210,480,270,565)
vig.addColorStop(0,'#1b171400');vig.addColorStop(1,'rgba(24,18,12,'+(0.54*flk)+')')
bg(vig)
for(let i=0;i<3;i++){
 const sx=rand(Math.floor(time*14)+i*23)*960
 line(sx,0,sx+1.5,540,'#1b171422',1.1)
}
c.restore()
noise(3800,'#2b22141c')
```

### K16 · Mid-century modern

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 1950s UPA Mid-Century Modern animation — bold limited flat-color palette, daytime -> jazz stretch -> cocktail-hour lamp glow!
const p1=phase(0,1.45),p2=phase(1.7,3.3),p3=phase(3.65,4.9)
const cream50='#f4e8ce',wallL='#ebdbb6',ink50='#1b2024',terra='#ca4e32',terraD='#a53b24'
const avocado='#4b7a70',mustard='#e6a832',tealD='#294846',coral50='#e06d4d'
// Subtle 1950s title-sequence camera glide across acts
const camS=1+.045*p2-.025*p3
c.save()
c.translate(480,270);c.scale(camS,camS);c.translate(-480-16*p2+10*p3,-270)
// Warm cream interior wall dimming gently during Beat 3 cocktail-hour mood shift
bg(p3>.01?'#e5d6b6':cream50)
box(0,0,348*p1,346,p3>.01?'#d9c7a0':wallL)
box(0,346+(1-p1)*194,960,194,avocado)
line(0,346+(1-p1)*194,960,346+(1-p1)*194,ink50,3)
// Tall 1950s clerestory window transitioning from daytime mint to cocktail-hour blue dusk + flat crescent moon in Beat 3!
if(p1>.15){
 const wp=phase(.15,1.0)
 local(96,174,0,()=>{
  c.scale(1,wp)
  box(-46,-116,92,232,p3>.5?'#244257':'#dce8e1',3)
  if(p3>.2){
   c.save();c.globalAlpha=p3
   box(-46,-116,92,232,'#244257',3)
   dot(-16,-68,18,mustard);dot(-8,-72,15,'#244257')
   dot(22,-84,3.5,cream50);dot(26,-42,2.5,cream50);dot(-24,18,3,cream50)
   c.restore()
  }else{
   path('M-44 -114L44 -28V-8L-44 -94Z','#ffffff66')
  }
  frameBox(-46,-116,92,232,ink50,4)
  line(-46,-26,46,-26,ink50,3.5);line(0,-116,0,116,ink50,3.5)
 })
}
// Saul-Bass-style geometric framed poster on left-center wall (shifting graphic geometry across Beat 2/3)
const artP=phase(.3,1.2)
if(artP>.01){
 local(244,162,(1-artP)*-.08,()=>{
  c.scale(artP,artP)
  box(-62,-78,124,156,'#fbf4e4',2);frameBox(-62,-78,124,156,ink50,4)
  dot(-14+p2*18,-18,32,terra)
  const triShift=sin(time*2.6)*8
  path('M-44 58L'+(10+triShift)+' -16L48 58Z',tealD)
  dot(28-p3*16,-42,13,mustard)
  line(-44,58,48,58,ink50,3)
 })
}
// Wall-mounted Sputnik Atomic Starburst Clock unfolding & ticking sharply on upper right
const clkP=phase(.45,1.4)
local(778,144,0,()=>{
 c.scale(clkP,clkP)
 for(let i=0;i<12;i++){
  const a=i*pi/6,len=i%2?84:68
  line(cos(a)*26,sin(a)*26,cos(a)*len,sin(a)*len,ink50,2.5)
  dot(cos(a)*(len+4),sin(a)*(len+4),i%2?7.5:5,i%2?mustard:terra)
 }
 dot(0,0,30,ink50);dot(0,0,22,cream50)
 line(0,0,cos(-pi/2+time*.35)*15,sin(-pi/2+time*.35)*15,ink50,3.2)
 line(0,0,cos(-pi/2+time*2.4)*19,sin(-pi/2+time*2.4)*19,terra,2.2)
 dot(0,0,4,ink50)
})
// Organic 1950s kidney-shaped mustard boomerang rug expanding on avocado floor
const rugP=phase(.2,1.3)
local(486,448,0,()=>{
 c.scale(rugP,rugP)
 path('M-282 -14Q-222 -70 16 -56Q264 -40 288 18Q242 78 -54 68Q-268 58 -282 -14Z',mustard)
 path('M-192 -8Q-118 -38 28 -26Q174 -16 188 16Q128 46 -46 38Q-176 30 -192 -8Z','#f4e8ce8c')
 for(const [rx,ry] of [[-198,8],[204,22],[-112,38],[144,-24]])dot(rx,ry,4.5,terra)
})
// Left mid-century teak hi-fi turntable credenza spinning a vinyl LP
const hifiP=phase(.5,1.35)
if(hifiP>.01){
 local(132,334+(1-hifiP)*56,0,()=>{
  line(-54,32,-68,84,ink50,6);line(54,32,68,84,ink50,6)
  box(-68,-26,136,58,'#b5693a',4);frameBox(-68,-26,136,58,ink50,3.2)
  box(-56,-14,52,34,ink50,3);box(8,-14,48,34,'#e8d4ad',3)
  for(let sy=-8;sy<=14;sy+=7)line(-50,sy,-10,sy,mustard,2)
  c.fillStyle=ink50;c.beginPath();c.ellipse(-8,-30,36,7,0,0,pi*2);c.fill()
  c.fillStyle=terra;c.beginPath();c.ellipse(-8,-30,11,2.5,0,0,pi*2);c.fill()
  const groove=sin(time*9)*16
  line(-8+groove,-30,-8+groove+6,-30,'#ffffff88',1.6)
  line(42,-26,24,-34,ink50,3);dot(44,-26,4,mustard)
 })
}
// Beat 2-3 Bold 1950s UPA flat geometric jazz ribbon & atomic waves surging across wall from turntable!
if(p2>.04){
 for(let i=0;i<8;i++){
  const jf=(time*.46+i*.125)%1
  const jx=120+jf*260+sin(jf*10+i)*18,jy=284-jf*196
  local(jx,jy,jf*2.5+i,()=>{
   c.globalAlpha=sin(jf*pi)*p2
   if(i%3===0)path('M0 -13Q3 -3 13 0Q3 3 0 13Q-3 3 -13 0Q-3 -3 0 -13Z',terra)
   else if(i%3===1){c.fillStyle=mustard;c.beginPath();c.arc(0,0,11,0,pi);c.fill()}
   else{path('M-10 9L0 -11L10 9Z',tealD)}
  })
 }
 // Bold flat graphic treble wave arcs pulsing near hi-fi
 for(let r=0;r<3;r++){
  const rf=(time*1.2+r*.33)%1
  c.save();c.globalAlpha=(1-rf)*p2*.65
  ring(130,290,34+rf*96,r%2?terra:tealD,3,-pi*.85,-pi*.15)
  c.restore()
 }
}
// Iconic 1950s Terracotta Lounge Sofa on splayed tapered stiletto legs
const sofaP=phase(.4,1.4)
local(456,316+(1-sofaP)*55,0,()=>{
 line(-146,40,-166,122,ink50,7);line(146,40,166,122,ink50,7)
 line(-102,40,-112,110,ink50,5);line(102,40,112,110,ink50,5)
 path('M-168 -58Q0 -76 168 -58L158 22H-158Z',terra)
 path('M-174 16Q0 4 174 16L166 52H-166Z',terraD)
 for(let i=-2;i<=2;i++)dot(i*56,-18,4.8,ink50)
 local(-98,-16,-.18+.04*sin(time*4.2),()=>{
  box(-34,-34,68,68,mustard,9);dot(0,0,8.5,ink50)
 })
 local(116,-6,.12,()=>box(-22,-28,44,56,tealD,14))
})
// Brass tripod planter & geometric cutout botanical leaves swaying on right
local(792,374,0,()=>{
 line(-26,18,-44,78,ink50,5);line(26,18,44,78,ink50,5);line(0,18,0,76,ink50,4)
 path('M-44 -28H44L32 24H-32Z',cream50);path('M-44 -28H44L32 24H-32Z',ink50,3.2)
 box(-40,-28,80,14,mustard,2)
 const sw=sin(time*2.6)*.065
 for(const [lx,ly,rot,col] of [[-14,-90,-.38+sw,tealD],[18,-108,.24-sw,avocado],[-2,-136,sw*1.1,'#244240']]){
  local(0,-24,rot,()=>{
   line(0,0,lx,ly,ink50,3)
   c.fillStyle=col;c.beginPath();c.ellipse(lx,ly,26,45,rot*.5,0,pi*2);c.fill()
   line(lx,ly+28,lx,ly-28,'#f4e8ce88',2.2)
  })
 }
})
// Beat 3 Cocktail-Hour Climax: Suspended Mid-Century Globe Pendant Lamp drops & casts a BOLD crisp flat light cone!
const lampP=phase(3.4,4.25)
if(lampP>.01){
 const ly=-36+lampP*144
 // Dramatic flat UPA cocktail-hour ambient dimming outside the golden spotlight cone
 c.save();c.globalAlpha=.24*lampP
 path('M-20 -20H980V560H-20Z M464 '+(ly+18)+'L210 555H718Z','#18252b')
 c.restore()
 // Crisp golden-cream flat translucent cone illuminating sofa & cat
 path('M464 '+(ly+18)+'L220 555H708Z','rgba(255,244,196,'+(0.34*lampP).toFixed(2)+')')
 line(464,0,464,ly,ink50,3.2)
 path('M428 '+(ly+6)+'Q464 '+(ly-16)+' 500 '+(ly+6)+'Z',mustard)
 dot(464,ly+18,24,'#fffcf0');ring(464,ly+18,24,ink50,3.2)
 // Hanging mid-century atomic star mobile swaying beside lamp for the cat to bat at!
 const mobSway=sin(time*4.5)*16
 line(586,0,586+mobSway*.4,254,ink50,2)
 local(586+mobSway*.4,264,sin(time*4.5)*.3,()=>{
  path('M0 -18L4 -4L18 0L4 4L0 18L-4 4L-18 0L-4 -4Z',terra)
  dot(0,0,5,mustard)
 })
}
// Charley-Harper / UPA Angular Cat: leaps onto rug (Beat 1-2), big arched stretch (Beat 2), hops to sofa & bats mobile (Beat 3)!
const catIn=phase(1.15,2.05)
const stretch=Math.sin(clamp((time-2.0)/1.65)*pi) // big stretch across Beat 2!
const hopP=phase(3.85,4.65) // leaps onto sofa seat in Beat 3!
const hopArc=Math.sin(hopP*pi)*-68
if(catIn>.01){
 const cx=518+(1-catIn)*190+hopP*18
 const cy=448-hopP*122+hopArc
 local(cx,cy,0,()=>{
  const archY=-36-stretch*34,lenW=52+stretch*20
  path('M'+(-lenW)+' 14Q'+(-lenW*.6)+' '+archY+' 12 '+(archY+4)+'Q'+(lenW*.9)+' '+(archY+6)+' '+lenW+' 14Z',ink50)
  if(stretch>.05){
   line(-lenW+12,12,-lenW-20*stretch,14,ink50,8)
   line(lenW-12,12,lenW+6,14,ink50,8)
  }
  const hx=-lenW+14+hopP*44,hy=-26-stretch*10
  dot(hx,hy,21,ink50)
  path('M'+(hx-16)+' '+(hy-14)+'L'+(hx-10)+' '+(hy-40)+'L'+(hx+4)+' '+(hy-18)+'Z',ink50)
  path('M'+(hx-2)+' '+(hy-18)+'L'+(hx+12)+' '+(hy-40)+'L'+(hx+18)+' '+(hy-14)+'Z',ink50)
  const blink=Math.abs(sin(time*1.4))<.08?.2:1
  c.fillStyle=mustard
  c.beginPath();c.ellipse(hx-7,hy-2,4.5,3.5*blink,0,0,pi*2);c.fill()
  c.beginPath();c.ellipse(hx+7,hy-2,4.5,3.5*blink,0,0,pi*2);c.fill()
  // Playful front paw batting upward toward dangling atomic mobile in Beat 3!
  if(hopP>.3){
   const bat=Math.abs(sin(time*6.4))*30
   path('M'+(hx+8)+' 4Q'+(hx+36)+' '+(-22-bat)+' '+(hx+26)+' '+(-44-bat),ink50,7.5)
  }
  const tSway=sin(time*4.4)*22
  path('M'+(lenW-6)+' 4Q'+(lenW+36)+' '+(-22+tSway)+' '+(lenW+46)+' '+(-60-stretch*18+tSway),ink50,7.5)
 })
}
// Floating 1950s atomic four-point diamonds sparkling across upper wall
for(const [dx,dy,s,col] of [[604,114,15,terra],[356,96,12,mustard],[658,198,10,tealD],[412,148,9,coral50]]){
 local(dx,dy,0,()=>{
  const sc=1+.2*sin(time*4.5+dx*.1)
  c.scale(sc,sc)
  path('M0 '+(-s)+'Q2 -2 '+s+' 0Q2 2 0 '+s+'Q-2 2 '+(-s)+' 0Q-2 -2 0 '+(-s)+'Z',col)
 })
}
c.restore()
```

### K17 · Geometric forms

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Bauhaus & Kandinsky/Moholy-Nagy Kinetic Constructivism — 3-act architectural metamorphosis strictly in pure shapes
const p1=phase(0,1.5),p2=phase(1.85,3.4),p3=phase(3.8,5.15)
const creamG='#f3ede0',inkG='#141824',redG='#e03b2b',blueG='#1b58bd',yelG='#f2b705',slateG='#283044'
bg(creamG)
// Beat 3 structural golden-ratio yellow highlight quadrant sliding in on upper-right field!
if(p3>.01){
 box(960-256*p3,76,256*p3,164,'#f2b70538')
 line(960-256*p3,240,960,240,inkG,2.2)
}
// Swiss precision architectural drafting grid & registration ticks
grid(48,'#1418240f')
// Left obsidian structural anchor column sliding crisply into frame
const colW=292*p1
box(0,0,colW,540,inkG)
line(colW,0,colW,540,redG,3.5)
line(colW,392,960,392,'#1418242c',1.6)
line(colW,76,960,76,'#1418242c',1.4)
// Left column: Bauhaus stacked pure-shape totem (Square -> Circle -> Triangle)
if(p1>.15){
 const sqP=phase(.15,.85),ciP=phase(.45,1.15),trP=phase(.75,1.45)
 local(146,144,0,()=>{
  c.scale(sqP,sqP)
  box(-68,-68,136,136,blueG)
  dot(0,0,46*ciP,yelG)
  local(0,0,time*.65+p2*pi*.5,()=>box(-16,-16,32,32,inkG))
 })
 local(146,294+(1-trP)*24,p2*pi*(1-p3),()=>{
  c.globalAlpha=trP
  path('M-68 58L0 -62L68 58Z',redG)
  dot(0,18,16,creamG)
 })
 for(let i=0;i<3;i++){
  const gy=418+i*28
  const prog=(sin(time*2.4+i*1.55)+1)*.5
  const bw=48+28*(i===1?p2:p3)
  box(74,gy,144,12,slateG,6)
  box(74+prog*(144-bw),gy,bw,12,[yelG,redG,blueG][i],6)
 }
}
// Main Bauhaus kinetic sculpture: expands into wide horizontal Constructivist balance beam in Beat 2, snaps into Kandinsky synthesis in Beat 3!
const gx=624,gy=238
const expandX=92*Math.sin(p2*pi)*(1-p3*.75) // dramatic horizontal split during Beat 2!
const ringP=phase(.2,1.2)
// Precision Moholy-Nagy orbital tracks & dynamic horizontal balance bar
ring(gx-expandX*.5,gy,172*ringP,'#14182436',1.6)
ring(gx+expandX*.5,gy,118*ringP,'#14182428',1.2)
if(p2>.02){
 // Bold black horizontal constructive beam connecting left & right nodes
 const bw=260*p2
 box(gx-bw,gy-4,bw*2,8,inkG)
 dot(gx-bw,gy,9,redG);dot(gx+bw,gy,9,blueG)
}
// Diagonal Moholy-Nagy tension rod rotating cleanly across acts
const rodA=-.58+p2*1.12-p3*.68
local(gx,gy,rodA,()=>{
 const rLen=228*phase(.65,1.65)
 line(-rLen,0,rLen,0,inkG,2.4)
 dot(-rLen,0,7,yelG);ring(-rLen,0,7,inkG,2)
 dot(rLen,0,7,redG);ring(rLen,0,7,inkG,2)
})
// Counter-rotating split cobalt & charcoal semicircle discs separating along horizontal beam in Beat 2!
const discScale=phase(.35,1.4)
local(gx+expandX,gy,time*.38+p2*1.4,()=>{
 c.fillStyle=blueG;c.beginPath();c.arc(0,0,114*discScale,0,pi);c.closePath();c.fill()
 c.fillStyle=inkG;c.beginPath();c.arc(0,0,114*discScale,pi,pi*2);c.closePath();c.fill()
 local(0,0,-time*.78-p3*1.1,()=>{
  const s=54*discScale
  box(-s,-s,s*2,s*2,creamG)
  c.strokeStyle=inkG;c.lineWidth=4;c.strokeRect(-s,-s,s*2,s*2)
 })
})
// Bold vermilion equilateral triangle gliding left in Beat 2 then locking centrally in Beat 3!
const triAsm=phase(.65,1.75)
const triX=gx-expandX*1.05
const triRot=sin(p2*pi)*.32+p3*pi*2
local(triX,gy+10-(1-triAsm)*48,triRot,()=>{
 c.scale(triAsm,triAsm)
 path('M-100 86L0 -102L100 86Z',redG)
 path('M-100 86L0 -102L100 86Z',inkG,3.6)
 dot(0,22,38,creamG);ring(0,22,38,inkG,3.4)
 local(0,22,time*1.05,()=>{
  box(-15,-15,30,30,blueG)
  dot(0,0,5,yelG)
 })
})
// Beat 3 Sweeping Bauhaus Kinetic Pendulum + Three Primary Satellites connected by triangulation chord
const orbA=time*.92-.7
const s1x=gx+cos(orbA)*172,s1y=gy+sin(orbA)*172
const s2x=gx+cos(orbA+2.1)*172,s2y=gy+sin(orbA+2.1)*172
const s3x=gx+cos(orbA+4.2)*172,s3y=gy+sin(orbA+4.2)*172
if(p3>.05){
 c.save();c.globalAlpha=p3*.68;c.setLineDash([7,5])
 path('M'+s1x+' '+s1y+'L'+s2x+' '+s2y+'L'+s3x+' '+s3y+'Z',inkG,2.1)
 c.restore()
}
dot(s1x,s1y,24*ringP,yelG);ring(s1x,s1y,24*ringP,inkG,3.2)
local(s2x,s2y,orbA+2.1,()=>{c.scale(ringP,ringP);path('M-20 16L0 -20L20 16Z',inkG)})
local(s3x,s3y,-orbA,()=>{c.scale(ringP,ringP);box(-16,-16,32,32,redG);frameBox(-16,-16,32,32,inkG,2.8)})
// Top Swiss architectural header bar (domain-authentic exhibition copy)
text('MODUL 01 · FORM & SYSTEM',512,48,18,inkG,'Helvetica Neue',800)
text('1923 — WEIMAR',842,48,12,'#14182499','Menlo',700)
// Bottom modular 3-column system readout illuminating in Beat 2-3
const legP=phase(2.2,3.2)
if(legP>.01){
 const cols=[
  {x:368,lbl:'01 / UNIT',col:yelG,sh:0},
  {x:568,lbl:'02 / GRID',col:blueG,sh:1},
  {x:768,lbl:'03 / AXIS',col:redG,sh:2}
 ]
 c.save();c.globalAlpha=legP
 for(let i=0;i<3;i++){
  const m=cols[i],by=454+(1-legP)*18
  if(m.sh===0){dot(m.x,by,13,m.col);ring(m.x,by,13,inkG,2.4)}
  else if(m.sh===1){box(m.x-12,by-12,24,24,m.col);frameBox(m.x-12,by-12,24,24,inkG,2.4)}
  else{path('M'+(m.x-14)+' '+(by+11)+'L'+m.x+' '+(by-13)+'L'+(m.x+14)+' '+(by+11)+'Z',m.col);path('M'+(m.x-14)+' '+(by+11)+'L'+m.x+' '+(by-13)+'L'+(m.x+14)+' '+(by+11)+'Z',inkG,2.4)}
  c.textAlign='left';c.fillStyle=inkG;c.font='700 13px "Menlo"';c.fillText(m.lbl,m.x+22,by+4)
  box(m.x+22,by+12,86*(.35+.65*clamp(p3*1.2-i*.15)),4.5,m.col)
 }
 c.restore()
}
frameBox(14,14,932,512,'#1418241e',1.5)
```

### K18 · Watercolor

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Authentic Wet-on-Wet Watercolor painting — organic irregular pigment blooms (zero Venn circles!) on cold-press cotton paper
const p1=phase(0,1.95),p2=phase(1.65,3.7),p3=phase(3.6,5.3)
bg('#fbf6eb')
const sheetG=c.createRadialGradient(480,260,110,480,260,590)
sheetG.addColorStop(0,'#fffdf700');sheetG.addColorStop(1,'#d8c8ac46')
bg(sheetG)
// Organic irregular wet-on-wet watercolor polygon blob with translucent glaze + delicate capillary backrun edge!
function wetBlob(x,y,rx,ry,hex,edgeHex,seed,alpha=.22,layers=4){
 if(rx<2||ry<2||alpha<=.005)return
 c.save()
 for(let k=0;k<layers;k++){
  const ox=(rand(seed+k*7)-.5)*rx*.32,oy=(rand(seed+k*11+3)-.5)*ry*.28
  const sc=.82+rand(seed+k*17)*.32,pts=22
  c.beginPath()
  for(let i=0;i<=pts;i++){
   const a=(i%pts)*pi*2/pts
   const w1=sin(a*3+seed+k)*0.14+cos(a*5+seed*1.7-k)*0.09+sin(a*7+k*2)*0.05
   const px=x+ox+cos(a)*rx*sc*(1+w1),py=y+oy+sin(a)*ry*sc*(1-w1*.7)
   i?c.lineTo(px,py):c.moveTo(px,py)
  }
  c.closePath()
  c.globalAlpha=alpha*(.75+.35*(k/layers))
  c.fillStyle=hex;c.fill()
  if(k===layers-1){
   // Authentic darker watercolor capillary backrun rim
   c.globalAlpha=alpha*1.35;c.strokeStyle=edgeHex;c.lineWidth=1.8;c.stroke()
  }
 }
 c.restore()
}
// Beat 1: Organic horizontal wet-on-wet sky washes bleeding softly across cold-press sheet
const s1=phase(0,1.65),s2=phase(.3,1.95),s3=phase(.65,2.25)
wetBlob(186,128,220*s1,112*s1,'#6ba7d1','#3d76a1',13,.15,5)
wetBlob(492,114,256*s2,118*s2,'#ed969e','#bf5561',29,.14,5)
wetBlob(786,136,214*s3,108*s3,'#f2c46e','#c98932',43,.15,5)
// Secondary indigo cloud wisp & Beat 3 warm sunlit apricot glaze wash
wetBlob(342,168,168*s2,68*s2,'#8da9cc','#57769e',59,.11,4)
if(p3>.02)wetBlob(654,108,260*p3,128*p3,'#ffe08c','#d99f3a',71,.14*p3,4)
// Beat 2: Three misty translucent watercolor mountain washes with feathered bases + watery lake reflections
const mtnP=phase(1.05,2.75)
if(mtnP>.01){
 const layers=[
  {y:296,amp:36,col:'#7ea0bf',edge:'#4c7294',op:.42,sp:.06},
  {y:338,amp:30,col:'#8281a8',edge:'#52517d',op:.38,sp:.09},
  {y:380,amp:22,col:'#6c9684',edge:'#3f6b59',op:.42,sp:.12}
 ]
 for(let j=0;j<3;j++){
  const L=layers[j],lp=phase(1.0+j*.36,2.35+j*.36)
  if(lp<=.01)continue
  c.save();c.globalAlpha=L.op*lp
  const mg=c.createLinearGradient(0,L.y-40,0,540)
  mg.addColorStop(0,L.col);mg.addColorStop(.55,L.col+'99');mg.addColorStop(1,L.col+'22')
  c.beginPath();c.moveTo(-20,560)
  for(let x=-20;x<=980;x+=12){
   const wy=L.y+(1-lp)*26+sin(x*.0085+j*1.9+time*L.sp)*L.amp+cos(x*.023+j)*11
   c.lineTo(x,wy)
  }
  c.lineTo(980,560);c.closePath();c.fillStyle=mg;c.fill()
  c.strokeStyle=L.edge+'77';c.lineWidth=2.2;c.stroke()
  c.restore()
 }
 // Rippling watercolor lake reflection glazes along bottom margin
 c.save();c.globalAlpha=.3*mtnP
 for(let w=0;w<10;w++){
  const wy=422+w*11.5,ww=220+rand(w*11)*360,wx=140+rand(w*7)*280+sin(time*1.0+w)*15
  box(wx,wy,ww,5.5,w%2?'#7aa8c488':'#ed9da068',3)
 }
 c.restore()
}
// Helper: Hand-shaped elongated watercolor flower petal painted with translucent layered wash + darker core
function waterPetal(x,y,len,wid,ang,col,edge,seed,alpha){
 local(x,y,ang,()=>{
  for(let k=0;k<3;k++){
   const sc=.88+k*.09
   c.save();c.globalAlpha=alpha*(k===2?.9:.65)
   c.beginPath()
   c.moveTo(0,0)
   c.bezierCurveTo(-wid*sc,-len*.35,-wid*1.15*sc,-len*.88,0,-len*sc)
   c.bezierCurveTo(wid*1.15*sc,-len*.88,wid*sc,-len*.35,0,0)
   c.closePath()
   c.fillStyle=col;c.fill()
   if(k===2){c.strokeStyle=edge;c.lineWidth=1.4;c.stroke()}
   c.restore()
  }
 })
}
// Beat 2-3: Three botanical watercolor florals blooming organically petal-by-petal on swaying stems!
const blooms=[
 {x:268,y:284,len:64,wid:24,c1:'#ed748a',c2:'#b53552',s:61,t0:1.65},
 {x:484,y:226,len:82,wid:30,c1:'#f29c5c',c2:'#bf5924',s:79,t0:2.15},
 {x:692,y:296,len:62,wid:24,c1:'#679ec9',c2:'#366894',s:97,t0:2.65}
]
for(let i=0;i<blooms.length;i++){
 const fl=blooms[i]
 const stemP=phase(fl.t0-.55,fl.t0+.5)
 const flB=phase(fl.t0,fl.t0+1.35)
 const sw=sin(time*1.45+i*1.5)*13
 if(stemP>.01){
  pen('M'+(fl.x-14)+' 548Q'+(fl.x-4+sw*.5)+' 414 '+(fl.x+sw)+' '+(fl.y+18),stemP,'#4f785c9e',3.4)
  const lfP=phase(fl.t0-.1,fl.t0+.85)
  if(lfP>.01){
   waterPetal(fl.x-8+sw*.42,432,68*lfP,20*lfP,-1.05+sw*.01,'#74ab87','#3f7354',fl.s+9,.34)
   waterPetal(fl.x-2+sw*.58,390,62*lfP,18*lfP,.95+sw*.01,'#87b880','#467844',fl.s+17,.34)
   if(p3>.05){
    c.save();c.globalAlpha=.48*p3
    path('M'+(fl.x-8+sw*.42)+' 432Q'+(fl.x-34+sw*.38)+' 418 '+(fl.x-62+sw*.34)+' 406','#2e4f3b',1.15)
    path('M'+(fl.x-2+sw*.58)+' 390Q'+(fl.x+24+sw*.58)+' 374 '+(fl.x+48+sw*.6)+' 358','#2e4f3b',1.15)
    c.restore()
   }
  }
 }
 if(flB>.01){
  // Outer translucent watercolor wash halo bleeding softly into wet paper behind petals
  wetBlob(fl.x+sw,fl.y,fl.len*.75*flB,fl.len*.68*flB,fl.c1,fl.c2,fl.s,.11,3)
  // Six hand-painted overlapping watercolor petals unfurling gracefully
  for(let p=0;p<6;p++){
   const a=p*pi/3+time*.06+i*.7
   waterPetal(fl.x+sw,fl.y,fl.len*flB,fl.wid*flB,a,fl.c1,fl.c2,fl.s+p*11,.28)
  }
  // Darker pigment pool & golden ochre stamens + fine botanical ink ink-lines at flower heart
  const stamP=phase(fl.t0+.7,fl.t0+1.5)
  if(stamP>.01){
   wetBlob(fl.x+sw,fl.y,15*stamP,15*stamP,fl.c2,fl.c2,fl.s+99,.25,2)
   for(let d=0;d<9;d++){
    const da=d*pi*2/9+time*.09
    const sx=fl.x+sw+cos(da)*15*stamP,sy=fl.y+sin(da)*15*stamP
    line(fl.x+sw,fl.y,sx,sy,'#6b4c2455',1)
    dot(sx,sy,2.9,'#d49022cc')
   }
  }
 }
}
// Beat 3: Loose translucent watercolor petals & wet pigment splatter droplets drifting on breeze
const driftP=phase(3.2,4.65)
many(36,(i,a,b)=>{
 const sx=(50+a*860+time*24*driftP)%960
 const sy=52+b*430+sin(time*1.4+i)*12
 const col=['#ed748a4e','#6ba7d152','#f2c46e5e','#74ab874c'][i%4]
 if(i<12&&driftP>.05){
  local(sx,sy,time*.75+i,()=>{
   c.globalAlpha=.62*driftP
   c.fillStyle=i%2?'#ed748a70':'#f29c5c70'
   c.beginPath();c.ellipse(0,0,11,5.2,0,0,pi*2);c.fill()
  })
 }else{
  dot(sx,sy,1.4+rand(i*7)*4.8,col)
 }
})
// Tactile cold-press cotton watercolor paper grain
noise(6400,'#7c674f18')
noise(3000,'#ffffff3c')
```

### K19 · Impasto

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Van Gogh-inspired Impasto Oil Painting — sculptural hog-bristle strokes building swirl-by-swirl into a glowing Starry Night
const p1=phase(0,1.95),p2=phase(1.85,3.75),p3=phase(3.65,5.15)
bg('#131e36')
// Subtle woven primed linen canvas texture
for(let x=0;x<960;x+=8)line(x,0,x,540,'#ffffff06',1)
for(let y=0;y<540;y+=8)line(0,y,960,y,'#0000000a',1)
// Sculptural impasto hog-bristle dab: underside paint-bed shadow + thick loaded pigment + bright specular ridge
function dab(x,y,ang,len,thick,col,hi,alpha=1){
 if(alpha<=.02)return
 local(x,y,ang,()=>{
  if(alpha<.99)c.globalAlpha=alpha
  box(-len*.5,-thick*.5+2.2,len,thick,'#0910205c',thick*.4)
  box(-len*.5,-thick*.5,len,thick,col,thick*.45)
  box(-len*.36,-thick*.32,len*.72,Math.max(1.8,thick*.26),hi,2)
 })
}
// Beat 1 -> 3: Swirling Starry Night cobalt, Prussian & turquoise sky strokes building progressively & churning smoothly
const skyCols=['#1d3a6b','#29538f','#3e76b5','#609ad0','#2f5082','#4a8ab0']
const skyHis=['#8ec7f588','#bce0ff77','#ffe28a66','#92e0d466']
const flowT=time*.58
for(let i=0;i<286;i++){
 const order=rand(i*19)
 const vis=clamp((time*.85-order*1.65)/.55)
 if(vis<=.02)continue
 const gx=(i%26)*38+rand(i*5)*22-8
 const gy=Math.floor(i/26)*33+rand(i*7)*18-4
 const dx1=gx-386,dy1=gy-166,d1=Math.hypot(dx1,dy1)+1
 const dx2=gx-752,dy2=gy-122,d2=Math.hypot(dx2,dy2)+1
 let ang=Math.atan2(dy1,dx1)+pi/2
 if(d2<174)ang=Math.atan2(dy2,dx2)+pi/2
 else if(d1>184)ang=sin(gx*.011+flowT)*.58
 const adv=sin(flowT*1.7+i*.35)*5.5
 const sx=gx+cos(ang)*adv,sy=gy+sin(ang)*adv
 const isGold=d2<134||(Math.abs(d1-96)<24&&p1>.35)
 const col=isGold?(i%2?'#e6a630':'#f7cf59'):skyCols[i%skyCols.length]
 const hi=isGold?'#fff6bdba':skyHis[i%skyHis.length]
 dab(sx,sy,ang+sin(time*1.1+i)*.06,(36+rand(i*11)*24)*vis,10+rand(i*13)*6,col,hi,vis)
}
// Radiant swirling crescent moon & glowing impasto star halos spinning steadily
const starNodes=[[752,122,46,.12],[386,166,24,.45],[558,94,18,.65],[226,110,20,.55],[648,196,15,.85]]
for(const [sx,sy,sr,t0] of starNodes){
 const sp=phase(t0,t0+1.15)
 if(sp<=.01)continue
 const glowPulse=1+.14*sin(time*2.9+sx)
 shade(sx,sy,sr*3.4*sp*glowPulse,'#ffe38055')
 for(let r=sr;r>10;r-=11){
  const n=Math.max(6,Math.floor(r*.4))
  for(let k=0;k<n;k++){
   const a=k*pi*2/n+time*(.45+sr*.004)
   dab(sx+cos(a)*r*sp,sy+sin(a)*r*sp,a+pi/2,20*sp,7.2,'#f7ca48','#fff8ccba',sp)
  }
 }
 dot(sx,sy,sr*.44*sp,'#fff7c8')
}
// Beat 2: Fiery ochre & vermilion sunset ridge impasto band sweeping left-to-right
const horP=phase(1.45,2.7)
if(horP>.01){
 for(let i=0;i<60;i++){
  if(i/60>horP)break
  const hx=i*17-12,hy=334+sin(hx*.012+time*.2)*16+rand(i*3)*14
  dab(hx,hy,sin(hx*.015)*.22,42,12,i%3?'#d96a28':'#f29f38','#ffe48c90')
 }
}
// Beat 2-3: Tucked alpine village cottages & iconic church steeple with glowing warm amber windows
const vilP=phase(2.0,3.2)
if(vilP>.01){
 c.save();c.globalAlpha=vilP
 path('M250 404Q460 326 690 362Q840 340 970 378V450H250Z','#192c4a')
 // Tall painted church steeple piercing moonlight
 path('M544 374L558 248L572 374Z','#274168')
 dab(558,312,-pi/2,64,11,'#3d6091','#a8cef277')
 const huts=[[422,360,38,28],[474,364,42,26],[590,362,40,28],[644,368,44,26],[702,362,38,28]]
 for(let h=0;h<huts.length;h++){
  const [hx,hy,hw,hh]=huts[h]
  box(hx,hy,hw,hh,'#1f3457',2)
  path('M'+(hx-6)+' '+hy+'L'+(hx+hw/2)+' '+(hy-18)+'L'+(hx+hw+6)+' '+hy+'Z','#122038')
  const flick=.78+.22*sin(time*5.4+h*2.1)
  const wLit=phase(2.35+h*.2,3.05+h*.2)
  if(wLit>.01){
   shade(hx+hw*.5,hy+hh*.5,30*wLit,'#ffcf6652')
   box(hx+7,hy+8,9,10,'rgba(255,222,114,'+(flick*wLit).toFixed(2)+')',1)
   box(hx+hw-16,hy+8,9,10,'rgba(255,208,92,'+(flick*wLit).toFixed(2)+')',1)
  }
 }
 c.restore()
}
// Beat 2-3: Rolling golden-amber wheatfield & deep emerald impasto hills surging in foreground
const fldP=phase(1.9,3.4)
if(fldP>.01){
 for(let i=0;i<176;i++){
  const rowFrac=Math.floor(i/22)/8
  if(rowFrac>fldP)continue
  const fx=(i%22)*46-12+rand(i*9)*20
  const fy=384+Math.floor(i/22)*22+rand(i*17)*10
  const waveA=sin(fx*.017+time*1.2)*.34-.1
  const col=fy<448?(i%3?'#c97e24':'#e8ad3a'):(i%3?'#234f42':'#387056')
  const hi=fy<448?'#ffe894aa':'#8ec98c80'
  dab(fx+sin(time*1.45+i*.2)*4.5,fy,waveA,46+rand(i*5)*22,12+rand(i*3)*5,col,hi,clamp((fldP-rowFrac)*4))
 }
}
// Beat 3 Climax: Iconic sculpted flame-like dark cypress rising majestically on left foreground!
const cypP=phase(3.05,4.45)
if(cypP>.01){
 local(154,552,sin(time*1.35)*.04,()=>{
  // Deep dark silhouette base behind strokes so flame-like cypress pops crisply against swirling sky
  const maxH=474*cypP
  path('M-64 0Q-72 '+(-maxH*.34)+' -46 '+(-maxH*.62)+'Q-22 '+(-maxH*.82)+' 6 '+(-maxH)+'Q26 '+(-maxH*.78)+' 48 '+(-maxH*.54)+'Q66 '+(-maxH*.28)+' 58 0Z','#09151a')
  const count=Math.floor(66*cypP)
  for(let i=0;i<count;i++){
   const f=i/65,cy=-f*468,w=(1-f*.84)*64+sin(f*18)*12
   const cx=sin(f*8.5+time*1.1)*18+(rand(i*13)-.5)*w
   dab(cx,cy,-pi/2+sin(f*7+time*.8)*.3,44*(1-f*.34),13,i%3?'#0e2124':'#1c3d35','#5a8f6f77')
  }
  // Golden moonlit impasto rim highlights along right edge of cypress flame
  if(p3>.1){
   for(let r=0;r<12;r++){
    const f=.12+r*.07,ry=-f*460,rx=28*(1-f*.7)+sin(f*8.5+time*1.1)*14
    dab(rx,ry,-pi/2+.22,26,5.5,'#7da88a88','#ffe69488',p3)
   }
  }
 })
}
// Beat 3 warm moonlight shimmer glaze sweeping across upper right sky through 6.0s
if(p3>.05)shade(752,122,270*p3,'#ffe89928')
```

### K20 · Paper cuts

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Multi-plane backlit layered paper-cutout shadowbox diorama: Golden Hour -> Twilight Dusk -> Lit Cabin Hearth & Fireflies
const p1=phase(0,1.9),p2=phase(2.0,4.0),p3=phase(3.8,5.4)
function mixHex(a,b,t0){
 const k=clamp(t0)
 const ra=parseInt(a.slice(1,3),16),ga=parseInt(a.slice(3,5),16),ba=parseInt(a.slice(5,7),16)
 const rb=parseInt(b.slice(1,3),16),gb=parseInt(b.slice(3,5),16),bb=parseInt(b.slice(5,7),16)
 const r=Math.round(ra+(rb-ra)*k),g=Math.round(ga+(gb-ga)*k),bl=Math.round(ba+(bb-ba)*k)
 return '#'+[r,g,bl].map(v=>v.toString(16).padStart(2,'0')).join('')
}
// Sky transitions smoothly: Golden Apricot (0-2s) -> Crimson-Violet Dusk (2-4s) -> Luminous Moonlit Twilight (4-6s)
const dusk1=phase(1.55,3.35),dusk2=phase(3.15,4.95)
const skyTop=mixHex(mixHex('#f7c78e','#944b72',dusk1),'#2a3a6b',dusk2)
const skyBot=mixHex(mixHex('#f49363','#e06f60',dusk1),'#7a5082',dusk2)
bg(grad(skyTop,skyBot,420))
const camS=1+.06*u
c.save()
c.translate(480,270);c.scale(camS,camS);c.translate(-480,-270)
// Beat 2-3 Punched-out pinhole stars sparkling softly through twilight cardstock sky
if(dusk2>.05){
 many(38,(i,a,b)=>{
  const tw=.48+.52*sin(time*3.2+i*1.7)
  dot(60+a*840,26+b*198,1.2+rand(i*5)*1.7,'rgba(255,246,214,'+(dusk2*tw*.9).toFixed(2)+')')
 })
}
// Beat 1-2 Setting paper-cut sun descending behind distant ridges
const sunY=144+dusk1*170
const sunAlpha=1-dusk2*.92
if(sunAlpha>.02){
 c.save();c.globalAlpha=sunAlpha
 shade(548,sunY,210,'#fff3c48c')
 c.save();c.shadowColor='#7a361a44';c.shadowBlur=18;c.shadowOffsetY=5
 dot(548,sunY,72,'#fff7dc')
 c.restore();c.restore()
}
// Beat 2-3 Crisp luminous paper-cut crescent moon rising cleanly on upper-left as dusk deepens
if(dusk2>.05){
 const moonY=186-dusk2*84
 local(276,moonY,0,()=>{
  c.globalAlpha=dusk2
  shade(0,0,128,'#fff5cc5c')
  c.save();c.shadowColor='#0b132b55';c.shadowBlur=14;c.shadowOffsetY=4
  c.fillStyle='#fff8de';c.beginPath();c.arc(0,0,38,0,pi*2);c.fill()
  c.restore()
  dot(15,-8,33,skyTop)
 })
}
// Scalloped paper-cut clouds drifting with gentle backlit paper-rim highlights
const cloudCol=mixHex(mixHex('#fff2d6','#f0a48e',dusk1),'#7d6b99',dusk2)
for(const [cx,cy,sc,sp] of [[218,128,.96,11],[716,148,.84,-9],[486,92,.66,6]]){
 local(cx+time*sp,cy,0,()=>{
  c.scale(sc,sc)
  c.save();c.shadowColor='#24132b3a';c.shadowBlur=14;c.shadowOffsetY=6
  path('M-112 22Q-118 -8 -84 -10Q-66 -44 -20 -34Q14 -56 54 -26Q96 -26 106 22Z',cloudCol)
  c.restore()
  path('M-112 22Q-118 -8 -84 -10Q-66 -44 -20 -34Q14 -56 54 -26Q96 -26 106 22','#ffffff88',1.6)
 })
}
// Beat 1-2 Paper-cut flock of birds gliding across golden-hour backlight
const birdAlpha=1-dusk2*.85
if(birdAlpha>.04){
 c.save();c.globalAlpha=birdAlpha
 for(let i=0;i<5;i++){
  const bx=(90+time*68+i*56)%1060-50,by=114+i*13+sin(time*2.2+i)*10
  local(bx,by,0,()=>{
   c.scale(1,.36+.64*cos(time*6+i))
   path('M-17 -6Q-5 -12 0 0Q5 -12 17 -6Q6 -4 0 4Q-6 -4 -17 -6Z','#3d2432')
  })
 }
 c.restore()
}
// Five staggered parallax paper-cut mountain strata shifting gracefully in palette with dusk
const dayCols=['#db7b62','#b35858','#684e75','#2c4e64','#142a3d']
const nightCols=['#6b5082','#4d4170','#343860','#1f3652','#112236']
const rimCols=['#f8c6afaa','#e5a49aaa','#b9a0cf99','#7ab1cc99','#568dab99']
for(let j=0;j<5;j++){
 const rise=phase(j*.24,1.35+j*.26)
 const baseY=214+j*56+(1-rise)*44
 const pan=time*(4+j*6.5)
 const col=mixHex(dayCols[j],nightCols[j],dusk2)
 let d='M-80 580',edge=''
 for(let x=-80;x<=1040;x+=12){
  const y=baseY+sin((x+pan)*.0072+j*1.7)*40+cos((x+pan)*.018+j*2.4)*14
  d+=' L'+x+' '+y
  edge+=(x===-80?'M':' L')+x+' '+y
 }
 c.save()
 c.shadowColor='#060e1c78';c.shadowBlur=22;c.shadowOffsetY=-8
 path(d+' L1040 580 Z',col)
 c.restore()
 path(edge,rimCols[j],1.7)
 // Layer 2: Cozy alpine paper-cut cabin perched on the mid-ridge whose hearth glows brightly in Beat 3!
 if(j===2){
  const cx=612-pan*.28,cy=baseY+sin((cx+pan)*.0072+j*1.7)*40+cos((cx+pan)*.018+j*2.4)*14+6
  local(cx,cy,0,()=>{
   if(p3>.05){
    for(let s=0;s<4;s++){
     const sf=(time*.45+s*.25)%1
     dot(28+sin(sf*7+s)*11,-70-sf*72,7+sf*10,'rgba(242,234,252,'+((1-sf)*.42*p3).toFixed(2)+')')
    }
   }
   c.save();c.shadowColor='#050c1866';c.shadowBlur=12;c.shadowOffsetY=-4
   box(18,-68,14,30,col,1)
   path('M-48 4V-40H48V4Z',col)
   path('M-64 -36L0 -80L64 -36Z',col)
   c.restore()
   const lit=phase(3.05,4.15)
   if(lit>.01){
    const flick=.86+.14*sin(time*7.5)
    shade(0,-18,118*lit*flick,'#ffd2706e')
    box(-30,-28,22,22,'rgba(255,234,148,'+(lit*flick).toFixed(2)+')',2)
    box(8,-28,22,22,'rgba(255,234,148,'+(lit*flick).toFixed(2)+')',2)
    line(-19,-28,-19,-6,col,2.2);line(-30,-17,-8,-17,col,2.2)
    line(19,-28,19,-6,col,2.2);line(8,-17,30,-17,col,2.2)
   }
  })
 }
 // Layer 3: Silhouette paper-cut conifer pine forest along the ridge
 if(j===3){
  for(let i=0;i<13;i++){
   const tx=44+i*84-pan*.45
   const ty=baseY+sin((tx+pan)*.0072+j*1.7)*40+cos((tx+pan)*.018+j*2.4)*14+10
   local(tx,ty,0,()=>{
    path('M-20 16L0 -56L20 16Z',col);path('M-14 -14L0 -74L14 -14Z',col)
   })
  }
 }
}
// Beat 3 Climax: Glowing warm paper-cut lanterns & luminous golden fireflies drifting upward across foreground valley!
if(p3>.02){
 // Five rising warm backlit paper lanterns floating gently skyward
 for(let l=0;l<5;l++){
  const lx=220+l*135+sin(time*1.3+l*1.8)*22
  const ly=468-p3*(120+l*24)-sin(time*.9+l)*14
  const gl=.8+.2*sin(time*4.5+l)
  shade(lx,ly,44*p3*gl,'#ffcf6b58')
  local(lx,ly,sin(time*2+l)*.08,()=>{
   c.globalAlpha=p3
   box(-9,-13,18,24,'#ffdf85',5);box(-6,-8,12,14,'#fff8d6',3)
   line(-5,11,5,11,'#6e3b18',2)
  })
 }
 // Twenty-six weaving golden fireflies sparkling across foreground pines
 many(26,(i,a,b)=>{
  const fx=54+a*852+sin(time*1.6+i*2.1)*30
  const fy=494-b*264-p3*58+cos(time*1.9+i*1.7)*18
  const pulse=.38+.62*Math.abs(sin(time*3.6+i*1.9))
  const alpha=p3*pulse
  shade(fx,fy,18*alpha,'#ffe27a75')
  dot(fx,fy,2.5+rand(i*7)*1.9,'rgba(255,248,198,'+alpha.toFixed(2)+')')
 })
}
c.restore()
// Foreground deep paper-cut shadowbox proscenium frame with carved silhouette arch corners
c.save();c.shadowColor='#040a1496';c.shadowBlur=28;c.shadowOffsetY=5
path('M-20 -20H252Q108 30 56 146Q24 222 -20 268Z','#0a1624')
path('M980 -20H708Q852 30 904 146Q936 222 980 268Z','#0a1624')
path('M-20 560H180Q90 510 38 430L-20 390Z','#0a1624')
path('M980 560H780Q870 510 922 430L980 390Z','#0a1624')
c.restore()
noise(2800,'#fff3db14')
```
