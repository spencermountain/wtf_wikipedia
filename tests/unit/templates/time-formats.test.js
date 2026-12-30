import test from 'tape'
import wtf from '../../lib/index.js'

test('#time reads written dates', (t) => {
  let arr = [
    ['{{#time:Y-m-d|3 February 2009}}', '2009-02-03'],
    ['{{#time:j F Y|February 3, 2009}}', '3 February 2009'],
    ['{{#time:F j, Y|3 Feb 2009 2:05 pm}}', 'February 3, 2009'],
    ['{{#time:F Y|February 2009}}', 'February 2009'],
    ['{{#time:Y-m-d|20090203}}', '2009-02-03'],
    ['{{#time:Y-m-d|2009-2-3}}', '2009-02-03'],
    ['{{#time:Y|2009}}', '2009'],
    ['{{#time:Y-m-d|2009-02-31}}', '2009-03-03'],
    // can't be read, so not today
    ['{{#time:Y|foo}}', 'foo'],
    ['{{#time:F|2009-13-01}}', '2009-13-01'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})

test('#time formats', (t) => {
  let arr = [
    ['y n m F M', '09 2 02 February Feb'],
    ['j d z t', '3 03 33 28'],
    ['D l N w', 'Tue Tuesday 2 2'],
    ['H G h g A a i s', '14 14 02 2 PM pm 05 09'],
    ['L W U', '0 06 1233669909'],
    ['M d, y', 'Feb 03, 09'],
    ['Y年n月j日', '2009年2月3日'],
    // plain text
    ['\\Y\\e\\a\\r Y', 'Year 2009'],
    ['"Year" Y', 'Year 2009'],
    ['xnd', '03'],
    ['c', '2009-02-03T14:05:09+00:00'],
    ['r', 'Tue, 03 Feb 2009 14:05:09 +0000'],
    // roman numerals are not supported
    ['xrY', '2009-02-03 14:05:09'],
  ]
  arr.forEach(([format, want]) => {
    t.equal(wtf(`{{#time:${format}|2009-02-03 14:05:09}}`).text(), want, format)
  })
  t.equal(wtf('{{#time:D W o L z t|2024-12-30}}').text(), 'Mon 01 2025 1 364 31', 'leap year, and a week of the next year')
  t.equal(wtf('{{#time:D W o|2021-01-03}}').text(), 'Sun 53 2020', 'a week of the year before')
  t.end()
})
