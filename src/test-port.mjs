// Read-only stdio MCP server. The studio, not the model, selects the sample.
// Never spawn a shell, evaluate the submitted JS, or take a filename as input.
import {createInterface} from 'node:readline'
import {dirname,basename} from 'node:path'
import {reopenBench} from './bench.mjs'

const bench=reopenBench(dirname(process.cwd()),basename(process.cwd()))
const test={name:'test_signal',description:'Run fixed offline tests on the current signal.js. Reports actual failures and the tested SHA-256.',
  inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,openWorldHint:false}}
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
  if(line.length>65536)break
  let message
  try{message=JSON.parse(line)}catch{continue}
  if(!message||message.jsonrpc!=='2.0'||message.id==null)continue
  const {method,id,params}=message
  const output={jsonrpc:'2.0',id}
  if(method==='initialize')output.result={protocolVersion:params.protocolVersion,serverInfo:{name:'harbor',version:'1.0.0'},capabilities:{tools:{}}}
  else if(method==='ping')output.result={}
  else if(method==='tools/list')output.result={tools:[test]}
  else if(method==='tools/call'&&params?.name===test.name&&!Object.keys(params.arguments??{}).length){
    const t=bench.runTests()
    output.result={content:[{type:'text',text:t.passed+'/'+t.total+'\n'+t.output+'\nsha256 '+t.hash}],isError:!t.hash}
  }else output.error={code:-32601,message:'Unsupported method or parameters'}
  process.stdout.write(JSON.stringify(output)+'\n')
}
