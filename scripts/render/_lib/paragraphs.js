// split plaintext into normalized paragraphs, for order-insensitive comparison
const headingLine = /^=+ .* =+$/

const normalize = (line) => {
  return line
    .replace(/^\s*(?:[*\-•]|\d+[.)])\s*/, '') // list markers
    .replace(/\s+/g, ' ')
    .trim()
}

const paragraphs = (text) => {
  return text
    .split(/\n+/)
    .map(normalize)
    .filter((line) => line !== '' && !headingLine.test(line))
}

// paragraphs in a that do not appear anywhere in b
const onlyIn = (a, b) => {
  const have = new Set(paragraphs(b))
  return paragraphs(a).filter((line) => !have.has(line))
}

const wordCount = (text) => text.split(/\s+/).filter(Boolean).length

export { paragraphs, onlyIn, wordCount }
