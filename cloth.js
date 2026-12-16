// Vertical sections of the scarf in the four registered panoramas.
const top=[494,494,495,494,494,492,490,489,487,484,481,475,471,466,460,456,452,450,447,446,446,446,446,446,448,448,448,447,443,439,436,433,429,425,423,421,419,418,418,420,420,420,425,427,428,425,428]
const bottom=[529,525,528,530,531,533,533,532,530,528,525,521,517,513,508,503,499,496,493,490,490,492,493,493,491,489,485,483,480,477,474,471,467,465,467,468,470,473,475,477,477,473,475,483,485,487,486]
const pairs=top.map((y,i)=>[1536+6*i,y,bottom[i]])
export function scarfOutline(c){
  c.beginPath()
  for(const [x,y] of pairs)c.lineTo(x,y-3)
  c.lineTo(1819,418);c.lineTo(1819,491)
  for(const [x,,y] of pairs.slice().reverse())c.lineTo(x,y+(x>1760?6:3))
  c.closePath();c.fill()
}
export function cloth(scene,T){
  const cols=84,rows=22,stride=cols+1,count=stride*(rows+1)
  const pos=new T.BufferAttribute(new Float32Array(count*3),3)
  const uv=new T.BufferAttribute(new Float32Array(count*2),2)
  const shade=new T.BufferAttribute(new Float32Array(count*3),3)
  const faces=[],rest=[]
  // Store texture coordinates in the undisturbed material. Frayed ends
  // have varying free lengths, but the same attachment at the collar.
  for(let row=0;row<=rows;row++){
    const v=row/rows
    const end=1791+16*Math.cos(v*7.1)+6*Math.sin(row*12)+10*Math.cos(row*2.81)
    for(let col=0;col<=cols;col++){
      const u=col/cols,i=col+row*stride
      const x=1534+(end-1534)*u
      const f=Math.min(40,Math.max(0,(x-1536)/6)),a=Math.floor(f)
      const lerp=values=>values[a]+(values[a+1]-values[a])*(f-a)
      const y0=lerp(top),y1=lerp(bottom)
      const mid=(y0+y1)*.5,offset=(y1-y0-2)*(v-.5)
      rest.push({x,mid,offset,u,v})
      uv.setXY(i,(Math.min(x,1776)-1526)/260,1-(mid+offset-410)/136)
      if(row<rows&&col<cols)faces.push(i,i+stride,i+1,i+1,i+stride,i+stride+1)
    }
  }
  const cloth=new T.BufferGeometry()
  cloth.setIndex(faces)
  cloth.setAttribute('position',pos);cloth.setAttribute('uv',uv);cloth.setAttribute('color',shade)
  const sheet=document.createElement('canvas')
  sheet.width=260;sheet.height=136
  const texture=new T.CanvasTexture(sheet)
  texture.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({map:texture,vertexColors:true,side:T.DoubleSide})
  const ribbon=new T.Mesh(cloth,material)
  ribbon.frustumCulled=false
  scene.add(ribbon)
  let prev
  return (t,source)=>{
    if(source!==prev){
      sheet.getContext('2d').drawImage(source,1526,410,260,136,0,0,260,136)
      texture.needsUpdate=true
      prev=source
    }
    for(let i=0;i<count;i++){
      const {x,mid,offset,u,v}=rest[i]
      const phase=u*9.5-3.7*t
      const slow=u*4.1-1.66*t
      const twist=.54*u*Math.sin(phase+.64)+.21*u*Math.cos(slow)
      const wave=u*(10*Math.sin(phase)+7*Math.sin(slow))
      const depth=u*(16*Math.cos(phase)+7*Math.sin(slow))
      const fold=Math.sin(v*7.5+phase)*u
      const free=u**5
      const px=x+u*3*Math.sin(slow)+offset*.1*Math.sin(phase)*u
      const py=mid+wave+Math.cos(twist)*offset+1.5*fold+free*3*Math.sin(v*18-t*6)
      pos.setXYZ(i,px-1493,445-py,-105+depth+Math.sin(twist)*offset+4*fold)
      const light=1+.20*Math.sin(twist)+.075*fold
      shade.setXYZ(i,light,light,light)
    }
    pos.needsUpdate=true
    shade.needsUpdate=true
  }
}
