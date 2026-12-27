// Real-time CDP + the page's actual Web Audio output. Time-stamp and repeat
// missed samples instead of speeding up slow frames. No microphone or system mix.
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {file} from '../src/page.mjs'
import {strict as assert} from 'node:assert'

export async function recorder(page,output,{gainDb=0}={}){
  const ffmpeg=process.env.FFMPEG_EXE||execFileSync('python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8',windowsHide:true}).trim()
  const root=fileURLToPath(file('../.cache/record/'))
  mkdirSync(root,{recursive:true})
  const dir=mkdtempSync(join(root,'play-'))
  await page.addInitScript(()=>{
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
  const cdp=await page.context().newCDPSession(page)
  const video=join(dir,'video.mp4')
  const fps=30
  const stream=spawn(ffmpeg,['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0',
    '-an','-c:v','libx264','-preset','veryfast','-threads','4','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',video],
    {windowsHide:true,stdio:['pipe','ignore','inherit']})
  const exit=once(stream,'close')
  let start,previous,frames=0,samples=0,ended=false
  cdp.on('Page.screencastFrame',({metadata,data,sessionId})=>{
    void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
    if(ended||!stream.stdin.writable)return
    start??=metadata.timestamp
    const index=Math.round((metadata.timestamp-start)*fps)
    if(previous&&index>=frames)for(;frames<index;frames++)stream.stdin.write(previous)
    previous=Buffer.from(data,'base64')
    samples++
  })
  return {
    start:()=>cdp.send('Page.startScreencast',{format:'jpeg',quality:94,everyNthFrame:1}),
    elapsed:()=>start?+(Date.now()/1000-start).toFixed(3):0,
    async close(success){
      if(ended)return
      ended=true
      await cdp.send('Page.stopScreencast').catch(()=>{})
      stream.stdin.end(previous)
      const [code]=await exit
      if(!success)return
      assert.equal(code,0)
      const audio=await page.evaluate(()=>window.endSound())
      const sound=join(dir,'sound.webm')
      writeFileSync(sound,Buffer.from(audio.data,'base64'))
      const seconds=(frames+1)/fps
      // Match the recording level without changing the player's mixer.
      const filters=gainDb?['-af','aresample=async=1:first_pts=0,volume='+gainDb+'dB,afade=t=out:st='+Math.max(0,seconds-1.5)+':d=1.4','-t',String(seconds)]:[]
      execFileSync(ffmpeg,['-v','error','-y','-i',video,'-itsoffset',String(audio.start-start),'-i',sound,
        ...filters,'-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',output],{windowsHide:true})
      const measured=spawnSyncVolume(ffmpeg,output)
      const data={seconds,fps,samples,offset:audio.start-start,...(gainDb?{gainDb}:{}),...measured}
      writeFileSync(output+'.json',JSON.stringify(data,null,2))
      console.log('Recording',output,data)
    }
  }
}
function spawnSyncVolume(ffmpeg,output){
  const result=execFileSync(ffmpeg,['-hide_banner','-v','error','-i',output,'-vn','-ar','24000','-ac','1','-f','s16le','pipe:1'],
    {maxBuffer:48*1024*1024,windowsHide:true})
  let sum=0,peak=0,n=result.length/2
  for(let i=0;i<n;i++){
    const v=result.readInt16LE(2*i)/32768
    sum+=v*v;peak=Math.max(peak,Math.abs(v))
  }
  assert(peak>.005&&peak<.95,'Audio absent or near clipping')
  return {rmsDbFS:+(10*Math.log10(sum/n)).toFixed(2),peakDbFS:+(20*Math.log10(peak)).toFixed(2)}
}
