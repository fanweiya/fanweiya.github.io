import * as T from './vendor/three.js?v=187b'

// A studio light rig, drawn locally to avoid an HDR texture download.
function softboxes(){
  const sheet = document.createElement('canvas')
  sheet.width=1024
  sheet.height=512
  const c=sheet.getContext('2d')
  const stripe=c.createLinearGradient(0,0,0,512)
  for(const [pos,color] of [[0,'#edf5ff'],[.23,'#215398'],[.47,'#071126'],[.51,'#aa8c99'],[.62,'#05091d'],[1,'#24365e']])stripe.addColorStop(pos,color)
  c.fillStyle=stripe
  c.fillRect(0,0,1024,512)
  for(const [x,y,w,h,color] of [[0,120,120,202,'#fff'],[176,110,16,230,'#a3faff'],[220,180,60,120,'#228afa'],[350,100,220,50,'#fff'],[480,305,235,100,'#fe5822'],[650,64,80,200,'#d9fdff'],[760,285,175,25,'#69d0ff'],[849,154,40,100,'#fffdf1'],[930,128,25,240,'#fff']]){
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  const env=new T.CanvasTexture(sheet)
  env.mapping=T.EquirectangularReflectionMapping
  env.colorSpace=T.SRGBColorSpace
  return env
}
export function sculpture(canvas,context){
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.setSize(880,780,false)
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.23
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(37,880/780,.1,50)
  camera.position.z=7.4
  scene.environment=softboxes()
  const key=new T.DirectionalLight(0xfff9eb,3.5)
  key.position.set(-3,4,4)
  const rim=new T.DirectionalLight(0x52b9ff,4.8)
  rim.position.set(5,-2,-3)
  scene.add(key,rim,new T.HemisphereLight(0xb5ccff,0x562b40,.74))
  const shape = new T.TorusKnotGeometry(1.31,.405,360,40,2,3)
  const position = shape.attributes.position
  const original = position.array.slice()
  const colors=[]
  const palette=['#ff4e1d','#ffc197','#fff5df','#75ebff','#2a72f2','#e4bcff','#ff4e1d'].map(v=>new T.Color(v))
  for(let i=0;i<position.count;i++){
    const f=(Math.floor(i/41)/360*12)%6
    const col=palette[Math.floor(f)].clone().lerp(palette[Math.floor(f)+1],f%1)
    colors.push(col.r,col.g,col.b)
  }
  shape.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3))
  const material=new T.MeshPhysicalMaterial({
    vertexColors:true,metalness:.68,roughness:.22,envMapIntensity:2.05,
    clearcoat:1,clearcoatRoughness:.12,iridescence:.42,iridescenceIOR:1.55
  })
  const mesh=new T.Mesh(shape,material)
  scene.add(mesh)
  let last=-1
  return (c,t,v,rx,ry)=>{
    if(v!==last){
      for(let i=0;i<position.count;i++){
        const a = Math.floor(i/41)/360*Math.PI*2
        const r = 1 + (v-.38)*.44*Math.cos(6*a)
        position.setXYZ(i,original[i*3]*r,original[i*3+1]*r,original[i*3+2]*(.66+v)+Math.sin(9*a)*.44*v)
      }
      position.needsUpdate=true
      shape.computeVertexNormals()
      let radius=0
      for(let i=0;i<position.count;i++){
        radius=Math.max(radius,Math.hypot(position.getX(i),position.getY(i),position.getZ(i)))
      }
      mesh.scale.setScalar(2.18/radius)
      last=v
    }
    mesh.rotation.set(.33+rx+Math.sin(t*.23)*.23,.32+ry+.28*Math.cos(t*.36),.1+t*.17)
    renderer.render(scene,camera)
    c.drawImage(canvas,260,26,440,390)
  }
}
