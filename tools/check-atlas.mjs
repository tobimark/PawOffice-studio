import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {file} from '../src/page.mjs'
import {castList} from '../src/atlas-rig.js'
import {shells} from '../src/shells.js'
import {acts} from '../src/rounds.js'

const dest=file('evidence/sky/atlas/')
mkdirSync(dest,{recursive:true})
const report={checked:[],errors:[],external:[]}
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({offline:true,viewport:{width:1600,height:940}})
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text().slice(-340))})
page.on('request',req=>{if(/^https?:/.test(req.url()))report.external.push(req.url())})
const photo=label=>page.screenshot({path:fileURLToPath(new URL(label+'.png',dest))})
const frames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
async function checkKiln(){
  await page.locator('#side').click()
  const pose=async(key,n)=>{
    await page.evaluate(([key,n])=>{
      if(key)document.querySelector('#clips [data-clip="'+key+'"]').click()
      const input=document.querySelector('#position')
      input.value=n
      input.dispatchEvent(new Event('input'))
    },[key,n])
    await frames()
  }
  const canvas=()=>page.locator('#turntable').screenshot()
  await pose('idle',0)
  const parked=await canvas()
  await pose('stretch',6)
  await pose('idle',0)
  assert((await canvas()).equals(parked),'Previous stretch leaked into idle')
  for(const key of ['stretch','work']){
    await pose(key,38)
    const original=await canvas()
    await photo('Forge-'+key+'-38')
    await pose(null,54)
    await pose(null,38)
    assert((await canvas()).equals(original),key+' changed after seeking back to frame 38')
  }
  await page.locator('#reset').click()
}
try{
  await page.goto(file('../Character-Atlas.html').href)
  await page.waitForSelector('#wait',{state:'hidden',timeout:55000})
  const roster=page.locator('#roster button')
  assert.equal(await roster.count(),castList.length)
  for(const [i,[id]] of castList.entries()){
    await roster.nth(i).click()
    assert.equal(await page.locator('body').getAttribute('data-name'),id)
    for(const shell of (i===0?shells.keys():[0])){
      if(!i)await page.locator('#bodies button').nth(shell).click()
      const name=id+(shell?'-'+shells[shell]:'')
      const clips=await page.locator('#clips button').evaluateAll(nodes=>nodes.map(el=>el.dataset.clip))
      if(!shell)for(const act of acts[id]||[])assert(clips.includes(act))
      assert.equal(clips.length,new Set(clips).size)
      console.log(name,clips.length)
      for(const key of clips){
        const result=await page.evaluate(async k=>{
          const el=document.querySelector('#clips button[data-clip="'+k+'"]')
          el.click()
          const input=document.querySelector('#position'),max=+input.max
          const seek=async frame=>{
            input.value=frame
            input.dispatchEvent(new Event('input',{bubbles:true}))
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
          }
          await seek(0)
          const measure=()=>{
            const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
            if(!gl||gl.isContextLost())throw Error('WebGL context lost')
            return document.querySelector('#time').innerText
          }
          const begin=measure()
          await seek(Math.floor(max*.48))
          return {begin,mid:measure(),selected:el.getAttribute('aria-pressed'),max,key:document.body.dataset.clip}
        },key)
        assert.equal(result.key,key)
        assert.equal(result.selected,'true')
        assert.notEqual(result.begin,result.mid)
        assert.equal(await page.locator('body').getAttribute('data-playing'),'false')
        if(['approval','fly-halo','fly-report','fly-home','plan','drum','work','send','raw-Greet','cold','tint','face-Smile','idle','path-dock','approach'].includes(key))await photo(name+'-'+key)
        report.checked.push({name,key,frames:result.max})
        assert.deepEqual(report.errors,[])
      }
    }
    if(id==='Forge')await checkKiln()
  }
  await roster.nth(1).click()
  await page.locator('#clips button[data-clip=approval]').click()
  await page.keyboard.press('Space')
  const frame=await page.locator('#position').inputValue()
  await page.keyboard.press('ArrowRight');await frames()
  assert.equal(+(await page.locator('#position').inputValue()),+frame+1)
  await page.keyboard.press('ArrowLeft');await frames()
  assert.equal(await page.locator('#position').inputValue(),frame)
  await page.locator('#pixel').click()
  await page.locator('#side').click()
  await frames();await photo('side')
  await page.locator('#front').click()
  await page.setViewportSize({width:960,height:600});await frames()
  await photo('compact')
  assert.deepEqual(report.external,[])
  assert.deepEqual(report.errors,[])
  console.log('Atlas checked',report.checked.length,'selections')
}finally{
  writeFileSync(new URL('checks.json',dest),JSON.stringify(report,null,2))
  await browser.close()
}
