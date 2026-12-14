import joinSentences from './_lib/joinSentences.js'
const defaults = {
  headers: true,
  images: true,
  tables: true,
  lists: true,
  paragraphs: true,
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
  this.parts().forEach((part) => {
    let str = ''
    if (part.kind === 'image' && options.images === true) {
      str = part.markdown()
    } else if (part.kind === 'table' && options.tables === true) {
      str = part.markdown(options)
    } else if (part.kind === 'list' && options.lists === true) {
      str = part.markdown(options)
    } else if (part.kind === 'paragraph' && options.paragraphs === true) {
      str = doParagraph(part, options)
    }
    if (!str) {
      return
    }
    if (prev !== null) {
      // a list straight after its paragraph sits one line below it
      md += prev === 'paragraph' && part.kind === 'list' ? '\n' : '\n\n'
    }
    md += str
    prev = part.kind
  })
  return md
}
export default doSection
