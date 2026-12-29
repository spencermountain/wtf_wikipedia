import defaultParse from '../../../parse/templates/parse/toJSON/text.ts'
import { shipLink } from '../_lib.ts'
let templates = {}
// these templates all have a predictable pattern
// {{HSC|Ship Name|ID|format}} -> [[HSC Name (id)]], like {{ship}}
let arr = [
  // ships
  'mv',
  'm/v',
  'gts',
  'hsc',
  'ms',
  'm/s',
  'my',
  'm/y',
  'ps',
  'rms',
  'rv',
  'r/v',
  'sb',
  'ss',
  's/s',
  'sv',
  's/v',
  'sy',
  's/y',
  'tss',
  'ans',
  'hmas',
  'hmbs',
  'bns',
  'hmcs',
  'ccgs',
  'arc',
  'hdms',
  'bae',
  'ens',
  'eml',
  'rfns',
  'fns',
  'hs',
  'sms',
  'smu',
  'gs',
  'icgv',
  'ins',
  'kri',
  'lé',
  'jsub',
  'jds',
  'js',
  'hnlms',
  'hmnzs',
  'nns',
  'hnoms',
  'hmpngs',
  'bap',
  'rps',
  'brp',
  'orp',
  'nrp',
  'nms',
  'rss',
  'sas',
  'hmsas',
  'roks',
  'hswms',
  'htms',
  'tcg',
  'hms',
  'hmt',
  'rfaux',
  'usat',
  'uscgc',
  'usns',
  'usrc',
  'usav',
]

arr.forEach((word) => {
  templates[word] = (tmpl, parse = defaultParse) => {
    let { name, id, format } = parse(tmpl, ['name', 'id', 'format'])
    return { data: null, replacement: shipLink(word.toUpperCase(), name, id, format) }
  }
})

// names are case-sensitive after the first letter: {{HS|Averof}} is a Greek ship, but {{hs|1}} is a hidden sort key
const hellenicShip = templates['hs']
templates['hs'] = (tmpl, parse = defaultParse) => {
  if (/^\{\{\s*HS\b/.test(tmpl)) {
    return hellenicShip(tmpl, parse)
  }
  return { data: null, replacement: '' }
}

let links = ['no redirect', 'tl-r', 'template link no redirect', 'redirect?', 'auto link', 'bl']
links.forEach((word) => {
  templates[word] = (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['page', 'text'])
    if (data.text && data.text !== data.page) {
      return { data: null, replacement: `[[${data.page}|${data.text}]]` }
    }
    return { data: null, replacement: `[[${data.page}]]` }
  }
})
export default templates
