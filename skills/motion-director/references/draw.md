# Cutroom drawing sources

Use 1920 by 1080 at 30 fps. Default to 180 frames, except MF1 (900), MF2 (60), EV1 (270) and EV2 (360). Initialize const params={zoom:1,speed:1}. Join shared, ordered parts and body. For a projected scene assign the first call to cm.webgl in solid to const view. Load data/draw.zh-CN.json#ID for display text and beat labels. Replace each @{key} with the corresponding value for the requested ID. Keep localized text separate from directions.

### brush · Shared drawing functions

```js
const W='#fff4dc',I='#162236',R='#f05e43',Y='#fac557',B='#4572af',G='#438873',N='#0b172b',P='#f99caa'
function line(x,y,a,b,col,w=2){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function ring(x,y,r,col,w=2,start=0,end=2*pi){c.beginPath();c.arc(x,y,Math.max(.01,r),start,end);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function many(n,fn){for(let j=0;j<n;j++)fn(j,rand(j),rand(j+452))}
function noise(n=1200,col='#fff8e630'){many(n,(j,x,y)=>box(x*960,y*540,rand(j+10)*3,1,col))}
function burst(x,y,n,r,l,col,w=2,a=time*.16){many(n,j=>local(x,y,a+j*pi*2/n,()=>box(r,0,l,w,col)))}
function hills(y,amp,offset,col){
 c.beginPath();c.moveTo(-180,800)
 for(let x=-180;x<=1160;x+=5)c.lineTo(x,y+amp*(sin(x*.008+offset)+.25*sin(x*.029+offset)))
 c.lineTo(1160,800);c.fillStyle=col;c.fill()
}
function label(s,x,y,size,color=I){text(s,x,y,size,color,'PingFang SC',800)}
function grid(step,color){for(let x=0;x<960;x+=step)line(x,0,x,540,color,1);for(let y=0;y<540;y+=step)line(0,y,960,y,color,1)}
function pen(d,f,col,w=3){const svg=document.createElementNS('http://www.w3.org/2000/svg','path');svg.setAttribute('d',d);const len=svg.getTotalLength();c.save();c.setLineDash([clamp(f)*len,len+2]);path(d,col,w);c.restore();return svg.getPointAtLength(clamp(f)*len)}

```

### extras · Shared drawing functions

```js
function kinetic(words,x,y,size,col,pace=.65){
 const list=Array.from(words)
 list.forEach((s,i)=>{const f=phase(i*pace,i*pace+.46);c.globalAlpha=f;label(s,x+(i-(list.length-1)/2)*size,y+35*(1-f),size*.9,col)})
 c.globalAlpha=1
}
function gear(x,y,r,n,col,a){burst(x,y,n,r*.78,r*.27,col,r*.14,a);ring(x,y,r*.7,col,r*.34);dot(x,y,r*.19,col);burst(x,y,5,r*.16,r*.47,col,r*.12,a)}
function raised(s,x,y,size,ink,bgColor){box(x-size*s.length*.5-18,y-size,size*s.length+36,size*1.42,bgColor,9);label(s,x,y,size,ink)}
function pixel(x,y,size,col,alt=Y){
 const sprite=['00111100','01222210','12222221','12122121','12222221','01211210','00111100','01100110']
 sprite.forEach((row,j)=>Array.from(row).forEach((v,i)=>{if(v!=='0')box(x+(i-4)*size,y+(j-4)*size+(j===7&&i<4?Math.floor(time*6)%2*size:0),size,size,v==='1'?col:alt)}))
}
function skyline(){city(433,I,Y,-120*u);box(0,434,960,106,N);many(11,i=>box(i*119-u*234,483,68,4,W))}
function isobox(x,y,w,h,a,b,d){
 local(x,y,0,()=>{c.scale(w/100,w/100);const z=h*100/w;path('M-100 0L0 52L100 0L0 -52Z',a);path('M-100 0L0 52v'+z+'l-100 -52Z',b);path('M100 0L0 52v'+z+'l100 -52Z',d)})
}
function curtain(n,col){many(n,i=>box(i*960/n,0,7,540,col))}
function field(){bg(grad('#8ac6d3','#ece6c7'));dot(714,117,61,Y);hills(319,83,.2+u,G);hills(428,50,1.1+u*2,'#547348')}
function orbit(x,y,r,n,col){ring(x,y,r,col);many(n,i=>dot(x+r*cos(i*2*pi/n+time),y+r*sin(i*2*pi/n+time),11,col))}
function halftone(col){many(56,i=>many(33,j=>dot(i*17,j*17,2.5+1.7*sin(i*.14+j*.06+time),col)))}

```

### paper · Shared drawing functions

```js
function tree(x,y,h,col,leaf=col){
 local(x,y,.035*sin(time+x),()=>{
 path('M0 0Q-12 -38 5 -85M-3 -33L-32 -69M0 -44L25 -71',col,5)
 many(10,(i,a,b)=>dot((a-.5)*72,-h+35*b,11+a*14,leaf))
 })
}
function bird(x,y,k,col){
 local(x,y,0,()=>{c.scale(k,k*(.47+.57*cos(6*time+x*.005)));path('M-27 -12Q-10 -15 0 0Q12 -16 27 -12',col,3)})
}
function house(x,y,k,col,roof,glass=Y){
 local(x,y,0,()=>{c.scale(k,k);box(-75,-90,150,90,col);path('M-94 -90L0 -153L94 -90Z',roof);box(-16,-58,32,58,roof);for(const m of [-1,1])box(m*48-11,-60,22,26,glass)})
}
function wave(y,amp,col,count=8){
 many(count,i=>{c.beginPath();for(let x=0;x<=970;x+=6)c.lineTo(x,y+i*15+sin(x*.034+time*2+i)*amp);c.strokeStyle=col;c.lineWidth=2;c.stroke()})
}
function boat(x,y,k,col,sail){
 local(x,y+4*sin(time*2),.06*sin(time*2),()=>{c.scale(k,k);path('M-78 -7H73L44 16H-49Z',col);line(0,-124,0,0,col,4);path('M-6 -116L-6 -15H-58Z M7 -90L7 -16H58Z',sail)})
}
function flower(x,y,r,n,col,center=Y,rot=0){
 local(x,y,rot,()=>{many(n,i=>local(0,0,i*pi*2/n,()=>{c.scale(.54,1);dot(0,-r*.61,r*.49,col)}));dot(0,0,r*.26,center)})
}
function fan(x,y,n,r,col,a=0){
 local(x,y,a,()=>many(n,i=>local(0,0,(i/(n-1)-.5)*2.35,()=>{line(0,0,0,-r,col,2);dot(0,-r,4,col)})))
}
function walker(x,y,k,col,face=Y){
 local(x,y,0,()=>{c.scale(k,k);for(const m of [-1,1]){
 const v=m*sin(time*6)
 line(0,-40,21*v,0,col,9);line(0,-83,-30*v,-49,col,8)
 }
 box(-17,-90,34,57,col,14);dot(0,-108,20,face);dot(8,-111,2,I)})
}
function portrait(x,y,k,col,skin,hair){
 local(x,y,.044*sin(time),()=>{c.scale(k,k);path('M-135 173Q-116 57 -21 47H24Q111 50 129 173Z',col)
 box(-24,7,50,71,skin,12);box(-65,-109,130,159,skin,58)
 path('M-65 1Q-118 -117 -26 -140Q77 -168 72 -51Q22 -39 -8 -79Q-26 -33 -65 1',hair)
 for(const m of [-1,1]){line(m*17,-39,m*43,-43,hair,4);dot(m*29+5*sin(time),-24,5,hair)}
 path('M-13 11Q0 21 17 9',hair,3)})
}
function tower(x,y,h,w,col,lit){
 box(x,y-h,w,h,col)
 many(Math.floor(h/25),j=>{for(let i=0;i<w-14;i+=18)if(rand(j*x+i)>.4)box(x+7+i,y-h+j*25+8,9,12,lit)})
}
function city(y,col,lit,offset=0){
 many(21,(i,a,b)=>tower(i*61-125+offset,y,40+a*215,59,col,lit))
}
function car(x,y,k,col){
 local(x,y,0,()=>{c.scale(k,k);path('M-85 0V-33L-43 -36L-16 -68H43L67 -32L90 -23V0Z',col);path('M-32 -37L-9 -61H37L53 -37Z',I);for(const m of [-1,1]){dot(51*m,0,17,I);dot(51*m,0,8,W)}})
}
function beam(x,y,w,h,col,angle){
 local(x,y,angle,()=>path('M0 0L'+w+' '+h+'h-'+w*2+'Z',col))
}
function hatch(col,angle=.3,step=9){
 local(480,270,angle,()=>{for(let x=-660;x<660;x+=step)line(x,-620,x,620,col,1)})
}
function rays(x,y,r,col){burst(x,y,48,r*.82,r*.18,col,2)}
function shade(x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');dot(x,y,r,g)
}
function page(x,y,w,h,a,col=W){
 local(x,y,a,()=>{c.shadowOffsetY=7;c.shadowBlur=22;c.shadowColor='#10182e55';box(-w/2,-h/2,w,h,col,3)})
}
function body(x,y,w,n,col){many(n,i=>box(x,y+12*i,w*(.6+.4*rand(i)),4,col))}
function ink(x,y,r,col){many(49,(i,a,b)=>dot(x+r*a*cos(i),y+r*a*sin(i),r*(.12+.27*b),col))}
function photo(x,y,w,h,angle,draw){
 local(x,y,angle,()=>{page(0,0,w+24,h+40,0);c.beginPath();c.rect(-w/2,-h/2-6,w,h);c.clip();draw()})
}
function steps(x,y,w,n,col){many(n,i=>box(x+i*w*.035,y-i*19,w-i*w*.07,16,col))}
function frameBox(x,y,w,h,col,n=2){c.lineWidth=n;c.strokeStyle=col;c.strokeRect(x,y,w,h)}
function dial(x,y,r,col){
 ring(x,y,r,col);burst(x,y,60,r*.91,r*.09,col,2,0)
 line(x,y,x+cos(time)*r*.81,y+sin(time)*r*.81,col,4);dot(x,y,6,col)
}
function screen(x,y,w,h,col){
 box(x-8,y-8,w+16,h+16,I,20);box(x,y,w,h,col,15)
}
function wire(points,col,w=3,f=u){
 const p=pen('M'+points,f,col,w);dot(p.x,p.y,w+3,col)
}

```

### pen · Shared drawing functions

```js
function stroke(d,progress,color,width=4,pen=false){
 const p=document.createElementNS('http://www.w3.org/2000/svg','path')
 p.setAttribute('d',d);const len=p.getTotalLength(),n=len*clamp(progress)
 c.save();c.setLineDash([n,len+1]);path(d,color,width);c.restore()
 if(progress<1 && progress>=0){
 const {x,y}=p.getPointAtLength(n)
 dot(x,y,width*1.4,color)
 if(pen)local(x,y,.61,()=>{
 if(root.id==='artX29'){
 path('M0 -55Q-30 -78 -19 -105Q-12 -132 27 -108L66 -91L150 -55L143 8L72 -20Q11 -17 0 -55','#cb865f')
 box(90,-80,260,84,'#2c5068',19)
 }
 path('M0 0L-8 -22H8Z','#373533');box(-9,-137,18,116,'#dddcd4',4);box(-9,-139,18,32,color,4)
 if(root.id==='artX29'){
 for(let i=0;i<3;i++)box(-18+i*7,-102+i*17,49,17,'#efb48c',9)
 path('M52 -47Q5 -24 -13 -59Q-16 -73 4 -68L34 -65Z','#ffd0aa')
 }
 })
 }
}

```

### shared · Shared drawing functions

```js
const canvas=root.querySelector('canvas'),c=canvas.getContext('2d')
const time=t*params.speed,u=time/6,pi=Math.PI,{sin,cos}=Math
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),phase=(a,b)=>ease((time-a)/(b-a))
const rand=i=>{const n=sin(i*71.91+7)*37942;return n-Math.floor(n)}
c.translate(960,540);c.scale(params.zoom*2,params.zoom*2);c.translate(-480,-270)
function box(x,y,w,h,color,r=0){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function bg(color){box(-200,-200,1360,940,color)}
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()}
function path(d,color,w=0){const p=new Path2D(d);if(w){c.lineWidth=w;c.lineJoin=c.lineCap='round';c.strokeStyle=color;c.stroke(p)}else{c.fillStyle=color;c.fill(p)}}
function text(s,x,y,size,color,font='Helvetica Neue',weight=600){c.fillStyle=color;c.font=weight+' '+size+'px "'+font+'"';c.textAlign='center';c.fillText(s,x,y)}
function grad(a,b,y=540){const g=c.createLinearGradient(0,0,0,y);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function local(x,y,a,fn){c.save();c.translate(x,y);c.rotate(a);fn();c.restore()}

```

### solid · Shared drawing functions

```js
c.resetTransform()
cm.webgl(canvas,T=>{
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34/params.zoom,16/9,.1,150)
const group=new T.Group();group.name=root.id;scene.add(group)
const key=new T.DirectionalLight(0xfffaf1,3.2);key.position.set(-3,7,4)
scene.add(key,new T.HemisphereLight(0xfff9ef,0xa09aa1,1.55))
function mesh(geo,color,x,y,z,props={}){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.38,...props}))
 m.position.set(x,y,z);group.add(m);return m
}
function slab(x,y,z,w,h,d,r,color,props){
 const s=new T.Shape(),a=w/2,b=d/2
 s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r)
 s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b)
 s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r)
 s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
 const g=new T.ExtrudeGeometry(s,{depth:h,bevelThickness:.035,bevelSize:.035,bevelSegments:4})
 g.rotateX(-Math.PI/2)
 return mesh(g,color,x,y,z,props)
}

```

### stroke · Shared drawing functions

```js
function stroke(d,progress,color,width=4,pen=false){
 const p=document.createElementNS('http://www.w3.org/2000/svg','path')
 p.setAttribute('d',d);const len=p.getTotalLength(),n=len*clamp(progress)
 c.save();c.setLineDash([n,len+1]);path(d,color,width);c.restore()
 if(progress<1 && progress>=0){
 const {x,y}=p.getPointAtLength(n)
 dot(x,y,width*1.4,color)
 if(pen)local(x,y,.61,()=>{
 path('M0 0L-8 -22H8Z','#373533');box(-9,-137,18,116,'#dddcd4',4);box(-9,-139,18,32,color,4)
 })
 }
}

```

### A1 · Falling type

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg(grad('#233044','#070a11'))
const words=['@{t1}','@{t2}','@{t3}','@{t4}','@{t5}','@{t6}']
for(let i=0;i<72;i++){
 const row=i%9,col=Math.floor(i/9)
 const end=520-col*35,start=col*.61+rand(i)*.63-.8
 const f=clamp((time-start)/1.28)
 const y=-30+(end+30)*f*f
 const x=57+row*105+rand(i+32)*11
 local(x,y,(1-f)*.2,()=>text(words[Math.floor(rand(200+i)*6)],0,0,17+rand(i+4)*4,f===1?'#6d7889':'#f4f8ff','PingFang SC'))
}

```

### A2 · Typing cursor

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg('#101114')
const pause=phase(2.2,3.12)
const first='@{t1}',second='@{t2}'
const phrase=time<3.35?first.slice(0,Math.round(first.length*phase(0,1.8)*(1-pause))):second.slice(0,Math.round(second.length*phase(3.35,5.3)))
text(phrase,480,289,51,'#f4f4ee','PingFang SC',400)
if(time%1<.6||time<1.8)box(485+c.measureText(phrase).width/2,234,4,65,'#ffac58')

```

### A3 · Type impact

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const beat=Math.floor(time/.75),impact=1-ease(time%.75/.28)
bg(beat%2?'#16181d':'#ed5533')
const lines=['@{t1}','@{t2}','@{t3}','@{t4}','@{t5}','@{t6}','@{t7}','@{t8}']
local(480,270,.08*cos(beat*2),()=>{
 c.scale(1+impact*.55,1+impact*.55)
 text(lines[beat%8],0,70,186,beat%2?'#ff714d':'#11131a','PingFang SC',900)
})
for(let i=0;i<8;i++)box(208+i*69,430,51,6,i<=beat?'#fff':'#ffffff30')

```

### A4 · Type tunnel

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg(N);many(9,i=>{const a=(u*2+i/9)%1;c.globalAlpha=sin(a*pi);many(14,j=>local(480,270,time*.2+j*pi/7,()=>text('@{t1}'[j],0,-12-660*a*a,8+64*a,W)))})

```

### A5 · Text dispersal and reunion

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg(I);const image=document.createElement('canvas');image.width=400;image.height=125;const q=image.getContext('2d');q.font='900 98px sans-serif';q.fillText(time<3?'@{t1}':'@{t2}',102,98);const data=q.getImageData(0,0,400,125).data;const k=sin(pi*u)**4;for(let x=96;x<310;x+=3)for(let y=0;y<125;y+=3)if(data[(y*400+x)*4+3])dot(480+(x-200)*2.6+k*(rand(x*y)-.5)*600,270+(y-60)*2.6+k*(rand(x+7*y)-.5)*420,3,W)

```

### B1 · Flowing filaments

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#231533');many(58,i=>path('M-50 '+(200+i*3)+' C290 '+(760*sin(time+i*.03))+' 655 '+(500*cos(time*.8+i*.04)+240)+' 1040 '+(110+i*6),'hsl('+(22+i)+' 85% 75% / .72)',1.2))

```

### B2 · Fireflies and light dust

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg(grad('#071732','#18443d'));hills(462,42,.1,'#0a2424');many(104,(i,x,y)=>{const a=x*980+20*sin(i+time),b=540-(y*650+time*(8+22*x))%620;c.globalAlpha=.55+.45*sin(i+time*2);dot(a,b,15*x,'#fff56b22');dot(a,b,6*x,'#fff56b55');dot(a,b,2*x+1,'#fffab3')})

```

### B3 · Particles into silhouettes

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#1f1033')
many(730,(i,x,y)=>{
 const a=i*.37,r=10+y*3+sin(time*6),f=phase(x*.4,1.5+x*.4)-phase(4.7,6),m=phase(2.3,3.5)
 const star=(120+66*cos(5*a))*r/12
 const X=star*cos(a)*(1-m)+m*r*16*sin(a)**3,Y=star*sin(a)*(1-m)-m*r*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))
 dot(960*x*(1-f)+f*(480+X),540*y*(1-f)+f*(253+Y),1+x*2,P)
})

```

### B4 · Connected stars

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg(grad('#10132e','#050714'))
const nodes=Array.from({length:69},(_,i)=>i?[960*rand(i)+24*cos(i+time*.4),540*rand(i+100)+24*sin(time*.6+i)]:[480+64*sin(time),270+52*cos(time)])
for(let i=0;i<nodes.length;i++){
 const [x,y]=nodes[i]
 for(let j=i+1;j<nodes.length;j++){
 const [a,b]=nodes[j],dist=Math.hypot(x-a,y-b)
 if(dist>148)continue
 c.globalAlpha=(1-dist/148)*phase(0,2.7)
 path('M'+x+' '+y+'L'+a+' '+b,i?'#6980b1':'#ffca77',i?1:2)
 }
 c.globalAlpha=1
 dot(x,y,i?1.8:5,i?'#dce7ff':'#ffc565')
}
const [x,y]=nodes[0],g=c.createRadialGradient(x,y,0,x,y,52)
g.addColorStop(0,'#ffcf7caa');g.addColorStop(1,'#ffd47600');dot(x,y,52,g)

```

### B5 · Breathing circle

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#0e323d')
many(22,i=>{const r=48+108*(phase(0,2.3)-phase(3.2,6))+i*3;ring(480,270,r,'#8bf0df80',1.4);dot(480+r*cos(i+time),270+r*sin(i+time),2,W)})
label(time<2.3?'@{t1}':time<3.2?'@{t2}':'@{t3}',480,280,24,W)

```

### B6 · Flight, burst and reunion

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#03051e');many(330,(i,x,y)=>{const f=phase(3.2,5.8),r=(1-f)*((x*700+time*248)%700+phase(2,3.1)*310)+f*141;local(480,270,y*6.28+u,()=>box(r,0,2+80*(1-f)*x,2,i%3?'#67efff':'#fcaf4f'))})
c.globalAlpha=1-phase(3.2,4.5)
many(6,i=>{const f=(u*4+i/6)%1;ring(480,270,12+f**3*580,'#7dd4ea',1+f*5)})
c.globalAlpha=phase(3.6,5.3)
many(4,i=>label('@{t1}'[i],480+(i-1.5)*(71+268*(1-phase(3.6,5.1))),294,64,W))

```

### C1 · Ink diffusion

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#e8e1ce');many(160,(i,x,y)=>{const r=phase(i*.012,i*.012+4);dot(470+cos(i)*x*r*215,260+sin(i)*y*r*142,(8+85*x)*r,'#17212724')});many(73,(i,x,y)=>dot(491+cos(i)*x*384,251+sin(i)*y*243,phase(2,5)*6*x,I));noise()

```

### C2 · Continuous line

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["pen"]}
```

```js
bg('#ece6d6')
const progress=.045+phase(0,5.96)*.955
dot(579,163,67*phase(3.6,4.42),'#df633e')
stroke('M-12 375 Q94 350 153 280 L248 145 L316 247 L342 211 L431 346 Q468 388 509 357 L579 232 A69 69 0 1 1 580 232 L632 305 L679 268 Q733 385 800 366 L810 320 Q781 290 812 286 Q838 287 810 320 L830 367 Q885 390 1030 320',progress,'#233933',5)

```

### C3 · Emotional contours

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#f6eccb');many(33,i=>{c.beginPath();many(145,j=>{const a=j*pi/72,r=15+7*i+12*sin(4*a+time)+7*cos(7*a-time*.6);c.lineTo(480+1.45*r*cos(a)+28*sin(i*.12+time),270+.78*r*sin(a))});c.strokeStyle=i%5?G:R;c.lineWidth=i%5?1:3;c.stroke()})

```

### C4 · Ripples

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg(grad('#113e45','#001017'))
for(let i=0;i<5;i++){
 const x=[473,284,675,420,583][i],y=[302,220,340,412,181][i],age=time-i*1.13-.65
 if(age<0){dot(x,y-age*age*780,5,'#a1edec');continue}
 local(x,y,0,()=>{
 c.scale(1,.47)
 for(let j=0;j<5;j++){
 const r=age*123-j*22
 if(r<0)continue
 c.globalAlpha=clamp(1-r/392)*(1-j*.14)
 c.beginPath();c.arc(0,0,r,0,pi*2);c.strokeStyle='#87dcd7';c.lineWidth=2;c.stroke()
 }
 })
}

```

### CC1 · Halftone page turn

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(Y);many(50,i=>many(23,j=>dot(i*21,j*24,3,R)));local(310+u*412,270,.32,()=>{box(-155,-340,310,680,I);burst(0,0,40,84,185,W,2);label('@{t1}!',0,46,113,R)})

```

### CC2 · Twelve-frame line boil

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#fbf5da');many(3,i=>local(480,270+12*sin(time*5),0,()=>{const f=Math.floor(time*12);ring(rand(i+f)*6,rand(f*3+i)*5,138+rand(f+i)*6,I);dot(-54,-21,12,I);dot(54,-21,12,I);path('M-61 49Q0 '+(126+21*sin(time*5))+' 61 49',I,3)}))

```

### CC3 · One-point rain reflections

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(grad('#131932','#564678'));many(15,i=>{const x=((u*5+i)%15)/15;for(const s of [-1,1]){line(480,249,480+s*760,540,B);box(480+s*600*x,249-342*x,8*x,536*x,i%2?P:B)}});wave(308,4,'#96efff77',16);many(193,(i,x,y)=>line(x*960,(y*540+time*414)%540,x*960-3,(y*540+time*414)%540+25,'#ffffff77'))

```

### CN1 · Rotating paper cut

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(W);local(480,270,time*.42,()=>{many(16,i=>local(0,0,i*pi/8,()=>{path('M0 0L-41 -196L0 -222L41 -196Z',R);dot(0,-162,15+6*cos(time*3),W);path('M0 -60L-16 -116L0 -141L16 -116Z',W)}))});dot(480,270,52,W);label('@{t1}',480,291,58,R)

```

### CN2 · Dry ink on rice paper

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#e8deca');many(32,(i,x,y)=>{pen('M124 '+(372+i)+'Q405 '+(148+x*52)+' 732 '+(229+i*.67),phase(0,4),I,1.4*y)});c.globalAlpha=phase(3,5);text('@{t1}  @{t2}',698,341,49,I,'Songti SC');box(786,301,20,46,R)

```

### CN3 · Minerals, porcelain and shadows

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#112b4b');ring(653,270,209,Y,5);flower(653,270,168,14,B,W,u);local(232+169*u,243,.07*cos(time),()=>{dot(0,-89,48,Y);dot(15,-90,6,N);path('M-27 -46H30L87 122H-83Z','#df8041');flower(0,37,43,7,N,Y,time);many(5,i=>dot(i*28-57,101,7,I));for(const m of [-1,1]){let h=65*sin(time*4+m);line(0,-26,84*m,h,Y,14);line(84*m,h,136*m,h-45,R,11);dot(84*m,h,7,W);line(136*m,h-45,171*m,350,W)}});noise()

```

### D1 · Rain on a window

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg(grad(N,'#464267'));many(53,(i,x,y)=>dot(x*960+20*cos(i+time),y*540,6+x*38,i%2?'#feb06f66':'#8bcaff70'));many(80,(i,x,y)=>{const b=(y*630+time*x*63)%630;line(960*x,b-65,960*x,b,'#b4d7e52b',x*3);dot(960*x,b,2+5*x,'#18253799');dot(960*x-1,b+1,1.5,W)})

```

### D2 · Window light and dust

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#45302b');local(240+u*120,124,.24,()=>{many(6,i=>box(i%3*140,Math.floor(i/3)*160,128,148,grad('#ffd895','#bd7445',335))) });many(210,(i,x,y)=>dot(x*960+sin(i+time)*16,(y*540+u*442)%540,x*1.8,'#fff6c188'))
many(3,i=>{
const x=259+u*120+131*i;path('M'+x+' 145l104 25 251 397h-200Z','#ffe6a640')
many(85,(j,a,b)=>dot(x+98*a+204*b,169+361*b+sin(time+j)*13,1.6*a,W))})

```

### D3 · Snow and sparks

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg(grad('#17294a','#6c2d24'));many(260,(i,x,y)=>{const hot=i%2;dot(hot?480+(x-.5)*430+35*sin(i+time):960*x,hot?542-(540*y+time*95)%600:(540*y+time*52)%560,1+3*x,hot?'#ff9038':'#faffffbc')})

```

### D4 · Dawn

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg(grad('#283d67','#d48362'));c.globalAlpha=phase(0,5.8);bg(grad('#6299b9','#ffdda4'));c.globalAlpha=1;dot(551,438-u*267,75,'#fff3bb');hills(344,50,.6,'#734969');hills(426,60,u*.3,I)

```

### DT1 · Telemetry and solid graphs

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(I);grid(42,'#ffffff18');many(21,i=>{const h=63+225*rand(i)*phase(0,2)+29*sin(i+time*2);box(83+i*38,417-h,28,h,G);box(83+i*38,417-h,28,9,Y)});text('SYS  //  '+(60+26*sin(time)).toFixed(2)+' Hz',272,99,39,W,'Menlo')

```

### DT2 · Flight paths and flow

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#163b59');grid(39,'#6792a755');path('M113 204L230 110L453 81L389 214L328 259L344 412L256 342L213 248Z M463 155L653 63L845 161L710 260L588 220L510 376L424 265Z',G);for(const [x,y,s] of [[201,204,'@{t1}'],[493,273,'@{t2}'],[778,165,'@{t3}']]){ring(x,y,18,W);label(s,x,y+49,20,W)}wire('201 204Q390 9 493 273Q718 398 778 165',Y,5);label('N ↑',866,93,25,W)

```

### DT3 · Geometry and wave terrain

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(N);many(27,i=>{c.beginPath();many(151,j=>c.lineTo(82+j*5.3,132+i*11+91*cos(j*.07+i*.14+time*2)*sin(j*pi/150)));c.strokeStyle='hsl('+(178+i*2)+' 75% 67%)';c.stroke()})

```

### E1 · Minimal geometry

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg(W);local(480,270,time*.54,()=>{box(-111,-111,222,222,I);dot(120*sin(time),0,93,R);path('M-160 114L0 -153L154 112Z',Y,17);ring(0,0,184,B,11,0,u*2*pi)})

```

### E2 · Layered paper cuts

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#f7cca4');dot(339,169,93,'#fff8cf');many(6,i=>{c.shadowBlur=16;c.shadowColor='#17182599';hills(225+53*i,57,u*(i+1)*.47+i*6.6,['#d6826c','#b45a53','#a44551','#79364f','#4c3347','#251a34'][i])})

```

### E3 · Character art

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#071917');for(let y=-16;y<=16;y++)for(let x=-22;x<=22;x++){let r=x*x/484+y*y/256;if(r<1){let f=clamp(.5+.5*(x/22*cos(time)+Math.sqrt(1-r)*sin(time)));text(' .:!*oO#@'[Math.floor(f*8)],480+x*11,275+y*14,15,'#9effbb','Menlo')}}

```

### EI1 · Pen hatching on warm paper

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#f6ebd2');noise(4800,'#5c371418')
const etchInk='#282631',contour='M480 71L713 183L713 378L480 486L247 378L247 183Z M247 183L480 295L713 183M480 295V486'
pen(contour,phase(0,1.35),etchInk,4)
let tip
function etch(shape,reverse,from,to,spacing){
 c.save();c.clip(new Path2D(shape))
 const f=phase(from,to)
 for(let i=0;i<55;i++){
   const x=(reverse?935:235)-i*spacing, k=reverse?-1:1
   const s=clamp(f*55-i)
   if(s>0)line(x,112,x+k*s*409,112+s*409,etchInk,2.6)
   if(s>0&&s<1)tip=[x+k*s*409,112+s*409]
 }
 c.restore()
}
etch('M480 295L713 183V378L480 486Z',true,1.12,3.1,12)
c.save();c.translate(672,0)
etch('M-192 295L41 183V378L-192 486Z',false,2.82,4.51,12)
c.restore()
c.save();c.translate(-233,0)
etch('M480 183L713 295V486L480 378Z',true,4.15,6,20)
c.restore()
if(tip){const x=tip[0]+(time>4.15?-233:time>2.82?672:0),y=tip[1]
if(x>=247&&x<=713&&y>184&&y<486)local(x,y,-.75,()=>{path('M0 0L40 -12L60 0L40 12Z',Y);line(0,0,39,0,I,2);box(50,-13,135,26,I,8);box(64,-13,5,26,R)})}

```

### EI2 · Two-pass whiteboard

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(W);for(const [i,d] of ['M125 398L328 238L437 336L690 171','M614 173L690 171L671 242'].entries()){const a=phase(i?4:0,i?5.8:4);if(!a)continue;pen(d,a,B,10);const q=pen(d,a,I,3);if(i||time<4)local(q.x,q.y,.76,()=>{box(-8,-124,16,108,R,4);path('M-8 -16H8L0 0Z',I)})}

```

### EI3 · Enamel briefing wall

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#56716b');many(3,i=>{const x=233+i*247,y=287-245*(1-phase(i,i+1.55));page(x,y,212,272,i*.07-.09);body(x-84,y-21,163,9,I);dot(x,y-119,11,R);text('0'+(i+1),x,y-57,51,I)})

```

