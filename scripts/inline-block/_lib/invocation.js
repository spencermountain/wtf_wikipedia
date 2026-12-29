import { normName } from './io.js'

// the template name of '{{ foo_bar | x }}'
const nameOf = (invocation) => {
  const inner = invocation.slice(2, -2)
  const end = inner.search(/[|}]/)
  return normName(end === -1 ? inner : inner.slice(0, end))
}

// every {{...}} in some wikitext, nested ones included, as { name, invocation }
const scanTemplates = (wiki) => {
  const out = []
  const stack = []
  for (let i = 0; i < wiki.length - 1; i += 1) {
    if (wiki[i] === '{' && wiki[i + 1] === '{') {
      stack.push(i)
      i += 1
    } else if (wiki[i] === '}' && wiki[i + 1] === '}' && stack.length > 0) {
      const start = stack.pop()
      const invocation = wiki.slice(start, i + 2)
      const name = nameOf(invocation)
      // skip parser functions, magic words and variables
      if (name && !/^[#{]/.test(name) && !name.includes(':')) {
        out.push({ name, invocation })
      }
      i += 1
    }
  }
  return out
}

// the first balanced {{name ...}} in some wikitext, or null
const findInvocation = (wiki, name) => {
  const lower = name.toLowerCase()
  const found = scanTemplates(wiki).find((t) => t.name.toLowerCase() === lower)
  return found ? found.invocation : null
}

export { nameOf, scanTemplates, findInvocation }
