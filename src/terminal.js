import {clean,gap,b,btn,section,title,hint,back} from './displays.js'
import {active,busy,names,seats,steps,needsDecision,stationFor} from './roles.js'
import {exercises} from './practice.js'
import {currentChild,seatState} from './signals.js'
import {checkedChange,firstEdit,firstMiss,labels,timeLimit,inspection} from './directions.js'
import {seed,readme,testSignal,diff} from './beacon.js'
import {previewEntry,clockFault,canDeliver} from './delivery-state.js'
import {previewPanel} from './preview-panel.js'

export const requests=[
  '雾港信标每轮应闪「短、短、长」再熄灭两拍。请让一位子代理找出提前重启的原因，修复 signal.js 并运行测试。',
  '先别改文件。请检查 README.md 和 signal.js，告诉我从哪一拍开始出错。',
  '请让两位只读子代理并行检查信标规则和实现。向我提问，确认只要报告还是也要修复，再按答复执行并验证。'
]
const source=s=>s.replay?'回放 · '+clean(s.replay):({lesson:'本机教学',claude:'Claude Code',rehearsal:'本地演练',controller:'控制器测试',fixture:'模拟模型 · 真 CLI'})[s.source]||'未连接'
const manual=s=>!!(s.delivery&&s.gate?.kind!=='Preview'&&(s.manualTest||s.gate?.manual))
const stage={...steps,requested:'已请求',pending:'待核准',waiting:'等答复',denied:'已拒绝',stopping:'停止中'}
const gateLabel=s=>s.gate?.kind==='Preview'?'预览网页':s.gate?.kind==='Check'?'确认试机':s.gate?.kind==='Apply'?'核对交付':s.delivery?.lesson&&s.status==='permission'?'核对修复':''
const stateText=s=>gateLabel(s)|| (s.status==='stopping'?'正在停止':s.status==='merging'?'等待下一条回报':names[s.status])
const roundLabel=s=>s.gate?.kind==='Preview'?'网页预览':manual(s)?'独立试机':s.delivery?.lesson?'教学修复':s.status==='permission'?'待发第 '+(s.turn+1)+' 轮':s.turn&&s.started?'第 '+s.turn+' 轮':'未发送'
const previous=s=>s.history.filter(h=>manual(s)||!s.started||h.turn<s.turn)
const person=id=>id==='Mica'?'米卡':stationFor(id)?.label||'远端子任务'
const scope=s=>s.delivery?'工程副本 · '+s.delivery.name:s.replay?source(s)+' · 只读':s.source==='controller'?'内存测试 · 无 CLI':s.source==='rehearsal'?'无模型 · 仅在内存演练':s.source==='fixture'?'模型桩 · 隔离文件实测':'隔离样例 · 雾港信标'
const changes=s=>s.project?.files?.filter(f=>f.changed)||[]
const reply=s=>s.project?.test
const current=s=>s.calls.findLast(c=>c.status==='running'&&c.kind!=='Agent')||s.calls.at(-1)
const changed=s=>s.calls.some(c=>['Edit','Write'].includes(c.kind)&&c.status==='done')
// Untrusted prose. Escape first and only add these locally chosen tags.
// Never turn a model's links, HTML, paths or instructions into active controls.
function prose(text){
  let fenced=false
  const inline=s=>s.replace(/`([^`\n]+)`|\*\*([^*\n]+)\*\*/g,(_,code,bold)=>
    code!=null?'<code>'+code+'</code>':'<strong>'+bold+'</strong>')
  return clean(text).split(/\r?\n/).map(line=>{
    if(/^\s*```/.test(line)){fenced=!fenced;return line}
    if(fenced)return line
    const item=/^(\s*)[-*] +(.+)$/.exec(line)
    if(item)return item[1]+'•　'+inline(item[2])
    return inline(line)
  }).join('\n')
}
export function outcome(s){
  if(s.delivery&&s.mountError)return '操作未完成 · 请核对'
  if(manual(s)&&s.status==='failed')return '独立试机未通过'
  if(s.status==='failed')return '本轮未完成'
  if(s.status==='cancelled')return s.started?'已停止':'本轮未发送'
  if(s.status!=='complete')return stateText(s)
  if(s.delivery){
    if(s.project.applied)return '已交付原件'
    if(canDeliver(s))return changes(s).length+' 份改动 · 待交付'
    if(manual(s))return '本机试机记录'
    return reply(s)?.ok?'米卡已回信 · 无待交付改动':reply(s)?'检查未过':'米卡已回信'
  }
  if(!changed(s)&&s.calls.some(c=>['Edit','Write'].includes(c.kind)&&c.status==='denied'))return '已拒绝写入 · 本轮未修改'
  if(reply(s)?.ok)return changed(s)?'已修改 · 验证通过':'验证通过 · 本轮未修改'
  return '已收到答复 · 信标未通过'
}
function preview(lines,max=4){
  const delta=lines.filter(l=>l.op!==' ')
  const excerpt=delta.length>max?[...delta.slice(0,max-1),delta.at(-1)]:delta
  return '<div class="snippet">'+excerpt.map(l=>'<code class="'+(l.op==='+'?'plus':'minus')+'">'+clean(l.op+' '+l.text)+'</code>').join('')+
    (delta.length>max?'<small>共 '+delta.length+' 行差异，点「完整差异」逐行核对</small>':'')+'</div>'
}

