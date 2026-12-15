// mirror the short descriptions enwiki's infobox modules generate when a page has no explicit one,
// like '1997 studio album by Radiohead' or 'City in Ontario, Canada'
const yearOf = (str) => (str || '').match(/\b(1[0-9]{3}|20[0-9]{2})\b/)?.[1] || ''

// '{year} {what} by {who}' - the year is required, the person is optional
const dated = (year, what, who) => {
  if (!year) {
    return ''
  }
  return who ? `${year} ${what} by ${who}` : `${year} ${what}`
}

const albumType = (type) => {
  if (!type) {
    return 'album'
  }
  return type.toLowerCase() === 'ep' ? 'EP' : `${type.toLowerCase()} album`
}

const rules = {
  album: (ib) => dated(yearOf(ib.getText('released')), albumType(ib.getText('type')), ib.getText('artist')),
  song: (ib) => dated(yearOf(ib.getText('released')), (ib.getText('type') || 'song').toLowerCase(), ib.getText('artist')),
  single: (ib) => dated(yearOf(ib.getText('released')), 'single', ib.getText('artist')),
  film: (ib) => dated(yearOf(ib.getText(['released', 'release_date'])), 'film', ib.getText('director')),
  'video game': (ib) => dated(yearOf(ib.getText(['released', 'release'])), 'video game', ''),
  book: (ib) => dated(yearOf(ib.getText(['pub_date', 'release_date', 'published'])), 'book', ib.getText('author')),
  settlement: (ib) => {
    const type = ib.getText('settlement_type')
    const region = [ib.getText('subdivision_name1'), ib.getText('subdivision_name')].filter(Boolean).join(', ')
    return type && region ? `${type} in ${region}` : ''
  },
}

const fromInfobox = function (doc) {
  const ib = doc.infobox()
  if (!ib) {
    return ''
  }
  const rule = rules[ib.type()]
  return rule ? rule(ib) : ''
}
export default fromInfobox
