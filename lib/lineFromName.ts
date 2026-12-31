import { COMMON_CLASSIFICATIONS } from '../data/commonClassifications'

const LINES = new Set(COMMON_CLASSIFICATIONS.flat())
const MAX_WORDS = 3

// "figma Frieren DX Edition" is a figma. Returns the words as the name has them, or nothing.
export default function lineFromName (name: string) {
  const words = name.trim().split(/\s+/)

  for (let size = MAX_WORDS; size > 0; size--) {
    for (let start = 0; start + size <= words.length; start++) {
      const text = words.slice(start, start + size).join(' ')

      if (LINES.has(text.toLowerCase().replaceAll(/[^\w\p{L}\u3099\u309A]/gu, ''))) return text
    }
  }
}
