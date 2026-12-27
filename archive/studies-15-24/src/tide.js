import {rise,span} from './engine/projection.js'

const {sin,cos,PI}=Math,tau=2*PI
const pair=['L','R']
const parts=(root,prefix)=>key=>root.getObjectByName(prefix+key)
const pulse=t=>span(t,0,.36,.6,1)
const blink=u=>span(u,.11,.13,.14,.16)+span(u,.717,.732,.751,.779)
// The three cues in a reel also play independently from the same neutral pose.
const cue=(key,u,name,index)=>key==='demo'?3*u-index:key===name?u:0

function koi(root){
  const node=parts(root,'Koi'),body=node('Body')
  const links=[0,1,2].map(i=>node('Link'+i))
  const sides=pair.map(k=>({fin:node('Fin'+k),eye:node('Eye'+k),fan:node('Fan'+k),thread:node('Whisker'+k)}))
  return (key,u)=>{
    const p=tau*u,q=(key==='demo'?9:4)*p
    const sniff=cue(key,u,'nuzzle',0),sweep=cue(key,u,'sweep',1),roll=cue(key,u,'roll',2)
    const nib=pulse(sniff),flourish=pulse(sweep),twirl=rise(roll,.18,.87)
    const curl=flourish*sin(sweep*tau)
    body.position.set(.059*sin(p*2),1.34+.113*sin(q)+.297*nib+.148*pulse(roll),.085+.155*nib)
    body.rotation.set(.06*sin(q-.59)-.141*nib+.066*nib*sin(12*PI*sniff)-.148*sin(tau*twirl),
      .112*sin(p*2)+.62*nib-.189*curl,.086*sin(q+.44)+.22*curl+twirl*tau,'YXZ')
    for(const [i,link] of links.entries()){
      link.rotation.set(.082*sin(q-.62*i)+.095*flourish,.172*sin(q-1.1-i*.81)+.349*curl,.04*sin(q-i*.811))
    }
    for(const [i,{fin,eye,fan,thread}] of sides.entries()){
      const s=i?1:-1
      eye.scale.y=1-.912*blink(u)
      fin.rotation.set(.234*sin(q-1)+.335*nib,-s*(.135+.206*sin(q)+.287*flourish),s*.131*cos(q))
      fan.rotation.set(s*(.155*flourish-.119+.114*sin(q-2.8)),.286*sin(q-3.4)+.333*curl,.073*cos(q))
      thread.rotation.set(.088*sin(q+.42)-.131*nib,.107*s*sin(q-1.),s*(.061*cos(q)+.108*nib))
    }
  }
}

function manta(root){
  const node=parts(root,'Manta'),body=node('Body')
  const links=[0,1,2,3,4].map(i=>node('Link'+i))
  const sides=pair.map(k=>({wing:node('Wing'+k),tip:node('Tip'+k),eye:node('Eye'+k),horn:node('Horn'+k)}))
  return (key,u)=>{
    const p=tau*u,q=p*(key==='demo'?4:2)
    const bank=cue(key,u,'bank',0),fold=cue(key,u,'fold',1),dive=cue(key,u,'dive',2)
    const cork=pulse(bank)*sin(bank*tau),hug=pulse(fold),swoop=pulse(dive)*sin(dive*tau)
    body.position.set(-.317*cork,1.36+.14*sin(q-.88)-.288*swoop-.201*hug-.32*pulse(bank),.182+.353*pulse(dive))
    body.rotation.set(.172+.125*cos(q)+.427*sin(dive*tau+.87)*pulse(dive)+.14*hug,
      -.421*cork+.073*sin(p),.069*cos(p*2)+.598*cork,'YXZ')
    for(const [i,{wing,tip,eye,horn}] of sides.entries()){
      const s=i?1:-1
      const glide=(1-hug)*(1-.683*Math.abs(cork))
      wing.rotation.z=s*((.123+.439*sin(q))*glide+.915*hug-.201*swoop)
      tip.rotation.z=s*((.034+.508*sin(q-.967))*glide+1.315*hug)
      eye.scale.y=(1-.864*blink(u))*(1-.795*hug)
      eye.rotation.z=-.169*s*hug
      horn.rotation.set(-.179*cos(q-1.04)-.588*hug,.185*s*cos(q+.3)+.11*cork,0)
    }
    for(const [i,link] of links.entries()){
      link.rotation.set(.126*sin(q-.46*i-1.3)+.231*hug,.138*cos(q*.5-.51*i)+.207*cork,0)
    }
  }
}

