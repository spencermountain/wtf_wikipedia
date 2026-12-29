# json format

`doc.json(size)` returns one object per page. `size` is `'xs'`, `'sm'`, `'md'`,
`'lg'` (the default) or `'xl'`, and each size only adds keys to the one before
it, so anything written against `sm` keeps working on `lg`. The examples
below are from `wtf.fetch('Dogs Playing Poker')`.

## xs — page metadata

```js
{
  title: 'Dogs Playing Poker',
  pageID: 953263,
  description: 'Set of paintings by Cassius Marcellus Coolidge',  // string | null - the short description, from the api or the page's template
  intro: 'Dogs Playing Poker is the informal name for a series of oil paintings by American artist Cassius Marcellus Coolidge created between 1894 and 1910.',  // the lead's first sentence. string | null
  image: 'https://upload.wikimedia.org/wikipedia/commons/7/7a/Cassius_Marcellus_Coolidge_-_Poker_Game_%281894%29.png',  // string | null
  categories: ['1894 paintings', '1903 paintings', '1910 paintings', 'American paintings', …],
  redirect: null,                                             // 'Page#Anchor' for a redirect page
  isDisambiguation: false,
  isStub: false,
}
```

## sm — adds `infobox` and `sections`

The main infobox, with every field as `{ text }`, and each section's
paragraphs, lists, images and tables as `{ text, order }`, where `order` is the
part's place among all the parts of its section, so the arrays interleave back
into page order:

```js
{
  …xs,
  infobox: {                      // null when the page has none. the same shape as its entry in templates, at md
    template: 'Infobox artwork',
    kind: 'infobox',
    display: 'block',
    text: '',
    data: {
      title: { text: 'Dogs Playing Poker' },
      artist: { text: 'Cassius Marcellus Coolidge' },
      year: { text: '1894–1910' },
      medium: { text: 'Oil on canvas (series of 18 works)' },
      museum: { text: 'Lucas Museum of Narrative Art (Poker Game, 1894)' },
      …
    },
  },
  sections: [
    {
      title: '',                  // the lead section
      depth: 0,                   // 0 for ==h2==, 1 for ===h3===, …
      index: 0,                   // position in the page
      paragraphs: [
        { text: 'Dogs Playing Poker is the informal name for a series of …', order: 2 },  // parts 0 and 1 are the redirect hatnote and the infobox
        …
      ],
      lists: [],
      images: [],
      tables: [],
    },
    { title: 'Description', depth: 0, index: 1, paragraphs: […], lists: [], images: [], tables: [] },
    {
      title: 'Coolidge paintings', depth: 0, index: 2,
      paragraphs: [{ text: 'The titles in the Brown & Bigelow series are:', order: 9 }, …],
      lists: [{ text: " * A Bachelor's Dog – reading the mail\n * A Bold Bluff – poker\n * …", order: 10 }, …],
      images: [
        { text: 'Pinched with Four Aces (1903)', order: 0 },    // the caption
        { text: 'A Friend in Need (1903)', order: 1 },
        …
      ],
      tables: [],
    },
    …
  ],
}
```

Each array is in page order, and every part carries `order`, its place among
all the parts of its section, counting every kind, so sorting the four arrays
together by it gives the page back. A block template on its own line - an
infobox, a hatnote, a quote - is a part too: its entry in `templates`, which
arrives at `md`, carries the same `order`, and other templates have none. `text` is always a
plain string: a list is ` * ` lines, a table is tab-separated with a header
line, an image is its caption. `images` holds standalone images; one inline in
a paragraph stays with that paragraph, at `lg`.

## md — adds structure, `templates` and `references`

Every part gains its own keys, beside `text`:

```js
paragraphs: [{ text }]                                    // sentences arrive at lg
images: [{ text,
    file: 'File:Pinched_with_Four_Aces.jpg',
    url: 'https://en.wikipedia.org/wiki/Special:Redirect/file/Pinched_with_Four_Aces.jpg',
    alt: '…',                                             // optional
}]
lists: [{ text, items: [{ text: "A Bachelor's Dog – reading the mail" }, { text: 'A Bold Bluff – poker' }, …] }]
tables: [{ text,                                          // this page has no table; from 'Toronto Blue Jays'
    headers: [{ text: 'No.' }, { text: 'Inductee' }, { text: 'Position' }, { text: 'Tenure' }, { text: 'Notes' }],
    rows: [
      { 'no.': { text: '12' }, inductee: { text: 'Roberto Alomar' }, position: { text: '2B' }, tenure: { text: '1991–1995' }, notes: { text: '' } },
      …
    ],
}]
```

Every section gets its templates and references. The lead section:

```js
{
  title: '', depth: 0, index: 0,
  paragraphs: […], lists: [], images: [], tables: [],
  templates: [
    { template: 'short description', kind: 'short description', display: 'none', text: '',
      data: { description: { text: 'Set of paintings by Cassius Marcellus Coolidge' } } },
    { template: 'italic title', kind: null, display: 'none', text: '', data: {} },     // kind is null for unrecognized templates
    { template: 'redirect', kind: 'redirect', display: 'block', order: 0, text: '', data: { redirect: { text: 'A Friend in Need' } } },  // a part of the section, so it has an order
    { template: 'Start date', kind: 'date', display: 'inline', text: '1894', data: { year: { text: '1894' }, text: { text: '1894' } } },
    { template: 'Infobox artwork', kind: 'infobox', display: 'block', order: 1, text: '',
      data: { title: { text: 'Dogs Playing Poker' }, artist: { text: 'Cassius Marcellus Coolidge' }, … } },
    …
  ],
  references: [
    { template: 'Cite web', kind: 'cite web', format: 'template', display: 'inline', name: 'luckydog', text: '',   // name and group are optional
      data: { url: { text: 'http://www.tenbyten.net/luckydog.html' }, title: { text: 'Lucky Dog!' }, first: { text: 'Annette' },
              last: { text: 'Ferrara' }, work: { text: 'Ten by Ten Magazine' }, date: { text: 'April 2008' }, location: { text: 'Chicago' }, … } },
    { template: 'ref', kind: null, format: 'text', display: 'inline', text: '',        // a bare <ref> with no cite template
      data: { inline: { text: '"A New York auction offers artistic treats for dog lovers", San Jose Mercury News (Feb 11, 2005).' } } },
    …
  ],
}
```

`templates` includes infoboxes (`kind: 'infobox'`) and excludes references. A
reference's `kind` is the template that made it, like any template, and `format`
says what it is: `'template'`, `'pointer'` (an `{{sfn}}` pointing at a citation
elsewhere on the page) or `'text'` (a bare `<ref>`, or a footnote template). A
pointer's json holds only its own fields; `doc.references().resolve()` first copies
its source's in.
Template names keep their wikitext casing (`Cite web` and `cite web` both
occur). `text` is what the template renders to, and is usually empty. `display`
is `'block'`, `'inline'` or `'none'`: whether the template takes its own line on the
page, sits within the prose, or renders nothing. Unrecognized templates render
nothing, so they are `'none'`.

Every template is `{ template, kind, display, text, data }`, whether or not a
handler knows it. Every value in `data` is a block like any other text on the
page: `{ text }` here, with its `links`, `bolds` and `italics` at lg. A value a
handler parsed as a number carries it beside the text, at every size:
`{{coord|43.6|-79.4}}` gives `data: { lat: { text: '43.6', number: 43.6 }, lon: { text: '-79.4', number: -79.4 } }`.
Positional params are keyed as mediawiki numbers them: `{{foo|a|b}}` gives
`data: { 1: { text: 'a' }, 2: { text: 'b' } }`. A template has no links of its
own: each field carries the links inside it.

## lg — adds sentences and formatting

A paragraph gets its `sentences` and inline `images`. A sentence, like every
other block of text (a list item, a table cell, a caption), is
`{ text, links?, bolds?, italics? }`:

```js
{
  text: 'Dogs Playing Poker is the informal name for a series of oil paintings …',
  sentences: [
    {
      text: 'Dogs Playing Poker is the informal name for a series of oil paintings by American artist Cassius Marcellus Coolidge created between 1894 and 1910.',
      links: [
        { type: 'internal', page: 'Oil paintings', text: 'oil paintings' },
        { type: 'internal', page: 'Cassius Marcellus Coolidge', text: 'Cassius Marcellus Coolidge' },
      ],
      bolds: [{ text: 'Dogs Playing Poker', start: 0, end: 18 }],
      italics: [{ text: 'Dogs Playing Poker', start: 0, end: 18 }],
    },
    …
  ],
  images: [],                   // images inline in the paragraph, same shape as a section image
}
```

List items, table cells and template fields get the same `links`, `bolds` and
`italics` keys at this size. An image caption's land on the image itself, beside `file`:

```js
{ text: "A Bachelor's Dog – reading the mail", italics: [{ text: "A Bachelor's Dog", start: 0, end: 16 }] }
{ text: 'Pinched with Four Aces (1903)', file, url, links: [{ type: 'internal', page: 'Pinched with Four Aces', text: 'Pinched with Four Aces' }] }
```

## xl — adds `wiki`

The original wikitext, as a `wiki` key on the document, each section, each
paragraph, list, image and table, each block, each template and each
reference:

```js
{ …lg, wiki: '{{short description|Set of paintings by Cassius Marcellus Coolidge}}\n{{italic title}}\n{{redirect|A Friend in Need}}\n{{Infobox artwork\n…' }
{ text: 'Pinched with Four Aces (1903)', file, url, links, wiki: '[[File:Pinched with Four Aces.jpg|thumb|…]]' }
```

## sizes

Average per page across the test corpus:

| size | kb  |
| ---- | --- |
| xs   | 1   |
| sm   | 16  |
| md   | 40  |
| lg   | 64  |
| xl   | 177 |

## schema files

The npm package ships a DuckDB `CREATE TABLE` for each size, in
[schema/builds/duckdb/](../schema/builds/duckdb/), with every column type pinned. Load one
doc.json(size) per line into it. Every part column is a typed STRUCT; only a
table's `rows` is JSON, since its keys are the page's own headers.
