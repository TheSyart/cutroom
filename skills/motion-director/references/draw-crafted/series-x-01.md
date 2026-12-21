# Cutroom drawings · series-x-01

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### B3 · Particles into silhouettes

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Pure deterministic particle morphing across 4 semantic forms: Heart -> House -> Person -> @{t1}
const CNT=1350
if(!canvas._b3v2){
 const mkRng=seed=>{let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let r=Math.imul(s^(s>>>15),1|s);r=(r+Math.imul(r^(r>>>7),61|r))^r;return((r^(r>>>14))>>>0)/4294967296}}
 const rng=mkRng(2026)
 const shuf=arr=>{for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));const tmp=arr[i];arr[i]=arr[j];arr[j]=tmp}return arr}
 const sampleMask=fn=>{
  const pts=[]
  let guard=0
  while(pts.length<CNT&&guard<260000){
   guard++
   const x=rng()*2-1,y=rng()*2-1
   if(fn(x,y))pts.push([x,y])
  }
  return shuf(pts)
 }
 // 1. Heart (filled + crisp edge density)
 const heartPts=sampleMask((x,y)=>{
  const hx=x*1.16,hy=-y*1.16+0.12
  return Math.pow(hx*hx+hy*hy-1,3)-hx*hx*hy*hy*hy<=0
 })
 // 2. House (pitched roof, chimney, walls, cutout doorway & warm window)
 const housePts=sampleMask((x,y)=>{
  const walls=Math.abs(x)<=0.62&&y>=-0.08&&y<=0.76&&!(Math.abs(x)<0.14&&y>0.34)&&!(x>0.22&&x<0.46&&y>0.08&&y<0.34)
  const roof=y<-0.08&&y>-0.82&&Math.abs(x)<=(0.86*(y+0.82))/0.74
  const chim=x>=0.32&&x<=0.48&&y>=-0.76&&y<=-0.34
  return walls||roof||chim
 })
 // 3. Human silhouette (head, neck, shoulders, torso & gentle stance)
 const personPts=sampleMask((x,y)=>{
  const head=x*x+(y+0.58)*(y+0.58)<=0.048
  const neck=Math.abs(x)<=0.07&&y>=-0.39&&y<=-0.27
  const torso=y>=-0.27&&y<=0.32&&Math.abs(x)<=0.22+(0.32-Math.abs(y-0.02))*0.34
  const skirt=y>0.32&&y<=0.84&&Math.abs(x)<=0.27+(y-0.32)*0.16&&!(Math.abs(x)<0.045&&y>0.46)
  return head||neck||torso||skirt
 })
 // 4. Chinese character @{t1} sampled from crisp offscreen serif glyph
 const oc=document.createElement('canvas');oc.width=320;oc.height=320
 const ox=oc.getContext('2d')
 ox.fillStyle='#ffffff';ox.textAlign='center';ox.textBaseline='middle'
 ox.font='800 246px "Songti SC","Noto Serif SC","PingFang SC",serif'
 ox.fillText('@{t2}',160,168)
 const idata=ox.getImageData(0,0,320,320).data
 const rawChar=[]
 for(let py=0;py<320;py+=2){
  for(let px=0;px<320;px+=2){
   if(idata[(py*320+px)*4+3]>118)rawChar.push([(px-160)/138,(py-160)/138])
  }
 }
 shuf(rawChar)
 const charPts=[]
 for(let i=0;i<CNT;i++){
  const src=rawChar.length?rawChar[i%rawChar.length]:[0,0]
  charPts.push([src[0]+(rng()-.5)*0.009,src[1]+(rng()-.5)*0.009])
 }
 shuf(charPts)
 const meta=[]
 for(let i=0;i<CNT;i++){
  meta.push({
   a:rng()*pi*2,m:rng(),ph:rng()*pi*2,f:0.7+rng()*1.1,
   s:rng(),glow:rng()<0.22,
   ringA:rng()*pi*2,ringR:0.98+rng()*0.34
  })
 }
 const stars=[]
 for(let i=0;i<220;i++){
  stars.push([rng()*960,rng()*540,0.16+rng()*0.28,0.5+rng()*1.2,rng()*pi*2,0.5+rng()*1.4])
 }
 canvas._b3v2={forms:[heartPts,housePts,personPts,charPts],meta,stars}
}
const {forms,meta,stars}=canvas._b3v2
// Deep night backdrop with subtle center nebula & fixed twinkling starfield
bg('#07080C')
const neb=c.createRadialGradient(480,260,12,480,260,410)
neb.addColorStop(0,'rgba(42,50,74,0.34)');neb.addColorStop(0.55,'rgba(24,29,48,0.14)');neb.addColorStop(1,'rgba(7,8,12,0)')
c.fillStyle=neb;c.fillRect(0,0,960,540)
for(let i=0;i<stars.length;i++){
 const st=stars[i],tw=st[2]*(0.62+0.38*sin(time*st[5]+st[4]))
 c.fillStyle='rgba(220,232,255,'+tw.toFixed(3)+')'
 c.beginPath();c.arc(st[0],st[1],st[3],0,pi*2);c.fill()
}
// 4 semantic stages tuned so 0.8s=Heart, 2.3s=House, 3.8s=Person, 4.6s=@{t1}+aura, 5.6s=radiant bloom
const cols=[[240,138,138],[241,192,112],[169,198,255],[246,235,208]]
const captions=['@{t3}','@{t4}','@{t5}','@{t6}']
const segs=[
 {from:0,to:1,s:1.18,e:1.96},
 {from:1,to:2,s:2.62,e:3.40},
 {from:2,to:3,s:4.02,e:4.48}
]
const sstep=(a,b,v)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k)}
function stateAt(tt){
 let k=0,n=0,e=0,bloom=0
 if(tt<segs[0].s){k=0;n=0;e=0}
 else if(tt<segs[0].e){k=0;n=1;e=sstep(segs[0].s,segs[0].e,tt)}
 else if(tt<segs[1].s){k=1;n=1;e=0}
 else if(tt<segs[1].e){k=1;n=2;e=sstep(segs[1].s,segs[1].e,tt)}
 else if(tt<segs[2].s){k=2;n=2;e=0}
 else if(tt<segs[2].e){k=2;n=3;e=sstep(segs[2].s,segs[2].e,tt)}
 else{k=3;n=3;e=0;bloom=sstep(4.92,5.95,tt)}
 return {k,n,e,bloom}
}
const stNow=stateAt(time)
const mixC=(a,b,f)=>[
 Math.round(a[0]+(b[0]-a[0])*f),
 Math.round(a[1]+(b[1]-a[1])*f),
 Math.round(a[2]+(b[2]-a[2])*f)
]
const activeCol=mixC(cols[stNow.k],cols[stNow.n],stNow.e)
const SC=186,cx=480,cy=250
const zoom=1+0.018*sin(time*0.55)
const entryGather=sstep(0.0,0.42,time)
// Soft ambient heart-aura halo around @{t1} at climax (4.4s+) and blooming ember ring at 5.6s
const charHold=sstep(4.32,4.58,time)
if(charHold>0.01){
 const auraA=charHold*(0.28+0.12*sin(time*3.2))
 c.save();c.globalCompositeOperation='lighter'
 const hg=c.createRadialGradient(cx,cy,18,cx,cy,235*(1+stNow.bloom*0.35))
 hg.addColorStop(0,'rgba(246,235,208,'+(auraA*0.42).toFixed(3)+')')
 hg.addColorStop(0.55,'rgba(240,138,138,'+(auraA*0.24).toFixed(3)+')')
 hg.addColorStop(1,'rgba(7,8,12,0)')
 c.fillStyle=hg;c.beginPath();c.arc(cx,cy,240*(1+stNow.bloom*0.35),0,pi*2);c.fill()
 // Delicate luminous heart contour encircling @{t1}
 c.strokeStyle='rgba(240,138,138,'+(auraA*(1-stNow.bloom*0.35)).toFixed(3)+')'
 c.lineWidth=1.35;c.beginPath()
 for(let j=0;j<=84;j++){
  const a=j/84*pi*2,scH=(11.4+stNow.bloom*3.2)*zoom
  const hx=cx+scH*16*Math.pow(sin(a),3)
  const hy=cy-scH*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+10
  j?c.lineTo(hx,hy):c.moveTo(hx,hy)
 }
 c.stroke();c.restore()
}
// Position pure function for particle i at arbitrary timestamp tt (supports 3-tap trails without history)
function posAt(i,tt){
 const st=stateAt(tt),p=meta[i]
 const A=forms[st.k][i],B=forms[st.n][i]
 const e=st.e,ie=1-e
 const spread=0.38+0.88*p.m
 const cpx=(A[0]+B[0])*0.5+cos(p.a)*spread
 const cpy=(A[1]+B[1])*0.5+sin(p.a)*spread
 let px=ie*ie*A[0]+2*ie*e*cpx+e*e*B[0]
 let py=ie*ie*A[1]+2*ie*e*cpy+e*e*B[1]
 // Opening gather from wide stardust on 0..0.42s
 const eg=sstep(0.0,0.42,tt)
 if(eg<1){
  const gx=cos(p.a+tt*0.5)*(1.35+p.m*0.9),gy=sin(p.a+tt*0.5)*(0.85+p.m*0.65)
  px=gx*(1-eg)+px*eg;py=gy*(1-eg)+py*eg
 }
 // Climax radial bloom & upward warm constellation drift after 4.92s
 if(st.bloom>0){
  const b=st.bloom
  const outR=i%3===0?0.22:0.72+p.m*0.75
  const ba=p.ringA+b*1.15
  px+=cos(ba)*outR*b*(i%3===0?0.45:1.1)
  py+=sin(ba)*outR*b*(i%3===0?0.45:0.85)-b*b*0.24*(0.4+p.m)
 }
 // Gentle living shimmer when settled
 const calm=1-sin(pi*e)
 px+=cos(p.ph+1.4*tt)*0.013*calm
 py+=sin(1.7*p.ph+1.1*tt)*0.013*calm
 const sx=cx+(px*SC)*zoom,sy=cy+(py*SC)*zoom
 return [sx,sy]
}
// Draw particles with additive 'lighter' blending + 3-tap temporal trails + selective halo bloom
c.save()
c.globalCompositeOperation='lighter'
const taps=[[0,1.0,1.0],[-0.045,0.48,0.8],[-0.09,0.22,0.6]]
for(let i=0;i<CNT;i++){
 const p=meta[i]
 const L=0.75+0.25*sin(p.f*time+p.ph)
 const baseR=1.15+1.55*p.s
 const baseA=0.68*L
 const isHeartOrbit=charHold>0.1&&i%11===0
 const col=isHeartOrbit?cols[0]:activeCol
 const rgb=col[0]+','+col[1]+','+col[2]
 for(let ti=0;ti<3;ti++){
  const [dt,af,rf]=taps[ti]
  const [sx,sy]=posAt(i,Math.max(0,time+dt))
  c.fillStyle='rgba('+rgb+','+(baseA*af).toFixed(3)+')'
  c.beginPath();c.arc(sx,sy,baseR*rf,0,pi*2);c.fill()
  if(ti===0&&p.glow){
   c.fillStyle='rgba('+rgb+','+(0.065*L).toFixed(3)+')'
   c.beginPath();c.arc(sx,sy,baseR*3.4,0,pi*2);c.fill()
  }
 }
}
c.restore()
// Stage indicator pips (subtle 4-stage diamonds at top center, no meta labels)
for(let j=0;j<4;j++){
 const px=480+(j-1.5)*24,py=36
 const active=(stNow.e<0.5?stNow.k:stNow.n)===j
 local(px,py,pi/4,()=>box(-3.2,-3.2,6.4,6.4,active?'rgba('+cols[j].join(',')+',0.92)':'rgba(237,230,214,0.22)',1))
}
// Poetic serif subtitle fading cleanly per settled shape
const subWins=[[0.22,0.52,1.08,1.32],[1.85,2.10,2.58,2.82],[3.30,3.55,3.98,4.18],[4.36,4.56,5.80,6.05]]
for(let j=0;j<4;j++){
 const w=subWins[j]
 const fa=sstep(w[0],w[1],time)*(1-sstep(w[2],w[3],time))
 if(fa>0.01){
  c.save();c.globalAlpha=fa*0.92
  text(captions[j],480,488,27,'#EDE6D6','Songti SC',600)
  c.restore()
 }
}
```

### X1 · Hand-drawn

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Hand-drawn + 8-bit minis: dark serif title -> warm paper forge & bar-chart battle -> HI-SCORE finale
const PAPER='#f4f2ee',INK='#2b2a28',DARK='#1c1b1a',ACC='#D97757'
// Calm wobbly pen line helper (pen on paper, 2-2.4px)
function wLine(x1,y1,x2,y2,col=INK,w=2.2,seed=1){
 const segs=Math.max(4,Math.floor(Math.hypot(x2-x1,y2-y1)/26))
 c.beginPath();c.moveTo(x1,y1)
 for(let i=1;i<=segs;i++){
  const f=i/segs,jx=i<segs?(rand(seed+i*7)-.5)*2.1:0,jy=i<segs?(rand(seed+i*13)-.5)*2.1:0
  c.lineTo(x1+(x2-x1)*f+jx,y1+(y2-y1)*f+jy)
 }
 c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()
}
function wRect(x,y,w,h,col=INK,lw=2.2,seed=1){
 wLine(x,y,x+w,y,col,lw,seed+1);wLine(x+w,y,x+w,y+h,col,lw,seed+9)
 wLine(x+w,y+h,x,y+h,col,lw,seed+17);wLine(x,y+h,x,y,col,lw,seed+25)
}
// Outline cloud on empty paper
function cloud(x,y,sc=1,col=INK){
 local(x,y,0,()=>{
  c.scale(sc,sc)
  path('M-34 8C-44 8 -46 -8 -32 -10C-30 -24 -10 -28 0 -18C12 -28 32 -20 30 -6C42 -4 42 10 28 10Z',col,2)
 })
}
// 8-bit orange mascot sprite (idle / hop / hammer swing)
function mascot(x,y,sz,act=0,flip=1){
 const frame=Math.floor(time*7)%2
 const spr=[
  '0011111100',
  '0111111110',
  '1101111011',
  '1111111111',
  '0111111110',
  '0010000100',
  frame?'0100000010':'0010000100'
 ]
 local(x,y,0,()=>{
  c.scale(flip,1)
  spr.forEach((row,ry)=>{
   for(let rx=0;rx<row.length;rx++){
    const ch=row[rx]
    if(ch==='1')box((rx-5)*sz,(ry-7)*sz,sz+0.4,sz+0.4,ACC)
    else if(ch==='0'&&ry===2&&(rx===2||rx===7))box((rx-5)*sz,(ry-7)*sz,sz+0.4,sz+0.4,DARK)
   }
  })
  // Optional pixel hammer swinging on beat
  if(act===1){
   const sw=-0.65+1.15*Math.abs(sin(time*8.5))
   local(2.8*sz,-4.2*sz,sw,()=>{
    box(0,-14,3.5,16,INK);box(-6,-20,16,8,INK);box(-4,-18,12,4,ACC)
   })
  }
 })
}
// Torn paper mask edge along x
function tornClip(edgeX){
 c.beginPath();c.moveTo(edgeX,-10)
 for(let j=0;j<=42;j++){
  const py=-10+j*13.6,jag=(rand(j*5.3+4)-.5)*20
  c.lineTo(edgeX+jag,py)
 }
 c.lineTo(980,550);c.lineTo(980,-10);c.closePath()
}
// Draw Beat 1: Dark Title Card (0.0s - 1.95s, visible at 0.8s)
const cut1=phase(1.62,2.08)
if(cut1<0.99){
 bg(DARK)
 // Top-left mono level tag
 c.textAlign='left';c.fillStyle='rgba(244,242,238,.55)';c.font='600 12px "Menlo"'
 c.fillText('WORLD 1-1',48,46)
 c.textAlign='right';c.fillText('FRAME 01 / 03',912,46);c.textAlign='center'
 // Small italic serif "Introducing"
 const fIntro=phase(0.05,0.45)
 c.save();c.globalAlpha=fIntro
 text('Introducing',480,174,26,'rgba(244,242,238,.78)','Georgia',400)
 c.restore()
 // Large serif title typing in (finishes by 0.68s so 0.8s shows full title!) + accent version with hand underline
 const fullN='Craft Engine',shown=fullN.slice(0,Math.max(1,Math.ceil(fullN.length*phase(0.14,0.68))))
 c.textAlign='right'
 c.fillStyle=PAPER;c.font='600 66px "Georgia"'
 c.fillText(shown,586,256)
 const fVer=phase(0.46,0.78)
 c.save();c.globalAlpha=fVer
 c.textAlign='left';c.fillStyle=ACC;c.font='600 66px "Georgia"'
 c.fillText(' 2.5',590,256)
 c.restore()
 // Hand-drawn orange underline sweeping under "2.5"
 stroke('M598 274Q656 268 712 273',phase(0.54,1.02),ACC,3.4,false)
 // Warm script subline
 c.save();c.globalAlpha=phase(0.75,1.25)
 text('hand-drawn stories, built frame by frame',480,322,22,'rgba(244,242,238,.66)','Georgia',400)
 c.restore()
 // Thin chalk horizon at bottom with hopping 8-bit mascot
 wLine(110,432,850,432,'rgba(244,242,238,.36)',1.8,40)
 const mx=210+clamp(time/1.65)*520,hop=Math.abs(sin(time*11))*16
 mascot(mx,432-hop,4.2,0,1)
 // Tiny dotted pixel dust trail behind mascot
 for(let d=1;d<=4;d++)box(mx-22-d*14,424-(d%2)*4,4,4,'rgba(217,119,87,'+(0.55-d*0.11)+')')
}
// Draw Beat 2 & 3 on warm empty paper entering via torn-paper wipe
if(cut1>0.01){
 c.save()
 if(cut1<0.99){
  const ex=980-cut1*1020
  c.save();c.translate(-8,0);tornClip(ex);c.fillStyle='rgba(0,0,0,.32)';c.fill();c.restore()
  tornClip(ex);c.clip()
 }
 bg(PAPER)
 // Subtle paper grain dots (calm, no grid!)
 many(420,(i,a,b)=>dot(a*960,b*540,0.8,'rgba(43,42,40,.045)'))
 // Smooth virtual camera pan across a wide 2.6x paper stage:
 // t=2.3s -> panX=0 (Forge & Anvil) | t=3.8s -> panX=860 (Bar Chart Battle) | t=4.6s..5.6s -> panX=1720 (HI-SCORE & Ending)
 const pan12=phase(2.72,3.48),pan23=phase(3.98,4.46)
 const camX=pan12*860+pan23*860
 // Top-left WORLD indicator updates with each beat
 const worldTag=pan23>0.5?'WORLD 1-3':pan12>0.5?'WORLD 1-2':'WORLD 1-1'
 c.textAlign='left';c.fillStyle='rgba(43,42,40,.62)';c.font='600 12px "Menlo"'
 c.fillText(worldTag,46,44)
 c.textAlign='right';c.fillText(pan23>0.5?'FINAL STAGE':pan12>0.5?'BENCHMARK':'FORGE',914,44)
 c.textAlign='center'
 // Continuous calm ink horizon + grass tufts + floating outline clouds in world space
 c.save();c.translate(-camX,0)
 wLine(-40,424,2740,424,INK,2.3,12)
 // Grass tufts along horizon
 for(let gx=45;gx<2680;gx+=135){
  const gy=424,h=8+rand(gx)*8
  wLine(gx,gy,gx-5,gy-h,INK,1.8,gx);wLine(gx,gy,gx+1,gy-h-3,INK,1.8,gx+2);wLine(gx,gy,gx+6,gy-h+1,INK,1.8,gx+4)
 }
 // Drifting outline clouds
 cloud(175+sin(time*.4)*12,102,1.05,INK);cloud(560-sin(time*.35)*10,88,0.85,INK)
 cloud(1060+sin(time*.3)*10,96,0.95,INK);cloud(1520,108,0.8,INK)
 cloud(1920+sin(time*.4)*8,92,1.0,INK);cloud(2470,84,0.88,INK)
 // === SCENE A (x: 0..960, visible at 2.3s): Hand-drawn Forge, Anvil & 8-bit Mascot hammering ===
 // Tall ink stone furnace with glowing orange hearth fire (echoing 26.jpg X1!)
 wLine(112,424,112,262,INK,2.4,101);wLine(112,262,276,262,INK,2.4,102);wLine(276,262,276,424,INK,2.4,103)
 wLine(162,262,162,188,INK,2.2,104);wLine(226,262,226,188,INK,2.2,105);wLine(154,188,234,188,INK,2.2,106)
 // Chimney puff circles rising smoothly
 for(let k=0;k<3;k++){
  const puffY=166-((time*26+k*36)%88),puffR=7+k*4
  ring(194+sin(time*2+k)*9,puffY,puffR,'rgba(43,42,40,.42)',1.6)
 }
 // Hearth arch filled with dark + live flickering orange flame
 path('M148 424V344C148 310 240 310 240 344V424Z',DARK)
 const fl=1+0.12*sin(time*14)
 path('M166 424C164 388 184 360 194 '+(344-10*fl)+'C204 362 224 384 222 424Z',ACC)
 path('M180 424C180 398 190 384 194 '+(372-6*fl)+'C198 384 208 398 208 424Z',PAPER)
 // Hand-drawn ink anvil + heated glowing orange ingot bar
 path('M430 424L452 382H546L568 424Z',INK,2.4)
 path('M404 364H594L572 382H426Z',INK)
 box(456,352,86,11,ACC,2)
 // 8-bit mascot hammering at anvil + CLANG! action callout & sparks
 mascot(392,424,4.8,1,1)
 const hit=Math.abs(sin(time*8.5))
 if(hit>0.55){
  for(let sp=0;sp<6;sp++){
   const sa=-pi*0.85+sp*0.32,sr=16+hit*28
   wLine(478+cos(sa)*12,350+sin(sa)*12,478+cos(sa)*sr,350+sin(sa)*sr,ACC,2,sp+50)
  }
 }
 // Comic speech bubbles & editorial serif note
 local(498,274,-0.08,()=>text('CLANG!',0,0,24,ACC,'Menlo',800))
 wRect(324,118,212,48,INK,2,200);text('1. sketch each beat',430,148,17,INK,'Georgia',500)
 wRect(564,142,216,48,INK,2,210);text('2. forge clean ink',672,172,17,INK,'Georgia',500)
 // Right-side raw wood & gear pile
 wRect(710,360,96,64,INK,2.1,220);wLine(710,392,806,392,INK,1.8,221)
 // === SCENE B (x: 860..1820, visible at 3.8s): Hatched vs Solid Bar Comparison + Winning Mascot ===
 const bx=860
 const bGrow=phase(2.92,3.62)
 // Serif count-up headline & struck-through old time
 c.textAlign='left'
 c.fillStyle=INK;c.font='600 48px "Georgia"'
 c.fillText(Math.round(12*bGrow)+'× faster',bx+96,154)
 c.fillStyle='rgba(43,42,40,.52)';c.font='400 26px "Georgia"'
 c.fillText('48 min',bx+100,198)
 wLine(bx+94,191,bx+188,187,ACC,3,300)
 c.fillStyle=ACC;c.font='600 26px "Georgia"';c.fillText('→  4 min',bx+204,198)
 c.fillStyle='rgba(43,42,40,.72)';c.font='400 19px "Georgia"'
 c.fillText('one script replaces five manual passes',bx+100,234)
 c.textAlign='center'
 // Hatched ink bar (Old pipeline)
 const hOld=188*bGrow
 wRect(bx+504,424-hOld,96,hOld,INK,2.3,310)
 c.save();c.beginPath();c.rect(bx+504,424-hOld,96,hOld);c.clip()
 for(let d=-180;d<220;d+=14)line(bx+504+d,424-hOld,bx+504+d+140,424,'rgba(43,42,40,.28)',1.4)
 c.restore()
 text('MANUAL',bx+552,452,12,INK,'Menlo',700)
 text('48m',bx+552,424-hOld-14,16,INK,'Georgia',600)
 // Solid brand-accent winning bar (New pipeline)
 const hNew=114*bGrow
 box(bx+668,424-hNew,96,hNew,ACC,2)
 wRect(bx+668,424-hNew,96,hNew,INK,2.2,320)
 text('SCRIPTED',bx+716,452,12,ACC,'Menlo',700)
 text('4m',bx+716,424-hNew-14,18,ACC,'Georgia',700)
 // 8-bit mascot standing triumphantly on top of winning bar + tiny victory hop
 mascot(bx+716,424-hNew-Math.abs(sin(time*8))*7,4.5,0,-1)
 // Curved hand annotation arrow pointing to winning bar
 stroke('M'+(bx+390)+' 242Q'+(bx+570)+' 216 '+(bx+654)+' 298',phase(3.25,3.82),INK,2,false)
 // === SCENE C (x: 1720..2680, visible at 4.6s hero & 5.6s settle): Ending Lockup + Dark Pixel HI-SCORE Card ===
 const cx0=1720
 const fEnd=phase(4.15,4.55),fScore=phase(4.35,4.95),fSettle=phase(4.85,5.75)
 // Left side: Logo mark, serif title with hand underline, "available now" & spaced platforms
 c.save();c.globalAlpha=fEnd
 // Crisp hand-drawn square emblem + orange dot
 wRect(cx0+92,128,44,44,INK,2.4,400);dot(cx0+114,150,11,ACC)
 c.textAlign='left'
 c.fillStyle=INK;c.font='600 46px "Georgia"';c.fillText('Craft Engine',cx0+154,164)
 stroke('M'+(cx0+154)+' 184Q'+(cx0+292)+' 178 '+(cx0+416)+' 183',phase(4.28,4.68),ACC,3.4,false)
 c.fillStyle='rgba(43,42,40,.72)';c.font='italic 22px "Georgia"';c.fillText('available now — ready to ship',cx0+94,224)
 // Spaced platform list in mono
 c.fillStyle=INK;c.font='600 12px "Menlo"'
 c.fillText('MACOS   ·   CLI   ·   WEB CANVAS   ·   MCP',cx0+94,264)
 // Hand-drawn mini checklist
 ;['Single-file script','Zero keyframe drift','Deterministic 30fps'].forEach((item,idx)=>{
  const iy=310+idx*34
  wRect(cx0+94,iy-12,14,14,INK,1.8,420+idx)
  wLine(cx0+97,iy-5,cx0+101,iy,ACC,2.4,430+idx);wLine(cx0+101,iy,cx0+110,iy-11,ACC,2.4,440+idx)
  c.fillStyle=INK;c.font='500 16px "Georgia"';c.fillText(item,cx0+120,iy)
 })
 c.restore()
 // Right side: Dark pixel arcade HI-SCORE board (Signature #5)
 local(cx0+688,248,-0.025*(1-fSettle),()=>{
  c.save();c.shadowColor='rgba(28,27,26,.22)';c.shadowBlur=24;c.shadowOffsetY=10
  box(-172,-124,344,248,DARK,10);c.restore()
  frameBox(-162,-114,324,228,'rgba(244,242,238,.18)',1.5)
  text('HI-SCORE',0,-76,22,ACC,'Menlo',800)
  line(-134,-58,134,-58,'rgba(244,242,238,.2)',1.5)
  const scRows=[
   ['1ST','99,400','SCRIPT',ACC],
   ['2ND','42,800','BATCH',PAPER],
   ['3RD','18,200','MANUAL','rgba(244,242,238,.55)']
  ]
  scRows.forEach((r,idx)=>{
   const ry=-20+idx*46,cnt=idx===0?Math.round(99400*clamp(0.45+0.55*fScore+0.02*sin(time*6))):null
   c.textAlign='left';c.fillStyle=r[3];c.font='700 15px "Menlo"';c.fillText(r[0],-132,ry)
   c.textAlign='center';c.fillText(cnt?cnt.toLocaleString():r[1],0,ry)
   c.textAlign='right';c.fillText(r[2],132,ry)
  })
  c.textAlign='center'
  // Blinking arcade prompt bar at bottom of card
  const blink=Math.floor(time*3)%2===0
  box(-112,78,224,24,blink?ACC:'rgba(217,119,87,.22)',4)
  text('PRESS PLAY TO RENDER',0,95,11,blink?DARK:PAPER,'Menlo',800)
 })
 // 8-bit mascot walking cheerfully along the ending horizon across 4.6s -> 5.6s
 const endMx=cx0+170+fSettle*260,endHop=Math.abs(sin(time*9))*10
 mascot(endMx,424-endHop,4.6,0,1)
 // Tiny flag planted on horizon + victory spark pop when mascot reaches flag at 5.6s
 wLine(cx0+466,424,cx0+466,368,INK,2.2,490)
 path('M'+(cx0+466)+' 368L'+(cx0+506)+' 380L'+(cx0+466)+' 392Z',ACC)
 if(fSettle>0.55){
  const vp=clamp((fSettle-0.55)/0.45)
  c.save();c.globalAlpha=vp
  text('STAGE CLEAR!',cx0+420,350,13,ACC,'Menlo',800)
  for(let sp=0;sp<6;sp++){
   const sa=sp*pi/3+time*2
   box(cx0+446+cos(sa)*(16+vp*16),374+sin(sa)*(12+vp*12),5,5,sp%2?ACC:INK)
  }
  c.restore()
 }
 c.restore()
 c.restore()
}
```

