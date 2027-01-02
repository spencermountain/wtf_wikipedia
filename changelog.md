<!--
####

-->

#### [11.0.0 ] Oct 2026

- collections:
  - **[fix]** - every plural accessor takes a number again: `doc.templates(0)` is a one-element array, and a missing index is `[]` instead of throwing
  - **[fix]** - parsing a page with tens of thousands of references, or inline images, is linear instead of quadratic

- drop old methods:
  - **[remove]** - Section `.children()` `.nextSibling()` `.prevSibling()` navigation
  - **[remove]** - deprecated method aliases `.plaintext()` etc
  - **[remove]** - `wtf.fetch()` callback/errback form - the promise is the only contract now
  - **[remove]** - `models.http` plugin helper - plugins use native fetch directly
  - **[change]** - metadata access fns now getter/setters `.wikidata(id)` -> `.wikidata = id`

- target Node 18, ES2022:
  - **[breaking]** - use native fetch
  - **[fix]** - typescript declarations for all bundled plugins
  - **[fix]** - use cleaner own-property checks

- fetch improvements:
  - **[new]** - colored console warnings explain api errors - 429 rate-limits, 403 user-agent blocks, maxlag
  - **[new]** - `{silent: true}` fetch option suppresses console warnings
  - **[fix]** - `wtf.fetch()` accepts an array of page URLs, or titles mixed with URLs
  - **[new]** - `.displayTitle` and `.defaultSort` document properties
  - **[change]** - `.description` is now set in any language, via the api's description module
  - **[change]** - `.pageImage` falls back to a page's non-free image
  - **[change]** - `.isDisambiguation()` uses the api's authoritative flag, when fetched
  - **[change]** - requests favour `formatversion=2` (wikis older than 2015 still parse fine)
  - **[fix]** - array fetches return documents in input order
  - **[fix]** - follow api 'continue' responses, so huge batches don't drop pages
  - **[change]** - chunked batch requests now run serially, per the api guidelines
  - **[change]** - honor a short `Retry-After` on 429/503/maxlag responses, retrying once
  - **[change]** - default user-agent now identifies the library, with version + repo url

* images
  - **[fix]** - image urls use the language subdomain, like `en.wikipedia.org`
  - **[change]** - `doc.pageImage` is now a url, not a file name - direct from the api's pageimages module when fetched. `doc.images()[0]` is that file, with `.file()` for the name
  - **[new]** - direct `.thumbnail()` urls round up to the widths the wikimedia servers render

* sections and parts
  - **[new]** - `section.parts()` - paragraphs, lists, standalone images and tables in page order, each with a `.kind`
  - **[new]** - `section.order()` - the kind of every part in page order, so the nth `'table'` is `tables()[n]`
  - **[change]** - a Paragraph is prose only. `paragraph.lists()` is removed; lists and block images are section parts. inline images stay with their paragraph
  - **[change]** - `.text()` and the html, markdown and latex plugins follow the page order of parts. a table now ends the paragraph before it
  - **[change]** - infoboxes are templates: `.templates()` includes them with `kind: 'infobox'`, a clue matches a kind, `section.infoboxes()` is removed
  - **[change]** - `doc.infobox()` is the first infobox in the lead section, not the largest; `doc.infoboxes()` is in page order and skips nested boxes
  - **[change]** - `image.text()` is the caption; `table.text()` is a header line and tab-separated rows
  - **[new]** - `.text(options)` on Document, Section and List: `headings: 'none' | 'bare' | 'markdown' | 'wikitext'` and `lists: 'none' | 'bare' | 'full'`. `false` hides a subject, `true` is its fullest form

* json
  - **[new]** - `.json(size)` sizes: `xs` metadata, `sm` infobox strings and parts as text, `md` part data, templates, references and links, `lg` sentences and formatting (default), `xl` wikitext. each only adds keys
  - **[change]** - section json is `{ title, depth, index, order, paragraphs, lists, images, tables, templates, references }` - `title` is a string, each array is in page order, `order` says how they interleave, `infoboxes` are in `templates`, and lists and block images leave their paragraph
  - **[change]** - Image, Table, List and Paragraph `.json()` each start with `text`: `{ text, file, url }`, `{ text, rows, headers }`, `{ text, items }`, `{ text, sentences, images }`
  - **[new]** - document json has `image` (a url), `infobox` (the main infobox as plain strings) and `redirect` (the target as `Page#Anchor`, or null); `isRedirect` and `redirectTo` are gone from it
  - **[change]** - an options object passed to `.json()` means the default size
  - **[new]** - `schema/duckdb/{xs,sm,md,lg,xl}.sql` - a DuckDB `CREATE TABLE` per json size, in the package
  - **[change]** - image json `data` no longer has `domain`; it is in `url`

