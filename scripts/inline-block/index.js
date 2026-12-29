/* eslint-disable no-console */
// Find templates that Wikipedia renders as a block, and compare with what wtf_wikipedia says.
// Runs the four steps in order; each can also be run on its own.
//
//   npm run inline-block -- [--top 300] [--no-top] [--samples 2] [--limit 80] [--only convert,nowrap] [--from 2]
//
//   --top N      how many of Wikipedia's most-transcluded templates to include (default 300)
//   --no-top     fixture pages only - the first step then needs no network
//   --samples N  real invocations rendered per template (default 2)
//   --limit N    only the first N templates
//   --only a,b   only these template names
//   --from N     resume at step N, reusing the earlier steps' output
//
// results land in _output/results.tsv and _output/suggested.json
import list from './01-list.js'
import fetchRenders from './02-fetch.js'
import classify from './03-classify.js'
import compare from './04-compare.js'
import { parseArgs } from './_lib/io.js'

const steps = [
  ['list templates', list],
  ['render on wikipedia', fetchRenders],
  ['classify', classify],
  ['compare with wtf', compare],
]

const main = async () => {
  const args = parseArgs()
  const from = Number(args.from) || 1
  for (let i = from - 1; i < steps.length; i += 1) {
    const [label, step] = steps[i]
    console.error(`\n── ${i + 1}. ${label} ──`)
    await step(args)
  }
}
main()
