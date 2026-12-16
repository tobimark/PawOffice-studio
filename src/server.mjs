import {createServer} from 'node:http'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {randomUUID} from 'node:crypto'
import {lstatSync,readFileSync,writeFileSync,mkdirSync,renameSync,unlinkSync} from 'node:fs'
import {ZodError} from 'zod'
import {team,artwork} from './team.mjs'
import {openClaude,localModels} from './host.mjs'
import {page,file} from './page.mjs'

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

export async function listen({dir=file('.local/'),open=openClaude,port=0,observe=()=>{},html,backend='claude'}={}){
  html??=await page()
  const peers=new Set()
  const studio=team({
    open,backend,...localModels(),...project(dir),
    push(state){
      observe(state)
      for(const peer of peers)peer.write('data: '+JSON.stringify(state)+'\n\n')
    }
  })
  let origin,trial
  const server=createServer(async(req,res)=>{
    const end=(code,msg='')=>{res.statusCode=code;res.end(msg)}
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self' blob: data:; img-src blob: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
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
        try{return end(200,await (trial??=page(true)))}
        catch{trial=null;return end(500,'Rehearsal unavailable')}
      }
      if(req.url==='/events'){
        res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8'})
        peers.add(res)
        res.on('close',()=>peers.delete(res))
        res.write('event: restore\ndata: '+JSON.stringify(studio.snapshot())+'\n\n')
        return
      }
      return end(req.url==='/favicon.ico'?204:404)
    }
    if(req.method!=='POST'||req.url!=='/command')return end(404)
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return end(403)
    try{
      const data=[]
      let size=0
      for await(const part of req){
        size+=part.length
        if(size>2048)return end(413)
        data.push(part)
      }
      return end(studio.dispatch(JSON.parse(Buffer.concat(data).toString()))?204:409)
    }catch(e){end(e instanceof SyntaxError||e instanceof ZodError?400:500)}
  })
  server.listen(port,'127.0.0.1')
  await once(server,'listening')
  origin='http://127.0.0.1:'+server.address().port
  return {origin,close(){
    studio.close()
    for(const peer of peers)peer.end()
    server.close()
    server.closeAllConnections()
  }}
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const app=await listen({backend:process.argv.includes('--rehearse')?'archive':'claude'})
  console.log('潮汐工坊 · 七号台已就绪 · '+app.origin+'   Ctrl+C 停止')
  if(process.platform==='win32'&&process.argv.includes('--open')){
    const {spawn}=await import('node:child_process')
    spawn('explorer.exe',[app.origin],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.warn('请手动打开上方网址。'))
  }
  process.once('SIGINT',app.close)
  process.once('SIGTERM',app.close)
}
