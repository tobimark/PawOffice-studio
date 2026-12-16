// Browser-safe part of the signal project. The model's source is data: never
// import it, run it in a VM, or put it in a script tag.
export const seed = `export function pulse(tick) {
  const cycle = [2, 0, 2, 0, 2, 2, 0, 0];
  return cycle[tick % 7];
}
`
export const fixed = seed.replace('tick % 7', 'tick % cycle.length')

export const readme = `# 雾港信号

雾港的灯塔每八拍重复一次「短、短、长」。每拍 400 毫秒，tick 从 0 开始。
前两次短闪各亮一拍、间隔一拍，第三次长闪亮两拍，最后熄灭两拍。
标准亮度依次为 2 0 2 0 2 2 0 0，0 表示熄灭，2 表示亮。
收到报告说灯塔提前重启。请修复 signal.js，保持 pulse(tick) 接口。

只可用 Edit 或 Write 改动 signal.js。保留现有 JS 结构，只调整亮度表或取模表达式。
安全检查器支持 export function pulse(tick)、函数内的 const cycle 数字数组、
return cycle[tick % 正整数] 或 return cycle[tick % cycle.length]。
可使用普通注释，亮度值限 0、1、2。不要添加其他代码、依赖或文件。

工坊会用只读检查器解析上述语法，逐拍核验节奏、熄灯、下一轮及长时间循环。
无需运行命令。不要把推测的结果当作已执行的测试。
`

export const signalLimit = 4096
const beats = [2, 0, 2, 0, 2, 2, 0, 0]
const invalid = '请保留 pulse(tick) 的数组和取模结构，只使用 0、1、2 亮度与正整数或 cycle.length 周期。'

// A deliberately small JS grammar. Parse tokens, including JS line breaks
// around "return", rather than matching a correct-looking substring. This
// interpreter only performs integer remainder and indexing on its own array.
function compile(source) {
  if (typeof source !== 'string' || source.length > signalLimit ||
      new TextEncoder().encode(source).length > signalLimit ||
      source.split(/\r\n?|\n/).length > 96 ||
      /[\p{Cf}\p{Cs}\p{Zl}\p{Zp}\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/u.test(source)) return null
  const pattern = /[ \t\r\n]+|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|[a-zA-Z_$][a-zA-Z0-9_$]*|\d+|[{}()\[\],;=%.]/y
  const tokens = []
  let newline = false
  for (let at = 0; at < source.length;) {
    pattern.lastIndex = at
    const raw = pattern.exec(source)?.[0]
    if (!raw) return null
    at += raw.length
    if (/^[\s/]/.test(raw)) {
      newline ||= /[\r\n]/.test(raw)
    } else {
      tokens.push({raw, newline})
      newline = false
    }
  }
  let index = 0
  const take = raw => {
    if (tokens[index]?.raw !== raw) return false
    index++
    return true
  }
  const sequence = (...items) => items.every(take)
  if (!sequence('export','function','pulse','(','tick',')','{','const','cycle','=','[')) return null
  const cycle = []
  do {
    const item = tokens[index++]?.raw
    if (!/^[012]$/.test(item) || cycle.length >= 32) return null
    cycle.push(Number(item))
  } while (take(',') && tokens[index]?.raw !== ']')
  if (!take(']') || (!take(';') && !tokens[index]?.newline)) return null
  if (!take('return') || tokens[index]?.newline || !sequence('cycle','[')) return null
  const paren = take('(')
  if (!sequence('tick','%')) return null
  let period
  if (take('cycle')) {
    if (!sequence('.','length')) return null
    period = cycle.length
  } else {
    const number = tokens[index++]?.raw
    if (!/^[1-9]\d{0,3}$/.test(number)) return null
    period = Number(number)
  }
  if ((paren && !take(')')) || !take(']')) return null
  take(';')
  if (!take('}')) return null
  take(';')
  if (tokens.length !== index) return null
  return tick => cycle[tick % period]
}

export const validSignal = source => Boolean(compile(source))

export function testSignal(source) {
  const pulse = compile(source)
  const expected = [...beats, ...beats]
  const cases = [
    ['短短长', 0, 6],
    ['末尾两拍熄灭', 6, 8],
    ['第二轮对齐', 8, 16],
    ['连续 128 轮', 16, 1040]
  ]
  const total = cases.length
  if (!pulse) return {ok:false, passed:0, total, output:'无法解析信标程序。' + invalid, actual:[], expected}
  const actual = expected.map((_, tick) => pulse(tick) ?? -1)
  let passed = 0
  const messages = cases.map(([name, start, end]) => {
    for (let tick = start; tick < end; tick++) {
      const value = pulse(tick)
      const want = beats[tick % beats.length]
      if (value !== want) return `× ${name}  tick=${tick}  期望 ${want}，实际 ${value ?? '越界'}`
    }
    passed++
    return '✓ ' + name
  })
  return {ok:passed === total, passed, total, output:messages.join('\n'), actual, expected}
}

// Exact line differences for the two small text files. A missing final LF is
// represented by adding/removing the final empty line.
export function diff(before, after) {
  const split = text => text ? text.split(/\r\n?|\n/) : []
  const a = split(before), b = split(after)
  if (a.at(-1) === '' && b.at(-1) === '') { a.pop(); b.pop() }
  const lines = []
  const emit = (op, text) => lines.push({op, text})
  if (a.length > 96 || b.length > 96) {
    for (const text of a) emit('-', text)
    for (const text of b) emit('+', text)
    return lines
  }
  const longest = Array.from({length:a.length+1}, () => new Uint8Array(b.length+1))
  for (let i = a.length-1; i >= 0; i--) {
    for (let j = b.length-1; j >= 0; j--) {
      longest[i][j] = a[i] === b[j] ? 1 + longest[i+1][j+1] :
        Math.max(longest[i+1][j], longest[i][j+1])
    }
  }
  let i = 0, j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { emit(' ', a[i++]); j++ }
    else if (j === b.length || (i < a.length && longest[i+1][j] >= longest[i][j+1])) emit('-', a[i++])
    else emit('+', b[j++])
  }
  return lines
}

export const describeFile = (name, before, after) => ({
  name, status:before === after ? 'unchanged' : 'modified',
  before, after, lines:diff(before, after)
})
