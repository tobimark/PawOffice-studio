import {createServer} from 'node:http'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {randomUUID} from 'node:crypto'
import {lstatSync,readFileSync,writeFileSync,mkdirSync,renameSync,unlinkSync} from 'node:fs'
import {ZodError} from 'zod'
import {team,artwork} from './team.mjs'
import {openClaude,localModels} from './host.mjs'
import {workshop} from './workshop.js'
import {codeProject} from './claude.mjs'
import {deliveryMount} from './delivery.mjs'
import {previewChannel} from './web-preview.mjs'
import {bundlePages,page,file} from './page.mjs'

// Store data in one private, fixed file. Neither the client nor Claude can
// choose paths, execute source code, or overwrite an unrelated pending file.
export function project(dir){
  const last=new URL('lights.json',dir)
  function read(){
    const base=lstatSync(dir,{throwIfNoEntry:false})
    if(!base)return null
    if(!base.isDirectory())throw Error('项目路径不是目录。')
    const entry=lstatSync(last,{throwIfNoEntry:false})
    if(!entry)return null
    if(!entry.isFile()||entry.size>4096)throw Error('灯阵文件无效。')
    return artwork.parse(JSON.parse(readFileSync(last,'utf8').replace(/^\uFEFF/,'')))
  }
  function save(design,previous){
    const checked=artwork.parse(design)
    mkdirSync(dir,{recursive:true})
    if(JSON.stringify(read())!==JSON.stringify(previous))throw Error('旧灯阵已更改。')
    const tmp=new URL(randomUUID()+'.tmp',dir)
    writeFileSync(tmp,JSON.stringify(checked,null,2)+'\n',{flag:'wx',mode:0o600})
    try{renameSync(tmp,last)}
    catch(error){unlinkSync(tmp);throw error}
  }
  return {read,save}
}

export async function listen({dir=file('.local/'),open=openClaude,port=0,observe=()=>{},html,backend='claude',
  legacy=false,fixture,fixtureCli=false,models,lab=false,take,directory,mount}={}){
  if(lab&&(backend!=='archive'||legacy||fixture))throw Error('评审模式只能使用离线演练。')
  const offline=!legacy&&backend==='archive'
  let rehearsal=()=>page(true)
  if(html==null)({html,rehearsal}=await bundlePages(offline,{legacy,lab,take}))
  const peers=new Set()
  const preview=!offline&&!legacy?previewChannel():null
  const push=state=>{
    preview?.close()
    observe(state)
    for(const peer of peers)peer.write('data: '+JSON.stringify(state)+'\n\n')
  }
  const list=offline?{}:models??localModels()
  const studio=legacy?team({open,backend,...list,...project(dir),push}):workshop({
    backend,...list,push,grantPreview:preview?.grant,source:fixture?fixtureCli?'fixture':'controller':'claude',
    mount:offline?undefined:mount??(fixture?undefined:deliveryMount({base:fileURLToPath(dir),directory})),
    open:offline?undefined:fixture??(options=>codeProject({...options,root:new URL('samples/',dir)}))
  })
  let origin,trial
  const server=createServer(async(req,res)=>{
    const end=(code,msg='')=>{res.statusCode=code;res.end(msg)}
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; style-src 'unsafe-inline'; font-src data:; connect-src 'self' blob: data:; img-src blob: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    if('http://'+req.headers.host!==origin||req.headers.origin&&req.headers.origin!==origin)return end(403)
    if(req.method==='GET'){
      if(req.url==='/'){
        res.setHeader('Content-Type','text/html; charset=utf-8')
        return end(200,html)
      }
      if(req.url==='/rehearsal'){
        // Each preview tab has a private in-memory rehearsal, even when the
        // regular workroom is connected to the operator's Claude session.
        res.setHeader('Content-Type','text/html; charset=utf-8')
        try{return end(200,await (trial??=rehearsal()))}
        catch{trial=null;return end(500,'Rehearsal unavailable')}
      }
      if(req.url==='/events'&&!offline){
        res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8'})
        peers.add(res)
        res.on('close',()=>peers.delete(res))
        res.write('event: restore\ndata: '+JSON.stringify(studio.snapshot())+'\n\n')
        return
      }
      return end(req.url==='/favicon.ico'?204:404)
    }
    const frame=preview&&req.url==='/preview'
    if(offline||req.method!=='POST'||(!frame&&req.url!=='/command'))return end(404)
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return end(403)
    try{
      const data=[]
      let size=0
      for await(const part of req){
        size+=part.length
        // Four questions, each with eight answers plus custom text. Bound
        // UTF-8 bytes separately from the form's UTF-16 character limits.
        if(size>(legacy?2048:48*1024))return end(413)
        data.push(part)
      }
      const input=JSON.parse(Buffer.concat(data).toString())
      const result=frame?await preview.request(input):studio.dispatch(input)
      if(!result)return end(409)
      if(!frame&&!result.ticket)return end(204)
      res.setHeader('Content-Type','application/json; charset=utf-8')
      return end(200,JSON.stringify(result))
    }catch(e){end(e instanceof SyntaxError||e instanceof ZodError?400:500)}
  })
  server.listen(port,'127.0.0.1')
  await once(server,'listening')
  origin='http://127.0.0.1:'+server.address().port
  const disconnect=()=>{for(const peer of peers)peer.end()}
  return {origin,disconnect,close(){
    preview?.close()
    studio.close()
    disconnect()
    server.close()
    server.closeAllConnections()
  }}
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const lab=process.argv.includes('--lab')
  const offline=lab||process.argv.includes('--rehearse')
  const take=lab&&process.argv.includes('--recorded')?(await import('../tools/rehearsals.mjs')).recordedTakes():undefined
  const index=process.argv.indexOf('--project')
  if(index!==-1&&(offline||!process.argv[index+1]))throw Error('请使用 npm start -- --project "工程目录"')
  const directory=index<0?undefined:resolve(process.argv[index+1])
  const app=await listen({backend:offline?'archive':'claude',lab,take,directory})
  const entry=app.origin+(offline?'':'/#project')
  console.log('潮汐工坊 · '+(lab?'独立评审室':offline?'离线演练':'本机教学 / 接入工程')+' · '+entry+'   Ctrl+C 停止')
  if(directory)console.log('到笔记本点「接入工程 → 选择文件夹」，将使用预选目录',directory)
  if(process.platform==='win32'&&process.argv.includes('--open')){
    const {spawn}=await import('node:child_process')
    spawn('explorer.exe',[entry],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.warn('请手动打开上方网址。'))
  }
  process.once('SIGINT',app.close)
  process.once('SIGTERM',app.close)
}
