/* eslint-disable no-console */
// percent-identical for many articles, worst first
//   pnpm render --pages=50 [--start=0] [--lang=en] [--fresh]
// uncached pages are fetched two at a time, to be polite to the api
import { parseArgs, textOptions } from './_lib/args.js'
import { loadPage, comparePage } from './_lib/page.js'
import { summary } from './_lib/render.js'
import { bold, dim, red } from './_lib/colors.js'
import pages from './important-pages.js'

const opts = parseArgs(process.argv.slice(2))
const start = Number(opts.start || 0)
const count = opts.pages === true ? 20 : Number(opts.pages)
const titles = pages.slice(start, start + count)
const textOpts = textOptions(opts)

const score = async (title) => {
  try {
    const page = await loadPage(title, opts.lang, opts, textOpts)
    const { total, same } = comparePage(page, page.baseline, opts)
    return { title, total, same }
  } catch (e) {
    return { title, error: e.message }
  }
}

// run with a small concurrency, reporting progress on stderr
const run = async (list, width) => {
  const out = []
  let next = 0
  const worker = async () => {
    while (next < list.length) {
      const i = next
      next += 1
      out[i] = await score(list[i])
      process.stderr.write(dim(`\r  ${out.filter(Boolean).length}/${list.length}`))
    }
  }
  await Promise.all(Array.from({ length: width }, worker))
  process.stderr.write('\r\x1b[K')
  return out
}

const results = await run(titles, 2)
const scored = results.filter((r) => !r.error).sort((a, b) => a.same - b.same)
const failed = results.filter((r) => r.error)

console.log(bold(`${scored.length} pages`) + dim(`  (${opts.lang}, important-pages ${start}–${start + titles.length - 1})`))
scored.forEach((r) => {
  console.log(`  ${summary(r.same, r.total, 14)}  ${r.title}`)
})
failed.forEach((r) => {
  console.log(`  ${red('failed')}  ${r.title}  ${dim(r.error)}`)
})
if (scored.length) {
  const mean = scored.reduce((sum, r) => sum + r.same, 0) / scored.length
  const sum = scored.reduce((acc, r) => ({ eq: 0, del: acc.del + r.total.del, ins: acc.ins + r.total.ins }), { eq: 0, del: 0, ins: 0 })
  console.log(`\n${bold('mean')}  ${summary(mean, sum)}`)
}
