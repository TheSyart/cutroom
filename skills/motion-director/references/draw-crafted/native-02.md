# Cutroom drawings · native-02

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### CC2 · Twelve-frame line boil

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const s2=Math.floor(time*12),t12=s2/12,inkC='#18181b',foxC='#e85d3f',papC='#faf6ee'
const bl=(sd,amp=2)=>{const n=sin(sd*127.1+s2*311.7+13.7)*43758.5453;return((n-Math.floor(n))*2-1)*amp}
const s12=(a,b)=>ease((t12-a)/(b-a))
const write=(s,x,y,sz,col=inkC,al='left',wt=700,fm='"PingFang SC","Helvetica Neue",sans-serif')=>{
 c.fillStyle=col;c.textAlign=al;c.textBaseline='middle';c.font=wt+' '+sz+'px '+fm;c.fillText(s,x,y)
}
const cp=(pts,fl,shP,shC,stC=inkC,lw=2.6,sd=10,amp=1.8)=>{
 const bp=pts.map(([x,y],i)=>[x+bl(sd+i*2,amp),y+bl(sd+i*2+1,amp)])
 c.beginPath();bp.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 if(fl){c.fillStyle=fl;c.fill()}
 if(shP&&shC){
  c.save();c.clip();c.beginPath()
  shP.forEach(([x,y],i)=>{const bx=x+bl(sd+40+i*2,amp*.8),by=y+bl(sd+41+i*2,amp*.8);i?c.lineTo(bx,by):c.moveTo(bx,by)})
  c.closePath();c.fillStyle=shC;c.fill();c.restore()
 }
 if(lw>0){c.beginPath();bp.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.strokeStyle=stC;c.lineWidth=lw;c.lineJoin=c.lineCap='round';c.stroke()}
}
const rP=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
const bL=(x1,y1,x2,y2,col=inkC,lw=2.4,sd=1,amp=1.5)=>{
 c.beginPath();c.moveTo(x1+bl(sd,amp*.7),y1+bl(sd+1,amp*.7))
 c.quadraticCurveTo((x1+x2)*.5+bl(sd+2,amp),(y1+y2)*.5+bl(sd+3,amp),x2+bl(sd+4,amp*.7),y2+bl(sd+5,amp*.7))
 c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.stroke()
}
const pM=s12(1.8,2.65),pH=s12(3.85,4.65),camZ=1.04+.44*pM-.34*pH
bg('#c7ad8d')
c.save();c.translate(480,270);c.scale(camZ,camZ);c.translate(-(418+246*pM-174*pH),-(268+24*pM-20*pH))
for(let i=0;i<8;i++){const py=-20+i*78;box(-120,py,1200,76,i%2?'#c2a786':'#ccaf8e');line(-120,py,1080,py,'rgba(68,48,30,.14)',1.2)}
many(280,(i,a,b)=>box(-60+a*1080,-30+b*600,6+rand(i)*20,1.1,'rgba(82,56,34,.08)'))

cp([[44,72],[134,66],[140,148],[48,154]],'#fbf8f1',[[48,130],[140,122],[140,148],[48,154]],'#e3dacb',inkC,2.4,20,1.4)
;[[foxC,72,96],['#f2be49',110,94],['#3f7a68',74,128],['#2f4b7c',112,126]].forEach(([col,wx,wy],k)=>{
 dot(wx+bl(30+k,.9),wy+bl(35+k,.9),12,col);ring(wx+bl(30+k,.9),wy+bl(35+k,.9),12.5,inkC,1.8)
})
cp([[138,84],[634,62],[652,462],[154,482]],'#efe6d5',null,null,inkC,2.2,60,1.5)
cp(rP(146,68,502,400),papC,[[146,444],[648,438],[648,468],[146,468]],'#ebe2d0',inkC,3,80,1.7)
many(220,(i,a,b)=>box(154+a*484,78+b*380,2+rand(i)*5,1.1,'rgba(138,112,82,.09)'))

cp(rP(246,52,302,26),'#d6cfc2',rP(246,67,302,11),'#b5ada0',inkC,2.4,110,1.1)
dot(397+bl(118,.6),65,5.5,'#57534e');ring(397,65,5.5,inkC,1.8)
for(const px of [286,508]){box(px-16,61,32,8,'#57534e',4);c.strokeStyle=inkC;c.lineWidth=1.6;c.strokeRect(px-16,61,32,8)}

const fox=(fx,fy,sc,ps,al=1,sd=200)=>{
 if(al<=.02)return
 c.save();c.globalAlpha*=al;c.translate(fx,fy+(ps===1?-15:ps===2?-4*(s2%2):0)*sc);c.scale(sc*(ps===1?.91:1.04),sc*(ps===1?1.11:.96))
 local(-18,12,ps===1?-.45:.2*sin(s2*.9),()=>{
  cp([[0,0],[-28,-8],[-38,6],[-20,16]],foxC,[[-20,16],[-38,6],[-30,14]],'#bd4026',inkC,2.4,sd,1.4)
  cp([[-28,-8],[-38,6],[-31,-2]],papC,null,null,inkC,1.8,sd+8,1.1)
 })
 cp([[-14,-6],[14,-6],[18,24],[-18,24]],foxC,[[4,-6],[14,-6],[18,24],[2,24]],'#c24329',inkC,2.5,sd+16,1.4)
 cp([[-16,-8],[16,-8],[22,2],[-15,2]],'#273c66',null,null,inkC,2.2,sd+26,1.3)
 cp([[-12,-2],[-28,6+(ps===1?8:0)],[-22,13],[-8,3]],'#273c66',null,null,inkC,2,sd+34,1.5)
 cp([[-18,-32],[18,-32],[22,-8],[-20,-8]],foxC,[[6,-32],[18,-32],[22,-8],[6,-8]],'#c24329',inkC,2.5,sd+44,1.4)
 cp([[-18,-32],[-24,-49],[-8,-32]],foxC,null,null,inkC,2.4,sd+54,1.3)
 cp([[8,-32],[22,-49],[18,-32]],foxC,null,null,inkC,2.4,sd+62,1.3)
 cp([[-18,-17],[0,-14],[19,-17],[20,-8],[-19,-8]],papC,null,null,inkC,1.8,sd+70,1.1)
 if(s2%15===0){bL(-10,-21,-4,-21,inkC,2.2,sd+78,.7);bL(5,-21,11,-21,inkC,2.2,sd+82,.7)}
 else{dot(-7+bl(sd+78,.5),-21,2.5,inkC);dot(8+bl(sd+80,.5),-21,2.5,inkC)}
 const st=ps===1?9:3*(s2%2?1:-1);bL(-8,24,-10-st,36,inkC,3,sd+86,1);bL(9,24,11+st,36,inkC,3,sd+90,1)
 c.restore()
}

write('CUT 04 · @{t1}',180+bl(121,.8),106+bl(122,.8),15,inkC,'left',800)
write('SHEET A-12',612,106,12,'#786b59','right',700,'Menlo,monospace')
bL(176,120,616,120,inkC,1.8,125,1.1)

;[[178,'04-A @{t2}',.12,0],[328,'04-B @{t3}',.62,1],[478,'04-C @{t4}',1.18,2]].forEach(([px,tag,at,ps],idx)=>{
 const show=s12(at,at+.55),py=138
 cp(rP(px,py,134,104),'#fffdf8',null,null,inkC,2.2,140+idx*20,1.4)
 bL(px+10,py+80,px+124,py+80,'rgba(59,130,246,.38)',1.5,145+idx,1)
 if(show>.05){
  c.save();c.globalAlpha=.55*show;dot(px+68+bl(150+idx,1.5),py+52+bl(155+idx,1.5),32,idx===1?'#fde2a8':'#fbd4c4');c.restore()
  fox(px+68,py+56,.78,ps,show,220+idx*95)
  if(idx===1&&show>.4){bL(px+22,py+74,px+42,py+48,foxC,2,160,1.5);bL(px+30,py+80,px+50,py+56,foxC,1.8,166,1.5)}
 }
 write(tag,px+4,py+118,11,'#44403c','left',700)
})

const celF=s12(1.35,2.2),celC=s12(3.75,4.45)
cp(rP(178,278,436,160),'#fffcf5',null,null,inkC,2.4,510,1.5)
if(celF>.05){
 c.save();c.globalAlpha=.35+.65*celC;cp(rP(192,388,408,38),'#e6decb',null,null,'rgba(0,0,0,0)',0,520,1.2)
 dot(296+bl(525,2),346+bl(526,2),52,'#fde3ad');c.restore()
 bL(196,392,592,392,inkC,2.2,530,1.3);cp([[318,392],[412,390],[424,404],[308,405]],'#bedbe3',null,null,inkC,2,538,1.2)
 fox(278+36*celC,356,1.12,s2%4<2?2:0,celF,560)
 write('@{t5} 14 @{t6} · @{t7}',420,332,12.5,inkC,'left',800)
 write(celC>.5?'@{t8} · @{t9}':'@{t10}...',420,354,11.5,celC>.5?'#c2410c':'#78716c','left',700)
}

const fA=s12(1.85,2.55)
local(734,376,-.08,()=>{
 for(let p=0;p<5;p++){
  const lf=p===4?-9-12*Math.abs(sin(t12*4.5))*fA:-p*2.6
  cp([[-82,-50+lf],[82,-50+lf],[86,50+lf],[-78,50+lf]],p===4?'#fffdf8':'#efe6d5',null,null,inkC,2.2,620+p*12,1.3)
 }
 cp([[-86,-50],[-64,-50],[-60,50],[-82,50]],'#273c66',null,null,inkC,2.2,690,1)
 fox(10,-16-16*fA*Math.abs(sin(t12*4.5)),.94,s2%3===0?1:s2%3===1?2:0,.45+.55*fA,710)
 write('TAKE #'+(s2%8+1),68,34,10.5,'#786b59','right',700,'Menlo,monospace')
})

const mx=742,my=206
cp([[mx-44,my+48],[mx+74,my+52],[mx+82,my+72],[mx-36,my+68]],'rgba(58,38,22,.28)',null,null,'rgba(0,0,0,0)',0,740,1.4)
c.beginPath();c.arc(mx+48+bl(745,1.2),my+8+bl(746,1.2),22,-pi*.48,pi*.48)
c.strokeStyle=inkC;c.lineWidth=8;c.stroke();c.strokeStyle=foxC;c.lineWidth=3.6;c.stroke()
cp([[mx-46,my-34],[mx+46,my-34],[mx+40,my+54],[mx-40,my+54]],foxC,[[mx+10,my-34],[mx+46,my-34],[mx+40,my+54],[mx+6,my+54]],'#b93e24',inkC,3,750,1.7)
cp([[mx-45,my-36],[mx+45,my-36],[mx+42,my-24],[mx-42,my-24]],papC,null,null,inkC,2.6,770,1.2)
cp([[mx-35,my-32],[mx+35,my-32],[mx+32,my-26],[mx-32,my-26]],'#3b2316',null,null,inkC,1.8,778,1)
cp(rP(mx-42,my+4,84,14),papC,rP(mx+8,my+4,34,14),'#ded5c3',inkC,2,786,1.2)

for(let s=0;s<3;s++){
 c.beginPath()
 for(let k=0;k<=14;k++){const f=k/14,sx=mx-22+s*22+sin(f*5.6-t12*4.2+s*1.7)*(8+f*7)+bl(800+s*20+k,1.3);k?c.lineTo(sx,my-42-f*(72+18*pM)):c.moveTo(sx,my-42-f*(72+18*pM))}
 c.strokeStyle='rgba(250,246,238,.9)';c.lineWidth=4.4-s*.5;c.lineCap='round';c.stroke();c.strokeStyle=inkC;c.lineWidth=1.6;c.stroke()
}

const hO=s12(1.85,2.45)
if(hO<.99){
 local(250+s12(0,1.8)*265+hO*150,205+sin(t12*9)*9*(1-hO)+hO*210,-.28+.05*sin(t12*8),()=>{
  cp([[0,0],[18,-8],[136,-64],[126,-80],[8,-22]],'#f2be49',[[8,-22],[126,-80],[131,-72],[13,-15]],'#cc9829',inkC,2.4,860,1.2)
  cp([[0,0],[18,-8],[8,-22]],'#e7c8a0',null,null,inkC,2,870,1);cp([[0,0],[7,-3],[4,-9]],inkC,null,null,inkC,1.6,876,.6)
  cp([[34,-12],[96,-38],[116,12],[52,26]],'#f2c6a0',[[52,26],[116,12],[112,24],[54,32]],'#d4a17a',inkC,2.6,882,1.5)
  cp([[94,-34],[168,-46],[182,22],[110,18]],'#273c66',null,null,inkC,2.8,892,1.5)
 })
}
if(pH>.1){
 local(446,458-8*pH,.04,()=>{
  c.globalAlpha=pH;cp(rP(-90,-5,160,10),'#f2be49',rP(-90,1,160,4),'#c99326',inkC,2.2,905,1)
  cp([[70,-5],[90,0],[70,5]],'#ebd0ab',null,null,inkC,2,912,.9);dot(88,0,2.2,inkC)
 })
}

