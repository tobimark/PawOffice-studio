import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {
  existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  renameSync, symlinkSync, unlinkSync, writeFileSync
} from 'node:fs'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {isAbsolute, join} from 'node:path'
import {createBench, reopenBench} from './bench.mjs'
import {describeFile, diff, fixed, readme, seed, testSignal, validSignal} from './beacon.js'

const cache = fileURLToPath(new URL('../.cache/',import.meta.url))
mkdirSync(cache,{recursive:true})
const root = mkdtempSync(join(cache,'bench-test-'))
const signal = bench => join(bench.cwd,'signal.js')
const hash = data => createHash('sha256').update(data).digest('hex')
const edit = {file_path:'signal.js',old_string:'tick % 7',new_string:'tick % cycle.length'}

test('雾港信号准确定位第八拍提前点亮，支持周期常量、表长度和常见格式变化', () => {
  const first = testSignal(seed)
  assert.equal(first.passed,1)
  assert.equal(first.ok,false)
  assert.equal(first.actual[7],2)
  assert.equal(first.expected[7],0)
  assert.match(first.output,/tick=7/)
  for (const program of [
    fixed, seed.replace('7','8'), fixed.replaceAll(';','').replaceAll('\n','\r\n'),
    '// 信号节奏\n'+fixed.replace('cycle.length','cycle /* 亮度表 */ . length'),
    fixed.replace('tick % cycle.length','(tick%8)').replace('0];','0,];')
  ]) {
    const result = testSignal(program)
    assert.equal(result.ok,true)
    assert.equal(result.passed,4)
    assert.deepEqual(result.expected,result.actual)
    assert.equal(result.actual.length,16)
  }
})

test('所有短周期和数组长度逐拍核对，程序本身从不执行', () => {
  const reference = [2,0,2,0,2,2,0,0]
  for (let period = 1; period <= 100; period++) {
    const result = testSignal(seed.replace('% 7','% '+period))
    assert.equal(result.ok,period === 8)
    assert.deepEqual(result.actual,Array.from({length:16},(_,i) => reference[i%period] ?? -1))
  }
  for (let length = 1; length <= 32; length++) {
    const values = Array.from({length},(_,i) => reference[i%8])
    assert.equal(testSignal(fixed.replace(/\[.*?\]/,'['+values+']')).ok,length%8 === 0)
  }
  for (const tick of [0,1,2,3,4,5,6,7]) {
    const modified = reference.slice()
    modified[tick] = 1
    assert.equal(testSignal(fixed.replace(/\[.*?\]/,'['+modified+']')).ok,false)
  }
})

test('安全语法拒绝额外语句、伪注释、隐形字符、错误数字、超长内容及 ASI 陷阱', () => {
  for (const program of [
    null, {}, '', '/* '+fixed+' */', fixed+'/*', fixed+'foo()', fixed+'//\nfoo()',
    fixed.replace('return cycle','return\ncycle'), fixed.replace('return cycle','return /*\n*/ cycle'),
    fixed.replace('];\n','] '), fixed.replace('pulse','pulse2'), fixed.replace('%','|'),
    fixed.replace('cycle.length','cycle["length"]'), fixed.replace('2,','3,'),
    fixed.replace('2,','0x2,'), fixed.replace('2,','2.0,'), fixed.replace('2,','2,,'),
    fixed.replace('2,','...x,'), fixed.replace('2,','0, globalThis.fn(),'),
    fixed.replace('2,','2,'.repeat(40)), fixed.replace('const','var'), fixed.replace('const','con/**/st'),
    fixed.replace('return','globalThis.benchMistake = 1; return'),
    seed.replace('7','0'), seed.replace('7','08'), seed.replace('7','8e0'), seed.replace('7','-8'),
    fixed+'//\u202e', fixed+'//\0', fixed+'//\u2028', fixed+'//\ud800', fixed+'//'+ '潮'.repeat(1400),
    fixed+'\n'.repeat(100)
  ]) {
    assert.equal(validSignal(program),false,String(program).slice(0,200))
    assert.equal(testSignal(program).ok,false)
    assert.deepEqual(testSignal(program).actual,[])
  }
  assert.equal(globalThis.benchMistake,undefined)
})

test('逐行差异保留上下文、末行换行和多个不连续的增删', () => {
  assert.deepEqual(diff(seed,fixed).filter(line => line.op !== ' '),[
    {op:'-',text:'  return cycle[tick % 7];'},
    {op:'+',text:'  return cycle[tick % cycle.length];'}
  ])
  for (const [before,after] of [
    ['','a\nb'], ['a\nb',''], ['a\nb\n','a\nb'], ['a\nb','a\nb\n'],
    ['a\nb\na\nc','b\nd\na\ne\nc'], ['x\n'.repeat(120),'y']
  ]) {
    const lines = diff(before,after)
    assert.equal(lines.filter(l => l.op !== '+').map(l => l.text).join('\n'),before)
    assert.equal(lines.filter(l => l.op !== '-').map(l => l.text).join('\n'),after)
  }
  assert.equal(describeFile('signal.js',seed,seed).status,'unchanged')
})

