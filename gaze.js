const {sin,cos,exp,tanh}=Math
// Fast eye saccades, slower spring-damped neck, and a flexible antenna.
export function gaze(hero,robot,field,openChat,playing){
  let lastMove=-10,lastInput=-10,hover=-10,drag=null,activated=-10,timer
  let x=0,y=0,now=0,eyesX=-.35,eyesY=.12,blinkAt=2.4
  const axes=[{pos:-.61,speed:0},{pos:.06,speed:0},{pos:0,speed:0},{pos:0,speed:0}]
  function spring(i,target,dt,rate,damping=.83){
    const axis=axes[i]
    axis.speed+=dt*(rate*rate*(target-axis.pos)-2*rate*damping*axis.speed)
    axis.pos+=dt*axis.speed
    return axis.pos
  }
  function point(e){
    if(!playing())return
    const r=robot.getBoundingClientRect()
    const delta=e.clientX-r.left-r.width*.66
    x=tanh(delta/(delta<0?Math.max(r.width,hero.clientWidth*.53):r.width*.63))
    y=tanh((e.clientY-r.top-r.height*.21)/(r.height*.86))
    lastMove=now
    if(drag&&drag.id===e.pointerId){
      if(Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>7){
        drag.moved=true
        robot.classList.add('tracking')
      }
      if(drag.moved){
        x=tanh((e.clientX-drag.x)/(r.width*.4))
        y=tanh((e.clientY-drag.y)/(r.height*.24))
      }
    }
  }
  hero.addEventListener('pointermove',point,{passive:true})
  hero.addEventListener('pointerdown',point,{passive:true})
  hero.onpointerleave=()=>{if(!drag)lastMove=-10}
  robot.onpointerenter=e=>{
    hover=now
    if(e.pointerType==='mouse')robot.classList.add('welcoming')
  }
  robot.onpointerleave=()=>{hover=-10;robot.classList.remove('welcoming')}
  robot.onpointerdown=e=>{
    if(!playing()||!e.isPrimary||e.button!==0)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
    robot.setPointerCapture(e.pointerId)
  }
  let ignoreClick=false
  robot.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    ignoreClick=drag.moved
    drag=null
    robot.classList.remove('tracking')
    if(ignoreClick)setTimeout(()=>{ignoreClick=false},0)
  }
  robot.onpointercancel=()=>{
    drag=null;ignoreClick=false
    robot.classList.remove('tracking')
  }
  robot.onclick=e=>{
    if(ignoreClick||timer)return
    if(!playing()||!e.detail){openChat();return}
    activated=now
    timer=setTimeout(()=>{
      timer=null
      if(!document.hidden&&hero.getBoundingClientRect().bottom>0)openChat()
    },460)
  }
  field.addEventListener('input',()=>{lastInput=now})
  field.addEventListener('focus',()=>{lastInput=now})
  return (t,dt)=>{
    now=t
    const recent=t-lastMove<4.2||!!drag
    const tapping=t-activated
    const typing=Math.max(0,1-(t-lastInput)/1.4)
    const lookDown=typing>.1||(!recent&&sin(t*.77)<-.47)
    const interested=t-hover<.64&&!drag?.moved
    const joy=tapping<.95||interested&&t-hover>.19
    let aimX=lookDown?-.94:recent?x:-.66+.19*sin(.65*t)
    let aimY=lookDown?.87:recent?y:-.12+.17*sin(t*.72)
    if(tapping<.82){aimX=.02;aimY=-.15}
    if(t>=blinkAt+.2)blinkAt=t+2.65+Math.random()*3
    const blink=t>=blinkAt?Math.max(0,sin((t-blinkAt)*Math.PI/.2)):0
    const nod=tapping<.86?.25*sin(tapping*14)*exp(-tapping*2):0
    eyesX+=(aimX-eyesX)*(1-exp(-dt*26))
    eyesY+=(aimY-eyesY)*(1-exp(-dt*26))
    const yaw=spring(0,-.07+aimX*.8,dt,10.7)
    const pitch=spring(1,aimY*.31+nod+.021*sin(t*1.74)+typing*.028*sin(t*15),dt,11.7)
    const roll=spring(2,.036*sin(t*1.19)-.066*aimX+(interested||tapping<.8?.18:0),dt,9)
    const tilt=spring(3,.048*sin(t*2.3)+axes[0].speed*.08+.53*nod,dt,13,.52)
    return {yaw,pitch,roll,tilt,dx:eyesX,dy:eyesY,blink,joy,typing,time:t,tapping}
  }
}

// Keep an expressive face on devices where WebGL has been disabled.
export function fallback(c,p,night){
  const x=1451,y=444
  c.save()
  c.translate(x,y)
  c.transform(1,-.075,-.25,1,0,0)
  const g=c.createLinearGradient(-32,-25,26,25)
  g.addColorStop(0,night?'#092e54':'#625444')
  g.addColorStop(.52,'#122838');g.addColorStop(1,'#203d52')
  c.fillStyle=g;c.beginPath();c.roundRect(-32,-26,66,52,18);c.fill()
  c.fillStyle=c.strokeStyle='#6cfaff';c.shadowColor='#22d9ff';c.shadowBlur=9
  for(const px of [-13,13]){
    const u=px+7*p.dx,v=5*p.dy
    c.beginPath()
    if(p.joy){
      c.lineWidth=4.5;c.lineCap='round'
      c.moveTo(u-6,v);c.quadraticCurveTo(u,v-9,u+6,v);c.stroke()
    }else{
      c.ellipse(u,v,5.7,Math.max(1.6,12*(1-p.blink)),0,0,Math.PI*2);c.fill()
    }
  }
  c.restore()
}
