const scenes = [
  ['harbor','港湾','Harbor'], ['coast','公路','Coastal road'], ['surf','冲浪','Surf']
]
const labels = {boat:'船', person:'人', car:'汽车', bicycle:'自行车', truck:'卡车', bus:'客车', backpack:'背包', handbag:'手袋', bird:'鸟', surfboard:'冲浪板'}
const colors = ['#53f5cc','#ff995c','#79baff','#ffe469','#ed8cff','#f77996','#a5ed64','#c5b9ff']
const depthColors = ['#24194b','#523897','#216fcb','#14bddd','#71edaa','#f8ed73','#ff994e','#ff5040']
const modes = [
  ['目标检测','Detection','Mask R-CNN','点一下框内查看分数。滑块上方的色柱显示预测分布，调高阈值，看看哪些目标先被过滤掉。','Tap a box to inspect its score. The bars show the score distribution. Raise the threshold to see which predictions disappear.','如何判断这个阈值合不合适？','How can I tell if this threshold works?'],
  ['语义分割','Semantic','LR-ASPP','同类像素共用一种颜色。调高阈值，观察哪些边缘最先露出原图。','Pixels of the same class share a color. Raise the threshold and look for edges that fade first.','为什么语义分割的边缘会有空缺？','Why are there gaps at object boundaries?'],
  ['实例分割','Instance','Mask R-CNN','每个实例单独着色。同一类中相邻的两个物体，也能分别检查它们的轮廓。','Each instance gets its own mask. Compare the outlines of neighboring objects in the same class.','同类物体重叠时，怎样评估分割质量？','How do I evaluate masks for overlapping instances?'],
  ['深度估计','Depth','Depth Anything V2 · Small','暖色更近，冷色更远。拖动滑块混合原图与深度图，检查物体边界。单张图只能比较相对远近。','Warm colors are closer. Blend the relative depth map with the source image to inspect boundaries. Values are not distances in meters.','从相对深度到实际距离，还缺什么？','What would it take to get real distances from this map?']
]
function pixels(image) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  const data = ctx.getImageData(0,0,canvas.width,canvas.height).data
  const result = new Uint8Array(data.length/4)
  for(let i=0;i<result.length;i++) result[i]=data[i*4]
  return result
}
async function loadScene(id){
  const path = './media/vision/'+id
  async function load(suffix) {
    const img = new Image()
    img.src=path+suffix
    await img.decode()
    return img
  }
  const [meta,img] = await Promise.all([fetch(path+'.json').then(r=>r.json()),load('.webp')])
  const keys = ['classes','scores','depth',...Array.from({length:Math.ceil(meta.objects.length/8)},(_,i)=>'instances'+i)]
  const maps = await Promise.all(keys.map(k=>load('-'+k+'.png').then(pixels)))
  const {classes:names,...rest}=meta
  const result={...rest,img,names,...Object.fromEntries(keys.map((key,i)=>[key,maps[i]]))}
  const bins=new Uint32Array(101)
  for(let i=0;i<result.classes.length;i++)if(result.classes[i])bins[result.scores[i]]++
  result.pixelScores=bins
  return result
}
function rgb(hex) {return [1,3,5].map(n=>parseInt(hex.slice(n,n+2),16))}
const palette = colors.map(rgb)
const heat = Array.from({length:256},(_,i)=>{
  const v=i/255*(depthColors.length-1),j=Math.min(Math.floor(v),depthColors.length-2)
  return rgb(depthColors[j]).map((n,k)=>n+(rgb(depthColors[j+1])[k]-n)*(v-j))
})
function boxes(c,data,objects,categories,name,viewWidth){
  const ratio=data.width/Math.max(300,viewWidth)
  const placed=[]
  const size=Math.min(33,Math.max(17,ratio*11)),h=size*1.58
  c.font='bold '+size+'px "Microsoft YaHei", sans-serif'
  c.textBaseline='middle'
  for(const o of objects){
    const [x,y,w,bh]=o.box
    const color=colors[categories.indexOf(o.label)%colors.length]
    c.strokeStyle='#07162799'
    c.lineWidth=ratio*3
    c.strokeRect(x,y,w,bh)
    c.lineWidth=ratio*1.6
    c.strokeStyle=color
    c.strokeRect(x,y,w,bh)
    const str=name(o.label)+' '+(o.score*100).toFixed(1)+'%'
    const width=c.measureText(str).width+size
    const tx=Math.max(0,Math.min(x,data.width-width))
    const ty=[y-h,y+bh,y,y+bh-h].find(top=>top>=0 && top+h<=data.height &&
      !placed.some(r=>tx<r.x+r.w && tx+width>r.x && top<r.y+h && top+h>r.y))
    if(ty===undefined) continue
    placed.push({x:tx,y:ty,w:width})
    c.fillStyle=color
    c.fillRect(tx,ty,width,h)
    c.fillStyle='#091b30'
    c.fillText(str,tx+size*.5,ty+h*.52)
  }
}
function renderMap(ctx,data,mode,value,n){
  const {width:w,height:h,classes,scores,depth}=data
  const layer=ctx.createImageData(w,h)
  const counts=new Map()
  const inUse=new Uint8Array(w*h)
  if(mode===2){
    for(let j=n-1;j>=0;j--){
      const bits=data['instances'+(j>>3)],flag=1<<(j%8)
      const [x,y,width,height]=data.objects[j].box
      for(let r=Math.max(y-3,0);r<Math.min(y+height+3,h);r++)
        for(let i=r*w+Math.max(0,x-3);i<r*w+Math.min(x+width+3,w);i++)
          if(bits[i]&flag) inUse[i]=j+1
    }
  }else if(mode===1){
    for(let i=0;i<classes.length;i++){
      const cls=classes[i]
      if(!cls||scores[i]<value)continue
      inUse[i]=cls
      counts.set(cls,1+(counts.get(cls)||0))
    }
  }
  const keys=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a))
  const index=Array.from({length:data.names.length},(_,i)=>keys.indexOf(i))
  for(let i=0;i<w*h;i++){
    const cls=inUse[i]
    if(mode!==3&&!cls)continue
    const rgb=mode===3?heat[depth[i]]:palette[(mode===1?index[cls]:cls-1)%palette.length]
    const edge=cls&&(cls!==inUse[i+2]||cls!==inUse[i-2]||cls!==inUse[i+2*w]||cls!==inUse[i-2*w])
    const k=i*4
    layer.data[k]=rgb[0];layer.data[k+1]=rgb[1];layer.data[k+2]=rgb[2]
    layer.data[k+3]=mode===3?255:edge?255:171
  }
  ctx.putImageData(layer,0,0)
  return {keys,area:[...counts.values()].reduce((a,b)=>a+b,0)}
}

