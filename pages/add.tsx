import Head from 'next/head'
import { useRouter } from 'next/router'
import { useMutation } from 'convex/react'
import { api } from '../convex/_generated/api'
import FigureForm from '../components/Figures/FigureForm'
import MembersOnly from '../components/_misc/MembersOnly'
import { errorText, useAuth } from '../store/AuthContext'
import { useShops } from '../store/ShopsContext'
import { useToast } from '../store/ToastContext'
import lineFromName from '../lib/lineFromName'

export default function AddFigure () {
  const router = useRouter()
  const add = useMutation(api.figures.add)
  const requestSearch = useMutation(api.listings.requestSearch)
  const { session } = useAuth()
  const { enabledShops } = useShops()
  const { updateToast } = useToast()
  const jan = typeof router.query.jan === 'string' ? router.query.jan : undefined
  const name = typeof router.query.name === 'string' ? router.query.name : undefined
  const shopCount = enabledShops.length

  async function submit (args: Parameters<React.ComponentProps<typeof FigureForm>['submit']>[0]) {
    const figureId = await add({ session, ...args })

    router.push(`/figure?id=${figureId}`)
    // The figure is saved either way, so a used-up limit only gets a message
    if (shopCount) requestSearch({ session, figureId, shops: enabledShops }).catch(error => updateToast(errorText(error, 'Couldn\'t start the search.'), 'error'))
  }

  return (
    <>
      <Head>
        <title>Add a figure - buyfinder</title>
      </Head>

      {/* The address is only known after the first render, hence the key */}
      <MembersOnly>
        <FigureForm
          key={`${jan} ${name}`}
          title="Add a figure"
          initial={{ jan, name, classification: name && lineFromName(name) }}
          submitLabel={shopCount ? `Save and search ${shopCount} shop${shopCount === 1 ? '' : 's'}` : 'Save figure'}
          submit={submit}
        />
      </MembersOnly>
    </>
  )
}
