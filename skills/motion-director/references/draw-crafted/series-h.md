# Cutroom drawings · series-h

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### H1 · Biennale Yellow

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H1 · Biennale Yellow — Faithful Swiss Art-Biennale Editorial Monograph
// Strictly 3 tones: warm parchment paper (#F2E9D2), solar yellow (#F6C23E), indigo ink (#1D2A68)
const paperCol='#f2e9d2',sunCol='#f6c23e',inkCol='#1d2a68'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eo=x=>{const k=clamp01(x);return 1-(1-k)*(1-k)*(1-k)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const out=(a,b)=>eo((time-a)/(b-a))

// Gentle 3-act editorial camera glide: starts slightly closer on rising solar astrolabe, glides smoothly to full poster
const camOut=seg(1.0,3.2)
const camSettle=seg(4.0,5.9)
const camScale=1.12-.12*camOut-.018*sin(camSettle*pi)
const camX=62*(1-camOut)-10*sin(camSettle*pi)
const camY=-14*(1-camOut)

bg(paperCol)
// Subtle paper light warmth drift across the whole sheet (solar meridian light)
const lightDrift=c.createRadialGradient(720-120*seg(2.2,5.8),235+30*sin(u*pi),30,660,250,620)
lightDrift.addColorStop(0,'rgba(246,194,62,0.16)')
lightDrift.addColorStop(.55,'rgba(246,194,62,0.04)')
lightDrift.addColorStop(1,'rgba(242,233,210,0)')
box(0,0,960,540,lightDrift)

// Deterministic fine parchment speckles (#8C7A55 and #FFFAF0, cached-feel uniform distribution)
for(let i=0;i<2200;i++){
 const px=rand(i*3.1+1)*960,py=rand(i*7.3+19)*540
 const sz=1+rand(i*11.7)*1.4
 const al=.045+rand(i*5.9)*.05
 c.fillStyle=i%2?`rgba(140,122,85,${al.toFixed(3)})`:`rgba(255,250,240,${al.toFixed(3)})`
 c.fillRect(px,py,sz,sz)
}

c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-480-camX,-270-camY)

// Helper: draw line segment partially from both ends inward
const drawBidirectional=(x1,y1,x2,y2,p,w=1.1)=>{
 if(p<=0)return
 const mx=(x1+x2)/2,my=(y1+y2)/2
 const k=clamp01(p)
 line(x1,y1,x1+(mx-x1)*k,y1+(my-y1)*k,inkCol,w)
 line(x2,y2,x2+(mx-x2)*k,y2+(my-y2)*k,inkCol,w)
}

// 1. Solar Disc & Concentric Astrolabe Dial centered at (690, 235) (half of 1380,470)
const sunRise=out(.25,1.85)
const sunY=235+145*(1-sunRise)
const sunX=690
const haloPulse=1+.08*sin(time*1.35)+.14*seg(3.6,5.8)
const haloAlpha=clamp01(out(.3,1.7))*(.88+.12*sin(time*1.6))

c.save()
c.beginPath();c.rect(32,74,896,392);c.clip()

// Soft solar yellow radial halo (single accent color only)
if(haloAlpha>0){
 const hr=268*haloPulse
 const hg=c.createRadialGradient(sunX,sunY,10,sunX,sunY,hr)
 hg.addColorStop(0,`rgba(246,194,62,${haloAlpha.toFixed(3)})`)
 hg.addColorStop(.38,`rgba(246,194,62,${(haloAlpha*.92).toFixed(3)})`)
 hg.addColorStop(.7,`rgba(246,214,120,${(haloAlpha*.36).toFixed(3)})`)
 hg.addColorStop(1,'rgba(246,214,120,0)')
 dot(sunX,sunY,hr,hg)
}

// Warm sun disc rising into frame
if(sunRise>0){
 dot(sunX,sunY,125,sunCol)
 // Subtle internal solar latitude arcs (indigo hairlines, very low opacity)
 const latP=seg(2.1,3.5)
 if(latP>0){
  c.save()
  c.beginPath();c.arc(sunX,sunY,125,0,pi*2);c.clip()
  c.globalAlpha=.18*latP
  for(let k=-2;k<=2;k++){
   const yy=sunY+k*34
   line(sunX-130,yy,sunX+130,yy,inkCol,.8)
  }
  // Sweeping sunlit meridian crescent during Act 3
  const sweepA=-pi*.65+seg(3.4,5.9)*pi*1.3
  c.globalAlpha=.24*seg(3.2,4.4)
  c.beginPath();c.ellipse(sunX,sunY,Math.abs(cos(sweepA))*125,125,0,0,pi*2)
  c.strokeStyle=inkCol;c.lineWidth=1;c.stroke()
  c.restore()
 }
}

// Three concentric indigo rings drawing their arcs across Act 1 -> Act 2
const ringP1=seg(.5,1.9),ringP2=seg(.9,2.4),ringP3=seg(1.3,2.8)
const drawArcRing=(r,p,alpha,w,startA)=>{
 if(p<=0)return
 c.save();c.globalAlpha=alpha
 ring(sunX,sunY,r,inkCol,w,startA,startA+pi*2*p)
 c.restore()
}
drawArcRing(125,ringP1,.92,1.1,-pi/2)
drawArcRing(165,ringP2,.48,.9,0)
drawArcRing(205,ringP3,.52,.9,pi/2)

// 120-tick precision exhibition dial rotating smoothly (+ degree vernier sweep in Act 2-3)
const tickP=seg(1.5,3.1)
const dialRot=(time*.055)+seg(3.5,5.9)*.18
if(tickP>0){
 c.save()
 c.translate(sunX,sunY);c.rotate(dialRot)
 const count=Math.floor(120*tickP)
 for(let i=0;i<count;i++){
  const ang=i*(pi*2/120)-pi/2
  const major=i%5===0,cardinal=i%30===0
  const r0=205,r1=cardinal?220:major?216:210.5
  c.globalAlpha=cardinal?.95:major?.85:.55
  line(cos(ang)*r0,sin(ang)*r0,cos(ang)*r1,sin(ang)*r1,inkCol,cardinal?1.35:.95)
 }
 // Delicate solar azimuth hand sweeping through Act 2 & Act 3
 const handA=-.85+seg(2.0,5.8)*1.75
 c.globalAlpha=.88*seg(1.9,2.7)
 line(cos(handA)*125,sin(handA)*125,cos(handA)*205,sin(handA)*205,inkCol,1.1)
 dot(cos(handA)*165,sin(handA)*165,3.2,inkCol)
 dot(cos(handA)*205,sin(handA)*205,2.4,paperCol)
 ring(cos(handA)*205,sin(handA)*205,4.2,inkCol,.9)
 c.restore()
}

// Small Swiss exhibition plate marker above title (Act 2 reveal)
const tagP=seg(2.1,3.1)
if(tagP>0){
 c.save();c.globalAlpha=tagP
 c.textAlign='left';c.fillStyle=inkCol;c.font='400 11.5px Georgia,"Times New Roman",serif'
 const drawSpaced=(str,x,y,sp)=>{
  let cx=x
  for(const ch of str){c.fillText(ch,cx,y);cx+=c.measureText(ch).width+sp}
 }
 drawSpaced('VENICE · GIARDINI PAVILION IV',52,138+(1-tagP)*8,2.6)
 line(52,150,52+188*tagP,150,inkCol,.9)
 c.restore()
}

// 2. Commanding Two-Line Serif Display Headline on Left (strictly never touching dial at x=474)
const drawTrackedSerif=(str,x,y,size,italic,tracking,alpha)=>{
 if(alpha<=0)return
 c.save()
 c.globalAlpha=alpha
 c.fillStyle=inkCol
 c.textAlign='left'
 c.font=(italic?'italic ':'')+'400 '+size+'px Georgia,"Times New Roman","Songti SC",serif'
 let cx=x
 for(const ch of str){
  c.fillText(ch,cx,y)
  cx+=c.measureText(ch).width+tracking
 }
 c.restore()
}
const h1P=out(1.05,2.45)
const h2P=out(1.45,2.9)
drawTrackedSerif('Biennale',50,274+(1-h1P)*20,104,false,10*(1-h1P)-2.2,h1P)
drawTrackedSerif('Yellow',50,378+(1-h2P)*20,104,true,10*(1-h2P)-2.2,h2P)

// Subtle Act 3 editorial deck & exhibition dates tucked cleanly beneath Yellow
const deckP=seg(3.2,4.3)
if(deckP>0){
 c.save();c.globalAlpha=deckP*.88
 c.textAlign='left';c.fillStyle=inkCol
 c.font='italic 400 16px Georgia,"Songti SC",serif'
 c.fillText('Solar Meridian & Architecture of Light',52,424+(1-deckP)*10)
 // Subtle horizontal accent bar in sunCol + indigo hairline
 box(52,438,44*deckP,3,sunCol)
 line(104,439.5,104+260*deckP,439.5,inkCol,.8)
 c.restore()
}

// Fine editorial annotation on far right below dial during Act 3
const noteP=seg(3.5,4.5)
if(noteP>0){
 c.save();c.globalAlpha=noteP*.82
 c.textAlign='right';c.fillStyle=inkCol
 c.font='400 10.5px Georgia,serif'
 const degVal=(Math.round((time*18+42)%360)).toString().padStart(3,'0')
 c.fillText('AZIMUTH '+degVal+'°  ·  SOLSTICE PLATE',908,446)
 c.restore()
}
c.restore()

// 3. Outer Indigo Architectural Border (32,32,896,476) & Two Horizontal Hairlines (y=74, y=466)
const fP=seg(0,.95)
drawBidirectional(32,32,928,32,fP,1.15)
drawBidirectional(32,508,928,508,fP,1.15)
drawBidirectional(32,32,32,508,fP,1.15)
drawBidirectional(928,32,928,508,fP,1.15)
const rP=seg(.35,1.25)
drawBidirectional(32,74,928,74,rP,1.0)
drawBidirectional(32,466,928,466,rP,1.0)

// Corner Swiss registration ticks
if(fP>.5){
 const cp=(fP-.5)*2
 c.save();c.globalAlpha=.7*cp
 for(const [rx,ry] of [[32,32],[928,32],[32,508],[928,508]]){
  line(rx-6,ry,rx+6,ry,inkCol,.85);line(rx,ry-6,rx,ry+6,inkCol,.85)
 }
 c.restore()
}

// 4. Masthead Header & Chinese Editorial Footer (fade in smoothly across Act 2)
const hfP=seg(1.9,3.0)
if(hfP>0){
 c.save();c.globalAlpha=hfP
 c.fillStyle=inkCol
 c.textAlign='left';c.font='400 12.5px Georgia,"Times New Roman",serif'
 const drawHead=(str,x,y,sp)=>{let cx=x;for(const ch of str){c.fillText(ch,cx,y);cx+=c.measureText(ch).width+sp}}
 drawHead('THE TWELFTH BIENNALE · EDITORIAL SERIES',52,58,2.8)
 c.textAlign='right';c.font='400 13px Georgia,"Times New Roman",serif'
 c.fillText('N° 01',908,58)
 // Footer Chinese & edition colophon
 c.textAlign='left';c.font='400 16.5px "Songti SC","Noto Serif SC",Georgia,serif'
 c.fillText('@{t1}',52,492)
 c.textAlign='right';c.font='400 13px Georgia,"Times New Roman",serif'
 c.fillText('EDITION 01  ·  OCT — NOV 2026',908,492)
 c.restore()
}

