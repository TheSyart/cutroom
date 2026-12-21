# Cutroom drawings · series-o-06

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O51 · The Deer Hunter

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b)=>ease((time-a)/(b-a))
const act=time<1.95?1:time<3.75?2:3
const u1=clamp(time/1.95),u2=clamp((time-1.95)/1.8),u3=clamp((time-3.75)/2.25)
bg('#d9d5c6')
const dh=(x0,y0,x1,y1,col,lw=.75)=>{c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
function tPatch(x,y,w,h,cA,cB,n,ang,sd){
 for(let i=0;i<n;i++){
  const px=x+rand(sd+i*3.1)*w,py=y+rand(sd+i*7.3)*h,ln=3.5+rand(sd+i*11.7)*7.5,a2=ang+(rand(sd+i*5.9)-.5)*.34
  dh(px,py,px+cos(a2)*ln,py+sin(a2)*ln,i%3===0?cB:cA,.65+rand(sd+i)*.45)
 }
}
function drawStag(cx,cy,sc,dir=1,al=0){
 local(cx,cy,0,()=>{
  c.scale(sc*dir,sc)
  ;['M-26 8L-29 36L-32 64','M-15 9L-13 38L-10 64','M16 7L19 36L22 64','M24 8L30 37L34 62'].forEach((d,i)=>{
   path(d,i%2?'#4d3c28':'#3a2c1c',3.4);path(d,'#6a5234',1.2)
  })
  path('M-34 8Q-36-10-14-14Q12-18 32-12Q38-2 34 10Q10 18-24 14Z','#6a5234')
  path('M-30-6Q-8-16 26-11Q18-4-22-2Z','#9a845c88')
  path('M-28 8Q0 16 28 9Q18 14-24 13Z','#3b2d1d')
  path('M-34 2L-42 10L-34 12Z','#d9d5c6')
  local(24,-10,-.05+al*.08,()=>{
   path('M-8 10L4-28L18-34L32-29L30-22L16-18L10 12Z','#5a452b')
   path('M2-24L15-30L28-27L16-22Z','#8a735288');path('M4-30L-6-41L2-35Z','#4d3a24')
   dot(19,-27,2.2,'#1d1711');dot(19.6,-27.6,.7,'#d9d5c6')
   const ant='M8-32Q3-52-6-66M2-48L-12-52M-2-56L8-64M12-33Q20-54 31-68M18-48L32-53M24-58L18-67'
   path(ant,'#2e2418',2.4);path(ant,'#8a7858aa',.85)
  })
  for(let i=0;i<36;i++){const hx=-28+rand(i*4.3)*56,hy=-10+rand(i*9.1)*20;dh(hx,hy,hx+5,hy+1.5,i%2?'#3d2f1e88':'#b8a27466',.7)}
 })
}
function drawValley(panX,yB,sc=1){
 c.save();c.translate(panX,yB);c.scale(sc,sc)
 path('M-160 110Q40 34 250 64Q480 96 710 42Q920 8 1140 58V220H-160Z','#a8aca4')
 path('M-160 132Q110 72 340 102Q590 128 830 74Q1010 48 1140 88V230H-160Z','#8e938c')
 path('M-80 146Q180 124 440 142Q710 158 1060 132L1060 154Q700 176 430 160Q170 142-80 164Z','#c5c7bd')
 for(let i=0;i<55;i++){const rx=-40+rand(i*6.7)*1040,ry=136+rand(i*11.3)*20;dh(rx,ry,rx+14+rand(i)*16,ry+.5,'#8a8f8866',.75)}
 ;[110,146,174,218,266,304].forEach((sx,idx)=>{
  const sh=56+(idx%3)*18
  box(sx-18,128-sh*.45,36,sh*.48,'#5a5b54');path(`M${sx-20} ${128-sh*.45}L${sx} ${118-sh*.45}L${sx+20} ${128-sh*.45}Z`,'#464741')
  box(sx-15,126-sh*.45,30,3,'#8a4e32aa');path(`M${sx-4} 128L${sx-2.4} ${128-sh}H${sx+2.4}L${sx+4} 128Z`,'#484842')
  for(let p=0;p<8;p++){
   const dr=(time*9+p*14+idx*7)%110,px=sx+dr*.95,py=128-sh-dr*.24-sin(dr*.05+idx)*4,pr=5+dr*.14
   dot(px,py,pr,'rgba(208,208,198,.22)');dh(px-pr,py,px+pr*.8,py-2,'rgba(155,158,150,.28)',.7)
  }
 })
 line(340,136,560,136,'#52534d',2);line(340,124,560,124,'#52534d',1.4)
 for(let b=0;b<11;b++){const bx=340+b*20;line(bx,124,bx,136,'#52534d',1);line(bx,136,bx+20,124,'#52534d88',.9)}
 const cx=648,cy=116
 box(cx-20,cy-22,40,26,'#b8b3a2');box(cx-20,cy-22,14,26,'#969182')
 for(const dx of [-13,0,13]){
  const dH=dx===0?18:11;box(cx+dx-3.5,cy-22-dH,7,dH,'#c8c3b2')
  path(`M${cx+dx} ${cy-22-dH-13}Q${cx+dx+8} ${cy-22-dH-5} ${cx+dx} ${cy-22-dH}Q${cx+dx-8} ${cy-22-dH-5} ${cx+dx} ${cy-22-dH-13}Z`,'#5c605a')
  line(cx+dx,cy-22-dH-13,cx+dx,cy-22-dH-19,'#3a3a35',1);line(cx+dx-2.5,cy-22-dH-17,cx+dx+2.5,cy-22-dH-17,'#3a3a35',.9)
 }
 for(let h=0;h<7;h++){
  const hx=698+h*34,hy=114+(h%2)*8
  box(hx,hy-14,22,16,h%2?'#8f8978':'#7a7262');path(`M${hx-2} ${hy-14}L${hx+11} ${hy-23}L${hx+24} ${hy-14}Z`,'#544a3c')
  box(hx+5,hy-9,4,5,'#3b352c');box(hx+13,hy-9,4,5,'#3b352c')
 }
 for(let m=0;m<100;m++){const mx=-80+rand(m*9.7)*1120,my=104+rand(m*13.1)*58;dh(mx,my,mx+26+rand(m)*32,my,'rgba(217,213,198,.38)',1.1)}
 c.restore()
}
function windGrass(yT,yB,n,wA,sd){
 const w=sin(time*1.7)*.5+.5
 for(let i=0;i<n;i++){
  const gx=rand(sd+i*3.17)*1020-30,tY=rand(sd+i*7.41),gy=mix(yT,yB,tY*tY),dp=(gy-yT)/Math.max(1,yB-yT)
  const gh=8+dp*28+rand(sd+i*13.3)*12,ln=(4+w*wA+sin(gx*.018+time*2.2)*4.5)*(.45+dp*.75)
  const col=i%7===0?'#dfd2ae99':i%5===0?'#cdb27aaa':i%3===0?'#6a523499':i%4===0?'#8a4e3277':'#9e895988'
  c.beginPath();c.moveTo(gx,gy);c.quadraticCurveTo(gx+ln*.45,gy-gh*.58,gx+ln,gy-gh);c.strokeStyle=col;c.lineWidth=.65+dp*.65;c.stroke()
 }
}
tPatch(0,0,960,260,'rgba(176,174,160,.22)','rgba(232,229,216,.34)',320,-.08,11)
tPatch(0,0,960,220,'rgba(142,147,140,.16)','rgba(217,213,198,.25)',210,.22,91)
if(act===1){
 const dX=mix(24,-46,ease(u1)),z1=mix(1,1.05,ease(u1))
 c.save();c.translate(480,270);c.scale(z1,z1);c.translate(-480,-270)
 dot(738+dX*.15,76,4.2,'#ece9dc');drawValley(dX,112,1.02)
 path('M-40 318Q210 278 490 306Q760 334 1000 286V560H-40Z','#b59f6d')
 path('M-40 356Q280 326 580 358Q820 384 1000 340V560H-40Z','#8f794c')
 path('M-40 426Q260 398 560 434Q800 462 1000 416V560H-40Z','#6a5234')
 tPatch(0,290,960,240,'#6a523438','#cdb27a44',380,.62,203);tPatch(0,310,960,220,'#4d3b242a','#8a4e3226',240,-.58,307)
 local(780+dX*.5,424,0,()=>{
  path('M-76 34L-54-18L14-28L72-4L82 42H-76Z','#7c7b72');path('M-54-18L14-28L12 10L-58 14Z','#9a988e');path('M14-28L72-4L56 38L12 10Z','#5d5c54')
  tPatch(-56,-24,120,56,'#3e3d3755','#b8b6aa44',80,-.35,409)
 })
 drawStag(210+dX*.65,286,.52,1,0)
 const br='M-14 24Q56 64 118 82M42 54Q74 28 106 16M72 68Q108 54 148 48M-8 98Q44 114 96 132M36 112Q62 96 86 86'
 path(br,'#3a3228',2.4);path(br,'#6a5234aa',.9);windGrass(306,545,680,12,501);c.restore()
}else if(act===2){
 const z2=mix(1,1.55,ease(u2)),sX=sin(time*4.3)*5.5+cos(time*2.1)*3.5,sY=cos(time*3.7)*4.2+sin(time*1.9)*2.5
 c.save();c.translate(480+sX,270+sY);c.scale(z2,z2);c.translate(-480,-270)
 path('M-80 288Q240 236 520 264Q780 288 1040 242V560H-80Z','#8e938c')
 path('M-80 342Q260 288 530 304Q770 318 1040 278V560H-80Z','#b9a26e')
 path('M-80 388Q290 346 540 364Q790 382 1040 348V560H-80Z','#8b7549')
 tPatch(120,250,720,260,'#6a523444','#cdb27a55',380,.55,613);tPatch(120,270,720,240,'#4a382233','#8a4e3230',260,-.6,719)
 drawStag(492,294,1.48,-1,sm(2.55,3.35));windGrass(336,510,480,14,821);c.restore()
 const rad=mix(186,208,ease(u2))
 c.save();c.fillStyle='#141210';c.beginPath();c.rect(-20,-20,1000,580);c.arc(480,270,rad,0,pi*2,true);c.fill('evenodd')
 ring(480,270,rad+2,'#2a2621',6);ring(480,270,rad-1,'#5a544866',1.4)
 line(480-rad,270,480+rad,270,'#181512cc',1.1);line(480,270-rad,480,270+rad,'#181512cc',1.1)
 line(480-rad,270,480-68,270,'#141210',3.6);line(480+68,270,480+rad,270,'#141210',3.6)
 line(480,270-rad,480,270-68,'#141210',3.6);line(480,270+68,480,270+rad,'#141210',3.6)
 for(let k=-3;k<=3;k++)if(k){line(480+k*18,265,480+k*18,275,'#181512bb',1);line(475,270+k*18,485,270+k*18,'#181512bb',1)}
 c.restore()
}else{
 const pl=mix(1.08,.98,ease(u3)),p3=mix(-14,10,ease(u3))
 c.save();c.translate(480+p3,270);c.scale(pl,pl);c.translate(-480,-270)
 drawValley(-32,166,.86)
 path('M420 318Q620 264 786 248Q900 238 1020 264V560H420Z','#c3ac75')
 path('M420 344Q640 296 810 288Q920 282 1020 302V560H420Z','#9e8855')
 tPatch(460,250,520,140,'#6a523442','#d7c59850',320,.44,901)
 drawStag(768,232,.88,-1,.4)
 path('M-60 356Q180 316 446 376Q670 426 1020 374V560H-60Z','#9b8656')
 path('M-60 406Q210 374 490 424Q740 468 1020 420V560H-60Z','#6a5234')
 tPatch(-20,340,1000,210,'#4f3c2444','#cdb27a4c',420,-.48,1011)
 local(254,412,0,()=>{
  path('M-158 56L-112-24L-18-38L84-16L138 48L108 82H-158Z','#78776e')
  path('M-112-24L-18-38L26-4L-98 18Z','#99978c');path('M-18-38L84-16L122 44L26-4Z','#5a5951')
  tPatch(-120,-34,240,96,'#38373255','#bdbbb044',120,.32,1117)
 })
 const lK=sm(3.85,4.75),bK=clamp((time-4.35)/1.35)
 local(248,368,0,()=>{
  c.scale(1.12,1.12)
  path('M-14 0L-18 44L-6 46L-2 4Z','#3b3329');path('M6 2L14 45L26 44L16 0Z','#302921')
  path('M-24-64Q0-72 22-62L28 4Q0 10-26 4Z','#5a432d');path('M-22-60L-8-64L-10 4L-24 2Z','#433120')
  for(let k=-18;k<=18;k+=6)dh(k,-62,k,-10,'#8a4e3244',1.1)
  local(14,-36,mix(-.38,.72,lK),()=>{
   path('M-28 4L14-2L18 6L-26 12Z','#6e4526');line(10,0,94,-4,'#2b2a27',3.4)
   line(16,-5,44,-6.5,'#1e1d1b',3.2);line(22,-4,22,-1,'#1e1d1b',1.8);line(38,-4.5,38,-1.5,'#1e1d1b',1.8)
  })
  path(`M16-54L${mix(32,24,lK)} ${mix(-34,-18,lK)}L${mix(18,12,lK)} ${mix(-28,-8,lK)}`,'#4a3624',10)
  local(2,-74,sin(clamp((time-4.2)/1.2)*pi)*.14,()=>{
   path('M-10-12Q8-14 14-2L12 10L-8 10Z','#c4aa8a');path('M-10-12Q-4-10-4 10L-10 10Z','#8a7256')
   path('M-14-8Q-14-24 2-24Q16-24 16-8Z','#b83428');path('M-15-10Q0-13 17-9L16-4Q0-8-15-5Z','#94261d');path('M10-10L22-7L14-5Z','#7c1e16')
   tPatch(-12,-22,26,14,'#7d201855','#d9544444',16,.2,1223)
   if(bK>0&&bK<1){
    const bA=sin(bK*pi)*.58
    for(let b=0;b<7;b++)dot(18+bK*(26+b*9),2-bK*(8+b*2.5)+sin(b*2.1+time*3)*2,3.5+bK*(5+b*1.3),`rgba(235,233,224,${(bA*(1-b*.09)).toFixed(3)})`)
   }
  })
 })
 const tL='M-20 44Q62 84 146 106M32 70Q78 36 132 22M84 86Q136 66 196 58M-12 146Q58 158 122 178M44 156Q88 134 128 124M146 106Q176 116 206 108'
 path(tL,'#332b22',2.8);path(tL,'#6a5234aa',1);windGrass(278,548,860,14,1301);c.restore()
}
hatch('#4f453610',.68,12);hatch('#4f45360c',-.52,15);noise(1600,'#ede9dc22')
```

### O52 · Kramer vs. Kramer

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b)=>ease((time-a)/(b-a))
const act=time<1.85?1:time<3.45?2:3
const u1=clamp(time/1.85),u2=clamp((time-1.85)/1.6),u3=clamp((time-3.45)/2.55)
bg('#fbf6ea')
for(let i=0;i<1400;i++)box(rand(i*5.1)*960,rand(i*11.7)*540,2.2,1.4,i%3===0?'#e3dac458':'#fffdf888')
function cS(d,col='#261f1c',w=3.2,sd=1){
 for(let k=0;k<3;k++)local((rand(sd*13+k*7)-.5)*2.4,(rand(sd*19+k*11)-.5)*2.4,0,()=>path(d,col,w*(.55+k*.22)))
}
function cF(x,y,w,h,col,dir=0,dn=4.6,hv=.72,sd=1){
 c.save();c.translate(x+w/2,y+h/2);c.rotate(dir);c.strokeStyle=col;c.lineCap='round'
 for(let r=-h/2-2;r<=h/2+2;r+=dn){
  const j1=(rand(sd+r*3.7)-.5)*14,j2=(rand(sd+r*7.1)-.5)*14,tl=(rand(sd+r*11.3)-.5)*5.5
  c.globalAlpha=hv*(.52+rand(sd+r*5.3)*.45);c.lineWidth=2.6+rand(sd+r*2.9)*2.2
  c.beginPath();c.moveTo(-w/2-4+j1,r);c.lineTo(w/2+4+j2,r+tl);c.stroke()
 }
 c.restore()
}
const GL={M:'M0 24L2 0L10 14L18 0L20 24',E:'M16 0L2 1L2 24L17 23M2 12L14 12',A:'M1 24L10 0L19 24M5 15L15 15',N:'M2 24L2 0L17 24L17 0',D:'M2 0L2 24Q19 23 18 12Q18 0 2 0',Y:'M1 0L10 12L19 0M10 12L10 24',K:'M2 0L2 24M17 1L3 13L18 24',F:'M16 1L2 1L2 24M2 12L13 12',R:'M2 24L2 1Q17 0 16 8Q16 13 2 13M9 13L18 24',C:'M17 3Q2 0 2 12Q2 24 17 22',H:'M2 0L2 24M17 0L17 24M2 12L17 12',T:'M0 1L18 1M9 1L9 24',O:'M10 1Q19 1 19 12Q19 24 10 24Q1 24 1 12Q1 1 10 1',P:'M2 24L2 1Q17 0 16 8Q16 14 2 14',S:'M16 3Q4-1 3 6Q3 12 15 13Q18 23 2 22','!':'M9 0L9 17M9 22L9 24'}
function cWord(str,x,y,sc,col,mir=-1,sd=10){
 let cx=x
 for(let i=0;i<str.length;i++){
  const ch=str[i];if(ch===' '){cx+=13*sc;continue}
  const g=GL[ch];if(!g){cx+=14*sc;continue}
  local(cx+9*sc,y+12*sc+(rand(sd+i*3.9)-.5)*4*sc,(rand(sd+i*7.3)-.5)*.16,()=>{
   c.scale((i===mir?-1:1)*sc,sc);c.translate(-9,-12);cS(g,col,3,sd+i*5)
  });cx+=21*sc
 }
}
function skillet(cx,cy,sc,burnt,fk,sd=20){
 local(cx,cy,0,()=>{
  c.scale(sc,sc)
  for(let f=0;f<5;f++){const fx=-52+f*26+sin(time*9+f)*3;cS(`M${fx} 24Q${fx-6} 10 ${fx+2} 2Q${fx+8} 12 ${fx+6} 24`,f%2?'#f28a1e':'#2e6bd8',3,sd+f)}
  cF(-88,-14,176,30,'#3a3430',.04,4.4,.8,sd+1);cS('M-92-14L-78 18H78L92-14Z','#241d19',4,sd+2);cS('M88-8L178-26L182-14L86 2','#241d19',4.5,sd+3)
  if(burnt){
   local(0,-18+sin(time*7)*2,-.06,()=>{cF(-42,-20,84,34,'#2b221e',.12,4,.9,sd+10);cF(-34,-14,68,22,'#6e4522',-.08,5,.65,sd+11);cS('M-44-18L44-20L48 14L-46 16Z','#1f1916',3.6,sd+12)})
   for(let s=0;s<6;s++){const sy=-40-((time*42+s*28)%110),sx=-48+s*20+sin(time*5+s)*14;cS(`M${sx} ${sy+26}Q${sx-24} ${sy+12} ${sx+10} ${sy}Q${sx+26} ${sy-14} ${sx-6} ${sy-26}`,'#2b2420bb',3.4,sd+30+s)}
   local(-116,18,-.2,()=>{cF(-22,-4,46,16,'#f7d23a',.05,3.8,.85,sd+40);cS('M-24-8L-12-22L0-10L12-20L20-6Q0 4-24-8Z','#261f1c',3,sd+41)})
  }else{
   local(0,-28-sin(fk*pi)*108,fk*pi*1.15,()=>{
    cF(-40,-24,80,48,'#f7d23a',.14,4.2,.92,sd+50);cF(-36,-20,72,40,'#f28a1e',-.18,6.2,.55,sd+51)
    cF(-10,-8,20,16,'#fff8d4',.05,3.5,.95,sd+52);cS('M-42-24L42-26L44 24L-44 26Z','#6e3d16',3.6,sd+53)
   })
   for(let s=0;s<4;s++){const sy=-36-((time*38+s*24)%72),sx=-40+s*28;cS(`M${sx} ${sy+18}Q${sx-10} ${sy+6} ${sx+6} ${sy-8}`,'#f28a1ecc',2.8,sd+60+s)}
  }
 })
}
if(act===1){
 const zm=mix(1.22,1,ease(u1))
 c.save();c.translate(480+sin(time*13)*4.5+cos(time*7.3)*3,270+cos(time*11)*3.8);c.scale(zm,zm);c.translate(-480,-270)
 for(let gx=40;gx<920;gx+=76)cS(`M${gx} 20L${gx+3} 326`,'#2e6bd838',2.2,gx)
 for(let gy=50;gy<320;gy+=68)cS(`M36 ${gy}L924 ${gy+2}`,'#2e6bd838',2.2,gy)
 cF(40,326,880,194,'#d9cfc0',.02,6,.55,70);cS('M24 328Q480 318 936 330','#261f1c',4.2,71)
 for(let k=0;k<4;k++){cF(136+k*76,412,34,34,'#e0382c',.2,4.5,.7,74+k);cS(`M${153+k*76} 412A18 18 0 1 0 ${153+k*76} 448A18 18 0 1 0 ${153+k*76} 412`,'#261f1c',3,78+k)}
 skillet(468,314,1.55,true,0,85)
 cF(746,198,76,122,'#2e6bd8',-.08,5,.62,95);cS('M746 320L744 202L784 176L824 202L822 320Z','#261f1c',3.4,96)
 cWord('OOPS!',148,118,1.45,'#e0382c',-1,102);cS('M286 168Q338 192 388 234M366 232L388 234L382 212','#e0382c',3.4,105);c.restore()
}else if(act===2){
 const zm=mix(1.22,.94,ease(u2)),fk=clamp(u2*1.15)
 c.save();c.translate(480,270);c.scale(zm,zm);c.translate(-480,-270)
 cF(60,44,840,276,'#f7d23a',.03,9,.24,110)
 for(let gx=40;gx<920;gx+=76)cS(`M${gx} 20L${gx+2} 326`,'#f28a1e44',2,gx+11)
 cS('M24 328Q480 320 936 328','#261f1c',4.2,115);skillet(468,314,1.5,false,fk,120)
 local(mix(760,560,ease(u2)),248-sin(fk*pi)*42,mix(-.18,.08,ease(u2)),()=>{
  cF(24,-18,140,38,'#2e6bd8',.08,4.5,.72,130);cS('M24-18L164-22L164 20L24 22Z','#261f1c',3.4,131)
  cS('M-76 4L24 0','#261f1c',4.5,132);cF(-118,-8,46,22,'#2e6bd8',-.05,4,.52,133);cS('M-120-8L-74-6L-74 14L-120 14Z','#261f1c',3.2,134)
 })
 cF(142,266,88,52,'#3aa345',.06,4.6,.7,140);cS('M138 266Q144 324 186 324Q228 324 234 266Z','#261f1c',3.4,141)
 cWord('TOAST!',120,96,1.4,'#f28a1e',3,145);c.restore()
}else{
 const drY=mix(0,32,ease(clamp((u3-.55)/.45))),hop=Math.abs(sin(clamp((u3-.15)*4.2)*pi))*(u3>.15&&u3<.7?16:0),tf=sin(time*3.8)*.5+.5
 c.save();c.translate(0,drY)
 cF(24,444,912,84,'#f28a1e',.02,7.5,.25,200);cS('M20 444Q480 436 940 446','#5e3c22',4.8,201)
 local(92,92,sin(time*2)*.08,()=>{
  for(let r=0;r<10;r++){const a=r*pi/5+time*.2;cS(`M${cos(a)*38} ${sin(a)*38}L${cos(a)*62} ${sin(a)*62}`,'#f28a1e',3.6,210+r)}
  cF(-32,-32,64,64,'#f7d23a',.2,4.2,.88,220);cS('M-34 0A34 34 0 1 0 34 0A34 34 0 1 0-34 0','#f28a1e',3.4,221)
  dot(-11,-7,3.6,'#261f1c');dot(11,-7,3.6,'#261f1c');cS('M-14 8Q0 22 14 8','#e0382c',3,222)
 })
 cWord('ME AND DADDY MAKE FRENCH TOAST',168,34,1.05,'#2e6bd8',28,230)
 local(224,154,0,()=>{cF(-26,-26,52,52,'#f7d23a',-.1,5,.55,240);cS('M-28 0A28 28 0 1 0 28 0A28 28 0 1 0-28 0','#261f1c',3,241);cS('M0 0L0-18M0 0L14 6','#e0382c',3,242)})
 cF(334,108,286,174,'#2e6bd8',.02,7.5,.28,250)
 ;[[354,212,34,68,'#8a7e72'],[396,172,42,108,'#2e6bd8'],[446,152,36,128,'#e0382c'],[492,188,44,92,'#3aa345'],[546,168,48,112,'#f28a1e']].forEach(([bx,by,bw,bh,bc],i)=>{
  cF(bx,by,bw,bh,bc,.06,5.2,.55,255+i);cS(`M${bx} ${by+bh}V${by}H${bx+bw}V${by+bh}`,'#261f1c',2.4,260+i)
  for(let wy=by+12;wy<by+bh-12;wy+=20){box(bx+8,wy,7,8,'#f7d23a');box(bx+bw-15,wy,7,8,'#f7d23a')}
 })
 for(let r=0;r<5;r++){cF(334,108+r*34,34,30,r%2?'#2e6bd8':'#f7d23a',.15,4.8,.72,270+r);cF(586,108+r*34,34,30,r%2?'#f7d23a':'#2e6bd8',-.15,4.8,.72,280+r)}
 cS('M332 108H622V284H332ZM476 108V284M332 196H622','#261f1c',3.6,290)
 cF(56,302,246,140,'#f28a1e',.04,6.2,.42,300);cS('M56 442V304H302V442ZM82 332H214V416H82Z','#261f1c',3.6,301);cS('M112 300H218L268 286','#261f1c',4.4,302)
 local(164,254-tf*44,tf*.9,()=>{cF(-26,-15,52,30,'#f7d23a',.12,4.2,.92,304);cF(-22,-12,44,24,'#f28a1e',-.15,5.5,.55,305);cS('M-28-16H28V16H-28Z','#6e3d16',3,306)})
 cF(756,152,156,290,'#2e6bd8',-.04,8,.25,310);cS('M756 442L752 152L912 148L914 442ZM754 252L913 250M884 182V224M886 278V336','#261f1c',3.8,311)
 cF(780,174,46,52,'#f7d23a',.1,4.5,.72,315);cS('M780 174H826V226H780Z','#261f1c',2.4,316);dot(803,174,6,'#e0382c');dot(846,204,6,'#3aa345');dot(796,286,6,'#f28a1e')
 local(448,440-hop,sin(time*2.5)*.03,()=>{
  cS('M-16-64L-22 0M16-64L22 0','#261f1c',5,320);cF(-32,-162,64,98,'#2e6bd8',.08,4.6,.78,321)
  cS('M-32-162H32V-64H-32ZM-32-120L-50-108M32-120L52-106','#261f1c',3.4,322);cS('M-32-144L-82-124L-116-144M32-144L68-122','#261f1c',4.4,323)
  cF(-146,-158,36,20,'#f7d23a',-.1,4,.9,324);cS('M-148-158H-110V-138H-148Z','#6e3d16',2.8,325)
  cF(-26,-218,52,52,'#f28a1e',.14,5.2,.35,326);cS('M-28-192A28 28 0 1 0 28-192A28 28 0 1 0-28-192','#261f1c',3.4,327)
  cS('M-24-210Q-8-232 10-222Q24-226 26-208','#5e3c22',4.2,328);dot(-9,-196,3.6,'#261f1c');dot(9,-196,3.6,'#261f1c');cS('M-13-180Q0-168 14-180','#e0382c',3.2,329)
 })
 local(618,440,0,()=>{
  cF(-26,-68,52,16,'#f28a1e',.04,4.5,.65,335);cS('M-26-68H26M-22-68L-26 0M22-68L26 0M24-68L26-136','#5e3c22',3.6,336)
  local(0,-68,sin(time*3.4)*.05,()=>{
   cS('M-10-34L-14 0M10-34L14 0','#261f1c',4.2,337);cF(-22,-98,44,64,'#3aa345',-.09,4.5,.78,338);cS('M-22-98H22V-34H-22Z','#261f1c',3.2,339)
   cS('M-22-84L-52-66M22-84L52-106','#261f1c',4,340);cF(-20,-142,40,40,'#f28a1e',.1,5,.35,341)
   cS('M-22-122A22 22 0 1 0 22-122A22 22 0 1 0-22-122','#261f1c',3.2,342);dot(-7,-126,3.2,'#261f1c');dot(7,-126,3.2,'#261f1c');cS('M-10-114Q0-104 10-114','#e0382c',3,343)
  })
 })
 const hP=sm(3.65,4.25)
 if(hP>0)local(534,294-sin(time*4)*5,sin(time*3)*.08,()=>{c.scale(hP,hP);cF(-22,-20,44,38,'#e0382c',.25,4.2,.85,350);cS('M0 24C-34-2-32-28-12-28C-2-28 0-16 0-16C0-16 2-28 12-28C32-28 34-2 0 24Z','#e0382c',3.8,351)})
 cWord('DADDY',382,466,.86,'#2e6bd8',-1,360);cS('M434 458L442 436M432 444L442 436L450 446','#2e6bd8',2.8,361)
 cWord('ME',598,466,.86,'#3aa345',-1,362);cS('M620 458L618 438M610 446L618 438L626 446','#3aa345',2.8,363)
 cWord('TOAST',112,466,.86,'#e0382c',-1,364);c.restore()
}
```

### O53 · Ordinary People

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b)=>ease((time-a)/(b-a))
const act=time<1.95?1:2,u1=clamp(time/1.95)
bg('#f8f3e8')
for(let i=0;i<1400;i++)box(rand(i*5.7)*960,rand(i*11.3)*540,1.8,1.3,i%3===0?'rgba(138,132,150,.065)':'rgba(255,252,245,.22)')
const glz=(d,fC,eC,eW=1.6,a=.42)=>{c.save();c.globalAlpha=a;path(d,fC);c.globalAlpha=a*.72;path(d,eC,eW);c.restore()}
const penc=(d,w=1.05)=>path(d,'rgba(92,86,102,.52)',w)
function blm(cx,cy,rx,ry,col){
 c.save();const g=c.createRadialGradient(cx,cy,rx*.12,cx,cy,rx)
 g.addColorStop(0,col+'06');g.addColorStop(.76,col+'18');g.addColorStop(.92,col+'36');g.addColorStop(1,col+'00')
 c.translate(cx,cy);c.scale(1,ry/rx);dot(0,0,rx,g);c.restore()
}
function maple(cx,cy,r,cA,cB,cD,sd=1){
 c.save();c.globalAlpha=.34;dot(cx,cy,r*.96,cA);dot(cx-r*.46,cy+r*.16,r*.68,cA);dot(cx+r*.48,cy+r*.12,r*.72,cB)
 for(let i=0;i<11;i++){
  const a=rand(sd+i*3.7)*pi*2,d=rand(sd+i*7.1)*r*.64,lr=r*(.24+rand(sd+i*11.3)*.22),lx=cx+cos(a)*d,ly=cy+sin(a)*d*.72
  c.globalAlpha=.36;dot(lx,ly,lr,i%3===0?cB:cA);c.globalAlpha=.24;ring(lx,ly,lr,cD,1.8)
 }
 for(let i=0;i<22;i++){
  c.globalAlpha=.48
  local(cx+(rand(sd+i*5.9)-.5)*r*1.9,cy+(rand(sd+i*9.3)-.5)*r*1.4,rand(sd+i)*pi,()=>path('M-5 0Q0-4 5 0Q0 4-5 0Z',i%2?cD:cB))
 }
 c.restore()
}
if(act===1){
 const pan=mix(28,-54,ease(u1)),sG=c.createLinearGradient(0,0,0,260)
 sG.addColorStop(0,'rgba(164,174,196,.52)');sG.addColorStop(.62,'rgba(194,198,210,.34)');sG.addColorStop(1,'rgba(248,243,232,.08)')
 box(0,0,960,260,sG);blm(220+pan*.3,96,118,56,'#8a96b2');blm(680+pan*.3,88,128,62,'#9ca8be')
 const lG=c.createLinearGradient(0,248,0,540)
 lG.addColorStop(0,'rgba(194,198,210,.42)');lG.addColorStop(.55,'rgba(136,148,172,.48)');lG.addColorStop(1,'rgba(118,116,138,.62)')
 box(0,248,960,292,lG);blm(280,390,140,44,'#7e8ba4');blm(760,440,130,38,'#8a8496')
 const sunX=336+pan*.45
 for(let i=0;i<24;i++){const sw=28+i*6.5+sin(time*2.4+i)*10;box(sunX-sw/2+sin(i*1.9+time)*8,256+i*11.5,sw,4.2,'rgba(249,245,235,.78)',2)}
 for(let i=0;i<40;i++){const rx=rand(i*7.3)*900,ry=264+rand(i*13.1)*260;line(rx,ry,rx+24+rand(i*5.9)*82,ry,i%3===0?'rgba(248,243,232,.64)':'rgba(112,118,138,.34)',1.2)}
 c.save();c.translate(pan,0)
 glz('M480 252Q640 202 820 194Q940 190 1080 204V254H480Z','#c4bc9c','#8a8496',1.4,.52)
 maple(668,198,46,'#ecaa34','#e46030','#b8743c',11);maple(758,186,56,'#e46030','#b8743c','#8a4a2c',12)
 maple(848,188,52,'#ecaa34','#b8743c','#8a5a2c',13);maple(942,194,54,'#e46030','#ecaa34','#8a4a2c',14)
 box(792,182,34,18,'#faf6ec');penc('M792 200V182H826V200',.9)
 local(186+ease(u1)*214,342+sin(time*2.1)*2.2,.015*sin(time*2),()=>{
  line(-52,6,-158,14,'rgba(248,243,232,.72)',2.1);line(-48,8,-142,22,'rgba(248,243,232,.52)',1.5)
  glz('M-56 8H58L42 18H-42Z','#8a8496','#8a8496',1,.34)
  path('M-64 2Q0 8 66 1L48 8H-48Z','#5e4434');penc('M-64 2Q0 8 66 1L48 8H-48Z',1.1)
  const st=sin(time*3.1);path(`M${-4+st*4} 2L${-7+st*8}-18L${5+st*8}-17L6 2Z`,'#3c4a62');dot(st*8,-23,4.6,'#d9bfa4');line(st*7,-12,st*20-18,12,'#6b503b',1.8)
 });c.restore()
}else{
 const panX=mix(-42,12,sm(1.95,3.85)),pZ=mix(1,1.18,sm(4.05,6)),pY=mix(0,18,sm(4.05,6))
 c.save();c.translate(480+panX,270+pY);c.scale(pZ,pZ);c.translate(-480,-270)
 const sG2=c.createLinearGradient(0,0,0,290);sG2.addColorStop(0,'rgba(176,184,202,.48)');sG2.addColorStop(.7,'rgba(194,198,210,.28)');sG2.addColorStop(1,'rgba(248,243,232,.06)')
 box(-80,-40,1120,320,sG2);blm(180,74,115,52,'#9ca6bc');blm(790,82,122,54,'#8a94ad')
 glz('M-100 326H1060V560H-100Z','#c8c49a','#9ea07a',1.4,.54);glz('M-100 342Q260 322 520 346Q780 368 1060 338V452H-100Z','#aeb48a','#8a926e',1.2,.36)
 glz('M-100 434H1060V488H-100Z','#e4dfd2','#8a8496',1.4,.56);glz('M484 352H568L618 434H436Z','#ece7da','#8a8496',1.3,.65)
 penc('M-100 434H1060M-100 488H1060M484 352L436 434M568 352L618 434',1.1)
 local(526,258,0,()=>{
  glz('M-228-78L-178-134H178L228-78Z','#8a8496','#5e5a6b',1.5,.62);penc('M-228-78L-178-134H178L228-78Z',1.2)
  glz('M-148-148H-122V-112H-148Z','#b8743c','#7a4a2a',1.2,.72);glz('M122-148H148V-112H122Z','#b8743c','#7a4a2a',1.2,.72)
  box(-212,-78,424,174,'#faf6ec');box(-212,-78,424,14,'rgba(138,132,150,.34)');box(118,-78,94,174,'rgba(138,132,150,.16)')
  for(let sy=-64;sy<94;sy+=10)line(-210,sy,210,sy,'rgba(138,132,150,.18)',.7)
  penc('M-212-78H212V96H-212Z',1.3)
  for(const wy of [-52,18])for(const wx of [-164,-92,92,164]){
   glz(`M${wx-22} ${wy}H${wx-13}V${wy+44}H${wx-22}Z`,'#5c6b66','#3d4744',.9,.72);glz(`M${wx+13} ${wy}H${wx+22}V${wy+44}H${wx+13}Z`,'#5c6b66','#3d4744',.9,.72)
   glz(`M${wx-12} ${wy}H${wx+12}V${wy+44}H${wx-12}Z`,'#7c869c','#545b6e',1,.48)
   line(wx,wy,wx,wy+44,'#faf6ec',1.2);line(wx-12,wy+22,wx+12,wy+22,'#faf6ec',1.2)
  }
  glz('M-56-8L0-36L56-8Z','#d6d2cc','#8a8496',1.2,.65);glz('M-46-6H46V94H-46Z','#787488','#545064',1.2,.56)
  box(-18,12,36,78,'#c6c2ba');penc('M-18 12H18V90H-18Z',1)
  const bV=sm(3.3,4.4)
  if(bV>0){c.save();c.globalAlpha=.85*bV;path('M-11 90L-9 48H9L11 90Z','#4d5466');path('M-10 48L-12 24Q0 20 12 24L10 48Z','#ded7c8');path('M-12 36Q0 42 12 36','#5e5662',3.4);dot(0,14,7.2,'#e2c4aa');path('M-8 14Q-8 4 0 4Q9 4 9 16Q4 10-8 14Z','#7d563c');c.restore()}
  for(const cx of [-44,-22,22,44]){box(cx-4,-6,8,98,'#faf6ec');line(cx+3,-6,cx+3,92,'rgba(138,132,150,.48)',1.5);penc(`M${cx-4}-6V92M${cx+4}-6V92`,.9)}
  box(-52,92,104,6,'#f4efe2');box(-56,98,112,6,'#e2ddd0')
 })
 local(768,374,0,()=>{
  const rk=sin(time*2.3)*.14;path('M-8 0L-6-32H6L8 0Z','#5a5c68');path('M-10-32L-8-56H8L10-32Z','#b8743c');dot(0,-64,6.2,'#dfc0a4')
  line(6,-46,26+rk*28,2,'#6b533e',1.8);glz('M18 4Q38-12 62 4Z','#ecaa34','#b8743c',1.2,.65)
 })
 path('M178 432Q182 328 168 228M174 304L118 224M176 286L242 214','#5c4b42',11);path('M178 432Q182 328 168 228','#8a849688',3.5)
 maple(154,152,104,'#ecaa34','#e46030','#b8743c',31);maple(258,178,78,'#e46030','#ecaa34','#9e4424',32);maple(78,206,76,'#b8743c','#ecaa34','#7a3c22',33)
 path('M896 420Q892 310 906 204','#5c4b42',9);maple(882,146,94,'#e46030','#ecaa34','#9e4424',34)
 for(let i=0;i<44;i++)local(30+rand(i*6.3)*900,372+rand(i*11.9)*118,rand(i*3.1)*pi,()=>path('M-5 0Q0-3 5 0Q0 3-5 0Z',i%3===0?'#e4603088':i%2?'#ecaa3499':'#b8743c88'))
 const wX=mix(228,336,sm(1.95,3.35)),tA=sm(4.55,5.65)
 local(wX,458,0,()=>{
  glz('M-22 2Q0-4 26 2Q4 10-22 2Z','#8a8496','#8a8496',1,.36)
  const sp=sin(clamp((time-1.95)/1.4)*pi*3)*(time<3.35?6:0)
  path(`M-8-44L${-12-sp} 0H${-2-sp}L0-42Z`,'#9c9278');path(`M4-44L${12+sp} 0H${2+sp}L-2-42Z`,'#827862')
  path('M-18-96Q0-104 18-96L22-40Q0-34-20-40Z','#3b4a62');penc('M-18-96Q0-104 18-96L22-40Q0-34-20-40Z',1.1)
  line(-12,-94,18,-56,'#7a4a2a',2.4);box(10,-58,18,22,'#965a32',2);penc('M10-58H28V-36H10Z',.9)
  const fl=sin(time*3.2)*10,scD=`M-6-94Q${-28-fl*.5}-82 ${-54-fl}-74L${-58-fl}-64Q${-28-fl*.5}-72-4-84Z`
  path(scD,'#283652');for(let s=0;s<4;s++){const k=.2+s*.2;line(-6-k*48-fl*k,-90+k*16,-6-k*48-fl*k,-82+k*16,'#f8f3e8',3.4)}
  penc(scD,.9)
  local(2,-112+tA*3,tA*.22-(1-tA)*.08,()=>{dot(0,0,11.5,'#e6c8ae');path('M-12-2Q-12-14 2-14Q13-14 12-2Q4-8-12-2Z','#5e4332');penc('M-11 0A11.5 11.5 0 1 0 11 0',.9)})
 });c.restore()
 for(let i=0;i<14;i++){
  const lx=((rand(i*7.7)*1080+(time-1.95)*(46+rand(i)*36))%1080)-60,ly=((rand(i*13.3)*520+(time-1.95)*(24+rand(i*2)*20)+sin(time*2.4+i)*18)%560)-10
  local(lx,ly,time*1.3+i*1.7,()=>{const lsc=.7+rand(i*5.1)*1.15;c.scale(lsc,lsc);c.save();c.globalAlpha=.68;path('M-8 0Q-2-7 8-2Q2 7-8 0Z',i%3===0?'#e46030':i%2?'#ecaa34':'#b8743c');c.restore()})
 }
}
frameBox(14,12,932,516,'#f8f3e8',12)
```

### O54 · Chariots of Fire

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b)=>ease((time-a)/(b-a))
const act=time<1.85?1:time<3.65?2:3
const u1=clamp(time/1.85),u2=clamp((time-1.85)/1.8),u3=clamp((time-3.65)/2.35)
const CR='#f1e7d1',BL='#245a8c',OC='#d49640',BR='#40271b',RD='#e47e62',MS=1.4
bg(CR)
function lWash(x,y,w,h,col,al,n,sd){
 c.save();c.globalAlpha=al*.56;box(x,y,w,h,col);c.fillStyle=col
 for(let i=0;i<n;i++){
  c.globalAlpha=al*(.28+rand(sd+i*5.3)*.55);c.beginPath()
  c.arc(x+rand(sd+i*3.7)*w,y+rand(sd+i*7.9)*h,1.2+rand(sd+i*11.1)*3.2,0,pi*2);c.fill()
 }
 c.restore()
}
function lDisk(cx,cy,r,col,al,n,sd){
 c.save();c.globalAlpha=al*.52;dot(cx+MS,cy-MS*.7,r,col);c.fillStyle=col
 for(let i=0;i<n;i++){
  const a=rand(sd+i*3.7)*pi*2,d=Math.sqrt(rand(sd+i*7.9))*r
  c.globalAlpha=al*(.28+rand(sd+i*5.1)*.52);c.beginPath();c.arc(cx+cos(a)*d,cy+sin(a)*d,1.4+rand(sd+i)*2.8,0,pi*2);c.fill()
 }
 c.restore()
}
const lSh=(d,fC,kC=BR,kW=1.6,fA=.84)=>{c.save();c.globalAlpha=fA;local(MS,-MS*.7,0,()=>path(d,fC));c.globalAlpha=.92;path(d,kC,kW);c.restore()}
function runner(x,y,sc,ph,bib,lead,hb=0){
 const s=sin(ph),lf=-Math.abs(cos(ph))*9
 local(x,y+lf*sc,.09,()=>{
  c.scale(sc,sc)
  const bkx=-12-s*22,bky=-24+s*4,bfx=-24-s*36,bfy=4+Math.max(0,-s)*8
  const fkx=8+s*26,fky=-24-s*6,ffx=2+s*42,ffy=4+Math.max(0,s)*8
  path(`M-4-52Q${bkx*.6}-38 ${bkx} ${bky}L${bfx} ${bfy}`,OC,9.5);path(`M-6-52Q${bkx*.6-2}-38 ${bkx-2} ${bky}L${bfx-2} ${bfy}`,BR,2.4)
  path(`M4-52Q${fkx*.6}-38 ${fkx} ${fky}L${ffx} ${ffy}`,OC,10);path(`M2-52Q${fkx*.6-2}-38 ${fkx-2} ${fky}L${ffx-2} ${ffy}`,BR,2.5)
  path(`M-8-100L${-28+s*20}-78L${-16+s*28}-60`,OC,7);path(`M-10-100L${-30+s*20}-78L${-18+s*28}-60`,BR,2)
  lSh('M-16-62H18L22-36H-18Z',CR,BR,1.8,.96);path('M-16-62L-6-62L-8-36L-18-36Z','rgba(36,90,140,.28)')
  lSh('M-15-112H16L18-60H-16Z',CR,BR,1.8,.96);path('M-15-112L-4-112L-6-60L-16-60Z','rgba(36,90,140,.26)')
  path('M-14-108L16-66L8-62L-16-96Z',lead?RD:BL)
  if(bib){box(-6,-94,18,15,CR);frameBox(-6,-94,18,15,BR,1.1);text(bib,3,-83,9,BR,'Georgia',700)}
  path(`M10-100L${28-s*22}-78L${42-s*18}-94`,OC,7.5);path(`M8-100L${26-s*22}-78L${40-s*18}-94`,BR,2)
  local(4,-128,-hb*.36,()=>{
   dot(0,0,11.5,OC);path('M-11-2Q-4-12 10-6Q14 2 8 10Q-4 12-11-2Z',BR,1.6)
   path('M-12-2Q-16-14 0-14Q12-14 12-6Q2-10-12-2Z',BR);if(lead)line(-11,-6,12,-5,CR,2.8)
  })
 })
}
function seaSand(hY,sH,dr){
 lWash(0,0,960,hY,BL,.24,280,10);lWash(0,hY,960,sH,BL,.72,420,20)
 for(let w=0;w<5;w++){
  const wy=hY+18+w*(sH/5);c.beginPath()
  for(let wx=-20;wx<=980;wx+=28){const yw=wy+sin(wx*.018+time*2.2+w*1.4+dr*.02)*4.5;wx===-20?c.moveTo(wx,yw):c.lineTo(wx,yw)}
  c.strokeStyle=w%2===0?CR:'rgba(241,231,209,.55)';c.lineWidth=w===4?3.2:1.8;c.stroke()
 }
 lWash(0,hY+sH,960,540-(hY+sH),OC,.54,380,30);lWash(0,hY+sH,960,46,BL,.28,160,35)
}
if(act===1){
 seaSand(128,138,ease(u1)*160);lSh('M-20 132Q220 102 490 120Q740 132 980 112V134H-20Z',OC,BR,1.3,.58)
 // Flowing low-angle surf foam ribbon across wet sand
 for(let r=0;r<3;r++)path(`M-20 ${334+r*36}Q260 ${316+r*36+sin(time*3+r)*8} 540 ${342+r*36}T980 ${324+r*36}`,r===0?CR:'rgba(241,231,209,.55)',3.5-r*.8)
 ;[[220,398,1.16,0],[496,382,1.06,1.9],[752,368,.96,3.8]].forEach(([fx0,fy,sc,ph],i)=>{
  const fx=fx0-40+ease(u1)*124,st=sin(time*4.2+ph),spK=Math.max(0,-cos(time*4.2+ph))
  c.save();c.globalAlpha=.32;local(fx,fy+28,0,()=>{c.scale(sc,-sc*.48);path(`M-18-112Q${st*14}-56 ${st*30} 0`,BL,16);path(`M18-112Q${-st*14}-56 ${-st*28} 0`,BL,16)});c.restore()
  local(fx,fy,0,()=>{
   c.scale(sc,sc)
   const drawLeg=(ox,sDir)=>{
    const kx=ox+sDir*20,ky=-76,ax=ox+sDir*36,ay=-10-Math.max(0,sDir)*26
    // Sculpted calf muscle + slim ankle + arched bare foot
    const calfD=`M${ox-13}-168L${ox+11}-168Q${kx+15} ${ky} ${ax+6} ${ay}L${ax+32} ${ay+8}Q${ax+12} ${ay+14} ${ax-8} ${ay+6}Q${kx-14} ${ky+6} ${ox-13}-168Z`
    lSh(calfD,OC,BR,2,.92)
    path(`M${ox-10}-164Q${kx-9} ${ky+4} ${ax-5} ${ay+4}`,'rgba(64,39,27,.45)',4.2)
   }
   drawLeg(-14,st);drawLeg(20,-st)
   for(let sp=0;sp<16;sp++){
    const sa=-.25-rand(i*23+sp*5.7)*2.6,sr=(18+rand(i*17+sp*9.1)*66)*(.45+spK*.85)
    dot(cos(sa)*sr,sin(sa)*sr*.72,2.2+rand(sp)*4.4,sp%3===0?BL:CR)
   }
  })
 })
}else if(act===2){
 const p2=mix(1.08,.98,ease(u2))
 c.save();c.translate(480,270);c.scale(p2,p2);c.translate(-480,-270)
 seaSand(182,134,u2*80);lDisk(718,96,62,RD,.42,95,44)
 runner(196+u2*36,378,1.04,time*3.8+1.2,'42',false,.1);runner(734+u2*30,372,.98,time*3.8+2.8,'17',false,.05)
 runner(318+u2*44,412,1.32,time*3.8+.5,'64',false,.12);runner(522+u2*52,466,1.72,time*3.8,'98',true,.72)
 for(let i=0;i<34;i++)dot((rand(i*5.9)*960+time*48)%960,384+rand(i*11.3)*126,2+rand(i)*3.4,i%3===0?'rgba(36,90,140,.45)':'rgba(241,231,209,.78)')
 c.restore()
}else{
 const p3=mix(1.06,.99,ease(u3)),bR=sm(3.95,4.55)
 c.save();c.translate(480,270);c.scale(p3,p3);c.translate(-480,-270)
 seaSand(166,148,u3*120)
 lSh('M46 168V148L62 138L78 148V168H108V144L120 132L132 144V168H182V154H214V168Z',BR,BR,1.1,.55)
 lDisk(778,126,54,RD,.62,90,55);ring(778,126,58,BL,2.2)
 const mS=(u3-.35)*96
 ;[[122,434,1.16,0,'12',false,.15],[258,424,1.18,1.1,'42',false,.22],[396,438,1.24,2.2,'98',true,.55],[536,422,1.16,3.3,'64',false,.18],[668,412,1.08,4.4,'17',false,.1],[786,402,1,5.5,'08',false,.12]].forEach(([x0,y0,sc,ph,bib,ld,hb])=>{
  const rx=x0+mS
  c.save();c.globalAlpha=.28;local(rx,y0+18,0,()=>{c.scale(sc,-sc*.44);path('M-22 0L-6-92H14L24 0Z',BL)});c.restore()
  runner(rx,y0,sc,time*3.6+ph,bib,ld,hb)
  for(let s=0;s<6;s++)dot(rx-18-s*7,y0+2-rand(s*9+x0)*14,1.8+rand(s)*2.4,CR)
 });c.restore()
 if(bR>0){
  c.save();c.globalAlpha=bR;c.translate(0,(1-bR)*-28)
  box(0,0,960,82,CR);box(0,496,960,44,CR);box(0,0,26,540,CR);box(934,0,26,540,CR)
  frameBox(24,20,912,500,BR,3);frameBox(30,26,900,488,BL,1.4)
  box(30,26,900,56,'#245a8c18');line(30,82,930,82,BR,2.2)
  c.textAlign='left';c.font='700 28px "Georgia",serif';c.fillStyle=BL;c.fillText('JEUX DE LA VIIIe OLYMPIADE',48,63)
  c.textAlign='right';c.fillStyle=RD;c.fillText('PARIS 1924',912+MS,63-MS*.6);c.fillStyle=BR;c.fillText('PARIS 1924',912,63)
  ;[BL,OC,BR,BL,RD].forEach((rc,r)=>ring(826+r*17,514+(r%2)*7,7,rc,1.8))
  c.restore()
 }
}
noise(1000,'#40271b14')
```

