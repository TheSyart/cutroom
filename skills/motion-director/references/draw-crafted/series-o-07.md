# Cutroom drawings · series-o-07

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O61 · Rain Man

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const cut1=2.15,cut2=3.75
const airGrad=(x0,y0,x1,y1,stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([o,col])=>g.addColorStop(o,col));return g}
const starGlint=(x,y,r,rot=0)=>local(x,y,rot,()=>{shade(0,0,r*1.3,'#ffffff99');path(`M0 ${-r}L${r*.14} ${-r*.14}L${r} 0L${r*.14} ${r*.14}L0 ${r}L${-r*.14} ${r*.14}L${-r} 0L${-r*.14} ${-r*.14}Z`,'#ffffff')})
const chromeFill=(y0,y1)=>airGrad(0,y0,0,y1,[[0,'#f7fdfb'],[.28,'#79bda6'],[.47,'#f8f4e8'],[.50,'#2b2238'],[.54,'#c9467f'],[.76,'#f58cb5'],[1,'#eef9f5']])
const cyanCallout=(x,y,r,lx,ly,numTxt,subTxt,a)=>{
 if(a<=.01)return
 c.save();c.globalAlpha=a;c.strokeStyle='#56e6ff';c.lineWidth=1.5;c.setLineDash([5,4])
 c.beginPath();c.arc(x,y,r,0,pi*2);c.stroke();c.setLineDash([])
 const sx=x+r*.72*(lx>x?1:-1),sy=y-r*.45,bx=lx+(lx>x?64:-64)
 line(sx,sy,lx,ly,'#56e6ff',1.2);line(lx,ly,bx,ly,'#56e6ff',1.2)
 dot(sx,sy,2.6,'#d9fbff');dot(bx,ly,2.4,'#56e6ff')
 c.fillStyle='#d9fbff';c.textAlign=lx>x?'left':'right';c.textBaseline='alphabetic'
 c.font='700 18px "Menlo","Courier New",monospace';c.fillText(numTxt,lx+(lx>x?6:-6),ly-6)
 if(subTxt){c.fillStyle='#56e6ff';c.font='600 11px "Menlo","Courier New",monospace';c.fillText(subTxt,lx+(lx>x?6:-6),ly+13)}
 c.restore()
}
const nagelWoman=(x,y,sc,facing=1)=>local(x,y,0,()=>{
 c.scale(sc*facing,sc)
 path('M-22 -128Q-68 -124 -84 -62Q-94 8 -62 56L-24 44L-18 -54Q-6 -102 34 -106Q56 -82 54 -22L72 28Q88 -36 74 -96Q52 -148 -22 -128Z','#1a1426')
 path('M-76 -64Q-66 -116 -14 -124','#f58cb5',2.6);path('M68 -86Q82 -34 68 20','#79bda6',2.2)
 path('M-16 14L-18 68L26 68L20 12Z','#faf0e6')
 path('M-34 -74Q-38 -24 -20 12Q4 30 28 12Q48 -18 44 -72Q20 -104 -34 -74Z','#fdf6ef')
 shade(14,-22,22,'#f58cb544')
 path('M-18 -46Q-4 -54 8 -46M18 -46Q30 -52 40 -44','#1a1426',2.5)
 path('M-14 -36Q-4 -40 4 -35M20 -36Q28 -40 36 -35','#1a1426',2)
 path('M12 -32L18 -14L8 -12','#2b2038',1.4);path('M-2 -2Q10 -7 22 -2Q10 8 -2 -2Z','#c9467f')
 path('M-84 148L-64 56Q-28 42 0 64Q34 42 68 58L88 148Z','#c9467f')
 path('M-64 56L-14 148L14 148L68 58L22 64L0 112L-22 64Z','#f58cb5')
 path('M-22 64L0 112L22 64Z','#fdf6ef');ring(-36,-14,9,'#eefaf7',2.2)
})
if(time<cut1){
 const p1=sm(0,cut1),sc=1.18-.22*p1
 local(480,270,0,()=>{
  c.scale(sc,sc);c.translate(-480+22*(1-p1),-270-18*(1-p1))
  bg(airGrad(0,0,0,220,[[0,'#5ca890'],[.55,'#79bda6'],[1,'#b5e0d1']]))
  box(0,148,960,64,airGrad(0,148,0,212,[[0,'#f8f1e2'],[1,'#e2d5be']]))
  box(0,56,960,12,'#f58cb5');box(0,72,960,5,'#c9467f');box(0,144,960,6,'#c9467f')
  for(const bx of [76,346,668]){
   box(bx,82,194,78,airGrad(bx,82,bx,160,[[0,'#f58cb5'],[.55,'#d45288'],[1,'#962c5c']]),12)
   for(let r=0;r<4;r++)line(bx+26+r*44,86,bx+26+r*44,154,'#ffffff55',2)
   box(bx-4,78,202,6,chromeFill(78,84),3)
  }
  box(586,158,390,46,chromeFill(158,204),4);line(586,181,960,181,'#271d36',2)
  starGlint(644,166,18,time*.4);starGlint(868,176,13,-time*.3)
  const fy0=204,rows=11,cols=16
  for(let r=0;r<rows;r++){
   const t0=r/rows,t1=(r+1)/rows,y0=fy0+t0*t0*356,y1=fy0+t1*t1*356,sp0=.62+t0*.92,sp1=.62+t1*.92
   for(let j=-cols/2;j<cols/2;j++){
    c.beginPath();c.moveTo(480+j*88*sp0,y0);c.lineTo(480+(j+1)*88*sp0,y0);c.lineTo(480+(j+1)*88*sp1,y1);c.lineTo(480+j*88*sp1,y1);c.closePath()
    c.fillStyle=(r+j+100)%2===0?(r<3?'#3a3548':'#231f2e'):(r<3?'#f6f1e4':'#fbf8f0');c.fill()
   }
  }
  shade(240,250,240,'#79bda630');shade(760,260,220,'#f58cb530')
  for(const sx of [668,782,894]){
   box(sx-6,178,12,72,chromeFill(178,250))
   path(`M${sx-24} 252Q${sx} 240 ${sx+24} 252Q${sx} 260 ${sx-24} 252Z`,chromeFill(240,260))
   path(`M${sx-22} 174Q${sx} 162 ${sx+22} 174L${sx+20} 186Q${sx} 194 ${sx-20} 186Z`,'#c9467f')
  }
  local(196,420,-.28,()=>{box(-36,-18,72,36,airGrad(-36,-18,36,18,[[0,'#f58cb5'],[1,'#b83870']]),3);box(-32,-12,64,14,'#faf5e8',2);text('DIAMOND',0,-1,8,'#231f2e','Helvetica Neue',700)})
  ;[[308,362,62],[512,334,58],[676,396,64]].forEach(([cx,cy,rad],ci)=>{
   for(let k=0;k<42;k++){
    const a=rand(ci*131+k*7)*pi*2,d=Math.sqrt(rand(ci*197+k*13))*rad,px=cx+cos(a)*d,py=cy+sin(a)*d*.62,ang=rand(ci*53+k*17)*pi,dx=cos(ang)*16,dy=sin(ang)*16
    line(px-dx+1,py-dy+2,px+dx+1,py+dy+2,'#1e192844',2.2);line(px-dx,py-dy,px+dx,py+dy,k%3?'#f2dfb2':'#e5c98a',1.9)
   }
  })
  const c1=sm(.2,.72),c2=sm(.65,1.18),c3=sm(1.08,1.58),cSum=sm(1.42,1.95)
  cyanCallout(308,362,74,174,264,String(Math.round(82*c1)),'GRP A',c1)
  cyanCallout(512,334,70,564,226,String(Math.round(82*c2)),'GRP B',c2)
  cyanCallout(676,396,74,774,306,String(Math.round(82*c3)),'GRP C',c3)
  if(cSum>.02){
   c.save();c.globalAlpha=cSum;line(234,474,752,474,'#56e6ff',1.4);line(234,464,234,484,'#56e6ff',1.4);line(752,464,752,484,'#56e6ff',1.4)
   c.fillStyle='#d9fbff';c.textAlign='center';c.font='700 26px "Menlo","Courier New",monospace'
   c.fillText('TOTAL  '+String(Math.round(82*c1+82*c2+82*c3)).padStart(3,'0'),492,464);c.restore()
  }
 })
}else if(time<cut2){
 const p2=sm(cut1,cut2),sc=1.14-.14*p2
 local(480,270,0,()=>{
  c.scale(sc,sc);c.translate(-480,-270)
  bg(airGrad(0,0,960,540,[[0,'#69b59d'],[.55,'#9cd4c1'],[1,'#f2ecde']]))
  box(0,0,960,44,airGrad(0,0,960,0,[[0,'#c9467f'],[.5,'#f58cb5'],[1,'#c9467f']]))
  box(42,66,340,214,airGrad(42,66,42,280,[[0,'#f58cb5'],[.55,'#fbd0df'],[1,'#faf4e6']]),6)
  path('M96 66L172 66L92 280L42 280ZM216 66L242 66L162 280L136 280Z','#ffffff40');frameBox(42,66,340,214,'#d9f0e8',6)
  nagelWoman(768,266,.86,-1)
  box(0,398,960,142,chromeFill(398,540));line(0,446,960,446,'#231b30',2.4)
  box(118,322,74,94,chromeFill(322,416),6);frameBox(118,322,74,94,'#ffffffbb',1.6);box(134,338,42,52,'#fdfaf2',3)
  starGlint(124,328,16,time*.8);starGlint(832,412,18,-time*.6)
  const tilt=.06+.24*ease((time-cut1-.18)/1.1)
  local(452,318,0,()=>{
   path('M-158 190L-132 48Q-74 20 0 24Q76 20 134 50L162 190Z',airGrad(-150,40,150,180,[[0,'#e8dec6'],[.55,'#cfc0a0'],[1,'#a69578']]))
   path('M-154 180L-130 50Q-84 28 -36 26','#f58cb5',3.2);path('M156 180L132 50Q84 28 36 26','#79bda6',3.2)
   path('M-44 24L0 132L44 24Z','#f8f3e8')
   for(let k=-3;k<=3;k++)line(k*11,28,k*11,110,'#79bda688',1.6)
   for(let r=0;r<6;r++)line(-36,36+r*14,36,36+r*14,'#c9467f66',1.4)
   path('M-44 24L-14 54L0 34L14 54L44 24L24 10H-24Z','#fdfaf2');dot(0,38,3.2,'#4a4258')
   box(44,82,58,64,'#dcd0b4',3);box(48,74,50,18,'#eefaf8cc',2)
   line(58,82,54,48,'#c9467f',4.5);line(70,82,70,44,'#2b3b5c',4.5);line(82,82,86,50,'#f2c44d',4.5);path('M86 50L88 41L83 49Z','#231f2e')
   local(0,18,tilt,()=>{
    path('M-22 -12L-24 22L24 22L22 -12Z','#f7ebdf')
    path('M-52 -106Q-58 -36 -34 2Q0 22 34 2Q58 -36 52 -106Q0 -138 -52 -106Z','#fcf5ec')
    shade(-32,-48,38,'#f58cb530');shade(34,-54,32,'#79bda626')
    path('M-54 -96Q-62 -152 4 -156Q66 -152 56 -88Q46 -116 14 -118Q-18 -108 -46 -84Z','#1c1728')
    path('M-52 -106Q-40 -148 16 -152','#f58cb5',2.4)
    path('M-32 -66Q-18 -72 -6 -66M10 -66Q22 -72 34 -66','#1c1728',2.8)
    dot(-18,-54,3.4,'#1c1728');dot(20,-54,3.4,'#1c1728');path('M0 -56L4 -28L-6 -26','#2c2238',1.6);line(-14,-10,14,-10,'#8c4a64',2.2)
   })
  })
  c.save();c.strokeStyle='#56e6ff';c.lineWidth=1.5;c.setLineDash([4,4]);line(452,336,452,96,'#56e6ff',1.3)
  line(452,336,452+sin(tilt)*220,336-cos(tilt)*220,'#56e6ff',1.4);c.setLineDash([])
  ring(452,336,156,'#56e6ff',1.5,-pi/2,-pi/2+tilt)
  c.fillStyle='#d9fbff';c.font='700 16px "Menlo",monospace';c.textAlign='left';c.fillText((tilt*180/pi).toFixed(1)+'°',468,168);c.restore()
  cyanCallout(224,448,34,116,380,'246','82 × 3',sm(cut1+.2,cut1+.85))
  cyanCallout(524,392,32,638,332,'04','PENS',sm(cut1+.45,cut1+1.05))
 })
}else{
 const p3=sm(cut2,6),push=1+.12*p3
 local(480,270,0,()=>{
  c.scale(push,push);c.translate(-480,-270+14*p3)
  bg(airGrad(0,0,0,260,[[0,'#2c1d45'],[.32,'#6d346b'],[.68,'#f58cb5'],[1,'#cbe9de']]))
  for(const cx of [74,236,724,886]){
   box(cx-26,22,52,238,airGrad(cx-26,0,cx+26,0,[[0,'#c4e3d7'],[.45,'#faf4e6'],[1,'#96c4b4']]))
   box(cx-34,18,68,14,'#f58cb5',3);box(cx-32,32,64,6,'#c9467f')
   for(let f=0;f<3;f++)line(cx-12+f*12,38,cx-12+f*12,250,'#79bda677',1.5)
  }
  local(480,44,0,()=>{box(-128,-12,256,22,chromeFill(-12,10),10);for(let k=-4;k<=4;k++)box(k*26-3,10,6,22,chromeFill(10,32));starGlint(-92,0,14,time*.5);starGlint(96,4,16,-time*.5)})
  nagelWoman(254,186,.64,1)
  local(706,192,0,()=>{
   path('M-62 96L-48 28Q0 14 48 28L64 96Z','#faf3e4');path('M-16 26L0 76L16 26Z','#261e38');path('M-6 36L0 72L6 36Z','#c9467f')
   path('M-28 -54Q-30 -10 -14 14Q0 24 14 14Q30 -10 28 -54Q0 -76 -28 -54Z','#f5e4d4')
   path('M-30 -48Q-32 -84 4 -86Q36 -82 30 -44Q12 -64 -26 -46Z','#241c30')
   box(-26,-38,22,12,chromeFill(-38,-26),3);box(4,-38,22,12,chromeFill(-38,-26),3);line(-4,-34,4,-34,'#ffffff',2)
  })
  local(480,186,0,()=>{
   path('M-68 102L-54 30Q0 16 54 30L68 102Z','#d8ccb4');path('M-20 26L0 72L20 26Z','#faf5e8')
   for(let k=-1;k<=1;k++)line(k*8,30,k*8,62,'#79bda6',1.4)
   path('M-32 -54Q-34 -12 -18 14Q0 26 18 14Q34 -12 32 -54Q0 -76 -32 -54Z','#fcf4ea')
   path('M-34 -48Q-36 -88 2 -90Q38 -86 34 -44Q14 -68 -28 -44Z','#1c1728');path('M-34 -48Q-22 -84 8 -86','#f58cb5',2)
   dot(-11,-28,2.4,'#1c1728');dot(11,-28,2.4,'#1c1728');line(-8,-4,8,-4,'#8c4a64',1.8)
  })
  path('M-40 278Q480 218 1000 278L1020 560H-60Z','#221830')
  path('M-24 294Q480 236 984 294L1000 560H-40Z',airGrad(0,250,0,540,[[0,'#3b8b76'],[.45,'#2a6e5c'],[1,'#194c40']]))
  path('M-32 286Q480 228 992 286','#f58cb5',8);path('M-32 284Q480 226 992 284','#ffffffaa',2)
  c.save();c.strokeStyle='#faf4e699';c.lineWidth=2
  c.beginPath();c.ellipse(480,548,396,174,0,pi*1.12,pi*1.88);c.stroke()
  c.beginPath();c.ellipse(480,560,320,126,0,pi*1.14,pi*1.86);c.stroke();c.restore()
  text('BLACKJACK PAYS 3 TO 2',480,322,11,'#faf4e6aa','Helvetica Neue',700)
  local(822,386,-.18,()=>{path('M-42 -26L46 -32L56 26L-36 34Z',chromeFill(-32,34));path('M-42 -26L46 -32L56 26L-36 34Z','#ffffffcc',1.5);box(-34,-18,22,42,'#fdfaf2',2);starGlint(38,-24,15,time*.9)})
  ;[[148,396,'#c9467f',7],[188,414,'#79bda6',5],[736,448,'#f58cb5',6]].forEach(([cx,cy,col,cnt])=>{for(let j=0;j<cnt;j++){path(`M${cx-20} ${cy-j*6}A20 8 0 1 0 ${cx+20} ${cy-j*6}A20 8 0 1 0 ${cx-20} ${cy-j*6}Z`,col);path(`M${cx-20} ${cy-j*6}A20 8 0 1 0 ${cx+20} ${cy-j*6}`,'#faf5e8aa',1.5)}})
  const deck=[{rk:'K',st:'S',tx:256,ty:424,rot:-.16,t0:3.78,hl:'-1',rc:'-1'},{rk:'A',st:'H',tx:362,ty:406,rot:-.07,t0:4.02,hl:'-1',rc:'-2'},{rk:'5',st:'C',tx:472,ty:398,rot:.02,t0:4.26,hl:'+1',rc:'-1'},{rk:'Q',st:'D',tx:582,ty:408,rot:.09,t0:4.50,hl:'-1',rc:'-2'},{rk:'10',st:'S',tx:686,ty:430,rot:.16,t0:4.86,hl:'-1',rc:'-3'}]
  deck.forEach((cd,idx)=>{
   const f=sm(cd.t0,cd.t0+.42);if(f<=.01)return
   const x=810+(cd.tx-810)*f,y=386+(cd.ty-386)*f-sin(f*pi)*26,rot=-.6*(1-f)+cd.rot*f,scol=(cd.st==='H'||cd.st==='D')?'#c9467f':'#1d172b'
   local(x,y,rot,()=>{
    c.save();c.shadowColor='#152c2677';c.shadowBlur=12;c.shadowOffsetY=7;box(-32,-44,64,88,'#fcf9f2',5);c.restore()
    frameBox(-32,-44,64,88,'#261e3444',1.2);text(cd.rk,-17,-22,16,scol,'Helvetica Neue',800);text(cd.rk,17,34,14,scol,'Helvetica Neue',800)
    local(0,4,0,()=>{
     if(cd.st==='D')path('M0 -14L11 0L0 14L-11 0Z',scol)
     else if(cd.st==='H')path('M0 12Q-15 0 -12 -9Q-7 -15 0 -6Q7 -15 12 -9Q15 0 0 12Z',scol)
     else if(cd.st==='S')path('M0 -14Q14 0 11 8Q6 12 2 8L4 15H-4L-2 8Q-6 12 -11 8Q-14 0 0 -14Z',scol)
     else{dot(0,-7,6,scol);dot(-6,2,6,scol);dot(6,2,6,scol);box(-2,2,4,12,scol)}
    })
   })
   const ca=sm(cd.t0+.22,cd.t0+.54),oy=idx%2===0?-82:-58,ox=idx<2?-72:idx===2?64:70
   cyanCallout(cd.tx,cd.ty,46,cd.tx+ox,cd.ty+oy,cd.hl,'RC '+cd.rc,ca)
  })
  const hudA=sm(cut2+.35,cut2+.95)
  if(hudA>.01){
   c.save();c.globalAlpha=hudA;line(184,504,776,504,'#56e6ff',1.3)
   for(let k=0;k<=12;k++)line(184+k*49.3,499,184+k*49.3,k%3?506:511,'#56e6ff',1.2)
   c.fillStyle='#d9fbff';c.font='700 15px "Menlo",monospace';c.textAlign='center'
   c.fillText('DECK  06  ·  CARDS  '+String(deck.filter(d=>time>=d.t0+.25).length).padStart(2,'0')+'  ·  EDGE  +1.8%',480,492);c.restore()
  }
 })
}
many(160,(j,a,b)=>dot(a*960,b*540,.9,j%2?'#ffffff22':'#f58cb518'))
```

### O62 · Driving Miss Daisy

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const cut1=2.2,cut2=3.7
const oilGrad=(x0,y0,x1,y1,stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([o,col])=>g.addColorStop(o,col));return g}
const rockwellStrokes=(seed,cnt,x0,y0,w,h,colA,colB,ang=-.18)=>{
 for(let i=0;i<cnt;i++){
  const sx=x0+rand(seed+i*7)*w,sy=y0+rand(seed+i*13)*h,len=14+rand(seed+i*19)*24
  local(sx,sy,ang+(rand(seed+i*23)-.5)*.22,()=>box(-len/2,-2.2,len,4.4,i%2?colA:colB,2))
 }
}
const oakCanopy=(x,y,sc)=>local(x,y,0,()=>{
 c.scale(sc,sc)
 path('M-18 140Q-12 42 -6 -44M-6 -10Q-84 -62 -156 -48M-2 -24Q78 -78 148 -58','#4d3726',18)
 path('M-12 136Q-7 44 -2 -40','#6e5138',6)
 ;[[-132,-78,66],[-58,-114,76],[24,-120,82],[104,-88,72],[-14,-64,68],[66,-56,62]].forEach(([bx,by,br])=>{
  dot(bx+10,by+12,br,'#2a3e30');dot(bx,by,br*.92,'#3f5e35');dot(bx-14,by-12,br*.72,'#6b8644');dot(bx-22,by-18,br*.44,'#a8b062')
 })
})
if(time<cut1){
 const p1=sm(0,cut1),sc=1+.16*p1
 local(480,270,0,()=>{
  c.scale(sc,sc);c.translate(-480-18*p1,-270+10*p1)
  bg(oilGrad(0,0,0,280,[[0,'#d7ccb0'],[.5,'#e6dcc2'],[1,'#f2e6c9']]));shade(150,74,260,'#fff5d188');hills(268,14,.5,'#6b8248')
  ;[[144,274,.96],[434,262,.82],[662,254,.68]].forEach(([hx,hy,hs],hi)=>local(hx,hy,0,()=>{
   c.scale(hs,hs)
   box(-112,-112,172,112,'#9a4a38');box(60,-112,56,112,'#69352c');box(38,-168,24,62,'#833d2e')
   path('M-130 -110L-18 -174L126 -110Z','#4b4f54');path('M-130 -110L-18 -174L14 -110Z','#63686d')
   box(-116,-44,180,10,'#f4ecda');box(-112,-34,172,34,'#535c6644')
   for(let c0=0;c0<5;c0++)box(-104+c0*40,-104,8,98,'#f7f0e0')
   for(const wx of [-74,-18,32]){box(wx-13,-90,26,38,'#3a464c');box(wx-19,-90,6,38,'#244029');box(wx+13,-90,6,38,'#244029');line(wx-13,-71,wx+13,-71,'#f4ecda',1.8);line(wx,-90,wx,-52,'#f4ecda',1.8)}
   if(hi===0)local(-146,-4,0,()=>{path('M-8 0L-12 -36Q0 -44 12 -36L14 0Z','#c98b5b');dot(0,-48,8,'#e5b593');path('M-9 -50Q0 -60 9 -50Z','#634836');line(10,-28,28,-18,'#e5b593',3);path('M28 -18Q44 -14 54 2','#b4ced888',2)})
   if(hi===1)local(-82,10,0,()=>{const st=sin(time*4);line(-3,-14,-6+st*5,4,'#384c63',4);line(3,-14,6-st*5,4,'#384c63',4);box(-9,-38,18,26,'#4b6584',3);dot(0,-46,7,'#dfae8c');box(-8,-53,16,5,'#26384d',2);box(4,-30,10,12,'#6e482b',2)})
  }))
  box(0,268,960,44,'#7a914c');for(let fx=0;fx<960;fx+=16)box(fx,266,5,24,'#f3ead6');line(0,273,960,273,'#e6dcc2',3)
  path('M0 306L960 286V322L0 352Z','#ddd1b8')
  path('M0 348L960 314V540H0Z',oilGrad(0,320,0,540,[[0,'#8c877c'],[.5,'#6b6b6a'],[1,'#4d5259']]))
  for(let s=0;s<9;s++){
   const sx=((s*134-time*22+1200)%1120)-80
   path(`M${sx} 366Q${sx+64} 348 ${sx+124} 376Q${sx+74} 404 ${sx-10} 394Z`,'#3c4b5c48')
   path(`M${sx+40} 442Q${sx+112} 422 ${sx+184} 458Q${sx+108} 488 ${sx+26} 472Z`,'#34435455')
  }
  local(288+p1*196,414+sin(time*4.5)*1.1,0,()=>{
   path('M-154 24Q10 8 184 26Q146 52 -132 48Z','#2e3b4a88')
   for(const [wx,wy,wr] of [[-96,12,30],[96,14,32]]){
    dot(wx,wy,wr,'#1d2124');dot(wx,wy,wr*.68,'#eee6d2');dot(wx,wy,wr*.42,'#b8c2be');dot(wx,wy,wr*.22,'#2a3a2f')
    const sp=time*4.8;line(wx+cos(sp)*wr*.35,wy+sin(sp)*wr*.35,wx-cos(sp)*wr*.35,wy-sin(sp)*wr*.35,'#ffffff88',2)
   }
   path('M-164 10V-24Q-152 -52 -96 -54L-54 -96Q8 -104 68 -90L116 -48Q168 -42 178 -14V12Z',oilGrad(0,-100,0,16,[[0,'#3b6142'],[.38,'#1f3a24'],[.72,'#142818'],[1,'#243d2c']]))
   path('M-50 -92Q8 -98 62 -86L88 -56H-82Z','#9cb29855');path('M112 -44Q154 -38 168 -20Q134 -24 104 -32Z','#d8e0ca55')
   path('M-158 -14Q12 -22 174 -12','#e8e6d8',4.5);box(-170,0,34,14,'#d8ded8',5);box(144,0,40,16,'#e4e8e2',6)
   for(let g=0;g<3;g++)line(152,-18+g*6,174,-18+g*6,'#f4f2e6',2.2)
   dot(164,-24,8,'#fff4cc');ring(164,-24,9,'#d4dcd6',2)
   path('M-46 -86H8V-50H-74Z','#cad4c6');path('M16 -86H60L96 -50H16Z','#d2dcd0')
   dot(-24,-66,10,'#ecc1a1');path('M-34 -70Q-24 -84 -14 -70Z','#d6d2cc');box(-35,-56,22,12,'#7c3f4a',4)
   dot(42,-66,10,'#8f5d3e');path('M30 -72Q44 -86 58 -72L62 -68H30Z','#223045');box(30,-56,24,12,'#28374a',4);ring(66,-56,11,'#eee4cc',2.2)
  })
  oakCanopy(836,158,1.15);oakCanopy(64,132,.85)
 })
}else if(time<cut2){
 const p2=sm(cut1,cut2),scr=(time-cut1)*135
 bg(oilGrad(0,0,0,280,[[0,'#d7ccb0'],[.55,'#e6dcc2'],[1,'#f2e6c9']]))
 for(let i=0;i<5;i++){
  const ox=((i*260-scr+1300)%1300)-160
  box(ox,154,116,120,'#9a4a38');path(`M${ox-12} 154L${ox+58} 102L${ox+128} 154Z`,'#4f5459')
  box(ox+22,188,24,34,'#38454c');box(ox+68,188,24,34,'#38454c');oakCanopy(ox+156,162,.68)
 }
 path('M0 264H960V360H0Z','#6f6d65');path('M220 360L456 264H524L740 360Z','#595b5d')
 c.save();c.beginPath();c.rect(0,0,960,540);c.rect(68,86,824,228);c.clip('evenodd')
 bg(oilGrad(0,0,0,540,[[0,'#5e4f3f'],[.4,'#42372c'],[1,'#29221b']]));c.restore()
 box(472,72,16,246,'#263829');box(418,118,124,38,'#2c3330',8);frameBox(422,122,116,30,'#c9cfca',2)
 path('M54 312Q480 286 906 312V412H54Z',oilGrad(0,296,0,412,[[0,'#27422d'],[.45,'#1c3221'],[1,'#142217']]))
 ring(338,342,66,'#efe6d2',9);line(276,342,400,342,'#d6ccb8',6);dot(338,342,15,'#c7b99e')
 local(338,318,sin(time*2.2)*.015,()=>{
  path('M-112 224L-98 48Q-54 14 0 18Q54 14 98 48L114 224Z','#222e3d');path('M-98 48Q-54 20 -24 20','#6b809644',4)
  path('M-34 24Q0 36 34 24L28 8H-28Z','#efe8d8');box(-24,-20,48,38,'#7c4e32',12)
  path('M-56 -32Q-58 -94 0 -98Q58 -94 56 -32Z','#1d293a');path('M-64 -34Q0 -18 64 -34Q56 -48 0 -46Q-56 -48 -64 -34Z','#12161c');line(-48,-36,48,-36,'#c8a85c',3)
 })
 local(742+p2*10,336,0,()=>{
  path('M-128 214L-94 34Q-24 2 62 12L146 58V214Z','#6e2c36');path('M-94 34Q-42 18 -14 48L-36 144L-112 124Z','#8c3d48')
  path('M-54 44Q-22 68 8 44L-8 106Z','#efe4cf');dot(-22,64,7,'#d9b45b');dot(-22,64,3,'#9a4a38')
  path('M-62 -114Q-74 -64 -68 -18Q-56 18 -16 26Q26 24 44 -14Q54 -72 34 -118Q-16 -142 -62 -114Z','#ebc3a2')
  path('M-68 -66Q-78 -44 -70 -26L-54 -22Z','#f2cfb2');path('M-46 -12Q-18 18 28 6Q16 28 -18 26Z','#b88c74');shade(-52,-46,26,'#d88c7444')
  path('M-68 -52L-82 -34L-64 -28','#c7987c',2.4);path('M-58 -68Q-42 -76 -28 -68','#6a5950',2.6);dot(-44,-56,3.4,'#383a40');line(-64,-6,-42,-4,'#a85d56',2.8)
  path('M-46 -112Q18 -134 62 -82Q78 -24 44 12Q18 6 24 -36Q28 -78 -16 -96Z','#cfc9be');path('M-34 -106Q18 -122 50 -78','#ece6da',5)
  path('M-42 -112Q8 -154 64 -116Q52 -96 -26 -98Z','#e6dcc2');path('M-34 -108Q12 -116 56 -108','#8c3d48',5)
 })
 path('M140 86L420 86L680 540L320 540Z','#fff1c81a')
}else{
 const p3=sm(cut2,6),smile=sm(4.15,5.45),push=1+.12*p3
 local(480,270,0,()=>{
  c.scale(push,push);c.translate(-480,-270)
  bg(oilGrad(0,0,0,540,[[0,'#d4c8ac'],[.42,'#e6dcc2'],[.72,'#8fa064'],[1,'#4d5c48']]))
  const dscr=(time-cut2)*80
  for(let i=0;i<6;i++){const bx=((i*230-dscr+1380)%1380)-120;shade(bx,164+sin(i)*34,132,'#46663a88');shade(bx+46,120,86,'#fff2c655');box(bx-32,276,94,112,'#9a4a3844')}
  path('M0 0H960V122Q480 94 0 122Z','#3d3329');box(462,64,36,88,'#9ea6a2',6);box(468,64,12,88,'#eef2ee',3)
  c.save();c.shadowColor='#1c211f88';c.shadowBlur=32;c.shadowOffsetY=16
  box(138,136,684,268,oilGrad(138,136,822,404,[[0,'#f2f5f0'],[.35,'#9ea8a4'],[.65,'#dce2dc'],[1,'#5e6864']]),36);c.restore()
  c.save();c.beginPath();c.roundRect(156,154,648,232,24);c.clip()
  box(156,154,648,232,oilGrad(156,154,804,386,[[0,'#d7cfb8'],[.55,'#9da38e'],[1,'#566052']]))
  for(let k=0;k<4;k++){const rx=180+((k*190+time*45)%760);dot(rx,214,48,'#6a824a66');dot(rx+24,196,34,'#e8deb855')}
  local(324,286,0,()=>{
   path('M-94 114Q-102 24 -88 -54Q0 -96 88 -54Q102 24 94 114Z','#8a583b')
   path('M-84 88Q-40 34 0 28Q42 34 84 88L92 114H-92Z','#6d422a')
   path('M-86 -48Q-64 18 -38 42L-76 58Z','#a8724e44');path('M42 -42Q74 4 68 58L88 64Q96 -12 76 -48Z','#54321e55')
   shade(-36,8,34,'#c78d6248')
   path('M-56 -24Q-32 -33 -12 -22M12 -22Q32 -33 56 -24','#2b1b12',3.6)
   for(const ex of [-34,34]){
    path(`M${ex-17} -8Q${ex} -18 ${ex+17} -8Q${ex} 2 ${ex-17} -8Z`,'#efe5d6')
    dot(ex+2,-8,6.5,'#2c1c12');dot(ex+4,-10,2.2,'#ffffffcc');path(`M${ex-17} -8Q${ex} -18 ${ex+17} -8`,'#3a2417',2.2)
    if(smile>.1){c.save();c.globalAlpha=smile*.8;line(ex+(ex<0?-18:18),-6,ex+(ex<0?-28:28),-11,'#4d2e1c',1.6);line(ex+(ex<0?-18:18),-2,ex+(ex<0?-28:28),2,'#4d2e1c',1.6);c.restore()}
   }
   path('M-5 -10Q-8 20 -15 36Q0 44 15 36Q8 20 5 -10Z','#9b6747')
   path('M-118 -56Q0 -30 118 -56L128 -134H-128Z','#1e2b3d')
   path('M-126 -54Q0 -28 126 -54Q86 -72 0 -64Q-86 -72 -126 -54Z','#11161d')
   path('M-104 -72Q0 -54 104 -72','#d6b45e',4)
  })
  local(642,288,0,()=>{
   path('M-104 118L-80 44Q0 22 80 44L104 118Z','#732e38')
   for(let p=-4;p<=4;p++)dot(p*10,48+Math.abs(p)*1.8,3.8,'#f6efe0')
   box(-19,12,38,40,'#dfba9c',10)
   path('M-56 -72Q-60 -12 -36 22Q0 42 36 22Q60 -12 56 -72Q0 -102 -56 -72Z','#f0cab0')
   path('M20 -60Q54 -16 34 22Q4 38 -12 32Q28 18 36 -22Z','#c49a8477');shade(-26,-8,24,'#e59c8644');shade(24,-8,20,'#e59c8633')
   path('M-64 -54Q-74 -112 0 -116Q74 -112 64 -54Q48 -80 0 -82Q-48 -80 -64 -54Z','#d8d3c8')
   path('M-56 -72Q-16 -102 42 -82','#f3eee2',4.5);path('M-48 -98Q0 -132 50 -98Q22 -84 -48 -98Z','#e6dcc2')
   const bl=smile*5.5
   path(`M-38 ${-38-bl}Q-20 ${-45-bl} -7 ${-36-bl*.5}M7 ${-36-bl*.5}Q20 ${-45-bl} 38 ${-38-bl}`,'#6a5d54',2.4)
   for(const ex of [-22,22]){path(`M${ex-10} -23Q${ex} -29 ${ex+10} -23Q${ex} -17 ${ex-10} -23Z`,'#f7f2ea');dot(ex-1,-23,3.8,'#3a4952');dot(ex+.5,-24.5,1.4,'#ffffff')}
   path('M0 -22L-4 0Q0 5 7 0','#c4967c',1.8)
   const lift=smile*12
   path(`M-19 ${14-lift*.35}Q0 ${12+lift} 19 ${14-lift*.35}`,'#a64d4a',3)
   if(smile>.22){c.save();c.globalAlpha=(smile-.22)*1.25;path(`M-14 ${14-lift*.2}Q0 ${16+lift*.88} 14 ${14-lift*.2}`,'#f7f0e4',2);c.restore()}
  })
  const glX=120+p3*520;path(`M${glX} 154L${glX+96} 154L${glX-42} 386L${glX-138} 386Z`,'#fff7dc28')
  c.restore();path('M178 142H782','#ffffffbb',2.4)
 })
}
rockwellStrokes(91,180,0,0,960,540,'#fff5d618','#3a332614',-.15)
for(let i=0;i<60;i++)line(0,i*9,960,i*9,'#6e56380a',1)
const vig=c.createRadialGradient(480,270,220,480,270,580);vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#291d1258');box(0,0,960,540,vig)
```

