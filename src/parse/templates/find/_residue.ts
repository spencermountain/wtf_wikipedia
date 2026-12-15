// Punctuation left behind when a template renders as nothing - like the IPA, respell and
// footnote templates in a lead sentence: '(, ; born 1965)' → '(born 1965)'
// Latin and fullwidth (CJK) separators and brackets are both handled.
const sep = '[,;:，、；：]'
const open = '[(（[]'
const close = '[)）\\]]'
const space = '[^\\S\\n]*'
// a 'Label:' or bare conjunction that only introduced the removed template
// (french typography puts a space before the colon)
const label = '(?:\\[\\[[^[\\]]{1,60}\\]\\]|\\p{L}[\\p{L}\\p{M}]*(?: \\p{L}[\\p{L}\\p{M}]*){0,2}\\.?) ?[:：]'
const conjunction = 'or|and|also|oder|ou'
// the text just before the template: the start of the text or a template parameter,
// an opener, or a separator - then maybe a label
const leadIn = new RegExp(`(^|[|(（[,;:，、；：])(${space})((?:${label}|${conjunction})${space})?$`, 'u')
const nextSep = new RegExp(`^${space}${sep}${space}`, 'u')
const nextClose = new RegExp(`^${space}(?:${close}|$)`, 'u')
const leadingSpace = new RegExp(`^${space}`, 'u')
const isSep = new RegExp(`^${sep}$`)
const isOpen = new RegExp(`^${open}$`)
// trailing spaces and tabs, but not a line-break
const trimEnd = (str: string) => {
  let end = str.length
  while (end > 0 && /[^\S\n]/.test(str[end - 1])) {
    end -= 1
  }
  return str.slice(0, end)
}
// only the text near the template matters
const window = 80

// before: the text so far, after: the text that follows the removed template.
// returns the trimmed text-so-far, and how many characters of 'after' to drop
const trimResidue = (before: string, after: string) => {
  const head = after.slice(0, window)
  const tail = before.slice(-window)
  const m = tail.match(leadIn)
  // the start-of-text alternative only counts at the real start
  const found = m && (m[1] !== '' || tail.length === before.length)
  let skip = 0
  if (found) {
    const prefix = before.slice(0, before.length - m[0].length)
    // after an opener, keep it but not the space after it
    const kept = isOpen.test(m[1]) ? m[1] : m[1] + m[2]
    if (nextSep.test(head)) {
      // the template was a whole list item: drop its label, and one of the separators around it
      if (isSep.test(m[1])) {
        before = prefix
      } else {
        before = prefix + kept
        skip = head.match(nextSep)[0].length
      }
    } else if (nextClose.test(head)) {
      // the template was the last list item: drop the separator before it
      before = isSep.test(m[1]) ? prefix : prefix + kept
    }
  }
  // never leave two spaces, or a space before punctuation
  const rest = head.slice(skip)
  const leading = leadingSpace.exec(rest)[0].length
  if (/[^\S\n]$/.test(before)) {
    if (nextSep.test(rest) || nextClose.test(rest)) {
      before = trimEnd(before)
    } else {
      skip += leading
    }
  } else if (isOpen.test(before.slice(-1))) {
    skip += leading
  }
  return { before, skip }
}

export default trimResidue
