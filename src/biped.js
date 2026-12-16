// A lane is a quadratic through the home, clearance and meeting marks.
// Rotate on the spot, follow its tangent, then park facing the other robot.
// Angles stay continuous across ±π so a foot never takes the long way round.
const {atan2,cos,sin,ceil,abs,hypot,min,max,floor}=Math
const unwrap=(a,b)=>a+atan2(sin(b-a),cos(b-a))
const clamp=x=>max(0,min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const ramp=x=>x<.12?x*x/.2112:x>.88?1-(1-x)**2/.2112:(x-.06)/.88

export function biped([,home,mid,end]){
  const bx=4*mid[0]-end[0],bz=4*mid[1]-end[1]
  const ax=end[0]-bx,az=end[1]-bz
  const x=t=>t*(bx+t*ax),z=t=>t*(bz+t*az)
  const angle=(t,d)=>atan2(d*(bx+2*t*ax),d*(bz+2*t*az))
  const length=[0]
  for(let i=1;i<=64;i++){
    const u=i/64,v=(i-1)/64
    length.push(length[i-1]+hypot(x(u)-x(v),z(u)-z(v)))
  }
  function parameter(distance){
    let lo=0,hi=64
    while(hi-lo>1){
      const k=(hi+lo)>>1
      if(length[k]<distance)lo=k
      else hi=k
    }
    return (lo+clamp((distance-length[lo])/(length[hi]-length[lo])))/64
  }
  function route(from,to,start,finish){
    const sign=to>from?1:-1
    const a=from===to?start:unwrap(start,angle(parameter(from),sign))
    const b=from===to?start:unwrap(a,angle(parameter(to),sign))
    const first=abs(a-start)>.27?a:start
    const last=unwrap(b,finish)
    const final=abs(last-b)>.27?b:last
    const pivot=ceil(abs(first-start)/.43)
    const steps=from===to?0:max(2,ceil(abs(to-from)/.258))
    const park=ceil(abs(last-final)/.43)
    const count=pivot+steps+park
    function at(index){
      const i=max(0,min(index,count))
      const u=steps?clamp((i-pivot)/steps):0
      const d=from+(to-from)*ramp(u),t=parameter(d)
      let yaw,phase
      if(i<pivot){
        phase='turn';yaw=start+(first-start)*smooth(i/pivot)
      }else if(i>=pivot+steps){
        phase='park';yaw=park?final+(last-final)*smooth((i-pivot-steps)/park):last
      }else{
        phase='forward'
        yaw=unwrap(a,angle(t,sign))+(first-a)*(1-smooth(u/.22))+(final-b)*smooth((u-.78)/.22)
      }
      return {x:x(t),z:z(t),y:0,yaw,d,phase}
    }
    return {count,at}
  }
  const go=route(0,length[64],home,home+end[2])
  function back(u){
    const start=go.count*u
    // Finish the foot already in the air before changing course. Include its
    // original landing target even when a request cuts a stride in half.
    const junction=min(go.count,ceil(start)+1)
    const mark=go.at(junction)
    const ret=route(mark.d,0,mark.yaw,home)
    if(start===go.count)return {...ret,start:0,seconds:ret.count*.182}
    const count=junction+ret.count
    // At the cut both boots should land before the yaw changes. No
    // future turn sample may alter the anchors of an earlier stride.
    const at=i=>i<=junction?go.at(i):ret.at(max(0,i-junction-1))
    return {at,count:count+1,start,seconds:(count+1-start)*.182}
  }
  return {...go,back}
}

// World-space placement is evaluated separately for alternating feet.
// Holding one anchor while the other moves keeps the stance foot planted.
export function stepPose(plan,step,home){
  const {count,at}=plan
  const r=at(step)
  r.turn=r.yaw-home
  r.stride=sin(Math.PI*step)
  r.walk=max(0,min(1,step,count-step))
  r.speed=1
  r.look=unwrap(r.yaw,at(step+1.05).yaw)-r.yaw
  const sample=k=>at(k<=0?0:k>=count-1?count:k+.5)
  const land=[0,1].map(pair=>{
    const j=floor((step-pair)/2)*2+pair
    const blend=smooth((step-j-.035)/.93)
    return {a:sample(j-1),b:sample(j+1),blend,lift:sin(Math.PI*blend)}
  })
  r.foot=(pair,x,z)=>{
    const {a,b,blend,lift}=land[pair]
    const mix=(l,h)=>l+(h-l)*blend
    const dx=mix(a.x+x*cos(a.yaw)+z*sin(a.yaw),b.x+x*cos(b.yaw)+z*sin(b.yaw))-r.x
    const dz=mix(a.z+z*cos(a.yaw)-x*sin(a.yaw),b.z+z*cos(b.yaw)-x*sin(b.yaw))-r.z
    return {x:dx*cos(r.yaw)-dz*sin(r.yaw),z:dx*sin(r.yaw)+dz*cos(r.yaw),lift,yaw:mix(a.yaw,b.yaw)-r.yaw}
  }
  return r
}
