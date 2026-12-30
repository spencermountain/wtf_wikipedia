# API reference

Exact signatures, matching `types/index.d.ts` (the authoritative, hand-written
type declarations). Every example below was run against the current source.

Conventions:

- Plural accessors (`.links()`, `.sections()`, …) return a **collection**: a real
  `Array`, so `.map`, `.filter`, `[0]` and `.length` all work, plus the item's
  own methods mapped across it — `doc.links().page()` is
  `doc.links().map((l) => l.page())`. `.filter()`/`.map()`/`.slice()` return a
  plain array. `.sections()` and `.paragraphs()` are plain arrays.
- Singular accessors exist only where a "first" is useful: `doc.section(clue)`,
  `doc.infobox()`, `doc.link(clue?)` and `doc.template(clue?)`. For everything
  else, index the collection: `doc.links()[2]`.
- `.json(size?)` returns plain serializable data, in one of five sizes (see
  [json sizes](#json-sizes)). The default is `'lg'`. `.text(options?)` returns
  plaintext (see [text options](#text-options)) and `.wikitext()` the original
  markup. Every class has all three.
- Metadata on a Document (`title`, `pageID`, …) are **properties**, not methods.

## json sizes

`.json(size)` takes `'xs'`, `'sm'`, `'md'`, `'lg'` (the default) or `'xl'`.
Each size only adds keys to the one before it, so a consumer written against
`sm` keeps working on `lg`. Anything else, including the old options object,
means `'lg'`.

| size | adds                                                                                                                    |
| ---- | ----------------------------------------------------------------------------------------------------------------------- |
| `xs` | page metadata: `title, pageID, wikidata, description, intro, image, categories, redirect, isDisambiguation, isStub` |
| `sm` | `infobox` (the main infobox, every field as `{ text }`) and `sections`, each `{ title, depth, index, paragraphs, lists, images, tables }` with every part as `{ text, order }` |
| `md` | structure on every part: `items` on lists, `file` and `url` on images, `rows` and `headers` on tables; `templates` and `references` on every section |
| `lg` | `links`, `bolds` and `italics` on every block; `sentences` and inline `images` on paragraphs                           |
| `xl` | `wiki` — the original markup of the document, each section, part, template and reference |

```js
doc.json('xs') // one row per page
doc.json('sm').sections[0].tables[0].order // 3 - its place among the section's parts, so the four arrays interleave
doc.json('sm').sections[0].images // [{ text: 'a caption' }, …]
doc.json('md').sections[0].templates // every template in the lead, the infobox included
```

Average size per page, across the test corpus: xs 1kb, sm 16kb, md 40kb, lg 64kb, xl 177kb.

The shapes are spelled out in [json-format.md](./json-format.md).

## wtf (the default export)

```ts
wtf(wikitext: string, options?: DocumentOptions): Document
wtf.fetch(title, options?): Promise<Document | Document[] | null>  // see fetch.md
wtf.extend(plugin): typeof wtf   // install a plugin — see plugins.md
wtf.plugin(plugin): typeof wtf   // alias of extend
wtf.version: string
```

`DocumentOptions` (all optional): `title`, `pageID` (or `id`), `namespace` (or
`ns`), `lang` (or `language`), `domain`, `project`, `wikidata`, `description`,
`timestamp`, `revisionID`, `pageImage`, `displayTitle`, `defaultSort`,
`userAgent`. Pass `title` when parsing
raw wikitext if you want `doc.title` / `doc.url()` to work:

```js
let doc = wtf(str, { title: 'Glastonbury', lang: 'en' })
doc.url() // 'https://en.wikipedia.org/wiki/Glastonbury'
```

## Document

Metadata — plain get/set properties:

| property       | type                       | notes                                                 |
| -------------- | -------------------------- | ----------------------------------------------------- |
| `.title`       | `string \| null`           | from options, else guessed from the first bolded text |
| `.pageID`      | `number \| null`           |                                                       |
| `.wikidata`    | `string \| null`           |                                                       |
| `.domain`      | `string \| null`           | default `'wikipedia.org'`                             |
| `.language`    | `string \| null`           | default `'en'`                                        |
| `.namespace`   | `string \| number \| null` | numeric IDs preserved, including `0`                  |
| `.description`  | `string \| null`           | the [short description](https://en.wikipedia.org/wiki/Wikipedia:Short_description), a noun phrase like `'English rock band'` — from the api when fetched (any language), else the page's `{{short description}}` template, under its enwiki redirects too (localized names come with `wtf-plugin-i18n`). The fetched value is authoritative: enwiki infoboxes generate descriptions that never appear in the wikitext |
| `.timestamp`    | `string \| null`           | last-edit time, when fetched                          |
| `.revisionID`   | `number \| null`           |                                                       |
| `.pageImage`    | `string \| null`           | url of the representative image, when fetched - direct `upload.wikimedia.org` form when the api gives one. Set a file name or a url |
| `.displayTitle` | `string \| null`           | rendered title (`{{DISPLAYTITLE}}`), falls back to `.title` |
| `.defaultSort`  | `string \| null`           | category sort-key, like `'de Beauvoir, Simone'`       |

```js
doc.title = 'Glastonbury' // set
doc.title // 'Glastonbury'
```

Methods:

| method                                                    | returns            | notes                                     |
| --------------------------------------------------------- | ------------------ | ----------------------------------------- |
| `.url()`                                                  | `string \| null`   | built from title + language + domain      |
| `.options()`                                              | `DocumentOptions`  | the options the doc was created with      |
| `.isRedirect()`                                           | `boolean`          |                                           |
| `.redirectTo()` (aliases `.redirect()`, `.redirectsTo()`) | `LinkJson \| null` | `{ type, page, text, wiki, anchor? }`     |
| `.isDisambiguation()` / `.isDisambig()`                   | `boolean`          | authoritative when fetched, else heuristic |
| `.isStub()`                                               | `boolean`          |                                           |
| `.intro()`                                                | `string \| null`   | first sentence of the lead, as a full sentence; null for redirects, disambiguation pages, non-article namespaces, or no lead prose. see `.description` for the page's own one-line label |
| `.debug()`                                                | `Document`         | prints the section outline to the console |

```js
wtf('#REDIRECT [[Toronto Raptors]]').redirectTo()
// { type: 'internal', page: 'Toronto Raptors', text: 'Toronto Raptors', wiki: '[[Toronto Raptors]]' }
```

Content accessors — all search the whole document. Every plural takes an optional
**number**: `doc.links(3)` is the fourth link as a **one-element array**, and a
missing index is `[]`, so the result is always a collection:

| method                           | returns                 | notes                                                                                                                |
| -------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `.categories()`                  | `string[]`              |                                                                                                                      |
| `.comments()`                    | `string[]`              | raw `<!-- html comments -->`                                                                                         |
| `.sections(n?)`                  | `Section[]`             | flat list, in page order, including the lead section                                                                 |
| `.section(clue?)`                | `Section`               | by **index** or **title** (trimmed, case-insensitive); defaults to `0`. Misses return an empty Section, never `null` |
| `.paragraphs(n?)`                | `Paragraph[]`           |                                                                                                                      |
| `.sentences(n?)`                 | `Collection<Sentence>`  |                                                                                                                      |
| `.images(n?)`                    | `Collection<Image>`     | infobox and gallery images first, then inline ones                                                                   |
| `.links(clue?)`                  | `LinkCollection`        | in document order; a string clue keeps the links to that page                                                        |
| `.link(clue?)`                   | `Link \| null`          | the first link, the nth, or the first to the given page name                                                         |
| `.lists(n?)`                     | `Collection<List>`      |                                                                                                                      |
| `.tables(n?)`                    | `Collection<Table>`     |                                                                                                                      |
| `.templates(clue?)`              | `TemplateCollection`    | a string clue filters by template name, type or kind; a number picks the nth                                         |
| `.template(clue?)`               | `Template \| null`      | the first template, the nth, or the first with that name                                                             |
| `.infoboxes(n?)`                 | `InfoboxCollection`     | every top-level infobox, in page order                                                                               |
| `.infobox()`                     | `Infobox \| null`       | the main infobox: the first in the lead section, else the first on the page                                          |
| `.references(n?)` / `.citations()` | `Collection<Reference>` |                                                                                                                    |
| `.coordinates(n?)`               | `Coordinate[]`          | plain objects, see below                                                                                             |

Output:

| method           | returns  | notes                                                                                                                                                       |
| ---------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.text(options?)` | `string` | readable prose. Infoboxes, templates, references and tables are omitted; lists are kept. See [text options](#text-options)                                   |
| `.json(size?)`   | `object` | `{ title, pageID, wikidata, description, intro, image, categories, redirect, isDisambiguation, isStub, infobox, sections }` — see [json sizes](#json-sizes) |
| `.wikitext()`    | `string` | the original markup                                                                                                                                         |

## Section

`doc.section('History')` or `doc.sections()[1]`.

- `.title()` → `string` (empty for the lead section)
- `.index()` → `number | null` — position in `doc.sections()`
- `.depth()` → `number` — `0` for `==`, `1` for `===`, and so on
- `.parts()` → `Array<Paragraph | List | Image | Table | Template | Infobox>` — every
  block-level piece of the section in page order. A block template standing on its
  own line is a part, as the Template (or Infobox) itself; its `.kind` is the
  template's own, so read the part kind from `.order()`
- `.order()` → `PartKind[]` — the kind of every part, in page order. The nth
  `'table'` in it is `tables()[n]`; the nth `'template'` is the nth of
  `templates().block()`
- `.sentences()`, `.paragraphs()`, `.links()`, `.tables()`, `.templates(clue?)`,
  `.coordinates()`, `.lists()`, `.images()`,
  `.references()`/`.citations()` — same as on Document, scoped to this section
  (not its subsections). Each takes the same optional number, picking the nth
  within the section
- `.text(options?)`, `.json()`, `.wikitext()` — `.text()` takes the same [text options](#text-options) as Document

`.json()` → `{ title, depth, index, paragraphs, lists, images, tables, templates, references }`.
`title` is a string. Each array holds that kind's own `.json()`, in page order,
and every part carries `order`, its place among all the section's parts, so the
arrays interleave back into the page. A block template on its own line is a part
too, and its entry in `templates` (from `md`) carries the same `order`. `images`
holds standalone images; inline ones sit in their paragraph. Paragraphs, lists and the
text of block templates (a quote, say) are joined into `.text()`; images and
tables are not.

```js
let doc = wtf('hi\n[[File:A.jpg|thumb|cap]]\n* one\n\n{|\n|x\n|}')
doc.sections()[0].parts().map((p) => p.kind) // ['paragraph', 'image', 'list', 'table']
doc.sections()[0].order() // the same
doc.sections()[0].json().images // [{ text: 'cap', order: 1, file: 'File:A.jpg', url, … }]
```

```js
let doc = wtf('==A==\nhi\n===B===\nyo')
doc.sections().map((s) => [s.title(), s.depth()]) // [['', 0], ['A', 0], ['B', 1]]
doc.section('b').text() // 'yo'
doc.section('nope').sentences().length // 0
```

Sections are a flat list; walk `depth()` and `index()` to find subsections:

```js
const kids = (doc, title) => {
  const parent = doc.section(title)
  const out = []
  for (const s of doc.sections().slice(parent.index() + 1)) {
    if (s.depth() <= parent.depth()) break
    out.push(s)
  }
  return out
}
```

## Paragraph

A paragraph is prose only: `.sentences()`, `.images()` (inline images, in the
running text), `.links()`, plus `.text()` / `.json()` / `.wikitext()`. A list,
a standalone image or a table ends the paragraph; they are section parts of
their own, so text after a list starts a new paragraph.

`.json()` → `{ text, sentences, images }` — sentences and inline images arrive at `lg`.

## Sentence

- `.text()` → `string`
- `.links()` → `LinkCollection`
- `.bolds()` / `.italics()` → `{ text, start, end }[]` — offsets into `.text()`
- `.templates()` / `.references()` → the templates and references that sit in
  this text, in order. A `<ref>` after the period belongs to the sentence before
  it. The section still lists every one; this says where each sits
- `.json()` → `{ text, links?, bolds?, italics? }`

```js
wtf("Hello '''there''' [[world]].").sentences()[0].json()
// { text: 'Hello there world.',
//   links: [{ type: 'internal', page: 'World', text: 'world' }],
//   bolds: [{ text: 'there', start: 6, end: 11 }] }
```

Table cells, list items, image captions and template fields are the same shape
(`Block` in the types): `.text()`, `.links()`, `.bolds()`, `.italics()`,
`.templates()`, `.references()`, `.json()`, `.wikitext()`.

```js
let doc = wtf('Born in Paris.<ref>{{cite web|title=Birth}}</ref> Died in Rome.')
doc.sentences()[0].references().title() // ['Birth']
doc.references()[0].sentence().text() // 'Born in Paris.'
```

## Link

- `.type()` → `'internal' | 'external' | 'interwiki'`
- `.page()` → `string` — target page, first letter capitalised (`''` for external)
- `.text()` → `string` — display text (falls back to the page name)
- `.anchor()` → `string` — the `#section` part, if any
- `.wiki()` → `string` — the language/project prefix of an interwiki link (`'fr'`), else `''`
- `.href()` → `string` — a usable URL for any type
- `.json()` → `{ type, page?, text, anchor?, site?, lang?, inline? }`

Collections of links add `.internal()`, `.external()` and `.interwiki()` filters.

```js
wtf('[[Paris#Food|food]] [[:fr:Paris|Paris]] [http://x.com x]').links().json()
// [{ type: 'internal', page: 'Paris', text: 'food', anchor: 'Food' },
//  { type: 'interwiki', page: 'Paris', text: 'Paris', lang: 'fr', inline: true },
//  { type: 'external', site: 'http://x.com', text: 'x' }]
```

A bare `[[fr:Paris]]` is an _interlanguage_ link: it is listed with
`inline: false` and does not appear in `.text()`, matching how MediaWiki
renders it. `[[:fr:Paris|Paris]]` (leading colon) is an inline link.

## Image

```js
let img = wtf('[[File:Duveneck Whistling Boy.jpg|thumb|a caption]]').images()[0]
img.file() // 'File:Duveneck_Whistling_Boy.jpg'  (prefix added, spaces → underscores)
img.url() // 'https://en.wikipedia.org/wiki/Special:Redirect/file/Duveneck_Whistling_Boy.jpg'
img.src() // same as .url()
img.thumbnail() // same + '?width=300'  — .thumbnail(500) to size
img.caption() // 'a caption'
img.alt() // '' unless |alt= was given
img.format() // 'jpg'
img.links() // links inside the caption
img.text() // 'a caption'
img.json() // { text: 'a caption', file, url, alt?, links? }  // the caption is text; its links sit beside the file
```

Urls use the document's language and domain, so a `{ lang: 'de' }` document
yields `de.wikipedia.org` urls. The redirect endpoint resolves files hosted on
commons or on the wiki itself, and rounds `?width=` up to the sizes the servers
render (20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920). It works in `<img>`
tags and from node, but a browser's `fetch()` of it is blocked by CORS. On a
fetched page, every instance of the page-image carries the api's direct
`upload.wikimedia.org` url instead, and `.thumbnail()` derives the direct
thumbnail at the same buckets. For downloading or verifying any image, see
the [api plugin](./plugins.md#api).

## Template

Templates are `{{name|...}}` structures. `.json()` is the way in:

```js
wtf('{{coord|43.6|-79.4}}').templates()[0].json()
// { template: 'coord', kind: 'coord', display: 'inline', text: '43.6°N 79.4°W',
//   data: { lat: { text: '43.6', number: 43.6 }, lon: { text: '-79.4', number: -79.4 } } }
```

- `.json()` → `{ template, kind, display, text, data }` — `template` is the
  name as written, `kind` is the parser family that handled it (`'coord'`,
  `'cite web'`, `'infobox'`, … or `null` for unknown templates), `data` the
  parsed params. Every value in `data` is a block `{ text, links?, … }`, a
  number a handler parsed rides beside the text as `number`, and positional
  params are keyed `'1'`, `'2'`, … — see [json format](json-format.md)
- `.get(key)` → `Block | undefined` — a param, trying each key when given several
- `.list()` → `Collection<Block>` — the positional params `'1'`, `'2'`, … in order
- `.getText(key)`, `.getNumber(key)`, `.getDate(key)`, `.getPage(key)`,
  `.getPageOrText(key)` — plain values from a param, `null` when missing
- `.type` → `string` — the template name (property)
- `.kind` → `string | null` (property)
- `.display` → `'block' | 'inline' | 'none'` (property) — whether the template takes
  its own line on the page, sits within the prose, or renders nothing. Built-ins
  declare it by the folder they ship in, and `world.display` overrides it by kind
  or name (`{ hatnote: 'block' }`). An unknown template is `'none'`. A block
  template standing on its own line is a part of its section: it appears in
  `section.parts()` and as `'template'` in `section.order()`. One inside a
  table, a line of prose or another template is not
- `.text()` → what the template renders inline (often `''`)
- `.sentence()` → `Block | null` — the sentence, list item, table cell, caption
  or field value the template sits in. `null` for a block template standing on
  its own line, or one alone on a line that rendered as nothing
- `.links()` → every link in the params, `.wikitext()`

Which templates appear in `.templates()`:

- **known data templates** (coord, convert, …) — parsed into `data`
- **unknown templates** — kept, with `kind: null` and positional params under `data['1']`, `data['2']`, …
- **known text-only templates** (nowrap, lang, …) — consumed into `.text()`
  output and **not** listed
- **infoboxes** — listed, with `kind: 'infobox'`. `.templates('infobox')`
  selects them; `.infoboxes()` returns the same data as `Infobox` objects
- **citations** — not listed here; see `.references()`

A clue matches a template's name (`'coord'`), its type, or its kind (`'infobox'`).

Collections of templates add `.block()`, `.inline()` and `.displayNone()` filters.
Each returns a collection, so `.json()` and the rest still chain:

```js
let doc = wtf(`{{short description|a painter}}
{{main|Painting}}
born {{start date|1894}}`)
doc.templates().block().json() // [{ template: 'main', kind: 'hatnote', display: 'block', … }]
doc.templates().inline().text() // ['1894']
doc.templates().displayNone().length // 1 - the short description
```

## Infobox

```js
let inf = wtf('{{Infobox person|name=Jane|birth_place=Toronto}}').infobox()
// .infobox() is the first infobox in the lead section, else the first on the page
inf.type() // 'person'
inf.get('Birth Place') // a Block — keys are case/space/underscore-insensitive
inf.get('nope') // undefined
inf.getFirst(['dob', 'birth_date']) // first key that exists, or undefined
inf.getAll(['name', 'birth_place']).text() // ['Jane', 'Toronto']
inf.image() // Image | undefined
inf.images() // every image field
inf.coordinates() // Coordinate | null
inf.links() // links in any field
inf.display // 'block'
inf.json() // { template: 'Infobox person', kind: 'infobox', display: 'block', text: '', data: { name: { text, links }, … } } - fields are blocks; links arrive at lg
```

## Table

```js
let t = wtf('{| class=wikitable\n! name !! age\n|-\n| jane || 40\n|}').tables()[0]
t.rows() // [{ name: 'jane', age: '40' }]  — plain strings, keyed by normalised header
t.cols() // ['name', 'age']
t.getRows('name') // ['jane']
t.getRows(['name', 'age']) // [['jane', '40']]
t.headers().text() // ['name', 'age']
t.cells() // every cell as a Block
t.text() // 'name\tage\njane\t40' — a header line, then one tab-separated line per row
t.json() // { text, rows: [{ name: { text }, … }], headers: [{ text }] }
t.links()
```

Tables without headers get `col1`, `col2`, … keys.

## List

- `.lines()` / `.items()` → `Collection<Block>` — one per bullet, nested items flattened
- `.links()`
- `.json()` → `{ text, items: [{ text, links? }] }`
- `.text(options?)` → one ` * item` per line, numbered items as ` 1) item`. `{ lists: 'bare' }` drops the markers

## Text options

`doc.text()`, `section.text()` and `list.text()` take an options object. Each
subject is `'none'` (hidden), `'bare'` (the words only) or its fullest form.
`false` means `'none'` and `true` the fullest form. Defaults match a bare
`.text()` call.

| option     | values                                                | default  |
| ---------- | ----------------------------------------------------- | -------- |
| `headings` | `'none'`, `'bare'`, `'markdown'` (alias `'full'`), `'wikitext'` | `'none'` |
| `lists`    | `'none'`, `'bare'`, `'full'`                             | `'full'` |

- `headings: 'bare'` prints a section title on its own line as `History:`;
  `'markdown'` as `## History`, nesting by depth; `'wikitext'` as
  `== History ==`. The lead has no title. A section with no prose still prints
  its heading, so the outline is complete.
- `lists: 'bare'` prints one item per line with no bullet or number.
  `'none'` drops lists.
- Sections are joined by a blank line; a section that renders to nothing is
  skipped.
- An unknown value warns once and uses the default.

```js
let doc = wtf('Intro.\n==History==\nSome history.\n* a\n# one\n==Notes==\n{{reflist}}')
doc.text()
// 'Intro.\n\nSome history.\n * a\n 1) one'
doc.text({ headings: 'markdown', lists: 'bare' })
// 'Intro.\n\n## History\nSome history.\na\none\n\n## Notes'
doc.section('History').text({ headings: 'bare', lists: false })
// 'History:\nSome history.'
```

## Reference

- `.title()` → `string` — a citation's title, a pointer's author and year
  until it is resolved, the text of a text reference
- `.kind` → `string | null` — the template that made it, as for any template:
  `'cite web'`, `'cite book'`, `'sfn'`; `null` for a bare `<ref>` with no template
- `.format` → `'template' | 'pointer' | 'text'` — what the reference is: a
  citation template with its own fields, a pointer (`{{sfn}}`, `{{harvnb}}`) to one
  elsewhere on the page, or text: a bare `<ref>`, or a footnote template (`{{refn}}`,
  `{{efn}}`), kept as `data.inline`
- `.source()` → `Reference | null` — the citation a pointer refers to, found on
  the page by the surnames and year both build their anchor from
- `.resolve()` → `this` — copy the source's fields onto a pointer, keeping the
  pointer's own, such as its page. `doc.references().resolve()` does them all
- `.sentence()` → `Block | null` — the sentence, list item, table cell, caption
  or infobox field the reference sits in. A citation inside a `<ref>` sits where
  the tag was; a bare bibliography bullet, dropped as an empty list item, sits in nothing
- `doc.infobox().get('coach').references()` lists the ones in that field
- `.json()` → `{ template, kind, format, display, text, data, name?, group? }` — `display` is `'inline'`
- `.links()`, `.wikitext()`; `.text()` returns `''`

## Coordinate (plain object, not a class)

From `{{coord}}` templates and infobox lat/long fields, merged into one list:

```js
wtf('{{coord|43.6|-79.4|display=title}}').coordinates()
// [{ lat: 43.6, lon: -79.4, display: 'title', wiki: '{{coord|43.6|-79.4|display=title}}' }]
```

Always `lat` / `lon`, signed decimals (in ≤ v10 the infobox entries used `lng` — see gotchas).

## Removed in v11

These appeared in older docs and no longer exist: Section navigation
(`.children()`, `.parent()`, `.nextSibling()`, `.previousSibling()`,
`.remove()`), the singular accessors other than `section`/`infobox`
(`.sentence()`, `.paragraph()`, `.category()`, …), `.plaintext()` and `.keyValue()`
aliases, `Link.site()` (use `.href()`), and metadata _methods_ like
`.title()` (now the `.title` property). See `changelog.md`.