c.restore()
c.textAlign='center'
```

### H2 · BlockFrame

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H2 · BlockFrame — Neo-Brutalist Editorial Annual & Modular Poster Grid
const dk='#14161e',paperCol='#faf4e8',yel='#ffd43b',pink='#ff7eb6',mint='#5ce1a6',cob='#4f82ff',coral='#ff6b4a'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eBack=x=>{const k=clamp01(x),c1=1.70158,c3=c1+1;return 1+c3*Math.pow(k-1,3)+c1*Math.pow(k-1,2)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const pop=(a,b)=>eBack((time-a)/(b-a))

// Off-white warm studio paper with tactile speckle + crisp technical dot grid
bg(paperCol)
for(let i=0;i<900;i++){
 c.fillStyle=i%2?'rgba(20,22,30,0.03)':'rgba(255,255,255,0.22)'
 c.fillRect(rand(i*5)*960,rand(i*9+7)*540,1.6,1.6)
}
for(let x=24;x<960;x+=32)for(let y=24;y<540;y+=32)dot(x,y,1.35,'rgba(20,22,30,0.16)')

// Neo-brutalist card with crisp thick black border & solid offset hard shadow
const brutalCard=(x,y,w,h,fill,sh=9,lw=4)=>{
 box(x+sh,y+sh,w,h,dk,4)
 box(x,y,w,h,fill,4)
 c.strokeStyle=dk;c.lineWidth=lw;c.beginPath();c.roundRect(x,y,w,h,4);c.stroke()
}

// Act 2 kinetic module swap: bottom-right two cards swap positions with snappy brutalist arc between 2.35s and 3.55s
const swapP=seg(2.35,3.55)
const swapArc=sin(swapP*pi)
// Act 3 tactile stamp punch on main badge & ticker surge
const stampP=pop(3.75,4.45)

// 1. Top Ticker Header Bar (0.05s - 0.85s)
const pHead=pop(.05,.82)
c.save()
c.translate(0,(1-pHead)*-72)
brutalCard(38,24,884,54,'#ffffff',7,4)
// Scrolling industrial diagonal hazard ticker inside left pill
c.save()
c.beginPath();c.roundRect(50,34,156,34,4);c.clip()
box(50,34,156,34,yel)
const stripeOff=(time*52)%24
c.fillStyle=dk
for(let sx=30-stripeOff;sx<226;sx+=24){
 c.beginPath();c.moveTo(sx,34);c.lineTo(sx+11,34);c.lineTo(sx-3,68);c.lineTo(sx-14,68);c.closePath();c.fill()
}
box(66,40,124,22,'#ffffff',2)
c.strokeStyle=dk;c.lineWidth=2.5;c.strokeRect(66,40,124,22)
text('ISSUE NO. 04',128,55,11.5,dk,'Menlo',900)
c.restore()
c.strokeStyle=dk;c.lineWidth=3;c.strokeRect(50,34,156,34)

// Scrolling marquee editorial headline in middle of top bar
c.save()
c.beginPath();c.rect(222,28,504,46);c.clip()
const marq='TOKYO PRINT ANNUAL 2026  ★  TYPE · SOUND · SPACE  ★  OPEN ARCHIVE  ★  '
c.textAlign='left';c.fillStyle=dk;c.font='900 15px "Menlo"'
const mw=c.measureText(marq).width
const mx=222-((time*78)%mw)
c.fillText(marq,mx,56);c.fillText(marq,mx+mw,56)
c.restore()

// Right candy-pink live status button
brutalCard(742,34,166,34,pink,4,3)
const blink=Math.floor(time*3)%2===0
dot(764,51,5.5,blink?yel:'#ffffff');ring(764,51,5.5,dk,2.2)
text('VOL. 2026',836,56,12.5,dk,'Menlo',900)
c.restore()

// 2. Left Hero Candy-Yellow Poster Card (0.3s - 1.25s)
const pHero=pop(.3,1.25)
const heroLift=sin(seg(3.8,5.8)*pi)*-4
c.save()
c.translate(38,100+(1-pHero)*48+heroLift)
c.globalAlpha=clamp01(pHero*1.4)
brutalCard(0,0,468,396,yel,10,4.5)

// Internal top utility row inside yellow card
box(24,22,92,30,dk,3)
text('01 / LEAD',70,42,11.5,yel,'Menlo',800)
// Candy swatch strip pulsing with active index across 0-6s
const swatches=[pink,mint,cob,coral,'#ffffff']
const activeSw=Math.floor(time*1.3)%5
swatches.forEach((sc,i)=>{
 const sy=i===activeSw?18:24
 box(296+i*30,sy,22,22,sc,3)
 c.strokeStyle=dk;c.lineWidth=2.5;c.strokeRect(296+i*30,sy,22,22)
})
line(24,68,444,68,dk,3)

// Bold stacked display typography with staggered mask reveal
const w1=seg(.55,1.35),w2=seg(.95,1.8)
c.save();c.beginPath();c.rect(20,76,430,210);c.clip()
c.textAlign='left';c.fillStyle=dk
c.font='900 94px "Helvetica Neue"'
c.fillText('FORM',22,166+(1-w1)*74)
// Hard-offset white shadow behind second word for tactile print punch
c.fillStyle='#ffffff';c.fillText('PLAY.',28,262+(1-w2)*74)
c.fillStyle=dk;c.fillText('PLAY.',22,256+(1-w2)*74)
c.restore()

// Editorial bilingual deck
const deckP=seg(1.45,2.25)
c.globalAlpha*=clamp01(deckP)
c.textAlign='left';c.fillStyle=dk;c.font='800 16px "PingFang SC"'
c.fillText('@{t1} · @{t2}',24,302)
c.font='700 12px "Menlo"';c.fillText('CURATED EXHIBITION  ·  SHIBUYA HALL B',24,326)
c.globalAlpha=1

// Interactive tactile pill button that visibly depresses during Act 2 -> Act 3
const press=sin(seg(2.7,3.3)*pi)*.7+sin(seg(4.7,5.3)*pi)*.7
const px=24,py=344
box(px+6,py+6,184,34,dk,17)
box(px+press*4,py+press*4,184,34,'#ffffff',17)
c.strokeStyle=dk;c.lineWidth=3.2
c.beginPath();c.roundRect(px+press*4,py+press*4,184,34,17);c.stroke()
c.textAlign='center';text('READ SPREAD  ->',px+92+press*4,py+22+press*4,12.5,dk,'Menlo',900)

// Mini equalizer bars ticking on bottom-right of hero card
for(let b=0;b<6;b++){
 const bh=8+24*(.5+.5*sin(time*4.5+b*1.1))
 box(334+b*18,378-bh,11,bh,b%2?dk:coral,2)
 c.strokeStyle=dk;c.lineWidth=2;c.strokeRect(334+b*18,378-bh,11,bh)
}
c.restore()

// 3. Top-Right Candy-Pink Feature Card (0.65s - 1.55s) with Rotating Brutalist Star & Act 2 Color Flash
const pPink=pop(.65,1.55)
const pinkTint=seg(2.1,2.6)*(1-seg(3.6,4.2))
c.save()
c.translate(530,100+(1-pPink)*42)
brutalCard(0,0,392,184,pink,9,4.5)
// Inner grid halftone stripe on right half
for(let gx=214;gx<378;gx+=14)for(let gy=18;gy<168;gy+=14)dot(gx,gy,1.9,'rgba(20,22,30,0.2)')
c.textAlign='left';c.fillStyle=dk;c.font='900 12.5px "Menlo"';c.fillText('02 / EXHIBITION',22,34)
line(22,46,196,46,dk,2.8)
c.font='900 38px "Helvetica Neue"';c.fillText('PRINT',22,94);c.fillText('LOUD!',22,136)
// Dynamic counter pill
box(22,148,136,24,dk,3)
const frameCount=Math.floor(120+time*24)
c.textAlign='center';text('PLATES  #'+frameCount,90,164,11,'#ffffff','Menlo',800)

// Rotating 10-point spiky brutalist star emblem with hard black shadow
const starRot=time*.9+swapP*pi*.5
local(304,96,0,()=>{
 c.save();c.translate(6,6)
 c.beginPath()
 for(let i=0;i<20;i++){const a=starRot+i*pi/10,r=i%2?56:28;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
 c.closePath();c.fillStyle=dk;c.fill();c.restore()
 c.beginPath()
 for(let i=0;i<20;i++){const a=starRot+i*pi/10,r=i%2?56:28;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
 c.closePath();c.fillStyle=pinkTint>.5?mint:yel;c.fill();c.strokeStyle=dk;c.lineWidth=3.8;c.stroke()
 dot(0,0,15,'#ffffff');ring(0,0,15,dk,3)
 dot(0,0,5,dk)
})
c.restore()

// 4. Bottom-Right Pair of Swapping Modular Cards (Mint "03" & Cobalt Checkerboard)
const pMint=pop(1.0,1.85),pCob=pop(1.3,2.15)
const xLeft=530,xRight=738
const mintX=xLeft+(xRight-xLeft)*swapP,mintY=308-swapArc*26+(1-pMint)*44
const cobX=xRight-(xRight-xLeft)*swapP,cobY=308+swapArc*18+(1-pCob)*44

// Mint Card (03 / MODULAR)
c.save()
c.translate(mintX,mintY)
brutalCard(0,0,184,188,mint,8,4.2)
box(16,16,58,24,dk,3);text('MOD A',45,32,10.5,mint,'Menlo',800)
const numScale=1+.08*sin(time*2.6)
local(92,102,0,()=>{
 c.scale(numScale,numScale)
 text('03',4,22,74,'#ffffff','Helvetica Neue',900)
 text('03',0,18,74,dk,'Helvetica Neue',900)
})
line(16,144,168,144,dk,2.5)
text('GRID UNITS',92,168,12,dk,'Menlo',900)
c.restore()

// Cobalt Card (Kinetic Checkerboard + Coral Accent)
c.save()
c.translate(cobX,cobY)
brutalCard(0,0,184,188,cob,8,4.2)
const phaseShift=Math.floor(time*2.2)%2
for(let r=0;r<3;r++)for(let k=0;k<3;k++){
 const cx=29+k*42,cy=22+r*38
 const col=((r+k+phaseShift)%2)?'#ffffff':(r===1&&k===1?coral:yel)
 box(cx,cy,34,30,col,3)
 c.strokeStyle=dk;c.lineWidth=2.8;c.strokeRect(cx,cy,34,30)
}
box(24,146,136,26,dk,3)
text('POSTER LAB',92,163,11.5,'#ffffff','Menlo',900)
c.restore()

// 5. Act 3 Tactile Tilted Coral "NEW PRINT!" Editorial Sticker Stamp landing cleanly on upper-right edge of hero card
if(stampP>.01){
 const sc=1.55-.55*clamp01(stampP)
 local(462,118,-.16+.05*sin(time*2.4),()=>{
  c.scale(sc,sc);c.globalAlpha=clamp01(stampP*1.6)
  box(-68+5,-22+5,136,44,dk,22)
  box(-68,-22,136,44,coral,22)
  c.strokeStyle=dk;c.lineWidth=3.5;c.beginPath();c.roundRect(-68,-22,136,44,22);c.stroke()
  text('NEW PRINT!',0,5,14.5,'#ffffff','Menlo',900)
 })
}
c.globalAlpha=1;c.textAlign='center'
```

### H3 · Blue Professional

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H3 · Blue Professional — Parchment & Cobalt Global Executive Report Spread
const paperCol='#f4efe3',cob='#1944a8',cobDeep='#102b6e',cobMid='#3464cc',dk='#132245',gold='#f4be3c',mute='#5e6f94'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))

// Warm archival parchment sheet with subtle paper grain
bg(paperCol)
for(let i=0;i<1400;i++){
 c.fillStyle=i%2?'rgba(25,68,168,0.028)':'rgba(255,252,245,0.22)'
 c.fillRect(rand(i*4.1)*960,rand(i*8.7+3)*540,1.4,1.4)
}
// Whisper-fine architectural vertical register lines on parchment field
for(let x=364;x<=912;x+=137)line(x,0,x,540,'rgba(25,68,168,0.065)',1)

// 1. Left Cobalt Architectural Pillar (slides open smoothly in Act 1, subtly narrows/breathes in Act 2-3)
const pilIn=seg(0,.95)
const pilW=308*pilIn-14*seg(2.4,3.6)
box(0,0,pilW,540,cob)
// Deep cobalt edge bevel shadow casting onto parchment
const shG=c.createLinearGradient(pilW,0,pilW+22,0)
shG.addColorStop(0,'rgba(16,43,110,0.22)');shG.addColorStop(1,'rgba(16,43,110,0)')
box(pilW,0,22,540,shG)

c.save()
c.beginPath();c.rect(0,0,pilW,540);c.clip()
// Architectural interior hairlines & faint geometric blueprint grid
line(36,0,36,540,'rgba(255,255,255,0.16)',1)
line(pilW-28,0,pilW-28,540,'rgba(255,255,255,0.16)',1)
line(0,84,pilW,84,'rgba(255,255,255,0.18)',1)
line(0,418,pilW,418,'rgba(255,255,255,0.18)',1)

// Top report masthead inside pillar
c.textAlign='left';c.fillStyle='#ffffff';c.font='700 12px "Menlo"'
c.fillText('ANNUAL REPORT · 2026',48,52)
c.fillStyle='rgba(219,231,255,0.75)';c.font='600 10.5px "Menlo"'
c.fillText('GLOBAL ENERGY BRIEF',48,69)

// Monumental translucent chapter numeral shifting gently with chapter focus
const chIdx=time<2.0?0:time<4.1?1:2
c.fillStyle='rgba(255,255,255,0.13)';c.font='800 174px "Helvetica Neue"'
c.fillText('0'+(chIdx+1),34,230)

// Interactive table of contents with active golden indicator sliding across chapters (Act 1 -> Act 2 -> Act 3)
const chapters=[
 ['01','GRID CAPACITY'],
 ['02','CLEAN STORAGE'],
 ['03','CAPITAL INDEX'],
 ['04','2030 OUTLOOK']
]
const activeRow=seg(1.4,2.2)+seg(3.6,4.5)+seg(4.8,5.7)
const barY=264+activeRow*32
box(36,barY-16,pilW-64,26,'rgba(255,255,255,0.16)',3)
box(36,barY-16,4,26,gold)
chapters.forEach(([num,lbl],i)=>{
 const f=seg(.2+i*.16,.85+i*.16)
 c.globalAlpha=f
 const isAct=Math.abs(activeRow-i)<.5
 c.fillStyle=isAct?gold:'rgba(219,231,255,0.78)';c.font='700 11.5px "Menlo"'
 c.fillText(num,48,268+i*32)
 c.fillStyle=isAct?'#ffffff':'rgba(219,231,255,0.82)';c.font=(isAct?'700':'600')+' 11.5px "Menlo"'
 c.fillText(lbl,78,268+i*32)
})
c.globalAlpha=1

// Bottom-left radial telemetry gauge inside pillar filling smoothly through 5.8s
const gCx=94,gCy=478
ring(gCx,gCy,29,'rgba(255,255,255,0.22)',4)
const gaugeFill=seg(.5,5.8)
const gaugeArc=pi*1.65*gaugeFill
ring(gCx,gCy,29,gold,4,-pi/2,-pi/2+gaugeArc)
ring(gCx,gCy,18,'rgba(255,255,255,0.18)',1)
const ptrA=-pi/2+gaugeArc
dot(gCx+cos(ptrA)*29,gCy+sin(ptrA)*29,4,'#ffffff')
c.textAlign='center';text(Math.round(54+40*gaugeFill)+'%',gCx,gCy+4,12,'#ffffff','Menlo',800)
c.textAlign='left';c.fillStyle='rgba(219,231,255,0.85)';c.font='700 10.5px "Menlo"'
c.fillText('TRANSITION',138,468);c.fillText('SCORE',138,484)
c.fillStyle=gold;c.font='800 11px "Menlo"';c.fillText('TIER AAA',138,500)
c.restore()

// 2. Right Parchment Editorial Area (x = 348 .. 918)
const rx=348,rw=568
const headP=seg(.25,1.2)
// Top rule & eyebrow
line(rx,56,rx+rw*headP,56,cob,1.6)
c.textAlign='left';c.globalAlpha=headP
c.fillStyle=cob;c.font='700 12px "Menlo"';c.fillText('STRATEGY MONOGRAPH  //  SECTION 03',rx,42)
c.textAlign='right';c.fillStyle=mute;c.font='700 11.5px "Menlo"';c.fillText('EDITION IV  ·  Q4 2026',rx+rw,42)

// Geometric Sans Headline (Space Grotesk feel) + Crisp Chinese deck
c.textAlign='left'
c.save();c.beginPath();c.rect(rx-4,66,rw+8,118);c.clip()
c.fillStyle=dk;c.font='800 50px "Helvetica Neue"'
c.fillText('Global Grid Shift',rx,124+(1-headP)*34)
c.fillStyle=cob;c.font='800 26px "PingFang SC"'
c.fillText('@{t1}',rx,164+(1-headP)*28)
c.restore()
c.globalAlpha=1

// 3. Mid-Section Data Narrative: Horizontal Metric Bars (Act 1-2) + Quarterly Trend Chart (Act 2-3)
const splitP=seg(2.2,3.3) // Smoothly widens right-side trend panel as Act 2 unfolds
const leftPaneW=rw-(238*splitP)

// Panel A: Precision Horizontal Bar Metrics
const metrics=[
 ['SOLAR STORAGE',.74,'+74%',cobMid],
 ['GRID FLEXIBILITY',.88,'+88%',cob],
 ['CLEAN DISPATCH',.95,'+95%',cobDeep]
]
metrics.forEach(([lbl,ratio,val,col],i)=>{
 const bp=seg(.75+i*.28,1.95+i*.28)
 const y=214+i*56
 const barW=Math.max(120,leftPaneW-74)
 c.textAlign='left';c.fillStyle=mute;c.font='700 11px "Menlo"'
 c.fillText(lbl,rx,y-9)
 // Subtle track with measurement ticks
 box(rx,y,barW,16,'#e3e7f0',3)
 for(let t=1;t<=4;t++)line(rx+barW*t/5,y,rx+barW*t/5,y+16,'#f4efe3',1)
 // Growing cobalt bar with bright highlight edge
 const fillW=barW*ratio*bp
 box(rx,y,fillW,16,col,3)
 if(fillW>6)box(rx+fillW-3,y,3,16,gold,1)
 // Animated readout value
 c.textAlign='right';c.fillStyle=col;c.font='800 14px "Menlo"'
 c.fillText('+'+Math.round(ratio*100*bp)+'%',rx+leftPaneW-4,y+13)
})

