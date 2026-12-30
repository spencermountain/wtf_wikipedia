import { findSpans } from './flat.ts'
import findRefs, { type RefSpan } from './refs.ts'
import getName from '../parse/toJSON/_getName.ts'
import type { NestedNode } from '../types.ts'
const hasMore = /\{\{|<ref\b/i
// MediaWiki itself stops expanding at a nesting depth of 40 ($wgMaxTemplateDepth), so anything
// deeper is already broken on-wiki. Stopping here also keeps pathological pages from taking
// seconds to parse - evaluation cost grows ~cubically with depth.
const maxDepth = 40

// a ref span carries its record, so it needs no lookup later
type Span = { kind: 'template' | 'ref'; start: number; end: number; ref?: RefSpan }

// the outermost templates and ref tags of one string, as nodes, with spans shifted by `offset` into the parent's body.
// a span inside an earlier one is left for that node's own search. a ref straddling a template's edge wins over it,
// which is what cutting the refs out first did before
const findNodes = (str: string, offset = 0): NestedNode[] => {
  const refs = findRefs(str)
  const spans: Span[] = [
    ...findSpans(str).map((s) => ({ kind: 'template' as const, start: s.start, end: s.end })),
    ...refs.map((r) => ({ kind: 'ref' as const, start: r.start, end: r.end, ref: r })),
  ].sort((a, b) => a.start - b.start)
  const nodes: NestedNode[] = []
  spans.forEach((span) => {
    const last = nodes[nodes.length - 1]
    if (last && span.start + offset < last.end) {
      if (span.end + offset <= last.end || span.kind !== 'ref') {
        return
      }
      nodes.pop()
    }
    if (span.kind === 'ref') {
      const ref = span.ref
      nodes.push({
        kind: 'ref',
        wiki: ref.wiki,
        body: ref.body ?? '',
        reuse: ref.body === null,
        name: ref.name,
        group: ref.group,
        parserName: null,
        children: [],
        start: span.start + offset,
        end: span.end + offset,
      })
      return
    }
    const wiki = str.slice(span.start, span.end)
    nodes.push({ kind: 'template', wiki, body: wiki, parserName: getName(wiki), children: [], start: span.start + offset, end: span.end + offset })
  })
  return nodes
}

// search inside a node for the templates and refs it holds, recursively
const findChildren = (node: NestedNode, depth = 1) => {
  // a template's children sit inside its outer braces; a ref's, in its body
  const inner = node.kind === 'template' ? node.body.slice(2).replace(/\}\}$/, '') : node.body
  if (!hasMore.test(inner)) {
    return node
  }
  node.children = findNodes(inner, node.kind === 'template' ? 2 : 0)
  // past the depth cap, deeper templates are left unparsed inside this one's text
  if (depth < maxDepth) {
    node.children.forEach((child) => findChildren(child, depth + 1))
  }
  return node
}

// return a nested structure of all templates and refs
const findTemplates = (wiki: string) => findNodes(wiki).map((node) => findChildren(node))

export default findTemplates
