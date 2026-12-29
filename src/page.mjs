import {readFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {gzip} from 'node:zlib'
import {promisify} from 'node:util'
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
const compress=promisify(gzip)

export async function page(local=false,opts){
  return (await bundlePages(local,opts)).html
}

// Keep the game and its independent rehearsal on the same asset revision.
// No disk access, compression or JS build runs on the first rehearsal GET.
export async function bundlePages(local=false,{legacy=false,lab=false,take}={}){
  if(lab&&(!local||legacy))throw Error('评审工具只能装载到离线页。')
  // Promise.all retains the input order even if the largest model finishes last.
  const assets=Object.fromEntries(await Promise.all(Object.entries(models).map(async ([name,path])=>{
    const bytes=await readFile(file(path+'.glb'))
    return [name,(await compress(bytes,{level:9})).toString('base64')]
  })))
  const pack={assets,...JSON.parse(read('lighting.json'))}
  const license=read('../node_modules/zod/LICENSE').trim().replaceAll('\r','')
  const fonts=local?'':['SourceHanSans','Plex'].map(name=>read('assets/order/'+name+'-LICENSE.txt')).join('\n')
  const header=read('licenses.txt')+'\n/*!'+license+'*/\nconst PACK='+JSON.stringify(pack)+';'
  async function compile(name){
    const bundle=await rolldown({input:fileURLToPath(file(name)),platform:'browser'})
    try{
      const {output}=await bundle.generate({format:'iife',minify:true})
      assert.equal(output.length,1)
      return output[0].code
    }finally{await bundle.close()}
  }
  const [script,worker]=await Promise.all([compile('client.js'),compile('signature-worker.js')])
  const template=read('./engine/index.html')
  const style=read('./engine/style.css')+read('panel.css')+read('terminal.css')+read('desk.css')
  const orderStyle=local?'':'/*!'+fonts+'*/\n'+read('order.css').replace(/FONT_(Han|Mono)/g,(_,name)=>readFileSync(file('assets/order/'+name+'.woff2')).toString('base64'))
  const labStyle=lab?read('lab.css'):''
  let instrumentation=''
  if(lab){
    const {rehearsals}=await import('../tools/rehearsals.mjs')
    const tracks=await rehearsals()
    if(take)tracks.push(...[take].flat())
    instrumentation='const LAB_TRACKS='+JSON.stringify(tracks).replaceAll('<','\\u003c')+';\n'+read('lab-bridge.js')
  }
  const client=('const SIGNATURE='+JSON.stringify(worker)+';\n'+script).replaceAll('</script','<\\/script')
  function render(trial){
    const flags='const OFFLINE='+!!(trial||local)+', LEGACY='+!!(!trial&&legacy)+';'
    return template.replace('/*STYLE*/',()=>style+(trial?'':orderStyle+labStyle))
      .replace('/*APP*/',()=>header+'\n'+flags+'\n'+(trial?'':instrumentation)+'\n'+client)
  }
  const html=render(false)
  return {html,rehearsal:()=>local&&!lab&&!legacy?html:render(true)}
}