### O55 · Gandhi

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b)=>ease((time-a)/(b-a))
const act=time<1.95?1:time<3.95?2:3
const u1=clamp(time/1.95),u2=clamp((time-1.95)/2),u3=clamp((time-3.95)/2.05)
const KH='#eee5cf',IN='#2a3a68',MD='#aa322a',TU='#dea42c',KY='#281e1c',OF=2.4
bg(KH)
for(let x=0;x<960;x+=4.5)line(x,0,x,540,x%9===0?'rgba(176,156,120,.16)':'rgba(255,250,236,.18)',.9)
for(let y=0;y<540;y+=4.5)line(0,y,960,y,y%9===0?'rgba(164,142,108,.15)':'rgba(255,250,238,.16)',.9)
const bp=(d,fC,kW=2,ox=OF,oy=-OF*.7)=>{local(ox,oy,0,()=>path(d,fC));path(d,KY,kW)}
function crackle(x,y,w,h,n,sd){
 c.save();c.strokeStyle='rgba(238,229,207,.34)';c.lineWidth=.85
 for(let i=0;i<n;i++){
  const sx=x+rand(sd+i*3.7)*w,sy=y+rand(sd+i*7.3)*h
  c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+(rand(sd+i*11)-.5)*18,sy+(rand(sd+i*13)-.5)*14);c.lineTo(sx+(rand(sd+i*17)-.5)*28,sy+(rand(sd+i*19)-.5)*22);c.stroke()
 }
 c.restore()
}
function pais(x,y,sc,rot,cA,cB){
 local(x,y,rot,()=>{c.scale(sc,sc);bp('M0-18C14-14 18 4 6 16C-6 24-16 14-14 0C-12-10-4-8 0-18Z',cA,1.6,1.8,-1.2);dot(0,3,5,cB);ring(0,3,5,KY,1.1);dot(1,-6,2.2,KH)})
}
function sea(x0,y0,w,rows,wO){
 for(let r=0;r<rows;r++){
  const ry=y0+r*22;box(x0,ry,w,24,r%2===0?IN:'#35487c')
  for(let sx=x0-20;sx<x0+w+20;sx+=36){
   const px=sx+((wO+r*14)%36)
   path(`M${px} ${ry+18}A18 16 0 0 1 ${px+36} ${ry+18}`,KH,2.2);path(`M${px+4} ${ry+18}A14 11 0 0 1 ${px+32} ${ry+18}`,TU,1.1);path(`M${px} ${ry+18}A18 16 0 0 1 ${px+36} ${ry+18}`,KY,1.2)
  }
 }
 crackle(x0,y0,w,rows*22,22,400+rows)
}
function marcher(x,y,sc,rl,str){
 local(x,y,0,()=>{
  c.scale(sc,sc);const st=sin(str);line(-6,-12,-12+st*14,14,KY,3.2);line(6,-12,12-st*14,14,KY,3.2)
  if(rl==='gandhi'){
   bp('M-16 0L-18-64Q0-72 18-64L16 0Z',KH,2.2,2,-1);path('M-17-54Q2-42 18-24',MD,4.2);path('M-16-6L16-6',MD,2.6)
   bp('M-10-86Q2-100 14-92Q18-84 14-72Q2-68-10-76Z',KH,2,1.5,-1);path('M13-88L18-82L13-79',KY,1.6)
   dot(10,-86,1.8,KY);line(6,-87,13,-86,KY,1.3);ring(10.5,-86,4.8,KY,1.3);line(-6,-86,5.5,-86,KY,1)
   line(10,-52,28+st*6,16,TU,3.4);line(10,-52,28+st*6,16,KY,1.4)
  }else{
   const sC=rl==='sR'?MD:rl==='sB'?IN:KH,tC=rl==='sR'?TU:rl==='sB'?MD:IN
   bp('M-16 2L-14-64Q0-70 16-62L18 2Z',sC,2,2,-1);path('M-14-56Q2-44 16-22',tC,3.5)
   bp('M-10-84Q2-96 13-88Q16-80 12-70Q0-68-10-76Z',KH,1.8,1.5,-1)
   if(rl==='w')bp('M-12-88L2-98L14-88Z',KH,1.8,1,-1);else{dot(-10,-82,6,KY);path('M-12-86Q0-96 12-88L-10-66',sC,3)}
   dot(9,-84,1.6,KY);line(5,-85,11,-84,KY,1.2)
   if(rl==='fl'){line(14,-56,14,-128,KY,2.2);bp('M14-126H58V-102H14Z',TU,1.6,1.5,-1);box(15,-118,42,8,KH);box(15,-110,42,8,IN)}
  }
 })
}
frameBox(18,16,924,508,MD,5.5);frameBox(28,26,904,488,IN,2.6);frameBox(60,56,840,428,KY,1.6)
for(let i=0;i<13;i++){
 const bx=68+i*68+(rand(i*7)-.5)*2.2;c.save();c.globalAlpha=i%2?.92:1
 for(const by of [41,499]){flower(bx+1.5,by-1,12,6,i%2?MD:IN,TU,.25);ring(bx,by,11.5,KY,1.1);pais(bx+34,by,.52,by<100?1.55:-1.55,i%2?TU:MD,IN)}
 c.restore()
}
for(let j=0;j<6;j++)for(const bx of [44,916]){flower(bx+1.5,91+j*70,11,6,j%2?IN:MD,TU,.5);ring(bx,92+j*70,10.5,KY,1.1)}
c.save();c.beginPath();c.rect(61,57,838,426);c.clip()
if(act===1){
 const pan=mix(0,140,ease(u1))
 for(let i=0;i<8;i++){const cx=110+i*118-pan*.35;pais(cx,112,.9,.3,TU,MD);flower(cx+58,108,18,8,IN,TU,.2)}
 sea(60,168,840,4,pan*.7);box(60,256,840,226,KH);line(60,256,900,256,KY,2.2)
 for(let t0=0;t0<12;t0++){const gx=92+t0*74-(pan*.6)%74;path(`M${gx} 454Q${gx-6} 438 ${gx-12} 432M${gx} 454Q${gx+6} 436 ${gx+12} 430`,IN,1.8)}
 ;['w','sR','fl','sB','w','sR','gandhi'].forEach((rl,i)=>marcher(104+i*102+ease(u1)*96,424,rl==='gandhi'?1.56:1.38,rl,time*5.2+i*.9))
}else if(act===2){
 const z2=mix(1,1.09,ease(u2)),lS=sm(2.25,3.45)
 c.save();c.translate(480,270);c.scale(z2,z2);c.translate(-480,-270)
 path('M76 480V148Q178 140 246 84Q364 118 480 68Q596 118 714 84Q782 140 884 148V480',MD,3.2)
 for(const sx of [136,824]){pais(sx,118,1.05,sx<480?.5:-.5,TU,IN);flower(sx,206,20,8,IN,TU,.3)}
 sea(60,244,840,4,u2*36);box(60,332,840,152,KH);line(60,332,900,332,KY,2)
 for(let v=0;v<4;v++)marcher(148+v*58,422,.92,v%2?'sR':'w',v)
 const bd=(1-lS)*.24
 local(548,434,0,()=>{
  bp('M-64 46L-58-124Q0-142 62-118L68 46Z',KH,2.8,3,-2);path('M-56-108Q10-78 64-38',MD,8);path('M-56-96Q10-66 64-26',KY,1.8)
  line(-42,-124,-74,48,TU,6);line(-42,-124,-74,48,KY,1.8)
  local(6,-158+bd*38,bd,()=>{
   bp('M-34-18Q0-54 34-26Q44 0 32 24Q2 38-32 18Z',KH,2.6,2.5,-1.5);path('M32-14L44 2L32 10',KY,2.2);path('M20 18Q28 16 34 19',KY,2)
   path('M10-8Q20-15 30-8Q20-2 10-8Z',KH);path('M10-8Q20-15 30-8Q20-2 10-8Z',KY,1.8)
   dot(21,-8,3.2,KY);ring(21,-8,12.5,KY,2.2);line(-26,-8,8.5,-8,KY,1.8);path('M-24-6Q-34 2-24 14',KY,2)
  })
  const hX=mix(96,134,lS),hY=mix(-32,-168,lS)
  path(`M42-96Q92 ${mix(-64,-112,lS)} ${hX} ${hY}`,KH,24);path(`M42-96Q92 ${mix(-64,-112,lS)} ${hX} ${hY}`,KY,2.6)
  local(hX,hY,-.25,()=>{
   bp('M-18 6Q0 16 22 4L18-8Q0-2-16-6Z',KH,2.2,1.5,-1);path('M-12-4Q2-26 16-4Z','#ffffff');path('M-12-4Q2-26 16-4Z',KY,1.5)
   for(let g=0;g<12;g++){const ga=(g/12)*pi*2+time*1.4,gr=20+lS*(14+(g%3)*8);line(cos(ga)*18,-14+sin(ga)*18,cos(ga)*gr,-14+sin(ga)*gr,TU,2.2)}
   for(let s=0;s<10;s++)dot(-8+rand(s*7)*20,4+((time*58+s*17)%108),2.4,'#ffffff')
  })
 });c.restore()
}else{
 const p3=mix(1,1.38,sm(4.85,6)),fY=mix(270,212,sm(4.85,6))
 c.save();c.translate(480,fY);c.scale(p3,p3);c.translate(-480,-fY)
 c.save();c.globalAlpha=.28
 for(let r=0;r<2;r++)for(let col=0;col<6;col++){const fx=132+col*140+(r%2)*32,fy=114+r*124;if(Math.hypot(fx-480,fy-208)<138)continue;flower(fx+2,fy-2,24,8,col%2?IN:MD,TU,r*.4);ring(fx,fy,26,KY,1.1)}
 c.restore()
 local(480,208,0,()=>{
  dot(0,0,122,KH);ring(OF,-OF*.6,122,IN,6.5);ring(0,0,122,KY,2);ring(0,0,110,MD,3)
  for(const sx of [-1,1])for(const sy of [-1,1])pais(sx*136,sy*78,.92,sx*sy*.6,MD,TU)
  local(0,0,time*.85,()=>{
   ring(1.8,-1.2,92,IN,7);ring(0,0,92,KY,2.2);ring(0,0,80,TU,2.4)
   for(let k=0;k<24;k++){const a=k*pi/12;line(cos(a)*20,sin(a)*20,cos(a)*90,sin(a)*90,IN,2.2);dot(cos(a)*92,sin(a)*92,3.2,TU)}
   dot(1.5,-1,22,MD);ring(0,0,22,KY,2.2);dot(0,0,10,KH);ring(0,0,10,KY,1.5)
  })
  line(82,42,218,96,KH,4.5);line(82,42,218,96,KY,1.4);bp('M204 102L242 84L248 96L210 114Z',TU,1.8,1.5,-1)
 })
 box(78,356,804,112,KH);frameBox(78,356,804,112,IN,3.4);frameBox(82,360,796,104,MD,1.4)
 sea(660,362,216,4,time*24)
 ;['w','sB','sR','fl','w','sR','gandhi'].forEach((rl,i)=>{const mx=114+i*78+u3*76;if(mx<658)marcher(mx,448,rl==='gandhi'?.92:.82,rl,time*5.2+i)})
 c.restore()
}
c.restore();noise(1100,'#5e462418')
```

### O56 · Terms of Endearment

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b)=>ease((time-a)/(b-a))
const pushIn=sm(.75,2.15),colRet=sm(2.1,3.35),armsUp=sm(3.65,4.45),pullBk=sm(4.78,5.88),zF=pushIn*(1-pullBk)
function galveston(w,h,cM,mM,aM){
 c.save()
 const sG=c.createLinearGradient(0,-h/2,0,h*.06)
 sG.addColorStop(0,cM>.5?'#7eaec2':'#9ab2b5');sG.addColorStop(.65,cM>.5?'#d9dcc6':'#d8d4be');sG.addColorStop(1,'#f4e6c8')
 box(-w/2,-h/2,w,h*.56,sG)
 const smr=1+mM*2.4,dr=(time*95*mM)%(w+180)
 for(let i=0;i<6;i++)box(-w/2+((i*115-dr+w*2)%(w+140))-70,-h*.34+(i%3)*h*.08,52*smr,10,'rgba(250,242,224,.34)',5)
 const oG=c.createLinearGradient(0,-h*.02,0,h*.22)
 oG.addColorStop(0,cM>.5?'#487f91':'#5e7a80');oG.addColorStop(1,cM>.5?'#6d9da6':'#7d9294')
 box(-w/2,-h*.02,w,h*.24,oG)
 for(let s=0;s<14;s++)box(-w/2+((rand(s*7.1)*w*1.4-time*(160*mM+18)+w*4)%(w+120))-60,h*(.01+rand(s*11.3)*.19),(24+rand(s)*44)*smr,2.2,'rgba(248,240,222,.48)',1)
 const dG=c.createLinearGradient(0,h*.2,0,h/2)
 dG.addColorStop(0,cM>.5?'#d9be92':'#cfc0a2');dG.addColorStop(1,cM>.5?'#b89468':'#a8977e')
 box(-w/2,h*.2,w,h*.31,dG)
 for(let b=0;b<16;b++)box(-w/2+((rand(b*9.3)*w*1.6-time*(260*mM+24)+w*5)%(w+160))-80,h*(.22+rand(b*5.7)*.26),(32+rand(b)*58)*smr,2.8,b%2?'rgba(255,248,232,.34)':'rgba(92,76,58,.18)',1.5)
 const sc=w/340,carX=mix(-w*.04,w*.03,sin(time*.8)*.5+.5)
 local(carX,h*.25+sin(time*13)*1.4*mM,0,()=>{
  c.scale(sc,sc);path('M-112 22Q0 30 116 20Q104 34 0 35Q-104 34-112 22Z','rgba(47,58,58,.48)')
  const tk=Math.floor(time*16)
  for(let sp=0;sp<24;sp++)dot(-78-rand(sp*5+tk)*(44+mM*76),14-rand(sp*9+tk)*(24+mM*36),2.5+rand(sp*13+tk)*6.5,'rgba(250,246,236,.68)')
  for(let sp=0;sp<12;sp++)dot(46-rand(sp*7+tk)*48,16-rand(sp*11+tk)*(16+mM*24),2+rand(sp)*4.5,'rgba(250,246,236,.58)')
  local(14,-24,0,()=>{
   path('M-14 14L-10-8Q0-13 10-8L14 14Z','#e8d8be')
   local(6,-4,sin(time*7.2)*.25,()=>{path('M0 0L14-24L18-36','#e2b898',5.5);dot(18,-38,3.2,'#e2b898')})
   dot(0,-18,8.8,'#e6be9e');path(`M-4-25Q-22-28 ${-36-sin(time*9)*6}-18Q-20-12-6-16Z`,'#8f5d38')
   dot(3,-18,1.3,'#2f3a3a');path('M1-14Q4-11 7-14','#8f443c',1.2)
  })
  local(-18,-24-aM*18,0,()=>{
   path('M-16 18L-12-10Q0-15 12-10L16 18Z','#4d6473')
   path(`M-12-4L${mix(-22,-46,aM)} ${mix(4,-30,aM)}`,'#4d6473',6);path(`M12-4L${mix(24,48,aM)} ${mix(2,-32,aM)}`,'#4d6473',6)
   dot(mix(-22,-48,aM),mix(4,-32,aM),3.4,'#dfb292');dot(mix(24,50,aM),mix(2,-34,aM),3.4,'#dfb292')
   dot(0,-20,9.5,'#dfb292');path('M-10-22Q-8-32 4-30Q10-28 10-20Q0-25-10-22Z','#523b2c')
   box(-2,-23,6,4.5,'#2f3a3a',1.5);box(5,-23,5.5,4.5,'#2f3a3a',1.5);frameBox(-2,-23,6,4.5,'#d4a84e',1.1);frameBox(5,-23,5.5,4.5,'#d4a84e',1.1)
  })
  path('M-106 10L-102-12Q-72-24-36-20L32-20Q74-18 108-6L114 8L102 14H-98Z',cM>.5?'#b8352d':'#a84d45')
  path('M-102 2Q-20 8 108 0L102 14H-98Z',cM>.5?'#75201c':'#6b3835')
  path('M-94-8Q-20-16 96-5','rgba(252,240,214,.58)',2.8)
  box(-110,4,12,5,'#e8e0cf',2);box(104,2,12,5,'#e8e0cf',2);line(42,-8,56,2,'#2f3a3a',2.2)
  path('M24-19L44-42L49-40L31-18Z','rgba(232,240,238,.72)');line(24,-19,44,-42,'#ded6c4',2.4)
  for(const wx of [-62,62]){dot(wx,14,19,'#2f3a3a');ring(wx,14,13,'#e8e0ce',2.2);dot(wx,14,8,'#9aa09e');dot(wx,14,3.5,'#e8e0ce')}
 })
 const fA=1-cM*.72
 if(fA>.01){c.save();c.globalAlpha=fA*.42;box(-w/2,-h/2,w,h,grad('#f6e6c4','#2f4547',h));c.restore()}
 c.restore()
}
function snap(cx,cy,w,h,bA,bB,m){
 c.save();c.beginPath();c.rect(cx-w/2,cy-h/2,w,h);c.clip()
 const g=c.createLinearGradient(cx,cy-h/2,cx,cy+h/2);g.addColorStop(0,bA);g.addColorStop(1,bB);box(cx-w/2,cy-h/2,w,h,g)
 const f1=cx-w*.16,f2=cx+w*.17,fy=cy+h*.08
 path(`M${f1-w*.2} ${cy+h/2}Q${f1-w*.14} ${fy+6} ${f1} ${fy+4}Q${f1+w*.16} ${fy+6} ${f1+w*.18} ${cy+h/2}Z`,'#5c6e72')
 dot(f1,fy-10,w*.11,'#dec0a4');path(`M${f1-w*.13} ${fy-8}Q${f1-w*.14} ${fy-25} ${f1} ${fy-24}Q${f1+w*.14} ${fy-24} ${f1+w*.13} ${fy-6}Q${f1+w*.04} ${fy-16} ${f1-w*.13} ${fy-8}Z`,'#6b4832')
 path(`M${f2-w*.16} ${cy+h/2}Q${f2-w*.12} ${fy+10} ${f2} ${fy+8}Q${f2+w*.16} ${fy+10} ${f2+w*.18} ${cy+h/2}Z`,m%2?'#b86854':'#c9a664')
 dot(f2-m*1.5,fy-6,w*.1,'#e6c8ac');path(`M${f2-w*.12} ${fy-4}Q${f2-w*.11} ${fy-21} ${f2} ${fy-20}Q${f2+w*.13} ${fy-20} ${f2+w*.13} ${fy-2}Q${f2+w*.04} ${fy-14} ${f2-w*.12} ${fy-4}Z`,'#4d3629')
 box(cx-w/2,cy-h/2,w,h,'rgba(47,58,58,.16)');c.restore()
}
const tX=648,tY=246,curSc=mix(1,960/274,zF)
c.save();c.translate(480,270);c.scale(curSc,curSc);c.rotate(mix(0,.035,zF));c.translate(-mix(480,tX,zF),-mix(270,tY,zF))
bg('#4a3022');for(let y=0;y<540;y+=7)line(0,y,960,y,y%14===0?'rgba(34,20,14,.28)':'rgba(98,66,46,.16)',1.6)
c.save();c.shadowColor='rgba(20,12,8,.58)';c.shadowBlur=28;c.shadowOffsetY=10;box(42,22,876,496,'#382319',7);c.restore()
box(56,34,420,472,'#dfd2b8',3);box(484,34,420,472,'#e3d6bc',3)
const gut=c.createLinearGradient(454,0,506,0);gut.addColorStop(0,'rgba(47,36,28,0)');gut.addColorStop(.5,'rgba(34,24,18,.52)');gut.addColorStop(1,'rgba(47,36,28,0)');box(454,34,52,472,gut)
local(156,266,-.04,()=>{
 c.save();c.shadowColor='rgba(30,22,16,.34)';c.shadowBlur=12;c.shadowOffsetY=4;box(-56,-214,112,428,'#f5eee0',2);c.restore()
 for(let f=0;f<4;f++)snap(0,-158+f*96,90,82,'#c8d0cc','#9da8a4',f)
 text('MAMA & ME',0,198,12,'#3a4f78','Georgia',600)
})
local(342,168,.05,()=>{
 c.save();c.shadowColor='rgba(30,22,16,.32)';c.shadowBlur=12;c.shadowOffsetY=4;box(-92,-84,184,186,'#f6efe0',2);c.restore()
 snap(0,-6,158,130,'#a8c2c2','#d4be96',1)
 for(const sx of [-1,1])for(const sy of [-1,1]){const px=sx*92,py=sy<0?-84:102;path(`M${px} ${py}L${px-sx*16} ${py}L${px} ${py-sy*16}Z`,'#2a2622')}
 text("Houston '68",0,84,11,'#3d5278','Georgia',500)
})
local(344,378,-.05,()=>{
 c.save();c.shadowColor='rgba(30,22,16,.32)';c.shadowBlur=12;c.shadowOffsetY=4;box(-94,-76,188,174,'#f6efe0',2);c.restore()
 snap(0,-6,162,116,'#cfb894','#8f7d64',2);text("Lincoln '76",0,78,11,'#3d5278','Georgia',500)
})
local(tX,tY,-.035,()=>{
 const pw=278,ph=252
 c.save();c.shadowColor='rgba(26,18,12,.44)';c.shadowBlur=22;c.shadowOffsetY=8;box(-pw/2-18,-ph/2-18,pw+36,ph+78,'#f7f1e3',3);c.restore()
 c.save();c.beginPath();c.rect(-pw/2,-ph/2,pw,ph);c.clip()
 galveston(pw,ph,colRet,sm(1.85,2.35)*(1-pullBk*.6),armsUp);c.restore()
 text("Galveston Beach, '83",0,ph/2+34,14,'#364d78','Georgia',500)
})
if(zF<.92){
 c.save();c.globalAlpha=(1-zF)*.16
 const sh=c.createLinearGradient(120,30,820,510)
 sh.addColorStop(0,'#ffffff00');sh.addColorStop(.42,'#fffaf0aa');sh.addColorStop(.54,'#ffffff00');sh.addColorStop(.76,'#fffaf066');sh.addColorStop(1,'#ffffff00')
 box(56,34,848,472,sh);c.restore()
}
c.restore();noise(1400,'#2f3a3a18')
```

