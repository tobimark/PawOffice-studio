import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {crew,crewIds} from './cast.js'
import {wardrobe,shells} from './shells.js'
import {extensions} from './staff.js'
import {walkway} from './walkway.js'
import {assistant,stops} from './pip.js'
import {seats} from './roles.js'
import {courier} from './post.js'
import {acts,rounds,travel,visits} from './rounds.js'
import {station} from './engine/game.js'
import {makeSwell} from './engine/swell.js'
import {medusa} from './medusa.js'
import {pearl} from './pearl.js'
import {pico} from './pico.js'
import {rotor,rotorClips} from './rotor.js'
import {rise,span,projection} from './engine/projection.js'

const labels={
  idle:'待机',work:'工位作业',walk:'行走',wave:'招手',look:'端详',yes:'点头',no:'摇头',laugh:'笑起来',stretch:'伸展',
  tune:'调频',peek:'探头',loop:'绕飞',inspect:'检查夹具',point:'指向',sketch:'绘图',rewind:'回卷',
  spring:'弹起',salute:'敬礼',plan:'展开蓝图',drum:'敲拍',shade:'遮光',curl:'卷起触手',
  flip:'翻滚',orbit:'环飞',bow:'鞠躬',send:'左侧派遣',right:'右侧派遣',ask:'等待授权',hear:'接收回报',
  approach:'走向投影台',home:'返回桌边',lever:'操作手柄',permission:'送出委托',question:'带回提问',approval:'携带差异',
  complete:'递送回执',fault:'告警',wire:'扫描',kick:'跃动',tint:'转换光色',warm:'待决',cold:'执行',
  signature:'标志动作',trick:'特技',travel:'移动',stand:'站立',watch:'观望',peck:'啄食',greet:'问候'
}
const routes={front:'走访米卡',ink:'走访墨斗',meet:'靠近同伴',compare:'并排核对',patrol:'巡视',library:'离开书架',reel:'靠近卷轴',dock:'横越工坊',lathe:'转向装配台',listen:'倾听',perch:'停靠',nod:'转身回应',glance:'回望',wave:'飞近',aside:'侧移'}
export const castList=[
  ['Mica','米卡','主理人','Mica'],['pip','皮普','助手','Pip'],['Wisp','夜频','查阅','Wisp'],['Forge','坩埚','构建','Kiln'],
  ['Relay','墨斗','编辑','Nib'],['Skiff','梭蟹','测试','Skiff'],['Rover','墨菲','规划','Morph'],['Kite','阿卷','复核','Octo'],
  ['Rivet','铆钉','机械鸟','Rivet'],['Swell','光鲸','投影','Swell'],['Bell','水母','投影','Bell'],
  ['Pearl','眠珠','休眠舱','Pearl'],['Pico','泡泡','表情屏','Pico'],['Rotor','小旋','旋翼机','Rotor'],
]
const states={Mica:['approach','home','send','right','ask','hear','lever'],pip:['permission','question','approval','complete','fault'],
  Rivet:[],Swell:['wire','kick','tint'],Bell:['cold','warm']}
const seconds={idle:6,work:6,approach:5,home:5,lever:11.2,walk:5.2,plan:4.6,flip:1.55,loop:2.6,wave:2.55,cold:5,warm:5,tint:6}

