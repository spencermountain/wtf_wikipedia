/* eslint-disable no-console */
// Gather the templates to classify, from two places:
//   - every {{template}} in the cached pages under tests/_examples, with its real invocations
//   - the most-transcluded templates on English Wikipedia (Module:Transclusion_count/data)
//
//   node scripts/inline-block/01-list.js [--top 300] [--no-top] [--only convert,nowrap]
//
// writes _output/templates.json
import fs from 'node:fs'
import path from 'node:path'
import { api } from './_lib/api.js'
import { root, parseArgs, isMain, writeJson, onlySet, normName } from './_lib/io.js'
import { scanTemplates } from './_lib/invocation.js'

// ---------- the fixture pages ----------
const walk = (dir) => {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((ent) => {
    const file = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      return walk(file)
    }
    return ent.name.endsWith('.txt') ? [file] : []
  })
}

// { name: { fixture: n, invocations: [{ title, invocation }] } }
const fromFixtures = () => {
  const byName = {}
  for (const file of walk(path.join(root, 'tests', '_examples'))) {
    const title = path.basename(file, '.txt').replace(/-/g, ' ')
    const wiki = fs.readFileSync(file, 'utf8')
    for (const { name, invocation } of scanTemplates(wiki)) {
      byName[name] = byName[name] || { fixture: 0, invocations: [] }
      byName[name].fixture += 1
      // keep a few short, distinct invocations per template
      const seen = byName[name].invocations
      if (invocation.length < 3000 && seen.length < 4 && !seen.some((s) => s.invocation === invocation)) {
        seen.push({ title, invocation })
      }
    }
  }
  return byName
}

// ---------- the most-transcluded templates ----------
// Module:Transclusion_count/data/<Letter> are lua tables: return { ["Reflist"] = 5123456, ... }
// skip the plumbing that never appears in article wikitext
const skip = /\/|^(WikiProject|WPBanner|Template |Documentation|Module|Sandbox|Testcases|Country data|Talk|Archive|Redirect category|R from|R to|Db-|Noinclude|Includeonly|Yesno|Main other|Category handler|Str |Ifsubst|Trim$|Ns0|Namespace detect|Delink|Unstrip|Transclude|Error$|Pp-|Lang-)/i
const fromTop = async (top) => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').concat(['other'])
  const titles = letters.map((c) => 'Module:Transclusion_count/data/' + c)
  const rows = []
  for (let i = 0; i < titles.length; i += 25) {
    const json = await api({ action: 'query', prop: 'revisions', titles: titles.slice(i, i + 25).join('|'), rvprop: 'content', rvslots: 'main' })
    for (const page of json.query?.pages || []) {
      const lua = page.revisions?.[0]?.slots?.main?.content || ''
      const re = /\[\s*(["'])((?:(?!\[\s*["']).)+?)\1\s*\]\s*=\s*(\d+)/g
      let m
      while ((m = re.exec(lua))) {
        rows.push({ name: normName(m[2]), count: Number(m[3]) })
      }
    }
  }
  if (rows.length === 0) {
    throw new Error('found no transclusion counts - has Module:Transclusion_count/data/ moved?')
  }
  rows.sort((a, b) => b.count - a.count)
  return rows.filter((r) => !skip.test(r.name)).slice(0, top)
}

const main = async (args = parseArgs()) => {
  const only = onlySet(args)
  const fixtures = fromFixtures()
  console.error(`${Object.keys(fixtures).length} templates in the fixture pages`)
  const counts = {}
  if (!args['no-top']) {
    for (const row of await fromTop(Number(args.top) || 300)) {
      counts[row.name] = row.count
    }
    console.error(`${Object.keys(counts).length} templates from the transclusion counts`)
  }
  const names = new Set([...Object.keys(fixtures), ...Object.keys(counts)])
  let list = [...names].map((name) => ({
    name,
    count: counts[name] || 0,
    fixture: fixtures[name]?.fixture || 0,
    invocations: fixtures[name]?.invocations || [],
  }))
  if (only) {
    list = list.filter((t) => only.has(t.name.toLowerCase()))
  }
  // most-used first; fixture-only templates sort by how often our pages use them
  list.sort((a, b) => b.count - a.count || b.fixture - a.fixture || a.name.localeCompare(b.name))
  writeJson('templates.json', list)
  console.error(`wrote ${list.length} templates to _output/templates.json`)
}

if (isMain(import.meta.url)) {
  main()
}
export default main
