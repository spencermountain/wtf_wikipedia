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
