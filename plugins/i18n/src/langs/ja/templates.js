// lead-sentence templates on ja.wikipedia

// {{読み仮名|'''東京都'''|とうきょうと|Tokyo Metropolis}} → 東京都（とうきょうと、Tokyo Metropolis）
const reading = (tmpl, parse) => {
  const obj = parse(tmpl, ['text', 'reading', 'extra'])
  const inside = [obj.reading, obj.extra].filter((s) => s).join('、')
  let str = obj.text || ''
  if (inside) {
    str += `（${inside}）`
  }
  return { data: obj, replacement: str }
}

// {{lang-en-short|links=no|Tokyo Metropolis}} → Tokyo Metropolis ; the label is a tiny link, dropped
const short = (tmpl, parse) => {
  const obj = parse(tmpl, ['text'])
  return { data: null, replacement: obj.text || '' }
}
// {{lang-grc-Latn|grc|Athēnai}} → Athēnai — the romanized text is the last positional
const latn = (tmpl, parse) => {
  const list = parse(tmpl).list || []
  return { data: null, replacement: list[list.length - 1] || '' }
}

// {{Snamei|Salix}} → Salix, {{Snamei||Salix rorida}} → Salix rorida - a scientific name; the first param is only the link target
const sname = (tmpl, parse) => {
  const obj = parse(tmpl, ['link', 'text'])
  return { data: null, replacement: obj.text || obj.link || '' }
}

const templates = {
  '読み仮名': reading,
  '読み': reading,
  'sname': sname,
  'snamei': sname,
}
;['en', 'en-gb', 'en-us', 'en-jp', 'ang', 'fr', 'de', 'es', 'it', 'pt', 'nl', 'ru', 'zh', 'ko', 'la', 'el', 'grc', 'ar', 'he', 'sa', 'hi', 'tr', 'pl', 'sv'].forEach((code) => {
  templates[`lang-${code}-short`] = short
})
;['grc', 'el', 'ru', 'uk', 'bg', 'sr', 'zh', 'ja', 'ko', 'ar', 'fa', 'he', 'hi', 'sa', 'th', 'ka', 'hy'].forEach((code) => {
  templates[`lang-${code}-latn`] = latn
})

export default templates