* output
  - **[new]** - `doc.intro()` - the first sentence of the lead section, or null for redirects, disambiguation pages and non-article namespaces. in `.json()` as `intro`
  - **[change]** - `doc.description` falls back to the page's `{{short description}}` template when not fetched, so `.json('xs')` has it from raw wikitext. `{{short description|none}}` is null, the last template wins unless it says `noreplace`, and the enwiki redirects (`shortdesc`, …) resolve too
  - **[fix]** - `.json()` no longer leaks nested `wiki` keys from sentences, links, cells and infobox values - only `.json('xl')` includes them
  - **[fix]** - abbreviations like `Jr.` before closing bold or italic markup no longer end a sentence

* coordinates
  - **[fix]** - preserve coordinates on the equator and prime meridian
  - **[fix]** - choose coordinate name 'lon' vs 'lng'

* Plugins:
  - **[change]** - classify plugin's empty result uses the same shape (root/details keys)
  - **[change]** - more leagues in sports plugin
  - **[change]** - new shape for nsfw results
  - **[change]** - combine image and api plugins
  - **[change]** - support per-lang i18n plugin exports
  - **[change]** - more fallthrough values in person plugin

* Misc Fixes:
  - **[fix]** - #358 HTML links containing parentheses and brackets now render.
  - **[fix]** - #300 Words that repeat in a sentence no longer move or drop links, bold and italics in the html, markdown and latex plugins.
  - **[fix]** - #572 Transliteration text and nihongo extra text are retained.
  - **[fix]** - `{{small caps}}`, `{{tt}}`, `{{key}}`, `{{color box}}`, `{{legend inline}}` and other formatting templates keep their text
  - **[fix]** - #303 Image captions survive reordered size and layout options.
  - **[fix]** - `{{#time: Y-m-d | 3 February 2009 }}` reads written dates, instead of showing today, and supports the php date formats
  - **[fix]** - #599 Keep template list values in their table cells
  - **[fix]** - `{{hs|1}}` is a hidden sort key, and no longer adds a ship called 'HS 1' to table cells
  - **[fix]** - #303 Image caption parsing
  - **[fix]** - #324 Equals signs in nested templates
  - **[fix]** - `{{plural|2|foot|feet}}` uses the given plural, and 'day' becomes 'days' instead of 'daies'
  - **[fix]** - #419 Infobox fields with several images return each one from `infobox.images()`
  - **[fix]** - `{{val}}` and `{{formatnum}}` keep every digit, and no longer follow the system locale
  - **[fix]** - `{{sum|3|2|7}}` adds every number, and `{{min}}` and `{{max}}` skip blank values
  - **[fix]** - `{{ship}}` keeps the id and the prefix as written, and the ship templates follow the format option
  - **[fix]** - .interwiki() returned every link, instead of just interwiki links
  - **[fix]** - `!!` is text in a table's data rows, so a title like `Twang!!` no longer splits its cell
  - **[fix]** - section .previousSibling() returned the raw previous section, instead of the actual sibling
  - **[fix]** - `{{ushr|CA|5}}` spells out the state, and follows the display type for numbered districts
  - **[fix]** - paragraph .references()/.citations() crashed on reference-less paragraphs
  - **[fix]** - .title() could return undefined instead of null
  - **[fix]** - link .json() no longer includes an undefined text key
  - **[fix]** - `{{death date and age|2000|3|4|1950}}` shows 'aged 49–50' when the birthday is not known
  - **[fix]** - `{{time ago}}` and `{{start date and age}}` count calendar months and years, instead of showing '0 years ago' on the first anniversary
  - **[fix]** - API fetchList handles an empty batch result without reducing an empty array
  - **[fix]** - `{{convert|5120|km|0}}` reads the number as the precision and converts to the default unit, instead of dropping the conversion
  - **[fix]** - `{{number to words}}` and `{{spellnum}}` keep their number, `{{fl.|1100|1150}}` keeps its end, and `{{height|metre=1.8}}` works like `m=`
  - **[fix]** - `{{±|5}}` keeps its number, and `{{val}}` shows different upper and lower uncertainties
  - **[fix]** - `{{convert|2+1/2|in|mm}}` converts fractions, instead of dropping the conversion
  - **[new]** - support `{{duration}}`, often used for the length in music and film infoboxes
  - **[new]** - `{{convert}}` knows volume, power, pressure, force and torque units. `kN` is no longer read as knots
  - **[fix]** - `{{convert|100|kn|mph}}` converts between any two units of the same kind, not only to the default unit
  - **[fix]** - `{{convert|5|x|6|x|7|m|ft}}` keeps every value and the unit, and converts dimensions like ranges
  - **[fix]** - `{{convert}}` follows `order=flip`, and `disp=or`, `out`, `number`, `comma`, `semicolon` and `sqbr`
  - **[fix]** - `{{tlit}}`, `{{translit}}`, `{{xlit}}` and `{{x10^}}` keep their text
  - **[fix]** - `{{Deg2HMS|83.5}}` carries rounded seconds into the minutes, instead of showing `60.0s`
  - **[fix]** - `{{age}}`, `{{age in days}}` and the others read whole dates and named parameters, and ages in the first century are right
  - **[fix]** - `{{MPC|75482}}` links to its own object, instead of always to the comet P/2011 NO1

