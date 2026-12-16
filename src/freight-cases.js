import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Industrial tool cartridges. A common edge connector and a keyed optical
// legend fit the 0.60 m reader. The head above it identifies the payload.
const slate=0x30414d, ink=0x0d1826, nickel=0xb3b4a1, brass=0xedb34b, ceramic=0xfdebc7
const types=new Map([
  ['Read', [0x209dce,0x88f8ff,'READ']],
  ['Write',[0xeb6a33,0xffdb94,'WRITE']],
  ['Edit', [0x30a37d,0x96ffd0,'EDIT']],
  ['Bash', [0x7256aa,0xe5ccff,'BASH']],
  ['Grep', [0xf8a82c,0xffdf7c,'GREP']],
  ['Glob', [0xd08b53,0xffd5a5,'GLOB']],
  ['Agent',[0xe35455,0xffc7ba,'AGENT']],
  ['Test', [0xa1ad40,0xf2ffa1,'TEST']],
  ['Batch',[0x478697,0xbbf6ff,'BATCH']],
  ['Other',[0x72838a,0xc0e2e8,'TOOL']]
])
export const family=name=>types.has(name)?name:'Other'
const letters={
  A:'25755', B:'65656', C:'74447', D:'65556', E:'74647', G:[7,8,11,9,7], H:'55755', I:'72227', L:'44447',
  N:[9,13,11,9,9], O:'75557', P:'75644', R:[14,9,14,10,9], S:'74717', T:'72222', W:[17,17,21,21,10]
}
const matte=new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.48})
const lit=new T.MeshBasicMaterial({vertexColors:true})