### F1 · Growing charts

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg('#f3efe5')
const data=[12,19,17,36,42,58],ink='#183e36'
text('@{t1}  /  @{t2}  MWh',245,85,25,ink,'PingFang SC')
for(let i=0;i<6;i++){
 const x=150+i*132,h=4.5*data[i]*phase(i*.41,1.2+i*.41)
 box(x-35,414-h,70,h,i===5?'#f0683d':'#267c6c',6)
 text(String(Math.round(h/4.5)),x,392-h,24,ink)
 text(i+1+'@{t3}',x,449,19,ink,'PingFang SC')
 const f=phase(3.2+i*.42,3.65+i*.42)
 if(i<5&&f)path('M'+x+' '+(407-h)+'l'+132*f+' '+((data[i]-data[i+1])*4.5*f),ink,3)
 if(time>3.2+i*.42)dot(x,407-h,6,'#e9ac38')
}

```

### F2 · Network diagram

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg(W);many(8,i=>{const a=i*pi/4+time*.09,x=480+303*cos(a),y=270+193*sin(a),p=phase(i*.34,1+i*.34);line(480,270,480+(x-480)*p,270+(y-270)*p,I,3);dot(x,y,28*p,B);const f=(time*.6+i/8)%1;dot(480+(x-480)*p*f,270+(y-270)*p*f,6,R)});dot(480,270,50,I);label('@{t1}',480,279,21,W)
many(8,i=>{
const a=i*pi/4+time*.09,x=480+303*cos(a),y=270+193*sin(a)
label('@{t2}'[i],x,y+7,19,I)
local(480+(x-480)*.74,270+(y-270)*.74,Math.atan2(y-270,x-480),()=>path('M12 0L-8 -9V9Z',R))
})
box(388,335,184,37,I,10);label(time<3?'@{t3}':'@{t4}',480,360,19,W)

```

### F3 · Split comparison

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#272b4b');const x=480+224*sin(time);box(x,0,960,540,'#ffe8a7');many(36,(i,a,b)=>{const xx=144+135*(i%6);if(xx<x)dot(xx,115+62*(i%6)+b*40,10,P);else box(xx,111+62*Math.floor(i/6),31,31,I,7)});line(x,0,x,540,W,6);dot(x,270,21,R)

```

### G1 · Aged film

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg('#27261e');local(480+rand(frame)*7,270+rand(frame+20)*6,0,()=>{box(-385,-265,770,530,'#cec2a2');ring(0,0,173,I);ring(0,0,184,I);line(-380,0,380,0,I);line(0,-270,0,270,I);text(String(6-Math.floor(time)%6),0,67,203,I);line(0,0,260*sin(time*6.28),-260*cos(time*6.28),R,4)});noise(1700,'#00000030');line(112+rand(frame)*70,0,156,540,W)

```

### G2 · Signal failure

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush"]}
```

```js
bg(N);many(35,i=>{const x=sin(time*5+i)*42*sin(time*pi/2)**4;c.save();c.clip(new Path2D('M0 '+i*16+'h960v16h-960Z'));text('SIGNAL',466+x,321,154,'#ff3160');text('SIGNAL',484+x,321,154,'#53edf2');text('SIGNAL',480+x,321,154,W);c.restore()});box(0,time*175%540,960,5,'#ffffff52')

```

### H1 · Biennale Yellow

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#f4ebd6');shade(340+262*u,267,319,'#ffdb00');shade(412+177*u,225,194,'#ffdd19');text('Biennale',480,288,153,I,'Georgia',400);text('MILANO     /     2026',480,369,26,I);line(144,409,154+661*u,409,I)

```

### H10 · Creative Mode

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#fdf1d7');many(9,i=>local(650,265,i*2*pi/9+time*.37,()=>box(53,-30,164,60,[G,Y,P,R,B][i%5],30)));text('Make',234,246,115,I);text('Mode',234,354,115,I)

```

### H11 · Daisy Days

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#c4ddfc');many(7,i=>{const x=107+125*i,y=268+136*sin(i+u);flower(x+5,y+9,67,9,I,I,u);flower(x,y,66,9,I,I,u);flower(x,y,62,9,W,Y,u)});text('Daisy Days',484,316,96,I,'Arial Rounded MT Bold');text('Daisy Days',480,308,96,Y,'Arial Rounded MT Bold')

```

### H12 · Editorial Forest

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#143e2c');frameBox(50,43,860,454,P);text('Forest',480,311,174,W,'Georgia');many(9,i=>line(121,395+i*5,140+695*phase(i*.29,3.5+i*.26),395+i*5,P,1))

```

### H2 · BlockFrame

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(W);many(3,i=>{const x=134+i*238,y=134+36*cos(time+i);box(x+14,y+14,208,251,I);box(x,y,208,251,[Y,P,R][i]);frameBox(x,y,208,251,I,9);text('ABC'[i],x+104,y+173,139,I)})

```

### H3 · Blue Professional

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#edf5ff');box(0,0,296+32*sin(time),540,'#1746aa');text('03',148,297,135,W);label('@{t1}',630,225,71,B);many(5,i=>box(413,297+i*27,(455-i*42)*phase(i*.6,3+i*.6),6,B))

```

### H4 · Bold Poster

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#fbeacc');text('EDITION     06',480,73,18,I);local(480,260,-.19,()=>{c.transform(1,0,-.26,1,0,0);text('Dream',-40+60*u,-15,161,R,'Georgia');text('Bigger',10+40*u,127,137,I,'Georgia')});text('INDEPENDENT CULTURE     /     VOL. 4',480,491,17,I)

```

### H5 · Broadside

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#efdfc0');text('The Daily',480,136,124,I,'Georgia');line(63,164,897,164,I,6);many(3,i=>{c.globalAlpha=phase(i*.82,2+i*.82);body(73+i*281,203,247,21,I)});local(645,318,-.2+u*.15,()=>{box(-150,-48,300,96,R);text('EXTRA',0,25,65,W)})

```

### H6 · Capsule

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg('#fff2d9')
const ink='#452635'
for(let i=0;i<5;i++){
 const a=i*1.2566+time*.36
 local(480+cos(a)*325,270+sin(a)*194,a+.55,()=>{
 const w=185+60*sin(time*1.5+i)
 box(-w/2,-49,w,98,['#f7959e','#c0afe6','#fea84f','#95c999','#f48164'][i],49)
 dot(w/2-49,0,34,'#fff2d9')
 dot(w/2-49,0,9,ink)
 })
}
local(480,270,0,()=>{
 c.scale(.65+.35*phase(0,2),1)
 text('Bonbon',0,26,100,ink,'Bodoni 72')
 text('S U G A R   C L U B',0,64,14,ink)
})

```

### H7 · Cartesian

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#f9f6ee');grid(40,'#9fa4a1');line(480,0,480,540,I);line(0,270,960,270,I);ring(480,270,172,I);dot(480+172*cos(time),270+172*sin(time),17,R);text('x / y',273,138,72,I,'Georgia')

```

### H8 · Cobalt Grid

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#faf0dc');grid(67,'#213fa494');box(140,151,688,226,'#f8edd2');text('Cobalt',480,304,155,'#173ca7','Georgia',400);dot(143+675*u,379,19,B)

```

### H9 · Coral

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#ffad91');local(480,258,0,()=>{c.scale(.47+.08*sin(time),1.42);text('CORAL',0,89,241,'#642538','Helvetica Neue',900)});text('PRINT  •  09',480,480,23,I)

```

### IH1 · Ceramic and obsidian

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xe8e4db)
slab(0,-.55,0,6,.52,4,.38,0xc5beaf)
slab(0,.055,0,6,.16,4,.38,0xf5eee1)
slab(-.65,.30,0,3.9,.04,3,.21,0x191919)
const card=slab(-.65,.42,0,3.65,.27,2.75,.15,0x37393a,{metalness:.38})
const lines=[]
for(let i=0;i<14;i++)lines.push(slab(-1.94+i*.195,.78,0,.055,.02,1.4,.02,0x151617))
const lights=[]
for(let i=0;i<5;i++)lights.push(mesh(new T.CylinderGeometry(.1,.1,.08,32),0x272729,2,.31,i*.48-.96))
camera.position.set(5,8,9);camera.lookAt(0,.2,0)
return {scene,camera,update(t){
 const s=t*params.speed
 group.rotation.y=-.8+ease(s/2)*.65+s*.06
 const lift=1.28*(1-ease((s-1.3)/1.65))
 card.position.y=.42+lift
 lines.forEach(l=>l.position.y=.78+lift)
 lights.forEach((m,i)=>m.material.emissive.set(s>3.1+i*.42?0xff4307:0))
}}
})

```

### IH2 · Pale optical glass

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xf9fafb)
const rim=new T.DirectionalLight(0xbadfff,3);rim.position.set(1,-3,-2);scene.add(rim)
const glass=[]
for(let i=-1;i<=1;i++)glass.push(slab(0,i*.55,0,3.4,.36,3.4,.54,0x93c6de,{roughness:.08,metalness:.16,transparent:true,opacity:.43,side:T.DoubleSide}))
const core=mesh(new T.OctahedronGeometry(.64),0x285abb,0,.15,0,{metalness:.6,roughness:.12})
camera.position.set(6,4,10);camera.lookAt(0,0,0)
return {scene,camera,update(t){
 const s=t*params.speed
 group.rotation.y=s*.43;group.rotation.z=.22*sin(s)
 key.position.set(6*sin(s*1.6),4,5*cos(s*1.6))
 core.rotation.y=-s*1.6
 glass.forEach((m,i)=>m.position.y=(i-1)*(.57+ease((s-2)/2)*1.12))
}}
})

```

### IH3 · Light and dark rhythm

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(time%3<1.5?W:I);local(480,270,pi*phase(1,5),()=>{box(-210,-128,420,256,time%3<1.5?I:W,31);box(-122,-34,244,68,'#858480',34);dot(86*cos(time*2),0,29,R)})

```

### K1 · Flat vector

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#c4ead6');dot(613,247,178,Y);walker(257+u*381,434,2.3,B,'#cb705b');bird(645,103,1.3,I)

```

### K10 · Blackboard chalk

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#254a3f');grid(66,'#b5cb991c');pen('M234 390L513 102V390Z',phase(0,3),W,4);kinetic('a²+b²=c²',691,281,36,Y);noise(6400,'#ffffff3a')

```

### K11 · Notebook

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#c6ab82');page(480,270,621,415,-.035);grid(29,'#704c2610');body(246,192,216,13,I);flower(615,235,94,7,P,Y,u);box(517,67,172,48,'#ffd5479e');kinetic('@{t1}',350,152,34,G);noise()

```

### K12 · Newspaper strip

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e8e3d7');many(4,i=>{const x=127+i%2*363,y=54+225*Math.floor(i/2);frameBox(x,y,339,206,I,4);c.globalAlpha=phase(i*1.33,i*1.33+1);walker(x+61+i*62,y+177,1.1,I,I);text(['?','!','…','END'][i],x+188,y+64,31,I)});c.globalAlpha=1;noise()

```

### K13 · Halftone comics

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(Y);halftone('#b62434bb');burst(417,267,51,149,448,I,5,u);portrait(469,271,1.37,B,W,I);local(691,132,-.19,()=>raised('WOW',0,0,59,W,R))

```

### K14 · Pop art

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(P);many(4,i=>{const x=i%2*480,y=Math.floor(i/2)*270;box(x,y,480,270,[Y,B,R,P][i]);portrait(x+233,y+134,.74,[R,P,Y,B][i],W,I)});halftone('#1717214a')

```

### K15 · Rubber hose

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f7e9c3');local(480,244+15*sin(time*6),.15*cos(time*4),()=>{dot(0,-52,91,I);for(const m of [-1,1]){dot(m*32,-66,22,W);path('M'+(m*32)+' -66l20 -10v20Z',I);path('M0 10q'+m*164+' '+(98*sin(time*4+m))+' '+m*183+' 21',I,18);dot(m*183,31,29,W);ring(m*183,31,29,I,5);path('M0 81q'+m*95+' 37 '+m*98+' 132',I,24)}box(-40,0,80,111,I,37)});noise()

```

### K16 · Mid-century modern

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#efd5a1');box(0,335,960,215,'#70857d');local(431,227,-.15,()=>{box(-112,-87,264,169,'#b84527',28);line(-86,71,-123,213,I,9);line(110,72,128,213,I,9)});burst(741,155,15,15,72,I,3);dial(741,155,38,I)

```

### K17 · Geometric forms

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);local(480,270,u*pi*2,()=>{box(-130,-130,260,260,B);path('M-208 87L0 -180L208 87Z',P);dot(0,74,78,Y)})

```

### K18 · Watercolor

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fffaee');many(8,(i,a,b)=>ink(162+i*89,250+61*sin(time*.72+i),88+28*b,['#65a7ce13','#ed7c8213','#eeca8412'][i%3]));noise()

```

### K19 · Impasto

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#3c3244');many(1200,(i,x,y)=>local(960*x,540*y,1.8*sin(5*x+y*3+u),()=>{box(0,0,61,14,['#d98643','#a94e29','#18375b','#49698b'][Math.floor(y*4)]);box(0,0,47,2,'#ffd89091')}))

```

### K2 · Super-deformed figures

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fbe1cd');local(480,279+13*sin(time*4),0,()=>{box(-56,64,112,121,R,35);dot(0,-31,139,I);dot(0,-11,118,'#ffd8ad');for(let m of [-1,1]){dot(m*46,-10,23,I);dot(m*46+7,-19,9,W);dot(m*74,25,13,P)}ring(0,36,16,I,5,0,pi)})

```

### K20 · Paper cuts

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg('#f9d7a6')
dot(612-92*u,286-150*phase(0,4),95,'#fffbda')
for(let j=0;j<5;j++){
 c.shadowColor='#081e3355';c.shadowBlur=25;c.shadowOffsetY=-9
 const col=['#cb7765','#a45855','#515677','#25495c','#123245'][j]
 const y=215+j*60+45*(1-phase(j*.43,2.5+j*.5))
 let d='M-200 800'
 for(let x=-200;x<1230;x+=8)d+=' L'+x+' '+(y+55*sin(x*.008+j*1.6+time*.08*(j+1))+14*sin(x*.022+j+u*j))
 path(d+' V800Z',col)
 c.shadowColor='transparent'
 if(j===2)for(let i=0;i<10;i++)local(120+i*100-90*u,y+55*sin((120+i*100-90*u)*.008+j*1.6+time*.24),0,()=>path('M-18 20L0 -62L18 20Z',col))
}
for(let i=0;i<4;i++)local(130+time*107+i*38,130+i*7+14*cos(time+i),0,()=>{c.scale(1,cos(time*5+i));path('M-13 -6Q-3 -8 0 0Q4 -8 13 -6','#432f38',3)})

```

### K21 · Craft paper

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d3ae88');many(5,i=>{page(261+i*104,273+65*sin(time+i),144,213,.16*sin(time+i),[R,Y,W,G,B][i])});noise(4300)

```

### K22 · Origami

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#dde4ef');local(480,272,0,()=>{path('M-230 51L88 -49L187 88Z',W);path('M-80 59L-8 '+(-198+158*phase(0,3))+'L138 59Z',B);path('M-80 59L-8 '+(217-158*phase(2,5))+'L138 59Z','#7198bb');path('M103 31L223 -121L189 87Z',W)})

```

### K23 · Collage

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d6c19e');page(346,262,361,379,-.19);body(211,144,218,24,I);photo(564,264,319,247,u*.33,()=>{dot(0,0,140,R);walker(0,94,1.38,I,Y)});raised('@{t1}',413,422,35,W,I)

```

### K24 · Clay

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e7d0ad');local(480,274+19*sin(Math.floor(time*8)),0,()=>{dot(0,0,140,'#bb583a');shade(-47,-37,132,'#f79551');many(22,i=>ring(-36,-27,3*i+11,'#5b230f40',1,.31,4.92));for(const x of [-46,46]){dot(x,0,28,W);dot(x,-5,9,I)}});noise(4000)

```

### K25 · Sculpted 3D

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xf7c8b9)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const ball=(r,x,y,z,col)=>mesh(new T.SphereGeometry(r,40,24),col,x,y,z);ball(1.52,0,0,0,0xea7741);for(const m of [-1,1]){ball(.63,m*1.14,1,0,0xe67443);ball(.38,m*.54,.16,1.29,0xfffdf7);ball(.21,m*.54,.15,1.53,0x182235)}ball(.21,0,-.26,1.5,0x532329);slab(0,-1.76,0,12,.12,8,.3,0xeeaf98)
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(0,1.1,8);group.rotation.y=.6*sin(s*1.6);group.rotation.z=.09*cos(s*2)}}
})

```

### K26 · Toon shading

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xffd97f)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const fig=mesh(new T.TorusKnotGeometry(1.2,.46,96,10),0x368dca,0,0,0);fig.material=new T.MeshToonMaterial({color:0x4a77d0});const outline=new T.Mesh(fig.geometry,new T.MeshBasicMaterial({color:0x162236,side:T.BackSide}));outline.scale.setScalar(1.056);fig.add(outline)
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(0,1,8);fig.rotation.set(s*.5,s*.7,0)}}
})

```

### K27 · Low poly

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xf2daaf)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
mesh(new T.IcosahedronGeometry(2,0),0x48816f,0,-1,0);loop(12,i=>mesh(new T.ConeGeometry(.3+rand(i)*.34,1+rand(i),4),i%3?0x155549:0xfe772a,1.2*sin(i),.7,1.2*cos(i)))
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(7*cos(s*.5),3,7*sin(s*.5))}}
})

```

### K28 · Pixel art

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#493668');many(30,i=>box(i*34,410,32,42,i%2?G:Y));pixel(248+435*u,326-107*Math.abs(sin(time*2)),18,I,P);many(5,i=>dot(208+i*145,154+12*sin(time*3+i),13,Y))

```

### K29 · Blueprint

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#173573');grid(32,'#b5ccff44');local(471,268,0,()=>{c.scale(1,.6);dial(0,0,179,W);ring(0,86,179,W);line(-179,0,-179,86,W);line(179,0,179,86,W)});wire('599 226L748 116H872',W);text('Ø 360',804,94,24,W)

```

### K3 · Kawaii

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ffddeb');many(12,(i,x,y)=>flower(960*x,540*y,29,5,W,Y,u));local(480,291,0,()=>{for(const m of [-1,1]){dot(89*m,-105,64,W)}dot(0,0,151,W);for(const m of [-1,1]){dot(53*m,0,11,I);dot(78*m,32,16,P)}dot(0,15,7,I);ring(0,26,9,I,3,0,pi);flower(103,-102,44,6,P,Y,time)})

```

### K30 · Instruction manual

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);many(3,i=>{const y=157+i*101-58*i*phase(2,5);frameBox(347,y,263,31,I,4);ring(270,y+16,21,I);text(String(i+1),270,y+22,18,I)});for(const x of [374,577])line(x,52+92*u,x,404,I,2)

```

### K31 · Knolling

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f6ecdc');many(12,(i,x,y)=>{const f=phase(0,3.7+x);local(480+(i%4-1.5)*172*f,270+(Math.floor(i/4)-1)*142*f,(1-f)*i,()=>{box(-52,-47,104,94,[R,B,G,Y][i%4],13);dot(0,0,21,W)})})

```

### K32 · Toy bricks

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e1ecf9');many(6,i=>{const x=286+i%3*185,y=363-78*Math.floor(i/3)-411*(1-phase(i*.65,1.3+i*.65));isobox(x,y,89,64,Y,R,B);dot(x,y,18,Y);ring(x,y,18,R)})

```

### K33 · Metro map

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fcf5de');wire('69 396H292L538 144H873',R,11);wire('196 74V221L413 426H850',B,11);many(5,i=>{dot(292+i*61.5,396-i*63,12,I);dot(292+i*61.5,396-i*63,8,W)})

```

### K34 · Cyberpunk neon

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#11122e');city(448,I,P);shade(480,191,196,'#ec42d5');ring(480,206,134,'#6afaff',8);line(0,450,960,450,P,7);car(187+u*604,424,1.26,B)

```

### K35 · Dark academia

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#594b32');page(480,270,676,422,-.02,'#dbca91');hatch('#5e4c222e',.44,6);text('Academia',481,160,59,I,'Georgia');body(225,206,235,16,I);dial(630,282,88,I);noise()

```

### K36 · Screen print

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fbe3af');c.globalCompositeOperation='multiply';for(let i=0;i<3;i++)local(480+81*sin(i*2+time),253,.12*i,()=>{portrait(0,0,1.18,[R,B,Y][i],W,[R,B,Y][i])});halftone('#42314933')

```

### K37 · Gothic

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);many(5,i=>{const x=144+i*165;path('M'+x+' 465v-271q0 -63 62 -122q62 59 62 122v271Z','#591c34',7);flower(x+62,217,49,9,'#9d284c',Y,time*.4)});hatch('#12081444',-.52)

```

### K38 · Sitcom

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#a7d8c9');box(0,399,960,141,'#a64d4d');box(238,284,484,139,R,27);for(const x of [343,594])portrait(x,277,.8,x<400?G:B,Y,I);raised(time<3?'@{t1}':'@{t2}',480,107,33,I,W)

```

### K4 · Stick figures

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);const x=231+413*u;ring(x,194,51,I,6);line(x,245,x,352,I,6);for(const m of [-1,1]){line(x,349,x+m*59*sin(time*5),433,I,6);line(x,263,x+m*76,301+48*sin(time*5+m),I,6)}

```

### K5 · Memphis figures

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ffdd99');grid(62,'#aa42bc32');many(20,(i,x,y)=>dot(x*960,y*540,11,B));local(380+187*u,282,.11*sin(time*3),()=>{for(const m of [-1,1]){path('M0 15Q'+m*72+' 103 '+(m*110+57*sin(time*4))+' 162',I,27);path('M0 -81Q'+m*96+' -8 '+m*178+' '+(-77+82*sin(time*3+m)),B,27);dot(m*178,-77+82*sin(time*3+m),26,P)}path('M-70 36L12 -129L78 36Z',R);dot(0,-159,43,I);dot(36,-159,9,P)})

```

### K6 · Clear line comics

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#b8dded');house(684,381,1.23,W,R);line(0,382,960,382,I,6);walker(206+u*213,416,1.91,I,Y);box(314,64,312,104,I,40);box(318,68,304,96,W,36);kinetic('@{t1}',472,133,32,I)

```

### K7 · Anime

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#477cb4','#fdb795'));dot(634,257,110,W);many(7,i=>box(i*197-230*u,109+i*14,164,13,'#fff6e4c9',9));hills(418,53,.3,I);portrait(360,348,1.23,B,'#ffd7ad',I);many(50,(i,a,b)=>local((960*a+u*500)%960,b*540,i+time,()=>box(0,0,18,5,P,4)))

local(360,348,.044*sin(time),()=>{path('M0 -46L70 -36L65 24L16 63L2 26Z','#d48565');for(const s of [-1,1]){local(s*37,-29,-s*.18,()=>{path('M-22 2Q0 -25 22 -3Q6 18 -22 2',W);dot(0,0,11,B);dot(1,1,7,N);dot(-3,-5,4,W);path('M-24 2Q0 -26 25 -5',N,4)})}path('M-86 -129L51 -153L82 -36L38 -97L4 -32L8 -93L-77 -40Z',N)})

```

### K8 · Picture book

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f0d9b6');hills(357,53,.2,'#87aa70');house(303,351,1,'#f4ebca','#a85b41');tree(645,355,113,I,'#cc754b');bird(160+u*567,154,1,I);noise(8200,'#784c3736')

```

### K9 · Doodles

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fff2bf');many(5,i=>{pen('M121 '+(100+i*66)+'q87 -76 164 0t164 0t164 0t164 0',phase(i*.64,i*.64+2),[I,R,G,B,P][i],6)});local(485,272,-.16,()=>raised('@{t1}',0,18,72,W,I))

many(16,(i,x,y)=>local(x*877+31,y*433+53,i+.1*cos(time*3+i),()=>{const d=i%2?'M-38 0L31 0L18 -16M31 0L13 17':'M-23 -19L22 21M19 -17L-17 26';pen(d,phase(i*.19,i*.19+1),I,4);local(3,4,.07,()=>pen(d,phase(i*.19,i*.19+1),R,1))}));noise(4600,'#29261928')

```

### KT1 · Editorial grid

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#ffdf28');text('TYPE',461,264,266,I);box(73,311,815*phase(0,4),10,I);text('DESIGN   /   2026',480,423,59,I);dot(105+u*736,316,23,R)

```

### KT2 · Mechanical split flap

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#272530');many(4,i=>{const v=time*1.5-i*.18;box(114+i*188,148,168,245,I,11);local(198+i*188,269,0,()=>{c.scale(1,Math.abs(cos(pi*v)));text(String((Math.floor(v+.5)+i+10)%10),0,66,177,W)});line(114+i*188,270,282+i*188,270,N,4)})

```

### KT3 · Mobile type scale

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#e8e6e0');const px=Math.round(1080-690*phase(1,4)),w=px*.69;box(480-w/2,61,w,418,I,34);label('@{t1}',480,262,Math.min(88,w/4),W);text(px+' px',480,338,28,Y)

```

### L1 · Caption News

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
field();many(6,(i,x,y)=>{dot(300+x*410+35*cos(time*3+i),250+y*79,12,Y);ring(300+x*410+35*cos(time*3+i),250+y*79,12,I)});raised(time<3?'@{t1}':'@{t2}',480,409,43,W,I);box(76,454,804*u,6,Y)

```

### L10 · Engineering Briefing Board

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d1d6db');for(const i of [0,1]){const x=270+i*417;page(x,269,362,396,0);label(i?'@{t1} B':'@{t1} A',x,142,32,I);isobox(x,258,106,42+i*29,B,I,G);box(x-115,392,(154+i*76)*phase(i*2,i*2+2),18,i?G:R)}ring(767,142,24*phase(4,5),G,6)

```

### L11 · LiDAR Survey

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);many(3800,(i,x,y)=>{const a=x*6.28+time*.59,r=141+57*cos(y*9.4);dot(483+r*cos(a),77+y*371+36*sin(a),1+sin(a)*.71,y<u?'#59ffdf':'#41778b')});line(145,77+371*u,815,77+371*u,Y)

```

### L12 · Projection on White Model

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xc5c6c2)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const buildings=[];loop(27,i=>buildings.push(cube(i%9-4,0,Math.floor(i/9)-1,.85,1,.82,0xe2e0db)));cube(0,-1,0,10,.1,4,0xbeb9a9);const laser=cube(0,1,0,.06,5,4,0x06aeff)
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(6*sin(s*.34),8,15);laser.position.x=-5+p*10;buildings.forEach((b,i)=>{const f=ease((laser.position.x-b.position.x+.63)/1.26);b.scale.y=.51+(1+rand(i)*3)*f;b.position.y=b.scale.y/2-1;b.material.color.set(f>.8?0x529acb:0xecece8)})}}
})

```

### L13 · Data Physicalization

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f2ecda');many(60,i=>{const x=i%10,y=Math.floor(i/10),h=phase(i*.051,i*.051+2);isobox(181+54*x+26*y,304+y*21-167*h,25,167*h,i%7?B:Y,G,I)});text(String(Math.round(60*phase(0,4)))+' MW',760,95,52,I)

```

### L14 · Exploded Teardown

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xdedde4)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const tray=slab(0,-1,0,6,.21,2.5,.17,0x515469),pcb=slab(0,0,0,5.9,.11,2.36,.12,0x278570),keys=[];const chip=cube(-1,0,0,.76,.24,.66,0x161929);loop(40,i=>keys.push(slab(i%10*.56-2.53,0,Math.floor(i/10)*.55-.85,.39,.19,.39,.05,i===0?0xff6021:0xefeadd)))
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(4*sin(p*2),8,11);let f=sin(p*pi)**2;tray.position.y=-.45-f*1.24;pcb.position.y=-.15;chip.position.y=.03;keys.forEach((m,i)=>m.position.y=.29+1.61*f)}}
})
text('285 mm  /  PCB   •   40 KEYS',960,922,41,'#162236')

```

### L15 · Microscope Story

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#071925');c.beginPath();c.arc(480,270,248,0,2*pi);c.clip();bg('#154650');many(29,(i,x,y)=>{const a=216+514*x+19*cos(time+i),b=540*y+12*sin(time+i);dot(a,b,36,'#67daba55');ring(a,b,36,'#a1e6b8');dot(a-8,b,11,G)});line(490,437,584,437,W,4);text('20 μm',537,470,18,W)

```

### L16 · Archive Light Table

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#262427');box(94,51,772,438,'#fff5cf',9);many(4,i=>photo(227+i*166,238+32*sin(time+i),134,206,-.04,()=>{box(-80,-121,166,230,I);portrait(0,0,.54,'#596067',W,N)}));text('ARCHIVE     /     1968',480,446,25,I,'Menlo')

```

### L17 · Crayon Picture Book

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fae9ba');house(494,397,1.36,Y,R,B);dot(204,146,64,Y);rays(204,146,108,R);tree(724,383,153,I,G);hatch('#ffe9bad1',.4,4);noise(8000,'#a6632855')

many(140,(i,x,y)=>{line(320+x*342,274+y*88,323+x*342,253+y*89,'#f5742880',3)});walker(147+431*u,442,1.08,B,Y);bird(162+593*u,95,1,I);hatch('#68431339',-.17,4)

```

### L18 · Watercolor Brush

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fcf6df');many(15,i=>ink(140+i*48,272+92*cos(i*.36),phase(i*.29,i*.29+1)*96,['#d7505d0c','#5186ac13','#39918e0e'][Math.floor(i/5)]));noise(4300)

```

### L19 · Chinese Ink Wash

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f8f1de');many(6,i=>hills(179+i*42,51+12*i,5.9*i+u*i*.18,'#1e353436'));box(0,401,960,139,'#eae8d7');boat(307+u*228,424,.6,I,W);many(3,i=>bird(171+u*499+i*39,119+i*21,.5,I));noise(1800)

```

### L2 · 1920s Newsreel

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#cabd9d');city(398,'#4e493d',W);car(202+543*u,416,.96,I);box(0,0,960,73,I);text('NEWSREEL   •   1926',480,49,31,W,'Georgia');noise(4000,'#1717115c');line(334+18*rand(frame),0,358,540,W)

```

### L20 · Impasto Oil Painting

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#252643');dot(619,227,129,'#f4a54e');many(2400,(i,x,y)=>local(960*x,540*y,sin(x*6+y+time*.6),()=>{const lit=Math.hypot(x-.65,y-.4)<.24;box(0,0,44,11,lit?i%2?Y:R:i%2?B:I);box(0,0,33,2,'#fdf9de66')}))

```

### L21 · One-line Drawing

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["pen"]}
```

```js
bg('#122e40')
const gold='#f0c48a'
stroke('M-20 376H111 Q104 330 149 329 C196 322 158 291 146 314 Q134 329 162 327 L189 357 L215 377 H267 L298 280 C250 222 344 226 298 280 L332 316 L363 282 L334 321 L298 293 L312 375 H432 L462 189 C386 103 536 104 462 189 L507 237 L549 196 L509 244 L460 201 L529 376 H663 L678 242 Q682 169 734 212 C697 163 784 162 735 218 L773 276 L808 276 L838 312 Q810 269 848 267 Q887 269 838 312 L862 373 L838 337 L820 374 H955',.055+u*1.12,gold,4)
for(let i=0;i<4;i++){
 c.globalAlpha=phase(i*1.4+.65,i*1.4+1.35)
 text(['01   @{t1}','02   @{t2}','03   @{t3}','04   @{t4}'][i],[153,304,480,737][i],421,15,gold)
}
c.globalAlpha=1
local(773+38*phase(4.8,5.6),269+9*phase(4.8,5.6),0.54-phase(4.8,5.6),()=>{c.globalAlpha=phase(4,4.4);box(-4,-48,8,75,'#ea724f',3)})