- **[change]** - default image URL improvements for in-browser CORS
- **[fix]** - better pass-through for links in templates

---

#### 10.5.0 [Jun 2026]

- **[fix]** - typescript type issues
- **[fix]** - x-site html validation fix #600
- **[change]** - replace postinstall script to avoid pnpm warning
- **[update]** - dependencies
- **[update]** - plugin dependencies

#### 10.4.2 [May 2026]

- **[fix]** - wdl template #595
- **[fix]** - xml parsing issue
- **[update]** - dependencies

#### 10.4.1 [Dec 2025]

- **[fix]** - bare citation template parsing #591
- **[fix]** - array input in wtf.fetch #590
- **[fix]** - support longer citations #589
- **[new]** - more obscure html escaping
- **[new]** - add infobox coordinates method #588
- **[update]** - dependencies

#### 10.4.0 [Feb 2025]

- **[update]** - export esm/require syntax
- **[update]** - #581 - use export default to fix ESM incompatibility
- **[new]** - #585 Support 'as of' template
- **[fix]** - readme typos
- **[update]** - dependencies

#### 10.3.2 [Jul 2024]

- **[new]** - support many new inline templates
- **[new]** - support recursive i18n category queries
- **[update]** - dependencies
- **[update]** - i18n and api plugins

#### 10.3.1 [May 2024]

- **[fix]** - unicode glitch token #573
- **[fix]** - retire mixesdb wiki test
- **[fix]** - support birthdate template aliases #537
- **[update]** - dependencies

#### 10.3.0 [Dec 2023]

- **[new]** - fallbackTemplateFn handler #509
- **[new]** - more i18n redirects and templates
- **[new]** - metadata methods `.revisionID()`, `.description()`, `.timestamp()`, `.pageImage()`
- **[new]** - i18n `.isStub()` method
- **[new]** - debug plugin for finding parsing errors

#### 10.2.1 [Nov 2023]

- **[change]** - support more templates
- **[change]** - support multiple citations inside a ref tag
- **[new]** - add `revisionID()` - thanks Dag-Inge! #568

#### 10.2.0 [Oct 2023]

- **[change]** - typescript export helpers

#### 10.1.7 [Sep 2023]

- **[fix]** - don't crash on huge geojson blob #555

#### 10.1.6 [Sep 2023]

- **[change]** - handle fetch data errors
- **[fix]** - template runtime error #550
- **[update]** - deps

#### 10.1.5 [May 2023]

- **[fix]** - support inline templates
- **[change]** - dont overwrite duplicate props in infobox #530
- **[update]** - deps

#### 10.1.4 [Apr 2023]

- **[fix]** - #528 template runtime errors
- **[fix]** - remove stray console.log (thank you @mxunknown)
- **[update]** - some work on gamelog template