const lOn=s12(3.8,4.35)
if(lOn>.02){c.save();c.globalAlpha=.26*lOn;cp([[622,82],[148,476],[818,488],[716,96]],'#ffe07d',null,null,'rgba(0,0,0,0)',0,920,2);c.restore()}
bL(848,36,782,14,inkC,6,935,1.2);bL(782,14,686,58,inkC,6,940,1.2)
const tug=Math.exp(-Math.pow((time-3.92)/.22,2))*13
bL(696,74,696+bl(946,1.2),124+tug,inkC,2,946,1);dot(696+bl(948,1),126+tug,4.5,'#f2be49');ring(696,126+tug,4.5,inkC,1.8)
cp([[614,66],[684,34],[724,92],[636,104]],'#f2be49',[[664,44],[684,34],[724,92],[696,96]],'#c89222',inkC,3,950,1.5)
if(lOn>.1)dot(666+bl(960,1.2),86+bl(961,1.2),15*lOn,'#fff7d6')
c.restore()
```

### CC3 · One-point rain reflections

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const write=(s,x,y,sz,col,align='center',wt=700,fam='"PingFang SC","Songti SC",serif')=>{
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=wt+' '+sz+'px '+fam;c.fillText(s,x,y)
}
const radial=(x,y,r0,r1,c0,c1)=>{
 const g=c.createRadialGradient(x,y,r0,x,y,r1);g.addColorStop(0,c0);g.addColorStop(1,c1)
 c.fillStyle=g;c.beginPath();c.arc(x,y,r1,0,pi*2);c.fill()
}
const poly=(pts,fill)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()}
const mixRgb=(a,b,k)=>{const f=clamp(k);return `rgb(${Math.round(a[0]+(b[0]-a[0])*f)},${Math.round(a[1]+(b[1]-a[1])*f)},${Math.round(a[2]+(b[2]-a[2])*f)})`}

const dolly=ease(time/6),vx=480+sin(time*.5)*9,vy=292-dolly*14,fogC=[22,58,74]
const skyG=c.createLinearGradient(0,0,0,vy+20)
skyG.addColorStop(0,'#061118');skyG.addColorStop(.58,'#0d2430');skyG.addColorStop(1,'#1d4b5e')
bg(skyG)

// Distant elevated railway overpass & glowing amber vanishing-point archway (#ff8c42)
poly([[vx-195,vy-56],[vx+195,vy-56],[vx+195,vy+4],[vx-195,vy+4]],'#102b38')
for(let k=-4;k<=4;k++)box(vx+k*36-4,vy-76,8,22,'#143545')
box(vx-184,vy-78,368,6,'#173c4e')
radial(vx,vy-10,6,236,'rgba(255,140,66,.58)','rgba(255,140,66,0)')
poly([[vx-36,vy-40],[vx+36,vy-40],[vx+44,vy+4],[vx-44,vy+4]],'rgba(255,176,104,.44)')
radial(vx,vy-6,2,72,'rgba(255,222,176,.9)','rgba(255,140,66,0)')

const signsL=['@{t1}','@{t2}','@{t3}','@{t4}'],signsR=['@{t5}','@{t6}','@{t7}','@{t8}']
const lightCols=[]

for(let i=0;i<7;i++){
 const z0=(i+.12+dolly*.48)/7.3,z1=(i+.96+dolly*.48)/7.3
 const p0=Math.pow(clamp(z0),1.62),p1=Math.pow(clamp(z1),1.62),pm=(p0+p1)*.5
 const fog=1-Math.exp(-(1-p0)*2.1)
 const xL0=vx-38-p0*442,xL1=vx-38-p1*442,xR0=vx+38+p0*442,xR1=vx+38+p1*442
 const top0=vy-46-p0*276,top1=vy-46-p1*276,bot0=vy+2+p0*14,bot1=vy+2+p1*14

 poly([[xL1,top1],[xL0,top0],[xL0,bot0],[xL1,bot1]],mixRgb([13,34,46],fogC,fog*.72))
 poly([[xL1-48*p1,top1],[xL1,top1],[xL1,bot1],[xL1-48*p1,bot1]],mixRgb([8,21,29],fogC,fog*.78))
 poly([[xR0,top0],[xR1,top1],[xR1,bot1],[xR0,bot0]],mixRgb([15,36,48],fogC,fog*.72))
 poly([[xR1,top1],[xR1+48*p1,top1],[xR1+48*p1,bot1],[xR1,bot1]],mixRgb([9,23,31],fogC,fog*.78))

 const aw0=vy-14-p0*90,aw1=vy-14-p1*90
 poly([[xL1,aw1],[xL0,aw0],[xL0+18*p0+3,aw0+8*p0+2],[xL1+18*p1+3,aw1+8*p1+2]],mixRgb([6,16,22],fogC,fog*.58))
 poly([[xR0,aw0],[xR1,aw1],[xR1-18*p1-3,aw1+8*p1+2],[xR0-18*p0-3,aw0+8*p0+2]],mixRgb([6,16,22],fogC,fog*.58))

 const xmL=(xL0+xL1)*.5,xmR=(xR0+xR1)*.5
 for(let r=0;r<2;r++){
  const wy=vy-26-pm*(136+r*62),ww=Math.max(3,19*pm),wh=Math.max(5,27*pm)
  if(rand(i*11+r)>.3)box(xmL-ww*.5,wy,ww,wh,`rgba(255,178,110,${(.2+.3*pm)*(1-fog*.5)})`,1)
  if(rand(i*17+r+5)>.28)box(xmR-ww*.5,wy,ww,wh,`rgba(122,220,234,${(.18+.26*pm)*(1-fog*.5)})`,1)
 }

 const ign=phase(.16*(6-i),.72+.16*(6-i))
 if(i>=1&&i<=4&&ign>.05){
  const sw=Math.max(10,27*pm),sh=Math.max(30,104*pm)
  const drawSign=(sx,sy,warm,txt)=>{
   const col=warm?'#ff944d':'#6be4ea'
   radial(sx+sw*.5,sy+sh*.5,2,sh*.95,warm?`rgba(255,140,66,${.34*ign})`:`rgba(93,226,231,${.3*ign})`,'rgba(13,36,48,0)')
   box(sx-2,sy-2,sw+4,sh+4,'#08161f',2)
   box(sx,sy,sw,sh,warm?`rgba(255,235,212,${.93*ign})`:`rgba(220,252,254,${.91*ign})`,1.5)
   if(pm>.2)Array.from(txt).forEach((ch,ci)=>write(ch,sx+sw*.5,sy+sh*(.17+ci*.22),Math.max(7.5,14*pm),'#0a1d26','center',800))
   lightCols.push({x:sx+sw*.5,w:sw*1.25,h:sh*1.5,col,a:.42*ign*(1-fog*.35)})
  }
  drawSign(xL0+6+11*pm,vy-18-pm*172,i%2===0,signsL[i-1])
  drawSign(xR0-6-11*pm-sw,vy-16-pm*164,i%2===1,signsR[i-1])
 }
}

for(let w=0;w<3;w++){
 const wy=46+w*44-dolly*14;c.beginPath();c.moveTo(88+w*45,wy);c.quadraticCurveTo(vx,wy+28+w*7,872-w*45,wy+6)
 c.strokeStyle='rgba(7,19,26,.66)';c.lineWidth=1.4-w*.25;c.stroke()
}

const roadG=c.createLinearGradient(0,vy,0,540)
roadG.addColorStop(0,'#133443');roadG.addColorStop(.4,'#0b202b');roadG.addColorStop(1,'#050e14')
box(0,vy,960,540-vy,roadG)

// Act 2 Dramatic Car Headlight Sweep across Wet Street (peaks around 2.3s - 3.8s!)
const carU=phase(1.5,4.3),carVis=sin(clamp((time-1.4)/3.1)*pi)
const carX=vx-42+carU*92,carY=vy+8+carU*24,carSc=.48+carU*.58
if(carVis>.02){
 const sweepX=-250+carU*560
 c.save();c.globalAlpha=.48*carVis
 const bg0=c.createLinearGradient(carX,carY,carX+sweepX,540)
 bg0.addColorStop(0,'rgba(255,212,148,.98)');bg0.addColorStop(.55,'rgba(255,148,72,.38)');bg0.addColorStop(1,'rgba(255,140,66,0)')
 poly([[carX-14*carSc,carY],[carX+18*carSc,carY],[carX+sweepX+270,540],[carX+sweepX-190,540]],bg0)
 c.restore()
 poly([[carX-26*carSc,carY+2],[carX-17*carSc,carY-13*carSc],[carX+17*carSc,carY-13*carSc],[carX+26*carSc,carY+2]],'#07131b')
 for(const s of [-14,14])radial(carX+s*carSc,carY-2*carSc,1,28*carSc,`rgba(255,244,212,${.98*carVis})`,'rgba(255,140,66,0)')
 lightCols.push({x:carX+sweepX*.32,w:64,h:235,col:'#ffb36b',a:.48*carVis})
}

// Horizontally sine-sliced Wet-Ground Ripple Reflections
lightCols.push({x:vx,w:84,h:220,col:'#ff8c42',a:.48})
for(let s=0;s<46;s++){
 const sy=vy+3+s*((536-vy)/46),dN=(sy-vy)/(540-vy),sh=(540-vy)/46+.9
 const dx=sin(sy*.16+time*5.3)*(2.6+dN*5.8)
 lightCols.forEach(lc=>{
  if(sy>vy+lc.h*(1+dN*.42))return
  const fo=(1-(sy-vy)/(lc.h*1.48))*lc.a*(.48+.52*(1-dN))
  if(fo>.01){c.save();c.globalAlpha=clamp(fo);box(lc.x-lc.w*(.45+dN*.55)+dx,sy,lc.w*(.9+dN*1.1),sh,lc.col);c.restore()}
 })
}
for(const k of [-360,-210,210,360]){line(vx+k*.08,vy+2,vx+k,540,'rgba(130,206,224,.13)',1.2)}

// Umbrella Silhouette Walking into Depth + Mirrored Wet Reflection
const wDepth=1-clamp((time+.4)/6.5)*.66
const wx=vx+66*wDepth-18*(1-wDepth),wy=vy+16+Math.pow(wDepth,1.32)*206,wSc=.34+wDepth*.88,stP=sin(time*5.8)
c.save();c.globalAlpha=.38
for(let r=0;r<10;r++){
 const ry=wy+4+r*7.6*wSc;box(wx-16*wSc+sin(ry*.2+time*5.4)*3.6,ry,32*wSc*(1-r*.06),6*wSc,'#050d13')
}
c.restore()
local(wx,wy,0,()=>{
 c.scale(wSc,wSc)
 poly([[-7+stP*5,-26],[-2+stP*5,-26],[-3+stP*7,0],[-9+stP*7,0]],'#050e14')
 poly([[3-stP*5,-26],[8-stP*5,-26],[9-stP*7,0],[3-stP*7,0]],'#050e14')
 poly([[-13,-76],[12,-76],[19,-22],[-18,-22]],'#07141d')
 poly([[-13,-76],[-9,-76],[-14,-22],[-18,-22]],'rgba(255,164,92,.55)')
 c.beginPath();c.arc(0,-84,35,pi,pi*2);c.closePath();c.fillStyle='#0a1d29';c.fill()
 c.beginPath();c.arc(0,-84,35,pi*1.04,pi*1.48);c.strokeStyle='rgba(255,172,102,.76)';c.lineWidth=2.5;c.stroke()
 c.beginPath();c.arc(0,-84,35,pi*1.56,pi*1.96);c.strokeStyle='rgba(107,228,234,.52)';c.lineWidth=1.9;c.stroke()
})

// Expanding Puddle Ripples across All 6s
for(let p=0;p<10;p++){
 const cyc=(time*.68+p*.33)%1,py=vy+46+rand(p*19)*178,dN=(py-vy)/(540-vy),px=130+rand(p*31+3)*700
 const rx=(9+cyc*52)*(.45+dN*.88)
 c.beginPath();c.ellipse(px,py,rx,rx*.26,0,0,pi*2)
 c.strokeStyle=p%2?`rgba(255,176,112,${(1-cyc)*.48})`:`rgba(125,228,238,${(1-cyc)*.44})`;c.lineWidth=1.4;c.stroke()
}

// Rain streaks & dark foreground architectural pillar framing
c.beginPath()
for(let r=0;r<180;r++){
 const rx=((rand(r*7)*1120-time*118)%1120+1120)%1120-80,ry=((rand(r*13+9)*620+time*520)%620)-40,ln=14+rand(r)*16
 c.moveTo(rx,ry);c.lineTo(rx-ln*.22,ry+ln)
}
c.strokeStyle='rgba(186,232,244,.23)';c.lineWidth=1;c.stroke()

const fs=dolly*30
poly([[0,0],[90-fs,0],[72-fs,540],[0,540]],'#040b10');box(82-fs,0,10,540,'#07141c')
poly([[960,0],[872+fs,0],[892+fs,540],[960,540]],'#040b10')
poly([[0,0],[960,0],[960,32-dolly*8],[0,44-dolly*8]],'#040a0f')

const capA=phase(3.6,4.5)
if(capA>.02){
 c.save();c.globalAlpha=capA*.92
 write('@{t9} · @{t10}',122,64,14,'#d8eef4','left',600,'"PingFang SC",sans-serif')
 box(122,78,56,2,'#ff8c42');c.restore()
}
```

### UI1 · Perspective cursor

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const write=(s,x,y,sz,col='#fafafa',align='left',wt=600,fam='"PingFang SC","Helvetica Neue",sans-serif')=>{
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=wt+' '+sz+'px '+fam;c.fillText(s,x,y)
}
const sBox=(x,y,w,h,col,lw=1.2,r=10)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
const drawChk=(cx,cy,sz,col)=>{
 c.beginPath();c.moveTo(cx-sz*.5,cy);c.lineTo(cx-sz*.12,cy+sz*.4);c.lineTo(cx+sz*.55,cy-sz*.42)
 c.strokeStyle=col;c.lineWidth=2.1;c.lineCap=c.lineJoin='round';c.stroke()
}

