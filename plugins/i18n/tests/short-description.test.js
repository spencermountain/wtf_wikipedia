import test from 'tape'
import wtf from './_lib.js'

test('localized short description templates', (t) => {
  t.equal(wtf('{{짧은 설명|영국의 록 밴드}}').description, '영국의 록 밴드', 'korean')
  t.equal(wtf('{{Descrição curta|Banda de rock}}').description, 'Banda de rock', 'portuguese')
  t.equal(wtf('{{Mô tả ngắn|Ban nhạc rock}}').description, 'Ban nhạc rock', 'vietnamese')
  t.equal(wtf('{{Кратко описание|Рок група}}').description, 'Рок група', 'bulgarian')
  t.equal(wtf('{{Lyhyt kuvaus|Rockyhtye}}').description, 'Rockyhtye', 'finnish')
  t.equal(wtf('{{Kısa açıklama|Rock grubu}}').description, 'Rock grubu', 'turkish')
  t.equal(wtf('{{짧은 설명|영국의 록 밴드}}').json('xs').description, '영국의 록 밴드', 'in json')
  t.equal(wtf('{{짧은 설명|none}}').description, null, 'none')
  t.end()
})
