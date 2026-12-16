const presets=[
  ['沿海公路','Coastal drive','夏日沿海公路，一辆明黄色复古小车驶向远处灯塔，骑行者沿海岸前进，阳光照亮碧蓝海面，胶片旅行摄影。','A yellow vintage car and cyclists on a winding summer coast road towards a lighthouse, glittering blue water, warm film photography.'],
  ['海底花园','Reef garden','潜水机器人探照灯照亮了深海的荧光珊瑚花园，透明水母缓缓漂过，靛蓝和琥珀色，手绘动画电影质感。','A tiny diving robot illuminates a garden of glowing corals and floating jellyfish. Indigo and amber, hand-painted animation still.'],
  ['云上电车','Sky tram','一辆橘红色电车穿过云海上的高架桥，远处风车转动，日出玫瑰金，细腻的纸雕微缩景观，移轴镜头。','A vermilion tram on a viaduct above a sea of clouds, windmills in the distance, rose-gold sunrise, miniature paper diorama, tilt shift.']
]
const friendly={'sensenova-u1.5-lite':'SenseNova U1.5 Lite','agnes-image-2.1-flash':'Agnes Image 2.1 Flash',zimage:'Z-Image'}
const messages={
  blank:['先写一句画面描述。','Describe your image first.'],
  waiting:['正在生成，可切换到其他工作台。','Generating. You can explore other tabs.'],
  stopped:['已停止等待。','Stopped waiting.'],
  unsafe:['请改用适合公开展示的画面描述。','Please use a family-friendly description.'],
  limited:['请求较多，请稍后再试。','Service busy. Try again later.'],
  timeout:['等待超时。请重试或更换模型。','Timed out. Retry or switch models.'],
  fail:['未收到可用的图片。请重试或换个模型。','No usable image returned. Retry or switch models.'],
  fallback:['首选模型未出图，已自动切换。','The gateway switched to another model.'],
  empty:['','']
}
async function requestImage(prompt,model,aspect,signal){
  const response=await fetch('https://ai.fanweiya.qzz.io/v1/images/generations',{
    method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal,
    headers:{'Content-Type':'application/json',Authorization:'Bearer public'},
    body:JSON.stringify({model,n:1,aspect_ratio:aspect,response_format:'b64_json',prompt})
  })
  if(!response.ok)throw Error(response.status===429?'limited':'fail')
  const result=await response.json()
  const actual=response.headers.get('X-Gateway-Actual-Model')||result.model
  const b64=result.data?.[0]?.b64_json
  if(typeof b64!=='string'||b64.length>36e6)throw Error('fail')
  const raw=atob(b64.replace(/^data:image\/(?:webp|png|jpeg);base64,/, ''))
  const type=raw.startsWith('\x89PNG\r\n\x1a\n')?'png':raw.startsWith('\xff\xd8\xff')?'jpeg':raw.startsWith('RIFF')&&raw.slice(8,12)==='WEBP'?'webp':null
  if(!type)throw Error('fail')
  const bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  const url=URL.createObjectURL(new Blob([bytes],{type:'image/'+type}))
  const img=new Image()
  img.src=url
  try{
    await img.decode()
    signal.throwIfAborted()
    return {url,type,actual:/^[\w.\/-]{1,75}$/.test(actual||'')?actual:'',requested:model,width:img.naturalWidth,height:img.naturalHeight}
  }catch(e){URL.revokeObjectURL(url);throw e}
}
export function generator($){
  const prompt=$('#prompt'),form=$('#generate-form'),submit=$('#make'),art=$('#art'),save=$('#save-art'),model=$('#model')
  let en=0,active=null,status='empty',selected=0,result=null,start=0,clock
  const t=(zh,english)=>en?english:zh
  const buttons=presets.map((pair,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.onclick=()=>{selected=i;prompt.value=pair[2+en];status='empty';render();prompt.focus()}
    $('#presets').append(b)
    return b
  })
  prompt.oninput=()=>{selected=-1;status='empty';render()}
  function time(){
    $('#processing span').textContent=t('绘制中','Rendering')+'  ·  '+Math.floor((performance.now()-start)/1000)+' s'
  }
  function render(){
    if(selected>=0)prompt.value=presets[selected][2+en]
    buttons.forEach((b,i)=>{b.textContent=presets[i][en];b.setAttribute('aria-pressed',String(selected===i))})
    if(!$('#studio').hidden){
      $('#meter').textContent='TEXT → IMAGE'
      $('#submeter').textContent=result?result.width+' × '+result.height:t('示例图','Example')
    }
    art.alt=result?t('本次生成的图像','Generated image'):presets[0][2+en]
    const actual=result?(friendly[result.actual]||result.actual||t('未报告','Unreported')):friendly['sensenova-u1.5-lite']
    $('#credit').textContent=(result?t('实际模型 · ','Rendered by '):t('示例 · ','Example · '))+actual
    save.hidden=!result
    save.textContent=t('下载原图 ↓','Download ↓')
    $('#image-status').textContent=messages[status][en]
    submit.textContent=active?t('停止等待','Cancel'):t('生成图片 ↗','Generate image ↗')
    $('#processing').hidden=!active
    form.querySelectorAll('select,textarea,#presets button').forEach(el=>el.disabled=!!active)
    if(active)time()
  }
  form.onsubmit=async event=>{
    event.preventDefault()
    if(active){active.abort();return}
    const text=prompt.value.trim()
    if(!text){status='blank';render();return}
    if(/裸[体身露女男]|脱光|色情|成人片|性暗示|性化儿童|\b(?:nsfw|naked|nudity|nudes?|porn\w*|sexual\w*|undressed|topless)\b/i.test(text.normalize('NFKC'))){
      status='unsafe';render();return
    }
    const controller=new AbortController()
    active=controller
    let timeout=false
    const timer=setTimeout(()=>{timeout=true;controller.abort()},180000)
    start=performance.now()
    clock=setInterval(time,1000)
    status='waiting'
    render()
    try{
      const next=await requestImage(text,model.value,$('#ratio').value,controller.signal)
      if(result)URL.revokeObjectURL(result.url)
      result=next
      art.src=save.href=next.url
      save.download='fanweiya-'+Date.now()+'.'+next.type
      status=next.actual&&next.requested!=='image'&&next.requested!==next.actual?'fallback':'empty'
    }catch(e){
      status=timeout?'timeout':controller.signal.aborted?'stopped':e.message==='limited'?'limited':'fail'
    }finally{
      clearTimeout(timer)
      clearInterval(clock)
      active=null
      render()
    }
  }
  return {
    show(language){en=language;render()},
    context:()=> 'Image generation. Preferred model '+model.value+', aspect ratio '+$('#ratio').value+'. Status '+status+'. '+(result?'Last result model reported by the gateway: '+(result.actual||'unknown')+'.':'Only an example is displayed.')
  }
}
