import Link from 'next/link'
import type { Figure } from '../../types/Figure'
import FigureImage from '../_utils/FigureImage'
import PriceDisplay from '../_utils/Price'

export default function FigureCard ({ figure }: { figure: Figure }) {
  return (
    <Link
      className="flex items-center h-24 rounded-md shadow-md justify-start hover:no-underline transition-colors text-black dark:text-white bg-white dark:bg-zinc-800 hover:bg-slate-200 hover:dark:bg-gray-600"
      href={`/figure/${figure._id}`}
    >
      <figure className="w-24 h-full shrink-0">
        <FigureImage figure={figure} size="small" className="w-full h-full object-cover rounded-md shadow-md" />
      </figure>
      <div className="flex flex-col justify-between items-start w-full h-full px-3 py-2">
        <h3 title={figure.name} className="w-full mb-1 line-clamp-2">{figure.name}</h3>
        {
          !!figure.priceData && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              From <strong><PriceDisplay price={figure.priceData.minPrice} /></strong>
            </p>
          )
        }
      </div>
    </Link>
  )
}
