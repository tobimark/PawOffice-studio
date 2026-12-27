// Small protocol regression run separately from offline node:test. Uses
// loopback only, never installs a credential or launches a CLI.
import assert from 'node:assert/strict'
import {request} from 'node:http'
import {listen} from '../src/server.mjs'
import {page,hash,bundlePages} from '../src/page.mjs'
import {seed,describeFile} from '../src/beacon.js'

const exercise=async app=>{
  const {origin}=app
  const get=(path,headers={})=>fetch(origin+path,{headers})
  const send=(data,headers={})=>fetch(origin+'/command',{method:'POST',
    headers:{origin,'Content-Type':'application/json',...headers},body:typeof data==='string'?data:JSON.stringify(data)})
  const status=async(promise,want)=>{const response=await promise;assert.equal(response.status,want);await response.body?.cancel()}
  const response=await get('/')
  assert.equal(response.status,200)
  assert.match(response.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/)
  assert.match(response.headers.get('Content-Security-Policy'),/connect-src 'self'/)
  assert.equal(response.headers.get('Cache-Control'),'no-store')
  assert.equal(await response.text(),'plain')
  const hostStatus=await new Promise((ok,fail)=>{
    const req=request(origin,{headers:{Host:'invalid.test'}},res=>{ok(res.statusCode);res.resume()})
    req.on('error',fail);req.end()
  })
  assert.equal(hostStatus,403)
  await status(get('/events',{Origin:'https://invalid.test'}),403)
  await status(get('/.local/samples'),404)
  await status(get('/lab'),404)
  await status(get('/command'),404)
  await status(get('/preview'),404)
  await status(get('/replay.json'),404)
  const start={seq:0,action:'start',brief:'检查样例'}
  await status(send(start,{origin:'https://invalid.test'}),403)
  await status(send(start,{origin:'null'}),403)
  await status(send(start,{'Content-Type':'text/plain'}),403)
  await status(send('{'),400)
  await status(send({...start,cwd:'other'}),400)
  await status(send({...start,backend:'claude'}),400)
  await status(send({...start,brief:'x'.repeat(17000)}),400)
  await status(send({...start,brief:'字'.repeat(17000)}),413)
  await status(send({...start,seq:8}),409)
  await status(send(start),204)
  await status(send(start),409)
  const stream=await get('/events')
  const reader=stream.body.getReader()
  const data=new TextDecoder().decode((await reader.read()).value)
  assert.match(data,/^event: restore\ndata: /)
  const gate=JSON.parse(data.split('data: ')[1])
  assert.equal(gate.source,'controller')
  assert.equal(gate.status,'permission')
  assert.deepEqual(gate.calls,[])
  const answer={action:'discard',id:gate.id,seq:gate.seq,request:gate.gate.id}
  await status(send({...answer,request:crypto.randomUUID()}),409)
  await status(send(answer),204)
  await status(send({...answer,action:'approve'}),409)
  const last=JSON.parse(new TextDecoder().decode((await reader.read()).value).split('data: ')[1])
  assert.equal(last.status,'cancelled')
  await reader.cancel()
}
let turns=0
const app=await listen({html:'plain',models:{models:[],defaultModel:''},fixture:()=>({session:'TEST',
  inspect:()=>({files:[describeFile('signal.js',seed,seed)],error:''}),turn(){turns++},close(){}})})
try{await exercise(app);assert.equal(turns,0)}
finally{app.close()}
for(const lab of [true,false]){
  const offline=await listen({html:'offline',backend:'archive',lab})
  try{
    for(const [path,method] of [['events','GET'],['command','POST'],['preview','POST']]){
      const res=await fetch(offline.origin+'/'+path,{method,headers:{Origin:offline.origin,'Content-Type':'application/json'}})
      assert.equal(res.status,404)
    }
  }finally{offline.close()}
}
await assert.rejects(listen({html:'x',lab:true}),/离线/)
await assert.rejects(listen({html:'x',backend:'archive',legacy:true,lab:true}),/离线/)
await assert.rejects(page(false,{lab:true}),/离线/)
// The cached trial is always the ordinary offline product, including when
// the server's root is live, a legacy lamp session or a lab with recordings.
const reference=hash(await page(true))
for(const opts of [{},{legacy:true},{lab:true,take:{name:'TRIAL_PRIVATE_TEST'}}]){
  const {html,rehearsal}=await bundlePages(!!opts.lab,opts)
  assert.equal(html.includes('const LAB_TRACKS='),!!opts.lab)
  assert.equal(html.includes('TRIAL_PRIVATE_TEST'),!!opts.lab)
  assert.equal(html.includes('const OFFLINE=true,'),!!opts.lab)
  assert.equal(html.includes('LEGACY=true;'),!!opts.legacy)
  assert.equal(hash(rehearsal()),reference)
}
console.log('Loopback checks OK. No provider started. No command or event routes for lab and rehearsal pages.')
