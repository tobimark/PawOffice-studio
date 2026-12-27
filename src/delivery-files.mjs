// A small text-only workspace. Neither the native CLI nor the browser chooses
// the original directory. This assumes trusted local directories (not an OS
// sandbox against other processes running with the user's privileges).
import {createHash,randomUUID} from 'node:crypto'
import {
  closeSync,constants,fstatSync,lstatSync,mkdirSync,openSync,opendirSync,
  readSync,realpathSync,renameSync,rmdirSync,unlinkSync,writeFileSync
} from 'node:fs'
import {isAbsolute,join,parse,relative,resolve,sep} from 'node:path'

const fileMax=128*1024, totalMax=1024*1024, countMax=128, depthMax=12
const limits='请选择更小的源码目录。最多 128 份文件，单份 128 KiB，合计 1 MiB，目录深度 12 层。'
const unsafe='工程或暂存目录发生变化、含不支持的文件或无法安全读取。请重新打开工程。'
const conflict='原工程已变化，未覆盖外部修改。请重新接入核对。'
const outside='只可操作暂存目录中的普通 Web 或 Node 源码，不能访问隐藏文件、密钥、依赖或构建目录。'
const params='工具参数不符合工程约束。'
function requireThat(ok,message=unsafe){
  if(!ok)throw Object.assign(new Error(message),{safeMessage:message})
}
function guarded(fn){
  try{return fn()}catch(error){requireThat(false,error.safeMessage||unsafe)}
}
const hash=value=>createHash('sha256').update(value).digest('hex')
const clean=value=>value.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
const key=name=>name.normalize('NFC').toLowerCase()
const stat=path=>lstatSync(path,{bigint:true,throwIfNoEntry:false})
const same=(a,b)=>a&&b&&a.dev===b.dev&&a.ino===b.ino
const stable=(a,b)=>same(a,b)&&a.nlink===b.nlink&&a.size===b.size&&a.ctimeNs===b.ctimeNs&&a.mtimeNs===b.mtimeNs
const normalDir=entry=>entry?.isDirectory()&&!entry.isSymbolicLink()
const allowedFile=name=>/^(?:readme|license)$|\.(?:md|mdx|txt|html?|css|scss|less|[cm]?[jt]sx?|jsonc?|vue|svelte|astro|yaml|yml)$/i.test(name)
const ignored=/^(?:node_modules|bower_components|vendor|dist|build|out|coverage|target|cache|logs?|tmp|temp|artifacts|__pycache__|package-lock\.json|pnpm-lock\.yaml|.*\.min\.(?:js|css))$/i
const sensitive=/(?:^|[._-])(?:env|private|credentials?|secrets?|keys?|passw(?:or)?ds?|tokens?|api[_-]?key|id_rsa|id_ed25519|auth|cookies?|keystore|service[_-]?account|firebase-adminsdk)(?:[._-]|$)/i
const validPart=part=>/^[\p{L}\p{M}\p{N}_@+()[\] .-]{1,120}$/u.test(part)&&
  !/^[. -]|[. ]$|^(?:con|prn|aux|nul|(?:com|lpt)[0-9¹²³]) *(?:\.|$)/i.test(part)&&
  !ignored.test(part)&&!sensitive.test(part)
// Heuristic screening only. The owner must still approve which project may
// be shared with their configured model.
const secret=/-----BEGIN [\w ]*PRIVATE KEY-----|(?:sk-|gh[oprsu]_|github_pat_|AKIA|xox[bp]-)[a-z0-9_\-]{14,}|(?:api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|password|private[_-]?key)["']?\s*[:=]\s*["'][^"'\n]{4,}/i
const plain=text=>!(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\p{Cs}]/u.test(text)||secret.test(text))

