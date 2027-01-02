import wtf, { type Link } from '../../types/index.js'
import wtfCjs = require('../../types/index.cjs')

const links = wtf('[[Paris]] [[fr:Paris]] [https://example.com site]').links()
export const internal: Link[] = links.internal()
export const external: Link[] = links.external()
export const interwiki: Link[] = links.interwiki()
export const fromCjs: Link[] = wtfCjs('[[fr:Paris]]').section().links().interwiki()

// @ts-expect-error the filters return ordinary arrays, without the collection methods.
links.interwiki().json()
