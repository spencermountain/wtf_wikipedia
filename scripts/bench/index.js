/* eslint-disable no-console */
import fs from 'node:fs'
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import benchmark from './_lib.js'
import cases from './cases.js'

const root = fileURLToPath(new URL('../../', import.meta.url))
const resultsFile = new URL('./results.jsonl', import.meta.url)
const pkg = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
const write = process.argv.includes('--write')
const useColor = Boolean(process.stdout.isTTY) && !Object.hasOwn(process.env, 'NO_COLOR')
const color = (code, text) => (useColor ? `\u001b[${code}m${text}\u001b[0m` : text)

const readPrevious = () => {
  if (!fs.existsSync(resultsFile)) {
    return null
  }
  const lines = fs.readFileSync(resultsFile, 'utf8').trim().split('\n').filter(Boolean)
  if (lines.length === 0) {
    return null
  }
  return JSON.parse(lines[lines.length - 1])
}

const change = (before, after) => {
  const percent = 100 * (after / before - 1)
  if (Math.abs(percent) < 4) {
    return color(36, '● equal to last run')
  }
  if (percent > 0) {
    return color(32, `▲ ${percent.toFixed(2)}% faster`)
  }
  return color(31, `▼ ${Math.abs(percent).toFixed(2)}% slower`)
}

// commit + minified client size, built in-memory so builds/ is left untouched
const metadata = async () => {
  const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  const { rollup } = await import('rollup')
  const { default: terser } = await import('@rollup/plugin-terser')
  const { default: esbuild } = await import('rollup-plugin-esbuild')
  const bundle = await rollup({
    input: fileURLToPath(new URL('../../src/index.ts', import.meta.url)),
    plugins: [esbuild({ target: 'es2022' })],
  })
  const { output } = await bundle.generate({ format: 'umd', name: 'wtf', plugins: [terser()] })
  await bundle.close()
  return { commit, filesize: `${(Buffer.byteLength(output[0].code) / 1000).toFixed(2)}kb` }
}

const previous = readPrevious()
console.log(color(2, `wtf_wikipedia v${pkg.version} · running benchmark…`))
const result = benchmark(cases)
const width = Math.max(...result.cases.map((c) => c.name.length))
result.cases.forEach((c) => {
  console.log(color(2, `  ${c.name.padEnd(width)}  ${c.milliseconds.toFixed(3)} ms`))
})
console.log(`${color(1, result.score.toFixed(2))} ${color(2, 'runs/sec')}`)
const comparable = Number.isFinite(previous?.score) && previous.score > 0
if (!result.stable) {
  console.log(color(33, '◆ system too busy — try again'))
  console.log(color(2, 'not saved (unstable run)'))
  process.exitCode = 1
} else {
  if (comparable) {
    console.log(change(previous.score, result.score))
  } else {
    console.log(color(33, '● baseline'))
  }
  if (write) {
    const saved = {
      desc: '',
      timestamp: new Date().toISOString().slice(0, 10),
      libraryVersion: pkg.version,
      score: Number(result.score.toFixed(4)),
      ...(await metadata()),
    }
    fs.appendFileSync(resultsFile, `${JSON.stringify(saved)}\n`)
    console.log(color(2, 'saved to scripts/bench/results.jsonl'))
  } else {
    console.log(color(2, 'not saved (use --write to save)'))
  }
}
