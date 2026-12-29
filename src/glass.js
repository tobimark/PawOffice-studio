import * as T from 'three'
import {CSS3DRenderer,CSS3DObject} from 'three/addons/renderers/CSS3DRenderer.js'

function enamel(parent,caption,x,y,z,width,height,ink='#ecbd76',flat=false){
  const c=document.createElement('canvas')
  c.width=512;c.height=128
  const p=c.getContext('2d')
  p.fillStyle=ink
  p.textBaseline='middle'
  p.textAlign='center'
  p.font='bold 105px Consolas, monospace'
  if(caption==='↵'){
    p.fillRect(73,64,361,19)
    p.fillRect(394,15,40,58)
    for(let i=0;i<4;i++)for(const side of [1,-1])p.fillRect(54+i*27,64+side*(i+1)*12,54,19)
  }else p.fillText(caption,256,69,498)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  m.position.set(x,y,z)
  if(flat)m.rotation.x=-Math.PI*.5
  parent.add(m)
}

export function fittings(stage){
  const {scene,obj,camera}=stage
  const renderer=new CSS3DRenderer(),layer=renderer.domElement,world=new T.Scene()
  const view=document.getElementById('view')
  layer.id='phosphor'
  // Focusing a text field must not scroll the compositor under its bezel.
  // CSS3DRenderer sets an inline "hidden" which still allows focus scroll.
  layer.style.overflow='clip'
  view.before(layer)
  const lid=obj('DispatchLid'),line=obj('LineBox')
  stage.resources.Dispatch.scene.position.set(-1.309,.034,5.139)
  const rows=[]
  function install(parent,id,x,y,z,w,h,cols){
    const dom=document.createElement('div')
    dom.className='tube'
    dom.id=id
    dom.style.width=cols+'px'
    dom.style.height=Math.round(cols*h/w)+'px'
    const css=new CSS3DObject(dom)
    css.scale.setScalar(w/cols)
    world.add(css)
    const aperture=new T.Mesh(new T.PlaneGeometry(w*.997,h*.995),new T.MeshBasicMaterial({
      blending:T.NoBlending,opacity:0,premultipliedAlpha:true,transparent:false
    }))
    aperture.position.set(x,y,z)
    parent.add(aperture)
    rows.push({aperture,css,dom,id})
    return dom
  }
  const desk=install(lid,'desk',-.045,.540,.094,1.36,.76,680)
  const rack=install(line,'rack',0,2.52,.54,2.40,1.50,720)
  // The projection has no opaque backing. It remains attached to the table
  // in world coordinates, with the original glass retracted in wide shots.
  const halo=document.createElement('div')
  halo.className='tube'
  halo.id='halo'
  halo.style.width='784px'
  halo.style.height='454px'
  const field=new CSS3DObject(halo)
  // Share the projection's focus and input lock, without CSS3D text scaling.
  const order=document.createElement('div')
  order.id='orderHost'
  document.body.append(order)
  field.position.set(.059,1.86,5.24)
  field.rotation.x=-.14
  field.scale.setScalar(.0046)
  world.add(field)
  enamel(lid,'PAW / 07',-.485,.079,.062,.353,.043)
  enamel(obj('SendKey'),'↵',0,.004,0,.14,.08,'#332114',true)
  enamel(line,'LINK    /    09',-.45,3.682,.540,1.27,.152,'#dcc79c')
  const keys=['KeyHost','KeyModel','KeyPatch','SendKey'].map((key,i)=>{
    const node=obj(key)
    if(i<3)enamel(node,['HOST','MODEL','APPLY'][i],0,0,.057,.487,.142,'#14212a')
    return {key,node,init:node.position.clone(),down:-8}
  })
  let width,height,front,clock,screen,display
  function draw(name,settled,t){
    const seconds=document.body.dataset.countdown
    if(clock!==seconds||screen!==desk.firstElementChild){
      clock=seconds
      screen=desk.firstElementChild
      display=desk.querySelector('[data-standby]')
      if(display)display.textContent=seconds?'串门　0'+seconds+'s':'米卡　/　07'
    }
    if(innerWidth!==width||innerHeight!==height){
      width=innerWidth;height=innerHeight;renderer.setSize(width,height)
    }
    const selected=settled&&name==='body'?'desk':settled&&['desk','rack','halo'].includes(name)?name:''
    if(front!==selected){
      front=selected
      layer.style.zIndex=front?'1':''
      field.visible=front==='halo'
      halo.classList.toggle('near',field.visible)
      halo.inert=!field.visible
      order.classList.toggle('near',field.visible)
      order.inert=!field.visible
      for(const row of rows){
        row.dom.classList.toggle('near',row.id===front)
        row.dom.inert=row.id!==front
      }
    }
    for(const {aperture,css} of rows){
      aperture.getWorldPosition(css.position)
      aperture.getWorldQuaternion(css.quaternion)
    }
    renderer.render(world,camera)
    for(const key of keys){
      const f=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-key.down)*6.8)))
      key.node.position.copy(key.init)
      if(key.key==='SendKey')key.node.position.y-=.020*f
      else key.node.position.z-=.035*f
    }
  }
  function tap(key,time){
    const k=keys.find(k=>k.key===key)
    if(k)k.down=time
  }
  function attach(hot){
    for(const [name,root] of [['desk',stage.resources.Dispatch.scene],['rack',stage.resources.Switchgear.scene]]){
      hot.targets.push(root)
      hot.roots.set(root,name)
    }
    for(const k of keys)hot.roots.set(k.node,k.key)
  }
  return {draw,desk,rack,halo,order,attach,tap,lid}
}
