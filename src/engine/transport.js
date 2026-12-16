// The studio borrows one empty gap between two of the four permanent carriers.
// Units in conveyor space. Gate positions match the Blender roll centres.
export const L=.55,R=5.28,Z=1.92,gate=2.62,interval=4.2,velocity=(R-L)/11.5
export const down=.139,up=.588
export const clockBias=2.55
export const bench={scale:.866,x:4.128,z:-.475}
export const contact={drop:4.81,scan:6.11,lift:7.41,dock:9.11}
const {drop,scan,lift}=contact
const bound=x=>Math.min(1,Math.max(0,x))
const ramp=x=>{const t=bound(x);return t*t*(3-2*t)}
function integrate(t){
  const k=.682
  if(t<=0)return 0
  if(t>=k)return t-k*.5
  const x=t/k
  return k*x*x*x*(1-.5*x)
}
const pace=t=>t+.703*(integrate(t-drop+.714)-integrate(t-lift-.035))
const centreAge=(R-gate)/velocity+1.6
export function align(start){
  const target=centreAge+interval*.5-clockBias
  const turns=Math.round((start+pace(scan)-target)/interval)
  const center=target+turns*interval
  // At most half a pitch of drift. Absorb it with positive speed only, before
  // the sample comes down. Normal speed resumes as it lifts off.
  return {start,center,drift:center-start-pace(scan)}
}
export const advance=(pass,t)=>pass.start+pace(t)+pass.drift*ramp(t/3.785)
export const gateX=t=>gate-(t-scan)*velocity*1.703
export const sample=t=>[bench.x+gateX(t)*bench.scale,up*bench.scale,bench.z+Z*bench.scale]
export const pickup=t=>sample(t).map((v,i)=>i===1?v+.53:v)
