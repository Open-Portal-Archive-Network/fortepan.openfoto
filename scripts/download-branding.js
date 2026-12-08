require('dotenv').config()
const fs = require('fs')
const path = require('path')
const http = require('http')
const https = require('https')

const base = process.env.BRANDING_URL
const output = path.join(__dirname, '..', '_compiled-assets', 'branding')

function download(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https:') ? https : http
    client.get(url, response => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location && redirects < 5) {
        response.resume()
        return resolve(download(new URL(response.headers.location, url).href, redirects + 1))
      }
      if (response.statusCode === 404) { response.resume(); return resolve(null) }
      if (response.statusCode !== 200) { response.resume(); return reject(new Error(`${url}: HTTP ${response.statusCode}`)) }
      const chunks = []
      response.on('data', chunk => chunks.push(chunk))
      response.on('end', () => resolve(Buffer.concat(chunks)))
      response.on('error', reject)
    }).on('error', reject)
  })
}

async function main() {
  if (!base) return
  const logo = await download(`${base}/logo.svg`)
  if (!logo) return
  const names = [16, 32, 180, 192, 512].map(size => `icon-${size}.png`)
  const icons = await Promise.all(names.map(name => download(`${base}/${name}`)))
  if (icons.some(icon => !icon)) throw new Error('Organisation logo is missing its generated icons')
  fs.mkdirSync(output, { recursive: true })
  fs.writeFileSync(path.join(output, 'logo.svg'), logo)
  names.forEach((name, i) => fs.writeFileSync(path.join(output, name), icons[i]))
}

main().catch(error => { console.error(error); process.exitCode = 1 })
