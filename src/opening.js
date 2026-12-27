// Show the signature on a first visit only. A slow, hidden, or unsupported
// secondary canvas can never prevent the main workshop from starting.
export function opening(enabled,asset){
  const load=document.getElementById('load')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let seen=false
  try{seen=localStorage.getItem('paw.signed')==='1'}catch{}
  if(!enabled||seen||reduce.matches||document.hidden||!HTMLCanvasElement.prototype.transferControlToOffscreen)return
  const canvas=document.createElement('canvas')
  const seal=load.querySelector('.nameplate svg').cloneNode(true)
  seal.classList.add('first-stamp')
  seal.setAttribute('aria-hidden','true')
  const skip=document.createElement('button')
  canvas.setAttribute('aria-hidden','true')
  skip.type='button'
  skip.textContent='跳过片头　Esc'
  skip.id='skip-signature'
  const events=new AbortController()
  const {signal}=events
  let resolve,land
  const promise=new Promise(done=>{resolve=done})
  const settled=new Promise(done=>{land=done})
  let worker,url,timer,signed=false
  const size=()=>[Math.max(1,innerWidth),Math.max(1,innerHeight),devicePixelRatio]
  function close(){
    if(signal.aborted)return
    events.abort()
    clearTimeout(timer)
    worker?.terminate()
    if(url)URL.revokeObjectURL(url)
    seal.remove()
    canvas.remove()
    skip.remove()
    load.classList.remove('signing')
    land()
    resolve()
  }
  function skipNow(){
    signed=false
    close()
  }
  try{
    load.classList.add('signing')
    load.append(seal,canvas,skip)
    const surface=canvas.transferControlToOffscreen()
    url=URL.createObjectURL(new Blob([SIGNATURE],{type:'text/javascript'}))
    worker=new Worker(url)
    worker.onerror=skipNow
    worker.onmessage=({data})=>{
      if(data==='unavailable')return skipNow()
      if(data==='ink'){
        canvas.classList.add('ink')
        seal.remove()
        return
      }
      if(data==='landed')return land()
      if(data!=='signed'||signal.aborted)return
      signed=true
      clearTimeout(timer)
      resolve()
    }
    worker.postMessage({canvas:surface,asset,size:size()},[surface])
    skip.addEventListener('click',skipNow,{signal})
    window.addEventListener('keydown',event=>{
      if(!['Escape','Enter',' '].includes(event.key)||event.isComposing||event.repeat)return
      event.preventDefault()
      event.stopImmediatePropagation()
      skipNow()
    },{signal,capture:true})
    window.addEventListener('resize',()=>worker.postMessage({size:size()}),{signal})
    window.addEventListener('pointermove',e=>worker.postMessage({look:[e.clientX,e.clientY]}),{signal})
    document.addEventListener('visibilitychange',skipNow,{signal})
    reduce.addEventListener('change',skipNow,{signal})
  }catch{close()}
  return {
    skip:skipNow,
    async badges(){
      // Let the badges settle before the room asks the GPU to compile its
      // shaders. A stalled worker must not hold up the workshop indefinitely.
      if(!signal.aborted)timer=setTimeout(skipNow,3200)
      await settled
      clearTimeout(timer)
    },
    async finish(){
      if(!signal.aborted&&!signed){
        timer=setTimeout(skipNow,8300)
        worker.postMessage({sign:true})
      }
      await promise
      try{localStorage.setItem('paw.signed','1')}catch{}
      if(signed&&!signal.aborted){
        // The final frame dissolves into the actual full-room camera.
        const fade=load.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-in-out',fill:'forwards'})
        const finish=()=>fade.finish()
        signal.addEventListener('abort',finish,{once:true})
        await fade.finished
        signal.removeEventListener('abort',finish)
        fade.cancel()
      }
      close()
      return signed
    }
  }
}