bg('#12151c')
for(let gx=32;gx<940;gx+=28)for(let gy=26;gy<524;gy+=28)dot(gx,gy,.9,'rgba(255,255,255,.075)')
const glowG=c.createRadialGradient(510,260,20,510,260,390)
glowG.addColorStop(0,'rgba(20,154,88,.16)');glowG.addColorStop(.55,'rgba(79,93,255,.07)');glowG.addColorStop(1,'rgba(18,21,28,0)')
box(0,0,960,540,glowG)

const enter=phase(0,.95),selClip=phase(1.1,1.7),cmdOpen=phase(1.8,2.25)*(1-phase(3.1,3.45))
const clickHit=Math.exp(-Math.pow((time-2.82)/.16,2)),trimmed=phase(2.88,3.75),exportIn=phase(3.9,4.65)

local(456-34*exportIn,268,-.036+.014*exportIn,()=>{
 c.transform(.98,.044-.012*exportIn,-.078+.022*exportIn,.96,0,28*(1-enter))
 const wx=-350,wy=-200,ww=700,wh=400
 c.save();c.shadowColor='rgba(0,0,0,.62)';c.shadowBlur=54;c.shadowOffsetX=-18;c.shadowOffsetY=28
 box(wx,wy,ww,wh,'#181c25',16);c.restore()
 box(wx-6,wy+5,ww,wh,'#0d1016',16);box(wx,wy,ww,wh,'#191d27',16)
 sBox(wx,wy,ww,wh,'rgba(255,255,255,.13)',1.4,16)

 // Titlebar & Central Activity Island
 box(wx,wy,ww,38,'#202532',[16,16,0,0])
 ;['#ef4444','#f59e0b','#10b981'].forEach((col,i)=>dot(wx+22+i*16,wy+19,4.8,col))
 write('EP14_@{t1}',wx+82,wy+19,12,'#cbd5e1','left',600)

 box(-112,wy+7,224,24,trimmed>.5?'rgba(20,154,88,.22)':'rgba(255,255,255,.06)',12)
 sBox(-112,wy+7,224,24,trimmed>.5?'rgba(52,211,153,.5)':'rgba(255,255,255,.1)',1,12)
 dot(-96,wy+19,3.8,trimmed>.5?'#34d399':'#fbbf24')
 write(trimmed>.5?'@{t2} · @{t3} 24.6s':'@{t4} 3 @{t5} (24.6s)',-84,wy+19,11,trimmed>.5?'#6ee7b7':'#e2e8f0','left',600)

 const liveOn=phase(3.65,4.2)
 box(wx+ww-132,wy+8,116,22,liveOn>.3?'rgba(20,154,88,.24)':'#141821',11)
 dot(wx+ww-118,wy+19,3.5+sin(time*6)*.8*liveOn,liveOn>.3?'#34d399':'#64748b')
 write('LIVE · 60 FPS',wx+ww-108,wy+19,10.5,liveOn>.3?'#6ee7b7':'#94a3b8','left',700,'Menlo,monospace')

 // Left Transcript Pane
 box(wx+14,wy+50,206,186,'#13161f',10)
 write('@{t6}',wx+28,wy+70,11.5,'#94a3b8','left',700)
 let rowY=wy+96
 ;[['00:14','@{t7}',false],['00:19','[@{t8}... @{t9} 8.4s]',true],['00:28','@{t10}',false],['00:34','[@{t11}... @{t12}]',true],['00:46','@{t13}',false]].forEach(([tc,cp,bad])=>{
  const fold=bad?trimmed:0;if(fold>.96)return
  c.save();c.globalAlpha=1-fold*.92
  if(bad)box(wx+24,rowY-10,186,20,'rgba(239,68,68,.16)',5)
  write(tc,wx+28,rowY,10,'#64748b','left',600,'Menlo,monospace')
  write(cp,wx+66,rowY,11.5,bad?'#fca5a5':'#e2e8f0','left',600)
  if(bad&&selClip>.2)line(wx+66,rowY,wx+66+118*selClip,rowY,'#f87171',1.4)
  c.restore();rowY+=24*(1-fold*.85)+4*(1-fold)
 })

 // Upper-Right 16:9 Preview Stage
 const sx=wx+232,sy=wy+50,sw=454,sh=186
 box(sx,sy,sw,sh,'#0e1118',10);sBox(sx,sy,sw,sh,'rgba(255,255,255,.08)',1,10)
 box(sx+54,sy+12,288,162,'#161d2b',7)
 dot(sx+198,sy+68,21,'#cbd5e1')
 path(`M${sx+156} ${sy+152}Q${sx+162} ${sy+98} ${sx+198} ${sy+98}Q${sx+234} ${sy+98} ${sx+240} ${sy+152}Z`,'#334155')
 box(sx+224,sy+114,8,22,'#94a3b8',4);line(sx+228,sy+136,sx+228,sy+154,'#64748b',2)
 box(sx+92,sy+138,212,24,'rgba(15,23,42,.82)',6)
 write(trimmed>.5?'@{t14}':'@{t7}...',sx+198,sy+150,11,'#f8fafc','center',600)

 write('TC',sx+362,sy+36,10,'#64748b','left',700,'Menlo,monospace')
 const secVal=Math.round(102-24.6*trimmed)
 write('00:01:'+String(secVal%60).padStart(2,'0')+':14',sx+362,sy+54,13,'#f8fafc','left',700,'Menlo,monospace')
 write('@{t15}',sx+362,sy+88,10,'#64748b','left',600)
 write(trimmed>.5?'01:18':'01:42',sx+362,sy+108,18,trimmed>.5?'#34d399':'#e2e8f0','left',800,'Menlo,monospace')
 for(let ch=0;ch<2;ch++){
  const lv=.58+.26*sin(time*8+ch*1.4)
  box(sx+362+ch*14,sy+128,8,38,'#1e2636',3);box(sx+362+ch*14,sy+166-38*lv,8,38*lv,'#149a58',3)
 }

 // Multi-Track Timeline
 const tx=wx+14,ty=wy+246
 box(tx,ty,672,140,'#13161f',10)
 ;['V1 @{t16}','A1 @{t17}','C1 @{t18}'].forEach((l,r)=>write(l,tx+14,ty+34+r*36,10.5,'#94a3b8','left',600))
 let curX=tx+68
 ;[[126,false,'@{t19}'],[58,true,''],[152,false,'@{t20}'],[66,true,''],[164,false,'@{t21}']].forEach(([w,bad,cap],idx)=>{
  const cw=bad?w*(1-trimmed):w+trimmed*36;if(cw<1.5)return
  box(curX,ty+20,cw-3,26,bad?'rgba(239,68,68,.18)':'#232c3d',5)
  box(curX,ty+56,cw-3,28,bad?'rgba(239,68,68,.24)':selClip>.1?'rgba(20,154,88,.24)':'#1d2736',5)
  if(!bad&&selClip>.1)sBox(curX,ty+56,cw-3,28,trimmed>.5?'#34d399':'#4f5dff',1.3,5)
  const nb=Math.max(2,Math.floor((cw-10)/6))
  for(let b=0;b<nb;b++){const bh=bad?3:6+15*rand(idx*31+b);box(curX+5+b*6,ty+70-bh*.5,3,bh,bad?'#f87171':'#34d399',1.5)}
  if(!bad){box(curX,ty+94,cw-3,22,'#28253b',4);if(cw>65)write(cap,curX+8,ty+105,10,'#ddd6fe','left',600)}
  curX+=cw
 })
 const phX=tx+86+((time*58)%480);line(phX,ty+12,phX,ty+128,'#34d399',1.6);dot(phX,ty+12,4,'#34d399')

 // Act 2 Floating Command Palette
 if(cmdOpen>.02){
  const px=-146,py=-58-10*cmdOpen
  c.save();c.globalAlpha=cmdOpen;c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=32;c.shadowOffsetY=16
  box(px,py,312,118,'#222736',12);c.restore()
  c.save();c.globalAlpha=cmdOpen;sBox(px,py,312,118,'rgba(255,255,255,.18)',1.3,12)
  write('> @{t22}',px+16,py+22,11.5,'#94a3b8','left',600)
  line(px,py+38,px+312,py+38,'rgba(255,255,255,.08)',1)
  local(px+156,py+62,0,()=>{
   const sc=1-.035*clickHit;c.scale(sc,sc)
   box(-144,-17,288,34,'rgba(20,154,88,.28)',8);sBox(-144,-17,288,34,'#34d399',1.2,8)
   write('@{t23}',-130,0,12.5,'#fafafa','left',700)
   box(88,-10,44,20,'#149a58',5);write('@{t24}',110,0,10.5,'#fff','center',700)
  })
  write('@{t25}',px+26,py+98,11.5,'#64748b','left',500);c.restore()
 }

 // Act 3 Rendered Export Card sliding out cleanly with generous column spacing
 if(exportIn>.02){
  const ex=92+(1-exportIn)*90,ey=26
  c.save();c.globalAlpha=exportIn;c.shadowColor='rgba(0,0,0,.68)';c.shadowBlur=38;c.shadowOffsetX=-12;c.shadowOffsetY=18
  box(ex,ey,292,154,'#fafafa',14);c.restore()
  c.save();c.globalAlpha=exportIn;sBox(ex,ey,292,154,'#149a58',1.6,14)
  box(ex+16,ey+16,26,26,'rgba(20,154,88,.14)',8);drawChk(ex+29,ey+29,11,'#149a58')
  write('@{t26}',ex+50,ey+24,14,'#14161b','left',800)
  write('EP14_@{t27}_@{t28}.mp4',ex+50,ey+42,11,'#64748b','left',600,'Menlo,monospace')
  box(ex+16,ey+60,260,1,'#e2e8f0')
  ;[['@{t29}','4K 60fps',16],['@{t30}','01:18 (-25s)',98],['@{t31}','-16.0 LUFS',202]].forEach(([k,v,ox],i)=>{
   write(k,ex+ox,ey+82,10,'#64748b','left',600)
   write(v,ex+ox,ey+100,11.5,i===1?'#149a58':'#14161b','left',800,'Menlo,monospace')
  })
  const prog=phase(4.05,5.3)
  box(ex+16,ey+124,260,10,'#e2e8f0',5);box(ex+16,ey+124,Math.max(12,260*prog),10,'#149a58',5)
  c.restore()
 }

 // Vector macOS Cursor Arc
 const p1=phase(.4,1.55),p2=phase(1.85,2.68),p3=phase(3.4,4.55)
 let cx=-210+185*p1,cy=148-32*p1-24*sin(p1*pi)
 cx+=(98-cx)*p2;cy+=(4-cy)*p2-18*sin(p2*pi);cx+=(248-cx)*p3;cy+=(76-cy)*p3
 const rip=clamp((time-2.8)/.48);if(rip>0&&rip<1)ring(98,4,8+rip*34,`rgba(52,211,153,${1-rip})`,2.4)
 local(cx,cy,0,()=>{
  const sc=1-.14*clickHit;c.scale(sc,sc)
  path('M0 0L0 23L6 18L11 27L15 25L10 16L18 16Z','#ffffff')
  path('M0 0L0 23L6 18L11 27L15 25L10 16L18 16Z','#0f172a',1.5)
 })
})
```

### UI2 · Terminal to canvas

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const write=(s,x,y,sz,col='#f4f1ea',align='left',wt=600,fam='"PingFang SC","Helvetica Neue",sans-serif')=>{
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=wt+' '+sz+'px '+fam;c.fillText(s,x,y)
}
const sBox=(x,y,w,h,col,lw=1.2,r=12)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
const bezPt=(p0,p1,p2,p3,u0)=>{
 const m=1-u0
 return [m*m*m*p0[0]+3*m*m*u0*p1[0]+3*m*u0*u0*p2[0]+u0*u0*u0*p3[0],m*m*m*p0[1]+3*m*m*u0*p1[1]+3*m*u0*u0*p2[1]+u0*u0*u0*p3[1]]
}

// Gentle camera shift following causality from Left CLI -> Bridge -> Right NLE Canvas
const pan=phase(1.3,2.7),settle=phase(3.8,4.9)
const camZ=1.06-.06*settle,camX=448+56*pan-24*settle

bg('#12141a')
c.save();c.translate(480,270);c.scale(camZ,camZ);c.translate(-camX,-270)
grid(36,'rgba(255,255,255,.028)')
const amb=c.createRadialGradient(484,266,12,484,266,360)
amb.addColorStop(0,'rgba(20,154,88,.15)');amb.addColorStop(1,'rgba(18,20,26,0)')
box(0,0,960,540,amb)

// Left Matte Dark CLI Terminal Window
const tx=36,ty=62,tw=374,th=416
c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=36;c.shadowOffsetY=16;box(tx,ty,tw,th,'#171a22',14);c.restore()
sBox(tx,ty,tw,th,'rgba(255,255,255,.12)',1.4,14)
box(tx,ty,tw,36,'#1e232e',[14,14,0,0])
;['#ef4444','#f59e0b','#10b981'].forEach((col,i)=>dot(tx+20+i*15,ty+18,4.5,col))
write('claude-code · cutroom-mcp',tx+76,ty+18,11.5,'#94a3b8','left',600,'Menlo,monospace')

const termRows=[
 {t0:.1,t1:.72,col:'#f4f1ea',bd:'$',bCol:'#34d399',txt:'cutroom_edit --ep "08_@{t1}"'},
 {t0:.8,t1:1.4,col:'#93c5fd',bd:'1',bCol:'#38bdf8',txt:'precision_cut (-19.4s @{t2})'},
 {t0:1.52,t1:2.12,col:'#fcd34d',bd:'2',bCol:'#f59e0b',txt:'subtitle_sync (@{t3} 48 @{t4})'},
 {t0:2.24,t1:2.84,col:'#6ee7b7',bd:'3',bCol:'#149a58',txt:'loudness_lock (-16.0 LUFS)'},
 {t0:3.92,t1:4.45,col:'#34d399',bd:'OK',bCol:'#149a58',txt:'rev #08 @{t5}'}
]
termRows.forEach((r,i)=>{
 const prog=phase(r.t0,r.t1);if(prog<=0)return
 const ry=ty+68+i*62
 box(tx+14,ry-18,346,42,i===4?'rgba(20,154,88,.16)':'#12151c',8)
 if(i===4)sBox(tx+14,ry-18,346,42,'rgba(52,211,153,.48)',1,8)
 box(tx+22,ry-10,26,24,'rgba(255,255,255,.06)',5)
 write(r.bd,tx+35,ry+2,10.5,r.bCol,'center',800,'Menlo,monospace')
 const nC=Math.max(1,Math.floor(r.txt.length*prog))
 write(r.txt.slice(0,nC),tx+56,ry+2,12.8,r.col,'left',700,'Menlo,monospace')
 if(prog<1)box(tx+58+nC*7.8,ry-7,7,16,'#34d399')
 if(i>=1&&i<=3)dot(tx+tw,ry+2,5,prog>.85?'#34d399':'#334155')
})
write('STDIO TRANSPORT · 0.8ms RTT',tx+20,ty+th-22,10.5,'#64748b','left',600,'Menlo,monospace')
write(Math.round(140+1720*phase(.3,5.4))+' tok',tx+tw-18,ty+th-22,11,'#94a3b8','right',700,'Menlo,monospace')

// Right 2.5D Cutroom NLE Canvas Window
const rx=532,ry=62,rw=392,rh=416
c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=38;c.shadowOffsetY=16;box(rx,ry,rw,rh,'#f4f1ea',14);c.restore()
sBox(rx,ry,rw,rh,'rgba(255,255,255,.25)',1.4,14)
box(rx,ry,rw,42,'#ebe6dc',[14,14,0,0])

const syncDone=phase(3.85,4.45),syncMid=phase(1.65,2.2)
box(rx+68,ry+8,256,26,syncDone>.5?'#149a58':syncMid>.2?'#181c24':'#ded8cc',13)
dot(rx+84,ry+21,4+sin(time*7)*(syncMid*.9),syncDone>.5?'#bbf7d0':syncMid>.2?'#34d399':'#64748b')
write(syncDone>.5?'MCP @{t6} · @{t7} 08 @{t8}':syncMid>.2?'@{t9} Agent @{t10}...':'Cutroom @{t11} · @{t12}',rx+96,ry+21,11.5,syncDone>.5||syncMid>.2?'#ffffff':'#334155','left',700)

// 16:9 Stage Preview inside Right Canvas
const vx=rx+20,vy=ry+56,vw=352,vh=158
box(vx,vy,vw,vh,'#151821',10)
const hit1=phase(2.25,2.95),hit2=phase(2.85,3.55),hit3=phase(3.45,4.15)
for(let k=0;k<3;k++){
 const ch=[54,86,114][k]*(.22+.78*hit1)
 box(vx+58+k*84,vy+122-ch,54,ch,k===2?'#149a58':'#334155',[6,6,2,2])
}
if(hit2>.05){
 c.save();c.globalAlpha=hit2;box(vx+34,vy+124,284,24,'rgba(244,241,234,.95)',6)
 write('@{t13}',vx+176,vy+136,11,'#14161b','center',700);c.restore()
}

// 3-Track Timeline Snapping & Auto-Captioning
const tlY=ry+230
box(rx+20,tlY,352,168,'#eae5da',10);sBox(rx+20,tlY,352,168,'#d6cfc2',1,10)
const tracks=[
 {tag:'V1',y:tlY+28,sn:hit1,col:'#1e293b',hi:'#38bdf8',it:['@{t14} 01','@{t14} 02','@{t15} 03']},
 {tag:'T1',y:tlY+78,sn:hit2,col:'#312e48',hi:'#f59e0b',it:['@{t16}','@{t17}','@{t18}']},
 {tag:'A1',y:tlY+128,sn:hit3,col:'#163829',hi:'#149a58',it:['-16 LUFS','-16 LUFS','-16 LUFS']}
]
tracks.forEach((tr,rI)=>{
 write(tr.tag,rx+34,tr.y+13,11,'#475569','left',800,'Menlo,monospace')
 tr.it.forEach((lbl,k)=>{
  const rawX=rx+64+k*102+(k*16)*(1-tr.sn),cw=88+8*tr.sn
  if(rI===1&&tr.sn<.08)return
  c.save();if(rI===1)c.globalAlpha=tr.sn
  box(rawX,tr.y,cw,28,tr.sn>.4?tr.col:'#cfc8ba',6)
  box(rawX,tr.y,cw*tr.sn,3.5,tr.hi,2)
  write(lbl,rawX+cw*.5,tr.y+15,10.5,tr.sn>.4?'#f8fafc':'#64748b','center',700);c.restore()
 })
})

const scX=rx+72+((time*64)%274);line(scX,tlY+14,scX,tlY+158,'#149a58',1.8);dot(scX,tlY+14,4.2,'#149a58')
if(syncDone>.05&&syncDone<.98)ring(rx+196,ry+21,18+syncDone*46,`rgba(20,154,88,${1-syncDone})`,2.2)

// Luminous Bezier Data Packets Arcing across Central Bridge Hub
const hubX=471,hubY=258
for(let a=0;a<3;a++){
 const p0=[tx+tw,ty+70+(a+1)*62],p3=[rx,tracks[a].y+14],p1=[hubX-18,p0[1]-28+a*12],p2=[hubX+26,p3[1]-32+a*14]
 const grow=phase(1.35+a*.55,2.35+a*.55)
 c.beginPath();c.moveTo(p0[0],p0[1]);c.bezierCurveTo(p1[0],p1[1],p2[0],p2[1],p3[0],p3[1])
 c.strokeStyle='rgba(52,211,153,.16)';c.lineWidth=1.8;c.stroke()
 if(grow>0){
  c.beginPath()
  for(let s=0;s<=Math.max(2,Math.floor(28*grow));s++){const [bx,by]=bezPt(p0,p1,p2,p3,s/28);s?c.lineTo(bx,by):c.moveTo(bx,by)}
  c.strokeStyle='#149a58';c.lineWidth=2.6;c.stroke()
  const pktU=grow<1?grow:((time*.78+a*.33)%1),[kx,ky]=bezPt(p0,p1,p2,p3,pktU)
  c.save();c.shadowColor='#34d399';c.shadowBlur=16;dot(kx,ky,5.2,'#a7f3d0');dot(kx,ky,2.6,'#ffffff');c.restore()
 }
}
c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=18;box(hubX-42,hubY-22,84,44,'#181d27',12);c.restore()
sBox(hubX-42,hubY-22,84,44,'#149a58',1.5,12)
write('MCP',hubX,hubY-5,13,'#34d399','center',800,'Menlo,monospace')
write('JSON-RPC',hubX,hubY+11,9,'#94a3b8','center',700,'Menlo,monospace')
c.restore()
```

