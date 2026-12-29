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
  infobox STRUCT(template VARCHAR, kind VARCHAR, text VARCHAR, data JSON, wiki VARCHAR), -- the main infobox, or null. data is { key: block | block[] }
  sections STRUCT(
    title VARCHAR,                        -- '' for the lead section
    depth INTEGER,                        -- 0 for ==h2==, 1 for ===h3===
    "index" INTEGER,                      -- position in the page
    "order" VARCHAR[],                    -- the kind of every part in page order - the nth 'table' is tables[n]
    paragraphs STRUCT(                    -- prose only
      text VARCHAR,
      sentences STRUCT(
        text VARCHAR,
        links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
        bolds STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        italics STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        wiki VARCHAR
      )[],
      images STRUCT(                      -- images inline in the paragraph
        text VARCHAR,                     -- the caption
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
      items STRUCT(
        text VARCHAR,
        links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
        bolds STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        italics STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        wiki VARCHAR
      )[],
      wiki VARCHAR
    )[],
    images STRUCT(                        -- standalone images. inline ones sit in their paragraph
      text VARCHAR,                       -- the caption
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
      rows JSON[],
      headers STRUCT(
        text VARCHAR,
        links STRUCT(type VARCHAR, text VARCHAR, page VARCHAR, anchor VARCHAR, site VARCHAR, lang VARCHAR, project VARCHAR, prefix VARCHAR, inline BOOLEAN, wiki VARCHAR)[],
        bolds STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        italics STRUCT(text VARCHAR, start INTEGER, "end" INTEGER, wiki VARCHAR)[],
        wiki VARCHAR
      )[],
      wiki VARCHAR
    )[],
    templates STRUCT(                     -- includes infoboxes, excludes references
      template VARCHAR,                   -- the name, with its wikitext casing
      kind VARCHAR,                       -- the parser that handled it: 'infobox', 'date', 'citation'...
      display VARCHAR,                    -- 'block', 'inline' or 'none' - how it sits on the page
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
