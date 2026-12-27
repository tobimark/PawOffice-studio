import * as T from 'three'

// Every gesture is addressed in normalized time, including the settling motion.
// Demo runs three gestures in sequence. No state is carried over from a seek.
const {sin,cos,PI}=Math,tau=PI*2
const clamp=t=>Math.max(0,Math.min(1,t))
const ease=t=>(t=clamp(t),t*t*(3-2*t))
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const hold=(t,a=.06,b=.31,c=.68,d=.96)=>ramp(t,a,b)-ramp(t,c,d)
const phase=(key,name,u,order)=>key==='demo'?clamp(u*3-order):key===name?u:0
const blink=u=>1-.95*(hold(u,.223,.249,.256,.278)+hold(u,.671,.694,.702,.726))
const pair=(get,id)=>['L','R'].map(s=>get(id+s))

// Keep the hanging weight vertical in stage space and add a small pendulum arc.
function hang(item,root,x,z){
  item.rotation.set(x,0,z)
  inv.identity()
  for(let o=item.parent;o!==root;o=o.parent)inv.premultiply(o.quaternion)
  item.quaternion.premultiply(inv.invert())
}
const inv=new T.Quaternion()
function brine(root){
  const get=id=>root.getObjectByName(id)
  const suit=get('Suit'),helm=get('Helm'),eyes=get('Eyes'),gauge=get('Needle')
  const arms=pair(get,'Arm'),fists=pair(get,'Fist'),anchor=get('Anchor')
  const bubbles=Array.from({length:7},(_,i)=>get('Bubble'+i))
  const lamp=new T.SpotLight(0xffbd6a,0,2.03,.42,.61,1)
  lamp.position.set(.143,-.339,.109)
  lamp.target.position.set(.255,-1.31,.109)
  fists[1].add(lamp,lamp.target)
  return (key,u)=>{
    const t=tau*u*(key==='demo'?3:1)
    const a=phase(key,'sweep',u,0),b=phase(key,'haul',u,1),c=phase(key,'vent',u,2)
    const sweep=hold(a),turn=sin(tau*a)*sweep
    const lift=hold(b,.19,.43,.66,.91),dip=hold(b,.04,.16,.18,.34)
    const relief=hold(c)
    suit.position.y=.592+.017*sin(t)-.048*dip+.023*lift
    suit.rotation.set(.03*sin(t-.3)+.137*dip-.1*lift,.128*sweep+.198*turn-.154*lift,.04*sin(t)-.042*lift)
    helm.rotation.set(.042*cos(t)+.12*lift-.143*relief,.075*sin(t)+.254*sweep+.31*turn-.26*lift,-.096*relief-.048*lift,'YXZ')
    eyes.scale.y=blink(u+.114)*(1-.44*relief)
    eyes.position.x=.021*turn-.022*lift
    gauge.rotation.z=1.12+.18*cos(t)+.31*lift-2.16*relief+.094*relief*sin(11*t)
    arms[0].rotation.set(-.39-.458*lift-.099*dip,0,-.204-.195*lift)
    fists[0].rotation.x=-.951+.037*cos(t)-.244*lift-.088*dip
    hang(anchor,root,.047*sin(t)+.217*lift*sin(2*t),.042*cos(t)+.178*lift*cos(2*t))
    anchor.position.set(0,-.051,.096).applyQuaternion(anchor.quaternion)
    anchor.position.y-=.509
    arms[1].rotation.set(-.094+.066*cos(t)-.487*sweep,-.14*turn,.218+.317*sweep+.306*turn)
    fists[1].rotation.set(-.443-.238*sweep,.13*sweep,.104+.12*turn)
    lamp.intensity=3.82*hold(a,.17,.21,.782,.852)
    for(let i=0;i<bubbles.length;i++){
      const v=clamp((c-.078*i-.064)/.418),o=bubbles[i]
      o.visible=v>0&&v<1
      o.scale.setScalar((.51+.215*(i%3))*hold(v,.01,.28,.67,1))
      o.position.set(-.324-.303*v+.062*sin(tau*v+i),.604+.479*v*v,.063+.125*v)
      o.rotation.y=.31-helm.rotation.y
    }
  }
}

