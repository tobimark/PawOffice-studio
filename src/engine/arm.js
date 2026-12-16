import * as T from 'three'
import {ColladaLoader} from 'three/addons/loaders/ColladaLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// J-07 cartridge exchanger. Metres, Y-up. The six binding targets are parsed
// by ColladaLoader, including both prismatic jaw slides and the wrist servo.
const A = .785, B = .705, shoulder = .53, drop = .373
const joints = [
  ['JYaw', '0 1 0', -137, 82, '0 0 0'],
  ['JLuff', '0 0 1', -8, 144, '0 '+shoulder+' 0'],
  ['JBend', '0 0 1', -154, 0, A+' 0 0'],
  ['JLevel', '0 0 1', -115, 115, B+' 0 0'],
  ['JLeft', '-1 0 0', 0, .185, '0 0 0', true],
  ['JRight', '1 0 0', 0, .185, '0 0 0', true]
]
function node(i, content = '') {
  const [id, axis, , , origin, slide] = joints[i]
  return '<node id="'+id+'" name="'+id+'"><translate>'+origin+'</translate>'+
    (slide ? '<translate sid="move_'+id+'">0 0 0</translate>' : '<rotate sid="move_'+id+'">'+axis+' 0</rotate>')+
    content+'</node>'
}
export const armDAE = `<?xml version="1.0" encoding="UTF-8"?>
<COLLADA xmlns="http://www.collada.org/2008/03/COLLADASchema" version="1.5.0">
<asset><unit name="meter" meter="1"/><up_axis>Y_UP</up_axis></asset>
<library_visual_scenes><visual_scene id="Yard">${node(0,node(1,node(2,node(3,node(4)+node(5)))))}</visual_scene></library_visual_scenes>
<library_kinematics_models>
<kinematics_model id="Exchange"><technique_common>
${joints.map(([id,axis,lo,hi,,slide])=>{
  const kind=slide?'prismatic':'revolute'
  return `<joint sid="${id}"><${kind} sid="axis" name="${id}">
    <axis>${axis}</axis><limits><min>${lo}</min><max>${hi}</max></limits>
  </${kind}></joint>`
}).join('\n')}
</technique_common></kinematics_model>
</library_kinematics_models>
<library_kinematics_scenes><kinematics_scene id="Machine"><instance_kinematics_model url="#Exchange"/></kinematics_scene></library_kinematics_scenes>
<scene><instance_visual_scene url="#Yard"/><instance_kinematics_scene url="#Machine">
${joints.map(([id])=>`<bind_joint_axis target="${id}/move_${id}"><axis><param>inst_${id}_axis</param></axis><value><float>0</float></value></bind_joint_axis>`).join('\n')}
</instance_kinematics_scene></scene></COLLADA>`

const {PI, sin, cos, atan2, acos, hypot} = Math
const silver=0x9ca9ae, nickel=0x627379, bone=0xe6dbb9, oil=0x18202b, iron=0x394550
const dark=0x0b121d, gold=0xffb526, rust=0xba510d, ochre=0xe8890f, red=0xce361e, blue=0x246574
const mint=-0x48ffd8, amber=-0xff7518, ice=-0xeaffff
const V = (x,y,z)=>new T.Vector3(x,y,z)
const sockets=[[-.254,.672],[.825,.34]]
const height=.238

