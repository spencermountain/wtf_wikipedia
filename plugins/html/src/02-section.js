import joinSentences from './_lib/joinSentences.js'
const escape = (str) =>
  String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const defaults = {
  headers: true,
  images: true,
  tables: true,
  lists: true,
  paragraphs: true,
  templates: true,
}

const doParagraph = (p, options) => {
  let html = ''
  if (options.images === true) {
    html += p.images().map((image) => image.html(options)).join('\n')
  }
  if (p.sentences().length > 0) {
    html += '    <p class="paragraph">\n'
    html += '      ' + joinSentences(p.sentences(), (s) => s.html(options))
    html += '\n    </p>\n'
  }
  return html
}

const doSection = function (options) {
  options = { ...defaults, ...options }
  let html = ''
  //make the header
  if (options.headers === true && this.title()) {
    // '== title ==' is an h2, like wikipedia
    const num = 2 + this.depth()
    html += '  <h' + num + '>' + escape(this.title()) + '</h' + num + '>'
    html += '\n'
  }
  // then every part, in page order
  html += '  <div class="text">\n'
  const kinds = this.order()
  this.parts().forEach((part, i) => {
    const kind = kinds[i]
    if (kind === 'image' && options.images === true) {
      html += part.html(options) + '\n'
    } else if (kind === 'table' && options.tables === true) {
      html += part.html(options) + '\n'
    } else if (kind === 'list' && options.lists === true) {
      html += part.html(options) + '\n'
    } else if (kind === 'paragraph') {
      if (options.paragraphs === true) {
        html += doParagraph(part, options)
      } else if (options.sentences === true && part.sentences().length > 0) {
        // flat mode - sentences without paragraph wrappers, in page order
        html += '      ' + joinSentences(part.sentences(), (s) => s.html(options)) + '\n'
      }
    } else if (kind === 'template' && options.templates === true && part.text().trim()) {
      // a block template with text, like a quote
      html += '    <p class="template">' + escape(part.text().trim()) + '</p>\n'
    }
  })
  html += '  </div>\n'
  return '<div class="section">\n' + html + '</div>\n'
}

export default doSection
