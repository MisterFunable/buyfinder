import next from 'eslint-config-next/core-web-vitals'

const config = [{ ignores: ['.next/', 'out/', 'convex/_generated/'] }, ...next, {
  // Settings kept in the browser can only be read after the first render, because the pages are built ahead of time
  rules: { 'react-hooks/set-state-in-effect': 'off' }
}]

export default config
