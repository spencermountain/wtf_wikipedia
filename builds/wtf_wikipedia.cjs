/*! spencermountain/wtf_wikipedia  MIT */
'use strict';

const parseUrl = function(url) {
  let parsed = new URL(url);
  let title = parsed.pathname.replace(/^\/(wiki\/)?/, "");
  title = decodeURIComponent(title);
  return {
    domain: parsed.host,
    title
  };
};

function trim_whitespace(str) {
  if (str && typeof str === "string") {
    str = str.trim();
    str = str.replace(/ {2,}/g, " ");
    str = str.replace(/\s, /g, ", ");
    return str;
  }
  return "";
}
function isArray(x) {
  return Object.prototype.toString.call(x) === "[object Array]";
}
const normalizeKey = function(key = "") {
  key = key.toLowerCase();
  key = key.replace(/[ -]/g, "_");
  key = key.replace(/(^[^(\r\n\u2028\u2029]*)\(.*?\)/m, "$1");
  key = key.trim();
  return key;
};
const cjk = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Bopomofo}\u3002\u3001\uFF0C\uFF01\uFF1F\uFF1A\uFF1B\u300C\u300D\u300E\u300F\uFF08\uFF09";
const cjkEnd = new RegExp(`[${cjk}]$`, "u");
const cjkStart = new RegExp(`^[${cjk}]`, "u");
const joinSentences = function(arr = []) {
  return arr.reduce((str, next, i) => {
    if (i === 0) {
      return next;
    }
    if (cjkEnd.test(arr[i - 1]) && cjkStart.test(next)) {
      return str + next;
    }
    return str + " " + next;
  }, "");
};

const isInterWiki = /(wikibooks|wikidata|wikimedia|wikinews|wikipedia|wikiquote|wikisource|wikispecies|wikiversity|wikivoyage|wiktionary|foundation|meta)\.org/;
const defaults$3 = {
  action: "query",
  // we use the 'revisions' api here, instead of the Raw api, for its CORS-rules..
  // 'description' is the central wikidata one - wikis without that extension warn, and skip it
  // 'pageimages' adds a direct url for the page's lead image - wikis without the extension skip it
  prop: "revisions|pageprops|description|pageimages",
  rvprop: "content|ids|timestamp",
  piprop: "original",
  pilimit: "max",
  maxlag: 5,
  //timeout in seconds
  rvslots: "main",
  origin: "*",
  format: "json",
  formatversion: 2,
  //cleaner response format - wikis older than 2015 ignore it, and return v1
  redirects: "true"
};
const toQueryString = function(obj) {
  return Object.entries(obj).map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join("&");
};
const cleanTitle = (page) => {
  return page.replace(/ /g, "_").trim();
};
const makeUrl = function(options, parameters = defaults$3) {
  let params = { ...parameters };
  let apiPath = "";
  if (options.domain) {
    let path = isInterWiki.test(options.domain) ? "w/api.php" : options.path;
    apiPath = `https://${options.domain}/${path}?`;
  } else if (options.lang && options.wiki) {
    apiPath = `https://${options.lang}.${options.wiki}.org/w/api.php?`;
  } else {
    return "";
  }
  if (!options.follow_redirects) {
    delete params.redirects;
  }
  if (options.origin) {
    params.origin = options.origin;
  }
  let title = options.title;
  if (typeof title === "number") {
    params.pageids = title;
  } else if (typeof title === "string") {
    params.titles = cleanTitle(title);
  } else if (title !== void 0 && isArray(title) && typeof title[0] === "number") {
    params.pageids = title.filter((t) => t).join("|");
  } else if (title !== void 0 && isArray(title) === true && typeof title[0] === "string") {
    params.titles = title.filter((t) => t).map(cleanTitle).join("|");
  } else {
    return "";
  }
  return `${apiPath}${toQueryString(params)}`;
};

const stripHtml = function(str) {
  str = str.replace(/<[^<>]*>/g, "");
  str = str.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
  return str;
};
const requestedTitle = function(query, pageTitle) {
  let title = pageTitle;
  const redirects = query.redirects || [];
  for (let i = 0; i < redirects.length; i += 1) {
    const hop = redirects.find((r) => r.to === title);
    if (!hop) {
      break;
    }
    title = hop.from;
  }
  const norm = (query.normalized || []).find((n) => n.to === title);
  if (norm) {
    title = norm.from;
  }
  return title;
};
const getResult = function(data, options = {}) {
  if (!data?.query?.pages) {
    return null;
  }
  let pages = Object.keys(data.query.pages);
  return pages.map((id) => {
    let page = data.query.pages[id] || {};
    if (Object.hasOwn(page, "missing") || Object.hasOwn(page, "invalid")) {
      return null;
    }
    let rev = page.revisions?.[0];
    if (!rev) {
      return null;
    }
    let text = rev.slots?.main?.content ?? rev.slots?.main?.["*"] ?? rev["*"];
    let revisionID = rev.revid;
    let timestamp = rev.timestamp;
    page.pageprops ||= {};
    let domain = options.domain;
    if (!domain && options.wiki) {
      domain = `${options.wiki}.org`;
    }
    let props = page.pageprops;
    let meta = {
      ...options,
      title: page.title,
      pageId: page.pageid,
      namespace: page.ns,
      domain,
      revisionId: revisionID,
      timestamp,
      // the pageimages module gives a direct url (without its tracking params) for the free-licensed
      // page-image. fall back to the pageprops file names, free first, then non-free
      pageImage: page.original?.source?.split("?")[0] || props["page_image_free"] || props["page_image"],
      wikidata: props.wikibase_item,
      // prop=description works in any language - the shortdesc pageprop is enwiki-only
      description: page.description || props["wikibase-shortdesc"],
      // set by {{DISPLAYTITLE:}}, present only when it differs from the title
      displayTitle: props.displaytitle ? stripHtml(props.displaytitle) : void 0,
      // the page's category sort-key, like 'Beauvoir, Simone de'
      defaultSort: props.defaultsort,
      // authoritative flag from the mediawiki disambiguator extension
      isDisambig: Object.hasOwn(props, "disambiguation") ? true : void 0
    };
    return { wiki: text, meta, requested: requestedTitle(data.query, page.title) };
  });
};

const fmtName = function(name) {
  name = (name || "").trim();
  name = name.toLowerCase();
  name = name.replace(/_/g, " ");
  return name;
};

const matchesClue = (t, clue) => {
  if (t.type === clue || t.kind === clue) {
    return true;
  }
  return fmtName(t.json().template) === fmtName(clue);
};

const isInfobox$1 = (t) => t.kind === "infobox" && t.data?.subbox?.text !== "yes";
const topInfoboxes = (templates) => {
  const boxes = templates.filter(isInfobox$1);
  return boxes.filter((box) => !boxes.some((other) => other !== box && other.wiki.includes(box.wiki)));
};

const sizes = ["xs", "sm", "md", "lg", "xl"];
const normalize$1 = (size) => {
  if (typeof size === "string") {
    if (sizes.includes(size)) {
      return size;
    }
    console.warn(`wtf_wikipedia: unknown json size '${size}' - using 'lg'. sizes are ${sizes.join(", ")}`);
  }
  return "lg";
};
const atLeast = (size, min) => sizes.indexOf(normalize$1(size)) >= sizes.indexOf(min);
const partJson = (text, size, data, wiki) => {
  const json = { text };
  if (atLeast(size, "md")) {
    Object.assign(json, data());
  }
  if (normalize$1(size) === "xl") {
    json.wiki = wiki;
  }
  return json;
};

const wp = ".wikipedia.org/wiki/$1";
const wm = ".wikimedia.org/wiki/$1";
const w = "www.";
var interwiki = {
  acronym: w + "acronymfinder.com/$1.html",
  advisory: "advisory" + wm,
  advogato: w + "advogato.org/$1",
  aew: "wiki.arabeyes.org/$1",
  appropedia: w + "appropedia.org/$1",
  aquariumwiki: w + "theaquariumwiki.com/$1",
  arborwiki: "localwiki.org/ann-arbor/$1",
  arxiv: "arxiv.org/abs/$1",
  atmwiki: w + "otterstedt.de/wiki/index.php/$1",
  baden: w + "stadtwiki-baden-baden.de/wiki/$1/",
  battlestarwiki: "en.battlestarwiki.org/wiki/$1",
  bcnbio: "historiapolitica.bcn.cl/resenas_parlamentarias/wiki/$1",
  beacha: w + "beachapedia.org/$1",
  betawiki: "translatewiki.net/wiki/$1",
  bibcode: "adsabs.harvard.edu/abs/$1",
  bibliowiki: "wikilivres.org/wiki/$1",
  bluwiki: "bluwiki.com/go/$1",
  blw: "britainloves" + wp,
  botwiki: "botwiki.sno.cc/wiki/$1",
  boxrec: w + "boxrec.com/media/index.php?$1",
  brickwiki: w + "brickwiki.info/wiki/$1",
  bugzilla: "bugzilla.wikimedia.org/show_bug.cgi?id=$1",
  bulba: "bulbapedia.bulbagarden.net/wiki/$1",
  c2: "c2.com/cgi/wiki?$1",
  c2find: "c2.com/cgi/wiki?FindPage&value=$1",
  cache: w + "google.com/search?q=cache:$1",
  \u0109ej: "esperanto.blahus.cz/cxej/vikio/index.php/$1",
  cellwiki: "cell.wikia.com/wiki/$1",
  centralwikia: "community.wikia.com/wiki/$1",
  chej: "esperanto.blahus.cz/cxej/vikio/index.php/$1",
  choralwiki: w + "cpdl.org/wiki/index.php/$1",
  citizendium: "en.citizendium.org/wiki/$1",
  ckwiss: w + "ck-wissen.de/ckwiki/index.php?title=$1",
  comixpedia: w + "comixpedia.org/index.php?title=$1",
  commons: "commons" + wm,
  communityscheme: "community.schemewiki.org/?c=s&key=$1",
  communitywiki: "communitywiki.org/$1",
  comune: "rete.comuni-italiani.it/wiki/$1",
  creativecommons: "creativecommons.org/licenses/$1",
  creativecommonswiki: "wiki.creativecommons.org/$1",
  cxej: "esperanto.blahus.cz/cxej/vikio/index.php/$1",
  dcc: w + "dccwiki.com/$1",
  dcdatabase: "dc.wikia.com/$1",
  dcma: "christian-morgenstern.de/dcma/index.php?title=$1",
  debian: "wiki.debian.org/$1",
  delicious: w + "delicious.com/tag/$1",
  devmo: "developer.mozilla.org/en/docs/$1",
  dictionary: w + "dict.org/bin/Dict?Database=*&Form=Dict1&Strategy=*&Query=$1",
  dict: w + "dict.org/bin/Dict?Database=*&Form=Dict1&Strategy=*&Query=$1",
  disinfopedia: "sourcewatch.org/index.php/$1",
  distributedproofreaders: w + "pgdp.net/wiki/$1",
  distributedproofreadersca: w + "pgdpcanada.net/wiki/index.php/$1",
  dmoz: "curlie.org/$1",
  dmozs: "curlie.org/search?q=$1",
  doi: "doi.org/$1",
  donate: "donate" + wm,
  doom_wiki: "doom.wikia.com/wiki/$1",
  download: "releases.wikimedia.org/$1",
  dbdump: "dumps.wikimedia.org/$1/latest/",
  dpd: "lema.rae.es/dpd/?key=$1",
  drae: "dle.rae.es/?w=$1",
  dreamhost: "wiki.dreamhost.com/index.php/$1",
  drumcorpswiki: w + "drumcorpswiki.com/index.php/$1",
  dwjwiki: w + "suberic.net/cgi-bin/dwj/wiki.cgi?$1",
  e\u0109ei: w + "ikso.net/cgi-bin/wiki.pl?$1",
  ecoreality: w + "EcoReality.org/wiki/$1",
  ecxei: w + "ikso.net/cgi-bin/wiki.pl?$1",
  elibre: "enciclopedia.us.es/index.php/$1",
  emacswiki: w + "emacswiki.org/emacs?$1",
  encyc: "encyc.org/wiki/$1",
  energiewiki: w + "netzwerk-energieberater.de/wiki/index.php/$1",
  englyphwiki: "en.glyphwiki.org/wiki/$1",
  enkol: "enkol.pl/$1",
  eokulturcentro: "esperanto.toulouse.free.fr/nova/wikini/wakka.php?wiki=$1",
  esolang: "esolangs.org/wiki/$1",
  etherpad: "etherpad.wikimedia.org/$1",
  ethnologue: w + "ethnologue.com/language/$1",
  ethnologuefamily: w + "ethnologue.com/show_family.asp?subid=$1",
  evowiki: "wiki.cotch.net/index.php/$1",
  exotica: w + "exotica.org.uk/wiki/$1",
  fanimutationwiki: "wiki.animutationportal.com/index.php/$1",
  fedora: "fedoraproject.org/wiki/$1",
  finalfantasy: "finalfantasy.wikia.com/wiki/$1",
  finnix: w + "finnix.org/$1",
  flickruser: w + "flickr.com/people/$1",
  flickrphoto: w + "flickr.com/photo.gne?id=$1",
  floralwiki: w + "floralwiki.co.uk/wiki/$1",
  foldoc: "foldoc.org/$1",
  foundation: "foundation" + wm,
  foundationsite: "wikimediafoundation.org/$1",
  foxwiki: "fox.wikis.com/wc.dll?Wiki~$1",
  freebio: "freebiology.org/wiki/$1",
  freebsdman: w + "FreeBSD.org/cgi/man.cgi?apropos=1&query=$1",
  freeculturewiki: "wiki.freeculture.org/index.php/$1",
  freedomdefined: "freedomdefined.org/$1",
  freefeel: "freefeel.org/wiki/$1",
  freekiwiki: "wiki.freegeek.org/index.php/$1",
  // freenode: 'irc://irc.freenode.net/$1',
  freesoft: "directory.fsf.org/wiki/$1",
  ganfyd: "ganfyd.org/index.php?title=$1",
  gardenology: w + "gardenology.org/wiki/$1",
  gausswiki: "gauss.ffii.org/$1",
  gentoo: "wiki.gentoo.org/wiki/$1",
  genwiki: "wiki.genealogy.net/index.php/$1",
  gerrit: "gerrit.wikimedia.org/r/$1",
  git: "gerrit.wikimedia.org/g/$1",
  google: w + "google.com/search?q=$1",
  googledefine: w + "google.com/search?q=define:$1",
  googlegroups: "groups.google.com/groups?q=$1",
  guildwarswiki: "wiki.guildwars.com/wiki/$1",
  guildwiki: "guildwars.wikia.com/wiki/$1",
  guc: "tools.wmflabs.org/guc/?user=$1",
  gucprefix: "tools.wmflabs.org/guc/?isPrefixPattern=1&src=rc&user=$1",
  gutenberg: w + "gutenberg.org/etext/$1",
  gutenbergwiki: w + "gutenberg.org/wiki/$1",
  hackerspaces: "hackerspaces.org/wiki/$1",
  h2wiki: "halowiki.net/p/$1",
  hammondwiki: w + "dairiki.org/HammondWiki/index.php3?$1",
  hdl: "hdl.handle.net/$1",
  heraldik: "heraldik-wiki.de/wiki/$1",
  heroeswiki: "heroeswiki.com/$1",
  horizonlabs: "horizon.wikimedia.org/$1",
  hrwiki: w + "hrwiki.org/index.php/$1",
  hrfwiki: "fanstuff.hrwiki.org/index.php/$1",
  hupwiki: "wiki.hup.hu/index.php/$1",
  iarchive: "archive.org/details/$1",
  imdbname: w + "imdb.com/name/nm$1/",
  imdbtitle: w + "imdb.com/title/tt$1/",
  imdbcompany: w + "imdb.com/company/co$1/",
  imdbcharacter: w + "imdb.com/character/ch$1/",
  incubator: "incubator" + wm,
  infosecpedia: "infosecpedia.org/wiki/$1",
  infosphere: "theinfosphere.org/$1",
  // irc: 'irc://irc.freenode.net/$1',
  // ircs: 'ircs://irc.freenode.net/$1',
  // ircrc: 'irc://irc.wikimedia.org/$1',
  // rcirc: 'irc://irc.wikimedia.org/$1',
  "iso639-3": "iso639-3.sil.org/code/$1",
  issn: w + "worldcat.org/issn/$1",
  iuridictum: "iuridictum.pecina.cz/w/$1",
  jaglyphwiki: "glyphwiki.org/wiki/$1",
  jefo: "esperanto-jeunes.org/wiki/$1",
  jerseydatabase: "jerseydatabase.com/wiki.php?id=$1",
  jira: "jira.toolserver.org/browse/$1",
  jspwiki: w + "ecyrd.com/JSPWiki/Wiki.jsp?page=$1",
  jstor: w + "jstor.org/journals/$1",
  kamelo: "kamelopedia.mormo.org/index.php/$1",
  karlsruhe: "ka.stadtwiki.net/$1",
  kinowiki: "kino.skripov.com/index.php/$1",
  komicawiki: "wiki.komica.org/?$1",
  kontuwiki: "kontu.wiki/$1",
  wikitech: "wikitech" + wm,
  libreplanet: "libreplanet.org/wiki/$1",
  linguistlist: "linguistlist.org/forms/langs/LLDescription.cfm?code=$1",
  linuxwiki: w + "linuxwiki.de/$1",
  linuxwikide: w + "linuxwiki.de/$1",
  liswiki: "liswiki.org/wiki/$1",
  literateprograms: "en.literateprograms.org/$1",
  livepedia: w + "livepedia.gr/index.php?title=$1",
  localwiki: "localwiki.org/$1",
  lojban: "mw.lojban.org/papri/$1",
  lostpedia: "lostpedia.wikia.com/wiki/$1",
  lqwiki: "wiki.linuxquestions.org/wiki/$1",
  luxo: "tools.wmflabs.org/guc/?user=$1",
  mail: "lists.wikimedia.org/mailman/listinfo/$1",
  mailarchive: "lists.wikimedia.org/pipermail/$1",
  mariowiki: w + "mariowiki.com/$1",
  marveldatabase: w + "marveldatabase.com/wiki/index.php/$1",
  meatball: "meatballwiki.org/wiki/$1",
  mediazilla: "bugzilla.wikimedia.org/$1",
  memoryalpha: "memory-alpha.fandom.com/wiki/$1",
  mineralienatlas: w + "mineralienatlas.de/lexikon/index.php/$1",
  moinmoin: "moinmo.in/$1",
  monstropedia: w + "monstropedia.org/?title=$1",
  mosapedia: "mosapedia.de/wiki/index.php/$1",
  mozcom: "mozilla.wikia.com/wiki/$1",
  mozillawiki: "wiki.mozilla.org/$1",
  mozillazinekb: "kb.mozillazine.org/$1",
  musicbrainz: "musicbrainz.org/doc/$1",
  mwod: w + "merriam-webster.com/dictionary/$1",
  mwot: w + "merriam-webster.com/thesaurus/$1",
  nkcells: w + "nkcells.info/index.php?title=$1",
  nara: "catalog.archives.gov/id/$1",
  nosmoke: "no-smok.net/nsmk/$1",
  nost: "nostalgia" + wp,
  nostalgia: "nostalgia" + wp,
  oeis: "oeis.org/$1",
  oldwikisource: "wikisource.org/wiki/$1",
  olpc: "wiki.laptop.org/go/$1",
  omegawiki: w + "omegawiki.org/Expression:$1",
  onelook: w + "onelook.com/?ls=b&w=$1",
  openlibrary: "openlibrary.org/$1",
  openstreetmap: "wiki.openstreetmap.org/wiki/$1",
  openwetware: "openwetware.org/wiki/$1",
  opera7wiki: "operawiki.info/$1",
  organicdesign: w + "organicdesign.co.nz/$1",
  orthodoxwiki: "orthodoxwiki.org/$1",
  osmwiki: "wiki.openstreetmap.org/wiki/$1",
  otrs: "ticket.wikimedia.org/otrs/index.pl?Action=AgentTicketZoom&TicketID=$1",
  otrswiki: "otrs-wiki" + wm,
  ourmedia: w + "socialtext.net/ourmedia/index.cgi?$1",
  outreach: "outreach" + wm,
  owasp: w + "owasp.org/index.php/$1",
  panawiki: "wiki.alairelibre.net/index.php?title=$1",
  patwiki: "gauss.ffii.org/$1",
  personaltelco: "personaltelco.net/wiki/$1",
  petscan: "petscan.wmflabs.org/?psid=$1",
  phab: "phabricator.wikimedia.org/$1",
  phabricator: "phabricator.wikimedia.org/$1",
  phwiki: w + "pocketheaven.com/ph/wiki/index.php?title=$1",
  phpwiki: "phpwiki.sourceforge.net/phpwiki/index.php?$1",
  planetmath: "planetmath.org/node/$1",
  pmeg: w + "bertilow.com/pmeg/$1",
  pmid: w + "ncbi.nlm.nih.gov/pubmed/$1?dopt=Abstract",
  pokewiki: "pokewiki.de/$1",
  pok\u00E9wiki: "pokewiki.de/$1",
  policy: "policy.wikimedia.org/$1",
  proofwiki: w + "proofwiki.org/wiki/$1",
  pyrev: w + "mediawiki.org/wiki/Special:Code/pywikipedia/$1",
  pythoninfo: "wiki.python.org/moin/$1",
  pythonwiki: w + "pythonwiki.de/$1",
  pywiki: "c2.com/cgi/wiki?$1",
  psycle: "psycle.sourceforge.net/wiki/$1",
  quality: "quality" + wm,
  quarry: "quarry.wmflabs.org/$1",
  regiowiki: "regiowiki.at/wiki/$1",
  rev: w + "mediawiki.org/wiki/Special:Code/MediaWiki/$1",
  revo: "purl.org/NET/voko/revo/art/$1.html",
  rfc: "tools.ietf.org/html/rfc$1",
  rheinneckar: "rhein-neckar-wiki.de/$1",
  robowiki: "robowiki.net/?$1",
  rodovid: "en.rodovid.org/wk/$1",
  reuterswiki: "glossary.reuters.com/index.php/$1",
  rowiki: "wiki.rennkuckuck.de/index.php/$1",
  rt: "rt.wikimedia.org/Ticket/Display.html?id=$1",
  // rtfm: 'ftp://rtfm.mit.edu/pub/faqs/$1',
  s23wiki: "s23.org/wiki/$1",
  scholar: "scholar.google.com/scholar?q=$1",
  schoolswp: "schools-" + wp,
  scores: "imslp.org/wiki/$1",
  scoutwiki: "en.scoutwiki.org/$1",
  scramble: w + "scramble.nl/wiki/index.php?title=$1",
  seapig: w + "seapig.org/$1",
  seattlewiki: "seattle.wikia.com/wiki/$1",
  slwiki: "wiki.secondlife.com/wiki/$1",
  "semantic-mw": w + "semantic-mediawiki.org/wiki/$1",
  senseislibrary: "senseis.xmp.net/?$1",
  sharemap: "sharemap.org/$1",
  silcode: w + "sil.org/iso639-3/documentation.asp?id=$1",
  slashdot: "slashdot.org/article.pl?sid=$1",
  sourceforge: "sourceforge.net/$1",
  spcom: "spcom" + wm,
  squeak: "wiki.squeak.org/squeak/$1",
  stats: "stats.wikimedia.org/$1",
  stewardry: "tools.wmflabs.org/meta/stewardry/?wiki=$1",
  strategy: "strategy" + wm,
  strategywiki: "strategywiki.org/wiki/$1",
  sulutil: "meta.wikimedia.org/wiki/Special:CentralAuth/$1",
  swtrain: "train.spottingworld.com/$1",
  svn: "svn.wikimedia.org/viewvc/mediawiki/$1?view=log",
  swinbrain: "swinbrain.ict.swin.edu.au/wiki/$1",
  tabwiki: w + "tabwiki.com/index.php/$1",
  tclerswiki: "wiki.tcl.tk/$1",
  technorati: w + "technorati.com/search/$1",
  tenwiki: "ten" + wp,
  testwiki: "test" + wp,
  testwikidata: "test.wikidata.org/wiki/$1",
  test2wiki: "test2" + wp,
  tfwiki: "tfwiki.net/wiki/$1",
  thelemapedia: w + "thelemapedia.org/index.php/$1",
  theopedia: w + "theopedia.com/$1",
  thinkwiki: w + "thinkwiki.org/wiki/$1",
  ticket: "ticket.wikimedia.org/otrs/index.pl?Action=AgentTicketZoom&TicketNumber=$1",
  tmbw: "tmbw.net/wiki/$1",
  tmnet: w + "technomanifestos.net/?$1",
  tmwiki: w + "EasyTopicMaps.com/?page=$1",
  toolforge: "tools.wmflabs.org/$1",
  toollabs: "tools.wmflabs.org/$1",
  tools: "toolserver.org/$1",
  tswiki: w + "mediawiki.org/wiki/Toolserver:$1",
  translatewiki: "translatewiki.net/wiki/$1",
  tviv: "tviv.org/wiki/$1",
  tvtropes: w + "tvtropes.org/pmwiki/pmwiki.php/Main/$1",
  twiki: "twiki.org/cgi-bin/view/$1",
  tyvawiki: w + "tyvawiki.org/wiki/$1",
  umap: "umap.openstreetmap.fr/$1",
  uncyclopedia: "en.uncyclopedia.co/wiki/$1",
  unihan: w + "unicode.org/cgi-bin/GetUnihanData.pl?codepoint=$1",
  unreal: "wiki.beyondunreal.com/wiki/$1",
  urbandict: w + "urbandictionary.com/define.php?term=$1",
  usej: w + "tejo.org/usej/$1",
  usemod: w + "usemod.com/cgi-bin/wiki.pl?$1",
  usability: "usability" + wm,
  utrs: "utrs.wmflabs.org/appeal.php?id=$1",
  vikidia: "fr.vikidia.org/wiki/$1",
  vlos: "tusach.thuvienkhoahoc.com/wiki/$1",
  vkol: "kol.coldfront.net/thekolwiki/index.php/$1",
  voipinfo: w + "voip-info.org/wiki/view/$1",
  votewiki: "vote" + wm,
  werelate: w + "werelate.org/wiki/$1",
  wg: "wg-en" + wp,
  wikia: w + "wikia.com/wiki/w:c:$1",
  wikiasite: w + "wikia.com/wiki/w:c:$1",
  wikiapiary: "wikiapiary.com/wiki/$1",
  wikibooks: "en.wikibooks.org/wiki/$1",
  wikichristian: w + "wikichristian.org/index.php?title=$1",
  wikicities: w + "wikia.com/wiki/w:$1",
  wikicity: w + "wikia.com/wiki/w:c:$1",
  wikiconference: "wikiconference.org/wiki/$1",
  wikidata: w + "wikidata.org/wiki/$1",
  wikif1: w + "wikif1.org/$1",
  wikifur: "en.wikifur.com/wiki/$1",
  wikihow: w + "wikihow.com/$1",
  wikiindex: "wikiindex.org/$1",
  wikilemon: "wiki.illemonati.com/$1",
  wikilivres: "wikilivres.org/wiki/$1",
  wikilivresru: "wikilivres.ru/$1",
  "wikimac-de": "apfelwiki.de/wiki/Main/$1",
  wikinews: "en.wikinews.org/wiki/$1",
  wikinfo: "wikinfo.org/w/index.php/$1",
  wikinvest: "meta.wikimedia.org/wiki/Interwiki_map/discontinued#Wikinvest",
  wikiotics: "wikiotics.org/$1",
  wikipapers: "wikipapers.referata.com/wiki/$1",
  wikipedia: "en" + wp,
  wikipediawikipedia: "en.wikipedia.org/wiki/Wikipedia:$1",
  wikiquote: "en.wikiquote.org/wiki/$1",
  wikisophia: "wikisophia.org/index.php?title=$1",
  wikisource: "en.wikisource.org/wiki/$1",
  wikispecies: "species" + wm,
  wikispot: "wikispot.org/?action=gotowikipage&v=$1",
  wikiskripta: w + "wikiskripta.eu/index.php/$1",
  labsconsole: "wikitech" + wm,
  wikiti: "wikiti.denglend.net/index.php?title=$1",
  wikiversity: "en.wikiversity.org/wiki/$1",
  wikivoyage: "en.wikivoyage.org/wiki/$1",
  betawikiversity: "beta.wikiversity.org/wiki/$1",
  wikiwikiweb: "c2.com/cgi/wiki?$1",
  wiktionary: "en.wiktionary.org/wiki/$1",
  wipipedia: "wipipedia.org/index.php/$1",
  wlug: w + "wlug.org.nz/$1",
  wmam: "am" + wm,
  wmar: w + "wikimedia.org.ar/wiki/$1",
  wmat: "mitglieder.wikimedia.at/$1",
  wmau: "wikimedia.org.au/wiki/$1",
  wmbd: "bd" + wm,
  wmbe: "be" + wm,
  wmbr: "br" + wm,
  wmca: "ca" + wm,
  wmch: w + "wikimedia.ch/$1",
  wmcl: w + "wikimediachile.cl/index.php?title=$1",
  wmcn: "cn" + wm,
  wmco: "co" + wm,
  wmcz: w + "wikimedia.cz/web/$1",
  wmdc: "wikimediadc.org/wiki/$1",
  securewikidc: "secure.wikidc.org/$1",
  wmde: "wikimedia.de/wiki/$1",
  wmdk: "dk" + wm,
  wmee: "ee" + wm,
  wmec: "ec" + wm,
  wmes: w + "wikimedia.es/wiki/$1",
  wmet: "ee" + wm,
  wmfdashboard: "outreachdashboard.wmflabs.org/$1",
  wmfi: "fi" + wm,
  wmfr: "wikimedia.fr/$1",
  wmge: "ge" + wm,
  wmhi: "hi" + wm,
  wmhk: "meta.wikimedia.org/wiki/Wikimedia_Hong_Kong",
  wmhu: "wikimedia.hu/wiki/$1",
  wmid: "id" + wm,
  wmil: w + "wikimedia.org.il/$1",
  wmin: "wiki.wikimedia.in/$1",
  wmit: "wiki.wikimedia.it/wiki/$1",
  wmke: "meta.wikimedia.org/wiki/Wikimedia_Kenya",
  wmmk: "mk" + wm,
  wmmx: "mx" + wm,
  wmnl: "nl" + wm,
  wmnyc: "nyc" + wm,
  wmno: "no" + wm,
  "wmpa-us": "pa-us" + wm,
  wmph: "meta.wikimedia.org/wiki/Wikimedia_Philippines",
  wmpl: "pl" + wm,
  wmpt: "pt" + wm,
  wmpunjabi: "punjabi" + wm,
  wmromd: "romd" + wm,
  wmrs: "rs" + wm,
  wmru: "ru" + wm,
  wmse: "se" + wm,
  wmsk: "wikimedia.sk/$1",
  wmtr: "tr" + wm,
  wmtw: "wikimedia.tw/wiki/index.php5/$1",
  wmua: "ua" + wm,
  wmuk: "wikimedia.org.uk/wiki/$1",
  wmve: "wikimedia.org.ve/wiki/$1",
  wmza: "wikimedia.org.za/wiki/$1",
  wm2005: "wikimania2005" + wm,
  wm2006: "wikimania2006" + wm,
  wm2007: "wikimania2007" + wm,
  wm2008: "wikimania2008" + wm,
  wm2009: "wikimania2009" + wm,
  wm2010: "wikimania2010" + wm,
  wm2011: "wikimania2011" + wm,
  wm2012: "wikimania2012" + wm,
  wm2013: "wikimania2013" + wm,
  wm2014: "wikimania2014" + wm,
  wm2015: "wikimania2015" + wm,
  wm2016: "wikimania2016" + wm,
  wm2017: "wikimania2017" + wm,
  wm2018: "wikimania2018" + wm,
  wmania: "wikimania" + wm,
  wikimania: "wikimania" + wm,
  wmteam: "wikimaniateam" + wm,
  wmfblog: "blog.wikimedia.org/$1",
  wmdeblog: "blog.wikimedia.de/$1",
  wookieepedia: "starwars.wikia.com/wiki/$1",
  wowwiki: w + "wowwiki.com/$1",
  wqy: "wqy.sourceforge.net/cgi-bin/index.cgi?$1",
  wurmpedia: "wurmpedia.com/index.php/$1",
  viaf: "viaf.org/viaf/$1",
  zrhwiki: w + "zrhwiki.ch/wiki/$1",
  zum: "wiki.zum.de/$1",
  zwiki: w + "zwiki.org/$1",
  meta: "meta" + wm,
  mediawiki: w + "mediawiki.org/wiki/$1",
  wikifunctions: w + "wikifunctions.org/wiki/$1",
  sep11: "sep11" + wp,
  minnan: "zh-min-nan" + wp,
  nb: "no" + wp,
  "zh-cfr": "zh-min-nan" + wp,
  "zh-cn": "zh" + wp,
  "zh-tw": "zh" + wp,
  nan: "zh-min-nan" + wp,
  vro: "fiu-vro" + wp,
  cmn: "zh" + wp,
  lzh: "zh-classical" + wp,
  rup: "roa-rup" + wp,
  gsw: "als" + wp,
  "be-tarask": "be-x-old" + wp,
  sgs: "bat-smg" + wp,
  egl: "eml" + wp,
  chapter: "en" + wm
};

const aliases$4 = {
  w: "wikipedia",
  wikt: "wiktionary",
  b: "wikibooks",
  n: "wikinews",
  q: "wikiquote",
  s: "wikisource",
  v: "wikiversity",
  voy: "wikivoyage",
  d: "wikidata",
  c: "commons",
  species: "wikispecies",
  f: "wikifunctions",
  mw: "mediawiki",
  mediawikiwiki: "mediawiki",
  m: "meta",
  metawiki: "meta",
  metawikimedia: "meta",
  metawikipedia: "meta",
  wmf: "foundation",
  wikimedia: "foundation",
  outreachwiki: "outreach"
};

const normalizeProject = (project) => {
  project = project.toLowerCase();
  return Object.hasOwn(aliases$4, project) ? aliases$4[project] : project;
};

class Link {
  #data;
  constructor(data) {
    this.#data = data;
  }
  text() {
    return this.#data.text;
  }
  json(size = "lg") {
    const json = structuredClone(this.#data);
    if (size === "xl") {
      return json;
    }
    delete json.wiki;
    return json;
  }
  wikitext() {
    let txt = this.#data.wiki || "";
    return txt;
  }
  page() {
    return this.#data.page || "";
  }
  anchor() {
    return this.#data.anchor || "";
  }
  // which wiki, for interwiki links
  wiki() {
    const { lang, project, prefix } = this.#data;
    return project || prefix || lang || "";
  }
  type() {
    return this.#data.type;
  }
  //create a url for any type of link
  href() {
    const { type, prefix, project, lang, site } = this.#data;
    if (type === "external") {
      return site || "";
    }
    let page = this.page();
    if (!prefix) {
      page = page.replace(/ /g, "_");
    }
    page = encodeURIComponent(page);
    let url = `./${page}`;
    if (type === "interwiki") {
      const wiki = normalizeProject(prefix || project || "wikipedia");
      if (!Object.hasOwn(interwiki, wiki)) {
        return "";
      }
      url = "http://" + interwiki[wiki];
      if (lang && !prefix) {
        url = url.replace("://en.", `://${lang}.`);
      }
      url = url.replace(/\$1/g, page);
    }
    if (this.anchor()) {
      url += "#" + encodeURIComponent(this.anchor().replace(/ /g, "_"));
    }
    return url;
  }
}

const wrappers = /* @__PURE__ */ new Map();
class WrapperArray extends Array {
  // map(), filter(), and slice() return ordinary arrays.
  static get [Symbol.species]() {
    return Array;
  }
}
const addMethods = (Collection, Item) => {
  for (let prototype = Item.prototype; prototype !== Object.prototype; prototype = Object.getPrototypeOf(prototype)) {
    Object.getOwnPropertyNames(prototype).forEach((name) => {
      const method = Object.getOwnPropertyDescriptor(prototype, name).value;
      if (name in Collection.prototype || typeof method !== "function") {
        return;
      }
      Object.defineProperty(Collection.prototype, name, {
        configurable: true,
        writable: true,
        value(...args) {
          return this.map((item) => item[name](...args));
        }
      });
    });
  }
};
const wrapMethods = (Collection, Item) => {
  wrappers.set(Collection, Item);
  addMethods(Collection, Item);
};
const refreshWrappers = () => {
  wrappers.forEach((Item, Collection) => {
    addMethods(Collection, Item);
  });
};

class Links extends WrapperArray {
  internal() {
    return this.filter((l) => l.type() === "internal");
  }
  external() {
    return this.filter((l) => l.type() === "external");
  }
  interwiki() {
    return this.filter((l) => l.type() === "interwiki");
  }
}
wrapMethods(Links, Link);

const blockJson = function(data, size = "lg") {
  const json = structuredClone(data);
  if (size === "xl") {
    return json;
  }
  if (!atLeast(size, "lg")) {
    return json.number === void 0 ? { text: json.text } : { text: json.text, number: json.number };
  }
  delete json.wiki;
  json.links?.forEach((link) => {
    delete link.wiki;
  });
  json.bolds?.forEach((span) => {
    delete span.wiki;
  });
  json.italics?.forEach((span) => {
    delete span.wiki;
  });
  return json;
};

const isUrl$1 = (str) => /^https?:\/\//i.test(str);
const fileOf = function(str) {
  if (!isUrl$1(str)) {
    return str;
  }
  const last = str.split("?")[0].split("/").pop() || "";
  return decodeURIComponent(last);
};

const server = "wikipedia.org";
const langProjects = /* @__PURE__ */ new Set([
  "wikipedia.org",
  "wiktionary.org",
  "wikibooks.org",
  "wikinews.org",
  "wikiquote.org",
  "wikisource.org",
  "wikiversity.org",
  "wikivoyage.org"
]);
const encodeTitle = function(file) {
  let title = file.replace(/^(image|file?):/i, "");
  title = title.charAt(0).toUpperCase() + title.substring(1);
  title = title.trim().replace(/ /g, "_");
  return title;
};
const makeSrc = function(file) {
  let title = encodeTitle(file);
  title = encodeURIComponent(title);
  return title;
};
const buckets = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920];
const toBucket = (size) => buckets.find((b) => b >= size) || null;
const toThumb = function(src, size) {
  const width = toBucket(size);
  const m = src.match(/^(https:\/\/upload\.wikimedia\.org\/[^/]+\/[^/]+)\/(.+\/([^/]+))$/);
  if (!width || !m) {
    return src;
  }
  const suffix = /\.svg$/i.test(m[3]) ? ".png" : "";
  return `${m[1]}/thumb/${m[2]}/${width}px-${m[3]}${suffix}`;
};
class Image {
  #data;
  #lang;
  #src = null;
  constructor(data, info = {}) {
    this.#data = data;
    this.#lang = info.lang || "en";
    if (info.domain && info.domain !== data.domain) {
      this.#data = { ...data, domain: info.domain };
    }
    const page = info.pageImage;
    if (page && isUrl$1(page) && encodeTitle(fileOf(page)) === encodeTitle(data.file || "")) {
      this.#src = page;
    }
  }
  get kind() {
    return "image";
  }
  file() {
    return this.#data.file || "";
  }
  alt() {
    let str = this.#data.alt || this.#data.file || "";
    str = str.replace(/^(file|image):/i, "");
    str = str.replace(/\.(jpg|jpeg|png|gif|svg)/i, "");
    return str.replace(/_/g, " ");
  }
  caption() {
    if (this.#data.caption) {
      return this.#data.caption.text;
    }
    return "";
  }
  links() {
    const arr = this.#data.caption?.links || [];
    return Links.from(arr.map((l) => new Link(l)));
  }
  // a direct upload.wikimedia.org url when the api gave us one, otherwise Special:Redirect/file,
  // which resolves both commons and wiki-local files, and picks the nearest thumbnail bucket for
  // ?width=. the image response allows any origin, though the redirect hop does not - so the
  // redirect form works in <img>, but not in a browser's fetch().
  url() {
    if (this.#src) {
      return this.#src;
    }
    let fileName = makeSrc(this.file());
    let domain = this.#data.domain || server;
    if (langProjects.has(domain)) {
      domain = `${this.#lang}.${domain}`;
    }
    let path = `wiki/Special:Redirect/file`;
    return `https://${domain}/${path}/${fileName}`;
  }
  src() {
    return this.url();
  }
  // both forms land on the same server-side thumbnail bucket
  thumbnail(size = 300) {
    if (this.#src) {
      return toThumb(this.#src, size);
    }
    return this.url() + "?width=" + size;
  }
  format() {
    let arr = this.file().split(".");
    if (arr.at(-1)) {
      return arr.at(-1).toLowerCase();
    }
    return null;
  }
  // { text, file, url, alt? } from md. the caption is the text - its links and formatting sit beside the file at lg
  json(size = "lg") {
    const data = () => {
      const json = structuredClone(this.#data);
      json.url = this.url();
      delete json.domain;
      delete json.wiki;
      delete json.caption;
      if (this.#data.caption) {
        const caption = blockJson(this.#data.caption, size);
        delete caption.text;
        delete caption.wiki;
        if (caption.images && size !== "xl") {
          caption.images = caption.images.map((img) => new Image(img, { lang: this.#lang }).json(size));
        }
        Object.assign(json, caption);
      }
      return json;
    };
    return partJson(this.text(), size, data, this.wikitext());
  }
  // an image reads as its caption
  text() {
    return this.caption();
  }
  wikitext() {
    return this.#data.wiki || "";
  }
}

class Images extends WrapperArray {
}
wrapMethods(Images, Image);

const registry = {};

class Block {
  #data;
  constructor(data) {
    this.#data = data;
  }
  links() {
    const items = this.#data.links || [];
    return Links.from(items.map((item) => new Link(item)));
  }
  // inline [[File:..]] images, removed from the text. the lang-specific url needs the section's info
  images() {
    const items = this.#data.images || [];
    return Images.from(items.map((item) => new Image(item)));
  }
  // the templates that sit in this text, in order - a sentence's, a list item's, a table cell's, or a field's
  templates() {
    const items = (this.#data.templates || []).filter((t) => !t.format);
    return registry.Templates.from(items.map((item) => new registry.Template(item)));
  }
  // the references that sit in this text, in order
  references() {
    const items = (this.#data.templates || []).filter((t) => Boolean(t.format));
    return registry.References.from(items.map((item) => new registry.Reference(item)));
  }
  bolds() {
    return this.#data.bolds || [];
  }
  italics() {
    return this.#data.italics || [];
  }
  text() {
    return this.#data.text || "";
  }
  // the value a template handler parsed, or null
  number() {
    return this.#data.number ?? null;
  }
  // links, formatting and images arrive at lg. a parsed number is data, and stays at every size
  json(size = "lg") {
    const json = blockJson(this.#data, size);
    if (json.images && size !== "xl") {
      json.images = this.images().map((image) => image.json(size));
    }
    return json;
  }
  wikitext() {
    return this.#data.wiki || "";
  }
}

class Blocks extends WrapperArray {
  links() {
    const links = this.flatMap((item) => item.links());
    return Links.from(links);
  }
  images() {
    return Images.from(this.flatMap((item) => item.images()));
  }
  templates() {
    return registry.Templates.from(this.flatMap((item) => item.templates()));
  }
  references() {
    return registry.References.from(this.flatMap((item) => item.references()));
  }
}
wrapMethods(Blocks, Block);

const languages$1 = {
  en: ["English", "English"],
  //7,258,481
  ceb: ["Cebuano", "Cebuano"],
  //6,116,168
  de: ["Deutsch", "German"],
  //3,163,134
  fr: ["Fran\xE7ais", "French"],
  //2,787,822
  sv: ["Svenska", "Swedish"],
  //2,629,703
  nl: ["Nederlands", "Dutch"],
  //2,230,991
  es: ["Espa\xF1ol", "Spanish"],
  //2,147,473
  ru: ["\u0420\u0443\u0441\u0441\u043A\u0438\u0439", "Russian"],
  //2,126,383
  it: ["Italiano", "Italian"],
  //1,993,801
  pl: ["Polski", "Polish"],
  //1,713,356
  arz: ["\u0645\u0635\u0631\u0649", "Egyptian Arabic"],
  //1,634,014
  zh: ["\u4E2D\u6587", "Chinese"],
  //1,564,117
  ja: ["\u65E5\u672C\u8A9E", "Japanese"],
  //1,525,752
  uk: ["\u0423\u043A\u0440\u0430\u0457\u043D\u0441\u044C\u043A\u0430", "Ukrainian"],
  //1,440,177
  ar: ["\u0627\u0644\u0639\u0631\u0628\u064A\u0629", "Arabic"],
  //1,338,897
  vi: ["Ti\u1EBFng Vi\u1EC7t", "Vietnamese"],
  //1,305,558
  war: ["Winaray", "Waray-Waray"],
  //1,267,055
  pt: ["Portugu\xEAs", "Portuguese"],
  //1,187,215
  fa: ["\u0641\u0627\u0631\u0633\u06CC", "Persian"],
  //1,100,803
  ce: ["\u041D\u043E\u0445\u0447\u0438\u0439\u043D", "Chechen"],
  //871,389
  ca: ["Catal\xE0", "Catalan"],
  //807,343
  id: ["Bahasa Indonesia", "Indonesian"],
  //803,239
  ko: ["\uD55C\uAD6D\uC5B4", "Korean"],
  //770,190
  sr: ["\u0441\u0440\u043F\u0441\u043A\u0438 / srpski", "Serbian"],
  //710,504
  tr: ["T\xFCrk\xE7e", "Turkish"],
  //709,828
  tt: ["\u0442\u0430\u0442\u0430\u0440\u0447\u0430 / tatar\xE7a", "Tatar"],
  //709,290
  ur: ["\u0627\u0631\u062F\u0648", "Urdu"],
  //707,266
  no: ["Norsk", "Norwegian"],
  //694,216
  fi: ["Suomi", "Finnish"],
  //627,755
  cs: ["\u010De\u0161tina", "Czech"],
  //600,997
  hu: ["Magyar", "Hungarian"],
  //575,880
  ro: ["Rom\xE2n\u0103", "Romanian"],
  //550,339
  eu: ["Euskara", "Basque"],
  //499,833
  sh: ["srpskohrvatski / \u0441\u0440\u043F\u0441\u043A\u043E\u0445\u0440\u0432\u0430\u0442\u0441\u043A\u0438", "Serbo-Croatian"],
  //461,986
  ms: ["Bahasa Melayu", "Malay"],
  //445,221
  nan: ["\u95A9\u5357\u8A9E / B\xE2n-l\xE2m-g\xED", "Min Nan"],
  //434,698
  he: ["\u05E2\u05D1\u05E8\u05D9\u05EA", "Hebrew"],
  //407,991
  eo: ["Esperanto", "Esperanto"],
  //390,357
  uz: ["o\u02BBzbekcha / \u045E\u0437\u0431\u0435\u043A\u0447\u0430", "Uzbek"],
  //371,458
  hy: ["\u0540\u0561\u0575\u0565\u0580\u0565\u0576", "Armenian"],
  //333,028
  da: ["Dansk", "Danish"],
  //316,556
  bg: ["\u0411\u044A\u043B\u0433\u0430\u0440\u0441\u043A\u0438", "Bulgarian"],
  //312,856
  simple: ["Simple English", "Simple English"],
  //286,149
  cy: ["Cymraeg", "Welsh"],
  //284,837
  el: ["\u0395\u03BB\u03BB\u03B7\u03BD\u03B9\u03BA\u03AC", "Greek"],
  //275,010
  be: ["\u0411\u0435\u043B\u0430\u0440\u0443\u0441\u043A\u0430\u044F", "Belarusian"],
  //270,004
  et: ["Eesti", "Estonian"],
  //262,728
  sk: ["Sloven\u010Dina", "Slovak"],
  //262,073
  gl: ["Galego", "Galician"],
  //247,517
  kk: ["\u049A\u0430\u0437\u0430\u049B\u0448\u0430", "Kazakh"],
  //245,895
  azb: ["\u062A\u06C6\u0631\u06A9\u062C\u0647", "South Azerbaijani"],
  //244,936
  hr: ["Hrvatski", "Croatian"],
  //236,268
  min: ["Minangkabau", "Minangkabau"],
  //230,000
  lt: ["Lietuvi\u0173", "Lithuanian"],
  //227,179
  az: ["Az\u0259rbaycanca", "Azerbaijani"],
  //218,890
  ka: ["\u10E5\u10D0\u10E0\u10D7\u10E3\u10DA\u10D8", "Georgian"],
  //201,021
  sl: ["Sloven\u0161\u010Dina", "Slovene"],
  //199,465
  bn: ["\u09AC\u09BE\u0982\u09B2\u09BE", "Bengali"],
  //192,377
  ta: ["\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD", "Tamil"],
  //191,754
  th: ["\u0E44\u0E17\u0E22", "Thai"],
  //189,430
  lld: ["Ladin", "Ladin"],
  //183,228
  nn: ["norsk nynorsk", "Norwegian Nynorsk"],
  //181,275
  hi: ["\u0939\u093F\u0928\u094D\u0926\u0940", "Hindi"],
  //172,229
  mk: ["\u041C\u0430\u043A\u0435\u0434\u043E\u043D\u0441\u043A\u0438", "Macedonian"],
  //165,935
  yue: ["\u7CB5\u8A9E", "Cantonese"],
  //154,465
  lv: ["Latvie\u0161u", "Latvian"],
  //146,815
  af: ["Afrikaans", "Afrikaans"],
  //142,988
  la: ["Latina", "Latin"],
  //142,637
  ast: ["Asturianu", "Asturian"],
  //141,718
  sw: ["Kiswahili", "Swahili"],
  //132,434
  te: ["\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41", "Telugu"],
  //130,263
  ha: ["Hausa", "Hausa"],
  //121,582
  tg: ["\u0422\u043E\u04B7\u0438\u043A\u04E3", "Tajik"],
  //119,500
  my: ["\u1019\u103C\u1014\u103A\u1019\u102C\u1018\u102C\u101E\u102C", "Burmese"],
  //113,332
  sq: ["Shqip", "Albanian"],
  //106,386
  mg: ["Malagasy", "Malagasy"],
  //104,258
  mr: ["\u092E\u0930\u093E\u0920\u0940", "Marathi"],
  //103,935
  bs: ["Bosanski", "Bosnian"],
  //98,990
  ku: ["Kurd\xEE", "Kurdish"],
  //92,204
  br: ["Brezhoneg", "Breton"],
  //91,927
  "be-tarask": ["\u0431\u0435\u043B\u0430\u0440\u0443\u0441\u043A\u0430\u044F (\u0442\u0430\u0440\u0430\u0448\u043A\u0435\u0432\u0456\u0446\u0430)", "Belarusian (Tara\u0161kievica)"],
  //91,520
  oc: ["Occitan", "Occitan"],
  //91,010
  ml: ["\u0D2E\u0D32\u0D2F\u0D3E\u0D33\u0D02", "Malayalam"],
  //89,311
  an: ["Aragon\xE9s", "Aragonese"],
  //88,179
  nds: ["Plattd\xFC\xFCtsch", "Low German"],
  //85,979
  ckb: ["\u06A9\u0648\u0631\u062F\u06CC", "Sorani"],
  //85,191
  lmo: ["lombard", "Lombard"],
  //80,357
  ky: ["\u043A\u044B\u0440\u0433\u044B\u0437\u0447\u0430", "Kyrgyz"],
  //76,658
  mzn: ["\u0645\u0627\u0632\u0650\u0631\u0648\u0646\u06CC", "Mazandarani"],
  //76,200
  pnb: ["\u067E\u0646\u062C\u0627\u0628\u06CC", "Western Panjabi"],
  //75,796
  jv: ["Jawa", "Javanese"],
  //75,600
  new: ["\u0928\u0947\u092A\u093E\u0932 \u092D\u093E\u0937\u093E", "Newar"],
  //75,049
  ht: ["Krey\xF2l ayisyen", "Haitian Creole"],
  //72,133
  pms: ["Piemont\xE8is", "Piedmontese"],
  //71,567
  vec: ["V\xE8neto", "Venetian"],
  //69,633
  lb: ["L\xEBtzebuergesch", "Luxembourgish"],
  //68,143
  io: ["Ido", "Ido"],
  //65,194
  ga: ["Gaeilge", "Irish"],
  //64,569
  ba: ["\u0431\u0430\u0448\u04A1\u043E\u0440\u0442\u0441\u0430", "Bashkir"],
  //64,314
  su: ["Sunda", "Sundanese"],
  //63,006
  szl: ["\u015Bl\u016Fnski", "Silesian"],
  //61,654
  fy: ["Frysk", "Western Frisian"],
  //61,155
  is: ["\xCDslenska", "Icelandic"],
  //60,600
  pa: ["\u0A2A\u0A70\u0A1C\u0A3E\u0A2C\u0A40", "Punjabi"],
  //59,766
  cv: ["\u0447\u04D1\u0432\u0430\u0448\u043B\u0430", "Chuvash"],
  //59,270
  vo: ["Volap\xFCk", "Volap\xFCk"],
  //57,463
  tl: ["Tagalog", "Tagalog"],
  //50,762
  ig: ["Igbo", "Igbo"],
  //49,274
  wuu: ["\u5434\u8BED", "Wu"],
  //48,494
  glk: ["\u06AF\u06CC\u0644\u06A9\u06CC", "Gilaki"],
  //48,310
  shn: ["\u1010\u1086\u1038", "Shan"],
  //46,151
  diq: ["Zazaki", "Dimli"],
  //44,456
  yo: ["Yor\xF9b\xE1", "Yoruba"],
  //41,394
  ban: ["Basa Bali", "Balinese"],
  //39,490
  kn: ["\u0C95\u0CA8\u0CCD\u0CA8\u0CA1", "Kannada"],
  //34,889
  sco: ["Scots", "Scots"],
  //34,220
  kaa: ["Qaraqalpaqsha", "Karakalpak"],
  //33,712
  gsw: ["Alemannisch", "Swiss German"],
  //31,849
  gu: ["\u0A97\u0AC1\u0A9C\u0AB0\u0ABE\u0AA4\u0AC0", "Gujarati"],
  //30,940
  ia: ["Interlingua", "Interlingua"],
  //30,441
  ne: ["\u0928\u0947\u092A\u093E\u0932\u0940", "Nepali"],
  //30,070
  avk: ["Kotava", "Kotava"],
  //29,905
  crh: ["q\u0131r\u0131mtatarca", "Crimean Tatar"],
  //29,772
  mn: ["\u041C\u043E\u043D\u0433\u043E\u043B", "Mongolian"],
  //28,639
  bar: ["Boarisch", "Bavarian"],
  //27,234
  scn: ["Sicilianu", "Sicilian"],
  //26,361
  as: ["\u0985\u09B8\u09AE\u09C0\u09AF\u09BC\u09BE", "Assamese"],
  //26,040
  si: ["\u0DC3\u0DD2\u0D82\u0DC4\u0DBD", "Sinhala"],
  //25,824
  skr: ["\u0633\u0631\u0627\u0626\u06CC\u06A9\u06CC", "Saraiki"],
  //25,165
  bpy: ["\u09AC\u09BF\u09B7\u09CD\u09A3\u09C1\u09AA\u09CD\u09B0\u09BF\u09AF\u09BC\u09BE \u09AE\u09A3\u09BF\u09AA\u09C1\u09B0\u09C0", "Bishnupriya Manipuri"],
  //25,097
  qu: ["Runa Simi", "Quechua"],
  //24,665
  sd: ["\u0633\u0646\u068C\u064A", "Sindhi"],
  //23,257
  ff: ["Fulfulde", "Fula"],
  //22,699
  nv: ["Din\xE9 bizaad", "Navajo"],
  //22,668
  bcl: ["Bikol Central", "Bikol"],
  //22,657
  xmf: ["\u10DB\u10D0\u10E0\u10D2\u10D0\u10DA\u10E3\u10E0\u10D8", "Mingrelian"],
  //22,505
  os: ["\u0438\u0440\u043E\u043D", "Ossetian"],
  //21,761
  frr: ["Nordfriisk", "North Frisian"],
  //21,628
  ps: ["\u067E\u069A\u062A\u0648", "Pashto"],
  //21,360
  or: ["\u0B13\u0B21\u0B3C\u0B3F\u0B06", "Odia"],
  //21,181
  ary: ["\u0627\u0644\u062F\u0627\u0631\u062C\u0629", "Moroccan Arabic"],
  //20,520
  tum: ["chiTumbuka", "Tumbuka"],
  //18,920
  sah: ["\u0441\u0430\u0445\u0430 \u0442\u044B\u043B\u0430", "Sakha"],
  //18,288
  sgs: ["\u017Eemait\u0117\u0161ka", "Samogitian"],
  //17,276
  cdo: ["\u95A9\u6771\u8A9E / M\xECng-d\u0115\u0324ng-ng\u1E73\u0304", "Min Dong Chinese"],
  //16,773
  sat: ["\u1C65\u1C5F\u1C71\u1C5B\u1C5F\u1C72\u1C64", "Santali"],
  //16,108
  gd: ["G\xE0idhlig", "Scottish Gaelic"],
  //16,044
  bug: ["Basa Ugi", "Buginese"],
  //15,976
  yi: ["\u05D9\u05D9\u05B4\u05D3\u05D9\u05E9", "Yiddish"],
  //15,822
  am: ["\u12A0\u121B\u122D\u129B", "Amharic"],
  //15,735
  ilo: ["Ilokano", "Ilokano"],
  //15,527
  li: ["Limburgs", "Limburgian"],
  //15,222
  gor: ["Bahasa Hulontalo", "Gorontalo"],
  //15,150
  hyw: ["\u0531\u0580\u0565\u0582\u0574\u057F\u0561\u0570\u0561\u0575\u0565\u0580\u0567\u0576", "Western Armenian"],
  //15,110
  nap: ["Napulitano", "Neapolitan"],
  //15,024
  lzh: ["\u6587\u8A00", "Classical Chinese"],
  //14,799
  dag: ["dagbanli", "Dagbani"],
  //14,547
  mai: ["\u092E\u0948\u0925\u093F\u0932\u0940", "Maithili"],
  //14,372
  eml: ["emili\xE0n e rumagn\xF2l", "Emilian-Romagnol"],
  //14,347
  hsb: ["hornjoserbsce", "Upper Sorbian"],
  //14,298
  fo: ["F\xF8royskt", "Faroese"],
  //14,219
  so: ["Soomaaliga", "Somali"],
  //14,175
  "map-bms": ["Basa Banyumasan", "Banyumasan"],
  //13,981
  ie: ["Interlingue", "Interlingue"],
  //13,831
  ace: ["Ac\xE8h", "Acehnese"],
  //13,083
  wa: ["Walon", "Walloon"],
  //13,042
  zu: ["isiZulu", "Zulu"],
  //13,006
  km: ["\u1797\u17B6\u179F\u17B6\u1781\u17D2\u1798\u17C2\u179A", "Khmer"],
  //12,935
  sa: ["\u0938\u0902\u0938\u094D\u0915\u0943\u0924\u092E\u094D", "Sanskrit"],
  //12,587
  hif: ["Fiji Hindi", "Fiji Hindi"],
  //12,507
  bjn: ["Banjar", "Banjar"],
  //12,482
  zgh: ["\u2D5C\u2D30\u2D4E\u2D30\u2D63\u2D49\u2D56\u2D5C \u2D5C\u2D30\u2D4F\u2D30\u2D61\u2D30\u2D62\u2D5C", "Moroccan Amazigh"],
  //12,301
  ks: ["\u06A9\u0672\u0634\u064F\u0631", "Kashmiri"],
  //11,915
  sn: ["chiShona", "Shona"],
  //11,857
  lij: ["Ligure", "Ligurian"],
  //11,642
  mhr: ["\u043E\u043B\u044B\u043A \u043C\u0430\u0440\u0438\u0439", "Meadow Mari"],
  //11,328
  shi: ["Tacl\u1E25it", "Tachelhit"],
  //10,894
  rw: ["Ikinyarwanda", "Kinyarwanda"],
  //10,679
  mni: ["\uABC3\uABE4\uABC7\uABE9 \uABC2\uABE3\uABDF", "Meitei"],
  //10,531
  hak: ["\u5BA2\u5BB6\u8A9E / Hak-k\xE2-ng\xEE", "Hakka"],
  //10,511
  mrj: ["\u043A\u044B\u0440\u044B\u043A \u043C\u0430\u0440\u044B", "Hill Mari"],
  //10,437
  tly: ["tol\u0131\u015Fi", "Talysh"],
  //10,251
  pam: ["Kapampangan", "Kapampangan"],
  //10,221
  ug: ["\u0626\u06C7\u064A\u063A\u06C7\u0631\u0686\u06D5 / Uyghurche", "Uyghur"],
  //9,765
  co: ["Corsu", "Corsican"],
  //9,591
  "roa-tara": ["tarand\xEDne", "Tarantino"],
  //9,508
  bh: ["\u092D\u094B\u091C\u092A\u0941\u0930\u0940", "Bihari"],
  //9,376
  nso: ["Sesotho sa Leboa", "Northern Sotho"],
  //9,137
  vls: ["West-Vlams", "West Flemish"],
  //8,381
  bo: ["\u0F56\u0F7C\u0F51\u0F0B\u0F61\u0F72\u0F42", "Tibetan"],
  //8,114
  "nds-nl": ["Nedersaksies", "Dutch Low Saxon"],
  //8,110
  mt: ["Malti", "Maltese"],
  //8,073
  mi: ["M\u0101ori", "M\u0101ori"],
  //8,068
  se: ["Davvis\xE1megiella", "Northern Sami"],
  //7,919
  myv: ["\u044D\u0440\u0437\u044F\u043D\u044C", "Erzya"],
  //7,876
  sc: ["Sardu", "Sardinian"],
  //7,858
  mdf: ["\u043C\u043E\u043A\u0448\u0435\u043D\u044C", "Moksha"],
  //7,630
  rue: ["\u0440\u0443\u0441\u0438\u043D\u044C\u0441\u043A\u044B\u0439", "Rusyn"],
  //7,536
  zea: ["Ze\xEAuws", "Zeelandic"],
  //7,456
  tk: ["T\xFCrkmen\xE7e", "Turkmen"],
  //7,352
  kw: ["kernowek", "Cornish"],
  //7,285
  kab: ["Taqbaylit", "Kabyle"],
  //7,204
  gv: ["Gaelg", "Manx"],
  //7,142
  vep: ["veps\xE4n kel\u2019", "Vepsian"],
  //7,111
  vro: ["v\xF5ro", "V\xF5ro"],
  //6,929
  gan: ["\u8D1B\u8A9E", "Gan Chinese"],
  //6,823
  smn: ["anar\xE2\u0161kiel\xE2", "Inari Sami"],
  //6,753
  ab: ["\u0430\u0525\u0441\u0448\u04D9\u0430", "Abkhazian"],
  //6,750
  pcd: ["Picard", "Picard"],
  //6,160
  tn: ["Setswana", "Tswana"],
  //6,118
  fur: ["Furlan", "Friulian"],
  //6,071
  gn: ["Ava\xF1e'\u1EBD", "Guarani"],
  //6,036
  udm: ["\u0423\u0434\u043C\u0443\u0440\u0442", "Udmurt"],
  //5,918
  csb: ["Kasz\xEBbsczi", "Kashubian"],
  //5,891
  lg: ["Luganda", "Ganda"],
  //5,883
  frp: ["arpetan", "Arpitan"],
  //5,840
  kv: ["\u041A\u043E\u043C\u0438", "Komi"],
  //5,831
  pap: ["Papiamentu", "Papiamentu"],
  //5,820
  gpe: ["Ghanaian Pidgin", "Ghanaian Pidgin"],
  //5,795
  lo: ["\u0EA5\u0EB2\u0EA7", "Lao"],
  //5,649
  mad: ["Madhur\xE2", "Madurese"],
  //5,612
  fon: ["f\u0254\u0300ngb\xE8", "Fon"],
  //5,608
  ang: ["\xC6nglisc", "Old English"],
  //5,319
  ay: ["Aymar aru", "Aymara"],
  //5,296
  ln: ["Ling\xE1la", "Lingala"],
  //5,263
  olo: ["livvinkarjala", "Livvi-Karelian"],
  //5,179
  nrm: ["Nouormand", "Norman"],
  //5,059
  mnw: ["\u1018\u102C\u101E\u102C\u1019\u1014\u103A", "Mon"],
  //4,944
  tok: ["toki pona", "Toki Pona"],
  //4,850
  tw: ["Twi", "Twi"],
  //4,744
  lfn: ["Lingua Franca Nova", "Lingua Franca Nova 2"],
  //4,689
  lez: ["\u043B\u0435\u0437\u0433\u0438", "Lezgian"],
  //4,498
  mwl: ["Mirand\xE9s", "Mirandese"],
  //4,354
  ext: ["Estreme\xF1u", "Extremaduran"],
  //4,298
  stq: ["Seeltersk", "Saterland Frisian"],
  //4,198
  tyv: ["\u0442\u044B\u0432\u0430 \u0434\u044B\u043B", "Tuvan"],
  //4,126
  lad: ["Ladino", "Ladino"],
  //4,098
  av: ["\u0410\u0432\u0430\u0440", "Avaric"],
  //4,017
  tcy: ["\u0CA4\u0CC1\u0CB3\u0CC1", "Tulu"],
  //4,011
  rm: ["Rumantsch", "Romansh"],
  //3,897
  mag: ["\u092E\u0917\u0939\u0940", "Magahi"],
  //3,825
  dty: ["\u0921\u094B\u091F\u0947\u0932\u0940", "Doteli"],
  //3,815
  gom: ["\u0917\u094B\u0902\u092F\u091A\u0940 \u0915\u094B\u0902\u0915\u0923\u0940 / G\xF5ychi Konknni", "Goan Konkani"],
  //3,644
  dga: ["Dagaare", "Dagaare"],
  //3,478
  koi: ["\u043F\u0435\u0440\u0435\u043C \u043A\u043E\u043C\u0438", "Komi-Permyak"],
  //3,471
  dsb: ["Dolnoserbski", "Lower Sorbian"],
  //3,458
  bew: ["Betawi", "Betawi"],
  //3,349
  dv: ["\u078B\u07A8\u0788\u07AC\u0780\u07A8\u0784\u07A6\u0790\u07B0", "Divehi"],
  //3,235
  blk: ["\u1015\u1021\u102D\u102F\u101D\u103A\u108F\u1018\u102C\u108F\u101E\u102C\u108F", "Pa'O"],
  //3,155
  krc: ["\u043A\u044A\u0430\u0440\u0430\u0447\u0430\u0439-\u043C\u0430\u043B\u043A\u044A\u0430\u0440", "Karachay-Balkar"],
  //3,120
  ksh: ["Ripoarisch", "Ripuarian"],
  //3,038
  za: ["Vahcuengh", "Zhuang"],
  //3,026
  awa: ["\u0905\u0935\u0927\u0940", "Awadhi"],
  //3,022
  gag: ["Gagauz", "Gagauz"],
  //3,009
  bxr: ["\u0411\u0443\u0440\u044F\u0430\u0434", "Buriat"],
  //2,919
  ki: ["G\u0129k\u0169y\u0169", "Kikuyu"],
  //2,918
  kge: ["Kumoring", "Komering"],
  //2,910
  haw: ["Hawai\u02BBi", "Hawaiian"],
  //2,900
  "cbk-zam": ["Chavacano de Zamboanga", "Zamboanga Chavacano"],
  //2,877
  pfl: ["P\xE4lzisch", "Palatinate German"],
  //2,866
  szy: ["Sakizaya", "Sakizaya"],
  //2,760
  pag: ["Pangasinan", "Pangasinan"],
  //2,654
  iba: ["Jaku Iban", "Iban"],
  //2,615
  xh: ["isiXhosa", "Xhosa"],
  //2,604
  tay: ["Tayal", "Atayal"],
  //2,587
  inh: ["\u0433\u04C0\u0430\u043B\u0433\u04C0\u0430\u0439", "Ingush"],
  //2,561
  st: ["Sesotho", "Sotho"],
  //2,250
  kcg: ["Tyap", "Tyap"],
  //2,177
  knc: ["Yerwa Kanuri", "Central Kanuri"],
  //2,149
  pdc: ["Deitsch", "Pennsylvania German"],
  //2,132
  atj: ["Atikamekw", "Atikamekw"],
  //2,083
  nov: ["Novial", "Novial"],
  //2,068
  kai: ["Karai-karai", "Karai-Karai"],
  //2,066
  kg: ["Kongo", "Kongo"],
  //2,052
  dtp: ["Kadazandusun", "Central Dusun"],
  //2,048
  to: ["lea faka-Tonga", "Tongan"],
  //2,047
  rki: ["\u101B\u1001\u102D\u102F\u1004\u103A", "Rakhine"],
  //2,008
  tet: ["Tetun", "Tetum"],
  //2,008
  om: ["Oromoo", "Oromo"],
  //1,971
  arc: ["\u0710\u072A\u0721\u071D\u0710", "Aramaic"],
  //1,920
  igl: ["Igala", "Igala"],
  //1,850
  nia: ["Li Niha", "Nias"],
  //1,826
  fat: ["mfantse", "Fante"],
  //1,802
  isv: ["med\u017Euslovjansky", "Interslavic"],
  //1,789
  wo: ["Wolof", "Wolof"],
  //1,742
  fj: ["Na Vosa Vakaviti", "Fijian"],
  //1,729
  jam: ["Patois", "Jamaican"],
  //1,721
  pcm: ["Naij\xE1", "Nigerian Pidgin"],
  //1,721
  kbp: ["Kab\u0269y\u025B", "Kabiye"],
  //1,716
  guw: ["gungbe", "Gun"],
  //1,702
  anp: ["\u0905\u0902\u0917\u093F\u0915\u093E", "Angika"],
  //1,697
  kbd: ["\u0430\u0434\u044B\u0433\u044D\u0431\u0437\u044D", "Kabardian Circassian"],
  //1,675
  rsk: ["\u0440\u0443\u0441\u043A\u0438", "Pannonian Rusyn"],
  //1,644
  nqo: ["\u07D2\u07DE\u07CF", "N'Ko"],
  //1,622
  xal: ["\u0425\u0430\u043B\u044C\u043C\u0433", "Kalmyk"],
  //1,578
  bi: ["Bislama", "Bislama"],
  //1,515
  cu: ["\u0441\u043B\u043E\u0432\u0463\u043D\u044C\u0441\u043A\u044A / \u2C14\u2C0E\u2C11\u2C02\u2C21\u2C10\u2C20\u2C14\u2C0D\u2C1F", "Church Slavonic"],
  //1,514
  bbc: ["Batak Toba", "Toba Batak"],
  //1,505
  nah: ["N\u0101huatl", "Nahuatl"],
  //1,427
  ee: ["e\u028Begbe", "Ewe"],
  //1,421
  tpi: ["Tok Pisin", "Tok Pisin"],
  //1,417
  rup: ["arm\xE3neashti", "Aromanian"],
  //1,390
  gur: ["farefare", "Guren\u025B"],
  //1,385
  kus: ["K\u028Bsaal", "Kusaal"],
  //1,381
  jbo: ["la .lojban.", "Lojban"],
  //1,367
  ts: ["Xitsonga", "Tsonga"],
  //1,329
  mos: ["moore", "Moor\xE9"],
  //1,326
  ty: ["reo tahiti", "Tahitian"],
  //1,251
  syl: ["\uA80D\uA824\uA81F\uA810\uA824", "Sylheti"],
  //1,238
  btm: ["Batak Mandailing", "Mandailing"],
  //1,237
  nup: ["Nupe", "Nupe"],
  //1,233
  sm: ["Gagana Samoa", "Samoan"],
  //1,208
  trv: ["Seediq", "Seediq"],
  //1,201
  ss: ["SiSwati", "Swati"],
  //1,195
  ltg: ["latga\u013Cu", "Latgalian"],
  //1,163
  ny: ["Chi-Chewa", "Chichewa"],
  //1,160
  ami: ["Pangcah", "Amis"],
  //1,143
  srn: ["Sranantongo", "Sranan"],
  //1,135
  alt: ["\u0430\u043B\u0442\u0430\u0439 \u0442\u0438\u043B", "Altai"],
  //1,116
  gcr: ["kriy\xF2l gwiyannen", "Guianan Creole"],
  //1,077
  lbe: ["\u043B\u0430\u043A\u043A\u0443", "Lak"],
  //1,054
  got: ["\u{10332}\u{1033F}\u{10344}\u{10339}\u{10343}\u{1033A}", "Gothic"],
  //1,038
  chr: ["\u13E3\u13B3\u13A9", "Cherokee"],
  //999
  bm: ["Bamanankan", "Bambara"],
  //930
  ve: ["Tshivenda", "Venda"],
  //929
  rmy: ["romani \u010Dhib", "Romani"],
  //758
  rn: ["ikirundi", "Kirundi"],
  //729
  chy: ["Tsets\xEAhest\xE2hese", "Cheyenne"],
  //719
  guc: ["wayuunaiki", "Wayuu"],
  //718
  pnt: ["\u03A0\u03BF\u03BD\u03C4\u03B9\u03B1\u03BA\u03AC", "Pontic"],
  //681
  ady: ["\u0430\u0434\u044B\u0433\u0430\u0431\u0437\u044D", "Adyghe"],
  //649
  ik: ["I\xF1upiatun", "Inupiak"],
  //599
  ch: ["Chamoru", "Chamorro"],
  //582
  bol: ["b\xF2o p\xECkk\xE0", "Bole"],
  //498
  tdd: ["\u1956\u196D\u1970 \u1956\u196C\u1972 \u1951\u1968\u1952\u1970", "Tai N\xFCa"],
  //462
  ann: ["Obolo", "Obolo"],
  //437
  iu: ["\u1403\u14C4\u1483\u144E\u1450\u1466 / inuktitut", "Inuktitut"],
  //424
  dz: ["\u0F47\u0F7C\u0F44\u0F0B\u0F41", "Dzongkha"],
  //386
  pwn: ["pinayuanan", "Paiwan"],
  //377
  sg: ["S\xE4ng\xF6", "Sango"],
  //376
  ti: ["\u1275\u130D\u122D\u129B", "Tigrinya"],
  //374
  din: ["Thu\u0254\u014Bj\xE4\u014B", "Dinka"],
  //339
  nr: ["isiNdebele seSewula", "South Ndebele"],
  //338
  kaj: ["Jju", "Jju"],
  //304
  pi: ["\u092A\u093E\u0932\u093F", "Pali"],
  //302
  bdr: ["Bajau Sama", "West Coast Bajau"],
  //298
  ppl: ["Nawat", "Pipil"],
  //265
  tig: ["\u1275\u130D\u122C", "Tigre"],
  //120
  ng: ["Oshiwambo", "Ndonga"],
  //8
  cho: ["Chahta anumpa", "Choctaw"],
  //6
  mh: ["Ebon", "Marshallese"],
  //4
  kj: ["Kwanyama", "Kuanyama"],
  //4
  ii: ["\uA187\uA259", "Sichuan Yi"],
  //3
  ho: ["Hiri Motu", "Hiri Motu"],
  //3
  lrc: ["\u0644\u06CA\u0631\u06CC \u0634\u0648\u0645\u0627\u0644\u06CC", "Northern Luri"],
  //1
  mus: ["Mvskoke", "Creek"],
  //1
  na: ["Dorerin Naoero", "Nauruan"],
  //0
  ak: ["Akan", "Akan"],
  //0
  kl: ["Kalaallisut", "Greenlandic"],
  //0
  cr: ["N\u0113hiyaw\u0113win / \u14C0\u1426\u1403\u152D\u140D\u140F\u1423", "Cree"],
  //0
  pih: ["Norfuk / Pitkern", "Norfolk"],
  //0
  aa: ["Qaf\xE1r af", "Afar"],
  //0
  hz: ["Otsiherero", "Herero"],
  //0
  kr: ["Kanuri", "Kanuri"],
  //0
  // - closed wikis, legacy interwiki aliases, and names used by {{in lang}} -
  als: ["Alemannisch", "Alemannic"],
  "az-arab": ["", "South Azerbaijani"],
  "bat-smg": ["\u017Demait\u0117\u0161ka", "Samogitian"],
  "be-x-old": ["\u0411\u0435\u043B\u0430\u0440\u0443\u0441\u043A\u0430\u044F (\u0442\u0430\u0440\u0430\u0448\u043A\u0435\u0432\u0456\u0446\u0430)", "Belarusian (Tara\u0161kievica)"],
  "ca-valencia": ["", "Valencian"],
  "de-at": ["\xD6sterreichisches Deutsch", "Austrian German"],
  "de-ch": ["Schweizer Hochdeutsch", "Swiss Standard German"],
  egy: ["", "Egyptian"],
  "en-emodeng": ["", "Early Modern English"],
  enm: ["", "Middle English"],
  fil: ["", "Filipino"],
  "fiu-vro": ["V\xF5ro", "V\xF5ro"],
  "fra-que": ["", "Quebec French"],
  fro: ["", "Old French"],
  gil: ["Taetae ni Kiribati", "Gilbertese"],
  grc: ["\u1F08\u03C1\u03C7\u03B1\u03AF\u03B1 \u1F11\u03BB\u03BB\u03B7\u03BD\u03B9\u03BA\u1F74", "Ancient Greek"],
  "grc-gre": ["", "Ancient Greek"],
  "grc-x-doric": ["", "Doric Greek"],
  "grc-x-medieval": ["", "Medieval Greek"],
  khw: ["\u06A9\u06BE\u0648\u0627\u0631", "Khowar"],
  "kk-arab": ["\u0642\u0627\u0632\u0627\u0642\u0634\u0627 (\u062A\u0674\u0648\u062A\u06D5)", "Kazakh Arabic"],
  "ku-arab": ["\u06A9\u0648\u0631\u062F\u06CC (\u0639\u06D5\u0631\u06D5\u0628\u06CC)", "Kurdish"],
  "ku-cyrl": ["", "Kurdish Cyrillic"],
  "la-x-medieval": ["", "Medieval Latin"],
  mo: ["\u043C\u043E\u043B\u0434\u043E\u0432\u0435\u043D\u044F\u0441\u043A\u044D", "Moldovan"],
  "ms-arab": ["\u0628\u0647\u0627\u0633 \u0645\u0644\u0627\u064A\u0648", "Malay Jawi"],
  nb: ["norsk bokm\xE5l", "Norwegian Bokm\xE5l"],
  nd: ["isiNdebele", "North Ndebele"],
  "nl-be": ["", "Belgian Dutch"],
  non: ["", "Old Norse"],
  "pa-arab": ["", "Punjabi Shahmukhi"],
  "pt-br": ["portugu\xEAs do Brasil", "Brazilian Portuguese"],
  "roa-rup": ["arm\xE3neashti", "Aromanian"],
  "sh-cyrl": ["\u0441\u0440\u043F\u0441\u043A\u043E\u0445\u0440\u0432\u0430\u0442\u0441\u043A\u0438 (\u045B\u0438\u0440\u0438\u043B\u0438\u0446\u0430)", "Serbo-Croatian Cyrillic"],
  "sh-latn": ["srpskohrvatski (latinica)", "Serbo-Croatian Latin"],
  "sr-cyr": ["", "Serbian Cyrillic"],
  "sr-cyrl": ["", "Serbian Cyrillic"],
  "sr-latn": ["", "Serbian Latin"],
  syc: ["", "Classical Syriac"],
  tlh: ["tlhIngan-Hol", "Klingon"],
  "tt-cyrl": ["\u0442\u0430\u0442\u0430\u0440\u0447\u0430", "Tatar Cyrillic"],
  "tt-latn": ["tatar\xE7a", "Tatar Latin"],
  "uz-cyrl": ["\u045E\u0437\u0431\u0435\u043A\u0447\u0430", "Uzbek Cyrillic"],
  "zh-classical": ["\u6587\u8A00", "Classical Chinese"],
  "zh-hans": ["\u4E2D\u6587\uFF08\u7B80\u4F53\uFF09", "Simplified Chinese"],
  "zh-hant": ["\u4E2D\u6587\uFF08\u7E41\u9AD4\uFF09", "Traditional Chinese"],
  "zh-min-nan": ["B\xE2n-l\xE2m-g\xFA", "Minnan"],
  "zh-tw": ["\u4E2D\u6587\uFF08\u81FA\u7063\uFF09", "Taiwanese Mandarin"],
  "zh-yue": ["\u7CB5\u8A9E", "Cantonese"]
};

let aliases$3 = {
  // english names for block templates - hatnotes, banners and boxes - that many wikis mirror
  also: "see also",
  otheruses: "other uses",
  otheruses1: "other uses",
  otheruse: "other uses",
  alternateuses: "other uses",
  other: "other uses",
  "this article is about": "about",
  dablink: "hatnote",
  rellink: "hatnote",
  hat: "hatnote",
  "hat note": "hatnote",
  confuse: "distinguish",
  confused: "distinguish",
  confusion: "distinguish",
  dist: "distinguish",
  "not to be confused with": "distinguish",
  "not to be confused": "distinguish",
  nottobeconfusedwith: "distinguish",
  detail: "further",
  "further info": "further",
  "more information": "further",
  redirects: "redirect",
  "redirects here": "redirect",
  unref: "unreferenced",
  unr: "unreferenced",
  noref: "unreferenced",
  unsourced: "unreferenced",
  refimprove: "unreferenced",
  "no references": "unreferenced",
  "unreferenced stub": "unreferenced",
  wikimedia: "sister project links",
  panorama: "wide image",
  wideimage: "wide image",
  qb: "quote box",
  "quote box2": "quote box",
  "block quote": "blockquote",
  imdb: "imdb name",
  "imdb episodes": "imdb episode",
  localday: "currentday",
  localdayname: "currentdayname",
  localyear: "currentyear",
  "date table sorting": "dts",
  "-r": "no redirect",
  quotebox: "quote box",
  "end date and age": "start date and age",
  "in language": "in lang",
  zhi: "zh",
  anl: "annotated link",
  annotatedlink: "annotated link",
  gcl: "gloss",
  "link language": "in lang",
  "clickable button 2": "clickable button",
  "category link": "cl",
  lcs: "cl",
  "category see also link": "cl",
  "birth date based on age at death": "birth based on age as of date",
  "bare anchored list": "anchored list",
  cvt: "convert",
  cricon: "flagicon",
  fbaicon: "flagicon",
  sentoff: "sent off",
  sqrt: "radic",
  "unreferenced section": "unreferenced",
  redir: "redirect",
  sisterlinks: "sister project links",
  by: "baseball year",
  nbay: "nba year",
  n\u00E9e: "nee",
  n\u00E9: "nee",
  "interlanguage link": "ill",
  "interlanguage link multi": "ill",
  postnominals: "post-nominals",
  "post-nominal": "post-nominals",
  "post-nominals/gbr": "post-nominals",
  slink: "section link",
  "section links": "section link",
  crossref: "crossreference",
  xref: "crossreference",
  "cross reference": "crossreference",
  "cross-reference": "crossreference",
  nth: "ordinal",
  "number to word": "spell",
  numtext: "spell",
  "spell number": "spell",
  "comma separated list": "cslist",
  caps: "allcaps",
  "all caps": "allcaps",
  keypress: "key press",
  fontcolor: "font color",
  "font colour": "font color",
  "font-color": "font color",
  cns: "citation needed span",
  "cn span": "citation needed span",
  "citation-needed span": "citation needed span",
  "ko-hhrm": "korean",
  "nihongo krt": "nihongo",
  "script/arab": "script/arabic",
  harvp: "harv",
  harvcol: "harv",
  "harvard citation": "harv",
  harvcoltxt: "harvtxt",
  "harvard citation text": "harvtxt",
  harvcolnb: "harvard citation no brackets",
  // sports
  "nft-women": "fbw",
  "fb women": "fbw",
  "nfa-rt": "nfa",
  bkwomen: "bkw",
  "flagioc athlete": "flagiocathlete",
  "flag ioc": "flagioc",
  "world series year": "wsy",
  // external-link templates
  "ietf rfc": "rfc",
  uspatent: "us patent",
  "u.s. patent": "us patent",
  oeis2c: "oeis link",
  "official url": "official website",
  official: "official website",
  "plain link": "plainlink",
  plainlinks: "plainlink",
  "wayback machine": "wayback",
  webcite: "webarchive",
  bibleref: "bibleverse",
  bibleref2: "bibleverse",
  "bible verse": "bibleverse",
  wt: "wikt",
  "wiktionary-inline": "wikt",
  "wiktionary inline": "wikt",
  "commons-inline": "commons category-inline",
  "commonscat-inline": "commons category-inline",
  "commons cat-inline": "commons category-inline",
  "wikisource author-inline": "wikisource-inline",
  "imdb character": "imdb title",
  "imdb company": "imdb title",
  "rotten-tomatoes": "rotten tomatoes",
  rottentomatoes: "rotten tomatoes",
  "metacritic game": "metacritic film",
  "metacritic television": "metacritic film",
  bbref: "baseball-reference",
  baseballstats: "baseball-reference",
  pfr: "pro-football-reference",
  "x (social network)": "twitter",
  rom: "roman",
  "roman numeral": "roman",
  "subatomic particle": "subatomicparticle",
  particle: "subatomicparticle",
  "10": "10^",
  "x10^": "e",
  tlit: "transliteration",
  translit: "transliteration",
  xlit: "transliteration",
  "str rightc": "str right",
  "str sub": "str mid",
  "str lower": "lc",
  "str upper": "uc",
  "sort name": "sortname",
  floruit: "fl.",
  fl: "fl.",
  "ca.": "circa",
  ca: "circa",
  asof: "as of",
  "nhl year": "mhl year",
  nhly: "mhl year",
  mlby: "mlb year",
  nfly: "nfl year",
  aldsy: "alds year",
  nldsy: "nlds year",
  //not perfect..
  ushr2: "ushr",
  stn: "station",
  metrod: "metro",
  fw: "ferry",
  rws: "stnlnk",
  sclass2: "sclass",
  under: "underline",
  brackets: "bracket",
  raise: "lower",
  "born-in": "born in",
  "c.": "circa",
  "r.": "reign",
  frac: "fraction",
  rdelim: "ldelim",
  "pp.": "p.",
  "iss.": "vol.",
  h2d: "hex2dec",
  wdl: "win draw lose"
};
let multi = {
  citation: ["cite", "cite study"],
  "no spam": ["email", "@", "no spam blue"],
  "angle bracket": ["angbr", "infix", "angbr ipa"],
  "lrt station": ["lrt", "lrts"],
  "mrt station": ["mrts"],
  flagcountry: ["cr", "cr-rt"],
  trunc: ["str left", "str crop"],
  percentage: ["pct"],
  rnd: ["rndfrac", "rndnear"],
  abbr: ["tooltip", "abbrv", "define"],
  sfn: ["sfnp", "harvnb", "snf"],
  sfnref: ["harvid"],
  refn: ["efn", "efn-ua", "efn-lr", "efn-lg", "efn-ur", "efn-ug", "notetag", "note tag"],
  "birth date and age": ["death date and age", "bda", "b-da", "birthdate and age", "birthdateandage"],
  currentmonth: ["localmonth", "currentmonthname", "currentmonthabbrev"],
  coord: ["coor", "coor title dms", "coor title dec", "coor dms", "coor dm", "coor dec", "coordinate", "coordinates", "coords", "coor at dms", "location"],
  "columns-list": ["cmn", "col-list", "columnslist", "collist"],
  nihongo: ["nihongo2", "nihongo3", "nihongo-s", "nihongo foot", "nihongo4", "jp"],
  plainlist: ["flatlist", "plain list"],
  "winning percentage": ["winpct", "winperc"],
  "nba game": ["nba game br"],
  "win-loss record": ["win\u2013loss record", "win loss record", "wlr"],
  // enwiki redirects. other wikis' names for it live in wtf-plugin-i18n
  "short description": ["shortdesc", "shortdescription", "short desc"],
  "collapsible list": [
    "blist",
    "bulleted",
    "bulletedlist",
    "nblist",
    "nonbulleted list",
    "ubl",
    "ulist",
    "ublist",
    "ubt",
    "unbullet",
    "unbulleted list",
    "unbulleted",
    "unbulletedlist",
    "vunblist"
  ],
  "election box begin": [
    "election box begin no change",
    "election box begin no party",
    "election box begin no party no change",
    "election box inline begin",
    "election box inline begin no change"
  ],
  "election box candidate": [
    "election box candidate for alliance",
    "election box candidate minor party",
    "election box candidate no party link no change",
    "election box candidate with party link",
    "election box candidate with party link coalition 1918",
    "election box candidate with party link no change",
    "election box inline candidate",
    "election box inline candidate no change",
    "election box inline candidate with party link",
    "election box inline candidate with party link no change",
    "election box inline incumbent"
  ],
  "4teambracket": [
    "2teambracket",
    "4team2elimbracket",
    "8teambracket",
    "16teambracket",
    "32teambracket",
    "4roundbracket-byes",
    "cwsbracket",
    "nhlbracket",
    "nhlbracket-reseed",
    "4teambracket-nhl",
    "4teambracket-ncaa",
    "4teambracket-mma",
    "4teambracket-mlb",
    "16teambracket-two-reseeds",
    "8teambracket-nhl",
    "8teambracket-mlb",
    "8teambracket-ncaa",
    "8teambracket-afc",
    "8teambracket-afl",
    "8teambracket-tennis3",
    "8teambracket-tennis5",
    "16teambracket-nhl",
    "16teambracket-nhl divisional",
    "16teambracket-nhl-reseed",
    "16teambracket-nba",
    "16teambracket-swtc",
    "16teambracket-afc",
    "16teambracket-tennis3",
    "16teambracket-tennis5"
  ],
  start: [
    "end",
    "birth",
    "death",
    "start date",
    "end date",
    "birth date",
    "birthdate",
    "death date",
    "dob",
    "startdate",
    "start year",
    "release date"
  ],
  // template redirects on simple-english wikipedia (moved in from wtf-plugin-i18n)
  "commons cat": [
    "c cat",
    "category commons",
    "ccat",
    "commons category",
    "commonscat",
    "commonscat2",
    "commonscategory",
    "commonsimages cat",
    "wikimedia commons cat"
  ],
  reflist: ["footnotes", "ref list", "reference", "reference list", "refs", "rflist"],
  main: ["hurricane main", "main articles", "mainarticle"],
  flag: ["country", "flag country"],
  flagicon: ["flag icon", "flagiconb"],
  portal: ["portal box"],
  "cite journal": ["citejournal", "bibisbn"],
  "cite book": ["book source", "cite manual", "cite work", "citebook", "citebooks"],
  // the german and spanish names live in wtf-plugin-i18n, with their param maps
  "cite web": ["cite web/german", "cite website", "citeweb", "web link", "web-cite"],
  "start-date": [
    "end-date",
    "birth-date",
    "death-date",
    "birth-date and age",
    "birth-date and given age",
    "death-date and age",
    "death-date and given age"
  ],
  tl: [
    "lts",
    "t",
    "tfd links",
    "tiw",
    "tltt",
    "tetl",
    "tsetl",
    "ti",
    "tic",
    "tlt",
    "ttl",
    "twlh",
    "tl2",
    "tlu",
    "tlx",
    "tld",
    "tlc",
    "tlp",
    "tlg",
    "tlf"
  ],
  elc: ["demo", "xpd", "xtag", "mlix"],
  noping: ["no ping", "np"],
  user: ["user link"],
  // https://en.wikipedia.org/wiki/Template:Done/See_also
  done: [
    "resolved mark large",
    "implemented",
    "pimplemented",
    "resolved mark",
    "accepted",
    "agree",
    "approved",
    "checked2",
    "verified",
    "conditional yes",
    "confirmed",
    "confirmed-nc",
    "tallyho",
    "helped",
    "doneu|example",
    "edited2",
    "donetask",
    "unprod",
    "autp",
    "responded",
    "sure",
    "merge done",
    "marked",
    "pass",
    "aye",
    "yes check",
    "y&",
    "yeac",
    "yeag"
  ],
  xmark: [
    "expired",
    "deleted",
    "not done",
    "not done empty request",
    "not done unclear",
    "not done not likely",
    "stale-small",
    "smallrejected",
    "x mark",
    "nay",
    "no mark",
    "not done-t",
    "fail",
    "n&",
    "x mark-n",
    "xed box",
    "deleted-image",
    "already declined",
    "opblocked",
    "user-blocked",
    "notabug",
    "notfixed",
    "won't fix",
    "withdraw",
    "nojoy",
    "unrelated",
    "off-topic talk",
    "nayc",
    "nayg"
  ],
  checked: ["already done", "resolved1", "check mark-n", "checked box"],
  // https://en.wikipedia.org/wiki/Template:Ferry
  "station link": ["amtk", "cta", "bts", "mnrr", "mtams", "munis", "njts", "scax", "wmata", "rwsa"],
  "video game release": ["vgrelease", "video game release hlist", "vgrtbl", "vgrelease hlist", "vgrh"],
  aka: ["a.k.a.", "also known as"],
  "literal translation": ["lit", "literal", "literally"],
  "citation needed": [
    "are you sure?",
    "cb",
    "ciation needed",
    "cit",
    "citaiton needed",
    "citation missing",
    "citation need",
    "citation requested",
    "citation required",
    "citation-needed",
    "citationeeded",
    "citationneeded",
    "citationrequired",
    "cite missing",
    "cite needed",
    "cite source",
    "cite-needed",
    "citeneeded",
    "citesource",
    "citn",
    "cn needed",
    "cn",
    "ctn",
    "fact?",
    "fact",
    "facts",
    "fcitation needed",
    "me-fact",
    "need citation",
    "need sources",
    "need-ref",
    "needcitation",
    "needcite",
    "needs citation",
    "needs citations",
    "needs reference",
    "needs source",
    "needs-cite",
    "needsref",
    "no source given",
    "prov-statement",
    "prove it",
    "proveit",
    "ref needed",
    "ref-needed",
    "ref?",
    "reference necessary",
    "reference needed",
    "reference required",
    "refnec",
    "refneeded",
    "refplease",
    "request citation",
    "source needed",
    "source?",
    "sourceme",
    "uncited",
    "unreferenced inline",
    "unsourced-inline"
  ],
  "en dash": ["nsndns"],
  "spaced en dash": ["spnd", "sndash", "spndash"],
  "spaced en dash space": ["spndsp", "sndashs", "spndashsp"],
  "zero width joiner em dash zero width non joiner": ["nsmdns", "nsmdashns", "nsemdashns"],
  color: ["colour", "colored text", "fgcolor"]
};
Object.keys(languages$1).forEach((lang) => {
  aliases$3["ipa-" + lang] = "ipa";
  aliases$3["ipac-" + lang] = "ipac";
});
Object.keys(multi).forEach((k) => {
  multi[k].forEach((str) => {
    aliases$3[str] = k;
  });
});

const positions$2 = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const parseShortcut = (handler, wiki, parse) => {
  if (typeof handler === "number") {
    const data = parse(wiki, positions$2);
    return { data: null, replacement: data[String(handler)] || "" };
  }
  if (typeof handler === "string") {
    return { data: null, replacement: handler };
  }
  if (Array.isArray(handler)) {
    return { data: parse(wiki, handler), replacement: "" };
  }
  if (handler && typeof handler === "object") {
    const data = parse(wiki, handler.props);
    return { data, replacement: data[handler.out] || "" };
  }
  return { data: parse(wiki), replacement: "" };
};

var hardcoded = {
  // table-row result markers from sports game-logs - they become row-attributes, like mediawiki does
  "game-won": 'class="game-won"',
  "game-lost": 'class="game-lost"',
  "game-tied": 'class="game-tied"',
  "game-drawn": 'class="game-drawn"',
  "game-otl": 'class="game-otl"',
  "game-otw": 'class="game-otw"',
  "\xB7": "\xB7",
  dot: "\xB7",
  middot: "\xB7",
  "\u2022": " \u2022 ",
  ",": ",",
  "=": "=",
  "1/2": "1\u20442",
  "1/3": "1\u20443",
  "2/3": "2\u20443",
  "1/4": "1\u20444",
  "3/4": "3\u20444",
  "\u2013": "\u2013",
  ndash: "\u2013",
  "en dash": "\u2013",
  "spaced ndash": " \u2013 ",
  "\u2014": "\u2014",
  mdash: "\u2014",
  spd: " \u2013 ",
  "em dash": "\u2014",
  // numeric entities, so they aren't mistaken for list/table syntax (same trick as mediawiki)
  "number sign": "&#35;",
  "hash-tag": "&#35;",
  ibeam: "I",
  "&": "&",
  ";": ";",
  ampersand: "&",
  dagger: "\u2020",
  "double-dagger": "\u2021",
  snds: " \u2013 ",
  snd: " \u2013 ",
  tick: "\u2705",
  edit: "edit",
  "^": " ",
  "!": "|",
  "'": `'`,
  "\\": " / ",
  "`": "`",
  // bracket: '[',
  "[": "[",
  "*": "&#42;",
  asterisk: "&#42;",
  "long dash": "\u2014\u2014\u2014",
  "h.": "\u1E25",
  profit: "\u25B2",
  // loss: '▼',
  // gain: '▲',
  ell: "\u2113",
  "1~": "~",
  "2~": "~~",
  "3~": "~~~",
  "4~": "~~~~",
  "5~": "~~~~~",
  // some emoji replacements
  goldmedal: "\u{1F947}",
  silvermedal: "\u{1F948}",
  bronzemedal: "\u{1F949}",
  xmark: "\u274C",
  checked: "\u2714\uFE0F",
  "thumbs up": "\u{1F44D}",
  "thumbs down": "\u{1F44E}",
  minusplus: "\u2213",
  plusminus: "\xB1",
  // 'hbeff début': '{|-\n',
  langle: "\u27E8",
  rangle: "\u27E9",
  epsilon: "\u03B5",
  xi: "\u{1D709}",
  \u03A6: "\u03A6",
  phi: "\u{1D719}",
  varphi: "\u{1D711}",
  upsilon: "\u{1D710}",
  tau: "\u{1D70F}",
  varsigma: "\u{1D70D}",
  sigma: "\u{1D70E}",
  pi: "\u03C0",
  mu: "\u{1D707}",
  lambda: "\u{1D706}",
  kappa: "\u{1D718}",
  vartheta: "\u{1D717}",
  theta: "\u{1D703}",
  varepsilon: "\u{1D700}",
  gamma: "\u{1D6FE}",
  shy: "-",
  mdashb: "\u2014\u200C",
  "spaced en dash": " \u2013 ",
  "spaced en dash space": " \u2013 ",
  "zero width joiner em dash zero width non joiner": "\u2014\u200C",
  colon: ":",
  pipe: "&#124;",
  "non-breaking space": " ",
  "-?": "?",
  zwsp: " ",
  sp: " ",
  px2: " ",
  indent: "    ",
  nb5: "    ",
  ns: "    ",
  quad: "    ",
  spaces: "    ",
  in5: "     ",
  tombstone: "\u25FB",
  // trend arrows in statistics tables - wikipedia draws them as small images
  increase: "\u25B2",
  decrease: "\u25BC",
  steady: "\u25AC",
  "no.": "#",
  "thin space": " ",
  thinspace: " ",
  "very thin space": " ",
  "word joiner": " ",
  "figure space": " ",
  "zero width joiner": " ",
  "hair space": " ",
  "narrow no-break space": " ",
  "non breaking hyphen": "-",
  "!((": "[[",
  "))!": "]]",
  "(": "{",
  "((": "{{",
  "(((": "{{{",
  ")": "}",
  "))": "}}",
  ")))": "}}}",
  "(!": "{|",
  "!+": "|+",
  "!-": "|-",
  "!)": "|}",
  flat: "\u266D",
  sharp: "\u266F",
  lbf: "lbF",
  // https://en.wikipedia.org/wiki/Template:C3 - photosynthesis pathways
  c3: "C\u2083",
  c4: "C\u2084",
  lbm: "lbm",
  // --- symbols - https://en.wikipedia.org/wiki/Category:Character_templates
  bull: "\u2022",
  nbhyph: "\u2011",
  "non-breaking hyphen": "\u2011",
  hyphen: "-",
  endash: "\u2013",
  emdash: "\u2014",
  times: "\xD7",
  deg: "\xB0",
  degree: "\xB0",
  prime: "\u2032",
  dprime: "\u2033",
  minus: "\u2212",
  "\u2212": "\u2212",
  pm: "\xB1",
  "sup minus": "\u207B",
  divide: "\xF7",
  div: "\xF7",
  approx: "\u2248",
  "\u2248": "\u2248",
  infinity: "\u221E",
  infin: "\u221E",
  rarr: "\u2192",
  larr: "\u2190",
  harr: "\u2194",
  uarr: "\u2191",
  darr: "\u2193",
  rightarrow: "\u2192",
  leftarrow: "\u2190",
  "\u2192": "\u2192",
  "\u2190": "\u2190",
  "\u2194": "\u2194",
  checkmark: "\u2713",
  "'s": "'s",
  "'\"": `'"`,
  "\"'": `"'`,
  '-"': '"',
  "-'": "'",
  "'-": "'"
};

const defaults$2 = Object.freeze({
  lang: "en",
  project: "wikipedia",
  domain: "wikipedia.org"
});
const aliases$2 = {
  pageID: "pageId",
  id: "pageId",
  ns: "namespace",
  language: "lang",
  revisionID: "revisionId"
};
const withDefaults = (input = {}) => {
  const opts = { ...input };
  Object.entries(aliases$2).forEach(([alias, key]) => {
    if (opts[key] === void 0 && opts[alias] !== void 0) {
      opts[key] = opts[alias];
    }
    delete opts[alias];
  });
  const project = normalizeProject(opts.project ?? defaults$2.project);
  return {
    ...defaults$2,
    ...opts,
    project,
    lang: opts.lang ?? defaults$2.lang,
    domain: opts.domain ?? (project === defaults$2.project ? defaults$2.domain : `${project}.org`)
  };
};

const strip = function(tmpl) {
  tmpl = tmpl.replace(/^\{\{/, "");
  tmpl = tmpl.replace(/\}\}$/, "");
  return tmpl;
};

const fromEntity = (entity, code) => {
  if (code > 1114111 || code >= 55296 && code <= 57343) {
    return entity;
  }
  return String.fromCodePoint(code);
};
function postprocess(line) {
  line = line.replace(/\(['\s,;:]*\)|（[，、；： ]*）|\[ *\]/g, "");
  line = line.replace(/\( *;[; ]*/g, "(");
  line = line.replace(/([,;]) *,/g, "$1");
  line = line.replace(/^\s*[,;]\s+/, "");
  line = trim_whitespace(line);
  line = line.replace(/ ([)）\]])/g, "$1");
  line = line.replace(/ \.$/, ".");
  if (!line.includes("&")) {
    return line;
  }
  line = line.replace(/&nbsp;/g, "\xA0");
  line = line.replace(/&(?:thinsp|ensp|emsp|hairsp);/g, " ");
  line = line.replace(/&ndash;/g, "\u2013");
  line = line.replace(/&mdash;/g, "\u2014");
  line = line.replace(/&amp;/g, "&");
  line = line.replace(/&quot;/g, '"');
  line = line.replace(/&apos;/g, "'");
  line = line.replace(/&copy;/g, "\xA9");
  line = line.replace(/&reg;/g, "\xAE");
  line = line.replace(/&trade;/g, "\u2122");
  line = line.replace(/&lt;/g, "<");
  line = line.replace(/&gt;/g, ">");
  line = line.replace(/&(?:shy|zwj|zwnj);/g, "");
  line = line.replace(/&hellip;/g, "\u2026");
  line = line.replace(/&minus;/g, "\u2212");
  line = line.replace(/&times;/g, "\xD7");
  line = line.replace(/&deg;/g, "\xB0");
  line = line.replace(/&#(\d+);/g, (m, n) => fromEntity(m, parseInt(n, 10)));
  line = line.replace(/&#x([0-9a-fA-F]+);/g, (m, n) => fromEntity(m, parseInt(n, 16)));
  return line;
}

const opener = "[";
const closer = "]";
function nested_find(text) {
  const out = [];
  let open = 0;
  let start = -1;
  let openCount = 0;
  let closeCount = 0;
  const len = text.length;
  for (let i = 0; i < len; i++) {
    if (start === -1) {
      i = text.indexOf(opener, i);
      if (i === -1) {
        break;
      }
    }
    const c = text[i];
    if (c === opener) {
      if (start === -1) {
        start = i;
        openCount = 0;
        closeCount = 0;
      }
      open += 1;
      openCount += 1;
    } else if (c === closer) {
      open -= 1;
      if (open < 0) {
        open = 0;
      }
      closeCount += 1;
    }
    if (open === 0 && start !== -1) {
      let found = text.slice(start, i + 1);
      if (openCount > closeCount) {
        found += closer;
      }
      out.push(found);
      start = -1;
    }
  }
  return out;
}

let world = {};
const setDefaultWorld = (w) => {
  world = w;
};
const getDefaultWorld = () => world;

const normalizeFile = (file) => {
  const namespace = getDefaultWorld()._cached.fileNamespaceReg;
  file = file.trim();
  if (file.startsWith("[[")) {
    file = file.slice(2).replace(/^:/, "").split(/[|\]]/, 1)[0].trim();
  }
  file = file.replace(namespace, (prefix) => {
    if (/^(file|image):$/i.test(prefix)) {
      return prefix;
    }
    return "File:";
  });
  if (!file) {
    return "";
  }
  if (!/^(image|file):/i.test(file)) {
    file = `File:${file}`;
  }
  file = file.charAt(0).toUpperCase() + file.substring(1);
  return file.replace(/ /g, "_");
};

const linkToFile = /^\[\[:/;
const imgLayouts = {
  thumb: true,
  thumbnail: true,
  frame: true,
  framed: true,
  frameless: true,
  border: true,
  right: true,
  left: true,
  center: true,
  top: true,
  bottom: true,
  none: true,
  upright: true,
  baseline: true,
  middle: true,
  sub: true,
  super: true
};
const parseImgString = function(wiki, opts = defaults$2) {
  const source = wiki;
  wiki = wiki.trim();
  if (!wiki.startsWith("[[")) {
    const file2 = normalizeFile(wiki);
    if (!file2) {
      return null;
    }
    wiki = `[[${file2}]]`;
  }
  let m = wiki.slice(0, 500).match(getDefaultWorld()._cached.imageFileReg);
  if (m === null || !m[2]) {
    return null;
  }
  if (linkToFile.test(wiki)) {
    return null;
  }
  let file = `${m[1]}:${m[2] || ""}`;
  if (file) {
    file = normalizeFile(file);
    let img = {
      file,
      wiki: source,
      domain: opts.domain || defaults$2.domain
    };
    wiki = wiki.replace(/^\[\[/, "");
    wiki = wiki.replace(/\]\]$/, "");
    let parsed = parseArguments$2(wiki, [], opts);
    let arr = parsed.list || [];
    if (parsed.alt) {
      img.alt = parsed.alt.text;
    }
    arr = arr.filter((item) => {
      let text = item.text.trim();
      return !Object.hasOwn(imgLayouts, text) && !/^(?:\d+(?:x\d+)?|x\d+)px$/.test(text);
    });
    if (arr.at(-1)) {
      img.caption = arr.at(-1);
    }
    return img;
  }
  return null;
};

const parseImages = function(block, opts) {
  if (!block.text.includes("[[")) {
    return;
  }
  const isFile = getDefaultWorld()._cached.fileReg;
  nested_find(block.text).forEach((str) => {
    if (isFile.test(str) === false) {
      return;
    }
    const img = parseImgString(str, opts);
    if (img) {
      block.images ||= [];
      block.images.push(img);
      block.text = block.text.replace(str, "");
    }
  });
};

const external_link = /\[((?:https?|news|ftp|gopher|irc):\/\/|(?<!\[\[)(?:(?:mailto|news):|\/\/))((?:(?!\[(?:\/\/|(?:https?|news|ftp|mailto|gopher|irc):))[^\]| ]){1,1500})([| ](?:(?!\[(?:\/\/|(?:https?|news|ftp|mailto|gopher|irc):)).){0,2000}?)?\]/g;
const external_links = function(wiki, _opts = defaults$2) {
  let links = [];
  wiki.replace(external_link, function(match, protocol, link, text) {
    text ||= "";
    const obj = {
      type: "external",
      site: protocol + link,
      text: text.trim(),
      wiki: match
    };
    links.push(obj);
    return text;
  });
  return links;
};

Object.keys(languages$1).forEach((k) => {
  interwiki[k] = k + ".wikipedia.org/wiki/$1";
});
const parseInterwiki = function(obj, _opts = defaults$2) {
  let str = obj.page || "";
  const leadingColon = str.startsWith(":");
  if (leadingColon) {
    str = str.slice(1);
  }
  if (str.indexOf(":") !== -1) {
    let m = str.match(/^([^:]+):(.*)/);
    if (m === null) {
      return obj;
    }
    let site = m[1] || "";
    site = site.toLowerCase();
    const project = normalizeProject(site);
    if (Object.hasOwn(interwiki, project) === false) {
      return obj;
    }
    obj.page = m[2];
    if (Object.hasOwn(languages$1, site)) {
      obj.lang = site;
      obj.inline = leadingColon;
    } else if (project === "doi") {
      obj.prefix = project;
      obj.inline = true;
    } else {
      obj.project = project;
      obj.inline = true;
      const qualified = obj.page.match(/^([^:]+):(.*)/);
      if (qualified && Object.hasOwn(languages$1, qualified[1].toLowerCase())) {
        obj.lang = qualified[1].toLowerCase();
        obj.page = qualified[2];
      }
    }
  }
  if (obj.lang || obj.project || obj.prefix) {
    obj.type = "interwiki";
    obj.text = obj.inline ? str : "";
  }
  return obj;
};

const namespaces = [
  "Media",
  "Special",
  "Talk",
  "User",
  "User talk",
  "Wikipedia",
  "Wikipedia talk",
  "File",
  "File talk",
  "MediaWiki",
  "MediaWiki talk",
  "Template",
  "Template talk",
  "Help",
  "Help talk",
  "Category",
  "Category talk",
  "Portal",
  "Portal talk",
  "Module",
  "Module talk",
  "Draft",
  "Draft talk"
];
const namespaceNames = Object.fromEntries(namespaces.map((name) => [name.toLowerCase(), name]));

const capitalProjects = /* @__PURE__ */ new Set([
  "wikipedia",
  "wikibooks",
  "wikinews",
  "wikiquote",
  "wikisource",
  "wikiversity",
  "wikivoyage",
  "commons",
  "wikispecies",
  "wikidata",
  "mediawiki"
]);
const capitalize = (title) => title.replace(/^./u, (letter) => {
  const upper = letter.toUpperCase();
  return [...upper].length === 1 ? upper : letter;
});
const normalizePage = (link, opts = defaults$2) => {
  if (link.prefix) {
    return link.page;
  }
  let project = link.project || link.lang;
  if (link.type === "internal" || !link.project && Object.hasOwn(languages$1, link.lang)) {
    project = opts.project ?? defaults$2.project;
  }
  project = normalizeProject(project);
  const capitalizeTitle = capitalProjects.has(project);
  if (link.type !== "internal" && !capitalizeTitle && project !== "wiktionary") {
    return link.page;
  }
  let page = link.page.normalize("NFC").replace(/[_\s]+/gu, " ").trim();
  page = page.replace(/^:/, "");
  if (!capitalizeTitle) {
    return page;
  }
  const colon = page.indexOf(":");
  const prefix = page.slice(0, colon).toLowerCase();
  if (colon !== -1 && Object.hasOwn(namespaceNames, prefix)) {
    return `${namespaceNames[prefix]}:${capitalize(page.slice(colon + 1).trim())}`;
  }
  return capitalize(page);
};

const ignore_links = /^(category|catégorie|kategorie|categoría|categoria|categorie|kategoria|تصنيف|image|file|fichier|datei|media):/i;
const link_reg = /\[\[((?:\[[^[\]\r\n]*\]|[^[\]\r\n]){0,1600})\]\]([a-z]+)?/gi;
const internal_links = function(wiki, opts = defaults$2) {
  let links = [];
  wiki.replace(link_reg, function(match, s, suffix) {
    let text = null;
    let link = s;
    const pipe = s.indexOf("|");
    if (pipe > 0) {
      link = s.slice(0, pipe);
      text = s.slice(pipe + 1);
      if (text === null && link.match(/\|$/)) {
        link = link.replace(/\|$/, "");
        text = link;
      }
    }
    if (link.match(ignore_links)) {
      return s;
    }
    let obj = {
      type: "internal",
      page: link,
      text: "",
      wiki: match
    };
    obj.page = obj.page.replace(/#(.*)/, (a, b) => {
      obj.anchor = b;
      return "";
    });
    obj.text = obj.page;
    obj = parseInterwiki(obj, opts);
    if (text !== null && obj.inline !== false) {
      obj.text = text;
    }
    if (suffix && obj.inline !== false) {
      obj.text += suffix.trim();
    }
    if (obj.text && obj.text.startsWith(":")) {
      obj.text = obj.text.replace(/^:/, "");
    }
    obj.page = normalizePage(obj, opts);
    links.push(obj);
    return s;
  });
  return links;
};

const maxLinks = 1e3;
const maxLength = 1e5;
const parse_links = function(wiki, opts = defaults$2) {
  if (wiki.length > maxLength) {
    return void 0;
  }
  let links = [];
  links = external_links(wiki, opts);
  links = links.concat(internal_links(wiki, opts)).slice(0, maxLinks);
  if (links.length === 0) {
    return void 0;
  }
  let cursor = 0;
  const positions = links.map((link) => {
    const at = wiki.indexOf(link.wiki, cursor);
    if (at === -1) {
      return wiki.indexOf(link.wiki);
    }
    cursor = at + link.wiki.length;
    return at;
  });
  links = links.map((link, i) => ({ link, at: positions[i], i })).sort((a, b) => a.at - b.at || a.i - b.i).map((o) => o.link);
  for (const link of links) {
    if (typeof link.text === "string") {
      link.text = postprocess(link.text).replace(/'{2,}/g, "");
    }
  }
  return links;
};

const replaceLinks = function(str, links, toText) {
  let done = "";
  links.forEach((link) => {
    const at = str.indexOf(link.wiki);
    if (at === -1) {
      done = done.replace(link.wiki, () => toText(link));
      return;
    }
    done += str.slice(0, at);
    str = toText(link) + str.slice(at + link.wiki.length);
  });
  return done + str;
};

const fromBlock = function(block, opts = defaults$2) {
  let wiki = block.text;
  let links = parse_links(wiki, opts) || [];
  if (links.length > 0) {
    block.links = links;
    wiki = replaceLinks(wiki, links, (link) => String(link.text));
    block.text = wiki;
  }
};

const shift$1 = (offset, start, length) => {
  return offset - Math.min(length, Math.max(0, offset - start));
};
const remove = (block, start, length) => {
  if (block.bolds) {
    block.bolds.forEach((span) => {
      span.start = shift$1(span.start, start, length);
      span.end = shift$1(span.end, start, length);
    });
  }
  if (block.italics) {
    block.italics.forEach((span) => {
      span.start = shift$1(span.start, start, length);
      span.end = shift$1(span.end, start, length);
    });
  }
};
const parse$1 = (block, source, pattern, trim, groups) => {
  let removed = 0;
  const sources = [];
  source.text = source.text.replace(pattern, (match, _text, offset) => {
    sources.push(block.wiki.slice(offset, offset + match.length));
    return " ".repeat(trim) + match.slice(trim, -trim) + " ".repeat(trim);
  });
  let index = 0;
  block.text = block.text.replace(pattern, (match, _text, offset) => {
    const wiki = sources[index] || "";
    index += 1;
    const start = offset - removed;
    const text = match.slice(trim, -trim);
    remove(block, start + match.length - trim, trim);
    remove(block, start, trim);
    groups.forEach((group) => {
      block[group] = block[group] || [];
      block[group].push({ text, wiki, start, end: start + text.length });
    });
    removed += trim * 2;
    return text;
  });
};
const maxMarkers = 2e3;
const parseFormatting = (block) => {
  block.text = block.text || "";
  if (!block.text.includes("''") || block.text.split("''").length > maxMarkers) {
    return block;
  }
  const source = { text: block.wiki || "" };
  if (block.links) {
    source.text = replaceLinks(source.text, block.links, (link) => " ".repeat(link.wiki.length));
  }
  parse$1(block, source, /'''''(.{0,2500}?)'''''/g, 5, ["bolds", "italics"]);
  parse$1(block, source, /''''(.{0,2500}?)''''/g, 3, ["bolds"]);
  parse$1(block, source, /'''(.{0,2500}?)'''/g, 3, ["bolds"]);
  parse$1(block, source, /''(.{0,2500}?)''/g, 2, ["italics"]);
  if (block.bolds) {
    block.bolds.forEach((span) => {
      span.text = block.text.slice(span.start, span.end);
    });
  }
  if (block.italics) {
    block.italics.forEach((span) => {
      span.text = block.text.slice(span.start, span.end);
    });
  }
  return block;
};

function fromText(str, opts = defaults$2) {
  let block = {
    text: str,
    wiki: str
    // links: [],
    // bolds: [],
    // italics: [],
  };
  parseImages(block, opts);
  fromBlock(block, opts);
  block.text = postprocess(block.text);
  block = parseFormatting(block);
  return block;
}

const count = (str, find) => str.split(find).length - 1;
const hasOpener = (piece, open, close, before) => {
  const after = piece.slice(piece.lastIndexOf(close) + 1);
  const kept = before && !piece.includes(close);
  return [kept || after.slice(0, -1).includes(open), kept || after.includes(open)];
};
const pipeSplitter = function(tmpl) {
  const pieces = tmpl.split(/\n?\|/);
  let arr = [];
  let parts = [];
  let curly = 0;
  let square = 0;
  let openCurly = false;
  let openSquare = false;
  pieces.forEach((piece, i) => {
    parts.push(piece);
    curly += count(piece, "{{") - count(piece, "}}");
    square += count(piece, "[[") - count(piece, "]]");
    const [curlyNow, curlyNext] = hasOpener(piece, "{{", "}", openCurly);
    const [squareNow, squareNext] = hasOpener(piece, "[[", "]", openSquare);
    openCurly = curlyNext;
    openSquare = squareNext;
    if (i + 1 < pieces.length && (curly !== 0 || square !== 0 || curlyNow || squareNow)) {
      return;
    }
    arr.push(parts.join("|").trim());
    parts = [];
    curly = 0;
    square = 0;
    openCurly = false;
    openSquare = false;
  });
  for (let i = arr.length - 1; i >= 0; i -= 1) {
    if (arr[i] === "") {
      arr.pop();
    } else {
      break;
    }
  }
  return arr;
};

const hasKey$1 = /^[\p{Letter}0-9._/\- '()\t]+=/iu;
const reserved$1 = {
  template: true,
  list: true,
  prototype: true
};
const parseKey = function(str) {
  let parts = str.split("=");
  let key = parts[0] || "";
  key = key.toLowerCase().trim();
  let val = parts.slice(1).join("=");
  if (Object.hasOwn(reserved$1, key)) {
    key = "_" + key;
  }
  return {
    key,
    val: val.trim()
  };
};
const keyMaker = function(arr, order) {
  let keyIndex = 0;
  return arr.reduce((h, str = "") => {
    str = str.trim();
    if (hasKey$1.test(str) === true) {
      let res = parseKey(str);
      if (res.key) {
        if (h[res.key] && !res.val) {
          return h;
        }
        h[res.key] = res.val;
        return h;
      }
    }
    if (order && order[keyIndex]) {
      let key = order[keyIndex];
      h[key] = str;
    } else {
      h.list ||= [];
      h.list.push(str);
    }
    keyIndex += 1;
    return h;
  }, {});
};

const whoCares = {
  classname: true,
  style: true,
  align: true,
  margin: true,
  left: true,
  break: true,
  boxsize: true,
  framestyle: true,
  item_style: true,
  collapsible: true,
  list_style_type: true,
  "list-style-type": true,
  colwidth: true
};
const cleanup$1 = function(obj) {
  Object.keys(obj).forEach((k) => {
    if (whoCares[k.toLowerCase()] === true) {
      delete obj[k];
    }
    if (obj[k] === null || obj[k] === "") {
      delete obj[k];
    }
  });
  return obj;
};

const parseArguments$2 = (tmpl, order = [], opts = defaults$2) => {
  tmpl = strip(tmpl || "");
  let arr = pipeSplitter(tmpl);
  let name = arr.shift();
  let obj = keyMaker(arr, order);
  obj = cleanup$1(obj);
  if (obj["1"] && order[0] && Object.hasOwn(obj, order[0]) === false) {
    obj[order[0]] = obj["1"];
    delete obj["1"];
  }
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    if (key === "list") {
      const values = obj[key];
      for (let j = 0; j < values.length; j += 1) {
        values[j] = fromText(values[j], opts);
      }
    } else {
      obj[key] = fromText(obj[key], opts);
    }
  }
  if (name) {
    obj.template = fmtName(name);
  }
  return obj;
};

const positions$1 = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const inline$1 = (position, wiki, _parse, opts) => {
  const args = parseArguments$2(wiki, positions$1, opts);
  return { data: null, replacement: args[String(position)]?.wiki || "" };
};

let templates$f = {
  p1: 0,
  p2: 1,
  p3: 2,
  lang: 1,
  "rtl-lang": 1,
  "line-height": 1,
  bgcolor: 1,
  // {{bgcolor|red|text}}
  script: 1,
  // {{script|Arab|text}}
  "hover title": 1,
  // {{hover title|tooltip|text}}
  "dow tooltip": 0,
  // {{dow tooltip|April 9, 1981}} - a date with a day-of-week tooltip
  oldid2: 1,
  // {{oldid2|123456|this edit}}
  l: 2,
  h: 1,
  //https://en.wikipedia.org/wiki/'Hover_title',
  sort: 1,
  //https://en.wikipedia.org/wiki/'Sort',
  color: 1,
  "background color": 1
};
let zeros = [
  "nastaliq,nq,defn,lino,finedetail,nobold,noitalic,nocaps,vanchor,taste,baseball secondary style,nowrap,nobr,big",
  "cquote,pull quote,smaller,midsize,larger,kbd,bigger,large,mono,strongbad,stronggood,huge,xt,xt2,!xt,xtn,xtd,dc",
  "dcr,mxt,!mxt,mxtn,mxtd,bxt,!bxt,bxtn,bxtd,pre,var,mvar,pre2,code,char,symb,dabsearch",
  // these should escape certain chars
  "nowiki,nowiki2,unstrip,unstripnowiki,plain text,make code,killmarkers,longitem,longlink,strikethrough,underline",
  "uuline,text,var serif,double underline,ne,left,right,center,centered,justify,smalldiv,bold div",
  "monodiv,italic div,bigdiv,strikethroughdiv,strikethrough color,video game release/abbr,nobel abbr",
  "overline,overarc,normal,norm,tmath,vec,subst,highlight,tq,subst:nft,subst:nwft,subst:nfa",
  // --- inline formatting wrappers that keep their text
  "em,strong,sc,smallcaps,smallcaps all,smallcaps2,s,strike,del,u,ul,tiny,serif,sans-serif,avoid wrap,wrap",
  "nowraplinks,nobreak,no wiki,strip,keyboard,button,varserif,tqq,tq2,poem,tqi,tqb,tq3,noredlink,script/arabic",
  "script/hebrew,script/nastaliq,script/cyrillic,script/greek,script/thai,hanja,hangul,hebrew,arabic,cuneiform",
  // inline-cleanup spans wrap article prose
  "citation needed span,clarify span,dubious span,copyedit span,who span,when span",
  // https://en.wikipedia.org/wiki/Template:Not_a_typo
  "intentionally,visible anchor,usurped",
  "pagelinks",
  // https://en.wikipedia.org/wiki/Category:Text_color_templates - {{red|text}}
  "aqua,azure,black,blue,brown,burgundy,cyan,dark red,fuchsia,gold,gray,grey,green,lime,magenta,maroon,navy (color)",
  "olive,orange,pink,purple,red,silver,teal,white,yellow,red-invert,blue-invert,link blue,default text color",
  "text color default"
].join(",").split(",");
zeros.forEach((k) => {
  templates$f[k] = 0;
});
const plain = /* @__PURE__ */ new Set(["nowiki", "nowiki2", "unstrip", "unstripnowiki", "plain text", "make code", "killmarkers"]);
const positions = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const plainText = (position) => (tmpl, _parse, opts) => {
  const args = parseArguments$2(tmpl, positions, opts);
  return { data: null, replacement: args[String(position)]?.text || "" };
};
const handlers = Object.fromEntries(Object.entries(templates$f).map(([name, position]) => {
  if (plain.has(name)) {
    return [name, plainText(position)];
  }
  return [name, inline$1.bind(null, position)];
}));
const bothParts = (tmpl, _parse, opts) => {
  const args = parseArguments$2(tmpl, ["first", "second"], opts);
  return { data: null, replacement: (args.first?.wiki || "") + (args.second?.wiki || "") };
};
for (const name of ["not a typo", "typo", "not typo", "proper name", "as written"]) {
  handlers[name] = bothParts;
}

const simplifyArguments = (args) => {
  const result = {};
  const keys = Object.keys(args);
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    if (key === "template") {
      result[key] = args[key];
    } else if (key === "list") {
      result[key] = args[key].map((block) => block.wiki);
    } else {
      result[key] = args[key].wiki;
    }
  }
  return result;
};

const parseTextArguments = (wiki, order = [], opts) => {
  return simplifyArguments(parseArguments$2(wiki, order, opts));
};

const percentage = function(obj) {
  if (!obj.numerator && !obj.denominator) {
    return null;
  }
  let perc = Number(obj.numerator) / Number(obj.denominator);
  perc *= 100;
  return parseInt(String(perc), 10);
};
const toNumber$1 = function(str = "") {
  if (typeof str === "number") {
    return str;
  }
  str = str.replace(/,/g, "");
  str = str.replace(/−/g, "-");
  let num = Number(str);
  if (isNaN(num)) {
    return str;
  }
  return num;
};
const getLang = function(name) {
  let lang = name.match(/ipac?-(.+)/);
  if (lang !== null) {
    return lang[1];
  }
  return null;
};
const titlecase = (str) => {
  return str.charAt(0).toUpperCase() + str.substring(1);
};
const toOrdinal = function(i) {
  let j = i % 10;
  let k = i % 100;
  if (j === 1 && k !== 11) {
    return i + "st";
  }
  if (j === 2 && k !== 12) {
    return i + "nd";
  }
  if (j === 3 && k !== 13) {
    return i + "rd";
  }
  return i + "th";
};
const sisterProjects = {
  wikt: "wiktionary",
  commons: "commons",
  c: "commons",
  commonscat: "commonscat",
  n: "wikinews",
  q: "wikiquote",
  s: "wikisource",
  a: "wikiauthor",
  b: "wikibooks",
  voy: "wikivoyage",
  v: "wikiversity",
  d: "wikidata",
  species: "wikispecies",
  m: "meta",
  mw: "mediawiki"
};
const asLink = (name = "") => {
  const str = name.trim();
  if (str.startsWith("[[") && str.endsWith("]]")) {
    return str;
  }
  return str ? `[[${str}]]` : "";
};
const splitItems = (arr = []) => {
  return arr.map((str) => str.split(/\n[ \t]*[*#:]+[ \t]*/)).flat().map((s) => s.trim().replace(/^[*#:]+[ \t]*/, "")).filter((s) => s);
};
const shipLink = (prefix = "", name = "", id = "", format = "") => {
  if (!name) {
    return "";
  }
  const withId = (str) => id ? `${str} (${id})` : str;
  const page = withId([prefix, name].filter(Boolean).join(" "));
  const labels = {
    "1": id,
    "2": name,
    "3": withId(name),
    "5": [prefix, id].filter(Boolean).join(" "),
    "6": [prefix, name].filter(Boolean).join(" ")
  };
  const key = format.replace(/^-/, "");
  const label = Object.hasOwn(labels, key) && labels[key] || page;
  if (format.startsWith("-")) {
    return label;
  }
  if (label === page) {
    return `[[${page}]]`;
  }
  return `[[${page}|${label}]]`;
};

let templates$e = {};
let arr = [
  // ships
  "mv",
  "m/v",
  "gts",
  "hsc",
  "ms",
  "m/s",
  "my",
  "m/y",
  "ps",
  "rms",
  "rv",
  "r/v",
  "sb",
  "ss",
  "s/s",
  "sv",
  "s/v",
  "sy",
  "s/y",
  "tss",
  "ans",
  "hmas",
  "hmbs",
  "bns",
  "hmcs",
  "ccgs",
  "arc",
  "hdms",
  "bae",
  "ens",
  "eml",
  "rfns",
  "fns",
  "hs",
  "sms",
  "smu",
  "gs",
  "icgv",
  "ins",
  "kri",
  "l\xE9",
  "jsub",
  "jds",
  "js",
  "hnlms",
  "hmnzs",
  "nns",
  "hnoms",
  "hmpngs",
  "bap",
  "rps",
  "brp",
  "orp",
  "nrp",
  "nms",
  "rss",
  "sas",
  "hmsas",
  "roks",
  "hswms",
  "htms",
  "tcg",
  "hms",
  "hmt",
  "rfaux",
  "usat",
  "uscgc",
  "usns",
  "usrc",
  "usav"
];
arr.forEach((word) => {
  templates$e[word] = (tmpl, parse = parseTextArguments) => {
    let { name, id, format } = parse(tmpl, ["name", "id", "format"]);
    return { data: null, replacement: shipLink(word.toUpperCase(), name, id, format) };
  };
});
let links$1 = ["no redirect", "tl-r", "template link no redirect", "redirect?", "auto link", "bl"];
links$1.forEach((word) => {
  templates$e[word] = (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["page", "text"]);
    if (data.text && data.text !== data.page) {
      return { data: null, replacement: `[[${data.page}|${data.text}]]` };
    }
    return { data: null, replacement: `[[${data.page}]]` };
  };
});

const shift = (value, places) => {
  const [digits, exponent = "0"] = String(value).split("e");
  return Number(`${digits}e${Number(exponent) + places}`);
};
const roundNumber = (value, decimals, round) => {
  const number = Number(value);
  const places = Number(decimals || 0);
  if (!Number.isFinite(number) || !Number.isInteger(places)) {
    return "";
  }
  const shifted = shift(number, places);
  if (!Number.isFinite(shifted)) {
    return String(number);
  }
  return String(shift(round(shifted), -places));
};

const sups = {
  0: "\u2070",
  1: "\xB9",
  2: "\xB2",
  3: "\xB3",
  4: "\u2074",
  5: "\u2075",
  6: "\u2076",
  7: "\u2077",
  8: "\u2078",
  9: "\u2079",
  "-": "\u207B",
  "\u2212": "\u207B",
  "+": "\u207A",
  n: "\u207F",
  i: "\u2071"
};
const subs = {
  0: "\u2080",
  1: "\u2081",
  2: "\u2082",
  3: "\u2083",
  4: "\u2084",
  5: "\u2085",
  6: "\u2086",
  7: "\u2087",
  8: "\u2088",
  9: "\u2089",
  "-": "\u208B",
  "\u2212": "\u208B",
  "+": "\u208A",
  n: "\u2099",
  x: "\u2093"
};
const mapChars = (table, str) => String(str).split("").map((c) => table[c] || c).join("");
const superscript = (str = "") => mapChars(sups, str);
const subscript = (str = "") => mapChars(subs, str);

const units = {
  // length
  km: { to: "mi", factor: 0.621371192 },
  mi: { to: "km", factor: 1.609344 },
  m: { to: "ft", factor: 3.2808399 },
  ft: { to: "m", factor: 0.3048 },
  cm: { to: "in", factor: 0.393700787 },
  mm: { to: "in", factor: 0.0393700787 },
  in: { to: "mm", factor: 25.4 },
  yd: { to: "m", factor: 0.9144 },
  nmi: { to: "km", factor: 1.852 },
  // area
  km2: { to: "sqmi", factor: 0.386102159 },
  sqmi: { to: "km2", factor: 2.58998811 },
  m2: { to: "sqft", factor: 10.7639104 },
  sqft: { to: "m2", factor: 0.09290304 },
  ha: { to: "acres", factor: 2.47105381 },
  acre: { to: "ha", factor: 0.404685642 },
  acres: { to: "ha", factor: 0.404685642 },
  // mass
  kg: { to: "lb", factor: 2.20462262 },
  lb: { to: "kg", factor: 0.45359237 },
  g: { to: "oz", factor: 0.0352739619 },
  oz: { to: "g", factor: 28.3495231 },
  t: { to: "LT", factor: 0.984206528 },
  // volume
  l: { to: "impgal", factor: 0.219969157 },
  ml: { to: "impoz", factor: 0.0351950652 },
  // speed
  "km/h": { to: "mph", factor: 0.621371192 },
  mph: { to: "km/h", factor: 1.609344 },
  "m/s": { to: "ft/s", factor: 3.2808399 },
  kn: { to: "km/h", factor: 1.852 }
};
const links = {
  km: { to: "m", factor: 1e3 },
  m: { to: "cm", factor: 100 },
  km2: { to: "ha", factor: 100 },
  ha: { to: "m2", factor: 1e4 },
  t: { to: "kg", factor: 1e3 },
  kg: { to: "g", factor: 1e3 },
  l: { to: "ml", factor: 1e3 },
  "m/s": { to: "km/h", factor: 3.6 }
};
const symbols = {
  km2: "km\xB2",
  m2: "m\xB2",
  sqmi: "sq mi",
  sqft: "sq ft",
  l: "L",
  impgal: "imp gal",
  impoz: "imp fl oz",
  LT: "long tons",
  C: "\xB0C",
  F: "\xB0F",
  K: "K",
  "C-change": "\xB0C",
  "F-change": "\xB0F",
  degC: "\xB0C",
  degF: "\xB0F",
  "\xB0C": "\xB0C",
  "\xB0F": "\xB0F"
};
const names$1 = {
  km: ["kilometre", "kilometres", "kilometer", "kilometers"],
  mi: ["mile", "miles"],
  m: ["metre", "metres", "meter", "meters"],
  ft: ["foot", "feet"],
  cm: ["centimetre", "centimetres", "centimeter", "centimeters"],
  mm: ["millimetre", "millimetres", "millimeter", "millimeters"],
  in: ["inch", "inches"],
  yd: ["yard", "yards"],
  nmi: ["nautical mile", "nautical miles"],
  km2: ["square kilometre", "square kilometres", "square kilometer", "square kilometers"],
  sqmi: ["square mile", "square miles"],
  m2: ["square metre", "square metres", "square meter", "square meters"],
  sqft: ["square foot", "square feet"],
  ha: ["hectare", "hectares"],
  acre: ["acre", "acres"],
  acres: ["acre", "acres"],
  kg: ["kilogram", "kilograms"],
  lb: ["pound", "pounds"],
  g: ["gram", "grams"],
  oz: ["ounce", "ounces"],
  t: ["tonne", "tonnes", "metric ton", "metric tons"],
  LT: ["long ton", "long tons"],
  l: ["litre", "litres", "liter", "liters"],
  ml: ["millilitre", "millilitres", "milliliter", "milliliters"],
  impgal: ["imperial gallon", "imperial gallons"],
  impoz: ["imperial fluid ounce", "imperial fluid ounces"],
  "km/h": ["kilometre per hour", "kilometres per hour", "kilometer per hour", "kilometers per hour"],
  mph: ["mile per hour", "miles per hour"],
  "m/s": ["metre per second", "metres per second", "meter per second", "meters per second"],
  "ft/s": ["foot per second", "feet per second"],
  kn: ["knot", "knots"]
};

const maxPadding = 1e3;
const shortYear = (year, after) => {
  if (Math.floor(year / 100) === Math.floor(after / 100)) {
    return String(after).slice(-2);
  }
  return String(after);
};
const unitSymbol = (unit = "") => symbols[unit] || unit;
const unitName = (unit = "", value = "", opts = {}) => {
  let names = names$1[unit] || names$1[unit.toLowerCase()];
  if (!names) {
    return unitSymbol(unit);
  }
  const us = opts.sp === "us" && names.length === 4;
  const plural = opts.adj !== "on" && Number(String(value).replace(/,/g, "")) !== 1;
  let i = plural ? 1 : 0;
  if (us) {
    i += 2;
  }
  return names[i];
};
const spellInput = (opts = {}) => opts.abbr !== "on" && opts.abbr !== "in" && opts.abbr !== "values";
const spellOutput = (opts = {}) => opts.abbr === "off" || opts.abbr === "in";
const withCommas = (str) => {
  let [int, dec] = str.split(".");
  if (/^-?\d{4,}$/.test(int)) {
    int = Number(int).toLocaleString("en-US");
  }
  return dec !== void 0 ? `${int}.${dec}` : int;
};
const groupDigits = (str) => {
  if (/\de/i.test(str) && Number.isFinite(Number(str))) {
    str = String(Number(str));
  }
  return withCommas(str);
};
const moreExact = { ft: 0.3048, lb: 0.45359237 };
const defaultPlaces = (value, n, out, to, kelvin) => {
  const [int = "", dec = ""] = value.replace(/[^0-9.]/g, "").split(".");
  let prec = dec.length;
  if (!dec) {
    while (prec > -int.length && int[int.length + prec - 1] === "0") {
      prec -= 1;
    }
  }
  const fudge = 1e-6;
  if (kelvin !== void 0) {
    return Math.max(prec, kelvin < 1e-8 ? 2 : 2 - Math.floor(Math.log10(kelvin) + fudge));
  }
  out = Math.abs(out);
  if (n === 0 || out === 0) {
    return 0;
  }
  let adjust = Math.log10(Math.abs(n) / out) + Math.log10(2);
  if (moreExact[to] && Number.isInteger(n)) {
    adjust = -Math.log10(out / Math.abs(n) * moreExact[to]);
  }
  const minprec = 1 - Math.floor(Math.log10(out) + fudge);
  return Math.max(Math.floor(prec + adjust + fudge), minprec);
};
const roundTo = (out, places) => {
  if (places > 0) {
    return withCommas(out.toFixed(places));
  }
  const unit = Math.pow(10, -places);
  return withCommas(String(Math.round(out / unit) * unit));
};
const fmtNumber$1 = (n, sig) => {
  if (!Number.isFinite(n)) {
    return "";
  }
  let str = n.toPrecision(sig);
  if (/e/.test(str)) {
    return Number(str).toLocaleString("en-US");
  }
  str = str.replace(/\.$/, "");
  return withCommas(str);
};
const unitCode = (str = "") => {
  if (!str || units[str] || units[str.toLowerCase()]) {
    return str;
  }
  const lower = str.toLowerCase();
  return Object.keys(names$1).find((code) => names$1[code].includes(lower)) || str;
};
const findFactor = (from, to) => {
  const factors = { [from]: 1 };
  const add = (unit, factor) => {
    factors[unit] ??= factor;
  };
  const queue = [from];
  for (const unit of queue) {
    for (const table of [units, links]) {
      if (Object.hasOwn(table, unit)) {
        add(table[unit].to, factors[unit] * table[unit].factor);
      }
      Object.keys(table).forEach((key) => {
        if (table[key].to === unit) {
          add(key, factors[unit] / table[key].factor);
        }
      });
    }
    if (Object.hasOwn(factors, to)) {
      return factors[to];
    }
    queue.push(...Object.keys(factors).filter((key) => !queue.includes(key)));
  }
  return null;
};
const convertUnits = (value, from, to, opts = {}) => {
  from = unitCode(from);
  to = unitCode(to);
  const outUnit = (unit2, out2) => spellOutput(opts) || unit2 === "acre" ? unitName(unit2, out2, opts) : unitSymbol(unit2);
  let n = Number(value.replace(/,/g, ""));
  if (!Number.isFinite(n)) {
    return null;
  }
  let format = (out2, kelvin) => roundTo(out2, defaultPlaces(value, n, out2, to, kelvin));
  if (opts.sigfig) {
    format = (out2) => fmtNumber$1(out2, Number(opts.sigfig));
  }
  if (opts.precision !== void 0 && /^-?\d+$/.test(opts.precision)) {
    format = (out2) => roundTo(out2, Number(opts.precision));
  }
  const tempNames = { degC: "C", degF: "F", degK: "K", "\xB0C": "C", "\xB0F": "F" };
  from = tempNames[from] || from;
  to = tempNames[to] || to;
  const temps = { C: ["F", (x) => x * 9 / 5 + 32], F: ["C", (x) => (x - 32) * 5 / 9], K: ["C", (x) => x - 273.15] };
  if (Object.hasOwn(temps, from)) {
    let [def, fn] = temps[from];
    to ||= def;
    if (to === "C" && from === "C") {
      return null;
    }
    let out2 = fn(n);
    if (from === "C" && to === "K") {
      out2 = n + 273.15;
    } else if (to !== def) {
      return null;
    }
    const kelvin = { C: n + 273.15, F: (n - 32) * 5 / 9 + 273.15, K: n }[from];
    return `${format(out2, kelvin)} ${unitSymbol(to)}`;
  }
  const unitKey = (str) => names$1[str] ? str : str.toLowerCase();
  let unit = units[unitKey(from)];
  if (!unit) {
    return null;
  }
  to ||= unit.to;
  const factor = to === unit.to ? unit.factor : findFactor(unitKey(from), unitKey(to));
  if (!factor) {
    return null;
  }
  const out = format(n * factor);
  return `${out} ${outUnit(to, out)}`;
};
const rangeWords = /* @__PURE__ */ new Set(["-", "\u2013", "to", "and", "or", "by", "x", "xx", "\xD7"]);
const plusMinus = (upper = "", lower = "") => {
  const [up, low] = [upper, lower].map((str) => str.replace(/^[-+−±]/, ""));
  return low ? `+${up}\u2212${low}` : `\xB1${up}`;
};
var functions = {
  // https://en.wikipedia.org/wiki/Template:± - {{±|5}} → ±5, {{±|5|3}} → +5−3
  "\xB1": (tmpl, parse = parseTextArguments) => {
    const obj = parse(tmpl, ["upper", "lower"]);
    return { data: null, replacement: plusMinus(obj.upper, obj.lower) };
  },
  transliteration: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["1", "2", "3"]);
    return { data: null, replacement: obj["3"] ?? obj["2"] ?? "" };
  },
  //https://en.wikipedia.org/wiki/Template:Ra
  // {{RA|5|35|17.3}} → 5h 35m 17.3s
  ra: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["hours", "minutes", "seconds"]);
    let str = `${obj.hours || 0}h`;
    if (obj.minutes !== void 0) {
      str += ` ${obj.minutes}m`;
    }
    if (obj.seconds !== void 0) {
      str += ` ${obj.seconds}s`;
    }
    return { data: null, replacement: str };
  },
  //https://en.wikipedia.org/wiki/Template:Deg2HMS
  // {{Deg2HMS|83.82}} → 05h 35m 16.8s
  deg2hms: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["degrees", "sup"]);
    let deg = Number(obj.degrees);
    if (!Number.isFinite(deg)) {
      return { data: null, replacement: (obj.degrees || "") + "\xB0" };
    }
    let total = (deg % 360 + 360) % 360 / 15;
    let h = Math.floor(total);
    let m = Math.floor((total - h) * 60);
    let sec = ((total - h) * 60 - m) * 60;
    let str = `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${sec.toFixed(1).padStart(4, "0")}s`;
    return { data: null, replacement: str };
  },
  //https://en.wikipedia.org/wiki/Template:HMS2deg
  // {{HMS2deg|5|35|17.3}} → 83.822083
  hms2deg: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["hours", "minutes", "seconds", "precision"]);
    let h = Number(obj.hours) || 0;
    let m = Number(obj.minutes) || 0;
    let sec = Number(obj.seconds) || 0;
    let deg = (h + m / 60 + sec / 3600) * 15;
    let precision = Number(obj.precision);
    if (!Number.isFinite(precision)) {
      precision = 6;
    }
    return { data: null, replacement: String(Number(deg.toFixed(precision))) };
  },
  //https://en.wikipedia.org/wiki/Template:Decdeg
  // {{Decdeg|52|31|7|N}} → 52.518611
  decdeg: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["deg", "min", "sec", "hem", "rnd"]);
    let deg = Number(obj.deg ?? obj.degrees);
    if (!Number.isFinite(deg)) {
      return { data: null, replacement: (obj.deg || obj.degrees || "") + "\xB0" };
    }
    let sign = deg < 0 ? -1 : 1;
    let num = Math.abs(deg) + (Number(obj.min) || 0) / 60 + (Number(obj.sec) || 0) / 3600;
    num *= sign;
    if (/^[sw]$/i.test(obj.hem || "")) {
      num *= -1;
    }
    let rnd = Number(obj.rnd);
    if (!Number.isFinite(rnd)) {
      rnd = 6;
    }
    return { data: null, replacement: String(Number(num.toFixed(rnd))) };
  },
  //https://en.wikipedia.org/wiki/Template:Sortname
  sortname: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["first", "last", "target", "sort"]);
    let name = `${obj.first || ""} ${obj.last || ""}`;
    name = name.trim();
    if (obj.nolink) {
      return { data: null, replacement: obj.target || name };
    }
    if (obj.dab) {
      name += ` (${obj.dab})`;
      if (obj.target) {
        obj.target += ` (${obj.dab})`;
      }
    }
    if (obj.target) {
      return { data: null, replacement: `[[${obj.target}|${name}]]` };
    }
    return { data: null, replacement: `[[${name}]]` };
  },
  // https://en.wikipedia.org/wiki/Template:First_word
  "first word": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text"]);
    let str = obj.text || "";
    if (obj.sep) {
      return { data: null, replacement: str.split(obj.sep)[0] };
    }
    return { data: null, replacement: str.split(" ")[0] };
  },
  trunc: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["str", "len"]);
    return { data: null, replacement: (obj.str || "").substr(0, obj.len) };
  },
  "str mid": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["str", "start", "end"]) || {};
    let start = parseInt(obj.start, 10) - 1;
    let end = parseInt(obj.end, 10);
    return { data: null, replacement: (obj.str || "").substr(start, end) };
  },
  // https://en.wikipedia.org/wiki/Template:Reign
  // {{reign|1901|1910}} → r. 1901–1910
  reign: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["start", "end"]);
    let start = obj.start || "";
    let end = obj.end || "";
    let dash = / /.test(start) || / /.test(end) ? " \u2013 " : "\u2013";
    return { data: null, replacement: `r. ${start}${dash}${end}`.trim() };
  },
  // https://en.wikipedia.org/wiki/Template:Circa
  // {{circa|1901}} → c. 1901, {{circa|1901|1910}} → c. 1901 – c. 1910
  circa: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["start", "end"]);
    if (!obj.start && obj.start !== 0) {
      return { data: null, replacement: "c. " };
    }
    let str = `c. ${obj.start}`;
    if (obj.end) {
      str += ` \u2013 c. ${obj.end}`;
    }
    return { data: null, replacement: str };
  },
  // https://en.wikipedia.org/wiki/Template:Duration
  // {{duration|1|2|3}} → 1:02:03, {{duration|m=4|s=5}} → 4:05, {{duration|3:45}} → 3:45
  duration: (tmpl, parse = parseTextArguments) => {
    const obj = parse(tmpl, ["h", "m", "s"]);
    const isText = obj.duration || obj.h && !Number.isFinite(Number(obj.h));
    if (isText) {
      return { data: null, replacement: obj.duration || obj.h };
    }
    const parts = [obj.m, obj.s];
    if (obj.h) {
      parts.unshift(obj.h);
    }
    const nums = parts.map((str) => Number(str || 0));
    if (!nums.every(Number.isFinite) || nums.every((n) => n === 0)) {
      return { data: null, replacement: "" };
    }
    const padded = nums.map((n, i) => i > 0 && n < 10 ? `0${n}` : String(n));
    return { data: null, replacement: padded.join(":") };
  },
  // https://en.wikipedia.org/wiki/Template:Key_press
  // {{key press|Ctrl|C}} → Ctrl+C
  "key press": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let arr = (obj.list || []).filter((s) => s);
    return { data: null, replacement: arr.join(obj.chain || "+") };
  },
  // https://en.wikipedia.org/wiki/Template:Rnd
  // {{rnd|3.14159|2}} → 3.14
  rnd: (tmpl, parse = parseTextArguments) => {
    const data = parse(tmpl, ["val", "decimals"]);
    if (data.decimals === void 0) {
      return { data: null, replacement: data.val || "" };
    }
    return { data: null, replacement: roundNumber(data.val, data.decimals, Math.round) || data.val || "" };
  },
  // https://en.wikipedia.org/wiki/Template:Abs
  // {{abs|x}} → |x|
  abs: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    return { data: null, replacement: `&#124;${data.text || ""}&#124;` };
  },
  // https://en.wikipedia.org/wiki/Template:Decade_link
  // [[{{decade link|1960}}]] → [[1960s]], but [[{{decade link|1900}}]] → [[1900s (decade)|1900s]]
  "decade link": (tmpl, parse = parseTextArguments) => {
    let { year } = parse(tmpl, ["year"]);
    return { data: null, replacement: Number(year) % 100 === 0 ? `${year}s (decade)|${year}s` : `${year}s` };
  },
  // https://en.wikipedia.org/wiki/Template:Decade
  decade: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["year"]);
    let year = Number(obj.year);
    year = Math.floor(year / 10) * 10;
    return { data: null, replacement: `${year}s` };
  },
  // https://en.wikipedia.org/wiki/Template:Century
  century: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["year"]);
    let year = parseInt(obj.year, 10);
    let century = Math.floor((year - 1) / 100) + 1 - (year < 1 ? 1 : 0);
    return { data: null, replacement: `${century}` };
  },
  //https://en.wikipedia.org/wiki/Template:Radic
  radic: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["after", "before"]);
    return { data: null, replacement: `${obj.before || ""}\u221A${obj.after || ""}` };
  },
  "medical cases chart/row": (tmpl) => {
    return { data: null, replacement: tmpl };
  },
  //https://en.wikipedia.org/wiki/Template:OldStyleDate - {{OldStyleDate|2 February|1905|20 January}} → 2 February [O.S. 20 January] 1905
  oldstyledate: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["date", "year", "old"]);
    let old = obj.old ? ` [O.S. ${obj.old}]` : "";
    return { data: null, replacement: `${obj.date}${old}${obj.year ? " " + obj.year : ""}` };
  },
  // the year comes before the bracket, or there is none
  oldstyledatedy: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["date", "year", "old"]);
    return { data: null, replacement: `${obj.date} ${obj.year} [O.S. ${obj.old}]` };
  },
  oldstyledateny: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["date", "old"]);
    return { data: null, replacement: `${obj.date} [O.S. ${obj.old}]` };
  },
  //formatting things - https://en.wikipedia.org/wiki/Template:Nobold
  braces: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text"]);
    let attrs = "";
    if (obj.list) {
      attrs = "|" + obj.list.join("|");
    }
    return { data: null, replacement: "{{" + (obj.text || "") + attrs + "}}" };
  },
  pagelist: (tmpl, parse = parseTextArguments) => {
    let arr = parse(tmpl).list || [];
    return { data: null, replacement: arr.join(", ") };
  },
  // not perfect - https://en.m.wikipedia.org/wiki/Template:Interlinear
  interlinear: (tmpl, parse = parseTextArguments) => {
    let arr = parse(tmpl).list || [];
    return { data: null, replacement: arr.join("\n\n") };
  },
  //actually rendering these links removes the text.
  //https://en.wikipedia.org/wiki/Template:Catlist
  catlist: (tmpl, parse = parseTextArguments) => {
    let arr = parse(tmpl).list || [];
    return { data: null, replacement: arr.join(", ") };
  },
  //https://en.wikipedia.org/wiki/Template:Br_separated_entries
  "br separated entries": (tmpl, parse = parseTextArguments) => {
    let arr = parse(tmpl).list || [];
    return { data: null, replacement: arr.join("\n\n") };
  },
  "comma separated entries": (tmpl, parse = parseTextArguments) => {
    let arr = parse(tmpl).list || [];
    return { data: null, replacement: arr.join(", ") };
  },
  //https://en.wikipedia.org/wiki/Template:Bare_anchored_list
  "anchored list": (tmpl, parse = parseTextArguments) => {
    let arr = parse(tmpl).list || [];
    arr = arr.map((str, i) => `${i + 1}. ${str}`);
    return { data: null, replacement: arr.join("\n\n") };
  },
  "bulleted list": (tmpl, parse = parseTextArguments) => {
    let arr = splitItems(parse(tmpl).list).map((str) => "\u2022 " + str);
    return { data: null, replacement: arr.join("\n\n") };
  },
  // {{portal-inline|Science fiction}} → Science fiction portal
  "portal-inline": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["portal"]);
    return { data: null, replacement: obj.portal ? `${obj.portal} portal` : "" };
  },
  // {{EC number|2.6.1.12}} → EC 2.6.1.12
  "ec number": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["id"]);
    return { data: null, replacement: obj.id ? `EC ${obj.id}` : "" };
  },
  // https://en.wikipedia.org/wiki/Template:Lookfrom
  lookfrom: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["prefix"]);
    return { data: null, replacement: obj.prefix ? `All pages with titles beginning with ${obj.prefix}` : "" };
  },
  // an archive link to a deprecated host - only the title is still shown
  "deprecated archive": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    return { data: null, replacement: obj.title || "" };
  },
  //https://en.wikipedia.org/wiki/Template:Term
  term: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["term"]);
    return { data: null, replacement: `${obj.term}:` };
  },
  linum: (tmpl, parse = parseTextArguments) => {
    let { num, text } = parse(tmpl, ["num", "text"]);
    return { data: null, replacement: `${num}. ${text}` };
  },
  "block indent": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let text = obj["1"] || obj.text || (obj.list || [])[0] || "";
    if (text) {
      return { data: null, replacement: "\n" + text + "\n" };
    }
    return { data: null, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:Lbs
  lbs: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text"]);
    return { data: null, replacement: `[[${obj.text} Lifeboat Station|${obj.text}]]` };
  },
  //Foo-class
  lbc: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text"]);
    return { data: null, replacement: `[[${obj.text}-class lifeboat|${obj.text}-class]]` };
  },
  lbb: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text"]);
    return { data: null, replacement: `[[${obj.text}-class lifeboat|${obj.text}]]` };
  },
  //https://www.mediawiki.org/wiki/Help:Magic_words#Formatting
  "#dateformat": (tmpl, parse = parseTextArguments) => {
    tmpl = tmpl.replace(/:/, "|");
    let obj = parse(tmpl, ["date", "format"]);
    return { data: null, replacement: obj.date };
  },
  //https://www.mediawiki.org/wiki/Help:Magic_words#Formatting
  lc: (tmpl, parse = parseTextArguments) => {
    tmpl = tmpl.replace(/:/, "|");
    let obj = parse(tmpl, ["text"]);
    return { data: null, replacement: (obj.text || "").toLowerCase() };
  },
  //https://www.mediawiki.org/wiki/Help:Magic_words#Formatting
  uc: (tmpl, parse = parseTextArguments) => {
    tmpl = tmpl.replace(/:/, "|");
    let obj = parse(tmpl, ["text"]);
    return { data: null, replacement: (obj.text || "").toUpperCase() };
  },
  lcfirst: (tmpl, parse = parseTextArguments) => {
    tmpl = tmpl.replace(/:/, "|");
    let text = parse(tmpl, ["text"]).text;
    if (!text) {
      return { data: null, replacement: "" };
    }
    return { data: null, replacement: text[0].toLowerCase() + text.substr(1) };
  },
  ucfirst: (tmpl, parse = parseTextArguments) => {
    tmpl = tmpl.replace(/:/, "|");
    let text = parse(tmpl, ["text"]).text;
    if (!text) {
      return { data: null, replacement: "" };
    }
    return { data: null, replacement: text[0].toUpperCase() + text.substr(1) };
  },
  padleft: (tmpl, parse = parseTextArguments) => {
    tmpl = tmpl.replace(/:/, "|");
    let obj = parse(tmpl, ["text", "num", "str"]);
    let text = obj.text || "";
    return { data: null, replacement: text.padStart(Math.min(Number(obj.num) || 0, maxPadding), obj.str || "0") };
  },
  padright: (tmpl, parse = parseTextArguments) => {
    tmpl = tmpl.replace(/:/, "|");
    let obj = parse(tmpl, ["text", "num", "str"]);
    let text = obj.text || "";
    return { data: null, replacement: text.padEnd(Math.min(Number(obj.num) || 0, maxPadding), obj.str || "0") };
  },
  //https://en.wikipedia.org/wiki/Template:Abbrlink
  abbrlink: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["abbr", "page"]);
    if (obj.page) {
      return { data: null, replacement: `[[${obj.page}|${obj.abbr}]]` };
    }
    return { data: null, replacement: `[[${obj.abbr}]]` };
  },
  // https://en.wikipedia.org/wiki/Template:Own
  own: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["author"]);
    let str = "Own work";
    if (obj.author) {
      str += " by " + obj.author;
    }
    return { data: null, replacement: str };
  },
  //https://www.mediawiki.org/wiki/Help:Magic_words#Formatting
  formatnum: (tmpl, parse = parseTextArguments) => {
    tmpl = tmpl.replace(/:/, "|");
    let obj = parse(tmpl, ["number", "flag"]);
    let str = obj.number || "";
    str = str.replace(/,/g, "");
    if (obj.flag === "R" || obj.flag === "NOSEP") {
      return { data: null, replacement: str };
    }
    return { data: null, replacement: groupDigits(str) };
  },
  //https://en.wikipedia.org/wiki/Template:Frac
  fraction: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["a", "b", "c"]);
    if (obj.c) {
      return { data: null, replacement: `${obj.a} ${obj.b}/${obj.c}` };
    }
    if (obj.b) {
      return { data: null, replacement: `${obj.a}/${obj.b}` };
    }
    return { data: null, replacement: `1/${obj.a}` };
  },
  //https://en.wikipedia.org/wiki/Template:Convert#Ranges_of_values
  // {{convert|37|ft|m}} → 37 feet (11 m) - the input unit is spelled out, the output abbreviated
  convert: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["num", "two", "three", "four", "five", "six", "seven", "eight", "nine"]);
    if (obj.template === "cvt" && obj.abbr === void 0) {
      obj.abbr = "on";
    }
    const fmtNum = (n = "") => /^-?\d+(\.\d+)?$/.test(n) && obj.comma !== "off" ? withCommas(n) : n;
    const input = (unit = "", value = "") => spellInput(obj) ? unitName(unit, value, obj) : unitSymbol(unit);
    const args = [obj.two, obj.three, obj.four, obj.five, obj.six, obj.seven, obj.eight, obj.nine];
    const values = [{ sep: "", num: obj.num }];
    while (rangeWords.has(args[0]) && args[2]) {
      const [sep, num] = args.splice(0, 2);
      values.push({ sep: sep === "xx" ? " \xD7 " : ` ${sep} `, num });
    }
    if (values.length > 1) {
      const [from, to2] = args;
      let str2 = `${values.map((o) => o.sep + fmtNum(o.num)).join("")} ${input(from, values.at(-1).num)}`;
      const converted2 = values.map((o) => to2 ? convertUnits(o.num, from, to2, { abbr: obj.abbr }) : null);
      if (converted2.every((c) => c)) {
        const unit = converted2.at(-1).replace(/^[^ ]+/, "");
        str2 += ` (${values.map((o, k) => o.sep + converted2[k].split(" ")[0]).join("")}${unit})`;
      }
      return { data: null, replacement: str2 };
    }
    if (obj.two === "-" || obj.two === "to" || obj.two === "and") {
      return { data: null, replacement: `${fmtNum(obj.num)} ${obj.two} ${input(obj.three, obj.num)}` };
    }
    if (obj.three && /^[0-9.]+$/.test(obj.three) && obj.four && /^[a-z]+$/i.test(obj.four)) {
      return {
        data: null,
        replacement: `${fmtNum(obj.num)} ${input(obj.two, obj.num)} ${fmtNum(obj.three)} ${input(obj.four, obj.three)}`
      };
    }
    let str = `${fmtNum(obj.num)} ${input(obj.two, obj.num)}`;
    if (obj.adj === "on") {
      str = `${fmtNum(obj.num)}-${input(obj.two, obj.num)}`;
    }
    let to = obj.three;
    let precision = obj.four;
    if (/^-?\d+$/.test(obj.three || "") && !obj.four) {
      to = void 0;
      precision = obj.three;
    }
    let converted = convertUnits(obj.num || "", obj.two || "", to, {
      precision,
      sigfig: obj.sigfig,
      abbr: obj.abbr,
      sp: obj.sp
    });
    if (converted && obj.disp !== "output only" && obj.disp !== "number") {
      str += ` (${converted})`;
    } else if (converted && obj.disp === "output only") {
      str = converted;
    }
    return { data: null, replacement: str };
  },
  // https://en.wikipedia.org/wiki/Template:Tl - {{tl|foo}} → {{foo}}, {{tlx|foo|bar}} → {{foo|bar}}
  tl: (tmpl, parse = parseTextArguments) => {
    let arr = (parse(tmpl).list || []).filter((s) => s);
    return { data: null, replacement: arr.length ? `{{${arr.join("|")}}}` : "" };
  },
  // https://en.wikipedia.org/wiki/Template:Annotated_link - {{annotated link|Foo|Bar}} → [[Foo|Bar]]
  // (wikipedia appends the page's short description, which we don't have)
  "annotated link": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["page", "text"]);
    if (!obj.page) {
      return { data: null, replacement: "" };
    }
    return { data: null, replacement: `[[${obj.page}|${obj.text || obj.page}]]` };
  },
  // https://en.wikipedia.org/wiki/Template:Gloss - {{gloss|something learned}} → 'something learned'
  gloss: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text"]);
    return { data: null, replacement: obj.text ? `'${obj.text}'` : "" };
  },
  // {{elc|ammonia|NH3}} → NH3 - the second argument is the text, if given
  elc: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["first", "second"]);
    return { data: null, replacement: obj.second || obj.first || "" };
  },
  // https://en.wikipedia.org/wiki/Template:Para - {{para|url|value}} → url=value
  // (wikipedia shows a leading pipe, but a line starting with '|' would parse as a list)
  para: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["name", "value"]);
    return { data: null, replacement: `${obj.name || ""}=${obj.value || ""}` };
  },
  // --- talk-page templates - https://en.wikipedia.org/wiki/Template:No_ping
  noping: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let names = (obj.list || []).map((name, i) => obj[`label${i + 1}`] || obj.label || name);
    return { data: null, replacement: names.join(", ") };
  },
  // {{user|JayWalsh}} → JayWalsh (talk · contribs)
  user: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["name"]);
    return { data: null, replacement: obj.name ? `${obj.name} (talk \xB7 contribs)` : "" };
  },
  // {{querylink|Special:Search|qs=search=Foo|Foo}} → Foo
  querylink: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["page", "text"]);
    return { data: null, replacement: obj.text || obj.page || "" };
  },
  //this one's a little different
  won: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    return { data: null, replacement: data.place || data.text || titlecase(data.template) };
  },
  //a convulated way to make a xml tag - https://en.wikipedia.org/wiki/Template:Tag
  tag: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["tag", "open"]);
    const ignore = {
      span: true,
      div: true,
      p: true
    };
    if (!obj.open || obj.open === "pair") {
      if (ignore[obj.tag]) {
        return { data: null, replacement: obj.content || "" };
      }
      return { data: null, replacement: `<${obj.tag} ${obj.attribs || ""}>${obj.content || ""}</${obj.tag}>` };
    }
    return { data: null, replacement: "" };
  },
  //dumb inflector - https://en.wikipedia.org/wiki/Template:Plural
  plural: (tmpl, parse = parseTextArguments) => {
    if (/^\{\{\s*plural\s*:/i.test(tmpl)) {
      tmpl = tmpl.replace(/plural\s*:/i, "plural|");
      let obj2 = parse(tmpl, ["num", "singular", "plural"]);
      let n = Number(String(obj2.num || "").replace(/,/g, ""));
      if (Math.abs(n) === 1) {
        return { data: null, replacement: obj2.singular || "" };
      }
      return { data: null, replacement: obj2.plural ?? obj2.singular ?? "" };
    }
    let obj = parse(tmpl, ["num", "word"]);
    let num = Number(obj.num);
    let word = obj.word;
    if (num !== 1) {
      if (/.y$/.test(word)) {
        word = word.replace(/y$/, "ies");
      } else {
        word += "s";
      }
    }
    return { data: null, replacement: num + " " + word };
  },
  //https://en.wikipedia.org/wiki/Template:DEC
  dec: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["degrees", "minutes", "seconds"]);
    let str = (obj.degrees || 0) + "\xB0";
    if (obj.minutes) {
      str += obj.minutes + `\u2032`;
    }
    if (obj.seconds) {
      str += obj.seconds + "\u2033";
    }
    return { data: null, replacement: str };
  },
  //https://en.wikipedia.org/wiki/Template:Val
  val: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["number", "uncertainty", "lower"]);
    let num = obj.number;
    if (num && Number(num)) {
      num = groupDigits(num);
    }
    let str = num || "";
    if (obj.uncertainty?.startsWith("(")) {
      str += obj.uncertainty;
    } else if (obj.uncertainty) {
      str += plusMinus(obj.uncertainty, obj.lower);
      if (obj.e && !obj.lower) {
        str = `(${str})`;
      }
    }
    if (obj.e) {
      str += `\xD710${superscript(obj.e)}`;
    }
    if (obj.p) {
      str = obj.p + str;
    }
    if (obj.s) {
      str += obj.s;
    }
    if (obj.u || obj.ul || obj.upl) {
      str = str + " " + unitSymbol(obj.u || obj.ul || obj.upl);
    }
    return { data: null, replacement: str };
  },
  //{{percentage | numerator | denominator | decimals to round to (zero or greater) }}
  percentage: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["numerator", "denominator", "decimals"]);
    let num = Number(obj.numerator) / Number(obj.denominator);
    num *= 100;
    if (isNaN(num)) {
      return { data: null, replacement: "" };
    }
    let dec = Number(obj.decimals) || 0;
    return { data: null, replacement: `${num.toFixed(dec)}%` };
  },
  // this one is re-used by i18n
  small: (tmpl, _parse = parseTextArguments, opts) => {
    let obj = parseArguments$2(tmpl, [], opts);
    if (obj.list && obj.list[0]) {
      return { data: null, replacement: obj.list[0].wiki };
    }
    return { data: null, replacement: "" };
  },
  // {{Percent-done|done=N|total=N|digits=N}}
  "percent-done": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["done", "total", "digits"]);
    let num = percentage({
      numerator: obj.done,
      denominator: obj.total,
      decimals: obj.digits
    });
    if (num === null) {
      return { data: null, replacement: "" };
    }
    return { data: null, replacement: `${obj.done} (${num}%) done` };
  },
  loop: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["times", "text"]);
    let n = Math.min(Number(data.times) || 0, maxPadding);
    let out = "";
    for (let i = 0; i < n; i += 1) {
      out += data.text || "";
    }
    return { data: null, replacement: out };
  },
  "str len": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    return { data: null, replacement: String((data.text || "").trim().length) };
  },
  digits: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    return { data: null, replacement: (data.text || "").replace(/[^0-9]/g, "") };
  },
  resize: (tmpl, _parse = parseTextArguments, opts) => {
    const { n, text } = parseArguments$2(tmpl, ["n", "text"], opts);
    return { data: null, replacement: text?.wiki || n?.wiki || "" };
  },
  "last word": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    let arr = (data.text || "").split(/ /g);
    return { data: null, replacement: arr.at(-1) || "" };
  },
  // https://en.wikipedia.org/wiki/Template:Replace - replaces every occurrence
  replace: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text", "from", "to"]);
    if (!data.from) {
      return { data: null, replacement: data.text || "" };
    }
    let to = data.to || (/\|\s+\}\}$/.test(tmpl) ? " " : "");
    return { data: null, replacement: (data.text || "").split(data.from).join(to) };
  },
  // https://en.wikipedia.org/wiki/Template:Str_rep - replaces only the first occurrence
  "str rep": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text", "from", "to"]);
    if (!data.from) {
      return { data: null, replacement: data.text || "" };
    }
    return { data: null, replacement: (data.text || "").replace(data.from, () => data.to || "") };
  },
  // https://en.wikipedia.org/wiki/Template:Delink - [[a|b]] → b
  delink: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    let str = data.text || "";
    str = str.replace(/\[\[([^\][]*)\]\]/g, (_m, inner) => inner.split("|").pop());
    return { data: null, replacement: str };
  },
  "title case": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    let txt = data.text || "";
    return {
      data: null,
      replacement: txt.split(/ /).map((w, i) => {
        if (i > 0 && w === "the" || w === "of") {
          return w;
        }
        return titlecase(w);
      }).join(" ")
    };
  },
  "no spam": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["account", "domain"]);
    return { data: null, replacement: `${data.account || ""}@${data.domain}` };
  },
  "baseball year": (tmpl, parse = parseTextArguments) => {
    let year = parse(tmpl, ["year"]).year || "";
    return { data: null, replacement: `[[${year} in baseball|${year}]]` };
  },
  "mlb year": (tmpl, parse = parseTextArguments) => {
    let year = parse(tmpl, ["year"]).year || "";
    return { data: null, replacement: `[[${year} Major League Baseball season|${year}]]` };
  },
  "nlds year": (tmpl, parse = parseTextArguments) => {
    let { year } = parse(tmpl, ["year"]);
    return { data: null, replacement: `[[${year || ""} National League Division Series|${year}]]` };
  },
  "alds year": (tmpl, parse = parseTextArguments) => {
    let { year } = parse(tmpl, ["year"]);
    return { data: null, replacement: `[[${year || ""} American League Division Series|${year}]]` };
  },
  "nfl year": (tmpl, parse = parseTextArguments) => {
    let { year, other } = parse(tmpl, ["year", "other"]);
    if (other && year) {
      return { data: null, replacement: `[[${year} NFL season|${year}]]\u2013[[${other} NFL season|${other}]]` };
    }
    return { data: null, replacement: `[[${year || ""} NFL season|${year}]]` };
  },
  "nfl playoff year": (tmpl, parse = parseTextArguments) => {
    let { year } = parse(tmpl, ["year"]);
    year = Number(year);
    let after = year + 1;
    return { data: null, replacement: `[[${year}\u2013${after} NFL playoffs|${year}]]` };
  },
  // {{nba year|2001}} → 2001–02
  "nba year": (tmpl, parse = parseTextArguments) => {
    let { year } = parse(tmpl, ["year"]);
    year = Number(year);
    let after = year + 1;
    return { data: null, replacement: `[[${year}\u2013${after} NBA season|${year}\u2013${shortYear(year, after)}]]` };
  },
  "mhl year": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["year"]);
    let year = Number(data.year);
    let after = year + 1;
    return { data: null, replacement: `[[${year}\u2013${after} NHL season|${year}\u2013${shortYear(year, after)}]]` };
  },
  // some math
  min: (tmpl, parse = parseTextArguments) => {
    let arr = parse(tmpl).list || [];
    let min = Number(arr[0]) || 0;
    arr.forEach((str) => {
      let n = Number(str);
      if (!isNaN(n) && n < min) {
        min = n;
      }
    });
    return { data: null, replacement: String(min) };
  },
  max: (tmpl, parse = parseTextArguments) => {
    let arr = parse(tmpl).list || [];
    let max = Number(arr[0]) || 0;
    arr.forEach((str) => {
      let n = Number(str);
      if (!isNaN(n) && n > max) {
        max = n;
      }
    });
    return { data: null, replacement: String(max) };
  },
  // US-politics
  uspolabbr: (tmpl, parse = parseTextArguments) => {
    let { party, state, house } = parse(tmpl, ["party", "state", "house", "link"]);
    if (!party || !state) {
      return { data: null, replacement: "" };
    }
    let out = `${party}\u2011${state}`;
    if (house) {
      out += ` ${toOrdinal(house)}`;
    }
    return { data: null, replacement: out };
  },
  // https://en.wikipedia.org/wiki/Template:Ushr
  ushr: (tmpl, parse = parseTextArguments) => {
    let { state, num, type } = parse(tmpl, ["state", "num", "type"]);
    let link = "";
    if (num === "AL") {
      link = `${state}'s at-large congressional district`;
    } else {
      num = toOrdinal(Number(num));
      return { data: null, replacement: `${state}'s ${num} congressional district` };
    }
    if (type) {
      type = type.toLowerCase();
      num = num === "AL" ? "At-large" : num;
      if (type === "e") {
        return { data: null, replacement: `[[${link}|${num}]]` };
      }
      if (type === "u") {
        return { data: null, replacement: `[[${link}|${state}]]` };
      }
      if (type === "b" || type === "x") {
        return { data: null, replacement: `[[${link}|${state} ${num}]]` };
      }
    }
    return { data: null, replacement: `[[${link}]]` };
  },
  // transit station links
  metro: (tmpl, parse = parseTextArguments) => {
    let { name, dab } = parse(tmpl, ["name", "dab"]);
    if (dab) {
      return { data: null, replacement: `[[${name} station (${dab})|${name}]]` };
    }
    return { data: null, replacement: `[[${name} station|${name}]]` };
  },
  station: (tmpl, parse = parseTextArguments) => {
    let { name, dab } = parse(tmpl, ["name", "x", "dab"]);
    if (dab) {
      return { data: null, replacement: `[[${name} station (${dab})|${name}]]` };
    }
    return { data: null, replacement: `[[${name} station|${name}]]` };
  },
  bssrws: (tmpl, parse = parseTextArguments) => {
    let { one, two } = parse(tmpl, ["one", "two"]);
    let name = one;
    if (two) {
      name += " " + two;
    }
    return { data: null, replacement: `[[${name} railway station|${name}]]` };
  },
  stnlnk: (tmpl, parse = parseTextArguments) => {
    let { name, dab } = parse(tmpl, ["name", "dab"]);
    if (dab) {
      return { data: null, replacement: `[[${name} railway station (${dab})|${name}]]` };
    }
    return { data: null, replacement: `[[${name} railway station|${name}]]` };
  },
  // https://en.wikipedia.org/wiki/Template:Station_link
  "station link": (tmpl, parse = parseTextArguments) => {
    let { station, system } = parse(tmpl, ["system", "station"]);
    return { data: null, replacement: station || system };
  },
  "line link": (tmpl, parse = parseTextArguments) => {
    let { station, system } = parse(tmpl, ["system", "station"]);
    return { data: null, replacement: station || system };
  },
  subway: (tmpl, parse = parseTextArguments) => {
    let { name } = parse(tmpl, ["name"]);
    return { data: null, replacement: `[[${name} subway station|${name}]]` };
  },
  "lrt station": (tmpl, parse = parseTextArguments) => {
    let { name } = parse(tmpl, ["name"]);
    return { data: null, replacement: `[[${name} LRT station|${name}]]` };
  },
  "mrt station": (tmpl, parse = parseTextArguments) => {
    let { name } = parse(tmpl, ["name"]);
    return { data: null, replacement: `[[${name} MRT station|${name}]]` };
  },
  rht: (tmpl, parse = parseTextArguments) => {
    let { name } = parse(tmpl, ["name"]);
    return { data: null, replacement: `[[${name} railway halt|${name}]]` };
  },
  ferry: (tmpl, parse = parseTextArguments) => {
    let { name } = parse(tmpl, ["name"]);
    return { data: null, replacement: `[[${name} ferry wharf|${name}]]` };
  },
  tram: (tmpl, parse = parseTextArguments) => {
    let { name, dab } = parse(tmpl, ["name", "dab"]);
    if (dab) {
      return { data: null, replacement: `[[${name} tram stop (${dab})|${name}]]` };
    }
    return { data: null, replacement: `[[${name} tram stop|${name}]]` };
  },
  tstop: (tmpl, parse = parseTextArguments) => {
    let { name, dab } = parse(tmpl, ["name", "dab"]);
    if (dab) {
      return { data: null, replacement: `[[${name} ${dab} stop|${name}]]` };
    }
    return { data: null, replacement: `[[${name} stop|${name}]]` };
  },
  // boats
  // {{ship|Japanese battleship|Yamato}}, {{ship|HMS|Dreadnought|1906|2}}
  ship: (tmpl, parse = parseTextArguments) => {
    let { prefix, name, id, format } = parse(tmpl, ["prefix", "name", "id", "format"]);
    return { data: null, replacement: shipLink(prefix, name, id, format) };
  },
  sclass: (tmpl, parse = parseTextArguments) => {
    let { cl, type } = parse(tmpl, ["cl", "type", "fmt"]);
    return { data: null, replacement: `[[${cl}-class ${type} |''${cl}''-class]] [[${type}]]` };
  },
  "center block": (tmpl, _parse = parseTextArguments, opts) => {
    const { text } = parseArguments$2(tmpl, ["text"], opts);
    return { data: null, replacement: text?.wiki || "" };
  },
  align: (tmpl, _parse = parseTextArguments, opts) => {
    const { text } = parseArguments$2(tmpl, ["dir", "text"], opts);
    return { data: null, replacement: text?.wiki || "" };
  },
  font: (tmpl, _parse = parseTextArguments, opts) => {
    const { text } = parseArguments$2(tmpl, ["text"], opts);
    return { data: null, replacement: text?.wiki || "" };
  },
  float: (tmpl, _parse = parseTextArguments, opts) => {
    const { text, dir } = parseArguments$2(tmpl, ["dir", "text"], opts);
    return { data: null, replacement: text?.wiki || dir?.wiki || "" };
  },
  lower: (tmpl, _parse = parseTextArguments, opts) => {
    const { text, n } = parseArguments$2(tmpl, ["n", "text"], opts);
    return { data: null, replacement: text?.wiki || n?.wiki || "" };
  },
  splitspan: (tmpl, parse = parseTextArguments) => {
    let list = parse(tmpl).list || [];
    return { data: null, replacement: (list[0] || "") + " " + (list[1] || "") };
  },
  bracket: (tmpl, parse = parseTextArguments) => {
    let { text } = parse(tmpl, ["text"]);
    if (text) {
      return { data: null, replacement: `[${text}]` };
    }
    return { data: null, replacement: "[" };
  },
  // https://en.wikipedia.org/wiki/Template:In_title
  "in title": (tmpl, parse = parseTextArguments) => {
    let { title, text } = parse(tmpl, ["title", "text"]);
    if (text) {
      return { data: null, replacement: text };
    }
    if (title) {
      return { data: null, replacement: `All pages with titles containing ${title}` };
    }
    return { data: null, replacement: "" };
  },
  "look from": (tmpl, parse = parseTextArguments) => {
    let { title, text } = parse(tmpl, ["title", "text"]);
    if (text) {
      return { data: null, replacement: text };
    }
    if (title) {
      return { data: null, replacement: `All pages with titles beginning with ${title}` };
    }
    return { data: null, replacement: "" };
  },
  "literal translation": (tmpl, parse = parseTextArguments) => {
    let arr = parse(tmpl).list || [];
    arr = arr.map((str) => `'${str}'`);
    return { data: null, replacement: "lit. " + arr.join(" or ") };
  },
  overset: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["over", "base"]);
    return { data: null, replacement: [data.over || "", data.base || ""].join(" ") };
  },
  underset: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["under", "base"]);
    return { data: null, replacement: [data.base || "", data.under || ""].join(" ") };
  },
  ceil: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["txt"]);
    return { data: null, replacement: `\u2308${data.txt}\u2309` };
  },
  floor: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["txt"]);
    return { data: null, replacement: `\u230A${data.txt}\u230B` };
  },
  "vol.": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["n"]);
    return { data: null, replacement: `vol. ${data.n}` };
  },
  gaps: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl);
    return { data: null, replacement: (data.list || []).join("  ") };
  },
  bra: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["a"]);
    return { data: null, replacement: `\u27E8${data.a || ""}|` };
  },
  ket: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["a"]);
    return { data: null, replacement: `&#124;${data.a || ""}\u27E9` };
  },
  "angle bracket": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["txt"]);
    return { data: null, replacement: `\u27E8${data.txt || ""}\u27E9` };
  },
  "bra-ket": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["a", "b"]);
    return { data: null, replacement: `\u27E8${data.a || ""}|${data.b || ""}\u27E9` };
  },
  braket: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["sym", "a", "b"]);
    if (data.sym === "bra") {
      return { data: null, replacement: `\u27E8${data.a}|` };
    } else if (data.sym === "ket") {
      return { data: null, replacement: `&#124;${data.a || ""}\u27E9` };
    } else {
      return { data: null, replacement: `\u27E8${data.a || ""}|${data.b || ""}\u27E9` };
    }
  },
  pars: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text", "s"]);
    return { data: null, replacement: `(${data.text || ""})` };
  },
  circumfix: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    return { data: null, replacement: `\u27E9${data.text || ""}\u27E8` };
  },
  fluc: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["val", "type"]);
    let n = Number(data.val);
    if (data["custom label"]) {
      return { data: null, replacement: data["custom label"] };
    }
    if (n > 0) {
      return { data: null, replacement: ` +${n}` };
    } else if (n < 0) {
      return { data: null, replacement: ` ${n}` };
    } else if (n === 0) {
      return { data: null, replacement: ` no change ` };
    }
    return { data: null, replacement: data.val || "" };
  },
  "p.": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["a", "b"]);
    if (data.b) {
      if (parseInt(data.b, 10)) {
        return { data: null, replacement: `pp. ${data.a}\u2013${data.b}` };
      } else {
        return { data: null, replacement: `pp. ${data.a}${data.b}` };
      }
    }
    return { data: null, replacement: `p. ${data.a || ""}` };
  },
  subsup: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["symbol", "subscript", "superscript"]);
    return { data: null, replacement: `${data.symbol || ""} ${data.subscript || ""} ${data.superscript || ""}` };
  },
  su: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["p", "b"]);
    return { data: null, replacement: `${data.p || ""} ${data.b || ""}` };
  },
  precision: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["num"]);
    let num = data.num || "";
    if (!num.includes(".") && num !== "0") {
      let end = num.length;
      while (end > 0 && num[end - 1] === "0") {
        end -= 1;
      }
      return { data: null, replacement: (num.length - end) * -1 };
    }
    let dec = num.split(/\./)[1] || "";
    return { data: null, replacement: dec.length };
  },
  intmath: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["sign", "subscript", "superscript"]);
    const signs = {
      int: "\u222B",
      iint: "\u222C",
      iiint: "\u222D",
      oint: "\u222E",
      varointclockwise: "\u2232",
      ointctrclockwise: "\u2233",
      oiint: "\u222F",
      oiiint: "\u2230"
    };
    return { data: null, replacement: `${signs[data.sign] || ""} ${data.superscript || ""} ${data.subscript || ""} ` };
  },
  ldelim: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["a", "b", "sub", "sup"]);
    let after = `${data.sub || ""}${data.sup || ""}`;
    if (data.a === "square") {
      return { data: null, replacement: `[${data.b || ""}]${after}` };
    } else if (data.a === "round") {
      return { data: null, replacement: `(${data.b || ""})${after}` };
    } else if (data.a === "vert") {
      return { data: null, replacement: `|${data.b || ""}|${after}` };
    } else if (data.a === "doublevert") {
      return { data: null, replacement: `||${data.b || ""}||${after}` };
    }
    return { data: null, replacement: `${data.b || ""} ${after}` };
  },
  multiply: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["a", "b"]);
    return { data: null, replacement: Number(data.a) * Number(data.b) };
  },
  sum: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["a", "b"]);
    return { data: null, replacement: Number(data.a) + Number(data.b) };
  },
  round: (tmpl, parse = parseTextArguments) => {
    const data = parse(tmpl, ["val", "decimals"]);
    return { data: null, replacement: roundNumber(data.val, data.decimals, Math.round) };
  },
  rounddown: (tmpl, parse = parseTextArguments) => {
    const data = parse(tmpl, ["val", "decimals"]);
    return { data: null, replacement: roundNumber(data.val, data.decimals, Math.floor) };
  },
  roundup: (tmpl, parse = parseTextArguments) => {
    const data = parse(tmpl, ["val", "decimals"]);
    return { data: null, replacement: roundNumber(data.val, data.decimals, Math.ceil) };
  },
  parity: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["val", "even", "odd"]);
    if (Number(data.val) % 2 === 0) {
      return { data: null, replacement: data.even || "even" };
    }
    return { data: null, replacement: data.odd || "odd" };
  },
  hexadecimal: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["val"]);
    let n = Number(data.val);
    if (!n) {
      return { data: null, replacement: data.val };
    }
    return { data: null, replacement: n.toString(16).toUpperCase() };
  },
  octal: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["val"]);
    let n = Number(data.val);
    if (!n) {
      return { data: null, replacement: data.val };
    }
    return { data: null, replacement: n.toString(8).toUpperCase() + "\u2088" };
  },
  decimal2base: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["n", "radix"]);
    let n = Number(data.n);
    let radix = Number(data.radix);
    if (!n || !radix) {
      return { data: null, replacement: data.n };
    }
    return { data: null, replacement: n.toString(radix).toUpperCase() };
  },
  hex2dec: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["val"]);
    return { data: null, replacement: parseInt(data.val, 16) || data.val };
  },
  ifnotempty: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["cond", "a", "b"]);
    if (data.cond) {
      return { data: null, replacement: data.a };
    }
    return { data: null, replacement: data.b };
  },
  both: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["a", "b"]);
    if (data.a && data.b) {
      return { data: null, replacement: "1" };
    }
    return { data: null, replacement: "" };
  },
  ifnumber: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["n", "yes", "no"]);
    if (!isNaN(Number(data.n))) {
      return { data: null, replacement: data.yes || "1" };
    }
    return { data: null, replacement: data.no || "" };
  },
  "order of magnitude": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["val"]);
    const num = Math.abs(Number(data.val));
    if (!Number.isFinite(num) || num === 0) {
      return { data: null, replacement: "0" };
    }
    return { data: null, replacement: String(Math.floor(Math.log10(num))) };
  },
  "percent and number": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["number", "total", "decimals"]);
    let n = Number(data.number) / Number(data.total);
    n *= 100;
    let dec = Number(data.decimals) || 0;
    return { data: null, replacement: `${n.toFixed(dec)}% (${groupDigits(String(data.number))})` };
  },
  music: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["glyph"]);
    let glyphs = {
      flat: "\u266D",
      b: "\u266D",
      sharp: "\u266F",
      "#": "\u266F",
      natural: "\u266E",
      n: "\u266E",
      doubleflat: "\u{1D12B}",
      bb: "\u{1D12B}",
      "##": "\u{1D12A}",
      doublesharp: "\u{1D12A}",
      quarternote: "\u2669",
      quarter: "\u2669",
      treble: "\u{1D11E}",
      trebleclef: "\u{1D11E}",
      bass: "\u{1D122}",
      bassclef: "\u{1D122}",
      altoclef: "\u{1D121}",
      alto: "\u{1D121}",
      tenor: "\u{1D121}",
      tenorclef: "\u{1D121}"
    };
    if (Object.hasOwn(glyphs, data.glyph)) {
      return { data: null, replacement: glyphs[data.glyph] };
    }
    return { data: null, replacement: "" };
  },
  simplenuclide: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["name", "mass"]);
    return { data: null, replacement: `[[${data.name}|${data.mass || ""}${data.name}]]` };
  },
  "font color": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["fg", "bg", "text"]);
    if (data.bg && data.text) {
      return { data: null, replacement: data.text };
    }
    return { data: null, replacement: data.bg };
  },
  "colored link": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["color", "title", "text"]);
    return { data: null, replacement: `[[${data.title}|${data.text || data.title}]]` };
  },
  nftu: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["age", "team"]);
    return { data: null, replacement: `${data.team} U${data.age}` };
  },
  tls: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["name", "one", "two"]);
    let out = `subst:${data.name}`;
    if (data.one) {
      out += "|" + data.one;
    }
    if (data.two) {
      out += "|" + data.two;
    }
    return { data: null, replacement: `{{${out}}}` };
  }
};

let shorthands = [
  // {{HWV|251d}} - handel, bach
  ["bwv", "BWV"],
  ["hwv", "HWV"],
  ["d.", "D "],
  //Deutsch catalogue
  ["aka", "a.k.a. "],
  // date abbreviations
  ["cf.", "cf. "],
  ["fl.", "fl. "],
  ["born in", "b. "],
  ["died-in", "d. "],
  ["married-in", "m. "]
];
let fns$2 = shorthands.reduce((h, a) => {
  let [name, out] = a;
  h[name] = (tmpl, parse = parseTextArguments) => {
    let { first } = parse(tmpl, ["first"]);
    if (first || first === 0) {
      return { data: null, replacement: out + (first || "") };
    }
    return { data: null, replacement: out };
  };
  return h;
}, {});
let justNames = [
  "they",
  "them",
  "their",
  "theirs",
  "themself",
  "they are",
  "they were",
  "they have",
  "they do",
  "he or she",
  "him or her",
  "his or her",
  "his or hers",
  "he/she",
  "him/her",
  "his/her"
];
justNames.forEach((str) => {
  fns$2[str] = str;
});

const langText = (code = "", obj = {}, opts = {}) => {
  code = code.toLowerCase();
  let label = obj.label;
  if (label === void 0 && (!opts.lang || opts.lang === "en")) {
    label = languages$1[code]?.[1] || languages$1[code.split("-")[0]]?.[1] || "";
  }
  let translit = obj.translit || obj.transliteration || "";
  let lit = obj.lit || obj.translation || "";
  let str = obj.text || "";
  if (label && label !== "none") {
    str = `${label}: ${str}`;
  }
  if (translit) {
    str += `, romanized: ${translit}`;
  }
  if (lit) {
    str += `, lit. '${lit}'`;
  }
  return str;
};
const langx = (tmpl, parse = parseTextArguments, opts = {}) => {
  let obj = parse(tmpl, ["code", "text", "translit", "lit"]);
  const payload = { template: "langx", lang: obj.code, text: obj.text || "" };
  if (obj.translit || obj.transliteration) {
    payload.translit = obj.translit || obj.transliteration;
  }
  if (obj.lit || obj.translation) {
    payload.lit = obj.lit || obj.translation;
  }
  return { data: payload, replacement: langText(obj.code, obj, opts) };
};
const langDash = (tmpl, parse = parseTextArguments, opts = {}) => {
  let obj = parse(tmpl, ["text", "translit", "lit"]);
  let code = (obj.template || "").replace(/^lang-/, "");
  if (/-(cyrl?|latn)-(cyrl|latn)$/.test(code)) {
    code = code.replace(/-(cyrl|latn)$/, "");
  }
  return { data: null, replacement: langText(code, obj, opts) };
};
const zhOrder = [
  ["c", "Chinese"],
  ["t", "traditional Chinese"],
  ["s", "simplified Chinese"],
  ["p", "pinyin"],
  ["tp", "Tongyong Pinyin"],
  ["w", "Wade\u2013Giles"],
  ["j", "Jyutping"],
  ["cy", "Cantonese Yale"],
  ["poj", "Pe\u030Dh-\u014De-j\u012B"],
  ["l", "lit."]
];
const zh = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl);
  if (obj.list?.[0] && !obj.c && !obj.t && !obj.s) {
    obj.c = obj.list[0];
  }
  let order = zhOrder;
  if (obj.first === "s") {
    order = zhOrder.filter((a) => a[0] !== "t" && a[0] !== "s");
    order.splice(1, 0, ["s", "simplified Chinese"], ["t", "traditional Chinese"]);
  }
  const noLabels = obj.labels === "no" || obj.template === "zhi";
  let parts = [];
  order.forEach(([key, label]) => {
    if (!obj[key]) {
      return;
    }
    if (key === "l") {
      parts.push(noLabels ? `'${obj[key]}'` : `lit. '${obj[key]}'`);
      return;
    }
    parts.push(noLabels ? obj[key] : `${label}: ${obj[key]}`);
  });
  return { data: obj, replacement: parts.join("; ") };
};
const koOrder = [
  ["hangul", "Korean"],
  ["hanja", "Hanja"],
  ["rr", "RR"],
  ["mr", "MR"],
  ["yale", "Yale"],
  ["lit", "lit."]
];
const korean = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["hangul", "hanja", "rr", "mr"]);
  const noLabels = obj.labels === "no";
  let parts = [];
  koOrder.forEach(([key, label]) => {
    if (!obj[key]) {
      return;
    }
    if (key === "lit") {
      parts.push(noLabels ? `'${obj[key]}'` : `lit. '${obj[key]}'`);
      return;
    }
    parts.push(noLabels ? obj[key] : `${label}: ${obj[key]}`);
  });
  return { data: obj, replacement: parts.join("; ") };
};
const ruby = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text", "ruby"]);
  if (obj.ruby) {
    return { data: obj, replacement: `${obj.text || ""} (${obj.ruby})` };
  }
  return { data: obj, replacement: obj.text || "" };
};
const respell = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl);
  let arr = (obj.list || []).map((s) => s === "_" ? " " : s);
  let str = arr.join("-").replace(/-? -?/g, " ");
  return { data: { template: "respell", transcription: str }, replacement: "" };
};
const postNominals = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl);
  let arr = (obj.list || []).filter((s) => s);
  if (obj.post && obj.post !== void 0) {
    arr = obj.post.split(/[, ]+/).filter((s) => s);
  }
  return { data: { template: "post-nominals", list: arr, country: obj.country }, replacement: arr.join(obj.sep || " ") };
};
var languages = {
  langx,
  zh,
  "lang-zh": zh,
  // redirects to {{zh}} on wikipedia; wins over the generic lang-xx handler
  korean,
  ruby,
  respell,
  "post-nominals": postNominals
};

let templates$d = {};
let more = [
  "sr-latn-cyrl",
  //first parameter latin, second cyrillic
  "sr-cyrl-latn",
  //first parameter cyrillic, second latin
  "sr-latn",
  //one parameter latin
  "sr-cyrl",
  //one parameter cyrillic
  "sr-cyr",
  "sh-latn-cyrl",
  //for both Latin and Cyrillic in that order
  "sh-cyrl-latn",
  //for both Cyrillic and Latin in that order
  "sh-latn",
  //for Latin
  "sh-cyrl",
  //for Cyrillic
  "cel-1bd",
  "cel-x-proto",
  "en-emodeng",
  "de-at",
  "de-ch",
  "gem-x-proto",
  "gsw-fr",
  "nds-nl",
  "nl-be",
  "ku-arab",
  "ku-cyrl",
  "pt-br",
  "fra-frc",
  "fra-que",
  "roa-leo",
  "roa-nor",
  "ca-valencia",
  "ast-leo",
  "grc-gre",
  "grc-x-doric",
  "grc-x-proto",
  "grc-x-medieval",
  "cpg",
  "gmy",
  "grc",
  "grk-x-proto",
  "pnt",
  "mga",
  "owl",
  "pgl",
  "sga",
  "wlm",
  "xbm",
  "xcb",
  "xcg",
  "xpi",
  "aae",
  "aln",
  "sq-definite",
  "bs-cyrl",
  "hsb",
  "ltg",
  "orv",
  "prg",
  "rsk",
  "rue",
  "rus",
  "sgs",
  "sla",
  "szl",
  "wen",
  "aoa",
  "chn",
  "cri",
  "dlm",
  "egl",
  "fax",
  "frc",
  "frm",
  "fro",
  "fr-gallo",
  "oc-gascon",
  "gcf",
  "gcr",
  "ist",
  "la-x-medieval",
  "lij-mc",
  "lld",
  "lou",
  "mfe",
  "mol",
  "mwl",
  "mxi",
  "nrf",
  "osc",
  "osp",
  "pcd",
  "pln",
  "rcf",
  "rgn",
  "roa",
  "ruo",
  "rup",
  "ruq",
  "sdc",
  "sdn",
  "src",
  "sro",
  "xvo",
  "bzj",
  "cim",
  "dum",
  "enm",
  "frk",
  "frr",
  "frs",
  "gmh",
  "gml",
  "gmw",
  "goh",
  "gos",
  "gsw",
  "gyn",
  "icr",
  "jam",
  "kri",
  "lng",
  "nb",
  "non",
  "nrn",
  "odt",
  "ofs",
  "osx",
  "pey",
  "sli",
  "srm",
  "srn",
  "stq",
  "swg",
  "vmf",
  "wae",
  "wep",
  "wes",
  "zea",
  "hmd",
  "hoc",
  "kha",
  "mnw",
  "mtq",
  "vi-chunom",
  "vi-hantu",
  "mvi",
  "rys",
  "ryu",
  "yoi",
  "ace",
  "akl",
  "ami",
  "bew",
  "bik",
  "bjn",
  "bya",
  "cal",
  "cbk",
  "cjm",
  "coa",
  "cyo",
  "dev",
  "fil",
  "gad",
  "hil",
  "iba",
  "ibg",
  "ibl",
  "ilp",
  "itv",
  "ivv",
  "jax",
  "kne",
  "krj",
  "kxd",
  "ljp",
  "mad",
  "mak",
  "mdh",
  "mrv",
  "mrw",
  "ms-arab",
  "nia",
  "niu",
  "pau",
  "pwn",
  "rap",
  "rar",
  "sgd",
  "su-fonts",
  "szy",
  "tao",
  "tkl",
  "tsg",
  "tvl",
  "uli",
  "wls",
  "xsb",
  "yap",
  "yka",
  "ckt",
  "itl",
  "brh",
  "oty",
  "tcy",
  "abq",
  "ady",
  "ddo",
  "inh",
  "kbd",
  "lbe",
  "lez",
  "rut",
  "tab",
  "uby",
  "udi",
  "bai",
  "bin",
  "bsq",
  "dag",
  "dyu",
  "efi",
  "fan",
  "fmp",
  "fuc",
  "fuf",
  "gaa",
  "ibb",
  "kbp",
  "kcg",
  "kpo",
  "ktu",
  "lu",
  "lua",
  "lun",
  "mkw",
  "mos",
  "oaa",
  "sjo",
  "ude",
  "anm",
  "bft",
  "blk",
  "brx",
  "dng",
  "kjp",
  "kjz",
  "ksw",
  "lbj",
  "lus",
  "aae",
  "aaq",
  "abe",
  "abq",
  "aca",
  "ace",
  "acf",
  "acm",
  "acw",
  "ady",
  "ae",
  "aeb",
  "aec",
  "aer",
  "afb",
  "aht",
  "aii",
  "aij",
  "ain",
  "aiq",
  "akk",
  "akl",
  "akz",
  "ale",
  "aln",
  "alq",
  "alt",
  "ami",
  "anm",
  "aoa",
  "apj",
  "apm",
  "apw",
  "ayn",
  "arb",
  "arh",
  "ari",
  "arn",
  "arp",
  "arq",
  "ary",
  "arz",
  "asb",
  "ath",
  "ats",
  "awa",
  "axm",
  "azb",
  "azd",
  "azj",
  "bai",
  "bal",
  "ban",
  "bax",
  "bdz",
  "bea",
  "ber",
  "bew",
  "bft",
  "bgn",
  "bho",
  "bik",
  "bin",
  "bjn",
  "bla",
  "blc",
  "blk",
  "bqi",
  "brh",
  "brx",
  "bsk",
  "bsq",
  "bua",
  "bvb",
  "bya",
  "bzj",
  "cal",
  "cay",
  "cbk",
  "ccp",
  "chg",
  "chm",
  "chn",
  "chp",
  "cic",
  "cim",
  "ciw",
  "cjm",
  "cjs",
  "ckb",
  "ckt",
  "cku",
  "cld",
  "clm",
  "cmg",
  "cmn",
  "cms",
  "cnu",
  "coa",
  "coc",
  "coj",
  "com",
  "coo",
  "cop",
  "cpg",
  "crg",
  "crh",
  "cri",
  "crj",
  "crk",
  "crl",
  "crm",
  "cro",
  "csw",
  "csz",
  "ctg",
  "ctm",
  "cyo",
  "dag",
  "dak",
  "ddo",
  "deh",
  "del",
  "den",
  "dev",
  "din",
  "dlm",
  "dng",
  "dum",
  "dyu",
  "efi",
  "egl",
  "egy",
  "elx",
  "eml",
  "ems",
  "cmn",
  "och",
  "yue",
  "mjw",
  "mni",
  "my-name-mlcts",
  "nan",
  "nwc",
  "omp",
  "otb",
  "pwo",
  "sip",
  "xct",
  "xsr",
  "1ca",
  "alt",
  "az-arab",
  "azb",
  "azj",
  "chg",
  "cjs",
  "crh",
  "crh3",
  "kaa",
  "kjh",
  "krc",
  "kum",
  "nog",
  "ota",
  "otk",
  "sah",
  "slr",
  "sty",
  "tt-arab",
  "tt-cyrl",
  "tt-latn",
  "tyv",
  "uniturk",
  "chm",
  "est-sea",
  "fit",
  "fkv",
  "izh",
  "jmy",
  "koi",
  "krl",
  "liv",
  "mdf",
  "mhr",
  "mrj",
  "myv",
  "olo",
  "sia",
  "sjd",
  "sje",
  "sjk",
  "sjt",
  "sju",
  "sma",
  "smi",
  "smj",
  "smn",
  "sms",
  "vep",
  "vot",
  "vro",
  "yrk",
  "din",
  "luo",
  "srr",
  "sus",
  "swh",
  "umb",
  "yao",
  // ISO codes missing from _data/languages
  "fa",
  // Persian
  "sux",
  // Sumerian
  "hbo",
  // Biblical Hebrew
  "syc",
  // Classical Syriac
  "xcl",
  // Classical Armenian
  "pal",
  // Middle Persian
  "peo",
  // Old Persian
  "ave",
  // Avestan
  "pli",
  // Pali
  "wuu",
  // Wu Chinese
  "pnb",
  // Western Punjabi
  "hif",
  // Fiji Hindi
  "mai",
  // Maithili
  "sat"
  // Santali
];
more.forEach((k) => {
  templates$d["lang-" + k] = langDash;
});
Object.keys(languages$1).forEach((k) => {
  templates$d["lang-" + k] = langDash;
});

var flags = [
  ["\u{1F1E6}\u{1F1E9}", "and", "andorra"],
  ["\u{1F1E6}\u{1F1EA}", "are", "united arab emirates"],
  ["\u{1F1E6}\u{1F1EB}", "afg", "afghanistan"],
  ["\u{1F1E6}\u{1F1EC}", "atg", "antigua and barbuda"],
  ["\u{1F1E6}\u{1F1EE}", "aia", "anguilla"],
  ["\u{1F1E6}\u{1F1F1}", "alb", "albania"],
  ["\u{1F1E6}\u{1F1F2}", "arm", "armenia"],
  ["\u{1F1E6}\u{1F1F4}", "ago", "angola"],
  ["\u{1F1E6}\u{1F1F6}", "ata", "antarctica"],
  ["\u{1F1E6}\u{1F1F7}", "arg", "argentina"],
  ["\u{1F1E6}\u{1F1F8}", "asm", "american samoa"],
  ["\u{1F1E6}\u{1F1F9}", "aut", "austria"],
  ["\u{1F1E6}\u{1F1FA}", "aus", "australia"],
  ["\u{1F1E6}\u{1F1FC}", "abw", "aruba"],
  ["\u{1F1E6}\u{1F1FD}", "ala", "\xE5land islands"],
  ["\u{1F1E6}\u{1F1FF}", "aze", "azerbaijan"],
  ["\u{1F1E7}\u{1F1E6}", "bih", "bosnia and herzegovina"],
  ["\u{1F1E7}\u{1F1E7}", "brb", "barbados"],
  ["\u{1F1E7}\u{1F1E9}", "bgd", "bangladesh"],
  ["\u{1F1E7}\u{1F1EA}", "bel", "belgium"],
  ["\u{1F1E7}\u{1F1EB}", "bfa", "burkina faso"],
  ["\u{1F1E7}\u{1F1EC}", "bgr", "bulgaria"],
  ["\u{1F1E7}\u{1F1EC}", "bul", "bulgaria"],
  //dupe
  ["\u{1F1E7}\u{1F1ED}", "bhr", "bahrain"],
  ["\u{1F1E7}\u{1F1EE}", "bdi", "burundi"],
  ["\u{1F1E7}\u{1F1EF}", "ben", "benin"],
  ["\u{1F1E7}\u{1F1F1}", "blm", "saint barth\xE9lemy"],
  ["\u{1F1E7}\u{1F1F2}", "bmu", "bermuda"],
  ["\u{1F1E7}\u{1F1F3}", "brn", "brunei darussalam"],
  ["\u{1F1E7}\u{1F1F4}", "bol", "bolivia"],
  ["\u{1F1E7}\u{1F1F6}", "bes", "bonaire, sint eustatius and saba"],
  ["\u{1F1E7}\u{1F1F7}", "bra", "brazil"],
  ["\u{1F1E7}\u{1F1F8}", "bhs", "bahamas"],
  ["\u{1F1E7}\u{1F1F9}", "btn", "bhutan"],
  ["\u{1F1E7}\u{1F1FB}", "bvt", "bouvet island"],
  ["\u{1F1E7}\u{1F1FC}", "bwa", "botswana"],
  ["\u{1F1E7}\u{1F1FE}", "blr", "belarus"],
  ["\u{1F1E7}\u{1F1FF}", "blz", "belize"],
  ["\u{1F1E8}\u{1F1E6}", "can", "canada"],
  ["\u{1F1E8}\u{1F1E8}", "cck", "cocos (keeling) islands"],
  ["\u{1F1E8}\u{1F1E9}", "cod", "congo"],
  ["\u{1F1E8}\u{1F1EB}", "caf", "central african republic"],
  ["\u{1F1E8}\u{1F1EC}", "cog", "congo"],
  ["\u{1F1E8}\u{1F1ED}", "che", "switzerland"],
  ["\u{1F1E8}\u{1F1EE}", "civ", "c\xF4te d'ivoire"],
  ["\u{1F1E8}\u{1F1F0}", "cok", "cook islands"],
  ["\u{1F1E8}\u{1F1F1}", "chl", "chile"],
  ["\u{1F1E8}\u{1F1F2}", "cmr", "cameroon"],
  ["\u{1F1E8}\u{1F1F3}", "chn", "china"],
  ["\u{1F1E8}\u{1F1F4}", "col", "colombia"],
  ["\u{1F1E8}\u{1F1F7}", "cri", "costa rica"],
  ["\u{1F1E8}\u{1F1FA}", "cub", "cuba"],
  ["\u{1F1E8}\u{1F1FB}", "cpv", "cape verde"],
  ["\u{1F1E8}\u{1F1FC}", "cuw", "cura\xE7ao"],
  ["\u{1F1E8}\u{1F1FD}", "cxr", "christmas island"],
  ["\u{1F1E8}\u{1F1FE}", "cyp", "cyprus"],
  ["\u{1F1E8}\u{1F1FF}", "cze", "czech republic"],
  ["\u{1F1E9}\u{1F1EA}", "deu", "germany"],
  ["\u{1F1E9}\u{1F1EA}", "ger", "germany"],
  //alias
  ["\u{1F1E9}\u{1F1EF}", "dji", "djibouti"],
  ["\u{1F1E9}\u{1F1F0}", "dnk", "denmark"],
  ["\u{1F1E9}\u{1F1F2}", "dma", "dominica"],
  ["\u{1F1E9}\u{1F1F4}", "dom", "dominican republic"],
  ["\u{1F1E9}\u{1F1FF}", "dza", "algeria"],
  ["\u{1F1EA}\u{1F1E8}", "ecu", "ecuador"],
  ["\u{1F1EA}\u{1F1EA}", "est", "estonia"],
  ["\u{1F1EA}\u{1F1EC}", "egy", "egypt"],
  ["\u{1F1EA}\u{1F1ED}", "esh", "western sahara"],
  ["\u{1F1EA}\u{1F1F7}", "eri", "eritrea"],
  ["\u{1F1EA}\u{1F1F8}", "esp", "spain"],
  ["\u{1F1EA}\u{1F1F9}", "eth", "ethiopia"],
  ["\u{1F1EB}\u{1F1EE}", "fin", "finland"],
  ["\u{1F1EB}\u{1F1EF}", "fji", "fiji"],
  ["\u{1F1EB}\u{1F1F0}", "flk", "falkland islands (malvinas)"],
  ["\u{1F1EB}\u{1F1F2}", "fsm", "micronesia"],
  ["\u{1F1EB}\u{1F1F4}", "fro", "faroe islands"],
  ["\u{1F1EB}\u{1F1F7}", "fra", "france"],
  ["\u{1F1EC}\u{1F1E6}", "gab", "gabon"],
  ["\u{1F1EC}\u{1F1E7}", "gbr", "united kingdom"],
  ["\u{1F1EC}\u{1F1E9}", "grd", "grenada"],
  //['🇬🇪', 'geo', 'georgia'],
  ["\u{1F1EC}\u{1F1EB}", "guf", "french guiana"],
  ["\u{1F1EC}\u{1F1EC}", "ggy", "guernsey"],
  ["\u{1F1EC}\u{1F1ED}", "gha", "ghana"],
  ["\u{1F1EC}\u{1F1EE}", "gib", "gibraltar"],
  ["\u{1F1EC}\u{1F1F1}", "grl", "greenland"],
  ["\u{1F1EC}\u{1F1F2}", "gmb", "gambia"],
  ["\u{1F1EC}\u{1F1F3}", "gin", "guinea"],
  ["\u{1F1EC}\u{1F1F5}", "glp", "guadeloupe"],
  ["\u{1F1EC}\u{1F1F6}", "gnq", "equatorial guinea"],
  ["\u{1F1EC}\u{1F1F7}", "grc", "greece"],
  ["\u{1F1EC}\u{1F1F8}", "sgs", "south georgia"],
  ["\u{1F1EC}\u{1F1F9}", "gtm", "guatemala"],
  ["\u{1F1EC}\u{1F1FA}", "gum", "guam"],
  ["\u{1F1EC}\u{1F1FC}", "gnb", "guinea-bissau"],
  ["\u{1F1EC}\u{1F1FE}", "guy", "guyana"],
  ["\u{1F1ED}\u{1F1F0}", "hkg", "hong kong"],
  ["\u{1F1ED}\u{1F1F2}", "hmd", "heard island and mcdonald islands"],
  ["\u{1F1ED}\u{1F1F3}", "hnd", "honduras"],
  ["\u{1F1ED}\u{1F1F7}", "hrv", "croatia"],
  ["\u{1F1ED}\u{1F1F9}", "hti", "haiti"],
  ["\u{1F1ED}\u{1F1FA}", "hun", "hungary"],
  ["\u{1F1EE}\u{1F1E9}", "idn", "indonesia"],
  ["\u{1F1EE}\u{1F1EA}", "irl", "ireland"],
  ["\u{1F1EE}\u{1F1F1}", "isr", "israel"],
  ["\u{1F1EE}\u{1F1F2}", "imn", "isle of man"],
  ["\u{1F1EE}\u{1F1F3}", "ind", "india"],
  ["\u{1F1EE}\u{1F1F4}", "iot", "british indian ocean territory"],
  ["\u{1F1EE}\u{1F1F6}", "irq", "iraq"],
  ["\u{1F1EE}\u{1F1F7}", "irn", "iran"],
  ["\u{1F1EE}\u{1F1F8}", "isl", "iceland"],
  ["\u{1F1EE}\u{1F1F9}", "ita", "italy"],
  ["\u{1F1EF}\u{1F1EA}", "jey", "jersey"],
  ["\u{1F1EF}\u{1F1F2}", "jam", "jamaica"],
  ["\u{1F1EF}\u{1F1F4}", "jor", "jordan"],
  ["\u{1F1EF}\u{1F1F5}", "jpn", "japan"],
  ["\u{1F1F0}\u{1F1EA}", "ken", "kenya"],
  ["\u{1F1F0}\u{1F1EC}", "kgz", "kyrgyzstan"],
  ["\u{1F1F0}\u{1F1ED}", "khm", "cambodia"],
  ["\u{1F1F0}\u{1F1EE}", "kir", "kiribati"],
  ["\u{1F1F0}\u{1F1F2}", "com", "comoros"],
  ["\u{1F1F0}\u{1F1F3}", "kna", "saint kitts and nevis"],
  ["\u{1F1F0}\u{1F1F5}", "prk", "north korea"],
  ["\u{1F1F0}\u{1F1F7}", "kor", "south korea"],
  ["\u{1F1F0}\u{1F1FC}", "kwt", "kuwait"],
  ["\u{1F1F0}\u{1F1FE}", "cym", "cayman islands"],
  ["\u{1F1F0}\u{1F1FF}", "kaz", "kazakhstan"],
  ["\u{1F1F1}\u{1F1E6}", "lao", "lao people's democratic republic"],
  ["\u{1F1F1}\u{1F1E7}", "lbn", "lebanon"],
  ["\u{1F1F1}\u{1F1E8}", "lca", "saint lucia"],
  ["\u{1F1F1}\u{1F1EE}", "lie", "liechtenstein"],
  ["\u{1F1F1}\u{1F1F0}", "lka", "sri lanka"],
  ["\u{1F1F1}\u{1F1F7}", "lbr", "liberia"],
  ["\u{1F1F1}\u{1F1F8}", "lso", "lesotho"],
  ["\u{1F1F1}\u{1F1F9}", "ltu", "lithuania"],
  ["\u{1F1F1}\u{1F1FA}", "lux", "luxembourg"],
  ["\u{1F1F1}\u{1F1FB}", "lva", "latvia"],
  ["\u{1F1F1}\u{1F1FE}", "lby", "libya"],
  ["\u{1F1F2}\u{1F1E6}", "mar", "morocco"],
  ["\u{1F1F2}\u{1F1E8}", "mco", "monaco"],
  ["\u{1F1F2}\u{1F1E9}", "mda", "moldova"],
  ["\u{1F1F2}\u{1F1EA}", "mne", "montenegro"],
  ["\u{1F1F2}\u{1F1EB}", "maf", "saint martin (french part)"],
  ["\u{1F1F2}\u{1F1EC}", "mdg", "madagascar"],
  ["\u{1F1F2}\u{1F1ED}", "mhl", "marshall islands"],
  ["\u{1F1F2}\u{1F1F0}", "mkd", "macedonia"],
  ["\u{1F1F2}\u{1F1F1}", "mli", "mali"],
  ["\u{1F1F2}\u{1F1F2}", "mmr", "myanmar"],
  ["\u{1F1F2}\u{1F1F3}", "mng", "mongolia"],
  ["\u{1F1F2}\u{1F1F4}", "mac", "macao"],
  ["\u{1F1F2}\u{1F1F5}", "mnp", "northern mariana islands"],
  ["\u{1F1F2}\u{1F1F6}", "mtq", "martinique"],
  ["\u{1F1F2}\u{1F1F7}", "mrt", "mauritania"],
  ["\u{1F1F2}\u{1F1F8}", "msr", "montserrat"],
  ["\u{1F1F2}\u{1F1F9}", "mlt", "malta"],
  ["\u{1F1F2}\u{1F1FA}", "mus", "mauritius"],
  ["\u{1F1F2}\u{1F1FB}", "mdv", "maldives"],
  ["\u{1F1F2}\u{1F1FC}", "mwi", "malawi"],
  ["\u{1F1F2}\u{1F1FD}", "mex", "mexico"],
  ["\u{1F1F2}\u{1F1FE}", "mys", "malaysia"],
  ["\u{1F1F2}\u{1F1FF}", "moz", "mozambique"],
  ["\u{1F1F3}\u{1F1E6}", "nam", "namibia"],
  ["\u{1F1F3}\u{1F1E8}", "ncl", "new caledonia"],
  ["\u{1F1F3}\u{1F1EA}", "ner", "niger"],
  ["\u{1F1F3}\u{1F1EB}", "nfk", "norfolk island"],
  ["\u{1F1F3}\u{1F1EC}", "nga", "nigeria"],
  ["\u{1F1F3}\u{1F1EE}", "nic", "nicaragua"],
  ["\u{1F1F3}\u{1F1F1}", "nld", "netherlands"],
  ["\u{1F1F3}\u{1F1F4}", "nor", "norway"],
  ["\u{1F1F3}\u{1F1F5}", "npl", "nepal"],
  ["\u{1F1F3}\u{1F1F7}", "nru", "nauru"],
  ["\u{1F1F3}\u{1F1FA}", "niu", "niue"],
  ["\u{1F1F3}\u{1F1FF}", "nzl", "new zealand"],
  ["\u{1F1F4}\u{1F1F2}", "omn", "oman"],
  ["\u{1F1F5}\u{1F1E6}", "pan", "panama"],
  ["\u{1F1F5}\u{1F1EA}", "per", "peru"],
  ["\u{1F1F5}\u{1F1EB}", "pyf", "french polynesia"],
  ["\u{1F1F5}\u{1F1EC}", "png", "papua new guinea"],
  ["\u{1F1F5}\u{1F1ED}", "phl", "philippines"],
  ["\u{1F1F5}\u{1F1F0}", "pak", "pakistan"],
  ["\u{1F1F5}\u{1F1F1}", "pol", "poland"],
  ["\u{1F1F5}\u{1F1F2}", "spm", "saint pierre and miquelon"],
  ["\u{1F1F5}\u{1F1F3}", "pcn", "pitcairn"],
  ["\u{1F1F5}\u{1F1F7}", "pri", "puerto rico"],
  ["\u{1F1F5}\u{1F1F8}", "pse", "palestinian territory"],
  ["\u{1F1F5}\u{1F1F9}", "prt", "portugal"],
  ["\u{1F1F5}\u{1F1FC}", "plw", "palau"],
  ["\u{1F1F5}\u{1F1FE}", "pry", "paraguay"],
  ["\u{1F1F6}\u{1F1E6}", "qat", "qatar"],
  ["\u{1F1F7}\u{1F1EA}", "reu", "r\xE9union"],
  ["\u{1F1F7}\u{1F1F4}", "rou", "romania"],
  ["\u{1F1F7}\u{1F1F8}", "srb", "serbia"],
  ["\u{1F1F7}\u{1F1FA}", "rus", "russia"],
  ["\u{1F1F7}\u{1F1FC}", "rwa", "rwanda"],
  ["\u{1F1F8}\u{1F1E6}", "sau", "saudi arabia"],
  ["\u{1F1F8}\u{1F1E7}", "slb", "solomon islands"],
  ["\u{1F1F8}\u{1F1E8}", "syc", "seychelles"],
  ["\u{1F1F8}\u{1F1E9}", "sdn", "sudan"],
  ["\u{1F1F8}\u{1F1EA}", "swe", "sweden"],
  ["\u{1F1F8}\u{1F1EC}", "sgp", "singapore"],
  ["\u{1F1F8}\u{1F1ED}", "shn", "saint helena, ascension and tristan da cunha"],
  ["\u{1F1F8}\u{1F1EE}", "svn", "slovenia"],
  ["\u{1F1F8}\u{1F1EF}", "sjm", "svalbard and jan mayen"],
  ["\u{1F1F8}\u{1F1F0}", "svk", "slovakia"],
  ["\u{1F1F8}\u{1F1F1}", "sle", "sierra leone"],
  ["\u{1F1F8}\u{1F1F2}", "smr", "san marino"],
  ["\u{1F1F8}\u{1F1F3}", "sen", "senegal"],
  ["\u{1F1F8}\u{1F1F4}", "som", "somalia"],
  ["\u{1F1F8}\u{1F1F7}", "sur", "suriname"],
  ["\u{1F1F8}\u{1F1F8}", "ssd", "south sudan"],
  ["\u{1F1F8}\u{1F1F9}", "stp", "sao tome and principe"],
  ["\u{1F1F8}\u{1F1FB}", "slv", "el salvador"],
  ["\u{1F1F8}\u{1F1FD}", "sxm", "sint maarten (dutch part)"],
  ["\u{1F1F8}\u{1F1FE}", "syr", "syrian arab republic"],
  ["\u{1F1F8}\u{1F1FF}", "swz", "swaziland"],
  ["\u{1F1F9}\u{1F1E8}", "tca", "turks and caicos islands"],
  ["\u{1F1F9}\u{1F1E9}", "tcd", "chad"],
  ["\u{1F1F9}\u{1F1EB}", "atf", "french southern territories"],
  ["\u{1F1F9}\u{1F1EC}", "tgo", "togo"],
  ["\u{1F1F9}\u{1F1ED}", "tha", "thailand"],
  ["\u{1F1F9}\u{1F1EF}", "tjk", "tajikistan"],
  ["\u{1F1F9}\u{1F1F0}", "tkl", "tokelau"],
  // ['🇹🇱', 'tls', 'timor-leste'],
  ["\u{1F1F9}\u{1F1F2}", "tkm", "turkmenistan"],
  ["\u{1F1F9}\u{1F1F3}", "tun", "tunisia"],
  ["\u{1F1F9}\u{1F1F4}", "ton", "tonga"],
  ["\u{1F1F9}\u{1F1F7}", "tur", "turkey"],
  ["\u{1F1F9}\u{1F1F9}", "tto", "trinidad and tobago"],
  ["\u{1F1F9}\u{1F1FB}", "tuv", "tuvalu"],
  ["\u{1F1F9}\u{1F1FC}", "twn", "taiwan"],
  ["\u{1F1F9}\u{1F1FF}", "tza", "tanzania"],
  ["\u{1F1FA}\u{1F1E6}", "ukr", "ukraine"],
  ["\u{1F1FA}\u{1F1EC}", "uga", "uganda"],
  ["\u{1F1FA}\u{1F1F2}", "umi", "united states minor outlying islands"],
  ["\u{1F1FA}\u{1F1F8}", "us", "united states"],
  //alias
  ["\u{1F1FA}\u{1F1F8}", "usa", "united states"],
  ["\u{1F1FA}\u{1F1FE}", "ury", "uruguay"],
  ["\u{1F1FA}\u{1F1FF}", "uzb", "uzbekistan"],
  ["\u{1F1FB}\u{1F1E6}", "vat", "vatican city"],
  ["\u{1F1FB}\u{1F1E8}", "vct", "saint vincent and the grenadines"],
  ["\u{1F1FB}\u{1F1EA}", "ven", "venezuela"],
  ["\u{1F1FB}\u{1F1EC}", "vgb", "virgin islands, british"],
  ["\u{1F1FB}\u{1F1EE}", "vir", "virgin islands, u.s."],
  ["\u{1F1FB}\u{1F1F3}", "vnm", "viet nam"],
  ["\u{1F1FB}\u{1F1FA}", "vut", "vanuatu"],
  ["\u{1F1FC}\u{1F1EB}", "wlf", "wallis and futuna"],
  ["\u{1F1FC}\u{1F1F8}", "wsm", "samoa"],
  ["\u{1F1FE}\u{1F1EA}", "yem", "yemen"],
  ["\u{1F1FE}\u{1F1F9}", "myt", "mayotte"],
  ["\u{1F1FF}\u{1F1E6}", "zaf", "south africa"],
  ["\u{1F1FF}\u{1F1F2}", "zmb", "zambia"],
  ["\u{1F1FF}\u{1F1FC} ", "zwe", "zimbabwe"],
  //others (later unicode versions)
  ["\u{1F1FA}\u{1F1F3}", "un", "united nations"],
  ["\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}", "eng", "england"],
  ["\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}", "sct", "scotland"],
  ["\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}", "wal", "wales"],
  ["\u{1F1EA}\u{1F1FA}", "eu", "european union"]
];

const aliases$1 = {
  alg: "dza",
  // Algeria
  ang: "ago",
  // Angola
  ant: "atg",
  // Antigua and Barbuda
  aru: "abw",
  // Aruba
  bah: "bhs",
  // Bahamas
  ban: "bgd",
  // Bangladesh
  bar: "brb",
  // Barbados
  ber: "bmu",
  // Bermuda
  bhu: "btn",
  // Bhutan
  bot: "bwa",
  // Botswana
  bru: "brn",
  // Brunei
  bul: "bgr",
  // Bulgaria
  bur: "bfa",
  // Burkina Faso
  cam: "khm",
  // Cambodia
  cay: "cym",
  // Cayman Islands
  cgo: "cog",
  // Congo
  cha: "tcd",
  // Chad
  chi: "chl",
  // Chile
  crc: "cri",
  // Costa Rica
  cro: "hrv",
  // Croatia
  den: "dnk",
  // Denmark
  esa: "slv",
  // El Salvador
  fij: "fji",
  // Fiji
  gam: "gmb",
  // Gambia
  gbs: "gnb",
  // Guinea-Bissau
  geq: "gnq",
  // Equatorial Guinea
  ger: "deu",
  // Germany
  gre: "grc",
  // Greece
  gua: "gtm",
  // Guatemala
  gui: "gin",
  // Guinea
  hai: "hti",
  // Haiti
  hon: "hnd",
  // Honduras
  ina: "idn",
  // Indonesia
  iri: "irn",
  // Iran
  isv: "vir",
  // US Virgin Islands
  ivb: "vgb",
  // British Virgin Islands
  ksa: "sau",
  // Saudi Arabia
  kuw: "kwt",
  // Kuwait
  lat: "lva",
  // Latvia
  lba: "lby",
  // Libya
  les: "lso",
  // Lesotho
  lib: "lbn",
  // Lebanon
  mad: "mdg",
  // Madagascar
  mas: "mys",
  // Malaysia
  maw: "mwi",
  // Malawi
  mgl: "mng",
  // Mongolia
  mon: "mco",
  // Monaco
  mri: "mus",
  // Mauritius
  mtn: "mrt",
  // Mauritania
  mya: "mmr",
  // Myanmar
  ned: "nld",
  // Netherlands
  nep: "npl",
  // Nepal
  nca: "nic",
  // Nicaragua
  ngr: "nga",
  // Nigeria
  nig: "ner",
  // Niger
  oma: "omn",
  // Oman
  par: "pry",
  // Paraguay
  phi: "phl",
  // Philippines
  ple: "pse",
  // Palestine
  por: "prt",
  // Portugal
  pur: "pri",
  // Puerto Rico
  rsa: "zaf",
  // South Africa
  sam: "wsm",
  // Samoa
  sey: "syc",
  // Seychelles
  sin: "sgp",
  // Singapore
  sle: "sle",
  // Sierra Leone
  slo: "svn",
  // Slovenia
  sol: "slb",
  // Solomon Islands
  sri: "lka",
  // Sri Lanka
  sud: "sdn",
  // Sudan
  sui: "che",
  // Switzerland
  tan: "tza",
  // Tanzania
  tga: "ton",
  // Tonga
  tog: "tgo",
  // Togo
  tpe: "twn",
  // Chinese Taipei
  tri: "tto",
  // Trinidad and Tobago
  uae: "are",
  // United Arab Emirates
  uru: "ury",
  // Uruguay
  van: "vut",
  // Vanuatu
  vie: "vnm",
  // Vietnam
  vin: "vct",
  // Saint Vincent and the Grenadines
  zam: "zmb",
  // Zambia
  zim: "zwe",
  // Zimbabwe
  sco: "sct",
  // Scotland
  // countries that no longer exist, mapped to their successors' flags
  urs: "rus",
  // Soviet Union
  tch: "cze",
  // Czechoslovakia
  frg: "deu",
  // West Germany
  gdr: "deu",
  // East Germany
  yug: "srb"
  // Yugoslavia
};

const order = ["flag", "variant"];
const titleCase = (str = "") => str.replace(/(^|[\s\-(])(\p{L})/gu, (m, pre, ch) => pre + ch.toUpperCase());
const findFlag = (code = "") => {
  code = code.toLowerCase().trim();
  code = aliases$1[code] || code;
  return flags.find((a) => code === a[1] || code === a[2]);
};
let templates$c = {
  //https://en.wikipedia.org/wiki/Template:Flag
  // {{flag|USA}} →  USA
  flag: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, order);
    let name = obj.flag || "";
    let found = findFlag(obj.flag) || [];
    let flag = found[0] || "";
    return { data: null, replacement: `${flag} [[${found[2]}|${name}]]` };
  },
  // {{flagcountry|USA}} →  United States
  flagcountry: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, order);
    let found = findFlag(obj.flag);
    if (!found) {
      return { data: null, replacement: obj.flag || "" };
    }
    return { data: null, replacement: `${found[0]} [[${titleCase(found[2])}]]` };
  },
  // (unlinked flag-country)
  flagcu: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, order);
    let found = findFlag(obj.flag);
    if (!found) {
      return { data: null, replacement: obj.flag || "" };
    }
    return { data: null, replacement: `${found[0]} ${titleCase(found[2])}` };
  },
  //https://en.wikipedia.org/wiki/Template:Flagicon
  // {{flagicon|USA}} → United States
  flagicon: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, order);
    let found = findFlag(obj.flag);
    if (!found) {
      return { data: null, replacement: "" };
    }
    return { data: null, replacement: `[[${found[2]}|${found[0]}]]` };
  },
  //unlinked flagicon
  flagdeco: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, order);
    let found = findFlag(obj.flag) || [];
    return { data: null, replacement: found[0] || "" };
  },
  //https://en.wikipedia.org/wiki/Template:Flagg
  // a format-string flag - 'n' in the mode shows the name, 'u' leaves it unlinked
  // {{flagg|unce|ESP}} → 🇪🇸 Spain,  {{flagg|cxxlo|ENG}} → 🏴󠁧󠁢󠁥󠁮󠁧󠁿
  flagg: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["mode", "flag"]);
    let found = findFlag(obj.flag);
    if (!found) {
      return { data: null, replacement: obj.flag || "" };
    }
    let mode = (obj.mode || "").toLowerCase();
    if (mode.includes("n")) {
      let name = titleCase(found[2]);
      let str = mode.includes("u") ? `${found[0]} ${name}` : `${found[0]} [[${name}]]`;
      return { data: null, replacement: str };
    }
    return { data: null, replacement: `[[${titleCase(found[2])}|${found[0]}]]` };
  },
  //same, but a soccer team
  fb: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, order);
    let found = findFlag(obj.flag);
    if (!found) {
      return { data: null, replacement: "" };
    }
    return {
      data: null,
      replacement: `${found[0]} [[${titleCase(found[2])} national football team|${titleCase(found[2])}]]`
    };
  },
  fbicon: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, order);
    let found = findFlag(obj.flag);
    if (!found) {
      return { data: null, replacement: "" };
    }
    return { data: null, replacement: ` [[${found[2]} national football team|${found[0]}]]` };
  },
  flagathlete: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["name", "flag", "variant"]);
    let found = findFlag(obj.flag);
    if (!found) {
      return { data: null, replacement: asLink(obj.name) };
    }
    return { data: null, replacement: `${found[0]} ${asLink(obj.name)} (${found[1].toUpperCase()})` };
  }
};
flags.forEach((a) => {
  if (Object.hasOwn(templates$c, a[1])) {
    return;
  }
  templates$c[a[1]] = (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, order);
    if (obj.flag && !/^\d{4}$/.test(obj.flag)) {
      return { data: null, replacement: obj.flag };
    }
    return { data: null, replacement: `${a[0]} [[${titleCase(a[2])}]]` };
  };
});

let templates$b = {};
let cells = [
  "rh",
  "rh2",
  "yes",
  "no",
  "maybe",
  "eliminated",
  "lost",
  "safe",
  "active",
  "site active",
  "coming soon",
  "good",
  "nom",
  "sho",
  "longlisted",
  "tba",
  "success",
  "operational",
  "failure",
  "partial",
  "regional",
  "maybecheck",
  "partial success",
  "partial failure",
  "okay",
  "yes-no",
  "some",
  "nonpartisan",
  "pending",
  "unofficial",
  "unofficial2",
  "usually",
  "rarely",
  "sometimes",
  "any",
  "varies",
  "black",
  "non-album single",
  "unreleased",
  "unknown",
  "perhaps",
  "depends",
  "included",
  "dropped",
  "terminated",
  "beta",
  "table-experimental",
  "free",
  "proprietary",
  "nonfree",
  "needs",
  "nightly",
  "release-candidate",
  "planned",
  "scheduled",
  "incorrect",
  "no result",
  "cmain",
  "calso starring",
  "crecurring",
  "cguest",
  "not yet",
  "optional",
  "bad",
  "always",
  "never",
  "inactive",
  "withdrawn",
  "in progress",
  "on hold",
  "complete",
  "incomplete",
  "nominated",
  "postponed",
  "cancelled",
  "canceled",
  "ongoing",
  "suspended",
  "retired",
  "defunct"
];
cells.forEach((str) => {
  templates$b[str] = (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    return { data: null, replacement: data.text || titlecase(data.template) };
  };
});
let moreCells = [
  ["active fire", "Active"],
  ["site active", "Active"],
  ["site inactive", "Inactive"],
  ["yes2", ""],
  ["no2", ""],
  ["ya", "\u2705"],
  ["na", "\u274C"],
  ["nom", "Nominated"],
  ["table-yes", "Yes"],
  ["table-no", "No"],
  ["table-maybe", "Maybe"],
  ["sho", "Shortlisted"],
  ["tba", "TBA"],
  ["tbd", "TBD"],
  ["maybecheck", "\u2714\uFE0F"],
  ["okay", "Neutral"],
  ["n/a", "N/A"],
  ["sdash", "\u2014"],
  ["dunno", "?"],
  ["draw", ""],
  ["cnone", ""],
  ["nocontest", ""],
  ["won", "Won"],
  ["loss", "Loss"],
  ["windl", ""]
  //{{WinDL|'''5'''–0 (H)}} keeps its score text
];
moreCells.forEach((a) => {
  templates$b[a[0]] = (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["text"]);
    return { data: null, replacement: data.text || a[1] };
  };
});

const harvParts = (tmpl, parse) => {
  let obj = parse(tmpl);
  let arr = (obj.list || []).filter((s) => s);
  let year = "";
  if (arr.length > 1 && /^[0-9]{4}[a-z]?$|^n\.d\.$/i.test(arr.at(-1))) {
    year = arr.pop();
  } else if (arr.length > 4) {
    year = arr.pop();
  }
  let authors = "";
  if (arr.length === 1) {
    authors = arr[0];
  } else if (arr.length === 2) {
    authors = `${arr[0]} & ${arr[1]}`;
  } else if (arr.length === 3) {
    authors = `${arr[0]}, ${arr[1]} & ${arr[2]}`;
  } else if (arr.length >= 4) {
    authors = `${arr[0]} et al.`;
  }
  let loc = "";
  if (obj.p) {
    loc = `p. ${obj.p}`;
  } else if (obj.pp) {
    loc = `pp. ${obj.pp}`;
  } else if (obj.loc) {
    loc = obj.loc;
  }
  return { authors, year, loc };
};
const harv = (tmpl, parse = parseTextArguments) => {
  let { authors, year, loc } = harvParts(tmpl, parse);
  let str = [authors, year].filter((s) => s).join(" ");
  if (loc) {
    str += `, ${loc}`;
  }
  return { data: null, replacement: `(${str})` };
};
const harvtxt = (tmpl, parse = parseTextArguments) => {
  let { authors, year, loc } = harvParts(tmpl, parse);
  let inside = [year, loc].filter((s) => s).join(", ");
  let str = authors;
  if (inside) {
    str += ` (${inside})`;
  }
  return { data: null, replacement: str.trim() };
};
const harvnb = (tmpl, parse = parseTextArguments) => {
  let { authors, year, loc } = harvParts(tmpl, parse);
  let str = [authors, year].filter((s) => s).join(" ");
  if (loc) {
    str += `, ${loc}`;
  }
  return { data: null, replacement: str };
};
const harvs = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl);
  let arr = (obj.list || []).map((s) => s.trim());
  let name = obj.last || obj.last1 || obj.author || "";
  let years = [obj.year, obj.year2, obj.year3, obj.year4, obj.year5].filter((s) => s).join(", ");
  if (!name || !years) {
    return { data: null, replacement: name || years };
  }
  if (arr.includes("nb")) {
    return { data: null, replacement: `${name} ${years}` };
  }
  if (arr.includes("txt") || obj.txt) {
    return { data: null, replacement: `${name} (${years})` };
  }
  return { data: null, replacement: `(${name} ${years})` };
};
const sectionLink = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl);
  let arr = obj.list || [];
  let page = (arr[0] || "").trim();
  let sections = arr.slice(1).filter((s) => s);
  if (sections.length === 0 && page.includes("#")) {
    [page, ...sections] = page.split("#");
  }
  if (sections.length === 0) {
    return { data: null, replacement: page };
  }
  let secs = sections.map((s) => `\xA7 ${s}`);
  let str = secs.length > 1 ? secs.slice(0, -1).join(", ") + " and " + secs.at(-1) : secs[0];
  if (page) {
    if (obj.nopage === "y" || obj.nopage === "yes") {
      return { data: null, replacement: str };
    }
    return { data: null, replacement: `[[${page}#${sections[0]}|${page} ${str}]]` };
  }
  return { data: null, replacement: str };
};
const updated = (tmpl, parse = parseTextArguments) => {
  const obj = parse(tmpl, ["date", "note"]);
  return { data: null, replacement: `As of ${obj.date || ""}${obj.note || ""}` };
};
const centuryName = (tmpl, parse = parseTextArguments) => {
  const obj = parse(tmpl, ["year"]);
  const year = parseInt(obj.year, 10);
  if (isNaN(year)) {
    return { data: null, replacement: "" };
  }
  const sep = obj.dash ? "-" : " ";
  const isDecade = /s\s*$/.test(obj.year);
  return { data: null, replacement: `${toOrdinal(Math.floor((isDecade ? year : year - 1) / 100) + 1)}${sep}century` };
};
const crossreference = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  let text = (obj.text || obj.printworthy || "").trim();
  if (!text || /^\(.*\)$/.test(text)) {
    return { data: null, replacement: text };
  }
  return { data: null, replacement: `(${text})` };
};
const nee = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["name"]);
  let word = /^n[ée]$/.test(obj.template || "") ? "n\xE9" : "n\xE9e";
  if (obj.name) {
    return { data: null, replacement: `${word} ${obj.name}` };
  }
  return { data: null, replacement: word };
};
const quotes = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  if (obj.text) {
    return { data: null, replacement: `"${obj.text}"` };
  }
  return { data: null, replacement: '"' };
};
const ordinal = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["num"]);
  let n = Number(obj.num);
  if (!Number.isFinite(n)) {
    return { data: null, replacement: obj.num || "" };
  }
  return { data: null, replacement: toOrdinal(n) };
};
const ones = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen"
];
const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const spellOut = (n) => {
  if (n < 20) {
    return ones[n];
  }
  if (n < 100) {
    return tens[Math.floor(n / 10)] + (n % 10 ? "-" + ones[n % 10] : "");
  }
  if (n < 1e3) {
    return ones[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + spellOut(n % 100) : "");
  }
  if (n < 1e6) {
    return spellOut(Math.floor(n / 1e3)) + " thousand" + (n % 1e3 ? " " + spellOut(n % 1e3) : "");
  }
  return String(n);
};
const spell = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["num"]);
  let n = Number(obj.num);
  if (!Number.isInteger(n) || n < 0 || n >= 1e6) {
    return { data: null, replacement: obj.num || "" };
  }
  return { data: null, replacement: spellOut(n) };
};
const arrows = {
  right: "\u2192",
  left: "\u2190",
  up: "\u2191",
  down: "\u2193",
  "left-right": "\u2194",
  "up-down": "\u2195",
  ne: "\u2197",
  nw: "\u2196",
  se: "\u2198",
  sw: "\u2199",
  r: "\u2192",
  l: "\u2190",
  u: "\u2191",
  d: "\u2193"
};
const arrow = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["dir"]);
  return { data: null, replacement: arrows[(obj.dir || "right").toLowerCase()] || "\u2192" };
};
const cslist = (tmpl, parse = parseTextArguments) => {
  let arr = (parse(tmpl).list || []).filter((s) => s);
  return { data: null, replacement: arr.join(", ") };
};
const allcaps = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  return { data: null, replacement: (obj.text || "").toUpperCase() };
};
const sentenceCase = (tmpl, parse = parseTextArguments) => {
  let text = (parse(tmpl, ["text"]).text || "").toLowerCase();
  return { data: null, replacement: text.charAt(0).toUpperCase() + text.substring(1) };
};
const trim = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  return { data: null, replacement: (obj.text || "").trim() };
};
const nbsp = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["n"]);
  let n = Number(obj.n) || 1;
  return { data: null, replacement: " ".repeat(Math.min(n, 100)) };
};
const wiktLang = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["code", "text", "display"]);
  return { data: null, replacement: obj.display || obj.text || "" };
};
const linktext = (tmpl, parse = parseTextArguments) => {
  let arr = (parse(tmpl).list || []).filter((s) => s);
  return { data: null, replacement: arr.join("") };
};
const done = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  return { data: null, replacement: obj.text ? `\u2705 ${obj.text}` : "\u2705" };
};
const linkNote = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl);
  return { data: null, replacement: obj.note ? `(${obj.note})` : "" };
};
const inLang = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl);
  let codes = (obj.list || []).map((s) => s.trim().toLowerCase()).filter((s) => s);
  let names = codes.map((c) => languages$1[c]?.[1] || languages$1[c.split("-")[0]]?.[1] || c);
  if (names.length === 0) {
    return { data: null, replacement: "" };
  }
  let str = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names.at(-1) : names[0];
  return { data: { codes }, replacement: `(in ${str})` };
};
const clickableButton = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  return { data: null, replacement: obj.text || obj.label || "" };
};
const box = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  return { data: null, replacement: obj["1"] || obj.text || "" };
};
const categoryLink = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["category", "text"]);
  if (!obj.category) {
    return { data: null, replacement: "" };
  }
  let name = obj.category.replace(/^category:/i, "");
  return { data: null, replacement: `[[:Category:${name}|${obj.text || "Category:" + name}]]` };
};
const sfnref = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl);
  let arr = (obj.list || []).map((s) => s.trim()).filter((s) => s);
  return { data: null, replacement: "CITEREF" + arr.join("") };
};
var inline = {
  sfnref,
  "in lang": inLang,
  done,
  "link note": linkNote,
  "clickable button": clickableButton,
  box,
  cl: categoryLink,
  harv,
  harvtxt,
  "harvard citation no brackets": harvnb,
  harvs,
  "section link": sectionLink,
  updated,
  "century name from decade or year": centuryName,
  crossreference,
  nee,
  '"': quotes,
  ordinal,
  spell,
  arrow,
  cslist,
  allcaps,
  "sentence case": sentenceCase,
  trim,
  nbsp,
  "wikt-lang": wiktLang,
  linktext
};

const months$2 = [
  void 0,
  //1-based months.. :/
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];
const monthName = months$2.reduce((h, str, i) => {
  if (i === 0) {
    return h;
  }
  h[str.toLowerCase()] = i;
  h[str.substring(0, 3).toLowerCase()] = i;
  return h;
}, {});
const ymd = function(arr) {
  let obj = {};
  let units = ["year", "month", "date", "hour", "minute", "second"];
  for (let i = 0; i < units.length; i += 1) {
    if (!arr[i] && arr[i] !== 0) {
      continue;
    }
    let num = parseInt(arr[i], 10);
    if (isNaN(num) === false) {
      obj[units[i]] = num;
    } else if (units[i] === "month") {
      let m = arr[i].toLowerCase().trim();
      if (Object.hasOwn(monthName, m)) {
        let month = monthName[m];
        obj[units[i]] = month;
      }
    } else {
      delete obj[units[i]];
    }
  }
  let last = arr.at(-1) || "";
  last = String(last);
  if (last.toLowerCase() === "z") {
    obj.tz = "UTC";
  } else if (/[+-][0-9]+:[0-9]/.test(last)) {
    obj.tz = arr[6];
  }
  return obj;
};
const pad = function(num) {
  if (num < 10) {
    return "0" + num;
  }
  return String(num);
};
const toText$1 = function(date) {
  let str = String(date.year || "");
  if (date.month !== void 0 && Object.hasOwn(months$2, date.month) === true) {
    if (date.date === void 0) {
      str = `${months$2[date.month]} ${date.year}`;
    } else {
      str = `${months$2[date.month]} ${date.date}, ${date.year}`;
      if (date.hour !== void 0 && date.minute !== void 0) {
        let time = `${pad(date.hour)}:${pad(date.minute)}`;
        if (date.second !== void 0) {
          time = time + ":" + pad(date.second);
        }
        str = time + ", " + str;
      }
      if (date.tz) {
        str += ` (${date.tz})`;
      }
    }
  }
  return str;
};
const toTextBritish = function(date) {
  let str = String(date.year || "");
  if (date.month !== void 0 && Object.hasOwn(months$2, date.month) === true) {
    if (date.date === void 0) {
      str = `${months$2[date.month]} ${date.year}`;
    } else {
      str = `${date.date} ${months$2[date.month]} ${date.year}`;
      if (date.hour !== void 0 && date.minute !== void 0) {
        let time = `${pad(date.hour)}:${pad(date.minute)}`;
        if (date.second !== void 0) {
          time = time + ":" + pad(date.second);
        }
        str = time + ", " + str;
      }
      if (date.tz) {
        str += ` (${date.tz})`;
      }
    }
  }
  return str;
};
const isYes = (val) => /^(y|yes)$/i.test(String(val || "").trim());
const fmt = function(date, obj = {}) {
  if (isYes(obj.df) && !isYes(obj.mf)) {
    return toTextBritish(date);
  }
  return toText$1(date);
};

const rawArgs = (tmpl) => {
  tmpl = strip(tmpl).replace(/^[^:|]*:/, "");
  return pipeSplitter(tmpl);
};
const fns1 = {
  abs: Math.abs,
  ceil: Math.ceil,
  floor: Math.floor,
  trunc: Math.trunc,
  ln: Math.log,
  exp: Math.exp,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  not: (n) => n ? 0 : 1
};
const consts = { pi: Math.PI, e: Math.E };
const exprRound = (a, b) => {
  if (!Number.isFinite(a)) {
    return a;
  }
  return Number(roundNumber(a, Math.trunc(b), (n) => Math.sign(n) * Math.round(Math.abs(n))));
};
const binary$1 = {
  or: [1, (a, b) => a || b ? 1 : 0],
  and: [2, (a, b) => a && b ? 1 : 0],
  "=": [3, (a, b) => a === b ? 1 : 0],
  "!=": [3, (a, b) => a !== b ? 1 : 0],
  "<>": [3, (a, b) => a !== b ? 1 : 0],
  "<": [3, (a, b) => a < b ? 1 : 0],
  ">": [3, (a, b) => a > b ? 1 : 0],
  "<=": [3, (a, b) => a <= b ? 1 : 0],
  ">=": [3, (a, b) => a >= b ? 1 : 0],
  round: [4, (a, b) => exprRound(a, b)],
  "+": [5, (a, b) => a + b],
  "-": [5, (a, b) => a - b],
  "*": [6, (a, b) => a * b],
  "/": [6, (a, b) => a / b],
  div: [6, (a, b) => a / b],
  // like php's (int) cast, 'mod' truncates both sides first (7.5 mod 2 = 1)
  mod: [6, (a, b) => Math.trunc(a) % Math.trunc(b)],
  fmod: [6, (a, b) => a % b],
  "^": [7, (a, b) => Math.pow(a, b)],
  e: [8, (a, b) => a * Math.pow(10, b)]
};
const tokenize = (str) => {
  let tokens = [];
  let re = /\s*(\d+\.?\d*|\.\d+|[a-z]+|<>|!=|<=|>=|[-+*/^()=<>])/giy;
  let m;
  let pos = 0;
  while (pos < str.length) {
    re.lastIndex = pos;
    m = re.exec(str);
    if (!m) {
      if (/^\s*$/.test(str.slice(pos))) {
        break;
      }
      throw new Error("bad token");
    }
    tokens.push(m[1].toLowerCase());
    pos = re.lastIndex;
  }
  return tokens;
};
const escapes = { "&lt;": "<", "&gt;": ">", "&minus;": "-", "\u2212": "-" };
const unescape = (str) => str.replace(/&lt;|&gt;|&minus;|\u2212/g, (s) => escapes[s]);
const evaluate = (str) => {
  const tokens = tokenize(unescape(str));
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  function primary() {
    let tok = next();
    if (tok === void 0) {
      throw new Error("missing operand");
    }
    if (tok === "(") {
      let val2 = expression(0);
      if (next() !== ")") {
        throw new Error("unclosed parenthesis");
      }
      return val2;
    }
    if (tok === "-") {
      return -primary();
    }
    if (tok === "+") {
      return primary();
    }
    if (Object.hasOwn(fns1, tok)) {
      return fns1[tok](expression(8));
    }
    if (Object.hasOwn(consts, tok) && peek() !== void 0 && !Object.hasOwn(binary$1, peek()) && tok === "e") {
      throw new Error("bad e");
    }
    if (Object.hasOwn(consts, tok)) {
      return consts[tok];
    }
    if (/^[0-9.]+$/.test(tok)) {
      return Number(tok);
    }
    throw new Error("unexpected " + tok);
  }
  function expression(minPrec) {
    let left = primary();
    while (true) {
      let op = peek();
      if (op === void 0 || !Object.hasOwn(binary$1, op) || binary$1[op][0] < minPrec) {
        break;
      }
      next();
      let right = expression(binary$1[op][0] + 1);
      left = binary$1[op][1](left, right);
    }
    return left;
  }
  let val = expression(0);
  if (i < tokens.length) {
    throw new Error("trailing tokens");
  }
  return val;
};
const fmtNumber = (n) => {
  if (!Number.isFinite(n)) {
    return null;
  }
  n = Number(n.toPrecision(14));
  return String(n);
};
const expr = (str) => {
  try {
    return fmtNumber(evaluate(str));
  } catch {
    return null;
  }
};
const isNumeric = (str = "") => {
  str = str.trim();
  return /\d/.test(str) && /^[-+]?[\d.]+(e[-+]?\d+)?$/i.test(str) && str.split(".").length <= 2;
};
const sameValue = (a, b) => a === b || isNumeric(a) && isNumeric(b) && Number(a) === Number(b);
const templates$a = {
  // {{#expr: 1 + 2 }} → 3
  "#expr": (tmpl) => {
    let [str = ""] = rawArgs(tmpl);
    return { data: null, replacement: expr(str) ?? "" };
  },
  // {{#if: test | then | else }}
  "#if": (tmpl) => {
    let [test = "", then = "", other = ""] = rawArgs(tmpl);
    return { data: null, replacement: test.trim() ? then : other };
  },
  // {{#ifeq: a | b | then | else }}
  "#ifeq": (tmpl) => {
    let [a = "", b = "", then = "", other = ""] = rawArgs(tmpl);
    let same = a.trim() === b.trim();
    if (isNumeric(a) && isNumeric(b)) {
      same = Number(a) === Number(b);
    }
    return { data: null, replacement: same ? then : other };
  },
  // {{#ifexpr: 1 > 0 | then | else }}
  "#ifexpr": (tmpl) => {
    let [test = "", then = "", other = ""] = rawArgs(tmpl);
    let val = test.trim() === "" ? 0 : Number(expr(test));
    if (Number.isNaN(val)) {
      return { data: null, replacement: "" };
    }
    return { data: null, replacement: val ? then : other };
  },
  // {{#iferror: {{#expr:1/0}} | error | ok }} - we can't see the error html, so test the expression
  "#iferror": (tmpl) => {
    let [test = "", error, ok] = rawArgs(tmpl);
    let isError = test.trim() === "" || /class="error"|<strong class="error|Expression error/i.test(test);
    if (isError) {
      return { data: null, replacement: error ?? "" };
    }
    return { data: null, replacement: ok ?? test };
  },
  // {{#switch: val | a = 1 | b | c = 2 | #default = 3 }}
  "#switch": (tmpl) => {
    let [val = "", ...cases] = rawArgs(tmpl);
    val = val.trim();
    let fallthrough = false;
    let fallback = null;
    for (let i = 0; i < cases.length; i += 1) {
      let c = cases[i];
      let eq = c.indexOf("=");
      if (eq === -1) {
        if (i === cases.length - 1) {
          if (fallthrough) {
            return { data: null, replacement: c };
          }
          fallback = c;
        } else if (sameValue(c.trim(), val)) {
          fallthrough = true;
        }
        continue;
      }
      let key = c.slice(0, eq).trim();
      let out = c.slice(eq + 1).trim();
      if (fallthrough || sameValue(key, val)) {
        return { data: null, replacement: out };
      }
      if (key === "#default") {
        fallback = out;
      }
    }
    return { data: null, replacement: fallback ?? "" };
  },
  // {{#language: fr }} → français (we return the native name, like mediawiki)
  "#language": (tmpl) => {
    let [code = ""] = rawArgs(tmpl);
    code = code.trim().toLowerCase();
    return { data: null, replacement: languages$1[code]?.[0] || code };
  },
  // {{#titleparts: Talk:Foo/Bar/Baz | 1 | 2 }} → Bar
  "#titleparts": (tmpl) => {
    let [title = "", count = "", first = ""] = rawArgs(tmpl);
    let parts = title.trim().split("/");
    let n = parseInt(count, 10) || 0;
    let start = parseInt(first, 10) || 1;
    if (start < 0) {
      start = parts.length + start + 1;
    }
    let arr = parts.slice(start - 1);
    if (n > 0) {
      arr = arr.slice(0, n);
    } else if (n < 0) {
      arr = arr.slice(0, n);
    }
    return { data: null, replacement: arr.join("/") };
  },
  // {{#time: j F Y | 2001-05-03 }} - a few common php date formats
  "#time": (tmpl) => {
    let [format = "", date = ""] = rawArgs(tmpl);
    format = format.trim();
    let m = date.trim().match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
    let d = m ? ymd([m[1], m[2], m[3] || "1"]) : null;
    if (!d) {
      let now = /* @__PURE__ */ new Date();
      d = ymd([now.getFullYear(), now.getMonth() + 1, now.getDate()]);
    }
    const pad = (n) => String(n).padStart(2, "0");
    const months = toText$1({ year: 2e3, month: d.month, date: 1 }).replace(/ 1, 2000$/, "");
    const known = {
      "Y-m-d": `${d.year}-${pad(d.month)}-${pad(d.date)}`,
      "j F Y": toTextBritish(d),
      "F j, Y": toText$1(d),
      "d F Y": `${pad(d.date)} ${months} ${d.year}`,
      "F Y": `${months} ${d.year}`,
      Y: String(d.year),
      F: months,
      j: String(d.date),
      "d/m/Y": `${pad(d.date)}/${pad(d.month)}/${d.year}`,
      "m/d/Y": `${pad(d.month)}/${pad(d.date)}/${d.year}`
    };
    if (Object.hasOwn(known, format)) {
      return { data: null, replacement: known[format] };
    }
    return { data: null, replacement: date.trim() };
  }
};

const romanNumerals = [
  [1e3, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"]
];
const roman = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["num"]);
  let n = parseInt(obj.num, 10);
  if (!Number.isFinite(n) || n <= 0 || n >= 5e3) {
    return { data: null, replacement: obj.num || "" };
  }
  let str = "";
  romanNumerals.forEach(([val, sym]) => {
    while (n >= val) {
      str += sym;
      n -= val;
    }
  });
  return { data: null, replacement: str };
};
const binary = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["num", "digits"]);
  let n = parseInt(obj.num, 10);
  if (!Number.isFinite(n) || n < 0) {
    return { data: null, replacement: obj.num || "" };
  }
  let str = n.toString(2);
  if (obj.digits) {
    str = str.padStart(Math.min(Number(obj.digits) || 0, 1e3), "0");
  }
  return { data: null, replacement: str };
};
const nts = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["num"]);
  let str = String(obj.num || "").replace(/,/g, "");
  if (!/^[-−+]?\d+(\.\d+)?$/.test(str)) {
    return { data: null, replacement: `${obj.prefix || ""}${obj.num || ""}${obj.suffix || ""}` };
  }
  let [int, dec] = str.replace("\u2212", "-").split(".");
  int = Number(int).toLocaleString("en-US");
  let out = dec !== void 0 ? `${int}.${dec}` : int;
  return { data: null, replacement: `${obj.prefix || ""}${out}${obj.suffix || ""}` };
};
const percent = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["num", "denom", "decimals"]);
  let n = Number(obj.num) / Number(obj.denom);
  if (!Number.isFinite(n)) {
    return { data: null, replacement: "" };
  }
  n *= 100;
  let dec = Number.isInteger(n) ? 0 : 1;
  if (obj.decimals !== void 0) {
    dec = Number(obj.decimals);
  }
  return { data: null, replacement: `${n.toFixed(dec)}%` };
};
const e = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["exp"]);
  return { data: null, replacement: `\xD710${superscript(obj.exp || "")}` };
};
const tenPow = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["exp"]);
  return { data: null, replacement: `10${superscript(obj.exp || "")}` };
};
const sci = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["mantissa", "exp"]);
  if (obj.exp === void 0) {
    return { data: null, replacement: obj.mantissa || "" };
  }
  return { data: null, replacement: `${obj.mantissa || ""}\xD710${superscript(obj.exp)}` };
};
const mabs = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  return { data: null, replacement: `&#124;${obj.text || ""}&#124;` };
};
const constants = {
  c: ["299792458", "m/s"],
  g: ["6.67430\xD710\u207B\xB9\xB9", "m\xB3\u22C5kg\u207B\xB9\u22C5s\u207B\xB2"],
  h: ["6.62607015\xD710\u207B\xB3\u2074", "J\u22C5s"],
  hbar: ["1.054571817\xD710\u207B\xB3\u2074", "J\u22C5s"],
  e: ["1.602176634\xD710\u207B\xB9\u2079", "C"],
  k: ["1.380649\xD710\u207B\xB2\xB3", "J/K"],
  na: ["6.02214076\xD710\xB2\xB3", "mol\u207B\xB9"],
  r: ["8.314462618", "J\u22C5mol\u207B\xB9\u22C5K\u207B\xB9"],
  me: ["9.1093837015\xD710\u207B\xB3\xB9", "kg"],
  mp: ["1.67262192369\xD710\u207B\xB2\u2077", "kg"],
  gn: ["9.80665", "m/s\xB2"],
  alpha: ["0.0072973525693", ""],
  eps0: ["8.8541878128\xD710\u207B\xB9\xB2", "F/m"],
  mu0: ["1.25663706212\xD710\u207B\u2076", "N/A\xB2"],
  sigma: ["5.670374419\xD710\u207B\u2078", "W\u22C5m\u207B\xB2\u22C5K\u207B\u2074"]
};
const physconst = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["name"]);
  let found = constants[(obj.name || "").toLowerCase()];
  if (!found) {
    return { data: null, replacement: "" };
  }
  let [val, unit] = found;
  if (obj.round !== void 0) {
    let n = Number(obj.round);
    let m = val.match(/^[0-9.]+/);
    if (m && Number.isInteger(n)) {
      val = Number(m[0]).toFixed(n) + val.slice(m[0].length);
    }
  }
  if (obj.unit === "no" || !unit) {
    return { data: null, replacement: val };
  }
  return { data: null, replacement: `${val} ${unit}` };
};
const ago = (word, abbr) => (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["num", "num2"]);
  let str = obj.num || "";
  if (obj.num2) {
    str += `\u2013${obj.num2}`;
  }
  if (!str) {
    return { data: null, replacement: "" };
  }
  if (obj.template === abbr.toLowerCase()) {
    return { data: null, replacement: `${str} ${abbr}` };
  }
  return { data: null, replacement: `${str} ${word} years ago` };
};
const elements = {
  hydrogen: "H",
  helium: "He",
  lithium: "Li",
  beryllium: "Be",
  boron: "B",
  carbon: "C",
  nitrogen: "N",
  oxygen: "O",
  fluorine: "F",
  neon: "Ne",
  sodium: "Na",
  magnesium: "Mg",
  aluminium: "Al",
  aluminum: "Al",
  silicon: "Si",
  phosphorus: "P",
  sulfur: "S",
  sulphur: "S",
  chlorine: "Cl",
  argon: "Ar",
  potassium: "K",
  calcium: "Ca",
  iron: "Fe",
  cobalt: "Co",
  nickel: "Ni",
  copper: "Cu",
  zinc: "Zn",
  strontium: "Sr",
  technetium: "Tc",
  iodine: "I",
  xenon: "Xe",
  caesium: "Cs",
  cesium: "Cs",
  barium: "Ba",
  lead: "Pb",
  bismuth: "Bi",
  polonium: "Po",
  radon: "Rn",
  radium: "Ra",
  thorium: "Th",
  uranium: "U",
  neptunium: "Np",
  plutonium: "Pu",
  americium: "Am",
  curium: "Cm"
};
const nuclide = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["element", "mass", "extra"]);
  let name = (obj.element || "").toLowerCase();
  let sym = elements[name] || obj.element || "";
  let mass = obj.mass ? superscript(obj.mass) : "";
  if (/^m\d*$/.test(obj.extra || "")) {
    mass += obj.extra;
  }
  let str = `${mass}${sym}`;
  if (obj.charge) {
    str += superscript(obj.charge);
  }
  return { data: null, replacement: str };
};
const particles = {
  electron: "e\u207B",
  positron: "e\u207A",
  proton: "p\u207A",
  antiproton: "p\u0304",
  neutron: "n\u2070",
  antineutron: "n\u0304",
  photon: "\u03B3",
  "electron neutrino": "\u03BD\u2091",
  neutrino: "\u03BD",
  muon: "\u03BC\u207B",
  antimuon: "\u03BC\u207A",
  tau: "\u03C4\u207B",
  "alpha particle": "\u03B1",
  alpha: "\u03B1",
  "beta particle": "\u03B2",
  "beta-": "\u03B2\u207B",
  "beta+": "\u03B2\u207A",
  gluon: "g",
  "higgs boson": "H\u2070",
  "w boson+": "W\u207A",
  "w boson-": "W\u207B",
  "z boson": "Z\u2070",
  "pion+": "\u03C0\u207A",
  "pion-": "\u03C0\u207B",
  pion0: "\u03C0\u2070",
  "kaon+": "K\u207A",
  kaon0: "K\u2070",
  "up quark": "u",
  "down quark": "d",
  "strange quark": "s",
  "charm quark": "c",
  "top quark": "t",
  "bottom quark": "b",
  deuteron: "d",
  triton: "t"
};
const subatomicParticle = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["name"]);
  let name = (obj.name || "").toLowerCase();
  return { data: null, replacement: particles[name] || obj.name || "" };
};
const strRight = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text", "n"]);
  let n = parseInt(obj.n, 10) || 0;
  let text = obj.text || "";
  return { data: null, replacement: n > 0 ? text.slice(-n) : "" };
};
const strIndex = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text", "n"]);
  let n = parseInt(obj.n, 10) || 0;
  return { data: null, replacement: (obj.text || "").charAt(n - 1) };
};
const strFind = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text", "search"]);
  if (!obj.search) {
    return { data: null, replacement: "1" };
  }
  return { data: null, replacement: String((obj.text || "").indexOf(obj.search) + 1 || -1) };
};
const strEndswith = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text", "search", "yes", "no"]);
  let ok = (obj.text || "").endsWith(obj.search || "");
  return { data: null, replacement: ok ? obj.yes ?? "yes" : obj.no ?? "" };
};
const strStartswith = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text", "search", "yes", "no"]);
  let ok = (obj.text || "").startsWith(obj.search || "");
  return { data: null, replacement: ok ? obj.yes ?? "yes" : obj.no ?? "" };
};
const strNumber = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  return { data: null, replacement: (obj.text || "").replace(/[^0-9.]/g, "") };
};
const removeFirstWord = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  let arr = (obj.text || "").trim().split(/\s+/);
  return { data: null, replacement: arr.slice(1).join(" ") };
};
const commas = (digits) => {
  let out = "";
  for (let i = 0; i < digits.length; i += 1) {
    if (i > 0 && (digits.length - i) % 3 === 0) {
      out += ",";
    }
    out += digits[i];
  }
  return out;
};
const inflation = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["index", "value", "start_year", "end_year"]);
  let value = String(obj.value || "").trim();
  let sign = obj.cursign || "";
  let m = value.match(/^(-?)(\d+)(\.\d+)?$/);
  if (!m) {
    return { data: null, replacement: value ? sign + value : "" };
  }
  return { data: null, replacement: sign + m[1] + commas(m[2]) + (m[3] || "") };
};
var numbers = {
  inflation,
  roman,
  binary,
  nts,
  percent,
  e,
  "10^": tenPow,
  sci,
  mabs,
  physconst,
  mya: ago("million", "Ma"),
  ma: ago("million", "Ma"),
  bya: ago("billion", "Ga"),
  ga: ago("billion", "Ga"),
  kya: ago("thousand", "ka"),
  ka: ago("thousand", "ka"),
  nuclide,
  subatomicparticle: subatomicParticle,
  "str right": strRight,
  "str index": strIndex,
  "str find": strFind,
  "str endswith": strEndswith,
  "str startswith": strStartswith,
  "str number": strNumber,
  "remove first word": removeFirstWord
};

const teams = {
  nft: { team: "national football team" },
  "nft-rt": { team: "national football team", rt: true },
  fbw: { team: "women's national football team" },
  "fb-rt": { team: "national football team", rt: true },
  "fbw-rt": { team: "women's national football team", rt: true },
  fbu: { team: "national under-{age} football team", under: true },
  fbwu: { team: "women's national under-{age} football team", under: true },
  nfa: { team: "Football Association", nolink: false },
  bk: { team: "national basketball team" },
  bkw: { team: "women's national basketball team" },
  "bk-rt": { team: "national basketball team", rt: true },
  hb: { team: "national handball team" },
  hbw: { team: "women's national handball team" },
  ih: { team: "men's national ice hockey team" },
  ihw: { team: "women's national ice hockey team" },
  "ih-rt": { team: "men's national ice hockey team", rt: true },
  ru: { team: "national rugby union team" },
  ruw: { team: "women's national rugby union team" },
  "ru-rt": { team: "national rugby union team", rt: true },
  rl: { team: "national rugby league team" },
  rlw: { team: "women's national rugby league team" },
  crw: { team: "women's national cricket team" },
  vb: { team: "men's national volleyball team" },
  vbw: { team: "women's national volleyball team" },
  fh: { team: "men's national field hockey team" },
  fhw: { team: "women's national field hockey team" },
  wp: { team: "men's national water polo team" },
  wpw: { team: "women's national water polo team" },
  bs: { team: "national baseball team" },
  bsw: { team: "women's national baseball team" },
  fs: { team: "national futsal team" },
  bh: { team: "national beach handball team" },
  bv: { team: "national beach volleyball team" },
  bsk: { team: "national beach soccer team" }
};
const makeTeam = (name, info) => {
  return (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, info.under ? ["age", "flag", "variant"] : ["flag", "variant"]);
    let found = findFlag(obj.flag);
    if (!found) {
      return { data: null, replacement: obj.flag || "" };
    }
    let country = titleCase(found[2]);
    let label = obj.name || country;
    let team = info.team.replace("{age}", obj.age || "");
    if (info.under) {
      label += ` U${obj.age || ""}`;
    }
    let link = `[[${country} ${team}|${label}]]`;
    if (info.rt) {
      return { data: null, replacement: `${link} ${found[0]}` };
    }
    return { data: null, replacement: `${found[0]} ${link}` };
  };
};
let templates$9 = {};
Object.keys(teams).forEach((name) => {
  templates$9[name] = makeTeam(name, teams[name]);
});
const games = (obj) => {
  let str = (obj.games || "").trim();
  if (!str) {
    return "";
  }
  return / Olympics$/i.test(str) ? str : `${str} Olympics`;
};
const flagIOC = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["flag", "games"]);
  let found = findFlag(obj.flag);
  if (!found) {
    return { data: null, replacement: obj.flag || "" };
  }
  let country = titleCase(found[2]);
  let at = games(obj);
  let link = at ? `[[${country} at the ${at}|${country}]]` : `[[${country}]]`;
  return { data: null, replacement: `${found[0]} ${link}` };
};
const flagIOCathlete = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["name", "flag", "games"]);
  let found = findFlag(obj.flag);
  let name = asLink(obj.name);
  if (!found) {
    return { data: null, replacement: name };
  }
  let code = (obj.flag || "").toUpperCase();
  let at = games(obj);
  let country = titleCase(found[2]);
  let link = at ? `[[${country} at the ${at}|${code}]]` : code;
  return { data: null, replacement: `${found[0]} ${name} (${link})` };
};
const flagu = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["flag", "variant"]);
  let found = findFlag(obj.flag);
  if (!found) {
    return { data: null, replacement: obj.flag || "" };
  }
  return { data: null, replacement: `${found[0]} ${titleCase(found[2])}` };
};
const noflag = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["name"]);
  return { data: null, replacement: obj.name || "" };
};
Object.assign(templates$9, {
  flagioc: flagIOC,
  flagioc2: flagIOC,
  flagiocteam: flagIOC,
  flagiocathlete: flagIOCathlete,
  flagiocmedalist: flagIOCathlete,
  flagteam: flagIOC,
  flagu,
  noflag
});
const seasonLink = (series) => (tmpl, parse = parseTextArguments) => {
  let { year } = parse(tmpl, ["year"]);
  return { data: null, replacement: year ? `[[${year} ${series}|${year}]]` : "" };
};
Object.assign(templates$9, {
  wsy: seasonLink("World Series"),
  alcsy: seasonLink("American League Championship Series"),
  nlcsy: seasonLink("National League Championship Series"),
  sby: seasonLink("Super Bowl")
});

const chem = (tmpl, parse = parseTextArguments) => {
  let arr = parse(tmpl).list || [];
  let str = arr.map((s, i) => {
    if (/^[0-9]*[+\-−]$/.test(s)) {
      return superscript(s);
    }
    if (i % 2 === 1) {
      return subscript(s);
    }
    return s;
  }).join("");
  return { data: { formula: str }, replacement: str };
};
const token = /\[\[[^\][|]*\]\]|\[\[[^\][|]*\||&#\w+;|\s+(?:(?:<->|->)\s*)?|<->\s*|->\s*|[A-Z][a-z]*|\d+(?:\(\d*[+-]\)|[+-]|(?:\.[\d.]*)?)|\(\d*[+-]\)|[+-]|\.[\d.]*|\*[\d.]*(?:H2O)?|\\[hm]\{\d+\}|\\.|_\{[^}]*\}|\^\{[^}]*\}|\S/g;
const bonds = { s: "\u2212", d: "=", t: "\u2261", q: "\u2263", h: "\u03B7" };
const formatChem2 = (str = "") => str.replace(/[–−]/g, "-").replace(token, (tok, offset, input) => {
  const startsTerm = offset === 0 || /\s$/.test(input.slice(0, offset));
  if (tok.trim() === "->") {
    return " \u2192 ";
  }
  if (tok.trim() === "<->") {
    return " \u21CC ";
  }
  if (tok.startsWith("[[") && tok.endsWith("]]")) {
    const inner = tok.slice(2, -2);
    return `[[${inner}|${formatChem2(inner)}]]`;
  }
  if (tok.startsWith("*")) {
    return "\xB7" + tok.slice(1).replace("H2O", "H\u2082O");
  }
  if (tok.startsWith("\\")) {
    const n = tok.match(/\d+/);
    if (n) {
      return tok[1] === "h" ? `\u03B7${superscript(n[0])}-` : `\u03BC${subscript(n[0])}-`;
    }
    return bonds[tok[1]] || tok[1];
  }
  if (tok.startsWith("_{")) {
    return subscript(tok.slice(2, -1));
  }
  if (tok.startsWith("^{")) {
    return superscript(tok.slice(2, -1));
  }
  if (/[+-]\)?$/.test(tok)) {
    const i = tok.indexOf("(");
    const count = i === -1 ? tok.slice(0, -1) : tok.slice(0, i);
    const charge = i === -1 ? tok.slice(-1) : tok.slice(i + 1, -1);
    return startsTerm && !count ? tok : subscript(count) + superscript(charge);
  }
  if (/^[\d.]+$/.test(tok)) {
    return startsTerm ? tok : subscript(tok);
  }
  return tok;
});
const chem2 = (tmpl, parse = parseTextArguments) => {
  const obj = parse(tmpl, ["equation"]);
  const equation = formatChem2(obj.equation || "");
  const str = obj.link ? `[[${obj.link}|${equation}]]` : equation;
  return { data: { equation }, replacement: str };
};
const pages = {
  ch4: "Methane",
  co2: "Carbon dioxide",
  h2o: "Water",
  "h3o+": "Hydronium",
  h2s: "Hydrogen sulfide",
  n2o: "Nitrous oxide",
  n2o4: "Dinitrogen tetroxide",
  nh3: "Ammonia",
  so2: "Sulfur dioxide"
};
const compound = (tmpl, parse = parseTextArguments) => {
  const obj = parse(tmpl);
  const name = obj.template.replace(/-nl$/, "");
  const formula = formatChem2(name.toUpperCase());
  const linked = obj.link || obj.template === "h2o" && !obj.nolink;
  return { data: { formula }, replacement: linked ? `[[${pages[name]}|${formula}]]` : formula };
};
const nox = (tmpl, parse = parseTextArguments) => {
  const obj = parse(tmpl);
  const x = obj.x || "x";
  const formula = "NO" + subscript(x);
  return { data: { formula }, replacement: obj.link ? `[[NO${x}|${formula}]]` : formula };
};
const templates$8 = { chem, chem2, nox };
Object.keys(pages).forEach((k) => {
  templates$8[k] = compound;
});
templates$8["h2o-nl"] = compound;

var textTmpl = {
  ...templates$c,
  ...templates$d,
  ...hardcoded,
  ...handlers,
  ...templates$e,
  ...functions,
  ...fns$2,
  ...templates$b,
  ...inline,
  ...templates$a,
  ...numbers,
  ...templates$9,
  ...templates$8
};

const keys$1 = {
  // stress and separators
  "'": "\u02C8",
  ",": "\u02CC",
  ".": ".",
  "-": ".",
  _: " ",
  // consonants
  b: "b",
  ch: "t\u0283",
  d: "d",
  dh: "\xF0",
  f: "f",
  g: "\u0261",
  h: "h",
  hw: "hw",
  j: "d\u0292",
  k: "k",
  l: "l",
  m: "m",
  n: "n",
  ng: "\u014B",
  p: "p",
  r: "r",
  s: "s",
  sh: "\u0283",
  t: "t",
  th: "\u03B8",
  v: "v",
  w: "w",
  x: "x",
  y: "j",
  z: "z",
  zh: "\u0292",
  // syllabic consonants
  \u0259l: "\u0259l",
  \u0259m: "\u0259m",
  \u0259n: "\u0259n",
  // vowels
  a: "\xE6",
  ah: "\u0251\u02D0",
  ar: "\u0251\u02D0r",
  aw: "\u0254\u02D0",
  ay: "e\u026A",
  air: "\u025B\u0259r",
  e: "\u025B",
  ee: "i\u02D0",
  eer: "\u026A\u0259r",
  err: "\u025Br",
  ew: "ju\u02D0",
  eye: "a\u026A",
  i: "\u026A",
  ire: "a\u026A\u0259r",
  o: "\u0252",
  oh: "o\u028A",
  oo: "u\u02D0",
  oor: "\u028A\u0259r",
  or: "\u0254\u02D0r",
  our: "a\u028A\u0259r",
  ow: "a\u028A",
  oy: "\u0254\u026A",
  oir: "\u0254\u026A\u0259r",
  u: "\u028C",
  ur: "\u025C\u02D0r",
  ure: "j\u028A\u0259r",
  uu: "\u028A",
  \u0259: "\u0259",
  \u0259r: "\u0259r",
  \u026A: "\u026A",
  \u028A: "\u028A"
};
const labels = /* @__PURE__ */ new Set(["pron", "lang", "local", "uk", "us", "ukus", "usuk", "also", "alt", "ipa", "wasm", "pronunciation", "english"]);

var fns$1 = {
  // just parse it and do nothing
  "citation needed": (tmpl, parse = parseTextArguments) => {
    const payload = parse(tmpl);
    return { data: payload, replacement: "" };
  },
  // https://en.wikipedia.org/wiki/Template:IPA
  // {{IPA|/ˈlɔːrəm/}} is the transcription alone; with two or more positionals the language code comes first
  ipa: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["transcription"]);
    if (obj.list && obj.list.length > 0) {
      obj = parse(tmpl, ["lang", "transcription", "label", "audio"]);
    }
    obj.lang = getLang(obj.template) || obj.lang || null;
    obj.template = "ipa";
    return { data: obj, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:IPAc-en
  // {{IPAc-en|ˈ|s|ʌ|m}} → /ˈsʌm/  (pronunciations are kept as data, not text)
  ipac: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let lang = getLang(obj.template);
    let arr = (obj.list || []).map((s) => s.trim());
    if (lang === "en") {
      arr = arr.filter((s) => !labels.has(s.toLowerCase()));
      let str = arr.map((s) => keys$1[s] ?? keys$1[s.toLowerCase()] ?? s).join("");
      obj.transcription = `/${str}/`;
    } else {
      obj.transcription = arr.join(",");
    }
    delete obj.list;
    obj.lang = lang;
    obj.template = "ipac";
    return { data: obj, replacement: "" };
  },
  //this one sucks - https://en.wikipedia.org/wiki/Template:GNIS
  "cite gnis": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["id", "name", "type"]);
    obj.type = "gnis";
    obj.template = "citation";
    return { data: obj, replacement: "" };
  },
  //yellow card
  yel: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["min"]);
    if (obj.min) {
      return { data: obj, replacement: `yellow: ${obj.min || ""}'` };
    }
    return { data: obj, replacement: "" };
  },
  subon: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["min"]);
    if (obj.min) {
      return { data: obj, replacement: `sub on: ${obj.min || ""}'` };
    }
    return { data: obj, replacement: "" };
  },
  suboff: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["min"]);
    if (obj.min) {
      return { data: obj, replacement: `sub off: ${obj.min || ""}'` };
    }
    return { data: obj, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:Sfn
  // {{sfn|Smith|Jones|2001|p=4}} - up to four surnames, then the year
  sfn: (tmpl, parser = parseTextArguments) => {
    let obj = parser(tmpl);
    const list = (obj.list || []).map((s) => s.trim()).filter((s) => s);
    delete obj.list;
    if (list.length > 1 && (/^[0-9]{4}[a-z]?$|^n\.d\.$/i.test(list.at(-1)) || list.length > 4)) {
      obj.year = list.pop();
    }
    list.slice(0, 4).forEach((name, i) => {
      obj[i === 0 ? "author" : "author" + (i + 1)] = name;
    });
    return { data: obj, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:Refn
  // an explanatory footnote - its text is the reference, like a bare <ref>
  refn: (tmpl, parser = parseTextArguments) => {
    let obj = parser(tmpl, ["inline"]);
    return { data: obj, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:Sky
  sky: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, [
      "asc_hours",
      "asc_minutes",
      "asc_seconds",
      "dec_sign",
      "dec_degrees",
      "dec_minutes",
      "dec_seconds",
      "distance"
    ]);
    let template = {
      template: "sky",
      ascension: {
        hours: obj.asc_hours,
        minutes: obj.asc_minutes,
        seconds: obj.asc_seconds
      },
      declination: {
        sign: obj.dec_sign,
        degrees: obj.dec_degrees,
        minutes: obj.dec_minutes,
        seconds: obj.dec_seconds
      },
      distance: obj.distance
    };
    return { data: template, replacement: "" };
  },
  r: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["name"]);
    obj.template = "citation";
    return { data: obj, replacement: "" };
  }
};

let templates$7 = {
  //https://en.wikipedia.org/wiki/Category:External_link_templates
  "hollywood walk of fame": ["name"],
  rp: ["page"],
  "short description": ["description", "noreplace"],
  "coord missing": ["region"],
  "taxon info": ["taxon", "item"],
  //https://en.wikipedia.org/wiki/Template:Taxon_info
  geo: ["lat", "lon", "zoom"]
  //https://en.wikivoyage.org/wiki/Template:Geo
};
templates$7 = Object.assign(templates$7, fns$1);
var dataTmpl = templates$7;

const mlbplayer = {
  props: ["number", "name", "il"],
  out: "name"
};
const syntaxhighlight = {
  props: [],
  out: "code"
};
const samp = {
  props: ["1"],
  out: "1"
};
const sub = {
  props: ["text"],
  out: "text"
};
const sup = {
  props: ["text"],
  out: "text"
};
const abbr = {
  props: ["abbr", "meaning", "ipa"],
  out: "abbr"
};
var shorthand = {
  mlbplayer,
  syntaxhighlight,
  samp,
  sub,
  sup,
  abbr
};

let templates$6 = {
  // https://en.wikipedia.org/wiki/Template:Math
  math: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["formula"]);
    return { data: obj, replacement: obj.formula || "" };
  },
  //svg labels - https://en.m.wikipedia.org/wiki/Template:Legend
  legend: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["color", "label"]);
    return { data: obj, replacement: tmpl };
  },
  isbn: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["id", "id2", "id3"]);
    return { data: obj, replacement: "ISBN " + (obj.id || "") };
  },
  //https://en.wikipedia.org/wiki/Template:Based_on
  "based on": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["title", "author"]);
    return { data: obj, replacement: `${obj.title} by ${obj.author || ""}` };
  },
  //barrels of oil https://en.wikipedia.org/wiki/Template:Bbl_to_t
  "bbl to t": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["barrels"]);
    if (obj.barrels === "0") {
      return { data: obj, replacement: obj.barrels + " barrel" };
    }
    return { data: obj, replacement: obj.barrels + " barrels" };
  },
  //minor planet - https://en.wikipedia.org/wiki/Template:MPC
  mpc: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["number", "text"]);
    return {
      data: obj,
      replacement: `[https://minorplanetcenter.net/db_search/show_object?object_id=P/2011+NO1 ${obj.text || obj.number}]`
    };
  },
  pengoal: (_tmpl) => {
    const payload = {
      template: "pengoal"
    };
    return { data: payload, replacement: "\u2705" };
  },
  penmiss: (_tmpl) => {
    const payload = {
      template: "penmiss"
    };
    return { data: payload, replacement: "\u274C" };
  },
  // https://en.wikipedia.org/wiki/Template:Title_year
  "title year": (tmpl, parse = parseTextArguments, info) => {
    let obj = parse(tmpl, ["match", "nomatch", "page"]);
    let title = obj.page || info?.title;
    if (title) {
      let m = title.match(/\b[0-9]{4}\b/);
      if (m) {
        return { data: null, replacement: m[0] };
      }
    }
    return { data: null, replacement: obj.nomatch || "" };
  },
  // https://en.wikipedia.org/wiki/Template:Title_century
  "title century": (tmpl, parse = parseTextArguments, info) => {
    let obj = parse(tmpl, ["match", "nomatch", "page"]);
    let title = obj.page || info?.title;
    if (title) {
      let m = title.match(/\b([0-9]+)(st|nd|rd|th)\b/);
      if (m) {
        return { data: null, replacement: m[1] || "" };
      }
    }
    return { data: null, replacement: obj.nomatch || "" };
  },
  // https://en.wikipedia.org/wiki/Template:Title_decade
  "title decade": (tmpl, parse = parseTextArguments, info) => {
    let obj = parse(tmpl, ["match", "nomatch", "page"]);
    let title = obj.page || info?.title;
    if (title) {
      let m = title.match(/\b([0-9]+)s\b/);
      if (m) {
        return { data: null, replacement: m[1] || "" };
      }
    }
    return { data: null, replacement: obj.nomatch || "" };
  },
  // https://en.wikipedia.org/wiki/Template:Audio
  // {{Audio|en-us-Alabama.ogg|pronunciation of "Alabama"|help=no}} → pronunciation of "Alabama"
  audio: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["file", "text", "type"]);
    return { data: obj, replacement: obj.text || "" };
  },
  //https://en.wikipedia.org/wiki/Template:Nihongo
  nihongo: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["english", "kanji", "romaji", "extra", "extra2"]);
    if (obj.template === "nihongo foot") {
      return { data: obj, replacement: (obj.english || obj.romaji || "") + (obj.post || "") };
    }
    let str = obj.english || obj.romaji || "";
    let details = [obj.kanji, obj.romaji];
    if (obj.template === "nihongo3") {
      str = obj.romaji || obj.english || "";
      details = [obj.kanji, obj.english];
    }
    details = details.filter((s) => s && s !== str);
    if (obj.extra) {
      details.push(obj.extra);
    }
    if (details.length > 0) {
      str += ` (${details.join(", ")})`;
    }
    if (obj.extra2) {
      str += " " + obj.extra2;
    }
    return { data: obj, replacement: str };
  },
  //https://en.wikipedia.org/wiki/Template:Marriage
  //this one creates a template, and an inline response
  marriage: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["spouse", "from", "to", "end"]);
    let str = data.spouse || "";
    const year = (s = "") => (s.match(/\d{4}/) || [s])[0];
    if (data.from) {
      if (data.to) {
        const reasons = {
          died: "died",
          d: "died",
          "d.": "died",
          dead: "died",
          widowed: "died",
          div: "div.",
          "div.": "div.",
          divorced: "div.",
          ann: "ann.",
          "ann.": "ann.",
          annulled: "ann.",
          sep: "sep.",
          "sep.": "sep.",
          separated: "sep."
        };
        let reason = reasons[(data.end || data.reason || "").toLowerCase()];
        if (reason) {
          str += ` (m. ${year(data.from)}; ${reason} ${year(data.to)})`;
        } else {
          str += ` (m. ${year(data.from)}\u2013${year(data.to)})`;
        }
      } else {
        str += ` (m. ${year(data.from)})`;
      }
    }
    return { data, replacement: str };
  },
  //'red' card - {{sent off|cards|min1|min2}}
  "sent off": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["cards"]);
    let result = {
      template: "sent off",
      cards: obj.cards,
      minutes: obj.list || []
    };
    let mins = result.minutes.map((m) => m + "'").join(", ");
    return { data: result, replacement: "sent off: " + mins };
  },
  transl: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["lang", "text", "text2"]);
    if (obj.text2) {
      obj.iso = obj.text;
      obj.text = obj.text2;
      delete obj.text2;
    }
    return { data: obj, replacement: obj.text || "" };
  },
  //show/hide: https://en.wikipedia.org/wiki/Template:Collapsible_list
  "collapsible list": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let str = "";
    if (obj.title) {
      str += `'''${obj.title}'''

`;
    }
    if (!obj.list) {
      obj.list = [];
      for (let i = 1; i < 10; i += 1) {
        if (obj[i]) {
          obj.list.push(obj[i]);
          delete obj[i];
        }
      }
    }
    obj.list = splitItems(obj.list);
    str += "\n" + obj.list.join("\n\n") + "\n";
    return { data: obj, replacement: str };
  },
  // https://en.wikipedia.org/wiki/Template:Hidden - {{hidden|See battles|{{tree list}}\n* [[a]]}} → the header, then its content
  hidden: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["header", "content"]);
    let str = [obj.header, obj.content].filter((s) => s).join("\n");
    return { data: obj, replacement: str };
  },
  // https://en.wikipedia.org/wiki/Template:Interlanguage_link - {{ill|Page|lt=Shown text|de|Seite}}
  ill: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text", "lan1", "text1", "lan2", "text2"]);
    return { data: obj, replacement: obj.lt || obj.text || "" };
  },
  //https://en.wikipedia.org/wiki/Template:Height - {{height|ft=6|in=1}}
  height: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let result = [];
    let units = ["m", "cm", "ft", "in"];
    units.forEach((unit) => {
      if (Object.hasOwn(obj, unit) === true) {
        result.push(obj[unit] + " " + unit);
      }
    });
    const num = (k) => Number(obj[k]) || 0;
    let str = result.join(" ");
    if (obj.ft !== void 0 || obj.in !== void 0) {
      str += ` (${((num("ft") * 12 + num("in")) * 0.0254).toFixed(2)} m)`;
    } else if (obj.m !== void 0 || obj.cm !== void 0) {
      const inches = Math.round((num("m") * 100 + num("cm")) / 2.54);
      str += ` (${Math.floor(inches / 12)} ft ${inches % 12} in)`;
    }
    return { data: obj, replacement: str };
  },
  //https://en.wikipedia.org/wiki/Template:Sic
  sic: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["one", "two", "three"]);
    let parts = [obj.one, obj.two, obj.three];
    let question = parts.includes("?") || obj["?"] === "y";
    let word = parts.filter((s) => s && s !== "?").join("");
    const payload = {
      template: "sic",
      word
    };
    if (obj.hide === "y" || obj.hide === "yes") {
      return { data: payload, replacement: word };
    }
    return { data: payload, replacement: `${word} [sic${question ? "?" : ""}]` };
  },
  //
  inrconvert: (tmpl, parse = parseTextArguments) => {
    let o = parse(tmpl, ["rupee_value", "currency_formatting"]);
    const mults = {
      k: 1e3,
      m: 1e6,
      b: 1e9,
      t: 1e12,
      l: 1e5,
      c: 1e7,
      lc: 1e12
    };
    if (o.currency_formatting) {
      let multiplier = mults[o.currency_formatting] || 1;
      o.rupee_value = o.rupee_value * multiplier;
    }
    return { data: o, replacement: `inr ${o.rupee_value || ""}` };
  },
  //fraction - https://en.wikipedia.org/wiki/Template:Sfrac
  sfrac: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["a", "b", "c"]);
    let data = {
      template: "sfrac"
    };
    if (obj.c) {
      data.integer = obj.a;
      data.numerator = obj.b;
      data.denominator = obj.c;
    } else if (obj.b) {
      data.numerator = obj.a;
      data.denominator = obj.b;
    } else {
      data.numerator = 1;
      data.denominator = obj.a;
    }
    if (data.integer) {
      return { data, replacement: `${data.integer} ${data.numerator}\u2044${data.denominator}` };
    }
    return { data, replacement: `${data.numerator}\u2044${data.denominator}` };
  },
  "winning percentage": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["wins", "losses", "ties"]);
    let wins = Number(obj.wins);
    let losses = Number(obj.losses);
    let ties = Number(obj.ties) || 0;
    let games = wins + losses + ties;
    if (obj.ignore_ties === "y") {
      ties = 0;
    }
    if (ties) {
      wins += ties / 2;
    }
    if (!Number.isFinite(wins) || !Number.isFinite(games) || games <= 0) {
      return { data: obj, replacement: "" };
    }
    let result = (wins / games).toFixed(3);
    if (obj.leading_zero !== "y") {
      result = result.replace(/^0\./, ".");
    }
    if (obj.record === "y") {
      const rec = [obj.wins, obj.losses];
      if (obj.ties) {
        rec.push(obj.ties);
      }
      return { data: obj, replacement: `${rec.join("\u2013")} (${result})` };
    }
    return { data: obj, replacement: result };
  },
  // https://en.wikipedia.org/wiki/Template:Winlosspct
  // {{winlosspct|10|5}} → 10 || 5 || .667
  winlosspct: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["wins", "losses"]);
    let wins = Number(obj.wins) || 0;
    let losses = Number(obj.losses) || 0;
    let games = wins + losses;
    let out = "-";
    if (games > 0) {
      out = (wins / games).toFixed(3).replace(/^0\./, ".");
    }
    return { data: obj, replacement: `${wins} || ${losses} || ${out}` };
  },
  //https://en.wikipedia.org/wiki/Template:Video_game_release
  "video game release": (tmpl, parse = parseTextArguments) => {
    let order = ["region", "date", "region2", "date2", "region3", "date3", "region4", "date4"];
    let obj = parse(tmpl, order);
    let template = {
      template: "video game release",
      releases: []
    };
    for (let i = 0; i < order.length; i += 2) {
      if (obj[order[i]]) {
        template.releases.push({
          region: obj[order[i]],
          date: obj[order[i + 1]]
        });
      }
    }
    let str = template.releases.map((o) => `${o.region}: ${o.date || ""}`).join("\n\n");
    return { data: template, replacement: "\n" + str + "\n" };
  },
  // https://en.m.wikipedia.org/wiki/Template:USS
  uss: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["name", "id", "format"]);
    return { data: obj, replacement: shipLink("USS", obj.name, obj.id, obj.format) };
  },
  // https://de.m.wikipedia.org/wiki/Vorlage:ReptileDatabase
  // {{ReptileDatabase|Blanus|cinereus}} → Blanus cinereus In: The Reptile Database
  reptiledatabase: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["genus", "species", "abruf", "pure_url"]);
    let str = "";
    if (obj.genus || obj.species) {
      str = `${obj.genus || ""} ${obj.species || ""} `;
    }
    return { data: obj, replacement: `${str}In: [[The Reptile Database]]` };
  },
  //https://en.m.wikipedia.org/wiki/Template:GEOnet3
  geonet3: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["ufi", "name"]);
    return {
      data: obj,
      replacement: `GEOnet3 can be found at [[GEOnet Names Server]], at [http://geonames.nga.mil/namesgaz/ this link]`
    };
  },
  // a horizontal list: <div class="hlist"> on the page, but it reads as a run of items in the text
  hlist: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    obj.list = splitItems(obj.list || []);
    return { data: obj, replacement: obj.list.join(" \xB7 ") };
  },
  // a newline-based list - https://en.wikipedia.org/wiki/Template:Plainlist
  // also flatlist and plain list, by alias
  plainlist: (tmpl) => {
    tmpl = strip(tmpl);
    let arr = tmpl.split("|").slice(1);
    arr = arr.join("|").split(/\n ?\* ?/);
    arr = arr.filter((s) => s);
    return { data: { list: arr }, replacement: arr.join("\n\n") };
  }
};

const codes$1 = {
  "\xA3": "\xA3",
  // https://en.wikipedia.org/wiki/Template:GBP
  "\u20AC": "\u20AC",
  // https://en.wikipedia.org/wiki/Template:€
  "\u20A9": "\u20A9",
  // https://en.wikipedia.org/wiki/Template:KRW
  eur: "\u20AC",
  // https://en.wikipedia.org/wiki/Template:EUR
  krw: "\u20A9",
  // https://en.wikipedia.org/wiki/Template:KRW
  "south korean won": "\u20A9",
  // https://en.wikipedia.org/wiki/Template:KRW
  "\xA5": "\xA5",
  // https://en.wikipedia.org/wiki/Template:JPY
  "\u09F3": "\u09F3",
  // https://en.wikipedia.org/wiki/Template:BDT
  "\u20B1": "\u20B1",
  // https://en.wikipedia.org/wiki/Template:Philippine_peso
  "\u20B9": "\u20B9",
  // https://en.wikipedia.org/wiki/Template:Indian_Rupee
  "\u20BD": "\u20BD",
  // https://en.wikipedia.org/wiki/Template:RUB
  "cn\xA5": "CN\xA5",
  // https://en.wikipedia.org/wiki/Template:CNY
  "gb\xA3": "\xA3",
  // https://en.wikipedia.org/wiki/Template:GBP
  "india rs": "\u20B9",
  // https://en.wikipedia.org/wiki/Template:Indian_Rupee
  "indian rupee symbol": "\u20B9",
  // https://en.wikipedia.org/wiki/Template:Indian_Rupee
  "indian rupee": "\u20B9",
  // https://en.wikipedia.org/wiki/Template:Indian_Rupee
  "indian rupees": "\u20B9",
  // https://en.wikipedia.org/wiki/Template:Indian_Rupee
  "philippine peso": "\u20B1",
  // https://en.wikipedia.org/wiki/Template:Philippine_peso
  "russian ruble": "\u20BD",
  // https://en.wikipedia.org/wiki/Template:Russian_ruble
  "SK won": "\u20A9",
  // https://en.wikipedia.org/wiki/Template:SK_won
  "turkish lira": "TRY",
  //https://en.wikipedia.org/wiki/Template:Turkish_lira
  a$: "A$",
  // https://en.wikipedia.org/wiki/Template:AUD
  au$: "A$",
  //https://en.wikipedia.org/wiki/Template:AUD
  aud: "A$",
  //https://en.wikipedia.org/wiki/Template:AUD
  bdt: "BDT",
  //https://en.wikipedia.org/wiki/Template:BDT
  brl: "R$",
  //https://en.wikipedia.org/wiki/Template:BRL
  ca$: "C$",
  // https://en.wikipedia.org/wiki/Template:CAD
  cad: "C$",
  // https://en.wikipedia.org/wiki/Template:CAD
  chf: "CHF",
  // https://en.wikipedia.org/wiki/Template:CHF
  cny: "CN\xA5",
  // https://en.wikipedia.org/wiki/Template:CNY
  czk: "czk",
  // https://en.wikipedia.org/wiki/Template:CZK
  dkk: "dkk",
  // https://en.wikipedia.org/wiki/Template:DKK
  dkk2: "dkk",
  // https://en.wikipedia.org/wiki/Template:DKK
  euro: "\u20AC",
  // https://en.wikipedia.org/wiki/Template:€
  gbp: "\xA3",
  // https://en.wikipedia.org/wiki/Template:GBP
  hk$: "HK$",
  // https://en.wikipedia.org/wiki/Template:HKD
  hkd: "HK$",
  // https://en.wikipedia.org/wiki/Template:HKD
  ils: "ILS",
  // https://en.wikipedia.org/wiki/Template:ILS
  inr: "\u20B9",
  // https://en.wikipedia.org/wiki/Template:Indian_Rupee
  jpy: "\xA5",
  // https://en.wikipedia.org/wiki/Template:JPY
  myr: "MYR",
  // https://en.wikipedia.org/wiki/Template:MYR
  nis: "ILS",
  // https://en.wikipedia.org/wiki/Template:ILS
  nok: "NOK",
  //https://en.wikipedia.org/wiki/Template:NOK
  nok2: "NOK",
  //https://en.wikipedia.org/wiki/Template:NOK
  nz$: "NZ$",
  //https://en.wikipedia.org/wiki/Template:NZD
  nzd: "NZ$",
  //https://en.wikipedia.org/wiki/Template:NZD
  peso: "peso",
  //https://en.wikipedia.org/wiki/Template:Peso
  pkr: "\u20A8",
  // https://en.wikipedia.org/wiki/Template:Pakistani_Rupee
  r$: "R$",
  //https://en.wikipedia.org/wiki/Template:BRL
  rmb: "CN\xA5",
  // https://en.wikipedia.org/wiki/Template:CNY
  rub: "\u20BD",
  // https://en.wikipedia.org/wiki/Template:RUB
  ruble: "\u20BD",
  // https://en.wikipedia.org/wiki/Template:Ruble
  rupee: "\u20B9",
  // https://en.wikipedia.org/wiki/Template:Rupee
  s$: "S$",
  // https://en.wikipedia.org/wiki/Template:SGD
  sek: "SEK",
  // https://en.wikipedia.org/wiki/Template:SEK
  sek2: "SEK",
  // https://en.wikipedia.org/wiki/Template:SEK
  sfr: "CHF",
  // https://en.wikipedia.org/wiki/Template:CHF
  sgd: "S$",
  // https://en.wikipedia.org/wiki/Template:SGD
  shekel: "ILS",
  // https://en.wikipedia.org/wiki/Template:ILS
  sheqel: "ILS",
  // https://en.wikipedia.org/wiki/Template:ILS
  ttd: "TTD",
  //https://en.wikipedia.org/wiki/Template:TTD
  us$: "US$",
  // https://en.wikipedia.org/wiki/Template:US$
  usd: "US$",
  // https://en.wikipedia.org/wiki/Template:US$
  yen: "\xA5",
  // https://en.wikipedia.org/wiki/Template:JPY
  zar: "R"
  //https://en.wikipedia.org/wiki/Template:ZAR
};
const parseCurrency = (tmpl, parse = parseTextArguments) => {
  let o = parse(tmpl, ["amount", "code"]);
  let code = o.template || "";
  if (code === "currency") {
    code = o.code;
    if (!code) {
      code = "usd";
      o.code = code;
    }
  } else if (code === "" || code === "monnaie" || code === "unit\xE9" || code === "nombre" || code === "nb") {
    code = o.code;
  }
  code = (code || "").toLowerCase();
  if (o.code && /^[0-9]{4}$/.test(o.code) && o.template !== "currency") {
    o.year = o.code;
    delete o.code;
  }
  if (code === "us") {
    code = "usd";
    o.code = code;
  } else if (code === "uk") {
    code = "gbp";
    o.code = code;
  }
  let str = `${codes$1[code] || ""}${o.amount || ""}`;
  if (o.code && !codes$1[o.code.toLowerCase()]) {
    str += " " + o.code;
  }
  return { data: o, replacement: str };
};
let templates$5 = {
  currency: parseCurrency
};
Object.keys(codes$1).forEach((k) => {
  templates$5[k] = parseCurrency;
});

const months$1 = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december"
];
const mdyReg = /\b([a-z]+)\.? ([0-9]{1,2})(?:st|nd|rd|th)?,? ([0-9]{4})\b/i;
const dmyReg = /\b([0-9]{1,2}) ([a-z]+),? ([0-9]{4})\b/i;
const myReg = /\b([a-z]+),? ([0-9]{4})\b/i;
const isoReg = /\b([0-9]{4})-([0-9]{2})-([0-9]{2})(?![0-9])/;
const yearReg = /\b([0-9]{4})\b/;
const monthNum = (word = "") => {
  if (word.length < 3) {
    return null;
  }
  const index = months$1.findIndex((m) => m.startsWith(word.toLowerCase().slice(0, 3)));
  return index === -1 ? null : index + 1;
};
const parseDate = (text = "") => {
  let m = text.match(isoReg);
  if (m) {
    return { year: Number(m[1]), month: Number(m[2]), date: Number(m[3]) };
  }
  m = text.match(mdyReg);
  if (m && monthNum(m[1])) {
    return { year: Number(m[3]), month: monthNum(m[1]), date: Number(m[2]) };
  }
  m = text.match(dmyReg);
  if (m && monthNum(m[2])) {
    return { year: Number(m[3]), month: monthNum(m[2]), date: Number(m[1]) };
  }
  m = text.match(myReg);
  if (m && monthNum(m[1])) {
    return { year: Number(m[2]), month: monthNum(m[1]) };
  }
  m = text.match(yearReg);
  if (m) {
    return { year: Number(m[1]) };
  }
  return null;
};

const toDate$1 = (obj) => new Date(Date.UTC(obj.year || 0, (obj.month || 1) - 1, obj.date || 1));
const delta = function(from, to) {
  let a = toDate$1(from);
  let b = toDate$1(to);
  if (a > b) {
    [a, b] = [b, a];
  }
  let years = b.getUTCFullYear() - a.getUTCFullYear();
  let months = b.getUTCMonth() - a.getUTCMonth();
  let days2 = b.getUTCDate() - a.getUTCDate();
  let borrow = 0;
  while (days2 < 0) {
    months -= 1;
    borrow += 1;
    days2 += new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth() - borrow + 1, 0)).getUTCDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const totalDays = Math.round((b.getTime() - a.getTime()) / (1e3 * 60 * 60 * 24));
  const anniversary = new Date(Date.UTC(a.getUTCFullYear() + years, a.getUTCMonth(), a.getUTCDate()));
  const yearDays = Math.round((b.getTime() - anniversary.getTime()) / (1e3 * 60 * 60 * 24));
  let obj = { totalDays, yearDays };
  if (years > 0) {
    obj.years = years;
  }
  if (months > 0) {
    obj.months = months;
  }
  if (days2 > 0) {
    obj.days = days2;
  }
  return obj;
};
const timeSince = function(str) {
  const parsed = parseDate(str || "");
  if (!parsed) {
    return "";
  }
  let d = toDate$1(parsed);
  let now = /* @__PURE__ */ new Date();
  let delt = now.getTime() - d.getTime();
  let predicate = "ago";
  if (delt < 0) {
    predicate = "from now";
    delt = Math.abs(delt);
  }
  let hours = delt / 1e3 / 60 / 60;
  let days2 = hours / 24;
  let num = 0;
  let unit = "day";
  if (days2 >= 365) {
    num = Math.floor(days2 / 365.25);
    unit = "year";
  } else if (days2 >= 30) {
    num = Math.floor(days2 / 30.4375);
    unit = "month";
  } else if (days2 >= 7) {
    num = Math.floor(days2 / 7);
    unit = "week";
  } else {
    num = Math.floor(days2);
  }
  if (num !== 1) {
    unit += "s";
  }
  return `${num} ${unit} ${predicate}`;
};
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const template$1 = (date) => {
  return { ...date, template: "date" };
};
const getBoth = function(tmpl) {
  tmpl = strip(tmpl);
  let arr = tmpl.split("|");
  let from = ymd(arr.slice(1, 4));
  let to = arr.slice(4, 7);
  if (to.length === 0) {
    let d = /* @__PURE__ */ new Date();
    to = [d.getFullYear(), d.getMonth() + 1, d.getDate()];
  }
  to = ymd(to);
  return {
    from,
    to
  };
};
const unit = (num, word) => num === 1 ? `1 ${word}` : `${num} ${word}s`;
const parsers = {
  //generic {{date|year|month|date}} template
  date: (tmpl, parse = parseTextArguments) => {
    let payload = null;
    let order = ["year", "month", "date", "hour", "minute", "second", "timezone"];
    let obj = parse(tmpl, order);
    if (obj.day !== void 0) {
      obj.date = obj.day;
      delete obj.day;
    }
    let data = ymd([obj.year, obj.month, obj.date]);
    obj.text = fmt(data, obj);
    if (obj.timezone) {
      if (obj.timezone === "Z") {
        obj.timezone = "UTC";
      }
      obj.text += ` (${obj.timezone})`;
    }
    if (obj.hour && obj.minute) {
      if (obj.second) {
        obj.text = `${obj.hour}:${obj.minute}:${obj.second}, ` + obj.text;
      } else {
        obj.text = `${obj.hour}:${obj.minute}, ` + obj.text;
      }
    }
    if (obj.text) {
      payload = template$1(obj);
    }
    return { data: payload, replacement: obj.text };
  },
  //support parsing of 'February 10, 1992'
  natural_date: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text"]);
    let str = obj.text || "";
    const date = parseDate(str) || {};
    const payload = template$1(date);
    return { data: payload, replacement: str.trim() };
  },
  //just grab the first value, and assume it's a year
  one_year: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["year"]);
    let year = Number(obj.year);
    const payload = template$1({ year });
    return { data: payload, replacement: String(year) };
  },
  //assume 'y|m|d' | 'y|m|d' // {{BirthDeathAge|B|1976|6|6|1990|8|8}}
  two_dates: (tmpl, parse = parseTextArguments) => {
    let order = ["b", "birth_year", "birth_month", "birth_date", "death_year", "death_month", "death_date"];
    let obj = parse(tmpl, order);
    if (obj.b && obj.b.toLowerCase() === "b") {
      let date2 = ymd([obj.birth_year, obj.birth_month, obj.birth_date]);
      return { data: template$1(date2), replacement: toText$1(date2) };
    }
    let date = ymd([obj.death_year, obj.death_month, obj.death_date]);
    return { data: template$1(date), replacement: toText$1(date) };
  },
  age: (tmpl) => {
    let d = getBoth(tmpl);
    let diff = delta(d.from, d.to);
    return { data: null, replacement: diff.years || 0 };
  },
  "diff-y": (tmpl) => {
    let d = getBoth(tmpl);
    let diff = delta(d.from, d.to);
    if (diff.years === 1) {
      return { data: null, replacement: diff.years + " year" };
    }
    return { data: null, replacement: (diff.years || 0) + " years" };
  },
  "diff-ym": (tmpl) => {
    let d = getBoth(tmpl);
    let diff = delta(d.from, d.to);
    let arr = [];
    if (diff.years === 1) {
      arr.push(diff.years + " year");
    } else if (diff.years && diff.years !== 0) {
      arr.push(diff.years + " years");
    }
    if (diff.months === 1) {
      arr.push("1 month");
    } else if (diff.months && diff.months !== 0) {
      arr.push(diff.months + " months");
    }
    return { data: null, replacement: arr.join(", ") };
  },
  "diff-ymd": (tmpl) => {
    let d = getBoth(tmpl);
    let diff = delta(d.from, d.to);
    let arr = [];
    if (diff.years === 1) {
      arr.push(diff.years + " year");
    } else if (diff.years && diff.years !== 0) {
      arr.push(diff.years + " years");
    }
    if (diff.months === 1) {
      arr.push("1 month");
    } else if (diff.months && diff.months !== 0) {
      arr.push(diff.months + " months");
    }
    if (diff.days === 1) {
      arr.push("1 day");
    } else if (diff.days && diff.days !== 0) {
      arr.push(diff.days + " days");
    }
    return { data: null, replacement: arr.join(", ") };
  },
  "diff-yd": (tmpl) => {
    let d = getBoth(tmpl);
    let diff = delta(d.from, d.to);
    let arr = [];
    if (diff.years) {
      arr.push(unit(diff.years, "year"));
    }
    if (diff.yearDays) {
      arr.push(unit(diff.yearDays, "day"));
    }
    return { data: null, replacement: arr.join(", ") };
  },
  "diff-d": (tmpl) => {
    let d = getBoth(tmpl);
    let diff = delta(d.from, d.to);
    return { data: null, replacement: unit(diff.totalDays, "day") };
  }
};

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];
var dates = {
  monthname: (tmpl, parse = parseTextArguments) => {
    const obj = parse(tmpl, ["month"]);
    return { data: null, replacement: months[Number(obj.month) - 1] || "" };
  },
  currentday: () => {
    let d = /* @__PURE__ */ new Date();
    return { data: null, replacement: String(d.getDate()) };
  },
  currentdayname: () => {
    let d = /* @__PURE__ */ new Date();
    return { data: null, replacement: days[d.getDay()] };
  },
  currentmonth: () => {
    let d = /* @__PURE__ */ new Date();
    return { data: null, replacement: months[d.getMonth()] };
  },
  currentyear: () => {
    let d = /* @__PURE__ */ new Date();
    return { data: null, replacement: String(d.getFullYear()) };
  },
  lastyear: () => {
    return { data: null, replacement: String((/* @__PURE__ */ new Date()).getFullYear() - 1) };
  },
  nextyear: () => {
    return { data: null, replacement: String((/* @__PURE__ */ new Date()).getFullYear() + 1) };
  },
  monthyear: () => {
    let d = /* @__PURE__ */ new Date();
    return { data: null, replacement: months[d.getMonth()] + " " + d.getFullYear() };
  },
  "monthyear-1": () => {
    let d = /* @__PURE__ */ new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    return { data: null, replacement: months[d.getMonth()] + " " + d.getFullYear() };
  },
  "monthyear+1": () => {
    let d = /* @__PURE__ */ new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + 1);
    return { data: null, replacement: months[d.getMonth()] + " " + d.getFullYear() };
  },
  year: (tmpl, parse = parseTextArguments) => {
    const year = parseDate(parse(tmpl, ["date"]).date || "")?.year;
    return { data: null, replacement: year ? String(year) : "" };
  },
  "time ago": (tmpl, parse = parseTextArguments) => {
    let time = parse(tmpl, ["date", "fmt"]).date;
    return { data: null, replacement: timeSince(time) };
  },
  //https://en.wikipedia.org/wiki/Template:Birth_date_and_age
  // {{birth date and age|2001|5|3}} → May 3, 2001 (age 25)
  // {{death date and age|2020|5|3|2001|5|3}} → May 3, 2020 (aged 19)
  "birth date and age": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["year", "month", "date", "birth_year", "birth_month", "birth_date"]);
    if (obj.year && /[a-z]/i.test(obj.year)) {
      return parsers.natural_date(tmpl, parse);
    }
    const payload = obj;
    let date = ymd([obj.year, obj.month, obj.date]);
    let str = fmt(date, payload);
    const isDeath = /^death/.test(obj.template || "");
    let from = isDeath ? ymd([obj.birth_year, obj.birth_month, obj.birth_date]) : date;
    let to = date;
    if (!isDeath) {
      let now = /* @__PURE__ */ new Date();
      to = ymd([now.getFullYear(), now.getMonth() + 1, now.getDate()]);
    }
    if (from.year && to.year && date.month) {
      let age = delta(from, to).years || 0;
      str += isDeath ? ` (aged ${age})` : ` (age ${age})`;
    }
    return { data: payload, replacement: str };
  },
  // https://en.wikipedia.org/wiki/Template:Years_ago - {{years ago|1990}} → 36
  "years ago": (tmpl, parse = parseTextArguments) => {
    const obj = parse(tmpl, ["year"]);
    const years = (/* @__PURE__ */ new Date()).getFullYear() - parseInt(obj.year, 10);
    return { data: null, replacement: isNaN(years) ? "" : String(years) };
  },
  // https://en.wikipedia.org/wiki/Template:Years_or_months_ago - {{years or months ago|1990|5}} → 36 years ago
  "years or months ago": (tmpl, parse = parseTextArguments) => {
    const obj = parse(tmpl, ["year", "month", "year2", "month2"]);
    const now = /* @__PURE__ */ new Date();
    const toMonths = (y, m) => Number(y || now.getFullYear()) * 12 + Number(m || now.getMonth() + 1);
    const diff = toMonths(obj.year2, obj.month2) - toMonths(obj.year, obj.month);
    if (isNaN(diff)) {
      return { data: null, replacement: "" };
    }
    const inMonths = obj.month && Math.abs(diff) < 12;
    const n = inMonths ? Math.abs(diff) : Math.floor(Math.abs(diff) / 12);
    const unit = inMonths ? "month" : "year";
    if (diff < 0) {
      return { data: null, replacement: `${n} ${unit}${n === 1 ? "'s" : "s'"} time` };
    }
    return { data: null, replacement: `${n} ${unit}${n === 1 ? "" : "s"} ago` };
  },
  "birth year and age": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["birth_year", "birth_month"]);
    if (obj.death_year && /[a-z]/i.test(obj.death_year)) {
      return parsers.natural_date(tmpl, parse);
    }
    const payload = obj;
    const now = /* @__PURE__ */ new Date();
    let age = now.getFullYear() - parseInt(obj.birth_year, 10);
    let range = obj.birth_month ? "" : `${age - 1}\u2013`;
    if (Number(obj.birth_month) > now.getMonth() + 1) {
      age -= 1;
    }
    obj = ymd([obj.birth_year, obj.birth_month]);
    let str = toText$1(obj);
    if (age) {
      str += ` (age ${range}${age})`;
    }
    return { data: payload, replacement: str };
  },
  "death year and age": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["death_year", "birth_year", "death_month"]);
    if (obj.death_year && /[a-z]/i.test(obj.death_year)) {
      return parsers.natural_date(tmpl, parse);
    }
    const payload = obj;
    obj = ymd([obj.death_year, obj.death_month]);
    return { data: payload, replacement: toText$1(obj) };
  },
  //https://en.wikipedia.org/wiki/Template:Birth_date_and_age2
  "birth date and age2": (tmpl, parse = parseTextArguments) => {
    let order = ["at_year", "at_month", "at_date", "birth_year", "birth_month", "birth_date"];
    let obj = parse(tmpl, order);
    const payload = obj;
    obj = ymd([obj.birth_year, obj.birth_month, obj.birth_date]);
    return { data: payload, replacement: fmt(obj, payload) };
  },
  //https://en.wikipedia.org/wiki/Template:Birth_based_on_age_as_of_date
  "birth based on age as of date": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["age", "year", "month", "date"]);
    let age = parseInt(obj.age, 10);
    let year = parseInt(obj.year, 10);
    let born = year - age;
    if (born && age) {
      return { data: obj, replacement: `${born} (age ${obj.age})` };
    }
    return { data: obj, replacement: `(age ${obj.age})` };
  },
  //https://en.wikipedia.org/wiki/Template:Death_date_and_given_age
  "death date and given age": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["year", "month", "date", "age"]);
    const payload = obj;
    obj = ymd([obj.year, obj.month, obj.date]);
    let str = fmt(obj, payload);
    if (payload.age) {
      str += ` (aged ${payload.age})`;
    }
    return { data: payload, replacement: str };
  },
  // https://en.wikipedia.org/wiki/Template:Film_date - up to five {year|month|day|location} groups, one per line
  "film date": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let arr = obj.list || [];
    let releases = [];
    for (let i = 0; i < arr.length && releases.length < 5; i += 4) {
      let date = ymd(arr.slice(i, i + 3));
      if (date.year) {
        releases.push({ ...date, location: arr[i + 3] || "" });
      }
    }
    let lines = releases.map((r) => r.location ? `${fmt(r, obj)} (${r.location})` : fmt(r, obj));
    return { data: { ...releases[0], releases }, replacement: lines.join("\n") };
  },
  // https://en.wikipedia.org/wiki/Template:Start_and_end_dates - {{start and end dates|2010|7|16|2011|1|2}} → July 16, 2010 – January 2, 2011
  "start and end dates": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["year", "month", "date", "year2", "month2", "date2"]);
    let from = ymd([obj.year, obj.month, obj.date]);
    let to = ymd([obj.year2, obj.month2, obj.date2]);
    let str = fmt(from, obj);
    if (obj.year2 === "present") {
      str += " \u2013 present";
    } else if (from.year === to.year && from.month === to.month && from.date && to.date) {
      str = isYes(obj.df) ? `${from.date}\u2013${fmt(to, obj)}` : `${months[from.month - 1]} ${from.date}\u2013${to.date}, ${to.year}`;
    } else if (from.year === to.year && from.date && to.date) {
      str = isYes(obj.df) ? `${from.date} ${months[from.month - 1]} \u2013 ${fmt(to, obj)}` : `${months[from.month - 1]} ${from.date} \u2013 ${fmt(to, obj)}`;
    } else if (to.year) {
      str += ` \u2013 ${fmt(to, obj)}`;
    }
    return { data: { from, to }, replacement: str };
  },
  //sortable dates - https://en.wikipedia.org/wiki/Template:Date_table_sorting
  dts: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["year", "month", "date", "bc"]);
    if (obj.year && !obj.month && /[a-z-]/i.test(obj.year) && !/^-\d+$/.test(obj.year)) {
      let date = parseDate(obj.year);
      if (date) {
        obj = { ...obj, ...date, df: /^\d{1,2} [a-z]/i.test(obj.year) ? "y" : obj.df };
      }
    }
    if (/^d/i.test(obj.format || "")) {
      obj.df = "y";
    }
    if (obj.year && obj.month) {
      let date = ymd([obj.year, obj.month, obj.date]);
      let str = fmt(date, obj);
      if (/^[a-z]{3}$/i.test(obj.month) && obj.date) {
        str = [obj.month, obj.date, obj.year].join(" ");
      }
      if (str) {
        return { data: null, replacement: str };
      }
    }
    if (obj.year) {
      let year = String(obj.year).trim();
      if (/^-\d+$/.test(year)) {
        year = year.replace(/^-/, "") + " BC";
      }
      return { data: null, replacement: year };
    }
    if (obj.month) {
      let date = ymd([0, obj.month, obj.date]);
      let name = months[date.month - 1];
      if (name) {
        let day = date.date ? String(date.date) : "";
        let str = isYes(obj.df) ? `${day} ${name}` : `${name} ${day}`;
        return { data: null, replacement: str.trim() };
      }
    }
    return { data: null, replacement: "" };
  },
  //we can't do timezones, so fake this one a little bit
  //https://en.wikipedia.org/wiki/Template:Time
  time: () => {
    let d = /* @__PURE__ */ new Date();
    let obj = ymd([d.getFullYear(), d.getMonth() + 1, d.getDate()]);
    return { data: null, replacement: toText$1(obj) };
  },
  // https://en.wikipedia.org/wiki/Template:MILLENNIUM
  millennium: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["year"]);
    let year = parseInt(obj.year, 10);
    year = year > 0 ? Math.ceil(year / 1e3) : Math.floor(year / 1e3);
    const era = year < 0 ? " BC" : "";
    const ordinal = toOrdinal(Math.abs(year));
    if (obj.abbr && obj.abbr === "y") {
      return { data: null, replacement: `${ordinal}${era}` };
    }
    return { data: null, replacement: `${ordinal} millennium${era}` };
  },
  // https://en.wikipedia.org/wiki/Template:Date
  date: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["date", "format"]);
    let str = (obj.date || "").trim();
    let format = (obj.format || "dmy").trim().toLowerCase();
    let m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m || format === "iso" || format === "none") {
      return { data: null, replacement: str };
    }
    let date = { year: Number(m[1]), month: Number(m[2]), date: Number(m[3]) };
    if (format === "y") {
      return { data: null, replacement: String(date.year) };
    }
    if (format === "mdy") {
      return { data: null, replacement: toText$1(date) };
    }
    return { data: null, replacement: toTextBritish(date) };
  },
  //date/age/time templates
  start: parsers.date,
  // https://en.wikipedia.org/wiki/Template:Start_date_and_age - {{start date and age|1929|5|16}} → May 16, 1929; 97 years ago
  "start date and age": (tmpl, parse = parseTextArguments) => {
    let res = parsers.date(tmpl, parse);
    let since = timeSince(res.replacement);
    return { data: res.data, replacement: since ? `${res.replacement}; ${since}` : res.replacement };
  },
  "start-date": parsers.natural_date,
  birthdeathage: parsers.two_dates,
  age: parsers.age,
  "age nts": parsers.age,
  "age in years": parsers["diff-y"],
  "age in years and months": parsers["diff-ym"],
  "age in years, months and days": parsers["diff-ymd"],
  "age in years and days": parsers["diff-yd"],
  "age in days": parsers["diff-d"],
  // 'birth date and age2': date,
  // 'age in years, months, weeks and days': true,
  // 'age as of date': true,
  // https://en.wikipedia.org/wiki/Template:As_of
  "as of": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["year", "month", "date"]);
    if (obj.alt) {
      return { data: null, replacement: obj.alt };
    }
    let out = "As of ";
    if (obj.since) {
      out = "Since ";
    }
    if (obj.lc) {
      out = out.toLowerCase();
    }
    if (obj.bare) {
      out = "";
    }
    if (obj.pre) {
      out += obj.pre + " ";
    }
    let format = toTextBritish;
    if (obj.df == "US") {
      format = toText$1;
    }
    let dateObj = ymd([obj.year, obj.month, obj.date]);
    out += format(dateObj);
    if (obj.post) {
      out += obj.post;
    }
    return { data: null, replacement: out };
  }
};

function parseDMS(arr) {
  let hemisphere = arr.pop();
  let degrees = Number(arr[0] || 0);
  let minutes = Number(arr[1] || 0);
  let seconds = Number(arr[2] || 0);
  if (typeof hemisphere !== "string" || isNaN(degrees)) {
    return null;
  }
  let sign = 1;
  if (/[SW]/i.test(hemisphere)) {
    sign = -1;
  }
  return sign * (degrees + minutes / 60 + seconds / 3600);
}
const parseNamedDMS = (value, directions, limit) => {
  if (typeof value !== "string") {
    return null;
  }
  let parts = value.split("/").map((part) => part.trim());
  let hemisphere = parts.at(-1).toLowerCase();
  if (parts.length < 2 || parts.length > 4 || !directions.includes(hemisphere) || hemisphere.length !== 1) {
    return null;
  }
  let numbers = parts.slice(0, -1).map(Number);
  if (!parts[0] || !numbers.every(Number.isFinite) || numbers.some((num) => num < 0)) {
    return null;
  }
  if (numbers.slice(1).some((num) => num >= 60)) {
    return null;
  }
  let result = parseDMS([...numbers, hemisphere]);
  return Math.abs(result) <= limit ? result : null;
};
const round = function(num) {
  if (typeof num !== "number") {
    return num;
  }
  let places = 1e5;
  return Math.round(num * places) / places;
};
const negative = {
  s: true,
  w: true
};
const findLatLng = function(arr) {
  const types = arr.map((s) => typeof s).join("|");
  if (arr.length === 2 && types === "number|number") {
    return {
      lat: arr[0],
      lon: arr[1]
    };
  }
  if (arr.length === 4 && types === "number|string|number|string") {
    if (negative[arr[1].toLowerCase()]) {
      arr[0] *= -1;
    }
    if (arr[3].toLowerCase() === "w") {
      arr[2] *= -1;
    }
    return {
      lat: arr[0],
      lon: arr[2]
    };
  }
  if (arr.length === 6) {
    return {
      lat: parseDMS(arr.slice(0, 3)),
      lon: parseDMS(arr.slice(3))
    };
  }
  if (arr.length === 8) {
    return {
      lat: parseDMS(arr.slice(0, 4)),
      lon: parseDMS(arr.slice(4))
    };
  }
  return {};
};
const parseParams = function(obj) {
  obj.list ||= [];
  obj.list = obj.list.map((str) => {
    let num = Number(str);
    if (!isNaN(num)) {
      return num;
    }
    let split = str.split(/:/);
    if (split.length > 1) {
      obj.props ||= {};
      obj.props[split[0]] = split.slice(1).join(":");
      return null;
    }
    return str;
  });
  obj.list = obj.list.filter((s) => s !== null);
  return obj;
};
const parseCoor = function(tmpl, parse = parseTextArguments) {
  let obj = parse(tmpl);
  obj = parseParams(obj);
  let tmp = findLatLng(obj.list);
  if (obj.list.length === 0 && (obj.ns !== void 0 || obj.ew !== void 0)) {
    tmp = {
      lat: parseNamedDMS(obj.ns, "ns", 90),
      lon: parseNamedDMS(obj.ew, "ew", 180)
    };
  }
  if (typeof tmp.lat === "number" && !isNaN(tmp.lat)) {
    obj.lat = round(tmp.lat);
  }
  if (typeof tmp.lon === "number" && !isNaN(tmp.lon)) {
    obj.lon = round(tmp.lon);
  }
  obj.template = "coord";
  delete obj.list;
  return obj;
};

const toText = function(obj) {
  if (typeof obj.lat !== "number" || typeof obj.lon !== "number") {
    return "";
  }
  let ns = obj.lat < 0 ? "S" : "N";
  let ew = obj.lon < 0 ? "W" : "E";
  return `${Math.abs(obj.lat)}\xB0${ns} ${Math.abs(obj.lon)}\xB0${ew}`;
};
const dmsText = function(tmpl, parser) {
  let list = (parser(tmpl).list || []).map((s) => String(s).trim());
  let ns = list.findIndex((s) => /^[NS]$/i.test(s));
  let ew = list.findIndex((s, i) => i > ns && /^[EW]$/i.test(s));
  if (ns < 2 || ew < ns + 3 || ew - ns !== ns + 1) {
    return null;
  }
  const fmt = (parts, hemi) => {
    let [d, m, sec] = parts;
    let str = `${d}\xB0`;
    if (m !== void 0) {
      str += `${m}\u2032`;
    }
    if (sec !== void 0) {
      str += `${sec}\u2033`;
    }
    return str + hemi.toUpperCase();
  };
  return `${fmt(list.slice(0, ns), list[ns])} ${fmt(list.slice(ns + 1, ew), list[ew])}`;
};
const templates$4 = {
  coord: (tmpl, parser) => {
    let obj = parseCoor(tmpl, parser);
    if (!obj.display || obj.display.indexOf("inline") !== -1) {
      return { data: obj, replacement: dmsText(tmpl, parser) || toText(obj) };
    }
    return { data: obj, replacement: "" };
  }
};

const params = {
  "author1-last": "author",
  "author-last": "author",
  "author-last1": "author",
  "surname": "author",
  "surname1": "author",
  "subject": "author",
  "subject1": "author",
  "given": "first",
  "given1": "first",
  "author-first": "first",
  "author-first1": "first",
  "author1-first": "first",
  "air-date": "date",
  "airdate": "date",
  "encyclopedia": "website",
  "encyclopaedia": "website",
  "dictionary": "website",
  "mailinglist": "website",
  "periodical": "website",
  "distributor": "publisher",
  "institution": "publisher",
  "newsgroup": "publisher",
  "editor-last": "editor",
  "editor-surname": "editor",
  "editor-last1": "editor",
  "editor-surname1": "editor",
  "editor1": "editor",
  "editor1-last": "editor",
  "editor1-surname": "editor",
  "editors": "editor",
  "place": "location",
  "p": "page",
  "pp": "pages",
  "in": "language",
  "lang": "language",
  "trans_title": "trans-title",
  "contribution": "chapter",
  "entry": "chapter",
  "article": "chapter",
  "section": "chapter",
  "quotation": "quote",
  "accessdate": "access-date",
  "archiveurl": "archive-url",
  "archivedate": "archive-date",
  "number": "issue",
  "people": "authors",
  "host": "authors",
  "credits": "authors"
};
const normalizeCite = (obj) => {
  if (!obj) {
    return obj;
  }
  Object.keys(params).forEach((from) => {
    if (obj[from] !== void 0 && obj[params[from]] === void 0) {
      obj[params[from]] = obj[from];
      delete obj[from];
    }
  });
  return obj;
};

const generic = function(tmpl, _parser = parseTextArguments) {
  let obj = _parser(tmpl);
  return { data: obj, replacement: "" };
};
const cite = function(tmpl, _parser = parseTextArguments) {
  let obj = normalizeCite(_parser(tmpl));
  return { data: obj, replacement: "" };
};
const misc = {
  persondata: generic,
  citation: cite,
  "cite book": cite,
  "cite journal": cite,
  "cite web": cite,
  "election box candidate": generic,
  "election box begin": generic
};

const codes = {
  adx: "adx",
  //https://en.wikipedia.org/wiki/Template:Abu_Dhabi_Securities_Exchange
  aim: "aim",
  //https://en.wikipedia.org/wiki/Template:Alternative_Investment_Market
  amex: "amex",
  //https://en.wikipedia.org/wiki/Template:NYSE_American
  asx: "asx",
  //https://en.wikipedia.org/wiki/Template:Australian_Securities_Exchange
  athex: "athex",
  //https://en.wikipedia.org/wiki/Template:Athens_Exchange
  b3: "b3",
  //https://en.wikipedia.org/wiki/Template:BM%26F_Bovespa (redirects to B3 (stock exchange))
  "B3 (stock exchange)": "B3 (stock exchange)",
  //https://en.wikipedia.org/wiki/Template:B3_(stock_exchange)
  barbadosse: "barbadosse",
  //https://en.wikipedia.org/wiki/Template:Barbados_Stock_Exchange
  bbv: "bbv",
  //https://en.wikipedia.org/wiki/Template:La_Paz_Stock_Exchange
  bcba: "bcba",
  //https://en.wikipedia.org/wiki/Template:Buenos_Aires_Stock_Exchange
  bcs: "bcs",
  //https://en.wikipedia.org/wiki/Template:Santiago_Stock_Exchange
  bhse: "bhse",
  //https://en.wikipedia.org/wiki/Template:Bahrain_Bourse
  bist: "bist",
  //https://en.wikipedia.org/wiki/Template:Borsa_Istanbul
  bit: "bit",
  //https://en.wikipedia.org/wiki/Template:Borsa_Italiana
  "bm&f bovespa": "b3",
  //https://en.wikipedia.org/wiki/Template:BM%26F_Bovespa
  "bm&f": "b3",
  //https://en.wikipedia.org/wiki/Template:BM%26F_Bovespa
  bmad: "bmad",
  //https://en.wikipedia.org/wiki/Template:Bolsa_de_Madrid
  bmv: "bmv",
  //https://en.wikipedia.org/wiki/Template:Mexican_Stock_Exchange
  "bombay stock exchange": "bombay stock exchange",
  //https://en.wikipedia.org/wiki/Template:Bombay_Stock_Exchange
  "botswana stock exchange": "botswana stock exchange",
  //https://en.wikipedia.org/wiki/Template:BM%26F_Bovespa
  bpse: "bpse",
  //https://en.wikipedia.org/wiki/Template:Budapest_Stock_Exchange
  bse: "bse",
  //https://en.wikipedia.org/wiki/Template:Bombay_Stock_Exchange
  bsx: "bsx",
  //https://en.wikipedia.org/wiki/Template:Bermuda_Stock_Exchange
  bvb: "bvb",
  //https://en.wikipedia.org/wiki/Template:Bucharest_Stock_Exchange
  bvc: "bvc",
  //https://en.wikipedia.org/wiki/Template:Colombian_Securities_Exchange
  bvl: "bvl",
  //https://en.wikipedia.org/wiki/Template:Lima_Stock_Exchange
  bvpasa: "bvpasa",
  //https://en.wikipedia.org/wiki/Template:BVPASA
  bwse: "bwse",
  //https://en.wikipedia.org/wiki/Template:Botswana_Stock_Exchange
  "canadian securities exchange": "canadian securities exchange",
  //https://en.wikipedia.org/wiki/Template:Canadian_Securities_Exchange
  cse: "cse",
  //https://en.wikipedia.org/wiki/Template:Chittagong_Stock_Exchange
  darse: "darse",
  //https://en.wikipedia.org/wiki/Template:Dar_es_Salaam_Stock_Exchange
  dfm: "dfm",
  //https://en.wikipedia.org/wiki/Template:Dubai_Financial_Market
  dse: "dse",
  //https://en.wikipedia.org/wiki/Template:Dhaka_Stock_Exchange
  euronext: "euronext",
  //https://en.wikipedia.org/wiki/Template:Euronext
  euronextparis: "euronextparis",
  //https://en.wikipedia.org/wiki/Template:EuronextParis
  fse: "fse",
  //https://en.wikipedia.org/wiki/Template:Fukuoka_Stock_Exchange
  fwb: "fwb",
  //https://en.wikipedia.org/wiki/Template:Frankfurt_Stock_Exchange
  gse: "gse",
  //https://en.wikipedia.org/wiki/Template:Ghana_Stock_Exchange
  gtsm: "gtsm",
  //https://en.wikipedia.org/wiki/Template:Gre_Tai_Securities_Market
  idx: "idx",
  //https://en.wikipedia.org/wiki/Template:Indonesia_Stock_Exchange
  ise: "ise",
  //https://en.wikipedia.org/wiki/Template:Irish_Stock_Exchange
  iseq: "iseq",
  //https://en.wikipedia.org/wiki/Template:Irish_Stock_Exchange
  isin: "isin",
  //https://en.wikipedia.org/wiki/Template:ISIN
  jasdaq: "jasdaq",
  //https://en.wikipedia.org/wiki/Template:JASDAQ
  jse: "jse",
  //https://en.wikipedia.org/wiki/Template:Johannesburg_Stock_Exchange
  kase: "kase",
  //https://en.wikipedia.org/wiki/Template:Kazakhstan_Stock_Exchange
  kn: "kn",
  //https://en.wikipedia.org/wiki/Template:Nairobi_Securities_Exchange
  krx: "krx",
  //https://en.wikipedia.org/wiki/Template:Korea_Exchange
  lse: "lse",
  //https://en.wikipedia.org/wiki/Template:London_Stock_Exchange
  luxse: "luxse",
  //https://en.wikipedia.org/wiki/Template:Luxembourg_Stock_Exchange
  "malta stock exchange": "malta stock exchange",
  //https://en.wikipedia.org/wiki/Template:Malta_Stock_Exchange
  mai: "mai",
  //https://en.wikipedia.org/wiki/Template:Market_for_Alternative_Investment
  mcx: "mcx",
  //https://en.wikipedia.org/wiki/Template:Moscow_Exchange
  mutf: "mutf",
  //https://en.wikipedia.org/wiki/Template:Mutual_fund
  myx: "myx",
  //https://en.wikipedia.org/wiki/Template:Bursa_Malaysia
  nag: "nag",
  //https://en.wikipedia.org/wiki/Template:Nagoya_Stock_Exchange
  "nasdaq dubai": "nasdaq dubai",
  //https://en.wikipedia.org/wiki/Template:NASDAQ_Dubai
  nasdaq: "nasdaq",
  //https://en.wikipedia.org/wiki/Template:NASDAQ
  neeq: "neeq",
  //https://en.wikipedia.org/wiki/Template:NEEQ
  nepse: "nepse",
  //https://en.wikipedia.org/wiki/Template:Nepal_Stock_Exchange
  nex: "nex",
  //https://en.wikipedia.org/wiki/Template:TSXV_NEX
  nse: "nse",
  //https://en.wikipedia.org/wiki/Template:National_Stock_Exchange_of_India
  newconnect: "newconnect",
  //https://en.wikipedia.org/wiki/Template:NewConnect
  "nyse arca": "nyse arca",
  //https://en.wikipedia.org/wiki/Template:NYSE_Arca
  nyse: "nyse",
  //https://en.wikipedia.org/wiki/Template:New_York_Stock_Exchange
  nzx: "nzx",
  //https://en.wikipedia.org/wiki/Template:New_Zealand_Exchange
  "omx baltic": "omx baltic",
  //https://en.wikipedia.org/wiki/Template:OMX_Baltic
  omx: "omx",
  //https://en.wikipedia.org/wiki/Template:OMX
  ose: "ose",
  //https://en.wikipedia.org/wiki/Template:Oslo_Stock_Exchange
  "otc expert": "otc expert",
  //https://en.wikipedia.org/wiki/Template:OTC_Expert
  "otc grey": "otc grey",
  //https://en.wikipedia.org/wiki/template:grey_market
  "otc pink": "otc pink",
  //https://en.wikipedia.org/wiki/Template:OTC_Pink
  otcqb: "otcqb",
  //https://en.wikipedia.org/wiki/Template:OTCQB
  otcqx: "otcqx",
  //https://en.wikipedia.org/wiki/Template:OTCQX
  "pfts ukraine stock exchange": "pfts ukraine stock exchange",
  //https://en.wikipedia.org/wiki/Template:PFTS_Ukraine_Stock_Exchange
  "philippine stock exchange": "philippine stock exchange",
  //https://en.wikipedia.org/wiki/Template:Philippine_Stock_Exchange
  prse: "prse",
  //https://en.wikipedia.org/wiki/Template:Prague_Stock_Exchange
  psx: "psx",
  //https://en.wikipedia.org/wiki/Template:Pakistan_Stock_Exchange
  karse: "karse",
  //https://en.wikipedia.org/w/index.php?title=Template:Karse&redirect=no (redirects to psx)
  qe: "qe",
  //https://en.wikipedia.org/wiki/Template:Qatar_Stock_Exchange
  "saudi stock exchange": "saudi stock exchange",
  //https://en.wikipedia.org/wiki/Template:Saudi_Stock_Exchange
  sehk: "sehk",
  //https://en.wikipedia.org/wiki/Template:Hong_Kong_Stock_Exchange
  "Stock Exchange of Thailand": "Stock Exchange of Thailand",
  //https://en.wikipedia.org/wiki/Template:Stock_Exchange_of_Thailand (alternative for SET)
  set: "set",
  //https://en.wikipedia.org/wiki/Template:Stock_Exchange_of_Thailand
  sgx: "sgx",
  //https://en.wikipedia.org/wiki/Template:Singapore_Exchange
  sse: "sse",
  //https://en.wikipedia.org/wiki/Template:Shanghai_Stock_Exchange
  swx: "swx",
  //https://en.wikipedia.org/wiki/Template:SIX_Swiss_Exchange
  szse: "szse",
  //https://en.wikipedia.org/wiki/Template:Shenzhen_Stock_Exchange
  tase: "tase",
  //https://en.wikipedia.org/wiki/Template:Tel_Aviv_Stock_Exchange
  "tsx-v": "tsx-v",
  //https://en.wikipedia.org/wiki/Template:TSX_Venture_Exchange
  tsx: "tsx",
  //https://en.wikipedia.org/wiki/Template:Toronto_Stock_Exchange
  tsxv: "tsxv",
  //https://en.wikipedia.org/wiki/Template:TSX_Venture_Exchange
  ttse: "ttse",
  //https://en.wikipedia.org/wiki/Template:Trinidad_and_Tobago_Stock_Exchange
  twse: "twse",
  //https://en.wikipedia.org/wiki/Template:Taiwan_Stock_Exchange
  tyo: "tyo",
  //https://en.wikipedia.org/wiki/Template:Tokyo_Stock_Exchange
  wbag: "wbag",
  //https://en.wikipedia.org/wiki/Template:Wiener_B%C3%B6rse
  wse: "wse",
  //https://en.wikipedia.org/wiki/Template:Warsaw_Stock_Exchange
  "zagreb stock exchange": "zagreb stock exchange",
  //https://en.wikipedia.org/wiki/Template:Zagreb_Stock_Exchange
  "zimbabwe stock exchange": "zimbabwe stock exchange",
  //https://en.wikipedia.org/wiki/Template:Zimbabwe_Stock_Exchange
  zse: "zse"
  //https://en.wikipedia.org/wiki/Template:Zagreb_Stock_Exchange
};
const parseStockExchange = (tmpl, parse = parseTextArguments) => {
  let o = parse(tmpl, ["ticketnumber", "code"]);
  let code = o.template || "";
  if (code === "") {
    code = o.code;
  }
  code = (code || "").toLowerCase();
  let str = codes[code] || "";
  if (o.ticketnumber) {
    str = `${str}: ${o.ticketnumber}`;
  }
  if (o.code && !codes[o.code.toLowerCase()]) {
    str += " " + o.code;
  }
  return { data: o, replacement: str };
};
const exchanges = {};
Object.keys(codes).forEach((k) => {
  exchanges[k] = parseStockExchange;
});

const enc = (str = "") => encodeURIComponent(str).replace(/%2F/g, "/").replace(/%3A/g, ":");
const first$1 = (str = "") => str.charAt(0).toLowerCase();
const displayUrl = (url = "") => url.replace(/^[a-z]+:\/\//i, "").replace(/\/$/, "");
const withScheme = (url = "") => /^[a-z]+:\/\//i.test(url) ? url : `https://${url}`;
const underscore = (str = "") => enc(str.replace(/ /g, "_"));
const idTitle = ["id", "title", "description", "section"];
const idName = ["id", "name"];
const idLabel = (prefix) => (d) => `${prefix}${d.id}`;
const worksBy = (d, title) => {
  const name = d.name || d.cname || d.dname || d.title || title;
  return name ? `Works by ${name}` : "";
};
const entries = {
  // --- identifiers ---
  doi: { order: ["id"], url: (d) => `https://doi.org/${enc(d.id)}`, label: idLabel("doi:") },
  issn: { order: ["id"], url: (d) => `https://www.worldcat.org/issn/${enc(d.id)}`, label: idLabel("ISSN ") },
  oclc: { order: ["id"], url: (d) => `https://www.worldcat.org/oclc/${enc(d.id)}`, label: idLabel("OCLC ") },
  pmid: { order: ["id"], url: (d) => `https://pubmed.ncbi.nlm.nih.gov/${enc(d.id)}`, label: idLabel("PMID ") },
  pmc: { order: ["id"], url: (d) => `https://www.ncbi.nlm.nih.gov/pmc/articles/PMC${enc(d.id)}`, label: idLabel("PMC ") },
  arxiv: { order: ["id"], url: (d) => `https://arxiv.org/abs/${enc(d.id)}`, label: idLabel("arXiv:") },
  bibcode: { order: ["id"], url: (d) => `https://ui.adsabs.harvard.edu/abs/${enc(d.id)}`, label: idLabel("Bibcode:") },
  jstor: { order: ["id"], url: (d) => `https://www.jstor.org/stable/${enc(d.id)}`, label: idLabel("JSTOR ") },
  lccn: { order: ["id"], url: (d) => `https://lccn.loc.gov/${enc(d.id)}`, label: idLabel("LCCN ") },
  mr: { order: ["id"], url: (d) => `https://mathscinet.ams.org/mathscinet-getitem?mr=${enc(d.id)}`, label: idLabel("MR ") },
  zbl: { order: ["id"], url: (d) => `https://zbmath.org/?format=complete&q=an:${enc(d.id)}`, label: idLabel("Zbl ") },
  hdl: { order: ["id"], url: (d) => `https://hdl.handle.net/${enc(d.id)}`, label: idLabel("hdl:") },
  ssrn: { order: ["id"], url: (d) => `https://ssrn.com/abstract=${enc(d.id)}`, label: idLabel("SSRN ") },
  s2cid: { order: ["id"], url: (d) => `https://api.semanticscholar.org/CorpusID:${enc(d.id)}`, label: idLabel("S2CID ") },
  asin: { order: ["id"], url: (d) => `https://www.amazon.com/dp/${enc(d.id)}`, label: idLabel("ASIN ") },
  ol: { order: ["id"], url: (d) => `https://openlibrary.org/books/OL${enc(d.id)}`, label: idLabel("OL ") },
  rfc: { order: ["id"], url: (d) => `https://www.rfc-editor.org/rfc/rfc${enc(d.id)}`, label: idLabel("RFC ") },
  "us patent": {
    order: ["id"],
    url: (d) => `https://patents.google.com/patent/US${enc((d.id || "").replace(/,/g, ""))}`,
    label: idLabel("U.S. patent ")
  },
  oeis: { order: ["id"], url: (d) => `https://oeis.org/${enc(d.id)}`, label: idLabel("OEIS ") },
  "oeis link": { order: ["id"], url: (d) => `https://oeis.org/${enc(d.id)}`, label: (d) => d.id },
  "wikidata entity link": { order: ["id"], url: (d) => `https://www.wikidata.org/wiki/${enc(d.id)}`, label: (d) => d.id },
  // --- film & tv ---
  "imdb title": {
    order: idTitle,
    url: (d) => `https://www.imdb.com/title/tt${enc(d.id)}/`,
    // {{IMDb title|0031981|The Story|(1939)}} → The Story (1939)
    label: (d, title) => [d.title || title, d.description].filter((s) => s).join(" "),
    site: "IMDb"
  },
  "rotten tomatoes": {
    order: ["id", "title"],
    url: (d) => `https://www.rottentomatoes.com/${d.type === "tv" ? "tv" : "m"}/${enc(d.id)}`,
    site: "Rotten Tomatoes"
  },
  "metacritic film": { order: ["id", "title"], url: (d) => `https://www.metacritic.com/movie/${enc(d.id)}`, site: "Metacritic" },
  "mojo title": { order: ["id", "title"], url: (d) => `https://www.boxofficemojo.com/title/${enc(d.id)}/`, site: "Box Office Mojo" },
  allgame: { order: idTitle, url: () => null, site: "AllGame" },
  // --- music ---
  "musicbrainz artist": { order: idTitle, url: (d) => `https://musicbrainz.org/artist/${enc(d.id || d.mbid)}`, site: "MusicBrainz" },
  "musicbrainz label": { order: idTitle, url: (d) => `https://musicbrainz.org/label/${enc(d.id || d.mbid)}`, site: "MusicBrainz" },
  "musicbrainz recording": { order: idTitle, url: (d) => `https://musicbrainz.org/recording/${enc(d.id || d.mbid)}`, site: "MusicBrainz" },
  "musicbrainz release": { order: idTitle, url: (d) => `https://musicbrainz.org/release/${enc(d.id || d.mbid)}`, site: "MusicBrainz" },
  "musicbrainz work": { order: idTitle, url: (d) => `https://musicbrainz.org/work/${enc(d.id || d.mbid)}`, site: "MusicBrainz" },
  allmusic: {
    order: ["id", "label"],
    url: (d) => `https://www.allmusic.com/${enc(d.class || "artist")}/${enc(d.id)}`,
    label: (d, title) => d.label || d.title || title || d.id,
    site: "AllMusic"
  },
  // --- books & reference ---
  "librivox author": { order: ["id", "title"], url: (d) => `https://librivox.org/author/${enc(d.id)}`, label: worksBy, site: "LibriVox" },
  gutenberg: {
    order: ["no", "name"],
    url: (d) => d.no ? `https://www.gutenberg.org/ebooks/${enc(d.no)}` : null,
    label: (d, title) => d.name || title || d.no || "",
    site: "Project Gutenberg"
  },
  "gutenberg author": {
    order: idName,
    // a number is an author id, a name goes to the search page
    url: (d) => /^\d+$/.test(d.id) ? `https://www.gutenberg.org/ebooks/author/${enc(d.id)}` : `https://www.gutenberg.org/author/${enc(d.id)}`,
    label: worksBy,
    site: "Project Gutenberg"
  },
  "ol author": { order: ["id", "cname"], url: (d) => `https://openlibrary.org/authors/${enc(d.id)}`, label: worksBy, site: "Open Library" },
  "bhl author": {
    order: ["id", "cname"],
    url: (d) => `https://www.biodiversitylibrary.org/creator/${enc(d.id)}`,
    label: worksBy,
    site: "the Biodiversity Heritage Library"
  },
  // {{FadedPage|id|name|author=yes}} - Project Gutenberg Canada
  fadedpage: {
    order: idName,
    url: (d) => /^y/i.test(d.author || "") ? `https://fadedpage.com/csearch.php?author=${enc(d.id)}` : `https://fadedpage.com/showbook.php?pid=${enc(d.id)}`,
    label: (d, title) => /^y/i.test(d.author || "") ? worksBy(d, title) : d.name || title || "",
    site: "Faded Page (Canada)"
  },
  "npg name": { order: idName, url: (d) => `https://www.npg.org.uk/collections/search/person.php?LinkID=mp${enc(d.id)}`, prefix: "Portraits of", site: "the National Portrait Gallery, London" },
  "art uk bio": { order: idName, url: (d) => `https://artuk.org/discover/artworks/search/actor:${enc(d.id)}`, prefix: "Artworks by or after", site: "the Art UK site" },
  proteopedia: { order: ["id"], url: (d) => `https://www.proteopedia.org/wiki/index.php/${enc(d.id)}`, label: (d) => d.id || "", prefix: "Proteopedia" },
  // {{Internet Archive author}} searches by the page title; |id= is a direct item
  "internet archive author": {
    order: [],
    url: (d, title) => {
      const name = d.sname || d.dname || title;
      if (d.id) {
        return `https://archive.org/details/${enc(d.id)}`;
      }
      return name ? `https://archive.org/search.php?query=creator%3A%22${enc(name)}%22` : null;
    },
    label: (d, title) => d.dname || title ? `Works by or about ${d.dname || title}` : "",
    site: "the Internet Archive"
  },
  // {{StandardEbooks|Standard Ebooks URL=https://standardebooks.org/ebooks/aristotle}} - an author, book or collection url
  standardebooks: {
    order: [],
    url: (d) => d["standard ebooks url"] || d.url || null,
    label: (d, title) => {
      const name = d["display name"] || d.name || title;
      const url = d["standard ebooks url"] || d.url || "";
      if (!name) {
        return "";
      }
      if (/\/collections\//.test(url)) {
        return `A collection of ${name}`;
      }
      return /\/ebooks\/[^/]+\/[^/]+/.test(url) ? name : `Works by ${name} in eBook form`;
    },
    site: "Standard Ebooks"
  },
  // {{PhilPapers|category|aristotle}} / {{InPho|thinker|2553}}
  philpapers: {
    order: ["type", "id", "name"],
    url: (d) => `https://philpapers.org/${{ journal: "pub", category: "browse", search: "s" }[d.type] || d.type}/${enc(d.id)}`,
    label: (d, title) => d.name || title,
    site: "PhilPapers"
  },
  inpho: {
    order: ["type", "id", "name"],
    url: (d) => `https://www.inphoproject.org/${enc(d.type)}/${enc(d.id)}`,
    label: (d, title) => d.name || title,
    site: "the Indiana Philosophy Ontology Project"
  },
  britannica: { order: ["id", "title"], url: (d) => `https://www.britannica.com/${d.id || ""}`, site: "Encyclop\xE6dia Britannica" },
  dmoz: {
    order: idTitle,
    url: (d) => `https://curlie.org/${d.id || ""}`,
    // 'Society/Politics/Anarchism/' → 'Anarchism'
    label: (d, title) => d.title || title || (d.id || "").replace(/\/$/, "").split("/").pop() || "",
    site: "Curlie"
  },
  mathworld: { order: ["id", "title"], url: (d) => `https://mathworld.wolfram.com/${enc(d.id || d.urlname)}.html`, site: "MathWorld" },
  springereom: { order: ["id", "title"], url: (d) => `https://encyclopediaofmath.org/wiki/${enc(d.id)}`, site: "the Encyclopedia of Mathematics" },
  mactutor: {
    order: ["id", "title"],
    url: (d) => `https://mathshistory.st-andrews.ac.uk/Biographies/${enc(d.id)}/`,
    site: "the MacTutor History of Mathematics Archive"
  },
  planetmath: { order: ["urlname", "title"], url: (d) => `https://planetmath.org/${enc(d.urlname)}`, site: "PlanetMath" },
  // --- people ---
  "find a grave": {
    order: ["id", "name", "work", "last", "first", "date", "accessdate"],
    url: (d) => `https://www.findagrave.com/memorial/${enc(d.id)}`,
    site: "Find a Grave"
  },
  congbio: {
    order: ["id", "name", "date"],
    url: (d) => `https://bioguide.congress.gov/search/bio/${enc(d.id)}`,
    site: "the Biographical Directory of the United States Congress"
  },
  playmate: { order: idName, url: () => null },
  // --- social ---
  youtube: {
    order: idTitle,
    url: (d) => {
      if (d.u || d.user) {
        return `https://www.youtube.com/user/${enc(d.u || d.user)}`;
      }
      if (d.c || d.channel) {
        return `https://www.youtube.com/channel/${enc(d.c || d.channel)}`;
      }
      if (d.id) {
        return `https://www.youtube.com/watch?v=${enc(d.id)}`;
      }
      return null;
    },
    label: (d, title) => {
      if (d.u || d.user || d.c || d.channel) {
        return d.title || d.name || d.id || title || "";
      }
      return d.title || d.name || title || d.id || "";
    },
    site: "YouTube",
    joiner: "on"
  },
  // --- sports ---
  "fifa player": { order: idName, url: () => null, site: "FIFA" },
  "baseball-reference": {
    order: idName,
    url: (d) => `https://www.baseball-reference.com/players/${first$1(d.id)}/${enc(d.id)}.shtml`,
    site: "Baseball-Reference.com"
  },
  "basketball-reference": {
    order: idName,
    url: (d) => `https://www.basketball-reference.com/players/${first$1(d.id)}/${enc(d.id)}.html`,
    site: "Basketball-Reference.com"
  },
  "pro-football-reference": {
    order: idName,
    url: (d) => `https://www.pro-football-reference.com/players/${first$1(d.id).toUpperCase()}/${enc(d.id)}.htm`,
    site: "Pro-Football-Reference.com"
  },
  "hockey-reference": {
    order: idName,
    url: (d) => `https://www.hockey-reference.com/players/${first$1(d.id)}/${enc(d.id)}.html`,
    site: "Hockey-Reference.com"
  },
  // --- link wrappers ---
  // {{URL|http://www.example.com|Example}} - https://en.wikipedia.org/wiki/Template:URL
  url: {
    order: ["url", "text"],
    url: (d) => d.url ? withScheme(d.url.trim()) : null,
    label: (d) => d.text || displayUrl(d.url || "")
  },
  "official website": {
    order: ["url", "name"],
    url: (d) => d.url ? withScheme(d.url.trim()) : null,
    label: (d) => d.name || "Official website"
  },
  plainlink: {
    order: ["url", "text"],
    url: (d) => d.url ? withScheme(d.url.trim()) : null,
    label: (d) => d.text || d.name || displayUrl(d.url || "")
  },
  // {{webarchive|url=https://web.archive.org/web/2020/http://x.com|date=2020-01-01}}
  webarchive: { order: ["url", "date", "title"], url: (d) => d.url || null, label: () => "Archived" },
  // {{wayback|url=http://x.com|date=20200101}}
  wayback: {
    order: ["url", "title", "date"],
    url: (d) => d.url ? `https://web.archive.org/web/${d.date || ""}/${d.url}` : null,
    label: () => "Archived"
  },
  // --- sister projects, as external links ---
  "wikisource-inline": {
    order: ["title", "text"],
    url: (d, title) => `https://en.wikisource.org/wiki/${underscore(d.title || title)}`,
    label: (d, title) => d.text || d.title || title,
    prefix: "Works related to",
    site: "Wikisource"
  },
  wikt: {
    order: ["word", "text"],
    url: (d) => `https://en.wiktionary.org/wiki/${enc(d.word || "")}`,
    label: (d) => d.text || d.word || ""
  },
  "commons category-inline": {
    order: ["category", "text"],
    url: (d, title) => `https://commons.wikimedia.org/wiki/Category:${underscore(d.category || title)}`,
    label: (d, title) => d.text || d.category || title,
    prefix: "Media related to",
    site: "Wikimedia Commons"
  },
  "wikiquote-inline": {
    order: ["title", "text"],
    url: (d, title) => `https://en.wikiquote.org/wiki/${underscore(d.title || title)}`,
    label: (d, title) => d.text || d.title || title,
    prefix: "Quotations related to",
    site: "Wikiquote"
  }
};
entries["in our time"] = {
  order: ["title", "id"],
  url: (d) => `https://www.bbc.co.uk/programmes/${enc(d.id)}`,
  label: (d, title) => d.title || title,
  site: "In Our Time at the BBC",
  joiner: "on"
};
entries.wikiatlas = {
  order: ["name"],
  url: (d, title) => `https://commons.wikimedia.org/wiki/Atlas_of_${underscore(d.name || title)}`,
  label: (d, title) => `Wikimedia Atlas of ${d.name || title}`
};
entries["osmrelation-inline"] = {
  order: ["id"],
  url: (d) => `https://www.openstreetmap.org/relation/${enc(d.id)}`,
  label: (d, title) => d.name || title,
  prefix: "Geographic data related to",
  site: "OpenStreetMap"
};
const billboardUrl = (d) => {
  if (!d.artist) {
    return "";
  }
  const chart = d.chart && d.chart !== "all" ? enc(d.chart.toLowerCase().replace(/ /g, "-")) : "";
  return `https://www.billboard.com/artist/${enc(d.artist)}/chart-history/${chart}`;
};
entries.billboardurlbyname = { order: [], url: billboardUrl, label: billboardUrl };
const byIdName = {
  nobelprize: ["https://www.nobelprize.org/laureate/{id}", "NobelPrize.org", "on"],
  gnis: ["https://edits.nationalmap.gov/apps/gaz-domestic/public/summary/{id}", "GNIS"],
  "goodreads author": ["https://www.goodreads.com/author/show/{id}", "Goodreads"],
  worldcat: ["https://www.worldcat.org/identities/{id}", "WorldCat"],
  "worldcat id": ["https://www.worldcat.org/identities/{id}", "WorldCat"],
  "c-span": ["https://www.c-span.org/person/?{id}", "C-SPAN"],
  "ted speaker": ["https://www.ted.com/speakers/{id}", "TED"],
  twitter: ["https://twitter.com/{id}", "Twitter", "on"],
  facebook: ["https://www.facebook.com/{id}", "Facebook", "on"],
  instagram: ["https://www.instagram.com/{id}/", "Instagram", "on"],
  tumblr: ["https://{id}.tumblr.com", "Tumblr", "on"],
  pinterest: ["https://www.pinterest.com/{id}/", "Pinterest", "on"],
  "espn nfl": ["https://www.espn.com/nfl/player/_/id/{id}", "ESPN"],
  "espn nhl": ["https://www.espn.com/nhl/player/_/id/{id}", "ESPN"],
  "espn fc": ["https://www.espn.com/soccer/player/_/id/{id}", "ESPN"],
  hockeydb: ["https://www.hockeydb.com/ihdb/stats/pdisplay.php?pid={id}", "the Internet Hockey Database"],
  "nfl player": ["https://www.nfl.com/players/{id}/", "NFL.com"],
  soccerbase: ["https://www.soccerbase.com/players/player.sd?player_id={id}", "Soccerbase"],
  soccerway: ["https://int.soccerway.com/players/{id}/", "Soccerway"],
  olympedia: ["https://www.olympedia.org/athletes/{id}", "Olympedia"]
};
const byIdTitle = {
  britannica: ["https://www.britannica.com/EBchecked/topic/{id}", "the Encyclop\xE6dia Britannica"],
  "imdb name": ["https://www.imdb.com/name/nm{id}/", "IMDb"],
  "imdb episode": ["https://www.imdb.com/title/tt{id}/", "IMDb"],
  "imdb event": ["https://www.imdb.com/event/ev{id}/", "IMDb"],
  "afi film": ["https://catalog.afi.com/Catalog/moviedetails/{id}", "the AFI Catalog of Feature Films"],
  "allmovie title": ["https://www.allmovie.com/movie/v{id}", "AllMovie"],
  "tcmdb title": ["https://www.tcm.com/tcmdb/title/{id}/", "the TCM Movie Database"],
  "discogs artist": ["https://www.discogs.com/artist/{id}", "Discogs"],
  "discogs label": ["https://www.discogs.com/label/{id}", "Discogs"],
  "discogs release": ["https://www.discogs.com/release/{id}", "Discogs"],
  "discogs master": ["https://www.discogs.com/master/{id}", "Discogs"],
  "goodreads book": ["https://www.goodreads.com/book/show/{id}", "Goodreads"],
  "afdb name": ["https://www.adultfilmdatabase.com/actor.cfm?actorid={id}", "the Adult Film Database"],
  "iafd name": ["https://www.iafd.com/person.rme/perfid={id}", "the Internet Adult Film Database"],
  "iaaf name": ["https://www.worldathletics.org/en/athletes/{id}", "World Athletics"],
  fide: ["https://ratings.fide.com/profile/{id}", "FIDE"],
  "chessgames player": ["https://www.chessgames.com/perl/chessplayer?pid={id}", "Chessgames.com"]
};
const fromTable = (order, tbl) => {
  Object.entries(tbl).forEach(([name, [url, site, joiner]]) => {
    entries[name] = { order, url: (d) => url.replace("{id}", enc(d.id)), site, joiner };
  });
};
fromTable(idName, byIdName);
fromTable(idTitle, byIdTitle);

const fmtDate = (str = "") => str.replace(/^(\d{4})(\d{2})(\d{2}).*$/, "$1-$2-$3");
const archiveSite = (url = "") => {
  if (/archive\.(today|is|ph|li|fo|md|vn)/.test(url)) {
    return "archive.today";
  }
  if (/webcitation\.org/.test(url)) {
    return "WebCite";
  }
  return "the Wayback Machine";
};
const bibleverse = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl);
  let arr = (obj.list || []).map((s) => s.trim());
  let num = "";
  if (/^[123]?$/.test(arr[0] || "")) {
    num = arr.shift() || "";
  }
  let [book = "", verse = "", version = ""] = arr;
  let ref = `${num} ${book} ${verse}`.trim().replace(/\s+/g, " ");
  if (!book) {
    return { data: obj, replacement: "" };
  }
  let url = `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}`;
  if (version) {
    url += `&version=${encodeURIComponent(version)}`;
  }
  return { data: { book: `${num} ${book}`.trim(), verse, version, ref }, replacement: `[${url} ${ref}]` };
};
const pdb = (tmpl, parse = parseTextArguments) => {
  let ids = (parse(tmpl).list || []).map((s) => s.trim()).filter((s) => s);
  if (ids.length === 0) {
    return { data: null, replacement: "" };
  }
  let links = ids.map((id) => `[https://www.rcsb.org/structure/${encodeURIComponent(id)} ${id}]`);
  return { data: { ids }, replacement: `PDB: ${links.join(", ")}` };
};
const googleBooks = (tmpl, parse = parseTextArguments, opts = {}) => {
  let obj = parse(tmpl, ["id", "title"]);
  let id = (obj.id || "").trim();
  if (!id) {
    return { data: obj, replacement: "" };
  }
  let page = obj.page || obj.pg || obj.p || "";
  let url = `https://books.google.com/books?id=${encodeURIComponent(id)}`;
  if (page) {
    url += `&pg=PA${encodeURIComponent(page)}`;
  }
  if (isYes(obj.plainurl) || isYes(obj["plain-url"])) {
    return { data: obj, replacement: url };
  }
  let title = obj.title || opts.title || "Google Books";
  let str = `[${url} ${title}]`;
  if (page) {
    str += `, p. ${page},`;
  }
  return { data: obj, replacement: `${str} at Google Books` };
};
const makeHandler = (name, entry) => {
  return (tmpl, parse = parseTextArguments, opts = {}) => {
    let obj = parse(tmpl, entry.order);
    let d = { ...obj };
    if (!d.id && d.mbid) {
      d.id = d.mbid;
    }
    let title = opts.title || "";
    let label = entry.label ? entry.label(d, title) : d.name || d.title || title || d.id || "";
    let url = null;
    try {
      url = d.id || !entry.order.includes("id") ? entry.url(d, title) : null;
      if (!url && (d.u || d.user || d.c || d.channel)) {
        url = entry.url(d, title);
      }
    } catch {
      url = null;
    }
    if (url && isYes(d.pure_url)) {
      return { data: d, replacement: url };
    }
    let str = label;
    if (url && label) {
      str = `[${url} ${label}]`;
    }
    if (name === "webarchive" || name === "wayback") {
      let date = fmtDate(d.date || "");
      str = [str, date, `at ${archiveSite(d.url || "")}`].filter((s) => s).join(" ");
      if (d.title && name === "webarchive") {
        str = `${d.title} ${str}`;
      }
      let more = [2, 3, 4, 5].map((i) => fmtDate(d[`date${i}`] || "")).filter((s) => s);
      if (more.length > 0) {
        str += `. Additional archives: ${more.join(", ")}.`;
      }
    } else if (entry.site && label) {
      str += ` ${entry.joiner || "at"} ${entry.site}`;
    }
    if (entry.prefix && label) {
      str = `${entry.prefix} ${str}`;
    }
    let accessed = d.accessdate || d["access-date"];
    if (accessed && str) {
      str += `. Retrieved ${accessed}.`;
    }
    return { data: obj, replacement: str };
  };
};
let templates$3 = { bibleverse, pdb, "google books": googleBooks };
Object.keys(entries).forEach((name) => {
  templates$3[name] = makeHandler(name, entries[name]);
});

const zeroPad = function(num) {
  num = String(num);
  if (num.length === 1) {
    num = "0" + num;
  }
  return num;
};
const parseTeam = function(obj, round, team) {
  if (obj[`rd${round}-team${zeroPad(team)}`]) {
    team = zeroPad(team);
  }
  let score = obj[`rd${round}-score${team}`];
  let num = Number(score);
  if (isNaN(num) === false) {
    score = num;
  }
  return {
    team: obj[`rd${round}-team${team}`],
    score,
    seed: obj[`rd${round}-seed${team}`]
  };
};
const playoffBracket = function(tmpl, parse = parseTextArguments) {
  let rounds = [];
  let obj = parse(tmpl);
  for (let i = 1; i < 7; i += 1) {
    let round = [];
    for (let t = 1; t < 16; t += 2) {
      let key = `rd${i}-team`;
      if (obj[key + t] || obj[key + zeroPad(t)]) {
        let one = parseTeam(obj, i, t);
        let two = parseTeam(obj, i, t + 1);
        round.push([one, two]);
      } else {
        break;
      }
    }
    if (round.length > 0) {
      rounds.push(round);
    }
  }
  return {
    template: "playoffbracket",
    rounds
  };
};

let sports = {
  //playoff brackets
  "4teambracket": function(tmpl, parser) {
    let obj = playoffBracket(tmpl, parser);
    return { data: obj, replacement: "" };
  },
  "win draw lose": function(tmpl, parse = parseTextArguments) {
    let obj = parse(tmpl);
    let arr = obj.list || [];
    let draw = parseInt(arr[2], 10) || 0;
    let lose = parseInt(arr[3], 10) || 0;
    let win = parseInt(arr[1], 10) || 0;
    let total = win + draw + lose;
    let winPercentage = "";
    if (total > 0) {
      winPercentage = (win / total * 100).toFixed(1);
    }
    return { data: obj, replacement: "\n| " + arr.join("\n| ") + "\n| " + winPercentage + "%" };
  },
  // https://en.wikipedia.org/wiki/Template:Win–loss_record
  // {{win-loss record|w=5|l=3|t=1}} → 5–3–1
  "win-loss record": function(tmpl, parse = parseTextArguments) {
    let obj = parse(tmpl, ["w", "l", "t"]);
    let arr = [obj.w || 0, obj.l || 0];
    if (obj.t || obj.d) {
      arr.push(obj.t || obj.d);
    }
    return { data: obj, replacement: arr.join("\u2013") };
  },
  // https://en.wikipedia.org/wiki/Template:NBA_game
  // {{NBA game|id=0012400007|pf=125|pa=98}} → '125–98' (points for–against)
  "nba game": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    if (!obj.pf || !obj.pa) {
      return { data: obj, replacement: "" };
    }
    let str = `${obj.pf}\u2013${obj.pa}`;
    if (obj.ot) {
      str += " (OT)";
    }
    return { data: obj, replacement: str };
  },
  player: (tmpl, parse = parseTextArguments) => {
    let res = parse(tmpl, ["number", "country", "name", "dl"]);
    let str = asLink(res.name);
    if (res.country) {
      let flag = findFlag(res.country) || [];
      if (flag && flag[0]) {
        str = flag[0] + "  " + str;
      }
    }
    if (res.number) {
      str = res.number + " " + str;
    }
    return { data: res, replacement: str };
  },
  //https://en.wikipedia.org/wiki/Template:Goal
  goal: (tmpl, parse = parseTextArguments) => {
    let res = parse(tmpl);
    let obj = {
      template: "goal",
      data: []
    };
    let arr = res.list || [];
    for (let i = 0; i < arr.length; i += 2) {
      obj.data.push({
        min: arr[i],
        note: arr[i + 1] || ""
      });
    }
    let summary = "\u26BD ";
    summary += obj.data.map((o) => {
      let note = o.note;
      if (note) {
        note = ` (${note})`;
      }
      return o.min + "'" + note;
    }).join(", ");
    return { data: obj, replacement: summary };
  },
  //a transcluded sports module - https://en.m.wikipedia.org/w/index.php?title=Special:WhatLinksHere/Module:Sports_table
  // https://en.wikipedia.org/wiki/Template:2020–21_NHL_North_Division_standings
  "sports table": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let byTeam = {};
    let teams = Object.keys(obj).filter((k) => /^team[0-9]/.test(k)).map((k) => obj[k].toLowerCase());
    teams.forEach((team) => {
      byTeam[team] = {
        name: obj[`name_${team}`],
        win: Number(obj[`win_${team}`]) || 0,
        loss: Number(obj[`loss_${team}`]) || 0,
        tie: Number(obj[`tie_${team}`]) || 0,
        otloss: Number(obj[`otloss_${team}`]) || 0,
        goals_for: Number(obj[`gf_${team}`]) || 0,
        goals_against: Number(obj[`ga_${team}`]) || 0
      };
    });
    let res = {
      date: obj.update,
      header: obj.table_header,
      teams: byTeam
    };
    return { data: res, replacement: "" };
  },
  // college baseketball rosters
  "cbb roster/header": function() {
    return {
      data: null,
      replacement: `{| class="wikitable"
    |-
    ! POS
    ! #
    ! Name
    ! Height
    ! Weight
    ! Year
    ! Previous School
    ! Hometown
    |-
`
    };
  },
  "cbb roster/player": function(tmpl, parse = parseTextArguments) {
    let data = parse(tmpl);
    return {
      data,
      replacement: `|-
| ${data.pos || ""}
| ${data.num || ""}
| ${data.first || ""} ${data.last || ""}
| ${data.ft || ""}${data.in || ""}
| ${data.lbs || ""}
| ${data.class || ""}
| ${data.high_school || ""}
| ${data.home || ""}
`
    };
  },
  "cbb roster/footer": function() {
    return { data: null, replacement: `
|}` };
  }
};

var bothTmpl = {
  ...shorthand,
  ...templates$6,
  ...templates$5,
  ...dates,
  ...templates$4,
  ...misc,
  ...exchanges,
  ...languages,
  ...templates$3,
  ...playoffBracket,
  ...sports
};

var fns = {
  quote: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text", "author"]);
    if (obj.text) {
      let str = `"${obj.text}"`;
      if (obj.author) {
        str += "\n\n";
        str += `    - ${obj.author}`;
      }
      return { data: obj, replacement: str + "\n" };
    }
    return { data: obj, replacement: "" };
  },
  "spoken wikipedia": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["file", "date"]);
    obj.template = "audio";
    return { data: obj, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:Redirect
  redirect: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl, ["redirect"]);
    let lines = data.list || [];
    let links = [];
    for (let i = 0; i < lines.length; i += 2) {
      links.push({
        page: lines[i + 1],
        desc: lines[i]
      });
    }
    let obj = {
      template: "redirect",
      redirect: data.redirect,
      links
    };
    return { data: obj, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:Sister_project_links
  "sister project links": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl);
    let links = {};
    Object.keys(sisterProjects).forEach((k) => {
      if (Object.hasOwn(data, k) === true) {
        links[sisterProjects[k]] = data[k];
      }
    });
    let obj = {
      template: "sister project links",
      links
    };
    return { data: obj, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:Subject_bar
  "subject bar": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl);
    Object.keys(data).forEach((k) => {
      if (Object.hasOwn(sisterProjects, k)) {
        data[sisterProjects[k]] = data[k];
        delete data[k];
      }
    });
    let obj = {
      template: "subject bar",
      links: data
    };
    return { data: obj, replacement: "" };
  },
  //amazingly, this one does not obey any known patterns
  //https://en.wikipedia.org/wiki/Template:Gallery
  gallery: (tmpl, _parse = parseTextArguments, opts) => {
    const args = parseArguments$2(tmpl, [], opts);
    const items = args.list || [];
    const images = [];
    for (let i = 0; i < items.length; i += 2) {
      const file = items[i].wiki.trim();
      const caption = items[i + 1]?.wiki || "";
      const image = parseImgString(`[[${file}|${caption}]]`, opts);
      if (image) {
        const alt = args[`alt${i / 2 + 1}`];
        if (alt) {
          image.alt = alt.text;
        }
        images.push(image);
      }
    }
    return { data: { images }, replacement: "" };
  },
  // Parse https://en.wikipedia.org/wiki/Template:Medical_cases_chart -- see
  // https://en.wikipedia.org/wiki/Module:Medical_cases_chart for the original
  // parsing code.
  "medical cases chart": (tmpl, parse = parseTextArguments) => {
    let order = [
      "date",
      "deathsExpr",
      "recoveriesExpr",
      "casesExpr",
      "4thExpr",
      "5thExpr",
      "col1",
      "col1Change",
      "col2",
      "col2Change"
    ];
    let obj = parse(tmpl);
    obj.data ||= "";
    let rows = obj.data.split("\n");
    let dataArray = rows.map((row) => {
      let parameters = row.split(";");
      let rowObject = {
        options: /* @__PURE__ */ new Map()
      };
      let positionalIndex = 0;
      for (let i = 0; i < parameters.length; i++) {
        let parameter = parameters[i].trim();
        if (parameter.match(/^[a-z_]/i)) {
          let [key, value] = parameter.split("=");
          if (value === void 0) {
            value = null;
          }
          rowObject.options.set(key, value);
        } else {
          if (positionalIndex < order.length) {
            rowObject[order[positionalIndex]] = parameter;
          }
          positionalIndex++;
        }
      }
      for (; positionalIndex < order.length; positionalIndex++) {
        rowObject[order[positionalIndex]] = null;
      }
      return rowObject;
    });
    obj.data = dataArray;
    return { data: obj, replacement: "" };
  },
  graph: (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl);
    if (data.x) {
      data.x = data.x.split(",").map((str) => str.trim());
    }
    if (data.y) {
      data.y = data.y.split(",").map((str) => str.trim());
    }
    let y = 1;
    while (data["y" + y]) {
      data["y" + y] = data["y" + y].split(",").map((str) => str.trim());
      y += 1;
    }
    return { data, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:Historical_populations
  "historical populations": (tmpl, parse = parseTextArguments) => {
    let data = parse(tmpl);
    data.list ||= [];
    let years = [];
    for (let i = 0; i < data.list.length; i += 2) {
      let num = data.list[i + 1];
      years.push({
        year: data.list[i],
        val: Number(num) || num
      });
    }
    data.data = years;
    delete data.list;
    return { data, replacement: "" };
  },
  // this one is a handful!
  //https://en.wikipedia.org/wiki/Template:Weather_box
  "weather box": (tmpl, parse = parseTextArguments) => {
    const hasMonth = /^jan /i;
    const isYear = /^year /i;
    let obj = parse(tmpl);
    const monthList = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    let byMonth = {};
    let properties = Object.keys(obj).filter((k) => hasMonth.test(k));
    properties = properties.map((k) => k.replace(hasMonth, ""));
    properties.forEach((prop) => {
      byMonth[prop] = [];
      monthList.forEach((m) => {
        let key = `${m} ${prop}`;
        if (Object.hasOwn(obj, key)) {
          let num = toNumber$1(obj[key]);
          delete obj[key];
          byMonth[prop].push(num);
        }
      });
    });
    obj.byMonth = byMonth;
    let byYear = {};
    Object.keys(obj).forEach((k) => {
      if (isYear.test(k)) {
        let prop = k.replace(isYear, "");
        byYear[prop] = obj[k];
        delete obj[k];
      }
    });
    obj.byYear = byYear;
    return { data: obj, replacement: "" };
  },
  //The 36 parameters are: 12 monthly highs (C), 12 lows (total 24) plus an optional 12 monthly rain/precipitation
  //https://en.wikipedia.org/wiki/Template:Weather_box/concise_C
  "weather box/concise c": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    obj.list = (obj.list || []).map((s) => toNumber$1(s));
    obj.byMonth = {
      "high c": obj.list.slice(0, 12),
      "low c": obj.list.slice(12, 24),
      "rain mm": obj.list.slice(24, 36)
    };
    delete obj.list;
    obj.template = "weather box";
    return { data: obj, replacement: "" };
  },
  "weather box/concise f": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    obj.list = (obj.list || []).map((s) => toNumber$1(s));
    obj.byMonth = {
      "high f": obj.list.slice(0, 12),
      "low f": obj.list.slice(12, 24),
      "rain inch": obj.list.slice(24, 36)
    };
    delete obj.list;
    obj.template = "weather box";
    return { data: obj, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:Climate_chart
  "climate chart": (tmpl, parse = parseTextArguments) => {
    let lines = parse(tmpl).list || [];
    let title = lines[0];
    let source = lines[38];
    lines = lines.slice(1);
    lines = lines.map((str) => {
      if (str && str[0] === "\u2212") {
        str = str.replace(/−/, "-");
      }
      return str;
    });
    let months = [];
    for (let i = 0; i < 36; i += 3) {
      months.push({
        low: toNumber$1(lines[i]),
        high: toNumber$1(lines[i + 1]),
        precip: toNumber$1(lines[i + 2])
      });
    }
    let obj = {
      template: "climate chart",
      title,
      source,
      months
    };
    return { data: obj, replacement: "" };
  },
  //https://en.wikipedia.org/wiki/Template:MedalCount
  medalcount: (tmpl, parse = parseTextArguments) => {
    let all = parse(tmpl).list || [];
    let lines = [];
    for (let i = 0; i < all.length; i += 4) {
      lines.push({
        name: all[i],
        "1st": Number(all[i + 1]),
        "2nd": Number(all[i + 2]),
        "3rd": Number(all[i + 3])
      });
    }
    let obj = {
      template: "medalcount",
      list: lines
    };
    return { data: obj, replacement: "" };
  },
  // https://en.wikipedia.org/wiki/Template:Ordered_list
  "ordered list": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    obj.list ||= [];
    let lines = obj.list.map((str, i) => `${i + 1}. ${str}`);
    return { data: obj, replacement: lines.join("\n\n") };
  },
  //https://en.wikipedia.org/wiki/Template:Columns-list
  "columns-list": (tmpl, parse = parseTextArguments) => {
    let lines = splitItems(parse(tmpl).list);
    const payload = {
      template: "columns-list",
      list: lines
    };
    lines = lines.map((s) => "\u2022 " + s);
    return { data: payload, replacement: lines.join("\n\n") };
  },
  // https://en.wikipedia.org/wiki/Template:Blockquote
  blockquote: (tmpl, parse = parseTextArguments) => {
    let props = ["text", "author", "title", "source", "character"];
    let obj = parse(tmpl, props);
    let txt = obj.text;
    if (!txt) {
      obj.list ||= [];
      txt = obj.list[0] || "";
    }
    let result = txt.replace(/"/g, "'");
    result = '"' + result + '"';
    return { data: obj, replacement: result };
  },
  // https://en.wikipedia.org/wiki/Template:Quote_box - {{quote box|quote=Words.|author=Huxley}} → "Words.", like blockquote
  "quote box": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text", "author", "source"]);
    obj.text = obj.quote || obj.quotetext || obj.content || obj.text || "";
    let result = '"' + obj.text.replace(/"/g, "'") + '"';
    return { data: obj, replacement: result };
  },
  "poem quote": (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl, ["text", "char", "sign", "source", "title"]);
    let out = obj.text || "";
    if (obj.char || obj.sign || obj.source || obj.title) {
      out += "\n\n \u2014";
      out += obj.char ? " " + obj.char : "";
      out += obj.sign ? " " + obj.sign : "";
      out += obj.source ? " " + obj.source : "";
      out += obj.title ? " " + obj.title : "";
    }
    return { data: obj, replacement: out };
  },
  tweet: (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let out = obj.text || "";
    out += obj.date ? " " + obj.date : "";
    return { data: obj, replacement: out };
  }
};

const pageList = [
  "main",
  "main article",
  "see also",
  "seealso",
  "further",
  "further information",
  "details",
  "broader",
  "main list",
  "see",
  "excerpt",
  "category see also",
  "cat main",
  "main category",
  "wikipedia books"
];
const aboutList = [
  "about",
  "for",
  "other uses",
  "other uses of",
  "other people",
  "other places",
  "other ships",
  "redirect-distinguish",
  "distinguish",
  "self reference",
  "selfref"
];
let templates$2 = {};
pageList.forEach((name) => {
  templates$2[name] = (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let pages = (obj.list || []).filter((s) => s);
    let data = { type: name, pages, list: pages };
    Object.keys(obj).forEach((k) => {
      if (/^l\d+$/.test(k)) {
        data.labels ||= {};
        data.labels[k] = obj[k];
      }
    });
    return { data, replacement: "" };
  };
  templates$2[name].kind = "hatnote";
});
aboutList.forEach((name) => {
  templates$2[name] = (tmpl, parse = parseTextArguments) => {
    let obj = parse(tmpl);
    let list = (obj.list || []).filter((s) => s);
    let data = { type: name, list };
    if (name === "about") {
      data.pages = list.filter((s, i) => i > 0 && i % 2 === 0);
    } else if (name === "for") {
      data.pages = list.slice(1);
    } else {
      data.pages = list;
    }
    return { data, replacement: "" };
  };
  templates$2[name].kind = "hatnote";
});
templates$2.hatnote = (tmpl, parse = parseTextArguments) => {
  let obj = parse(tmpl, ["text"]);
  return { data: { type: "hatnote", text: obj.text || "" }, replacement: "" };
};
templates$2.hatnote.kind = "hatnote";

let templates$1 = {
  "wide image": ["file", "width", "caption"],
  unreferenced: ["date"],
  "portuguese name": ["first", "second", "suffix"],
  // https://en.wikipedia.org/wiki/Template:Portuguese_name
  clear: "\n\n",
  // kept as data only
  taxobox: [],
  portal: [],
  reflist: [],
  "commons cat": []
};
templates$1 = Object.assign(templates$1, templates$2, fns);
var blockTmpl = templates$1;

const as = (handler, kind, display) => {
  const fn = (...args) => handler(...args);
  fn.kind = kind;
  return fn;
};
const byLang = {};
const byProject = {
  wikinews: {
    byline: as(parsers.date, "date"),
    dateline: as(parsers.date, "date"),
    source: as(misc.citation, "citation"),
    "source-pr": as(misc.citation, "citation"),
    "source-science": as(misc.citation, "citation")
  }
};
var i18n = { byLang, byProject };

let templates = { ...textTmpl, ...dataTmpl, ...bothTmpl, ...blockTmpl };
Object.keys(templates).forEach((key) => {
  if (typeof templates[key] !== "function") {
    templates[key] = parseShortcut.bind(null, templates[key]);
  }
});
const builtins = new Set(Object.values(templates));
[...Object.values(byLang), ...Object.values(byProject)].forEach((overlay) => {
  Object.values(overlay).forEach((handler) => {
    if (typeof handler === "function") {
      builtins.add(handler);
    }
  });
});
Object.keys(aliases$3).forEach((k) => {
  if (templates[aliases$3[k]] === void 0) {
    console.error(`Missing template: '${aliases$3[k]}'`);
  }
});
const resolve = (name, opts = {}) => {
  const overlays = [byProject[opts.project], byLang[opts.lang]];
  for (const overlay of overlays) {
    if (overlay && Object.hasOwn(overlay, name)) {
      return { handler: overlay[name], name };
    }
  }
  if (Object.hasOwn(templates, name)) {
    return { handler: templates[name], name };
  }
  const target = aliases$3[name];
  if (target !== void 0 && Object.hasOwn(templates, target)) {
    return { handler: templates[target], name: target };
  }
  return null;
};
const displayNone = new Set(Object.keys(dataTmpl));
const displayBlock = new Set(Object.keys(blockTmpl));
const folderDisplay = (name) => {
  if (displayBlock.has(name)) {
    return "block";
  }
  if (displayNone.has(name)) {
    return "none";
  }
  if (Object.hasOwn(textTmpl, name) || Object.hasOwn(bothTmpl, name)) {
    return "inline";
  }
  return null;
};

var infoboxes$1 = {
  "gnf protein box": true,
  "automatic taxobox": true,
  chembox: true,
  editnotice: true,
  geobox: true,
  hybridbox: true,
  ichnobox: true,
  infraspeciesbox: true,
  mycomorphbox: true,
  tx: true,
  oobox: true,
  "paraphyletic group": true,
  speciesbox: true,
  subspeciesbox: true,
  "starbox short": true,
  taxobox: true,
  enzyme: true,
  "motogp race report": true,
  \u751F\u7269\u5206\u985E\u8868: true,
  //ja taxobox
  nhlteamseason: true,
  "asian games bid": true,
  "canadian federal election results": true,
  "dc thomson comic strip": true,
  "daytona 24 races": true,
  edencharacter: true,
  "moldova national football team results": true,
  samurai: true,
  protein: true,
  "sheet authority": true,
  "order-of-approx": true,
  "bacterial labs": true,
  "medical resources": true,
  ordination: true,
  "hockey team coach": true,
  "hockey team gm": true,
  "pro hockey team": true,
  "hockey team player": true,
  "hockey team start": true,
  mlbbioret: true
};

var categories = [
  "category",
  //en
  "abdeeling",
  //	pdc
  "b\xF3lkur",
  //	fo
  "catag\xF3ir",
  //	ga
  "categori",
  //	cy
  "categoria",
  //	co
  "categor\xEDa",
  //	es
  "categor\xEEa",
  //	lij
  "categor\xECa",
  //	pms
  "cat\xE9gorie",
  "categorie",
  "cat\xE8gorie",
  //	frp
  "categuria",
  //	lmo
  "catigur\xECa",
  //	scn
  "class",
  //	kw
  "\u1EB9\u0300ka",
  //	yo
  "flocc",
  //	ang
  "flokkur",
  "grup",
  //	tpi
  "jamii",
  //	sw
  "kaarangay",
  //	war
  "kateggor\xEDa",
  //	lad
  "kategooria",
  //	et
  "kategori",
  //	da
  "kategor\xEE",
  //	ku
  "kategoria",
  //	eu
  "kateg\xF3ria",
  //	hu
  "kategorie",
  //de
  "kategoriija",
  //	se
  "kategorija",
  //	sl
  "kategorio",
  //	eo
  "kategoriya",
  "kategori\xFDa",
  //	tk
  "kategoriye",
  //	diq
  "kategory",
  //	fy
  "kategorya",
  //	tl
  "kateqoriya",
  //	az
  "katiguriya",
  //	qu
  "klad",
  //	vo
  "luokka",
  "\xF1emohenda",
  //	gn
  "roinn",
  //-seòrsa	gd
  "ronney",
  //	gv
  "rummad",
  //	br
  "setensele",
  //	nso
  "sokajy",
  //	mg
  "sumut",
  // atassuseq	kl
  "turkum",
  //	uz
  "\u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u0458\u0430",
  "\u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u044F",
  //	ru
  "\u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0456\u044F",
  //	uk
  "\u043A\u0430\u0442\u044D\u0433\u043E\u0440\u044B\u044F",
  "\u0442\u04E9\u0440\u043A\u0435\u043C",
  //	tt
  "th\u1EC3 lo\u1EA1i",
  //	vi
  "\u05E7\u05D8\u05D2\u05D5\u05E8\u05D9\u05D4",
  //	he
  "\u062A\u0635\u0646\u064A\u0641",
  "\u062A\u06C8\u0631",
  //	ug
  "\u0631\u062F\u0647",
  "\u0936\u094D\u0930\u0947\u0923\u0940",
  //	hi
  "\u09AC\u09BF\u09B7\u09AF\u09BC\u09B6\u09CD\u09B0\u09C7\u09A3\u09C0",
  //	bn
  "\u0E2B\u0E21\u0E27\u0E14\u0E2B\u0E21\u0E39\u0E48",
  //	th
  "\uBD84\uB958",
  //	ko
  "\u5206\u7C7B"
  //	za
];

var disambig_templates = [
  "dab",
  //en
  "disamb",
  //en
  "disambig",
  //en
  "disambiguation",
  //en
  "geodis",
  //en
  "hndis",
  //en
  "lake index",
  //en
  "letter disambiguation",
  //en
  "mountainindex",
  //en
  "setindex",
  //en
  "ship index",
  //en
  "split dab",
  //en
  "sport index",
  //en
  "wp disambig",
  //en
  "a\xF0greining",
  //is
  "aimai",
  //ja
  "airport disambiguation",
  "a\u0142ts\u02BC\xE1\u02BC\xE1ztiin",
  //nv
  "anlam ayr\u0131m\u0131",
  //gag, tr
  "apartigilo",
  //eo
  "argipen",
  //eu
  "begriepskloorenge",
  //stq
  "begriffskl\xE4rung",
  //als, de, pdc
  "begriffsklearung",
  //bar
  "biology disambiguation",
  "bisongidila",
  //kg
  "bkl",
  //pfl
  "bokokani",
  //ln
  "caddayn",
  //so
  "call sign disambiguation",
  "caselaw disambiguation",
  "chinese title disambiguation",
  "clerheans",
  //kw
  "cudakirin",
  //ku
  "\u010Dvor",
  //bs
  "db",
  //vls
  "desambig",
  //nov
  "desambigaci\xF3n",
  //an
  "desambigua\xE7\xE3o",
  //pt
  "desambiguaci\xF3",
  //ca
  "desambiguaci\xF3n",
  //es
  "desambigu\xE1ncia",
  //ext
  "desambiguasion",
  //lad
  "desambiguassi\xF9",
  //lmo
  "desambigui",
  //lfn
  "dezambiguizare",
  //ro
  "dezanb\xECgua",
  "d\u0259qiql\u0259\u015Fdirm\u0259",
  //az
  "disamb-term",
  "disamb-terms",
  "disamb2",
  "disamb3",
  "disamb4",
  "disambigua",
  //it
  "disamb\xECgua",
  //sc
  "disambiguasi",
  "disambiguation cleanup",
  "disambiguation lead name",
  "disambiguation lead",
  "disambiguation name",
  "disambiguazion",
  "disambigue",
  "discretiva",
  //la
  "dishe\xF1velout",
  //br
  "disingkek",
  //min
  "dixanbigua",
  //vec
  "dixebra",
  //ast
  "di\u017Cambigwazzjoni",
  //mt
  "dmbox",
  "doorverwijspagina",
  //nl
  "dp",
  //nl
  "dubbelsinnig",
  //af
  "dudalipen",
  //rmy
  "dv",
  //nds_nl
  "egy\xE9rt",
  //hu
  "faaleaogaina",
  "fleiri t\xFDdningar",
  //fo
  "fleirtyding",
  //nn
  "flertydig",
  //da
  "f\xF6rgrening",
  //sv
  "genus disambiguation",
  "g\xEC-ngi\xEA",
  //cdo
  "giklaro",
  //ceb
  "gwahaniaethu",
  //cy
  "homonimo",
  //io
  "hom\xF3nimos",
  //gl
  "homonymie",
  //fr
  "hospital disambiguation",
  "hua\u02BB\u014Dlelo puana like",
  //haw
  "human name disambiguation cleanup",
  "human name disambiguation",
  "idirdheal\xFA",
  //ga
  "khu-pia\u030Dt",
  //zh_min_nan
  "kthjellim",
  //sq
  "kujekesa",
  //sn
  "letter-number combination disambiguation",
  "letter-numbercombdisambig",
  "maana",
  //sw
  "maneo bin",
  //diq
  "mathematical disambiguation",
  "mehrd\xFCdig begreep",
  //nds
  "menm non",
  //ht
  "military unit disambiguation",
  "muard\xFC\xFCdag artiikel",
  //frr
  "music disambiguation",
  "myesak\xE3r\xE3",
  "neibetsjuttings",
  //fy
  "noz\u012Bmju atdal\u012B\u0161ana",
  //lv
  "number disambiguation",
  "nuorodinis",
  //lt
  "nyahkekaburan",
  //ms
  "omonimeye",
  //wa
  "omonimi",
  "omonimia",
  //oc
  "opus number disambiguation",
  "page d\xE9 frouque",
  //nrm
  "paglilinaw",
  //tl
  "panangilawlawag",
  //ilo
  "pansayod",
  //war
  "pejy mitovy anarana",
  //mg
  "peker",
  //no
  "phonetics disambiguation",
  "place name disambiguation",
  "portal disambiguation",
  "razdvojba",
  //hr
  "razlo\u010Ditev",
  //sl
  "razvrstavanje",
  //sh
  "reddaghey",
  //gv
  "road disambiguation",
  "rozcestn\xEDk",
  //cs
  "rozli\u0161ovacia str\xE1nka",
  //sk
  "school disambiguation",
  "sclerir noziun",
  //rm
  "selvendyssivu",
  //olo
  "soilleireachadh",
  //gd
  "species latin name abbreviation disambiguation",
  "species latin name disambiguation",
  "station disambiguation",
  "suzmunski",
  //jbo
  "synagogue disambiguation",
  "t\xE4psustuslehek\xFClg",
  //et
  "t\xE4smennyssivu",
  //fi
  "taxonomic authority disambiguation",
  "taxonomy disambiguation",
  "telpl\xE4nov",
  //vo
  "template disambiguation",
  "tlahtolmelahuacatlaliztli",
  //nah
  "trang \u0111\u1ECBnh h\u01B0\u1EDBng",
  //vi
  "ujednoznacznienie",
  //pl
  "verdudeliking",
  //li
  "w\u011Bcejw\xF3znamowos\u0107",
  //dsb
  "wjacezmyslnos\u0107",
  //hsb
  "z",
  "zambigua\xE7on",
  //mwl
  "zeimeibu \u0161kir\u0161ona",
  //ltg
  "\u03B1\u03C0\u03BF\u03C3\u03B1\u03C6\u03AE\u03BD\u03B9\u03C3\u03B7",
  //el
  "\u0430\u0439\u0440\u044B\u049B",
  //kk
  "\u0430\u04B5\u0430\u043A\u044B\u0440\u0430\u0446\u04D9\u0430",
  //ab
  "\u0431\u0438\u0440 \u0430\u0430\u0439\u044B \u0458\u043E\u043A",
  "\u0432\u0438\u0448\u0435\u0437\u043D\u0430\u0447\u043D\u0430 \u043E\u0434\u0440\u0435\u0434\u043D\u0438\u0446\u0430",
  //sr
  "\u0438\u0431\u04B3\u043E\u043C\u0437\u0443\u0434\u043E\u04E3",
  //tg
  "\u043A\u0451\u0431 \u043C\u0430\u0433\u044A\u0430\u043D\u0430\u043B\u044B",
  //krc
  "\u043A\u04AF\u043F \u043C\u04D9\u0433\u044A\u043D\u04D9\u043B\u04D9\u0440",
  //tt
  "\u043A\u04AF\u043F \u043C\u04D9\u0493\u04D9\u043D\u04D9\u043B\u0435\u043B\u0435\u043A",
  //ba
  "\u043C\u0430\u0441\u0441\u0435\u0445\u043A \u043C\u0430\u04CF\u0430\u043D \u0445\u0438\u043B\u0430\u0440",
  "\u043C\u044A\u043D\u043E\u0433\u043E\u0441\u044A\u043C\uA651\u0441\u043B\u0438\u0465",
  //cu
  "\u043D\u0435\u0430\u0434\u043D\u0430\u0437\u043D\u0430\u0447\u043D\u0430\u0441\u0446\u044C",
  //be
  "\u043D\u0435\u0430\u0434\u043D\u0430\u0437\u043D\u0430\u0447\u043D\u0430\u0441\u044C\u0446\u044C",
  //be_x_old
  "\u043D\u0435\u043E\u0434\u043D\u043E\u0437\u043D\u0430\u0447\u043D\u043E\u0441\u0442\u044C",
  //ru
  "\u043E\u043B\u043E\u043D \u0443\u0434\u0445\u0430\u0442\u0430\u0439",
  //bxr
  "\u043F\u043E\u0458\u0430\u0441\u043D\u0443\u0432\u0430\u045A\u0435",
  //mk
  "\u043F\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u0435",
  //bg
  "\u0441\u0430 \u0448\u0443\u043C\u0443\u0434 \u043C\u0430\u043D\u0430\u0432\u0430\u043B",
  //lez
  "\u0441\u0430\u043B\u0430\u0430 \u0443\u0442\u0433\u0430\u0442\u0430\u0439",
  //mn
  "\u0441\u0443\u043E\u043B\u0442\u0430\u043B\u0430\u0440",
  //sah
  "\u0442\u0435\u043A\u043C\u0430\u0430\u043D\u0438\u0441\u0438\u0437\u0434\u0438\u043A",
  //ky
  "\u0446\u043E \u043C\u0430\u0433\u0456\u043D\u0430 \u0433\u0443\u0440\u0435\u0431",
  //av
  "\u0447\u0435\u043F\u0435\u0440\u0443\u0448\u043A\u0430",
  //rue
  "\u0447\u043E\u043B\u0445\u0430\u043B\u043B\u0430",
  //ce
  "\u0448\u0443\u043A\u043E \u043E\u043D\u0447\u044B\u043A\u0442\u044B\u043C\u0430\u0448-\u0432\u043B\u0430\u043A",
  //mhr
  "\u10DB\u10E0\u10D0\u10D5\u10D0\u10DA\u10DB\u10DC\u10D8\u10E8\u10D5\u10DC\u10D4\u10DA\u10DD\u10D5\u10D0\u10DC\u10D8",
  //ka
  "\u0562\u0561\u0566\u0574\u056B\u0574\u0561\u057D\u057F\u0578\u0582\u0569\u056B\u0582\u0576",
  //hyw
  "\u0562\u0561\u0566\u0574\u056B\u0574\u0561\u057D\u057F\u0578\u0582\u0569\u0575\u0578\u0582\u0576",
  //hy
  "\u05D1\u05D0\u05D3\u05D9\u05D9\u05D8\u05DF",
  //yi
  "\u05E4\u05D9\u05E8\u05D5\u05E9\u05D5\u05E0\u05D9\u05DD",
  //he
  "\u0627\u0628\u0647\u0627\u0645\u200C\u0632\u062F\u0627\u06CC\u06CC",
  //fa
  "\u062A\u0648\u0636\u064A\u062D",
  //ar, arz
  "\u062F\u0642\u06CC\u0642\u0644\u0634\u062F\u06CC\u0631\u0645\u0647",
  //azb
  "\u0695\u0648\u0648\u0646\u06A9\u0631\u062F\u0646\u06D5\u0648\u06D5",
  //ckb
  "\u0633\u0644\u062C\u0647\u0627\u0626\u067E",
  //sd
  "\u0636\u062F \u0627\u0628\u06C1\u0627\u0645",
  //ur
  "\u06AF\u062C\u06AF\u062C\u06CC \u0628\u06CC\u0631\u06CC",
  //mzn
  "\u0646\u0627\u0645\u0628\u0647\u0645\u06D0\u062F\u0646\u0647",
  //ps
  "\u1218\u1295\u1273",
  //am
  "\u0905\u0938\u094D\u092A\u0937\u094D\u091F\u0924\u093E",
  //ne
  "\u092C\u0939\u0941\u0905\u0930\u094D\u0925\u0940",
  //bh
  "\u092C\u0939\u0941\u0935\u093F\u0915\u0932\u094D\u092A\u0940 \u0936\u092C\u094D\u0926",
  //hi
  "\u09A6\u09CD\u09AC\u09CD\u09AF\u09B0\u09CD\u09A5\u09A4\u09BE \u09A8\u09BF\u09B0\u09B8\u09A8",
  //bn
  "\u0A17\u0A41\u0A70\u0A1D\u0A32-\u0A16\u0A4B\u0A32\u0A4D\u0A39",
  //pa
  "\u0AB8\u0A82\u0AA6\u0ABF\u0A97\u0ACD\u0AA7 \u0AB6\u0AC0\u0AB0\u0ACD\u0AB7\u0A95",
  //gu
  "\u0BAA\u0B95\u0BCD\u0B95\u0BB5\u0BB4\u0BBF \u0BA8\u0BC6\u0BB1\u0BBF\u0BAA\u0BCD\u0BAA\u0B9F\u0BC1\u0BA4\u0BCD\u0BA4\u0BB2\u0BCD",
  //ta
  "\u0C05\u0C2F\u0C4B\u0C2E\u0C2F \u0C28\u0C3F\u0C35\u0C43\u0C24\u0C4D\u0C24\u0C3F",
  //te
  "\u0CA6\u0CCD\u0CB5\u0C82\u0CA6\u0CCD\u0CB5 \u0CA8\u0CBF\u0CB5\u0CBE\u0CB0\u0CA3\u0CC6",
  //kn
  "\u0D35\u0D3F\u0D35\u0D15\u0D4D\u0D37\u0D15\u0D7E",
  //ml
  "\u0DC0\u0D9A\u0DCA\u200D\u0DBB\u0DDD\u0DAD\u0DCA\u0DAD\u0DD2",
  //si
  "\u0E41\u0E01\u0E49\u0E04\u0E27\u0E32\u0E21\u0E01\u0E33\u0E01\u0E27\u0E21",
  //th
  "\u101E\u1036\u1010\u1030\u1000\u103C\u1031\u102C\u1004\u103A\u1038\u1000\u103D\u1032",
  //my
  "\u101E\u1035\u1004\u103A\u1019\u102D\u1030\u107C\u103A \u1010\u1030\u107C\u103A\u1088\u1011\u1085\u101D\u103A\u1015\u1085\u1075\u103A\u1087",
  "\u178E\u17C2\u1793\u17B6\u17C6",
  //km
  "\u17A2\u179F\u1784\u17D2\u179F\u17D0\u1799\u1780\u1798\u17D2\u1798",
  "\uB3D9\uC74C\uC774\uC758",
  //ko
  "\u6264\u6E05\u695A",
  //gan
  "\u641E\u6E05\u695A",
  //zh_yue
  "\u66D6\u6627\u3055\u56DE\u907F",
  //ja
  "\u6D88\u6B67\u4E49",
  //zh
  "\u91CB\u7FA9",
  //zh_classical
  "gestion dj'om\xF2nim",
  //pms
  "sut'ichana qillqa"
  //qu
  // 'z', //vep
  // 'သဵင်မိူၼ် တူၼ်ႈထႅဝ်ပႅၵ်ႇ', //shn
];

var disambig_titles = [
  "disambiguation",
  //en
  "homonymie",
  //fr
  "\u062A\u0648\u0636\u064A\u062D",
  //ar
  "desambigua\xE7\xE3o",
  //pt
  "Begriffskl\xE4rung",
  //de
  "disambigua",
  //it
  "\u66D6\u6627\u3055\u56DE\u907F",
  //ja
  "\u6D88\u6B67\u7FA9",
  //zh
  "\u641E\u6E05\u695A",
  //zh-yue
  "\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
  //ru
  "\u0627\u0628\u0647\u0627\u0645\u200C\u0632\u062F\u0627\u06CC\u06CC",
  //fa
  "\u062F \u0627\u0628\u06C1\u0627\u0645",
  //ur
  "\uB3D9\uC74C\uC774\uC758",
  //ko
  "dubbelsinnig",
  //af
  "\u0561\u0575\u056C \u056F\u056B\u0580\u0561\u057C\u0578\u0582\u0574\u0576\u0565\u0580",
  //hy
  "ujednoznacznienie"
  //pl
];

var images = [
  "file",
  //en
  "image",
  //en
  "archivo",
  //es
  "att\u0113ls",
  //lv
  "berkas",
  //id
  "bestand",
  //nl
  "datei",
  //de
  "dosiero",
  //eo
  "dosya",
  //lad
  "f\xE1jl",
  //hu
  "fasciculus",
  //la
  "fichier",
  //fr
  "fil",
  //da
  "fitxategi",
  //eu
  "fitxer",
  //ca
  "gambar",
  //su
  "imagem",
  //pt
  "imej",
  //ms
  "immagine",
  //it
  "larawan",
  //tl
  "l\xEAer",
  //af
  "picha",
  //sw
  "plik",
  //pl
  "restr",
  //br
  "slika",
  //bs
  "w\xEAne",
  //ku
  "wobraz",
  //dsb
  "\u0432\u044B\u044F\u0432\u0430",
  //be
  "\u043F\u043E\u0434\u0430\u0442\u043E\u0442\u0435\u043A\u0430",
  //mk
  "\u0441\u043B\u0438\u043A\u0430",
  //sr
  "\u0444\u0430\u0439\u043B",
  //ru
  "\u10E1\u10E3\u10E0\u10D0\u10D7\u10D8",
  //ka
  "\u057A\u0561\u057F\u056F\u0565\u0580",
  //hy
  "\u05E7\u05D5\u05D1\u05E5",
  //he
  "\u067E\u0631\u0648\u0646\u062F\u0647",
  //fa
  "\u062F\u0648\u062A\u0646\u0647",
  //ps
  "\u0645\u0644\u0641",
  //ar
  "\u0648\u06CE\u0646\u06D5",
  //ckb
  "\u091A\u093F\u0924\u094D\u0930",
  //hi
  "\u0E44\u0E1F\u0E25\u0E4C",
  //th
  "\uD30C\uC77C",
  //ko
  "\u30D5\u30A1\u30A4\u30EB"
  //ja
];

var stubs = [
  "abo\xE7",
  "ahurhire",
  "aizmetnis",
  "amud",
  "avixo de spigaso",
  // 'begin',
  "beginnetje",
  "bibarilo",
  "borrador",
  "bu\xE1ng-n\xE0ng-h\xE2",
  "bun",
  "buntato",
  "c-supranu",
  "cahrot",
  "chala",
  "choutchette",
  "ciot",
  "csonk",
  "cung",
  "danvez pennad",
  "djermon",
  "\xE9bauche",
  "\xE9beuche",
  "eb\xF2ch",
  "\xE9d\xE9nt\u1EA1",
  "eginyn",
  "\u1EB9\u0300k\xFAnr\u1EB9\u0301r\u1EB9\u0301",
  "en progreso",
  "entamu",
  "esbo\xE7o",
  "esborrany",
  "esb\xF2s",
  "esbozo",
  "\u011Dermo",
  "gumud",
  "\u02BB\u014Dmuku",
  "junj",
  "klado",
  "maramara",
  "mayele",
  "mbegu",
  "mrva",
  "na mulno",
  "nadabeigts rakst\u012B\u0146s",
  "nalta",
  "narcce",
  "pah\xFDl",
  "pecietta",
  "ph\xED",
  "pondok",
  "por mejoral",
  "potu\u02BBi",
  "pungol",
  "qaralama",
  "rabisco",
  "rancangan",
  "rintisan",
  "saadjie",
  "saha",
  "sbozz",
  "sid",
  "s\xEDol",
  "\u015Fitil",
  "sjtumpke",
  "skizz",
  "skizze",
  "\u0161krbina",
  "s\u01A1 khai",
  "spire",
  "stipula",
  "stob",
  "stobbe",
  // 'stock',
  "stompje",
  "stub",
  "stubben",
  "stubbi",
  "stubbur",
  "stump",
  "stumpen",
  "stycce",
  "suli",
  "taslak",
  "taslaq",
  "tunas",
  "tur\xF3k",
  "tynk\xE4",
  // 'u začetku',
  "vangovango",
  "vernu\u015Fte",
  "v\xFDhonok",
  "xinnoo",
  "zarodk",
  "zirriborroa",
  "\u03B5\u03C0\u03AD\u03BA\u03C4\u03B1\u03C3\u03B7",
  "\u04D9\u0499\u0435\u0440\u043B\u04D9\u043C\u04D9",
  "\u0437\u0430\u0433\u043E\u0442\u043E\u0432\u043A\u0430",
  "\u043A\u0435\u0440\u0444",
  "\u043A\u0435\u0447\u0434\u0430\u0440",
  "\u043A\u043B\u0438\u0446\u0430",
  "\u043A\u044A\xE6\u0440\u0442\u0442",
  "\u043A\u044C\u0443\u0440\u0445\u044C",
  "\u043C\u04D9\u043A\u0430\u043B\u04D9 \u0442\u04E9\u043F\u0447\u0435\u0433\u0435",
  "\u043C\u044A\u043D\u0438\u0447\u0435",
  "\u043D\u0430\u043A\u0456\u0434",
  "\u043D\u0454\uA641\u0430\u0432\u0440\u044C\u0448\u0454\u043D\u044A \u0447\u043B\u0463\u043D\u044A",
  "\u043D\u0438\u043A\u0443\u043B\u0435\u0446",
  "\u043E\u043C\u043E\u043E\u043D",
  "\u0441\u0442\u044B\u0440\u0436\u0435\u043D\u044C",
  "\u0445\u0443\u0440\u0434",
  "\u0445\u04CF\u0430\u0434\u0443\u0440\u0443\u043D\u0436\u043E",
  "\u10D4\u10E1\u10D9\u10D8\u10D6\u10D8",
  "\u1218\u12CB\u1245\u122D",
  "\u1218\u12CB\u1255\u122D",
  "\u0905\u092A\u0942\u0930\u094D\u0923\u0932\u0947\u0916\u0903",
  "\u0906\u0927\u093E\u0930",
  "\u0920\u0941\u091F\u094B",
  "\u0927\u093E\u0915\u094D\u091F\u0947\u0902 \u092A\u093E\u0928",
  "\u0935\u093F\u0938\u094D\u0924\u093E\u0930",
  "\u0985\u09B8\u09AE\u09CD\u09AA\u09C2\u09B0\u09CD\u09A3",
  "\u09AA\u09CB\u0996\u09BE\u09B2\u09BF",
  "\u0AB8\u0ACD\u0A9F\u0AAC",
  "\u0B05\u0B27\u0B3E\u0B17\u0B22\u0B3C\u0B3E",
  "\u0B95\u0BC1\u0BB1\u0BC1\u0B99\u0BCD\u0B95\u0B9F\u0BCD\u0B9F\u0BC1\u0BB0\u0BC8",
  "\u0C2E\u0C4A\u0C32\u0C15",
  "\u0C8E\u0CB2\u0CCD\u0CAF",
  "\u0C9A\u0CC1\u0C9F\u0CC1\u0C95\u0CC1",
  "\u0D05\u0D2A\u0D42\u0D7C\u0D23\u0D4D\u0D23\u0D02",
  "\u0D85\u0D82\u0D9A\u0DD4\u0DBB\u0DBA",
  "\u0E42\u0E04\u0E23\u0E07",
  "\u0F46\u0F0B\u0F58\u0F72\u0F0B\u0F5A\u0F44\u0F0B\u0F56",
  "\u17A2\u178F\u17D2\u1790\u1794\u1791\u1781\u17D2\u179B\u17B8\u1798\u17B7\u1793\u1796\u17C1\u1789\u179B\u17C1\u1789",
  "\uD1A0\uB9C9\uAE00",
  "\u6954",
  "\u82BB\u6587"
];

var infoboxes = [
  "infobox",
  //en
  "amatl",
  "anfo",
  //mwl
  "anu\u0101mapa",
  //haw
  "bilgi kutusu",
  //tr
  "bilgi",
  //tr
  "bilgiquti",
  //uz
  "boaty fampahalalana",
  "boaty",
  //mg
  "boestkelaoui\xF1",
  //br
  "bosca",
  //ga
  "capsa",
  //la
  "diehtok\xE1ssa",
  //se
  "faktamall",
  //sv
  "ficha",
  //es
  "generalni",
  //hr
  "gwybodlen3",
  //cy
  "h\u1ED9p th\xF4ng tin",
  "info",
  //pt
  "infoboesse 2",
  "infobokis",
  //tpi
  "infoboks",
  //da
  "infobox deleted",
  "infobox generic",
  "infobox generiek",
  "infochascha",
  //rm
  "infoka\u0161\u0107ik",
  //dsb
  "infokast",
  //et
  "infokutija",
  //bs
  "infolentel\u0117",
  //lt
  "infookvir",
  "infopolje",
  //sl
  "informkesto",
  //eo
  "infoschede",
  "infoskreine",
  //ltg
  "infotaula",
  //eu
  "inligtingskas",
  "inligtingskas3",
  //af
  "inligtingskas4",
  //af
  "kishtey fys",
  "kotak info",
  "kotak",
  //su
  "m\u0259lumat qutusu",
  "simple box",
  "tertcita tanxe",
  "tertcita",
  //jbo
  "ti\xE4tuloov\xE1",
  "tietolaatikko",
  //fi
  "wd bosca sonra\xED",
  "yerle\u015Fim bilgi kutusu",
  "ynfoboks generyk",
  "ynfoboks",
  //fy
  "\u03C0\u03BB\u03B1\u03AF\u03C3\u03B9\u03BF \u03C0\u03BB\u03B7\u03C1\u03BF\u03C6\u03BF\u03C1\u03B9\u03CE\u03BD",
  "\u03C0\u03BB\u03B1\u03AF\u03C3\u03B9\u03BF",
  //el
  "\u0430\u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430",
  //ab
  "\u0430\u04A5\u0430",
  //mhr
  "\u0438\u043D\u0444\u043E\u0431\u043E\u043A\u0441",
  //kk
  "\u0438\u043D\u0444\u043E\u043A\u0443\u0442\u0438\u0458\u0430",
  //sr
  "\u0438\u043D\u0444\u043E\u043A\u0443\u0442\u0438\u044F",
  //bg
  "\u0456\u043D\u0444\u043E\u0431\u043E\u043A\u0441",
  //rue
  "\u043A\u0430\u043D\u0430\u0434\u0441\u043A\u0438\u0439",
  "\u043A\u0430\u0440\u0442\u043A\u0430",
  //be
  "\u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430",
  //ru
  "\u043A\u0430\u0440\u0442\u043E\u0447\u043A\u04302",
  //mdf
  "\u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430\u0440\u0443\u0441",
  //ba
  "\u043A\u0430\u0440\u0442\u0443\u0448",
  //koi
  "\u049B\u0443\u0442\u0442\u04E3",
  //tg
  "\u10D8\u10DC\u10E4\u10DD\u10D3\u10D0\u10E4\u10D0",
  //ka
  "\u057F\u0565\u0572\u0565\u056F\u0561\u0584\u0561\u0580\u057F",
  //hy
  "\u05EA\u05D1\u05E0\u05D9\u05EA",
  //he
  "\u0628\u0637\u0627\u0642\u0629",
  //ar
  "\u0684\u0627\u06BB\u062E\u0627\u0646\u0648",
  //sd
  "\u062E\u0627\u0646\u06C1",
  //ur
  "\u0644\u063A\u0629",
  "\u0645\u0639\u0644\u0648\u0657\u0645\u0627\u062A \u0688\u064E\u0628\u06C1\u0655",
  "\u091C\u094D\u091E\u093E\u0928\u0938\u0928\u094D\u0926\u0942\u0915",
  //hi
  "\u09A4\u09A5\u09CD\u09AF\u099B\u0995",
  //bn
  "\u0A1C\u0A3E\u0A23\u0A15\u0A3E\u0A30\u0A40\u0A21\u0A71\u0A2C\u0A3E",
  //pa
  "\u0C38\u0C2E\u0C3E\u0C1A\u0C3E\u0C30\u0C2A\u0C46\u0C1F\u0C4D\u0C1F\u0C46",
  //te
  "\u0DAD\u0DDC\u0DBB\u0DAD\u0DD4\u0DBB\u0DD4\u0D9A\u0DDC\u0DA7\u0DD4\u0DC0",
  //si
  "\u0E01\u0E25\u0E48\u0E2D\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25",
  //th
  "\u0E81\u0EC8\u0EAD\u0E87\u0E82\u0ECD\u0EC9\u0EA1\u0EB9\u0E99",
  "\u1794\u17D2\u179A\u17A2\u1794\u17CB\u1796\u17D0\u178F\u17CC\u1798\u17B6\u1793",
  //km
  "\uC815\uBCF4\uC0C1\uC790",
  //ko
  "\u660E\u7D30"
  //zh_yue
];

var redirects = [
  "aanstuur",
  //af
  "aastiurey",
  "adkas",
  //br
  "ailgyfeirio",
  "alidirekto",
  "alih",
  //id
  "a\xFDdaw",
  "baw-ing",
  "beral\xEEkirin",
  //ku
  "birzuzendu",
  "\u0111\u1ED5i h\u01B0\u1EDBng \u0111\u1EBFn \u0111\xE2y",
  "doorverwijzing",
  //nl
  "header",
  "i\u0307stiqam\u0259tl\u0259ndirm\u0259",
  "lencong",
  //ms
  "ohjaa t\xE4nne",
  "ohjaus",
  "omdirigering",
  //no
  "p\u0101radres\u0101cija",
  "patrz",
  //pl
  "p\u0159esm\u011Brov\xE1n\xED",
  "p\u0159esm\u011Bruj",
  "preusmeritev",
  "preusmjerava",
  "preusmjerenje",
  "preusmjeri",
  //hr
  "przekierowanie",
  "redir",
  "redirecci\xF3",
  "redireccion",
  "redirecci\xF3n",
  //es
  "redirecionamento",
  //pt
  "redirect",
  //en
  "redirect3",
  "redirection",
  //fr
  "redirige aqu\xED",
  "redirige",
  "redirixe equ\xED",
  "rindirizz",
  "rinvia",
  //it
  "stivre deike",
  "suunamine",
  "tilv\xEDsun",
  "trimite",
  "uudelleenohjaus",
  "weiterleitung",
  //de
  "weiterleitungshinweis",
  "yo\u02BBnaltirish",
  "y\xF6nlendi\u0307r",
  "y\xF6nlendi\u0307rme",
  //tr
  "\u03B1\u03BD\u03B1\u03BA\u03B1\u03C4\u03B5\u03C5\u03B8\u03C5\u03BD\u03C3\u03B7",
  //el
  "\u0430\u0439\u0434\u0430\u0443",
  //kk
  "\u0431\u0430\u0433\u044B\u0442\u0442\u0430\u043C\u0430",
  "\u0431\u0443\u0441\u0441\u0438\u043D\u0430\u0431\u0438",
  "\u0434\u04CF\u0430\u0441\u0430\u0445\u044C\u0430\u0436\u043E\u0440\u0433",
  "\u043E\u0442 \u043F\u0440\u0435\u043D\u0430\u0441\u043E\u0447\u0432\u0430\u043D\u0435",
  "\u043F\u0435\u0440\u0430\u043D\u0430\u043A\u0456\u0440\u0430\u0432\u0430\u043D\u043D\u0435",
  "\u043F\u0435\u0440\u0430\u043D\u0430\u043A\u0456\u0440\u0430\u0432\u0430\u043D\u044C\u043D\u0435",
  "\u043F\u0435\u0440\u0430\u043D\u0430\u043A\u0456\u0440\u043E\u045E\u0432\u0430\u0435\u0446\u0446\u0430 \u0441\u044E\u0434\u044B",
  "\u043F\u0435\u0440\u0435\u043D\u0430\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435",
  //ru
  "\u043F\u0435\u0440\u0435\u043D\u0430\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043D\u044F",
  //uk
  "\u043F\u0435\u0440\u0435\u043D\u0430\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E",
  "\u043F\u0440\u0435\u043D\u0430\u0441\u043E\u0447\u0443\u0432\u0430\u045A\u0435",
  //mk
  "\u043F\u0440\u0435\u0443\u0441\u043C\u0435\u0440\u0430\u0432\u0430 ",
  "\u043F\u0440\u0435\u0443\u0441\u043C\u0435\u0440\u0438",
  //sr
  "\u043F\u0440\u0435\u0443\u0441\u043C\u0458\u0435\u0440\u0438",
  "\u0440\u0430\u0432\u043E\u043D\u0430\u043A\u0443\u043D\u04E3",
  "\u05D5\u05D5\u05D9\u05D9\u05D8\u05E2\u05E8\u05E4\u05D9\u05E8\u05DF",
  //yi
  "\u062A\u062D\u0648\u064A\u0644",
  //ar
  "\u062A\u063A\u06CC\u06CC\u0631_\u0645\u0633\u06CC\u0631",
  "\u062A\u063A\u06CC\u06CC\u0631\u0645\u0633\u06CC\u0631",
  //fa
  "\u0631\u062C\u0648\u0639 \u0645\u06A9\u0631\u0631",
  //ur
  "\u0631\u062C\u0648\u0639_\u0645\u06A9\u0631\u0631",
  //ur
  "\u0905\u0928\u0941\u092A\u094D\u0930\u0947\u0937\u093F\u0924",
  //hi
  "\u092A\u0941\u0928\u0930\u094D\u0928\u093F\u0930\u094D\u0926\u0947\u0936\u0928",
  //hi
  "\u09AA\u09C1\u09A8\u09A8\u09BF\u09B0\u09CD\u09A6\u09C7\u09B6",
  //bn
  "\u09AA\u09C1\u09A8\u09B0\u09CD\u09A8\u09BF\u09B0\u09CD\u09A6\u09C7\u09B6",
  "\u0DBA\u0DC5\u0DD2\u0DBA\u0DDC\u0DB8\u0DD4\u0DC0",
  "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E17\u0E32\u0E07",
  "\u1794\u17D2\u178F\u17BC\u179A\u1791\u17B8\u178F\u17B6\u17C6\u1784\u1791\u17C5",
  //km
  "\uB2E4\uB978 \uB73B \uB118\uC5B4\uC634",
  "\u30EA\u30C0\u30A4\u30EC\u30AF\u30C8",
  //ja
  "\u8DF3\u8F49",
  "\u8EE2\u9001",
  //ja
  "\u91CD\u5B9A\u5411"
  //zh
];

var references = [
  "references",
  "reference",
  "einzelnachweise",
  "referencias",
  "r\xE9f\xE9rences",
  "notes et r\xE9f\xE9rences",
  "\u811A\u6CE8",
  "referenser",
  "bronnen",
  "\u043F\u0440\u0438\u043C\u0435\u0447\u0430\u043D\u0438\u044F"
];

var latLngs = [
  ["latitude", "longitude"],
  //english
  ["lat", "lng"],
  ["breitengrad", "l\xE4ngengrad"],
  //german
  ["latitud", "longitud"],
  //spanish
  ["zem\u011Bpisn\xE1 \u0161\xED\u0159ka", "zem\u011Bpisn\xE1 d\xE9lka"],
  //czech
  ["\u0448\u0438\u0440", "\u0434\u043E\u043B\u0433"]
  //russian
];

const escapeStr = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const alternation = (list) => list.map(escapeStr).join("|");
const compile = function(world) {
  const i18n = world.i18n;
  return {
    // '#REDIRECT [[Foo]]'
    redirectReg: new RegExp("^[ \n	]*?#(" + alternation(i18n.redirects) + ") *?(\\[\\[.{2,180}?\\]\\])", "i"),
    // '[[Category:Foo]]'
    catReg: new RegExp("\\[\\[(" + alternation(i18n.categories) + "):(.{2,178}?)]](w{0,10})", "gi"),
    catRemoveReg: new RegExp("^\\[\\[:?(" + alternation(i18n.categories) + "):", "gi"),
    // 'Foo (disambiguation)' page titles
    disambigTitleReg: new RegExp(". \\((" + alternation(i18n.disambig_titles) + ")\\)$", "i"),
    disambigTemplates: new Set(i18n.disambig_templates),
    // '[[File:Foo.jpg]]'
    fileReg: new RegExp("(" + alternation(i18n.images) + "):", "i"),
    fileNamespaceReg: new RegExp("^(?:" + alternation(i18n.images) + "):", "i"),
    imageFileReg: new RegExp("(" + alternation(i18n.images) + "):(.+?)[\\||\\]]", "iu"),
    // known infobox template names, with i18n prefix forms like 'infobox_person'
    infoboxReg: new RegExp("^(subst.)?(" + alternation(i18n.infoboxes) + ")(?=:| |\n|$)", "i"),
    infoboxTemplates: /* @__PURE__ */ new Set([...Object.keys(world.meta.infoboxes), ...i18n.infoboxes]),
    stubs: new Set(i18n.stubs)
  };
};

const numberReg = /-?[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?/;
const parseNumber = (text = "") => {
  const str = text.replace(/−/g, "-");
  const match = str.match(numberReg);
  if (!match) {
    return null;
  }
  const num = Number(match[0].replace(/,/g, ""));
  return Number.isFinite(num) ? num : null;
};

const display = {
  infobox: "block",
  hatnote: "block",
  gallery: "block",
  "election box": "block",
  "game log section": "block",
  "mma record start": "block",
  "nba coach statistics": "block",
  "nba player statistics": "block",
  "nba roster statistics": "block",
  // lists that render as a <div> - collapsible list also covers ubl and ublist, plainlist covers flatlist
  "collapsible list": "block",
  plainlist: "block",
  hlist: "block",
  // boxes we do not parse, confirmed by scripts/inline-block against Wikipedia's rendering
  "authority control": "block",
  navbox: "block",
  navboxes: "block",
  refbegin: "block",
  listen: "block",
  "chess diagram": "block",
  "image label small": "block",
  // maintenance and message boxes
  "more citations needed": "block",
  "multiple issues": "block",
  notability: "block",
  "original research": "block",
  "primary sources": "block",
  "unreliable sources": "block",
  "external links": "block",
  "expand list": "block",
  disambiguation: "block",
  tmbox: "block",
  imbox: "block",
  "redirect shell": "block",
  "rcat shell": "block",
  // hatnotes we have no handler for
  further2: "block",
  redirect2: "block",
  "about-distinguish2": "block",
  "category main article": "block",
  "category explanation": "block",
  // sister-project and identifier boxes
  wikiquote: "block",
  wikivoyage: "block",
  wiktionary: "block",
  "portal bar": "block",
  taxonbar: "block",
  "related articles": "block",
  // layout - center and align are text-only handlers, so they are not here
  "col-begin": "block",
  "horizontal list": "block",
  "hidden begin": "block",
  "paragraph break": "block",
  pb: "block",
  sidebar: "block",
  "toc right": "block",
  "multiple image": "block",
  "image frame": "block",
  "image label begin": "block",
  "map caption": "block",
  "succession box": "block",
  tracklist: "block",
  notelist: "block",
  "chess notation": "block",
  "clear left": "block",
  "geographic location": "block",
  "us census population": "block",
  // visible, though it renders no text
  chem: "inline"
};

const makeWorld = function() {
  const world = {
    templates,
    // how a template sits on the page, by kind or name - a built-in otherwise says so by the folder it ships in
    display,
    meta: {
      languages: languages$1,
      namespaces: namespaceNames,
      projects: aliases$4,
      interwiki,
      infoboxes: infoboxes$1
      // ipac,
    },
    i18n: {
      categories: categories,
      disambig_templates: disambig_templates,
      disambig_titles: disambig_titles,
      images: images,
      infoboxes: infoboxes,
      latLngs: latLngs,
      redirects: redirects,
      references: references,
      stubs: stubs
    },
    parsers: {
      number: parseNumber,
      date: parseDate
    },
    _cached: {},
    // re-derive every compiled regex/set - call after changing world data
    rebuild() {
      this._cached = compile(this);
    }
  };
  world.rebuild();
  return world;
};
const defaultWorld = makeWorld();
setDefaultWorld(defaultWorld);

const startReg = /^infobox /i;
const endReg = / infobox$/i;
const yearIn = /^year in [A-Z]/i;
const isInfobox = function(name) {
  if (defaultWorld._cached.infoboxTemplates.has(name)) {
    return true;
  }
  if (defaultWorld._cached.infoboxReg.test(name)) {
    return true;
  }
  if (startReg.test(name) || endReg.test(name)) {
    return true;
  }
  if (yearIn.test(name)) {
    return true;
  }
  return false;
};
const infoboxType = (name) => {
  const normalized = fmtName(name);
  return normalized.replace(defaultWorld._cached.infoboxReg, "").trim();
};

const isBlock$1 = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && typeof value.wiki === "string";
const dataJson = (value, size) => {
  if (Array.isArray(value)) {
    return value.map((v) => dataJson(v, size));
  }
  if (isBlock$1(value)) {
    return new Block(value).json(size);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, dataJson(v, size)]));
  }
  return value;
};
const dataLinks = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap(dataLinks);
  }
  if (isBlock$1(value)) {
    return value.links || [];
  }
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(dataLinks);
  }
  return [];
};

const templateJson = (data, size) => {
  const json = { template: data.template, kind: data.kind };
  if ("format" in data && data.format) {
    json.format = data.format;
  }
  json.display = data.display;
  if ("name" in data && data.name !== void 0) {
    json.name = data.name;
  }
  if ("group" in data && data.group !== void 0) {
    json.group = data.group;
  }
  json.text = data.text;
  json.data = data.data === null || data.data === void 0 ? data.data : dataJson(data.data, size);
  if (size === "xl") {
    json.wiki = data.wiki;
  }
  return json;
};

const readCoordinate = (box, prefix, directions, limit, separator) => {
  const field = (suffix) => box.get(prefix + separator + suffix)?.text().trim() || "";
  const degrees = field("d");
  if (!degrees) {
    return null;
  }
  const d = Number(degrees);
  const m = Number(field("m"));
  const s = Number(field("s"));
  const hemisphere = field(directions).toLowerCase();
  if (![d, m, s].every(Number.isFinite) || m < 0 || m >= 60 || s < 0 || s >= 60) {
    return null;
  }
  if (hemisphere && (hemisphere.length !== 1 || !directions.includes(hemisphere))) {
    return null;
  }
  const value = Math.abs(d) + m / 60 + s / 3600;
  if (value > limit) {
    return null;
  }
  const negative = hemisphere ? hemisphere === "s" || hemisphere === "w" : d < 0;
  return negative ? -value : value;
};
const dmsCoordinates = (box) => {
  const separators = ["", "_"];
  for (let i = 0; i < separators.length; i += 1) {
    const separator = separators[i];
    const lat = readCoordinate(box, "lat", "ns", 90, separator);
    const lon = readCoordinate(box, "long", "ew", 180, separator);
    if (lat !== null && lon !== null) {
      return { template: "infobox/lat-long", lat, lon };
    }
  }
  return null;
};

const toNumber = (text = "") => defaultWorld.parsers.number(text);
const toDate = (text = "") => defaultWorld.parsers.date(text);
const toPage = (block) => {
  const link = block?.links().find((l) => l.type() === "internal");
  return link ? link.page() : null;
};
const toPageOrText = (block) => {
  if (!block) {
    return null;
  }
  return toPage(block) ?? block.text();
};

const imgProperties = [
  "image",
  "image2",
  "logo",
  "image_skyline",
  "image_flag",
  "image_coat",
  "image_file",
  "\u753B\u50CF",
  // maps are a last-resort - a flag beats a locator-map
  "image_map",
  "image_map2"
];
const splitFiles = function(wiki) {
  const namespace = defaultWorld._cached.fileNamespaceReg;
  const files = nested_find(wiki).filter((str) => namespace.test(str.replace(/^\[\[\s*/, "")));
  return files.length > 0 ? files : [wiki];
};
class Infobox {
  #data;
  #info;
  constructor(data, info = defaults$2) {
    this.#data = data;
    this.#info = info;
  }
  type() {
    return infoboxType(this.#data.template);
  }
  get kind() {
    return this.#data.kind;
  }
  get display() {
    return this.#data.display;
  }
  links() {
    return Links.from(this.getAll(Object.keys(this.#data.data)).flatMap((block) => block.links()));
  }
  // first key that exists, when given several
  get(input) {
    return this.getAll([input].flat())[0];
  }
  getFirst(choices) {
    return this.get(choices);
  }
  getAll(choices) {
    const values = choices.flatMap((key) => {
      if (typeof key !== "string") {
        return [];
      }
      const value = this.#data.data[normalizeKey(key)];
      return value ?? [];
    });
    return Blocks.from(values.map((value) => new Block(value)));
  }
  // sorta-typed accessors - plain values instead of a Block, null when missing
  getText(prop) {
    return this.get(prop)?.text() ?? null;
  }
  getNumber(prop) {
    return toNumber(this.getText(prop) || "");
  }
  getDate(prop) {
    return toDate(this.getText(prop) || "");
  }
  getPage(prop) {
    return toPage(this.get(prop));
  }
  getPageOrText(prop) {
    return toPageOrText(this.get(prop));
  }
  images() {
    const properties = imgProperties.filter((key) => this.get(key));
    const images = properties.flatMap((key) => {
      const files = splitFiles(this.get(key)?.wikitext() || "");
      return files.map((wiki) => [key, wiki]);
    }).map(([key, wiki]) => {
      const caption = this.get(key === "image2" ? "caption2" : "caption");
      const image = parseImgString(wiki, this.#info);
      if (!image) {
        return null;
      }
      if (caption) {
        image.caption = caption.json("xl");
      }
      return new Image(image, this.#info);
    }).filter(Boolean);
    return Images.from(images);
  }
  image() {
    return this.images()[0];
  }
  text() {
    return "";
  }
  json(size = "lg") {
    return templateJson(this.#data, size);
  }
  wikitext() {
    return this.#data.wiki || "";
  }
  coordinates() {
    const latLngs = defaultWorld.i18n.latLngs;
    for (let i = 0; i < latLngs.length; i += 1) {
      let a = latLngs[i];
      const latText = this.get(a[0])?.text().trim();
      const lonText = this.get(a[1])?.text().trim();
      if (!latText || !lonText) {
        continue;
      }
      const lat = Number(latText);
      const lon = Number(lonText);
      if (typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && Number.isFinite(lon)) {
        return { template: "infobox/lat-long", lat, lon, wiki: this.wikitext() };
      }
    }
    const coordinates = dmsCoordinates(this);
    return coordinates ? { ...coordinates, wiki: this.wikitext() } : null;
  }
}

class Infoboxes extends WrapperArray {
  getFirst(choices) {
    return this.find((infobox) => infobox.getFirst(choices));
  }
}
wrapMethods(Infoboxes, Infobox);

const modes = {
  headings: ["none", "bare", "markdown", "wikitext"],
  lists: ["none", "bare", "full"]
};
const defaults$1 = { headings: "none", lists: "full" };
const aliases = {
  headings: { false: "none", true: "markdown", full: "markdown" },
  lists: { false: "none", true: "full" }
};
const pick = (key, val) => {
  if (val === void 0 || val === null) {
    return defaults$1[key];
  }
  const str = aliases[key][String(val)] || String(val);
  if (modes[key].includes(str)) {
    return str;
  }
  console.warn(`wtf_wikipedia: unknown text option ${key}: '${String(val)}' - using '${defaults$1[key]}'. choices are ${modes[key].join(", ")}`);
  return defaults$1[key];
};
const normalizeText = (options = {}) => {
  return {
    headings: pick("headings", options.headings),
    lists: pick("lists", options.lists)
  };
};
const renderHeading = (title, depth, mode) => {
  if (!title || mode === "none") {
    return "";
  }
  if (mode === "bare") {
    return title + ":";
  }
  if (mode === "wikitext") {
    const eq = "=".repeat(depth + 2);
    return `${eq} ${title} ${eq}`;
  }
  return `${"#".repeat(depth + 2)} ${title}`;
};

class List {
  #data;
  constructor(data) {
    this.#data = data;
  }
  get kind() {
    return "list";
  }
  lines() {
    return this.items();
  }
  items() {
    return Blocks.from(this.#data.items.map((item) => new Block(item)));
  }
  links() {
    return Links.from(this.items().flatMap((block) => block.links()));
  }
  // images inside the items - see Section.images() for the lang-aware form
  images() {
    return Images.from(this.items().flatMap((block) => block.images()));
  }
  // sorta-typed accessors - one plain value per item, null where an item has none
  getText() {
    return this.items().map((b) => b.text());
  }
  getNumber() {
    return this.items().map((b) => toNumber(b.text()));
  }
  getDate() {
    return this.items().map((b) => toDate(b.text()));
  }
  getPage() {
    return this.items().map((b) => toPage(b));
  }
  getPageOrText() {
    return this.items().map((b) => toPageOrText(b));
  }
  // { text, items } - items arrive at md
  json(size = "lg") {
    const data = () => ({ items: this.items().map((b) => b.json(size)) });
    return partJson(this.text(), size, data, this.wikitext());
  }
  // 'bare' is one item per line, 'full' keeps the bullets and numbering
  text(options) {
    const items = this.#data.items.filter((s) => s.text !== "");
    if (normalizeText(options).lists === "bare") {
      return items.map((s) => s.text.replace(/^\d+\) /, "")).join("\n");
    }
    return items.map((s) => {
      if (/^\d+\) /.test(s.text)) {
        return " " + s.text;
      }
      return " * " + s.text;
    }).join("\n");
  }
  wikitext() {
    return this.#data.wiki || "";
  }
}

class Lists extends WrapperArray {
}
wrapMethods(Lists, List);

class Reference {
  #data;
  constructor(data) {
    this.#data = data;
  }
  // the template that made it - 'cite web', 'sfn' - or null for a bare <ref>
  get kind() {
    return this.#data.kind;
  }
  // what the reference is: 'template', 'pointer' or 'text'
  get format() {
    return this.#data.format;
  }
  // every link in the citation's fields, or in a bare reference's inline text
  links() {
    return Links.from(dataLinks(this.#data.data).map((item) => new Link(item)));
  }
  text() {
    return "";
  }
  // a citation's title; a pointer's author and year, until it is resolved; the text of a text reference
  title() {
    const data = this.#data.data || {};
    if (this.#data.format === "text") {
      return data.inline?.text || "";
    }
    if (this.#data.format === "pointer" && !data.title) {
      return [data.author?.text, data.year?.text].filter((s) => s).join(" ");
    }
    return data.title?.text || "";
  }
  // the full citation a pointer refers to, found on the page by its surnames and year - or null
  source() {
    return this.#data.source ? new Reference(this.#data.source) : null;
  }
  // copy the source's fields onto a pointer, keeping the pointer's own (its page, say)
  resolve() {
    const source = this.#data.source;
    if (source && source.data) {
      Object.keys(source.data).forEach((key) => {
        if (this.#data.data[key] === void 0) {
          this.#data.data[key] = source.data[key];
        }
      });
    }
    return this;
  }
  // the sentence, list item, table cell, caption or field value this sits in - or null, for one that stands alone
  sentence() {
    return this.#data.block ? new Block(this.#data.block) : null;
  }
  // the parameter of the enclosing template this sits in - 'coach', say - or null at the top level
  field() {
    return this.#data.field ?? null;
  }
  wikitext() {
    return this.#data.wiki || "";
  }
  json(size = "lg") {
    return templateJson(this.#data, size);
  }
  static empty() {
    return new Reference({ template: "ref", kind: null, format: "text", display: "inline", wiki: "", text: "", data: {} });
  }
}

class References extends WrapperArray {
  // resolve every pointer from its source, in place
  resolve() {
    this.forEach((ref) => ref.resolve());
    return this;
  }
}
wrapMethods(References, Reference);
registry.Reference = Reference;
registry.References = References;

class Paragraph {
  #data;
  #info;
  constructor(data, info = {}) {
    this.#data = data;
    this.#info = info;
  }
  // what kind of section part this is
  get kind() {
    return "paragraph";
  }
  sentences() {
    const arr = this.#data.sentences || [];
    return Blocks.from(arr.map((s) => new Block(s)));
  }
  // inline images only - a standalone image is its own section part
  images() {
    const arr = this.#data.images || [];
    return Images.from(arr.map((i) => new Image(i, this.#info)));
  }
  links() {
    let links = [];
    this.images().forEach((i) => {
      links.push(i.links());
    });
    this.sentences().forEach((s) => {
      links.push(s.links());
    });
    return Links.from(links.flat());
  }
  text() {
    return joinSentences(this.sentences().map((s) => s.text()));
  }
  // { text, sentences, images } - sentences and inline images arrive at lg
  json(size = "lg") {
    const data = () => {
      if (!atLeast(size, "lg")) {
        return {};
      }
      return {
        sentences: this.sentences().map((sentence) => sentence.json(size)),
        images: this.images().map((image) => image.json(size))
      };
    };
    return partJson(this.text(), size, data, this.wikitext());
  }
  wikitext() {
    return this.#data.wiki;
  }
}

const emptyCell$1 = { text: "", wiki: "" };
class Table {
  #data;
  constructor(data) {
    this.#data = data;
  }
  get kind() {
    return "table";
  }
  cells() {
    let arr = [...this.#data.headers];
    this.#data.rows.forEach((row) => {
      Object.values(row).forEach((cell) => {
        arr.push(cell);
      });
    });
    return Blocks.from(arr.map((cell) => new Block(cell)));
  }
  links() {
    return Links.from(this.cells().flatMap((block) => block.links()));
  }
  images() {
    return Images.from(this.cells().flatMap((block) => block.images()));
  }
  cols() {
    const row = this.#data.rows[0];
    return Object.keys(row || {});
  }
  headers() {
    return Blocks.from(this.#data.headers.map((header) => new Block(header)));
  }
  rows() {
    return this.#data.rows.map((row) => {
      const result = {};
      Object.keys(row).forEach((key) => {
        result[key] = row[key].text || "";
      });
      const attrs = row._attrs;
      if (attrs) {
        Object.defineProperty(result, "_attrs", { value: attrs, enumerable: false });
      }
      return result;
    });
  }
  // one block per row, for the first column that exists
  get(input) {
    const cols = this.cols();
    const col = [input].flat().map(normalizeKey).find((c) => cols.includes(c));
    if (!col) {
      return Blocks.from([]);
    }
    return Blocks.from(this.#data.rows.map((row) => new Block(row[col] || emptyCell$1)));
  }
  // sorta-typed accessors - one plain value per row, null where a cell has none
  getText(col) {
    return this.get(col).map((b) => b.text());
  }
  getNumber(col) {
    return this.get(col).map((b) => toNumber(b.text()));
  }
  getDate(col) {
    return this.get(col).map((b) => toDate(b.text()));
  }
  getPage(col) {
    return this.get(col).map((b) => toPage(b));
  }
  getPageOrText(col) {
    return this.get(col).map((b) => toPageOrText(b));
  }
  // return only the requested cols
  getRows(requested) {
    const rows = this.rows();
    if (!requested) {
      return rows;
    }
    if (Array.isArray(requested)) {
      const columns = requested.map((col) => normalizeKey(col));
      return rows.map((row) => columns.map((col) => row[col]));
    }
    if (typeof requested === "string") {
      return rows.map((row) => row[normalizeKey(requested)]);
    }
    if (typeof requested === "object") {
      return rows.map((row) => {
        let result = {};
        Object.entries(requested).forEach(([key, val]) => {
          if (val) {
            let clean = normalizeKey(key);
            result[clean] = row[clean];
          }
        });
        return result;
      });
    }
    return [];
  }
  // { text, rows, headers } - rows and headers arrive at md
  json(size = "lg") {
    const data = () => {
      const toJson = (b) => new Block(b).json(size);
      const rows = this.#data.rows.map((row) => {
        const out = {};
        Object.entries(row).forEach(([k, cell]) => {
          out[k] = toJson(cell);
        });
        return out;
      });
      return { rows, headers: this.#data.headers.map(toJson) };
    };
    return partJson(this.text(), size, data, this.wikitext());
  }
  // header row, then one tab-separated line per row
  text() {
    const rows = this.#data.rows.map((row) => Object.values(row).map((cell) => cell.text).join("	"));
    const headers = (this.#data.headers || []).map((h) => h.text).join("	");
    if (headers !== "") {
      rows.unshift(headers);
    }
    return rows.join("\n");
  }
  wikitext() {
    return this.#data.wiki || "";
  }
}

class Tables extends WrapperArray {
}
wrapMethods(Tables, Table);

class Template {
  #data;
  constructor(data) {
    this.#data = data;
  }
  get type() {
    return this.#data.kind || this.#data.template.toLowerCase().replace(/_/g, " ");
  }
  get kind() {
    return this.#data.kind;
  }
  // 'block', 'inline' or 'none' - how the template sits on the page
  get display() {
    return this.#data.display;
  }
  text() {
    return this.#data.text;
  }
  // every link in the template's params
  links() {
    return Links.from(dataLinks(this.#data.data).map((link) => new Link(link)));
  }
  // a param as a Block - the first key that exists, when given several. positional params are '1', '2', ...
  get(key) {
    const data = this.#data.data || {};
    for (const k of [key].flat()) {
      const value = data[k] ?? data[normalizeKey(k)];
      const block = Array.isArray(value) ? value[0] : value;
      if (isBlock$1(block)) {
        return new Block(block);
      }
    }
    return void 0;
  }
  // the positional params - '1', '2', … in order, as Blocks. integer keys already enumerate in numeric order
  list() {
    const data = this.#data.data || {};
    const values = Object.keys(data).filter((k) => /^[0-9]+$/.test(k)).flatMap((k) => [data[k]].flat());
    return Blocks.from(values.filter(isBlock$1).map((b) => new Block(b)));
  }
  // sorta-typed accessors - plain values instead of a Block, null when missing
  getText(key) {
    return this.get(key)?.text() ?? null;
  }
  // the number the handler parsed, else one read from the text
  getNumber(key) {
    const block = this.get(key);
    return block?.number() ?? toNumber(block?.text() || "");
  }
  getDate(key) {
    return toDate(this.getText(key) || "");
  }
  getPage(key) {
    return toPage(this.get(key));
  }
  getPageOrText(key) {
    return toPageOrText(this.get(key));
  }
  // the sentence, list item, table cell, caption or field value this sits in - or null, for one that stands alone
  sentence() {
    return this.#data.block ? new Block(this.#data.block) : null;
  }
  // the parameter of the enclosing template this sits in - positional ones by number - or null at the top level
  field() {
    return this.#data.field ?? null;
  }
  json(size = "lg") {
    return templateJson(this.#data, size);
  }
  wikitext() {
    return this.#data.wiki;
  }
  static empty() {
    return new Template({ template: "", kind: null, display: "inline", wiki: "", text: "", data: {} });
  }
}

class Templates extends WrapperArray {
  // narrow by display mode, keeping the collection so .json() etc still chain
  inline() {
    return Templates.from(this.filter((t) => t.display === "inline"));
  }
  block() {
    return Templates.from(this.filter((t) => t.display === "block"));
  }
  displayNone() {
    return Templates.from(this.filter((t) => t.display === "none"));
  }
}
wrapMethods(Templates, Template);
registry.Template = Template;
registry.Templates = Templates;

const ofKind = (parts, kind) => parts.filter((p) => p.kind === kind);
const withOrder = (json, n) => {
  const { text, ...rest } = json;
  return { text, order: n, ...rest };
};
const templateOrder = (json, n) => {
  const { template, kind, display, ...rest } = json;
  return { template, kind, display, order: n, ...rest };
};
const blockText = (str) => str.replace(/^[ \t]+/gm, "").replace(/\n{3,}/g, "\n\n").trim();
const toPart = (part, info) => {
  if (part.kind === "table") {
    return new Table(part.data);
  }
  if (part.kind === "list") {
    return new List(part.data);
  }
  if (part.kind === "image") {
    return new Image(part.data, info);
  }
  if (part.kind === "template") {
    return part.data.kind === "infobox" ? new Infobox(part.data, info) : new Template(part.data);
  }
  return new Paragraph(part.data, info);
};
class Section {
  #data;
  #info;
  constructor(data, info = {}) {
    this.#data = data;
    this.#info = info;
  }
  title() {
    return this.#data.title?.text || "";
  }
  index() {
    return this.#data.index ?? null;
  }
  depth() {
    return this.#data.depth || 0;
  }
  sentences() {
    return Blocks.from(this.paragraphs().flatMap((p) => p.sentences()));
  }
  // every block-level piece of the section, in page order. a block template is one, as a Template or Infobox
  parts() {
    return (this.#data.parts || []).map((part) => toPart(part, this.#info));
  }
  paragraphs() {
    return ofKind(this.#data.parts || [], "paragraph").map((p) => new Paragraph(p.data, this.#info));
  }
  wikitext() {
    return this.#data.wiki || "";
  }
  links() {
    let arr = [];
    if (this.#data.title?.links) {
      this.#data.title.links.forEach((l) => {
        arr.push(new Link(l));
      });
    }
    const boxes = topInfoboxes(this.#data.templates);
    boxes.forEach((t) => {
      arr.push(new Infobox(t, this.#info).links());
    });
    this.references().forEach((s) => {
      arr.push(s.links());
    });
    this.#data.templates.filter((t) => !boxes.includes(t)).forEach((t) => {
      arr.push((t.links || []).map((l) => new Link(l)));
    });
    this.tables().forEach((t) => {
      arr.push(t.links());
    });
    (this.#data.parts || []).forEach((part) => {
      if (part.kind !== "table" && part.kind !== "template") {
        arr.push(toPart(part, this.#info).links());
      }
    });
    arr = arr.flat().filter((val) => val !== void 0);
    return Links.from(arr);
  }
  tables() {
    return Tables.from(ofKind(this.#data.parts || [], "table").map((t) => new Table(t.data)));
  }
  templates(clue) {
    let arr = this.#data.templates.map((t) => new Template(t));
    if (clue) {
      return Templates.from(arr.filter((t) => matchesClue(t, clue)));
    }
    return Templates.from(arr);
  }
  coordinates() {
    let arr = this.templates("coord");
    const plain = (value) => {
      if (typeof value?.text === "string") {
        return value.number ?? value.text;
      }
      if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
      }
      return value;
    };
    let list = arr.map((tmpl) => ({ ...plain(tmpl.json().data), wiki: tmpl.wikitext() }));
    const box = topInfoboxes(this.#data.templates)[0];
    const coordinates = box ? new Infobox(box, this.#info).coordinates() : null;
    if (coordinates) {
      list.push(coordinates);
    }
    return list;
  }
  lists() {
    return Lists.from(ofKind(this.#data.parts || [], "list").map((l) => new List(l.data)));
  }
  // standalone images, inline images, and those inside list items and table cells, in page order
  images() {
    const fromBlocks = (blocks) => {
      return blocks.flatMap((b) => (b.images || []).map((img) => new Image(img, this.#info)));
    };
    const arr = (this.#data.parts || []).flatMap((part) => {
      if (part.kind === "image") {
        return [new Image(part.data, this.#info)];
      }
      if (part.kind === "paragraph") {
        return new Paragraph(part.data, this.#info).images();
      }
      if (part.kind === "list") {
        return fromBlocks(part.data.items);
      }
      if (part.kind === "table") {
        const cells = part.data.rows.flatMap((row) => Object.values(row));
        return fromBlocks([...part.data.headers, ...cells]);
      }
      return [];
    });
    return Images.from(arr);
  }
  references() {
    const arr = this.#data.references || [];
    return References.from(arr.map((r) => new Reference(r)));
  }
  //outputs
  // paragraphs, lists and block templates in page order - a list directly after its paragraph sits one line below it
  text(options) {
    const opts = normalizeText(options);
    let out = "";
    let prev = null;
    (this.#data.parts || []).forEach((part) => {
      if (part.kind === "table" || part.kind === "image") {
        return;
      }
      if (part.kind === "list" && opts.lists === "none") {
        return;
      }
      let str = "";
      if (part.kind === "list") {
        str = new List(part.data).text(opts);
      } else if (part.kind === "paragraph") {
        str = new Paragraph(part.data, this.#info).text();
      } else {
        str = blockText(part.data.text);
      }
      if (str === "") {
        return;
      }
      if (prev !== null) {
        out += prev === "paragraph" && part.kind === "list" ? "\n" : "\n\n";
      }
      out += str;
      prev = part.kind;
    });
    const heading = renderHeading(this.title(), this.depth(), opts.headings);
    if (heading === "" || out === "") {
      return heading + out;
    }
    return heading + "\n" + out;
  }
  // the kind of every part, in page order - the nth 'table' here is tables()[n]
  order() {
    return (this.#data.parts || []).map((part) => part.kind);
  }
  // sm: title, and each kind of part as { text, order } - order being its place among all the section's parts.
  // md: parts gain structure, plus templates and references; a template that is a part carries its order. xl: wikitext
  json(size = "lg") {
    const paragraphs = [];
    const lists = [];
    const images = [];
    const tables = [];
    const partOf = /* @__PURE__ */ new Map();
    (this.#data.parts || []).forEach((part, n) => {
      if (part.kind === "paragraph") {
        paragraphs.push(withOrder(new Paragraph(part.data, this.#info).json(size), n));
      } else if (part.kind === "list") {
        lists.push(withOrder(new List(part.data).json(size), n));
      } else if (part.kind === "image") {
        images.push(withOrder(new Image(part.data, this.#info).json(size), n));
      } else if (part.kind === "table") {
        tables.push(withOrder(new Table(part.data).json(size), n));
      } else {
        partOf.set(part.data, n);
      }
    });
    const data = {
      title: this.title(),
      depth: this.depth(),
      index: this.#data.index,
      paragraphs,
      lists,
      images,
      tables
    };
    if (atLeast(size, "md")) {
      data.templates = this.#data.templates.map((t) => {
        const json = new Template(t).json(size);
        return partOf.has(t) ? templateOrder(json, partOf.get(t)) : json;
      });
      data.references = this.references().map((r) => r.json(size));
    }
    if (size === "xl") {
      data.wiki = this.wikitext();
    }
    return data;
  }
  // aliases
  citations() {
    return this.references();
  }
  static empty() {
    return new Section({
      title: {},
      depth: 0,
      wiki: "",
      index: 0,
      templates: [],
      references: [],
      parts: []
    });
  }
}

const mayAlsoReg = /. may (also )?refer to\b/i;
const notDisambig = /* @__PURE__ */ new Set(["about", "for", "for multi", "other people", "other uses of", "distinguish"]);
const isDisambig = function(doc) {
  const templates = doc.templates().map((tmpl) => tmpl.type);
  let found = templates.find((name) => defaultWorld._cached.disambigTemplates.has(name));
  if (found) {
    return true;
  }
  let title = doc.title;
  if (title && defaultWorld._cached.disambigTitleReg.test(title) === true) {
    return true;
  }
  const names = doc.templates().map((tmpl) => (tmpl.json().template || "").toLowerCase());
  let notDisamb = names.find((name) => notDisambig.has(name));
  if (notDisamb) {
    return false;
  }
  const str = doc.sentences()[0]?.text();
  if (str && mayAlsoReg.test(str) === true) {
    return true;
  }
  return false;
};

const shouldSkip = /^see also$/i;
const escapeRegExp = (str) => {
  str = str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(str, "i");
};
const getMain = function(s) {
  if (!s) {
    return null;
  }
  const txt = s.text().slice(0, 120);
  if (!/ is /.test(txt)) {
    return null;
  }
  const link = s.links()[0];
  if (!link) {
    return null;
  }
  const reg = escapeRegExp(link.text());
  const m = txt.match(reg);
  if (!m || m.index > 20) {
    return null;
  }
  return link.page();
};
const getTitle = function(doc) {
  let title = doc.title || "";
  title = title.replace(/ \(disambig|disambiguation\)$/, "");
  return title;
};
const parseDisambig = function(doc) {
  const opening = doc.sections()[0]?.sentences().slice(0, 2) || [];
  const hasIntroduction = opening.some((sentence) => / may (also )?refer to\b/i.test(sentence.text()));
  if (!doc.isDisambiguation() && !hasIntroduction) {
    return null;
  }
  const intro = doc.sections()[0].sentences()[0];
  const main = getMain(intro);
  const pages = [];
  doc.sections().forEach((s) => {
    const title = s.title();
    if (shouldSkip.test(title) === true) {
      return;
    }
    s.lists().forEach((list) => {
      list.lines().forEach((line) => {
        const found = line.json("lg");
        if (found) {
          found.page = found.links[0]?.page;
          found.section = title;
          pages.push(found);
        }
      });
    });
  });
  return {
    text: getTitle(doc),
    main,
    pages
  };
};

const isStub = function(doc) {
  const templates = doc.templates();
  const allStubs = defaultWorld._cached.stubs;
  return templates.some((t) => {
    let name = t.type || "";
    if (allStubs.has(name)) {
      return true;
    }
    if (name === "stub" || name.endsWith("-stub")) {
      return true;
    }
    let words = name.split(/[- ]/);
    if (words.length > 1) {
      let word = words.at(-1);
      if (allStubs.has(word)) {
        return true;
      }
    }
    return false;
  });
};

const getIntro = function(doc) {
  if (doc.isRedirect() || doc.isDisambiguation()) {
    return null;
  }
  const ns = doc.namespace;
  if (ns !== null && String(ns) !== "0") {
    return null;
  }
  const lead = doc.sections()[0];
  if (!lead || lead.title() !== "") {
    return null;
  }
  const first = lead.sentences().find((s) => s.text().trim() !== "");
  return first ? first.text().trim() : null;
};

const looksBroken = (str) => str.length > 250 || /\n/.test(str);
const fromTemplates = function(templates) {
  let found = null;
  templates.forEach((tmpl) => {
    const str = (tmpl.getText("description") || "").trim();
    if (!str || looksBroken(str)) {
      return;
    }
    const noreplace = tmpl.getText("noreplace") === "noreplace";
    if (found && noreplace) {
      return;
    }
    found = str;
  });
  return found;
};

const sectionMap = function(doc, fn, clue) {
  let arr = [];
  doc.sections().forEach((sec) => {
    let list = [];
    {
      list = sec[fn]();
    }
    list.forEach((t) => {
      arr.push(t);
    });
  });
  return arr;
};

const redirectPage = (link) => {
  if (!link) {
    return null;
  }
  return link.anchor ? `${link.page}#${link.anchor}` : link.page;
};
class Document {
  #data;
  #info;
  #world;
  constructor(data, info, world) {
    this.#data = data;
    this.#info = withDefaults(info);
    this.#world = world;
  }
  get title() {
    if (this.#info.title) {
      return this.#info.title;
    }
    let guess = null;
    let sen = this.sentences()[0];
    if (sen) {
      guess = sen.bolds()[0]?.text || null;
    }
    return guess;
  }
  set title(str) {
    this.#info.title = str;
  }
  get pageID() {
    return this.#info.pageId || null;
  }
  set pageID(str) {
    this.#info.pageId = str;
  }
  get wikidata() {
    return this.#info.wikidata || null;
  }
  set wikidata(str) {
    this.#info.wikidata = str;
  }
  get domain() {
    return this.#info.domain || null;
  }
  set domain(str) {
    this.#info.domain = str;
  }
  get language() {
    return this.#info.lang || null;
  }
  set language(str) {
    this.#info.lang = str;
  }
  get namespace() {
    return this.#info.namespace ?? null;
  }
  set namespace(str) {
    this.#info.namespace = str;
  }
  get revisionID() {
    return this.#info.revisionId || null;
  }
  set revisionID(str) {
    this.#info.revisionId = str;
  }
  get timestamp() {
    return this.#info.timestamp || null;
  }
  set timestamp(str) {
    this.#info.timestamp = str;
  }
  // the short description - from the api when fetched, else the page's own {{short description}} template
  get description() {
    if (this.#info.description) {
      return this.#info.description;
    }
    const str = fromTemplates(this.templates("short description"));
    if (!str || str.toLowerCase() === "none") {
      return null;
    }
    return str;
  }
  set description(str) {
    this.#info.description = str;
  }
  // a url for the page's representative image - the api's direct url when fetched, else built from the file name
  get pageImage() {
    const str = this.#info.pageImage;
    if (!str) {
      return null;
    }
    if (isUrl$1(str)) {
      return str;
    }
    const data = parseImgString(str, this.#info);
    return data ? new Image({ ...data, wiki: "" }, this.#info).url() : null;
  }
  // accepts a file name, or a url
  set pageImage(str) {
    this.#info.pageImage = str;
  }
  // the title as rendered on the page, set by {{DISPLAYTITLE:}}
  get displayTitle() {
    return this.#info.displayTitle || this.title;
  }
  set displayTitle(str) {
    this.#info.displayTitle = str;
  }
  // the page's category sort-key, like 'Beauvoir, Simone de'
  get defaultSort() {
    return this.#info.defaultSort || null;
  }
  set defaultSort(str) {
    this.#info.defaultSort = str;
  }
  // don'y allow setting thesese
  wikitext() {
    return this.#data.wiki || "";
  }
  options() {
    return { ...this.#info };
  }
  // falls back to 'en' and 'wikipedia.org' when language or domain are missing
  url() {
    let title = this.#info.title;
    if (!title) {
      return null;
    }
    let lang = this.#info.lang;
    let domain = this.#info.domain;
    title = title.replace(/ /g, "_");
    title = encodeURIComponent(title);
    return `https://${lang}.${domain}/wiki/${title}`;
  }
  isRedirect() {
    return Boolean(this.#data.isRedirect);
  }
  isStub() {
    return isStub(this);
  }
  // first sentence of the lead section, or null
  intro() {
    return getIntro(this);
  }
  redirectTo() {
    const link = this.#data.redirectTo;
    return link ?? null;
  }
  isDisambiguation() {
    if (this.#info.isDisambig === true) {
      return true;
    }
    return isDisambig(this);
  }
  disambiguation() {
    return parseDisambig(this);
  }
  categories() {
    return this.#data.categories || [];
  }
  comments() {
    return this.#data.comments || [];
  }
  sections() {
    let arr = this.#data.sections || [];
    return arr.map((section) => new Section(section, this.#info));
  }
  section(clue = 0) {
    const sections = this.sections();
    if (typeof clue === "number") {
      return sections[clue] ?? Section.empty();
    }
    const title = clue.trim().toLowerCase();
    const found = sections.find((section) => section.title().trim().toLowerCase() === title);
    return found ?? Section.empty();
  }
  paragraphs() {
    return this.sections().flatMap((section) => section.paragraphs());
  }
  sentences() {
    return Blocks.from(this.sections().flatMap((section) => section.sentences()));
  }
  // searches the whole page, including infobox and gallery templates, for images
  images() {
    let arr = [];
    if (this.#info.pageImage) {
      const data = parseImgString(fileOf(this.#info.pageImage), this.#info);
      if (data) {
        arr.push(new Image({ ...data, wiki: "" }, this.#info));
      }
    }
    this.infoboxes().forEach((info) => {
      let img = info.image();
      if (img) {
        arr.push(img);
      }
    });
    arr = arr.concat(sectionMap(this, "images"));
    this.templates("gallery").forEach((template) => {
      const data = template.json().data;
      const images = data.images || [];
      images.forEach((image) => {
        if (image) {
          arr.push(new Image(image, this.#info));
        }
      });
    });
    return Images.from(arr);
  }
  links(clue) {
    let arr = this.sections().flatMap((sec) => sec.links());
    if (clue) {
      arr = arr.filter((l) => l.page() === clue);
    }
    return Links.from(arr);
  }
  link(clue) {
    return this.links(clue)[0] ?? null;
  }
  lists() {
    return Lists.from(sectionMap(this, "lists"));
  }
  tables() {
    return Tables.from(sectionMap(this, "tables"));
  }
  templates(clue) {
    const items = this.sections().flatMap((sec) => sec.templates());
    if (clue) {
      return Templates.from(items.filter((t) => matchesClue(t, clue)));
    }
    return Templates.from(items);
  }
  template(clue) {
    return this.templates(clue)[0] ?? null;
  }
  references() {
    const items = this.sections().flatMap((sec) => sec.references());
    return References.from(items);
  }
  citations() {
    return this.references();
  }
  // TODO: Coordinates contain plain data, not models. Keep the existing array API for now.
  coordinates() {
    return sectionMap(this, "coordinates");
  }
  // every infobox on the page, in page order. an infobox is a template of kind 'infobox'
  infoboxes() {
    const sections = this.#data.sections || [];
    const arr = sections.flatMap((sec) => topInfoboxes(sec.templates).map((t) => new Infobox(t, this.#info)));
    return Infoboxes.from(arr);
  }
  // sections joined by a blank line - an empty section only appears when headings are shown
  text(options) {
    if (this.isRedirect() === true) {
      return "";
    }
    const opts = normalizeText(options);
    const arr = this.sections().map((sec) => sec.text(opts)).filter((str) => str !== "");
    return arr.join("\n\n");
  }
  // xs: page metadata. sm: the main infobox and sections, each sized like its parts. xl: wikitext
  json(size = "lg") {
    size = normalize$1(size);
    const data = {
      title: this.title,
      pageID: this.pageID,
      description: this.description,
      intro: this.intro(),
      image: this.pageImage || this.images()[0]?.url() || null,
      categories: this.categories().slice(),
      redirect: redirectPage(this.redirectTo()),
      isDisambiguation: this.isDisambiguation(),
      isStub: this.isStub()
    };
    if (atLeast(size, "sm")) {
      data.infobox = this.infobox()?.json(size) ?? null;
      data.sections = this.sections().map((i) => i.json(size));
    }
    if (size === "xl") {
      data.wiki = this.wikitext();
    }
    return data;
  }
  debug() {
    console.log("\n");
    this.sections().forEach((sec) => {
      let indent = " - ";
      for (let i = 0; i < sec.depth(); i += 1) {
        indent = " -" + indent;
      }
      console.log(indent + (sec.title() || "(Intro)"));
    });
    return this;
  }
  // the main infobox - the first one in the lead section, or the first anywhere
  infobox() {
    const lead = topInfoboxes(this.#data.sections?.[0]?.templates || [])[0];
    if (lead) {
      return new Infobox(lead, this.#info);
    }
    return this.infoboxes()[0] ?? null;
  }
  // aliases
  isDisambig() {
    return this.isDisambiguation();
  }
  redirectsTo() {
    return this.redirectTo();
  }
  redirect() {
    return this.redirectTo();
  }
}

const isRedirect = function(wiki) {
  if (!wiki) {
    return false;
  }
  return defaultWorld._cached.redirectReg.test(wiki);
};
const parseRedirect = function(wiki, opts = defaults$2) {
  let m = wiki.match(defaultWorld._cached.redirectReg);
  if (m && m[2]) {
    let links = parse_links(m[2], opts) || [];
    return links[0];
  }
  return null;
};

const parse_categories = function(page) {
  const { catReg: cat_reg, catRemoveReg: cat_remove_reg } = defaultWorld._cached;
  let wiki = page.remaining;
  const categories = [];
  const categoryDetails = [];
  let tmp = wiki.match(cat_reg);
  if (tmp) {
    tmp.forEach(function(c) {
      const source = c;
      c = c.replace(cat_remove_reg, "");
      c = c.replace(/\|?[ *]?\]\]$/, "");
      c = c.replace(/\|.*/, "");
      if (c && !c.match(/[[\]]/)) {
        categories.push(c.trim());
        categoryDetails.push({ text: c.trim(), wiki: source });
      }
    });
  }
  page.remaining = wiki.replace(cat_reg, "");
  page.categories = categories;
  return page;
};

const sortOut = (templates) => {
  const res = { references: [], others: [] };
  templates.forEach((obj) => {
    if (obj.format) {
      res.references.push(obj);
    } else {
      res.others.push(obj);
    }
  });
  return res;
};

const open$1 = "{";
const close$1 = "}";
const findSpans = (wiki) => {
  let depth = 0;
  const list = [];
  let start = -1;
  const len = wiki.length;
  for (let i = 0; i < len; i += 1) {
    if (depth === 0) {
      i = wiki.indexOf(open$1, i);
      if (i === -1) {
        break;
      }
      start = i;
    }
    const c = wiki[i];
    if (c === open$1) {
      depth += 1;
    }
    if (depth > 0) {
      if (c === close$1) {
        depth -= 1;
        if (depth === 0) {
          const tmpl = wiki.slice(start, i + 1);
          if (tmpl.includes("{{") && tmpl.includes("}}")) {
            list.push({ start, end: i + 1 });
          }
          continue;
        }
      }
      if (depth === 1 && c !== open$1 && c !== close$1) {
        depth = 0;
        continue;
      }
    }
  }
  return list;
};

const refReg = /<ref\b(?:>((?:[^<]|<(?!\/?ref\b)){0,4000})<\/ref>|[^<>]{0,200}?\/>|[^<>]{0,200}>((?:[^<]|<(?!\/?ref\b)){0,4000})<\/ref>)/gi;
const orphanReg = /<\/?ref\b[^<>]{0,200}>/gi;
const nameReg = /\bname\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/i;
const groupReg = /\bgroup\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/i;
const attribute = (tag, reg) => {
  const m = tag.match(reg);
  return m?.[1] ?? m?.[2] ?? m?.[3] ?? "";
};
const findRefs = (wiki) => {
  const spans = [];
  for (const m of wiki.matchAll(refReg)) {
    const tag = m[0];
    const opening = tag.slice(0, tag.indexOf(">") + 1);
    spans.push({
      start: m.index,
      end: m.index + m[0].length,
      wiki: tag,
      body: m[1] ?? m[2] ?? null,
      name: attribute(opening, nameReg),
      group: attribute(opening, groupReg)
    });
  }
  for (const m of wiki.matchAll(orphanReg)) {
    const inside = spans.some((s) => m.index >= s.start && m.index < s.end);
    if (!inside) {
      spans.push({ start: m.index, end: m.index + m[0].length, wiki: m[0], body: null, name: "", group: "" });
    }
  }
  return spans.sort((a, b) => a.start - b.start);
};

const getName = function(tmpl) {
  let name = null;
  if (/^\{\{[^\n]+\|/.test(tmpl)) {
    name = (tmpl.match(/^\{\{(.+?)\|/) || [])[1];
  } else if (tmpl.indexOf("\n") !== -1) {
    name = (tmpl.match(/^\{\{(.+)\n/) || [])[1];
  } else {
    name = (tmpl.match(/^\{\{(.+?)\}\}$/) || [])[1];
  }
  if (name) {
    name = name.replace(/:.*/, "");
    name = fmtName(name);
  }
  return name || null;
};

const hasMore = /\{\{|<ref\b/i;
const maxDepth$1 = 40;
const findNodes = (str, offset = 0) => {
  const refs = findRefs(str);
  const spans = [
    ...findSpans(str).map((s) => ({ kind: "template", start: s.start, end: s.end })),
    ...refs.map((r) => ({ kind: "ref", start: r.start, end: r.end }))
  ].sort((a, b) => a.start - b.start);
  const nodes = [];
  spans.forEach((span) => {
    const last = nodes[nodes.length - 1];
    if (last && span.start + offset < last.end) {
      if (span.end + offset <= last.end || span.kind !== "ref") {
        return;
      }
      nodes.pop();
    }
    if (span.kind === "ref") {
      const ref = refs.find((r) => r.start === span.start);
      nodes.push({
        kind: "ref",
        wiki: ref.wiki,
        body: ref.body ?? "",
        reuse: ref.body === null,
        name: ref.name,
        group: ref.group,
        parserName: null,
        children: [],
        start: span.start + offset,
        end: span.end + offset
      });
      return;
    }
    const wiki = str.slice(span.start, span.end);
    nodes.push({ kind: "template", wiki, body: wiki, parserName: getName(wiki), children: [], start: span.start + offset, end: span.end + offset });
  });
  return nodes;
};
const findChildren = (node, depth = 1) => {
  const inner = node.kind === "template" ? node.body.slice(2).replace(/\}\}$/, "") : node.body;
  if (!hasMore.test(inner)) {
    return node;
  }
  node.children = findNodes(inner, node.kind === "template" ? 2 : 0);
  if (depth < maxDepth$1) {
    node.children.forEach((child) => findChildren(child, depth + 1));
  }
  return node;
};
const findTemplates = (wiki) => findNodes(wiki).map((node) => findChildren(node));

const list = [
  //https://en.wikipedia.org/wiki/category:templates_with_no_visible_output
  "anchor",
  "defaultsort",
  "use list-defined references",
  "void",
  //https://en.wikipedia.org/wiki/Category:Protection_templates
  "pp",
  "pp-move-indef",
  "pp-semi-indef",
  "pp-vandalism",
  //out-of-scope still - https://en.wikipedia.org/wiki/Template:Tag
  "#tag",
  //https://en.wikipedia.org/wiki/Template:Navboxes
  // 'navboxes',
  // 'reflist',
  // 'ref-list',
  "div col",
  // 'authority control',
  //https://en.wikipedia.org/wiki/Template:End
  "pope list end",
  "shipwreck list end",
  "starbox end",
  "end box",
  "end",
  "s-end"
];
const ignore$1 = new Set(list);

const parseArguments$1 = (opts, text, order = [], format) => {
  const args = parseArguments$2(text, order, opts);
  if (format === "block" || format === "raw" || format === "json") {
    return args;
  }
  return simplifyArguments(args);
};
const runCustomParser = (handler, wiki, opts) => {
  const parse = parseArguments$1.bind(null, opts);
  if (typeof handler !== "function") {
    return parseShortcut(handler, wiki, parse);
  }
  const results = [];
  const replacement = handler(wiki, results, parse, null, opts);
  return { data: results[0] || null, replacement: replacement ?? "" };
};

const parseArguments = (opts, wiki, order = []) => parseTextArguments(wiki, order, opts);
const runParser = (handler, wiki, opts) => {
  let result;
  if (builtins.has(handler)) {
    try {
      result = handler(wiki, parseArguments.bind(null, opts), opts);
    } catch {
      return { data: null, replacement: "" };
    }
  } else {
    result = runCustomParser(handler, wiki, opts);
  }
  const replacement = String(result.replacement ?? "");
  const tooBig = replacement.length > wiki.length * 2 + 1e5;
  return { data: result.data ?? null, replacement: tooBig ? "" : replacement };
};

const displayOf = (kind, name, handler, opts = {}, text = "") => {
  const map = (opts.world || getDefaultWorld()).display || {};
  if (kind && Object.hasOwn(map, kind)) {
    return map[kind];
  }
  if (Object.hasOwn(map, name)) {
    return map[name];
  }
  if (handler?.display) {
    return handler.display;
  }
  const folder = folderDisplay(name) || (kind ? folderDisplay(kind) : null);
  if (folder) {
    return folder;
  }
  return text === "" ? "none" : "inline";
};

const template = /^cite [a-z]|^citation$/;
const pointers = /* @__PURE__ */ new Set([
  "sfn",
  "sfnp",
  "sfnm",
  "snf",
  "harvnb",
  "harv",
  "harvp",
  "harvs",
  "harvtxt",
  "harvcol",
  "harvcolnb",
  "harvcoltxt",
  "harvard citation",
  "harvard citation no brackets",
  "harvard citation text"
]);
const footnotes = /* @__PURE__ */ new Set(["refn", "efn", "efn-ua", "efn-lr", "efn-lg", "efn-ur", "efn-ug", "notetag", "note tag"]);
const formatOf = (name, kind) => {
  if (template.test(name) || kind !== null && template.test(kind)) {
    return "template";
  }
  if (pointers.has(name) || kind !== null && pointers.has(kind)) {
    return "pointer";
  }
  if (footnotes.has(name) || kind !== null && footnotes.has(kind)) {
    return "text";
  }
  return null;
};

const rawName = (wiki) => {
  wiki = wiki.trim();
  const tag = wiki.match(/^<([a-z]+)/i);
  if (tag) {
    return tag[1].toLowerCase();
  }
  return wiki.replace(/^\{\{/, "").split(/[|}\n]/, 1)[0].trim();
};
const makeResult = (wiki, kind, data, replacement = "", opts) => {
  const template = rawName(wiki);
  const name = getName(wiki) || template.toLowerCase();
  const result = {
    template,
    kind,
    // by kind, then by normalized name. the registry path refines this with the alias-resolved name
    display: displayOf(kind, name, null, opts, String(replacement)),
    wiki,
    text: fromText(String(replacement), opts).text,
    data
  };
  const format = formatOf(name, kind);
  if (format) {
    result.format = format;
    result.display = "inline";
  }
  if (format === "text" && data) {
    ["name", "group"].forEach((key) => {
      if (data[key]?.text !== void 0) {
        result[key] = data[key].text;
        delete data[key];
      }
    });
  }
  let remaining = wiki;
  const renderedLinks = parse_links(String(replacement), opts) || [];
  renderedLinks.forEach((link) => {
    remaining = remaining.replace(link.wiki, "");
  });
  const links = parse_links(remaining, opts);
  if (links?.length) {
    result.links = links;
  }
  return result;
};

const toBlock = (value, opts) => {
  if (typeof value === "string") {
    return fromText(value, opts);
  }
  if (typeof value === "number") {
    return { text: String(value), wiki: String(value), number: value };
  }
  if (Array.isArray(value)) {
    return value.map((v) => toBlock(v, opts));
  }
  if (value && typeof value === "object" && !Object.hasOwn(value, "wiki")) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toBlock(v, opts)]));
  }
  return value;
};
const numberPositional = (data) => {
  if (!Array.isArray(data.list)) {
    return data;
  }
  const { list, ...rest } = data;
  const numbered = {};
  list.forEach((value, i) => {
    numbered[String(i + 1)] = value;
  });
  return { ...numbered, ...rest };
};

const finish = (wiki, kind, payload, opts, replacement = "") => {
  if (!payload) {
    return { replacement, result: null };
  }
  const { template: _template, ...data } = payload;
  const clean = toBlock(numberPositional(data), opts);
  return { replacement, result: makeResult(wiki, kind, clean, replacement, opts) };
};
const parseTemplate = (wiki, name, opts = defaults$2) => {
  if (isInfobox(name)) {
    const payload2 = parseArguments$2(wiki, [], opts);
    const normalized = Object.fromEntries(Object.entries(payload2).map(([key, value]) => [normalizeKey(key), value]));
    return finish(wiki, "infobox", normalized, opts);
  }
  if (ignore$1.has(name)) {
    return { replacement: "", result: null };
  }
  if (/^cite [a-z]/.test(name)) {
    const cite = resolve(name, opts);
    const payload2 = cite?.handler != null ? runParser(cite.handler, wiki, opts).data : parseTextArguments(wiki, [], opts);
    const kind2 = payload2?.template && payload2.template !== name ? fmtName(payload2.template) : name;
    return finish(wiki, kind2, normalizeCite(payload2), opts);
  }
  const found = resolve(name, opts);
  if (!found || found.handler === null || found.handler === void 0) {
    const payload2 = parseTextArguments(wiki, [], opts);
    return finish(wiki, null, Object.keys(payload2).length > 0 ? payload2 : null, opts);
  }
  const handler = found.handler;
  const { replacement, data: payload } = runParser(handler, wiki, opts);
  let kind = handler.kind || found.name;
  if (payload?.template && payload.template !== name) {
    kind = fmtName(payload.template);
  }
  const out = finish(wiki, kind, payload, opts, replacement);
  if (out.result && !out.result.format) {
    out.result.display = displayOf(kind, found.name, handler, opts, replacement);
  }
  return out;
};

const stamp = (ref, node) => {
  ref.wiki = node.wiki;
  if (node.name) {
    ref.name = node.name;
  }
  if (node.group) {
    ref.group = node.group;
  }
};
const evaluateRef = (node, state, from, opts) => {
  node.results = node.children.flatMap((child) => child.results || []);
  if (node.reuse) {
    return " ";
  }
  if (node.name) {
    const key = JSON.stringify([node.group, node.name]);
    if (state.named.has(key)) {
      state.templates.length = from;
      node.results = [];
      return " ";
    }
    state.named.add(key);
  }
  const citations = state.templates.slice(from).filter((t) => t.format);
  const inline = fromText(node.body, opts);
  if (citations.length > 0) {
    citations.forEach((ref) => stamp(ref, node));
    if (inline.text.trim() !== "" && citations[0].data) {
      citations[0].data.inline = inline;
    }
    return " ";
  }
  const result = makeResult(node.wiki, null, { inline }, "", opts);
  result.format = "text";
  result.display = "inline";
  stamp(result, node);
  state.templates.push(result);
  node.results.push(result);
  return " ";
};

const sep = "[,;:\uFF0C\u3001\uFF1B\uFF1A]";
const open = "[(\uFF08[]";
const close = "[)\uFF09\\]]";
const space = "[^\\S\\n]*";
const label = "(?:\\[\\[[^[\\]]{1,60}\\]\\]|\\p{L}[\\p{L}\\p{M}]*(?: \\p{L}[\\p{L}\\p{M}]*){0,2}\\.?) ?[:\uFF1A]";
const conjunction = "or|and|also|oder|ou";
const leadIn = new RegExp(`(^|[|(\uFF08[,;:\uFF0C\u3001\uFF1B\uFF1A])(${space})((?:${label}|${conjunction})${space})?$`, "u");
const nextSep = new RegExp(`^${space}${sep}${space}`, "u");
const nextClose = new RegExp(`^${space}(?:${close}|$)`, "u");
const leadingSpace = new RegExp(`^${space}`, "u");
const isSep = new RegExp(`^${sep}$`);
const isOpen = new RegExp(`^${open}$`);
const trimEnd = (str) => {
  let end = str.length;
  while (end > 0 && /[^\S\n]/.test(str[end - 1])) {
    end -= 1;
  }
  return str.slice(0, end);
};
const window$1 = 80;
const trimResidue = (before, after) => {
  const head = after.slice(0, window$1);
  const tail = before.slice(-window$1);
  const m = tail.match(leadIn);
  const found = m && (m[1] !== "" || tail.length === before.length);
  let skip = 0;
  if (found) {
    const prefix = before.slice(0, before.length - m[0].length);
    const kept = isOpen.test(m[1]) ? m[1] : m[1] + m[2];
    if (nextSep.test(head)) {
      if (isSep.test(m[1])) {
        before = prefix;
      } else {
        before = prefix + kept;
        skip = head.match(nextSep)[0].length;
      }
    } else if (nextClose.test(head)) {
      before = isSep.test(m[1]) ? prefix : prefix + kept;
    }
  }
  const rest = head.slice(skip);
  const leading = leadingSpace.exec(rest)[0].length;
  if (/[^\S\n]$/.test(before)) {
    if (nextSep.test(rest) || nextClose.test(rest)) {
      before = trimEnd(before);
    } else {
      skip += leading;
    }
  } else if (isOpen.test(before.slice(-1))) {
    skip += leading;
  }
  return { before, skip };
};

const leftOf = /[^\s([{（［]$/u;
const rightOf = /^[^\s,;:.)\]}，、；：）］]/u;
const window = 100;
const lookahead = (body, children, replacements, i) => {
  let str = "";
  for (let j = i; j < children.length && str.length < window; j += 1) {
    const next = children[j + 1];
    str += body.slice(children[j].end, next ? next.start : body.length);
    if (next) {
      str += replacements[j + 1];
    }
  }
  return str.slice(0, window);
};
const glue = (before, replacement, after, gap) => {
  if (replacement !== "" && replacement !== " ") {
    return { before, replacement, skip: 0 };
  }
  const trimmed = trimResidue(before, after);
  const skip = Math.min(trimmed.skip, gap);
  const spaced = replacement === " " && leftOf.test(trimmed.before) && rightOf.test(after.slice(skip));
  return { before: trimmed.before, replacement: spaced ? " " : "", skip };
};
const clamp = (spans, limit) => {
  for (let i = spans.length - 1; i >= 0 && spans[i].end > limit; i -= 1) {
    spans[i].start = Math.min(spans[i].start, limit);
    spans[i].end = limit;
  }
};
const place = (records, span, parent, field) => {
  (records || []).forEach((record) => {
    record.span = { start: span.start, end: span.end };
    if (parent) {
      record.parent = parent;
    }
    if (field) {
      record.field = field;
    }
  });
};
const assemble = (body, children, replacements) => {
  const spans = [];
  if (children.length === 0) {
    return { body, spans };
  }
  let out = "";
  let cursor = 0;
  children.forEach((child, i) => {
    const gap = (children[i + 1]?.start ?? body.length) - child.end;
    const before = out + body.slice(cursor, child.start);
    const fixed = glue(before, replacements[i], lookahead(body, children, replacements, i), gap);
    if (fixed.before.length < before.length) {
      clamp(spans, fixed.before.length);
    }
    spans.push({ start: fixed.before.length, end: fixed.before.length + fixed.replacement.length });
    cursor = child.end + fixed.skip;
    out = fixed.before + fixed.replacement;
  });
  return { body: out + body.slice(cursor), spans };
};

const hasKey = /^[\p{Letter}0-9._/\- '()\t]+=/iu;
const reserved = /* @__PURE__ */ new Set(["template", "list", "prototype"]);
const keyOf = (arg, n) => {
  if (hasKey.test(arg)) {
    const key = arg.split("=")[0].toLowerCase().trim();
    return reserved.has(key) ? "_" + key : key;
  }
  return String(n);
};
const topPipes = (body) => {
  const pipes = [];
  let depth = 0;
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i];
    if ((c === "[" || c === "{") && body[i + 1] === c) {
      depth += 1;
      i += 1;
    } else if ((c === "]" || c === "}") && body[i + 1] === c) {
      depth -= 1;
      i += 1;
    } else if (c === "|" && depth === 0) {
      pipes.push(i);
    }
  }
  return pipes;
};
const argSpans = (body) => {
  const inner = body.replace(/\}\}$/, "");
  const pipes = topPipes(inner.replace(/^\{\{/, "  "));
  let n = 0;
  return pipes.map((at, i) => {
    const end = i + 1 < pipes.length ? pipes[i + 1] : inner.length;
    const arg = inner.slice(at + 1, end).trim();
    if (!hasKey.test(arg)) {
      n += 1;
    }
    return { key: keyOf(arg, n), start: at + 1, end };
  });
};
const fieldAt = (fields, offset) => {
  let lo = 0;
  let hi = fields.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (fields[mid].start <= offset) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo > 0 ? fields[lo - 1].key : void 0;
};

const evaluateNode = (node, state, opts) => {
  const from = state.templates.length;
  const replacements = node.children.map((child) => evaluateNode(child, state, opts).replace(/=/g, "&#61;"));
  const { body, spans } = assemble(node.body, node.children, replacements);
  node.body = body;
  if (node.kind === "ref") {
    return evaluateRef(node, state, from, opts);
  }
  const { replacement, result } = parseTemplate(node.body, node.parserName, opts);
  node.result = result;
  if (result) {
    result.wiki = node.wiki;
    state.templates.push(result);
    const fields = node.children.length > 0 ? argSpans(node.body) : [];
    node.children.forEach((child, i) => place(child.results, spans[i], result, fieldAt(fields, spans[i].start)));
    node.results = [result];
  } else {
    node.results = node.children.flatMap((child) => child.results || []);
  }
  const output = String(replacement);
  const grown = output.length - node.body.length;
  if (grown > state.room) {
    return "";
  }
  state.room -= Math.max(0, grown);
  return output;
};

const ownLine = (wiki, start, end) => {
  const lineStart = wiki.lastIndexOf("\n", start - 1) + 1;
  let lineEnd = wiki.indexOf("\n", end);
  if (lineEnd === -1) {
    lineEnd = wiki.length;
  }
  return wiki.slice(lineStart, start).trim() === "" && wiki.slice(end, lineEnd).trim() === "";
};
const tableDepth = (str) => (str.match(/^[ \t]*\{\|/gm) || []).length - (str.match(/^[ \t]*\|\}/gm) || []).length;
const isPart = (result, wiki, at, end, depth) => {
  return result?.display === "block" && depth <= 0 && ownLine(wiki, at, end);
};
const allTemplates = (wiki, opts) => {
  const roots = findTemplates(wiki);
  const sequence = [];
  const state = { templates: [], named: /* @__PURE__ */ new Set(), room: wiki.length * 4 + 1e4 };
  let base = 0;
  const pushText = (str) => {
    if (str !== "") {
      sequence.push({ text: str });
      base += str.length;
    }
  };
  const replacements = roots.map((root) => evaluateNode(root, state, opts));
  if (roots.length === 0) {
    pushText(wiki);
    return { templates: state.templates, sequence };
  }
  const spans = [];
  let out = "";
  let cursor = 0;
  let depth = 0;
  for (let i = 0; i < roots.length; i += 1) {
    const at = roots[i].start;
    const end = roots[i].end;
    const between = wiki.slice(cursor, at);
    depth += tableDepth(between);
    const replacement = replacements[i];
    cursor = end;
    if (isPart(roots[i].result, wiki, at, end, depth)) {
      pushText(out + between);
      const result = roots[i].result;
      const rendered = parse_links(String(replacement), opts) || [];
      if (rendered.length > 0) {
        result.links = [...result.links || [], ...rendered];
      }
      sequence.push({ template: result });
      spans.push({ start: base, end: base });
      out = "";
      continue;
    }
    const gap = (roots[i + 1]?.start ?? wiki.length) - end;
    const before = out + between;
    const fixed = glue(before, replacement, lookahead(wiki, roots, replacements, i), gap);
    if (fixed.before.length < before.length) {
      clamp(spans, base + fixed.before.length);
    }
    const start = base + fixed.before.length;
    spans.push({ start, end: start + fixed.replacement.length });
    cursor += fixed.skip;
    out = fixed.before + fixed.replacement;
  }
  pushText(out + wiki.slice(cursor));
  roots.forEach((root, i) => place(root.results, spans[i]));
  return { templates: state.templates, sequence };
};

const process$1 = (wiki, opts = defaults$2) => {
  const { templates, sequence } = allTemplates(wiki, opts);
  const { references, others } = sortOut(templates);
  return {
    references,
    templates: others,
    sequence,
    // the rendered text, for callers with no parts to split - a heading, say
    remaining: sequence.map((item) => item.text || "").join("")
  };
};

const attach = (block, record) => {
  record.block = block;
  if (!Object.hasOwn(block, "templates")) {
    Object.defineProperty(block, "templates", { value: [], enumerable: false, writable: true, configurable: true });
  }
  block.templates.push(record);
};

const heading_reg = /^(=+)(.{1,200}?)(=+)$/;
const parseHeading = function(heading, opts = defaults$2) {
  let [_, prefix, title, suffix] = heading.match(heading_reg) || [];
  if (!prefix || !title) {
    return { block: fromText("", opts), depth: 0, references: [] };
  }
  const level = Math.min(prefix.length, suffix.length, 6);
  title = "=".repeat(prefix.length - level) + title + "=".repeat(suffix.length - level);
  let depth = Math.max(level - 2, 0);
  const { remaining, references } = process$1(title.trim(), opts);
  const block = fromText(remaining.trim(), opts);
  block.wiki = heading;
  references.forEach((ref) => attach(block, ref));
  return { block, depth, references };
};

const section_reg = /(?:\n|^)(={1,6}.{1,200}?={1,6})[ \t]*(?=\n|$)/g;
const parseSections = function(pageWiki, opts = defaults$2) {
  let sections = [];
  let index = 0;
  let splits = pageWiki.split(section_reg);
  for (let i = 0; i < splits.length; i += 2) {
    let heading = splits[i - 1] || "";
    let wiki = splits[i] || "";
    if (wiki === "" && heading === "") {
      continue;
    }
    let { block, depth, references } = parseHeading(heading, opts);
    let section = {
      title: block,
      depth,
      wiki,
      index,
      remaining: wiki,
      templates: [],
      references,
      parts: []
    };
    sections.push(section);
    index += 1;
  }
  return sections;
};

const parseComments = (page) => {
  let wiki = page.remaining;
  wiki = wiki.replace(/<!--(?:(?!<!--).){0,3000}?-->/gs, (match) => {
    page.comments = page.comments || [];
    page.comments.push(match);
    return "";
  });
  page.remaining = wiki;
  return page;
};

const parsePage = function(wiki, opts = defaults$2) {
  let page = { wiki, remaining: wiki, sections: [], comments: [], categories: [] };
  if (isRedirect(wiki)) {
    page.isRedirect = true;
    page.redirectTo = parseRedirect(wiki, opts);
    page = parse_categories(page);
    return page;
  }
  page = parseComments(page);
  page = parse_categories(page);
  page.sections = parseSections(page.remaining, opts);
  return page;
};

const electionReg = /\{\{election box begin((?:(?!\{\{election box begin).)+?)\{\{election box end\}\}/gis;
const parseElection = function(section, opts = defaults$2) {
  section.remaining = section.remaining.replace(electionReg, (tmpl) => {
    const { templates } = process$1(tmpl, opts);
    const start = templates.find((t) => t.kind === "election box begin");
    let candidates = templates.filter((t) => t.kind === "election box candidate");
    const summary = templates.find((t) => t.kind === "election box gain" || t.kind === "election box hold");
    if (candidates.length > 0 || summary) {
      const data = { title: start?.data.title, candidates, summary: summary?.data };
      section.templates.push(makeResult(tmpl, "election box", data, "", opts));
    }
    return "";
  });
  return section;
};

const galleryReg = /<gallery((?:(?!<gallery)[^>])*)>((?:(?!<gallery).)*?)<\/gallery>/gs;
const parseGallery = function(section, opts = defaults$2) {
  section.remaining = section.remaining.replace(galleryReg, (wiki, _attrs, inside) => {
    let lines = inside.split(/\n/g);
    lines = lines.filter((str) => str && str.trim() !== "");
    lines = lines.map((str) => {
      str = str.trim();
      if (!defaultWorld._cached.fileNamespaceReg.test(str)) {
        str = `File:${str}`;
      }
      return parseImgString(`[[${str}]]`, opts);
    }).filter(Boolean);
    if (lines.length > 0) {
      section.templates.push(makeResult(wiki, "gallery", { pos: section.title, images: lines }, "", opts));
    }
    return "";
  });
  return section;
};

const mathReg = /<math((?:(?!<math)[^>])*)>((?:(?!<math).)*?)<\/math>/gs;
const chemReg = /<chem((?:(?!<chem)[^>])*)>((?:(?!<chem).)*?)<\/chem>/gs;
const parseMath = function(section, opts = defaults$2) {
  section.remaining = section.remaining.replace(mathReg, (wiki, attrs, inside) => {
    let formula = fromText(inside, opts).text;
    const plain = formula.replace(/\\[,;!: ]/g, "").trim();
    const replacement = plain && plain.length < 12 && !plain.includes("\\") ? plain : "";
    section.templates.push(makeResult(wiki, "math", { formula }, replacement, opts));
    return replacement;
  });
  section.remaining = section.remaining.replace(chemReg, (wiki, attrs, inside) => {
    section.templates.push(makeResult(wiki, "chem", { formula: inside }, "", opts));
    return "";
  });
  return section;
};

const splitLines = (wiki) => {
  return wiki.replace(/\r/g, "").replace(/\n\s*/g, (space, offset, text) => {
    const next = text[offset + space.length];
    return next && !"|!{".includes(next) ? " " + space.slice(1) : space;
  }).split(/\n/).map((l) => l.trim());
};

const cleanup = function(lines) {
  lines = lines.filter((line) => {
    return line && /^\|\+/.test(line) !== true;
  });
  if (/^\{\|/.test(lines[0]) === true) {
    lines.shift();
  }
  if (/^\|\}/.test(lines.at(-1)) === true) {
    lines.pop();
  }
  return lines;
};
const findRows = function(lines) {
  let rows = [];
  let row = [];
  lines = cleanup(lines);
  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i];
    if (/^\|-/.test(line) === true) {
      if (row.length > 0) {
        rows.push(row);
        row = [];
      }
      let attrs = line.replace(/^\|-+/, "").trim();
      if (attrs) {
        row.attrs = attrs;
      }
    } else {
      let startChar = line.charAt(0);
      if (startChar !== "|" && startChar !== "!" && row.length > 0) {
        const cell = row[row.length - 1];
        const more = line.trim();
        row[row.length - 1] = cell && more ? cell + " " + more : cell + more;
        continue;
      }
      if (startChar === "|" || startChar === "!") {
        line = line.substring(1);
      }
      line = line.split(/(?:\|\||!!)/);
      if (startChar === "!") {
        line[0] = startChar + line[0];
      }
      line.forEach((l) => {
        l = l.trim();
        row.push(l);
      });
    }
  }
  if (row.length > 0) {
    rows.push(row);
  }
  return rows;
};

const isHeading = /^!/;
const removeMidSpans = function(rows) {
  if (rows.every((row) => row.length === 1)) {
    return rows;
  }
  rows = rows.filter((row) => {
    if (row.length === 1 && row[0] && isHeading.test(row[0]) && /rowspan/i.test(row[0]) === false) {
      return false;
    }
    return true;
  });
  return rows;
};

const getRowSpan = /^.*rowspan *= *["']?([0-9]+)["']?[ |]*/m;
const getColSpan = /^.*colspan *= *["']?([0-9]+)["']?[ |]*/m;
const maxColSpan = 200;
const maxGrowth = 2e5;
const emptyCell = 20;
const stripSpan = function(str, reg) {
  const bang = /^ *!/.test(str) ? "! " : "";
  return bang + str.replace(reg, "");
};
const doColSpan = function(rows, room) {
  rows.forEach((row) => {
    row.forEach((str, c) => {
      let m = str.match(getColSpan);
      if (m !== null) {
        let num = parseInt(m[1], 10);
        row[c] = stripSpan(str, getColSpan);
        const extra = Math.min(num - 1, maxColSpan, Math.floor(room.left / emptyCell));
        if (extra > 0) {
          room.left -= extra * emptyCell;
          row.splice(c + 1, 0, ...new Array(extra).fill(""));
        }
      }
    });
  });
  rows = rows.filter((r) => r.length > 0);
  return rows;
};
const doRowSpan = function(rows, room) {
  const pending = [];
  rows.forEach((row, r) => {
    pending[r]?.forEach((value, column) => {
      row.splice(column, 0, value);
    });
    row.forEach((str, c) => {
      let m = str.match(getRowSpan);
      if (m !== null) {
        let num = parseInt(m[1], 10);
        str = stripSpan(str, getRowSpan);
        row[c] = str;
        for (let i = r + 1; i < r + num; i += 1) {
          room.left -= str.length + emptyCell;
          if (!rows[i] || room.left < 0) {
            break;
          }
          pending[i] ??= [];
          pending[i][c] = str;
        }
      }
    });
  });
  return rows;
};
const handleSpans = function(rows) {
  const room = { left: maxGrowth };
  rows = doColSpan(rows, room);
  rows = doRowSpan(rows, room);
  return rows;
};

const cleanText = function(str) {
  const pipe = str.indexOf("|");
  const bracket = str.indexOf("[");
  if (pipe !== -1 && (bracket === -1 || pipe < bracket)) {
    str = str.replace(/^.*?\| ?/m, "");
  }
  str = str.replace(/style=['"].*?["']/, "");
  str = str.replace(/^!/, "");
  str = str.trim();
  return str;
};

const skipSpanRow = function(row) {
  row ||= [];
  let len = row.length;
  let hasTxt = row.filter((str) => str).length;
  if (len - hasTxt > 3) {
    return true;
  }
  return false;
};

const findHeaders = function(rows = [], opts) {
  let headers = [];
  if (skipSpanRow(rows[0])) {
    rows.shift();
  }
  let first = rows[0];
  let misaligned = false;
  if (first?.length && first.some((cell) => /^!/.test(cell))) {
    misaligned = first.some((cell) => /colspan *=/.test(cell));
    headers = first.map((h) => {
      h = h.replace(/^! */, "");
      h = cleanText(h);
      return fromText(h, opts);
    });
    rows.shift();
  }
  first = rows[0];
  if (misaligned === false && first && first[0] && first[1] && /^!/.test(first[0]) && /^!/.test(first[1])) {
    first.forEach((h, i) => {
      h = h.replace(/^! */, "");
      h = cleanText(h);
      if (Boolean(h) === true) {
        headers[i] = fromText(h, opts);
      }
    });
    rows.shift();
  }
  return headers;
};

const headings$1 = {
  name: true,
  age: true,
  born: true,
  date: true,
  year: true,
  city: true,
  country: true,
  population: true,
  count: true,
  number: true
};
const firstRowHeader = function(rows, opts) {
  if (rows.length <= 3) {
    return [];
  }
  let headers = rows[0].slice(0);
  headers = headers.map((h) => {
    h = h.replace(/^! */, "");
    h = cleanText(h);
    return fromText(h, opts);
  });
  for (let i = 0; i < headers.length; i += 1) {
    if (Object.hasOwn(headings$1, headers[i].text.toLowerCase())) {
      rows.shift();
      return headers;
    }
  }
  return [];
};

const extractHeaders = (rows, opts) => {
  let headers = findHeaders(rows, opts);
  if (!headers || headers.length === 0) {
    headers = firstRowHeader(rows, opts);
    let want = rows.at(-1) || [];
    if (headers.length <= 1 && want.length > 2) {
      headers = firstRowHeader(rows.slice(1), opts);
      if (headers.length > 0) {
        rows = rows.slice(2);
      }
    }
  }
  return { headers, rows };
};

const parseRow = function(arr, headers, opts) {
  let row = {};
  arr.forEach((str, i) => {
    let h = headers[i]?.text || "col" + (i + 1);
    h = normalizeKey(h.slice(0, 2e3));
    let s = fromText(str, opts);
    s.text = cleanText(s.text);
    row[h] = s;
  });
  if (arr.attrs) {
    Object.defineProperty(row, "_attrs", { value: arr.attrs, enumerable: false });
  }
  return row;
};

const parseTable = (wiki, opts) => {
  const lines = splitLines(wiki);
  let rows = findRows(lines).filter((row) => row);
  if (rows.length === 0) {
    return {};
  }
  rows = removeMidSpans(rows);
  rows = handleSpans(rows);
  const table = extractHeaders(rows, opts);
  return {
    headers: table.headers,
    rows: table.rows.map((row) => parseRow(row, table.headers, opts))
  };
};

const keys = {
  coach: ["team", "year", "g", "w", "l", "w-l%", "finish", "pg", "pw", "pl", "pw-l%"],
  player: ["year", "team", "gp", "gs", "mpg", "fg%", "3p%", "ft%", "rpg", "apg", "spg", "bpg", "ppg"],
  roster: ["player", "gp", "gs", "mpg", "fg%", "3fg%", "ft%", "rpg", "apg", "spg", "bpg", "ppg"]
};
const nbaReg = /\{\{nba (coach|player|roster) statistics start((?:(?!\{\{nba (?:coach|player|roster) statistics start).)+?)\{\{s-end\}\}/gis;
const parseNBA = function(section, opts = defaults$2) {
  section.remaining = section.remaining.replace(
    nbaReg,
    (tmpl, name) => {
      const wiki = tmpl;
      tmpl = tmpl.replace(/^\{\{.*?\}\}/, "");
      tmpl = tmpl.replace(/\{\{s-end\}\}/, "");
      name = name.toLowerCase().trim();
      let headers = "! " + keys[name].join(" !! ");
      let table = "{|\n" + headers + "\n" + tmpl + "\n|}";
      let rows = parseTable(table, opts).rows || [];
      rows = rows.map((row) => {
        Object.keys(row).forEach((k) => {
          row[k] = row[k].text;
        });
        return row;
      });
      section.templates.push(makeResult(wiki, "nba " + name + " statistics", { rows }, "", opts));
      return "";
    }
  );
  return section;
};

let headings = ["res", "record", "opponent", "method", "event", "date", "round", "time", "location", "notes"];
const mmaReg = /\{\{mma record start(?:(?!\{\{mma record start).)+?\{\{end\}\}/gis;
const parseMMA = function(section, opts = defaults$2) {
  section.remaining = section.remaining.replace(mmaReg, (tmpl) => {
    const wiki = tmpl;
    tmpl = tmpl.replace(/^\{\{.*?\}\}/, "");
    tmpl = tmpl.replace(/\{\{end\}\}/i, "");
    let headers = "! " + headings.join(" !! ");
    let table = "{|\n" + headers + "\n" + tmpl + "\n|}";
    let rows = parseTable(table, opts).rows || [];
    rows = rows.map((row) => {
      Object.keys(row).forEach((k) => {
        row[k] = row[k].text;
      });
      return row;
    });
    section.templates.push(makeResult(wiki, "mma record start", { rows }, "", opts));
    return "";
  });
  return section;
};

const openReg = /\{\{ *(?:mlb +)?game log (?:section|month)(?: start)?\s*[|}]/i;
const closeReg = /\{\{ *(?:mlb +)?game log (?:section|month) end\s*\}\}/i;
const templateEnd = function(str, start) {
  let depth = 0;
  for (let i = start; i < str.length - 1; i += 1) {
    if (str[i] === "{" && str[i + 1] === "{") {
      depth += 1;
      i += 1;
    } else if (str[i] === "}" && str[i + 1] === "}") {
      depth -= 1;
      i += 1;
      if (depth === 0) {
        return i + 1;
      }
    }
  }
  return -1;
};
const splitParams = function(str) {
  const params = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < str.length; i += 1) {
    const c = str[i];
    if (c === "{" || c === "[") {
      depth += 1;
    } else if (c === "}" || c === "]") {
      depth -= 1;
    }
    if (c === "|" && depth === 0) {
      params.push(current);
      current = "";
    } else {
      current += c;
    }
  }
  params.push(current);
  return params;
};
const legacyHeadings = function(named) {
  const headings = ["#", "date", "opponent", "score", "win", "loss", "save", "attendance", "record"];
  if (named.stadium === "y") {
    headings.splice(7, 0, "stadium");
  }
  if (named.time === "y") {
    headings.splice(7, 0, "time");
  }
  if (named.box === "y") {
    headings.push("box");
  }
  return headings;
};
const parseOpener = function(inner) {
  const named = {};
  const positional = [];
  splitParams(inner).slice(1).forEach((p) => {
    const m = p.match(/^ *([a-z][\w-]*) *=([\s\S]*)/i);
    if (m) {
      named[m[1].toLowerCase()] = m[2].trim();
    } else if (p.trim()) {
      positional.push(p.trim());
    }
  });
  return { named, positional };
};
const simplifyRows = function(rows) {
  return rows.map((row) => {
    const out = {};
    let links = null;
    Object.keys(row).forEach((k) => {
      out[k] = row[k].text || "";
      const cellLinks = row[k].links;
      if (cellLinks && cellLinks[0] && cellLinks[0].page) {
        links = links || {};
        links[k] = cellLinks[0].page;
      }
    });
    if (links) {
      out.rowLinks = links;
    }
    if (row._attrs) {
      out.rowAttrs = row._attrs;
    }
    return out;
  });
};
const buildRows = function(rowText, headings, section, opts) {
  headings = headings.map((h) => h.replace(/<[^<>]*>/g, " ").trim());
  rowText = rowText.replace(/<br ?\/?>/gi, " ");
  rowText = rowText.replace(/<\/?(?:span|small|big|sup|sub|center|[biu])[^<>]*>/gi, "");
  const parsed = process$1(rowText, opts);
  parsed.templates.forEach((tmpl) => section.templates.push(tmpl));
  parsed.references.forEach((ref) => section.references.push(ref));
  const table = "{|\n! " + headings.join(" !! ") + "\n" + parsed.remaining + "\n|}";
  const rows = simplifyRows(parseTable(table, opts).rows || []);
  return { rows };
};
const parseLog = function(wiki, section, opts) {
  const open = wiki.match(openReg);
  const inner = wiki.slice(open.index + 2, templateEnd(wiki, open.index) - 2);
  const { named, positional } = parseOpener(inner);
  const headings = positional.length > 1 ? positional : legacyHeadings(named);
  const rowText = wiki.slice(templateEnd(wiki, open.index)).replace(closeReg, "");
  const data = buildRows(rowText, headings, section, opts);
  if (named.title || named.month) {
    data.title = named.title || named.month;
  }
  return data;
};
const mlbLogs = function(section, opts) {
  let text = section.remaining;
  let out = "";
  let open = text.match(openReg);
  while (open) {
    const close = text.match(closeReg);
    if (!close || close.index < open.index) {
      break;
    }
    const end = close.index + close[0].length;
    const wiki = text.slice(open.index, end);
    section.templates.push(makeResult(wiki, "game log section", parseLog(wiki, section, opts), "", opts));
    out += text.slice(0, open.index);
    text = text.slice(end);
    open = text.match(openReg);
  }
  section.remaining = out + text;
  return section;
};
const nbaOpen = /\{\{ *nba game log (?:section|month)\s*[|}]/i;
const nbaBoundary = /\{\{ *nba game log /i;
const wnbaOpen = /\{\{ *wnba game log section\s*[|}]/i;
const wnbaBoundary = /\{\{ *wnba game log /i;
const nbaHeadings = ["game", "date", "team", "score", "high points", "high rebounds", "high assists", "location attendance", "record"];
const fixedLogs = function(section, opts, opener, boundary) {
  let text = section.remaining;
  let out = "";
  let open = text.match(opener);
  while (open) {
    const headEnd = templateEnd(text, open.index);
    if (headEnd === -1) {
      break;
    }
    const { positional } = parseOpener(text.slice(open.index + 2, headEnd - 2));
    const rest = text.slice(headEnd);
    const next = rest.match(boundary);
    const stop = next ? next.index : rest.length;
    const wiki = text.slice(open.index, headEnd + stop);
    const data = buildRows(rest.slice(0, stop), nbaHeadings, section, opts);
    if (positional[1]) {
      data.title = positional[1];
    }
    section.templates.push(makeResult(wiki, "game log section", data, "", opts));
    out += text.slice(0, open.index);
    text = rest.slice(stop);
    open = text.match(opener);
  }
  section.remaining = out + text;
  return section;
};
const nflOpen = /\{\{ *nfl (?:postseason |preseason )?schedule start *[|}]/i;
const nflHeader = "{|\n! Week !! Date !! Opponent !! Result !! Record !! Venue !! Recap";
const nflLogs = function(section) {
  let text = section.remaining;
  let out = "";
  let open = text.match(nflOpen);
  while (open) {
    const end = templateEnd(text, open.index);
    if (end === -1) {
      break;
    }
    out += text.slice(0, open.index) + nflHeader;
    text = text.slice(end);
    open = text.match(nflOpen);
  }
  section.remaining = out + text;
  return section;
};
const parseGameLogs = function(section, opts = defaults$2) {
  section = mlbLogs(section, opts);
  section = fixedLogs(section, opts, nbaOpen, nbaBoundary);
  section = fixedLogs(section, opts, wnbaOpen, wnbaBoundary);
  section = nflLogs(section);
  return section;
};

const xmlTemplates = function(section, opts = defaults$2) {
  section = parseElection(section, opts);
  section = parseGallery(section, opts);
  section = parseMath(section, opts);
  section = parseGameLogs(section, opts);
  section = parseMMA(section, opts);
  section = parseNBA(section, opts);
  return section;
};

const ignore = [
  "table",
  "code",
  "score",
  "data",
  "categorytree",
  "charinsert",
  "hiero",
  "imagemap",
  "inputbox",
  "source",
  "syntaxhighlight",
  "timeline",
  "maplink"
];
const openTag = `< ?(${ignore.join("|")}) ?[^>]{0,200}>`;
const closeTag = `< ?/ ?(${ignore.join("|")}) ?>`;
const anyChar = "\\s\\S";
const noThanks = new RegExp(`${openTag}(?:(?!< ?\\1)[${anyChar}]){0,40000}?${closeTag}`, "gi");
const strayTag = / ?<[ /]?(?!ref\b)[a-z0-9]{1,8}[a-z0-9=" ]{2,20}[ /]?> ?/g;
const outsideRefs = (wiki, fn) => {
  let out = "";
  let cursor = 0;
  findRefs(wiki).forEach((span) => {
    out += fn(wiki.slice(cursor, span.start)) + wiki.slice(span.start, span.end);
    cursor = span.end;
  });
  return out + fn(wiki.slice(cursor));
};
const parseHtml = function(section, _opts) {
  let wiki = section.remaining;
  const toTemplate = function(match, replace, kind = "html") {
    if (match) {
      section.templates.push({ template: "html", kind, display: "inline", text: "", data: null, wiki: match });
    }
    return replace;
  };
  wiki = wiki.replace(/<nowiki\s*\/>|<nowiki\s*>((?:(?!<nowiki\s*>)[\s\S])*?)<\/nowiki\s*>/gi, (match, inner = "") => {
    const replacement = inner.replace(/[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/g, (m) => `&#${m.charCodeAt(0)};`);
    return toTemplate(match, replacement);
  });
  wiki = wiki.replace(noThanks, (m) => toTemplate(m, " "));
  wiki = wiki.replace(/^(?: ?<div\b[^>]{0,100}>)+ ?/gm, (m) => toTemplate(m, "\n\n"));
  wiki = wiki.replace(/ ?(?:<\/div>){1,10} *$/gm, (m) => toTemplate(m, "\n\n"));
  wiki = wiki.replace(
    / ?< ?(span|div|table|data|var|abbr|small|big|font|code|em|s) [a-zA-Z0-9=%.\-#:;'" ]{2,100}\/? ?> ?/g,
    (m) => toTemplate(m, " ")
  );
  wiki = wiki.replace(/<i>((?:(?!<i>).)*?)<\/i>/g, (m, inner) => toTemplate(m, `''${inner}''`));
  wiki = wiki.replace(/<b>((?:(?!<b>).)*?)<\/b>/g, (m, inner) => toTemplate(m, `'''${inner}'''`));
  wiki = wiki.replace(/<sub>((?:(?!<sub>).)*?)<\/sub>/g, `{{sub|$1}}`);
  wiki = wiki.replace(/<sup>((?:(?!<sup>).)*?)<\/sup>/g, `{{sup|$1}}`);
  wiki = wiki.replace(/<blockquote>((?:(?!<blockquote>).)*?)<\/blockquote>/g, `{{blockquote|text=$1}}`);
  wiki = wiki.replace(
    / ?<[ /]?(p|sub|sup|span|div|table|br|tr|td|th|pre|pre2|hr|u)[ /]?> ?/g,
    (m) => toTemplate(m, " ")
  );
  wiki = wiki.replace(
    / ?<[ /]?(abbr|bdi|bdo|cite|del|dfn|em|ins|kbd|mark|q|s|small|big|center)[ /]?> ?/g,
    (m) => toTemplate(m, " ")
  );
  wiki = wiki.replace(/ ?<[ /]?h[0-9][ /]?> ?/g, (m) => toTemplate(m, " "));
  wiki = wiki.replace(/ ?< ?br ?\/> ?/g, (m) => toTemplate(m, "\n"));
  wiki = wiki.replace(/<\/?references\b[^<>]*>/gi, "");
  wiki = outsideRefs(wiki, (str) => str.replace(strayTag, (found) => toTemplate(found, " ")));
  section.remaining = wiki.trim();
  return section;
};

const parseLiterals = (section) => {
  let wiki = section.remaining;
  wiki = wiki.replace(/__(NOTOC|NOEDITSECTION|FORCETOC|TOC)__/gi, function(match) {
    section.templates.push({ template: match, kind: "literal", display: "none", text: "", data: null, wiki: match });
    return "";
  });
  wiki = wiki.replace(/~{2,3}/g, function(match) {
    section.templates.push({ template: "signature", kind: "literal", display: "inline", text: "", data: null, wiki: match });
    return "";
  });
  section.remaining = wiki;
  return section;
};

const sectionTemplates = (section, opts = defaults$2) => {
  section = parseLiterals(section);
  const { references, templates, sequence, remaining } = process$1(section.remaining, opts);
  references.forEach((ref) => section.references.push(ref));
  templates.forEach((tmpl) => section.templates.push(tmpl));
  section.sequence = sequence;
  section.remaining = remaining;
  return section;
};

const list_reg = /^[#*:;|]+/;
const bullet_reg = /^\*+[^:,|]{4}/;
const number_reg = /^ ?#+[^:,|#*;]/;
const isList = function(line) {
  return list_reg.test(line) || bullet_reg.test(line) || number_reg.test(line);
};
const cleanList = function(lines, opts = defaults$2) {
  let numbers = [];
  const list = [];
  lines = lines.filter((l) => l);
  if (lines.every((l) => /^\|-+\s*$/.test(l))) {
    return list;
  }
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (line.match(number_reg)) {
      const depth = line.match(/^ ?(#+)/)[1].length - 1;
      numbers = numbers.slice(0, depth + 1);
      numbers[depth] = (numbers[depth] || 0) + 1;
      line = line.replace(/^ ?#+/, numbers[depth] + ") ");
      line = line + "\n";
    } else if (line.match(list_reg)) {
      if (!line.startsWith("#")) {
        numbers = [];
      }
      line = line.replace(list_reg, "");
    }
    const item = fromText(line, opts);
    item.wiki = lines[i];
    list.push(item);
  }
  return list;
};
const grabList = function(lines, i, opts = defaults$2) {
  let subset = [];
  for (let o = i; o < lines.length; o++) {
    if (isList(lines[o])) {
      subset.push(lines[o]);
    } else {
      break;
    }
  }
  return cleanList(subset, opts);
};

const tableOpen = /^\s*\{\|/;
const tableClose = /^\s*\|\}/;
const blank = /^[ \t]*\r?$/;
const rule = /^-{4,}[ \t]*\r?$/;
const maxTables = 500;
const maxImageLines = 20;
const matchTables = function(lines) {
  const opens = /* @__PURE__ */ new Set();
  const closes = /* @__PURE__ */ new Set();
  const stack = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (tableOpen.test(lines[i])) {
      stack.push(i);
    } else if (tableClose.test(lines[i]) && stack.length > 0) {
      opens.add(stack.pop());
      closes.add(i);
    }
  }
  return { opens, closes };
};
const grabImage = function(lines, i, imgStart) {
  if (!imgStart.test(lines[i])) {
    return 0;
  }
  let str = "";
  for (let n = 1; n <= maxImageLines && i + n <= lines.length; n += 1) {
    str = lines.slice(i, i + n).join("\n").trim();
    const found = nested_find(str);
    if (found.length > 0) {
      return found.length === 1 && found[0] === str ? n : 0;
    }
  }
  return 0;
};
const splitParts = function(wiki) {
  const parts = [];
  const lines = wiki.split("\n");
  const { opens, closes } = matchTables(lines);
  const imgStart = new RegExp("^\\s*\\[\\[\\s*" + defaultWorld._cached.fileReg.source, "i");
  const lineStart = [];
  lines.reduce((at, line) => {
    lineStart.push(at);
    return at + line.length + 1;
  }, 0);
  let block = [];
  let blockAt = 0;
  let depth = 0;
  let tables = [];
  let found = 0;
  const flushBlock = () => {
    const str = block.join("\n");
    if (str.trim() !== "") {
      parts.push({ kind: "paragraph", wiki: str, start: blockAt });
    }
    block = [];
    depth = 0;
  };
  const pushLine = (line, i) => {
    if (block.length === 0) {
      blockAt = lineStart[i];
    }
    block.push(line);
    depth += (line.match(/\[\[/g) || []).length - (line.match(/\]\]/g) || []).length;
  };
  const addTable = (table) => {
    if (found < maxTables) {
      parts.push({ kind: "table", wiki: table.lines.join("\n"), start: table.at });
      found += 1;
      return;
    }
    if (block.length === 0) {
      blockAt = table.at;
    }
    block.push(...table.lines);
  };
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (opens.has(i)) {
      flushBlock();
      tables.push({ lines: [line], at: lineStart[i] });
      continue;
    }
    if (tables.length > 0) {
      tables[tables.length - 1].lines.push(line);
      if (closes.has(i)) {
        addTable(tables.pop());
      }
      continue;
    }
    if (blank.test(line)) {
      if (depth > 0 && block.length < maxImageLines) {
        pushLine(line, i);
        continue;
      }
      flushBlock();
      continue;
    }
    if (rule.test(line)) {
      flushBlock();
      parts.push({ kind: "rule", wiki: line, start: lineStart[i] });
      continue;
    }
    if (isList(line)) {
      flushBlock();
      let end = i;
      while (end < lines.length && isList(lines[end])) {
        end += 1;
      }
      parts.push({ kind: "list", wiki: lines.slice(i, end).join("\n"), start: lineStart[i] });
      i = end - 1;
      continue;
    }
    const imgLines = grabImage(lines, i, imgStart);
    if (imgLines > 0) {
      flushBlock();
      parts.push({ kind: "image", wiki: lines.slice(i, i + imgLines).join("\n"), start: lineStart[i] });
      i += imgLines - 1;
      continue;
    }
    pushLine(line, i);
  }
  flushBlock();
  return parts;
};

const maxImages = 2e3;
const findImages = function(paragraph, opts = defaults$2) {
  const isFile = defaultWorld._cached.fileReg;
  let wiki = paragraph.remaining;
  let matches = nested_find(wiki).slice(0, maxImages);
  matches.forEach(function(s) {
    if (isFile.test(s) === true) {
      paragraph.images ||= [];
      let img = parseImgString(s, opts);
      if (img) {
        paragraph.images.push(img);
        wiki = wiki.replace(s, "");
      }
    }
  });
  paragraph.remaining = wiki;
  return paragraph;
};

var literalAbbreviations = [
  "ad",
  "adj",
  "adm",
  "adv",
  "al",
  "alta",
  "approx",
  "apr",
  "apt",
  "arc",
  "ariz",
  "assn",
  "asst",
  "atty",
  "aug",
  "ave",
  "ba",
  "bc",
  "bl",
  "bldg",
  "blvd",
  "brig",
  "bros",
  "ca",
  "cal",
  "calif",
  "capt",
  "cca",
  "cg",
  "cl",
  "cm",
  "cmdr",
  "co",
  "col",
  "colo",
  "comdr",
  "conn",
  "corp",
  "cpl",
  "cres",
  "ct",
  "cyn",
  "dak",
  "dec",
  "def",
  "dept",
  "det",
  "dg",
  "dist",
  "dl",
  "dm",
  "dr",
  "ea",
  "eg",
  "eng",
  "esp",
  "esq",
  "est",
  "etc",
  "ex",
  "exp",
  "feb",
  "fem",
  "fig",
  "fl oz",
  "fl",
  "fla",
  "fm",
  "fr",
  "ft",
  "fy",
  "ga",
  "gal",
  "gb",
  "gen",
  "gov",
  "hg",
  "hon",
  "hr",
  "hrs",
  "hwy",
  "hz",
  "ia",
  "ida",
  "ie",
  "inc",
  "inf",
  "jan",
  "jd",
  "jr",
  "jul",
  "jun",
  "kan",
  "kans",
  "kb",
  "kg",
  "km",
  "kmph",
  "lat",
  "lb",
  "lit",
  "llb",
  "lm",
  "lng",
  "lt",
  "ltd",
  "lx",
  "ma",
  "maj",
  "mar",
  "masc",
  "mb",
  "md",
  "messrs",
  "mg",
  "mi",
  "min",
  "minn",
  "misc",
  "mister",
  "ml",
  "mlle",
  "mm",
  "mme",
  "mph",
  "mps",
  "mr",
  "mrs",
  "ms",
  "mstr",
  "mt",
  "neb",
  "nebr",
  "nee",
  "no",
  "nov",
  "oct",
  "okla",
  "ont",
  "op",
  "ord",
  "oz",
  "pa",
  "pd",
  "penn",
  "penna",
  "phd",
  "pl",
  "pp",
  "pref",
  "prob",
  "prof",
  "pron",
  "ps",
  "psa",
  "pseud",
  "pt",
  "pvt",
  "qt",
  "que",
  "rb",
  "rd",
  "rep",
  "reps",
  "res",
  "rev",
  "sask",
  "sec",
  "sen",
  "sens",
  "sep",
  "sept",
  "sfc",
  "sgt",
  "sir",
  "situ",
  "sq ft",
  "sq",
  "sr",
  "ss",
  "st",
  "ste",
  "supt",
  "surg",
  "tb",
  "tbl",
  "tbsp",
  "tce",
  "td",
  "tel",
  "temp",
  "tenn",
  "tex",
  "tsp",
  "univ",
  "usafa",
  "ut",
  "va",
  "vb",
  "ver",
  "vet",
  "vitro",
  "vivo",
  "vol",
  "vs",
  "vt",
  "wis",
  "wisc",
  "wr",
  "wy",
  "wyo",
  "yb",
  "\xB5g"
];

const abbreviations = literalAbbreviations.concat("[^]][^]]");
const abbrev_reg = new RegExp("(^| |'|\\()(" + abbreviations.join("|") + `)[.!?][')]* ?$`, "i");
const acronym_reg = /[ .'(][A-Z].?[')]* *$/i;
const elipses_reg = /(?:^|[^.])\.{3,} +$/;
const circa_reg = / c\.\s$/;
const dash_reg = /\p{Letter}\.-\p{Letter}+\.'* ?$/u;
const hasWord = /\p{Letter}/iu;
const hasEnding = /[.!?。？！]["'’)」』]*\s*$/;
const colonEnding = /[:;][^\S\n]*\n\s*$/;
const splitPunctuation = function(text) {
  const sentence = /(\S.+?(?:[.!?]["'’)]*(?=\s|$)|[。？！]["'’)」』]*))/y;
  let splits = [];
  let end = 0;
  for (const line of text.matchAll(/[^\r\n\u2028\u2029]+/g)) {
    let offset = 0;
    while (offset < line[0].length) {
      const leading = line[0].slice(offset).search(/\S/);
      if (leading === -1) {
        break;
      }
      const start = offset + leading;
      sentence.lastIndex = start;
      const match = sentence.exec(line[0]);
      if (!match) {
        break;
      }
      splits.push(text.slice(end, line.index + start), match[1]);
      offset = sentence.lastIndex;
      end = line.index + offset;
    }
  }
  splits.push(text.slice(end));
  return splits;
};
const naiive_split = function(text) {
  let splits = text.split(/(\n+)/);
  splits = splits.filter((s) => s);
  return splits.flatMap(splitPunctuation);
};
const maxSentence = 5e3;
const isElision = function(str) {
  const italics = str.match(/(?<!')''(?!')/g) || [];
  return italics.length % 2 !== 0 && /[^\s']'''/.test(str);
};
const isBalanced = function(str) {
  str ||= "";
  const open = str.split("[[") || [];
  const closed = str.split("]]") || [];
  if (open.length > closed.length) {
    return false;
  }
  const quotes = str.match(/"/g);
  if (quotes && quotes.length % 2 !== 0 && str.length < 900) {
    return false;
  }
  const parens = str.match(/[()]/g);
  if (parens && parens.length % 2 !== 0 && str.length < 900) {
    return false;
  }
  const bold = str.match(/'''/g);
  if (bold && bold.length % 2 !== 0 && str.length < 900 && !isElision(str)) {
    return false;
  }
  return true;
};
const closesBracket = function(str, next) {
  return /[.!?]'*\) ?$/.test(str) && /^\s*\p{Lu}/u.test(next);
};
const splitSentences = function(text) {
  let sentences = [];
  const starts = [];
  let chunks = [];
  const chunkStart = [];
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return { sentences, starts };
  }
  let splits = naiive_split(text);
  const splitStart = [];
  splits.reduce((at, s) => {
    splitStart.push(at);
    return at + s.length;
  }, 0);
  for (let i = 0; i < splits.length; i++) {
    let s = splits[i];
    if (!s || s === "") {
      continue;
    }
    if (!s.match(/\S/)) {
      if (chunks[chunks.length - 1]) {
        chunks[chunks.length - 1] += s;
        continue;
      } else if (splits[i + 1]) {
        splits[i + 1] = s + splits[i + 1];
        splitStart[i + 1] = splitStart[i];
        continue;
      }
    }
    chunks.push(s);
    chunkStart.push(splitStart[i]);
  }
  let noLetters = 0;
  const isSentence = function(hmm) {
    const tail = hmm.slice(Math.max(0, hmm.trimEnd().length - 100));
    if (tail.match(abbrev_reg) || tail.match(acronym_reg) || tail.match(elipses_reg) || tail.match(circa_reg) || tail.match(dash_reg)) {
      return false;
    }
    if (hasEnding.test(tail) === false && colonEnding.test(tail) === false) {
      return false;
    }
    if (hasWord.test(hmm.slice(noLetters)) === false) {
      noLetters = hmm.length;
      return false;
    }
    return isBalanced(hmm);
  };
  for (let i = 0; i < chunks.length; i++) {
    if (chunks[i + 1] && chunks[i].length < maxSentence && !isSentence(chunks[i]) && !closesBracket(chunks[i], chunks[i + 1])) {
      if (!/^\s/.test(chunks[i + 1]) && !/\s$/.test(chunks[i])) {
        chunks[i + 1] = chunks[i] + " " + chunks[i + 1];
      } else {
        chunks[i + 1] = chunks[i] + chunks[i + 1];
      }
      chunkStart[i + 1] = chunkStart[i];
      chunks[i] = "";
    } else if (chunks[i] && chunks[i].length > 0) {
      sentences.push(chunks[i]);
      starts.push(chunkStart[i]);
      chunks[i] = "";
      noLetters = 0;
    }
  }
  if (sentences.length === 0) {
    sentences = [text];
    starts.push(0);
  }
  sentences = sentences.map((str) => str.replace(/\n\s*/g, " ").replace(/ {2,}/g, " "));
  return { sentences, starts };
};

const findSentences = function(paragraph, opts = defaults$2) {
  let { sentences, starts } = splitSentences(paragraph.remaining);
  let blocks = sentences.map((text) => fromText(text, opts));
  if (blocks[0] && blocks[0].text && blocks[0].text[0] === ":") {
    blocks = blocks.slice(1);
    starts = starts.slice(1);
  }
  paragraph.sentences = blocks;
  paragraph.starts = starts;
  return paragraph;
};

const parseParagraph = function(str, opts = defaults$2) {
  let paragraph = {
    wiki: str,
    remaining: str,
    sentences: [],
    images: []
  };
  paragraph = findImages(paragraph, opts);
  paragraph = findSentences(paragraph, opts);
  return paragraph;
};

const isBlock = (value) => {
  return value !== null && typeof value === "object" && !Array.isArray(value) && typeof value.wiki === "string";
};
const exactSpans = (text, blocks) => {
  const spans = [];
  let cursor = 0;
  blocks.forEach((block) => {
    const at = block.wiki ? text.indexOf(block.wiki, cursor) : -1;
    if (at === -1) {
      return;
    }
    spans.push({ start: at, end: at + block.wiki.length, block });
    cursor = at + block.wiki.length;
  });
  return spans;
};
const spanAt = (spans, offset) => {
  return spans.find((span) => span.start <= offset && offset <= span.end);
};
const attachAll = (spans, records, base) => {
  records.forEach((record) => {
    const found = spanAt(spans, record.span.start - base);
    if (found) {
      attach(found.block, record);
    }
  });
};

const imageCuts = (paragraph) => {
  let text = paragraph.wiki;
  const cuts = [];
  (paragraph.images || []).forEach((image) => {
    const at = text.indexOf(image.wiki);
    if (at === -1) {
      return;
    }
    cuts.push({ at, length: image.wiki.length, caption: image.caption });
    text = text.slice(0, at) + text.slice(at + image.wiki.length);
  });
  return cuts;
};
const sentenceAt = (starts, offset) => {
  let found = -1;
  starts.forEach((start, i) => {
    if (start <= offset) {
      found = i;
    }
  });
  return found;
};
const placeInParagraph = (paragraph, records, base) => {
  const cuts = imageCuts(paragraph);
  const starts = paragraph.starts || [];
  records.forEach((record) => {
    let offset = record.span.start - base;
    for (const cut of cuts) {
      if (offset >= cut.at + cut.length) {
        offset -= cut.length;
      } else if (offset >= cut.at) {
        if (isBlock(cut.caption)) {
          attach(cut.caption, record);
        }
        return;
      }
    }
    const i = sentenceAt(starts, offset);
    if (i !== -1) {
      attach(paragraph.sentences[i], record);
    }
  });
};

const tableCells = (table) => {
  const cells = [...table.headers || []];
  table.rows.forEach((row) => {
    Object.values(row).forEach((cell) => {
      if (isBlock(cell)) {
        cells.push(cell);
      }
    });
  });
  return cells;
};
const placeInTable = (table, records, base) => {
  const spans = exactSpans(table.wiki, tableCells(table));
  attachAll(spans, records, base);
};

const partWiki = (part) => {
  if (part.kind === "template") {
    return null;
  }
  return part.data.wiki || null;
};
const placeInPart = (part, records, base) => {
  if (part.kind === "paragraph") {
    placeInParagraph(part.data, records, base);
  } else if (part.kind === "list") {
    attachAll(exactSpans(part.data.wiki, part.data.items), records, base);
  } else if (part.kind === "table") {
    placeInTable(part.data, records, base);
  } else if (part.kind === "image" && isBlock(part.data.caption)) {
    records.forEach((record) => attach(part.data.caption, record));
  }
};

const placeInField = (record) => {
  const data = record.parent?.data;
  if (!data || !record.field) {
    return;
  }
  const value = data[record.field] ?? data[normalizeKey(record.field)];
  if (isBlock(value)) {
    attach(value, record);
  }
};
const maxDepth = 20;
const partAt = (placed, offset) => {
  let lo = 0;
  let hi = placed.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (placed[mid].start <= offset) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  for (let i = lo - 1; i >= 0 && i >= lo - maxDepth; i -= 1) {
    if (offset <= placed[i].end) {
      return placed[i];
    }
  }
  return void 0;
};
const placeRoots = (section, starts, roots) => {
  const placed = [];
  section.parts.forEach((part, i) => {
    const wiki = partWiki(part);
    if (starts[i] !== null && wiki) {
      placed.push({ start: starts[i], end: starts[i] + wiki.length, part });
    }
  });
  placed.sort((a, b) => a.start - b.start);
  const groups = /* @__PURE__ */ new Map();
  roots.forEach((record) => {
    const found = partAt(placed, record.span.start);
    if (found) {
      groups.set(found, (groups.get(found) || []).concat(record));
    }
  });
  groups.forEach((records, found) => placeInPart(found.part, records, found.start));
};
const placeTemplates = (section, starts) => {
  const records = Array.from(/* @__PURE__ */ new Set([...section.templates, ...section.references]));
  records.filter((r) => r.parent).forEach(placeInField);
  const roots = records.filter((r) => r.span && !r.parent && !r.block);
  if (roots.length > 0) {
    roots.sort((a, b) => a.span.start - b.span.start);
    placeRoots(section, starts, roots);
  }
  return section;
};

const horizontalRule = (wiki) => {
  return { template: "horizontal-rule", kind: "literal", display: "block", text: "", data: null, wiki };
};
const parseChunk = (chunk, section, opts) => {
  if (chunk.kind === "table") {
    const { headers, rows } = parseTable(chunk.wiki, opts);
    if (rows && rows.length > 0) {
      return { kind: "table", data: { wiki: chunk.wiki, rows, headers } };
    }
    return null;
  }
  if (chunk.kind === "list") {
    const items = grabList(chunk.wiki.split("\n"), 0, opts).filter((s) => s.text !== "" || s.images);
    if (items.length > 0) {
      return { kind: "list", data: { items, wiki: chunk.wiki } };
    }
    return null;
  }
  if (chunk.kind === "rule") {
    const data = horizontalRule(chunk.wiki);
    section.templates.push(data);
    return { kind: "template", data };
  }
  if (chunk.kind === "image") {
    const image = parseImgString(chunk.wiki, opts);
    if (image) {
      return { kind: "image", data: image };
    }
  }
  return { kind: "paragraph", data: parseParagraph(chunk.wiki, opts) };
};
const parseParts = function(section, opts) {
  const parts = [];
  const starts = [];
  let base = 0;
  const sequence = section.sequence || [{ text: section.remaining || "" }];
  sequence.forEach((item) => {
    if (item.template) {
      parts.push({ kind: "template", data: item.template });
      starts.push(null);
      return;
    }
    splitParts(item.text).forEach((chunk) => {
      const part = parseChunk(chunk, section, opts);
      if (part) {
        parts.push(part);
        starts.push(base + chunk.start);
      }
    });
    base += item.text.length;
  });
  section.parts = parts;
  placeTemplates(section, starts);
  return section;
};

const parseSection = (section, opts = defaults$2) => {
  section = xmlTemplates(section, opts);
  section = parseHtml(section);
  section = sectionTemplates(section, opts);
  section = parseParts(section, opts);
  return section;
};

const normalize = (str) => str.toLowerCase().replace(/^citeref/, "").replace(/[\s_]+/g, "");
const surname = (str) => str.includes(",") ? str.split(",")[0] : str.trim().split(" ").pop() || "";
const yearOf = (str) => (str.match(/[0-9]{4}[a-z]?/) || [""])[0];
const text = (data, key) => data?.[key]?.text || "";
const first = (data, keys) => keys.map((k) => text(data, k)).find((s) => s) || "";
const names = (data) => {
  const found = [];
  for (let i = 1; i <= 4; i += 1) {
    const n = String(i);
    const own = i === 1 ? ["last", "surname", "author", "last1", "surname1", "author1"] : ["last" + n, "surname" + n, "author" + n];
    const name = first(data, own);
    if (!name) {
      break;
    }
    found.push(surname(name));
  }
  if (found.length > 0) {
    return found;
  }
  for (let i = 1; i <= 4; i += 1) {
    const n = String(i);
    const own = i === 1 ? ["editor-last", "editor-surname", "editor", "editor1-last", "editor-last1"] : ["editor" + n + "-last", "editor-last" + n];
    const name = first(data, own);
    if (!name) {
      break;
    }
    found.push(surname(name));
  }
  return found;
};
const citationKeys = (data) => {
  const keys = [];
  const year = text(data, "year") || yearOf(text(data, "date")) || yearOf(text(data, "publication-date"));
  const who = names(data);
  if (who.length > 0) {
    keys.push(normalize(who.join("") + year));
  }
  const ref = text(data, "ref");
  if (ref && ref !== "harv" && ref !== "none") {
    keys.push(normalize(ref));
  }
  return keys;
};
const pointerKeys = (data) => {
  const keys = [];
  const who = ["author", "author2", "author3", "author4"].map((k) => text(data, k)).filter((s) => s);
  if (who.length > 0) {
    keys.push(normalize(who.join("") + text(data, "year")));
  }
  for (let i = 1; text(data, i + "a1"); i += 1) {
    const group = [1, 2, 3, 4].map((j) => text(data, i + "a" + j)).filter((s) => s);
    keys.push(normalize(group.join("") + text(data, i + "y")));
  }
  return keys;
};

const linkSources = (data) => {
  const refs = data.sections.flatMap((section) => section.references || []);
  const index = /* @__PURE__ */ new Map();
  refs.filter((ref) => ref.format === "template").forEach((ref) => {
    citationKeys(ref.data).forEach((key) => {
      if (!index.has(key)) {
        index.set(key, ref);
      }
    });
  });
  refs.filter((ref) => ref.format === "pointer").forEach((ref) => {
    const found = pointerKeys(ref.data).map((key) => index.get(key)).find((source) => source);
    if (found) {
      ref.source = found;
    }
  });
  return data;
};

const parse = function(input, opts = {}) {
  opts = withDefaults(opts);
  input = input.replace(/[\uD800-\uDFFF]/gu, "\uFFFD");
  let data = parsePage(input, opts);
  data.sections = data.sections.map((section) => parseSection(section, opts));
  linkSources(data);
  delete data.remaining;
  data.sections.forEach((section) => {
    delete section.remaining;
    delete section.sequence;
    section.parts.forEach((part) => {
      if (part.kind === "paragraph") {
        delete part.data.remaining;
        delete part.data.starts;
      }
    });
  });
  return data;
};

const normTitle = (t) => String(t).replace(/ /g, "_").trim();
const sortByInput = function(found, input) {
  const order = {};
  input.forEach((t, i) => {
    const key = normTitle(t);
    if (order[key] === void 0) {
      order[key] = i;
    }
  });
  const byId = typeof input[0] === "number";
  const indexOf = function(o) {
    const key = byId ? String(o.meta?.pageId) : normTitle(o.requested ?? o.meta?.title ?? "");
    return order[key] ?? Infinity;
  };
  return found.sort((a, b) => indexOf(a) - indexOf(b));
};
const parseDoc = function(res, title) {
  let found = (res ?? []).filter((o) => o != null);
  if (isArray(title)) {
    found = sortByInput(found, title);
  }
  const results = found.map((o) => {
    const data = parse(o.wiki ?? "", o.meta);
    return new Document(data, o.meta, o.meta?.world || defaultWorld);
  });
  return isArray(title) ? results : results[0] ?? null;
};

var version = "10.5.0";

const defaultAgent = `wtf_wikipedia/${version} (https://github.com/spencermountain/wtf_wikipedia)`;
const makeHeaders = function(options) {
  let agent = options.userAgent || options["User-Agent"] || options["Api-User-Agent"] || defaultAgent;
  let origin;
  if (options.noOrigin) {
    origin = "";
  } else {
    origin = options.origin || options.Origin || "*";
  }
  return {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Api-User-Agent": agent,
      "User-Agent": agent,
      Origin: origin,
      "Accept-Encoding": "gzip"
    },
    redirect: "follow"
  };
};

const explain = {
  400: {
    title: "bad request",
    why: `the api couldn't understand the request - usually a malformed title or parameter.`,
    fix: `double-check the page title and any fetch options.`
  },
  403: {
    title: "request blocked",
    why: `wikimedia requires a descriptive User-Agent header, and blocks empty or generic ones.`,
    fix: `identify yourself:  wtf.fetch(title, { 'Api-User-Agent': 'my-app/1.0 (me@example.com)' })`
  },
  404: {
    title: "api not found",
    why: `no api exists at this url - the domain or path may be wrong.`,
    fix: `check the 'domain' and 'path' options - many wikis use 'w/api.php'.`
  },
  408: {
    title: "request timeout",
    why: `the server gave-up waiting for this request.`,
    fix: `try again in a moment, or fetch fewer pages at once.`
  },
  414: {
    title: "url too long",
    why: `too many page-titles (or very-long ones) packed into one request.`,
    fix: `fetch fewer pages at a time.`
  },
  429: {
    title: "too many requests",
    why: `wikimedia wants you to slow down - anonymous clients get ~10 requests/minute.`,
    fix: `run requests one-at-a-time, add a delay between them, and set an Api-User-Agent with contact-info.`
  },
  500: {
    title: "wikimedia server error",
    why: `something went wrong on their end, not yours.`,
    fix: `wait a moment and retry.`
  },
  502: {
    title: "bad gateway",
    why: `a wikimedia proxy couldn't reach its api servers.`,
    fix: `wait a moment and retry.`
  },
  503: {
    title: "servers overloaded",
    why: `wikimedia's servers are temporarily overloaded, or down for maintenance.`,
    fix: `wait ~5 seconds and retry - back-off longer if it continues.`
  },
  504: {
    title: "gateway timeout",
    why: `the api servers took too-long to respond.`,
    fix: `wait a moment and retry.`
  }
};
const apiErrors = {
  ratelimited: {
    title: "rate-limited",
    why: `you've hit a wikimedia rate-limit.`,
    fix: `slow down - run requests one-at-a-time, with a delay between them.`
  },
  maxlag: {
    title: "servers lagged",
    why: `wikimedia's databases are busy, and are asking non-urgent clients to wait.`,
    fix: `wait ~5 seconds, then retry.`
  }
};
const inBrowser = function() {
  return typeof globalThis.window !== "undefined" && typeof globalThis.window.document !== "undefined";
};
const wantsAnsi = function() {
  if (typeof process === "undefined" || !process.stderr) {
    return false;
  }
  if (process.env.NO_COLOR) {
    return false;
  }
  return process.stderr.isTTY === true;
};
let lastWarn = {};
const shouldWarn = function(key) {
  let now = Date.now();
  if (lastWarn[key] && now - lastWarn[key] < 5e3) {
    return false;
  }
  lastWarn[key] = now;
  return true;
};
const render = function(head, why, fix, url) {
  if (inBrowser()) {
    console.warn(
      `%c\u26A0 wtf_wikipedia  %c${head}
%c  ${why}
%c  \u2192 ${fix}%c${url ? "\n  " + url : ""}`,
      "color:#999",
      "color:#e6a23c; font-weight:bold",
      "color:inherit",
      "color:#3a7bd5",
      "color:#999"
    );
    return;
  }
  const y = "\x1B[33m";
  const b = "\x1B[1m";
  const c = "\x1B[36m";
  const d = "\x1B[2m";
  const r = "\x1B[0m";
  if (wantsAnsi()) {
    console.warn(`${d}\u26A0 wtf_wikipedia${r}  ${b}${y}${head}${r}
  ${why}
  ${c}\u2192 ${fix}${r}${url ? `
  ${d}${url}${r}` : ""}`);
    return;
  }
  console.warn(`\u26A0 wtf_wikipedia  ${head}
  ${why}
  \u2192 ${fix}${url ? "\n  " + url : ""}`);
};
const warnHttp = function(status, url, retryAfter) {
  if (!shouldWarn(`http-${status}`)) {
    return;
  }
  let info = explain[status] || {
    title: "request failed",
    why: `the wikimedia api responded with an http-${status} error.`,
    fix: `wait a moment and retry.`
  };
  let why = info.why;
  if (retryAfter) {
    why += `  (retry-after: ${retryAfter}s)`;
  }
  render(`${status} - ${info.title}`, why, info.fix, url);
};
const warnNetwork = function(url, e) {
  if (!shouldWarn("network")) {
    return;
  }
  if (e && e.name === "SyntaxError") {
    render(`bad response - ${e.message}`, `the response wasn't valid json.`, `check the url, and the 'path' option.`, url);
    return;
  }
  let head = "network error";
  if (e && e.message) {
    head += ` - ${e.message}`;
  }
  let why = `the request never reached wikimedia - no network, a dns failure, or a blocked cors request.`;
  let fix = `check your connection - in a browser, check cors and the 'origin' option.`;
  render(head, why, fix, url);
};
const warnApi = function(error, url) {
  let code = error.code || "error";
  if (!shouldWarn(`api-${code}`)) {
    return;
  }
  let info = apiErrors[code] || {
    title: code,
    why: error.info || `the api returned an '${code}' error.`,
    fix: `see https://www.mediawiki.org/wiki/API:Errors_and_warnings`
  };
  render(`api ${info.title}`, info.why, info.fix, url);
};
const warnDeprecated = function(head, why, fix) {
  if (!shouldWarn(`deprecated-${head}`)) {
    return;
  }
  render(head, why, fix, "");
};

const isUrl = /^https?:\/\//;
const chunkSize = 50;
const defaults = {
  lang: defaults$2.lang,
  wiki: defaults$2.project,
  domain: void 0,
  follow_redirects: true,
  path: "api.php"
  //some 3rd party sites use a weird path
};
const sleep = function(ms) {
  return new Promise((ok) => setTimeout(ok, ms));
};
const transient = /* @__PURE__ */ new Set([429, 503]);
const retryWait = function(res) {
  const after = Number(res.headers?.get?.("retry-after"));
  if (after > 0 && after <= 10) {
    return after * 1e3;
  }
  return 0;
};
const fromUrls = function(list) {
  const hosts = /* @__PURE__ */ new Set();
  const titles = list.map((item) => {
    if (typeof item !== "string" || !isUrl.test(item)) {
      return item;
    }
    const parsed = parseUrl(item);
    hosts.add(parsed.domain);
    return parsed.title;
  });
  if (hosts.size > 1) {
    throw new Error(`Can not fetch pages from different wikis in one array: ${[...hosts].join(", ")}`);
  }
  return { titles, domain: [...hosts][0] };
};
const getJson = async function(url, headers, silent, isRetry) {
  let res;
  try {
    res = await fetch(url, headers);
  } catch (e) {
    if (!silent) {
      warnNetwork(url, e);
    }
    throw e;
  }
  if (res.ok !== true) {
    const wait = retryWait(res);
    if (!isRetry && wait && transient.has(res.status)) {
      await sleep(wait);
      return getJson(url, headers, silent, true);
    }
    if (!silent) {
      warnHttp(res.status, url, res.headers?.get?.("retry-after"));
    }
    throw new Error(`HTTP ${res.status} error fetching: ${url}`);
  }
  const json = await res.json();
  if (!isRetry && json?.error?.code === "maxlag") {
    const wait = retryWait(res);
    if (wait) {
      await sleep(wait);
      return getJson(url, headers, silent, true);
    }
  }
  return json;
};
const asPageList = function(res) {
  const pages = res?.query?.pages;
  return isArray(pages) ? pages : Object.values(pages || {});
};
const isDone = function(res) {
  return res.batchcomplete === true || res.batchcomplete === "" || !res.continue;
};
const noContent = function(revs) {
  return !revs || revs.length === 0 || revs.every((r) => !r.slots && r["*"] === void 0);
};
const mergePages = function(pages, extras) {
  const byId = {};
  pages.forEach((p) => byId[p.pageid ?? p.title] = p);
  extras.forEach((p) => {
    const have = byId[p.pageid ?? p.title];
    if (!have) {
      pages.push(p);
      return;
    }
    Object.keys(p).forEach((k) => {
      if (have[k] === void 0) {
        have[k] = p[k];
      }
    });
    if (noContent(have.revisions) && !noContent(p.revisions)) {
      have.revisions = p.revisions;
    }
  });
};
const getJsonAll = async function(url, headers, silent) {
  const res = await getJson(url, headers, silent);
  if (!res?.query) {
    return res;
  }
  const pages = asPageList(res);
  let last = res;
  for (let i = 0; i < 10 && !isDone(last); i += 1) {
    last = await getJson(url + "&" + new URLSearchParams(last.continue).toString(), headers, silent);
    mergePages(pages, asPageList(last));
  }
  res.query.pages = pages;
  return res;
};
const fetchAll = async function(groups, opts, headers) {
  const found = [];
  for (const group of groups) {
    const url = makeUrl({ ...opts, title: group });
    if (!url) {
      throw new Error(`Could not create a fetch-url from '${group}'`);
    }
    const res = await getJsonAll(url, headers, opts.silent);
    if (!res) {
      throw new Error(`No JSON Data Found For ${url}`);
    }
    if (res.error && !opts.silent) {
      warnApi(res.error, url);
    }
    found.push(getResult(res, opts) || []);
  }
  return found.flat();
};
const fetchPage = function(title, options) {
  if (typeof options === "string") {
    options = { lang: options };
  }
  if (title && typeof title === "object" && "href" in title && typeof title.href === "string") {
    title = title.href;
  }
  const project = normalizeProject(options?.project ?? options?.wiki ?? defaults$2.project);
  let opts = { ...defaults, ...options, wiki: project, project };
  opts.title = title;
  if (typeof title === "string" && isUrl.test(title)) {
    opts = { ...opts, ...parseUrl(title) };
  }
  if (isArray(title) && title.some((t) => typeof t === "string" && isUrl.test(t))) {
    try {
      const { titles, domain } = fromUrls(title);
      title = titles;
      opts = { ...opts, title: titles, domain };
    } catch (e) {
      return Promise.reject(e);
    }
  }
  const headers = makeHeaders(opts);
  let groups = [opts.title];
  if (isArray(opts.title) && opts.title.length > chunkSize) {
    groups = [];
    for (let i = 0; i < opts.title.length; i += chunkSize) {
      groups.push(opts.title.slice(i, i + chunkSize));
    }
  }
  return fetchAll(groups, opts, headers).then((found) => parseDoc(found, title));
};

const wtf = function(wiki, info = {}) {
  const world = info.world || defaultWorld;
  const data = parse(wiki, info);
  return new Document(data, info, world);
};
const models = {
  Doc: Document,
  Section,
  Paragraph,
  Image,
  Images,
  Infobox,
  Link,
  List,
  Reference,
  Table,
  Template,
  Block,
  wtf
};
wtf.fetch = function(title, options, cb) {
  if (typeof cb === "function") {
    warnDeprecated(
      "callback removed",
      `wtf.fetch() no longer accepts a callback - the one passed-in will never be called.`,
      `use the promise:  let doc = await wtf.fetch(title)`
    );
  }
  return fetchPage(title, options);
};
wtf.extend = function(fn) {
  fn(models, templates, infoboxes$1, i18n, defaultWorld);
  defaultWorld.rebuild();
  refreshWrappers();
  return this;
};
wtf.plugin = wtf.extend;
wtf.version = version;

module.exports = wtf;
