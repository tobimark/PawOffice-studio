import {test} from 'node:test'
import assert from 'node:assert/strict'
import {codeDesk,codeHalo,readout} from './terminal.js'
import {guidance,cueFor,workLink,pointAt} from './directions.js'

const base={canMount:true,source:'claude',config:{backend:'claude',model:'selected'},status:'idle',children:[],history:[],calls:[]}
const hostile='<img src=x onerror="alert(1)">'
const delivery={name:hostile,location:hostile,example:'请实现计时器。',reveal:true}
const files=[{name:hostile,changed:true,created:true,after:hostile,hash:'f'}]
const project={hash:'a',files,test:{passed:1,total:1,ok:true,hash:'a',checks:[{name:'JS / TS 语法与引用 × 1',ok:true}],log:hostile}}
const done={...base,id:'a',delivery,project,brief:hostile,started:true,turn:1,status:'complete',summary:'请另外运行测试。'}
const desk=(s,ui={})=>codeDesk(s,ui,true)
const halo=s=>codeHalo(s,{},true)

test('写入单只显示当前版本的检查，插入行不误标相邻行',()=>{
  const gate={kind:'Apply',id:'req"1'}
  const file={changed:true,name:hostile,before:'a\nb',after:'a\n'+hostile+'\nb'}
  const state={...done,status:'approval',gate,project:{...project,files:[file]}}
  const card=halo(state)
  assert.match(card,/data-request="req&quot;1"/)
  assert.match(card,/仅静态通过 1\/1/)
  assert.match(card,/data-op="diff".*data-op="tests"/)
  assert.match(card,/class="plus">\+  &lt;img/)
  assert.doesNotMatch(card,/<img|class="minus"/)
  assert.match(halo({...state,project:{...state.project,hash:'new'}}),/当前版本未检查/)
})

test('工程卡匣只在支持接入的 Claude 线路显示，试用和选择分开',()=>{
  assert.match(desk(base),/data-op="mount"/)
  assert.match(desk(base,{mode:'mount'}),/试用工程.*选择文件夹.*开始教学/)
  for(const state of [{...base,canMount:false},{...base,replay:true},{...base,config:{backend:'archive'},source:'rehearsal'}]){
    assert.doesNotMatch(desk(state,{mode:'mount'}),/data-op="(folder|mount|demo|lesson|preview)"/)
  }
  assert.doesNotMatch(desk({...base,mounting:true}),/data-op="(start|folder|demo)"/)
})

test('试机、发送、预览、交付四个投影决策的范围和指引互不混淆',()=>{
  for(const [kind,submit,words] of [
    ['send','允许本轮',/核对隐私/],['Check','运行试机',/日志给米卡修复一次/],
    ['Preview','运行预览',/可信内容.*不计入试机.*不写回/],['Apply','确认写入',/新增 1 个文件/]
  ]){
    const state={...done,status:kind==='send'?'permission':'approval',gate:{kind,id:'r',repair:true,budget:'0.60',detail:hostile,name:hostile}}
    assert.match(halo(state),/data-request="r"/)
    assert(halo(state).includes(submit))
    assert.match(halo(state),words)
    assert.doesNotMatch(desk(state),/data-op="(approve|deliver)"/)
    assert.doesNotMatch(readout(state,'results'),/<img/)
    const card=guidance(state,{manual:true,place:'halo'})
    assert.equal(card.target,'halo')
    assert.equal(workLink(state)[0],'halo')
    for(const text of [halo(state),desk(state),card.text,pointAt(state,'halo'),cueFor(state,'ask')[1]]){
      assert.doesNotMatch(text,/signal\.js|信标|样例|<img/)
    }
  }
})

