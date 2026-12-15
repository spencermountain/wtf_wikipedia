# Bundled plugins

Plugins add methods to the library's classes (and sometimes to `wtf` itself).
Install pattern, identical for all of them:

```js
import wtf from 'wtf_wikipedia'
import classify from 'wtf-plugin-classify'
wtf.extend(classify)

let doc = await wtf.fetch('Toronto Raptors')
doc.classify() // { root: 'Organization', type: 'Organization/SportsTeam', score: 0.9, details: {...} }
```

All bundled plugins ship TypeScript declarations that augment the core types
automatically. They live in `./plugins/*` of this repo and are published as
`wtf-plugin-<name>`. Each plugin's README has more depth.

## classify

`doc.classify()` → `{ root: string | null, type: string | null, score: number, details }` —
guesses what the page is about (Person / Place / Organization / CreativeWork / …),
from its infobox, categories, templates, section names, title and description.
`type` is a path like `'Organization/SportsTeam'`; `score` is 0–1 confidence.
When nothing matches, `root` and `type` are `null` and `score` is 0.

## summary

- `doc.summary(options?)` → `string` — a short noun-phrase for the topic, like `'an English rock band'`
  (options: `{ article, template, infobox, sentence, category, max, min }`). It returns
  `doc.description` when the page has one, else what enwiki's infobox would generate
  (`'1997 studio album by Radiohead'`, `'American novelist (born 1969)'`, `'English art
  rock band'` — for album, song, film, video game, book, settlement, television, person,
  musical artist, company and taxobox infoboxes), else cuts one from the first sentence, else builds one from
  a category. `''` when all four fail. Core already gives
  `doc.description` (the page's own label) and `doc.intro()` (the first sentence);
  this plugin is for pages that lack a short description.
- `doc.article()` → `string` — the topic's article/pronoun: `'she'`, `'it'`, …
- `doc.tense()` → `'Past' | 'Present' | 'Future'`

## person

- `doc.birthDate()` / `doc.deathDate()` → `{ year?, month?, date? } | null` —
  **`month` is 0-based** (January = 0)
- `doc.birthPlace()` / `doc.deathPlace()` / `doc.nationality()` → `string | null`
- `doc.isAlive()` → `boolean`

## api

Document methods (all return promises):
`doc.getRedirects()`, `doc.getIncoming()`, `doc.getPageViews()`,
`doc.getHtml()`, `doc.getWikiscript()`, `doc.getExtract(opts?)`.

Transclusions - some pages import whole sections from a template, like
`{{2025–26 Bundesliga table}}`, so the parsed section is empty. These find those
templates and render them in, via the expandtemplates api:

```js
doc.transclusions()                    // Template[] - bare, unknown templates in body sections
doc.hasTransclusions()                 // boolean
let full = await doc.expandTransclusions(opts?)  // one request → a NEW Document, this one is unchanged
full.section('League table').tables()[0]       // the 18-row table
```

Only expansions that produce a table, list or paragraph are kept - navboxes,
sidebars and formatting helpers are left as they were. A doc parsed from text
(no title) still works; the api just has no page to resolve relative magic words against.

Statics on `wtf`:

```js
wtf.getRandomPage(options?)            // Promise<Document | null>   (alias wtf.random())
wtf.getRandomCategory(options?)        // Promise<string | null>
wtf.getCategoryPages(category, opts?)  // Promise<[{ pageid, ns, title }, ...]>  incl. sub-categories
wtf.getTemplatePages(template, opts?)  // pages transcluding a template
wtf.fetchList(titles, opts?)           // polite serial fetch of many pages → Promise<Document[]>
wtf.getIncoming(title, opts?)          // pages linking to a title
wtf.getRedirects(title, opts?)         // redirects pointing at a title
wtf.getHtml(title, opts?)              // the server-rendered html, via the parse api
wtf.getWikiscript(title, opts?)        // the current raw wikitext
wtf.getExtract(title, opts?)           // official plaintext - { sections: 'wiki'|'plain'|'raw' }
```

Image methods (formerly the `image` plugin). All but `mainImage()` return promises,
and accept `{ userAgent, silent }` like the other methods:

- `doc.mainImage()` → `Image | null` — the representative image (no request made)
- `img.getFile({ width? })` → `Blob | null` — download the image. Tries the commons
  file server, then the wiki's own; both allow any origin, so this works in browsers
- `doc.images().getFiles({ width?, concurrency? })` → `Array<Blob | null>` — the same for
  every image, a few at a time, in order
- `img.getMetadata({ width? })` → `object | null` — `{ file, url, thumbnail, descriptionUrl,
  width, height, size, mime, license, artist, credit, attributionRequired }` from the imageinfo api
- `doc.images().getMetadata()` → `Array<object | null>` — batched, 50 files per request
- `img.exists()` → `boolean | null` — HEAD-requests the direct file urls; no api call
- `img.commonsURL()` → `string | null` — the direct url, from `getMetadata()`
- `img.license()` → `object | null` — the license fields of `getMetadata()`

```js
const blob = await doc.images()[0].getFile({ width: 500 })
// browser:  img.src = URL.createObjectURL(blob)
// node:     fs.writeFileSync('pic.jpg', Buffer.from(await blob.arrayBuffer()))
```

## html / markdown / latex

Add an output method of the same name to `Document, Section, Paragraph,
Sentence, Image, Infobox, Link, List, Reference, Table`:

```js
wtf.extend(htmlPlugin)
doc.html()                    // whole page
doc.section('History').html() // any part
```

`doc.markdown()` and `doc.latex()` follow the same shape (`(options?) → string`).

## wikitext

`(thing).makeWikitext()` on all ten classes **plus Template** — regenerates
wiki markup from the parsed document.

## i18n

No new methods — registers non-english aliases for common templates
(citations, coord, flags, …) so non-english pages parse better.
`wtf.extend(i18nPlugin)` and parse as usual.

## debug

Page-quality heuristics on Document, each returning a reason-string or `false`:
`hasBadTable()`, `hasNoText()`, `isLongStub()`, `hasIPAPunct()`, and
`isBad()` (any of the above).

## sports

Named exports, one plugin each: `import { mlb, nhl } from 'wtf-plugin-sports'`.
`wtf.mlbSeason(team, year)` / `wtf.nhlSeason(team, year)` fetch and parse a
team-season page; `doc.mlbSeason()` parses one you already have.

## wikis (sub-plugins)

`wtf-plugin-openstreetmap`, `wtf-plugin-wikinews`, `wtf-plugin-wikivoyage`,
`wtf-plugin-wiktionary` — template/infobox registrations for those projects.

## nsfw (separate repo)

[wtf-plugin-nsfw](https://github.com/spencermountain/wtf-plugin-nsfw) —
`doc.nsfw()` flags sexual/graphic/adult articles from categories, templates,
titles and wikipedia's bad-image list.
