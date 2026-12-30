export const ENGLISH_FIELDS = ['name', 'jan', 'char', 'origin', 'manufacturer', 'classification', 'image'] as const
export const JAPANESE_FIELDS = ['char', 'origin', 'classification'] as const

type EnglishField = typeof ENGLISH_FIELDS[number]
type JapaneseField = typeof JAPANESE_FIELDS[number]

export type FormField = EnglishField | `jp.${JapaneseField}`
export type FormValues = Partial<Record<FormField, string>>

// What the add form sends: trimmed, without the empty fields, and with `jp` only when it has something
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