```

### L22 · Whiteboard Explainer

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#faf9f2');label('@{t1}',480,88,36,I);many(3,i=>{const x=271+i*209,y=i%2?185:326;dot(x,y,13,R);ring(x,y,i%2?129:209,B,3,0,phase(i,i+2)*2*pi)});dot(480,318,15*phase(4,5),G);kinetic('@{t2}',480,396,26,I,1.4)

```

### L23 · Urban Sketch · Pen & Wash

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f7eccd');ink(442,252,236,'#de914c0d');pen('M101 391H835M308 391V202L480 85L662 202V391M242 247L480 85L728 247M434 391V293H536V391',phase(0,5),I,3);tree(759,396,144,I,'#6e8d5b99');noise(3100)

```

### L24 · Shadow Puppetry

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#efb95b');for(const i of [0,1])local(292+i*361,291,i===0?.07:-.07,()=>{walker(0,92,1.92,I,I);flower(0,-31,27,7,Y,R,time);const a=sin(time*3+i);line(0,-41,99*(1-2*i),a*60,I,17);dot(99*(1-2*i),a*60,8,R);line(99*(1-2*i),a*60,134*(1-2*i),255,I)});noise()

```

### L25 · Ukiyo-e

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#efdfbb');path('M176 395L548 109L812 395Z',B);path('M471 168L548 109L627 196L547 169Z',W);many(6,i=>{hills(348+i*37,48,u*3+i*.81,i%2?I:B);ring(149+i*58,301+i*34,68,W,9,.4,4.88)});noise()

```

### L26 · Red Paper-cut

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ffedb4');local(480,266,0,()=>{c.scale(.02+.98*phase(0,4),1);ring(0,0,204,R,18);many(8,i=>local(0,0,i*pi/4,()=>{flower(0,-134,71,6,R,W,u);dot(0,-134,18,W)}));label('@{t1}',0,33,95,R)});noise()

```

### L27 · Paper-cut Lightbox

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#282f48');shade(400+152*u,240,353,'#ffd488');many(6,i=>{c.shadowColor='#140e26';c.shadowBlur=16;ring(480+i*7*sin(time),266,236-i*21,['#4a405b','#723f50','#a7544a','#d48143','#e89958','#ffe1a7'][i],25)});bird(480,263,2,I)

```

### L28 · Risograph Print

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f5ebca');c.globalCompositeOperation='multiply';dot(426+u*100,247,182,'#ef4c37');local(480,262,.43,()=>box(-247,-110,509,230,B));halftone('#30235b80');noise(3800)

```

### L29 · Halftone Dossier

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d2b788');page(462,260,644,410,-.076);photo(344,237,231,218,.07,()=>portrait(0,0,.71,I,W,N));body(524,129,192,21,I);halftone('#38182555');local(560,374,-.2,()=>{c.globalAlpha=phase(2,4);raised('@{t1} 29',0,0,29,W,R)})

```

### L3 · Live Countdown Split-screen

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);box(0,0,480,540,G);walker(92+231*u,418,1.9,Y,I);car(842-254*u,390,1.18,R);dot(480,266,96,I);ring(480,266,96,W,9,0,u*pi*2);text(String(6-Math.floor(time)%6),480,301,97,W)

```

### L30 · Woodcut Print

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f5d9a4');hills(257,75,u,I);dot(580,165,82,'#b93424');many(180,(i,x,y)=>path('M'+x*960+' '+(339+y*200)+'q42 -15 96 -8',W,1+2*x));hatch('#5b332552',.08,7);bird(156+u*452,145,1.4,I)

```

### L31 · Copperplate Engraving

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#efd9b9');portrait(479,243,1.39,'#594631','#dbb98a','#402f2a');hatch('#2a170fad',.8,4);hatch('#e8d6bca3',-.74,5);noise(5200);text('PLATE   XXXI',480,513,21,I,'Georgia')

many(81,i=>{const y=103+i*4.9,w=85+28*sin(i*.06)+63*phase(0,5)*(i>54?1:0);pen('M'+(479-w)+' '+y+'q'+w+' '+(14*sin(i*.21)+22)+' '+(w*2)+' 0',phase(i*.053,i*.053+.92),'#442613',1.4)});local(405+158*(time%1),123+58*time,.6,()=>{box(-6,-97,12,93,I);dot(0,0,6,Y)})

```

### L32 · Silkscreen Travel Poster

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#eecb89');dot(523,219,126,R);hills(318,106,.5+u,I);boat(297+u*89,399,.68,W,Y);box(0,426,960,114,B);text('PACIFIC',480,503,76,W);noise(5100)

```

### L33 · Swiss Motion Graphics

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#eae7de');grid(94,'#30343535');box(94,51,301,406,R);text('A',244,343,221,W);many(3,i=>text(['Swiss','Grid','1957'][i],619+63*(1-phase(i,i+2)),181+i*106,89,I))

```

### L34 · 60s Spy Title Sequence

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(I);many(14,i=>ring(485,270,15+i*28,i%2?R:W,14,time+i*.21,time+i*.21+3.9));walker(201+514*u,414,2.4,N,N)

```

### L35 · Art Deco

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#182725');many(8,i=>frameBox(143+i*15,42+i*12,674-i*30,456-i*24,Y,2));fan(480,390,41,227,Y,.18*sin(time));raised('DECO',480,301,62,Y,I)

```

### L36 · Blueprint

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#234e87');grid(27,'#f2faff33');many(3,i=>{pen('M253 354L253 185L477 86L716 185V354L477 459Z M253 185L477 282L716 185M477 282V459',phase(0,4),W,2)});wire('476 281L745 338H867',Y,2,phase(3,5));text('210 mm',795,319,21,W,'Menlo')

```

### L37 · Stained Glass

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);many(13,i=>local(480,270,i*2*pi/13,()=>{const d='M0 0Q-93 -133 0 -225Q93 -133 0 0';path(d,[B,R,G,Y][i%4]);path(d,I,8)}));shade(310+u*394,242,228,'#fff2cc');ring(480,270,229,Y,9)

```

### L38 · Pictogram Motion

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(B);local(446+119*u,302,.48,()=>{dot(0,-135,39,W);line(0,-74,0,47,W,49);for(const m of [-1,1]){line(0,-61,m*121,49*sin(time*6+m),W,28);line(0,37,m*95*cos(time*6),141,W,34)}})

```

### L39 · ASCII / CRT Terminal

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#031516');many(22,i=>{const r=Math.floor(Math.sqrt(121-(i-11)**2)*1.38);text('><+*'.repeat(8).slice(0,r*2),480,86+i*17,16,'#6cffa9','Menlo')});box(0,time*174%540,960,26,'#80ffae33');text('> SYSTEM AWAKE_',261,492,22,'#97ffb8','Menlo')

```

### L4 · Time-lapse Symphony

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad(B,Y));dot(130+740*u,391-317*sin(u*pi),67,W);city(427,I,Y);many(9,(i,x,y)=>box((x*1320+time*246)%1320-110,452+y*66,109,4,i%2?R:W));c.globalAlpha=phase(3,6);box(0,0,960,440,'#14204699')

```

### L40 · Data Storytelling

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);label('@{t1}',428,111,40,I);wire('161 407L301 357L411 371L604 224L827 167',G,7);text('+'+Math.round(132*u)+'%',671,399,84,R);grid(104,'#1a293218')

```

### L41 · Isometric Infographic

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d9e5ed');many(4,i=>{const f=phase(i,i+2);isobox(197+i*181,369-191*f,82,56+157*f,Y,G,B);text(String(Math.round(100*f))+'%',197+i*181,295-191*f,26,I)})

```

### L42 · Dark Tech Keynote

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#090e16');shade(355+u*294,247,233,'#1a5aba');local(480,262,-.3+.6*u,()=>{box(-97,-182,194,364,'#111722',28);frameBox(-86,-162,172,324,B);text('X',0,31,89,W)});kinetic('@{t1}',480,504,27,W)

```

### L43 · Living Screencast

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#cedae6');page(480,264,760,394,0);box(108,74,201,382,N,9);for(const [j,s] of ['@{t1}','@{t2}','@{t3}','@{t4}'].entries())label(s,205,145+j*71,24,W);label('@{t3}',464,147,34,I);label('@{t5} · @{t6}',506,202,24,B);many(3,i=>{ring(375,251+i*43,10,G,2);if(i<2||time>2)dot(375,251+i*43,6,G);label(['@{t7}','@{t8}','@{t9}'][i],460,257+i*43,19,I)});box(638,354,171,67,time<4?B:G,15);label(time<4?'@{t10}':'@{t11}',724,399,24,W);local(380+346*phase(2,4),332+68*phase(2,4),0,()=>path('M0 0L15 63L25 31L57 19Z',I))

```

### L44 · Sci-fi Hologram HUD

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);grid(37,'#32d9de38');dial(480,270,217,'#69eef7');orbit(480,270,153,7,B);box(0,540*u,960,21,'#4dfaff55');text('SCAN '+Math.round(u*100),177,109,25,W,'Menlo')

```

### L45 · 1930s Rubber Hose Cartoon

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d6cebc');local(224+429*u,261+18*sin(time*6),0,()=>{ring(87,0,45,I,16);box(-83,-72,166,142,I,44);for(const s of [-1,1]){dot(33*s,-20,16,W);path('M'+s*33+' -20l18 -9v18Z',I);path('M0 54q'+s*81+' 41 '+s*99*sin(time*7)+' 114',I,17)};ring(0,11,22,W,7,0,pi)});noise()

```

### L46 · 80s Cel Anime

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#5d5286','#fcab75'));city(404,I,P);portrait(395,261,1.4,B,'#ffd0ae',N);many(43,(i,x,y)=>line(x*960-u*134,y*540,x*960-u*134+110,y*540,'#fbdbaa77'));noise()

local(395,261,.044*sin(time),()=>{c.save();c.beginPath();c.roundRect(-91,-152.6,182,222.6,81.2);c.clip();path('M3 -99L91 -73L89 21L34 64L-6 32Z','#ba776e');c.restore();path('M-19 15Q0 30 24 12',N,4);path('M-104 -115L59 -163L122 -83L38 -107L-14 -57L-11 -100L-101 -46Z',N);path('M-61 -117L29 -142L-33 -104L25 -121','#8885ae',6);for(const s of [-1,1]){path('M'+s*51+' -36l28 -9',I,6);dot(s*41+8*sin(time*3),-26,9,B)}});many(9,i=>line(900-((u*1800+i*131)%1090),124+i*51,1123-((u*1800+i*131)%1090),124+i*51,'#fff2cf77',4))

```

### L47 · Sci-Fi Sitcom Toon

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#715aaa');screen(351,56,252,414,N);many(9,i=>ring(476,244,112+sin(time*3+i)*27,G,7));walker(208+513*u,409,1.61,Y,W);raised('@{t1}',718,137,28,I,W)

```

### L48 · Mid-century Cartoon

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#efdaa5');local(460,258,-.08,()=>{box(-335,-151,660,297,G,27);walker(-204+353*phase(0,4),101,1.77,I,P);burst(191,-39,13,18,74,Y,5,time);line(184,49,184,126,I,5);dot(182,45,21,time<3?I:Y)});noise()

```

### L49 · 16-bit Pixel RPG

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#202145');grid(32,'#66b89244');many(7,i=>pixel(161+i*106,157,7,G,Y));pixel(152+u*661,319,11,W,R);raised('LV. 16     HP  80',473,466,26,W,B)

```

### L5 · Visual Investigation

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#463c31');page(276,267,278,399,-.09);body(191,137,165,22,I);photo(664,255,293,237,.08,()=>portrait(0,0,.76,G,Y,I));wire('213 326L319 203L584 290L702 230',R,5);ring(322,195,38,R,4);label('07',712,435,44,W)

```

### L50 · HD-2D

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#754b9f','#eb9863'));hills(315,60,u*.17,I);isobox(480,376,225,62,G,B,N);pixel(337+u*244,297+17*cos(time*4),11,W,Y);shade(531,158,171,'#ffc250')

```

### L51 · Microgame Frenzy

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(I);const n=Math.floor(time*1.5);raised(['@{t1}','@{t2}','@{t3}'][n%3],480,105,41,I,Y);dot(480+219*sin(time*4),147+263*(time%1),26,R);box(397+219*sin(time*4),446,166,23,W)

```

### L52 · Game Show Flat

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fff2bd');many(13,i=>dot(70+i*70,262+162*sin(i+time*4),31,[B,P,Y][i%3]));local(480,260,.06*cos(time*7),()=>raised('@{t1}',0,27,86,W,R))

```

### L53 · 1920s Silent Film

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#191819');frameBox(66,56,828,428,W);frameBox(77,65,806,410,W);if(time<3)walker(236+u*733,392,2.2,W,W);else text('One more step…',480,283+rand(frame)*4,68,W,'Georgia');noise(2500)

```

### L54 · Liminal Found Footage

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#9b8a3e');many(13,i=>{const s=((u+i/13)%1)**3;frameBox(480-652*s,270-429*s,1304*s,858*s,'#63572e',11*s);box(480-200*s,270-393*s,400*s,23*s,'#fff4ae')});noise()

```

### L55 · Brick Toy

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xb2e6fa)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const parts=[];loop(6,i=>{parts.push(cube(0,0,0,1.57,1,1.1,i%2?0xffffff:0xd64529))});parts.push(mesh(new T.ConeGeometry(1.16,1.67,8),0xcd391a,0,0,0));const wings=[-1,1].map(m=>cube(1.04*m,-1,0,.56,2,1,0x174266));const windowPane=mesh(new T.CylinderGeometry(.43,.43,.29,14),0x217aca,0,0,.55);windowPane.rotation.x=pi/2
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(5,3,15);parts.forEach((m,i)=>m.position.y=-3+i+(i===6?.3:0)+10*(1-ease((s-i*.45)/1.07)));windowPane.position.y=parts[4].position.y;wings.forEach(m=>m.position.y=-2+9*(1-ease(s/2)));group.position.y=6*ease((s-4.4)/2)}}
})

```

### L56 · Paper Pop-up Book

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e0b990');page(480,303,748,279,.02);line(480,154,480,452,I);local(493,293,0,()=>{c.scale(1,.01+phase(.4,4));house(0,0,1.21,Y,R);tree(-194,0,161,I,G);tree(184,0,135,I,G)})

```

### L57 · Tilt-Shift Miniature

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#7b926d');box(0,192,960,136,'#777574');many(11,i=>box(i*91,258,51,3,Y));car(77+811*u,293,.48,R);const blur=document.createElement('canvas');blur.width=240;blur.height=135;const b=blur.getContext('2d');many(8,i=>{b.fillStyle=W;b.fillRect(i*33,14,22,21);b.fillStyle=R;b.beginPath();b.moveTo(i*33-3,14);b.lineTo(i*33+11,1);b.lineTo(i*33+25,14);b.fill();b.fillStyle=G;b.beginPath();b.arc(i*33,116,18,0,pi*2);b.fill()});c.filter='blur(6px)';c.drawImage(blur,0,0,960,540)

```

### L58 · Low-poly Isometric Island

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0x9ed5f5)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const sea=cube(0,-1.43,0,70,.15,70,0x439cc5);const blocks=[];loop(23,i=>{const a=i*2.4,r=Math.sqrt(i)*.72;blocks.push(mesh(new T.CylinderGeometry(.97,.92,2,6),i%3?0x559951:0x93bb53,r*cos(a),0,r*sin(a)))});const peaks=[];loop(6,i=>peaks.push(mesh(new T.ConeGeometry(1,1.65+rand(i),5),0x256344,1.72*sin(i),0,1.72*cos(i))))
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(10*cos(s*.33),8,10*sin(s*.33));blocks.forEach((m,i)=>m.position.y=-2.61+2.2*ease((s-.139*i)/1.33));peaks.forEach((m,i)=>m.position.y=-3+4.12*ease((s-2.7-i*.35)/1.04))}}
})
text('♪  '+(1+Math.floor(time*2)),1597,187,64,'#fff')

```

### L59 · Glass Product Render

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xe5e8fa)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
slab(0,-1.1,0,4.9,.86,2.66,.75,0x7589a3,{roughness:.08});const lid=slab(0,0,0,4.9,.39,2.66,.75,0x759ac3,{opacity:.71,transparent:true});const buds=[];for(const m of [-1,1]){let g=new T.Group();group.add(g);g.position.x=m*1.14;g.add(mesh(new T.SphereGeometry(.59,40,24),0xfafafa,0,.4,0));g.add(cube(m*.39,-.29,0,.35,1.46,.4,0xffffff));g.add(mesh(new T.SphereGeometry(.29,30,16),0x172635,-.12,.44,.41));buds.push(g)}
return {scene,camera,update(t){const s=t*params.speed,p=s/6;const f=ease(s/2.4);eye(3*cos(s*.45),5-3*p,11-p*4);lid.rotation.x=-1.48*f;lid.position.set(0,-.1+1.43*f,-1.48*f);buds.forEach((g,i)=>{g.position.y=-1.14+2.29*ease((s-1.63)/2);g.rotation.y=(i-.5)*sin(s)})}}
})

```

### L6 · Constructivist Montage

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e5d8be');local(490,261,-.46,()=>{box(-669,-34,1360,176,I);path('M-390 -134L31 10L-378 212Z',R);kinetic('@{t1}',87,76,57,W,.41)});dot(775,357,94+28*sin(time),R)

```

### L7 · Sports Telestrator

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#29634a');frameBox(76,45,810,450,W);line(480,45,480,495,W);ring(480,270,73,W);many(12,(i,x,y)=>dot(160+x*628+25*sin(time+i),87+y*337,13,i%2?Y:W));wire('175 371L394 215L625 314L811 222',Y,5);path('M775 217L811 222L789 258',Y,6)

```

### L8 · Broadcast News Package

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#142352');grid(44,'#6893fa40');local(483,240,u,()=>{dot(0,0,174,B);many(9,i=>{c.save();c.scale(.11+i*.1,1);ring(0,0,174,W,1);c.restore()})});box(0,393,960,96,I);raised('@{t1}',167,456,35,W,R);kinetic('@{t2}',502,454,47,W)

```

### L9 · Satellite Briefing

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#123039');many(27,(i,a,b)=>ink(146+604*a,127+311*b,61,'#98a9770c'));grid(45,'#c6eef02d');wire('166 297Q363 114 486 248T790 211',Y,5);ring(481,240,48+17*sin(time*3),W);raised('@{t1} 09',746,102,23,I,W)

path('M53 43L238 109L412 51L477 92L301 185L204 130L56 200Z','#6d886c');path('M96 134Q328 72 361 232T581 345L731 361Q766 355 810 239','#5caacf',12);for(const [x,y,s] of [[166,297,'@{t2}'],[486,248,'@{t3}'],[790,211,'@{t4}']]){dot(x,y,9,W);label(s,x,y-28,23,W)};noise(2500)

```

### M1 · Whiteboard explanation

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["stroke"]}
```

```js
bg('#fffdf8')
const ink='#273d45'
text('@{t1}',480,87,32,ink)
c.globalAlpha=phase(2.8,4.4)
path('M240 260Q175 214 247 186Q263 104 354 152Q418 128 432 198Q491 226 442 260Z','#bce6f2')
path('M430 386L610 202L791 386Z','#abe0bf')
c.globalAlpha=1
stroke('M240 260Q175 214 247 186Q263 104 354 152Q418 128 432 198Q491 226 442 260Z',time/1.6,ink,4,true)
stroke('M110 386H430L610 202L791 386H857 M555 258L608 276L641 238',(time-1.6)/1.65,ink,4,true)
for(let i=0;i<12;i++)if(time>3+i*.08){const x=249+i*15,y=275+(time*88+i*37)%88;path('M'+x+' '+y+'l-7 14','#478acb',4)}
stroke('M722 310 Q835 110 469 155 L499 133 M469 155L501 176',(time-4)/1.8,'#df7442',5,true)

```

### M10 · Making an abstraction visible

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#110e2e');many(69,(i,a,b)=>{const r=10+phase(0,5)*318*a;ring(480+r*cos(i+u),270+r*.65*sin(i+u),34+b*51,'#caabff57')});dot(480,270,12+sin(time*3)*6,W)

```

### M11 · Life cycle

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);orbit(480,270,194,4,G);const f=sin(u*pi);walker(480,361,.62+1.16*f,B,Y);if(time>4){line(523,296,528,361,I,6);dot(480,361-(.62+1.16*f)*119,13,'#ccc')}label(['@{t1}','@{t2}','@{t3}','@{t4}'][Math.floor(time/1.5)%4],480,425,26,I)

```

### M12 · Paper shadows

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#ffc779','#cb6c31'));house(695,394,1.51,I,N,Y);walker(102+407*u,397,1.35,N,N);walker(178+407*u,397,.81,N,N);box(0,397,960,144,I)

```

### M13 · Drawn first-person stop motion

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fff0ce');const f=Math.floor(time*10)/10;local(480,284-69*ease(f/5),0,()=>{const z=.81+.41*ease(f/5);c.scale(z,z);line(0,-50,0,164,G,8);flower(0,-62,98,8,P,Y,.07*cos(f*6));for(const m of [-1,1])local(66*m,156,.34*m,()=>{box(-43,-41,86,291,'#df935e',26);many(4,i=>{box(-45+i*22,-89+i*4,22,95,'#edb786',11);line(-39+i*22,-36,-26+i*22,-36,I,1)});box(-47-32*m,-11,92,31,'#e2a571',15)})});noise(5900,'#4f352329')

```

### M14 · Pixel parallax track

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#302555');city(381,'#7659a0',P,-110*u);many(30,i=>box((i*55+1800-time*191)%1650,400,49,53,B));pixel(447,351-71*Math.abs(sin(time*3)),12,W,R)

```

### M15 · Slit scan

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);many(121,i=>{const x=i*6.5+82,j=phase(1,4),h=Math.sqrt(Math.max(0,1-((x-468)/385)**2))*94;const y=265+sin(time*3-i*.051)*96*j;box(x,y-h,6,2*h,R)});dot(114+u*720,265+sin(time*3-u*6)*92,58,Y);ring(114+u*720,265+sin(time*3-u*6)*92,58,W,4)

```

### M16 · Magnetic flip dots

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#172922');many(210,i=>{const x=i%21,y=Math.floor(i/21);local(118+x*36,112+y*36,0,()=>{const f=phase((x+y)*.17,(x+y)*.17+.45);c.scale(cos(f*pi),1);const on=(x-10)**2+(y-5)**2<23&&((x-10)**2+(y-5)**2>14||y===4&&Math.abs(x-10)===2||y===7&&Math.abs(x-10)<2);dot(0,0,15,f>.5&&on?Y:'#506457')})})

```

### M17 · Caustic refraction

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#529595');page(479,263,664,367,-.09);body(290,192,287,12,'#817456');c.globalCompositeOperation='screen';many(56,i=>{c.beginPath();many(121,j=>c.lineTo(j*9+82*sin(i*.43+j*.029+time),i*11+48*sin(j*.12+time+i*.19)));c.strokeStyle='#85edef98';c.lineWidth=3+2*sin(i+time);c.stroke()})

```

### M18 · Mathematical intuition

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);grid(47,'#47769a66');line(83,390,880,390,W);line(480,46,480,495,W);wire('202 70Q480 710 758 70',Y,4,phase(0,3));const x=(u-.5)*523;local(480+x,390-x*x*.00414,Math.atan(-x*.00828),()=>line(-113,0,113,0,R,4));text('f(x) = x²',710,451,38,W)

```

### M19 · Science for beginners

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(I);label('@{t1}',480,89,35,W);dot(222,287,71,Y);rays(222,287,137,Y);local(608,281,time*.43,()=>{dot(0,0,127,B);many(7,i=>dot(69*sin(i*6),82*cos(i),30,G))});ring(607,281,65,'#112342bb',128,-pi/2,pi/2)

```

### M2 · Handwritten notes

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#efe0bf');page(482,270,617,441,-.03);many(10,i=>line(208,130+i*32,765,130+i*32,'#9cbcc6'));kinetic('@{t1}',480,172,53,I);wire('279 297Q419 222 476 303T683 284',R,4);noise()

```

### M20 · Historical timeline

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e3d7b7');line(86,262,877,262,I,4);many(5,i=>{const x=133+i*174;dot(x,262,15*phase(i,i+1),R);c.globalAlpha=phase(i,i+1);text(String(1900+i*25),x,i%2?352:207,34,I,'Georgia')});c.globalAlpha=1;dot(86+790*u,262,8,I);noise()

```

### M21 · Mechanical cutaway

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);gear(343,267,149,21,B,time);gear(594,267,104,15,R,-1.4*time);gear(733,154,77,11,I,time*1.91);kinetic('@{t1}',480,485,28,I)

```

### M22 · Recipe steps

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#efe7d2');for(let i=0;i<2;i++){const x=191+i*225;dot(x,139,55,i?B:'#60412f');label(i?'@{t1} 200 @{t2}':'@{t3} 15 @{t2}',x,246,22,I);const f=phase(.4+i*1.8,2.2+i*1.8);many(21,j=>dot(x+(700-x)*f,130+216*f+16*sin(j),4,i?B:I))}ring(801,329,43,I,12);box(600,221,190,192,I,24);const h=149*phase(1,4);box(613,399-h,164,h,'#ab7649',17);c.globalAlpha=phase(4,5);label('@{t4}',692,470,27,I)

```

### M23 · Five-act explanation

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#1f2853');many(5,i=>{const f=phase(i,i+.89);box(91+i*160,430-260*f,131,260*f,i%2?P:Y,13);c.globalAlpha=f;label(['@{t1}','@{t2}','@{t3}','@{t4}','@{t5}'][i],156+i*160,312,31,I)});c.globalAlpha=1;kinetic('@{t6}',480,116,42,W)

```

### M24 · Four-part launch

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);const n=Math.floor(time/1.5)%4;burst(480,218,16+n*3,52,96,[R,P,B,Y][n],10,time);text(n===3?'C':String(n+1),480,241,67,W);label(['@{t1}','@{t2}','@{t3}','Cutroom'][n],480,431,50,W)

```

### M25 · Lyrics on the beat

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
const words='@{t1}',index=Math.min(5,Math.floor(time)),offset=time-index
const dark='#15142c',light='#f9e2bd',pink='#f66452'
bg([dark,pink,light][Math.floor(index/2)])
const color=index<4?light:dark
for(let i=0;i<25;i++){
 const a=i*pi*2/25+time*.13,r=158+18*sin(i+time*5)
 local(480+cos(a)*r,270+sin(a)*r,a,()=>box(0,0,10+48*(1-ease(offset)),4,color,2))
}
for(let i=index-index%2;i<=index;i++){
 const p=clamp((time-i)*3.8)
 local(410+i%2*140,310+54*(1-p),0,()=>{
 c.globalAlpha=p
 text(words[i],0,0,127+20*sin(p*pi),color,'PingFang SC',800)
 })
}

```

### M26 · Rhythm slices

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#1c1939');many(16,i=>{const y=270+148*sin(i*.6)*(1-phase(Math.floor(time*2)/2,Math.floor(time*2)/2+.46));box(143+i*43,y-96,38,192,i%2?P:Y)})

```

### M27 · Dialogue-free sound story

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#362940');box(265,41,430,498,'#603b35');const o=phase(3.7,5.3);box(294,65,372,475,'#ffde91');box(294,65,372*(1-o),475,'#986344');dot(312+271*(1-o),272,18,Y);for(const j of [.36,.82,1.32,2.1,2.47])if(time>j&&time<j+.48)ring(539,235,(time-j)*150,W,5);c.globalAlpha=o;flower(480,271,91,9,P,R,time)

```

### M28 · Symmetrical warm interiors

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#dba176');for(const x of [198,762]){box(x-99,74,198,342,'#9c533d');box(x-82,91,164,300,'#f0ba86');flower(x,229,55,7,Y,W,u)}screen(413,144,134,273,'#68352e');box(0,416,960,127,'#944531');beam(480,0,274,540,'#ffe69759',.04*sin(time))

```

### M29 · Sky at sunset with a line of text

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xfbb978)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
mesh(new T.SphereGeometry(2,48,24),0xffe989,0,1,-12,{emissive:0xee8923});loop(17,i=>mesh(new T.ConeGeometry(4,rand(i)*6+1,6),0x675677,rand(i+2)*18-9,-2,rand(i+4)*8-10));cube(0,-2,1,34,.1,34,0x924f43)
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(2*sin(s*.5),1,8-s*.65,0,.4,-8)}}
})
text('@{t1}',960,854,47,'#fff4de')

```

### M3 · Typographic architecture

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);many(5,i=>{const y=423-i*79;local(478,y-(1-phase(i,i+1))*445,0,()=>text(['DESIGN','IDEAS','BUILD','MAKE','GO'][i],0,0,88,i%2?R:I))})

```

### M30 · East Asian landscape poetry

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#eee7d8');dot(679,161,79,R);hills(372,87,u,'#8e9989');boat(343+116*u,404,.54,I,W);bird(392+u*130,154,.75,I);text('@{t1}',188,215,78,I,'Songti SC')

box(0,383,960,158,'#8ba99e');wave(417,3,'#f4f1d088');boat(343+116*u,404,.54,I,W)

```

### M31 · Clay stop-motion music video

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ffd2af');const f=Math.floor(time*9);local(480,301-62*Math.abs(sin(f*.38)),0,()=>{c.scale(1+.1*cos(f),1-.1*cos(f));shade(0,22,175,'#9c4639');dot(0,0,126,'#d5604f');shade(-42,-54,113,'#ffb877');for(const m of [-1,1]){dot(m*48,-10,23,W);dot(m*48+6*sin(f),-10,11,I)}ring(0,47,22,I,5,0,pi)});noise(2000,'#70392327')

```

### M32 · Vertical first-person montage

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(I);c.save();c.beginPath();c.rect(340,10,280,516);c.clip();bg(time<2?B:time<4?P:G);path('M480 140L182 550H760Z',N);many(9,i=>{const f=((i/9+time*.91)%1)**2;box(480-f*5,147+399*f,10*f,44*f,W);for(const s of [-1,1])box(480+s*315*f,143+237*f,30*f,146*f,Y)});label(time<2?'@{t1}':time<4?'@{t2}':'@{t3}',480,99,29,W);c.restore()

```

### M33 · From a point to the cosmos

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#0e132a');many(410,(i,a,b)=>dot(a*960,b*540,(.2+rand(i+2)*1.7)*u,W));const r=448*Math.exp(-4*u);dot(480,270,r,B);orbit(480,270,r*1.5,3,Y)

```

### M34 · News roundup

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ecefe9');box(0,0,960,100,R);text('NEWS  /  24',240,70,51,W);many(3,i=>{const x=551-396*phase(i,i+1.35);label(['@{t1}','@{t2}','@{t3}'][i],x,204+i*99,42,I);line(60,239+i*99,883,239+i*99,I)})

```

### M35 · Temporal offsets

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ddd4c2');many(10,i=>{c.globalAlpha=.15+.08*i;walker(208+514*u-i*44*(1-phase(2,5)),395,1.91,B,I)});c.globalAlpha=1

```

### M36 · Breaking the frame

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ebc2bb');frameBox(251,96,458,348,I,15);const x=418+314*phase(1,5);dot(x+9,267+15,99,'#00000038');dot(x,267,99,R);burst(707,270,16,112,84*phase(2,4),W,5)

```

