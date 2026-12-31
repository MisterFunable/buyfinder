// Runs after the build. GitHub Pages can't send headers, so each page itself tells the browser
// what it may load. If someone else's text ever ended up in a page as code, it wouldn't run.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import nextEnv from '@next/env'

const OUT = 'out'
const GOOGLE = 'https://accounts.google.com/gsi/'

nextEnv.loadEnvConfig(process.cwd())

const convex = process.env.NEXT_PUBLIC_CONVEX_URL ? new URL(process.env.NEXT_PUBLIC_CONVEX_URL).origin : ''

for (const file of readdirSync(OUT, { recursive: true }).filter(file => file.endsWith('.html'))) {
  const path = join(OUT, file)
  const html = readFileSync(path, 'utf8')
  // Next writes a few scripts into the page. Only exactly these may run.
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`)
  const policy = [
    'default-src \'self\'',
    `script-src 'self' ${GOOGLE}client ${hashes.join(' ')}`,
    `style-src 'self' 'unsafe-inline' ${GOOGLE}style`,
    'img-src \'self\' https: data:',
    'font-src \'self\' data:',
    `connect-src 'self' ${convex} ${convex.replace(/^http/, 'ws')} ${GOOGLE}`,
    `frame-src ${GOOGLE}`,
    'object-src \'none\'',
    'base-uri \'none\'',
    'form-action \'self\''
  ].join('; ')

  if (!html.includes('<head>')) throw new Error(`${path} has no <head> to put the policy in.`)

  // After the charset, which has to come first, and before anything that loads
  const start = /<head>(<meta charSet="[^"]*"[^>]*>)?/i

  writeFileSync(path, html.replace(start, match => `${match}<meta http-equiv="Content-Security-Policy" content="${policy}">`))
}
