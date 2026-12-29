// the shape of doc.json(size), as data. this file is the source of truth: scripts/build.js derives the
// sql and json-schema files in builds/ from it, and builds/index.js is what 'wtf_wikipedia/schema' exports.
//
// sizes are supersets, smallest first. a field's `size` is the smallest size it appears at,
// and it defaults to the size of whatever contains it.
//
// types:  'string' | 'int' | 'bigint' | 'bool'
//         { list: type }               an array
//         { struct: name }             a shape from `shapes`, nested in-place in sql
//         { map: type }                a string-keyed object with unknown keys
//         { json: type }               opaque in sql (JSON / TEXT), but still described, for json-schema
//         { oneOf: [type] }            one of several types, only meaningful inside json
// flags:  optional - the key may be missing.  nullable - the value may be null.  enum - the allowed strings

// the json() output sizes, smallest first. each size only adds keys to the one before it
const sizes = ['xs', 'sm', 'md', 'lg', 'xl']

// what each size adds, for file headers
const sizeNotes = {
  xs: 'page metadata only.',
  sm: "adds the main infobox, and each section's paragraphs, lists, images and tables as text, each with its place in the section.",
  md: 'adds structure to every part: list items, image file and url, table rows and headers. plus templates and references on every section',
  lg: 'adds sentences to every paragraph, and links, bolds and italics to every block.',
  xl: 'adds wiki, the original markup, on the page and everything in it.',
}

// ---- the document - one row per page ----
const page = {
  note: 'doc.json(size): one page. xs is metadata, sm adds infobox and sections, md adds structure, templates and references, lg adds sentences and formatting, xl adds the wikitext',
  fields: [
    { name: 'title', type: 'string', nullable: true },
    { name: 'pageID', type: 'bigint', nullable: true },
    { name: 'description', type: 'string', nullable: true, note: 'the short description, from the api or the page' },
    { name: 'intro', type: 'string', nullable: true, note: 'first sentence of the lead section' },
    { name: 'image', type: 'string', nullable: true, note: 'url of the page image, or the first image' },
    { name: 'categories', type: { list: 'string' } },
    { name: 'redirect', type: 'string', nullable: true, note: "'Page#Anchor' for a redirect page, else null" },
    { name: 'isDisambiguation', type: 'bool' },
    { name: 'isStub', type: 'bool' },
    { name: 'infobox', type: { struct: 'infobox' }, size: 'sm', nullable: true, note: 'the main infobox, or null. data is { key: block | block[] }' },
    { name: 'sections', type: { list: { struct: 'section' } }, size: 'sm' },
    { name: 'wiki', type: 'string', size: 'xl', note: 'the original wikitext' },
  ],
}

