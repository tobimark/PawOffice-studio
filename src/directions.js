// Pip may point at a machine or open a read-only lens. The vocabulary
// deliberately has no submit, switch backend, answer, grant or stop verbs.
import {active,needsDecision,seats,stationFor} from './roles.js'
import {currentChild,seatState} from './signals.js'

const desk=['desk','去米卡桌边'],hall=['halo','去投影台'],help=['more','找设备'],record=['record','查看记录']
const tests=['tests','逐拍核对'],room=['room','回全景'],results=['results','查看成果'],next=['compose','继续委托']
const labels={Read:'读取文件',Edit:'修改程序',Write:'写入程序',Grep:'检索内容',Glob:'查找文件',Agent:'派遣子任务',Test:'试机',AskUserQuestion:'提问'}
const explain={
  Wisp:'读带机调文件、找名字、搜内容。看卷盘和屏幕上的检索信号。',
  Forge:'托盘装的是工具请求。短时间来得太多会合批，空闲时皮带会停。',
  Relay:'这里对照写入前后的程序。修改要先经过中央台。',
  Skiff:'这里对照目标和实测节拍。屏幕上的两条波形应该重合。',
  Rover:'测绘桌留给规划任务。米卡派了任务，工位灯才会亮。',
  Kite:'审查台用来复核。阿卷会拿起两张片子比对。'
}
const badge={running:'执行中',pending:'待核准',requested:'派出中',done:'已回报',cancelled:'已停止',failed:'未完成',waiting:'等答复'}
const card=(kind,target,text,...actions)=>({kind,target,text,actions})
const nearby=spot=>seats.find(s=>s.shot===spot)
const shortcuts={
  lever:'halo',table:'halo',next:'halo',arm:'forge',belt:'forge',wheel:'run',read:'archive',enter:'edit',
  dye0:'edit',dye1:'edit',dye2:'edit',KeyPatch:'rack',KeyHost:'rack',KeyModel:'rack',SendKey:'desk'
}
const places={pip:'皮普 · 问路或看进度　H',halo:'中央投影台 · 看分工',rack:'右墙 · 会话线路和声音',sky:'窗外的雾港',screen:'左墙 · 接收机',
  body:'机体架',lamp:'开关台灯',cookie:'蘸块饼干',rook:'铆钉 · 打个招呼',whale:'听鲸歌'}
