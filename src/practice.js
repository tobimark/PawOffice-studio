// An explicit, local rehearsal. It never has a host, gateway, or filesystem.
// The projected snapshot and approval queue are the same ones the live room uses.
import {seed,fixed,readme,testSignal,describeFile} from './beacon.js'

export const exercises=[
  ['repair','修复信标','雾港信标每轮应闪「短、短、长」再熄灭两拍。请检查 signal.js，修复提前重启的问题，验证修改并解释原因。'],
  ['question','米卡追问','检查信标的循环。修改前先问我，是只查原因还是一起修好。'],
  ['fault','试机失败','演练一次没有修好的信标，检查失败后回到米卡的桌上重试。'],
  ['burst','并行查阅','让六个工位分批查阅信标资料、复核周期与边界，再由米卡申请修复并试机。']
]
export function practice(clock=globalThis){
  let code=seed,test=null,turn=0
  const inspect=()=>({id:'DEMO',files:[describeFile('signal.js',seed,code),describeFile('README.md',readme,readme)],test,error:''})
  return {session:'DEMO',inspect,get resumable(){return turn>0},close(){},
    async turn({scenario,signal,report,ask}){
      turn++
      const calls=[],children=[]
      const update=(status='working')=>report({status,calls,children})
      function pause(ms){
        signal.throwIfAborted()
        return new Promise((ok,fail)=>{
          const timer=clock.setTimeout(()=>{signal.removeEventListener('abort',cancel);ok()},ms)
          function cancel(){clock.clearTimeout(timer);fail(signal.reason)}
          signal.addEventListener('abort',cancel,{once:true})
        })
      }
      const make=(kind,label,actor='Mica',status='running')=>{
        const call={id:'D'+turn+'-'+(calls.length+1),kind,label,actor,status,origin:'demo'}
        calls.push(call)
        return call
      }
      const start=(role,description)=>{
        const dispatch=make('Agent',description)
        const child={id:dispatch.id,role,description,note:'',status:'running'}
        children.push(child)
        return note=>{dispatch.status=child.status='done';child.note=note}
      }
      await pause(900)
      const search=make('Glob','*.js')
      update()
      await pause(1120)
      search.status='done'
      const scout=start('Wisp','查找信标的循环周期')
      const review=start('Kite','核对两轮节拍')
      update()
      await pause(740)
      const read=make('Read','README.md','Kite')
      const grep=make('Grep','tick','Wisp')
      let plan,build,patch,boundary
      if(scenario==='burst'){
        plan=start('Rover','梳理信标每轮的先后次序')
        build=start('Forge','核对亮度表的八个位置')
      }
      update()
      await pause(1680)
      read.status=grep.status='done'
      if(scenario==='burst'){
        patch=start('Relay','检查下标与取模表达式')
        boundary=start('Skiff','查验两轮之间的边界')
        update()
        await pause(1800)
        plan('每轮为短、短、长，再熄灭两拍。')
        build('亮度表共八项。')
        for(let burst=0;burst<5;burst++){
          for(let i=0;i<10;i++)make(i%2?'Read':'Grep',i%2?'signal.js':'cycle',i%2?'Wisp':'Kite','done')
          update()
          await pause(240)
        }
      }
      patch?.(code===fixed?'已使用亮度表长度。':'下标应按亮度表长度循环。')
      scout(code===fixed?'已随数组长度循环。':'周期与亮度表长度不同。')
      const direct=make('Read','signal.js')
      update()
      await pause(1190)
      direct.status='done'
      review('每轮应有八拍。')
      test=testSignal(code)
      boundary?.(test.ok?'两轮节拍一致。':'边界处提前重启。')
      make('Test','signal.js','Mica',test.ok?'done':'failed')
      report({status:'merging',children,calls,project:inspect()})
      await pause(1340)
      if(scenario==='question'){
        const question=make('AskUserQuestion','处理方式','Mica','pending')
        update()
        const choice=await ask({kind:question.kind,actor:'Mica',call:question.id,questions:[{
          question:code===fixed?'信标通过了复测。要看哪部分？':'要一起修复信标吗？',multiSelect:false,options:code===fixed?[
            {label:'核对规则',description:'查看亮灯顺序。'},
            {label:'只看结果',description:'查看复测通过数。'}
          ]:[
            {label:'修复并验证',description:'稍后还会请你确认具体修改。'},
            {label:'只查原因',description:'保持原文件。'}
          ]}]})
        signal.throwIfAborted()
        question.status=choice.allow?'done':'denied'
        update()
        if(code===fixed)return {summary:choice.allow&&choice.answers[0][0]==='核对规则'?
          '短闪两次、长亮两拍，熄灭两拍。信标与规则一致。':'复测通过 4 / 4。文件保持不变。'}
        if(!choice.allow||choice.answers[0][0]!=='修复并验证')return {summary:'演练保留原样。亮度表有八拍，程序却每'+(code===seed?'七':'六')+'拍重启。'}
        await pause(880)
      }
      const next=scenario==='fault'?seed.replace('tick % 7','tick % 6'):fixed
        if(code===next)return {summary:test.ok?'演练副本已修好，本轮复测通过，没有继续修改。':'仍是六拍，信标复测失败。请换到修复演练。',reason:test.ok?'':'当前文件没有通过本地验证，请看试机记录。',issue:test.ok?'':'verification'}
      const edit=make('Edit','signal.js','Mica','pending')
      update()
      const answer=await ask({kind:'Edit',call:edit.id,actor:'Mica',file:'signal.js',preview:describeFile('signal.js',code,next)})
      signal.throwIfAborted()
      edit.status=answer.allow?'running':'denied'
      update()
      if(!answer.allow)return {summary:'演练已结束。你拒绝了修改，文件内容保持不变。'}
      await pause(950)
      code=next
      test=null
      edit.status='done'
      const check=make('Test','signal.js')
      report({calls,project:inspect()})
      await pause(1720)
      test=testSignal(code)
      check.status=test.ok?'done':'failed'
      report({status:'merging',calls,project:inspect()})
      await pause(1490)
      return {summary:test.ok?'演练中已改用亮度表长度取模。两次短闪、一次长闪，末尾两拍熄灭，第二轮重新对齐。':'演练中的修改让周期变为六拍，尾部没有留够熄灭时间。可换到修复演练继续。'}
    }}
}
