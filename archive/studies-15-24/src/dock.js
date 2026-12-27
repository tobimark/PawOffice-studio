import {span} from './engine/projection.js'

const {PI,sin,cos}=Math
const tau=2*PI
const parts=(root,prefix,keys)=>Array.from(keys,key=>root.getObjectByName(prefix+key))

function courier(root){
  const get=name=>root.getObjectByName(name)
  const base=get('Chassis'),cab=get('Cab'),beacon=get('Beacon'),smile=get('Smile')
  const eyes=parts(root,'Pupil','LR'),brows=parts(root,'Brow','LR')
  const arms=get('Arms'),fork=get('Fork'),cylinder=get('Hydraulic'),piston=get('Piston')
  const stems=parts(root,'Stem','LMR')
  const blooms=Array.from('LMR',letter=>parts(root,'Bloom'+letter,'0123456'))
  for(const flower of blooms)for(const petal of flower)petal.rotation.order='ZXY'
  const tread=parts(root,'Tread',Array.from({length:28},(_,j)=>j)),wheels=parts(root,'Hub','012')
  const radius=.268,run=.91,length=2*run+tau*radius
  function travel(offset){
    base.position.z=offset
    for(const wheel of wheels)wheel.rotation.x=offset/.236
    // Two straight tangent runs joined by semicircles. The bottom run
    // travels backwards by the same distance the chassis moves forward.
    for(const [j,link] of tread.entries()){
      const p=(length*(1+j/tread.length)+offset)%length
      let a,z
      if(p<run){a=0;z=p-run/2}
      else if(p<run+PI*radius){a=(p-run)/radius;z=run/2}
      else if(p<2*run+PI*radius){a=PI;z=1.5*run+PI*radius-p}
      else{a=PI+(p-2*run-PI*radius)/radius;z=-run/2}
      link.rotation.x=a
      link.position.set(0,.307+radius*cos(a),z-.262+radius*sin(a))
    }
  }
  return (key,u)=>{
    const phase=u*tau,all=key==='demo'
    const roll=key==='roll'||all,raise=key==='lift'||all,flower=key==='bloom'||all
    const t=all?u*9:key==='roll'?u*3.5:key==='lift'?1.8+u*7.2:key==='bloom'?u*9:-1
    const back=roll?span(t,.21,.95,1.17,2.16):0
    const advance=roll?span(t,1.18,2.22,2.38,3.13):0
    travel(-.312*back+.124*advance)
    const heave=raise?span(t,2.28,3.82,6.75,8.23):0
    const push=raise?span(t,2.12,2.52,2.85,3.71):0
    const ease=raise?span(t,7.94,8.26,8.3,8.63):0
    const open=flower?span(t,3.56,4.73,6.05,7.45):0
    const bow=flower?span(t,4.61,5.28,5.48,6.03):0
    const a=.471-.398*heave+.061*push+.032*ease+.01*sin(phase*2)
    arms.rotation.x=a
    fork.position.set(0,.951-1.299*sin(a),-.368+1.299*cos(a))
    piston.position.set(0,.951-.756*sin(a),-.368+.756*cos(a))
    cylinder.rotation.x=piston.rotation.x=Math.atan2(.845-piston.position.y,piston.position.z+.773)
    const swish=sin(phase*(all?3:1)),check=sin(phase)
    cab.rotation.set(.092+.033*swish+.19*push-.19*heave+.21*bow+.123*ease,
      .216*check+.279*back-.116*advance,.063*check-.135*bow-.05*push,'YXZ')
    beacon.rotation.y=phase*(all?6:3)
    const blink=span(u,.137,.146,.15,.16)+span(u,.842,.849,.855,.867)
    for(let i=0;i<2;i++){
      const s=i*2-1
      eyes[i].scale.y=(1-.59*push-.52*open)*(1-.92*blink)
      eyes[i].position.set(.242*s+.04*check,.013-.051*push-.028*bow,.515)
      brows[i].rotation.z=s*(.067+.38*push-.222*open-.139*back)
      brows[i].position.y=.168-.067*push+.026*heave-.024*s*back
    }
    smile.scale.set(.72+.6*open+.25*heave,1+.29*open-1.83*push,1)
    for(let i=0;i<3;i++){
      const bloom=flower?span(t,3.2+i*.22,3.98+i*.22,6.65+i*.22,7.58+i*.22):0
      const stem=stems[i]
      stem.rotation.set(.158+.097*swish+.522*bow-.26*heave+.245*advance,
        .203*check,.116*(1-i)+.098*sin(phase*3+i)+.16*push)
      stem.scale.setScalar(.75+.28*bloom+.09*(i===1))
      for(const petal of blooms[i])petal.rotation.x=.715-1.255*bloom
    }
  }
}

