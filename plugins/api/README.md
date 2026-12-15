<div align="center">
  <div><b>wtf-plugin-api</b></div>
  <img src="https://cloud.githubusercontent.com/assets/399657/23590290/ede73772-01aa-11e7-8915-181ef21027bc.png" />

  <div>a plugin for <a href="https://github.com/spencermountain/wtf_wikipedia/">wtf_wikipedia</a></div>

  <!-- npm version -->
  <a href="https://npmjs.org/package/wtf-plugin-api">
    <img src="https://img.shields.io/npm/v/wtf-plugin-api.svg?style=flat-square" />
  </a>

  <!-- file size -->
  <a href="https://unpkg.com/wtf-plugin-api/builds/wtf-plugin-api.min.js">
    <img src="https://img.shields.io/bundlephobia/min/wtf-plugin-api" />
  </a>
</div>

<div align="center">
  <code>npm install wtf-plugin-api</code>
</div>

Some helper methods for getting additional data from the wikimedia api.

the main `wtf_wikipedia` library has a few basic methods for fetching data from the [wikipedia api](https://www.mediawiki.org/wiki/API:Main_page) -
you can get an article with `.fetch()`, a category with `.category()` or a random page with `.random()`.

There are a bunch of cool ways to get data from the API though, and this plugin tries to help with that.

Please use the wikipedia API respectfully. This is not meant to be used at high-volumes.
If you are seeking information on for many wikipedia pages, consider [parsing the dump](https://github.com/spencermountain/dumpster-dive/) instead.
There are also ways to batch requests, to reduce strain on wikimedia servers. These methods are meant to be simple wrappers for quick access.

Where appropriate, this plugin throttles requests to max 3 at-a-time.

to install:

```js
const wtf = require('wtf_wikipedia')
wtf.extend(require('wtf-plugin-api'))
```

```html
<script src="https://unpkg.com/wtf_wikipedia"></script>
<script src="https://unpkg.com/wtf-plugin-api"></script>
<script defer>
  wtf.plugin(window.wtfApi)
  wtf.fetch('Radiohead', function (err, doc) {
    console.log(doc.getRedirects())
  })
</script>
```

## Page Redirects

[Redirects](https://en.wikipedia.org/wiki/Wikipedia:Redirect) are an assortment of alternative names and mis-spellings for a wikipedia page.
They can be a rich source of data. On wikipedia, you can see all the redirects for a page [here](https://en.wikipedia.org/w/index.php?title=Special%3AWhatLinksHere&hidetrans=1&hidelinks=1&target=Toronto+Raptors&namespace=)

```js
// fetch all a page's redirects
let doc = await wtf.fetch('Toronto Raptors')
let redirects = await doc.getRedirects()
console.log(redirects)
/*
[
  { title: 'the raptors' },
  { title: 'We The North' },
  ...
]
*/
```

## Incoming links

You can also get all pages that link to this page.

```js
// get all pages that link to this document
let doc = await wtf.fetch('Toronto Raptors')
let list = await doc.getIncoming()
console.log(list)
/*
[
  { title: 'Toronto' },
  { title: 'Jurassic Park (film)' },
  { title: 'National Basketball Association' },
  ...
]
*/
```

By default, this method only returns full pages, and not redirects, or talk-pages.

## Page views

Wikipedia provides daily [page-view information](https://www.mediawiki.org/w/api.php?action=help&modules=query%2Bpageviews) providing a rough metric on a topic's popularity.

```js
let doc = await wtf.fetch('Toronto Raptors')
let byDay = await doc.getPageViews()
console.log(byDay)
/*
{
  '2020-08-30': 4464,
  '2020-08-31': 2739,
  '2020-09-01': 3774,
  '2020-09-02': 3347,
  '2020-09-03': 3569,
  ...
}
*/
```

## Random Category

get the name of a random wikipedia category, from a given wiki

```js
wtf.getRandomCategory({ lang: 'fr' }).then((cat) => {
  console.log(cat)
  // 'Catégorie:Édifice religieux à Paris'
})
```

## Category Pages

fetch all documents and sub-categories in a given category. Only returns identifying information for the page, not the actual page content.

```js
wtf.getCategoryPages('Major League Baseball venues').then((pages) => {
  pages.map((page) => page.title)
  // [
  //  'List of current Major League Baseball stadiums',
  //  'List of former Major League Baseball stadiums'
  //  ...
  //  'Category:Spring training ballparks',
  //  'Category:Wrigley Field'
  //]
})
```

Pages can be retrieved cursively from all sub-categories by passing `recursive: true` as part of options:

```js
wtf.getCategoryPages('Major League Baseball venues', { recursive: true })
```

To exclude certain categories from being expanded, specify these as part of `categoryExclusions`. The categories to exclude must be specified with the `Category:` prefix, but without the underscores commonly seen in wikipedia page titles. Note that the category pages themselves will still be returned, but the pages within those sub-categories will not.

```js
wtf.getCategoryPages('Major League Baseball venues', {
  recursive: true,
  categoryExclusions: ['Category:Defunct Major League Baseball venues', 'Category:Major League ballpark logos'],
})
```

As a safety limit, a maximum depth can be specified which limits how many sub-categories recursive mode will traverse down. **This is off by default.**

```js
wtf.getCategoryPages('Major League Baseball venues', { recursive: true, maxDepth: 2 })
```

## Template pages

Sometimes you want to get all the data for one infobox, or template - in all the pages it belongs to.
You can see a list pages of a specific template with [this tool](<https://en.wikipedia.org/w/index.php?title=Special:WhatLinksHere/Template:Infobox_medical_condition_(new)&hidelinks=1&limit=500>), and you can get a approximate count of pages with [this tool](<https://templatecount.toolforge.org/index.php?lang=en&namespace=10&name=Infobox_medical_condition_(new)#bottom>)

This method fetches+parses all documents that use (aka 'transclude') a specific template or infobox.
You can get the name of the template from viewing the page's source. Sometimes you need to add a 'Template: ' to the start of it, sometimes you don't.

to

````js

## Fetch a List of pages

`wtf.fetchList()` will fetch an array of articles, in a throttled-way.
It is built to work in-concert with the other methods in this plugin, so you can compose them like this:

```js
let pages = await wtf.getTemplatePages('Template:Switzerland-badminton-bio-stub')
let docs = await wtf.fetchList(pages)

// Céline Burkart 1.65 m
// Oliver Schaller 1.80 m
// Anthony Dumartheray 1.78 m
// Ayla Huser 1.68 m
````

## Transclusions

Some pages import whole sections from a template - a league table, a squad list, a family tree:

```
==League table==
{{2025–26 Bundesliga table}}
```

The content is not in the page's wikitext, so the parsed section is empty. These methods find those templates, ask the api to render them, and re-parse the page with the results spliced in:

```js
let doc = await wtf.fetch('2025–26 Bundesliga')
doc.hasTransclusions() // true
doc.transclusions().map((t) => t.json().template) // ['2025–26 Bundesliga table']

let full = await doc.expandTransclusions()
full.section('League table').tables()[0].json().data.rows.length // 18
```

`expandTransclusions()` makes one request, and returns a **new** document - the original is unchanged. A template is a candidate when it is unknown to the parser, has no parameters, and sits in a body section (not References, External links, etc). Only expansions that produce a table, list or paragraph are kept - navboxes, sidebars and formatting helpers are left as they were.

## Images

Some additional methods for using and rendering a page's images (formerly the `wtf-plugin-image` plugin):

```js
let doc = await wtf.fetch('Toronto')

// choose a good, representative image for this page (no request made)
let img = doc.mainImage()
console.log(img.src())
// https://upload.wikimedia.org/wikipedia/commons/4/4e/Montage_of_Toronto_7.jpg

// download the image as a Blob - tries the commons file-server, then the wiki's own.
// both allow any origin, so this works in a browser too
let blob = await img.getFile({ width: 500 })
// browser:  el.src = URL.createObjectURL(blob)
// node:     fs.writeFileSync('toronto.jpg', Buffer.from(await blob.arrayBuffer()))

// every image on the page, a few at a time, in order (null where one is missing)
let blobs = await doc.images().getFiles({ width: 330, concurrency: 3 })

// size, mime, direct url, license and attribution, from the imageinfo api
let meta = await img.getMetadata()
/*
{
  file: 'File:Montage of Toronto 7.jpg',
  url: 'https://upload.wikimedia.org/wikipedia/commons/4/4e/Montage_of_Toronto_7.jpg',
  thumbnail: null, // set when { width } is given
  descriptionUrl: 'https://commons.wikimedia.org/wiki/File:Montage_of_Toronto_7.jpg',
  width: 3000, height: 2000, size: 1234567, mime: 'image/jpeg',
  license: 'CC BY-SA 3.0',
  artist: '<b><span class="plainlinks"> ... (more HTML)',
  credit: '<span class="int-own-work" lang="en">Own work</span>',
  attributionRequired: 'true'
}
*/
// batched - 50 files per request, results in input order
let metas = await doc.images().getMetadata()

// HEAD-request the direct file urls - no api call, and fine from a browser
let bool = await img.exists()

// the direct url, and the license fields, from getMetadata()
let url = await img.commonsURL()
let license = await img.license()
```

Thumbnail widths are rounded up to the sizes the wikimedia servers render: 20, 40, 60, 120, 250, 330, 500, 960, 1280 and 1920.
All of these accept an options object, for setting a `userAgent` or `silent: true`, like the other methods.

---

## API

- **doc.getRedirects()** - fetch all pages that redirect to this document
- **doc.getIncoming()** - fetch all pages that link to this document
- **doc.getPageViews()** - daily traffic report for this document
- **doc.mainImage()** - choose a good, representative image for this page
- **doc.getHtml()** - fetch wikipedia's own rendered html for this page
- **doc.getWikiscript()** - fetch the current raw wikitext for this page
- **doc.getExtract({sections:'wiki'})** - fetch wikipedia's official plaintext for this page

- **image.getFile({width})** - download the image as a Blob
- **images.getFiles({width, concurrency})** - download every image on the page, in order
- **image.getMetadata({width})** - size, mime, direct url, license and attribution, from the imageinfo api
- **images.getMetadata()** - the same for every image, 50 per request
- **image.exists()** - HEAD-request the direct file urls, to check the image is on the server
- **image.commonsURL()** - the direct url of the file, from the imageinfo api
- **image.license()** - get license and attribution information for the image

- **wtf.getRandomCategory()** - get the name of a random wikipedia category
- **wtf.getTemplatePages()** - fetches all pages that use a specific template or infobox
- **wtf.getCategoryPages()** - fetch all pages in a specified category
- **wtf.getHtml(title)** - wikipedia's own rendered html for a page
- **wtf.getWikiscript(title)** - the current raw wikitext for a page
- **wtf.getExtract(title, {sections:'plain'})** - wikipedia's official plaintext for a page

MIT
