import { trim_whitespace } from '../../_lib/helpers.ts'

// a code point that can't be a character stays as written
const fromEntity = (entity: string, code: number) => {
  if (code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) {
    return entity
  }
  return String.fromCodePoint(code)
}

function postprocess(line) {
  //remove empty parentheses (sometimes caused by removing templates) - latin and fullwidth
  line = line.replace(/\(['\s,;:]*\)|（[，、；： ]*）|\[ *\]/g, '')
  //these semi-colons in parentheses are particularly troublesome
  line = line.replace(/\( *;[; ]*/g, '(')
  // two separators in a row, when the text between them was removed
  line = line.replace(/([,;]) *,/g, '$1')
  // a template removed from the start of the line leaves its separator behind: ', a major biography.'
  line = line.replace(/^\s*[,;]\s+/, '')
  //dangling punctuation
  line = trim_whitespace(line)
  // a removed reference leaves its space behind: 'born 1813 )' → 'born 1813)'
  line = line.replace(/ ([)）\]])/g, '$1')
  line = line.replace(/ \.$/, '.')

  // Most text has no entities at all; skip the decoding passes entirely.
  if (!line.includes('&')) {
    return line
  }
  // handle HTML entities
  line = line.replace(/&nbsp;/g, '\xa0')
  line = line.replace(/&(?:thinsp|ensp|emsp|hairsp);/g, ' ')
  line = line.replace(/&ndash;/g, '–')
  line = line.replace(/&mdash;/g, '—')
  line = line.replace(/&amp;/g, '&')
  line = line.replace(/&quot;/g, '"')
  line = line.replace(/&apos;/g, "'")
  line = line.replace(/&copy;/g, '©')
  line = line.replace(/&reg;/g, '®')
  line = line.replace(/&trade;/g, '™')
  line = line.replace(/&lt;/g, '<')
  line = line.replace(/&gt;/g, '>')
  line = line.replace(/&(?:shy|zwj|zwnj);/g, '')
  line = line.replace(/&hellip;/g, '…')
  line = line.replace(/&minus;/g, '−')
  line = line.replace(/&times;/g, '×')
  line = line.replace(/&deg;/g, '°')

  // numeric (decimal/hex) entities
  line = line.replace(/&#(\d+);/g, (m, n) => fromEntity(m, parseInt(n, 10)))
  line = line.replace(/&#x([0-9a-fA-F]+);/g, (m, n) => fromEntity(m, parseInt(n, 16)))

  return line
}

export default postprocess