### M37 · Logo assembly

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(I);many(9,i=>local(480,270,i*.6,()=>{const f=phase(i*.38,i*.38+2);box(72+331*(1-f),-11,83,28,i<6?W:Y,11)}));c.globalAlpha=phase(3,5);text('ORBIT',480,478,49,W)

```

### M38 · Continuous transformation

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);const f=phase(0,2)-phase(4,6);box(275+153*f,215,410-306*f,110,B,55);if(time<2)dot(330+150*f,270,37,W);else if(time<4)ring(480,270,30,W,7,time*4,time*4+4);else path('M464 244L504 270L464 296Z',W);local(490,312+22*cos(time*pi),0,()=>path('M0 0L10 67L25 34L59 29Z',I))

```

### M39 · Passing a projection

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#172538');many(3,i=>local(174+i*299,267,(i-1)*.31,()=>{box(-119,-145,238,290,'#29475a',12);c.save();c.clip(new Path2D('M-119 -145h238v290h-238Z'));dot(835*u-i*299-80,46*sin(time),82,Y);c.restore()}))

```

### M3D1 · Interlocking mechanical desk

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xefe8d6)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
slab(0,-.6,0,7,.22,4,.23,0x303034);const gears=[-1,1].map((sign,j)=>{const g=new T.Group();group.add(g);g.position.x=sign*1.38;function add(geo,x,z,a){const m=mesh(geo,j?0xe35a25:0xbdbdbd,x,0,z,{metalness:.57});m.rotation.y=-a;g.add(m)}add(new T.CylinderGeometry(1.24,1.24,.5,64),0,0,0);loop(16,i=>{const a=i*pi/8;add(new T.BoxGeometry(.32,.48,.228),1.34*cos(a),1.34*sin(a),a)});mesh(new T.CylinderGeometry(.35,.35,.66,32),0x17171a,g.position.x,0,0);return g})
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(2*sin(s*.5),7,6);gears[0].rotation.y=s*.5;gears[1].rotation.y=-s*.5+pi/16}}
})

```

### M3D2 · Continuous PBR corridor flight

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"],"project":true}
```

```js
scene.background=new T.Color(0x071422)
scene.fog=new T.FogExp2(0x132439,.046)
for(let i=0;i<17;i++){
 const z=-3.4*i
 for(const sign of [-1,1]){
 mesh(new T.BoxGeometry(.42,6,.5),0x172c44,sign*4,0,z,{metalness:.68})
 mesh(new T.BoxGeometry(8.4,.4,.5),0x213a58,0,sign*3,z)
 mesh(new T.BoxGeometry(.05,5.65,.08),0xffffff,sign*3.74,0,z,{emissive:i%4===0?0xff5200:0x7ecbff})
 mesh(new T.BoxGeometry(.1,.1,3.4),0xd4e9fd,sign*2.6,-2.7,z-1.7,{emissive:0x92dfff})
 }
}
mesh(new T.BoxGeometry(10,.15,62),0x1b2739,0,-2.92,-25,{metalness:.58})
mesh(new T.TorusGeometry(1.85,.13,16,64),0xff5300,0,0,-53,{emissive:0xff4400})
const exhibits=[new T.IcosahedronGeometry(.82),new T.TorusKnotGeometry(.5,.17,72,12),new T.OctahedronGeometry(.9)].map((g,i)=>{
 const x=i===1?2.2:-2.2,z=-12-i*15
 mesh(new T.CylinderGeometry(.94,1,2.25,36),0x293b50,x,-1.7,z)
 return mesh(g,0xe8ae6a,x,.35,z,{metalness:.6,roughness:.21})
})
return {scene,camera,update(t){
 exhibits.forEach(m=>m.rotation.y=t*params.speed)
 const s=Math.min(6.5,t*params.speed)
 camera.position.set(1.2*sin(s),.45*cos(s*1.7),5-s*8.2)
 camera.lookAt(0,0,camera.position.z-10);camera.rotateZ(.1*sin(s*1.6))
}}
})

for(let i=0;i<3;i++){
 const sign=i===1?-1:1
 const pt=view.project(-2.2*sign,.35,-12-i*15)
 if(!pt.visible||pt.x<45||pt.x>1875)continue
 c.globalAlpha=clamp(Math.min(pt.x-45,1875-pt.x)/180)
 const x=pt.x+sign*190,y=pt.y-145
 path('M'+pt.x+' '+pt.y+'L'+x+' '+y,'#fff',3)
 dot(pt.x,pt.y,7,'#ffd19b')
 box(x-102,y-30,204,60,'#101929ee',10)
 text(['01 @{t1}','02 @{t2}','03 @{t3}'][i],x,y+10,30,'#fff')
}

```

### M3D3 · Isometric teardown and phone rotation

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xdddedb)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const layers=[0x41464f,0x1b6b57,0xcccdcf,0x142237].map(col=>slab(0,0,0,2.55,.14,5,.29,col));const lens=mesh(new T.CylinderGeometry(.29,.29,.3,32),0x6680a8,-.7,0,-1.87)
return {scene,camera,update(t){const s=t*params.speed,p=s/6;group.rotation.y=s*.54;eye(5,8,9);layers.forEach((m,i)=>m.position.y=(i-1.5)*(.25+1.17*sin(p*pi)**2));lens.position.y=layers[3].position.y+.32}}
})

```

### M4 · A recurring element

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(time<2?N:time<4?W:B);const x=159+642*u,y=264+72*sin(time*pi);if(time<2)burst(x,y,17,39,32,Y);else if(time<4)line(x,y,x,436,G,7);else{line(107,374,861,374,W);ring(x,y,40,W)}dot(x,y,32,R)

```

### M40 · Reverse section cut

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(I);many(14,i=>{const f=phase(i*.35,i*.35+.72);if(f>0)isobox(480,381-21*i,(i%3===1?80:145)*f,16,i%3?B:R,G,Y)});line(232,420-328*u,721,420-328*u,R,4)

```

### M5 · One continuous take

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#c1dfed');city(434,B,Y);local(481,271,0,()=>{const f=1+9*phase(0,4);c.scale(f,f);box(-101,-133,202,311,I);box(-57,-39,114,78,W);dot(0,0,16,R);flower(0,0,26*phase(3,5.8),8,P,Y,u)})

```

### M6 · Minimal product launch

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#f5f6f8','#bbc3ce'));local(480,257,-.18+.36*u,()=>{box(-97,-178,194,354,'#747783',32);screen(-82,-162,164,322,N);shade(4,19,104,'#657bed');text('Air',0,11,43,W)});kinetic('@{t1}',480,498,23,I)

```

### M7 · Sparse beat cuts

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(I);const a=Math.floor(time*3);local(480,270,a*pi/4,()=>{box(-130,-130,260,260,a%2?Y:R);dot(75*sin(time*3),0,61,I)})

```

### M8 · Spoken word captions

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#152443');portrait(480,237,1.12,R,W,I);box(134,416,692,77,'#090a16',15);kinetic('@{t1}',480,471,46,Y,.62)

```

### M9 · From disorder to clarity

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#172234');many(77,(i,a,b)=>{const v=phase(1,4.8);dot(a*930*(1-v)+(124+i%11*71)*v,b*519*(1-v)+(81+Math.floor(i/11)*62)*v,9+3*sin(time+i),i%2?P:Y)})

```

### O1 · Wings

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xebd5af)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const plane=new T.Group();group.add(plane);[cube(0,0,0,.59,.55,4,0x72523c),cube(0,.69,0,6,.11,1.14,0x4d3c2b),cube(0,-.26,0,6,.11,1.14,0x674938),cube(0,.14,-1.68,2,.13,.63,0x3d2b1d),...[-2,2].map(x=>cube(x,.18,0,.07,.95,.08,0x2f2217))].forEach(m=>plane.add(m));loop(44,i=>mesh(new T.SphereGeometry(1.4),0xfff4db,rand(i)*26-13,-4,rand(i+27)*28-14))

return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(1.6+.14*sin(11*s),1.3+.25*cos(s*4),3.5+6*p,-1,0,-3);plane.rotation.z=.37*sin(s*2);plane.position.y=.36*sin(s)}}
})
c.fillStyle='#1609014a';c.fillRect(0,0,1920,1080);for(let i=0;i<2100;i++)box(rand(i+frame)*1920,rand(i*21)*1080,4,3,'#fff4be44');box(413+24*sin(time*12),0,2,1080,'#fff8bf95')

```

### O10 · The Life of Emile Zola

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e3d4b5');text('LE JOURNAL',480,112,92,I,'Georgia');line(84,133,876,133,I,7);many(4,i=>body(79+i*211,156,180,28,I));page(476,294,299,257,-.08);portrait(470,281,.71,I,W,N);hatch('#37281031',.79,4);wire('319 433L642 392',R,6);noise()

```

### O11 · You Can't Take It with You

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f6dba6');dot(572,178,126,'#d95133');hills(295,79,.88,'#34766f');house(315,363,1.3,'#c75f34',I);bird(111+693*u,127,1.2,I);box(0,398,960,144,I);text('OPEN COUNTRY',480,491,74,W);noise(6100)

```

### O12 · Gone with the Wind

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#a42e18','#ffc759'));dot(637,219,94,Y);hills(308,112,u,'#632a34');tree(265,407,183,I,I);many(2850,(i,x,y)=>local(x*960,y*540,.58+.2*cos(i+time),()=>box(0,0,7+27*x,4,i%2?'#ffa84455':'#47172a4c')));noise()

```

### O13 · Rebecca

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#1c1a1c','#9b9994'));dot(700,124,79,'#e5e3dd');house(342,306,1.2,'#534f4c',N,'#efede2');many(19,i=>shade(55*i+66*sin(u+i),367+33*cos(i),135,'#cccccc45'));hatch('#221e202e',.68,3);noise(5600)

```

### O14 · How Green Was My Valley

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e2c450');hills(213,94,.3,'#476942');hills(278,93,.87,'#193332');tower(602,346,206,38,I,Y);hills(382,71,1+u,G);walker(111+u*272,431,1,I,I);noise(5500,'#1b261847')

```

### O15 · Mrs. Miniver

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e9ddbe');house(532,413,1.57,'#abb8b2','#953b2c');tree(200,419,131,I,'#374e42');bird(276+381*u,113,1.4,'#46647a');raised('HOME',492,479,41,W,G);halftone('#412d211a')

hatch('#14221a40',.63,4);local(481,121-170*(1-phase(0,2)),0,()=>raised('BUILD TOGETHER',0,0,43,W,'#933723'));many(5,i=>line(351+i*68,349,254+i*68,416,'#17261e43',17))

```

### O16 · Casablanca

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#141415','#777'));portrait(369,266,1.48,'#212121','#ccc','#151515');beam(878,0,179,702,'#ffffff36',.64+.06*sin(time));many(6,i=>local(490,21+i*91,-.43,()=>box(-690,0,1380,31,'#08080866')));noise(2500)

```

### O17 · Going My Way

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#0e1424');many(12,i=>local(480,259,i*pi/6,()=>{path('M0 0L-51 -173L0 -246L51 -173Z',[B,R,G][i%3]);path('M0 0L-51 -173L0 -246L51 -173Z',N,9)}));flower(480,259,112,8,Y,B,u);shade(292+u*365,179,186,'#ffebaa');noise()

```

### O18 · The Lost Weekend

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#efe3cd');many(28,j=>many(66,i=>{const x=i-33,y=j-14,r=(x/18)**2+(y/12)**2;if(j*66+i<frame*15&&r<1){const f=clamp(.55+.43*(x/18*cos(time)+Math.sqrt(1-r)*sin(time)));text('@#%Oo+=:.'[Math.floor(f*8)],74+i*12,57+j*16,15,I,'Menlo')}}));noise()

```

### O19 · The Best Years of Our Lives

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#928575');page(480,271,836,460,.01);city(331,I,'#ddd');line(480,41,480,501,'#44362e72',11);body(112,381,303,8,I);body(539,381,307,8,I);halftone('#23191955');local(293,241,-.09,()=>raised('1946',0,0,61,W,I))

```

### O2 · The Broadway Melody

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#191821');fan(480,410,53,376,Y,.12*sin(time));steps(96,511,768,6,Y);box(472,241,16,175,W);box(417,104,126,202,'#ddd5c3',62);many(8,i=>box(438,132+i*19,84,9,I,5));text('RADIO',480,476,47,I,'Georgia')

```

### O20 · Gentleman's Agreement

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#eadfc9');grid(59,'#72635529');many(8,i=>local(480,288,.003*i,()=>{c.globalAlpha=.15;portrait(0,0,1.25,'#695a4c','#cbbda9','#493b34')}));c.globalAlpha=phase(0,4);hatch('#29231956',.62,4);hatch('#6c594533',-.64,7);noise(5000)

c.save();c.translate(480,288);c.rotate(.044*sin(time));c.scale(1.25,1.25);c.beginPath();c.roundRect(-65,-109,130,159,58);c.clip();c.scale(1/1.25,1/1.25);c.rotate(-.044*sin(time));c.translate(-480,-288);many(120,i=>{const y=105+i*2.8,w=55+24*sin(i*.04)+66*phase(2,4)*(i>78?1:0);pen('M'+(481-w)+' '+y+'q'+w+' '+(36*cos(i*.043))+' '+w*1.7+' 1',phase(i*.029,i*.029+1.7),'#322313bb',1.2)});shade(424,258,128,'#2c211a66');c.restore()

```

### O21 · Hamlet

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0x41464a)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
scene.fog=new T.Fog(0xc1c3c6,7,27);loop(22,i=>{const x=i%2?3:-3;cube(x,0,-Math.floor(i/2)*2,2,3,2,0x474849);cube(x,2,-Math.floor(i/2)*2,2,1,1,0x898b8c)});cube(0,-1,-9,6,.3,26,0x646667);mesh(new T.CylinderGeometry(2,2,7,14),0x676768,0,1,-20)
scene.fog=new T.FogExp2(0xc8cbd1,.084);loop(260,i=>{cube((i%2?1:-1)*2,rand(i)*2.4-1,-rand(i+72)*20,.13,.25,.73,i%2?0x333538:0x626466)});loop(26,i=>cube(0,-.81,-i*.88,3.92,.09,.84,i%3?0x252529:0x42454a).material.roughness=.06);
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(.4*sin(s),1.5,4-s*2.3,0,1,-20)}}
})


```

### O22 · All the King's Men

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e6d6a9');frameBox(119,45,722,454,I,10);box(144,66,671,132,B);text('PUBLIC',480,168,117,W);text('VOICE',480,322,153,R);kinetic('FORALL',480,441,57,I);hatch('#76542442',.014,4);noise(5100)

```

### O23 · All About Eve

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fffbf3');pen('M150 439C168 222 266 238 306 176Q336 50 428 125L504 261L441 284Q443 361 352 297Q360 385 499 401T806 325',phase(0,4),I,5);dot(411,173,7,I);path('M245 151Q318 34 447 119Q335 109 245 151',I);c.globalAlpha=phase(3,5);text('Bravo!',670,181,52,I,'Georgia')

```

### O24 · An American in Paris

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f8efd5');ink(263,279,193,'#265aa515');ink(575,204,152,'#ffc6311a');ink(705,367,133,'#d8597216');pen('M104 395L189 287L258 344L386 141L499 398L714 178L842 406',u*1.35,'#173c68',3);many(5,i=>bird(255+i*87+u*97,125+28*sin(i),.7,B));noise()

```

### O25 · The Greatest Show on Earth

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(Y);burst(480,259,37,53,620,R,14,u);ring(480,271,178,I,9);dot(480,271,169,B);walker(480,384,1.52,W,Y);text('CIRCUS',480,128,98,W,'Georgia');noise(4000)

```

### O26 · From Here to Eternity

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#353535','#ddd'));dot(699,159,82,'white');many(7,i=>hills(309+i*28,17,u*4+i,'#f8f8f870'));wave(310,7,'white',14);bird(311+u*375,183,1.3,'black');noise(3200)

```

### O27 · On the Waterfront

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#bba37e');city(335,'#374940',W,22*u);wave(354,6,I,11);boat(261+347*u,368,.93,'#87513a',W);many(7,i=>local(rand(i+frame)*7,rand(i+frame*2)*4,0,()=>path('M54 446L894 447M85 453L85 366M840 457V346M100 368H835','#231a1855',1)));walker(156+311*u,454,1.4,I,'#a57749');hatch('#412b1e33',.3,4)

```

### O28 · Marty

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#9c533a');box(153,61,646,423,'#462b26',42);screen(191,103,441,314,'#bdb9a1');portrait(414,259,.87,'#57564a','#ece8da','#252522');many(64,i=>line(193,104+4.83*i,629,104+4.83*i,'#27222d69'));box(198,128+time*74%245,427,28,'#fff7cc48');for(const y of [176,295])dial(716,y,39,W)

```

### O29 · Around the World in 80 Days

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f4dfbd');dot(496,265,174,'#347e8c');ring(505,261,174,I,3);local(492,267,time,()=>{ring(0,0,213,I);path('M188 0L225 -15L214 0L223 21Z',R)});many(5,i=>flower(446+76*cos(i*2),272+74*sin(i*2),41,4,Y,R,u));noise(2800)

```

### O3 · All Quiet on the Western Front

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#dfd5bc');hills(176,42,u,'#181719');many(140,(i,x,y)=>path('M'+960*x+' '+(247+y*331)+'l36 -41',W,2));walker(240+299*u,416,1.94,'#08080a',W);hatch('#30291f4a',.45,6);noise()

```

### O30 · The Bridge on the River Kwai

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#164069');grid(27,'#cedbf451');many(7,i=>path('M'+(126+100*i)+' 343l50 -136l50 136Z',W,3));line(83,354,876,354,W,6);line(480,0,480,540,'#bbccd033',7);pen('M652 217Q479 16 317 255T652 217',u,R,5);text('PLAN • 30',745,448,27,W,'Menlo')

```

### O31 · Gigi

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f4d687');dot(620,222,168,'#e8693a');portrait(417,285,1.32,N,W,I);many(2300,(i,x,y)=>dot(469+260*x*cos(i),270+242*y*sin(i),1.6*x,'#25170e68'));local(611,243,-.24,()=>text('NUIT',0,94,104,R,'Georgia'));noise()

```

### O32 · Ben-Hur

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xf7c381)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
loop(58,i=>{const a=i*2*pi/58;mesh(new T.CylinderGeometry(.49,.56,5,18),0xe8bb83,12*cos(a),0,12*sin(a));cube(12*cos(a),2.5,12*sin(a),1.4,.55,1,0xc99257).rotation.y=-a});mesh(new T.CylinderGeometry(16,16,.5,70),0xda924e,0,-2.5,0)
loop(5,i=>{const m=mesh(new T.TorusGeometry(9+i*.45,.29,8,72),0xd7a05c,0,-2+i*.57,0);m.rotation.x=pi/2});loop(34,i=>cube(8*cos(i*.185),-2.226,8*sin(i*.185),.51,.08,3.2,0x86573a));
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(18*cos(s*.41),16-11*p,18*sin(s*.41),0,-1,0)}}
})
for(let i=0;i<290;i++)dot((rand(i)*1920+time*62)%1920,rand(i+411)*1080,3,'#ffe3ad94')

```

### O33 · The Apartment

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#121212');many(9,i=>{const f=phase(i*.39,i*.39+2);line(480,238,120*i*f+480*(1-f),238+288*f,W,2);frameBox(480-i*46,238-i*17,i*92,i*39,'#eeeeee77')});many(5,i=>frameBox(72+i*184,322,103,71,W));dot(428+33*u,347,15,R)

```

### O34 · West Side Story

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xf99857)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
loop(18,i=>{const x=(i%2?6:-6),z=-Math.floor(i/2)*4;cube(x,0,z,5,6+rand(i)*9,3.8,0xa3402d);loop(6,j=>cube(x*.57,j-1,z,1,.08,3,0x473632));loop(5,j=>cube(x*.52,j-.55,z,.18,.15,2.9,0x332223).rotation.x=j%2?.36:-.36)});cube(0,-2,-16,9,.25,44,0x734939)
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(sin(s),5-4*p,4-4*s,0,3,-34)}}
})

```

### O35 · Lawrence of Arabia

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#174581');dot(575,110,69,Y);hills(264,61,.23,'#ecae45');hills(372,84,u,'#be602d');walker(291+u*252,398,.66,I,W);many(1320,(i,x,y)=>line(960*x,540*y,960*x+26,540*y+6*sin(i+time),'#ffe3a12c',2))

```

### O36 · Tom Jones

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d8b889');portrait(462,268,1.3,'#725649','#e7bc91',I);hatch('#6a392c49',.45,4);hatch('#4331272e',-.6,5);ring(459,263,223,I,5);noise(5800);text('No. 36',773,423,26,I,'Georgia')

c.save();c.translate(462,268);c.rotate(.044*sin(time));c.scale(1.3,1.3);c.beginPath();c.roundRect(-65,-109,130,159,58);c.clip();c.scale(1/1.3,1/1.3);c.rotate(-.044*sin(time));c.translate(-462,-268);many(37,i=>{const x=514+rand(i)*9,y=198+i*3;line(x,y,x+phase(0,4.2)*23,y-phase(0,4.2)*10,'#512d1d65',1.4)});c.globalAlpha=phase(2,4)*.37;ink(429,266,38,'#b3252617');ink(532,266,33,'#b3252617');c.restore()

```

### O37 · My Fair Lady

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fff7eb');ink(461,239,195,'#e9639712');ink(618,318,110,'#af185518');pen('M113 163Q548 54 761 187T308 191Q520 430 684 392L522 208',phase(0,5),I,4);many(660,(i,x,y)=>dot(460+x*414*cos(i),239+y*214*sin(i),2*rand(i+71),P))

local(458,234,.1*sin(time),()=>{dot(0,-121,33,I);path('M-20 -88H20L36 -39L15 0L131 176Q0 208 -127 176L-15 0L-37 -39Z','#a52757');path('M-35 -61L-111 19L-59 61M35 -61L96 28L42 58',I,6);line(-62,-148,64,-153,I,13);many(8,i=>line(-15+i*4,5,-94+i*25,167,P,2))})

```

### O38 · The Sound of Music

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0x669ddd)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
loop(28,i=>{const x=rand(i)*27-13,z=rand(i+55)*17-12,h=3+rand(i+17)*5;mesh(new T.ConeGeometry(4,h,6),0x47824e,x,-2,z);mesh(new T.ConeGeometry(1.23,h*.31,6),0xfaffff,x,-2+h*.35,z)})
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(8*sin(s*.45),5,14-s*.95,0,0,-4)}}
})

```

### O39 · A Man for All Seasons

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#34241e');portrait(480,272,1.47,'#631627','#d8a679','#422c21');many(40,i=>ring(313+i*8,365+39*sin(i*.08),10,Y,2));many(270,i=>line(308+i*1.24,343+29*sin(i*.01),291+i*1.24,365+31*sin(i*.01),'#ede3bb85',1));shade(367+116*u,163,179,'#f2b16e55')

shade(547,263,116,'#301406ad');shade(393,190,111,'#ffdd919e');many(360,(i,a,b)=>local(270+a*392,382+b*131,1.45+sin(a*16),()=>box(0,0,36,2,i%2?'#dc745846':'#240f17a3')));many(22,i=>ring(316+15*i,388+37*sin(i*.137),12,Y,2))

```

### O4 · Cimarron

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#fde5ad','#94703e'));hills(292,49,u,'#a98151');hills(388,29,2*u,'#785532');many(7,i=>walker(80+i*129+u*105,371+43*sin(i),.45,I,I));shade(281+u*106,154,319,'#fff3cca8');hatch('#5e351018',.1,4);noise(6100)

```

### O40 · In the Heat of the Night

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f2768b');city(403,'#1a335d','#e64f29',21*u);c.globalCompositeOperation='multiply';dot(459+109*u,221,182,'#ff7635');halftone('#112c5a80');noise(4300)

```

### O41 · Oliver!

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#532335');box(118,48,724,388,'#d8ac6e');city(409,'#754239',Y,110*u);walker(300+260*u,408,1.47,W,I);for(const m of [-1,1])many(6,i=>box(480+m*(305+66*u+21*i),0,25,499,i%2?'#781527':'#981e39'));box(0,437,960,106,'#361624')

```

### O42 · Midnight Cowboy

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ffc23d');many(3,i=>{box(i*320,0,320,540,[P,B,Y][i]);portrait(i*320+160+11*sin(time+i),265,1.09,[I,P,R][i],[Y,G,P][i],I)});halftone('#15151d93')

```

### O43 · Patton

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#204460');many(7,i=>{path('M0 '+i*91+'Q284 '+(i*91+78*sin(time))+' 960 '+i*91,R,37)});burst(480,270,28,129,128,W,5);portrait(480,285,1.24,'#4e5743','#cf9771',I);noise(5100)

```

### O44 · The French Connection

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0x8897a5)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
cube(0,-2,-21,16,.1,65,0x575966);loop(28,i=>{const x=i%2?4:-4,z=-Math.floor(i/2)*4;cube(x,1,z,.43,6,.5,0x313c41);cube(x*2,2,z,5,9,3.78,0x766e68);cube(0,4,z,9,.52,.5,0x2f3b43)});cube(0,4,-25,6,.27,62,0x363d40)
loop(50,i=>{cube(i%2?2.8:-2.8,-1.47,-i*1.2,.92,.8,1.09,i%3?0x385164:0xb05f3c);cube(0,-1.9,-i*1.2,.1,.07,.6,0xcebb8e)});scene.fog=new T.Fog(0xa5b0ae,9,38);
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(.5*sin(1.6*s),0,4-s*6,0,1,-44)}}
})
for(let i=0;i<5100;i++)box(rand(i+frame)*1920,rand(i*21)*1080,5,4,'#111d2a44')

```

### O45 · The Godfather

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg('#130e0c')
const lamp=410+110*phase(0,5)
const light=c.createRadialGradient(lamp,319,5,lamp,319,365)
light.addColorStop(0,'#c98939');light.addColorStop(1,'#1c100b')
box(0,291,960,260,light)
path('M0 0H960V291H0Z',grad('#0e0906','#442616',290))
for(let i=0;i<14;i++)box(12+i*74,0,6,291,'#0f0b09')
local(lamp,0,0,()=>{box(-3,0,6,98,'#131112');path('M-91 129Q0 11 91 129Z','#261608');box(-81,129,162,6,'#fed792',3)
path('M-80 134L-242 383H242L80 134Z',grad('#ffd49440','#ffd76900',396))})
local(477,346,-.14+phase(2,5)*.25,()=>{
 c.shadowColor='#241207';c.shadowBlur=21;box(-117,-39,234,118,'#ab7439');c.shadowBlur=0
 path('M-117 -39L0 32L117 -39','#ebbb74')
 c.globalAlpha=phase(3.1,4.5)
 dot(0,30,20,'#4f1312');dot(0,28,18,'#a5251c');dot(0,28,13,'#7b1b19')
 text('S',0,34,18,'#e19352','Georgia');c.globalAlpha=1
})
for(let i=0;i<4800;i++)box(rand(i)*960,rand(i+78)*540,rand(i+77)*8,2,i%2?'#ffd58512':'#0f080914')
for(let i=0;i<90;i++)dot(lamp+rand(i)*295-148,146+(rand(2*i)*180+time*12)%180,.85,'#ffeeb577')

for(let i=0;i<3600;i++){
 const x=rand(i+33)*760+100,y=rand(i+10)*335+150
 const q=1-Math.abs(x-lamp)/280
 if(q<0)continue
 c.globalAlpha=q*.34
 local(x,y,-.55+sin(y*.03)*.6,()=>{
 const w=rand(i+2)*22
 path('M0 0Q5 -3 '+w+' 0L5 3Z',i%3?'#f4ba63':'#752e0d')
 box(2,0,w*.8,.74,'#ffe798')
 })
}

```

### O46 · The Sting

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d7b77e');portrait(469,267,1.29,'#355066','#ffcb99','#6a4126');local(604,271,.2+sin(time)*.22,()=>{box(-69,-82,138,188,W,9);text('A',0,28,87,R,'Georgia')});noise(2800)

local(604,271,.2+sin(time)*.22,()=>{box(3,82,73,131,'#b1724a',27);many(4,i=>box(i*16,59+i*5,15,67,'#f7b782',8));box(-21,76,59,22,'#d29263',11)});c.save();c.translate(469,267);c.rotate(.044*sin(time));c.scale(1.29,1.29);c.beginPath();c.roundRect(-65,-109,130,159,58);c.clip();c.scale(1/1.29,1/1.29);c.rotate(-.044*sin(time));c.translate(-469,-267);path('M521 115Q538 195 470 216L481 264L462 275Q513 289 476 344L598 354V116Z','#71382756');many(990,(i,x,y)=>line(310+x*341,110+y*357,322+x*341,121+y*357,i%2?'#fff3b735':'#55261236'));c.restore()

```

### O47 · The Godfather Part II

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg('#38332c')
local(480,275,.07-u*.12,()=>{
 c.shadowColor='#201b19';c.shadowBlur=38;c.shadowOffsetY=14
 box(-345,-222,690,444,'#d7c6a5')
 c.shadowColor='transparent'
 box(-321,-197,642,394,grad('#928373','#efdbb3',146))
 for(let i=0;i<18;i++){
 const h=40+rand(i)*109
 box(-320+i*35,57-h,35,h,'#675b49')
 path('M'+(-320+i*35)+' '+(57-h)+'l-12 7v'+(h-7)+'h12Z','#443b32')
 for(let j=0;j<6;j++)box(-311+i*35,44-j*h/7,5,7,'#d2bd9a')
 }
 box(-321,54,642,143,'#7b7061')
 for(let i=0;i<400;i++)box(-318+rand(i)*600,55+rand(i+142)*138,rand(i)*31,1,'#fad7a377')
 local(-209+u*391,64+sin(time*3)*3,0,()=>{
 path('M-99 -12H107L80 23H-71Z','#322c23');box(-65,-40,118,27,'#dbcca8')
 box(-40,-77,21,37,'#59412f')
 c.globalAlpha=phase(2,4);box(-40,-77,21,19,'#a94732');box(-71,14,151,6,'#8b352b');c.globalAlpha=1
 for(let i=0;i<7;i++)dot(-30-i*12,-89-i*9+sin(time+i)*4,9+i,'#ddd2b563')
 })
 const glow=c.createRadialGradient(-86,-107,12,-86,-107,401)
 glow.addColorStop(0,'#fff2ccab');glow.addColorStop(.53,'#eadbbc30');glow.addColorStop(1,'#1e120fab')
 box(-321,-197,642,394,glow)
 for(let i=0;i<28;i++)box(rand(i+35)*630-316,-194,rand(i)*1.3,370,'#fff8e525')
 for(let i=0;i<52;i++)dot(rand(i+11)*640-320,rand(i+111)*390-195,rand(i)*6,'#69462737')
 path('M-345 -222H-292L-305 -203L-319 -199L-345 -165Z','#38332c')
 path('M345 222H273L302 206L308 183L345 143Z','#38332c')
 path('M-321 -193L-271 -165L-265 -147L-226 -108 M-271 -165L-224 -163 M320 173L253 116L211 111','#fff8dca0',2)
 for(let i=0;i<12000;i++)dot(rand(i)*642-321,rand(i+31)*394-197,rand(i+3)*1.3,i%2?'#32180442':'#fff5df55')
 text('P O R T    •    1 9 0 3',0,215,12,'#453b32')
})

```

### O48 · One Flew Over the Cuckoo's Nest

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#bfcab3');box(0,416,960,124,'#72644f');screen(154,96,204,226,'#f5e3ac');for(let i=0;i<4;i++)path('M'+(166+i*47)+' 317l'+(279+u*111)+' 211h44l-'+(279+u*111)+' -211Z','#fff6b891');box(618,232,117,124,'#566654');line(625,356,607,442,I,8);line(722,356,741,442,I,8);noise(5000)

```

