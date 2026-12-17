import {Vector3} from 'three'
const lines={
  Mica:['米卡','#a95127','有新点子？来我桌上写下来吧。'],
  Relay:['墨斗','#1c7164','我画片头。想看看我的桌子吗？'],
  Skiff:['梭蟹','#925321','稿子交给我，我来核对。'],
  Rover:['墨菲','#925321','要看看我的图纸吗？'],
  pip:['皮普','#185f64','我给米卡带路！'],
  Forge:['坩埚','#994e36','我把图纸装进灯箱。'],
  Kite:['阿卷','#a95127','两张叠在一起，比一比。'],
  Wisp:['夜频','#3b5884','要查旧灯谱？跟我来。']
}
export function speech({camera,obj},extra,speak){
  const bubble=document.createElement('div')
  bubble.id='voice'
  bubble.hidden=true
  bubble.setAttribute('role','status')
  const name=document.createElement('b'),line=document.createElement('span')
  bubble.append(name,line)
  document.body.append(bubble)
  const marks={...extra,Skiff:[obj('SkiffBody')],Wisp:[obj('Wisp')]}
  const p=new Vector3(),tmp=new Vector3()
  let sounded=false,who='',born=-1,until=-1,w=0,h=0
  function hush(){who='';bubble.hidden=true}
  function say(id,text,t,duration=3.45){
    if(!marks[id])return
    const [label,ink,defaultLine]=lines[id]
    name.textContent=label
    line.textContent=text||defaultLine
    bubble.style.setProperty('--speaker',ink)
    sounded=false;who=id;born=t;until=t+duration
    w=h=0
  }
  window.addEventListener('resize',()=>{w=0})
  function tick(s,stable){
    const t=s.t
    if(!who||t>=until)return hush()
    if(!stable||!['room','home','team','run','edit','archive','forge','rover','kite','duo'].includes(s.shot)){
      bubble.hidden=true
      return
    }
    const a=marks[who]
    a[0].getWorldPosition(p)
    if(a[1])p.lerp(a[1].getWorldPosition(tmp),.5)
    p.y+=who==='Wisp'?.58:who==='Skiff'?.86:who==='Mica'?.79:who==='Kite'?.58:who==='Rover'?.593:who==='pip'?.75:.59
    p.project(camera)
    if(p.z>1||p.z< -1||Math.abs(p.x)>.96||Math.abs(p.y)>.96){bubble.hidden=true;return}
    const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2
    if(!sounded){sounded=true;speak?.(who)}
    bubble.hidden=false
    if(!w){w=bubble.offsetWidth;h=bubble.offsetHeight}
    const bias=who==='Mica'?.58:who==='Relay'?.22:p.x>0?.68:.32
    const left=Math.round(Math.max(8,Math.min(innerWidth-w-8,x-w*bias)))
    const top=Math.round(y-h-15)
    if(top<3){bubble.hidden=true;return}
    bubble.style.setProperty('--tip',Math.round(x-left)+'px')
    const k=Math.min(1,(t-born)*7,(until-t)*5)
    bubble.style.opacity=k
    bubble.style.transform='translate3d('+left+'px,'+(top+Math.floor((1-k)*6))+'px,0)'
  }
  return {say,tick,hush}
}
