import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { api } from '../convex/_generated/api'
import Button from '../components/_utils/Button'
import TextInput from '../components/_utils/TextInput'
import figureFormArgs, { FormField, FormValues } from '../lib/figureFormArgs'
import { useToast } from '../store/ToastContext'

const FIELDS = [
  ['name', 'Name (required)', 'Nendoroid Hatsune Miku 3.0'],
  ['jan', 'Barcode (JAN), the best way to get exact results', '4580590123456'],
  ['char', 'Character', 'Hatsune Miku'],
  ['origin', 'Series', 'Vocaloid'],
  ['manufacturer', 'Manufacturer', 'Good Smile Company'],
  ['classification', 'Product line', 'Nendoroid'],
  ['image', 'Link to a picture', 'https://...']
] as const satisfies readonly (readonly [FormField, string, string])[]

const JAPANESE_NAMES = [
  ['jp.char', 'Character', '初音ミク'],
  ['jp.origin', 'Series', 'ボーカロイド'],
  ['jp.classification', 'Product line', 'ねんどろいど']
] as const satisfies readonly (readonly [FormField, string, string])[]

export default function AddFigure () {
  const router = useRouter()
  const add = useMutation(api.figures.add)
  const { updateToast } = useToast()
  const [values, setValues] = useState<FormValues>({})
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (typeof router.query.jan === 'string') setValues(prev => ({ ...prev, jan: router.query.jan as string }))
  }, [router.query.jan])

  async function save (e: React.FormEvent) {
    e.preventDefault()
    setIsSaving(true)

    try {
      router.push(`/figure/${await add(figureFormArgs(values))}`)
    } catch (error) {
      updateToast(error instanceof ConvexError ? error.data as string : 'Couldn\'t save the figure.', 'error')
      setIsSaving(false)
    }
  }

  return (
    <>
      <Head>
        <title>Add a figure - buyfinder</title>
      </Head>

      <form className="container flex flex-col max-w-lg w-full mx-auto p-4 gap-4" onSubmit={save}>
        <h1 className="mt-4 text-3xl">Add a figure</h1>
        {
          FIELDS.map(([name, title, placeholder]) => (
            <TextInput
              key={name}
              name={name}
              title={title}
              type="text"
              placeholder={placeholder}
              required={name === 'name'}
              value={values[name] || ''}
              update={value => setValues(prev => ({ ...prev, [name]: value }))}
            />
          ))
        }
        <fieldset className="flex flex-col gap-4 rounded-md border border-zinc-300 p-4 dark:border-zinc-600">
          <legend className="px-2">Japanese names (optional)</legend>
          <p className="text-sm">Some Japanese shops, such as Good Smile Shop, only find a figure by its Japanese names.</p>
          {
            JAPANESE_NAMES.map(([name, title, placeholder]) => (
              <TextInput
                key={name}
                name={name}
                title={title}
                type="text"
                placeholder={placeholder}
                value={values[name] || ''}
                update={value => setValues(prev => ({ ...prev, [name]: value }))}
              />
            ))
          }
        </fieldset>
        <Button type="submit" isLoading={isSaving}>Save</Button>
      </form>
    </>
  )
}
