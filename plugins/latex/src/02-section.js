const defaults = {
  headers: true,
  images: true,
  tables: true,
  lists: true,
  paragraphs: true
}
//map '==' depth to 'subsection', 'subsubsection', etc
const doSection = function (options) {
  options = { ...defaults, ...options }
  let out = ''
  let num = 1

  //make the header
  if (options.headers === true && this.title()) {
    num = 1 + this.depth()
    let vOpen = '\n'
    let vClose = '}'
    if (num === 1) {
      vOpen += '\\chapter{'
    } else if (num === 2) {
      vOpen += '\\section{'
    } else if (num === 3) {
      vOpen += '\\subsection{'
    } else if (num === 4) {
      vOpen += '\\subsubsection{'
    } else if (num === 5) {
      vOpen += '\\paragraph{'
      vClose = '} \\\\ \n'
    } else if (num === 6) {
      vOpen += '\\subparagraph{'
      vClose = '} \\\\ \n'
    } else {
      vOpen +=
        '\n% section with depth=' + num + ' undefined - use subparagraph instead\n\\subparagraph{'
      vClose = '} \\\\ \n'
    }
    out += vOpen + this.title() + vClose
    out += '\n'
  }

  // then every part, in page order
  const kinds = this.order()
  this.parts().forEach((part, i) => {
    const kind = kinds[i]
    if (kind === 'image' && options.images === true) {
      out += part.latex(options)
    } else if (kind === 'table' && options.tables === true) {
      out += part.latex(options)
    } else if (kind === 'list' && options.lists === true) {
      out += part.latex(options)
    } else if (kind === 'template' && options.templates !== false && part.text().trim()) {
      // a block template with text, like a quote
      out += '\n' + part.text().trim() + '\n\n'
    } else if (kind === 'paragraph' && options.paragraphs === true) {
      if (options.images === true) {
        out += part.images().map((img) => img.latex(options)).join('\n')
      }
      out += part.latex(options)
    }
  })
  out += '\n'

  //let title_tag = ' SECTION depth=' + num + ' - TITLE: ' + section.title + '\n';
  //wrap a section comment
  //out = '\n% BEGIN' + title_tag + out + '\n% END' + title_tag;
  return out
}
export default doSection