// Merge all fixed details of a given joint into one coloured shell and
// one optional emission layer. Only the six rigid joints are animated.
function manufacture(wear) {
  const solids=new T.MeshStandardMaterial({vertexColors:true,metalness:.39,roughness:.43})
  solids.name='Armour'
  const lights=new T.MeshBasicMaterial({vertexColors:true})
  const buckets=new Map()
  function bake(parent, geom, rgb, x=0,y=0,z=0, angle=0, rx=0, ry=0) {
    if(!buckets.has(parent))buckets.set(parent,[[],[]])
    const g=geom.index ? geom.toNonIndexed() : geom
    g.deleteAttribute('uv')
    g.rotateX(rx).rotateY(ry).rotateZ(angle).translate(x,y,z)
    const col=new T.Color(Math.abs(rgb)), v=g.getAttribute('position')
    if(rgb<0)col.multiplyScalar(2.5)
    const arr=new Float32Array(v.count*3),uv=new Float32Array(v.count*2)
    for(let i=0;i<v.count;i++){
      col.toArray(arr,i*3)
      const a=v.getX(i),b=v.getY(i),c=v.getZ(i)
      uv[i*2]=.88*a+.65*c+.25*b
      uv[i*2+1]=1.06*b-.52*c+.18*a
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setAttribute('color',new T.BufferAttribute(arr,3))
    buckets.get(parent)[rgb<0?1:0].push(g)
  }
  function kit(parent) {
    function box(rgb,x,y,z,w,h,d,r=0,a=0) {
      if(!r){bake(parent,new T.BoxGeometry(w,h,d),rgb,x,y,z,a);return}
      const b=Math.min(.008,d*.22,r*.5),u=w*.5-b,v=h*.5-b
      const k=Math.min(r,u*.92,v*.92)
      const path=new T.Shape()
      path.moveTo(-u+k,-v)
      path.lineTo(u-k,-v);path.lineTo(u,-v+k)
      path.lineTo(u,v-k);path.lineTo(u-k,v)
      path.lineTo(-u+k,v);path.lineTo(-u,v-k)
      path.lineTo(-u,-v+k);path.closePath()
      const g=new T.ExtrudeGeometry(path,{depth:d-b*2,bevelSize:b,bevelThickness:b,bevelSegments:1})
      g.translate(0,0,b-d*.5)
      bake(parent,g,rgb,x,y,z,a)
    }
    function disk(rgb,x,y,z,r,h,front=true,n=24,r2=r) {
      bake(parent,new T.CylinderGeometry(r,r2,h,n),rgb,x,y,z,0,front?PI*.5:0)
    }
    function tube(rgb,width,...p) {
      const curve=new T.CatmullRomCurve3(p.map(v=>V(...v)))
      bake(parent,new T.TubeGeometry(curve,Math.max(8,p.length*4),width,8,false),rgb)
    }
    function hub(x,y,r,z) {
      disk(iron,x,y,0,r,z*2)
      for(const side of [-1,1]){
        disk(oil,x,y,side*(z+.009),r*.92,.026)
        disk(nickel,x,y,side*(z+.025),r*.764,.017)
        disk(dark,x,y,side*(z+.036),r*.67,.016)
        disk(ochre,x,y,side*(z+.046),r*.472,.015)
        disk(oil,x,y,side*(z+.054),r*.345,.015, true,12)
        disk(silver,x,y,side*(z+.065),r*.19,.01,true,6)
        for(let j=0;j<6;j++){
          const a=j*PI/3
          disk(silver,x+r*.823*cos(a),y+r*.823*sin(a),side*(z+.024),r*.057,.013,true,6)
        }
      }
    }
    return {box,disk,tube,hub}
  }
  function finish() {
    for(const [parent,layers] of buckets){
      layers.forEach((list,k)=>{
        if(!list.length)return
        const part=new T.Mesh(mergeGeometries(list),k?lights:solids)
        part.name=parent.name+(k?'Glow':'Shell')
        part.castShadow=part.receiveShadow=!k
        parent.add(part)
      })
    }
    buckets.clear()
  }
  return {kit,finish}
}

function plinth({box,disk,tube}) {
  box(oil,.27,-.434,.078,1.58,.761,1.476,.052)
  box(blue,.27,-.423,.099,1.53,.633,1.468,.044)
  box(iron,.27,-.086,.092,1.636,.135,1.55,.032)
  box(nickel,.27,-.013,.092,1.6,.026,1.515,.008)
  box(oil,.27,-.11,.868,1.51,.067,.027)
  for(let i=0;i<14;i++)box(i%2?oil:gold,-.432+i*.036,-.104,.884,.028,.058,.012,0,-.52)
  box(mint,.736,-.099,.883,.382,.018,.016)
  for(let i=0;i<2;i++){
    const x=-.067+i*.674
    box(oil,x,-.433,.839,.64,.509,.043,.037)
    box(iron,x,-.433,.866,.602,.465,.026,.026)
    box(nickel,x,-.263,.887,.28,.044,.032,.01)
    for(let k=0;k<6;k++)box(dark,x,-.364-k*.046,.881,.398,.021,.015)
    for(const dx of [-.271,.271])for(const dy of [-.184,.184])disk(silver,x+dx,-.433+dy,.886,.014,.017,true,6)
  }
  for(const [x,z] of sockets){
    box(oil,x,.008,z,.357,.016,.348)
    disk(iron,x,.037,z,.169,.054,false,12)
    disk(gold,x,.068,z,.154,.014,false,12)
    disk(dark,x,.081,z,.139,.026,false,16)
    disk(mint,x,.094,z,.105,.008,false)
    disk(oil,x,.098,z,.081,.013,false)
    for(const side of [-1,1]){
      box(silver,x,.12,z+side*.124,.088,.071,.036,.009)
      box(mint,x,.148,z+side*.124,.072,.013,.041)
    }
  }
  disk(oil,0,.03,0,.326,.042,false,12)
  disk(ochre,0,.078,0,.31,.069,false,12)
  disk(iron,0,.13,0,.272,.052,false,24,.29)
  disk(mint,0,.157,0,.258,.009,false)
  for(let i=0;i<8;i++){
    const a=PI*.25*i
    disk(nickel,.29*cos(a),.118,.29*sin(a),.018,.027,false,6)
  }
  tube(oil,.029,[-.14,.081,-.2],[-.273,.108,-.407],[-.16,.104,-.506],[.367,.085,-.496],[.56,.024,-.333])
  tube(red,.014,[-.18,.081,-.18],[-.313,.095,-.413],[-.19,.084,-.556],[.39,.064,-.531],[.616,.02,-.333])
  box(oil,.583,.028,-.391,.26,.055,.261,.017)
  disk(ochre,.587,.061,-.35,.082,.041,false,12)
  disk(dark,.587,.086,-.35,.064,.019,false,12)
  for(let i=0;i<5;i++)box(i<3?mint:amber,.5+i*.041,.061,-.484,.025,.009,.029)
  // Service panel between the two docks, with a lipped seal and recessed vents.
  box(iron,.296,.009,.616,.473,.016,.382)
  box(oil,.296,.021,.616,.443,.008,.342)
  for(let i=0;i<7;i++)box(nickel,.21,.03,.49+i*.043,.191,.011,.021)
  for(let i=0;i<4;i++)box(i<3?mint:amber,.406,.029,.512+i*.068,.089,.009,.035)
  for(const x of [-.426,.996])for(const z of [-.594,.793])disk(oil,x,.008,z,.023,.013,false,6)
}

function turret({box,disk,tube,hub}) {
  disk(dark,0,.189,0,.261,.052,false)
  disk(gold,0,.257,0,.217,.092,false,16,.255)
  box(ochre,-.041,.371,0,.34,.228,.344,.052)
  box(gold,-.086,.424,0,.289,.339,.316,.043)
  box(oil,-.204,.373,0,.122,.151,.324,.032)
  for(const s of [-1,1]){
    box(iron,-.212,.361,s*.167,.073,.116,.021,.01)
    for(let i=0;i<3;i++)box(dark,-.212,.337+i*.028,s*.18,.06,.012,.008)
    tube(oil,.021,[-.132,.228,s*.142],[-.273,.29,s*.12],[-.3,.46,s*.13],[-.164,.555,s*.14])
  }
  hub(0,shoulder,.163,.189)
}

function boom({box,disk,tube,hub},upper) {
  const d=upper?A:B
  const w=upper?.258:.193
  const u=w*.5
  const h=upper?.146:.11
  box(oil,d*.48,0,0,d*.89,h*1.78,w*.88,.06)
  box(ochre,d*.51,.004,0,d*.74,h*1.88,w,.046)
  box(gold,d*.49,h*.17,0,d*.749,h*1.74,w+.006,.046)
  box(iron,d*.502,-h*1.02,0,d*.68,.066,w*.62,.018)
  for(const side of [-1,1]){
    const z=(u+.007)*side
    box(rust,d*.59,.026,z,.205,.117,.012,.021)
    box(iron,d*.59,.028,z+.008*side,.181,.095,.013,.021)
    for(let j=0;j<4;j++)box(oil,d*.526+j*.031,.028,z+.016*side,.013,.063,.009,0,-.265)
    for(const x of [d*.243,d*.767])for(const y of [h*.65,-h*.421])disk(nickel,x,y,z,.012,.012,true,6)
    for(let j=0;j<3;j++)box(j===2?bone:oil,d*.294+j*.037,h*.194,z,.023,h*1.12,.011,0,.384)
    box(mint,d*.56,-h*.566,z,.115,.011,.014)
    for(const [x,y,a] of [[.28,.089,.42],[.43,.123,-.27],[.72,-.028,-.68]])box(bone,d*x,y*h*5,z,.027,.005,.01,0,a)
  }
  tube(silver,.028,[d*.14,-h*.58,.039],[d*.25,-h*1.0,.047],[d*.725,-h*1.0,.047],[d*.86,-h*.47,.039])
  for(const side of [-1,1]){
    const z=side*w*.269
    tube(side<0?red:oil,side<0?.016:.024,[.062,h*.61,z],[d*.212,h*1.388,z],[d*.486,h*1.539,z],[d*.85,h*1.218,z],[d*.94,h*.51,z])
    for(const x of [.235,.736])box(iron,d*x,h*1.2,z,.046,h*.51,.062,.012)
  }
  if(upper){
    box(iron,d*.798,0,-u-.048,.354,.24,.132,.047)
    box(gold,d*.758,0,-u-.117,.292,.222,.063,.052)
  }
  hub(d,0,upper?.149:.097,upper?.153:.099)
}

function carriage({box,disk}) {
  box(iron,0,-.112,0,.137,.15,.132,.025)
  disk(oil,0,-.157,0,.123,.062,false)
  disk(ochre,0,-.187,0,.1,.041,false)
  box(gold,0,-.215,0,.382,.089,.183,.026)
  for(const s of [1,-1]){
    box(iron,0,-.231,s*.087,.315,.049,.043,.01)
    box(mint,0,-.227,s*.107,.095,.014,.008)
  }
}
function jaw({box,disk},side) {
  box(oil,side*.025,-.278,0,.072,.089,.117,.014)
  box(iron,side*.051,-.321,0,.047,.12,.099,.009,side*.25)
  box(gold,side*.044,-drop,0,.063,.104,.124,.014)
  box(dark,side*.006,-drop,0,.012,.084,.085)
  for(const s of [1,-1])disk(nickel,side*.044,-drop,s*.063,.017,.013,true,6)
}
function cell({disk,box}) {
  disk(oil,0,0,0,.09,.26,false,20)
  disk(mint,0,0,0,.095,.182,false,20)
  for(const s of [-1,1]){
    disk(iron,0,s*.094,0,.1,.041,false,20)
    disk(gold,0,s*.105,0,.103,.015,false,20)
    disk(nickel,0,s*.122,0,.084,.018,false,14)
    disk(oil,0,s*.132,0,.064,.009,false,14)
    disk(ice,0,s*.136,0,.043,.006,false,14)
  }
  // Slim casing ribs stay flush with the electrode pads.
  for(let i=0;i<8;i++){
    const a=PI*.25*i
    box(blue,.094*cos(a),0,.094*sin(a),.011,.166,.011)
  }
}

function pose(time) {
  const side=Math.floor(time/8)%2, t=time%8
  const ease=(a,b)=>{const u=T.MathUtils.clamp((t-a)/(b-a),0,1);return u*u*u*(10+u*(-15+6*u))}
  const lift=ease(.85,2.52)-ease(4.46,5.97)
  const rest=1-ease(0,.71)+ease(6.51,7.77)
  const clasp=ease(.57,.89)-ease(6.1,6.52)
  const move=ease(2.07,4.87)
  const [x0,z0]=sockets[side], [x1,z1]=sockets[1-side]
  const lerp=(a,b)=>a+(b-a)*move
  const angle=lerp(atan2(z0,x0),atan2(z1,x1))
  const radius=lerp(hypot(x0,z0),hypot(x1,z1))
  const y=height+.772*lift+.205*rest
  const dy=y+drop-shoulder
  const k=-acos((radius*radius+dy*dy-A*A-B*B)/(2*A*B))
  const j=atan2(dy,radius)-atan2(B*sin(k), A+B*cos(k))
  const deg=T.MathUtils.radToDeg
  const gap=.164-.069*clasp
  return {
    clasp, values:[deg(-angle),deg(j),deg(k),deg(-j-k),gap,gap],
    cell: [radius*cos(angle),height+.772*lift,radius*sin(angle)]
  }
}

export function makeArm(stage) {
  const {scene:root,kinematics} = new ColladaLoader().parse(armDAE,'')
  root.name='Exchange'
  root.position.set(5.041,.82,-.342)
  stage.scene.add(root)
  const nodes=joints.map(([id])=>root.getObjectByName(id))
  const battery=new T.Group()
  battery.name='Cell'
  root.add(battery)
  let wear
  stage.resources.Mica.scene.traverse(m=>{if(m.material?.name==='Hull')wear=m.material.map})
  const {kit,finish}=manufacture(wear)
  plinth(kit(root))
  turret(kit(nodes[0]))
  boom(kit(nodes[1]),true)
  boom(kit(nodes[2]),false)
  carriage(kit(nodes[3]))
  jaw(kit(nodes[4]),-1)
  jaw(kit(nodes[5]),1)
  cell(kit(battery))
  finish()
  root.traverse(m=>{if(m.isMesh&&m.material.name==='Armour')stage.paintChips(m)})
  stage.glow?.(battery,0,0,0,0x6fffe4,.67,.34)
  const tick=s=>{
    const p=pose(s.arm??s.t)
    joints.forEach(([id],i)=>kinematics.setJointValue(id,p.values[i]))
    battery.position.fromArray(p.cell)
    s.clasp=p.clasp
  }
  tick({arm:0})
  return {root,tick,kinematics}
}
