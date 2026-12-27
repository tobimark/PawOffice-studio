import {sailors} from './sailors.js'
import {tide} from './tide.js'
import {dock} from './dock.js'
import {garden} from './garden.js'

// Only the inspection bench knows these characters. Auditions borrow the
// workshop's existing device and weather recordings at the indicated speed.
const cues={
  Brine:['foundry',.85],Poppy:['kite',1.26],Wick:['midnight',1.31],
  Koi:['rain',.72],Manta:['snow',.81],Nautilus:['archive',.91],
  Sprocket:['forge',.84],Iris:['rail',1.29],Bud:['sun',1.16],Orrery:['night',.62]
}
export const studies=[...sailors,...tide,...dock,...garden]
export const studyById=new Map(studies.map(spec=>[spec.id,{...spec,cue:cues[spec.id]}]))
