// Pip may point at a machine or open a read-only lens. The vocabulary
// deliberately has no submit, switch backend, answer, grant or stop verbs.
import {active,needsDecision,seats,stationFor} from './roles.js'
import {currentChild,deviceFor,seatState} from './signals.js'
import {seed,testSignal} from './beacon.js'
import {clockFault} from './delivery-state.js'

const desk=['desk','米卡的书桌'],hall=['halo','中央投影台'],help=['more','设备索引'],record=['record','查看记录']
const tests=['tests','逐拍核对'],room=['room','回全景'],results=['results','查看成果'],next=['compose','继续委托']
export const labels={Read:'读取文件',Edit:'修改程序',Write:'写入程序',Grep:'检索内容',Glob:'查找文件',Agent:'派遣子任务',Test:'试机',AskUserQuestion:'提问',Bash:'执行命令'}
const sample=['sample','看样例'],crew=['crew','找伙伴'],diff=['diff','看完整差异']
const files=['sample','核对文件'],log=['tests','试机记录']
const decisionLabel=job=>job.gate?.kind==='Preview'?'预览网页':job.gate?.kind==='Check'?'确认试机':job.gate?.kind==='Apply'?'核对交付':'核对改动'
export const hasNodeChecks=t=>t?.checks?.some(c=>c.name.startsWith('node:test · '))
export function inspection(t){
  if(!t)return '当前版本未检查'
  if(!t.ok)return '工程检查未通过'
  return hasNodeChecks(t)?'静态检查及 Node 测试通过':'仅静态检查通过，未运行 Node 测试'
}
// Same local machine as the CLI. This is the host's actual hard stop,
// never a model completion estimate or a timer based on the animation clock.
export function timeLimit(job){
  if(job.replay||!Number.isSafeInteger(job.gate?.expiresAt))return ''
  const date=new Date(job.gate.expiresAt)
  return [date.getHours(),date.getMinutes(),date.getSeconds()].map(v=>String(v).padStart(2,'0')).join(':')
}
const who=id=>stationFor(id)?.label||(id==='Mica'?'米卡':'子任务')
const explain={
  Wisp:'读带机调文件、找名字、搜内容。看卷盘和屏幕上的检索信号。',
  Forge:'托盘装的是工具请求。短时间来得太多会合批，空闲时皮带会停。',
  Relay:'这里对照写入前后的程序。修改要先经过中央台。',
  Skiff:'这里对照目标和实测节拍。屏幕上的两条波形应该重合。',
  Rover:'测绘桌留给规划任务。米卡派了任务，工位灯才会亮。',
  Kite:'审查台用来复核。阿卷会拿起两张片子比对。'
}
const badge={running:'执行中',pending:'待核准',requested:'派出中',done:'已回报',cancelled:'已停止',failed:'未完成',waiting:'等答复',denied:'已拒绝'}
const card=(kind,target,text,...actions)=>({kind,target,text,actions})
const nearby=spot=>seats.find(s=>s.shot===spot)
const shortcuts={
  lever:'halo',table:'halo',next:'halo',arm:'forge',belt:'forge',wheel:'run',read:'archive',enter:'edit',
  dye0:'edit',dye1:'edit',dye2:'edit',KeyPatch:'rack',KeyHost:'rack',KeyModel:'rack',SendKey:'desk'
}
const places={pip:'皮普 · 问路或看进度　H',halo:'中央投影台 · 看分工',rack:'机架 · 模型与声场',sky:'雾港 · 窗边天气台　V',weather:'转动天气拨轮　L / 滚轮',auto:'手动 / 自动轮换　A',fold:'收放天气台　Z',screen:'左墙 · 接收机',
  body:'机体架',lamp:'开关台灯',cookie:'蘸块饼干',rook:'铆钉 · 打个招呼',whale:'听鲸歌'}
