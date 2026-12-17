-- wtf_wikipedia doc.json('lg') in SQLite: one page per row.
-- same columns as md. sentences arrive inside each paragraph's data, at $.sentences[*], and every block gets links, bolds and italics.
-- nested values are json text: use json_extract(sections, '$[0].title') or the json_each table function.

CREATE TABLE pages (
  title TEXT,
  pageID INTEGER,
  description TEXT,                       -- the short description, from the api or the page
  intro TEXT,                             -- first sentence of the lead section
  image TEXT,                             -- url of the page image, or the first image
  categories TEXT CHECK (categories IS NULL OR json_valid(categories)), -- json
  redirect TEXT,                          -- 'Page#Anchor' for a redirect page, else null
  isDisambiguation INTEGER,               -- 0 or 1
  isStub INTEGER,                         -- 0 or 1
  infobox TEXT CHECK (infobox IS NULL OR json_valid(infobox)), -- json - the main infobox, or null. data is { key: string | string[] }
  sections TEXT CHECK (sections IS NULL OR json_valid(sections)) -- json
);
