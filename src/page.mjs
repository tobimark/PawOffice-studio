import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {rolldown} from 'rolldown'
import {strict as assert} from 'node:assert'

export const file=name=>new URL(name,import.meta.url)
export const hash=data=>createHash('sha256').update(data).digest('hex')
const read=name=>readFileSync(file(name),'utf8')
export const models={
  "Aerial": "assets/Aerial",
  "Pip": "assets/Pip",
  "Mica": "assets/Mica",
  "Relay": "assets/Relay",
  "Wisp": "assets/Wisp",
  "Skiff": "assets/Skiff",
  "Workshop": "assets/Workshop",
  "Rivet": "assets/Rivet",
  "Bank": "assets/Bank",
  "Belt": "assets/Belt",
  "Lamps": "assets/Lamps",
  "Swell": "assets/Swell",
  "Workcells": "assets/Workcells",
  "Dispatch": "assets/Dispatch",
  "Switchgear": "assets/Switchgear",
  "Rover": "assets/Rover",
  "Forge": "assets/Forge",
  "Deck": "assets/Gallery",
  "Bays": "assets/Bays",
  "Kite": "assets/Kite",
  "Morph": "assets/Morph",
  "Nib": "assets/Nib",
  "Kiln": "assets/Kiln",
  "Octo": "assets/Octo"
}
export async function page(local=false,{legacy=false,lab=false,take}={}){
  if(lab&&(!local||legacy))throw Error('评审工具只能装载到离线页。')
  const pack={assets:{},...JSON.parse(read('lighting.json'))}
  for(const [name,path] of Object.entries(models)){
    pack.assets[name]=gzipSync(readFileSync(file(path+'.glb')),{level:9}).toString('base64')
  }
  const license=read('../node_modules/zod/LICENSE').trim().replaceAll('\r','')
  const header=read('licenses.txt')+'\n/*!'+license+'*/\nconst PACK='+JSON.stringify(pack)+';'
  const bundle=await rolldown({input:fileURLToPath(file('client.js')),platform:'browser'})
  let script
  try{
    const {output}=await bundle.generate({format:'iife',minify:true})
    assert.equal(output.length,1)
    script=output[0].code
  }finally{await bundle.close()}
  const template=read('./engine/index.html')
  const flags='const OFFLINE='+!!local+', LEGACY='+!!legacy+';'
  let instrumentation=''
  if(lab){
    const {rehearsals}=await import('../tools/rehearsals.mjs')
    const tracks=await rehearsals()
    if(take)tracks.push(...[take].flat())
    instrumentation='const LAB_TRACKS='+JSON.stringify(tracks).replaceAll('<','\\u003c')+';\n'+read('lab-bridge.js')
  }
  return template.replace('/*STYLE*/',()=>read('./engine/style.css')+read('panel.css')+read('terminal.css')+(lab?read('lab.css'):''))
    .replace('/*APP*/',()=>header+'\n'+flags+'\n'+instrumentation+'\n'+script.replaceAll('</script','<\\/script'))
}
