import aliases from './aliases.js'
import citations from './citations.js'
import templates from './templates.js'

const infoboxes = ['生物分類表']

export default {
  lang: 'ja',
  enLang: 'japanese',
  category: ['カテゴリ'],
  redirect: ['リダイレクト', '転送', '＃リダイレクト', '＃転送'],
  stub: [],
  infobox: [],
  image: ['ファイル', '画像'],
  reference: ['脚注'],
  disambig: ['aimai', '曖昧さ回避'],
  disambigTitle: ['曖昧さ回避'],
  aliases,
  infoboxes,
  templates: { ...citations, ...templates },
}
