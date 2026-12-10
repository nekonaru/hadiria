import { NextResponse } from 'next/server'
import { appUrl, getEnv, supabaseConfig } from '@/lib/env'

export function GET() {
  return NextResponse.json({
    ok: true,
    node: process.version,
    database: supabaseConfig() ? 'supabase' : 'sqlite',
    appSecret: Boolean(getEnv().APP_SECRET),
    appUrl: Boolean(appUrl()),
  })
}
