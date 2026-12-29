import fs from 'node:fs'
import path from 'node:path'
import { cacheDir } from './io.js'

const API = 'https://en.wikipedia.org/w/api.php'
const UA = 'wtf_wikipedia inline-block scripts (https://github.com/spencermountain/wtf_wikipedia)'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// every api response is cached on disk, so reruns are free
const cached = async (key, fn) => {
  fs.mkdirSync(cacheDir, { recursive: true })
  const file = path.join(cacheDir, key.replace(/[^\w.-]/g, '_').slice(0, 150) + '.json')
  if (fs.existsSync(file)) {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  }
  const res = await fn()
  fs.writeFileSync(file, JSON.stringify(res))
  return res
}

const request = async (url) => {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await sleep(250)
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } })
    if (res.status === 429 || res.status >= 500) {
      // back off: the api asks for a pause with Retry-After
      const wait = Number(res.headers.get('retry-after')) * 1000 || 2000 * Math.pow(2, attempt)
      // eslint-disable-next-line no-console
      console.error(`  ${res.status}, waiting ${wait / 1000}s`)
      await sleep(wait)
      continue
    }
    if (!res.ok) {
      throw new Error(`${res.status} ${url}`)
    }
    return res.json()
  }
  throw new Error(`gave up after 6 attempts: ${url}`)
}

const api = (params) => {
  const url = API + '?' + new URLSearchParams({ format: 'json', formatversion: '2', ...params })
  return cached('api_' + JSON.stringify(params), () => request(url))
}

// the wikitext of one page, or ''
const pageWikitext = async (title) => {
  const json = await api({ action: 'query', prop: 'revisions', titles: title, rvprop: 'content', rvslots: 'main' })
  return json.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content || ''
}

// articles that transclude a template
const embeddedIn = async (name, limit = 40) => {
  const json = await api({ action: 'query', list: 'embeddedin', eititle: 'Template:' + name, einamespace: '0', eilimit: String(limit) })
  return (json.query?.embeddedin || []).map((p) => p.title)
}

// render a snippet of wikitext as if it sat on the given page
const renderHtml = async (text, title) => {
  const json = await api({ action: 'parse', text, title, contentmodel: 'wikitext', prop: 'text', disablelimitreport: '1', disableeditsection: '1', wrapoutputclass: '' })
  return json.parse?.text || ''
}

export { api, pageWikitext, embeddedIn, renderHtml }
