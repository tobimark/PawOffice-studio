// Development adapter. Drive a real Claude CLI through the local Messages
// fixture only. Its response is scripted, even when files were really edited.
import {setTimeout as delay} from 'node:timers/promises'
import {fixed} from '../../src/beacon.js'
import {call,cliPath,fixture,reply,sandbox} from './fixture.mjs'

export async function signalFixture({
  lab=sandbox(), workers=['scout','reviewer'], ask=false, delayMs=0,
  background=false, write=false, testTool=false, retryOnce=false, implicit=false
}={}){
  if(!Array.isArray(workers)||!workers.every(w=>['scout','reviewer'].includes(w))||
     new Set(workers).size!==workers.length)throw Error('Use distinct lab workers scout/reviewer')
  const bin=cliPath()
  const script=[
    [call('find','Glob',{pattern:'*.js'})],
    [call('file','Read',{file_path:'signal.js'})]
  ]
  if(workers.length)script.push(workers.map(name=>call(name,'Agent',{
    subagent_type:name, description:name==='scout'?'查找周期的定义':'复核灯塔节拍',
    prompt:'PAW-LAB/'+name+' 只读检查 signal.js 的周期与数组长度是否相符。',
    ...(implicit?{}:{run_in_background:background})
  })))
  if(ask)script.push([call('ask','AskUserQuestion',{questions:[{
    question:'如何修复灯塔周期？',header:'修复方式',multiSelect:false,
    options:[{label:'按数组长度取模',description:'随亮度表长度变化'},{label:'保留原样',description:'仅报告原因，无需修改'}]
  }]})])
  script.push([write ? call('write','Write',{file_path:'signal.js',content:fixed}) :
    call('edit','Edit',{file_path:'signal.js',old_string:'tick % 7',new_string:'tick % cycle.length'})])
  if(testTool)script.push([call('test','mcp__harbor__test_signal',{})])
  let step=0
  const subSteps=new Map()
  const stub=await fixture(lab,async({body})=>{
    if(delayMs)await delay(delayMs)
    if(!body.tools?.length)return [reply('PawOffice Lab')]
    if(!body.tools.some(tool=>tool.name==='Edit')){
      const name=workers.find(w=>JSON.stringify(body.messages).includes('PAW-LAB/'+w))
      if(!name)return [reply('本地模型桩未识别此只读任务。')]
      const reads=subSteps.get(name)??0
      subSteps.set(name,reads+1)
      if(background)await delay(1800)
      if(!reads)return [name==='scout'
        ?call('search','Grep',{pattern:'tick',glob:'*.js',output_mode:'content'})
        :call('review','Read',{file_path:'signal.js'})]
      return [reply('本地模型桩 · 亮度表共八拍，请核对取模周期。')]
    }
    const results=body.messages.flatMap(m=>Array.isArray(m.content)?m.content.filter(b=>b.type==='tool_result'):[])
    if(results.some(b=>b.is_error))return [reply('本地模型桩 · 观察到工具被拒绝或失败，停止后续请求。')]
    if(results.some(b=>b.tool_use_id==='toolu_lab_ask'&&JSON.stringify(b.content).includes('保留原样'))){
      return [reply('本地模型桩 · 按选择保留原样。')]
    }
    if(step<script.length)return script[step++]
    return [reply('本地模型桩 · 已提交周期调整请求，以工坊实际磁盘差异与测试为准。')]
  },{retryOnce})
  return {...stub,lab,bin,source:'cli-fixture'}
}