### O63 · Dances with Wolves

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const cut1=2.25
const wash=(x,y,rx,ry,col,rim,a=1)=>{
 if(a<=.01)return
 c.save();c.globalAlpha=a;c.translate(x,y);c.beginPath()
 for(let k=0;k<=24;k++){
  const ang=k/24*pi*2,w=.88+.18*sin(ang*3+x*.05)+.1*cos(ang*5+y*.04),px=cos(ang)*rx*w,py=sin(ang)*ry*w
  if(k===0)c.moveTo(px,py);else c.lineTo(px,py)
 }
 c.closePath();c.fillStyle=col;c.fill();c.strokeStyle=rim;c.lineWidth=2.4;c.stroke();c.restore()
}
const pencil=(d,w=1.8,col='#3a363a')=>{c.save();c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.setLineDash([28,3,14,2,36,2]);c.stroke(new Path2D(d));c.restore()}
const drawWolf=(x,y,sc,colorA,step)=>local(x,y,0,()=>{
 c.scale(sc,sc)
 if(colorA>.01){
  c.save();c.globalAlpha=colorA
  path('M-56 4Q-36 -30 22 -24Q52 -20 56 6Q16 20 -56 4Z','#8b8378')
  path('M-54 0Q-84 14 -92 38Q-68 32 -48 12Z','#6e675e')
  path('M42 -16L58 -42L68 -24L90 -18L84 -6L58 0L48 12Z','#968d80')
  path('M-46 -12Q-8 -28 38 -20L58 -40','#f5dfa6cc',3);c.restore()
 }
 const st=sin(step)
 line(-34,6,-40+st*8,48,'#3a363a',4.2);line(-20,8,-24-st*6,48,'#3a363a',3.8)
 line(28,4,34-st*8,32,'#3a363a',4.4);line(34-st*8,32,36-st*10,48,'#faf4e6',5.2)
 line(40,4,48+st*8,32,'#3a363a',4.4);line(48+st*8,32,50+st*10,48,'#faf4e6',5.2)
 pencil('M-56 4Q-36 -30 22 -24Q52 -20 56 6Q16 20 -56 4Z',2.1)
 pencil('M-54 0Q-84 14 -92 38Q-68 32 -48 12',1.9);pencil('M42 -16L58 -42L68 -24L90 -18L84 -6L58 0L48 12',2)
 dot(66,-20,2.4,'#2b2626');for(let h=0;h<9;h++)line(-36+h*10,4,-42+h*10,14,'#3a363a77',1)
})
const drawDunbar=(x,y,sc,colorA,tipAmt)=>local(x,y,0,()=>{
 c.scale(sc,sc)
 if(colorA>.05){c.save();c.globalAlpha=colorA*.45;path('M-28 92Q-120 102 -210 112Q-120 124 24 106Z','#4a3748');c.restore()}
 if(colorA>.01){
  c.save();c.globalAlpha=colorA
  path('M-22 22L-26 92H-6L0 42L6 92H26L22 22Z','#8f7b58')
  path('M-32 -48Q0 -56 32 -48L38 28Q0 36 -38 28Z','#2e3c52')
  path('M-16 -46L0 -28L16 -46Z','#d9a844');dot(0,-70,15,'#d9a984')
  path('M-13 -64Q0 -48 13 -64Q8 -54 0 -54Q-8 -54 -13 -64Z','#5c402c')
  path('M28 -46L36 26','#f7e2a8cc',3.2);c.restore()
 }
 const ax=24+tipAmt*12,ay=-34-tipAmt*46
 line(24,-34,ax+10,ay+18,'#2e3c52',8);line(ax+10,ay+18,16+tipAmt*12,-78-tipAmt*16,'#2e3c52',7)
 local(0,-82,-tipAmt*.24,()=>{
  if(colorA>.01){c.save();c.globalAlpha=colorA;path('M-40 0Q0 -8 40 0Q24 8 -24 8Z','#272429');path('M-20 -2L-16 -24Q0 -30 16 -24L20 -2Z','#322e36');path('M-19 -4Q0 0 19 -4','#e3b852',3.2);c.restore()}
  pencil('M-40 0Q0 -8 40 0Q24 8 -24 8Z',2);pencil('M-20 -2L-16 -24Q0 -30 16 -24L20 -2Z',1.8)
 })
 local(-34,-6,.2,()=>{if(colorA>.01){c.save();c.globalAlpha=colorA;box(-14,-18,24,30,'#6e4328',2);c.restore()};pencil('M-14 -18H10V12H-14Z',1.6)})
 pencil('M-32 -48Q0 -56 32 -48L38 28Q0 36 -38 28Z',2.1);pencil('M-22 22L-26 92H-6L0 42L6 92H26L22 22Z',1.8)
 for(let h=0;h<8;h++)line(-26+h*4,-36,-32+h*4,18,'#3a363a66',1)
})
if(time<cut1){
 const p1=sm(0,cut1),skyW=sm(.38,1.22),landW=sm(.82,1.62),heroW=sm(1.25,2.08),zm=1+.34*p1
 local(480,270,0,()=>{
  c.scale(zm,zm);c.translate(-480-48*p1,-270+12*p1)
  bg('#5b3c25');c.save();c.shadowColor='#1f120888';c.shadowBlur=28;c.shadowOffsetY=12;box(44,24,872,492,'#3f2818',8);c.restore()
  box(58,38,176,464,'#e4d5b4',2);box(236,38,666,464,'#f0e4c8',3)
  const gut=c.createLinearGradient(212,0,264,0);gut.addColorStop(0,'#452d1a00');gut.addColorStop(.5,'#3a231288');gut.addColorStop(1,'#452d1a00');box(212,38,52,464,gut)
  many(12,(j,a,b)=>shade(240+a*640,50+b*430,28+a*42,'#b8925a18'))
  c.save();c.fillStyle='#34221c';c.font='italic 13px "Georgia",serif';c.textAlign='left'
  ;['May 14, 1863','Fort Sedgwick','Dakota Plains','—','The white-footed','wolf returned at','sundown today.','Neither of us','turned to run.'].forEach((ln,i)=>{c.fillText(ln,74,98+i*34);line(72,104+i*34,214,104+i*34,'#9e845c44',.8)})
  c.restore()
  c.save();c.beginPath();c.rect(268,68,602,374);c.clip()
  if(skyW>.01){wash(570,132,330,118,'#9d89a8bb','#7c688a66',skyW);wash(564,204,340,94,'#c88f76cc','#b06f5866',skyW);wash(676,222,82,58,'#f5d89acc','#e3b86855',skyW)}
  if(landW>.01){wash(570,278,340,46,'#7e6478aa','#5e485c55',landW);wash(568,366,348,112,'#debe87dd','#ba904c77',landW);wash(410,418,220,66,'#c49552aa','#8c633055',landW)}
  pencil('M268 268Q420 248 584 264Q736 276 870 256',1.5);pencil('M320 156Q480 144 650 158M540 186Q700 176 830 190',1.1,'#3a363a88')
  for(let g=0;g<48;g++){const gx=280+rand(g*7)*580,gy=310+rand(g*11)*126;line(gx,gy,gx+5,gy-11,'#3a363a77',1)}
  drawDunbar(432,344,.84,heroW,0);drawWolf(692,382,.92,heroW,time*2.2);c.restore()
  c.save();c.fillStyle='#34221c';c.font='italic 15px "Georgia",serif';c.textAlign='left'
  c.fillText('“Two Socks” — approaches within twenty paces',524,468);c.fillText('Fig. II · Evening Light',272,468)
  c.font='italic 12px "Georgia",serif';c.fillText('low sun',762,196);path('M756 196Q726 206 704 218','#34221c',1.2)
  c.fillText('white forepaws',732,424);path('M728 420Q716 416 708 408','#34221c',1.2);c.restore()
 })
}else{
 const p2=sm(cut1,6),tip=sm(4.1,5.35),zm=1+.26*p2
 local(480,270,0,()=>{
  c.scale(zm,zm);c.translate(-480-16*p2,-270+26*p2)
  bg('#f0e4c8');box(-40,-40,1040,316,grad('#9683a6','#e6b88a',316))
  wash(480,74,640,126,'#9a87aa88','#7a668a33',.88);wash(480,158,640,118,'#c88f76aa','#a8695244',.92);wash(480,238,640,94,'#e6b88a99','#c98c5844',.9)
  for(let k=0;k<7;k++){const cx=((k*195+time*14)%1160)-100,cy=78+k*24;wash(cx,cy,135+k*14,14,'#d9938688','#b5675a44',.85);pencil(`M${cx-110} ${cy+4}Q${cx} ${cy-8} ${cx+110} ${cy+2}`,1.1,'#3a363a55')}
  shade(536,246,190,'#f7df9c88');dot(536,246,38,'#fbf0c8')
  path('M-40 278L84 246L212 262L368 238L520 266L694 242L848 256L1000 244V316H-40Z','#7e6478cc')
  pencil('M-40 278L84 246L212 262L368 238L520 266L694 242L848 256L1000 244',1.5,'#3a363a99')
  box(-40,276,1040,300,grad('#debe87','#b58344',300))
  wash(240,356,340,94,'#e3c284bb','#bc8b4255',.85);wash(730,396,320,104,'#c99754aa','#96662c55',.85);wash(480,478,520,96,'#a3723c99','#6e482444',.8)
  for(let b=0;b<11;b++){
   const bx=1040-((time-cut1)*92+b*86)%1180,by=292+sin(b*2.1)*12+Math.abs(sin(time*8+b))*4,bs=.72+rand(b*7)*.34
   local(bx,by,0,()=>{
    c.scale(bs,bs);shade(18,8,22,'#e8c28444');path('M-26 2Q-20 -18 4 -18Q24 -16 26 2Q12 10 -26 2Z','#4a342a');path('M-22 -14Q-4 -20 12 -14','#f5dfa288',2)
    const lp=sin(time*11+b)*7;line(-16,2,-18+lp,16,'#3a2820',3);line(14,2,16-lp,16,'#3a2820',3);pencil('M-26 2Q-20 -18 4 -18Q24 -16 26 2Q12 10 -26 2Z',1.3)
   })
  }
  for(let g=0;g<95;g++){const gx=rand(g*5)*960,gy=326+rand(g*13)*210,sw=sin(time*2.8+gx*.02)*4;line(gx,gy,gx+sw+3,gy-14-rand(g)*14,g%3?'#3a363a66':'#f5dfa688',1.1)}
  drawDunbar(302,388,1.18,1,tip);drawWolf(688-p2*62,422,1.26,1,time*3.8)
  c.save();c.fillStyle='#34221ccc';c.font='italic 14px "Georgia",serif';c.textAlign='left';c.fillText('Dakota Territory · Sundown',46,52);line(46,60,218,60,'#34221c66',1);c.textAlign='right';c.fillText('Two Socks',896,498);c.restore()
 })
}
noise(1800,'#5e462c18');many(28,(j,a,b)=>dot(a*960,b*540,1+rand(j)*1.8,'#7c5b3422'))
```

### O64 · The Silence of the Lambs

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const cut1=2.25
const engraveRect=(x,y,w,h,step,col,ang=0)=>{
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.strokeStyle=col;c.lineWidth=.85
 const diag=Math.hypot(w,h);c.translate(x+w/2,y+h/2);c.rotate(ang)
 for(let p=-diag;p<=diag;p+=step){c.beginPath();c.moveTo(p,-diag);c.lineTo(p,diag);c.stroke()}
 c.restore()
}
const drawHawkmoth=(x,y,sc,flap,tintA)=>local(x,y,0,()=>{
 c.scale(sc,sc)
 c.save();c.globalAlpha=.24;path('M-160 -20Q0 -50 160 -20Q110 80 0 98Q-110 80 -160 -20Z','#3a2a1c');c.restore()
 for(const side of [-1,1])local(0,0,0,()=>{
  c.scale(side,1);local(0,0,flap,()=>{
   const fw='M14 -24Q118 -138 266 -112Q290 -102 272 -58Q226 10 128 28Q58 34 14 14Z'
   path(fw,'#efe3c4')
   if(tintA>.01){c.save();c.globalAlpha=tintA;path(fw,'#5a3a22');path('M32 -22Q120 -106 244 -92Q222 -38 118 8Z','#7d6f8e99');path('M82 -68Q168 -86 246 -70Q206 -36 124 -24Z','#b4431e88');path('M42 -6Q114 -26 196 -14Q148 16 62 18Z','#e6ad2455');c.restore()}
   c.save();c.clip(new Path2D(fw))
   for(let v=0;v<10;v++)line(18,-14+v*3,254,-116+v*17,'#221912bb',1.15)
   for(let k=0;k<36;k++)line(24+k*7,-130,12+k*7,40,'#22191255',.75)
   for(let s=0;s<46;s++)dot(38+rand(s*7)*218,-102+rand(s*11)*116,1.15,'#22191288')
   c.restore();dot(114,-46,8.5,'#efe3c4');ring(114,-46,12.5,'#e6ad24',1.8);path(fw,'#221912',2.2)
   const hw='M14 16Q122 20 184 74Q172 132 92 142Q36 144 12 76Z'
   path(hw,tintA>.01?'#e6ad24':'#efe3c4')
   path('M24 44Q104 42 162 84Q154 96 144 98Q94 64 20 62Z','#382518');path('M26 74Q92 78 144 114Q124 128 84 128Q44 118 22 86Z','#2b1d13')
   c.save();c.clip(new Path2D(hw));for(let v=0;v<7;v++)line(16,24+v*14,174,64+v*12,'#22191288',.95);c.restore();path(hw,'#221912',2)
  })
 })
 path('M-8 -58Q-28 -114 -56 -122M8 -58Q28 -114 56 -122','#221912',2)
 const ab='M-22 10Q-26 96 0 144Q26 96 22 10Z'
 path(ab,'#e6ad24');for(let r=0;r<6;r++)box(-18+r*1.5,24+r*18,36-r*3,7.5,'#2b1e14',2);box(-6,14,12,120,'#7d6f8ecc',4);path(ab,'#221912',2.1)
 path('M-28 -54Q0 -72 28 -54Q34 -12 22 16H-22Q-34 -12 -28 -54Z','#2b1e14')
 path('M-16 -38Q0 -54 16 -38Q18 -20 10 -12L9 -1H-9L-10 -12Q-18 -20 -16 -38Z','#efe3c4')
 dot(-6,-30,4.3,'#221912');dot(6,-30,4.3,'#221912');path('M0 -24L-2.5 -17H2.5Z','#221912')
 for(let t0=-2;t0<=2;t0++)line(t0*3,-10,t0*3,-2,'#221912',1.2)
})
if(time<cut1){
 const zm=1+.18*sm(.95,cut1)
 local(480,270,0,()=>{
  c.scale(zm,zm);c.translate(-480,-270+18*sm(.95,cut1))
  bg('#efe3c4');many(32,(j,a,b)=>shade(a*960,b*540,18+a*34,'#b8996816'))
  c.save();c.strokeStyle='#b89e76';c.lineWidth=4;c.strokeRect(30,22,900,496);c.restore()
  frameBox(42,34,876,472,'#221912',2.1);frameBox(48,40,864,460,'#22191288',.9)
  text('A C H E R O N T I A   S T Y X',480,68,18,'#221912','Georgia',700)
  text('TAB. LXIV',108,68,12,'#5a3a22','Georgia',700);text('SPHINGIDAE',846,68,11,'#5a3a22','Georgia',600)
  local(152,290,0,()=>{
   path('M-16 146Q-4 42 8 -134','#2b1e14',3.2)
   ;[[-24,-78,-.6],[28,-38,.5],[-26,18,-.5],[26,64,.4]].forEach(([lx,ly,lr])=>local(lx,ly,lr,()=>{
    const lf='M0 0Q-26 -24 -18 -56Q0 -72 18 -56Q26 -24 0 0Z';path(lf,'#6e7d4a');line(0,0,0,-58,'#221912',1.2)
    for(let k=1;k<5;k++){line(0,-k*11,-12,-k*11-8,'#22191288',.8);line(0,-k*11,12,-k*11-8,'#22191288',.8)}
    path(lf,'#221912',1.6)
   }))
   ;[[-32,-28],[20,-88],[-14,76]].forEach(([bx,by])=>{dot(bx,by,9,'#b4431e');ring(bx,by,9,'#221912',1.4);dot(bx-3,by-3,2.2,'#efe3c4')})
   text('Fig. 2.',0,164,11,'#221912','Georgia',600)
  })
  local(808,184,0,()=>{
   dot(0,0,54,'#e4d4b0');engraveRect(-54,-54,108,108,4.5,'#22191224',.4);ring(0,0,54,'#221912',1.8);ring(0,0,48,'#22191277',.9)
   path('M-28 -18Q0 -44 28 -18Q32 10 18 22L16 38H-16L-18 22Q-32 10 -28 -18Z','#efe3c4')
   path('M-28 -18Q0 -44 28 -18Q32 10 18 22L16 38H-16L-18 22Q-32 10 -28 -18Z','#221912',2)
   dot(-11,-6,7.5,'#221912');dot(11,-6,7.5,'#221912');path('M0 4L-4 15H4Z','#221912')
   for(let k=-2;k<=2;k++)line(k*5,24,k*5,36,'#221912',1.4);text('Fig. 3.',0,72,11,'#221912','Georgia',600)
  })
  local(808,358,0,()=>{
   const pu='M-18 -56Q0 -72 18 -56Q24 0 12 46L0 68L-12 46Q-24 0 -18 -56Z';path(pu,'#7a4626')
   for(let r=0;r<7;r++)path(`M${-16+r} ${-16+r*10}Q0 ${-10+r*10} ${16-r} ${-16+r*10}`,'#221912',1.4)
   path(pu,'#221912',1.8);text('Fig. 4.',0,84,11,'#221912','Georgia',600)
  })
  drawHawkmoth(480,256,.96,.08*sin(time*4.6)+.06*sin(time*9.2),1)
  text('Fig. 1.',480,428,12,'#221912','Georgia',700);line(120,446,840,446,'#22191266',.9)
  text('Fig. 1. Imago   ·   Fig. 2. Solanum dulcamara   ·   Fig. 3. Thorax aucta   ·   Fig. 4. Pupa',480,472,11.5,'#221912','Georgia',600)
 })
}else{
 const p2=sm(cut1,6),push=1+.58*p2,panX=-160*p2,panY=-18*p2,smile=sm(4.5,5.7)
 local(480,270,0,()=>{
  c.scale(push,push);c.translate(-480+panX,-270+panY)
  bg('#c7ccc9');engraveRect(0,0,960,540,5.2,'#1e242838',0);engraveRect(0,0,960,540,7.5,'#1e242826',.72)
  path('M360 0L680 0L840 540L240 540Z','#e8ece888')
  for(let r=0;r<12;r++){const y=42+r*42;line(260,y,920,y,'#20262a77',1.3);for(let b=0;b<8;b++){const bx=260+b*86+(r%2)*43;line(bx,y,bx,y+42,'#20262a66',1.1)}}
  local(768,186,0,()=>{box(-46,-58,92,116,'#eae2ce',1);frameBox(-46,-58,92,116,'#221912',1.5);path('M-28 42V-6Q0 -42 28 -6V42Z','#221912',1.6);line(0,-42,0,-52,'#221912',1.5);engraveRect(-38,-48,76,96,4,'#22191233',-.4)})
  local(624,274,0,()=>{
   path('M-68 218L-58 56Q-24 38 0 42Q24 38 58 56L70 218Z','#b9c0be')
   path('M-58 56Q-12 44 0 58L-8 218H-68Z','#758085');path('M-22 44L0 68L22 44','#1b2126',2)
   engraveRect(-64,48,58,170,3.2,'#1b212666',.25);engraveRect(6,52,58,166,5.2,'#1b212633',-.2)
   path('M-68 218L-58 56Q0 36 58 56L70 218Z','#1b2126',2)
   path('M-16 14L-18 46L18 46L16 14Z','#cfd4ce');engraveRect(-16,16,32,30,3,'#1b212644',.2)
   const headD='M-36 -58Q-40 -14 -28 14Q-12 34 0 36Q12 34 28 14Q40 -14 36 -58Q24 -80 0 -82Q-24 -80 -36 -58Z'
   path(headD,'#e6e9e4');c.save();c.clip(new Path2D(headD))
   path('M2 -82H44V42H-6Q12 6 2 -82Z','#6c767c99');path('M-34 -32Q-18 -20 -6 -22L-10 -8Q-24 -6 -34 -18Z','#8e969a66')
   engraveRect(0,-80,42,120,2.6,'#191f2488',-.35);engraveRect(12,-80,30,120,3.6,'#191f2466',.35);engraveRect(-36,-10,28,46,3.4,'#191f2444',.4)
   c.restore()
   path('M-38 -52Q-42 -84 -12 -92Q12 -94 38 -82Q44 -64 38 -48Q22 -72 0 -72Q-22 -72 -38 -52Z','#2a3034')
   for(let k=-6;k<=6;k++)line(k*5,-86,k*5.5,-60,'#e4e7e244',1)
   path('M-24 -32Q-14 -37 -5 -31M5 -31Q14 -37 24 -32','#191f24',2.2)
   for(const ex of [-14,14]){path(`M${ex-8} -22Q${ex} -27 ${ex+8} -22Q${ex} -17 ${ex-8} -22Z`,'#f2f4ef');dot(ex,-22,3,'#191f24');dot(ex-1,-23,1,'#ffffff');path(`M${ex-8} -22Q${ex} -27 ${ex+8} -22`,'#191f24',1.6)}
   path('M0 -24L-3 -1Q0 4 6 -1','#191f24',1.5);path('M-22 -6Q-16 8 -14 14M22 -6Q16 8 14 14','#191f2455',1)
   path(`M-15 ${13-smile*2}Q0 ${13+smile*6} 15 ${13-smile*2}`,'#191f24',2.1);path(headD,'#191f24',1.9)
  })
  box(320,18,14,504,'#2b3236');box(886,18,14,504,'#2b3236')
  path('M394 18L442 18L364 522L326 522ZM742 18L768 18L690 522L664 522Z','#ffffff24')
  for(let r=0;r<4;r++)for(let col=0;col<6;col++){const hx=444+col*72,hy=196+r*56;ring(hx,hy,5.5,'#222a2e88',1.4);dot(hx-1.2,hy-1.2,1.6,'#ffffff88')}
  local(248,324,0,()=>{
   path('M-94 216L-78 32Q-12 6 58 28L76 216Z','#252c30');engraveRect(-92,24,166,192,4,'#121618aa',.3)
   path('M-22 -84Q24 -86 34 -42Q40 6 18 28L-36 28Q-46 -42 -22 -84Z','#2d2520')
   path('M24 -64Q44 -42 36 -10Q24 8 8 4L14 -58Z','#d8dcd6');path('M24 -64Q44 -42 36 -10','#191f24',1.8)
   box(18,74,22,28,'#e6ad24',2);frameBox(18,74,22,28,'#221912',1.4);dot(29,88,4,'#5a3a22')
  })
 })
 const mP=sm(3.55,5.85)
 if(mP>.01)drawHawkmoth(790-mP*265,404-mP*62+sin(time*3.2)*7,.52+.16*mP,.14*sin(time*7.5),1)
 c.save();c.strokeStyle='#221912cc';c.lineWidth=2;c.strokeRect(26,20,908,500);c.restore()
}
noise(1600,'#2a201614')
```

