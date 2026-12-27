import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {pictureTube} from './pico-face.js'

const half=Math.PI/2
export const styles=[['jelly','果冻'],['matrix','点阵'],['sticker','贴纸']]

// A rounded front with independent corner radius and depth of the rolled lip.
function plate(w,h,d,r,lip){
  const x=w/2-lip,y=h/2-lip,a=r-lip,path=new T.Shape()
  path.absarc(x-a,y-a,a,0,half)
  path.absarc(-x+a,y-a,a,half,2*half)
  path.absarc(-x+a,-y+a,a,2*half,3*half)
  path.absarc(x-a,-y+a,a,3*half,4*half)
  const depth=d-2*lip
  return new T.ExtrudeGeometry(path,{depth,bevelThickness:lip,bevelSize:lip,bevelSegments:3,curveSegments:6}).translate(0,0,-depth/2)
}

// Pad printing on enamel. Separate from the picture tube and its clock.
function print(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=Math.round(512*h/w)
  const c=canvas.getContext('2d')
  c.scale(512/w,512/w)
  draw(c)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
}
function paw(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r)
  c.beginPath()
  for(const [u,v] of [[-.78,-.15],[-.3,-.63],[.3,-.63],[.78,-.15]]){
    c.moveTo(u+.214,v);c.ellipse(u,v,.214,.31,u*.55,0,Math.PI*2)
  }
  c.fill()
  c.beginPath()
  c.moveTo(0,-.14)
  c.bezierCurveTo(-.45,-.14,-1.2,1.14,-.26,.81)
  c.quadraticCurveTo(0,.71,.26,.81)
  c.bezierCurveTo(1.2,1.14,.45,-.14,0,-.14)
  c.fill();c.restore()
}

