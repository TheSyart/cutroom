# Cutroom drawings · series-o-09

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O81 · Slumdog Millionaire

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const drawHex=(cx,cy,w,h,fillCol,strokeCol,sw=2.4)=>{
  const dx=20
  const d=`M${cx-w/2+dx} ${cy-h/2}H${cx+w/2-dx}L${cx+w/2} ${cy}L${cx+w/2-dx} ${cy+h/2}H${cx-w/2+dx}L${cx-w/2} ${cy}Z`
  path(d,fillCol);if(strokeCol)path(d,strokeCol,sw)
}
const drawFlare=(fx,fy,len,colA,colB)=>{
  const fg=c.createLinearGradient(fx-len,fy,fx+len,fy)
  fg.addColorStop(0,'rgba(120,160,255,0)');fg.addColorStop(.32,colA)
  fg.addColorStop(.5,colB);fg.addColorStop(.68,colA);fg.addColorStop(1,'rgba(120,160,255,0)')
  box(fx-len,fy-2.5,len*2,5,fg)
  const fg2=c.createLinearGradient(fx-len*.6,fy,fx+len*.6,fy)
  fg2.addColorStop(0,'rgba(255,235,170,0)');fg2.addColorStop(.5,'rgba(255,244,204,.65)');fg2.addColorStop(1,'rgba(255,235,170,0)')
  box(fx-len*.6,fy-1,len*1.2,2,fg2)
}
if(time<1.75){
  // Beat 1: Golden-hour Mumbai Dharavi rooftops (saturated orange & teal)
  const pan=ease(time/1.75)*72
  const skyG=c.createLinearGradient(0,0,0,340)
  skyG.addColorStop(0,'#d9581a');skyG.addColorStop(.45,'#f08b28');skyG.addColorStop(.82,'#f7c55c');skyG.addColorStop(1,'#fae39b')
  bg(skyG)
  shade(740-pan*.25,112,240,'#fff3b0bb');shade(740-pan*.25,112,86,'#fffde0ee')
  for(let b=0;b<14;b++){
    const bx=b*88-pan*.22,bh=48+rand(b*11)*92
    box(bx,228-bh,56+rand(b*5)*28,bh,'#7c391f88')
    if(b%3===0)box(bx+12,216-bh,16,12,'#5e271688')
  }
  // Elevated commuter railway viaduct + crowded passing Mumbai train
  box(-40,218,1040,18,'#4f2718');box(-40,236,1040,8,'#2c150e')
  for(let p=0;p<10;p++)box(p*118-pan*.42,236,18,74,'#3c1c12')
  const trainX=-240+time*430-pan*.42
  for(let carI=0;carI<5;carI++){
    const cx=trainX+carI*142
    box(cx,178,134,40,'#176d73',3);box(cx,198,134,10,'#e8a838');box(cx,178,134,7,'#0e494d',2)
    for(let w=0;w<6;w++){
      box(cx+10+w*20,186,13,11,'#fce39d')
      if(w%2===0)dot(cx+16+w*20,192,4,'#26140e')
    }
    box(cx+134,190,8,16,'#1f120d')
  }
  // Multi-plane layered corrugated tin rooftops + teal/magenta/tangerine accents
  for(let layer=0;layer<4;layer++){
    const baseY=252+layer*68,par=pan*(.55+layer*.38)
    for(let i=-1;i<13;i++){
      const rx=i*96-par+sin(layer*2.7+i)*14
      const rw=78+rand(layer*19+i*3)*36,rh=68+layer*18
      const wallC=layer%2?'#422014':'#572919'
      const roofPal=['#0f7c7a','#d85b22','#198f8c','#e2206b','#c76d22','#0c5c63']
      const rCol=roofPal[(i+layer*3+12)%roofPal.length]
      box(rx,baseY,rw,rh,wallC)
      path(`M${rx-7} ${baseY+2}L${rx+rw*.48} ${baseY-17}L${rx+rw+7} ${baseY+2}Z`,rCol)
      for(let rib=rx;rib<rx+rw;rib+=9)line(rib,baseY-8,rib-3,baseY+2,'#00000028',1.2)
      if((i+layer)%2===0){
        box(rx+14,baseY+14,18,24,'#0d2f33');box(rx+16,baseY+16,14,9,'#f5b95166')
      }else{
        box(rx+rw-30,baseY+16,14,18,'#1b1210');dot(rx+18,baseY-24,8,'#0d5659')
      }
    }
  }
  // Swaying bright saris on washing lines
  for(let cl=0;cl<2;cl++){
    const ly=294+cl*76
    path(`M-20 ${ly}Q480 ${ly+46} 980 ${ly-14}`,'#29140d',1.8)
    const sariCols=['#e2206b','#f5a623','#14a6a3','#f06a14','#ffe066','#c91e63']
    for(let s=0;s<9;s++){
      const sx=62+s*108-pan*(.85+cl*.25),sy=ly+16+sin(s*.72+cl)*10
      const sw=sin(time*7.5+s*1.3+cl)*8
      path(`M${sx} ${sy}L${sx+28} ${sy+2}L${sx+26+sw} ${sy+36}L${sx+sw*.7} ${sy+34}Z`,sariCols[(s+cl*2)%sariCols.length])
    }
  }
  // Running figures leaping over the sunlit tin roofs
  for(let k=0;k<2;k++){
    const rx=155+time*260-k*92,leap=Math.abs(sin(time*9.2+k*1.1))*26
    const ry=396-leap-k*16,stride=sin(time*14+k*1.4)
    local(rx,ry,.14,()=>{
      dot(2,-44,9,'#1a0d0a')
      path('M-9 -34Q4 -36 10 -12L4 -2L-12 -4Z',k===0?'#152936':'#26140f')
      path(`M-2 -4L${16*stride} 16M4 -4L${-16*stride} 15`,'#1a0d0a',5.2)
      path(`M2 -28L${-16*stride} -10M4 -28L${18*stride} -16`,'#1a0d0a',4)
      if(k===0)path('M-8 -30Q-24 -26 -30 -16','#169996',3.2)
    })
  }
  drawFlare(690-pan*.3,118,340,'#ffae3355','#fff4c288')
  for(let d=0;d<40;d++){
    const dx=(rand(d*7)*960+time*65)%960,dy=120+rand(d*13)*380
    dot(dx,dy,1.4+rand(d)*1.8,'#ffe39466')
  }
}else{
  // Beats 2 & 3: Glossy 3/4 Elevated Cobalt-Violet & Gold TV Quiz Show Studio
  const st=time-1.75
  const lockP=phase(2.15,2.75),winP=phase(3.75,4.28),celP=phase(4.15,5.95)
  const tension=phase(2.0,3.6)*(1-winP*.88)
  const camScale=1+phase(1.8,3.65)*.13-phase(4.45,5.95)*.05
  const camY=phase(1.8,3.65)*-12+phase(4.45,5.95)*8
  c.save()
  c.translate(480,270);c.scale(camScale,camScale);c.translate(-480,-270+camY)
  const stBg=c.createRadialGradient(480,196,40,480,240,620)
  stBg.addColorStop(0,winP>.1?'#3b2f9e':'#2c2282')
  stBg.addColorStop(.52,'#191454');stBg.addColorStop(1,'#0d0a2e')
  bg(stBg)
  // Packed curved studio audience tiers (upper balcony + lower ring)
  for(let tier=0;tier<3;tier++){
    const ty=134+tier*34,radX=470-tier*26
    c.beginPath();c.ellipse(480,ty+42,radX,46,0,pi*1.04,pi*1.96)
    c.strokeStyle=tier===0?'#5a3fd066':'#755cf055';c.lineWidth=16;c.stroke()
    c.beginPath();c.ellipse(480,ty+36,radX,44,0,pi*1.05,pi*1.95)
    c.strokeStyle='#9ab4ff44';c.lineWidth=1.5;c.stroke()
    for(let a=0;a<26;a++){
      const ang=pi*1.08+a*(pi*.84/25)
      const px=480+cos(ang)*(radX-8),py=ty+34+sin(ang)*40
      const cheer=winP*Math.abs(sin(time*11+a*1.7+tier))*7
      dot(px,py-cheer,5.2-tier*.4,'#121036')
      box(px-6,py+4-cheer,12,11,'#161442',3)
      if(winP>.2&&(a+tier)%2===0){
        line(px-5,py+4-cheer,px-9,py-7-cheer,'#7f9aff88',1.6)
        line(px+5,py+4-cheer,px+9,py-7-cheer,'#7f9aff88',1.6)
      }
    }
  }
  // Moving-head blue-violet #5A3FD0 & gold studio spotlight beams through haze
  const narrow=tension*.26
  const beamCfgs=[
    [95,-20,.46-narrow,'#5a3fd048',110],[255,-20,.26-narrow*.5,'#7c66ff40',96],
    [705,-20,-.26+narrow*.5,'#7c66ff40',96],[865,-20,-.46+narrow,'#5a3fd048',110],
    [480,-30,sin(st*1.4)*.14*(1-tension*.7),winP>.2?'#29e88a34':'#f0a02032',120]
  ]
  beamCfgs.forEach(([bx,by,ang,col,bw],i)=>{
    const sway=sin(st*1.65+i*1.3)*(0.12*(1-tension*.65)+celP*.09)
    beam(bx,by,bw*(1-tension*.22),620,col,ang+sway)
  })
  // Glass circular quiz stage lit from below with concentric cobalt-blue & gold rings
  local(480,268,0,()=>{
    c.save();c.scale(1,.34)
    const floorG=c.createRadialGradient(0,0,18,0,0,340)
    floorG.addColorStop(0,winP>.2?'#29c97a88':'#5278ffaa')
    floorG.addColorStop(.45,'#3138a899');floorG.addColorStop(.82,'#19196688');floorG.addColorStop(1,'#120e4200')
    dot(0,0,340,floorG)
    for(let r=64;r<=316;r+=42){
      ring(0,0,r,r%84===0?'#f0c05088':'#68a4ff88',r===190?4.5:2.6)
    }
    for(let sp=0;sp<12;sp++){
      const a=sp*pi/6+st*.12
      line(64*cos(a),64*sin(a),312*cos(a),312*sin(a),'#7ca2ff33',1.6)
    }
    c.restore()
    // Central studio podium crest + twin monitors
    shade(0,-18,165,winP>.2?'#22d67c55':'#5a3fd066')
    path('M-74 20H74L58 -4H-58Z','#18205c');path('M-74 20H74L58 -4H-58Z','#8ab4ff88',1.6)
    box(-44,-26,34,20,'#0e1747',3);box(10,-26,34,20,'#0e1747',3)
    box(-40,-22,26,12,winP>.2?'#1fb86a':'#f0a020',2);box(14,-22,26,12,winP>.2?'#1fb86a':'#3b62e8',2)
    // Host seated on left high stool
    local(-148,-4,0,()=>{
      line(-6,28,-12,62,'#8898c8',3);line(6,28,12,62,'#8898c8',3);box(-18,22,36,7,'#262c52',3)
      path('M-16 22L-14 -24Q0 -32 14 -24L18 22Z','#1d244a')
      path('M-6 -24L0 -2L6 -24Z','#edf2ff');line(0,-22,0,-6,'#e2206b',3)
      dot(0,-42,14,'#d9986c');path('M-14 -44Q-12 -60 2 -58Q16 -58 14 -44Q4 -52 -14 -44Z','#2a201c')
      path('M14 -14L40 -8','#1d244a',6);dot(42,-8,4.5,'#d9986c')
    })
    // Contestant Jamal on right hot seat (pale blue checked collar + lapel mic, softly shaded)
    local(148,-4,0,()=>{
      const lift=winP*sin(time*9)*3
      line(-6,28,-12,62,'#8898c8',3);line(6,28,12,62,'#8898c8',3);box(-18,22,36,7,'#262c52',3)
      local(0,-lift,0,()=>{
        path('M-17 22L-15 -24Q0 -32 15 -24L18 22Z','#8bc2e6')
        for(let g=-12;g<=12;g+=6)line(g,-22,g,20,'#5b94bd55',1)
        path('M-12 -24L0 -14L12 -24','#e8f5ff',2.4);dot(-6,-8,2.4,'#141826')
        dot(0,-42,14,'#c98358');path('M-14 -44Q-14 -60 0 -59Q15 -59 14 -44Q2 -50 -14 -44Z','#191418')
        dot(-4,-42,1.8,'#141016');dot(4,-42,1.8,'#141016')
        if(winP>.35){
          path('M-14 -14L-32 -44','#8bc2e6',6);path('M14 -14L32 -44','#8bc2e6',6)
        }else{
          path('M-14 -14L-34 -4','#8bc2e6',6)
        }
      })
    })
    // Hot-seat tension spotlight beam tightening on contestant
    if(tension>.05){
      const spA=tension*.42
      beam(148,-285,48+26*(1-tension),360,`rgba(255,212,118,${spA.toFixed(2)})`,0)
    }
  })
  // Big illuminated overhead ₹20,000,000 crest
  local(480,82,0,()=>{
    const pulse=1+winP*.08*sin(time*10)
    c.scale(pulse,pulse)
    shade(0,0,126,winP>.2?'#2cf08f44':'#5a3fd055')
    ring(0,0,58,winP>.2?'#44f59a':'#f0b844',4.5);ring(0,0,48,'#8ca8ff99',1.8)
    for(let k=0;k<16;k++){
      const a=k*pi/8+st*.4
      dot(53*cos(a),53*sin(a),2.3,k%2?'#fff2b8':'#80b4ff')
    }
    text('₹ 20,000,000',0,6,15,'#ffe899','Helvetica Neue',800)
    text('FINAL QUESTION',0,-15,8.5,'#b8caff','Helvetica Neue',700)
  })
  // Edge vignette dims to half at peak tension (never pitch black!)
  if(tension>.02){
    const vg=c.createRadialGradient(480,256,120,480,256,560)
    vg.addColorStop(0,'rgba(12,10,36,0)')
    vg.addColorStop(1,`rgba(10,8,28,${(tension*.52).toFixed(2)})`)
    bg(vg)
  }
  // Celebratory golden confetti & upward studio sparkle burst in Beat 3
  if(winP>.05){
    for(let p=0;p<64;p++){
      const px=(rand(p*11)*960+sin(time*2.2+p)*26+960)%960
      const py=((rand(p*17)*540+celP*320+st*45)%580)-20
      const cCols=['#ffd859','#34f58f','#ff5fa8','#66d9ff','#fff5cc']
      local(px,py,time*4+p,()=>{
        box(-4,-2,8,4,cCols[p%cCols.length],1)
      })
    }
  }
  c.restore()
  // Crisp lower-third studio screen: elongated-hexagon question + 4 options
  const uiSlide=(1-phase(1.75,2.22))*28
  local(0,uiSlide,0,()=>{
    line(0,330,960,330,winP>.2?'#4ef59f99':'#f0b84488',1.8)
    drawHex(480,330,764,48,'#111744ee',winP>.2?'#52f59f':'#f0bd52',2.5)
    text('Who is the third Musketeer alongside Athos and Porthos?',480,336,17.5,'#f9f6ee','Helvetica Neue',700)
    const opts=[
      ['A','Aramis',278,398],['B','D’Artagnan',682,398],
      ['C','Richelieu',278,454],['D','Rochefort',682,454]
    ]
    const flashWin=winP>0&&winP<1?Math.floor(time*14)%2:1
    opts.forEach(([kL,val,ox,oy],i)=>{
      const isA=i===0
      const fillC=isA?(winP>.08?(flashWin?'#179954':'#f0a020'):lockP>.15?'#e08e16':'#101845ee'):'#101845ee'
      const strkC=isA&&(lockP>.15||winP>.08)?'#fff0a8':'#6e89e0'
      if(isA&&winP>.15)shade(ox,oy,138,'#2ef28d44')
      if(isA&&lockP>.2&&winP<.15)shade(ox,oy,110,'#f0a02044')
      drawHex(ox,oy,360,42,fillC,strkC,isA&&(lockP>.15||winP>.08)?2.8:2)
      dot(ox-142,oy,5,isA&&winP>.08?'#ffffff':'#f5c452')
      text(kL+':',ox-118,oy+6,16.5,isA&&(lockP>.15&&winP<.08)?'#17120c':'#ffd873','Helvetica Neue',800)
      text(val,ox+14,oy+6,17.5,'#ffffff','Helvetica Neue',700)
    })
  })
  const flareShift=sin(st*1.2)*90
  drawFlare(480+flareShift,186,440,'#6e8aff44','#dce8ff88')
  if(winP>.1)drawFlare(278+celP*120,398,380,'#2cf58f55','#fff6ccaa')
}
noise(1600,'#ffffff12')
```

### O82 · The Hurt Locker

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Military EOD technical-manual illustration: warm off-white paper #EFEADB,
// crisp uniform black ink #1B1A16, hatching-only shading, stippled sand,
// flat olive #6C6D42 & sand #D9C79C tints, ray-line accents, animate on twos.
const inkC='#1b1a16',paperC='#efeadb',oliveC='#6c6d42',sandC='#d9c79c',rustC='#a63224'
const t2=Math.floor(time*12)/12
const hatchRect=(x,y,w,h,step=6,ang=.65,col='#1b1a1677')=>{
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  const diag=w+h
  for(let d=-diag;d<diag;d+=step){
    line(x+d,y-10,x+d-h*ang,y+h+10,col,.85)
  }
  c.restore()
}
const rayBurst=(rx,ry,r1,r2,n=12,col=inkC,lw=1.4)=>{
  for(let k=0;k<n;k++){
    const a=k*pi*2/n+.18
    line(rx+cos(a)*r1,ry+sin(a)*r1,rx+cos(a)*r2,ry+sin(a)*r2,col,lw)
  }
}
const callout=(num,cx,cy,tx,ty,prog)=>{
  if(prog<.02)return
  const lx=cx+(tx-cx)*prog,ly=cy+(ty-cy)*prog
  line(cx,cy,lx,ly,inkC,1.4)
  dot(lx,ly,3.2,inkC)
  dot(cx,cy,13,paperC);ring(cx,cy,13,inkC,1.8)
  text(String(num),cx,cy+4.5,12,inkC,'Menlo',800)
}
const drawPaperBase=(secLabel,figLabel)=>{
  bg(paperC)
  // Faint engineering grid
  for(let gx=24;gx<960;gx+=24)line(gx,0,gx,540,'#8c846e26',.7)
  for(let gy=24;gy<540;gy+=24)line(0,gy,960,gy,'#8c846e26',.7)
  frameBox(24,20,912,500,inkC,2.4);frameBox(30,26,900,488,inkC,.9)
  // Black chapter header card & title strip
  box(30,26,216,34,inkC)
  text(secLabel,138,48,12.5,paperC,'Menlo',800)
  box(246,26,684,34,'#d9c79c55')
  line(30,60,930,60,inkC,1.8)
  text(figLabel,588,48,12.5,inkC,'Menlo',700)
}
if(time<1.95){
  // Beat 1: Full-page US Army EOD Manual — FIG. 4-6 THE LONG WALK
  const zoom1=1+phase(0,1.95)*.08
  drawPaperBase('TM 9-1385 · SEC IV','FIG. 4-6  //  155MM DAISY-CHAIN IED APPROACH & RENDER-SAFE')
  // Main 1-point perspective Baghdad street plate (left 63%)
  const mx=42,my=72,mw=582,mh=368
  box(mx,my,mw,mh,'#f6f1e2');frameBox(mx,my,mw,mh,inkC,1.8)
  c.save();c.beginPath();c.rect(mx,my,mw,mh);c.clip()
  c.translate(mx+mw/2,my+mh/2);c.scale(zoom1,zoom1);c.translate(-(mx+mw/2),-(my+mh/2))
  // Flat sand horizon & sky hatching
  box(mx,my+164,mw,mh-164,sandC+'88')
  const vx=mx+286,vy=my+164
  // Perspective Baghdad buildings left & right
  path(`M${mx} ${my+52}L${vx-58} ${vy-38}V${vy}H${mx}Z`,'#e5d8b8')
  path(`M${mx} ${my+52}L${vx-58} ${vy-38}V${vy}H${mx}Z`,inkC,1.5)
  path(`M${mx+mw} ${my+38}L${vx+64} ${vy-44}V${vy}H${mx+mw}Z`,'#dfd2b2')
  path(`M${mx+mw} ${my+38}L${vx+64} ${vy-44}V${vy}H${mx+mw}Z`,inkC,1.5)
  hatchRect(mx,my+56,120,108,7,.4,'#1b1a1644')
  hatchRect(mx+mw-130,my+42,130,122,7,-.4,'#1b1a1644')
  // Perspective windows + utility poles + sagging wires
  for(let k=0;k<4;k++){
    const f=k/4,lx=mx+24+f*172,ly=my+88+f*46,bw=34*(1-f*.55),bh=36*(1-f*.55)
    box(lx,ly,bw,bh,inkC);box(lx+3,ly+3,bw-6,bh-6,'#d9c79c')
    const rx=mx+mw-54-f*174,ry=my+78+f*52
    box(rx,ry,bw,bh,inkC)
    line(mx+16+f*205,my+26+f*110,mx+16+f*205,vy+20-f*14,inkC,1.5-f*.4)
  }
  path(`M${mx} ${my+32}Q${vx-90} ${my+118} ${vx-22} ${vy-18}`,inkC,1)
  path(`M${mx+mw} ${my+26}Q${vx+95} ${my+108} ${vx+24} ${vy-18}`,inkC,1)
  // One-point perspective dirt road + dense stippled desert sand
  path(`M${mx+48} ${my+mh}L${vx-26} ${vy}H${vx+26}L${mx+mw-42} ${my+mh}Z`,'#ebe2cb')
  line(mx+48,my+mh,vx-26,vy,inkC,1.5);line(mx+mw-42,my+mh,vx+26,vy,inkC,1.5)
  for(let s=0;s<620;s++){
    const sx=mx+6+rand(s*7)*(mw-12),sy=vy+4+rand(s*11)*(mh-168)
    dot(sx,sy,.9+rand(s)*.9,inkC)
  }
  // Six half-buried 155mm artillery shells daisy-chained in foreground dirt
  const shells=[[158,392,-.42],[226,374,-.24],[312,388,.12],[408,370,.32],[476,396,.48],[264,412,.06]]
  path('M162 396Q244 360 318 390Q396 362 478 398',inkC,2)
  path('M166 399Q248 368 320 395Q400 368 482 401',rustC,1.6)
  shells.forEach(([sx,sy,ang])=>{
    local(sx,sy,ang,()=>{
      path('M-26 -10H14Q28 -9 34 0Q28 9 14 10H-26Z',oliveC)
      path('M-26 -10H14Q28 -9 34 0Q28 9 14 10H-26Z',inkC,1.6)
      line(10,-9,10,9,inkC,1.2);box(33,-4,7,8,sandC);frameBox(33,-4,7,8,inkC,1.2)
    })
  })
  // Approaching EOD Bomb-Suit Technician (animated on twos!)
  const walkStep=t2*4.5,sc=.78+t2*.14
  const tx=vx-6,ty=vy+96+t2*26
  local(tx,ty,0,()=>{
    c.scale(sc,sc)
    const swing=sin(walkStep)*8
    // Heavy olive bomb-suit legs
    path(`M-18 20L${-20-swing*.4} 68H${-4-swing*.4}L-2 20Z`,oliveC);path(`M-18 20L${-20-swing*.4} 68H${-4-swing*.4}L-2 20Z`,inkC,1.8)
    path(`M4 20L${6+swing*.4} 68H${22+swing*.4}L18 20Z`,oliveC);path(`M4 20L${6+swing*.4} 68H${22+swing*.4}L18 20Z`,inkC,1.8)
    // Bulky ballistic torso + collar plate
    path('M-34 -34H34L28 24H-28Z',oliveC);path('M-34 -34H34L28 24H-28Z',inkC,2)
    box(-24,-22,48,24,sandC);frameBox(-24,-22,48,24,inkC,1.4)
    hatchRect(-28,-2,56,22,5,.5,'#1b1a1655')
    // Arms holding wire cutters
    path(`M-34 -26L-44 ${10+swing*.3}L-28 ${14+swing*.3}L-24 -20Z`,oliveC);path(`M-34 -26L-44 ${10+swing*.3}L-28 ${14+swing*.3}L-24 -20Z`,inkC,1.8)
    path(`M34 -26L46 ${8-swing*.3}L30 ${14-swing*.3}L24 -20Z`,oliveC);path(`M34 -26L46 ${8-swing*.3}L30 ${14-swing*.3}L24 -20Z`,inkC,1.8)
    // Helmet & visor
    path('M-22 -40Q-24 -74 0 -76Q24 -74 22 -40Z',oliveC);path('M-22 -40Q-24 -74 0 -76Q24 -74 22 -40Z',inkC,2)
    box(-15,-60,30,16,'#d8d2be',3);frameBox(-15,-60,30,16,inkC,1.6)
    line(-11,-54,11,-54,inkC,1)
  })
  // Sun glare drawn strictly as crisp ray lines (no digital glow)
  rayBurst(mx+76,my+42,10,28,12,inkC,1.1)
  c.restore()
  // Right column: Exploded 155mm mini-diagram + CAUTION box + Parts Table
  const rx=638,rw=280
  box(rx,72,rw,32,inkC);text('! CAUTION: MULTI-LEAD IED',rx+rw/2,93,11.5,paperC,'Menlo',800)
  frameBox(rx,104,rw,176,inkC,1.6);box(rx,104,rw,176,'#f6f1e2')
  // Dash-dot centerline
  c.save();c.setLineDash([12,4,2,4]);line(rx+16,192,rx+rw-16,192,inkC,1.2);c.restore()
  const exShift=Math.floor(phase(.2,1.6)*6)*3
  local(rx+92-exShift*.4,192,0,()=>{
    path('M-52 -24H36Q64 -22 76 0Q64 22 36 24H-52Z',oliveC)
    path('M-52 -24H36Q64 -22 76 0Q64 22 36 24H-52Z',inkC,1.8)
    box(-42,-24,14,48,sandC);frameBox(-42,-24,14,48,inkC,1.4)
    hatchRect(-48,4,104,19,5,.6)
  })
  local(rx+214+exShift*.7,192,0,()=>{
    path('M-24 -12H12L28 0L12 12H-24Z',sandC);path('M-24 -12H12L28 0L12 12H-24Z',inkC,1.8)
  })
  callout(1,rx+54,132,rx+78,172,phase(.2,.8))
  callout(2,rx+228,132,rx+218,180,phase(.5,1.1))
  text('EXPLODED AXIS (SCALE 1:6)',rx+rw/2,266,10,inkC,'Menlo',700)
  // Parts Table
  frameBox(rx,292,rw,148,inkC,1.6)
  box(rx,292,rw,24,sandC);line(rx,316,rx+rw,316,inkC,1.4)
  text('PARTS LIST · M107 155MM',rx+rw/2,308,10.5,inkC,'Menlo',800)
  const partsRows=['(1) 155MM HE PROJECTILE BODY','(2) POINT-DETONATING FUZE','(3) TWISTED PRIMARY LEAD','(4) SECONDARY SHUNT LOOP']
  partsRows.forEach((pr,idx)=>{
    const py=338+idx*25
    line(rx,py+9,rx+rw,py+9,'#1b1a1633',.8)
    text(pr,rx+rw/2,py,9.5,idx===2?rustC:inkC,'Menlo',700)
  })
  // Bottom procedure status strip
  box(42,452,876,46,'#d9c79c66');frameBox(42,452,876,46,inkC,1.6)
  text('STEP 1: APPROACH ALONG CLEARED TRACK  |  STEP 2: ISOLATE FUZE  |  STEP 3: SEVER PRIMARY LEAD',480,480,11.5,inkC,'Menlo',700)
}else if(time<3.75){
  // Beat 2: Enlarged Technical Inset Cut — Exploded 155mm IED Wiring & Ticking Mechanical Timer
  const st=time-1.95
  const slideSep=Math.floor(ease(st/1.35)*8)/8
  drawPaperBase('FIG. 4-12 · DETAIL','EXPLODED SCHEMATIC  //  155MM ARTILLERY SHELL IED WIRING')
  // Dash-dot mechanical centerline across entire plate
  c.save();c.setLineDash([18,6,3,6]);line(56,266,904,266,inkC,1.5);c.restore()
  // Exploded Shell Body (left-center)
  const bodyX=252-slideSep*38
  local(bodyX,266,0,()=>{
    path('M-162 -64H88Q168 -60 208 0Q168 60 88 64H-162Z',oliveC+'cc')
    path('M-162 -64H88Q168 -60 208 0Q168 60 88 64H-162Z',inkC,2.4)
    box(-136,-64,28,128,sandC);frameBox(-136,-64,28,128,inkC,1.8)
    line(84,-63,84,63,inkC,1.8);line(144,-46,144,46,inkC,1.6)
    hatchRect(-160,12,332,50,6,.6,'#1b1a1688')
    box(-74,-22,126,44,'#f5efe0');frameBox(-74,-22,126,44,inkC,1.4)
    text('155MM HE M107',-11,4,13,inkC,'Menlo',800)
  })
  // Exploded Booster Cup + Point-Detonating Nose Fuze sliding right along axis
  const fuzeX=538+slideSep*36
  local(fuzeX,266,0,()=>{
    box(-54,-24,38,48,sandC);frameBox(-54,-24,38,48,inkC,1.8)
    hatchRect(-52,2,34,20,4,.5)
    path('M-10 -30H34L78 -10V10L34 30H-10Z',sandC);path('M-10 -30H34L78 -10V10L34 30H-10Z',inkC,2.2)
    for(let th=-24;th<=24;th+=8)line(-10,th,8,th,inkC,1.2)
    box(78,-10,26,20,oliveC);frameBox(78,-10,26,20,inkC,1.8)
    // Twisted primary (red) & secondary (black) detonation wiring looping to timer
    path('M104 -5Q152 -10 158 58Q162 128 88 134',rustC,3.2)
    path('M104 5Q172 16 164 82Q156 144 88 144',inkC,2.6)
    // Detonator blasting cap & terminal block
    box(-20,122,108,34,oliveC+'99');frameBox(-20,122,108,34,inkC,2)
    for(let b=0;b<4;b++)box(-10+b*24,128,12,22,sandC)
    text('RELAY BLOCK',34,174,10.5,inkC,'Menlo',800)
  })
  // Mechanical Analog EOD Timer Dial on right (ticking on twos!)
  const secsLeft=Math.max(2,8-Math.floor(st*3.2))
  local(802,216,0,()=>{
    frameBox(-96,-116,192,262,inkC,1.8);box(-96,-116,192,28,inkC)
    text('DETONATION TIMER',0,-98,10.5,paperC,'Menlo',800)
    dot(0,-6,62,'#f7f2e3');ring(0,-6,62,inkC,2.4);ring(0,-6,52,oliveC,1.4)
    for(let tk=0;tk<12;tk++){
      const a=tk*pi/6
      line(44*cos(a),-6+44*sin(a),54*cos(a),-6+54*sin(a),inkC,tk%3===0?2.2:1.2)
    }
    const handAng=-pi/2+(8-secsLeft)*(pi/6)+(Math.floor(t2*4)%2)*.06
    line(0,-6,44*cos(handAng),-6+44*sin(handAng),rustC,2.8)
    dot(0,-6,5,inkC)
    box(-68,78,136,42,inkC)
    text('00:0'+secsLeft,0,106,24,secsLeft<=3?'#f5c542':paperC,'Menlo',800)
    if(secsLeft<=4)rayBurst(0,-6,66,76,8,rustC,1.4)
  })
  // Circled leader callouts snapping in
  callout(1,148,118,196,204,phase(2.0,2.45))
  callout(2,394,116,418,224,phase(2.2,2.65))
  callout(3,558,118,574,238,phase(2.4,2.85))
  callout(4,678,134,668,262,phase(2.6,3.05))
  // Stippled sand ground strip at bottom
  box(42,422,876,80,sandC+'66');line(42,422,918,422,inkC,1.8)
  for(let i=0;i<360;i++)dot(48+rand(i*5)*864,428+rand(i*13)*68,1,inkC)
  box(58,440,378,44,paperC);frameBox(58,440,378,44,inkC,1.8)
  text('WARNING: TRACE RED PRIMARY LEAD BEFORE CUT',247,467,11,rustC,'Menlo',800)
}else{
  // Beat 3: Climax Close-Up — Wire Cutters Snip the Primary Detonator Lead!
  const st=time-3.75
  const cutP=ease((st-.45)/.32)
  const pullback=phase(4.85,5.95)
  const loupeS=1.08-pullback*.14
  drawPaperBase('FIG. 4-14 · ACTION','CLOSE-UP INTERVENTION  //  PRIMARY TRIGGER SEVERANCE')
  // Enlarged technical circle loupe framing the wire-cut point
  dot(480,282,192,'#f7f2e4');ring(480,282,192,inkC,3);ring(480,282,182,inkC,1)
  c.save();c.beginPath();c.arc(480,282,180,0,pi*2);c.clip()
  c.translate(480,282);c.scale(loupeS,loupeS);c.translate(-480,-276)
  // Background close-up of exposed 155mm fuze nose & stippled sand
  box(280,356,400,120,sandC+'88');line(280,356,680,356,inkC,1.8)
  for(let i=0;i<220;i++)dot(294+rand(i*7)*372,364+rand(i*13)*100,1.1,inkC)
  path('M276 238H378L422 260V296L378 318H276Z',oliveC+'cc')
  path('M276 238H378L422 260V296L378 318H276Z',inkC,2.4)
  hatchRect(278,282,136,34,6,.6)
  // Secondary black bypass wire (stays intact below)
  path('M422 292Q512 314 668 296',inkC,3.5)
  // Primary Red Detonation Lead — taut before snap, recoils into two sprung curls after snap!
  const recoil=cutP
  if(recoil<.5){
    path('M422 268Q516 262 668 272',rustC,5.2)
    path('M422 268Q516 262 668 272',inkC,1.2)
  }else{
    const spr=(recoil-.5)*2
    path(`M422 268Q462 ${266-spr*22} ${492-spr*16} ${244-spr*18}`,rustC,5)
    path(`M668 272Q596 ${272+spr*24} ${544+spr*18} ${296+spr*22}`,rustC,5)
    // Crisp ink mechanical SNAP ray-burst!
    rayBurst(516,268,14+spr*10,38+spr*24,14,rustC,2.2)
    rayBurst(516,268,18,52+spr*12,8,inkC,1.4)
  }
  // Heavy EOD Insulated Wire Cutters (jaws closing on twos!)
  const jawAng=.36*(1-Math.min(1,Math.floor(phase(3.8,4.35)*6)/6))
  local(516,268,-.18,()=>{
    // Upper jaw & olive handle
    local(0,0,-jawAng,()=>{
      path('M-22 -24L18 -2L12 -18L-16 -36Z','#b8b2a2');path('M-22 -24L18 -2L12 -18L-16 -36Z',inkC,2.2)
      path('M-22 -24L-142 -78L-132 -98L-14 -36Z',oliveC);path('M-22 -24L-142 -78L-132 -98L-14 -36Z',inkC,2.2)
    })
    // Lower jaw & olive handle
    local(0,0,jawAng,()=>{
      path('M-22 24L18 2L12 18L-16 36Z','#b8b2a2');path('M-22 24L18 2L12 18L-16 36Z',inkC,2.2)
      path('M-22 24L-142 78L-132 98L-14 36Z',oliveC);path('M-22 24L-142 78L-132 98L-14 36Z',inkC,2.2)
    })
    dot(-16,0,10,sandC);ring(-16,0,10,inkC,2.2);dot(-16,0,3.5,inkC)
  })
  c.restore()
  // Left status panel: Frozen Timer & Procedure Checklist
  frameBox(44,86,216,388,inkC,1.8);box(44,86,216,32,inkC)
  text('VERIFY SEQUENCE',152,107,11.5,paperC,'Menlo',800)
  box(62,134,180,54,inkC)
  text(cutP>.5?'00:01 [HALT]':'00:02 [LIVE]',152,168,18,cutP>.5?'#a8c474':'#f0c050','Menlo',800)
  const chk=['[X] 1. ISOLATE FUZE','[X] 2. IDENTIFY LEAD','[X] 3. CLAMP CUTTERS',cutP>.5?'[X] 4. CIRCUIT OPEN':'[ ] 4. SEVER PRIMARY']
  chk.forEach((ck,i)=>{
    text(ck,152,226+i*36,11.5,i===3&&cutP>.5?oliveC:inkC,'Menlo',700)
  })
  // Right status panel: Stencil confirmation stamp
  frameBox(700,86,216,388,inkC,1.8);box(700,86,216,32,sandC);line(700,118,916,118,inkC,1.5)
  text('ORDNANCE STATUS',808,107,11.5,inkC,'Menlo',800)
  text('M107 155MM HE',808,154,12,inkC,'Menlo',800)
  text('SHUNT: BYPASSED',808,182,11,inkC,'Menlo',700)
  text(cutP>.5?'FUZE: DISARMED':'FUZE: ARMED',808,210,11.5,cutP>.5?oliveC:rustC,'Menlo',800)
  if(cutP>.55){
    local(808,324,-.12,()=>{
      box(-84,-34,168,68,oliveC+'28')
      frameBox(-84,-34,168,68,oliveC,3);frameBox(-78,-28,156,56,oliveC,1.2)
      text('RENDER-SAFE',0,-4,17,oliveC,'Menlo',800)
      text('CONFIRMED',0,18,14,inkC,'Menlo',800)
    })
  }
  callout(4,644,122,526,256,1)
}
noise(1800,'#3a322214')
```