function checkDir(path,original){
  const {root}=parse(path)
  requireThat(isAbsolute(path)&&root!==path&&!path.startsWith('\\\\')&&!path.startsWith('//'))
  let dir=root,entry
  for(const part of relative(root,path).split(sep)){
    dir=join(dir,part)
    entry=stat(dir)
    requireThat(normalDir(entry))
  }
  requireThat(!relative(path,realpathSync(path))&&(!original||same(entry,original)))
  return entry
}
function read(path,entry){
  requireThat(entry?.isFile()&&entry.nlink===1n)
  requireThat(entry.size<=fileMax,limits)
  const fd=openSync(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0))
  try{
    requireThat(stable(entry,fstatSync(fd,{bigint:true})))
    const data=Buffer.alloc(Number(entry.size))
    let size=0
    while(size<data.length){
      const n=readSync(fd,data,size,data.length-size,null)
      requireThat(n)
      size+=n
    }
    requireThat(stable(entry,fstatSync(fd,{bigint:true}))&&stable(entry,stat(path)))
    return data
  }finally{closeSync(fd)}
}
function scan(base,original,exclude){
  const importing=!!exclude
  const map=new Map(), dirs=new Set(['.']), names=new Set()
  let skipped=0,size=0,seen=0
  function skip(){
    requireThat(importing)
    skipped++
  }
  function visit(dir,prefix,depth){
    requireThat(depth<=depthMax,limits)
    const start=stat(dir)
    requireThat(normalDir(start))
    const handle=opendirSync(dir)
    try{
      for(let item;(item=handle.readSync());){
        requireThat(++seen<=4096,limits)
        const path=join(dir,item.name),name=prefix+item.name
        if(!validPart(item.name)||(importing&&!relative(path,exclude))){skip();continue}
        const entry=stat(path)
        if(normalDir(entry)){
          dirs.add(name)
          visit(path,name+'/',depth+1)
        }else if(entry?.isFile()&&entry.nlink===1n&&allowedFile(item.name)){
          requireThat((size+=Number(entry.size))<=totalMax&&map.size<countMax,limits)
          const bytes=read(path,entry)
          const raw=bytes.toString('utf8')
          if(!bytes.equals(Buffer.from(raw))||!plain(raw)){skip();continue}
          const text=clean(raw)
          map.set(name,{text,raw,hash:hash(text),mode:Number(entry.mode&0o777n)})
        }else{skip();continue}
        requireThat(!names.has(key(name)),'工程中存在仅大小写或字符规范不同的同名项。')
        names.add(key(name))
      }
    }finally{handle.closeSync()}
    requireThat(stable(start,stat(dir)))
  }
  checkDir(base,original)
  visit(base,'',0)
  checkDir(base,original)
  return {map,dirs,size,skipped}
}
const fingerprint=map=>hash(JSON.stringify([...map.keys()].sort().map(name=>[name,map.get(name).hash])))
export function stagedText(cwd){
  return guarded(()=>new Map([...scan(cwd).map].map(([name,file])=>[name,file.text])))
}
function parents(base,name,created){
  let at=base
  for(const part of name.split('/').slice(0,-1)){
    at=join(at,part)
    if(created&&!stat(at)){
      mkdirSync(at,{mode:0o700})
      created.push(at)
    }
    requireThat(normalDir(stat(at)))
  }
}
function writeInside(base,name,text){
  parents(base,name,[])
  writeFileSync(join(base,name),text,{mode:0o600,flag:'wx'})
}

