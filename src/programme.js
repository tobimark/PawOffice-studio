import * as T from 'three'
import {paintSurface} from './engine/instruments.js'
import {nibPoint} from './nib.js'
import {seats} from './roles.js'
import {seatState} from './signals.js'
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
// The scope compares the actual sixteen measured beats, not a decorative
// success waveform. A missing sample is shown as a gap with a red mark.
function scope(ctx,result){
  const {actual,expected}=result
  for(let i=0;i<16;i++){
    const x=35+i*13
    const wrong=actual[i]!==expected[i]
    if(wrong){
      ctx.fillStyle='#542631';ctx.fillRect(x,36,13,99)
    }
    for(const [data,base,color] of [[expected,74,'#91ced2'],[actual,126,wrong?'#ff7754':'#99fdd4']]){
      ctx.fillStyle=color
      if(!(data[i]>=0)){
        ctx.fillRect(x+4,base-22,5,12);ctx.fillRect(x+4,base-6,5,5)
        continue
      }
      const y=base-data[i]*14
      if(i&&data[i-1]>=0){
        const from=base-data[i-1]*14
        ctx.fillRect(x,Math.min(y,from),3,Math.abs(y-from)+3)
      }
      ctx.fillRect(x,y,13,4)
    }
    if(i===7){
      ctx.fillStyle='#f0da9b';ctx.fillRect(x+12,36,2,100)
    }
  }
  ctx.font='bold 17px Consolas, monospace'
  ctx.fillStyle='#91ced2';ctx.fillText('REF',3,68)
  ctx.fillStyle=result.ok?'#99fdd4':'#ff7754';ctx.fillText('OUT',3,119)
}
function deviceScreen(ctx,job,call,t){
  const {kind,status}=call
  const hold=status==='pending',denied=status==='denied'
  const bad=status==='failed'||denied,run=status==='running'
  const hue=bad?'#ff785f':hold?'#ffc665':kind==='Bash'?'#d4adff':kind==='Write'?'#ffac72':'#82f7cd'
  const measured=job.project?.test
  const result=kind==='Test'&&!run&&!hold&&!denied&&measured?.ok===!bad&&
    (!call.hash||call.hash===measured.hash)?measured:null
  const tag=hold?'HOLD':denied?'STOP':result?result.passed+'/'+result.total:bad?'FAIL':run?'RUN':'DONE'
  const box=(x,y,w,h,ink=hue)=>{ctx.fillStyle=ink;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  box(0,0,256,144,'#071823')
  box(0,0,256,31,hue)
  ctx.fillStyle='#13202e'
  ctx.font='bold 26px Consolas, monospace'
  ctx.fillText(kind.toUpperCase(),11,24)
  ctx.fillText(tag,244-ctx.measureText(tag).width,24)
  if(result?.expected?.length===16&&Array.isArray(result.actual))return scope(ctx,result)
  for(let i=0;i<12;i++)box(9+i*21,39,1,95,'#153843')
  for(let i=0;i<5;i++)box(9,43+i*21,235,1,'#153843')
  if(kind==='Edit'||kind==='Write'){
    const file=job.project?.files?.find(file=>file.name==='signal.js')
    const lines=hold&&call.id===job.gate?.call?job.gate?.preview?.lines:
      status==='done'&&(!call.hash||call.hash===file?.hash)?file?.lines:null
    // Lengths and +/- strips come from the reviewed patch. No proposal or
    // actual diff available? Leave an empty platen with only a print head.
    if(lines?.length){
      const first=lines.findIndex(line=>line.op!==' ')
      const start=Math.max(0,first-1)
      for(const [i,line] of lines.slice(start,start+6).entries()){
        const y=47+i*15
        const ink=line.op===' '? '#507482':line.op==='-'?'#ff795d':hold?hue:'#82f7cd'
        if(line.op!==' ')box(18,y+3,14,4,ink)
        if(line.op==='+')box(23,y-2,4,14,ink)
        box(41,y,Math.min(121,line.text.length*4),8,ink)
      }
    }else{
      box(31,49,121,3);box(31,120,121,3)
      box(31,49,3,73);box(149,49,3,73)
      if(run){
        if(kind==='Edit')box(79+43*Math.sin(t*5),54,11,61)
        else box(36,58+56*((t*1.6)%1),109,6)
      }
    }
    if(hold){
      box(181,79,51,39);box(188,58,8,24);box(217,58,8,24);box(188,52,37,8)
      box(203,90,8,17,'#3b271f')
    }else if(!bad){
      if(kind==='Write'){
        box(185,49,37,50);box(174,96,59,17)
        box(186,102,36,5,'#3b271f')
      }else{
        for(let i=0;i<6;i++)box(181+i*7,98-i*8,13,13)
        box(177,113,48,5)
      }
    }
  }else if(kind==='Bash'){
    for(let i=0;i<7;i++)for(const side of [-1,1])box(23+7*i,81+side*(35-6*i),12,12)
    box(89,114,run&&Math.floor(t*4)%2?29:61,9)
  }else if(run){
    for(let i=0;i<17;i++)box(22+i*12,68+21*Math.sin(t*5-i*.43),7,31)
  }
  if(bad)for(let i=0;i<8;i++){
    box(177+i*7,52+i*7,12,12)
    box(177+i*7,101-i*7,12,12)
  }
}

function statusScreen(ctx,seat,state,t,tablet=false,code=false){
  ctx.fillStyle='#081a23';ctx.fillRect(0,0,256,144)
  const on=state==='running'
  const color=on?'#ffc775':state==='done'?'#65f7bd':state==='waiting'?'#ff9b52':state==='failed'?'#ff775f':'#537984'
  ctx.fillStyle=color
  ctx.font='bold 18px monospace'
  const n=seats.indexOf(seat)
  ctx.fillText('0'+(n+1)+'   /   '+(code&&state?'AGENT':['TAPE','BUILD','INK','TEST','PLAN','VERIFY'][n]),15,27)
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
  ctx.fillText(({running:'RUN',requested:'QUEUED',waiting:'HOLD',done:'DONE',failed:'FAULT',cancelled:'STOP'})[state]||'STANDBY',15,129)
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
  const cache=[]
  let last=-1,previous,version,signal
  function paint(s,job,wall){
    const n=Math.floor(s.t*10)
    const map=screens[0].material.map
    if(n===last&&previous===job&&signal===s.screen&&version===map.version)return
    signal=s.screen
    previous=job;last=n
    screens.forEach((screen,i)=>{
      const seat=seats[roles[i]]
      const state=seatState(job,seat.id),code=job.kind==='code'
      const tool=s.machines?.[seat.id]?.call
      const retained=code&&i===2&&job.project?.test&&job.status!=='permission'
      // The two front monitors have no other writer. Keep static textures
      // on the GPU; only animated clips need a recurring upload.
      if(i>=3){
        const stamp=state==='running'||job.design?null:(code?'C':'L')+(state||'-')
        if(stamp&&cache[i]===stamp)return
        cache[i]=stamp
      }
      if(job.design&&state==='done')lampDisplay(ctx,job.design,s.t)
      else if(i!==1&&tool)deviceScreen(ctx,job,tool,s.t)
      else if(retained&&state!=='running'&&state!=='waiting')deviceScreen(ctx,job,{kind:'Test',status:job.project.test.ok?'done':'failed'},s.t)
      else statusScreen(ctx,seat,state,s.t,i===1,code)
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
