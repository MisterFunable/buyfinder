const MINUTE = 1000 * 60
const HOUR = MINUTE * 60

export const ONE_DAY = HOUR * 24

// What signed-in visitors may do in a day. One search of a figure is one check per shop.
// Admins have no limits.
export const DAILY = {
  shopChecks: 150,
  imports: 10,
  figures: 10,
  edits: 30
}

// Everyone behind one internet address together, so that extra accounts don't help
export const DAILY_PER_ADDRESS = { shopChecks: 300, figures: 25, accounts: 5 }
export const SIGN_INS_PER_HOUR = 20

// The whole site together. This is also what the shops see at most.
export const DAILY_PER_SITE = { shopChecks: 600, imports: 100, figures: 100 }

// Shop checks a day that run in the cloud, which costs a little each time. The rest run by themselves
// once the count starts again. Change it without a new release:
// npx convex env set CLOUD_CHECKS_PER_DAY 100 --prod
export const CLOUD_CHECKS_PER_DAY = 600

// How long a check may take before it counts as failed
export const CLOUD_TIMEOUT = MINUTE * 10

// When a busy shop is asked again. After the last time, the check fails.
export const RETRY_AFTER = [MINUTE * 5, HOUR, HOUR * 6]

// Between checks that waited for the next day, so that they don't all reach the shops at once
export const SPACING = 1000 * 5

// Between the Shopify shops of one search
export const SHOPIFY_SPACING = 1000 * 2

// Searches that may wait at once
export const MAX_QUEUE = 300

export const MAX_PAGE = 50

// Offers kept from one check of a shop
export const MAX_LISTINGS = 50

// How soon the same shop can be asked again about the same figure
export const RECHECK = { admin: MINUTE * 10, member: HOUR * 6, memberAfterFailure: HOUR }

export function canCheckAgain (job: { status: string, requestedAt: number, lastSuccess?: number }, isAdmin: boolean, now = Date.now()) {
  if (job.status === 'failed') return isAdmin || job.requestedAt + RECHECK.memberAfterFailure <= now

  return job.status === 'done' && (job.lastSuccess || 0) + (isAdmin ? RECHECK.admin : RECHECK.member) <= now
}