export function pointAt(job,key){
  const k=key==='letter'?(needsDecision(job)?'halo':'desk'):shortcuts[key]||key
  if(job.replay){
    if(k==='Mica'||k==='desk')return '米卡 · 回看委托'
    if(k==='halo')return '中央投影台 · 回看当时的工作'
    if(k==='rack')return '右墙 · 声音与显示'
  }
  if(k==='Mica'&&(active(job)||needsDecision(job)))return '米卡 · 去投影台'
  if(job.delivery?.lesson&&(k==='desk'||k==='Mica'))return '米卡 · 第一份委托'
  if(job.delivery?.lesson&&k==='halo'&&job.status==='permission')return '中央投影台 · 核对修复'
  if(k==='desk'||k==='Mica')return '米卡 · '+(job.status==='complete'?'查收结果':active(job)?'本轮委托':needsDecision(job)?'查看原件':'写委托')
  if(k==='halo'&&needsDecision(job))return '中央投影台 · '+({permission:'确认发送',question:'回答米卡',approval:decisionLabel(job)})[job.status]
  if(k==='screen'&&job.project?.test?.actual?.length)return '左墙 · 看信标的实测节拍'
  const seat=nearby(k)||stationFor(k)
  if(seat)return seat.label+' · '+seat.job+'　'+(badge[seatState(job,seat.id)]||'待命')
  return places[k]||''
}
const level=v=>v<0?'越界':v===0?'熄灭':v===1?'微亮':'点亮'
const original=testSignal(seed)
export function firstEdit(file){
  // Before the first +/- entry, both sides have the same line numbers.
  const first=file?.lines?.findIndex(line=>line.op!==' ')
  return first>=0?'首处差异在第 '+(first+1)+' 行。':''
}
// The agent can locate a bug correctly but misquote a line or beat. Provide
// an independent reading, without rewriting the answer or trusting its text.
export function checkedChange(job){
  const project=job.project,file=project?.files?.find(f=>f.name==='signal.js')
  const t=project?.test
  if(job.status!=='complete'||project?.error||!file||file.before!==seed||
      !t?.actual?.length||t.actual.length!==original.actual.length||file.hash&&file.hash!==t.hash)return ''
  const location=firstEdit(file)
  if(!location)return '与初始样例相同。'+firstMiss(t)
  const i=t.actual.findIndex((v,n)=>v!==original.actual[n])
  const change=i<0?'前两轮节拍没有变化。':
    '第 '+(i+1)+' 拍（tick='+i+'）由'+level(original.actual[i])+'变为'+level(t.actual[i])+'。'
  return '对照初始样例，'+location+change
}
export function firstMiss(t){
  if(!t?.actual?.length)return ''
  const i=t.actual.findIndex((v,i)=>v!==t.expected[i])
  if(i<0)return t.ok?'两轮节拍已经对齐。':'前两轮对齐，长时间试机还有问题。'
  return '第 '+(i+1)+' 拍应'+level(t.expected[i])+'，实测'+level(t.actual[i])+'。'
}
function explainPlace(job,place,{mode='',confirm=''}={}){
  const t=job.project?.test
  const seat=nearby(place)
  if(job.replay){
    if(place==='rack')return card('place','rack','回放不连接模型。点「校准」可以调声音和像素。',hall,room,help)
    if(place==='desk')return card('place','desk','这是录下的委托。回放只读，可以去中央台看当时的工作。',hall,job.project?sample:record,help)
    if(place==='halo')return card('place','halo','这是当时的分工和回报。用左上角的时间轴回看过程。',record,crew,room)
  }
  if(job.delivery){
    if(job.delivery.lesson&&job.project?.error&&['desk','halo'].includes(place))return card('place','desk','无法核对教学副本。请退出教学并新建一份。',record,room)
    if(job.delivery.lesson&&place==='halo'&&!active(job)&&!confirm){
      if(clockFault(job.project))return card('place','halo','两项用例失败。可以先看试机记录，再点「回桌修复」。',log,desk,room)
      if(job.status==='failed')return card('place','halo','请先核对操作记录。回笔记本还可以单独试机。',record,desk,room)
      if(job.status==='idle')return card('place','halo','请回桌点「单独试机」，再到这里确认运行。',desk,files,room)
    }
    if(job.delivery.lesson&&place==='rack')return card('place','rack','教学不会使用模型。要接入自己的工程，先回笔记本退出教学。',desk,room)
    if(place==='run')return card('place','run','这里显示工程检查状态。到左墙接收机看试机记录和日志。',log,diff,room)
    if(place==='edit')return card('place','edit','米卡先修改工程副本。交付前，到投影台确认写回。',diff,files,room)
    if(place==='screen')return card('place','screen','左墙可核对工程副本和试机记录。点文件名展开查看。',files,diff,log)
    if(place==='desk'&&!active(job)){
      if(confirm==='eject')return card('place','desk','退出会清空当前工程会话。未交付的修改不会写回。',diff,help)
      if(job.delivery.lesson){
        if(job.project.applied)return card('place','report','已交付。回执里有专注钟和备份的位置。双击 index.html 就能使用。',results,log,room)
        if(job.project.files.some(f=>f.changed))return card('place','desk',t?.ok?
          '点「预览网页」，试跑五秒。暂停时看右边是否显示「继续」，再看最后一秒。':'请核对修改。单独试机通过后，才能交付到教学目录。',diff,log,room)
        return card('place','desk',clockFault(job.project)?'先看试机记录，再送到投影台。教学只装入两处预设修复。':'点「单独试机」复现问题。只检查新建的教学副本，不调用模型。',t?log:files,room,help)
      }
      if(job.manualTest&&job.status==='complete'&&mode!=='compose')return card('place','report','独立试机未调用模型。点印章查日志，回草稿可以继续委托。',log,results,next)
      if(job.status==='complete'&&mode!=='compose')return card('place','report',job.project.applied?
        '已交付。查看成果可以找到原件和备份的位置。':'核对文件差异和试机记录。通过试机的改动可从桌边申请交付。',results,diff,log)
      return card('place','desk','点「单独试机」可先检查副本，不调用模型。也可以直接写委托，到投影台确认。',files,diff,log)
    }
  }
  if(seat){
    const c=currentChild(job,seat.id)
    const role=c?seat.label+' · '+(badge[seatState(job,seat.id)]||'待命')+'。':seat.label+'没有接到子任务。'
    const recent=job.calls.findLast(a=>deviceFor(a.kind)===seat.id)
    const cause=recent&&labels[recent.kind]?who(recent.actor)+labels[recent.kind]+'，'+
      (recent.status==='done'?'已完成':badge[recent.status]||'查看记录')+'。':''
    const what=seat.id==='Skiff'&&t?.actual?.length?firstMiss(t):cause||explain[seat.id]
    return card('place',place,role+what,seat.id==='Skiff'&&t?.actual?.length?tests:job.calls.length?record:hall,room,crew)
  }
  if(place==='screen')return card('place','screen',t?.actual?.length?
    '下方的短线指向当前拍，红格是错拍。'+firstMiss(t):'左墙接收机。试机后，这里会按实际节拍播放信标。',t?tests:desk,room,help)
  if(place==='rack'&&confirm==='configure')return card('place','rack','换线会结束当前会话。要沿用原会话，点「保留会话」。',room,help)
  if(place==='rack')return card('place','rack',mode==='cal'?'点声场换模式。「调音」可以分别调配乐、环境和角色。点我的名字可选「只提醒要事」。':
    active(job)?'工作中不能换线路。点右上角「校准」可以调声音。':
    job.source==='rehearsal'?'当前是本地演练，不会调用模型。点右上角「校准」调声音和像素。':
    '这里选整个会话的线路，子任务跟随米卡。点右上角「校准」调声音。',desk,room,help)
  if(place==='desk'){
    if(mode==='mount')return card('place','desk','点「开始教学」可免费体验完整交付。要用模型，选试用工程或可信的免安装小工程。',room,help)
    if(confirm==='new')return card('place','desk','新会话从初始样例开始。点「保留会话」可以取消。',room,help)
    if(active(job))return card('place','desk','这是本轮委托。工作中可以到投影台看分工或停止，结束后再接着聊。',hall,record,room)
    if(job.status==='complete'&&mode!=='compose')return card('place','report','这张回执只显示摘要。打开成果看答复和文件，或继续这一份委托。',results,next,help)
    if(job.project?.error)return card('place','desk','当前副本无法核对。点左下方「新会话」，用新副本继续。',record,help)
    if(job.status==='failed'||job.status==='cancelled')return card('place','desk',
      job.source==='rehearsal'?'点 ↻ 选「修复信标」再送到投影台。新会话会从初始文件重来。':
      '先核对当前文件。可以直接调整委托并重试，或点「新会话」从初始文件重来。',sample,...(t?[tests]:[]),help)
    return card('place','desk',job.source==='rehearsal'?
      '点左边带 ↻ 的标签能换演练。选好后送到投影台。':'在这里写委托、收回执。投影台确认后才发送。换模型去右墙机架。',sample,room,help)
  }
  if(place==='halo'){
    if(confirm)return card('place','halo',confirm==='cancel'?'停止会撤销待批操作。已经发生的操作不会回滚。':
      '确认后这台设备会清空会话显示。想保留当前会话就点「返回」。',record,room)
    if(job.status==='idle')return card('place','halo','工位灯表示米卡派出的子任务。点名字就能去看它。我跟着米卡，不占位。',desk,crew,room)
    if(active(job))return card('place','halo','点工位看任务和回报。「停止」会先让你确认，不会撤回已经完成的修改。',record,crew,room)
    if(job.status==='failed')return card('place','halo','先看本轮未完成的原因，核对已发生的操作。想重试就去调整委托。',record,desk,help)
    if(job.status==='cancelled')return card('place','halo',job.started?'这轮已停止。已完成的操作保留在记录里。':'这次没有发送，回桌边还能修改委托。',desk,record,room)
  }
  if(place==='sky')return card('place','home','点圆钮或滚轮换天气，L 也可以。下方拨杆切换两分钟自动轮换，按 A 也行。拉橙色把手或按 Z 收放。V 回全景。',room,help)
  if(place==='duo'||place==='body'||place==='port'||place==='starboard')return card('place','home',
    place==='body'?'点名字给米卡换机体，再试试「打招呼」。':'想回去时按 Esc，或点「回全景」。需要我时按 H。',room,desk,help)
}
export function guidance(job,{lost=false,more=false,manual=false,place='room',slow=false,mode,confirm}={}){
  if(lost)return card('lost','home','和工作室断开了。正在重连，暂时无法确认进度。',room)
  if(job.replay&&needsDecision(job)){
    const here=manual&&place==='halo'
    const [what,read]=job.status==='question'?['提问',['question','完整问题']]:
      job.status==='approval'?['改动提议',diff]:['发送范围',sample]
    return card('ask','halo','只读回放。'+(here?'这是当时的'+what+'，不需要你操作。':'来中央台看看米卡当时的'+what+'。'),
      here?read:['halo','看'+what],...(here?[room]:[]))
  }
  const limit=timeLimit(job)
  const expiry=limit?'本轮到 '+limit+' 自动停止。':''
  if(job.delivery&&needsDecision(job)&&!confirm){
    const here=manual&&place==='halo'
    if(job.gate?.kind==='Preview')return card('ask','halo','预览会在本机临时浏览器中运行网页。请只批准可信内容。预览不影响试机和交付。',...(here?[files,diff,room]:[['halo','预览网页']]))
    if(job.delivery.lesson&&job.status==='permission')return card('ask','halo','本机教学只在副本里装入两处固定修复，不会把委托发给模型。',...(here?[files,room]:[['halo','核对修复']]))
    if(job.status==='permission'&&here)return card('ask','halo','模型可以读取和修改工程副本。先看看文件里有没有私密内容。试机、写回原件会再请你确认。',files,room)
    if(job.gate?.manual)return card('ask','halo','单独试机在本机检查副本，未发送草稿。仅批准可信代码。',...(here?[files,diff,room]:[['halo','确认试机']]))
    if(job.gate?.kind==='Check')return card('ask','halo',here?
      '核对副本与改动后，再决定是否运行本机试机。跳过会保留副本。':'工程副本等你确认试机，跟我到中央台。',...(here?[diff,files,room]:[['halo','确认试机']]))
    if(job.gate?.kind==='Apply')return card('ask','halo',here?
      '确认写入会在原目录新增或覆盖文件。请先看完整差异，拿不准就选暂不写入。':'请到投影台核对写回清单。',...(here?[diff,log,room]:[['halo','核对交付']]))
  }
  if(manual&&place==='halo'&&needsDecision(job)){
    const offline=job.source==='rehearsal'
    if(confirm==='cancel')return card('ask','halo','停止会撤销待批操作。要继续核对当前请求，点「返回」。',record,room)
    if(job.status==='permission'&&['controller','fixture'].includes(job.source))return card('ask','halo',
      job.source==='controller'?'控制器测试。只在内存运行，不启动 CLI。':'模拟模型。真实 CLI 只访问隔离样例。写入还会单独确认。',sample,room)
    if(job.status==='permission')return card('ask','halo',offline?
      '点「开始演练」只在内存运行。想换场景就点「取消」，回桌边用 ↻ 切换。':
      '点「允许本轮」才会发给模型，可能计费。只允许查样例、派只读任务和试机。写入还会单独问你。',sample,room)
    if(job.status==='question')return card('ask','halo',
      '逐题选择或自己填写。完整问题里有选项说明，返回后保留草稿。答复不会授权写入。'+expiry,['question','完整问题'],record,room)
    if(job.status==='approval')return card('ask','halo',firstEdit(job.gate?.preview)+(offline?
      '「模拟同意」只改内存。拒绝后仍能查看米卡的回报。':job.source==='controller'?'控制器测试只修改内存副本。'+expiry:
      '「允许一次」只批准这次写入。拒绝后本轮不能再写入。'+expiry),diff,record,room)
  }
  if(job.status==='permission')return card('ask','halo',job.source==='rehearsal'?'先到投影台确认演练。这里不会调用模型。':'米卡在等你确认发送范围。跟我去中央台。',hall)
  if(job.status==='approval')return card('ask','halo','米卡想'+(job.gate?.kind==='Write'?'写入':'修改')+' signal.js。到台前看看差异，再决定。'+expiry,['halo','核对改动'])
  if(job.status==='question')return card('ask','halo','米卡有个问题，需要你来选。'+expiry,['halo','去回答'])
  if(job.status==='stopping')return card('wait','home',job.replay?'回放到停止请求，接下来核对已完成的操作。':'已发出停止请求，等会话退出。',place==='halo'?record:hall)
  if(more==='crew')return card('crew','home','工位灯亮起表示接到了任务。设备也会响应其他伙伴的操作。',
    ...seats.filter(s=>s.shot!==place).map(s=>[s.shot,s.label+' · '+s.duty]),help)
  if(more)return card('help','home','选一处，跟我走。到站按 H 可以查用法。',
    ...[desk,['halo','投影台 · 分工'],['rack','机架 · 模型与声场'],['forge','看装配线'],['screen','看接收机'],['sky','窗边天气台 · V'],crew,room].filter(a=>a[0]!==place))
  if(manual){
    const focus=explainPlace(job,place,{mode,confirm})
    if(focus)return focus
  }
  const test=job.project?.test
  if(job.replay&&!active(job)&&job.status!=='complete'){
    if(job.status==='failed'&&job.issue==='verification'&&test)
      return card('error','run','这是当时的试机。'+firstMiss(test),tests,['run','看试机台'],record)
    if(job.status==='failed')return card('error','halo','这次工作未能完成。回看记录找原因。',record,hall)
    if(job.status==='cancelled')return card('rest','home',job.started?'这轮当时被中止了。看看停止前的工作。':'这次委托在发出前取消了。',record,hall)
    return card('hello','desk','这是只读回放。用左上角的时间轴查看工作过程。',hall,help)
  }
  if(active(job)){
    const running=job.children.filter(c=>c.status==='running')
    const seat=stationFor(running.find(c=>c.role)?.role)
    const current=job.calls.findLast(c=>c.status==='running'&&c.kind!=='Agent')
    const what=current?(who(current.actor)+'正在'+(labels[current.kind]||'操作')+'。'):''
    const failed=job.children.findLast(c=>c.status==='failed')
    if(failed&&!current&&!running.length)return card('trouble','home',(stationFor(failed.role)?.label||'一个子任务')+'没能完成，米卡这轮还在进行。',record,hall)
    if(slow&&!manual&&!job.replay)return card('slow','home','还没收到新回报。可以去看记录，或到投影台停止本轮。',record,hall)
    if(seat)return card('work',manual?seat.shot:'home',what+'米卡派出的子任务有 '+running.length+' 个在工作。',[seat.shot,'去找'+seat.label],['halo','看分工'],record,crew)
    if(test&&!test.ok&&!current)return card('work','run',firstMiss(test)+'米卡这轮还没结束。',job.delivery?log:tests,record,hall)
    return card('work','home',what||(running.length?'另有 '+running.length+' 个子任务在线。':job.replay?'这段在等米卡回报。可以拖动左上角的时间轴。':'在等米卡回报。投影台可以查看分工或停止。'),['halo','查看进度'],record,help)
  }
  if(job.status==='failed'){
    if(job.delivery&&job.project?.error)return card('error','desk','副本无法核对。请回桌边退出工程后重新接入。',desk,record)
    if(job.delivery?.lesson)return card('error','run',clockFault(job.project)?
      '复现了两处故障。看过试机记录后，回桌把修复委托送到投影台。':'请先看记录。回笔记本可重新试机，或退出教学重来。',test?log:record,desk,help)
    if(job.delivery&&job.issue==='verification')return card('error','run',test?'这版没有通过试机。核对日志后可以继续委托。':'当前副本未完成试机。请核对改动后继续委托。',log,diff,desk)
    if(job.project?.error)return card('error','desk','这个副本无法核对。去米卡桌边点「新会话」，换份样例。',desk,record)
    if(job.issue==='timeout')return card('error','desk','这轮超时了，待办已撤销。先看当前文件，再决定是否重新委托。',job.delivery?files:sample,['desk','调整委托'],record)
    if(job.issue==='budget')return card('error','desk','这轮已到 CLI 的费用上限。核对进度后，可以缩小委托范围。',record,['desk','调整委托'])
    if(job.issue==='login'||job.issue==='quota')return card('error','rack',
      job.issue==='login'?'模型连接未获授权。请检查登录和所选线路。':'模型限流或额度不足。可以稍后再试，或到右墙检查线路。',
      ['rack','检查线路'],record,desk)
    if(job.issue==='verification'&&test&&!test.ok)return card('error','run','信标还没通过试机。'+firstMiss(test),['tests','看故障'],['desk','调整委托'],['run','去试机台'])
    return card('error','halo','这轮没能完成。先到中央台查原因。',hall,record,['rack','检查线路'])
  }
  if(job.status==='cancelled')return card('rest','home',job.started?'停止了。已经发生的操作可在记录里核对。':'没发出去。你的委托还在桌上。',desk,...(job.turn?[record]:[]))
  if(job.status==='complete'){
    if(job.delivery)return card('delivery','report',job.mountError?'请查看回执里的提示，核对原目录。':job.project.applied?
      '工程已交付。回桌查看原件位置。':test?.ok&&job.project.files.some(f=>f.changed)?
      inspection(test)+'。回桌核对差异，申请交付原件。':job.manualTest?'独立试机完成。回桌点印章查记录。':'米卡回信了，回桌边看看吧。',results,diff,desk)
    const denied=job.calls.some(c=>['Edit','Write'].includes(c.kind)&&c.status==='denied')
    const changed=job.calls.some(c=>['Edit','Write'].includes(c.kind)&&c.status==='done')
    const words=changed&&test?.ok?'信标通过试机了。'+(checkedChange(job)||'来看看变了哪一拍。'):
      denied&&!changed?'写入已拒绝。来核对文件和米卡的回报。':test&&!test.ok?'试机还差一步。'+firstMiss(test):
      job.replay?'这是当时的结果。来看看协作记录。':'米卡带回了结果。下一轮还能接着聊。'
    return card(test&&!test.ok?'notice':'delivery','report',words,results,...(test?.actual?.length?[['screen','看信标']]:[]),job.replay?record:next)
  }
  if(job.delivery?.lesson)return card('hello','desk','去笔记本点「单独试机」，找出专注钟的两处故障。',desk,files,help)
  return card('hello','desk',job.delivery?'工程已接入。到米卡桌边核对文件、写委托。':
    job.canMount&&job.config?.backend==='claude'?'在米卡的电脑上接入工程，或先试试信标样例。':'书桌收发委托，投影台核准。换模型去右墙机架。',['desk','书桌 · 写委托'],help)
}

