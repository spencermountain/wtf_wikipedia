// the url patterns for external-link templates. See ./external-links.ts
export type Args = Record<string, string>
export interface Entry {
  order: string[] // positional argument names, kept as the data keys
  url: (d: Args, title?: string) => string | null
  label?: (d: Args, title: string) => string // defaults to name/title, then the page title, then the id
  site?: string // appended as ' at Site'
  prefix?: string // prepended before the link, like 'Media related to'
  joiner?: string // 'at' or 'on'
}

const enc = (str = '') => encodeURIComponent(str).replace(/%2F/g, '/').replace(/%3A/g, ':')
const first = (str = '') => str.charAt(0).toLowerCase()
// 'http://www.example.com/' → 'www.example.com'
const displayUrl = (url = '') => url.replace(/^[a-z]+:\/\//i, '').replace(/\/$/, '')
const withScheme = (url = '') => (/^[a-z]+:\/\//i.test(url) ? url : `https://${url}`)
const underscore = (str = '') => enc(str.replace(/ /g, '_'))

const idTitle = ['id', 'title', 'description', 'section']
const idName = ['id', 'name']
const idLabel = (prefix: string) => (d: Args) => `${prefix}${d.id}`
// author pages: 'Works by Aristotle' - an empty name means no link
const worksBy = (d: Args, title: string) => {
  const name = d.name || d.cname || d.dname || d.title || title
  return name ? `Works by ${name}` : ''
}

const entries: Record<string, Entry> = {
  // --- identifiers ---
  doi: { order: ['id'], url: (d) => `https://doi.org/${enc(d.id)}`, label: idLabel('doi:') },
  issn: { order: ['id'], url: (d) => `https://www.worldcat.org/issn/${enc(d.id)}`, label: idLabel('ISSN ') },
  oclc: { order: ['id'], url: (d) => `https://www.worldcat.org/oclc/${enc(d.id)}`, label: idLabel('OCLC ') },
  pmid: { order: ['id'], url: (d) => `https://pubmed.ncbi.nlm.nih.gov/${enc(d.id)}`, label: idLabel('PMID ') },
  pmc: { order: ['id'], url: (d) => `https://www.ncbi.nlm.nih.gov/pmc/articles/PMC${enc(d.id)}`, label: idLabel('PMC ') },
  arxiv: { order: ['id'], url: (d) => `https://arxiv.org/abs/${enc(d.id)}`, label: idLabel('arXiv:') },
  bibcode: { order: ['id'], url: (d) => `https://ui.adsabs.harvard.edu/abs/${enc(d.id)}`, label: idLabel('Bibcode:') },
  jstor: { order: ['id'], url: (d) => `https://www.jstor.org/stable/${enc(d.id)}`, label: idLabel('JSTOR ') },
  lccn: { order: ['id'], url: (d) => `https://lccn.loc.gov/${enc(d.id)}`, label: idLabel('LCCN ') },
  mr: { order: ['id'], url: (d) => `https://mathscinet.ams.org/mathscinet-getitem?mr=${enc(d.id)}`, label: idLabel('MR ') },
  zbl: { order: ['id'], url: (d) => `https://zbmath.org/?format=complete&q=an:${enc(d.id)}`, label: idLabel('Zbl ') },
  hdl: { order: ['id'], url: (d) => `https://hdl.handle.net/${enc(d.id)}`, label: idLabel('hdl:') },
  ssrn: { order: ['id'], url: (d) => `https://ssrn.com/abstract=${enc(d.id)}`, label: idLabel('SSRN ') },
  s2cid: { order: ['id'], url: (d) => `https://api.semanticscholar.org/CorpusID:${enc(d.id)}`, label: idLabel('S2CID ') },
  asin: { order: ['id'], url: (d) => `https://www.amazon.com/dp/${enc(d.id)}`, label: idLabel('ASIN ') },
  ol: { order: ['id'], url: (d) => `https://openlibrary.org/books/OL${enc(d.id)}`, label: idLabel('OL ') },
  rfc: { order: ['id'], url: (d) => `https://www.rfc-editor.org/rfc/rfc${enc(d.id)}`, label: idLabel('RFC ') },
  'us patent': {
    order: ['id'],
    url: (d) => `https://patents.google.com/patent/US${enc((d.id || '').replace(/,/g, ''))}`,
    label: idLabel('U.S. patent '),
  },
  oeis: { order: ['id'], url: (d) => `https://oeis.org/${enc(d.id)}`, label: idLabel('OEIS ') },
  'oeis link': { order: ['id'], url: (d) => `https://oeis.org/${enc(d.id)}`, label: (d) => d.id },
  'wikidata entity link': { order: ['id'], url: (d) => `https://www.wikidata.org/wiki/${enc(d.id)}`, label: (d) => d.id },

  // --- film & tv ---
  'imdb title': {
    order: idTitle,
    url: (d) => `https://www.imdb.com/title/tt${enc(d.id)}/`,
    // {{IMDb title|0031981|The Story|(1939)}} → The Story (1939)
    label: (d, title) => [d.title || title, d.description].filter((s) => s).join(' '),
    site: 'IMDb',
  },
  'rotten tomatoes': {
    order: ['id', 'title'],
    url: (d) => `https://www.rottentomatoes.com/${d.type === 'tv' ? 'tv' : 'm'}/${enc(d.id)}`,
    site: 'Rotten Tomatoes',
  },
  'metacritic film': { order: ['id', 'title'], url: (d) => `https://www.metacritic.com/movie/${enc(d.id)}`, site: 'Metacritic' },
  'mojo title': { order: ['id', 'title'], url: (d) => `https://www.boxofficemojo.com/title/${enc(d.id)}/`, site: 'Box Office Mojo' },
  allgame: { order: idTitle, url: () => null, site: 'AllGame' },

  // --- music ---
  'musicbrainz artist': { order: idTitle, url: (d) => `https://musicbrainz.org/artist/${enc(d.id || d.mbid)}`, site: 'MusicBrainz' },
  'musicbrainz label': { order: idTitle, url: (d) => `https://musicbrainz.org/label/${enc(d.id || d.mbid)}`, site: 'MusicBrainz' },
  'musicbrainz recording': { order: idTitle, url: (d) => `https://musicbrainz.org/recording/${enc(d.id || d.mbid)}`, site: 'MusicBrainz' },
  'musicbrainz release': { order: idTitle, url: (d) => `https://musicbrainz.org/release/${enc(d.id || d.mbid)}`, site: 'MusicBrainz' },
  'musicbrainz work': { order: idTitle, url: (d) => `https://musicbrainz.org/work/${enc(d.id || d.mbid)}`, site: 'MusicBrainz' },
  allmusic: {
    order: ['id', 'label'],
    url: (d) => `https://www.allmusic.com/${enc(d.class || 'artist')}/${enc(d.id)}`,
    label: (d, title) => d.label || d.title || title || d.id,
    site: 'AllMusic',
  },

  // --- books & reference ---
  'librivox author': { order: ['id', 'title'], url: (d) => `https://librivox.org/author/${enc(d.id)}`, label: worksBy, site: 'LibriVox' },
  gutenberg: {
    order: ['no', 'name'],
    url: (d) => (d.no ? `https://www.gutenberg.org/ebooks/${enc(d.no)}` : null),
    label: (d, title) => d.name || title || d.no || '',
    site: 'Project Gutenberg',
  },
  'gutenberg author': {
    order: idName,
    // a number is an author id, a name goes to the search page
    url: (d) => (/^\d+$/.test(d.id) ? `https://www.gutenberg.org/ebooks/author/${enc(d.id)}` : `https://www.gutenberg.org/author/${enc(d.id)}`),
    label: worksBy,
    site: 'Project Gutenberg',
  },
  'ol author': { order: ['id', 'cname'], url: (d) => `https://openlibrary.org/authors/${enc(d.id)}`, label: worksBy, site: 'Open Library' },
  'bhl author': {
    order: ['id', 'cname'],
    url: (d) => `https://www.biodiversitylibrary.org/creator/${enc(d.id)}`,
    label: worksBy,
    site: 'the Biodiversity Heritage Library',
  },
  // {{FadedPage|id|name|author=yes}} - Project Gutenberg Canada
  fadedpage: {
    order: idName,
    url: (d) => (/^y/i.test(d.author || '') ? `https://fadedpage.com/csearch.php?author=${enc(d.id)}` : `https://fadedpage.com/showbook.php?pid=${enc(d.id)}`),
    label: (d, title) => (/^y/i.test(d.author || '') ? worksBy(d, title) : d.name || title || ''),
    site: 'Faded Page (Canada)',
  },
  'npg name': { order: idName, url: (d) => `https://www.npg.org.uk/collections/search/person.php?LinkID=mp${enc(d.id)}`, prefix: 'Portraits of', site: 'the National Portrait Gallery, London' },
  'art uk bio': { order: idName, url: (d) => `https://artuk.org/discover/artworks/search/actor:${enc(d.id)}`, prefix: 'Artworks by or after', site: 'the Art UK site' },
  proteopedia: { order: ['id'], url: (d) => `https://www.proteopedia.org/wiki/index.php/${enc(d.id)}`, label: (d) => d.id || '', prefix: 'Proteopedia' },
  // {{Internet Archive author}} searches by the page title; |id= is a direct item
  'internet archive author': {
    order: [],
    url: (d, title) => {
      const name = d.sname || d.dname || title
      if (d.id) {
        return `https://archive.org/details/${enc(d.id)}`
      }
      return name ? `https://archive.org/search.php?query=creator%3A%22${enc(name)}%22` : null
    },
    label: (d, title) => (d.dname || title ? `Works by or about ${d.dname || title}` : ''),
    site: 'the Internet Archive',
  },
  // {{StandardEbooks|Standard Ebooks URL=https://standardebooks.org/ebooks/aristotle}} - an author, book or collection url
  standardebooks: {
    order: [],
    url: (d) => d['standard ebooks url'] || d.url || null,
    label: (d, title) => {
      const name = d['display name'] || d.name || title
      const url = d['standard ebooks url'] || d.url || ''
      if (!name) {
        return ''
      }
      if (/\/collections\//.test(url)) {
        return `A collection of ${name}`
      }
      return /\/ebooks\/[^/]+\/[^/]+/.test(url) ? name : `Works by ${name} in eBook form`
    },
    site: 'Standard Ebooks',
  },
  // {{PhilPapers|category|aristotle}} / {{InPho|thinker|2553}}
  philpapers: {
    order: ['type', 'id', 'name'],
    url: (d) => `https://philpapers.org/${{ journal: 'pub', category: 'browse', search: 's' }[d.type] || d.type}/${enc(d.id)}`,
    label: (d, title) => d.name || title,
    site: 'PhilPapers',
  },
  inpho: {
    order: ['type', 'id', 'name'],
    url: (d) => `https://www.inphoproject.org/${enc(d.type)}/${enc(d.id)}`,
    label: (d, title) => d.name || title,
    site: 'the Indiana Philosophy Ontology Project',
  },
  britannica: { order: ['id', 'title'], url: (d) => `https://www.britannica.com/${d.id || ''}`, site: 'Encyclopædia Britannica' },
  dmoz: {
    order: idTitle,
    url: (d) => `https://curlie.org/${d.id || ''}`,
    // 'Society/Politics/Anarchism/' → 'Anarchism'
    label: (d, title) => d.title || title || (d.id || '').replace(/\/$/, '').split('/').pop() || '',
    site: 'Curlie',
  },
  mathworld: { order: ['id', 'title'], url: (d) => `https://mathworld.wolfram.com/${enc(d.id || d.urlname)}.html`, site: 'MathWorld' },
  springereom: { order: ['id', 'title'], url: (d) => `https://encyclopediaofmath.org/wiki/${enc(d.id)}`, site: 'the Encyclopedia of Mathematics' },
  mactutor: {
    order: ['id', 'title'],
    url: (d) => `https://mathshistory.st-andrews.ac.uk/Biographies/${enc(d.id)}/`,
    site: 'the MacTutor History of Mathematics Archive',
  },
  planetmath: { order: ['urlname', 'title'], url: (d) => `https://planetmath.org/${enc(d.urlname)}`, site: 'PlanetMath' },

  // --- people ---
  'find a grave': {
    order: ['id', 'name', 'work', 'last', 'first', 'date', 'accessdate'],
    url: (d) => `https://www.findagrave.com/memorial/${enc(d.id)}`,
    site: 'Find a Grave',
  },
  congbio: {
    order: ['id', 'name', 'date'],
    url: (d) => `https://bioguide.congress.gov/search/bio/${enc(d.id)}`,
    site: 'the Biographical Directory of the United States Congress',
  },
  playmate: { order: idName, url: () => null },

  // --- social ---
  youtube: {
    order: idTitle,
    url: (d) => {
      // with a user or channel, the first positional argument is the title, not an id
      if (d.u || d.user) {
        return `https://www.youtube.com/user/${enc(d.u || d.user)}`
      }
      if (d.c || d.channel) {
        return `https://www.youtube.com/channel/${enc(d.c || d.channel)}`
      }
      if (d.id) {
        return `https://www.youtube.com/watch?v=${enc(d.id)}`
      }
      return null
    },
    label: (d, title) => {
      if (d.u || d.user || d.c || d.channel) {
        return d.title || d.name || d.id || title || ''
      }
      return d.title || d.name || title || d.id || ''
    },
    site: 'YouTube',
    joiner: 'on',
  },

  // --- sports ---
  'fifa player': { order: idName, url: () => null, site: 'FIFA' },
  'baseball-reference': {
    order: idName,
    url: (d) => `https://www.baseball-reference.com/players/${first(d.id)}/${enc(d.id)}.shtml`,
    site: 'Baseball-Reference.com',
  },
  'basketball-reference': {
    order: idName,
    url: (d) => `https://www.basketball-reference.com/players/${first(d.id)}/${enc(d.id)}.html`,
    site: 'Basketball-Reference.com',
  },
  'pro-football-reference': {
    order: idName,
    url: (d) => `https://www.pro-football-reference.com/players/${first(d.id).toUpperCase()}/${enc(d.id)}.htm`,
    site: 'Pro-Football-Reference.com',
  },
  'hockey-reference': {
    order: idName,
    url: (d) => `https://www.hockey-reference.com/players/${first(d.id)}/${enc(d.id)}.html`,
    site: 'Hockey-Reference.com',
  },

  // --- link wrappers ---
  // {{URL|http://www.example.com|Example}} - https://en.wikipedia.org/wiki/Template:URL
  url: {
    order: ['url', 'text'],
    url: (d) => (d.url ? withScheme(d.url.trim()) : null),
    label: (d) => d.text || displayUrl(d.url || ''),
  },
  'official website': {
    order: ['url', 'name'],
    url: (d) => (d.url ? withScheme(d.url.trim()) : null),
    label: (d) => d.name || 'Official website',
  },
  plainlink: {
    order: ['url', 'text'],
    url: (d) => (d.url ? withScheme(d.url.trim()) : null),
    label: (d) => d.text || d.name || displayUrl(d.url || ''),
  },
  // {{webarchive|url=https://web.archive.org/web/2020/http://x.com|date=2020-01-01}}
  webarchive: { order: ['url', 'date', 'title'], url: (d) => d.url || null, label: () => 'Archived' },
  // {{wayback|url=http://x.com|date=20200101}}
  wayback: {
    order: ['url', 'title', 'date'],
    url: (d) => (d.url ? `https://web.archive.org/web/${d.date || ''}/${d.url}` : null),
    label: () => 'Archived',
  },

  // --- sister projects, as external links ---
  'wikisource-inline': {
    order: ['title', 'text'],
    url: (d, title) => `https://en.wikisource.org/wiki/${underscore(d.title || title)}`,
    label: (d, title) => d.text || d.title || title,
    prefix: 'Works related to',
    site: 'Wikisource',
  },
  wikt: {
    order: ['word', 'text'],
    url: (d) => `https://en.wiktionary.org/wiki/${enc(d.word || '')}`,
    label: (d) => d.text || d.word || '',
  },
  'commons category-inline': {
    order: ['category', 'text'],
    url: (d, title) => `https://commons.wikimedia.org/wiki/Category:${underscore(d.category || title)}`,
    label: (d, title) => d.text || d.category || title,
    prefix: 'Media related to',
    site: 'Wikimedia Commons',
  },
  'wikiquote-inline': {
    order: ['title', 'text'],
    url: (d, title) => `https://en.wikiquote.org/wiki/${underscore(d.title || title)}`,
    label: (d, title) => d.text || d.title || title,
    prefix: 'Quotations related to',
    site: 'Wikiquote',
  },
}
// {{In Our Time|Anarchism|p0038x9t}} → [url Anarchism] on In Our Time at the BBC
entries['in our time'] = {
  order: ['title', 'id'],
  url: (d) => `https://www.bbc.co.uk/programmes/${enc(d.id)}`,
  label: (d, title) => d.title || title,
  site: 'In Our Time at the BBC',
  joiner: 'on',
}
// {{wikiatlas|United Kingdom}} → [url Wikimedia Atlas of United Kingdom]
entries.wikiatlas = {
  order: ['name'],
  url: (d, title) => `https://commons.wikimedia.org/wiki/Atlas_of_${underscore(d.name || title)}`,
  label: (d, title) => `Wikimedia Atlas of ${d.name || title}`,
}
// {{osmrelation-inline|62149}} → Geographic data related to [url Page] at OpenStreetMap
entries['osmrelation-inline'] = {
  order: ['id'],
  url: (d) => `https://www.openstreetmap.org/relation/${enc(d.id)}`,
  label: (d, title) => d.name || title,
  prefix: 'Geographic data related to',
  site: 'OpenStreetMap',
}
// {{BillboardURLbyName|artist=radiohead|chart=Billboard 200}} → the bare url
const billboardUrl = (d: Args) => {
  if (!d.artist) {
    return ''
  }
  const chart = d.chart && d.chart !== 'all' ? enc(d.chart.toLowerCase().replace(/ /g, '-')) : ''
  return `https://www.billboard.com/artist/${enc(d.artist)}/chart-history/${chart}`
}
entries.billboardurlbyname = { order: [], url: billboardUrl, label: billboardUrl }

// the common shape, as a string table: {{name|id|label}} → '[url label] at Site', with {id} in the url
// a third value is the joiner, as in 'name on Twitter'
const byIdName: Record<string, [string, string, string?]> = {
  nobelprize: ['https://www.nobelprize.org/laureate/{id}', 'NobelPrize.org', 'on'],
  gnis: ['https://edits.nationalmap.gov/apps/gaz-domestic/public/summary/{id}', 'GNIS'],
  'goodreads author': ['https://www.goodreads.com/author/show/{id}', 'Goodreads'],
  worldcat: ['https://www.worldcat.org/identities/{id}', 'WorldCat'],
  'worldcat id': ['https://www.worldcat.org/identities/{id}', 'WorldCat'],
  'c-span': ['https://www.c-span.org/person/?{id}', 'C-SPAN'],
  'ted speaker': ['https://www.ted.com/speakers/{id}', 'TED'],
  twitter: ['https://twitter.com/{id}', 'Twitter', 'on'],
  facebook: ['https://www.facebook.com/{id}', 'Facebook', 'on'],
  instagram: ['https://www.instagram.com/{id}/', 'Instagram', 'on'],
  tumblr: ['https://{id}.tumblr.com', 'Tumblr', 'on'],
  pinterest: ['https://www.pinterest.com/{id}/', 'Pinterest', 'on'],
  'espn nfl': ['https://www.espn.com/nfl/player/_/id/{id}', 'ESPN'],
  'espn nhl': ['https://www.espn.com/nhl/player/_/id/{id}', 'ESPN'],
  'espn fc': ['https://www.espn.com/soccer/player/_/id/{id}', 'ESPN'],
  hockeydb: ['https://www.hockeydb.com/ihdb/stats/pdisplay.php?pid={id}', 'the Internet Hockey Database'],
  'nfl player': ['https://www.nfl.com/players/{id}/', 'NFL.com'],
  soccerbase: ['https://www.soccerbase.com/players/player.sd?player_id={id}', 'Soccerbase'],
  soccerway: ['https://int.soccerway.com/players/{id}/', 'Soccerway'],
  olympedia: ['https://www.olympedia.org/athletes/{id}', 'Olympedia'],
}
// {{name|id|title}} - the same, keyed by title
const byIdTitle: Record<string, [string, string, string?]> = {
  britannica: ['https://www.britannica.com/EBchecked/topic/{id}', 'the Encyclopædia Britannica'],
  'imdb name': ['https://www.imdb.com/name/nm{id}/', 'IMDb'],
  'imdb episode': ['https://www.imdb.com/title/tt{id}/', 'IMDb'],
  'imdb event': ['https://www.imdb.com/event/ev{id}/', 'IMDb'],
  'afi film': ['https://catalog.afi.com/Catalog/moviedetails/{id}', 'the AFI Catalog of Feature Films'],
  'allmovie title': ['https://www.allmovie.com/movie/v{id}', 'AllMovie'],
  'tcmdb title': ['https://www.tcm.com/tcmdb/title/{id}/', 'the TCM Movie Database'],
  'discogs artist': ['https://www.discogs.com/artist/{id}', 'Discogs'],
  'discogs label': ['https://www.discogs.com/label/{id}', 'Discogs'],
  'discogs release': ['https://www.discogs.com/release/{id}', 'Discogs'],
  'discogs master': ['https://www.discogs.com/master/{id}', 'Discogs'],
  'goodreads book': ['https://www.goodreads.com/book/show/{id}', 'Goodreads'],
  'afdb name': ['https://www.adultfilmdatabase.com/actor.cfm?actorid={id}', 'the Adult Film Database'],
  'iafd name': ['https://www.iafd.com/person.rme/perfid={id}', 'the Internet Adult Film Database'],
  'iaaf name': ['https://www.worldathletics.org/en/athletes/{id}', 'World Athletics'],
  fide: ['https://ratings.fide.com/profile/{id}', 'FIDE'],
  'chessgames player': ['https://www.chessgames.com/perl/chessplayer?pid={id}', 'Chessgames.com'],
}
const fromTable = (order: string[], tbl: Record<string, [string, string, string?]>) => {
  Object.entries(tbl).forEach(([name, [url, site, joiner]]) => {
    entries[name] = { order, url: (d) => url.replace('{id}', enc(d.id)), site, joiner }
  })
}
fromTable(idName, byIdName)
fromTable(idTitle, byIdTitle)
export default entries
