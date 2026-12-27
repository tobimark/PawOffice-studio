import {previewEntry} from './delivery-state.js'

const post=(body,options)=>fetch('/preview',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),...options
})
export function releasePreview(ticket){
  if(ticket)void post({ticket,close:true},{keepalive:true}).catch(()=>{})
}
const positions=['before','after']
const captions={before:'改动前',after:'工作副本'}

// The tube displays decoded frames. No iframe, project markup, raw URLs,
// browser controls or script messages are attached to the workshop.
export function previewPanel(host,job,ticket){
  const entry=previewEntry(job.project)
  const trial=job.delivery.demo
  let side=entry.compare?'both':'after'
  let wide=!trial&&!entry.compare
  let stopped=false,task,delay,revision=0
  const queue=[]
  const panel=document.createElement('div')
  panel.className='proof-screen'
  panel.innerHTML='<div class="pictures"></div><aside>'+
    '<small></small>'+
    (entry.compare?'<div class="switches"><button data-side="both">并排对照</button>'+
      '<button data-side="before">改动前</button><button data-side="after">工作副本</button></div>':'')+
    '<button class="size"></button><p></p><div role="status">正在启动 Chrome…</div></aside>'
  host.append(panel)
  const find=key=>panel.querySelector(key)
  const pictures=find('.pictures'),status=find('[role=status]')
  const size=find('.size')
  find('small').textContent=entry.name
  const keys=/^(?:[0-9.+-]| |Enter|Backspace|Delete|Arrow(Left|Right|Up|Down))$/
  const live=new AbortController()
  function stop(reason){
    if(stopped)return
    stopped=true
    clearTimeout(delay)
    live.abort()
    releasePreview(ticket)
    if(reason){
      panel.classList.add('stale')
      pictures.textContent=reason
      status.textContent='已停止'
      for(const b of panel.querySelectorAll('button'))b.disabled=true
    }
  }
  function schedule(ms=0){
    clearTimeout(delay)
    if(!stopped&&!task)delay=setTimeout(refresh,ms)
  }
  function enqueue(input){
    if(stopped||queue.length>=12)return
    queue.push(input)
    schedule()
  }
  function picture(id){
    const box=document.createElement('div')
    box.className='picture'
    const label=document.createElement('b')
    label.textContent=job.project.applied?'交付版':captions[id]
    const canvas=document.createElement('canvas')
    canvas.width=wide?1024:480
    canvas.height=wide?576:544
    canvas.dataset.side=id
    canvas.setAttribute('aria-label',label.textContent+'网页。点击操作，可用数字键和空格。')
    canvas.tabIndex=0
    canvas.addEventListener('keydown',e=>{
      if(!canvas.dataset.ready||!keys.test(e.key)||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat)return
      e.preventDefault()
      enqueue({type:'key',key:e.key===' '?'Space':e.key})
    })
    function at(e){
      const r=canvas.getBoundingClientRect()
      const unit=v=>Math.max(0,Math.min(1,v))
      return {x:unit((e.clientX-r.left)/r.width),y:unit((e.clientY-r.top)/r.height)}
    }
    canvas.addEventListener('click',e=>{
      if(!canvas.dataset.ready)return
      canvas.focus({preventScroll:true})
      enqueue({type:'click',...at(e)})
    })
    canvas.addEventListener('wheel',e=>{
      if(e.ctrlKey||!canvas.dataset.ready)return
      e.preventDefault()
      const delta=e.deltaY*(e.deltaMode?30:1)
      const previous=queue.at(-1)
      const dy=Math.round(Math.min(600,Math.max(-600,delta+(previous?.type==='wheel'?queue.pop().dy:0))))
      enqueue({type:'wheel',...at(e),dy})
    },{passive:false})
    box.append(label,canvas)
    return box
  }
  function layout(){
    revision++
    queue.length=0
    panel.dataset.mode=side
    panel.classList.toggle('wide',wide)
    const both=side==='both'
    pictures.replaceChildren(...(both?positions:[side]).map(picture))
    for(const btn of panel.querySelectorAll('button[data-side]'))btn.setAttribute('aria-pressed',String(btn.dataset.side===side))
    size.textContent=wide?'切窄屏':'切宽屏'
    size.hidden=both
    find('p').textContent=(both?'点任一侧同步操作。':'点击画面操作。')+
      (trial?'选「试跑 5 秒」，开始后暂停，再看最后一秒。':'可滚动，支持数字键和空格。')
    schedule()
  }
  async function refresh(){
    if(stopped||task)return
    if(document.hidden||panel.hidden||!panel.isConnected)return schedule(450)
    const current=revision
    task=true
    try{
      const response=await post({ticket,side,wide,input:queue.shift()},{signal:AbortSignal.any([live.signal,AbortSignal.timeout(16000)])})
      if(!response.ok)return stop('预览已过期。回笔记本重新申请即可。')
      const result=await response.json()
      if(result.error)return stop(result.error)
      if(stopped||current!==revision)return
      // Publish a pair together so a late JPEG cannot swap the two versions.
      const frames=await Promise.all(result.frames.map(async f=>{
        const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(f.image):Uint8Array.from(atob(f.image),c=>c.charCodeAt(0))
        return {side:f.side,bitmap:await createImageBitmap(new Blob([bytes],{type:'image/jpeg'})),warning:f.warning}
      }))
      try{
        if(stopped||current!==revision)return
        for(const f of frames){
          const canvas=find('canvas[data-side="'+f.side+'"]')
          canvas.getContext('2d',{alpha:false}).drawImage(f.bitmap,0,0)
          canvas.dataset.ready='true'
        }
        const warnings=frames.filter(f=>f.warning).map(f=>captions[f.side]+' · '+f.warning)
        const text=warnings.join('，')||'●  预览中 · 仅供目测'
        if(status.textContent!==text)status.textContent=text
        status.classList.toggle('warn',!!warnings.length)
      }finally{for(const f of frames)f.bitmap.close()}
    }catch{stop('预览已中断。请回笔记本核对连接并重新申请。')}
    finally{task=false;schedule(queue.length?0:130)}
  }
  panel.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(!button||stopped)return
    if(button===size)wide=!wide
    else{
      side=button.dataset.side
      if(side==='both')wide=false
    }
    layout()
  })
  window.addEventListener('pagehide',()=>stop(),{signal:live.signal})
  layout()
  return {panel,seq:job.seq,stop,remove(){stop();panel.remove()}}
}
