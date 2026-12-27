import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {file} from '../src/page.mjs'
import {tracks} from '../src/songbook.js'
import {performers} from '../src/timbres.js'
import {recorder} from './capture.mjs'
const folder=file('evidence/sky/')
mkdirSync(folder,{recursive:true})
const dest=n=>fileURLToPath(new URL(n,folder))
const atlas=process.argv.includes('--atlas')
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({offline:true,viewport:{width:1600,height:940}})
p.setDefaultTimeout(50000)
const film=atlas?await recorder(p,dest('Atlas.mp4')):null
let success=false
const errors=[],checks={}
p.on('pageerror',err=>errors.push(err.message))
p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
const delay=n=>p.waitForTimeout(n)
const key=k=>p.keyboard.press(k)
const hit=async k=>p.locator('#rack.near [data-op="'+k+'"]').first().click()
const snap=name=>p.screenshot({path:dest(name+'.png')})
try{
  if(atlas){
    await p.goto(file('../Character-Atlas.html').href)
    await p.waitForSelector('#wait',{state:'hidden'})
    const rows=p.locator('#roster button')
    assert.equal(await rows.count(),performers.length)
    await film.start()
    await p.locator('#listen').click()
    await delay(1550)
    const clips=['send','fly-halo','loop','inspect','sketch','salute','plan','drum','raw-Greet','kick','warm','signal','demo','demo']
    for(const [i,id] of performers.entries()){
      if(i)await rows.nth(i).click()
      const clip=clips[i]??'demo'
      await p.locator('#clips [data-clip="'+clip+'"]').click()
      console.log(id,clip)
      await delay(i===1?3710:i===6?3220:2200)
      if(i===1){
        await key('Space');await key('ArrowLeft');await p.locator('#side').click()
        await delay(930);await p.locator('#reset').click()
      }
    }
    await p.locator('#listen').click()
    assert.equal(await p.locator('#listen').getAttribute('aria-pressed'),'false')
  }else{
    await p.addInitScript(()=>{
      const connect=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(node,...args){
        if(node===this.context.destination&&!window.master){
          const meter=this.context.createAnalyser()
          meter.fftSize=2048
          connect.call(this,meter)
          window.master=meter
        }
        return connect.call(this,node,...args)
      }
    })
    await p.goto(file('../Workshop.html').href)
    await p.waitForSelector('body[data-status=idle]')
    const measure=async(label,expected=true)=>{
      await delay(550)
      const peak=await p.evaluate(async ()=>{
        const data=new Float32Array(master.fftSize)
        let v=0
        for(let i=0;i<16;i++){
          master.getFloatTimeDomainData(data)
          for(const a of data)v=Math.max(v,Math.abs(a))
          await new Promise(r=>setTimeout(r,36))
        }
        return v
      })
      checks[label]=peak;console.log(label,peak)
      assert(peak<.95&&(expected?peak>.00015:peak<.00003))
    }
    await key('4');await hit('cal');await snap('calibration')
    await hit('mix');await snap('mixer')
    for(const t of tracks){
      await hit('tune')
      assert((await p.locator('#rack [data-op=tune]').innerText()).includes(t.name))
      await measure(t.name)
    }
    await snap('mixer-snow')
    await hit('tune')
    for(const k of ['cast','port','music']){
      for(let i=0;i<5;i++){
        await hit('level-'+k)
        if((await p.locator('#rack [data-op=level-'+k+']').innerText()).includes('关'))break
      }
    }
    await measure('effects only',false)
    await hit('level-music');await hit('level-music');await delay(1450)
    await measure('music alone')
    await key('m');await measure('mute',false)
    await key('m');await delay(1900);await measure('resume')
    await hit('cal')
    await hit('mute');await measure('cues only',false)
    await hit('mute');await measure('off',false)
    await hit('mute')
    await hit('mix');await hit('tune')
    await p.reload();await p.waitForSelector('body[data-status=idle]')
    await key('4');await hit('cal');await hit('mix')
    assert((await p.locator('#rack [data-op=tune]').innerText()).includes(tracks[0].name))
    assert((await p.locator('#rack [data-op=level-port]').innerText()).includes('关'))
    writeFileSync(dest('mix-checks.json'),JSON.stringify(checks,null,2))
  }
  assert.deepEqual(errors,[])
  success=true
}finally{
  if(!success){console.log(errors);await snap('audio-failure')}
  try{await film?.close(success)}finally{await browser.close()}
}
