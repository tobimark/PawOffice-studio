import {createHash, randomUUID} from 'node:crypto'
import {
  closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readSync,
  readdirSync, realpathSync, writeFileSync
} from 'node:fs'
import {join, parse, relative, resolve, sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {describeFile, readme, seed, signalLimit, testSignal, validSignal} from './beacon.js'

const initial = {'signal.js':seed, 'README.md':readme}
const files = Object.keys(initial)
const hash = data => createHash('sha256').update(data).digest('hex')
const invalid = '隔离工程已变化、含未知文件或无法安全读取。请新建工程。'
const outside = '仅可访问本轮隔离工程的 signal.js 和 README.md。'
const syntax = '只可按 README.md 的安全语法编辑 signal.js（最多 4096 字节、96 行）。'
const params = '工具参数不符合隔离工程规范。'
const safe = error => error?.safeMessage || invalid
function requireThat(condition, message = invalid) {
  if (!condition) throw Object.assign(new Error(message), {safeMessage:message})
}
const stat = path => lstatSync(path, {bigint:true, throwIfNoEntry:false})
const same = (a,b) => a && b && a.dev === b.dev && a.ino === b.ino
const stable = (a,b) => same(a,b) && a.nlink === b.nlink && a.size === b.size &&
  a.ctimeNs === b.ctimeNs && a.mtimeNs === b.mtimeNs

// The parent chooses a private local root. Refuse symlinks/junctions at every
// level, including when creating a missing parent directory.
function rootInfo(path, create = false) {
  const root = parse(path).root
  requireThat(root && !root.startsWith('\\\\') && path !== root)
  let dir = root, entry
  for (const part of relative(root, path).split(sep)) {
    dir = join(dir, part)
    if (create && !stat(dir)) {
      try { mkdirSync(dir, {mode:0o700}) }
      catch (e) { if (e.code !== 'EEXIST') throw e }
    }
    entry = stat(dir)
    requireThat(entry?.isDirectory() && !entry.isSymbolicLink())
  }
  requireThat(relative(path, realpathSync(path)) === '')
  return entry
}

// Bound both the read itself and the file size. Compare the descriptor with
// the pathname before/after reading, including hard link count and inode.
function readOne(path) {
  const entry = stat(path)
  requireThat(entry?.isFile() && entry.nlink === 1n && entry.size <= signalLimit)
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
  try {
    requireThat(stable(entry, fstatSync(fd,{bigint:true})))
    const bytes = Buffer.alloc(signalLimit + 1)
    let size = 0
    while (size < bytes.length) {
      const count = readSync(fd, bytes, size, bytes.length-size, null)
      if (!count) break
      size += count
    }
    requireThat(size === Number(entry.size) && stable(entry, fstatSync(fd,{bigint:true})))
    const text = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true}).decode(bytes.subarray(0,size))
    return {entry, text, size, hash:hash(text)}
  } finally { closeSync(fd) }
}