test('工程相互隔离，预览只读，磁盘哈希决定结果，重开后需要重新验证', () => {
  const bench = createBench(pathToFileURL(root))
  const other = createBench(root)
  assert.notEqual(bench.id,other.id)
  assert(isAbsolute(bench.cwd))
  assert.deepEqual(readdirSync(bench.cwd).sort(),['README.md','signal.js'])
  assert.deepEqual(bench.manifest(),[
    {name:'signal.js',size:Buffer.byteLength(seed),hash:hash(seed),writable:true},
    {name:'README.md',size:Buffer.byteLength(readme),hash:hash(readme),writable:false}
  ])
  assert.equal(bench.inspect().test,null)
  const initial = bench.runTests()
  assert.equal(initial.ok,false)
  initial.ok = true
  assert.equal(bench.inspect().test.ok,false)
  const proposal = bench.checkTool('Edit',edit)
  assert.deepEqual(proposal,bench.checkTool('Write',{file_path:signal(bench),content:fixed}))
  assert.equal(proposal.hash,hash(seed))
  assert.equal(proposal.nextHash,hash(fixed))
  assert.equal(proposal.preview.before,seed)
  assert.equal(proposal.preview.after,fixed)
  assert.equal(readFileSync(signal(bench),'utf8'),seed)
  writeFileSync(signal(bench),proposal.preview.after)
  assert.equal(bench.inspect().test,null)
  assert.equal(bench.checkTool('Edit',edit).ok,false)
  const tested = bench.runTests()
  assert.equal(tested.ok,true)
  assert.equal(tested.hash,proposal.nextHash)
  const state = bench.inspect()
  assert.deepEqual(state.test,tested)
  assert.equal(state.files[0].status,'modified')
  assert.equal(state.files[0].hash,tested.hash)
  assert.equal(state.files[1].status,'unchanged')
  assert(!JSON.stringify(state).includes(bench.cwd))
  const recovered = reopenBench(root,bench.id)
  assert.equal(recovered.inspect().test,null)
  assert.deepEqual(recovered.runTests(),tested)
  assert.equal(other.inspect().files[0].after,seed)
  assert.equal(other.runTests().ok,false)
})

test('并发预览必须以当前内容重新计算，匹配歧义须明确替换全部', () => {
  const bench = createBench(root)
  const original = bench.checkTool('Edit',edit)
  const changed = '// v2\n'+seed
  writeFileSync(signal(bench),changed)
  const rebased = bench.checkTool('Edit',edit)
  assert.notEqual(original.hash,rebased.hash)
  assert.notEqual(original.nextHash,rebased.nextHash)
  assert.equal(rebased.preview.before,changed)
  assert.equal(rebased.preview.after,'// v2\n'+fixed)
  const ambiguous = {...edit,old_string:'0',new_string:'1'}
  assert.equal(bench.checkTool('Edit',ambiguous).ok,false)
  const all = bench.checkTool('Edit',{...ambiguous,replace_all:true})
  assert.equal(all.ok,true)
  assert.equal(all.preview.after,changed.replaceAll('0','1'))
  assert.equal(readFileSync(signal(bench),'utf8'),changed)
})

test('只读工具支持普通相对路径、本机绝对路径与 Git Bash 盘符', () => {
  const bench = createBench(root)
  const native = signal(bench)
  const paths = ['signal.js','./signal.js',native]
  if (process.platform === 'win32') {
    const unix = native.replaceAll('\\','/').replace(/^([A-Z]):/,(_,drive) => '/'+drive.toLowerCase())
    paths.push(unix, '/mnt'+unix, native.replaceAll('\\','/'))
  }
  for (const file_path of paths) {
    assert.equal(bench.checkTool('Read',{file_path,offset:1,limit:2000}).file,'signal.js')
    assert.equal(bench.checkTool('Edit',{...edit,file_path}).ok,true)
  }
  assert.equal(bench.checkTool('Read',{file_path:'README.md'}).ok,true)
  for (const pattern of ['*','*.js','**/*','**/*.{js,md}','./signal.js',join(bench.cwd,'*.js')]) {
    assert.equal(bench.checkTool('Glob',{pattern}).ok,true,pattern)
  }
  for (const path of ['.',bench.cwd,native]) {
    const grep = {path,pattern:'tick\\s*%',glob:'*.js','-i':true,'-n':true,'-A':1,output_mode:'content'}
    assert.equal(bench.checkTool('Grep',grep).ok,true)
  }
})

