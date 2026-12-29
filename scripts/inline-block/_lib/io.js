import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// scripts/inline-block/
const dir = fileURLToPath(new URL('..', import.meta.url))
const root = path.resolve(dir, '..', '..')
const outDir = path.join(dir, '_output')
const cacheDir = path.join(dir, '_cache')

// --top 300 --only convert,nowrap --no-top
const parseArgs = (argv = process.argv.slice(2)) => {
  const out = {}
  for (let i = 0; i < argv.length; i += 1) {
    if (!argv[i].startsWith('--')) {
      continue
    }
    const key = argv[i].slice(2)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) {
      out[key] = true
    } else {
      out[key] = next
      i += 1
    }
  }
  return out
}

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(outDir, name), 'utf8'))

const writeJson = (name, data) => {
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, name), JSON.stringify(data, null, 2))
}

// true when this module is the file node was started with, not an import
const isMain = (url) => Boolean(process.argv[1]) && fileURLToPath(url) === path.resolve(process.argv[1])

const writeText = (name, str) => {
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, name), str)
}

// the --only filter, as a lowercase set, or null
const onlySet = (args) => {
  if (!args.only) {
    return null
  }
  return new Set(String(args.only).split(',').map((s) => s.trim().toLowerCase()))
}

// 'Foo bar' - first letter upper, underscores to spaces
const normName = (name) => {
  const str = name.replace(/_/g, ' ').replace(/\s+/g, ' ').trim()
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export { root, outDir, cacheDir, parseArgs, isMain, readJson, writeJson, writeText, onlySet, normName }
