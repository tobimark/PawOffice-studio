// Files for a self-contained, intentionally faulty browser app. The user
// gets a new local original on each trial. The guided repair is host-only
// and never included in the files that a model receives.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'

export const demoBrief='请修好专注钟。倒计时最后一秒被跳过，暂停后按钮也没有提示“继续”。请检查 clock.js 和 app.js，修好两处，保留所有测试。'
export function seedClock(dir){
  const files={
    'README.md':'# 潮汐专注钟\n双击 index.html 启动。倒计时每秒减一，到零停止，不能为负。暂停后按钮须显示“继续”。支持空格切换。无需依赖，node --test 运行测试。\n',
    'package.json':'{"name":"tide-focus","private":true,"type":"commonjs","scripts":{"test":"node --test"}}\n',
    'index.html':`<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>潮汐专注钟</title>
<link rel="stylesheet" href="clock.css">
<main>
  <header><span>◈　潮汐专注钟</span><b>07</b></header>
  <div id="label" aria-live="polite">准备就绪</div>
  <output id="dial">25:00</output>
  <progress id="meter" value="1" max="1"></progress>
  <section><button id="start">开始</button><button id="reset">复位</button></section>
  <footer><button data-seconds="1500">25 分钟</button><button data-seconds="300">5 分钟</button><button data-seconds="5">试跑 5 秒</button></footer>
</main>
<script src="clock.js"></script>
<script src="app.js"></script>
</html>
`,
    'clock.css':`*{box-sizing:border-box}
body{display:grid;min-height:100dvh;place-content:center;margin:0;background:radial-gradient(ellipse at top,#1d4a54,#071318 65%);font-family:system-ui;color:#fff1ce}
main{width:min(92vw,410px);border:3px solid #ba9361;border-radius:24px;padding:28px;background:#0b2029;box-shadow:0 8px #634830,0 24px 55px #0008;text-align:center}
header,section,footer{display:flex;align-items:center;justify-content:space-between;gap:10px}
header{color:#eebd7d;font-weight:700;letter-spacing:.1em}
header b{font: bold 22px monospace}
#label{margin-top:44px;color:#7bedda;letter-spacing:.18em;font-size:14px}
output{font:bold min(22vw,102px)/1.4 monospace;letter-spacing:-.04em;text-shadow:0 0 21px #ffa52440}
progress{display:block;width:100%;height:8px;accent-color:#7bedda;margin-bottom:40px}
button{color:inherit;background:#1d3940;border:1px solid #577579;border-radius:10px;padding:12px 5px;cursor:pointer;flex:1;font-size:16px}
#start{background:#ffc36c;color:#16252b;font-weight:700}
footer{margin-top:19px}footer button{font-size:14px;color:#9bc2c5;background:none;border:0}
button:hover{filter:brightness(1.3);text-decoration:underline}
`,
    'clock.js':`function tick(seconds) {
  return seconds <= 2 ? 0 : seconds - 1
}

function format(seconds) {
  const pad = n => String(n).padStart(2, '0')
  return pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60)
}

if (typeof module !== 'undefined') module.exports = { tick, format }
`,
    'app.js':`const byId = id => document.getElementById(id)
let duration = 1500, remaining = duration, timer = null, paused = false

function render() {
  byId('dial').textContent = format(remaining)
  byId('meter').value = remaining / duration
  byId('label').textContent = timer ? '专注中' : !remaining ? '本轮完成' : paused ? '已暂停' : '准备就绪'
  byId('start').textContent = timer ? '暂停' : '开始'
}

function stop(pause = false) {
  clearInterval(timer)
  timer = null
  paused = pause
}

function toggle() {
  if (timer) stop(true)
  else {
    paused = false
    if (!remaining) remaining = duration
    timer = setInterval(() => {
      remaining = tick(remaining)
      if (remaining === 0) stop()
      render()
    }, 1000)
  }
  render()
}

function reset(seconds) {
  stop()
  remaining = duration = seconds
  render()
}

byId('start').onclick = toggle
byId('reset').onclick = () => reset(duration)
document.querySelectorAll('[data-seconds]').forEach(b => b.onclick = () => reset(Number(b.dataset.seconds)))
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault()
    toggle()
  }
})
render()
`,
    'clock.test.cjs':`const { test } = require('node:test')
const assert = require('node:assert/strict')
const { tick, format } = require('./clock.js')
test('最后两秒逐秒递减', () => assert.equal(tick(2), 1))
test('到零停止', () => { assert.equal(tick(1), 0); assert.equal(tick(0), 0) })
test('跨分钟显示', () => assert.equal(format(tick(60)), '00:59'))
test('暂停后可以继续', () => {
  const controls = {}
  global.document = {
    getElementById: id => controls[id] ??= {},
    querySelectorAll: () => [],
    addEventListener: () => {}
  }
  Object.assign(global, { tick, format })
  let beat
  global.setInterval = f => { beat = f; return 42 }
  global.clearInterval = () => {}
  require('./app.js')
  controls.start.onclick()
  beat()
  controls.start.onclick()
  assert.equal(controls.start.textContent, '继续')
  assert.equal(controls.dial.textContent, '24:59')
  controls.reset.onclick()
  assert.equal(controls.start.textContent, '开始')
  controls.start.onclick()
  controls.start.onclick()
  assert.equal(controls.start.textContent, '继续')
  assert.equal(controls.label.textContent, '已暂停')
  assert.equal(controls.dial.textContent, '25:00')
})
`
  }
  for(const [name,content] of Object.entries(files))writeFileSync(join(dir,name),content,{flag:'wx',mode:0o600})
  return files
}

export const repairs=[
  ['clock.js','seconds <= 2','seconds <= 0'],
  ['app.js',"timer ? '暂停' : '开始'","timer ? '暂停' : paused ? '继续' : '开始'"]
]
