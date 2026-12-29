import test from 'tape'
import wtf from './_lib.js'

// templates that build the first sentence of a page, or its title and dates, on non-english wikis

test('it: {{Bio}} writes the first sentence', (t) => {
  const str = `{{Bio
|Nome = Albert
|Cognome = Einstein
|PreData = {{IPA|ˈalbɐt ˈʔaɪnʃtaɪn}}
|Sesso = M
|LuogoNascita = Ulma
|GiornoMeseNascita = 14 marzo
|AnnoNascita = 1879
|LuogoMorte = Princeton
|GiornoMeseMorte = 18 aprile
|AnnoMorte = 1955
|Attività = fisico
|Nazionalità = tedesco
|NazionalitàNaturalizzato = statunitense
}}
Nel 1905 pubblicò la teoria della relatività ristretta.`
  const doc = wtf(str, { lang: 'it' })
  t.equal(
    doc.intro(),
    'Albert Einstein (Ulma, 14 marzo 1879 – Princeton, 18 aprile 1955) è stato un fisico tedesco naturalizzato statunitense.',
    'dead male, two nationalities'
  )
  const data = doc.templates().find((tm) => tm.json().template === 'Bio').json().data
  t.equal(data.nome.text, 'Albert', 'keeps nome')
  t.equal(data.annomorte.text, '1955', 'keeps annomorte')
  t.equal(data.attività.text, 'fisico', 'keeps attività')

  const living = `{{Bio|Nome=Samantha|Cognome=Cristoforetti|Sesso=F|LuogoNascita=Milano|GiornoMeseNascita=26 aprile|AnnoNascita=1977|Attività=astronauta|Attività2=aviatrice|Attività3=ingegnera|Nazionalità=italiana}}`
  t.equal(
    wtf(living, { lang: 'it' }).text(),
    "Samantha Cristoforetti (Milano, 26 aprile 1977) è un'astronauta, aviatrice e ingegnera italiana.",
    'living female, three jobs, elided article'
  )
  const writer = `{{Bio|Nome=Italo|Cognome=Calvino|Sesso=M|AnnoNascita=1923|AnnoMorte=1985|Attività=scrittore|Nazionalità=italiano|PostNazionalità=, tra i più importanti del Novecento|Punto=no}}`
  t.equal(
    wtf(writer, { lang: 'it' }).text(),
    'Italo Calvino (1923 – 1985) è stato uno scrittore italiano, tra i più importanti del Novecento',
    "'uno' before s+consonant, years only, no final period"
  )
  const custom = `{{Bio|Nome=Pipino|Cognome=il Breve|Sesso=M|AnnoNascita=714|AnnoMorte=768|FineIncipit=è stato re dei Franchi dal 751 al 768|Categorie=no}}`
  t.equal(wtf(custom, { lang: 'it' }).text(), 'Pipino il Breve (714 – 768) è stato re dei Franchi dal 751 al 768.', 'FineIncipit replaces the rest')
  t.end()
})

test('ja: reading and short lang templates', (t) => {
  const str = `{{読み仮名|'''東京都'''|とうきょうと|{{lang-en-short|links=no|Tokyo Metropolis}}}}は、[[日本]]の[[関東地方]]に位置する[[都道府県|都]]。`
  const doc = wtf(str, { lang: 'ja' })
  t.equal(doc.intro(), '東京都（とうきょうと、Tokyo Metropolis）は、日本の関東地方に位置する都。', 'title, reading and english name')
  t.equal(wtf('{{読み仮名|漢字|かんじ}}', { lang: 'ja' }).text(), '漢字（かんじ）', 'reading only')
  t.equal(wtf('{{読み仮名|漢字|かんじ}}', { lang: 'ja' }).templates()[0].json().data.reading.text, 'かんじ', 'reading as data')
  t.equal(wtf('{{lang-el-short|Ἀθῆναι}}、{{lang-grc-Latn|grc|Athēnai}}', { lang: 'ja' }).text(), 'Ἀθῆναι、Athēnai', 'lang-xx-short and lang-xx-Latn give the text')
  t.end()
})

test('fr: japonais, pronunciation and av jc', (t) => {
  const str = `{{Japonais|'''Tokyo'''|東京|Tōkyō}}{{MSAPI|t|o|k|j|o}} {{prononciation|Tokyo.ogg}} est la capitale du [[Japon]], fondée en 300 {{Av JC}}`
  const doc = wtf(str, { lang: 'fr' })
  t.equal(doc.text(), 'Tokyo (東京, Tōkyō) est la capitale du Japon, fondée en 300 av. J.-C.', 'japonais renders, pronunciations vanish, av jc expands')
  t.equal(doc.templates().find((tm) => tm.json().template === 'MSAPI').json().kind, 'ipa', 'MSAPI is kept as ipa data')
  t.end()
})

test('pt: {{PEPB}} keeps the european form', (t) => {
  const str = `{{PEPB|Moscovo|Moscou}} ({{lang-ru|Москва}}) é a capital da [[Rússia]].`
  t.equal(wtf(str, { lang: 'pt' }).intro(), 'Moscovo (Москва) é a capital da Rússia.', 'first spelling')
  t.equal(wtf('{{PEPB|Moscovo|Moscou}}').text(), '', 'unknown on other wikis')
  t.end()
})

test('zh: {{bd}} birth and death dates', (t) => {
  t.equal(wtf('毛泽东（{{bd|1893年|12月26日|1976年|9月9日|catIdx=M毛}}）', { lang: 'zh' }).text(), '毛泽东（1893年12月26日—1976年9月9日）', 'dead')
  t.equal(wtf('习近平（{{bd|1953年|6月15日}}）', { lang: 'zh' }).text(), '习近平（1953年6月15日—）', 'living')
  const data = wtf('{{bd|1953年|6月15日}}', { lang: 'zh' }).templates()[0].json().data
  t.equal(data.birthYear.text, '1953年', 'birth year as data')
  t.end()
})

test('ko: {{llang}} labels the language', (t) => {
  t.equal(wtf('{{llang|de|Albert Einstein}}', { lang: 'ko' }).text(), '독일어: Albert Einstein', 'german')
  t.equal(wtf('{{llang|ja|東京|Tōkyō}}', { lang: 'ko' }).text(), '일본어: 東京, Tōkyō', 'with transliteration')
  t.equal(wtf('{{llang|xx-foo|hello}}', { lang: 'ko' }).text(), 'hello', 'unknown code gives no label')
  t.end()
})

test('ru: dates and the ← hatnote', (t) => {
  const str = `{{←|Месси}}
'''Владимир Владимирович Путин''' ({{ДатаРождения|7|10|1952}}, [[Ленинград]]) — российский государственный деятель.`
  const doc = wtf(str, { lang: 'ru' })
  t.equal(doc.intro(), 'Владимир Владимирович Путин (7 октября 1952, Ленинград) — российский государственный деятель.', 'hatnote dropped, date rendered')
  t.equal(doc.templates()[0].json().kind, 'redirect', 'the arrow is a redirect hatnote')
  t.equal(wtf('{{ДатаСмерти|||1950}}', { lang: 'ru' }).text(), '1950', 'year only')
  t.equal(wtf('{{ДатаСмерти|6|8|1826|25|7}}', { lang: 'ru' }).text(), '6 августа 1826', 'old style is not rendered')
  t.equal(wtf('{{ДатаСмерти|||-50}}', { lang: 'ru' }).text(), '50 до н. э.', 'bc year')
  t.end()
})
