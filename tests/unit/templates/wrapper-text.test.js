import test from 'tape'
import wtf from '../../lib/index.js'

test('formatting templates keep their text', (t) => {
  let arr = [
    ['the {{small caps|Lord}} said', 'the Lord said'],
    ['{{sc2|ad}} 79', 'ad 79'],
    ['run {{tt|make}} first', 'run make first'],
    ['press {{key|Ctrl}} now', 'press Ctrl now'],
    ['{{monospace|a}} and {{codett|b}}', 'a and b'],
    ['{{highlight round|x}} and {{emphasis|y}}', 'x and y'],
    ['{{uline|under}} it', 'under it'],
    ['{{vertical text|up}} there', 'up there'],
    ['{{no bold|a}} {{no italics|b}} {{noitalics|c}}', 'a b c'],
    ['{{italics correction|f}}(x)', 'f(x)'],
    // the color comes first
    ['{{color box|#f00|Red Line}} trains', 'Red Line trains'],
    ['{{legend inline|blue|water}} on the map', 'water on the map'],
    ['{{legend0|red|land}} and {{legend2|green|parks}}', 'land and parks'],
    ['{{bg|yellow|warning}} sign', 'warning sign'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})

test('formatting templates keep their links', (t) => {
  const doc = wtf('the {{small caps|[[Roman Senate|Senate]]}} and {{color box|red|[[Red Line]]}}')
  t.deepEqual(doc.links().map((l) => l.page()), ['Roman Senate', 'Red Line'], 'links')
  t.end()
})
