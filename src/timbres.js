// Original mono foley and pitched resonators. The atlas and the room use
// exactly the same takes. No samples, speech service or microphone required.
const rate=24000,tau=2*Math.PI
const {sin,exp,min,max}=Math
export const performers=['Mica','pip','Wisp','Forge','Relay','Skiff','Rover','Kite','Rivet','Swell','Bell','Pearl','Pico','Rotor']
export const places=['desk','rack','halo','screen','archive','forge','edit','run','rover','kite']
export function renderTake(name){
  let seed=8129
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1
  const wave=new Float32Array(rate*3)
  let length=0
  // attack, sliding fundamental, wood/brass partials and a dying resonant tail
  function sing(at,f,hz,d,v,attack=.005,partials=[1,.25,.07],decay=5,waver=0){
    let phase=0
    const start=Math.round(at*rate),end=Math.round((at+d)*rate)
    for(let i=start;i<end;i++){
      const t=(i-start)/rate,u=t/d
      phase+=tau/rate*(f+(hz-f)*(u*(2-u))+waver*sin(t*34))
      const a=min(1,t/attack)*exp(-decay*max(0,u-attack/d))*min(1,(d-t)*70)
      let y=0
      for(let j=0;j<partials.length;j++)y+=partials[j]*sin(phase*(j+1))
      wave[i]+=y*v*a
    }
    length=max(length,end)
  }
  function hiss(at,f,hz,d,v,attack=.006,decay=4){
    let l=0,b=0
    const start=Math.round(at*rate),end=Math.round((at+d)*rate)
    for(let i=start;i<end;i++){
      const t=(i-start)/rate,u=t/d
      const k=2*sin(Math.PI*(f+(hz-f)*u)/rate)
      l+=k*b;b+=k*(rand()-l-.48*b)
      wave[i]+=v*b*min(1,t/attack)*exp(-decay*max(0,u-attack/d))*min(1,(d-t)*100)
    }
    length=max(length,end)
  }
  function strike(at,f,v,d=.3,metal=1){
    hiss(at,1600,740,.046,v*.33,.001)
    sing(at,f*1.17,f,d,v,.002,[1,.16],7)
    sing(at+.001,f*2.83,f*2.78,d*.86,v*.42*metal,.002,[1],7)
    sing(at,f*4.29,f*4.27,d*.82,v*.2*metal,.001,[1],9)
  }
  function glass(at,f,v,d=.81){
    sing(at,f*1.009,f,d,v,.012,[1,.08],5)
    sing(at,f*2.01,f*2.005,d*.79,v*.22,.009,[1])
    sing(at,f*3.86,f*3.86,d*.33,v*.09,.003,[1])
  }
  const vowel=[.83,.41,.19,.27,.15,.07]
  switch(name){
    case 'Mica': // warm ceramic chest, two articulated syllables
      strike(0,177,.29,.17,.35)
      sing(.017,252,297,.204,.65,.025,vowel,3,4)
      sing(.164,388,330,.34,.57,.036,vowel,4,5)
      glass(.177,661,.16,.51)
      break
    case 'pip': // breath in a brass whistle, tiny rising answer
      hiss(0,1700,2900,.28,.1,.041)
      sing(.01,742,988,.14,.53,.024,[1,.16],3.7,18)
      sing(.135,990,1320,.224,.38,.032,[1,.1],3.5,23)
      glass(.18,1320,.12,.32)
      break
    case 'Wisp': // tape winds backwards into a single radio harmonic
      hiss(0,480,3300,.25,.29,.12,3)
      sing(.04,1330,547,.35,.24,.086,[1,.1],3,12)
      sing(.23,554,554,.204,.51,.008,[1,.06,.22])
      sing(.325,1108,1108,.15,.23)
      break
    case 'Forge': // cylinder, heavy die, rebound of the anvil
      hiss(0,550,1820,.28,.29,.054)
      strike(.141,103,.91,.39,1.52);strike(.227,169,.36,.25)
      glass(.145,627,.25,.67)
      break
    case 'Relay': // two graphite strokes, nib lifted from paper
      hiss(0,2310,890,.153,.44,.037,3);hiss(.12,1320,3540,.215,.34,.049,3.8)
      sing(.029,445,603,.116,.27,.016,[1,.33,.23])
      strike(.299,612,.51,.23,.3)
      break
    case 'Skiff': // staggered steel tarsus taps
      for(const [t,f,v] of [[0,270,.57],[.061,341,.46],[.215,248,.79],[.291,493,.38]])strike(t,f,v,.174,1.26)
      break
    case 'Rover': // blueprint unfurl, open fifth
      hiss(.005,350,2400,.41,.14,.16,3)
      sing(0,149,147,.66,.48,.052,[1,.55,.16,.05],4)
      sing(.142,215,220,.61,.43,.051,[1,.27,.34],4)
      glass(.224,440,.17,.52)
      break
    case 'Kite': // elastic suction cups, three uneven pops
      for(const [t,f] of [[0,245],[.136,328],[.318,196]]){
        sing(t,f*.68,f*1.48,.139,.82,.012,[1,.11],5.3)
        hiss(t,1550,650,.073,.13)
      }
      break
    case 'Rivet':
      for(let i=0;i<3;i++){
        strike(.104*i,841,.22,.11,.44)
        sing(.104*i,1320+i*135,1940-i*306,.112,.44,.016,[1,.095],3,39)
      }
      break
    case 'Swell':
      sing(0,147,98,1.96,.68,.38,[1,.69,.14,.26],2.65,2.4)
      sing(.331,294,220,1.66,.35,.28,[1,.36],3,4)
      hiss(.08,300,188,1.58,.088,.36,2)
      break
    case 'Bell':
      for(const [t,f] of [[0,659],[.118,988],[.329,1318]])glass(t,f,.51,1.12)
      hiss(0,722,1470,.54,.07,.07)
      break
    case 'Pearl':
      glass(0,330,.21,1.64)
      hiss(0,230,424,1.6,.11,.19,2)
      for(const [t,f] of [[.09,294],[.31,440],[.39,587],[.93,659]])
        sing(t,f*.73,f,.172,.41,.014,[1,.11],4)
      break
    case 'Pico': // key click, two bubbles and a soft square-wave reply
      strike(0,213,.23,.088,.28)
      sing(.016,289,587,.115,.56,.009,[1,.1],3.6)
      sing(.124,462,880,.124,.48,.013,[1,.09],3.8)
      sing(.206,784,784,.222,.31,.009,[1,0,.17,0,.05],4)
      glass(.209,784,.12,.4)
      break
    case 'Rotor': // alternating blade passes, pincer ratchet and a little chirrup
      sing(0,139,196,.78,.083,.15,[1,.36,.13],3)
      for(let i=0;i<12;i++){
        const t=i*(.099-.002*i),v=sin(Math.PI*(i+1)/13)
        hiss(t,i%2?715:990,274,.092,v*(i%2?.14:.22),.012,3)
      }
      strike(.409,527,.32,.083,1.4);strike(.473,351,.4,.129,1.12)
      sing(.558,626,513,.125,.41,.016,[1,.2,.08],3,14)
      sing(.656,733,932,.237,.37,.023,[1,.14,.05],4,12)
      break
    case 'boot':
      strike(0,102,.72,.18,.62);strike(.026,213,.38,.09,.26);hiss(.008,880,291,.109,.22)
      break
    case 'desk':
      strike(0,199,.58,.103,.25);strike(.042,326,.42,.095,.35)
      hiss(0,1370,636,.1,.12)
      break
    case 'rack':
      strike(0,331,.57,.128);strike(.071,222,.56,.14)
      sing(.065,166,294,.38,.24,.02,[1,.44,.19,.18])
      break
    case 'halo':
      glass(0,293.7,.48,1.09);glass(.099,440,.36,.94);glass(.204,659,.28,.81)
      break
    case 'screen':
      strike(0,169,.46,.165)
      hiss(.021,3200,350,.39,.19,.04)
      sing(.074,131,98,.64,.34,.034,[1,.36,.24])
      break
    case 'archive':
      for(let i=0;i<6;i++)strike(i*.025+i*i*.005,239+i*40,.41,.08,.51)
      hiss(0,940,302,.33,.26)
      break
    case 'forge':
      hiss(0,580,1720,.52,.32,.117)
      strike(.19,83,.92,.4,1.2);strike(.358,146,.37,.31)
      break
    case 'edit':
      for(let i=0;i<3;i++)hiss(i*.104,600+i*640,2230-i*690,.144,.33,.025,3)
      sing(0,391,846,.23,.26,.02,[1,.1,.3])
      break
    case 'run':
      for(const t of [0,.122,.27]){strike(t,368,.43,.11,.41);sing(t,740,740,t>.2?.235:.1,.25)}
      break
    case 'rover':hiss(0,3400,377,.53,.41,.118);strike(.37,219,.64,.18,.6);break
    case 'kite':strike(0,359,.52,.107);hiss(.05,446,1875,.262,.31,.06);strike(.251,661,.47,.21);break
    case 'rain':strike(0,1095,.29,.119,.23);sing(0,697,985,.124,.5,.006,[1],6);break
    case 'mist':
      sing(0,111,110,1.94,.72,.25,[1,.56,.33,.13],2.1,1.2)
      sing(.13,167,165,1.74,.34,.33,[1,.4,.19],2.7,.71);break
    case 'sun':
      for(const [t,d] of [[0,.39],[.48,.25]]){
        sing(t,771,1198,d*.5,.34,.044,[1,.21,.08],1.3,36)
        sing(t+d*.42,1170,781,d*.74,.36,.035,[1,.25,.08],3,32)
      }break
    case 'ember':
      for(let i=0;i<8;i++)hiss(i*.078+rand()*.04+.04,1720,774,.045,.36,.001)
      strike(.379,137,.37,.35);break
    case 'foundry':strike(0,123,.77,.57,1.61);strike(.31,164,.47,.61);glass(.315,493,.25,1.47);break
    case 'midnight':glass(0,293.66,.58,1.96);glass(.257,294.32,.37,1.61);break
    case 'night':
      for(let i=0;i<3;i++)sing(i*.173,2280,2650,.15,.29,.041,[1,.08],3,74)
      glass(.16,734,.18,.85);break
    case 'snow':hiss(0,425,970,1.46,.17,.31,2.8);glass(.073,988,.31,1.36);glass(.398,1480,.21,1.17);break
    case 'rail':
      strike(0,93,.7,.21,.67);strike(.084,152,.52,.2,.9)
      hiss(.003,417,226,.286,.19)
      break
    default:throw Error('Unknown sound '+name)
  }
  // Two soft early reflections inside the steel workshop.
  const tail=Math.round(rate*.081)
  const data=new Float32Array(length+tail)
  let peak=.001
  for(let i=0;i<length;i++){
    data[i]+=wave[i]
    data[i+799]+=wave[i]*.125
    data[i+tail]+=wave[i]*.068
  }
  for(const a of data)peak=max(peak,Math.abs(a))
  for(let i=0;i<data.length;i++)data[i]*=.83/peak
  return data
}

export function sampler(ac){
  const cache=new Map(),voices=new Set()
  function take(key){
    if(cache.has(key))return cache.get(key)
    const data=renderTake(key),buffer=ac.createBuffer(1,data.length,rate)
    buffer.getChannelData(0).set(data)
    cache.set(key,buffer)
    return buffer
  }
  function play(bus,name,volume,pan=0,pitch=1,delay=0){
    if(voices.size>=16||!volume)return
    const src=ac.createBufferSource(),g=ac.createGain(),lr=ac.createStereoPanner()
    src.buffer=take(name)
    src.playbackRate.value=pitch;g.gain.value=volume;lr.pan.value=Math.min(.91,Math.max(-.91,pan))
    src.connect(g).connect(lr).connect(bus)
    voices.add(src)
    src.onended=()=>{voices.delete(src);src.disconnect();g.disconnect();lr.disconnect()}
    src.start(ac.currentTime+delay)
  }
  return {play,take,stop(){for(const src of voices)src.stop()}}
}
