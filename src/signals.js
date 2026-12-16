// A seat belongs to its latest assignment. A tool can use the equipment at
// another seat without occupying it or creating an extra team member.
export const currentChild=(job,role)=>role?job.children?.findLast(c=>c.role===role):undefined
const deciding=job=>job.status==='approval'||job.status==='question'
export const waitingOn=(job,child)=>deciding(job)&&job.calls?.some(c=>
  c.status==='pending'&&(c.parent?c.parent===child.id:c.actor===child.role))
export function seatState(job,role){
  const child=currentChild(job,role),status=child?.status
  if(job.kind!=='code'||!['requested','running'].includes(status))return status
  if(['cancelled','failed'].includes(job.status))return job.status
  if(job.status==='stopping')return 'waiting'
  if(['idle','permission','complete'].includes(job.status))return
  if(waitingOn(job,child))return 'waiting'
  return status
}

export const turnKey=job=>[job.kind,job.source,job.id,job.turn,job.kind==='code'?'':job.session].join('/')
const machines=new Map([
  ['Read','Wisp'],['Glob','Wisp'],['Grep','Wisp'],
  ['Edit','Relay'],['Write','Relay'],['Bash','Skiff'],['Test','Skiff']
])
export const deviceFor=kind=>machines.get(kind)
const soundFor=new Map([
  ['Read','read'],['Glob','find'],['Grep','find'],['Edit','edit'],['Write','print'],
  ['Bash','shell'],['Test','test'],['Agent','send']
])
const priority={fault:5,denied:4,report:3,send:3,test:2,verify:3,edit:2,print:2}

// Transitions are observed on the server sequence, independent of RAF.
// Rehydrating an already-finished tool must not play it again. Retain only
// ids and statuses, never arguments or the contents of the user's files.
export function changes(){
  let turn,seq=-1,last=new Map()
  return (job,restore=false)=>{
    const key=turnKey(job),reset=restore||key!==turn
    if(!restore&&job.seq!=null&&seq>=job.seq)return
    turn=key;seq=job.seq??-1
    const calls=[],children=[],next=new Map()
    let cue
    const offer=name=>{
      if(name&&(!cue||(priority[name]||1)>=(priority[cue]||1)))cue=name
    }
    if(job.kind==='code'&&!['idle','permission','cancelled','stopping'].includes(job.status)){
      for(const call of job.calls??[]){
        const {id,kind,status}=call
        if(!id)continue
        const prior=reset?undefined:last.get(id)
        next.set(id,status)
        if(restore||prior===status)continue
        calls.push(call)
        if(status==='failed')offer('fault')
        else if(status==='denied')offer('denied')
        else if(status==='done'&&kind==='Test')offer('verify')
        else if(status==='running'||status==='done'&&prior!=='running'&&kind!=='Agent')offer(soundFor.get(kind))
      }
      for(const child of job.children??[]){
        const id='child/'+child.id
        next.set(id,child.status)
        if(restore||!reset&&last.get(id)===child.status)continue
        children.push(child)
        if(child.status==='done')offer('report')
        if(child.status==='failed')offer('fault')
      }
    }
    last=next
    return {reset,calls,children,cue}
  }
}

// A mechanical response can outlive a short operation. This clock only
// decays visible pulses; there is no timed transition to a successful state.
export function instrumentsState(){
  const diff=changes()
  const panels={Wisp:{},Relay:{},Skiff:{}}
  const all=Object.values(panels)
  let enabled=false
  function update(job,restore=false){
    const delta=diff(job,restore)
    if(!delta)return
    enabled=job.kind==='code'
    const live=enabled&&!['idle','permission','stopping','cancelled','failed','complete'].includes(job.status)
    for(const panel of all){
      panel.active=null
      if(delta.reset||!enabled||['idle','permission','stopping','cancelled'].includes(job.status)){
        panel.flash=null
        panel.time=panel.power=0
      }
    }
    for(const call of delta.calls){
      const panel=panels[machines.get(call.kind)]
      if(!panel||!['done','failed','denied'].includes(call.status))continue
      panel.flash=call
      panel.time=call.status==='done'?2.15:3.1
    }
    // A held request outranks a concurrent in-flight operation. Once the
    // request is resolved, that other operation may still be running.
    if(live)for(const call of job.calls??[]){
      const panel=panels[machines.get(call.kind)]
      if(!panel)continue
      if(call.status==='pending'&&deciding(job)||call.status==='running'&&panel.active?.status!=='pending'){
        panel.active=call
      }
    }
    return delta
  }
  function tick(dt){
    if(!enabled)return
    for(const panel of all){
      panel.time=Math.max(0,panel.time-dt)
      if(!panel.time)panel.flash=null
      panel.call=panel.active||panel.flash
      const state=panel.call?.status
      const drive=state==='running'||state==='done'&&panel.time>.76||
        state==='failed'&&panel.call.kind==='Test'&&panel.time>2.65
      panel.power+=(Number(drive)-panel.power)*(1-Math.exp(-dt*(drive?8:4.7)))
    }
    return panels
  }
  return {update,tick}
}