// A single short spoken line in the room. Detailed, verifiable readings
// stay on the instruments and in the field guide. A playback never asks
// the observer to grant an archived request.
export function cueFor(job,kind){
  if(job.replay)return null
  if(kind==='hello')return ['pip','点电脑找米卡。问路按 H。']
  if(kind==='slow')return ['pip','还没收到新回报。投影台能查记录。']
  if(kind==='trouble')return ['pip','有伙伴没完成，米卡还在忙。']
  if(kind==='ask')return ['Mica',({
    permission:job.delivery?.lesson?'请核对这两处教学修复。':'先看看这份委托，再决定发不发。',
    question:'我有个问题，在投影台等你。',
    approval:job.gate?.kind==='Preview'?'打开预览前，请核对网页。':job.gate?.kind==='Check'?'要试机吗？来投影台看看。':job.gate?.kind==='Apply'?'交付前，请核对写回清单。':'我把改动投出来了。请你过目。'
  })[job.status]]
  if(kind==='error'&&job.delivery&&workLink(job)[0]==='tests')return ['Mica',job.delivery.lesson&&clockFault(job.project)?
    '找到了两处故障，回桌修复吧。':'还没通过试机。来核对记录吧。']
  if(kind==='error')return ['Mica',({
    run:job.delivery?'还没通过试机。来核对记录吧。':'试机没通过，去梭蟹那儿看错拍吧。',
    rack:job.issue==='login'?'没连上模型。请检查机架线路。':'模型暂时不可用。去机架查线路吧。',
    desk:job.project?.error?'副本无法核对，回桌边换一份吧。':
      job.issue==='budget'?'到了费用上限。回桌边调整委托吧。':'这轮超时了。回桌边核对一下吧。',
    halo:'这轮没完成。来投影台查记录吧。'
  })[workLink(job)[0]]]
  if(kind==='delivery'||kind==='notice'){
    if(job.delivery&&job.mountError)return ['Mica','请查看回执里的提示。']
    if(job.delivery&&job.project.applied)return ['Mica','已交付。原目录里可以看到了。']
    if(job.delivery&&job.project.test?.ok)return ['Mica',hasNodeChecks(job.project.test)?'检查和测试都通过了，来收件吧。':'这次只做了静态检查，来收件吧。']
    const changed=job.calls.some(c=>['Edit','Write'].includes(c.kind)&&c.status==='done')
    const declined=!changed&&job.calls.some(c=>['Edit','Write'].includes(c.kind)&&c.status==='denied')
    return ['Mica',declined?'写入已取消。回执放在桌上了。':
      changed&&job.project?.test?.ok?'试机通过了！回执放在桌上了。':
      '回信放在桌上了。']
  }
  return null
}

export function workLink(job,place='room'){
  if(!job)return
  const label={permission:job.delivery?.lesson?'核对修复':'确认委托',question:'答复米卡',approval:decisionLabel(job)}[job.status]
  if(label)return ['halo',job.replay?'回看'+({permission:'委托',question:'提问',approval:'改动'})[job.status]:label]
  if(active(job)||job.status==='stopping')return ['halo','看分工']
  if(job.status==='complete')return ['desk',job.replay?'看回执':'收回执']
  if(job.status==='failed'){
    const target=guidance(job).target
    if(job.delivery&&target==='run')return log
    if(job.delivery&&job.project?.error)return ['desk','退出工程']
    if(target==='run'&&place==='run')return tests
    return {run:['run','看错拍'],desk:['desk',job.project?.error?'换份样例':'调整委托'],
      rack:['rack','检查线路'],halo:['halo','看记录']}[target]
  }
  return ['desk',job.replay?'回看委托':job.delivery?.lesson?'第一份委托':'写委托']
}
