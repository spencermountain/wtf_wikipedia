/* eslint-disable no-console */
import fetchHtml from './fetch-html.js'
import fetchWiki from './fetch-wiki.js'
import toText from './_htmlToText.js'
import splitScreen from 'splitscreen-diff'
import wtf from '../../src/index.ts'
import apiPlugin from '../../plugins/api/src/index.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

wtf.plugin(apiPlugin)
const dir = path.dirname(fileURLToPath(import.meta.url))

const renderText = async (page, lang, debug = false) => {
  const html = await fetchHtml(page, lang)
  const theirs = toText(html)
  const doc = await wtf.fetch(page, lang)
  const ours = doc.text()

  if (debug) {
    const wiki = await fetchWiki(page, lang)
    const loc = path.join(dir, './_output')
    fs.writeFileSync(loc + `/page-wiki.txt`, wiki)
    fs.writeFileSync(loc + `/page-html.html`, html)
    fs.writeFileSync(loc + `/page-render.txt`, theirs)
    fs.writeFileSync(loc + `/page-text.txt`, ours)
  }
  await splitScreen(theirs, ours)
  // return text2
}

const res = await renderText('Toronto Raptors', 'en', true)
console.log(res)