function nautilus(root){
  const node=parts(root,'Nautilus'),cab=node('Cab')
  const sides=pair.map(k=>({neck:node('Neck'+k),lens:node('Lens'+k),pupil:node('Pupil'+k),
    arm:node('Arm'+k),claw:node('Claw'+k),jaw:node('Jaw'+k)}))
  return (key,u)=>{
    const p=tau*u,q=p*(key==='demo'?5:2)
    const peek=cue(key,u,'peek',0),snap=cue(key,u,'snap',1),duck=cue(key,u,'duck',2)
    const look=pulse(peek)*sin(peek*tau),guard=span(duck,.106,.263,.757,.943)
    const hide=span(duck,.201,.398,.51,.736),show=pulse(snap)
    const click=span(snap,.213,.281,.367,.421)+span(snap,.443,.538,.618,.669)
    cab.position.set(.067*look,-.063*hide+.018*sin(q),.488-.259*hide+.046*show)
    cab.rotation.set(.032*cos(q)+.146*guard,.122*look,.073*look)
    for(const [i,{neck,lens,pupil,arm,claw,jaw}] of sides.entries()){
      const s=i?1:-1,greet=show*(i?1:.19)
      neck.position.y=.289-.039*guard+.057*pulse(peek)*s
      neck.rotation.set(.044*cos(q+s*.39)+1.106*guard,0,-s*(.173+.041*sin(q+s*.41))-.348*look)
      lens.rotation.set(-.118-1.035*guard,.334*look-.124*s,.108*s)
      pupil.position.x=.035*look
      pupil.scale.y=1-.772*Math.max(blink(u),hide)
      arm.position.z=.108+.066*hide
      arm.rotation.set(.066-.071*cos(q+.871*s)-.463*greet+.146*guard,.151*s-.182*s*guard,0)
      claw.rotation.set(-.211-.313*greet-.293*guard+.054*sin(q+s),-s*(.257+.233*guard),-.253*s+.311*s*greet)
      jaw.rotation.y=-s*(.242+.091*cos(q+s*.761)+.756*greet-.96*click*(i?1:.19)-.091*guard)
    }
  }
}

export const tide=[
  {id:'Koi',name:'锦灯',role:'机械鲤',angle:.967,focus:1.38,rig:koi,clips:[
    ['demo','连播',9,'锦灯抬头试探，摆开扇尾，沿着脊背的铜轴翻一圈。'],
    ['idle','悬游',4,'看胸鳍划水，摆动一节节传到尾尖。'],
    ['nuzzle','探食',3,'灯须朝前，抬头轻啄两下。'],
    ['sweep','摆尾',3,'看三截关节发力，双扇张开。'],
    ['roll','翻身',3,'翻过瓷白的肚皮，再慢慢回正。']
  ]},
  {id:'Manta',name:'云帆',role:'星光鳐',angle:.28,focus:1.4,distance:7.01,rig:manta,clips:[
    ['demo','连播',9,'云帆侧身划过弧线，收起星图翼，再俯冲拉升。'],
    ['idle','滑翔',4,'折翼上的星图随波起伏，尾灯跟在后面。'],
    ['bank','压弯',3,'一侧翼尖压低，扫过左舷再回右舷。'],
    ['fold','合翼',3,'翼梢向内折，悄悄眯起眼睛。'],
    ['dive','俯冲',3,'先低头俯冲，再迎风抬起头鳍。']
  ]},
  {id:'Nautilus',name:'岩卷',role:'寄居蟹',angle:.526,focus:1.28,center:1.09,distance:6.29,rig:nautilus,clips:[
    ['demo','连播',9,'岩卷先打量你，亮出大钳，接着缩到壳口。'],
    ['idle','守望',4,'两只眼梗交替探路，大小钳一开一合。'],
    ['peek','探头',3,'伸长眼梗，左右张望。'],
    ['snap','夹两下',3,'举起大钳，咔嗒，咔嗒。'],
    ['duck','缩壳',3,'收起眼梗，以双钳护住壳口，再慢慢探出来。']
  ]}
]
