import test from 'tape'
import wtf from '../../lib/index.js'

// [wikitext, text, linked page - or null for no link]
const check = (t, cases) => {
  cases.forEach(([input, text, page]) => {
    const doc = wtf(input)
    t.equal(doc.text(), text, input + ' text')
    const links = doc.links().map((l) => l.page())
    t.deepEqual(links, page === null ? [] : [page], input + ' link')
  })
}

test('ship keeps the prefix and the id', (t) => {
  check(t, [
    ['{{ship|HMS|Dreadnought|1906}}', 'HMS Dreadnought (1906)', 'HMS Dreadnought (1906)'],
    ['{{ship||Okmulgee|YTB-765}}', 'Okmulgee (YTB-765)', 'Okmulgee (YTB-765)'],
    ['{{ship|Japanese battleship|Yamato}}', 'Japanese battleship Yamato', 'Japanese battleship Yamato'],
    ['{{ship|German submarine|U-47|1938}}', 'German submarine U-47 (1938)', 'German submarine U-47 (1938)'],
    ['{{ship|ARA|General Belgrano}}', 'ARA General Belgrano', 'ARA General Belgrano'],
  ])
  t.end()
})

test('ship format option', (t) => {
  check(t, [
    ['{{ship|HMCS|Kootenay|H75|1}}', 'H75', 'HMCS Kootenay (H75)'],
    ['{{ship|HMCS|Kootenay|H75|2}}', 'Kootenay', 'HMCS Kootenay (H75)'],
    ['{{ship|HMCS|Kootenay|H75|3}}', 'Kootenay (H75)', 'HMCS Kootenay (H75)'],
    ['{{ship|HMCS|Kootenay|H75|5}}', 'HMCS H75', 'HMCS Kootenay (H75)'],
    ['{{ship|HMCS|Kootenay|H75|6}}', 'HMCS Kootenay', 'HMCS Kootenay (H75)'],
    [
      'the launch of the battleship {{ship|German battleship|Tirpitz||2}} on 1 April',
      'the launch of the battleship Tirpitz on 1 April',
      'German battleship Tirpitz',
    ],
    ['{{ship|USS|Nautilus|SSN-571|-6}}', 'USS Nautilus', null],
  ])
  t.end()
})

test('prefix templates follow the format option', (t) => {
  check(t, [
    ['{{HMS|Dreadnought|1906}}', 'HMS Dreadnought (1906)', 'HMS Dreadnought (1906)'],
    [
      'the launch of {{HMS|Dreadnought|1906|6}} in 1906',
      'the launch of HMS Dreadnought in 1906',
      'HMS Dreadnought (1906)',
    ],
    ['{{HMS|London|D16|2}}', 'London', 'HMS London (D16)'],
    ['{{USS|Enterprise|CV-6}}', 'USS Enterprise (CV-6)', 'USS Enterprise (CV-6)'],
    ['{{USS|Enterprise|CV-6|2}}', 'Enterprise', 'USS Enterprise (CV-6)'],
  ])
  t.end()
})