### X2 · Brand motion graphics

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Brand motion graphics: single dark field #0c0b1d, crisp white steady-hand line art, purple accent #7c5cff, pain red #ff5d5d, camera cyan #38d6e6
const BG='#0c0b1d',INK='#f2f1f7',DIM='#8f8da8',PAIN='#ff5d5d',CYAN='#38d6e6',ACC='#7c5cff'
bg(BG)
// Subtle broadcast grid & quiet vignette (one continuous dark field across all 3 beats)
const vg=c.createRadialGradient(480,270,80,480,270,560)
vg.addColorStop(0,'rgba(124,92,255,0.08)');vg.addColorStop(1,'rgba(5,4,14,0.46)')
c.fillStyle=vg;c.fillRect(0,0,960,540)
for(let gx=64;gx<960;gx+=64)line(gx,0,gx,540,'rgba(242,241,247,.028)',1)
for(let gy=64;gy<540;gy+=64)line(0,gy,960,gy,'rgba(242,241,247,.028)',1)
// Steady hand-drawn line helper (subtle organic wobble, 2.5px)
function hLine(x1,y1,x2,y2,col=INK,w=2.5,sd=1){
 const n=Math.max(4,Math.floor(Math.hypot(x2-x1,y2-y1)/28))
 c.beginPath();c.moveTo(x1,y1)
 for(let i=1;i<=n;i++){
  const f=i/n,ox=i<n?(rand(sd+i*9)-.5)*1.6:0,oy=i<n?(rand(sd+i*15)-.5)*1.6:0
  c.lineTo(x1+(x2-x1)*f+ox,y1+(y2-y1)*f+oy)
 }
 c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()
}
function hBox(x,y,w,h,r=10,col=INK,lw=2.5){
 c.save();c.strokeStyle=col;c.lineWidth=lw;c.lineJoin='round'
 c.beginPath();c.roundRect(x,y,w,h,r);c.stroke();c.restore()
}
// Beat transition windows:
// Beat 1 (0.0-1.85s, visible 0.8s): Pain headline + line-art clock & manual + rising frustration gauge
// Beat 2A (1.85-3.15s, visible 2.3s): Line-art phone + mic waveform question + filled purple answer bubble
// Beat 2B (3.15-4.18s, visible 3.8s): Proof bar chart (hatched red pain bars vs tiny purple bar + 92% callout)
// Beat 3 (4.18-6.00s, visible 4.6s hero & 5.6s click): Wordmark + outline pill cloud + glowing CTA clicked by cursor
const b1=1-phase(1.68,1.98)
const b2a=phase(1.75,2.05)*(1-phase(2.96,3.24))
const b2b=phase(3.04,3.30)*(1-phase(4.02,4.28))
const b3=phase(4.12,4.42)
// === BEAT 1: PAIN + HAND-DRAWN CLOCK & FRUSTRATION GAUGE ===
if(b1>0.01){
 c.save();c.globalAlpha=b1
 c.textAlign='left'
 const w1=phase(0.05,0.32),w2=phase(0.28,0.56),w3=phase(0.52,0.82)
 c.fillStyle=INK;c.font='700 54px "Helvetica Neue"'
 if(w1>0.01){c.save();c.globalAlpha=b1*w1;c.fillText('Every rough cut',86,164+(1-w1)*16);c.restore()}
 if(w2>0.01){c.save();c.globalAlpha=b1*w2;c.fillText('still takes',86,232+(1-w2)*16);c.restore()}
 if(w3>0.01){c.save();c.globalAlpha=b1*w3;c.fillStyle=PAIN;c.fillText('forever.',366,232+(1-w3)*16);c.restore()}
 // Hand-drawn scribbled red oval circling "forever." cleanly
 stroke('M344 218C340 172 586 170 594 218C598 264 350 268 344 218',phase(0.62,1.15),PAIN,2.8,false)
 // Hand-drawn white line-art wall clock spinning rapidly on right
 local(756,220,0,()=>{
  ring(0,0,84,INK,2.6);ring(0,0,74,'rgba(242,241,247,.18)',1.2)
  for(let k=0;k<12;k++){
   const a=k*pi/6;hLine(cos(a)*66,sin(a)*66,cos(a)*77,sin(a)*77,INK,2,k*3)
  }
  const hr=time*1.8,mn=time*11.5
  hLine(0,0,cos(hr)*42,sin(hr)*42,INK,3.2,80)
  hLine(0,0,cos(mn)*60,sin(mn)*60,PAIN,2.6,90)
  dot(0,0,5,INK)
  // Stress tick marks radiating around clock
  for(let k=0;k<5;k++){
   const sa=-2.4+k*0.42;hLine(cos(sa)*96,sin(sa)*96,cos(sa)*110,sin(sa)*110,PAIN,2.2,k+20)
  }
 })
 // Small hand-drawn tangled timeline / manual icon below headline
 hBox(88,284,218,86,8,INK,2.2)
 hLine(104,312,286,312,'rgba(242,241,247,.35)',1.8,12)
 box(108,324,54,14,'rgba(255,93,93,.32)',3);box(170,324,42,14,'rgba(242,241,247,.16)',3);box(220,324,62,14,'rgba(255,93,93,.32)',3)
 hLine(108,354,242,354,'rgba(242,241,247,.25)',1.6,14)
 c.fillStyle=DIM;c.font='600 12px "Menlo"';c.fillText('TIMELINE REVISIONS · v14_final_FINAL',88,392)
 // Thin climbing Frustration gauge across bottom
 const frust=clamp(0.18+phase(0.15,1.55)*0.76)
 c.fillStyle=DIM;c.font='600 11px "Menlo"';c.fillText('FRUSTRATION',88,452)
 c.textAlign='right';c.fillStyle=PAIN;c.fillText(Math.round(frust*100)+'%',872,452)
 box(88,464,784,8,'rgba(242,241,247,.1)',4)
 box(88,464,784*frust,8,PAIN,4)
 c.textAlign='center';c.restore()
}
// === BEAT 2A: LINE-ART PHONE + LIVE MIC WAVEFORM + FILLED PURPLE ANSWER (echoes 26.jpg X2!) ===
if(b2a>0.01){
 c.save();c.globalAlpha=b2a
 // Line-art smartphone on left with cyan camera viewfinder corners
 const px=142,py=78,pw=196,ph=384
 hBox(px,py,pw,ph,26,INK,2.6)
 box(px+68,py+12,60,8,'rgba(242,241,247,.25)',4)
 // Inner storyboard grid inside phone
 hBox(px+16,py+40,pw-32,146,10,'rgba(242,241,247,.42)',1.8)
 // Cyan camera corners inside phone screen
 ;[[px+26,py+50,1,1],[px+pw-26,py+50,-1,1],[px+26,py+176,1,-1],[px+pw-26,py+176,-1,-1]].forEach(([x,y,dx,dy])=>{
  line(x,y,x+16*dx,y,CYAN,2.4);line(x,y,x,y+16*dy,CYAN,2.4)
 })
 // Animated subject bars inside viewfinder
 const scanY=py+56+((time*68)%110)
 line(px+26,scanY,px+pw-26,scanY,'rgba(56,214,230,.55)',1.5)
 dot(px+pw/2,py+114,22,'rgba(124,92,255,.22)');ring(px+pw/2,py+114,22,CYAN,1.8)
 // Two compact clip rows below phone screen
 hBox(px+16,py+202,pw-32,68,8,'rgba(242,241,247,.25)',1.6)
 box(px+28,py+218,74,10,'rgba(124,92,255,.55)',4);box(px+28,py+238,128,8,'rgba(242,241,247,.22)',4)
 hBox(px+16,py+284,pw-32,68,8,'rgba(242,241,247,.25)',1.6)
 box(px+28,py+300,92,10,'rgba(56,214,230,.45)',4);box(px+28,py+320,104,8,'rgba(242,241,247,.22)',4)
 // Right side: Headline + outline question bubble with live mic waveform + filled purple answer
 c.textAlign='left'
 c.fillStyle=DIM;c.font='600 12px "Menlo"';c.fillText('VOICE DIRECTION · LIVE',394,112)
 c.fillStyle=INK;c.font='700 36px "Helvetica Neue"';c.fillText('Speak the edit.',394,158)
 // Outline question bubble (2-tier clean layout: spoken prompt above live cyan waveform)
 const qIn=phase(1.92,2.28)
 c.save();c.globalAlpha=b2a*qIn
 hBox(394,186,474,108,16,INK,2.4)
 // Minimal line-art mic icon
 hBox(418,212,18,28,9,CYAN,2.2)
 ring(427,230,14,CYAN,2,0.15,pi-0.15);line(427,244,427,258,CYAN,2.2);line(419,258,435,258,CYAN,2.2)
 c.fillStyle=INK;c.font='600 17px "Helvetica Neue"';c.fillText('"Trim pauses & sync to the beat"',458,220)
 // Live animated audio waveform spanning cleanly underneath quote
 for(let i=0;i<36;i++){
  const wh=6+24*Math.abs(sin(time*7.5+i*0.46))*sin((i/35)*pi)
  box(458+i*10.2,260-wh/2,4.5,wh,CYAN,2)
 }
 c.restore()
 // Filled brand-accent answer bubble popping in
 const aIn=phase(2.26,2.62)
 c.save();c.globalAlpha=b2a*aIn
 box(434,316+(1-aIn)*14,434,110,ACC,16)
 c.fillStyle='#ffffff';c.font='700 20px "Helvetica Neue"';c.fillText('18 pauses removed · 48s cut ready',462,360+(1-aIn)*14)
 c.fillStyle='rgba(255,255,255,.78)';c.font='600 12px "Menlo"';c.fillText('CAPTIONS LOCKED  ·  GRADE MATCHED  ·  0.9s',462,394+(1-aIn)*14)
 c.restore()
 c.textAlign='center';c.restore()
}
// === BEAT 2B: LINE-ART PROOF BAR CHART (echoes 26.jpg X2 frame 3!) ===
if(b2b>0.01){
 c.save();c.globalAlpha=b2b
 const gGrow=phase(3.14,3.68)
 c.textAlign='left'
 c.fillStyle=DIM;c.font='600 12px "Menlo"';c.fillText('BENCHMARK · TIME TO FINISHED VIDEO',92,88)
 c.fillStyle=INK;c.font='700 34px "Helvetica Neue"';c.fillText('From hours of scrubbing to',92,132)
 c.fillStyle=ACC;c.fillText('minutes.',544,132)
 // Baseline
 hLine(92,436,568,436,INK,2.2,55)
 const bars=[
  {lbl:'Assembly',val:'4.2h',h:212,pain:true},
  {lbl:'Subtitles',val:'2.6h',h:146,pain:true},
  {lbl:'Color',val:'1.8h',h:104,pain:true},
  {lbl:'Kinetix',val:'4m',h:28,pain:false}
 ]
 bars.forEach((b,idx)=>{
  const bx=126+idx*112,bh=b.h*gGrow,by=436-bh
  if(b.pain){
   hBox(bx,by,70,bh,4,PAIN,2.2)
   c.save();c.beginPath();c.rect(bx,by,70,bh);c.clip()
   for(let d=-220;d<220;d+=12)line(bx+d,by,bx+d+120,436,'rgba(255,93,93,.34)',1.4)
   c.restore()
  }else{
   box(bx,by,70,bh,ACC,4);hBox(bx,by,70,bh,4,INK,2)
  }
  c.textAlign='center'
  text(b.val,bx+35,by-12,14,b.pain?PAIN:ACC,'Menlo',700)
  text(b.lbl,bx+35,462,12,b.pain?DIM:INK,'Helvetica Neue',600)
 })
 // Big glowing accent number on right + hand-drawn swoosh
 c.textAlign='left'
 c.fillStyle=ACC;c.font='800 108px "Helvetica Neue"';c.fillText(Math.round(92*gGrow)+'%',616,296)
 stroke('M618 318Q728 308 846 322',phase(3.45,3.88),INK,3,false)
 c.fillStyle=INK;c.font='600 20px "Helvetica Neue"';c.fillText('less manual timeline work',620,362)
 c.fillStyle=DIM;c.font='600 12px "Menlo"';c.fillText('MEASURED ACROSS 120 CREATOR REELS',620,392)
 c.textAlign='center';c.restore()
}
// === BEAT 3: WORDMARK + PILL CLOUD + GLOWING CTA CLICKED BY CURSOR (4.6s Hero & 5.6s Click) ===
if(b3>0.01){
 c.save();c.globalAlpha=b3
 // Soft purple spotlight behind hero CTA
 shade(480,256,280,'#7c5cff30')
 // Outline pill tag cloud across upper row (one filled accent pill!)
 const pills=[
  {t:'Zero Keyframes',x:196,y:106,w:152,fill:false},
  {t:'Live Captions',x:368,y:96,w:136,fill:false},
  {t:'Instant Export',x:526,y:104,w:146,fill:true},
  {t:'Beat Synced',x:694,y:98,w:132,fill:false}
 ]
 pills.forEach((p,idx)=>{
  const pf=phase(4.15+idx*0.08,4.48+idx*0.08)
  const py=p.y+(1-pf)*14+sin(time*2.2+idx)*2.5
  c.save();c.globalAlpha=b3*pf
  if(p.fill)box(p.x-p.w/2,py-16,p.w,32,ACC,16)
  else hBox(p.x-p.w/2,py-16,p.w,32,16,'rgba(242,241,247,.38)',1.8)
  text(p.t,p.x,py+5,13,p.fill?'#ffffff':INK,'Helvetica Neue',600)
  c.restore()
 })
 // Bold brand wordmark with accent full stop + white hand swoosh
 c.textAlign='center'
 text('kinetix',462,256,88,INK,'Helvetica Neue',800)
 dot(612,247,9.5,ACC)
 stroke('M322 280Q480 264 636 278',phase(4.26,4.72),INK,3.2,false)
 text('Direct every cut in plain language',480,324,21,'rgba(242,241,247,.76)','Helvetica Neue',500)
 // Glowing pill CTA button that cursor moves to and clicks at 5.2s -> pressed state at 5.6s
 const clickP=phase(5.12,5.36),clicked=phase(5.26,5.55)
 const btnScale=1-0.06*sin(clickP*pi)
 local(480,396,0,()=>{
  c.scale(btnScale,btnScale)
  c.save();c.shadowColor=clicked>0.5?CYAN:ACC;c.shadowBlur=28+clicked*12
  box(-128,-28,256,56,clicked>0.5?'#6445f0':ACC,28)
  c.restore()
  if(clicked>0.1)hBox(-128,-28,256,56,28,CYAN,2)
  text(clicked>0.5?'Workspace Ready  ✓':'Start free trial  →',0,7,18,'#ffffff','Helvetica Neue',700)
 })
 // Click ripple ring at 5.25s..5.85s
 const rip=phase(5.22,5.88)
 if(rip>0&&rip<1){
  c.save();c.globalAlpha=(1-rip)*0.75
  ring(480,396,42+rip*92,CYAN,2.2);c.restore()
 }
 // Free-to-try URL line
 text('Free to try · kinetix.studio',480,468,13,DIM,'Menlo',600)
 // Animated cursor gliding from bottom-right onto CTA button and clicking
 const curM=phase(4.42,5.15)
 const curX=728-curM*186,curY=496-curM*84
 c.save();c.translate(curX,curY)
 path('M0 0L0 24L6.5 18.5L11.5 28L15.5 26L10.5 16.5L19 16.5Z',INK)
 path('M0 0L0 24L6.5 18.5L11.5 28L15.5 26L10.5 16.5L19 16.5Z',BG,1.4)
 c.restore()
 c.restore()
}
```

### X3 · Sand art

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Sand art chronicle: parchment backlit table #f3dcae->#9b7648, grainy dark-brown sand silhouettes #2e2014, sunburst rays, wind-blown grain transitions
const SAND='#2e2014',SAND2='#47311d'
// Backlit parchment light table radial gradient
const tbl=c.createRadialGradient(480,256,36,480,270,560)
tbl.addColorStop(0,'#f7e5be');tbl.addColorStop(0.55,'#d9b47a');tbl.addColorStop(1,'#8c663c')
bg(tbl)
// Subtle parchment fiber & fine backlit warmth (keeping top-left caption patch clear!)
many(950,(i,a,b)=>{
 const x=a*960,y=b*540
 if(x<290&&y<130)return
 dot(x,y,0.75+rand(i+3)*1.1,i%3?'rgba(116,80,40,.085)':'rgba(255,244,214,.09)')
})
// Helper: draw grainy dark-sand solid silhouette + soft stippled sand rim
function sandPath(d,alpha=1){
 c.save();c.globalAlpha=alpha
 c.shadowColor='rgba(46,32,20,.52)';c.shadowBlur=7
 path(d,SAND)
 c.restore()
}
// Helper: radiating backlit sunburst rays behind silhouettes (signature #5, echoing 26.jpg X3!)
function sunburst(cx,cy,rot,alpha){
 c.save();c.globalAlpha=alpha
 for(let i=0;i<18;i++){
  const a=rot+i*(pi/9)
  c.beginPath();c.moveTo(cx,cy)
  c.lineTo(cx+cos(a)*760,cy+sin(a)*760)
  c.lineTo(cx+cos(a+0.085)*760,cy+sin(a+0.085)*760)
  c.closePath()
  c.fillStyle='rgba(255,246,214,0.22)';c.fill()
 }
 c.restore()
}
// Helper: swirling sand-grain wind transition sweep
function sandSweep(p){
 if(p<=0.01||p>=0.99)return
 const env=sin(p*pi)
 many(520,(i,a,b)=>{
  const sx=((a*1160+p*780)%1100)-70
  const sy=b*540+sin(a*9+p*6)*34
  const sz=1.1+rand(i+17)*2.6
  dot(sx,sy,sz,'rgba(46,32,20,'+(env*(0.28+rand(i)*0.55)).toFixed(3)+')')
 })
}
// Clean serif year & italic caption on top-left clear table patch (Rule: keep patch clear!)
function eraCaption(yr,sub,alpha){
 if(alpha<=0.01)return
 c.save();c.globalAlpha=alpha
 // Soft light halo ensuring crystal legibility
 const lg=c.createRadialGradient(132,76,12,132,76,165)
 lg.addColorStop(0,'rgba(247,229,190,0.72)');lg.addColorStop(1,'rgba(247,229,190,0)')
 c.fillStyle=lg;c.fillRect(0,0,340,160)
 c.textAlign='left'
 c.fillStyle=SAND;c.font='500 44px "Georgia"'
 c.fillText(yr,48,74)
 c.fillStyle=SAND2;c.font='italic 19px "Georgia"'
 c.fillText(sub,50,104)
 c.textAlign='center';c.restore()
}
// 3-Era timeline windows:
// Era 1 (0.0-1.95s, 0.8s frame): 1998 Night Viaduct & Steam Train
// Era 2 (1.95-3.95s, 2.3s & 3.8s frames): 2012 Harbor Lighthouse & Climbing Propeller Plane
// Era 3 (3.95-6.00s, 4.6s hero & 5.6s star-emblem bloom): 2026 Sunburst Pine Ridge, Watchtower & Ring of Carved Stars
const e1=1-phase(1.62,2.04)
const e2=phase(1.78,2.16)*(1-phase(3.72,4.12))
const e3=phase(3.90,4.34)
// === ERA 1: 1998 NIGHT SKY CUTOUT, ARCHED VIADUCT & STEAM TRAIN ===
if(e1>0.01){
 c.save();c.globalAlpha=e1
 // Carved dark-sand night sky canopy along top right (leaves top-left caption patch 100% clear!)
 sandPath('M352 0H960V212Q818 156 676 176Q520 198 416 112Q372 74 352 0Z',0.88)
 // Luminous crescent moon & pinhole stars cut out of the dark sand sky
 dot(768,94,32,'#f7e5be');dot(782,86,27,SAND)
 ;[[524,62,2.8],[604,108,2.2],[662,48,3.2],[702,132,2.1],[854,68,2.9],[892,136,2.4],[448,46,2.2]].forEach(([sx,sy,sr],k)=>{
  dot(sx,sy,sr*(0.8+0.25*sin(time*4+k)),'#fff5d6')
 })
 // Distant soft sand dunes
 sandPath('M0 398Q240 342 520 374Q760 402 960 356V540H0Z',0.58)
 // Solid dark-sand stone arched viaduct bridge across frame
 sandPath('M0 326H960V354H0Z',0.95)
 for(let ax=52;ax<960;ax+=152){
  sandPath('M'+ax+' 350H'+(ax+34)+'V540H'+ax+'Z',0.95)
  sandPath('M'+(ax+30)+' 350Q'+(ax+92)+' 350 '+(ax+92)+' 406V350Z',0.92)
  sandPath('M'+(ax+154)+' 350Q'+(ax+92)+' 350 '+(ax+92)+' 406V350Z',0.92)
 }
 // Moving steam train silhouette crossing bridge left-to-right
 const tx=120+time*245
 local(tx,326,0,()=>{
  // Locomotive + tender + 3 carriages
  path('M-22 0V-26H22V-36H42V-26H52V0ZM28 -36V-48H38V-36Z',SAND)
  for(let cIdx=1;cIdx<=3;cIdx++){
   const cx0=-22-cIdx*84
   box(cx0,-24,74,22,SAND,2)
   for(let w=0;w<4;w++)box(cx0+10+w*15,-18,9,8,'#f3dcae',1)
  }
 })
 // Granular drifting steam-smoke specks billowing from chimney
 for(let s=0;s<46;s++){
  const age=(s/46)
  const sx=tx+33-age*168+sin(time*3+s)*8
  const sy=276-age*64+(rand(s*5)-.5)*22*age
  dot(sx,sy,1.5+age*3.8,'rgba(46,32,20,'+((1-age)*0.48).toFixed(3)+')')
 }
 // Foreground grainy dark sand bank
 sandPath('M0 468Q310 438 620 466Q810 482 960 448V540H0Z',0.96)
 c.restore()
 eraCaption('1998','The first midnight train across the river',e1)
}
// === ERA 2: 2012 HARBOR SUNBURST, LIGHTHOUSE & CLIMBING PROPELLER PLANE ===
if(e2>0.01){
 c.save();c.globalAlpha=e2
 sunburst(640,320,time*0.08,0.85)
 // Radiant glowing sun disc behind harbor
 shade(640,320,175,'#fff7dcbb');dot(640,320,52,'#fff6d4')
 // Distant headland & harbor lighthouse silhouette on right
 sandPath('M0 402Q190 364 380 398Q560 426 740 368Q860 330 960 364V540H0Z',0.72)
 sandPath('M742 368L756 226H782L796 368ZM748 226H790L769 202Z',0.96)
 box(762,238,14,16,'#fff6d4',2)
 // Granular shimmering water specks across harbor bay
 many(260,(i,a,b)=>{
  const wx=a*960,wy=412+b*118
  dot(wx+sin(time*2+b*10)*6,wy,1.2+rand(i)*2.4,i%4===0?'rgba(255,244,208,.48)':'rgba(46,32,20,.42)')
 })
 // Climbing propeller plane moving cleanly from left (2.3s) to upper right (3.8s)
 const flyP=clamp((time-1.92)/1.95)
 const plx=150+flyP*640,ply=298-flyP*156-sin(flyP*pi)*24
 local(plx,ply,-0.24+flyP*0.06,()=>{
  path('M-46 2L-14 -6L42 -2L52 4L42 10L-14 8L-42 12L-48 -14L-34 -14L-28 0Z',SAND)
  path('M-4 -4L14 -30L28 -28L16 -2Z',SAND)
  path('M-6 8L12 26L22 24L12 8Z',SAND)
  // Spinning propeller blur line
  line(54,-14,54,18,'rgba(46,32,20,.55)',2)
 })
 // Granular contrail specks trailing behind plane
 for(let k=0;k<48;k++){
  const tLag=k/48,cxp=plx-46-tLag*230,cyp=ply+6+tLag*62+(rand(k*11)-.5)*11*tLag
  dot(cxp,cyp,1.2+rand(k)*2.1,'rgba(46,32,20,'+((1-tLag)*0.42).toFixed(3)+')')
 }
 // Tiny sand-bird flock gliding near sun
 for(let b=0;b<5;b++){
  const bx=430+b*32+flyP*84,by=186+sin(b*1.7)*22-flyP*18
  bird(bx,by,0.42,SAND)
 }
 // Foreground rocky pier silhouette
 sandPath('M0 448H278L304 476H0Z',0.95)
 sandPath('M0 478Q380 456 760 486L960 470V540H0Z',0.96)
 c.restore()
 eraCaption('2012','Paper wings climbing over the harbor',e2)
}
// === ERA 3: 2026 SUNBURST WATCHTOWER, PINE RIDGE & CARVED STAR-EMBLEM FINALE (4.6s hero & 5.6s bloom) ===
if(e3>0.01){
 c.save();c.globalAlpha=e3
 const bloom3=phase(4.85,5.95)
 sunburst(480,256,time*0.11,0.95)
 shade(480,256,230,'#fff9e0cc')
 // Outer dark-sand vignette arch with carved ring of glowing stars (Signature #7!)
 sandPath('M0 0H960V540H0ZM480 62A194 194 0 1 0 480 450A194 194 0 1 0 480 62Z',0.0)
 // Soft symmetrical dark-sand corner frames leaving glowing sunburst arena wide open
 sandPath('M0 0H310Q138 68 78 260Q44 370 0 420Z',0.56)
 sandPath('M960 0H650Q822 68 882 260Q916 370 960 420Z',0.56)
 // Ring of 24 carved luminous stars orbiting around center emblem (blooms brighter toward 5.6s)
 for(let s=0;s<24;s++){
  const sa=s*(pi*2/24)+time*0.16,sr=182+bloom3*18
  const sx=480+cos(sa)*sr*1.12,sy=254+sin(sa)*sr*0.88
  const tw=0.65+0.35*sin(time*4.5+s)
  dot(sx,sy,2.6+tw*2.1+bloom3*1.2,'rgba(255,248,220,'+(0.92*tw).toFixed(3)+')')
 }
 // Solid dark-sand mountain pine ridge & watchtower silhouette at bottom half
 sandPath('M0 392Q200 326 376 352Q510 374 634 328Q800 296 960 368V540H0Z',0.94)
 // Pines sculpted in dark sand along ridge
 ;[[186,356,56],[232,344,68],[274,354,48],[694,332,62],[742,324,74],[792,338,54]].forEach(([px,py,ph])=>{
  sandPath('M'+px+' '+(py-ph)+'L'+(px-ph*0.36)+' '+py+'H'+(px+ph*0.36)+'Z',0.96)
 })
 // Quiet silhouetted wooden lookout gazebo & two figures looking into sunburst
 sandPath('M434 364V292H444V364ZM516 364V292H526V364ZM420 296L480 264L540 296Z',0.98)
 dot(468,318,6.5,SAND);box(462,325,12,28,SAND,4)
 dot(493,322,5.8,SAND);box(488,328,10,25,SAND,4)
 // Rising golden sand dust motes & radial celebratory sparks toward 5.6s
 many(64,(i,a,b)=>{
  const mx=140+a*680,my=410-((b*320+time*26*(0.5+a))%350)
  dot(mx+sin(time*2+i)*9,my,1.2+a*2.1,'rgba(255,246,210,'+(0.52+bloom3*0.35).toFixed(3)+')')
 })
 // Center serif chronicle emblem cleanly framed inside glowing sunburst
 text('CHRONICLE',480,142,13,SAND2,'Georgia',500)
 text('1998 — 2026',480,194,50,SAND,'Georgia',500)
 text('Every grain carries the road we walked',480,228,19,SAND2,'Georgia',400)
 c.restore()
}
// Wind-blown sand-grain scene sweeps between eras
sandSweep(clamp((time-1.66)/0.44))
sandSweep(clamp((time-3.74)/0.44))
// Wooden light-table perimeter bevel shadow
frameBox(14,14,932,512,'rgba(46,32,20,.24)',10)
```