### O83 · The King's Speech

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Painterly interiors where the wall carries the image (Danny Cohen & Eve Stewart, 2010):
// Beat 1: Lionel Logue's cool grey-green peeling plaster consulting room
// Beat 2: Close-up BBC Marconi ribbon mic in diamond-tufted antique gold wall, stutter -> smooth
// Beat 3: Wide asymmetrical 1939 broadcast room, ON AIR glowing, Bertie & Logue conducting
const drawBrushVeil=(w=960,h=540,alpha=.055)=>{
  for(let i=0;i<220;i++){
    const bx=rand(i*7)*w,by=rand(i*13)*h,bw=10+rand(i*19)*24
    box(bx,by,bw,2.4,i%2?`rgba(255,244,218,${alpha})`:`rgba(24,18,12,${alpha})`,1)
  }
}
const drawTuftedGoldWall=(ox,oy,w,h)=>{
  const wg=c.createLinearGradient(ox,oy,ox+w,oy+h)
  wg.addColorStop(0,'#4f3416');wg.addColorStop(.45,'#875f26');wg.addColorStop(.78,'#6c481c');wg.addColorStop(1,'#3a2610')
  box(ox,oy,w,h,wg)
  const step=52
  for(let gx=ox-step;gx<ox+w+step;gx+=step){
    for(let gy=oy-step;gy<oy+h+step;gy+=step){
      const cx=gx+(Math.floor((gy-oy)/step)%2?step/2:0)
      path(`M${cx} ${gy-step/2}L${cx+step/2} ${gy}L${cx} ${gy+step/2}L${cx-step/2} ${gy}Z`,'#c9a05028')
      line(cx,gy-step/2,cx+step/2,gy,'#2e1c0a66',1.3)
      line(cx+step/2,gy,cx,gy+step/2,'#2e1c0a66',1.3)
      line(cx,gy+step/2,cx-step/2,gy,'#e8c67a33',1.1)
      line(cx-step/2,gy,cx,gy-step/2,'#e8c67a2a',1.1)
      dot(cx,gy,3.4,'#2b1a09');dot(cx-.8,gy-.8,1.8,'#f3d68a')
    }
  }
}
const drawBBCMic=(mx,my,sc=1,glowA=1)=>{
  local(mx,my,0,()=>{
    c.scale(sc,sc)
    c.save();c.globalAlpha*=glowA;shade(0,0,170,'#f5c25c5c');c.restore()
    // Suspended top cable & floor stand
    line(0,-190,0,-88,'#241c14',3)
    box(-5,86,10,220,'#211c17');box(-2,86,3,220,'#d4a65277')
    // Outer brass suspension ring + 4 coiled tension springs
    ring(0,0,84,'#b88838',6);ring(0,0,78,'#f5db94',1.8)
    for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      line(sx*58,sy*58,sx*24,sy*26,'#c9ab70',2)
      for(let k=1;k<=4;k++)dot(sx*(58-k*8),sy*(58-k*8),2.2,'#fae5a8')
    }
    // Iconic 1939 BBC Marconi AXBT ribbon microphone casing
    box(-30,-52,60,104,'#23201d',16)
    frameBox(-26,-48,52,96,'#c9a05099',1.6)
    for(let sl=0;sl<8;sl++)box(-20,-34+sl*9,40,4.2,sl%2?'#d6c49e':'#807158',2)
    box(-18,32,36,13,'#c9a050',2)
    text('BBC',0,41.5,9,'#1f170f','Georgia',800)
  })
}
const drawVoiceWaves=(x0,x1,cy,stutterAmt,ampScale)=>{
  for(let w=0;w<6;w++){
    c.beginPath()
    const spread=(w-2.5)*11
    for(let x=x0;x<=x1;x+=4){
      const nx=(x-x0)/(x1-x0)
      const env=sin(nx*pi)*Math.exp(-Math.pow((nx-.5)/.38,2))
      const smoothY=sin(x*.026-time*4.2+w*.65)*24*env*ampScale
      const spikeGate=Math.abs(sin(x*.09+time*8.5+w))>.74?1:.18
      const stutterY=(sin(x*.19-time*11+w*1.7)*22*spikeGate+(rand(Math.floor(x/6)+w*97)-.5)*28*spikeGate)*env*ampScale
      const y=cy+spread+smoothY*(1-stutterAmt)+stutterY*stutterAmt
      if(x===x0)c.moveTo(x,y);else c.lineTo(x,y)
    }
    c.strokeStyle=w===2||w===3?'rgba(255,228,148,.82)':'rgba(218,172,82,.42)'
    c.lineWidth=w===2||w===3?2.1:1.15
    c.stroke()
  }
}
if(time<1.85){
  // Beat 1: Lionel Logue's Harley Street Consulting Room — massive worn grey-green painterly wall
  const push=1+phase(0,1.85)*.08
  c.save();c.translate(420,270);c.scale(push,push);c.translate(-420,-270)
  bg(grad('#556b65','#384a46'))
  // Irregular worn plaster patches (< 1/3 of wall): pale blue, dusty pink, ochre, plaster
  const patches=[
    [220,148,136,82,'#7b949c44'],[312,188,96,54,'#b88b8240'],[604,132,148,94,'#b89c6a38'],
    [682,196,86,62,'#d6ceb836'],[454,234,110,48,'#6a828640'],[268,266,78,42,'#c7b89c30']
  ]
  patches.forEach(([px,py,pw,ph,col],i)=>{
    path(`M${px-pw/2} ${py}Q${px-pw*.3} ${py-ph*.6} ${px+pw*.2} ${py-ph*.45}Q${px+pw*.55} ${py-ph*.1} ${px+pw*.42} ${py+ph*.45}Q${px} ${py+ph*.55} ${px-pw*.45} ${py+ph*.35}Z`,col)
  })
  // Subtle damp lines & hairline plaster cracks
  for(let k=0;k<9;k++){
    const cx=160+k*86,cy=40+rand(k*7)*120
    path(`M${cx} ${cy}Q${cx+12} ${cy+68} ${cx-8} ${cy+148}`,'#23302c44',1)
  }
  // Tall Georgian sash window at far left casting dusty diagonal daylight
  box(0,0,118,396,'#28322e');box(14,22,88,350,'#a8bbb0')
  line(58,22,58,372,'#28322e',5);line(14,142,102,142,'#28322e',5);line(14,260,102,260,'#28322e',5)
  path('M102 22L368 0L520 426L102 372Z','rgba(246,238,214,.11)')
  // Wainscoting & timber floor
  box(0,418,960,122,'#2a231c');line(0,418,960,418,'#6b604f',4);line(0,425,960,425,'#171310',2)
  // Asymmetrical composition: Bertie seated quietly at left edge of worn leather sofa
  local(226,396,0,()=>{
    box(-112,-76,224,78,'#4f3422',10);box(-118,-56,28,62,'#3f2819',8);box(90,-56,28,62,'#3f2819',8)
    box(-92,-30,184,28,'#63422c',6);box(-96,2,12,24,'#211710');box(84,2,12,24,'#211710')
    // King George VI seated off-center on left cushion holding script
    local(-38,-32,0,()=>{
      path('M-22 28L-18 -34Q0 -42 18 -34L22 28Z','#23252c')
      path('M-5 -34L0 -10L5 -34Z','#ece7da');line(0,-32,0,-12,'#5e2422',3)
      dot(0,-52,13,'#d9b596');path('M-13 -54Q-10 -68 4 -66Q15 -66 13 -54Q2 -60 -13 -54Z','#3d2c20')
      box(14,-14,22,28,'#efe8d4',1);line(18,-6,32,-6,'#6e6556',1);line(18,0,30,0,'#6e6556',1)
    })
  })
  // Brass-horn gramophone on small table to the right
  local(742,374,0,()=>{
    box(-38,24,76,8,'#3a2516');box(-30,32,8,44,'#26180f');box(22,32,8,44,'#26180f')
    box(-28,-4,56,28,'#543620',2);box(-20,-10,40,6,'#1a1816')
    path('M-8 -10Q-4 -42 12 -52L54 -84Q68 -66 56 -34L14 -28Z','#c9a050')
    c.beginPath();c.ellipse(55,-59,10,26,-.24,0,pi*2);c.fillStyle='#5c3d16';c.fill()
    c.strokeStyle='#f0cf7d';c.lineWidth=1.6;c.stroke()
  })
  drawBrushVeil(960,540,.06)
  c.restore()
}else if(time<3.95){
  // Beat 2: Close-Up Inside 1939 BBC Studio — ON AIR lights up, stutter waves fight to steady
  const st=time-1.85
  const push2=1+phase(1.85,3.95)*.11
  const onAir=phase(2.05,2.45)
  const stutter=1-phase(2.45,3.82)*.92
  c.save();c.translate(540,270);c.scale(push2,push2);c.translate(-540,-270)
  drawTuftedGoldWall(-60,-40,1080,620)
  // Warm golden aura behind the suspended microphone
  shade(572,278,280,'#f2b84b44')
  // Oscilloscope voice waves sweeping across wall (jagged stutter -> smoother)
  drawVoiceWaves(40,920,282,stutter,.88)
  // Large off-center BBC Marconi ribbon microphone
  drawBBCMic(572,282,1.28,1)
  // King's dark profile at left edge leaning toward the mic
  local(168,324,0,()=>{
    path('M-96 220L-86 38Q-44 10 18 28L46 220Z','#1c1b1e')
    path('M-4 32L14 78L28 32Z','#efe8d4')
    path('M-44 -76Q-46 -138 14 -138Q64 -136 62 -76L72 -58L58 -52L60 -32Q54 -14 34 -12L24 28H-26Z','#c8a182')
    path('M-46 -78Q-48 -144 16 -144Q54 -144 62 -106Q22 -118 -14 -94L-28 -54Z','#32241a')
    // Subtle small brass royal lapel emblem on coat
    dot(18,86,4,'#d9ad54')
  })
  // Glowing red ON AIR box above
  local(572,62,0,()=>{
    box(-78,-20,156,40,'#1c1310',4);frameBox(-78,-20,156,40,'#c9a050',2)
    if(onAir>.08){
      c.save();c.globalAlpha*=onAir;shade(0,0,86,'#e82a208c');c.restore()
      box(-72,-14,144,28,`rgba(196,26,22,${(.25+.75*onAir).toFixed(2)})`,2)
    }
    text('ON AIR',0,6,16,onAir>.4?'#fff2d6':'#69463e','Georgia',700)
  })
  drawBrushVeil(960,540,.05)
  c.restore()
}else{
  // Beat 3: Iconic Medium-Wide 1939 Broadcast Room — Hero 4.6s Composition + Breathing Follow-Through
  const st=time-3.95
  const pull=1.08-phase(3.95,5.95)*.12
  c.save();c.translate(480,264);c.scale(pull,pull);c.translate(-480,-264)
  drawTuftedGoldWall(-60,-40,1080,500)
  // Left dark paneled broadcast control window peeking in
  box(0,0,106,426,'#241911');box(14,76,74,234,'#3c4e4a');frameBox(14,76,74,234,'#7a5b2c',2)
  // Studio mahogany wainscoting & carpet floor
  box(0,424,960,136,'#261a10');line(0,424,960,424,'#a88240',3.5);line(0,432,960,432,'#140d07',2)
  // Central warm golden studio aura + smooth steady golden harmonic voice ribbons
  shade(480,256,310,'#f0b84b3c')
  const smoothAmp=.78+.22*sin(st*2.4)
  drawVoiceWaves(64,904,264,0,smoothAmp)
  // Radiant ON AIR studio beacon
  local(480,58,0,()=>{
    box(-74,-18,148,36,'#1a120f',4);frameBox(-74,-18,148,36,'#c9a050',2)
    shade(0,0,84,'#e82c2466');box(-68,-12,136,24,'#c41e18',2)
    text('ON AIR',0,5.5,15,'#fff4dc','Georgia',700)
  })
  // Center spring-suspended BBC Marconi microphone
  drawBBCMic(480,262,.98,1)
  // King George VI standing poised on the left holding typed broadcast speech
  local(248,392,0,()=>{
    path('M-34 38L-26 -86Q0 -96 26 -86L34 38Z','#1c1f29')
    path('M-8 -86L0 -52L8 -86Z','#f5efe0');line(0,-84,0,-54,'#6e1e20',3.5)
    dot(0,-112,17,'#dfb998');path('M-17 -115Q-14 -134 2 -132Q19 -132 17 -115Q4 -123 -17 -115Z','#3b2a1e')
    // Raised hands holding crisp typed speech pages
    path('M24 -64L56 -48','#1c1f29',9)
    box(52,-68,30,38,'#f5efe0',1.5);line(57,-58,76,-58,'#786c58',1.2);line(57,-50,74,-50,'#786c58',1.2);line(57,-42,76,-42,'#786c58',1.2)
  })
  // Lionel Logue standing right gently beating orchestral rhythm with his hand
  local(724,394,0,()=>{
    const beatY=sin(time*4.2)*16
    path('M-34 36L-28 -88Q0 -98 28 -88L34 36Z','#3a3026')
    path('M-8 -88L0 -56L8 -88Z','#efe8d4');line(0,-86,0,-58,'#4f341c',3.5)
    dot(0,-114,17,'#d9b292');path('M-16 -118Q-14 -135 2 -134Q18 -134 16 -118Q2 -124 -16 -118Z','#8f877b')
    path(`M-26 -64L-62 ${-54+beatY}`,'#3a3026',9);dot(-65,-54+beatY,5.5,'#d9b292')
    path(`M24 -64L54 ${-48-beatY*.5}`,'#3a3026',9);dot(57,-48-beatY*.5,5,'#d9b292')
  })
  // Subtle golden dust motes floating through studio light
  for(let m=0;m<28;m++){
    const mx=(rand(m*11)*960+time*14)%960,my=70+rand(m*19)*340+sin(time*1.4+m)*8
    dot(mx,my,1.4+rand(m)*1.4,'#ffe49944')
  }
  drawBrushVeil(960,540,.05)
  c.restore()
  text('3 SEPTEMBER 1939 · LONDON BROADCASTING HOUSE',480,506,12.5,'#e7dfd199','Georgia',600)
}
noise(2000,'#fff2cc10')
```

### O84 · The Artist

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Modern homage to 1927 silent film (Guillaume Schiffman, The Artist, 2011):
// Crisp luminous B&W inside authentic 1.33 (4:3) pillarbox, grey halation, ±3% flicker,
// fine silver grain, NO sepia tint; terracotta #D97757 ONLY on the hero's lapel rose accent.
const flick=.97+.03*sin(time*29)*cos(time*17)
const frameL=120,frameW=720,frameT=12,frameH=516
bg('#050507')
const drawDecoBorder=()=>{
  frameBox(frameL+20,frameT+20,frameW-40,frameH-40,'#eceae4',2.2)
  frameBox(frameL+30,frameT+30,frameW-60,frameH-60,'#d4d2cc88',1)
  const corners=[
    [frameL+30,frameT+30,1,1],[frameL+frameW-30,frameT+30,-1,1],
    [frameL+30,frameT+frameH-30,1,-1],[frameL+frameW-30,frameT+frameH-30,-1,-1]
  ]
  corners.forEach(([cx,cy,sx,sy])=>{
    local(cx,cy,0,()=>{
      c.scale(sx,sy)
      for(let k=0;k<6;k++)line(0,0,42*cos(k*.314),42*sin(k*.314),'#f2f0ea99',1.3)
      path('M0 0L18 0L18 18L0 18Z','#0b0b0d');frameBox(0,0,18,18,'#f0eee8',1.5)
      path('M6 6L12 6L12 12L6 12Z','#eceae4')
    })
  })
}
const drawDancer=(dx,dy,bowAmt,dancePhase,sc=1)=>{
  local(dx,dy,0,()=>{
    c.scale(sc,sc)
    const stepL=sin(dancePhase)*18*(1-bowAmt)
    const stepR=-sin(dancePhase)*18*(1-bowAmt)
    const lean=bowAmt*.34
    // Crisp black tuxedo trousers & tap shoes
    line(-9,-2,-12+stepL,-54,'#0a0a0c',8.5);line(9,-2,14+stepR,-54,'#0a0a0c',8.5)
    box(-19+stepL,-5,15,6,'#f0eee8',2);box(7+stepR,-5,15,6,'#f0eee8',2)
    // Tailcoat torso leaning gracefully on bow
    local(0,-54,lean,()=>{
      path('M-22 4L-18 -54H18L24 4L11 -8H-11Z','#0a0a0c')
      path('M-24 2L-30 22L-12 6Z','#0a0a0c');path('M24 2L30 22L12 6Z','#0a0a0c')
      // Crisp luminous white wing-collar shirt front & black bowtie
      path('M-10 -52L0 -20L10 -52Z','#f7f6f2')
      path('M-9 -48L0 -44L9 -48L9 -41L0 -44L-9 -41Z','#0a0a0c')
      // Sole color in the entire B&W film: terracotta #D97757 silk lapel rose
      dot(-11,-34,4.2,'#d97757');dot(-11,-34,1.6,'#f2a88d')
      // Head
      dot(0,-68,13,'#dedcd6')
      path('M-13 -70Q-12 -84 2 -83Q14 -83 13 -70Q2 -76 -13 -70Z','#0a0a0c')
      // Left arm + white-tipped ebony cane
      path(`M-17 -44L-46 ${-22+sin(dancePhase)*6}`,'#0a0a0c',5.5)
      line(-46,-22+sin(dancePhase)*6,-66,48,'#0d0d10',2.8)
      line(-46,-22+sin(dancePhase)*6,-50,-10,'#f4f2ec',2.8)
      // Right arm sweeping silk top hat aloft!
      const hatX=34+bowAmt*18,hatY=-76-bowAmt*8+cos(dancePhase)*6
      path(`M17 -44L${hatX} ${hatY+18}`,'#0a0a0c',5.5)
      local(hatX,hatY,.28+bowAmt*.4,()=>{
        box(-18,-3,36,4.5,'#0a0a0c',1);box(-12,-25,24,23,'#0a0a0c',1)
        line(-12,-6,12,-6,'#eceae4',2.2)
      })
    })
  })
}
const drawTerrier=(tx,ty,hop)=>{
  local(tx,ty-hop,0,()=>{
    box(-14,-16,28,13,'#f2f0ea',5);dot(14,-21,8,'#f2f0ea')
    path('M10 -26L14 -32L18 -24Z','#161618');dot(19,-21,2.2,'#111114')
    box(-4,-16,11,8,'#1a1a1d',2)
    line(-10,-4,-12,6,'#f2f0ea',3.5);line(10,-4,13,6,'#f2f0ea',3.5)
    line(-14,-14,-22,-22,'#f2f0ea',2.8)
  })
}
c.save();c.beginPath();c.rect(frameL,frameT,frameW,frameH);c.clip()
if(time<1.85){
  // Beat 1: 1927 Grand Hollywood Proscenium & Tap Dance
  const push1=1+phase(0,1.85)*.1
  c.save();c.translate(480,290);c.scale(push1,push1);c.translate(-480,-290)
  box(frameL,frameT,frameW,frameH,grad('#323236','#101012',frameH))
  // Grand Art Deco proscenium arches & velvet side drapes
  for(let a=0;a<4;a++){
    c.beginPath();c.arc(480,330,290-a*34,pi,0)
    c.strokeStyle=a%2?'#d8d6d044':'#ffffff28';c.lineWidth=3-a*.4;c.stroke()
  }
  for(let d=0;d<5;d++){
    box(frameL+d*20,frameT,18,frameH,`rgba(${18+d*5},${18+d*5},${20+d*5},.92)`)
    box(frameL+frameW-18-d*20,frameT,18,frameH,`rgba(${18+d*5},${18+d*5},${20+d*5},.92)`)
  }
  // Twin glowing grey-halation stage spotlights (pure silver-grey, zero color!)
  shade(480,140,260,'#ffffff26')
  beam(260,frameT,128,440,'#ffffff1c',.24+.04*sin(time*2.2))
  beam(700,frameT,128,440,'#ffffff1c',-.24-.04*sin(time*2.2))
  // Gleaming mirror-like black Hollywood dance floor
  box(frameL,378,frameW,150,grad('#2b2b2f','#0a0a0c',150))
  line(frameL,378,frameL+frameW,378,'#eceae477',1.6)
  c.beginPath();c.ellipse(480,404,195,22,0,0,pi*2);c.fillStyle='#ffffff28';c.fill()
  const strideX=sin(time*3.8)*34
  // Soft floor reflection of dancer
  c.save();c.globalAlpha=.2;c.translate(462+strideX,402);c.scale(1,-.42)
  drawDancer(0,0,0,time*8.5,1.15);c.restore()
  // Hero tap dancer & joyful little terrier Uggie
  drawDancer(462+strideX,396,0,time*8.5,1.15)
  drawTerrier(586+strideX*.4,394,Math.abs(sin(time*9))*16)
  c.restore()
}else if(time<3.7){
  // Beat 2: Clean Silent-Film Cut to Ornate Art Deco Intertitle Card
  const cardP=phase(1.85,2.22)
  box(frameL,frameT,frameW,frameH,'#0b0b0d')
  shade(480,270,320,'#ffffff12')
  drawDecoBorder()
  c.save();c.globalAlpha=cardP*flick
  line(286,216,674,216,'#eceae466',1.1)
  dot(480,216,3.5,'#eceae4')
  const jitter=sin(frame*1.9)*.55
  text('“With pleasure!”',480,282+jitter,52,'#f7f6f1','Georgia',400)
  line(324,322,636,322,'#eceae466',1.1)
  dot(480,322,3.5,'#eceae4')
  text('HOLLYWOOD  ·  1927',480,378,13.5,'#c9c7c0','Georgia',600)
  c.restore()
}else{
  // Beat 3: Grand Premiere Stage Finale — THE END screen, standing ovation & sweeping curtain close!
  const st=time-3.7
  const bowP=phase(3.85,4.65)
  const curtP=phase(4.78,5.95)
  const pull3=1.06-phase(3.75,5.95)*.08
  c.save();c.translate(480,270);c.scale(pull3,pull3);c.translate(-480,-270)
  box(frameL,frameT,frameW,frameH,grad('#28282c','#0c0c0e',frameH))
  // Luminous silver cinema screen behind the stage reading THE END
  box(238,68,484,264,'#141416');frameBox(234,64,492,272,'#d6d4ce88',2.5)
  const scrG=c.createRadialGradient(480,192,24,480,192,265)
  scrG.addColorStop(0,'#e8e6e0');scrG.addColorStop(.68,'#9a9894');scrG.addColorStop(1,'#3a3a3d')
  box(246,76,468,248,scrG)
  text('THE END',480,172,54,'#141416','Georgia',700)
  text('KINOGRAPH STUDIOS · HOLLYWOOD',480,210,11,'#2a2a2d','Georgia',600)
  // Stage apron & radiant footlights with grey halation
  box(frameL,356,frameW,64,'#1d1d20');line(frameL,356,frameL+frameW,356,'#f0eee8aa',2)
  for(let fl=0;fl<9;fl++){
    const fx=186+fl*74
    shade(fx,364,34,'#ffffff26');dot(fx,362,3.2,'#f7f6f2')
  }
  // Star bowing gracefully in front of the glowing screen + Uggie at his heels
  drawDancer(472,374,bowP,time*2.5,1.18)
  drawTerrier(564,372,Math.abs(sin(time*5.5))*7*(1-curtP*.5))
  // Standing ovation backlit audience silhouettes in foreground
  box(frameL,434,frameW,96,'#08080a')
  for(let au=0;au<15;au++){
    const ax=146+au*48,clap=Math.abs(sin(time*11+au*1.3))*5
    dot(ax,454-clap*.3,11,'#0c0c0e');box(ax-15,465,30,44,'#0c0c0e',6)
    line(ax-11,472,ax-15,448-clap,'#16161a',4);line(ax+11,472,ax+15,448-clap,'#16161a',4)
    c.beginPath();c.arc(ax,454-clap*.3,11,pi*1.15,pi*1.85);c.strokeStyle='#e8e6e055';c.lineWidth=1.4;c.stroke()
  }
  // Heavy pleated velvet proscenium curtains sweeping inward from 4.8s -> 5.6s
  const cw=58+curtP*302
  for(let side of [-1,1]){
    const sx=side<0?frameL:frameL+frameW-cw
    box(sx,frameT,cw,frameH,'#121215')
    for(let pl=0;pl<cw;pl+=18){
      box(sx+pl,frameT,7,frameH,'#222226')
    }
    line(side<0?sx+cw:sx,frameT,side<0?sx+cw:sx,frameT+frameH,'#c9c7c066',2)
  }
  c.restore()
}
// Gentle silver-film flicker veil, fine grain & rare micro-dust flecks (no heavy scratches)
box(frameL,frameT,frameW,frameH,`rgba(255,255,255,${((flick-.94)*.32).toFixed(3)})`)
if(rand(frame*7)>.86)dot(200+rand(frame*3)*560,60+rand(frame*5)*420,1.4,'#ffffff55')
noise(1800,'#ffffff14')
c.restore()
// Crisp 1.33 pillarbox edges
line(frameL,0,frameL,540,'#242428',1.2);line(frameL+frameW,0,frameL+frameW,540,'#242428',1.2)
```

