// The shops that the local crawler searches. All of them answer a plain HTTP request,
// so a search needs neither a browser nor a proxy. To add one, give it a config in
// shops.ts and shopsClient.ts with `hasAPI: true`, then list its key here.
export const ENABLED_SHOPS = [
  'solarisjapan',
  'ixudeviance',
  'akibahobby',
  'plazajapan',
  'achoonya',
  'kappahobby',
  'goodsmileshop',
  'goodsmileshopeu',
  'goodsmileshopus',
  'ninoma',
  'animate',
  'animateus',
  'hobbybee',
  'animota',
  'superanimestore',
  'usagundamstore',
  'tom',
  'jfigure',
  'japantoys',
  'jumpichiban',
  'unifig',
  'utopia',
  'fatcat',
  'japanfigure',
  'hobbyfigures',
  'hubbyte',
  'irion',
  'kinue',
  'regiongeek',
  'nipponfigures',
  'exfigure',
  'kamiko',
  'gundamplanet',
  'prexhobby',
  'myoshi',
  'toynk',
  'megaculture',
  'ironstudios'
]

// These run on Shopify, which slows us down when we ask many of its shops at once
export const SHOPIFY_SHOPS = ['solarisjapan', 'akibahobby', 'achoonya', 'kappahobby', 'goodsmileshopus', 'ninoma', 'animate', 'animateus', 'hobbybee', 'animota', 'superanimestore', 'usagundamstore', 'japantoys', 'jumpichiban', 'unifig', 'utopia', 'fatcat', 'japanfigure', 'hobbyfigures', 'hubbyte', 'irion', 'kinue', 'regiongeek', 'nipponfigures', 'exfigure', 'kamiko', 'gundamplanet', 'prexhobby', 'myoshi', 'toynk', 'megaculture', 'ironstudios']

// Switched off: 'hobbygenki' and 'figuya', which refuse requests like ours (December 2026).
// Not yet: 'anifigz' sends the cloud a page instead of results, and 'insiderjoy' may put used and new copies
// under one price.