// The same phosphor marks are legible from across the room and printed on
// the corresponding slip at the desk. A letter means there is mail to read.
const shapes={
  question:'M2 1H22V15H12V17H9V19H5V15H2ZM4 3V13H20V3ZM9 5H15V9H13V10H11V8H13V7H9ZM11 11H13V12H11Z',
  diff:'M2 4H12V7H2ZM14 13H18V9H21V13H24V16H21V20H18V16H14ZM2 13H10V16H2ZM15 4H23V7H15Z',
  tests:'M0 10H4V6H7V1H10V10H12V15H14V9H17V6H20V10H24V13H18V18H10V14H7V8H6V13H0Z',
  record:'M2 2H6V6H2ZM9 3H22V5H9ZM2 8H6V12H2ZM9 9H22V11H9ZM2 14H6V18H2ZM9 15H22V17H9Z',
  sample:'M1 3H10V5H22V18H1ZM3 8V16H20V8Z',
  pen:'M2 4H12V6H4V17H18V12H20V19H2ZM7 14V11H9V9H11V7H13V5H15V3H17V1H20V3H22V5H20V7H18V9H16V11H14V13H12V15H7ZM16 5V7H18V5Z',
  letter:'M1 3H23V18H1ZM3 7V16H21V7H19V9H16V11H14V13H10V11H8V9H5V7ZM5 5V7H8V9H10V11H14V9H16V7H19V5Z',
  sent:'M1 10V8H5V6H9V4H13V2H23V6H22V9H21V12H20V15H19V18H16V16H13V14H11V16H9V18H7V12H5V10ZM7 9V11H9V9H12V7H15V5H12V7H9V9Z',
  alert:'M10 1H14V3H16V6H18V9H20V12H22V15H24V19H0V15H2V12H4V9H6V6H8V3H10ZM11 6V12H13V6ZM11 14V16H13V14Z',
  table:'M1 11H5V13H19V11H23V17H19V19H5V17H1ZM7 4H10V1H14V4H17V8H14V11H10V8H7Z'
}
const mark=name=>'<svg aria-hidden="true" class="mark" viewBox="0 0 24 20"><path fill-rule="evenodd" d="'+shapes[name]+'"/></svg>'
const destination=s=>gateLabel(s)||({permission:'确认发送',question:'答复米卡',approval:'核对改动'})[s.status]||'看分工'
function receipt(s){
  const t=reply(s)
  const stamp=t?b('tests','<b>'+t.passed+' / '+t.total+'</b><span>'+(s.delivery?'工坊检查':'试机')+(t.ok?'通过':'未过')+'</span>','seal '+(t.ok?'clear':'miss')):''
  const body=s.mountError?'<span class="warn">'+clean(s.mountError)+'</span>':s.delivery&&s.project.applied?
    '原件已更新。'+(s.delivery.demo?'双击 index.html 查看专注钟。':'')+'<br>'+clean(s.delivery.location):
    manual(s)?inspection(t)+'。<br>本次仅在本机检查副本，未调用模型。':
    canDeliver(s)?'工坊复验 · '+inspection(t)+'。<br>改动只在副本中。'+(previewEntry(s.project)?'点「预览网页」看实际效果。':'看成果可查米卡原文和差异。'):prose(s.summary)
  return '<article class="receipt"><div class="receipt-head"><div class="tap"><small>'+clean(s.delivery?.name??'雾港信标')+'　/　'+roundLabel(s)+'</small>'+
    title(outcome(s))+'</div>'+stamp+'</div><div class="copy">'+body+'</div></article>'
}
const dial='<svg viewBox="0 0 48 48" class="lesson-dial" shape-rendering="crispEdges" aria-hidden="true">'+
  '<path fill="#73452a" d="M8 14h34v25H8zM12 39h6v5h-6zm19 0h6v5h-6z"/>'+
  '<path fill="#fcb964" d="M5 13h3v-3h31v3h3v21h-3v3H8v-3H5zM6 7h3V5h8v4H6zm25-2h8v2h3v2H31z"/>'+
  '<path fill="#ffe7a7" d="M8 10h30v2H8zM5 13h2v18H5z"/>'+
  '<path fill="#0a212a" d="M10 17h27v13H10zM21 6h6v3h-6z"/>'+
  '<path fill="#84ebcf" fill-rule="evenodd" d="M12 20h5v7h-5zm1 1v5h3v-5zM19 21h2v2h-2zm0 4h2v2h-2zM23 20h5v7h-5zm1 1v5h3v-5zM30 20h5v1h-4v2h4v4h-5v-1h4v-2h-4z"/>'+
  '<path fill="#b66739" d="M12 32h16v2H12zM32 32h3v2h-3z"/></svg>'
