import type { Figure } from '../../types/Figure'
import { useNsfw } from '../../store/NsfwContext'

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME

// Cloudinary downloads the original the first time someone views it, then serves a small copy.
// Only two widths are used, because each new size of a picture spends some of the quota.
export function imageUrl (src: string, size: 'small' | 'large') {
  if (!CLOUD_NAME) return src

  return `https://res.cloudinary.com/${CLOUD_NAME}/image/fetch/c_limit,w_${size === 'small' ? 200 : 600},f_auto,q_auto/${encodeURIComponent(src)}`
}

export default function FigureImage ({ figure, size, className }: { figure: Figure, size: 'small' | 'large', className?: string }) {
  const { allowNsfw } = useNsfw()
  const isHidden = /\[NSFW/.test(figure.name) && !allowNsfw
  const src = figure.image && !isHidden ? imageUrl(figure.image, size) : '/404.jpg'

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} className={className} alt={`Picture of ${figure.name}`} loading="lazy" />
  )
}
