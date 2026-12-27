import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {file,page,hash,models} from '../src/page.mjs'
import {seats} from '../src/roles.js'
import {intro} from '../src/intro.mjs'
const read=path=>readFileSync(file('../'+path))
const manifest=JSON.parse(read('catalog.json'))
assert.deepEqual(manifest.seats,seats)
assert.deepEqual(manifest.models,models)
assert.equal(manifest.version,JSON.parse(read('package.json')).version)
assert.equal(manifest.version,JSON.parse(read('package-lock.json')).version)
const files=Object.keys(manifest.files)
for(const name of files){
  assert(!name.includes('..')&&!name.includes('\\')&&!name.includes('/.')&&!/(?:node_modules|evidence|\.cache|Artlab|\.sessions)/i.test(name),name)
  assert.equal(hash(read(name)),manifest.files[name],name)
}
assert.equal(files.filter(k=>k.endsWith('.blend')).length,26)
assert.equal(files.filter(k=>k.endsWith('.glb')).length,29)
for(const name of ['Pearl','Rotor']){
  assert(files.includes('src/assets/'+name+'.glb')&&files.includes('src/assets/'+name+'.blend'))
  assert(!(name in models))
}
assert(files.includes('src/tools/palette/Pip.glb')&&files.includes('tools/cli-lab/fixture.mjs'))
const html=read('Workshop.html').toString('utf8')
const atlas=read('Character-Atlas.html').toString('utf8')
const opening=read('PawOffice-Intro.html').toString('utf8')
assert.equal(hash(opening),manifest.intro)
assert.equal(hash(await intro()),manifest.intro)
assert(!/EventSource\b|\/command\b|PawReview|ANTHROPIC_AUTH_TOKEN|CLAUDE_CONFIG_DIR/.test(opening))
assert.equal(hash(atlas),manifest.atlas)
assert(!/Character-Atlas|角色图鉴/.test(html))
assert(!/EventSource\b|\/command\b|PawReview|ANTHROPIC_AUTH_TOKEN|CLAUDE_CONFIG_DIR/.test(atlas))
assert.equal(hash(html),manifest.release)
assert.equal(hash(await page(true)),manifest.release,'offline bundle changed across identical builds')
assert(!/PawReview|LAB_TRACKS|\.local\/samples|PawOffice-Artlab|ANTHROPIC_AUTH_TOKEN|CLAUDE_CONFIG_DIR/i.test(html))
assert(html.includes('Colin McDonnell')&&html.includes('three.js authors'))
console.log('P1 catalog verified. SHA-256',manifest.release)