export function productionRig(stage){
  const imported=new Map(),res=stage.resources
  for(const name of new Set([...castList.map(r=>r[3]),...shells])){
    const file=res[name]
    if(file?.animations.length){
      const root=clone(file.scene),faces=[],expressions=new Set()
      root.traverse(o=>{
        if(!o.morphTargetInfluences?.length)return
        faces.push(o)
        // The GLBs pack all expressions at full strength. Studio normally
        // supplies mutually exclusive weights from the real-time face driver.
        o.morphTargetInfluences.fill(0)
        for(const key of Object.keys(o.morphTargetDictionary))expressions.add(key)
      })
      imported.set(name,{root,clips:file.animations,faces,expressions})
    }
  }
  const swell=makeSwell(stage),jelly=medusa(stage)
  const signal=pearl(res.Pearl.scene)
  const hover=rotor(res.Rotor.scene)
  const project=projection(stage,swell)
  const players=crew(stage),staff=extensions(stage),body=wardrobe(stage)
  const driver=res.Mica.scene.getObjectByName('Mica')
  const walker=walkway(stage,res.Mica.scene)
  const pip=assistant(stage,driver),post=courier(stage.pip)
  const group=node=>{while(node.parent&&node.parent!==stage.scene)node=node.parent;return node}
  let s,job,clip,roster,role,node,seq=0,mixer,asset,elapsed=0,display
  function list(id,shell){
    const model=id==='Mica'?shells[shell]:castList.find(r=>r[0]===id)[3]
    const rows=[]
    function add(category,key,label,duration,data){
      rows.push({category,key,label,duration:duration||seconds[key]||2.23,...data})
    }
    if(id==='Rotor'){
      for(const [key,label,duration,hint] of rotorClips)add('动作',key,label,duration,{hint})
      return rows
    }
    if(id==='Pico'){
      for(const [key,label,duration] of [['demo','连播',8],['idle','待机',4],['ponder','思考',3],['wink','眨眼',2],['notify','通知',2]]){
        add('表情',key,label,duration,{hint:'按机身上的橙色键切换果冻、点阵和贴纸。暂停后也能对比同一帧。'})
      }
      return rows
    }
    if(id==='Pearl'){
      add('常态','signal','脑电信号',8,{hint:'十二号休眠舱　/　他睡着了。脑电记录还在继续。'})
      return rows
    }
    const gestures=id==='Mica'&&shell===4?['wave','yes','no']:acts[id]||[]
    if(id!=='Rivet'&&id!=='Bell')add('常态','idle',labels.idle)
    for(const k of gestures)add('动作',k,labels[k])
    const work=id==='Mica'&&shell===4?['work','approach','home']:states[id]||['work']
    for(const k of work)add('场景',k,labels[k],id==='Skiff'&&k==='work'?7:null)
    const paths=new Set()
    for(const visit of visits){
      const path=visit.paths[id]
      if(path&&!paths.has(path)&&!(id==='Mica'&&shell===4)){
        paths.add(path)
        add('走位','path-'+path,routes[path]||path,visit.walk,{path})
      }
    }
    if(id==='pip'){
      const places={desk:'书桌',halo:'投影台',rack:'机架',screen:'接收机',report:'送回执',home:'返回米卡'}
      for(const seat of seats)places[seat.shot]=seat.label
      for(const target of [...Object.keys(stops),'home']){
        add('领航','fly-'+target,places[target],3.7,{flight:target})
      }
    }
    const source=imported.get(model)
    const expressions={Blink:'眨眼',Smile:'微笑',Focus:'专注',Concern:'担忧',Surprise:'惊讶',Wink:'单眼眨眼'}
    for(const shape of source?.expressions||[]){
      const take=source.clips.find(c=>['Stand','Idle'].includes(c.name))
      add('表情','face-'+shape,expressions[shape]||shape,1.8,{shape,take})
    }
    for(const take of source?.clips||[]){
      const k=take.name.toLowerCase()
      add('原片','raw-'+take.name,labels[k]||take.name,take.duration,{take})
    }
    return rows
  }
  function select(id,shell,entry){
    mixer?.stopAllAction();mixer=null
    role=id;clip=entry;elapsed=0
    asset=id==='Mica'?shells[shell]:castList.find(r=>r[0]===id)[3]
    if(id==='Rotor'){
      node=res.Rotor.scene
      hover(clip.key,0,clip.duration)
      return
    }
    if(id==='Pico'){
      display??=pico(stage)
      node=display.root
      display.show(clip.key,0)
      return
    }
    if(id==='Pearl'){
      node=res.Pearl.scene
      signal(0)
      return
    }
    if(clip.take){
      node=imported.get(asset).root
      for(const face of imported.get(asset).faces)face.morphTargetInfluences.fill(0)
      mixer=new T.AnimationMixer(node)
      mixer.clipAction(clip.take).setLoop(T.LoopOnce,1).play().clampWhenFinished=true
      mixer.update(0)
      return
    }
    body.choose(shell,false)
    node=id==='Swell'?swell.local:id==='Bell'?group(jelly.hood):group(res[asset].scene)
    s={};station(s,()=>{},()=>{})
    const k=clip.key,work=k==='work'
    const status=id==='Bell'||work||['approach','send','right','ask','hear'].includes(k)?k==='warm'||k==='ask'?'permission':'working':'idle'
    job={seq:++seq,id:seq,kind:'code',status,calls:[],children:work&&id!=='Mica'?[{id:'one',role:id,status:'running'}]:[]}
    staff.update(job,true)
    staff.rewind(id)
    jelly.sync(job)
    walker.restore({status:k==='home'?'working':'idle'})
    roster=rounds({quiet(){},say(){},emote(actor,name){
      if(name==='wave'&&crewIds.includes(actor))s.wave[crewIds.indexOf(actor)]=s.t
      if(actor==='Mica')body.emote(name)
      else if(actor==='pip'&&name==='flip')pip.greet(s)
      else staff.emote(actor,name)
    }})
    // Settle previous clip weights before recording a new motion.
    for(let i=0;i<36;i++)tick(1/30,true)
    if(clip.category==='动作')roster.manual(id,k)
    if(['approach','home'].includes(k))walker.restore({status:k==='home'?'working':'idle'})
    tick(0)
  }
  function tick(dt,warmup=false){
    if(role==='Rotor'){
      elapsed+=dt
      hover(clip.key,elapsed/clip.duration,clip.duration)
      return
    }
    if(role==='Pico'){
      elapsed+=dt
      display.show(clip.key,elapsed/clip.duration)
      return
    }
    if(role==='Pearl'){
      elapsed+=dt
      signal(elapsed/clip.duration)
      return
    }
    if(mixer){
      elapsed+=dt
      mixer.update(dt)
      if(clip.shape)for(const face of imported.get(asset).faces){
        const index=face.morphTargetDictionary[clip.shape]
        if(index!==undefined)face.morphTargetInfluences[index]=span(elapsed,.13,.56,1.18,1.7)
      }
      return
    }
    s.t+=dt
    if(!warmup)elapsed+=dt
    const k=clip.key,u=Math.min(1,elapsed/clip.duration)
    s.breaks=roster.tick(dt,false)
    if(clip.path)s.breaks.paths[role]=travel(clip.path,u)
    s.spin=rise(s.t-s.lastSpin,.01,1.411)
    s.ring=span(s.t-s.lastSpin,0,.24,.403,1.528);s.phase=k==='ask'?'review':k==='work'?'work':'rest'
    s.assignment=k==='send'?'Wisp':k==='right'?'Kite':null
    s.elapsed=elapsed;s.heard=k==='hear'?elapsed:10
    s.q=k==='lever'?26*u:-1
    s.press=k==='lever'?span(s.q,7.9,9.35,11.02,12.75):0
    s.read=role==='Wisp'&&k==='work'?span(u,0,.24,.8,1):0
    s.engineQ=role==='Skiff'&&k==='work'?Math.min(26,elapsed<2.4?elapsed*3.21:elapsed<3?7.7:7.7+(elapsed-3)*4.58):-1
    s.freight=role==='Forge'&&k==='work'?1:0
    s.tint=k==='tint'?Math.min(2,Math.floor(u*3)):0
    s.kick=k==='kick'?u:0;s.wire=k==='wire'?u:0
    swell.update(s)
    project(s)
    players.tick(s,dt)
    walker.tick(dt,job,k==='lever',s.q)
    body.tick(dt,job,s)
    staff.tick(s,dt)
    // The sample slide normally rests on the adjacent proof desk.
    // In isolation only keep it when the two arms are comparing slides.
    if(role==='Kite'&&k!=='work')res.Octo.scene.getObjectByName('OctoSlideR').visible=false
    if(role==='pip'){
      const letter=['permission','approval','question','complete','fault'].includes(k)
      const dest=clip.flight
      const origin=dest==='home'?'halo':'home'
      const target=warmup||elapsed<.25?origin:dest||origin
      s.guide={target,snap:warmup,waiting:letter&&k!=='complete'||dest==='halo',fault:k==='fault'}
      pip.tick(s,dt)
      post.tick(s,dt,dest==='report'?'complete':dest==='halo'?'approval':k,k==='complete'?'report':dest?target:'halo')
    }
    if(role==='Bell')jelly.tick(s.t,false,dt)
  }
  return {list,select,tick,get node(){return node},get asset(){return asset},get display(){return role==='Pico'?display:null}}
}
