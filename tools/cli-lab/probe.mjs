// Run sequentially. Every trial starts its own Claude process, configuration,
// project and loopback endpoint. No account or real model request is used.
import {exercise} from './session.mjs'

for(const [name,options] of [
  ['限定前台、编辑、测试与会话恢复',{implicit:true,forceForeground:true,testTool:true,resume:true}],
  ['默认后台、写入与测试',{implicit:true,write:true,testTool:true}],
  ['临时限流、重试与拒绝写入',{retryOnce:true,deny:true}],
  ['授权挂起时主动中断',{interrupt:true}],
  ['拒绝命令执行',{shell:true}]
]){
  console.log(name)
  await exercise(options)
}
