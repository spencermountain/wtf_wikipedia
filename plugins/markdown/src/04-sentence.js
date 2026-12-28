import { formatSpans, linkSpans, wrapSpans } from './_lib/spans.js'

const defaults = {
  links: true,
  formatting: true,
}

// escape the characters markdown would otherwise read as markup
const escape = (str) => String(str).replace(/[\\*_`[\]]/g, '\\$&')

const bold = (str) => `**${str}**`
const italic = (str) => `*${str}*`
const toLink = (link) => {
  const href = (link.href() || '').replace(/ /g, '_')
  return (str) => `[${str}](${href})`
}

//create links, bold, italic in markdown
const toMarkdown = function (options) {
  options = { ...defaults, ...options }
  let spans = []
  // links come first, so a bolded link is bold inside its label
  if (options.links === true) {
    spans = spans.concat(linkSpans(this, toLink))
  }
  if (options.formatting === true) {
    spans = spans.concat(formatSpans(this.text(), this.bolds(), bold), formatSpans(this.text(), this.italics(), italic))
  }
  return wrapSpans(this.text(), spans, escape)
}
export default toMarkdown
