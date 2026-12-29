import {page,models,file,hash} from './src/page.mjs'
import {atlas} from './src/atlas.mjs'
import {intro} from './src/intro.mjs'
import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {seats} from './src/roles.js'
import {shells} from './src/shells.js'
import assert from 'node:assert/strict'

// Enumerate source roots explicitly. The sample copies, recordings, caches,
// native transcripts, dependencies and the generated files are never inputs.
const read=path=>readFileSync(file('../'+path))
const paths=['package.json','package-lock.json','build.mjs','LICENSES.md','Start-Workshop.cmd','Review-Workshop.cmd']
function include(folder,recursive){
  for(const entry of readdirSync(file('../'+folder+'/'),{withFileTypes:true})){
    if(entry.name.startsWith('.')||entry.name==='__pycache__')continue
    const path=folder+'/'+entry.name
    if(entry.isDirectory()&&recursive)include(path,true)
    if(entry.isFile()&&/\.(?:js|mjs|css|html|json|txt|md|woff2|glb|blend|py)$/.test(entry.name))paths.push(path)
  }
}
include('src',false)
for(const folder of ['src/assets','src/engine','src/tools','tools'])include(folder,true)
const files=Object.fromEntries(paths.sort().map(p=>[p,hash(read(p))]))
for(const [name,path] of Object.entries(models)){
  assert(files['src/'+path+'.glb'],name)
  assert(name==='Aerial'||files['src/'+path+'.blend'],name)
}
const html=await page(true)
const characterAtlas=await atlas()
const opening=await intro()
const version=JSON.parse(read('package.json')).version
const catalog={version,stage:'P1',models,seats,shells,release:hash(html),atlas:hash(characterAtlas),intro:hash(opening),files}
mkdirSync(file('evidence/'),{recursive:true})
writeFileSync(file('../Workshop.html'),html)
writeFileSync(file('../Character-Atlas.html'),characterAtlas)
writeFileSync(file('../PawOffice-Intro.html'),opening)
writeFileSync(file('../catalog.json'),JSON.stringify(catalog,null,2)+'\n')
console.log(Object.keys(models).length,'runtime assets ·',paths.length,'source files ·',catalog.release.slice(0,12))