### O57 · Amadeus

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b)=>ease((time-a)/(b-a))
const act=time<2?1:time<4.95?2:3
const u1=clamp(time/2),u2=clamp((time-2)/2.95),u3=clamp((time-4.95)/1.05)
const BK='#0b0705',GD='#b88a2e',RM='#f7e3a0',VL='#6e0f14',NT='#0c1a3a'
function cdl(x,y,sc=1,sd=1){
 const fl=1+.05*sin(time*6.5+sd*2.3)+.03*cos(time*11+sd)
 shade(x,y-8*sc,34*sc*fl,'#f7d47e52');shade(x,y-8*sc,16*sc*fl,'#ffecaa78')
 box(x-2*sc,y,4*sc,16*sc,'#e8dbc0')
 local(x,y-6*sc,sin(time*5+sd)*.08,()=>{path(`M0 ${-8*sc*fl}Q${4.2*sc} 0 0 ${6*sc}Q${-4.2*sc} 0 0 ${-8*sc*fl}Z`,'#f7d678');dot(0,sc,2.2*sc,'#fff9e6')})
}
function rSil(x,y,sc,v,fR,cS){
 local(x,y,0,()=>{
  c.scale(sc*(fR?1:-1),sc)
  const dr=(col,lw=0)=>{
   path('M-22 24L-18-8Q-6-16 0-16Q10-16 18-6L22 24Z',col,lw)
   path('M-10-24Q-12-42 2-42Q13-42 13-32L17-28L12-25L13-20Q4-16-8-20Z',col,lw)
   if(v%4===0){path('M-12-34Q-14-58 2-54Q14-50 10-36Z',col,lw);path('M0-52Q-10-68-24-64Q-10-56-2-48Z',col,lw)}
   else if(v%4===1){path('M-10-30Q-20-26-24-14L-14-12Q-12-20-8-24Z',col,lw);path('M14-12L26-24M24-28A4 4 0 1 0 32-28A4 4 0 1 0 24-28',col,lw||2)}
   else if(v%4===2){path('M-18-38L2-50L18-38Q0-34-18-38Z',col,lw);path('M8-14L14-4L6 0L12 8',col,lw||1.8)}
   else{path('M-10-36Q-16-52 0-52Q12-52 10-38Z',col,lw);path('M14-6L32-22A22 22 0 0 1 34 0Z',col,lw)}
  }
  local(cS*1.4,-.6,0,()=>dr(RM,0));dr(BK,0);path('M-10-6Q0 4 10-4M-14 8Q-4 14 8 8',RM+'88',.9)
 })
}
function mozart(x,y,sc,ph){
 const bt=sin(ph),sw=cos(ph*.5)
 local(x,y,0,()=>{
  c.scale(sc,sc)
  local(1.6,-1,0,()=>{path('M-28 74L-22 2Q0-10 22 2L28 74Z',RM);path(`M-18 8L${-48+sw*10} ${-16-bt*16}`,RM,8);path(`M18 8L${46+sw*8} ${-22+bt*18}`,RM,8)})
  path('M-28 74L-22 2Q0-10 22 2L28 74Z',BK);path('M-16 14Q0 22 16 14M-18 34Q0 42 18 34M-12 6L-8 54M12 6L8 54',RM+'99',1.1)
  path('M-8 0Q0 22 8 0Q4 12 0 18Q-4 12-8 0Z','#f6efe0')
  const lx=-48+sw*10,ly=-16-bt*16,rx=46+sw*8,ry=-22+bt*18
  path(`M-18 8L${lx} ${ly}`,BK,8);path(`M18 8L${rx} ${ry}`,BK,8);line(rx,ry,rx+44+sw*14,ry-34+bt*24,'#fff2c2',2.2)
  local(0,-18,bt*.05,()=>{
   path('M-20 4Q-26-14-14-24Q0-30 14-24Q26-14 20 4Q14 10 12 0Q0-4-12 0Q-14 10-20 4Z','#f2eadc')
   path('M-20 4Q-26-14-14-24Q0-30 14-24Q26-14 20 4',RM,1.4)
   dot(2,-4,12.5,'#f0c4a2');dot(7,-2,3.8,'rgba(218,116,112,.42)');dot(-2,-6,1.7,'#261812');dot(8,-6,1.7,'#261812');path('M-1 2Q4 6 9 1','#9c4238',1.4)
   path('M-16-8L-26-14L-22-2L-14-4Z','#e8829a');path('M-16-8L-24 4L-18 8L-13-3Z','#d46a84')
  })
 })
}
function stage(x,y,w,h,aL){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 const sG=c.createLinearGradient(x,y,x,y+h);sG.addColorStop(0,'#071128');sG.addColorStop(.55,NT);sG.addColorStop(1,'#182f60');box(x,y,w,h,sG)
 const cx=x+w/2,cy=y+h*.62
 for(let rI=0;rI<5;rI++){
  const r=h*(.28+rI*.16),n=11+rI*4
  for(let s=0;s<n;s++){const a=pi+(s/(n-1))*pi,tw=.65+.35*sin(time*3.4+rI*2+s);dot(cx+cos(a)*r*1.28,cy+sin(a)*r*.88,1.4+tw*1.5,RM)}
 }
 shade(cx,y+h*.34,68,'#f7e3a048');dot(cx,y+h*.34,34,'#f2cc68');dot(cx+12,y+h*.34-5,29,NT)
 const clD=`M${x} ${y+h*.78}Q${cx-w*.28} ${y+h*.64} ${cx-w*.1} ${y+h*.74}Q${cx} ${y+h*.62} ${cx+w*.14} ${y+h*.74}Q${cx+w*.32} ${y+h*.64} ${x+w} ${y+h*.78}`
 path(clD+`V${y+h}H${x}Z`,'#152447');path(clD,'#e8be5e88',1.5)
 local(cx,y+h*.74,0,()=>{
  const ar=mix(.2,1,aL);path('M-34 26L-14-38H14L34 26Z','#09070b');path('M-34 26L-14-38H14L34 26',RM,1.6)
  path(`M-12-32L-34 ${-38-ar*24}`,'#09070b',5.5);path(`M12-32L34 ${-38-ar*24}`,'#09070b',5.5)
  path(`M-12-32L-34 ${-38-ar*24}`,RM,1.3);path(`M12-32L34 ${-38-ar*24}`,RM,1.3)
  dot(0,-48,8.5,'#09070b');ring(0,-48,9,RM,1.4);path('M-8-54L-4-64L0-56L4-64L8-54Z',RM)
 });c.restore()
}
if(act===1){
 const gl=mix(-130,0,ease(u1))
 bg('#26080c');shade(480,220,460,'#d6943648');box(0,0,960,290,grad('#4a0c14','#24070b',290))
 for(let i=0;i<6;i++){
  const bx=40+i*168+gl*.35;box(bx,22,144,152,VL,4);frameBox(bx,22,144,152,GD,4)
  rSil(bx+48,152,1.12,i,true,1);rSil(bx+104,152,1.08,i+2,false,-1);cdl(bx+4,96,.9,i)
 }
 box(0,268,960,28,'#4a3312');line(0,268,960,268,GD,4);line(0,296,960,296,RM,1.8)
 c.save();c.translate(gl,0)
 for(let m=0;m<6;m++){
  const mx=110+m*155;if(Math.abs(mx-480)<75)continue
  local(mx+22,396,0,()=>{path('M-24-22H24L20 14H-20Z','#f5e4bc');frameBox(-24,-22,48,36,GD,2);for(let s=-14;s<=6;s+=6)line(-16,s,16,s,'#3d281688',.9);line(0,14,0,96,BK,4);cdl(-22,-22,.85,m+10)})
  const bw=sin(time*6.8+m)*16;rSil(mx-18,424,1.35,m+1,true,1);line(mx-12,388,mx+26+bw,358-bw*.4,RM,2);path(`M${mx-6} 398Q${mx+8} 388 ${mx+24} 398`,GD,4)
 }
 cdl(414,344,1.1,31);cdl(546,344,1.1,32);mozart(480,398,1.58,time*6.4);c.restore()
}else if(act===2){
 const lK=ease(clamp(u2*1.15)),z2=mix(1.36,1,lK)
 bg('#24070b');shade(480,210,440,'#e2a43e56')
 c.save();c.translate(480,270+mix(86,0,lK));c.scale(z2,z2);c.translate(-480,-270)
 ;[[32,68,9],[116,76,9],[208,84,9]].forEach(([ty,th,n],ti)=>{
  for(let i=0;i<n;i++){
   const bx=26+i*(908/n),bw=908/n-8;if(bx>236&&bx+bw<724&&ty>100)continue
   const cy=ty+Math.abs(i-4)*4.5
   box(bx,cy,bw,th,VL,4);frameBox(bx,cy,bw,th,GD,2.8);box(bx,cy+th-14,bw,14,'#8f651d');line(bx,cy+th-14,bx+bw,cy+th-14,RM,1.2)
   rSil(bx+bw*.36,cy+th-20,.72,i+ti*3,i<4,i<4?1:-1);rSil(bx+bw*.72,cy+th-20,.68,i+ti*5+1,i<4,i<4?1:-1);cdl(bx+2,cy+th*.48,.65,i*7+ti)
  }
 })
 stage(248,126,464,274,sm(2.6,4.4))
 path('M248 126Q336 178 274 308L248 400Z','#7c1220');path('M712 126Q624 178 686 308L712 400Z','#7c1220')
 path('M248 126Q364 184 480 144Q596 184 712 126Z','#8e1626');path('M248 126Q364 184 480 144Q596 184 712 126',RM,2.6)
 frameBox(246,124,468,278,GD,8);frameBox(236,114,488,298,'#8a5f19',2.4)
 local(480,114,0,()=>{path('M-46 6Q-22-24 0-28Q22-24 46 6Z',GD);path('M-46 6Q-22-24 0-28Q22-24 46 6Z',RM,1.5);dot(0,-10,7,VL);ring(0,-10,7,RM,1.2)})
 local(480,56,sin(time*1.4)*.015,()=>{shade(0,16,112,'#ffd67856');line(0,-64,0,8,GD,3.2);path('M-64 14Q0 46 64 14L46-8H-46Z',GD,2.4);for(let k=-3;k<=3;k++)cdl(k*18,12+Math.abs(k)*3,.52,k+40)})
 box(0,400,960,140,'#140608');line(0,400,960,400,GD,4.5)
 for(let m=0;m<10;m++){const mx=228+m*56;if(Math.abs(mx-480)<42)continue;box(mx-9,434,18,13,'#e8c474aa');line(mx,447,mx,494,BK,2.8);line(mx+6,438,mx+16+sin(time*6.4+m)*7,412,RM,1.4)}
 mozart(480,452,.94,time*6.4);rSil(58,436,1.85,0,true,1)
 local(876,436,0,()=>{path('M-76 112L-58-38Q0-62 62-36L82 112Z',BK);path('M-76 112L-58-38Q0-62 62-36',RM+'99',2);path('M-18-56Q-24-94 6-92Q26-90 22-58Q8-46-18-56Z',BK);path('M-18-72L-34-62L-18-54',BK);path('M-18-72L-34-62L-18-54',RM,1.8)})
 c.restore()
}else{
 const p3=mix(1,1.16,ease(u3))
 bg('#140507');c.save();c.translate(480,270);c.scale(p3,p3);c.translate(-480,-270)
 box(0,0,960,540,grad('#3a080e','#120406',540))
 path('M0 0H210Q136 184 186 420H0Z','#540c14');path('M960 0H750Q824 184 774 420H960Z','#540c14')
 shade(240,220,190,'#e09e402e');rSil(236,392,2.15,2,true,1);rSil(742,398,2.05,3,false,-1)
 local(480,396,0,()=>{
  path('M-128 156L-98-32Q0-68 98-32L128 156Z',BK);path('M-98-32Q0-68 98-32',RM+'88',2.2);path('M-42-42L-26 24L0 8L26 24L42-42','#e8dec8',1.6)
  path('M-64-64Q-78-148 0-158Q78-148 64-64Q44-48 34-68Q0-82-34-68Q-44-48-64-64Z','#261e1c');path('M-64-64Q-78-148 0-158Q78-148 64-64',RM+'66',1.5)
  const fG=c.createRadialGradient(0,-48,8,0,-96,86);fG.addColorStop(0,'#f2cfa2');fG.addColorStop(.55,'#c48f64');fG.addColorStop(1,'#4f2f22')
  path('M-44-116Q0-132 44-116Q46-64 0-46Q-46-64-44-116Z',fG)
  path('M-34-108L-10-102M34-108L10-102','#26140e',3.4);dot(-20,-94,4.4,'#1b100c');dot(20,-94,4.4,'#1b100c');dot(-19,-95,1.3,'#fff0c2');dot(21,-95,1.3,'#fff0c2')
  path('M0-102L4-76L-6-74','#4d2b1c',2.2);path('M-14-62Q0-66 14-62','#3d1e16',2.4)
 })
 box(0,446,960,94,VL);line(0,446,960,446,GD,6);line(0,454,960,454,RM,1.8);cdl(480,424,1.65,99);c.restore()
}
const vg=c.createRadialGradient(480,260,180,480,270,580);vg.addColorStop(0,'rgba(247,227,160,0)');vg.addColorStop(1,'rgba(11,7,5,.48)');bg(vg);noise(1000,'#f7e3a014')
```

### O58 · Out of Africa

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const {PlaneGeometry:PG,BoxGeometry:BG,CylinderGeometry:CG,SphereGeometry:SG,ConeGeometry:KG,RingGeometry:RG,ExtrudeGeometry:EG,MeshStandardMaterial:SM,MeshBasicMaterial:BM,DoubleSide,CanvasTexture,SRGBColorSpace,Color,FogExp2,DirectionalLight,Group,Mesh,InstancedMesh,Object3D,Vector3,Shape}=T
const texs=[]
function mkTex(w,h,fn){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h)
 const tx=new CanvasTexture(cv);tx.colorSpace=SRGBColorSpace;tx.anisotropy=4;texs.push(tx);return tx
}
camera.far=300;camera.updateProjectionMatrix()
scene.background=new Color(0xeed2a6);scene.fog=new FogExp2(0xeecaa0,.0145)
key.color.setHex(0xfff0c8);key.intensity=2.85;key.position.set(-18,13,-42)
const fillL=new DirectionalLight(0xf2be82,1.25);fillL.position.set(16,6,18);scene.add(fillL)
const valTex=mkTex(1024,1024,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,w,0)
 ;[[0,'#c89e64'],[.26,'#d9b57e'],[.36,'#e8d8be'],[.5,'#78aba6'],[.64,'#e6d4b6'],[.75,'#d4ae76'],[1,'#be925a']].forEach(([k,v])=>g.addColorStop(k,v))
 p.fillStyle=g;p.fillRect(0,0,w,h)
 p.save();p.beginPath()
 for(let y=0;y<=h;y+=16){const xL=w*.34+sin(y*.011)*46+cos(y*.024)*18;y===0?p.moveTo(xL,y):p.lineTo(xL,y)}
 for(let y=h;y>=0;y-=16)p.lineTo(w*.66+sin(y*.013+1.2)*48+cos(y*.022)*20,y)
 p.closePath();p.fillStyle='#e7dec9';p.fill();p.scale(.84,1);p.translate(w*.095,0);p.fillStyle='#75a8a3';p.fill();p.restore()
 for(let i=0;i<360;i++){p.fillStyle=i%3===0?'rgba(243,179,174,.28)':'rgba(255,244,218,.22)';p.fillRect(w*(.38+rand(i*3.7)*.24),rand(i*7.1)*h,18+rand(i)*44,3)}
 for(let i=0;i<900;i++){const sd=i%2===0?rand(i*5.3)*.31:.69+rand(i*5.3)*.31;p.fillStyle=i%4===0?'rgba(94,104,64,.45)':'rgba(148,108,62,.3)';p.beginPath();p.arc(sd*w,rand(i*11.7)*h,2+rand(i*13)*6,0,pi*2);p.fill()}
})
const tGeo=new PG(240,260,72,72);tGeo.rotateX(-pi/2)
const tP=tGeo.attributes.position
for(let i=0;i<tP.count;i++){
 const vx=tP.getX(i),vz=tP.getZ(i),bk=Math.max(0,Math.abs(vx)-24)
 tP.setY(i,-4.2+Math.pow(bk*.045,1.55)*9.5+(sin(vx*.055)*cos(vz*.045)+.5*sin(vx*.11+vz*.08))*Math.min(1,bk/18)*2.2)
}
tGeo.computeVertexNormals()
const tMat=new SM({map:valTex,roughness:.86,metalness:.04})
const terr=new Mesh(tGeo,tMat);terr.position.set(0,0,-56);group.add(terr)
const lTex=mkTex(512,512,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(246,222,178,.52)');g.addColorStop(.5,'rgba(128,176,172,.44)');g.addColorStop(1,'rgba(176,184,166,.48)')
 p.fillStyle=g;p.fillRect(0,0,w,h);p.fillStyle='rgba(255,244,214,.22)'
 for(let i=0;i<220;i++)p.fillRect(rand(i*5)*w,rand(i*9)*h,24+rand(i)*56,2)
})
const lMat=new SM({map:lTex,roughness:.22,metalness:.26,transparent:true,opacity:.78})
const lake=new Mesh(new PG(52,260),lMat);lake.rotation.x=-pi/2;lake.position.set(0,-4.08,-56);group.add(lake)
;[0xd6b084,0xdfb98e,0xe8c9a2].forEach((col,r)=>{
 const rs=new Shape(),rw=260+r*55,rh=11+r*4.5;rs.moveTo(-rw/2,-6)
 for(let x=-rw/2;x<=rw/2;x+=14)rs.lineTo(x,3+(sin(x*.03+r*2.1)*.5+.5)*rh+sin(x*.09+r)*2.4)
 rs.lineTo(rw/2,-6);rs.closePath()
 const rm=new Mesh(new T.ShapeGeometry(rs),new BM({color:col}));rm.position.set(0,-3.5+r*1.2,-135-r*34);group.add(rm)
})
const sun=new Mesh(new SG(9.5,24,18),new BM({color:0xfff5d4}));sun.position.set(-12,17,-185);group.add(sun)
const sH=new Mesh(new SG(22,24,18),new BM({color:0xffe0a0,transparent:true,opacity:.26}));sH.position.copy(sun.position);group.add(sH)
const wTex=mkTex(1024,256,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f7cd46');g.addColorStop(.52,'#ebb524');g.addColorStop(1,'#d69c18');p.fillStyle=g;p.fillRect(0,0,w,h)
 for(let x=22;x<w;x+=28){p.fillStyle='rgba(130,86,12,.18)';p.fillRect(x,0,2.5,h);p.fillStyle='rgba(255,244,196,.22)';p.fillRect(x+2.5,0,2,h)}
 p.fillStyle='#241e18';p.font='700 108px "Helvetica Neue",Arial,sans-serif';p.textAlign='center';p.textBaseline='middle';p.fillText('G - A B A K',w*.5,h*.52)
})
const fTex=mkTex(512,256,(p,w,h)=>{
 p.fillStyle='#e8b326';p.fillRect(0,0,w,h)
 const g=p.createLinearGradient(0,0,0,h);g.addColorStop(0,'#dfd8c8');g.addColorStop(.5,'#b6aea0');g.addColorStop(1,'#8c8478');p.fillStyle=g;p.fillRect(0,0,w*.27,h)
 p.fillStyle='#4a433c';for(let i=0;i<6;i++)p.fillRect(36+i*14,72,4,112)
 p.fillStyle='#9e3824';p.fillRect(w*.27,h*.44,w*.73,18);p.fillStyle='#241e18';p.font='700 34px "Helvetica Neue",sans-serif';p.fillText('G-ABAK',w*.54,h*.36)
})
const plane=new Group();group.add(plane)
const yM=new SM({color:0xeeb726,roughness:.42,metalness:.14}),wM=new SM({map:wTex,roughness:.46,metalness:.1}),wLM=new SM({color:0xe2aa1e,roughness:.48,metalness:.1})
const fM=new SM({map:fTex,roughness:.4,metalness:.22}),dM=new SM({color:0x26201a,roughness:.45,metalness:.45}),bM=new SM({color:0xd4a448,roughness:.28,metalness:.72})
const wrM=new BM({color:0x302922}),ltM=new SM({color:0x4a2f1e,roughness:.65}),glM=new SM({color:0xe8f0ec,roughness:.12,metalness:.2,transparent:true,opacity:.45})
const addP=(geo,mat,x,y,z,rx=0,ry=0,rz=0,pr=plane)=>{const m=new Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);pr.add(m);return m}
addP(new BG(.74,.76,2.75),fM,0,.04,-.35);addP(new CG(.32,.42,.92,12),new SM({color:0xc8c0b2,roughness:.32,metalness:.68}),0,.04,-2.1,pi/2)
addP(new KG(.46,2.45,4),yM,0,.05,2.22,pi/2,pi/4);addP(new CG(.032,.032,1.9,8),dM,.42,-.02,-.85,pi/2)
function mkWing(sp,ch,th){
 const s=new Shape(),hx=sp/2,hz=ch/2,r=.26
 s.moveTo(-hx+r,-hz);s.lineTo(hx-r,-hz);s.quadraticCurveTo(hx,-hz,hx,-hz+r);s.lineTo(hx,hz-r);s.quadraticCurveTo(hx,hz,hx-r,hz)
 s.lineTo(-hx+r,hz);s.quadraticCurveTo(-hx,hz,-hx,hz-r);s.lineTo(-hx,-hz+r);s.quadraticCurveTo(-hx,-hz,-hx+r,-hz)
 const g=new EG(s,{depth:th,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:3});g.rotateX(-pi/2)
 const uv=g.attributes.uv,ps=g.attributes.position;for(let i=0;i<ps.count;i++)uv.setXY(i,(ps.getX(i)+hx)/sp,(ps.getZ(i)+hz)/ch);return g
}
const uWG=mkWing(6.4,1.06,.065),lWG=mkWing(5.9,.98,.06)
addP(uWG,wM,0,.92,-.58);addP(lWG,wLM,0,-.26,-.34)
for(const sx of [-2.35,-.88,.88,2.35])for(const sz of [-.82,-.18])addP(new CG(.026,.026,1.2,8),dM,sx,.33,sz,.14)
function mkWire(ax,ay,az,bx,by,bz){
 const vA=new Vector3(ax,ay,az),vB=new Vector3(bx,by,bz),m=new Mesh(new CG(.008,.008,vA.distanceTo(vB),4),wrM)
 m.position.copy(vA).add(vB).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new Vector3(0,1,0),vB.clone().sub(vA).normalize());plane.add(m)
}
for(const s of [-1,1]){mkWire(s*.88,.9,-.62,s*2.35,-.24,-.36);mkWire(s*.88,-.24,-.36,s*2.35,.9,-.62);mkWire(s*.34,.4,-.7,s*.88,.9,-.58)}
addP(new BG(2.15,.05,.64),yM,0,.18,3.05);addP(new BG(.06,.92,.82),yM,0,.56,3.12)
for(const s of [-1,1]){addP(new CG(.024,.024,.86,6),dM,s*.42,-.58,-.82,0,0,s*.36);addP(new CG(.24,.24,.1,16),dM,s*.62,-.94,-.82,0,0,pi/2);addP(new CG(.11,.11,.11,12),yM,s*.62,-.94,-.82,0,0,pi/2)}
for(const cz of [-.62,.28]){addP(new RG(.24,.31,16),ltM,0,.43,cz,-pi/2);addP(new BG(.46,.24,.02),glM,0,.54,cz-.34,-.45)}
const karen=new Group();karen.position.set(0,.52,-.58);plane.add(karen)
addP(new SG(.18,12,10),ltM,0,.14,0,0,0,0,karen);addP(new CG(.16,.22,.28,10),new SM({color:0xc8b48c,roughness:.72}),0,-.06,0,0,0,0,karen)
addP(new RG(.032,.056,12),bM,-.065,.18,-.155,0,0,0,karen);addP(new RG(.032,.056,12),bM,.065,.18,-.155,0,0,0,karen)
const kArm=addP(new CG(.045,.04,.56,8),new SM({color:0xc8b48c,roughness:.7}),.18,.04,.28,pi/2.2,0,0,karen)
const kHnd=addP(new SG(.055,8,8),new SM({color:0xe6bca0,roughness:.6}),.18,.02,.56,0,0,0,karen)
const scf=[],scfM=new SM({color:0xfbf5e6,roughness:.65,side:DoubleSide})
for(let s=0;s<6;s++){const sg=new Mesh(new BG(.13,.022,.24),scfM);karen.add(sg);scf.push(sg)}
const denys=new Group();denys.position.set(0,.52,.28);plane.add(denys)
addP(new SG(.18,12,10),ltM,0,.15,0,0,0,0,denys);addP(new CG(.17,.22,.28,10),new SM({color:0x6b5842,roughness:.75}),0,-.06,0,0,0,0,denys)
const dHnd=addP(new SG(.06,8,8),ltM,.18,.02,-.28,0,0,0,denys)
const prop=new Group();prop.position.set(0,.04,-2.58);plane.add(prop)
addP(new BG(1.75,.12,.035),new SM({color:0x422616,roughness:.35}),0,0,0,0,0,0,prop);addP(new SG(.11,10,8),dM,0,0,-.02,0,0,0,prop)
addP(new T.CircleGeometry(.88,24),new BM({color:0xfff0d0,transparent:true,opacity:.18,side:DoubleSide}),0,0,-.01,0,0,0,prop)
const FL=420,fBG=new SG(.16,7,6);fBG.scale(.85,.75,2.3)
const fWG=new BG(.88,.026,.28),fBM=new SM({color:0xf3b3ae,roughness:.55}),fWM=new SM({color:0xdf3f55,roughness:.52})
const fBs=new InstancedMesh(fBG,fBM,FL),fWL=new InstancedMesh(fWG,fWM,FL),fWR=new InstancedMesh(fWG,fWM,FL)
group.add(fBs,fWL,fWR)
const fD=[]
for(let i=0;i<FL;i++){const bx=(rand(i*3.17)-.5)*44;fD.push({bx,bz:10-rand(i*7.31)*105,hM:2.2+rand(i*11.7)*7.5,sp:7.5+rand(i*5.9)*4.5,ph:rand(i*13.3)*pi*2,sc:.78+rand(i*17.1)*.65,dr:(bx>=0?1:-1)*(2.5+rand(i*19.3)*5.5)})}
const dm=new Object3D()
return{scene,camera,update(t){
 const s=t*params.speed,zF=8-s*11.2,bX=sin(s*.72)*3.4,aY=1.65+sin(s*.95)*.55+ease(clamp((s-3.6)/2.2))*2.1
 plane.position.set(bX,aY,zF);plane.rotation.set(.03*cos(s*.95),sin(s*.72)*.1,-cos(s*.72)*.24);prop.rotation.z=s*42
 scf.forEach((sg,i)=>{sg.position.set(-.14-i*.025+sin(s*14-i*1.1)*(.04+i*.022),.04+cos(s*11-i*.9)*(.02+i*.014),.14+i*.2);sg.rotation.y=sin(s*14-i*1.1)*.34;sg.rotation.x=cos(s*11-i*.9)*.22})
 const tc=ease(clamp((s-3.65)/.85));karen.rotation.y=-tc*.58;kArm.visible=kHnd.visible=dHnd.visible=tc>.05;kHnd.position.z=.42+tc*.18;dHnd.position.z=-.14-tc*.14
 for(let i=0;i<FL;i++){
  const f=fD[i],lf=ease(clamp((18-(f.bz-zF))/22)),fy=-3.72+lf*f.hM,fx=f.bx+lf*f.dr+sin(s*1.4+f.ph)*.6,fz=f.bz-lf*3.8,fl=lf>.02?sin(s*f.sp+f.ph)*.72:.08
  dm.position.set(fx,fy,fz);dm.rotation.set(-lf*.12,f.dr>0?.22:-.22,0);dm.scale.setScalar(f.sc);dm.updateMatrix();fBs.setMatrixAt(i,dm.matrix)
  dm.position.set(fx-.36*f.sc,fy+.06*f.sc,fz);dm.rotation.set(0,0,fl);dm.updateMatrix();fWL.setMatrixAt(i,dm.matrix)
  dm.position.set(fx+.36*f.sc,fy+.06*f.sc,fz);dm.rotation.set(0,0,-fl);dm.updateMatrix();fWR.setMatrixAt(i,dm.matrix)
 }
 fBs.instanceMatrix.needsUpdate=fWL.instanceMatrix.needsUpdate=fWR.instanceMatrix.needsUpdate=true
 if(s<1.95){
  const k1=ease(clamp(s/1.95));camera.fov=38/params.zoom;camera.position.set(bX+3.6-k1*1.2,-1.65+k1*2.1,zF+6.2-k1*1.2);camera.lookAt(bX-.4,aY+.25,zF-5.5)
 }else if(s<3.65){
  const k2=ease(clamp((s-1.95)/1.7));camera.fov=34/params.zoom;camera.position.set(bX-6.8+k2*3.2,aY+1.8-k2*.5,zF-9.2+k2*2.4);camera.lookAt(bX+.4,aY+.1,zF+2.5)
 }else{
  const k3=ease(clamp((s-4.75)/1.25))
  const lC=new Vector3(.62+k3*3.6,1.42+k3*1.5,1.88+k3*5.4),lL=new Vector3(-.18-k3*.3,.38-k3*.2,-10.5+k3*6.5)
  lC.applyEuler(plane.rotation).add(plane.position);lL.applyEuler(plane.rotation).add(plane.position)
  camera.fov=(44-k3*8)/params.zoom;camera.position.copy(lC);camera.lookAt(lL)
 }
 camera.updateProjectionMatrix()
},dispose(){
 for(const tx of texs)tx.dispose()
 ;[tGeo,tMat,lMat,uWG,lWG,wM,wLM,fM,yM,fBG,fWG,fBM,fWM].forEach(o=>o.dispose())
}}
})
c.save()
const sV=c.createRadialGradient(840,290,90,960,520,1180);sV.addColorStop(0,'rgba(255,232,174,.18)');sV.addColorStop(.55,'rgba(232,188,128,.06)');sV.addColorStop(1,'rgba(68,44,24,.24)')
c.fillStyle=sV;c.fillRect(0,0,1920,1080)
for(let i=0;i<1200;i++){c.fillStyle=i%2?'rgba(255,244,218,.08)':'rgba(54,36,22,.07)';c.fillRect(rand(i*5.3)*1920,rand(i*11.9)*1080,2.2,2.2)}
c.fillStyle='#18130f';c.fillRect(0,0,1920,56);c.fillRect(0,1024,1920,56);c.restore()
```

