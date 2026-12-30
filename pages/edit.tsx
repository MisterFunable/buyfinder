import Head from 'next/head'
import { useRouter } from 'next/router'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import FigureForm from '../components/Figures/FigureForm'
import { figureFormValues } from '../lib/figureFormArgs'
import { useToast } from '../store/ToastContext'
import NotFound from './404'

export default function EditFigure () {
  const router = useRouter()
  const id = typeof router.query.id === 'string' ? router.query.id : undefined
  const figure = useQuery(api.figures.get, id ? { id } : 'skip')
  const update = useMutation(api.figures.update)
  const { updateToast } = useToast()

  if (figure === null || (router.isReady && !id)) return <NotFound />

  return (
    <>
      <Head>
        <title>Edit a figure - buyfinder</title>
      </Head>

      {
        figure ? (
          <FigureForm
            key={figure._id}
            title="Edit figure"
            initial={figureFormValues(figure)}
            submit={async args => {
              await update({ figureId: figure._id, ...args })
              updateToast('Saved. Refresh the shops to search with the new details.', 'success')
              router.push(`/figure/${figure._id}`)
            }}
          />
        ) : <div className="page py-8"><div className="skeleton h-96" /></div>
      }
    </>
  )
}
