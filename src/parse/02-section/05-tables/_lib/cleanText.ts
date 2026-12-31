// encoded pipes are cell content, decoded before the styling is removed
const encodedPipe = /&#(?:0*124|x0*7[cC]);/

const startsWithLiteralPipe = function (wiki) {
  if (!wiki || !wiki.includes('&')) {
    return false
  }
  const encoded = wiki.search(encodedPipe)
  if (encoded === -1) {
    return false
  }
  // look for a styling separator before the encoded pipe, skipping links
  let depth = 0
  for (let i = 0; i < encoded; i++) {
    if (wiki.startsWith('[[', i)) {
      depth++
      i++
    } else if (depth > 0 && wiki.startsWith(']]', i)) {
      depth--
      i++
    } else if (depth === 0 && wiki[i] === '|') {
      return false
    }
  }
  return true
}

const cleanText = function (str, wiki = '') {
  //anything before a single-pipe is styling, so remove it
  const pipe = str.indexOf('|')
  const bracket = str.indexOf('[')
  if (pipe !== -1 && (bracket === -1 || pipe < bracket) && !startsWithLiteralPipe(wiki)) {
    str = str.replace(/^.*?\| ?/m, '') //class="unsortable"|title
  }
  str = str.replace(/style=['"].*?["']/, '')
  //'!' is used as a highlighed-column
  str = str.replace(/^!/, '')
  str = str.trim()

  return str
}

export default cleanText
