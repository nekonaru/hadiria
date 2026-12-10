import { NextResponse } from 'next/server'

export function proxy(): NextResponse {
  const isDev = process.env.NODE_ENV === 'development'
  // Next.js 16.5 does not stamp a nonce onto its own script tags, so a
  // nonce plus strict-dynamic policy blocks every script in modern
  // browsers (verified against the production build). Match the policy
  // to what the framework emits: same-origin scripts plus inline
  // bootstrap scripts. The remaining directives stay strict.
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ')

  const response = NextResponse.next()
  response.headers.set('Content-Security-Policy', csp)
  return response
}

export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