### UI3 · Screen recording zoom

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Cause -> Action -> Result borderless screencast optical zoom (ZERO red boxes or spotlight masks)
const clampR=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const ramp=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
const write=(s,x,y,sz,col='#14161b',align='left',wt=600,fam='"PingFang SC","Helvetica Neue",sans-serif')=>{
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=wt+' '+sz+'px '+fam;c.fillText(s,x,y)
}
const sBox=(x,y,w,h,col,lw=1,r=10)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}

// Smooth easeInOut 2.2x optical camera push-in & pull-back
const pushIn=ramp(time,1.15,2.45),pullBack=ramp(time,4.05,5.35)
const camBlend=pushIn*(1-pullBack),camZ=1+1.2*camBlend

const movePtr=ramp(time,1.1,2.55),ptrRetreat=ramp(time,4.15,5.25)
const ptrX=472+396*movePtr-64*ptrRetreat,ptrY=258-4*movePtr+44*ptrRetreat
const clickPress=Math.exp(-Math.pow((time-2.78)/.14,2))
const toggleOn=ramp(time,2.76,3.08),levelWave=ramp(time,2.85,3.75)

// Paired-control framing focal point: centers right Inspector card (label + toggle + dB meter) cleanly!
const focusX=480+(758-480)*camBlend,focusY=270+(246-270)*camBlend
const maxTx=((camZ-1)*960)/2,maxTy=((camZ-1)*540)/2
const camTx=clampR((480-focusX)*camZ,-maxTx,maxTx)
const camTy=clampR((270-focusY)*camZ,-maxTy,maxTy)

c.save()
c.translate(480+camTx,270+camTy);c.scale(camZ,camZ);c.translate(-480,-270)

const deskG=c.createLinearGradient(0,0,960,540)
deskG.addColorStop(0,'#dedbd2');deskG.addColorStop(1,'#cfcbc0')
box(0,0,960,540,deskG)
box(0,0,960,24,'rgba(248,246,240,.88)')
write('Cutroom Studio',18,12,11,'#14161b','left',800)
write('@{t1}    @{t2}    @{t3}    @{t4}    @{t5}',124,12,10.5,'#475569','left',500)
write('@{t6} 14:32',942,12,10.5,'#334155','right',600,'Menlo,monospace')

const wx=28,wy=36,ww=904,wh=484
c.save();c.shadowColor='rgba(15,23,42,.16)';c.shadowBlur=28;c.shadowOffsetY=10;box(wx,wy,ww,wh,'#f8f6f0',14);c.restore()
sBox(wx,wy,ww,wh,'#d5d1c6',1.2,14)
box(wx,wy,ww,38,'#f1eee6',[14,14,0,0]);line(wx,wy+38,wx+ww,wy+38,'#dfdbd0',1)
;['#ef4444','#f59e0b','#10b981'].forEach((col,i)=>dot(wx+20+i*15,wy+19,4.5,col))
write('@{t7} 42 @{t8} · @{t9}',wx+82,wy+19,12,'#1e293b','left',700)
box(wx+ww-118,wy+8,102,22,levelWave>.6?'#149a58':'#1e293b',6)
write(levelWave>.6?'@{t10}':'@{t11}',wx+ww-67,wy+19,10.5,'#ffffff','center',700)

// Left Media Bin
box(wx+12,wy+48,166,286,'#efece3',10);write('@{t12}',wx+24,wy+68,11,'#64748b','left',700)
;[['A1_@{t13}.wav','24:18',true],['A2_@{t14}.wav','24:18',false],['V1_@{t15}.mp4','24:18',false],['BGM_@{t16}.flac','01:12',false]].forEach(([nm,dur,act],i)=>{
 const iy=wy+88+i*54
 box(wx+20,iy,150,44,act?'#ffffff':'rgba(255,255,255,.48)',8)
 if(act)sBox(wx+20,iy,150,44,'#4f5dff',1.2,8)
 write(nm,wx+30,iy+16,10.5,'#14161b','left',700);write(dur,wx+30,iy+32,9.5,'#64748b','left',600,'Menlo,monospace')
})

// Center 16:9 Video Preview Stage
const vx=wx+190,vy=wy+48,vw=394,vh=286
box(vx,vy,vw,vh,'#14161d',10)
box(vx+16,vy+42,174,178,'#1d2230',8);box(vx+204,vy+42,174,178,'#1a202c',8)
for(const [hx,col] of [[vx+103,'#94a3b8'],[vx+291,'#cbd5e1']]){
 dot(hx,vy+106,22,col);path(`M${hx-42} ${vy+204}Q${hx-36} ${vy+144} ${hx} ${vy+144}Q${hx+36} ${vy+144} ${hx+42} ${vy+204}Z`,'#334155')
}
const hotW=1-levelWave
box(vx+16,vy+12,228,22,hotW>.5?'rgba(239,68,68,.22)':'rgba(20,154,88,.24)',6)
dot(vx+28,vy+23,3.8,hotW>.5?'#f87171':'#34d399')
write(hotW>.5?'@{t17} +2.4 dB · @{t18}':'@{t19} · @{t20} -16.0 LUFS',vx+40,vy+23,10.5,hotW>.5?'#fecaca':'#a7f3d0','left',700)
write('00:08:24:09',vx+vw-18,vy+23,11,'#94a3b8','right',700,'Menlo,monospace')
box(vx+58,vy+236,278,28,'rgba(255,255,255,.08)',7)
write('“@{t21}”',vx+197,vy+250,11.5,'#f8fafc','center',600)

// Right Inspector Panel (2.2x Paired-Control Focal Target: x = 624..920, fully inside [524..960]!)
const ix=wx+596,iy=wy+48,iw=296,ih=286
box(ix,iy,iw,ih,'#efece3',10);sBox(ix,iy,iw,ih,'#dfdbd0',1,10)
write('@{t22}',ix+16,iy+22,12.5,'#14161b','left',800)

