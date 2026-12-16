import {mkdirSync} from 'node:fs'
mkdirSync(new URL('evidence/',import.meta.url),{recursive:true})
import {kite} from './kite.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const data=readFileSync(new URL('./assets/Kite.glb',import.meta.url))
const model=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'')
const actor=kite(model)
let skin=0,bones=0,tris=0,blended=0
model.scene.traverse(n=>{
    if(n.isBone)bones++
    if(n.isSkinnedMesh){
        skin++
        tris+=n.geometry.index.count/3
        const w=n.geometry.attributes.skinWeight
        for(let i=0;i<w.count;i++){
            const sum=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)
            assert.ok(Math.abs(sum-1)<.001)
            blended+=w.getY(i)>0
        }
    }
})
const frames=n=>{for(let i=0;i<n;i++)actor.tick(1/60)}
const targets=actor.leds.morphTargetDictionary
const expression=k=>actor.leds.morphTargetInfluences[targets[k]]
assert.equal(bones,16)
assert.equal(skin,7)
assert.equal(Object.keys(targets).length,4)
assert(blended>0)
const clips=model.animations.map(a=>[a.name,a.duration])
for(const k of ['idle','walk','work']){
    actor.set(k)
    frames(34)
    for(const emote of ['yes','no','wave']){
        actor.emote(emote)
        frames(30)
        assert.equal(actor.gesture,emote)
        assert(expression(emote==='no'?'Concern':'Smile')>.25)
        frames(114)
        assert.equal(actor.gesture,'')
        assert.equal(actor.state,k)
    }
}
actor.set('work')
actor.emote('wave')
frames(42)
actor.set('idle')
frames(102)
assert.equal(actor.gesture,'')
assert.equal(actor.state,'idle')
actor.set('work')
frames(60)
actor.expression('Smile')
frames(30)
assert.equal(actor.state,'work')
assert(expression('Smile')>.25)
actor.expression(null)
frames(30)
assert(expression('Focus')>.25)
actor.dispose()
const result={skin,bones,tris,blended,targets,clips}
console.log(result)
writeFileSync(new URL('evidence/actor.json',import.meta.url),JSON.stringify(result,null,2))
