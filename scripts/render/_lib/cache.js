// _output/<lang>/<slug>.<kind>.txt - fetched baselines are reused until --fresh
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '_output')

const file = (lang, slug, kind) => path.join(root, lang, `${slug}.${kind}.txt`)

// returns the path relative to the repo, for printing
const write = (lang, slug, kind, text) => {
  const where = file(lang, slug, kind)
  fs.mkdirSync(path.dirname(where), { recursive: true })
  fs.writeFileSync(where, text)
  return path.relative(path.join(root, '..', '..', '..'), where)
}

// return the cached text, or fetch and cache it
const cached = async (lang, slug, kind, fresh, fetcher) => {
  const where = file(lang, slug, kind)
  if (!fresh && fs.existsSync(where)) {
    return fs.readFileSync(where, 'utf8')
  }
  const text = await fetcher()
  write(lang, slug, kind, text)
  return text
}

export { cached, write }
