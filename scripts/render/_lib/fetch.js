// one mediawiki api call, shared by every fetcher
const agent = 'wtf_wikipedia render scripts (https://github.com/spencermountain/wtf_wikipedia)'

const api = async (lang, params) => {
  const url = new URL(`https://${lang}.wikipedia.org/w/api.php`)
  url.search = new URLSearchParams({ format: 'json', formatversion: '2', redirects: '1', origin: '*', ...params }).toString()
  // wikimedia rate-limits clients without a descriptive user-agent
  const response = await fetch(url, { headers: { 'Api-User-Agent': agent } })
  if (!response.ok) {
    throw new Error(`Wikipedia request failed: ${response.status}`)
  }
  const data = await response.json()
  if (data.error) {
    throw new Error(data.error.info)
  }
  return data
}

// plaintext baseline, via the TextExtracts api
const fetchText = async (title, lang) => {
  const data = await api(lang, { action: 'query', titles: title, prop: 'extracts', explaintext: '1' })
  const page = data.query.pages[0]
  if (page.missing) {
    throw new Error(`Page not found: ${title}`)
  }
  return page.extract
}

const fetchWiki = async (title, lang) => {
  const data = await api(lang, { action: 'parse', page: title, prop: 'wikitext' })
  return data.parse.wikitext
}

const fetchHtml = async (title, lang) => {
  const data = await api(lang, { action: 'parse', page: title, prop: 'text' })
  return data.parse.text
}

export { api, fetchText, fetchWiki, fetchHtml }