### O65 · Unforgiven

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const cut1=2.7
const strokeBand=(seed,cnt,x0,y0,w,h,cols,ang=0,bw=9,bl=46)=>{
 for(let i=0;i<cnt;i++){
  const sx=x0+rand(seed+i*7)*w,sy=y0+rand(seed+i*13)*h,len=bl*(.65+.7*rand(seed+i*19)),wid=bw*(.7+.55*rand(seed+i*23))
  local(sx,sy,ang+(rand(seed+i*29)-.5)*.14,()=>path(`M${-len*.5} 0Q${-len*.2} ${-wid*.55} ${len*.5} ${-wid*.15}Q${len*.2} ${wid*.55} ${-len*.5} ${wid*.2}Z`,cols[i%cols.length]))
 }
}
if(time<cut1){
 const p1=sm(0,cut1),lift=sm(1.65,2.55),zm=1+.44*p1
 local(480,270,0,()=>{
  c.scale(zm,zm);c.translate(-480-48*p1,-270-36*p1)
  bg('#3d131a')
  strokeBand(11,110,-40,-10,1040,120,['#3f141c','#521920','#6b2121','#47161e'],0,16,94)
  strokeBand(23,125,-40,92,1040,118,['#852a20','#a83a22','#c24e24','#91311f'],0,15,88)
  strokeBand(37,135,-40,192,1040,130,['#d96c29','#e88c34','#f2ad48','#cf5c26'],0,14,84)
  shade(548,296,210,'#ffcf6e66');dot(548,296,46,'#ffe8a6');dot(548,296,34,'#fff4cf')
  strokeBand(51,28,390,248,320,86,['#ffdc8266','#f59d3d66','#fff0b844'],0,9,62)
  path('M-40 318Q240 296 520 314Q770 326 1000 304V560H-40Z','#241210')
  strokeBand(67,90,-40,312,1040,238,['#2c1612','#1e0f0e','#381b14','#4f2418'],-.03,13,78)
  strokeBand(79,32,260,316,520,74,['#a6482044','#d9783233'],0,6,54)
  local(148,308,0,()=>{
   box(-52,-38,76,38,'#1a0d0c');path('M-60 -38L-14 -64L32 -38Z','#160b0a');box(10,-62,8,26,'#160b0a')
   line(52,0,60,-84,'#180c0b',2.6);line(72,0,64,-84,'#180c0b',2.6);line(54,-28,70,-28,'#180c0b',1.8);line(56,-56,68,-56,'#180c0b',1.8)
   local(62,-84,time*.9,()=>{for(let b=0;b<8;b++)local(0,0,b*pi/4,()=>box(4,-2,18,4,'#180c0b'))})
  })
  local(688,314,0,()=>{
   path('M-10 10Q-4 -64 -8 -144M-8 -76Q-62 -114 -116 -104M-6 -96Q52 -136 108 -122M-12 -118Q-44 -162 -78 -154M-4 -124Q34 -168 68 -164','#180c0b',9)
   path('M-10 6Q-6 -64 -10 -142','#d46b2866',2.2)
   for(let b=0;b<26;b++)dot(-124+rand(b*7)*248,-182+rand(b*11)*88,8+rand(b)*12,'#190c0c')
  })
  local(548,322,0,()=>{path('M-34 8Q0 -10 34 8Z','#180c0b');box(-3,-42,6,46,'#160a09');box(-16,-30,32,5.5,'#160a09');line(-3,-42,-3,4,'#ffbe5c88',1.4)})
  local(456,348,0,()=>{
   path('M-22 64L-18 -26Q0 -36 18 -26L26 64Q0 70 -22 64Z','#160b0b');path('M17 -26L25 62','#f5a642cc',2.4)
   local(0,-38,-lift*.12,()=>{dot(0,-4,11,'#160b0b');path('M-24 -8Q0 -13 24 -8Q12 -3 -12 -3Z','#140a0a');path('M-11 -10L-9 -22Q0 -25 9 -22L11 -10Z','#140a0a');path('M10 -20L24 -8','#ffca68cc',2)})
   local(6,-6,.85*(1-lift)-.06*lift,()=>{box(-46,-3,94,5.5,'#120909',1);line(-42,-3,46,-3,'#f5b254aa',1.2)})
  })
 })
}else{
 const p2=sm(cut1,6),zm=1+.28*p2,flash=Math.exp(-Math.pow((time-3.35)/.09,2))*.55+Math.exp(-Math.pow((time-5.05)/.08,2))*.45
 local(480,270,0,()=>{
  c.scale(zm,zm);c.translate(-480+26*p2,-270-12*p2)
  bg('#10252b')
  strokeBand(101,130,-40,-10,1040,310,['#142e35','#17333a','#1e4047','#0f2228'],-.06,15,86)
  strokeBand(113,34,40,44,880,148,['#9cc4bc38','#6c969444','#c4e0d828'],-.04,10,74)
  if(flash>.02){c.save();c.globalAlpha=flash;bg('#88b4b8');path('M240 0L212 96L238 118L192 246','#eef8f6',3.2);c.restore()}
  path('M-40 296Q260 278 580 294Q820 304 1000 282V560H-40Z','#191814')
  strokeBand(127,95,-40,296,1040,254,['#1e1c16','#26231b','#141614','#1c2a2c'],-.02,12,76)
  local(684,324,0,()=>{
   box(-162,-176,324,176,'#172022');box(-170,-198,340,26,'#11191b')
   line(-170,-198,170,-198,'#9cc4bc88',3);line(-178,-78,178,-78,'#9cc4bc77',2.6);box(-178,-78,356,12,'#101718')
   for(let p=0;p<6;p++)box(-156+p*62,-68,7,72,'#111718')
   text("GREELEY'S",0,-152,22,'#c7ba9c99','Georgia',700);shade(0,-42,210,'#ffcc6a55')
   for(const wx of [-114,-48,48,114]){box(wx-20,-124,40,38,'#ffcc6a',2);box(wx-16,-120,32,30,'#ffe399',1);line(wx,-124,wx,-86,'#241c14',2.2);line(wx-20,-105,wx+20,-105,'#241c14',2.2)}
   for(const wx of [-108,108]){box(wx-24,-54,48,40,'#ffbe52',2);box(wx-18,-48,36,28,'#ffe08e');line(wx,-54,wx,-14,'#241c14',2.2)}
   box(-24,-54,48,54,'#ffbe52');box(-22,-42,20,34,'#302116');box(2,-42,20,34,'#302116')
   for(let k=0;k<22;k++){const rw=44+rand(k*7)*128;box(-rw/2+sin(time*3+k)*10,12+k*9.5,rw,4.5,k%2?'#ffcc6a44':'#e6963233',2)}
  })
  box(18,176,148,154,'#111c20');box(10,162,164,16,'#0d1519');line(10,162,174,162,'#9cc4bc66',2.2);box(58,246,32,34,'#d99c4266')
  local(246+p2*192,376+sin(time*5.2)*2.6,0,()=>{
   c.scale(1.12,1.12);path('M-76 62Q0 50 86 64Q26 80 -64 76Z','#0b0f10aa')
   const st=sin(time*5.2)
   line(-44,10,-52+st*12,62,'#241a14',8);line(-26,12,-24-st*10,62,'#1c1410',7);line(32,8,40-st*12,62,'#241a14',8);line(48,8,56+st*10,62,'#1c1410',7)
   path('M-64 12Q-52 -26 24 -22Q62 -18 68 8Q24 26 -64 12Z','#38251a');path('M-62 -2Q-88 18 -84 50Q-68 38 -56 12Z','#1d1410')
   path('M36 -18Q62 -64 88 -74L108 -46L96 -36L72 -42L56 0Z','#38251a')
   path('M-56 -16Q0 -26 42 -20L76 -66','#9cc4bccc',3);path('M88 -72L108 -46L96 -36','#ffcc6add',3)
   path('M-24 22L-18 -56Q2 -66 24 -54L34 26Q4 36 -24 22Z','#1c2428');path('M-18 -54L-24 18','#9cc4bccc',3);path('M22 -54L32 22','#ffcc6add',3.2)
   dot(2,-72,11,'#382a20');path('M-30 -78Q2 -86 34 -78Q14 -72 -14 -72Z','#14191c');path('M-14 -80L-11 -96Q2 -100 15 -96L18 -80Z','#14191c');line(-28,-78,32,-78,'#c4e4dcdd',2.6)
   for(let d=0;d<3;d++){const dy=(time*90+d*28)%42;line(24-d*6,-76+dy,23-d*6,-69+dy,'#d6f0ecee',1.4)}
   line(-12,-24,52,-42,'#141616',4.5);line(-12,-25,52,-43,'#ffda88cc',1.6)
  })
  c.save();c.lineWidth=1.15
  for(let r=0;r<210;r++){
   const rx=((rand(r*3)*1120-time*140+2240)%1120)-80,ry=((rand(r*7+17)*620+time*520)%620)-40
   c.strokeStyle=rx>500&&ry>180?'#ffe29a66':'#9cc4bc66';c.beginPath();c.moveTo(rx,ry);c.lineTo(rx-9,ry+28);c.stroke()
  }
  c.restore();strokeBand(149,54,0,0,960,540,['#9cc4bc14','#ffcc6a12','#0c1a1e1c'],-.1,8,34)
 })
}
for(let i=0;i<54;i++)line(0,i*10,960,i*10,'#ffffff08',1)
box(0,0,960,26,'#090a0c');box(0,514,960,26,'#090a0c')
```

### O66 · Schindler's List

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const cut1=2.1,cut2=4.72,fr=Math.floor(time*30),flicker=1+(rand(fr*17+3)-.5)*.06
const bwGrad=(y0,y1,a,b)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g}
const drawWalker=(x,y,sc,coat,hat,gait,bag=false,dir=1)=>{
 const st=sin(time*3.9+gait)
 local(x,y-Math.abs(st)*2.2,0,()=>{
  c.scale(sc*dir,sc);dot(0,3,16,'#11111155')
  line(-5,-24,-8+st*9,2,'#191919',5.5);line(5,-24,8-st*9,2,'#151515',5.5)
  path('M-18 -20L-15 -84Q0 -92 15 -84L18 -20Q0 -15 -18 -20Z',coat)
  path('M-15 -84Q-4 -76 6 -84','#a8a8a855',1.8);dot(0,-99,10.5,'#b8b8b8')
  if(hat===1){path('M-17 -104Q0 -116 17 -104Q8 -100 -8 -100Z','#1c1c1c');path('M-11 -106L-9 -117Q0 -120 9 -117L11 -106Z','#232323')}
  else if(hat===2)path('M-13 -100Q0 -114 13 -100L14 -92Q0 -95 -14 -92Z','#3a3a3a')
  else path('M-12 -102Q0 -116 12 -102L11 -93H-11Z','#282828')
  if(bag){box(12,-34,18,22,'#262626',2);line(16,-34,26,-34,'#141414',2)}
 })
}
const drawRedGirl=(x,y,sc)=>{
 const st=sin(time*4.3)
 local(x,y-Math.abs(st)*2.4,0,()=>{
  c.scale(sc,sc);dot(0,4,20,'#11111166')
  line(-5,-24,-7+st*8,3,'#1a1a1a',5.5);line(5,-24,7-st*8,3,'#141414',5.5)
  path('M-19 -22L-13 -68Q0 -74 13 -68L20 -22Q0 -16 -19 -22Z','#bc241e')
  path('M-12 -67Q-4 -48 -8 -20L-18 -22Z','#8f1814');path('M4 -67Q12 -48 16 -22L8 -20Z','#d43a32')
  line(-15,-45,16,-45,'#7d1410',3.2)
  dot(-4,-54,2,'#5e100d');dot(4,-54,2,'#5e100d');dot(-4,-36,2,'#5e100d');dot(4,-36,2,'#5e100d')
  path('M-10 -68L0 -57L10 -68Z','#dedede');dot(-14,-44,3.5,'#c8c8c8');dot(14,-44,3.5,'#c8c8c8')
  dot(0,-80,10.5,'#d0d0d0');path('M-12 -82Q0 -96 12 -82L13 -71Q6 -75 0 -75Q-6 -75 -13 -71Z','#2b2b2b')
 })
}
if(time<cut1){
 const p1=sm(0,cut1),zm=1+.28*p1
 local(480,270,0,()=>{
  c.scale(zm,zm);c.translate(-480-42*p1,-270-22*p1)
  bg(bwGrad(0,220,'#b8b8b8','#e2e2e2'));shade(580,112,260,'#f2f2f266')
  path('M0 176L140 148L240 162L360 132L440 166L610 128L760 158L960 138V240H0Z','#6e6e6e')
  for(let i=0;i<7;i++){
   const bx=160+i*122,by=164+i*14
   box(bx,by,114,190,i%2?'#424242':'#525252');box(bx-4,by-10,122,12,'#262626')
   for(let r=0;r<4;r++)for(let col=0;col<3;col++)box(bx+12+col*32,by+18+r*36,18,24,'#1c1c1c')
  }
  path('M220 282L960 364V540H140Z',bwGrad(280,540,'#8c8c8c','#4a4a4a'))
  for(let k=0;k<34;k++){
   const prog=(k*37+time*18)%720,px=248+prog,py=304+prog*.17+(rand(k*7)-.5)*58
   drawWalker(px,py,.28+(py-290)/460*.26,k%3===0?'#222222':k%3===1?'#3b3b3b':'#545454',k%3,k*1.1,k%4===0,1)
  }
  const gx=512+p1*138,gy=394+p1*22
  shade(gx,gy-12,24,'#c2252028');drawRedGirl(gx,gy,.42)
  box(0,260,960,120,bwGrad(260,380,'#dedede33','#dedede00'))
  path('M-40 318Q168 334 294 468L340 560H-40Z','#1c1c1c')
  local(164,344,0,()=>{
   path('M-74 28Q-64 -26 24 -22Q68 -16 74 14Q26 36 -74 28Z','#181818')
   line(-54,24,-60,94,'#141414',12);line(42,18,48,94,'#141414',11)
   path('M36 -18Q64 -68 92 -78L114 -48L102 -36L74 -42L58 4Z','#161616')
   path('M-22 18L-16 -64Q6 -74 26 -62L32 22Z','#2a2a2a');dot(6,-80,12,'#8c8c8c')
   path('M-18 -86Q6 -94 30 -86Q14 -81 -4 -81Z','#383838');path('M-10 -88L-7 -104Q6 -108 19 -104L22 -88Z','#444444');line(18,-42,88,-48,'#111111',2.2)
  })
  c.save();c.globalAlpha=.72
  path('M-20 44Q120 72 248 124M94 68Q164 38 228 24M148 92Q194 128 242 152','#151515',7)
  path('M780 -10Q730 56 672 104M726 54Q684 44 642 64','#181818',6);c.restore()
 })
}else if(time<cut2){
 const p2=sm(cut1,cut2),tr=(time-cut1)*92
 bg(bwGrad(0,220,'#b6b6b6','#e8e8e8'));shade(480,96,310,'#f4f4f466')
 for(let i=0;i<7;i++){
  const bx=((i*218-tr*.45+1526)%1526)-220,bh=286+(i%3)*26,by=326-bh
  box(bx,by,212,bh+34,i%2?'#4c4c4c':'#5d5d5d');box(bx,by,212,18,'#2c2c2c');box(bx,by+152,212,10,'#363636')
  for(let col=0;col<3;col++){
   const wx=bx+24+col*62;box(wx,by+44,36,64,'#1b1b1b');frameBox(wx,by+44,36,64,'#88888866',1.5);line(wx+18,by+44,wx+18,by+108,'#7a7a7a66',1.2)
   box(wx-4,by+184,44,124,'#222222');path(`M${wx-4} ${by+196}Q${wx+18} ${by+166} ${wx+40} ${by+196}Z`,'#222222')
  }
 }
 box(0,322,960,218,bwGrad(322,540,'#6e6e6e','#2b2b2b'))
 for(let c0=0;c0<110;c0++){const cy=330+rand(c0*7)*202,cx=((rand(c0*3)*1160-tr*.85+2320)%1160)-100;box(cx,cy,14+((cy-322)/218)*34,2.8,c0%2?'#dadada26':'#11111148')}
 for(let i=0;i<14;i++)drawWalker(((i*96-tr*1.12+1344)%1344)-120,368+(i%3)*12,.82+rand(i*5)*.16,i%3===0?'#262626':i%3===1?'#3c3c3c':'#525252',i%3,i*1.3,i%4===0,-1)
 shade(480,356,380,'#e4e4e426')
 const girlX=356+p2*188;shade(girlX,396,62,'#c4221c1e');drawRedGirl(girlX,444,1.34)
 for(let i=0;i<4;i++){const fx=((i*340-tr*1.65+1360)%1360)-160;if(Math.abs(fx-girlX)>118)drawWalker(fx,496,1.26,i%2?'#1b1b1b':'#292929',i%2,i*2.1,false,-1)}
 const passX=1120-((time-cut1)*440)%1680
 if(passX>-200&&passX<1120&&Math.abs(passX-girlX)>140){c.save();c.globalAlpha=.72;box(passX,96,144,450,'#131313',24);c.restore()}
}else{
 const p3=sm(cut2,6),warm=sm(5.05,5.88),zm=1+.18*p3
 local(480,270,0,()=>{
  c.scale(zm,zm);c.translate(-480,-270);bg('#0f0f0f')
  const haloR=180+warm*46
  if(warm<.99){c.save();c.globalAlpha=(1-warm)*.36;shade(480,224,haloR,'#e0e0e0');c.restore()}
  if(warm>.01){c.save();c.globalAlpha=warm*.48;shade(480,224,haloR,'#f29b38');c.restore()}
  box(0,446,960,94,bwGrad(446,540,'#1f1f1f','#0c0c0c'))
  for(const [cx,h,ph] of [[412,188,0],[548,176,1.7]]){
   path(`M${cx-36} 454Q${cx} 436 ${cx+36} 454Z`,'#4a4a4a');box(cx-7,384,14,64,'#666666',3);box(cx-20,374,40,12,'#828282',4)
   box(cx-12,374-h,24,h,'#d8d8d8',3)
   path(`M${cx-12} ${374-h}Q${cx} ${382-h} ${cx+12} ${374-h}V${392-h}Q${cx+4} ${396-h} ${cx+2} ${384-h}Q${cx-4} ${398-h} ${cx-12} ${388-h}Z`,'#ededed')
   if(warm>.02){c.save();c.globalAlpha=warm*.55;box(cx-12,374-h,24,28,'#ffcb7a',3);c.restore()}
   const fy=374-h-14
   c.save();c.globalAlpha=.28;path(`M${cx} ${fy-34}Q${cx-14+sin(time*2+ph)*8} ${fy-68} ${cx+10+cos(time*1.7+ph)*10} ${fy-112}`,'#c8c8c8',3.5);c.restore()
   const flH=34+sin(time*9+ph)*3.5,flSw=sin(time*6+ph)*2.5
   const outerPath=`M${cx} ${fy+6}Q${cx-13} ${fy-10} ${cx+flSw} ${fy-flH}Q${cx+13} ${fy-10} ${cx} ${fy+6}Z`
   const innerPath=`M${cx} ${fy+2}Q${cx-6} ${fy-8} ${cx+flSw*.6} ${fy-flH*.65}Q${cx+6} ${fy-8} ${cx} ${fy+2}Z`
   c.save();c.globalAlpha=1-warm*.85;path(outerPath,'#dcdcdc');path(innerPath,'#f7f7f7');c.restore()
   if(warm>.01){c.save();c.globalAlpha=warm;shade(cx,fy-14,56,'#f08e2c55');path(outerPath,'#f08a24');path(innerPath,'#fff2bd');c.restore()}
   line(cx,374-h,cx,fy+2,'#141414',2)
  }
 })
}
if(flicker!==1)box(0,0,960,540,flicker>1?`rgba(255,255,255,${(flicker-1)*.35})`:`rgba(0,0,0,${(1-flicker)*.45})`)
for(let g=0;g<2400;g++)box(rand(g*3+fr*13)*960,rand(g*7+fr*19)*540,1.8,1.5,g%2?'#0e0e0e38':'#efefef2e')
if(fr%7===0)dot(rand(fr*31)*960,rand(fr*47)*540,1.6,'#efefef88')
const vig=c.createRadialGradient(480,270,190,480,270,565);vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#0c0c0ccc')
box(0,0,960,540,vig);box(0,0,960,24,'#080808');box(0,516,960,24,'#080808')
```