### O49 · Rocky

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xefbd91)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
loop(72,i=>cube(0,i*.16,-i*.49,12,.2,.53,0xb3a290));loop(7,i=>mesh(new T.CylinderGeometry(.38,.48,7,24),0xeecc9a,i*2-6,15,-38));cube(0,18.6,-38,15,.7,4,0xc57f51)
loop(72,i=>cube(0,i*.16+.11,-i*.49+.188,12,.019,.09,0x5f6275));scene.fog=new T.Fog(0xe6b9a3,5,45);
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(.35*sin(s*4),3+6*p,5-23*p,0,9,-28)}}
})


```

### O5 · Grand Hotel

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0x292929)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
loop(28,i=>{const a=i*pi/14;mesh(new T.CylinderGeometry(.27,.41,7,20),0xabb0b3,8*cos(a),0,8*sin(a))});mesh(new T.CylinderGeometry(10,10,.4,48),0x767676,0,-3,0);loop(4,i=>mesh(new T.CylinderGeometry(2-i*.35,2-i*.35,.35,48),0xdbdbdb,0,-2.5+i*.35,0))
loop(4,i=>{const m=mesh(new T.TorusGeometry(7.7-i*.32,.21,12,72),0xd5d6d4,0,-2.5+i*1.94,0);m.rotation.x=pi/2});
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(5*cos(s),19-12*p,5*sin(s),0,-1.2,0)}}
})


```

### O50 · Annie Hall

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fffaf3');walker(351,372,1.46,I,'#d9ab87');walker(583,372,1.72,I,'#ead0ab');path('M206 383Q462 367 735 383',I,3);kinetic('@{t1}',483,469,22,I,.43);many(151,(i,x,y)=>line(x*702+130,(y*380+time*76)%380,127+x*702,(y*380+time*76)%380+7,'#799ab8'))

```

### O51 · The Deer Hunter

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#b4b9aa');hills(227,40,.26,'#626d61');hills(303,56,.39,'#b69d67');house(627,262,.55,'#847053','#544538');many(2100,(i,x,y)=>line(x*960,318+y*252,x*960+16*sin(time+i),310+y*241,i%2?'#6e5c32':'#d5c18e'));noise()

```

### O52 · Kramer vs. Kramer

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ffe9ac');box(234,153,190,259,'#84b4c7');box(429,278,347,129,'#b87e54');many(6,i=>ring(492+i*44,240,19,[B,R,G][i%3]));hatch('#fff1c890',.27,4);label('@{t1}',651,99,38,I);wire('661 121Q604 152 589 203',I);path('M570 181L589 203L611 178',I,4);noise(6600)

many(7,(i,x,y)=>local(x*4,y*4,0,()=>path('M235 409L234 154L422 151L425 409ZM235 244H422M390 271V317M398 184V215M428 407V278H775V409ZM456 277V223H565V277M448 222H572M481 214Q513 181 541 214M599 250Q676 303 719 249L757 222','#552e2355',2)));many(130,(i,x,y)=>line(241,161+i*1.8,411,161+i*1.8+7*y,'#34498147',2));many(3,i=>{const y=190-(time*38+i*31)%95;path('M'+(470+i*38)+' '+y+'q-18 -21 0 -39','#af643d',4)});ring(606,345,48,I,4);ring(606,345,39,R,6)

```

### O53 · Ordinary People

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f7e8ca');many(7,i=>ink(95+i*116,147+47*sin(i),131,'#709ecc10'));hills(269,55,.12,'#417b8877');wave(268,7,'#eae5ce99',16);boat(174+511*u,337,.71,'#855339',W);noise(4500)

```

### O54 · Chariots of Fire

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fbdb94');dot(501,225,179,'#d14327');many(4,i=>{line(0,371+i*46,960,256+i*46,I,3);local(90+i*133+303*u,366+i*23,-.33,()=>walker(0,0,1.45-i*.14,i%2?I:B,W))});text('1924',758,124,92,I,'Georgia');noise()

```

### O55 · Gandhi

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e6c488');many(24,i=>flower(80+i%8*118,82+Math.floor(i/8)*180,59,7,i%2?'#8a2529':'#243c6d',Y,u*(i%2?1:-1)));grid(8,'#76543933');hatch('#f6e5b830',.1,3);noise()

```

### O56 · Terms of Endearment

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#6c4733');page(480,261,786,425,.02,'#977953');line(481,49,481,474,'#30271c',7);many(3,i=>photo(235+229*i,214+74*(i%2),186,196,i*.2-.13,()=>{box(-120,-123,241,241,'#92a78e');portrait(0,0,.59,[G,R,Y][i],W,I)}));kinetic('Summer',676,419,25,W);noise(5200)

```

### O57 · Amadeus

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#330f15');ring(480,254,206,Y,21);many(17,i=>{const a=i*pi/16;box(460+318*cos(a),353-289*sin(a),37,43,Y);dot(480+315*cos(a),374-289*sin(a),14,N)});box(261,187,448,253,N);many(74,(i,x,y)=>dot(273+x*418,206+144*y,1.6+cos(time+i),Y));walker(321+268*u,417,1.26,Y,I)

```

### O58 · Out of Africa

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xf4b783)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
cube(0,-1,-24,60,.3,80,0x77a8a6);const birds=[];loop(160,i=>{const g=new T.Group();group.add(g);g.position.set(rand(i)*25-12,0,-rand(i+25)*40);birds.push(g);g.add(mesh(new T.SphereGeometry(.14,9,8),0xd96b7f,0,0,0));g.add(cube(0,.14,-.14,.05,.36,.06,0xfd8fa2));for(const m of [-1,1])g.add(mesh(new T.ConeGeometry(.13,.58,4),0xff9eae,.3*m,.15,0))})
scene.fog=new T.FogExp2(0xf3c49c,.049);
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(0,2.1,6-6*s,1,1,-43);birds.forEach((b,i)=>{b.position.y=-.6+ease((s+b.position.z/6+1)/2)*rand(i)*6;for(const j of [2,3])b.children[j].rotation.z=(j===2?1:-1)*(1.4+.71*sin(i+s*8))})}}
})


```

### O59 · Platoon

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f6e3bf');ink(590,291,179,'#88854716');pen('M95 393L237 179L297 254L477 89L691 382L786 206L872 346',u*1.35,I,3);many(90,(i,x,y)=>line(330+x*361,272+y*148,356+x*361,238+y*148,'#373d2f77',1));shade(584,326,116,'#ff7829');frameBox(48,35,862,466,'#655437');noise()

ink(387,326,120,'#52664825');many(7,i=>{line(54+i*92,401,23+i*92,85+i%3*28,'#3446354a',4)});const sketch='M263 211Q310 102 425 175L452 215L288 225ZM405 220L419 251L401 254L396 284L344 267L333 303L403 320L474 377L454 406L359 371L383 445L234 445L245 345L302 284L300 228M298 284L249 261L196 298L176 411L237 414M361 237L385 234M263 371L321 315L349 409L448 439';many(4,(i,x,y)=>local(x*5,y*4,0,()=>pen(sketch,phase(.25,5),I,1.6)));many(99,(i,x,y)=>line(237+x*90,330+y*88,219+x*90,341+y*88,'#29292288',1))

```

### O6 · Cavalcade

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e8d3ae');grid(19,'#b48e6244');ring(488,212,178,'#80512e',16);burst(488,212,62,150,23,Y,4);portrait(488,271,1.06,G,'#f2bf87','#744837');for(const m of [-1,1])many(4,i=>flower(480+m*(288+27*sin(i)),101+118*i,56,7,P,'#89421d',m*u));frameBox(32,28,896,483,'#744329',8)

```

### O60 · The Last Emperor

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#96bbab');dot(484,184,117,'#dbb65f');many(3,i=>{const x=480,y=146+i*103,w=157+i*67;box(x-w,y,2*w,81,'#a73522');path('M'+(x-w-37)+' '+y+'q'+(w+37)+' -106 '+(w*2+74)+' 0Z','#1e655f');line(x-w-36,y,x+w+35,y,Y,5);many(7,j=>box(x-w+j*w/3,y,8,81,Y))});bird(126+u*714,123,1.1,I);hatch('#fff7dc25',0,3)

many(3,i=>{const y=146+i*103,w=157+i*67;box(480-w,y+5,w*2,76,grad('#73291600','#4c2516bf',y+68));many(49,j=>{const x=(j/48-.5)*2;line(480+w*x,y-48*(1-x*x),480+(w+36)*x,y-2,'#e0bc69',1.4)});many(6,j=>{const x=491-w+j*w/3;frameBox(x,y+14,w/3-17,58,'#eeb568');many(4,k=>line(x+3,y+23+k*13,x+w/3-20,y+23+k*13,'#dc9b54',1));flower(x+w/6-9,y+42,11,8,Y,I,u)});for(const m of [-1,1]){local(480+m*(w+32),y,0,()=>{c.scale(m,1);path('M-108 -19Q-8 0 16 -26Q9 8 -13 3Z','#216953');path('M-108 -19Q-8 0 16 -26Q9 8 -13 3',Y,2);line(0,1,0,47,R,3);dot(0,24,8,Y)})}});noise(5900)

```

### O61 · Rain Man

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#130932','#cb4b87'));shade(684,246,276,'#28d3c2');car(231+u*468,307,1.76,P);line(0,352,960,352,W,6);text('SCAN   /   '+String(frame).padStart(4,'0'),480,456,37,'#70ffff','Menlo');many(31,i=>line(69+i*27,61,69+i*27,77,G))

```

### O62 · Driving Miss Daisy

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#eedcb7');hills(374,36,.4,'#a2ac66');house(355,346,1.34,W,'#9a4730');tree(688,384,164,I,'#657c3e');car(208+u*489,459,1.12,'#4f716d');many(18,(i,x,y)=>dot(660+x*200,193+195*y,5+4*sin(i+time),'#ffe79a96'));noise(4300)

portrait(178,296,1.55,'#4d5955','#c07e53','#432818');portrait(786,338,1.28,'#823b29','#f9c294','#e4e1c8');many(2400,(i,x,y)=>{const a=960*x,b=540*y;line(a,b,a+6+9*sin(i),b-8,i%2?'#fff2bf34':'#63372623',2+2*rand(i+5))});shade(109,179,164,'#ffdc8c77');shade(720,217,129,'#fff4ba55');many(2,i=>local(178+608*i,296+42*i,.044*sin(time),()=>{c.scale(i?1.28:1.55,i?1.28:1.55);c.beginPath();c.roundRect(-65,-109,130,159,58);c.clip();path('M56 -109L16 -37L23 0L-14 49H65V-120Z','#54211155');line(-47,-8,-32,-14,'#ffe5a7aa',6)}))

```

### O63 · Dances with Wolves

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#b69159');page(480,275,742,449,.015,'#f4e1b4');ink(355,229,121,'#47776a16');tree(337,351,129,I,G);hatch('#69422025',.67,6);body(517,161,232,14,I);text('Field Notes',625,119,34,I,'Georgia');wire('535 386Q619 431 748 357',I);noise(4500)

```

### O64 · The Silence of the Lambs

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e5d3ae');many(2,i=>local(480,264,0,()=>{c.scale(i?1:-1,1);local(0,0,.08*sin(time*4),()=>{path('M0 0Q186 -240 211 -109Q263 0 73 37Q202 92 92 135Q30 175 0 0',G);many(44,j=>line(0,0,100+91*cos(j),107*sin(j),I,.7));ring(142,-49,29,Y,7)})}));box(471,163,18,203,I,8);text('FIG. 64   /   Lepidoptera',479,476,23,I,'Georgia');noise()

```

### O65 · Unforgiven

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#75283c','#e8924b'));dot(362,241,93,Y);hills(305,49,.42,'#602d29');house(659,351,1,'#764538',I,Y);c.globalAlpha=phase(1,5)*.8;bg('#112132');c.globalAlpha=1;shade(627,314,87,'#ffd266');hatch('#f9c79223',.96,4);noise(3100)

```

### O66 · Schindler's List

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#b8b8b8');city(415,'#353535','#828282');many(14,i=>walker(47+i*76,431+21*sin(i),.8,'#454545','#aaa'));walker(151+657*u,475,1.26,'#cf1e23','#ddd');noise(7900,'#09090952')

```

### O67 · Forrest Gump

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ccb98f');page(480,331,733,267,.02);many(4,i=>local(206+i*178,333+(i%2)*51,0,()=>{c.scale(1,.01+phase(i*.74,i*.74+2.2));page(0,-81,152,172,0);house(0,-34,.65,Y,[G,R,B,G][i])}));bird(200+u*568,97,1,I)

```

### O68 · Braveheart

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e9c880');frameBox(101,38,758,459,'#17354e',14);frameBox(119,57,722,420,R,3);many(13,i=>flower(153+i*54,91,19,7,B,Y,time*.23));box(163,160,184,207,B);text('A',255,328,174,Y,'Georgia');body(397,159,382,21,I);noise(5100)

```

### O69 · The English Patient

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#753e29');page(480,266,758,445,-.037,'#ecd29a');photo(327,236,262,212,-.1,()=>{ink(0,0,104,'#734e3015');bird(0,0,2,I)});body(525,139,226,18,I);flower(642,381,68,9,'#aa5538',Y,u);wire('137 418Q435 327 781 441',R,3);noise(6500)

```

### O7 · It Happened One Night

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d2d0c7');local(445+64*sin(time*3),232+19*sin(6*time),.1*sin(time*4),()=>{dot(0,-74,95,'#101010');for(const m of [-1,1]){dot(m*34,-83,25,'white');path('M'+m*34+' -83l27 -11v22Z','black');path('M0 38q'+m*149+' 119 '+m*185+' -21','black',23);dot(m*185,17,31,'white');ring(m*185,17,31,'black',5);line(0,81,m*74*sin(6*time),193,'black',21)}box(-45,-8,90,112,'black',39)});noise()

```

### O70 · Titanic

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xfea964)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const hull=slab(0,-.55,0,7,.62,1.85,.89,0x163655);const decks=[];loop(4,i=>decks.push(cube(0,.28+i*.4,0,5-i*.8,.35,1.2,0xffe4ca)));cube(-.3,2,0,.55,1.2,.55,0x923421)
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(6*sin(s*.56),4,12);group.children.forEach(m=>m.material.wireframe=s<2.4);scene.background.set(s<2.4?0x153f77:0xfea964);decks.forEach((m,i)=>m.position.y=.28+i*.4+(1-ease(s/3))*i*.46)}}
})

```

### O71 · Shakespeare in Love

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#dabe84');dot(480,270,232,'#243967');portrait(480,269,1.14,B,'#efbdaf','#552d23');ring(480,270,227,Y,11);many(39,i=>dot(480+209*cos(i*.161),270+209*sin(i*.161),6+2*cos(i+time),Y));many(12,i=>ring(393+i*16,348+14*sin(i*.28),12,W,5));noise()

```

### O72 · American Beauty

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#b6d7e4');hills(405,25,.2,G);house(480,359,1.71,W,I);box(451,261,57,98,R);many(13,i=>flower(61+i*69,421,26,6,R,Y,u));c.globalAlpha=phase(3,4.2);bg(N);flower(480,268,178,13,R,I,u)

c.globalAlpha=phase(3,3.2);frameBox(49,44,862,452,W);many(135,i=>line(0,i*4,960,i*4,'#fffefa24',1));if(time%1<.6)dot(87,84,10,R);text('REC',141,94,26,W);text('DV   00:00:0'+Math.floor(time)+':'+String(frame%30).padStart(2,'0'),753,462,24,W,'Menlo');noise(9600)

```

### O73 · Gladiator

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#664028');many(62,i=>many(34,j=>{const x=i*16,y=j*16,r=Math.hypot(x-480,y-266);local(x,y,Math.atan2(y-266,x-480),()=>box(-7,-7,14,14,r<119+44*sin(i*.24+time)?Y:r<197?R:r<234?'#bca57d':I))}));noise()

```

### O74 · A Beautiful Mind

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#1f4038');grid(74,'#fff8e22d');many(5,i=>{c.globalAlpha=phase(i*.8,i*.8+.7);const y=112+i*79,col=i===4?Y:W;if(i===1||i===2){text(i===1?'x = π':'cos π = −1      sin π = 0',480,y,43,col,'Georgia');return}const x=[263,0,0,327,368][i];text('e',x,y,45,col,'Georgia');text(i===0?'ix':'iπ',x+28,y-24,26,col,'Georgia');text(['= cos x + i sin x','','','= −1 + i · 0','+ 1 = 0'][i],551-(i===4?48:0),y,43,col,'Georgia')});c.globalAlpha=1;wire('228 93Q163 159 409 178L211 249L298 338Q240 421 343 421','#fac768',3,phase(.6,4.5));wire('550 179L758 239L713 337Q712 415 607 418','#fac768',3,phase(1.1,4.6));noise(7600)

```

### O75 · Chicago

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#100f1b');many(6,i=>{const x=115+i*146;beam(x,65,71,370,'#ff304865',.12*cos(i+time));walker(x,394,1.59,I,R);frameBox(x-60,149,120,260,R,3)});text('S T A G E',480,106,47,R)

```

### O76 · The Lord of the Rings: The Return of the King

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ecdfb3');many(15,(i,x,y)=>ink(x*960,y*540,116,i%2?'#83946014':'#92734c10'));many(17,(i,x,y)=>local(82+x*748,94+y*245,0,()=>{path('M-35 0L0 -48L32 0','#a39c7888');path('M-35 0L0 -48L32 0','#61553f',1.7);many(7,j=>line(j*3,-42+j*4,j*3-7,-20+j*3,'#695b43',1))}));c.setLineDash([8,6]);wire('95 413L244 301L391 362L639 157L797 204','#913c28',4);c.setLineDash([]);[[95,413,'@{t1}'],[244,301,'@{t2}'],[391,362,'@{t3}'],[639,157,'@{t4}'],[797,204,'@{t5}']].forEach(([x,y,s],i)=>{dot(x,y,8,I);dot(x,y,4,Y);label(s,x,y+34,22,I)});dial(820,384,66,I);noise(4900)

```

### O77 · Million Dollar Baby

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#221c3a');city(383,'#372559',P);pixel(232+125*u,331,16,W,R);pixel(761-125*u,324-64*Math.abs(sin(time*3)),16,Y,B);box(72,77,329,18,G);box(570,77,327-155*u,18,R);text(String(60-Math.floor(time)),482,99,44,W,'Menlo');text('ROUND 1',480,462,33,Y,'Menlo')

```

### O78 · Crash

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);city(285,'#202839',Y);many(16,i=>{const x=(rand(i)*1220+time*244)%1220;line(x-188,306+i*10,x,306+i*10,i%2?R:'#73efff',4);shade(x,306+i*10,31,i%2?'#f85439':'#95eeee')});wave(466,2,'#ffaa6677',5)

```

### O79 · The Departed

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ae704f');many(18,i=>{line(0,i*31,960,i*31,'#4d372a',2);many(9,j=>line(j*124+i%2*61,i*31,j*124+i%2*61,i*31+31,'#49332a',2))});c.save();c.beginPath();c.rect(0,0,960*phase(0,3),540);c.clip();c.globalCompositeOperation='multiply';const mask='M111 462L164 363L298 314L237 233L241 108L310 61L433 75L480 147L459 254L414 314L532 375L582 462ZM268 165L348 180L313 194ZM381 182L451 154L435 188ZM375 189L341 243L399 235ZM304 260L410 255L363 281ZM289 335L359 448L407 334L361 366Z';c.clip(new Path2D('M0 0H324V540H0ZM334 0H960V540H334Z'));c.clip(new Path2D('M0 0H960V209H0ZM0 215H960V540H0Z'));c.fillStyle='#151c28cf';c.fill(new Path2D(mask),'evenodd');local(706,240,.16,()=>text('EXIT',0,0,102,I,'Arial Black'));many(2900,(i,x,y)=>dot(110+482*x,455+(y-.5)*37,x*2,I));many(24,(i,x,y)=>box(151+385*x,457,3,69*y*u,I));c.restore();noise(12000)

```

### O8 · Mutiny on the Bounty

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e3c899');burst(229,229,32,0,710,'#82654866',1,0);dial(229,229,115,I);ink(690,255,154,'#6288691d');wire('219 417 Q556 409 709 117',R,3);boat(238+u*447,426-303*u*u,.46,I,W);many(74,(i,a,b)=>text(String(i),960*a,540*b,9,I,'Georgia'));noise()

```

### O80 · No Country for Old Men

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xd28762)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
cube(0,-1,-15,110,.2,100,0x955b41);mesh(new T.SphereGeometry(3,48,24),0xffd376,1,2,-38);loop(37,i=>mesh(new T.DodecahedronGeometry(1+rand(i)),0x573637,(i%2?1:-1)*(4+rand(i+27)*21),-.9,-rand(i+61)*37))
scene.fog=new T.FogExp2(0xd98860,.028);loop(37,i=>{const m=cube((i%2?1:-1)*(4+rand(i+27)*21),-.87,-rand(i+61)*37+4,2,.03,9,0x4a3033);m.rotation.y=i%2?.2:-.2});
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(2*sin(s*.3),1,5-s*2,0,1,-36)}}
})
const g=c.createLinearGradient(0,0,0,1080);g.addColorStop(0,'#42152695');g.addColorStop(.47,'#ffa43833');g.addColorStop(1,'#32092189');box(0,0,1920,1080,g)

```

### O81 · Slumdog Millionaire

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#251a49');for(const m of [-1,1])beam(480+m*318,0,105,547,'#7d66f880',m*(.55+.27*sin(time)));ring(480,217,143,Y,9);text('?',480,265,143,W);many(2,i=>raised(i?'B   @{t1}':'A   @{t2}',306+i*345,431,33,time>4&&i?N:W,time>4&&i?Y:B))

```

### O82 · The Hurt Locker

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e1d7bc');frameBox(112,59,734,414,I,3);many(3,i=>{ring(218,173+i*103,23,I);text(String(i+1),218,180+i*103,18,I);body(267,153+i*103,163,4,I)});local(636,279,-.07,()=>{frameBox(-97,-126,194,252,I,4);dial(0,0,71,I);hatch('#59473429',.34,6)});noise()

```

### O83 · The King's Speech

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#53706b');many(210,(i,x,y)=>dot(960*x,540*y,22,'#35474420'));shade(661,256,370,'#f5b26a');box(476,222,9,228,I);box(439,122,83,137,I,37);many(7,i=>box(452,142+i*14,54,5,W));many(22,i=>box(248+i*21,437-22*sin(i+5*time),13,12+29*Math.abs(sin(i+5*time)),Y))

```

### O84 · The Artist

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#161616');many(4,i=>frameBox(64+i*10,58+i*9,832-i*20,424-i*18,'#edece7',2));for(const x of [153,807])fan(x,334,15,95,'#eee',.13*sin(time));text('A quiet evening',480,285+rand(frame)*3,59,'#fdfdfb','Georgia');noise(4700)

```

### O85 · Argo

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#c89c62');page(480,267,652,470,.06);burst(483,255,43,88,172,I,8,u);many(63,(i,x,y)=>dot(485+199*x*cos(i),247+171*y*sin(i),13*x,R));raised('ZAP!',484,278,79,W,I);halftone('#16223640')

```

### O86 · 12 Years a Slave

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#41162d');frameBox(213,34,531,467,'#c08d4e',17);box(226,46,505,443,'#aba494');c.globalAlpha=phase(0,4);local(465,280,.26,()=>{dot(0,51,71,'#3c3731');dot(0,-33,51,'#423a32');box(-11,-186,22,241,I);many(4,i=>line(-6+4*i,-183,-6+4*i,91,W,1));line(108,-156,154,125,I,6)});noise(8400,'#fffbee44')

```

### O87 · Birdman

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0x2e2423)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
loop(12,i=>{const z=-i*3;cube(-3,0,z,.5,7,2.98,0x8a211a);cube(3,0,z,.5,7,2.98,0x202c3e);mesh(new T.SphereGeometry(.18),0xffcea7,1.6,2,z,{emissive:0xff9933})});cube(0,-2,-14,8,.2,40,0x715347)
loop(90,i=>{cube(-2.61+sin(i)*.11,0,-i*.38,.23,6,.22,i%2?0x8a121c:0x5a110d)});loop(9,i=>{cube(2.55,0,-i*3,.2,2,1.46,0xb1c1bf);cube(1.87,-1.21,-i*3,1.63,.25,1.67,0x955834)});scene.add(new T.PointLight(0xff792d,27,12));
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(.4*sin(s*2),.36+.16*cos(s*5),3-4*s,2.5*sin(s*.8),.1,-6-4*s)}}
})


```

### O88 · Spotlight

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#212e2c');screen(123,56,710,428,'#adc2ad');text('ARCHIVE',480,146,65,I,'Georgia');many(3,i=>body(191+i*205,176,163,22,I));halftone('#12293249');box(128,63+390*u,698,36,'#e2f5c087');many(83,i=>line(125,64+i*5,831,64+i*5,'#102f242f',1))

```

### O89 · Moonlight

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#19244b');portrait(481,254,1.58,'#122045','#148487','#19142a');shade(617+66*cos(time),254,208,'#ee387baf');many(1600,(i,x,y)=>local(480+270*x*cos(i),264+244*y*sin(i),i+pi/2,()=>box(0,0,17,3,i%2?'#62e6de49':'#ff459d47')))

```

### O9 · The Great Ziegfeld

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0x181818)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
loop(45,i=>{const r=4-.069*i;cube(cos(i*.32)*r,-2.3+i*.106,sin(i*.32)*r,1.4,.14,1.4,0xcacaca).rotation.y=-i*.32;mesh(new T.SphereGeometry(.12),0xffffff,cos(i*.32)*r,-1.8+i*.106,sin(i*.32)*r)})
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(1,5,15);group.rotation.y=s*.78}}
})

```

### O90 · The Shape of Water

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0x0c5863)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
cube(0,-3,0,24,.25,24,0x2a9997);const bubbles=[];loop(123,i=>bubbles.push(mesh(new T.SphereGeometry(.04+rand(i)*.14,12,10),0xb6f6ee,rand(i+32)*12-6,0,rand(i+20)*8-4,{opacity:.54,transparent:true})));loop(6,i=>cube(i*2-5,0,-5,.06,7,.05,0x86dad9))
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(3*sin(s*.45),1,11);bubbles.forEach((m,i)=>m.position.y=(rand(i)*8+s*.88)%8-4)}}
})

```

### O91 · Green Book

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#f1d8a6');frameBox(33,33,894,474,W,13);hills(281,45,u*.32,'#5a9c85');car(180+615*u,382,1.65,'#78bfa0');text('Greetings!',420,133,89,'#ae4534','Georgia');hatch('#66322026',0,4);noise()

```

### O92 · Parasite

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#dae4da');path('M0 142H352V238H632V361H970V550H0Z','#695849');many(3,i=>{const x=102+i*271,y=141+109*i;box(x,y,211,94,i===2?I:W);frameBox(x,y,211,94,I,5);walker(x+57,y+84,.45,B,Y)});wire('152 126H333V241H609V347H831V438',R,5)

```

### O93 · Nomadland

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#766080','#eda485'));dot(591,274+44*u,97,'#ffcd75');hills(346,43,u*.3,'#6e5465');box(0,409,960,131,'#513d56');local(174+u*594,401,0,()=>{box(-116,-113,232,113,W,12);box(-82,-89,95,42,I);for(const x of [-75,74])dot(x,0,21,N)});hatch('#dcaba135',1.31,3);noise()

```

### O94 · CODA

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#72462c');many(19,i=>line(0,i*31,960,i*31+4,'#30160d55'));path('M145 389Q726 552 847 88Q591 231 134 172Z','#efd6ac');boat(299+211*u,337,.78,I,W);wave(366,4,I,3);bird(423+91*u,248,.62,I);noise(4600)

```

### O95 · Everything Everywhere All at Once

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
const k=Math.floor(time*1.5)%4;bg([N,'#af373f','#24726c','#716fa1'][k]);local(480,269,0,()=>{c.scale(1+time%(.6667)*.2,1+time%(.6667)*.2);if(k===0)city(177,I,Y,-560);if(k===1)many(9,i=>frameBox(-510+i*49,-302+i*29,1020-i*98,604-i*58,Y));if(k===2)many(32,(i,x,y)=>tree(x*1100-550,310-y*170,245+y*177,I,G));if(k===3)many(55,(i,x,y)=>dot(980*x-490,550*y-275,3+18*y,W));dot(0,0,142,I);c.save();c.beginPath();c.arc(0,0,142,0,pi*2);c.clip();shade(106*cos(k*1.57+time),99*sin(k*1.57+time),253,[B,R,G,P][k]);shade(84*cos(k*1.57+time),88*sin(k*1.57+time),69,W);c.restore()})

```

### O96 · Oppenheimer

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0x15223b)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
const sparks=[];loop(490,i=>sparks.push(mesh(new T.SphereGeometry(.085,6,5),0xff8b36,0,0,0,{emissive:i%3?0xc73709:0xffa139})))
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(9*cos(s*.3),2,9*sin(s*.3));sparks.forEach((m,i)=>{const r=(.4+rand(i)*2.4)*ease(s/2);m.position.set(r*cos(i)*sin(i*7),r*sin(i)+.4*sin(s*i*.03),r*cos(i)*cos(i*7))})}}
})

```

### O97 · Anora

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#181733','#501947'));city(297,I,P);many(5,i=>{const x=145+i*159;const col=[P,'#70faff','#ff9542'][i%3];box(x,99,9,206,col);shade(x,201,85,col.length===7?col:'#ff6887');many(36,j=>box(x+17*cos(j+time*5),319+j*6,30,2,col))});many(320,(i,x,y)=>dot(960*x,(y*540+time*74)%540,1+2*x,W))

```

### O98 · One Battle After Another

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xe3b380)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
loop(100,i=>{cube(0,-1.8+sin(i*.17),-i,7,.3,1.21,0x5f5451);if(i%3===0)cube(0,-1.6+sin(i*.17),-i,.13,.04,.7,0xf9de91)});const cars=[0xb1391b,0xcda354,0x252733].map((v,i)=>cube(i*2-2,0,0,1.38,.52,2.54,v))
cars.forEach(m=>{m.add(cube(0,.4,0,1.19,.46,1.29,0x273641));for(const x of [-.47,.47]){m.add(cube(x,.05,1.29,.31,.13,.07,0xff3817));for(const z of [-.82,.82])m.add(mesh(new T.CylinderGeometry(.26,.26,.24,14),0x232123,x*1.4,-.29,z));}});scene.fog=new T.Fog(0xf1bb69,9,37);
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(.92*cos(s),1.65,8-9*s,0,-.6,-5-9*s);cars.forEach((m,i)=>{m.position.z=-s*9-i*3+sin(s+i)*2;m.position.y=-.92+sin(-m.position.z*.17)})}}
})


```

### PN1 · Portrait-safe inset

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#e5eadb');screen(612,115,230,296,'#9bbdb6');local(727,259,0,()=>{c.scale(.68,.68);portrait(0,0,1,G,Y,I)});many(3,i=>{box(111,141+i*91,377*phase(i,i+1.8),55,B,13);label(['@{t1}','@{t2}','@{t3}'][i],201,177+i*91,23,W)})

```

### PN2 · Eight-pose companion

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#efdfc8');local(317,282,.12*sin(time*4),()=>{portrait(0,0,.95,R,W,I);line(117,115,151,-38+94*sin(time*4),I,24)});box(493,111,306,132,W,47);label(['@{t1}','@{t2}','@{t3}'][Math.floor(time/2)%3],646,192,39,I)

