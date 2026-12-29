import joinSentences from './_lib/joinSentences.js'
const defaults = {
  headers: true,
  images: true,
  tables: true,
  lists: true,
  paragraphs: true,
  templates: true,
}

const doParagraph = (p, options) => {
  const parts = []
  if (options.images === true) {
    parts.push(p.images().map((img) => img.markdown()).join('\n'))
  }
  parts.push(joinSentences(p.sentences(), (s) => s.markdown(options)))
  return parts.filter((str) => str).join('\n')
}

const doSection = function (options) {
  options = { ...defaults, ...options }
  let md = ''

  //make the header
  if (options.headers === true && this.title()) {
    let header = '##'
    for (let i = 0; i < this.depth(); i += 1) {
      header += '#'
    }
    md += header + ' ' + this.title() + '\n'
  }
  // then every part, in page order
  let prev = null
  const kinds = this.order()
  this.parts().forEach((part, i) => {
    const kind = kinds[i]
    let str = ''
    if (kind === 'image' && options.images === true) {
      str = part.markdown()
    } else if (kind === 'table' && options.tables === true) {
      str = part.markdown(options)
    } else if (kind === 'list' && options.lists === true) {
      str = part.markdown(options)
    } else if (kind === 'paragraph' && options.paragraphs === true) {
      str = doParagraph(part, options)
    } else if (kind === 'template' && options.templates === true) {
      // a block template with text, like a quote
      str = part.text().trim()
    }
    if (!str) {
      return
    }
    if (prev !== null) {
      // a list straight after its paragraph sits one line below it
      md += prev === 'paragraph' && kind === 'list' ? '\n' : '\n\n'
    }
    md += str
    prev = kind
  })
  return md
}
export default doSection