export function cartridge(kind){
  const [paint,led,word]=types.get(family(kind))
  const layers=[[],[]]
  function part(geometry,color,x,y,z,angle=0,pitch=0){
    const g=geometry.index?geometry.toNonIndexed():geometry
    g.deleteAttribute('uv')
    g.rotateX(pitch).rotateZ(angle).translate(x,y,z)
    const rgb=new T.Color(Math.abs(color))
    if(color<0)rgb.multiplyScalar(1.69)
    const colors=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    layers[Number(color<0)].push(g)
  }
  function block(c,x,y,z,w,h,d,bevel=0,roll=0,pitch=0){
    if(!bevel)return part(new T.BoxGeometry(w,h,d),c,x,y,z,roll,pitch)
    const u=w/2,v=h/2,b=Math.min(bevel,u*.83,v*.83)
    const p=new T.Shape()
    p.moveTo(b-u,-v);p.lineTo(u-b,-v);p.lineTo(u,b-v);p.lineTo(u,v-b)
    p.lineTo(u-b,v);p.lineTo(b-u,v);p.lineTo(-u,v-b);p.lineTo(-u,b-v);p.closePath()
    const g=new T.ExtrudeGeometry(p,{bevelEnabled:false,depth:d})
    part(g.translate(0,0,-d/2),c,x,y,z,roll,pitch)
  }
  function disc(c,x,y,z,r,d,front=false){
    part(new T.CylinderGeometry(r,r,d,16),c,x,y,z,0,front?Math.PI/2:0)
  }
  function diode(c,x,y,z,w,h,angle=0){
    part(new T.PlaneGeometry(w,h),-c,x,y,z,angle)
  }

  block(slate,0,.033,0,.666,.062,.484,.02)
  block(ink,0,.069,0,.648,.034,.496,.014)
  block(paint,0,.153,0,.636,.188,.474,.046)
  block(nickel,0,.146,.214,.554,.167,.076,.026)
  block(ink,0,.146,.246,.529,.15,.036,.018)
  for(const s of [-1,1]){
    block(ink,s*.294,.138,0,.062,.222,.421,.016)
    block(paint,s*.311,.153,0,.052,.194,.344,.014)
    block(nickel,s*.304,.25,-.074,.039,.028,.118,.007)
    for(let i=0;i<3;i++)block(slate,s*.306,.234,.044+.043*i,.045,.043,.027)
    diode(led,s*.29,.142,.239,.023,.067)
    for(const j of [-1,1])disc(brass,s*.27,.249,j*.173,.017,.024)
  }
  for(let i=0;i<9;i++)block(brass,.027*(i-4),.038,.248,.017,.027,.026)
  const widths=Array.from(word,c=>c==='W'?5:Array.isArray(letters[c])?4:3)
  const dx=.47/(widths.reduce((sum,w)=>sum+w+1,0)-1)
  let cursor=-.235+dx/2
  for(let i=0;i<word.length;i++){
    const rows=letters[word[i]],width=widths[i]
    for(let r=0;r<5;r++)for(let j=0;j<width;j++){
      if(rows[r]&(1<<(width-j-1)))diode(led,cursor+j*dx,.145+(2-r)*.023,.266,dx*1.03,.024)
    }
    cursor+=(width+1)*dx
  }
  // The reader has 46 cm of overhead clearance. The tallest part is 40 cm.
  switch(kind){
    case 'Read': // laminated leaves with two offset index tabs
      for(let j=0;j<3;j++){
        const x=(j-1)*.025
        block(j===2?paint:slate,x,.26+j*.046,0,.414,.022,.337,.009)
        block(ceramic,x,.28+j*.046,0,.374,.021,.291,.006)
        block(paint,x-.183,.273+j*.046,0,.055,.041,.332,.008)
        block(brass,.128-j*.078,.286+j*.046,.153,.064,.017,.069)
      }
      for(let i=0;i<3;i++)block(slate,.018,.386,-.07+i*.05,.214-i*.03,.007,.022)
      break
    case 'Write': // receipt printer with fresh feed
      block(slate,0,.281,0,.457,.089,.37,.036)
      block(paint,0,.328,-.029,.412,.101,.223,.029)
      block(ink,0,.337,.093,.316,.035,.038)
      block(ceramic,0,.304,.15,.25,.016,.166,0,0,.47)
      for(let i=0;i<4;i++)block(ink,-.108+i*.063,.38,-.045,.038,.007,.131)
      for(let j=0;j<2;j++)block(slate,-.028,.324-.017*j,.144+.034*j,.144,.01,.012,0,0,.47)
      break
    case 'Edit': // two replaceable diagonal nibs in a cutting jig
      block(ink,0,.257,0,.455,.027,.395,.01)
      for(const s of [-1,1]){
        const x=.101*s
        block(paint,x,.295,0,.149,.061,.356,.018)
        block(ceramic,x,.333,.04,.074,.035,.23,0,0,-.17)
        block(brass,x,.367,.157,.045,.043,.069,.009)
        block(slate,x,.32,-.094,.132,.099,.108,.038)
        block(nickel,x,.372,-.094,.07,.019,.036)
      }
      break
    case 'Bash': // heatsink stack and terminal chevron
      block(ink,0,.284,0,.444,.091,.389,.034)
      for(let i=0;i<6;i++)block(i===0||i===5?paint:slate,-.1875+.075*i,.34,-.063,.043,.111,.202,.013)
      block(paint,0,.314,.144,.419,.148,.11,.031)
      block(ink,0,.314,.19,.337,.115,.045,.014)
      for(const s of [-1,1])diode(led,-.063,.313+.019*s,.215,.062,.021,-s*.673)
      diode(led,.054,.285,.215,.099,.018)
      break
    case 'Grep': // brass finder with concentric optical rings
      disc(ink,0,.265,0,.203,.047)
      disc(paint,0,.314,0,.186,.057)
      disc(slate,0,.349,0,.152,.036)
      disc(-led,0,.366,0,.109,.016)
      disc(ink,0,.382,0,.072,.024)
      disc(-ceramic,-.029,.395,.012,.019,.005)
      break
    case 'Glob': // concertina folder with staggered ears
      for(let i=0;i<3;i++){
        const z=(i-1)*.121,y=.318-.026*i
        block(i===1?ceramic:paint,0,y,z,.413,.094,.084,.013)
        block(slate,0,y+.021,z,.391,.055,.047,.01)
        block(i===1?ceramic:paint,.122*(i-1),y+.056,z,.146,.04,.064,.013)
      }
      break
    case 'Agent': // narrow radio cassette with status pips
      block(paint,0,.309,0,.388,.152,.354,.048)
      block(ink,0,.315,.16,.286,.106,.056,.031)
      for(const s of [-1,1]){
        disc(-led,s*.067,.315,.19,.026,.008,true)
        block(nickel,s*.213,.291,0,.068,.096,.178,.017)
        block(brass,s*.09,.389,-.05,.061,.019,.105)
      }
      break
    case 'Test': // pulse generator and a pair of brass test terminals
      block(ink,0,.298,0,.479,.106,.363,.022)
      block(paint,0,.329,.127,.477,.121,.092,.019)
      block(ink,0,.331,.164,.398,.089,.036,.014)
      for(const s of [-1,1]){
        disc(brass,s*.132,.36,-.041,.056,.064)
        disc(ink,s*.132,.393,-.041,.028,.009)
        diode(led,s*.123,.305,.185,.091,.012)
        diode(led,s*.071,.329,.185,.014,.06)
      }
      diode(led,0,.355,.185,.142,.012)
      break
    case 'Batch': // banked multi-channel reader, never a new tool kind
      for(let j=-1;j<2;j++){
        const x=j*.153
        block(slate,x,.295,0,.128,.097,.369,.021)
        block(j?nickel:paint,x,.362,-.01,.108,.042,.334,.013)
        block(ink,x,.386,-.058,.048,.009,.176)
        diode(led,x,.306,.187,.055,.024)
      }
      break
    default:
      block(ink,0,.287,0,.44,.111,.323,.039)
      block(paint,0,.343,0,.36,.044,.268,.011)
      for(let j=-1;j<2;j++)disc(nickel,.116*j,.367,0,.036,.018)
  }

  const item=new T.Group()
  item.name=word
  layers.forEach((parts,i)=>{
    const mesh=new T.Mesh(mergeGeometries(parts),i?lit:matte)
    item.add(mesh)
  })
  return item
}
