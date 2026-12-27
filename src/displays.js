import {shellNames} from './shells.js'
import {active,busy,names,seats,steps,needsDecision} from './roles.js'
const clean=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const gap='<span class="spacer"></span>'
const b=(id,label,style='',disabled=false)=>'<button data-op="'+id+'" class="'+style+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
const btn=(id,label,disabled=false)=>b(id,label,'primary',disabled)
const section=(top,body,bottom)=>'<main><div class="top">'+top+'</div><div class="content">'+body+'</div><div class="controls">'+bottom+'</div></main>'
const paw='<svg viewBox="0 0 24 24"><use href="#paw"/></svg>'
const trace='<svg viewBox="0 0 96 32" fill="none"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M1 16h15v-4h3v8h3v-4h8v-8h4v16h4v-8h6V2h5v28h4V16h5v-6h3v12h4v-6h7v-4h3v8h3v-4h17"/></svg>'
const title=s=>'<div class="title">'+s+'</div>'
const hint=s=>'<div class="hint">'+s+'</div>'
const name=backend=>backend==='archive'?'本地演练':'Claude Code'
const back=b('back','‹ 全景')
const picture='<canvas width="192" height="192" aria-label="灯阵预览"></canvas>'
const audio=['静音','仅操作提示','完整']
export {clean,gap,b,btn,section,paw,trace,title,hint,back}
export function bodyView(ui,locked=false){
  if(locked)return section('<strong>07</strong>　米卡　/　机体',title('米卡在工作中')+hint('本轮结束后可以再换机体。'),back+gap+btn('halo','去投影台 ↗'))
  const buttons=shellNames.map((name,i)=>b('shell'+i,name,ui.shell===i?'primary':'')).join('')
  return section('<strong>07</strong>　米卡　/　机体'+gap+b('desk','回主桌 ↗'),
    '<div class="shells">'+buttons+'</div>',back+gap+(ui.shell===4?b('inspect',ui.inspect?'收镜':'验片'):'')+btn('wave','打招呼'))
}
export function deskView(s,ui,close){
  const archive=s.config.backend==='archive'
  if(!close)return '<div class="dark">'+paw+'<b>'+(busy(s)?names[s.status]:'<span data-standby>米卡　/　07</span>')+'<span class="blink">▌</span></b></div>'
  const head='<strong>07</strong> 米卡 · '+name(s.config.backend)+gap+b('halo','投影 ↗')+b('rack','线路 ↗')
  if(busy(s))return section(head,title(names[s.status])+hint(clean(s.brief))+
    hint(needsDecision(s)?'在中央投影台确认，离开这里不会自动授权。':'在投影台查看任务和每位成员的进度。'),back+gap+btn('halo','去投影台'))
  const model=s.config.model||s.defaultModel||'本机默认'
  const text='<div class="keyrow">'+b('team',ui.full?'全组 · 六席 ↻':'双人 · 编辑与复核 ↻','ink')+'<small class="hint tap">'+(archive?'本地灯谱　/　不联网':clean(model.split('/').at(-1)))+'</small></div>'+
    '<textarea id="brief" spellcheck="false" maxlength="120" aria-label="给米卡的委托" placeholder="为 6×6 灯阵写一段动画…">'+clean(ui.draft)+'</textarea>'+
    hint('6 × 6 灯阵　/　2–6 帧　/　到中央投影台确认后开始')
  return section(head,text,back+b('body','换机体')+(OFFLINE?b('code','信标'):'')+gap+(s.open?b('new','新会话'):b('example','换个灵感'))+btn('start','交给米卡 ↵'))
}
function roster(s){
  const rows=seats.map((seat,i)=>{
    const child=s.children.find(c=>c.role===seat.id)
    const cap=child?steps[child.status]:busy(s)&&(s.full||['Relay','Kite'].includes(seat.id))?'等待中':'待命'
    const line=child?.note||(child?.status==='running'?seat.duty+'中':seat.job)
    return b('seat'+i,'<i>0'+(i+1)+'</i><strong>'+seat.label+'</strong><em>'+cap+'</em><small>'+clean(line)+'</small>', 'seat '+(child?.status??''))
  })
  return '<div class="grid">'+rows.join('')+'</div>'
}
export function haloView(s,ui,close){
  if(!close)return ''
  const archive=s.config.backend==='archive'
  const head='<strong>◈ &nbsp; 07</strong>　'+(archive?'本地演练':'Claude Code')+gap+(s.session?'米卡 · '+clean(s.session):'中央投影台')
  const pane=(body,ops)=>section(head,body,back+gap+ops)
  const log=b('ledger','看分工')
  const deny=b('discard','拒绝')
  if(ui.confirm){
    const c=ui.confirm
    const copy=c==='cancel'?'撤回正在执行的任务？':c==='configure'?'更换线路并结束会话？':'另开一次会话？'
    return pane(title(copy)+hint('当前会话将结束，已采用的灯阵会保留。'),b('no','返回')+btn('yes','确认'))
  }
  if(ui.detail!=null){
    const seat=seats[ui.detail],child=s.children.find(c=>c.role===seat.id)
    return pane(title(seat.label+'　/　'+seat.duty)+hint(child?'任务 '+clean(child.task??child.id)+'　'+steps[child.status]+(child.ms!=null?'　'+(child.ms/1000).toFixed(2)+' s':''):'工位待命')+
      '<div class="copy">'+clean(child?.note||seat.line)+'</div>',b('ledger','‹ 分工')+btn('visit','去'+seat.job+' ↗'))
  }
  if(ui.ledger||active(s)||s.status==='idle'){
    return pane('<div class="keyrow ink"><b>'+(s.status==='idle'?'六个工位 · 主理人米卡':names[s.status])+'</b><small>'+s.children.filter(c=>c.status==='done').length+' / '+(s.full?6:2)+'</small></div>'+roster(s),
      active(s)?b('cancel','撤回')+btn('back','看工位 ↗'):s.status==='idle'?b('visits','跟拍串门　J')+btn('desk','去写委托 ↗'):btn('main','返回'+(needsDecision(s)?'确认':'结果')))
  }
  if(s.status==='permission'){
    const model=s.config.model||s.defaultModel||'本机默认'
    const line=archive?'本地演练 · 无模型调用，无文件写入':'发给 '+clean(model)
    const prev=s.published?'《'+clean(s.published.title)+'》':'空'
    return pane(title(archive?'开始本地演练？':'允许米卡执行这次委托？')+
      '<div class="brief">'+clean(s.brief)+'</div>'+hint(line)+
      hint((s.full?'6 个':'2 个')+'子任务'+(archive?'　/　采用结果只存在内存中':'　/　发送委托与旧灯阵 '+prev+'，可能计费'))+
      (archive?'':hint('仅本轮。写入 lights.json 前会再次征求同意。')),log+deny+btn('approve',archive?'开始演练':'允许一次'))
  }
  if(s.status==='approved'||s.status==='review'){
    const check=s.status==='review',d=s.design||s.published
    return pane('<div class="art">'+picture+'<div>'+title(clean(d.title))+
      hint(d.frames.length+' 帧 · '+(d.frames.length*.4).toFixed(1)+' 秒循环')+
      '<p>'+clean(s.reason)+'</p></div></div>'+
      hint(archive?(check?'演练 · 仅在内存预览，不写文件。':'演练已采用 · 内存预览'):(check?(s.published?'替换《'+clean(s.published.title)+'》 → ':'新建 '):'已写入 ')+'.local/lights.json　#'+clean(s.stamp)),
      check?log+deny+btn('approve',archive?'采用演练':'允许写入'):log+b('desk','再写一轮')+btn('screen','看左墙 ↗'))
  }
  return pane(title(names[s.status])+'<div class="copy">'+clean(s.reason)+'</div>',log+btn('desk','回主桌'))
}
export function rackView(s,ui,close){
  if(!close)return '<div class="dark">'+trace+'<b>LINK　/　'+(s.config.backend==='archive'?'DEMO':'01')+'</b></div>'
  const p=ui.patch,mode=ui.mode,code=s.kind==='code'
  const locked=busy(s)
  const dirty=p.backend!==s.config.backend||p.model!==s.config.model
  const local=p.backend==='archive'
  const top='<strong>LINK / 09</strong>　'+(code&&['mix','cal'].includes(mode)?'声场与显示':'会话线路')+gap+
    (code&&(['cal','mix'].includes(mode)||ui.confirm)?'':b('cal','校准'))
  const base=b('back','‹ 全景')
  const pane=(body,buttons)=>section(top,body,base+gap+buttons)
  const model=p.model||s.defaultModel||'本机默认'
  const online=s.source==='controller'?'控制器测试':s.source==='fixture'?'模型桩 · 真 CLI':'Claude Code'
  const host=s.replay?'只读回放':local?'本地演练':online
  if(code&&ui.confirm==='configure')return pane(title('切换线路并结束会话？')+
    '<div class="copy">'+host+(local?'':'　/　'+clean(model))+'</div>'+
    hint(s.delivery?'将退出工程并清空工程草稿。未交付的改动不会写回，请先核对。':'换线后从初始样例开始，桌上的草稿会保留。')+
    hint(s.source==='rehearsal'?'当前演练副本会随会话结束。':s.source==='controller'?'仅内存测试，未写入磁盘。':'当前记录将清空，已落盘的文件仍保留在本机。'),
    btn('yes','确认换线')+b('no','保留会话'))
  if(mode==='mix')return pane(b('tune','♫　'+ui.song+'　↻','row')+
    Object.entries({music:'配乐',port:'环境',cast:'角色'}).map(([k,label])=>{
      const v=ui.mix[k]
      return b('level-'+k,'<b>'+label+'</b><span>'+('▰ '.repeat(v/25))+('▱ '.repeat(4-v/25))+'</span><i>'+(v?v+'%':'关')+'</i>','row')
    }).join('')+hint(ui.audio===2?'点按调一档，满格再按关闭。操作提示独立保留。':'当前'+audio[ui.audio]+'，回校准把声场调到「完整」。'),b('cal','返回校准'))
  if(mode==='cal')return pane(title('监视器校准')+
    b('pixel','像素倍率　'+(ui.pixel===1?'原画':ui.pixel+'×'),'row')+
    '<div class="keyrow">'+b('mute','声场　'+audio[ui.audio],'row')+b('mix','调音　›','row')+'</div>'+
    (s.kind==='code'?b('quiet','皮普　'+(ui.quiet?'只提醒要事':'常规提示')+'　/　H 随时呼叫','row'):'')+
    b('bars','左墙信号　待机 / 彩条 / 节目','row'),b('main','返回线路'))
  if(s.delivery?.lesson)return pane(title('本机教学')+hint('只使用预设修复和本机测试，不连接模型。请先在笔记本退出教学，再切换线路。'),btn('desk','回笔记本 ↗'))
  if(mode==='model'&&!local)return pane('<div class="keyrow"><b>选择模型</b><input type="search" aria-label="搜索模型" placeholder="检索型号" id="filter"></div><div class="choices"></div>',b('main','返回')+b('prev','◀')+'<span id="count"></span>'+b('next','▶'))
  if(OFFLINE&&mode==='host')return pane(title('本地演练')+hint('离线页只在内存中运行。启动本机服务可连接 Claude Code。'),b('main','返回'))
  if(code&&mode==='model'&&local)return pane(title('本地预设')+hint('演练按预设运行，不调用模型。')+
    hint(OFFLINE?'用 Start-Workshop.cmd 启动本机服务后，回到机架选模型。':'先在「后端」选择 Claude Code，再选择模型。'),b('main','返回'))
  if(mode==='host')return pane(title('选择线路')+b('claude','<b>01</b><span>'+online+' · 主会话</span>','row')+
    b('archive','<b>02</b><span>本地演练 · 无费用</span>','row')+hint('每个会话只使用一条线路。演练按预设分工。'),b('main','返回'))
  if(code){
    const info=s.replay?'回放只读':locked?'本轮结束后可换线':dirty?'待接通 · 新会话':ui.connected?'已接通':s.open?'已接通 · 第 '+s.turn+' 轮':'当前线路'
    const row=(id,label,value,disabled)=>b(id,'<b>'+label+'</b><span>'+clean(value)+'</span><i>'+(disabled?'—':'›')+'</i>','row',disabled)
    const body='<div class="line-status" data-patch="'+(dirty?'waiting':'linked')+'">'+info+'</div>'+
      row('host','后端',host,locked||s.replay)+row('model','模型',local?'本地预设':model,locked||local||s.replay)+
      hint(s.replay?'回放不会连接模型。':local?'预设演练 · 无模型调用':p.model?'手选型号 · 子任务继承':'本机默认 · 子任务继承')
    return pane(body,dirty?b('reset','还原')+btn('configure','接通 ↵',locked):
      btn('desk',ui.fromDesk?'回笔记本 ↗':'去笔记本 ↗'))
  }
  const info=locked?'请先结束本轮委托，再修改线路。':dirty?'待接通 · 切换后从新会话开始。':ui.connected?'已接通 · 可以回到主桌开始委托。':s.open?'会话 '+s.session+'　/　'+s.turn+' 轮':'下一次委托将使用此线路。'
  const body=b('host','<b>后端</b><span>'+name(p.backend)+'</span> ›','row',locked)+b('model','<b>模型</b><span class="tap">'+(local?'本地预设':clean(model))+'</span> ›','row',locked||local)+
    hint(local?'本地模拟　/　不联网':p.model?'已手选型号　/　子代理继承':'随本机默认配置　/　子代理继承')+'<div class="signal"></div>'+hint(info)
  return pane(body,dirty?b('reset','还原')+btn('configure','接通 ↵',locked):b('desk','回主桌'))
}

export function listModels(rack,s,ui){
  const q=rack.querySelector('#filter').value.toLowerCase()
  const items=['',...s.models].map((name,i)=>({name,i})).filter(v=>(v.name||'自动 · 本机默认').toLowerCase().includes(q))
  const pages=Math.max(1,Math.ceil(items.length/5))
  ui.index=Math.max(0,Math.min(pages-1,ui.index))
  rack.querySelector('#count').textContent=(ui.index+1)+' / '+pages
  rack.querySelector('[data-op=prev]').disabled=!ui.index
  rack.querySelector('[data-op=next]').disabled=ui.index>=pages-1
  rack.querySelector('.choices').innerHTML=items.slice(ui.index*5,ui.index*5+5).map(({name,i})=>
    '<button data-op="choose'+i+'" aria-current="'+(name===ui.patch.model)+'">'+(name===ui.patch.model?'› ':'　')+clean(name||'自动 · 本机默认')+'</button>').join('')||'<span>无匹配型号</span>'
}
