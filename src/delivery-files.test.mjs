import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {
  existsSync,linkSync,mkdirSync,mkdtempSync,readFileSync,renameSync,symlinkSync,unlinkSync,writeFileSync
} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {stageFiles,stagedText} from './delivery-files.mjs'

const cache=fileURLToPath(new URL('../.cache/',import.meta.url))
mkdirSync(cache,{recursive:true})
const read=(dir,file)=>readFileSync(join(dir,file),'utf8')
function write(dir,file,text){
  mkdirSync(dirname(join(dir,file)),{recursive:true})
  writeFileSync(join(dir,file),text)
}
function fixture(files={}){
  const root=mkdtempSync(join(cache,'delivery-'))
  const source=join(root,'web')
  mkdirSync(source)
  for(const [file,text] of Object.entries(files))write(source,file,text)
  return {source,root}
}
function preview(stage,file,content){
  const input={file_path:file,content}
  const proposal=stage.checkTool('Write',input)
  assert.ok(proposal.ok,proposal.reason)
  assert.equal(proposal.preview.after,content)
  write(stage.cwd,file,content)
  assert.equal(stage.inspect().hash,proposal.nextTreeHash)
  return proposal
}
test('多文件工程跨目录改写，发布时保留原件 BOM、CRLF 和备份，连续交付更新基线',()=>{
  const js='\uFEFFconst x=1\r\nconsole.log(x)\r\n'
  const opts=fixture({'index.html':'<html></html>','src/app.js':js})
  const stage=stageFiles(opts)
  assert.deepEqual([...stagedText(stage.cwd).keys()].sort(),['index.html','src/app.js'])
  const file='src/app.js'
  const before=read(stage.cwd,file)
  assert.equal(before,'const x=1\nconsole.log(x)\n')
  const proposal=stage.checkTool('Edit',{file_path:file,old_string:'x=1',new_string:'x=2'})
  assert.equal(proposal.preview.before,before)
  assert.equal(proposal.hash,stage.inspect().files[1].hash)
  assert.equal(read(stage.cwd,file),before)
  const edit=preview(stage,file,proposal.preview.after)
  assert.equal(edit.nextHash,proposal.nextHash)
  const created=preview(stage,'test/app.spec.mjs','import "../src/app.js"')
  assert.equal(created.hash,null)
  assert.equal(stage.inspect().files.filter(f=>f.changed).length,2)
  assert.equal(stage.inspect().files.filter(f=>f.created).length,1)
  assert.equal(read(opts.source,file),js)
  assert.equal(existsSync(join(opts.source,'test')),false)
  const result=stage.apply(stage.inspect().hash)
  assert.equal(result.count,2)
  assert.equal(read(opts.source,file),js.replace('=1','=2'))
  assert.equal(read(opts.source,'test/app.spec.mjs'),created.preview.after)
  assert.equal(read(join(opts.root,result.backup),file),js)
  assert.equal(stage.inspect().files.some(f=>f.changed),false)
  assert.throws(()=>stage.apply(stage.inspect().hash),/没有待写回/)
  preview(stage,'index.html','<h1>Hello</h1>')
  assert.equal(stage.apply(stage.inspect().hash).count,1)
  assert.equal(read(opts.source,'index.html'),'<h1>Hello</h1>')
})

