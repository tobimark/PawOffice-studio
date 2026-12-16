import {chromium} from 'playwright'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {file} from './page.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const bin=process.env.FFMPEG_EXE||execFileSync('python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8',windowsHide:true}).trim()
const scratch=file('../.cache/record/')
mkdirSync(scratch,{recursive:true})
const dir=pathToFileURL(mkdtempSync(fileURLToPath(scratch)+'film-')+'/')
const chrome=await chromium.launch({channel:'chrome',headless:true})
const fps=30,viewport={width:1440,height:810}
const idle=process.argv.includes('--idle')
const octo=process.argv.includes('--octo')
const morph=process.argv.includes('--morph')
const line=process.argv.includes('--line'),visits=process.argv.includes('--visits')
try{
  const p=await chrome.newPage({viewport,offline:true})
  // Tee only this tab's Web Audio master into MediaRecorder.
  await p.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(destination,...args){
      if(destination===this.context.destination&&!window.endSound){
        const copy=this.context.createMediaStreamDestination()
        connect.call(this,copy)
        const r=new MediaRecorder(copy.stream,{mimeType:'audio/webm;codecs=opus'})
        const parts=[],start=Date.now()/1000
        r.ondataavailable=e=>parts.push(e.data)
        r.start()
        window.endSound=()=>new Promise(resolve=>{
          r.onstop=()=>{
            const read=new FileReader()
            read.onload=()=>resolve({start,data:read.result.split(',')[1]})
            read.readAsDataURL(new Blob(parts))
          }
          r.stop()
        })
      }
      return connect.call(this,destination,...args)
    }
  })
  await p.goto(file('../Workshop.html').href+'#lamp',{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body[data-status=idle]',{timeout:50000})
  const cdp=await p.context().newCDPSession(p)
  const video=fileURLToPath(new URL('capture.mp4',dir))
  const stream=spawn(bin,['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-threads','4','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',video],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const exit=once(stream,'close')
  let start,previous,frames=0
  // CDP includes CSS3D glass and floating dialogue. Match browser timestamps
  // so missed samples are held, never sped up. Do not touch the renderer clock.
  cdp.on('Page.screencastFrame',({metadata,data,sessionId})=>{
    void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
    // CDP can deliver a final queued callback after stopScreencast resolves.
    if(stream.stdin.writableEnded||stream.stdin.destroyed)return
    start??=metadata.timestamp
    const index=Math.round((metadata.timestamp-start)*fps)
    if(previous&&index>=frames){
      for(;frames<index;frames++)stream.stdin.write(previous)
    }
    previous=Buffer.from(data,'base64')
  })
  const hit=async k=>p.locator('.near [data-op="'+k+'"]').click()
  const wait=ms=>p.waitForTimeout(ms)
  const feed=async()=>{
    await p.keyboard.press('6')
    await wait(2650)
    await p.mouse.click(955,564)
    await p.waitForSelector('#halo.near')
    await wait(910)
    await hit('approve')
    await p.waitForSelector('body[data-shot=forge][data-belt=fast]')
    await p.waitForSelector('body[data-status=review][data-belt=stop]')
    await wait(1340)
    for(const k of ['[',']','1']){
      await p.keyboard.press(k)
      await wait(3120)
    }
  }
  const firstTrip=async()=>{
    // Leave the room alone until the first visit really starts. Pressing J
    // here follows the existing pair, without starting another encounter.
    await p.waitForSelector('body[data-visit=proof]')
    await p.keyboard.press('j')
    for(const phase of ['turn','forward','park']){
      await p.waitForSelector('body[data-returning='+phase+']')
    }
    await p.waitForSelector('body[data-visit=""]')
    await wait(1710)
  }
  const encounter=async()=>{
    for(const name of ['proof','rhythm','signal','mirror','draft','radio']){
      await p.keyboard.press('j')
      await p.waitForSelector('body[data-visit='+name+']')
      await p.waitForSelector('body[data-visit=""]')
      await wait(590)
    }
  }
  const survey=async()=>{
    const key=k=>p.keyboard.press(k)
    await key('9')
    await wait(2450)
    await p.mouse.click(719,302)
    await wait(2650)
    await key('w')
    await wait(5050)
    await key('g')
    await wait(5700)
    await key('f')
    await wait(2280)
    await key('w')
    await wait(2300)
    await key('1')
    await wait(3140)
  }
  const closeUp=async()=>{
    await p.keyboard.press('0')
    await wait(2450)
    await p.mouse.click(692,294)
    await wait(2880)
    await p.keyboard.press('2')
    await p.waitForSelector('#desk.near')
    await hit('team')
    await hit('start')
    await p.waitForSelector('#halo.near')
    await hit('approve')
    await p.keyboard.press('0')
    await p.waitForSelector('body[data-status=review]')
    await wait(2100)
  }
  const tour=async()=>{
    await p.waitForSelector('#voice:visible')
    await wait(1750)
    await p.mouse.click(1069,600)
    await p.waitForSelector('body[data-shot=kite]',{timeout:5500})
    await wait(2150)
    await p.mouse.click(692,294)
    await wait(2790)
    await p.keyboard.press('1')
    await wait(1710)
    await p.mouse.click(815,594)
    await p.waitForSelector('#desk.near',{timeout:6100})
    await wait(1320)
    await hit('body')
    await p.waitForSelector('body[data-shot=body] #desk.near [data-op=shell4]')
    await wait(1160)
    await hit('shell4')
    await wait(690)
    await hit('wave')
    await wait(1960)
    await hit('inspect')
    await wait(2240)
    await hit('shell0')
    await wait(853)
    await hit('desk')
    await p.waitForSelector('#brief')
    await wait(1710)
    await p.mouse.click(1044,675)
    await p.waitForSelector('#halo.near')
    await wait(1910)
    await hit('approve')
    await wait(2910)
    await p.keyboard.press('7')
    await wait(3510)
    await p.keyboard.press('3')
    await p.waitForSelector('#halo.near')
    await wait(948)
    await hit('seat5')
    await wait(715)
    await hit('visit')
    await p.waitForSelector('body[data-status=review]')
    await wait(2910)
    await p.mouse.click(723,324)
    await p.waitForSelector('#halo.near')
    await wait(2470)
    await hit('approve')
    await p.waitForSelector('#kinescope[data-mode="programme"]')
    await wait(2100)
    await p.mouse.click(476,187)
    await p.waitForSelector('body[data-shot=screen]')
    await wait(4180)
    await p.keyboard.press('6')
    await wait(3460)
    await p.keyboard.press('9')
    await wait(3230)
    await p.keyboard.press('1')
    await wait(3380)
  }
  try{
    await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,everyNthFrame:1})
    await (idle?firstTrip():line?feed():visits?encounter():octo?closeUp():morph?survey():tour())
  }finally{
    await cdp.send('Page.stopScreencast')
    stream.stdin.end(previous)
    assert.equal((await exit)[0],0)
  }
  const audio=await p.evaluate(()=>window.endSound())
  const path=fileURLToPath(new URL('mix.webm',dir))
  writeFileSync(path,Buffer.from(audio.data,'base64'))
  const reel=idle?'Return':line?'Line':visits?'Visits':octo?'Octo':morph?'Morph':'Workshop'
  const dest=fileURLToPath(file('evidence/'+reel+'.mp4'))
  execFileSync(bin,['-v','error','-y','-i',video,'-itsoffset',String(audio.start-start),'-i',path,'-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',dest],{windowsHide:true})
  console.log(dest,(frames+1)/fps,'seconds, local rehearsal with Web Audio',audio.start-start)
}finally{await chrome.close()}
