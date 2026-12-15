import test from 'tape'
import wtf from '../../lib/index.js'

test('spacing and symbol entities decode', (t) => {
  const str = "log<sub>''b''</sub>&thinsp;''x'' and a&hairsp;b, 1&nbsp;km, 3&minus;2, 5&times;4, 20&deg;C, wait&hellip; co&shy;operate"
  t.equal(wtf(str).text(), 'logb x and a b, 1\xa0km, 3−2, 5×4, 20°C, wait… cooperate', 'entities decoded')
  t.end()
})

test('succession box rows are not list items', (t) => {
  const str = '{{s-start}}\n{{s-bef|before=A}}\n{{s-ttl|title=MP}}\n{{s-aft|after=B}}\n|-\n{{s-bef|before=C}}\n{{s-aft|after=D}}\n|-\n{{s-end}}\n\nText.'
  const doc = wtf(str)
  t.equal(doc.text(), 'Text.', 'no dashes')
  t.equal(doc.lists().length, 0, 'no list')
  t.end()
})

test('a raw div is a block', (t) => {
  const str = '<div style="width:282px;"><div class="thumbcaption">Top, a pair.</div></div>\nIn a DNA double helix.'
  const doc = wtf(str)
  t.equal(doc.paragraphs().length, 2, 'two paragraphs')
  t.equal(doc.paragraphs()[1].text(), 'In a DNA double helix.', 'caption is apart')
  t.equal(wtf('<center>mid</center> <big>large</big>').text(), 'mid large', 'center and big are stripped')
  t.end()
})

test('a removed citation leaves no leading separator', (t) => {
  t.equal(wtf('* {{cite book|title=A|author=B}}, a major biography.\n* second').text(), ' * a major biography.\n * second', 'list item')
  t.equal(wtf('{{cite web|url=http://x|title=T}}; see also this.').text(), 'see also this.', 'paragraph')
  t.equal(wtf('He wrote{{cite book|title=A}}, and left.').text(), 'He wrote, and left.', 'mid-sentence comma stays')
  t.end()
})
