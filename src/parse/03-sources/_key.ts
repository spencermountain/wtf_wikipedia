// a pointer like {{sfn|Smith|2001}} targets the anchor CITEREFSmith2001, which a full citation builds from its
// surnames and year. both sides build the same key here - lowercased, without spaces, so that a match is lenient
const normalize = (str: string) => str.toLowerCase().replace(/^citeref/, '').replace(/[\s_]+/g, '')
// 'Doe, J' and 'John Doe' both name Doe
const surname = (str: string) => (str.includes(',') ? str.split(',')[0] : str.trim().split(' ').pop() || '')
const yearOf = (str: string) => (str.match(/[0-9]{4}[a-z]?/) || [''])[0]

const text = (data, key: string) => data?.[key]?.text || ''
// the first of these fields that is set
const first = (data, keys: string[]) => keys.map((k) => text(data, k)).find((s) => s) || ''

// a citation's authors, by their fields - or its editors, with none
const names = (data) => {
  const found = []
  for (let i = 1; i <= 4; i += 1) {
    const n = String(i)
    const own = i === 1 ? ['last', 'surname', 'author', 'last1', 'surname1', 'author1'] : ['last' + n, 'surname' + n, 'author' + n]
    const name = first(data, own)
    if (!name) {
      break
    }
    found.push(surname(name))
  }
  if (found.length > 0) {
    return found
  }
  for (let i = 1; i <= 4; i += 1) {
    const n = String(i)
    const own = i === 1 ? ['editor-last', 'editor-surname', 'editor', 'editor1-last', 'editor-last1'] : ['editor' + n + '-last', 'editor-last' + n]
    const name = first(data, own)
    if (!name) {
      break
    }
    found.push(surname(name))
  }
  return found
}

// the anchors a full citation answers to: the one from its names and year, and any its ref= field gives
const citationKeys = (data): string[] => {
  const keys = []
  const year = text(data, 'year') || yearOf(text(data, 'date')) || yearOf(text(data, 'publication-date'))
  const who = names(data)
  if (who.length > 0) {
    keys.push(normalize(who.join('') + year))
  }
  const ref = text(data, 'ref')
  if (ref && ref !== 'harv' && ref !== 'none') {
    keys.push(normalize(ref))
  }
  return keys
}

// the anchors a pointer names: {{sfn|Smith|Jones|2001}} one, {{sfnm|1a1=Smith|1y=2001|2a1=Jones|2y=1999}} several
const pointerKeys = (data): string[] => {
  const keys = []
  const who = ['author', 'author2', 'author3', 'author4'].map((k) => text(data, k)).filter((s) => s)
  if (who.length > 0) {
    keys.push(normalize(who.join('') + text(data, 'year')))
  }
  for (let i = 1; text(data, i + 'a1'); i += 1) {
    const group = [1, 2, 3, 4].map((j) => text(data, i + 'a' + j)).filter((s) => s)
    keys.push(normalize(group.join('') + text(data, i + 'y')))
  }
  return keys
}

export { citationKeys, pointerKeys }
