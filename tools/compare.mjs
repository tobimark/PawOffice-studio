// Static local contact sheets of the unmodified runtime captures. Open a
// sheet in a browser to inspect any original at full resolution.
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {file} from '../src/page.mjs'
const views=['desk','archive','forge','edit','run','rover','kite','screen','rack','report','halo']
const set=['02-guide','04-escort','06-crew','10-wait','11-edit','13-done','15-tests','17-bench','17-beacon']
const sheets={
  angles:['A-tight','B-pair','C-wide','assigned','beacon'].map(x=>'lab/'+x),
  iris:['eye-original','eye-amber','eye-copper'].map(x=>'lab/'+x),
  near:views.map(x=>'lab/near-'+x),
  wide:views.map(x=>'lab/wide-'+x),
  rehearsal:set.map(x=>'rehearsal/'+x),
  claude:set.map(x=>'claude/'+x),
  'claude-team':['02-guide','04-escort','06-crew','06-scout','07-question','08-answer','09-summon','10-wait','11-edit','12-diff','14-summary','17-beacon'].map(x=>'claude-team/'+x),
  'claude-default':set.map(x=>'claude-default/'+x),
  'claude-desk':['03-desk','05-send','06-crew','06-scout','07-question','08-answer','09-summon','10-wait','11-edit','12-diff','14-summary','15-tests','16-record','16-files','17-beacon'].map(x=>'claude-desk/'+x),
  'claude-tour':['03-desk','04-escort','05-scope','05-before','06-crew','06-scout','07-question','08-hint','08-details','09-summon','10-wait','11-edit','11-hint','12-diff','14-summary','15-tests','16-files','17-beacon'].map(x=>'claude-tour/'+x),
  'pip':['01-hello','03-team','05-forge','08-air','09-desk','11-here','14-signal','15-choice','17-fault','18-tester','19-diagnosis','21-workers','22-second','24-result','26-screen'].map(x=>'pip/'+x),
  fixture:set.map(x=>'fixture/'+x)
}
const selected=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({offline:true})
const dir=file('evidence/p1/')
mkdirSync(dir,{recursive:true})
try{
  for(const [name,shots] of Object.entries(sheets)){
    if(selected.length&&!selected.includes(name))continue
    const entries=shots.filter(h=>existsSync(new URL(h+'.png',dir)))
    if(!entries.length)continue
    const columns=entries.length>6?3:2
    const styles='body{margin:0;color:#9be2d2;background:#091622;font:14px/26px Consolas,monospace;display:grid;grid-template-columns:repeat('+columns+',1fr)}a{text-decoration:none;color:inherit;padding:5px}img{display:block;width:100%}a:hover{background:#1b3d42}'
    const out=new URL(name+'-sheet.html',dir)
    writeFileSync(out,'<!DOCTYPE html><meta charset="utf-8"><title>PawOffice / '+name+'</title><style>'+styles+'</style>'+
      entries.map(h=>'<a href="'+h+'.png">'+h+'<img src="'+h+'.png" alt="'+h+'"></a>').join(''))
    await page.setViewportSize({width:columns===3?1374:1180,height:120})
    await page.goto(out.href)
    await page.screenshot({path:fileURLToPath(new URL(name+'-sheet.png',dir)),fullPage:true})
  }
}finally{await browser.close()}
