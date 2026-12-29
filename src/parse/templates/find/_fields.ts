type Field = { key: string; start: number; end: number }

// the same naming as keyMaker: 'key=val' names itself, the rest count up from 1
const hasKey = /^[\p{Letter}0-9._/\- '()\t]+=/iu
const reserved = new Set(['template', 'list', 'prototype'])

const keyOf = (arg: string, n: number) => {
  if (hasKey.test(arg)) {
    const key = arg.split('=')[0].toLowerCase().trim()
    return reserved.has(key) ? '_' + key : key
  }
  return String(n)
}

// the pipes that part a template's parameters: those outside any [[link]] or leftover {{template}}
const topPipes = (body: string) => {
  const pipes: number[] = []
  let depth = 0
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i]
    if ((c === '[' || c === '{') && body[i + 1] === c) {
      depth += 1
      i += 1
    } else if ((c === ']' || c === '}') && body[i + 1] === c) {
      depth -= 1
      i += 1
    } else if (c === '|' && depth === 0) {
      pipes.push(i)
    }
  }
  return pipes
}

// where each parameter of a template sits in its body, by the name the parser will give it.
// the body has its children rendered, so these line up with their spans. an empty parameter still counts
const argSpans = (body: string): Field[] => {
  // the name sits before the first pipe, and the closing braces after the last parameter
  const inner = body.replace(/\}\}$/, '')
  const pipes = topPipes(inner.replace(/^\{\{/, '  '))
  let n = 0
  return pipes.map((at, i) => {
    const end = i + 1 < pipes.length ? pipes[i + 1] : inner.length
    const arg = inner.slice(at + 1, end).trim()
    if (!hasKey.test(arg)) {
      n += 1
    }
    return { key: keyOf(arg, n), start: at + 1, end }
  })
}

// the parameter a child sits in: the last one starting at or before it. the fields are in order
const fieldAt = (fields: Field[], offset: number) => {
  let lo = 0
  let hi = fields.length
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (fields[mid].start <= offset) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  return lo > 0 ? fields[lo - 1].key : undefined
}

export { argSpans, fieldAt }
