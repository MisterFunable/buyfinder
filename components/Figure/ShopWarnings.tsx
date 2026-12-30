import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { faBoxesStacked, faInfoCircle, faMoneyBillTrendUp, faTruckRampBox, faUser, faWarning } from '@fortawesome/free-solid-svg-icons'
import Tooltip from '../_utils/Tooltip'
import { countryName } from '../_utils/ShopFlag'
import { shops } from '../../data/shopsClient'

const COLORS = {
  sky: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  yellow: 'bg-yellow-200 text-yellow-950 dark:bg-yellow-950 dark:text-yellow-200',
  red: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
  slate: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100'
}

type Warning = [text: string, info: string, icon: IconProp, color: keyof typeof COLORS]

export default function ShopWarnings ({ shop, isAccurate, isNsfw }: { shop: string, isAccurate: boolean, isNsfw: boolean }) {
  const info = shops[shop]
  const shipsTo = info.canShipTo?.length ? info.canShipTo : info.isDomesticOnly ? [info.country] : []

  const warnings = ([
    !isAccurate && ['Check the item', 'This shop can\'t confirm that its results are this exact figure', faWarning, 'yellow'],
    shipsTo.length && [`Ships to ${shipsTo.map(countryName).join(', ')} only`, 'Where this shop delivers', faTruckRampBox, 'sky'],
    info.shippingWarning && ['Shipping varies', 'Might not ship to your country', faTruckRampBox, 'yellow'],
    info.bootlegWarning && ['May include bootlegs', 'This shop is known to occasionally sell or list counterfeit items', faWarning, 'yellow'],
    info.stockStatusWarning && ['Stock not checked', 'The item may be sold out. Look on the shop\'s page', faBoxesStacked, 'red'],
    info.exchangeRatesWarning && ['Inflated exchange rates', `The shop's prices are higher in currencies other than ${info.currency}`, faMoneyBillTrendUp, 'yellow'],
    info.locationPriceWarning && ['Prices vary', 'The shop\'s prices can differ depending on your location', faMoneyBillTrendUp, 'yellow'],
    info.accountWarning && isNsfw && ['Account needed', 'The shop only shows this item to people with an account', faUser, 'slate'],
    info.inStockWishlistWarning && ['Wishlist backorder', 'If the shop shows it as unavailable, you can still backorder it with the wishlist', faInfoCircle, 'slate'],
    info.siteIsBrokenNotice && ['Broken website', info.siteIsBrokenNotice, faInfoCircle, 'slate']
  ] as (Warning | false | 0 | undefined | '')[]).filter((warning): warning is Warning => !!warning)

  if (!warnings.length) return null

  return (
    <ul className="flex flex-wrap gap-1.5">
      {
        warnings.map(([text, info, icon, color]) => (
          <li key={text}>
            <Tooltip info={info}>
              <span className={`flex items-center gap-1.5 rounded-md px-2 py-0.5 text-left text-xs font-bold ${COLORS[color]}`}>
                <FontAwesomeIcon icon={icon} />
                {text}
              </span>
            </Tooltip>
          </li>
        ))
      }
    </ul>
  )
}
