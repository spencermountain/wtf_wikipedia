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
  ]
  arr.forEach(([name, input, text]) => {
    t.equal(wtf(input).text(), text, name)
  })
  t.end()
})
