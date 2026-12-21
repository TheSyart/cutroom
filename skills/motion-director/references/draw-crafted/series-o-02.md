# Cutroom drawings · series-o-02

Read references/draw.md#shared and each listed part in order. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### O11 · You Can't Take It with You

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O11 You Can't Take It with You (1938) — 6-ink WPA Federal Art Project silkscreen poster
const rag='#f0e2c0',ochre='#e0a842',verm='#c84a2a',teal='#22686e',tealD='#17474c',heroC='#d97757',keyB='#322018'
const pPlate=phase(0,1.45),pPush=phase(1.85,3.25),pPull=phase(3.65,4.55),pBang=phase(3.55,5.85)
const camZ=1+pPush*.36-pPull*.38+phase(4.6,6)*.04
const camX=-pPush*78+pPull*78
const camY=-pPush*24+pPull*24
function poly(pts,fill,strokeC=keyB,sw=2.2,ox=0,oy=0){
 c.beginPath()
 pts.forEach(([x,y],i)=>i?c.lineTo(x+ox,y+oy):c.moveTo(x+ox,y+oy))
 c.closePath()
 if(fill){c.fillStyle=fill;c.fill()}
 if(strokeC&&sw>0){c.strokeStyle=strokeC;c.lineWidth=sw;c.lineJoin='round';c.stroke()}
}
function stencil(fn,ox,oy,alpha=1){
 if(alpha<=.01)return
 c.save();c.globalAlpha=alpha;c.translate(ox,oy);fn();c.restore()
}
// Warm cotton rag paper base
bg(rag)
c.save()
c.translate(480+camX,270+camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Plate 1 & 2: Coarse 3-step split-fountain sky/parlor glow (no smooth gradients)
const aSky=ease(phase(0,.55)),aWarm=ease(phase(.25,.85)),aTeal=ease(phase(.5,1.15)),aKey=ease(phase(.8,1.45))
stencil(()=>{
 box(-40,-40,1040,152,ochre)
 box(-40,112,1040,94,'#d47a36')
 box(-40,206,1040,106,verm)
 // Cut-out cream sun & drifting clouds left unprinted
 dot(730,118,62,rag)
 poly([[592,126],[620,104],[668,108],[694,126],[670,136],[604,136]],rag,null,0)
 poly([[118,98],[156,74],[212,80],[246,104],[136,108]],rag,null,0)
},1.6,-1.2,aSky)
// Depression-era Vanderhof neighborhood & warm home parlor backdrop
stencil(()=>{
 // Rolling hills outside tall parlor windows
 poly([[-40,292],[120,248],[290,282],[460,240],[660,278],[840,236],[1000,270],[1000,415],[-40,415]],teal,null,0)
 poly([[-40,322],[210,286],[440,324],[710,282],[1000,318],[1000,415],[-40,415]],tealD,null,0)
}, -1.8, 1.4, aTeal)
// Parlor interior wall, wainscoted wood & arched window framing Essie
const wallX=56
stencil(()=>{
 // Warm ochre wallpaper with subtle vertical stencil stripes
 box(-30,-20,1020,420,'#e8c26d')
 for(let wx=0;wx<960;wx+=44)box(wx,-20,18,320,'#dfae4d')
 // Tall arched parlor window on right-center showing sky + neighborhood gable
 box(548,42,196,232,rag)
 box(558,52,176,120,ochre)
 box(558,132,176,68,'#d47a36')
 box(558,196,176,68,verm)
 // Distant clapboard house through window
 poly([[594,254],[594,198],[652,162],[710,198],[710,254]],teal,keyB,2.2)
 for(const wx of [614,664])box(wx,208,22,26,rag)
 // Curtain drapes in vermilion with off-register ochre shadow
 poly([[540,36],[586,36],[568,176],[592,278],[540,278]],verm,keyB,2.4)
 poly([[706,36],[752,36],[752,278],[700,278],[724,176]],verm,keyB,2.4)
 // Wainscoting & parlor floor
 box(-30,304,1020,118,teal)
 for(let px=24;px<940;px+=74)box(px,314,56,74,tealD)
 // Framed family wall pictures
 box(106,66,94,116,rag);box(116,76,74,96,teal)
 box(228,84,78,94,rag);box(238,94,58,74,verm)
}, 1.2, 1.1, aWarm)
// Basement trapdoor on right floor with De Pinna peeking & fireworks smoke
const trapOpen=ease(phase(.6,1.6))+pBang*.25
local(818,354,0,()=>{
 // Dark basement opening
 poly([[-66,18],[-46,-14],[62,-14],[78,18]],keyB,keyB,2)
 // Hinged wooden trapdoor tilted open
 local(-54,-14,-.78-.18*sin(time*3.2)*pBang,()=>{
  box(0,-12,108,14,ochre);c.strokeStyle=keyB;c.lineWidth=2.4;c.strokeRect(0,-12,108,14)
 })
 // De Pinna peeking out with round spectacles & rocket bundle
 const bob=sin(time*4.5)*4
 poly([[-26,12],[-22,-32],[20,-32],[24,12]],tealD,keyB,2.2,0,bob)
 dot(-2,-48+bob,20,rag);ring(-2,-48+bob,20,keyB,2.4)
 // Crescent shadow on cheek
 path('M-2 -68A20 20 0 0 0 -2 -28A13 20 0 0 1 -2 -68Z',ochre)
 ring(-9,-50+bob,6,keyB,2);ring(6,-50+bob,6,keyB,2)
 // Rocket sticks held in hand
 poly([[22,-8+bob],[44,-54+bob],[54,-50+bob],[32,-4+bob]],verm,keyB,2)
 poly([[44,-54+bob],[56,-70+bob],[56,-48+bob]],ochre,keyB,2)
})
// Essie twirling in ballet pose near the parlor window (Beat 1-3 lively rhythm)
local(646,282,0,()=>{
 const tw=sin(time*3.4)*.12
 local(0,0,tw,()=>{
  // Tutu skirt in cream & ochre
  poly([[-44,18],[44,18],[18,-18],[-18,-18]],rag,keyB,2.4)
  poly([[-38,18],[8,18],[-4,-18],[-18,-18]],ochre,null,0)
  // Bodice & raised arms
  poly([[-14,-18],[14,-18],[10,-58],[-10,-58]],verm,keyB,2.2)
  path('M-10 -54Q-38 -78 -24 -102M10 -54Q40 -76 28 -100',keyB,4.5)
  // Legs en pointe
  line(-8,18,-14,76,keyB,4.5);line(8,18,22,72,keyB,4.5)
  // Expressive head
  dot(0,-76,17,rag);ring(0,-76,17,keyB,2.3)
  poly([[-16,-84],[-2,-98],[16,-84],[8,-76],[-12,-76]],keyB,keyB,1.5)
 })
})
// Hero: Grandpa Vanderhof in teal armchair (fills 1/2-2/3 frame height, dedicated #D97757 hero ink)
const sway=sin(time*2.6)*.035,playBeat=sin(time*7.2)
local(328,274,0,()=>{
 // Teal winged armchair with darker teal overprint shadow
 poly([[-118,108],[-108,-62],[108,-62],[118,108]],teal,keyB,3)
 poly([[-108,-62],[-42,-62],[-50,108],[-118,108]],tealD,null,0)
 poly([[-134,12],[-104,12],[-100,108],[-134,108]],tealD,keyB,2.6)
 poly([[104,12],[134,12],[134,108],[100,108]],teal,keyB,2.6)
 // Walking cane leaning against chair arm
 line(-124,108,-92,-38,ochre,6);line(-124,108,-92,-38,keyB,2)
 path('M-92 -38Q-82 -58 -68 -42',keyB,5.5)
 // Grandpa torso & vest in hero terracotta #D97757 (off-register shadow pass first)
 stencil(()=>{
  poly([[-68,88],[-54,-28],[54,-28],[68,88]],verm,null,0)
 },3,2.5,1)
 poly([[-68,88],[-54,-28],[54,-28],[68,88]],heroC,keyB,2.8)
 // Crescent shadow across left shoulder & torso
 poly([[-68,88],[-54,-28],[-12,-28],[-28,88]],verm,null,0)
 // Cream shirt collar & bow tie
 poly([[-22,-28],[0,8],[22,-28]],rag,keyB,2.2)
 poly([[-18,-18],[0,-10],[18,-18],[18,-4],[0,-12],[-18,-4]],tealD,keyB,2)
 // Expressive head with round metal-rim glasses & crescent cheek shadow
 local(0,-72,sway,()=>{
  dot(3,2,42,ochre)
  dot(0,0,42,rag);ring(0,0,42,keyB,2.8)
  path('M0 -42A42 42 0 0 0 0 42A26 42 0 0 1 0 -42Z',heroC)
  // Tufts of white hair
  poly([[-44,-14],[-54,-30],[-32,-38],[-16,-44],[18,-44],[38,-36],[52,-26],[42,-12],[26,-26],[-26,-26]],rag,keyB,2.2)
  // Round eyeglasses
  ring(-15,-4,13,keyB,3);ring(16,-4,13,keyB,3);line(-2,-4,3,-4,keyB,3)
  dot(-13,-4,3.5,keyB);dot(18,-4,3.5,keyB)
  // Expressive eyebrows bobbing with harmonica
  line(-26,-22-playBeat*1.5,-4,-24,keyB,3);line(6,-24,28,-22-playBeat*1.5,keyB,3)
  // Harmonica held by both hands right at mouth
  const hx=playBeat*5
  box(-34+hx,14,68,18,ochre);c.strokeStyle=keyB;c.lineWidth=2.5;c.strokeRect(-34+hx,14,68,18)
  for(let h=0;h<6;h++)box(-26+hx+h*10,18,5,9,keyB)
  // Hands cupping harmonica in hero terracotta
  dot(-38+hx,24,13,heroC);ring(-38+hx,24,13,keyB,2.4)
  dot(38+hx,24,13,heroC);ring(38+hx,24,13,keyB,2.4)
 })
})
// Beat 2: Rising silkscreen music notes from Grandpa's harmonica
const aNotes=ease(phase(1.1,2.2))
if(aNotes>.02){
 for(let n=0;n<7;n++){
  const cycle=(time*.55+n/7)%1
  const nx=366+n*24+sin(time*3+n)*16,ny=192-cycle*148
  const col=n%3===0?verm:n%3===1?tealD:ochre
  local(nx,ny,sin(time*2+n)*.25,()=>{
   c.globalAlpha=aNotes*(1-cycle*.65)
   dot(0,0,7,col);ring(0,0,7,keyB,2)
   line(6,0,6,-24,keyB,2.6);line(6,-24,18,-18,keyB,3.2)
  })
 }
}
// Beat 3: Basement fireworks exploding into roaring 6-ink silkscreen rockets & starbursts!
if(pBang>.01){
 // Rising smoke plumes from trapdoor
 for(let s=0;s<6;s++){
  const f=clamp(pBang*1.35-s*.09)
  if(f<=0)continue
  const sx=802-s*58*f+sin(time*3+s)*14,sy=330-f*235-s*12
  dot(sx+3,sy+2,16+f*28,ochre)
  dot(sx,sy,15+f*26,rag);ring(sx,sy,15+f*26,keyB,2)
 }
 // 5 bold WPA silkscreen starbursts & rockets filling the joyous parlor
 const bursts=[[684,116,96,verm],[478,86,84,ochre],[192,114,76,verm],[828,154,68,teal],[348,148,58,ochre]]
 bursts.forEach(([bx,by,maxR,col],bi)=>{
  const bf=ease(phase(3.4+bi*.18,4.55+bi*.18))
  if(bf<=.01)return
  const rad=maxR*(.38+.62*bf)+sin(time*6+bi)*4
  local(bx,by,time*.32*(bi%2?1:-1),()=>{
   dot(0,0,rad*.44,rag)
   for(let r=0;r<12;r++){
    const a=r*pi/6,r0=rad*.22,r1=rad*(r%2?1:.72)
    line(cos(a)*r0+2,sin(a)*r0+2,cos(a)*r1+2,sin(a)*r1+2,ochre,4.5)
    line(cos(a)*r0,sin(a)*r0,cos(a)*r1,sin(a)*r1,r%2?col:keyB,3.2)
    if(r%2===0){
     dot(cos(a)*(r1+8),sin(a)*(r1+8),4.5,col);ring(cos(a)*(r1+8),sin(a)*(r1+8),4.5,keyB,1.6)
    }
   }
   poly([[0,-16],[5,-5],[16,0],[5,5],[0,16],[-5,5],[-16,0],[-5,-5]],ochre,keyB,2)
  })
  c.save();c.globalAlpha=bf*.88
  path('M814 334Q'+(814+bx)*.5+' '+(334+by)*.42+' '+bx+' '+by,verm,3.5)
  c.restore()
 })
}
c.restore()
// WPA Silkscreen Poster Frame & Bold Capital Title Band
box(0,418,960,122,keyB);box(0,412,960,8,ochre);box(2,415,960,4,verm)
const titleY=468+(1-aKey)*16
text("YOU CAN'T TAKE IT WITH YOU",482.5,titleY+2.5,38,verm,'Helvetica Neue',900)
text("YOU CAN'T TAKE IT WITH YOU",480,titleY,38,rag,'Helvetica Neue',900)
text('VANDERHOF HOUSEHOLD  ·  NEW YORK  ·  1938',480,502,12.5,ochre,'Georgia',700)
for(let sq=0;sq<14;sq++){const sy=24+sq*26;line(0,sy,960,sy+2,sq%2?'#f0e2c016':'#32201812',1.6)}
c.strokeStyle=rag;c.lineWidth=14;c.strokeRect(7,7,946,526)
c.strokeStyle=keyB;c.lineWidth=2.4;c.strokeRect(16,16,928,508)
noise(1900,'#3220181c');noise(950,'#f0e2c01a')
```

### O12 · Gone with the Wind

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O12 Gone with the Wind (1939) — Technicolor Impasto Oil & Palette-Knife Slabs
const wine='#3a0912',crim='#a8241a',blaze='#f27a22',gold='#ffd878',clay='#6e2214',clayD='#42120c'
const sil='#18090b',heroM='#d97757',ribG='#2f7d4b'
const pPush=phase(1.65,3.15),pFist=phase(2.05,3.2),pCrane=phase(3.6,5.35),pHold=phase(4.8,6.0)
// 3-act camera: wide Tara push -> low hero push-in -> epic crane ascent & pullback
const camZ=1+pPush*.52-pCrane*.52+pHold*.03
const camX=-pPush*62+pCrane*58
const camY=-pPush*42+pCrane*62
// Palette-knife impasto slab with upper-left ridge highlight
function slab2d(x,y,w,h,col,hi,ang=0){
 local(x,y,ang,()=>{
  box(-w/2,-h/2,w,h,col,1.8)
  // Upper-left lit paint ridge
  box(-w/2+1,-h/2,w-2,Math.max(1.2,h*.22),hi,1)
  // Bottom-right dark paint lip
  box(-w/2+2,h/2-1.4,w-2,1.4,'#1a070944',.5)
 })
}
// Thin wine-to-gold canvas underpainting (leaving weave visible between impasto slabs)
bg(wine)
c.save()
c.translate(480+camX,270+camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Banded impasto sky base (distinct oil zones, not digital smooth blur)
box(-140,-120,1240,155,wine)
box(-140,35,1240,120,'#6d1417')
box(-140,155,1240,108,crim)
box(-140,263,1240,86,blaze)
box(-140,349,1240,60,gold)
// Blazing low setting sun painted with thick golden knife swirls
const sunX=560-pCrane*18,sunY=304+pCrane*22
shade(sunX,sunY,240,'#ffd87888')
for(let r=0;r<16;r++){
 const a=r*pi/8+time*.08
 slab2d(sunX+cos(a)*46,sunY+sin(a)*34,44,10,'#ffd878cc','#fff6d2aa',a+pi/2)
}
dot(sunX,sunY,46,'#fff1b8')
dot(sunX,sunY,34,'#ffd878')
// Long horizontal palette-knife sky slabs (1/15–1/6 frame width, ~1/60 tall)
const drift=time*18
for(let i=0;i<155;i++){
 const y=-20+rand(i*17)*365
 const x=((rand(i*7)*1240+drift*(.35+rand(i*3)*.75))%1240)-140
 const w=58+rand(i*11)*106,h=5.5+rand(i*19)*6.5
 const zone=y<85?0:y<175?1:y<265?2:3
 const cols=[[wine,'#7c1a1d'],[crim,'#d84820'],[blaze,'#ffaa3b'],[gold,'#fff4be']][zone]
 // Leave calm thin canvas areas by skipping rhythmic pockets
 if(sin(x*.012+y*.02)>-.55){
  slab2d(x,y,w,h,cols[0],cols[1],-.05+.1*sin(i*1.3+time*.25))
 }
}
// Distant Georgia horizon ridge & burning Atlanta glow on right horizon (emerges in Beat 2-3)
const embers=ease(phase(2.2,4.4))
if(embers>.02){
 shade(835,342,160*embers,'#ff8c2877')
 for(let f=0;f<9;f++){
  const fx=740+f*24+sin(time*4+f)*4,fy=348-rand(f*9)*26*embers
  slab2d(fx,fy,12,26+sin(time*6+f)*8,f%2?blaze:gold,'#fff2bc',-.2+sin(time*5+f)*.15)
 }
}
// Mid-ground Tara white-columned plantation mansion & cypresses in silhouette on far ridge
path('M-140 356Q160 326 420 348Q690 320 1100 352V460H-140Z',clayD)
local(694,334,0,()=>{
 // Tara pedimented house silhouette with warm gold rim from sunset
 box(-58,-34,116,36,sil)
 path('M-64 -34L0 -62L64 -34Z',sil)
 box(-46,-56,12,22,sil);box(34,-56,12,22,sil)
 // Six white-gold rim-lit plantation columns
 for(let col=0;col<6;col++){
  const cx=-44+col*17.6
  box(cx,-32,4.5,32,'#2c1211')
  line(cx,-32,cx,0,'#f2a84b88',1.4)
 }
 // Glowing oil-flame parlor windows
 for(const wx of [-30,-6,18])box(wx,-24,9,14,blaze)
 // Flanking cedars
 for(const tx of [-92,-76,80,98]){
  path('M'+tx+' 4L'+(tx-11)+' -24L'+tx+' -68L'+(tx+11)+' -24Z',sil)
 }
})
// Foreground rolling red-clay Tara hill with directional impasto strokes
path('M-140 398Q180 342 456 376Q730 416 1100 358V660H-140Z',clay)
path('M-140 434Q210 384 480 412Q760 444 1100 396V660H-140Z','#2b0d0e')
for(let i=0;i<95;i++){
 const gx=-80+rand(i*23)*1120,gy=372+rand(i*31)*185
 const ang=gx<460?-.14:.14
 slab2d(gx,gy,24+rand(i*5)*42,5+rand(i*13)*4,i%3?clay:'#8f3018','#f27a2244',ang)
}
// Beat 3 distant Crane Vista detail: tattered standard flag & field lines on far red slope
if(pCrane>.05){
 c.save();c.globalAlpha=pCrane
 // Rows of distant horizon field markers receding into epic sunset
 for(let r=0;r<16;r++){
  const rx=620+rand(r*41)*340,ry=364+rand(r*29)*42
  box(rx,ry,14,4,'#3e1512')
  line(rx,ry,rx+12,ry,'#f29e4466',1)
 }
 // Tattered crimson standard waving in wind on right ridge
 local(818,370,0,()=>{
  line(0,0,0,-72,sil,3.2)
  const wv=sin(time*5.2)*8
  path('M0 -70Q26 -76 52 '+( -66+wv )+'L44 '+( -48+wv*.7 )+'Q22 -52 0 -46Z',crim)
  path('M0 -70Q26 -76 52 '+(-66+wv),gold,1.4)
 })
 c.restore()
}
// Iconic sprawling Tara Live Oak in warm near-black silhouette with fiery gold rim light
local(232,392,.012*sin(time*1.5),()=>{
 // Massive gnarled trunk & roots gripping red hill
 path('M-34 38C-24 -38 -18 -116 -32 -184L-8 -192C6 -124 14 -38 30 38Z',sil)
 path('M-22 -142Q-112 -188 -206 -166',sil,15)
 path('M-6 -166Q88 -220 202 -196',sil,13)
 path('M-16 -178Q-64 -248 -134 -264',sil,10)
 path('M8 -184Q64 -256 146 -248',sil,10)
 // Layered oil-painted boughs catching blazing sunset rim on sun-facing right edges
 const boughs=[[-172,-182,66],[-96,-226,78],[-4,-242,84],[96,-224,74],[176,-196,60],[-46,-184,64],[58,-182,58]]
 for(const [bx,by,br] of boughs){
  const sw=sin(time*1.6+bx*.03)*3.5
  dot(bx+sw,by,br,sil)
  // Fiery Technicolor gold-orange rim light on right/bottom-right edge facing sun
  ring(bx+sw+4,by+2,br-1,'#ffad3d88',3.4,-.7,.95)
  slab2d(bx+sw+br*.52,by+4,26,7,blaze,gold,.3)
 }
 // Hanging Spanish moss strands swaying gently
 for(let m=0;m<11;m++){
  const mx=-178+m*35,my=-142-sin(m*1.2)*26
  const swayM=sin(time*2.1+m)*7
  path('M'+mx+' '+my+'Q'+(mx+swayM)+' '+(my+28)+' '+(mx+swayM*.6)+' '+(my+56),sil,3)
  path('M'+(mx+2)+' '+my+'Q'+(mx+2+swayM)+' '+(my+28)+' '+(mx+2+swayM*.6)+' '+(my+56),'#f27a2244',1)
 }
})
// Hero Scarlett on the red-clay ridge: readable warm midtone #D97757, green-ribbon straw hat, raising fist!
const raiseA=pFist
local(472,384,0,()=>{
 // Billowing hoop skirt painted with warm terracotta impasto & deep crimson shadow folds
 path('M-54 14C-42 -30 -18 -56 -10 -78H12C22 -54 44 -28 58 14Q4 24 -54 14Z',sil)
 path('M-10 -76H12C20 -52 38 -26 48 12Q18 18 -6 14C-4 -24 -8 -54 -10 -76Z',heroM)
 // Impasto highlight folds on sunlit right edge of skirt
 slab2d(24,-22,12,38,'#e88b5a',gold,-.22)
 slab2d(34,-4,10,30,blaze,gold,-.26)
 // Bodice in terracotta #D97757 with gold backlight rim
 path('M-12 -78L-15 -112H15L12 -78Z',heroM)
 path('M-12 -78L-15 -112H-2L-4 -78Z','#6e2214')
 // Left arm at waist
 path('M-14 -106Q-30 -88 -22 -68',heroM,6)
 // Right arm rising skyward high above hat brim into defiant fist vow!
 const armAng=-.32-raiseA*1.12
 local(13,-108,armAng,()=>{
  path('M0 0L56 -12',heroM,7.5)
  path('M0 -2L56 -14',gold,2.2)
  dot(60,-13,8.5,heroM);ring(60,-13,9,gold,2.4)
  if(raiseA>.3){shade(60,-13,38*raiseA,'#ffd87877')}
 })
 // Head & wide-brim straw hat with billowing emerald green ribbon!
 dot(0,-124,13,heroM)
 // Warm side-lit face & gold rim
 path('M2 -137A13 13 0 0 1 2 -111',gold,2.5)
 // Wide-brim straw hat tilted heroically
 local(0,-134,-.12+.04*sin(time*2.2),()=>{
  path('M-38 2Q0 -10 40 2Q4 12 -38 2Z','#e8b85a')
  path('M-38 2Q0 -10 40 2',gold,2.2)
  path('M-18 0Q-14 -18 0 -18Q14 -18 18 0Z','#d9a042')
  // Iconic emerald green satin ribbon fluttering in sunset breeze
  const rf=sin(time*5.4)*9
  path('M-18 -2Q0 4 18 -2',ribG,5)
  path('M-18 -1Q-44 '+(10+rf)+' -68 '+(4-rf*.6),ribG,5.5)
  path('M-18 2Q-40 '+(22+rf*.8)+' -58 '+(26-rf*.5),ribG,4)
 })
})
// Drifting sunlit embers & dust sparks across foreground
for(let e=0;e<22;e++){
 const ef=(time*.22+rand(e*19))%1
 const ex=960-ef*980,ey=380-ef*260+sin(time*3+e)*24
 dot(ex,ey,1.6+rand(e)*2.4,e%2?gold:blaze)
}
c.restore()
// Canvas weave grain & classic 1939 epic oil frame border
for(let cy=0;cy<540;cy+=10)line(0,cy,960,cy,'#fff4d808',1)
for(let cx=0;cx<960;cx+=12)line(cx,0,cx,540,'#1a07090a',1)
c.strokeStyle='#18080a';c.lineWidth=14;c.strokeRect(7,7,946,526)
c.strokeStyle='#c9934288';c.lineWidth=1.8;c.strokeRect(20,20,920,500)
text('GONE WITH THE WIND  ·  TARA  ·  1939',480,504,13.5,'#f6d690','Georgia',700)
noise(1300,'#fff0cc18')
```

### O13 · Rebecca

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O13 Rebecca (1940) — Gothic Charcoal on Toothed Paper (William Kentridge style)
const charc='#121111',charcM='#2b2a2b',midG='#585654',paperT='#eeece7',pastelH='#d97757'
const pDrive=phase(0,2.1),pHero=phase(1.8,3.2),pFire=phase(3.25,5.6)
const camZ=1+pDrive*.18+pHero*.14+pFire*.22
const camY=-pDrive*14-pFire*26
// Helper for broken vine-charcoal contour line
function vineLine(x1,y1,x2,y2,col=charc,w=2.2,seed=1){
 const segs=7
 for(let s=0;s<segs;s++){
  if(rand(seed*31+s)<.16)continue
  const a=s/segs,b=(s+.88)/segs
  const jx=(rand(seed*17+s)-.5)*2.4,jy=(rand(seed*23+s)-.5)*2.4
  line(x1+(x2-x1)*a+jx,y1+(y2-y1)*a+jy,x1+(x2-x1)*b-jx*.5,y1+(y2-y1)*b-jy*.5,col,w*(.7+.5*rand(seed+s)))
 }
}
// Helper for broad side-of-charcoal-stick sweep
function stickSweep(x,y,w,h,ang,col){
 local(x,y,ang,()=>{
  box(-w/2,-h/2,w,h,col,h*.3)
 })
}
// Toothed cream-grey paper ground toned ~60% dark-to-mid charcoal grey
bg('#3d3c3b')
c.save()
c.translate(480,270+camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Sky built from broad directional side-of-stick charcoal sweeps (no smooth digital sky)
box(-120,-100,1200,375,'#313030')
for(let i=0;i<78;i++){
 const sx=-80+rand(i*13)*1120,sy=-40+rand(i*19)*300
 stickSweep(sx,sy,84+rand(i*7)*140,14+rand(i*11)*18,-.08+rand(i)*0.16,i%3?'#1f1e1f66':'#5b595655')
}
// Moonlight erased cleanly down to bare paper #EEECE7 from upper right
const moonX=718-pDrive*18,moonY=98+pDrive*8
// Eraser-lifted moon halo (stepped ragged charcoal-eraser lifts, not smooth digital glow)
for(let e=0;e<14;e++){
 const ex=moonX+sin(e*2.1)*38,ey=moonY+cos(e*1.7)*22
 stickSweep(ex,ey,118+rand(e*5)*76,22+rand(e*9)*14,-.18,'#eeece718')
}
dot(moonX,moonY,36,paperT)
dot(moonX+8,moonY-4,28,'#dedbd355')
// Sweeping moonbeam shaft erased diagonally toward Manderley gables
c.save();c.globalAlpha=.16+.05*sin(time*1.4)
path('M'+(moonX-28)+' '+(moonY+22)+'L310 326L610 326L'+(moonX+32)+' '+(moonY+32)+'Z',paperT)
c.restore()
// Distant coastal treeline & moor silhouette in charcoal
path('M-100 324Q160 278 390 306Q640 276 1060 318V420H-100Z','#222122')
// Manderley Gothic Tudor Mansion centered at driveway horizon
local(480,312,0,()=>{
 // Fire backlight glow in pure charcoal-and-paper white (no fake orange!)
 if(pFire>.04){
  for(let pl=0;pl<11;pl++){
   const fx=88+sin(pl*2.4+time*4.2)*46,fy=-94-pl*18*pFire-(time*36+pl*20)%60
   const fr=(18+pl*5)*pFire
   dot(fx,fy,fr,'#eeece755')
   dot(fx+10,fy-8,fr*.7,'#12111166')
  }
 }
 // Mansion main stone mass & wings
 box(-204,-94,408,96,'#1b1a1b')
 // Side-of-stick stone shading on facade
 for(let st=0;st<24;st++){
  stickSweep(-185+rand(st*11)*370,-86+rand(st*7)*80,38,8,0,st%2?'#2c2b2c':'#121111')
 }
 // Steep Tudor Gothic gables & pitched roofs
 path('M-220 -94L-158 -164L-96 -94Z',charc)
 path('M-84 -94L0 -184L84 -94Z',charc)
 path('M96 -94L158 -164L220 -94Z',charc)
 // Tall Tudor chimneys
 for(const cx of [-182,-132,-42,42,132,182]){
  box(cx-5,-188,10,96,charc)
  box(cx-8,-191,16,5,charcM)
 }
 // Eraser-lifted moonlight rim along roofs & battlements
 vineLine(-218,-94,-158,-164,paperT,1.8,1)
 vineLine(-82,-94,0,-184,paperT,2.2,2)
 vineLine(98,-94,158,-164,paperT,2.0,3)
 // 9 tall Gothic mullioned windows (east wing = indices 5..8 flicker then erupt in paper-white flame!)
 for(let i=0;i<9;i++){
  const wx=-168+i*42,east=i>=5
  const flick=east?(.45+.35*sin(time*7.5+i*1.9)+pFire*.6):(.18+.08*sin(time*2+i))
  const winGlow=clamp(flick)
  box(wx-9,-78,18,40,charc)
  box(wx-9,-30,18,24,charc)
  c.save();c.globalAlpha=winGlow
  box(wx-7,-76,14,36,paperT)
  box(wx-7,-28,14,20,east&&pFire>.2?paperT:'#c7c4bc')
  c.restore()
  // Mullion crossbars
  line(wx,-78,wx,-38,charc,1.6);line(wx-9,-58,wx+9,-58,charc,1.6)
  // Beat 3: Roaring paper-white & charcoal tongues of flame bursting from east-wing windows
  if(east&&pFire>.12){
   const fh=26+pFire*64+sin(time*9+i*2)*12
   path('M'+(wx-8)+' -72Q'+(wx-14)+' '+(-72-fh*.5)+' '+(wx+sin(time*8+i)*8)+' '+(-72-fh)+'Q'+(wx+14)+' '+(-72-fh*.4)+' '+(wx+8)+' -72Z',paperT)
   path('M'+(wx-4)+' -72Q'+wx+' '+(-72-fh*.65)+' '+(wx+4)+' -72Z','#2b2a2b')
  }
 }
 // Beat 3: Motionless silhouette of Mrs. Danvers in blazing east-wing window #6!
 if(pFire>.3){
  const dx=84
  c.save();c.globalAlpha=clamp((pFire-.3)*2.4)
  box(dx-15,-88,30,58,paperT)
  ring(dx,-70,22,'#eeece744',6)
  path('M'+(dx-10)+' -30L'+(dx-8)+' -62H'+(dx+8)+'L'+(dx+10)+' -30Z',charc)
  dot(dx,-71,7.5,'#e8e5dd');ring(dx,-71,7.5,charc,2)
  dot(dx-2.6,-72,1.5,charc);dot(dx+2.6,-72,1.5,charc)
  line(dx-3.5,-66.5,dx+3.5,-66.5,charc,1.4)
  c.restore()
 }
 // Arched Gothic doorway & creeping shadow
 path('M-20 2V-46C-20 -66 20 -66 20 -46V2Z','#0a090a')
 vineLine(-20,-46,20,-46,paperT,1.2,9)
})
// Winding moonlit gravel driveway with creeping shadow stretching toward viewer
path('M-120 312H1080V600H-120Z','#2b2a2a')
path('M282 580Q412 444 464 312H496Q556 444 714 580Z','#7e7b74')
path('M348 580Q442 444 474 312H486Q518 444 624 580Z','#d4d1c888')
// Creeping Gothic shadow elongating from Manderley across driveway
const shLen=ease(phase(1.2,4.2))
path('M456 312L'+(418-shLen*110)+' '+(370+shLen*170)+'L'+(542+shLen*90)+' '+(370+shLen*170)+'L504 312Z','#12111188')
// 3 parallax layers of eraser-lifted horizontal mist drifting at different speeds (Kentridge animation)
for(let layer=0;layer<3;layer++){
 const spd=[28,-20,42][layer],baseY=[312,366,422][layer]
 for(let m=0;m<8;m++){
  const mx=(((m*155+time*spd)%1240)+1240)%1240-140
  const my=baseY+sin(m*1.8+layer)*16
  const mw=115+rand(m*13+layer)*95
  stickSweep(mx,my,mw,11+layer*4,-.03,'#eeece736')
  stickSweep(mx+18,my+5,mw*.7,5,0,'#eeece755')
 }
}
// Beat 2-3 Heroine: Second Mrs. de Winter in muted terracotta pastel #D97757 cardigan & velvet headband
const hIn=ease(phase(1.4,2.4)),hFade=1-ease(phase(4.9,5.9))*.25
local(274,478+(1-hIn)*58,0,()=>{
 c.save();c.globalAlpha=hIn*hFade
 // Cardigan & shoulders in solid terracotta pastel with charcoal contour
 path('M-84 96L-66 -22Q0 -46 66 -22L84 96Z',pastelH)
 path('M-84 96L-66 -22Q0 -46 66 -22L84 96Z',charc,3)
 // Cardigan lapel & collar in paper-white + charcoal
 path('M-22 -34L0 18L22 -34Z',paperT);path('M-22 -34L0 18L22 -34Z',charc,2.2)
 // Head tilted up gazing at Manderley
 local(2,-68,-.08+sin(time*1.6)*.03,()=>{
  dot(0,0,34,'#dedad2');ring(0,0,34,charc,2.8)
  // Soft wavy hair in velvety charcoal
  path('M-34 8C-44 -28 -26 -46 4 -44C34 -42 42 -18 32 16C26 -4 14 -24 -4 -26C-22 -28 -28 -6 -34 8Z',charc)
  // Velvet headband in muted terracotta pastel
  path('M-30 -24Q2 -42 30 -22',pastelH,6.5)
  path('M-30 -24Q2 -42 30 -22',charc,1.6)
  // Profile eyes looking up toward manor
  dot(14,-6,2.8,charc);line(8,-14,22,-15,charc,2)
 })
 c.restore()
})
// Nearest foreground velvety-black gnarled branches parting laterally as camera pushes in!
const part=pDrive*72+pFire*38
local(-part,0,0,()=>{
 path('M-100 580V-40H148L112 110L168 192L118 274L162 390L132 580Z',charc)
 path('M118 110Q216 94 278 142',charc,9)
 path('M124 218Q204 198 256 232',charc,6)
})
local(part,0,0,()=>{
 path('M1060 580V-40H812L848 116L792 204L842 288L798 398L828 580Z',charc)
 path('M842 116Q748 92 686 138',charc,9)
 path('M836 226Q756 206 704 238',charc,6)
})
c.restore()
// Tactile charcoal hatching & fine toothed paper grain
hatch('#12111126',.66,5)
hatch('#eeece714',-.48,8)
const vg=c.createRadialGradient(480,270,185,480,270,565)
vg.addColorStop(0,'#12111100');vg.addColorStop(1,'#0c0b0cbb')
bg(vg)
text('REBECCA  ·  MANDERLEY  ·  1940',480,508,13.5,paperT,'Georgia',600)
noise(2600,'#eeece71e')
noise(1600,'#12111120')
```

### O14 · How Green Was My Valley

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O14 How Green Was My Valley (1941) — Opaque Gouache after Kyffin Williams
const skyG='#f1c565',fldG='#86a03f',fldD='#4b6431',coal='#1d1b1e',slate='#48505e',daff='#f6cf2f',heroT='#d97757'
const pDusk=phase(1.75,3.85),pTrack=phase(3.2,6.0),pWheel=phase(1.5,3.5)
// Directional opaque gouache knife stroke
function gStroke(x,y,w,h,col,ang=0){
 local(x,y,ang,()=>{
  box(-w/2,-h/2,w,h,col,1.2)
 })
}
function dashRidge(pts,col=coal,w=3.2){
 for(let i=0;i<pts.length-1;i++){
  const [x1,y1]=pts[i],[x2,y2]=pts[i+1]
  for(let s=0;s<4;s++){
   if((i+s)%3===2)continue
   const a=s/4,b=(s+.78)/4
   line(x1+(x2-x1)*a,y1+(y2-y1)*a,x1+(x2-x1)*b,y1+(y2-y1)*b,col,w)
  }
 }
}
// 3-act camera: high valley establish -> colliery wheel & slag push -> lateral street march track
const camZ=1+phase(1.7,3.0)*.24-phase(3.5,4.4)*.2+phase(4.5,6)*.03
const camX=-phase(1.7,3.0)*76+phase(3.5,4.4)*76
const camY=-phase(1.7,3.0)*18+phase(3.5,4.4)*24
// Pale gold late-afternoon Welsh sky transitioning into smoky coal twilight at dusk
const duskTint=ease(phase(2.4,4.8))
bg(skyG)
c.save()
c.translate(480+camX,270+camY);c.scale(camZ,camZ);c.translate(-480,-270)
box(-140,-100,1240,360,skyG)
if(duskTint>.02){
 c.save();c.globalAlpha=duskTint*.58
 box(-140,-100,1240,260,grad('#2b323d','#967542',250))
 c.restore()
}
// Opaque gouache sky bands & late-sun clouds (drifting smoothly)
for(let i=0;i<56;i++){
 const x=((rand(i*11)*1220+time*14*(.4+rand(i*3)*.6))%1220)-130
 const y=-20+rand(i*17)*225,w=58+rand(i*5)*84,h=11+rand(i*13)*11
 const col=i%3===0?'#f7dc8d':i%3===1?'#e5b34f':'#d9a043'
 gStroke(x,y,w,h,col,-.06+.12*sin(i))
}
// Far Welsh slate-blue mountain range with Kyffin Williams knife flecks
const farPts=[[-120,256],[60,182],[230,224],[420,148],[610,208],[810,142],[1080,214]]
c.beginPath();c.moveTo(-120,380);farPts.forEach(([x,y])=>c.lineTo(x,y));c.lineTo(1080,380);c.closePath()
c.fillStyle=slate;c.fill()
for(let i=0;i<42;i++){
 const fx=-40+rand(i*23)*1040,fy=174+rand(i*19)*96
 gStroke(fx,fy,30+rand(i)*44,8,i%2?'#5b6778':'#373e4a',-.28+rand(i)*.56)
}
dashRidge(farPts,coal,2.8)
// Mid-ground lush green Welsh valley hills (brighter in Beat 1, deepening toward coal dusk in Beat 2-3)
const midPts=[[-120,298],[110,212],[318,266],[524,198],[748,258],[940,204],[1080,248]]
c.beginPath();c.moveTo(-120,440);midPts.forEach(([x,y])=>c.lineTo(x,y));c.lineTo(1080,440);c.closePath()
c.fillStyle=fldG;c.fill()
// Directional gouache brush slabs across green slopes & sunlit rim ridges
for(let i=0;i<84;i++){
 const gx=-60+rand(i*29)*1080,gy=214+rand(i*37)*160
 const col=i%4===0?'#a2bc4e':i%4===1?fldD:i%4===2?fldG:'#374c2c'
 gStroke(gx,gy,28+rand(i*7)*42,9+rand(i*11)*6,col,gx<500?-.32:.32)
}
// Golden low side-light rim along mountain ridges
for(let i=0;i<midPts.length-1;i++){
 line(midPts[i][0],midPts[i][1]+2,midPts[i+1][0],midPts[i+1][1]+2,'#f6cf2f88',2.4)
}
dashRidge(midPts,coal,3.4)
// Looming coal-black slag heap rising in valley basin
const slagGrow=.88+.18*pDusk
local(618,324,0,()=>{
 c.scale(1,slagGrow)
 path('M-136 14L-18 -152L118 14Z',coal)
 // Slate & olive palette-knife flecks on dark coal mountain
 for(let k=0;k<18;k++){
  gStroke(-52+rand(k*13)*96,-12-rand(k*17)*104,24,6,k%2?'#343942':'#4b6431',k%2?-.6:.6)
 }
})
// Colliery pithead winding tower & spinning big iron wheel + rising coal smoke
local(676,274,0,()=>{
 // Steel lattice headframe
 line(-32,54,-12,-132,coal,5.5);line(32,54,12,-132,coal,5.5)
 line(12,-132,74,54,coal,5);line(-12,-132,-56,54,coal,3.5)
 for(let y=-108;y<=32;y+=26)line(-20,y,20,y,coal,2.6)
 // Spinning colliery winding wheel (accelerates in Beat 2!)
 const spin=time*(1.4+pWheel*2.8)
 ring(0,-134,29,coal,5.5);ring(0,-134,24,slate,1.6)
 for(let sp=0;sp<8;sp++){
  const a=spin+sp*pi/4
  line(0,-134,cos(a)*28,-134+sin(a)*28,coal,2.2)
 }
 dot(0,-134,5,daff)
 // Tall brick chimney stack & billowing opaque gouache smoke clouds (thicker in Beat 2-3)
 box(-86,-122,22,174,coal)
 box(-90,-126,30,7,slate)
 const smokeN=6+Math.floor(pDusk*5)
 for(let s=0;s<smokeN;s++){
  const f=(time*.28+s/smokeN)%1
  const sx=-74+f*290+sin(time*2+s)*12,sy=-128-f*108-sin(f*pi)*24
  const sr=12+f*28*(.7+.5*pDusk)
  dot(sx,sy,sr,s%2?'#2c2b30cc':'#48505eaa')
  gStroke(sx-6,sy-4,sr*1.4,8,'#1d1b1eaa',-.2)
 }
})
// Terraced Welsh stone cottages stepping down the hillside road (sliding smoothly in Beat 3 lateral track!)
const streetSlide=pTrack*168
for(let row=0;row<2;row++){
 const count=9
 for(let i=0;i<count;i++){
  const cx=((i*112-streetSlide*(row===0?.55:1)+1120)%1040)-80
  const cy=(row===0?344:402)-((i%5)*10)+row*12
  // Stone cottage block with opaque gouache wall & dark slate roof
  box(cx,cy-42,74,44,row===0?'#3a4448':'#2c3336')
  path('M'+(cx-6)+' '+(cy-42)+'L'+(cx+37)+' '+(cy-64)+'L'+(cx+80)+' '+(cy-42)+'Z',coal)
  // Broken dark gouache outline dashes
  line(cx,cy-42,cx,cy,coal,2.5);line(cx+74,cy-42,cx+74,cy,coal,2.5)
  line(cx-6,cy-42,cx+37,cy-64,daff+'66',1.6)
  // Glowing cottage windows as dusk settles
  const lit=row===1||pDusk>.3
  box(cx+12,cy-31,14,16,lit?daff:'#68727a')
  box(cx+46,cy-31,14,16,lit?'#f1c565':'#545e66')
  box(cx+30,cy-20,12,22,coal)
  box(cx+54,cy-72,9,16,coal)
 }
}
// Winding valley cobblestone road leading eye down into foreground
path('M-120 422Q260 388 540 416Q780 442 1080 398V590H-120Z','#2b302b')
path('M-120 468Q310 434 620 462Q820 478 1080 444V590H-120Z',coal)
for(let r=0;r<45;r++){
 const rx=((r*44-streetSlide*1.3+1400)%1180)-110,ry=432+rand(r*17)*52
 gStroke(rx,ry,26,5,r%2?'#48505e':'#363b38',.05)
}
// Beat 1 foreground yellow daffodils on left hilltop ridge (sliding out as lateral march begins)
const dafX=-pTrack*220
for(let d=0;d<7;d++){
 const dx=48+d*34+dafX,dy=472+sin(d*2.1)*14
 line(dx,dy+28,dx+sin(time*2+d)*4,dy,fldG,3)
 dot(dx+sin(time*2+d)*4,dy,7,daff);dot(dx+sin(time*2+d)*4,dy,3,heroT)
}
// Beat 2-3 Marching singing Welsh miners with glowing yellow headlamps + Hero young Huw in terracotta #D97757!
for(let m=0;m<8;m++){
 const isHero=m===3
 const mx=(((80+m*114+time*42)%1080)-60)
 const stride=sin(time*6.2+m*1.1)
 const my=(isHero?468:454+((m%3)-1)*12)+Math.abs(stride)*4
 const sc=isHero?1.12:.95+(m%2)*.1
 local(mx,my,0,()=>{
  c.scale(sc,sc)
  // Striding boots & trousers in coal black
  line(-5,-26,-6+stride*12,8,coal,6.5);line(5,-26,6-stride*12,8,coal,6.5)
  // Broad coat torso (Hero Huw in #D97757 terracotta + scarf; miners in coal & slate)
  path('M-15 -22L-13 -64H13L15 -22Z',isHero?heroT:coal)
  if(isHero){
   // Knotted terracotta scarf fluttering + yellow daffodil in hand
   path('M-10 -58Q-28 -52 -34 -42',heroT,5)
   line(14,-44,24,-58,fldG,2.4);dot(24,-60,4.5,daff)
  } else {
   // Slate-blue shoulder gouache fleck
   gStroke(-4,-48,14,10,slate,-.2)
  }
  // Head & flat tweed cap / miner's helmet
  dot(0,-74,10.5,isHero?'#e8c49a':'#5b5856');ring(0,-74,10.5,coal,2)
  // Open singing mouth in Beat 3 chorus
  dot(4,-70,2.5+.8*Math.abs(sin(time*7+m)),coal)
  path('M-13 -80Q0 -90 15 -80L19 -77H-13Z',isHero?heroT:coal)
  // Glowing golden miner headlamp beaming dramatically forward through coal dusk!
  if(!isHero){
   dot(12,-80,4.2,daff)
   const bA=.14+.72*pDusk
   c.save();c.globalAlpha=bA
   path('M13 -80L148 -114L148 -42Z','#f6cf2f6e')
   path('M13 -80L98 -96L98 -62Z','#fff3b877')
   shade(16,-80,30,'#f6cf2f99')
   c.restore()
  }
 })
}
c.restore()
// Subtle dusk grade, vignette & 1941 poster border
const vg=c.createRadialGradient(480,270,210,480,270,565)
vg.addColorStop(0,'#1d1b1e00');vg.addColorStop(1,'#14131688')
bg(vg)
c.strokeStyle=coal;c.lineWidth=13;c.strokeRect(6.5,6.5,947,527)
text('HOW GREEN WAS MY VALLEY  ·  1941',480,508,14,skyG,'Georgia',700)
noise(1800,'#1d1b1e24')
```

### O15 · Mrs. Miniver

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O15 Mrs. Miniver (1942) — 1942 British Wartime 3-Plate Stone Lithograph (Newbould / Abram Games)
const cream='#ebdfc2',gBlue='#8497a6',gBlueD='#5c7180',brick='#a23f2d',dGreen='#34503f',keyG='#1e2422'
const pTilt=phase(1.55,3.45),pPlanes=phase(3.05,5.95),pBanner=phase(3.8,4.7)
const grainTick=Math.floor(time*12)
// 3-act camera: church nave & Mrs. Miniver -> bold upward tilt to jagged roof hole -> Spitfires sweeping sky opening
const camZ=1.08+pTilt*.22-pBanner*.18+phase(4.8,6)*.03
const camY=-38+pTilt*132-pBanner*24
const camRot=pTilt*.03*sin(time*.85)
function lithoShape(d,fill,ox=0,oy=0,keyW=2){
 c.save();c.translate(ox,oy);path(d,fill);c.restore()
 path(d,keyG,keyW)
}
bg(cream)
c.save()
c.translate(480,270+camY);c.rotate(camRot);c.scale(camZ,camZ);c.translate(-480,-270)
// Airbrushed wartime grey-blue sky visible through blasted church roof
const skyG=c.createLinearGradient(0,-140,0,260)
skyG.addColorStop(0,gBlueD);skyG.addColorStop(.52,gBlue);skyG.addColorStop(1,cream)
box(-80,-160,1120,450,skyG)
// Stone-litho outlined clouds drifting across open sky
for(let cl=0;cl<5;cl++){
 const cx=((110+cl*210+time*14)%1120)-90,cy=-18+(cl%3)*42
 const cd='M'+(cx-62)+' '+cy+'Q'+(cx-34)+' '+(cy-26)+' '+cx+' '+(cy-16)+'Q'+(cx+38)+' '+(cy-30)+' '+(cx+66)+' '+cy+'Q'+(cx+34)+' '+(cy+12)+' '+(cx-62)+' '+cy+'Z'
 lithoShape(cd,cream,2,-1.5,1.8)
}
// Wartime Blitz searchlight / sunbeam shafts sweeping across sky & cancelling shadow plate!
for(let b=0;b<4;b++){
 const ang=-.38+b*.22+.12*sin(time*1.3+b*1.4)
 beam(210+b*180,-120,66,640,'#ebdfc24c',ang)
}
// Beat 3: Larger crisp RAF Spitfire V-formation sweeping right across the open central sky hole at 4.6s!
const spT=clamp((time-3.0)/2.8)
const spBaseX=210+spT*560,spBaseY=158-spT*128
const formation=[[0,0,1.22],[-84,38,1.02],[78,42,1.0],[-158,78,.84],[152,82,.82]]
if(time>2.6){
 formation.forEach(([ox,oy,sc],k)=>{
  const sx=spBaseX+ox,sy=spBaseY+oy+sin(time*3+k)*3
  local(sx,sy,-.26,()=>{
   c.scale(sc,sc)
   path('M-46 0L48 0L56 4L48 8L-46 6L-56 14V-8Z',keyG)
   path('M-6 -44C12 -44 21 -16 21 0C21 18 12 46 -6 46C-16 36 -16 -34 -6 -44Z',gBlueD)
   path('M-6 -44C12 -44 21 -16 21 0C21 18 12 46 -6 46C-16 36 -16 -34 -6 -44Z',keyG,2)
   dot(3,-23,7,cream);dot(3,-23,4.4,brick)
   dot(3,23,7,cream);dot(3,23,4.4,brick)
   line(56,-11,56,15,cream,2)
  })
 })
}
// Dramatic shattered church roof vault & jagged bombed masonry framing the open sky hole
lithoShape('M-80 -160H332L286 -64L324 -12L238 64L254 148L216 212V480H-80Z',dGreen,-2,1.5,2.4)
lithoShape('M1040 -160H628L674 -58L636 -4L724 72L704 152L744 216V480H1040Z',dGreen,2,-1.5,2.4)
// Stone nave columns & Gothic arches inside bombed church
box(216,204,528,266,cream);box(220,208,520,260,'#8497a646')
for(const ax of [276,684]){
 box(ax-18,196,36,240,'#b8ad94');c.strokeStyle=keyG;c.lineWidth=2.2;c.strokeRect(ax-18,196,36,240)
}
// Shattered Gothic east stained-glass window centered in nave
path('M414 416V238C414 182 546 182 546 238V416Z',gBlueD)
path('M414 416V238C414 182 546 182 546 238V416Z',keyG,3.2)
path('M428 406V248C428 202 532 202 532 248V406Z',gBlue)
path('M430 250L478 238L458 286L430 274Z',brick);path('M482 244L528 256L528 296L496 278Z',cream)
path('M430 336L476 322L476 396L430 396Z',dGreen);path('M484 330L528 346L528 396L484 396Z',brick)
line(480,198,480,408,keyG,4.5);line(422,298,538,298,keyG,3.6)
// Chunky splintered wooden roof rafters jutting inward around the blasted roof opening
const rafters=[[92,-88,334,-14],[118,-18,302,48],[146,66,282,118],[868,-82,624,-8],[842,-12,658,56],[814,72,678,124]]
for(const [x1,y1,x2,y2] of rafters){
 line(x1+2,y1+4,x2+2,y2+4,brick,5.5)
 line(x1,y1,x2,y2,keyG,12)
 line(x1,y1-4,x2,y2-4,cream,2)
}
// Diagonal pale sunbeams pouring into church nave (cancelling crayon shadows where they fall)
for(let sb=0;sb<3;sb++)beam(320+sb*126,-20,76,480,'#ebdfc248',.24+.04*sin(time*.9+sb))
// Wooden church pews & frontally standing wartime villagers singing hymns
box(196,386,568,94,'#5c4a3c');c.strokeStyle=keyG;c.lineWidth=2.4;c.strokeRect(196,386,568,94)
for(let p=0;p<9;p++){
 if(p===4)continue
 const vx=224+p*64,vh=52+rand(p*13)*14
 lithoShape('M'+(vx-18)+' 422L'+(vx-14)+' '+(422-vh)+'Q'+vx+' '+(412-vh)+' '+(vx+14)+' '+(422-vh)+'L'+(vx+18)+' 422Z',p%2?gBlueD:dGreen,1.5,1,2)
 dot(vx,402-vh-pTilt*6,10.5,cream);ring(vx,402-vh-pTilt*6,10.5,keyG,2)
 box(vx-10,396,20,14,cream);c.strokeStyle=keyG;c.lineWidth=1.6;c.strokeRect(vx-10,396,20,14)
}
// Heroine Mrs. Miniver in front row: lace straw hat, hymnal & brick-red Miniver Rose!
local(480,414,0,()=>{
 lithoShape('M-34 36L-26 -46Q0 -58 26 -46L34 36Z',gBlue,2,1.5,2.4)
 lithoShape('M-12 -46L0 -18L12 -46Z',cream,0,0,1.8)
 local(0,-66,-pTilt*.26,()=>{
  dot(0,0,15,cream);ring(0,0,15,keyG,2.2)
  lithoShape('M-32 -6Q0 -18 32 -6Q0 4 -32 -6Z',cream,1.5,-1,2.2)
  lithoShape('M-15 -10Q0 -26 15 -10Z',dGreen,0,0,2)
  line(-15,-10,15,-10,brick,4)
 })
 box(-18,-18,36,24,cream);c.strokeStyle=keyG;c.lineWidth=2;c.strokeRect(-18,-18,36,24)
 line(0,-18,0,6,keyG,1.6)
 dot(16,-24,7.5,brick);ring(16,-24,7.5,keyG,1.8);dot(16,-24,3,cream)
})
for(let d=0;d<22;d++){
 dot(250+rand(d*19)*460+sin(time*1.2+d)*14,((rand(d*23)*390+time*18)%390)-10,1.8,cream)
}
c.restore()
hatch('#5c718026',.58,4.5);hatch('#1e242218',.58,8)
const banY=446+(1-pBanner)*12
box(0,banY,960,94,brick);box(0,banY-5,960,5,cream);line(0,banY-5,960,banY-5,keyG,2.2)
text('MRS. MINIVER  ·  LONDON  ·  1942',482,banY+42,28,keyG,'Georgia',800)
text('MRS. MINIVER  ·  LONDON  ·  1942',480,banY+40,28,cream,'Georgia',800)
text('ENDURE  ·  STAND TOGETHER',480,banY+70,12,'#f4ddb0','Georgia',700)
c.strokeStyle=cream;c.lineWidth=14;c.strokeRect(7,7,946,526)
c.strokeStyle=keyG;c.lineWidth=2.4;c.strokeRect(16,16,928,508)
for(let g=0;g<900;g++){box(rand(g*13+grainTick*7)*960,rand(g*29+grainTick*11)*540,2.2,1.2,g%2?'#1e242222':'#ebdfc21e')}
```

### O16 · Casablanca

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O16 Casablanca (1942/43) — 1940s Hollywood Studio Glamour B&W (Arthur Edeson)
const blk='#0b0b0d',dk='#1c1c20',mid='#54545b',lt='#d9d7d0',wht='#f6f4ee',heroO='#d97757'
const isTarmac=time>=3.55
const flicker=.97+.03*sin(time*27.3)
const pCafe=phase(0,3.45),pToast=phase(1.75,3.25),pAir=phase(3.55,6.0)
// Crisp silver-gelatin dark ground
bg(blk)
c.save()
if(!isTarmac){
 // === ACT 1 & 2 (0.0s–3.55s): RICK'S CAFÉ AMÉRICAIN — long studio glide to Rick's toast ===
 const camZ=1+pToast*.26
 const camX=-pCafe*38-pToast*46
 const camY=-pToast*18
 c.translate(480+camX,270+camY);c.scale(camZ,camZ);c.translate(-480,-270)
 box(-140,-100,1240,740,grad('#141417','#2e2e33',540))
 // Moorish horseshoe arches along Café Américain back wall
 for(const ax of [185,480,775]){
  path('M'+(ax-116)+' 460V162C'+(ax-116)+' 84 '+(ax-36)+' 58 '+ax+' 58C'+(ax+36)+' 58 '+(ax+116)+' 84 '+(ax+116)+' 162V460Z','#1c1c20')
  path('M'+(ax-96)+' 460V168C'+(ax-96)+' 104 '+(ax-32)+' 82 '+ax+' 82C'+(ax+32)+' 82 '+(ax+96)+' 104 '+(ax+96)+' 168V460Z','#34343a')
  // Moroccan latticework inside archway
  for(let ly=124;ly<320;ly+=28)line(ax-92,ly,ax+92,ly,'#14141766',1.4)
 }
 // Soft airbrushed spotlight shafts visible through drifting tobacco smoke
 beam(840,-20,136,680,'#f6f4ee24',.62+.06*sin(time*.8))
 beam(170,-30,112,640,'#f6f4ee1a',-.42+.04*cos(time*.7))
 // Rotating overhead Moroccan ceiling fan casting sweeping blades
 local(492,102,0,()=>{
  line(0,-110,0,0,blk,5)
  for(let b=0;b<4;b++){
   const a=time*2.1+b*pi/2
   const bx=cos(a)*136,by=sin(a)*28
   path('M0 0L'+bx+' '+(by-8)+'L'+bx+' '+(by+8)+'Z','#0e0e11cc')
  }
  dot(0,0,12,dk);ring(0,0,12,lt+'44',1.5)
 })
 // Left midground: Sam at upright piano & Ilsa silhouette in soft studio key light
 local(198,358,0,()=>{
  box(-72,-44,126,104,'#141417');box(-66,-38,114,16,'#2d2d33')
  box(-58,-8,96,10,lt) // piano keys
  // Sam seated in white jacket
  path('M28 58L36 -18Q54 -28 72 -16L78 58Z',lt)
  dot(54,-38,16,'#2a2a2e');ring(54,-38,16,lt+'55',1.5)
  // Ilsa leaning softly by piano with glamour backlight halo
  shade(-42,-68,58,'#f6f4ee44')
  path('M-64 58L-56 -32Q-38 -42 -22 -28L-16 58Z','#d8d6ce')
  dot(-40,-58,17,'#e4e2da')
  path('M-56 -58Q-44 -82 -20 -66Q-14 -42 -28 -36Q-48 -36 -56 -58Z','#232327')
  // Twin catchlights in glamour soft-focus eye
  dot(-33,-60,2,wht);dot(-36,-57,1.2,wht)
 })
 // Right-center foreground: Rick at café table (ONLY Rick carries #D97757 costume color!)
 local(586,348,0,()=>{
  // Soft studio rim glow behind Rick's shoulders
  shade(-8,-66,188,'#f6f4ee48')
  // Crisp tailored café dinner jacket in dedicated #D97757 color (only color in frame)
  path('M-118 168L-92 6Q-48 -28 0 -24Q48 -28 94 6L118 168Z',heroO)
  // Deep noir shadow across left half of jacket (short-key studio lighting)
  path('M-118 168L-92 6Q-48 -28 0 -24L-14 168Z','#18100d99')
  // White dress shirt & crisp black bow tie
  path('M-24 -22L0 44L24 -22Z',wht)
  path('M-19 -8L0 0L19 -8L19 7L0 -1L-19 7Z',blk)
  // Glamour retouched head with smooth studio key-light gradient & Rembrandt triangle
  const fG=c.createLinearGradient(-38,-92,42,-82)
  fG.addColorStop(0,'#1f1f23');fG.addColorStop(.46,'#525258');fG.addColorStop(.78,'#cfcdc5');fG.addColorStop(1,'#f2f0e8')
  path('M-38 -92C-38 -140 38 -140 38 -92C38 -52 24 -24 0 -20C-24 -24 -38 -52 -38 -92Z',fG)
  path('M-22 -84L-7 -76L-18 -64Z','#b8b6ae70')
  // Sleek noir parted hair silhouette with silver sheen
  path('M-40 -98Q-34 -144 4 -144Q42 -144 38 -98Q8 -124 -40 -98Z',blk)
  path('M-16 -132Q8 -136 28 -122','#f6f4ee55',2.6)
  // Twin studio catchlights per eye & sculpted nose/mouth shadow
  line(-22,-98,-6,-96,blk,2.2);line(6,-96,24,-98,blk,2.2)
  dot(-14,-88,2.2,wht);dot(-17,-85,1.1,wht)
  dot(16,-88,2.4,wht);dot(13,-85,1.2,wht)
  path('M-9 -52Q0 -48 11 -52','#2c2c30',2)
  // Raised hand holding coupe champagne glass ("Here's looking at you, kid")
  const lift=pToast*38
  local(-76,12-lift,-.12*pToast,()=>{
   path('M-24 -28H24L16 -8Q0 0 -16 -8Z','#f6f4eeaa')
   path('M-24 -28H24',wht,2)
   line(0,-4,0,28,wht,2.5);line(-14,28,14,28,wht,2.8)
   // Specular glint on glass rim
   shade(14,-24,18,'#ffffff88')
  })
  // Café table & glowing shaded table lamp
  path('M-164 102Q0 86 174 104V186H-164Z','#e4e2da')
  path('M-164 102Q0 86 174 104',blk,2)
  local(114,76,0,()=>{
   shade(0,-26,86,'#f6f4ee66')
   path('M-26 -14L-16 -46H16L26 -14Z',wht)
   line(0,-14,0,18,dk,4);box(-14,18,28,6,dk,2)
  })
 })
 // Drifting translucent curls of cigarette smoke catching the spotlight beam
 for(let s=0;s<7;s++){
  const f=(time*.26+s/7)%1
  const sx=478+sin(time*1.6+s*1.4)*38+f*64,sy=362-f*275
  c.save();c.globalAlpha=(1-f)*.24
  path('M'+sx+' '+sy+'Q'+(sx-32)+' '+(sy-30)+' '+(sx+22)+' '+(sy-66),wht,8+f*18)
  c.restore()
 }
 // Iconic diagonal Venetian blind slat shadows falling across Café wall & figures
 for(let i=0;i<10;i++){
  local(480,-20+i*58,-.26,()=>{
   box(-680,0,1360,20,'#06060868')
  })
 }
} else {
 // === ACT 3 (3.55s–6.0s): MISTY CASABLANCA AIRPORT — sweeping searchlight, Electra plane & Rick's pull-back ===
 const pull=ease(phase(3.55,5.9))
 const camZ=1.34-pull*.34
 const camX=-36*(1-pull)
 const camY=-12*(1-pull)
 c.translate(480+camX,270+camY);c.scale(camZ,camZ);c.translate(-480,-270)
 // Dark outdoor tarmac sky (mid-dark studio night, wet runway sheen)
 box(-140,-100,1240,420,grad('#0a0a0d','#2b2b30',330))
 box(-140,320,1240,320,grad('#232327','#0b0b0e',560))
 // Sweeping Casablanca airport searchlight beams cutting brightly through silver fog!
 const sweepAng=-.52+sin(time*1.4)*.46
 beam(782,318,108,700,'#f6f4ee48',sweepAng+pi)
 beam(148,324,88,650,'#f6f4ee34',-sweepAng*.7+pi)
 // Hangar silhouette on far left horizon
 box(-80,256,240,68,'#18181d');path('M-80 256Q40 222 160 256Z','#232329')
 // Iconic silver-grey Lockheed Electra twin-prop airliner heroically visible on right tarmac!
 local(648,312,0,()=>{
  shade(-14,-18,195,'#f0eee658')
  // Gleaming aluminum fuselage & arched tail
  const fusG=c.createLinearGradient(0,-36,0,22)
  fusG.addColorStop(0,'#d4d2ca');fusG.addColorStop(.5,'#5e5e66');fusG.addColorStop(1,'#1e1e22')
  path('M-168 6Q-104 -36 36 -30L172 -12L186 -52L204 -52L192 6L146 16L-148 18Z',fusG)
  path('M-164 -2Q-94 -28 28 -26','#ffffff99',2.4)
  // Cockpit windshield & warm lit passenger portholes
  path('M-116 -14L-84 -22L-80 -8L-114 -6Z',wht)
  for(let p=0;p<6;p++)dot(-54+p*25,-10,3.6,wht)
  // Swept low wing & twin spinning propellers catching searchlight glint
  path('M-136 10L74 28L-46 38Z','#2c2c32')
  for(const px of [-96,-24]){
   box(px-13,-6,26,20,'#242429',4)
   ring(px,5,32,'#f6f4ee52',2.2)
   const pa=time*19+px
   line(px+cos(pa)*31,5+sin(pa)*31,px-cos(pa)*31,5-sin(pa)*31,'#ffffffcc',2.6)
  }
  line(-88,18,-88,48,blk,5);dot(-88,48,11,blk)
 })
 // Wet tarmac runway light reflections
 for(let r=0;r<9;r++)box(90+r*105,362+(r%3)*34,54+rand(r)*46,3,'#f6f4ee38',1)
 // Background silhouettes of Captain Renault & Ilsa in fog
 local(212,356,0,()=>{
  path('M-22 68L-18 -14Q0 -24 18 -14L24 68Z','#18181c')
  dot(0,-30,11,'#2c2c32');box(-13,-44,24,8,'#16161a');line(-13,-37,16,-37,'#e4e2da',2)
 })
 // Hero Rick positioned left-of-center (x=342) turning back in sleek fedora & upturned trench coat (#D97757 accent!)
 local(342,374,0,()=>{
  shade(8,-58,155,'#f6f4ee58')
  // Tailored double-breasted noir trench coat in warm #D97757 spot color with crisp lapel sculpting
  path('M-68 154L-54 -22Q-26 -38 0 -34Q26 -38 56 -22L68 154Z',heroO)
  path('M-68 154L-54 -22Q-18 -36 0 -34L-18 154Z','#160e0aa8')
  // Belted waist & crisp upturned trench collar
  box(-56,42,112,12,'#823c26',2)
  path('M-34 -16L-44 -54L-8 -30Z','#8f442d');path('M34 -16L44 -54L8 -30Z',heroO)
  // Glancing head with luminous silver-gelatin rim profile
  const headG=c.createLinearGradient(-22,-66,24,-66)
  headG.addColorStop(0,'#1a1a1e');headG.addColorStop(.65,'#5e5e64');headG.addColorStop(1,'#e6e4dc')
  dot(0,-66,23,headG)
  path('M5 -88A23 23 0 0 1 5 -44',wht,2.6)
  dot(11,-68,2.4,wht)
  // Iconic tilted Casablanca fedora with gleaming ribbon highlight
  path('M-56 -80Q0 -96 60 -74Q4 -68 -56 -80Z',blk)
  path('M-32 -84L-22 -114Q2 -120 26 -112L34 -80Z','#1a1a1f')
  path('M-30 -88Q2 -94 32 -86',wht+'99',3.2)
  dot(36,-48,2.8,wht);shade(36,-48,16,'#ffffff66')
 })
 // Local swirling tarmac mist bands
 for(let m=0;m<10;m++){
  const mx=((m*125+time*24*(m%2?1:-.6))%1200+1200)%1200-120
  shade(mx,342+(m%4)*30,86+rand(m)*48,'#f0eee634')
 }
}
c.restore()
// Classic 1940s studio diffusion vignette, subtle flicker & Academy frame letterbox
c.save();c.globalAlpha=1-flicker;bg('#ffffff');c.restore()
const vg=c.createRadialGradient(480,270,175,480,270,565)
vg.addColorStop(0,'#0a0a0c00');vg.addColorStop(1,'#050507c4')
bg(vg)
box(0,0,960,24,'#070709');box(0,516,960,24,'#070709')
text("CASABLANCA  ·  1942",480,532,11.5,'#e7dfd1','Georgia',600)
noise(1800,'#f6f4ee18')
```

### O17 · Going My Way

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O17 Going My Way (1944) — Backlit Chartres/Harry Clarke Gothic Stained-Glass Window
const cobalt='#1b3f9e',ruby='#b3121f',gold='#e3a526',lead='#16161a',heroGl='#d97757',emer='#1d6b52',amb='#f2d7a4'
const pTilt=phase(0,2.25),pChoir=phase(2.1,3.75),pFloor=phase(3.8,5.8)
// 3-act camera: start high on golden star -> tilt down onto Father O'Malley & choir -> settle on floor light pools
const camZ=1.32-pTilt*.16+pChoir*.14-pFloor*.26
const camY=128*(1-pTilt)-pChoir*14-pFloor*22
const camX=sin(pChoir*pi)*24
const sunX=sin(time*.58)*165
function glassPiece(pts,baseCol,seed,glow=0){
 c.beginPath()
 pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.closePath()
 c.fillStyle=baseCol;c.fill()
 // ±8% organic glass variation + streaky sheen + brown edge mat
 c.fillStyle=rand(seed*17)>.5?'#fff8dc1a':'#16161a1e';c.fill()
 if(glow>0){c.fillStyle='rgba(255,244,205,'+glow.toFixed(2)+')';c.fill()}
 c.strokeStyle='#3d241488';c.lineWidth=3.6;c.stroke()
 c.strokeStyle=lead;c.lineWidth=2.4;c.stroke()
}
function lancetPath(cx,w,topY,botY){
 c.beginPath()
 c.moveTo(cx-w/2,botY);c.lineTo(cx-w/2,topY+w*.52)
 c.quadraticCurveTo(cx-w/2,topY+w*.08,cx,topY)
 c.quadraticCurveTo(cx+w/2,topY+w*.08,cx+w/2,topY+w*.52)
 c.lineTo(cx+w/2,botY);c.closePath()
}
// Deep cathedral interior stonework behind glowing triple lancets
bg('#0c101b')
c.save()
c.translate(480+camX,270+camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Neighbouring glowing stained-glass lancets at left & right edges (per spec: 60% main + glowing neighbors)
const specs=[[118,176,58,438,false],[480,418,18,448,true],[842,176,58,438,false]]
specs.forEach(([cx,w,topY,botY,isMain],li)=>{
 c.save()
 lancetPath(cx,w,topY,botY);c.clip()
 // Chartres cobalt-blue diamond quarries across sky & background
 const qW=28,qH=36
 for(let r=-1;r<15;r++){
  for(let col=-1;col<Math.ceil(w/qW)+2;col++){
   const qx=cx-w/2+col*qW+(r%2)*qW*.5,qy=topY+r*qH
   const dSun=Math.hypot(qx-(480+sunX*.7),qy-210)
   const gl=clamp(1-dSun/260)*.34
   const blueSh=(r+col+li)%3===0?'#224db8':(r+col)%2?cobalt:'#153282'
   glassPiece([[qx,qy-qH/2],[qx+qW/2,qy],[qx,qy+qH/2],[qx-qW/2,qy]],blueSh,r*37+col*13+li,gl)
  }
 }
 // Ruby-red beaded border ringing every lancet edge
 const bW=isMain?26:18
 for(let y=topY+36;y<botY;y+=22){
  for(const side of [-1,1]){
   const bx=cx+side*(w/2-bW/2)
   box(bx-bW/2,y,bW,21,ruby)
   c.strokeStyle=lead;c.lineWidth=2.6;c.strokeRect(bx-bW/2,y,bW,21)
   dot(bx,y+10.5,4.2,gold);ring(bx,y+10.5,4.2,lead,1.4)
  }
 }
 if(!isMain){
  // Side lancet Gothic medallions & emerald botanical leaded motifs
  for(const my of [162,286,386]){
   dot(cx,my,42,gold);ring(cx,my,42,lead,4)
   dot(cx,my,28,ruby);ring(cx,my,28,lead,3)
   dot(cx,my,14,emer);ring(cx,my,14,lead,2.4)
  }
 } else {
  // === MAIN CENTRAL LANCET ===
  // 1. Golden 8-pointed Star Medallion & "SWINGING ON A STAR" stained-glass banner at apex
  const starY=106
  dot(cx,starY,60,ruby);ring(cx,starY,60,lead,5)
  dot(cx,starY,48,gold);ring(cx,starY,48,lead,3.5)
  for(let r=0;r<8;r++){
   const a=r*pi/4+time*.12
   path('M'+cx+' '+starY+'L'+(cx+cos(a)*44)+' '+(starY+sin(a)*44)+'L'+(cx+cos(a+.24)*16)+' '+(starY+sin(a+.24)*16)+'Z','#fff4c4')
   path('M'+cx+' '+starY+'L'+(cx+cos(a)*44)+' '+(starY+sin(a)*44),lead,1.6)
  }
  dot(cx,starY,11,gold);ring(cx,starY,11,lead,2.4)
  // Curved parchment-amber ribbon beneath star
  path('M'+(cx-158)+' 182Q'+cx+' 148 '+(cx+158)+' 182L'+(cx+148)+' 210Q'+cx+' 176 '+(cx-148)+' 210Z',amb)
  path('M'+(cx-158)+' 182Q'+cx+' 148 '+(cx+158)+' 182L'+(cx+148)+' 210Q'+cx+' 176 '+(cx-148)+' 210Z',lead,3.4)
  text('SWINGING ON A STAR',cx,188,15,'#2a180e','Georgia',800)
  // Floating leaded musical staff & notes animating with Father O'Malley's conducting!
  const beat=sin(time*5.4)
  for(let st=0;st<4;st++){
   const sy=222+st*6
   path('M'+(cx-132)+' '+sy+'Q'+cx+' '+(sy-8+beat*4)+' '+(cx+132)+' '+sy,lead,1.5)
  }
  for(let n=0;n<6;n++){
   const nx=cx-104+n*42,ny=230+sin(n*1.9+time*4)*9
   dot(nx,ny,5.2,gold);ring(nx,ny,5.2,lead,2)
   line(nx+5,ny,nx+5,ny-20,lead,2.2)
  }
  // 2. Choirboys in ruby cassocks & white surplices flanking Father O'Malley (grisaille painted faces)
  for(const [dx,phaseOff] of [[-116,0],[-64,1.2],[64,2.4],[116,3.5]]){
   const bx=cx+dx,sing=Math.abs(sin(time*5.2+phaseOff))
   // Ruby cassock cut into leaded panels
   glassPiece([[bx-22,448],[bx-18,354],[bx+18,354],[bx+22,448]],ruby,bx+1)
   // White surplice over shoulders
   glassPiece([[bx-24,394],[bx-18,342],[bx+18,342],[bx+24,394]],'#f3ebd6',bx+2)
   // Grisaille pale-amber face with fine dark-brown linework
   dot(bx,322,15,amb);ring(bx,322,15,lead,2.8)
   path('M'+(bx-15)+' 320Q'+bx+' 302 '+(bx+15)+' 320',lead,4)
   dot(bx-5,319,1.8,'#3a2214');dot(bx+5,319,1.8,'#3a2214')
   dot(bx,329,2.2+sing*2.2,'#3a2214')
   // Songbook
   box(bx-11,368,22,16,gold);c.strokeStyle=lead;c.lineWidth=2;c.strokeRect(bx-11,368,22,16)
  }
  // 3. Hero Father O'Malley centered (> half window height) in warm terracotta-orange glass #D97757!
  // Cut glass cloak & cassock in dedicated #D97757 orange glass
  glassPiece([[cx-44,448],[cx-36,314],[cx,314],[cx-8,448]],heroGl,101,.08)
  glassPiece([[cx,314],[cx+36,314],[cx+44,448],[cx-8,448]],'#e5875f',102,.12)
  // Roman priest collar (bright cream glass)
  box(cx-13,310,26,11,'#fff9ea');c.strokeStyle=lead;c.lineWidth=2.4;c.strokeRect(cx-13,310,26,11)
  // Grisaille face & warm joyful expression
  dot(cx,286,24,amb);ring(cx,286,24,lead,3.4)
  dot(cx-8,282,2.4,'#362012');dot(cx+8,282,2.4,'#362012')
  path('M'+(cx-9)+' 294Q'+cx+' 303 '+(cx+9)+' 294','#362012',2.2)
  // Straw boater hat in golden stained glass
  glassPiece([[cx-38,266],[cx+38,266],[cx+32,273],[cx-32,273]],gold,103,.15)
  glassPiece([[cx-23,266],[cx-20,248],[cx+20,248],[cx+23,266]],gold,104,.1)
  box(cx-21,260,42,6,ruby);c.strokeStyle=lead;c.lineWidth=1.8;c.strokeRect(cx-21,260,42,6)
  // Conducting hand waving baton rhythmically to choir!
  const batAng=-.35+beat*.48
  local(cx+32,338,batAng,()=>{
   line(0,0,46,-26,lead,4.5);line(0,0,46,-26,gold,2)
   dot(48,-27,4.5,'#fff4c4')
  })
  // Songbook in left hand
  glassPiece([[cx-56,356],[cx-20,348],[cx-18,382],[cx-54,390]],gold,105)
 }
 // Luminous backlight bloom sweeping across cut glass & eating slightly into lead lines
 shade(cx+sunX*.55,216,220,'#fff3c458')
 // Glass seed bubbles catching light
 for(let b=0;b<18;b++){
  dot(cx-w*.4+rand(b*19+li)*w*.8,topY+40+rand(b*29+li)*360,1.4+rand(b)*1.4,'#fff8e044')
 }
 c.restore()
 // Heavy Gothic stone tracery & lead arch border
 lancetPath(cx,w,topY,botY);c.strokeStyle='#080b12';c.lineWidth=isMain?9:7;c.stroke()
})
// Chapel nave marble floor & pews receiving jewel-toned stained-glass light pools!
box(-140,446,1240,180,'#0e121e')
// Perspective marble nave aisle lines
for(let a=-4;a<=4;a++){
 line(480+a*56,446,480+a*138,595,'#252c4066',1.5)
}
// Glowing jewel-toned rose, cobalt & gold light shafts pouring onto marble aisle floor
for(let b=0;b<5;b++){
 const bx=240+b*120,col=['#2b65d93c','#d9263438','#f2b83840','#268c6a34','#d9775738'][b]
 beam(bx,220,76,340,col,-.22+sunX*.0014)
 // Pooled light bloom on marble floor
 shade(bx+sunX*.34-48,486+(b%2)*22,68,col.slice(0,7)+'5a')
}
// Flickering chapel altar candles at bottom flanks
for(const ax of [196,222,738,764]){
 const fl=sin(time*11+ax)*2
 box(ax-3,454,6,26,'#ede3ca')
 path('M'+ax+' 452Q'+(ax-5)+' 442 '+(ax+fl)+' 432Q'+(ax+5)+' 442 '+ax+' 452Z','#ffe484')
 shade(ax,440,26,'#ffd46648')
}
c.restore()
text('GOING MY WAY  ·  ST. DOMINIC CHAPEL  ·  1944',480,522,12.5,'#e7dfd1','Georgia',600)
noise(1000,'#fff2d016')
```

### O18 · The Lost Weekend

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O18 The Lost Weekend (1945) — Monospaced Pica Typewriter ASCII Art (Paul Smith style)
const paperC='#ebe6da',inkK='#1d1c21',ribbonO='#d4704f'
const pType=phase(0,1.55),pTilt=phase(1.9,3.75),pShop=phase(3.65,5.3)
const camZ=1+pTilt*.16+pShop*.12
const camTilt=sin(pTilt*pi)*.072-pShop*.018
const camX=-pShop*48+pTilt*18
const camY=-pTilt*10-pShop*12
// Warm cream manuscript paper with subtle rag fibers & red typewriter margin rule
bg(paperC)
for(let f=0;f<45;f++)line(0,rand(f*19)*540,960,rand(f*19)*540+2,'#cfc6b224',1)
c.save()
c.translate(480+camX,270+camY);c.rotate(camTilt);c.scale(camZ,camZ);c.translate(-480,-270)
line(58,-60,58,600,'#c95c4852',1.6);line(62,-60,62,600,'#c95c4828',1)
// Fixed pica monospaced grid: 82 cols × 30 rows (85–95% cells struck; darks use overstrike M#)
const cols=82,rows=30,cw=10.6,rh=15.4,ox=68,oy=34
const totalCells=cols*rows
const typedLimit=Math.floor(totalCells*(.22+.78*pType))
const walkStride=sin(time*7.5)
const halluShift=sin(time*2.6)*pTilt*3.2
c.textAlign='center';c.textBaseline='middle'
c.font='700 13px "Menlo","Courier New",monospace'
// Pass 1: Black typewriter ribbon grid (Manhattan 3rd Ave El-train, tenements, hard shadows, pawnbroker)
for(let r=0;r<rows;r++){
 for(let col=0;col<cols;col++){
  const idx=r*cols+col
  if(idx>typedLimit)break
  const x=ox+col*cw
  // Mechanical key alignment quirk: a few keys consistently strike 1.5px high or low
  const keyJitter=(col%11===3)?-1.6:(col%13===5)?1.5:0
  const y=oy+r*rh+keyJitter
  // 1-point perspective coordinates relative to Third Ave vanishing point (col=44, r=14)
  const vpC=44+halluShift,vpR=14
  const dx=col-vpC,dy=r-vpR
  let ch='',over='',isHero=false
  // 1) Sky & atmospheric distant haze (light keys . : -)
  if(r<14){
   ch=((col+r)%3===0)?'.':((col*3+r)%5===0?':':'-')
  }
  // 2) Left & right Manhattan tenement facades (brick courses _ | and bright unprinted highlight windows)
  const leftWall=col<26+r*.45&&r>=2&&r<=23
  const rightWall=col>54-r*.38&&r>=1&&r<=23
  if(leftWall||rightWall){
   const bEdge=(col%9===0)
   const win=(r%4===2)&&(col%4===2||col%4===3)&&r<20
   if(win){
    ch=(rand(idx)>.65)?' ':'.' // bare paper for bright window highlights
   } else if(bEdge){
    ch='|'
   } else {
    ch=(r%2===0)?'_':(col<14||col>68?'#':'=')
    if(col<10||col>72)over='M'
   }
  }
  // 3) Overhead Third Avenue Elevated Train steel trestle & girders (I H X #)
  const elTop=r>=2&&r<=5&&(col>16&&col<68)
  const elPillar=((col===18||col===19||col===29||col===63||col===64)&&(r>=4&&r<=26))
  // Beat 2 hallucinatory multiplying El-train pillars!
  const halluPillar=pTilt>.15&&((Math.abs(col-Math.round(23+halluShift))<1)||(Math.abs(col-Math.round(58-halluShift))<1))&&r>=4&&r<=25
  if(elTop){
   ch=(r===2||r===5)?'#':'H';over='X'
  }
  if(elPillar||halluPillar){
   ch='I';over='H'
  }
  // 4) Street pavement & hard-sidelight dense crisp diagonal cast shadows!
  if(r>=21){
   const shad=((col+r*2)%11<4)
   ch=shad?'#':((col+r)%2?'=':'-')
   if(shad)over='M'
  }
  // 5) Right side Pawnbroker 3-ball emblem + J. GOLDMAN LOANS + swinging CLOSED sign (highlights in Beat 3)
  const inSignBox=col>=54&&col<=78&&r>=7&&r<=15
  if(inSignBox){
   if(r===7||r===15||col===54||col===78){ch='#';over='M'}
   else {ch=' ';over=''}
  }
  // Hanging 3-ball pawnbroker cluster at cols 50..56, rows 16..20
  if(Math.hypot(col-52,r-17)<1.8||Math.hypot(col-50,r-19.5)<1.6||Math.hypot(col-54,r-19.5)<1.6){
   ch='@';over='O'
  }
  // 6) HERO: Don Birnam struck in RED-ORANGE ribbon (#D4704F), fills > 1/3 frame height!
  // Positioned left-center striding with fedora hat & portable typewriter case
  const hx=27+Math.round(pTilt*4-pShop*3),hy=19
  const hdx=col-hx,hdy=r-hy
  const inFedora=(hdy===-8&&Math.abs(hdx)<=5)||(hdy>=-10&&hdy<=-9&&Math.abs(hdx)<=3)
  const inHead=(hdy>=-7&&hdy<=-4&&Math.abs(hdx)<=4)
  const inTorso=(hdy>=-3&&hdy<=4&&Math.abs(hdx)<=5)
  const inLegs=(hdy>=5&&hdy<=8&&(Math.abs(hdx-Math.round(walkStride*1.5-2))<=1||Math.abs(hdx+Math.round(walkStride*1.5-2))<=1))
  const inCase=(hdy>=1&&hdy<=5&&hdx>=6&&hdx<=12) // portable typewriter carried in hand!
  if(inFedora||inHead||inTorso||inLegs){
   isHero=true
   if(inFedora){ch='#';over='M'}
   else if(inHead){
    // Expressive eyes left bright paper
    if(hdy===-6&&(hdx===-2||hdx===2)){ch='O';over=''}
    else {ch='+';over='='}
   } else if(inTorso){
    ch=(hdx===0)?'|':'X';over=(Math.abs(hdx)>3)?'#':''
   } else {
    ch='H';over='#'
   }
  } else if(inCase){
   // Carried grey-black typewriter stays black ink (per spec: only hero is red-orange)
   ch=(hdy===1||hdy===5)?'#':'=';over=(hdy===3)?'X':''
  }
  // Hard black shadow cast behind Don Birnam on pavement
  if(!isHero&&r>=23&&r<=28&&col>=hx-9-(r-23)&&col<=hx+2-(r-23)){
   ch='#';over='M'
  }
  if(!ch||ch===' ')continue
  // Uneven inked typewriter ribbon (half-inked strikes & organic pressure)
  const inkAlpha=.54+.46*rand(idx*7+Math.floor(col/8))
  c.fillStyle=isHero?('rgba(212,112,79,'+(.72+.28*rand(idx*3)).toFixed(2)+')'):('rgba(29,28,33,'+inkAlpha.toFixed(2)+')')
  c.fillText(ch,x,y)
  if(over){
   c.fillText(over,x+.9,y+.4)
  }
 }
}
// Legible typed signage inside pawnbroker window ("J. GOLDMAN" / "LOANS" / swinging "CLOSED")
const signVis=ease(phase(.55,1.5))
if(signVis>.05){
 c.save();c.globalAlpha=signVis
 const writeTyped=(str,scol,srow,colInk)=>{
  c.fillStyle=colInk
  for(let i=0;i<str.length;i++){
   const ch=str[i]
   if(ch===' ')continue
   const gx=ox+(scol+i)*cw,gy=oy+srow*rh+(i%3===1?-1:0)
   c.fillText(ch,gx,gy)
   c.fillText(ch,gx+.7,gy)
  }
 }
 writeTyped('J. GOLDMAN',61,9,inkK)
 writeTyped('L O A N S',61.5,11,inkK)
 // Swinging CLOSED placard highlighted in Beat 3!
 const swAng=sin(time*4.2)*(.06+pShop*.08)
 local(ox+66*cw,oy+13.5*rh,swAng,()=>{
  box(-62,-13,124,26,paperC);c.strokeStyle=inkK;c.lineWidth=2;c.strokeRect(-62,-13,124,26)
  c.fillStyle=pShop>.25?ribbonO:inkK
  c.font='800 15px "Menlo","Courier New",monospace'
  c.fillText('C L O S E D',0,1)
 })
 c.restore()
}
// Active typewriter carriage strike head during Beat 1 rapid typing
if(typedLimit<totalCells){
 const cr=Math.floor(typedLimit/cols),cc=typedLimit%cols
 const cx=ox+cc*cw,cy=oy+cr*rh
 box(cx-6,cy-9,12,17,'#d4704f55')
 line(cx,cy+8,cx,cy+22,inkK,2.4)
}
c.restore()
// Typewriter platen bail bar & pica scale ruler at bottom of sheet
box(56,500,848,24,'#22201e',3)
for(let t=0;t<=80;t+=2){
 const tx=68+t*10.4
 line(tx,500,tx,t%10===0?516:509,paperC,1.1)
}
// Sliding carriage marker moving with beats
const carX=94+(time*140)%780
box(carX-8,496,16,30,ribbonO,2)
text('THE LOST WEEKEND  ·  THIRD AVE  ·  1945',480,535,10.5,'#4a443b','Courier New',700)
noise(1600,'#2b251c1a')
```

### O19 · The Best Years of Our Lives

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O19 The Best Years of Our Lives (1946) — 1946 LIFE Photo-Essay Halftone Double-Page Spread
const stock='#ece6d8',inkB='#1a1a1a',spotO='#d97757',deskC='#2c241e'
const pWalk=phase(0,2.1),pNose=phase(2.0,3.45),pMag=phase(3.55,4.68),pTurn=phase(4.6,6.0)
// 3-act choreography: walk among B-17 graveyard -> push into plexiglass nose cockpit -> pull back to open 1946 magazine on dark wood table!
const magScale=1.18-pMag*.31
const framePad=pMag*54
const spreadX=framePad,spreadY=pMag*34,spreadW=960-framePad*2,spreadH=540-pMag*68
// Dark wooden editorial table visible as camera pulls back in Beat 3
bg(deskC)
for(let w=0;w<28;w++)line(0,w*20,960,w*20+sin(w)*3,'#1e181355',2)
// Magazine shadow & double-page coated stock
c.save()
if(pMag>.05){
 c.shadowColor='rgba(10,8,6,0.58)';c.shadowBlur=28*pMag;c.shadowOffsetY=10*pMag
}
box(spreadX,spreadY,spreadW,spreadH,stock,pMag*4)
c.restore()
// Photo area bleeds full frame in Beat 1-2, then settles inside magazine spread layout in Beat 3
const photoX=spreadX+pMag*26,photoY=spreadY+pMag*30
const photoW=spreadW-pMag*52,photoH=spreadH-pMag*158
c.save()
c.beginPath();c.rect(photoX,photoY,photoW,photoH);c.clip()
// Inside photo virtual camera (walk in -> push into glass nose -> hold deep-focus vista)
const pZ=1+pWalk*.12+pNose*.34-pMag*.28
const pX=-pWalk*18-pNose*68+pMag*54
const pY=-pNose*14+pMag*12
c.translate(480+pX,220+pY);c.scale(pZ,pZ);c.translate(-480,-220)
// Low-sun deep-focus greyscale sky & vast airfield tarmac (near and far equally razor sharp!)
box(-140,-120,1240,290,grad('#9a968e','#e2ddd1',245))
box(-140,170,1240,340,grad('#b8b3a8','#4e4a44',440))
// Distant sharp desert mountains on horizon (Gregg Toland deep focus)
path('M-140 218L80 184L260 204L460 176L680 202L890 174L1100 208V240H-140Z','#7e7a72')
// Endless deep-focus rows of scrapped B-17 Flying Fortresses receding to horizon!
const vpX=524,vpY=214
for(let depth=11;depth>=0;depth--){
 const f=1-depth/11.5,sc=.12+f*f*1.08
 const y=vpY+8+f*f*148
 // Four receding lanes of stripped B-17 bombers
 for(const lane of [-1.85,-.75,.75,1.85]){
  const x=vpX+lane*(52+f*f*295)
  if(x<-220||x>1180)continue
  local(x,y,0,()=>{
   c.scale(sc,sc)
   // Crisp low-sun long ground shadow cast to right
   path('M-96 22L168 22L218 40L-58 40Z','#2b282466')
   // Swept metallic wing
   path('M-128 -6L128 -6L114 10L-114 10Z','#59554e')
   path('M-128 -6L128 -6','#dcd7ca',2)
   // 4 stripped engine nacelles (propellers removed)
   for(const eng of [-72,-38,38,72]){
    dot(eng,1,9,'#23211e');ring(eng,1,9,'#a8a399',1.5)
   }
   // Fuselage barrel & iconic plexiglass bombardier nose cone
   dot(0,-8,28,'#6c6860');dot(0,-8,21,'#d4cfc3')
   ring(0,-8,21,'#24221f',2.2)
   // Glass nose framing mullions
   line(-20,-8,20,-8,'#24221f',1.6);line(0,-29,0,13,'#24221f',1.6)
   line(-14,-22,14,6,'#24221f',1.1);line(14,-22,-14,6,'#24221f',1.1)
   // Tall B-17 vertical tail fin rising behind
   path('M-8 -34L0 -84L10 -34Z','#46433e')
   path('M-8 -34L0 -84',stock,1.4)
  })
 }
}
// Hero Captain Fred (strictly LEFT of magazine gutter so center crease never cuts him!)
// Printed on dedicated spot-orange plate #D97757, offset 2.5px off register, black only in deepest shadows!
const fx=334+pWalk*36-pNose*44,fy=344-pWalk*12
const fSc=.95+pWalk*.12
local(fx,fy,0,()=>{
 c.scale(fSc,fSc)
 // Crisp low-sun black ground shadow
 path('M-14 2L78 24L44 30L-24 6Z','#1a1a1a88')
 // Walking stride during Beat 1, stopping to gaze up at B-17 nose in Beat 2-3
 const step=sin(time*6.2)*(1-ease(phase(1.6,2.3)))*8
 // Spot-orange misregistered plate (+2.5px, +1.5px)
 c.save();c.translate(2.5,1.5)
 line(-8,-6,-10+step,28,spotO,8);line(8,-6,10-step,28,spotO,8)
 path('M-26 -4L-22 -64H22L26 -4Z',spotO)
 dot(0,-80,15,spotO)
 c.restore()
 // Deepest shadow black plate accents (B-3 fleece collar, garrison cap, jacket creases)
 path('M-26 -4L-22 -64H-6L-12 -4Z','#1a1a1a88')
 // B-3 flight jacket upturned shearling collar
 path('M-20 -62L-26 -76L0 -64L26 -76L20 -62Z',stock)
 path('M-20 -62L-26 -76L0 -64L26 -76L20 -62Z',inkB,1.8)
 // Captain's garrison cap tilted slightly upward gazing at bomber
 path('M-18 -86L-10 -98L20 -90L14 -82Z',spotO)
 path('M-18 -86L-10 -98L20 -90L14 -82Z',inkB,1.8)
 // Glancing profile
 dot(6,-80,2,inkB)
})
// Beat 2 Plexiglass Bombardier Nose Frame Overlay (looking out from inside B-17 glass nose!)
const noseFrame=ease(phase(2.05,2.75))*(1-ease(phase(3.65,4.25)))
if(noseFrame>.02){
 c.save();c.globalAlpha=noseFrame*.88
 ring(480,220,256,'#1f1d1a',22)
 ring(480,220,244,'#8f8a7f',3)
 line(224,220,736,220,'#23201d',10)
 line(480,-36,480,476,'#23201d',10)
 line(300,40,660,400,'#23201d',5)
 line(660,40,300,400,'#23201d',5)
 // Rivet dots along nose frame
 for(let rv=0;rv<16;rv++){
  const a=rv*pi/8
  dot(480+cos(a)*250,220+sin(a)*250,3.2,'#c7c2b6')
 }
 c.restore()
}
c.restore() // end photo transform & clip
// 45° Black Halftone Dot Screen across entire photograph (fine enough not to break photo!)
c.save()
c.beginPath();c.rect(photoX,photoY,photoW,photoH);c.clip()
const step=9.5
for(let hy=photoY;hy<photoY+photoH;hy+=step){
 const rowOdd=Math.floor((hy-photoY)/step)%2
 for(let hx=photoX+(rowOdd?step*.5:0);hx<photoX+photoW;hx+=step){
  const r=1.15+.85*sin(hx*.045+hy*.055)
  dot(hx,hy,r,'#1a1a1a32')
 }
}
c.restore()
// Crisp thin black editorial photo border
c.strokeStyle=inkB;c.lineWidth=1.5;c.strokeRect(photoX,photoY,photoW,photoH)
// Quiet-area black editorial caption overlaid from Beat 1 (per spec: short headline & caption from frame 1)
const capA=1-pMag*.85
if(capA>.05){
 c.save();c.globalAlpha=capA
 box(photoX+22,photoY+20,268,54,'#ece6d8dc')
 c.strokeStyle=inkB;c.lineWidth=1.2;c.strokeRect(photoX+22,photoY+20,268,54)
 c.textAlign='left'
 c.fillStyle=inkB;c.font='800 13px Georgia,serif'
 c.fillText('GRAVEYARD OF THE FORTRESSES',photoX+34,photoY+41)
 c.font='500 9.5px "Helvetica Neue",sans-serif'
 c.fillText('CAPT. FRED DERRY · SURPLUS FIELD, 1946',photoX+34,photoY+59)
 c.restore()
}
// Beat 3: Full 1946 Picture-Magazine Double-Page Spread Typography, Red Badge & Page Corner Lift!
if(pMag>.08){
 c.save();c.globalAlpha=pMag
 // Iconic 1946 red-orange magazine masthead badge at top-left of spread
 box(photoX,photoY,86,36,spotO)
 text('1946',photoX+43,photoY+26,23,'#f8f4ea','Helvetica Neue',900)
 // Bold editorial feature headline & multi-column photo essay below photograph
 const footY=photoY+photoH+26
 c.textAlign='left';c.fillStyle=inkB
 c.font='900 18px Georgia,serif'
 c.fillText('GRAVEYARD OF THE FORTRESSES',photoX,footY)
 c.font='600 10.5px Georgia,serif';c.fillStyle='#4a433b'
 c.fillText('THE BEST YEARS OF OUR LIVES  ·  POST-WAR PHOTO ESSAY',photoX+photoW-338,footY-1)
 line(photoX,footY+9,photoX+photoW,footY+9,inkB,1.4)
 // 4 neat editorial text columns flanking center gutter
 const colW=(photoW-54)/4
 for(let col=0;col<4;col++){
  const cx=photoX+col*(colW+14)+(col>=2?12:0)
  for(let ln=0;ln<6;ln++){
   const lw=colW*(ln===5?.64:(.82+.18*rand(col*17+ln)))
   box(cx,footY+18+ln*11.5,lw,4.2,'#2a2621bb')
  }
 }
 // Subtle curled magazine page corner lift at bottom-right in Beat 3 follow-through
 const lift=16+pTurn*18+sin(time*2.2)*3
 const rx=spreadX+spreadW,ry=spreadY+spreadH
 path('M'+(rx-lift*1.6)+' '+ry+'L'+rx+' '+(ry-lift*1.6)+'L'+rx+' '+ry+'Z',deskC)
 path('M'+(rx-lift*1.6)+' '+ry+'Q'+(rx-lift*.9)+' '+(ry-lift*.4)+' '+(rx-lift*.55)+' '+(ry-lift*.95)+'L'+rx+' '+(ry-lift*1.6)+'Z','#d8d0be')
 path('M'+(rx-lift*1.6)+' '+ry+'L'+rx+' '+(ry-lift*1.6),'#1a1a1a55',1.2)
 c.restore()
}
// Vertical magazine center gutter crease & soft shadow across spread
const gutX=480
const gut=c.createLinearGradient(gutX-22,0,gutX+22,0)
gut.addColorStop(0,'#1a1a1a00');gut.addColorStop(.5,'rgba(26,26,26,'+(.18+pMag*.28).toFixed(2)+')');gut.addColorStop(1,'#1a1a1a00')
box(gutX-22,spreadY,44,spreadH,gut)
line(gutX,spreadY,gutX,spreadY+spreadH,'#1a1a1a55',1)
noise(1100,'#2b241c18')
```

### O20 · Gentleman's Agreement

```json
{"parts":["brush","paper"],"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
// O20 Gentleman's Agreement (1947) — 1940s Graphite Pencil Illustration (Al Parker / Robert Fawcett)
const paperP='#f2eee5',lead='#2c2b2e',leadM='#5c5955',leadL='#9c978d',colP='#d97757'
const pConstruct=phase(0,.95),pHatch=phase(.65,2.05),pPush=phase(2.15,3.55),pStandoff=phase(3.8,5.6)
const camZ=1.08-phase(0,1.6)*.08+pPush*.26-pStandoff*.18+phase(4.8,6)*.03
const camX=-pPush*66+pStandoff*54,camY=-pPush*18+pStandoff*14
function pLine(x1,y1,x2,y2,prog=1,w=1.8,col=lead){
 if(prog<=.01)return
 const ex=x1+(x2-x1)*clamp(prog),ey=y1+(y2-y1)*clamp(prog)
 const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1
 const ox=(dx/len)*4*clamp(prog),oy=(dy/len)*4*clamp(prog)
 line(x1-ox*.4,y1-oy*.4,ex+ox*.5,ey+oy*.5,col,w)
}
function pHatchBand(x,y,w,h,passes,ang,prog,col=lead){
 if(prog<=.01)return
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 for(let pass=0;pass<passes;pass++){
  const step=5.2-pass*.6,a=ang+pass*.08
  c.save();c.translate(x+w/2,y+h/2);c.rotate(a);c.globalAlpha=(.19+pass*.07)*prog
  const span=Math.hypot(w,h)*.65
  for(let px=-span;px<span;px+=step)line(px,-span,px,span*prog,col,1.1)
  c.restore()
 }
 c.restore()
}
bg(paperP)
c.save()
c.translate(480+camX,270+camY);c.scale(camZ,camZ);c.translate(-480,-270)
// Beat 1: Perspective rays & head guide ovals
const vpX=618,vpY=228
c.save();c.globalAlpha=.34*pConstruct*(1-pStandoff*.35)
for(const [rx,ry] of [[30,20],[30,180],[30,360],[30,520],[930,20],[930,490],[210,540],[450,540]])line(rx,ry,vpX,vpY,leadL,.85)
line(30,vpY,930,vpY,leadL,.8)
ring(496,196,29,leadL,1);line(496,164,496,228,leadL,.7);line(466,196,526,196,leadL,.7)
ring(236,244,32,leadL,1);ring(792,232,23,leadL,1)
c.restore()
// Toned hotel lobby wall, pilasters, elevator & full key rack
const wallA=ease(phase(.4,1.6))
if(wallA>.02){
 c.save();c.globalAlpha=wallA
 box(54,36,852,324,'#dfd9cb')
 pHatchBand(54,36,852,290,2,-.42,pHatch,'#38363a')
 for(const px of [72,664,846]){
  box(px,36,46,310,'#cfc8ba');pHatchBand(px,36,24,310,2,-.15,pHatch)
  pLine(px,36,px,346,pConstruct,1.8);pLine(px+46,36,px+46,346,pConstruct,1.8)
 }
 path('M724 344V136C724 94 832 94 832 136V344Z','#c7c0b2')
 pHatchBand(724,104,108,240,3,-.35,pHatch)
 path('M724 344V136C724 94 832 94 832 136V344Z',lead,2)
 ring(778,108,16,lead,1.6);line(778,108,788,98,lead,1.8)
 box(142,64,296,196,'#d8d1c2');pHatchBand(142,64,296,196,2,-.48,pHatch)
 pLine(142,64,438,64,pConstruct,2);pLine(142,260,438,260,pConstruct,2)
 pLine(142,64,142,260,pConstruct,2);pLine(438,64,438,260,pConstruct,2)
 for(let cIdx=1;cIdx<7;cIdx++)pLine(142+cIdx*42.3,64,142+cIdx*42.3,260,pConstruct,1.2,leadM)
 for(let rIdx=1;rIdx<4;rIdx++)pLine(142,64+rIdx*49,438,64+rIdx*49,pConstruct,1.2,leadM)
 for(let rIdx=0;rIdx<4;rIdx++)for(let cIdx=0;cIdx<7;cIdx++){
  const kx=163+cIdx*42.3,ky=82+rIdx*49
  dot(kx,ky,2.6,lead);path('M'+kx+' '+(ky+2)+'L'+(kx-4)+' '+(ky+18)+'L'+(kx+4)+' '+(ky+18)+'Z',leadM)
  line(kx-1,ky+5,kx-1,ky+14,paperP,1)
 }
 box(456,82,172,56,paperP);c.strokeStyle=lead;c.lineWidth=1.8;c.strokeRect(456,82,172,56)
 text('RESERVATIONS',542,107,13,lead,'Georgia',700)
 text('TRANSIENT & PERMANENT',542,126,8.5,leadM,'Georgia',600)
 c.restore()
}
// Fur-stoled lady glancing sidelong from elevator
const glance=ease(phase(2.9,4.3))
local(786,296,0,()=>{
 c.save();c.globalAlpha=ease(phase(.8,1.8))
 path('M-34 74L-24 -26Q0 -38 24 -26L34 74Z','#464448');pHatchBand(-34,-34,68,108,3,-.32,pHatch)
 path('M-38 -18Q0 -42 38 -18Q32 4 0 -4Q-32 4 -38 -18Z','#878278')
 path('M-38 -18Q0 -42 38 -18Q32 4 0 -4Q-32 4 -38 -18Z',lead,1.8)
 dot(0,-60,20,'#e8e3d8');ring(0,-60,20,lead,2)
 path('M-18 -72Q0 -88 22 -72Q8 -66 -18 -72Z',lead)
 const eyeX=-4-glance*4
 dot(eyeX-5,-60,2.2,lead);dot(eyeX+6,-60,2.2,lead)
 line(-12,-67,-2,-66,lead,1.5);line(2,-66,12,-67,lead,1.5);line(-5,-49,5,-50,lead,1.5)
 c.restore()
})
// Hotel manager: polite bow, tight smile, ice-cold eyes
const bow=ease(phase(2.1,3.2))*.06
local(498,302,0,()=>{
 shade(0,-58,92,'#2c2b2e26')
 path('M-78 36L-62 -58Q0 -76 62 -58L78 36Z','#363438');pHatchBand(-78,-72,156,108,4,-.38,pHatch)
 path('M-78 36L-62 -58Q0 -76 62 -58L78 36Z',lead,2.4)
 path('M-20 -58L0 -10L20 -58Z',paperP);path('M-20 -58L0 -10L20 -58Z',lead,1.8)
 path('M-12 -44L0 -37L12 -44L12 -33L0 -40L-12 -33Z',lead)
 local(0,-104,bow,()=>{
  path('M-28 0C-28 -38 28 -38 28 0C28 30 16 46 0 46C-16 46 -28 30 -28 0Z','#ebe6da')
  pHatchBand(4,-34,26,78,2,-.28,pHatch)
  path('M-28 0C-28 -38 28 -38 28 0C28 30 16 46 0 46C-16 46 -28 30 -28 0Z',lead,2.3)
  path('M-30 -6Q-26 -42 4 -40Q32 -38 30 -4Q8 -18 -30 -6Z',lead)
  line(-16,-28,8,-30,paperP,2.4)
  line(-18,-6,-4,-5,lead,2.2);line(4,-5,18,-6,lead,2.2)
  dot(-11,-2,2.2,lead);dot(11,-2,2.2,lead);path('M-11 22Q0 26 12 20',lead,1.9)
 })
})
// Polished marble reception counter & guest register
path('M58 326H768L834 384H98Z','#e6e0d3');pHatchBand(68,326,760,58,1,-.08,pHatch)
path('M58 326H768L834 384H98Z',lead,2.6)
path('M98 384H834V496H98Z','#c4bdb0');pHatchBand(98,384,736,112,3,-.42,pHatch)
path('M98 384H834V496H98Z',lead,2.4)
line(118,366,778,366,'#faf7f0dd',5.5)
path('M618 352C618 332 654 332 654 352Z','#746e66');path('M618 352C618 332 654 332 654 352Z',lead,2)
box(614,352,44,6,lead,2);dot(636,330,3.5,lead)
const regMark=ease(phase(2.4,4.2))
local(486,356,-.04,()=>{
 path('M-68 -18L58 -18L76 20L-50 20Z',paperP);path('M-68 -18L58 -18L76 20L-50 20Z',lead,2.1)
 line(-4,-18,14,20,lead,1.6)
 for(let r=0;r<4;r++)line(-46+r*2,-10+r*7,-12+r*2,-10+r*7,leadM,1.2)
 if(regMark>.02){line(10,-4,10+44*regMark,-4,colP,3.2);line(14,4,14+38*regMark,4,colP,2.4)}
})
// Reporter Phil Green: ONLY his coat & hatband wear colored pencil #D97757; face stays graphite
local(232,374,0,()=>{
 path('M-112 168L-84 -32Q-12 -58 64 -26L92 168Z',colP)
 pHatchBand(-112,-54,204,222,2,-.36,pHatch,'#8f3e24')
 path('M-112 168L-84 -32Q-12 -58 64 -26L92 168Z',lead,2.8)
 path('M-22 -42L12 14L40 -36Z',paperP);path('M-22 -42L12 14L40 -36Z',lead,2)
 dot(4,-86,28,'#e7e2d6');pHatchBand(-24,-114,28,56,2,-.3,pHatch);ring(4,-86,28,lead,2.5)
 dot(16,-88,2.4,lead);line(10,-96,24,-96,lead,2)
 path('M-56 -104Q6 -124 66 -100Q8 -92 -56 -104Z','#585450');path('M-56 -104Q6 -124 66 -100Q8 -92 -56 -104Z',lead,2.4)
 path('M-34 -108L-22 -144Q6 -152 34 -140L42 -104Z','#6c6862');pHatchBand(-34,-150,76,46,2,-.4,pHatch)
 path('M-34 -108L-22 -144Q6 -152 34 -140L42 -104Z',lead,2.3)
 path('M-32 -112Q6 -120 40 -110',colP,5.5)
 local(-18,-128,-.18,()=>{
  box(-18,-14,36,20,paperP);c.strokeStyle=lead;c.lineWidth=1.8;c.strokeRect(-18,-14,36,20)
  text('PRESS',0,0,9.5,lead,'Helvetica Neue',800)
 })
 local(94,-24-ease(phase(.7,1.9))*14,-.12,()=>{
  box(-28,-32,56,64,paperP,2);c.strokeStyle=lead;c.lineWidth=2.2;c.strokeRect(-28,-32,56,64)
  for(let sp=-22;sp<=22;sp+=9)ring(sp,-32,3,lead,1.4)
  for(let ln=0;ln<5;ln++)line(-20,-16+ln*10,18,-16+ln*10,leadM,1.2)
  line(-20,24,14,24,colP,2.6);line(8,12,48,-24,lead,3.4);line(8,12,48,-24,colP,1.4)
 })
})
c.restore()
// Soft outer-tenth unfinished illustration margins
const mTop=c.createLinearGradient(0,0,0,44);mTop.addColorStop(0,paperP);mTop.addColorStop(1,'#f2eee500');box(0,0,960,44,mTop)
const mBot=c.createLinearGradient(0,492,0,540);mBot.addColorStop(0,'#f2eee500');mBot.addColorStop(1,paperP);box(0,492,960,48,mBot)
const mL=c.createLinearGradient(0,0,48,0);mL.addColorStop(0,paperP);mL.addColorStop(1,'#f2eee500');box(0,0,48,540,mL)
const mR=c.createLinearGradient(912,0,960,0);mR.addColorStop(0,'#f2eee500');mR.addColorStop(1,paperP);box(912,0,48,540,mR)
text("GENTLEMAN'S AGREEMENT  ·  1947",480,520,12.5,lead,'Georgia',600)
noise(1600,'#2c2b2e18')
```
