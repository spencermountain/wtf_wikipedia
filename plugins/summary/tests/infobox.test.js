import test from 'tape'
import wtf from './_lib.js'
import { readPage } from '../../../tests/_examples/index.js'

test('summary from an infobox', (t) => {
  const arr = [
    [`{{Infobox album\n| name = OK Computer\n| type = studio\n| artist = [[Radiohead]]\n| released = {{Start date|1997|5|21|df=yes}}\n}}`, '1997 studio album by Radiohead'],
    [`{{Infobox album\n| type = EP\n| artist = Foo\n| released = 2001\n}}`, '2001 EP by Foo'],
    [`{{Infobox album\n| artist = Foo\n| released = 2001\n}}`, '2001 album by Foo'],
    [`{{Infobox song\n| name = Creep\n| type = single\n| artist = [[Radiohead]]\n| released = 21 September 1992\n}}`, '1992 single by Radiohead'],
    [`{{Infobox film\n| name = Inception\n| director = [[Christopher Nolan]]\n| released = {{Film date|2010|7|8}}\n}}`, '2010 film by Christopher Nolan'],
    [`{{Infobox film\n| name = Foo\n| released = 2010\n}}`, '2010 film'],
    [`{{Infobox video game\n| title = Minecraft\n| released = November 18, 2011\n}}`, '2011 video game'],
    [`{{Infobox book\n| name = The Catcher in the Rye\n| author = [[J. D. Salinger]]\n| pub_date = July 16, 1951\n}}`, '1951 book by J. D. Salinger'],
    [`{{Infobox settlement\n| name = Hamilton\n| settlement_type = [[List of cities in Ontario|City]]\n| subdivision_name = Canada\n| subdivision_name1 = [[Ontario]]\n}}`, 'City in Ontario, Canada'],
    [`{{Infobox settlement\n| name = Foo\n| settlement_type = Village\n| subdivision_name = France\n}}`, 'Village in France'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).summary(), want, want)
  })
  t.end()
})

test('summary from an infobox - fallthrough', (t) => {
  const album = `{{Infobox album\n| type = studio\n| artist = Foo\n| released = 1997\n}}`
  t.equal(wtf(`{{short description|Debut album}}\n${album}`).summary(), 'Debut album', 'the page\'s own description wins')
  t.equal(wtf(album).summary({ infobox: false }), '', 'can be turned off')
  t.equal(wtf(`{{Infobox album\n| type = studio\n| artist = Foo\n}}`).summary(), '', 'no year, no guess')
  t.equal(wtf(`{{Infobox person\n| name = Foo\n| birth_date = 1950\n}}`).summary(), '', 'no rule for this infobox')
  t.end()
})

test('summary from an infobox - people, groups, companies, species', (t) => {
  const arr = [
    [`{{Infobox television|genre={{plainlist|Crime drama|Neo-western}}|country=United States|first_aired={{Start date|2008|1|20}}|last_aired={{End date|2013|9|29}}}}`, 'American crime drama television series (2008–2013)'],
    [`{{Infobox television|genre=Sitcom|country=United Kingdom|first_aired={{Start date|2019|1|20}}}}`, 'British sitcom television series (since 2019)'],
    [`{{Infobox person|occupation={{hlist|Actor|singer}}|nationality=American|birth_date={{Birth date|1950|1|2}}|death_date={{Death date and age|2020|3|4|1950|1|2}}}}`, 'American actor (1950–2020)'],
    [`{{Infobox writer|nationality=Irish|birth_date=1950}}`, 'Irish writer (born 1950)'],
    [`{{Infobox company|industry=Restaurants|hq_location_country=Mexico}}`, 'Mexican restaurant company'],
    [`{{Infobox company|industry=[[Software]]|location_country=Narnia}}`, 'software company'],
    [`{{Infobox musical artist|background=solo_singer|genre=Pop|origin=Toronto, Canada}}`, 'Canadian pop singer'],
    [`{{Speciesbox|taxon=Salix alba}}`, 'Species in the genus Salix'],
    [`{{Taxobox|regnum=Plantae|binomial=Salix alba}}`, 'Species of plant'],
    [`{{Taxobox|regnum=Animalia|genus=Panthera}}`, 'Genus of animals'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).summary(), want, want)
  })
  t.equal(wtf(`{{Infobox person|occupation=Actor}}`).summary({ sentence: false, category: false }), '', 'an occupation alone is too thin')
  t.end()
})

test('summary from an infobox - cached pages', (t) => {
  const opts = { template: false, sentence: false, category: false }
  const arr = [
    ['Radiohead', 'English art rock band'],
    ['Antique-Band', 'Swedish laïko band'],
    ['Elizabeth-Gilbert', 'American novelist (born 1969)'],
    ['Jodie-Emery', 'Canadian activist (born 1985)'],
    ['Julia-Kristeva', 'French philosopher (born 1941)'],
    ['Alsea-Company', 'Mexican restaurant company'],
    ['Tour-EP-Band-Of-Horses-EP', '2005 EP by Band of Horses'],
    ['Willow', ''], // a genus-level automatic taxobox says nothing about its kingdom
  ]
  arr.forEach(([page, want]) => {
    t.equal(wtf(readPage(page)).summary(opts), want, page)
  })
  t.end()
})
