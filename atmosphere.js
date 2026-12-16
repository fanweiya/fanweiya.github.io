import {background,coast} from './coast.js'
import {gaze,fallback} from './gaze.js'

export function atmosphere($,tr,openChat) {
  const root=document.documentElement,hero=$('.hero'),landscape=$('#landscape')
  const canvas=$('#wind'),ctx=canvas.getContext('2d'),pilot=$('#pilot')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const buttons=document.querySelectorAll('.phases button[data-phase]')
  const robot=$('#robot'),motion=$('#motion')
  const preference=localStorage.getItem('coast-motion')
  let mode='auto',request=0,running=false,paused=preference?preference==='off':reduced.matches
  let frame,last=0,time=0,width,height,scale,x0,y0,plate,head,pending=false
  const enabled=()=>!paused
  const pose=gaze(hero,robot,$('#query'),openChat,enabled)
  async function choose(next) {
    mode=next
    const phase=mode==='auto'?root.dataset.live:mode
    const token=++request
    const incoming=new Image()
    incoming.src='./media/'+phase+'.webp'
    try{await incoming.decode()}catch{
      if(token===request) mode=root.dataset.phase
      return
    }
    if(token!==request)return
    if(phase!==root.dataset.phase){
      if(!reduced.matches&&!paused){
        const previous=document.createElement('div')
        previous.className='previous'
        previous.style.backgroundImage=getComputedStyle(landscape).backgroundImage
        landscape.after(previous)
        previous.getBoundingClientRect()
        previous.style.opacity='0'
        setTimeout(()=>previous.remove(),800)
      }
      root.dataset.phase=phase
      $('meta[name=theme-color]').content=getComputedStyle(root).getPropertyValue('--sky').trim()
    }
    buttons.forEach(btn=>{
      btn.classList.toggle('current',btn.dataset.phase===phase)
      btn.setAttribute('aria-pressed',String(btn.dataset.phase===mode))
    })
    plate={phase,image:incoming,paint:null}
    visibility()
  }
  function place(el,x,y,w,h,top=0){
    el.style.left=x0+x*scale+'px';el.style.top=top+y0+y*scale+'px'
    el.style.width=w*scale+'px';el.style.height=h*scale+'px'
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight
    if(!width||!height)return
    const dpr=Math.min(1.65,devicePixelRatio,2200/width,1550/height)
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
    const position=getComputedStyle(landscape).backgroundPosition.split(' ').map(parseFloat)
    scale=Math.max(width/1840,height/855)
    x0=(width-scale*1840)*position[0]/100
    y0=(height-scale*855)*position[1]/100
    place(robot,1328,368,248,337,canvas.parentElement.offsetTop)
    place(pilot,1358,335,500,220)
    ctx.scale(canvas.width/width,canvas.height/height)
    ctx.translate(x0,y0);ctx.scale(scale,scale)
    if(running&&!paused)draw(performance.now(),true)
  }
  async function initHead(){
    if(pending||head)return
    pending=true
    try{
      const gl=pilot.getContext('webgl2',{alpha:true,antialias:true})
      if(!gl)return
      const mod=await import('./pilot.js')
      head=mod.pilot(pilot,gl)
      pilot.addEventListener('webglcontextlost',e=>{
        e.preventDefault()
        head=null;pilot.hidden=true
      },{once:true})
      pilot.addEventListener('webglcontextrestored',()=>{pending=false;initHead()},{once:true})
    }catch{head=null;pilot.hidden=true}
  }
  function draw(now,force=false){
    if(!plate||!scale||paused||!running||document.hidden)return
    if(!force&&now-last<31)return
    const dt=last?Math.min(.04,Math.max(.001,(now-last)*.001)):1/30
    last=now
    time+=dt
    ctx.clearRect(-x0/scale,-y0/scale,width/scale,height/scale)
    if(!plate.paint)plate.paint=background(plate.image,plate.phase)
    const p=pose(time,dt)
    if(head){
      try{head(p,plate.phase,plate.image)}catch{head=null}
    }
    pilot.hidden=!head
    plate.paint(ctx,!!head)
    coast(ctx,plate.phase,time)
    if(!head)fallback(ctx,p,plate.phase==='night')
    else{
      // The neck collar stays behind the freely pivoting helmet.
      ctx.fillStyle='#202331';ctx.fillRect(1472,478,31,24)
      ctx.fillStyle='#776c62';ctx.fillRect(1477,491,4,10)
      ctx.fillStyle='#514843';ctx.fillRect(1472,496,30,2)
    }
    if(p.typing>0){
      const screen=ctx.createRadialGradient(1390,554,0,1390,554,73)
      screen.addColorStop(0,'#64e5ff7a');screen.addColorStop(1,'#8fffff00')
      ctx.fillStyle=screen;ctx.globalAlpha=p.typing*(.79+.21*Math.sin(time*20))
      ctx.fillRect(1317,481,146,146);ctx.globalAlpha=1
    }
  }
  function animate(now){
    draw(now)
    frame=requestAnimationFrame(animate)
  }
  function visibility(){
    cancelAnimationFrame(frame)
    last=0
    if(running&&!document.hidden&&!paused&&plate&&!$('#chat').open){
      initHead()
      frame=requestAnimationFrame(animate)
    }else if(paused){
      pilot.hidden=true
      ctx.save();ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.restore()
    }
  }
  function localize(){
    const label=tr(paused?'play':'pause')
    motion.title=label
    motion.setAttribute('aria-label',label)
    motion.classList.toggle('paused',paused)
  }
  function start(){
    choose('auto')
    buttons.forEach(btn=>btn.onclick=()=>choose(btn.dataset.phase))
    motion.onclick=()=>{
      paused=!paused
      localStorage.setItem('coast-motion',paused?'off':'on')
      localize();visibility()
    }
    document.addEventListener('daylight',()=>{if(mode==='auto')choose('auto')})
    new ResizeObserver(resize).observe(canvas)
    new MutationObserver(visibility).observe($('#chat'),{attributeFilter:['open']})
    new IntersectionObserver(entries=>{running=entries[0].isIntersecting;visibility()}).observe(hero)
    reduced.addEventListener('change',()=>{paused=reduced.matches||localStorage.getItem('coast-motion')==='off';localize();visibility()})
    document.addEventListener('visibilitychange',visibility)
    $('#sound').onclick=toggleSound
  }
  let audio
  async function toggleSound() {
    if (!audio) {
      audio = new AudioContext()
      const sea = audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
      const data = sea.getChannelData(0)
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
      const noise=audio.createBufferSource(),low=audio.createBiquadFilter(),volume=audio.createGain()
      noise.buffer=sea;noise.loop=true;low.type='lowpass';low.frequency.value=620;volume.gain.value=.082
      noise.connect(low).connect(volume).connect(audio.destination)
      noise.start()
      const wave=audio.createOscillator(),depth=audio.createGain()
      wave.frequency.value=.146;depth.gain.value=.038;wave.connect(depth).connect(volume.gain);wave.start()
      const notes=[293.66,440,554.37,659.26,880,739.99,554.37,440]
      let at=0
      function note(){
        if(audio.state!=='running') return
        const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
        osc.frequency.value=notes[at++%notes.length];gain.gain.setValueAtTime(0,t)
        gain.gain.linearRampToValueAtTime(.038,t+.13);gain.gain.exponentialRampToValueAtTime(.0001,t+4.6)
        osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+5)
      }
      setInterval(note,2300)
      await audio.resume()
      note()
    } else if(audio.state==='running') await audio.suspend()
    else await audio.resume()
    $('#sound').setAttribute('aria-pressed',String(audio.state==='running'))
  }
  return {start,localize}
}