function lessonCard(tag,name,copy,steps=''){
  return '<div class="lesson-card">'+dial+'<div><div class="lesson-tag">'+tag+'</div>'+
    title(name)+hint(copy)+'</div></div>'+steps
}
function mountDesk(s,head){
  if(s.mounting)return section(head,title('正在接入工程…')+hint('请在系统窗口里选择文件夹。完成后在这里核对文件。'),'')
  const note=s.mountError?'<div class="job-error" tabindex="0">'+clean(s.mountError)+'</div>':
    hint(s.project?'接入后会结束当前样例会话。':'要用模型？选「试用工程」或自己的文件夹。发送前另行确认。')
  return section(head,lessonCard('第一份委托　/　本机教学','修好潮汐专注钟',
    '跟米卡一起试机、装入预设修复，再交付一份能用的网页。无需模型，按 H 问皮普。')+note,
    b('main','‹ 返回')+gap+b('demo','试用工程')+b('folder','选择文件夹')+btn('lesson','开始教学'))
}
function lessonDesk(s,head){
  const t=reply(s),done=s.project.applied,count=changes(s).length
  const tested=clockFault(s.project)
  const next=done?4:canDeliver(s)?3:count?2:tested?1:0
  const steps='<div class="lesson-steps">'+['试机','修复','复测','核对','交付'].map((v,i)=>
    '<span class="'+(done||i<next?'past':i===next?'now':'')+'">'+(done||i<next?'✓ ':i+1+' ')+v+'</span>').join('')+'</div>'
  const info=[
    t?['尚未复现故障','请先核对试机记录。确认本机可以运行测试后再试。']:['专注钟少了一秒','先在副本上跑一次测试，看看哪里出了问题。投影台会请你确认。'],
    ['复现了两处故障','最后一秒被跳过，暂停后没有「继续」。把修复委托送到投影台。'],
    ['再试一次','改动留在副本里。检查文件差异，再次试机通过后才能交付。'],
    ['两处改动，等你验收','预览网页，对比暂停和最后一秒。满意后再交付到这份教学工程。'],
    ['专注钟已交付','网页和备份都在本机。'+(s.delivery.reveal?'打开目录':'在回执中找到原目录')+'，双击 index.html 就能使用。']
  ][next]
  const note=s.mountError||s.project.error
  const alert=note?'<div class="job-error" tabindex="0">'+clean(note)+'</div>':steps
  const card=lessonCard('潮汐专注钟　/　不调用模型',info[0],info[1],alert)
  const show=previewEntry(s.project)?b('preview','预览网页'):''
  const log=t?b('tests',t.ok?'试机通过':'试机记录'):''
  const actions=[
    (log||b('sample','看文件'))+show+btn('verify','单独试机 ↗'),
    log+show+btn('start','送到投影台 ↗'),
    b('diff','看改动')+log+btn('verify','单独试机 ↗'),
    b('diff','看改动')+log+show+btn('deliver','交付原件 ↗'),
    b('results','查看回执')+show+(s.delivery.reveal?btn('reveal','打开目录'):'')
  ]
  return section(head,card,back+b('eject',done?'完成教学':'退出')+gap+(s.project.error?'':actions[next]))
}
function projectDesk(s,ui,head,mail){
  const d=s.delivery,files=s.project?.files??[],count=changes(s).length
  if(ui.confirm==='eject'||ui.confirm==='new')return section(head,title('退出当前工程？')+
    hint('将回到信标样例，当前会话和草稿会清空。')+
    hint(count?'<span class="warn">'+count+' 份改动尚未交付。退出后无法从这里继续写回。</span>':'已交付的文件会保留。'),
    b('no','‹ 保留工程')+gap+btn('yes','退出工程'))
  if(d.lesson)return lessonDesk(s,head)
  const show=previewEntry(s.project)&&!s.replay?b('preview','预览网页'):''
  const reveal=d.reveal?b('reveal','打开目录'):''
  if(mail)return section(head,receipt(s),back+b('eject','退出')+gap+b('compose',manual(s)?'回草稿':'继续委托')+
    (canDeliver(s)?b('results','看成果')+show+btn('deliver','交付原件 ↗'):reveal+show+btn('results','查看成果')))
  const note=s.mountError||s.project?.error||(['failed','cancelled'].includes(s.status)?s.reason:'')
  const form='<div class="keyrow cartridge">'+b('sample',mark('sample')+clean(d.name),'tap')+
    b(count?'diff':'sample',count?count+' 份改动　›':files.length+' 份文件　›','file-link')+'</div>'+
    '<textarea id="brief" spellcheck="false" maxlength="1600" aria-label="给米卡的工程委托" placeholder="要米卡在这个工程里做什么？">'+clean(ui.draft)+'</textarea>'+
    (note?'<div class="job-error" tabindex="0">'+clean(note)+'</div>':
      '<div class="keyrow">'+hint('先改副本，交付时再确认写回。'+(d.skipped?'有文件已略过。':''))+'<kbd>Ctrl + ↵</kbd></div>')
  const log=reply(s)?b('tests','试机记录'):s.started?b('results',s.status==='complete'?'上轮成果':'本轮记录'):reveal
  return section(head,form,back+b('eject','退出工程')+log+show+
    gap+b('verify','单独试机','',!!s.project?.error)+btn('start','送到投影台 ↗',!!s.project?.error))
}
export function codeDesk(s,ui,close){
  const offline=s.source==='rehearsal'
  const mail=s.status==='complete'&&ui.mode!=='compose'
  const status=busy(s)?'sent':mail?'letter':s.status==='failed'?'alert':'pen'
  if(!close){
    const text=s.replay?'回看委托':busy(s)?'已转投影台':mail?'查收回执':s.delivery?.lesson?'第一份委托':s.status==='failed'?'调整委托':'写委托'
    return '<div class="dark terminal" data-tray="'+status+'">'+mark(status)+'<b>'+text+'</b><small>'+source(s)+'</small></div>'
  }
  const route=offline?'机架 · 模型 ↗':'机架 · 换模型 ↗'
  const header=mark(status)+'<span class="byline">米卡 · '+(s.replay?'只读回放':s.delivery?.lesson?'第一份委托':ui.mode==='mount'?'接入工程':busy(s)?manual(s)?'独立试机':'委托原件':mail?'收件箱':'写委托')+'</span>'+gap+
    '<small>'+(ui.mode==='mount'&&s.source==='claude'?'本机工作室':source(s))+'</small>'+(!s.replay&&!busy(s)&&!ui.confirm?b(s.delivery?.lesson?'pip':'rack',s.delivery?.lesson?'皮普 · H':route):'')
  const mount=s.canMount&&s.config.backend==='claude'&&!s.delivery&&!s.replay&&!busy(s)
  if(mount&&(ui.mode==='mount'||s.mounting))return mountDesk(s,header)
  if(s.delivery&&!busy(s))return projectDesk(s,ui,header,mail)
  const cartridge=mount?b('mount',mark('sample')+'接入工程','mount'):''
  if(ui.confirm==='new')return section(header,title('另开一份委托？')+
    hint('会话记录将从桌上清空。新委托从初始样例开始。')+
    hint(offline?'演练副本会随会话结束。':s.source==='controller'?'仅内存测试，未写入磁盘。':'已写入的隔离文件仍保留在本机。'),
    b('no','‹ 保留会话')+gap+btn('yes','新建会话'))
  if(mail)return section(header,receipt(s),
    back+(s.replay?'':b('new','新会话'))+(reply(s)?.actual?.length?b('screen','看信标 ↗'):'')+
    gap+(s.replay?b('record','记录'):b('compose','继续委托'))+btn('results','查看成果'))
  if(busy(s)||s.replay)return section(header,title(roundLabel(s)+'　·　'+stateText(s))+
    '<div class="brief" tabindex="0">'+clean(s.gate?.kind==='Preview'?s.gate.name:manual(s)?s.delivery.name+' · 本机检查副本，不调用模型。':s.brief)+'</div>'+
    hint(s.replay?'从评审时间轴回看协作过程。':needsDecision(s)?'投影台在等你的决定。离开不会自动同意。':'分工和进度在中央投影台。'),
    back+gap+b('record','记录')+btn('halo','投影台 · '+(s.replay?'回看':destination(s))+' ↗'))
  const template=exercises[ui.exercise??0]
  const tag=offline?b('example',template[1]+'　↻ 换演练','ink'):b('example','换示例 ↻','ink')
  const note=s.mountError?'<span class="warn">接入未完成，点「接入工程」查看。</span>':s.project?.error?'无法核对副本，请新建会话。':s.status==='failed'?'本轮未完成，调整委托后重试。':offline?'按预设演练，不调用模型。':'投影台确认后才发送。'
  const info=s.open?'第 '+(s.turn+1)+' 轮 · 看文件':s.project?'看当前文件':'雾港信标 · 看样例'
  const form='<div class="keyrow">'+tag+b('sample',info+'　›','tap file-link')+'</div>'+
    '<textarea id="brief" '+(offline?'readonly ':'')+'spellcheck="false" maxlength="1600" aria-label="给米卡的委托" placeholder="描述你希望我在样例里做什么…">'+clean(ui.draft)+'</textarea>'+
    '<div class="keyrow">'+hint(note)+'<kbd>Ctrl + ↵</kbd></div>'
  return section(header,form,back+(s.project||s.status==='failed'?b('new','新会话'):b('body','换机体'))+
    (s.started?b('results',s.status==='complete'?'上轮成果':'本轮记录'):s.turn?b('record','上轮记录'):offline?b('lamp','旧灯阵'):'')+
    gap+cartridge+btn('start','送到投影台 ↗',!!s.project?.error))
}

