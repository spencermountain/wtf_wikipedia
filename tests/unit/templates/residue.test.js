import test from 'tape'
import wtf from '../../lib/index.js'

// a template that renders as nothing takes its glue punctuation with it
// (each fixture is cut down from a live lead sentence)
test('pronunciation residue: english', (t) => {
  const cases = [
    [
      `'''Søren Aabye Kierkegaard''' ({{IPAc-en|ˈ|s|ɒr|ə|n}} {{respell|SORR|ən}}, {{IPAc-en|USalso|-|ɡ|ɔːr}} {{respell|-|gor}}; {{IPA|da|ˈsɶːɐn|lang|DA-Søren Kierkegaard.ogg}};{{sfn|Brink|1991}} 5 May 1813 – 11 November 1855<ref>x</ref>) was a Danish philosopher.`,
      'Søren Aabye Kierkegaard (5 May 1813 – 11 November 1855) was a Danish philosopher.',
    ],
    [
      `'''Yoga''' (UK: {{IPAc-en|ˈ|j|ə|ʊ|g|ə}}, US: {{IPAc-en|ˈ|j|oʊ|g|ə}};{{sfn|OED|0000}} {{langx|sa|योग}} 'yoga' {{IPA|sa|joːɡɐ||audio=Yoga pronunciation.ogg}}; {{literally|yoke|union}}) is a group of practices.`,
      `Yoga (Sanskrit: योग 'yoga'; lit. 'yoke' or 'union') is a group of practices.`,
    ],
    [
      `The '''llama''' ({{IPAc-en|ˈ|l|ɑː|m|ə}}; {{IPA|es|ˈʎama}} or {{IPA|es|ˈʝama|}}; '''''Lama glama''''') is a camelid.`,
      'The llama (Lama glama) is a camelid.',
    ],
    [`'''Baklava''' ({{IPAc-en|b|ɑː|audio=GT Baklava.ogg}},<ref>a</ref> or {{IPA-cen|b|ə}}<ref>b</ref>) is a pastry.`, 'Baklava is a pastry.'],
    [
      `'''Huawei''' (sometimes stylized as '''HUAWEI'''; {{IPAc-en|'|hw|ɑː}} {{respell|HWAH|way}}; {{lang-zh|c=华为|p={{Audio|Huawei pronunciation.ogg|Huáwéi|help=no}}}}) is a company.`,
      'Huawei (sometimes stylized as HUAWEI; Chinese: 华为; pinyin: Huáwéi) is a company.',
    ],
    [
      `'''Laozi''' ([[Laozi#Name|variously spelled]]; {{IPAc-en|ˌ|l|au}}, {{respell|low|TSUH}}; {{lang-zh|c=老子|p=Lǎozǐ}}) was a philosopher.`,
      'Laozi (variously spelled; Chinese: 老子; pinyin: Lǎozǐ) was a philosopher.',
    ],
    [
      `'''Ganesha''', or '''Ganesh''' ({{langx|sa|गणेश}}, {{IAST3|Gaṇeśa}}, {{IPA|sa|ɡɐˈɳeːɕɐ|IPA}}), also known as '''Ganapati''', is a deity.`,
      'Ganesha, or Ganesh (Sanskrit: गणेश), also known as Ganapati, is a deity.',
    ],
    [
      `'''LaTeX''' ({{IPAc-en|ˈ|l|ɑː}} {{Respell|LAH|tekh}} or {{IPAc-en|ˈ|l|e:}} {{Respell|LAY|tekh}}, to rhyme with "blech"<ref>x</ref>) is a software system.`,
      'LaTeX (to rhyme with "blech") is a software system.',
    ],
    [
      `'''Quinoa''' ('''''Chenopodium quinoa'''''; {{IPAc-en|ˈ|k|iː}},<ref>a</ref><ref>b</ref> from [[Quechua]] ''{{lang|qu|kinwa}}'')<ref>c</ref> is a plant.`,
      'Quinoa (Chenopodium quinoa, from Quechua kinwa) is a plant.',
    ],
    [
      `'''Dhaka''' ({{IPAc-en|ˈ|d|ɑː|k|ə}} {{respell|DAH|kə}} or {{IPAc-en|ˈ|d|æ|k|ə}} {{respell|DAK|ə}}; {{langx|bn|ঢাকা|Ḍhākā}}, {{IPA|bn|ˈɖʱaka|pron|x.wav}}), formerly '''Dacca''', is the capital.`,
      'Dhaka (Bengali: ঢাকা, romanized: Ḍhākā), formerly Dacca, is the capital.',
    ],
    [`'''Tzatziki''' ({{IPAc-en|z|a:|d}}; {{langx|el|τζατζίκι}} {{IPA|el|d͡zaˈd͡zici||x.wav}}), also known as '''''cacık''''', is a dip.`, 'Tzatziki (Greek: τζατζίκι), also known as cacık, is a dip.'],
    [`'''Moussaka''' ({{IPAc-en|m|uː}}, {{IPAc-en|UKalso|ˌ|m}}, {{IPAc-en|USalso|ˌ|m}}; {{small|see [[#Names|below]]}}) is a dish.`, 'Moussaka (see below) is a dish.'],
    [`'''Tokyo''',{{efn|note}} officially the capital, is a city.`, 'Tokyo, officially the capital, is a city.'],
    [`{{Nihongo|'''Hayao Miyazaki'''|宮崎 駿|Miyazaki Hayao|{{IPA|ja|mijaꜜzaki hajao|}}; born January 5, 1941}} is an animator.`, 'Hayao Miyazaki (宮崎 駿, Miyazaki Hayao, born January 5, 1941) is an animator.'],
    [`'''Björk Guðmundsdóttir''' ({{IPAc-en|b|j|ɜːr|k}}, {{respell|BYURK}}, {{IPA|is|pjœr̥k|lang|Is-Björk.ogg}}; born 21 November 1965) is a singer.`, 'Björk Guðmundsdóttir (born 21 November 1965) is a singer.'],
  ]
  cases.forEach(([wiki, want]) => {
    t.equal(wtf(wiki).text(), want, want)
  })
  t.end()
})

