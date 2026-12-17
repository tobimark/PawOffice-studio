// Lead sheets for the Windpost sessions. MIDI note numbers, one cell per
// eighth note. The dots are rests, the tilde delays a note by a sixteenth.
// Voicings are written separately so the bass can move under a held chord.
const chords={
  D:[38,54,57,61,64],D6:[38,54,57,59,64],Dg:[31,54,57,62,64],
  Bm:[35,50,54,57,61],G:[31,50,54,57,59],A:[33,52,57,59,61],
  As:[33,50,55,59,64],Fsm:[30,52,57,61,64],Em:[40,50,54,55,59],
  C:[36,52,55,59,62],Am:[33,48,52,55,59],F:[29,48,52,55,57],
  G6:[31,50,52,55,59],Dm:[38,48,53,57,64],C3:[40,48,55,59,62],
  Gs:[31,50,53,57,60],Bb:[34,50,53,57,60],Fm:[29,48,53,56,60],
  Eb:[39,50,55,58,65],Ab:[32,48,51,55,58],Cm:[36,51,55,58,62],
  Bb6:[34,48,50,53,55],Gm:[31,50,53,58,62],
  E:[40,52,56,59,63],Csm:[37,52,56,59,63],B:[35,51,54,57,61],
  Fs:[42,52,57,61,64],Am6:[33,48,54,57,59],Dm6:[38,53,57,59,64],
  Es:[40,50,57,59,62],G3:[35,50,55,57,62],C6:[36,52,55,57,62],
  Bbs:[34,51,53,56,60],Bflat:[34,50,53,56,60],Db:[37,48,53,56,63]
}
function write(rows){
  return rows.trim().split('\n').map(line=>{
    const [key,...notes]=line.trim().split(/\s+/)
    const [root,...voicing]=chords[key]
    return {root,voicing,notes:notes.flatMap((n,i)=>n==='.'?[]:[[i/2+(n.startsWith('~')?.25:0),Number(n.replace('~',''))]])}
  })
}
export const tracks=[
  {name:'七号线的晚班',bpm:68,beats:4,lead:'tines',keys:'felt',sway:.035,weather:['rain','foundry'],bars:write(`
D   . . . 69 . 73 76 .
Bm
G   74 . . . 69
As  . . . . . . . 64
Fsm . . 69 . . 64
Bm  66 . . . . . 62
Em
A   . . . . . . . 64
G   66 . 69 . . . 73
D
Em  . . . 71 . 67
A   64 . . . 61
Bm  69 . . 66 . 64
G
As  . . 62 . . 64
D6
C   67 . . . . 64 62
G3  . . 59
Em  . . . 62 . 64 . 67
As  69
D   . . . 69 . 73 76
G   74 . . . 71
Em  . . 69 . . 67
A   64 . . . . . 61
Bm  62 . . 66 . . 64
Fsm
G   . . 62 . . . 59
D6`)},
  {name:'高架桥上的早茶',bpm:83,beats:3,lead:'wood',keys:'tines',sway:.086,weather:['sun'],bars:write(`
C6  64 . 67 . . 69
C3  71 . . 67
F   . 64 . 62 60
G6
Am  60 . 64 . . 67
Em  71 . 67 . 64
F   . 62 . 60 57
Gs  . . . . . 59
C   60 . 64 . ~67
C3  71 . . 72 . 71
F   69 . 67 . . 64
G6
Dm  65 . . 64 62
C3  67 . . 64
F   60 . . 57
Gs
Bb  65 . . 62 . 60
F   57 . 60
Am  . . 64 . 69
G6  67
Dm  . . . 62 65
Em  67 . 71 . 67
F   64 . . . 60
Gs  62
C6  64 . 67 . . 69
C3  71 . . 67
F   69 . . 64 60
G6
Dm  . 57 . 60 65
Gs  62 . . 59
C6  60
C`)},
  {name:'铜线协奏',bpm:88,beats:4,lead:'pluck',keys:'felt',sway:.068,weather:['ember'],bars:write(`
Am  . 64 . . ~67 . 69
Em  . . 67 . . 64
F   . . . 60 . 62 64
G6
Am  . 64 . . ~67 . 72
Em  71 . . 67 . 64
Dm6 . . 65 . . 62
Es  . . . . . . 59
Am6 60 . 64 . . 69
G3  . . . 67 . 62
C   . 64 . 67 . 71
F   72 . . . . 69
Dm  65 . . 64 . . 60
Am  . . 57
F   . . 60 . . 64 67
Gs  62
Em  . . . . 55 . 59
F   60 . . 64
G6  . 62 . . 59
Es
Am  . 64 . . ~67 . 69
Em  . . 67 . . 64
F   . . . 60 . 62 64
G6  67 . . . . 62
Dm6 65 . . . 62 . 59
Em  . . 55 . . . 59
Am  60 . . 64
Am`)},
  {name:'蓝调收发室',bpm:58,beats:4,lead:'reed',keys:'pad',sway:.049,weather:['mist','midnight'],bars:write(`
Cm
Ab  . . 67 . . . 63
Eb  62 . . 58
Bbs
Cm  60 . . . . 62
Gm  65 . . 62
Ab  . . . . 63 . 60
Fm
Eb  . . 58 . 62 . 67
Bb6 . . . 65
Cm  63 . . . 62 . 60
Gm
Ab  . . . 60 . . 63
Gm  62 . . . 58
Fm  . . 56 . 60
Bflat
Db  . . 65 . . 63
Ab  60 . . . . . 56
Fm  . . . 60
Bbs 58
Eb  62 . . . 67
Gm  . . . 65
Ab  63 . . . . 60
Cm`)},
  {name:'雪落在天线上',bpm:66,beats:3,lead:'glass',keys:'felt',sway:0,weather:['snow','night'],bars:write(`
E   76 . . . 71
A   . . 73
E   . . . 68 66
B
Csm 64 . . . 71
A   69 . . 64
Fs  . . 66
B
E   . 71 . 76
A   73 . . . 69
Csm 68 . . 64
B
Fs  . . . 66 69
Csm 71 . . . 68
A   64
B
D   69 . . . 66
A   . . . 64
Fs  61 . . . 64
E   63
D   . 66 . 69
A   73 . 69
Fs  . . 66
B
E   76 . . . 71
Csm . . 73 . 71
A   69 . . 64
B   66
Fs  . . . 61
A   64 . . . 61
E   59 . . . 64
E`)}
]