### O59 · Platoon

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b)=>ease((time-a)/(b-a))
const act=time<1.9?1:time<3.65?2:3
const u1=clamp(time/1.9),u2=clamp((time-1.9)/1.75),u3=clamp((time-3.65)/2.35)
const PP='#f2ecde',OL='#70783e',OC='#cea054',SMK='#706c70',FR='#f0822e',IK='#241e18',WS=2.6
bg(PP)
for(let i=0;i<900;i++)box(rand(i*5.7)*960,rand(i*11.3)*540,1.6,1.1,i%2?'rgba(136,118,86,.08)':'rgba(255,252,242,.22)')
function wWash(cx,cy,rx,ry,col,al,sd=1){
 c.save();c.translate(cx+WS,cy+WS*.7);c.scale(1,ry/rx)
 const g=c.createRadialGradient(0,0,rx*.1,0,0,rx)
 g.addColorStop(0,col+Math.round(al*185).toString(16).padStart(2,'0'));g.addColorStop(.74,col+Math.round(al*225).toString(16).padStart(2,'0'));g.addColorStop(.92,col+Math.round(al*255).toString(16).padStart(2,'0'));g.addColorStop(1,col+'00')
 dot(0,0,rx,g);c.globalAlpha=al*.45;dot((rand(sd*7)-.5)*rx*.5,(rand(sd*11)-.5)*rx*.4,rx*.62,col);c.restore()
}
const qPen=(d,w=1.6,sd=1)=>{path(d,IK,w);local((rand(sd*7)-.5)*1.8,(rand(sd*13)-.5)*1.4,0,()=>path(d,'rgba(36,30,24,.48)',w*.65))}
function pHatch(x,y,w,h,n,ang=-.68,sd=1){
 c.save();c.strokeStyle='rgba(36,30,24,.58)';c.lineWidth=1.05
 for(let i=0;i<n;i++){const px=x+rand(sd+i*3.9)*w,py=y+rand(sd+i*7.7)*h,ln=10+rand(sd+i*11.1)*18;c.beginPath();c.moveTo(px,py);c.lineTo(px+cos(ang)*ln,py+sin(ang)*ln);c.stroke()}
 c.restore()
}
function huey(x,y,sc,tl){
 local(x,y,tl,()=>{
  c.scale(sc,sc);wWash(0,0,54,24,SMK,.36,91)
  qPen('M-46 6Q-34-16 8-14L42-6L78-8L84-24L90 4L42 10L-34 14Z',2.2,92)
  path('M-42 6Q-32-12 8-10L38-4L-32 10Z','rgba(112,108,112,.55)');path('M-34-4L-14-10L-10 4L-34 6Z','rgba(240,130,46,.42)')
  line(0,-14,0,-28,IK,2.6);const rw=66+Math.abs(sin(time*32))*28;line(-rw,-28,rw,-28,IK,2.2);line(-rw*.85,-26,rw*.85,-30,'rgba(36,30,24,.45)',1.2)
  line(-24,20,26,20,IK,2.2);line(-12,12,-12,20,IK,1.8);line(14,10,14,20,IK,1.8)
 })
}
function gi(x,y,sc,str,bn,fc=1){
 const st=sin(str)
 local(x,y,0,()=>{
  c.scale(sc*fc,sc);wWash(0,-56,36,56,OL,.44,Math.round(x))
  qPen(`M-8-44L${-18+st*18}-4L${-22+st*22} 14`,3.2,11);qPen(`M8-44L${16-st*18}-4L${12-st*22} 14`,3.2,12)
  qPen('M-18-96L18-94L20-42L-20-42Z',2.2,13);qPen('M-34-92L-18-94L-18-54L-34-56Z',2,14);pHatch(-26,-88,40,42,16,-.7,15)
  line(-14,-64,52,-82,IK,3.8);line(18,-74,34,-78,IK,2.2)
  local(2,-112,.05,()=>{
   dot(0,0,10,'rgba(206,160,84,.68)');qPen('M-9-6Q0-14 10-6L11 8Q0 14-9 8Z',1.8,16)
   if(bn){qPen('M-22-4Q0-10 22-4M-12-6L-10-18H10L12-6',2.2,17);line(2,12,6,28,IK,1.1)}else qPen('M-13-4Q0-22 14-4Z',2.2,18)
  })
 })
}
c.save();c.beginPath();c.rect(28,24,904,492);c.clip()
if(act===1){
 const tr=mix(36,-64,ease(u1))
 wWash(220,120,260,140,OC,.36,1);wWash(740,130,240,130,FR,.34,2);wWash(460,290,380,170,OL,.42,3);wWash(180,390,260,140,SMK,.34,4);wWash(760,380,240,140,OL,.45,5)
 c.save();c.translate(tr,0)
 for(let i=0;i<11;i++){
  const bx=46+i*88+(rand(i*3)-.5)*28,topY=54+rand(i*5)*96
  qPen(`M${bx} 510Q${bx+(rand(i*7)-.5)*36} 280 ${bx+(rand(i*11)-.5)*46} ${topY}`,2.4,i+20)
  for(let f=0;f<3;f++){const fy=topY+24+rand(i*9+f)*120,dr=f%2?1:-1;qPen(`M${bx} ${fy}Q${bx+dr*56} ${fy-22} ${bx+dr*98} ${fy+26}`,1.4,i*10+f)}
 }
 gi(198+ease(u1)*76,408,1.05,time*5.2+1.2,false,1);gi(772+ease(u1)*84,404,1.02,time*5.2+2.8,false,1);gi(488+ease(u1)*58,434,1.38,time*5.2,true,1)
 for(let g=0;g<100;g++){
  const gx=10+rand(g*5.9)*1040,gh=64+rand(g*9.3)*124,ln=(rand(g*3.1)-.5)*44+sin(time*3+g)*8
  c.beginPath();c.moveTo(gx,516);c.quadraticCurveTo(gx+ln*.4,516-gh*.5,gx+ln,516-gh);c.strokeStyle=g%3===0?OL:IK;c.lineWidth=g%4===0?2.1:1.25;c.stroke()
 }
 c.restore()
}else if(act===2){
 const p2=mix(1.18,.94,ease(u2))
 c.save();c.translate(480,270);c.scale(p2,p2);c.translate(-480,-270)
 wWash(480,280,440,260,OL,.44,30);wWash(480,290,240,175,OC,.48,31)
 wWash(618,224,175,130,FR,.62,32);wWash(564-u2*36,186-u2*24,165,118,SMK,.48,33);wWash(320,360,160,110,SMK,.32,34)
 for(let a=0;a<44;a++){const ag=(a/44)*pi*2+sin(time*7+a)*.04,r0=36+rand(a*7)*28,r1=156+rand(a*11)*140;line(480+cos(ag)*r0,296+sin(ag)*r0*.72,480+cos(ag)*r1,296+sin(ag)*r1*.72,'rgba(36,30,24,.44)',1.3)}
 for(let t0=0;t0<26;t0++){const ag=(t0/26)*pi*2,tx=480+cos(ag)*355,ty=278+sin(ag)*214;dot(tx+3,ty+2,44+rand(t0)*28,'rgba(112,120,62,.45)');pHatch(tx-32,ty-28,64,56,11,ag,100+t0)}
 local(436-u2*48,314+u2*22,-.35,()=>{path('M-56-12H36L88-4V4L36 12H-56Z','rgba(36,30,24,.24)');line(-96,0,96,0,'rgba(36,30,24,.22)',8);line(0,-96,0,96,'rgba(36,30,24,.22)',8)})
 local(506,296,0,()=>{dot(0,0,7,IK);line(-14,-4,14,-4,IK,3.2);line(0,4,12,18,'rgba(36,30,24,.52)',4)})
 c.restore()
 path('M28 24H932V74L838 96H122L28 74Z','rgba(36,30,24,.78)');qPen('M28 96L156 126L172 24',3.4,140)
 const rS=((time*880)%1200)-120;path(`M${rS-160} 24L${rS+40} 516L${rS+110} 516L${rS-90} 24Z`,'rgba(36,30,24,.16)')
}else{
 const aL=sm(3.68,4.35)*(1-sm(4.95,5.95)*.28),p3=mix(1.08,.99,ease(u3))
 c.save();c.translate(480,270);c.scale(p3,p3);c.translate(-480,-270)
 wWash(480,178,340,195,FR,.68,200);wWash(224,210,220,160,OC,.45,201);wWash(748,220,230,160,SMK,.44,202);wWash(480,412,420,150,OL,.48,203)
 // Curved jagged jungle palms framing left & right edges, keeping the fiery center sky open behind Elias!
 ;[[78,108,18],[156,162,38],[232,226,28],[728,212,-34],[818,154,-26],[886,102,-20]].forEach(([px,py,cv],p)=>{
  qPen(`M${px} 500Q${px+cv} ${(500+py)/2} ${px+cv*1.3} ${py}`,3,210+p)
  const tx=px+cv*1.3
  for(let f=0;f<5;f++){
   const a=-2.9+f*.76
   qPen(`M${tx} ${py}Q${tx+cos(a)*54} ${py+sin(a)*40-18} ${tx+cos(a)*102} ${py+sin(a)*28+34}`,1.8,220+p*6+f)
  }
 })
 huey(mix(648,796,ease(u3)),mix(174,88,ease(u3)),mix(1.12,.72,ease(u3)),-.18)
 gi(164-ease(u3)*58,434,.84,time*7.2,false,-1);gi(804+ease(u3)*64,428,.86,time*7.2+1.5,false,1)
 local(480,422,0,()=>{
  wWash(0,-108,124,138,OL,.44,250);wWash(0,-160,74,64,OC,.36,251)
  qPen('M-74 78L-44-14L-38-116Q0-132 38-116L44-14L74 78Z',2.8,252)
  path('M-64 78L-38-12L-34-112Q0-126 34-112L38-12L64 78Z','rgba(112,120,62,.52)')
  qPen('M-22-114L-18-14M22-114L18-14M-36-56H36',2.2,253)
  const eY=mix(-62,-148,aL),hY=mix(-28,-238,aL),hX=mix(92,152,aL)
  qPen(`M-36-108L${-hX*.62} ${eY}L${-hX} ${hY}`,18,254);path(`M-36-108L${-hX*.62} ${eY}L${-hX} ${hY}`,OL,12);qPen(`M-36-108L${-hX*.62} ${eY}L${-hX} ${hY}`,2.6,255)
  qPen(`M36-108L${hX*.62} ${eY}L${hX} ${hY}`,18,256);path(`M36-108L${hX*.62} ${eY}L${hX} ${hY}`,OL,12);qPen(`M36-108L${hX*.62} ${eY}L${hX} ${hY}`,2.6,257)
  local(0,-148,-.06,()=>{
   dot(2,0,22,'rgba(206,160,84,.82)');qPen('M-20-10Q0-32 22-10Q24 16 0 24Q-24 16-20-10Z',2.4,258)
   qPen('M-22-12Q0-22 22-12',4.5,259);path('M-10-4L-4-6M10-4L4-6M-8 10Q0 4 8 10',IK,2.1)
  })
  pHatch(-52,-110,104,174,56,-.64,260);pHatch(-44,-84,88,126,32,.58,261)
 })
 for(let g=0;g<80;g++){const gx=32+rand(g*6.7)*896,gh=34+rand(g*11.3)*76;line(gx,516,gx+(rand(g)-.5)*28,516-gh,IK,1.5)}
 c.restore()
}
c.restore();frameBox(28,24,904,492,'rgba(36,30,24,.52)',1.4)
c.save();c.textAlign='right';c.font='italic 500 14px "Songti SC","Georgia",serif';c.fillStyle='rgba(54,46,38,.72)'
c.fillText(act===1?'@{t1} · 06:40 · @{t2}':act===2?'@{t3} · 07:15 · @{t4}':'@{t5} · 07:40 · @{t6}',918,506);c.restore()
```

### O60 · The Last Emperor

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b)=>ease((time-a)/(b-a))
const act=time<1.95?1:time<3.65?2:3
const u1=clamp(time/1.95),u2=clamp((time-1.95)/1.7),u3=clamp((time-3.65)/2.35)
const SK='#cdb98e',CN='#c23a22',AZ='#2c5a9a',ML='#3a8a6a',GM='#e8b830',MG='#caa04a',IR='#332418',MB='#dfd5bd'
bg(SK);box(0,0,960,224,grad('#b8aa82','#d2c198',224))
for(let x=0;x<960;x+=5)line(x,0,x,540,'rgba(236,220,180,.12)',.8)
for(let y=0;y<540;y+=3.5)line(0,y,960,y,'rgba(130,104,64,.11)',.8)
const gb=(d,bC,lW=1.15)=>{path(d,bC);path(d,IR,lW)}
function pTier(y,hw,wH,eH){
 box(480-hw,y,hw*2,wH,CN);box(480-hw,y+wH*.52,hw*2,wH*.48,'rgba(92,24,14,.22)');box(480-hw,y,hw*2,16,ML)
 const n=Math.max(10,Math.round(hw/12))
 for(let b=0;b<n;b++){const bx=480-hw+4+b*((hw*2-8)/n);box(bx,y+3,7,10,b%2?AZ:MG);frameBox(bx,y+3,7,10,IR,.7)}
 for(let k=0;k<=8;k++){
  const cx=480-hw+k*(hw/4);box(cx-4,y+16,8,wH-16,'#9c2c18');frameBox(cx-4,y+16,8,wH-16,IR,.9)
  if(k<8){const dw=hw/4-12;frameBox(cx+6,y+20,dw,wH-22,MG,1.1);line(cx+6+dw/2,y+20,cx+6+dw/2,y+wH-2,IR,.7)}
 }
 const rG=c.createLinearGradient(0,y-eH,0,y+3);rG.addColorStop(0,GM);rG.addColorStop(.68,MG);rG.addColorStop(1,'#9c7224')
 gb(`M${480-hw-46} ${y+3}Q${480-hw+4} ${y-eH*.34} ${480-hw*.56} ${y-eH}H${480+hw*.56}Q${480+hw-4} ${y-eH*.34} ${480+hw+46} ${y+3}Z`,rG,1.35)
 const rb=Math.round(hw/7.5)
 for(let r=-rb;r<=rb;r++){const f=r/rb;line(480+f*hw*.56,y-eH+1,480+f*(hw+38),y+2,'rgba(92,58,14,.52)',.85)}
 for(let rw=1;rw<=4;rw++){const k=rw/5,w0=mix(hw*.56,hw+34,k);line(480-w0,y-eH*(1-k),480+w0,y-eH*(1-k),'rgba(92,58,14,.34)',.7)}
 line(480-hw*.56,y-eH,480+hw*.56,y-eH,'#f5d472',3);line(480-hw*.56,y-eH,480+hw*.56,y-eH,IR,.9)
 for(const s of [-1,1]){gb(`M${480+s*hw*.56} ${y-eH}L${480+s*(hw*.56+6)} ${y-eH-10}L${480+s*(hw*.56-2)} ${y-eH-8}Z`,MG,.9);dot(480+s*(hw+44),y-2,3.6,ML)}
}
function emperor(x,y,sc){
 local(x,y,0,()=>{
  c.scale(sc,sc)
  const rG=c.createLinearGradient(0,-68,0,8);rG.addColorStop(0,GM);rG.addColorStop(1,'#c49224')
  gb('M-22 6L-16-54Q0-60 16-54L22 6Z',rG,1.3);gb('M-21-6H21L22 6H-22Z',AZ,1);line(-21,-2,21,-2,ML,2)
  gb('M-16-50L-28-18L-19-14L-12-40Z',GM,1.1);gb('M16-50L28-18L19-14L12-40Z',GM,1.1)
  ring(0,-34,7.5,CN,1.2);dot(0,-34,4,MG);path('M-9-52Q0-18 9-52','#4a2614',1.8)
  for(let b=-3;b<=3;b++)dot(b*2.4,-36-Math.abs(b)*4,1.2,CN)
  gb('M-12-54Q0-46 12-54L10-58H-10Z',AZ,1);dot(0,-68,10.5,'#e8cfa8');ring(0,-68,10.5,IR,1.1)
  dot(-3.5,-69,1.2,IR);dot(3.5,-69,1.2,IR);line(-2,-63,2,-63,CN,1.1)
  gb('M-15-74Q0-79 15-74L13-80Q0-84-13-80Z','#2b2420',1.1);gb('M-11-78L0-94L11-78Z',CN,1.1);dot(0,-96,3.2,MG);ring(0,-96,3.2,IR,.9)
 })
}
function official(x,y,sc,bw,sd){
 const rc=['#243b5c',AZ,'#2d5c50','#3a4664','#4d3a46'][sd%5],bT=bw*(.85+rand(sd*11.1)*.25)
 local(x,y,0,()=>{
  c.scale(sc,sc*(.94+rand(sd*7.3)*.14))
  gb('M-14 4Q0-6 14 4L16 8H-16Z',rc,.95)
  const hy=mix(-24,-7,bT),tY=mix(-32,-12,bT)
  gb(`M-12 2Q-11 ${tY} 0 ${tY-2}Q11 ${tY} 12 2Z`,rc,.95);box(-4,tY+6,8,7,MG);frameBox(-4,tY+6,8,7,IR,.6)
  dot(0,hy-8,5.2,'#241e1c');dot(0,hy-10,2.8,CN);dot(0,hy-12.5,1.2,MG)
 })
}
function dragon(cx,cy,r){
 local(cx,cy,0,()=>{
  ring(0,0,r,'#9e6c16',2.4);ring(0,0,r-6,'#f6db7c',1.4)
  for(let k=0;k<8;k++){const a=k*pi/4;path(`M${cos(a)*r*.34} ${sin(a)*r*.34}Q${cos(a+.4)*r*.72} ${sin(a+.4)*r*.72} ${cos(a+.8)*r*.42} ${sin(a+.8)*r*.42}`,'#b87e1c',2.2)}
  dot(0,0,r*.22,CN);ring(0,0,r*.22,'#f6db7c',1.5)
 })
}
if(act===1){
 const pt=sm(.35,1.85),st=sm(.65,1.9)
 box(0,0,960,368,'#8a2618')
 for(let k=0;k<7;k++){const px=120+k*120;box(px-18,0,36,368,CN);frameBox(px-18,0,36,368,IR,1.2);box(px-18,0,36,42,ML)}
 box(0,368,960,172,MB)
 for(let s=0;s<5;s++){line(0,368+s*34,960,368+s*34,IR,1.1);box(0,368+s*34,960,10,'rgba(130,114,88,.22)')}
 gb('M340 368H620L688 540H272Z','#d8cdb4',1.3);emperor(480,mix(396,446,st),mix(1.42,1.88,st))
 const oW=mix(482,118,pt),sw=sin(time*3.1)*14
 for(const sd of [-1,1]){
  const eX=sd<0?oW:960-oW,oX=sd<0?-20:980,cg=c.createLinearGradient(oX,0,eX,0)
  cg.addColorStop(0,'#c99622');cg.addColorStop(.55,GM);cg.addColorStop(1,'#b5801c')
  gb(`M${oX}-10H${eX}Q${eX-sd*(22+sw)} 260 ${eX+sd*12} 550H${oX}Z`,cg,1.6)
  for(let f=1;f<=4;f++){const fx=mix(oX,eX,f/5);path(`M${fx} 0Q${fx-sd*(12+sw*.5)} 260 ${fx+sd*6} 540`,'rgba(122,82,16,.34)',1.4)}
  if(oW>130){dragon(sd<0?eX-110:eX+110,162,54);dragon(sd<0?eX-110:eX+110,356,54)}
 }
}else if(act===2){
 c.save();c.translate(0,mix(24,-18,ease(u2)))
 pTier(72,360,74,44);box(0,146,960,414,'#d6c69e')
 for(let k=-10;k<=10;k++)line(480+k*34,146,480+k*145,560,'rgba(92,74,48,.36)',1)
 for(let r=0;r<10;r++)line(0,162+r*40,960,162+r*40,'rgba(92,74,48,.28)',.9)
 gb('M432 146H528L588 560H372Z',MB,1.3)
 for(let r=0;r<8;r++){
  const ry=186+r*44,sc=.72+r*.14,wB=ease(clamp(u2*1.95-r*.11))
  for(let col=0;col<16;col++){const cx=480+(col-7.5)*(46+r*7.5)+(col<8?-32:32);if(Math.abs(cx-480)>=58+r*9)official(cx,ry,sc,wB,r*23+col*7+3)}
 }
 c.restore()
}else{
 const p3=mix(1.14,1,ease(u3))
 c.save();c.translate(480,270);c.scale(p3,p3);c.translate(-480,-270)
 dot(480,74,44,'#e4be66');ring(480,74,45,'#9e7428',1.2)
 for(const s of [-1,1]){const wx=480+s*348;box(wx-96,174,192,82,CN);frameBox(wx-96,174,192,82,IR,1.1);gb(`M${wx-114} 176Q${wx} 126 ${wx+114} 176Z`,MG,1.3)}
 pTier(94,154,46,40);pTier(158,242,62,48)
 for(let t0=0;t0<3;t0++){
  const ty=220+t0*22,tw=276+t0*54;gb(`M${480-tw} ${ty}H${480+tw}V${ty+20}H${480-tw}Z`,MB,1.1)
  for(let b=0;b<24;b++){const bx=480-tw+b*(tw/12);line(bx,ty,bx,ty+20,'rgba(94,82,62,.44)',.9);dot(bx,ty-2,1.6,MB)}
 }
 gb('M438 220H522L566 320H394Z','#e4dac2',1.2)
 const bil=sin(time*2.4)*14
 for(const s of [-1,1])gb(`M${480+s*44} 220Q${480+s*66+bil} 262 ${480+s*50} 308L${480+s*32} 308Q${480+s*48+bil} 262 ${480+s*28} 220Z`,GM,1.1)
 box(0,286,960,254,'#d4c398')
 for(let k=-9;k<=9;k++)line(480+k*34,286,480+k*134,540,'rgba(98,80,52,.34)',.95)
 for(let r=0;r<7;r++)line(0,304+r*34,960,304+r*34,'rgba(98,80,52,.28)',.85)
 gb('M434 286H526L580 540H380Z',MB,1.2)
 for(let r=0;r<6;r++){
  const ry=318+r*34,sc=.62+r*.1,bF=.72+.25*ease(clamp((u3-r*.05)*1.4))
  for(let col=0;col<16;col++){const cx=480+(col-7.5)*(46+r*6)+(col<8?-28:28);if(Math.abs(cx-480)>=64+r*10)official(cx,ry,sc,bF,r*31+col*11+5)}
 }
 emperor(480,468,1.92)
 local(616,496,0,()=>{gb('M-18 14Q-24-6-10-14Q-16-24 0-28Q16-24 10-14Q24-6 18 14Q0 22-18 14Z','#b87e34',1.2);gb('M-11-26H11L9-36H-9Z','#5e3c1e',1.1);ring(0,-31,4,MG,1);for(let k=-6;k<=6;k+=4)dot(k,-2,1.3,IR)})
 bird(148+ease(u3)*190,72,.68,'#f4ecd8');bird(204+ease(u3)*175,96,.54,'#f4ecd8');c.restore()
}
box(886,44,28,64,CN,2);frameBox(889,47,22,58,'rgba(244,230,196,.72)',1);text('@{t1}',900,71,14,'#f4e6c4','Songti SC',700);text('@{t2}',900,96,14,'#f4e6c4','Songti SC',700)
box(0,0,960,540,'rgba(186,154,96,.24)')
const sV=c.createRadialGradient(480,270,240,480,270,590);sV.addColorStop(0,'rgba(72,50,24,0)');sV.addColorStop(1,'rgba(66,44,20,.38)');box(0,0,960,540,sV)
frameBox(14,12,932,516,'#846536',2)
```
