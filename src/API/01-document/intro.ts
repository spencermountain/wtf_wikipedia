// the first sentence of the lead section, as plaintext.
// null for redirects, disambiguation pages, non-article namespaces,
// and pages whose lead has no prose - like an infobox-only stub
const getIntro = function (doc) {
  if (doc.isRedirect() || doc.isDisambiguation()) {
    return null
  }
  // namespace is unknown for raw wikitext, and 0 for articles when fetched
  const ns = doc.namespace
  if (ns !== null && String(ns) !== '0') {
    return null
  }
  // the lead is the untitled section before the first heading
  const lead = doc.sections()[0]
  if (!lead || lead.title() !== '') {
    return null
  }
  const first = lead.sentences().find((s) => s.text().trim() !== '')
  return first ? first.text().trim() : null
}
export default getIntro
