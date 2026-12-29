import test from 'tape'
import wtf from '../../lib/index.js'

// inline templates whose text used to vanish from .text()
test('dropped-text templates', (t) => {
  const arr = [
    ['-r', '{{-r|American War of Independence}}', 'American War of Independence'],
    ['-r label', '{{-r|Foo|the label}}', 'the label'],
    ["'-", "Paris{{'-}} is nice", "Paris' is nice"],
    ['nq', '{{nq|ایوانِ بالا پاکستان}}', 'ایوانِ بالا پاکستان'],
    ['dts month-day', '{{dts||10|17}}', 'October 17'],
    ['dts month-day dmy', '{{dts||10|17|format=dmy}}', '17 October'],
    ['dts month only', '{{dts||08}}', 'August'],
    ['dts full', '{{dts|2001|5|3}}', 'May 3, 2001'],
    ['inflation eq', '{{Inflation|UK|2000|1968|r=-2|fmt=eq|cursign=£}}', '£2,000'],
    ['inflation plain', '{{Inflation|US|1500000|1990}}', '1,500,000'],
    ['inflation decimals', '{{Inflation|US|2.5|1990|cursign=$}}', '$2.5'],
    ['inflation odd value', '{{Inflation|US|about 20|1990}}', 'about 20'],
    ['inflation missing value', '{{Inflation|US}}', ''],
    ['comma separated', '{{comma separated entries|a|b| }}', 'a, b'],
    ['portal-inline', '{{Portal-inline|Science fiction}}', 'Science fiction portal'],
    ['ec number', '{{EC number|2.6.1.12}}', 'EC 2.6.1.12'],
    ['lookfrom', '{{Lookfrom|Anarch}}', 'All pages with titles beginning with Anarch'],
    ['harvs nb', '{{harvs|nb|last=El-Bizri|year=2005a|year2=2005b}}', 'El-Bizri 2005a, 2005b'],
    ['harvs txt', '{{harvs|txt|last=Smith|year=2001}}', 'Smith (2001)'],
    ['harvs plain', '{{harvs|last=Smith|year=2001|year2=2003}}', '(Smith 2001, 2003)'],
    ['deprecated archive', '{{Deprecated archive|url=https://archive.today/x|title=Strawberries, cream and BBGs|date=2013}}', 'Strawberries, cream and BBGs'],
    ['afdb name', '{{afdb name|id=10955|gender=female|name=Britt Morgan}}', 'Britt Morgan at the Adult Film Database'],
    ['iaaf name', '{{iaaf name|id=195488|name=Ewelina Sętowska}}', 'Ewelina Sętowska at World Athletics'],
    ['fide', '{{Fide|2012642|Grigory Serper}}', 'Grigory Serper at FIDE'],
    ['chessgames player', '{{chessgames player|id=13854|name=Grigory Serper}}', 'Grigory Serper at Chessgames.com'],
    ['in our time', '{{In Our Time|Anarchism|p0038x9t}}', 'Anarchism on In Our Time at the BBC'],
    ['wikiatlas', '{{wikiatlas|United Kingdom}}', 'Wikimedia Atlas of United Kingdom'],
    ['osmrelation-inline', '{{osmrelation-inline|62149|name=United Kingdom}}', 'Geographic data related to United Kingdom at OpenStreetMap'],
    ['billboard url', '{{BillboardURLbyName|artist=radiohead|chart=all}}', 'https://www.billboard.com/artist/radiohead/chart-history/'],
    ['increase', 'up {{increase}} 5%', 'up ▲ 5%'],
    ['decrease', 'down {{decrease}} 5%', 'down ▼ 5%'],
    ['google books plain', '{{google books|fAPN_3w4hAUC|plainurl=yes|page=392}}', 'https://books.google.com/books?id=fAPN_3w4hAUC&pg=PA392'],
    ['google books link', '{{google books|fAPN_3w4hAUC|Some Title|page=12}}', 'Some Title, p. 12, at Google Books'],
    ['google books bare', '{{google books|id=vIcFxgAs-C8C|plainurl=yes}}', 'https://books.google.com/books?id=vIcFxgAs-C8C'],
  ]
  arr.forEach(([name, input, text]) => {
    t.equal(wtf(input).text(), text, name)
  })
  t.end()
})

test('dropped-text templates keep their links', (t) => {
  const links = wtf('{{chessgames player|id=13854|name=Grigory Serper}}').links()
  t.equal(links.length, 1, 'one external link')
  t.equal(links[0].href(), 'https://www.chessgames.com/perl/chessplayer?pid=13854', 'link url')
  t.equal(wtf('{{wikiatlas|United Kingdom}}').links()[0].href(), 'https://commons.wikimedia.org/wiki/Atlas_of_United_Kingdom', 'wikiatlas url')
  t.equal(wtf('{{google books|fAPN_3w4hAUC|Some Title|page=12}}').links()[0].href(), 'https://books.google.com/books?id=fAPN_3w4hAUC&pg=PA12', 'google books url')
  t.end()
})

test('infobox-shaped templates', (t) => {
  const enzyme = wtf('{{enzyme|Name=alanine transaminase|EC_number=2.6.1.12}}').infobox()
  t.ok(enzyme, 'enzyme is an infobox')
  t.equal(enzyme.get('name').text(), 'alanine transaminase', 'enzyme name')
  t.equal(enzyme.get('ec_number').text(), '2.6.1.12', 'enzyme ec number')
  t.ok(wtf('{{MotoGP_race_report|Name_of_race=British Grand Prix|Year=2008}}').infobox(), 'motogp race report is an infobox')
  t.end()
})
