/* eslint-disable no-console */
// Render each template inside a sentence on Wikipedia, so its parser tells us the layout:
//   'WTFSTART {{tmpl|...}} WTFEND'  →  one <p> around both markers  = inline (or none)
//                                   →  a block element between them = block
//
//   node scripts/inline-block/02-fetch.js [--samples 2] [--limit 50] [--only convert,nowrap]
//
// reads _output/templates.json, writes _output/renders.json
import { pageWikitext, embeddedIn, renderHtml } from './_lib/api.js'
import { parseArgs, readJson, writeJson, onlySet } from './_lib/io.js'
import { findInvocation } from './_lib/invocation.js'

const args = parseArgs()
const SAMPLES = Number(args.samples) || 2
const only = onlySet(args)
const START = 'WTFSTART'
const END = 'WTFEND'

// skip huge invocations, and infoboxes nested inside another (they render as fragments)
const usable = (inv) => inv.length < 3000 && !/\|\s*(embed|child|subbox)\s*=\s*yes/i.test(inv)

// top up a template's fixture invocations with ones from live articles
const sampleInvocations = async (tmpl) => {
  const out = tmpl.invocations.filter((s) => usable(s.invocation)).slice(0, SAMPLES)
  if (out.length >= SAMPLES) {
    return out
  }
  for (const title of await embeddedIn(tmpl.name)) {
    if (out.length >= SAMPLES) {
      break
    }
    const inv = findInvocation(await pageWikitext(title), tmpl.name)
    if (inv && usable(inv) && !out.some((s) => s.invocation === inv)) {
      out.push({ title, invocation: inv })
    }
  }
  return out
}

const renderSample = async (sample) => {
  try {
    const html = await renderHtml(`${START} ${sample.invocation} ${END}`, sample.title)
    return { ...sample, html }
  } catch (e) {
    return { ...sample, html: '', error: e.message }
  }
}

// a network failure on one template should not lose the run
const safeSamples = async (tmpl) => {
  try {
    return await sampleInvocations(tmpl)
  } catch (e) {
    console.error(`  ${tmpl.name}: ${e.message}`)
    return []
  }
}

const main = async () => {
  let list = readJson('templates.json')
  if (only) {
    list = list.filter((t) => only.has(t.name.toLowerCase()))
  }
  if (args.limit) {
    list = list.slice(0, Number(args.limit))
  }
  const out = []
  for (const tmpl of list) {
    const samples = []
    for (const sample of await safeSamples(tmpl)) {
      samples.push(await renderSample(sample))
    }
    console.error(`${String(out.length + 1).padStart(4)}/${list.length}  ${tmpl.name}  (${samples.length} samples)`)
    out.push({ name: tmpl.name, count: tmpl.count, fixture: tmpl.fixture, samples })
  }
  writeJson('renders.json', out)
  console.error(`wrote ${out.length} templates to _output/renders.json`)
}
main()
