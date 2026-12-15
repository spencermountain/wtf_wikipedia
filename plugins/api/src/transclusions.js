// find the templates on a page whose content lives on the template page itself,
// like {{2025–26 Bundesliga table}} - and judge what the api expands them into

// sections whose templates are citations and navigation, not article content
const endMatter = new Set([
  'notes',
  'footnotes',
  'citations',
  'sources',
  'bibliography',
  'further reading',
  'external links',
  'see also',
])

// a bare template: no params, not a parser-function or magic word
const isBare = /^\{\{[^{}|:#]+\}\}$/

const isCandidate = function (tmpl) {
  const json = tmpl.json()
  if (json.kind !== null || Object.keys(json.data || {}).length > 0) {
    return false
  }
  if (!isBare.test(tmpl.wikitext().trim())) {
    return false
  }
  return !/-stub$/i.test(json.template)
}

// the bare, unknown templates in a doc's body sections
const findTransclusions = function (doc, references = []) {
  const skip = new Set([...endMatter, ...references])
  return doc.sections().flatMap((sec) => {
    const title = sec.title().trim().toLowerCase()
    if (skip.has(title)) {
      return []
    }
    return sec.templates().filter(isCandidate)
  })
}

// navigation, hatnotes and maintenance boxes announce themselves by class
const isNavigation = /class="[^"<>]*\b(navbox|sidebar|vertical-navbox|hatnote|ambox|metadata)\b/

// is this expanded wikitext article content worth keeping?
const isContent = function (wiki) {
  if (isNavigation.test(wiki)) {
    return false
  }
  if (/^\{\|/m.test(wiki) || /^[*#]/m.test(wiki)) {
    return true
  }
  // a paragraph of prose - formatting helpers expand to a tag or two
  const prose = wiki.replace(/<[^<>]*>/g, '').trim()
  return prose.length > 200
}

// cut every `<div class="navbar ...">...</div>` - the view/talk/edit links the server adds
const stripNavbar = function (wiki) {
  let at = wiki.indexOf('<div class="navbar')
  while (at !== -1) {
    const end = wiki.indexOf('</div>', at)
    if (end === -1) {
      break
    }
    wiki = wiki.slice(0, at) + wiki.slice(end + 6)
    at = wiki.indexOf('<div class="navbar')
  }
  return wiki
}

// strip the styling and edit-links the server adds, which wtf would otherwise read as text
const cleanExpansion = function (wiki) {
  wiki = wiki.replace(/<templatestyles[^<>]*>(?:<\/templatestyles>)?/g, '')
  wiki = stripNavbar(wiki)
  return wiki.trim()
}

export { findTransclusions, isContent, cleanExpansion }
