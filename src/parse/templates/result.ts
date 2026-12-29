import parseBlock from '../block/index.ts'
import parseLinks from '../block/links/parse.ts'
import displayOf from './parse/_display.ts'
import getName from './parse/toJSON/_getName.ts'
import formatOf from './parse/_format.ts'
import type { DocInfo, TemplateData } from '../../types/index.ts'

// Keep invocation spelling separate from the parser's normalized interpretation.
const rawName = (wiki: string) => {
  wiki = wiki.trim()
  const tag = wiki.match(/^<([a-z]+)/i)
  if (tag) {
    return tag[1].toLowerCase()
  }
  return wiki
    .replace(/^\{\{/, '')
    .split(/[|}\n]/, 1)[0]
    .trim()
}

const makeResult = (
  wiki: string,
  kind: string | null,
  data: object,
  replacement = '',
  opts?: DocInfo
): TemplateData => {
  const template = rawName(wiki)
  const name = getName(wiki) || template.toLowerCase()
  const result: TemplateData = {
    template,
    kind,
    // by kind, then by normalized name. the registry path refines this with the alias-resolved name
    display: displayOf(kind, name, null, opts, String(replacement)),
    wiki,
    text: parseBlock(String(replacement), opts).text,
    data,
  }
  // a citation or footnote is a reference: it says what it is, and its marker sits inline in the prose
  const format = formatOf(name, kind)
  if (format) {
    result.format = format
    result.display = 'inline'
  }
  // a footnote template names and groups itself, as a <ref> tag does
  if (format === 'text' && data) {
    ;['name', 'group'].forEach((key) => {
      if (data[key]?.text !== undefined) {
        result[key] = data[key].text
        delete data[key]
      }
    })
  }
  // the links that did not render into the text. the ones that did are collected by the parent sentence.
  // not published: every data field carries its own links
  let remaining = wiki
  const renderedLinks = parseLinks(String(replacement), opts) || []
  renderedLinks.forEach((link) => {
    remaining = remaining.replace(link.wiki, '')
  })
  const links = parseLinks(remaining, opts)
  if (links?.length) {
    result.links = links
  }
  return result
}

export default makeResult