function photographer(root){
  const get=name=>root.getObjectByName(name)
  const body=get('Camera'),pivot=get('Turret'),shade=get('Shade'),eye=get('Finder')
  const lens=get('LensBoard'),focus=get('Barrel'),iris=get('Aperture'),bellows=get('Bellows')
  const photo=get('Print'),flash=get('Reflector')
  const feet=parts(root,'Stalk','012'),sleeves=parts(root,'Sleeve','012')
  let bulb
  flash.traverse(o=>{if(o.material?.name==='FlashLamp')bulb=o.material})
  return (key,u)=>{
    const all=key==='demo',phase=u*tau
    const t=all?u*9:key==='scan'?u*3.1:key==='snap'?u*6:key==='print'?u*9:-1
    const survey=all||key==='scan',snap=all||key==='snap',print=all||key==='print'
    const left=survey?span(t,.12,.86,1.08,1.88):0
    const right=survey?span(t,1.21,1.91,2.33,3.06):0
    const aim=snap?span(t,2.48,3.58,4.13,5.43):0
    const zoom=snap?span(t,2.55,3.36,3.45,3.77):0
    const click=snap?span(t,3.84,3.93,4.01,4.18):0
    const light=snap?span(t,3.85,3.93,3.98,4.22):0
    const wobble=snap?span(t,3.9,4.05,4.09,4.38):0
    const develop=print?span(t,4.84,6.2,7.55,8.64):0
    const bow=print?span(t,4.47,5.46,7.97,8.93):0
    const scan=sin(phase*(all?2:1))
    const y=1+.025*scan-.198*bow-.15*right+.044*left-.122*aim-.048*wobble
    // Shoes stay planted. The two concentric sections slide over one another.
    pivot.position.y=y
    const pitch=-Math.atan2(.62,y-.173)
    for(let i=0;i<3;i++){
      sleeves[i].position.y=y-.035
      sleeves[i].rotation.set(pitch,i*tau/3+PI,0,'YXZ')
      feet[i].quaternion.copy(sleeves[i].quaternion)
    }
    body.rotation.set(-.086+.042*scan-.177*left+.242*right+.104*aim-.165*wobble-.073*develop,
      .177*scan-.67*left+.816*right+.33*aim+.231*develop,
      -.063*scan-.196*right+.111*left+.075*develop,'YXZ')
    const stretch=.214+.104*right+.156*aim+.066*zoom+.028*scan
    bellows.scale.z=stretch
    lens.position.z=.391+stretch
    focus.rotation.z=-8*stretch
    iris.rotation.z=.31+1.26*click+.63*aim
    iris.scale.setScalar(1-.946*click-.186*aim)
    flash.position.y=1.362+.175*aim+.032*scan
    bulb.emissiveIntensity=2.16+26*light
    const blink=span(u,.17,.188,.191,.208)+span(u,.82,.832,.842,.863)
    eye.scale.y=(1-.944*click)*(1-.914*blink)
    eye.position.set(.051*scan+.032*(right-left),.929+.039*left-.038*right+.036*develop,.595)
    shade.rotation.z=.118*scan-.211*left+.151*right
    photo.position.y=.74+.574*develop
  }
}

export const dock=[
  {id:'Sprocket',name:'链斗',role:'装卸工',focus:1.62,angle:.492,distance:6.97,center:1.23,rig:courier,clips:[
    ['demo','连播',9,'链斗倒车找准位置，把雏菊举到眼前。花开了，它也笑了。'],
    ['idle','待机',4,'黄灯慢慢转动，头盔跟着视线轻轻摇晃。'],
    ['roll','倒车进位',4,'从侧面看履带沿着两端的导轮回转。'],
    ['lift','举高放稳',5,'活塞推出叉臂，托盘上的花箱始终保持水平。'],
    ['bloom','等花开',5,'三朵雏菊依次舒展花瓣，向链斗点头。']
  ]},
  {id:'Iris',name:'霓光',role:'摄影师',focus:1.84,angle:.31,distance:6.88,center:1.39,rig:photographer,clips:[
    ['demo','连播',9,'霓光左右取景，调整焦距、按下快门，洗出一张港口的晚霞。'],
    ['idle','待机',4,'看取景窗里的眼睛，再看看镜头上的刻度。'],
    ['scan','找角度',4,'脚架一高一低，转向两侧寻找合适的构图。'],
    ['snap','对焦快门',4,'从侧面看皮腔伸长。眼睛闭上的那一刻，镁灯一闪。'],
    ['print','冲印',5,'从顶部送出一张小小的灯塔照片，点「正面」看海上的倒影。']
  ]}
]
