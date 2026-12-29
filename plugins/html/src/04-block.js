import { formatSpans, linkSpans, wrapSpans } from './_lib/spans.js'

const defaults = {
  links: true,
  formatting: true,
}
const escape = (str) =>
  String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const bold = (str) => `<b>${str}</b>`
const italic = (str) => `<i>${str}</i>`

// create links, bold, italic in html
const doSentence = function (options) {
  options = { ...defaults, ...options }
  let spans = []
  // bold/italic come first, so a bolded link wraps the whole <a>
  if (options.formatting === true) {
    spans = spans.concat(formatSpans(this.text(), this.bolds(), bold), formatSpans(this.text(), this.italics(), italic))
  }
  if (options.links === true) {
    spans = spans.concat(linkSpans(this, (link) => () => link.html()))
  }
  return '<span class="sentence">' + wrapSpans(this.text(), spans, escape) + '</span>'
}
export default doSentence