box(ix+12,iy+40,272,48,'#ffffff',9);sBox(ix+12,iy+40,272,48,'#e2ded3',1,9)
write('@{t23}',ix+24,iy+58,12,'#14161b','left',700)
write('@{t24} · @{t25}',ix+24,iy+74,9.5,'#64748b','left',500)
box(ix+216,iy+53,54,22,'#e8ebff',6);write('@{t26}',ix+243,iy+64,10,'#4f5dff','center',700)

// Paired Loudness Row (Label + Toggle Switch)
const ry2=iy+98
box(ix+12,ry2,272,66,'#ffffff',10)
sBox(ix+12,ry2,272,66,toggleOn>.1?'#4f5dff':'#dcd7cb',toggleOn>.1?1.8:1,10)
write('@{t27}',ix+24,ry2+24,14,'#14161b','left',800)
write('@{t28} -16.0 LUFS · @{t29}',ix+24,ry2+45,10,'#64748b','left',600)

local(ix+245,ry2+33,0,()=>{
 const sc=1-.08*clickPress;c.scale(sc,sc)
 box(-23,-13,46,26,toggleOn>.5?'#4f5dff':'#cbd5e1',13)
 c.save();c.shadowColor='rgba(0,0,0,.22)';c.shadowBlur=4;c.shadowOffsetY=1
 dot(-10+20*toggleOn,0,10,'#ffffff');c.restore()
})

// Real-Time dB / LUFS Meter Card directly underneath toggle
const my3=iy+174
box(ix+12,my3,272,98,'#171922',10)
write('@{t30}',ix+24,my3+20,10.5,'#94a3b8','left',600)
const curLufs=(-7.4-8.6*levelWave+sin(time*9)*(1.4*(1-levelWave)+.1)).toFixed(1)
const curPeak=(2.4-3.4*levelWave+cos(time*11)*(.6*(1-levelWave)+.04)).toFixed(1)
write(curLufs+' LUFS',ix+270,my3+20,14,levelWave>.6?'#34d399':'#f87171','right',800,'Menlo,monospace')

for(let ch=0;ch<2;ch++){
 const by=my3+38+ch*18
 write(ch===0?'L':'R',ix+24,by+5,9.5,'#64748b','left',700,'Menlo,monospace')
 const rawL=.94+.06*sin(time*12+ch*1.7),safeL=.66+.03*sin(time*8+ch),lv=rawL+(safeL-rawL)*levelWave
 for(let s=0;s<24;s++)box(ix+40+s*9.5,by,7.2,10,s/24<lv?(s>19?'#ef4444':s>16?'#f59e0b':'#149a58'):'#262b38',2)
}
write('@{t31} '+(curPeak>0?'+':'')+curPeak+' dBTP',ix+24,my3+84,10,levelWave>.6?'#6ee7b7':'#fca5a5','left',700,'Menlo,monospace')
write(levelWave>.6?'@{t32}':'@{t33}',ix+270,my3+84,10,levelWave>.6?'#94a3b8':'#fbbf24','right',600)

// Bottom Multi-Clip Audio Timeline
const tx=wx+12,ty=wy+344
box(tx,ty,880,128,'#181b24',10)
for(let m=0;m<=6;m++){
 const rx=tx+68+m*128;line(rx,ty+8,rx,ty+16,'#475569',1)
 write('00:'+String(m*15).padStart(2,'0'),rx+4,ty+13,9,'#64748b','left',600,'Menlo,monospace')
}
write('V1 @{t34}',tx+12,ty+40,10,'#94a3b8','left',600)
for(let c0=0;c0<4;c0++){
 box(tx+68+c0*200,ty+28,194,24,'#273042',5)
 write(['@{t35}','@{t36}','@{t37}','@{t38}'][c0],tx+80+c0*200,ty+40,10,'#cbd5e1','left',600)
}
write('A1 @{t39}',tx+12,ty+90,10,'#94a3b8','left',600)
box(tx+68,ty+60,796,56,levelWave>.5?'rgba(20,154,88,.18)':'rgba(239,68,68,.12)',7)
sBox(tx+68,ty+60,796,56,levelWave>.5?'rgba(52,211,153,.5)':'rgba(248,113,113,.35)',1.1,7)
for(let b=0;b<88;b++){
 const rv=rand(b*17+5),wH=rv>.76?48:rv<.32?6:16+rv*22,eH=22+sin(b*.55)*5+rv*8,bh=wH+(eH-wH)*levelWave
 box(tx+78+b*8.9,ty+88-bh*.5,5.2,bh,bh>38&&levelWave<.5?'#f87171':levelWave>.5?'#34d399':'#94a3b8',2)
}
const phX=tx+110+time*112;line(phX,ty+18,phX,ty+120,'#4f5dff',1.8);dot(phX,ty+18,4,'#4f5dff')

local(ptrX,ptrY,0,()=>{
 const sc=1-.14*clickPress;c.scale(sc,sc)
 path('M0 0L0 21L5.5 16L10 24L13.5 22L9 14L16.5 14Z','#14161b')
 path('M0 0L0 21L5.5 16L10 24L13.5 22L9 14L16.5 14Z','#ffffff',1.3)
})
c.restore()
```

### DT1 · Telemetry and solid graphs

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Precision 2.5D benchmark bar monument comparison (EV1/EV2 editorial proof choreography)
const ramp=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
const win=(a,b,d,e)=>ramp(time,a,b)*(1-ramp(time,d,e))
const write=(s,x,y,sz,col='#f2f4f7',align='left',wt=600,fam='"PingFang SC","Helvetica Neue",sans-serif')=>{
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=wt+' '+sz+'px '+fam;c.fillText(s,x,y)
}
const poly=(pts,fill)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()}
const sBox=(x,y,w,h,col,lw=1.2,r=6)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}

const models=[
 {id:'Lite-8B',tier:'@{t1}',sc:56.4,cost:.18,par:true},
 {id:'Nova-32B',tier:'@{t2}',sc:63.8,cost:.34,par:true},
 {id:'Aster-R1',tier:'@{t3}',sc:71.2,cost:.48,par:true,hero:true},
 {id:'Cora-Max',tier:'@{t4}',sc:71.2,cost:2.02,par:false,rival:true},
 {id:'Arco-Pro',tier:'@{t5}',sc:73.6,cost:1.45,par:true},
 {id:'Vela-X',tier:'@{t6}',sc:74.4,cost:6.10,par:false}
]

// Distinct Act 2 progression between 2.3s (equality isolation) and 3.8s (zoomed cost-gap drawer reveal!)
const isolate=win(1.75,2.25,3.95,4.45)
const costZoom=win(2.55,3.35,3.95,4.45)
const drawerOpen=ramp(time,2.55,3.25)
const winnerOn=ramp(time,4.0,4.55)
const camZ=1+.06*isolate+.24*costZoom+.04*winnerOn
const camX=480+14*costZoom,camY=270+38*costZoom

bg('#111316')
c.save();c.translate(480,270);c.scale(camZ,camZ);c.translate(-camX,-camY)

const gx0=88,gx1=892,base=398,topY=128
const scY=sc=>base-((sc-40)/40)*(base-topY)
for(let sc=40;sc<=80;sc+=10){
 const py=scY(sc);line(gx0,py,gx1,py,sc===40?'#475569':'rgba(148,163,184,.12)',sc===40?1.6:1)
 write(sc+'%',gx0-14,py,11.5,'#64748b','right',700,'Menlo,monospace')
}
for(let vx=gx0;vx<=gx1;vx+=67)line(vx,topY,vx,base,'rgba(148,163,184,.05)',1)
poly([[gx0-16,base+14],[gx0+10,base],[gx1+18,base],[gx1-8,base+14]],'#1b1f27')
box(gx0-16,base+14,gx1-gx0+8,8,'#0b0d10')

// Editorial Narrative Headers across 3 beats
const h1=1-ramp(time,1.65,2.05),h2=win(1.85,2.22,3.88,4.25),h3=ramp(time,4.02,4.45)
const head=(num,ttl,sub,a,acc)=>{
 if(a<=.01)return
 c.save();c.globalAlpha=a;c.translate(0,(1-a)*8)
 write(num,gx0,50,15,acc,'left',800,'Menlo,monospace')
 write(ttl,gx0+36,50,22,'#f2f4f7','left',800);write(sub,gx1,51,13,acc,'right',700);c.restore()
}
head('01','@{t7}','SWE-Bench Verified · @{t8}',h1,'#94a3b8')
head('02',costZoom>.4?'@{t9} 4.2 @{t10}':'@{t11} 71.2%','Aster-R1 ($0.48)  vs  Cora-Max ($2.02)',h2,'#f97316')
head('03','@{t12} 76% @{t13}','@{t14} 4 @{t15}',h3,'#34d399')
line(gx0,78,gx1,78,'rgba(148,163,184,.2)',1)
write('@{t16} ↑',gx0,102,11.5,'#94a3b8','left',600)
write('UNIT: USD / TASK · TABULAR TELEMETRY',gx1,102,10.5,'#64748b','right',600,'Menlo,monospace')

const dx3=14,dy3=-9,coords=[]
models.forEach((m,i)=>{
 const grow=ramp(time,.12+i*.12,.95+i*.12),bx=114+i*130,bw=78
 const bh=Math.max(4,(base-scY(m.sc))*grow),by=base-bh
 const curSc=(40+(m.sc-40)*grow).toFixed(1),isPair=m.hero||m.rival
 const spread=costZoom*(i<2?-38:i>3?38:i===2?-14:14)
 const xPos=bx+spread
 const dim=1-.72*isolate*(isPair?0:1)-.38*winnerOn*(m.par?0:1)
 coords.push({x:xPos+bw*.5,y:by,m})

 c.save();c.globalAlpha=dim
 let fC='#cfd6e0',sC='#7c8798',tC='#eef2f6',txC='#111316'
 if(m.hero&&(isolate>.15||winnerOn>.1)){fC='#149a58';sC='#0c6338';tC='#34d399';txC='#f8fafc'}
 else if(m.rival&&costZoom>.15){fC='#e05638';sC='#96331e';tC='#fb923c';txC='#fff7ed'}
 else if(m.rival&&isolate>.15){fC='#e2e8f0';sC='#94a3b8';tC='#ffffff';txC='#111316'}
 else if(!m.par&&winnerOn>.3){fC='#2a303c';sC='#1b2028';tC='#3b4354';txC='#94a3b8'}

 poly([[xPos-6,base+4],[xPos+bw+4,base+4],[xPos+bw+18,base-5],[xPos+8,base-5]],'rgba(0,0,0,.42)')
 poly([[xPos+bw,by],[xPos+bw+dx3,by+dy3],[xPos+bw+dx3,base+dy3],[xPos+bw,base]],sC)
 poly([[xPos,by],[xPos+dx3,by+dy3],[xPos+bw+dx3,by+dy3],[xPos+bw,by]],tC)
 box(xPos,by,bw,bh,fC,[2,2,0,0])

 if(m.hero&&winnerOn>.2){
  const swP=((time*.75)%1.4)-.2
  c.save();c.beginPath();c.rect(xPos,by,bw,bh);c.clip()
  poly([[xPos-20+swP*120,by],[xPos+8+swP*120,by],[xPos-22+swP*120,base],[xPos-50+swP*120,base]],'rgba(255,255,255,.24)')
  c.restore()
 }
 if(bh>28){
  const tkC=txC==='#111316'?'rgba(17,19,22,.35)':'rgba(255,255,255,.45)'
  for(let t0=0;t0<=Math.floor((m.sc-40)*grow);t0+=2){
   const ty=base-(t0/40)*(base-topY);if(ty>by+4)box(xPos,ty,t0%10===0?13:t0%4===0?8:4,1.3,tkC)
  }
  write(curSc,xPos+bw*.5+2,by+24,16,txC,'center',800,'Menlo,monospace')
  if(bh>64)write(m.tier,xPos+bw*.5+2,by+44,10,txC,'center',600)
 }
 write(m.id,xPos+bw*.5,base+30,12,m.hero&&winnerOn>.3?'#34d399':'#e2e8f0','center',700,'Menlo,monospace')

 const showCost=isPair?drawerOpen:winnerOn
 if(showCost>.02){
  const dyS=base+46+(1-showCost)*-14
  c.save();c.globalAlpha*=showCost
  box(xPos+2,dyS,bw-4,28,m.hero?'rgba(20,154,88,.28)':m.rival?'rgba(224,86,56,.28)':'#1a1f28',5)
  sBox(xPos+2,dyS,bw-4,28,m.hero?'#34d399':m.rival?'#fb923c':'#334155',1.2,5)
  write('$'+m.cost.toFixed(2),xPos+bw*.5,dyS+14,12.5,m.hero?'#6ee7b7':m.rival?'#fdba74':'#cbd5e1','center',800,'Menlo,monospace')
  c.restore()
 }
 c.restore()
})

if(isolate>.02){
 const cA=coords[2],cB=coords[3],mid=(cA.x+cB.x)*.5
 c.save();c.globalAlpha=isolate
 c.setLineDash([4,4]);line(cA.x-42,cA.y,cB.x+54,cB.y,'#fbbf24',1.6);c.setLineDash([])
 box(mid-86,cA.y-42,172,30,'#1e222b',7);sBox(mid-86,cA.y-42,172,30,costZoom>.3?'#f97316':'#34d399',1.3,7)
 write(costZoom>.3?'@{t17} · @{t18} 4.2×':'@{t19} 71.2% @{t16}',mid,cA.y-27,12,'#fed7aa','center',800)
 if(drawerOpen>.1){
  const by0=base+84;c.globalAlpha=isolate*drawerOpen
  line(cA.x,by0,cB.x,by0,'#f97316',2);line(cA.x,by0-7,cA.x,by0,'#34d399',2);line(cB.x,by0-7,cB.x,by0,'#f97316',2)
  write('@{t20} $1.54  (4.2×)',mid,by0+16,12.5,'#fdba74','center',800,'Menlo,monospace')
 }
 c.restore()
}

if(winnerOn>.02){
 const pN=coords.filter(b=>b.m.par)
 c.save();c.globalAlpha=winnerOn;c.beginPath()
 pN.forEach((n,idx)=>{const px=n.x+7,py=n.y-5;idx?c.lineTo(px,py):c.moveTo(px,py)})
 c.strokeStyle='#34d399';c.lineWidth=2.2;c.stroke()
 pN.forEach(n=>{dot(n.x+7,n.y-5,5,'#111316');dot(n.x+7,n.y-5,3.2,'#34d399')})
 const hN=coords[2],lx=hN.x+7,ly=hN.y-5
 c.beginPath();c.moveTo(lx,ly);c.lineTo(lx-34,ly-36);c.lineTo(156,ly-36)
 c.strokeStyle='#34d399';c.lineWidth=1.6;c.stroke()
 box(150,ly-58,232,44,'#13261e',8);sBox(150,ly-58,232,44,'#149a58',1.4,8)
 const saved=Math.round(1120+420*clamp((time-4)/1.7))
 write('@{t21} · Aster-R1',164,ly-43,12.5,'#6ee7b7','left',800)
 write('71.2% @{t16} · @{t22} $'+saved.toLocaleString(),164,ly-26,10.5,'#d1fae5','left',600,'Menlo,monospace')
 c.restore()
}
c.restore()
```

