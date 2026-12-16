// Simulate Messages responses only. Every CLI event and file operation must
// still come from the installed executable. Never inherit provider credentials.
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdirSync, mkdtempSync, existsSync} from 'node:fs'
import {join, delimiter, dirname, isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'

export function cliPath(){
  const win=process.platform==='win32'
  const names=win ? ['claude.exe','node_modules/@anthropic-ai/claude-code/bin/claude.exe'] : ['claude']
  for(const dir of process.env.PATH.split(delimiter).filter(isAbsolute)){
    for(const name of names)if(existsSync(join(dir,name)))return join(dir,name)
  }
  throw Error('Claude Code CLI not found')
}

export function sandbox(){
  const base=fileURLToPath(new URL('../../.cache/cli-lab/',import.meta.url))
  mkdirSync(base,{recursive:true})
  const root=mkdtempSync(join(base,'trial-'))
  const [cwd,home,config,temp,appData,localAppData]=['sample','home','config','temp','roaming','local'].map(dir=>{
    const path=join(root,dir)
    mkdirSync(path)
    return path
  })
  return {root,cwd,home,config,temp,appData,localAppData}
}

function localEnv({home,config,temp,appData,localAppData},origin,key){
  if(!/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(origin))throw Error('Loopback only')
  const system={}
  const paths=[dirname(process.execPath)]
  if(process.platform==='win32'){
    const git=process.env.PATH.split(delimiter).find(dir=>isAbsolute(dir)&&existsSync(join(dir,'git.exe'))&&existsSync(join(dir,'../bin/bash.exe')))
    if(!git)throw Error('Git for Windows with Bash is required')
    for(const k of ['SystemRoot','windir','ComSpec','PATHEXT','PROCESSOR_ARCHITECTURE'])if(process.env[k])system[k]=process.env[k]
    paths.push(git,join(process.env.SystemRoot,'System32'),process.env.SystemRoot)
    system.CLAUDE_CODE_GIT_BASH_PATH=join(git,'../bin/bash.exe')
  }else paths.push('/usr/bin','/bin')
  return {...system,PATH:paths.join(delimiter),HOME:home,USERPROFILE:home,APPDATA:appData,LOCALAPPDATA:localAppData,
    TMP:temp,TEMP:temp,TMPDIR:temp,CLAUDE_CONFIG_DIR:config,
    ANTHROPIC_API_KEY:key,ANTHROPIC_BASE_URL:origin,
    NO_PROXY:'127.0.0.1,localhost',HTTP_PROXY:'http://127.0.0.1:9',HTTPS_PROXY:'http://127.0.0.1:9',
    GIT_CONFIG_NOSYSTEM:'1',GIT_CEILING_DIRECTORIES:dirname(home),
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC:'1',DISABLE_AUTOUPDATER:'1',DISABLE_TELEMETRY:'1',
    DISABLE_ERROR_REPORTING:'1',CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY:'1',CLAUDE_CODE_DISABLE_TERMINAL_TITLE:'1',
    CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS:'1',LANG:'en_US.UTF-8'}
}

function answer(res,body,content,index){
  const usage={input_tokens:100,output_tokens:15,cache_creation_input_tokens:0,cache_read_input_tokens:0}
  const message={id:'msg_lab_'+index,type:'message',role:'assistant',model:body.model,content,
    stop_reason:content.some(block=>block.type==='tool_use')?'tool_use':'end_turn',stop_sequence:null,usage}
  if(!body.stream){
    res.setHeader('content-type','application/json')
    return res.end(JSON.stringify(message))
  }
  res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store'})
  function event(type,data={}){
    res.write('event: '+type+'\ndata: '+JSON.stringify({type,...data})+'\n\n')
  }
  event('message_start',{message:{...message,stop_reason:null,content:[],usage:{...usage,output_tokens:0}}})
  content.forEach((block,index)=>{
    const isText=block.type==='text'
    event('content_block_start',{index,content_block:isText?{...block,text:''}:{...block,input:{}}})
    event('content_block_delta',{index,delta:isText?{type:'text_delta',text:block.text}:{type:'input_json_delta',partial_json:JSON.stringify(block.input)}})
    event('content_block_stop',{index})
  })
  event('message_delta',{delta:{stop_reason:message.stop_reason,stop_sequence:null},usage:{output_tokens:usage.output_tokens}})
  event('message_stop')
  res.end()
}

export const call=(id,name,input)=>({type:'tool_use',id:'toolu_lab_'+id,name,input})
export const reply=text=>({type:'text',text})

export async function fixture(lab,respond,{retryOnce=false}={}){
  const key='lab-'+randomUUID()
  const requests=[]
  const server=createServer(async(req,res)=>{
    const end=(code,value)=>{res.statusCode=code;res.end(JSON.stringify(value))}
    try{
      if(req.headers['x-api-key']!==key)return end(403,{error:'key'})
      if(req.url.startsWith('/v1/messages/count_tokens'))return end(200,{input_tokens:100})
      if(req.method!=='POST'||!/^\/v1\/messages(?:\?|$)/.test(req.url))return end(404,{error:'path'})
      const chunks=[]
      let size=0
      for await(const chunk of req){
        if((size+=chunk.length)>1024*1024)return end(413,{error:'large'})
        chunks.push(chunk)
      }
      const body=JSON.parse(Buffer.concat(chunks).toString())
      const index=requests.length
      if(index>=50)return end(400,{error:'test limit reached'})
      // This metadata can prove that --resume loaded a previous tool result
      // without keeping a copy of the message, instructions or tool arguments.
      const history=(body.messages??[]).flatMap(message=>Array.isArray(message.content)
        ?message.content.filter(b=>b.type==='tool_result'&&/^toolu_lab_[a-z]{2,20}$/.test(b.tool_use_id)).map(b=>b.tool_use_id)
        :[])
      requests.push({tools:body.tools?.map(x=>x.name),messages:body.messages?.length,stream:!!body.stream,history})
      if(retryOnce&&index===0){
        res.setHeader('content-type','application/json')
        res.setHeader('retry-after','1')
        return end(429,{type:'error',error:{type:'rate_limit_error',message:'Transient local fixture error'}})
      }
      const content=await respond({body,index,lab})
      answer(res,body,content,index)
    }catch{end(400,{error:'invalid test request'})}
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  function close(){server.close();server.closeAllConnections()}
  try{return {env:localEnv(lab,origin,key),requests,close}}
  catch(error){close();throw error}
}
