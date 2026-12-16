export const seats=[
  {id:'Wisp',label:'夜频',duty:'查阅',job:'读带机',shot:'archive',line:'我去调上回的灯谱。'},
  {id:'Forge',label:'坩埚',duty:'构建',job:'装配线',shot:'forge',line:'交给我，准备装配。'},
  {id:'Relay',label:'墨斗',duty:'编辑',job:'绘图桌',shot:'edit',line:'我来排这几帧灯光。'},
  {id:'Skiff',label:'梭蟹',duty:'测试',job:'试机台',shot:'run',line:'让我试试这套节拍。'},
  {id:'Rover',label:'墨菲',duty:'规划',job:'测绘桌',shot:'rover',line:'我来排一下先后顺序。'},
  {id:'Kite',label:'阿卷',duty:'复核',job:'审查台',shot:'kite',line:'我再对一遍委托。'}
]
export const active=s=>['planning','working','merging'].includes(s.status)
export const needsDecision=s=>['permission','review'].includes(s.status)
export const busy=s=>active(s)||needsDecision(s)
export const stationFor=id=>seats.find(s=>s.id===id)
export const names={idle:'待命',permission:'等待授权',planning:'米卡分工中',working:'协作中',merging:'米卡汇总中',review:'等待验收',approved:'已采用',cancelled:'已撤回',failed:'未完成'}
export const steps={running:'执行中',requested:'派出中',done:'完成',failed:'中断',cancelled:'已撤回'}
