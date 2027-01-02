import parseTemplate from '../parse/index.ts'
import evaluateRef from '../parse/reference.ts'
import assemble, { place } from './_assemble.ts'
import { argSpans, fieldAt } from './_fields.ts'
import type { DocInfo } from '../../../types/index.ts'
import type { NestedNode } from '../types.ts'

// is this position inside an open [[link]]?
const inLink = (str: string, at: number) => str.lastIndexOf('[[', at) > str.lastIndexOf(']]', at)

// Evaluate a node's children, then the node. Returns the text to replace it with.
const evaluateNode = (node: NestedNode, state, opts: DocInfo) => {
  // the records pushed while the children are evaluated - a ref reads its citations from them
  const from = state.templates.length
  // children render in page order, in one pass. Expanded equals signs are value text, not outer parameter assignments.
  const replacements = node.children.map((child) => evaluateNode(child, state, opts).replace(/=/g, '&#61;'))
  let { body, spans } = assemble(node.body, node.children, replacements)
  // an expanded {{!}} is value text too, not a parameter separator - unless it is the pipe of a link
  const pipes = replacements.map((str, i) => node.kind === 'template' && str === '|' && !inLink(body, spans[i].start))
  if (pipes.includes(true)) {
    const encoded = replacements.map((str, i) => (pipes[i] ? '&#124;' : str))
    ;({ body, spans } = assemble(node.body, node.children, encoded))
  }
  node.body = body

  if (node.kind === 'ref') {
    return evaluateRef(node, state, from, opts)
  }
  const { replacement, result } = parseTemplate(node.body, node.parserName, opts)
  node.result = result
  if (result) {
    result.wiki = node.wiki
    state.templates.push(result)
    // the children sit in this template's body, each in one of its parameters
    const fields = node.children.length > 0 ? argSpans(node.body) : []
    node.children.forEach((child, i) => place(state.placements, child.results, spans[i], result, fieldAt(fields, spans[i].start)))
    node.results = [result]
  } else {
    // a template that kept no record passes its children up, to sit where it sits
    node.results = node.children.flatMap((child) => child.results || [])
  }

  // Nested templates can double the text at each level, so expansion can only grow it so far.
  const output = String(replacement)
  const grown = output.length - node.body.length
  if (grown > state.room) {
    return ''
  }
  state.room -= Math.max(0, grown)
  return output
}

export default evaluateNode