```

### PN3 · Group portrait in depth

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#303735');many(6,i=>{const a=i*pi/3+u*2;photo(480+318*cos(a),261+136*sin(a),146,168,.12*cos(a),()=>portrait(0,0,.53,B,W,I))});noise()

```

### R1 · Rainy neon city

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg(grad('#100f2a','#63345d'))
const wet='#121531'
for(let i=0;i<34;i++){
 const x=i*32-40,h=65+rand(i)*195
 box(x,310-h,36,h,'#26213b')
 for(let j=0;j<12;j++)if(rand(i*21+j)>.62)box(x+6,305-j*h/12,14,3,'#bb9678')
}
for(const side of [-1,1])for(let j=0;j<7;j++){
 const i=6-j,w=68+i*47,x=480+side*w
 box(side<0?x-130:x,235-w,130,w+75,'#12142a')
 const neon=side===1?'#ff487c':'#47eaf7'
 c.shadowBlur=22;c.shadowColor=neon
 box(x,260-w,4+i,48+i*16,neon)
 c.beginPath()
 for(let k=0;k<50;k++)c.rect(x+sin(k+time*5)*14,315+k*5,rand(k)*26,2)
 c.fillStyle=neon+'85';c.fill()
 c.shadowBlur=0
}
const fog=c.createRadialGradient(480,271,2,480,271,210)
fog.addColorStop(0,'#a9fafcbc');fog.addColorStop(1,'#2cebed00')
box(235,47,490,340,fog)
c.shadowColor='#ffb359';c.shadowBlur=40
box(398,246,100,66,'#ec9e50',3)
for(let j=0;j<4;j++)box(405+j*24,251,16,58,'#ffe9a6')
box(142,58,67,185,'#ab284c',8)
c.shadowBlur=0
for(let i=0;i<3;i++)text('@{t1}'[i],175,110+i*50,38,'#fff6ca','Songti SC')
for(let j=0;j<52;j++)box(412+sin(time*3+j)*29,322+j*4,65*rand(j),2,'#ffae6677')
for(let i=0;i<80;i++)box(rand(i)*960,322+rand(i+19)*222,rand(i*21)*118,1,'#cbcafa48')
local(284+time*61,315+3*cos(time*7),0,()=>{
 path('M-21 21L-10 -47H10L21 21Z',wet);dot(0,-55,13,wet)
 for(let j of [-1,1])path('M0 13L'+(j*14*sin(time*7))+' 48',wet,8)
 path('M-60 -64Q0 -134 60 -64Q0 -74 -60 -64','#ff335e')
})
c.beginPath()
for(let i=0;i<550;i++){
 const x=(rand(i)*1200-time*65+1200)%1200,y=(rand(i+93)*610+time*510)%610-40
 c.moveTo(x,y);c.lineTo(x-4,y+21)
}
c.strokeStyle='#b5e0ff55';c.lineWidth=1;c.stroke()

```

### R2 · Retro anime

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#4b3978','#f5877f'));city(459,N,Y);portrait(388,301,1.29,I,'#f6b88e',N);many(42,(i,x,y)=>line(960*x,y*540,960*x+39,y*540-15,'#ffcc9d88'));noise(3700)

many(15,i=>line(43,420+i*4,140+124*u,420+i*4,'#f83849cc',2));car(113+712*u,433,1.13,R);line(103+712*u,399,712*u-192,399,'#ff534d',9);many(135,i=>line(0,i*4,960,i*4,'#190f2666',1));box(0,540*u,960,13,'#fff8ef33')

```

### R3 · Comic graffiti

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ee4781');burst(479,268,48,89,409,I,11);halftone('#fff38988');local(480,270,-.24+.12*sin(time*3),()=>raised('BOOM!',0,41,115,I,Y))

```

### R4 · Post-industrial science fiction

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#222832','#cb6c31'));city(433,'#292528',R);many(8,i=>{tower(36+i*137,524,163+rand(i)*186,66,N,Y);shade(57+i*137,171+38*cos(time+i),86,'#613f39')});noise(4000)

shade(533,242,334,'#608d69');beam(443,74,94,389,'#e7de9680',.28*sin(time));gear(636,244,136,19,N,time*.47);gear(421,244,93,13,I,-time*.7);walker(183+u*118,483,.67,I,Y)

```

### R5 · Pixel city

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#200b46');city(345,'#411666',P);pixel(317+309*u,319-58*Math.abs(sin(time*4)),14,'#2affff',P);grid(16,'#f656ff26');text('LEVEL 05',701,106,36,Y,'Menlo')

```

### R6 · Future river town

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#110d31');ring(476,209,161,P,5);house(480,380,1.76,B,'#2dfcff',P);for(let x of [201,770]){tower(x,390,289,14,P,Y);flower(x,140,45,10,'#00ffff',P,u)}wave(415,4,'#f856b589')

many(3,i=>{const y=277-i*58,w=227-i*47;box(480-w*.58,y-39,w*1.16,49,I);path('M'+(480-w)+' '+(y-42)+'Q480 '+(y+44)+' '+(480+w)+' '+(y-42)+'L480 '+(y-85)+'Z','#2ef9f1',5);many(6,j=>box(480-w*.49+j*w*.17,y-38,5,44,P))});box(716,115,46,151,'#dc348f',4);many(3,i=>label('@{t1}'[i],739,153+i*43,29,W))

```

### R7 · Illustrated rooftop at dusk

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#764d85','#ffb274'));dot(647,202+76*u,112,Y);city(489,'#563d61',P);box(0,387,563,177,N);walker(395,381,1.41,I,I);bird(310+u*405,130,1,I)

```

### TC1 · Risograph register

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#f3dfb9');c.globalCompositeOperation='multiply';dot(371+u*155,260,164,'#ef5e65');box(371,129+44*sin(time),292,263,'#58a8ad');c.globalCompositeOperation='source-over';hatch('#fff5d677',.8,4);noise()

```

### TC2 · Folded paper light box

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#152c46');shade(477,263,307,'#ffc065');many(6,i=>{c.shadowBlur=23;c.shadowColor='#170e20';frameBox(110+i*46+sin(time+i)*17,33+i*24,740-i*92,478-i*48,['#225064','#2f7774','#6f9687','#baa684','#e7b774','#eb954c'][i],25)});bird(480+58*sin(time),266,2,I)

```

### TC3 · Radar and double exposure

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(I);many(500,(i,x,y)=>{const a=2*pi*y,r=224*x;c.globalAlpha=.18+.82*clamp(cos(time*2-a))**5;dot(480+r*cos(a),270+r*sin(a),3,G)});c.globalAlpha=1;dial(480,270,224,Y)

```

### UI1 · Perspective cursor

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#c7d8d4');local(480,270,-.14+.15*u,()=>{c.transform(1,0,.12,1,0,0);page(0,0,668,392,0);box(-317,-173,140,350,I,9);body(-143,-129,357,11,B);box(78,96,197,57,G,9);local(-110+290*phase(0,4),-100+225*phase(1,4),0,()=>path('M0 0L9 42L17 24L39 18Z',I))})

```

### UI2 · Terminal to canvas

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(N);screen(75,151,308,215,'#234158');screen(600,151,292,215,W);text('> MCP_',223,272,44,'#a6edb7','Menlo');wire('356 228Q481 4 628 229',Y,5,phase(.3,3.2));many(4,i=>box(649+i*54,318-114*phase(3+i*.32,4+i*.32),32,114*phase(3+i*.32,4+i*.32),B))

```

### UI3 · Screen recording zoom

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#d1dbea');local(480,270,0,()=>{const z=1+.55*sin(u*pi)**2;c.scale(z,z);page(0,0,690,360,0);body(-271,-122,438,15,I);box(40,53,155,48,G,24);label('@{t1}',119,84,21,W);ring(-171+291*phase(0,3),-47+124*phase(0,3),18+12*sin(time*4),I,3)})

```

### V1 · Hand-drawn line boil

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fff8ea');many(4,i=>{const j=Math.floor(time*12)+i;local(480+6*rand(j),290+4*rand(j+7),rand(j)*.09,()=>{ring(0,0,119,I);path('M-55 29Q0 104 55 29',I,2);line(-57,-45,-31,-24,I);line(57,-45,31,-24,I)})});noise()

```

### V10 · Aurora and frosted glass

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#1b123e');shade(310+sin(time)*118,123,384,'#9c48ed');shade(617+sin(time)*153,382,414,'#2ff2bc');box(205,108,552,321,'#ffffff36',36);frameBox(216,122,530,292,'#ffffff66');text('Aurora',480,307,101,W)

```

### V11 · Bauhaus geometry

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);dot(312,264,141,R);local(516,268,time*.38,()=>box(-116,-116,232,232,I));path('M592 382L703 115L846 382Z',Y);line(139,429,826,429,B,11)

```

### V12 · Synthwave and VHS

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#260938','#f238a2'));dot(480,284,151,Y);many(14,i=>box(0,213+i*14,960,3+i*.42,'#8d2373'));box(0,347,960,193,N);many(22,i=>line(480,347,128*i-907,540,P));many(9,i=>line(0,349+(i*22+time*66)%192,960,349+(i*22+time*66)%192,P))

```

### V13 · Pixel art

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#72cecc');pixel(154+u*639,237+58*sin(time*4),17,I,Y);many(14,i=>box(70*i,418+19*Math.floor(sin(i)),68,130,G));text('1 UP',110,81,35,W,'Menlo')

```

### V14 · Liquid motion

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#efbbbc');many(4,i=>{c.beginPath();c.moveTo(0,540);many(162,j=>c.lineTo(j*6,244+i*72+118*sin(time*2+i+j*.037)));c.lineTo(960,540);c.fillStyle=[Y,R,B,I][i];c.fill()})

```

### V15 · Variety show lettering

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#fae263');burst(480,255,46,165,430,W,7);local(480,285,.09*sin(time*6),()=>{raised('@{t1}',5,26,92,W,N);raised('@{t1}',-5,14,92,I,P)})

```

### V2 · Isometric layers

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#dae1f1');isobox(481,371,288,52,W,B,G);many(9,i=>{const h=phase(i*.42,i*.42+2)*rand(i)*193;isobox(480+(i%3-Math.floor(i/3))*86,305+(i%3+Math.floor(i/3))*34-h,39,h,Y,B,R)})

```

### V3 · Flat vectors

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#edbb76');local(302+352*u,285,0,()=>{dot(0,-81,54,I);box(-51,-39,104,155,B,48);line(18,13,119,-68+34*sin(time*4),W,26);dot(137,-106+34*sin(time*4),41,R)})

```

### V4 · Line art

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["stroke"]}
```

```js
bg('#182348')
const bend=phase(1,3)*145-phase(4,6)*120
const d='M-20 270 Q160 '+(270-bend*2)+' 310 270 C500 '+(270+bend*3)+' 588 '+(270-bend*3)+' 432 270 C291 '+(270+bend*2)+' 591 '+(270-bend*2)+' 680 270 Q815 '+(270+bend*2)+' 980 270'
for(let i=12;i>=0;i--)local(0,(i-6)*6*sin(time*.66),0,()=>stroke(d,.16+u*1.5-i*.009,'hsl('+(176+i*7)+' 91% 72%)',2))

```

### V5 · 3D rendering

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["solid"]}
```

```js
scene.background=new T.Color(0xebe5ff)
const cube=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z)
function loop(n,fn){for(let i=0;i<n;i++)fn(i)}
function eye(x,y,z,tx=0,ty=0,tz=0){camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
mesh(new T.TorusGeometry(1.5,.42,48,86),0xb79ce8,0,0,0);const ball=mesh(new T.SphereGeometry(.73,50,40),0xffaf94,0,0,0);slab(0,-2.2,0,10,.14,7,.32,0xbdafff)
return {scene,camera,update(t){const s=t*params.speed,p=s/6;eye(3,2,9);ball.position.z=sin(s*2)*2;group.rotation.y=.46*cos(s)}}
})

```

### V6 · Morphing

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg('#28234e')
const shape=(k,a)=>{
 const r=[112,105+20*Math.cos(12*a),141/(Math.abs(cos(a))+Math.abs(sin(a))),112/Math.max(Math.abs(cos(a)),Math.abs(sin(a))),104+25*cos(5*a),105+31*sin(3*a),112][k]
 return [r*cos(a),r*sin(a)]
}
const n=Math.min(5.999,time),k=Math.floor(n),p=ease(n-k)
local(480,270,0,()=>{
 for(let j=4;j>=0;j--){
 c.beginPath()
 for(let i=0;i<360;i++){
 const a=i*pi/180,b=shape(k,a),e=shape(k+1,a)
 c.lineTo((b[0]*(1-p)+e[0]*p)*(1+j*.3),(b[1]*(1-p)+e[1]*p)*(1+j*.3))
 }
 c.closePath();c.fillStyle=['#ffcb54','#ff795b','#d1467f','#743988','#452c71'][j];c.fill()
 }
 dot(-35,-1,8,'#28234e');dot(35,-1,8,'#28234e');path('M-14 14Q0 31 14 14','#28234e',5)
})

```

### V7 · Sticker explanation

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#dfddea');many(3,i=>local(215+i*264,278,-.14+sin(i+time)*.13,()=>{const f=phase(i,i+1.4);c.scale(f,f);dot(0,0,117,W);dot(0,0,109,[Y,P,G][i]);label(['@{t1}','@{t2}','@{t3}'][i],0,31,93,I)}))

```

### V8 · Cyberpunk interface

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);grid(45,'#0bcbd733');dial(385,274,191,'#10dedf');orbit(385,274,135,9,B);many(12,i=>box(654,115+i*25,115+72*sin(i+time),9,G));text('SYS-08',742,457,24,W,'Menlo')

```

### V9 · Cutout collage

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#dec7a5');many(5,i=>photo(212+134*i,283+43*cos(i+time),151,204,.23*sin(i+time),()=>{dot(0,-22,67,[P,B,Y,G,R][i]);bird(0,0,1.7,I)}));raised('@{t1}',477,414,39,W,N)

```

### X1 · Hand-drawn

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);let pt=pen('M73 393H263V208L439 77L632 212V393H517V286H425V393H263M344 234H394V273H344ZM85 393H872',phase(0,5.5),I,5);pixel(pt.x+9,pt.y-26,6,I,Y);tree(745,392,118,I,G);noise()

```

### X10 · Particles

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);many(750,(i,x,y)=>{const a=pi*2*x+time*(.5+y),r=(110+76*cos(a*4+time))*(.66+y*.71);dot(480+1.6*r*cos(a),270+r*sin(a),1+y*2,i%2?P:Y)})

```

### X11 · Split-flap board

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d5d4cc');many(7,i=>{const a=Math.min(6,time*1.99-i*.29),x=111+i*123;box(x-56,166,114,207,N,11);local(x,271,0,()=>{c.scale(1,Math.abs(cos(pi*a)));text('AIRPORT'[(Math.floor(a+.5)+i+8)%7],0,38,86,W,'Menlo')});line(x-56,270,x+56,270,I,5)})

```

### X12 · Neon sign

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#200f27');grid(48,'#8039663a');c.shadowColor='#fd288a';c.shadowBlur=38;c.globalAlpha=.79+.21*sin(time*13);ring(480,264,190,P,8);text('OPEN',480,291,92,'#fff1f4','Arial Rounded MT Bold');line(336,342,632,342,P,9)

```

### X13 · 16-bit arcade

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#221e50');many(7,i=>pixel(218+i*83,137+36*sin(time*3+i),5,P,W));pixel(480+198*sin(time*1.77),421,8,W,G);box(483+164*sin(time*1.77),405-time*442%327,5,24,Y);text('SCORE '+Math.floor(time*120),221,59,27,Y,'Menlo')

```

### X14 · CRT terminal

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#05170a');many(7,i=>{const msg=['> init','> connect 127.0.0.1','[ OK ]','> render scene','[ 180 FRAMES ]','DONE','> _'][i];text(msg.slice(0,Math.max(0,Math.floor((time-i*.78)*26))),435,104+i*54,32,'#6fff87','Menlo')});many(132,i=>line(0,i*4,960,i*4,'#00000055',1));box(0,u*540,960,33,'#c2ff9d19')

```

### X15 · Thermal receipt

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#25414c');box(216,49,528,91,N,21);const y=108+371*phase(0,5.5);box(301,106,358,y-106,W);c.beginPath();c.rect(301,106,358,y-106);c.clip();text('RECEIPT',480,y-303,34,I,'Menlo');many(6,i=>text('ITEM '+(i+1)+'     '+(i+2)+'.00',480,y-254+30*i,21,I,'Menlo'));many(61,(i,x)=>box(354+i*4,y-61,1+x*2,37,I))

```

### X16 · Transit map

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#eee5cf');wire('68 167H381L592 389H896',R,13,phase(0,4));wire('166 411L514 64H772',G,14,phase(1,5));many(4,i=>{const x=139+i*77;dot(x,167,9,W);label(['@{t1}','@{t2}','@{t3}','@{t4}'][i],x,138,17,I)});ring(402,187,17,I,6)

```

### X17 · Blueprint

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#193a6a');grid(28,'#f2ffff38');many(3,i=>{ring(381,264,84+i*46,W,2,.2,phase(0,4)*2*pi);line(226,183+i*73,621,183+i*73,W)});wire('458 157L612 74H871',R,3);text('R 128',734,139,32,W,'Menlo')

```

### X18 · Comic book issue

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#cdab80');page(480,270,764,455,-.04);many(3,i=>{const x=141+231*i;frameBox(x,81,218,363,I,8);c.globalAlpha=phase(i,i+1);portrait(x+109,281,.71,[B,R,Y][i],W,N);text(['?','!','…'][i],x+104,153,51,I)});c.globalAlpha=1;local(481,259,0,()=>{c.scale(Math.abs(cos(time*pi/3)),1);if(time<1.5){box(-349,-202,698,404,Y);text('COMIC',0,11,128,I)}})

```

### X19 · Documentary

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#bda88a');city(408,'#625750',W,71*u);noise(3600);box(0,418,960,122,I);kinetic('@{t1}',238,488,41,W);text('1974 — 1980',683,488,26,W,'Menlo');c.globalAlpha=phase(.5,2);page(367,209,271,339,-.06);body(276,111,183,16,I);text('1974',360,86,23,I);photo(671,211,225,179,.07,()=>house(0,56,.94,'#827967','#463629'));wire('315 169L415 302L654 207',R,4,phase(2,5))

```

### X2 · Brand motion graphics

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);local(480,243,time*.58,()=>{many(4,i=>local(0,0,i*pi/2,()=>box(4,4,113+77*(1-phase(0,4)),64,[Y,B,R,G][i],32)))});kinetic('FOLD',480,471,52,W,.8)

```

### X20 · Museum exhibit

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#352e2b');beam(462,0,210,442,'#fff2bb3b',.24*sin(time));box(334,367,292,163,'#a59580');flower(480,248,93,12,Y,R,u);text('No. 020',480,424,25,I,'Georgia')

```

### X21 · Breaking news

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#151e39');city(379,B,W);box(0,331,960,105,R);text('BREAKING',367+124*phase(0,2),407,79,W);box(0,436,960,64,W);label('@{t1}    •    @{t2}',866-117*time,481,29,I)

```

### X22 · Detective board

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#83503a');many(4,i=>photo(177+192*i,258+89*sin(i*4),123,152,i*.17-.27,()=>portrait(0,0,.43,B,W,I)));wire('177 258L369 191L561 347L753 211L177 258',R,6);many(4,i=>dot(177+i*192,181+89*sin(i*4),9,Y));noise()

```

### X23 · Picture storybook

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#aa8467');page(480,267,716,431,.01);line(480,60,480,481,I);hills(392,23,u,'#739866');tree(301,351,98,I,G);walker(503+181*u,371,1.3,R,Y);bird(407+u*169,129,1,I);kinetic('@{t1}',337,143,33,I);noise(2100)

```

### X24 · RPG quest

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);grid(26,'#dfac532e');pixel(257,279,21,Y,G);frameBox(431,91,374,347,Y,5);kinetic('@{t1}',616,162,29,W);many(3,i=>{ring(501,227+i*69,14,Y);if(time>i+1)dot(501,227+i*69,8,G);label(['@{t2}','@{t3}','@{t4}'][i],631,237+i*69,25,W)})

```

### X25 · Weather forecast

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(grad('#457abf','#afd6ea'));dot(266,235,87,Y);rays(266,235,152,W);many(4,i=>dot(163+i*57+24*time,314+23*sin(i*3),53,W));text(Math.floor(19+7*u)+'°',654,299,141,W);label('@{t1}',648,366,37,I)

```

### X26 · Home-shopping infomercial

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#ec9ab7');burst(304,250,46,117,231,Y,13);local(294,257,.19*sin(time*3),()=>{box(-66,-123,132,246,B,20);box(-37,-156,74,37,W);label('@{t1}',0,21,38,W)});raised('@{t2}',668,174,45,W,R);text('¥ '+(199-Math.floor(100*phase(0,3))),664,353,94,I)

```

### X27 · Sports broadcast

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(G);frameBox(45,72,811,431,W,4);frameBox(855,210,65,160,W,5);line(481,75,481,498,W);ring(481,281,91,W);const x=144+748*phase(0,5),y=291+60*sin(time*3);dot(x,y,16,W);walker(Math.min(711,x-44),y+19,.82,R,I);raised(x<872?'A   0 : 0   B':'A   1 : 0   B',480,73,32,W,N)

```

### X28 · Assembly manual

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(W);many(4,i=>{const x=318+i%2*280,y=321+Math.floor(i/2)*48;frameBox(x,y,22,100,I,3)});const y=120+180*phase(1,4);frameBox(263,y,414,29,I,4);for(const x of [327,608]){line(x,y+34,x,314,I);dot(x,y+12,6,I)}ring(126,100,39,I);text('01',126,113,31,I)

```

### X29 · Whiteboard lecture

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["pen"]}
```

```js
bg('#d6c6a9')
local(480,270,-.035,()=>{
 c.shadowColor='#281b1444';c.shadowBlur=36;c.shadowOffsetY=14;box(-390,-232,780,464,grad('#fafafa','#83888e',245),14)
 box(-382,-225,764,450,'#7c8991',10)
 box(-376,-219,752,438,'#f7f6ee',8);c.shadowColor='transparent'
 for(let i=-340;i<=340;i+=20)for(let j=-180;j<=180;j+=20)dot(i,j,1.1,'#d9d8cf')
 const wipe=phase(.3,1.05)
 c.save();c.beginPath();c.rect(-10+345*wipe,-176,346,74);c.clip();text('@{t1} = @{t2} × @{t3}',156,-124,22,'#6f7f82');c.restore()
 if(time<1.06)box(-20+345*wipe,-159,60,48,'#eeab45',6)
 text('@{t4}',-155,-125,28,'#223543')
 stroke('M-272 -81 V132H292',time/1.2,'#384151',4,true)
 stroke('M-272 130L258 -19',(time-1.2)/1.4,'#549ba0',4,true)
 stroke('M-272 130C-75 99 133 64 258 -145',(time-2.6)/1.9,'#e75539',6,true)
 c.globalAlpha=phase(4.5,5.2);text('@{t5}',196,-126,22,'#e75539');text('@{t6}',252,12,22,'#398386')
})

```

### X3 · Sand art

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d99745');many(6900,(i,x,y)=>{const a=6.28*x,r=215*y;dot(480+cos(a)*r,270+sin(a)*r+19*sin(x*12),1.9,'#663519a0')});pen('M376 419Q258 114 480 215Q727 98 560 398M414 310H547',u,'#ffcc71',19);noise()

```

### X30 · Movie trailer

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(N);shade(412+137*u,227,276,'#bc6233');city(403,'#090f1a',Y);box(0,0,960,91,'#000');box(0,451,960,89,'#000');kinetic('@{t1}',480,298,79,W,.91);noise(4200)

```

### X31 · Math proof lecture

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#131b26');path('M162 415H483V131Z',W,4);ring(484,415,31,Y,4,pi,pi*1.5);many(3,i=>{c.globalAlpha=phase(i*1.3,i*1.3+1.2);text(['a = 3','b = 4','c = √(9+16) = 5'][i],681,173+i*92,38,i===2?Y:W,'Georgia')})

```

### X4 · Lyric music video

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#75385f');many(22,i=>box(98+i*35,304-92*sin(i+time*4),23,189+92*sin(i+time*4),P));raised(['@{t1}','@{t2}','@{t3}','@{t4}','@{t5}','@{t6}'][Math.floor(time)%6],480,241,98,W,I)

```

### X5 · Beat-synced footage

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
const k=Math.floor(time/.75);bg([W,P,Y][k%3]);local(480,261,k%2?.09:-.09,()=>{if(k%3===0)portrait(0,0,1.35,B,W,I);if(k%3===1)car(0,90,2.4,R);if(k%3===2)flower(0,0,184,7,R,W,time)});text('0'+k,120,467,36,I,'Menlo')

```

### X6 · UI morph

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#d7e0ed');const z=phase(.5,3);box(350-163*z,202-97*z,260+326*z,108+223*z,B,55-z*36);c.globalAlpha=1-z;label('@{t1}',480,270,31,W);c.globalAlpha=z;body(258,223,361,11,W);kinetic('@{t2}',480,178,30,W)

```

### X7 · Hero comic

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg(R);halftone('#75232a98');burst(474,254,41,184,420,Y,6);portrait(450,266,1.42,B,Y,I);path('M340 202L558 202L535 253L362 247Z',I);dot(409,226,11,W);dot(498,226,11,W);local(656,382,-.18,()=>raised('GO!',0,31,78,I,W))

```

### X8 · Scrapbook

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#b8c5aa');page(480,273,668,416,.04);photo(332,238,203,198,-.22+u*.2,()=>{box(-110,-115,222,211,Y);flower(0,0,76,6,W,G,u)});box(269,91,107,29,'#e9b877d9');body(517,207,246,13,I);kinetic('@{t1}',625,158,35,I)

```

### X9 · Torn-paper collage

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper","extras"]}
```

```js
bg('#e9b78c');city(427,I,Y);const x=148+711*u;c.beginPath();c.moveTo(0,0);many(76,(j,a)=>c.lineTo(x+a*31,j*8));c.lineTo(0,630);c.closePath();c.fillStyle=W;c.fill();c.clip();portrait(434,282,1.41,B,P,I);noise()

```

### Z1 · Ink wash

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#eee7d4');many(7,i=>ink(187+i*85,310+83*cos(i),phase(i*.45,i*.45+2)*130,'#1622360e'));bird(259+u*410,114,1,I);box(782,370,28,41,R)

```

### Z10 · Woodblock print

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#edbe84');dot(601,214,124,R);hills(293,84,u,I);hatch('#fad48f77',.6,5);many(15,(i,a,b)=>bird(a*880+u*110,76+b*142,.58,I))

many(109,(i,a,b)=>{const y=394+b*138;path('M'+a*900+' '+y+'q30 -11 88 -6','#ffe0a29c',.6+1.5*b)});many(40,(i,a,b)=>line(0,540*b,960,540*b+rand(i)*5,'#84241c44',1))

```

### Z11 · Opera masks

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#1d111d');local(480,271,.06*sin(time*4),()=>{c.scale(.89+.11*cos(time*3),1);dot(0,0,198,time%3<1.5?R:B);for(const m of [-1,1])local(0,0,0,()=>{c.scale(m,1);path('M13 25Q0 -144 155 -114L108 -35Q37 -63 13 25',W);path('M35 5Q66 -40 132 -34Q99 39 35 5',I);dot(77,-7,7,Y)});path('M-65 114Q0 59 65 114Q0 157 -65 114',I)})

```

### Z12 · Calligraphy

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#f3e8ce');const strokes=['M413 95Q585 79 705 76','M315 218Q480 182 668 184','M485 84Q462 341 246 454','M474 207Q553 397 744 430'];strokes.forEach((s,i)=>{const q=phase(i*1.25,1.2+i*1.25);if(!q)return;pen(s,q,I,15+i*3);many(16,(j,a,b)=>local(a*30-14,b*21-11,0,()=>pen(s,q*(.94+a*.06),'#19171699',1)))});box(790,380,35,47,'#bf3428');text('@{t1}',807,412,23,W,'Songti SC');noise(3500)

```

### Z13 · Ink comics

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(W);ink(688,203,176,'#20334818');many(19,i=>line(104,112+i*21,450+27*sin(time+i),244,I,1));walker(442+u*170,400,2,I,W);label('@{t1}',241,180,82,R)

```

### Z14 · Colored pencils

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#fff4e3');many(88,(i,a,b)=>{c.globalAlpha=.26;pen('M'+(210+a*12)+' 398L468 '+(99+b*14)+'L772 391L224 391',u*1.5,i%2?R:Y,2)});c.globalAlpha=1;flower(469,293,73*phase(2,5),7,G,Y,time*.14)

hatch('#3b67384a',.78,3);hatch('#bd56212e',-.3,5);noise(6000,'#693f1f36');many(95,(i,a,b)=>line(214+a*231,387-i*.19,230+a*219,379-i*.23,'#ab6731a6',1))

```

### Z15 · Watercolor science cards

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#f9f0d9');ink(310,258,155,'#79a77819');flower(295,269,119*phase(0,3),9,'#eba45c',I,u);wire('335 247L514 135H773',G,3,phase(1,4));c.globalAlpha=phase(2,4);label('@{t1}',661,216,37,G);label('@{t2} · @{t3}',660,288,21,I)

```

### Z2 · Fine brush painting

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#fff4dd');pen('M263 540Q100 125 461 90Q839 48 786 390',u*2,G,2);many(5,i=>local(234+i*125,253-153*sin(i*.82),i,()=>{let s=phase(.22+i*.44,2.36+i*.44);c.scale(s,s);many(10,j=>local(0,0,j*pi/5,()=>{const d='M0 0Q-42 -65 0 -89Q42 -65 0 0';path(d,grad('#ce7169','#ffeedc',-90));path(d,'#783c37',1);for(let k=-2;k<=2;k++)path('M0 0Q'+k*9+' -50 '+k*5+' -72','#9e635c',.56)}));dot(0,0,12,Y)}));noise()

```

### Z3 · Freehand brushwork

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#eadfca');many(4,i=>local(370+i*77,521,.07*(i-2),()=>{many(6,j=>{const f=phase(.1*j,.5+.2*j);path('M-7 '+(-80*j)+'q6 -40 0 -77h10q-4 40 2 77Z','#3c5748');box(-9,-j*80,16,2,I);many(6,l=>line(l-6,-80*j,l-4,-80*j-72,'#ffeec729',.7));local(1,-80*j,(i+j)*1.7+.1*sin(time),()=>{const s=phase(.3*j+i*.6,1.4+j*.3+i*.6);c.scale(s,s);path('M0 0Q34 -49 116 -29Q73 -35 0 0',j%2?G:I);path('M0 0Q30 -29 65 -89Q61 -27 0 0','#384e38aa')})})}));noise(2200)

```

### Z4 · Mountain and water

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#e1e5d3');many(5,i=>hills(160+i*58,78,i*4+u*i*.29,'#36646459'));wave(425,3,'#20484970');boat(243+u*459,446,.42,I,W)

```

### Z5 · Paper cutting

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"]}
```