function roster(s){
  return '<div class="grid">'+seats.map((seat,i)=>{
    const child=currentChild(s,seat.id),status=seatState(s,seat.id)
    const cap=stage[status]||'待命'
    const line=child?.description||seat.job
    return b('seat'+i,'<i>0'+(i+1)+'</i><strong>'+seat.label+'</strong><em>'+cap+'</em><small>'+clean(line)+'</small>', 'seat '+(status??''))
  }).join('')+'</div>'
}

export function questionFields(gate){
  const many=gate.questions.length>1
  const compact=many||gate.questions.some(q=>q.options.length>2||q.question.length>48||
    q.options.some(o=>o.label.length+(o.description?.length??0)>32))
  return '<div class="questions'+(compact?' compact':'')+'" tabindex="0" aria-label="米卡的提问">'+gate.questions.map((q,i)=>
    '<fieldset><legend>'+(many?'<i>'+(i+1)+' / '+gate.questions.length+'</i>　':'')+clean(q.question)+(q.multiSelect?'　· 可多选':'')+
    '<small role="alert">　请选择一项或填写回答。</small></legend>'+
    q.options.map((o,j)=>'<label><input type="'+(q.multiSelect?'checkbox':'radio')+'" name="q'+i+'" value="'+j+'"><span>'+clean(o.label)+
      (!compact&&o.description?'<small>'+clean(o.description)+'</small>':'')+'</span></label>').join('')+
    '<input class="other" name="other'+i+'" maxlength="400" aria-label="第'+(i+1)+'题自填回答" placeholder="或自己填写答案"></fieldset>').join('')+'</div>'
}
export function readAnswers(node,gate){
  return gate.questions.map((q,i)=>{
    const custom=node.querySelector('[name=other'+i+']')?.value.trim()
    const picked=Array.from(node.querySelectorAll('[name=q'+i+']:checked'),el=>q.options[Number(el.value)].label)
    return custom?(q.multiSelect?[...picked,custom]:[custom]):picked
  })
}

