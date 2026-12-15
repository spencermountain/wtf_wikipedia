// split plaintext into normalized paragraphs, for order-insensitive comparison
const headingLine = /^=+ .* =+$|^#{1,6} /

const normalize = (line) => {
  return line
    .replace(/^\s*(?:[*\-•]|\d+[.)])\s*/, '') // list markers
    .replace(/\s+/g, ' ')
    .trim()
}

// ignore: exact lines to leave out, such as bare 'Title:' headings
const paragraphs = (text, ignore = new Set()) => {
  return text
    .split(/\n+/)
    .map(normalize)
    .filter((line) => line !== '' && !headingLine.test(line) && !ignore.has(line))
}

// paragraphs in a that do not appear anywhere in b
const onlyIn = (a, b, ignore) => {
  const have = new Set(paragraphs(b, ignore))
  return paragraphs(a, ignore).filter((line) => !have.has(line))
}

const wordCount = (text) => text.split(/\s+/).filter(Boolean).length

export { paragraphs, onlyIn, wordCount }
