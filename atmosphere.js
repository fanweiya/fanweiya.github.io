export function atmosphere($) {
  const root = document.documentElement, hero = $('.hero'), landscape = $('#landscape')
  const canvas = $('#wind'), ctx = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const buttons = document.querySelectorAll('.phases button')
  const particles = Array.from({length:94},() => ({
    x:Math.random(), y:Math.random(), size:Math.random(),phase:Math.random()*Math.PI*2
  }))
  let mode = 'auto', request = 0, width, height, running = false, frame
  async function choose(next) {
    mode = next
    const phase = mode === 'auto' ? root.dataset.live : mode
    const token = ++request
    if (phase !== root.dataset.phase) {
      const incoming = new Image()
      incoming.src = './media/'+phase+'.webp'
      try { await incoming.decode() } catch {
        if (token === request) mode = root.dataset.phase
        return
      }
      if (token !== request) return
      const previous = document.createElement('div')
      previous.className = 'previous'
      previous.style.backgroundImage = getComputedStyle(landscape).backgroundImage
      landscape.after(previous)
      root.dataset.phase = phase
      previous.getBoundingClientRect()
      previous.style.opacity = '0'
      setTimeout(() => previous.remove(),800)
      $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--sky').trim()
    }
    buttons.forEach(btn => {
      btn.classList.toggle('current',btn.dataset.phase === phase)
      btn.setAttribute('aria-pressed',String(btn.dataset.phase === mode))
    })
  }
  function resize() {
    const dpr = Math.min(2,devicePixelRatio)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width*dpr)
    canvas.height = Math.round(height*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    const w = Math.max(width,height*2.151), h = w/2.151
    const x = innerWidth <= 800 ? .85 : matchMedia('(max-aspect-ratio:7/5)').matches ? .67 : .7
    const robot = $('#robot')
    robot.style.left = (width-w)*x+w*.733+'px'
    robot.style.top = canvas.parentElement.offsetTop+(height-h)*.51+h*.445+'px'
    robot.style.width = w*.121+'px'
    robot.style.height = h*.35+'px'
  }
  let last = -50
  function draw(now) {
    frame = requestAnimationFrame(draw)
    if (now-last < 32) return
    last = now
    const night = root.dataset.phase === 'night'
    const t = now/1000
    ctx.clearRect(0,0,width,height)
    for (const [i,p] of particles.entries()) {
      const water = i < 65
      const x = water ? p.x*width*.65 : (p.x + t*(.006+p.size*.003))%1*width
      const y = water ? (.744+.208*p.y)*height : (.2+.8*p.y)*height+12*Math.sin(t+p.phase)
      const fade = Math.max(0,Math.sin(t*(1.3+p.size)+p.phase))
      if (fade < .02) continue
      ctx.fillStyle = night ? '#ffeab5' : '#fffaf2'
      ctx.globalAlpha = fade*(water ? .76 : .53)
      if (water) {
        ctx.fillRect(x,y,p.size*8+.7,1.15)
        if (fade>.87 && p.size>.6) ctx.fillRect(x+2,y-2,1,5)
      } else {
        ctx.beginPath()
        ctx.arc(x,y,p.size*1.65+.25,0,Math.PI*2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }
  function visibility() {
    cancelAnimationFrame(frame)
    if (running && !document.hidden && !reduced.matches) frame = requestAnimationFrame(draw)
    else ctx.clearRect(0,0,width,height)
  }
  function start() {
    choose('auto')
    buttons.forEach(btn => btn.onclick = () => choose(btn.dataset.phase))
    document.addEventListener('daylight',() => {if(mode === 'auto') choose('auto')})
    new ResizeObserver(resize).observe(canvas)
    new IntersectionObserver(entries => {running=entries[0].isIntersecting;visibility()}).observe(hero)
    reduced.addEventListener('change',visibility)
    document.addEventListener('visibilitychange',visibility)
    $('#sound').onclick = toggleSound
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
  return {start}
}
