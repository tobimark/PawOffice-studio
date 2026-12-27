// The workshop never hosts project files. An independent, ephemeral Chrome
// reads a frozen map in memory. Only pixels and a small set of inputs cross
// the boundary. This is for reviewed local projects, not hostile code.
import {randomUUID} from 'node:crypto'
import {z} from 'zod'
import {previewEntry} from './delivery-state.js'

const ticket=z.uuid()
const unit=z.number().min(0).max(1)
const input=z.discriminatedUnion('type',[
  z.object({type:z.literal('click'),x:unit,y:unit}).strict(),
  z.object({type:z.literal('wheel'),x:unit,y:unit,dy:z.int().min(-600).max(600)}).strict(),
  z.object({type:z.literal('key'),key:z.string().regex(/^(?:[0-9.+-]|Space|Enter|Backspace|Delete|Arrow(Left|Right|Up|Down))$/)}).strict()
])
const message=z.union([
  z.object({ticket,close:z.literal(true)}).strict(),
  z.object({ticket,side:z.enum(['before','after','both']),wide:z.boolean(),input:input.optional()}).strict()
])
const policy="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; sandbox allow-scripts allow-same-origin"
const headers={
  'Content-Security-Policy':policy,
  'Permissions-Policy':'camera=(), microphone=(), geolocation=(), clipboard-read=(), clipboard-write=(), display-capture=(), usb=(), payment=()',
  'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer'
}
const mime={html:'text/html',htm:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json'}
const narrow={width:480,height:544}
const desktop={width:1024,height:576}

async function screen(browser,project,entry,side,wide){
  const origin='https://'+side+'.invalid'
  const files=new Map(project.files.filter(f=>side==='after'||!f.created).map(f=>[f.name,f[side]]))
  const context=await browser.newContext({viewport:wide?desktop:narrow,offline:true,serviceWorkers:'block',acceptDownloads:false,permissions:[]})
  const page=await context.newPage()
  let opened=false,warning=''
  page.on('pageerror',()=>{warning='脚本报错'})
  page.on('crash',()=>{warning='页面已停止'})
  page.on('popup',p=>p.close().catch(()=>{}))
  page.on('dialog',d=>d.dismiss().catch(()=>{}))
  await context.route('**/*',async route=>{
    const request=route.request()
    const url=new URL(request.url())
    const block=()=>{warning='资源或跳转被拦截';return route.abort('blockedbyclient').catch(()=>{})}
    if(url.origin!==origin||request.method()!=='GET')return block()
    let name
    try{name=decodeURIComponent(url.pathname.slice(1))}catch{return block()}
    const type=mime[name.split('.').at(-1).toLowerCase()]
    if(typeof type!=='string'||!files.has(name))return block()
    if(request.isNavigationRequest()){
      if(opened||name!==entry.name||request.frame()!==page.mainFrame())return block()
      opened=true
    }else if(!['script','stylesheet'].includes(request.resourceType()))return block()
    await route.fulfill({headers,contentType:type+'; charset=utf-8',body:files.get(name)}).catch(()=>{})
  })
  const path=entry.name.split('/').map(encodeURIComponent).join('/')
  await page.goto(origin+'/'+path,{waitUntil:'load',timeout:6000})
  if(!opened)throw Error('No document')
  return async (full,event)=>{
    const size=full?desktop:narrow
    if(full!==wide){await page.setViewportSize(size);wide=full}
    if(event){
      if(event.type==='key')await page.keyboard.press(event.key)
      else{
        const x=Math.floor(event.x*(size.width-1)),y=Math.floor(event.y*(size.height-1))
        if(event.type==='click')await page.mouse.click(x,y)
        else{await page.mouse.move(x,y);await page.mouse.wheel(0,event.dy)}
      }
    }
    const image=await page.screenshot({type:'jpeg',quality:89,timeout:3000})
    return {side,warning,image:image.toString('base64')}
  }
}

async function launch(){
  // A missing optional preview browser must not prevent ordinary delivery.
  const {chromium}=await import('playwright')
  return chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true,timeout:9000,
    args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']})
}

// A ticket is returned to the approving tab only, never in the shared SSE
// snapshot. The next change of workshop state invalidates it synchronously.
export function previewChannel({start=launch,idleMs=16000,lifetimeMs=240000}={}){
  let session
  function close(){
    const old=session
    session=null
    if(!old)return
    clearTimeout(old.idle)
    clearTimeout(old.deadline)
    return old.browser?.close().catch(()=>{})
  }
  function grant(project){
    const entry=previewEntry(project)
    if(!entry)throw Error('No preview entry')
    close()
    session={ticket:randomUUID(),project,entry,screens:new Map(),deadline:setTimeout(close,lifetimeMs),idle:setTimeout(close,idleMs)}
    return session.ticket
  }
  async function request(body){
    const data=message.parse(body),s=session
    if(!s||data.ticket!==s.ticket)return
    if(data.close){close();return {closed:true}}
    if(s.busy||(!s.entry.compare&&data.side!=='after')||(data.wide&&data.side==='both'))return
    s.busy=true
    clearTimeout(s.idle)
    s.idle=setTimeout(close,idleMs)
    try{
      if(!s.browser){
        s.browser=await start()
        if(session!==s){await s.browser.close();return}
      }
      const sides=data.side==='both'?['before','after']:[data.side]
      const frames=await Promise.all(sides.map(async side=>{
        if(!s.screens.has(side))s.screens.set(side,await screen(s.browser,s.project,s.entry,side,data.wide))
        if(session===s)return s.screens.get(side)(data.wide,data.input)
      }))
      if(session===s)return {frames}
    }catch{
      if(session===s){close();return {error:'预览启动失败或页面无响应。请检查本机 Chrome，核对网页后重新申请。'}}
    }finally{s.busy=false}
  }
  return {grant,request,close}
}