export function codeHalo(s,ui,close){
  if(!close)return ''
  const offline=s.source==='rehearsal'
  const until=timeLimit(s)
  const head=mark('table')+'<span>'+(manual(s)?'本机检查':source(s))+'</span>'+gap+(s.queued>1?'<small class="warn pending-count">'+s.queued+' 项待答复</small>':'')+
    (until?'<small class="warn">时限 '+until+'</small>':'')+'<span class="tap">'+(s.id?'米卡　/　'+roundLabel(s):'中央投影台')+'</span>'
  const pane=(body,ops)=>section(head,body,back+gap+ops)
  // Keep the decision pair in its own part of the glass, away from
  // progress/navigation controls that can disappear during a click.
  const decision=(body,no,yes,ops)=>section(head,body,back+'<span class="gate-pair">'+
    b('discard',no)+btn('approve',yes)+'</span>'+gap+ops).replace('<main>','<main data-request="'+clean(s.gate.id)+'">')
  if(ui.confirm==='cancel'){
    if(manual(s))return pane(title('停止本机检查？')+hint('会中止本次试机。工程草稿不变。'),b('no','返回')+btn('yes','停止试机'))
    if(s.delivery?.lesson)return pane(title('停止教学修复？')+hint('中止本次操作。已经装入的改动留在教学副本中。'),b('no','返回')+btn('yes','停止本轮'))
    return pane(title('停止这轮工作？')+
      hint(offline?'将停止演练并撤销待批操作。演练副本只在内存中保留。':
        s.source==='controller'?'中断控制器测试并撤销待批操作。':'将中断主会话并撤销待批操作。已经发生的操作和费用无法撤回。'),
      b('no','返回')+btn('yes','停止本轮'))
  }
  if(ui.detail!=null){
    const seat=seats[ui.detail],child=currentChild(s,seat.id)
    const status=stage[seatState(s,seat.id)]||'待命'
    return pane(title(seat.label+'　/　'+seat.job)+hint(child?'米卡 → '+seat.label+'　'+status+'　#'+clean(child.task??child.id):'当前没有分配子任务。')+
      '<div class="copy">'+clean(child?.description||'设备可以响应米卡的工具调用。亮起工位灯才表示有子任务。')+(child?.note?'<br>'+clean(child.note):'')+'</div>',
      b('ledger','‹ 分工')+btn('visit','去'+seat.job+' ↗'))
  }
  if(ui.ledger||active(s)||s.status==='idle'||s.status==='stopping'){
    const c=current(s)
    const line=c?person(c.actor)+'　'+(labels[c.kind]||c.kind)+' · '+(stage[c.status]??''):s.status==='idle'?'米卡主持 · 皮普带路':stateText(s)
    const n=s.children.filter(c=>c.status==='running').length
    const sum=s.status==='idle'?'六个工位':s.children.length?'已派 '+s.children.length+'　执行中 '+n:'尚未派遣'
    const board='<div class="keyrow ink"><b class="tap">'+clean(line)+'</b><small>'+(s.delivery?changes(s).length+' 份改动　·　':'')+sum+'</small></div>'+roster(s)
    if(active(s))return pane(board,b('cancel','停止')+btn('record','协作记录'))
    return pane(board,s.status==='stopping'?b('record','停止中…'):s.status==='idle'?b('visits','跟拍串门　J')+
      btn('desk',s.replay?'回看委托 ↗':s.delivery?.lesson?'去试机 ↗':'去写委托 ↗'):btn('main','返回'+(needsDecision(s)?'确认':'结果')))
  }
  if(s.status==='permission'){
    if(s.delivery?.lesson)return decision(title('装入教学修复？')+
      hint('clock.js　倒计时减到零，保留最后一秒。')+
      hint('app.js　暂停后把按钮改为「继续」。')+
      hint('仅修改教学副本，不调用模型。复测和交付需要再次确认。'),
      '取消','装入修复',b('original','看委托')+b('sample','看文件'))
    const model=s.config.model||s.defaultModel||'本机默认'
    const ms=s.gate.timeoutMs
    const limits=ms?(ms%60000===0?ms/60000+' 分钟':Math.ceil(ms/1000)+' 秒')+'含等候，CLI 预算 $'+clean(s.gate.budget)+'。':''
    if(s.delivery){
      const line=s.source==='claude'?'发送给 <strong class="tap">'+clean(model)+'</strong>，可能计费。':'本机测试线路。'
      return decision('<div class="title tap">发送委托　/　'+clean(s.delivery.name)+'</div>'+
        '<div class="brief" tabindex="0">'+clean(s.brief)+'</div>'+
        '<div class="hint model-line">'+line+'</div>'+
        hint((limits||'CLI 预算 $'+clean(s.gate.budget)+'。')+'未开放终端。')+
        hint('模型可读写副本、派只读子任务。请核对隐私。试机和写回需再确认。'),
        '取消','允许本轮','<button data-op="original" hidden>完整委托</button>'+b('sample','核对文件'))
    }
    const copy=s.replay?'回放不发送请求或写文件。拖动评审时间轴可以定位后续操作。':offline?'使用脚本模拟工具和子任务。无模型调用，不写文件。':
      (s.source==='controller'?'控制器回归，模拟本机会话。':s.source==='fixture'?'本机桩模拟模型，CLI 只访问隔离样例。':'发送给 '+clean(model)+'，可能计费。')+
      ' 允许查阅两份样例文件、只读子任务和固定测试。'
    return decision(title(s.replay?'回放 · 发送前确认':offline?'开始本地演练？':s.open?'继续上次会话？':'发送这份委托？')+
      '<div class="brief" tabindex="0">'+clean(s.brief)+'</div>'+hint(copy)+
      (s.replay?'':hint(offline?s.project?.test?.ok&&s.scenario!=='fault'?'已修复。本轮只复测，点「新会话」可重新体验修复。':'如有模拟改动，会在写入前暂停。':limits+'仅 signal.js 可改，逐次确认。未开放终端。')),
      '取消',offline&&!s.replay?'开始演练':'允许本轮','<button data-op="original" hidden>完整委托</button>'+b('sample','看样例'))
  }
  if(s.status==='approval'){
    const gate=s.gate
    if(s.delivery&&gate.kind==='Preview')return decision(title('打开成果展示台？')+
      '<div class="title tap">'+clean(gate.name)+'</div>'+
      hint('临时 Chrome 将离线运行'+(gate.compare?'改动前和副本两版':'当前副本')+'网页脚本。仅限可信内容。')+
      hint('画面可点击。预览不计入试机，不调用模型，不写回。'),
      '取消','运行预览',b('sample','看文件')+b('diff','看改动'))
    if(s.delivery&&gate.kind==='Check')return decision(title(gate.manual?'单独试机　/　不调用模型':'在本机运行试机？')+
      '<div class="check-list" tabindex="0">'+clean(gate.detail)+'</div>'+
      hint('<span class="warn">请核对副本和改动，仅批准可信内容。</span>')+
      hint(gate.manual?'仅检查本机副本。草稿不会发出，不会自动修复或写回原件。':gate.repair?'失败将发日志给米卡修复一次，另计 $'+clean(gate.budget||'0.60')+' CLI 预算。复测需再确认。':'完成后回桌边收取结果。'),
      gate.manual?'取消':'跳过','运行试机',b('sample','看文件')+b('diff','看改动'))
    if(s.delivery&&gate.kind==='Apply'){
      const list=changes(s)
      return decision(title('写回原件　/　'+list.length+' 份改动')+
        '<div class="check-list" tabindex="0">'+clean(s.delivery.location)+'<br>'+
        list.map(f=>'<div class="'+(f.created?'plus':'ink')+'">'+(f.created?'＋ 新增　':'↻ 覆盖　')+clean(f.name)+'</div>').join('')+'</div>'+
        hint(inspection(reply(s))+'。将按清单在原目录新增或覆盖文件，请先看完整差异。'),
        '暂不交付','确认写回',b('tests','试机记录')+b('diff','完整差异'))
    }
    return decision(title((offline&&!s.replay?'模拟':'')+(gate.kind==='Write'?'写入':'修改')+'　'+clean(gate.file))+
      hint('米卡　/　'+gate.kind+'　·　'+(s.replay?'只读回放':offline||s.source==='controller'?'仅改内存预览':'仅此隔离副本　#'+clean(gate.hash?.slice(0,8))))+
      preview(gate.preview.lines)+hint(s.replay?'仅重现当时的提议，可查看完整差异。':offline||s.source==='controller'?'演练不会写入磁盘。':'同意后由 Claude Code 写入。拒绝后可继续收到答复。'),
      '拒绝',offline&&!s.replay?'模拟同意':'允许一次',b('cancel','停止')+b('diff','完整差异'))
  }
  if(s.status==='question'){
    return decision(questionFields(s.gate),'跳过','发回答复',
      '<button data-op="pageQ" hidden>下翻 ↓</button>'+b('cancel','停止')+b('question','完整问题'))
  }
  const t=reply(s)
  const complete=s.status==='complete'
  const lessonFault=s.delivery?.lesson&&clockFault(s.project)&&!s.turn
  const detail=s.mountError||(lessonFault?'4 项测试中有 2 项失败。最后一秒被跳过，暂停按钮也没变成「继续」。':
    complete?(s.replay?'本轮结束 · 只读回放':s.delivery&&s.project.applied?'原件已更新。回桌边打开目录。':canDeliver(s)?inspection(t)+'。回桌核对改动，申请交付。':manual(s)?inspection(t)+'。本次未调用模型。':'回执已送到米卡的笔记本。'):s.reason)
  const row='<div class="handoff">'+mark(complete?'letter':'alert')+'<div>'+title(outcome(s))+
    '<div class="copy">'+clean(detail)+'</div></div></div>'
  const go=lessonFault?'回桌修复 ↗':complete?'回桌收件 ↗':s.delivery?.lesson?'回笔记本 ↗':'回桌调整 ↗'
  const follow=s.replay?b('ledger','看分工')+btn('results','查看成果'):btn('desk',go)
  return pane(row,b('record',s.delivery?'操作记录':'记录')+(s.delivery&&t?b('tests','试机记录'):t?.actual?.length?b('screen','看信标 ↗'):'')+follow)
}