const isWindows = process.platform === 'win32'
const nativePath = path => isWindows ? path.replaceAll('\\','/').replace(/^\/(?:mnt\/)?([a-z])\//i, '$1:/') : path
const simpleText = text => typeof text === 'string' && text.length <= 512 && !/[\p{C}\p{Zl}\p{Zp}]/u.test(text)
function localName(cwd, path) {
  requireThat(simpleText(path) && path.length > 0, outside)
  const name = nativePath(path)
  requireThat(!name.startsWith(isWindows ? '/' : '//') && !name.split('/').includes('..') &&
    !/[:\\]/.test(name.replace(/^[a-z]:\//i,'')), outside)
  const absolute = resolve(cwd, name)
  if (!relative(cwd, absolute)) return '.'
  const file = files.find(item => !relative(join(cwd,item), absolute))
  requireThat(file, outside)
  return file
}

function checkSearch(cwd, name, input) {
  const file = localName(cwd, input.path === undefined ? '.' : input.path)
  const {pattern, glob, type, output_mode:mode} = input
  requireThat(simpleText(pattern) && pattern.length && !pattern.startsWith('-'), params)
  if (name === 'Glob') requireThat(file === '.', outside)
  const filter = name === 'Glob' ? pattern : glob
  if (filter !== undefined) {
    // The sample has no subdirectories. Keep ordinary IDE patterns such as
    // **/*.js while excluding parent walks and external absolute patterns.
    requireThat(simpleText(filter), params)
    const patternPath = nativePath(filter)
    const slash = patternPath.lastIndexOf('/')
    const leaf = patternPath.slice(slash+1)
    let dir = patternPath.slice(0,slash+1)
    if (dir === '**/' || dir.endsWith('/**/')) dir = dir.slice(0,-3)
    requireThat(localName(cwd, dir || '.') === '.' && /^[\w*?.{},-]+$/.test(leaf) &&
      !leaf.startsWith('-') && !leaf.includes('..'), outside)
  }
  if (type !== undefined) requireThat(['js','md'].includes(type), params)
  if (mode !== undefined) requireThat(['content','files_with_matches','count'].includes(mode), params)
  return file
}

const keys = {
  Read:['file_path','limit','offset','pages'],
  Glob:['path','pattern'],
  Grep:['path','pattern','glob','type','output_mode','-A','-B','-C','context','-i','-n','multiline','head_limit','offset'],
  Edit:['file_path','old_string','new_string','replace_all'],
  Write:['file_path','content']
}
function check(cwd, source, name, input) {
  requireThat(typeof name === 'string' && Object.hasOwn(keys,name), '该工具不在隔离工程权限内。')
  requireThat(input && Object.getPrototypeOf(input) === Object.prototype &&
    Object.keys(input).every(key => keys[name].includes(key)), params)
  for (const key of ['-i','-n','multiline','replace_all']) {
    if (key in input) requireThat(typeof input[key] === 'boolean', params)
  }
  for (const key of ['-A','-B','-C','context','head_limit','limit','offset']) {
    if (key in input) requireThat(Number.isInteger(input[key]) && input[key] >= 0 && input[key] <= 10000, params)
  }
  if ('pages' in input) requireThat(input.pages === '', params)
  const grant = {ok:true, reason:''}
  if (name === 'Glob' || name === 'Grep') return {...grant, file:checkSearch(cwd,name,input)}
  const file = localName(cwd, input.file_path)
  requireThat(file !== '.', outside)
  if (name === 'Read') return {...grant, file}
  requireThat(file === 'signal.js', 'README.md 是只读项目说明。')
  const before = source.text
  let after = input.content
  if (name === 'Edit') {
    const {old_string:old, new_string:next, replace_all:all} = input
    requireThat(typeof old === 'string' && old && old.length <= signalLimit &&
      typeof next === 'string' && next.length <= signalLimit, params)
    const at = before.indexOf(old)
    requireThat(at !== -1, '当前文件中找不到待替换内容。')
    requireThat(all || before.indexOf(old,at+1) === -1, '匹配了多处，请补充上下文或明确替换全部。')
    const parts = before.split(old)
    requireThat(before.length + (parts.length-1)*(next.length-old.length) <= signalLimit, syntax)
    after = parts.join(next)
  }
  requireThat(validSignal(after), syntax)
  requireThat(before.replace(/\r\n?/g,'\n') !== after.replace(/\r\n?/g,'\n'), '文件内容没有变化。')
  return {...grant, file, hash:source.hash, nextHash:hash(after), preview:describeFile(file,before,after)}
}

function openBench(root, id, create) {
  requireThat(typeof id === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id))
  const dir = resolve(root instanceof URL ? fileURLToPath(root) : root)
  const parent = rootInfo(dir, create)
  const cwd = join(dir,id)
  if (create) mkdirSync(cwd, {mode:0o700})
  const original = rootInfo(cwd)
  if (create) for (const name of files) {
    writeFileSync(join(cwd,name), initial[name], {flag:'wx', mode:name === 'signal.js' ? 0o600 : 0o400})
  }
  let tested = null
  function snapshot() {
    try {
      requireThat(same(parent,rootInfo(dir)))
      const start = stat(cwd)
      requireThat(same(original,start) && start.isDirectory() && !start.isSymbolicLink())
      const names = readdirSync(cwd)
      requireThat(names.length === files.length && files.every(name => names.includes(name)))
      const entries = files.map(name => ({name, ...readOne(join(cwd,name))}))
      requireThat(entries[1].text === readme && validSignal(entries[0].text))
      requireThat(stable(start,stat(cwd)) && same(parent,rootInfo(dir)) &&
        entries.every(({entry,name}) => stable(entry,stat(join(cwd,name)))))
      if (tested?.hash !== entries[0].hash) tested = null
      return entries
    } catch {
      tested = null
      requireThat(false)
    }
  }
  snapshot()
  return {
    id, cwd,
    manifest() {
      return snapshot().map(({name,size,hash}) => ({name,size,hash,writable:name === 'signal.js'}))
    },
    inspect() {
      try {
        const current = snapshot().map(({name,text,hash}) => ({...describeFile(name,initial[name],text),hash}))
        return {id,files:current,test:structuredClone(tested),error:''}
      } catch (e) { return {id,files:[],test:null,error:safe(e)} }
    },
    runTests() {
      try {
        const [file] = snapshot()
        tested = {...testSignal(file.text),hash:file.hash}
        return structuredClone(tested)
      } catch (e) { return {...testSignal(''),hash:null,output:safe(e)} }
    },
    // Validate the immutable native request again at the moment of approval.
    // Only the caller may grant it. This preview never writes anything.
    checkTool(name,input) {
      try { return check(cwd,snapshot()[0],name,input) }
      catch (e) { return {ok:false,reason:safe(e)} }
    }
  }
}

export const createBench = root => openBench(root,randomUUID(),true)
export const reopenBench = (root,id) => openBench(root,id,false)
