type Fields = Record<string, string | number | boolean | undefined>

// Structured, PII-free security events. Read them in the platform logs.
export function logEvent(name: string, fields: Fields = {}): void {
  const entry = { level: 'info', event: name, time: new Date().toISOString(), ...fields }
  console.log(JSON.stringify(entry))
}
