import wtf from './src/index.ts'
import i18n from './plugins/i18n/src/index.js'
wtf.plugin(i18n)

import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
hello [[cool|cool times]] {{foo|[[nice]]}}.
more work here.

==tmp==
In 1991, the band regrouped in Oxford, sharing a house on the corner of Magdalen Road and Ridgefield Road.<ref name="Fricke-2012">{{cite magazine |last=Fricke |first=David |author-link=David Fricke |date=26 April 2012 |title=Radiohead reconnect |url=https://www.rollingstone.com/music/news/radiohead-reconnect-20120426 |url-status=live |magazine=[[Rolling Stone]] |archive-url=https://web.archive.org/web/20160317233858/http://www.rollingstone.com/music/news/radiohead-reconnect-20120426 |archive-date=17 March 2016 |access-date=15 March 2016}}</ref> They recorded another demo, which attracted the attention of Chris Hufford, Slowdive's producer and the co-owner of Oxford's Courtyard Studios.<ref name="Doyle-2008">{{Cite journal |last=Doyle |first=Tom |date=April 2008 |title=The complete Radiohead |journal=[[Q (magazine)|Q]] |publisher=[[Bauer Media Group]] |volume=261 |pages=65–69 |issn=0955-4955}}</ref> Hufford and his business partner, Bryce Edge, attended a concert at the Jericho Tavern; impressed, they became On a Friday's managers

==Early life==
Smith was born in [[Paris]].<ref>{{cite web|url=http://a.com|title=Birth}}</ref> He moved to Rome in 1990.{{sfn|Jones|2001|p=3}} Then he grew {{convert|37|ft}} on {{start date|2001|3|4}}.
{{Infobox person
|name = Smith<ref name=n>{{cite book|title=Smith the Book}}</ref>
|coach = Darko {{nowrap|Rajaković}}
}}
* first item<ref>plain note</ref>
* second {{lang|fr|bonjour}}
{|
! a !! b
|-
| cell one<ref>{{cite news|title=News}}</ref> || cell two
|}
[[File:Pic.jpg|thumb|A caption.<ref>{{cite web|title=Cap}}</ref>]]
end
`

const doc = wtf(str)
console.log(doc.sentences(0).templates())
// console.log(doc.section(0).json())
// console.log(doc.infobox().json('lg'))

// console.log(doc.section().sentences(20).json())

// wtf.fetch('Toronto_Raptors').then((doc) => {
//   console.dir(doc.json('md'), { depth: 5 })
// })
