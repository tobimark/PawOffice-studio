// Choreography is local to the room. It can neither submit commands nor
// manufacture calls, change task states or move a character's assigned seat.
import {biped,stepPose} from './biped.js'
export const idleWait=5
// Offsets in deck space, relative to each machine's own landing mark.
// Each lane is checked against the desk corners, riser and central dais.
// [steps, home bearing, [x, z, turn, height], ...]
const routes={
  front:[16,.265,[.91,1.38,.82],[3.13,1.79,1.48]],
  ink:[16,.265,[.81,-1.32,2.22],[1.33,-2.85,3.99]],
  meet:[8,-.2,[-.11,1.56,1.12,.165]],
  compare:[10,-.14,[-.92,-1.41,1.07]],
  patrol:[8,-.494,[.57,1.341,-.34]],
  library:[10,-.103,[.81,1.31,.33,.28],[1.38,2.59,1.04,-.19]],
  reel:[8,-.2,[1.13,-.02,-1.02,.36]],
  dock:[12,-.103,[4.44,1.06,1.12,.28],[8.99,.64,1.34,.08]],
  lathe:[4,0,[0,0,-.52]],
  listen:[8,-.14,[-.29,.94,-.503]],
  perch:[6,0,[-.31,-.17,1.13,.25]],
  nod:[4,0,[0,0,-.86]],
  glance:[4,0,[0,0,1.23]],
  wave:[5,0,[-.3,.28,-.85,.13]],
  aside:[6,0,[-.79,-.46,.63,.24]]
}
// A continuous path for the hull, sampled separately at landing times for
// each leg. The tangent at the mid-point is shared by the two segments.
function point(path,u,out){
  const [,yaw,mid,end]=path
  const p=Math.min(1,Math.max(0,u))
  function read(i){
    const a=mid[i]||0
    if(!end)return a*p
    const b=end[i]||0
    return b*p+(a-b*.5)*4*p*(1-p)
  }
  out.x=read(0);out.z=read(1);out.yaw=yaw+read(2);out.y=read(3)
  return out
}
const hiking={front:biped(routes.front),ink:biped(routes.ink)}
export function travel(name,u){
  const path=routes[name],n=path[0]
  const plan=hiking[name]||{count:n,at:i=>point(path,i/n,{})}
  const pose=stepPose(plan,u*plan.count,path[1])
  pose.u=u
  return pose
}
// One exchange at a time. Listeners turn before a line, then answer with a
// tool or a gesture. A conversation may be interrupted at any instant.
export const visits=[
  {name:'proof',walk:3.72,stay:6.44,paths:{Rover:'front',Mica:'nod',pip:'wave'},
    beats:[[.54,'Mica','look'],[.93,'Rover','plan','这里，留一扇亮着的窗。'],[3.29,'Mica','yes','好。给晚归的人留着。'],[5.06,'Rover','yes']]},
  {name:'rhythm',walk:2.55,stay:5.95,paths:{Kite:'compare',Skiff:'patrol',pip:'aside'},
    beats:[[.76,'Skiff','wave','听得出我敲了几下吗？'],[3.31,'Kite','drum','两下。再快一点试试。'],[4.94,'Skiff','yes']]},
  {name:'signal',walk:2.87,stay:6.25,paths:{Wisp:'library',Relay:'reel'},
    beats:[[.93,'Wisp','tune','听，窗外的列车又来了。'],[3.27,'Relay','sketch','别动，我给它画条光轨。'],[5.22,'Wisp','yes']]},
  {name:'mirror',walk:2.08,stay:5.98,paths:{Kite:'listen',Mica:'glance',pip:'perch'},
    beats:[[.79,'Kite','wave','皮普，能转出这个形状吗？'],[3.15,'pip','flip','我只能画个圈！'],[4.31,'Mica','laugh']]},
  {name:'draft',walk:4.85,stay:6.58,paths:{Rover:'ink',Relay:'meet'},
    beats:[[.8,'Relay','point','这条线，沿着铁路走？'],[3.15,'Rover','plan','过桥后再拐个弯。'],[4.59,'Relay','yes']]},
  {name:'radio',walk:4.63,stay:6.1,paths:{Wisp:'dock',Forge:'lathe'},
    beats:[[.82,'Wisp','tune','歇一会儿？我帮你听着。'],[3.23,'Forge','stretch','那我松松这只老夹子。'],[5.27,'Wisp','yes']]}
]
export const acts={
  Mica:['wave','look','yes','no','laugh','stretch'],
  Wisp:['wave','tune','peek','yes','no','loop'],
  Forge:['wave','inspect','stretch','yes','no'],
  Relay:['wave','point','sketch','yes','no','rewind'],
  Skiff:['wave','peek','spring','yes','no','salute'],
  Rover:['wave','plan','yes','no','walk'],
  Kite:['wave','drum','shade','yes','no','curl'],
  pip:['flip','peek','yes','no','orbit','bow']
}
const lengths={plan:4.6,walk:5.2,wave:2.55,flip:1.55,loop:2.6}
const answers={
  proof:['把这盏灯放在桥边吧。','好，让车站也看得见。'],
  rhythm:['猜猜这是谁的脚步声？','米卡的。你少敲了一下。'],
  signal:['听见了吗？涨潮了。','那我补一笔浪花。'],
  mirror:['我们谁先眨眼谁就输。','我只有一只眼，也算吗？'],
  draft:['我把街角留白了。','正好，把路牌放在这里。'],
  radio:['夹子又响了？','帮我听听哪边缺油。']
}
export function rounds({emote,say,quiet,random=Math.random}){
  let scene=null,walk=0,held=0,beat=0,back=false,cut=false,next=idleWait,solo=3.1
  let home=null,elapsedHome=0
  const order=[0,1,2,3,4,5]
  let last=-1,want=false,lastSolo='',cycle=0,line=0
  const cursor={},actions={}
  function action(id,name){
    // A spontaneous pose may begin after this tick's update loop. It is
    // sampled immediately by the flight and joint rigs, including frame 0.
    actions[id]={name,t:0,u:0,amount:0,span:lengths[name]??2.23}
    emote(id,name)
  }
  function stop(){
    want=false;next=idleWait;solo=3
    if(!scene||cut)return
    quiet()
    back=cut=true
    for(const id of Object.keys(scene.paths)){
      delete actions[id]
      emote(id,'return')
    }
  }
  function manual(id,name){
    stop()
    const list=acts[id]
    if(!list)return
    const index=cursor[id]??0
    if(!name)cursor[id]=(index+1)%list.length
    action(id,name||list[index])
  }
  function start(){
    if(!order.length){
      cycle++
      order.push(...visits.map((_,i)=>i))
      for(let j=order.length-1;j>0;j--){
        const k=Math.floor(random()*(j+1));[order[j],order[k]]=[order[k],order[j]]
      }
      if(order[0]===last)order.push(order.shift())
    }
    last=order.shift()
    scene=visits[last];walk=held=beat=line=elapsedHome=0;back=cut=want=false;home=null
  }
  function tick(dt,available){
    for(const [id,a] of Object.entries(actions)){
      a.t+=dt
      a.u=Math.min(1,a.t/a.span)
      a.amount=Math.sin(Math.PI*a.u)**2
      if(a.t>=a.span)delete actions[id]
    }
    if(!available)stop()
    if(available&&!scene){
      next-=dt;solo-=dt
      if(want||next<1e-8)start()
      else if(solo<=0){
        const exclude=Object.keys(visits[order[0]??0].paths)
        const options=Object.keys(acts).filter(id=>id!==lastSolo&&!exclude.includes(id))
        const id=options[Math.floor(random()*options.length)]
        const list=acts[id].filter(k=>!['wave','plan','walk','no'].includes(k))
        action(id,list[Math.floor(random()*list.length)])
        lastSolo=id;solo=3.2+random()*2.2
      }
    }
    const paths={}
    if(scene){
      if(!back){
        walk=Math.min(scene.walk,walk+dt)
        if(walk===scene.walk)held+=dt
        const elapsed=held+walk-scene.walk
        while(beat<scene.beats.length&&elapsed>=scene.beats[beat][0]-.67){
          const [,id,name,text]=scene.beats[beat++]
          action(id,name)
          if(text)say(id,cycle%2?answers[scene.name][line++]:text,2.28)
        }
        if(held>=scene.stay)back=true
      }
      const rover=scene.paths.Rover
      if(back){
        if(rover&&!home)home=hiking[rover].back(walk/scene.walk)
        elapsedHome+=dt*(cut?1.94:1)
        walk=Math.max(0,walk-dt*(cut?2.16:1.13))
      }
      if(walk===0&&back&&(!home||elapsedHome>=home.seconds)){
        scene=null;next=idleWait;solo=1.46
      }else{
        const u=walk/scene.walk
        const p=u<.12?u*u/.2112:u>.88?1-(1-u)*(1-u)/.2112:(u-.06)/.88
        for(const [id,name] of Object.entries(scene.paths)){
          if(id==='Rover'&&home){
            const fraction=Math.min(1,elapsedHome/home.seconds)
            paths[id]=stepPose(home,home.start+(home.count-home.start)*fraction,routes[name][1])
            continue
          }
          if(!u&&back)continue
          const path=travel(name,id==='Rover'?u:p)
          path.speed=id==='Rover'||!back?1:-1
          paths[id]=path
        }
      }
    }
    return {paths,actions,visit:scene?.name||'',returning:back&&!!scene,remaining:available&&!scene?Math.max(0,next):null}
  }
  return {tick,manual,stop,request(){if(scene)stop();want=true}}
}
