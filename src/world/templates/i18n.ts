import misc from './inline/misc.ts'
import parsers from './inline/dates/_parsers.ts'
import type { DisplayMode } from '../../types/index.ts'

// The base registry is English Wikipedia. These overlays add the template names other wikis
// use for the same things, and are applied only when a document's lang/project matches.
// A plugin writes into them via `wtf.extend((models, templates, infoboxes, i18n) => { i18n.byLang.fr ??= {}; ... })`.

// reuse a base handler under another name, keeping its data 'kind' - and its display, when the base's does not fit
const as = (handler, kind: string, display?: DisplayMode) => {
  const fn = (...args) => handler(...args)
  fn.kind = kind
  if (display) {
    fn.display = display
  }
  return fn
}

// per-language template names live in wtf-plugin-i18n's packs (their `gated` section); this is the mount point
const byLang: Record<string, Record<string, any>> = {}

const byProject: Record<string, Record<string, any>> = {
  wikinews: {
    byline: as(parsers.date, 'date'),
    dateline: as(parsers.date, 'date'),
    source: as(misc.citation, 'citation'),
    'source-pr': as(misc.citation, 'citation'),
    'source-science': as(misc.citation, 'citation'),
  },
}

export { byLang, byProject }
export default { byLang, byProject }
