import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {climates} from './climate.js'
import {preferences,quietRoom} from './sound.js'
import {playBar} from './nocturne.js'
import {tracks} from './songbook.js'
import {places,performers,renderTake} from './timbres.js'
import {castList} from './atlas-rig.js'

test('all atlas subjects, rooms and weather have distinct non-clipping mono takes',()=>{
  assert.deepEqual(castList.map(([key])=>key),performers)
  const hashes=new Set()
  for(const name of [...performers,...places,...climates.map(c=>c.id),'rail','boot']){
    const pcm=renderTake(name)
    assert(pcm.length>2400&&pcm.every(n=>Math.abs(n)<.9))
    assert(pcm.reduce((s,n)=>s+n*n,0)>1)
    const hash=createHash('sha256').update(pcm).digest('hex')
    assert(!hashes.has(hash),name)
    hashes.add(hash)
  }
})
test('five scored songs map all eight weather presets. Added parts stay in their bars',()=>{
  assert.equal(new Set(tracks.map(t=>t.name)).size,5)
  assert.deepEqual(tracks.flatMap(t=>t.weather).sort(),climates.map(c=>c.id).sort())
  for(const song of tracks){
    assert(song.bars.length*60*song.beats/song.bpm>60)
    const pulse=[0,0]
    for(const [i,bar] of song.bars.entries())for(const active of [0,1]){
      assert(bar.voicing.length===4)
      playBar((t,midi,kind,gain,pan,d)=>{
        assert(t>=0&&t<song.beats*60/song.bpm)
        assert(Number.isInteger(midi)&&midi>20&&midi<90)
        assert(gain>0&&gain<.15&&Math.abs(pan)<1&&d>0)
        if(kind==='pulse')pulse[active]+=gain
      },song,i,0,active)
    }
    // Copper Wire has its own pulse at rest and accents it during work.
    assert(pulse[1]>pulse[0],song.name)
  }
})
test('mixer setting, mute restore and missing storage',()=>{
  assert.equal(preferences().mode,2)
  assert.equal(preferences({getItem:()=>'{'}).mix.music,50)
  let data
  const store={getItem:()=>data,setItem:(k,v)=>{data=v}}
  const mixer=quietRoom(store)
  mixer.next()
  assert.equal(mixer.title,tracks[0].name)
  assert.equal(mixer.mute(),0)
  assert.equal(mixer.mute(),2)
  mixer.adjust('music');mixer.adjust('music');mixer.adjust('music')
  const recovered=quietRoom(store)
  assert.equal(recovered.mix.music,0)
  assert.equal(recovered.title,tracks[0].name)
  assert.equal(recovered.mix.port,75)
  assert.equal(recovered.cycle(),1)
  assert.equal(recovered.mute(),0)
  assert.equal(recovered.mute(),1)
})
