import * as THREE from 'three'

// The title is drawn on its own grid. Stepped corners and wide counters stay
// legible at small sizes, including the gap between the two lowercase f's.
const glyphs = {
  P: [
    '#########..','##########.','###.....###','###.....###','###.....###',
    '###.....###','###.....###','###.....###','##########.','#########..',
    '###........','###........','###........','###........'
  ],
  a: [
    '.########.','##########','.......###','......####','.#########',
    '###....###','###....###','###....###','###....###','##########','.#########'
  ],
  w: [
    '###........###','###........###','###........###','###...##...###',
    '###..####..###','###..####..###','###..####..###','##############',
    '.############.','..####..####..'
  ],
  O: [
    '..########..','.##########.','############','###......###','###......###',
    '###......###','###......###','###......###','###......###','###......###',
    '###......###','############','.##########.','..########..'
  ],
  f: [
    '...#####','..######','.#######','.###....','#######.','#######.','#######.',
    '.###....','.###....','.###....','.###....','.###....','.###....','.###....'
  ],
  i: Array(10).fill('###'),
  c: [
    '..#######.','.#########','##########','###.......','###.......',
    '###.......','###.......','##########','.#########','..#######.'
  ],
  e: [
    '..######..','.########.','###....###','###....###','###....###','###....###',
    '##########','#########.', '###.......','.#########','..########'
  ],
  S:['.####','#....','#....','.###.','....#','....#','####.'],
  T:['#####','..#..','..#..','..#..','..#..','..#..','..#..'],
  U:['#...#','#...#','#...#','#...#','#...#','#...#','.###.'],
  D:['####.','#...#','#...#','#...#','#...#','#...#','####.'],
  I:['###','.#.','.#.','.#.','.#.','.#.','###'],
  Osmall:['.###.','#...#','#...#','#...#','#...#','#...#','.###.'],
  paw:['...##.##...','...##.##...','...........','##.......##','##..###..##','...#####...','..#######..','..#######..','...##.##...']
}

const unit = .094
const baseline = -.76
const navy = '#102536'
const gold = ['#fff1b6','#ffc75c','#e88933','#a7502e']
const blue = ['#79b2bd','#31586c','#1f394c','#142c3d']

function tile(rows,palette,scale,ink=navy) {
  const w = rows[0].length
  const h = rows.length
  const canvas = typeof document==='undefined' ? new OffscreenCanvas(w+2,h+3) : document.createElement('canvas')
  canvas.width = w+2
  canvas.height = h+3
  const ctx = canvas.getContext('2d')
  const points = []
  rows.forEach((row,y)=>{
    for (let x=0;x<w;x++) if (row[x]==='#') points.push([x+1,y+1])
  })
  function paint(color,offset) {
    ctx.fillStyle = color
    for (const [x,y] of points) ctx.fillRect(x,y+offset,1,1)
  }
  if (palette) {
    ctx.fillStyle = navy
    for (const [x,y] of points) ctx.fillRect(x-1,y-1,3,4)
    paint(palette[3],1)
    for (const [x,y] of points) {
      const top = rows[y-2]?.[x-1]!=='#'
      const bottom = rows[y]?.[x-1]!=='#'
      ctx.fillStyle = top ? palette[0] : bottom ? palette[2] : palette[1]
      ctx.fillRect(x,y,1,1)
    }
  } else {
    paint(ink,0)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.magFilter = texture.minFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.colorSpace = THREE.SRGBColorSpace
  const geometry = new THREE.PlaneGeometry(canvas.width*scale,canvas.height*scale)
  const material = new THREE.MeshBasicMaterial({map:texture,alphaTest:.5})
  const mesh = new THREE.Mesh(geometry,material)
  return {mesh,w,h}
}

function subtitle() {
  const scale = .061
  return [...'STUDIO'].map((name,i)=>{
    const {mesh} = tile(glyphs[name==='O'?'Osmall':name],null,scale)
    mesh.userData.unit = scale
    mesh.position.set((i-2.5)*.73,-1.68,.08)
    return mesh
  })
}

export function createSignature() {
  const group = new THREE.Group()
  const word = [...'PawOffice']
  const spacing = [3,3,5,3,3,3,3,3,0]
  const width = word.reduce((sum,name,i)=>sum+glyphs[name][0].length+spacing[i],0)
  const start = -width*unit/2
  let x = start
  const glyphsInOrder = word.map((name,i)=>{
    const {mesh,w,h} = tile(glyphs[name],i<3?gold:blue,unit)
    mesh.position.set(x+w*unit/2,baseline+(h/2-.5)*unit,.15)
    group.add(mesh)
    x += (w+spacing[i])*unit
    return {mesh,left:mesh.position.x-w*unit/2}
  })
  const dot = tile(glyphs.paw,null,.059,'#ec9027').mesh
  dot.position.set(glyphsInOrder[6].mesh.position.x,baseline+1.44,.15)
  const letters = subtitle()
  group.add(dot,...letters)

  // Reveal one column at a time. Each letter catches the pen light briefly.
  let previous = -1
  let previousLight = -1
  function draw(u,light) {
    const penX = start+u*width*unit
    const height = .43+.13*Math.cos(u*Math.PI*8)
    const tip = new THREE.Vector3(penX,height,.34)
    if (u===previous && light===previousLight) return tip
    previous = u
    previousLight = light
    for (const {mesh,left} of glyphsInOrder) {
      const columns = mesh.material.map.image.width
      const count = u===1 ? columns : Math.min(columns,Math.floor((penX-left)/unit)+1)
      mesh.visible = u>0 && count>0
      if (!mesh.visible) continue
      const right = count/columns
      const {position,uv} = mesh.geometry.attributes
      const edge = (right-.5)*columns*unit
      position.setX(1,edge)
      position.setX(3,edge)
      uv.setX(1,right)
      uv.setX(3,right)
      position.needsUpdate = uv.needsUpdate = true
      const glow = light*Math.max(0,1-Math.abs(penX-mesh.position.x)/.78)
      mesh.material.color.setRGB(1+glow,1+glow*.55,1)
      mesh.position.z = .15+glow*.22
    }
    return tip
  }
  return {group,dot,letters,draw}
}
