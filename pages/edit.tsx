import Head from 'next/head'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import Button from '../components/_utils/Button'
import MembersOnly from '../components/_misc/MembersOnly'
import { api } from '../convex/_generated/api'
import FigureForm from '../components/Figures/FigureForm'
import { figureFormValues } from '../lib/figureFormArgs'
import { useToast } from '../store/ToastContext'
import { errorText, useAuth } from '../store/AuthContext'
import NotFound from './404'

export default function EditFigure () {
  const router = useRouter()
  const id = typeof router.query.id === 'string' ? router.query.id : undefined
  const figure = useQuery(api.figures.get, id ? { id } : 'skip')
  const update = useMutation(api.figures.update)
  const remove = useMutation(api.figures.remove)
  const { updateToast } = useToast()
  const { user, session } = useAuth()
  const mayEdit = useQuery(api.figures.mayEdit, id ? { id, session } : 'skip')
  const [isSure, setIsSure] = useState(false)

  if (figure === null || (router.isReady && !id)) return <NotFound />

  function deleteFigure () {
    if (!figure) return
    if (!isSure) return setIsSure(true)

    remove({ session, figureId: figure._id })
      .then(() => router.push('/figures'))
      .catch(error => updateToast(errorText(error, 'Couldn\'t delete the figure.'), 'error'))
  }

  return (
    <>
      <Head>
        <title>Edit a figure - buyfinder</title>
      </Head>

      <MembersOnly>
        {
          figure && mayEdit ? (
            <>
              <FigureForm
                key={figure._id}
                title="Edit figure"
                initial={figureFormValues(figure)}
                submit={async args => {
                  await update({ session, figureId: figure._id, ...args })
                  updateToast('Saved. Refresh the shops to search with the new details.', 'success')
                  router.push(`/figure?id=${figure._id}`)
                }}
              />
              {
                user?.isAdmin && (
                  <div className="page pb-8">
                    <Button bgColor="bg-red-700 hover:bg-red-800" action={deleteFigure}>{isSure ? 'Press again to delete it and its prices' : 'Delete figure'}</Button>
                  </div>
                )
              }
            </>
          ) : mayEdit === false ? (
            <div className="page py-8"><p className="card px-4 py-12 text-center text-lg">Only the person who added this figure can edit it.</p></div>
          ) : <div className="page py-8"><div className="skeleton h-96" /></div>
        }
      </MembersOnly>
    </>
  )
}
