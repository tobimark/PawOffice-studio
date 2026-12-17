import {sampler,performers,places} from './timbres.js'
import {nocturne} from './nocturne.js'
import {climates} from './climate.js'
import {seats} from './roles.js'

const focus=Object.fromEntries(seats.map(r=>[r.shot,r.id]))
const clamp=x=>Math.max(-1,Math.min(1,x))
const target=(p,val,t,sec=.15)=>p.setTargetAtTime(val,t,sec)
const positions={Mica:-.12,pip:.14,Rivet:-.45,Wisp:-.63,Relay:-.72,Skiff:.57,Forge:.38,Rover:-.45,Kite:.65}
export function soundscape(ac,out,fx){
  const bank=sampler(ac)
  function bus(parent){
    const node=ac.createGain()
    node.gain.value=0;node.connect(parent)
    return node
  }
  const ambient=bus(out),actors=bus(fx),score=bus(out),room=bus(ambient)
  const playMusic=nocturne(ac,score)
  const pan={...positions},previous=new Map()
  // Decorrelated port and starboard air. A filtered layer for each physical
  // source lets the camera approach the train without moving the whole mix.
  const length=8*24000
  const buffer=ac.createBuffer(1,length,24000),data=buffer.getChannelData(0)
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.min(1,i/300,(length-i)/300)
  function layer(pan,cut,type='bandpass',q=.61,parent=room){
    const src=ac.createBufferSource(),bp=ac.createBiquadFilter(),lr=ac.createStereoPanner()
    const amp=bus(parent)
    src.buffer=buffer;src.loop=true
    bp.type=type;bp.frequency.value=cut;bp.Q.value=q
    lr.pan.value=pan
    src.connect(bp).connect(lr).connect(amp)
    src.start(0,Math.random()*6)
    return {gain:amp.gain,pan:lr.pan,hz:bp.frequency}
  }
  const air=layer(-.6,400,'lowpass'),wind=layer(.64,345,'lowpass'),rain=layer(.16,2791,'bandpass',.58)
  const rail=layer(0,159,'bandpass',1.8),wheel=layer(0,934,'bandpass',5.3)
  const motor=layer(.38,298,'bandpass',7),wing=layer(0,782,'bandpass',3.3,actors)
  let mode=2,mix,place='',last=-2,weather='rain',hz=485,wet=1
  let nextDrop=0,nextGull=0,nextWheel=0,nextBelt=0,hold=0,quiet=0,duck=1
  let airborne=false,wasFlying=false,counter=0,seatClock=0
  function setGroup(param,level,t,fade){
    param.cancelAndHoldAtTime(t)
    if(level)target(param,level,t,fade)
    else param.linearRampToValueAtTime(0,t+.072)
  }
  function levels(m,setting){
    mode=m;mix=setting
    const t=ac.currentTime
    setGroup(actors.gain,mode===2?mix.cast/100:0,t,.045)
    setGroup(ambient.gain,mode===2?mix.port/100:0,t,.09)
    setGroup(score.gain,mode===2?mix.music/100*duck:0,t,.096)
    if(mode!==2)bank.stop()
  }
  function climate(f,r,weights){
    hz=f;wet=r
    if(!weights)return
    const id=climates[weights.indexOf(Math.max(...weights))].id
    if(weather!==id){weather=id;nextGull=ac.currentTime+.54}
  }
  function protect(seconds){
    hold=ac.currentTime+seconds
    target(room.gain,.19,ac.currentTime,.033)
    if(mix.music&&mode===2)target(score.gain,mix.music*.001,ac.currentTime,.027)
    duck=.1
  }
  function speak(id,what='',delay=0){
    const t=ac.currentTime
    if(!performers.includes(id)||mode!==2||t<hold||!mix.cast)return
    if(t-(previous.get(id)??-10)<(what==='touch'?.28:1.04))return
    const scale=what==='report'?.88:what==='no'?.84:what==='yes'?1.09:1
    const v=what==='dispatch'||what==='report'?.14:what==='touch'?.22:.175
    previous.set(id,t)
    bank.play(actors,id,v,pan[id]||0,scale*(.979+Math.random()*.042),delay)
    quiet=t+delay+.55
  }
  function crew(children){
    if(mode!==2||ac.currentTime<hold)return
    let count=0
    // Close pairs ping in order. A burst cannot create six simultaneous calls.
    for(const c of children){
      if(!['running','done'].includes(c.status)||!c.role)continue
      if(count>=2||ac.currentTime<seatClock)break
      speak(c.role,c.status==='done'?'report':'dispatch',.08+.235*count++)
    }
    if(count)seatClock=ac.currentTime+.47
  }
  function prop(key){
    if(mode!==2||ac.currentTime<hold)return
    if(key==='boot')bank.play(actors,'boot',.087,pan.Mica+.07*(counter++%2?1:-1),.94+Math.random()*.12)
    else if(places.includes(key))bank.play(actors,key,.165,0,.977+Math.random()*.046)
  }
  function tick(s,shot,status,flying,locate,track){
    const now=ac.currentTime
    if(mode!==2||now-last<.035)return
    last=now
    const sky=shot==='sky'||shot==='window'
    const wide=shot==='room',close=shot==='screen'||shot==='desk'
    const waiting=['approval','question','permission','review'].includes(status)
    const active=['working','planning','merging'].includes(status)
    const work=focus[shot]
    if(locate)locate(pan)
    if(now>=hold){
      const gain=waiting?.24:now<quiet?.42:close?.56:active?.81:1
      if(duck!==gain){
        if(mix.music)target(score.gain,mix.music/100*gain,now,duck<gain?.82:.087)
        duck=gain
      }
      target(room.gain,waiting?.46:now<quiet?.66:1,now,.18)
    }
    if(mix.music)playMusic(now,active,weather,track)
    if(place!==shot){
      if(sky)nextGull=now+.65
      if(place&&places.includes(shot)&&shot!=='desk'&&now>hold)prop(shot)
      place=shot
    }
    const distance=sky?1:wide?.47:close?.23:.34
    const airVol=distance*(weather==='snow'?.111:.179)
    target(air.hz,hz,now);target(wind.hz,hz*.84,now)
    target(air.gain,airVol*(1+.18*Math.sin(s.t*.43)),now)
    target(wind.gain,airVol*(1-.18*Math.sin(s.t*.57)),now)
    target(rain.gain,distance*wet*.052,now)
    const drive=shot==='rack'?.185:shot==='forge'?.135:shot==='halo'?.115:.019
    target(motor.gain,drive*(.875+.125*Math.sin(s.t*3.1)),now)
    target(motor.hz,(shot==='halo'?147:shot==='rack'?204:111)+3*Math.sin(s.t*1.83),now)
    const pass=(s.train||0)*distance,x=s.trainPan||0
    target(rail.gain,pass*.49,now,.061);target(wheel.gain,pass*.104,now,.058)
    target(rail.hz,163-x*36,now);target(wheel.hz,838-x*127,now)
    for(const l of [rail,wheel])target(l.pan,x*.89,now,.044)
    if(pass>.05&&now>nextWheel){
      bank.play(room,'rail',.167*pass,x*.89,1-x*.12)
      nextWheel=now+.34
    }
    if(now>=nextDrop&&wet>.07){
      bank.play(room,'rain',(.027+Math.random()*.041)*wet*distance,Math.random()*1.7-.85,.62+Math.random()*.72)
      nextDrop=now+.134+Math.random()*.65
    }
    if(weather!=='rain'&&now>=nextGull&&now>hold){
      bank.play(room,weather,.099*distance,Math.random()-.5,.93+Math.random()*.14)
      nextGull=now+9+Math.random()*19
    }
    airborne=flying
    target(wing.gain,airborne?(wide?.117:.071):0,now,.097)
    target(wing.pan,clamp(pan.pip),now,.04)
    target(wing.hz,743+42*Math.sin(s.t*26)+94*Math.sin(s.t*6),now,.032)
    if(wasFlying&&!airborne&&now>hold&&now>quiet&&wide)speak('pip','land')
    wasFlying=airborne
    if(active&&now>nextBelt&&now>hold){
      const role=work&&s.occupied?.includes(work)?work:s.freight?'Forge':null
      const station=role&&seats.find(r=>r.id===role)
      if(station){
        bank.play(actors,station.shot,work===role?.117:.055,pan[role],.97+Math.random()*.06)
        nextBelt=now+1.4+Math.random()*1.86
      }
    }
  }
  return {levels,protect,speak,prop,tick,climate,crew}
}
