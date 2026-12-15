import test from 'tape'
import wtf from '../../lib/index.js'
import readFile from '../../lib/_cachedPage.js'

test('description - from the short description template', (t) => {
  t.equal(readFile('Radiohead').description, 'English rock band', 'cached page')
  t.equal(readFile('Willow').description, 'Genus of trees', 'cached page')
  t.equal(readFile('Wimbledon-Championships').description, 'Annual tennis tournament held in London', 'cached page')
  t.equal(wtf(`{{Short description|Baseball stadium in St. Petersburg, FL}}\n'''Tropicana Field''' is a stadium.`).description, 'Baseball stadium in St. Petersburg, FL', 'capitalized template name')
  t.end()
})

test('description - null when there is nothing', (t) => {
  t.equal(readFile('Anarchism').description, null, 'page without the template')
  t.equal(wtf('').description, null, 'empty document')
  t.equal(wtf('{{short description|none}}\nFoo is a bar.').description, null, 'explicit none')
  t.equal(wtf('{{short description|}}\nFoo is a bar.').description, null, 'empty template')
  t.end()
})

test('description - fetched value wins over the template', (t) => {
  const doc = wtf('{{short description|From the template}}\nFoo is a bar.')
  doc.description = 'From the api'
  t.equal(doc.description, 'From the api', 'setter')
  t.equal(doc.json('xs').description, 'From the api', 'json')
  t.end()
})

test('description - in json output', (t) => {
  t.equal(readFile('Radiohead').json('xs').description, 'English rock band', 'xs')
  t.equal(readFile('Radiohead').json().description, 'English rock band', 'default size')
  t.equal(readFile('Anarchism').json('xs').description, null, 'null without the template')
  t.end()
})

test('description - template aliases and localized names', (t) => {
  t.equal(wtf('{{shortdesc|English rock band}}').description, 'English rock band', 'shortdesc')
  t.equal(wtf('{{Short desc|English rock band}}').description, 'English rock band', 'short desc')
  t.equal(wtf('{{Shortdescription|English rock band}}').description, 'English rock band', 'shortdescription')
  t.equal(wtf('{{짧은 설명|영국의 록 밴드}}').description, '영국의 록 밴드', 'korean')
  t.equal(wtf('{{Descrição curta|Banda de rock}}').description, 'Banda de rock', 'portuguese')
  t.equal(wtf('{{Mô tả ngắn|Ban nhạc rock}}').description, 'Ban nhạc rock', 'vietnamese')
  t.equal(wtf('{{Кратко описание|Рок група}}').description, 'Рок група', 'bulgarian')
  t.end()
})

test('description - the last template wins, unless noreplace', (t) => {
  t.equal(wtf('{{short description|First}}\n{{short description|Second}}').description, 'Second', 'last wins')
  t.equal(wtf('{{short description|First}}\n{{short description|Second|noreplace}}').description, 'First', 'noreplace keeps the earlier one')
  t.equal(wtf('{{short description|Only|noreplace}}').description, 'Only', 'noreplace alone still sets it')
  t.equal(wtf('{{short description|Only|noreplace}}').templates()[0].json().data.noreplace, 'noreplace', 'noreplace is in the template data')
  t.end()
})

test('description - rejects mis-parsed values', (t) => {
  t.equal(wtf(`{{short description|${'word '.repeat(60)}}}`).description, null, 'far too long')
  t.equal(wtf('{{short description|Broken\nline}}').description, null, 'has a newline')
  t.equal(wtf('{{short description|Broken\nline}}\n{{short description|Fine}}').description, 'Fine', 'skips the broken one')
  t.equal(wtf('{{short description|  Padded  }}').description, 'Padded', 'trimmed')
  t.end()
})