export function pico(stage){
  const root=new T.Group()
  root.name='Pico'
  const paint=(color,name='',metalness=.27,roughness=.46)=>new T.MeshStandardMaterial({name,color,metalness,roughness})
  const ink=paint(0x111b24,'',.07,.78),rubber=paint(0x263542,'',.15,.71)
  const shell=paint(0x28727b,'Enamel'),rim=paint(0x314657,'Gunmetal',.58),teal=paint(0x164453,'Hull')
  const bone=paint(0xffdd9e,'Enamel',.16),orange=paint(0xff7624,'Enamel',.24,.34)
  const brass=paint(0xe49745,'Brass',.67,.36),steel=paint(0x97afb0,'Alloy',.72,.33)
  const light=color=>new T.MeshBasicMaterial({color})
  const mint=light(0x75fff0),amber=light(0xffbe45)
  function part(geo,mat,x,y,z,parent=root){
    const m=new T.Mesh(geo,mat)
    m.position.set(x,y,z)
    if(mat.isMeshStandardMaterial){
      m.castShadow=m.receiveShadow=true
      stage.paintChips(m,true)
    }
    parent.add(m)
    return m
  }
  const box=(mat,x,y,z,w,h,d,r=0,parent)=>part(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),mat,x,y,z,parent)
  const drum=(mat,x,y,z,r,d,rx=half,n=32,parent)=>{
    const m=part(new T.CylinderGeometry(r,r,d,n),mat,x,y,z,parent)
    m.rotation.x=rx
    return m
  }
  function pipe(mat,r,points){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    return part(new T.TubeGeometry(path,36,r,10),mat,0,0,0)
  }
  function screw(x,y,z,back=1){
    drum(ink,x,y,z,.046,.012)
    drum(steel,x,y,z+.007*back,.034,.013,half,8)
    box(ink,x,y,z+.014*back,.05,.009,.004).rotation.z=x*6+y
  }

  // Rubber shoes, folded case and gasket separating the front and rear molds.
  for(const side of [-1,1])for(const end of [-1,1]){
    box(rubber,side*.91,.107,end*.44,.45,.214,.41,.066)
    box(brass,side*.91,.132,end*.44,.463,.044,.42,.018)
    box(ink,side*.91,.058,end*.44,.456,.061,.42,.027)
  }
  part(plate(2.54,1.88,1.23,.299,.16),shell,0,1.16,-.21)
  part(plate(2.62,1.946,.168,.298,.038),rim,0,1.16,.267)
  part(plate(2.64,1.969,.06,.3,.013),ink,0,1.16,.335)
  part(plate(2.67,1.99,.405,.308,.099),bone,0,1.16,.557)
  for(const x of [-1.174,1.174])for(const y of [.327,1.993])screw(x,y,.759)

  // Stepped escutcheon and bowed CRT glass.
  const cx=-.212,cy=1.16
  part(plate(2.043,1.675,.135,.336,.041),teal,cx,cy,.775)
  part(plate(2.002,1.631,.12,.308,.042),rim,cx,cy,.804)
  part(plate(1.937,1.562,.08,.283,.03),ink,cx,cy,.833)
  const tube=pictureTube()
  tube.mesh.position.set(cx,cy,.875)
  root.add(tube.mesh)

  // Speaker, selector and three pilot lights share the narrow right cheek.
  const x=1.051
  const brand=print(200,90,c=>{
    c.fillStyle='#163c45';paw(c,36,43,33)
    c.font='bold 52px Consolas, monospace';c.fillText('PICO',76,63)
  })
  part(new T.PlaneGeometry(.34,.153),brand,x,1.79,.761)
  for(let i=0;i<5;i++){
    const y=1.627-i*.073
    box(brass,x,y,.761,.298,.054,.025,.012)
    box(ink,x,y+.006,.773,.279,.037,.018,.009)
  }
  const buttonY=.967
  const collar=drum(teal,x,buttonY,.77,.196,.053)
  const socket=drum(ink,x,buttonY,.805,.177,.046)
  const cap=new T.Group()
  cap.position.set(x,buttonY,.834);root.add(cap)
  drum(brass,0,0,0,.16,.1,half,36,cap)
  const keyPaint=paint(0xff7624,'Enamel',.24,.34)
  drum(keyPaint,0,0,.045,.157,.041,half,36,cap)
  drum(keyPaint,0,0,.068,.14,.02,half,36,cap)
  const arrows=print(100,100,c=>{
    c.lineWidth=13;c.lineJoin='round';c.strokeStyle='#522b19'
    for(const x of [10,49]){
      c.beginPath();c.moveTo(x,16);c.lineTo(x+30,50);c.lineTo(x,84);c.stroke()
    }
  })
  part(new T.PlaneGeometry(.203,.203),arrows,0,0,.079,cap)
  const leds=[]
  box(teal,x,.622,.769,.335,.094,.043,.021)
  for(let i=-1;i<=1;i++)leds.push(box(ink,x+i*.095,.622,.797,.066,.039,.019,.009))
  for(let i=0;i<4;i++)box(teal,.927+i*.068,.46,.762,.037,.084,.006).rotation.z=-.44

  // Carry handle with insulated grip, antenna and telescopic ferrule.
  for(const side of [-1,1]){
    box(rim,side*.576,2.123,-.04,.278,.155,.315,.049)
    box(brass,side*.576,2.204,-.04,.217,.063,.266,.025)
    box(teal,side*.576,2.295,-.04,.15,.25,.196,.041)
    screw(side*.576,2.301,.059)
  }
  box(rim,0,2.405,-.04,1.3,.161,.196,.063)
  box(orange,0,2.416,-.04,.902,.18,.236,.069)
  for(const side of [-1,1]){
    box(brass,side*.46,2.416,-.04,.045,.188,.233,.021)
    for(let i=0;i<3;i++)box(teal,side*(.26+i*.052),2.416,-.04,.021,.183,.239,.01)
  }
  drum(teal,-.94,2.112,-.244,.131,.112,0)
  drum(brass,-.94,2.186,-.244,.096,.053,0)
  const antenna=new T.Group()
  antenna.position.set(-.94,2.18,-.244);antenna.rotation.z=.43;root.add(antenna)
  for(const [mat,y,r,d] of [[rim,.108,.064,.21],[brass,.196,.07,.048],[steel,.34,.032,.25],[rim,.472,.046,.047],[brass,.534,.036,.086]]){
    drum(mat,0,y,0,r,d,0,16,antenna)
  }
  part(new T.SphereGeometry(.082,20,12),amber,0,.613,0,antenna)

  for(const side of [-1,1]){
    // Pressed vents, service latch and a stamped paw on both side plates.
    const wall=new T.Group()
    wall.rotation.y=side*half;wall.position.set(1.27*side,1.16,-.211);root.add(wall)
    box(teal,0,.19,0,.815,.96,.048,.022,wall)
    for(let i=0;i<7;i++){
      box(ink,0,.55-.112*i,.024,.687,.073,.04,.019,wall)
      box(shell,0,.578-.112*i,.055,.711,.056,.077,.018,wall).rotation.x=-.35
    }
    const badge=print(300,90,c=>{
      c.fillStyle='#ffdc98';paw(c,49,44,40)
      c.font='bold 72px Consolas, monospace';c.fillText('T-13',113,67)
    })
    part(new T.PlaneGeometry(.637,.191),badge,.063*side,-.484,.003,wall)
    box(rim,side*1.301,.586,.287,.095,.214,.386,.026)
    box(brass,side*1.358,.586,.287,.039,.141,.245,.016)
  }
  // Rear service cover with a looped patch cable and a maker's plate.
  part(plate(2.186,1.485,.093,.16,.034),teal,0,1.16,-.832)
  part(plate(2.095,1.393,.08,.132,.024),rim,0,1.16,-.864)
  for(const side of [-1,1])for(const y of [.58,1.74])screw(.93*side,y,-.906,-1)
  for(let i=0;i<13;i++)box(ink,(i-6)*.131,1.546,-.907,.064,.34,.041,.02)
  const label=print(500,220,c=>{
    c.fillStyle='#ffdc98';c.fillRect(0,0,500,220)
    c.fillStyle='#163742';paw(c,71,79,50)
    c.font='bold 62px Consolas, monospace';c.fillText('PICO / 13',141,92)
    c.font='bold 29px Consolas, monospace';c.fillText('TIDAL WORKSHOP',146,134)
    for(let j=18;j<480;j+=9)c.fillRect(j,156,(j*37)%7+2,43)
  })
  part(new T.PlaneGeometry(.958,.422),label,-.271,.988,-.908).rotation.y=Math.PI
  for(const y of [.786,1.154]){
    drum(ink,.68,y,-.932,.135,.105)
    drum(brass,.68,y,-1.003,.096,.104,half,8)
    drum(rubber,.68,y,-1.08,.072,.12)
  }
  pipe(orange,.05,[[.68,1.154,-1.122],[.68,1.132,-1.213],[.68,.97,-1.29],[.68,.806,-1.213],[.68,.786,-1.122]])

  let index=0
  const setStyle=i=>{
    index=i
    tube.style.value=i
    leds.forEach((led,j)=>{led.material=j===i?mint:ink})
  }
  setStyle(0)
  return {
    root,show:tube.show,get style(){return styles[index]},next(){setStyle((index+1)%styles.length)},
    hit(ray){
      const first=ray.intersectObject(root,true)[0]?.object
      return first===collar||first===socket||first?.parent===cap
    },
    feedback(hover,down){
      cap.position.z=down?.794:.834
      keyPaint.emissive.setHex(hover?0x692500:0)
    }
  }
}
