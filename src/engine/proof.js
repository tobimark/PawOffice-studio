// The last point on the lower fluke is the rightmost point of the drawing.
// Measure it in the tester's pixel coordinates, not in the window viewport.
export const trimRate=.283
export const frame={left:12,width:190,right:183}
export const tailX=(x,trim)=>x-Math.max(0,x-119)*trimRate*trim
export const rightTip=trim=>frame.left+frame.width*tailX(199,trim)/200
export const fit=trim=>rightTip(trim)<=frame.right
export function inspect({tint,tail,version}){
  const extent=rightTip(tail)
  return Object.freeze({version,tint,tail,extent,limit:frame.right,valid:fit(tail)})
}
export function ready(s){
  const c=s.checked
  return !!c?.valid&&s.version>0&&s.version===c.version&&s.tail===c.tail&&s.tint===c.tint
}
