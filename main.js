import {assistant} from './assistant.js?v=6'
import {workbench} from './workbench.js?v=6'
import {atmosphere} from './atmosphere.js?v=6'

const $ = selector => document.querySelector(selector)
const root = document.documentElement
const words = {
  work:['工作台','Workbench'], about:['关于我','About'],auto:['自动','Auto'],
  tagline:['我和一线团队一起，把 AI 接进每天用的系统。','I work with teams to build AI into the tools they use every day.'],
  explore:['探索六个领域','Explore six fields'],workTitle:['工程工作台','Workbench'],
  draw:['AI 生图','Create an image'],imageMode:['AI 生图','Text to image'],shapeMode:['3D 雕塑','3D sculpture'],
  prompt:['画面描述','Image prompt'],ratio:['画幅','Aspect ratio'],
  artNote:['fanweiya.github.io 会将画面描述发送至外部 AI 服务，请勿填写隐私信息。','fanweiya.github.io sends your prompt to an external AI service. Keep personal details private.'],
  bioTitle:['你好，我是 fanweiya。','Hi, I’m fanweiya.'],
  bio:['作为 FDE，我喜欢先和使用系统的人一起走完一遍流程。哪一步最费时间？哪种错误最难挽回？我会挑出一个具体问题，用真实样本做原型，接入现有工具。上线后，再和团队一起看处理时间、错例和需要人工接手的环节。','As a forward deployed engineer, I start by walking through a task with the people who do it. Where does time disappear? Which mistakes are hardest to undo? I prototype one change with real examples, integrate it into the existing tools, then check turnaround times, errors and human handoffs with the team after deployment.'],
  up:['回到顶部','Back to top'],copy:['复制邮箱','Copy email'],copied:['已复制','Copied'],
  what:['FDE 做什么？','What’s an FDE?'],try:['试个场景','Try a scenario'],meet:['怎么联系？','Get in touch'],
  chatTitle:['fanweiya 的 AI 助手','fanweiya’s AI guide'],
  hello:['和我聊聊','Let’s chat'],pause:['暂停动画','Pause motion'],play:['播放动画','Play motion'],
  welcome:['你好！我可以介绍 fanweiya 如何做现场工程，也可以帮你梳理一个工作流程。哪一步最费时间，或者最容易出错？','Hi! I can introduce fanweiya’s work or help you scope a change to a workflow. Which step takes the most time or causes the most errors?'],
  ask:['问问 AI，或聊一个现场难题…','Ask AI about me or your workflow…'],follow:['继续提问…','Ask a follow-up…'],
  example:['例如，工单需要人工分类，分错后还得重新派单。怎样小范围试用 AI，又能让人随时接手？','Suppose a team sorts support tickets manually and often has to reroute them. How could they pilot AI while keeping people in control?'],
  notice:['fanweiya.github.io 会将你的问题、近期对话等信息发送至外部 AI 服务。回答可能有误，请勿输入隐私信息。','fanweiya.github.io sends information such as your questions and recent messages to an external AI service. Answers may be inaccurate. Keep personal details private.'],
  waiting:['正在想…','Thinking…'],retry:['重试','Retry'],error:['暂时没有收到完整回答。可以重试，或通过 fanweiya.ai@gmail.com 联系本人。','I couldn’t get a full reply. Try again or email fanweiya.ai@gmail.com.'],
  limited:['现在提问的人有点多，请稍后再试。','The assistant is busy. Please try again shortly.'],
  send:['发送问题','Send question'],stop:['停止回答','Stop response'],stopped:['已停止回答。','Response stopped.'],
  clear:['清空对话','Clear conversation'],dismiss:['关闭对话','Close chat'],
  sound:['海岸环境音','Coastal ambience'],sky:['切换天色','Change time of day'],
  dawn:['清晨','Dawn'],day:['白天','Day'],dusk:['黄昏','Dusk'],night:['夜晚','Night'],
  sync:['跟随本地时间','Follow local time'],locale:['Switch to English','切换到中文'],
  fields:['六个技术领域','Six areas of work']
}
let lang = localStorage.getItem('site-language') === 'en' ? 1 : 0
const tr = key => words[key][lang]
const label = (el, text) => {el.setAttribute('aria-label',text);el.title=text}
const guide = assistant($,tr,['what','try','meet'],()=>lab.context(),()=>lab.openStudio())
const lab = workbench($,guide.ask)
const sky = atmosphere($,tr,guide.show)
const arrow = '<svg aria-hidden="true"><use href="#slash"/></svg>'
function localize() {
  root.lang = lang ? 'en' : 'zh-CN'
  document.querySelectorAll('[data-i]').forEach(el => el.textContent = tr(el.dataset.i))
  document.querySelectorAll('[data-ask]').forEach(el => {
    el.textContent = tr(el.dataset.ask)
    el.insertAdjacentHTML('beforeend',arrow)
  })
  for (const id of ['copy','sound','clear','dismiss']) label($('#'+id),tr(id))
  label($('#language'),tr('locale'))
  $('#language').textContent = lang ? '中' : 'EN'
  $('#query').placeholder = tr('ask')
  $('#follow').placeholder = tr('follow')
  $('#query').setAttribute('aria-label',tr('ask'))
  $('#follow').setAttribute('aria-label',tr('follow'))
  $('#robot').setAttribute('aria-label',tr('chatTitle'))
  $('.phases').setAttribute('aria-label',tr('sky'))
  $('.explore').setAttribute('aria-label',tr('explore'))
  $('#tabs').setAttribute('aria-label',tr('fields'))
  label($('#ask .send'),tr('send'))
  for (const option of document.querySelectorAll('[data-phase]:is(button)')) {
    label(option,tr(option.dataset.phase === 'auto' ? 'sync' : option.dataset.phase))
  }
  guide.localize()
  sky.localize()
  lab.localize(lang)
}
$('#language').onclick = () => {
  lang = 1-lang
  localStorage.setItem('site-language',lang ? 'en' : 'zh')
  localize()
}
$('#copy').onclick = async () => {
  const address = 'fanweiya.ai@gmail.com'
  try {
    await navigator.clipboard.writeText(address)
    $('#copied').textContent = tr('copied')
    setTimeout(() => $('#copied').textContent = '',2200)
  } catch {
    const range = document.createRange()
    range.selectNodeContents($('.contact a'))
    window.getSelection().removeAllRanges()
    window.getSelection().addRange(range)
  }
}
localize()
sky.start()
