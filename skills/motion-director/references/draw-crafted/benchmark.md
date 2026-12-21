# Cutroom drawings · benchmark

Read references/draw.md#shared and each listed part in order. Read references/styles/benchmark.md before adapting the staging and verifying new data. These two demonstrations are for reference only. Load data/crafted.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### EV1 · Model scores on a common scale

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"],"referenceOnly":true}
```

```js
// This reference teaches a single visual argument. Re-author the observations, camera blocking,
// captions and evidence when using another dataset. Each row is a specific model AND setting.
const shot = {seconds: 9, beats: [10.288,10.978,11.970], demo: true}
const rows = [
  ['Iris', '@{t1}', 54, 1.14, 'slate', 0],
  ['Rill', '@{t1}', 50, 3.61, 'white', 1],
  ['Aster', '@{t2}', 50, 2.28, 'blue', 1],
  ['Cora', '@{t1}', 55, 11.99, 'amber', 2],
  ['Arco', '@{t1}', 59, 7.52, 'mint', 1],
  ['Nera', '@{t1}', 61, 8.06, 'slate', 0],
  ['Vela', '@{t1}', 62, 32.63, 'amber', 2]
]
const raised = ['Aster','@{t1}',55,3.80,'blue',1]
const shapes = null
const ink = {white:['#eff4fc','#102032','#8a9bb5'],blue:['#0e326a','#f9fbff','#071f43'],amber:['#ffbf98','#4b201b','#a95936'],mint:['#a5ddc7','#163c37','#377560'],slate:['#becbe1','#18263a','#61728c']}
const virtual = s => Math.max(0,Math.min(16.45,s*params.speed*16.45/shot.seconds))
const [ask,turn,say] = shot.beats
const clock = virtual(t)
const ramp = (v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*k*(10+k*(-15+6*k))}
const applyWindow = (v,a,b,d,e)=>ramp(v,a,b)*(1-ramp(v,d,e))
const tagGap = +(100*(1-rows[2][3]/rows[1][3])).toFixed(0)
const flat = canvas.getContext('2d')
flat.setTransform(1,0,0,1,0,0)
const view = cm.webgl(canvas, (T,ctx) => {
  const scene = new T.Scene(),camera=new T.PerspectiveCamera(32,ctx.aspect,.1,150)
  const portrait = ctx.aspect < 1
  const span=1.74, pitch=1.94, unit=.108, deckHeight=50*unit
  const base=new T.Group()
  scene.add(base)
  ctx.renderer.toneMapping=T.NoToneMapping
  ctx.renderer.shadowMap.enabled=false
  const sky=new T.HemisphereLight(0xfafcff,0xe0d3bf,1.77)
  const key=new T.DirectionalLight(0xfffaf0,1.70),rim=new T.DirectionalLight(0xdeebff,1.37)
  key.position.set(-4,5,5);rim.position.set(6,-1,2)
  scene.add(sky,key,rim)
  function surface(w,h,paint) {
    const page=document.createElement('canvas')
    page.width=w;page.height=h
    const p=page.getContext('2d')
    paint(p,w,h)
    const map=new T.CanvasTexture(page)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    return map
  }
  function mesh(group,geo,mat,x,y,z) {
    const m=new T.Mesh(geo,mat)
    m.position.set(x,y,z);group.add(m);return m
  }
  function plane(group,w,h,map,x,y,z,lit=false) {
    const opt={map,transparent:!lit,depthWrite:lit}
    const mat=lit?new T.MeshStandardMaterial({...opt,metalness:.06,roughness:.57,envMapIntensity:.22}):new T.MeshBasicMaterial(opt)
    return mesh(group,new T.PlaneGeometry(w,h),mat,x,y,z)
  }
  function bevel(w,h,depth,r=.04){
    const a=w/2-r,b=h/2-r
    const s=new T.Shape()
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r)
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b)
    s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
    return new T.ExtrudeGeometry(s,{depth,steps:1,bevelSegments:4,bevelSize:r,bevelThickness:r,curveSegments:4})
  }
  // The warm table, large window, tight contact seam and penumbra live in the XY plane.
  // Their position is in world units, so they exhibit real parallax on all oblique moves.
  const paper=surface(1536,1536,(p,w,h)=>{
    const wash=p.createRadialGradient(740,765,15,765,760,765)
    wash.addColorStop(0,'#fffefb');wash.addColorStop(.42,'#f4f2ee');wash.addColorStop(1,'#c9cdd1')
    p.fillStyle=wash;p.fillRect(0,0,w,h)
    p.save();p.translate(768,768);p.rotate(-.51)
    for(const y of [-812,-545,-302,255,376,635]){
      const l=p.createLinearGradient(0,y-86,0,y+70)
      l.addColorStop(0,'rgba(51,69,97,0)');l.addColorStop(.37,'rgba(51,69,97,.074)')
      l.addColorStop(.52,'rgba(49,65,89,.106)');l.addColorStop(1,'rgba(64,80,98,0)')
      p.fillStyle=l;p.fillRect(-1300,y-86,2600,156)
    }
    p.restore()
    for(let k=0;k<80000;k++){p.fillStyle=k%2?'#222e4008':'#fff2';p.fillRect(rand(k)*w,rand(k+404)*h,1.3,1.3)}
  })
  const table=plane(scene,32,32,paper,1.2,2.4,-.39)
  table.material.transparent=false;table.material.depthWrite=true
  const occlusion=surface(384,896,(p,w,h)=>{
    for(const [sigma,alpha,dx,dy] of [[32,.35,28,39],[16,.26,11,21],[6,.22,2,3]]){
      p.save();p.filter='blur('+sigma+'px)';p.fillStyle='rgba(30,42,62,'+alpha+')';p.fillRect(81+dx,103+dy,222,690);p.restore()
    }
  })
  const pool=surface(384,384,(p,w,h)=>{
    const light=p.createRadialGradient(192,192,14,192,192,185)
    light.addColorStop(0,'rgba(255,246,212,.45)');light.addColorStop(1,'rgba(255,250,224,0)')
    p.fillStyle=light;p.fillRect(0,0,w,h)
  })
  const spot=plane(scene,6,6,pool,-.4,4.75,-.387)
  const shine=surface(384,1024,(p,w,h)=>{
    const g=p.createLinearGradient(0,h*.2,w,h*.75)
    for (const [o,a] of [[0,0],[.18,.045],[.38,.26],[.52,.055],[.7,0],[1,0]]) g.addColorStop(o,'rgba(245,251,255,'+a+')')
    p.fillStyle=g;p.fillRect(0,0,w,h)
  })
  function badge(p,id,size) {
    p.save();p.scale(size,size)
    if(shapes) {
      const contours=shapes[id]
      p.beginPath()
      for(const loop of contours){loop.forEach(([x,y],i)=>i?p.lineTo(x,-y):p.moveTo(x,-y));p.closePath()}
      const spectral=p.createLinearGradient(-.46,-.39,.33,.39)
      ;['#f44036','#fbbc23','#4cb866','#3191fd','#494de3'].forEach((col,i)=>spectral.addColorStop(i/4,col))
      p.fillStyle=id===1?spectral:id===2?'#d96032':'#18212b'
      p.fill('evenodd')
    } else {
      p.fillStyle=id===1?'#0aa697':id===2?'#d4542a':'#283b56'
      for(let i=0;i<(id===2?8:4);i++){
        p.rotate(id===2?Math.PI/4:Math.PI/2);p.beginPath();p.ellipse(0,-.24,id===2?.075:.122,.242,id===1?.45:0,0,Math.PI*2);p.fill()
      }
      p.fillStyle='#fff5df';p.beginPath();p.arc(0,0,.079,0,2*pi);p.fill()
    }
    p.restore()
  }
  function enamel(row,price=false){
    const [name,level,score,cost,swatch,emblem]=row
    const [ground,fg,side]=ink[swatch]
    const height=price?328:Math.round(768*score*unit/span)
    return surface(768,height,(p,w,h)=>{
      p.fillStyle=ground;p.fillRect(0,0,w,h)
      const g=p.createLinearGradient(0,10,w,h)
      ;[[0,'#fff3'],[.20,'#fff0'],[.45,'#0b182611'],[.78,'#ffffff15'],[1,'#0d245615']].forEach(([u,v])=>g.addColorStop(u,v))
      p.fillStyle=g;p.fillRect(0,0,w,h)
      for(let j=0;j<18000;j++){
        p.fillStyle=j%2?'#0d183609':'#ffffff12';p.fillRect(w*rand(j*73),h*rand(j+389),1+rand(j)*3,1)
      }
      p.textAlign='center';p.textBaseline='middle';p.fillStyle=fg
      const print=(word,x,y,sz,weight,max)=>{
        p.font=weight+' '+sz+'px "Helvetica Neue",Arial,"PingFang SC",sans-serif'
        p.fillText(word,x,y,max)
      }
      if(price){print('$'+cost.toFixed(2),w*.5,h*.51,221,650,686);return}
      p.save();p.globalAlpha=.71
      for(let j=0;j<=score;j++){
        let y=h-(j*unit/span)*w
        p.fillRect(0,y-1.8,j%10===0?54:j%5===0?34:18,j%5===0?5:3)
      }
      p.restore()
      p.save();p.translate(399,231);p.shadowColor='#0c101b55';p.shadowOffsetY=9;p.shadowBlur=10
      badge(p,emblem,308);p.restore()
      print(String(score),394,651,511,600,654)
      print(name,398,1064,148,550,629)
      print(level,398,1252,94,550,641)
      p.globalAlpha=.29;p.fillRect(123,1416,522,3);p.globalAlpha=1
      const rim=p.createLinearGradient(0,0,w,0)
      ;[[0,'#ffffff55'],[.013,'#ffffff0c'],[.06,'#fff0'],[.96,'#fff0'],[1,'#1e253b25']].forEach(([u,v])=>rim.addColorStop(u,v))
      p.fillStyle=rim;p.fillRect(0,0,w,h)
    })
  }
  const mould=bevel(span,deckHeight,.268,.022),drawer=bevel(span*.92,.764,.09,.023)
  const rods=rows.map((r,k)=>{
    const group=new T.Group();base.add(group)
    const side=new T.MeshStandardMaterial({color:ink[r[4]][2],metalness:.38,roughness:.35,envMapIntensity:.71})
    const body=mesh(group,mould,side,0,0,-.29)
    const face=plane(group,span-.041,deckHeight-.044,enamel(r),0,0,.002,true)
    const gloss=plane(group,span-.043,deckHeight-.046,shine,0,0,.005)
    const next=k===2?enamel(raised):null
    const shadow=plane(group,span*384/222,deckHeight*896/690,occlusion,0,0,-.375)
    const tab=new T.Group();group.add(tab)
    tab.visible=k===1||k===2
    if(tab.visible){
      mesh(tab,drawer,side,0,0,-.23)
      plane(tab,span*.92-.044,.715,enamel(r,true),0,0,-.112,true)
      const shade=plane(tab,span*1.16,1.2,occlusion,.035,-.04,-.36)
      shade.material.opacity=.85
    }
    group.name=r[0];body.name='@{t3}';tab.name='@{t4}';face.name='@{t5}'
    return {group,body,face,gloss,shadow,tab,before:face.material.map,next}
  })
  // Values are camera targets (x,y), vertical span, lateral and vertical angle, roll and focal angle.
  // Push by moving the camera; keep the two equality shots square to the tabletop.
  const keys=[
    [0,6.30,5.24,3.25,.25,-.65,-.28,41],
    [1.66,-.53,2.77,8.3,.11,-.22,-.063,33],
    [2.62,-.97,2.63,7.5,0,0,0,29],
    [3.04,-.97,2.65,7.54,0,0,0,29],
    [3.77,-1.94,3.75,4.16,-.115,-.32,.074,32],
    [4.63,-1.94,3.81,4.05,-.078,-.27,.059,32],
    [5.25,0,3.84,4.03,.097,-.29,-.068,32],
    [6.21,0,3.86,3.98,.121,-.26,-.058,32],
    [7.17,-.97,2.01,8.55,0,0,0,30],
    [ask-.41,-.97,2.035,8.28,0,0,0,30],
    [ask+.17,-.94,2.11,8.20,.007,0,0,30],
    [turn+.12,0,4.44,2.63,.095,-.41,-.036,36],
    [say-.1,0,4.94,2.48,.086,-.27,-.052,35],
    [say+.34,0,4.97,2.67,.048,-.21,-.044,34],
    [say+1.26,.97,2.89,8.14,0,0,0,30],
    [14.32,.97,2.85,8.23,0,0,0,30],
    [16.45,.97,2.89,8.48,.051,-.064,.017,31]
  ]
  function update(time){
    const v=virtual(time),rise=ramp(v,turn-.03,say-.06)
    const isolate=ramp(v,.69,2.27)
    const hero=applyWindow(v,ask-.04,turn+.25,say+.18,say+1.32)
    const change=ramp(v,ask-.12,turn+.25)
    const returnRival=ramp(v,say+.21,say+1.18)
    const readPrice=applyWindow(v,6.99,7.87,ask-.06,turn+.07)
    let step=1
    while(step<keys.length-1&&v>=keys[step][0])step++
    let a=keys[step-1],b=keys[step],mix=ramp(v,a[0],b[0])
    let [,x,y,h,dx,dy,roll,fov]=a.map((u,i)=>u+(b[i]-u)*mix)
    if(portrait){
      h=Math.max(h*1.12,5.07+3.54*(1-ramp(v,2.99,3.75)+applyWindow(v,6.23,7.08,ask+.17,turn+.12)+ramp(v,say+.30,say+1.22)))
      y-=.37*hero+.23*applyWindow(v,2.94,3.7,6.22,7.04)
    }
    const dist=h/(2*Math.tan(fov*pi/360)*params.zoom)
    camera.fov=fov;camera.updateProjectionMatrix()
    camera.position.set(dx,dy,1).normalize().multiplyScalar(dist).add(new T.Vector3(x,y,0))
    camera.up.set(Math.sin(roll),Math.cos(roll),0);camera.lookAt(x,y,0)
    table.material.color.setRGB(1-.65*hero,1-.63*hero,1-.56*hero)
    spot.material.opacity=.83*hero;spot.position.x=-.9+1.5*ramp(v,turn,say); sky.intensity=1.64-.19*hero;key.intensity=1.42+.23*hero
    key.position.x=-4+1.65*Math.sin(v*.87)
    rods.forEach((item,k)=>{
      const {group,body,face,tab,gloss,shadow,before,next}=item
      const lane=k-2
      const travel=lane===0?0:lane<0?-isolate-(k===1?change:0):isolate-(k===3?returnRival:0)
      let ox=k===1?-12*change:k===3?12*(isolate-returnRival):k===2?0:13*travel
      // In portrait the pan sees only one ruler at a time. Bring the next
      // one into the lens before releasing the first, with no empty beat.
      if(k===1)ox-=portrait ? 1.04*applyWindow(v,5.02,5.36,6.19,7.10):3.58*applyWindow(v,4.6,5.39,6.19,7.10)
      if(k===2)ox+=portrait ? 1.04*applyWindow(v,3.07,3.8,4.51,4.86):3.65*applyWindow(v,3.07,3.8,4.57,5.23)
      const ht=unit*(rows[k][2]+(k===2?(raised[2]-rows[k][2])*rise:0))
      const sink= k===2?-.82*(1-ramp(v,.94,2.10)):0
      group.position.set(pitch*lane+ox,sink,0)
      for(const part of [body,face,gloss,shadow]){part.position.y=ht/2;part.scale.y=ht/deckHeight}
      shadow.position.y-=.035
      if(next) face.material.map=v<say-.31?before:next
      gloss.material.opacity=.28+.45*(.5+.5*Math.sin(v*2.21+k))+1.32*hero*Math.exp(-Math.pow((v-say+.31)/.125,2))
      tab.position.y=.53-.948*applyWindow(v,6.9+.2*(k-1),7.52+.2*(k-1),ask-.14,turn-.03)
      tab.visible=(k===1||k===2)&&readPrice>0
    })
  }
  return { scene,camera,update,dispose(){
    const textures=new Set()
    for(const b of rods)for(const m of [b.before,b.next])if(m)textures.add(m)
    for(const m of textures)m.dispose()
  }}
})
// Screen-space annotations remain upright while the physical labels turn with the rulers.
flat.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0)
const tall=canvas.height>canvas.width
if(tall)flat.setTransform(canvas.width/1080,0,0,canvas.height/1920,0,0)
const credit=applyWindow(clock,6.98,7.46,ask-.35,ask+.15)
const saving=applyWindow(clock,8.05,8.65,ask-.35,ask+.15)
function note(txt,x,y,sz,w,opacity,color) {
  flat.save();flat.fillStyle=color;flat.globalAlpha=opacity;flat.textAlign='center';flat.textBaseline='middle'
  flat.font=w+' '+sz+'px "Helvetica Neue","PingFang SC",sans-serif'
  flat.fillText(txt,x,y+24*(1-opacity));flat.restore()
}
if(tall){
  note('@{t6}',540,129,47,540,credit*(1-saving),'#17283b')
  note('@{t4}  ↓ '+tagGap+'%',540,122,66,620,saving,'#006859')
}else{
  note('@{t7}',380,439,37,520,credit,'#3b484c')
  note('@{t8}',380,512,60,635,credit,'#15262e')
  note('↓ '+tagGap+'%',1524,496,101,610,saving,'#056758')
}
if(!shot.demo) {
  // Reserve a physical subtitle strip below the drawing. Feather the table into the stage.
  const bottom=tall?1920:1080
  const veil=flat.createLinearGradient(0,bottom*.914,0,bottom)
  veil.addColorStop(0,'rgba(243,242,238,0)')
  veil.addColorStop(1,'#f3f2ee')
  flat.fillStyle=veil;flat.fillRect(0,0,tall?1080:1920,bottom)
}
if(shot.demo)note('@{t9}',tall?540:143,tall?1795:999,27,520,.83,'#31485b')
```

### EV2 · Cost and performance frontier

```json
{"parts":[],"events":["@{beat1}","@{beat2}","@{beat3}"],"referenceOnly":true}
```

```js
// A worked example, not a data entry form. Replace these observations AND the two proof beats.
// One setting per model. The x-axis is logarithmic and labelled in actual units.
const pts=[
  {name:'Iris',cost:1.14,score:54},
  {name:'Rill',cost:3.61,score:50},
  {name:'Aster',cost:3.8,score:55},
  {name:'Cora',cost:11.99,score:55},
  {name:'Arco',cost:7.52,score:59},
  {name:'Nera',cost:8.06,score:61},
  {name:'Vela',cost:32.63,score:62}
]
const [iris,rill,aster,cora]=pts
const front=pts.filter(p=>!pts.some(q=>q.cost<=p.cost&&q.score>=p.score&&(q.cost<p.cost||q.score>p.score))).sort((a,b)=>a.cost-b.cost)
const tall=canvas.height>canvas.width,hh=tall?1584:540
c.setTransform(canvas.width/960,0,0,canvas.height/hh,0,0)
c.translate(480,hh/2);c.scale(params.zoom,params.zoom);c.translate(-480,-hh/2)
const tick=clamp(time/12)*12
const soft=(v,a,b)=>ease((v-a)/(b-a)),between=(a,b,d,e)=>soft(tick,a,b)*(1-soft(tick,d,e))
const stroke='#252e33',quiet='#666e6b',red='#a34630',jade='#0a675f',paper='#faf8f2'
const left=tall?94:86,right=tall?882:902,top=tall?442:119,base=tall?1234:427
const x=q=>left+(right-left)*(Math.log2(q)+.19)/5.79,y=q=>base-(q-48)*(base-top)/16
const ax=aster.cost,ay=aster.score
const same=between(2,2.58,4.22,4.84),both=between(4.54,5.16,6.76,7.27)
const scan=between(7.06,7.7,8.64,9.21),finale=soft(tick,8.68,9.38)
const lineAt=(x,y,X,Y,v,col=stroke,lw=1.35,dashes=[])=>{
  if(v<=0)return
  c.save();c.setLineDash(dashes);c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+(X-x)*v,y+(Y-y)*v)
  c.lineWidth=lw;c.strokeStyle=col;c.stroke();c.restore()
}
function fade(a,fn){if(a<=0)return;c.save();c.globalAlpha*=a;fn();c.restore()}
function write(s,x,y,sz,color=stroke,align='left',weight=540,serif=false){
  c.fillStyle=color;c.textBaseline='middle';c.textAlign=align
  c.font=weight+' '+sz+'px '+(serif?'Georgia,"Songti SC",serif':'"Helvetica Neue","PingFang SC",sans-serif')
  c.fillText(s,x,y)
}
const paperFill=c.createLinearGradient(0,0,840,hh)
paperFill.addColorStop(0,'#ffffff');paperFill.addColorStop(1,'#f2efe5')
box(-400,-500,1760,hh+1000,paperFill)
for(let k=0;k<4200;k++)box(960*rand(k),hh*rand(k+778),.7,.7,'rgba(32,58,45,.048)')
const layout=soft(tick,0,.68)
const heading=(i,copy,caption,a,accent)=>{
  fade(a,()=>{
    c.translate(0,(1-a)*9)
    const high=tall?170:42
    write(i, left,high,tall?39:22,accent,'left',590,true)
    write(copy,left+(tall?95:57),high,tall?54:29,stroke,'left',650)
    write(caption,tall?left:right,tall?267:high+2,tall?32:18,accent,tall?'left':'right',550)
  })
}
const dollars=val=>'$'+val.toFixed(2)
heading('01','@{t1}','@{t2}',1-soft(tick,1.94,2.28),jade)
heading('02','@{t3}','@{t4} '+ay+' @{t5} '+dollars(cora.cost-ax),between(2.18,2.53,4.25,4.63),red)
heading('03','@{t6}','@{t7} '+dollars(rill.cost-iris.cost)+'@{t8} '+(iris.score-rill.score)+' @{t9}',between(4.5,4.92,6.77,7.19),jade)
heading('04','@{t10}','@{t11}',between(7.03,7.47,8.7,9.23),jade)
heading('05','@{t12}','@{t13} '+pts.length+' @{t14} '+front.length+' @{t15}',finale,jade)
lineAt(left,tall?347:83,right,tall?347:83,1,'#b8bab2',1)
const fine=tall?25:14,med=tall?30:16
write('@{t16} ↑',left,top-(tall?50:19),med,stroke)
const origin=tall?1365:476
write('@{t17}',right,origin,med,stroke,'right')
write('@{t18}',left,origin,fine,quiet)
for(const yy of [50,55,60]){
  const py=y(yy)
  lineAt(left,py,right,py,layout,'#c6ccc6',1,[2,5])
  write(String(yy),left-17,py,med,quiet,'right')
}
for(const n of [1,2,4,8,16,32]){
  const px=x(n);lineAt(px,base,px,base+6,1,quiet,1.1);write('$'+n,px,base+(tall?36:18),fine,quiet,'center')
}
lineAt(left,base,left,top,layout,stroke,1.3)
lineAt(left,base,right,base,layout,stroke,1.3)
const p1=x(iris.cost),p2=x(rill.cost),p3=x(ax),p4=x(cora.cost),y1=y(iris.score),y2=y(rill.score),y3=y(ay)
function quadrant(px,py,q){
  fade(q,()=>{
    const a=c.createLinearGradient(left,top,px,py);a.addColorStop(0,'#c1ded340');a.addColorStop(1,'#bedfd3b3')
    box(left,top,px-left,py-top,a)
    lineAt(left,py,px,py,1,jade,1.3,[4,5]);lineAt(px,top,px,py,1,jade,1.3,[4,5])
  })
}
quadrant(p2,y2,both)
quadrant(p3,y3,scan)
fade(scan,()=>{write('@{t19}',left+27,top+(tall?144:62),tall?32:20,jade,'left',650);write('↖',left+27,top+(tall?67:29),tall?49:29,jade)})
fade(same,()=>{
  lineAt(p3,y3,p4,y3,soft(tick,2.24,2.97),red,tall?4:2)
  const mid=(p3+p4)/2,ty=y3-(tall?88:46)
  write(ay+' @{t9}',mid,ty,tall?44:28,red,'center',600,true)
  write(dollars(ax),p3,y3+(tall?74:33),tall?32:21,jade,'center',650)
  write(dollars(cora.cost),p4,y3+(tall?74:33),tall?32:21,red,'center',650)
})
fade(both,()=>{
  lineAt(p2,y2,p1,y1,soft(tick,4.94,5.77),jade,2)
  write('−'+dollars(rill.cost-iris.cost),(p1+p2)/2,y2+(tall?44:19),tall?30:18,jade,'center',650)
  write('+'+(iris.score-rill.score)+' @{t9}',p2+17,(y1+y2)/2,tall?31:18,red,'left',600)
})
for(let i=1;i<front.length;i++){
  const a=front[i-1],b=front[i],start=9.14+(i-1)*.45
  lineAt(x(a.cost),y(a.score),x(b.cost),y(b.score),soft(tick,start,start+.55),'#98513a',tall?4:2.15)
}
for(const [i,p] of pts.entries()){
  const birth=soft(tick,.15+i*.136,.61+i*.136)
  const eliminated=p===cora?soft(tick,3.73,4.40):p===rill?soft(tick,6.30,7.02):0
  const active=p===aster||p===cora?same:p===iris||p===rill?both:0
  const dim=1-.82*((1-active)*(same+both))-.6*scan*(p!==aster?1:0)
  const px=x(p.cost),py=y(p.score)+(1-birth)*28,L=tall?1.55:1,r=7.4*L*birth*(1+.29*active)
  const target=(p===rill||p===cora)&&active>.04?red:(p===aster||p.name==='Arco'?jade:stroke)
  fade(birth*dim*(1-eliminated),()=>{
    fade(active,()=>{c.strokeStyle=target;c.lineWidth=1.4*L;c.beginPath();c.arc(px,py,r+5*L,0,2*pi);c.stroke()})
    dot(px,py,r+1.9*L,paper);dot(px,py,r,target)
    const rightEdge=p.name==='Vela'
    let lx=px,ly=py-27*L,align='center'
    if(p===iris){lx=px+17*L;ly=py-19*L;align='left'}
    if(rightEdge||p.name==='Arco'){lx=px-16*L;ly=py-(rightEdge?14:9)*L;align='right'}
    if(p.name==='Nera'){lx=px+15*L;ly=py+15*L;align='left'}
    if(p===rill){lx=px+18*L;ly=py+2;align='left'}
    if(p===aster||p===cora)ly-=10*L*same
    write(p.name,lx,ly,tall?29:18,target,align,610,true)
  })
  if(p===cora||p===rill)fade((1-eliminated)*Math.min(1,eliminated*7),()=>{
    lineAt(px-22*L,py+13*L,px+30*L,py-14*L,Math.min(1,eliminated*3),red,3.4*L)
  })
}
```
