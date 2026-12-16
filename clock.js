(() => {
  const clock = new Intl.DateTimeFormat('en-GB', {
    hourCycle: 'h23', hour:'2-digit', minute:'2-digit'
  })
  function update() {
    const time = clock.format(new Date())
    const hour = Number(time.slice(0, 2))
    const phase = hour < 5 || hour >= 19 ? 'night' : hour < 9 ? 'dawn' : hour < 16 ? 'day' : 'dusk'
    const root = document.documentElement
    const face = document.getElementById('time')
    if (face && face.textContent!==time) face.textContent = time
    if (phase !== root.dataset.live) {
      root.dataset.live = phase
      if (!root.dataset.phase) root.dataset.phase = phase
      else document.dispatchEvent(new Event('daylight'))
    }
  }
  update()
  document.addEventListener('DOMContentLoaded', update)
  document.addEventListener('visibilitychange', update)
  setInterval(update, 1000)
})()
