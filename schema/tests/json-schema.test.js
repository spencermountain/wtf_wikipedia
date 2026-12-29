import test from 'tape'
import { sizes, jsonSchema } from '../builds/index.js'
import { pagesAs, allPages } from './_lib.js'
import validate from './_validate.js'

// doc.json(size) of every cached page must validate against that size's json-schema.
// catches a key added, removed or retyped in the parser without the shape being updated
sizes.forEach((size) => {
  test(`json-schema: ${size}`, (t) => {
    const schema = jsonSchema[size]
    const errors = pagesAs(size).map((json) => validate(json, schema)).filter(Boolean)
    t.equal(errors.length, 0, `${allPages.length} pages validate as ${size}: ${errors.slice(0, 3).join(' | ')}`)
    t.end()
  })
})

test('json-schema rejects drift', (t) => {
  const schema = jsonSchema.sm
  const [page] = pagesAs('sm')
  t.equal(validate(page, schema), null, 'a page validates')
  t.ok(validate({ ...page, wikidata: 'Q1' }, schema), 'an extra key fails')
  t.ok(validate({ ...page, pageID: '1' }, schema), 'a retyped key fails')
  const { title: _title, ...rest } = page
  t.ok(validate(rest, schema), 'a missing key fails')
  const lead = page.sections[0]
  t.ok(validate({ ...page, sections: [{ ...lead, paragraphs: [{ ...lead.paragraphs[0], order: 'first' }] }] }, schema), 'a retyped part order fails')
  t.end()
})