// Panel B: Emerging Quarterly Trend Chart Card (appears smoothly in Act 2: 2.2s - 3.6s)
if(splitP>.02){
 const cx=rx+leftPaneW+20,cy=194,cw=218,ch=174
 c.save()
 c.globalAlpha=splitP
 c.translate((1-splitP)*28,0)
 box(cx,cy,cw,ch,'#ffffff',4)
 frameBox(cx,cy,cw,ch,'rgba(25,68,168,0.28)',1.2)
 box(cx,cy,cw,26,cob,3)
 c.textAlign='left';c.fillStyle='#ffffff';c.font='700 10.5px "Menlo"'
 c.fillText('QUARTERLY INDEX',cx+12,cy+17)
 // Grid lines inside chart
 for(let r=0;r<4;r++)line(cx+14,cy+52+r*28,cx+cw-14,cy+52+r*28,'#e7ecf5',1)
 // Trend polyline drawing progressively across Act 2 & Act 3
 const pts=[[0,.78],[.2,.66],[.4,.71],[.6,.44],[.8,.32],[1,.15]]
 const drawProg=seg(2.5,4.5)
 const plotX=k=>cx+18+k*(cw-36),plotY=v=>cy+44+v*106
 // Soft area fill under curve
 if(drawProg>0){
  const maxSeg=drawProg*(pts.length-1)
  const full=Math.floor(maxSeg),frac=maxSeg-full
  const lastX=full>=pts.length-1?plotX(1):plotX(pts[full][0]+(pts[full+1][0]-pts[full][0])*frac)
  const lastY=full>=pts.length-1?plotY(pts[pts.length-1][1]):plotY(pts[full][1]+(pts[full+1][1]-pts[full][1])*frac)
  c.beginPath();c.moveTo(plotX(0),cy+152)
  for(let k=0;k<=full;k++)c.lineTo(plotX(pts[k][0]),plotY(pts[k][1]))
  c.lineTo(lastX,lastY);c.lineTo(lastX,cy+152);c.closePath()
  const ag=c.createLinearGradient(0,cy+44,0,cy+152)
  ag.addColorStop(0,'rgba(25,68,168,0.26)');ag.addColorStop(1,'rgba(25,68,168,0.02)')
  c.fillStyle=ag;c.fill()
  c.beginPath();c.moveTo(plotX(0),plotY(pts[0][1]))
  for(let k=1;k<=full;k++)c.lineTo(plotX(pts[k][0]),plotY(pts[k][1]))
  c.lineTo(lastX,lastY)
  c.strokeStyle=cob;c.lineWidth=2.6;c.stroke()
  // Live scanning beacon at tip
  dot(lastX,lastY,6,'rgba(244,190,60,0.4)')
  dot(lastX,lastY,3.8,cob)
  // Animated target callout tag in Act 3
  const callP=seg(3.8,4.6)
  if(callP>0){
   c.globalAlpha*=callP
   box(cx+112,cy+38,88,24,gold,3)
   c.textAlign='center';text('+42.8% YoY',cx+156,cy+54,11,dk,'Menlo',900)
  }
 }
 c.restore()
}

// 4. Bottom Executive Verdict Strip, Sliding Cobalt Focus Highlight & Live Telemetry Scanner (Act 3: 3.4s -> 6.0s)
const footP=seg(3.0,4.0)
const scanP=seg(3.4,5.9)
const scanX=rx+rw*scanP
line(rx,398,rx+rw,398,cob,1.5)
// Moving cobalt highlight bar along divider
box(rx,396.5,Math.max(0,scanX-rx),3.2,cobDeep)
dot(scanX,398,4.5,gold);ring(scanX,398,4.5,cobDeep,1.5)

c.save();c.globalAlpha=footP
// Sliding deep-cobalt spotlight card highlighting KPI columns sequentially across 3.6s -> 5.8s
const spotP=seg(3.6,5.8)
const activeKpi=Math.min(2,Math.floor(spotP*3))
const spotX=rx+spotP*380
box(spotX-6,408,186,88,cob,4)
box(spotX-6,408,186,4,gold,1)

// 3 structured KPI summary columns along bottom
const kpis=[
 ['INVESTMENT','$1.84T','+19.4% VS 2025'],
 ['CAPACITY','4,920 GW','SOLAR + WIND'],
 ['EFFICIENCY','94.2 PTS','BENCHMARK HIGH']
]
kpis.forEach(([k,v,sub],i)=>{
 const kx=rx+i*190
 const lit=Math.abs((spotX-rx)-i*190)<85
 if(i>0&&!lit)line(kx-10,416,kx-10,490,'rgba(25,68,168,0.22)',1)
 c.textAlign='left'
 c.fillStyle=lit?'rgba(219,231,255,0.88)':mute;c.font='700 10.5px "Menlo"';c.fillText(k,kx+6,428)
 c.fillStyle=lit?'#ffffff':dk;c.font='800 28px "Helvetica Neue"';c.fillText(v,kx+6,462)
 c.fillStyle=lit?gold:cob;c.font='700 10.5px "Menlo"';c.fillText(sub,kx+6,485)
})
c.restore()

// Warm diagonal studio light sweep across the parchment report in Act 3 (3.8s -> 6.0s)
const reportSheen=320+760*seg(3.8,6.0)
c.save()
c.beginPath();c.rect(pilW,0,960-pilW,540);c.clip()
const rsG=c.createLinearGradient(reportSheen-110,0,reportSheen+110,540)
rsG.addColorStop(0,'rgba(255,253,245,0)');rsG.addColorStop(.5,'rgba(255,253,245,0.34)');rsG.addColorStop(1,'rgba(255,253,245,0)')
box(reportSheen-140,0,280,540,rsG)
c.restore()

// Bottom fine editorial footer line
line(rx,506,rx+rw,506,'rgba(25,68,168,0.35)',1)
c.textAlign='left';c.fillStyle=mute;c.font='600 10.5px "Menlo"'
c.fillText('INDEPENDENT RESEARCH ARCHIVE  ·  VERIFIED DATASET  ·  PAGE 03',rx,524)
c.textAlign='center'
```

### H4 · Bold Poster

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H4 · Bold Poster — Independent Culture & Film Quarterly Magazine Cover
const cream='#faebd2',creamDeep='#f3d8b4',red='#d63226',redDeep='#9e1e16',dk='#1a1722'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eo=x=>{const k=clamp01(x);return 1-(1-k)*(1-k)*(1-k)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const out=(a,b)=>eo((time-a)/(b-a))

// Warm cream risograph paper stock with fibrous speckle
bg(cream)
for(let i=0;i<1800;i++){
 c.fillStyle=i%2?'rgba(140,78,44,0.065)':'rgba(255,252,244,0.3)'
 c.fillRect(rand(i*3.7)*960,rand(i*7.1+11)*540,1.5+rand(i*13)*1.2,1.3)
}

// Gentle editorial camera drift: opens slightly tighter on center medallion, pulls back for cover lockup
const camZ=1.1-.1*seg(1.4,3.8)+.014*sin(seg(4.0,6.0)*pi)
c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480,-270)

// Outer charcoal editorial frame + inner double top/bottom rules
const fP=seg(0,.9)
c.strokeStyle=dk;c.lineWidth=1.8
c.strokeRect(30,24,900,492)
line(30,66,30+900*fP,66,dk,1.2)
line(930-900*fP,462,930,462,dk,1.2)

// Top magazine masthead row
const mastP=seg(.15,1.0)
c.save();c.globalAlpha=mastP
c.textAlign='left';c.fillStyle=dk;c.font='700 12.5px "Menlo"';c.fillText('VOL. XIV  ·  EDITION 06',52,50)
c.textAlign='center';text('INDEPENDENT CULTURE QUARTERLY',480,50,13.5,dk,'Georgia',700)
c.textAlign='right';c.fillStyle=red;c.font='800 12.5px "Menlo"';c.fillText('AUTUMN / 2026',908,50)
c.restore()

// Left & right editorial side margin annotations (Act 2 fade-in)
const sideP=seg(1.8,2.8)
if(sideP>0){
 c.save();c.globalAlpha=sideP*.85
 c.textAlign='left';c.fillStyle=dk;c.font='700 11px "Menlo"'
 c.fillText('ESSAY 01',52,118);c.fillStyle=red;c.fillText('NEW WAVE CINEMA',52,136)
 line(52,146,162,146,dk,1)
 c.fillStyle=dk;c.font='400 12px "Songti SC"'
 c.fillText('@{t1}',52,166)
 // Right-side film-frame counter motif
 c.textAlign='right';c.fillStyle=dk;c.font='700 11px "Menlo"'
 c.fillText('35MM ARCHIVE',908,366)
 c.fillStyle=red;c.fillText('FRAME 0'+(14+Math.floor(time*6)),908,384)
 line(796,394,908,394,dk,1)
 c.fillStyle=dk;c.font='400 12px "Songti SC"'
 c.fillText('@{t2}',908,414)
 c.restore()
}

// 1. Center Tilted Halftone Oval Medallion with Sunburst Print Screen
const ovalP=out(.25,1.5)
const ovalRot=-.17+.04*sin(time*.9)
c.save()
c.translate(486,262);c.rotate(ovalRot)
c.scale(ovalP,ovalP)
c.save()
c.beginPath();c.ellipse(0,0,224,148,0,0,pi*2);c.clip()
box(-240,-170,480,340,creamDeep)
// Risograph rotating vermilion halftone dot screen inside medallion
const dotShift=time*14
for(let x=-230;x<=230;x+=13){
 for(let y=-160;y<=160;y+=13){
  const dist=Math.hypot(x/224,y/148)
  const rad=clamp01(1.15-dist*.85)*(2.4+.7*sin(x*.04+y*.03+time*2.2))
  if(rad>.5)dot(x+(y%26?4:0),y+((dotShift)%13)-6,rad,'rgba(214,50,38,0.22)')
 }
}
// Warm off-register print highlight crescent
c.beginPath();c.ellipse(-18,-14,196,120,0,0,pi*2)
c.strokeStyle='rgba(250,235,210,0.65)';c.lineWidth=6;c.stroke()
c.restore()
// Double crisp vermilion & charcoal oval borders
c.strokeStyle=red;c.lineWidth=2.4;c.beginPath();c.ellipse(0,0,224,148,0,0,pi*2);c.stroke()
c.strokeStyle=dk;c.lineWidth=1;c.setLineDash([5,5])
c.beginPath();c.ellipse(0,0,234,158,0,0,pi*2);c.stroke()
c.setLineDash([])
c.restore()

// 2. Commanding Slanted Italic Display Typography ("Dream" / "Bigger") gliding in opposite diagonal tracks
const w1P=out(.55,1.85),w2P=out(.95,2.35)
const flourishP=seg(1.75,2.95)
local(474,258,-.14,()=>{
 c.save()
 c.transform(1,0,-.24,1,0,0)
 // Subtle risograph ink misregistration echo behind "Dream"
 c.globalAlpha=w1P*.26
 text('Dream',-52+(1-w1P)*-110+4,-14+4,152,dk,'Georgia',700)
 c.globalAlpha=w1P
 text('Dream',-52+(1-w1P)*-110,-14,152,red,'Georgia',700)

 // Second word "Bigger" gliding from opposite right
 c.globalAlpha=w2P*.22
 text('Bigger',56+(1-w2P)*110-4,114+4,136,red,'Georgia',700)
 c.globalAlpha=w2P
 text('Bigger',56+(1-w2P)*110,114,136,dk,'Georgia',400)
 c.globalAlpha=1
 c.restore()

 // Expressive hand-drawn calligraphic vermilion flourish swooping underneath
 if(flourishP>0){
  pen('M-220 132Q-30 108 120 128T282 118',flourishP,red,4.2)
  pen('M-164 146Q20 132 194 144',clamp01((flourishP-.25)*1.4),dk,1.6)
 }
})

// 3. Act 2 -> Act 3 Editorial Feature Belly-Band Ribbon (unfolds cleanly along lower-left at 2.4s-3.45s)
const bandP=seg(2.4,3.45)
if(bandP>0){
 c.save()
 c.beginPath();c.rect(30,382,900*bandP,76);c.clip()
 local(198,422,-.045,()=>{
  box(-152,-19,304,38,dk,2)
  box(-148,-15,296,30,red,1)
  text('SPECIAL PRINT & CINEMA ISSUE',0,4.5,12.5,cream,'Menlo',800)
 })
 c.restore()
}

// 4. Act 3 Rotating Scalloped Vermilion Seal Badge slamming into upper-right (3.5s -> 4.3s, spins through 6.0s)
const sealP=out(3.45,4.25)
if(sealP>0){
 const sc=1.55-.55*sealP
 local(812,154,time*.55,()=>{
  c.scale(sc,sc);c.globalAlpha=sealP
  // Offset charcoal ink print shadow
  c.save();c.translate(4,5)
  c.beginPath()
  for(let i=0;i<28;i++){const a=i*pi/14,r=i%2?54:47;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
  c.closePath();c.fillStyle='rgba(26,23,34,0.28)';c.fill();c.restore()
  // Scalloped red seal
  c.beginPath()
  for(let i=0;i<28;i++){const a=i*pi/14,r=i%2?54:47;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
  c.closePath();c.fillStyle=red;c.fill()
  ring(0,0,41,cream,1.4)
  text('NEW',0,-5,17,cream,'Menlo',900)
  text('WAVE',0,15,17,cream,'Menlo',900)
  text('★  2026  ★',0,30,8.5,cream,'Menlo',700)
 })
}

// Subtle warm sunlit paper sweep across Act 3 (4.2s - 6.0s) for authentic magazine gloss feel
const glossX=-180+1320*seg(3.8,6.0)
c.save()
c.beginPath();c.rect(30,24,900,492);c.clip()
const glG=c.createLinearGradient(glossX-110,0,glossX+110,540)
glG.addColorStop(0,'rgba(255,250,240,0)')
glG.addColorStop(.5,'rgba(255,250,240,0.22)')
glG.addColorStop(1,'rgba(255,250,240,0)')
box(glossX-160,24,320,492,glG)
c.restore()

// 5. Bottom Magazine Colophon, Price Tag & Crisp Print Barcode
c.textAlign='left';c.fillStyle=dk;c.font='700 12px "Menlo"'
c.fillText('VISUAL ESSAYS  ·  PRINT & MOTION  ·  TOKYO / PARIS',52,494)
c.fillStyle=red;c.font='800 12px "Menlo"';c.fillText('¥ 1,680',742,494)
for(let i=0;i<22;i++){
 const bw=rand(i*5.3)>.55?3.1:1.4
 box(806+i*4.6,472,bw,30,dk)
}
c.restore()
c.textAlign='center'
```

