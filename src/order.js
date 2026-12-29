import {clean} from './displays.js'
import {hasNodeChecks,inspection} from './directions.js'

// Two lines are a sample only. Trim matching tails so an insertion
// doesn't display the next unchanged line as a deletion.
function sample(file){
  if(!file)return ''
  const a=file.created?[]:(file.before??'').split('\n'),b=(file.after??'').split('\n')
  let i=0
  while(i<a.length&&i<b.length&&a[i]===b[i])i++
  while(a.length>i&&b.length>i&&a.at(-1)===b.at(-1)){a.pop();b.pop()}
  const line=(kind,sign,value)=>value==null?'':'<code class="'+kind+'">'+sign+'  '+clean(value.trim().slice(0,160))+'</code>'
  return line('minus','−',a[i])+line('plus','+',b[i])
}

export function writeOrder(s,files){
  const {location,lesson}=s.delivery
  const path=location.length>38?location.slice(0,4)+'…'+location.slice(-32):location
  const test=s.project.test?.hash===s.project.hash?s.project.test:null
  const passed=test?.ok
  const result=passed?(hasNodeChecks(test)?'检查通过 ':'仅静态通过 ')+test.passed+'/'+test.total:inspection(test)
  const created=files.filter(f=>f.created).length
  const count=[created&&'新增 '+created,files.length>created&&'覆盖 '+(files.length-created)].filter(Boolean).join(' · ')
  const names=files.map(f=>f.name).join(' · ')
  const file=(lesson&&files.find(f=>f.name==='clock.js'))||files[0]
  return '<main id="order" aria-label="写入审批" data-request="'+clean(s.gate.id)+'">'+
    '<div class="paper"><header><b>REQ-01</b> / 写入审批</header><h2>写回原件</h2><span class="stamp">待确认</span>'+
    '<div class="path" title="'+clean(location)+'">'+clean(path)+'</div>'+
    '<div class="files" title="'+clean(names)+'">'+count+' 个文件<b>'+clean(names)+'</b></div></div>'+
    '<div class="slot"><div class="strip"><b>'+clean(file?.name)+'</b>'+
    '<button data-op="diff">完整差异 ↗</button>'+
    '<button data-op="tests" title="试机记录 · '+inspection(test)+'"><strong class="'+(passed?'passed':'')+'">'+result+'</strong></button>'+
    '</div>'+sample(file)+'</div>'+
    '<button class="key close" data-op="back" aria-label="收起工单">Esc ×</button>'+
    '<small>'+(lesson?'本机教学':'本机工程')+' · 写原件</small><span class="gate-pair">'+
    '<button class="key no" data-op="discard">暂不写入</button>'+
    '<button class="key ok" data-op="approve">确认写入</button></span></main>'
}
