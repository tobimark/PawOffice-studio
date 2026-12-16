import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Two removable service looms. Positions on the wall reference the forward
// gallery rib spacing. Plugs on the terminals reference the actual desk nodes.
export function cabling(stage){
  const V=(...xyz)=>new T.Vector3(...xyz)
  const dark=0x1b2832,iron=0x456470,tin=0x91a3a2,brass=0xc58b50
  const amber=0xe67332,sea=0x379f9c,ink=0x333e48,ivory=0xf5dea7
  const fittings=[],leads=[],lamps=[]
  const group=new T.Group()
  group.name='Forward terminal wiring'
  function add(batch,g,colour){
    if(g.index)g=g.toNonIndexed()
    const c=new T.Color(colour),rgb=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
    g.setAttribute('color',new T.BufferAttribute(rgb,3))
    batch.push(g)
  }
  function sleeve(origin,axis,start,length,r,c,n=10){
    const p=origin.clone().addScaledVector(axis,start+length*.5)
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),axis)
    const g=new T.CylinderGeometry(r,r,length,n)
    add(fittings,g.applyQuaternion(q).translate(p.x,p.y,p.z),c)
  }
  // A socket, keyed hex nut, paint ID and flexible crimp on each end.
  function plug(p,axis,r,paint){
    sleeve(p,axis,-.012,.037,r*1.98,dark,12)
    sleeve(p,axis,.025,.048,r*1.72,tin,6)
    sleeve(p,axis,.073,.035,r*1.51,paint)
    sleeve(p,axis,.108,.073,r*1.29,dark)
    sleeve(p,axis,.145,.013,r*1.34,brass)
    return p.clone().addScaledVector(axis,.166)
  }
  for(const s of [-1,1]){
    const desk=stage.obj(s<0?'SurveyDesk':'ProofDesk')
    desk.updateWorldMatrix(true,false)
    const local=(u,y,v)=>desk.localToWorld(V(s*u,y,v))
    const out=V(s,0,0).transformDirection(desk.matrixWorld)
    const inward=V(-s,0,0)
    const pt=(x,y,z)=>V(s*x,y,z)
    const box=(x,y,z,w,h,d,c,bevel=0,batch=fittings)=>{
      const g=bevel?new RoundedBoxGeometry(w,h,d,1,bevel):new T.BoxGeometry(w,h,d)
      add(batch,g.translate(s*x,y,z),c)
    }
    // This plate sits between the two stiffeners at z=10.309 and 11.596.
    // The existing three low wall pipes pass below the cabinet.
    const colour=s<0?amber:sea
    box(9.216,1.81,10.937,.158,1.34,1.063,dark,.034)
    box(9.067,1.81,10.937,.256,1.239,.97,iron,.052)
    box(8.928,1.81,10.937,.058,1.13,.888,dark,.028)
    box(8.898,1.79,10.937,.044,1.021,.803,0x40525c,.023)
    box(8.875,2.218,10.937,.035,.15,.799,colour)
    for(const z of [10.552,11.322])for(const y of [1.328,2.293])
      sleeve(pt(8.907,y,z),inward,0,.052,.033,tin,6)
    for(let i=0;i<5;i++)box(8.86,1.394,10.633+i*.069,.042,.127,.035,dark)
    for(let i=0;i<3;i++){
      const y=2.009-i*.136
      box(8.858,y,11.137,.05,.101,.243,dark)
      box(8.832,y,11.137,.017,.041,.172,i===0?0xffba57:i===1?0x61e5e0:iron,0,i===2?fittings:lamps)
    }
    // Numbered plate on the narrow, aisle-facing edge. Legible from +Z.
    box(9.058,2.127,11.432,.338,.317,.055,dark,.019)
    box(9.058,2.127,11.466,.311,.278,.029,colour)
    const rows=[119,84,87,s<0?81:85,119]
    for(const [j,row] of rows.entries())for(let i=0;i<7;i++){
      if(row&(64>>i))box(9.058+s*(i-3)*.035,2.127+(2-j)*.037,11.485,.035,.037,.011,ivory)
    }
    for(let j=0;j<4;j++)box(9.065,1.889-j*.057,11.428,.174,.031,.023,dark)

    function run(from,to,r,paint,middle,wraps){
      const a=plug(from,inward,r,paint),b=plug(to,out,r,paint)
      const path=new T.CatmullRomCurve3([a,a.clone().addScaledVector(inward,.091),
        ...middle.map(p=>pt(...p)),b.clone().addScaledVector(out,.076),b])
      add(leads,new T.TubeGeometry(path,34,r,9,false),paint)
      for(const u of wraps){
        const p=path.getPointAt(u),t=path.getTangentAt(u)
        sleeve(p,t,-.042,.084,r*1.18,dark)
        sleeve(p,t,-.011,.023,r*1.23,brass)
      }
    }
    // The two CRT plugs enter in front of the lamp upright, above the map
    // tubes and the comparator wheels. The third lead feeds the lower plinth.
    run(pt(8.876,1.994,10.713),local(.671,1.307,-.343),.045,amber,
      [[8.39,1.916,10.683],[7.968,1.459,10.566],[7.596,1.259,10.437],[7.29,1.278,10.192]],[.293,.794])
    run(pt(8.876,1.728,10.713),local(.671,1.116,-.343),.054,ink,
      [[8.39,1.622,10.716],[7.968,1.205,10.615],[7.601,1.043,10.48],[7.29,1.072,10.231]],[.276,.775])
    run(pt(8.876,1.444,11.112),local(1.244,.337,.15),.049,sea,
      [[8.45,1.333,11.154],[8.36,.898,11.209],[8.243,.396,11.268],
        [8.085,.125,11.239],[7.887,.09,11.129],[7.65,.251,10.965]],[.265,.764])
  }
  // Bake the two complete runs into three static batches and use the same
  // workshop wear pattern on fittings and sheaths.
  for(const [parts,id,mat] of [
    [fittings,'Gunmetal',new T.MeshStandardMaterial({metalness:.31,roughness:.41,emissive:0x070b0e,vertexColors:true})],
    [leads,'Armour',new T.MeshStandardMaterial({metalness:.08,roughness:.46,vertexColors:true})],
    [lamps,'Line pilots',new T.MeshBasicMaterial({vertexColors:true})]
  ]){
    mat.name=id
    const mesh=new T.Mesh(mergeGeometries(parts),mat)
    mesh.name='Harness '+id
    group.add(mesh)
  }
  stage.materialize(group,false)
  stage.scene.add(group)
  return group
}
