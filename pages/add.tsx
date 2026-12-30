import Head from 'next/head'
import { useRouter } from 'next/router'
import { useMutation } from 'convex/react'
import { api } from '../convex/_generated/api'
import FigureForm from '../components/Figures/FigureForm'
import MembersOnly from '../components/_misc/MembersOnly'
import { useAuth } from '../store/AuthContext'

export default function AddFigure () {
  const router = useRouter()
  const add = useMutation(api.figures.add)
  const { session } = useAuth()
  const jan = typeof router.query.jan === 'string' ? router.query.jan : undefined

  return (
    <>
      <Head>
        <title>Add a figure - buyfinder</title>
      </Head>

      {/* The address is only known after the first render, hence the key */}
      <MembersOnly>
        <FigureForm key={jan} title="Add a figure" initial={{ jan }} submit={async args => router.push(`/figure?id=${await add({ session, ...args })}`)} />
      </MembersOnly>
    </>
  )
}
