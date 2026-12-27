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

test('工程卡匣只在支持接入的 Claude 线路显示，试用和选择分开',()=>{
  assert.match(desk(base),/data-op="mount"/)
  assert.match(desk(base,{mode:'mount'}),/试用工程.*选择文件夹/)
  for(const state of [{...base,canMount:false},{...base,replay:true},{...base,config:{backend:'archive'},source:'rehearsal'}]){
    assert.doesNotMatch(desk(state,{mode:'mount'}),/data-op="(folder|mount|demo)"/)
  }
  assert.doesNotMatch(desk({...base,mounting:true}),/data-op="(start|folder|demo)"/)
})

test('试机、发送、交付三个投影决策的范围和指引互不混淆',()=>{
  for(const [kind,submit,words] of [
    ['send','允许本轮',/核对隐私/],['Check','运行试机',/日志给米卡修复一次/],['Apply','确认写回',/新增或覆盖/]
  ]){
    const state={...done,status:kind==='send'?'permission':'approval',gate:{kind,id:'r',repair:true,budget:'0.60',detail:hostile}}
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
