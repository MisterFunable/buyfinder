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

// Switched off: 'hobbygenki' and 'figuya', which refuse requests like ours (December 2026).