export function pointAt(job,key){
  const k=shortcuts[key]||key
  if(k==='Mica'&&active(job))return '米卡 · 主会话　看进度'
  if(k==='desk'||k==='Mica')return '米卡 · '+(job.status==='complete'?'查收结果':active(job)?'本轮委托':needsDecision(job)?'等待答复':'写委托')
  if(k==='halo'&&needsDecision(job))return '中央投影台 · '+({permission:'确认发送',question:'回答米卡',approval:'核对改动'})[job.status]
  if(k==='screen'&&job.project?.test?.actual?.length)return '左墙 · 看信标的实测节拍'
  const seat=nearby(k)||stationFor(k)
  if(seat)return seat.label+' · '+seat.job+'　'+(badge[seatState(job,seat.id)]||'待命')
  return places[k]||''
}
export function firstMiss(t){
  if(!t?.actual?.length)return ''
  const i=t.actual.findIndex((v,i)=>v!==t.expected[i])
  if(i<0)return t.ok?'两轮节拍已经对齐。':'前两轮对齐，长时间试机还有问题。'
  const name=v=>v<0?'越界':v===0?'熄灭':v===1?'微亮':'点亮'
  return '第 '+(i+1)+' 拍应'+name(t.expected[i])+'，实测'+name(t.actual[i])+'。'
}
function explainPlace(job,place){
  const t=job.project?.test
  const seat=nearby(place)
  if(seat){
    const c=currentChild(job,seat.id)
    const role=c?seat.label+'这次'+(badge[seatState(job,seat.id)]||'待命')+'。':seat.label+'没有接到子任务。'
    const what=seat.id==='Skiff'&&t?firstMiss(t):explain[seat.id]
    return card('place',place,role+what,seat.id==='Skiff'&&t?tests:job.calls.length?record:hall,room,help)
  }
  if(place==='screen')return card('place','screen',t?.actual?.length?
    '下方的短线指向当前拍，红格是错拍。'+firstMiss(t):'左墙接收机。试机后，这里会按实际节拍播放信标。',t?tests:desk,room,help)
  if(place==='rack')return card('place','rack',active(job)?'工作中不能换线路。右上角可以调声音。':
    '这里选整个会话的线路，子任务跟随米卡。点右上角校准能调声音。',desk,room,help)
  if(place==='desk'&&job.status==='idle')return card('place','desk',job.source==='rehearsal'?
    '点左边带 ↻ 的标签能换演练。选好后点「交给米卡」。':'可以改写委托。先看看雾港样例，再交给米卡。发送前还能取消。',['sample','看样例'],room,help)
  if(place==='halo'&&job.status==='idle')return card('place','halo','每盏工位灯只代表一个子任务。点名字就能去看它。我跟着米卡，不占位。',desk,room,help)
  if(place==='sky'||place==='duo'||place==='body'||place==='port'||place==='starboard')return card('place','home',
    place==='body'?'点编号换米卡的机体，试试打招呼。':'想回去时按 Esc，或点「回全景」。需要我时按 H。',room,desk,help)
}
export function guidance(job,{lost=false,more=false,manual=false,place='room',slow=false}={}){
  if(lost)return card('lost','home','和工作室断开了。正在重连，暂时无法确认进度。',room)
  if(job.status==='permission')return card('ask','halo',job.source==='rehearsal'?'先到投影台确认演练。这里不会调用模型。':'米卡在等你确认发送范围。跟我去中央台。',hall)
  if(job.status==='approval')return card('ask','halo','米卡想'+(job.gate?.kind==='Write'?'写入':'修改')+' signal.js。到台前看看差异，再决定。',['halo','核对改动'])
  if(job.status==='question')return card('ask','halo','米卡有个问题，需要你来选。',['halo','去回答'])
  if(job.status==='stopping')return card('wait','home','已发出停止请求，等会话退出。',hall)
  if(more)return card('help','home','我来带路。到设备旁再按 H，我会告诉你它在做什么。',desk,['halo','看工位'],['rack','调线路'],['forge','看装配线'],room)
  if(manual){
    const focus=explainPlace(job,place)
    if(focus)return focus
  }
  const test=job.project?.test
  if(active(job)){
    const running=job.children.filter(c=>c.status==='running')
    const seat=stationFor(running.find(c=>c.role)?.role)
    const current=job.calls.findLast(c=>c.status==='running'&&c.kind!=='Agent')
    const what=current?((stationFor(current.actor)?.label||(current.actor==='Mica'?'米卡':'子任务'))+'正在'+(labels[current.kind]||'操作')+'。'):''
    const failed=job.children.findLast(c=>c.status==='failed')
    if(failed&&!current&&!running.length)return card('trouble','home',(stationFor(failed.role)?.label||'一个子任务')+'没能完成，米卡这轮还在进行。',record,hall)
    if(slow&&!manual)return card('slow','home','还没收到新回报。可以去看记录，或到投影台停止本轮。',record,hall)
    if(seat)return card('work',manual?seat.shot:'home',what+'米卡派出的子任务有 '+running.length+' 个在工作。',[seat.shot,'去找'+seat.label],['halo','看分工'],record)
    if(test&&!test.ok&&!current)return card('work','run',firstMiss(test)+'米卡这轮还没结束。',tests,record,hall)
    return card('work','home',what||(running.length?'另有 '+running.length+' 个子任务在线。':'在等米卡回报。想停止本轮，去投影台。'),['halo','查看进度'],record,help)
  }
  if(job.status==='failed'){
    if(job.project?.error)return card('error','desk','这个副本无法核对。去米卡桌边点「新会话」，换份样例。',desk,record)
    if(test&&!test.ok)return card('error','run','信标还没通过试机。'+firstMiss(test),['tests','看故障'],['desk','调整委托'],['run','去试机台'])
    return card('error','halo','这轮没能完成。先到中央台查原因。',hall,record,['rack','检查线路'])
  }
  if(job.status==='cancelled')return card('rest','home',job.started?'停止了。已经发生的操作可在记录里核对。':'没发出去。你的委托还在桌上。',desk,...(job.turn?[record]:[]))
  if(job.status==='complete'){
    const denied=job.calls.some(c=>['Edit','Write'].includes(c.kind)&&c.status==='denied')
    const changed=job.calls.some(c=>['Edit','Write'].includes(c.kind)&&c.status==='done')
    const words=changed&&test?.ok?'信标通过试机了。来看看变了哪一拍。':
      denied&&!changed?'写入已拒绝。来核对文件和米卡的回报。':test&&!test.ok?'米卡回来了。'+firstMiss(test):'米卡带回了结果。下一轮还能接着聊。'
    return card(test&&!test.ok?'notice':'delivery','report',words,results,...(test?.actual?.length?[['screen','看信标']]:[]),next)
  }
  return card('hello','desk','我是皮普。点电脑找米卡写委托，按 H 随时叫我。',['desk','写委托'],help)
}
