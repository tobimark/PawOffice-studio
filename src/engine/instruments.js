import * as T from 'three'
import {tailX as tailPoint,frame as plate,fit} from './proof.js'

const PI=Math.PI,TAU=PI*2
const scratchColor=['#77eff0','#ffc56b','#ff89b7']
const ink=['#43e7f2','#ff9035','#ff689d']
const points=(p,op,c,x,y,w,h)=>{
  p[op+'Style']=c;p[op+'Rect'](x,y,w,h)
}
const rect=(p,...args)=>points(p,'fill',...args)
const edge=(p,...args)=>points(p,'stroke',...args)
function word(p,str,x,y,size,c='#ace1de',align='left'){
  p.fillStyle=c;p.textAlign=align;p.textBaseline='middle'
  p.font='bold '+size+'px Consolas,"Microsoft YaHei",sans-serif';p.fillText(str,x,y)
}

export function paintSurface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const p=c.getContext('2d')
  p.imageSmoothingEnabled=false
  return p
}
function panel(stage,name,at,w,h,yaw,p,lit=true,alpha=false){
  const tex=new T.CanvasTexture(p.canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4;tex.magFilter=T.NearestFilter
  const args={map:tex,transparent:alpha,depthWrite:!alpha}
  const mat=lit?new T.MeshBasicMaterial(args):new T.MeshStandardMaterial({...args,roughness:.78,metalness:.07})
  const m=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  m.position.fromArray(at);m.rotation.y=yaw;m.name=name
  stage.scene.add(m)
  return m
}
const at=(x,y,z,theta)=> (a,b,c)=>[x+a*Math.cos(theta)+c*Math.sin(theta),y+b,z+c*Math.cos(theta)-a*Math.sin(theta)]
export const pen=at(-6.685,-.64,4.812,.927)
export const rack=at(6.937,-.64,6.042,-.811)
export const bank=at(-7.43,0,-1.23,.247)
const turbine=at(7.555,0,-1.237,-.183)
function whale(p,x,y,w,c,stroke=false,frame=0,trim=0){
  const tailX=u=>tailPoint(u,trim)
  p.save();p.translate(x,y);p.scale(w/200,w/200)
  p.fillStyle=c;p.strokeStyle=c;p.lineWidth=1.69
  const tail=Math.sin(frame*.136)*10
  p.beginPath()
  p.moveTo(5,34)
  p.bezierCurveTo(17,17,60,8,90,16)
  p.quadraticCurveTo(111,19,120,15)
  p.lineTo(129,13);p.lineTo(124,21)
  p.bezierCurveTo(tailX(139),28,tailX(149),32,tailX(158),29+tail)
  p.bezierCurveTo(tailX(163),24+tail,tailX(178),4+tail,tailX(195),5+tail)
  p.lineTo(tailX(178),29+tail);p.lineTo(tailX(199),47+tail)
  p.quadraticCurveTo(tailX(173),46+tail,tailX(158),36+tail)
  p.bezierCurveTo(tailX(133),37,106,65,58,56)
  p.bezierCurveTo(16,54,0,45,5,34)
  if(stroke)p.stroke();else p.fill()
  p.beginPath();p.moveTo(57,42)
  p.quadraticCurveTo(84,46,97,73+tail*.51)
  p.quadraticCurveTo(67,66,52,48)
  if(stroke)p.stroke();else p.fill()
  p.beginPath();p.arc(34,36,2.4,0,TAU);p.fillStyle=stroke?c:'#0d3446';p.fill()
  if(stroke){
    p.globalAlpha=.7
    p.beginPath();p.moveTo(6,37);p.quadraticCurveTo(32,55,48,42);p.stroke()
    for(let i=0;i<8;i++){
      const n=19+12*i
      p.beginPath();p.moveTo(n,23-(i<4?i*2:14-i*2));p.quadraticCurveTo(n+11,37,n+1,49+6*Math.sin(i*.47));p.stroke()
    }
  }
  p.restore()
}
function grid(p,width,height,size){
  for(let i=0;i<width;i+=size)rect(p,'#1c424b',i,0,1,height)
  for(let i=0;i<height;i+=size)rect(p,'#1c424b',0,i,width,1)
  for(let j=2;j<height;j+=4)rect(p,'#0c142446',0,j,width,1)
}
function paw(p,x,y,k,c){
  const stamp=['  22 22  ','  22 22  ','1       1','12  2  21','1  222  1','  22222  ',' 2222222 ',' 222 222 ']
  for(let r=0;r<8;r++)for(let j=0;j<9;j++)if(stamp[r][j]!==' ')rect(p,c,x+k*j,y+r*k,k,k)
}
export function design(p,s,frame,large=false){
  const tint=s.tint||0,c=scratchColor[tint],a=ink[tint],w=256
  const y=large?144:168
  rect(p,'#071a24',0,0,w,y);grid(p,w,y,16)
  rect(p,'#154553',0,0,w,22)
  paw(p,8,4,1.6,c)
  word(p,'SWELL  /  '+(s.version?'V0'+s.version:'WIP'),32,12,14,c)
  word(p,'KF  '+(frame%72+1).toString().padStart(2,'0'),w-13,12,13,'#f8deb4','right')
  p.save()
  const draft=s.phase==='parallel'?T.MathUtils.smoothstep(s.elapsed,.112,5.51):1
  p.beginPath();p.rect(0,21,Math.floor(draft*250),99);p.clip()
  p.globalAlpha=.37
  whale(p,19,37,205,a,false,frame,s.tail)
  p.globalAlpha=1
  whale(p,19,37,205,c,true,frame,s.tail)
  p.restore()
  if(s.phase==='revise'){
    const warn=fit(s.tail)?'#8aefae':'#ff6a44'
    p.lineWidth=2
    edge(p,warn,153,34,72,76)
    rect(p,warn,19+205*(plate.right-plate.left)/plate.width,36,2,71)
    word(p,'TAIL',154,119,12,warn)
    p.lineWidth=1
  }
  if(s.phase==='write'||s.phase==='return'){
    const u=T.MathUtils.smoothstep(s.elapsed,.397,1.278)
    rect(p,c,234*u+9,26,2,91)
    rect(p,a+'32',9,26,233*u,91)
  }
  for(const [x,v] of [[22,72],[113,56],[186,71]]){
    edge(p,'#ffb16b',x,v,6,6)
    rect(p,'#ffb16b',x-11,v+3,11,1)
  }
  if(!large){
    for(let j=0;j<18;j++){
      rect(p,j===frame%18?'#f8c46b':'#395a61',13+j*13,132,9,j%3===0?9:5)
    }
    word(p,'CURVE  03',12,153,12,'#8eb9b9')
    for(let j=0;j<3;j++){
      rect(p,ink[j],153+j*31,149,22,10)
      if(j===tint)edge(p,'#fff8cd',151+j*31,147,26,14)
    }
  }else{
    rect(p,'#162e38',7,125,236,8)
    rect(p,a,7,125,Math.floor(236*(s.slate??.5)),8)
  }
}
function testImage(p,s,frame){
  const valid=s.verdict>0
  const warn=s.verdict?(valid?'#8bf7b7':'#ff7755'):'#fed17c'
  rect(p,'#080e20',0,0,224,184)
  grid(p,224,184,16)
  rect(p,warn,0,0,224,29)
  word(p,'FIT / V0'+s.version,8,16,19,'#192639')
  word(p,s.verdict?(valid?'PASS':'FAIL'):'RUN',211,16,19,'#192639','right')
  p.lineWidth=2;edge(p,'#4c8384',plate.left,44,plate.right-plate.left,91)
  whale(p,plate.left,54,plate.width,scratchColor[s.tint],false,frame,s.testCopy?.tail??s.tail)
  if(!s.verdict)rect(p,warn,14+T.MathUtils.smoothstep(s.elapsed,0,2.214)*189,38,3,101)
  else{
    rect(p,warn,plate.right-1,39,2,103)
    if(!valid){
      rect(p,'#ee442c8d',plate.right,45,33,90)
      edge(p,warn,158,46,57,79)
    }
  }
  word(p,!s.verdict?'CHECKING…':valid?'IN FRAME':'OVERFLOW',9,159,18,warn)
  word(p,!s.verdict?'…':valid?'✓':'×',200,158,36,warn,'center')
  p.lineWidth=1
}
function meters(p,s,frame){
  if(s.phase==='proof'||s.phase==='revise'||s.phase==='collect'||s.phase==='review'||s.phase==='idle'&&s.kept&&s.checked&&!s.hold&&s.t-s.lastTest>6.36)return testImage(p,s,frame)
  const power=s.load??.278
  const color=power>.826?'#ff785b':power>.548?'#98eb99':'#ffb558'
  rect(p,'#081921',0,0,224,184)
  grid(p,224,184,16)
  word(p,'> RUN_',12,17,19,color)
  word(p,s.shore?'LIVE':'GPU / 07',211,16,13,'#98c3ce','right')
  const baseline=78
  for(let x=0;x<201;x++){
    let u=x/200
    let a=Math.sin(u*19+frame*.63)*.58+Math.sin(u*34+frame*.71)*.4
    let y=Math.round(baseline+a*(.23+power)*36*(.4+Math.sin(PI*u)*.8))
    rect(p,'#64f8db',x+11,y,2,3)
    if(x%5===0)rect(p,'#52d29a88',x+11,y+4,2,Math.max(1,111-y))
  }
  for(let i=0;i<20;i++)rect(p,i<power*20?color:'#314654',13+i*10,127,7,14)
  word(p,'LOAD',12,163,14,'#adc8c3')
  word(p,Math.round(power*100)+'%',210,162,20,color,'right')
}
// Drawing tablet, glove and master all share a single, time-based brush.
export function strokePoint(s){
  const t=s.t
  if(s.phase==='revise')return [1.01-.073*s.tail+.026*Math.sin(9*t),1.291,.021+.047*Math.sin(7.23*t)]
  return [.826+.129*Math.sin(t*4.77),1.295+.025*Math.sin(t*5.389)**2,.043+.074*Math.sin(t*2.39)]
}
function chip(p,s,frame){
  const c=scratchColor[s.tint]
  rect(p,'#09242a',0,0,164,92);grid(p,164,92,16)
  whale(p,7,11,149,c,true,frame,s.tail)
  if(s.tracing){
    const [u,,v]=strokePoint(s)
    const x=(u-.775)*164/.629+82,y=(v+.021)*92/.4+46
    edge(p,'#fdf4d2',x-11,y-11,23,23)
    rect(p,'#fdf4d2',x-17,y,35,2);rect(p,'#fdf4d2',x,y-17,2,35)
  }
}
function notes(stage){
  // The actual paper prototypes have pin holes, graph rulings and margin decisions.
  for(const [i,[x,y,a]] of [[-1.687,2.059,.09],[-1.636,1.366,-.072],[-.925,2.128,-.06]].entries()){
    const p=paintSurface(176,192)
    const col=['#382c21','#602d24','#162535'][i]
    p.lineWidth=1.25
    word(p,['DWG. 07','FINS  /  L','REF. 4B'][i],17,34,13,col)
    rect(p,col,13,44,138,1)
    if(i===2){
      for(let j=0;j<5;j++)rect(p,['#74556a','#48727b','#934334','#d89430','#313742'][j],13+28*j,55,26,61)
    }else{
      whale(p,11,57+i*6,151,col,true,i*20)
      for(let j=0;j<3;j++)edge(p,col,20+j*44,131,39,13)
    }
    p.globalAlpha=.79
    for(let k=0;k<4;k++)for(let j=0;j<4;j++)rect(p,col,16+34*j,152+6*k,18+9*Math.sin(2*i+6*k+j),2)
    const m=panel(stage,'Study '+i,pen(x,y,-.561),.513,.55,.927,p,false,true)
    m.rotateZ(a)
  }
  const p=paintSurface(256,40)
  word(p,'R E A D  /  0 7',128,22,22,'#ecc099','center')
  panel(stage,'Index',bank(0,3.644,.414),2.02,.292,.247,p,false,true)
  const vent=paintSurface(384,48)
  word(vent,'K-09   •   COOLING',192,25,29,'#c89e72','center')
  panel(stage,'Compressor',turbine(0,3.814,.437),2.027,.239,-.183,vent,false,true)

}
// A small physical readout on the recorder. Show the sign of a decision
// only after the tester has reported it. A check belongs to one print only.
function readout(stage){
  const p=paintSurface(96,36)
  const display=panel(stage,'Review register',[.059,-.049,6.759],.681,.27,0,p)
  const chip=stage.obj('Working copy')
  const stripe=new T.Mesh(new T.PlaneGeometry(.461,.047),new T.MeshBasicMaterial({color:0xffffff}))
  stripe.position.set(0,.067,.228)
  chip.add(stripe)
  const strip=stage.glow(chip,0,.066,.234,0xff9632,1.076,.37)
  strip.scale.y=.269
  let last=''
  return s=>{
    const col=scratchColor[s.tint]
    const passed=s.verdict>0&&s.checked&&s.phase!=='collect'
    const rejected=s.verdict<0&&s.phase==='revise'
    const status=rejected?'#ff6435':passed?'#89ffac':col
    stripe.material.color.set(rejected?'#ff412c':col)
    strip.material.color.copy(stripe.material.color)
    display.visible=!!s.version
    if(!display.visible)return
    const key=[s.version,passed,rejected,status].join()
    if(key===last)return
    last=key
    rect(p,'#08131d',0,0,96,36)
    word(p,'V0'+s.version,7,20,23,col)
    const icon=rejected?['1100011','0110110','0011100','0110110','1100011']:passed?
      ['0000011','0000110','1001100','1111000','0110000']:['1111111','1000001','1011101','1000001','1111111']
    for(let i=0;i<5;i++)for(let j=0;j<7;j++)if(icon[i][j]==='1')rect(p,status,61+j*4,8+i*4,4,4)
    for(let y=1;y<36;y+=3)rect(p,'#07142461',0,y,96,1)
    display.material.map.needsUpdate=true
  }
}

// A short release of vapour from the vent only when the pressure peaks.
function exhaust(stage){
  const mist=Array.from({length:5},()=>stage.glow(stage.scene,0,0,0,0xaae7fd,.18,0))
  return s=>{
    for(const [i,puff] of mist.entries()){
      const u=(s.t-s.lastBurst-.058*i)/.884
      puff.visible=u>0&&u<1
      if(!puff.visible)continue
      puff.position.fromArray(rack(-.876-u*.38+.077*Math.sin(i+u*5.4),1.165+u*(1.31+i*.062),.225+.133*u))
      const size=.087+u*.777
      puff.scale.set(size,size*1.21,1)
      puff.material.opacity=.233*Math.sin(Math.PI*u**.618)
    }
  }
}

export function instruments(stage){
  const {obj,glow,scene}=stage
  const a=paintSurface(256,168),b=paintSurface(224,184),c=paintSurface(164,92)
  const sketch=panel(stage,'Glass keyframes',pen(-.387,1.663,.254),.935,.621,.927,a)
  const render=panel(stage,'Glass load',rack(.429,1.671,.29),.937,.779,-.811,b)
  const tablet=panel(stage,'Tablet leads',pen(.775,1.239,-.021),.629,.4,.927,c)
  tablet.rotateX(-PI*.5)
  const keys=[0,1,2].map(j=>{
    const point=pen(.524+.245*j,1.283,.352)
    return glow(scene,...point,parseInt(ink[j].slice(1),16),.281,.2)
  })
  const enter=obj('WriteKey'),rest=enter.position.y
  const glint=glow(enter,0,.041,0,0xffbb4e,.432,.21)
  const diodes=[]
  enter.traverse(o=>{
    if(o.material?.name==='Soft'){
      o.material=o.material.clone()
      diodes.push(o.material)
    }
  })
  const rollers=[obj('Spool0'),obj('Spool1')],rotor=obj('Rotor')
  const drawer=obj('LibraryDrawer'),base=drawer.position.clone()
  const hands=[0,1,2].map(i=>obj('Hand'+i))
  const wheel=obj('Handwheel'),needle=obj('Needle')
  notes(stage)
  const register=readout(stage),steam=exhaust(stage)
  let frame=-1,phase=0,rot=0
  return {sketch,render,tablet,keys,enter,
    tick(s,dt){
      register(s);steam(s)
      const t=s.t,n=Math.floor(t*9),m=s.load||.226
      const ready=s.phase==='edit'
      const signal=ready?.79+.21*Math.cos(t*4.426):0
      const pressing=s.pressKey||0
      enter.position.y=rest-.042*pressing
      glint.material.opacity=.359*signal+.21*pressing
      for(const d of diodes)d.emissiveIntensity=.356+2.17*signal+3.09*pressing
      phase+=dt*(.24+5.25*(s.read||0))
      rot+=dt*(.28+3.99*m)
      rollers[0].rotation.set(0,.247,phase,'YXZ')
      rollers[1].rotation.set(0,.247,phase*1.193,'YXZ')
      drawer.position.copy(base);drawer.translateZ(.246*(s.read||0))
      rotor.rotation.set(0,-.183,rot,'YXZ')
      wheel.rotation.y=-.811-4.9*m
      needle.rotation.set(0,-.811,2.857-2.606*m+.026*Math.sin(t*23.4),'YXZ')
      const at=t+79423
      hands[0].rotation.z=-TAU*at/43200
      hands[1].rotation.z=-TAU*at/3600
      hands[2].rotation.z=-TAU*Math.floor(at)/60
      for(const [j,l] of keys.entries())l.material.opacity=s.tint===j?.51+.33*Math.sin(t*4.15):.118
      const mark=[n,s.phase,s.version,s.verdict,s.tint,Math.floor(m*32)].join('/')
      if(frame===mark)return
      frame=mark
      design(a,s,n)
      meters(b,s,n)
      chip(c,s,n)
      for(const surface of [sketch,render,tablet])surface.material.map.needsUpdate=true
    }
  }
}
