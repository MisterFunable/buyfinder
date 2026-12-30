import { useEffect, useState } from 'react'
import type { Figure } from '../../types/Figure'
import { useNsfw } from '../../store/NsfwContext'

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME

// Cloudinary downloads the original the first time someone views it, then serves a small copy.
// Only two widths are used, because each new size of a picture spends some of the quota.
export function imageUrl (src: string, size: 'small' | 'large') {
  if (!CLOUD_NAME) return src

  return `https://res.cloudinary.com/${CLOUD_NAME}/image/fetch/c_limit,w_${size === 'small' ? 200 : 600},f_auto,q_auto/${encodeURIComponent(src)}`
}

// A figure on its stand, for when there is no picture
function Placeholder ({ label, className }: { label: string, className: string }) {
  return (
    <span role="img" aria-label={label} className={`flex items-center justify-center bg-gradient-to-b from-slate-100 to-slate-300 text-slate-400/70 dark:from-zinc-700 dark:to-zinc-800 dark:text-zinc-500 ${className}`}>
      <svg viewBox="0 0 64 80" className="h-1/2 max-h-40 w-1/2" fill="currentColor" aria-hidden>
        <circle cx="32" cy="18" r="14" />
        <path d="M22 35h20a5 5 0 0 1 5 5l2 15a3 3 0 0 1-6 1l-2-10v23H34V57h-4v12h-7V46l-2 10a3 3 0 0 1-6-1l2-15a5 5 0 0 1 5-5Z" />
        <rect x="8" y="71" width="48" height="6" rx="3" />
      </svg>
    </span>
  )
}

export default function FigureImage ({ figure, size, className = '' }: { figure: Pick<Figure, 'name' | 'image'>, size: 'small' | 'large', className?: string }) {
  const { allowNsfw } = useNsfw()
  const [failed, setFailed] = useState(false)

  useEffect(() => setFailed(false), [figure.image])

  if (/\[NSFW/.test(figure.name) && !allowNsfw) return <Placeholder label="Hidden NSFW picture" className={className} />
  if (!figure.image || failed) return <Placeholder label={`No picture of ${figure.name}`} className={className} />

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={imageUrl(figure.image, size)} className={className} alt={`Picture of ${figure.name}`} loading="lazy" onError={() => setFailed(true)} />
  )
}
