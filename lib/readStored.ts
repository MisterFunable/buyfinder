// A list of texts from the browser's storage. A damaged value counts as empty instead of breaking the page.
export default function readStoredList (key: string): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')

    return Array.isArray(value) ? value.filter(item => typeof item === 'string') : []
  } catch {
    return []
  }
}
