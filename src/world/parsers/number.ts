import type { NumberParser } from '../../types/index.ts'

// english-wikipedia numbers: '8,804,190 (2020)' → 8804190, '37 feet (11 m)' → 37
// the i18n plugin can swap this for european separators via world.parsers.number
const numberReg = /-?[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?/

const parseNumber: NumberParser = (text = '') => {
  const str = text.replace(/−/g, '-') // unicode minus
  const match = str.match(numberReg)
  if (!match) {
    return null
  }
  const num = Number(match[0].replace(/,/g, ''))
  return Number.isFinite(num) ? num : null
}

export default parseNumber
