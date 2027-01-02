import test from 'tape'
import wtf from './_lib.js'

const a = (href, text) => `<a class="link" href="${href}">${text}</a>`
const sentence = (str) => wtf(str).sentences()[0].html()

test('html: each link stands on its own words', (t) => {
  const arr = [
    ['[[Page 1]], [[Page 1]]', `${a('./Page_1', 'Page 1')}, ${a('./Page_1', 'Page 1')}`],
    [
      'Just click on here: [[Page 1|here]] or [[Page 2|here]]',
      `Just click on here: ${a('./Page_1', 'here')} or ${a('./Page_2', 'here')}`,
    ],
    ['where is [[A|here]] and [[B|here]]', `where is ${a('./A', 'here')} and ${a('./B', 'here')}`],
    [
      'see [http://a.com here] or [[B|here]] or [http://c.com here]',
      `see ${a('http://a.com', 'here')} or ${a('./B', 'here')} or ${a('http://c.com', 'here')}`,
    ],
    ['the cat, [[cat]]s, a [[cat]]', `the cat, ${a('./Cat', 'cats')}, a ${a('./Cat', 'cat')}`],
    ['the R&amp;B&ndash;[[B]] and [[C|R&B]]', `the R&amp;B–${a('./B', 'B')} and ${a('./C', 'R&amp;B')}`],
    ['from A () B () C () AN () [[N]] ()', `from A B C AN ${a('./N', 'N')}`],
    ['caf&eacute; [[E]] or [[F|e]]', `caf&amp;eacute; ${a('./E', 'E')} or ${a('./F', 'e')}`],
    ['AT&T; [[T]] and T', `AT&amp;T; ${a('./T', 'T')} and T`],
    ['1914&ndash;18 or [[A|1914&ndash;18]]', `1914–18 or ${a('./A', '1914–18')}`],
    ['6&#8211;3 or 6&#x2013;3 or [[A|6–3]]', `6–3 or 6–3 or ${a('./A', '6–3')}`],
    ['co&shy;op or [[A|co&shy;op]]', `coop or ${a('./A', 'coop')}`],
    ['a | b [[a]] and [[b]]', `a | b ${a('./A', 'a')} and ${a('./B', 'b')}`],
    ['[[A|an]][[B|an]]a', `${a('./A', 'an')}${a('./B', 'ana')}`],
    ['Toronto [[fr:Toronto]] is', 'Toronto is'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(sentence(str), `<span class="sentence">${want}</span>`, str)
  })
  t.end()
})

test('html: bold and italic stand on their own words', (t) => {
  const arr = [
    ["same '''same''' same ''same''", 'same <b>same</b> same <i>same</i>'],
    ["'''one''' and '''one'''", '<b>one</b> and <b>one</b>'],
    ["''Kid A Mnesia'' and ''Kid A''", '<i>Kid A Mnesia</i> and <i>Kid A</i>'],
    ["''outer '''inner''' end''", '<i>outer <b>inner</b> end</i>'],
    ["a [[a]] '''a'''", `a ${a('./A', 'a')} <b>a</b>`],
    [
      "''[[In Rainbows – Basement]]'', on ''[[Basement]]'' from ''In Rainbows''",
      `<i>${a('./In_Rainbows_%E2%80%93_Basement', 'In Rainbows – Basement')}</i>, on <i>${a('./Basement', 'Basement')}</i> from <i>In Rainbows</i>`,
    ],
  ]
  arr.forEach(([str, want]) => {
    t.equal(sentence(str), `<span class="sentence">${want}</span>`, str)
  })
  t.end()
})

test('html: repeated words in tables, infoboxes and lists', (t) => {
  const str = 'where here [[A|here]] or [[B|here]]'
  const want = `<span class="sentence">where here ${a('./A', 'here')} or ${a('./B', 'here')}</span>`
  t.ok(wtf(`{|\n! x\n|-\n| ${str}\n|}`).html().includes(`<td>${want}</td>`), 'table cell')
  t.ok(wtf(`{{Infobox person\n| known_for = ${str}\n}}`).html().includes(`<td>${want}</td>`), 'infobox value')
  t.ok(wtf(`* ${str}`).html().includes(`<li>${want}</li>`), 'list item')
  t.end()
})

test('html: styling in a table cell is not counted', (t) => {
  const arr = [
    ['data-sort-value="2001" | [[2001 in film|2001]] and 2001', `${a('./2001_in_film', '2001')} and 2001`],
    ['style="color:red" [[A|red]] red', `${a('./A', 'red')} red`],
    [`align="center" | '''2''' of 2`, '<b>2</b> of 2'],
    [`data-sort-value="2" |  2 of '''2''' or ''2''`, '2 of <b>2</b> or <i>2</i>'],
  ]
  arr.forEach(([str, want]) => {
    const html = wtf(`{|\n! x\n|-\n| ${str}\n|}`).html()
    t.ok(html.includes(`<td><span class="sentence">${want}</span></td>`), str)
  })
  t.end()
})

test('html: blocks without wikitext', (t) => {
  let Block
  wtf.extend((models) => {
    Block = models.Block
  })
  const arr = [
    ['see [[A|here]] or [[B|there]]', `see ${a('./A', 'here')} or ${a('./B', 'there')}`],
    ['there is [[A|here]] and [[B|here]]', `there is ${a('./A', 'here')} and ${a('./B', 'here')}`],
  ]
  arr.forEach(([str, want]) => {
    const block = new Block(wtf(str).sentences()[0].json())
    t.equal(block.html(), `<span class="sentence">${want}</span>`, str)
  })
  t.end()
})
