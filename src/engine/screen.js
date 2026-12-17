import {design} from './instruments.js'
import * as T from 'three'
import {CSS3DObject,CSS3DRenderer} from 'three/addons/renderers/CSS3DRenderer.js'

// One DOM display behind the WebGL surface. Only the depth-tested glass opens its alpha.
export function makeCRT({scene,camera}){
  const renderer=new CSS3DRenderer()
  const layer=renderer.domElement
  layer.id='css3d'
  layer.style.overflow='clip'
  const view=document.getElementById('view')
  view.before(layer)
  const sheet=new T.Scene(),dom=document.createElement('div')
  dom.id='kinescope'
  Object.assign(dom.style,{width:'768px',height:'432px',overflow:'hidden',backfaceVisibility:'hidden',background:'#0a111d'})
  const picture=document.createElement('canvas')
  picture.width=256;picture.height=144
  picture.style.cssText='display:block;width:100%;height:100%;image-rendering:pixelated'
  dom.append(picture)
  const blank=document.createElement('div')
  blank.style.cssText='position:absolute;inset:0;background:repeating-linear-gradient(#04122b18 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 35%,#04091483 114%),linear-gradient(123deg,#bce3f215 0%,transparent 34%,#ffffff07 35%,transparent 61%);box-shadow:inset 0 0 26px 8px #000b'
  blank.className='scan-glass'
  dom.append(blank)
  const display=new CSS3DObject(dom)
  display.position.set(-4.563,2.596,-1.194)
  display.rotation.y=.205;display.translateZ(.025)
  display.scale.setScalar(2.121/768)
  sheet.add(display)
  const mat=new T.MeshBasicMaterial({color:0,blending:T.NoBlending,opacity:0,premultipliedAlpha:true,transparent:false})
  const cut=new T.Mesh(new T.PlaneGeometry(2.094,1.176),mat)
  cut.position.copy(display.position);cut.quaternion.copy(display.quaternion)
  cut.name='CRT aperture';scene.add(cut)
  const c=picture.getContext('2d',{alpha:false})
  const base=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const type=(label,x,y,size,color,align='left')=>{
    c.font='900 '+size+'px Consolas, monospace';c.textAlign=align;c.fillStyle=color;c.fillText(label,x,y)
  }
  function bars(){
    base('#192636',0,0,256,144)
    for(let i=0;i<17;i++)base('#839a9f',i*16,0,1,144)
    for(let j=0;j<10;j++)base('#79959b',0,j*16,256,1)
    for(let j=0;j<9;j++){
      base(j%2?'#eab16d':'#d85137',0,j*16,10,16)
      base(j%2?'#337789':'#95efe1',246,j*16,10,16)
    }
    const colors=['#f1e4ca','#ffc158','#66ddd9','#69af7a','#cd658f','#e04e36','#44569e']
    for(let i=0;i<7;i++)base(colors[i],16+i*32,20,32,104)
    for(let i=0;i<16;i++){
      base(i%2?'#19202e':'#c6d6c3',16+14*i,12,14,8)
      base(i%2?'#c6d6c3':'#19202e',16+14*i,124,14,8)
    }
    // Raster circle, focus combs, grey wedge and the local channel ident.
    for(let y=-63;y<=63;y++){
      const x=Math.floor(Math.sqrt(64*64-y*y))
      base('#f4dec2',128-x,72+y,x*2,1)
      if(x>4)base('#132433',131-x,72+y,x*2-6,1)
    }
    c.save();c.beginPath();c.arc(128,72,61,0,2*Math.PI);c.clip()
    for(let i=0;i<7;i++)base(colors[i],65+i*18,39,18,24)
    for(let i=0;i<8;i++){const v=48+i*26;base('rgb('+v+','+v+','+v+')',64+i*16,83,16,15)}
    for(let i=0;i<106;i+=2)base('#c8d7ce',75+i,101,i<40?1:i%4?0:2,13)
    for(let i=0;i<11;i++)base(i===5?'#ff6439':'#efdfb9',77+10*i,30,2,7)
    base('#ff753e',124,116,8,18)
    base('#ffe9c3',127,5,2,24)
    c.restore()
    base('#071425',55,62,146,20)
    type('P A W   /   07',128,76,11,'#ffecbc','center')
    type('CH 07',128,27,10,'#8de1d6','center')
    type('A',22,78,13,'#19212f')
    type('B',231,78,13,'#f1dbb9','right')
  }
  function standby(){
    const bloom=c.createRadialGradient(93,56,0,110,56,164)
    bloom.addColorStop(0,'#13232e');bloom.addColorStop(.8,'#070d14');bloom.addColorStop(1,'#04080e')
    base(bloom,0,0,256,144)
    let seed=71
    for(let j=0;j<2100;j++){
      seed=seed*16807%2147483647
      base('#aaddff0a',seed%256,(seed>>10)%144,1,1)
    }
    for(const x of [10,245])for(const y of [10,133]){
      base('#40505b',x,y,x>100?-9:9,1);base('#40505b',x,y,1,y>70?-7:7)
    }
    for(let i=0;i<5;i++)base('#467076',16+i*4,119,2,4)
    type('07   STANDBY',42,124,8,'#567278')
    base('#bd6535',231,119,5,4)
    // A phosphor paw left under the glass.
    const paw=['  22 22  ',' 222 222 ','1 22 22 1','21     12','221 2 122','  22222  ',' 2222222 ',' 222 222 ']
    for(const [y,row] of paw.entries())for(const [x,a] of [...row].entries()){
      if(a!==' ')base(a==='1'?'#213541':'#2b424b',110+x*4,51+y*4,4,4)
    }
  }
  let w=0,h=0,last=null
  return {cut,layer,draw(s){
    if(w!==innerWidth||h!==innerHeight){w=innerWidth;h=innerHeight;renderer.setSize(w,h)}
    layer.style.visibility=s.dive>.62?'hidden':'visible'
    if(s.screen===2){
      const f=Math.floor(s.t*10)
      if(last!==f+s.tint*100000+100){
        last=f+s.tint*100000+100
        dom.dataset.mode='model';dom.setAttribute('aria-label','工作室动画预览')
        design(c,s,f,true)
      }
    }else if(s.screen!==last){
      last=s.screen;dom.dataset.mode=last?'bars':'standby'
      dom.setAttribute('aria-label',last?'07 号台像素测试卡':'07 号台待机')
      if(last)bars();else standby()
    }
    renderer.render(sheet,camera)
  }}
}
