const path = require('path')

/** @type {import('next').NextConfig} */
module.exports = {
  // Plain files, so that any static host can serve the site
  output: 'export',
  reactStrictMode: false,
  sassOptions: {
    includePaths: [path.join(__dirname, 'styles')]
  }
}
