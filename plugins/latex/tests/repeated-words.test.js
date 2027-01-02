import test from 'tape'
import wtf from './_lib.js'

test('latex: each link stands on its own words', (t) => {
  const arr = [
    ['[[Page 1]], [[Page 1]]', '\\href{./Page_1}{Page 1}, \\href{./Page_1}{Page 1}'],
    [
      'Just click on here: [[Page 1|here]] or [[Page 2|here]]',
      'Just click on here: \\href{./Page_1}{here} or \\href{./Page_2}{here}',
    ],
    ['where is [[A|here]] and [[B|here]]', 'where is \\href{./A}{here} and \\href{./B}{here}'],
    ['the cat, [[cat]]s, a [[cat]]', 'the cat, \\href{./Cat}{cats}, a \\href{./Cat}{cat}'],
    ['caf&eacute; [[E]] or [[F|e]]', 'caf&eacute; \\href{./E}{E} or \\href{./F}{e}'],
    ['AT&T; [[T]] and T', 'AT&T; \\href{./T}{T} and T'],
    ['1914&ndash;18 or [[A|1914&ndash;18]]', '1914–18 or \\href{./A}{1914–18}'],
    ['6&#8211;3 or 6&#x2013;3 or [[A|6–3]]', '6–3 or 6–3 or \\href{./A}{6–3}'],
    ['co&shy;op or [[A|co&shy;op]]', 'coop or \\href{./A}{coop}'],
    ['Toronto [[fr:Toronto]] is', 'Toronto is'],
    ['[[Barry (2016 film)]], a film', '\\href{./Barry_(2016_film)}{Barry (2016 film)}, a film'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).sentences()[0].latex(), want, str)
  })
  t.end()
})

test('latex: bold and italic stand on their own words', (t) => {
  const arr = [
    ["same '''same''' same ''same''", 'same \\textbf{same} same \\textit{same}'],
    ["''Kid A Mnesia'' and ''Kid A''", '\\textit{Kid A Mnesia} and \\textit{Kid A}'],
    ["a [[a]] '''a'''", 'a \\href{./A}{a} \\textbf{a}'],
    ["'''[[A|here]]''' here", '\\href{./A}{\\textbf{here}} here'],
    ["'''bold [[A|here]] text''' [[B|here]]", '\\textbf{bold \\href{./A}{here} text} \\href{./B}{here}'],
    ["'''Clint Sr.''' (1895)", '\\textbf{Clint Sr.} (1895)'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).sentences()[0].latex(), want, str)
  })
  t.end()
})

test('latex: repeated words in tables and infoboxes', (t) => {
  const str = 'where here [[A|here]] or [[B|here]]'
  const want = 'where here \\href{./A}{here} or \\href{./B}{here}'
  t.ok(wtf(`{|\n! x\n|-\n| ${str}\n|}`).latex().includes(want), 'table cell')
  t.ok(wtf(`{{Infobox person\n| known_for = ${str}\n}}`).infoboxes()[0].latex().includes(want), 'infobox value')
  t.end()
})

test('latex: styling in a table cell is not counted', (t) => {
  const arr = [
    ['data-sort-value="2001" | [[2001 in film|2001]] and 2001', '\\href{./2001_in_film}{2001} and 2001'],
    ['style="color:red" [[A|red]] red', '\\href{./A}{red} red'],
    [`data-sort-value="2" |  2 of '''2''' or ''2''`, '2 of \\textbf{2} or \\textit{2}'],
  ]
  arr.forEach(([str, want]) => {
    t.ok(wtf(`{|\n! x\n|-\n| ${str}\n|}`).latex().includes(`     ${want}  \\\\ `), str)
  })
  t.end()
})

test('latex: blocks without wikitext', (t) => {
  let Block
  wtf.extend((models) => {
    Block = models.Block
  })
  const arr = [
    ['see [[A|here]] or [[B|there]]', 'see \\href{./A}{here} or \\href{./B}{there}'],
    ['there is [[A|here]] and [[B|here]]', 'there is \\href{./A}{here} and \\href{./B}{here}'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(new Block(wtf(str).sentences()[0].json()).latex(), want, str)
  })
  t.end()
})
