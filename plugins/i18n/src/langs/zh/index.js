import aliases from './aliases.js'
import citations from './citations.js'
import bd from './bd.js'

const infoboxes = ['分类框']

export default {
  lang: 'zh',
  enLang: 'chinese',
  category: ['cat', '分类', '分類'],
  redirect: ['重定向', '重新導向'],
  stub: [],
  infobox: [],
  image: ['图像', '图片', '圖像', '圖片', '文件', '档案', '檔案'],
  reference: [],
  disambig: ['消歧义'],
  disambigTitle: ['消歧義'],
  aliases,
  infoboxes,
  templates: citations,
  // too short to claim globally — applied only when a document's lang is 'zh'
  gated: {
    bd,
  },
}
