// Flatten argument blocks to strings for handlers. They get the wikitext, not the text,
// so a [[link]] in an argument survives into the handler's output. Template data is
// reduced to plain text afterwards, at the parse boundary.
const simplifyArguments = (args) => {
  const result: Record<string, any> = {}
  const keys = Object.keys(args)
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i]
    if (key === 'template') {
      result[key] = args[key]
    } else if (key === 'list') {
      result[key] = args[key].map((block) => block.wiki)
    } else {
      result[key] = args[key].wiki
    }
  }
  return result
}

export default simplifyArguments
