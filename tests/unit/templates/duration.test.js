import test from 'tape'
import wtf from '../../lib/index.js'

test('duration template', (t) => {
  let arr = [
    ['{{duration|1|2|3}}', '1:02:03'],
    ['{{duration|10|0|0}}', '10:00:00'],
    ['{{duration|0|4|5}}', '0:04:05'],
    ['{{duration||4|5}}', '4:05'],
    ['{{duration|h=1|m=2}}', '1:02:00'],
    ['{{duration|m=4|s=5}}', '4:05'],
    ['{{duration|m=04|s=05}}', '4:05'],
    ['{{duration|m=72|s=10}}', '72:10'],
    ['{{duration|s=45}}', '0:45'],
    ['{{duration|m=4|s=5.5}}', '4:05.5'],
    // written as text
    ['{{duration|3:45}}', '3:45'],
    ['{{duration|1:03:45 (live)}}', '1:03:45 (live)'],
    ['{{duration|duration=3:45}}', '3:45'],
    // nothing to show
    ['{{duration}}', ''],
    ['{{duration|0|0|0}}', ''],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  let doc = wtf('{{Infobox song|name=Foo|length={{Duration|m=3|s=9}}}}')
  t.equal(doc.infobox().get('length').text(), '3:09', 'infobox length')
  t.end()
})