export function vision($) {
  const canvas=$('#overlay'),ctx=canvas.getContext('2d'),input=$('#slider')
  const cache=new Map(),divider=$('#divider'),compare=$('#compare')
  const state={threshold:70,semantic:60,blend:90}
  let mode=0,scene=0,en=0,data,serial=0,info='',failed=false,paintedDepth=false
  const t=(zh,english)=>en?english:zh
  const name=key=>en?key:labels[key]||key
  const key=()=>mode===3?'blend':mode===1?'semantic':'threshold'
  const group=(selector,items,action)=>items.map((_,i)=>{
    const b=document.createElement('button')
    b.onclick=()=>action(i)
    $(selector).append(b)
    return b
  })
  const samples=group('#samples',scenes,i=>{if(i!==scene){scene=i;load()}})
  const probe=$('#probe'),histogram=$('#distribution')
  let point=null,pointInfo=''
  function inspect(){
    probe.hidden=true
    pointInfo=''
    if(!point||!data||!$('#split').hidden)return
    const [x,y]=point,idx=y*data.width+x
    let text=''
    if(mode===3){
      text=t('相对逆深度 ','Relative inverse depth ')+(data.depth[idx]/255).toFixed(2)
    }else if(mode===1){
      const cls=data.classes[idx]
      text=cls?name(data.names[cls])+' · '+data.scores[idx]+'%'+(data.scores[idx]<state.semantic?t(' 已过滤',' filtered'):''):t('背景','Background')
    }else{
      const j=data.objects.findIndex((obj,i)=>{
        if(obj.score*100<state.threshold)return false
        if(mode===2)return data['instances'+(i>>3)][idx]&(1<<(i%8))
        const [l,top,w,h]=obj.box
        return x>=l&&x<l+w&&y>=top&&y<top+h
      })
      const obj=data.objects[j]
      text=obj?name(obj.label)+' #'+(j+1)+' · '+(obj.score*100).toFixed(2)+'%':t('无保留目标','No match')
    }
    pointInfo=' Selected pixel ('+x+', '+y+'), top prediction: '+text+'.'
    probe.querySelector('span').textContent=text
    probe.hidden=false
    const px=canvas.offsetLeft+x/data.width*canvas.clientWidth,py=y/data.height*canvas.clientHeight
    probe.style.left=px+'px'
    probe.style.top=py+'px'
    const w=probe.querySelector('span').offsetWidth
    probe.style.setProperty('--tip-x',Math.max(4-px,Math.min(-w/2,probe.parentElement.clientWidth-w-4-px))+'px')
    probe.style.setProperty('--tip-y',py<53?'17px':'-45px')
  }
  canvas.onclick=e=>{
    if(!data)return
    const r=canvas.getBoundingClientRect()
    const next=[Math.floor((e.clientX-r.x)/r.width*canvas.width),Math.floor((e.clientY-r.y)/r.height*canvas.height)]
    point=point&&Math.hypot(point[0]-next[0],point[1]-next[1])<8?null:next
    inspect()
  }
  canvas.onkeydown=e=>{
    if(!data||!$('#split').hidden)return
    const delta={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],Enter:[0,0]}
    if(e.key==='Escape'){point=null;inspect();return}
    const d=delta[e.key]
    if(!d)return
    e.preventDefault()
    point=[data.width,data.height].map((size,k)=>Math.max(0,Math.min(size-1,(point?.[k]??Math.floor(size/2))+d[k]*(e.shiftKey?1:18))))
    inspect()
  }
  function distribution(v){
    histogram.hidden=mode===3||!data
    if(histogram.hidden)return
    const min=Number(input.min),count=30
    const bins=new Float64Array(count),kept=new Float64Array(count)
    function add(score,n){
      const j=Math.min(count-1,Math.floor((score-min)/(100-min)*count))
      bins[j]+=n
      if(score>=v)kept[j]+=n
    }
    if(mode===1)data.pixelScores.forEach((n,score)=>add(score,n))
    else data.objects.forEach(o=>add(o.score*100,1))
    if(!histogram.childElementCount)for(let i=0;i<count;i++)histogram.append(document.createElement('i'))
    const max=Math.max(1,...bins)
    bins.forEach((n,j)=>{
      const bar=histogram.children[j]
      bar.style.height=(n?Math.max(8,n/max*100):4)+'%'
      bar.style.setProperty('--kept',(n?kept[j]/n*100:0)+'%')
      const low=min+(100-min)*j/count,high=min+(100-min)*(j+1)/count
      bar.title=low.toFixed(1)+'–'+high.toFixed(1)+'% · '+kept[j]+' / '+n
    })
    histogram.title=t('置信度分布 · 橙色为保留部分','Score distribution · orange = retained')
  }
  const choices=group('#modes',modes,i=>{mode=i;paintedDepth=false;render()})
  samples.forEach((b,i)=>{
    const img=document.createElement('img')
    img.src='./media/vision/'+scenes[i][0]+'.webp'
    img.alt='';img.loading='lazy'
    b.append(img,document.createElement('span'))
  })
  function split(open){
    $('#split').hidden=!open
    canvas.tabIndex=open?-1:0
    if(open){point=null;inspect()}
    compare.setAttribute('aria-pressed',String(open))
    compare.querySelector('span').textContent=open?t('退出对比','Done'):t('对比原图','Compare')
    $('.scene').style.setProperty('--split',open?divider.value+'%':'0%')
  }
  compare.onclick=()=>{divider.value=50;split($('#split').hidden)}
  divider.oninput=()=>split(true)
  function render(){
    if($('#vision').hidden)return
    const m=modes[mode],v=state[key()]
    $('#meter').textContent=m[2]
    $('#submeter').textContent=data?t('预计算结果','Precomputed'):failed?t('加载失败','Unavailable'):t('加载中…','Loading…')
    $('#story').textContent=m[3+en]
    $('#deeper').textContent=m[5+en]
    $('#param').textContent=mode===3?t('深度图不透明度','Depth opacity'):mode===1?t('像素置信度阈值','Pixel confidence'):t('置信度阈值','Confidence threshold')
    input.min=mode===3||mode===1?0:10
    input.value=v
    input.disabled=!data
    $('#val').textContent=v+'%'
    input.setAttribute('aria-valuetext',v+'%')
    distribution(v)
    choices.forEach((b,i)=>{b.textContent=modes[i][en];b.setAttribute('aria-pressed',String(i===mode))})
    samples.forEach((b,i)=>{b.lastChild.textContent=b.title=scenes[i][1+en];b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(i===scene))})
    $('#recover').textContent=t('重新加载','Reload')
    $('#recover').hidden=!failed
    compare.disabled=!data
    divider.setAttribute('aria-label',t('原图占比','Original image share'))
    split(!$('#split').hidden)
    const legend=$('#legend')
    legend.replaceChildren()
    $('#amount').textContent='—'
    $('#units').textContent=''
    canvas.style.opacity=mode===3?v/100:1
    if(!data)return
    const keep=data.objects.filter(o=>o.score*100>=state.threshold)
    const categories=[...new Set(keep.map(o=>o.label))]
    const label=(text,idx)=>{
      const item=document.createElement('span')
      if(idx!==undefined)item.style.setProperty('--tag',colors[idx%colors.length])
      item.textContent=text
      legend.append(item)
    }
    info='Precomputed sample '+scenes[scene][2]+', '+m[en?1:0]+' ('+m[2]+'). '
    if(mode===3){
      if(!paintedDepth)renderMap(ctx,data,mode,v,0)
      paintedDepth=true
      $('#amount').textContent=t('相对深度','Relative depth')
      $('#units').textContent=''
      label(t('远','Far'));legend.append(document.createElement('i'));label(t('近','Near'))
      info+='Depth overlay opacity '+v+'%. No confidence threshold, metric depth or scale.'
    }else if(mode===1){
      const {keys,area}=renderMap(ctx,data,mode,v,0)
      const coverage=(area/data.width/data.height*100).toFixed(1)+'%'
      $('#amount').textContent=coverage
      $('#units').textContent=t('前景占比','foreground')
      keys.forEach((k,i)=>label(name(data.names[k]),i))
      info+='Pixel confidence >= '+v+'%, foreground '+coverage+', classes '+(keys.map(k=>data.names[k]).join(', ')||'none')+'.'
    }else{
      if(mode===0){
        ctx.clearRect(0,0,canvas.width,canvas.height)
        boxes(ctx,data,keep,categories,name,canvas.clientWidth)
      }else renderMap(ctx,data,mode,v,keep.length)
      $('#amount').textContent=String(keep.length).padStart(2,'0')
      $('#units').textContent=mode===2?t('个实例','instances'):t('个检测框','boxes')
      categories.forEach((k,i)=>label(name(k)+' ×'+keep.filter(o=>o.label===k).length,mode===0?i:undefined))
      info+='Object confidence >= '+v+'% retains '+keep.length+' of '+data.objects.length+' proposals. All candidates (class and score in %, descending): '+data.objects.map(o=>o.label+' '+(o.score*100).toFixed(4)).join(', ')+'.'
    }
    inspect()
    $('#measure').classList.toggle('depth',mode===3)
    canvas.setAttribute('aria-label',[scenes[scene][en+1],m[en],$('#amount').textContent+$('#units').textContent,legend.innerText].join(' · '))
  }
  async function load(){
    const version=++serial,id=scenes[scene][0]
    data=null;info='';failed=false;paintedDepth=false;point=null;inspect()
    split(false)
    $('.scene').classList.add('loading')
    render()
    if(!cache.has(id))cache.set(id,loadScene(id))
    try{
      const next=await cache.get(id)
      if(serial!==version)return
      data=next
      canvas.width=data.width;canvas.height=data.height
      $('#source').src=data.img.src
      $('.scene').style.setProperty('--ratio',data.width+'/'+data.height)
    }catch{
      cache.delete(id)
      if(serial!==version)return
      failed=true
    }
    $('.scene').classList.toggle('loading',failed)
    render()
  }
  $('#recover').onclick=load
  new ResizeObserver(()=>{if(data&&mode===0)render();else inspect()}).observe(canvas)
  return {
    show(language){en=language;if(!serial)load();else render()},
    set(value){state[key()]=value;render()},
    context:()=>info+pointInfo||'No predictions available yet.'
  }
}
