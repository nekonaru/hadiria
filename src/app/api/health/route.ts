import { NextResponse } from 'next/server'
import { supabaseConfig } from '@/lib/env'

export function GET() {
  return NextResponse.json({
    ok: true,
    database: supabaseConfig() ? 'supabase' : 'sqlite',
  })
}
