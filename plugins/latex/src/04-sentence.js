import { formatSpans, linkSpans, wrapSpans } from './_lib/spans.js'

const defaults = {
  links: true,
  formatting: true,
}

const bold = (str) => `\\textbf{${str}}`
const italic = (str) => `\\textit{${str}}`
const toLink = (link) => {
  const href = (link.href() || '').replace(/ /g, '_')
  return (str) => `\\href{${href}}{${str}}`
}

// create links, bold, italic in latex
const toLatex = function (options) {
  options = { ...defaults, ...options }
  let spans = []
  // links come first, so a bolded link is bold inside its label
  if (options.links === true) {
    spans = spans.concat(linkSpans(this, toLink))
  }
  if (options.formatting === true) {
    spans = spans.concat(formatSpans(this.text(), this.bolds(), bold), formatSpans(this.text(), this.italics(), italic))
  }
  return wrapSpans(this.text(), spans)
}
export default toLatex
