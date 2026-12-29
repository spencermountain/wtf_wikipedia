// second baseline: action=parse html, stripped to text by ./htmlToText.js
// noisier than TextExtracts, so compare.js only uses it with --html
import { fetchHtml } from '../_lib/fetch.js'
import { cached } from '../_lib/cache.js'
import toText from './htmlToText.js'

const htmlBaseline = async (title, lang, slug, fresh) => {
  const html = await cached(lang, slug, 'html', fresh, () => fetchHtml(title, lang))
  return toText(html)
}

export default htmlBaseline
