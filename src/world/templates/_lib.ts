//simply num/denom * 100
const percentage = function (obj) {
  if (!obj.numerator && !obj.denominator) {
    return null
  }
  let perc = Number(obj.numerator) / Number(obj.denominator)
  perc *= 100
  let dec = Number(obj.decimals)
  if (isNaN(dec)) {
    dec = 1
  }
  return parseInt(String(perc), 10)
}

const toNumber = function (str = '') {
  if (typeof str === 'number') {
    return str
  }
  str = str.replace(/,/g, '')
  str = str.replace(/−/g, '-')
  let num = Number(str)
  if (isNaN(num)) {
    return str
  }
  return num
}

const getLang = function (name) {
  //grab the language-code from the template name - 'ipa-de'
  let lang = name.match(/ipac?-(.+)/)
  if (lang !== null) {
    return lang[1]
  }
  return null
}

const titlecase = (str) => {
  return str.charAt(0).toUpperCase() + str.substring(1)
}

const toOrdinal = function (i) {
  let j = i % 10
  let k = i % 100
  if (j === 1 && k !== 11) {
    return i + 'st'
  }
  if (j === 2 && k !== 12) {
    return i + 'nd'
  }
  if (j === 3 && k !== 13) {
    return i + 'rd'
  }
  return i + 'th'
}

const sisterProjects = {
  wikt: 'wiktionary',
  commons: 'commons',
  c: 'commons',
  commonscat: 'commonscat',
  n: 'wikinews',
  q: 'wikiquote',
  s: 'wikisource',
  a: 'wikiauthor',
  b: 'wikibooks',
  voy: 'wikivoyage',
  v: 'wikiversity',
  d: 'wikidata',
  species: 'wikispecies',
  m: 'meta',
  mw: 'mediawiki',
}

// wrap a name in a link, unless the argument was already written as one
const asLink = (name = '') => {
  const str = name.trim()
  if (str.startsWith('[[') && str.endsWith(']]')) {
    return str
  }
  return str ? `[[${str}]]` : ''
}

// list templates often hold wiki-list lines - {{ubl|{{tree list}}\n* a\n** b|c}} → ['a', 'b', 'c']
const splitItems = (arr: string[] = []) => {
  return arr
    .map((str) => str.split(/\n[ \t]*[*#:]+[ \t]*/))
    .flat()
    .map((s) => s.trim().replace(/^[*#:]+[ \t]*/, ''))
    .filter((s) => s)
}

// {{ship|HMS|Dreadnought|1906}} → [[HMS Dreadnought (1906)]], like Module:WPSHIPS utilities
// the format option picks the label: 1 id, 2 name, 3 name (id), 5 prefix id, 6 prefix name - and '-6' drops the link
const shipLink = (prefix = '', name = '', id = '', format = '') => {
  // the name is required
  if (!name) {
    return ''
  }
  const withId = (str: string) => (id ? `${str} (${id})` : str)
  const page = withId([prefix, name].filter(Boolean).join(' '))
  const labels = {
    '1': id,
    '2': name,
    '3': withId(name),
    '5': [prefix, id].filter(Boolean).join(' '),
    '6': [prefix, name].filter(Boolean).join(' '),
  }
  const key = format.replace(/^-/, '')
  const label = (Object.hasOwn(labels, key) && labels[key]) || page
  if (format.startsWith('-')) {
    return label
  }
  if (label === page) {
    return `[[${page}]]`
  }
  return `[[${page}|${label}]]`
}

export { splitItems, asLink, titlecase, sisterProjects, getLang, toOrdinal, percentage, toNumber, shipLink }