test('教学只在确认复现两项失败后引导修复，显示检查项和测试用例的区别',()=>{
  const cases={total:4,passed:2,failed:2,failures:['最后两秒逐秒递减','暂停后可以继续']}
  const check={name:'node:test · clock.test.cjs',ok:false,cases}
  const test={hash:'a',ok:false,total:4,passed:3,checks:[check],log:'2/4 通过'}
  const lesson={...base,turn:0,source:'lesson',delivery:{...delivery,lesson:true,demo:true},status:'failed',
    manualTest:true,issue:'verification',project:{hash:'a',files:[{name:'index.html'}],test}}
  assert.match(desk(lesson),/复现了两处故障.*试机记录.*送到投影台/)
  assert.match(halo(lesson),/4 项测试中有 2 项失败.*回桌修复/)
  assert.match(readout(lesson,'results'),/工坊检查 3 \/ 4 项通过/)
  assert.match(readout(lesson,'tests'),/2\/4 用例通过.*最后两秒.*暂停后/)
  assert.match(cueFor(lesson,'error')[1],/两处故障/)
  assert.match(guidance(lesson,{manual:true,place:'halo'}).text,/回桌修复/)
  const retry={...lesson,project:{...lesson.project,test:{...test,checks:[]}}}
  assert.doesNotMatch(desk(retry)+halo(retry),/送到投影台|回桌修复|复现了两处故障/)
  assert.match(desk(retry),/尚未复现故障.*单独试机/)
  const gate={...lesson,status:'permission',gate:{kind:'send',id:'r'},manualTest:false}
  assert.match(halo(gate),/装入教学修复.*不调用模型/)
  assert.doesNotMatch(halo(gate)+desk(gate)+pointAt(gate,'halo'),/Claude Code|确认发送|待发第|可能计费/)
})

test('本机可随时独立试机，不把草稿当成已发委托，保留失败日志入口',()=>{
  const draft='先别发给模型。'
  const first={...done,turn:0,started:false,status:'idle',brief:'',summary:'',project:{...project,test:null}}
  assert.match(desk(first,{draft}),/先别发给模型.*data-op="verify"/)
  const gate={...first,status:'approval',manualTest:true,gate:{id:'test',kind:'Check',manual:true,repair:false,detail:'Node 测试，网络未隔离。'}}
  assert.match(halo(gate),/单独试机.*不调用模型.*网络未隔离.*取消.*运行试机/)
  assert.doesNotMatch(halo(gate),/修复一次|CLI|Claude Code/)
  assert.doesNotMatch(readout(gate,'results'),/<img|委托原件/)
  const complete={...done,manualTest:true}
  assert.match(desk(complete),/回草稿.*交付原件/)
  assert.doesNotMatch(readout(complete,'results'),/米卡的答复|请另外运行测试/)
  assert.match(readout(complete,'results'),/未调用模型/)
  const failed={...complete,status:'failed',reason:'试机没有通过',project:{...project,test:{...project.test,ok:false}}}
  assert.match(desk(failed,{draft}),/先别发给模型.*试机记录.*单独试机/)
  assert.match(halo(failed),/试机记录/)
  const error={...complete,mountError:'写回失败'}
  for(const html of [desk(error),halo(error),readout(error,'results')]){
    assert.match(html,/写回失败/)
    assert.doesNotMatch(html,/已交付原件|原件已更新/)
  }
})

test('只凭同版本试机与副本差异提供交付入口，区分模型原文、静态检查和 Node 测试',()=>{
  assert.match(desk(done),/data-op="deliver"/)
  assert.match(desk(done),/仅静态检查通过/)
  assert.match(readout(done,'results'),/工坊复验.*未运行 Node 测试.*米卡的答复原文.*请另外运行测试/)
  for(const key of ['results','diff','tests','sample'])assert.doesNotMatch(readout(done,key),/<img|信标/)
  const test={...project.test,checks:[{name:'node:test · clock.test.js',ok:true}]}
  assert.match(desk({...done,project:{...project,test}}),/Node 测试通过/)
  for(const t of [null,{...test,hash:'b'},{...test,ok:false}]){
    assert.doesNotMatch(desk({...done,project:{...project,test:t}}),/data-op="deliver"/)
  }
  const applied={...done,delivery:{...delivery,demo:true,backup:'backup'},project:{...project,files:[],applied:true}}
  assert.match(desk(applied),/已交付原件.*index.html.*打开目录/)
  assert.doesNotMatch(desk(applied),/data-op="deliver"/)
  assert.match(readout(applied,'results'),/上次备份.*backup/)
})