const infobox = {
  note: 'the main infobox: a template of kind infobox, with each field as a block (or a list of them). the fields carry the links, so there are none on the infobox itself',
  fields: [
    { name: 'template', type: 'string', note: 'the name, with its wikitext casing' },
    { name: 'kind', type: 'string', nullable: true, note: "always 'infobox'" },
    { name: 'display', type: 'string', note: "'block', 'inline' or 'none' - how it sits on the page" },
    { name: 'text', type: 'string', note: 'always empty' },
    { name: 'data', type: { json: { map: { oneOf: [{ struct: 'block' }, { list: { struct: 'block' } }] } } } },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

// ---- a == section == of the page ----
const section = {
  note: 'a section of the page. the lead section has an empty title and index 0. paragraphs, lists, images and tables each keep page order, and every part carries `order`, its place among all the parts, so the arrays interleave back into the page',
  fields: [
    { name: 'title', type: 'string', note: "'' for the lead section" },
    { name: 'depth', type: 'int', note: '0 for ==h2==, 1 for ===h3===' },
    { name: 'index', type: 'int', nullable: true, note: 'position in the page' },
    { name: 'paragraphs', type: { list: { struct: 'paragraph' } }, note: 'prose only' },
    { name: 'lists', type: { list: { struct: 'list' } } },
    { name: 'images', type: { list: { struct: 'image' } }, note: 'standalone images. inline ones sit in their paragraph' },
    { name: 'tables', type: { list: { struct: 'table' } } },
    { name: 'templates', type: { list: { struct: 'template' } }, size: 'md', note: 'includes infoboxes, excludes references' },
    { name: 'references', type: { list: { struct: 'reference' } }, size: 'md' },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

// ---- the block-level parts of a section. every kind has text; its structure arrives at md ----
const paragraph = {
  note: 'a run of prose. sentences and inline images arrive at lg',
  fields: [
    { name: 'text', type: 'string' },
    { name: 'order', type: 'int', note: 'its place among all the parts of its section, counting every kind' },
    { name: 'sentences', type: { list: { struct: 'block' } }, size: 'lg' },
    { name: 'images', type: { list: { struct: 'image' } }, size: 'lg', note: 'images inline in the paragraph' },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

const list = {
  note: 'a bulleted or numbered list. text is " * " lines',
  fields: [
    { name: 'text', type: 'string' },
    { name: 'order', type: 'int', note: 'its place among all the parts of its section' },
    { name: 'items', type: { list: { struct: 'block' } }, size: 'md' },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

const image = {
  note: 'an image. text is the caption - its links and formatting sit beside the file, at lg',
  fields: [
    { name: 'text', type: 'string', note: 'the caption' },
    { name: 'order', type: 'int', optional: true, note: 'a standalone image: its place among all the parts of its section. an image inline in a paragraph has none' },
    { name: 'file', type: 'string', size: 'md', note: "'File:Foo.jpg'" },
    { name: 'url', type: 'string', size: 'md', note: 'a Special:Redirect/file url for the full-size image' },
    { name: 'alt', type: 'string', size: 'md', optional: true },
    { name: 'links', type: { list: { struct: 'link' } }, size: 'lg', optional: true },
    { name: 'bolds', type: { list: { struct: 'span' } }, size: 'lg', optional: true },
    { name: 'italics', type: { list: { struct: 'span' } }, size: 'lg', optional: true },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

const table = {
  note: 'a table. text is tab-separated with a header line. a row is keyed by its lowercased header, so it is json in sql',
  fields: [
    { name: 'text', type: 'string' },
    { name: 'order', type: 'int', note: 'its place among all the parts of its section' },
    { name: 'rows', type: { list: { map: { struct: 'block' } } }, size: 'md' },
    { name: 'headers', type: { list: { struct: 'block' } }, size: 'md' },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

// ---- templates and references, as they appear on a section from md ----
const template = {
  note: 'a parsed template. kind is null when unrecognized. data keys depend on the kind, so it is json: every text value is a block, a parsed number a block with `number`, positional params keyed 1, 2, …',
  fields: [
    { name: 'template', type: 'string', note: 'the name, with its wikitext casing' },
    { name: 'kind', type: 'string', nullable: true, note: "the parser that handled it: 'infobox', 'date', 'citation'..." },
    { name: 'display', type: 'string', note: "'block', 'inline' or 'none' - how it sits on the page" },
    { name: 'order', type: 'int', optional: true, note: 'set when the template is a part of its section - a block template on its own line: its place among all the parts' },
    { name: 'text', type: 'string', note: 'what the template renders to, usually empty' },
    { name: 'data', type: { json: { map: 'any' } }, nullable: true, note: "{ key: block | block[] | nested }. null for the 'html' and 'literal' kinds. the links sit on each block" },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

const reference = {
  note: 'a reference: a citation template, in a <ref> or bare in the text, or a <ref> with no template in it',
  fields: [
    { name: 'template', type: 'string', note: "the template name, with its wikitext casing - 'ref' for a bare <ref>" },
    { name: 'kind', type: 'string', nullable: true, note: "the template that made it: 'cite web', 'sfn'... null for a bare <ref>" },
    { name: 'format', type: 'string', enum: ['template', 'pointer', 'text'], note: 'a citation template with its own fields, a pointer to one elsewhere on the page, or text - a bare <ref>, or a footnote template' },
    { name: 'display', type: 'string', note: "always 'inline' - the marker sits in the prose" },
    { name: 'name', type: 'string', optional: true, note: 'the <ref name=...>' },
    { name: 'group', type: 'string', optional: true, note: 'the <ref group=...>' },
    { name: 'text', type: 'string', note: 'what the reference renders to, always empty' },
    { name: 'data', type: { json: { map: 'any' } }, note: '{ key: block }. a bare <ref> has one field, inline. the links sit on each block' },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

// ---- runs of text, and what sits inside them ----
const block = {
  note: 'a run of text: a sentence, list item, table cell, caption or template field. links and formatting arrive at lg',
  fields: [
    { name: 'text', type: 'string' },
    { name: 'number', type: 'double', optional: true, note: 'a template field a handler parsed as a number' },
    { name: 'links', type: { list: { struct: 'link' } }, size: 'lg', optional: true },
    { name: 'bolds', type: { list: { struct: 'span' } }, size: 'lg', optional: true },
    { name: 'italics', type: { list: { struct: 'span' } }, size: 'lg', optional: true },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

const link = {
  note: 'a link in some text. page for internal, site for external, lang/project/prefix for interwiki',
  fields: [
    { name: 'type', type: 'string', enum: ['internal', 'external', 'interwiki'] },
    { name: 'text', type: 'string', note: 'the displayed text' },
    { name: 'page', type: 'string', optional: true, note: 'internal and interwiki: the target page' },
    { name: 'anchor', type: 'string', optional: true, note: 'internal: the #section of the target' },
    { name: 'site', type: 'string', optional: true, note: 'external: the url' },
    { name: 'lang', type: 'string', optional: true, note: 'interwiki: a language code' },
    { name: 'project', type: 'string', optional: true, note: 'interwiki: a sister project' },
    { name: 'prefix', type: 'string', optional: true, note: 'interwiki: a non-project prefix, like doi' },
    { name: 'inline', type: 'bool', optional: true, note: 'interwiki: rendered in the text, not as a sidebar link' },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

const span = {
  note: 'a bold or italic run, as offsets into the text',
  fields: [
    { name: 'text', type: 'string' },
    { name: 'start', type: 'int' },
    { name: 'end', type: 'int' },
    { name: 'wiki', type: 'string', size: 'xl' },
  ],
}

// every shape by name. `page` is the document; structs refer to the others
const shapes = { page, infobox, section, paragraph, list, image, table, template, reference, block, link, span }


export { sizes, sizeNotes, shapes }
export default { sizes, sizeNotes, shapes }
