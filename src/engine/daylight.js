import * as T from 'three'
import {climates} from '../climate.js'

// Everything refers to the same radiance mixture. Never duplicate shadow
// casters, recompile a material or replace a render target for a weather change.
export function lightWeather(stage,sound){
  const {daylight,sky,wet,snow,spill,port,fog}=stage.climate
  const tone=stage.lens.tone
  const plates=climates.map(c=>({
    ...c,lights:c.lights.map(([hex,power])=>[new T.Color(hex),power]),
    low:new T.Vector3(...c.sky[0]),high:new T.Vector3(...c.sky[1]),cloud:new T.Vector3(...c.sky[2]),
    tone:new T.Vector4(...c.tone),spill:new T.Vector3(...c.spill),
    port:new T.Vector4(...new T.Color(c.port[0]).toArray(),1).multiplyScalar(c.port[1])
  }))
  return mix=>{
    for(const light of daylight){light.color.setRGB(0,0,0);light.intensity=0}
    sky.low.value.setScalar(0);sky.high.value.setScalar(0);sky.cloud.value.setScalar(0)
    sky.cloudMix.value=sky.skyKind.value=sky.moonDisc.value=sky.embers.value=0
    wet.value=snow.value=fog.value=stage.scene.environmentIntensity=0
    tone.setScalar(0);port.value.setScalar(0);spill.value.setScalar(0)
    let sun=0,stars=0,air=0
    for(let i=0;i<mix.length;i++){
      const n=mix[i],p=plates[i]
      if(n<=0)continue
      for(let j=0;j<daylight.length;j++){
        const l=daylight[j],[color,power]=p.lights[j]
        l.intensity+=n*power
        l.color.r+=color.r*n;l.color.g+=color.g*n;l.color.b+=color.b*n
      }
      stage.scene.environmentIntensity+=.66*n*p.env
      sky.low.value.addScaledVector(p.low,n)
      sky.high.value.addScaledVector(p.high,n)
      sky.cloud.value.addScaledVector(p.cloud,n)
      sky.cloudMix.value+=p.sky[3]*n;sky.skyKind.value+=p.sky[4]*n
      sky.moonDisc.value+=(p.moon||0)*n;sky.embers.value+=(p.ember||0)*n
      sun+=(p.solar||0)*n;stars+=(p.stars||0)*n
      tone.addScaledVector(p.tone,n)
      port.value.addScaledVector(p.port,n)
      spill.value.addScaledVector(p.spill,n)
      wet.value+=(p.wet||0)*n;snow.value+=(p.snow||0)*n
      fog.value+=(p.fog||0)*n;air+=p.air*n
    }
    // Normalise pre-multiplied colours, so the first frame of a clear
    // sunrise never passes through a wash of black.
    if(port.value.w>0){
      const p=port.value
      p.x/=p.w;p.y/=p.w;p.z/=p.w
    }
    sky.lab.value=Math.max(0,1-sun-stars)
    sky.night.value=stars?stars/(sun+stars):0
    sound.weather(air,wet.value,mix)
  }
}