### O67 · Forrest Gump

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const popCard=(x,y,fold,drawFn)=>{
 const f=clamp(fold);if(f<.02)return
 c.save();c.translate(x,y)
 c.save();c.globalAlpha=.26*f;c.transform(1,0,.48,.34,0,0);drawFn('#24180f',true);c.restore()
 line(-48,0,48,0,'#9e907a88',1.4);c.scale(1,Math.max(.04,f))
 c.save();c.translate(4.5,-2.5);drawFn('#9a968e',true);c.restore()
 c.save();c.translate(2,-1.2);drawFn('#fffef9',true);c.restore()
 drawFn(null,false);c.restore()
}
const turn1=sm(2.35,3.05),turn2=sm(4.88,5.38)
const open1=sm(0,.85)*(1-sm(2.35,2.85)),open2=sm(2.75,3.35)*(1-sm(4.88,5.28)),open3=sm(5.15,5.68)
const camZ=1.04+.12*sm(.6,2.1)-.12*sm(2.2,2.8)+.14*sm(3.1,4.6)-.08*sm(4.8,5.4)
const camY=12*sm(.6,2.1)-10*sm(2.2,2.8)+14*sm(3.1,4.6)
local(480,270,0,()=>{
 c.scale(camZ,camZ);c.translate(-480,-270+camY)
 bg(grad('#d8c6aa','#8a5c38',240));shade(140,64,300,'#fff6dc66')
 box(-80,148,1120,440,grad('#7a4824','#4a2912',440))
 for(let g=0;g<32;g++){const gy=158+g*13;path(`M-80 ${gy}Q320 ${gy+sin(g*1.3)*6} 1040 ${gy+cos(g)*5}`,g%2?'#522e1538':'#9c643828',2+rand(g)*2)}
 shade(260,210,360,'#ffecc428')
 local(842,462,.22,()=>{
  c.save();c.shadowColor='#1c0e06aa';c.shadowBlur=18;c.shadowOffsetY=10;box(-44,-26,88,52,'#f6eedb',4);c.restore()
  frameBox(-44,-26,88,52,'#c7b89c',1.5);box(-44,-6,88,12,'#ba322a');box(-6,-26,12,52,'#ba322a')
  dot(0,0,7,'#d94238');dot(-8,-4,5,'#ba322a');dot(8,-4,5,'#ba322a')
 })
 local(480,356,0,()=>{
  c.save();c.shadowColor='#1a0d05bb';c.shadowBlur=34;c.shadowOffsetY=16;path('M-344 -28L344 -28L416 144L-416 144Z','#5e564c');c.restore()
  path('M-340 -32L340 -32L408 136L-408 136Z','#b8b0a0');path('M-336 -36L336 -36L400 128L-400 128Z','#ece4d2')
  path('M-332 -40L332 -40L392 120L-392 120Z',time<2.7?'#d9cfb4':time<5.12?'#d9a06a':'#568294')
  const spG=c.createLinearGradient(-34,0,34,0);spG.addColorStop(0,'#2b221800');spG.addColorStop(.5,'#2b221844');spG.addColorStop(1,'#2b221800')
  box(-34,-40,68,160,spG);line(0,-40,0,120,'#7a6e5c',1.8)
  c.save()
  path('M-336 -40L-318 -278L318 -278L336 -40Z','#9e988c');path('M-332 -40L-314 -274L314 -274L332 -40Z','#f7f2e6')
  c.beginPath();c.moveTo(-328,-42);c.lineTo(-310,-270);c.lineTo(310,-270);c.lineTo(328,-42);c.closePath();c.clip()
  if(time<2.7){
   box(-340,-274,680,236,grad('#8cc0df','#f2e4c2',220))
   for(const [cx,cy,cr] of [[-184,-210,36],[-126,-218,44],[144,-204,48],[204,-198,38]])dot(cx,cy,cr,'#ffffffcc')
   path('M-330 -40Q-180 -116 -40 -76Q120 -128 330 -64V-40Z','#7e9968')
  }else if(time<5.12){
   box(-340,-274,680,236,grad('#4d96cf','#c9e2f2',220))
   for(const [cx,cy,cr] of [[-216,-196,42],[-166,-208,52],[-112,-194,38],[108,-204,46],[168,-214,56],[224,-196,40],[-18,-182,36]])dot(cx,cy,cr,'#fdfbf4ee')
   path('M-330 -40L-268 -96H-196L-172 -62L-88 -54L-62 -102H18L44 -64L154 -72L194 -112H264L296 -58L330 -40Z','#c97c4a')
  }else{
   box(-340,-274,680,236,grad('#23384d','#5c7c94',220))
   for(const [cx,cy,cr] of [[-190,-206,56],[-74,-218,64],[86,-212,62],[204,-202,54]])dot(cx,cy,cr,'#354d63cc')
   path('M112 -268L72 -184L108 -178L56 -96L122 -164L92 -170L138 -258Z','#fce274')
  }
  line(0,-272,0,-40,'#52463a55',1.8);c.restore()
  if(open1>.02){
   path('M-360 54H360L378 96H-378Z','#c8bea4')
   popCard(-178,-18,open1,(sil,isSil)=>{path('M-112 0Q-108 -148 -14 -168Q84 -176 108 -74Q122 -24 96 0Z',isSil?sil:'#5f7e50');if(!isSil){path('M-20 0L-12 -96L-54 -128M-6 -84L44 -116M0 0L14 -88','#543a26',6);for(let m=0;m<8;m++)path(`M${-76+m*22} -98Q${-72+m*22} -56 ${-78+m*22} -28`,'#9db086',2.8)}})
   popCard(196,-14,open1,(sil,isSil)=>{box(-74,-128,148,128,isSil?sil:'#d9c8aa',2);if(!isSil){path('M-82 -128L0 -164L82 -128Z','#8f4b38');for(let c0=0;c0<3;c0++)box(-54+c0*44,-104,22,36,'#526c75');box(64,-146,5,146,'#4d4b46');box(46,-146,42,26,'#c99342',3);text('BUS',67,-129,11,'#1e1a16','Helvetica Neue',800)}})
   popCard(-6,66,open1,(sil,isSil)=>{path('M-136 0V-14H-122V-78H122V-14H136V0H116V-20H-116V0Z',isSil?sil:'#cfc7b4');if(!isSil){for(let s=0;s<4;s++)box(-118,-74+s*14,236,9,'#ebe4d4',2);box(-102,-14,54,36,'#73462a',3);box(-96,-8,42,24,'#8c5838',2);box(-82,-20,16,7,'#4d2e1b',2);box(-18,-96,42,58,'#e8e0cc',6);dot(3,-114,15,'#e8be9c');path('M-12 -118Q3 -134 18 -118Z','#5c402c');box(-10,-54,36,16,'#f7f0e2',2);line(-10,-46,26,-46,'#ba322a',2.6);line(8,-54,8,-38,'#ba322a',2.6)}})
  }
  if(open2>.02){
   path('M-22 -40H22L96 120H-96Z','#464446');line(-22,-40,-96,120,'#f2e8d4aa',2);line(22,-40,96,120,'#f2e8d4aa',2)
   for(let d=0;d<7;d++){const t0=d/7,t1=(d+.45)/7;line(0,-36+t0*152,0,-36+t1*152,'#f2cf66',2.2+t0*2.6)}
   popCard(-206,-16,open2,(sil,isSil)=>{path('M-108 0L-96 -86L-68 -94L-60 -154H24L36 -96L86 -72L108 0Z',isSil?sil:'#c76838');if(!isSil){path('M-60 -154H-18L-8 -94H-68Z','#e08852');path('M-108 0L-96 -86L-18 -64L34 -78L108 0Z','#a84f29');for(let h=0;h<9;h++)line(-88+h*18,-20,-74+h*18,-68,'#6e2e1644',1.4)}})
   popCard(212,-14,open2,(sil,isSil)=>{path('M-104 0L-82 -68L-34 -78L-26 -166H44L54 -84L76 -116H94L106 0Z',isSil?sil:'#c96d3b');if(!isSil){path('M-26 -166H14L20 -82L-34 -78Z','#e39058');path('M-104 0L-82 -68L18 -56L106 0Z','#a14b26');for(let h=0;h<8;h++)line(-76+h*20,-16,-62+h*20,-64,'#6e2e1644',1.4)}})
   popCard(-148,54,open2,(sil,isSil)=>{path('M-56 0Q-48 -42 -12 -46Q28 -48 54 0Z',isSil?sil:'#c47846');if(!isSil){dot(-18,-18,16,'#6e8254');dot(16,-14,14,'#586e44')}})
   popCard(156,58,open2,(sil,isSil)=>{path('M-54 0Q-34 -48 16 -44Q48 -40 56 0Z',isSil?sil:'#be7242');if(!isSil){dot(-10,-16,15,'#6a7e50');dot(22,-18,13,'#849664')}})
   const runBounce=Math.abs(sin(time*8.5))*4.5,runAdv=sm(3.15,4.75)*18
   popCard(0,68+runAdv,open2,(sil,isSil)=>{
    path('M-74 0L-66 -66Q-42 -84 -24 -64L-18 -96Q0 -114 18 -96L26 -66Q48 -82 68 -64L74 0Z',isSil?sil:'#e0c49a')
    if(!isSil){
     for(const [rx,col] of [[-46,'#526c84'],[46,'#7a5442']]){box(rx-12,-48,24,32,col,4);dot(rx,-60,10,'#e0b48e');path(`M${rx-10} -58Q${rx} -46 ${rx+10} -58Z`,'#523828');line(rx-5,-16,rx-10,0,'#3b424c',4);line(rx+5,-16,rx+10,0,'#3b424c',4)}
     local(0,-runBounce,0,()=>{line(-8,-24,-12+sin(time*8.5)*6,0,'#e0b48e',5);line(8,-24,12-sin(time*8.5)*6,0,'#e0b48e',5);box(-14,-34,28,16,'#b8342a',3);box(-16,-72,32,40,'#e3b848',5);dot(0,-84,12,'#e8bc96');path('M-11 -82Q0 -64 11 -82Z','#593c28');path('M-13 -90Q0 -104 13 -90L18 -88H-13Z','#c92d24')})
    }
   })
  }
  if(open3>.02){
   popCard(0,-12,open3,(sil,isSil)=>{path('M-264 0Q-196 -52 -128 -20Q-60 -62 0 -22Q72 -64 148 -24Q208 -54 264 0Z',isSil?sil:'#3c687e');if(!isSil)path('M-248 -22Q-184 -44 -124 -16Q-58 -52 2 -18Q74 -54 146 -20Q206 -44 252 -16','#e8f0f2aa',3.5)})
   popCard(0,32,open3,(sil,isSil)=>{path('M-108 0L-124 -44H124L98 0Z',isSil?sil:'#ece5d8');path('M-54 -44V-104H34V-44Z',isSil?sil:'#2e546e');path('M-8 -104V-166M-8 -144L94 -62M-8 -144L-94 -66',isSil?sil:'#4a3c2e',4.5);if(!isSil){box(-112,-44,224,9,'#ba342a');box(-42,-92,62,26,'#e8e0cf',2);dot(-10,-78,8,'#e8bc96');path('M-18 -82Q-10 -92 -2 -82Z','#c92d24');text('JENNY',0,-18,16,'#1e2428','Georgia',800)}})
   popCard(0,78,open3,(sil,isSil)=>{path('M-292 0Q-210 -46 -112 -14Q-24 -52 68 -16Q174 -48 292 0Z',isSil?sil:'#274c60');if(!isSil)path('M-276 -18Q-198 -38 -110 -12Q-24 -44 68 -12Q172 -42 278 -14','#f5f8faaa',3)})
  }
  for(const pt of [turn1,turn2]){
   if(pt>.01&&pt<.99){
    const ang=pt*pi,tipX=cos(ang)*364,liftY=-sin(ang)*92
    c.save();c.globalAlpha=.32*sin(ang);path(`M0 -40L${tipX*.7} -40L${tipX*.75} 120L0 120Z`,'#1f140c');c.restore()
    const d=`M0 -40Q${tipX*.5} ${-44+liftY} ${tipX} ${-38+liftY*.4}L${tipX*1.08} ${118+liftY*.35}Q${tipX*.54} ${124+liftY} 0 120Z`
    path(d,pt<.5?'#f4ede0':'#e6ddcb');path(d,'#9c9282',2)
   }
  }
 })
 const fA=time<2.6?1:time>3.4&&time<5.0?sm(3.4,3.85)*(1-sm(4.7,5.0)):0
 if(fA>.01){
  const fT=time<2.6?sm(0,2.35):sm(3.4,4.95)
  const fx=time<2.6?160+fT*310+sin(time*3.2)*38:220+fT*520+sin(time*2.8)*34
  const fy=time<2.6?68+fT*308+cos(time*2.4)*18:106+fT*118+sin(time*2.2)*24
  c.save();c.globalAlpha=fA
  local(fx,fy,-.38+.28*sin(time*2.6),()=>{
   c.save();c.shadowColor='#2b1b0e66';c.shadowBlur=12;c.shadowOffsetY=14;path('M-44 4Q-10 -24 46 -4Q14 18 -44 4Z','#fffef9');c.restore()
   line(-48,6,44,-4,'#cbbda2',1.8);for(let b=0;b<8;b++)line(-26+b*8.5,2-b*.6,-18+b*8.5,-9-b*.4,'#dfd5c2',1)
  });c.restore()
 }
})
noise(1300,'#fff8e612')
```

### O68 · Braveheart

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const goldLeaf=(x,y,w,h,swOffset=0)=>{
 const sw=((time*.24+swOffset)%1.4)-.2,g=c.createLinearGradient(x,y,x+w,y+h)
 g.addColorStop(0,'#9e7020');g.addColorStop(clamp(sw-.16),'#c89634');g.addColorStop(clamp(sw),'#fff0b5');g.addColorStop(clamp(sw+.14),'#d4a23c');g.addColorStop(1,'#875c18');return g
}
const punchedGold=(x,y,w,h,step=18)=>{
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 for(let gy=y+10;gy<y+h;gy+=step)for(let gx=x+10;gx<x+w;gx+=step){dot(gx,gy,1.5,'#754d1266');for(let k=0;k<6;k++)dot(gx+cos(k*pi/3)*4.5,gy+sin(k*pi/3)*4.5,.95,'#6b451055')}
 c.restore()
}
const celticBand=(x,y,len,horiz=true)=>{
 c.save();c.translate(x,y);if(!horiz)c.rotate(pi/2)
 box(0,-10,len,20,'#27469a');line(0,-10,len,-10,'#2a1a10',1.6);line(0,10,len,10,'#2a1a10',1.6)
 const seg=24,n=Math.floor(len/seg)
 for(let i=0;i<n;i++){
  const sx=i*seg
  path(`M${sx} -6Q${sx+seg*.5} 12 ${sx+seg} -6`,'#ecdfb8',4.5);path(`M${sx} -6Q${sx+seg*.5} 12 ${sx+seg} -6`,'#2a1a10',1.1)
  path(`M${sx} 6Q${sx+seg*.5} -12 ${sx+seg} 6`,'#c43a20',4.5);path(`M${sx} 6Q${sx+seg*.5} -12 ${sx+seg} 6`,'#2a1a10',1.1)
 }
 c.restore()
}
const toFull=sm(1.55,2.45),toMini=sm(3.55,4.55)
const camScale=2.35*(1-toFull)+1.02*(toFull-toMini)+1.48*toMini
const camTx=198*(1-toFull)+480*(toFull-toMini)+616*toMini,camTy=178*(1-toFull)+270*(toFull-toMini)+312*toMini
local(480,270,0,()=>{
 c.scale(camScale,camScale);c.translate(-camTx,-camTy)
 bg('#ecdcb4');shade(180,110,360,'#fff2cc44');shade(780,440,340,'#b5935c30')
 celticBand(44,32,872,true);celticBand(44,508,872,true);celticBand(44,32,476,false);celticBand(916,32,476,false)
 frameBox(56,44,848,452,'#c43a20',2.8);frameBox(62,50,836,440,'#2a1a10',1.2)
 for(const [cx,cy] of [[44,32],[916,32],[44,508],[916,508]]){dot(cx,cy,20,goldLeaf(cx-20,cy-20,40,40,.2));ring(cx,cy,20,'#2a1a10',1.8);ring(cx,cy,12,'#27469a',3);dot(cx,cy,5,'#c43a20')}
 for(let i=0;i<10;i++){const ix=112+i*82;path(`M${ix} 48Q${ix+14} 62 ${ix+28} 54`,'#2a1a10',1.1);dot(ix+28,54,4.5,i%2?'#2f6341':goldLeaf(ix+20,48,14,14,i*.08))}
 local(82,76,0,()=>{
  box(0,0,226,204,'#27469a',4);frameBox(0,0,226,204,'#2a1a10',2.2)
  box(10,10,206,184,goldLeaf(10,10,206,184,0),2);punchedGold(10,10,206,184,18);frameBox(10,10,206,184,'#2a1a10',1.6)
  local(136,118,0,()=>{
   dot(0,0,58,'#27469a');ring(0,0,58,'#2a1a10',2)
   path('M-44 50L-34 12Q0 2 34 12L44 50Z','#5e3e28');path('M-26 10L24 50L38 42L-10 4Z','#c43a20');path('M-22 14L26 48','#2f6341',4)
   path('M-34 -18Q-38 24 -18 28L-12 -18ZM34 -18Q38 24 18 28L12 -18Z','#54341e')
   path('M-24 -28Q-26 8 0 18Q26 8 24 -28Q0 -44 -24 -28Z','#f0d4b0');path('M0 -34Q22 -30 24 -8Q20 12 0 16Z','#27469a')
   path('M-24 -28Q-26 8 0 18Q26 8 24 -28Q0 -44 -24 -28Z','#2a1a10',1.8);dot(-9,-10,2.5,'#2a1a10');dot(9,-10,2.5,'#2a1a10');line(-7,4,7,4,'#2a1a10',1.6)
  })
  path('M28 176V26H188V52H68V92H148V116H68V176Z','#c43a20');path('M28 176V26H188V52H68V92H148V116H68V176Z','#2a1a10',2.2);path('M36 168V34H178','#f2e2b888',2.2)
 })
 local(334,76,0,()=>{
  box(0,0,542,74,goldLeaf(0,0,542,74,.35),3);punchedGold(0,0,542,74,20);frameBox(0,0,542,74,'#2a1a10',2)
  box(16,14,52,46,'#27469a',2);line(16,14,68,60,'#f6eedb',6);line(68,14,16,60,'#f6eedb',6);frameBox(16,14,52,46,'#2a1a10',1.6)
  box(474,14,52,46,'#e8b842',2);dot(500,37,13,'#c43a20');frameBox(474,14,52,46,'#2a1a10',1.6)
  c.save();c.fillStyle='#2a1a10';c.font='700 44px "Georgia",serif';c.textAlign='center';c.fillText('R E E D O M',272,53);c.fillStyle='#c43a20';c.fillText('R E E D O M',270,51);c.restore()
 })
 local(82,294,0,()=>{
  box(0,0,226,184,'#f2e4c288',2);frameBox(0,0,226,184,'#2a1a1044',1)
  ;['In anno Domini','MCCXCVII ad pontem','de Stirling viri','Scotiae steterunt','contra tyrannos','pro libertate sua','et terra patrum.'].forEach((ln,i)=>{
   const ly=24+i*22;c.save();c.fillStyle=i===0?'#c43a20':'#2a1a10';c.font='700 13.5px "Georgia",serif';c.textAlign='left';c.fillText(ln,12,ly);c.restore()
   if(i%2===1){box(156,ly-9,58,8,i%4===1?'#27469a':'#c43a20',2);for(let d=0;d<4;d++)dot(164+d*13,ly-5,1.8,'#f7e29c')}
  })
 })
 const charge=sm(2.4,5.4),swordLift=sm(3.6,4.55),scrollUnfurl=sm(3.85,4.55)
 local(606,320,0,()=>{
  box(-272,-154,544,316,'#27469a',4);frameBox(-272,-154,544,316,'#2a1a10',2.4)
  c.save();c.beginPath();c.rect(-260,-142,520,292);c.clip()
  const pxS=toMini*14
  box(-260,-142,520,176,goldLeaf(-260,-142,520,176,.5));punchedGold(-260,-142,520,176,22)
  local(156-pxS*.4,-48,0,()=>{
   box(-48,-42,96,74,'#d9cbb0');frameBox(-48,-42,96,74,'#2a1a10',1.6)
   for(const tx of [-38,0,38]){box(tx-14,-74,28,38,'#e6dac0');frameBox(tx-14,-74,28,38,'#2a1a10',1.5);path(`M${tx-18} -74L${tx} -102L${tx+18} -74Z`,'#c43a20');path(`M${tx-18} -74L${tx} -102L${tx+18} -74Z`,'#2a1a10',1.4)}
  })
  path('M-264 34Q-120 -36 32 14Q160 -28 264 18V154H-264Z','#3e7346');path('M-264 34Q-120 -36 32 14Q160 -28 264 18','#2a1a10',2)
  path('M-264 94Q-110 76 44 96Q168 112 264 88V154H-264Z','#27469a')
  for(let w=0;w<6;w++)path(`M${-240+w*88} ${116+(w%2)*14}Q${-210+w*88} ${108+(w%2)*14} ${-180+w*88} ${116+(w%2)*14}`,'#d8e6f8aa',2)
  path('M-264 56H264V84H-264Z','#8c643b');frameBox(-264,56,528,28,'#2a1a10',2)
  for(let p=-220;p<=220;p+=72)box(p-6,84,12,68,'#6b4928')
  for(let k=0;k<9;k++){
   const hx=-228+k*24+charge*28,hy=44+(k%2)*8
   line(hx,hy+18,hx+38+charge*22,hy-96,'#4a3018',2.4);path(`M${hx+38+charge*22} ${hy-96}L${hx+48+charge*22} ${hy-112}L${hx+32+charge*22} ${hy-100}Z`,'#e2dcd0')
   box(hx-10,hy-18,20,38,k%2?'#2f6341':'#c43a20',3);frameBox(hx-10,hy-18,20,38,'#2a1a10',1.4);dot(hx,hy-28,8,'#f0d4b0');ring(hx,hy-28,8,'#2a1a10',1.4)
  }
  local(178-charge*56,32,0,()=>{
   path('M-58 28L-44 -14Q12 -22 54 -8L62 34H-58Z','#c43a20')
   for(let r=0;r<3;r++)for(let col=0;col<5;col++)if((r+col)%2)box(-46+col*20,-6+r*12,18,11,'#f2e6cc')
   path('M-58 28L-44 -14Q12 -22 54 -8L62 34H-58Z','#2a1a10',2)
   path('M-44 -10L-74 -44L-84 -24L-56 4Z','#c8ced4');path('M-44 -10L-74 -44L-84 -24L-56 4Z','#2a1a10',1.8)
   box(-14,-56,30,44,'#aeb6be',4);frameBox(-14,-56,30,44,'#2a1a10',1.8);box(-10,-78,22,22,'#c8d0d6',3);line(-10,-68,12,-68,'#2a1a10',2.4)
   path('M-4 -78Q14 -98 32 -84','#c43a20',4.5);line(-144,-36,54,-28,'#2a1a10',4.8);line(-144,-36,54,-28,'#f5ebd2',2.2)
  })
  c.restore()
  local(-58+charge*22,36,0,()=>{
   path('M-24 22L-30 74H30L24 22Z','#2f6341');for(let k=-2;k<=2;k++)line(k*10,22,k*12,74,'#c43a20',2.6);path('M-24 22L-30 74H30L24 22Z','#2a1a10',2)
   box(-22,-32,44,56,'#5c3e26',4);frameBox(-22,-32,44,56,'#2a1a10',2);path('M-22 -30L22 22L10 26L-26 -16Z','#27469a')
   dot(0,-48,14,'#f0d4b0');path('M0 -62Q14 -58 14 -48Q14 -36 0 -34Z','#27469a');ring(0,-48,14,'#2a1a10',1.8)
   local(12,-24,-.35-swordLift*.42,()=>{line(0,12,0,-128,'#e8e2d6',7);line(0,12,0,-128,'#2a1a10',2);line(-22,-18,22,-18,'#c89634',5.5);dot(0,14,5.5,'#c89634')})
  })
  if(scrollUnfurl>.02){
   const sw=196*scrollUnfurl
   local(-18,-102,0,()=>{
    const sd=`M${-sw/2} -18Q0 -28 ${sw/2} -18L${sw/2+14} 0L${sw/2} 18Q0 8 ${-sw/2} 18L${-sw/2-14} 0Z`
    path(sd,'#f7edd4');path(sd,'#2a1a10',2)
    if(scrollUnfurl>.45){c.save();c.globalAlpha=clamp((scrollUnfurl-.45)*1.9);text('FREEDOM',0,6,21,'#c43a20','Georgia',800);c.restore()}
   })
  }
 })
})
shade(140,80,440,'#ffdf9424')
const vig=c.createRadialGradient(480,270,220,480,270,580);vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#2a180c66');box(0,0,960,540,vig);noise(1600,'#3b241216')
```

