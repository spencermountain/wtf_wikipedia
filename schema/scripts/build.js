import fs from 'node:fs'
import { sizes, formats, indexModule } from './_formats.js'

// derive every format for every size from ../src/, into ../builds/<format>/<size>.<ext>,
// and the data module ../builds/index.js that the package exports
const root = new URL('../builds/', import.meta.url)
Object.entries(formats).forEach(([format, { ext, render }]) => {
  const dir = new URL(`./${format}/`, root)
  fs.mkdirSync(dir, { recursive: true })
  sizes.forEach((size) => {
    fs.writeFileSync(new URL(`./${size}.${ext}`, dir), render(size))
  })
  console.log(`  schema/builds/${format}/{${sizes.join(',')}}.${ext}`) // eslint-disable-line no-console
})
fs.writeFileSync(new URL('./index.js', root), indexModule())
console.log('  schema/builds/index.js') // eslint-disable-line no-console