#### 10.1.3 [Mar 2023]

- **[fix]** - #519 date parsing issue
- **[fix]** - #518 support slash in infobox property
- **[fix]** - #516 better support {{br}} template

#### 10.1.2 [Jan 2023]

- **[fix]** - #514 runtime error
- **[update]** - dependencies

#### 10.1.1 [Jan 2023]

- **[change]** - support many more inline templates
- **[fix]** - wikitext newline join issue
- **[update]** - dependencies

#### 10.1.0 [Dec 2022]

- **[fix]** - extra dots in interwiki links #510
- **[new]** - configure unsupported template behaviour - templateFallbackFn #509
- **[update]** - dependencies
- **[change]** - allow embedded infoboxes #506
- **[change]** - support :File and :Category syntax for #308
- **[new]** - support {{medalcount}} template #428

#### 10.0.5 [Dec 2022]

- **[fix]** - broken cli script #504

#### 10.0.4 [Dec 2022]

- **[fix]** - mangled interwiki link #502
- **[fix]** - tabs in infoboxes #435
- **[update]** - dependencies

#### 10.0.3 [Oct 2022]

- **[fix]** - improved i18n infobox classification
- **[update]** - dependencies

#### 10.0.2 [Jul 2022]

- **[fix]** - multiple inline templates in a heading #489
- **[fix]** - non-i18n list templates #475
- **[fix]** - don't print hatnotes in .text()
- **[update]** - api, i18n, sports plugins

#### 10.0.1 [May 2022]

- **[fix]** - runtime error #484
- **[new]** - wtf-plugin-sports for tricky nhl and mlb templates
- **[change]** - .random() in api-plugin parses document
- **[change]** - update dependencies

#### 10.0.0 [April 2022]

- **[breaking]** - drop IE11 support - target evergreen browsers
- **[change]** - convert to esmodules internally
- **[change]** - add blockquote template
- **[change]** - update dependencies

#### 9.1.0 [March 2022]

- **[change]** - support inline templates inside section titles
- **[change]** - xml parsing fix
- **[change]** - increase arbitrary char limit on bold & italixs
- **[change]** - improve parsing for Image and File names
- **[new]** - add `.license()` method for image plugin
- **[fix]** - table parsing bugs
- **[fix]** - typescript fixes
  update deps
  huge thank you to @FFatur !!

#### 9.0.3

- **[fix]** - typescript error
- **[change]** - update demos

#### 9.0.1

- **[fix]** - runtime error in cli (thanks maxlath!)
- **[fix]** - linter fixes for regexes
- update deps

#### 9.0.0

Tldr:

- `.templates()` now return Template objects, instead of json.
- cool new http library for `.fetch()`
- custom templates recieve pre-parsed json
- more development of plugins

detail:

- **[breaking]** - .templates() now returns Template objects, like other methods (call .json())
- **[breaking]** - change interpretation of reversed params in .fetch() method (thanks wouter!)
- **[breaking]** - change params for custom templates
- **[breaking]** - move .random() and .category() to plugin-api
- **[breaking]** - always return an array for plural methods, even with number param, like .links(3)
- **[possibly-breaking]** - cleanup null|undefined responses from methods
- **[possibly-breaking]** - remove .dates() method (prev deprecated)
- **[possibly-breaking]** - require node 10, ie > 11
- **[change]** - normalize table rows
- **[change]** - move wiktionary templates to `wtf-plugin-wiktionary`
- **[change]** - Link.text() now returns page
- **[change]** - improvements to 'soft' `isDisambiguation` detection
- **[change]** - deprecate wtf-plugin-category (move to wtf-plugin-api)
- **[new]** - api plugin
- **[new]** - disambig plugin
- **[new]** - person plugin
- **[new]** - Table.get() method
- **[new]** - set new infoboxes using .extend()

- plugin-api 0.1.0
- plugin-classify 1.0.0
- plugin-disambig 0.0.1
- plugin-image 0.3.0
- plugin-person 0.2.0
- plugin-summary 0.3.0
- plugin-wikitext 1.1.0
- plugin-wikinews 0.0.1
- plugin-wikivoyage 0.0.1
- plugin-wiktionary 0.0.1

#### 8.5.1

- fix reference json encoding for mongodb

