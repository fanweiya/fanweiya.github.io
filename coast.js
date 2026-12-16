import {scarfOutline} from './cloth.js'
const {sin,cos,PI}=Math, tau=2*PI
const blades = [
  [1439,290,99,[[1349,310],[1490,207],[1495,362]],9],
  [1326,369,49,[[1279,379],[1348,324],[1355,406]],5],
  [1625,379,29,[[1595,382],[1640,355],[1637,401]],4]
]
const tones={
  day:['#fff7e3','#d2e5eb','#647fa0','#fefffa','#f6fffe'],
  dawn:['#fff3e5','#dbcdd9','#726587','#fff3dd','#ffe6df'],
  dusk:['#ffdf88','#efaa73','#774652','#fff6c6','#ffbc69'],
  night:['#c5e6ff','#698fb6','#182d4e','#c1e1ff','#bbdeff']
}
const path=(ctx,points)=>{
  ctx.beginPath()
  for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
  ctx.closePath()
}
function line(c,x,y,xx,yy,color,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}

// Runtime occlusion buffers. Interpolate the small bits of sky hidden behind each
// moving object once per lighting change. All four source panoramas stay intact.
function backing(image,x,y,w,h,outline){
  const layer=document.createElement('canvas')
  layer.width=w;layer.height=h
  const c=layer.getContext('2d',{willReadFrequently:true})
  c.translate(-x,-y)
  c.drawImage(image,0,0)
  const frame=c.getImageData(0,0,w,h),rgba=frame.data
  c.clearRect(x,y,w,h)
  c.lineCap=c.lineJoin='round'
  c.fillStyle='black'
  outline(c)
  const mask=c.getImageData(0,0,w,h).data
  const hidden=new Uint8Array(w*h),queue=[]
  for(let i=0;i<hidden.length;i++)hidden[i]=mask[4*i+3]?1:0
  const offsets=[1,-1,w,-w]
  function enqueue(i){
    if(hidden[i]===1){hidden[i]=2;queue.push(i)}
  }
  for(let i=w;i<w*h-w;i++)if(hidden[i]===1&&offsets.some(d=>!hidden[i+d]))enqueue(i)
  for(let k=0;k<queue.length;k++){
    const p=queue[k]
    let r=0,g=0,b=0,n=0
    for(let a=-2;a<=2;a++)for(let b0=-2;b0<=2;b0++){
      const j=p+a*w+b0
      if(j<0||j>=w*h||hidden[j])continue
      const f=1/(a*a+b0*b0)
      r+=f*rgba[j*4];g+=f*rgba[j*4+1];b+=f*rgba[j*4+2];n+=f
    }
    rgba[4*p]=r/n;rgba[4*p+1]=g/n;rgba[4*p+2]=b/n
    hidden[p]=0
    for(const d of offsets)enqueue(p+d)
  }
  for(let i=0;i<w*h;i++)rgba[i*4+3]=mask[i*4+3]
  c.putImageData(frame,0,0)
  return ctx=>ctx.drawImage(layer,x,y)
}
export function background(image,phase){
  const sky=backing(image,732,187,272,115,c=>{
    line(c,773,274,944,230,'black',11)
    line(c,846,253,948,226,'black',13)
    path(c,[921,225,980,210,953,243,924,241]);c.fill()
  })
  const hills=backing(image,1258,185,402,245,c=>{
    for(const [x,y,r,tips,size] of blades){
      for(const [tx,ty] of tips)line(c,x,y,tx,ty,'black',size*2+4)
      dot(c,x,y,size*1.6,'black')
    }
  })
  const helmet=backing(image,1390,345,214,173,c=>{
    line(c,1544,416,1564,371,'black',10)
    dot(c,1564,371,phase==='night'?12:9,'black')
    c.beginPath()
    c.moveTo(1413,465)
    c.bezierCurveTo(1412,411,1442,388,1497,388)
    c.bezierCurveTo(1543,387,1577,414,1575,449)
    c.bezierCurveTo(1572,482,1556,499,1525,499)
    c.lineTo(1465,499);c.quadraticCurveTo(1412,500,1413,465);c.fill()
  })
  const cloth=backing(image,1522,399,316,151,scarfOutline)
  return (ctx,head)=>{
    sky(ctx);hills(ctx)
    if(head){cloth(ctx);helmet(ctx)}
  }
}

