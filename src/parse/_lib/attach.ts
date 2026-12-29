import type { BlockData, TemplateData } from '../../types/index.ts'

// a template or reference sits in a block of text: the record points at the block, and the block lists its records.
// the block's list is a hidden property, so that json(), structuredClone and key-iteration never see it
const attach = (block: BlockData, record: TemplateData) => {
  record.block = block
  if (!Object.hasOwn(block, 'templates')) {
    Object.defineProperty(block, 'templates', { value: [], enumerable: false, writable: true, configurable: true })
  }
  block.templates.push(record)
}

export default attach
