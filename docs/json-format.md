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

The main infobox, with every value as a plain string, and each section's
parts as `{ kind, text }`:

```js
{
  …xs,
  infobox: {                      // null when the page has none
    template: 'Infobox artwork',
    data: {
      title: 'Dogs Playing Poker',
      artist: 'Cassius Marcellus Coolidge',
      year: '1894–1910',
      medium: 'Oil on canvas (series of 18 works)',
      museum: 'Lucas Museum of Narrative Art (Poker Game, 1894)',
      …
    },
  },
  sections: [
    {
      title: '',                  // the lead section
      depth: 0,                   // 0 for ==h2==, 1 for ===h3===, …
      index: 0,                   // position in the page
      parts: [
        { kind: 'paragraph', text: 'Dogs Playing Poker is the informal name for a series of …' },
        …
      ],
    },
    { title: 'Description', depth: 0, index: 1, parts: […] },
    {
      title: 'Coolidge paintings', depth: 0, index: 2,
      parts: [
        { kind: 'image',     text: 'Pinched with Four Aces (1903)' },    // the caption
        { kind: 'image',     text: 'A Friend in Need (1903)' },
        …
        { kind: 'paragraph', text: 'The titles in the Brown & Bigelow series are:' },
        { kind: 'list',      text: " * A Bachelor's Dog – reading the mail\n * A Bold Bluff – poker\n * …" },
        …
      ],
    },
    …
  ],
}
```

`kind` is one of `paragraph`, `list`, `image` or `table`, in the order they
appear in the section. `text` is always a plain string: a list is ` * ` lines,
a table is tab-separated with a header line.

## md — adds `data`, `templates` and `references`

Every part gets a `data` object, whose keys depend on its `kind`:

```js
{ kind: 'paragraph', text, data: {} }                     // sentences arrive at lg
{ kind: 'image',     text, data: {
    file: 'File:Pinched_with_Four_Aces.jpg',
    url: 'https://en.wikipedia.org/wiki/Special:Redirect/file/Pinched_with_Four_Aces.jpg',
    caption: { text: 'Pinched with Four Aces (1903)' },
    alt: '…',                                             // optional
} }
{ kind: 'list',      text, data: { items: [{ text: "A Bachelor's Dog – reading the mail" }, { text: 'A Bold Bluff – poker' }, …] } }
{ kind: 'table',     text, data: {                        // this page has no table; from 'Toronto Blue Jays'
    headers: [{ text: 'No.' }, { text: 'Inductee' }, { text: 'Position' }, { text: 'Tenure' }, { text: 'Notes' }],
    rows: [
      { 'no.': { text: '12' }, inductee: { text: 'Roberto Alomar' }, position: { text: '2B' }, tenure: { text: '1991–1995' }, notes: { text: '' } },
      …
    ],
} }
```

Every section gets its templates and references. The lead section:

```js
{
  title: '', depth: 0, index: 0,
  parts: […],
  templates: [
    { template: 'short description', kind: 'short description', text: '',
      data: { description: 'Set of paintings by Cassius Marcellus Coolidge' } },
    { template: 'italic title', kind: null, text: '', data: {} },         // kind is null for unrecognized templates
    { template: 'redirect', kind: 'redirect', text: '', data: { redirect: 'A Friend in Need', links: [] } },
    { template: 'Start date', kind: 'date', text: '1894', data: { year: '1894', text: '1894' } },
    { template: 'Infobox artwork', kind: 'infobox', text: '',
      data: { title: { text: 'Dogs Playing Poker' }, artist: { text: 'Cassius Marcellus Coolidge' }, … },
      links: [{ type: 'internal', page: 'Cassius Marcellus Coolidge', text: 'Cassius Marcellus Coolidge' }, …] },
    …
  ],
  references: [
    { template: 'Cite web', kind: 'citation', text: '', name: 'luckydog',   // name and group are optional
      data: { url: 'http://www.tenbyten.net/luckydog.html', title: 'Lucky Dog!', first: 'Annette', last: 'Ferrara',
              work: 'Ten by Ten Magazine', date: 'April 2008', location: 'Chicago', … },
      links: [{ type: 'internal', page: 'Chicago', text: 'Chicago' }] },
    { template: 'ref', kind: 'reference', text: '',                          // a bare <ref> with no cite template
      data: { inline: { text: '"A New York auction offers artistic treats for dog lovers", San Jose Mercury News (Feb 11, 2005).', … } } },
    …
  ],
}
```

`templates` includes infoboxes (`kind: 'infobox'`) and excludes references.
Template names keep their wikitext casing (`Cite web` and `cite web` both
occur). `text` is what the template renders to, and is usually empty.

## lg — adds sentences and formatting

Paragraph `data` gets its `sentences` and inline `images`. A sentence, like
every other block of text (a list item, a table cell, a caption), is
`{ text, links?, bolds?, italics? }`:

```js
{
  kind: 'paragraph',
  text: 'Dogs Playing Poker is the informal name for a series of oil paintings …',
  data: {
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
    images: [],                   // images inline in the paragraph, same shape as an image part
  },
}
```

List items and table cells get the same `links`, `bolds` and `italics` keys at
this size. An image caption's land on the image's `data`, beside `file`:

```js
{ text: "A Bachelor's Dog – reading the mail", italics: [{ text: "A Bachelor's Dog", start: 0, end: 16 }] }
```

## xl — adds `wiki`

The original wikitext, as a top-level `wiki` key on the document, each
section, each part, each template and each reference. On a part it sits beside
`data`, never inside it:

```js
{ …lg, wiki: '{{short description|Set of paintings by Cassius Marcellus Coolidge}}\n{{italic title}}\n{{redirect|A Friend in Need}}\n{{Infobox artwork\n…' }
{ kind: 'image', text: 'Pinched with Four Aces (1903)', data: { file, url, links }, wiki: '[[File:Pinched with Four Aces.jpg|thumb|…]]' }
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
doc.json(size) per line into it.
