// split plaintext into sections on '== Title ==' lines - both TextExtracts and
// doc.text({headings:'wikitext'}) emit this form, so sections pair up by title
const count = (str) => str.length - str.replace(/^=+/, '').length

// '== Title ==' → {title, depth}, or null
const parseHeading = (line) => {
  const str = line.trim()
  if (!str.startsWith('==') || !str.endsWith('==') || str.length < 5) {
    return null
  }
  const depth = Math.min(count(str), count([...str].reverse().join('')), 6)
  const title = str.slice(depth, str.length - depth).trim()
  return title ? { title, depth } : null
}

const splitSections = (text) => {
  const sections = [{ title: '', depth: 0, text: '' }]
  text.split('\n').forEach((line) => {
    const h = parseHeading(line)
    if (h) {
      sections.push({ ...h, text: '' })
      return
    }
    sections.at(-1).text += line + '\n'
  })
  return sections
}

// pair sections by title; a title on one side only pairs with null
const pairSections = (ours, theirs) => {
  const byTitle = new Map(theirs.map((s) => [s.title, s]))
  const seen = new Set()
  const pairs = ours.map((s) => {
    const other = byTitle.get(s.title) || null
    if (other) {
      seen.add(s.title)
    }
    return { title: s.title, depth: s.depth, ours: s, theirs: other }
  })
  theirs.filter((s) => !seen.has(s.title)).forEach((s) => {
    pairs.push({ title: s.title, depth: s.depth, ours: null, theirs: s })
  })
  return pairs
}

const wordCount = (text) => text.split(/\s+/).filter(Boolean).length

export { splitSections, pairSections, wordCount }
