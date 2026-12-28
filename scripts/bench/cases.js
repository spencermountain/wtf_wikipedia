import wtf from '../../src/index.ts'
import { readPage } from '../../tests/_examples/index.js'

// Keep these inputs fixed so scores stay comparable between runs.
// Each snippet exercises one parser hot-path; Toronto is a real mid-sized page.

const prose = `
'''[[Greater Boston|Boston]]''' is the [[List of capitals in the United States|capital]] of [[Massachusetts]].<ref>{{cite web |url=https://example.org/boston |title=Boston |access-date=2024-01-02}}</ref>
Its [[Fenway Park|baseball field]] has a {{convert|37|ft|m|adj=on}} wall, built in {{start date and age|1912|04|20}}.<ref name="fenway">{{cite book |last=Smith |first=Jane |title=Fenway |year=2001 |publisher=Press}}</ref>
The city had a population of {{formatnum:675647}} in 2020,{{sfn|Jones|2021|p=4}} making it the {{ordinal|24}} largest in the [[United States|US]].<ref name="fenway" />
''Boston'' is known for the [[Boston Marathon]], {{lang|fr|la ville}}, and {{nowrap|[[Harvard University|Harvard]]}}.
`

const infobox = `
{{Infobox settlement
| name = Boston
| official_name = City of Boston
| image_skyline = Boston skyline.jpg
| image_caption = Downtown from the harbor
| coordinates = {{coord|42|21|29|N|71|03|49|W|region:US-MA|display=inline,title}}
| subdivision_type = Country
| subdivision_name = United States
| subdivision_type1 = [[U.S. state|State]]
| subdivision_name1 = [[Massachusetts]]
| established_title = Settled
| established_date = {{start date|1630|09|07}}
| leader_title = Mayor
| leader_name = [[Michelle Wu]]
| area_total_km2 = 232.14
| elevation_m = 43
| population_total = 675647
| population_as_of = 2020
| timezone = [[Eastern Time Zone|EST]]
| utc_offset = −5
| website = {{URL|boston.gov}}
}}
Boston is a city.
`

const table = `
{| class="wikitable sortable"
|+ Largest cities
! Rank !! City !! State !! Population !! Area (km²)
|-
| 1 || [[New York City]] || [[New York (state)|New York]] || {{formatnum:8804190}} || 778.2
|-
| 2 || [[Los Angeles]] || [[California]] || 3,898,747 || 1,213.9
|-
| 3 || [[Chicago]] || [[Illinois]] || 2,746,388 || 589.7
|-
| 4 || [[Houston]] || [[Texas]] || 2,304,580 || 1,651.1
|-
| 5 || [[Phoenix, Arizona|Phoenix]] || [[Arizona]] || 1,608,139 || 1,340.6
|-
| 6 || [[Philadelphia]] || [[Pennsylvania]] || 1,603,797 || 347.6
|-
| 7 || [[San Antonio]] || [[Texas]] || 1,434,625 || 1,194.0
|-
| 8 || [[San Diego]] || [[California]] || 1,386,932 || 842.3
|}
`

const list = `
== Notable people ==
* [[Benjamin Franklin]] – printer and diplomat
* [[Edgar Allan Poe]], writer<ref>{{cite news |title=Poe |newspaper=The Globe |date=1849}}</ref>
** born on [[Carver Street]]
** moved to [[Baltimore]]
* [[Leonard Nimoy]] – actor
# First item
# Second item with a {{convert|5|mi|km}} run
# Third item
; Term : Definition of the term
; Other : Another definition
`

const sections = `
Intro paragraph about the topic.
== History ==
The early years.<ref>{{cite web |url=https://example.org/a |title=A}}</ref>
=== Founding ===
It was founded in 1630.
=== Growth ===
It grew quickly.
== Geography ==
It sits on a harbor.
=== Climate ===
{{Weather box|location=Boston|metric first=Y|single line=Y}}
== Economy ==
Finance and education.
== See also ==
* [[List of cities]]
== References ==
{{reflist}}
`

const toronto = readPage('Toronto')
const torontoDoc = wtf(toronto)

const cases = [
  { name: 'prose', run: () => wtf(prose).text().length },
  { name: 'infobox', run: () => Object.keys(wtf(infobox).infobox().json().data).length },
  { name: 'table', run: () => wtf(table).tables()[0].json().rows.length },
  { name: 'lists', run: () => wtf(list).lists().length + wtf(list).references().length },
  { name: 'sections', run: () => wtf(sections).sections().length },
  { name: 'page parse', run: () => wtf(toronto).sections().length },
  { name: 'page text', run: () => torontoDoc.text().length },
  { name: 'page json', run: () => torontoDoc.json().sections.length },
]

export default cases
