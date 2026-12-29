/* eslint-disable no-console */
// plaintext qa: diff our doc.text() against wikipedia's own plaintext (the TextExtracts api)
//   pnpm render "Toronto Raptors" --lang=en
//   pnpm render --pages=50          scoreboard over the first 50 of ./important-pages.js
// options:
//   --section=History   only sections whose title contains this
//   --context=8         equal words shown either side of a change
//   --all               every hunk, not the first 20 per section
//   --strict            keep nbsp distinct from a space
//   --fresh             refetch the baseline and wikitext instead of using _output/
//   --html              also diff against the html-derived baseline in ./html
//   --headings= --lists=  passed to doc.text(); defaults mirror TextExtracts so sections align
// red italic is text the baseline has that we are missing; cyan italic is text we have that it lacks.
// the edit link's section number follows the page's own headings - one transcluded from a
// template shifts the numbers after it by one.
import { parseArgs, textOptions } from './_lib/args.js'
import { write } from './_lib/cache.js'
import { wordCount } from './_lib/sections.js'
import { loadPage, comparePage } from './_lib/page.js'
import { renderSection, summary } from './_lib/render.js'
import { bold, dim } from './_lib/colors.js'

const opts = parseArgs(process.argv.slice(2))
if (opts.pages) {
  await import('./scoreboard.js')
} else {
  const { title, lang } = opts
  const limit = opts.all ? Infinity : 20
  const page = await loadPage(title, lang, opts, textOptions(opts))
  const { slug } = page

  const report = (label, theirs) => {
    const { sections, total, same } = comparePage(page, theirs, opts)
    const tag = label === 'text-api' ? '' : dim(label + '  ')
    console.log(`\n${tag}${summary(same, total)}`)
    sections
      .filter((s) => s.counts.del + s.counts.ins > 0)
      .filter((s) => !opts.section || s.title.toLowerCase().includes(String(opts.section).toLowerCase()))
      .forEach((s) => renderSection(s, lang, slug, limit))
  }

  console.log(bold(title) + dim(`  (${lang})`))
  console.log(
    dim(`  ours      ${String(wordCount(page.ours)).padStart(6)} words  scripts/render/_output/${slug}.ours.txt`)
  )
  console.log(
    dim(
      `  text-api  ${String(wordCount(page.baseline)).padStart(6)} words  scripts/render/_output/${slug}.text-api.txt`
    )
  )

  report('text-api', page.baseline)
  if (opts.html) {
    const { default: htmlBaseline } = await import('./html/index.js')
    const text = await htmlBaseline(title, lang, slug, opts.fresh)
    write(lang, slug, 'html-api', text)
    report('html-api', text)
  }
}
