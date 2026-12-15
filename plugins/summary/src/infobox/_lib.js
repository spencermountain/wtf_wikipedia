import nlp from 'compromise'

const yearOf = (str) => (str || '').match(/\b(1[0-9]{3}|20[0-9]{2})\b/)?.[1] || ''

// first entry of a list-ish infobox value - 'Novelist, memoirist', 'Actor · singer', 'Producer/Director'
const first = (str) => (str || '').split(/[\n,/·;]|\band\b/)[0].trim()

// last entry - the country in 'Abingdon, Oxfordshire, England'
const last = (str) => (str || '').split(',').pop().trim()

// '(1950–2020)', '(born 1950)', '(2008–2013)', '(since 2008)'
const span = (from, to, alone = 'born') => {
  if (!from) {
    return ''
  }
  return to ? `(${from}–${to})` : `(${alone} ${from})`
}

const demonyms = {
  'united states': 'American',
  'united kingdom': 'British',
  england: 'English',
  scotland: 'Scottish',
  wales: 'Welsh',
  ireland: 'Irish',
  canada: 'Canadian',
  australia: 'Australian',
  france: 'French',
  germany: 'German',
  italy: 'Italian',
  spain: 'Spanish',
  netherlands: 'Dutch',
  sweden: 'Swedish',
  russia: 'Russian',
  japan: 'Japanese',
  china: 'Chinese',
  'south korea': 'South Korean',
  india: 'Indian',
  mexico: 'Mexican',
  brazil: 'Brazilian',
}
// 'United States' → 'American'; unknown countries are left out rather than guessed
const demonym = (country) => demonyms[first(country).toLowerCase()] || ''

// 'Restaurants' → 'restaurant'
const singular = (str) => nlp(str).nouns().toSingular().text().toLowerCase()

// join the parts that exist
const phrase = (...parts) => parts.filter(Boolean).join(' ')

export { yearOf, first, last, span, demonym, singular, phrase }
