import QRCode from 'qrcode'

export const QR_OPTIONS = {
  type: 'svg' as const,
  margin: 1,
  width: 512,
  errorCorrectionLevel: 'M' as const,
  color: { dark: '#0f2a43', light: '#ffffff' },
}

export async function renderQrSvg(text: string): Promise<string> {
  return QRCode.toString(text, QR_OPTIONS)
}
