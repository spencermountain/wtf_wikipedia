// plaintext of an article, via the TextExtracts api
const fetchText = async (title, lang = 'en') => {
  const url = new URL(`https://${lang}.wikipedia.org/w/api.php`)
  url.search = new URLSearchParams({
    action: 'query',
    titles: title,
    prop: 'extracts',
    explaintext: '1',
    redirects: '1',
    format: 'json',
    formatversion: '2',
    origin: '*',
  }).toString()

  // wikimedia rate-limits clients without a descriptive user-agent
  const response = await fetch(url, { headers: { 'Api-User-Agent': 'wtf_wikipedia render scripts (https://github.com/spencermountain/wtf_wikipedia)' } })
  if (!response.ok) {
    throw new Error(`Wikipedia request failed: ${response.status}`)
  }
  const data = await response.json()
  if (data.error) {
    throw new Error(data.error.info)
  }
  const page = data.query.pages[0]
  if (page.missing) {
    throw new Error(`Page not found: ${title}`)
  }
  return page.extract
}

export default fetchText

// fetchText('Toronto Hans').then((text) => {
//   console.log(text)
// })
