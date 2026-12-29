import parseBlock from '../../block/index.ts'
import makeResult from '../result.ts'
import type { DocInfo, TemplateData } from '../../../types/index.ts'
import type { NestedNode } from '../types.ts'

// the tag is the reference as written: its wikitext, and its name and group, belong to each reference it defines
const stamp = (ref: TemplateData & { name?: string; group?: string }, node: NestedNode) => {
  ref.wiki = node.wiki
  if (node.name) {
    ref.name = node.name
  }
  if (node.group) {
    ref.group = node.group
  }
}

// a <ref> tag, once the templates in its body are parsed. the references in it are the records with a format that
// its children pushed, and they take the tag's name and group. with none, the body itself is the reference,
// kept as inline text. a ref always renders as a space, so the words on either side do not join
const evaluateRef = (node: NestedNode, state, from: number, opts: DocInfo) => {
  // what it defines sits where the tag sits - its children's records, and its own when the body is text
  node.results = node.children.flatMap((child) => child.results || [])
  // a self-closing <ref name=x/> reuses a definition, and defines nothing
  if (node.reuse) {
    return ' '
  }
  // a named definition counts once per section - the first wins, and a repeat takes its templates with it
  if (node.name) {
    const key = JSON.stringify([node.group, node.name])
    if (state.named.has(key)) {
      state.templates.length = from
      node.results = []
      return ' '
    }
    state.named.add(key)
  }
  const citations = state.templates.slice(from).filter((t) => t.format)
  const inline = parseBlock(node.body, opts)
  if (citations.length > 0) {
    citations.forEach((ref) => stamp(ref, node))
    // prose around the citations is kept once, as inline text
    if (inline.text.trim() !== '' && citations[0].data) {
      citations[0].data.inline = inline
    }
    return ' '
  }
  const result = makeResult(node.wiki, null, { inline }, '', opts)
  result.format = 'text'
  result.display = 'inline'
  stamp(result, node)
  state.templates.push(result)
  node.results.push(result)
  return ' '
}

export default evaluateRef