test('pronunciation residue: other languages', (t) => {
  const cases = [
    [`'''Paris''' (deutsch: {{IPA|paˈʁiːs|Tondatei=De-Paris.ogg}}; französisch: {{IPA|paʁi|Tondatei=x.ogg}}) ist die Hauptstadt.`, 'Paris ist die Hauptstadt.'],
    [`'''Lionel Messi''' [{{IPA|ljoˈnel anˈdɾes ˈmesi}}] (* [[24. Juni]] [[1987]] in Rosario) ist ein Fußballspieler.`, 'Lionel Messi (* 24. Juni 1987 in Rosario) ist ein Fußballspieler.'],
    [`'''Zúrich''' ({{Lang-de|Zürich}}, {{IPA2|ˈtsyːʁɪç}}; {{Lang-fr|Zurich}}, {{IPA2|zyʁik}}) es la mayor ciudad.`, 'Zúrich (German: Zürich; French: Zurich) es la mayor ciudad.'],
    [`'''Napoleon''' (fr. '''Napoléon Bonaparte''', {{IPA-fr|napɔleɔ̃|lang|}}), född som '''Napoleone''', ({{IPA-it|napoleˈoːne|lang|}}), men tog namnet.`, 'Napoleon (fr. Napoléon Bonaparte), född som Napoleone, men tog namnet.'],
    [`'''Москва́''' ([[МФА]]: {{IPA|m|ɐ}} {{audio|Москва.ogg}}) — столица России.`, 'Москва́ — столица России.'],
    [`'''巴黎'''（{{langx|fr|Paris}}，{{IPA|fr|paʁi|pron|Paris1.ogg}}）是[[法國]]的首都。`, '巴黎（French: Paris）是法國的首都。'],
    [`'''アリストテレス'''（アリストテレース、{{IPA|a}}、{{IPA|b}}、{{IPA|c}}、前384年 - 前322年<ref>x</ref>）は、哲学者である。`, 'アリストテレス（アリストテレース、前384年 - 前322年）は、哲学者である。'],
    [`'''习近平'''（{{IPA|x}}），中國政治人物。`, '习近平，中國政治人物。'],
    [`'''아인슈타인'''({{IPA|a}}, {{IPA|b}}; {{IPA-en|c}};<ref>x</ref> 1879년 3월 14일~1955년 4월 18일)은 물리학자이다.`, '아인슈타인(1879년 3월 14일~1955년 4월 18일)은 물리학자이다.'],
  ]
  cases.forEach(([wiki, want]) => {
    t.equal(wtf(wiki).text(), want, want)
  })
  t.end()
})

test('audio template renders its text', (t) => {
  t.equal(wtf(`{{Audio|en-us-Alabama.ogg|pronunciation of "Alabama"|help=no}}`).text(), 'pronunciation of "Alabama"', 'text is kept')
  t.equal(wtf(`'''Москва́''' ([[МФА]]: {{IPA|m|ɐ}} {{audio|Москва.ogg|произношение}}) — столица.`).text(), 'Москва́ (МФА: произношение) — столица.', 'text keeps its label')
  t.equal(wtf(`{{Audio|Huawei pronunciation.ogg}}`).text(), '', 'no text, nothing rendered')
  const tmpl = wtf(`{{Audio|en-us-Alabama.ogg|pronunciation of "Alabama"|help=no}}`).templates()[0].json()
  t.equal(tmpl.data.file.text, 'en-us-Alabama.ogg', 'file is kept as data')
  t.equal(tmpl.template, 'Audio', 'still a template')
  t.end()
})

test('residue trimming leaves ordinary punctuation alone', (t) => {
  const cases = [
    [`His name{{efn|note}}, however, was common.`, 'His name, however, was common.'],
    [`It rained.{{sfn|Smith|2001}} Then it stopped.`, 'It rained. Then it stopped.'],
    [`Born in Paris, {{circa|1900}}, in France.`, 'Born in Paris, c. 1900, in France.'],
    [`one{{sfn|a}}\n\ntwo`, 'one\n\ntwo'],
    [`{{hatnote|see also}}\n'''Title''' is a thing.`, 'Title is a thing.'],
    [`a (b, c) d`, 'a (b, c) d'],
    [`'''Aristote''' (attique : {{langue|el|Ἀριστοτέλης}}, ''{{langue|el-Latn|Aristotélēs}}''), né en 384.`, 'Aristote, né en 384.'],
  ]
  cases.forEach(([wiki, want]) => {
    t.equal(wtf(wiki).text(), want, want)
  })
  t.end()
})
