// Compare the actual WebGL output of both shader paths, with no simulation,
// texture refresh, CSS or camera movement between the two draws in a pair.
import {chromium} from 'playwright'
import {file,page} from '../src/page.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'

const tmp=file('../.cache/check-light.html')
mkdirSync(file('../.cache/'),{recursive:true})
const dir=file('evidence/p1/shading/')
mkdirSync(dir,{recursive:true})
writeFileSync(tmp,await page(true,{lab:true}))
const chrome=await chromium.launch({channel:'chrome',headless:true})
const size={width:1920,height:1080}
const p=await chrome.newPage({offline:true,viewport:size})
const audit={size,browser:chrome.version(),seed:75,errors:[],pairs:[]}
p.on('pageerror',e=>audit.errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')audit.errors.push(e.text().slice(0,450))})
p.setDefaultTimeout(75000)
async function step(n){
  const before=await p.evaluate(n=>{PawReview.step(n);return PawReview.inspect().t},n)
  await p.waitForFunction(t=>{const s=PawReview.inspect();return !s.steps&&s.t>t},before)
}
async function pair(label){
  const result=await p.evaluate(()=>{
    const stage=PawReview.profileStage,view=PawReview.inspect()
    if(!view.paused||view.steps)throw Error('Pause at a fixed frame first')
    const {scene,renderer}=stage
    const sky=stage.obj('Atmosphere')
    const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const original=sky.renderOrder,changes=[]
    const materials=new Set()
    scene.traverse(n=>{
      if(n.material)for(const m of [n.material].flat())materials.add(m)
    })
    let variants=0
    for(const m of materials){
      if(!m.isMeshStandardMaterial||!m.customProgramCacheKey().endsWith('-lit-only'))continue
      const compile=m.onBeforeCompile,key=m.customProgramCacheKey
      const restore=function(program,r){
        compile.call(this,program,r)
        const guard='if ( directLight.visible ) RE_Direct( directLight,'
        if(program.fragmentShader.includes(guard))variants++
        program.fragmentShader=program.fragmentShader.replaceAll(guard,'RE_Direct( directLight,')
      }
      changes.push(optimized=>{
        m.onBeforeCompile=optimized?compile:restore
        m.customProgramCacheKey=optimized?key:()=>key.call(m)+'-all'
        m.needsUpdate=true
      })
    }
    const capture=optimized=>{
      sky.renderOrder=optimized?original:-2
      for(const set of changes)set(optimized)
      stage.draw(view.t)
      const rgba=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      const {calls,triangles}=renderer.info.render
      return {rgba,calls,triangles,image:renderer.domElement.toDataURL().split(',')[1]}
    }
    const a=capture(false),b=capture(true)
    if(a.calls!==b.calls||a.triangles!==b.triangles)throw Error('Different geometry')
    let mae=0,max=0,changed=0,over8=0,alpha=0
    const coarse=new Map()
    for(let i=0;i<a.rgba.length;i+=4){
      const r=Math.abs(a.rgba[i]-b.rgba[i]),g=Math.abs(a.rgba[i+1]-b.rgba[i+1]),z=Math.abs(a.rgba[i+2]-b.rgba[i+2])
      const d=Math.max(r,g,z)
      mae+=r+g+z
      if(a.rgba[i+3]!==b.rgba[i+3])alpha++
      if(!d)continue
      changed++
      if(d>8){
        over8++
        const tile=(Math.floor((i/4%w)/100)*100)+','+Math.floor((h-1-Math.floor(i/4/w))/100)*100
        coarse.set(tile,(coarse.get(tile)||0)+1)
      }
      max=Math.max(max,d)
    }
    return {before:a.image,after:b.image,dimensions:[w,h],materials:changes.length,variants,t:view.t,
      pixel:view.pixel,shot:view.shot,alpha,changed,over8,max,mae:mae/(w*h*3),
      regions:Object.fromEntries(coarse),calls:a.calls,triangles:a.triangles}
  })
  const {before,after,...stats}=result
  audit.pairs.push({label,...stats})
  for(const [key,data] of Object.entries({before,after})){
    writeFileSync(new URL(label+'-'+key+'.png',dir),Buffer.from(data,'base64'))
  }
  writeFileSync(new URL('results.json',dir),JSON.stringify(audit,null,2))
  console.log(label,'at',stats.t.toFixed(2),stats.calls,'calls',stats.materials,'materials',
    stats.changed,'changed. Peak',stats.max,'over 8:',stats.over8,'RGB MAE:',stats.mae.toFixed(7))
  assert.deepEqual(stats.dimensions,[size.width,size.height])
  assert(stats.materials>10)
}
try{
  await p.goto(tmp.href+'#profile&shot=room&pause&fixed&fold&seed='+audit.seed)
  await p.waitForFunction(()=>window.PawReview?.ready&&PawReview.inspect())
  await step(207)
  await pair('room')
  await p.keyboard.press('p')
  await p.keyboard.press('p')
  await p.waitForFunction(()=>PawReview.inspect().pixel===1)
  await pair('native')
  await p.keyboard.press('p')
  await p.evaluate(()=>{PawReview.camera('halo');PawReview.jump('approval')})
  await step(180)
  await pair('decision')
  await p.evaluate(()=>{PawReview.camera('room');PawReview.play('burst',5200)})
  await step(110)
  await pair('crew')
  for(const shot of ['forge','archive','edit','run','rover','kite','screen','sky','desk','duo']){
    await p.evaluate(shot=>PawReview.camera(shot),shot)
    await step(4)
    await pair(shot)
  }
  assert(audit.pairs.some(x=>x.variants))
  assert.deepEqual(audit.errors,[])
  for(const item of audit.pairs){
    assert(item.triangles>0)
    assert(item.alpha===0&&item.mae<.001&&item.over8<10,item.label+' differs. Compare the source images.')
  }
}finally{
  writeFileSync(new URL('results.json',dir),JSON.stringify(audit,null,2))
  await chrome.close()
}
