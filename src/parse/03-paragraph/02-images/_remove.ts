// cut each string out of the text, in order, in one pass. a string that is not found past the
// last cut is skipped - nested_find may have repaired its closing bracket
const removeInOrder = (text: string, strs: string[]) => {
  let out = ''
  let cursor = 0
  strs.forEach((str) => {
    const at = text.indexOf(str, cursor)
    if (at === -1) {
      return
    }
    out += text.slice(cursor, at)
    cursor = at + str.length
  })
  return out + text.slice(cursor)
}
export default removeInOrder