function rotor(c,phase,index,angle){
  const [cx,cy,r]=blades[index]
  const [sun,mid,shadow]=tones[phase]
  c.save();c.translate(cx,cy);c.scale(r/99,r/99)
  // The tower is stationary. The blade pitch foreshortens the tips in projection.
  line(c,2,0,3.4,21,shadow,8)
  line(c,1,0,2,21,mid,6.5)
  line(c,-1,0,-.6,21,sun,2.5)
  line(c,-2,-1,14,5,shadow,11)
  line(c,-2,-3,14,3,mid,6.5)
  c.scale(.928,1);c.rotate(angle)
  for(let j=0;j<3;j++){
    c.rotate(tau/3)
    const phaseAngle=angle+(j+1)*tau/3
    const gradient=c.createLinearGradient(0,-5,0,6)
    gradient.addColorStop(0,sun)
    gradient.addColorStop(.39+.23*cos(phaseAngle),mid)
    gradient.addColorStop(1,shadow)
    c.beginPath()
    c.moveTo(3,-2);c.bezierCurveTo(27,-2,32,-10,99,-1)
    c.quadraticCurveTo(103,1,93,2);c.bezierCurveTo(44,4,29,9,4,2);c.closePath()
    c.fillStyle=gradient;c.fill()
    c.strokeStyle=shadow+'66';c.lineWidth=.85;c.stroke()
    if(phase==='night'){
      c.globalAlpha=.8+.19*cos(phaseAngle)
      dot(c,98,0,5,'#ff664849');dot(c,98,0,1.95,'#ffa591')
      c.globalAlpha=1
    }
  }
  dot(c,0,0,8,shadow);dot(c,-1,-1,6,mid);dot(c,-3,-3,3,sun)
  if(phase==='night')dot(c,0,0,3,'#ff8c7d')
  c.restore()
}

