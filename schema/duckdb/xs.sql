-- wtf_wikipedia doc.json('xs') in DuckDB: one page per row.
-- page metadata only.

CREATE TABLE pages (
  title VARCHAR,
  pageID BIGINT,
  wikidata VARCHAR,                       -- 'Q172'
  description VARCHAR,                    -- the short description, from the api or the page's template
  intro VARCHAR,                          -- first sentence of the lead section
  image VARCHAR,                          -- url of the page image, or the first image
  categories VARCHAR[],
  redirect VARCHAR,                       -- 'Page#Anchor' for a redirect page, else null
  isDisambiguation BOOLEAN,
  isStub BOOLEAN
);
