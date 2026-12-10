// Simple load test: node scripts/load-test.mjs <url> [total] [concurrency]
const url = process.argv[2]
const total = Number(process.argv[3] ?? 300)
const concurrency = Number(process.argv[4] ?? 50)

if (!url) {
  console.error('usage: node scripts/load-test.mjs <url> [total] [concurrency]')
  process.exit(1)
}

const latencies = []
let errors = 0
let sent = 0

async function worker() {
  while (sent < total) {
    sent += 1
    const start = performance.now()
    try {
      const response = await fetch(url)
      await response.arrayBuffer()
      if (!response.ok) errors += 1
    } catch {
      errors += 1
    }
    latencies.push(performance.now() - start)
  }
}

await Promise.all(Array.from({ length: concurrency }, () => worker()))

latencies.sort((a, b) => a - b)
const percentile = (p) => {
  const index = Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length))
  return Number(latencies[index].toFixed(0))
}

console.log(
  JSON.stringify(
    {
      url,
      total,
      concurrency,
      errors,
      p50: percentile(50),
      p90: percentile(90),
      p95: percentile(95),
      p99: percentile(99),
      max: percentile(100),
    },
    null,
    2,
  ),
)
