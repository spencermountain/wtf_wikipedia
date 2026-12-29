import Block from '../Block/Block.ts'
import type { BlockData, LinkData } from '../../types/index.ts'

// template data is blocks, lists of blocks, or nested objects of them
const isBlock = (value: unknown): value is BlockData =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && typeof (value as any).wiki === 'string'

// the json of a template's data at a size: every block sized like any other block
const dataJson = (value: any, size: string): any => {
  if (Array.isArray(value)) {
    return value.map((v) => dataJson(v, size))
  }
  if (isBlock(value)) {
    return new Block(value).json(size)
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, dataJson(v, size)]))
  }
  return value
}

// every link in a template's data, in field order
const dataLinks = (value: any): LinkData[] => {
  if (Array.isArray(value)) {
    return value.flatMap(dataLinks)
  }
  if (isBlock(value)) {
    return value.links || []
  }
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(dataLinks)
  }
  return []
}

export { isBlock, dataJson, dataLinks }
