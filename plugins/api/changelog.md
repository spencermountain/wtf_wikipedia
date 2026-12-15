<!--
#### [unreleased]
- **[fix]** -
-->

#### [unreleased]

- **[new]** - `doc.transclusions()`, `doc.hasTransclusions()` and `await doc.expandTransclusions()` - find the bare templates that import content, like `{{2025–26 Bundesliga table}}`, and render them in via the expandtemplates api
- **[new]** - image methods, moved-in from wtf-plugin-image: `doc.mainImage()`, `img.commonsURL()`, `img.exists()`, `img.license()`
- **[new]** - `img.getFile({width})` and `doc.images().getFiles()` - download images as Blobs, from the direct file-servers (browser-safe)
- **[new]** - `img.getMetadata()` and `doc.images().getMetadata()` - size, mime, direct url, license and attribution, batched 50 per request
- **[change]** - `img.commonsURL()` now returns a promise of the real direct url, from the imageinfo api - the sync md5 guess was wrong for wiki-local files
- **[change]** - `img.exists()` HEAD-requests the direct file urls (commons, then the wiki's own repo), instead of the redirect url - so it works from a browser
- **[change]** - `img.license()` asks the page's own wiki, which also resolves commons files - and is the license fields of `getMetadata()`
- **[new]** - `.getHtml()` and `.getWikiscript()` - server-rendered html and raw markup, from the parse api
- **[new]** - `.getExtract({ sections: 'wiki' })` - official plaintext, from the TextExtracts api
- **[new]** - `{silent: true}` option suppresses console warnings
- **[change]** - uses its own native fetch, instead of the removed `models.http`
- **[fix]** - doc methods like `doc.getRedirects()` build correct urls on fetched documents

#### 2.0.1 [Jul 2024]

- **[fix]** - i18n recursive category fetching

#### 2.0.0 [Mar 2023]

- **[new]** - recursive category fetching in plugin-api (thanks @tstibbs !)
- **[change]** - allow custom user-agent properties