test('空目录可创建应用，若暂存根位于源目录中，递归导入排除自身且拒绝写回暂存根',()=>{
  const {source}=fixture()
  const root=join(source,'workspaces')
  write(root,'host.md','unrelated')
  const stage=stageFiles({source,root})
  assert.equal(stage.inspect().files.length,0)
  preview(stage,'index.html','hello')
  stage.apply(stage.inspect().hash)
  preview(stage,'workspaces/no.js','hello')
  assert.throws(()=>stage.apply(stage.inspect().hash))
  assert.equal(existsSync(join(root,'no.js')),false)
})
test('原件筛选隐藏目录、依赖、构建、异常字符、密钥和链接，跳过项仍不可覆盖',()=>{
  const opts=fixture({'.env':'private','dist/main.js':'output','node_modules/x.js':'library',
    'credential.json':'{}','server.local.md':'fake-token','keys.js':'key','.git/index.txt':'contents',
    'app.config.js':'const api_key = "dummy-example";','bad.md':Buffer.from([255,0,4]),'README.md':'read me'})
  write(opts.source,'server.local.md','passWord="not-for-model"')
  const stage=stageFiles(opts)
  assert.deepEqual(stage.inspect().files.map(f=>f.name),['README.md'])
  assert.equal(stage.inspect().skipped,9)
  for(const name of ['server.local.md','app.config.js','bad.md']){
    const other=stageFiles(opts)
    write(other.cwd,name,'new')
    assert.throws(()=>other.apply(other.inspect().hash))
  }
  assert.equal(read(opts.source,'app.config.js'),'const api_key = "dummy-example";')
  assert.equal(existsSync(join(opts.source,'dist','index.js')),false)
})
test('拒绝越界路径和不支持的工具选项，允许相对、绝对和常见 CLI 查询',()=>{
  const opts=fixture({'src/app.js':'hello','README.md':'ok'})
  const stage=stageFiles(opts)
  const path=join(stage.cwd,'src','app.js')
  for(const file_path of ['src/app.js','./src/app.js',path]){
    const read=stage.checkTool('Read',{file_path,offset:0,limit:100})
    assert.equal(read.file,'src/app.js')
    assert.deepEqual(read.input,{file_path:path,offset:0,limit:100})
  }
  if(process.platform==='win32'){
    const unix=path.replaceAll('\\','/').replace(/^([A-Z]):/i,'/$1')
    for(const file_path of ['readme.md',unix,'/mnt'+unix]){
      assert.ok(stage.checkTool('Read',{file_path}).ok)
    }
    const proposal=stage.checkTool('Write',{file_path:'SRC\\new.js',content:'ok'})
    assert.equal(proposal.input.file_path,join(stage.cwd,'src','new.js'))
    assert.equal(stage.checkTool('Read',{file_path:unix}).input.file_path,path)
  }
  for(const pattern of ['*','**/*','**/*.{js,ts}','src/**/app.js',join(stage.cwd,'src','*.js')]){
    assert.ok(stage.checkTool('Glob',{pattern}).ok,pattern)
  }
  assert.ok(stage.checkTool('Grep',{pattern:'test\\S',glob:'**/*.test.js',path:'src','-i':true}).ok)
  assert.deepEqual(stage.checkTool('Glob',{pattern:join(stage.cwd,'src','*.js')}).input,
    {path:stage.cwd,pattern:'src/*.js'})
  assert.deepEqual(stage.checkTool('Grep',{pattern:'x',path:'src',glob:'*.js'}).input,
    {path:join(stage.cwd,'src'),pattern:'x',glob:'*.js'})
  for(const file_path of ['../escape.js','src/../app.js','.env','.claude/settings.json','app.js:ads',
    'src/.lock.js','credentials.json','aux.js','PRN.txt','LPT1.txt','app.js ','node_modules/x.js',
    'SRC/app.js:stream','/etc/passwd','//malicious/test.js','C:foo.js','\\\\server\\share\\test.js',
    'src/app.js/.','src/app.js/','src/app.js\\','foo\\..\\x.js','src/.. /x.js',
    './node_modules/bin/app.js',join(opts.source,'src/app.js'),'~/main.js','bad\u0000.js','x\u202e.js','dist/x.js']){
    for(const name of ['Read','Write']){
      assert.equal(stage.checkTool(name,name==='Write'?{file_path,content:'a'}:{file_path}).ok,false,file_path)
    }
  }
  for(const [name,input] of [
    ['Read',{file_path:'new.js'}],['Write',{file_path:'x.js',content:'\0'}],['__proto__',{}],['Edit',null],
    ['Read',{file_path:'src/app.js',path:'x'}],['Read',{file_path:'src/app.js',offset:-1}],
    ['Glob',{pattern:'../*'}],['Glob',{pattern:'src/**/{..,other}/*.ts'}],['Glob',{pattern:'**/*',path:opts.source}],
    ['Glob',{pattern:'[.][.]/*.js'}],['Glob',{pattern:'@(../**/*)'}],['Glob',{pattern:'**/*',path:'src/app.js'}],
    ['Grep',{pattern:'hello',glob:'../**'}],['Grep',{pattern:'hello',follow:true}],
    ['Grep',{pattern:'hello',type:'-arg'}],['Grep',{pattern:'hello',path:null}],['Bash',{command:'node app.js'}]
  ])assert.equal(stage.checkTool(name,input).ok,false,name+' '+JSON.stringify(input))
})

