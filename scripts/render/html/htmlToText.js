import * as cheerio from 'cheerio'

// page chrome that is not article prose
const chrome = [
  'style, script, table, figure',
  '.mw-editsection, .mw-references-wrap, .reference, .shortdescription',
  '#toc, .toc', // table of contents
  '.hatnote', // 'Main article:', 'For other uses, see…'
  '.refbegin', // bibliography / further-reading citation lists
  '.gallery, .gallerybox, .gallerytext, .thumb, .thumbcaption', // image captions outside <figure>
  '.side-box, .sistersitebox, .metadata', // sister-project and 'library resources' boxes
  '.navbox, .navbar, .sidebar, .portal-bar, .noprint', // navigation templates
  '.mw-empty-elt', // empty <p> left by the parser
  'div[style*="float"]', // floated image/caption layouts with no class
  '[style*="display:none"], [style*="display: none"]', // hidden tracking text
].join(', ')

// U+2029 paragraph separator: keeps paragraph boundaries distinct until the final newline conversion
const sep = '\u2029'

const toText = (html) => {
  const $ = cheerio.load(html)
  $(chrome).remove()
  $('#References').remove()
  // <br> inside a span is inline stacking (chem sub/superscripts), not a line break
  $('span br').remove()

  // Normalize source whitespace before adding structural line breaks.
  $('*')
    .contents()
    .each((_, node) => {
      if (node.type === 'text') {
        node.data = node.data.replace(/\s+/g, ' ')
      }
    })

  // headings become '== Title ==' lines, so sections align with the other baselines
  $('.mw-heading').each((_, el) => {
    const m = ($(el).attr('class') || '').match(/mw-heading(\d)/)
    const bar = '='.repeat(m ? Number(m[1]) : 2)
    const title = $(el).find('h1, h2, h3, h4, h5, h6').first().text().trim() || $(el).text().trim()
    $(el).replaceWith(title ? `${sep}${bar} ${title} ${bar}${sep}` : sep)
  })
  $('p').prepend(sep).append(sep)

  const lineBreaks =
    'div, br, li, ul, ol, h1, h2, h3, h4, h5, h6, section, article, header, footer, blockquote, pre, dl, dt, dd, hr'
  $(lineBreaks).prepend('\n').append('\n\n')

  let text = $('body')
    .text()
    .split(sep)
    .map((section) =>
      section
        .split('\n')
        .map((line) => line.replace(/[^\S\n]+/g, ' ').trim())
        .filter((line) => line !== '')
        .join('\n')
    )
    .filter(Boolean)
    .join('\n\n')

  return text
}
export default toText
