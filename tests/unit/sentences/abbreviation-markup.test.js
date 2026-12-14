import test from 'tape'
import wtf from '../../lib/index.js'
import readFile from '../../lib/_cachedPage.js'

test('abbreviation before closing bold markup does not end the sentence', (t) => {
  const str = `'''Harry Cummings McPherson, Jr.''' (August 22, 1929 – February 16, 2012) served as counsel. He was born in Tyler.`
  const arr = wtf(str).sentences().map((s) => s.text())
  t.equal(arr.length, 2, 'two sentences')
  t.equal(arr[0], 'Harry Cummings McPherson, Jr. (August 22, 1929 – February 16, 2012) served as counsel.', 'Jr. is kept inside the first sentence')
  const italic = `''Acme Inc.'' was founded in 1900. It closed in 1950.`
  t.equal(wtf(italic).sentences().length, 2, 'italic markup after an abbreviation')
  t.ok(readFile('Clint-Murchison-Sr').intro().startsWith('Clinton Williams "Clint" Murchison Sr. (April 11, 1895'), 'cached page intro keeps Sr.')
  t.ok(readFile('Harry-McPherson').intro().startsWith('Harry Cummings McPherson, Jr. (August 22, 1929'), 'cached page intro keeps Jr.')
  t.end()
})
