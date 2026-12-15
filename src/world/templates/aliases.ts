import languages from '../data/languages.ts'

//aliases
let aliases = {
  imdb: 'imdb name',
  'imdb episodes': 'imdb episode',
  localday: 'currentday',
  localdayname: 'currentdayname',
  localyear: 'currentyear',
  'in language': 'in lang',
  'link language': 'in lang',
  'clickable button 2': 'clickable button',
  'category link': 'cl',
  lcs: 'cl',
  'category see also link': 'cl',
  'birth date based on age at death': 'birth based on age as of date',
  'bare anchored list': 'anchored list',
  cvt: 'convert',
  cricon: 'flagicon',
  fbaicon: 'flagicon',
  sentoff: 'sent off',
  sqrt: 'radic',
  'unreferenced section': 'unreferenced',
  redir: 'redirect',
  sisterlinks: 'sister project links',
  by: 'baseball year',
  nbay: 'nba year',
  née: 'nee',
  né: 'nee',
  'interlanguage link': 'ill',
  'interlanguage link multi': 'ill',
  postnominals: 'post-nominals',
  'post-nominal': 'post-nominals',
  'post-nominals/gbr': 'post-nominals',
  slink: 'section link',
  'section links': 'section link',
  crossref: 'crossreference',
  xref: 'crossreference',
  'cross reference': 'crossreference',
  'cross-reference': 'crossreference',
  nth: 'ordinal',
  'number to word': 'spell',
  numtext: 'spell',
  'spell number': 'spell',
  'comma separated list': 'cslist',
  caps: 'allcaps',
  'all caps': 'allcaps',
  keypress: 'key press',
  fontcolor: 'font color',
  'font colour': 'font color',
  'font-color': 'font color',
  cns: 'citation needed span',
  'cn span': 'citation needed span',
  'citation-needed span': 'citation needed span',
  'ko-hhrm': 'korean',
  'nihongo krt': 'nihongo',
  'script/arab': 'script/arabic',
  harvp: 'harv',
  harvcol: 'harv',
  'harvard citation': 'harv',
  harvcoltxt: 'harvtxt',
  'harvard citation text': 'harvtxt',
  harvcolnb: 'harvard citation no brackets',
  tlp: 'tlx',
  // sports
  'nft-women': 'fbw',
  'fb women': 'fbw',
  'nfa-rt': 'nfa',
  bkwomen: 'bkw',
  'flagioc athlete': 'flagiocathlete',
  'flag ioc': 'flagioc',
  'world series year': 'wsy',
  // external-link templates
  'ietf rfc': 'rfc',
  uspatent: 'us patent',
  'u.s. patent': 'us patent',
  oeis2c: 'oeis link',
  'official url': 'official website',
  official: 'official website',
  'plain link': 'plainlink',
  plainlinks: 'plainlink',
  'wayback machine': 'wayback',
  webcite: 'webarchive',
  bibleref: 'bibleverse',
  bibleref2: 'bibleverse',
  'bible verse': 'bibleverse',
  wt: 'wikt',
  'wiktionary-inline': 'wikt',
  'wiktionary inline': 'wikt',
  'commons-inline': 'commons category-inline',
  'commonscat-inline': 'commons category-inline',
  'commons cat-inline': 'commons category-inline',
  'wikisource author-inline': 'wikisource-inline',
  'imdb character': 'imdb title',
  'imdb company': 'imdb title',
  'rotten-tomatoes': 'rotten tomatoes',
  rottentomatoes: 'rotten tomatoes',
  'metacritic game': 'metacritic film',
  'metacritic television': 'metacritic film',
  bbref: 'baseball-reference',
  baseballstats: 'baseball-reference',
  pfr: 'pro-football-reference',
  'x (social network)': 'twitter',
  rom: 'roman',
  'roman numeral': 'roman',
  'subatomic particle': 'subatomicparticle',
  particle: 'subatomicparticle',
  '10': '10^',
  'str rightc': 'str right',
  'str sub': 'str mid',
  'str lower': 'lc',
  'str upper': 'uc',
  tlc: 'tlx',
  tld: 'tlx',
  'sort name': 'sortname',
  floruit: 'fl.',
  fl: 'fl.',
  'ca.': 'circa',
  ca: 'circa',
  asof: 'as of',
  'nhl year': 'mhl year',
  nhly: 'mhl year',
  mlby: 'mlb year',
  nfly: 'nfl year',
  aldsy: 'alds year',
  nldsy: 'nlds year',
  //not perfect..
  ushr2: 'ushr',
  stn: 'station',
  metrod: 'metro',
  fw: 'ferry',
  rws: 'stnlnk',
  sclass2: 'sclass',
  under: 'underline',
  brackets: 'bracket',
  raise: 'lower',
  'born-in': 'born in',
  'c.': 'circa',
  'r.': 'reign',
  frac: 'fraction',
  rdelim: 'ldelim',
  'pp.': 'p.',
  'iss.': 'vol.',
  h2d: 'hex2dec',
  wdl: 'win draw lose',
}

