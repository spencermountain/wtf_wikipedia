import defaults from '../../../_lib/defaults.ts'
import { getDefaultWorld } from '../../../world/_default.ts'
import parseArguments from '../../templates/parse/toJSON/index.ts'
import normalizeFile from './normalize.ts'
import type { DocInfo, ImageData } from '../../../types/index.ts'

const linkToFile = /^\[\[:/

//style directives for Wikipedia:Extended_image_syntax
const imgLayouts = {
  thumb: true,
  thumbnail: true,
  frame: true,
  framed: true,
  frameless: true,
  border: true,
  right: true,
  left: true,
  center: true,
  top: true,
  bottom: true,
  none: true,
  upright: true,
  baseline: true,
  middle: true,
  sub: true,
  super: true,
}

// Accept image markup or a bare filename from metadata/infobox fields.
const parseImgString = function (wiki: string, opts: DocInfo = defaults) {
  const source = wiki
  wiki = wiki.trim()
  if (!wiki.startsWith('[[')) {
    const file = normalizeFile(wiki)
    if (!file) {
      return null
    }
    wiki = `[[${file}]]`
  }
  // the file name is near the start, so don't retry from every 'file:' in a long caption
  let m = wiki.slice(0, 500).match(getDefaultWorld()._cached.imageFileReg)
  if (m === null || !m[2]) {
    return null
  }
  if (linkToFile.test(wiki)) {
    return null
  }
  let file = `${m[1]}:${m[2] || ''}`
  if (file) {
    // clean up the file name a bit
    file = normalizeFile(file)

    let img: ImageData = {
      file: file,
      wiki: source,
      domain: opts.domain || defaults.domain,
    }
    //try to grab other metadata, too
    wiki = wiki.replace(/^\[\[/, '')
    wiki = wiki.replace(/\]\]$/, '')

    // use the template parser to parse the image string
    //https://en.wikipedia.org/wiki/Wikipedia:Extended_image_syntax
    //- [[File:Name|Type|Border|Location|Alignment|Size|link=Link|alt=Alt|lang=Langtag|Caption]]
    let parsed = parseArguments(wiki, [], opts)
    let arr = parsed.list || []
    //parse-out alt text, if explicitly given
    if (parsed.alt) {
      img.alt = parsed.alt.text
    }
    // Layout and size options may follow the caption.
    arr = arr.filter((item) => {
      let text = item.text.trim()
      return !Object.hasOwn(imgLayouts, text) && !/^(?:\d+(?:x\d+)?|x\d+)px$/.test(text)
    })
    // last one is caption
    if (arr.at(-1)) {
      img.caption = arr.at(-1)
    }
    return img
  }
  return null
}
export default parseImgString
