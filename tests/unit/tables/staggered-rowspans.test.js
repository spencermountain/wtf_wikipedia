import test from 'tape'
import wtf from '../../lib/index.js'

test('staggered rowspans keep their original columns', (t) => {
  const doc = wtf(`{| class="wikitable"
! Model !! Engine !! Transmission
|-
| Base || rowspan="3" | Flat four || Manual
|-
| rowspan="2" | Sport || Manual
|-
| Automatic
|}`)
  t.deepEqual(doc.tables()[0].rows(), [
    { model: 'Base', engine: 'Flat four', transmission: 'Manual' },
    { model: 'Sport', engine: 'Flat four', transmission: 'Manual' },
    { model: 'Sport', engine: 'Flat four', transmission: 'Automatic' },
  ])
  t.end()
})