test('跨目录、额外参数、未授权工具、非法程序和无效改动一律拒绝', () => {
  const bench = createBench(root)
  const other = createBench(root)
  for (const file_path of [
    '', '.', '..', '../signal.js', '../'+bench.id+'/signal.js',signal(other),
    'C:\\Users\\outside\\signal.js','\\\\server\\share\\signal.js','//host/public/signal.js',
    'signal.js:stream', 'signal.js\u0000', './.git/config','/.env','/etc/passwd','~/.claude/settings.json'
  ]) {
    for (const [name,args] of [['Read',{file_path}],['Edit',{...edit,file_path}],['Write',{file_path,content:fixed}]]) {
      assert.equal(bench.checkTool(name,args).ok,false,name+' '+file_path)
    }
  }
  for (const [name,args] of [
    ['Bash',{command:'node signal.js'}], ['Agent',{}], ['__proto__',{}], ['Read',null], ['Read',[]],
    ['Read',{file_path:'signal.js',pages:'1'}],['Read',{file_path:'README.md',offset:-1}],
    ['Glob',{pattern:'../*'}], ['Glob',{pattern:'**/../../*.js'}], ['Glob',{pattern:'**/*',path:other.cwd}],
    ['Glob',{pattern:'*.js',path:null}],
    ['Grep',{pattern:'tick',path:'../'}],['Grep',{pattern:'tick',glob:'../**/*'}],
    ['Grep',{pattern:'tick',glob:'*','-A':1e9}], ['Grep',{pattern:'tick',type:'-a'}],
    ['Grep',{pattern:'tick',follow:true}], ['Grep',{pattern:'tick',output_mode:'unknown'}],
    ['Write',{file_path:'README.md',content:fixed}], ['Write',{file_path:'signal.js',content:seed}],
    ['Write',{file_path:'signal.js',content:seed.replaceAll('\n','\r\n')}],
    ['Write',{file_path:'signal.js',content:fixed+'foo();'}], ['Write',{file_path:'signal.js'}],
    ['Edit',{...edit,old_string:''}], ['Edit',{...edit,old_string:'not found'}],
    ['Edit',{...edit,new_string:'tick % 7'}], ['Edit',{...edit,new_string:'run()'}],
    ['Edit',{...edit,create:true}], ['Edit',{...edit,replace_all:'true'}],
    ['Edit',{...edit,replace_all:true,old_string:' ',new_string:' '.repeat(4000)}]
  ]) {
    const checked = bench.checkTool(name,args)
    assert.equal(checked.ok,false,JSON.stringify([name,args]).slice(0,200))
    assert(checked.reason)
  }
  assert.equal(readFileSync(signal(bench),'utf8'),seed)
  assert.equal(readFileSync(join(bench.cwd,'README.md'),'utf8'),readme)
})

function assertClosed(bench) {
  const state = bench.inspect()
  assert(state.error)
  assert.equal(state.test,null)
  assert.deepEqual(state.files,[])
  assert.equal(bench.runTests().ok,false)
  assert.equal(bench.runTests().hash,null)
  assert.throws(() => bench.manifest(),error => !!error.safeMessage)
  assert.equal(bench.checkTool('Read',{file_path:'README.md'}).ok,false)
  assert.equal(bench.checkTool('Edit',edit).ok,false)
}

test('拦截非法内容、未知文件和被替换的工程，错误不返回文件原文或路径', () => {
  const bench = createBench(root)
  bench.runTests()
  for (const content of ['private data!',Buffer.from([255,254,253]),Buffer.alloc(4097,65)]) {
    writeFileSync(signal(bench),content)
    assertClosed(bench)
    assert.throws(() => reopenBench(root,bench.id))
  }
  writeFileSync(signal(bench),seed)
  assert.equal(bench.inspect().test,null)
  writeFileSync(join(bench.cwd,'unexpected.txt'),'unknown')
  assertClosed(bench)
  for (const id of ['',null,'../'+bench.id,bench.id+'/..',signal(bench)]) {
    assert.throws(() => reopenBench(root,id))
  }
  const first = createBench(root)
  const second = createBench(root)
  renameSync(first.cwd,join(root,'retired'))
  renameSync(second.cwd,first.cwd)
  assertClosed(first)
  assertClosed(second)
})

// A filesystem/sandbox without link creation cannot build these two hostile
// fixtures. Keep them separate so the other path checks always run.
function makeLink(t,create) {
  try { create(); return true }
  catch (error) {
    if (!['EPERM','EACCES','ENOTSUP','ENOSYS'].includes(error.code)) throw error
    t.skip('当前环境无法创建测试链接 ('+error.code+')')
    return false
  }
}

test('硬链接不能参与授权或读取', t => {
  const bench = createBench(root)
  const link = join(root,'extra-signal.js')
  if (!makeLink(t,() => linkSync(signal(bench),link))) return
  try { assertClosed(bench) } finally { unlinkSync(link) }
})

test('目录链接和祖先跳转不能参与授权、读取或创建', t => {
  const bench = createBench(root)
  const alias = join(root,'linked-projects')
  if (!makeLink(t,() => symlinkSync(bench.cwd,alias,process.platform === 'win32' ? 'junction' : 'dir'))) return
  try {
    assert.throws(() => createBench(alias))
    assert.throws(() => createBench(join(alias,'child')))
    assert.equal(existsSync(join(bench.cwd,'child')),false)
    assert.deepEqual(readdirSync(bench.cwd).sort(),['README.md','signal.js'])
  } finally { unlinkSync(alias) }
})
