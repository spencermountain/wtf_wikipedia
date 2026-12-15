// queries run against the loaded `pages` table, by the smallest size whose columns they need.
// each is { name, sql, expect }: expect is a value, or a function of the single value returned.
// a size runs its own queries and every smaller size's, since each size only adds columns.

// shorthands for the unnested shapes
const parts = `pages, unnest(sections) AS s(sec), unnest(sec.parts) AS pp(p)`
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
  { name: 'infobox values are strings', sql: `SELECT infobox.data->>'name' FROM pages WHERE title = 'Radiohead'`, expect: 'Radiohead' },
  { name: 'lead section comes first', sql: `SELECT sec.title FROM pages, unnest(sections) AS s(sec) WHERE title = 'Radiohead' AND sec."index" = 0`, expect: '' },
  { name: 'sections nest by depth', sql: `SELECT count(*) FROM pages, unnest(sections) AS s(sec) WHERE sec.depth > 0`, expect: (n) => n > 50 },
  { name: 'every part kind appears', sql: `SELECT count(DISTINCT p.kind) FROM ${parts}`, expect: 4 },
  { name: 'part text is never null', sql: `SELECT count(*) FROM ${parts} WHERE p.text IS NULL`, expect: 0 },
]

const md = [
  { name: 'every image part has a file', sql: `SELECT count(*) FROM ${parts} WHERE p.kind = 'image' AND p.data->>'file' NOT SIMILAR TO '(File|Image):.+'`, expect: 0 },
  { name: 'tables have rows', sql: `SELECT min(json_array_length(p.data->'rows')) FROM ${parts} WHERE p.kind = 'table'`, expect: (n) => n > 0 },
  { name: 'lists with text have items', sql: `SELECT count(*) FROM ${parts} WHERE p.kind = 'list' AND p.text <> '' AND json_array_length(p.data->'items') = 0`, expect: 0 },
  { name: 'the infobox is a template', sql: `SELECT tm.data->'name'->>'text' FROM ${templates} WHERE title = 'Radiohead' AND tm.kind = 'infobox'`, expect: 'Radiohead' },
  { name: 'citations are references', sql: `SELECT count(*) FROM ${refs} WHERE ref.template ILIKE 'cite%'`, expect: (n) => n > 100 },
  { name: 'template links have pages', sql: `SELECT count(*) FROM ${templates}, unnest(tm.links) AS ll(lk) WHERE lk.type = 'internal' AND lk.page IS NULL`, expect: 0 },
]

const lg = [
  { name: 'paragraphs have sentences', sql: `SELECT sum(json_array_length(p.data->'sentences')) FROM ${parts} WHERE p.kind = 'paragraph'`, expect: (n) => n > 1000 },
  // unnest order is not guaranteed, so index the lead's first part directly (lists are 1-based)
  { name: 'first sentence is bolded', sql: `SELECT json_extract_string(sec.parts[1].data, '$.sentences[0].bolds[0].text') FROM ${lead} AND title = 'Radiohead'`, expect: 'Radiohead' },
  { name: 'sentence links have pages', sql: `SELECT json_extract_string(sec.parts[1].data, '$.sentences[0].links[0].page') FROM ${lead} AND title = 'Radiohead'`, expect: 'Rock music' },
]

const xl = [
  { name: 'page wiki', sql: `SELECT count(*) FROM pages WHERE wiki IS NULL OR wiki = ''`, expect: 0 },
  { name: 'section wiki', sql: `SELECT count(*) FROM pages, unnest(sections) AS s(sec) WHERE sec.wiki IS NULL`, expect: 0 },
  { name: 'part wiki sits beside data', sql: `SELECT count(*) FROM ${parts} WHERE p.wiki IS NULL`, expect: 0 },
  { name: 'template wiki is markup', sql: `SELECT count(*) FROM ${templates} WHERE tm.kind = 'infobox' AND tm.wiki NOT LIKE '{{%'`, expect: 0 },
]

export default { xs, sm, md, lg, xl }
