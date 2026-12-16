import * as T from './vendor/three.js?v=187b'
import {cloth} from './cloth.js'

// An orthographic close-up in the same units as the illustrated coast.
export function pilot(canvas,gl){
  const engine=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  engine.setClearColor(0,0)
  engine.setSize(1000,440,false)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-135,365,110,-110,1,1000)
  const scarf=cloth(scene,T)
  camera.position.z=500
  const head=new T.Group()
  scene.add(head)
  const vec=(x,y,z)=>new T.Vector3(x,y,z)
  const paint=(color,roughness=.56,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness})
  const ink=paint(0x263342),joint=paint(0x4a5363,.4,.45),silver=paint(0xc3c9c5,.35,.5)
  const coral=paint(0xec650b,.47,.25),orange=paint(0xff9228,.44,.18),shell=paint(0xfff2d7,.52,.07)
  const rim=new T.MeshBasicMaterial({color:0x263044,side:T.BackSide})
  const line=paint(0x837e73)
  const ice=new T.MeshBasicMaterial({color:0x6cfaff})
  function add(parent,geometry,material,x=0,y=0,z=0){
    const mesh=new T.Mesh(geometry,material)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
  const sphere=new T.SphereGeometry(1,22,16)
  function orb(parent,m,x,y,z,r){
    const part=add(parent,sphere,m,x,y,z)
    part.scale.setScalar(r)
    return part
  }
  function rod(parent,m,a,b,r,top=r){
    const direction=b.clone().sub(a)
    const length=direction.length()
    const mesh=add(parent,new T.CylinderGeometry(top,r,length,28),m)
    mesh.position.copy(a).lerp(b,.5)
    mesh.quaternion.setFromUnitVectors(vec(0,1,0),direction.normalize())
    return mesh
  }
  function cable(parent,m,points,r){
    const curve=new T.CatmullRomCurve3(points)
    return add(parent,new T.TubeGeometry(curve,Math.max(points.length,16),r,6,false),m)
  }
  // Parameterisation keeps the display, seams and visor rim on the curved ceramic shell.
  const power=(n,p)=>Math.sign(n)*Math.pow(Math.abs(n),p)
  function surface(lon,lat,pad=0){
    const h=power(Math.cos(lat),.8)
    return vec((76+pad)*h*Math.sin(lon),(54+pad)*power(Math.sin(lat),.8),(70+pad)*h*Math.cos(lon))
  }
  function grid(rows,cols,point){
    const pos=[],idx=[]
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const p=point(i/rows,j/cols)
      pos.push(p.x,p.y,p.z)
      if(i===rows||j===cols)continue
      const a=i*(cols+1)+j,b=a+cols+1
      idx.push(a,a+1,b,b,a+1,b+1)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3))
    geometry.setIndex(idx)
    geometry.computeVertexNormals()
    return geometry
  }
  const body=grid(52,88,(v,u)=>surface((u-.5)*2*Math.PI,(v-.5)*Math.PI))
  add(head,body,shell)
  add(head,body,rim).scale.set(1.012,1.017,1.012)
  const glass=paint(0x132d41,.24,.35)
  function panel(material,width,height,depth){
    const face=grid(34,48,(v,u)=>{
      const x=(u-.5)*2,y=(v-.5)*2
      const k=Math.pow(1-.88*Math.pow(x,6),1/6)
      return surface(width*x,y*height*k+.025,depth)
    })
    add(head,face,material)
  }
  panel(ink,.854,.531,1.1)
  panel(silver,.838,.512,1.9)
  panel(glass,.813,.488,2.7)
  const arc=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)))
  const gleam=new T.MeshBasicMaterial({color:0xd6ebff,transparent:true,opacity:.35})
  cable(head,gleam,arc(18,u=>surface(-.68+.91*u,.456+.013*Math.sin(Math.PI*u),3.1)),.83)
  cable(head,gleam,arc(9,u=>surface(.32+.19*u,.453,3.1)),.5)
  cable(head,ink,arc(12,u=>surface(-.105+.21*u,-.65,.65)),1.2)
  for(const side of [-1,1]){
    // Segmented ear cups and their recessed concentric rings.
    const ear=new T.Group()
    ear.position.set(68*side,-2,0)
    ear.rotation.z=-side*Math.PI/2
    head.add(ear)
    const ring=(base,cap,r1,r2,material)=>rod(ear,material,vec(0,base,0),vec(0,cap,0),r1,r2)
    ring(-5,6,31,29,ink)
    ring(6,9,29,27,silver)
    ring(9,12,27,26,ink)
    ring(12,18,25.8,23,orange)
    ring(18,19,23,21,coral)
    ring(19,20,18,18,ink)
    ring(20,21,17,16,coral)
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/4
      orb(ear,silver,24*Math.sin(a),12,24*Math.cos(a),1.28)
    }
    const seam=arc(32,v=>surface(side*(1.10-.24*v),v*2.62-1.24,.1))
    cable(head,line,seam,.48)
    cable(head,line,arc(23,v=>surface(side*(.835+1.21*v),.041,.13)),.42)
    for(const [lon,lat] of [[.99,.17],[1.01,.68],[1.13,-.49],[.9,-.18],[.61,-.69]]){
      const p=surface(lon*side,lat,.15)
      orb(head,joint,p.x,p.y,p.z,1.12)
    }
    // Fine amber edge bolts on the ceramic cover.
    for(let j=0;j<3;j++)cable(head,coral,arc(5,v=>surface(side*(.48+j*.063),-.59-v*.067,.3)),.86)
  }
  const antenna=new T.Group()
  antenna.position.set(51,32,-4)
  head.add(antenna)
  rod(antenna,ink,vec(0,-6,0),vec(0,9,0),6,3.5)
  rod(antenna,silver,vec(0,8,0),vec(0,11,0),4,3.2)
  rod(antenna,ink,vec(0,10,0),vec(0,50,0),1.9,1.15)
  const beacon=paint(0xff891b,.27,.24)
  beacon.emissive.set(0xff5400)
  orb(antenna,beacon,0,51,0,5.7)
  orb(antenna,new T.MeshBasicMaterial({color:0xffeba5}),-2.2,53.8,4,1.65)
  const eyes=[]
  const glow=new T.MeshBasicMaterial({color:0x26e5ff,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false})
  for(const side of [-1,1]){
    const socket=new T.Group()
    head.add(socket)
    const lid=new T.Group()
    socket.add(lid)
    const core=add(lid,new T.CapsuleGeometry(6.4,12,8,20),ice)
    core.scale.z=.32
    const aura=add(lid,new T.CapsuleGeometry(9.1,13,8,16),glow)
    aura.scale.z=.32
    const halo=orb(lid,glow,0,0,-1,1)
    halo.scale.set(13,19,3.3)
    const joy=cable(socket,ice,arc(11,v=>vec((v-.5)*17,5*Math.sin(Math.PI*v)-2,1)),2.6)
    joy.visible=false
    eyes.push({side,socket,lid,joy})
  }
  const light=new T.DirectionalLight(),rimLight=new T.DirectionalLight(),laptop=new T.DirectionalLight()
  light.position.set(-4,6,4)
  rimLight.position.set(4,4,-4)
  laptop.position.set(-2,-4,3)
  const ambient=new T.HemisphereLight()
  scene.add(light,rimLight,laptop,ambient)
  const skies={
    day:[0xfff1cb,2.25,0xc9e3ff,0x896350,1.75,0xfff9ed,1.8],
    dawn:[0xffc8ac,2.2,0xd2dbff,0x775576,1.56,0xffe0df,1.95],
    dusk:[0xffaa50,3.25,0xe6aa95,0x94402a,1.22,0xffbf72,1.85],
    night:[0x9fcaff,.67,0x86acde,0x293164,.78,0x9ad2ff,1.95]
  }
  let phase
  return (pose,sky,image)=>{
    scarf(pose.time,image)
    if(phase!==sky){
      phase=sky
      const [key,power,top,bottom,fill,rim,rimPower]=skies[phase]
      light.color.set(key);light.intensity=power
      ambient.color.set(top);ambient.groundColor.set(bottom);ambient.intensity=fill
      rimLight.color.set(rim);rimLight.intensity=rimPower
      laptop.color.set(0x4aaaff)
      glass.color.set(phase==='night'?0x082138:0x182b39)
    }
    const {yaw,pitch,roll,dx,dy,blink,joy,tilt,time,typing}=pose
    head.rotation.set(pitch,yaw,roll,'YXZ')
    head.position.set(yaw*5,Math.sin(time*1.74)*.95-pitch*6,0)
    antenna.rotation.z=-.35+tilt
    beacon.emissiveIntensity=(sky==='night'?.8:.16)+.16*Math.sin(time*3.9)+typing*.45
    laptop.intensity=(sky==='night'?1.6:.22)+typing*1.8
    for(const eye of eyes){
      const a=eye.side*.285+dx*.116
      eye.socket.position.copy(surface(a,0,4.55))
      eye.socket.position.y=2-dy*6
      eye.socket.rotation.y=a
      eye.lid.scale.y=Math.max(.08,1-blink)
      eye.joy.visible=joy
      eye.lid.visible=!joy
    }
    engine.render(scene,camera)
  }
}
