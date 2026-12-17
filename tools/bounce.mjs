// Print the actual score through Chrome's offline Web Audio graph. The mp3
// edition uses a fixed listening gain. It doesn't alter the Studio mix.
import {chromium} from 'playwright'
import {rolldown} from 'rolldown'
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {file} from '../src/page.mjs'
import {tracks} from '../src/songbook.js'
import {performers} from '../src/timbres.js'
import assert from 'node:assert/strict'
const out=file('evidence/sky/ost/')
mkdirSync(out,{recursive:true})
const ff=execFileSync('python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim()
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({offline:true})
const report=[]
try{
  for(const [id,path] of [['studioScore','nocturne'],['book','songbook'],['foley','timbres']]){
    const bundle=await rolldown({input:'src/'+path+'.js',platform:'browser'})
    const {output}=await bundle.generate({format:'iife',name:id})
    await p.addScriptTag({content:output[0].code})
    await bundle.close()
  }
  let pcm=[]
  await p.exposeFunction('pcm',s=>{pcm.push(Buffer.from(s,'base64'))})
  for(const [index,song] of [...tracks,{name:'角色点名'}].entries()){
    const name=String(index+1).padStart(2,'0')+'-'+song.name
    pcm=[]
    const stats=await p.evaluate(async index=>{
      const song=book.tracks[index],hz=44100
      const bar=song?song.beats*60/song.bpm:0
      const duration=song?bar*song.bars.length+2.2:foley.performers.length*1.72+1.5
      const ac=new OfflineAudioContext(2,Math.ceil(hz*duration),hz)
      if(song){
        const note=studioScore.instruments(ac,ac.destination)
        song.bars.forEach((_,i)=>studioScore.playBar(note,song,i,i*bar,false))
      }else{
        const bank=foley.sampler(ac)
        foley.performers.forEach((id,i)=>bank.play(ac.destination,id,.26,0,1,.25+i*1.72))
      }
      const buf=await ac.startRendering(),l=buf.getChannelData(0),r=buf.getChannelData(1)
      let peak=0,sum=0,stereo=0
      for(let j=0;j<buf.length;j+=65536){
        const n=Math.min(65536,buf.length-j),data=new Int16Array(n*2)
        for(let i=0;i<n;i++){
          const a=l[j+i],b=r[j+i]
          peak=Math.max(peak,Math.abs(a),Math.abs(b));sum+=a*a+b*b;stereo+=Math.abs(a-b)
          data[i*2]=Math.round(32767*a);data[i*2+1]=Math.round(32767*b)
        }
        let bytes=new Uint8Array(data.buffer),s=''
        for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
        await window.pcm(btoa(s))
      }
      return {duration:buf.duration,peak,rms:Math.sqrt(sum/(2*buf.length)),width:stereo/buf.length}
    },index)
    assert(stats.rms>.003&&stats.peak<.95&&(!song.bars||stats.width>.001))
    // The line-up has long silences between voices. Match gated loudness,
    // leaving roughly 5 dB more headroom than an uninterrupted song.
    const volume=Math.min(.87/stats.peak,.112/stats.rms)*(song.bars?1:.55)
    execFileSync(ff,['-loglevel','error','-y','-f','s16le','-ar','44100','-ac','2','-i','pipe:0',
      '-af','volume='+volume,'-metadata','album=潮汐工坊 · 雾港电台','-metadata','artist=PawOffice Studio',
      '-metadata','title='+song.name,'-metadata','track='+(index+1),'-b:a','224k',fileURLToPath(new URL(name+'.mp3',out))],
      {input:Buffer.concat(pcm),windowsHide:true})
    report.push({name,bpm:song.bpm,performers:song.bars?undefined:performers,...stats,volume})
    console.log(name,stats)
  }
  writeFileSync(new URL('checks.json',out),JSON.stringify(report,null,2))
}finally{await browser.close()}
