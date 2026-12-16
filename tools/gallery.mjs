// A portable, offline viewer for the local acceptance evidence. It never
// launches a service or a model. Only trusted static labels enter the HTML.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {file} from '../src/page.mjs'
import assert from 'node:assert/strict'
const dir=file('evidence/p1/')
mkdirSync(dir,{recursive:true})
const url=path=>new URL(path,dir)
const read=path=>JSON.parse(readFileSync(url(path),'utf8'))
const exists=path=>existsSync(url(path))
const study=[
  ['03-desk','交给米卡'],['06-crew','工位接单'],['06-scout','皮普找伙伴'],['08-answer','回答米卡'],
  ['10-wait','皮普飞回投影台'],['11-edit','核对写入'],['14-summary','米卡交付'],['15-tests','逐拍验收'],['17-beacon','左墙信标']
]
const tutorial=[
  ['01-hello','皮普来接你'],['03-team','找伙伴'],['05-forge','听懂装配线'],['08-air','调整提醒'],
  ['14-signal','近景收到请求'],['17-fault','试机失败'],['19-diagnosis','找出第一个错拍'],['20-retry','调整委托'],
  ['24-result','修好以后'],['26-screen','看灯塔亮起来']
]
const clips=[]
function add(name,title,lead,shots,isLive){
  const film=name+'/PawOffice-'+(isLive?'claude':'Pip')+'.mp4'
  if(![film,film+'.json',name+'/run.json'].every(exists))return
  const meta=read(film+'.json'),run=read(name+'/run.json')
  const log=isLive?read(name+'/pictures.json'):run
  assert.deepEqual(log.errors,[])
  const events=isLive?log.pictures:log.images
  if(isLive){
    assert.equal(run.status,'complete')
    assert.equal(run.source,'claude')
    assert.equal(run.project.test.hash,run.project.files[0].hash)
    assert.equal(run.project.test.passed,4)
  }
  const elapsed=isLive?Math.max(0,events.at(-1).atMs/1000-meta.seconds):0
  const chapters=[]
  for(const [key,text] of shots){
    const data=events.find(p=>p.name===key),image=name+'/'+key+'.png'
    if(!data||!exists(image))continue
    const time=Math.max(0,Math.floor(data.atMs/1000-elapsed-1))
    assert(time<meta.seconds)
    chapters.push({image,text,time})
  }
  const summary=isLive?
    'Claude Code · '+run.children.length+' 个原生子任务 · '+run.calls.length+' 次调用 · 4/4 通过':
    '本地演练 · 无模型调用 · 无磁盘写入'
  clips.push({name,title,lead,summary,film,chapters,poster:name+(isLive?'/11-edit.png':'/01-hello.png'),
    duration:Math.floor(meta.seconds),data:name+'/run.json',isLive})
}
add('claude-desk','桌边的第三个示例','点两次「换个示例」。米卡收到原文后按需派遣，等人答复和核准写入。',study,true)
add('pip','皮普的故障导览','从找伙伴和校准开始。保留手头的近景，转去看失败的试机，修好同一份信标。',tutorial,false)
add('claude-team','并行复核实测','指定两位前台子任务分别检索和复核，再追问是否修复。评审室中的实测回放来自这次会话。',study,true)
if(!clips.length)throw Error('暂时没有实录。可先运行 npm run film:pip 录制离线演练。')
const html=`<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>潮汐工坊 · 试玩实录</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1600px;padding:clamp(16px,3vw,54px);background:#09141d;color:#eef6e9;font:16px/1.6 "Microsoft YaHei UI",system-ui,sans-serif}
a{color:inherit;text-underline-offset:.27em;text-decoration-color:#719f99}a:hover{color:#ffd697}
button{color:inherit;background:transparent;font:inherit;cursor:pointer;border:none}
:focus-visible{outline:2px solid #ffc477;outline-offset:3px}
header,footer,.between{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
header{margin-bottom:20px} header a{padding:9px 16px;border:1px solid #39625d;border-radius:4px;text-decoration:none}
.tag{color:#79e3ce;font:600 14px/1.5 Consolas,monospace;letter-spacing:.14em}
h1{font-size:clamp(28px,3vw,46px);margin:4px 0 0;letter-spacing:.05em}
h2{font-size:21px;margin:0}p{margin:.48em 0;color:#a6c5c6}
nav{display:flex;border-bottom:1px solid #29505a;gap:clamp(14px,2.1vw,38px);overflow:auto;margin-bottom:24px}
nav button{padding:11px 0;border-bottom:3px solid transparent;white-space:nowrap;color:#c7e1df;font-weight:600}
nav button[aria-pressed=true]{color:#ffcb83;border-bottom-color:currentColor}
main{display:grid;grid-template-columns:minmax(0,1fr) clamp(250px,25vw,365px);gap:clamp(20px,2.3vw,44px)}
video{width:100%;display:block;aspect-ratio:16/9;background:#071219;border:1px solid #254452;border-radius:5px}
#meta{font-weight:600;color:#88daca}.between{margin-top:11px}.between a{font-size:14px}
aside{min-width:0} aside p{font-size:15px;line-height:1.75} #jump{margin-top:16px}
#jump button{width:100%;display:flex;align-items:center;gap:18px;border-top:1px solid #1a3843;text-align:left;padding:.47em .42em;font-size:15px}
#jump button[aria-current=true],#jump button:hover{background:#122d35;color:#90f3d9}
time{font:15px/1.6 Consolas,monospace;color:#ffc580}
section{margin-top:28px;padding-top:22px;border-top:1px solid #29505a}
#shots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin:18px 0 32px}
#shots a{display:block;color:#cedfdc;text-decoration:none}img{aspect-ratio:16/9;object-fit:contain;display:block;width:100%;margin-bottom:7px;border-radius:4px}
#shots a:hover img{outline:2px solid #ffc477}
footer{padding-top:12px;border-top:1px solid #29505a;font-size:14px}
@media(max-width:980px){main{grid-template-columns:minmax(0,1fr)}#jump{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px}#shots{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:540px){nav button{font-size:14px}#shots{grid-template-columns:1fr}#jump button{font-size:13px;gap:8px}time{font-size:12px}}
</style></head>
<body>
<header><div><div class="tag">PAWOFFICE STUDIO　/　P1</div><h1>潮汐工坊 · 试玩实录</h1></div>
<a href="../../../Workshop.html">进入离线演练 ↗</a></header>
<nav aria-label="选择实录"></nav>
<main><div>
<video controls preload="metadata" playsinline aria-label="工作室实录"></video>
<div class="between"><span id="meta"></span><a id="raw">打开原片 ↗</a><a id="log">查看记录 ↗</a></div>
<p id="note"></p>
</div><aside><h2 id="title"></h2><p id="lead"></p><div id="jump" aria-label="跳到片段"></div></aside></main>
<section><h2>运行画面</h2><p>点开查看 1920 × 1080 原图。</p><div id="shots"></div></section>
<footer><span class="tag">TIDE WORKSHOP　/　07</span><p>Chrome 现场采集 · 游戏原声 · 30 帧录像。性能另行测量。</p></footer>
<script>
const clips=`+JSON.stringify(clips)+`
const q=s=>document.querySelector(s),video=q('video'),nav=q('nav'),jump=q('#jump'),shots=q('#shots')
const format=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
const make=(tag,parent,text)=>{const e=document.createElement(tag);parent.append(e);if(text)e.textContent=text;return e}
function choose(c){
  video.pause()
  video.poster=c.poster;video.src=c.film;video.load()
  for(const [i,b] of [...nav.children].entries())b.setAttribute('aria-pressed',String(clips[i]===c))
  q('#raw').href=c.film;q('#log').href=c.data
  q('#title').textContent=c.title+'　'+format(c.duration)
  q('#lead').textContent=c.lead;q('#meta').textContent=c.summary
  q('#note').textContent=c.isLive?'真实模型实测。浏览器测试脚本点选答复和授权，仅允许预设的一行样例改动。正式游戏要由你本人决定。':'本地脚本模拟了这次故障和复试。皮普只负责解释和带路，离开台前不会批准操作。'
  jump.replaceChildren();shots.replaceChildren()
  c.chapters.forEach(({time,image,text})=>{
    const button=make('button',jump)
    make('time',button,format(time));make('span',button,text)
    button.onclick=()=>{video.currentTime=time;video.play().catch(()=>{})}
    const link=make('a',shots);link.href=image
    const img=make('img',link);img.alt=text;img.loading='lazy';img.src=image
    make('span',link,text+' ↗')
  })
  video.ontimeupdate=()=>{
    const active=c.chapters.findLastIndex(i=>i.time<=video.currentTime)
    for(const [i,b] of [...jump.children].entries())b.setAttribute('aria-current',String(i===active))
  }
}
function select(){choose(clips.find(c=>c.name===location.hash.slice(1))||clips[0])}
for(const c of clips)make('button',nav,c.title).onclick=()=>{location.hash=c.name}
window.onhashchange=select
select()
</script></body></html>`
writeFileSync(url('index.html'),html)
console.log('Evidence index:',clips.map(c=>[c.name,c.chapters.length,c.duration]))