#### 8.5.0

- fix for cross-domain 3rd-party wikis
- improved support for fetching non-wikipedia domains

#### 8.4.0

- new `wikidata()` method
- new `domain()` method
- support image urls from 3rd-party wikis
- support for some html formatting tags \#374
- support for sub and sup templates
- [fix] for link-parsing bug \#375

### 8.3.0

- adds some wikivoyage templates
- fix cli help options
- change covid template again

### 8.2.0

- export http lib for plugin in `.extend()`
- stop exporting (huge) mapfile in builds
- deprecate `.dates()` from sentence class (didn't work)
- stop ignoring `ref-list` template, keep otherwise empty `==References==` sections

### 8.1.2

- another fix for covid templates

### 8.1.1

- fix for covid templates

### 8.1.0

- [major] fix Link json object in `.json()` result
- [major] fix inconsistent response for singular method aliases like `.template('foo')`
- [major] change in rowspan behaviour to support covid table
- support `<noinclude>`
- add `.url()` and `.language()` methods
- - support setters on Link methods
- - add `Link.href()` method
- - support proper urls for interwiki links
- replicate wikipedia behaviour for apostrophe-s after link
- new plugins **summary**, **classify**, **category**, and **i18n**.
- Link hrefs are not titlecased anymore by default

### 8.0.0

- [breaking] move `.html()`, `.latex()`, and `.markdown()` to [their](https://github.com/spencermountain/wtf-plugin-html) [respective](https://github.com/spencermountain/wtf-plugin-latex) [plugins](https://github.com/spencermountain/wtf-plugin-markdown)
- - drop header/footer boilerplate from outputs
- [breaking] `.templates()` and `.links()` return Template and Link objects, and not bare JSON (use `.map(l=> l.json())`)
- [breaking] refactor inputs for `.fetch()`
- - no longer support 'enwikiquote' etc format as input
- - use 'wiki' instead of undocumented 'wikiUrl' param
- - no more automatic throttling/rate-limiting
- [breaking] remove `Image.exists()` method to [plugin](./plugins/image-exists.js)
- [major] create seperate client/server-side build formats (use native fetch/node lib)
- [major] support deep (infinite) recursion in templates
- [major] much-stronger i18n support
- no-longer automatically titlecase links
- support adding template parsers through plugins in `.extend()`
- - support array, number, and string shorthand for template parsers
- deprecate `.plaintext()` in favour of `.text()`

### 7.8.0

- add `.extend()` method for authoring plugins

### 7.7.2

- bugfixes by suntala

### 7.6.0

- use rollup for builds, publish esm module

### 7.3.0

- more unicode support

### 7.2.10

- improved unicode support for sentence/paragraph splitting
- supporting more formatting templates, like **Mono**
- more flexible reference support in `.json()`

### 7.2.9

### 7.1.1

- support population, weatherbox templates

### 7.1.0

- some template fixes
- add a 'number' field in sentence json, when it looks like a number
- slight change in coordinate result format, support inline coordinate text
- handle fetching a large list of titles in sequence

## 7.0.0 🚨

- change result-format in a lot of templates, for more consistency.
- - notably: **reference** format, **see also**, **IPA**, **main**
- support colspan/rowspan in tables (a little!)
- support implicit first-row headers for some tables
- return templates even if they have no data
- begin support for some well-used `{{foo start}}...{{foo end}}` templates
- remove empty `[]` for some more section properties in `.json()` response

### 6.3.0

- support way (+20%?) more templates.

### 6.2.0

- support categories in redirects
- add mongo-encoding from dumpster-dive

### 6.1.0

- titlecase internal link destinations #192

## 6.0.0 🚨

- support `.paragraphs()`
- :warning: major changes to output of `.json()`. cleaning-up redundant data.:warning:
- - remove top-level `templates` data (found in `section`) - resume it with `{templates:true}`
- - remove top-level `coordinates` data (found in `templates`) - resume it with `{coordinates:true}`
- - remove top-level `citations` data (found in `section`) - resume it with `{citations:true}`
- return empty arrays in `.json()` again ¯\_(:/)\_ /¯
- remove `h1` title on html output
- change ambiguous `options.title` for sections to `options.headers`
- support lists of 1
- begin removing empty references section by default
- begin support for rendering citations at the bottom of documents
- begin first-class references-parsing as objects at paragraph-level
  - use this: `.citations()` --> `.citations().map(c => c.json());`
- remove `.wikitext()` and `.reparse()` methods - keeping wikitext stateful caused too many issues
- turn `Image.file` into a function
- include `interwiki()` results in `.links()`
- support `follow_redirects` option to fetch
- hide object data in console.logs
- move ALL image urls from `upload.wikimedia.org/wikipedia/commons` to `wikipedia.org/wiki/Special:Redirect/file/` via 86
- image captions are now Sentence objects
- rename citation → reference internally, and in json output
- remove references inside section titles

### 5.3.0

- add infobox html back into html output (tentative)
- redirect support in .json(), .html() output
- remove empty `[]` properties in .json() results (saves disk space!)
- keep `#` anchor data in .links()
- show links default-on in latex output, like in md and html
- render html/latex/json 'soft redirect', instead of blank pages

### 5.2.0

- make `.json()` results return proper json for tables

### 5.1.0

- improved support for gallery tag
- more support for wiktionary grammar templates
- tweak some regexes

## 5.0.0

- new `Table` class and `List` classes
- improved table-parser - generate name `col1` instead of `col-0`
- support `options.verbose_template` for debugging
- support recursive tables

### 4.6.0

- `<gallery>` tag support in `.images()`
- support pageids again in .fetch()
- better disambiguation-page detection in english
- remove wikitext from caption titles
- support 3-level templates (whew!)

### 4.5.0

- support `section(0).wikitext()`
- support inline {{marriage}} template
- dangling semi-colons in first-sentence parentheses

### 4.2.2

- support dollar templates

## 4.2.0

- return a result or undefined for `sentences.bolds(0)`, and the like

## 4.1.0

- remove repeated/redundant text in `.links()` results
- don't automatically titlecase link srcs anymore

## 4.0.0

- 🚨 non-api changing, but large result-format change
- add `.wikitext()` method to Document, Section, Sentence (thanks @niebert)
- move infobox, citation parser/data to Section class
- `.templates()` are now an ordered array, instead of an object, and include infoboxes and citations
- add (early) support for 'generic' key-value template parsing
- normalize/lowercase template/infobox properties - add loose `.get('key')` method to Infobox class
- mess-around with citation-template formatting
- beginning to support unknown template forms
- move `date` data from Sentence to Section object.
- rollback of awkward+undocumented `options` param in parser (but keep options param for output methods)
- add support for about a hundred new templates
- templates, including citations, try to be flat-text, and no-longer return Sentence objects

## 3.1.0

- improved .json() results
- guess a page's title based on bold formatting in first sentence
- make section.title a function

## 3.0.0

- BIG API RE-WRITE!
- move `.parse()` to main `wtf()` method
- allow repeated processes without a pre-parse of the document
- wtf.fetch() uses promises, and native `fetch()` method (when available)
- allow per-section images, lists, tables + templates
- section depth values now start at 0
- infobox values now return sentence objects
- latex output (thanks @niebert!)
- refactor shell scripts to `wtf_wikipedia Toronto --plaintext`
- use babel-preset-env cause it's new-new
- update deps

## 2.6.1

- better html output tables/infoboxes

## 2.6.0

- support for markdown output
- support for html output
- add page 'title' to response, where possible.
- better support for capturing the `[[link]]'s` syntax
- opt-out of citation, infobox, image ... parsing
- support a whack of date/time/age templates

## 2.5.0

- co-ordinate parsing fix
- support longer ref tags
- smarter disambiguation for interwiki links vs pages containing ':'
- more support for various list syntaxes

## 2.2.0

- support for {{coords}} geo-coordinate parsing+conversion
- early-support for custom template-parsing

## 2.1.0

- support table '! row' row heading syntax, and other forms

## 2.0.0

- move possibly-repeatable data into the `sections` object, list 'lists' and 'tables'
- change library export name to `wtf`
- turn `infobox` into 'infoboxes' array
- moved 'infobox_template' to infobox.type
- change initial depth to 0
- change 'translations' property to 'interwiki'
- support {{main}} and {{wide image|}} templates

## 1.0.0

- make `sections` into an ordered array, instead of an es6 Map thing. - add 'depth' too
