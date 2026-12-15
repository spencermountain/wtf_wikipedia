import { yearOf, first, last, span, demonym, singular, phrase } from './_lib.js'

// mirror the short descriptions enwiki's infobox modules generate when a page has no explicit one,
// like '1997 studio album by Radiohead' or 'City in Ontario, Canada'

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

// 'American novelist (born 1969)' - the occupation, plus a nationality or dates so it is not one bare word
const person = (ib, type) => {
  const job = first(ib.getText('occupation')).toLowerCase() || (type === 'person' ? '' : type)
  const who = first(ib.getText('nationality'))
  const when = span(yearOf(ib.getText('birth_date')), yearOf(ib.getText('death_date')))
  if (!job || (!who && !when)) {
    return ''
  }
  return phrase(who, job, when)
}

const kingdoms = { plantae: 'plant', animalia: 'animal', fungi: 'fungus', bacteria: 'bacterium' }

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
  // 'American crime drama television series (2008–2013)'
  television: (ib) => {
    const genre = first(ib.getText('genre')).toLowerCase()
    const who = demonym(ib.getText('country'))
    if (!genre && !who) {
      return ''
    }
    const when = span(yearOf(ib.getText('first_aired')), yearOf(ib.getText('last_aired')), 'since')
    return phrase(who, genre, 'television series', when)
  },
  // 'English art rock band'
  'musical artist': (ib) => {
    const genre = first(ib.getText('genre')).toLowerCase()
    const kind = { group_or_band: 'band', solo_singer: 'singer' }[ib.getText('background')]
    if (!genre || !kind) {
      return ''
    }
    return phrase(demonym(last(ib.getText('origin'))), genre, kind)
  },
  // 'Mexican restaurant company'
  company: (ib) => {
    const industry = first(ib.getText('industry'))
    if (!industry) {
      return ''
    }
    return phrase(demonym(ib.getText(['hq_location_country', 'location_country'])), singular(industry), 'company')
  },
  // 'Species in the genus Salix'
  speciesbox: (ib) => {
    const genus = ib.getText('genus') || first(ib.getText('taxon')).split(' ')[0]
    return genus ? `Species in the genus ${genus}` : ''
  },
  // 'Species of plant', 'Genus of plants' - from a manual taxobox's kingdom
  taxobox: (ib) => {
    const kingdom = kingdoms[(ib.getText('regnum') || '').toLowerCase()]
    if (!kingdom) {
      return ''
    }
    if (ib.getText(['binomial', 'species'])) {
      return `Species of ${kingdom}`
    }
    return ib.getText('genus') ? `Genus of ${kingdom}s` : ''
  },
}
// infobox person variants: a missing occupation falls back to the infobox's own name
;['person', 'writer', 'scientist', 'philosopher', 'academic', 'artist'].forEach((type) => {
  rules[type] = (ib) => person(ib, type)
})

const fromInfobox = function (doc) {
  const ib = doc.infobox()
  if (!ib) {
    return ''
  }
  const rule = rules[ib.type()]
  return rule ? rule(ib) : ''
}
export default fromInfobox
