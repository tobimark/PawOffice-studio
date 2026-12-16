// Play and seek each locally recorded MP4. No live server or paid requests.
import {chromium} from 'playwright'
import {file} from '../src/page.mjs'
import {fileURLToPath} from 'node:url'
import {strict as assert} from 'node:assert'
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({offline:true,viewport:{width:1366,height:850}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('external request')})
try{
  await p.goto(file('evidence/p1/index.html').href)
  await p.waitForFunction(()=>document.querySelector('video').duration>0)
  const tabs=p.locator('nav button')
  assert(await tabs.count()>0)
  await p.screenshot({path:fileURLToPath(file('evidence/p1/index.png'))})
  for(const tab of await tabs.all()){
    await tab.click()
    await p.waitForFunction(label=>document.querySelector('#title').textContent.startsWith(label)&&
      document.querySelector('video').duration>0,await tab.innerText())
    const shots=p.locator('#shots img')
    if(await p.locator('#proof').isVisible()){
      const proof=p.locator('#proof a')
      assert.equal(await proof.count(),3)
      for(const link of await proof.all())assert(await link.evaluate(async link=>{
        const image=new Image()
        image.src=link.href
        await image.decode()
        return image.naturalWidth>=1280&&image.naturalHeight>=720
      }))
    }
    for(const image of await shots.all()){
      await image.scrollIntoViewIfNeeded()
      await image.evaluate(img=>img.decode())
      assert.deepEqual(await image.evaluate(i=>[i.naturalWidth,i.naturalHeight]),[1920,1080])
    }
    const marks=p.locator('#jump button')
    assert((await marks.count())>=4)
    for(const mark of [marks.nth(1),marks.last()]){
      await mark.click()
      const current=await mark.locator('time').innerText()
      const [m,s]=current.split(':').map(Number)
      await p.waitForFunction(t=>{
        const video=document.querySelector('video')
        return video.readyState>=2&&!video.paused&&!video.seeking&&video.currentTime>t+.2&&video.currentTime<t+4
      },m*60+s)
      const actual=await p.locator('video').evaluate(v=>{v.pause();return [v.videoWidth,v.videoHeight]})
      assert.deepEqual(actual,[1920,1080])
    }
    console.log(await tab.innerText(),await shots.count(),'stills, seek ok')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
