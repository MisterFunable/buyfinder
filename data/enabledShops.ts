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
  'goodsmileshopeu'
]

// These block simple requests, so they always go to the owner's computer and never use up the cloud's checks.
// Any other shop goes there too when the cloud can't read it.
export const HARD_SHOPS: string[] = []

// Switched off: 'hobbygenki' and 'figuya' refused the owner's computer too (December 2026).
// To try them again, add them to both lists above.
