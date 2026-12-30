import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { api } from '../convex/_generated/api'
import Button from '../components/_utils/Button'
import FigureImage from '../components/_utils/FigureImage'
import TextInput from '../components/_utils/TextInput'
import figureFormArgs, { FormField, FormValues } from '../lib/figureFormArgs'
import { useToast } from '../store/ToastContext'

type Field = readonly [name: FormField, title: string, placeholder: string, hint?: string]

const FIGURE: Field[] = [
  ['name', 'Name (required)', 'Nendoroid Hatsune Miku 3.0'],
  ['jan', 'Barcode (JAN)', '4580590123456', 'The best way to get exact results. It\'s the 13-digit number on the box.'],
  ['image', 'Link to a picture', 'https://...']
]

const MATCHING: Field[] = [
  ['char', 'Character', 'Hatsune Miku'],
  ['origin', 'Series', 'Vocaloid'],
  ['manufacturer', 'Manufacturer', 'Good Smile Company'],
  ['classification', 'Product line', 'Nendoroid']
]

const JAPANESE_NAMES: Field[] = [
  ['jp.char', 'Character', '初音ミク'],
  ['jp.origin', 'Series', 'ボーカロイド'],
  ['jp.classification', 'Product line', 'ねんどろいど']
]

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

  const fields = (list: Field[]) => list.map(([name, title, placeholder, hint]) => (
    <TextInput
      key={name}
      name={name}
      title={title}
      hint={hint}
      type={name === 'image' ? 'url' : 'text'}
      placeholder={placeholder}
      required={name === 'name'}
      value={values[name] || ''}
      update={value => setValues(prev => ({ ...prev, [name]: value }))}
    />
  ))

  return (
    <>
      <Head>
        <title>Add a figure - buyfinder</title>
      </Head>

      <form className="page grid items-start gap-6 py-8 md:grid-cols-[minmax(0,1fr)_16rem]" onSubmit={save}>
        <div className="flex flex-col gap-6">
          <h1 className="text-3xl font-bold">Add a figure</h1>
          <section className="card flex flex-col gap-4 p-4 sm:p-6">{fields(FIGURE)}</section>
          <fieldset className="card p-4 sm:p-6">
            <legend className="float-left text-xl font-bold">Names shops use</legend>
            <p className="muted clear-both pt-1">They tell the right figure from similar ones.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">{fields(MATCHING)}</div>
          </fieldset>
          <fieldset className="card p-4 sm:p-6">
            <legend className="float-left text-xl font-bold">Japanese names (optional)</legend>
            <p className="muted clear-both pt-1">Some Japanese shops, such as Good Smile Shop, only find a figure by its Japanese names.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">{fields(JAPANESE_NAMES)}</div>
          </fieldset>
          <Button type="submit" isLoading={isSaving}>Save figure</Button>
        </div>
        <aside className="sticky top-20 hidden md:block" aria-label="Preview">
          <div className="card overflow-hidden">
            <FigureImage figure={{ name: values.name || 'your figure', image: /^https:\/\/./.test(values.image || '') ? values.image : undefined }} size="large" className="aspect-square w-full object-cover object-top" />
            <div className="p-3">
              <p className="break-words leading-snug">{values.name || <span className="muted">Name of the figure</span>}</p>
              {!!values.origin && <p className="muted text-sm">{values.origin}</p>}
            </div>
          </div>
        </aside>
      </form>
    </>
  )
}
