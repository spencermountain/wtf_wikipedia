# Fetching pages

`wtf.fetch()` downloads wikitext from a mediawiki API and returns parsed
`Document`s. It works with any language, any wikimedia project, and most
third-party wikis. Requires network access; uses native `fetch` (Node ≥ 18).

## Signatures

```ts
wtf.fetch(title: string | number | URL): Promise<Document | null>
wtf.fetch(title, lang: string): Promise<Document | null>          // 'fr', 'de', ...
wtf.fetch(title, options: FetchOptions): Promise<Document | null>
wtf.fetch(titles: string[] | number[], options?): Promise<Document[]>
```

- a **string** title fetches that page: `wtf.fetch('Toronto Raptors')`
- a **number** is a wikimedia pageID: `wtf.fetch(64646, 'de')`
- a **full url** hits that wiki: `wtf.fetch('https://muppet.fandom.com/wiki/Miss_Piggy')`
- an **array** returns an array (must be all-titles or all-pageIDs, not mixed).
  Requests are chunked 50 titles per API call automatically, and batches that
  overflow the API's response-size limit are continued automatically. Results
  come back in input order; missing pages are skipped.
- a **missing/invalid page resolves to `null`** — always check before using.

## Options

| option | default | meaning |
| --- | --- | --- |
| `lang` | `'en'` | language subdomain |
| `wiki` | `'wikipedia'` | project: `'wikivoyage'`, `'wiktionary'`, … |
| `domain` | — | full domain override for 3rd-party wikis |
| `path` | `'api.php'` | some 3rd-party wikis use `'w/api.php'` etc |
| `follow_redirects` | `true` | fetch the redirect target instead of the stub |
| `silent` | `false` | suppress the console warnings for failed requests |
| `'Api-User-Agent'` (or `userAgent`) | `wtf_wikipedia/<version> (...)` | identify your script — set this |
| `origin` / `noOrigin` | — | CORS origin param handling (browser) |

```js
// german wikivoyage
let doc = await wtf.fetch('Toronto', { lang: 'de', wiki: 'wikivoyage' })

// batch, politely identified
let docs = await wtf.fetch(['Royal Cinema', 'Aldous Huxley'], {
  lang: 'en',
  'Api-User-Agent': 'me@example.com',
})
```

## Etiquette (from the wikimedia API guidelines)

The library handles most of it: requests are batched 50-per-call and run
serially, `maxlag=5` is always sent, and a short `Retry-After` from a lagged
or rate-limiting server is waited-out once. What's left for you:

- always pass an `Api-User-Agent` with contact info
- batch page-titles into arrays instead of separate `fetch()` calls
- run large jobs serially, not in parallel

## Errors

Network/HTTP failures **reject** the promise; missing pages **resolve `null`**:

```js
let doc = await wtf.fetch('Page that does not exist zzz')
// doc === null
```

Failures also print a console warning explaining what happened — pass
`{ silent: true }` to suppress them.

## Metadata from fetch

Fetched documents carry extra properties parsed from the API response:
`doc.description` (set in any language), `doc.pageImage` (a url for the
free-licensed page image - direct from the api's `pageimages` module when
available, and `doc.images()[0]` is that file), `doc.displayTitle`, `doc.defaultSort`,
`doc.wikidata`, `doc.timestamp` and `doc.revisionID` — see
[api.md](./api.md#document).
`doc.isDisambiguation()` also uses the wiki's own authoritative flag, instead
of a heuristic.

## More API methods (wtf-plugin-api)

`wtf.extend(apiPlugin)` adds fetch-adjacent statics — random pages, category
listings, incoming links, page-views — and `doc.expandTransclusions()`, which
renders-in content a page imports from a template, like a league table.
See [plugins.md](./plugins.md#api).

## Parsing whole dumps

Don't fetch millions of pages — parse a downloaded dump with
[dumpster-dive](https://github.com/spencermountain/dumpster-dive), which uses
this library and can chew through english wikipedia in an afternoon.