function glider(c,t,colors){
  // Project the four folds around the paper plane's longitudinal axis.
  const u=(t*.037+.34)%1, x=710+964*u
  const y=173-u*68+24*sin(u*8.5)+10*sin(t*.78)
  const roll=.45+.38*sin(t*1.3),pitch=Math.atan2(-68+204*cos(u*8.5)+210*cos(t*.78),964)
  c.save()
  c.globalAlpha=Math.min(1,Math.min(u,1-u)*8)
  const trail=c.createLinearGradient(x-144,y,x,y)
  trail.addColorStop(0,colors[3]+'00');trail.addColorStop(1,colors[3]+'94')
  c.beginPath()
  for(let i=24;i>=0;i--){
    const a=u-i*.006
    c.lineTo(710+964*a-6,177-a*68+24*sin(a*8.5)+10*sin((t-i*.006/.037)*.78))
  }
  c.strokeStyle=trail;c.lineWidth=1.13;c.stroke()
  c.translate(x,y);c.rotate(pitch)
  const proj=(l,b,h)=>[l-b*.32,b*sin(roll)+h*cos(roll)]
  const front=[26,0],a=proj(-17,-17,0),b=proj(-14,-1,2),d=proj(-14,0,13),e=proj(-14,1,2),f=proj(-17,17,0)
  for(const [p,q,col] of [[a,b,colors[3]],[b,d,colors[2]],[d,e,colors[1]],[e,f,colors[0]]]){
    path(c,[...p,...q,...front]);c.fillStyle=col;c.fill()
  }
  c.restore()
}
const sea=Array.from({length:275},(_,i)=>{
  const x=(i*.61803399)%1, z=((i*.32471796)%1)**1.6
  return [x*(z<.22?884:1180-z*350),635+214*z,z,i*98.1]
})
function waves(c,time,phase){
  const night=phase==='night'
  c.fillStyle=tones[phase][4]
  for(const [x0,y0,z,f] of sea){
    const wave=sin(f+time*1.7+y0*.082)
    const light=cos(time*(2.15+z)+f*.61)*.5+.5
    const x=x0+wave*(5+6*z),y=y0+(1+z*1.8)*sin(time*2.1+f)
    const gleam=light**4
    c.globalAlpha=(night?.42:.84)*gleam
    c.fillRect(x,y,(2+z*14)*(.68+light*.65),.9+z*.86)
    if(light>.96&&sin(f*33)>.6){
      c.fillRect(x+2,y-3,1.05,7)
      c.fillRect(x-1,y,8,1)
    }
  }
  c.globalAlpha=1
  const moon=night?'#efe8b4':'#ffffff'
  // The hull stays anchored in the illustration. A foam wake travels away from its bow.
  for(let i=0;i<48;i++){
    const f=(i*.618+time*.18)%1
    c.globalAlpha=sin(PI*f)*(.52+.24*cos(i*53+time*5))
    c.fillStyle=moon
    c.fillRect(601+f*190,714+f*19*sin(i*7.2)+2*cos(time*3+i),4+f*14,1.8)
  }
  c.globalAlpha=1
}
function skyLife(c,t,phase){
  if(phase==='night'){
    for(let j=0;j<98;j++){
      const x=(j*.73205%1)*1825,y=(j*.32817%1)*324
      if(x>1250&&y>192)continue
      c.globalAlpha=.35+.34*cos(t*1.7+j*3.71)
      dot(c,x,y,j%9===0?1.55:.85,'#fff5e3')
    }
    c.globalAlpha=1
    const v=(t+2)%16
    if(v<1.3){
      c.globalAlpha=sin(v*PI/1.3)
      const x=1230-290*v,y=25+146*v
      const tail=c.createLinearGradient(x,y,x+110,y-55)
      tail.addColorStop(0,'#ffffff');tail.addColorStop(1,'#cff7ff00')
      line(c,x,y,x+110,y-55,tail,1.6);dot(c,x,y,1.7,'#ffffff')
      c.globalAlpha=1
    }
    return
  }
  const flock=1-((t*.019+.23)%1)
  for(let j=0;j<5;j++){
    const scale=1-j*.085
    const x=510+815*flock+j*27, y=386+25*sin(flock*9+j*.16)+j*12-92*flock
    const lift=Math.min(.12,sin(t*3+j)*.72)
    c.save()
    c.globalAlpha=Math.min(1,flock*6,(1-flock)*6)*.87
    c.translate(x,y);c.scale(scale,scale);c.rotate(.13*cos(t*.7+j))
    c.beginPath();c.moveTo(-14,11*lift);c.quadraticCurveTo(-4,6*lift-2,0,1)
    c.quadraticCurveTo(5,9*lift-2,13,5*lift);c.lineWidth=1.9
    c.strokeStyle=phase==='dusk'?'#714333':'#3f6079';c.stroke()
    line(c,-6,4*lift-.4,0,.3,'#fffbe1',1.15)
    c.restore()
  }
}
export function coast(c,phase,t){
  glider(c,t,tones[phase])
  skyLife(c,t,phase)
  waves(c,t,phase)
  const gust=.09*sin(t*.6)
  for(let i=0;i<3;i++)rotor(c,phase,i,t*(.64+i*.17)+gust+i*.39-.97)
  // Wind through foreground grass, with slower movement close to the root.
  for(let i=0;i<56;i++){
    const u=(i*.61803)%1,x=880+319*u
    const h=38+89*(.5+.5*sin(i*76))
    const wind=sin(x*.018-t*2.5)+.28*sin(x*.04-t*4.5)
    const tip=x+h*(.64+wind*.145)
    c.beginPath();c.moveTo(x,860);c.quadraticCurveTo(x+h*.28,860-h*.74,tip,860-h)
    c.strokeStyle=(i%3===1?tones[phase][0]:phase==='night'?'#547a74':'#817e31')+'a6'
    c.lineWidth=1.4+u;c.stroke()
  }
}
