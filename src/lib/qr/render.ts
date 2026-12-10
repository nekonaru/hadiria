import QRCode from 'qrcode'

export const QR_OPTIONS = {
  type: 'svg' as const,
  margin: 1,
  width: 512,
  errorCorrectionLevel: 'M' as const,
  color: { dark: '#0f2a43', light: '#ffffff' },
}

const cache = new Map<string, string>()
const CACHE_LIMIT = 100

export async function renderQrSvg(text: string): Promise<string> {
  const cached = cache.get(text)
  if (cached) return cached
  const svg = await QRCode.toString(text, QR_OPTIONS)
  if (cache.size >= CACHE_LIMIT) cache.clear()
  cache.set(text, svg)
  return svg
}
