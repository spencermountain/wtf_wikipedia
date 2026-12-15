// a plausible short description is one plain line, and wikipedia asks for under ~40 chars
const looksBroken = (str) => str.length > 250 || /\n/.test(str)

// mediawiki keeps the last {{short description}} on the page, unless it says 'noreplace'
const fromTemplates = function (templates) {
  let found = null
  templates.forEach((tmpl) => {
    const str = (tmpl.getText('description') || '').trim()
    if (!str || looksBroken(str)) {
      return
    }
    const noreplace = tmpl.getText('noreplace') === 'noreplace'
    if (found && noreplace) {
      return
    }
    found = str
  })
  return found
}
export default fromTemplates
