import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const SKIP_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.ico',
  '.webp',
  '.pdf',
  '.woff',
  '.woff2',
  '.ttf',
  '.zip',
  '.gz',
  '.mp3',
  '.mp4',
]

const PATTERNS = [
  { name: 'private key', regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/ },
  { name: 'AWS access key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'GitHub token', regex: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: 'API key (sk-)', regex: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { name: 'Slack token', regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  {
    name: 'hardcoded credential',
    regex: /(?:password|secret|token|api[_-]?key)\s*[:=]\s*['"][^'"\s]{16,}['"]/i,
  },
]

const files = execSync('git ls-files', { encoding: 'utf8' })
  .split(/\r?\n/)
  .filter(Boolean)
  .filter((file) => !SKIP_EXTENSIONS.some((extension) => file.toLowerCase().endsWith(extension)))

let findings = 0
for (const file of files) {
  let content
  try {
    content = readFileSync(file, 'utf8')
  } catch {
    continue
  }
  const lines = content.split(/\r?\n/)
  lines.forEach((line, index) => {
    for (const pattern of PATTERNS) {
      if (pattern.regex.test(line)) {
        findings += 1
        console.error(`${file}:${index + 1}: possible ${pattern.name}`)
      }
    }
  })
}

if (findings > 0) {
  console.error(`\n${findings} possible secret(s) found. Remove them before committing.`)
  process.exit(1)
}

console.log(`Scanned ${files.length} files. No secrets found.`)