### O85 · Argo

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 1970s Jack Kirby comic storyboard page on aged newsprint #EEE2C2:
// Heavy tapered black brush ink #1C161A, CMYK Ben-Day 45° halftone dots
// (#1696CD cyan, #DE2C70 magenta, #FFD616 yellow), 1px misregistration,
// Kirby Krackle energy bubbles, NO smooth digital gradients!
const paper='#eee2c2',cyan='#1696cd',mag='#de2c70',yel='#ffd616',blk='#1c161a'
const benDay=(x,y,w,h,step,r,col)=>{
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  for(let gx=x-step;gx<x+w+step;gx+=step){
    for(let gy=y-step;gy<y+h+step;gy+=step){
      const ox=((Math.floor(gy/step)%2)*step)/2
      dot(gx+ox,gy,r,col)
    }
  }
  c.restore()
}
const kirbyKrackle=(cx,cy,radX,radY,count,seed)=>{
  for(let k=0;k<count;k++){
    const a=rand(seed+k*7)*pi*2,d=.32+rand(seed+k*13)*.78
    const bx=cx+cos(a)*radX*d+sin(time*4+k)*2.5
    const by=cy+sin(a)*radY*d+cos(time*3.2+k)*2
    dot(bx,by,2.8+rand(seed+k*19)*7.5,blk)
  }
}
const drawFullComicSheet=()=>{
  // Aged newsprint comic board sitting on warm wooden production desk
  c.save();c.shadowColor='#0d070499';c.shadowBlur=24;c.shadowOffsetY=10
  box(-392,-248,784,496,paper,2);c.restore()
  // Center page gutter crease & aged paper edge browning
  box(-6,-248,12,496,'#c8b58a55');line(0,-248,0,248,'#9c845966',1.2)
  frameBox(-392,-248,784,496,'#b8a072',4)
  // Top comic masthead strip
  box(-372,-232,744,44,blk)
  box(-367,-227,138,34,mag);box(-366,-226,138,34,yel+'44')
  text('ARGO!',-298,-201,26,yel,'Arial Black',900)
  text('LORD OF LIGHT  ·  CONCEPT STORYBOARD  ·  1979',98,-204,13.5,paper,'Arial Black',800)
  // === PANEL 1 (Upper Left): Cosmic Jack Kirby Sci-Fi Splash ===
  c.save();c.beginPath();c.rect(-372,-178,408,200);c.clip()
  box(-372,-178,408,200,cyan);benDay(-372,-178,408,200,11,2.6,'#0d568266')
  // Cosmic star-burst rays
  burst(-128,-78,18,16,240,yel,5,time*.24)
  // Kirby-tech cosmic monolith / alien guardian exploding on right
  local(-82,-76,0,()=>{
    path('M-34 98L-46 -64L0 -96L46 -64L34 98Z',mag);path('M-34 98L-46 -64L0 -96L46 -64L34 98Z',blk,4.2)
    path('M-22 -48H22L16 -12H-16Z',yel);path('M-22 -48H22L16 -12H-16Z',blk,3.4)
    path('M-46 -22H46M-38 24H38M0 -96V98',blk,3)
    dot(0,-30,13,cyan);ring(0,-30,13,blk,3)
  })
  // Hero cosmic silhouette on rocky crag firing jagged Kirby ray-beam!
  path('M-372 22L-276 -22L-232 22Z',blk)
  local(-304,-38,0,()=>{
    // Billowing crimson/blue comic cape
    path('M-8 -44Q-56 -30 -64 38L-16 20Z',mag);path('M-8 -44Q-56 -30 -64 38L-16 20Z',blk,3.6)
    path('M-14 -42H16L22 22H-18Z',yel);path('M-14 -42H16L22 22H-18Z',blk,3.6)
    dot(2,-58,15,cyan);ring(2,-58,15,blk,3.5)
    // Ray gun + blazing jagged beam slamming into monolith
    box(16,-34,26,12,blk)
    const beamP=phase(.15,1.2)
    const bxEnd=42+beamP*172
    path(`M42 -28L${42+beamP*56} -42L${42+beamP*112} -18L${bxEnd} -32L${42+beamP*108} -6L${42+beamP*52} -24Z`,yel)
    path(`M42 -28L${42+beamP*56} -42L${42+beamP*112} -18L${bxEnd} -32`,blk,3)
  })
  // Iconic Kirby Krackle dot clusters around reactor impact
  kirbyKrackle(-112,-76,84,64,42,101)
  // Explosive jagged sound-effect burst: KRAKA-THOOM!
  local(-198,-132,sin(time*14)*.03,()=>{
    path('M-94 -18L-64 -34L-32 -16L6 -38L44 -14L96 -30L76 4L104 22L48 18L22 36L-18 16L-62 32L-54 6L-98 10Z',yel)
    path('M-94 -18L-64 -34L-32 -16L6 -38L44 -14L96 -30L76 4L104 22L48 18L22 36L-18 16L-62 32L-54 6L-98 10Z',blk,3.2)
    text('KRAKA-THOOM!',2,6,18,mag,'Arial Black',900)
    text('KRAKA-THOOM!',1,5,18,blk,'Arial Black',900)
  })
  c.restore();frameBox(-372,-178,408,200,blk,4.5)
  // === PANEL 2 (Upper Right): Tehran Airport Tension & Yellow Narration Box ===
  c.save();c.beginPath();c.rect(48,-178,324,200);c.clip()
  box(48,-178,324,200,mag);benDay(48,-178,324,200,10,2.4,'#8f134366')
  // Dramatic radial tension lines
  burst(210,-52,22,22,220,yel+'aa',4,-time*.28)
  // Terminal silhouettes & stamped passport closeup
  for(let h=0;h<4;h++){
    const hx=86+h*76,hy=-16+sin(h*2)*6
    dot(hx,hy-32,16,blk);path(`M${hx-22} 34L${hx-16} -12H${hx+16}L${hx+22} 34Z`,blk)
    dot(hx-2,hy-34,12,cyan+'aa')
  }
  // Yellow comic narration box (classic 70s hand-lettered caption)
  box(62,-164,296,68,yel);frameBox(62,-164,296,68,blk,3.4)
  text('THE MOVIE WAS FAKE.',210,-136,16.5,blk,'Arial Black',900)
  text('THE MISSION WAS REAL.',210,-110,16.5,mag,'Arial Black',900)
  // Stamped clearance seal
  local(294,-42,-.18,()=>{
    box(-52,-18,104,36,paper);frameBox(-52,-18,104,36,blk,2.8)
    text('CLEARED',0,6,14,blk,'Arial Black',900)
  })
  c.restore();frameBox(48,-178,324,200,blk,4.5)
  // === PANEL 3 (Wide Bottom Strip): Tehran Runway Escape — Swissair Takeoff! ===
  const jetF=phase(2.8,5.8)
  c.save();c.beginPath();c.rect(-372,34,744,198);c.clip()
  box(-372,34,744,198,'#1b5c8a');benDay(-372,34,744,198,11,2.6,cyan+'66')
  // Warm sunset horizon band + spot-black Alborz mountain peaks
  box(-372,112,744,54,yel+'cc');benDay(-372,112,744,54,9,2.2,mag+'55')
  path('M-372 156L-240 84L-112 132L46 74L198 128L318 88L372 118V166H-372Z',blk)
  // Tarmac runway + dashed perspective stripes
  box(-372,162,744,70,'#2b292e');line(-372,162,372,162,blk,3.5)
  for(let r=-340;r<360;r+=72)box(r-((time*140)%72),194,42,6,yel)
  // Pursuing armed military trucks tearing down the runway
  for(let j=0;j<2;j++){
    const jx=-298+jetF*370-j*98
    box(jx,162,56,22,'#5e6e3e',2);frameBox(jx,162,56,22,blk,2.8)
    box(jx+34,150,20,14,'#4a5932',1);frameBox(jx+34,150,20,14,blk,2.4)
    dot(jx+12,186,8,blk);dot(jx+44,186,8,blk);dot(jx+12,186,3,yel);dot(jx+44,186,3,yel)
    for(let d=0;d<4;d++)dot(jx-12-d*12,180-d*3,7+d*3,paper+'bb')
  }
  // White Swissair Jetliner accelerating & pitching nose-up into freedom!
  const px=-195+jetF*440,py=156-Math.pow(jetF,1.35)*86,pitch=-.24*Math.pow(jetF,1.1)
  local(px,py,pitch,()=>{
    // Comic exhaust speed-lines
    line(-122,12,-238,24,blk,3);line(-118,18,-210,30,yel,2.4);line(-108,4,-196,12,paper,2)
    // Fuselage (1px cyan misregistration shadow + crisp paper white + bold ink)
    path('M-112 10L74 -8Q122 -8 132 7Q104 20 58 20H-108Z',cyan)
    path('M-114 8L72 -10Q120 -10 130 5Q102 18 56 18H-110Z',paper)
    path('M-114 8L72 -10Q120 -10 130 5Q102 18 56 18H-110Z',blk,3.4)
    // Iconic red Swissair tail fin with white Swiss cross
    path('M-110 8L-134 -46H-98L-68 4Z',mag);path('M-110 8L-134 -46H-98L-68 4Z',blk,3.2)
    box(-112,-28,16,5,'#ffffff');box(-106.5,-33.5,5,16,'#ffffff')
    // Cockpit & passenger windows + swept wing
    for(let w=0;w<9;w++)box(-54+w*14,-2,7,5,blk)
    path('M-24 10L38 34L72 28L18 8Z',cyan);path('M-24 10L38 34L72 28L18 8Z',blk,3)
  })
  // Corner inset porthole vignette: passenger looking back from cabin window
  local(304,92,0,()=>{
    box(-52,-46,104,92,blk);box(-46,-40,92,80,cyan)
    c.beginPath();c.ellipse(0,0,28,34,0,0,pi*2);c.fillStyle=yel;c.fill();c.strokeStyle=blk;c.lineWidth=3.5;c.stroke()
    dot(2,-4,12,blk);path('M-14 28Q2 8 18 28Z',blk)
  })
  // Yellow caption box in runway panel
  box(-358,46,232,32,yel);frameBox(-358,46,232,32,blk,3)
  text('WHEELS UP  ·  TEHRAN!',-242,68,13.5,blk,'Arial Black',900)
  c.restore();frameBox(-372,34,744,198,blk,4.5)
}
// Warm wood studio desk backdrop
bg('#4a2f1c')
for(let g=0;g<16;g++)line(0,g*36,960,g*36+6,'#2b190d38',2.2)
// Virtual comic-book camera blocking across the 3 storyboard panels!
let cx=0,cy=0,sc=1,rot=.018
if(time<1.95){
  // Beat 1: Dynamic push into Panel 1 Cosmic Kirby Splash
  const p1=ease(time/1.95)
  cx=182+p1*16;cy=86+p1*8;sc=1.52+p1*.24;rot=-.022+p1*.014
}else if(time<3.7){
  // Beat 2: Smooth glide across gutter into Panel 2 Tehran Airport Tension
  const p2=ease((time-1.95)/1.75)
  cx=198*(1-p2)+(-196)*p2;cy=94*(1-p2)+84*p2;sc=1.76-p2*.26;rot=-.008+p2*.03
}else{
  // Beat 3: Pull back to full iconic Kirby storyboard sheet at 4.6s, then zoom into Swissair takeoff!
  const p3=ease((time-3.7)/.8)
  const p4=phase(4.8,5.95)
  cx=-196*(1-p3)-p4*58
  cy=84*(1-p3)-p4*126
  sc=1.50-p3*.48+p4*.30
  rot=.022*(1-p3)+.012*p3
}
c.save()
c.translate(480,270);c.scale(sc,sc);c.rotate(rot);c.translate(cx,cy)
drawFullComicSheet()
c.restore()
noise(1800,'#2b1e1018')
```

### O86 · 12 Years a Slave

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 1850s cased wet-plate daguerreotype developing in one unbroken solemn take (Steve McQueen, 2013):
// Silver plate fills ~85% width at signature framing inside beaded antique brass mat #8a6a2c,
// strict greyscale silver (#1c1a18 to #ecebe6, NO sepia!), thin blue-violet-to-amber tarnish halo
// around inner opening, soft upper-left window light, developing front sweeps left -> right.
const ov=(x,y,rx,ry,col,r=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,r,0,pi*2);c.fillStyle=col;c.fill()}
// One unbroken solemn slow push-in from full open case -> signature 85%-width brass mat framing
const camPush=ease(time/4.35)
const settle=phase(4.4,5.95)
const sc=.78+camPush*.31+settle*.025
const devFront=ease((time-.25)/3.75) // sweeps 0 -> 1 across silver plate left-to-right
// Dark walnut studio table & deep wine-red velvet case surround
bg(grad('#2c0c16','#120408'))
shade(480,270,480,'#59182c26')
for(let w=0;w<18;w++)line(0,w*32,960,w*32+4,'#0a020433',1.6)
c.save()
c.translate(480,270);c.scale(sc,sc)
// Embossed leather outer case & deep crimson silk velvet lining (visible at edges)
c.save();c.shadowColor='#040102cc';c.shadowBlur=42;c.shadowOffsetY=14
box(-416,-256,832,512,'#241114',14);c.restore()
frameBox(-406,-246,812,492,'#5e3f2244',2)
box(-392,-234,784,468,grad('#471322','#240811',468),8)
// Antique Beaded Brass Mat (#8a6a2c) with rounded-rectangle inner aperture
const brassG=c.createLinearGradient(-376,-222,376,222)
brassG.addColorStop(0,'#b89143');brassG.addColorStop(.28,'#7c5c22')
brassG.addColorStop(.52,'#d9b562');brassG.addColorStop(.78,'#6e501b');brassG.addColorStop(1,'#a88237')
box(-374,-220,748,440,brassG,8)
frameBox(-360,-206,720,412,'#4a320f',2)
// Corner chased floral brass medallions
for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
  local(sx*338,sy*186,0,()=>{
    ring(0,0,15,'#593d14',1.8);ring(0,0,9,'#f2d58888',1.1);dot(0,0,3.5,'#f7df99')
  })
}
// Fine beaded inner brass frame around aperture
const apW=620,apH=366
for(let bx=-apW/2-8;bx<=apW/2+8;bx+=10){
  dot(bx,-apH/2-8,2.1,'#e8c672');dot(bx,apH/2+8,2.1,'#543810')
}
for(let by=-apH/2-8;by<=apH/2+8;by+=10){
  dot(-apW/2-8,by,2.1,'#e8c672');dot(apW/2+8,by,2.1,'#543810')
}
// === SILVER DAGUERREOTYPE PLATE (Strict Greyscale Silver) ===
c.save()
c.beginPath();c.roundRect(-apW/2,-apH/2,apW,apH,28);c.clip()
// Blank mirror-silver base plate before development
const mirrorG=c.createLinearGradient(-apW/2,-apH/2,apW/2,apH/2)
mirrorG.addColorStop(0,'#c6c5c0');mirrorG.addColorStop(.45,'#dcdbd6');mirrorG.addColorStop(1,'#9d9c97')
box(-apW/2,-apH/2,apW,apH,mirrorG)
// Developing mask clipping smoothly left -> right as mercury vapor reveals the image
const revX=-apW/2-40+(apW+110)*devFront
c.save()
c.beginPath();c.rect(-apW/2,-apH/2,Math.max(0,revX+apW/2),apH);c.clip()
// Darkened silver studio tone (shadows emerge first, crisp upper-left window light)
const plateG=c.createRadialGradient(-160,-120,30,0,10,420)
plateG.addColorStop(0,'#c8c7c2');plateG.addColorStop(.48,'#6e6d69');plateG.addColorStop(1,'#232220')
box(-apW/2,-apH/2,apW,apH,plateG)
// Faint painted 1850s studio backdrop: misty Louisiana cypress silhouettes
c.save();c.globalAlpha=.28*ease(devFront*1.15)
path('M-310 92Q-180 62 -40 84Q120 56 310 88V184H-310Z','#3a3936')
for(let tr=0;tr<4;tr++){
  const tx=-230+tr*154
  path(`M${tx-8} 96L${tx-3} -94H${tx+5}L${tx+10} 96Z`,'#2d2c29')
  ov(tx,-72,44,24,'#474642')
}
c.restore()
// Studio wooden floorboards + upper-left window light falloff
box(-apW/2,102,apW,86,'#33322f');line(-apW/2,102,apW/2,102,'#706f6a',1.4)
path('M-310 -183L-60 -183L110 183L-310 183Z','rgba(236,235,230,.12)')
// Soft floor contact shadows
ov(-56,144,126,16,'#14131199');ov(88,150,52,10,'#14131188')
// === SUBJECT 1: Worn 1840s Ladder-Back Wooden Chair (strict silver greyscale) ===
const detailAlpha=ease((devFront-.12)/.65)
c.save();c.globalAlpha=.35+.65*detailAlpha
local(-64,20,0,()=>{
  // Rear vertical posts with turned finials
  box(-72,-142,11,264,'#22211e');box(-70,-142,3,264,'#8f8e8866')
  box(48,-142,11,264,'#252421');box(50,-142,3,264,'#8f8e8866')
  dot(-66.5,-146,6,'#3a3935');dot(53.5,-146,6,'#3a3935')
  // Four curved horizontal ladder slats
  for(let s=0;s<4;s++){
    const sy=-124+s*36
    path(`M-64 ${sy}Q-6 ${sy-7} 50 ${sy}V${sy+16}Q-6 ${sy+9} -64 ${sy+16}Z`,s%2?'#363532':'#2e2d2a')
    line(-62,sy+2,48,sy+2,'#a6a59f44',1.2)
  }
  // Woven rush seat + front legs + stretchers
  path('M-84 26H70L84 42H-70Z','#575651');path('M-84 26H70L84 42H-70Z','#1c1a18',1.4)
  for(let r=-66;r<66;r+=12)line(r,27,r+10,41,'#292825',1.2)
  box(-72,42,11,92,'#21201d');box(64,42,11,92,'#21201d')
  box(-62,84,128,7,'#2c2b28');box(-62,108,128,6,'#242320')
})
// === SUBJECT 2: Solomon Northup's Violin & Horsehair Bow leaning against chair ===
local(12,48,.22,()=>{
  // Lower & upper sculpted bouts
  ov(0,44,44,47,'#2b2a27');ov(0,-20,34,37,'#33322e')
  // Subtle silver specular rim light from upper-left window
  c.beginPath();c.ellipse(-2,44,41,44,0,pi*.75,pi*1.55);c.strokeStyle='#deddd7';c.lineWidth=2.1;c.stroke()
  c.beginPath();c.ellipse(-2,-20,31,34,0,pi*.75,pi*1.55);c.strokeStyle='#deddd7';c.lineWidth=2;c.stroke()
  // Waist C-bouts & classic f-holes
  dot(-30,12,12,'#474642');dot(30,12,12,'#474642')
  path('M-19 20Q-24 38 -15 52M19 20Q24 38 15 52','#141311',2.6)
  // Neck, fingerboard, scroll & tuning pegs
  box(-7,-144,14,154,'#191816',2)
  dot(0,-152,10,'#2e2d29');ring(0,-152,5,'#9e9d97',1.4)
  line(-16,-142,16,-142,'#191816',3);line(-16,-132,16,-132,'#191816',3)
  // Maple bridge, tailpiece, chinrest & 4 gleaming silver strings
  box(-17,36,34,4,'#b8b7b0');path('M-9 58H9L5 86H-5Z','#171614')
  ov(-22,74,16,11,-.3,'#1b1a18')
  for(let st=0;st<4;st++)line(-4.5+st*3,-140,-4.5+st*3,62,'#ecebe6cc',.9)
  // Horsehair violin bow resting alongside
  local(58,-18,-.16,()=>{
    line(0,-128,4,132,'#242320',3.4);line(-6,-122,-2,126,'#d8d7d0cc',1.2)
    box(-7,118,13,16,'#181715')
  })
})
// Sole hand-tinted quiet keepsake beside chair: folded letter & muted terracotta #D97757 ribbon
local(124,116,0,()=>{
  path('M-34 26L-24 -8H32L24 26Z','#b8b7b0');path('M-34 26L-24 -8H32L24 26Z','#292825',1.3)
  for(let ln=-2;ln<=18;ln+=6)line(-16,ln,20,ln,'#4f4e4a',1)
  // Translucent hand-tinted terracotta wash letting underlying silver shading show through
  path('M-24 8H30L28 16H-26Z','rgba(217,119,87,.58)')
  path('M18 14L38 28L30 32L12 16Z','rgba(217,119,87,.52)')
})
c.restore()
c.restore()
// Soft liquid chemical developing front mist sweeping left -> right
if(devFront<.98){
  const mistG=c.createLinearGradient(revX-58,0,revX+48,0)
  mistG.addColorStop(0,'rgba(220,219,214,0)');mistG.addColorStop(.5,'rgba(232,231,226,.52)');mistG.addColorStop(1,'rgba(220,219,214,0)')
  box(revX-58,-apH/2,106,apH,mistG)
}
// Ultra-fine horizontal daguerreotype polishing swirls & rare hairline scratches (±4%)
for(let y=-apH/2+4;y<apH/2;y+=5)line(-apW/2,y,apW/2,y,'rgba(255,255,255,.038)',.7)
line(-140,-160,-112,150,'rgba(255,255,255,.06)',.6)
line(186,-120,164,140,'rgba(20,18,16,.09)',.6)
// Slow contemplative diagonal silver mirror reflection gliding across the glass
const sheenX=-420+(time*124)%980
path(`M${sheenX} -200L${sheenX+116} -200L${sheenX-38} 200L${sheenX-154} 200Z`,'rgba(255,255,255,.095)')
// Thin iridescent blue-violet to amber chemical tarnish halo ONLY around the inner opening rim
const tarnish=c.createRadialGradient(0,0,apW*.34,0,0,apW*.58)
tarnish.addColorStop(0,'rgba(28,26,24,0)')
tarnish.addColorStop(.72,'rgba(74,82,128,.22)')
tarnish.addColorStop(.88,'rgba(148,108,52,.26)')
tarnish.addColorStop(1,'rgba(24,20,16,.78)')
box(-apW/2,-apH/2,apW,apH,tarnish)
c.restore()
// Inner beveled antique brass lip
c.beginPath();c.roundRect(-apW/2,-apH/2,apW,apH,28)
c.strokeStyle='#d6af5e';c.lineWidth=3;c.stroke()
c.restore()
noise(1800,'#f2f0ea12')
```

