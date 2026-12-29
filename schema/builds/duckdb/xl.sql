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
  infobox STRUCT(template VARCHAR, kind VARCHAR, display VARCHAR, text VARCHAR, data JSON, wiki VARCHAR), -- the main infobox, or null. data is { key: block | block[] }
  sections STRUCT(
    title VARCHAR,                        -- '' for the lead section
    depth INTEGER,                        -- 0 for ==h2==, 1 for ===h3===
    "index" INTEGER,                      -- position in the page
    paragraphs STRUCT(                    -- prose only
      text VARCHAR,
      "order" INTEGER,                    -- its place among all the parts of its section, counting every kind
      sentences STRUCT(
        text VARCHAR,
        number DOUBLE,                    -- a template field a handler parsed as a number
        links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
        bolds STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        italics STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        wiki VARCHAR
      )[],
      images STRUCT(                      -- images inline in the paragraph
        text VARCHAR,                     -- the caption
        "order" INTEGER,                  -- a standalone image: its place among all the parts of its section. an image inline in a paragraph has none
        file VARCHAR,                     -- 'File:Foo.jpg'
        url VARCHAR,                      -- a Special:Redirect/file url for the full-size image
        alt VARCHAR,
        links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
        bolds STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        italics STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        wiki VARCHAR
      )[],
      wiki VARCHAR
    )[],
    lists STRUCT(
      text VARCHAR,
      "order" INTEGER,                    -- its place among all the parts of its section
      items STRUCT(
        text VARCHAR,
        number DOUBLE,                    -- a template field a handler parsed as a number
        links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
        bolds STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        italics STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        wiki VARCHAR
      )[],
      wiki VARCHAR
    )[],
    images STRUCT(                        -- standalone images. inline ones sit in their paragraph
      text VARCHAR,                       -- the caption
      "order" INTEGER,                    -- a standalone image: its place among all the parts of its section. an image inline in a paragraph has none
      file VARCHAR,                       -- 'File:Foo.jpg'
      url VARCHAR,                        -- a Special:Redirect/file url for the full-size image
      alt VARCHAR,
      links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
      bolds STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
      italics STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
      wiki VARCHAR
    )[],
    tables STRUCT(
      text VARCHAR,
      "order" INTEGER,                    -- its place among all the parts of its section
      rows JSON[],
      headers STRUCT(
        text VARCHAR,
        number DOUBLE,                    -- a template field a handler parsed as a number
        links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
        bolds STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        italics STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        wiki VARCHAR
      )[],
      wiki VARCHAR
    )[],
    templates STRUCT(template VARCHAR, kind VARCHAR, display VARCHAR, "order" INTEGER, text VARCHAR, data JSON, wiki VARCHAR)[], -- includes infoboxes, excludes references
    "references" STRUCT(template VARCHAR, kind VARCHAR, format VARCHAR, display VARCHAR, name VARCHAR, "group" VARCHAR, text VARCHAR, data JSON, wiki VARCHAR)[],
    wiki VARCHAR
  )[],
  wiki VARCHAR                            -- the original wikitext
);
