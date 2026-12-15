import aliases from './aliases.js'
import citations from './citations.js'
import llang from './llang.js'

const infoboxes = ['새 정보', '생물 분류']

export default {
  lang: 'ko',
  enLang: 'korean',
  category: ['분류'],
  redirect: ['넘겨주기'],
  stub: ['토막글'],
  infobox: ['정보상자'],
  image: ['그림', '파일'],
  reference: [],
  disambig: ['동음이의'],
  disambigTitle: ['동음이의'],
  aliases,
  infoboxes,
  templates: { ...citations, llang },
}
