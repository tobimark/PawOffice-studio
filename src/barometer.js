import * as T from 'three'
import {climates,forecast,readWeather} from './climate.js'
import {lightWeather} from './engine/daylight.js'

// Bolted to the right mullion. The station uses the same camera, materials,
// depth and raycaster as the window, including while orbiting the train.
export function barometer(stage,sound,review,opening){
  const root=new T.Group(),casework=new T.Group(),wheel=new T.Group()
  root.name='Windpost • WX 07'
  root.position.set(1.295,1.888,-1.978)
  root.rotation.y=-.12
  root.scale.setScalar(.00229)
  stage.scene.add(root);root.add(casework);casework.add(wheel)
  const metal=hex=>new T.MeshStandardMaterial({color:hex,metalness:.45,roughness:.48,emissive:hex,emissiveIntensity:.27})
  const iron=metal(0x243241),rim=metal(0x527179),dark=metal(0x10151c),copper=metal(0xdd6832),gold=metal(0xffbf55)
  const lit=hex=>new T.MeshBasicMaterial({color:hex})
  const mint=lit(0x91ffe6),amber=lit(0xffce73)
  function piece(p,shape,m,x,y,z){
    const o=new T.Mesh(shape,m)
    o.position.set(x,y,z);p.add(o)
    return o
  }
  const box=(p,m,x,y,z,w,h,d)=>piece(p,new T.BoxGeometry(w,h,d),m,x,y,z)
  function disc(p,m,x,y,z,r,d){
    const o=piece(p,new T.CylinderGeometry(r,r,d,24),m,x,y,z)
    o.rotation.x=Math.PI/2
    return o
  }
  // Carrier and sliding rails extend below the sill.
  box(root,iron,101,-202,-13,28,440,13)
  box(root,rim,97,-202,-4,5,440,5)
  box(root,copper,108,-202,-4,4,440,5)
  box(root,dark,142,-6,-12,64,33,18)
  box(casework,dark,0,0,0,286,118,20)
  box(casework,iron,0,2,9,278,112,14)
  box(casework,rim,0,56,12,270,5,12)
  box(casework,copper,-133,0,14,9,101,12)
  box(casework,rim,134,0,14,7,92,12)
  for(const x of [-120,123])for(const y of [-45,47]){
    disc(casework,dark,x,y,17,5,3);disc(casework,rim,x,y,19,3.8,2)
    box(casework,dark,x,y,21,5,1.7,1).rotation.z=.74
  }
  const handle=box(casework,copper,0,65,0,86,19,17)
  for(const x of [-22,0,22])box(handle,gold,x,0,9,11,4,1)
  const bezel=box(casework,dark,-42,10,18,142,72,8)
  const c=document.createElement('canvas')
  c.width=264;c.height=120
  const p=c.getContext('2d')
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter
  const display=piece(bezel,new T.PlaneGeometry(132,60),new T.MeshBasicMaterial({map}),0,0,4.4)
  const lever=box(casework,dark,-70,-39,18,80,20,7)
  const toggle=box(lever,copper,0,0,5,36,16,6)
  box(toggle,amber,0,1,4,18,3,2)
  for(let i=0;i<7;i++)box(casework,dark,-17+i*7,-38,17,4,18,3)
  wheel.position.set(79,0,18)
  disc(wheel,dark,0,0,1,43,4)
  disc(wheel,rim,0,0,4,38,5)
  disc(wheel,iron,0,0,8,35,7)
  disc(wheel,copper,0,0,13,31,9)
  disc(wheel,gold,0,0,18,26,3)
  disc(wheel,iron,0,0,21,21,5)
  box(wheel,amber,0,20,24,7,23,3)
  box(wheel,dark,0,0,25,19,6,2)
  const ticks=climates.map((_,i)=>{
    const a=2*Math.PI*i/climates.length
    const o=box(casework,rim,79+46*Math.sin(a),46*Math.cos(a),18,6,8,3)
    o.rotation.z=-a
    return o
  })
  let folded=false,slot,auto,plate,aim=0
  function redraw(item,a,i){
    slot=i;auto=a;plate=item
    const accent=item.solar||item.ember?'#ffc069':item.snow?'#e1f4ff':'#8dffe1'
    p.fillStyle='#061d24';p.fillRect(0,0,264,120)
    p.fillStyle='#326169';p.fillRect(11,69,242,3)
    p.fillStyle=accent
    p.textAlign='left';p.font='bold 46px Microsoft YaHei UI, sans-serif'
    p.fillText(item.name,91,54)
    p.font='bold 26px Consolas, monospace';p.fillText('0'+(i+1),212,48)
    p.font='bold 27px Microsoft YaHei UI, sans-serif'
    p.fillStyle=a?'#ffcd70':'#9abdbb'
    p.fillText(a?'自动':'手动',15,107)
    p.font='bold 25px Consolas, monospace'
    p.fillText('WX-07',125,108);p.fillText('L ›',207,108)
    // Each face is drawn on a small luminous dot grid.
    p.fillStyle=accent
    for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){
      const d=x*x+y*y,moon=d<25&&(x-2)**2+(y+2)**2>17
      const ray=(x===0||y===0||Math.abs(x)===Math.abs(y))&&d>=19&&d<39
      const cloud=(x+1)**2+(y+2)**2<12||(x-3)**2+y*y<9||(x+4)**2+y*y<6
      const dot=item.wet?cloud||y>=4&&(x+Math.floor(y/2))%4===0:
        item.fog?y%3===0&&d<=29:item.solar?ray||d<=10:item.ember?y<=0&&d<20||y===1||y===4&&Math.abs(x)<4:
        item.moon?d<21:item.stars?moon||x===4&&y===-3:item.snow?x===0||y===0||Math.abs(x)===Math.abs(y)&&d<37:cloud
      if(dot)p.fillRect(43+x*4,35+y*4,4,4)
    }
    map.needsUpdate=true
    ticks.forEach((v,j)=>v.material=i===j?mint:rim)
    aim+=Math.atan2(Math.sin(-i*Math.PI/4-aim),Math.cos(-i*Math.PI/4-aim))
    document.body.dataset.weather=item.id
    document.body.dataset.automatic=String(a)
    canvas.setAttribute('aria-description','雾港天气 · '+item.name+(a?' · 自动':' · 手动')+'。V 看窗外，L 转动拨轮，Shift L 反转，A 自动。')
  }
  const canvas=stage.renderer.domElement
  let storage
  if(!review)try{storage=localStorage}catch{}
  const clock=forecast(readWeather(storage,opening?'sun':undefined),lightWeather(stage,sound),redraw)
  wheel.rotation.z=aim
  toggle.position.x=auto?18:-18
  function turn(key,by=1){
    if(key==='fold'){
      folded=!folded
      document.body.toggleAttribute('data-folded',folded)
    }
    else{
      if(key==='auto')clock.toggle()
      else clock.select(by)
      try{storage?.setItem('paw.weather',JSON.stringify({id:plate.id,auto}))}catch{}
    }
    sound.event('switch')
  }
  function tick(dt,instant){
    clock.tick(dt)
    wheel.rotation.z=T.MathUtils.damp(wheel.rotation.z,aim,15,instant?1:dt)
    toggle.position.x=T.MathUtils.damp(toggle.position.x,auto?18:-18,17,instant?1:dt)
    casework.position.y=T.MathUtils.damp(casework.position.y,folded?-119:0,10,instant?1:dt)
    if(document.body.hasAttribute('data-changing')!==clock.moving)document.body.toggleAttribute('data-changing',clock.moving)
  }
  function attach(hot){
    hot.targets.push(casework)
    for(const [object,k] of [[casework,'weather'],[display,'weather'],[wheel,'weather'],[lever,'auto'],[handle,'fold']])hot.roots.set(object,k)
  }
  return {tick,turn,attach}
}