### DT2 · Flight paths and flow

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Spatial transit flow-field map + live multi-channel anomaly trace oscilloscope (410ms -> 38ms reroute)
const clampR=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const ramp=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
const write=(s,x,y,sz,col='#e2e8f0',align='left',wt=600,fam='"PingFang SC","Helvetica Neue",sans-serif')=>{
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=wt+' '+sz+'px '+fam;c.fillText(s,x,y)
}
const sBox=(x,y,w,h,col,lw=1.2,r=8)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
const poly=(pts,fill,edge)=>{
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=1.1;c.stroke()}
}
const quadPt=(A,M,B,u0)=>{const m=1-u0;return [m*m*A.x+2*m*u0*M.x+u0*u0*B.x,m*m*A.y+2*m*u0*M.y+u0*u0*B.y]}

const spikeOn=ramp(time,1.45,2.15),clampWin=ramp(time,1.95,2.45)*(1-ramp(time,4.15,4.6))
const reroute=ramp(time,3.6,4.3),calm=ramp(time,3.85,4.55)
const focusSpike=spikeOn*(1-calm)

bg('#0b111d')
c.save()
c.translate(480,270);c.scale(1+.06*focusSpike,1+.06*focusSpike);c.translate(-480,-270-12*focusSpike)

// Top Tabular Telemetry Bar
box(28,18,904,42,'#111a2b',9);sBox(28,18,904,42,'rgba(56,189,248,.24)',1,9)
write('@{t1} · @{t2}',44,39,14,'#f8fafc','left',800)

const p99Val=Math.round(44+366*spikeOn*(1-calm)-6*calm+sin(time*7)*2)
const p99Col=calm>.6?'#34d399':spikeOn>.4?'#fb923c':'#38bdf8'
write('P99 @{t3}',548,39,11,'#94a3b8','left',600)
write(String(p99Val).padStart(3,' ')+' ms',666,39,17,p99Col,'right',800,'Menlo,monospace')

const stStr=calm>.5?'@{t4} ↓90.7%':spikeOn>.4?'FRA @{t5} · @{t6}':'@{t7}'
box(690,26,226,26,calm>.5?'rgba(20,154,88,.24)':spikeOn>.4?'rgba(249,115,22,.22)':'rgba(56,189,248,.15)',6)
write(stStr,803,39,11,p99Col,'center',700)

// Upper Spatial Flow-Field Transit Map
const mx=28,my=68,mw=904,mh=244
box(mx,my,mw,mh,'#0e1726',10);sBox(mx,my,mw,mh,'rgba(148,163,184,.15)',1,10)
c.save();c.beginPath();c.roundRect(mx,my,mw,mh,10);c.clip()
for(let x=mx+75;x<mx+mw;x+=92)line(x,my,x,my+mh,'rgba(56,189,248,.06)',1)
for(let y=my+48;y<my+mh;y+=52)line(mx,y,mx+mw,y,'rgba(56,189,248,.06)',1)

poly([[96,112],[238,98],[284,162],[218,212],[146,198],[104,152]],'#18263d','#283e61')
poly([[212,226],[274,244],[258,304],[218,294]],'#18263d','#283e61')
poly([[398,104],[516,96],[546,158],[446,178],[392,146]],'#18263d','#283e61')
poly([[426,194],[526,198],[542,286],[468,304],[428,248]],'#18263d','#283e61')
poly([[548,102],[794,112],[836,196],[734,242],[612,218],[556,164]],'#18263d','#283e61')
poly([[744,256],[838,262],[826,304],[752,298]],'#18263d','#283e61')

// Deterministic seeded vector flow-field streaks
for(let f=0;f<96;f++){
 const pr=(rand(f*13)+time*.18)%1
 const fx=mx+30+((rand(f*29+7)*820+pr*78)%840),fy=my+24+rand(f*41+3)*(mh-48)+sin(fx*.012+f)*8
 const ang=cos(fx*.007)*.32+sin(fy*.014)*.22,ln=11+rand(f)*13,fa=sin(pr*pi)*.32
 line(fx,fy,fx+cos(ang)*ln,fy+sin(ang)*ln,calm>.5?`rgba(52,211,153,${fa})`:`rgba(56,189,248,${fa})`,1.15)
}

const hubs=[
 {id:'SFO',cn:'@{t8}',x:158,y:174},{id:'NYC',cn:'@{t9}',x:256,y:164},
 {id:'FRA',cn:'@{t10}',x:458,y:142},{id:'SIN',cn:'@{t11}',x:696,y:244},{id:'TYO',cn:'@{t12}',x:814,y:172}
]

;[[0,1,-26],[1,2,-38],[2,3,-34]].forEach(([a,b,lift],idx)=>{
 const A=hubs[a],B=hubs[b],M={x:(A.x+B.x)*.5,y:Math.min(A.y,B.y)+lift}
 const grow=ramp(time,.15+idx*.35,.95+idx*.35),isF=(a===2||b===2)&&spikeOn>.25
 const eCol=calm>.5&&isF?'rgba(148,163,184,.25)':isF?'#f97316':'#38bdf8'
 c.beginPath()
 for(let s=0;s<=Math.floor(24*grow);s++){const [qx,qy]=quadPt(A,M,B,s/24);s?c.lineTo(qx,qy):c.moveTo(qx,qy)}
 c.strokeStyle=eCol;c.lineWidth=calm>.5&&isF?1.4:2.4
 if(isF&&calm>.5)c.setLineDash([4,4]);c.stroke();c.setLineDash([])
 if(grow>.85&&!(isF&&calm>.5)){
  const [px,py]=quadPt(A,M,B,(time*(isF?.22:.68)+idx*.31)%1);dot(px,py,3.8,isF?'#fdba74':'#e0f2fe')
 }
})

// Act 3 Automated Pacific Reroute
if(reroute>.01){
 ;[[hubs[0],{x:486,y:82},hubs[4],clamp(reroute*1.5)],[hubs[4],{x:786,y:236},hubs[3],clamp((reroute-.32)*1.5)]].forEach(([A,M,B,fg],idx)=>{
  if(fg<=0)return
  c.save();c.shadowColor='#34d399';c.shadowBlur=14;c.beginPath()
  for(let s=0;s<=Math.floor(28*fg);s++){const [qx,qy]=quadPt(A,M,B,s/28);s?c.lineTo(qx,qy):c.moveTo(qx,qy)}
  c.strokeStyle='#34d399';c.lineWidth=2.9;c.stroke();c.restore()
  const [px,py]=quadPt(A,M,B,fg<1?fg:((time*.95+idx*.45)%1));dot(px,py,4.6,'#a7f3d0')
 })
}

hubs.forEach((h,i)=>{
 const isFra=i===2,isTyo=i===4,hCol=isFra&&spikeOn>.3&&calm<.6?'#f97316':isTyo&&reroute>.2?'#34d399':'#38bdf8'
 if(isFra&&spikeOn>.3&&calm<.8)ring(h.x,h.y,10+((time*22)%22),'rgba(249,115,22,.55)',2)
 ring(h.x,h.y,7.5,hCol+'66',1.4);dot(h.x,h.y,4.4,hCol)
 const ly=isFra?h.y-18:h.y+18;box(h.x-42,ly-9,84,18,'rgba(11,17,29,.88)',4)
 write(h.id+' '+h.cn,h.x,ly,9.5,'#e2e8f0','center',700)
})
c.restore()

// Lower Live Multi-Channel Latency Spline Oscilloscope
const ox=28,oy=324,ow=904,oh=192
box(ox,oy,ow,oh,'#0e1523',10);sBox(ox,oy,ow,oh,'rgba(148,163,184,.18)',1.1,10)
const gxL=ox+64,gxR=ox+ow-24,gyT=oy+32,gyB=oy+oh-26
const msY=ms=>gyB-(clamp(ms/460)*(gyB-gyT))
;[0,100,200,300,400].forEach(ms=>{
 const py=msY(ms);line(gxL,py,gxR,py,ms===0?'#334155':'rgba(148,163,184,.09)',1)
 write(ms+'ms',gxL-10,py,10,'#64748b','right',600,'Menlo,monospace')
})

const sP99=tau=>{
 const bump=Math.exp(-Math.pow((tau-2.45)/.56,2))*368*(1-.91*ramp(tau,3.7,4.25))
 return (tau>3.9?38:44)+bump+sin(tau*11)*4.5+cos(tau*19)*2.5
}
const sP50=tau=>(tau>3.9?29:34)+sin(tau*8+1.2)*3.2+Math.exp(-Math.pow((tau-2.45)/.65,2))*28

const nPts=130,tracePts=[]
c.beginPath()
for(let k=0;k<=nPts;k++){
 const u0=k/nPts,tau=(time-2.6)+u0*2.8,px=gxL+u0*(gxR-gxL),py=msY(sP50(tau))
 k?c.lineTo(px,py):c.moveTo(px,py)
}
c.strokeStyle='rgba(56,189,248,.45)';c.lineWidth=1.6;c.stroke()

c.beginPath()
for(let k=0;k<=nPts;k++){
 const u0=k/nPts,tau=(time-2.6)+u0*2.8,ms=sP99(tau),px=gxL+u0*(gxR-gxL),py=msY(ms)
 tracePts.push([px,py]);k?c.lineTo(px,py):c.moveTo(px,py)
}
c.save();c.shadowColor=p99Col;c.shadowBlur=12;c.strokeStyle=p99Col;c.lineWidth=2.7;c.stroke();c.restore()

const [hx,hy]=tracePts[Math.round(.928*nPts)]
dot(hx,hy,4.8,'#ffffff');ring(hx,hy,8,p99Col,1.8)

