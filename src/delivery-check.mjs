// This verifier accepts only a staged project. The host owns consent and
// must bind it to the snapshot being checked. Node's permissions prevent
// mistakes in trusted tests; they are not an OS sandbox for hostile code.
import {spawn} from 'node:child_process'
import {posix,resolve} from 'node:path'
import {stripVTControlCharacters} from 'node:util'
import {parseSync} from 'rolldown/utils'
import {stagedText} from './delivery-files.mjs'
import {visible} from './observations.mjs'

const js=/\.[cm]?[jt]sx?$/i
const html=/\.html?$/i
export const isDeliveryTest=name=>/(?:^|[/._-])(?:test|spec)\.[cm]?js$|(?:^|\/)test-[^/]+\.[cm]?js$|(?:^|\/)test\/.*\.[cm]?js$/i.test(name)
function inventory(files){
  const paths=[...files.keys()].sort()
  return {scripts:paths.filter(n=>js.test(n)),pages:paths.filter(n=>html.test(n)),
    json:paths.filter(n=>/\.json$/i.test(n)),tests:paths.filter(isDeliveryTest)}
}
export function describeChecks(cwd){
  const {scripts,pages,json,tests}=inventory(stagedText(resolve(cwd)))
  const count=scripts.length+pages.length+json.length
  if(!count)return '未找到可检查的 JS、TS、HTML 或 JSON 文件。'
  return '静态检查 '+count+' 份文件。'+(tests.length
    ?'执行 '+tests.length+' 份 Node 测试。仅限可信代码，网络未隔离。'
    :'没有 Node 测试，不执行工程代码。')
}

