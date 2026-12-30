const MINUTE = 1000 * 60
const HOUR = MINUTE * 60

export const ONE_DAY = HOUR * 24

// What signed-in visitors may do in a day. One search of a figure is one check per shop.
// Admins have no limits.
export const DAILY = {
  shopChecks: 60,
  imports: 10,
  figures: 10,
  edits: 30
}

// Everyone behind one internet address together, so that extra accounts don't help
export const DAILY_PER_ADDRESS = { shopChecks: 150, figures: 25, accounts: 5 }
export const SIGN_INS_PER_HOUR = 20

// The whole site together. This is also what the shops see at most.
export const DAILY_PER_SITE = { shopChecks: 600, imports: 100, figures: 100 }

// Shop checks a day that run in the cloud, which costs a little each time. The rest wait for the
// crawler on the owner's computer. Change it without a new release, 0 to switch the cloud off:
// npx convex env set CLOUD_CHECKS_PER_DAY 100 --prod
export const CLOUD_CHECKS_PER_DAY = 200

// How long the cloud may take before a check is given to the owner's computer
export const CLOUD_TIMEOUT = MINUTE * 10

// Searches that may wait at once for the owner's computer, for when it's off for days
export const MAX_QUEUE = 300

export const MAX_PAGE = 50

// How soon the same shop can be asked again about the same figure
export const RECHECK = { admin: MINUTE * 10, member: HOUR * 6, memberAfterFailure: HOUR }

export function canCheckAgain (job: { status: string, requestedAt: number, lastSuccess?: number }, isAdmin: boolean, now = Date.now()) {
  if (job.status === 'failed') return isAdmin || job.requestedAt + RECHECK.memberAfterFailure <= now

  return job.status === 'done' && (job.lastSuccess || 0) + (isAdmin ? RECHECK.admin : RECHECK.member) <= now
}
