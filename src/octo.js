import {MathUtils,Vector3,CatmullRomCurve3,Euler,DataTexture,Mesh,PlaneGeometry,MeshBasicMaterial} from 'three'

const {sin,cos,PI}=Math
const ease=(t,a,b)=>MathUtils.smoothstep(t,a,b)
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
const v=(...p)=>new Vector3(...p)
function tangent(line,i,out){
  return out.subVectors(line[Math.min(line.length-1,i+1)],line[Math.max(0,i-1)]).normalize()
}
// Arm space is the common OctoRig bind space. Each vertebra transports one
// ring of soft hose and, on every other joint, its own enamel pressure shell.
export function octo({scene},stage){
  const get=id=>scene.getObjectByName('Octo'+id)
  const face=get('Mantle'),base=face.position.clone()
  const hub=get('Chassis'),centre=hub.position.clone()
  const lenses=['L','R'].map(k=>get('Lens'+k)),eyes=['L','R'].map(k=>get('Eye'+k))
  const slides=['L','R'].map(k=>get('Slide'+k))
  // A tiny proof light between the tips, lit only by a voluntary greeting.
  const pixels=['00100100','01111110','01111110','00111100','00011000'].reverse()
  const data=Uint8Array.from(pixels.join('').split('').flatMap(ch=>[126,255,234,ch==='1'?255:0]))
  const map=new DataTexture(data,8,5)
  map.needsUpdate=true
  const proof=new Mesh(new PlaneGeometry(.319,.202),new MeshBasicMaterial({map,alphaTest:.5,color:0xffffff}))
  proof.position.set(0,.468,1.005)
  proof.rotation.x=-.448
  proof.visible=false
  scene.add(proof)
  const glow=stage.glow(scene,0,.468,1.02,0x53eee5,.686,0)
  const line=Array.from({length:8},(_,i)=>{
    const joints=Array.from({length:i<6?17:25},(_,j)=>get('Arm'+i+'_'+String(j).padStart(2,'0')))
    const rest=joints.map(j=>j.position.clone())
    const aim=rest.map((_,j)=>tangent(rest,j,v()))
    const under=stage.shadow(.681,.624,.97)
    return {joints,rest,aim,path:joints.map(j=>j.position),under}
  })
  const zero=v(),up=v(),turn=v(),shift=v(),slot=v()
  const targets=Array.from({length:6},()=>v())
  const custom=new CatmullRomCurve3(targets,false,'catmullrom',.42)
  custom.arcLengthDivisions=54
  const fallback=v(5.71,.625,10.321)
  const compare=new Euler(0,0,0),flat=new Euler(-PI/2,-.37,0)
  const rack=stage.obj('ProofDesk')
  let work=false,cycle=-1,step=0,action='',elapsed=10
  // A full handling cycle always puts the sample back. The two groups
  // of three planted arms advance separately, then the mantle follows.
  function set(mode){work=mode==='work'}
  function emote(name){action=name;elapsed=0}
  function tick(dt,t,route){
    elapsed+=dt
    if(work&&cycle<0)cycle=0
    if(cycle>=0){
      cycle+=dt
      if(cycle>3.1)cycle=work?cycle-3.1:-1
    }
    const handling=cycle>=0,visit=handling||work
    step=MathUtils.clamp(step+dt*(visit?1:-1)*1.44,0,1)
    const advance=ease(step,.05,.97)
    const hold=pulse(cycle,.77,1.35,1.98,2.52)
    const pick=pulse(cycle,.01,.739,2.56,3.10)
    const lift=pulse(cycle,.745,.94,2.31,2.547)
    const reach=pick*(1-hold)
    const beat=pulse(elapsed,0,.62,1.84,2.487)
    const heart=action==='wave'&&!visit?beat:0
    const light=heart*pulse(elapsed,.5,.75,1.77,1.928)
    proof.visible=light>.019
    glow.material.opacity=.58*light
    proof.scale.setScalar(light*(.921+.081*sin(elapsed*10)))
    const nod=action==='yes'?beat*sin(elapsed*8):0
    const shake=action==='no'?beat*sin(elapsed*9):0
    const drum=action==='drum'&&!visit?beat:0
    const shade=action==='shade'&&!visit?beat:0
    const curl=action==='curl'&&!visit?beat:0
    const idle=1-pick
    const breath=.024*sin(2.36*t)+.006*sin(4.72*t)
    shift.set(.181*advance+.022*sin(1.42*t),breath-.048*sin(PI*step)+.087*heart+.049*hold,.094*advance)
    face.position.copy(base).add(shift)
    face.rotation.set(-.179+.061*cos(t*1.72)+.375*reach+.334*hold+.21*nod,
      .107*sin(t*1.27)*idle-.148*idle+.777*reach+.12*hold*sin(t*4)+.48*shake,
      .056*sin(t*1.51)+.13*heart-.092*reach,'YXZ')
    if(route){
      face.rotation.y+=route.turn<-.4?-.31*route.u:.63*route.u
      face.rotation.z+=.072*route.stride
    }
    face.rotation.z+=.192*shade+.087*drum*cos(elapsed*11)
    face.rotation.x+=.21*drum-.17*curl
    hub.position.copy(centre).add(shift)
    hub.rotation.set(.035*reach,.12*face.rotation.y,.09*face.rotation.z,'YXZ')
    if(rack){
      slot.set(-.254,.6535,.473)
      rack.localToWorld(slot)
    }else slot.copy(fallback)
    scene.worldToLocal(slot)
    const blink=1-.94*Math.max(0,cos(t*1.73+.16))**175*(1-heart)
    for(let i=0;i<2;i++){
      const side=i*2-1
      const lens=lenses[i],eye=eyes[i]
      lens.rotation.y=side*(.148-.295*hold-.138*reach)+.076*sin(2*t)
      lens.rotation.z=side*(.036+.195*heart-.133*hold)
      lens.position.z=.403+.061*hold+.032*reach*(i?1:0)
      eye.scale.y=blink*(1-.35*hold)*(i?1-.91*heart*pulse(elapsed,.5,.68,1.23,1.47):1)
      eye.position.x=-side*(.022+.032*hold)+.014*sin(t*1.39)
      eye.position.y=.019*sin(2.54*t)-.053*hold-.024*reach
    }
    for(let i=0;i<8;i++){
      const {rest,path,aim,joints,under}=line[i],side=i%2?1:-1
      const n=path.length-1,front=i>=6
      const gait=i===0||i===3||i===4?ease(step,0,.49):ease(step,.51,1)
      const foot=sin(gait*PI)
      const anchor=rest[12]
      const land=route&&!front?route.foot(i===0||i===3||i===4?0:1,anchor.x,anchor.z):null
      if(front){
        const left=i===6
        targets[0].copy(rest[0]).add(shift)
        // The reference frame comes from under the mantle. The subject
        // is picked off the desk and rotated upright for a paired comparison.
        const end=targets[5]
        if(left)end.set(-.245,.516,.52).add(shift)
        else end.copy(slot).add(up.set(0,.065+.205*lift,0))
        end.lerp(up.set(side*.216,.699+.022*cos(4.7*t),.916).add(shift),hold)
        const display=slides[left?0:1]
        display.visible=left?hold>.13:true
        display.position.copy(end).add(up.set(0,-.065+.052*hold,.075*hold))
        display.rotation.copy(compare.set(flat.x*(1-hold)-.127*hold,flat.y*(1-hold)+(.053-side*.197)*hold,-side*.126*hold,'YXZ'))
        if(heart>0){
          // A pair of mirrored coils, the two curled ends meeting above the V.
          targets[1].set(side*.109,.161,.859)
          targets[2].set(side*.503,.413,.964)
          targets[3].set(side*.428,.773,.941)
          targets[4].set(side*.193,.814,.957)
          end.set(side*.058,.658,.987)
        }else if(left){
          targets[1].set(-.29,.346,.626).add(shift)
          targets[2].set(-.576,.306,.823).add(shift)
          targets[3].set(-.734,.546,.868).add(shift)
          targets[4].set(-.547,.696,.864).add(shift)
        }else{
          targets[1].set(.523,.673,.369).add(shift)
          targets[2].set(.838,.865,.307).add(shift)
          targets[3].set(.916,1.298+.085*lift,.054).add(shift)
          targets[4].set(end.x-.176,end.y+.166,end.z+.194)
          targets[1].lerp(up.set(.436,.33,.648).add(shift),hold)
          targets[2].lerp(up.set(.663,.291,.814).add(shift),hold)
          targets[3].lerp(up.set(.755,.514,.91).add(shift),hold)
          targets[4].lerp(up.set(.537,.695,.831).add(shift),hold)
        }
        if(pick>0||heart>0)custom.updateArcLengths()
      }
      for(let j=0;j<=n;j++){
        const w=j/n,q=path[j].copy(rest[j])
        if(!front){
          const plant=ease(w,.05,.593)
          q.addScaledVector(shift,1-plant)
          q.x+=plant*(.181*gait+.081*side*foot)
          q.z+=plant*.094*gait
          q.y+=plant*(.116*foot+.018*(1+sin(t*2.7+i))*ease(w,.833,1))
          if(land){
            q.x+=plant*(land.x-anchor.x)
            q.z+=plant*(land.z-anchor.z)
            q.y+=plant*.174*land.lift
          }
        }else{
          q.addScaledVector(shift,1-ease(w,.03,.44))
          q.x+=side*.055*sin(t*2.33+i)*w*w
          q.y+=.083*(1+sin(t*2.68+i))*ease(w,.53,1)
          q.z+=.063*cos(t*2.11+i)*w*w
          const end=ease(w,.36,1)
          q.y+=end*(drum*(.188+.187*cos(elapsed*11+side*PI/2))+curl*(.44+.23*sin(w*7+elapsed*4)))
          q.x+=end*side*.285*curl*cos(w*5+elapsed*4)
          if(side<0){
            q.y+=end*.97*shade
            q.x+=end*.75*shade
            q.z-=end*.46*shade
          }
          const show=heart||(i===6?hold:pick)
          if(show>0)q.lerp(custom.getPointAt(w,up),show)
        }
      }
      if(i===6&&slides[0].visible){
        slides[0].position.copy(path[n]).add(up.set(0,-.065+.052*hold,.075*hold))
      }
      for(let j=0;j<=n;j++)joints[j].quaternion.setFromUnitVectors(aim[j],tangent(path,j,turn))
      const sole=path[front?10:12]
      scene.localToWorld(zero.copy(sole))
      under.position.set(zero.x,-.618,zero.z)
      under.material.opacity=Math.max(0,1.04-sole.y*1.57)
    }
  }
  return {face,tick,set,emote}
}