### X4 · Lyric music video

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Educational technical lyric music video: dark navy #0b0f1e grid, flat 2px diagrams, bottom sung lyric under hairline
const BG='#0b0f1e',CARD='#121832',INK='#e9edf6',DIM='#5e6886'
const CYAN='#35d0e6',PINK='#ff5cc8',YEL='#ffc53a',GRN='#4ade80'
bg(BG)
// Subtle precision grid & radial vignette in every scene (Signature #1)
for(let x=40;x<960;x+=40)line(x,0,x,540,'rgba(233,237,246,.038)',1)
for(let y=40;y<540;y+=40)line(0,y,960,y,'rgba(233,237,246,.038)',1)
const vg=c.createRadialGradient(480,256,120,480,270,560)
vg.addColorStop(0,'rgba(53,208,230,0.05)');vg.addColorStop(1,'rgba(4,6,14,0.58)')
c.fillStyle=vg;c.fillRect(0,0,960,540)
// Top thin song progress line (Signature #2)
box(0,0,960,4,'rgba(233,237,246,.08)')
const beat=time*2 // 120 BPM
const beatPulse=Math.pow(1-(beat%1),2.6)
// Section timeline:
// 0.0-1.85s (0.8s): VERSE 1 · node pipeline + JSON card (CYAN)
// 1.85-3.10s (2.3s): CHORUS · brand palette & beat bars (PINK, echoing 27.jpg X4!)
// 3.10-4.18s (3.8s): CHORUS II · crossing curves & stopwatch (YEL)
// 4.18-6.00s (4.6s hero & 5.6s pulse): OUTRO · glowing ring & song title ♪ Signals in Motion ♪ (GRN/CYAN)
const secIdx=time<1.85?0:time<3.10?1:time<4.18?2:3
const secMeta=[
 {tag:'VERSE 1 · how prompts become timed nodes',col:CYAN,s:0.0,e:1.85,words:['Every','beat','locks','a','vector','to','the','grid']},
 {tag:'CHORUS · palette and rhythm from the score',col:PINK,s:1.85,e:3.10,words:['Palette','and','tempo','flow','from','the','brand']},
 {tag:'CHORUS 2 · frame budget vs render speed',col:YEL,s:3.10,e:4.18,words:['Curves','cross','clean','when','clocks','align']},
 {tag:'OUTRO · ♪ Signals in Motion ♪',col:GRN,s:4.18,e:6.00,words:['Every','frame','is','math','you','can','hear']}
]
const cur=secMeta[secIdx]
box(0,0,960*clamp(u),4,cur.col)
// Top-left mono section label & top-right song title
c.textAlign='left';c.fillStyle=cur.col;c.font='600 12px "Menlo"'
c.fillText(cur.tag,40,36)
c.textAlign='right';c.fillStyle='rgba(233,237,246,.55)';c.font='600 12px "Menlo"'
c.fillText('SIGNALS IN MOTION · 120 BPM',920,36)
c.textAlign='center'
// Helper: crisp flat diagram card (2px border, 10px radius, zero hand wobble)
function card(x,y,w,h,bd='rgba(233,237,246,.22)',bgc=CARD){
 box(x,y,w,h,bgc,10)
 c.save();c.strokeStyle=bd;c.lineWidth=2;c.beginPath();c.roundRect(x,y,w,h,10);c.stroke();c.restore()
}
// Helper: travelling glowing pulse dot along horizontal connector
function pulseConn(x1,y1,x2,y2,col,p){
 line(x1,y1,x2,y2,'rgba(233,237,246,.22)',2)
 const px=x1+(x2-x1)*p,py=y1+(y2-y1)*p
 shade(px,py,16,col+'55');dot(px,py,4.5,col)
}
// === SECTION 0 (0.8s): NODE PIPELINE + JSON TIMING CARD ===
if(secIdx===0){
 const f0=phase(0.05,0.45),tP=(time*1.35)%1
 c.save();c.globalAlpha=f0
 // 3 connected node boxes
 const nodes=[{t:'SCRIPT',s:'4 beats',x:126},{t:'BEAT MAP',s:'120 bpm',x:388},{t:'VECTOR',s:'30 fps',x:650}]
 pulseConn(310,196,388,196,CYAN,tP)
 pulseConn(572,196,650,196,CYAN,(tP+0.5)%1)
 nodes.forEach((nd,idx)=>{
  const act=idx===Math.floor(beat)%3
  card(nd.x,148,184,96,act?CYAN:'rgba(233,237,246,.25)')
  text(nd.t,nd.x+92,192,18,act?CYAN:INK,'Helvetica Neue',700)
  text(nd.s,nd.x+92,218,12,DIM,'Menlo',600)
 })
 // Clean JSON schema card centered underneath
 card(256,282,448,118,'rgba(53,208,230,.38)')
 c.textAlign='left';c.font='600 13px "Menlo"'
 c.fillStyle=DIM;c.fillText('{',282,312)
 c.fillStyle=CYAN;c.fillText('"tempo"',306,334);c.fillStyle=INK;c.fillText(': 120,   ',366,334)
 c.fillStyle=CYAN;c.fillText('"frame"',438,334);c.fillStyle=INK;c.fillText(': '+String(Math.floor(time*30)).padStart(3,'0')+',',496,334)
 c.fillStyle=CYAN;c.fillText('"accent"',306,358);c.fillStyle=YEL;c.fillText(': "#35d0e6",',374,358)
 c.fillStyle=CYAN;c.fillText('"sync"',306,382);c.fillStyle=GRN;c.fillText(': true',358,382)
 c.fillStyle=DIM;c.fillText('}',676,382)
 c.textAlign='center';c.restore()
}
// === SECTION 1 (2.3s): CHORUS BRAND -> PALETTE SWATCHES & PROBABILITY BARS (echoes 27.jpg X4!) ===
if(secIdx===1){
 const f1=phase(1.86,2.15),pTrav=((time-1.85)*1.4)%1
 c.save();c.globalAlpha=f1
 text('Palette and fonts come from the brand',480,108,16,INK,'Helvetica Neue',600)
 // Left BRAND node connected to 5 crisp accent swatch tiles (directly echoing 27.jpg X4!)
 card(104,178,166,76,PINK)
 text('BRAND',187,223,18,PINK,'Helvetica Neue',700)
 pulseConn(270,216,386,216,PINK,pTrav)
 const sw=[CYAN,PINK,YEL,GRN,INK]
 sw.forEach((col,i)=>{
  const sx=396+i*90,pop=phase(1.92+i*0.07,2.16+i*0.07)
  const sc=1+(i===Math.floor(beat)%5?0.08*beatPulse:0)
  local(sx+32,216,0,()=>{
   c.scale(sc*pop,sc*pop)
   box(-30,-30,60,60,col,10)
   if(i===1)frameBox(-34,-34,68,68,PINK,2)
  })
  text(['CYAN','PINK','GOLD','MINT','INK'][i],sx+32,268,10,DIM,'Menlo',600)
 })
 // Bottom probability / tempo energy bars
 card(184,296,592,112,'rgba(255,92,200,.32)')
 const barLbls=['SYNTH','KICK','SNARE','BASS','CHORD','PULSE']
 barLbls.forEach((bl,i)=>{
  const val=0.32+0.64*Math.abs(sin(time*4.6+i*0.95))
  const bx=214+i*92
  box(bx,378-val*56,48,val*56,i%2===0?PINK:CYAN,5)
  text(bl,bx+24,398,10,DIM,'Menlo',600)
 })
 c.restore()
}
// === SECTION 2 (3.8s): CROSSING-CURVES CHART & LIVE STOPWATCH ===
if(secIdx===2){
 const f2=phase(3.12,3.40),drawP=phase(3.16,3.88)
 c.save();c.globalAlpha=f2
 // Left card: Crossing curves chart
 card(86,104,506,304,'rgba(255,197,58,.42)')
 c.textAlign='left';c.fillStyle=YEL;c.font='600 12px "Menlo"';c.fillText('FRAME BUDGET VS RENDER LOAD',112,136)
 // Internal axes
 line(122,366,558,366,'rgba(233,237,246,.22)',1.5);line(122,158,122,366,'rgba(233,237,246,.22)',1.5)
 // Curve A (cyan rising efficiency)
 c.beginPath()
 for(let i=0;i<=40;i++){
  const k=i/40*drawP,cxp=122+k*432,cyp=348-Math.pow(k,1.45)*168
  i?c.lineTo(cxp,cyp):c.moveTo(cxp,cyp)
 }
 c.strokeStyle=CYAN;c.lineWidth=3;c.stroke()
 // Curve B (yellow falling latency)
 c.beginPath()
 for(let i=0;i<=40;i++){
  const k=i/40*drawP,cxp=122+k*432,cyp=174+Math.pow(k,1.25)*170
  i?c.lineTo(cxp,cyp):c.moveTo(cxp,cyp)
 }
 c.strokeStyle=YEL;c.lineWidth=3;c.stroke()
 // Glowing intersection node
 if(drawP>0.55){
  shade(352,262,28,YEL+'55');dot(352,262,6.5,YEL);ring(352,262,14+beatPulse*6,YEL,1.8)
  c.fillStyle=INK;c.font='700 12px "Menlo"';c.fillText('SYNC POINT · 16.6ms',372,256)
 }
 // Right card: Glowing digital stopwatch + live beat indicator
 card(622,104,252,304,'rgba(233,237,246,.24)')
 ring(748,224,68,'rgba(233,237,246,.14)',4)
 ring(748,224,68,YEL,4,-pi/2,-pi/2+pi*2*clamp(u))
 text('00:0'+time.toFixed(1),748,233,26,INK,'Menlo',700)
 text('CLOCK LOCKED',748,332,12,YEL,'Menlo',700)
 text('0 DROPPED FRAMES',748,358,11,DIM,'Menlo',600)
 c.textAlign='center';c.restore()
}
// === SECTION 3 (4.6s Hero Thumbnail & 5.6s Outro Pulse): GLOWING RING + SONG TITLE ===
if(secIdx===3){
 const f3=phase(4.20,4.52),outSpin=time*0.55
 c.save();c.globalAlpha=f3
 // Ambient concentric glow behind ring
 shade(480,224,210,'#35d0e628');shade(480,224,140,'#4ade8022')
 // Concentric precision rings + 48 radial beat-reactive ticks
 ring(480,224,126,'rgba(233,237,246,.14)',2)
 ring(480,224,126,CYAN,2.8,outSpin,outSpin+pi*1.25)
 ring(480,224,142,GRN,2,-outSpin*0.8,-outSpin*0.8+pi*0.9)
 for(let k=0;k<48;k++){
  const a=k*(pi*2/48)+outSpin*0.3
  const amp=8+18*Math.abs(sin(time*4.8+k*0.42))*(0.6+0.4*beatPulse)
  const r0=150
  line(480+cos(a)*r0,224+sin(a)*r0,480+cos(a)*(r0+amp),224+sin(a)*(r0+amp),k%4===0?GRN:CYAN,2)
 }
 // Center lockup inside glowing ring (Signature #6)
 text('BEAT ENGINE',480,222,32,INK,'Helvetica Neue',800)
 text('an educational music video',480,252,13,CYAN,'Menlo',600)
 // Flanking compact metric pills (flip to LIVE LOCKED / LOOP READY after 5.1s!)
 const finSw=phase(5.05,5.35)
 card(78,192,188,64,finSw>0.5?CYAN:'rgba(53,208,230,.38)')
 text(finSw>0.5?'SYNC 100%':'120 BPM',172,222,18,CYAN,'Menlo',700);text(finSw>0.5?'BEAT LOCKED':'EXACT QUANTIZE',172,242,10,DIM,'Menlo',600)
 card(694,192,188,64,finSw>0.5?GRN:'rgba(74,222,128,.38)')
 text(finSw>0.5?'LOOP READY':'4 ACCENTS',788,222,18,GRN,'Menlo',700);text(finSw>0.5?'180 / 180 FRAMES':'LIVE TELEMETRY',788,242,10,DIM,'Menlo',600)
 // Song title between ♪ marks
 text('♪  Signals in Motion  ♪',480,414,16,YEL,'Menlo',700)
 c.restore()
}
// Bottom hairline + karaoke sung lyric line (Signature #3: sung words bright, rest dim!)
line(64,452,896,452,'rgba(233,237,246,.16)',1)
const segProg=clamp((time-cur.s)/(cur.e-cur.s)*1.12)
const words=cur.words
c.font='700 26px "Helvetica Neue"'
const gap=12,widths=words.map(w=>c.measureText(w).width)
const totalW=widths.reduce((a,b)=>a+b,0)+gap*(words.length-1)
let wx=480-totalW/2
c.textAlign='left'
words.forEach((w,i)=>{
 const lit=i/words.length<=segProg
 const isCurr=Math.floor(segProg*words.length)===i
 c.fillStyle=lit?INK:DIM
 c.fillText(w,wx,494)
 if(isCurr)box(wx,504,widths[i],3,cur.col,1.5)
 wx+=widths[i]+gap
})
c.textAlign='center'
```

### X5 · Beat-synced footage

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Beat-synced promo: warm light stage #f7f3ef hook -> UI prompt click -> dark stage #0b0b0c vertical clip wall scan -> 3D carousel & phone campaign -> big stats & 3-word ticker
const LIGHT='#f7f3ef',PEACH='#ffd9c4',DARK='#0b0b0c',ACC='#ff5a1f',GRN='#22c55e'
// 120 BPM downbeat punch (every 0.5s)
const bLen=0.5,bIdx=Math.floor(time/bLen),bf=(time%bLen)/bLen
const punch=1+0.045*Math.pow(1-bf,3.2)
// Helper: render a distinct rich 9:16 vertical clip miniature inside (x,y,w,h)
function miniClip(x,y,w,h,kind,bright=1,score=''){
 c.save()
 c.beginPath();c.roundRect(x,y,w,h,10);c.clip()
 if(kind===0){
  // Sunset coastal road
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#ff7e47');g.addColorStop(0.55,'#2a1c3b');g.addColorStop(1,'#101018')
  c.fillStyle=g;c.fillRect(x,y,w,h)
  dot(x+w*0.5,y+h*0.42,w*0.24,'#ffd27d')
  path('M'+x+' '+(y+h*0.64)+'L'+(x+w)+' '+(y+h*0.58)+'V'+(y+h)+'H'+x+'Z','#151624')
  line(x+w*0.5,y+h*0.62,x+w*0.3,y+h,'#ff5a1f',2);line(x+w*0.5,y+h*0.62,x+w*0.7,y+h,'#ff5a1f',2)
 }else if(kind===1){
  // Studio portrait rim-lit
  const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#1e293b');g.addColorStop(1,'#0f172a')
  c.fillStyle=g;c.fillRect(x,y,w,h)
  shade(x+w*0.5,y+h*0.36,w*0.58,'#ff5a1f66')
  dot(x+w*0.5,y+h*0.36,w*0.2,'#f1d4be')
  path('M'+(x+w*0.14)+' '+(y+h)+'Q'+(x+w*0.5)+' '+(y+h*0.52)+' '+(x+w*0.86)+' '+(y+h)+'Z','#e2e8f0')
 }else if(kind===2){
  // Architectural daylight facade
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#f2e9df');g.addColorStop(1,'#c7b8a8')
  c.fillStyle=g;c.fillRect(x,y,w,h)
  box(x+w*0.18,y+h*0.22,w*0.64,h*0.62,'#1e2430',4)
  for(let r=0;r<4;r++)box(x+w*0.26,y+h*0.3+r*22,w*0.48,10,'#ff9466',2)
 }else if(kind===3){
  // Neon cyber alley
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#161233');g.addColorStop(1,'#090a14')
  c.fillStyle=g;c.fillRect(x,y,w,h)
  shade(x+w*0.3,y+h*0.35,w*0.45,'#38bdf866');shade(x+w*0.7,y+h*0.65,w*0.45,'#ff5a1f55')
  for(let r=0;r<5;r++)box(x+w*0.14,y+h*0.2+r*26,w*(0.45+(r%2)*0.25),6,r%2?'#38bdf8':'#ff5a1f',3)
 }else{
  // Golden studio product table
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#2e221b');g.addColorStop(1,'#14100e')
  c.fillStyle=g;c.fillRect(x,y,w,h)
  shade(x+w*0.5,y+h*0.48,w*0.5,'#ffd27d55')
  box(x+w*0.25,y+h*0.32,w*0.5,h*0.34,'#f7f3ef',8);dot(x+w*0.5,y+h*0.49,w*0.12,'#ff5a1f')
 }
 // Dim non-winner clips smoothly
 if(bright<0.99){box(x,y,w,h,'rgba(8,8,10,'+(1-bright).toFixed(3)+')')}
 c.restore()
 // Crisp border + score tag for winners
 if(score){
  c.save();c.strokeStyle=ACC;c.lineWidth=2.4;c.beginPath();c.roundRect(x,y,w,h,10);c.stroke();c.restore()
  box(x+8,y+8,48,20,ACC,6);text(score,x+32,y+22,11,'#ffffff','Menlo',800)
 }else{
  c.save();c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1;c.beginPath();c.roundRect(x,y,w,h,10);c.stroke();c.restore()
 }
}
// === STAGE 1 (0.0 - 1.72s, visible at 0.8s): WARM LIGHT STAGE HOOK + PROMPT WINDOW ===
if(time<1.72){
 bg(LIGHT)
 shade(240,140,290,PEACH+'cc');shade(760,410,320,PEACH+'aa')
 const toUI=phase(0.95,1.38)
 // Beat-synced hook landing word-by-word on 0.25s beats
 if(toUI<0.96){
  c.save();c.globalAlpha=1-toUI
  local(480,256,0,()=>{
   c.scale(punch,punch)
   c.textAlign='center';c.fillStyle='#151515';c.font='800 62px "Helvetica Neue"'
   if(time>0.05)c.fillText('Cut twenty raw clips',0,-26)
   if(time>0.38){
    c.textAlign='right';c.fillText('into one',-36,52)
    // Orange accent mask block hiding the word "anthem" (balanced dead-center)
    const mw=phase(0.55,0.78)*218
    box(-14,-4,mw,68,ACC,12)
    if(time>0.72){c.textAlign='center';text('anthem',95,46,44,'#ffffff','Helvetica Neue',800)}
   }
  })
  c.textAlign='center';c.fillStyle='rgba(21,21,21,.52)';c.font='600 12px "Menlo"'
  c.fillText('BEAT 0'+(bIdx+1)+'  ·  120 BPM',480,468)
  c.restore()
 }
 // Accent block expands into clean product prompt window where cursor types & clicks
 if(toUI>0.05){
  const w=220+toUI*370,h=68+toUI*164,x=480-w/2,y=270-h/2
  c.save();c.shadowColor='rgba(21,21,21,.12)';c.shadowBlur=32;c.shadowOffsetY=14
  box(x,y,w,h,'#ffffff',18);c.restore()
  if(toUI>0.45){
   const fi=phase(1.18,1.42)
   c.save();c.globalAlpha=fi
   c.textAlign='left';c.fillStyle='#88847e';c.font='600 11px "Menlo"';c.fillText('CAMPAIGN PROMPT',x+28,y+40)
   box(x+26,y+56,w-52,58,'#f5f2ee',12)
   const typed='Summer launch · 120 bpm · top 3 takes'.slice(0,Math.floor(phase(1.18,1.55)*38))
   c.fillStyle='#151515';c.font='600 18px "Helvetica Neue"';c.fillText(typed+'|',x+44,y+91)
   const clicked=phase(1.52,1.68)
   box(x+w-174,y+h-66,148,44,clicked>0.5?'#e04812':ACC,22)
   c.textAlign='center';text('Cut on Beat',x+w-100,y+h-38,15,'#ffffff','Helvetica Neue',700)
   // Cursor clicking Generate button
   const cx0=x+w-50-clicked*30,cy0=y+h-12-clicked*28
   path('M'+cx0+' '+cy0+'L'+cx0+' '+(cy0+20)+'L'+(cx0+6)+' '+(cy0+15)+'L'+(cx0+13)+' '+(cy0+15)+'Z','#151515')
   c.restore()
  }
 }
}else if(time<3.05){
 // === STAGE 2A (1.72 - 3.05s, visible at 2.3s): DARK STAGE VERTICAL CLIP WALL & SCAN BAR (echoes 27.jpg X5!) ===
 bg(DARK)
 shade(480,492,380,'#ff5a1f44')
 // Top mono telemetry
 c.textAlign='left';c.fillStyle='rgba(244,244,244,.55)';c.font='600 12px "Menlo"'
 c.fillText('SCANNING 24 VERTICAL TAKES',48,46)
 c.textAlign='right';c.fillStyle=ACC;c.fillText('3 WINNERS LOCKED',912,46);c.textAlign='center'
 // Vertical clip wall + scan light bar sweeping left-to-right
 const scanP=phase(1.80,2.78),scanX=56+scanP*848
 const winners=new Set([1,3,5])
 const scores={1:'98.4',3:'96.1',5:'94.8'}
 for(let i=0;i<7;i++){
  const cw=108,ch=212,cx0=66+i*120,cy0=124
  const passed=scanX>cx0+cw*0.5
  const isWin=winners.has(i)
  const lift=passed&&isWin?-12:0
  const br=passed?(isWin?1.0:0.28):0.76
  miniClip(cx0,cy0+lift,cw,ch,i%5,br,passed&&isWin?scores[i]:'')
  // Soft floor reflection below each vertical clip
  c.save();c.globalAlpha=passed&&isWin?0.24:0.08
  box(cx0,cy0+ch+14,cw,42,isWin?'#ff5a1f':'#ffffff',8)
  c.restore()
 }
 // Glowing vertical orange scan bar
 c.save();c.shadowColor=ACC;c.shadowBlur=22
 box(scanX-2,94,4,296,ACC,2);c.restore()
 // Bottom beat rhythm pips
 for(let k=0;k<8;k++){
  box(260+k*56,474,42,5,k===bIdx%8?ACC:'rgba(244,244,244,.16)',2.5)
 }
}else if(time<4.18){
 // === STAGE 2B (3.05 - 4.18s, visible at 3.8s): HERO PHONE CLIP + CAMPAIGN TOGGLE PANEL ===
 bg(DARK)
 shade(280,480,340,'#ff5a1f40')
 // 3D fanned secondary clips whipping behind the hero phone
 const whip=phase(3.08,3.46)
 local(162-whip*28,274,-0.08,()=>miniClip(-58,-112,116,224,2,0.34,''))
 local(368+whip*24,274,0.08,()=>miniClip(-58,-112,116,224,3,0.34,''))
 // Center-left hero phone framing winning clip
 local(264,268,0,()=>{
  c.scale(punch,punch)
  box(-98,-178,196,356,'#18181b',28)
  frameBox(-98,-178,196,356,'rgba(255,255,255,.16)',1.5)
  miniClip(-86,-162,172,324,0,1,'98.4')
  box(-32,-172,64,7,'#0b0b0c',4)
 })
 // Right-side Campaign Control Panel: toggles switch on -> button turns green #22c55e!
 const px=476,py=96,pw=412,ph=348
 box(px,py,pw,ph,'#141418',18)
 c.save();c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=1.5;c.beginPath();c.roundRect(px,py,pw,ph,18);c.stroke();c.restore()
 c.textAlign='left';c.fillStyle='rgba(244,244,244,.52)';c.font='600 11px "Menlo"';c.fillText('CAMPAIGN LAUNCH',px+28,py+38)
 c.fillStyle='#f4f4f4';c.font='700 24px "Helvetica Neue"';c.fillText('Auto-Cut Reel #04',px+28,py+72)
 const togs=[
  {n:'Beat Lock 120 BPM',on:phase(3.16,3.34)},
  {n:'Dynamic Reframe 9:16',on:phase(3.34,3.52)},
  {n:'Warm Grade Match',on:phase(3.52,3.70)}
 ]
 togs.forEach((tg,idx)=>{
  const ty=py+104+idx*54
  box(px+24,ty,pw-48,44,'rgba(255,255,255,.04)',10)
  c.fillStyle='#f4f4f4';c.font='600 15px "Helvetica Neue"';c.fillText(tg.n,px+40,ty+27)
  box(px+pw-86,ty+11,44,22,tg.on>0.5?ACC:'#32323a',11)
  dot(px+pw-75+tg.on*22,ty+22,8,'#ffffff')
 })
 // Action button flips to success green #22c55e!
 const pub=phase(3.66,3.88)
 box(px+24,py+ph-68,pw-48,46,pub>0.5?GRN:ACC,12)
 c.textAlign='center';text(pub>0.5?'Published to 3 Channels  ✓':'Publish Campaign',px+pw/2,py+ph-39,16,'#ffffff','Helvetica Neue',700)
}else if(time<5.15){
 // === STAGE 3A (4.18 - 5.15s, 4.6s HERO THUMBNAIL!): BIG STATS PUSH-CUT + HERO SHOWCASE ===
 bg(DARK)
 shade(480,500,440,'#ff5a1f4c')
 local(480,270,0,()=>{
  c.scale(punch,punch)
  // Left tilted phone showcase + reflection
  local(-236,-4,-0.04,()=>miniClip(-84,-154,168,308,1,1,'98.4'))
  local(-116,18,0.06,()=>miniClip(-62,-112,124,224,0,0.82,'96.1'))
  // Right bold tight-tracked campaign stats
  c.textAlign='left'
  box(26,-156,122,28,'rgba(34,197,94,.18)',14)
  c.fillStyle=GRN;c.font='700 11px "Menlo"';c.fillText('● LIVE RESULTS',42,-138)
  c.fillStyle='#f4f4f4';c.font='800 96px "Helvetica Neue"';c.fillText('14.2M',22,-42)
  c.fillStyle=ACC;c.font='700 22px "Helvetica Neue"';c.fillText('ORGANIC VIEWS IN 72 HOURS',26,-4)
  // Ranked performance rows
  const ranks=[['HOOK RETENTION','98%',0.98],['BEAT ALIGNMENT','96%',0.96],['COMPLETION LIFT','3.4×',0.86]]
  ranks.forEach((rk,idx)=>{
   const ry=40+idx*46
   c.fillStyle='rgba(244,244,244,.66)';c.font='600 12px "Menlo"';c.fillText(rk[0],26,ry)
   c.textAlign='right';c.fillStyle='#f4f4f4';c.fillText(rk[1],396,ry);c.textAlign='left'
   box(26,ry+10,370,6,'rgba(244,244,244,.12)',3)
   box(26,ry+10,370*rk[2]*phase(4.22+idx*0.08,4.55+idx*0.08),6,idx===0?ACC:'#f4f4f4',3)
  })
  c.textAlign='center'
 })
}else{
 // === STAGE 3B (5.15 - 6.00s, visible at 5.6s): THREE-WORD TICKER + BRAND MARK ===
 bg(DARK)
 shade(480,480,420,'#ff5a1f52')
 local(480,256,0,()=>{
  c.scale(punch,punch)
  const w1=phase(5.15,5.28),w2=phase(5.32,5.46),w3=phase(5.48,5.64)
  c.font='800 76px "Helvetica Neue"';c.textAlign='center'
  if(w1>0){c.fillStyle='#f4f4f4';c.fillText('Shoot',-246,16+(1-w1)*24)}
  if(w2>0){c.fillStyle='#f4f4f4';c.fillText('Cut',-20,16+(1-w2)*24)}
  if(w3>0){c.fillStyle=ACC;c.fillText('Ship',208,16+(1-w3)*24)}
  dot(-118,4,6,'rgba(244,244,244,.32)');dot(88,4,6,'rgba(244,244,244,.32)')
 })
 // Minimal bottom brand mark
 box(426,386,28,28,ACC,7);dot(440,400,5,'#0b0b0c')
 c.textAlign='left';c.fillStyle='#f4f4f4';c.font='700 20px "Helvetica Neue"';c.fillText('PULSE',464,407)
 c.textAlign='center'
}
```

