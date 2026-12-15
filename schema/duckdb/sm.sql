-- wtf_wikipedia doc.json('sm') in DuckDB: one page per row.
-- adds the main infobox, and each section's parts as { kind, text }.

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
    parts STRUCT(kind VARCHAR, text VARCHAR)[]
  )[]
);
