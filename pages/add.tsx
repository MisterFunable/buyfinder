import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { api } from '../convex/_generated/api'
import Button from '../components/_utils/Button'
import TextInput from '../components/_utils/TextInput'
import { useToast } from '../store/ToastContext'

const FIELDS = [
  ['name', 'Name (required)', 'Nendoroid Hatsune Miku 3.0'],
  ['jan', 'Barcode (JAN), the best way to get exact results', '4580590123456'],
  ['char', 'Character', 'Hatsune Miku'],
  ['origin', 'Series', 'Vocaloid'],
  ['manufacturer', 'Manufacturer', 'Good Smile Company'],
  ['classification', 'Product line', 'Nendoroid'],
  ['image', 'Link to a picture', 'https://...']
] as const

type Field = typeof FIELDS[number][0]

export default function AddFigure () {
  const router = useRouter()
  const add = useMutation(api.figures.add)
  const { updateToast } = useToast()
  const [values, setValues] = useState<Partial<Record<Field, string>>>({})
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (typeof router.query.jan === 'string') setValues(prev => ({ ...prev, jan: router.query.jan as string }))
  }, [router.query.jan])

  async function save (e: React.FormEvent) {
    e.preventDefault()
    setIsSaving(true)

    try {
      const filled = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value))

      router.push(`/figure/${await add({ ...filled, name: filled.name || '' })}`)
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
        <Button type="submit" isLoading={isSaving}>Save</Button>
      </form>
    </>
  )
}
