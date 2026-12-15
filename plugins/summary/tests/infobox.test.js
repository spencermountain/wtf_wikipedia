import test from 'tape'
import wtf from './_lib.js'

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