### O87 · Birdman

```json
{"parts":["solid"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Real-time 3D WebGL continuous Steadicam one-take inside Broadway's St. James Theatre
// (Emmanuel Lubezki, Birdman, 2014): chipped blood-red dado #6e2a22, stained nicotine plaster #cdb98e,
// practical caged tungsten & flickering fluorescent lights, jazz drummer alcove, 90° corner turn into
// blazing stage wings & Times Square marquee glow, with CanvasTexture surfaces & clean dispose().
const textures=[]
function surface(w,h,paint){
  const pg=document.createElement('canvas');pg.width=w;pg.height=h
  const p=pg.getContext('2d');paint(p,w,h)
  const tex=new T.CanvasTexture(pg)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  textures.push(tex);return tex
}
scene.background=new T.Color(0x161210)
scene.fog=new T.FogExp2(0x181310,.032)
// Moderate mid-key practical base illumination (never crushed pitch-black!)
key.intensity=.42;key.position.set(1,3,2)
scene.add(new T.AmbientLight(0x473a32,.72))
// 1. Backstage Wall Texture: lower third chipped blood-red enamel dado #6e2a22, upper nicotine plaster #cdb98e
const wallTex=surface(1024,512,(p,w,h)=>{
  p.fillStyle='#cdb98e';p.fillRect(0,0,w,h*.64)
  // Water stains & subtle aged plaster mottling
  for(let i=0;i<140;i++){
    p.fillStyle=i%2?'rgba(105,82,52,.09)':'rgba(240,228,196,.08)'
    p.fillRect(rand(i*5)*w,rand(i*9)*h*.62,24+rand(i)*78,8+rand(i*3)*34)
  }
  for(let s=0;s<24;s++){
    const sx=rand(s*11)*w
    p.fillStyle='rgba(92,72,44,.14)';p.fillRect(sx,0,6+rand(s)*12,90+rand(s*7)*160)
  }
  // Dark wooden chair rail
  p.fillStyle='#3b1a14';p.fillRect(0,h*.63,w,16)
  p.fillStyle='#8c4a38';p.fillRect(0,h*.63,w,3)
  // Lower third chipped blood-red enamel dado #6e2a22
  p.fillStyle='#6e2a22';p.fillRect(0,h*.66,w,h*.34)
  for(let cI=0;cI<90;cI++){
    p.fillStyle=cI%3===0?'rgba(195,172,136,.24)':'rgba(44,12,10,.26)'
    p.fillRect(rand(cI*13)*w,h*.67+rand(cI*17)*h*.3,8+rand(cI)*28,3+rand(cI*5)*10)
  }
  // Pinned backstage union notices & call sheets
  p.fillStyle='#efe6cf';p.fillRect(140,126,96,124);p.fillStyle='#1d1a16'
  p.fillRect(152,140,72,8);for(let r=0;r<7;r++)p.fillRect(152,158+r*11,56+rand(r)*18,3)
  p.fillStyle='#d95032';p.fillRect(184,122,8,8)
  p.fillStyle='#f2ead6';p.fillRect(688,148,112,92);p.fillStyle='#2b2620'
  p.fillRect(700,160,86,7);for(let r=0;r<5;r++)p.fillRect(700,176+r*11,70,3)
  p.fillStyle='#2c2620';p.fillRect(0,h-24,w,24)
})
wallTex.wrapS=T.RepeatWrapping;wallTex.repeat.set(3,1)
// 2. Scuffed Wooden Backstage Floorboard Texture
const floorTex=surface(512,512,(p,w,h)=>{
  p.fillStyle='#3c2a1e';p.fillRect(0,0,w,h)
  for(let pl=0;pl<12;pl++){
    const px=pl*(w/12)
    p.fillStyle=pl%2?'#453022':'#342419';p.fillRect(px,0,w/12-2,h)
    p.fillStyle='#1f140d';p.fillRect(px+w/12-2,0,2,h)
  }
  for(let sc=0;sc<120;sc++){
    p.fillStyle='rgba(218,194,158,.08)';p.fillRect(rand(sc*7)*w,rand(sc*11)*h,2+rand(sc)*5,22+rand(sc*3)*54)
  }
  // Yellow/white backstage glow-tape spike marks
  p.fillStyle='#d9c87a88';p.fillRect(68,180,38,10);p.fillRect(380,340,42,10)
})
floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(2,10)
// 3. Star Dressing-Room Door Texture
const doorTex=surface(256,512,(p,w,h)=>{
  p.fillStyle='#4a2518';p.fillRect(0,0,w,h)
  p.strokeStyle='#26110a';p.lineWidth=10;p.strokeRect(8,8,w-16,h-16)
  p.fillStyle='#3b1c12';p.fillRect(34,36,w-68,176);p.fillRect(34,244,w-68,218)
  p.strokeStyle='#6e3b26';p.lineWidth=4;p.strokeRect(34,36,w-68,176);p.strokeRect(34,244,w-68,218)
  // Brass dressing-room star plaque
  p.fillStyle='#e5c165';p.beginPath()
  for(let k=0;k<10;k++){
    const a=k*pi/5-pi/2,r=k%2?12:28
    const sx=w/2+cos(a)*r,sy=114+sin(a)*r
    if(k===0)p.moveTo(sx,sy);else p.lineTo(sx,sy)
  }
  p.closePath();p.fill()
  p.fillStyle='#f0e4c2';p.fillRect(w/2-44,156,88,28)
  p.fillStyle='#1c1410';p.font='700 18px Georgia';p.textAlign='center';p.fillText('RIGGAN',w/2,176)
})
// 4. Vintage Broadway Playbill Poster Texture
const posterTex=surface(256,384,(p,w,h)=>{
  p.fillStyle='#f2e5c6';p.fillRect(0,0,w,h)
  p.fillStyle='#1c1816';p.fillRect(10,10,w-20,66)
  p.fillStyle='#f5d358';p.font='800 26px Georgia';p.textAlign='center';p.fillText('PLAYBILL',w/2,48)
  p.fillStyle='#f2e5c6';p.font='600 11px sans-serif';p.fillText('ST. JAMES THEATRE · BROADWAY',w/2,67)
  p.fillStyle='#8c221b';p.fillRect(16,88,w-32,206)
  p.fillStyle='#f2cf66';p.beginPath();p.arc(w/2,188,58,0,pi*2);p.fill()
  p.fillStyle='#1a1718';p.beginPath();p.moveTo(w/2-44,188);p.lineTo(w/2,146);p.lineTo(w/2+44,188);p.lineTo(w/2,202);p.closePath();p.fill()
  p.fillStyle='#1c1816';p.font='700 17px Georgia';p.fillText('WHAT WE TALK ABOUT',w/2,324)
  p.font='600 13px Georgia';p.fillText('PREVIEWS TONIGHT 8 PM',w/2,350)
})
// 5. Glowing Crimson EXIT Sign Texture
const exitTex=surface(256,112,(p,w,h)=>{
  p.fillStyle='#240806';p.fillRect(0,0,w,h)
  p.fillStyle='#ff2a1a';p.fillRect(10,10,w-20,h-20)
  p.fillStyle='#fff6eb';p.font='900 62px Helvetica Neue,Arial,sans-serif';p.textAlign='center';p.textBaseline='middle'
  p.fillText('EXIT',w/2,h/2+3)
})
// 6. Jazz Bass Drumhead Texture
const drumTex=surface(256,256,(p,w,h)=>{
  p.fillStyle='#eadcc0';p.beginPath();p.arc(128,128,122,0,pi*2);p.fill()
  p.strokeStyle='#26201a';p.lineWidth=10;p.stroke()
  p.strokeStyle='#b8883a';p.lineWidth=4;p.beginPath();p.arc(128,128,104,0,pi*2);p.stroke()
  p.fillStyle='#1e1915';p.font='800 28px Georgia';p.textAlign='center';p.fillText('ST. JAMES',128,118)
  p.font='700 18px sans-serif';p.fillText('LIVE JAZZ',128,150)
})
const BX=(w,h,d)=>new T.BoxGeometry(w,h,d)
const wallMat=new T.MeshStandardMaterial({map:wallTex,roughness:.84,metalness:.04})
const floorMat=new T.MeshStandardMaterial({map:floorTex,roughness:.58,metalness:.1})
const ceilMat=new T.MeshStandardMaterial({color:0x2b2622,roughness:.92})
const pipeMat=new T.MeshStandardMaterial({color:0x52565c,metalness:.72,roughness:.36})
const doorMat=new T.MeshStandardMaterial({map:doorTex,roughness:.62})
const posterMat=new T.MeshStandardMaterial({map:posterTex,roughness:.55})
const addBox=(w,h,d,mat,x,y,z)=>{const m=new T.Mesh(BX(w,h,d),mat);m.position.set(x,y,z);group.add(m);return m}
// === MAIN CORRIDOR (z: +5 -> -24, x: -2.2..+2.2) ===
addBox(4.8,.16,32,floorMat,0,-1.8,-10)
addBox(4.8,.2,32,ceilMat,0,2.3,-10)
// Left wall broken around z=-6.8 for the Jazz Drummer Alcove!
addBox(.26,4.1,9.8,wallMat,-2.2,.25,.4)
addBox(.26,4.1,16.0,wallMat,-2.2,.25,-17.2)
// Recessed Jazz Drummer Alcove (x: -5.4..-2.2, z: -9.2..-4.5)
addBox(3.4,.16,5.0,floorMat,-3.8,-1.8,-6.8)
addBox(3.4,.2,5.0,ceilMat,-3.8,2.3,-6.8)
addBox(.24,4.1,5.0,wallMat,-5.4,.25,-6.8)
addBox(3.4,4.1,.24,wallMat,-3.8,.25,-4.4)
addBox(3.4,4.1,.24,wallMat,-3.8,.25,-9.2)
// Right corridor wall stopping at z=-19.4 so corridor turns 90° RIGHT into Stage Wings!
addBox(.26,4.1,24.4,wallMat,2.2,.25,-7.2)
// End back wall at z=-24.4 closing the L-corner
addBox(22,4.1,.26,wallMat,8.2,.25,-24.4)
// === 90° RIGHT-TURN STAGE WING CORRIDOR (x: +2.2 -> +19, z: -24.4..-19.4) ===
addBox(18,.16,5.6,floorMat,10.8,-1.8,-21.9)
addBox(18,.2,5.6,ceilMat,10.8,2.3,-21.9)
addBox(16.5,4.1,.26,wallMat,10.4,.25,-19.3)
// Overhead exposed metal conduit pipes & cable trays along both corridor legs
for(let p=-1;p<=1;p++){
  const pipe=new T.Mesh(new T.CylinderGeometry(.055,.055,29,8),pipeMat)
  pipe.rotation.x=pi/2;pipe.position.set(p*.85,2.04,-9.6);group.add(pipe)
}
for(let p=-1;p<=1;p++){
  const pipe2=new T.Mesh(new T.CylinderGeometry(.055,.055,16,8),pipeMat)
  pipe2.rotation.z=pi/2;pipe2.position.set(9.8,2.04,-21.9+p*.85);group.add(pipe2)
}
// Alternating Star Dressing-Room Doors, Playbill Posters & Vanity Mirror Lights
for(let i=0;i<5;i++){
  const dz=1.2-i*4.6
  // Right wall dressing doors + brass knobs
  addBox(.12,2.6,1.28,doorMat,2.04,-.48,dz)
  mesh(new T.SphereGeometry(.055,8,8),0xe8c362,1.94,-.58,dz-.46,{metalness:.8,roughness:.25})
  // Framed Playbill posters + warm vanity bulbs
  if(i!==2){
    addBox(.08,1.24,.84,posterMat,-2.04,.46,dz-1.2)
    addBox(.08,1.1,.78,posterMat,2.04,.55,dz-2.2)
  }
}
// Practical Caged Tungsten Ceiling Bulbs (warm) + 1 Flickering Cold Fluorescent Tube
const cages=[]
for(const [lx,lz] of [[0,-1.5],[0,-8.5],[0,-16.8],[6.2,-21.9],[11.5,-21.9]]){
  const bulb=mesh(new T.SphereGeometry(.11,10,8),0xffdfa6,lx,1.96,lz,{emissive:0xff9a3c,emissiveIntensity:3.4})
  const cage=mesh(new T.CylinderGeometry(.16,.16,.28,8,1,true),0x2a2724,lx,1.96,lz,{wireframe:true})
  cages.push(bulb)
}
const flTube=mesh(BX(.14,.08,2.1),0xd8fff6,0,2.12,-12.8,{emissive:0x66f5dc,emissiveIntensity:2.8})
const flLight=new T.PointLight(0x74f5dc,14,11);flLight.position.set(0,1.7,-12.8);scene.add(flLight)
// Warm practical point lights spaced along the L-corridor
const wLight1=new T.PointLight(0xff9b44,18,12);wLight1.position.set(0,1.5,-2.2);scene.add(wLight1)
const wLight2=new T.PointLight(0xffa042,24,12);wLight2.position.set(-3.4,1.3,-6.8);scene.add(wLight2)
const wLight3=new T.PointLight(0xff963a,18,12);wLight3.position.set(0,1.5,-18.8);scene.add(wLight3)
const wLight4=new T.PointLight(0xffaa4c,20,13);wLight4.position.set(7.4,1.4,-21.9);scene.add(wLight4)
// Glowing Red EXIT Sign at the 90° Corner (facing oncoming camera!)
const exitMat=new T.MeshStandardMaterial({map:exitTex,emissive:0xff2a1a,emissiveIntensity:2.1,roughness:.3})
addBox(.96,.42,.16,exitMat,.15,1.58,-24.16)
const exitLight=new T.PointLight(0xff2a1a,11,8);exitLight.position.set(.15,1.4,-23.2);scene.add(exitLight)
// === ARTICULATED 3D JAZZ DRUM KIT inside Left Alcove (z=-6.8) ===
const drumGroup=new T.Group();drumGroup.position.set(-3.7,-1.72,-6.8);drumGroup.rotation.y=pi/2;group.add(drumGroup)
const bassShell=new T.Mesh(new T.CylinderGeometry(.56,.56,.48,20),new T.MeshStandardMaterial({color:0x781e1a,roughness:.35,metalness:.3}))
bassShell.rotation.x=pi/2;bassShell.position.set(0,.58,0);drumGroup.add(bassShell)
const bassHead=new T.Mesh(new T.CircleGeometry(.54,20),new T.MeshStandardMaterial({map:drumTex,roughness:.5}))
bassHead.position.set(0,.58,.25);drumGroup.add(bassHead)
const snare=new T.Mesh(new T.CylinderGeometry(.24,.24,.16,16),new T.MeshStandardMaterial({color:0xd8ccb2,metalness:.55,roughness:.3}))
snare.position.set(-.58,.82,.26);drumGroup.add(snare)
const cymStand=new T.Mesh(new T.CylinderGeometry(.02,.02,1.5,8),pipeMat)
cymStand.position.set(.68,.75,.12);drumGroup.add(cymStand)
const rideCym=new T.Mesh(new T.CylinderGeometry(.38,.4,.025,20),new T.MeshStandardMaterial({color:0xe8be52,metalness:.85,roughness:.22}))
rideCym.position.set(.68,1.46,.12);drumGroup.add(rideCym)
const stickL=new T.Mesh(new T.CylinderGeometry(.014,.014,.48,6),new T.MeshStandardMaterial({color:0xf0d8a8}))
stickL.position.set(-.54,1.02,.32);stickL.rotation.z=.5;drumGroup.add(stickL)
const stickR=new T.Mesh(new T.CylinderGeometry(.014,.014,.48,6),new T.MeshStandardMaterial({color:0xf0d8a8}))
stickR.position.set(.46,1.56,.22);stickR.rotation.z=-.4;drumGroup.add(stickR)
// === PARTED RED VELVET STAGE CURTAINS + BLAZING STAGE WINGS / TIMES SQUARE GLOW ===
const curtMat=new T.MeshStandardMaterial({color:0x7a1216,roughness:.85})
for(let pl=0;pl<4;pl++){
  const c1=new T.Mesh(new T.CylinderGeometry(.22,.24,4.0,12),curtMat)
  c1.position.set(11.8+pl*.32,.2,-20.0-pl*.12);group.add(c1)
  const c2=new T.Mesh(new T.CylinderGeometry(.22,.24,4.0,12),curtMat)
  c2.position.set(11.8+pl*.32,.2,-23.8+pl*.12);group.add(c2)
}
// Swinging steel backstage exit door at x=15.6 opening into blazing golden stage & Times Square neon!
const doorPivot=new T.Group();doorPivot.position.set(15.6,-.2,-23.4);group.add(doorPivot)
const stageDoor=new T.Mesh(BX(.16,3.4,2.8),new T.MeshStandardMaterial({color:0x2b2d30,metalness:.55,roughness:.45}))
stageDoor.position.set(0,0,1.4);doorPivot.add(stageDoor)
// Blazing golden Broadway stage light wall + vivid Times Square neon marquee blocks beyond x=17.5
const addGlow=(w,h,col,x,y,z)=>{
  const m=new T.Mesh(BX(.18,h,w),new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:3.4,roughness:.2}))
  m.position.set(x,y,z);group.add(m);return m
}
addGlow(9.5,6.4,0xffe4a8,21.2,.8,-21.9)
addGlow(2.4,4.6,0xff2668,18.8,.8,-20.1)
addGlow(2.6,4.4,0x1ee6ff,18.8,.6,-23.7)
addGlow(4.2,1.3,0xffc938,18.6,2.1,-21.9)
const stageFlood=new T.PointLight(0xffdca0,44,26);stageFlood.position.set(16.6,.7,-21.9);scene.add(stageFlood)
// Keyframed Lubezki Wide-Angle Handheld Steadicam Camera Path (21mm feel, 90° right turn!)
camera.fov=56/params.zoom;camera.updateProjectionMatrix()
// Keyframes: [time, camX, camY, camZ, lookX, lookY, lookZ, roll]
const camKeys=[
  [0.0,  0.35, 0.14,  2.2,  -0.6,  0.14, -7.0,   0.012],
  [0.9,  0.15, 0.16, -3.2,  -3.2,  0.04, -6.9,  -0.024], // glance left right into glowing jazz drum kit alcove!
  [2.1,  0.12, 0.12, -10.8,  0.08, 0.22, -23.5,  0.018], // whip back down corridor toward EXIT
  [3.4,  0.18, 0.16, -18.8,  2.8,  0.20, -23.2, -0.024], // reach EXIT corner, initiate 90° right turn
  [4.3,  2.85, 0.14, -21.8, 16.5,  0.24, -21.9,  0.014], // complete 90° turn facing blazing stage wings
  [5.2,  8.40, 0.12, -21.9, 19.5,  0.28, -21.9, -0.012], // glide past parted velvet curtains
  [6.0, 12.90, 0.16, -21.9, 20.5,  0.34, -21.9,  0.008]  // surge into blazing Times Square / stage floodlight
]
return {
  scene,camera,
  update(tSec){
    const s=clamp(tSec*params.speed/6)*6
    let idx=1
    while(idx<camKeys.length-1&&s>=camKeys[idx][0])idx++
    const ka=camKeys[idx-1],kb=camKeys[idx]
    const f=ease((s-ka[0])/(kb[0]-ka[0]))
    const lerp=(i)=>ka[i]+(kb[i]-ka[i])*f
    // Natural handheld Steadicam step bob + subtle wide-lens breathing sway (±1.2°)
    const stepX=.075*sin(s*4.8),stepY=.065*Math.abs(sin(s*6.4))
    camera.position.set(lerp(1)+stepX,lerp(2)+stepY,lerp(3))
    camera.lookAt(lerp(4),lerp(5),lerp(6))
    camera.rotation.z+=lerp(7)+.014*sin(s*3.2)
    // Flickering cold fluorescent buzz
    const buzz=sin(s*31)>.78||cos(s*47)>.86?.55:2.9
    flTube.material.emissiveIntensity=buzz;flLight.intensity=buzz*4.6
    // Rhythmic Antonio Sánchez jazz-drum visual beat pulse & animated drumsticks/cymbal!
    const beat=Math.pow(Math.max(0,sin(s*14.5)),4)
    const beat2=Math.pow(Math.max(0,cos(s*9.8)),6)
    stickL.rotation.x=-.35+beat*.55;stickR.rotation.x=.25-beat2*.48
    rideCym.rotation.z=.09*sin(s*24)*(.3+beat2)
    wLight2.intensity=14+beat*10
    // Stage door swings wide open as camera rounds the 90° corner
    const openP=ease((s-3.3)/1.5)
    doorPivot.rotation.y=-openP*1.42
    stageFlood.intensity=24+openP*58+beat2*8
  },
  dispose(){
    for(const tx of textures)tx.dispose()
  }
}
})
// 1920x1080 Screen-Space Cinema Finish: Volumetric stage bloom, jazz-drum pulse vignette, fine grain & 2.39:1 letterbox
const openBloom=ease((time-3.65)/1.75)
const drumPulse=Math.pow(Math.max(0,sin(time*14.5)),4)
c.save()
if(openBloom>.02){
  const bl=c.createRadialGradient(960,520,60,960,520,920)
  bl.addColorStop(0,`rgba(255,244,212,${(openBloom*.44).toFixed(3)})`)
  bl.addColorStop(.45,`rgba(255,158,84,${(openBloom*.18).toFixed(3)})`)
  bl.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=bl;c.fillRect(0,0,1920,1080)
}
const vig=c.createRadialGradient(960,540,420,960,540,1060)
vig.addColorStop(0,'rgba(0,0,0,0)')
vig.addColorStop(1,`rgba(10,6,5,${(.34+.1*drumPulse).toFixed(3)})`)
c.fillStyle=vig;c.fillRect(0,0,1920,1080)
// Subtle ±3% fine digital cinema grain
for(let g=0;g<900;g++){
  c.fillStyle=g%2?'rgba(255,246,228,.04)':'rgba(12,8,6,.05)'
  c.fillRect(rand(g*13+frame)*1920,rand(g*19+frame)*1080,2.5,2.5)
}
c.fillStyle='#080708';c.fillRect(0,0,1920,86);c.fillRect(0,994,1920,86)
c.restore()
```