### H5 · Broadside

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H5 · Broadside — 1928 Industrial Broadsheet Newspaper & Letterpress Poster
const paperCol='#eee0c2',paperShade='#e0ceaa',dk='#1b1a18',inkSoft='#3c362c',fire='#e64a19',fireDeep='#b5320c'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eo=x=>{const k=clamp01(x);return 1-(1-k)*(1-k)*(1-k)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const out=(a,b)=>eo((time-a)/(b-a))

// Aged industrial newsprint stock with fibers, horizontal fold crease & vignette
bg(paperCol)
const vig=c.createRadialGradient(480,270,180,480,270,620)
vig.addColorStop(0,'rgba(255,250,235,0.16)');vig.addColorStop(1,'rgba(110,84,48,0.18)')
box(0,0,960,540,vig)
for(let i=0;i<2400;i++){
 c.fillStyle=i%3?'rgba(64,48,28,0.065)':'rgba(255,248,230,0.22)'
 c.fillRect(rand(i*3.9)*960,rand(i*7.7+5)*540,1+rand(i*11)*2.4,1.1)
}

// 3-act letterpress camera: slight close inspection during engraving print -> pulls back for EXTRA stamp impact
const camOut=seg(1.9,3.5)
const stampKick=sin(seg(3.55,3.95)*pi)*1.8
const camZ=1.12-.12*camOut
const camY=-22*(1-camOut)+stampKick
c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480,-270-camY)

// Subtle vertical & horizontal newsprint fold creases
const foldH=c.createLinearGradient(0,262,0,280)
foldH.addColorStop(0,'rgba(55,40,22,0)');foldH.addColorStop(.5,'rgba(55,40,22,0.08)');foldH.addColorStop(1,'rgba(55,40,22,0)')
box(0,262,960,18,foldH)

// 1. Broadsheet Double-Rule Masthead & Side Ears (0.0s - 1.1s)
const mastP=seg(0,.95)
line(42,26,42+876*mastP,26,dk,3.2)
line(918-876*mastP,33,918,33,dk,1.1)

// Left & right masthead "ears" (classic newspaper corner boxes)
const earP=seg(.15,1.0)
c.save();c.globalAlpha=earP
box(42,42,126,56,paperShade,1);frameBox(42,42,126,56,dk,1.6)
frameBox(46,46,118,48,dk,.8)
text('VOL. XLII · N°104',105,65,10,dk,'Menlo',800)
text('ESTABLISHED 1928',105,84,9.5,inkSoft,'Menlo',700)

box(792,42,126,56,paperShade,1);frameBox(792,42,126,56,dk,1.6)
frameBox(796,46,118,48,dk,.8)
text('CITY EDITION',855,65,11,dk,'Menlo',800)
text('PRICE TWO CENTS',855,84,9.5,inkSoft,'Menlo',700)

// Monumental gothic/serif broadsheet title
text('The Daily Foundry',480,90,62,dk,'Georgia',700)
c.restore()

line(42,108,42+876*mastP,108,dk,4)
line(42,115,42+876*mastP,115,dk,1.2)

// Bold sub-headline banner deck
const deckP=seg(.45,1.35)
c.save();c.globalAlpha=deckP
text('TURBINE HALL OPENS AT DAWN  ·  RECORD STEEL OUTPUT REPORTED',480,141,15.5,dk,'Menlo',800)
line(42,154,918,154,dk,1.6)
c.restore()

// Three-column vertical newspaper dividers
const colRuleP=seg(.5,1.4)
line(326,164,326,164+336*colRuleP,dk,1.2)
line(634,164,634,164+336*colRuleP,dk,1.2)

// Helper: typeset simulated justified newspaper lead paragraphs with slight ink jitter
const drawNewsCol=(x,y,w,rows,p,col=dk)=>{
 const shown=Math.floor(rows*clamp01(p))
 for(let i=0;i<shown;i++){
  const lw=i===rows-1?w*.62:w*(.88+.12*rand(x+i*7))
  box(x,y+i*11.5,lw,4.2,i%7===0?inkSoft:col)
 }
}

// 2. Column 1: Illuminated Drop Cap + Feature Copy + Mini Industrial Index Table
const c1P=seg(.35,1.65)
c.save();c.globalAlpha=clamp01(c1P*1.5)
box(46,168,52,52,dk);frameBox(49,171,46,46,paperCol,1)
text('T',72,209,42,paperCol,'Georgia',700)
drawNewsCol(108,172,204,5,c1P)
drawNewsCol(46,232,266,11,seg(.65,2.0))
// Mini coal & steel commodity box at bottom of Col 1 (Act 2 reveal)
const tblP=seg(1.9,2.9)
if(tblP>0){
 c.save();c.globalAlpha=tblP
 frameBox(46,374,266,118,dk,1.6)
 box(46,374,266,24,dk)
 text('DAILY MILL LEDGER',179,390,11,paperCol,'Menlo',800)
 const ledger=[['INGOT OUTPUT','14,280 T','+18%'],['STEAM PSI','240 LB','NOMINAL'],['SHIFT CREW','1,840','FULL']]
 ledger.forEach(([k,v,s],i)=>{
  const ly=418+i*24
  if(i>0)line(54,ly-14,304,ly-14,'rgba(27,26,24,0.25)',1)
  c.textAlign='left';c.fillStyle=dk;c.font='700 10.5px "Menlo"';c.fillText(k,56,ly)
  c.textAlign='center';c.fillStyle=inkSoft;c.fillText(v,196,ly)
  c.textAlign='right';c.fillStyle=i===0?fire:dk;c.font='800 10.5px "Menlo"';c.fillText(s,302,ly)
 })
 c.textAlign='center'
 c.restore()
}
c.restore()

// 3. Column 2: Woodcut-Engraved Industrial Foundry Plate Printing Line-by-Line (Act 1 -> Act 2)
const printP=seg(.75,2.75)
const px=342,py=168,pw=276,ph=186
box(px,py,pw,ph,'#23211d')
c.save()
c.beginPath();c.rect(px,py,pw,ph*printP);c.clip()
// Fiery woodcut sun & radiant hatching rays behind smokestacks
dot(px+138,py+76,52,fire)
for(let a=0;a<24;a++){
 const ang=-pi+a*pi/23
 line(px+138+cos(ang)*56,py+76+sin(ang)*56,px+138+cos(ang)*145,py+76+sin(ang)*145,'rgba(238,224,194,0.16)',1.2)
}
// Industrial smokestacks, sawtooth factory roof & steam plumes
const stacks=[[36,42,16,144],[68,66,14,120],[214,34,18,152]]
stacks.forEach(([sx,sy,sw,sh],idx)=>{
 box(px+sx,py+sy,sw,sh,'#141311')
 // Animated curling woodcut smoke puffs drifting rightward
 for(let k=0;k<5;k++){
  const drift=(time*16+k*18+idx*11)%76
  dot(px+sx+sw/2+drift*.85,py+sy-8-drift*.28,7+drift*.14,'rgba(238,224,194,0.34)')
 }
})
// Sawtooth foundry roofs & arched mill windows
path(`M${px} ${py+186}V${py+116}L${px+58} ${py+96}V${py+116}L${px+118} ${py+96}V${py+116}L${px+182} ${py+96}V${py+116}L${px+276} ${py+96}V${py+186}Z`,'#141311')
for(let w=0;w<6;w++)box(px+20+w*42,py+132,18,32,w%2?fire:'#e8c882',2)
// Horizontal woodcut engraving lines across entire plate
for(let ly=py+3;ly<py+ph;ly+=5.5)line(px,ly,px+pw,ly,'rgba(238,224,194,0.19)',1)
c.restore()
// Moving brass letterpress print-roller bar while etching prints (0.75s - 2.75s)
if(printP>0&&printP<1){
 const ry=py+ph*printP
 box(px-4,ry-3,pw+8,6,fire)
 box(px-4,ry-1,pw+8,2,'#fff3d8')
}
frameBox(px,py,pw,ph,dk,2.2)

// Engraving caption & lower lead copy
c.save();c.globalAlpha=seg(1.8,2.6)
text('FIG. 1 — NO. 4 TURBINE FOUNDRY AT DUSK',480,372,10.5,dk,'Menlo',800)
line(342,380,618,380,dk,1)
drawNewsCol(342,390,276,9,seg(2.0,3.2))
c.restore()

// 4. Column 3: Secondary Feature Headline + Dispatch Copy
const c3P=seg(1.2,2.4)
c.save();c.globalAlpha=c3P
c.textAlign='left';c.fillStyle=dk;c.font='800 22px "Georgia"';c.fillText('PRESS RUN',650,189)
c.fillStyle=fire;c.font='800 11px "Menlo"';c.fillText('NIGHT SHIFT SPECIAL',650,206)
c.textAlign='center'
line(650,216,914,216,dk,2.2)
drawNewsCol(650,228,264,16,seg(1.4,3.1))
// Bottom column 3 wire telegraph quote box
box(650,420,264,72,paperShade,1);frameBox(650,420,264,72,dk,1.4)
c.textAlign='left';c.fillStyle=dk;c.font='italic 700 13px "Georgia"'
c.fillText('"Iron & rhythm forge',664,448)
c.fillText(' the modern skyline."',664,468)
c.fillStyle=inkSoft;c.font='700 9.5px "Menlo"';c.fillText('— CHIEF ENGINEER, MILL IV',664,484)
c.textAlign='center'
c.restore()

// Bottom double rule footer
line(42,506,918,506,dk,2.5)
c.textAlign='left';c.fillStyle=inkSoft;c.font='700 10px "Menlo"';c.fillText('PRINTED BY ROTARY LETTERPRESS  ·  SECTOR 09',42,522)
c.textAlign='right';c.fillText('RUN #'+(4800+Math.floor(time*36)),918,522)
c.textAlign='center'

// 5. Act 3 Dramatic Fiery Vermilion-Orange "EXTRA" Stamp Slam (3.45s -> 4.25s) + Ink Sheen Sweep (4.3s -> 6.0s)
const stP=out(3.45,4.15)
if(stP>0){
 const sc=1.75-.75*stP
 local(642,326,-.16+.03*sin(time*1.8),()=>{
  c.scale(sc,sc);c.globalAlpha=clamp01(stP*1.4)
  // Heavy stamped ink shadow
  box(-162,-50,332,106,'rgba(27,26,24,0.28)',4)
  box(-166,-54,332,106,fire,4)
  frameBox(-157,-45,314,88,paperCol,2.8)
  frameBox(-152,-40,304,78,fireDeep,1)
  text('EXTRA',0,18,62,'#fff6e5','Helvetica Neue',900)
  text('SPECIAL EDITION  ★  1928',0,36,10,paperCol,'Menlo',800)
  // Crisp distressed ink grain dots over stamp
  for(let k=0;k<48;k++)dot((rand(k*13)-.5)*310,(rand(k*17)-.5)*86,1.4,'rgba(238,224,194,0.35)')
 })
}

// Broad rotary press warm paper sheen gliding left-to-right across Act 3 (4.1s -> 6.0s)
const sheenX=-200+1360*seg(4.0,6.0)
const shGrad=c.createLinearGradient(sheenX-140,0,sheenX+140,540)
shGrad.addColorStop(0,'rgba(255,248,228,0)');shGrad.addColorStop(.5,'rgba(255,248,228,0.26)');shGrad.addColorStop(1,'rgba(255,248,228,0)')
box(sheenX-180,0,360,540,shGrad)

c.restore()
c.textAlign='center'
```

### H6 · Capsule

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H6 · Capsule — Haute Patisserie & Confectionery Editorial Monograph
const cream='#fff2d9',creamCard='#fff8ea',plum='#422232',plumSoft='rgba(66,34,50,0.35)'
const candy=['#f58a99','#bba6e8','#ffad52','#86c795','#f27a5e','#79c2e8']
const flavors=['ROSE','VIOLET','YUZU','PISTACHIO','BLOOD ORANGE','SEA SALT']
const clamp01=x=>Math.min(1,Math.max(0,x))
const eo=x=>{const k=clamp01(x);return 1-(1-k)*(1-k)*(1-k)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const out=(a,b)=>eo((time-a)/(b-a))

// Warm butter-cream paper with soft radial silk glow & delicate grain
bg(cream)
const silk=c.createRadialGradient(480,270,40,480,270,490)
silk.addColorStop(0,'rgba(255,253,246,0.72)');silk.addColorStop(1,'rgba(244,218,178,0.22)')
box(0,0,960,540,silk)
for(let i=0;i<1400;i++){
 c.fillStyle=i%2?'rgba(89,52,70,0.045)':'rgba(255,255,255,0.32)'
 c.fillRect(rand(i*4.3)*960,rand(i*8.1+13)*540,1.4,1.4)
}

// 1. Hairline Double Editorial Frame & Corner Edition Folios
const frameP=seg(0,.95)
c.save()
c.strokeStyle=plumSoft;c.lineWidth=1.2
c.strokeRect(30,24,900,492)
c.strokeStyle='rgba(66,34,50,0.16)';c.lineWidth=1
c.strokeRect(40,34,880,472)
// Corner editorial ornaments
for(const [cx,cy] of [[40,34],[920,34],[40,506],[920,506]]){
 dot(cx,cy,3.2,plum)
}
c.globalAlpha=frameP
c.textAlign='left';c.fillStyle=plum;c.font='700 11.5px "Menlo"'
c.fillText('MAISON SUCRÉE  ·  EDITION VI',58,58)
c.fillText('PARIS / KYOTO ATELIER',58,492)
c.textAlign='right'
c.fillText('CONFECTIONERY MONOGRAPH',902,58)
c.fillText('ARCHIVE  N° 06 / 2026',902,492)
c.textAlign='center'
c.restore()

// 2. Dual Concentric Dotted & Hairline Elliptical Orbit Tracks
const orbitDraw=seg(.1,1.3)
const bloomAct=sin(seg(2.0,3.8)*pi) // Act 2 graceful outward radial bloom & orbital exchange
const rx=318+36*bloomAct,ry=182+16*bloomAct

c.save()
c.strokeStyle='rgba(66,34,50,0.22)';c.lineWidth=1.15
c.beginPath();c.ellipse(480,270,rx,ry,0,0,pi*2*orbitDraw);c.stroke()
c.setLineDash([3,6]);c.strokeStyle='rgba(66,34,50,0.18)'
c.beginPath();c.ellipse(480,270,rx-34,ry-22,0,0,pi*2*orbitDraw);c.stroke()
c.setLineDash([])
c.restore()

// 3. Six Tactile Candy Capsules with Cream Apertures, Gloss Highlights & Choreographed Orbital Exchange
const enterP=out(.2,1.55)
const spinBoost=seg(2.0,3.8)*pi*.85+time*.38
for(let i=0;i<6;i++){
 const ang=i*pi/3+spinBoost
 const radScale=enterP*(1+.06*sin(time*1.9+i))
 const ox=480+cos(ang)*rx*radScale
 const oy=270+sin(ang)*ry*radScale
 const capW=148+26*sin(time*1.6+i*1.1)+18*bloomAct
 const capH=68
 const rot=ang+pi/2+.18*sin(time*1.2+i)

 local(ox,oy,rot,()=>{
  // Soft warm plum-tinted drop shadow
  c.save()
  c.shadowColor='rgba(66,34,50,0.22)';c.shadowBlur=18;c.shadowOffsetY=7
  box(-capW/2,-capH/2,capW,capH,candy[i],capH/2)
  c.restore()
  // Crisp thin editorial outline around capsule
  c.strokeStyle='rgba(66,34,50,0.28)';c.lineWidth=1.2
  c.beginPath();c.roundRect(-capW/2,-capH/2,capW,capH,capH/2);c.stroke()
  // Subtle ceramic gloss highlight along top edge
  const gl=c.createLinearGradient(0,-capH/2,0,0)
  gl.addColorStop(0,'rgba(255,255,255,0.34)');gl.addColorStop(1,'rgba(255,255,255,0)')
  box(-capW/2+8,-capH/2+4,capW-16,capH*.42,gl,capH/3)
  // Signature cream aperture window + deep plum pupil
  const apX=capW/2-capH/2
  dot(apX,0,22,cream)
  ring(apX,0,22,'rgba(66,34,50,0.2)',1)
  dot(apX+3*cos(time*2+i),3*sin(time*2+i),7,plum)
  dot(apX-5,-5,2.4,'#ffffff')
  // Fine decorative scoring line & micro flavor code inside capsule
  line(-capW/2+20,0,apX-32,0,'rgba(255,242,217,0.72)',1.8)
  dot(-capW/2+20,0,2.5,cream)
 })
}

// 4. Center Cream Medallion & High-Contrast Bodoni Display Lockup
const titleP=out(.55,1.85)
const subP=seg(2.5,3.5)
const swatchP=seg(3.3,4.3)

local(480,264,0,()=>{
 // Soft translucent paper medallion behind typography so capsules never clutter readability
 const medR=156+10*sin(time*1.4)
 c.save();c.globalAlpha=.92*titleP
 const mg=c.createRadialGradient(0,0,70,0,0,medR)
 mg.addColorStop(0,creamCard);mg.addColorStop(.75,'rgba(255,242,217,0.92)');mg.addColorStop(1,'rgba(255,242,217,0)')
 dot(0,0,medR,mg)
 c.restore()

 // Elegant Bodoni serif display word "Bonbon"
 c.save()
 const sc=.86+.14*titleP
 c.scale(sc,sc);c.globalAlpha=titleP
 text('Bonbon',0,20,104,'#381a2a','Bodoni 72',700)
 // Fine calligraphic top & bottom Bodoni hairlines
 line(-122*titleP,-62,122*titleP,-62,plumSoft,1)
 text('ATELIER DE CONFISERIE',0,-72,10.5,plum,'Menlo',700)
 line(-132*titleP,38,132*titleP,38,plumSoft,1)
 c.restore()

 // Act 2 -> Act 3 editorial subtitle & interactive flavor swatch pills
 if(subP>0){
  c.save();c.globalAlpha=subP
  text('S U G A R   &   F O R M',0,64,12.5,plum,'Menlo',700)
  c.restore()
 }
 if(swatchP>0){
  const activeIdx=Math.floor(time*1.5)%6
  c.save();c.globalAlpha=swatchP
  for(let k=0;k<6;k++){
   const sx=-85+k*34,sy=90
   const isAct=k===activeIdx
   dot(sx,sy,isAct?7.5:5.5,candy[k])
   if(isAct)ring(sx,sy,11,plum,1.1)
  }
  text(flavors[activeIdx],0,114,10,plum,'Menlo',800)
  c.restore()
 }
})

// 5. Delicate Four-Point Editorial Sparkles Twinkling Around Composition
const sparks=[[224,132,0],[736,138,1.4],[214,398,2.8],[746,392,4.1],[480,96,5.2],[480,444,2.1]]
sparks.forEach(([sx,sy,ph],i)=>{
 const sr=(6.5+4.5*sin(time*3.2+ph))*seg(.6+i*.12,1.5+i*.12)
 if(sr>1){
  local(sx,sy,sin(time+ph)*.18,()=>{
   path(`M0 ${-sr}Q0 0 ${sr} 0Q0 0 0 ${sr}Q0 0 ${-sr} 0Q0 0 0 ${-sr}Z`,i%2?candy[i%6]:plum)
  })
 }
})
c.textAlign='center'
```

