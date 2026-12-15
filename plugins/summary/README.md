<div align="center">
  <div><b>wtf-plugin-summary</b></div>
  <img src="https://cloud.githubusercontent.com/assets/399657/23590290/ede73772-01aa-11e7-8915-181ef21027bc.png" />

  <div>a plugin for <a href="https://github.com/spencermountain/wtf_wikipedia/">wtf_wikipedia</a></div>

  <!-- npm version -->
  <a href="https://npmjs.org/package/wtf-plugin-summary">
    <img src="https://img.shields.io/npm/v/wtf-plugin-summary.svg?style=flat-square" />
  </a>

  <!-- file size -->
  <a href="https://unpkg.com/wtf-plugin-summary/builds/wtf-plugin-summary.min.js">
    <img src="https://img.shields.io/bundlephobia/min/wtf-plugin-summary" />
  </a>
   <hr/>
</div>

<div align="center">
  <code>npm install wtf-plugin-summary</code>
</div>

Tries to generate a small fragment of text (or 'clause') that describes a wikipedia article in english.

<div align="center">
  <h2><a href="https://observablehq.com/@spencermountain/wtf-plugin-summary">Demo</a></h2>
</div>

The process:

- use the page's own `doc.description` - its [{{short description}}](https://en.wikipedia.org/wiki/Template:Short_description) template, or the api's description when fetched
- build what wikipedia's infobox would generate - `'1997 studio album by Radiohead'`, `'American novelist (born 1969)'`, `'City in Ontario, Canada'`
- grab and process the first-sentence of a wikipedia article
- build a summary from a good category

Most-often it will find something of a reasonable length in the first-sentence.

if you want a even more confident fallback. you could use `wtf-plugin-classify` to output 'Politician', if this library finds nothing.

```js
const wtf = require('wtf_wikipedia')
wtf.extend(require('wtf-plugin-summary'))
;(async () => {
  await wtf.fetch('Toronto Raptors').summary()
  // 'a Canadian professional basketball team'
  await wtf.fetch('Toronto Raptors').article()
  // 'they'
  await wtf.fetch('Toronto Raptors').tense()
  // 'present'
})()
```

```html
<script src="https://unpkg.com/wtf_wikipedia"></script>
<script src="https://unpkg.com/wtf-plugin-summary"></script>
<script defer>
  wtf.plugin(window.wtfSummary)
  wtf.fetch('Elvis Presley').then((doc) => {
    console.log(doc.summary())
    // 'American singer and actor'
  })
</script>
```

---

### Options

```js
let opts = {
  article: true, //remove leading 'a', 'the', etc
  template: true, // use the page's short description
  infobox: true, // try to generate summary from the infobox
  sentence: true, //try to generate summary from first sentence
  category: true, //try to convert a category into a summary
}
await wtf.fetch('Toronto Raptors').summary(opts)
// 'Canadian professional basketball team'
```

work-in-progress

MIT
