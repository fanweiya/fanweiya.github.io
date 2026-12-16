import {vision} from './vision.js'
import {generator} from './generator.js?v=3'
import {sketches, surroundings} from './sketches.js?v=2'

const fields = [
  {
    title:['生成式 AI','Generative AI'],skills:['图像、视频、语音、3D 创作','Images, video, speech and 3D'],
    text:['“再弯一点”到底是多少？我喜欢把创作里的选择做成可以调节的参数。试着旋转这个三维结，拖动滑块改变轮廓，找到满意的角度再保存。','How much is “a little more curved”? I like turning creative decisions into controls that people can try themselves. Rotate the knot, adjust its silhouette and save the view you like.'],
    ask:['从一张图做成视频，怎样让主体保持一致？','How do you keep a subject consistent from image to video?'],
    label:['形变幅度','Deformation'],action:['保存图片','Save image'],initial:38,mode:'FORM'
  },{
    title:['人工智能','Artificial intelligence'],skills:['深度学习、计算机视觉、模型训练与推理部署','Deep learning, computer vision, training and inference'],
    initial:70,mode:'VISION'
  },{
    title:['AI Agent','AI agents'],skills:['智能体协作、工具开发、自动化','Agent coordination, tool development and automation'],
    text:['如果工具调用中断，已经完成的工作还需要再做一次吗？这里把规划、执行和复核分给三个智能体。点击恢复任务，观察它们如何从中断处继续。','When a tool call fails, how much work needs repeating? Three agents handle planning, execution and review. Resume the task to see how the completed plan is reused.'],
    ask:['智能体重试时，怎样避免重复执行？','How can an agent retry without duplicating work?'],
    label:['演示速度','Playback speed'],action:['恢复任务','Resume task'],other:['重新演示','Start again'],initial:50,mode:'AGENTS'
  },{
    title:['软件工程','Software engineering'],skills:['桌面应用、Web、后端服务','Desktop apps, web and backend services'],
    text:['同一份内容，在宽屏上可以左右排开，在手机上要重新安排阅读顺序。拖动滑块改变这张小网页的宽度，试试什么时候应该换布局。','The same content needs a different reading order on a phone and a desktop. Resize this miniature page and see where the layout switches.'],
    ask:['桌面应用和网页怎么共用一套后端？','How can desktop and web apps share a backend?'],
    label:['预览宽度','Preview width'],action:['切换天色','Change sky'],initial:78,mode:'LAYOUT'
  },{
    title:['嵌入式与物联网','Embedded & IoT'],skills:['ESP32、智能家居、固件开发','ESP32, smart homes and firmware'],
    text:['我喜欢把一句语音指令变成设备的动作。这里模拟 ESP32 调光，滑块改变输出的脉冲宽度，窗里的灯也随之变亮或变暗。','I like turning a spoken command into a physical response. This ESP32 dimmer simulation varies the pulse width as you adjust the light in the window.'],
    ask:['ESP32 如何在断网时继续控制灯光？','How could an ESP32 keep the lights working offline?'],
    label:['占空比','Duty cycle'],action:['关灯','Lights off'],other:['开灯','Lights on'],initial:66,mode:'ESP32'
  },{
    title:['基础设施','Infrastructure'],skills:['GPU 服务器、容器、云服务、网络','GPU servers, containers, cloud services and networking'],
    text:['推理服务忙起来时，我会看请求究竟排在哪台机器上。这是三台处理速度不同的服务器。增加请求量，比较轮询与按可用算力分配时的排队情况。','When inference slows down, I look at which server has the queue. Send requests to three simulated servers with different speeds, then compare round-robin routing with capacity-aware routing.'],
    ask:['推理服务怎样分配不同长度的请求？','How should inference servers route requests of different lengths?'],
    label:['每秒请求','Requests/sec'],action:['按算力分配','Use capacity'],other:['切换轮询','Round robin'],initial:70,mode:'ROUTING'
  }
]
const paths=[
  'M12 3 3 8v9l9 5 9-5V8zM3 8l9 5 9-5M12 13v9',
  'M3 8V4h5m8 0h5v4m0 8v4h-5M8 20H3v-4M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  'M5 7h14v12H5zM12 7V3m-2 0h4M9 12v2m6-2v2M2 11v4m20-4v4',
  'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  'M3 4h18v6H3zM3 14h18v6H3zM7 7h.5M7 17h.5M12 7h5m-5 10h5'
]
export function workbench($,ask){
  const tabs=$('#tabs'),canvas=$('#screen'),slider=$('#slider'),act=$('#act')
  const c=canvas.getContext('2d')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const state=fields.map(f=>({value:f.initial,count:0}))
  const title=$('#meter'),right=$('#submeter')
  const cv=vision($),studio=generator($)
  const creative=[...$('#generate').children]
  const order=[1,0,2,3,4,5]
  let imageMode=true
  const isImage=()=>at===0&&imageMode
  const isSketch=()=>at!==1&&!isImage()
  let at=location.hash==='#generate'?0:1,lang=0,visible=false,frame,last=0,elapsed=0,rx=0,ry=0,dragging
  let renderShape,loading=false
  const local = pair=>pair[lang]
  const s=()=>state[at]
  const setText = (element,text) => {if(element.textContent!==text) element.textContent=text}
  async function init3D(){
    if(loading || renderShape)return
    loading=true
    const surface=document.createElement('canvas')
    const gl=surface.getContext('webgl2',{alpha:true,antialias:true})
    if(!gl)return
    const {sculpture}=await import('./shape.js')
    renderShape=sculpture(surface,gl)
    surface.addEventListener('webglcontextlost',()=>{renderShape=null;loading=false;paint()},{once:true})
    paint()
  }
  function actionText(){
    const item=fields[at]
    const second = (at===2 && !!s().resume) || (at===4 && !s().value) || (at===5 && s().count%2)
    setText(act,local(second ? item.other : item.action))
  }
  function paint(){
    if(!isSketch())return
    const item=fields[at],current=s(),v=current.value/100,t=elapsed
    const unit=[current.value+'%','',(.5+v).toFixed(2)+'×',Math.round(320+1120*v)+' px',current.value+'%',String(1+Math.round(v*29))][at]
    setText($('#val'),unit)
    setText(title,'0'+(at+1)+' / '+item.mode)
    actionText()
    c.save()
    surroundings(c,t)
    const info=sketches[at](c,t,v,current,lang,renderShape,rx,ry)
    setText(right,info)
    c.restore()
  }
  function tick(now){
    frame=requestAnimationFrame(tick)
    const dt=now-last
    if(dt<33)return
    if(!reduce.matches || (at===2 && s().resume))elapsed+=Math.min(dt,70)*.001
    last=now
    if(!reduce.matches || (at===2 && s().resume))paint()
  }
  function run(){
    cancelAnimationFrame(frame)
    if(visible && !document.hidden && isSketch()){
      if(!at)init3D()
      paint()
      last=performance.now()
      frame=requestAnimationFrame(tick)
    }
  }
  function show(idx,focus=false){
    at=idx
    const item=fields[idx]
    for(const i of order){
      const btn=$('#tab-'+i)
      btn.setAttribute('aria-selected',String(i===idx))
      btn.tabIndex=i===idx?0:-1
    }
    $('#experiment').setAttribute('aria-labelledby','tab-'+idx)
    if(focus)$('#tab-'+idx).focus()
    $('#skills').textContent=local(item.skills)
    $('#generate').hidden=idx!==0
    creative.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(!imageMode))))
    $('#vision').hidden=$('#vision-tools').hidden=idx!==1
    $('#studio').hidden=$('#generate-form').hidden=!isImage()
    $('#story').hidden=isImage()
    $('.stage').hidden=act.hidden=!isSketch()
    $('#tuning').hidden=isImage()
    $('#distribution').hidden=true
    $('#instrument').dataset.kind=idx===1?'vision':isImage()?'studio':'sketch'
    if(!isSketch()){
      cancelAnimationFrame(frame)
      if(idx===1)cv.show(lang)
      else{
        studio.show(lang)
        $('#deeper').textContent=lang?'How can I write a better image prompt?':'如何把画面描述写得更准确？'
      }
      return
    }
    slider.min=0
    slider.removeAttribute('aria-valuetext')
    slider.disabled=false
    $('#param').textContent=local(item.label)
    $('#story').textContent=local(item.text)
    $('#deeper').textContent=local(item.ask)
    slider.value=s().value
    canvas.style.cursor=idx?'default':'grab'
    canvas.style.touchAction=idx?'auto':'pan-y'
    canvas.setAttribute('aria-label',local(item.title)+' · '+local(item.text))
    canvas.tabIndex=idx?-1:0
    paint()
    run()
  }
  creative.forEach((b,i)=>b.onclick=()=>{imageMode=i===0;show(0)})
  function openStudio(){
    imageMode=true
    show(0)
    tabs.scrollIntoView({block:'start'})
  }
  $('#hero-draw').onclick=$('#create-link').onclick=e=>{
    e.preventDefault()
    if(location.hash!=='#generate')history.pushState(null,'','#generate')
    openStudio()
  }
  window.addEventListener('hashchange',()=>{
    if(location.hash==='#generate')openStudio()
    else if(location.hash==='#lab')show(1)
  })
  if(location.hash==='#generate')window.addEventListener('load',openStudio,{once:true})
  order.forEach(index=>{
    const button=document.createElement('button')
    button.id='tab-'+index
    button.setAttribute('role','tab')
    button.setAttribute('aria-controls','experiment')
    button.onclick=()=>{
      if(index===0&&at!==0)imageMode=true
      if(location.hash==='#generate'&&index!==0)history.replaceState(null,'','#lab')
      show(index)
    }
    button.onkeydown=e=>{
      const p=order.indexOf(at)
      const to={ArrowRight:(p+1)%6,ArrowDown:(p+1)%6,ArrowLeft:(p+5)%6,ArrowUp:(p+5)%6,Home:0,End:5}[e.key]
      if(to!==undefined){e.preventDefault();show(order[to],true)}
    }
    tabs.append(button)
  })
  slider.oninput=()=>{
    if(at===1)return cv.set(Number(slider.value))
    s().value=Number(slider.value)
    paint()
  }
  act.onclick=()=>{
    const current=s()
    if(!at){
      paint()
      const link=document.createElement('a')
      link.download='fanweiya-form-'+current.value+'.png'
      link.href=canvas.toDataURL('image/png')
      link.click()
      return
    }
    current.count++
    if(at===2) current.resume=current.resume?0:performance.now()
    if(at===4){
      if(current.value){current.prev=current.value;current.value=0}
      else current.value=current.prev||66
      slider.value=current.value
    }
    paint()
  }
  $('.lab-question').onclick=()=>ask($('#deeper').textContent)
  canvas.onpointerdown=e=>{
    if(at!==0)return
    dragging=[e.clientX,e.clientY,rx,ry]
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor='grabbing'
  }
  canvas.onpointermove=e=>{
    if(!dragging || at!==0)return
    ry=dragging[3]+(e.clientX-dragging[0])*.012
    rx=dragging[2]+(e.clientY-dragging[1])*.012
    paint()
  }
  canvas.onlostpointercapture=()=>{dragging=null;canvas.style.cursor=at?'default':'grab'}
  canvas.onkeydown=e=>{
    if(at || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    if(e.key==='ArrowUp'||e.key==='ArrowDown')rx+=e.key==='ArrowUp'?-.2:.2
    else ry+=e.key==='ArrowLeft'?-.2:.2
    paint()
  }
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;run()},{rootMargin:'150px'}).observe(canvas)
  document.addEventListener('visibilitychange',run)
  document.addEventListener('daylight',paint)
  document.addEventListener('previewready',paint)
  function context(){
    if(at===1)return cv.context()
    if(isImage())return studio.context()
    return [fields[at].mode,fields[at].label[1],$('#val').textContent,
      at===2?(s().resume?'resumed':'paused after planning'):at===5?(s().count%2?'capacity-aware':'round robin'):right.textContent].join(' · ')
  }
  return {context,openStudio,localize(language){
    lang=language
    for(const i of order){
      $('#tab-'+i).innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[i]+'"/></svg><span>'+local(fields[i].title)+'</span>'
    }
    show(at)
  }}
}