```js
bg('#fff0ce')
const red='#b82321'
local(480,270,time*.2,()=>{
 for(let i=0;i<12;i++)local(0,0,i*pi/6,()=>{
 const s=.22+.78*phase(.06*i,2+i*.1);c.scale(s,s)
 path('M0 0L-49 -181Q-10 -185 0 -239Q10 -185 49 -181Z',red)
 path('M0 -69Q-46 -122 0 -177Q46 -122 0 -69M0 -92Q-24 -118 0 -153Q24 -118 0 -92','#fff0ce')
 path('M0 -95Q-20 -120 0 -150Q20 -120 0 -95',red)
 dot(0,-122,7,'#fff0ce')
 for(let j=0;j<4;j++)dot(-16-j*4,-87-j*19,3.4,'#fff0ce')
 })
 c.beginPath();c.arc(0,0,206,0,pi*2*phase(2,4));c.strokeStyle=red;c.lineWidth=6;c.stroke()
})
dot(480,270,65,red);dot(480,270,56,'#fff0ce')
local(480,270,0,()=>{const s=phase(3,5);c.scale(s,s);text('@{t1}',0,27,77,red,'Songti SC')})

```

### Z6 · New Year prints

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#bd2724');rays(480,270,255,Y);flower(480,270,181,10,Y,R,time*.16);label('@{t1}',480,308,95,W);many(4,i=>flower(139+i%2*680,140+253*Math.floor(i/2),68,8,W,Y,-u))

```

### Z7 · Shadow puppetry

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg(grad('#ffefae','#de8448'));local(296+230*u,254,.04*sin(time),()=>{dot(0,-88,40,I);path('M-43 -84L-57 -145L-4 -126L0 -171L28 -119L61 -126L28 -81Z',I);dot(18,-97,6,Y);path('M-26 -53H26L78 82H-72Z',I);many(5,i=>flower((i-2)*22,56,10,5,Y,R));for(const s of [-1,1]){const y=16+46*sin(time*3+s);line(s*19,-36,s*89,y,I,17);dot(s*89,y,8,Y);line(s*89,y,s*133,y-49,I,13);line(s*133,y-49,s*265,344,I);line(16*s,78,47*s+21*cos(time*3),167,I,19);dot(16*s,78,6,Y)}fan(133,-33+46*sin(time*3+1),28,83,I)});noise()

```

### Z8 · Dunhuang murals

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#ac5438');ring(494,188,131,Y,7);ring(494,188,116,Y,2);portrait(494,213,.61,G,'#e9b47d',I);many(12,i=>{const d='M-12 '+(136+i*4)+'Q270 '+(507+52*sin(time+i*.15))+' 453 '+(252+i*4)+'T993 '+(374+i*5);path(d,i%4===0?Y:i<5?'#347d7a':'#82452f',4)});many(9,i=>flower(66+i*107,437+17*sin(i+time),43,9,'#4c877d',Y,u));noise(4300)

```

### Z9 · Blue and white porcelain

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":["brush","paper"]}
```

```js
bg('#ebe9dd');path('M394 73H566Q511 156 628 239Q705 317 557 465H403Q255 317 332 239Q449 156 394 73Z',B,6);many(5,i=>flower(365+i*57,265+28*sin(i+time),32,8,B,W,u+i));many(3,i=>ring(480,355,22+i*23,B,3,0,pi))

```

### MF1 · Hand-drawn editing vignette

