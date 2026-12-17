-- wtf_wikipedia doc.json('xl') in DuckDB: one page per row.
-- adds wiki, the original markup, on the page and everything in it.

CREATE TABLE pages (
  title VARCHAR,
  pageID BIGINT,
  description VARCHAR,                    -- the short description, from the api or the page
  intro VARCHAR,                          -- first sentence of the lead section
  image VARCHAR,                          -- url of the page image, or the first image
  categories VARCHAR[],
  redirect VARCHAR,                       -- 'Page#Anchor' for a redirect page, else null
  isDisambiguation BOOLEAN,
  isStub BOOLEAN,
  infobox STRUCT(template VARCHAR, data JSON), -- the main infobox, or null. data is { key: string | string[] }
  sections STRUCT(
    title VARCHAR,                        -- '' for the lead section
    depth INTEGER,                        -- 0 for ==h2==, 1 for ===h3===
    "index" INTEGER,                      -- position in the page
    parts STRUCT(kind VARCHAR, text VARCHAR, data JSON, wiki VARCHAR)[],
    templates STRUCT(                     -- includes infoboxes, excludes references
      template VARCHAR,                   -- the name, with its wikitext casing
      kind VARCHAR,                       -- the parser that handled it: 'infobox', 'date', 'citation'...
      text VARCHAR,                       -- what the template renders to, usually empty
      data JSON,                          -- null for the 'html' and 'literal' kinds
      links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
      wiki VARCHAR
    )[],
    "references" STRUCT(
      template VARCHAR,
      kind VARCHAR,
      name VARCHAR,                       -- the <ref name=...>
      "group" VARCHAR,                    -- the <ref group=...>
      text VARCHAR,                       -- what the reference renders to, always empty
      data JSON,
      links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
      wiki VARCHAR
    )[],
    wiki VARCHAR
  )[],
  wiki VARCHAR                            -- the original wikitext
);
