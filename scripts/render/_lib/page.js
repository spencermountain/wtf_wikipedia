// load one article (cached) and diff our text against a baseline, section by section
import { fetchText, fetchWiki } from './fetch.js'
import { cached, write } from './cache.js'
import { splitSections, pairSections } from './sections.js'
import { diffWords, hunks, counts } from './diff.js'
import wtf from '../../../src/index.ts'
import i18n from '../../../plugins/i18n/src/plugin.js'
wtf.plugin(i18n)

const toSlug = (title) => title.replace(/\s+/g, '_')

// {slug, doc, ours, baseline, files} - files are repo-relative paths, for printing
const loadPage = async (title, lang, opts, textOpts) => {
  const slug = toSlug(title)
  const [baseline, wikitext] = await Promise.all([
    cached(lang, slug, 'text-api', opts.fresh, () => fetchText(title, lang)),
    cached(lang, slug, 'wiki', opts.fresh, () => fetchWiki(title, lang)),
  ])
  const doc = wtf(wikitext, { title })
  const ours = doc.text(textOpts)
  const oursFile = write(lang, slug, 'ours', ours)
  const files = { ours: oursFile, baseline: oursFile.replace(/ours\.txt$/, 'text-api.txt') }
  return { slug, doc, ours, baseline, files }
}

// {sections, total, same} - same is the percent of words identical
const comparePage = (page, theirs, opts) => {
  // mediawiki's section=N for the edit link: 0 is the lead, then headings in page order
  const sectionIndex = new Map(page.doc.sections().map((s, i) => [s.title(), i]))
  const sections = pairSections(splitSections(page.ours), splitSections(theirs)).map((p) => {
    let only = null
    if (!p.ours) {
      only = 'theirs'
    } else if (!p.theirs) {
      only = 'ours'
    }
    const ops = diffWords(p.theirs ? p.theirs.text : '', p.ours ? p.ours.text : '', opts.strict)
    return {
      title: p.title,
      index: sectionIndex.get(p.title) ?? null,
      only,
      hunks: only ? [] : hunks(ops, opts.context),
      counts: counts(ops),
    }
  })
  const total = { eq: 0, del: 0, ins: 0 }
  sections.forEach((s) => {
    total.eq += s.counts.eq
    total.del += s.counts.del
    total.ins += s.counts.ins
  })
  const words = Math.max(total.eq + total.del, total.eq + total.ins, 1)
  const same = (100 * total.eq) / words
  return { sections, total, same }
}

export { loadPage, comparePage, toSlug }