function poppy(root){
  const get=id=>root.getObjectByName(id)
  const coat=get('Coat'),head=get('Head'),letter=get('Letter'),wind=get('Key')
  const ears=pair(get,'Ear'),eyes=pair(get,'Eye'),arms=pair(get,'Arm')
  const hands=pair(get,'Hand'),legs=pair(get,'Leg')
  return (key,u)=>{
    const t=tau*u*(key==='demo'?3:1)
    const a=phase(key,'leap',u,0),b=phase(key,'deliver',u,1),c=phase(key,'hello',u,2)
    const push=hold(a,.021,.148,.171,.238),land=hold(a,.593,.672,.721,.871)
    const v=clamp((a-.211)/.431),jump=4*v*(1-v)
    const bend=push+land
    const show=hold(b,.087,.292,.682,.931),present=hold(b,.327,.478,.597,.777)
    const wave=hold(c),sway=sin(3*tau*c)*wave
    const bounce=.012*sin(t*2)-.067*bend+.293*jump
    coat.position.y=.417+bounce
    coat.rotation.set(.096*bend-.067*jump,.079*sin(t)-.178*show,-.069*wave+.037*cos(t),'YXZ')
    wind.rotation.z=t*2+ease(a)*tau
    head.rotation.set(.042*sin(t)+.081*show-.144*jump,-.084*sin(t)+.197*present,-.083*cos(t)+.133*wave+.084*show,'YXZ')
    for(let i=0;i<2;i++){
      const s=i?1:-1,ear=ears[i],leg=legs[i]
      ear.rotation.set(.12*sin(t*2-.71+i)+.43*jump-.254*bend,.082*s,-s*(.228+.101*sin(t+i)+.342*bend+.222*wave+.417*show*i),'YXZ')
      eyes[i].scale.y=blink(u+.037)*(1-(i?.095:.954)*hold(c,.33,.382,.484,.572))
      leg.position.y=-(bounce-.293*jump)-.17*s*sin(coat.rotation.z)+.082*jump*i
      leg.rotation.set(-coat.rotation.x+s*.654*jump,-coat.rotation.y,-coat.rotation.z,'ZXY')
    }
    arms[0].rotation.set(-.155-.733*show+.079*cos(t),0,-.573-.486*jump+.124*show)
    hands[0].rotation.x=-.549-.721*show+.644*present
    hang(letter,root,-.159+.145*show,-.282+.099*sin(t)+.247*show)
    letter.rotateY(.231+.092*present)
    letter.position.set(.005,-.066,.132).applyQuaternion(letter.quaternion)
    letter.position.y-=.239
    arms[1].rotation.set(-.115-.544*wave,0,.755+.527*jump+1.256*wave+.164*sway)
    hands[1].rotation.set(-.129,0,.42*wave+.343*sway)
  }
}