### O88 · Spotlight

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// 2001 Boston Globe newspaper halftone viewed through a phosphor-green library microfiche reader
// (Tom McCarthy & Masanobu Takayanagi, Spotlight, 2015):
// Film base #1b2320, dark inter-frame gaps #0c110f, highlight cap #a0dcaf, angled halftone dots,
// 3px scanlines, rolling light scan bar, lens dust & glass hair, horizontal fiche slide transitions,
// red grease-pencil circles & warm terracotta #D97757 hero marks locking the cover-up!
const fBase='#1b2320',fGap='#0c110f',fMid='#6d947b',fHi='#a0dcaf',fInk='#121c18'
const greaseRed='#c43c32',heroTerr='#d97757'
// Smooth horizontal microfiche reel position across 3 frames separated by dark #0c110f gaps!
const slide1=ease((time-1.65)/.78) // 0 -> 1 (Frame 1 -> Frame 2)
const slide2=ease((time-3.35)/.78) // 0 -> 1 (Frame 2 -> Frame 3)
const framePitch=910
const reelOffset=slide1*framePitch+slide2*framePitch
const lensZoom=1+phase(0,1.55)*.06-phase(1.65,2.2)*.06+phase(2.4,3.3)*.07-phase(3.35,3.9)*.07+phase(4.2,5.95)*.11
const drawHalftoneZone=(x,y,w,h,step=6.5,r=1.35,col='#15241e55')=>{
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  for(let gx=x;gx<x+w;gx+=step){
    for(let gy=y;gy<y+h;gy+=step){
      const sh=((Math.floor(gy/step)%2)*step)/2
      dot(gx+sh,gy,r,col)
    }
  }
  c.restore()
}
const drawGreaseCircle=(cx,cy,rx,ry,prog,rot=-.03)=>{
  if(prog<.02)return
  c.save();c.translate(cx,cy);c.rotate(rot)
  c.beginPath()
  const steps=36,endI=Math.floor(steps*clamp(prog))
  for(let i=0;i<=endI;i++){
    const a=(i/steps)*pi*2.18-.4
    const wobble=1+.04*sin(i*2.3)
    const px=cos(a)*rx*wobble,py=sin(a)*ry*wobble
    if(i===0)c.moveTo(px,py);else c.lineTo(px,py)
  }
  c.strokeStyle=greaseRed;c.lineWidth=4.2;c.lineCap='round';c.stroke()
  c.restore()
}
// Reader outer dark bezel
bg('#0c110f')
// Clipped rounded microfiche viewing glass (outer ~5% soft hood)
c.save()
c.beginPath();c.roundRect(22,18,916,504,20);c.clip()
// Phosphor-green illuminated glass ground with soft central lamp hot-spot
const lampG=c.createRadialGradient(480,262,36,480,262,510)
lampG.addColorStop(0,'#a0dcaf');lampG.addColorStop(.58,'#7ea98c');lampG.addColorStop(1,'#3e5c4a')
box(22,18,916,504,lampG)
// Camera slow optical zoom inside reader glass
c.save()
c.translate(480,270);c.scale(lensZoom,lensZoom);c.translate(-480-reelOffset,-270)
// === FICHE FRAME 1 (x: 40..910): Basement Spotlight Newsroom Archive Scene ===
box(40,34,860,472,'#82ad8f');frameBox(40,34,860,472,fGap,8)
drawHalftoneZone(40,34,860,472,7,1.4,'#192b2442')
// Overhead fluorescent ceiling light grid (strictly phosphor-green!)
for(let fl=0;fl<4;fl++){
  box(96+fl*192,62,144,24,'#a0dcaf');frameBox(96+fl*192,62,144,24,fInk,1.6)
}
// Rows of metal archival filing cabinets & newsroom desks
for(let fc=0;fc<5;fc++){
  const fx=84+fc*156
  box(fx,126,118,162,'#50735e');frameBox(fx,126,118,162,fInk,2)
  for(let dr=0;dr<4;dr++){
    line(fx,166+dr*38,fx+118,166+dr*38,fInk,1.6)
    box(fx+44,142+dr*38,30,10,'#91bd9e')
  }
}
// Investigative reporters clustered around long table piled with parish directories
box(94,328,742,142,'#3f5e4c');frameBox(94,328,742,142,fInk,2.2)
for(let st=0;st<7;st++){
  const sx=128+st*98,sh=26+rand(st*11)*34
  box(sx,328-sh,56,sh,'#9ac9a7');frameBox(sx,328-sh,56,sh,fInk,1.4)
  for(let l=6;l<sh;l+=6)line(sx+4,328-sh+l,sx+52,328-sh+l,fInk,.8)
}
// Reporter silhouette + sole warm terracotta #D97757 hero press badge & evidence folder
local(472,272,0,()=>{
  dot(0,-54,22,fInk);path('M-44 56L-34 -22H34L44 56Z',fInk)
  // Terracotta hero press lanyard & notebook (muted to match low-contrast screen!)
  line(-8,-24,0,6,heroTerr,2.2);line(8,-24,0,6,heroTerr,2.2)
  box(-12,6,24,30,heroTerr+'cc',2);frameBox(-12,6,24,30,fInk,1.4)
  box(44,26,64,28,heroTerr+'bb',2);frameBox(44,26,64,28,fInk,1.6)
  text('SPOTLIGHT · 2001',76,44,8.5,fInk,'Menlo',800)
})
text('FRAME 14-A  //  BOSTON ARCHIVE  ·  NEWSROOM',470,492,11,fInk,'Menlo',700)
// === DARK INTER-FRAME FILM GAP 1 ===
box(900,18,50,504,fGap)
// === FICHE FRAME 2 (x: 950..1810): 1976–1994 Annual Parish Directory Halftone Table ===
const f2X=950
box(f2X,34,860,472,'#8bb899');frameBox(f2X,34,860,472,fGap,8)
drawHalftoneZone(f2X,34,860,472,6.5,1.25,'#1626203a')
box(f2X+24,54,812,44,'#2b4036');text('ARCHDIOCESE ANNUAL PARISH DIRECTORY  ·  1976 – 1994',f2X+430,82,16.5,'#a0dcaf','Georgia',700)
// Dense 3-column directory table with suspicious status codes
const rowsData=[
  ['PARISH 014','TRANSFERRED','SICK LEAVE'],
  ['PARISH 027','REASSIGNED','UNASSIGNED'],
  ['PARISH 039','ACTIVE DUTY','ACTIVE DUTY'],
  ['PARISH 052','EMERGENCY LV','SICK LEAVE'],
  ['PARISH 068','REASSIGNED','UNASSIGNED'],
  ['PARISH 081','ACTIVE DUTY','TRANSFERRED'],
  ['PARISH 094','SICK LEAVE','UNASSIGNED'],
  ['PARISH 112','REASSIGNED','EMERGENCY LV']
]
const scanRowP=phase(2.15,3.45)
rowsData.forEach(([parish,colA,colB],r)=>{
  const ry=128+r*42
  line(f2X+28,ry+18,f2X+832,ry+18,'#1b2d2655',1.1)
  const hit=colB==='SICK LEAVE'||colB==='UNASSIGNED'||colB==='EMERGENCY LV'
  const revealed=scanRowP>(r/rowsData.length)
  if(hit&&revealed){
    box(f2X+486,ry-16,332,28,heroTerr+'44')
  }
  text(parish,f2X+134,ry,13.5,fInk,'Menlo',700)
  text(colA,f2X+368,ry,13.5,fInk,'Menlo',700)
  text(colB,f2X+652,ry,14,hit&&revealed?'#5e1612':fInk,'Menlo',800)
  if(hit&&revealed)drawGreaseCircle(f2X+652,ry-4,116,16,clamp((scanRowP-r/rowsData.length)*5),-.02)
})
text('FRAME 14-B  //  CROSS-REFERENCE LEDGER  ·  24X LENS',f2X+430,492,11,fInk,'Menlo',700)
// === DARK INTER-FRAME FILM GAP 2 ===
box(1810,18,50,504,fGap)
// === FICHE FRAME 3 (x: 1860..2720): Hero 4.6s Proof Frame — Archival Photo + Red Grease-Pencil Lock! ===
const f3X=1860
box(f3X,34,860,472,'#8ab898');frameBox(f3X,34,860,472,fGap,8)
drawHalftoneZone(f3X,34,860,472,6.5,1.3,'#1626203e')
// Archival Boston Globe front-page masthead bar
line(f3X+32,66,f3X+828,66,fInk,2.8);line(f3X+32,72,f3X+828,72,fInk,1.1)
text('THE BOSTON GLOBE  ·  SPOTLIGHT INVESTIGATION',f3X+430,104,24,fInk,'Georgia',700)
line(f3X+32,120,f3X+828,120,fInk,1.8)
// Left column: Archival Halftone Photograph of Boston Parish Steeple
box(f3X+38,140,348,258,'#354d40');frameBox(f3X+38,140,348,258,fInk,2)
path(`M${f3X+128} 398V238L${f3X+182} 158L${f3X+236} 238V398Z`,'#192922')
path(`M${f3X+254} 398V274H${f3X+364}V398Z`,'#22362d')
for(let w=0;w<4;w++)box(f3X+274+w*20,296,11,22,'#84b092')
drawHalftoneZone(f3X+38,140,348,258,6,1.65,'#98c9a655')
text('ARCHIVE PHOTO · REEL 76-B',f3X+212,422,11.5,fInk,'Menlo',700)
// Right column: Verified Cover-Up Pattern Evidence Sheet
text('CHURCH ALLOWED ABUSE',f3X+616,166,22,fInk,'Georgia',700)
text('BY PRIESTS FOR YEARS',f3X+616,196,22,fInk,'Georgia',700)
line(f3X+414,214,f3X+820,214,fInk,1.4)
const hits3=[
  ['1976  ·  UNASSIGNED  (PARISH 14)',254,true],
  ['1981  ·  SICK LEAVE  (PARISH 27)',294,true],
  ['1986  ·  EMERGENCY LV  (PARISH 52)',334,true],
  ['1994  ·  REASSIGNED  (PARISH 94)',374,true],
  ['VERIFIED PATTERN: 70+ CASES',422,false]
]
const cP1=phase(3.65,4.15),cP2=phase(3.92,4.42),cP3=phase(4.18,4.62)
hits3.forEach(([txt,hy,isEntry],idx)=>{
  if(isEntry&&idx<3)box(f3X+416,hy-16,404,26,heroTerr+'38')
  text(txt,f3X+618,hy,idx===4?15.5:13.5,idx===4?'#5c1512':fInk,'Menlo',800)
})
// Hand-drawn red grease-pencil circles + connecting line locking the systemic pattern!
drawGreaseCircle(f3X+618,250,196,18,cP1,-.02)
drawGreaseCircle(f3X+618,290,196,18,cP2,.018)
drawGreaseCircle(f3X+618,330,196,18,cP3,-.015)
if(cP3>.2){
  c.save();c.globalAlpha=cP3
  path(`M${f3X+422} 254Q${f3X+396} 292 ${f3X+422} 330`,greaseRed,3.2)
  box(f3X+454,404,328,32,greaseRed+'28');frameBox(f3X+454,404,328,32,greaseRed,2.2)
  c.restore()
}
text('FRAME 14-C  //  VERIFIED PATTERN  ·  JAN 6, 2002',f3X+430,492,11,fInk,'Menlo',700)
c.restore()
// === MICROFICHE GLASS ARTIFACTS (always screen-locked!) ===
// Rolling luminous phosphor scan band (every ~4s)
const scanY=28+((time*118)%484)
const sbG=c.createLinearGradient(0,scanY-28,0,scanY+28)
sbG.addColorStop(0,'rgba(176,242,194,0)');sbG.addColorStop(.5,'rgba(176,242,194,.34)');sbG.addColorStop(1,'rgba(176,242,194,0)')
box(22,scanY-28,916,56,sbG)
// Crisp 3px horizontal scanlines
for(let sy=20;sy<522;sy+=3)line(22,sy,938,sy,'rgba(10,24,18,.18)',1)
// Dust specks & single delicate hair stuck on the reader glass
for(let d=0;d<22;d++)dot(64+rand(d*7)*832,48+rand(d*13)*438,.9+rand(d)*1.4,'rgba(14,26,20,.45)')
path('M742 114Q756 132 748 156Q744 166 752 174','rgba(14,24,18,.52)',1.1)
// Subtle optical center crosshair
line(466,270,494,270,'#12241c55',1.1);line(480,256,480,284,'#12241c55',1.1)
// Soft rounded hood vignette (outer ~5%)
const hoodV=c.createRadialGradient(480,270,340,480,270,560)
hoodV.addColorStop(0,'rgba(12,17,15,0)');hoodV.addColorStop(1,'rgba(12,17,15,.72)')
box(22,18,916,504,hoodV)
c.restore()
// Monospace microfiche reader index strip along bottom bezel
text('FICHE 14-A/C  ·  24X OPTICAL  ·  BOSTON ARCHIVE',218,534,10.5,'#7da88d','Menlo',700)
dot(846,530,4,'#7ae89b');text('LAMP ON',888,534,10,'#7da88d','Menlo',700)
```

### O89 · Moonlight

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// Night oil portraiture ("In moonlight, black boys look blue" — Barry Jenkins & James Laxton, 2016):
// Mid blue-violet #32377a sky/sea (~60% of frame, NEVER murky black!), pale lavender moonlit planes,
// sea-teal #128a91 water & lit cheek/shoulder planes, soft electric magenta #a8288a/#e23892 rim light,
// deepest shadows #07071c, broad oil strokes on sea/sky & fine form-following strokes on portrait!
const drawMoonSkyAndSea=(horizonY,moonX,moonY,seaAmp=1)=>{
  const skyG=c.createLinearGradient(0,0,0,horizonY)
  skyG.addColorStop(0,'#191d52');skyG.addColorStop(.52,'#2f3578');skyG.addColorStop(1,'#47529c')
  bg(skyG)
  // Broad horizontal oil brushstrokes across indigo night sky
  for(let i=0;i<90;i++){
    const sx=rand(i*7)*960,sy=rand(i*11)*horizonY,sw=26+rand(i*13)*52
    box(sx-sw/2,sy,sw,5.5,i%3===0?'#5966b828':i%2?'#22276130':'#7e8cd41e',2.5)
  }
  // Radiant Full Moon with pale lavender halo
  shade(moonX,moonY,170,'#9eaaf548');shade(moonX,moonY,68,'#d8e2ff66')
  dot(moonX,moonY,28,'#eef2ff');dot(moonX-4,moonY-3,24,'#ffffff')
  // Far Miami shoreline silhouette
  path(`M0 ${horizonY}Q220 ${horizonY-10} 480 ${horizonY-4}Q740 ${horizonY-12} 960 ${horizonY}V${horizonY+8}H0Z`,'#161b48')
  for(let l=0;l<16;l++){
    const lx=36+l*62
    if(Math.abs(lx-moonX)>60)dot(lx,horizonY-3,1.8,l%3===0?'#e656a8aa':'#8cf0ffaa')
  }
  // Luminous Atlantic Ocean: indigo-violet + sea-teal #128a91 + broken moonlight glitter path
  const seaG=c.createLinearGradient(0,horizonY,0,540)
  seaG.addColorStop(0,'#213870');seaG.addColorStop(.45,'#126d7a');seaG.addColorStop(1,'#091738')
  box(0,horizonY,960,540-horizonY,seaG)
  for(let w=0;w<68;w++){
    const wy=horizonY+6+w*((534-horizonY)/68)
    const depth=(wy-horizonY)/(540-horizonY)
    const drift=sin(time*1.8+w*.65)*24*seaAmp
    const gw=(34+depth*180)*(0.7+0.3*rand(w*5))
    box(moonX-gw/2+drift,wy,gw,2.6+depth*2.2,w%3===0?'#c4d4ff48':'#3ad2db3a',1.4)
    const bx=rand(w*17)*960+sin(time*1.2+w)*14
    box(bx-32,wy,64+depth*44,3.8,w%2?'#128a9144':'#2f357844',2)
  }
}
const drawOilHead=(hx,hy,sc,tintLeft,tintRight,rimCol,strokeCount,alpha=1)=>{
  c.save();c.globalAlpha*=alpha
  local(hx,hy,.012*sin(time*1.1),()=>{
    c.scale(sc,sc)
    // Calm shoulders & neck silhouette
    path('M-212 252Q-184 148 -78 122L-42 98V52H44V100L86 124Q188 152 212 252Z','#0f1c45')
    // Ears
    c.beginPath();c.ellipse(-80,-8,11,24,-.12,0,pi*2);c.fillStyle='#197c8c';c.fill()
    c.beginPath();c.ellipse(86,-8,11,24,.12,0,pi*2);c.fillStyle='#b8297a';c.fill()
    // Sculpted head volume (rich luminous midnight-indigo #16295c base)
    path('M-78 -26Q-84 -134 4 -144Q92 -144 92 -32Q92 34 64 76Q34 114 2 116Q-52 114 -74 52Z','#16295c')
    // Left moonlit & sea-teal cheek/brow/shoulder planes
    path('M-78 -26Q-82 -130 2 -142Q-28 -102 -34 -24Q-38 48 -8 114Q-54 108 -74 50Z',tintLeft)
    path('M-208 252Q-180 156 -78 126L-42 104V156L-124 252Z',tintLeft)
    // Wet pale-lavender & cyan moonlit highlights (forehead, cheekbone, nose ridge)
    path('M-46 -112Q-8 -134 32 -118Q4 -102 -32 -88Z','#9eb8ff66')
    path('M-60 4Q-42 -8 -18 4Q-34 26 -54 28Z','#58eef288')
    // Right electric magenta rim light planes (#a8288a / #e83896)
    path('M38 -136Q90 -134 92 -32Q92 34 64 76Q38 106 14 112Q50 64 56 -22Q58 -92 38 -136Z',tintRight)
    path('M82 126Q182 156 208 252H138L66 154Z',tintRight)
    // Crisp close-cropped hairline crown
    path('M-78 -48Q-80 -140 4 -148Q92 -148 92 -48Q72 -106 4 -108Q-58 -106 -78 -48Z','#080a22')
    // Delicate form-following short oil brushstrokes ONLY on outer cheeks, neck, shoulders & forehead (keeping eyes/nose serene & clean!)
    for(let i=0;i<strokeCount;i++){
      const a=rand(i*5)*pi*2,rad=48+rand(i*7)*128
      const bx=rad*cos(a)*.86,by=rad*sin(a)*1.08-6
      if(by>236)continue
      if(Math.abs(bx)<54&&by>-46&&by<46)continue
      const ang=Math.atan2(by+12,bx)+pi/2+sin(i*1.7)*.18
      const rightSide=bx>8+sin(by*.03)*14
      const col=rightSide?(i%3===0?'#f550ad5c':'#b82a8440'):(i%3===0?'#48f0f558':i%2?'#189ca64a':'#a6bcff38')
      const len=10+rand(i*11)*16
      local(bx,by,ang+sin(time*.7+i*.12)*.04,()=>{
        box(-len/2,-1.5,len,3,col,1.5)
      })
    }
    // Calm brows, open soulful eyes with crisp wet cyan/rose catchlights (NEVER murky!)
    path('M-50 -36Q-26 -44 -6 -36M14 -36Q38 -44 62 -36','#090d26',4.2)
    for(const [ex,cCol] of [[-26,'#aef8ff'],[34,'#ffaae0']]){
      c.beginPath();c.ellipse(ex,-18,14,6.6,0,0,pi*2);c.fillStyle='#243866';c.fill()
      dot(ex,-18,5.2,'#080c24')
      dot(ex-3,-19.5,2.5,cCol);dot(ex+2.6,-16.5,1.2,'#ffffffdd')
      c.beginPath();c.ellipse(ex,-18,14,6.6,0,pi*1.08,pi*1.92);c.strokeStyle='#9cb8f599';c.lineWidth=1.5;c.stroke()
    }
    // Clean sculpted nose bridge & lips with wet specular highlight
    path('M3 -32L-2 18L15 22','#4ce2ecbb',3.4)
    path('M11 -22L15 16',rimCol,2.2)
    path('M-18 52Q4 43 28 52Q4 59 -18 52Z','#1d4d7c')
    path('M-16 54Q4 68 26 54Q4 59 -16 54Z',tintRight)
    path('M-6 56Q4 60 15 56','#d6faff99',1.8)
  })
  c.restore()
}
if(time<1.95){
  // Beat 1: Miami Moonlit Atlantic — Half-Above / Half-Below Waterline Swimming Lesson
  const push1=1+phase(0,1.95)*.1
  c.save();c.translate(480,296);c.scale(push1,push1);c.translate(-480,-296)
  drawMoonSkyAndSea(272,732,114,1)
  // Calm figure floating serenely on his back in the glowing teal moonlight surf
  const bob=sin(time*2.1)*6
  local(448,286+bob,0,()=>{
    // Submerged supporting hands glowing in sea-teal underwater refraction
    path('M-76 54Q-44 26 -14 22L2 42Q-28 52 -66 78Z','#106975cc')
    path('M76 58Q44 28 16 24L4 44Q32 54 68 82Z','#106975cc')
    // Floating boy silhouette bathed in pale lavender moonlight & magenta rim
    path('M-112 4Q-42 -16 42 -6Q88 -2 118 8Q66 22 -44 22Z','#13224f')
    dot(-76,-8,22,'#142454')
    path('M-94 -12Q-76 -32 -56 -16Q-72 -20 -94 -12Z','#a2b4ffaa')
    path('M-46 -12Q22 -18 82 -4','#32d2db88',3)
    path('M-78 -26Q-52 -24 -42 -12','#e0489e77',2.2)
  })
  // Underwater caustics & shimmering teal-lavender water ripples across lower third
  for(let r=0;r<32;r++){
    const ry=302+r*7.2,rw=60+rand(r*9)*210
    box(448-rw/2+sin(time*2.2+r*.8)*34,ry,rw,2.2,r%2?'#42e6eb42':'#b8c8ff32',1)
  }
  c.restore()
}else if(time<3.75){
  // Beat 2: Three-Chapter Triptych (Teal / Magenta / Moonlight Indigo) converging into Triple-Exposure Portrait!
  const mergeP=ease((time-1.95)/1.65)
  drawMoonSkyAndSea(388,480,104,.8)
  shade(280,220,280,'#128a9155');shade(690,220,280,'#c9288255')
  const spread=(1-mergeP)*268
  // Left Chapter I (Teal) sliding inward
  drawOilHead(480-spread,284,.92+mergeP*.12,'#28d6de99','#128a9177','#48e8f088',140,1-mergeP*.45)
  // Right Chapter II (Electric Magenta) sliding inward
  drawOilHead(480+spread,284,.92+mergeP*.12,'#7a2f8677','#e63696aa','#ff6ec299',140,1-mergeP*.45)
  // Center Chapter III (Moonlight Indigo + Dual Rim) rising in prominence
  drawOilHead(480,284,.98+mergeP*.1,'#1e9ca8aa','#d92e82aa','#f266b499',220,.45+mergeP*.55)
  // Subtle geometric triptych seam lines fading out as the three chapters fuse
  if(mergeP<.85){
    const sa=(1-mergeP/.85)*.55
    line(320,26,320,514,`rgba(186,204,255,${sa.toFixed(2)})`,1.5)
    line(640,26,640,514,`rgba(186,204,255,${sa.toFixed(2)})`,1.5)
  }
}else{
  // Beat 3: Iconic 4.6s Hero Luminous Moonlight Oil Portrait over Rippling Indigo Sea!
  const push3=1+phase(3.75,5.95)*.07
  const lightShift=sin((time-3.75)*1.2)*26
  c.save();c.translate(480,270);c.scale(push3,push3);c.translate(-480,-270)
  drawMoonSkyAndSea(382,764-lightShift*.5,118,1.15)
  // Dual luminous opposing rim auras (sea-teal left, electric magenta right)
  shade(306+lightShift*.4,206,300,'#1cbcc74c')
  shade(668-lightShift*.4,234,290,'#e62c8a5e')
  // Subtle triple-exposure moonlight ghost silhouettes breathing softly at edges
  const ghostD=28+sin((time-3.75)*2.2)*14
  drawOilHead(480-ghostD,274,1.08,'#38eef566','#128a9122','#58f0f555',90,.32)
  drawOilHead(480+ghostD,274,1.08,'#7a2f8622','#f742a266','#ff80cc55',90,.32)
  // Monumental central calm oil portrait (~2/3 frame height, 340 form-following brushstrokes!)
  drawOilHead(480,274,1.08,'#26b8c4bb','#e8348ebb','#ff74c0bb',340,1)
  // Luminous shimmering moonlight water reflections sweeping gently across lower foreground
  for(let k=0;k<22;k++){
    const ry=396+k*6.4,rw=72+rand(k*13)*220
    const rx=480+sin(time*1.8+k*.9)*56
    box(rx-rw/2,ry,rw,2.2,k%3===0?'#52eaf238':k%2?'#c4d4ff2e':'#f568b828',1.1)
  }
  // Drifting luminous moonlight paint specks
  for(let p=0;p<24;p++){
    const px=(rand(p*11)*960+time*12)%960,py=40+rand(p*17)*440+sin(time*1.5+p)*10
    dot(px,py,1.6+rand(p)*1.5,p%2?'#7ef4ff48':'#ff82c844')
  }
  c.restore()
}
noise(1800,'#9eeaf210')
```
