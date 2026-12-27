import {readFile} from 'node:fs/promises'
import {gzip} from 'node:zlib'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {rolldown} from 'rolldown'
import {file,models} from './page.mjs'

// A separate offline executable. It shares the released geometry and motion
// drivers but has no provider, local command transport, session or game link.
export async function atlas(){
  const read=name=>readFile(file(name),'utf8')
  const bundle=await rolldown({input:fileURLToPath(file('atlas.js')),platform:'browser'})
  try{
    const {output}=await bundle.generate({format:'iife',minify:true})
    const compress=promisify(gzip)
    const collection={...models,Pearl:'assets/Pearl',Rotor:'assets/Rotor'}
    const packModels=async collection=>Object.fromEntries(await Promise.all(Object.entries(collection).map(async ([name,path])=>{
      const bytes=await readFile(file(path+'.glb'))
      return [name,(await compress(bytes,{level:9})).toString('base64')]
    })))
    const assets=await packModels(collection)
    const pack={assets,...JSON.parse(await read('lighting.json'))}
    const script=await read('licenses.txt')+'\nconst PACK='+JSON.stringify(pack)+';\n'+output[0].code
    const style=await read('atlas.css')
    return (await read('atlas.html')).replace('/*STYLE*/',()=>style).replace('/*APP*/',()=>script.replaceAll('</script','<\\/script'))
  }finally{await bundle.close()}
}
