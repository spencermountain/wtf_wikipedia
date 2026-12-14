// remove every nested `wiki` key from an already-cloned json tree, in place.
// used for schemaless template data, where no child class owns the shape
const stripWiki = (obj: unknown) => {
  if (Array.isArray(obj)) {
    obj.forEach(stripWiki)
    return obj
  }
  if (obj && typeof obj === 'object') {
    delete (obj as Record<string, unknown>).wiki
    Object.values(obj).forEach(stripWiki)
  }
  return obj
}
export default stripWiki
