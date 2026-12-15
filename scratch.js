import wtf from './src/index.ts'
import i18n from './plugins/i18n/src/index.js'
wtf.plugin(i18n)

import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
{{Infobox settlement
| spouse = {{marriage|[[Michael Cooper (editor)]]}}
| links = {{ubl|[[Parlophone]]|[[XL Recordings|XL]]}}
}}
`
str = `{{Bio
|Nome = Albert
|Cognome = Einstein
|PreData = pronuncia italiana {{IPA|[ˈalbert ˈainstain]|it}}<ref>{{Dipi|Einstein}}<br />Meno consigliata la pronuncia intenzionale {{IPA|[ˈainʃtain]|it}}.</ref>; tedesca {{IPA|[ˈalbɛɐ̯t ˈaɪnʃtaɪn]|de}}
|Sesso = M
|LuogoNascita = Ulma
|GiornoMeseNascita = 14 marzo
|AnnoNascita = 1879
|LuogoMorte = Princeton
|GiornoMeseMorte = 18 aprile
|AnnoMorte = 1955
|Epoca = 1900
|Attività = fisico
|Nazionalità = tedesco
|NazionalitàNaturalizzato = svizzero
|PostNazionalità = e [[Cittadinanza statunitense|statunitense]]
|Immagine = Albert Einstein Head cleaned.jpg
|Didascalia = Albert Einstein nel 1947
|Didascalia2 = {{Premio|Nobel|fisica|1921|x}}
}}`
const doc = wtf(str)
// console.log(doc.links().json())
console.log(doc.text())

// console.log(doc.infobox().get('spouse').json())
// wtf.fetch('Toronto_Raptors').then((doc) => {
// console.log(doc.infobox().getDate('founded').json())
// console.dir(doc.json('sm'), { depth: 5 })
// })