### O69 · The English Patient

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const sm=(a,b)=>ease((time-a)/(b-a))
const cut1=2.85,cut2=4.2
const wcBlob=(x,y,rx,ry,col,rim)=>{
 c.save();c.translate(x,y);c.beginPath()
 for(let k=0;k<=20;k++){const a=k/20*pi*2,w=.88+.16*sin(a*3+x*.04)+.08*cos(a*5+y*.03),px=cos(a)*rx*w,py=sin(a)*ry*w;if(k===0)c.moveTo(px,py);else c.lineTo(px,py)}
 c.closePath();c.fillStyle=col;c.fill();if(rim){c.strokeStyle=rim;c.lineWidth=2;c.stroke()}
 c.restore()
}
const swimmer=(x,y,sc,rot)=>local(x,y,rot,()=>{
 c.scale(sc,sc);path('M-22 2Q-2 -10 18 -2Q8 4 -22 2Z','#7a2c1c')
 line(-4,-2,-18,14,'#7a2c1c',3.4);line(6,-3,20,10,'#7a2c1c',3.4);line(-16,2,-28,-8,'#7a2c1c',3);line(-16,4,-26,14,'#7a2c1c',3);dot(22,-4,4.5,'#7a2c1c')
})
const drawCaveWatercolor=(w,h,torchFlick,showExplorer=true)=>{
 box(0,0,w,h,'#f7e8c6');wcBlob(w*.74,h*.32,w*.34,h*.28,'#f5d288','#d08a3c33')
 path(`M${w*.38} ${h*.60}Q${w*.58} ${h*.44} ${w*.76} ${h*.50}Q${w*.88} ${h*.54} ${w} ${h*.46}V${h}H${w*.38}Z`,'#e2a854')
 path(`M${w*.56} ${h*.50}Q${w*.68} ${h*.56} ${w*.82} ${h*.60}L${w} ${h*.52}V${h*.76}Q${w*.74} ${h*.72} ${w*.54} ${h*.68}Z`,'#9c6a86cc')
 path(`M${w*.42} ${h*.72}Q${w*.66} ${h*.58} ${w*.86} ${h*.68}L${w} ${h*.64}V${h}H${w*.42}Z`,'#d08a3c')
 path(`M${w*.58} ${h*.70}Q${w*.76} ${h*.80} ${w} ${h*.72}V${h}H${w*.52}Z`,'#8c5b74aa')
 local(w*.78+sin(time*.6)*18,h*.28,0,()=>{line(-14,0,14,0,'#2a1e16',1.8);line(-12,-4,12,-4,'#2a1e16',1.4);line(0,-5,0,7,'#2a1e16',1.5)})
 const archD=`M0 0H${w}V${h*.14}Q${w*.84} ${h*.06} ${w*.68} ${h*.12}Q${w*.54} ${h*.16} ${w*.50} ${h*.32}Q${w*.46} ${h*.52} ${w*.52} ${h*.74}Q${w*.56} ${h*.86} ${w*.74} ${h*.88}L${w} ${h*.85}V${h}H0Z`
 path(archD,'#583736');wcBlob(w*.22,h*.52,w*.28,h*.42,'#7c4e4888','#3b222055');wcBlob(w*.14,h*.22,w*.24,h*.22,'#9c6a8666','#4d2d3a44')
 shade(w*.30,h*.48,w*.34*torchFlick,'#f2b24e88');shade(w*.30,h*.48,w*.18*torchFlick,'#ffdf8a99')
 swimmer(w*.14,h*.36,w/480*.88,-.25);swimmer(w*.24,h*.30,w/480*.94,-.12);swimmer(w*.18,h*.48,w/480*.82,-.34);swimmer(w*.32,h*.38,w/480*.76,.08)
 if(showExplorer){
  local(w*.32,h*.64,0,()=>{
   const s=w/480;c.scale(s,s)
   path('M-26 98L-20 -18Q0 -28 22 -18L30 98Z','#6b4a2e');path('M-20 -16L22 -16L18 96H-22Z','#2a1e16',1.6)
   path(`M-12 -44Q-42 -36 ${-62+sin(time*3.6)*8} -18Q-38 -14 -14 -24Z`,'#e8d6b0')
   path('M-16 -46Q0 -64 16 -46Q14 -28 -14 -28Z','#e8d6b0');dot(2,-42,10,'#d4a678')
   box(-34,6,26,18,'#f2e4c2',2);line(-21,6,-21,24,'#6b4a2e',1.6)
   line(18,-8,44,-44,'#6b4a2e',6);line(44,-44,50,-74,'#3b2416',4);shade(52,-86,44*torchFlick,'#ffbe4d99')
   path(`M42 -74Q52 -106 ${56+sin(time*9)*3} -104Q62 -86 56 -72Z`,'#f29228');path('M46 -76Q52 -94 54 -90Q56 -82 52 -74Z','#fff3bd')
  })
 }
 path(`M${w*.68} ${h*.12}Q${w*.52} ${h*.18} ${w*.50} ${h*.34}Q${w*.46} ${h*.54} ${w*.54} ${h*.80}`,'#2a1e16',2.2)
}
if(time<cut1){
 const push=sm(1.15,cut1),zm=1+1.78*push,tx=480+(448-480)*push,ty=270+(258-270)*push
 local(480,270,0,()=>{
  c.scale(zm,zm);c.rotate(-.035*(1-push));c.translate(-tx,-ty)
  bg('#6b4a2e');box(-40,-20,1040,580,'#d9be8c')
  const gut=c.createLinearGradient(452,0,508,0);gut.addColorStop(0,'#5c3c2000');gut.addColorStop(.5,'#4a2f1888');gut.addColorStop(1,'#5c3c2000');box(452,-20,56,580,gut)
  local(128,124,-.04,()=>{box(-148,-132,296,264,'#e8d6b0',2);text('HERODOTUS · HISTORIES',0,-98,12,'#4f341e','Georgia',700);for(let i=0;i<11;i++)box(-126,-78+i*18,244*(.72+.28*rand(i+5)),3,'#3d281888')})
  local(764,136,.05,()=>{
   c.save();c.shadowColor='#2a1a0c55';c.shadowBlur=16;c.shadowOffsetY=7;box(-184,-138,396,276,'#ead8b2',2);c.restore()
   for(let r=0;r<7;r++)ring(16,12,28+r*26,'#8a653c44',1.1)
   for(let x=-160;x<=180;x+=46)line(x,-120,x,120,'#6b4a2e28',.9);for(let y=-110;y<=110;y+=46)line(-166,y,190,y,'#6b4a2e28',.9)
   c.save();c.setLineDash([7,5]);path('M-138 88Q-46 18 32 34T154 -76','#a63c24',2.4);c.restore()
   ;[[-138,88,'CAIRO'],[32,34,'GILF KEBIR'],[154,-76,'WADI SURA']].forEach(([x,y,lb])=>{dot(x,y,4.5,'#a63c24');text(lb,x,y-10,9.5,'#2a1e16','Georgia',700)})
   local(-164,-122,-.52,()=>box(-26,-8,52,16,'#e3cc8ecc'))
  })
  local(146,436,.07,()=>{
   c.save();c.shadowColor='#2a1a0c66';c.shadowBlur=16;c.shadowOffsetY=8;box(-112,-92,224,188,'#f2e6ca',2);c.restore()
   box(-98,-78,196,142,'#6b4a2e');path('M-98 22Q-20 -18 98 18V64H-98Z','#3d2414');dot(18,-26,18,'#d9b27a88')
   line(-46,-18,22,-18,'#2a1a10',3);line(-42,-26,18,-26,'#2a1a10',2.5);line(-12,-28,-12,-6,'#2a1a10',2.5)
   text('ROYAL GEOGRAPHICAL · 1938',0,82,9,'#4d321c','Georgia',700);local(88,-78,.48,()=>box(-24,-7,48,14,'#e3cc8ecc'))
  })
  local(596,466,-.04,()=>{
   c.save();c.shadowColor='#2a1a0c55';c.shadowBlur=14;c.shadowOffsetY=6;box(-132,-76,264,152,'#efe0bc',2);c.restore()
   c.save();c.fillStyle='#2a1e16';c.font='italic 13px "Georgia",serif';c.textAlign='left'
   ;['“The wind carries sand','across the Wadi Sura','where swimmers glide','on ochre stone...”'].forEach((ln,i)=>c.fillText(ln,-112,-38+i*24));c.restore()
  })
  local(836,408,-.22,()=>{path('M0 98Q-16 32 4 -42','#59462a',2.4);path('M-4 44Q-34 28 -40 8Q-18 14 -4 44Z','#665b36');flower(4,-48,40,6,'#9e442a','#d08a3c',.2);box(-24,14,48,12,'#e3cc8ecc')})
  local(448,258,0,()=>{
   c.save();c.shadowColor='#24140a77';c.shadowBlur=22;c.shadowOffsetY=9;box(-196,-132,392,264,'#f5ebd2',2);c.restore()
   c.save();c.translate(-184,-122);c.beginPath();c.rect(0,0,368,244);c.clip();drawCaveWatercolor(368,244,.94+.06*sin(time*7.5),true);c.restore()
   ;[[-184,-122,-.62],[184,-122,.58],[-184,122,.56],[184,122,-.6]].forEach(([tx0,ty0,tr0])=>local(tx0,ty0,tr0,()=>box(-28,-8,56,16,'#e3cc8ecc')))
  })
 })
}else if(time<cut2){
 const p2=sm(cut1,cut2),panX=-280*p2,flick=.92+.08*sin(time*9.4)
 bg('#5c3c3a')
 local(panX,0,0,()=>{
  wcBlob(240,220,320,260,'#7e4d3a','#4a2c2466');wcBlob(640,280,360,280,'#a6673a','#6b3c2655');wcBlob(1040,240,340,270,'#8c564a','#522c3455')
  path('M-40 0H1360V98Q980 148 640 84Q320 136 -40 92Z','#6e455c');path('M-40 442Q320 398 680 452Q1020 404 1360 446V560H-40Z','#4f3142')
  const lx=480-panX;shade(lx,268,310*flick,'#e8a84688');shade(lx,268,165*flick,'#ffe08c99')
  ;[[160,210,-.22],[280,268,-.15],[405,196,-.3],[520,278,-.18],[635,222,-.26],[748,294,-.12],[856,214,-.28],[968,266,-.16],[1088,208,-.24],[1184,274,-.14]].forEach(([sx,sy,sr],i)=>swimmer(sx,sy,1.55+(i%3)*.18,sr))
  for(let k=0;k<8;k++)path(`M${120+k*155} 96Q${148+k*155} 260 ${108+k*155} 436`,'#2a1e1655',1.6)
 })
}else{
 const p3=sm(cut2,6),pull=1.14-.14*p3
 local(480,270,0,()=>{c.scale(pull,pull);c.translate(-480,-270);drawCaveWatercolor(960,540,.93+.07*sin(time*8.5),true)})
}
noise(1400,'#52321814')
const vig=c.createRadialGradient(480,270,220,480,270,580);vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#24140a48');box(0,0,960,540,vig)
```

### O70 · Titanic

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const textures=[]
function mkTex(w,h,paint){
 const pg=document.createElement('canvas');pg.width=w;pg.height=h;paint(pg.getContext('2d'),w,h)
 const tx=new T.CanvasTexture(pg);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;textures.push(tx);return tx
}
const sm=(v,a,b)=>ease((v-a)/(b-a))
const bpTex=mkTex(1024,1024,(p,w,h)=>{
 const g=p.createLinearGradient(0,0,w,h);g.addColorStop(0,'#12306b');g.addColorStop(.55,'#1c4182');g.addColorStop(1,'#244d8f')
 p.fillStyle=g;p.fillRect(0,0,w,h);p.strokeStyle='rgba(195,228,255,0.16)';p.lineWidth=1
 for(let x=0;x<w;x+=32){p.beginPath();p.moveTo(x,0);p.lineTo(x,h);p.stroke()}
 for(let y=0;y<h;y+=32){p.beginPath();p.moveTo(0,y);p.lineTo(w,y);p.stroke()}
 p.strokeStyle='rgba(220,242,255,0.34)';p.lineWidth=1.8
 for(let x=0;x<w;x+=128){p.beginPath();p.moveTo(x,0);p.lineTo(x,h);p.stroke()}
 for(let y=0;y<h;y+=128){p.beginPath();p.moveTo(0,y);p.lineTo(w,y);p.stroke()}
 p.strokeStyle='rgba(255,255,255,0.18)';p.lineWidth=3;p.beginPath();p.moveTo(w/2,0);p.lineTo(w/2,h);p.moveTo(0,h/2);p.lineTo(w,h/2);p.stroke()
})
const hullTex=mkTex(1024,256,(p,w,h)=>{
 p.fillStyle='#141820';p.fillRect(0,0,w,h)
 for(let r=0;r<6;r++){const y=r*(h/6);p.fillStyle=r%2?'#171c25':'#11151d';p.fillRect(0,y,w,h/6);p.strokeStyle='rgba(255,255,255,0.06)';p.lineWidth=1.5;p.beginPath();p.moveTo(0,y);p.lineTo(w,y);p.stroke();for(let x=12;x<w;x+=28){p.fillStyle='rgba(255,255,255,0.08)';p.fillRect(x,y+5,2,2)}}
 p.fillStyle='#d4a04a';p.fillRect(0,16,w,10)
 p.fillStyle='#f0c975';p.font='700 26px "Georgia",serif';p.textAlign='right';p.fillText('T I T A N I C',w-34,62)
})
const deckTex=mkTex(1024,256,(p,w,h)=>{
 p.fillStyle='#efe7d6';p.fillRect(0,0,w,h);p.fillStyle='#dcd2be';p.fillRect(0,0,w,18);p.fillRect(0,h-22,w,22)
 for(let k=0;k<28;k++){
  const wx=26+k*35;p.fillStyle='#2b2016';p.fillRect(wx,54,22,126)
  const g=p.createLinearGradient(0,54,0,180);g.addColorStop(0,'#ffe7a8');g.addColorStop(.5,'#ffba4d');g.addColorStop(1,'#c77526')
  p.fillStyle=g;p.fillRect(wx+2,58,18,118);p.fillStyle='#efe7d6';p.fillRect(wx+10,58,2,118);p.fillRect(wx+2,112,18,3)
 }
})
const deckEmTex=mkTex(1024,256,(p,w,h)=>{
 p.fillStyle='#000000';p.fillRect(0,0,w,h);p.fillStyle='#ffffff'
 for(let k=0;k<28;k++)p.fillRect(28+k*35,58,18,118)
})
const glitterTex=mkTex(512,512,(p,w,h)=>{
 p.clearRect(0,0,w,h)
 for(let k=0;k<240;k++){const y=rand(k*7)*h,sp=(y/h)*140+28,x=w*.5+(rand(k*13)-.5)*sp;p.fillStyle=k%3?'rgba(255,216,128,0.58)':'rgba(255,244,200,0.85)';p.fillRect(x-16,y,14+rand(k)*28,2.4)}
})
const funnelTex=mkTex(512,512,(p,w,h)=>{
 p.fillStyle='#d89a42';p.fillRect(0,0,w,h);p.fillStyle='#15171c';p.fillRect(0,0,w,136)
 const soot=p.createLinearGradient(0,136,0,220);soot.addColorStop(0,'rgba(20,22,26,0.45)');soot.addColorStop(1,'rgba(20,22,26,0)')
 p.fillStyle=soot;p.fillRect(0,136,w,84);p.strokeStyle='rgba(40,26,12,0.28)';p.lineWidth=4
 for(let y=168;y<h;y+=64){p.beginPath();p.moveTo(0,y);p.lineTo(w,y);p.stroke()}
 for(let x=0;x<w;x+=64){p.fillStyle='rgba(255,235,190,0.14)';p.fillRect(x,136,4,h-136)}
})
const wakeTex=mkTex(512,512,(p,w,h)=>{
 p.clearRect(0,0,w,h)
 for(const s of [-1,1]){
  const g=p.createLinearGradient(w*.5,40,w*.5+s*210,h)
  g.addColorStop(0,'rgba(255,246,225,0.92)');g.addColorStop(.5,'rgba(225,240,248,0.45)');g.addColorStop(1,'rgba(200,225,240,0)')
  p.strokeStyle=g;p.lineWidth=22;p.lineCap='round';p.beginPath();p.moveTo(w*.5,46);p.quadraticCurveTo(w*.5+s*76,h*.48,w*.5+s*198,h*.96);p.stroke()
  p.lineWidth=8;p.strokeStyle='rgba(255,250,235,0.72)';p.beginPath();p.moveTo(w*.5,48);p.quadraticCurveTo(w*.5+s*48,h*.45,w*.5+s*126,h*.9);p.stroke()
 }
})
scene.background=new T.Color(0x12306b);scene.fog=new T.FogExp2(0x12306b,.013)
key.color.setHex(0xffb462);key.intensity=2.8;key.position.set(16,4.5,-14)
const rimLight=new T.DirectionalLight(0xff8e42,2.1);rimLight.position.set(-12,3.2,-18);scene.add(rimLight)
const deckGlow=new T.PointLight(0xffbe5e,0,20);deckGlow.position.set(1.2,1.6,2.8);scene.add(deckGlow)
const sunDisc=new T.Mesh(new T.SphereGeometry(3.2,32,20),new T.MeshBasicMaterial({color:0xffe49e}));sunDisc.position.set(16,3.4,-48);scene.add(sunDisc)
const sunHalo=new T.Mesh(new T.SphereGeometry(7.2,24,16),new T.MeshBasicMaterial({color:0xf29a48,transparent:true,opacity:.36,depthWrite:false}));sunHalo.position.copy(sunDisc.position);scene.add(sunHalo)
const bpFloor=new T.Mesh(new T.PlaneGeometry(46,28),new T.MeshBasicMaterial({map:bpTex,transparent:true,opacity:1}));bpFloor.rotation.x=-pi/2;bpFloor.position.set(.5,-1.28,0);scene.add(bpFloor)
const oceanGeo=new T.PlaneGeometry(170,170,56,56),oceanMat=new T.MeshStandardMaterial({color:0x132c42,roughness:.18,metalness:.78,transparent:true,opacity:0})
const ocean=new T.Mesh(oceanGeo,oceanMat);ocean.rotation.x=-pi/2;ocean.position.set(0,-1.18,0);scene.add(ocean)
const oPos=oceanGeo.attributes.position,oBase=Float32Array.from(oPos.array)
const glitterMesh=new T.Mesh(new T.PlaneGeometry(16,44),new T.MeshBasicMaterial({map:glitterTex,transparent:true,opacity:0,depthWrite:false}))
glitterMesh.rotation.x=-pi/2;glitterMesh.position.set(11,-1.06,-16);scene.add(glitterMesh)
const wakeMesh=new T.Mesh(new T.PlaneGeometry(4.4,14.5),new T.MeshBasicMaterial({map:wakeTex,transparent:true,opacity:0,depthWrite:false}))
wakeMesh.rotation.x=-pi/2;wakeMesh.rotation.z=-pi/2;wakeMesh.position.set(1.4,-1.08,0);scene.add(wakeMesh)
const ship=new T.Group();group.add(ship)
const bpSwap=[]
function addShipPart(geo,matProps,x,y,z,rx=0,ry=0,rz=0){
 const mat=new T.MeshStandardMaterial({roughness:.44,metalness:.26,...matProps})
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);ship.add(m)
 bpSwap.push({mat,col:mat.color.clone(),map:mat.map||null,emMap:mat.emissiveMap||null,em:mat.emissive.clone(),emI:mat.emissiveIntensity||0})
 return m
}
function hullShape(len,halfW){
 const s=new T.Shape()
 s.moveTo(-len*.52,0);s.quadraticCurveTo(-len*.50,halfW,-len*.26,halfW);s.lineTo(len*.20,halfW)
 s.quadraticCurveTo(len*.44,halfW*.62,len*.58,0);s.quadraticCurveTo(len*.44,-halfW*.62,len*.20,-halfW)
 s.lineTo(-len*.26,-halfW);s.quadraticCurveTo(-len*.50,-halfW,-len*.52,0);return s
}
const redHullGeo=new T.ExtrudeGeometry(hullShape(12.2,.92),{depth:.56,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:3});redHullGeo.rotateX(pi/2)
addShipPart(redHullGeo,{color:0x6e1a15,roughness:.58,metalness:.18},0,-.64,0)
const blackHullGeo=new T.ExtrudeGeometry(hullShape(12.8,.96),{depth:.92,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:3});blackHullGeo.rotateX(pi/2)
addShipPart(blackHullGeo,{color:0x11151d,roughness:.32,metalness:.46},0,.28,0)
const sheerGeo=new T.ExtrudeGeometry(hullShape(12.92,.98),{depth:.055,bevelEnabled:false});sheerGeo.rotateX(pi/2)
addShipPart(sheerGeo,{color:0xd8a346,roughness:.3,metalness:.62},0,.26,0)
const sidePlateGeo=new T.PlaneGeometry(8.2,.78)
addShipPart(sidePlateGeo,{color:0xffffff,map:hullTex,roughness:.36,metalness:.4},-.4,-.16,1.01,0,0,0)
addShipPart(sidePlateGeo,{color:0xffffff,map:hullTex,roughness:.36,metalness:.4},-.4,-.16,-1.01,0,pi,0)
const portGeo=new T.BoxGeometry(.11,.065,.04)
for(const sz of [-1.01,1.01])for(let row=0;row<2;row++)for(let i=0;i<18;i++)if(rand(i*11+row*5)>.15)addShipPart(portGeo,{color:0xffe8a6,emissive:0xffb23d,emissiveIntensity:1.8,roughness:.2},-4.2+i*.48,.04-row*.24,sz)
const foreGeo=new T.ExtrudeGeometry(hullShape(4.4,.74),{depth:.22,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2});foreGeo.rotateX(pi/2)
addShipPart(foreGeo,{color:0xc9b899,roughness:.62},4.8,.48,0)
const railGeoL=new T.BoxGeometry(2.85,.14,.04)
addShipPart(railGeoL,{color:0xf7f2e8,roughness:.4},5.98,.58,-.40,0,-.28,0);addShipPart(railGeoL,{color:0xf7f2e8,roughness:.4},5.98,.58,.40,0,.28,0)
addShipPart(new T.BoxGeometry(.92,.22,.78),{color:0xb89668,roughness:.65},4.55,.58,0)
const prowGroup=new T.Group();prowGroup.position.set(7.05,.52,0);ship.add(prowGroup)
const figMat=new T.MeshStandardMaterial({color:0x1b161c,roughness:.55,metalness:.1})
const addFig=(geo,x,y,z,rx=0,ry=0,rz=0)=>{const m=new T.Mesh(geo,figMat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);prowGroup.add(m);return m}
addFig(new T.ConeGeometry(.11,.46,10),.18,.24,0);addFig(new T.SphereGeometry(.062,10,8),.18,.52,0);addFig(new T.CylinderGeometry(.02,.02,.52,8),.18,.39,0,pi/2,0,0)
addFig(new T.CylinderGeometry(.075,.09,.44,10),-.04,.23,0);addFig(new T.SphereGeometry(.064,10,8),-.04,.52,0)
const scarf=new T.Mesh(new T.BoxGeometry(.26,.045,.05),new T.MeshStandardMaterial({color:0x22365c,roughness:.65}));scarf.position.set(-.18,.43,.04);prowGroup.add(scarf)
;[[8.2,.38,1.54,-.35,.46],[7.1,.36,1.42,-.40,.82],[5.9,.32,1.28,-.45,1.15]].forEach(([w,h,d,x,y])=>addShipPart(new T.BoxGeometry(w,h,d),{color:0xf4eee0,map:deckTex,emissive:0xffbc4a,emissiveMap:deckEmTex,emissiveIntensity:1.4,roughness:.44},x,y,0))
addShipPart(new T.BoxGeometry(.64,.38,1.76),{color:0xf4ede0,roughness:.44},2.86,1.42,0)
addShipPart(new T.BoxGeometry(.18,.18,1.12),{color:0xffe49e,emissive:0xffb848,emissiveIntensity:1.8},3.15,1.46,0)
const lbGeo=new T.CapsuleGeometry(.055,.26,4,8);lbGeo.rotateZ(pi/2)
for(const sz of [-.70,.70])for(let i=0;i<6;i++)addShipPart(lbGeo,{color:0xf7f2e6,roughness:.5},-2.4+i*.95,1.38,sz)
const funnelXs=[-2.65,-1.05,.55,2.15]
funnelXs.forEach(fx=>{addShipPart(new T.CylinderGeometry(.29,.33,2.05,22),{color:0xffffff,map:funnelTex,roughness:.42,metalness:.2},fx,2.14,0,0,0,.15);addShipPart(new T.CylinderGeometry(.25,.25,.08,16),{color:0x0a0b0e,roughness:.9},fx-.14,3.12,0,0,0,.15)})
const smokePuffs=[],smMat=new T.MeshBasicMaterial({color:0x2e282e,transparent:true,opacity:0,depthWrite:false})
for(let f=1;f<4;f++)for(let k=0;k<8;k++){const sp=new T.Mesh(new T.SphereGeometry(.24+.055*k,10,8),smMat);ship.add(sp);smokePuffs.push({m:sp,fx:funnelXs[f]-.18,idx:k,seed:f*17+k*5})}
for(const [mx,mh] of [[-4.85,3.55],[4.25,3.85]])addShipPart(new T.CylinderGeometry(.034,.062,mh,10),{color:0xc49558,roughness:.6},mx,mh*.5+.3,0,0,0,.12)
addShipPart(new T.CylinderGeometry(.13,.10,.18,12),{color:0xede4d2,roughness:.5},4.12,2.45,0)
const berg=new T.Group();berg.position.set(16.5,-1.2,-6.5);scene.add(berg)
const bergMat=new T.MeshStandardMaterial({color:0xcce4f4,roughness:.34,metalness:.14,emissive:0x4b7ea6,emissiveIntensity:.52})
;[[0,1.9,0,2.4,4.8,6],[1.7,1.2,.8,1.6,3.0,5],[-1.5,1.0,-.5,1.7,2.6,5]].forEach(([bx,by,bz,r,h,seg])=>{const bm=new T.Mesh(new T.ConeGeometry(r,h,seg),bergMat);bm.position.set(bx,by,bz);berg.add(bm)})
const camKeys=[[0,.6,1.2,16.5,.4,.7,0,30],[1.15,6.2,1.8,12.6,2.2,.8,0,32],[2.35,9.6,1.35,3.6,6.4,.9,0,36],[3.75,8.8,2.8,7.4,1.8,1.1,0,35],[4.65,8.4,3.6,10.2,.6,1.2,0,34],[6,11.4,2.3,7.2,8.8,.7,-3,36]]
let lastBP=null
return {scene,camera,update(t){
 const s=t*params.speed,dev=sm(s,1.1,2.05),dusk=sm(s,4.65,5.95),isBP=dev<.36,bpChanged=isBP!==lastBP;lastBP=isBP
 let idx=1;while(idx<camKeys.length-1&&s>=camKeys[idx][0])idx++
 const ka=camKeys[idx-1],kb=camKeys[idx],mix=sm(s,ka[0],kb[0]),lerp=i=>ka[i]+(kb[i]-ka[i])*mix
 camera.fov=lerp(7)/params.zoom;camera.updateProjectionMatrix();camera.position.set(lerp(1),lerp(2),lerp(3));camera.lookAt(lerp(4),lerp(5),lerp(6))
 const cBP=new T.Color(0x12306b),cGold=new T.Color(0xd27038),cNight=new T.Color(0x0b162a)
 const bgCol=cBP.clone().lerp(cGold,dev).lerp(cNight,dusk*.94);scene.background.copy(bgCol);scene.fog.color.copy(bgCol);scene.fog.density=.013+.007*dusk
 sunDisc.visible=dev>.2;sunHalo.visible=dev>.2;sunDisc.position.set(16-dusk*4,3.8-dusk*5.6,-48);sunHalo.position.copy(sunDisc.position)
 key.intensity=(2.8-dusk*2.1)*(.35+.65*dev);rimLight.intensity=(2.1-dusk*1.6)*dev;deckGlow.intensity=dev*(1.6+dusk*4.5)
 bpFloor.visible=dev<.85;bpFloor.material.opacity=clamp(1-dev*1.25)
 ocean.visible=dev>.15;oceanMat.opacity=clamp((dev-.15)*1.3);oceanMat.color.setHex(0x17324a).lerp(new T.Color(0x07101e),dusk)
 glitterMesh.visible=dev>.25&&dusk<.88;glitterMesh.material.opacity=clamp((dev-.25)*1.2)*(1-dusk)*.75
 wakeMesh.visible=dev>.25;wakeMesh.material.opacity=clamp((dev-.25)*1.1)*(.88-.22*dusk);smMat.opacity=dev*(.32-.08*dusk)
 for(const item of bpSwap){
  item.mat.wireframe=isBP
  if(isBP){item.mat.map=null;item.mat.emissiveMap=null;item.mat.color.setHex(0xd6ecff);item.mat.emissive.setHex(0x52a4e8);item.mat.emissiveIntensity=.48}
  else{item.mat.map=item.map;item.mat.emissiveMap=item.emMap;item.mat.color.copy(item.col);item.mat.emissive.copy(item.em);item.mat.emissiveIntensity=item.emI*(.6+dev*.5+dusk*1.3)}
  if(bpChanged)item.mat.needsUpdate=true
 }
 ship.rotation.z=sin(s*1.25)*.014*dev;ship.position.y=sin(s*1.6)*.035*dev;scarf.rotation.y=.18*sin(s*6.5)
 smokePuffs.forEach(p=>{const ph=(s*.42+p.idx*.125)%1;p.m.position.set(p.fx-ph*3.6,3.18+ph*1.45+sin(s*2+p.seed)*.08,sin(s*1.8+p.seed)*.12*ph);const sc=.42+ph*1.75;p.m.scale.set(sc,sc*.72,sc)})
 berg.visible=dev>.35;berg.position.set(16.5-dusk*3.8,-1.55+dusk*.65,-6.5+dusk*1.8)
 if(ocean.visible){for(let i=0;i<oPos.count;i++){const ox=oBase[i*3],oy=oBase[i*3+1];oPos.setZ(i,sin(ox*.28+s*1.8)*.13+cos(oy*.34+s*1.35)*.09)};oPos.needsUpdate=true}
},dispose(){for(const tx of textures)tx.dispose()}}
})
const devO=ease((time-1.1)/.95),duskO=ease((time-4.65)/1.3)
c.save()
if(devO<.92){
 c.globalAlpha=(1-devO)*.84;c.strokeStyle='#b8dfff';c.lineWidth=2;c.strokeRect(72,112,1776,856)
 c.strokeStyle='#8ac2f566';c.lineWidth=1;c.strokeRect(84,124,1752,832)
 c.fillStyle='#dff2ff';c.font='600 21px "Menlo","Courier New",monospace';c.textAlign='left';c.fillText('HARLAND & WOLFF  ·  SHIP NO. 401  ·  GENERAL ARRANGEMENT',104,158)
 c.textAlign='right';c.fillText('LOA 882 FT 9 IN  ·  BEAM 92 FT 6 IN  ·  SCALE 1:200',1816,158)
}
const atmo=c.createLinearGradient(0,0,0,1080)
atmo.addColorStop(0,`rgba(16,28,54,${.24+duskO*.22})`);atmo.addColorStop(.52,`rgba(242,184,96,${devO*(1-duskO)*.16})`);atmo.addColorStop(1,`rgba(10,16,30,${.38+duskO*.18})`)
c.fillStyle=atmo;c.fillRect(0,0,1920,1080);c.fillStyle='#0a0b0e';c.fillRect(0,0,1920,86);c.fillRect(0,994,1920,86);c.restore()
```
