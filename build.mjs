import {page,models,file,hash} from './src/page.mjs'
import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {seats} from './src/roles.js'
import {shells} from './src/shells.js'
mkdirSync(file('evidence/'),{recursive:true})
const html=await page(true)
writeFileSync('Workshop.html',html)
const files={}
for(const root of ['assets','tools','engine','.']){
 for(const n of readdirSync(file(root+'/'),{recursive:root!=='.',withFileTypes:true})){
 if(!n.isFile()||n.name.endsWith('.blend1')||n.name.endsWith('.pyc'))continue
 const k=(root==='.'?'':root+'/')+n.name
 if(root==='tools'&&n.name.endsWith('.glb'))continue
 files['src/'+k]=hash(readFileSync(file(k)))
 }}
for(const n of ['Pip','Mica','Rover']){const k='tools/palette/'+n+'.glb';files['src/'+k]=hash(readFileSync(file(k)))}
writeFileSync('catalog.json',JSON.stringify({models,seats,shells,release:hash(html),files},null,2)+String.fromCharCode(10))
console.log(Object.keys(models).length,'runtime assets')

