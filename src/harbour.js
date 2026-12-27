// The CRT is a local monitor. It samples the measured 16 ticks; completion
// of one loop or a frame of the animation can never signal a test result.
export function receiver(){
  let tube,g
  const rect=(x,y,w,h,ink)=>{
    g.fillStyle=ink
    g.fillRect(Math.floor(x),Math.floor(y),w,h)
  }
  const print=(s,x,y,sz,ink)=>{
    g.fillStyle=ink;g.font='bold '+sz+'px Consolas, "Microsoft YaHei UI", monospace'
    g.fillText(s,x,y)
  }
  function poly(points,ink){
    g.fillStyle=ink;g.beginPath()
    for(const [x,y] of points)g.lineTo(Math.round(x),Math.round(y))
    g.closePath();g.fill()
  }
  const shore=document.createElement('canvas')
  shore.width=256;shore.height=144
  const p=shore.getContext('2d')
  const sky=p.createLinearGradient(0,0,0,101)
  sky.addColorStop(0,'#0e2038');sky.addColorStop(.58,'#425371');sky.addColorStop(1,'#e49365')
  p.fillStyle=sky;p.fillRect(0,0,256,101)
  p.fillStyle='#ffcb85';p.beginPath();p.arc(71,73,18,0,Math.PI*2);p.fill()
  let r=131
  function random(){r=r*16807%2147483647;return r/2147483647}
  for(let i=0;i<60;i++){
    p.fillStyle=i%2?'#f7daac65':'#91d6f14d'
    p.fillRect(Math.floor(random()*256),Math.floor(random()*68),1,1)
  }
  for(const [x,y,w] of [[5,56,38],[38,72,48],[58,75,56],[84,79,44],[150,53,92],[213,45,46]]){
    p.fillStyle='#d2a2929d';p.fillRect(x,y,w,1);p.fillRect(x+6,y-2,w/2,2)
  }
  for(let layer=0;layer<2;layer++){
    for(let x=-3;x<256;){
      const width=3+Math.floor(random()*12)
      const height=Math.floor(4+random()*(layer?13:18)+Math.abs(68-x)*(.12-layer*.08))
      p.fillStyle=layer?'#13283d':'#3e435e'
      p.fillRect(x,99-height,width,height+1)
      if(random()>.56)p.fillRect(x+2,91-height,1,13)
      for(let j=0;j<height-4;j+=4){
        p.fillStyle=random()>.6?'#88c3c4':'#e5a56a'
        if(random()>.41)p.fillRect(x+1,97-height+j,Math.min(width-1,4),1)
      }
      x+=width+Math.floor(random()*2)
    }
  }
  p.fillStyle='#15374a';p.fillRect(0,100,256,44)
  let frame=-1,previous
  return (s,job)=>{
    if(s.screen!==4||!job.project?.test?.actual?.length){previous=null;return}
    if(!tube){
      tube=document.getElementById('kinescope')
      if(!tube)return
      g=tube.querySelector('canvas').getContext('2d')
    }
    const test=job.project.test
    const f=Math.floor(s.t*15)
    if(f===frame&&previous===test)return
    frame=f;previous=test
    const index=Math.floor(f/6)%16
    const lit=test.actual[index],gold='#ffd483',white='#ffedbd',ice='#89f3e5'
    const ink=test.ok?ice:'#ff977d'
    tube.dataset.mode='beacon'
    tube.dataset.tick=String(index)
    tube.setAttribute('aria-label','七号台信标 · '+(test.ok?'验证通过':'有错拍'))
    g.save()
    g.textAlign='left'
    g.drawImage(shore,0,0)
    for(let i=0;i<50;i++){
      const x=(i*173+f*(.65+i%3)*.33)%258-4,y=101+(i*67%19)
      rect(x,y,2+i%8,1,Math.abs(x-66)<20?'#fdbf7c':'#4496a1')
    }
    const boat=(.43*f)%311-39
    poly([[boat,97],[boat+30,97],[boat+25,102],[boat+5,102]],'#0c1a29')
    rect(boat+8,92,12,6,'#233243');rect(boat+11,93,8,2,white);rect(boat+14,87,1,6,'#302934')
    // A brick light tower on a breakwater. The lamp, beam, reflection and
    // timeline all consume the same observed output value.
    poly([[123,112],[143,101],[177,98],[202,105],[217,115]],'#102437')
    poly([[157,51],[176,51],[181,103],[152,103]],'#ede0b6')
    poly([[165,51],[176,51],[181,103],[169,103]],'#777070')
    for(let j=0;j<3;j++){
      rect(156-j,54+17*j,22+j*2,8,'#b95642')
      rect(167+j,54+17*j,11+j,8,'#7b373c')
      rect(160,63+16*j,3,4,'#102637')
    }
    rect(150,47,33,5,'#18212f');rect(154,32,25,16,'#251f2d')
    for(let j=0;j<3;j++)rect(156+j*7.5,35,6,11,lit>0?(lit===1?gold:white):'#506177')
    poly([[149,33],[166,23],[184,33]],'#aa5440')
    rect(165,15,2,11,'#211d28');rect(165,16,8,3,'#ff8366')
    if(lit>0){
      const beam=g.createLinearGradient(11,0,164,0)
      beam.addColorStop(0,'#ffe99000');beam.addColorStop(1,lit===1?'#ffc96c70':'#fff3afcf')
      poly([[11,24],[158,36],[158,44],[11,63]],beam)
      const glow=g.createRadialGradient(165,40,1,165,40,31)
      glow.addColorStop(0,'#fffada');glow.addColorStop(.28,'#ffda79af');glow.addColorStop(1,'#ff9b3600')
      rect(134,9,62,62,glow)
      for(let j=0;j<4;j++)rect(148+Math.sin(j*73+f*.23)*6,108+j*3,24-j*3,1,gold)
    }
    rect(0,119,256,25,'#081c2e')
    print(job.replay?'REPLAY / 07':job.source==='rehearsal'?'DEMO / 07':job.source==='claude'?'SIGNAL / 07':'LAB / 07',12,18,10,white)
    // The worn bezel has two clips covering the upper/lower right edges.
    // Keep every measurement inside the inner 208 pixels of phosphor.
    print(test.passed+'/'+test.total,185,18,11,ink)
    print('400 ms',11,135,9,'#a2cacf')
    for(let i=0;i<16;i++){
      const x=55+i*9.5+(i>7?5:0)
      const value=test.actual[i]
      rect(x,126,8,7,value===test.expected[i]?value>0?ink:'#295067':'#e96e58')
      if(i===index)rect(x,135,8,2,white)
    }
    g.restore()
  }
}
