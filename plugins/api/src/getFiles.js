// run getFile over a list of images with limited concurrency, keeping input order
const getFiles = async function (images, getFile, options = {}) {
  const limit = Math.max(1, options.concurrency || 3)
  const results = new Array(images.length).fill(null)
  let next = 0
  const worker = async () => {
    while (next < images.length) {
      const i = next
      next += 1
      results[i] = await getFile(images[i], options)
    }
  }
  const workers = Array.from({ length: Math.min(limit, images.length) }, worker)
  await Promise.all(workers)
  return results
}
export default getFiles