// Act 2 P99 Spike Detection Clamp Window centered cleanly over the peak!
const spU=(2.45-(time-2.6))/2.8
if(clampWin>.02&&spU>.06&&spU<.96){
 const cx=gxL+spU*(gxR-gxL),cw=162,wx0=clampR(cx-cw*.5,gxL+4,gxR-cw-4)
 c.save();c.globalAlpha=clampWin
 box(wx0,gyT-4,cw,gyB-gyT+4,'rgba(249,115,22,.15)',4)
 line(wx0,gyT-4,wx0,gyB,'#f97316',2);line(wx0+cw,gyT-4,wx0+cw,gyB,'#f97316',2)
 box(wx0+6,gyT+4,cw-12,22,'#2a160d',5);sBox(wx0+6,gyT+4,cw-12,22,'#f97316',1.2,5)
 write('P99 @{t13} · 410ms',wx0+cw*.5,gyT+15,10.5,'#fed7aa','center',800,'Menlo,monospace')
 c.restore()
}
if(calm>.15){
 c.save();c.globalAlpha=calm
 box(hx-182,hy-36,166,26,'#102920',6);sBox(hx-182,hy-36,166,26,'#34d399',1.2,6)
 write('@{t14} 38ms · @{t15}',hx-99,hy-23,11,'#6ee7b7','center',800);c.restore()
}
write('CH1: P50 @{t16}',gxL+6,oy+16,10.5,'#38bdf8','left',700,'Menlo,monospace')
write('CH2: P99 @{t17}',gxL+142,oy+16,10.5,p99Col,'left',700,'Menlo,monospace')
c.restore()
```

### DT3 · Geometry and wave terrain

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Structured multi-layer token-flow Sankey/DAG on 3B1B Cartesian plane + harmonic synthesis bars
const ramp=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
const write=(s,x,y,sz,col='#f4f1ea',align='left',wt=600,fam='"PingFang SC","Helvetica Neue",sans-serif')=>{
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=wt+' '+sz+'px '+fam;c.fillText(s,x,y)
}
const sBox=(x,y,w,h,col,lw=1.3,r=10)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
const ribbon=(x0,y0,x1,y1,w,col,grow=1)=>{
 if(grow<=.01||w<=.3)return
 const xe=x0+(x1-x0)*grow,ye=y0+(y1-y0)*ease(grow),mx=(x0+xe)*.5
 c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(mx,y0,mx,ye,xe,ye)
 c.strokeStyle=col;c.lineWidth=w;c.lineCap='butt';c.stroke()
}
const bezXY=(x0,y0,x1,y1,u0)=>{
 const mx=(x0+x1)*.5,m=1-u0
 return [m*m*m*x0+3*m*m*u0*mx+3*m*u0*u0*mx+u0*u0*u0*x1,m*m*m*y0+3*m*m*u0*y0+3*m*u0*u0*y1+u0*u0*u0*y1]
}

const qBuild=ramp(time,1.2,2.3)*(1-ramp(time,2.85,3.95))
const rebal=ramp(time,2.65,3.85),synthOn=ramp(time,3.55,4.45)
const camPush=.08*qBuild

bg('#0d1117')
c.save();c.translate(480,270);c.scale(1+camPush,1+camPush);c.translate(-480-12*qBuild,-270-16*qBuild)
for(let x=40;x<=920;x+=44)line(x,68,x,508,'rgba(96,165,250,.075)',1)
for(let y=84;y<=508;y+=44)line(40,y,920,y,'rgba(96,165,250,.075)',1)

// Top Live Tabular Throughput Telemetry Header (ticks across all 6s)
box(36,18,888,44,'#131923',10);sBox(36,18,888,44,'rgba(96,165,250,.3)',1.1,10)
write('@{t1} · @{t2} (MoE DAG)',54,40,14,'#f4f1ea','left',800)

const tps=Math.round(1420-360*qBuild+3560*rebal+time*56)
const totTok=Math.round(time*2920+rebal*6400),qDep=Math.round(136*qBuild)
write('@{t3}',488,40,10.5,'#94a3b8','left',600)
write(String(qDep).padStart(3,'0')+' req',588,40,14,qDep>35?'#fb923c':'#34d399','right',800,'Menlo,monospace')
write('@{t4}',622,40,10.5,'#94a3b8','left',600)
write(tps.toLocaleString()+' tok/s',770,40,15,rebal>.5?'#34d399':'#60a5fa','right',800,'Menlo,monospace')
write('@{t5} '+totTok.toLocaleString(),906,40,11.5,'#cbd5e1','right',700,'Menlo,monospace')

const nIn={x:88,y:278,w:104,h:86},nRt={x:256,y:278,w:112,h:96}
const nKv={x:468,y:122,w:148,h:58},nW1={x:468,y:214,w:148,h:62},nW2={x:468,y:312,w:148,h:72},nW3={x:468,y:416,w:148,h:62}
const nOut={x:706,y:278,w:204,h:244}

const wKv=6+12*rebal,w1=8+10*rebal,w2=21-14*rebal,w3=7+10*rebal
ribbon(nIn.x+nIn.w*.5,nIn.y,nRt.x-nRt.w*.5,nRt.y,26,'rgba(96,165,250,.32)',ramp(time,0,.6))

const lanes=[
 {tg:nKv,w:wKv,col:'rgba(52,211,153,.36)',pC:'#6ee7b7',dl:.4},
 {tg:nW1,w:w1,col:'rgba(96,165,250,.34)',pC:'#93c5fd',dl:.5},
 {tg:nW2,w:w2,col:qBuild>.35?'rgba(249,115,22,.44)':'rgba(96,165,250,.3)',pC:qBuild>.35?'#fdba74':'#93c5fd',dl:.45},
 {tg:nW3,w:w3,col:'rgba(96,165,250,.34)',pC:'#93c5fd',dl:.58}
]
lanes.forEach((ln,idx)=>{
 const g1=ramp(time,ln.dl,ln.dl+.85),g2=ramp(time,ln.dl+.7,ln.dl+1.55)
 const xA=nRt.x+nRt.w*.5,yA=nRt.y-24+idx*16,xB=ln.tg.x-ln.tg.w*.5,yB=ln.tg.y
 const xC=ln.tg.x+ln.tg.w*.5,xD=nOut.x-nOut.w*.5,yD=nOut.y-42+idx*28
 ribbon(xA,yA,xB,yB,ln.w,ln.col,g1)
 ribbon(xC,yB,xD,yD,ln.w*(idx===2?1-.48*qBuild:1),rebal>.4?'rgba(52,211,153,.36)':ln.col,g2)
 const spd=idx===2&&qBuild>.3?.36:.88+.38*rebal
 for(let p=0;p<3;p++){
  if(g1>.2){const u1=(time*spd+p*.33+idx*.17)%1;if(u1<=g1){const [px,py]=bezXY(xA,yA,xB,yB,u1);dot(px,py,3.4,ln.pC)}}
  if(g2>.2){const u2=(time*spd+p*.33+idx*.23+.15)%1;if(u2<=g2){const [px,py]=bezXY(xC,yB,xD,yD,u2);dot(px,py,3.4,rebal>.5?'#6ee7b7':ln.pC)}}
 }
})

// Stage 1 Input Node
box(nIn.x-nIn.w*.5,nIn.y-nIn.h*.5,nIn.w,nIn.h,'#151c28',10);sBox(nIn.x-nIn.w*.5,nIn.y-nIn.h*.5,nIn.w,nIn.h,'#60a5fa',1.4,10)
write('@{t6}',nIn.x,nIn.y-18,12.5,'#f4f1ea','center',800)
c.beginPath()
for(let k=0;k<=36;k++){const f=k/36,wx=nIn.x-36+f*72,wy=nIn.y+14+sin(f*10-time*7)*9;k?c.lineTo(wx,wy):c.moveTo(wx,wy)}
c.strokeStyle='#60a5fa';c.lineWidth=2;c.stroke()

// Stage 2 MoE Router Node
box(nRt.x-nRt.w*.5,nRt.y-nRt.h*.5,nRt.w,nRt.h,'#161e2c',10)
sBox(nRt.x-nRt.w*.5,nRt.y-nRt.h*.5,nRt.w,nRt.h,rebal>.3?'#34d399':'#60a5fa',1.5,10)
write('@{t7}',nRt.x,nRt.y-26,12.5,'#f4f1ea','center',800)
write(rebal>.3?'@{t8}':'@{t9} W·x',nRt.x,nRt.y-8,10,rebal>.3?'#6ee7b7':'#93c5fd','center',600,'Menlo,monospace')
;[wKv,w1,w2,w3].forEach((wv,wi)=>{
 const bx=nRt.x-36+wi*20,bh=clamp(wv/21)*26
 box(bx,nRt.y+34-bh,12,bh,wi===2&&qBuild>.3?'#f97316':'#60a5fa',2)
})

// Stage 3 Cache & Parallel Workers
const drawW=(nd,ttl,sub,bCol,pct,qB=0)=>{
 const x0=nd.x-nd.w*.5,y0=nd.y-nd.h*.5
 box(x0,y0,nd.w,nd.h,'#151b26',9);sBox(x0,y0,nd.w,nd.h,bCol,1.5,9)
 write(ttl,x0+12,y0+18,11.5,'#f4f1ea','left',800)
 write(Math.round(pct)+'%',x0+nd.w-12,y0+18,11.5,bCol,'right',800,'Menlo,monospace')
 if(qB>0){
  for(let q=0;q<10;q++)box(x0+12+q*12.5,y0+36,9.5,18,q<Math.round(qB*10)?'#f97316':'#222b3a',2)
 }else{
  write(sub,x0+12,y0+40,10,'#94a3b8','left',600,'Menlo,monospace')
  box(x0+12,y0+nd.h-10,(nd.w-24)*clamp(pct/100),4,bCol,2)
 }
}
drawW(nKv,'KV @{t10}','HIT 68% · 0.4ms','#34d399',42+36*rebal)
drawW(nW1,'@{t11} 01','FP8 @{t12}','#60a5fa',48+38*rebal)
drawW(nW2,qBuild>.3?'@{t13} 02 · @{t14}':'@{t11} 02','@{t15}',qBuild>.3?'#f97316':'#34d399',52+45*qBuild+28*rebal,qBuild)
drawW(nW3,'@{t11} 03','FP8 @{t12}','#60a5fa',44+41*rebal)

// Stage 4 Unified Output Synthesis + Harmonic Frequency Terrain
const ox0=nOut.x-nOut.w*.5,oy0=nOut.y-nOut.h*.5
box(ox0,oy0,nOut.w,nOut.h,'#141b27',12);sBox(ox0,oy0,nOut.w,nOut.h,synthOn>.4?'#34d399':'#60a5fa',1.6,12)
write('@{t16}',ox0+16,oy0+24,13.5,'#f4f1ea','left',800)
write(synthOn>.4?'@{t17} · @{t18} +3.4×':'@{t19}...',ox0+16,oy0+44,11,synthOn>.4?'#6ee7b7':'#93c5fd','left',700)

const spM=oy0+136
c.beginPath()
for(let i=0;i<=64;i++){
 const f=i/64,sx=ox0+18+f*(nOut.w-36),ang=(f-.5)*pi*3.5
 const amp=(14+28*rebal)*(sin(ang-time*5.2)*.65+cos(ang*2.1+time*3.6)*.35)
 i?c.lineTo(sx,spM-amp):c.moveTo(sx,spM-amp)
}
c.strokeStyle=synthOn>.4?'#34d399':'#60a5fa';c.lineWidth=2.5;c.stroke()

for(let b=0;b<20;b++){
 const f=b/19,bx=ox0+20+f*(nOut.w-44)
 const bh=Math.max(6,(16+44*(.35+.65*rebal))*Math.abs(sin(f*5.2-time*4.4)*.7+cos(f*9+time*2.8)*.35))
 const bC=synthOn>.4?'#34d399':'#60a5fa'
 box(bx,oy0+214-bh,5.5,bh,bC+'aa',2);box(bx,oy0+214-bh,5.5,3,'#f4f1ea',1)
}
write('TTFT '+Math.round(184-160*rebal)+'ms',ox0+16,oy0+230,10.5,'#94a3b8','left',700,'Menlo,monospace')
write('BATCH 64 · VERIFIED',ox0+nOut.w-16,oy0+230,10,'#6ee7b7','right',700,'Menlo,monospace')
c.restore()
```

