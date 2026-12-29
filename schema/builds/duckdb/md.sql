-- wtf_wikipedia doc.json('md') in DuckDB: one page per row.
-- adds structure to every part: list items, image file and url, table rows and headers. plus templates and references on every section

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
  infobox STRUCT(template VARCHAR, kind VARCHAR, display VARCHAR, text VARCHAR, data JSON), -- the main infobox, or null. data is { key: block | block[] }
  sections STRUCT(
    title VARCHAR,                        -- '' for the lead section
    depth INTEGER,                        -- 0 for ==h2==, 1 for ===h3===
    "index" INTEGER,                      -- position in the page
    paragraphs STRUCT(text VARCHAR, "order" INTEGER)[], -- prose only
    lists STRUCT(
      text VARCHAR,
      "order" INTEGER,                    -- its place among all the parts of its section
      items STRUCT(text VARCHAR, number DOUBLE)[]
    )[],
    images STRUCT(text VARCHAR, "order" INTEGER, file VARCHAR, url VARCHAR, alt VARCHAR)[], -- standalone images. inline ones sit in their paragraph
    tables STRUCT(
      text VARCHAR,
      "order" INTEGER,                    -- its place among all the parts of its section
      rows JSON[],
      headers STRUCT(text VARCHAR, number DOUBLE)[]
    )[],
    templates STRUCT(template VARCHAR, kind VARCHAR, display VARCHAR, "order" INTEGER, text VARCHAR, data JSON)[], -- includes infoboxes, excludes references
    "references" STRUCT(template VARCHAR, kind VARCHAR, format VARCHAR, display VARCHAR, name VARCHAR, "group" VARCHAR, text VARCHAR, data JSON)[]
  )[]
);
