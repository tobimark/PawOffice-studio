// The regular studio starts in rain. The first project welcome uses sun
// when no weather preference has been saved. A/B/C take their sky colours,
// lunar fill and key hues from the supplied Windpost 07 lighting study.
// Intensities and window spill are metered for the larger enclosed deck.
// sky = horizon, zenith, cloud, coverage, noise offset (Windpost units).
// lights = key, rim, moon, fill, hemisphere. port = city haze tint, density.
const rain={
  id:'rain',name:'港雨',sky:[[.167,.25,.352],[.068,.102,.163],[.286,.359,.414],.621,1],
  lights:[[0xffcd94,76],[0x99deff,81],[9286359,.42*.76],[11388125,.61*.76],[0x7192cb,.28]],
  port:[0x929ebc,0],spill:[0,0,0],env:.33,tone:[.891,1.419,.414,.249],air:485,wet:1
}
const mist={
  id:'mist',name:'海雾',sky:[[.51,.64,.65],[.14,.239,.31],[.73,.8,.71],.87,1],
  lights:[[0xffd69a,68],[0xb0f9f2,76],[0xb4e3ec,.88],[0xa8dded,.51],[0x92bbc3,.46]],
  port:[0xaacccd,1],spill:[.15,.28,.31],env:.42,tone:[.89,1.26,.42,.25],air:340,fog:1
}
const sun={
  id:'sun',name:'晴昼',sky:mist.sky,solar:1,
  lights:[[0xffd698,81],[0xffdf83,88],[0xffca7c,1.58],[0xc1dbff,.73],[0xffebbc,.68]],
  port:[0xffb55e,.87],spill:[1.28,.57,.15],env:.52,tone:[.86,1.12,.42,.28],air:742
}
const ember={
  id:'ember',name:'余烬',sky:[[.083,.084,.103],[.018,.025,.049],[.159,.141,.129],.68,2],
  lights:[[16759937,104],[8628444,89],[0xff8346,.84],[12633817,.44*.76],[7637161,.41]],
  port:[0xea7857,.59],spill:[.58,.132,.04],env:.29,tone:[.88,1.13,.49,.3],air:552,ember:1
}
const foundry={
  id:'foundry',name:'蓝调',sky:[[.107,.145,.164],[.037,.067,.11],[.155,.204,.212],.66,1],
  lights:[[15134199,83],[6665166,65],[11652342,.7*.76],[11452114,.85*.76],[10994137,.54]],
  port:[0x75b8ba,.3],spill:[.058,.14,.15],env:.41,tone:[.91,.68,.45,.18],air:690
}
const midnight={
  id:'midnight',name:'子夜',sky:[[.06,.092,.139],[.013,.024,.044],[.094,.139,.191],.46,0],
  lights:[[16760710,74],[7849441,81],[9286359,.42*.76],[11388125,.61*.76],[9152974,.31]],
  port:[0x182b50,.5],spill:[.024,.046,.091],env:.33,tone:[.91,1.02,.52,.24],air:402,moon:1
}
const night={
  id:'night',name:'星夜',sky:midnight.sky,stars:1,
  lights:[[0xffb671,68],[0x78aeff,77],[0x808dff,.76],[0x988bdb,.47],[0x8077cb,.37]],
  port:[0x37327e,.39],spill:[.043,.061,.17],env:.31,tone:[.88,1.36,.41,.26],air:298
}
const snow={
  id:'snow',name:'落雪',sky:[[.268,.372,.553],[.067,.106,.192],[.523,.595,.72],.89,0],
  lights:[[0xffcb85,78],[0xb2e4ff,87],[0xb7dcff,1.13],[0xb3bcf8,.52],[0x91a7ef,.56]],
  port:[0xb6cffb,.61],spill:[.154,.21,.38],env:.41,tone:[.92,1.24,.39,.2],air:248,snow:1
}
export const climates=[rain,mist,sun,ember,foundry,midnight,night,snow]
export const interval=120
const index=id=>climates.findIndex(c=>c.id===id)
export function readWeather(storage,fallback=rain.id){
  try{
    const pref=JSON.parse(storage.getItem('paw.weather'))
    if(index(pref?.id)>=0)return {id:pref.id,auto:pref.auto===true}
  }catch{}
  return {id:fallback,auto:false}
}

// Crossfade all the properties together, including the solar and lunar
// contributions. A second click starts at the *current* mixture.
export function forecast(pref,apply,signal){
  let slot=Math.max(0,index(pref.id)),auto=pref.auto===true
  let elapsed=0,duration=0,age=0
  const mix=climates.map((_,i)=>Number(i===slot)),from=mix.slice()
  const publish=()=>signal(climates[slot],auto,slot)
  function select(step,manual=true){
    if(manual)auto=false
    slot=(slot+step+climates.length)%climates.length
    age=elapsed=0
    duration=manual?1.8:12
    for(let i=0;i<mix.length;i++)from[i]=mix[i]
    publish()
  }
  function tick(dt){
    if(auto&&(age+=dt)>=interval)select(1,false)
    if(elapsed>=duration)return
    elapsed=Math.min(duration,elapsed+dt)
    const f=elapsed/duration,p=f*f*(3-2*f)
    for(let i=0;i<mix.length;i++)mix[i]=from[i]*(1-p)+(i===slot?p:0)
    apply(mix)
  }
  publish()
  apply(mix)
  return {tick,select,toggle(){auto=!auto;age=0;publish()},get moving(){return elapsed<duration}}
}