// Only resolve references against names in the snapshot. No module loading,
// filesystem probes, network fetches or package scripts during this pass.
function reference(files,from,raw,errors,module=false){
  if(!raw||raw.startsWith('//')||/^[a-z][a-z+.-]*:/i.test(raw))return
  if(module&&!/^\.{1,2}\//.test(raw))return
  let ref
  try{ref=decodeURIComponent(raw.split(/[?#]/)[0])}catch{return errors.push(from+' · 引用地址有误')}
  if(!ref)return
  const name=ref.startsWith('/')?posix.normalize(ref).slice(1):posix.join(posix.dirname(from),ref)
  if(files.has(name))return
  const ext=posix.extname(name)
  if(module){
    // Text copies exclude binary assets. Allow typical TS/JSX source
    // substitutions and extensionless imports from bundled front ends.
    if(ext&&!js.test(ext)&&!/\.(?:s?css|less|json)$/i.test(ext))return
    if(!ext&&['.js','.mjs','.cjs','.jsx','.ts','.mts','.cts','.tsx','.json','.css'].some(suffix=>
      files.has(name+suffix)||files.has(name+'/index'+suffix)))return
    if(/\.[cm]?jsx?$/i.test(ext)&&['.ts','.tsx','.mts','.cts','.jsx'].some(suffix=>
      files.has(name.slice(0,-ext.length)+suffix)))return
  }
  errors.push(from+' · 副本中找不到 '+ref.slice(0,180))
}
function script(files,name,source,errors,inlineType){
  const parsed=parseSync(inlineType?'inline.js':name,source,{showSemanticErrors:true,
    ...(inlineType?{sourceType:inlineType}:{})})
  for(const problem of parsed.errors.slice(0,3)){
    const start=problem.labels[0]?.start??0
    errors.push(name+':'+source.slice(0,start).split('\n').length+' · '+problem.message)
  }
  const {staticImports,staticExports}=parsed.module
  for(const item of staticImports)reference(files,name,item.moduleRequest.value,errors,true)
  for(const group of staticExports)for(const item of group.entries)
    if(item.moduleRequest)reference(files,name,item.moduleRequest.value,errors,true)
}
// Literal HTML attributes only. Do not claim to render a browser, evaluate
// template bindings, or type-check a project based on these checks.
function page(files,name,source,errors){
  const elements=/<!--[\s\S]*?(?:-->|$)|<(script|link)\b[^<>]*>/gi
  for(let m;(m=elements.exec(source));){
    if(!m[1])continue
    const attrs=new Map()
    for(const a of m[0].matchAll(/\s([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))
      attrs.set(a[1].toLowerCase(),(a[2]??a[3]??a[4]).trim())
    if(m[1].toLowerCase()==='link'){
      if(/\b(?:stylesheet|modulepreload)\b/i.test(attrs.get('rel')||''))reference(files,name,attrs.get('href'),errors)
      continue
    }
    const end=/<\/script\s*>/gi
    end.lastIndex=elements.lastIndex
    const close=end.exec(source)
    if(!close){errors.push(name+' · script 标签未闭合');break}
    const body=source.slice(elements.lastIndex,close.index)
    elements.lastIndex=end.lastIndex
    const type=(attrs.get('type')||'').toLowerCase()
    if(type&&type!=='module'&&!/^(text|application)\/(java|ecma)script$/.test(type))continue
    if(attrs.has('src'))reference(files,name,attrs.get('src'),errors)
    else if(body.trim())script(files,name,body,errors,type==='module'?'module':'script')
  }
}
function sanitise(output,cwd){
  const clean=stripVTControlCharacters(output)
    .replaceAll(cwd,'.').replaceAll(cwd.replaceAll('\\','\\\\'),'.').replaceAll(cwd.replaceAll('\\','/'),'.')
    .replace(/(?:file:\/\/\/?|[a-z]:[\\/]|\/(?:Users|home|tmp|var|usr)\/)[^\n\r'")]+/gi,'[本机路径]')
  return visible(clean,1800)
}
function runTest(cwd,name,signal,timeout){
  // Run each node:test entry directly so the test runner never needs
  // --allow-child-process. No shell, no project-controlled flags or config.
  signal?.throwIfAborted()
  const args=['--permission','--allow-fs-read='+cwd,'--no-addons','--no-global-search-paths',
    '--max-old-space-size=128','--test-reporter=tap','--','./'+name]
  return new Promise(resolveTest=>{
    const env={NODE_ENV:'test',PATH:''}
    // On Windows libuv otherwise adds the user's profile and PATH back.
    if(process.platform==='win32')Object.assign(env,{SystemRoot:process.env.SystemRoot,
      HOMEDRIVE:'',HOMEPATH:'',LOGONSERVER:'',TEMP:'',USERDOMAIN:'',USERNAME:'',USERPROFILE:''})
    const child=spawn(process.execPath,args,{cwd,env,windowsHide:true,shell:false,stdio:['ignore','pipe','pipe']})
    const chunks=[]
    let stopped='',size=0
    function stop(message){
      if(stopped)return
      stopped=message
      child.kill('SIGKILL')
    }
    const abort=()=>stop('测试已取消')
    const timer=setTimeout(()=>stop('测试超时，进程已终止'),timeout)
    signal?.addEventListener('abort',abort,{once:true})
    for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{
      if(stopped)return
      if((size+=chunk.length)>65536)return stop('输出超过 64 KiB，测试已中断')
      chunks.push(chunk)
    })
    child.on('error',()=>stop('无法启动受限测试进程'))
    child.on('close',code=>{
      signal?.removeEventListener('abort',abort)
      clearTimeout(timer)
      if(stopped)return resolveTest({ok:false,detail:stopped})
      const output=Buffer.concat(chunks).toString('utf8')
      const tally=/# tests (\d+)\r?\n# suites \d+\r?\n# pass (\d+)\r?\n# fail (\d+)\r?\n# cancelled (\d+)\r?\n# skipped (\d+)\r?\n# todo (\d+)/.exec(output)
      const cases=tally&&{total:+tally[1],passed:+tally[2],failed:+tally[3],
        failures:[...output.matchAll(/^not ok \d+ - (.+)$/gm)].slice(0,6).map(m=>sanitise(m[1],cwd).slice(0,100))}
      if(code===0&&tally&&+tally[2]>0&&+tally[3]===0&&+tally[4]===0){
        return resolveTest({ok:true,cases,detail:tally[2]+'/'+tally[1]+' 通过'})
      }
      // A failed assertion and its location usually fit on the CRT.
      // Keep several of them before showing a long framework stack.
      const errors=output.split(/^not ok /m).slice(1,7).map(block=>
        block.split(/^  (?:stack:|\.\.\.)/m)[0]
          .replace(/^  (?:---|duration_ms:.*|type:.*|failureType:.*)\r?\n/gm,'')
          .trim().slice(0,520))
      const diagnosis=tally?tally[2]+'/'+tally[1]+' 通过\n':code===0?'没有可确认的 node:test 通过记录。\n':''
      resolveTest({ok:false,cases,detail:diagnosis+sanitise(errors.length?errors.join('\n'):output,cwd)})
    })
  })
}

export async function checkDelivery(cwd,{signal}={}){
  signal?.throwIfAborted()
  const checks=[],logs=[]
  const add=(name,ok,detail='',cases)=>{
    checks.push({name,ok,...(cases?{cases}:{})})
    logs.push((ok?'通过':'失败')+' · '+name+(detail?'\n'+detail:''))
  }
  try{
    cwd=resolve(cwd)
    if(cwd.includes('*'))throw Error()
    const files=stagedText(cwd)
    const {scripts,pages,json,tests}=inventory(files)
    const examine=(label,list,fn)=>{
      if(!list.length)return
      const errors=[]
      for(const name of list)fn(files,name,files.get(name),errors)
      add(label+' × '+list.length,!errors.length,sanitise(errors.slice(0,10).join('\n'),cwd))
    }
    examine('JSON 格式',json,(files,name,source,errors)=>{
      try{JSON.parse(source)}catch{errors.push(name+' · JSON 格式错误')}
    })
    examine('JS / TS 语法与引用',scripts,script)
    examine('网页脚本与引用',pages,page)
    if(!checks.length)add('静态检查',false,'没有可验证的 JS、TS、HTML 或 JSON 文件。')
    if(checks.every(c=>c.ok)){
      const deadline=Date.now()+45000
      for(const name of tests){
        const timeout=Math.min(10000,deadline-Date.now())
        if(timeout<=0){add('测试超时',false,'部分测试未运行。');break}
        const result=await runTest(cwd,name,signal,timeout)
        signal?.throwIfAborted()
        add('node:test · '+name,result.ok,result.detail,result.cases)
      }
    }else if(tests.length)logs.push('静态检查未通过，没有执行 Node 测试。')
    if(!tests.length)logs.push('未找到 Node 测试，仅做静态检查。')
  }catch{
    signal?.throwIfAborted()
    add('试机中断',false,'副本异常或无法完成检查，请核对暂存文件。')
  }
  const ok=checks.every(c=>c.ok)
  const report=logs.filter((_,i)=>checks[i]?.ok===false).concat(logs.filter((_,i)=>checks[i]?.ok!==false))
  const log=report.join('\n')
  return {ok,checks,log:log.length<=4000?log:log.slice(0,3970)+'\n… 输出已截短'}
}
