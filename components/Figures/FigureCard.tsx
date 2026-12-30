import Link from 'next/link'
import type { Figure } from '../../types/Figure'
import FigureImage from '../_utils/FigureImage'
import PriceDisplay from '../_utils/Price'

function LowestPrice ({ figure }: { figure: Figure }) {
  return figure.priceData ? (
    <p className="muted text-sm">From <strong className="text-base text-black dark:text-white"><PriceDisplay price={figure.priceData.minPrice} /></strong></p>
  ) : <p className="muted text-sm">No prices yet</p>
}

// A row, for short lists
export default function FigureCard ({ figure }: { figure: Figure }) {
  return (
    <Link className="card pressable flex h-24 items-center overflow-hidden text-black dark:text-white" href={`/figure?id=${figure._id}`}>
      <FigureImage figure={figure} size="small" className="h-full w-20 shrink-0 object-cover" />
      <div className="flex h-full min-w-0 flex-1 flex-col justify-between px-4 py-2.5">
        <h3 title={figure.name} className="line-clamp-2 leading-snug">{figure.name}</h3>
        <LowestPrice figure={figure} />
      </div>
    </Link>
  )
}

// A tile that leads with the picture, for browsing
export function FigureTile ({ figure }: { figure: Figure }) {
  return (
    <Link className="card pressable flex flex-col overflow-hidden text-black dark:text-white" href={`/figure?id=${figure._id}`}>
      <FigureImage figure={figure} size="large" className="aspect-square w-full object-cover object-top" />
      <div className="flex flex-1 flex-col justify-between gap-2 p-3">
        <div>
          <h3 title={figure.name} className="line-clamp-2 leading-snug">{figure.name}</h3>
          {!!figure.origin && <p className="muted line-clamp-1 text-sm">{figure.origin}</p>}
        </div>
        <LowestPrice figure={figure} />
      </div>
    </Link>
  )
}

export const FIGURE_GRID = 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'

export const FigureTileSkeletons = ({ count }: { count: number }) => (
  <>{Array.from({ length: count }, (_, i) => <div key={i} className="skeleton aspect-[3/4]" />)}</>
)
