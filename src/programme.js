import * as T from 'three'
import {paintSurface} from './engine/instruments.js'
import {nibPoint} from './nib.js'
import {seats} from './roles.js'
const palettes={lagoon:['#1b756e','#63ffdd'],amber:['#9e4b21','#ffcc60'],rose:['#813448','#ff7a91']}
export function lampDisplay(ctx,program,t){
  if(!program?.frames?.length)return
  const w=ctx.canvas.width,h=ctx.canvas.height,d=Math.floor(h/8)
  const [dim,lit]=palettes[program.palette]||palettes.lagoon
  const index=Math.floor(t/.4)%program.frames.length,f=program.frames[index]
  ctx.fillStyle='#061521';ctx.fillRect(0,0,w,h)
  const middle=w===h?w/2:w-h/2
  for(let i=0;i<36;i++){
    const x=middle-3*d+(i%6)*d,y=h/2-3*d+Math.floor(i/6)*d
    const l=Number(f[i])
    ctx.fillStyle=['#132c37',dim,lit][l]
    ctx.shadowColor=lit;ctx.shadowBlur=l===2?d*.54:0
    ctx.fillRect(x+1,y+1,d-2,d-2)
    ctx.shadowBlur=0
    if(l){ctx.fillStyle='#ffffff75';ctx.fillRect(x+2,y+2,d-4,1)}
  }
  if(w===h)return
  ctx.fillStyle=lit
  ctx.font='bold 11px monospace';ctx.fillText('07   /   PAW',10,24)
  ctx.fillStyle='#ffecc6';ctx.font='bold 21px Microsoft YaHei';ctx.fillText(program.title,10,78,112)
  for(let i=0;i<program.frames.length;i++){
    ctx.fillStyle=i===index?lit:'#24505b'
    ctx.fillRect(11+14*i,112,11,4)
  }
}
// Operate each instrument in its own visual vocabulary, even when idle.
// Only lampDisplay paints the actual pixels submitted for review.
function statusScreen(ctx,seat,c,t,tablet=false){
  ctx.fillStyle='#081a23';ctx.fillRect(0,0,256,144)
  const on=c?.status==='running'
  const color=on?'#ffc775':c?.status==='done'?'#65f7bd':'#537984'
  ctx.fillStyle=color
  ctx.font='bold 18px monospace'
  const n=seats.indexOf(seat)
  ctx.fillText('0'+(n+1)+'   /   '+['TAPE','BUILD','INK','TEST','PLAN','VERIFY'][n],15,27)
  const clock=on?t:0,ink=on?'#76fee2':'#4c8184'
  const box=(x,y,w,h,tint=color)=>{
    ctx.fillStyle=tint
    ctx.fillRect(Math.round(x),Math.round(y),w,h)
  }
  if(n===2){
    if(tablet)box(0,0,256,144,'#091b24')
    const point=time=>{
      const [x,z]=nibPoint(time)
      return [128+x/.629*256,(tablet?72:62)+z*(tablet?360:242)]
    }
    for(let i=0;i<15;i++)for(let j=0;j<5;j++)box(15+i*16,39+j*15,2,2,'#345057')
    for(let i=0;i<108;i++){
      const [x,y]=point(clock-i*.0224)
      box(x-2,y-2,4,4,i<21?color:ink)
    }
    if(on){
      const [x,y]=point(clock)
      box(x-8,y-1,16,2,'#fff7c0')
      box(x-1,y-8,2,16,'#fff7c0')
    }
    if(tablet)return
  }else if(n===4){
    const wave=clock*2.3
    for(let i=0;i<110;i++){
      const a=i/110*Math.PI*2
      box(65+42*Math.cos(a),72+36*Math.sin(a),3,3,ink)
    }
    for(let i=0;i<43;i++)box(65+i*Math.sin(wave),72-.85*i*Math.cos(wave),3,3,color)
    for(let i=0;i<5;i++){
      const y=45+13*i
      box(134,y,95,2,'#2d5056')
      box(134+(i*31+clock*36)%84,y-2,11,6,ink)
    }
  }else if(n===5){
    for(const x of [38,152]){
      for(let j=0;j<6;j++)for(let i=0;i<6;i++)box(x+i*11,41+j*11,8,8,'#25505b')
      for(const dx of [-5,60])for(const dy of [-6,59]){
        box(x+dx,41+dy,10,3);box(x+dx+3,38+dy,3,9)
      }
      box(x-3,72+Math.sin(clock*4)*28,69,3,ink)
    }
  }else{
    for(let j=0;j<28;j++){
      const h=on?18+Math.sin(j*.7+t*2)*16:4+j%4*2
      box(16+j*8,76+12*Math.cos(j*.46+clock*6)-h/2,5,h)
    }
  }
  ctx.fillStyle=color
  ctx.fillText(({running:'RUN',requested:'QUEUED',done:'DONE',failed:'FAULT',cancelled:'STOP'})[c?.status]||'STANDBY',15,129)
  for(let i=0;i<8;i++)box(139+i*12,119,8,6,on&&i===Math.floor(clock*6)%8?ink:color)
}
export function instrumentsFeed(stage,panels){
  function newMonitor(name){
    const map=new T.CanvasTexture(paintSurface(256,144).canvas)
    map.colorSpace=T.SRGBColorSpace
    const tile=new T.Mesh(new T.PlaneGeometry(1.06,.57),new T.MeshBasicMaterial({map}))
    tile.position.set(0,1.065,.024)
    stage.obj(name).add(tile)
    return tile
  }
  const screens=[panels.sketch,panels.tablet,panels.render,newMonitor('SurveyDesk'),newMonitor('ProofDesk')]
  const roles=[2,2,3,4,5]
  const ctx=paintSurface(256,144)
  let last=-1,previous,version,signal
  function paint(s,job,wall){
    const n=Math.floor(s.t*10)
    const map=screens[0].material.map
    if(n===last&&previous===job&&signal===s.screen&&version===map.version)return
    signal=s.screen
    previous=job;last=n
    screens.forEach((screen,i)=>{
      const seat=seats[roles[i]]
      const c=job.children.find(v=>v.role===seat.id)
      if(job.design&&c?.status==='done')lampDisplay(ctx,job.design,s.t)
      else statusScreen(ctx,seat,c,s.t,i===1)
      const tex=screen.material.map,{width:w,height:h}=tex.image
      const dest=tex.image.getContext('2d')
      dest.drawImage(ctx.canvas,0,0,w,h)
      tex.needsUpdate=true
    })
    version=map.version
    if(s.screen===3&&wall){
      const tube=document.getElementById('kinescope')
      tube.dataset.mode='programme'
      tube.setAttribute('aria-label','七号台 · '+wall.title)
      lampDisplay(tube.querySelector('canvas').getContext('2d'),wall,s.t)
    }
  }
  return paint
}
