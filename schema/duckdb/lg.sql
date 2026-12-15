-- wtf_wikipedia doc.json('lg') in DuckDB: one page per row.
-- same columns as md. sentences arrive inside each paragraph's data, at $.sentences[*],
-- and every block gets links, bolds and italics.

CREATE TABLE pages (
  title VARCHAR,
  pageID BIGINT,
  wikidata VARCHAR,                       -- 'Q172'
  description VARCHAR,                    -- the short description, when fetched
  intro VARCHAR,                          -- first sentence of the lead section
  image VARCHAR,                          -- url of the page image, or the first image
  categories VARCHAR[],
  redirect VARCHAR,                       -- 'Page#Anchor' for a redirect page, else null
  isDisambiguation BOOLEAN,
  isStub BOOLEAN,
  infobox STRUCT(template VARCHAR, data JSON),   -- the main infobox. data is { key: string | string[] }
  sections STRUCT(
    title VARCHAR,                        -- '' for the lead section
    depth INTEGER,                        -- 0 for ==h2==, 1 for ===h3===
    "index" INTEGER,                      -- position in the page
    parts STRUCT(kind VARCHAR, text VARCHAR, data JSON)[],
    templates STRUCT(template VARCHAR, kind VARCHAR, text VARCHAR, data JSON, links STRUCT(type VARCHAR, page VARCHAR, text VARCHAR, site VARCHAR, anchor VARCHAR, project VARCHAR, lang VARCHAR, inline BOOLEAN)[])[],
    "references" STRUCT(template VARCHAR, kind VARCHAR, name VARCHAR, "group" VARCHAR, text VARCHAR, data JSON, links STRUCT(type VARCHAR, page VARCHAR, text VARCHAR, site VARCHAR, anchor VARCHAR, project VARCHAR, lang VARCHAR, inline BOOLEAN)[])[]
  )[]
);