### X6 · UI morph

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// UI morph: ONE continuous never-cut rounded element morphing across 5 real states on #ecebe7 canvas, driven by real cursor clicks & drags
const BG='#ecebe7',INK='#0b0b0b',CARD='#ffffff',MUTED='#8d8c88'
bg(BG)
// Subtle hairline canvas registration ticks at far corners (clean editorial UI table, no glows!)
;[[36,36,1,1],[924,36,-1,1],[36,504,1,-1],[924,504,-1,-1]].forEach(([x,y,dx,dy])=>{
 line(x,y,x+12*dx,y,'rgba(11,11,11,.14)',1);line(x,y,x,y+12*dy,'rgba(11,11,11,.14)',1)
})
// Gentle spring interpolation with tiny natural overshoot (Signature #4)
function spring(a,b,tNow){
 const k=clamp((tNow-a)/(b-a))
 if(k<=0)return 0
 if(k>=1)return 1
 return 1-Math.exp(-6.2*k)*cos(k*pi*2.15)
}
const lerp=(a,b,f)=>a+(b-a)*f
// Single-element geometry timeline:
// S0 (0.00-0.30s): Compact Black Pill Button (208x54, r=27, dark=1)
// S1 (0.30-1.45s, visible 0.8s): White Plan Card ("A short plan", 356x274, r=24, dark=0)
// S2 (1.45-2.95s, visible 2.3s): Dark Media Player ("Every frame is code", 464x216, r=26, dark=1)
// S3 (2.95-4.18s, visible 3.8s): White Tabs + Chart Inspector (512x304, r=22, dark=0)
// S4 (4.18-5.15s, visible 4.6s HERO): White Command Palette (546x312, r=20, dark=0)
// S5 (5.15-6.00s, visible 5.6s): Dark Confirmation Toast Pill -> loops toward S0 (296x62, r=31, dark=1)
const m1=spring(0.08,0.52,time)
const m2=spring(1.36,1.84,time)
const m3=spring(2.90,3.38,time)
const m4=spring(4.12,4.52,time)
const m5=spring(5.16,5.60,time)
let w=lerp(208,356,m1),h=lerp(54,274,m1),rad=lerp(27,24,m1),dark=lerp(1,0,m1)
w=lerp(w,464,m2);h=lerp(h,216,m2);rad=lerp(rad,26,m2);dark=lerp(dark,1,m2)
w=lerp(w,512,m3);h=lerp(h,304,m3);rad=lerp(rad,22,m3);dark=lerp(dark,0,m3)
w=lerp(w,546,m4);h=lerp(h,312,m4);rad=lerp(rad,20,m4);dark=lerp(dark,0,m4)
w=lerp(w,296,m5);h=lerp(h,62,m5);rad=lerp(rad,31,m5);dark=lerp(dark,1,m5)
// Subtle camera zoom so every state feels framed with purpose (Signature #6)
const camZ=1.08-0.08*(w-208)/340
local(480,270,0,()=>{
 c.scale(camZ,camZ)
 const x=-w/2,y=-h/2
 // Interpolated fill between crisp #ffffff and #121212
 const ch=Math.round(lerp(255,18,clamp(dark)))
 const fillCol='rgb('+ch+','+ch+','+ch+')'
 // Crisp soft physical elevation shadow (no glow!)
 c.save();c.shadowColor='rgba(11,11,11,.13)';c.shadowBlur=30;c.shadowOffsetY=14
 box(x,y,w,h,fillCol,rad);c.restore()
 c.save();c.strokeStyle=dark>0.5?'rgba(255,255,255,.1)':'rgba(11,11,11,.08)';c.lineWidth=1.2
 c.beginPath();c.roundRect(x,y,w,h,rad);c.stroke();c.restore()
 // Clip ALL internal content strictly inside the single morphing container
 c.save();c.beginPath();c.roundRect(x,y,w,h,rad);c.clip()
 // --- CONTENT 1 (0.8s): WHITE PLAN CARD (echoing 27.jpg X6 frame 1!) ---
 const a1=phase(0.28,0.52)*(1-phase(1.30,1.52))
 if(a1>0.01){
  c.save();c.globalAlpha=a1;c.textAlign='left'
  c.fillStyle=INK;c.font='700 22px "Helvetica Neue"';c.fillText('A short plan',x+28,y+44)
  c.fillStyle=MUTED;c.font='500 13px "Helvetica Neue"';c.fillText('Before it builds',x+28,y+66)
  line(x+28,y+84,x+w-28,y+84,'rgba(11,11,11,.08)',1)
  ;[['Story','3 beats'],['Palette','Warm mono'],['Timing','180 frames']].forEach(([k,v],idx)=>{
   const ry=y+116+idx*34
   dot(x+36,ry-4,3.5,INK)
   c.fillStyle=INK;c.font='600 15px "Helvetica Neue"';c.fillText(k,x+50,ry)
   c.textAlign='right';c.fillStyle=MUTED;c.font='500 12px "Menlo"';c.fillText(v,x+w-28,ry)
   c.textAlign='left'
  })
  // Approve black pill button (depresses when cursor clicks at 1.28s)
  const clk1=phase(1.22,1.38)
  const bsc=1-0.05*sin(clk1*pi)
  local(0,y+h-38,0,()=>{
   c.scale(bsc,bsc);box(-84,-19,168,38,INK,19)
   c.textAlign='center';text('Approve',0,5,14,'#ffffff','Helvetica Neue',600)
  })
  c.restore()
 }
 // --- CONTENT 2 (2.3s): DARK MEDIA PLAYER WITH ALBUM ART & DRAGGED SCRUBBER (echoes 27.jpg X6 frames 2-3!) ---
 const a2=phase(1.56,1.84)*(1-phase(2.84,3.04))
 if(a2>0.01){
  c.save();c.globalAlpha=a2
  // Vibrant square album art (colour ONLY in content!)
  const ag=c.createLinearGradient(x+26,y+26,x+102,y+102)
  ag.addColorStop(0,'#ff5a36');ag.addColorStop(0.55,'#d946ef');ag.addColorStop(1,'#4f46e5')
  box(x+26,y+26,76,76,ag,12)
  dot(x+64,y+64,16,'rgba(255,255,255,.26)');dot(x+64,y+64,6,'#ffffff')
  c.textAlign='left'
  c.fillStyle='#ffffff';c.font='700 21px "Helvetica Neue"';c.fillText('Every frame is code',x+120,y+56)
  c.fillStyle='#9b9a96';c.font='500 13px "Helvetica Neue"';c.fillText('Studio Master · 1920 × 1080 · 30 fps',x+120,y+80)
  // Scrubber dragged live by cursor between 2.02s and 2.68s
  const dragP=0.22+phase(2.00,2.68)*0.56
  const sx0=x+28,sw0=w-56,sy0=y+134
  box(sx0,sy0,sw0,6,'rgba(255,255,255,.16)',3)
  box(sx0,sy0,sw0*dragP,6,'#ffffff',3)
  dot(sx0+sw0*dragP,sy0+3,7.5,'#ffffff')
  c.fillStyle='#8d8c88';c.font='500 11px "Menlo"'
  c.fillText('00:0'+(dragP*6).toFixed(1),sx0,sy0+24)
  c.textAlign='right';c.fillText('00:06.0',sx0+sw0,sy0+24)
  // Minimal prev / pause / next controls
  c.textAlign='center'
  path('M-52 '+(y+178)+'L-64 '+(y+185)+'L-52 '+(y+192)+'Z','#9b9a96')
  box(-6,y+175,4.5,18,'#ffffff',2);box(3.5,y+175,4.5,18,'#ffffff',2)
  path('M52 '+(y+178)+'L64 '+(y+185)+'L52 '+(y+192)+'Z','#9b9a96')
  c.restore()
 }
 // --- CONTENT 3 (3.8s): WHITE SEGMENTED TABS + SPRING-STRETCH INDICATOR + CHART ---
 const a3=phase(3.10,3.38)*(1-phase(4.06,4.24))
 if(a3>0.01){
  c.save();c.globalAlpha=a3
  // Segmented tab track with stretchy sliding pill
  const tabSw=spring(3.46,3.88,time)
  box(x+26,y+24,w-52,40,'#f2f1ed',12)
  const indX=x+30+tabSw*((w-60)/3)
  const stretch=Math.abs(sin(clamp((time-3.46)/0.42)*pi))*18
  box(indX,y+28,(w-60)/3+stretch,32,INK,9)
  ;['Timing','Curves','Export'].forEach((tb,i)=>{
   const tx=x+30+(i+0.5)*((w-60)/3)
   const act=(tabSw<0.5&&i===0)||(tabSw>=0.5&&i===1)
   text(tb,tx,y+49,13,act?'#ffffff':MUTED,'Helvetica Neue',600)
  })
  // Crisp monochrome telemetry bar chart (one black hero bar!)
  c.textAlign='left';c.fillStyle=MUTED;c.font='600 11px "Menlo"';c.fillText('FRAME RENDER LATENCY (MS)',x+28,y+96)
  c.textAlign='right';c.fillStyle=INK;c.font='700 15px "Menlo"';c.fillText(tabSw>0.5?'11.4 ms':'16.2 ms',x+w-28,y+96)
  const valsA=[46,62,54,88,72,96,68,80],valsB=[82,74,98,64,116,92,108,86]
  for(let i=0;i<8;i++){
   const vh=lerp(valsA[i],valsB[i],clamp(tabSw))
   const bx=x+34+i*56
   box(bx,y+242-vh,36,vh,i===4?INK:'#dedcd6',6)
   text('F'+(i+1),bx+18,y+262,10,MUTED,'Menlo',600)
  }
  line(x+28,y+274,x+w-28,y+274,'rgba(11,11,11,.08)',1)
  c.textAlign='left';c.fillStyle=MUTED;c.font='500 11px "Menlo"';c.fillText('Press ⌘K for commands',x+28,y+292)
  c.textAlign='center';c.restore()
 }
 // --- CONTENT 4 (4.6s HERO THUMBNAIL!): CLEAN COMMAND PALETTE ---
 const a4=phase(4.28,4.52)*(1-phase(5.10,5.28))
 if(a4>0.01){
  c.save();c.globalAlpha=a4
  c.textAlign='left'
  // Search input row
  ring(x+38,y+38,7,MUTED,1.8);line(x+43,y+43,x+48,y+48,MUTED,1.8)
  c.fillStyle=INK;c.font='500 18px "Helvetica Neue"';c.fillText('Export master reel',x+60,y+44)
  if(Math.floor(time*3)%2===0)box(x+214,y+27,2,22,INK)
  box(x+w-66,y+26,40,24,'#f1f0ec',6);c.textAlign='center';text('ESC',x+w-46,y+42,10,MUTED,'Menlo',700)
  line(x,y+68,x+w,y+68,'rgba(11,11,11,.08)',1)
  // 3 command rows with top row actively selected
  const cmds=[
   {t:'Export 4K Master',s:'1920 × 1080 · 30 fps · H.264',k:'⌘E',sel:true},
   {t:'Generate Subtitles',s:'Word-aligned caption track',k:'⌘S',sel:false},
   {t:'Copy Review Link',s:'Share interactive timeline',k:'⌘L',sel:false}
  ]
  cmds.forEach((cm0,idx)=>{
   const ry=y+82+idx*64
   if(cm0.sel)box(x+14,ry,w-28,54,'#f2f1ed',12)
   box(x+28,ry+13,28,28,cm0.sel?INK:'#e7e5df',8)
   dot(x+42,ry+27,4.5,cm0.sel?'#ffffff':INK)
   c.textAlign='left'
   c.fillStyle=INK;c.font='600 15px "Helvetica Neue"';c.fillText(cm0.t,x+70,ry+25)
   c.fillStyle=MUTED;c.font='500 12px "Helvetica Neue"';c.fillText(cm0.s,x+70,ry+43)
   box(x+w-68,ry+15,40,24,cm0.sel?INK:'#f2f1ed',6)
   c.textAlign='center';text(cm0.k,x+w-48,ry+31,11,cm0.sel?'#ffffff':MUTED,'Menlo',700)
  })
  line(x,y+h-38,x+w,y+h-38,'rgba(11,11,11,.08)',1)
  c.textAlign='left';c.fillStyle=MUTED;c.font='500 11px "Menlo"';c.fillText('180 frames verified · ready to render',x+24,y+h-15)
  c.textAlign='center';c.restore()
 }
 // --- CONTENT 5 (5.6s): DARK CONFIRMATION TOAST PILL ---
 const a5=phase(5.32,5.58)
 if(a5>0.01){
  c.save();c.globalAlpha=a5
  dot(x+32,0,7,'#22c55e')
  c.textAlign='left';c.fillStyle='#ffffff';c.font='600 15px "Helvetica Neue"';c.fillText('Exported · 14.2 MB',x+52,5)
  c.textAlign='right';c.fillStyle='#8d8c88';c.font='600 12px "Menlo"';c.fillText('DONE',x+w-24,5)
  c.textAlign='center';c.restore()
 }
 c.restore()
 // Animated crisp black cursor causing every single click & drag across 0-6s
 let curX=0,curY=12
 if(time<1.36){
  const p=phase(0.45,1.22);curX=lerp(18,0,p);curY=lerp(14,98,p)
 }else if(time<2.90){
  const pMove=phase(1.50,1.98),pDrag=phase(2.00,2.68)
  curX=lerp(0,-116,pMove)+pDrag*224;curY=lerp(98,28,pMove)
 }else if(time<4.12){
  const p=phase(3.08,3.46);curX=lerp(108,8,p);curY=lerp(28,-108,p)
 }else if(time<5.16){
  const p=phase(4.32,5.08);curX=lerp(8,148,p);curY=lerp(-108,-46,p)
 }else{
  const p=phase(5.20,5.75);curX=lerp(148,118,p);curY=lerp(-46,46,p)
 }
 // Subtle click ripple on key downbeats (1.28s, 3.48s, 5.12s)
 ;[1.26,3.46,5.12].forEach(ct=>{
  const rp=clamp((time-ct)/0.34)
  if(rp>0&&rp<1){c.save();c.globalAlpha=(1-rp)*0.55;ring(curX,curY,6+rp*26,INK,2);c.restore()}
 })
 c.save();c.translate(curX,curY)
 path('M0 0L0 21L5.8 16.2L10.2 24.5L13.8 22.8L9.4 14.6L16.6 14.6Z',INK)
 path('M0 0L0 21L5.8 16.2L10.2 24.5L13.8 22.8L9.4 14.6L16.6 14.6Z','#ffffff',1.4)
 c.restore()
})
```

### X8 · Scrapbook

```json
{"parts":["brush","paper","stroke"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Scrapbook journal on kraft desk #cdb38d: tilted lined notebook #fbf8f0, 4 overlapping washi-taped Polaroids, torn labels, marker doodles & rubber stamp
const KRAFT='#cdb38d',NOTE='#fbf8f0',INK='#2b2622',RED='#d94f3d',BLUE='#3b6fb6'
const TAPE_B='rgba(232,208,162,.84)',TAPE_M='rgba(164,212,188,.84)'
bg(KRAFT)
// Tactile kraft paper fibers & subtle desk vignette
for(let x=-20;x<980;x+=18)line(x,0,x+44,540,'rgba(92,68,40,.045)',1.2)
many(850,(i,a,b)=>dot(a*960,b*540,0.8+rand(i)*1.2,i%2?'rgba(92,68,40,.08)':'rgba(255,246,228,.07)'))
// Faint vintage coffee ring stain in upper-right kraft desk margin
ring(888,78,56,'rgba(116,78,42,.13)',4.5);ring(892,80,53,'rgba(116,78,42,.08)',2)
// Helper: torn-edge paper label strip
function tornLabel(x,y,w,h,col,rot,txt,tCol=INK,sz=18){
 local(x,y,rot,()=>{
  c.save();c.shadowColor='rgba(43,38,34,.18)';c.shadowBlur=12;c.shadowOffsetY=4
  c.beginPath();c.moveTo(-w/2,-h/2)
  for(let i=0;i<=18;i++)c.lineTo(-w/2+w*(i/18),-h/2+(rand(i*7+x)-.5)*5)
  for(let j=0;j<=6;j++)c.lineTo(w/2+(rand(j*11+y)-.5)*5,-h/2+h*(j/6))
  for(let i=18;i>=0;i--)c.lineTo(-w/2+w*(i/18),h/2+(rand(i*13+w)-.5)*5)
  for(let j=6;j>=0;j--)c.lineTo(-w/2+(rand(j*5+h)-.5)*5,-h/2+h*(j/6))
  c.closePath();c.fillStyle=col;c.fill();c.restore()
  text(txt,0,sz*0.34,sz,tCol,'PingFang SC',800)
 })
}
// Helper: tilted Polaroid with miniature illustrated photo + translucent washi tape
function polaroid(x,y,rot,cap,tapeCol,kind,appear){
 if(appear<=0.01)return
 const dy=(1-appear)*48,sc=0.92+0.08*appear
 local(x,y+dy,rot*(0.6+0.4*appear),()=>{
  c.save();c.globalAlpha=appear;c.scale(sc,sc)
  // Soft physical drop shadow + Polaroid white frame
  c.save();c.shadowColor='rgba(43,38,34,.24)';c.shadowBlur=18;c.shadowOffsetY=8
  box(-86,-96,172,202,'#ffffff',3);c.restore()
  // Clipped illustrated snapshot inside Polaroid
  c.save();c.beginPath();c.rect(-74,-84,148,136);c.clip()
  if(kind===0){
   // March: Desk notebook & warm desk lamp sketch
   box(-74,-84,148,136,'#efe6d2')
   shade(18,-48,76,'#f6c959aa')
   box(-56,-14,112,68,'#d4be98',3)
   box(-42,-42,84,54,'#ffffff',2);line(-30,-24,28,-24,INK,2);line(-30,-10,16,-10,BLUE,2)
   dot(42,-48,14,RED)
  }else if(kind===1){
   // April: Golden-hour coastal walk
   const g=c.createLinearGradient(0,-84,0,52);g.addColorStop(0,'#f6b87b');g.addColorStop(1,'#e27b5e')
   box(-74,-84,148,136,g)
   dot(18,-36,24,'#fff2c6')
   path('M-74 12Q-20 -12 34 8T74 0V52H-74Z','#5b7b62')
   path('M-74 28Q10 14 74 32V52H-74Z','#3d5646')
  }else if(kind===2){
   // Late April: Dark studio timeline & waveform monitor
   box(-74,-84,148,136,'#182032')
   box(-58,-66,116,74,'#0d1322',5)
   box(-48,-46,42,10,'#38bdf8',3);box(-2,-46,46,10,RED,3)
   box(-48,-28,68,10,'#f5c451',3);box(-48,-10,94,8,'rgba(255,255,255,.22)',3)
   box(-18,16,36,24,'#475569',2)
  }else{
   // May: Premiere night glowing marquee
   box(-74,-84,148,136,'#1c1b29')
   shade(0,-20,76,'#d94f3d66')
   box(-52,-54,104,58,'#fbf8f0',4);frameBox(-46,-48,92,46,RED,2)
   text('ON AIR',0,-18,16,RED,'Menlo',800)
   for(let d=0;d<7;d++)dot(-44+d*14.6,-60,3,'#facc15')
  }
  c.restore()
  // Handwritten Polaroid caption
  text(cap,0,84,13,INK,'PingFang SC',600)
  // Translucent angled washi tape strip pinning top edge
  local(kind%2?-14:16,-94,kind%2?0.12:-0.14,()=>{
   box(-36,-11,72,22,tapeCol,1)
   line(-36,-11,-36,11,'rgba(255,255,255,.35)',1.5);line(36,-11,36,11,'rgba(255,255,255,.35)',1.5)
  })
  c.restore()
 })
}
// === MAIN TILTED LINED NOTEBOOK PAGE SLIDING ONTO KRAFT DESK (0.0 - 0.8s) ===
const pageIn=phase(0.0,0.75)
local(472+(1-pageIn)*-160,268+(1-pageIn)*42,-0.026,()=>{
 c.save();c.shadowColor='rgba(43,38,34,.22)';c.shadowBlur=24;c.shadowOffsetY=10
 box(-418,-216,836,432,NOTE,4);c.restore()
 // Pale blue notebook horizontal rules + red left margin rule
 for(let ry=-164;ry<=188;ry+=28)line(-400,ry,400,ry,'rgba(59,111,182,.14)',1)
 line(-344,-216,-344,216,'rgba(217,79,61,.28)',1.4)
 // Left punch holes
 ;[-138,0,138].forEach(hy=>{dot(-382,hy,10,KRAFT);ring(-382,hy,10,'rgba(43,38,34,.18)',1.2)})
 // Top header torn-paper label + handwritten blue-pen subline
 tornLabel(-22,-158,396,52,'#f2e5c6',-0.015,'@{t1} · @{t2}',INK,23)
 c.textAlign='left';c.fillStyle=BLUE;c.font='600 13px "Menlo"'
 c.fillText('MAR — MAY  //  90 DAYS MAKING-OF LOG',-216,-112)
 c.textAlign='center'
 // 4 overlapping tilted Polaroids landing staggered across Beats 1 & 2 (generous spacing above summary strip!)
 polaroid(-256,14,-0.09,'03.14 @{t3}',TAPE_M,0,phase(0.28,0.82))
 polaroid(-86,28,0.06,'04.06 @{t4}',TAPE_B,1,phase(1.22,1.88))
 polaroid(92,12,-0.05,'04.28 @{t5}',TAPE_M,2,phase(1.88,2.48))
 polaroid(268,30,0.08,'05.18 @{t6}',TAPE_B,3,phase(2.85,3.52))
 // Torn-paper milestone summary strip below Polaroids
 const lbP=phase(3.25,3.75)
 if(lbP>0.01){
  c.save();c.globalAlpha=lbP
  tornLabel(-92,176,326,38,'#e8d9b9',0.012,'18 @{t7} · @{t8} · @{t9}',INK,14)
  c.restore()
 }
 // Hand-drawn red marker doodles (curling arrow + underline + star)
 stroke('M-246 -98Q-172 -112 -118 -76M-128 -88L-116 -75L-134 -74',phase(2.15,2.75),RED,2.6,false)
 stroke('M148 166Q238 156 328 164',phase(3.42,3.95),BLUE,2.6,false)
 // Die-cut white-bordered sticker star & lightning bolt (Signature #5)
 const stPop=phase(3.65,4.15)
 if(stPop>0.01){
  local(-320,-136,-0.22,()=>{
   c.scale(stPop,stPop)
   path('M0 -24L7 -8L24 -6L11 6L15 23L0 14L-15 23L-11 6L-24 -6L-7 -8Z','#ffffff',10)
   path('M0 -24L7 -8L24 -6L11 6L15 23L0 14L-15 23L-11 6L-24 -6L-7 -8Z','#f5c451')
  })
 }
 // Red Rubber Milestone Stamp slamming down at 4.15s..4.55s (Hero 4.6s!)
 const stampP=phase(4.10,4.48)
 if(stampP>0.01){
  const stSc=1+(1-stampP)*0.55
  local(294,-138,-0.19,()=>{
   c.save();c.globalAlpha=stampP*0.9;c.scale(stSc,stSc)
   frameBox(-82,-30,164,60,RED,3.5);frameBox(-76,-24,152,48,RED,1.2)
   text('DONE · 05.20',0,7,18,RED,'Menlo',800)
   c.restore()
  })
 }
})
// Resting red felt marker pen along bottom-left kraft desk edge
local(116,496,0.06,()=>{
 box(-72,-7,134,14,INK,5);box(42,-7,32,14,RED,3)
 path('M-72 -7L-92 0L-72 7Z','#efe6d2');path('M-86 -2L-92 0L-86 2Z',RED)
})
// Signature #7: Fresh next-month lined sheet sliding over from bottom-right during 4.85s..6.0s (distinct 5.6s!)
const nextP=phase(4.85,5.95)
if(nextP>0.01){
 local(960-nextP*330,540-nextP*210,-0.12+nextP*0.08,()=>{
  c.save();c.shadowColor='rgba(43,38,34,.28)';c.shadowBlur=28;c.shadowOffsetX=-8;c.shadowOffsetY=-8
  box(-220,-170,480,380,NOTE,4);c.restore()
  for(let ry=-124;ry<=160;ry+=28)line(-200,ry,240,ry,'rgba(59,111,182,.14)',1)
  tornLabel(-16,-92,248,40,'#f2e5c6',-0.02,'@{t10}  →',RED,17)
  c.textAlign='left';c.fillStyle=BLUE;c.font='600 12px "Menlo"';c.fillText('NEXT SPREAD · JUNE 01',-136,-44)
  c.textAlign='center'
 })
}
```

### X9 · Torn-paper collage

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Torn-paper watercolour collage: cold-press sheet #f1ece1, every shape torn paper with jagged white fibre rim, soft shadow & washed blotches (echoes 27.jpg X9!)
const PAPER='#f1ece1',INK='#3a3833',SKY='#b8c9da',SEA='#6f8dab',SAND='#e2cfa8'
const SUN='#efc25c',STONE='#8e8b85',SLATE='#5f6570',MOSS='#8b8d5c',RUST='#c7684e'
bg(PAPER)
// Cold-press watercolour paper tooth & subtle warm wash blotches (never flat!)
shade(260,180,340,'#e7decb55');shade(720,380,320,'#ded4bf48')
many(1100,(i,a,b)=>dot(a*960,b*540,0.85+rand(i)*1.3,i%3?'rgba(58,56,51,.05)':'rgba(255,252,245,.14)'))
// Quiet pencil marginalia top-left on bare paper margin
c.textAlign='left';c.fillStyle='rgba(58,56,51,.48)';c.font='italic 13px "Georgia"'
c.fillText('coastline study · handmade collage',56,44);c.textAlign='center'
// Helper: build closed jagged torn-paper polygon from base point list
function traceTorn(pts,seed,amp=4.2){
 c.beginPath()
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length]
  const dist=Math.hypot(b[0]-a[0],b[1]-a[1])
  const steps=Math.max(3,Math.floor(dist/12))
  for(let s=0;s<steps;s++){
   const f=s/steps,px=a[0]+(b[0]-a[0])*f,py=a[1]+(b[1]-a[1])*f
   const nx=-(b[1]-a[1])/(dist||1),ny=(b[0]-a[0])/(dist||1)
   const j=(rand(seed+i*47+s*11)-0.5)*2*amp
   if(i===0&&s===0)c.moveTo(px+nx*j,py+ny*j)
   else c.lineTo(px+nx*j,py+ny*j)
  }
 }
 c.closePath()
}
// Draw a torn watercolour paper piece: drop shadow -> white fibre rim -> tinted watercolour blotches
function tornPiece(pts,seed,col,blotch,amp=4.4,tx=0,ty=0,rot=0,alpha=1){
 if(alpha<=0.01)return
 local(tx,ty,rot,()=>{
  c.save();c.globalAlpha=alpha
  // Soft physical paper shadow
  c.save();c.translate(3,5);traceTorn(pts,seed,amp);c.fillStyle='rgba(58,56,51,.17)';c.fill();c.restore()
  // White torn fibre rim slightly expanding outward
  c.save();traceTorn(pts,seed+0.3,amp+1.8);c.fillStyle='#fbf9f2';c.fill()
  c.strokeStyle='#faf7ee';c.lineWidth=3.6;c.stroke();c.restore()
  // Clipped watercolour-tinted paper interior with organic blotches
  c.save();traceTorn(pts,seed,amp);c.fillStyle=col;c.fill();c.clip()
  // Compute centroid for soft watercolour wash pools
  let cx0=0,cy0=0;pts.forEach(p=>{cx0+=p[0];cy0+=p[1]});cx0/=pts.length;cy0/=pts.length
  shade(cx0-48,cy0-14,135,blotch+'55');shade(cx0+56,cy0+16,120,'#ffffff38')
  for(let k=0;k<22;k++){
   const bx=cx0+(rand(seed+k*19)-.5)*260,by=cy0+(rand(seed+k*31)-.5)*90
   dot(bx,by,1.2+rand(seed+k)*1.6,'rgba(58,56,51,.055)')
  }
  c.restore();c.restore()
 })
}
// Helper: rectangular torn paper strip
function tornStrip(x,y,w,h,seed,col,blotch,appear,fromX=0,fromY=18,rot=0){
 const p=clamp(appear)
 if(p<=0.01)return
 const pts=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
 tornPiece(pts,seed,col,blotch,4.2,(1-p)*fromX,(1-p)*fromY,rot*(0.5+0.5*p),p)
}
// Helper: torn circular sun disc
function tornDisc(cx0,cy0,r,seed,col,blotch,appear){
 const p=clamp(appear)
 if(p<=0.01)return
 const pts=[]
 for(let i=0;i<22;i++){
  const a=i*(pi*2/22),rr=r+(rand(seed+i*7)-.5)*5.5
  pts.push([cx0+cos(a)*rr,cy0+sin(a)*rr])
 }
 tornPiece(pts,seed,col,blotch,2.8,0,(1-p)*-36,0,p)
}
// === COLLAGE COMPOSITION FILLING CENTER ~2/3 OF COLD-PRESS SHEET (echoes 27.jpg X9!) ===
// Beat 1 (0.0-1.85s, visible 0.8s): Sky strips, distant slate ridges & torn warm sun
tornStrip(146,84,668,78,11,SKY,'#9bb3ca',phase(0.05,0.52),-46,0,-0.008)
tornStrip(138,144,686,72,22,'#cbd8e4',SKY,phase(0.24,0.72),42,0,0.006)
// Distant torn mountain shard
const mtP=phase(0.45,0.95)
tornPiece([[162,248],[296,174],[432,208],[584,162],[794,242],[794,274],[162,274]],33,STONE,SLATE,4.6,0,(1-mtP)*24,0,mtP)
// Warm torn-disc sun settling into upper right sky
tornDisc(642,146,42,44,SUN,'#e69f3a',phase(0.55,1.08))
// Beat 2A (1.45-2.75s, visible 2.3s): Layered torn sea strips + sandy beach + moss headland
const bob=sin(time*1.8)*2.5
tornStrip(144,228+bob,674,64,55,SEA,'#4e6d8c',phase(1.38,1.94),-58,0,-0.005)
tornStrip(134,276-bob,692,62,66,'#5b7a98',SLATE,phase(1.66,2.22),58,0,0.005)
// Warm sand cove strip & moss coastal promontory
tornStrip(148,324,664,58,77,SAND,'#cfb280',phase(1.96,2.52),0,26,-0.004)
const msP=phase(2.20,2.78)
tornPiece([[132,332],[320,308],[414,344],[364,394],[136,392]],88,MOSS,'#666b3f',4.5,(1-msP)*-42,0,0,msP)
// Beat 2B (2.75-3.95s, visible 3.8s): Torn rust lighthouse, cottages, cypress shards & sailboats
const lhP=phase(2.72,3.26)
tornPiece([[238,322],[252,204],[284,204],[298,322]],99,RUST,'#9e4832',3.2,0,(1-lhP)*-30,0,lhP)
tornPiece([[246,208],[268,182],[290,208]],104,SLATE,INK,2.6,0,(1-lhP)*-34,0,lhP)
tornPiece([[258,210],[278,210],[278,232],[258,232]],107,SUN,'#fff2c6',1.8,0,(1-lhP)*-30,0,lhP)
// Companion torn cottage & cypress shards
const ctP=phase(3.04,3.56)
tornPiece([[306,330],[306,274],[378,274],[378,330]],112,'#e9e0ce',SAND,3.0,0,(1-ctP)*22,0,ctP)
tornPiece([[298,278],[342,246],[386,278]],116,RUST,'#a34a34',3.0,0,(1-ctP)*-18,0,ctP)
tornPiece([[184,332],[198,266],[214,332]],121,'#676d42',MOSS,2.6,0,(1-ctP)*18,0,ctP)
// Two tiny torn-paper sailboats drifting gently across the sea strips
const boatP=phase(3.26,3.78),driftX=sin(time*0.9)*14
tornPiece([[518+driftX,294],[578+driftX,294],[566+driftX,310],[528+driftX,310]],130,SLATE,INK,2.2,0,(1-boatP)*16,0,boatP)
tornPiece([[548+driftX,238],[548+driftX,290],[578+driftX,290]],134,'#faf6ec',SAND,2.4,0,(1-boatP)*-18,0,boatP)
tornPiece([[656-driftX*0.7,264],[700-driftX*0.7,264],[692-driftX*0.7,276],[664-driftX*0.7,276]],138,RUST,SLATE,2.0,0,(1-boatP)*16,0,boatP)
tornPiece([[676-driftX*0.7,226],[676-driftX*0.7,262],[698-driftX*0.7,262]],142,'#faf6ec',SAND,2.2,0,(1-boatP)*-18,0,boatP)
// Climax torn-paper emblem seal stamping softly at 4.15s..4.55s (Hero 4.6s!)
const embP=phase(4.12,4.54)
if(embP>0.01){
 tornDisc(736,348,26,155,RUST,'#9e4832',embP)
 c.save();c.globalAlpha=embP
 text('@{t1}',736,356,20,'#fbf8f0','Songti SC',700)
 c.restore()
}
// === SIGNATURE #6: SERIF WORDS ON INDIVIDUAL TORN PAPER STRIPS LANDING ONE AFTER ANOTHER ===
const strips=[
 {t:'@{t2}',x:172,y:438,w:188,d:0.52,rot:-0.018},
 {t:'@{t3}',x:378,y:442,w:212,d:2.05,rot:0.014},
 {t:'@{t4}',x:608,y:436,w:212,d:3.52,rot:-0.012}
]
strips.forEach((st,idx)=>{
 const sp=phase(st.d,st.d+0.55)
 if(sp>0.01){
  tornStrip(st.x,st.y,st.w,46,170+idx*11,'#fbf8f0',SAND,sp,0,22,st.rot)
  c.save();c.globalAlpha=sp
  local(st.x+st.w/2,st.y+30+(1-sp)*22,st.rot,()=>text(st.t,0,0,20,'#2c2a25','Songti SC',700))
  c.restore()
 }
})
// === SIGNATURE #7: FRESH COLD-PRESS SHEET WITH JAGGED TORN EDGE SLIDING OVER AT 4.95s..6.0s (5.6s!) ===
const wipeP=phase(4.92,5.98)
if(wipeP>0.01){
 const edgeX=980-wipeP*468
 function buildWipe(ex){
  c.beginPath();c.moveTo(980,-10);c.lineTo(ex,-10)
  for(let j=0;j<=46;j++){
   const py=-10+j*12.4,jag=(rand(j*4.7+200)-.5)*22+sin(j*0.5)*7
   c.lineTo(ex+jag,py)
  }
  c.lineTo(980,550);c.closePath()
 }
 c.save();c.translate(-9,4);buildWipe(edgeX);c.fillStyle='rgba(58,56,51,.22)';c.fill();c.restore()
 c.save();buildWipe(edgeX-7);c.fillStyle='#fcfaf4';c.fill();c.restore()
 c.save();buildWipe(edgeX);c.fillStyle=PAPER;c.fill();c.clip()
 shade(edgeX+220,260,260,'#e2cfa844')
 c.textAlign='left';c.fillStyle=INK;c.font='500 26px "Songti SC"'
 c.fillText('@{t5}',edgeX+62,256)
 c.fillStyle='rgba(58,56,51,.58)';c.font='italic 14px "Georgia"'
 c.fillText('chapter ii · autumn harbour',edgeX+64,286)
 c.textAlign='center';c.restore()
}
```

### X10 · Particles

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Pure "drawn in code" particles: #05060b field, 1300 glowing flow-field streaks morphing between bold sampled typography ("CODE" -> "60 FPS" -> harmonic orbital sculpture -> "DRAWN.") + bloom & scatter
const NP=1300
if(!canvas._x10v2){
 const mkRng=seed=>{let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let r=Math.imul(s^(s>>>15),1|s);r=(r+Math.imul(r^(r>>>7),61|r))^r;return((r^(r>>>14))>>>0)/4294967296}}
 const rng=mkRng(1010)
 const shuf=arr=>{for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));const t0=arr[i];arr[i]=arr[j];arr[j]=t0}return arr}
 // Sample heavy bold typography at high resolution so particles read razor-crisp (Rule: 150-260px on 1080p)
 function sampleWord(str,fs){
  const oc=document.createElement('canvas');oc.width=720;oc.height=240
  const ox=oc.getContext('2d')
  ox.fillStyle='#ffffff';ox.textAlign='center';ox.textBaseline='middle'
  ox.font='900 '+fs+'px "Helvetica Neue","Arial Black",sans-serif'
  ox.fillText(str,360,124)
  const d=ox.getImageData(0,0,720,240).data,raw=[]
  for(let y=0;y<240;y+=2){
   for(let x=0;x<720;x+=2){
    if(d[(y*720+x)*4+3]>125)raw.push([480+(x-360)*1.08,242+(y-120)*1.08])
   }
  }
  shuf(raw)
  const out=[]
  for(let i=0;i<NP;i++){
   const p=raw.length?raw[i%raw.length]:[480,242]
   out.push([p[0]+(rng()-.5)*2.4,p[1]+(rng()-.5)*2.4])
  }
  return shuf(out)
 }
 const fCode=sampleWord('CODE',134)
 const fFps=sampleWord('60 FPS',124)
 const fDrawn=sampleWord('DRAWN.',118)
 // 3rd formation: 3D-projected harmonic rose & double orbital ring emblem
 const fEmblem=[]
 for(let i=0;i<NP;i++){
  if(i<NP*0.65){
   const a=(i/(NP*0.65))*pi*2*3
   const r=136*cos(a*4/3)+38*(rng()-.5)*0.4
   fEmblem.push([480+cos(a)*r*1.32,242+sin(a)*r*0.92])
  }else{
   const a=rng()*pi*2,ringR=166+(rng()-.5)*14
   const tilt=i%2?0.55:-0.55
   fEmblem.push([480+cos(a)*ringR*1.25,242+sin(a)*ringR*0.58+cos(a)*ringR*tilt*0.45])
  }
 }
 shuf(fEmblem)
 const pMeta=[]
 for(let i=0;i<NP;i++){
  pMeta.push({
   ang:rng()*pi*2,mag:0.35+rng()*0.95,ph:rng()*pi*2,
   sp:0.65+rng()*1.25,sz:1.2+rng()*1.65,
   ci:i%10===0?2:i%4===0?3:i%2===0?0:1,
   halo:rng()<0.18,
   flowX:rng()*960,flowY:rng()*540
  })
 }
 canvas._x10v2={forms:[fCode,fFps,fEmblem,fDrawn],pMeta}
}
const {forms,pMeta}=canvas._x10v2
// Near-black void #05060b + subtle ambient cyan/violet bloom nebula
bg('#05060b')
const bgG=c.createRadialGradient(480,244,24,480,244,440)
bgG.addColorStop(0,'rgba(78,56,168,0.18)');bgG.addColorStop(0.55,'rgba(24,78,128,0.08)');bgG.addColorStop(1,'rgba(5,6,11,0)')
c.fillStyle=bgG;c.fillRect(0,0,960,540)
// Palette: cyan, violet, white, pink (Signature Look)
const pal=[[56,232,255],[155,114,255],[244,247,255],[255,110,199]]
const sstep=(a,b,v)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k)}
// Background ambient flow-field streak particles drifting across the dark void
c.save();c.globalCompositeOperation='lighter'
for(let j=0;j<190;j++){
 const px=((rand(j*7+3)*960+time*(26+rand(j)*34))%1020)-30
 const py=rand(j*13+5)*540+sin(px*0.008+time*1.2+j)*18
 const ang=sin(px*0.006+time*0.7)*0.45+cos(py*0.007-time*0.5)*0.28
 const len=8+rand(j+2)*14
 const col=pal[j%4]
 c.strokeStyle='rgba('+col[0]+','+col[1]+','+col[2]+',0.22)'
 c.lineWidth=1.1;c.beginPath();c.moveTo(px,py);c.lineTo(px+cos(ang)*len,py+sin(ang)*len);c.stroke()
}
// Timeline choreography across all 5 QA frames:
// 0.8s -> "CODE" | 2.3s -> "60 FPS" | 3.8s -> Harmonic Orbital Emblem | 4.6s HERO -> "DRAWN." | 5.6s -> Kinetic Flow-Field Burst Scatter
function ptAt(i,tt){
 const m=pMeta[i]
 let A,B,e=0,burstF=0,scatterF=0
 if(tt<1.38){
  A=forms[0][i];B=forms[0][i];e=0
 }else if(tt<2.04){
  A=forms[0][i];B=forms[1][i];e=sstep(1.38,2.04,tt);burstF=sin(e*pi)
 }else if(tt<2.82){
  A=forms[1][i];B=forms[1][i];e=0
 }else if(tt<3.48){
  A=forms[1][i];B=forms[2][i];e=sstep(2.82,3.48,tt);burstF=sin(e*pi)*0.55
 }else if(tt<4.04){
  A=forms[2][i];B=forms[2][i];e=0
 }else if(tt<4.46){
  A=forms[2][i];B=forms[3][i];e=sstep(4.04,4.46,tt);burstF=sin(e*pi)*0.65
 }else{
  A=forms[3][i];B=forms[3][i];e=0;scatterF=sstep(4.95,5.96,tt)
 }
 // Gentle 3D rotation when in Emblem state (form 2)
 let ax=A[0],ay=A[1],bx=B[0],by=B[1]
 if(tt>2.82&&tt<4.46){
  const rot=tt*0.65,cr=cos(rot),sr=sin(rot)
  if(A===forms[2][i]){const dx=ax-480,dy=ay-242;ax=480+dx*cr-dy*sr*0.4;ay=242+dx*sr*0.25+dy*cr}
  if(B===forms[2][i]){const dx=bx-480,dy=by-242;bx=480+dx*cr-dy*sr*0.4;by=242+dx*sr*0.25+dy*cr}
 }
 let px=ax+(bx-ax)*e+cos(m.ang)*burstF*175*m.mag
 let py=ay+(by-ay)*e+sin(m.ang)*burstF*125*m.mag
 // Initial entry gather from flow field (0.0 - 0.52s)
 const gIn=sstep(0.0,0.52,tt)
 if(gIn<1){
  const fx=m.flowX+sin(tt*1.6+m.ph)*42,fy=m.flowY+cos(tt*1.3+m.ph)*34
  px=fx*(1-gIn)+px*gIn;py=fy*(1-gIn)+py*gIn
 }
 // Climax burst scatter into sweeping diagonal flow rivers (4.95s - 6.0s)
 if(scatterF>0){
  const sc=scatterF*scatterF
  const flowAng=sin(px*0.008+tt*1.8)*0.65-0.25
  px+=cos(m.ang)*sc*165*m.mag+cos(flowAng)*sc*280*(0.4+m.mag)
  py+=sin(m.ang)*sc*115*m.mag+sin(flowAng)*sc*150*(0.4+m.mag)
 }
 // Living micro-shimmer
 const shim=1-burstF*0.8
 px+=cos(m.ph+tt*2.1)*1.8*shim;py+=sin(m.ph*1.4+tt*1.9)*1.8*shim
 return [px,py]
}
// Render all 1,300 particles as luminous velocity streaks + core dot + selective bloom halo
for(let i=0;i<NP;i++){
 const m=pMeta[i],col=pal[m.ci]
 const [x1,y1]=ptAt(i,time)
 const [x0,y0]=ptAt(i,Math.max(0,time-0.055))
 const sh=0.72+0.28*sin(time*m.sp*2.6+m.ph)
 const rgb=col[0]+','+col[1]+','+col[2]
 // Velocity-aligned glowing streak
 const d2=(x1-x0)*(x1-x0)+(y1-y0)*(y1-y0)
 if(d2>1.2){
  c.strokeStyle='rgba('+rgb+','+(0.62*sh).toFixed(3)+')'
  c.lineWidth=m.sz*0.95;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()
 }
 // Bright particle core
 c.fillStyle='rgba('+rgb+','+(0.88*sh).toFixed(3)+')'
 c.beginPath();c.arc(x1,y1,m.sz,0,pi*2);c.fill()
 // Bloom halo on 18% of hero particles
 if(m.halo){
  c.fillStyle='rgba('+rgb+','+(0.095*sh).toFixed(3)+')'
  c.beginPath();c.arc(x1,y1,m.sz*4.2,0,pi*2);c.fill()
 }
}
c.restore()
// Crisp minimal caption under each formed shape (Signature #7, echoing 27.jpg X10!)
const caps=[
 {t:'Every number on screen has a source.',s:0.25,e:1.38},
 {t:'Deterministic motion locked to every beat.',s:1.96,e:2.82},
 {t:'Harmonic attractors sculpted in pure math.',s:3.38,e:4.06},
 {t:'Drawn in code — zero pre-rendered frames.',s:4.36,e:5.35}
]
caps.forEach(cp=>{
 const a=sstep(cp.s,cp.s+0.22,time)*(1-sstep(cp.e-0.22,cp.e,time))
 if(a>0.01){
  c.save();c.globalAlpha=a*0.94
  box(436,356,88,2.5,'rgba(56,232,255,0.55)',1.5)
  text(cp.t,480,388,19,'rgba(244,247,255,0.95)','Helvetica Neue',500)
  c.restore()
 }
})
// Subtle scatter-out ending cue during 5.30s..6.0s
const endCue=sstep(5.28,5.58,time)
if(endCue>0.01){
 c.save();c.globalAlpha=endCue*0.72
 text('1,300 PARTICLES · CURL FLOW FIELD',480,468,12,'rgba(56,232,255,0.85)','Menlo',600)
 c.restore()
}
```
