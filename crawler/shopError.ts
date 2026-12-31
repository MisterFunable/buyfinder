// The message is what visitors read. The detail only goes to the logs.
export class ShopError extends Error {
  constructor (message: string, readonly detail: string, readonly mayRetry = false) {
    super(message)
  }
}

export const BUSY = 'This shop is busy at the moment. Try again later.'
export const UNAVAILABLE = 'Prices from this shop aren\'t available at the moment.'

export const detailOf = (error: unknown) => error instanceof ShopError ? error.detail : (error as Error)?.message || `${error}`