Original recording https://motionface.cc/?recording=bfa66bb1-df13-4166-88a0-54a8b7fd531f · https://github.com/TheSyart/xiaoke-editor

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":[]}
```

```js
{
// Logical stage: 960 by 540. All timings in seconds.
function paint(
  c,
  t,
  { title = "@{t1}", model = "Opus 5.5" } = {},
) {
  c.scale(2, 2);
  const ink = "#241e1c",
    paper = "#f8f5ed",
    red = "#c56350",
    mint = "#50bfaa",
    gold = "#ffda61",
    white = "#fffdf7";
  const { sin, cos } = Math;
  const ease = (a, b) => {
    const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const mix = (a, b, x) => a + (b - a) * x;
  function local(x, y, s, r, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(s, s);
    draw();
    c.restore();
  }
  function fill(color) {
    c.fillStyle = color;
    c.fill();
  }
  function edge(color = ink, w = 1.4) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function box(x, y, w, h, color, r = 4, l = 1) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    fill(color);
    if (l) edge(ink, l);
  }
  function dot(x, y, r, color, l = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    fill(color);
    if (l) edge(ink, l);
  }
  function line(x, y, u, v, col = ink, w = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    edge(col, w);
  }
  function label(s, x, y, size = 11, col = ink, bold = false, outline = 0) {
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font =
      (bold ? "800 " : "500 ") +
      size +
      'px "Chalkboard SE","PingFang SC",sans-serif';
    if (outline) {
      c.strokeStyle = ink;
      c.lineWidth = outline;
      c.strokeText(s, x, y);
    }
    c.fillStyle = col;
    c.fillText(s, x, y);
  }
  function star(x, y, s) {
    line(x - s, y, x + s, y, white, 1.4);
    line(x, y - s, x, y + s, white, 1.4);
  }
  c.lineJoin = c.lineCap = "round";
  box(-5, -5, 970, 550, "#f1eee5", 0, 0);
  // Layout is 960 × 540. Keys use the source's 30 fps timebase.
  const f = t * 30;
  const ramp = (a, b) => ease(a / 30, b / 30),
    between = (a, b) => f >= a && f < b;
  const pulse = (a, b, c, d) => ramp(a, b) - ramp(c, d);
  const wave = (a, b) => sin(Math.PI * ramp(a, b));
  function pose(points) {
    for (let i = 1; i < points.length; i++) {
      const [a, ...from] = points[i - 1],
        [b, ...to] = points[i];
      if (f <= b) return from.map((v, j) => mix(v, to[j], ramp(a, b)));
    }
    return points.at(-1).slice(1);
  }
  function oval(x, y, w, h, col, l = 1) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    fill(col);
    if (l) edge(ink, l);
  }
  function poly(points, col, l = 1) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    fill(col);
    if (l) edge(ink, l);
  }
  function bow(x, y, a, b, u, v, col = ink, w = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(a, b, u, v);
    edge(col, w);
  }
  function sparkle(x, y, r, col = white) {
    poly(
      [
        [x - r, y],
        [x - r * 0.22, y - r * 0.22],
        [x, y - r],
        [x + r * 0.22, y - r * 0.22],
        [x + r, y],
        [x + r * 0.22, y + r * 0.22],
        [x, y + r],
        [x - r * 0.22, y + r * 0.22],
      ],
      col,
      0,
    );
  }
  function shadow(strength = 1) {
    c.shadowColor = "rgba(68,45,34," + 0.19 * strength + ")";
    c.shadowBlur = 12;
    c.shadowOffsetY = 5;
  }
  function gloss(x, y, w, h) {
    line(x + 3, y + 3, x + w * 0.44, y + 3, "#ffffff80", 1.6);
    line(x + 2, y + 4, x + 2, y + h * 0.7, "#ffffff55", 1);
  }
  function badge(s, x, y, fillColor = white, size = 12) {
    const w = Math.max(36, Array.from(s).length * size + 16);
    local(x, y, 1, 0, () => {
      c.save();
      shadow();
      box(-w / 2, -size, w, size * 2, fillColor, size * 0.9, 1.3);
      c.restore();
      poly(
        [
          [-6, size - 1],
          [0, size + 6],
          [6, size - 1],
        ],
        fillColor,
      );
      line(-5, size - 1, 5, size - 1, fillColor, 2);
      label(s, 0, 0, size);
    });
  }
  function shout(text, x, y, size, color, amount = 1, angle = -0.1) {
    local(x, y, amount, angle, () => {
      label(text, 2, 3, size, ink, true, 5);
      label(text, 0, 0, size, color, true, 4);
    });
  }
  function reach(x, y, u, v, curve = 0) {
    for (const [col, w] of [
      [ink, 8],
      [red, 5.4],
    ])
      bow(
        x,
        y,
        (x + u) * 0.5 + curve * 0.5,
        (y + v) * 0.5 + curve,
        u,
        v,
        col,
        w,
      );
    dot(u, v, 4.6, red, 1.3);
  }
  // Xiao Ke has four little feet. The raised hands and the tools share a wrist.
  function actor(
    x,
    y,
    s,
    face = "alert",
    angle = 0,
    arms = 0,
    shades = 0,
    squish = 1,
  ) {
    local(x, y, s, angle, () => {
      c.scale(1 / squish, squish);
      for (const side of [-1, 1]) {
        if (arms)
          reach(
            26 * side,
            1,
            side * 40,
            -4 - arms * (16 + 8 * side * sin(t * 10)),
            5,
          );
        else box(side * 32 - 3, -4, 6, 9, red, 1.6, 1.2);
        for (let j = 0; j < 2; j++) {
          let left = (14 + j * 8) * side - 3.3;
          box(left, 15, 6.6, 17, red, 1.2, 1.2);
          line(left + 2, 20, left + 2, 30, "#ffaf9288", 0.9);
        }
      }
      box(-29, -19, 58, 38, red, 3.7, 1.55);
      gloss(-29, -19, 58, 36);
      for (const side of [-1, 1]) {
        const ex = side * 9;
        if (face === "joy") bow(ex - 3.8, -3, ex, -9, ex + 3.8, -3, ink, 1.65);
        else if (face === "star") {
          sparkle(ex, -5, 6.9, ink);
          sparkle(ex, -5, 5, gold);
        } else if (face === "angry")
          line(ex - side * 3, -5, ex + side * 4, -7, ink, 2.4);
        else if (face === "shock") {
          oval(ex, -6, 4.5, 6, white, 1.3);
          dot(ex + 1, -6, 2, ink, 0);
        } else if (face === "ouch") {
          line(ex - side * 3, -8, ex + side * 3, -4, ink, 2);
          line(ex - side * 3, 0, ex + side * 3, -4, ink, 2);
        } else {
          oval(ex, -6, 1.9, 4, ink, 0);
          dot(ex + 0.35, -7.3, 0.8, white, 0);
        }
      }
      if (shades)
        local(0, -7 - 17 * (shades - 1), 1, 0, () => {
          box(-19, -2, 38, 2, ink);
          for (const x of [-10, 10]) {
            box(x - 9, -2, 18, 8, "#120f12", [1, 1, 6, 6]);
            line(x - 5, 0, x - 1, 0, white, 0.9);
          }
        });
    });
  }
  function skyline() {
    const g = c.createRadialGradient(37, -50, 3, 37, -50, 34);
    g.addColorStop(0, "#ffda6688");
    g.addColorStop(1, "#ffda6600");
    dot(37, -50, 34, g, 0);
    c.beginPath();
    c.arc(35, -51, 15, 0.19, 4.35);
    c.bezierCurveTo(28, -55, 39, -43, 50, -48);
    fill("#fbd072");
    edge();
    bow(24, -54, 25, -61, 28, -61, white, 1);
    for (let j = 0; j < 27; j++)
      sparkle(
        63 * sin(43 * j),
        -48 + 54 * cos(j * 13),
        0.5 + (j % 7 === 0 ? 3 : 1) * (0.6 + 0.4 * sin(j + t * 6)),
      );
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < 9; j++) {
        const a = j * 17 - 75 + k * 6,
          b = 7 + 13 * sin(9 * j + 2 * k) + k * 18;
        if (!k && j % 2) box(a + 5, b - 5, 7, 7, "#484574", 0.8);
        box(a, b, 18, 120, k ? "#27263b" : "#3d3e66", 1.4, 1.1);
        for (let n = 0; n < 24; n++) {
          const lit = sin(j * 5 + n * 6.7 + k) > 0.1;
          box(
            a + 3 + (n % 3) * 4.4,
            b + 4 + Math.floor(n / 3) * 10,
            2.7,
            4,
            lit ? "#ffd97e" : "#575568",
            0,
            0,
          );
        }
      }
  }
  function ramen() {
    box(-70, 29, 140, 100, "#efbd83", 0, 0);
    for (let j = 0; j < 14; j++)
      line(
        -62 + 21 * (j % 4),
        32 + j * 6,
        26 + 11 * (j % 5),
        32 + j * 6,
        "#c9966455",
        0.65,
      );
    for (let j = -2; j <= 2; j++) {
      box(
        j * 28 - 14,
        -110,
        28,
        38,
        j % 2 ? "#354481" : "#43549c",
        [0, 0, 2, 2],
        1,
      );
      label(["●", "@{t2}", "@{t3}", "●", ""][j + 2], j * 28, -89, 12, white, true);
    }
    oval(0, 51, 36, 3, "#ab713866", 0);
    c.beginPath();
    c.moveTo(-50, 2);
    c.quadraticCurveTo(-46, 48, 0, 48);
    c.quadraticCurveTo(45, 48, 50, 2);
    fill("#fffaf2");
    edge();
    box(-22, 44, 44, 5, white, 1);
    bow(-46, 18, 0, 34, 46, 18, "#ef969c", 10);
    for (let j = -5; j <= 5; j++) {
      let y = 24 - (6 * j * j) / 25;
      box(j * 8 - 3, y - 3, 6, 6, "#d97883", 0, 0);
      line(j * 8 - 2, y - 2, j * 8 + 1, y - 2, white);
      line(j * 8 + 1, y - 2, j * 8 + 1, y + 1, white);
    }
    oval(0, 1, 51, 14, white, 1.4);
    oval(0, 2, 46, 10, "#8e5335");
    for (let j = 0; j < 18; j++)
      oval(
        36 * sin(j * 2),
        3 + 5 * cos(j * 13),
        3,
        1.45,
        ["#e9d48a", "#72a14c", "#fcc258"][j % 3],
        0.45,
      );
    local(16, -10, 1, 0.14, () => box(-9, -10, 18, 20, "#37442f", 0.4));
    oval(-23, 6, 10, 5, white);
    oval(-23, 6, 6, 3, gold, 0.6);
    oval(26, 6, 9, 5, white);
    label("◎", 26, 6, 8, "#e66989");
    oval(-19, -3, 11, 4, "#ee7b86");
    const y = -31 + 3 * sin(t * 5);
    for (let j = 0; j < 2; j++) {
      line(2, y + j * 3, 69, -88 + j * 9, ink, 3.4);
      line(2, y + j * 3, 69, -88 + j * 9, "#d6a362", 1.8);
    }
    for (let j = -3; j < 4; j++)
      bow(j + 1, y, j * 1.5, -8, j * 2.5, 5, "#ffe19f", 1.4);
    for (let j = 0; j < 3; j++)
      bow(
        -22 + j * 13,
        -17,
        -30 + j * 15 + 6 * sin(t * 6),
        -28,
        -20 + j * 12,
        -39 - j * 4,
        "#ffffff8c",
        1.3,
      );
  }
  function dog() {
    for (let j = 0; j < 90; j++)
      dot(65 * cos(7 * j), 102 * sin(8 * j), 1.25, "#ffffff92", 0);
    for (const sign of [-1, 1]) {
      c.save();
      c.globalAlpha = 0.5 + 0.5 * cos(5 * t + sign * 1.8);
      local(sign * 46, -48 + 8 * sign + 4 * sin(5 * t), 1, sign * 0.3, () =>
        label("♥", 0, 0, 21, "#ed7395", true, 2.5),
      );
      c.restore();
    }
    const fur = "#dc9452";
    oval(40, 29, 14, 14, fur, 1.5);
    dot(37, 29, 5, white, 0);
    box(-47, 31, 94, 100, fur, [31, 31, 2, 2], 1.5);
    oval(0, 73, 29, 32, "#fffbf5", 0);
    bow(-27, 38, 0, 49, 27, 38, ink, 7);
    bow(-27, 38, 0, 49, 27, 38, "#d43e49", 4);
    dot(1, 48, 4, gold);
    local(0, 0.5 + 3 * sin(5 * t), 1, 0.22 * cos(5 * t - 0.8), () => {
      for (const a of [-1, 1]) {
        poly(
          [
            [a * 40, -9],
            [a * 34, -52],
            [a * 9, -29],
          ],
          fur,
          1.6,
        );
        poly(
          [
            [a * 36, -14],
            [a * 33, -45],
            [a * 12, -25],
          ],
          "#f3b5a5",
          0,
        );
      }
      oval(0, 3, 44, 37, fur, 1.6);
      c.save();
      c.clip();
      oval(0, 29, 48, 19, "#fffaf8", 0);
      c.restore();
      for (const a of [-1, 1]) {
        oval(26 * a, 21, 5, 3, "#faafbd", 0);
        oval(16 * a, -9, 3.5, 2.2, white, 0);
        if (cos(5 * t - 0.8) > 0.1)
          bow(a * 15 - 4, 5, a * 15, -1, a * 15 + 4, 5, ink, 1.7);
        else dot(a * 15, 4, 2.1, ink, 0);
      }
      oval(0, 12, 3, 2, ink);
      if (sin(5 * t) > 0) oval(0, 21, 2.8, 3.6, "#ed7992");
      for (const a of [-1, 1]) bow(0, 14, a * 2, 20, a * 6, 16, ink, 1.4);
    });
  }
  function disco() {
    for (let j = -4; j <= 4; j++) {
      let offset = sin(t * 4) * 23;
      poly(
        [
          [0, -73],
          [j * 40 + offset, 36],
          [j * 40 + 20 + offset, 36],
        ],
        "#fff7fd35",
        0,
      );
    }
    box(-70, 34, 140, 80, "#292a55", 0, 0);
    for (let j = 0; j < 5; j++)
      for (let k = -8; k < 8; k++) {
        const w = 10 + j * 4,
          h = 10 + (j + 1) * 4,
          y = 34 + j * (j + 10),
          z = 34 + (j + 1) * (j + 11);
        poly(
          [
            [k * w, y],
            [(k + 1) * w, y],
            [(k + 1) * h, z],
            [k * h, z],
          ],
          ["#494688", "#31325f", "#6870b0", "#37336d", "#8492cc", "#3e5284"][
            Math.abs(k + 2 * j + Math.floor(t * 3)) % 6
          ],
          0,
        );
      }
    line(0, -108, 0, -75);
    dot(0, -76, 14, "#bdaeed");
    for (let i = -2; i <= 2; i++) {
      line(-10, -76 + i * 4, 10, -76 + i * 4, "#ffffff80", 0.65);
      line(i * 4, -87, i * 4, -65, "#ffffff80", 0.65);
    }
    sparkle(-6, -81, 5);
    oval(0, 56, 29, 3, "#111338b8", 0);
    for (let j = 0; j < 14; j++)
      sparkle(
        63 * sin(j * 13),
        -43 + 50 * cos(j * 8),
        1.4 + sin(6 * t + j) * (j % 3),
        j % 3 ? white : gold,
      );
    actor(
      4 * sin(t * 7),
      25 + 5 * cos(12 * t),
      1,
      "joy",
      0.13 * sin(10 * t + 3.14),
      1,
    );
  }
  const art = [skyline, ramen, dog, disco];
  function picture(i, x, y, w, h, fit = false) {
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, fit ? 11 : 3);
    c.clip();
    c.translate(x + w / 2, y + h / 2);
    if (fit) c.scale(w / 132, h / 208);
    else c.scale(w / 134, h / 123);
    const g = c.createLinearGradient(0, -102, 0, 102);
    g.addColorStop(0, ["#212642", "#ffeeae", "#c0f1df", "#6a65bf"][i]);
    g.addColorStop(0.63, ["#706699", "#fce4ac", "#c1eee2", "#df96c8"][i]);
    g.addColorStop(1, ["#b56989", "#dba068", "#95dbcc", "#a889bc"][i]);
    box(-68, -110, 136, 220, g, 0, 0);
    if (!fit && i === 0) c.translate(0, -5);
    if (!fit && i === 3) c.translate(0, -1);
    art[i]();
    c.restore();
  }
  function opening() {
    const [x, y, s, tilt] = pose([
      [0, 480, 260, 1, 0],
      [19, 480, 260, 1, 0],
      [20, 458, 242, 0.96, -0.015],
      [21, 380, 155, 0.81, -0.05],
      [22, 301, 69, 0.64, -0.072],
      [23, 233, 34, 0.51, -0.04],
      [24, 209, 27, 0.45, 0],
      [27, 209, 27, 0.45, 0],
      [30, 137, 13, 0, 0.05],
    ]);
    local(x, y, s, tilt, () => {
      box(-242, -71, 490, 150, "#00000024", 5, 0);
      box(-245, -76, 490, 150, white, 5, 1.3);
      box(-245, -76, 490, 22, paper, [5, 5, 0, 0]);
      [red, gold, mint].forEach((col, i) => dot(-230 + 12 * i, -65, 3.6, col));
      label("@{t4}.js — @{t5}", 0, -65, 10, "#999");
      let n = Math.floor(51 * Math.min(1, f / 18)),
        cursor = true;
      const rows = [
        ["const ", "@{t6}", " = ", "@{t4}", ".@{t7}()"],
        ["@{t6}", ".@{t8}(", "@{t9}", ")"],
        ["@{t4}", ".@{t10}()"],
      ];
      rows.forEach((row, i) => {
        let left = -202,
          y = -22 + i * 35;
        label(i + 1, -224, y, 13, "#999");
        for (const part of row) {
          const str = part.slice(0, Math.max(0, n));
          n -= part.length;
          const col =
            part === "@{t4}"
              ? red
              : part === "@{t6}"
                ? "#368d83"
                : part.startsWith("@{t11}")
                  ? "#bd8326"
                  : part === "const "
                    ? "#7364be"
                    : ink;
          c.font = '20px "PingFang SC",sans-serif';
          c.textAlign = "left";
          c.fillStyle = col;
          c.fillText(str, left, y);
          left += c.measureText(str).width;
        }
        if (cursor && (n <= 0 || i === 2)) {
          box(left + 2, y - 9, 4, 20, red, 0, 0);
          cursor = false;
        }
      });
      if (f >= 20)
        for (let k = 0; k < 3; k++)
          line(119, 90 + 14 * k, 150, 110 + 14 * k, ink, 2);
    });
  }
  const captions = "@{t12}",
    names = ["@{t13}.mp4", "@{t14}.mp4", "@{t15}.mov", "@{t16}.mp4"];
  const completed = f >= 782,
    hot = pulse(501, 514, 550, 555),
    flash = ramp(478, 495) * 0.7;
  const shade = pulse(550, 553, 555, 557),
    scaleUp = ramp(557, 587) * 0.6;
  const captionsAt = () =>
    captions.slice(0, Math.max(0, Math.floor((f - 375) / 4.9)));
  function phone(x, y, s, end = false) {
    local(x, y, s, 0, () => {
      c.save();
      shadow(1.5);
      box(-73, -111, 146, 222, "#1e1a19", 16, 2);
      c.restore();
      box(-76, -64, 4, 13, ink, 1);
      box(-76, -42, 4, 13, ink, 1);
      box(72, -50, 4, 22, ink, 1);
      let clip =
        f < 74
          ? -1
          : f < 165
            ? 0
            : f < 291
              ? 1
              : f < 298
                ? 0
                : f < 326
                  ? 1
                  : f < 351
                    ? 2
                    : f < 375
                      ? 3
                      : f < 458
                        ? 2
                        : f < 465
                          ? 0
                          : f < 662
                            ? 3
                            : f < 669
                              ? 2
                              : f < 793
                                ? 3
                                : f < 813
                                  ? 0
                                  : f < 826
                                    ? 1
                                    : f < 840
                                      ? 2
                                      : 3;
      if (clip >= 0) {
        c.save();
        c.beginPath();
        c.roundRect(-66, -104, 132, 208, 11);
        c.clip();
        const unfocused = between(174, 218);
        if (unfocused) c.filter = "grayscale(1) blur(6px)";
        const spin = pulse(290, 295, 295, 302);
        const grow = pulse(323, 326, 326, 331) + pulse(347, 351, 351, 355);
        const zoom =
          1 - 0.73 * spin + 0.27 * grow + scaleUp * 0.15 * wave(590, 605);
        local(0, 0, zoom, spin * 3.02, () =>
          picture(clip, -66, -104, 132, 208, true),
        );
        c.restore();
        if (unfocused) {
          box(-66, -104, 132, 208, "#32323b59", 11, 0);
          for (const a of [-1, 1])
            for (const b of [-1, 1]) {
              line(55 * a, 91 * b, 45 * a, 91 * b, white, 1);
              line(55 * a, 91 * b, 55 * a, 81 * b, white, 1);
            }
          c.beginPath();
          c.arc(0, -10, 11, t * 10, t * 10 + 5.45);
          edge(white, 1.8);
          label("@{t17}", 0, 9, 8, white);
        }
        if (between(377, 458) || (clip === 2 && f > 660)) {
          shout(captionsAt(), 0, 42, 15, gold, 1, 0);
        }
        if (end) {
          if (f >= 858)
            shout(
              "@{t18}",
              -2,
              -40,
              23,
              gold,
              1 + 0.16 * wave(858, 866),
              -0.18,
            );
          dot(52, -54, 7, red, 0.6);
          label("••", 52, -54, 6);
          label("♥", 51, -30, 14, "#fd7094", true, 1.4);
          label("10.2w", 51, -18, 6, white);
          label("▣", 51, -6, 13, white, true, 1.5);
          label("2333", 51, 4, 5.5, white);
          label("➦", 51, 16, 13, white, true, 1.4);
          label("99+", 51, 28, 6, white);
          label("@@{t4} · " + model, -24, 79, 7.4, white);
          label("#AI@{t19} #" + title, -20, 91, 5, white);
        }
      }
      box(-11, -99, 22, 5, "#090909", 3);
    });
  }
  function header() {
    box(20, 10, 920, 32, white, 7, 1.35);
    [red, gold, mint].forEach((a, j) => dot(33 + 11 * j, 26, 3.7, a));
    local(80, 25, 0.24, 0, () => {
      actor(0, 0, 1, "joy");
      for (let k = -1; k <= 1; k++) line(k * 16, -40, k * 16 + 4, -27, ink, 3);
    });
    label("@{t20}_@{t21}_@{t22}(3).mp4", 208, 26, 13);
    box(424, 14, 111, 24, ink);
    label(
      "00:00:" +
        String(Math.floor(t)).padStart(2, "0") +
        ":" +
        String(Math.floor(f + 0.01) % 30).padStart(2, "0"),
      480,
      26,
      12,
      white,
    );
    label("· @{t23}", 578, 26, 9, "#918b82");
    box(744, 16, 44, 19, "#f4f0dd");
    label("1080p", 766, 26, 11);
    const render = f >= 719 && !completed;
    box(798, 17, 132, 23, ink, 6);
    box(
      798,
      14,
      132,
      23,
      render ? "#fdcf68" : completed ? "#8ecb91" : "#74bfb5",
      6,
    );
    if (render) {
      for (let k = 0; k < 12; k++)
        line(800 + 10 * k, 33, 811 + 10 * k, 17, "#ffecab62", 5);
      const progress =
        f < 744
          ? Math.floor(ramp(719, 740) * 99)
          : f < 760
            ? "99.9"
            : f < 772
              ? "99.99"
              : "99.999";
      label("@{t24} " + progress + "%", 864, 26, 11);
    } else label(completed ? "@{t25} ✓" : "⬆  @{t26}", 864, 26, 13, white, true);
  }
  function browser() {
    box(20, 51, 190, 234, white, 6, 1.25);
    const tab = f < 261 ? 0 : f < 360 ? 1 : 2;
    ["@{t27}", "@{t28}", "@{t29}"].forEach((s, i) => {
      box(
        29 + i * 58,
        57,
        53,
        19,
        i === tab ? "#ebc65c" : paper,
        4,
        i === tab ? 1.25 : 0.6,
      );
      label(s, 56 + i * 58, 67, 11, i === tab ? ink : "#797468", i === tab);
    });
    if (!tab) {
      for (let j = 0; j < 6; j++) {
        const x = 30 + (j % 2) * 89,
          y = 84 + Math.floor(j / 2) * 68;
        if (j <= 3) {
          picture(j, x, y, 81, 47);
          box(x, y, 81, 47, "#fff0");
          box(x + 54, y + 35, 26, 11, "#211d1a99", 2, 0);
          label(["2.4s", "4.6s", "2.4s", "2.8s"][j], x + 67, y + 40, 7, white);
          label(names[j], x + 40, y + 56, 9);
        } else {
          c.save();
          c.setLineDash([2, 3]);
          c.beginPath();
          c.roundRect(x, y, 81, 45, 5);
          edge("#b9b2a9", 0.75);
          c.restore();
          label("+", x + 40, y + 22, 17, "#a99e95");
          label("@{t30}", x + 40, y + 55, 8, "#afa89e");
        }
      }
    } else if (tab === 1) {
      for (let j = 0; j < 6; j++) {
        const x = 30 + (j % 2) * 86,
          y = 84 + Math.floor(j / 2) * 65;
        c.save();
        if (
          (j === 0 && f >= 283) ||
          (j === 1 && f >= 313) ||
          (j === 2 && f >= 338)
        )
          c.globalAlpha = 0.45;
        box(x + 1, y + 2, 78, 43, ink);
        box(
          x,
          y,
          78,
          42,
          ["#dcd6f3", "#cef1e5", "#f2dae7", "#d8edfa", "#faebc1", "#efeae3"][j],
          3,
          1.3,
        );
        label(
          ["◕", "▤", "▣", "⊕", "➠", "◧"][j],
          x + 39,
          y + 20,
          21,
          j % 2 ? white : mint,
          true,
          1.2,
        );
        label(
          ["@{t31}", "@{t32}", "@{t33}", "@{t34}", "@{t35}", "@{t36}"][j],
          x + 39,
          y + 52,
          10,
        );
        c.restore();
      }
    } else
      ["@{t37}", "@{t38}", "@{t39} NEON"].forEach((s, j) => {
        box(30, 84 + 63 * j, 170, 55, ["#fff5cf", "#fce4ed", "#2e2438"][j]);
        label(["@{t40}", "@{t41}", "@{t39}"][j], 47, 93, 7, "#999");
        if (j === 1) box(75, 162, 79, 24, white, 13, 0.45);
        c.save();
        if (j === 2) {
          c.shadowColor = "#e494ff";
          c.shadowBlur = 13;
        }
        label(
          s,
          115,
          111 + 63 * j,
          16,
          [gold, "#cd7099", white][j],
          true,
          j ? 0 : 1.7,
        );
        c.restore();
      });
  }
  const saturation = 0.333 + 0.667 * ramp(501, 514) - 0.634 * ramp(549, 557);
  function settings() {
    box(750, 51, 189, 234, white, 7, 1.3);
    label("@{t42}", 777, 70, 14, ink, true);
    sparkle(806, 70, 9, ink);
    sparkle(806, 70, 6, gold);
    line(764, 87, 926, 87, "#cac4bc");
    ["@{t43}", "@{t44}", "@{t45}", "@{t46}"].forEach((s, j) => {
      const y = 117 + 45 * j,
        p = [flash, saturation, scaleUp, 0.5][j],
        maxed = j === 1 && p > 0.98;
      label(s, 765 + s.length * 5, y - 17, 10);
      label(
        j === 3
          ? "1.0x"
          : maxed
            ? "@{t47}!!"
            : Math.round(p * (j === 1 ? 300 : 100)) + "%",
        908,
        y - 17,
        10,
        maxed ? red : "#766e62",
        maxed,
      );
      box(766, y - 3, 157, 6, "#e5e0d6", 3, 0.8);
      if (p > 0) box(766, y - 3, p * 157, 6, maxed ? red : "#73b9aa", 3, 0.65);
      dot(766 + p * 157, y, 7.2, white);
      dot(766 + p * 157, y, 1.15, ink, 0);
    });
  }
  // Source clips are cut at the blade, then the empty range ripples shut.
  const arrival = [77, 90, 103, 116],
    origins = [75, 203, 446, 574],
    widths = [126, 241, 126, 147];
  function clip(i, x, w) {
    c.save();
    c.beginPath();
    c.roundRect(x, 364, w, 49, 4);
    c.clip();
    for (let dx = 0; dx < w; dx += 48) picture(i, x + dx, 364, 48, 49);
    c.restore();
    box(x, 364, w, 49, "#0000", 4, 1.35);
    box(x + 3, 367, 44, 11, "#fffffff0", 2, 0);
    label(names[i], x + 25, 372, 7);
  }
  function scrap(x, y) {
    box(x, y, 95, 49, "#77716a", 2, 1);
    c.save();
    c.clip();
    for (let i = -5; i < 12; i++)
      line(x + i * 9, y + 50, x + i * 9 + 48, y, "#332e2688", 0.85);
    for (let k = 0; k < 2; k++)
      local(x + 26 + 42 * k, y + 25, 0.9, -0.83, () => {
        box(-12, -4, 24, 8, "#706e63", 2);
        line(-8, -2, 7, 2);
      });
    c.restore();
  }
  const cut = 95 * ramp(224, 234);
  function pin(x, y, i) {
    dot(x, y, 8.6, ["#c4e3f0", "#d2efdc", "#e7c5e1"][i]);
    label(["◔", "▤", "▣"][i], x, y, 9);
  }
  function timeline() {
    box(20, 295, 919, 231, "#fcf9f2", 6, 1.25);
    for (let j = 0; j <= 32; j++) {
      const x = 75 + j * 26.3;
      line(x, 325, x, j % 4 ? 322 : 316, ink, 0.7);
      if (!(j % 4)) label("0:" + String(j / 2).padStart(2, "0"), x, 307, 9);
    }
    line(63, 325, 931, 325, ink, 0.85);
    ["T", "▶", "♫"].forEach((s, j) => {
      const y = [334, 364, 422][j],
        h = [22, 49, 29][j];
      box(28, y, 31, h, ["#f9f0c6", "#daf2e7", "#eae6f7"][j], 4, 1.3);
      label(s, 43, y + h / 2, 12, ink, true);
      box(66, y, 864, h, "#f1eee7", 4, 0);
    });
    for (let j = 0; j < 4; j++) {
      if (f < arrival[j]) continue;
      if (j === 1 && f >= 217) {
        clip(1, 203, 94);
        clip(1, 394 - cut, 50);
      } else clip(j, origins[j] - (j > 1 ? cut : 0), widths[j]);
      if (j === 1 && f < 217) scrap(298, 364);
    }
    for (let j = 0; j < 3; j++)
      if (f >= [290, 323, 346][j]) pin([202, 350, 478][j], 388, j);
    if (f >= 375) {
      box(350, 334, 128, 15, "#efc857", 3);
      label("T  " + captionsAt(), 397, 341, 8);
    }
    if (f >= 124) {
      const w = 770 * ramp(123, 134);
      box(75, 422, w, 29, "#ebe7fa", 4);
      for (let j = 3; j < w - 2; j += 1.85) {
        const h =
          3 +
          8 *
            Math.abs(
              sin(j * 0.049) * 0.38 + cos(j * 0.123) * 0.21 + sin(j * 2) * 0.41,
            );
        line(75 + j, 437 - h, 75 + j, 437 + h, "#9783babb", 0.9);
      }
      box(77, 423, 67, 11, white, 2, 0);
      label("♫ bgm_@{t4}.wav", 111, 429, 7);
    }
    if (f > 630) {
      box(852, 422, 72, 29, gold);
      label("▼  @{t48}", 888, 437, 11, ink, true);
      for (let j = 0; j < 33 * ramp(635, 651); j++) {
        const x = 75 + 26 * j;
        poly(
          [
            [x - 4, 459],
            [x + 4, 459],
            [x, 465],
          ],
          gold,
          0.7,
        );
      }
    }
    c.save();
    c.setLineDash([1, 4]);
    line(67, 469, 928, 469, "#bcb2a6", 0.65);
    c.restore();
    label("−", 43, 509, 12, "#918777");
    line(54, 509, 118, 509, "#a89f93", 0.8);
    dot(80, 509, 3.5, white, 0.55);
    label("+", 126, 509, 11, "#918777");
    label(
      "@{t49} " +
        arrival.filter((a) => a <= f).length +
        " · @{t50} 0:" +
        (f < 78 ? "00.0" : f < 228 ? "12.2" : "10.5"),
      884,
      509,
      7,
      "#948c80",
    );
    const [needle] = pose([
      [0, 75],
      [149, 75],
      [174, 308],
      [232, 308],
      [289, 308],
      [293, 196],
      [301, 208],
      [318, 208],
      [327, 350],
      [340, 350],
      [352, 480],
      [366, 480],
      [380, 411],
      [456, 411],
      [478, 480],
      [602, 480],
      [620, 480],
      [650, 480],
      [662, 460],
      [666, 470],
      [680, 481],
      [707, 626],
    ]);
    line(needle, 305, needle, 472, "#c73741", 1.2);
    poly(
      [
        [needle - 5, 301],
        [needle + 5, 301],
        [needle + 5, 309],
        [needle, 314],
        [needle - 5, 309],
      ],
      "#e4565b",
      1,
    );
  }
  function dust(x, y, n) {
    if (n <= 0 || n >= 1) return;
    c.save();
    c.globalAlpha = 1 - n;
    for (let k = 0; k < 8; k++)
      dot(
        x + cos(k * 7) * (10 + 28 * n),
        y - 15 * n + sin(13 * k) * 4,
        3 + (k % 3) * 2,
        white,
        0.7,
      );
    c.restore();
  }
  function dragClips() {
    for (let j = 0; j < 4; j++) {
      const drop = arrival[j],
        x = origins[j] + widths[j] / 2;
      const paths = [
        [
          [66, 70, 108],
          [68, 73, 185],
          [71, 102, 304],
          [74, 118, 370],
          [77, x, 389],
        ],
        [
          [80, 157, 108],
          [85, 255, 214],
          [90, x, 389],
        ],
        [
          [92, 68, 173],
          [95, 178, 230],
          [100, 339, 186],
          [103, x, 389],
        ],
        [
          [105, 159, 173],
          [108, 203, 247],
          [111, 298, 195],
          [114, 420, 184],
          [116, x, 389],
        ],
      ];
      if (between(drop - 13, drop)) {
        for (let k = 3; k >= 0; k--) {
          const delay = k * 1.1;
          const p = ramp(paths[j][0][0] + delay, drop + delay);
          const [xx, yy] = pose(paths[j].map(([n, x, y]) => [n + delay, x, y]));
          if (!p) continue;
          c.save();
          c.globalAlpha = k ? 0.13 : 1;
          local(xx, yy, 1, (j === 0 ? -0.14 : -0.45) * sin(p * 3.14), () => {
            picture(j, -31, -19, 62, 38);
            box(-31, -19, 62, 38, "#fff0", 3);
          });
          c.restore();
        }
      }
      dust(x, 410, (f - drop) / 9);
    }
  }
  function cuttingRoom() {
    if (between(176, 200)) badge("@{t51} zzz", 350, 344, white, 11);
    if (between(217, 227)) {
      const p = ramp(217, 225);
      local(
        mix(346, 409, p),
        388 - 29 * wave(217, 223) + 67 * p,
        1 - 0.65 * p,
        -p * 1.3,
        () => scrap(-47, -24),
      );
    }
    if (between(216, 246)) {
      local(
        395,
        452 + 95 * (1 - pulse(216, 221, 241, 246)),
        1,
        0.04 * sin(f),
        () => {
          poly(
            [
              [-27, -27],
              [27, -27],
              [21, 28],
              [-21, 28],
            ],
            "#a2a2ac",
            2,
          );
          for (let j = -1; j < 2; j++)
            line(j * 13, -22, j * 11, 24, "#ccccd2", 4);
          oval(0, 28, 21, 3, "#86868d");
          local(0, -29 - 15 * wave(216, 225), 1, -0.75 * wave(216, 225), () => {
            box(-7, -11, 14, 6, "#aba9ab", 2, 1.6);
            oval(0, -2, 30, 5, "#b4b3bd", 1.75);
            box(-30, -2, 60, 4, "#86878c", 0.75);
          });
        },
      );
      if (between(223, 241))
        shout("@{t52}!", 479, 462, 24, gold, 1 + 0.18 * wave(223, 230));
      if (f >= 230) badge("@{t53}~", 444, 427, white, 7);
    }
    for (const [start, x] of [
      [202, 302],
      [211, 406],
    ]) {
      const k = pulse(start, start + 3, start + 8, start + 16);
      if (k) {
        c.save();
        c.globalAlpha = k;
        shout(
          "@{t54}!",
          x,
          306 - 10 * ramp(start, start + 10),
          23,
          "#f8abc4",
          k,
          start === 202 ? -0.23 : 0.25,
        );
        c.restore();
      }
    }
  }
  function transitions() {
    for (let j = 0; j < 3; j++) {
      const start = [277, 310, 335][j],
        end = [290, 323, 346][j],
        p = ramp(start, end);
      if (!p || p === 1) continue;
      const x = mix([64, 156, 68][j], [202, 350, 478][j], p),
        y = mix([103, 102, 168][j], 388, p) - 126 * sin(p * 3.14);
      for (let i = 1; i < 7; i++) dot(x - i * 4, y - i * 4, 1, "#bdb8a8", 0);
      pin(x, y, j);
    }
    const k = pulse(289, 294, 317, 322);
    if (k) shout("@{t55}!", 286, 239, 21, "#6ebeb0", k);
    const p = ramp(364, 375);
    if (p && p < 1)
      local(
        mix(118, 414, p),
        mix(114, 342, p) - 44 * sin(p * 3.14),
        1,
        -0.2 * sin(p * 3.14),
        () => {
          box(-37, -10, 74, 20, "#f6e6b0");
          label("@{t37}", 0, 0, 11, gold, true, 1);
        },
      );
  }
  function undo() {
    const pop = pulse(412, 417, 466, 472);
    if (pop) {
      const press = wave(421, 434) + wave(442, 454);
      local(263, 409 + 6 * press, pop, 0, () => {
        box(-58, -30, 116, 66, "#c2bcaf", 8, 1.5);
        box(-58, -36, 116, 66, white, 8, 1.5);
        label("Ctrl+Z", 0, -3, 26, ink, true, 0.9);
      });
      const amount = pulse(421, 425, 444, 451);
      if (amount) shout("@{t56}!", 256, 253, 23, mint, amount);
      dust(263, 355, (f - 425) / 10);
      dust(263, 355, (f - 447) / 8);
    }
    if (between(448, 474))
      local(622, 176, pulse(448, 452, 467, 474), -0.15, () => {
        c.beginPath();
        c.roundRect(-51, -21, 102, 42, 5);
        edge("#70ac8d", 1.5);
        c.beginPath();
        c.roundRect(-47, -17, 94, 34, 3);
        edge("#70ac8d", 0.7);
        label("@{t57} @{t58} @{t59}", 0, 1, 18, "#70ac8d", true, 0.01);
      });
  }
  function performance() {
    if (f < 45 || f >= 807) return;
    const [x, y] = pose([
      [45, 148, -50],
      [52, 150, 265],
      [56, 150, 340],
      [61, 150, 332],
      [79, 151, 332],
      [158, 151, 332],
      [171, 147, 332],
      [416, 147, 332],
      [425, 263, 351],
      [430, 263, 351],
      [436, 263, 332],
      [442, 263, 335],
      [448, 263, 351],
      [452, 263, 351],
      [467, 355, 332],
      [479, 415, 323],
      [593, 415, 323],
      [611, 415, 386],
      [657, 415, 386],
      [671, 475, 405],
      [684, 519, 429],
      [697, 605, 387],
      [709, 699, 325],
      [794, 699, 325],
      [806, 763, 393],
    ]);
    const hop =
      wave(416, 426) * 78 +
      wave(452, 467) * 62 +
      wave(592, 610) * 57 +
      wave(696, 709) * 102 +
      wave(741, 757) * 45;
    const ay = y - hop - 19 * wave(434, 447) - 37 * wave(782, 794);
    const sq =
      1 +
      0.42 * wave(45, 54) -
      0.26 * wave(54, 60) -
      0.17 * wave(423, 429) -
      0.15 * wave(446, 451) -
      0.17 * wave(706, 712);
    const gaze =
      between(51, 57) || between(413, 427) || between(537, 543)
        ? "shock"
        : between(63, 73) ||
            between(491, 504) ||
            between(518, 537) ||
            between(651, 662) ||
            between(718, 743)
          ? "star"
          : between(146, 164) ||
              between(202, 223) ||
              between(406, 414) ||
              between(504, 518)
            ? "angry"
            : between(771, 783)
              ? "ouch"
              : between(129, 146) ||
                  between(232, 254) ||
                  between(561, 695) ||
                  between(782, 799)
                ? "joy"
                : "alert";
    const glasses = f < 541 ? 0 : between(541, 559) || f >= 802 ? 1 : 2;
    const up =
      between(139, 146) ||
      between(597, 607) ||
      between(698, 706) ||
      between(782, 799);
    if (between(663, 694)) {
      for (let sign of [-1, 1]) {
        const a = x + sign * 15;
        poly(
          [
            [a - 6, ay + 25],
            [a + 6, ay + 25],
            [a, ay + 48 + 10 * sin(f)],
          ],
          "#fe9855",
          0,
        );
        line(a, ay + 26, a, ay + 48, gold, 2);
      }
      dust(x, ay + 31, (f % 6) / 6);
    }
    actor(
      x,
      ay,
      1,
      gaze,
      between(771, 782) ? -0.36 : 0,
      up ? 1 : 0,
      glasses,
      sq,
    );
    function hand(u, v, p = 1, curve = -20, side = Math.sign(u - x) || 1) {
      if (!p) return;
      const shoulder = x + side * 27;
      reach(shoulder, ay, mix(shoulder, u, p), mix(ay, v, p), curve * p);
    }
    for (let j = 0; j < 4; j++) {
      const n = [66, 80, 92, 105][j];
      hand(
        70 + (j % 2) * 89,
        j < 2 ? 108 : 175,
        pulse(n - 6, n - 3, n, n + 3),
        j % 2 ? 22 : -19,
        j % 2 ? 1 : -1,
      );
    }
    if (between(422, 430)) shout("?", x + 9, ay - 38, 16, gold);
    if (between(59, 81)) badge("@{t60} @{t61} @{t62}", 151, 281, white, 13);
    if (between(147, 164))
      hand(mix(75, 272, ramp(149, 164)), 305, pulse(147, 150, 161, 164), 7, -1);
    if (between(197, 220)) {
      const end = f < 210 ? 301 : 399,
        h = 349 + 69 * ramp(f < 210 ? 201 : 211, f < 210 ? 207 : 217);
      const p = pulse(197, 202, 216, 220);
      hand(end, h, p, 12, 1);
      if (p > 0.97) {
        poly(
          [
            [end, h - 2],
            [end + 16, h],
            [end, h + 2],
          ],
          "#bbbbbf",
        );
        dot(end - 1, h, 2, white);
        line(end, 364, end, h, "#ffdf88", 2);
      }
    }
    hand(155, 66, pulse(244, 250, 258, 263), -19, -1);
    hand(67, 104, pulse(262, 265, 278, 283), -11, -1);
    if (between(249, 261)) badge("@{t63}", 151, 281, white, 12);
    hand(155, 104, pulse(297, 302, 309, 314), -21, -1);
    hand(68, 168, pulse(324, 329, 335, 339), -5, -1);
    hand(157, 169, pulse(330, 334, 337, 341), -16, 1);
    hand(167, 68, pulse(352, 357, 360, 364), -28, 1);
    hand(122, 112, pulse(361, 365, 366, 370), -14, 1);
    if (between(470, 592)) {
      const [u, v] = pose([
        [470, 766, 117],
        [479, 766, 117],
        [495, 876, 117],
        [497, 876, 117],
        [503, 822, 162],
        [515, 923, 162],
        [549, 923, 162],
        [557, 824, 162],
        [562, 766, 207],
        [587, 860, 207],
      ]);
      hand(u, v, pulse(470, 475, 587, 592), -27, 1);
      if (between(494, 501)) sparkle(876, 117, 15 * wave(494, 501), gold);
    }
    if (between(540, 555)) badge("……@{t64}", 415, 274, white, 10);
    if (between(597, 611)) badge("@{t65}", x, ay - 54, white, 12);
    if (between(639, 653)) hand(889, 437, pulse(639, 644, 648, 653), -32, 1);
    if (between(652, 687))
      shout("@{t48}!", 170, 281, 26, mint, pulse(652, 655, 680, 687), -0.18);
    hand(865, 27, pulse(710, 717, 743, 748), -39, 1);
    if (between(751, 770)) badge("···", x, ay - 48, white, 11);
    if (between(772, 794)) {
      shout(
        "BONK!",
        x - 34,
        ay - 37,
        25,
        gold,
        pulse(772, 775, 787, 794),
        -0.31,
      );
      for (let j = 0; j < 10; j++) {
        let a = j * 0.63;
        line(
          x - 36 + 52 * cos(a),
          ay - 33 + 36 * sin(a),
          x - 36 + 68 * cos(a),
          ay - 33 + 49 * sin(a),
        );
      }
    }
    if (between(782, 805))
      shout("@{t66}!", 649, 102, 22, mint, pulse(782, 786, 798, 805));
  }
  function ending(progress) {
    box(0, 0, 960, 540, "rgba(255,253,247," + 0.63 * progress + ")", 0, 0);
    phone(
      mix(480, 451, progress),
      mix(161, 270, progress),
      mix(1, 1.53, progress),
      true,
    );
    actor(
      769,
      390 - 20 * wave(804, 813),
      1.49,
      f >= 858 ? "joy" : "alert",
      0,
      0,
      f < 850 ? 1 : 2,
    );
    if (f >= 882)
      reach(
        811,
        392,
        mix(816, 836, ramp(882, 890)),
        mix(392, 365 + 6 * sin(t * 15), ramp(882, 890)),
        6,
      );
    local(-166 + 336 * progress, 246, 1, -0.023 - 0.08 * (1 - progress), () => {
      c.save();
      shadow();
      box(-136, -121, 272, 242, white, 4, 1.5);
      c.restore();
      box(-39, -130, 78, 17, "#f4c536ac", 0, 0);
      for (let i = 0; i < 5; i++)
        line(-120, -59 + i * 40, 120, -59 + i * 40, "#e9e6db", 0.7);
      label(
        "30 @{t67}".slice(0, Math.floor(6 * ramp(815, 831))),
        -58,
        -80,
        20,
      );
      const text = model.slice(0, Math.ceil(model.length * ramp(843, 859)));
      c.save();
      c.font = 'bold 37px "Chalkboard SE", "Marker Felt", sans-serif';
      c.textAlign = "left";
      c.letterSpacing = "5px";
      c.fillStyle = ink;
      c.fillText(text, -114, -5, 222);
      c.restore();
      if (f >= 861)
        bow(
          -114,
          39,
          -114 + 112 * ramp(861, 867),
          35,
          -114 + 227 * ramp(861, 867),
          35,
          red,
          4,
        );
      label("— @{t4} @{t68}".slice(0, Math.ceil(6 * ramp(870, 882))), 50, 76, 21);
    });
  }
  if (f >= 20) {
    const [cx, cy, zoom] = pose([
      [20, 480, 161, 1],
      [62, 480, 161, 1],
      [76, 530, 126, 1.12],
      [156, 530, 126, 1.12],
      [174, 610, 85, 1.29],
      [232, 610, 85, 1.29],
      [247, 564, 128, 1.2],
      [257, 564, 128, 1.2],
      [270, 614, 137, 1.28],
      [369, 614, 137, 1.28],
      [381, 521, 153, 1.35],
      [466, 521, 153, 1.35],
      [470, 486, 162, 1.36],
      [473, 382, 190, 1.38],
      [476, 305, 211, 1.396],
      [480, 288, 216, 1.4],
      [595, 288, 216, 1.4],
      [599, 304, 207, 1.37],
      [601, 346, 190, 1.31],
      [603, 422, 152, 1.16],
      [605, 455, 137, 1.1],
      [608, 469, 131, 1.08],
      [703, 469, 131, 1.08],
      [707, 449, 142, 1.115],
      [710, 390, 177, 1.21],
      [713, 346, 203, 1.28],
      [716, 335, 210, 1.3],
      [744, 335, 210, 1.3],
      [773, 275, 229, 1.44],
      [782, 275, 229, 1.44],
      [786, 308, 217, 1.35],
      [789, 386, 191, 1.19],
      [791, 437, 175, 1.08],
      [793, 466, 165, 1.03],
      [796, 480, 161, 1],
    ]);
    local(cx, cy, zoom, 0, () => {
      c.translate(-480, -161);
      if (f >= 25) box(10, 4, 940, 530, "#f8f5ed", 9, 0);
      function trace(x, y, w, h, start, end, draw) {
        if (f < start) return;
        if (f >= end) {
          draw();
          return;
        }
        c.save();
        c.beginPath();
        c.roundRect(x, y, w, h, 7);
        const length = 2 * (w + h),
          step = ramp(start, end) * length;
        c.setLineDash([step, length]);
        edge();
        c.restore();
      }
      trace(10, 4, 940, 530, 20, 29, () =>
        box(10, 4, 940, 530, "#0000", 9, 1.4),
      );
      trace(20, 10, 920, 32, 23, 30, header);
      trace(20, 51, 190, 234, 28, 33, browser);
      trace(750, 51, 189, 234, 35, 41, settings);
      trace(20, 295, 919, 231, 39, 45, timeline);
      if (f >= 31 && f < 802) phone(480, 161, ramp(30, 36));
      if (f >= 41) {
        dot(480, 282, 6.5, white, 0.85);
        label("⏮   Ⅱ   ⏭", 480, 282, 10);
      }
      dragClips();
      cuttingRoom();
      transitions();
      undo();
      performance();
      if (hot > 0 && f > 514)
        shout(
          "@{t44}:@{t69}",
          614,
          79,
          29,
          "#f44193",
          pulse(514, 520, 547, 553),
          -0.05,
        );
    });
    // This is a camera effect. Apply the grade once to the flattened frame.
    if (hot) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.filter =
        "saturate(" + (1 + 1.46 * hot) + ") contrast(" + (1 + 0.08 * hot) + ")";
      c.drawImage(c.canvas, 0, 0);
      c.restore();
    }
    if (between(346, 352)) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      const shifted = c.getImageData(0, 0, 1920, 1080),
        pixels = shifted.data;
      for (let y = 0; y < 1080; y++) {
        const off =
          4 *
          Math.round(13 * wave(346, 352) * (1 + 0.4 * sin(Math.floor(y / 47))));
        for (let j = y * 7680; j + off < (y + 1) * 7680; j += 4)
          pixels[j] = pixels[j + off];
      }
      c.putImageData(shifted, 0, 0);
      c.restore();
    }
    if (shade) box(0, 0, 960, 540, "rgba(12,8,14," + 0.37 * shade + ")", 0, 0);
    if (f >= 802) ending(ramp(802, 811));
    if (f >= 782)
      for (let j = 0; j < 95; j++) {
        const y = (f - 782) * (1.6 + (2 * (j % 7)) / 6) - j * 3;
        local(480 + 467 * sin(j * 29), y, 1, j + f * 0.16, () =>
          box(-2, -1, 4, 2, [red, mint, gold, "#7952a6"][j % 4], 0, 0),
        );
      }
  }
  if (f < 30) opening();
}
c.scale(.5,.5); paint(c,time)
}
```

### MF2 · Fisheye messages

Original recording https://motionface.cc/?recording=7f6a33d3-83e5-4c41-89fe-0910881e46c6 · https://github.com/TheSyart/fisheye-message

```json
{"events":["@{beat1}","@{beat2}","@{beat3}"],"parts":[]}
```

```js
{
// Coordinates on the unprojected message plane. No bitmaps are sampled from the clip.
function screen(word, reveal, p) {
  const surface = new OffscreenCanvas(3120, 2640);
  const c = surface.getContext("2d", { willReadFrequently: true });
  c.translate(1560, 1600);
  c.scale(1.25, 1.25);
  function rect(x, y, w, h, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function ellipse(x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    c.fill();
  }
  function text(s, x, y, size, color = "#eee", font = "Arial", width) {
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = size + "px " + font + ', "PingFang SC", sans-serif';
    c.save();
    c.translate(x, y);
    if (width) c.scale(width / c.measureText(s).width, 1);
    c.fillStyle = color;
    c.fillText(s, 0, 0);
    c.restore();
  }
  rect(-1248, -1280, 2496, 2112, 0, "#000");
  rect(-1248, -1280, 2496, 927, 0, "#101010");
  rect(-906, -687, 145, 96, 48, "#006bba");
  text("52", -834, -633, 63, "#bde1ff");
  c.save();
  c.translate(2, 3);
  const profile = c.createLinearGradient(0, -755, 0, -487);
  profile.addColorStop(0, "#717887");
  profile.addColorStop(1, "#969caa");
  ellipse(60, -621, 132, 132, profile);
  ellipse(60, -650, 43, 46, "#ededf2");
  c.beginPath();
  c.moveTo(-23, -548);
  c.bezierCurveTo(5, -596, 112, -600, 143, -548);
  c.bezierCurveTo(95, -502, 25, -502, -23, -548);
  c.fillStyle = "#f1f1f3";
  c.fill();
  c.restore();
  text("10688037970779", 40, -429, 58, "#eee", "Arial", 484);
  text("›", 310, -430, 82, "#494949");
  c.save();
  c.translate(-90 + 106 * p, -205);
  for (let i = 0; i < 4; i++) {
    rect(558 + 26 * i, -763, 19, 34, 5, i === 3 ? "#454545" : "#eee");
    rect(558 + 26 * i, -720, 19, 26, 5, i === 3 ? "#454545" : "#eee");
  }
  for (let j = 1; j <= 3; j++) {
    c.beginPath();
    c.arc(729, -695, j * 20, 3.9, 5.52);
    c.lineWidth = 14;
    c.strokeStyle = "#eee";
    c.stroke();
  }
  rect(816, -766, 125, 71, 17, "#ddd");
  rect(943, -746, 6, 28, 3, "#888");
  text("34", 878, -724, 54, "#151515");
  c.restore();
  text("@{t1} · @{t2}", 60, -252, 55, "#929296", "Arial", 284);
  text("@{t3} 21:07", 60, -185, 55, "#929296", "Arial", 277);
  rect(-1100, -102, 1821, 495, 102, "#242426");
  const white = "#e7e7eb";
  function run(s, x, y, advance = 88) {
    for (const ch of s) {
      const step = /[0-9]/.test(ch) ? 53 : advance;
      text(ch, x + step / 2, y - 1, 86, white, '"PingFang SC"');
      x += step;
    }
  }
  run("@{t4}", -974, -8);
  run("2026@{t5}", -80, -8);
  run("09@{t6}", 242, -8);
  run("04", 453, -8);
  run("@{t7}~2026@{t5}09@{t6}04@{t8}", -884, 97);
  rect(-91, 31, 644, 5, 0, "#777");
  rect(-920, 137, 897, 5, 0, "#777");
  const left = -481;
  rect(left, 157, word.length * 86 * reveal, 113, 0, "#e4bf06");
  run("@{t9}", -804, 202);
  text("“", -503, 209, 90);
  run(word + "@{t10}", left, 202);
  const end = left + (word.length + 1) * 88;
  text("”", end + 22, 209, 90);
  run("@{t11}", end + 56, 202);
  run("@{t12}", -898, 306);
  return c.getImageData(0, 0, surface.width, surface.height);
}

// Inverse lens calibration. Each row gives the coefficients of the optical
// axis, linear, quadratic, cubic and quartic terms at a measured camera pose.
const startX = [0, 540, 0, 0, 0, 0, 188, 0, 188, 0, 0, 0, 0, 0, 0];
const startY = [0, 0, 540, 0, 0, 0, 0, 188, 0, 188, 0, 0, 0, 0, 0];
const midX = [
  -98.14, 556.55, -6.63, 124.68, -37.33, 38.29, 194.49, -5.55, 197.58, -1.18,
  -14.08, -6.64, -4.25, -14.24, 0.39,
];
const midY = [
  52.85, -6.49, 546.62, -21.51, 76.63, -61.41, -1.78, 201.93, -5.42, 189.88,
  -0.15, 0.16, -2.43, 3.02, -4.17,
];
const endX = [
  -185.23, 625.4, -29.34, 245.11, -79.38, 73.29, 194.66, -3.47, 207.69, 4.94,
  -24.45, -5.07, -2.74, -4, 16.03,
];
const endY = [
  99.7, -29.07, 584.96, -41.22, 152.93, -127.93, -2.67, 203.71, -5.66, 192.87,
  -0.9, -0.4, -5.18, 4.07, 9.13,
];
function pose(start, mid, end, p, lens) {
  return start.map(
    (x, i) =>
      (x + (end[i] - x) * p + (mid[i] - (x + end[i]) / 2) * 4 * p * (1 - p)) *
      (i >= 6 ? lens : 1),
  );
}
function scanline(k, v) {
  return [
    k[0] + v * (k[2] + v * (k[5] + v * (k[9] + v * k[14]))),
    k[1] + v * (k[4] + v * (k[8] + v * k[13])),
    k[3] + v * (k[7] + v * k[12]),
    k[6] + v * k[11],
    k[10],
  ];
}
function project(a, u) {
  return a[0] + u * (a[1] + u * (a[2] + u * (a[3] + u * a[4])));
}

function paint(c, t, { word = "@{t13}", curvature = 1, scan = 1 } = {}) {
  const s = Math.max(0, Math.min(1, t)),
    p = s < 0.5 ? 4 * s ** 3 : 1 - 4 * (1 - s) ** 3;
  const reveal = 1 - Math.pow(1 - Math.max(0, Math.min(1, (t - 1) * 1.25)), 3);
  const { data: src, width: w, height: h } = screen(word, reveal, p);
  const X = pose(startX, midX, endX, p, curvature),
    Y = pose(startY, midY, endY, p, curvature);
  const out = c.createImageData(1080, 1102),
    dst = out.data;
  for (let y = 0; y < 1102; y++) {
    const v = (y - 551) / 540,
      xCoeffs = scanline(X, v),
      yCoeffs = scanline(Y, v);
    for (let x = 0; x < 1080; x++) {
      const u = (x - 540) / 540,
        r = u * u + v * v;
      const a = 1560 + 1.25 * project(xCoeffs, u),
        b = 1600 + 1.25 * project(yCoeffs, u);
      const i = (y * 1080 + x) * 4;
      dst[i + 3] = 255;
      if (b < 0 || b >= h - 1 || a < 0 || a >= w - 1) continue;
      const j = (Math.floor(b) * w + Math.floor(a)) * 4,
        fx = a % 1,
        fy = b % 1;
      const gain =
        (0.962 - 0.04 * r - 0.08 * r * r) *
        (1 +
          scan *
            (0.085 * Math.sin(0.94 * y + 0.005 * x) +
              0.044 * Math.sin(0.83 * y + 0.006 * x + 1.2 * p) +
              0.024 * Math.cos(0.026 * b + u * 8) +
              0.031 * Math.sin(1.86 * y + 0.004 * x)));
      for (let z = 0; z < 3; z++) {
        const k = j + z,
          q = k + w * 4;
        dst[i + z] =
          gain *
          ((src[k] * (1 - fx) + src[k + 4] * fx) * (1 - fy) +
            (src[q] * (1 - fx) + src[q + 4] * fx) * fy);
      }
    }
  }
  c.putImageData(out, 0, 0);
}
bg('#000')
const plane=new OffscreenCanvas(1080,1102)
paint(plane.getContext('2d',{willReadFrequently:true}),time)
const width=540*1080/1102
c.drawImage(plane,(960-width)/2,0,width,540)
}
```
