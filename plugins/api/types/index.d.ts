import type { Plugin, Template } from 'wtf_wikipedia'

/** options for the image download + metadata methods */
type ImageFetchOptions = {
  /** a thumbnail width - rounded up to the next size the wikimedia servers render */
  width?: number
  /** suppress console warnings on failed requests */
  silent?: boolean
  userAgent?: string
  [key: string]: unknown
}

/** one imageinfo result */
type ImageMetadata = {
  /** the normalized file title, like 'File:Foo bar.jpg' */
  file: string
  /** direct url of the original file, on upload.wikimedia.org */
  url: string
  /** direct url of a thumbnail - only when a width was asked for */
  thumbnail: string | null
  /** the file's description page */
  descriptionUrl: string
  width: number
  height: number
  /** bytes */
  size: number
  mime: string
  license: string
  artist: string
  credit: string
  attributionRequired: string
}

declare module 'wtf_wikipedia' {
  interface Document {
    /** other pages that redirect to this one */
    getRedirects(): Promise<Record<string, unknown>[]>
    /** pages that link to this one */
    getIncoming(): Promise<Record<string, unknown>[]>
    /** daily page-view counts for this page */
    getPageViews(): Promise<Record<string, unknown>[]>
    /** a good, representative image for this page */
    mainImage(): Image | null
    /** the rendered html for this page, from the wikimedia parse API */
    getHtml(): Promise<string | null>
    /** the raw wikitext for this page, from the wikimedia parse API */
    getWikiscript(): Promise<string | null>
    /** the page as plaintext, from the wikimedia TextExtracts API */
    getExtract(options?: { sections?: 'wiki' | 'plain' | 'raw'; [key: string]: unknown }): Promise<string | null>
    /** bare, unknown templates in body sections, like {{2025–26 Bundesliga table}} - content that lives on the template page */
    transclusions(): Template[]
    /** does this page import content it does not contain? */
    hasTransclusions(): boolean
    /** render those templates server-side, splice them in, and re-parse. Returns a new Document - this one is unchanged */
    expandTransclusions(options?: { silent?: boolean; userAgent?: string; [key: string]: unknown }): Promise<Document>
  }
  interface Image {
    /** the direct url of the file, from the imageinfo api - on commons, or the wiki's own repo. null when not found */
    commonsURL(options?: ImageFetchOptions): Promise<string | null>
    /** HEAD-request the direct file urls, to check the image resolves. null when a request failed */
    exists(options?: ImageFetchOptions): Promise<boolean | null>
    /** the license + attribution fields of getMetadata(). null when not found */
    license(options?: ImageFetchOptions): Promise<{
      license: string
      artist: string
      credit: string
      attributionRequired: string
    } | null>
    /** download the image as a Blob - from commons, else the wiki's own file repo. null when not found */
    getFile(options?: ImageFetchOptions): Promise<Blob | null>
    /** size, mime, direct url, license and attribution, from the imageinfo api. null when not found */
    getMetadata(options?: ImageFetchOptions): Promise<ImageMetadata | null>
  }
  interface ImageCollectionMethods {
    /** download every image, a few at a time, in input order - null where one is missing */
    getFiles(options?: ImageFetchOptions & { concurrency?: number }): Promise<Array<Blob | null>>
    /** imageinfo for every image, 50 per request, in input order - null where one is missing */
    getMetadata(options?: ImageFetchOptions): Promise<Array<ImageMetadata | null>>
  }
  interface Wtf {
    getRandomPage(options?: object): Promise<Document | null>
    getRandomCategory(options?: object): Promise<string | null>
    getTemplatePages(template: string, options?: object): Promise<Record<string, unknown>[]>
    getCategoryPages(category: string, options?: object): Promise<Record<string, unknown>[]>
    fetchList(list: string[] | number[], options?: object): Promise<Document[]>
    getIncoming(title: string, options?: object): Promise<Record<string, unknown>[]>
    getRedirects(title: string, options?: object): Promise<Record<string, unknown>[]>
    /** the rendered html for a page, from the wikimedia parse API */
    getHtml(title: string, options?: object): Promise<string | null>
    /** the raw wikitext for a page, from the wikimedia parse API */
    getWikiscript(title: string, options?: object): Promise<string | null>
    /** a page as plaintext, from the wikimedia TextExtracts API */
    getExtract(title: string, options?: { sections?: 'wiki' | 'plain' | 'raw'; [key: string]: unknown }): Promise<string | null>
    /** alias of getRandomPage */
    random(options?: object): Promise<Document | null>
  }
}

/** adds api-fetching helpers to documents and to wtf itself - pass to wtf.extend() */
declare const apiPlugin: Plugin & { version: string }
export default apiPlugin
export type { ImageFetchOptions, ImageMetadata }