### KT1 · Editorial grid

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Swiss modernist / Biennale Yellow poster choreography (strict 3-color palette: #f2e9d2, #f6c23e, #1d2a68)
const paperC = '#f2e9d2', solarC = '#f6c23e', indigoC = '#1d2a68'
const ramp = (v, a, b) => {
  const k = clamp((v - a) / (b - a))
  return k * k * k * (10 + k * (-15 + 6 * k))
}
const write = (s, x, y, sz, col = indigoC, align = 'left', wt = 800, fam = '"PingFang SC","Helvetica Neue",sans-serif') => {
  c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'
  c.font = wt + ' ' + sz + 'px ' + fam; c.fillText(s, x, y)
}
const clipText = (rx, ry, rw, rh, fn) => {
  c.save(); c.beginPath(); c.rect(rx, ry, rw, rh); c.clip(); fn(); c.restore()
}

const beat1 = ramp(time, .05, .95)
const beat2 = ramp(time, 1.85, 2.85)
const beat3 = ramp(time, 3.75, 4.55)

bg(paperC)
for (let i = 0; i < 1800; i++) {
  box(rand(i * 11) * 960, rand(i * 23 + 7) * 540, 1 + rand(i) * 2.2, 1, i % 3 ? 'rgba(29,42,104,.045)' : 'rgba(246,194,62,.12)')
}

const mx = 42, my = 28, mw = 876, mh = 484
c.strokeStyle = indigoC; c.lineWidth = 2; c.strokeRect(mx, my, mw, mh)
for (let col = 1; col < 12; col++) {
  const gx = mx + (mw / 12) * col
  line(gx, my, gx, my + mh, 'rgba(29,42,104,.09)', 1)
}
line(mx, my + 42, mx + mw, my + 42, indigoC, 1.8)
line(mx, my + mh - 92, mx + mw, my + mh - 92, indigoC, 1.8)

clipText(mx, my, mw, 42, () => {
  const dy = (1 - beat1) * 28
  write('@{t1}', mx + 18, my + 21 + dy, 12.5, indigoC, 'left', 800)
  write('BIENNALE DI ARCHITETTURA  ·  ZÜRICH — KYOTO', mx + mw - 18, my + 21 + dy, 11.5, indigoC, 'right', 700, 'Menlo,monospace')
})

const fieldY = my + 42, fieldH = mh - 134
const yellowW = (mw * beat1) - (mw * (5 / 12)) * beat2
box(mx, fieldY, Math.max(0, yellowW), fieldH, solarC)

const indW = mw * (5 / 12), indX = mx + mw - indW
if (beat2 > .01) {
  clipText(indX, fieldY, indW, fieldH, () => {
    const slideY = (1 - beat2) * fieldH
    box(indX, fieldY + slideY, indW, fieldH, indigoC)
    const cx = indX + indW * .5, cy = fieldY + slideY + 132
    const rot = -pi * .35 * (1 - beat2) + (time - 2.8) * .22
    dot(cx, cy, 68, solarC)
    local(cx, cy, rot, () => {
      box(-74, -7, 148, 14, indigoC)
      ring(0, 0, 48, indigoC, 2.2)
      dot(48, 0, 5.5, paperC)
      line(0, -68, 0, 68, indigoC, 1.6)
    })
    dot(cx, cy, 16, indigoC); dot(cx, cy, 5, paperC)

    write('PAVILION', indX + 26, fieldY + slideY + 244, 11.5, solarC, 'left', 700, 'Menlo,monospace')
    write('04', indX + 24, fieldY + slideY + 286, 56, paperC, 'left', 800, 'Georgia,serif')
    line(indX + 106, fieldY + slideY + 260, indX + 106, fieldY + slideY + 312, solarC, 1.6)
    write('@{t2}', indX + 122, fieldY + slideY + 274, 12.5, paperC, 'left', 700)
    const deg = (41.2 + sin(time * 1.1) * 1.6).toFixed(1)
    write(deg + '° N  ·  @{t3}', indX + 122, fieldY + slideY + 298, 13.5, solarC, 'left', 800, 'Menlo,monospace')
  })
}
if (beat2 > .05) line(indX, fieldY, indX, fieldY + fieldH * beat2, indigoC, 2.2)

clipText(mx, fieldY, mw - indW * beat2, fieldH, () => {
  const r1 = ramp(time, .18, 1.05), r2 = ramp(time, .38, 1.25), shiftX = -12 * beat2
  c.fillStyle = indigoC; c.textAlign = 'left'; c.textBaseline = 'middle'
  c.font = 'italic 700 84px Georgia,"Times New Roman",serif'
  c.fillText('LUMIÈRE', mx + 26 + shiftX, fieldY + 76 + (1 - r1) * 96)

  line(mx + 26, fieldY + 132, mx + 480, fieldY + 132, indigoC, 1.8)
  const vx = mx + 26 + 340 * (.25 + .75 * ease((time % 6) / 6))
  box(vx, fieldY + 127, 22, 10, indigoC)

  write('@{t4}', mx + 24 + shiftX, fieldY + 196 + (1 - r2) * 105, 76, indigoC, 'left', 900)

  const subIn = ramp(time, 2.2, 3.1)
  if (subIn > .02) {
    c.save(); c.globalAlpha = subIn
    box(mx + 26, fieldY + 264, 174, 48, indigoC)
    write('@{t5}', mx + 113, fieldY + 288, 20, paperC, 'center', 800)
    write('@{t6}', mx + 216, fieldY + 278, 15, indigoC, 'left', 800)
    write('@{t7} 48 @{t8}', mx + 216, fieldY + 300, 11.5, indigoC, 'left', 600)
    c.restore()
  }
})

if (beat3 > .01) {
  c.save()
  c.beginPath(); c.arc(indX, fieldY + 132, 24 * beat3, pi * .5, pi * 1.5); c.closePath(); c.fillStyle = indigoC; c.fill()
  c.beginPath(); c.arc(indX, fieldY + 132, 24 * beat3, -pi * .5, pi * .5); c.closePath(); c.fillStyle = paperC; c.fill()
  c.restore()
}

const fy = my + mh - 92, fIn = ramp(time, 3.55, 4.45)
clipText(mx, fy, mw, 92, () => {
  const dy = (1 - fIn) * 44
  line(mx + 292, fy, mx + 292, fy + 92, indigoC, 1.5)
  line(mx + 624, fy, mx + 624, fy + 92, indigoC, 1.5)
  write('@{t9}', mx + 22, fy + 26 + dy, 10.5, indigoC, 'left', 700)
  write('@{t10} · @{t11}', mx + 22, fy + 52 + dy, 16, indigoC, 'left', 800)
  write('@{t12}', mx + 314, fy + 26 + dy, 10.5, indigoC, 'left', 700)
  write('2026.10.18 — 12.30', mx + 314, fy + 52 + dy, 19, indigoC, 'left', 800, 'Georgia,serif')
  box(mx + 644, fy + 18 + dy, 212, 34, indigoC)
  write('@{t13}  10:00 — 21:00', mx + 750, fy + 35 + dy, 12.5, solarC, 'center', 800, 'Menlo,monospace')
  box(mx + 644, fy + 62 + dy, 212, 8, 'rgba(29,42,104,.16)')
  box(mx + 644, fy + 62 + dy, 212 * clamp((time - 3.6) / 2.2), 8, solarC)
  c.strokeStyle = indigoC; c.lineWidth = 1.2; c.strokeRect(mx + 644, fy + 62 + dy, 212, 8)
})
```

### KT2 · Mechanical split flap

```json
{"parts":["brush"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Elastic physical typography, baseline rail collisions & Braun obsidian split-flap hero lockup
const darkC = '#131418', ivoryC = '#f4f1ea', vermC = '#e84c1e'
const write = (s, x, y, sz, col = ivoryC, align = 'center', wt = 800, fam = '"PingFang SC","Helvetica Neue",sans-serif') => {
  c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'
  c.font = wt + ' ' + sz + 'px ' + fam; c.fillText(s, x, y)
}
const strokeBox = (x, y, w, h, col, lw = 1.4, r = 10) => {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.strokeStyle = col; c.lineWidth = lw; c.stroke()
}
const dropSpring = (tNow, tStart, tHit) => {
  if (tNow < tStart) return { pos: 0, sq: 0 }
  if (tNow < tHit) {
    const f = (tNow - tStart) / (tHit - tStart)
    return { pos: f * f, sq: -.14 * f }
  }
  const dt = tNow - tHit
  return { pos: 1, sq: .28 * Math.exp(-dt * 7.2) * cos(dt * 24) }
}

bg(darkC)
const railA = 206, railB = 414
for (const ry of [railA, railB]) {
  line(44, ry, 916, ry, '#343846', 2.4)
  for (let tx = 56; tx <= 904; tx += 24) line(tx, ry, tx, ry + (tx % 96 === 56 ? 10 : 5), '#2b2f3c', 1.2)
}
write('WORKFLOW IMPACT  ·  @{t1}', 54, 44, 12.5, '#8e95a5', 'left', 700, 'Menlo,monospace')
line(44, 64, 916, 64, 'rgba(244,241,234,.12)', 1)

// ACT 1: Heavy Hero Block drops onto Rail A (tHit = 0.82s), knocking legacy tokens off along rails!
const heroPhys = dropSpring(time, .28, .82), hitDt1 = Math.max(0, time - .82)
;[
  { txt: '@{t2}', x0: 154, w: 146, vx: -420, vy: -35, spin: -1.9 },
  { txt: '@{t3}', x0: 348, w: 146, vx: 460, vy: -68, spin: 2.3 },
  { txt: '@{t4}', x0: 558, w: 172, vx: 540, vy: -24, spin: 1.6 }
].forEach((tk) => {
  const ox = tk.x0 + tk.vx * Math.pow(hitDt1, .88), oy = railA - 34 + tk.vy * hitDt1 + 290 * hitDt1 * hitDt1
  const fade = clamp(1 - hitDt1 * 1.15)
  if (fade <= .02) return
  local(ox, oy, tk.spin * hitDt1, () => {
    c.globalAlpha = fade
    box(-tk.w * .5, -30, tk.w, 60, '#1f222b', 10); strokeBox(-tk.w * .5, -30, tk.w, 60, '#3a3f4e', 1.4, 10)
    write(tk.txt, 0, 1, 22, '#94a3b8', 'center', 700)
  })
})

if (hitDt1 > 0 && hitDt1 < .55) {
  const p = hitDt1 / .55
  c.save(); c.beginPath(); c.ellipse(306, railA, 30 + p * 170, 6 + p * 18, 0, 0, pi * 2)
  c.strokeStyle = `rgba(232,76,30,${(1 - p) * .75})`; c.lineWidth = 2.4; c.stroke(); c.restore()
}

if (heroPhys.pos > 0) {
  const hy = -110 + (railA + 110) * heroPhys.pos, sx = 1 + heroPhys.sq
  local(306, hy, 0, () => {
    c.scale(sx, 1 / sx)
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 24; c.shadowOffsetY = 8
    box(-244, -108, 488, 108, ivoryC, 14); c.restore()
    write('@{t5}', 0, -52, 74, darkC, 'center', 900)
    box(-226, -8, 48, 8, vermC, 2)
  })
}

// ACT 2: Vermilion Kinetic Slug slams into Rail B (t = 2.38s -> distinct action between 2.3s & 3.8s!)
const slugSlide = clamp((time - 2.02) / .38)
const slugHitDt = Math.max(0, time - 2.4)
const slugBounce = slugHitDt > 0 ? -18 * Math.exp(-slugHitDt * 8) * sin(slugHitDt * 26) : 0
const slugSq = slugHitDt > 0 ? .22 * Math.exp(-slugHitDt * 8) * cos(slugHitDt * 26) : 0

if (time > 2.02) {
  const sx0 = -160 + (182 + 160) * ease(slugSlide) + slugBounce
  local(sx0 + 104, railB, 0, () => {
    const kX = 1 - slugSq
    c.scale(kX, 1 / kX)
    box(-208, -118, 208, 118, vermC, 14)
    write('@{t6}', -104, -68, 56, ivoryC, 'center', 900)
    write('214.7s  →  9.2s', -104, -22, 14, '#ffd7c9', 'center', 800, 'Menlo,monospace')
  })
}

// 5-Tile Braun Obsidian Mechanical Split-Flap Counter Bank: [ 2 ][ 3 ][ . ][ 4 ][ × ]
const flaps = ['2', '3', '.', '4', '×'], pool = '0123456789.×+'
const bankAppear = phase(1.65, 2.15)

flaps.forEach((targetCh, i) => {
  if (bankAppear <= .01) return
  const waveDt = Math.max(0, time - (2.41 + i * .06))
  const nudgeX = waveDt > 0 ? 15 * Math.exp(-waveDt * 6.5) * sin(waveDt * 20) : 0
  const lockTime = 2.75 + i * .24, locked = time >= lockTime, rolling = time >= 2.4 && !locked
  const cyc = time * 17 + i * 2.7
  const glyph = !rolling && time < 2.4 ? '0' : locked ? targetCh : pool[Math.floor(cyc) % pool.length]
  const fw = i === 2 ? 64 : 108, fh = 136
  const fx = (i === 0 ? 314 : i === 1 ? 432 : i === 2 ? 550 : i === 3 ? 624 : 742) + nudgeX, fy = railB - fh

  c.save(); c.globalAlpha = bankAppear
  c.save(); c.shadowColor = 'rgba(0,0,0,.62)'; c.shadowBlur = 18; c.shadowOffsetY = 7
  box(fx, fy, fw, fh, '#1b1e27', 11); c.restore()
  strokeBox(fx, fy, fw, fh, locked && i === 4 ? vermC : '#363b4a', locked ? 1.8 : 1.2, 11)
  box(fx + 4, fy + 4, fw - 8, fh * .5 - 5, '#262a36', [8, 8, 2, 2])
  box(fx + 4, fy + fh * .5 + 2, fw - 8, fh * .5 - 6, '#1d202a', [2, 2, 8, 8])
  write(glyph, fx + fw * .5, fy + fh * .5 + 3, i === 2 ? 64 : 76, locked && i === 4 ? vermC : ivoryC, 'center', 800, 'Menlo,monospace')
  if (rolling) {
    const fCos = cos((cyc % 1) * pi), lH = Math.abs(fCos) * (fh * .46)
    box(fx + 4, fCos > 0 ? fy + fh * .5 - lH : fy + fh * .5, fw - 8, lH, 'rgba(255,255,255,.12)', 3)
  }
  box(fx, fy + fh * .5 - 1.8, fw, 3.6, '#0c0d11')
  box(fx - 2, fy + fh * .5 - 9, 5, 18, '#52586a', 2); box(fx + fw - 3, fy + fh * .5 - 9, 5, 18, '#52586a', 2)
  c.restore()
})

// ACT 3: Final Stamp Block ("9.2 @{t7}") drops onto upper-right Rail A (tHit = 4.18s)
const stampPhys = dropSpring(time, 3.78, 4.18)
if (stampPhys.pos > 0) {
  const sy0 = -90 + (railA + 90) * stampPhys.pos, sx = 1 + stampPhys.sq
  local(742, sy0, 0, () => {
    c.scale(sx, 1 / sx)
    c.save(); c.shadowColor = 'rgba(232,76,30,.28)'; c.shadowBlur = 26; c.shadowOffsetY = 8
    box(-168, -108, 336, 108, '#1e212b', 14); c.restore()
    strokeBox(-168, -108, 336, 108, vermC, 2.2, 14)
    box(-152, -92, 102, 24, vermC, 5)
    write('@{t8}', -101, -80, 11.5, ivoryC, 'center', 800)
    write('9.2 @{t7}', 0, -34, 48, ivoryC, 'center', 900)
  })
}

// Living Bottom Vocal-Stress Equalizer & Millisecond Vernier Bar
const footIn = phase(3.85, 4.55)
if (footIn > .02) {
  c.save(); c.globalAlpha = footIn
  for (let b = 0; b < 32; b++) {
    const pulse = 5 + 14 * Math.abs(sin(b * .45 - time * 6.5) * cos(b * .2 + time * 3.1))
    box(56 + b * 12, 486 - pulse * .5, 6, pulse, b % 4 === 0 ? vermC : '#3f4556', 2)
  }
  write('@{t9}  00:09.20  ·  @{t10} ↓76%', 908, 486, 13.5, ivoryC, 'right', 700, 'Menlo,monospace')
  c.restore()
}
```
