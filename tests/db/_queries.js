// queries run against the loaded `pages` table, by the smallest size whose columns they need.
// each is { name, sql, expect }: expect is a value, or a function of the single value returned.
// a size runs its own queries and every smaller size's, since each size only adds columns.

// shorthands for the unnested shapes
const paragraphs = `pages, unnest(sections) AS s(sec), unnest(sec.paragraphs) AS pp(p)`
const lists = `pages, unnest(sections) AS s(sec), unnest(sec.lists) AS ll(l)`
const images = `pages, unnest(sections) AS s(sec), unnest(sec.images) AS ii(img)`
const tables = `pages, unnest(sections) AS s(sec), unnest(sec.tables) AS tb(tbl)`
const templates = `pages, unnest(sections) AS s(sec), unnest(sec.templates) AS tt(tm)`
const refs = `pages, unnest(sections) AS s(sec), unnest(sec."references") AS rr(ref)`
const lead = `pages, unnest(sections) AS s(sec) WHERE sec."index" = 0`

const xs = [
  { name: 'every page has a title', sql: `SELECT count(*) FROM pages WHERE title IS NULL`, expect: 0 },
  { name: 'a redirect page has its target', sql: `SELECT redirect FROM pages WHERE title = 'Redirect'`, expect: 'Toronto' },
  { name: 'other pages have no redirect', sql: `SELECT count(*) FROM pages WHERE redirect IS NOT NULL`, expect: 1 },
  { name: 'disambiguation flag', sql: `SELECT isDisambiguation FROM pages WHERE title = 'Barry'`, expect: true },
  { name: 'categories are a list', sql: `SELECT len(categories) FROM pages WHERE title = 'Radiohead'`, expect: (n) => n > 5 },
  { name: 'intro is the first sentence', sql: `SELECT intro FROM pages WHERE title = 'Radiohead'`, expect: (s) => s.startsWith('Radiohead') },
  { name: 'image is a url', sql: `SELECT count(*) FROM pages WHERE image NOT LIKE 'https://%'`, expect: 0 },
]

const sm = [
  { name: 'infobox template name', sql: `SELECT infobox.template FROM pages WHERE title = 'Radiohead'`, expect: 'Infobox musical artist' },
  { name: 'infobox values are blocks', sql: `SELECT infobox.data->'name'->>'text' FROM pages WHERE title = 'Radiohead'`, expect: 'Radiohead' },
  { name: 'lead section comes first', sql: `SELECT sec.title FROM pages, unnest(sections) AS s(sec) WHERE title = 'Radiohead' AND sec."index" = 0`, expect: '' },
  { name: 'sections nest by depth', sql: `SELECT count(*) FROM pages, unnest(sections) AS s(sec) WHERE sec.depth > 0`, expect: (n) => n > 50 },
  { name: 'every part has its order', sql: `SELECT count(*) FROM ${paragraphs} WHERE p."order" IS NULL`, expect: 0 },
  { name: 'orders are distinct within a section', sql: `SELECT count(*) FROM pages, unnest(sections) AS s(sec) WHERE len(list_distinct(list_concat(list_concat(list_transform(sec.paragraphs, lambda p: p."order"), list_transform(sec.lists, lambda l: l."order")), list_concat(list_transform(sec.images, lambda i: i."order"), list_transform(sec.tables, lambda t: t."order"))))) != len(sec.paragraphs) + len(sec.lists) + len(sec.images) + len(sec.tables)`, expect: 0 },
  { name: 'a table can come first', sql: `SELECT count(*) FROM ${tables} WHERE tbl."order" = 0`, expect: (n) => n > 0 },
  { name: 'paragraph text is never null', sql: `SELECT count(*) FROM ${paragraphs} WHERE p.text IS NULL`, expect: 0 },
  { name: 'table text is never null', sql: `SELECT count(*) FROM ${tables} WHERE tbl.text IS NULL`, expect: 0 },
]

const md = [
  { name: 'every image has a file', sql: `SELECT count(*) FROM ${images} WHERE img.file NOT SIMILAR TO '(File|Image):.+'`, expect: 0 },
  { name: 'image urls are typed columns', sql: `SELECT count(*) FROM ${images} WHERE img.url NOT LIKE 'https://%'`, expect: 0 },
  { name: 'tables have rows', sql: `SELECT min(json_array_length(tbl.rows)) FROM ${tables}`, expect: (n) => n > 0 },
  { name: 'tables have headers', sql: `SELECT count(*) FROM ${tables} WHERE tbl.headers IS NULL`, expect: 0 },
  { name: 'every list has items', sql: `SELECT count(*) FROM ${lists} WHERE len(l.items) = 0`, expect: 0 },
  { name: 'the infobox is a template', sql: `SELECT tm.data->'name'->>'text' FROM ${templates} WHERE title = 'Radiohead' AND tm.kind = 'infobox'`, expect: 'Radiohead' },
  { name: 'block templates are parts', sql: `SELECT count(*) FROM ${templates} WHERE tm."order" IS NOT NULL`, expect: (n) => n > 100 },
  { name: 'only block templates are parts', sql: `SELECT count(*) FROM ${templates} WHERE tm."order" IS NOT NULL AND tm.display != 'block'`, expect: 0 },
  { name: 'citations are references', sql: `SELECT count(*) FROM ${refs} WHERE ref.template ILIKE 'cite%'`, expect: (n) => n > 100 },
  { name: 'template data values are blocks', sql: `SELECT json_type(tm.data->'description') FROM ${templates} WHERE title = 'Radiohead' AND tm.kind = 'short description'`, expect: 'OBJECT' },
]

const lg = [
  { name: 'paragraphs have sentences', sql: `SELECT sum(len(p.sentences)) FROM ${paragraphs}`, expect: (n) => n > 1000 },
  // unnest order is not guaranteed, so index the lead's first paragraph directly (lists are 1-based)
  { name: 'first sentence is bolded', sql: `SELECT sec.paragraphs[1].sentences[1].bolds[1].text FROM ${lead} AND title = 'Radiohead'`, expect: 'Radiohead' },
  { name: 'sentence links have pages', sql: `SELECT sec.paragraphs[1].sentences[1].links[1].page FROM ${lead} AND title = 'Radiohead'`, expect: 'Rock music' },
  { name: 'list items have links', sql: `SELECT count(*) FROM ${lists}, unnest(l.items) AS it(item), unnest(item.links) AS lk(link) WHERE link.type = 'internal' AND link.page IS NULL`, expect: 0 },
]

const xl = [
  { name: 'page wiki', sql: `SELECT count(*) FROM pages WHERE wiki IS NULL OR wiki = ''`, expect: 0 },
  { name: 'section wiki', sql: `SELECT count(*) FROM pages, unnest(sections) AS s(sec) WHERE sec.wiki IS NULL`, expect: 0 },
  { name: 'paragraph wiki', sql: `SELECT count(*) FROM ${paragraphs} WHERE p.wiki IS NULL`, expect: 0 },
  { name: 'image wiki', sql: `SELECT count(*) FROM ${images} WHERE img.wiki IS NULL`, expect: 0 },
  { name: 'template wiki is markup', sql: `SELECT count(*) FROM ${templates} WHERE tm.kind = 'infobox' AND tm.wiki NOT LIKE '{{%'`, expect: 0 },
]

export default { xs, sm, md, lg, xl }
