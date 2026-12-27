// Only one unambiguous entry. No URL, path selection or user-supplied HTML
// is accepted by the preview API.
export function previewEntry(project){
  if(!project?.hash||project.error)return
  const pages=project.files.filter(f=>/\.html?$/i.test(f.name))
  const roots=pages.filter(f=>/^index\.html?$/i.test(f.name))
  const entry=roots.length===1?roots[0]:pages.length===1?pages[0]:null
  if(entry)return {name:entry.name,compare:!entry.created&&project.files.some(f=>f.changed)}
}

// A broken test runner and a successfully reproduced defect lead to
// different next steps. Check the same frozen version on both sides.
export function clockFault(project){
  const t=project?.test
  if(!project?.hash||!t||t.ok||t.hash!==project.hash)return false
  const c=t.checks?.find(c=>!c.ok&&c.name==='node:test · clock.test.cjs')?.cases
  return c?.total===4&&c.passed===2&&c.failed===2&&c.failures?.length===2&&
    c.failures.includes('最后两秒逐秒递减')&&c.failures.includes('暂停后可以继续')
}
export function canDeliver(s){
  const p=s.project
  return !!(s.delivery&&s.status==='complete'&&!p?.error&&p?.test?.ok&&p.hash&&p.test.hash===p.hash&&p.files.some(f=>f.changed))
}
