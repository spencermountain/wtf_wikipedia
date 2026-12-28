-- wtf_wikipedia doc.json('md') in Postgres: one page per row.
-- adds structure to every part: list items, image file and url, table rows and headers. plus templates and references on every section
-- camelCase columns are quoted: SELECT "pageID", sections->0->>'title' FROM pages

CREATE TABLE pages (
  title TEXT,
  "pageID" BIGINT,
  description TEXT,                       -- the short description, from the api or the page
  intro TEXT,                             -- first sentence of the lead section
  image TEXT,                             -- url of the page image, or the first image
  categories TEXT[],
  redirect TEXT,                          -- 'Page#Anchor' for a redirect page, else null
  "isDisambiguation" BOOLEAN,
  "isStub" BOOLEAN,
  infobox JSONB,                          -- the main infobox, or null. data is { key: string | string[] }
  sections JSONB
);
