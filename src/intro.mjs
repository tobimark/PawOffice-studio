import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {rolldown} from 'rolldown'
import {gzipSync} from 'node:zlib'
import {file,models} from './page.mjs'

export async function intro() {
  const bundle = await rolldown({input:fileURLToPath(file('intro.js')),platform:'browser'})
  try {
    const {output} = await bundle.generate({format:'iife',minify:true})
    const license = await readFile(file('licenses.txt'),'utf8')
    const html = await readFile(file('intro.html'),'utf8')
    const pip = gzipSync(await readFile(file(models.Pip+'.glb')),{level:9}).toString('base64')
    const script = license+'\nconst PIP_ASSET="'+pip+'";\n'+output[0].code
    return html.replace('/*APP*/',()=>script.replaceAll('</script','<\\/script'))
  } finally {
    await bundle.close()
  }
}
