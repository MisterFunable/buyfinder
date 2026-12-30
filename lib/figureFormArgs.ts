import type { Figure } from '../types/Figure'

export const ENGLISH_FIELDS = ['name', 'jan', 'char', 'origin', 'version', 'manufacturer', 'classification', 'image'] as const
export const JAPANESE_FIELDS = ['char', 'origin', 'version', 'classification'] as const

type EnglishField = typeof ENGLISH_FIELDS[number]
type JapaneseField = typeof JAPANESE_FIELDS[number]

export type FormField = EnglishField | `jp.${JapaneseField}`
export type FormValues = Partial<Record<FormField, string>>

// What the add and edit forms send: trimmed, without the empty fields, and with `jp` only when it has something
export default function figureFormArgs (values: FormValues) {
  const filled = <Field extends string>(fields: readonly Field[], prefix = '') => Object.fromEntries(
    fields.flatMap(field => {
      const value = values[`${prefix}${field}` as FormField]?.trim()

      return value ? [[field, value]] : []
    })
  ) as Partial<Record<Field, string>>

  const { name = '', ...figure } = filled(ENGLISH_FIELDS)
  const jp = filled(JAPANESE_FIELDS, 'jp.')

  return { name, ...figure, ...(Object.keys(jp).length ? { jp } : {}) }
}

// The other way around, to edit a figure
export function figureFormValues (figure: Pick<Figure, 'jp' | 'releases' | Exclude<EnglishField, 'jan'>>): FormValues {
  return {
    ...Object.fromEntries(ENGLISH_FIELDS.map(field => [field, field === 'jan' ? figure.releases.find(release => release.jan)?.jan : figure[field]])),
    ...Object.fromEntries(JAPANESE_FIELDS.map(field => [`jp.${field}`, figure.jp[field]]))
  }
}