//multiple aliases
let multi = {
  citation: ['cite', 'cite study'],

  'no spam': ['email', '@', 'no spam blue'],
  'angle bracket': ['angbr', 'infix', 'angbr ipa'],

  'lrt station': ['lrt', 'lrts'],
  'mrt station': ['mrts'],

  flagcountry: ['cr', 'cr-rt'],

  trunc: ['str left', 'str crop'],

  percentage: ['pct'],

  rnd: ['rndfrac', 'rndnear'],

  abbr: ['tooltip', 'abbrv', 'define'],

  sfn: ['sfnref', 'harvid', 'harvnb', 'snf'],

  'birth date and age': ['death date and age', 'bda', 'b-da', 'birthdate and age', 'birthdateandage'],

  currentmonth: ['localmonth', 'currentmonthname', 'currentmonthabbrev'],

  coord: ['coor', 'coor title dms', 'coor title dec', 'coor dms', 'coor dm', 'coor dec', 'coordinate', 'coordinates', 'coords', 'coor at dms', 'location'],

  'columns-list': ['cmn', 'col-list', 'columnslist', 'collist'],

  nihongo: ['nihongo2', 'nihongo3', 'nihongo-s', 'nihongo foot', 'nihongo4', 'jp'],

  plainlist: ['flatlist', 'plain list'],

  'winning percentage': ['winpct', 'winperc'],
  'nba game': ['nba game br'],
  'win-loss record': ['win–loss record', 'win loss record', 'wlr'],

  // enwiki redirects, then the names other wikis give the same template (wikidata Q52083446)
  'short description': [
    'shortdesc',
    'shortdescription',
    'short desc',
    'short descreeption', // sco
    'kort beskrywing', // af
    'qısa təsvir', // az
    'قیسا آچیقلاما', // azb
    'кароткае апісанне', // be
    'кароткае апісаньне', // be-tarask
    'кратко описание', // bg
    'সংক্ষিপ্ত বিবরণ', // bn
    'kratak opis', // bs
    'پێناسەی کورت', // ckb
    'توصیف کوتاه', // fa
    'lyhyt kuvaus', // fi
    'tuairisc ghearr', // ga
    'მოკლე აღწერა', // ka
    'qısqasha sıpatlama', // kaa
    'қысқаша сипаттама', // kk
    '짧은 설명', // ko
    'danasîna kurt', // ku
    'краток опис', // mk
    'संक्षिप्त विवरण', // mr
    'सङ्क्षिप्त विवरण', // mag
    'huraian pendek', // ms
    'छोटो विवरण', // ne
    'korte beskryving', // nds-nl
    'لنډ لاسوند', // ps
    'descrição curta', // pt
    'куртый попис', // rue
    'මූලික විස්තරය', // si (older name)
    'කෙටි විස්තරය', // si
    'kratki opis', // sl
    'คำอธิบายย่อ', // th
    'kısa açıklama', // tr
    'مختصر وضاحت', // ur, sd
    'qisqa tavsif', // uz
    'mô tả ngắn', // vi
    'კუნტა ეჭარუა', // xmf
    'وصف قصير', // ary
  ],

  'collapsible list': [
    'blist',
    'bulleted',
    'bulletedlist',
    'nblist',
    'nonbulleted list',
    'ubl',
    'ulist',
    'ublist',
    'ubt',
    'unbullet',
    'unbulleted list',
    'unbulleted',
    'unbulletedlist',
    'vunblist',
  ],

  'election box begin': [
    'election box begin no change',
    'election box begin no party',
    'election box begin no party no change',
    'election box inline begin',
    'election box inline begin no change',
  ],

  'election box candidate': [
    'election box candidate for alliance',
    'election box candidate minor party',
    'election box candidate no party link no change',
    'election box candidate with party link',
    'election box candidate with party link coalition 1918',
    'election box candidate with party link no change',
    'election box inline candidate',
    'election box inline candidate no change',
    'election box inline candidate with party link',
    'election box inline candidate with party link no change',
    'election box inline incumbent',
  ],

  '4teambracket': [
    '2teambracket',
    '4team2elimbracket',
    '8teambracket',
    '16teambracket',
    '32teambracket',
    '4roundbracket-byes',
    'cwsbracket',
    'nhlbracket',
    'nhlbracket-reseed',
    '4teambracket-nhl',
    '4teambracket-ncaa',
    '4teambracket-mma',
    '4teambracket-mlb',
    '16teambracket-two-reseeds',
    '8teambracket-nhl',
    '8teambracket-mlb',
    '8teambracket-ncaa',
    '8teambracket-afc',
    '8teambracket-afl',
    '8teambracket-tennis3',
    '8teambracket-tennis5',
    '16teambracket-nhl',
    '16teambracket-nhl divisional',
    '16teambracket-nhl-reseed',
    '16teambracket-nba',
    '16teambracket-swtc',
    '16teambracket-afc',
    '16teambracket-tennis3',
    '16teambracket-tennis5',
  ],

  start: [
    'end',
    'birth',
    'death',
    'start date',
    'end date',
    'birth date',
    'birthdate',
    'death date',
    'start date and age',
    'end date and age',
    'dob',
    'startdate',
    'start year',
    'release date',
    'film date',
  ],

  // template redirects on simple-english wikipedia (moved in from wtf-plugin-i18n)
  'commons cat': [
    'c cat',
    'category commons',
    'ccat',
    'commons category',
    'commonscat',
    'commonscat2',
    'commonscategory',
    'commonsimages cat',
    'wikimedia commons cat',
  ],
  reflist: ['footnotes', 'ref list', 'reference', 'reference list', 'refs', 'rflist'],
  main: ['hurricane main', 'main articles', 'mainarticle'],
  flag: ['country', 'flag country'],
  flagicon: ['flag icon', 'flagiconb'],
  portal: ['portal box'],
  'cite journal': ['citejournal', 'bibisbn'],
  'cite book': ['book source', 'cite manual', 'cite work', 'citebook', 'citebooks'],
  'cite web': ['cita web', 'cite web/german', 'cite website', 'citeweb', 'internetquelle', 'web link', 'web-cite'],

  'start-date': [
    'end-date',
    'birth-date',
    'death-date',
    'birth-date and age',
    'birth-date and given age',
    'death-date and age',
    'death-date and given age',
  ],

  tl: [
    'lts',
    't',
    'tfd links',
    'tiw',
    'tltt',
    'tetl',
    'tsetl',
    'ti',
    'tic',
    'tlt',
    'ttl',
    'twlh',
    'tl2',
    'tlu',
    'demo',
    'xpd',
    'para',
    'elc',
    'xtag',
    'mlix',
  ],

  // https://en.wikipedia.org/wiki/Template:Done/See_also
  done: [
    'resolved mark large',
    'implemented',
    'pimplemented',
    'resolved mark',
    'accepted',
    'agree',
    'approved',
    'checked2',
    'verified',
    'conditional yes',
    'confirmed',
    'confirmed-nc',
    'tallyho',
    'tick',
    'helped',
    'doneu|example',
    'edited2',
    'donetask',
    'unprod',
    'autp',
    'responded',
    'sure',
    'merge done',
    'marked',
    'pass',
    'aye',
    'yes check',
    'y&',
    'yeac',
    'yeag',
  ],
  xmark: [
    'expired',
    'deleted',
    'not done',
    'not done empty request',
    'not done unclear',
    'not done not likely',
    'stale-small',
    'smallrejected',
    'x mark',
    'nay',
    'no mark',
    'not done-t',
    'fail',
    'n&',
    'x mark-n',
    'xed box',
    'deleted-image',
    'already declined',
    'opblocked',
    'user-blocked',
    'notabug',
    'notfixed',
    "won't fix",
    'withdraw',
    'nojoy',
    'unrelated',
    'off-topic talk',
    'nayc',
    'nayg',
  ],
  checked: ['already done', 'resolved1', 'check mark-n', 'checked box'],
  // https://en.wikipedia.org/wiki/Template:Ferry
  'station link': ['amtk', 'cta', 'bts', 'mnrr', 'mtams', 'munis', 'njts', 'scax', 'wmata', 'rwsa'],
  'video game release': ['vgrelease', 'video game release hlist', 'vgrtbl', 'vgrelease hlist', 'vgrh'],
  aka: ['a.k.a.', 'also known as'],
  'literal translation': ['lit', 'literal', 'literally'],
  'citation needed': [
    'are you sure?',
    'cb',
    'ciation needed',
    'cit',
    'citaiton needed',
    'citation missing',
    'citation need',
    'citation requested',
    'citation required',
    'citation-needed',
    'citationeeded',
    'citationneeded',
    'citationrequired',
    'cite missing',
    'cite needed',
    'cite source',
    'cite-needed',
    'citeneeded',
    'citesource',
    'citn',
    'cn needed',
    'cn',
    'ctn',
    'fact?',
    'fact',
    'facts',
    'fcitation needed',
    'me-fact',
    'need citation',
    'need sources',
    'need-ref',
    'needcitation',
    'needcite',
    'needs citation',
    'needs citations',
    'needs reference',
    'needs source',
    'needs-cite',
    'needsref',
    'no source given',
    'prov-statement',
    'prove it',
    'proveit',
    'ref needed',
    'ref-needed',
    'ref?',
    'reference necessary',
    'reference needed',
    'reference required',
    'refnec',
    'refneeded',
    'refplease',
    'request citation',
    'source needed',
    'source?',
    'sourceme',
    'uncited',
    'unreferenced inline',
    'unsourced-inline',
  ],

  'en dash': ['nsndns'],
  'spaced en dash': ['spnd', 'sndash', 'spndash'],
  'spaced en dash space': ['spndsp', 'sndashs', 'spndashsp'],
  'zero width joiner em dash zero width non joiner': ['nsmdns', 'nsmdashns', 'nsemdashns'],
  color: ['colour', 'colored text', 'fgcolor'],
}

// - other languages -
// Polish, {{IPAc-pl}}	{{IPAc-pl|'|sz|cz|e|ć|i|n}} → [ˈʂt͡ʂɛt͡ɕin]
// Portuguese, {{IPAc-pt}}	{{IPAc-pt|p|o|<|r|t|u|'|g|a|l|lang=pt}} and {{IPAc-pt|b|r|a|'|s|i|l|lang=br}} → [puɾtuˈɣaɫ] and [bɾaˈsiw]
Object.keys(languages).forEach((lang) => {
  aliases['ipa-' + lang] = 'ipa'
  aliases['ipac-' + lang] = 'ipac'
})

// add each alias in
Object.keys(multi).forEach((k) => {
  multi[k].forEach((str) => {
    aliases[str] = k
  })
})

export default aliases
