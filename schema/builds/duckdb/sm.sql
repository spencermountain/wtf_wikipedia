-- wtf_wikipedia doc.json('sm') in DuckDB: one page per row.
-- adds the main infobox, and each section's paragraphs, lists, images and tables as text, with their page order.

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
    "order" VARCHAR[],                    -- the kind of every part in page order - the nth 'table' is tables[n]
    paragraphs STRUCT(text VARCHAR)[],    -- prose only
    lists STRUCT(text VARCHAR)[],
    images STRUCT(text VARCHAR)[],        -- standalone images. inline ones sit in their paragraph
    tables STRUCT(text VARCHAR)[]
  )[]
);
