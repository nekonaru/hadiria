import { NextResponse } from 'next/server'

export function GET() {
  const hasSupabase = Boolean(
    process.env.SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY),
  )
  return NextResponse.json({
    ok: true,
    node: process.version,
    database: hasSupabase ? 'supabase' : 'sqlite',
    appSecret: Boolean(process.env.APP_SECRET),
    appUrl: Boolean(process.env.NEXT_PUBLIC_APP_URL),
  })
}
