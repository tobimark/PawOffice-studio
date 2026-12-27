import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,join} from 'node:path'
import {checkDelivery,describeChecks} from './delivery-check.mjs'

const cache=fileURLToPath(new URL('../.cache/',import.meta.url))
mkdirSync(cache,{recursive:true})
const root=mkdtempSync(join(cache,'checks-'))
function write(cwd,name,content){
  const path=join(cwd,name)
  mkdirSync(dirname(path),{recursive:true})
  writeFileSync(path,content)
}
function stage(entries){
  const cwd=mkdtempSync(join(root,'项目 a-'))
  for(const [name,content] of Object.entries(entries))write(cwd,name,content)
  return cwd
}

test('HTML 引用与 JS 静态依赖缺失时拒绝，修复后通过。静态检查不执行代码或 npm 脚本',async()=>{
  const cwd=stage({
    'package.json':'{"scripts":{"test":"exit 1"}}',
    'pages/index.html':'<!-- <script src="skip.js"></script> --><link rel=stylesheet href="/top.css?v=1"><script type=module src="../main.js"></script><script type="application/json">{"test":1}</script>',
    'main.js':"import {title} from './lib/screen.js'; throw Error('not a test')"
  })
  assert.match(describeChecks(cwd),/不执行工程代码/)
  const broken=await checkDelivery(cwd)
  assert.equal(broken.ok,false)
  assert.match(broken.log,/top.css/)
  assert.match(broken.log,/screen.js/)
  write(cwd,'lib/screen.ts','export const title:string = "项目"')
  write(cwd,'top.css','body{}')
  const fixed=await checkDelivery(cwd)
  assert.ok(fixed.ok,fixed.log)
  assert.match(fixed.log,/仅做静态检查/)
})
test('JS、内嵌脚本、JSON 错误分别报告。静态失败就不执行测试',async()=>{
  const cwd=stage({'index.html':'<script>const value=</script>','app.js':'let x=;','broken.json':'{x:1}','a.test.cjs':'process.exit(1)'})
  const run=await checkDelivery(cwd)
  assert.equal(run.ok,false)
  assert.equal(run.checks.filter(c=>!c.ok).length,3)
  for(const name of ['index.html','app.js','broken.json','没有执行 Node 测试'])assert.ok(run.log.includes(name),run.log)
  assert.equal((await checkDelivery(stage({'README.md':'项目说明'}))).ok,false)
})
test('独立运行 node:test，在当前副本内先复现真实断言失败，再验证修复',async()=>{
  const cwd=stage({
    'package.json':'{"type":"module"}','src/add.js':'export function add(a,b){return a-b}',
    'test/add.test.js':"import test from 'node:test';import assert from 'node:assert/strict';import {add} from '../src/add.js';test('add',()=>assert.equal(add(3,2),5))"
  })
  assert.match(describeChecks(cwd),/可信代码.*网络/)
  const broken=await checkDelivery(cwd)
  assert.equal(broken.ok,false)
  assert.doesNotMatch(broken.log,/D:\\|file:\/\/\/|workspace\/PawOffice/i)
  assert.match(broken.log,/ERR_ASSERTION|Expected values/)
  write(cwd,'src/add.js','export function add(a,b){return a+b}')
  const fixed=await checkDelivery(cwd)
  assert.ok(fixed.ok,fixed.log)
  assert.match(fixed.log,/1\/1 通过/)
})
test('受限测试不可读副本外、写入、创建子进程或继承用户环境',async()=>{
  write(root,'outside.txt','outside')
  const cwd=stage({
    'example.spec.cjs':[
      "const fs=require('node:fs'), assert=require('node:assert/strict');",
      "require('node:test')('restricted',()=>{",
      "assert.ok(!process.env.PATH&&!process.env.USERNAME&&!process.env.USERPROFILE);",
      "assert.throws(()=>fs.readFileSync('../outside.txt'),{code:'ERR_ACCESS_DENIED'});",
      "assert.throws(()=>fs.writeFileSync('created.txt',''),{code:'ERR_ACCESS_DENIED'});",
      "assert.throws(()=>require('node:child_process').spawnSync(process.execPath,['--version']),{code:'ERR_ACCESS_DENIED'});",
      "});"
    ].join('\n')
  })
  const result=await checkDelivery(cwd)
  assert.ok(result.ok,result.log)
  assert.equal(existsSync(join(cwd,'created.txt')),false)
})
test('零断言成功记录、输出超限与中途取消不会误报通过',async()=>{
  const cwd=stage({'test.mjs':'process.exit(0)'})
  assert.equal((await checkDelivery(cwd)).ok,false)
  write(cwd,'test.mjs',"console.log('x'.repeat(70000))")
  const saturated=await checkDelivery(cwd)
  assert.equal(saturated.ok,false)
  assert.ok(saturated.log.length<=4000)
  assert.match(saturated.log,/64 KiB/)
  write(cwd,'test.mjs','setInterval(()=>{},1000)')
  const controller=new AbortController()
  const task=checkDelivery(cwd,{signal:controller.signal})
  setTimeout(()=>controller.abort(),80)
  await assert.rejects(task,{name:'AbortError'})
})
