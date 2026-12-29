import type { SectionData, DocInfo } from '../../../types/index.ts'
//okay, i know you're not supposed to regex html, but...
//https://en.wikipedia.org/wiki/Help:HTML_in_wikitext

//these are things we throw-away
//these will mess-up if they're nested, but they're not usually.
const ignore = [
  'table',
  'code',
  'score',
  'data',
  'categorytree',
  'charinsert',
  'hiero',
  'imagemap',
  'inputbox',
  'source',
  'syntaxhighlight',
  'timeline',
  'maplink',
]
const openTag = `< ?(${ignore.join('|')}) ?[^>]{0,200}>`
const closeTag = `< ?/ ?(${ignore.join('|')}) ?>`
const anyChar = '\\s\\S' //including newline
//bound the content-length, so unclosed tags don't scan to the end of large pages
//and stop at the next opening tag of the same name, so that repeated unclosed tags don't each scan that far
const noThanks = new RegExp(`${openTag}(?:(?!< ?\\1)[${anyChar}]){0,40000}?${closeTag}`, 'gi')

const parseHtml = function (section: SectionData, _opts?: DocInfo) {
  let wiki = section.remaining

  const toTemplate = function (match: string, replace: string, kind: string = 'html') {
    if (match) {
      section.templates.push({ template: 'html', kind, display: 'inline', text: '', data: null, wiki: match })
    }
    return replace
  }

  // Tags below stop at their next opening tag, so that repeated unclosed tags don't each scan to the end of the page.
  // Hide literal punctuation from later parsers; text cleanup decodes it.
  wiki = wiki.replace(/<nowiki\s*\/>|<nowiki\s*>((?:(?!<nowiki\s*>)[\s\S])*?)<\/nowiki\s*>/gi, (match, inner = '') => {
    const replacement = inner.replace(/[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/g, (m) => `&#${m.charCodeAt(0)};`)
    return toTemplate(match, replacement)
  })

  //(<ref> tags are parsed in Section class) - luckily, refs can't be recursive.
  //types of html/xml that we want to trash completely.
  wiki = wiki.replace(noThanks, (m) => toTemplate(m, ' '))
  //some xml-like fragments we can also kill
  // a div at the start or end of a line is a block, like a raw <div class="thumbcaption"> - break the paragraph there
  wiki = wiki.replace(/^(?: ?<div\b[^>]{0,100}>)+ ?/gm, (m) => toTemplate(m, '\n\n'))
  wiki = wiki.replace(/ ?(?:<\/div>){1,10} *$/gm, (m) => toTemplate(m, '\n\n'))
  wiki = wiki.replace(
    / ?< ?(span|div|table|data|var|abbr|small|big|font|code|em|s) [a-zA-Z0-9=%.\-#:;'" ]{2,100}\/? ?> ?/g,
    (m) => toTemplate(m, ' ')
  ) //<span class="asd">

  // convert these html tags to known formatting
  wiki = wiki.replace(/<i>((?:(?!<i>).)*?)<\/i>/g, (m, inner) => toTemplate(m, `''${inner}''`))
  wiki = wiki.replace(/<b>((?:(?!<b>).)*?)<\/b>/g, (m, inner) => toTemplate(m, `'''${inner}'''`))

  // These are interpreted by the template parser downstream.
  wiki = wiki.replace(/<sub>((?:(?!<sub>).)*?)<\/sub>/g, `{{sub|$1}}`)
  wiki = wiki.replace(/<sup>((?:(?!<sup>).)*?)<\/sup>/g, `{{sup|$1}}`)
  wiki = wiki.replace(/<blockquote>((?:(?!<blockquote>).)*?)<\/blockquote>/g, `{{blockquote|text=$1}}`)

  //some formatting xml, we'll keep their insides though
  wiki = wiki.replace(/ ?<[ /]?(p|sub|sup|span|div|table|br|tr|td|th|pre|pre2|hr|u)[ /]?> ?/g, (m) =>
    toTemplate(m, ' ')
  ) //<sub>, </sub>
  wiki = wiki.replace(/ ?<[ /]?(abbr|bdi|bdo|cite|del|dfn|em|ins|kbd|mark|q|s|small|big|center)[ /]?> ?/g, (m) =>
    toTemplate(m, ' ')
  ) //<abbr>, </abbr>
  wiki = wiki.replace(/ ?<[ /]?h[0-9][ /]?> ?/g, (m) => toTemplate(m, ' ')) //<h2>, </h2>
  wiki = wiki.replace(/ ?< ?br ?\/> ?/g, (m) => toTemplate(m, '\n')) //<br />
  section.remaining = wiki.trim()
  return section
}
export default parseHtml
