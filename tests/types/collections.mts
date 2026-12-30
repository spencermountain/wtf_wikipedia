import wtf, { type Collection, type LinkCollection, type LinkJson, type Sentence, type TemplateCollection } from '../../types/index.js'

const doc = wtf('[[Toronto]] {{foo}}')
// a number picks the nth as a one-element collection; a string filters
const first: LinkCollection = doc.links(0)
const byPage: LinkCollection = doc.links('Toronto')
const json: LinkJson[] = first.json()
const mapped: string[] = first.map((link) => link.page())
const sentences: Collection<Sentence> = doc.sentences(0)
const templates: TemplateCollection = doc.templates(1)
const named: TemplateCollection = doc.section(0).templates('infobox')
const inParagraph: LinkCollection = doc.paragraphs(0)[0].links(1)
const alias: wtf.LinkCollection = byPage
void [json, mapped, sentences, templates, named, inParagraph, alias]

// @ts-expect-error Mapping to strings no longer exposes model output methods.
first.map((link) => link.page()).json()
// @ts-expect-error Paragraph collections have no string matching semantics.
doc.paragraphs('missing')
// @ts-expect-error sentences are picked by number only
doc.sentences('missing')
