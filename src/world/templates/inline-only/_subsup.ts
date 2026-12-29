// unicode sub/superscripts for digits, charges and a few letters - other characters pass through
const sups = {
  0: '⁰',
  1: '¹',
  2: '²',
  3: '³',
  4: '⁴',
  5: '⁵',
  6: '⁶',
  7: '⁷',
  8: '⁸',
  9: '⁹',
  '-': '⁻',
  '−': '⁻',
  '+': '⁺',
  n: 'ⁿ',
  i: 'ⁱ',
}
const subs = {
  0: '₀',
  1: '₁',
  2: '₂',
  3: '₃',
  4: '₄',
  5: '₅',
  6: '₆',
  7: '₇',
  8: '₈',
  9: '₉',
  '-': '₋',
  '−': '₋',
  '+': '₊',
  n: 'ₙ',
  x: 'ₓ',
}

const mapChars = (table, str) =>
  String(str)
    .split('')
    .map((c) => table[c] || c)
    .join('')

const superscript = (str = '') => mapChars(sups, str)
const subscript = (str = '') => mapChars(subs, str)

export { superscript, subscript }
