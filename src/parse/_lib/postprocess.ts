import { trim_whitespace } from '../../_lib/helpers.ts'
import entities from './entities.ts'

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
  // (but not the end of an entity: 'caf&eacute;, and')
  line = line.replace(/(,|(?<!&#?\w{1,10});) *,/g, '$1')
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
  // handle HTML entities in one pass, so that '&amp;lt;' stays '&lt;'
  return line.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-zA-Z]+\d*));/g, (entity, decimal, hex, name) => {
    if (name) {
      return Object.hasOwn(entities, name) ? entities[name] : entity
    }
    return fromEntity(entity, decimal ? parseInt(decimal, 10) : parseInt(hex, 16))
  })
}

export default postprocess
