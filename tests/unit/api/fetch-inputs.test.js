import test from 'tape'
import wtf from '../../lib/index.js'
import mockFetch from '../../lib/mockFetch.js'

const tests = [
  {
    test: 'https://en.wikipedia.org/wiki/Ainmanes',
    domain: 'en.wikipedia.org',
    title: 'Ainmanes'
  },
  {
    test: 'https://nl.wikivoyage.org/wiki/Wandelroute_E9',
    domain: 'nl.wikivoyage.org',
    title: 'Wandelroute_E9'
  },
  {
    test: 'https://dota2.gamepedia.com/Abaddon',
    domain: 'dota2.gamepedia.com',
    title: 'Abaddon'
  },
  {
    test: 'https://bulbapedia.bulbagarden.net/wiki/Aegislash_(Pok%C3%A9mon)',
    domain: 'bulbapedia.bulbagarden.net',
    title: 'Aegislash_(Pokémon)'
  }
]

tests.forEach((testCase) => {
  test('fetch accepts page URLs: ' + testCase.title, async (t) => {
    await mockFetch({ query: { pages: {} } }, async (requests) => {
      await wtf.fetch(testCase.test)
      const url = new URL(requests[0].url)
      t.equal(url.hostname, testCase.domain, 'API hostname')
      t.equal(url.searchParams.get('titles'), testCase.title, 'page title parameter')
    })
    t.end()
  })
})

test('fetch accepts an array of page URLs', async (t) => {
  await mockFetch({ query: { pages: {} } }, async (requests) => {
    await wtf.fetch(['https://nl.wikivoyage.org/wiki/Wandelroute_E9', 'https://nl.wikivoyage.org/wiki/Amsterdam'])
    const url = new URL(requests[0].url)
    t.equal(url.hostname, 'nl.wikivoyage.org', 'API hostname')
    t.equal(url.searchParams.get('titles'), 'Wandelroute_E9|Amsterdam', 'page title parameter')
  })
  t.end()
})

test('fetch accepts page titles mixed with page URLs', async (t) => {
  await mockFetch({ query: { pages: {} } }, async (requests) => {
    await wtf.fetch(['Richard P. Feynman', 'https://en.wikipedia.org/wiki/Cosmology', 'Thor Heyerdahl'])
    const url = new URL(requests[0].url)
    t.equal(url.hostname, 'en.wikipedia.org', 'API hostname')
    t.equal(url.searchParams.get('titles'), 'Richard_P._Feynman|Cosmology|Thor_Heyerdahl', 'page title parameter')
  })
  t.end()
})

test('fetch rejects page URLs from different wikis', async (t) => {
  await mockFetch({ query: { pages: {} } }, async (requests) => {
    const urls = ['https://en.wikipedia.org/wiki/Cosmology', 'https://fr.wikipedia.org/wiki/Cosmologie']
    await wtf.fetch(urls).then(
      () => t.fail('should reject'),
      (e) => t.match(e.message, /different wikis/, 'rejects')
    )
    t.equal(requests.length, 0, 'no request is made')
  })
  t.end()
})
