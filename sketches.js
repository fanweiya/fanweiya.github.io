const TAU=2*Math.PI, {sin,cos,exp}=Math
const blue='#80d8ff',orange='#ff874d',white='#ecf5ff',muted='#8cabc6',cyan='#86f5d2'
function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function halo(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  dot(c,x,y,r,g)
}
function line(c,pts,color,width=1){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.stroke()
}
function box(c,x,y,w,h,r,color,edge){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=1.5;c.stroke()}
}
function text(c,s,x,y,size,color=white,align='center'){
  c.fillStyle=color;c.font='600 '+size+'px Text, sans-serif';c.textAlign=align;c.fillText(s,x,y)
}
export function surroundings(c,t){
  c.fillStyle='#09182c';c.fillRect(0,0,960,432)
  halo(c,490,200,520,'#1d4678bc')
  for(let y=8;y<432;y+=26)for(let x=12;x<960;x+=26)dot(c,x,y,.94,'#94bdd32e')
  for(let i=0;i<30;i++){
    const x=(i*193.34)%940+10,y=85+(i*253.68)%326
    dot(c,x,y,.9+.7*cos(i+t),'#b2ccdf75')
  }
}
function form(c,t,v,state,en,shape,rx,ry){
  for(let i=0;i<3;i++){
    c.strokeStyle=['#84b0e14a','#c4faff36','#ecf2ff19'][i]
    c.beginPath();c.ellipse(480,222,260+i*65,115+i*15,-.22+i*.14,0,TAU);c.stroke()
  }
  for(let i=0;i<6;i++){
    const a=t*.29+i*TAU/6
    dot(c,480+330*cos(a),222+123*sin(a)-25*cos(a),i%2?3:5,i%2?white:orange)
  }
  if(shape)shape(c,t,v,rx,ry)
  else{
    const points=[]
    for(let i=0;i<430;i++){
      const a=i/430*TAU,b=2*a+t*.18
      const r=111+38*cos(a*3)+32*v*cos(a*6)
      const x=r*cos(b),y=r*sin(b),z=49*sin(a*3)
      const u=x*cos(ry)+z*sin(ry),w=z*cos(ry)-x*sin(ry)
      points.push([u,y*cos(rx)-w*sin(rx),w*cos(rx)+y*sin(rx),a])
    }
    points.sort((a,b)=>a[2]-b[2])
    for(const [x,y,z,a] of points){
      const r=23+z*.045
      const gradient=c.createRadialGradient(x+472,y+214,1,x+480,y+222,r)
      gradient.addColorStop(0,'#fff7ed')
      gradient.addColorStop(.53,cos(a*3)>0?orange:blue)
      gradient.addColorStop(1,'#394482')
      dot(c,480+x,222+y,r,gradient)
    }
  }
  text(c,en?'Drag to rotate':'拖动旋转',46,390,20,muted,'left')
  return shape?'3D / WEBGL':'3D / CANVAS'
}
function vision(c,t,v,state,en) {
  const map = state.count+2
  let seen=0
  const bars=Array(24).fill(0)
  for(let i=0;i<14;i++)halo(c,130+i*39,279-95*sin(i*.36+map),118,i%3?'#146cb124':'#8556c233')
  for(let i=0;i<120;i++){
    const x=54+((i*127.019+map*21.3)%555)
    const y=88+(i*i*451.73+i*95.51+map*142.1)%292
    const u=(cos(i*140.31+map)+1)*.43+.11
    bars[Math.floor(u*24)]++
    halo(c,x,y,7+u*12,'#9cbfff45')
    dot(c,x,y,1.2+u*u*3.6,'rgba(240,250,255,'+u+')')
    if(u>=v){
      seen++
      for(const dx of [-1,1])for(const dy of [-1,1])
        line(c,[x+dx*5,y+dy*10,x+dx*10,y+dy*10,x+dx*10,y+dy*5],orange,1.8)
    }
  }
  line(c,[650,92,650,381],'#ffffff2b')
  text(c,String(seen).padStart(2,'0'),782,196,87)
  text(c,en?'stars selected':'颗星被标记',782,234,22,muted)
  bars.forEach((n,i)=>box(c,686+i*8,350-n*5,6,n*5,2,i/24>=v?orange:'#465875'))
  line(c,[686+192*v,265,686+192*v,361],white,2)
  return 'LUMA / '+Math.round(v*255)
}
function agents(c,t,v,s,en){
  const progress=s.resume?Math.min(2,(performance.now()-s.resume)*(.5+v)*.00088):0
  const labels=en?['Plan','Run tool','Review']:['任务规划','工具执行','结果检查']
  const status=progress===2?['DONE','DONE','DONE']:s.resume?['SAVED',progress>=1?'DONE':'RUNNING',progress>=1?'RUNNING':'WAITING']:['SAVED','PAUSED','WAITING']
  for(let j=0;j<2;j++){
    const x=191+j*289
    line(c,[x,205,x+289,205],muted,2)
    if(j===0||progress>1){
      const dx=(t*.56*(v+.5))%1
      dot(c,x+289*dx,205,6,cyan)
    }
  }
  for(let i=0;i<3;i++){
    const x=191+i*289,y=202+sin(t*2+i*3)*4
    const color=[cyan,orange,blue][i]
    halo(c,x,y,120,color+'45')
    box(c,x-82,y-17,164,39,12,color)
    line(c,[x,y-47,x,y-78],color,4);dot(c,x,y-80,7,color)
    box(c,x-68,y-50,136,100,31,color)
    box(c,x-52,y-33,104,66,22,'#0c182d')
    for(const d of [-1,1])box(c,x+20*d-6,y-13,12,26,6,color)
    text(c,labels[i],x,314,26)
    text(c,status[i],x,356,19,status[i]==='WAITING'?muted:color)
  }
  return en?'SIMULATION':'协作模拟'
}
const previews=['day','night','dawn','dusk'].map(phase=>{
  const image=new Image()
  image.onload=()=>document.dispatchEvent(new Event('previewready'))
  image.dataset.path='./media/'+phase+'.webp'
  return image
})
function layout(c,t,v,s,en){
  const width=320+1120*v,w=width*.49,x=(960-w)/2,compact=width<690
  const img=previews[s.count%4]
  if(!img.src)img.src=img.dataset.path
  box(c,x-6,68,w+12,309,13,'#385171','#90b9dd')
  box(c,x,76,w,295,9,'#e2eeff')
  for(let i=0;i<3;i++)dot(c,x+14+i*12,89,3.5,[orange,'#edca6a',cyan][i])
  c.save();c.beginPath();c.rect(x,103,w,266);c.clip()
  if(img.naturalWidth){
    const wide=compact?396:Math.max(w,572)
    c.drawImage(img,x+(w-wide)*(compact?.855:.69),compact?186:103,wide,wide/2.151)
  }
  const px=x+w*.074
  const color=s.count%4===1&&!compact?white:'#102039'
  text(c,'fanweiya.',px,compact?146:188,w*.115+6,color,'left')
  for(let i=0;i<2;i++)box(c,px,(compact?156:203)+11*i,w*(i?.23:.32),4,2,color)
  box(c,px,compact?179:238,w*.33,compact?10:24,20,'white')
  c.restore()
  for(const sign of [-1,1]){
    const a=480+(w/2+25)*sign
    line(c,[a,228,a+sign*38,228,a+sign*30,220],orange,3)
    line(c,[a+sign*38,228,a+sign*30,236],orange,3)
  }
  return compact?'MOBILE':'DESKTOP'
}
function home(c,t,v,s,en){
  halo(c,680,228,228,'#13588877')
  dot(c,809,116,33,'#ffeec9')
  for(let j=0;j<14;j++){
    const h=52+72*(.5+.5*cos(j*5.3)),x=445+j*36
    box(c,x,351-h,35,h,1,'#192d52')
    for(let k=0;k<4;k++)box(c,x+6+k*6,367-h,3,5,0,muted)
  }
  box(c,539,187,268,173,3,'#35659a','#99bdea')
  c.fillStyle='#193453';c.beginPath();c.moveTo(500,199);c.lineTo(673,75);c.lineTo(846,199);c.fill()
  line(c,[500,199,673,75,846,199],blue,7)
  box(c,642,250,62,109,2,'#10233d');dot(c,693,315,3,orange)
  for(const x of [560,724]){
    if(v)halo(c,x+30,270,111,'#ffb646'+Math.round(v*194).toString(16).padStart(2,'0'))
    box(c,x,223,61,86,2,'rgb('+[Math.round(18+237*v),Math.round(38+175*v),Math.round(64+54*v)].join(',')+')','#132540')
    line(c,[x+30,223,x+30,309],'#132540',5);line(c,[x,266,x+61,266],'#132540',5)
  }
  line(c,[455,360,903,360],muted,2)
  for(let i=0;i<12;i++){
    const y=111+17*i
    box(c,130,y,159,8,2,'#fcbd68')
  }
  box(c,149,91,122,235,12,'#1a735e')
  box(c,160,101,100,49,3,'#102b37')
  for(let i=0;i<5;i++)line(c,[168+i*18,116,168+i*18,137,177+i*18,137,177+i*18,116,186+i*18,116],'#dfb562',3)
  box(c,163,163,94,95,5,'#bfd1e1')
  text(c,'ESP32',210,219,23,'#14233a')
  for(let i=0;i<2;i++)box(c,166+61*i,295,26,36,4,'#112b44')
  box(c,188,350,44,41,4,muted)
  dot(c,210,281,5,v?orange:muted)
  for(let i=0;i<3;i++){
    const x=327+i*53,y=244
    line(c,[x,y,x,y-57,x+v*53,y-57,x+v*53,y,x+53,y],cyan,3)
  }
  text(c,'PWM',407,291,20,muted)
  return en?'SIMULATION':'智能家居模拟'
}
function infra(c,t,v,s,en){
  const rate=1+Math.round(v*29),speed=[4,8,12],weighted=s.count%2
  const count=[0,0,0]
  for(let i=0;i<rate;i++)count[weighted?[2,1,2,0,1,2][i%6]:i%3]++
  let waiting=0
  dot(c,164,230,63,'#214467');dot(c,164,230,54,'#101f39')
  text(c,String(rate),164,238,42);text(c,'REQ/S',164,266,15,blue)
  for(let i=0;i<3;i++){
    const y=126+104*i,wait=Math.max(0,count[i]-speed[i])
    waiting+=wait
    const color=wait?orange:cyan
    const curve=[225,230,334,230,439,y,533,y]
    line(c,curve,'#547696',2)
    for(let j=0;j<count[i];j++){
      const f=(j/count[i]+t*.46)%1
      const u=Math.max(0,Math.min(1,(f-.35)*3))
      dot(c,225+308*f,230+u*(y-230),5,color)
    }
    box(c,535,y-34,344,68,10,'#122944','#7294ae')
    text(c,'GPU '+(i+1),554,y+7,19,white,'left')
    for(let k=0;k<12;k++)box(c,640+k*12,y-13,8,26,2,k<Math.min(count[i],speed[i])?color:(k<speed[i]?'#45627d':'#091b33'))
    text(c,count[i]+'/'+speed[i],855,y+7,20,color,'right')
  }
  text(c,(en?'Queue growth  ':'队列增长  ')+'+'+waiting+'/s',170,380,21,waiting?orange:muted)
  return en?'SIMULATION':'调度模拟'
}
export const sketches=[form,vision,agents,layout,home,infra]
