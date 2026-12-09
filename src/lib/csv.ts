function escapeCell(value: string): string {
  let cell = value ?? ''
  if (/^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`
  if (/[",\r\n]/.test(cell)) cell = `"${cell.replace(/"/g, '""')}"`
  return cell
}

export function toCsv(headers: string[], rows: string[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(','))
  return `\uFEFF${lines.join('\r\n')}\r\n`
}
