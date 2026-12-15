import wtf from './src/index.ts'
import api from './plugins/api/src/index.js'
wtf.plugin(api)

// some pages import whole sections from a template, like:
//   ==League table==
//   {{2025–26 Bundesliga table}}
// the table is not in the page's wikitext, so the parsed section is empty
let doc = await wtf.fetch('2025–26 Bundesliga')

console.log(doc.hasTransclusions()) // true
console.log(doc.transclusions().map((t) => t.json().template))
// [ 'notelist', '2025–26 Bundesliga table', 'aet' ]
console.log(doc.section('League table').tables().length) // 0

// ask the api to render them, and re-parse with the results spliced in
// (one request - returns a new document, the original is unchanged)
let full = await doc.expandTransclusions()

let table = full.section('League table').tables()[0]
console.log(table.json().data.rows.length) // 18
table.json().data.rows.slice(0, 3).forEach((row) => {
  console.log(row.pos.text, row.team.text, row.pts.text)
})
// 1 Bayern Munich (C) 89
// 2 Borussia Dortmund 73
// ...
