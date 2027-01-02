import test from 'tape'
import wtf from './_lib.js'

test('markdown: each link stands on its own words', (t) => {
  const arr = [
    ['[[Page 1]], [[Page 1]]', '[Page 1](./Page_1), [Page 1](./Page_1)'],
    [
      'Just click on here: [[Page 1|here]] or [[Page 2|here]]',
      'Just click on here: [here](./Page_1) or [here](./Page_2)',
    ],
    ['where is [[A|here]] and [[B|here]]', 'where is [here](./A) and [here](./B)'],
    ['the cat, [[cat]]s, a [[cat]]', 'the cat, [cats](./Cat), a [cat](./Cat)'],
    ['a_b [[A|a_b]] or [[B|a_b]]', 'a\\_b [a\\_b](./A) or [a\\_b](./B)'],
    ['caf&eacute; [[E]] or [[F|e]]', 'caf&eacute; [E](./E) or [e](./F)'],
    ['AT&T; [[T]] and T', 'AT&T; [T](./T) and T'],
    ['1914&ndash;18 or [[A|1914&ndash;18]]', '1914–18 or [1914–18](./A)'],
    ['6&#8211;3 or 6&#x2013;3 or [[A|6–3]]', '6–3 or 6–3 or [6–3](./A)'],
    ['co&shy;op or [[A|co&shy;op]]', 'coop or [coop](./A)'],
    ['Toronto [[fr:Toronto]] is', 'Toronto is'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).markdown(), want, str)
  })
  t.end()
})

test('markdown: bold and italic stand on their own words', (t) => {
  const arr = [
    ["same '''same''' same ''same''", 'same **same** same *same*'],
    ["''Kid A Mnesia'' and ''Kid A''", '*Kid A Mnesia* and *Kid A*'],
    ["a [[a]] '''a'''", 'a [a](./A) **a**'],
    ["'''bold [[A|here]] text''' [[B|here]]", '**bold [here](./A) text** [here](./B)'],
    ["'''''[[A|a]]''''' a", '[***a***](./A) a'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).markdown(), want, str)
  })
  t.end()
})

test('markdown: repeated words in tables and infoboxes', (t) => {
  const str = 'where here [[A|here]] or [[B|here]]'
  const want = '| where here [here](./A) or [here](./B) '
  t.ok(wtf(`{|\n! x\n|-\n| ${str}\n|}`).markdown().includes(want), 'table cell')
  t.ok(wtf(`{{Infobox person\n| known_for = ${str}\n}}`).markdown().includes(want.slice(2)), 'infobox value')
  t.end()
})

test('markdown: styling in a table cell is not counted', (t) => {
  const arr = [
    ['data-sort-value="2001" | [[2001 in film|2001]] and 2001', '| [2001](./2001_in_film) and 2001 |'],
    ['style="color:red" [[A|red]] red', '| [red](./A) red |'],
    [`data-sort-value="2" |  2 of '''2''' or ''2''`, '| 2 of **2** or *2* |'],
  ]
  arr.forEach(([str, want]) => {
    t.ok(wtf(`{|\n! x\n|-\n| ${str}\n|}`).markdown().includes(want), str)
  })
  t.end()
})

test('markdown: blocks without wikitext', (t) => {
  let Block
  wtf.extend((models) => {
    Block = models.Block
  })
  const arr = [
    ['see [[A|here]] or [[B|there]]', 'see [here](./A) or [there](./B)'],
    ['there is [[A|here]] and [[B|here]]', 'there is [here](./A) and [here](./B)'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(new Block(wtf(str).sentences()[0].json()).markdown(), want, str)
  })
  t.end()
})
