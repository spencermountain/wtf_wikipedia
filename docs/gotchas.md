# Gotchas — read this first if you are an LLM

Training data is full of old wtf_wikipedia examples. The API changed at v9 and
v11. This page lists what models most often get wrong, then the honest limits
of the library.

## Version differences (the big one)

| you may have learned                            | current (v11) reality                                                   | changed in  |
| ----------------------------------------------- | ----------------------------------------------------------------------- | ----------- |
| `doc.templates()[0].template`                   | templates are `Template` objects → `doc.templates()[0].json().template` | v9          |
| `doc.links()` returns strings                   | returns `Link` objects → `.page()` / `.text()` / `.json()`              | v9          |
| `doc.links(3)` returns one link                 | plural + number returns a **one-element array**                         | v9          |
| `wtf.random()`, `wtf.category()` on core        | moved to `wtf-plugin-api` (`getRandomPage`, `getCategoryPages`)         | v9          |
| `doc.dates()`                                   | removed                                                                 | v9          |
| coordinates: infobox entries have `lng`         | every coordinate is `{ lat, lon }`                                      | v11         |
| classify empty result `{ detail, type, score }` | always `{ root, type, score, details }`                                 | classify v3 |
| runs on Node 12/14/16, uses cross-fetch         | native fetch, Node ≥ 18                                                 | v11         |
| `paragraph.lists()`                             | removed — lists, block images and tables are **section parts**: `section.parts()` / `section.lists()` | v11 |
| `section.json().paragraphs[0].lists`            | lists, block images and tables are section arrays: `section.json().lists`, `.images`, `.tables`; each part's `order` is its place in the section, so they interleave; `title` is a string | v11 |
| `image.json().caption.text`                     | `image.json().text` — the caption is the image's text; its links sit beside `file` | v11 |
| `doc.json({ sentences: false })`                | sizes: `doc.json('xs' \| 'sm' \| 'md' \| 'lg' \| 'xl')`; an options object means `'lg'` | v11 |
| a quote's text is in `doc.sentences()`           | a block template on its own line (`{{quote}}`, `{{blockquote}}`, an infobox, a hatnote) is a part of its section, not prose: its text is in `section.text()` and in `section.parts()`, and it shows as `'template'` in `.order()` and carries `order` in json, but it is in no paragraph or sentence | v11 |
| `ref.kind === 'citation'`                        | `kind` is the template that made it (`'cite web'`, `'sfn'`, `null` for a bare `<ref>`); `ref.format` says what it is: `'template'`, `'pointer'` or `'text'`, and `ref.source()` finds a pointer's citation. References come in page order, with `<ref>` tags and templates found in one pass | v11 |
| `doc.infoboxes()` sorted biggest-first          | page order; `doc.infobox()` is the first in the lead; infoboxes are also in `.templates()` | v11 |
| `template.json().data.title` is a string        | every data value is a block: `data.title.text`; a parsed number is `data.lat.number`; same for references | v11 |
| positional params in `template.json().data.list` | keyed as mediawiki numbers them: `data['1']`, `data['2']`, …                | v11         |
| `template.json().links`, `infobox.json().links` | gone — each field carries its own `links`; `.links()` still gathers them     | v11         |
| `doc.json().infobox.data.name` is a string      | a block, like the infobox's entry in `templates`: `data.name.text`             | v11         |

## Methods that do not exist (commonly hallucinated)

- `doc.html()`, `doc.markdown()`, `doc.latex()` — **plugins**, not core
- `doc.summary()`, `doc.classify()`, `doc.birthDate()` — plugins. Core has
  `doc.description` (the page's own short description) and `doc.intro()` (the
  lead's first sentence) — `summary()` only adds a guess for pages without one
- `doc.infobox('birth_place')` — the clue selects _which infobox_, not a field.
  Field access is `doc.infobox().get('birth_place')`
- `doc.category()` does not fetch a category listing — it returns this page's
  first category string. Category listings are `wtf.getCategoryPages()` (api plugin)
- `wtf.parse()` — the parser is calling `wtf(text)` itself
- `section.html`, `image.src` as properties — everything is a **method call**

## Return-type traps

- `wtf.fetch()` of a missing page resolves **`null`**, it does not throw.
- Singular getters (`.section()`, `.link()`, `.sentence()`, …) return `null`
  on a miss, on every class.
- `infobox.get('missing key')` returns `undefined` — use optional chaining:
  `infobox.get('key')?.text()`.
- `reference.text()` and `infobox.text()` intentionally return `''`.
  `image.text()` is the caption, and `table.text()` is a tab-separated grid —

- `.templates()` content: known **data** templates are parsed rich, unknown
  templates are kept as `{ template: '<name>' }` + raw params, but known
  **text-only** templates (like `{{convert}}`) are folded into `.text()` and
  do not appear in the list. Infoboxes **do** appear, with `kind: 'infobox'`.
- `.text()` deliberately omits infobox, template, table and reference content.
  A page that is mostly tables can have nearly empty text.
- Nested/edge-case wikitext is lossy. This is by design; wikitext is not a
  context-free grammar and full fidelity is impossible.
- Only the wikitext of the page itself is parsed — **transcluded** content
  (except the templates the library knows) is not expanded. A bare unknown
  template like `{{2025–26 Bundesliga table}}` parses to `{ kind: null, data: {} }`
  and its section looks empty. `wtf-plugin-api` adds `doc.hasTransclusions()` and
  `await doc.expandTransclusions()` to render those in (one api request).
- `.images()` sees `[[File:...]]` links, gallery entries and infobox images;
  images inserted by obscure templates may be missed.
- Redirect pages parse to a nearly-empty doc — check `.isRedirect()` before
  assuming content. Same for `.isDisambiguation()`.

## Environment traps

- ESM and CommonJS both work (`import wtf from` / `const wtf = require(...)`)
  — but the browser build is a separate file (`wtf_wikipedia-client.min.js`,
  the `unpkg` field) exposing a global `wtf`.
- The classes (`Document`, `Section`, …) are **type-only exports**. At runtime
  the default export carries just `fetch`, `extend`, `plugin`, `version`.
  Get classes via a plugin's `models` argument.
- Fetch calls a live API: respect etiquette (see fetch.md), don't hammer it
  in tests. Missing network → rejected promises.