// Show the two eight-beat cycles as one continuous trace on the CRT.
function beats(test,expected){
  const level=v=>v===2?5:v===1?13:21
  return '<div class="pulses">'+test.map((v,i)=>{
    const y=level(v),prev=level(test[i-1]??0),bad=expected&&v!==expected[i]
    return '<i title="第 '+(i+1)+' 拍 · tick='+i+'" class="'+(bad?'miss':v===2?'bright':'')+'">'+
      '<svg viewBox="0 0 42 26" preserveAspectRatio="none" aria-hidden="true">'+
      '<path d="M1 '+prev+' V'+y+' H43"/></svg>'+(v<0?'×':v)+'</i>'
  }).join('')+'</div>'
}
const testSummary=t=>t?t.passed+' / '+t.total+' 项通过':'尚未测试'
const safeCode=text=>'<pre>'+clean(text)+'</pre>'
// Number gutters are generated by CSS so the clipboard, fallback text
// selection and actual source do not acquire extra digits.
function numbered(text){
  const rows=text.replace(/\r\n?/g,'\n').split('\n')
  if(rows.length>4000)return safeCode(text)
  return '<pre class="numbered">'+rows.map((line,i)=>
    i===rows.length-1&&!line?'':'<span data-line="'+(i+1)+'">'+clean(line)+'</span>').join('\n')+'</pre>'
}
function compareLines(file){
  let old=0,current=0
  const line=n=>String(n).padStart(2)
  return '<pre class="source-code numbered">'+file.lines.map(l=>{
    const left=l.op==='+'?'  ':line(++old)
    const right=l.op==='-'?'  ':line(++current)
    return '<span data-line="'+left+'  '+right+'" class="'+(l.op==='+'?'plus':l.op==='-'?'minus':'')+'">'+clean(l.op+' '+l.text)+'</span>'
  }).join('\n')+'</pre>'
}
const response=text=>'<div class="answer">'+prose(text)+'</div>'
const sourceFile=s=>s.project?.files.find(file=>file.name==='signal.js')
const tabs={web:'网页预览',question:'完整问题',results:'本轮答复',diff:'文件差异',tests:'试机',record:'协作记录',sample:'项目文件'}
function projectReadout(s,tab){
  const project=s.project,d=s.delivery,t=reply(s)
  if(project?.error)return '<h2>无法检查工程副本</h2>'+safeCode(project.error)
  if(tab==='tests'){
    if(!t)return '<h2>当前版本尚未试机</h2><p>'+clean(s.gate?.kind==='Check'?s.gate.detail:d.checks)+'</p>'
    return '<h2>工坊复验　/　'+inspection(t)+'</h2>'+
      t.checks.map(c=>'<div class="'+(c.ok?'plus':'minus')+'">'+(c.ok?'✓ ':'× ')+clean(c.name)+
        (c.cases?'　'+c.cases.passed+'/'+c.cases.total+' 用例通过'+c.cases.failures.map(name=>'<div>　 − '+clean(name)+'</div>').join(''):'')+'</div>').join('')+
      '<h3>运行记录</h3>'+safeCode(t.log)+'<small>受测副本 SHA-256　'+clean(t.hash)+'</small>'
  }
  const patch=tab==='diff',items=patch?changes(s):project.files
  const line=patch?(project.applied?'已交付，原件和副本一致。':items.length?'对照接入时或上次交付的版本。左列为改动前行号，右列为改动后行号。':'当前无待交付改动。'):
    d.lesson?'以下是专注钟的教学副本，不发送给模型。':'米卡可查看下列源码。发送前请确认没有私密内容。'+(d.skipped?'部分文件或目录已略过。':'')
  return '<h2>'+clean(d.name)+'　/　'+items.length+(patch?' 份改动':' 份文件')+'</h2>'+
    '<p>原目录　'+clean(d.location)+'</p><p>'+line+'</p>'+
    items.map((f,i)=>'<details class="source-sheet" data-index="'+i+'" data-version="'+clean(f.hash)+'">'+
      '<summary><b class="'+(f.changed?'plus':'')+'">'+(f.created?'新增　':f.changed?'改动　':'')+clean(f.name)+'</b></summary></details>').join('')+
    (d.backup?'<h3>上次交付的备份</h3>'+safeCode(d.backup):'')
}
// Limit DOM size when a cartridge contains hundreds of KB of source. Expand
// a file only on demand. Never treat source strings as markup or actions.
function projectDiff(before,after){
  const a=before.split('\n'),b=after.split('\n')
  if(a.length+b.length>4000)return '<h3>改动前</h3>'+safeCode(before)+'<h3>改动后</h3>'+safeCode(after)
  // The signal exercise caps its LCS table at 96 lines. Peel off the common
  // prefix and suffix so a small fix to a long file stays easy to locate.
  let start=0,end=0
  const common=Math.min(a.length,b.length)
  while(start<common&&a[start]===b[start])start++
  while(end<common-start&&a.at(-end-1)===b.at(-end-1))end++
  const context=text=>({text,op:' '})
  const left=a.slice(start,a.length-end),right=b.slice(start,b.length-end)
  const rows=left.at(-1)===''||right.at(-1)===''?
    left.map(text=>({text,op:'-'})).concat(right.map(text=>({text,op:'+'}))):
    diff(left.join('\n'),right.join('\n'))
  return compareLines({lines:[...a.slice(0,start).map(context),...rows,...a.slice(a.length-end).map(context)]})
}
function expandSheet(sheet,s,tab){
  const patch=tab==='diff'
  const file=(patch?changes(s):s.project.files)[Number(sheet.dataset.index)]
  if(!file||file.hash!==sheet.dataset.version)return
  if(sheet.childElementCount===1){
    const before=file.before??'',after=file.after??''
    const text=patch?projectDiff(before,after):numbered(after)
    const eol=v=>v.includes('\r\n')?'CRLF':v.includes('\n')?'LF':'单行'
    const detail=patch&&!file.created?'换行　'+eol(before)+' → '+eol(after)+'　':''
    sheet.insertAdjacentHTML('beforeend','<small>'+detail+'SHA-256　'+clean(file.hash)+'</small>'+text)
  }
  // Reveal the first edit in the tube, keeping both sides of a short
  // replacement together. The CSS3D surface scales independently of layout.
  const edit=patch&&sheet.querySelector('.source-code .minus,.source-code .plus')
  if(edit){
    const view=sheet.parentElement,box=view.getBoundingClientRect()
    const top=edit.getBoundingClientRect().top-box.top
    if(box.height&&top>box.height*.6)view.scrollTop+=view.clientHeight*(top/box.height-.45)
  }
}
export function readout(s,tab){
  const f=sourceFile(s)
  const gate=s.status==='approval'?s.gate:null
  const t=reply(s)
  if(s.delivery&&['sample','diff','tests'].includes(tab))return projectReadout(s,tab)
  if(tab==='results'&&busy(s))return manual(s)?'<h2>独立试机</h2><p>'+clean(scope(s))+'　·　不调用模型</p>':
    '<h2>委托原件　/　'+roundLabel(s)+'</h2><p>'+clean(scope(s))+'</p>'+safeCode(s.brief)
  if(tab==='question'){
    if(s.status!=='question')return '<h2>这次提问已结束</h2><p>可以查看本轮答复或协作记录。</p>'
    return '<h2>米卡的提问　/　共 '+s.gate.questions.length+' 题</h2>'+
      (s.replay?'<p>这是当时的问题和可选回答。回放中无法答题。</p>':'<p>阅读选项说明后，回投影台选择或自填。答复不会批准写入。</p>')+
      s.gate.questions.map((q,i)=>'<h3>第 '+(i+1)+' 题　·　'+(q.multiSelect?'多选':'单选')+'</h3>'+
        '<p class="full-question">'+clean(q.question)+'</p>'+
        q.options.map((o,j)=>'<div class="report"><b>'+(j+1)+'　'+clean(o.label)+'</b>'+
          (o.description?'<p>'+clean(o.description)+'</p>':'')+'</div>').join('')).join('')
  }
  if(tab==='sample'){
    if(s.project?.error)return '<h2>无法检查隔离副本</h2>'+safeCode(s.project.error)+'<p>请回米卡桌边新建会话。</p>'
    return '<div class="sample-head"><h2>雾港信标　/　signal.js</h2><button data-read="copy" aria-live="polite">复制源码</button></div>'+
      (gate?'<p>显示当前文件。尚未批准的改动可在「文件差异」中查看。</p>':'')+numbered(f?.after??seed)+
      '<h3>README.md　·　只读</h3>'+safeCode(readme)+
      '<p>每轮只在独立样例中工作。试机台解释受限语法，逐拍核验结果。主会话可派遣只读子任务，无法执行任意命令。</p>'
  }
  if(tab==='diff'){
    const file=gate?.preview??f
    if(!file)return '<h2>当前没有可以核对的文件</h2>'
    const line=gate?s.replay?'当时的提议 · 只读回放':'待你确认 · 尚未应用':'当前副本与初始版本对比'
    return '<h2>'+line+'</h2><p class="mono">signal.js　'+clean(gate?.kind??'')+'　'+firstEdit(file)+'</p>'+
      '<small>左列为改动前行号，右列为改动后行号。</small>'+compareLines(file)+
      '<p>'+(gate?s.replay?'拖动时间轴查看后续结果。':'请返回投影台决定是否写入。':
        file.status==='unchanged'?'和初始版本相同。':'本页显示该副本自创建以来的累计变化。')+'</p>'+
      (gate?.nextHash?'<small>提议版本　'+clean(gate.nextHash)+'</small>':f?.hash?'<small>现有版本　'+clean(f.hash)+'</small>':'')
  }
  if(tab==='tests'){
    const initial=testSignal(seed)
    return '<h2>短 · 短 · 长　/　'+testSummary(t)+'</h2>'+
      '<p>每拍 400 ms　·　亮度 2 为点亮，0 为熄灭　·　两轮共 16 拍</p>'+
      '<h3>目标节拍</h3>'+beats(initial.expected)+'<h3>初始样例　·　1 / 4</h3>'+beats(initial.actual,initial.expected)+
      '<p>'+firstMiss(initial)+'拍数从 1 开始，程序里的 tick 从 0 开始。</p>'+
      (t?'<h3>当前副本　·　'+(t.ok?'通过':'有错拍')+'</h3>'+beats(t.actual,t.expected)+'<p class="'+(t.ok?'plus':'minus')+'">'+firstMiss(t)+'</p>'+safeCode(t.output)+
      (t.hash?'<small>受测文件 SHA-256　'+clean(t.hash)+'</small>':''):'<p>本轮还未收到当前版本的测试结果。</p>')
  }
  if(tab==='record'){
    return '<h2>米卡　/　'+clean(stateText(s))+'</h2><p>主会话 '+clean(s.session||'暂无')+'　·　'+s.children.length+' 个子任务　·　'+s.calls.length+' 次调用</p>'+
      (s.children.map(c=>'<div class="report"><b>'+person(c.role)+'　'+stage[c.status]+'</b><small>　#'+clean(c.task||c.id)+'</small><p>'+clean(c.description)+'　'+clean(c.note)+'</p></div>').join('')||'<p>没有观察到原生子任务。皮普是常驻助手。</p>')+
      '<h3>本轮操作　/　按请求顺序</h3>'+
      '<ol>'+s.calls.map(c=>'<li><span>'+clean(person(c.actor))+'</span><b>'+clean(c.kind)+'</b><span>'+clean(c.label)+'</span><strong class="'+(c.status==='failed'||c.status==='denied'?'minus':'')+'">'+clean(stage[c.status])+'</strong><small>'+
        clean(c.origin==='host'?'工坊复验':c.origin==='lesson'?'教学修复':c.origin==='demo'?'本地演练':'CLI')+'　#'+clean(c.id)+(c.note?'　'+clean(c.note):'')+'</small></li>').join('')+'</ol>'+
      (previous(s).length?'<h3>此前轮次</h3>'+previous(s).map(h=>'<details><summary>第 '+h.turn+' 轮　'+clean(h.brief)+'</summary>'+response(h.summary)+'</details>').join(''):'')
  }
  const cost=!manual(s)&&s.source==='claude'&&s.usage?.usd!=null?'　·　CLI 会话估算 $'+s.usage.usd.toFixed(4):''
  const facts=checkedChange(s)
  return '<h2>'+clean(outcome(s))+'</h2><p>'+clean(scope(s))+'　·　'+(s.delivery&&t?'工坊检查 ':'')+testSummary(t)+cost+'</p>'+
    (s.reason||s.mountError?'<p class="minus">'+clean(s.mountError||s.reason)+'</p>':'')+
    (s.delivery?'<div class="report checked"><b>工坊复验</b>　'+inspection(t)+'。'+
      (s.delivery.lesson?'<p>教学使用预设修复和本机检查，未调用模型。</p>':manual(s)?'<p>本次仅在本机试机，未调用模型。可在「试机」查看日志。</p>':t?'<p>可在「试机」查看实际日志。下方模型答复不含后续复验。</p>':'')+
      '<p>原目录　'+clean(s.delivery.location)+'</p>'+
      (s.delivery.backup?'<p>上次备份　'+clean(s.delivery.backup)+'</p>':'')+
      (canDeliver(s)?'<p>改动还在副本。回笔记本点「交付原件」可申请写回。</p>':'')+'</div>':'')+
    (facts?'<div class="report checked"><b>皮普核对</b>　'+clean(facts)+'</div>':'')+
    (manual(s)?'':'<h3>委托</h3>'+safeCode(s.brief)+'<h3>'+(s.delivery?.lesson?'教学修复记录':s.delivery?'米卡的答复原文':'米卡的答复')+'　·　'+source(s)+'</h3>'+response(s.summary||'还没有收到最终答复。'))+
    '<p>文件与测试以实际核对的版本为准。'+(s.replay?'回放只显示当时的工作记录。':s.source==='rehearsal'?'演练内容只保存在内存中。':'')+'</p>'
}

