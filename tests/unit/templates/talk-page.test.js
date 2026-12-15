import test from 'tape'
import wtf from '../../lib/index.js'

test('template-link family', (t) => {
  let arr = [
    ['{{tl|foo}}', '{{foo}}'],
    ['{{tlx|foo|bar|baz}}', '{{foo|bar|baz}}'],
    ['{{tld|PND|119255146}}', '{{PND|119255146}}'],
    ['{{tlp|foo|bar}}', '{{foo|bar}}'],
    ['{{tlc|foo}}', '{{foo}}'],
    ['{{para|url|value}}', 'url=value'],
    ['{{para|url}}', 'url='],
    ['{{elc|ammonia|NH3}}', 'NH3'],
    ['{{xtag|ref}}', 'ref'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})

test('talk-page templates', (t) => {
  let arr = [
    ['{{noping|Bob}}', 'Bob'],
    ['{{no ping|Bob|label1=Robert}}', 'Robert'],
    ['{{noping|A|B}}', 'A, B'],
    ['{{user|JayWalsh}}', 'JayWalsh (talk · contribs)'],
    ['{{user link|Jay}}', 'Jay (talk · contribs)'],
    ['{{querylink|Libyan|qs=title=Libyan&redirect=no}}', 'Libyan'],
    ['{{Querylink|Special:Search|qs=search=Lambros|Lambros}}', 'Lambros'],
    ['{{pagelinks|Seni Gayung Fatani}}', 'Seni Gayung Fatani'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})

test('coverage fixes', (t) => {
  let arr = [
    ['{{ill|Boris Petrov (scientist)|lt=Boris Petrov|ru|Петров}}', 'Boris Petrov'],
    ['{{ill|Joke|fr|Blague}}', 'Joke'],
    ['{{POL}}', '🇵🇱 Poland'],
    [
      '{{AllMusic|class=artist|id=turbo-b-mn0001780419|pure_url=yes}}',
      'https://www.allmusic.com/artist/turbo-b-mn0001780419',
    ],
    ['{{Soccerway|dean/537308|Dean|accessdate=25 January 2022}}', 'Dean at Soccerway. Retrieved 25 January 2022.'],
    [
      '{{Webarchive|url=https://web.archive.org/web/20160303175416/http://x.com|date=3 March 2016|url2=https://web.archive.org/web/20110806/http://x.com|date2=6 August 2011}}',
      'Archived 3 March 2016 at the Wayback Machine. Additional archives: 6 August 2011.',
    ],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.equal(wtf('{{POL}}').links()[0].page(), 'Poland', 'bare code links the country')
  t.end()
})
