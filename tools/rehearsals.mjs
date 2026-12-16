// Build trace clips at *lab* launch only. All decisions below apply to the
// in-memory workshop. There is no host, model, access to disk or user input.
import {workshop} from '../src/workshop.js'
import {exercises} from '../src/practice.js'
import {setImmediate as flush} from 'node:timers/promises'
import {readFileSync} from 'node:fs'

const end=new Set(['complete','failed','cancelled'])
export const titles={repair:'修复信标',question:'追问后修复',readonly:'只查原因',fault:'试机失败',
  burst:'高频并发',deny:'拒绝写入',cancel:'取消工作',stop:'问答中止',discard:'不发送'}
export async function clip(name,observe=()=>{}){
  if(!Object.hasOwn(titles,name))throw Error('Unknown rehearsal')
  const scenario=['readonly','stop'].includes(name)?'question':exercises.some(e=>e[0]===name)?name:'repair'
  let time=0,timer=null
  const frames=[]
  const clock={setTimeout(fn,ms){timer={fn,ms};return timer},clearTimeout(){timer=null}}
  function push(state){
    if(state.source!=='rehearsal'||state.config.backend!=='archive')throw Error('Not an offline state')
    observe(state)
    const snapshot=structuredClone(state)
    if(snapshot.id)snapshot.id='demo-'+name
    if(snapshot.gate)snapshot.gate.id='demo-'+name+'-'+snapshot.seq
    frames.push({at:time,state:snapshot})
  }
  const app=workshop({push,clock,now:()=>time})
  function send(action,extra={}){
    const {seq,id,gate}=app.snapshot()
    const keys=action==='start'?{}:action==='cancel'?{id}:{id,request:gate.id}
    if(!app.dispatch({action,seq,...keys,...extra}))throw Error('Rehearsal rejected '+action)
  }
  try{
    push(app.snapshot())
    time=1450
    send('start',{scenario,brief:exercises.find(e=>e[0]===scenario)[2]})
    for(let n=0;n<100;n++){
      await flush()
      const current=app.snapshot()
      if(end.has(current.status))return {name,label:titles[name],source:'rehearsal',frames}
      if(current.gate){
        time+=current.status==='permission'?3700:4800
        if(current.status==='permission')send(name==='discard'?'discard':'approve')
        else if(current.status==='approval')send(name==='deny'?'discard':'approve')
        else if(name==='stop')send('cancel')
        else send('approve',{answers:[[name==='readonly'?'只查原因':'修复并验证']]})
      }else if(name==='cancel'&&current.children.length&&current.calls.length>3)send('cancel')
      else if(timer){
        const {fn,ms}=timer
        time+=ms;timer=null;fn()
      }else throw Error('Rehearsal made no progress')
    }
    throw Error('Too many transitions')
  }finally{app.close()}
}
export const rehearsals=()=>Promise.all(Object.keys(titles).map(name=>clip(name)))

// Only the snapshots already intended for the glass are used for playback.
// No raw native stream, model list, connection settings or permission token.
export function recording(states,source){
  if(!['claude','fixture'].includes(source))throw Error('Not a CLI timeline')
  const requests=new Map()
  return {name:'take',label:source==='claude'?'实测回放':'模型桩回放',source,frames:states.map(({at,state})=>{
    if(state.source!==source||state.kind!=='code')throw Error('Mixed sources')
    const copy=structuredClone(state)
    copy.models=[];copy.defaultModel='';copy.observedModel=''
    copy.id='replay'
    copy.config={backend:'archive',model:''}
    copy.session='REPLAY'
    if(copy.project?.id)copy.project.id='BEACON'
    if(copy.gate){
      delete copy.gate.expiresAt
      if(!requests.has(copy.gate.id))requests.set(copy.gate.id,'replay-'+copy.seq)
      copy.gate.id=requests.get(copy.gate.id)
    }
    return {at:Math.max(0,Math.round(at)),state:copy}
  })}
}

// Only the approved, public lighthouse example is included in the repository.
// The fixture stores changed *display fields* to avoid repeating the files.
// Other recordings and all original CLI transcripts stay outside the build.
function loadTake(path,key){
  const {name,label,source,changes}=JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
  let state={}
  const frames=changes.map(([at,delta])=>{
    state={...state,...delta}
    if(name!==key||source!=='claude'||state.id!=='replay'||state.session!=='REPLAY'||state.project?.id!=='BEACON'||
      state.config?.backend!=='archive'||state.models.length||state.defaultModel||state.observedModel||
      state.gate&&(state.gate.expiresAt||!/^replay-\d+$/.test(state.gate.id)))throw Error('Invalid offline recording')
    return {at,state}
  })
  return {name,label,source,frames}
}
export const harbourTake=()=>loadTake('traces/harbour.json','take')
export const recordedTakes=()=>[harbourTake(),loadTake('traces/audit.json','audit')]