test('逐文件替换验证歧义、无变化、倍增超限及换行差异',()=>{
  const stage=stageFiles(fixture({'main.js':'x\nx\n'}))
  const replace=(args={})=>stage.checkTool('Edit',{file_path:'main.js',old_string:'x',new_string:'y',...args})
  assert.equal(replace().ok,false)
  assert.equal(replace({old_string:'z'}).ok,false)
  assert.equal(replace({new_string:'x',replace_all:true}).ok,false)
  assert.equal(replace({replace_all:true,new_string:'x'.repeat(70000)}).ok,false)
  assert.equal(replace({replace_all:true,new_string:'$&'}).preview.after,'$&\n$&\n')
  assert.equal(replace({old_string:'x\r\nx',new_string:'a\r\nb'}).preview.after,'a\nb\n')
  write(stage.cwd,'main.js','x\r\nx\r\n')
  assert.equal(stage.inspect().files[0].changed,false)
})
test('批准后暂存区被更改，或任一源文件有外部修改时，首个文件也不会写回',()=>{
  const opts=fixture({'a.js':'a','b.js':'b'}),stage=stageFiles(opts)
  preview(stage,'a.js','updated')
  const {hash}=stage.inspect()
  preview(stage,'b.js','updated')
  assert.throws(()=>stage.apply(hash),/交付内容/)
  write(opts.source,'b.js','external')
  assert.throws(()=>stage.apply(stage.inspect().hash),/原工程/)
  assert.equal(read(opts.source,'a.js'),'a')
  assert.equal(read(opts.source,'b.js'),'external')
})
test('中途原子替换失败时，回滚已修改文件和先前新建的目录树',t=>{
  const opts=fixture({'a.js':'a','z.js':'z'})
  const stage=stageFiles(opts)
  preview(stage,'a.js','updated')
  preview(stage,'b/new.js','added')
  preview(stage,'z.js','fails')
  const native=fs.renameSync
  const rename=t.mock.method(fs,'renameSync',(from,to)=>{
    if(to===join(opts.source,'z.js'))throw Error('locked')
    return native(from,to)
  })
  syncBuiltinESMExports()
  try{
    assert.throws(()=>stage.apply(stage.inspect().hash),/已撤销/)
    assert.equal(read(opts.source,'a.js'),'a')
    assert.equal(read(opts.source,'z.js'),'z')
    assert.equal(existsSync(join(opts.source,'b')),false)
    assert.equal(stage.inspect().files.filter(f=>f.changed).length,3)
  }finally{
    rename.mock.restore()
    syncBuiltinESMExports()
  }
})
test('检测暂存目录换根、缺失文件及未知隐藏文件',()=>{
  for(const mutate of [
    cwd=>{renameSync(cwd,cwd+'-old');mkdirSync(cwd)},
    cwd=>unlinkSync(join(cwd,'a.js')),
    cwd=>write(cwd,'.secret.json','{}')
  ]){
    const own=fixture({'a.js':'a'})
    const stage=stageFiles(own)
    mutate(stage.cwd)
    assert.throws(()=>stage.inspect(),error=>!!error.safeMessage)
    assert.equal(stage.checkTool('Glob',{pattern:'**/*'}).ok,false)
    assert.throws(()=>stage.apply('bad'))
  }
})
for(const kind of ['link','junction']){
  test('拒绝链接导入、暂存和写回 '+kind,t=>{
    const opts=fixture({'a.js':'a'})
    const privateDir=fixture({'private.js':'private'}).source
    function add(dir){
      if(kind==='link')linkSync(join(privateDir,'private.js'),join(dir,'x.js'))
      else symlinkSync(privateDir,join(dir,'lib'),process.platform==='win32'?'junction':'dir')
    }
    try{add(opts.source)}
    catch(error){
      if(!['EPERM','EACCES','ENOTSUP','ENOSYS'].includes(error.code))throw error
      return t.skip('当前环境无法创建测试链接 ('+error.code+')')
    }
    const stage=stageFiles(opts)
    assert.deepEqual(stage.inspect().files.map(f=>f.name),['a.js'])
    write(stage.cwd,kind==='link'?'x.js':'lib/new.js','x')
    assert.throws(()=>stage.apply(stage.inspect().hash))
    assert.equal(read(privateDir,'private.js'),'private')
    assert.equal(existsSync(join(privateDir,'new.js')),false)
    const other=stageFiles(opts)
    add(other.cwd)
    assert.throws(()=>other.inspect())
    assert.equal(other.checkTool('Glob',{pattern:'**/*'}).ok,false)
  })
}
test('体积、文件数超限明确拒绝，避免提交半份工程',()=>{
  assert.throws(()=>stageFiles(fixture({'big.js':'a'.repeat(128*1024+1)})),/128/)
  assert.throws(()=>stageFiles(fixture(Object.fromEntries(Array.from({length:129},(_,i)=>[i+'.ts',''])))),/128/)
})
