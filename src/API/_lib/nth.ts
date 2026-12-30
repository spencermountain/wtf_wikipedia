// a number clue picks the nth item, as a one-element array, or [] when missing. any other clue keeps the list
const nth = <T>(arr: T[], clue: unknown): T[] => {
  if (typeof clue !== 'number') {
    return arr
  }
  if (arr[clue] === undefined) {
    return []
  }
  return [arr[clue]]
}
export default nth