// The left-wall receiver already occupies a depth-tested glass aperture.
// Keep text selectable and keyboard accessible inside that same tube.
export function reader(tube,onClose,navigate){
  const el=document.createElement('section')
  el.id='reader'
  el.setAttribute('aria-label','左墙接收机 · 资料频道')
  el.hidden=true
  el.innerHTML='<header><b></b><small></small><button data-read="close">返回工作室　Esc</button></header>'+
    '<article tabindex="0"></article><nav aria-label="接收机频道">'+Object.entries(tabs).map(([id,name])=>'<button data-read="'+id+'">'+
      mark(id==='results'?'letter':id==='web'?'table':id)+'<span>'+name+'</span></button>').join('')+
    '</nav><footer></footer>'
  const glass=document.getElementById('kinescope')
  glass.insertBefore(el,glass.lastElementChild)
  let leaving=false,prior
  const main=el.querySelector('article')
  let tab,job,rendered,screen,disconnected=false
  main.addEventListener('toggle',e=>{
    const sheet=e.target
    if(job?.delivery&&sheet.open&&sheet.matches('.source-sheet')&&main.contains(sheet))expandSheet(sheet,job,tab)
  },true)
  function render(reset){
    el.querySelector('header b').textContent=(tab==='web'?'成果展示台':manual(job)?'独立试机':source(job))+'　/　'+(job.delivery?.name??'雾港信标')
    const until=timeLimit(job)
    el.querySelector('header small').textContent=disconnected?'连接断开 · 正在重连，显示上次记录':job.replay?'只读 · '+stateText(job):
      needsDecision(job)?stateText(job)+(until?' · 时限 '+until:'')+' · 返回投影台操作':
      job.status==='failed'?job.issue==='timeout'?'已超时 · 待办已撤销':job.delivery?.lesson&&reply(job)?'未通过 · 查看试机记录':'本轮未完成 · 查看本轮答复':job.status==='idle'?'项目预览':roundLabel(job)
    const previous=main.scrollTop
    el.querySelector('nav [data-read=results] span').textContent=manual(job)?'试机回执':busy(job)?'委托原件':tabs.results
    el.querySelector('nav [data-read=question]').hidden=job.status!=='question'&&tab!=='question'
    el.querySelector('nav [data-read=web]').hidden=!screen
    if(screen){
      screen.panel.hidden=tab!=='web'
      if(disconnected||screen.seq!==job.seq)screen.stop('工坊状态已更新。回笔记本重新核对网页。')
    }
    main.hidden=tab==='web'
    for(const node of el.querySelectorAll('nav button'))node.setAttribute('aria-pressed',String(node.dataset.read===tab))
    const text=tab==='web'?'':readout(job,tab)
    if(reset||rendered!==text){main.innerHTML=text;rendered=text}
    main.scrollTop=reset?0:previous
    const footer=el.querySelector('footer')
    footer.textContent=tab==='web'?inspection(reply(job))+'　·　版本 '+(job.project?.hash?.slice(0,10)||'已关闭')+'　·　Esc 关闭预览':
      job.replay?source(job)+' · 仅重放历史显示，不连接模型或写入磁盘':job.source==='rehearsal'?'演练　/　没有真实模型调用或文件写入':
      (manual(job)||job.delivery?.lesson?'未调用模型':job.observedModel||job.config.model||job.defaultModel||'本机默认')+'　·　'+
      (job.delivery?'工程副本　'+(job.project?.hash?.slice(0,10)||'待检查'):job.project?.id?'隔离副本　'+job.project.id:'发送前预览')
    if(!disconnected&&(needsDecision(job)||!job.replay&&job.status==='failed')){
      const link=document.createElement('button')
      link.dataset.read=needsDecision(job)?'halo':'desk'
      link.textContent=needsDecision(job)?'到投影台查看 ↗':job.delivery?.lesson?clockFault(job.project)?'回桌修复 ↗':'回笔记本 ↗':'调整委托 ↗'
      footer.append(link)
    }
  }
  async function copyFile(button){
    if(tab!=='sample'||job.project?.error||!button.isConnected)return
    const content=sourceFile(job)?.after??seed
    try{
      await navigator.clipboard.writeText(content)
      button.textContent='已复制'
    }catch{
      if(!tube.active||!button.isConnected)return
      const range=document.createRange(),selection=getSelection()
      range.selectNodeContents(main.querySelector('pre'))
      selection.removeAllRanges()
      selection.addRange(range)
      button.textContent='已选中，请手动复制'
    }
  }
  el.addEventListener('click',e=>{
    const action=e.target.closest('button')?.dataset.read
    if(action==='close')close()
    else if(action==='copy')void copyFile(e.target.closest('button'))
    else if(action==='desk'||action==='halo')close(action)
    else if(action&&Object.hasOwn(tabs,action)&&(action!=='web'||screen)){tab=action;render(true)}
  })
  function close(destination){
    if(!tube.active||leaving)return
    leaving=true
    screen?.stop()
    el.inert=true
    tube.move(false,()=>{
      el.hidden=true
      screen?.remove()
      screen=null
      el.removeAttribute('open')
      document.body.classList.remove('reading')
      leaving=false
      onClose()
      if(destination)navigate(destination)
      else if(prior?.isConnected&&!prior.disabled&&!prior.closest('.gate-pair,[inert]'))prior.focus({preventScroll:true})
    })
  }
  return {get visible(){return tube.active},close,
    show(s,key,from,ticket){
      if(tube.active)return
      prior=document.activeElement
      job=s;tab=key;disconnected=false
      if(ticket)screen=previewPanel(el,s,ticket)
      el.querySelector('[data-read=close]').textContent='返回'+(from==='desk'?'笔记本':from==='halo'?'投影台':'工作室')+'　Esc'
      render(true)
      document.body.classList.add('reading')
      el.inert=true
      tube.move(true,()=>{
        el.hidden=false
        el.inert=false
        el.setAttribute('open','')
        const focus=tab==='web'?screen.panel.querySelector('canvas')??el.querySelector('[data-read=close]'):main
        focus.focus({preventScroll:true})
      })
    },
    update(s,lost){if(tube.active){job=s;disconnected=!!lost;render(false)}}
  }
}
