// https://ko.wikipedia.org/wiki/틀:Llang — a foreign-language term with its korean label
//   {{llang|de|Albert Einstein}} → 독일어: Albert Einstein
const names = {
  en: '영어',
  de: '독일어',
  fr: '프랑스어',
  es: '스페인어',
  it: '이탈리아어',
  pt: '포르투갈어',
  nl: '네덜란드어',
  ru: '러시아어',
  uk: '우크라이나어',
  pl: '폴란드어',
  cs: '체코어',
  sv: '스웨덴어',
  da: '덴마크어',
  no: '노르웨이어',
  fi: '핀란드어',
  hu: '헝가리어',
  ro: '루마니아어',
  el: '그리스어',
  grc: '고대 그리스어',
  la: '라틴어',
  tr: '튀르키예어',
  ar: '아랍어',
  fa: '페르시아어',
  he: '히브리어',
  hi: '힌디어',
  sa: '산스크리트어',
  th: '태국어',
  vi: '베트남어',
  id: '인도네시아어',
  ms: '말레이어',
  ja: '일본어',
  zh: '중국어',
  'zh-hans': '중국어 간체',
  'zh-hant': '중국어 정체',
  ko: '한국어',
  mn: '몽골어',
}

const llang = (tmpl, parse) => {
  const obj = parse(tmpl, ['code', 'text', 'translit'])
  const code = (obj.code || '').toLowerCase()
  const label = names[code] || names[code.split('-')[0]]
  let str = obj.text || ''
  if (label) {
    str = `${label}: ${str}`
  }
  if (obj.translit) {
    str += `, ${obj.translit}`
  }
  const data = { lang: obj.code, text: obj.text || '' }
  if (obj.translit) {
    data.translit = obj.translit
  }
  return { data, replacement: str }
}
llang.kind = 'langx'

export default llang