const win=process.platform==='win32'
const simple=s=>typeof s==='string'&&s.length>0&&s.length<=768&&!/[\p{C}\p{Zl}\p{Zp}]/u.test(s)
function localName(cwd,input,glob=false){
  requireThat(simple(input),outside)
  const path=win?input.replaceAll('\\','/').replace(/^\/(?:mnt\/)?([a-z])\//i,'$1:/'):input
  requireThat(!path.startsWith(win?'/':'//')&&!/[:\\]/.test(path.replace(/^[a-z]:\//i,''))&&
    !path.split('/').includes('..')&&!path.startsWith('~'),outside)
  const rel=relative(cwd,resolve(cwd,path)).split(sep).join('/')
  if(!rel&&!glob)return '.'
  // Reject character classes and extglobs: composing a parent segment with
  // wildcard syntax would bypass the literal traversal check above.
  if(glob)requireThat(!/[\[\]()]/.test(rel)&&!rel.includes('..'),outside)
  const parts=rel.split('/')
  requireThat(parts.length<=depthMax+1&&parts.every(part=>validPart(glob?
    part.replace(/\{[\w-]+(?:,[\w-]+)+\}/g,'x').replace(/[?*]/g,'x'):part)),outside)
  return rel
}
const fields={
  Read:['file_path','limit','offset','pages'], Glob:['path','pattern'],
  Grep:['path','pattern','glob','type','output_mode','-A','-B','-C','context','-i','-n','multiline','head_limit','offset'],
  Edit:['file_path','old_string','new_string','replace_all'], Write:['file_path','content']
}
function check(cwd,snapshot,name,input){
  requireThat(typeof name==='string'&&Object.hasOwn(fields,name)&&input&&Object.getPrototypeOf(input)===Object.prototype&&
    Object.keys(input).every(k=>fields[name].includes(k)),params)
  for(const k of ['-i','-n','multiline','replace_all'])if(k in input)requireThat(typeof input[k]==='boolean',params)
  for(const k of ['-A','-B','-C','context','head_limit','offset','limit']){
    if(k in input)requireThat(Number.isInteger(input[k])&&input[k]>=0&&input[k]<=10000,params)
  }
  if('pages' in input)requireThat(input.pages==='',params)
  const {map,dirs,size}=snapshot
  function canonical(target){
    if(!win)return target
    // Keep exact directory spelling for proposed files, even if a model used
    // lower case on a case-insensitive volume. The digest binds path and body.
    const file=[...map.keys(),...dirs].find(f=>key(f)===key(target))
    if(file)return file
    const parts=target.split('/')
    for(let n=parts.length-1;n>0;n--){
      const parent=key(parts.slice(0,n).join('/'))
      const dir=[...dirs].find(d=>key(d)===parent)
      if(dir)return [dir,...parts.slice(n)].join('/')
    }
    return target
  }
  if(name==='Grep'||name==='Glob'){
    const file=canonical(localName(cwd,input.path===undefined?'.':input.path))
    requireThat((dirs.has(file)||name==='Grep'&&map.has(file))&&simple(input.pattern)&&!input.pattern.startsWith('-'),params)
    const normalized={...input,path:join(cwd,file)}
    if(name==='Glob')normalized.pattern=localName(cwd,input.pattern,true)
    if('glob' in input)normalized.glob=localName(cwd,input.glob,true)
    if('type' in input)requireThat(typeof input.type==='string'&&/^[a-z0-9]{1,25}$/i.test(input.type),params)
    if('output_mode' in input)requireThat(['content','files_with_matches','count'].includes(input.output_mode),params)
    return {ok:true,file,input:normalized}
  }
  const target=localName(cwd,input.file_path)
  requireThat(!/(?:^|[/\\])\.?$/.test(input.file_path),outside)
  const file=canonical(target)
  const normalized={...input,file_path:join(cwd,file)}
  const current=map.get(file)
  if(name==='Read'){
    requireThat(current,outside)
    return {ok:true,file,input:normalized}
  }
  requireThat(allowedFile(file)&&!dirs.has(file),outside)
  if(!current)requireThat(![...map.keys(),...dirs].some(f=>key(f)===key(file)),outside)
  for(const f of map.keys())requireThat(!key(file).startsWith(key(f)+'/'),outside)
  const before=current?.text??''
  let after
  if(name==='Write'){
    requireThat(typeof input.content==='string'&&input.content.length<=fileMax,params)
    after=clean(input.content)
  }else{
    const {old_string:from,new_string:to,replace_all:all}=input
    requireThat(typeof from==='string'&&typeof to==='string'&&from.length<=fileMax&&to.length<=fileMax,params)
    const old=clean(from),next=clean(to)
    if(old===''){
      requireThat(!before,'空匹配只能用于新文件或空文件。')
      after=next
    }else{
      const at=before.indexOf(old)
      requireThat(current&&at>=0,'未找到原文，请重新读取目标文件。')
      requireThat(all||before.indexOf(old,at+1)<0,'匹配多处，请补充上下文或指定全部替换。')
      const pieces=before.split(old)
      requireThat(before.length+(pieces.length-1)*(next.length-old.length)<=fileMax,limits)
      after=pieces.join(next)
    }
  }
  requireThat(plain(after),outside)
  requireThat(!current||before!==after,'内容没有变化。')
  const length=Buffer.byteLength(after)
  requireThat(length<=fileMax&&size-Buffer.byteLength(current?.raw??'')+length<=totalMax&&(current||map.size<countMax),limits)
  const nextHash=hash(after)
  return {ok:true,file,input:normalized,preview:{before,after},hash:current?.hash??null,nextHash,
    nextTreeHash:fingerprint(new Map(map).set(file,{hash:nextHash}))}
}

// Publish one prepared file. Exclusive creation prevents overwriting files
// excluded on import. Replace only after checking the original bytes again.
function publish(path,before,after){
  if(!before){
    const fd=openSync(path,'wx',0o600)
    const created=fstatSync(fd,{bigint:true})
    let complete=false
    try{
      writeFileSync(fd,after.raw)
      complete=true
    }finally{
      closeSync(fd)
      if(!complete&&same(created,stat(path)))unlinkSync(path)
    }
    return
  }
  const tmp=path+'.'+randomUUID()+'.tmp'
  const fd=openSync(tmp,'wx',before.mode)
  try{
    try{writeFileSync(fd,after.raw)}finally{closeSync(fd)}
    const entry=stat(path)
    requireThat(read(path,entry).equals(Buffer.from(before.raw)),conflict)
    renameSync(tmp,path)
  }finally{if(stat(tmp))unlinkSync(tmp)}
}
function originalText(before,text){
  if(!before)return text
  return (before.raw.startsWith('\uFEFF')?'\uFEFF':'')+(/\r\n/.test(before.raw)?text.replaceAll('\n','\r\n'):text)
}

export function stageFiles({source,root}){
  return guarded(()=>{
    requireThat(isAbsolute(source)&&isAbsolute(root)&&relative(source,root))
    source=resolve(source)
    root=resolve(root)
    const from=checkDir(source),store=checkDir(root)
    let baseline=scan(source,from,root)
    const cwd=join(root,randomUUID())
    mkdirSync(cwd,{mode:0o700})
    const staged=checkDir(cwd)
    for(const [file,{text}] of baseline.map)writeInside(cwd,file,text)
    function snapshot(){
      const state=scan(cwd,staged)
      for(const file of baseline.map.keys())requireThat(state.map.has(file),'有文件从暂存目录消失，请重新接入工程。')
      return state
    }
    function inspect(){
      const {map}=snapshot()
      const files=[...map.keys()].sort().map(name=>{
        const file=map.get(name),old=baseline.map.get(name)
        return {name,hash:file.hash,before:old?.text??'',after:file.text,created:!old,changed:file.hash!==old?.hash}
      })
      return {hash:fingerprint(map),files,skipped:baseline.skipped}
    }
    function apply(expectedHash){
      const state=inspect()
      requireThat(state.hash===expectedHash,'交付内容已经变化，请重新检查。')
      const changed=state.files.filter(f=>f.changed)
      requireThat(changed.length,'没有待写回的改动。')
      checkDir(root,store)
      const original=scan(source,from,root).map
      requireThat(original.size===baseline.map.size&&[...original].every(([file,data])=>data.raw===baseline.map.get(file)?.raw),conflict)
      const edits=changed.map(({name,after})=>{
        const before=original.get(name)
        let at=source
        for(const part of name.split('/')){
          at=join(at,part)
          if(inside(source,root))requireThat(!inside(root,at),outside)
          const entry=stat(at)
          if(entry)requireThat(at===join(source,name)?!!before:normalDir(entry),conflict)
        }
        const raw=originalText(before,after)
        requireThat(Buffer.byteLength(raw)<=fileMax,limits)
        return {name,before,after:{raw,mode:before?.mode}}
      })
      const backup='backup-'+randomUUID(), archive=join(root,backup)
      mkdirSync(archive,{mode:0o700})
      for(const {name,before} of edits)if(before)writeInside(archive,name,before.raw)
      writeInside(archive,'.created.json',JSON.stringify(edits.filter(e=>!e.before).map(e=>e.name)))
      const done=[],created=[]
      try{
        for(const e of edits){
          checkDir(source,from)
          parents(source,e.name,created)
          publish(join(source,e.name),e.before,e.after)
          done.push(e)
        }
        const final=scan(source,from,root)
        requireThat(fingerprint(final.map)===expectedHash,conflict)
        baseline=final
        return {count:edits.length,backup}
      }catch{
        let restored=true
        for(const {name,before,after} of done.reverse()){
          try{
            checkDir(source,from)
            parents(source,name)
            const path=join(source,name)
            if(before)publish(path,after,before)
            else{
              requireThat(read(path,stat(path)).equals(Buffer.from(after.raw)))
              unlinkSync(path)
            }
          }catch{restored=false}
        }
        for(const path of created.reverse())try{rmdirSync(path)}catch{}
        requireThat(false,restored?'写回失败，已撤销本次写入。':'未能完整回滚，请核对原工程及备份 '+backup)
      }
    }
    return {cwd,inspect:()=>guarded(inspect),apply:expectedHash=>guarded(()=>apply(expectedHash)),
      // Used only for the two built-in lesson edits. Check the whole
      // snapshot as well as the file bytes before replacing the copy.
      editCopy(input,expectedHash){
        return guarded(()=>{
          const state=snapshot()
          requireThat(fingerprint(state.map)===expectedHash,conflict)
          const proof=check(cwd,state,'Edit',input)
          const before=state.map.get(proof.file)
          requireThat(before)
          publish(join(cwd,proof.file),before,{raw:proof.preview.after})
          requireThat(inspect().hash===proof.nextTreeHash,conflict)
          return proof.nextTreeHash
        })
      },
      checkTool(name,input){
        try{return check(cwd,snapshot(),name,input)}
        catch(error){return {ok:false,reason:error.safeMessage||unsafe}}
      }}
  })
}
function inside(root,path){
  const rel=relative(root,path)
  return !isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep)
}
