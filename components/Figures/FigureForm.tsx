import { useState } from 'react'
import { ConvexError } from 'convex/values'
import Button from '../_utils/Button'
import FigureImage from '../_utils/FigureImage'
import TextInput from '../_utils/TextInput'
import lineFromName from '../../lib/lineFromName'
import figureFormArgs, { FormField, FormValues } from '../../lib/figureFormArgs'
import { useToast } from '../../store/ToastContext'

type Field = readonly [name: FormField, title: string, placeholder: string, hint?: string]

const FIGURE: Field[] = [
  ['name', 'Name (required)', 'Nendoroid Hatsune Miku 3.0'],
  ['jan', 'Barcode (JAN)', '4580590123456', 'The best way to get exact results. It\'s the 13-digit number on the box.']
]

const MAIN_NAMES: Field[] = [
  ['char', 'Character', 'Hatsune Miku'],
  ['classification', 'Product line', 'Nendoroid']
]

const DETAILS: Field[] = [
  ['origin', 'Series', 'Vocaloid'],
  ['version', 'Version', 'Suit Ver.', 'Only for a special version. Write it as the shops do, with "Ver."'],
  ['manufacturer', 'Manufacturer', 'Good Smile Company'],
  ['image', 'Link to a picture', 'https://...']
]

const JAPANESE_NAMES: Field[] = [
  ['jp.char', 'Character', '初音ミク'],
  ['jp.origin', 'Series', 'ボーカロイド'],
  ['jp.version', 'Version', 'スーツVer.'],
  ['jp.classification', 'Product line', 'ねんどろいど']
]

export default function FigureForm ({ title, initial = {}, submitLabel = 'Save figure', submit }: { title: string, initial?: FormValues, submitLabel?: string, submit: (args: ReturnType<typeof figureFormArgs>) => Promise<unknown> }) {
  const { updateToast } = useToast()
  const [values, setValues] = useState(initial)
  const [isSaving, setIsSaving] = useState(false)
  // Stays as it was when the page opened, so that typing doesn't close it
  const [showsDetails] = useState([...DETAILS, ...JAPANESE_NAMES].some(([name]) => !!initial[name]))

  async function save (e: React.FormEvent) {
    e.preventDefault()
    setIsSaving(true)

    try {
      await submit(figureFormArgs(values))
    } catch (error) {
      updateToast(error instanceof ConvexError ? error.data as string : 'Couldn\'t save the figure.', 'error')
      setIsSaving(false)
    }
  }

  function change (name: FormField, value: string) {
    setValues(prev => {
      const next = { ...prev, [name]: value }

      // The line follows the name until someone writes another one
      if (name === 'name' && (!prev.classification || prev.classification === lineFromName(prev.name || ''))) next.classification = lineFromName(value)

      return next
    })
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
      update={value => change(name, value)}
    />
  ))

  return (
    <form className="page grid items-start gap-6 py-8 md:grid-cols-[minmax(0,1fr)_16rem]" onSubmit={save}>
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold">{title}</h1>
        <section className="card flex flex-col gap-4 p-4 sm:p-6">
          {fields(FIGURE)}
          <div className="grid gap-4 sm:grid-cols-2">{fields(MAIN_NAMES)}</div>
          <p className="muted text-sm">These two tell the right figure from similar ones. Write them as the shops do.</p>
        </section>
        {/* The browser can't point at a wrong link inside a closed section */}
        <details className="card p-4 sm:p-6" open={showsDetails} onInvalidCapture={e => { e.currentTarget.open = true }}>
          <summary className="cursor-pointer text-xl font-bold">More details (optional)</summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">{fields(DETAILS)}</div>
          <fieldset className="mt-6">
            <legend className="float-left text-lg font-bold">Japanese names</legend>
            <p className="muted clear-both pt-1">Good Smile Shop (Japan) only finds a figure by its Japanese names.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">{fields(JAPANESE_NAMES)}</div>
          </fieldset>
        </details>
        <Button type="submit" isLoading={isSaving}>{submitLabel}</Button>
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
  )
}