### H7 · Cartesian

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H7 · Cartesian — Minimalist Parchment Mathematical & Architectural Drafting Sheet
const paperCol='#f7f3e8',dk='#1d222b',taupe='#a89e8c',taupeLight='rgba(168,158,140,0.24)',red='#c94836',redSoft='rgba(201,72,54,0.18)'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eo=x=>{const k=clamp01(x);return 1-(1-k)*(1-k)*(1-k)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const out=(a,b)=>eo((time-a)/(b-a))

// Ultra-clean archival drafting parchment with faint cotton paper fibers
bg(paperCol)
for(let i=0;i<1200;i++){
 c.fillStyle=i%2?'rgba(168,158,140,0.06)':'rgba(255,253,247,0.28)'
 c.fillRect(rand(i*5.3)*960,rand(i*9.1+3)*540,1.4,1.2)
}

// Gentle editorial camera glide: begins subtly zoomed, opens smoothly into balanced asymmetric layout
const camOpen=seg(1.3,3.5)
const camScale=1.06-.06*camOpen
const camOffX=20*(1-camOpen)
c.save()
c.translate(480,270);c.scale(camScale,camScale);c.translate(-480-camOffX,-270)

// 1. Whisper-Fine Dual-Scale Cartesian Drafting Grid
const gridP=seg(0,.9)
c.save();c.globalAlpha=gridP
for(let x=20;x<960;x+=20)line(x,0,x,540,x%80===0?'rgba(168,158,140,0.28)':'rgba(168,158,140,0.11)',x%80===0?1:.6)
for(let y=20;y<540;y+=20)line(0,y,960,y,y%80===0?'rgba(168,158,140,0.28)':'rgba(168,158,140,0.11)',y%80===0?1:.6)
c.restore()

// Fine outer architectural margin frame & corner ticks
frameBox(28,24,904,492,'rgba(168,158,140,0.42)',1)
for(const [rx,ry] of [[28,24],[932,24],[28,516],[932,516]]){
 line(rx-7,ry,rx+7,ry,dk,1);line(rx,ry-7,rx,ry+7,dk,1)
}

// 2. Right-of-Center Orthogonal Coordinate Axes & Golden-Ratio Compass Geometry
const ox=616,oy=252,R0=148,Rg=R0*.618
const axP=seg(.15,1.2)
// Y-axis & X-axis drawing smoothly from origin outward
line(ox,oy-210*axP,ox,oy+210*axP,dk,1.35)
line(ox-250*axP,oy,ox+266*axP,oy,dk,1.35)
// Axis arrows & graduation ticks
if(axP>.4){
 const tp=(axP-.4)/.6
 c.save();c.globalAlpha=tp
 for(let d=-200;d<=240;d+=40){
  if(d!==0){
   if(d>=-200&&d<=200)line(ox-4.5,oy+d,ox+4.5,oy+d,dk,1)
   line(ox+d,oy-4.5,ox+d,oy+4.5,dk,1)
  }
 }
 c.textAlign='left';c.fillStyle=taupe;c.font='700 10px "Menlo"'
 c.fillText('+Y',ox+8,oy-200);c.fillText('+X',ox+252,oy-8)
 c.restore()
}

// Primary unit circle & golden-ratio circle sweeping via drafting compass
const c1P=seg(.45,1.85),c2P=seg(.95,2.35)
if(c1P>0)ring(ox,oy,R0,dk,1.45,-pi/2,-pi/2+pi*2*c1P)
if(c2P>0){
 c.save();c.setLineDash([4,4])
 ring(ox,oy,Rg,taupe,1.1,0,pi*2*c2P)
 c.restore()
}

// Act 2 Golden Ratio Inscribed Construction Rectangle & Diagonal Chord
const goldP=seg(2.0,3.2)
if(goldP>0){
 const gw=R0*1.236,gh=R0*.764
 c.save();c.globalAlpha=goldP*.85
 box(ox-gw/2,oy-gh/2,gw,gh,'rgba(168,158,140,0.09)')
 frameBox(ox-gw/2,oy-gh/2,gw,gh,taupe,1)
 line(ox-gw/2,oy+gh/2,ox-gw/2+gw*goldP,oy+gh/2-gh*goldP,'rgba(168,158,140,0.6)',1)
 // Golden ratio spiral arc inside inscribed box
 ring(ox-gw/2+gh,oy-gh/2+gh,gh,'rgba(201,72,54,0.35)',1.1,pi,pi*1.5)
 c.restore()
}

// 3. Live Orbiting Locus Point + Orthogonal Projections + Tangent Vector
const locusP=seg(.9,1.8)
const ang=-.9+time*1.02
const lx=ox+cos(ang)*R0,ly=oy+sin(ang)*R0
if(locusP>0){
 c.save();c.globalAlpha=locusP
 // Subtle filled right-triangle & sweeping warm sector showing angle θ
 c.beginPath();c.moveTo(ox,oy);c.arc(ox,oy,R0,0,ang,ang<0);c.closePath()
 c.fillStyle='rgba(168,158,140,0.11)';c.fill()
 c.beginPath();c.moveTo(ox,oy);c.lineTo(lx,oy);c.lineTo(lx,ly);c.closePath()
 c.fillStyle='rgba(201,72,54,0.12)';c.fill()

 // Dashed crimson orthogonal projections to X and Y axes
 c.setLineDash([4,4])
 line(lx,ly,lx,oy,red,1.25)
 line(lx,ly,ox,ly,red,1.25)
 c.setLineDash([])
 // Radius vector & short tangent line segment at locus point
 line(ox,oy,lx,ly,dk,1.25)
 const tx=-sin(ang)*44,ty=cos(ang)*44
 line(lx-tx,ly-ty,lx+tx,ly+ty,'rgba(29,34,43,0.42)',1)
 // Angle arc near origin
 ring(ox,oy,30,red,1.3,Math.min(0,ang),Math.max(0,ang))
 // Axis projection markers & pulsing locus bead
 dot(lx,oy,3.8,dk);dot(ox,ly,3.8,dk)
 dot(lx,ly,14,redSoft)
 ring(lx,ly,14,red,1.1)
 dot(lx,ly,5.5,red)
 dot(lx,ly,2,paperCol)

 // Live mathematical coordinate callout tracking near origin
 c.textAlign='left';c.fillStyle=dk;c.font='700 10.5px "Menlo"'
 c.fillText('cos θ = '+cos(ang).toFixed(2),ox+14,oy-18)
 c.fillStyle=red
 c.fillText('sin θ = '+(-sin(ang)).toFixed(2),ox+14,oy-4)
 c.restore()
}

// 4. Act 2 -> Act 3 Live Oscilloscope / Sine-Wave Projection Rail along Lower-Right (2.2s -> 6.0s)
const waveP=seg(2.2,3.4)
if(waveP>0){
 const wx=386,wy=452,ww=486,wh=34
 c.save();c.globalAlpha=waveP
 line(wx,wy,wx+ww,wy,taupe,1)
 line(wx,wy-wh,wx,wy+wh,taupe,1)
 c.textAlign='left';c.fillStyle=taupe;c.font='700 9.5px "Menlo"'
 c.fillText('HARMONIC PROJECTION  y = r · sin(ωt)',wx+8,wy-wh+6)
 // Continuous sine curve synced directly to the orbiting point's angle
 c.beginPath()
 const samples=96
 for(let s=0;s<=samples*waveP;s++){
  const f=s/samples
  const sx=wx+f*ww
  const sy=wy+sin(ang-f*pi*2.4)*26
  s===0?c.moveTo(sx,sy):c.lineTo(sx,sy)
 }
 c.strokeStyle=red;c.lineWidth=1.6;c.stroke()
 // Leading trace dot linked to current angle + sweeping Act 3 measurement window
 const headY=wy+sin(ang)*26
 dot(wx,headY,4,red)
 const measP=seg(3.6,5.9)
 if(measP>0){
  const mx=wx+ww*measP
  box(mx-18,wy-wh,36,wh*2,'rgba(201,72,54,0.12)')
  line(mx,wy-wh,mx,wy+wh,red,1.2)
  dot(mx,wy+sin(ang-measP*pi*2.4)*26,3.5,dk)
 }
 c.restore()
}

// Warm architectural vellum light sweep gliding across sheet in Act 3 (3.8s -> 6.0s)
const vellumX=-180+1320*seg(3.8,6.0)
const velG=c.createLinearGradient(vellumX-130,0,vellumX+130,540)
velG.addColorStop(0,'rgba(255,253,247,0)');velG.addColorStop(.5,'rgba(255,253,247,0.34)');velG.addColorStop(1,'rgba(255,253,247,0)')
box(vellumX-160,0,320,540,velG)

// 5. Left Negative-Space Monograph Typography & Architectural Colophon
const t1=out(.35,1.5),t2=out(.85,2.0),t3=seg(2.4,3.5)
c.save()
c.textAlign='left'
c.globalAlpha=t1
c.fillStyle=taupe;c.font='700 11px "Menlo"';c.fillText('PLATE 07  /  ORTHOGONAL STUDY',54,68)
line(54,80,54+194*t1,80,taupe,1)

// Minimalist serif headline
c.save();c.beginPath();c.rect(48,140,300,112);c.clip()
c.fillStyle=dk;c.font='400 58px Georgia,"Times New Roman",serif'
c.fillText('Ratio &',52,196+(1-t1)*46)
c.font='italic 400 58px Georgia,"Times New Roman",serif'
c.fillText('Locus',52,248+(1-t2)*46)
c.restore()

// Crisp crimson rule + bilingual subtitle
line(54,274,54+216*t2,274,red,2)
c.globalAlpha=t2
c.fillStyle='#4b453c';c.font='400 17px Georgia,"Songti SC",serif'
c.fillText('@{t1}',54,306)
c.fillStyle=taupe;c.font='600 11px "Menlo"'
c.fillText('SPACE, MEASURE & HARMONIC ORDER',54,330)

// Act 3 Technical Specifications Block at Bottom-Left
c.globalAlpha=t3
const specs=[
 ['RATIO','1 : 1.618 (φ)'],
 ['RADIUS','R = 148.0 MM'],
 ['PHASE',((ang%(pi*2)+pi*2)%(pi*2)*57.3).toFixed(1)+' DEG']
]
specs.forEach(([k,v],i)=>{
 const sy=398+i*24
 c.fillStyle=taupe;c.font='700 10px "Menlo"';c.fillText(k,54,sy)
 c.fillStyle=dk;c.font='700 11px "Menlo"';c.fillText(v,136,sy)
})
line(54,474,284,474,'rgba(168,158,140,0.5)',1)
c.fillStyle=taupe;c.font='600 10px "Menlo"';c.fillText('MONOGRAPH ARCHIVE  ·  FOLIO VII',54,492)
c.restore()

c.restore()
c.textAlign='center'
```

### H8 · Cobalt Grid

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H8 · Cobalt Grid — Swiss Architectural & Editorial Grid Journal
const paperCol='#f9f0dc',paperCard='#fcf6e8',cob='#1a3ca6',cobDeep='#102978',cobLine='rgba(26,60,166,0.24)',cobTint='rgba(26,60,166,0.09)'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eo=x=>{const k=clamp01(x);return 1-(1-k)*(1-k)*(1-k)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const out=(a,b)=>eo((time-a)/(b-a))

// Warm parchment paper with subtle archival texture
bg(paperCol)
for(let i=0;i<1200;i++){
 c.fillStyle=i%2?'rgba(26,60,166,0.028)':'rgba(255,253,245,0.24)'
 c.fillRect(rand(i*3.7)*960,rand(i*7.9+11)*540,1.4,1.3)
}

// 1. Precision 14x7 Swiss Cobalt Modular Grid Ruling In (0.0s - 1.2s)
const step=64,gx0=32,gy0=30,cols=14,rows=7
const gDraw=seg(0,1.15)
for(let i=0;i<=cols;i++){
 const x=gx0+i*step
 const p=clamp01(gDraw*1.35-i*.025)
 line(x,gy0,x,gy0+rows*step*p,cobLine,1)
}
for(let j=0;j<=rows;j++){
 const y=gy0+j*step
 const p=clamp01(gDraw*1.35-j*.05)
 line(gx0,y,gx0+cols*step*p,y,cobLine,1)
}

// Top (01..14) & Left (A..G) Swiss coordinate indices
c.save();c.globalAlpha=seg(.25,1.0)
for(let i=0;i<cols;i++)text(String(i+1).padStart(2,'0'),gx0+i*step+step/2,19,9.5,cob,'Menlo',700)
for(let j=0;j<rows;j++)text('ABCDEFG'[j],16,gy0+j*step+step/2+3,9.5,cob,'Menlo',700)
c.restore()

// Active caliper cursor position (sweeps smoothly across M01 -> M05 through entire clip!)
const railProg=seg(.4,5.8)
const activeMod=Math.min(4,Math.floor(railProg*5))

// Highlighted modular blueprint cells reacting to the active caliper module
const modCells=[
 [[0,0],[1,0],[12,1],[13,5]],
 [[1,1],[11,0],[12,0],[13,4]],
 [[0,5],[1,5],[12,4],[13,1]],
 [[0,1],[11,5],[12,5],[13,0]],
 [[1,4],[12,0],[12,1],[13,5]]
]
const cells=modCells[activeMod]
cells.forEach(([ci,cj],k)=>{
 const pulse=.55+.45*sin(time*3.2+k)
 box(gx0+ci*step+1,gy0+cj*step+1,step-2,step-2,`rgba(26,60,166,${(.08+.08*pulse).toFixed(3)})`)
 // Corner ticks inside highlighted cell
 const cx=gx0+ci*step+step/2,cy=gy0+cj*step+step/2
 line(cx-5,cy,cx+5,cy,cob,1.1);line(cx,cy-5,cx,cy+5,cob,1.1)
})

// 2. Act 2 Secondary Architectural Specimen Module Tile (upper-right floating card, tucked cleanly clear of headline)
const tileP=out(1.85,3.0)
if(tileP>0){
 c.save()
 const tx=744,ty=38+(1-tileP)*20,tw=182,th=94
 c.globalAlpha=tileP
 c.shadowColor='rgba(26,60,166,0.16)';c.shadowBlur=18;c.shadowOffsetY=7
 box(tx,ty,tw,th,paperCard,2)
 c.shadowBlur=0;c.shadowOffsetY=0
 frameBox(tx,ty,tw,th,cob,1.6)
 box(tx,ty,tw,20,cob)
 c.textAlign='left';c.fillStyle=paperCol;c.font='700 9px "Menlo"'
 c.fillText('ELEVATION  ·  M0'+(activeMod+1),tx+9,ty+13.5)
 // Mini architectural facade wireframe drawing inside specimen card
 const archP=seg(2.2,3.6)
 line(tx+14,ty+80,tx+168,ty+80,cob,1.4)
 for(let b=0;b<5;b++){
  const bh=(18+((b*15+activeMod*9)%30))*archP
  const bx=tx+20+b*29
  box(bx,ty+80-bh,20,bh,b%2?cobTint:'rgba(26,60,166,0.18)')
  frameBox(bx,ty+80-bh,20,bh,cob,1.2)
 }
 c.restore()
}

// 3. Act 2 Lower-Left Editorial Note Module Card (tucked cleanly in lower-left margin)
const noteP=out(2.25,3.35)
if(noteP>0){
 c.save()
 const nx=40,ny=366+(1-noteP)*20,nw=192,nh=78
 c.globalAlpha=noteP
 c.shadowColor='rgba(26,60,166,0.14)';c.shadowBlur=16;c.shadowOffsetY=6
 box(nx,ny,nw,nh,paperCard,2)
 c.shadowBlur=0;c.shadowOffsetY=0
 frameBox(nx,ny,nw,nh,cob,1.5)
 c.textAlign='left';c.fillStyle=cob;c.font='700 9.5px "Menlo"'
 c.fillText('GRID RATIO  14 : 7',nx+12,ny+20)
 line(nx+12,ny+29,nx+nw-12,ny+29,cobLine,1)
 c.font='400 12px Georgia,"Songti SC",serif'
 c.fillText('@{t1}',nx+12,ny+49)
 c.font='600 9px "Menlo"';c.fillStyle='#3d5cb8'
 c.fillText('ZÜRICH  ·  ARCHIVE VIII',nx+12,ny+66)
 c.restore()
}

// 4. Center Un-Gridded Floating Parchment Editorial Island (0.3s - 1.5s)
const cardP=out(.25,1.45)
const islandShift=sin(seg(2.5,5.5)*pi)*-4
c.save()
c.translate(0,(1-cardP)*28+islandShift)
c.globalAlpha=cardP
c.shadowColor='rgba(26,60,166,0.19)';c.shadowBlur=26;c.shadowOffsetY=11
box(160,118,640,256,paperCard,2)
c.shadowBlur=0;c.shadowOffsetY=0
frameBox(160,118,640,256,cob,2.1)
frameBox(168,126,624,240,'rgba(26,60,166,0.22)',.9)

// Precision corner registration crosshairs
for(const [cx,cy] of [[160,118],[800,118],[160,374],[800,374]]){
 line(cx-11,cy,cx+11,cy,cob,2);line(cx,cy-11,cx,cy+11,cob,2)
}

// Top metadata bar inside editorial island
c.textAlign='left';c.fillStyle=cob;c.font='700 11.5px "Menlo"'
c.fillText('CIVIC ARCHITECTURE JOURNAL  ·  14 × 7',192,154)
c.textAlign='right';c.fillText('ISSUE 08 / 2026',726,154)
line(192,168,768,168,cobLine,1)

// Commanding Newsreader-style Editorial Serif Headline with clip reveal
const hP=out(.65,1.95)
c.save();c.beginPath();c.rect(180,174,600,136);c.clip()
c.textAlign='center'
text('Cobalt',480,286+(1-hP)*64,136,cob,'Georgia',400)
c.restore()

// Subtitle & expanding cobalt rule
const subP=seg(1.5,2.6)
c.globalAlpha*=subP
text('Notes on Civic Architecture & Print Rhythm',480,334,17.5,'#2a4a9e','Georgia',400)
line(480-220*subP,354,480+220*subP,354,cob,1.5)
c.restore()

// 5. Bottom Interactive Cobalt Caliper Rail & Sweeping Telemetry Cursor (0.5s -> 6.0s)
const railX=160,railW=640,railY=444
line(railX,railY,railX+railW,railY,cobLine,2)
// Fine millimeter ticks along caliper rail
for(let t=0;t<=40;t++){
 const tx=railX+t*(railW/40)
 const major=t%8===0
 line(tx,railY-(major?10:4),tx,railY+(major?10:4),cob,major?1.6:.85)
}
const curX=railX+railW*clamp01(.08+railProg*.84)
line(railX,railY,curX,railY,cob,4.5)
// Vertical laser-hairline projection from caliper cursor up to island edge
c.save();c.setLineDash([3,4])
line(curX,374,curX,railY,'rgba(26,60,166,0.45)',1.1)
c.restore()
// Caliper module labels
for(let i=0;i<=4;i++){
 const nx=railX+i*(railW/4)
 const passed=curX>=nx-12
 text('M0'+(i+1),nx,railY+27,11,passed?cobDeep:'rgba(26,60,166,0.52)','Menlo',passed?800:600)
}
// Caliper thumb reticle
dot(curX,railY,12,cob);dot(curX,railY,5,paperCol);dot(curX,railY,2,cobDeep)
// Live coordinate pill above rail cursor
box(curX-30,railY-32,60,18,cob,2)
text('X '+(Math.round(curX)).toString(),curX,railY-19.5,9.5,paperCol,'Menlo',800)
c.textAlign='center'
```

### H9 · Coral

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H9 · Coral — Mediterranean Architectural Print Poster with Condensed Display Specimen
const cream='#fdf2e2',coral='#ff8c6e',coralDeep='#ee7254',apricot='#ffc49e',plum='#4d192b',plumSoft='rgba(77,25,43,0.34)'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eo=x=>{const k=clamp01(x);return 1-(1-k)*(1-k)*(1-k)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const out=(a,b)=>eo((time-a)/(b-a))

// Warm cream outer passe-partout margin frame with subtle paper speckle
bg(cream)
for(let i=0;i<1100;i++){
 c.fillStyle=i%2?'rgba(77,25,43,0.03)':'rgba(255,255,255,0.26)'
 c.fillRect(rand(i*5.7)*960,rand(i*9.3+1)*540,1.5,1.3)
}

// 1. Rich Coral Poster Sheet Opening with Slight Editorial Scale Settle
const sheetP=out(0,.95)
const sx=32+(1-sheetP)*18,sy=24+(1-sheetP)*14
const sw=896-(1-sheetP)*36,sh=492-(1-sheetP)*28
const bgG=c.createLinearGradient(0,sy,0,sy+sh)
bgG.addColorStop(0,'#ff9476');bgG.addColorStop(1,coralDeep)
box(sx,sy,sw,sh,bgG,3)

c.save()
c.beginPath();c.roundRect(sx,sy,sw,sh,3);c.clip()
// Fine warm lithograph paper grain over coral ink field
for(let i=0;i<1500;i++){
 c.fillStyle=i%2?'rgba(77,25,43,0.045)':'rgba(253,242,226,0.09)'
 c.fillRect(sx+rand(i*4.1)*sw,sy+rand(i*8.7+2)*sh,1.6,1.6)
}

// 2. Modernist Mediterranean Sun Arch Rising in Center (Act 1 -> Act 2 light evolution)
const archP=out(.2,1.65)
const archTopY=234+(1-archP)*160
const archW=372,archR=archW/2
const sunShift=seg(2.2,5.8)

c.save()
c.beginPath()
c.arc(480,archTopY,archR,pi,0)
c.lineTo(480+archR,402);c.lineTo(480-archR,402);c.closePath()
c.clip()
// Gradient shifting from midday apricot to golden-peach twilight across 2.2s - 5.8s
const ag=c.createLinearGradient(480,archTopY-archR,480,402)
ag.addColorStop(0,apricot)
ag.addColorStop(.55+sunShift*.15,'#ffa885')
ag.addColorStop(1,'#f47a5c')
box(280,40,400,380,ag)

// Rising/setting geometric Mediterranean sun disc inside doorway arch
const discY=274-96*out(.35,2.2)+38*seg(3.6,5.9)
const discG=c.createRadialGradient(480,discY,12,480,discY,132)
discG.addColorStop(0,'rgba(253,242,226,0.92)')
discG.addColorStop(.52,'rgba(255,212,174,0.55)')
discG.addColorStop(1,'rgba(255,168,133,0)')
dot(480,discY,132,discG)
dot(480,discY,56,cream)

// Architectural Mediterranean colonnade shadow stripes sweeping gently across the arch
const shadowSweep=-180+seg(1.4,5.9)*320
c.fillStyle='rgba(77,25,43,0.09)'
for(let k=-2;k<=4;k++){
 const lx=340+k*74+shadowSweep*.35
 c.beginPath();c.moveTo(lx,40);c.lineTo(lx+28,40);c.lineTo(lx-42,404);c.lineTo(lx-70,404);c.closePath();c.fill()
}
// Stepped architectural plinth lines at base of arch
for(let s=0;s<4;s++)line(310,368+s*8,650,368+s*8,'rgba(253,242,226,0.45)',1.2)
c.restore()

// Crisp cream hairline framing the arch doorway
c.save();c.globalAlpha=archP
c.strokeStyle='rgba(253,242,226,0.72)';c.lineWidth=1.5
c.beginPath();c.arc(480,archTopY,archR,pi,0);c.lineTo(480+archR,402);c.lineTo(480-archR,402);c.closePath();c.stroke()
c.restore()

// 3. Top Cream Editorial Header Bar & Flanking Architectural Dimensions
const headP=seg(.15,1.1)
line(58,64,58+844*headP,64,cream,1.5)
c.save();c.globalAlpha=headP
c.textAlign='left';c.fillStyle=plum;c.font='800 12.5px "Menlo"'
c.fillText('PAVILLON DU SOLEIL  //  MARSEILLE 2026',58,52)
c.textAlign='right';c.fillStyle=cream;c.font='800 12.5px "Menlo"'
c.fillText('EDITION  •  09',902,52)
c.restore()

// Left & Right side editorial vertical callouts appearing in Act 2
const sideP=seg(1.9,3.0)
if(sideP>0){
 c.save();c.globalAlpha=sideP*.88
 c.textAlign='left';c.fillStyle=plum;c.font='800 10.5px "Menlo"'
 c.fillText('LAT  43°17\' N',58,108)
 c.fillText('LON  05°22\' E',58,125)
 line(58,136,158,136,cream,1.2)
 c.fillStyle=cream;c.font='700 11px "PingFang SC"'
 c.fillText('@{t1}',58,158)
 // Minimal architectural floor-plan icon on lower-left
 frameBox(58,318,64,64,cream,1.3)
 line(58,350,122,350,plumSoft,1);line(90,318,90,382,plumSoft,1)
 ring(90,350,18,plum,1.5)
 c.restore()
}

// 4. Towering Condensed All-Caps Display Letters (Bebas Neue proportion: 0.50x width, 1.52x height)
const letters=['C','O','R','A','L']
const breath=1+.022*sin(time*1.6)
c.save()
c.beginPath();c.rect(58,92,844,306);c.clip()
letters.forEach((ch,i)=>{
 const lp=out(.45+i*.16,1.55+i*.16)
 const lx=480+(i-2)*112
 const ly=286+(1-lp)*155
 local(lx,ly,0,()=>{
  c.scale(.51*breath,1.54)
  // Crisp off-register cream drop shadow behind condensed letters
  c.globalAlpha=lp*.28
  text(ch,8,64,228,cream,'Helvetica Neue',900)
  c.globalAlpha=lp
  text(ch,0,58,228,plum,'Helvetica Neue',900)
 })
})
c.restore()

// 5. Act 2 -> Act 3 Horizontal Plum Exhibition Banner Band (unfolds smoothly at 2.35s - 3.45s)
const banP=seg(2.35,3.45)
if(banP>0){
 c.save()
 const bw=844*banP
 box(58,396,bw,32,plum,2)
 c.beginPath();c.rect(58,396,bw,32);c.clip()
 c.textAlign='left';c.fillStyle=cream;c.font='800 12px "Menlo"'
 c.fillText('SUMMER ARCHITECTURE & TYPE MONOGRAPH   ★   JUNE 18 — SEPT 24',76,416)
 c.textAlign='right';c.fillStyle=apricot;c.fillText('HALL 09',884,416)
 c.restore()
}

// 6. Lower Cream Rule, Specimen Colophon & Live Sun-Angle Progress Bar
line(58,444,902,444,cream,1.6)
const colP=seg(1.3,2.3)
c.save();c.globalAlpha=colP
c.textAlign='left';c.fillStyle=plum;c.font='800 17px "Helvetica Neue"'
c.fillText('MEDITERRANEAN PAVILION EXHIBITION',58,478)
c.textAlign='right';c.fillStyle=cream;c.font='800 13px "Menlo"'
c.fillText('240 PT  ·  ALL CAPS  ·  MARSEILLE 2026',902,478)
c.restore()

// Rotating Geometric Mediterranean Sun-Star Emblem in Upper-Right (enters Act 1, spins through Act 3)
const starP=out(.7,1.7)
local(846,128,time*.75,()=>{
 c.scale(starP,starP)
 for(let i=0;i<12;i++){
  local(0,0,i*pi/6,()=>box(14,-2.5,18,5,i%2?cream:plum,2.5))
 }
 dot(0,0,12,plum);dot(0,0,5,cream)
})

// Diagonal golden-hour sunlight band gliding across entire coral sheet in Act 3 (3.7s -> 6.0s)
const sunBeamX=-220+1400*seg(3.6,6.0)
const beamG=c.createLinearGradient(sunBeamX-130,0,sunBeamX+130,540)
beamG.addColorStop(0,'rgba(255,244,224,0)')
beamG.addColorStop(.5,'rgba(255,244,224,0.26)')
beamG.addColorStop(1,'rgba(255,244,224,0)')
box(sunBeamX-170,0,340,540,beamG)

c.restore()
c.textAlign='center'
```

### H10 · Creative Mode

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H10 · Creative Mode — Playful Saturated Candy & Ultra-Heavy Display Studio Poster
const cream='#fcf0d8',dk='#161a26',mute='#4a5166'
const candy=['#20b372','#ffc83b','#ff6b9d','#ff5238','#3b7bfe']
const colorNames=['MINT','SUN','POP','VERMILION','COBALT']
const clamp01=x=>Math.min(1,Math.max(0,x))
const eBack=x=>{const k=clamp01(x),c1=1.70158,c3=c1+1;return 1+c3*Math.pow(k-1,3)+c1*Math.pow(k-1,2)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const pop=(a,b)=>eBack((time-a)/(b-a))

// Warm studio cream canvas with tactile paper grain & light architectural margin
bg(cream)
for(let i=0;i<1100;i++){
 c.fillStyle=i%2?'rgba(22,26,38,0.032)':'rgba(255,255,255,0.34)'
 c.fillRect(rand(i*3.3)*960,rand(i*7.7+9)*540,1.5,1.5)
}
frameBox(28,24,904,492,'rgba(22,26,38,0.2)',1.4)

// Top Studio Eyebrow & Live Mode Indicator
const topP=seg(0,.85)
c.save();c.globalAlpha=topP
c.textAlign='left';c.fillStyle=dk;c.font='800 12.5px "Menlo"'
c.fillText('PLAYGROUND ATELIER  /  ISSUE 10',56,56)
line(56,68,424,68,dk,1.6)
c.textAlign='right';c.fillStyle=mute;c.font='700 11.5px "Menlo"'
c.fillText('COLOR · MOTION · PRINT',904,56)
c.restore()

// 1. Right-Side Kinetic 10-Petal Candy Pinwheel (Blooms Act 1 -> Accelerates & Pulses Act 2-3)
const wheelOpen=pop(.15,1.45)
const spinBoost=seg(1.9,3.7)*pi*1.35+time*.48
const wheelScale=.94+.07*sin(seg(2.1,3.9)*pi)+.03*sin(time*2.2)

local(676,264,0,()=>{
 // Soft dotted construction circle orbiting outer perimeter
 c.save();c.rotate(-time*.18);c.setLineDash([4,7])
 ring(0,0,214,'rgba(22,26,38,0.22)',1.4)
 c.setLineDash([]);c.restore()

 // Pinwheel body
 c.save();c.rotate(spinBoost);c.scale(wheelScale,wheelScale)
 for(let i=0;i<10;i++){
  const petalP=clamp01(wheelOpen*1.2-i*.035)
  const breath=.92+.1*sin(time*2.6+i*.8)
  local(0,0,i*pi/5,()=>{
   const s=petalP*breath
   if(s<=.02)return
   c.scale(s,s)
   // Crisp hard graphic offset shadow
   box(48,-24+5,152,52,'rgba(22,26,38,0.16)',26)
   // Saturated candy capsule blade
   box(44,-26,152,52,candy[i%5],26)
   c.strokeStyle=dk;c.lineWidth=2.8
   c.beginPath();c.roundRect(44,-26,152,52,26);c.stroke()
   // Decorative cream eyelet & inner highlight stripe
   dot(172,0,8.5,cream);ring(172,0,8.5,dk,2)
   line(68,-12,138,-12,'rgba(255,255,255,0.42)',3)
  })
 }
 // Central layered hub
 dot(0,0,52,cream);ring(0,0,52,dk,3.2)
 ring(0,0,38,'rgba(22,26,38,0.24)',1.2)
 // Rotating inner studio emblem
 c.rotate(-spinBoost*1.6)
 dot(0,0,20,candy[1]);ring(0,0,20,dk,2.8)
 dot(0,0,6,dk)
 c.restore()
})

// 2. Act 2 Floating Playful Studio Stickers Popping Around Pinwheel (2.0s - 3.6s)
const st1=pop(2.05,2.85),st2=pop(2.4,3.2),st3=pop(2.75,3.55)
// Upper-right cobalt checkerboard badge
if(st1>.01){
 local(854,104,.14+.08*sin(time*2.2),()=>{
  c.scale(st1,st1)
  box(-34+4,-24+4,68,48,dk,6)
  box(-34,-24,68,48,candy[4],6)
  c.strokeStyle=dk;c.lineWidth=2.6;c.beginPath();c.roundRect(-34,-24,68,48,6);c.stroke()
  text('LAB',0,6,18,'#ffffff','Helvetica Neue',900)
 })
}
// Lower-right mint zigzag wave sticker
if(st2>.01){
 local(834,424,-.1+.06*sin(time*2+1),()=>{
  c.scale(st2,st2)
  box(-46+4,-22+4,92,44,dk,22)
  box(-46,-22,92,44,candy[0],22)
  c.strokeStyle=dk;c.lineWidth=2.6;c.beginPath();c.roundRect(-46,-22,92,44,22);c.stroke()
  path('M-28 4L-18 -8L-8 4L2 -8L12 4L22 -8L30 4',cream,3.2)
 })
}
// Mid-top tangerine burst badge
if(st3>.01){
 local(494,102,-time*.65,()=>{
  c.scale(st3,st3)
  c.beginPath()
  for(let i=0;i<16;i++){const a=i*pi/8,r=i%2?26:15;i?c.lineTo(cos(a)*r,sin(a)*r):c.moveTo(cos(a)*r,sin(a)*r)}
  c.closePath();c.fillStyle=candy[3];c.fill();c.strokeStyle=dk;c.lineWidth=2.4;c.stroke()
  dot(0,0,5,cream)
 })
}

// 3. Left Ultra-Heavy Display Typography Stack (Archivo Black weight & attitude)
const t1=pop(.2,1.05),t2=pop(.55,1.4),t3=pop(.9,1.75)
c.save()
c.textAlign='left'
// Word 1: MAKE
c.save()
c.translate(56,174+(1-t1)*34);c.globalAlpha=clamp01(t1*1.4)
c.fillStyle=candy[1];c.font='900 92px "Helvetica Neue"';c.fillText('MAKE',5,5)
c.fillStyle=dk;c.fillText('MAKE',0,0)
c.restore()

// Word 2 inside saturated candy-pink pill capsule with hard offset shadow: CREATIVE
c.save()
const pillW=352,pillH=78
const pillTilt=sin(seg(2.2,3.4)*pi)*-.04
local(232,236+(1-t2)*34,pillTilt,()=>{
 c.scale(clamp01(t2),clamp01(t2))
 box(-pillW/2+6,-pillH/2+6,pillW,pillH,dk,pillH/2)
 box(-pillW/2,-pillH/2,pillW,pillH,candy[2],pillH/2)
 c.strokeStyle=dk;c.lineWidth=3.5
 c.beginPath();c.roundRect(-pillW/2,-pillH/2,pillW,pillH,pillH/2);c.stroke()
 c.textAlign='center';text('CREATIVE',0,19,54,'#ffffff','Helvetica Neue',900)
})
c.restore()

// Word 3: MODE
c.save()
c.translate(56,374+(1-t3)*34);c.globalAlpha=clamp01(t3*1.4)
c.fillStyle=candy[0];c.font='900 92px "Helvetica Neue"';c.fillText('MODE',5,5)
c.fillStyle=dk;c.fillText('MODE',0,0)
c.restore()
c.restore()

// 4. Act 2 -> Act 3 Interactive Candy Colorway Palette Bar at Bottom-Left (2.4s -> 6.0s)
const barP=seg(2.4,3.5)
const actCol=Math.floor(time*1.55)%5
if(barP>0){
 c.save();c.globalAlpha=barP
 line(56,408,56+388*barP,408,dk,1.8)
 for(let i=0;i<5;i++){
  const sx=56+i*76,sy=424
  const isAct=i===actCol
  const lift=isAct?-6:0
  box(sx+3,sy+3+lift,66,34,dk,6)
  box(sx,sy+lift,66,34,candy[i],6)
  c.strokeStyle=dk;c.lineWidth=isAct?3:2
  c.beginPath();c.roundRect(sx,sy+lift,66,34,6);c.stroke()
  text('0'+(i+1),sx+33,sy+21+lift,12,i===1?dk:'#ffffff','Menlo',900)
 }
 c.textAlign='left';c.fillStyle=dk;c.font='800 11.5px "Menlo"'
 c.fillText('ACTIVE SWATCH  //  '+colorNames[actCol]+'  ·  STUDIO 2026',56,486)
 c.restore()
}
c.textAlign='center'
```

### H11 · Daisy Days

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H11 · Daisy Days — Sunny Pastel Garden Zine with 3px Charcoal Ink & Hard Offset Shadows
const skyTop='#bfd9ff',skyBot='#dff0ff',dk='#242630',butter='#ffd84d',cream='#fffdf5',ribbonCol='#fff3d4'
const mint='#b6e5b4',sage='#94d69c',blush='#ffb8c6',coral='#ff7466'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eBack=x=>{const k=clamp01(x),c1=1.70158,c3=c1+1;return 1+c3*Math.pow(k-1,3)+c1*Math.pow(k-1,2)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const pop=(a,b)=>eBack((time-a)/(b-a))

// 1. Sunny Pastel Periwinkle Sky + Gentle Paper Stipple
const skyG=c.createLinearGradient(0,0,0,420)
skyG.addColorStop(0,skyTop);skyG.addColorStop(1,skyBot)
bg(skyG)
for(let i=0;i<900;i++){
 c.fillStyle=i%2?'rgba(36,38,48,0.025)':'rgba(255,253,245,0.28)'
 c.fillRect(rand(i*4.7)*960,rand(i*9.1+3)*540,1.6,1.6)
}

// Rotating Pastel Buttercup Sun with 3px Charcoal Outline & Offset Shadow
const sunPop=pop(0,.9)
local(114,94,time*.32,()=>{
 c.scale(sunPop,sunPop)
 for(let i=0;i<12;i++){
  local(0,0,i*pi/6,()=>{
   box(44+2,-5+3,18,10,dk,5)
   box(44,-5,18,10,butter,5)
   c.strokeStyle=dk;c.lineWidth=2.6;c.beginPath();c.roundRect(44,-5,18,10,5);c.stroke()
  })
 }
 dot(4,5,38,dk);dot(0,0,38,butter);ring(0,0,38,dk,3)
 // Subtle warm rosy cheeks & happy kawaii editorial sparkle arc inside sun
 dot(-13,4,4.5,'rgba(255,140,148,0.55)');dot(13,4,4.5,'rgba(255,140,148,0.55)')
 ring(0,0,28,'rgba(255,253,245,0.65)',2,-2.2,-1.1)
})

// Drifting Scalloped Pastel Clouds with 3px Charcoal Outline & Hard Offset Shadow
const drawCloud=(cx,cy,sc)=>{
 local(cx,cy,0,()=>{
  c.scale(sc,sc)
  const d='M-58 8Q-64 -20 -34 -22Q-26 -48 4 -40Q28 -52 46 -26Q68 -24 62 8Z'
  c.save();c.translate(5,6);path(d,dk);c.restore()
  path(d,cream);path(d,dk,3)
 })
}
drawCloud(316+sin(time*.7)*28,82,.92)
drawCloud(766-sin(time*.65+1)*32,90,1.02)
drawCloud(548+sin(time*.55+2)*22,62,.62)

// 2. Two Layered Rolling Pastel Meadow Hills Rising with Bouncy Overshoot
const hillP=pop(.1,1.05)
const hillY=(1-hillP)*140
// Back sage meadow ridge
c.save();c.translate(0,hillY)
path('M-20 388Q220 318 480 364T980 342L980 560H-20Z',sage)
path('M-20 388Q220 318 480 364T980 342',dk,3.2)
// Front sunny mint meadow ridge with subtle stitched meadow dashes
path('M-20 434Q250 374 510 416T980 398L980 560H-20Z',mint)
path('M-20 434Q250 374 510 416T980 398',dk,3.4)
// Decorative pastel meadow tufts
for(const [tx,ty] of [[74,478],[286,444],[672,440],[888,468],[414,496]]){
 path(`M${tx-10} ${ty}Q${tx-6} ${ty-14} ${tx} ${ty-4}Q${tx+6} ${ty-16} ${tx+12} ${ty}`,dk,2.4)
}
c.restore()

// 3. Hand-Crafted 10-Petal Daisies with 3px Charcoal Ink, Hard Drop Shadows & Gentle Breeze Sway
const drawStem=(x,y,botY,sway,p)=>{
 if(p<=.05)return
 const cy=botY-(botY-y)*p
 c.beginPath();c.moveTo(x,botY);c.quadraticCurveTo(x+sway*14,(botY+cy)/2,x+sway*8,cy)
 c.strokeStyle=dk;c.lineWidth=6;c.lineCap='round';c.stroke()
 c.strokeStyle='#6cc474';c.lineWidth=2.8;c.stroke()
 // Small pair of outlined garden leaves
 if(p>.55){
  const ly=(botY+cy)/2+8
  local(x+sway*9,ly,-.55,()=>{
   box(0,-7,22,12,'#6cc474',6);c.strokeStyle=dk;c.lineWidth=2.4;c.beginPath();c.roundRect(0,-7,22,12,6);c.stroke()
  })
 }
}

const drawDaisy=(x,y,r,rot)=>{
 if(r<3)return
 // Hard charcoal offset drop shadow
 local(x+6,y+7,rot,()=>{
  for(let i=0;i<10;i++)local(0,0,i*pi/5,()=>{c.scale(.54,1);dot(0,-r*.62,r*.47,dk)})
  dot(0,0,r*.3,dk)
 })
 // Crisp 3px charcoal ink outer silhouette
 local(x,y,rot,()=>{
  for(let i=0;i<10;i++)local(0,0,i*pi/5,()=>{c.scale(.54,1);dot(0,-r*.62,r*.47+3,dk)})
  dot(0,0,r*.3+2.5,dk)
  // Plump cream white petals
  for(let i=0;i<10;i++)local(0,0,i*pi/5,()=>{c.scale(.54,1);dot(0,-r*.62,r*.46,cream)})
  // Sunny butter-yellow center button with crisp charcoal outline & specular dot
  dot(0,0,r*.3,butter);ring(0,0,r*.3,dk,2.8)
  dot(-r*.09,-r*.09,r*.07,cream)
 })
}

// 9 Daisies blooming in a sweeping wave across Act 1 -> Act 2 -> swaying continuously in Act 3
const daisies=[
 [96,338,54,535],[216,458,46,545],[142,192,36,440],
 [364,478,38,548],[482,472,44,548],[604,480,38,548],
 [752,456,48,545],[862,334,56,535],[828,186,38,440]
]
daisies.forEach(([x,y,r,by],i)=>{
 const p=pop(.2+i*.14,1.05+i*.14)
 const sway=sin(time*1.9+i*1.1)
 const dy=sway*6
 drawStem(x,y+dy,by,sway,clamp01(p))
 drawDaisy(x+sway*7,y+dy,Math.max(2,r*clamp01(p)),time*.32*(i%2?1:-1)+i*.7)
})

// 4. Act 2 -> Act 3 Charming Pastel Butterfly Arcing Across the Garden (2.0s -> 6.0s)
const flyT=seg(1.9,5.8)
if(flyT>0&&flyT<1){
 const bx=90+780*flyT
 const by=162-56*sin(flyT*pi*2)+22*sin(flyT*pi*5)
 const flap=.55+.45*sin(time*22)
 // Dotted flight trail behind butterfly
 c.save();c.setLineDash([4,7]);c.strokeStyle='rgba(36,38,48,0.35)';c.lineWidth=2
 c.beginPath()
 for(let k=0;k<12;k++){
  const ft=Math.max(0,flyT-k*.018)
  const tx=90+780*ft,ty=162-56*sin(ft*pi*2)+22*sin(ft*pi*5)
  k===0?c.moveTo(tx,ty):c.lineTo(tx,ty)
 }
 c.stroke();c.setLineDash([]);c.restore()
 local(bx,by,-.15+sin(time*4)*.15,()=>{
  c.save();c.scale(1,flap)
  dot(-11,-8,11,blush);ring(-11,-8,11,dk,2.5)
  dot(11,-8,11,blush);ring(11,-8,11,dk,2.5)
  dot(-8,7,8,butter);ring(-8,7,8,dk,2.5)
  dot(8,7,8,butter);ring(8,7,8,dk,2.5)
  c.restore()
  box(-3,-14,6,28,dk,3)
 })
}

// 5. Central Scalloped Garden Zine Card & Bouncy Rounded-Bold Title ("Daisy Days")
const cardP=pop(.45,1.4)
const badgeP=pop(2.8,3.6)
const rock=sin(time*1.6)*.022
local(480,256,rock,()=>{
 c.scale(clamp01(cardP),clamp01(cardP))
 // Hard charcoal offset shadow
 box(-284+9,-82+10,568,176,dk,46)
 // Warm butter-cream badge body
 box(-284,-82,568,176,ribbonCol,46)
 c.strokeStyle=dk;c.lineWidth=3.6
 c.beginPath();c.roundRect(-284,-82,568,176,46);c.stroke()
 // Delicate dashed inner stitched border
 c.save();c.setLineDash([7,6]);c.strokeStyle='rgba(36,38,48,0.28)';c.lineWidth=1.8
 c.beginPath();c.roundRect(-270,-68,540,148,36);c.stroke()
 c.setLineDash([]);c.restore()

 // Top miniature blush zine eyebrow pill
 box(-108,-102+3,216,28,dk,14)
 box(-108,-102,216,28,blush,14)
 c.strokeStyle=dk;c.lineWidth=2.8;c.beginPath();c.roundRect(-108,-102,216,28,14);c.stroke()
 text('SPRING PICNIC ZINE',0,-83,11.5,dk,'Menlo',900)

 // Plump rounded display headline with hard charcoal drop shadow + 3px charcoal outline
 c.font='800 84px "Arial Rounded MT Bold","Helvetica Neue",sans-serif'
 c.textAlign='center'
 c.fillStyle=dk;c.fillText('Daisy Days',5,29)
 c.fillStyle=butter;c.fillText('Daisy Days',0,23)
 c.lineWidth=3.2;c.strokeStyle=dk;c.strokeText('Daisy Days',0,23)

 // Bottom charcoal edition pill
 box(-138,46,276,28,dk,14)
 text('GARDEN ALMANAC  ·  NO. 11',0,64,11.5,cream,'Menlo',800)

 // Act 3 cute coral "SUNNY!" corner stamp popping onto upper-right of badge at 2.8s-3.6s
 if(badgeP>.01){
  local(256,-68,.18+.06*sin(time*2.8),()=>{
   c.scale(badgeP,badgeP)
   dot(3,4,30,dk);dot(0,0,30,coral);ring(0,0,30,dk,3)
   text('MAY',0,-2,12,cream,'Menlo',900)
   text('2026',0,12,11,butter,'Menlo',900)
  })
 }
})
c.textAlign='center'
```

### H12 · Editorial Forest

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// H12 · Editorial Forest — Deep Botanical Forest, Blush & Cream Luxury Magazine Cover
const forest='#133a29',forestDeep='#0b261a',leafDark='#184934',leafMid='#215e43',leafLit='#2d7353'
const blush='#f4a7b8',blushSoft='rgba(244,167,184,0.42)',cream='#faf1dc',creamSoft='rgba(250,241,220,0.45)'
const clamp01=x=>Math.min(1,Math.max(0,x))
const eo=x=>{const k=clamp01(x);return 1-(1-k)*(1-k)*(1-k)}
const eio=x=>{const k=clamp01(x);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
const seg=(a,b)=>eio((time-a)/(b-a))
const out=(a,b)=>eo((time-a)/(b-a))

// 1. Deep Velvety Botanical Forest Green Stock with Quiet Chiaroscuro Light Pool
const bgG=c.createRadialGradient(480,240,60,480,270,560)
bgG.addColorStop(0,'#1b4d37');bgG.addColorStop(.62,forest);bgG.addColorStop(1,forestDeep)
bg(bgG)
// Fine luxury uncoated linen paper grain
for(let i=0;i<1800;i++){
 c.fillStyle=i%2?'rgba(250,241,220,0.032)':'rgba(6,18,12,0.11)'
 c.fillRect(rand(i*4.3)*960,rand(i*8.9+5)*540,1.5,1.2)
}

// Gentle editorial camera settle: opens slightly intimate on botanical center, eases to full cover
const camZ=1.09-.09*seg(1.3,3.8)
c.save()
c.translate(480,270);c.scale(camZ,camZ);c.translate(-480,-270)

// 2. Layered Botanical Fern Fronds Unfurling Organically from All Four Corners
const fernGrow=out(.25,2.2)
const drawFern=(bx,by,baseAng,sc,col,veinCol,phaseOff)=>{
 local(bx,by,baseAng+sin(time*1.15+phaseOff)*.048,()=>{
  c.scale(sc*fernGrow,sc*fernGrow)
  // Slender arching stem
  path('M0 0Q8 -115 -4 -232',col,3.8)
  for(let k=1;k<=9;k++){
   const t=k/9,ly=-k*24.5,lw=(64-k*4.8)*clamp01(fernGrow*1.25-t*.2)
   if(lw<4)continue
   for(const s of [-1,1]){
    const x1=s*lw,x2=s*lw*1.12
    path(`M0 ${ly}Q${x1*.85} ${ly-10} ${x2} ${ly-26}Q${x1*.35} ${ly-23} 0 ${ly}Z`,col)
    if(veinCol)line(0,ly,x2*.78,ly-20,veinCol,.7)
   }
  }
 })
}

// Deep background frond layer
drawFern(88,546,.42,1.18,leafDark,null,0)
drawFern(872,546,-.44,1.22,leafDark,null,1.4)
drawFern(112,-14,2.62,.92,leafDark,null,2.6)
drawFern(848,-14,-2.58,.96,leafDark,null,3.8)
// Midground luminous emerald fronds with delicate blush midrib veins
drawFern(152,548,.22,.94,leafMid,'rgba(244,167,184,0.16)',.7)
drawFern(808,548,-.24,.96,leafMid,'rgba(244,167,184,0.16)',2.1)
drawFern(24,258,1.22,.74,leafLit,'rgba(250,241,220,0.14)',3.1)
drawFern(936,262,-1.22,.74,leafLit,'rgba(250,241,220,0.14)',4.4)

// Subtle warm dappled conservatory sunlight beams sweeping gently across the cover (Act 2 -> Act 3)
const sunX=-160+1280*seg(1.8,6.0)
c.save()
const sunBeam=c.createLinearGradient(sunX-150,0,sunX+150,540)
sunBeam.addColorStop(0,'rgba(250,241,220,0)')
sunBeam.addColorStop(.5,'rgba(250,241,220,0.11)')
sunBeam.addColorStop(1,'rgba(250,241,220,0)')
box(sunX-200,0,400,540,sunBeam)
c.restore()

// 3. Double Hairline Blush-Pink & Cream Architectural Editorial Border Drawing In (0.0s - 1.2s)
const drawRectProg=(x,y,w,h,p,col,lw)=>{
 if(p<=0)return
 const per=(w+h)*2,len=per*clamp01(p)
 c.save();c.strokeStyle=col;c.lineWidth=lw;c.setLineDash([len,per+2])
 c.strokeRect(x,y,w,h);c.restore()
}
const brP1=seg(0,1.15),brP2=seg(.3,1.45)
drawRectProg(34,26,892,488,brP1,blush,1.45)
drawRectProg(46,38,868,464,brP2,creamSoft,1)

// Delicate corner botanical diamond finials
const finP=seg(.7,1.5)
if(finP>0){
 c.save();c.globalAlpha=finP
 for(const [cx,cy] of [[46,38],[914,38],[46,502],[914,502]]){
  local(cx,cy,pi/4,()=>{
   box(-5,-5,10,10,forest);frameBox(-5,-5,10,10,blush,1.3)
   dot(0,0,2,cream)
  })
 }
 c.restore()
}

// 4. Central Blush Botanical Arch Medallion Frame (Act 2 reveal, 1.5s - 2.9s)
const archP=seg(1.5,2.85)
if(archP>0){
 c.save();c.globalAlpha=archP*.72
 c.strokeStyle=blushSoft;c.lineWidth=1.1
 c.beginPath();c.ellipse(480,262,254,158,0,0,pi*2*archP);c.stroke()
 c.setLineDash([2,6])
 c.beginPath();c.ellipse(480,262,268,170,0,0,pi*2*archP);c.stroke()
 c.setLineDash([])
 c.restore()
}

// 5. Top Roman Numeral Medallion & Luxury Masthead Metadata
const topP=seg(.45,1.4)
c.save();c.globalAlpha=topP
// Blush circular issue crest with rotating outer filigree ring
local(480,82,0,()=>{
 dot(0,0,23,forest)
 ring(0,0,23,blush,1.5)
 c.save();c.rotate(time*.25);c.setLineDash([3,5]);ring(0,0,29,creamSoft,1);c.restore()
 text('XII',0,5.5,14.5,cream,'Georgia',400)
})
line(72,82,438,82,blushSoft,1)
line(522,82,888,82,blushSoft,1)
c.textAlign='left';c.fillStyle=blush;c.font='600 11.5px "Menlo"'
c.fillText('BOTANICAL MONOGRAPH',72,68)
c.textAlign='right';c.fillStyle=cream;c.fillText('AUTUMN EDITION / 2026',888,68)
c.restore()

// 6. Luminous Cream Serif Display Headline ("Forest") Unveiling Through Silk Mask
const hRev=out(.55,1.95)
c.save()
c.beginPath();c.rect(120,132,720,188);c.clip()
c.textAlign='center'
// Whisper-soft deep emerald shadow for engraved depth
text('Forest',483,294+(1-hRev)*84,158,'rgba(6,20,14,0.45)','Georgia',400)
text('Forest',480,290+(1-hRev)*84,158,cream,'Georgia',400)
c.restore()

// Italic Blush Editorial Deck & Bilingual Botanical Subtitle (Act 2)
const subP=seg(1.75,2.85)
if(subP>0){
 c.save();c.globalAlpha=subP
 c.textAlign='center'
 c.fillStyle=blush;c.font='italic 400 22px Georgia,"Times New Roman",serif'
 c.fillText('Botanical Studies in Quiet Light',480,338+(1-subP)*12)
 c.fillStyle=cream;c.font='400 13.5px "Songti SC",Georgia,serif'
 c.fillText('@{t1} · @{t2}',480,366+(1-subP)*10)
 c.restore()
}

// 7. Act 2 -> Act 3 Fine Blush Editorial Ruled Staff & Taxonomy Tag (2.4s -> 4.6s)
for(let i=0;i<5;i++){
 const rp=seg(2.2+i*.18,3.4+i*.18)
 const halfW=(306-i*26)*rp
 if(halfW>1){
  line(480-halfW,394+i*7.5,480+halfW,394+i*7.5,i===0?blush:'rgba(244,167,184,0.52)',i===0?1.3:.9)
 }
}
// Delicate blush floral diamond emblem blooming at center of ruled staff in Act 3
const starP=out(3.4,4.4)
if(starP>0){
 local(480,409,time*.35,()=>{
  c.scale(starP,starP)
  dot(0,0,12,forest);ring(0,0,12,blush,1.2)
  path('M0 -8Q0 0 8 0Q0 0 0 8Q0 0 -8 0Q0 0 0 -8Z',cream)
 })
}

// Drifting Warm Cream Botanical Pollen Motes Across the Quiet Forest Air (Live 0-6s)
for(let i=0;i<22;i++){
 const px=(rand(i*5.3)*860+50+sin(time*.8+i*1.7)*22)
 const py=((rand(i*9.7)*440+50-time*18*(.6+rand(i*2.1)))%440+440)%440+50
 const al=(.2+.45*(.5+.5*sin(time*2.6+i)))*seg(.4,1.6)
 dot(px,py,1.3+rand(i*11)*1.7,`rgba(250,241,220,${al.toFixed(3)})`)
}

// 8. Bottom Luxury Magazine Colophon
const footP=seg(1.4,2.4)
c.save();c.globalAlpha=footP
line(72,456,888,456,blushSoft,.9)
c.textAlign='left';c.fillStyle=cream;c.font='600 11px "Menlo"'
c.fillText('HERBARIUM ARCHIVE  ·  PLATE XII  ·  GENEVA',72,480)
c.textAlign='right';c.fillStyle=blush;c.font='600 11px "Menlo"'
c.fillText('VERDANT  ·  BLUSH  ·  IVORY',888,480)
c.restore()

c.restore()
c.textAlign='center'
```
