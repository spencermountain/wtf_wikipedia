import type { DocInfo } from '../../../types/index.ts'
import defaults from '../../../_lib/defaults.ts'
import { normalizeKey } from '../../../_lib/helpers.ts'
import { resolve } from '../../../world/templates/index.ts'
import ignore from './_ignore.ts'
import { isInfobox } from './infobox.ts'
import runParser from './run-parser.ts'
import parseArguments from './toJSON/index.ts'
import parseTextArguments from './toJSON/text.ts'
import fmtName from './toJSON/_fmtName.ts'
import makeResult from '../result.ts'
import { toBlock, numberPositional } from './toJSON/toBlock.ts'
import displayOf from './_display.ts'
import normalizeCite from '../../../world/templates/inline/_cite-params.ts'

// Handlers supply payload and replacement; only this boundary builds public results.
const finish = (wiki, kind, payload, opts, replacement = '') => {
  if (!payload) {
    return { replacement, result: null }
  }
  const { template: _template, ...data } = payload
  const clean = toBlock(numberPositional(data), opts)
  return { replacement, result: makeResult(wiki, kind, clean, replacement, opts) }
}

const parseTemplate = (wiki: string, name: string, opts: DocInfo = defaults) => {
  // Specialized forms take precedence over registry entries.
  if (isInfobox(name)) {
    const payload = parseArguments(wiki, [], opts)
    const normalized = Object.fromEntries(Object.entries(payload).map(([key, value]) => [normalizeKey(key), value]))
    return finish(wiki, 'infobox', normalized, opts)
  }
  if (ignore.has(name)) {
    return { replacement: '', result: null }
  }
  if (/^cite [a-z]/.test(name)) {
    // a dedicated handler (eg. 'cite gnis') knows its own fields; otherwise parse generically.
    // the kind is the template's name, like any template - unless the handler read it as another form
    const cite = resolve(name, opts)
    const payload =
      cite?.handler != null ? runParser(cite.handler, wiki, opts).data : parseTextArguments(wiki, [], opts)
    const kind = payload?.template && payload.template !== name ? fmtName(payload.template) : name
    // param synonyms fold onto their canonical names
    return finish(wiki, kind, normalizeCite(payload), opts)
  }
  const found = resolve(name, opts)
  if (!found || found.handler === null || found.handler === undefined) {
    const payload = parseTextArguments(wiki, [], opts)
    return finish(wiki, null, Object.keys(payload).length > 0 ? payload : null, opts)
  }

  const handler = found.handler
  const { replacement, data: payload } = runParser(handler, wiki, opts)
  let kind = handler.kind || found.name
  // Some handlers interpret the invocation as another recognized form.
  if (payload?.template && payload.template !== name) {
    kind = fmtName(payload.template)
  }
  // aliases inherit the display of the name they resolve to, and a plugin handler may declare its own.
  // a reference's marker is inline whatever its handler says
  const out = finish(wiki, kind, payload, opts, replacement)
  if (out.result && !out.result.format) {
    out.result.display = displayOf(kind, found.name, handler, opts, replacement)
  }
  return out
}

export default parseTemplate
