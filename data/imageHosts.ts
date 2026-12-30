import { shops } from './shopsClient'

// Visitors' browsers load the pictures, so members can only link to sites that don't host
// whatever anyone uploads. Admins can link to any https picture.
const IMAGE_HOSTS = [
  'myfigurecollection.net',
  'goodsmile.com',
  'goodsmile.info',
  'goodsmileshop.com',
  'amiami.com',
  'amiami.jp',
  ...Object.values(shops).map(shop => new URL(shop.url).hostname.replace(/^www\./, ''))
]

export function isKnownImageHost (link: string) {
  try {
    const { hostname, protocol } = new URL(link)

    return protocol === 'https:' && IMAGE_HOSTS.some(host => hostname === host || hostname.endsWith(`.${host}`))
  } catch {
    return false
  }
}