function wick(root){
  const get=id=>root.getObjectByName(id)
  const cloak=get('Cloak'),head=get('Mask'),tail=get('Tail'),lamp=get('Lamp'),moth=get('Moth')
  const ears=pair(get,'Ear'),eyes=pair(get,'Eye'),paws=pair(get,'Paw'),wings=pair(get,'Wing')
  const light=new T.PointLight(0xff932e,.73,1.37,1.55)
  light.position.y=-.455
  lamp.add(light)
  const perch=new T.Vector3()
  return (key,u)=>{
    const t=tau*u*(key==='demo'?3:1)
    const a=phase(key,'raise',u,0),b=phase(key,'flutter',u,1),c=phase(key,'flick',u,2)
    const shine=hold(a),visit=hold(b),swing=hold(c),catchLight=shine+.54*visit
    cloak.position.y=.535+.011*sin(t)
    cloak.rotation.y=.057*sin(t)+.186*shine-.112*visit-.255*swing
    head.rotation.set(.027*cos(t)+.181*shine-.185*visit,.113*cos(t)+.257*shine+.528*visit-.546*swing,.056*sin(t)+.196*visit+.138*swing,'YXZ')
    tail.rotation.set(.036*cos(t),.254*sin(t)+.294*swing*sin(tau*c*2),-.082-.109*sin(t)-.686*swing,'YXZ')
    paws[0].rotation.set(-.46-.39*visit,0,-.54-.57*visit-.25*swing)
    paws[1].rotation.set(-.713-.949*catchLight,0,.594+.193*catchLight+.052*sin(t),'ZXY')
    hang(lamp,root,.086*sin(t)+.228*sin(t*2)*catchLight,.092*cos(t)+.161*cos(t*2)*catchLight)
    light.intensity=.377+.141*sin(t)+1.136*catchLight
    const flight=hold(b,.016,.16,.798,.978)
    // Keep the moth on the lantern rim between flights. It follows the
    // hanging lamp even when seeking straight to the middle of a gesture.
    perch.set(.122,-.221,.054)
    for(let o=lamp;o!==root;o=o.parent)perch.applyQuaternion(o.quaternion).add(o.position)
    moth.position.set(1.038+.216*cos(b*tau*1.5),1.446+.437*sin(b*PI)+.162*sin(3*tau*b),.461+.177*sin(tau*b))
      .lerp(perch,1-flight)
    moth.position.x+=flight*(1-flight)*.46
    moth.rotation.set(-.265,-.27+.332*sin(t),.351*cos(t*2))
    for(let i=0;i<2;i++){
      const s=i?1:-1
      ears[i].rotation.z=s*(.035*sin(t*2)+.276*swing*(i?.41:1))
      eyes[i].scale.y=blink(u-.119)*(1-.642*swing+.086*visit)
      wings[i].rotation.y=s*((1-flight)*(.99+.12*sin(t*2))+flight*(.17+1.05*sin(16*tau*b)))
    }
  }
}

export const sailors=[
  {id:'Brine',name:'盐叔',role:'打捞员',rig:brine,clips:[
    ['demo','连播',9,'盐叔扫过海床，沉肩提锚，从铜盔上方排出一串气泡。'],
    ['idle','换气',4,'两只铅靴稳稳扎地，压力表的指针随呼吸摆动。'],
    ['sweep','扫灯',4,'转动腕灯，用一束暖光探路。'],
    ['haul','提锚',3,'先屈身再发力，铁锚在手里晃了两下。'],
    ['vent','排气',3,'注意胸前的压力表和铜盔顶端的排气阀。']
  ]},
  {id:'Poppy',name:'柚子',role:'邮差',rig:poppy,focus:1.528,clips:[
    ['demo','连播',9,'柚子跳上站台，递出封蜡信，再挥爪道别。'],
    ['idle','上弦',4,'从背后看发条钥匙匀速转动。'],
    ['leap','起跳',3,'两耳一沉，蹬地跳起，落地时收腿缓冲。'],
    ['deliver','递信',3,'举起信封，转出正面的四芒星邮戳。'],
    ['hello','挥爪',3,'侧头挥爪，悄悄眨一下眼。']
  ]},
  {id:'Wick',name:'小芯',role:'巡夜人',rig:wick,focus:1.565,clips:[
    ['demo','连播',9,'小芯提起灯，看灯蛾扑动翅膀，忽然回头甩尾。'],
    ['idle','守夜',4,'灯笼沿着提环轻晃，暖光落在斗篷上。'],
    ['raise','提灯',3,'低头照路，灯笼在爪子下方来回荡。'],
    ['flutter','引蛾',3,'一只灯蛾飞近，小芯歪头望着它。'],
    ['flick','甩尾',3,'耳朵竖起来，尾尖在身后高高扬起。']
  ]}
]
