import type { CrawlFigure } from './types'

// They say nothing about which figure it is, or shops often leave them out
const IGNORED = new Set(['a', 'an', 'and', 'the', 'of', 'in', 'x', 'vol', 'no', 'ver', 'version', 'edition', 'figure', 'figurine', 'statue', 'doll', 'scale', 'anime', 'rerun', 'rerelease', 'reissue', 'exclusive', 'complete'])

const SHORT = 3

const wordsOf = (text = '') => text.normalize('NFD').replaceAll(/[\u0300-\u036f'’]/g, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)

// What a name says beyond the other fields: the "NT" in "figma Hatsune Miku NT". Someone who fills in
// a version has told us already, and what is in parentheses is an extra explanation.
function extraWords (figure: CrawlFigure) {
  if (figure.version || !figure.char) return []

  const known = new Set([figure.char, figure.classification, figure.origin, figure.title, figure.manufacturer, figure.distributor].flatMap(wordsOf))

  return wordsOf(figure.name.replaceAll(/\([^()]*\)|\d+\/\d+/g, ' ')).filter(word => !known.has(word) && !IGNORED.has(word))
}

const yearsIn = (text: string): string[] => text.match(/(?<!\d)20[0-4]\d(?!\d)/g) || []

// "Ayanami Rei" becomes "Rei Ayanami", as some shops write the family name first
export function inNameOrder (title: string, char?: string) {
  const names = char?.trim().split(/\s+/) || []

  if (names.length !== 2) return title

  const [first, last] = names.map(name => name.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&'))

  return title.replace(new RegExp(`(?<![\\p{L}\\p{N}])${last},?\\s+${first}(?![\\p{L}\\p{N}])`, 'iu'), () => names.join(' '))
}

// False for "figma Hatsune Miku 2.0" when the figure is "figma Hatsune Miku NT"
export default function hasNameWords (title: string, figure: CrawlFigure) {
  // Racing Miku gets a new figure every year
  const years = yearsIn(`${figure.name} ${figure.version || ''}`)
  const titleYears = yearsIn(title)

  if (years.length && titleYears.length && !years.some(year => titleYears.includes(year))) return false

  // A title in Japanese writes them another way
  if (/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(title)) return true

  const words = new Set(wordsOf(title))
  const names = wordsOf(figure.char)

  // "2B" is also in "Silent Hill 2 Bubble Head Nurse", once the spaces are gone
  if (names.length === 1 && names[0].length <= SHORT && !words.has(names[0])) return false

  return extraWords(figure).every(word => words.has(word))
}
